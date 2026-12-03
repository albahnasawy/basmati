# Microsoft Store & Website Licensing Pack — Basmati Pro

This repository contains the complete submission and compliance pack for publishing **Basmati Pro (بصمتي Pro)** and linking its official website on **Microsoft Partner Center**.

## Included Files

### 1. Partner Center Submission Pack (`microsoft-store/`)
- `microsoft-store/CERTIFICATION_CHECKLIST.md` — Step-by-step Partner Center form guide (Properties, IARC Age Ratings, Win32 EXE & MSIX packages, and mandatory **Notes for Certification**).
- `microsoft-store/STORE_LISTING_AR.md` — Ready-to-paste Arabic (`ar`) store listing copy.
- `microsoft-store/STORE_LISTING_EN.md` — Ready-to-paste English (`en-US`) store listing copy.
- `microsoft-store/installer-metadata.json` — Exact v1.2.0 Win32 installer metadata (URL, byte size, SHA-256 hash, silent switch `/S`).
- `microsoft-store/assets/` — Store logos and artwork (`AppIcon-300x300.png`, `StoreLogo-1080x1080.png`, `PosterArt-720x1080.png`, `HeroBanner-1920x1080.png`).

### 2. Website Public Legal & Verification Pages (`landing/public/`)
- `landing/public/privacy.html` (served at `/privacy` and `/privacy.html`) — Bilingual Privacy Policy.
- `landing/public/terms.html` (served at `/terms`, `/eula`, and `/terms.html`) — Bilingual EULA & Terms of Use.
- `landing/public/support.html` (served at `/support` and `/support.html`) — Bilingual Support & Licensing contact page.
- `landing/public/.well-known/microsoft-identity-association.json` — Microsoft Publisher / App domain association template.
- `landing/public/sitemap.xml` & `landing/vercel.json` — Clean URL rewrites and security headers.

### 3. Desktop App Packaging & Legal Files
- `LICENSE.txt`, `PRIVACY.md`, `SECURITY.md` — Root legal & security documentation.
- `frontend/build/appx/` — MSIX / AppX visual tile assets (`StoreLogo.png`, `Square44x44Logo.png`, `Square150x150Logo.png`, `Wide310x150Logo.png`).
- `frontend/package.json` — Configured with `appId`, `productName`, `copyright`, `buildResources`, and `build.appx` (`ar-EG`, `en-US`).

## Quick Publish Paths
- **Option A (Win32 EXE — Fastest):** Follow `microsoft-store/CERTIFICATION_CHECKLIST.md` Section 4A using `Basmati-Pro-Setup-1.2.0.exe` and silent switch `/S`.
- **Option B (MSIX / `.appx`):** Paste your assigned Partner Center `CN=...` publisher ID into `frontend/package.json` under `build.appx.publisher`, then run `cd frontend && npm run dist:msix`.
