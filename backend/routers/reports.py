from datetime import date
from typing import Optional

from fastapi import APIRouter, Query
from fastapi.responses import Response

from attendance_engine import compute_daily_attendance, compute_monthly_summary
from database import db_session, get_all_settings
from excel_exporter import build_excel_bytes
from payroll_engine import compute_payroll

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/export/excel")
def export_excel(
    report_type: str = Query(..., pattern="^(daily|monthly|payroll|raw_logs|employees)$"),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    year: Optional[int] = Query(None),
    month: Optional[int] = Query(None),
    employee_id: Optional[int] = Query(None),
    department: Optional[str] = Query(None),
):
    today = date.today()
    y = year or today.year
    m = month or today.month
    s_date = start_date or today.strftime("%Y-%m-%d")
    e_date = end_date or s_date

    with db_session() as conn:
        cfg = get_all_settings(conn)
        company = cfg["company_name"]

        if report_type == "daily":
            data = compute_daily_attendance(
                conn, s_date, e_date, employee_id=employee_id, department=department
            )
            subtitle = f"الفترة من {s_date} إلى {e_date}"
            filename = f"daily_attendance_{s_date}_{e_date}.xlsx"
        elif report_type == "monthly":
            data = compute_monthly_summary(conn, y, m, department=department)
            subtitle = f"عن شهر {m:02d} / {y}"
            filename = f"monthly_summary_{y}_{m:02d}.xlsx"
        elif report_type == "payroll":
            data = compute_payroll(conn, y, m, department=department)
            subtitle = f"كشف رواتب شهر {m:02d} / {y}"
            filename = f"payroll_{y}_{m:02d}.xlsx"
        elif report_type == "raw_logs":
            q = """
                SELECT l.*, COALESCE(e.name, 'غير مسجل') AS employee_name,
                       COALESCE(e.department, '—') AS department
                FROM attendance_logs l
                LEFT JOIN employees e ON l.employee_code = e.employee_code
                WHERE substr(l.timestamp, 1, 10) BETWEEN ? AND ?
                ORDER BY l.timestamp DESC
            """
            data = [dict(r) for r in conn.execute(q, (s_date, e_date)).fetchall()]
            subtitle = f"الفترة من {s_date} إلى {e_date}"
            filename = f"raw_logs_{s_date}_{e_date}.xlsx"
        else:
            data = [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM employees ORDER BY CAST(employee_code AS INTEGER), employee_code"
                ).fetchall()
            ]
            subtitle = f"إجمالي الموظفين: {len(data)}"
            filename = "employees.xlsx"

    content = build_excel_bytes(report_type, company, subtitle, data)
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
