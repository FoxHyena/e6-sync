#!/usr/bin/env python3
"""Wraps e6-sync.html (the artifact source) into standalone/index.html, a copy that opens in any browser.

share-kit.html is a separate artifact that publishes e6-sync.html and standalone/e6-sync-browser.html as files;
republish it after the app changes so friends get the new version. Pass a second argument (a folder) to write a
local preview of the kit there."""
import os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(here, 'e6-sync.html')).read()
head = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}'
        'img{max-width:100%}[hidden]{display:none!important}</style></head><body>')
os.makedirs(os.path.join(here, 'standalone'), exist_ok=True)
for name in ('index.html', 'e6-sync-browser.html'):
    open(os.path.join(here, 'standalone', name), 'w').write(head + s + '</body></html>')
if len(sys.argv) > 1:
    open(sys.argv[1], 'w').write(re.findall(r'<script>\n(.*?)</script>', s, re.S)[-1])
if len(sys.argv) > 2:
    import shutil
    os.makedirs(sys.argv[2], exist_ok=True)
    open(os.path.join(sys.argv[2], 'index.html'), 'w').write(head + open(os.path.join(here, 'share-kit.html')).read() + '</body></html>')
    shutil.copy(os.path.join(here, 'e6-sync.html'), sys.argv[2])
    shutil.copy(os.path.join(here, 'standalone', 'e6-sync-browser.html'), sys.argv[2])
