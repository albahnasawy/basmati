import calendar
import sqlite3
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional

from database import get_all_settings


def _parse_hhmm(hhmm: str) -> tuple[int, int]:
    parts = (hhmm or "09:00").split(":")
    return int(parts[0]), int(parts[1])


def _shift_bounds(day: date, shift: Dict[str, Any]) -> tuple[datetime, datetime, int]:
    sh, sm = _parse_hhmm(shift["start_time"])
    eh, em = _parse_hhmm(shift["end_time"])
    start_dt = datetime(day.year, day.month, day.day, sh, sm)
    end_dt = datetime(day.year, day.month, day.day, eh, em)
    if shift.get("is_overnight") or end_dt <= start_dt:
        end_dt += timedelta(days=1)
    scheduled_minutes = max(
        0,
        int((end_dt - start_dt).total_seconds() // 60) - int(shift.get("break_minutes") or 0),
    )
    return start_dt, end_dt, scheduled_minutes


def _dedupe_punches(punches: List[datetime], min_gap_seconds: int = 120) -> List[datetime]:
    if not punches:
        return []
    ordered = sorted(punches)
    filtered = [ordered[0]]
    for dt in ordered[1:]:
        if (dt - filtered[-1]).total_seconds() >= min_gap_seconds:
            filtered.append(dt)
    return filtered


def compute_daily_attendance(
    conn: sqlite3.Connection,
    start_date: str,
    end_date: str,
    employee_id: Optional[int] = None,
    department: Optional[str] = None,
) -> Dict[str, Any]:
    settings = get_all_settings(conn)
    weekend_days = set(int(d) for d in settings["weekend_days"])

    # Load shifts map + default shift
    shift_rows = conn.execute("SELECT * FROM shifts").fetchall()
    shifts_by_id = {r["id"]: dict(r) for r in shift_rows}
    default_shift = next(
        (dict(r) for r in shift_rows if r["is_default"] == 1),
        dict(shift_rows[0]) if shift_rows else {
            "id": 0,
            "name": "الوردية الصباحية",
            "start_time": "09:00",
            "end_time": "17:00",
            "grace_minutes": 15,
            "early_leave_grace": 10,
            "overtime_min_minutes": 30,
            "break_minutes": 0,
            "is_overnight": 0,
        },
    )

    # Load active employees
    emp_query = "SELECT * FROM employees WHERE status = 'active'"
    params: List[Any] = []
    if employee_id is not None:
        emp_query += " AND id = ?"
        params.append(employee_id)
    if department and department != "الكل":
        emp_query += " AND department = ?"
        params.append(department)
    emp_query += " ORDER BY CAST(employee_code AS INTEGER), employee_code"
    employees = [dict(r) for r in conn.execute(emp_query, params).fetchall()]

    if not employees:
        return {
            "records": [],
            "summary": {
                "total_records": 0,
                "present": 0,
                "late": 0,
                "absent": 0,
                "incomplete": 0,
                "leaves": 0,
                "holidays_weekends": 0,
                "total_work_minutes": 0,
                "total_late_minutes": 0,
                "total_overtime_minutes": 0,
            },
        }

    # Load holidays in range
    holidays_map = {
        r["date"]: r["name"]
        for r in conn.execute(
            "SELECT date, name FROM holidays WHERE date BETWEEN ? AND ?",
            (start_date, end_date),
        ).fetchall()
    }

    # Load approved leaves intersecting range
    emp_ids = [e["id"] for e in employees]
    placeholders = ",".join("?" for _ in emp_ids)
    leave_rows = conn.execute(
        f"""
        SELECT * FROM leaves
        WHERE employee_id IN ({placeholders})
          AND status = 'approved'
          AND end_date >= ? AND start_date <= ?
        """,
        (*emp_ids, start_date, end_date),
    ).fetchall()

    leaves_by_emp: Dict[int, List[Dict[str, Any]]] = {}
    for lr in leave_rows:
        leaves_by_emp.setdefault(lr["employee_id"], []).append(dict(lr))

    # Load attendance logs (include +1 day after end_date to catch overnight checkouts)
    end_dt_plus = (datetime.strptime(end_date, "%Y-%m-%d").date() + timedelta(days=1)).strftime("%Y-%m-%d")
    emp_codes = [e["employee_code"] for e in employees]
    code_placeholders = ",".join("?" for _ in emp_codes)
    log_rows = conn.execute(
        f"""
        SELECT employee_code, timestamp
        FROM attendance_logs
        WHERE employee_code IN ({code_placeholders})
          AND substr(timestamp, 1, 10) BETWEEN ? AND ?
        ORDER BY timestamp ASC
        """,
        (*emp_codes, start_date, end_dt_plus),
    ).fetchall()

    logs_by_code_date: Dict[tuple[str, str], List[datetime]] = {}
    for lr in log_rows:
        ts_dt = datetime.strptime(lr["timestamp"][:19], "%Y-%m-%d %H:%M:%S")
        d_str = lr["timestamp"][:10]
        logs_by_code_date.setdefault((lr["employee_code"], d_str), []).append(ts_dt)

    start_d = datetime.strptime(start_date, "%Y-%m-%d").date()
    end_d = datetime.strptime(end_date, "%Y-%m-%d").date()
    today_d = date.today()

    records: List[Dict[str, Any]] = []
    summary = {
        "total_records": 0,
        "present": 0,
        "late": 0,
        "absent": 0,
        "incomplete": 0,
        "leaves": 0,
        "holidays_weekends": 0,
        "total_work_minutes": 0,
        "total_late_minutes": 0,
        "total_overtime_minutes": 0,
    }

    day_count = (end_d - start_d).days + 1
    for offset in range(day_count):
        cur_day = start_d + timedelta(days=offset)
        cur_day_str = cur_day.strftime("%Y-%m-%d")
        is_weekend = cur_day.weekday() in weekend_days
        holiday_name = holidays_map.get(cur_day_str)
        is_future = cur_day > today_d

        for emp in employees:
            shift = shifts_by_id.get(emp["shift_id"]) or default_shift
            shift_start, shift_end, scheduled_minutes = _shift_bounds(cur_day, shift)

            # Gather punches for this date (or overnight window if overnight shift)
            raw_punches = list(logs_by_code_date.get((emp["employee_code"], cur_day_str), []))
            if shift.get("is_overnight"):
                next_day_str = (cur_day + timedelta(days=1)).strftime("%Y-%m-%d")
                next_punches = logs_by_code_date.get((emp["employee_code"], next_day_str), [])
                # Punches from start_dt - 4h up to end_dt + 6h belong to this overnight shift
                window_start = shift_start - timedelta(hours=4)
                window_end = shift_end + timedelta(hours=6)
                raw_punches = [
                    p for p in (raw_punches + next_punches) if window_start <= p <= window_end
                ]

            punches = _dedupe_punches(raw_punches, min_gap_seconds=120)

            # Check approved leaves for this day
            day_leaves = [
                lv
                for lv in leaves_by_emp.get(emp["id"], [])
                if lv["start_date"] <= cur_day_str <= lv["end_date"]
            ]
            full_leave = next(
                (
                    lv
                    for lv in day_leaves
                    if lv["leave_type"] in ("annual", "sick", "casual", "unpaid", "business_trip")
                ),
                None,
            )
            late_perm_mins = sum(
                int(round((lv.get("hours") or 0) * 60))
                for lv in day_leaves
                if lv["leave_type"] == "late_permission"
            )
            early_perm_mins = sum(
                int(round((lv.get("hours") or 0) * 60))
                for lv in day_leaves
                if lv["leave_type"] == "early_permission"
            )

            check_in_str: Optional[str] = None
            check_out_str: Optional[str] = None
            late_minutes = 0
            early_leave_minutes = 0
            work_minutes = 0
            overtime_minutes = 0
            status = ""
            note = ""

            if punches:
                check_in_dt = punches[0]
                check_in_str = check_in_dt.strftime("%H:%M:%S")
                if len(punches) >= 2:
                    check_out_dt = punches[-1]
                    check_out_str = check_out_dt.strftime("%H:%M:%S")
                    raw_work = int((check_out_dt - check_in_dt).total_seconds() // 60)
                    break_mins = int(shift.get("break_minutes") or 0)
                    work_minutes = max(0, raw_work - (break_mins if raw_work > break_mins else 0))

                    if is_weekend or holiday_name:
                        overtime_minutes = work_minutes
                        status = "حضور في عطلة"
                        note = holiday_name or "عمل في عطلة أسبوعية"
                    else:
                        # Late calculation
                        grace = int(shift.get("grace_minutes") or 0)
                        raw_late = max(0, int((check_in_dt - shift_start).total_seconds() // 60))
                        effective_late = max(0, raw_late - late_perm_mins)
                        if effective_late > grace:
                            late_minutes = effective_late

                        # Early leave calculation
                        early_grace = int(shift.get("early_leave_grace") or 0)
                        raw_early = max(0, int((shift_end - check_out_dt).total_seconds() // 60))
                        effective_early = max(0, raw_early - early_perm_mins)
                        if effective_early > early_grace:
                            early_leave_minutes = effective_early

                        # Overtime calculation
                        ot_min = int(shift.get("overtime_min_minutes") or 0)
                        after_shift = max(0, int((check_out_dt - shift_end).total_seconds() // 60))
                        if after_shift >= ot_min:
                            overtime_minutes = after_shift
                        elif work_minutes > scheduled_minutes + ot_min:
                            overtime_minutes = work_minutes - scheduled_minutes

                        if late_minutes > 0:
                            status = "متأخر"
                            summary["late"] += 1
                        else:
                            status = "حاضر"
                            summary["present"] += 1
                else:
                    # Single punch
                    if is_weekend or holiday_name:
                        status = "حضور في عطلة"
                        note = holiday_name or "عمل في عطلة أسبوعية"
                    else:
                        grace = int(shift.get("grace_minutes") or 0)
                        raw_late = max(0, int((check_in_dt - shift_start).total_seconds() // 60))
                        effective_late = max(0, raw_late - late_perm_mins)
                        if effective_late > grace:
                            late_minutes = effective_late
                        status = "بصمة ناقصة"
                        summary["incomplete"] += 1
                        note = "بصمة واحدة فقط"
            else:
                # No punches
                if full_leave:
                    lt = full_leave["leave_type"]
                    if lt == "business_trip":
                        status = "مأمورية"
                        work_minutes = scheduled_minutes
                    elif lt == "unpaid" or not full_leave.get("is_paid", 1):
                        status = "إجازة بدون أجر"
                    else:
                        status = "إجازة مدفوعة"
                    note = full_leave.get("reason") or ""
                    summary["leaves"] += 1
                elif holiday_name:
                    status = "عطلة رسمية"
                    note = holiday_name
                    summary["holidays_weekends"] += 1
                elif is_weekend:
                    status = "عطلة أسبوعية"
                    summary["holidays_weekends"] += 1
                elif is_future:
                    status = "قادم"
                else:
                    status = "غائب"
                    summary["absent"] += 1

            summary["total_records"] += 1
            summary["total_work_minutes"] += work_minutes
            summary["total_late_minutes"] += late_minutes
            summary["total_overtime_minutes"] += overtime_minutes

            records.append(
                {
                    "date": cur_day_str,
                    "employee_id": emp["id"],
                    "employee_code": emp["employee_code"],
                    "employee_name": emp["name"],
                    "department": emp["department"] or "عام",
                    "shift_name": shift["name"],
                    "scheduled_minutes": scheduled_minutes,
                    "check_in": check_in_str,
                    "check_out": check_out_str,
                    "punch_count": len(punches),
                    "late_minutes": late_minutes,
                    "early_leave_minutes": early_leave_minutes,
                    "work_minutes": work_minutes,
                    "overtime_minutes": overtime_minutes,
                    "status": status,
                    "note": note,
                }
            )

    return {"records": records, "summary": summary}


def compute_monthly_summary(
    conn: sqlite3.Connection,
    year: int,
    month: int,
    department: Optional[str] = None,
) -> Dict[str, Any]:
    last_day = calendar.monthrange(year, month)[1]
    start_date = f"{year:04d}-{month:02d}-01"
    end_date = f"{year:04d}-{month:02d}-{last_day:02d}"

    daily = compute_daily_attendance(conn, start_date, end_date, department=department)

    emp_query = """
        SELECT e.*, s.name AS shift_name, s.start_time, s.end_time, s.break_minutes, s.is_overnight
        FROM employees e
        LEFT JOIN shifts s ON e.shift_id = s.id
        WHERE e.status = 'active'
    """
    params: List[Any] = []
    if department and department != "الكل":
        emp_query += " AND e.department = ?"
        params.append(department)
    emp_query += " ORDER BY CAST(e.employee_code AS INTEGER), e.employee_code"
    employees = [dict(r) for r in conn.execute(emp_query, params).fetchall()]

    per_emp: Dict[int, Dict[str, Any]] = {}
    for e in employees:
        per_emp[e["id"]] = {
            "employee_id": e["id"],
            "employee_code": e["employee_code"],
            "employee_name": e["name"],
            "department": e["department"] or "عام",
            "job_title": e["job_title"] or "",
            "shift_name": e["shift_name"] or "الوردية الصباحية",
            "base_salary": float(e["base_salary"] or 0),
            "present_days": 0,
            "late_days": 0,
            "absent_days": 0,
            "incomplete_days": 0,
            "paid_leave_days": 0,
            "unpaid_leave_days": 0,
            "business_trip_days": 0,
            "weekend_holiday_days": 0,
            "total_work_minutes": 0,
            "total_late_minutes": 0,
            "total_early_leave_minutes": 0,
            "total_overtime_minutes": 0,
            "scheduled_daily_minutes": 480,
        }

    for rec in daily["records"]:
        agg = per_emp.get(rec["employee_id"])
        if not agg:
            continue
        if rec["scheduled_minutes"] > 0:
            agg["scheduled_daily_minutes"] = rec["scheduled_minutes"]

        st = rec["status"]
        if st in ("حاضر", "متأخر", "بصمة ناقصة", "حضور في عطلة"):
            agg["present_days"] += 1
        if st == "متأخر":
            agg["late_days"] += 1
        elif st == "غائب":
            agg["absent_days"] += 1
        elif st == "بصمة ناقصة":
            agg["incomplete_days"] += 1
        elif st == "إجازة مدفوعة":
            agg["paid_leave_days"] += 1
        elif st == "إجازة بدون أجر":
            agg["unpaid_leave_days"] += 1
        elif st == "مأمورية":
            agg["business_trip_days"] += 1
        elif st in ("عطلة أسبوعية", "عطلة رسمية"):
            agg["weekend_holiday_days"] += 1

        agg["total_work_minutes"] += rec["work_minutes"]
        agg["total_late_minutes"] += rec["late_minutes"]
        agg["total_early_leave_minutes"] += rec["early_leave_minutes"]
        agg["total_overtime_minutes"] += rec["overtime_minutes"]

    rows = []
    for agg in per_emp.values():
        agg["total_work_hours"] = round(agg["total_work_minutes"] / 60.0, 2)
        agg["total_overtime_hours"] = round(agg["total_overtime_minutes"] / 60.0, 2)
        rows.append(agg)

    return {
        "year": year,
        "month": month,
        "start_date": start_date,
        "end_date": end_date,
        "employees": rows,
        "summary": daily["summary"],
    }
