"""Playwright(Chromium)로 JS 모듈을 불러 테스트 스크립트를 실행한다."""
import sys, os, json, argparse
os.environ.setdefault('LD_LIBRARY_PATH','/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright
ap = argparse.ArgumentParser()
ap.add_argument('scripts', nargs='+')
ap.add_argument('--test', default=None)
args = ap.parse_args()
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])
    page = b.new_page()
    page.on('console', lambda m: print('[console]', m.type, m.text))
    page.on('pageerror', lambda e: print('[pageerror]', e))
    page.goto('about:blank')
    for s in args.scripts:
        page.add_script_tag(path=s)
    if args.test:
        code = open(args.test).read()
        res = page.evaluate("() => { const out = (function(){" + code + "})(); return out; }")
        print(json.dumps(res, ensure_ascii=False, indent=1) if not isinstance(res, str) else res)
    b.close()
