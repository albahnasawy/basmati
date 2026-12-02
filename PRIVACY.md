# Privacy Policy — بصمتي Pro (Basmati Pro)

**Effective Date:** December 2, 2026  
**Publisher:** Right Advisor - Ahmed Al-Bahnasawy  
**Contact:** +201000823808 | https://rightadvisorgroup.com/studio  

---

## English

**Basmati Pro** is an offline-first desktop application for Windows designed to manage employee attendance, shifts, leaves, and payroll with ZKTeco biometric devices on your local network (LAN/Wi-Fi).

1. **Local Data Storage:** All employee profiles, attendance punches, biometric device configurations, shift schedules, leave records, payroll calculations, and login credentials (stored as salted PBKDF2-SHA256 hashes) are stored **exclusively on your local computer** in an SQLite database inside `%APPDATA%`.
2. **No Cloud Telemetry or Tracking:** Basmati Pro does not collect, sell, or transmit your employee records, attendance logs, or financial data to any external server or third party.
3. **Network Access:** Network communication is used only for:
   - Connecting directly to your ZKTeco biometric devices on your local network (port 4370 TCP/UDP).
   - Optional manual or startup update checks against the official GitHub Releases API (`api.github.com`) to notify you when a new version is available.
4. **User Control:** You can export, back up (`.db`), restore, or permanently erase your local data at any time from the Settings page.

---

## العربية

تطبيق **بصمتي Pro (Basmati Pro)** هو برنامج سطح مكتب لنظام Windows يعمل محلياً لإدارة الحضور والانصراف والرواتب مع أجهزة البصمة ZKTeco عبر الشبكة المحلية.

1. **التخزين المحلي للبيانات:** يتم حفظ جميع بيانات الموظفين، وسجلات البصمات، وإعدادات الأجهزة، والورديات، والإجازات، والرواتب، وبيانات الدخول (مشفرة بخوارزمية PBKDF2-SHA256) **محلياً فقط على جهازك** داخل مجلد `%APPDATA%`.
2. **عدم جمع أو إرسال البيانات:** لا يقوم التطبيق بجمع أو مشاركة أو إرسال أي بيانات موظفين أو سجلات حضور أو رواتب إلى أي خوادم خارجية.
3. **استخدام الشبكة:** يقتصر الاتصال بالشبكة على:
   - الاتصال المباشر بأجهزة البصمة داخل شبكتك المحلية (المنفذ 4370).
   - فحص توفر تحديثات جديدة للبرنامج عبر GitHub Releases (اختياري).
4. **تحكم كامل للمستخدم:** يمكنك تصدير البيانات أو أخذ نسخة احتياطية (`.db`) أو استعادتها أو مسحها نهائياً في أي وقت من صفحة الإعدادات.
