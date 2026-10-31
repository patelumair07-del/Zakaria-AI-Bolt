#!/usr/bin/env python3
"""Fail closed package of the reviewed PUBLIC static PWA. No account keys or server code."""
import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parent.parent
website = root / 'installable-website'
allowed = ['index.html','sw.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','_headers','README.md','release-fingerprints.json']
fingerprints = json.loads((website/'release-fingerprints.json').read_text(encoding='utf8'))['assets']
assert set(fingerprints)=={'index.html','sw.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'}
for name,digest in fingerprints.items():
    value=hashlib.sha256((website/name).read_bytes()).hexdigest()
    if value!=digest:
        raise SystemExit(f'FAIL: {name} SHA-256 mismatch; regenerate fingerprints and review changes first')
output = Path(sys.argv[1]) if len(sys.argv)>1 else root/'artifacts'/'Zakaria-AI-v121-STATIC-PREVIEW.zip'
output.parent.mkdir(parents=True,exist_ok=True)
with ZipFile(output,'w',ZIP_DEFLATED) as z:
    for name in allowed:
        if not (website/name).is_file(): raise SystemExit(f'FAIL: missing {name}')
        z.write(website/name,arcname=name)
with ZipFile(output) as z:
    if z.testzip() is not None: raise SystemExit('FAIL: package CRC')
    if set(z.namelist())!=set(allowed): raise SystemExit('FAIL: unexpected ZIP contents')
print(f'PASS: read-only ZIP of {len(allowed)} public static files with 5 verified SHA-256 hashes: {output}')
print('NOTE: static PWA assets are v120; v121 improves distribution/testing but does not yet change its UI. This is NOT the React AI chatbot.')
