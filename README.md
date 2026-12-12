# e6 Sync

Finds the art saved on your computer on e621 and Inkbunny, shows how close each match is, and favorites the ones you approve.

## Install

Download the newest installer from the **Releases** page.

**Mac**
1. Pick the `.dmg` for your Mac: `arm64` for Apple Silicon (M1 and newer), `x64` for Intel.
2. Open it and drag **e6 Sync** to Applications.
3. Open e6 Sync. The Mac app is signed and checked by Apple, so it opens like any other app.

**Windows**
1. Download `e6-Sync-…-windows-setup.exe` and run it.
2. If Windows says it protected your PC, press **More info**, then **Run anyway**. You only do this once.

Then connect your e621 account in the app with your username and an API key (e621: Account → Manage API Access).

The app keeps its settings, the list of pictures you're working through, and the report of checked pictures in a folder named `.e6-sync` in your home folder. Updating or uninstalling the app leaves that folder alone.

## What's in this repository

| Path | What it is |
|---|---|
| `e6-sync.html` | The app itself. The same file runs as a Claude artifact and inside the desktop app. |
| `desktop/` | The desktop app (Electron): `preload.js` provides the file, command and notification calls the page expects, so the page runs unchanged. |
| `share-kit.html` | The share kit artifact, for people who use Claude. |
| `build.py` | Makes `standalone/e6-sync-browser.html`, the copy that opens in any browser (e621 only). |

## Develop

```bash
cd desktop
npm install
npm start
```

`npm run smoke` opens the app, checks every desktop call, and prints the results. Run it with `HOME` pointing at an empty folder so your real `~/.e6-sync` is left alone.

## Release

1. Change `e6-sync.html`, and set its `APP_VERSION`.
2. Raise `"version"` in `desktop/package.json` (for example 1.0.0 → 1.0.1).
3. Commit, then tag and push: `git tag v1.0.1 && git push origin main v1.0.1`.

GitHub Actions builds the Mac and Windows installers and publishes them as a release.

## Signing the Mac app

Release builds are signed with a Developer ID certificate and notarized by Apple, so macOS opens them without a warning. The build reads five repository secrets (Settings → Secrets and variables → Actions):

| Secret | What it holds |
|---|---|
| `MAC_CERT_P12` | The "Developer ID Application" certificate with its private key, exported as .p12, in base64 |
| `MAC_CERT_PASSWORD` | The password chosen when exporting that .p12 |
| `APPLE_API_KEY_P8` | The text of an App Store Connect API key file (`AuthKey_….p8`) |
| `APPLE_API_KEY_ID` | That key's ID |
| `APPLE_API_ISSUER` | The Issuer ID shown above the keys list in App Store Connect |

Without them, a manual run builds an unsigned Mac app and a release tag fails on purpose. The Windows installer is not signed.
