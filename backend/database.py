import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime
from typing import Any, Dict

DATA_DIR = os.environ.get("ZK_DATA_DIR") or os.path.dirname(os.path.abspath(__file__))
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.path.join(DATA_DIR, "zk_attendance.db")

DEFAULT_SETTINGS: Dict[str, str] = {
    "company_name": "شركتي لإدارة الأعمال",
    "company_address": "",
    "currency": "ج.م",
    "device_ip": "192.168.1.201",
    "device_port": "4370",
    "device_password": "0",
    "device_protocol": "tcp",
    "ommit_ping": "true",
    "weekend_days": "[4,5]",
    "overtime_multiplier": "1.5",
    "absence_deduction_days": "1.0",
    "work_days_per_month": "30",
}


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with db_session() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS shifts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                start_time TEXT NOT NULL,
                end_time TEXT NOT NULL,
                grace_minutes INTEGER NOT NULL DEFAULT 15,
                early_leave_grace INTEGER NOT NULL DEFAULT 10,
                overtime_min_minutes INTEGER NOT NULL DEFAULT 30,
                break_minutes INTEGER NOT NULL DEFAULT 0,
                is_overnight INTEGER NOT NULL DEFAULT 0,
                is_default INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS employees (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_code TEXT NOT NULL UNIQUE,
                device_uid INTEGER,
                name TEXT NOT NULL,
                department TEXT DEFAULT 'عام',
                job_title TEXT DEFAULT '',
                phone TEXT DEFAULT '',
                card_number TEXT DEFAULT '',
                privilege INTEGER DEFAULT 0,
                fingerprint_count INTEGER DEFAULT 0,
                shift_id INTEGER REFERENCES shifts(id) ON DELETE SET NULL,
                base_salary REAL DEFAULT 0,
                status TEXT DEFAULT 'active',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS attendance_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_code TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                punch_type INTEGER DEFAULT 0,
                verify_mode INTEGER DEFAULT 1,
                source TEXT DEFAULT 'device',
                device_ip TEXT DEFAULT '',
                note TEXT DEFAULT '',
                UNIQUE(employee_code, timestamp)
            );

            CREATE INDEX IF NOT EXISTS idx_logs_emp_ts
                ON attendance_logs(employee_code, timestamp);
            CREATE INDEX IF NOT EXISTS idx_logs_ts
                ON attendance_logs(timestamp);

            CREATE TABLE IF NOT EXISTS leaves (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
                leave_type TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NOT NULL,
                hours REAL DEFAULT 0,
                is_paid INTEGER DEFAULT 1,
                status TEXT DEFAULT 'approved',
                reason TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS holidays (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                date TEXT NOT NULL UNIQUE
            );

            CREATE TABLE IF NOT EXISTS payroll_adjustments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
                year INTEGER NOT NULL,
                month INTEGER NOT NULL,
                bonus REAL DEFAULT 0,
                deduction REAL DEFAULT 0,
                note TEXT DEFAULT '',
                UNIQUE(employee_id, year, month)
            );
            """
        )

        # Seed default settings
        for key, value in DEFAULT_SETTINGS.items():
            conn.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
                (key, value),
            )

        # Seed default shift if shifts table is empty
        row = conn.execute("SELECT COUNT(*) AS cnt FROM shifts").fetchone()
        if row and row["cnt"] == 0:
            conn.execute(
                """
                INSERT INTO shifts (
                    name, start_time, end_time, grace_minutes, early_leave_grace,
                    overtime_min_minutes, break_minutes, is_overnight, is_default
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                ("الوردية الصباحية", "09:00", "17:00", 15, 10, 30, 0, 0, 1),
            )


def get_all_settings(conn: sqlite3.Connection) -> Dict[str, Any]:
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    raw = {r["key"]: r["value"] for r in rows}
    merged = {**DEFAULT_SETTINGS, **raw}
    return {
        "company_name": merged["company_name"],
        "company_address": merged["company_address"],
        "currency": merged["currency"],
        "device_ip": merged["device_ip"],
        "device_port": int(merged.get("device_port", "4370") or 4370),
        "device_password": int(merged.get("device_password", "0") or 0),
        "device_protocol": merged.get("device_protocol", "tcp"),
        "ommit_ping": merged.get("ommit_ping", "true").lower() == "true",
        "weekend_days": json.loads(merged.get("weekend_days", "[4,5]")),
        "overtime_multiplier": float(merged.get("overtime_multiplier", "1.5") or 1.5),
        "absence_deduction_days": float(merged.get("absence_deduction_days", "1.0") or 1.0),
        "work_days_per_month": int(merged.get("work_days_per_month", "30") or 30),
    }


def now_iso() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")
