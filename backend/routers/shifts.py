from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from database import db_session

router = APIRouter(prefix="/api/shifts", tags=["shifts"])


class ShiftPayload(BaseModel):
    name: str
    start_time: str
    end_time: str
    grace_minutes: int = 15
    early_leave_grace: int = 10
    overtime_min_minutes: int = 30
    break_minutes: int = 0
    is_overnight: bool = False
    is_default: bool = False


class HolidayPayload(BaseModel):
    name: str
    date: str


@router.get("")
def list_shifts():
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM shifts ORDER BY is_default DESC, id ASC").fetchall()
        holidays = conn.execute("SELECT * FROM holidays ORDER BY date ASC").fetchall()
    return {
        "shifts": [dict(r) for r in rows],
        "holidays": [dict(h) for h in holidays],
    }


@router.post("")
def create_shift(payload: ShiftPayload):
    with db_session() as conn:
        if payload.is_default:
            conn.execute("UPDATE shifts SET is_default = 0")
        cur = conn.execute(
            """
            INSERT INTO shifts (
                name, start_time, end_time, grace_minutes, early_leave_grace,
                overtime_min_minutes, break_minutes, is_overnight, is_default
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.name.strip(),
                payload.start_time,
                payload.end_time,
                payload.grace_minutes,
                payload.early_leave_grace,
                payload.overtime_min_minutes,
                payload.break_minutes,
                1 if payload.is_overnight else 0,
                1 if payload.is_default else 0,
            ),
        )
        row = conn.execute("SELECT * FROM shifts WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@router.put("/{shift_id}")
def update_shift(shift_id: int, payload: ShiftPayload):
    with db_session() as conn:
        existing = conn.execute("SELECT * FROM shifts WHERE id = ?", (shift_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="الوردية غير موجودة")
        if payload.is_default:
            conn.execute("UPDATE shifts SET is_default = 0")
        conn.execute(
            """
            UPDATE shifts
            SET name = ?, start_time = ?, end_time = ?, grace_minutes = ?,
                early_leave_grace = ?, overtime_min_minutes = ?, break_minutes = ?,
                is_overnight = ?, is_default = ?
            WHERE id = ?
            """,
            (
                payload.name.strip(),
                payload.start_time,
                payload.end_time,
                payload.grace_minutes,
                payload.early_leave_grace,
                payload.overtime_min_minutes,
                payload.break_minutes,
                1 if payload.is_overnight else 0,
                1 if payload.is_default else 0,
                shift_id,
            ),
        )
        row = conn.execute("SELECT * FROM shifts WHERE id = ?", (shift_id,)).fetchone()
    return dict(row)


@router.delete("/{shift_id}")
def delete_shift(shift_id: int):
    with db_session() as conn:
        cnt = conn.execute("SELECT COUNT(*) AS cnt FROM shifts").fetchone()["cnt"]
        if cnt <= 1:
            raise HTTPException(status_code=400, detail="لا يمكن حذف الوردية الوحيدة في النظام")
        target = conn.execute("SELECT * FROM shifts WHERE id = ?", (shift_id,)).fetchone()
        if not target:
            raise HTTPException(status_code=404, detail="الوردية غير موجودة")

        fallback = conn.execute(
            "SELECT id FROM shifts WHERE id != ? ORDER BY is_default DESC, id ASC LIMIT 1",
            (shift_id,),
        ).fetchone()
        if fallback:
            conn.execute(
                "UPDATE employees SET shift_id = ? WHERE shift_id = ?",
                (fallback["id"], shift_id),
            )
            if target["is_default"] == 1:
                conn.execute("UPDATE shifts SET is_default = 1 WHERE id = ?", (fallback["id"],))
        conn.execute("DELETE FROM shifts WHERE id = ?", (shift_id,))
    return {"ok": True, "message": "تم حذف الوردية بنجاح"}


@router.post("/holidays")
def create_holiday(payload: HolidayPayload):
    with db_session() as conn:
        exists = conn.execute("SELECT id FROM holidays WHERE date = ?", (payload.date,)).fetchone()
        if exists:
            raise HTTPException(status_code=409, detail="هذا التاريخ مسجل كعطلة رسمية بالفعل")
        cur = conn.execute(
            "INSERT INTO holidays (name, date) VALUES (?, ?)",
            (payload.name.strip(), payload.date),
        )
        row = conn.execute("SELECT * FROM holidays WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@router.delete("/holidays/{holiday_id}")
def delete_holiday(holiday_id: int):
    with db_session() as conn:
        conn.execute("DELETE FROM holidays WHERE id = ?", (holiday_id,))
    return {"ok": True}
