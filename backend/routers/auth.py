from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from database import db_session, hash_password, now_iso, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginPayload(BaseModel):
    username: str
    password: str


class ChangePasswordPayload(BaseModel):
    username: str = "admin"
    current_password: str
    new_password: str


@router.get("/status")
def auth_status():
    with db_session() as conn:
        row = conn.execute("SELECT username, password_hash, role, updated_at FROM users ORDER BY id ASC LIMIT 1").fetchone()
        if not row:
            return {"username": "admin", "role": "admin", "is_default_password": True}
        return {
            "username": row["username"],
            "role": row["role"],
            "is_default_password": verify_password("admin", row["password_hash"]),
            "updated_at": row["updated_at"],
        }


@router.post("/login")
def login(payload: LoginPayload):
    uname = payload.username.strip()
    if not uname or not payload.password:
        raise HTTPException(status_code=400, detail="اسم المستخدم وكلمة المرور مطلوبان / Username and password are required")

    with db_session() as conn:
        row = conn.execute("SELECT * FROM users WHERE LOWER(username) = LOWER(?)", (uname,)).fetchone()
        if not row or not verify_password(payload.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="اسم المستخدم أو كلمة المرور غير صحيحة / Invalid username or password")
        return {
            "ok": True,
            "username": row["username"],
            "role": row["role"],
            "is_default_password": verify_password("admin", row["password_hash"]),
        }


@router.post("/change-password")
def change_password(payload: ChangePasswordPayload):
    uname = (payload.username or "admin").strip()
    if not payload.current_password or not payload.new_password:
        raise HTTPException(status_code=400, detail="يرجى إدخال كلمة المرور الحالية والجديدة / Current and new passwords are required")
    if len(payload.new_password) < 4:
        raise HTTPException(status_code=400, detail="يجب ألا تقل كلمة المرور الجديدة عن 4 أحرف / New password must be at least 4 characters")

    with db_session() as conn:
        row = conn.execute("SELECT * FROM users WHERE LOWER(username) = LOWER(?)", (uname,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="المستخدم غير موجود / User not found")
        if not verify_password(payload.current_password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="كلمة المرور الحالية غير صحيحة / Current password is incorrect")
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
            (hash_password(payload.new_password), now_iso(), row["id"]),
        )
        return {"ok": True, "username": row["username"], "message": "تم تغيير كلمة المرور بنجاح"}
