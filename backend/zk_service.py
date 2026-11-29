import concurrent.futures
import csv
import io
import socket
import struct
import threading
import time
from datetime import datetime
from typing import Any, Dict, Generator, List, Optional

from zk import ZK, const


def get_local_ipv4() -> str:
    """Detect the active Wi-Fi/LAN IPv4 address of this machine."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.settimeout(0.5)
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except Exception:
        pass
    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127."):
                return ip
    except Exception:
        pass
    return "192.168.1.10"


def _probe_zk_port(ip: str, port: int, timeout: float) -> Optional[Dict[str, Any]]:
    start = time.perf_counter()
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(timeout)
            res = sock.connect_ex((ip, port))
            if res != 0:
                return None
        latency_ms = round((time.perf_counter() - start) * 1000, 1)
    except Exception:
        return None

    device_name = "جهاز ZKTeco (منفذ 4370 مفتوح)"
    serial_number = "غير متاح"
    verified = False
    try:
        zk = _create_zk(ip, port, 0, "tcp", True, timeout=2)
        conn = zk.connect()
        try:
            device_name = _safe_call(conn.get_device_name, "ZKTeco K14") or "ZKTeco K14"
            serial_number = _safe_call(conn.get_serialnumber, "غير متاح") or "غير متاح"
            verified = True
        finally:
            _safe_call(conn.disconnect)
    except Exception:
        pass

    return {
        "ip": ip,
        "port": port,
        "latency_ms": latency_ms,
        "device_name": device_name,
        "serial_number": serial_number,
        "verified": verified,
    }


def discover_devices(
    port: int = 4370,
    subnet: Optional[str] = None,
    timeout: float = 0.35,
) -> Dict[str, Any]:
    """Scan local /24 Wi-Fi/LAN subnet for ZKTeco devices listening on port 4370."""
    local_ip = get_local_ipv4()
    if subnet and subnet.strip():
        parts = [p for p in subnet.strip().split(".") if p != ""]
        prefix = ".".join(parts[:3]) if len(parts) >= 3 else ".".join(local_ip.split(".")[:3])
    else:
        prefix = ".".join(local_ip.split(".")[:3])

    targets = [f"{prefix}.{i}" for i in range(1, 255) if f"{prefix}.{i}" != local_ip]
    found: List[Dict[str, Any]] = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=64) as executor:
        futures = [executor.submit(_probe_zk_port, ip, int(port), timeout) for ip in targets]
        for fut in concurrent.futures.as_completed(futures):
            item = fut.result()
            if item:
                found.append(item)

    found.sort(key=lambda d: [int(x) for x in d["ip"].split(".")])
    return {
        "local_ip": local_ip,
        "subnet": f"{prefix}.0/24",
        "prefix": prefix,
        "devices": found,
    }


def _safe_call(fn, default=None):
    try:
        return fn()
    except Exception:
        return default


def _create_zk(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
    timeout: int = 10,
) -> ZK:
    force_udp = protocol.lower() == "udp"
    return ZK(
        ip,
        port=int(port),
        timeout=timeout,
        password=int(password),
        force_udp=force_udp,
        ommit_ping=bool(ommit_ping),
    )


def test_connection(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
) -> Dict[str, Any]:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=8)
    conn = zk.connect()
    try:
        conn.disable_device()
        _safe_call(conn.read_sizes)
        device_time = _safe_call(conn.get_time)
        return {
            "connected": True,
            "ip": ip,
            "port": port,
            "protocol": protocol,
            "serial_number": _safe_call(conn.get_serialnumber, "غير متاح") or "غير متاح",
            "firmware_version": _safe_call(conn.get_firmware_version, "غير متاح") or "غير متاح",
            "platform": _safe_call(conn.get_platform, "غير متاح") or "غير متاح",
            "device_name": _safe_call(conn.get_device_name, "ZKTeco K14") or "ZKTeco K14",
            "mac": _safe_call(conn.get_mac, "غير متاح") or "غير متاح",
            "device_time": device_time.strftime("%Y-%m-%d %H:%M:%S") if device_time else None,
            "users_count": getattr(conn, "users", 0) or 0,
            "users_cap": getattr(conn, "users_cap", 0) or 0,
            "fingers_count": getattr(conn, "fingers", 0) or 0,
            "fingers_cap": getattr(conn, "fingers_cap", 0) or 0,
            "records_count": getattr(conn, "records", 0) or 0,
            "records_cap": getattr(conn, "records_cap", 0) or 0,
        }
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def sync_time(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
) -> str:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=8)
    conn = zk.connect()
    try:
        conn.disable_device()
        now = datetime.now()
        conn.set_time(now)
        return now.strftime("%Y-%m-%d %H:%M:%S")
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def restart_device(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
) -> None:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=8)
    conn = zk.connect()
    try:
        conn.restart()
    finally:
        _safe_call(conn.disconnect)


def poweroff_device(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
) -> None:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=8)
    conn = zk.connect()
    try:
        conn.poweroff()
    finally:
        _safe_call(conn.disconnect)


def test_voice(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
    index: int = 0,
) -> None:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=8)
    conn = zk.connect()
    try:
        conn.disable_device()
        conn.test_voice(index=index)
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def clear_attendance(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
) -> None:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=15)
    conn = zk.connect()
    try:
        conn.disable_device()
        conn.clear_attendance()
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def pull_users(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
) -> List[Dict[str, Any]]:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=20)
    conn = zk.connect()
    try:
        conn.disable_device()
        users = conn.get_users() or []
        templates = _safe_call(conn.get_templates, []) or []
        fp_counts: Dict[int, int] = {}
        for tpl in templates:
            uid = getattr(tpl, "uid", None)
            if uid is not None:
                fp_counts[uid] = fp_counts.get(uid, 0) + 1

        result: List[Dict[str, Any]] = []
        for u in users:
            uid = int(u.uid)
            user_id = str(u.user_id).strip() if u.user_id is not None else str(uid)
            name = (u.name or "").strip() or f"موظف {user_id}"
            priv = int(u.privilege) if u.privilege is not None else 0
            # Normalize admin privilege value to 14 if pyzk constant matches
            if priv == const.USER_ADMIN:
                priv = 14
            card = str(u.card) if getattr(u, "card", None) else ""
            result.append(
                {
                    "uid": uid,
                    "employee_code": user_id,
                    "name": name,
                    "privilege": priv,
                    "card_number": card if card != "0" else "",
                    "fingerprint_count": fp_counts.get(uid, 0),
                }
            )
        return result
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def _truncate_zk_name(name: str, max_bytes: int = 24) -> str:
    encoded = (name or "").strip().encode("utf-8")[:max_bytes]
    return encoded.decode("utf-8", errors="ignore").strip()


def push_user(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
    uid: Optional[int] = None,
    user_id: str = "",
    name: str = "",
    privilege: int = 0,
    user_password: str = "",
    card: int = 0,
) -> int:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=12)
    conn = zk.connect()
    try:
        conn.disable_device()
        target_uid = uid
        if target_uid is None:
            existing = conn.get_users() or []
            used_uids = {int(u.uid) for u in existing}
            for u in existing:
                if str(u.user_id).strip() == str(user_id).strip():
                    target_uid = int(u.uid)
                    break
            if target_uid is None:
                if str(user_id).isdigit() and int(user_id) not in used_uids and 1 <= int(user_id) <= 65535:
                    target_uid = int(user_id)
                else:
                    target_uid = (max(used_uids) + 1) if used_uids else 1

        zk_priv = const.USER_ADMIN if int(privilege) >= 14 else const.USER_DEFAULT
        conn.set_user(
            uid=int(target_uid),
            name=_truncate_zk_name(name, 24),
            privilege=zk_priv,
            password=str(user_password or "")[:8],
            group_id="",
            user_id=str(user_id),
            card=int(card or 0),
        )
        return int(target_uid)
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def push_users_bulk(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
    users_list: List[Dict[str, Any]] = (),
    remove_others: bool = False,
) -> Dict[str, Any]:
    """Push a list of employees to ZKTeco K14 in a single connection, preserving existing UIDs/fingerprints."""
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=30)
    conn = zk.connect()
    try:
        conn.disable_device()
        existing = conn.get_users() or []
        code_to_uid: Dict[str, int] = {}
        used_uids: set[int] = set()
        for u in existing:
            u_uid = int(u.uid)
            used_uids.add(u_uid)
            u_code = str(u.user_id).strip() if u.user_id is not None else str(u_uid)
            code_to_uid[u_code] = u_uid

        assigned_uids: Dict[str, int] = {}
        target_codes: set[str] = set()
        pushed = 0

        for emp in users_list:
            code = str(emp["employee_code"]).strip()
            if not code:
                continue
            target_codes.add(code)

            target_uid = code_to_uid.get(code)
            if target_uid is None:
                pref_uid = emp.get("device_uid")
                if pref_uid and int(pref_uid) not in used_uids and 1 <= int(pref_uid) <= 65535:
                    target_uid = int(pref_uid)
                elif code.isdigit() and int(code) not in used_uids and 1 <= int(code) <= 65535:
                    target_uid = int(code)
                else:
                    target_uid = (max(used_uids) + 1) if used_uids else 1
            used_uids.add(target_uid)

            card_raw = str(emp.get("card_number") or "").strip()
            card_val = int(card_raw) if card_raw.isdigit() else 0
            priv_val = const.USER_ADMIN if int(emp.get("privilege") or 0) >= 14 else const.USER_DEFAULT

            conn.set_user(
                uid=int(target_uid),
                name=_truncate_zk_name(emp.get("name") or f"User {code}", 24),
                privilege=priv_val,
                password="",
                group_id="",
                user_id=code,
                card=card_val,
            )
            assigned_uids[code] = int(target_uid)
            pushed += 1

        removed = 0
        if remove_others:
            for u in existing:
                u_code = str(u.user_id).strip() if u.user_id is not None else str(u.uid)
                if u_code not in target_codes:
                    conn.delete_user(uid=int(u.uid))
                    removed += 1

        return {"pushed": pushed, "removed": removed, "assigned_uids": assigned_uids}
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def delete_device_user(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
    uid: Optional[int] = None,
    user_id: Optional[str] = None,
) -> None:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=12)
    conn = zk.connect()
    try:
        conn.disable_device()
        if uid is not None:
            conn.delete_user(uid=int(uid))
        elif user_id is not None:
            conn.delete_user(user_id=str(user_id))
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def pull_attendance(
    ip: str,
    port: int = 4370,
    password: int = 0,
    protocol: str = "tcp",
    ommit_ping: bool = True,
) -> List[Dict[str, Any]]:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=30)
    conn = zk.connect()
    try:
        conn.disable_device()
        attendances = conn.get_attendance() or []
        logs: List[Dict[str, Any]] = []
        for att in attendances:
            ts = att.timestamp
            if not isinstance(ts, datetime):
                continue
            logs.append(
                {
                    "employee_code": str(att.user_id).strip(),
                    "timestamp": ts.strftime("%Y-%m-%d %H:%M:%S"),
                    "verify_mode": int(getattr(att, "status", 1) or 1),
                    "punch_type": int(getattr(att, "punch", 0) or 0),
                }
            )
        return logs
    finally:
        _safe_call(conn.enable_device)
        _safe_call(conn.disconnect)


def live_capture_generator(
    ip: str,
    port: int,
    password: int,
    protocol: str,
    ommit_ping: bool,
    stop_event: threading.Event,
) -> Generator[Dict[str, Any], None, None]:
    zk = _create_zk(ip, port, password, protocol, ommit_ping, timeout=15)
    conn = zk.connect()
    try:
        for att in conn.live_capture(new_timeout=2):
            if stop_event.is_set():
                break
            if att is None:
                yield {"heartbeat": True}
                continue
            ts = att.timestamp
            yield {
                "heartbeat": False,
                "employee_code": str(att.user_id).strip(),
                "timestamp": ts.strftime("%Y-%m-%d %H:%M:%S") if isinstance(ts, datetime) else str(ts),
                "verify_mode": int(getattr(att, "status", 1) or 1),
                "punch_type": int(getattr(att, "punch", 0) or 0),
            }
    finally:
        _safe_call(conn.end_live_capture)
        _safe_call(conn.disconnect)


def parse_attlog_dat(content_bytes: bytes) -> List[Dict[str, Any]]:
    """Parse ZKTeco USB attlog.dat (tab/whitespace-separated text lines)."""
    text = None
    for enc in ("utf-8-sig", "utf-8", "cp1256", "latin-1"):
        try:
            text = content_bytes.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    if text is None:
        return []

    records: List[Dict[str, Any]] = []
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        # Typical format: <user_id>\t<YYYY-MM-DD HH:MM:SS>\t<status>\t<punch>\t...
        parts = [p.strip() for p in line.split("\t") if p.strip() != ""]
        if len(parts) < 2:
            # Fallback whitespace split when spaces separate columns
            tokens = line.split()
            if len(tokens) >= 3:
                user_id = tokens[0]
                ts_str = f"{tokens[1]} {tokens[2]}"
                verify_mode = int(tokens[3]) if len(tokens) > 3 and tokens[3].isdigit() else 1
                punch_type = int(tokens[4]) if len(tokens) > 4 and tokens[4].isdigit() else 0
            else:
                continue
        else:
            user_id = parts[0]
            ts_str = parts[1]
            verify_mode = int(parts[2]) if len(parts) > 2 and parts[2].isdigit() else 1
            punch_type = int(parts[3]) if len(parts) > 3 and parts[3].isdigit() else 0

        # Validate timestamp
        parsed_ts = None
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y/%m/%d %H:%M:%S", "%d-%m-%Y %H:%M:%S"):
            try:
                parsed_ts = datetime.strptime(ts_str, fmt)
                break
            except ValueError:
                continue
        if parsed_ts is None:
            continue

        records.append(
            {
                "employee_code": user_id,
                "timestamp": parsed_ts.strftime("%Y-%m-%d %H:%M:%S"),
                "verify_mode": verify_mode,
                "punch_type": punch_type,
            }
        )
    return records


def _decode_clean_name(raw_bytes: bytes) -> str:
    raw = raw_bytes.split(b"\x00", 1)[0]
    for enc in ("utf-8", "cp1256", "latin-1"):
        try:
            return raw.decode(enc).strip()
        except UnicodeDecodeError:
            continue
    return ""


def parse_users_csv_or_dat(filename: str, content_bytes: bytes) -> List[Dict[str, Any]]:
    """Parse CSV/TSV employee files or best-effort ZKTeco user.dat binary files."""
    lower = (filename or "").lower()
    if lower.endswith(".dat"):
        # Attempt 72-byte ZKTeco user.dat struct, then 28-byte struct
        users: List[Dict[str, Any]] = []
        length = len(content_bytes)
        if length >= 72 and length % 72 == 0:
            for i in range(0, length, 72):
                chunk = content_bytes[i : i + 72]
                uid, priv = struct.unpack("<HB", chunk[:3])
                name = _decode_clean_name(chunk[11:35])
                card = struct.unpack("<I", chunk[35:39])[0]
                user_id = _decode_clean_name(chunk[48:57]) or str(uid)
                if uid > 0:
                    users.append(
                        {
                            "uid": uid,
                            "employee_code": user_id,
                            "name": name or f"موظف {user_id}",
                            "privilege": 14 if priv >= 14 else 0,
                            "card_number": str(card) if card else "",
                        }
                    )
            if users:
                return users

        if length >= 28 and length % 28 == 0:
            for i in range(0, length, 28):
                chunk = content_bytes[i : i + 28]
                uid, priv = struct.unpack("<HB", chunk[:3])
                name = _decode_clean_name(chunk[8:16])
                card = struct.unpack("<I", chunk[16:20])[0]
                user_id = str(struct.unpack("<I", chunk[24:28])[0] or uid)
                if uid > 0:
                    users.append(
                        {
                            "uid": uid,
                            "employee_code": user_id,
                            "name": name or f"موظف {user_id}",
                            "privilege": 14 if priv >= 14 else 0,
                            "card_number": str(card) if card else "",
                        }
                    )
            if users:
                return users

        # Fallback: try decoding as text in case user uploaded a text export named .dat
    text = None
    for enc in ("utf-8-sig", "utf-8", "cp1256", "latin-1"):
        try:
            text = content_bytes.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    if not text:
        return []

    sample = text[:1024]
    delimiter = "\t" if "\t" in sample else (";" if ";" in sample else ",")
    reader = csv.reader(io.StringIO(text), delimiter=delimiter)
    rows = [r for r in reader if any(cell.strip() for cell in r)]
    if not rows:
        return []

    header_tokens = [h.strip().lower() for h in rows[0]]
    has_header = any(
        k in header_tokens
        for k in ("employee_code", "code", "user_id", "id", "name", "الاسم", "الكود", "رقم الموظف")
    )
    start_idx = 1 if has_header else 0

    def find_col(candidates: List[str], fallback: Optional[int]) -> Optional[int]:
        if not has_header:
            return fallback
        for idx, h in enumerate(header_tokens):
            if h in candidates:
                return idx
        return None

    col_code = find_col(["employee_code", "code", "user_id", "id", "الكود", "رقم الموظف"], 0)
    col_name = find_col(["name", "full_name", "الاسم", "اسم الموظف"], 1)
    col_dept = find_col(["department", "dept", "القسم"], 2)
    col_title = find_col(["job_title", "title", "المسمى الوظيفي", "الوظيفة"], 3)
    col_salary = find_col(["base_salary", "salary", "الراتب", "الراتب الأساسي"], 4)
    col_card = find_col(["card_number", "card", "رقم الكارت"], None)

    parsed_users: List[Dict[str, Any]] = []
    for r in rows[start_idx:]:
        code = r[col_code].strip() if col_code is not None and col_code < len(r) else ""
        name = r[col_name].strip() if col_name is not None and col_name < len(r) else ""
        if not code:
            continue
        dept = r[col_dept].strip() if col_dept is not None and col_dept < len(r) else "عام"
        title = r[col_title].strip() if col_title is not None and col_title < len(r) else ""
        salary_raw = r[col_salary].strip() if col_salary is not None and col_salary < len(r) else "0"
        card = r[col_card].strip() if col_card is not None and col_card < len(r) else ""
        try:
            salary = float(salary_raw.replace(",", "")) if salary_raw else 0.0
        except ValueError:
            salary = 0.0
        parsed_users.append(
            {
                "employee_code": code,
                "name": name or f"موظف {code}",
                "department": dept or "عام",
                "job_title": title,
                "base_salary": salary,
                "card_number": card,
                "privilege": 0,
            }
        )
    return parsed_users


def _cell_str(val: Any) -> str:
    if val is None:
        return ""
    if isinstance(val, float) and val.is_integer():
        return str(int(val))
    return str(val).strip()


def parse_employees_excel(content_bytes: bytes) -> List[Dict[str, Any]]:
    """Parse an .xlsx Excel workbook of employees with Arabic or English headers."""
    from openpyxl import load_workbook

    wb = load_workbook(io.BytesIO(content_bytes), data_only=True)
    ws = wb.active
    raw_rows = list(ws.iter_rows(values_only=True))
    rows = [r for r in raw_rows if r and any(c is not None and str(c).strip() != "" for c in r)]
    if not rows:
        return []

    def norm(h: Any) -> str:
        return str(h or "").strip().lower()

    code_keys = ("employee_code", "code", "user_id", "id", "الكود", "كود الموظف", "رقم الموظف")
    name_keys = ("name", "full_name", "الاسم", "الاسم الكامل", "اسم الموظف")

    header_row_idx = None
    for idx, r in enumerate(rows[:10]):
        toks = [norm(h) for h in r]
        has_code = any(any(k in tok for k in code_keys) for tok in toks)
        has_name = any(any(k in tok for k in name_keys) for tok in toks)
        if has_code and has_name:
            header_row_idx = idx
            break

    has_header = header_row_idx is not None
    header_tokens = [norm(h) for h in rows[header_row_idx]] if has_header else []
    start_idx = (header_row_idx + 1) if has_header else 0

    def find_col(candidates: tuple[str, ...], fallback: Optional[int]) -> Optional[int]:
        if not has_header:
            return fallback
        for idx, tok in enumerate(header_tokens):
            if tok in candidates or any(c in tok for c in candidates):
                return idx
        return None

    col_code = find_col(code_keys, 0)
    col_name = find_col(name_keys, 1)
    col_dept = find_col(("department", "dept", "القسم"), 2)
    col_title = find_col(("job_title", "title", "المسمى الوظيفي", "الوظيفة"), 3)
    col_phone = find_col(("phone", "mobile", "الهاتف", "رقم الهاتف", "الموبايل"), 4)
    col_card = find_col(("card_number", "card", "رقم الكارت", "الكارت"), 5)
    col_salary = find_col(("base_salary", "salary", "الراتب", "الراتب الأساسي"), 6)
    col_priv = find_col(("privilege", "admin", "الصلاحية"), 7)

    parsed: List[Dict[str, Any]] = []
    for r in rows[start_idx:]:
        code = _cell_str(r[col_code]) if col_code is not None and col_code < len(r) else ""
        if not code or code.startswith("تصميم وتطوير") or code == "الإجمالي":
            continue
        name = _cell_str(r[col_name]) if col_name is not None and col_name < len(r) else ""
        if col_name is not None and not name:
            # Skip merged banner/footer rows that only populate the first column
            continue
        dept = _cell_str(r[col_dept]) if col_dept is not None and col_dept < len(r) else "عام"
        title = _cell_str(r[col_title]) if col_title is not None and col_title < len(r) else ""
        phone = _cell_str(r[col_phone]) if col_phone is not None and col_phone < len(r) else ""
        card = _cell_str(r[col_card]) if col_card is not None and col_card < len(r) else ""
        sal_raw = _cell_str(r[col_salary]) if col_salary is not None and col_salary < len(r) else "0"
        priv_raw = _cell_str(r[col_priv]).lower() if col_priv is not None and col_priv < len(r) else "0"

        try:
            salary = float(sal_raw.replace(",", "")) if sal_raw else 0.0
        except ValueError:
            salary = 0.0

        if priv_raw in ("14", "admin", "مدير", "مشرف"):
            privilege = 14
        else:
            privilege = 0

        parsed.append(
            {
                "employee_code": code,
                "name": name or f"موظف {code}",
                "department": dept or "عام",
                "job_title": title,
                "phone": phone,
                "card_number": card,
                "base_salary": salary,
                "privilege": privilege,
            }
        )
    return parsed
