from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from database import db_session, now_iso

router = APIRouter(prefix="/api/leaves", tags=["leaves"])


class LeavePayload(BaseModel):
    employee_id: int
    leave_type: str  # annual, sick, casual, unpaid, late_permission, early_permission, business_trip
    start_date: str
    end_date: str
    hours: float = 0.0
    is_paid: bool = True
    status: str = "approved"
    reason: str = ""


class LeaveStatusPayload(BaseModel):
    status: str  # approved, pending, rejected


@router.get("")
def list_leaves(
    employee_id: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    leave_type: Optional[str] = Query(None),
):
    with db_session() as conn:
        query = """
            SELECT l.*, e.name AS employee_name, e.employee_code, e.department
            FROM leaves l
            JOIN employees e ON l.employee_id = e.id
            WHERE 1=1
        """
        params = []
        if employee_id is not None:
            query += " AND l.employee_id = ?"
            params.append(employee_id)
        if status and status != "all":
            query += " AND l.status = ?"
            params.append(status)
        if leave_type and leave_type != "all":
            query += " AND l.leave_type = ?"
            params.append(leave_type)
        query += " ORDER BY l.start_date DESC, l.id DESC"
        rows = [dict(r) for r in conn.execute(query, params).fetchall()]
    return {"leaves": rows}


@router.post("")
def create_leave(payload: LeavePayload):
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="تاريخ النهاية يجب أن يكون بعد تاريخ البداية")

    is_paid = 0 if payload.leave_type == "unpaid" else (1 if payload.is_paid else 0)
    with db_session() as conn:
        emp = conn.execute("SELECT id FROM employees WHERE id = ?", (payload.employee_id,)).fetchone()
        if not emp:
            raise HTTPException(status_code=404, detail="الموظف غير موجود")

        cur = conn.execute(
            """
            INSERT INTO leaves (
                employee_id, leave_type, start_date, end_date, hours,
                is_paid, status, reason, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.employee_id,
                payload.leave_type,
                payload.start_date,
                payload.end_date,
                payload.hours,
                is_paid,
                payload.status,
                payload.reason.strip(),
                now_iso(),
            ),
        )
        row = conn.execute(
            """
            SELECT l.*, e.name AS employee_name, e.employee_code, e.department
            FROM leaves l JOIN employees e ON l.employee_id = e.id
            WHERE l.id = ?
            """,
            (cur.lastrowid,),
        ).fetchone()
    return dict(row)


@router.patch("/{leave_id}/status")
def update_leave_status(leave_id: int, payload: LeaveStatusPayload):
    with db_session() as conn:
        existing = conn.execute("SELECT id FROM leaves WHERE id = ?", (leave_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="الطلب غير موجود")
        conn.execute("UPDATE leaves SET status = ? WHERE id = ?", (payload.status, leave_id))
    return {"ok": True}


@router.delete("/{leave_id}")
def delete_leave(leave_id: int):
    with db_session() as conn:
        conn.execute("DELETE FROM leaves WHERE id = ?", (leave_id,))
    return {"ok": True}
