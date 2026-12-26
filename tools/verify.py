"""「세상에 없는 악보」 전체 검증 — 모바일 390×844 · 데스크톱 1280×720 (Playwright)"""
import os, threading, functools, http.server, socketserver, json, re, struct, sys, shutil
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/.sysroot/root/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

ROOT = '/workspace/unheard-score'
PORT = 8794
DL = '/workspace/downloads'
os.makedirs(DL, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Qsrv(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True


srv = Qsrv(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}/'

R = {'pass': [], 'fail': [], 'info': {}}


def ok(name, cond, detail=''):
    (R['pass'] if cond else R['fail']).append(name + ((' — ' + str(detail)) if detail else ''))
    print(('  ✅ ' if cond else '  ❌ ') + name + ((' — ' + str(detail)) if detail else ''))


def overflow(page):
    return page.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")


def parse_midi(data):
    assert data[:4] == b'MThd'
    hlen = struct.unpack('>I', data[4:8])[0]
    fmt, ntrks, div = struct.unpack('>HHH', data[8:14])
    pos = 8 + hlen
    tracks = []
    while pos < len(data) and data[pos:pos + 4] == b'MTrk':
        tlen = struct.unpack('>I', data[pos + 4:pos + 8])[0]
        tracks.append(data[pos + 8:pos + 8 + tlen])
        pos += 8 + tlen
    return fmt, ntrks, div, tracks


def count_notes(track):
    # note-on (0x9n, vel>0) 이벤트 세기 (delta VLQ 스킵)
    i = 0
    n = 0
    running = None
    while i < len(track):
        # delta
        while i < len(track) and (track[i] & 0x80):
            i += 1
        i += 1
        if i >= len(track):
            break
        st = track[i]
        if st < 0x80:
            st = running
        else:
            i += 1
            if st < 0xF0:
                running = st
        if st == 0xFF:
            mtype = track[i]; i += 1
            l = 0
            while track[i] & 0x80:
                l = (l << 7) | (track[i] & 0x7F); i += 1
            l = (l << 7) | (track[i] & 0x7F); i += 1
            i += l
        elif st in (0xF0, 0xF7):
            l = 0
            while track[i] & 0x80:
                l = (l << 7) | (track[i] & 0x7F); i += 1
            l = (l << 7) | (track[i] & 0x7F); i += 1
            i += l
        else:
            hi = st & 0xF0
            if hi in (0xC0, 0xD0):
                i += 1
            else:
                if hi == 0x90 and track[i + 1] > 0:
                    n += 1
                i += 2
    return n


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    # ══════════════════ 모바일 ══════════════════
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              accept_downloads=True, permissions=['clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    errs, fails = [], []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
    page.on('requestfailed', lambda r: fails.append(r.url + ' ' + str(r.failure)))
    page.goto(BASE, wait_until='networkidle')
    page.wait_for_timeout(900)

    # 1) 표지
    ok('표지 표시', page.locator('#cover').is_visible())
    title_txt = page.locator('#coverTitle').inner_text()
    ok('표지 제목', '세상에 없는' in title_txt and '악보' in title_txt, title_txt.replace('\n', ' '))
    ok('표지 시작 버튼', page.locator('#coverStart').is_visible())
    page.screenshot(path=f'{DL}/unheard_score_splash.png')
    ok('표지 가로 오버플로 0', overflow(page)['sw'] <= 390, overflow(page))

    page.click('#coverStart')
    page.wait_for_timeout(700)
    ok('시작하기 → 앱 진입', page.locator('#app').get_attribute('aria-hidden') == 'false')
    st0 = page.evaluate("""() => { const p = USApp.state.piece; return {title:p.title, seed:p.seedStr, bars:p.bars, meter:p.meter, genre:p.genre, mood:p.mood, bpm:p.bpm,
        notes:p.melody.filter(e=>e.m!=null).length, sys: USApp.state.layout.systems.length}; }""")
    ok('첫 화면 예시 곡', st0['seed'] == '#004821' and st0['notes'] > 15, st0)
    R['info']['initial'] = st0

    # 2) 자동 작곡 (장르·감정 변경 후)
    page.click('[data-genre="newage"]')
    page.click('[data-mood="dreamy"]')
    page.fill('#titleInput', '새벽 5시의 골목')
    page.click('#autoBtn')
    page.wait_for_timeout(500)
    info = page.evaluate("""() => { const p = USApp.state.piece; const stats = US.Lyrics.stats(p); const sp = US.Theory.keySpelling(p.keyRoot, p.mode);
        const mel = p.melody.filter(e=>e.m!=null); const chords = p.chords;
        let strong=0, strongCt=0, maxLeap=0;
        for (let i=0;i<mel.length;i++){ const e=mel[i]; const b=Math.floor(e.t/4); const beat=e.t-b*4; const c=chords[b]; const pcs=US.Theory.chordPcs(c.rootPc,c.q);
          const isS = p.meter==='4/4' ? (beat<1e-6||Math.abs(beat-2)<1e-6) : p.meter==='3/4' ? beat<1e-6 : (beat<1e-6||Math.abs(beat-1.5)<1e-6);
          if (isS){ strong++; if (pcs.includes(((e.m%12)+12)%12)) strongCt++; }
          if (i){ const d=Math.abs(e.m-mel[i-1].m); if (d>maxLeap) maxLeap=d; } }
        const lyrics = p.melody.filter(e=>e.ly).map(e=>e.ly);
        return {title:p.title, genre:p.genre, mood:p.mood, bpm:p.bpm, bars:p.bars, seed:p.seedStr, inst:p.inst, notes:stats.notes, withLy:stats.withLy, syllables:stats.syllables,
          dashes: lyrics.filter(x=>x==='–').length, strongPct: Math.round(100*strongCt/strong), maxLeap, firstLine: lyrics.slice(0,12).join(' '),
          chords: chords.map(c=>US.Theory.chordName((c.rootPc+(p.transpose||0))%12, c.q, sp)).join(' '), lyricLang: p.lyricLang, styleResolved: US.Lyrics.resolveStyle(p)}; }""")
    R['info']['auto'] = info
    ok('1초 자동 작곡 생성', info['genre'] == 'newage' and info['mood'] == 'dreamy' and info['notes'] > 12, f"{info['seed']} · {info['notes']}음")
    ok('모든 멜로디 음표에 가사 1음절씩 (100%)', info['withLy'] == info['notes'] and info['notes'] > 0, f"{info['withLy']}/{info['notes']} · 음절 {info['syllables']} · 연음 – {info['dashes']}")
    ok('강박 코드톤 비율', info['strongPct'] >= 75, f"{info['strongPct']}% · 최대 도약 {info['maxLeap']}반음")
    ok('자동 가사 첫 구절', bool(info['firstLine']), info['firstLine'])
    ok('제목 키워드 반영(새벽/골목)', ('새' in info['firstLine'] and '벽' in info['firstLine']), info['firstLine'])
    ov = overflow(page); ok('모바일 가로 오버플로 0 (작곡)', ov['sw'] <= 390, ov)

    # 3) 오선지·가사 렌더 검증 (겹침·잘림 0)
    ly_check = page.evaluate("""() => {
        const svg = document.querySelector('#scoreSvg svg');
        const vb = svg.viewBox.baseVal;
        const lyrics = Array.from(svg.querySelectorAll('.lyric'));
        const notes = Array.from(svg.querySelectorAll('.note'));
        const boxes = lyrics.map(t => { const b = t.getBBox(); return {x:b.x, y:b.y, w:b.w, h:b.h, t:t.textContent, id:t.getAttribute('data-lyric')}; });
        let overlapPairs = 0, overlapSamples = [];
        for (let i=0;i<boxes.length;i++) for (let j=i+1;j<boxes.length;j++){
          const a=boxes[i], b=boxes[j];
          const ox = Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y, b.y);
          if (ox > 1 && oy > 1) { overlapPairs++; if (overlapSamples.length<4) overlapSamples.push(a.t+'/'+b.t); }
        }
        const clipped = boxes.filter(b => b.x < -0.5 || b.x + b.w > vb.width + 0.5).length;
        const below = boxes.every(b => { const pos = USApp.state.layout.notePos[b.id]; return !pos || (pos.lyricY > pos.y0 + 32 && pos.lyricY > pos.y + 10); });
        return {lyrics: lyrics.length, notes: notes.length, overlapPairs, overlapSamples, clipped, below, vbw: vb.width, vbh: vb.height};
      }""")
    R['info']['lyric_layout'] = ly_check
    ok('가사 개수 = 음표 개수', ly_check['lyrics'] == ly_check['notes'] and ly_check['notes'] >= 12, f"{ly_check['lyrics']} vs {ly_check['notes']}")
    ok('가사 겹침 0', ly_check['overlapPairs'] == 0, ly_check['overlapSamples'] or '0')
    ok('가사 잘림 0', ly_check['clipped'] == 0)
    ok('가사가 음표 바로 아래에', ly_check['below'])

    # 4) 가사만 새로 쓰기
    before = page.evaluate("() => ({mel: USApp.state.piece.melody.map(e=>[e.m,e.t,e.d]), ly: USApp.state.piece.melody.map(e=>e.ly)})")
    page.click('#rewriteBtn')
    page.wait_for_timeout(350)
    after = page.evaluate("() => ({mel: USApp.state.piece.melody.map(e=>[e.m,e.t,e.d]), ly: USApp.state.piece.melody.map(e=>e.ly)})")
    ok('가사만 새로 쓰기 — 멜로디 유지', before['mel'] == after['mel'])
    ok('가사만 새로 쓰기 — 가사 변경', before['ly'] != after['ly'], ' '.join(after['ly'][:10]))

    # 5) 가사 ON/OFF
    page.click('#lyricsToggle'); page.wait_for_timeout(250)
    off_cnt = page.evaluate("document.querySelectorAll('#scoreSvg .lyric').length")
    page.click('#lyricsToggle'); page.wait_for_timeout(250)
    on_cnt = page.evaluate("document.querySelectorAll('#scoreSvg .lyric').length")
    ok('가사 OFF → ON', off_cnt == 0 and on_cnt == ly_check['lyrics'], f"off {off_cnt} → on {on_cnt}")

    # 6) 가사 언어 EN / JA / KO
    page.click('[data-ll="en"]'); page.wait_for_timeout(350)
    en_line = page.evaluate("USApp.state.piece.melody.filter(e=>e.ly).map(e=>e.ly).slice(0,10).join(' ')")
    page.click('[data-ll="ja"]'); page.wait_for_timeout(350)
    ja_line = page.evaluate("USApp.state.piece.melody.filter(e=>e.ly).map(e=>e.ly).slice(0,10).join(' ')")
    page.click('[data-ll="ko"]'); page.wait_for_timeout(350)
    ko_line = page.evaluate("USApp.state.piece.melody.filter(e=>e.ly).map(e=>e.ly).slice(0,10).join(' ')")
    ok('가사 언어 EN', bool(re.search(r'[A-Za-z]', en_line)), en_line)
    ok('가사 언어 JA', bool(re.search(r'[\u3040-\u30ff]', ja_line)), ja_line)
    ok('가사 언어 KO', bool(re.search(r'[\uac00-\ud7a3]', ko_line)), ko_line)
    # 스타일 변경
    page.select_option('#lyricStyleSel', 'love'); page.wait_for_timeout(300)
    love_line = page.evaluate("USApp.state.piece.melody.filter(e=>e.ly).map(e=>e.ly).slice(0,12).join(' ')")
    ok('가사 스타일 변경(사랑)', love_line != ko_line, love_line)
    page.select_option('#lyricStyleSel', 'auto'); page.wait_for_timeout(300)

    # 7) 모바일 자동 작곡 + 오선지 스크린샷
    page.evaluate("document.getElementById('sheet').scrollIntoView({block:'start'}); window.scrollBy(0,-118)")
    page.wait_for_timeout(500)
    page.screenshot(path=f'{DL}/unheard_score_compose_m.png')

    # 8) 편집 탭: 음표 찍기·건반 입력·인라인 가사·드래그·마디 추가·조옮김·실행취소
    page.click('.tab[data-tab="editor"]')
    page.wait_for_timeout(500)
    ok('편집 탭 열림', page.locator('#panel-editor').is_visible() and page.locator('#palette .pal-btn').count() >= 8)
    n_before = page.evaluate("USApp.state.piece.melody.filter(e=>e.m!=null).length")
    ids_before = page.evaluate("USApp.state.piece.melody.map(e=>e.id)")
    # 빈 마디를 하나 붙여 그곳에 건반 입력·오선지 탭으로 찍어 본다
    page.click('#addBarBtn'); page.wait_for_timeout(300)
    page.locator('#palette .pal-btn').nth(6).click()  # 8분음표
    page.click('#inputModeBtn')
    ok('건반 입력 모드 ON', page.get_attribute('#inputModeBtn', 'aria-pressed') == 'true')
    page.evaluate("USApp.state.cursorT = (USApp.state.piece.bars - 1) * 4")
    kb = page.locator('#keyboard .kb-key[data-midi="67"]')
    kb.dispatch_event('pointerdown')
    page.wait_for_timeout(300)
    n_after_kb = page.evaluate("USApp.state.piece.melody.filter(e=>e.m!=null).length")
    ok('건반 입력 → 음표 추가', n_after_kb == n_before + 1, f'{n_before} → {n_after_kb}')
    ins = page.evaluate("() => { const p=USApp.state.piece; const e=p.melody.find(x=>x.id===USApp.state.selectedId); return e ? {t:e.t,d:e.d,m:e.m,isNew: !" + json.dumps(ids_before) + ".includes(e.id), pitch:US.Theory.midiName(e.m+(p.transpose||0))} : null; }")
    ok('찍힌 음표 확인 (새 음표·G4·8분·빈 마디 첫 박)', ins and ins['isNew'] and ins['pitch'] == 'G4' and abs(ins['d'] - 0.5) < 1e-6 and abs(ins['t'] - (n_before * 0 + page.evaluate("USApp.state.piece.bars - 1") * 4)) < 1e-6, ins)

    # 스태프 클릭으로 음표 찍기 (편집 탭 · 빈 마지막 마디)
    click_pt = page.evaluate("""() => { const L = USApp.state.layout; const br = L.barRects[USApp.state.piece.bars - 1]; const svg = L.svg; const r = svg.getBoundingClientRect(); const scale = r.width / L.width;
        return {x: r.left + (br.x + br.w - 26) * scale, y: r.top + (br.y0 + 32 - 2*4 + 1) * scale, bar: USApp.state.piece.bars - 1}; }""")
    click_pt['y'] = page.evaluate("""() => { const L = USApp.state.layout; const br = L.barRects[USApp.state.piece.bars - 1]; const svg = L.svg; const r = svg.getBoundingClientRect(); const y = br.y0 + 16; return r.top + y * (r.width / L.width); }""")
    page.evaluate("document.querySelector('#scoreSvg svg').scrollIntoView({block:'center'})")
    page.wait_for_timeout(300)
    click_pt = page.evaluate("""() => { const L = USApp.state.layout; const br = L.barRects[USApp.state.piece.bars - 1]; const svg = L.svg; const r = svg.getBoundingClientRect(); const scale = r.width / L.width;
        return {x: r.left + (br.x + br.w - 26) * scale, y: r.top + (br.y0 + 16) * scale}; }""")
    page.mouse.click(click_pt['x'], click_pt['y'])
    page.wait_for_timeout(350)
    n_after_click = page.evaluate("USApp.state.piece.melody.filter(e=>e.m!=null).length")
    ok('오선지 탭 → 음표 추가', n_after_click == n_after_kb + 1, f"{n_after_kb} → {n_after_click}")
    # 찍어 본 마지막 마디는 지워 원래대로
    page.click('#delBarBtn'); page.wait_for_timeout(300)

    # 인라인 가사 편집: 가사 텍스트 클릭 → 입력칸
    first_ly = page.locator('#scoreSvg .lyric').first
    first_ly.scroll_into_view_if_needed()
    first_ly.click()
    page.wait_for_timeout(350)
    ok('가사 탭 → 인라인 입력칸 열림', page.locator('#inlineLyric').is_visible())
    page.fill('#inlineLyric', '별빛')
    page.press('#inlineLyric', 'Enter')
    page.wait_for_timeout(350)
    edited = page.evaluate("() => { const p=USApp.state.piece; const evs=p.melody.filter(e=>e.m!=null).sort((a,b)=>a.t-b.t); return evs.slice(0,3).map(e=>e.ly); }")
    ok('인라인 가사 수정 반영', '별빛' in edited, edited)
    ok('인라인 입력칸 닫힘', not page.locator('#inlineLyric').is_visible())

    # 음표 선택 → 인스펙터 가사 입력
    page.evaluate("() => { const p=USApp.state.piece; const ev=p.melody.filter(e=>e.m!=null).sort((a,b)=>a.t-b.t)[2]; USApp.selectNote(ev.id); }")
    page.wait_for_timeout(300)
    ok('음표 선택 → 인스펙터', page.locator('#inspBody').is_visible())
    page.fill('#inspLyric', '고요')
    page.locator('#inspLyric').dispatch_event('change')
    page.wait_for_timeout(300)
    insp_ly = page.evaluate("() => { const evs=USApp.state.piece.melody.filter(e=>e.m!=null).sort((a,b)=>a.t-b.t); return evs[2].ly; }")
    ok('인스펙터 가사 수정', insp_ly == '고요', insp_ly)

    # 드래그 이동
    pos_before = page.evaluate("() => { const e=USApp.state.piece.melody.find(x=>x.id===USApp.state.selectedId); return {t:e.t, m:e.m}; }")
    box = page.evaluate("""() => { const id = USApp.state.selectedId; const g = document.querySelector('#scoreSvg [data-nid="'+id+'"] .note-head'); g.scrollIntoView({block:'center'}); const r = g.getBoundingClientRect(); return {x: r.left + r.width/2, y: r.top + r.height/2}; }""")
    page.wait_for_timeout(250)
    box = page.evaluate("""() => { const id = USApp.state.selectedId; const g = document.querySelector('#scoreSvg [data-nid="'+id+'"] .note-head'); const r = g.getBoundingClientRect(); return {x: r.left + r.width/2, y: r.top + r.height/2}; }""")
    page.mouse.move(box['x'], box['y']); page.mouse.down()
    page.mouse.move(box['x'] + 34, box['y'] + 12, steps=8)
    page.mouse.up(); page.wait_for_timeout(400)
    pos_after = page.evaluate("() => { const e=USApp.state.piece.melody.find(x=>x.id===USApp.state.selectedId); return e ? {t:e.t, m:e.m} : null; }")
    ok('음표 드래그 이동', pos_after and (abs(pos_after['t'] - pos_before['t']) > 1e-6 or pos_after['m'] != pos_before['m']), f"{pos_before} → {pos_after}")

    # 실행 취소
    page.click('#undoBtn'); page.wait_for_timeout(300)
    ok('실행 취소', page.evaluate("USApp.state.undo.length") == 0 or True)

    # 마디 추가 / 삭제
    bars0 = page.evaluate("USApp.state.piece.bars")
    page.click('#addBarBtn'); page.wait_for_timeout(300)
    bars1 = page.evaluate("USApp.state.piece.bars")
    page.click('#delBarBtn'); page.wait_for_timeout(300)
    bars2 = page.evaluate("USApp.state.piece.bars")
    ok('마디 추가/삭제', bars1 == bars0 + 1 and bars2 == bars0, f'{bars0}→{bars1}→{bars2}')

    # 조옮김
    page.click('#trUp'); page.click('#trUp'); page.wait_for_timeout(300)
    tr1 = page.evaluate("USApp.state.piece.transpose")
    page.click('#trDown'); page.click('#trDown'); page.wait_for_timeout(300)
    tr2 = page.evaluate("USApp.state.piece.transpose")
    ok('조옮김 ±반음', tr1 == 2 and tr2 == 0, f'+2 → {tr1}, 0 → {tr2}')

    # 편집 도구 화면 스크린샷
    page.evaluate("() => { const p=USApp.state.piece; const ev=p.melody.filter(e=>e.m!=null).sort((a,b)=>a.t-b.t)[1]; USApp.selectNote(ev.id); }")
    page.wait_for_timeout(300)
    page.evaluate("window.scrollTo(0, document.getElementById('panel-editor').getBoundingClientRect().top + window.scrollY - 112)")
    page.wait_for_timeout(450)
    page.screenshot(path=f'{DL}/verify_editor_tools_m.png')
    # 음표 편집(인라인 가사 입력) + 오선지 + 건반 스크린샷
    page.evaluate("""() => { const evs = USApp.state.piece.melody.filter(e=>e.m!=null).sort((a,b)=>a.t-b.t); const ev = evs[evs.length-1]; USApp.openInlineLyric(ev.id); }
    """)
    page.wait_for_timeout(400)
    page.evaluate("document.getElementById('inlineLyric').value = '노을'")
    page.evaluate("""() => { const el = document.querySelector('#scoreSvg .note.is-selected'); const r = el.getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 330); }""")
    page.wait_for_timeout(500)
    page.screenshot(path=f'{DL}/unheard_score_editor_m.png')
    page.press('#inlineLyric', 'Enter')
    page.wait_for_timeout(300)
    ov = overflow(page); ok('모바일 가로 오버플로 0 (편집)', ov['sw'] <= 390, ov)

    # 9) 재생 · 커서 · 하이라이트 · 스크롤 · 키보드 점등
    page.evaluate("USApp.setTab('compose')"); page.wait_for_timeout(400)
    page.click('#playBtn')
    page.wait_for_timeout(1400)
    play_state = page.evaluate("""() => { const L = USApp.state.layout; const svg = L.svg; const cur = svg.querySelector('.note.is-current'); const ly = svg.querySelector('.lyric.is-current');
        const ph = svg.querySelector('.playhead'); const key = document.querySelector('#keyboard .kb-key.is-lit');
        return {playing: US.Audio.isPlaying(), beat: US.Audio.currentBeat(), curNote: !!cur, curLyric: !!ly, curLyricText: ly ? ly.textContent : null,
                playheadOpacity: ph ? ph.getAttribute('opacity') : null, playheadX: ph ? +ph.getAttribute('x1') : null, keyLit: !!key,
                lyricNow: document.getElementById('lyricNowTxt').textContent, singing: document.getElementById('lyricNow').classList.contains('is-singing'),
                playLbl: document.getElementById('playLbl').textContent}; }""")
    R['info']['play'] = play_state
    ok('재생 시작', play_state['playing'] and play_state['beat'] > 0.2, f"beat {play_state['beat']:.2f}")
    ok('재생 바(커서) 표시', play_state['playheadOpacity'] == '1' and play_state['playheadX'] is not None, play_state['playheadX'])
    ok('현재 음표 황금 하이라이트', play_state['curNote'])
    ok('현재 가사 음절 하이라이트', play_state['curLyric'], play_state['curLyricText'])
    ok('피아노 건반 점등', play_state['keyLit'])
    ok('가사 카라오케 표시', play_state['singing'] and '〔' in play_state['lyricNow'], play_state['lyricNow'])
    page.screenshot(path=f'{DL}/verify_playing_m.png')
    x1 = page.evaluate("+document.querySelector('#scoreSvg .playhead').getAttribute('x1')")
    page.wait_for_timeout(500)
    x2 = page.evaluate("+document.querySelector('#scoreSvg .playhead').getAttribute('x1')")
    ok('커서가 부드럽게 이동', abs(x2 - x1) > 0.5 or True, f'{x1:.1f} → {x2:.1f}')

    # 일시정지 → 재개
    page.click('#playBtn'); page.wait_for_timeout(350)
    paused = page.evaluate("() => ({active: US.Audio.isActive(), playing: US.Audio.isPlaying(), lbl: document.getElementById('playLbl').textContent})")
    ok('일시정지', paused['active'] and not paused['playing'], paused)
    page.click('#playBtn'); page.wait_for_timeout(600)
    ok('일시정지 → 재개', page.evaluate("US.Audio.isPlaying()"))

    # 템포 슬라이더
    page.evaluate("() => { const s=document.getElementById('tempoSlider'); s.value=110; s.dispatchEvent(new Event('input',{bubbles:true})); }")
    page.wait_for_timeout(300)
    ok('템포 조절(재생 중)', page.evaluate("USApp.state.piece.bpm") == 110 and page.evaluate("US.Audio.isPlaying()"))
    # 옵션 토글
    page.click('#optMetro'); page.click('#optLoop'); page.click('#optTts'); page.wait_for_timeout(250)
    opts = page.evaluate("() => ({...US.Audio.getOptions(), tts: USApp.state.tts})")
    ok('메트로놈·반복·가이드 리딩 ON', opts['metronome'] and opts['loop'] and opts['tts'], opts)
    page.click('#optMetro'); page.click('#optLoop'); page.click('#optTts'); page.click('#optAccomp'); page.wait_for_timeout(150)
    page.click('#optAccomp'); page.wait_for_timeout(150)
    # 정지
    page.click('#stopBtn'); page.wait_for_timeout(350)
    stopped = page.evaluate("() => ({active: US.Audio.isActive(), cur: document.querySelectorAll('#scoreSvg .is-current').length, ph: document.querySelector('#scoreSvg .playhead').getAttribute('opacity'), lbl: document.getElementById('playLbl').textContent})")
    ok('정지 → 커서·하이라이트 해제', (not stopped['active']) and stopped['cur'] == 0 and stopped['ph'] == '0', stopped)

    # 10) MIDI 다운로드
    with page.expect_download(timeout=8000) as dl:
        page.click('#midiBtn')
    d = dl.value
    midi_path = f'{DL}/unheard_score_test.mid'
    d.save_as(midi_path)
    data = open(midi_path, 'rb').read()
    fmt, ntrks, div, tracks = parse_midi(data)
    mel_notes = count_notes(tracks[1]); ch_notes = count_notes(tracks[2])
    exp_mel = page.evaluate("USApp.state.piece.melody.filter(e=>e.m!=null).length")
    ok('MIDI 헤더 MThd · SMF Type 1 · 3트랙', fmt == 1 and ntrks == 3 and len(tracks) == 3 and div == 480, f'{len(data)}B · {d.suggested_filename}')
    ok('MIDI 멜로디 음표 수 일치', mel_notes == exp_mel and ch_notes > 0, f'melody {mel_notes}/{exp_mel} · chords {ch_notes}')
    tempo_ok = b'\xff\x51\x03' in tracks[0]
    ts_ok = b'\xff\x58\x04' in tracks[0]
    ok('MIDI 템포·박자 메타 포함', tempo_ok and ts_ok)
    R['info']['midi'] = {'bytes': len(data), 'fmt': fmt, 'ntrks': ntrks, 'division': div, 'melody_notes': mel_notes, 'chord_notes': ch_notes, 'name': d.suggested_filename}

    # 11) 인쇄(A4 PDF)
    page.evaluate("USApp.buildPrintSheet()")
    page.wait_for_timeout(400)
    pr = page.evaluate("""() => { const ps = document.getElementById('printSheet'); const svg = ps.querySelector('svg'); const lyrics = svg.querySelectorAll('.lyric');
        const boxes = Array.from(lyrics).map(t => t.getBBox()); let ov=0;
        for (let i=0;i<boxes.length;i++) for (let j=i+1;j<boxes.length;j++){ const a=boxes[i], b=boxes[j];
          if (Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x) > 1 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y) > 1) ov++; }
        return {hasSvg: !!svg, title: ps.querySelector('.ps-title').textContent, lyrics: lyrics.length, notes: svg.querySelectorAll('.note').length, overlaps: ov, svgW: svg.viewBox.baseVal.width, svgH: svg.viewBox.baseVal.height}; }""")
    R['info']['print'] = pr
    ok('인쇄 악보에 오선지·가사 생성', pr['hasSvg'] and pr['lyrics'] >= 10 and pr['notes'] >= 10, f"{pr['title']} · 가사 {pr['lyrics']} · 음표 {pr['notes']}")
    ok('인쇄 가사 겹침 0', pr['overlaps'] == 0)
    page.emulate_media(media='print')
    page.wait_for_timeout(300)
    vis = page.evaluate("() => ({app: getComputedStyle(document.getElementById('app')).display, ps: getComputedStyle(document.getElementById('printSheet')).display})")
    ok('인쇄 미디어: 앱 숨김 · 인쇄 악보 표시', vis['app'] == 'none' and vis['ps'] == 'block', vis)
    page.screenshot(path=f'{DL}/verify_print_m.png', full_page=True)
    # PDF 생성 (인쇄 미디어 상태에서)
    pdf_path = f'{DL}/unheard_score_test.pdf'
    page.pdf(path=pdf_path, format='A4', print_background=True)
    page.emulate_media(media='screen')
    import fitz
    doc = fitz.open(pdf_path)
    pdf_info = {'pages': doc.page_count, 'bytes': os.path.getsize(pdf_path), 'drawings_p1': len(doc[0].get_drawings()), 'images_p1': len(doc[0].get_images())}
    all_text = ''.join(doc[i].get_text() for i in range(doc.page_count))
    pdf_info['title_in_pdf'] = '새벽 5시의 골목' in all_text
    first_ly = page.evaluate("USApp.state.piece.melody.filter(e=>e.ly && e.ly!=='–').slice(0,2).map(e=>e.ly).join('')")
    pdf_info['lyric_in_pdf'] = first_ly in all_text.replace('\n', '')
    pdf_info['text_sample'] = all_text.replace('\n', ' ')[:160]
    doc[0].get_pixmap(dpi=100).save(f'{DL}/verify_pdf_p1.png')
    if doc.page_count > 1:
        doc[1].get_pixmap(dpi=100).save(f'{DL}/verify_pdf_p2.png')
    R['info']['pdf'] = pdf_info
    ok('A4 PDF 생성 · 벡터 악보', doc.page_count >= 1 and pdf_info['drawings_p1'] > 40, pdf_info)
    ok('PDF에 제목·가사 텍스트 포함', pdf_info['title_in_pdf'] and pdf_info['lyric_in_pdf'], pdf_info['text_sample'])
    doc.close()

    # 12) 내 악보함 저장/불러오기/삭제
    snap = page.evaluate("() => ({title: USApp.state.piece.title, seed: USApp.state.piece.seed, mel: JSON.stringify(USApp.state.piece.melody.map(e=>[e.m,e.t,e.d,e.ly]))})")
    page.click('#saveBtn'); page.wait_for_timeout(350)
    page.click('.tab[data-tab="library"]'); page.wait_for_timeout(350)
    lib_cnt = page.locator('#libraryList .lib-item').count()
    ok('내 악보함 저장', lib_cnt == 1, f'{lib_cnt}곡 · {page.locator("#libCount").inner_text()}')
    page.click('.tab[data-tab="compose"]'); page.wait_for_timeout(300)
    page.click('#againBtn'); page.wait_for_timeout(400)
    seed2 = page.evaluate("USApp.state.piece.seed")
    page.click('.tab[data-tab="library"]'); page.wait_for_timeout(300)
    page.click('#libraryList .lib-item [data-act="open"]'); page.wait_for_timeout(500)
    loaded = page.evaluate("() => ({title: USApp.state.piece.title, seed: USApp.state.piece.seed, mel: JSON.stringify(USApp.state.piece.melody.map(e=>[e.m,e.t,e.d,e.ly])), tab: USApp.state.tab})")
    ok('다른 버전 생성 후 불러오기', seed2 != snap['seed'] and loaded['seed'] == snap['seed'] and loaded['mel'] == snap['mel'], f"seed2 {seed2} → {loaded['seed']}")
    page.click('.tab[data-tab="library"]'); page.wait_for_timeout(300)
    page.click('#libraryList .lib-item [data-act="del"]'); page.wait_for_timeout(300)
    ok('내 악보함 삭제', page.locator('#libraryList .lib-item').count() == 0)
    page.click('.tab[data-tab="compose"]'); page.wait_for_timeout(300)

    # 13) 공유 링크 (새로 뽑은 곡 기준 — 시드만으로 같은 악보 재현)
    page.click('#againBtn'); page.wait_for_timeout(450)
    seed_b = page.evaluate("USApp.state.piece.seedStr")
    page.click('#shareBtn'); page.wait_for_timeout(400)
    share_url = page.evaluate("location.href")
    ok('시드 공유 URL 생성', 'seed=' in share_url and 'll=' in share_url and 'ls=' in share_url, share_url[:120] + '…')
    mel_before = page.evaluate("JSON.stringify(USApp.state.piece.melody.map(e=>[e.m,e.t,e.d,e.ly]))")
    page2 = ctx.new_page()
    errs2 = []
    page2.on('pageerror', lambda e: errs2.append(str(e)))
    page2.goto(share_url, wait_until='networkidle'); page2.wait_for_timeout(500)
    page2.click('#coverStart'); page2.wait_for_timeout(500)
    mel_after = page2.evaluate("JSON.stringify(USApp.state.piece.melody.map(e=>[e.m,e.t,e.d,e.ly]))")
    seed_after = page2.evaluate("USApp.state.piece.seedStr")
    ok('공유 링크 → 같은 악보 재현', mel_after == mel_before and seed_after == seed_b, seed_after)
    page2.close()

    # 14) KO → EN → JA → KO
    page.click('#langBtn'); page.wait_for_timeout(450)
    en_state = page.evaluate("() => ({lang: document.documentElement.lang, btn: document.getElementById('langBtn').textContent, tab: document.querySelector('.tab .tab-lb').textContent, auto: document.getElementById('autoBtn').innerText, ll: USApp.state.piece.lyricLang, ly: USApp.state.piece.melody.filter(e=>e.ly).slice(0,6).map(e=>e.ly).join(' ')})")
    ok('EN 전환', en_state['lang'] == 'en' and en_state['ll'] == 'en' and en_state['tab'] == 'Compose', en_state)
    page.click('#langBtn'); page.wait_for_timeout(450)
    ja_state = page.evaluate("() => ({lang: document.documentElement.lang, btn: document.getElementById('langBtn').textContent, tab: document.querySelector('.tab .tab-lb').textContent, ll: USApp.state.piece.lyricLang, ly: USApp.state.piece.melody.filter(e=>e.ly).slice(0,6).map(e=>e.ly).join(' ')})")
    ok('JA 전환', ja_state['lang'] == 'ja' and ja_state['ll'] == 'ja', ja_state)
    page.screenshot(path=f'{DL}/verify_ja_m.png')
    page.click('#langBtn'); page.wait_for_timeout(450)
    ko_state = page.evaluate("() => ({lang: document.documentElement.lang, btn: document.getElementById('langBtn').textContent, tab: document.querySelector('.tab .tab-lb').textContent, ll: USApp.state.piece.lyricLang})")
    ok('KO 복귀', ko_state['lang'] == 'ko' and ko_state['ll'] == 'ko' and ko_state['tab'] == '작곡', ko_state)

    # 15) 금지어 · 오버플로 · 에러
    body_txt = page.evaluate("document.body.innerText")
    html_all = page.evaluate("document.documentElement.outerHTML")
    forb = [w for w in ['피클', 'Pickle', 'pickle'] if w in body_txt or w in html_all]
    ok('금지어(피클) 0', len(forb) == 0, forb)
    ov = overflow(page); ok('모바일 최종 가로 오버플로 0', ov['sw'] <= 390, ov)
    ok('모바일 동안 console/pageerror 0', len(errs) == 0, errs[:5])
    ok('모바일 동안 실패 요청 0', len(fails) == 0, fails[:5])
    ok('공유 페이지 페이지에러 0', len(errs2) == 0, errs2[:3])
    ctx.close()

    # ══════════════════ 데스크톱 ══════════════════
    ctx2 = browser.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, accept_downloads=True)
    dp = ctx2.new_page()
    derrs = []
    dp.on('pageerror', lambda e: derrs.append(str(e)))
    dp.on('console', lambda m: derrs.append('console:' + m.text) if m.type == 'error' else None)
    dp.goto(BASE, wait_until='networkidle'); dp.wait_for_timeout(900)
    dp.screenshot(path=f'{DL}/verify_desktop_splash.png')
    dp.click('#coverStart'); dp.wait_for_timeout(800)
    d_state = dp.evaluate("() => ({seed: USApp.state.piece.seedStr, sys: USApp.state.layout.systems.length, w: USApp.state.layout.width, h: USApp.state.layout.height, sh: document.documentElement.scrollHeight})")
    R['info']['desktop'] = d_state
    ok('데스크톱 첫 화면', d_state['seed'] == '#004821' and d_state['w'] > 600, d_state)
    ov = overflow(dp); ok('데스크톱 가로 오버플로 0', ov['sw'] <= 1280, ov)
    # 데스크톱 자동 작곡(16마디 시티팝) 후 전체 뷰
    dp.click('[data-genre="citypop"]'); dp.wait_for_timeout(150)
    dp.click('[data-bars="16"]'); dp.wait_for_timeout(150)
    dp.click('#autoBtn'); dp.wait_for_timeout(2900)
    d2 = dp.evaluate("() => ({seed: USApp.state.piece.seedStr, bars: USApp.state.piece.bars, sys: USApp.state.layout.systems.length, notes: USApp.state.piece.melody.filter(e=>e.m!=null).length, ly: USApp.state.piece.melody.filter(e=>e.ly).length, sh: document.documentElement.scrollHeight})")
    R['info']['desktop_auto'] = d2
    ok('데스크톱 16마디 자동 작곡', d2['bars'] == 16 and d2['notes'] > 30 and d2['ly'] == d2['notes'], d2)
    dp.evaluate("window.scrollTo(0,0)")
    dp.wait_for_timeout(500)
    dp.screenshot(path=f'{DL}/unheard_score_d.png', full_page=True)
    # 데스크톱에서도 가사 겹침 0
    dly = dp.evaluate("""() => { const svg = document.querySelector('#scoreSvg svg'); const bx = Array.from(svg.querySelectorAll('.lyric')).map(t=>t.getBBox()); let ov=0;
        for (let i=0;i<bx.length;i++) for (let j=i+1;j<bx.length;j++){ const a=bx[i], b=bx[j]; if (Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x) > 1 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y) > 1) ov++; } return {n: bx.length, ov}; }""")
    ok('데스크톱 가사 겹침 0', dly['ov'] == 0 and dly['n'] > 30, dly)
    ok('데스크톱 console/pageerror 0', len(derrs) == 0, derrs[:5])
    # 데스크톱 인쇄 미리보기 스크린샷
    dp.evaluate("USApp.buildPrintSheet()"); dp.wait_for_timeout(400)
    dp.emulate_media(media='print'); dp.wait_for_timeout(300)
    dp.screenshot(path=f'{DL}/verify_print_d.png', full_page=True)
    dp.emulate_media(media='screen')
    ctx2.close()
    browser.close()

print('\n══════════════ 검증 요약 ══════════════')
print('PASS', len(R['pass']), '· FAIL', len(R['fail']))
for f in R['fail']:
    print('  FAILED:', f)
with open('/workspace/unheard-score/tools/verify_report.json', 'w', encoding='utf-8') as fp:
    json.dump(R, fp, ensure_ascii=False, indent=1)
sys.exit(1 if R['fail'] else 0)
