from typing import Optional

from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel

import zk_service
from database import db_session, get_device_conn_params, now_iso
from excel_exporter import build_employees_template_bytes

router = APIRouter(prefix="/api/employees", tags=["employees"])


class PushAllRequest(BaseModel):
    remove_others: bool = False
    device_id: Optional[int] = None


class EmployeePayload(BaseModel):
    employee_code: str
    device_uid: Optional[int] = None
    name: str
    department: str = "عام"
    job_title: str = ""
    phone: str = ""
    card_number: str = ""
    privilege: int = 0
    shift_id: Optional[int] = None
    base_salary: float = 0.0
    status: str = "active"


@router.get("")
def list_employees(
    search: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    with db_session() as conn:
        query = """
            SELECT e.*, s.name AS shift_name
            FROM employees e
            LEFT JOIN shifts s ON e.shift_id = s.id
            WHERE 1=1
        """
        params = []
        if search:
            like = f"%{search.strip()}%"
            query += " AND (e.name LIKE ? OR e.employee_code LIKE ? OR e.phone LIKE ?)"
            params.extend([like, like, like])
        if department and department != "الكل":
            query += " AND e.department = ?"
            params.append(department)
        if status and status != "all":
            query += " AND e.status = ?"
            params.append(status)
        query += " ORDER BY CAST(e.employee_code AS INTEGER), e.employee_code"
        rows = [dict(r) for r in conn.execute(query, params).fetchall()]

        dept_rows = conn.execute(
            "SELECT DISTINCT department FROM employees WHERE department IS NOT NULL AND department != '' ORDER BY department"
        ).fetchall()
        departments = [r["department"] for r in dept_rows]

    return {"employees": rows, "departments": departments}


@router.post("")
def create_employee(payload: EmployeePayload):
    code = payload.employee_code.strip()
    if not code or not payload.name.strip():
        raise HTTPException(status_code=400, detail="كود الموظف والاسم مطلوبان")

    with db_session() as conn:
        exists = conn.execute(
            "SELECT id FROM employees WHERE employee_code = ?", (code,)
        ).fetchone()
        if exists:
            raise HTTPException(status_code=409, detail="كود الموظف مسجل بالفعل")

        shift_id = payload.shift_id
        if shift_id is None:
            row = conn.execute("SELECT id FROM shifts WHERE is_default = 1 LIMIT 1").fetchone()
            shift_id = row["id"] if row else None

        cur = conn.execute(
            """
            INSERT INTO employees (
                employee_code, device_uid, name, department, job_title, phone,
                card_number, privilege, shift_id, base_salary, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                code,
                payload.device_uid,
                payload.name.strip(),
                payload.department.strip() or "عام",
                payload.job_title.strip(),
                payload.phone.strip(),
                payload.card_number.strip(),
                payload.privilege,
                shift_id,
                payload.base_salary,
                payload.status,
                now_iso(),
            ),
        )
        emp = conn.execute("SELECT * FROM employees WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(emp)


@router.put("/{emp_id}")
def update_employee(emp_id: int, payload: EmployeePayload):
    code = payload.employee_code.strip()
    with db_session() as conn:
        existing = conn.execute("SELECT * FROM employees WHERE id = ?", (emp_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="الموظف غير موجود")

        dup = conn.execute(
            "SELECT id FROM employees WHERE employee_code = ? AND id != ?",
            (code, emp_id),
        ).fetchone()
        if dup:
            raise HTTPException(status_code=409, detail="كود الموظف مستخدم لموظف آخر")

        conn.execute(
            """
            UPDATE employees
            SET employee_code = ?, device_uid = ?, name = ?, department = ?,
                job_title = ?, phone = ?, card_number = ?, privilege = ?,
                shift_id = ?, base_salary = ?, status = ?
            WHERE id = ?
            """,
            (
                code,
                payload.device_uid if payload.device_uid is not None else existing["device_uid"],
                payload.name.strip(),
                payload.department.strip() or "عام",
                payload.job_title.strip(),
                payload.phone.strip(),
                payload.card_number.strip(),
                payload.privilege,
                payload.shift_id,
                payload.base_salary,
                payload.status,
                emp_id,
            ),
        )
        updated = conn.execute("SELECT * FROM employees WHERE id = ?", (emp_id,)).fetchone()
    return dict(updated)


@router.delete("/{emp_id}")
def delete_employee(emp_id: int, delete_from_device: bool = Query(False), device_id: Optional[int] = Query(None)):
    with db_session() as conn:
        emp = conn.execute("SELECT * FROM employees WHERE id = ?", (emp_id,)).fetchone()
        if not emp:
            raise HTTPException(status_code=404, detail="الموظف غير موجود")
        cfg = get_device_conn_params(conn, device_id)

    if delete_from_device:
        try:
            zk_service.delete_device_user(
                ip=cfg["ip"],
                port=cfg["port"],
                password=cfg["password"],
                protocol=cfg["protocol"],
                ommit_ping=cfg["ommit_ping"],
                uid=emp["device_uid"],
                user_id=emp["employee_code"],
            )
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"تعذر حذف الموظف من الجهاز: {exc}")

    with db_session() as conn:
        conn.execute("DELETE FROM employees WHERE id = ?", (emp_id,))
    return {"ok": True, "message": "تم حذف الموظف بنجاح"}


@router.post("/{emp_id}/push-to-device")
def push_employee_to_device(emp_id: int, device_id: Optional[int] = Query(None)):
    with db_session() as conn:
        emp = conn.execute("SELECT * FROM employees WHERE id = ?", (emp_id,)).fetchone()
        if not emp:
            raise HTTPException(status_code=404, detail="الموظف غير موجود")
        cfg = get_device_conn_params(conn, device_id)

    card_val = int(emp["card_number"]) if str(emp["card_number"]).isdigit() else 0
    try:
        assigned_uid = zk_service.push_user(
            ip=cfg["ip"],
            port=cfg["port"],
            password=cfg["password"],
            protocol=cfg["protocol"],
            ommit_ping=cfg["ommit_ping"],
            uid=emp["device_uid"],
            user_id=emp["employee_code"],
            name=emp["name"],
            privilege=emp["privilege"] or 0,
            card=card_val,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل رفع الموظف للجهاز: {exc}")

    with db_session() as conn:
        conn.execute("UPDATE employees SET device_uid = ? WHERE id = ?", (assigned_uid, emp_id))

    return {
        "ok": True,
        "device_uid": assigned_uid,
        "message": f"تم رفع بيانات {emp['name']} إلى جهاز البصمة بنجاح",
    }


@router.get("/excel-template")
def download_employees_excel_template():
    content = build_employees_template_bytes()
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="employees_template.xlsx"'},
    )


@router.post("/import-excel")
async def import_employees_excel(file: UploadFile = File(...)):
    content = await file.read()
    filename = (file.filename or "").lower()
    try:
        if filename.endswith(".xlsx") or filename.endswith(".xlsm"):
            users = zk_service.parse_employees_excel(content)
        else:
            users = zk_service.parse_users_csv_or_dat(file.filename or "", content)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"تعذر قراءة الملف: {exc}")

    if not users:
        raise HTTPException(
            status_code=400,
            detail="لم يتم العثور على صفوف موظفين صالحة. تأكد من استخدام قالب Excel أو أعمدة الكود والاسم.",
        )

    inserted = 0
    updated = 0
    with db_session() as conn:
        row = conn.execute("SELECT id FROM shifts WHERE is_default = 1 LIMIT 1").fetchone()
        default_shift_id = row["id"] if row else None
        ts = now_iso()

        for u in users:
            code = str(u["employee_code"]).strip()
            existing = conn.execute(
                "SELECT id FROM employees WHERE employee_code = ?", (code,)
            ).fetchone()
            if existing:
                conn.execute(
                    """
                    UPDATE employees
                    SET name = CASE WHEN length(trim(?)) > 0 THEN ? ELSE name END,
                        department = COALESCE(NULLIF(?, ''), department),
                        job_title = COALESCE(NULLIF(?, ''), job_title),
                        phone = COALESCE(NULLIF(?, ''), phone),
                        card_number = COALESCE(NULLIF(?, ''), card_number),
                        base_salary = CASE WHEN ? > 0 THEN ? ELSE base_salary END,
                        privilege = ?
                    WHERE id = ?
                    """,
                    (
                        u["name"],
                        u["name"],
                        u.get("department", ""),
                        u.get("job_title", ""),
                        u.get("phone", ""),
                        u.get("card_number", ""),
                        u.get("base_salary", 0),
                        u.get("base_salary", 0),
                        int(u.get("privilege") or 0),
                        existing["id"],
                    ),
                )
                updated += 1
            else:
                conn.execute(
                    """
                    INSERT INTO employees (
                        employee_code, name, department, job_title, phone,
                        card_number, privilege, shift_id, base_salary, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
                    """,
                    (
                        code,
                        u["name"],
                        u.get("department") or "عام",
                        u.get("job_title") or "",
                        u.get("phone") or "",
                        u.get("card_number") or "",
                        int(u.get("privilege") or 0),
                        default_shift_id,
                        float(u.get("base_salary") or 0),
                        ts,
                    ),
                )
                inserted += 1

    return {
        "ok": True,
        "parsed": len(users),
        "inserted": inserted,
        "updated": updated,
        "message": f"تم استيراد {len(users)} موظف من الملف (جديد: {inserted}، محدث: {updated})",
    }


@router.post("/push-all-to-device")
def push_all_employees_to_device(payload: Optional[PushAllRequest] = None):
    remove_others = bool(payload.remove_others) if payload else False
    device_id = payload.device_id if payload else None
    with db_session() as conn:
        cfg = get_device_conn_params(conn, device_id)
        employees = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM employees WHERE status = 'active' ORDER BY CAST(employee_code AS INTEGER), employee_code"
            ).fetchall()
        ]

    if not employees:
        raise HTTPException(status_code=400, detail="لا يوجد موظفون نشطون لرفعهم إلى الجهاز")

    try:
        res = zk_service.push_users_bulk(
            ip=cfg["ip"],
            port=cfg["port"],
            password=cfg["password"],
            protocol=cfg["protocol"],
            ommit_ping=cfg["ommit_ping"],
            users_list=employees,
            remove_others=remove_others,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل رفع الموظفين إلى جهاز البصمة: {exc}")

    with db_session() as conn:
        for code, uid in res["assigned_uids"].items():
            conn.execute(
                "UPDATE employees SET device_uid = ? WHERE employee_code = ?",
                (uid, code),
            )

    msg = f"تم رفع {res['pushed']} موظف إلى {cfg['device_name']} بنجاح"
    if res["removed"] > 0:
        msg += f" (وحذف {res['removed']} مستخدم غير مسجل بالبرنامج)"
    return {
        "ok": True,
        "pushed": res["pushed"],
        "removed": res["removed"],
        "message": msg,
    }
