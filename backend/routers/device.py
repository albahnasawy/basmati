import asyncio
import json
import queue
import threading
from typing import Optional

from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

import zk_service
from database import db_session, get_all_settings, now_iso

router = APIRouter(prefix="/api/device", tags=["device"])


class DeviceConnRequest(BaseModel):
    ip: Optional[str] = None
    port: Optional[int] = None
    password: Optional[int] = None
    protocol: Optional[str] = None
    ommit_ping: Optional[bool] = None
    overwrite_names: bool = False


class DiscoverRequest(BaseModel):
    subnet: Optional[str] = None
    port: int = 4370


@router.post("/discover")
def discover_lan_devices(req: Optional[DiscoverRequest] = None):
    subnet = req.subnet if req else None
    port = req.port if req else 4370
    try:
        return zk_service.discover_devices(port=port, subnet=subnet)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"فشل فحص الشبكة: {exc}")


def _resolve_params(req: Optional[DeviceConnRequest] = None) -> dict:
    with db_session() as conn:
        cfg = get_all_settings(conn)
    return {
        "ip": (req.ip if req and req.ip else cfg["device_ip"]).strip(),
        "port": int(req.port if req and req.port is not None else cfg["device_port"]),
        "password": int(req.password if req and req.password is not None else cfg["device_password"]),
        "protocol": (req.protocol if req and req.protocol else cfg["device_protocol"]).lower(),
        "ommit_ping": req.ommit_ping if req and req.ommit_ping is not None else cfg["ommit_ping"],
    }


def _get_default_shift_id(conn) -> Optional[int]:
    row = conn.execute("SELECT id FROM shifts WHERE is_default = 1 LIMIT 1").fetchone()
    if row:
        return row["id"]
    row = conn.execute("SELECT id FROM shifts LIMIT 1").fetchone()
    return row["id"] if row else None


def _ensure_employees_exist(conn, codes: set[str]) -> int:
    if not codes:
        return 0
    default_shift_id = _get_default_shift_id(conn)
    existing = {
        r["employee_code"]
        for r in conn.execute("SELECT employee_code FROM employees").fetchall()
    }
    created = 0
    ts = now_iso()
    for code in codes:
        if code and code not in existing:
            conn.execute(
                """
                INSERT OR IGNORE INTO employees (
                    employee_code, name, department, shift_id, status, created_at
                ) VALUES (?, ?, 'عام', ?, 'active', ?)
                """,
                (code, f"موظف {code}", default_shift_id, ts),
            )
            created += 1
    return created


@router.post("/test")
def test_device(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    try:
        return zk_service.test_connection(**p)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"تعذر الاتصال بجهاز البصمة ({p['ip']}:{p['port']}): {exc}",
        )


