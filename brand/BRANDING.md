# QriousQR Mobile App Branding Rules

## Standing Rule (Required for Every Future App)

> **Every Android / mobile app for QriousQR (and the ERP) must ship branded from its first build:** the QriousQR logo as the launcher icon (adaptive + monochrome + legacy), the orange `#FF5722` splash with the white "Q", the app name starting with "QriousQR", and the logo on its first screen. Use the shared files in `brand/` at the repo root. Never ship a default Flutter (or other framework) icon or splash, not even for a test build sent to Sadeep.

---

## Brand Source of Truth

- **SVG source:** `public/favicon.svg` (orange rounded square `#FF5722` with bold white Inter 800 "Q")
- **Primary Brand Orange:** `#FF5722`
- **Foreground White:** `#FFFFFF`

## Shared Assets in `brand/`

| File | Dimensions | Purpose |
|---|---|---|
| `brand/qriousqr-icon-1024.png` | 1024 x 1024 | Full-bleed `#FF5722` master icon with optically centred white "Q". Used for legacy Android `mipmap-*dpi` icons, iOS icons, and in-app pairing/first-screen logo (with rounded corners). |
| `brand/qriousqr-icon-foreground-1024.png` | 1024 x 1024 | Transparent background with white "Q" kept strictly inside the central 66% safe zone (`radius <= 310 px` vs 338 px safe radius). Used for Android 8+ adaptive foreground, Android 13+ monochrome themed icon, and Android 12+ splash animated icon. |

## Required Checklist for Any New Flutter / Android App

1. **App name:** `android:label` in `AndroidManifest.xml` starts with `QriousQR` (e.g., `QriousQR Counter`, `QriousQR Kitchen`, `QriousQR ERP`).
2. **Launcher icons (`flutter_launcher_icons`):**
   - `image_path: "../brand/qriousqr-icon-1024.png"`
   - `adaptive_icon_background: "#FF5722"`
   - `adaptive_icon_foreground: "../brand/qriousqr-icon-foreground-1024.png"`
   - `adaptive_icon_monochrome: "../brand/qriousqr-icon-foreground-1024.png"`
   - Remove all default Flutter `ic_launcher.png` assets and regenerate all `mipmap-*dpi` (square + round + `mipmap-anydpi-v26`).
3. **Splash screen (`flutter_native_splash` or native XML):**
   - Background `#FF5722` and centred white "Q" across light mode (`values/styles.xml`), dark mode (`values-night/styles.xml`), Android 12+ (`values-v31/styles.xml` and `values-night-v31/styles.xml`), and legacy (`drawable*/launch_background.xml`).
   - Zero white or black flash before or after launch in both light and dark OS themes.
4. **First / Pairing screen:**
   - Display the QriousQR rounded-square orange logo (~72 px) above the title instead of a generic Material or Flutter icon.
5. **Keystore discipline:**
   - Never replace an existing release keystore once an app is installed on tablets; bump `version` (`versionName+versionCode`) so updates install cleanly in place.
