# e6 Sync

Finds the art saved on your computer on e621 and Inkbunny, shows how close each match is, and favorites the ones you approve.

## Install

Download the newest installer from the **Releases** page.

**Mac**
1. Pick the `.dmg` for your Mac: `arm64` for Apple Silicon (M1 and newer), `x64` for Intel.
2. Open it and drag **e6 Sync** to Applications.
3. Open e6 Sync. macOS says it can't check the app, because it isn't from the App Store or a paid Apple developer account.
4. Open **System Settings → Privacy & Security**, scroll down, and press **Open Anyway**. You only do this once.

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
