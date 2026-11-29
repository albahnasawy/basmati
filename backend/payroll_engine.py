import sqlite3
from typing import Any, Dict, List, Optional

from attendance_engine import compute_monthly_summary
from database import get_all_settings


def compute_payroll(
    conn: sqlite3.Connection,
    year: int,
    month: int,
    department: Optional[str] = None,
) -> Dict[str, Any]:
    settings = get_all_settings(conn)
    work_days_per_month = max(1, int(settings["work_days_per_month"]))
    overtime_multiplier = float(settings["overtime_multiplier"])
    absence_deduction_days = float(settings["absence_deduction_days"])
    currency = settings["currency"]

    monthly = compute_monthly_summary(conn, year, month, department=department)

    adj_rows = conn.execute(
        "SELECT * FROM payroll_adjustments WHERE year = ? AND month = ?",
        (year, month),
    ).fetchall()
    adj_map = {r["employee_id"]: dict(r) for r in adj_rows}

    payroll_rows: List[Dict[str, Any]] = []
    totals = {
        "total_base_salary": 0.0,
        "total_overtime_pay": 0.0,
        "total_bonus": 0.0,
        "total_deductions": 0.0,
        "total_net_salary": 0.0,
    }

    for emp in monthly["employees"]:
        base_salary = float(emp["base_salary"] or 0.0)
        shift_hours = max(1.0, (emp["scheduled_daily_minutes"] or 480) / 60.0)
        daily_rate = base_salary / work_days_per_month
        hourly_rate = daily_rate / shift_hours
        minute_rate = hourly_rate / 60.0

        absence_deduction = round(emp["absent_days"] * daily_rate * absence_deduction_days, 2)
        unpaid_leave_deduction = round(emp["unpaid_leave_days"] * daily_rate, 2)
        late_deduction = round(emp["total_late_minutes"] * minute_rate, 2)
        early_leave_deduction = round(emp["total_early_leave_minutes"] * minute_rate, 2)
        overtime_pay = round(emp["total_overtime_minutes"] * minute_rate * overtime_multiplier, 2)

        adj = adj_map.get(emp["employee_id"], {})
        bonus = round(float(adj.get("bonus") or 0.0), 2)
        manual_deduction = round(float(adj.get("deduction") or 0.0), 2)
        note = adj.get("note") or ""

        total_deductions = round(
            absence_deduction
            + unpaid_leave_deduction
            + late_deduction
            + early_leave_deduction
            + manual_deduction,
            2,
        )
        net_salary = round(max(0.0, base_salary + overtime_pay + bonus - total_deductions), 2)

        totals["total_base_salary"] += base_salary
        totals["total_overtime_pay"] += overtime_pay
        totals["total_bonus"] += bonus
        totals["total_deductions"] += total_deductions
        totals["total_net_salary"] += net_salary

        payroll_rows.append(
            {
                "employee_id": emp["employee_id"],
                "employee_code": emp["employee_code"],
                "employee_name": emp["employee_name"],
                "department": emp["department"],
                "job_title": emp["job_title"],
                "base_salary": round(base_salary, 2),
                "daily_rate": round(daily_rate, 2),
                "hourly_rate": round(hourly_rate, 2),
                "present_days": emp["present_days"],
                "absent_days": emp["absent_days"],
                "unpaid_leave_days": emp["unpaid_leave_days"],
                "total_late_minutes": emp["total_late_minutes"],
                "total_early_leave_minutes": emp["total_early_leave_minutes"],
                "total_overtime_minutes": emp["total_overtime_minutes"],
                "absence_deduction": absence_deduction,
                "unpaid_leave_deduction": unpaid_leave_deduction,
                "late_deduction": late_deduction,
                "early_leave_deduction": early_leave_deduction,
                "overtime_pay": overtime_pay,
                "bonus": bonus,
                "manual_deduction": manual_deduction,
                "total_deductions": total_deductions,
                "net_salary": net_salary,
                "note": note,
            }
        )

    for k in totals:
        totals[k] = round(totals[k], 2)

    return {
        "year": year,
        "month": month,
        "currency": currency,
        "settings": {
            "work_days_per_month": work_days_per_month,
            "overtime_multiplier": overtime_multiplier,
            "absence_deduction_days": absence_deduction_days,
        },
        "rows": payroll_rows,
        "totals": totals,
    }
