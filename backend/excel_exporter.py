import io
from typing import Any, Dict, List

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter


def _style_sheet(
    ws,
    title: str,
    subtitle: str,
    headers: List[str],
    rows: List[List[Any]],
    totals_row: List[Any] | None = None,
) -> None:
    ws.views.sheetView[0].rightToLeft = True

    thin_side = Side(style="thin", color="CBD5E1")
    border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

    title_font = Font(name="Cairo", size=14, bold=True, color="0F172A")
    sub_font = Font(name="Cairo", size=10, color="475569")
    header_font = Font(name="Cairo", size=11, bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="0F766E", end_color="0F766E", fill_type="solid")
    zebra_fill = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    total_fill = PatternFill(start_color="CCFBF1", end_color="CCFBF1", fill_type="solid")
    body_font = Font(name="Cairo", size=10, color="1E293B")
    total_font = Font(name="Cairo", size=10, bold=True, color="0F172A")

    col_count = max(1, len(headers))

    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=col_count)
    ws.cell(row=1, column=1, value=title).font = title_font
    ws.cell(row=1, column=1).alignment = Alignment(horizontal="right", vertical="center")
    ws.row_dimensions[1].height = 28

    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=col_count)
    ws.cell(row=2, column=1, value=subtitle).font = sub_font
    ws.cell(row=2, column=1).alignment = Alignment(horizontal="right", vertical="center")
    ws.row_dimensions[2].height = 20

    header_row = 4
    ws.row_dimensions[header_row].height = 26
    for col_idx, h in enumerate(headers, start=1):
        cell = ws.cell(row=header_row, column=col_idx, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.border = border
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    for r_idx, row_vals in enumerate(rows, start=header_row + 1):
        ws.row_dimensions[r_idx].height = 22
        is_even = (r_idx - header_row) % 2 == 0
        for c_idx, val in enumerate(row_vals, start=1):
            cell = ws.cell(row=r_idx, column=c_idx, value=val)
            cell.font = body_font
            cell.border = border
            if is_even:
                cell.fill = zebra_fill
            cell.alignment = Alignment(horizontal="center", vertical="center")
            if isinstance(val, float):
                cell.number_format = "#,##0.00"

    if totals_row:
        t_row = header_row + len(rows) + 1
        ws.row_dimensions[t_row].height = 24
        for c_idx, val in enumerate(totals_row, start=1):
            cell = ws.cell(row=t_row, column=c_idx, value=val)
            cell.font = total_font
            cell.fill = total_fill
            cell.border = border
            cell.alignment = Alignment(horizontal="center", vertical="center")
            if isinstance(val, float):
                cell.number_format = "#,##0.00"

    # Auto-fit column widths
    for c_idx in range(1, col_count + 1):
        max_len = len(str(headers[c_idx - 1]))
        for r in rows:
            if c_idx - 1 < len(r) and r[c_idx - 1] is not None:
                max_len = max(max_len, len(str(r[c_idx - 1])))
        if totals_row and c_idx - 1 < len(totals_row) and totals_row[c_idx - 1] is not None:
            max_len = max(max_len, len(str(totals_row[c_idx - 1])))
        ws.column_dimensions[get_column_letter(c_idx)].width = min(38, max(13, max_len + 5))

    footer_row = header_row + len(rows) + (3 if totals_row else 2)
    ws.merge_cells(start_row=footer_row, start_column=1, end_row=footer_row, end_column=col_count)
    f_cell = ws.cell(
        row=footer_row,
        column=1,
        value="تصميم وتطوير: Right Advisor - Ahmed Al-Bahnasawy | +201000823808 | https://rightadvisorgroup.com/studio",
    )
    f_cell.font = Font(name="Cairo", size=9, italic=True, color="64748B")
    f_cell.alignment = Alignment(horizontal="right", vertical="center")


def build_employees_template_bytes() -> bytes:
    """Create a styled RTL Excel template for bulk employee upload."""
    wb = Workbook()
    ws = wb.active
    ws.title = "نموذج الموظفين"
    headers = [
        "كود الموظف",
        "الاسم الكامل",
        "القسم",
        "المسمى الوظيفي",
        "الهاتف",
        "رقم الكارت",
        "الراتب الأساسي",
        "الصلاحية (0 موظف / 14 مدير)",
    ]
    sample_rows = [
        ["101", "أحمد محمد علي", "الإدارة", "مدير تنفيذي", "01000823808", "", 12000, 14],
        ["102", "سارة محمود حسن", "المحاسبة", "محاسب أول", "01012345678", "8841202", 8500, 0],
    ]
    _style_sheet(
        ws,
        "بصمتي Pro — قالب استيراد الموظفين إلى جهاز ZKTeco K14",
        "أدخل بيانات الموظفين بنفس الأعمدة ثم ارفع الملف من صفحة الموظفين",
        headers,
        sample_rows,
    )
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def build_excel_bytes(
    report_type: str,
    company_name: str,
    subtitle: str,
    data: Any,
) -> bytes:
    wb = Workbook()
    ws = wb.active

    if report_type == "daily":
        ws.title = "التقرير اليومي"
        headers = [
            "التاريخ",
            "الكود",
            "اسم الموظف",
            "القسم",
            "الوردية",
            "الحضور",
            "الانصراف",
            "ساعات العمل (د)",
            "التأخير (د)",
            "انصراف مبكر (د)",
            "إضافي (د)",
            "الحالة",
            "ملاحظات",
        ]
        rows = [
            [
                r["date"],
                r["employee_code"],
                r["employee_name"],
                r["department"],
                r["shift_name"],
                r["check_in"] or "—",
                r["check_out"] or "—",
                r["work_minutes"],
                r["late_minutes"],
                r["early_leave_minutes"],
                r["overtime_minutes"],
                r["status"],
                r["note"] or "",
            ]
            for r in data["records"]
        ]
        s = data["summary"]
        totals = [
            "الإجمالي",
            f"{s['total_records']} سجل",
            "",
            "",
            "",
            "",
            "",
            s["total_work_minutes"],
            s["total_late_minutes"],
            "",
            s["total_overtime_minutes"],
            "",
            "",
        ]
        _style_sheet(ws, f"{company_name} — تقرير الحضور اليومي", subtitle, headers, rows, totals)

    elif report_type == "monthly":
        ws.title = "الملخص الشهري"
        headers = [
            "الكود",
            "اسم الموظف",
            "القسم",
            "الوردية",
            "أيام الحضور",
            "أيام التأخير",
            "أيام الغياب",
            "بصمة ناقصة",
            "إجازة مدفوعة",
            "بدون أجر",
            "ساعات العمل",
            "دقائق التأخير",
            "ساعات الإضافي",
        ]
        rows = [
            [
                e["employee_code"],
                e["employee_name"],
                e["department"],
                e["shift_name"],
                e["present_days"],
                e["late_days"],
                e["absent_days"],
                e["incomplete_days"],
                e["paid_leave_days"],
                e["unpaid_leave_days"],
                e["total_work_hours"],
                e["total_late_minutes"],
                e["total_overtime_hours"],
            ]
            for e in data["employees"]
        ]
        totals = [
            "الإجمالي",
            f"{len(rows)} موظف",
            "",
            "",
            sum(e["present_days"] for e in data["employees"]),
            sum(e["late_days"] for e in data["employees"]),
            sum(e["absent_days"] for e in data["employees"]),
            sum(e["incomplete_days"] for e in data["employees"]),
            sum(e["paid_leave_days"] for e in data["employees"]),
            sum(e["unpaid_leave_days"] for e in data["employees"]),
            round(sum(e["total_work_hours"] for e in data["employees"]), 2),
            sum(e["total_late_minutes"] for e in data["employees"]),
            round(sum(e["total_overtime_hours"] for e in data["employees"]), 2),
        ]
        _style_sheet(ws, f"{company_name} — الملخص الشهري للحضور", subtitle, headers, rows, totals)

    elif report_type == "payroll":
        ws.title = "مسير الرواتب"
        cur = data.get("currency", "ج.م")
        headers = [
            "الكود",
            "اسم الموظف",
            "القسم",
            f"الراتب الأساسي ({cur})",
            "الحضور",
            "الغياب",
            "التأخير (د)",
            "الإضافي (د)",
            "خصم الغياب",
            "خصم التأخير/المبكر",
            "بدل الإضافي",
            "مكافآت",
            "خصومات يدوية",
            f"صافي الراتب ({cur})",
        ]
        rows = [
            [
                r["employee_code"],
                r["employee_name"],
                r["department"],
                r["base_salary"],
                r["present_days"],
                r["absent_days"],
                r["total_late_minutes"],
                r["total_overtime_minutes"],
                r["absence_deduction"] + r["unpaid_leave_deduction"],
                r["late_deduction"] + r["early_leave_deduction"],
                r["overtime_pay"],
                r["bonus"],
                r["manual_deduction"],
                r["net_salary"],
            ]
            for r in data["rows"]
        ]
        t = data["totals"]
        totals = [
            "الإجمالي",
            f"{len(rows)} موظف",
            "",
            t["total_base_salary"],
            "",
            "",
            "",
            "",
            "",
            "",
            t["total_overtime_pay"],
            t["total_bonus"],
            "",
            t["total_net_salary"],
        ]
        _style_sheet(ws, f"{company_name} — كشف الرواتب", subtitle, headers, rows, totals)

    elif report_type == "raw_logs":
        ws.title = "السجلات الخام"
        headers = ["كود الموظف", "اسم الموظف", "القسم", "التاريخ والوقت", "نوع الحركة", "طريقة التحقق", "المصدر"]
        verify_names = {0: "كلمة مرور", 1: "بصمة إصبع", 2: "كارت", 4: "بصمة/كارت", 15: "وجه"}
        punch_names = {0: "دخول", 1: "خروج", 2: "استراحة خروج", 3: "استراحة عودة", 4: "إضافي دخول", 5: "إضافي خروج"}
        rows = [
            [
                r["employee_code"],
                r.get("employee_name") or "غير مسجل",
                r.get("department") or "—",
                r["timestamp"],
                punch_names.get(r["punch_type"], str(r["punch_type"])),
                verify_names.get(r["verify_mode"], str(r["verify_mode"])),
                r["source"],
            ]
            for r in data
        ]
        _style_sheet(ws, f"{company_name} — سجلات البصمة الخام", subtitle, headers, rows)

    else:
        ws.title = "الموظفون"
        headers = ["الكود", "الاسم", "القسم", "المسمى الوظيفي", "الهاتف", "الكارت", "البصمات", "الراتب الأساسي", "الحالة"]
        rows = [
            [
                e["employee_code"],
                e["name"],
                e["department"],
                e["job_title"],
                e["phone"],
                e["card_number"],
                e["fingerprint_count"],
                float(e["base_salary"] or 0),
                "نشط" if e["status"] == "active" else "موقوف",
            ]
            for e in data
        ]
        _style_sheet(ws, f"{company_name} — قائمة الموظفين", subtitle, headers, rows)

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
