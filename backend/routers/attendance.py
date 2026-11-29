from datetime import date, datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from attendance_engine import compute_daily_attendance, compute_monthly_summary
from database import db_session

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


class ManualPunchPayload(BaseModel):
    employee_code: str
    timestamp: str  # YYYY-MM-DD HH:MM:SS
    punch_type: int = 0
    note: str = "بصمة يدوية"


@router.get("/dashboard")
def get_dashboard_overview():
    today = date.today()
    today_str = today.strftime("%Y-%m-%d")
    start_7_str = (today - timedelta(days=6)).strftime("%Y-%m-%d")

    with db_session() as conn:
        total_employees = conn.execute(
            "SELECT COUNT(*) AS cnt FROM employees WHERE status = 'active'"
        ).fetchone()["cnt"]
        total_logs = conn.execute("SELECT COUNT(*) AS cnt FROM attendance_logs").fetchone()["cnt"]

        today_data = compute_daily_attendance(conn, today_str, today_str)
        week_data = compute_daily_attendance(conn, start_7_str, today_str)

        recent_rows = conn.execute(
            """
            SELECT l.*, COALESCE(e.name, 'غير مسجل') AS employee_name,
                   COALESCE(e.department, '—') AS department
            FROM attendance_logs l
            LEFT JOIN employees e ON l.employee_code = e.employee_code
            ORDER BY l.timestamp DESC
            LIMIT 12
            """
        ).fetchall()

    # Group 7-day trend
    trend_map = {}
    for offset in range(7):
        d_str = (today - timedelta(days=6 - offset)).strftime("%Y-%m-%d")
        trend_map[d_str] = {"date": d_str, "present": 0, "late": 0, "absent": 0, "incomplete": 0}

    for rec in week_data["records"]:
        bucket = trend_map.get(rec["date"])
        if not bucket:
            continue
        st = rec["status"]
        if st == "حاضر" or st == "حضور في عطلة":
            bucket["present"] += 1
        elif st == "متأخر":
            bucket["late"] += 1
        elif st == "غائب":
            bucket["absent"] += 1
        elif st == "بصمة ناقصة":
            bucket["incomplete"] += 1

    return {
        "today": today_str,
        "total_employees": total_employees,
        "total_logs": total_logs,
        "today_summary": today_data["summary"],
        "week_trend": list(trend_map.values()),
        "recent_punches": [dict(r) for r in recent_rows],
    }


@router.get("/daily")
def get_daily_attendance(
    start_date: str = Query(...),
    end_date: Optional[str] = Query(None),
    employee_id: Optional[int] = Query(None),
    department: Optional[str] = Query(None),
):
    end = end_date or start_date
    with db_session() as conn:
        return compute_daily_attendance(
            conn, start_date, end, employee_id=employee_id, department=department
        )


@router.get("/monthly")
def get_monthly_attendance(
    year: int = Query(...),
    month: int = Query(...),
    department: Optional[str] = Query(None),
):
    with db_session() as conn:
        return compute_monthly_summary(conn, year, month, department=department)


@router.get("/logs")
def get_raw_logs(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    limit: int = Query(500, le=5000),
):
    with db_session() as conn:
        query = """
            SELECT l.*, COALESCE(e.name, 'غير مسجل') AS employee_name,
                   COALESCE(e.department, '—') AS department
            FROM attendance_logs l
            LEFT JOIN employees e ON l.employee_code = e.employee_code
            WHERE 1=1
        """
        params = []
        if start_date:
            query += " AND substr(l.timestamp, 1, 10) >= ?"
            params.append(start_date)
        if end_date:
            query += " AND substr(l.timestamp, 1, 10) <= ?"
            params.append(end_date)
        if search:
            like = f"%{search.strip()}%"
            query += " AND (l.employee_code LIKE ? OR e.name LIKE ?)"
            params.extend([like, like])
        query += " ORDER BY l.timestamp DESC LIMIT ?"
        params.append(limit)
        rows = [dict(r) for r in conn.execute(query, params).fetchall()]
    return {"logs": rows}


@router.post("/manual")
def add_manual_punch(payload: ManualPunchPayload):
    ts = payload.timestamp.strip()
    if len(ts) == 16:
        ts += ":00"
    try:
        datetime.strptime(ts, "%Y-%m-%d %H:%M:%S")
    except ValueError:
        raise HTTPException(status_code=400, detail="صيغة الوقت غير صحيحة (YYYY-MM-DD HH:MM:SS)")

    with db_session() as conn:
        emp = conn.execute(
            "SELECT id FROM employees WHERE employee_code = ?",
            (payload.employee_code.strip(),),
        ).fetchone()
        if not emp:
            raise HTTPException(status_code=404, detail="كود الموظف غير موجود")

        conn.execute(
            """
            INSERT OR REPLACE INTO attendance_logs (
                employee_code, timestamp, punch_type, verify_mode, source, note
            ) VALUES (?, ?, ?, 0, 'manual', ?)
            """,
            (payload.employee_code.strip(), ts, payload.punch_type, payload.note),
        )
    return {"ok": True, "message": "تم إضافة البصمة اليدوية بنجاح"}


@router.delete("/logs/{log_id}")
def delete_raw_log(log_id: int):
    with db_session() as conn:
        conn.execute("DELETE FROM attendance_logs WHERE id = ?", (log_id,))
    return {"ok": True}
