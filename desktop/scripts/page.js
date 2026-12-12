// Builds desktop/app/ from the artifact source (../../e6-sync.html): the same page Claude publishes,
// wrapped in a full HTML document, with spark-md5 served from the app instead of a CDN.
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const out = path.join(__dirname, '..', 'app');
const src = fs.readFileSync(path.join(root, 'e6-sync.html'), 'utf8');

const CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/spark-md5/3.0.2/spark-md5.min.js"></script>';
if (!src.includes(CDN)) throw new Error('page.js: the spark-md5 script tag changed in e6-sync.html; update CDN here.');
const version = (src.match(/const APP_VERSION = '([^']+)'/) || [])[1];
if (!version) throw new Error('page.js: APP_VERSION not found in e6-sync.html.');

// Same document shell as build.py, plus a content security policy: scripts only from the app itself.
const head = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
  + `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src * data: blob:; media-src * data: blob:; connect-src *">`
  + '<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}'
  + 'img{max-width:100%}[hidden]{display:none!important}</style></head><body>';

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), head + src.replace(CDN, '<script src="spark-md5.min.js"></script>') + '</body></html>');
fs.copyFileSync(require.resolve('spark-md5/spark-md5.min.js'), path.join(out, 'spark-md5.min.js'));
fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify({ app: version }) + '\n');
console.log('desktop/app ready: e6 Sync ' + version);
