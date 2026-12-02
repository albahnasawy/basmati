import json
import os
import random
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta
from typing import List

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from database import DB_PATH, DEFAULT_SETTINGS, db_session, get_all_settings, init_db, now_iso

APP_VERSION = "1.2.0"
GITHUB_REPO = "albahnasawy/basmati-pro-zkteco-k14"

router = APIRouter(prefix="/api/settings", tags=["settings"])


class SettingsPayload(BaseModel):
    company_name: str
    company_address: str = ""
    currency: str = "ج.م"
    app_language: str = "ar"
    device_ip: str = "192.168.1.201"
    device_port: int = 4370
    device_password: int = 0
    device_protocol: str = "tcp"
    ommit_ping: bool = True
    weekend_days: List[int] = [4, 5]
    overtime_multiplier: float = 1.5
    absence_deduction_days: float = 1.0
    work_days_per_month: int = 30


@router.get("")
def read_settings():
    with db_session() as conn:
        return get_all_settings(conn)


@router.put("")
def update_settings(payload: SettingsPayload):
    pairs = {
        "company_name": payload.company_name.strip() or DEFAULT_SETTINGS["company_name"],
        "company_address": payload.company_address.strip(),
        "currency": payload.currency.strip() or "ج.م",
        "app_language": "en" if payload.app_language == "en" else "ar",
        "device_ip": payload.device_ip.strip() or "192.168.1.201",
        "device_port": str(payload.device_port),
        "device_password": str(payload.device_password),
        "device_protocol": payload.device_protocol.lower(),
        "ommit_ping": "true" if payload.ommit_ping else "false",
        "weekend_days": json.dumps(sorted(set(int(d) for d in payload.weekend_days if 0 <= int(d) <= 6))),
        "overtime_multiplier": str(payload.overtime_multiplier),
        "absence_deduction_days": str(payload.absence_deduction_days),
        "work_days_per_month": str(max(1, payload.work_days_per_month)),
    }
    with db_session() as conn:
        for k, v in pairs.items():
            conn.execute(
                """
                INSERT INTO settings (key, value) VALUES (?, ?)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value
                """,
                (k, v),
            )
        return get_all_settings(conn)


@router.get("/backup")
def download_db_backup():
    if not os.path.exists(DB_PATH):
        raise HTTPException(status_code=404, detail="ملف قاعدة البيانات غير موجود")
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    return FileResponse(
        DB_PATH,
        media_type="application/octet-stream",
        filename=f"zk_attendance_backup_{stamp}.db",
    )


@router.get("/db-info")
def get_db_info():
    size_bytes = os.path.getsize(DB_PATH) if os.path.exists(DB_PATH) else 0
    return {"db_path": DB_PATH, "size_bytes": size_bytes}


@router.post("/restore")
async def restore_db_backup(file: UploadFile = File(...)):
    content = await file.read()
    if len(content) < 100 or not content.startswith(b"SQLite format 3\x00"):
        raise HTTPException(
            status_code=400,
            detail="ملف النسخة الاحتياطية غير صالح (يجب أن يكون ملف قاعدة بيانات SQLite .db)",
        )
    tmp_path = f"{DB_PATH}.restore_tmp"
    with open(tmp_path, "wb") as fh:
        fh.write(content)
    os.replace(tmp_path, DB_PATH)
    init_db()
    return {"ok": True, "message": "تم استعادة قاعدة البيانات بنجاح"}


def _parse_ver(v: str) -> tuple[int, ...]:
    cleaned = (v or "").strip().lstrip("vV")
    parts = []
    for seg in cleaned.split("."):
        digits = "".join(ch for ch in seg if ch.isdigit())
        parts.append(int(digits) if digits else 0)
    return tuple(parts or [0])


@router.get("/check-update")
def check_for_update():
    url = f"https://api.github.com/repos/{GITHUB_REPO}/releases/latest"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "Basmati-Pro-Updater",
        },
    )
    checked_at = now_iso()
    try:
        with urllib.request.urlopen(req, timeout=6) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        tag = str(data.get("tag_name") or "").strip()
        latest_ver = tag.lstrip("vV") or APP_VERSION
        has_update = _parse_ver(latest_ver) > _parse_ver(APP_VERSION)
        download_url = str(data.get("html_url") or f"https://github.com/{GITHUB_REPO}/releases")
        for asset in data.get("assets") or []:
            name = str(asset.get("name") or "").lower()
            if name.endswith(".exe"):
                download_url = str(asset.get("browser_download_url") or download_url)
                break
        return {
            "current_version": APP_VERSION,
            "latest_version": latest_ver,
            "has_update": has_update,
            "status": "update_available" if has_update else "up_to_date",
            "release_name": data.get("name") or f"الإصدار {tag}",
            "release_notes": data.get("body") or "",
            "download_url": download_url,
            "checked_at": checked_at,
            "message": (
                f"يتوفر تحديث جديد (v{latest_ver})!"
                if has_update
                else f"أنت تستخدم أحدث إصدار (v{APP_VERSION})"
            ),
        }
    except urllib.error.HTTPError as exc:
        msg = (
            "المستودع خاص أو لا توجد إصدارات منشورة علناً بعد"
            if exc.code in (401, 403, 404)
            else f"تعذر الاتصال بخادم التحديثات ({exc.code})"
        )
        return {
            "current_version": APP_VERSION,
            "latest_version": APP_VERSION,
            "has_update": False,
            "status": "unavailable",
            "release_name": "",
            "release_notes": "",
            "download_url": f"https://github.com/{GITHUB_REPO}/releases",
            "checked_at": checked_at,
            "message": msg,
        }
    except Exception:
        return {
            "current_version": APP_VERSION,
            "latest_version": APP_VERSION,
            "has_update": False,
            "status": "offline",
            "release_name": "",
            "release_notes": "",
            "download_url": f"https://github.com/{GITHUB_REPO}/releases",
            "checked_at": checked_at,
            "message": "تعذر الاتصال بالإنترنت للتحقق من التحديثات",
        }


