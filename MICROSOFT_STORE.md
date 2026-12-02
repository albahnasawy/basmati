# Microsoft Store Submission & Licensing Guide — Basmati Pro

This repository is prepared for publishing **Basmati Pro** on **Microsoft Partner Center (Microsoft Store)** as either a **Win32 Desktop App (EXE/Installer)** or a packaged **MSIX / AppX** package.

## Files Included for Microsoft Store Compliance
- `LICENSE.txt` — Proprietary commercial license (`Copyright © 2026 Right Advisor - Ahmed Al-Bahnasawy`).
- `PRIVACY.md` — Bilingual Privacy Policy (required by Microsoft Partner Center even for offline apps).
- `assets/logo.png` & `frontend/electron/icon.ico` — Application branding & icons.
- `frontend/package.json` — Configured with `appId: com.rightadvisor.basmatipro`, `productName: Basmati Pro`, `copyright`, `author`, and `build.appx` metadata (`ar-EG`, `en-US`).

## Option A: Publish Win32 Installer Directly (Fastest)
1. Register/Sign in to **Microsoft Partner Center** -> Windows & Xbox -> Apps and games -> **New product**.
2. Choose **Desktop app (Win32)** / **EXE or MSI** submission.
3. Upload or link the release installer: `Basmati-Pro-Setup-1.2.0.exe` (hosted on GitHub Releases or your HTTPS server).
4. Paste the Privacy Policy URL: `https://github.com/albahnasawy/basmati-pro-zkteco-k14/blob/main/PRIVACY.md` (when repo is public) or host `PRIVACY.md` on `rightadvisorgroup.com`.

## Option B: Build Signed MSIX (`.appx`) Package
1. In Microsoft Partner Center -> **Product Identity**, copy your assigned:
   - **Package/Identity/Name** (e.g. `RightAdvisor.BasmatiPro`)
   - **Package/Identity/Publisher** (e.g. `CN=XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX`)
2. Add `"publisher": "CN=YOUR-PUBLISHER-ID"` under `build.appx` in `frontend/package.json`.
3. Run:
   ```powershell
   cd frontend
   npm run dist:msix
   ```
4. Upload the generated `.appx` / `.msix` from `release/` to Microsoft Partner Center.
