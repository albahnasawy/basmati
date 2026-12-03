# Microsoft Store MSIX Submission Pack — Basmati Pro

This repository is configured for publishing **Basmati Pro (بصمتي Pro)** on **Microsoft Partner Center (Microsoft Store)** as a **free Microsoft-signed MSIX/AppX package** (no paid Code Signing certificate required; Microsoft signs, hosts, and auto-updates the package).

## Included Files

### 1. MSIX Build Config & Assets
- `frontend/package.json` — Configured with `dist:msix`, `buildResources: "build"`, and `build.appx` (`ar-EG`, `en-US`, `publisherDisplayName: "Ahmed Al-Bahnasawy- Right Advisor"`).
- `frontend/build/appx/` — Required MSIX visual tile assets (`StoreLogo.png`, `Square44x44Logo.png`, `Square150x150Logo.png`, `Wide310x150Logo.png`).
- `microsoft-store/build-msix.ps1` — One-command helper to inject your Partner Center `Package/Identity/Name` and `Package/Identity/Publisher` and build `release/Basmati-Pro-1.2.0.appx`.

### 2. Partner Center Store Listing Pack (`microsoft-store/`)
- `microsoft-store/import-listing/` — Ready-to-upload CSV + artwork folder (`StoreListing-BasmatiPro.csv`, `StoreLogo-1080x1080.png`, `PosterArt-720x1080.png`, `HeroBanner-1920x1080.png`) for one-click **Import listing**.
- `microsoft-store/STORE_LISTING_AR.md` & `microsoft-store/STORE_LISTING_EN.md` — Bilingual store listing copy.
- `microsoft-store/CERTIFICATION_CHECKLIST.md` — Step-by-step Partner Center submission guide and **Notes for Certification**.

### 3. Official Website Public Legal Pages (`https://basmati-pro.vercel.app`)
- Privacy Policy: `https://basmati-pro.vercel.app/privacy`
- Terms & EULA: `https://basmati-pro.vercel.app/terms`
- Support: `https://basmati-pro.vercel.app/support`

## Quick MSIX Build Command
Once you copy `Package/Identity/Name` and `Package/Identity/Publisher` from **Partner Center -> Product management -> Product Identity**, run:
```powershell
.\microsoft-store\build-msix.ps1 -IdentityName "YOUR-IDENTITY-NAME" -Publisher "CN=YOUR-PUBLISHER-ID"
```
Then upload the generated `release\Basmati-Pro-1.2.0.appx` directly to Partner Center -> **Packages**.
