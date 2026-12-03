# Microsoft Partner Center — Complete Submission & Verification Checklist

This guide covers every section required to publish **Basmati Pro** (Desktop App) and link/verify its **Official Website** on **Microsoft Partner Center**.

---

## 1. Website URLs (Required by Partner Center)
Deploy the `landing/` project to Vercel (e.g. `https://basmati.rightadvisorgroup.com` or your Vercel domain). Once deployed, verify these 4 public HTTPS endpoints return HTTP 200:

| Partner Center Field | Website URL Path | Source File |
| :--- | :--- | :--- |
| **Website / Product URL** | `https://<your-domain>/` | `landing/index.html` |
| **Privacy Policy URL** *(Mandatory)* | `https://<your-domain>/privacy` (or `/privacy.html`) | `landing/public/privacy.html` |
| **Terms of Use / EULA URL** | `https://<your-domain>/terms` (or `/terms.html`) | `landing/public/terms.html` |
| **Support Contact / URL** *(Mandatory)* | `https://<your-domain>/support` (or `/support.html`) | `landing/public/support.html` |

### Domain / Publisher Verification (Optional — for Entra ID / App Association)
If Microsoft Partner Center or Entra ID asks you to verify website ownership via `.well-known`:
1. Copy your **Application (Client) ID** from Partner Center / Azure Portal.
2. Replace `REPLACE-WITH-YOUR-MICROSOFT-PARTNER-CENTER-APP-ID` inside `landing/public/.well-known/microsoft-identity-association.json`.
3. Redeploy `landing/` to Vercel and verify `https://<your-domain>/.well-known/microsoft-identity-association.json` returns valid JSON.

---

## 2. Properties Section
- **Category:** `Business`
- **Subcategory:** `Productivity` (or `Data & analytics`)
- **Privacy Policy URL:** `https://<your-domain>/privacy.html`
- **Website:** `https://<your-domain>/`
- **Support Contact Info:** `eng.a.elbahnassawy@gmail.com` / `https://<your-domain>/support.html`
- **System Requirements (Minimum):**
  - OS: Windows 10 version 1903 (18362) or higher (64-bit)
  - Architecture: x64
  - Memory: 4 GB RAM
  - Storage: 300 MB available space
- **System Requirements (Recommended):**
  - OS: Windows 11 (64-bit)
  - Memory: 8 GB RAM
  - Network: Local Area Network (LAN/Wi-Fi) for ZKTeco devices (optional — USB import supported offline)

---

## 3. Age Ratings (IARC Questionnaire)
Select **Utility / Productivity / Business Software** and answer **No** to all restricted content questions:
- Violence / Fear / Sexuality / Gambling / Profanity / Drugs: **No**
- User-generated content / Social interaction: **No**
- Shares user physical location with others: **No**
- In-app digital purchases: **No**
- Resulting Rating: **IARC 3+ / ESRB Everyone (E) / PEGI 3**.

---

## 4. Packages Section — Choose Option A (Win32 EXE) or Option B (MSIX)

### Option A: Win32 Desktop App (EXE / NSIS) — Fastest Approval
- **Installer URL:** `https://github.com/albahnasawy/basmati/releases/download/v1.2.0/Basmati-Pro-Setup-1.2.0.exe`
- **Package Type:** `EXE`
- **Architecture:** `x64`
- **Languages:** `ar-EG`, `en-US`
- **Silent Install Switch:** `/S`
- **Installer SHA-256:** `94EFFBF69F58B9B319A02C4AE6E5CD08FCE3BAEDD7DFF2176DE412BAF99FC4FB`
- **File Size:** `115,329,158` bytes (~110 MB)
- **Requires Restart:** `No`

### Option B: Packaged MSIX (`.appx`)
1. In Partner Center -> **Product management -> Product Identity**, copy:
   - `Package/Identity/Name` (e.g., `RightAdvisor.BasmatiPro`)
   - `Package/Identity/Publisher` (e.g., `CN=XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX`)
2. Paste your exact `publisher` into `frontend/package.json` under `build.appx.publisher`.
3. Visual tile assets are already generated in `frontend/build/appx/` (`StoreLogo.png`, `Square44x44Logo.png`, `Square150x150Logo.png`, `Wide310x150Logo.png`).
4. Build the package:
   ```powershell
   cd frontend
   npm run dist:msix
   ```
5. Upload the generated `.appx` / `.msix` from `release/` into Partner Center -> **Packages**.

---

## 5. Store Listings Artwork (Ready in `microsoft-store/assets/`)
Upload these pre-sized PNGs in **Store listings -> Store logos / Supplemental artwork**:
- `AppIcon-300x300.png` (300×300 — App icon / 1:1 Box Art)
- `StoreLogo-1080x1080.png` (1080×1080 — 1:1 Store Logo)
- `PosterArt-720x1080.png` (720×1080 — 2:3 Poster Art)
- `HeroBanner-1920x1080.png` (1920×1080 — 16:9 Branded Hero Art)
- **Screenshots (Recommended 3–5 PNGs, 1920×1080 or 1366×768):** Capture screenshots of Dashboard, Devices, Employees, Shifts, and Payroll inside Basmati Pro before final submit.

---

## 6. Notes for Certification (CRITICAL — Paste Exactly in Submission Options)
Copy and paste the text below into **Submission options -> Notes for certification** so Microsoft's certification team can test the app without needing physical ZKTeco hardware:

> **Test Account & Hardware Notes for Microsoft Certification Team:**
> 1. **Local Login Credentials:** Username: `admin` | Password: `admin` (all authentication is strictly local SQLite; no online account is required).
> 2. **Language Toggle:** The app supports both Arabic (RTL) and English (LTR). You can switch to English immediately from the language button on the login screen or top header bar.
> 3. **Testing Without Physical ZKTeco Hardware:** Basmati Pro connects to ZKTeco biometric terminals over local LAN/Wi-Fi (port 4370), AND also works completely offline without a physical device. You can add/manage employees, configure shifts and leaves, import sample USB attendance logs (`attlog.dat` / `user.dat`), calculate payroll, and export Excel/PDF reports directly on any standalone Windows 10/11 machine.
> 4. **Network & Privacy:** No user data or telemetry is sent externally. The only optional outbound request is a read-only check to GitHub Releases (`api.github.com`) for app updates.