@router.post("/demo-data")
def load_demo_data():
    rng = random.Random(42)
    today = date.today()
    ts_now = now_iso()

    with db_session() as conn:
        emp_cnt = conn.execute("SELECT COUNT(*) AS cnt FROM employees").fetchone()["cnt"]
        log_cnt = conn.execute("SELECT COUNT(*) AS cnt FROM attendance_logs").fetchone()["cnt"]
        if emp_cnt > 0 or log_cnt > 0:
            raise HTTPException(
                status_code=409,
                detail="لا يمكن تحميل بيانات تجريبية أثناء وجود بيانات فعلية في قاعدة البيانات",
            )

        # Ensure shifts exist
        conn.execute("DELETE FROM payroll_adjustments")
        conn.execute("DELETE FROM leaves")
        conn.execute("DELETE FROM attendance_logs")
        conn.execute("DELETE FROM holidays")
        conn.execute("DELETE FROM employees")
        conn.execute("DELETE FROM shifts")

        conn.execute(
            """
            INSERT INTO shifts (
                name, start_time, end_time, grace_minutes, early_leave_grace,
                overtime_min_minutes, break_minutes, is_overnight, is_default
            ) VALUES
            ('الوردية الصباحية', '09:00', '17:00', 15, 10, 30, 0, 0, 1),
            ('الوردية المسائية', '14:00', '22:00', 15, 10, 30, 0, 0, 0)
            """
        )
        shifts = conn.execute("SELECT id, name FROM shifts ORDER BY id ASC").fetchall()
        morning_id = shifts[0]["id"]
        evening_id = shifts[1]["id"]

        demo_employees = [
            ("101", 101, "أحمد محمد علي", "الإدارة", "مدير تنفيذي", "01012345001", "8841201", 14, 3, morning_id, 14500),
            ("102", 102, "سارة محمود حسن", "المحاسبة", "محاسب أول", "01012345002", "8841202", 0, 2, morning_id, 9500),
            ("103", 103, "كريم خالد إبراهيم", "الدعم الفني", "مهندس شبكات", "01012345003", "8841203", 0, 2, morning_id, 10800),
            ("104", 104, "منى عادل السيد", "الموارد البشرية", "أخصائي موارد بشرية", "01012345004", "", 0, 2, morning_id, 8500),
            ("105", 105, "يوسف طارق فؤاد", "المبيعات", "مسؤول مبيعات", "01012345005", "8841205", 0, 2, morning_id, 7800),
            ("106", 106, "هدى ناصر عبد الله", "المبيعات", "منسقة مبيعات", "01012345006", "", 0, 3, evening_id, 7200),
            ("107", 107, "عمر سامي مصطفى", "المخازن", "أمين مخزن", "01012345007", "8841207", 0, 2, morning_id, 6500),
            ("108", 108, "نورهان أيمن فتحي", "التسويق", "أخصائي تسويق رقمي", "01012345008", "", 0, 2, morning_id, 9000),
            ("109", 109, "مصطفى جمال حسين", "الدعم الفني", "فني صيانة", "01012345009", "8841209", 0, 2, evening_id, 6800),
            ("110", 110, "رنا وليد فاروق", "المحاسبة", "مراجع مالي", "01012345010", "", 0, 2, morning_id, 8800),
        ]

        emp_ids = {}
        for emp in demo_employees:
            cur = conn.execute(
                """
                INSERT INTO employees (
                    employee_code, device_uid, name, department, job_title, phone,
                    card_number, privilege, fingerprint_count, shift_id, base_salary, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
                """,
                (*emp, ts_now),
            )
            emp_ids[emp[0]] = cur.lastrowid

        cfg = get_all_settings(conn)
        weekend_days = set(int(d) for d in cfg["weekend_days"])

        # Add a holiday 10 days ago if not a weekend
        hol_day = today - timedelta(days=10)
        while hol_day.weekday() in weekend_days:
            hol_day -= timedelta(days=1)
        conn.execute(
            "INSERT OR IGNORE INTO holidays (name, date) VALUES (?, ?)",
            ("إجازة رسمية تجريبية", hol_day.strftime("%Y-%m-%d")),
        )

        # Add sample leaves & permissions
        leave_day_1 = (today - timedelta(days=4)).strftime("%Y-%m-%d")
        leave_day_2 = (today - timedelta(days=2)).strftime("%Y-%m-%d")
        conn.execute(
            """
            INSERT INTO leaves (employee_id, leave_type, start_date, end_date, hours, is_paid, status, reason, created_at)
            VALUES
            (?, 'annual', ?, ?, 0, 1, 'approved', 'إجازة سنوية اعتيادية', ?),
            (?, 'late_permission', ?, ?, 1.5, 1, 'approved', 'إذن تأخير صباحي', ?),
            (?, 'business_trip', ?, ?, 0, 1, 'approved', 'مأمورية زيارة عميل', ?)
            """,
            (
                emp_ids["104"], leave_day_1, leave_day_1, ts_now,
                emp_ids["102"], leave_day_2, leave_day_2, ts_now,
                emp_ids["105"], leave_day_2, leave_day_2, ts_now,
            ),
        )

        # Generate 22 days of realistic punches up to today
        for offset in range(21, -1, -1):
            d = today - timedelta(days=offset)
            d_str = d.strftime("%Y-%m-%d")
            if d.weekday() in weekend_days or d == hol_day:
                continue

            for emp in demo_employees:
                code = emp[0]
                shift_id = emp[9]
                is_evening = shift_id == evening_id
                base_in_h = 14 if is_evening else 9
                base_out_h = 22 if is_evening else 17

                # Skip if full-day leave
                if (code == "104" and d_str == leave_day_1) or (code == "105" and d_str == leave_day_2):
                    continue

                roll = rng.random()
                if roll < 0.08:
                    # Absent
                    continue

                # Check-in offset (-12 min early to +45 min late)
                if roll < 0.28:
                    in_offset = rng.randint(18, 48)  # late
                else:
                    in_offset = rng.randint(-12, 12)  # on time

                in_dt = datetime(d.year, d.month, d.day, base_in_h, 0) + timedelta(minutes=in_offset)
                conn.execute(
                    """
                    INSERT OR IGNORE INTO attendance_logs (
                        employee_code, timestamp, punch_type, verify_mode, source, device_ip
                    ) VALUES (?, ?, 0, 1, 'device', ?)
                    """,
                    (code, in_dt.strftime("%Y-%m-%d %H:%M:%S"), cfg["device_ip"]),
                )

                # Today: if current time hasn't passed checkout, or simulate incomplete punch occasionally
                if d == today and datetime.now().hour < base_out_h:
                    continue
                if roll > 0.94:
                    # Single incomplete punch
                    continue

                out_offset = rng.randint(-5, 75) if rng.random() < 0.35 else rng.randint(-10, 20)
                out_dt = datetime(d.year, d.month, d.day, base_out_h, 0) + timedelta(minutes=out_offset)
                conn.execute(
                    """
                    INSERT OR IGNORE INTO attendance_logs (
                        employee_code, timestamp, punch_type, verify_mode, source, device_ip
                    ) VALUES (?, ?, 1, 1, 'device', ?)
                    """,
                    (code, out_dt.strftime("%Y-%m-%d %H:%M:%S"), cfg["device_ip"]),
                )

        # Sample payroll bonus
        conn.execute(
            """
            INSERT INTO payroll_adjustments (employee_id, year, month, bonus, deduction, note)
            VALUES (?, ?, ?, 500, 0, 'حافز تميز شهري')
            """,
            (emp_ids["103"], today.year, today.month),
        )

    return {"ok": True, "message": "تم تحميل البيانات التجريبية (10 موظفين وسجلات 22 يوم) بنجاح"}


@router.post("/clear-data")
def clear_all_data():
    with db_session() as conn:
        conn.execute("DELETE FROM payroll_adjustments")
        conn.execute("DELETE FROM leaves")
        conn.execute("DELETE FROM attendance_logs")
        conn.execute("DELETE FROM holidays")
        conn.execute("DELETE FROM employees")
        conn.execute("DELETE FROM shifts")
        conn.execute(
            """
            INSERT INTO shifts (
                name, start_time, end_time, grace_minutes, early_leave_grace,
                overtime_min_minutes, break_minutes, is_overnight, is_default
            ) VALUES ('الوردية الصباحية', '09:00', '17:00', 15, 10, 30, 0, 0, 1)
            """
        )
    return {"ok": True, "message": "تم مسح جميع البيانات وإعادة تهيئة النظام"}