@router.post("/sync-time")
def sync_device_time(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    try:
        synced_to = zk_service.sync_time(**p)
        return {"ok": True, "synced_time": synced_to, "message": "تمت مزامنة وقت الجهاز بنجاح"}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل مزامنة الوقت: {exc}")


@router.post("/restart")
def restart_device(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    try:
        zk_service.restart_device(**p)
        return {"ok": True, "message": "تم إرسال أمر إعادة تشغيل الجهاز"}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل إعادة تشغيل الجهاز: {exc}")


@router.post("/poweroff")
def poweroff_device(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    try:
        zk_service.poweroff_device(**p)
        return {"ok": True, "message": "تم إرسال أمر إيقاف تشغيل الجهاز"}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل إيقاف تشغيل الجهاز: {exc}")


@router.post("/test-voice")
def test_device_voice(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    try:
        zk_service.test_voice(**p)
        return {"ok": True, "message": "تم إرسال اختبار الصوت للجهاز"}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل اختبار الصوت: {exc}")


@router.post("/clear-attendance")
def clear_device_attendance(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    try:
        zk_service.clear_attendance(**p)
        return {"ok": True, "message": "تم مسح سجلات الحضور من ذاكرة الجهاز بنجاح"}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل مسح سجلات الجهاز: {exc}")


@router.post("/pull-users")
def pull_device_users(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    overwrite_names = bool(req.overwrite_names) if req else False
    try:
        users = zk_service.pull_users(**p)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل سحب المستخدمين من الجهاز: {exc}")

    inserted = 0
    updated = 0
    with db_session() as conn:
        default_shift_id = _get_default_shift_id(conn)
        ts = now_iso()
        for u in users:
            existing = conn.execute(
                "SELECT id, name FROM employees WHERE employee_code = ?",
                (u["employee_code"],),
            ).fetchone()
            if existing:
                cur_name = (existing["name"] or "").strip()
                should_replace_name = (
                    overwrite_names
                    or not cur_name
                    or cur_name.startswith("موظف ")
                )
                new_name = u["name"] if (should_replace_name and u["name"].strip()) else cur_name
                conn.execute(
                    """
                    UPDATE employees
                    SET device_uid = ?,
                        name = ?,
                        privilege = ?,
                        card_number = CASE WHEN length(trim(?)) > 0 THEN ? ELSE card_number END,
                        fingerprint_count = ?
                    WHERE id = ?
                    """,
                    (
                        u["uid"],
                        new_name,
                        u["privilege"],
                        u["card_number"],
                        u["card_number"],
                        u["fingerprint_count"],
                        existing["id"],
                    ),
                )
                updated += 1
            else:
                conn.execute(
                    """
                    INSERT INTO employees (
                        employee_code, device_uid, name, department, card_number,
                        privilege, fingerprint_count, shift_id, status, created_at
                    ) VALUES (?, ?, ?, 'عام', ?, ?, ?, ?, 'active', ?)
                    """,
                    (
                        u["employee_code"],
                        u["uid"],
                        u["name"],
                        u["card_number"],
                        u["privilege"],
                        u["fingerprint_count"],
                        default_shift_id,
                        ts,
                    ),
                )
                inserted += 1

    return {
        "ok": True,
        "total_pulled": len(users),
        "inserted": inserted,
        "updated": updated,
        "message": f"تم سحب {len(users)} موظف (جديد: {inserted}، محدث: {updated})",
    }


@router.post("/pull-attendance")
def pull_device_attendance(req: Optional[DeviceConnRequest] = None):
    p = _resolve_params(req)
    try:
        logs = zk_service.pull_attendance(**p)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"فشل سحب سجلات الحضور من الجهاز: {exc}")

    inserted = 0
    with db_session() as conn:
        codes = {log["employee_code"] for log in logs}
        auto_created = _ensure_employees_exist(conn, codes)
        for log in logs:
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO attendance_logs (
                    employee_code, timestamp, punch_type, verify_mode, source, device_ip
                ) VALUES (?, ?, ?, ?, 'device', ?)
                """,
                (
                    log["employee_code"],
                    log["timestamp"],
                    log["punch_type"],
                    log["verify_mode"],
                    p["ip"],
                ),
            )
            if cur.rowcount > 0:
                inserted += 1

    skipped = len(logs) - inserted
    return {
        "ok": True,
        "total_pulled": len(logs),
        "inserted": inserted,
        "skipped_duplicates": skipped,
        "auto_created_employees": auto_created,
        "message": f"تم سحب {len(logs)} بصمة (جديد: {inserted}، مكرر: {skipped})",
    }


@router.get("/live")
async def live_attendance_stream(
    ip: Optional[str] = Query(None),
    port: Optional[int] = Query(None),
    password: Optional[int] = Query(None),
    protocol: Optional[str] = Query(None),
    ommit_ping: Optional[bool] = Query(None),
):
    req = DeviceConnRequest(
        ip=ip, port=port, password=password, protocol=protocol, ommit_ping=ommit_ping
    )
    p = _resolve_params(req)
    stop_event = threading.Event()
    event_q: queue.Queue = queue.Queue()

    def worker():
        try:
            for item in zk_service.live_capture_generator(
                p["ip"], p["port"], p["password"], p["protocol"], p["ommit_ping"], stop_event
            ):
                if stop_event.is_set():
                    break
                if not item.get("heartbeat"):
                    with db_session() as conn:
                        _ensure_employees_exist(conn, {item["employee_code"]})
                        conn.execute(
                            """
                            INSERT OR IGNORE INTO attendance_logs (
                                employee_code, timestamp, punch_type, verify_mode, source, device_ip
                            ) VALUES (?, ?, ?, ?, 'live', ?)
                            """,
                            (
                                item["employee_code"],
                                item["timestamp"],
                                item["punch_type"],
                                item["verify_mode"],
                                p["ip"],
                            ),
                        )
                        emp_row = conn.execute(
                            "SELECT name, department FROM employees WHERE employee_code = ?",
                            (item["employee_code"],),
                        ).fetchone()
                        if emp_row:
                            item["employee_name"] = emp_row["name"]
                            item["department"] = emp_row["department"]
                event_q.put(("data", item))
        except Exception as exc:
            event_q.put(("error", str(exc)))
        finally:
            event_q.put(("done", None))

    thread = threading.Thread(target=worker, daemon=True)
    thread.start()

    async def event_generator():
        try:
            yield f"data: {json.dumps({'connected': True, 'ip': p['ip']}, ensure_ascii=False)}\n\n"
            while True:
                try:
                    kind, payload = event_q.get_nowait()
                except queue.Empty:
                    await asyncio.sleep(0.35)
                    continue

                if kind == "data":
                    yield f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"
                elif kind == "error":
                    yield f"event: error\ndata: {json.dumps({'error': payload}, ensure_ascii=False)}\n\n"
                    break
                elif kind == "done":
                    break
        finally:
            stop_event.set()

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.post("/import-attlog")
async def import_attlog_file(file: UploadFile = File(...)):
    content = await file.read()
    records = zk_service.parse_attlog_dat(content)
    if not records:
        raise HTTPException(
            status_code=400,
            detail="لم يتم العثور على سجلات صالحة داخل الملف. تأكد أنه ملف attlog.dat من جهاز ZKTeco.",
        )

    inserted = 0
    with db_session() as conn:
        codes = {r["employee_code"] for r in records}
        auto_created = _ensure_employees_exist(conn, codes)
        for rec in records:
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO attendance_logs (
                    employee_code, timestamp, punch_type, verify_mode, source, note
                ) VALUES (?, ?, ?, ?, 'usb', ?)
                """,
                (
                    rec["employee_code"],
                    rec["timestamp"],
                    rec["punch_type"],
                    rec["verify_mode"],
                    f"USB: {file.filename}",
                ),
            )
            if cur.rowcount > 0:
                inserted += 1

    skipped = len(records) - inserted
    return {
        "ok": True,
        "parsed": len(records),
        "inserted": inserted,
        "skipped_duplicates": skipped,
        "auto_created_employees": auto_created,
        "message": f"تم استيراد {inserted} بصمة جديدة من ملف USB (إجمالي مقروء: {len(records)})",
    }


@router.post("/import-users")
async def import_users_file(file: UploadFile = File(...)):
    content = await file.read()
    users = zk_service.parse_users_csv_or_dat(file.filename or "", content)
    if not users:
        raise HTTPException(
            status_code=400,
            detail="لم يتم التعرف على بيانات موظفين صالحة في الملف.",
        )

    inserted = 0
    updated = 0
    with db_session() as conn:
        default_shift_id = _get_default_shift_id(conn)
        ts = now_iso()
        for u in users:
            existing = conn.execute(
                "SELECT id FROM employees WHERE employee_code = ?",
                (u["employee_code"],),
            ).fetchone()
            if existing:
                conn.execute(
                    """
                    UPDATE employees
                    SET name = CASE WHEN length(trim(?)) > 0 THEN ? ELSE name END,
                        department = COALESCE(NULLIF(?, ''), department),
                        job_title = COALESCE(NULLIF(?, ''), job_title),
                        card_number = COALESCE(NULLIF(?, ''), card_number),
                        base_salary = CASE WHEN ? > 0 THEN ? ELSE base_salary END
                    WHERE id = ?
                    """,
                    (
                        u["name"],
                        u["name"],
                        u.get("department", ""),
                        u.get("job_title", ""),
                        u.get("card_number", ""),
                        u.get("base_salary", 0),
                        u.get("base_salary", 0),
                        existing["id"],
                    ),
                )
                updated += 1
            else:
                conn.execute(
                    """
                    INSERT INTO employees (
                        employee_code, device_uid, name, department, job_title,
                        card_number, privilege, shift_id, base_salary, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
                    """,
                    (
                        u["employee_code"],
                        u.get("uid"),
                        u["name"],
                        u.get("department") or "عام",
                        u.get("job_title") or "",
                        u.get("card_number") or "",
                        u.get("privilege", 0),
                        default_shift_id,
                        u.get("base_salary", 0),
                        ts,
                    ),
                )
                inserted += 1

    return {
        "ok": True,
        "parsed": len(users),
        "inserted": inserted,
        "updated": updated,
        "message": f"تم استيراد {len(users)} موظف (جديد: {inserted}، محدث: {updated})",
    }
