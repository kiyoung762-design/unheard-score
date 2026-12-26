"""「세상에 없는 악보」 아이콘 · OG 표지 생성 (Playwright Chromium 렌더)."""
import os, threading, functools, http.server, socketserver, time
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

ROOT = '/workspace/unheard-score'
PORT = 8791
OUT = os.path.join(ROOT, 'icons')
os.makedirs(OUT, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Qsrv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True


srv = Qsrv(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

SIZES = [(512, False, 'icon-512.png'), (192, False, 'icon-192.png'),
         (512, True, 'icon-512-maskable.png'), (192, True, 'icon-192-maskable.png'),
         (180, False, 'apple-touch-icon.png'), (64, False, 'favicon.png'),
         (32, False, 'favicon-32.png'), (16, False, 'favicon-16.png')]

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    for size, mask, name in SIZES:
        page = b.new_page(viewport={'width': size, 'height': size}, device_scale_factor=1)
        page.goto(f'http://127.0.0.1:{PORT}/tools/icon.html?size={size}&maskable={1 if mask else 0}')
        page.wait_for_timeout(350)
        page.evaluate("document.fonts.ready")
        page.locator('#icon').screenshot(path=os.path.join(OUT, name), omit_background=True)
        page.close()
        print('icon', name, size)
    b.close()
print('done')
