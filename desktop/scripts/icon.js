// Draws build/icon.png (1024 px) with the same star the app draws for its dock icon (drawIcon in e6-sync.html),
// inset to the macOS icon grid. Run with `npm run icon`; electron-builder makes the .icns and .ico from it.
'use strict';
const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');

app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false });
  await w.loadURL('data:text/html,<canvas></canvas>');
  const url = await w.webContents.executeJavaScript(`(() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.translate(100, 100); g.scale(824 / 240, 824 / 240); g.translate(-8, -8); // the app's 240 px tile, placed in the 824 px macOS icon area
    const bg = g.createLinearGradient(0, 8, 0, 248); bg.addColorStop(0, '#24468c'); bg.addColorStop(1, '#0c1730');
    g.fillStyle = bg; g.beginPath(); g.roundRect(8, 8, 240, 240, 54); g.fill();
    g.translate(128, 134); g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 44 : 96, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#f7b21a'; g.stroke(); g.fillStyle = '#f7b21a'; g.fill();
    g.fillStyle = '#2b1d00'; g.beginPath(); g.arc(-22, -6, 9, 0, 7); g.arc(22, -6, 9, 0, 7); g.fill();
    g.fillStyle = '#f0678f'; g.globalAlpha = .7; g.beginPath(); g.arc(-40, 14, 10, 0, 7); g.arc(40, 14, 10, 0, 7); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#2b1d00'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(0, 8, 16, .15 * Math.PI, .85 * Math.PI); g.stroke();
    return c.toDataURL('image/png');
  })()`);
  const dir = path.join(__dirname, '..', 'build');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'icon.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote build/icon.png');
  app.quit();
});
