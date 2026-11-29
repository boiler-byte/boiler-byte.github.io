"""Local Chromium integration: version handshake, ZIP/fallback and waiting worker.
Run: python tests/worker-diagnostics.test.py (Playwright and Chromium required).
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
import shutil
import os
import time
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    platform = root / 'platform'
    shutil.copytree(ROOT, platform)
    shutil.copytree(platform / 'workspace/apps/offline-demo', root / 'REPO')
    (platform / 'repos.js').write_text('const originrepos = [{label:"ZIP Test",url:"/REPO/index.html",type:"tool",boiler_room_pwa:true}];')
    requested = []
    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            requested.append(self.path)
            if self.path == '/REPO/offline.zip':
                time.sleep(0.4)
            super().do_GET()
        def log_message(self, *_): pass
    server = ThreadingHTTPServer(('127.0.0.1',0), partial(Handler,directory=tmp))
    Thread(target=server.serve_forever,daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/platform/workspace/offline.html?workspace=all'
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
            context = browser.new_context()
            page = context.new_page()
            logs = []
            page.on('console',lambda msg: logs.append(msg.text))
            page.goto(url)
            expect(page.locator('#workerVersion')).to_have_text('Aktiver Service Worker: v66',timeout=15000)
            expect(page.locator('#installAll')).to_be_enabled(timeout=15000)
            page.locator('#installAll').click()
            expect(page.locator('#operationText')).to_contain_text('ZIP-Paket wird geladen')
            expect(page.locator('#offlineList')).to_contain_text('Letzter Download: ZIP-Paket',timeout=15000)
            assert '/REPO/offline.zip' in requested
            assert not any(f in requested for f in ['/REPO/index.html','/REPO/app.js','/REPO/style.css'])
            assert any('ZIP-URL wird angefordert:' in l and '/REPO/offline.zip' in l for l in logs)
            assert any('ZIP-Download erfolgreich:' in l for l in logs)
            (root / 'REPO/offline.zip').unlink()
            page.get_by_role('button',name='ZIP Test: Aktualisieren').click()
            expect(page.locator('#offlineList')).to_contain_text('Letzter Download: Einzeldateien',timeout=15000)
            expect(page.locator('#offlineList')).to_contain_text('ZIP-Fallback: HTTP 404')
            assert any('ZIP-Fallback auf Einzeldateien: HTTP 404' in l for l in logs)
            worker = platform / 'workspace/sw.js'
            worker.write_text(worker.read_text().replace("WORKER_VERSION = 'v66'", "WORKER_VERSION = 'v67-test'"))
            page.evaluate('navigator.serviceWorker.getRegistration().then(r => r.update())')
            expect(page.locator('#workerUpdateNotice')).to_contain_text('wartet auf Aktivierung',timeout=15000)
            expect(page.locator('#workerVersion')).to_have_text('Aktiver Service Worker: v66')
            page.close()
            page = context.new_page()
            page.goto(url)
            expect(page.locator('#workerVersion')).to_have_text('Aktiver Service Worker: v67-test',timeout=15000)
            expect(page.locator('#workerUpdateNotice')).to_be_hidden()
            expect(page.locator('#offlineList')).to_contain_text('Letzter Download: Einzeldateien')
            browser.close()
    finally:
        server.shutdown()
print('OK: real Chromium active version, waiting update, ZIP request and progress, persisted fallback, activation without package loss.')
