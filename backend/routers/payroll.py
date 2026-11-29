from typing import Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

from database import db_session
from payroll_engine import compute_payroll

router = APIRouter(prefix="/api/payroll", tags=["payroll"])


class PayrollAdjustmentPayload(BaseModel):
    employee_id: int
    year: int
    month: int
    bonus: float = 0.0
    deduction: float = 0.0
    note: str = ""


@router.get("")
def get_payroll(
    year: int = Query(...),
    month: int = Query(...),
    department: Optional[str] = Query(None),
):
    with db_session() as conn:
        return compute_payroll(conn, year, month, department=department)


@router.put("/adjustment")
def upsert_payroll_adjustment(payload: PayrollAdjustmentPayload):
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO payroll_adjustments (employee_id, year, month, bonus, deduction, note)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(employee_id, year, month) DO UPDATE SET
                bonus = excluded.bonus,
                deduction = excluded.deduction,
                note = excluded.note
            """,
            (
                payload.employee_id,
                payload.year,
                payload.month,
                payload.bonus,
                payload.deduction,
                payload.note.strip(),
            ),
        )
    return {"ok": True, "message": "تم حفظ التعديل المالي بنجاح"}
