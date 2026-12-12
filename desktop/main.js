'use strict';
const { app, BrowserWindow, ipcMain, shell, Tray, Menu, Notification, nativeImage } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const PAGE = path.join(__dirname, 'app', 'index.html');
const PAGE_URL = pathToFileURL(PAGE).href;
const ICON = path.join(__dirname, 'build', 'icon.png'); // used while running from source; installed builds carry their own icon
let win = null, tray = null;

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
if (process.platform === 'win32') app.setAppUserModelId('app.e6sync.desktop');

const external = url => { if (/^https:\/\//i.test(url) || /^http:\/\//i.test(url)) shell.openExternal(url); };

function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 840, minWidth: 560, minHeight: 520, show: false, title: 'e6 Sync', backgroundColor: '#0c1730',
    icon: app.isPackaged ? undefined : ICON,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());
  // The page never leaves the app: links open in the person's browser instead.
  win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (url.split('#')[0] !== PAGE_URL) { e.preventDefault(); external(url); } });
  win.webContents.on('will-attach-webview', e => e.preventDefault());
  win.on('closed', () => { win = null; });
  win.loadFile(PAGE);
  if (!app.isPackaged && process.argv.includes('--smoke')) require('./scripts/smoke')(win); // development check, not shipped
}

function show() { if (!win) return createWindow(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
const fromPage = e => win && e.sender === win.webContents && e.senderFrame && e.senderFrame.url.split('#')[0] === PAGE_URL;
const handle = (ch, fn) => ipcMain.handle(ch, (e, ...a) => { if (!fromPage(e)) throw new Error('Not allowed.'); return fn(...a); });

handle('win:options', o => { if (win && o.minWidth && o.minHeight) win.setMinimumSize(o.minWidth | 0, o.minHeight | 0); });
handle('win:show', () => show());
handle('dock:badge', t => { if (process.platform === 'darwin' && app.dock) app.dock.setBadge(String(t).slice(0, 8)); });
handle('note:show', o => {
  if (!Notification.isSupported()) throw new Error('Notifications are not available.');
  const n = new Notification({ title: String((o && o.title) || 'e6 Sync').slice(0, 80), body: String((o && o.body) || '').slice(0, 300) });
  n.on('click', show); n.show();
});
handle('tray:set', o => {
  let img;
  if (process.platform === 'darwin' && typeof o.icon === 'string' && o.icon.startsWith('data:image/png;base64,')) {
    // The page draws a black 36 px paw: a 2x template image for the macOS menu bar.
    img = nativeImage.createFromBuffer(Buffer.from(o.icon.split(',')[1], 'base64'), { scaleFactor: 2 }); img.setTemplateImage(true);
  } else img = nativeImage.createFromPath(app.isPackaged ? process.execPath : ICON).resize({ width: 16, height: 16 }); // Windows: the app icon shows on light and dark taskbars
  if (!tray) {
    tray = new Tray(img);
    tray.on('click', () => { show(); if (win) win.webContents.send('tray:click'); });
    tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open e6 Sync', click: show }, { type: 'separator' }, { label: 'Quit', role: 'quit' }]));
  } else tray.setImage(img);
  tray.setToolTip(String(o.toolTip || 'e6 Sync').slice(0, 120));
  return true;
});
handle('tray:remove', () => { if (tray) { tray.destroy(); tray = null; } });
handle('shell:open', async p => { const err = await shell.openPath(String(p)); if (err) throw new Error(err); });
handle('shell:show', p => shell.showItemInFolder(String(p)));

app.whenReady().then(createWindow);
app.on('activate', show);
app.on('window-all-closed', () => app.quit());
