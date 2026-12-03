# Microsoft Store & Website Licensing Pack — Basmati Pro (Win32 EXE)

This repository is configured for publishing **Basmati Pro (بصمتي Pro)** on **Microsoft Partner Center (Microsoft Store)** as a **Win32 Desktop App (EXE / NSIS Installer)** alongside its official website on Vercel.

## Included Files

### 1. Partner Center Submission Pack (`microsoft-store/`)
- `microsoft-store/CERTIFICATION_CHECKLIST.md` — Step-by-step Partner Center form guide (Properties, IARC Age Ratings, Win32 EXE package, and mandatory **Notes for Certification**).
- `microsoft-store/STORE_LISTING_AR.md` — Ready-to-paste Arabic (`ar`) store listing copy.
- `microsoft-store/STORE_LISTING_EN.md` — Ready-to-paste English (`en-US`) store listing copy.
- `microsoft-store/installer-metadata.json` — Exact v1.2.0 Win32 installer metadata (URL, byte size, SHA-256 hash, silent switch `/S`).
- `microsoft-store/assets/` — Store logos and artwork (`AppIcon-300x300.png`, `StoreLogo-1080x1080.png`, `PosterArt-720x1080.png`, `HeroBanner-1920x1080.png`).

### 2. Website Public Legal & Verification Pages (`https://basmati-pro.vercel.app`)
- `https://basmati-pro.vercel.app/privacy` — Bilingual Privacy Policy (`landing/public/privacy.html`).
- `https://basmati-pro.vercel.app/terms` — Bilingual EULA & Terms of Use (`landing/public/terms.html`).
- `https://basmati-pro.vercel.app/support` — Bilingual Support & Licensing page (`landing/public/support.html`).
- `https://basmati-pro.vercel.app/.well-known/microsoft-identity-association.json` — Microsoft Publisher / App domain association template.

### 3. Win32 Installer (`EXE / NSIS`)
- **Release Installer URL (Direct, Zero-Redirect):** `https://nzcymo1p9dsekihp.public.blob.vercel-storage.com/releases/v1.2.0/Basmati-Pro-Setup-1.2.0.exe`
- **Silent Install Switch:** `/S`
- **Architecture:** `x64`
- **Build Command:** `cd frontend && npm run dist`
