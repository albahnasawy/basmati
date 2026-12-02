<p align="center">
  <img src="assets/logo.png" width="110" alt="Basmati Pro Logo — شعار بصمتي Pro" />
</p>

<h1 align="center">بصمتي Pro — Basmati Pro (ZKTeco Attendance & Payroll)</h1>

<p align="center">
  <a href="#العربية">العربية (RTL)</a> •
  <a href="#english">English (LTR)</a> •
  <a href="CHANGELOG.md">Changelog</a> •
  <a href="PRIVACY.md">Privacy Policy</a> •
  <a href="MICROSOFT_STORE.md">Microsoft Store Guide</a>
</p>

---

## العربية

تطبيق سطح مكتب ثنائي اللغة (**العربية RTL** و**الإنجليزية LTR**) بواجهة **Windows 11**، يدعم **تعدد الأجهزة والفروع**، وشاشة **تسجيل الدخول**، والتحديث عن بُعد، ومبني بـ **Electron + React + TypeScript + Tailwind CSS** مع خادم خلفي مدمج بـ **Python FastAPI + pyzk + SQLite**.

### المميزات الرئيسية

- **ثنائي اللغة (عربي RTL / إنجليزي LTR) مع شاشة دخول آمنة**:
  - التبديل الفوري بين العربية والإنجليزية من شاشة تسجيل الدخول أو الشريط العلوي أو الإعدادات.
  - تسجيل دخول افتراضي (`admin` / `admin`) مشفر محلياً بـ `PBKDF2-SHA256` مع إمكانية تغيير كلمة المرور من الإعدادات.
- **السحب بالواي فاي (Wi-Fi) والشبكة المحلية (LAN) وتعدد الأجهزة**:
  - توصيل أجهزة **ZKTeco** (منفذ `4370` مثل `K14 / K20 / K30 / K40 / iClock / F18`) بالراوتر عبر الإيثرنت أو الشبكة المحلية.
  - بحث تلقائي في الشبكة، إدارة عدة أجهزة/فروع، وسحب السجلات من جميع الأجهزة بضغطة واحدة.
- **مزامنة Excel ↔ أجهزة البصمة**:
  - تحميل قالب Excel واستيراد الموظفين ورفعهم للجهاز مع الحفاظ التام على البصمات والأسماء العربية.
- **الحضور، الورديات، الإجازات، والرواتب**:
  - المراقبة الحية (`Real-Time`) + استيراد فلاشة USB (`attlog.dat` / `user.dat`).
  - ورديات مرنة (بما فيها الليلية)، عطلات رسمية، إجازات وأذونات، وحساب آلي للرواتب والإضافي والخصومات.
  - تصدير **Excel (`.xlsx`)** و**PDF (A4)**.
- **حفظ محلي دائم ونسخ احتياطي**:
  - تُحفظ قاعدة البيانات `zk_attendance.db` في `%APPDATA%\Basmati Pro` مع نسخ احتياطي واستعادة (`.db`).

### التثبيت والتشغيل

1. شغّل ملف التثبيت `release/Basmati-Pro-Setup-1.2.0.exe` (لا يتطلب تثبيت Python أو Node.js).
2. بيانات الدخول الافتراضية: اسم المستخدم `admin` وكلمة المرور `admin` (يُنصح بتغييرها من **الإعدادات**).
3. للتشغيل من مجلد التطوير: افتح [start.bat](start.bat).

---

## English

A bilingual (**Arabic RTL** & **English LTR**) **Windows 11** desktop application for **Multi-Device ZKTeco Biometric Attendance & Payroll Management**, featuring built-in authentication, real-time monitoring, remote update notifications, and an embedded **Python FastAPI + pyzk + SQLite** backend.

### Key Features

- **Full Bilingual UI (Arabic RTL / English LTR) & Login Security**:
  - Instant switching between Arabic (RTL) and English (LTR) from the login screen, header bar, or Settings.
  - Built-in login screen (default `admin` / `admin`) backed by salted `PBKDF2-SHA256` password hashing, with password change in Settings and quick lock/sign-out in the header.
- **Multi-Device Wi-Fi / LAN Auto Discovery**:
  - Compatible with ZKTeco protocol devices on port `4370` (`K14`, `K20`, `K30`, `K40`, `iClock`, `F18`, and similar models).
  - Manage multiple branch/department devices and sync all active devices in one click.
- **Excel ↔ Device Sync & USB Fallback**:
  - Download an Excel employee template, import employees in bulk, and push users to any selected device while preserving existing fingerprint templates.
  - Offline USB import support for `attlog.dat` and `user.dat`.
- **Attendance, Shifts, Leaves & Payroll**:
  - Real-time punch stream (`SSE`), flexible/overnight shifts, public holidays, leaves/permissions, and automated payroll with overtime and deductions.
  - Formatted **Excel (`.xlsx`)** and **A4 PDF** report exports.
- **Local Persistence & Microsoft Store Ready**:
  - All data is stored locally in `%APPDATA%\Basmati Pro\zk_attendance.db` with one-click `.db` backup & restore.
  - Includes [PRIVACY.md](PRIVACY.md), [LICENSE.txt](LICENSE.txt), and [MICROSOFT_STORE.md](MICROSOFT_STORE.md) for Microsoft Partner Center submission.

### Installation & Quick Start

1. Run `release/Basmati-Pro-Setup-1.2.0.exe` on any Windows 10/11 (x64) PC (no Python or Node.js required).
2. Sign in with default credentials: username `admin` / password `admin` (change anytime under **Settings → Login Security**).
3. For local development startup, run [start.bat](start.bat).

---

## Credits & Contact — حقوق التصميم والتطوير
- **Designed & Developed by:** Right Advisor - Ahmed Al-Bahnasawy
- **Phone / WhatsApp:** `+201000823808`
- **Website:** https://rightadvisorgroup.com/studio
