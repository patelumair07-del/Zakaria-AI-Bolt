"""Real Chromium check of production-style HTTP security headers (NOT built React)."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

raw = (Path(__file__).resolve().parent.parent / 'public/_headers').read_text()
headers = dict(line.strip().split(': ', 1) for line in raw.splitlines() if line.startswith('  '))

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/allowed.js':
            body = b'window.__allowed = true;'
            content_type = 'application/javascript'
        else:
            body = (b'<!doctype html><title>Header browser policy</title>'
                    b'<script>window.__inline = true;</script>'
                    b'<script src="/allowed.js"></script>'
                    b'<p id="ready">Policy check</p>')
            content_type = 'text/html; charset=utf-8'
        self.send_response(200)
        self.send_header('Content-Type', content_type)
        for k, v in headers.items(): self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *args): pass

server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'])
        try:
            page = browser.new_page()
            response = page.goto(f'http://127.0.0.1:{server.server_port}/', wait_until='domcontentloaded', timeout=12000)
            assert response and response.status == 200
            page.wait_for_function('window.__allowed === true', timeout=5000)
            assert page.evaluate('window.__inline === undefined'), 'inline script was not blocked by CSP'
            assert page.locator('#ready').inner_text() == 'Policy check'
            assert 'no-store' in response.headers.get('cache-control', '')
            assert "frame-ancestors 'none'" in response.headers.get('content-security-policy', '')
            print('PASS: Chromium enforced inline-script denial, allowed same-origin JS and received no-store/CSP over HTTP')
            print('SCOPE: local production-style policy only, not compiled React or live hosting')
        finally: browser.close()
finally: server.shutdown()
