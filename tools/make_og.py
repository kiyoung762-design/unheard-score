"""OG 대표 이미지(1200×630) 생성 — 표지 화면을 그대로 캡처."""
import os, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = '/workspace/unheard-score'
PORT = 8796


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Qsrv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True


srv = Qsrv(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1200, 'height': 630}, device_scale_factor=1)
    page = ctx.new_page()
    page.goto(f'http://127.0.0.1:{PORT}/', wait_until='networkidle')
    page.wait_for_timeout(1200)
    tmp = '/workspace/tmp_og_cover.png'
    page.screenshot(path=tmp)
    ctx.close(); b.close()

im = Image.open(tmp).convert('RGB')
im.save(os.path.join(ROOT, 'og-cover.jpg'), 'JPEG', quality=88, optimize=True)
os.remove(tmp)
print('og-cover.jpg', im.size, os.path.getsize(os.path.join(ROOT, 'og-cover.jpg')))
