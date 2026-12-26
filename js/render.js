/* 세상에 없는 악보 — SVG 오선지 렌더러 (높은음자리표·조표·박자표·코드·음표/쉼표·가사·재생커서) */
window.US = window.US || {};
(function (US) {
  'use strict';

  const TH = US.Theory;
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const GAP = 8;          // 오선 줄 간격
  const STAFF_H = 32;     // 오선 높이 (5줄)
  const STEP = 4;         // 온음계 한 단계 = 4px
  const REST_GLYPH = { 4: '\u{1D13B}', 2: '\u{1D13C}', 1: '\u{1D13D}', 0.5: '\u{1D13E}', 0.25: '\u{1D13F}' };
  const CLEF = '\u{1D11E}';
  const DRUM = true; // placeholder

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rt(v) { return Math.round(v * 100) / 100; }
  function isDotted(d) {
    const v = Math.round(d * 1000) / 1000;
    return v === 0.75 || v === 1.5 || v === 3 || v === 6 || v === 0.375 || v === 0.1875;
  }
  function isHollow(d) { return d >= 2 - 1e-6; }
  function hasStem(d, isWholeBar) { return !(d >= 3.99) && !isWholeBar; }
  function lyricText(ly) { return String(ly == null ? '' : ly).replace(/^[\s]+/, ''); }
  function textW(str, fs) {
    let w = 0;
    for (const ch of String(str)) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x1100 && cp <= 0xD7AF) w += fs * 0.96;       // 한글
      else if (cp >= 0x3000 && cp <= 0x9FFF) w += fs * 0.96;  // CJK/가나
      else if (ch === ' ') w += fs * 0.28;
      else if (ch === '–' || ch === '—') w += fs * 0.6;
      else if (ch === '-') w += fs * 0.34;
      else w += fs * 0.56;
    }
    return w;
  }

  function spell(piece) {
    const tr = piece.transpose || 0;
    const tonicEff = ((piece.keyRoot + tr) % 12 + 12) % 12;
    const spelling = TH.keySpelling(tonicEff, piece.mode);
    const sig = TH.keySigSteps(tonicEff, piece.mode);
    const byPc = {};
    spelling.forEach(function (s) { byPc[s.pc] = s; });
    return { tonicEff: tonicEff, spelling: spelling, sig: sig, byPc: byPc };
  }

  // MIDI → { y, step, acc } (오선 위 y좌표, 온음계 단계, 임시표)
  function pitchPos(midi, sp, y0) {
    const pc = ((midi % 12) + 12) % 12;
    const entry = sp.byPc[pc];
    let letterIdx, acc = null;
    if (entry) {
      letterIdx = LETTERS.indexOf(entry.letter);
    } else {
      const nm = sp.sig.acc === '#' ? TH.SHARP_NAMES[pc] : TH.FLAT_NAMES[pc];
      letterIdx = LETTERS.indexOf(nm[0]);
      acc = sp.sig.acc === '#' ? '♯' : '♭';
    }
    const oct = Math.floor(midi / 12) - 1;
    const step = (oct - 4) * 7 + letterIdx - 2; // E4 = 0
    const y = y0 + STAFF_H - step * STEP;
    return { y: y, step: step, acc: acc };
  }

  // ── 막대(마디)별 슬롯 폭 계산 ──
  function computeLayout(piece, opts) {
    const width = Math.max(240, Math.round(opts.width));
    const print = !!opts.print;
    const showLyrics = opts.showLyrics !== false;
    const meter = piece.meter;
    const barQL = meter === '4/4' ? 4 : 3;
    const tr = piece.transpose || 0;
    const sp = spell(piece);
    const lyricFont = opts.lyricFont || (print ? 13 : 14);
    const noteFont = print ? 13 : 14;
    const nKeys = sp.sig.n;
    const clefX = 18;
    const keyStart = 36;
    const startW = keyStart + nKeys * 7 + 26;          // + 박자표(11 center) + 여백
    const startW2 = keyStart + nKeys * 7 + 6;

    // 각 마디의 이벤트 (빈 곳은 암묵적 쉼표로 채움)
    const eventsByBar = [];
    const melody = piece.melody.slice().sort(function (a, b) { return a.t - b.t; });
    for (let b = 0; b < piece.bars; b++) {
      const t0 = b * barQL, t1 = t0 + barQL;
      const evs = [];
      for (let i = 0; i < melody.length; i++) {
        const e = melody[i];
        if (e.t >= t0 - 1e-6 && e.t < t1 - 1e-6) evs.push(e);
      }
      evs.sort(function (a, b2) { return a.t - b2.t; });
      // 빈 곳 메우기
      const full = [];
      let pos = t0;
      for (let i = 0; i < evs.length; i++) {
        const e = evs[i];
        if (e.t > pos + 1e-6) full.push.apply(full, decomposeRest(pos, e.t - pos, barQL, meter, b));
        full.push(e);
        pos = Math.max(pos, e.t + e.d);
      }
      if (pos < t1 - 1e-6) full.push.apply(full, decomposeRest(pos, t1 - pos, barQL, meter, b));
      // 슬롯 폭
      let sum = 0;
      const slots = [];
      for (let i = 0; i < full.length; i++) {
        const e = full[i];
        const isRest = e.m == null;
        const ly = (!isRest && showLyrics && e.ly) ? lyricText(e.ly) : '';
        const lyW = ly ? textW(ly, lyricFont) : 0;
        const durW = isRest ? 15 + 6 * Math.sqrt(e.d) : 15 + 13.5 * Math.sqrt(e.d);
        const slot = Math.max(isRest ? 17 : 19, durW, lyW + (print ? 5 : 6));
        slots.push({ ev: e, w: slot, off: sum, rest: isRest, implicit: !!e.implicit });
        sum += slot;
      }
      const padX = 9;
      eventsByBar.push({ bar: b, slots: slots, innerW: sum + padX * 2, padX: padX });
    }

    // 시스템 나누기 (내용 폭에 맞춰 자동 줄바꿈 · 데스크톱/인쇄는 한 줄에 최대 4마디)
    const maxW = width - 4;
    const maxBarsPerSys = opts.maxBars || (width >= 560 ? 4 : 2);
    const systems = [];
    let cur = null;
    for (let b = 0; b < piece.bars; b++) {
      const bw = eventsByBar[b].innerW;
      if (!cur) cur = { bars: [], x: startW };
      if (cur.bars.length && (cur.x + bw > maxW || cur.bars.length >= maxBarsPerSys)) {
        systems.push(cur);
        cur = { bars: [], x: startW2 };
      }
      cur.bars.push(b); cur.x += bw;
    }
    if (cur && cur.bars.length) systems.push(cur);

    // 양쪽 정렬(마지막 줄 제외) — 출판 악보처럼 줄을 꽉 채운다
    for (let si = 0; si < systems.length; si++) {
      const sys = systems[si];
      const sx = si === 0 ? startW : startW2;
      let total = 0;
      for (let k = 0; k < sys.bars.length; k++) total += eventsByBar[sys.bars[k]].innerW;
      const avail = maxW - sx - 2;
      const isLast = si === systems.length - 1;
      let extra = 0;
      if (!isLast && avail > total && sys.bars.length) extra = Math.min(avail - total, sys.bars.length * 84) / sys.bars.length;
      sys.barW = sys.bars.map(function (b) { return eventsByBar[b].innerW + extra; });
    }

    const sysGapTop = print ? 30 : 28;   // 코드 기호용 위 여백
    const sysH = print ? 104 : 102;      // 한 시스템 높이
    const topPad = 6;
    const bottomPad = showLyrics ? 14 : 10;
    const height = topPad + systems.length * sysH + bottomPad;

    // 좌표 배치
    const notePos = {};       // ev.id → {x,y,step,bar,sysIdx,y0,lyricY,sysTop,sysH,slotW}
    const barRects = {};      // bar → {x,w,sysIdx,y0,sysTop,sysH,slots:[...]} (절대 x)
    const sysOut = [];
    for (let si = 0; si < systems.length; si++) {
      const sys = systems[si];
      const sysTop = topPad + si * sysH;
      const y0 = sysTop + sysGapTop;
      const outSys = { idx: si, top: sysTop, y0: y0, h: sysH, bars: [], startX: si === 0 ? startW : startW2, melodyOnly: true };
      let x = outSys.startX;
      for (let k = 0; k < sys.bars.length; k++) {
        const b = sys.bars[k];
        const binfo = eventsByBar[b];
        const bx = x, bw = sys.barW[k];
        const grow = (bw - binfo.innerW) / 2;
        const slotsOut = [];
        let curX = bx + grow + binfo.padX;
        for (let i = 0; i < binfo.slots.length; i++) {
          const sl = binfo.slots[i];
          const cx = curX + sl.w / 2;
          const ev = sl.ev;
          const rec = { cx: cx, w: sl.w, rest: sl.rest, implicit: sl.implicit, t: ev.t, d: ev.d, m: ev.m, ly: ev.ly, id: ev.id };
          slotsOut.push(rec);
          if (!sl.rest && ev.m != null) {
            const pp = pitchPos(ev.m + tr, sp, y0);
            notePos[ev.id] = {
              id: ev.id, x: cx, y: pp.y, step: pp.step, acc: pp.acc,
              bar: b, sysIdx: si, y0: y0, sysTop: sysTop, sysH: sysH,
              lyricY: y0 + STAFF_H + (print ? 22 : 23), slotW: sl.w,
              t: ev.t, d: ev.d, dur: ev.d
            };
          }
          curX += sl.w;
        }
        barRects[b] = { bar: b, x: bx, w: bw, sysIdx: si, y0: y0, sysTop: sysTop, sysH: sysH, slots: slotsOut, padX: binfo.padX, grow: grow };
        outSys.bars.push({ bar: b, x: bx, w: bw, slots: slotsOut });
        x += bw;
      }
      outSys.x1 = x; // 시스템 오른쪽 끝 (마지막 마디선)
      outSys.xEnd = x + 8;
      sysOut.push(outSys);
    }
    return {
      width: width, height: height, sp: sp, print: print, showLyrics: showLyrics,
      systems: sysOut, notePos: notePos, barRects: barRects, sysH: sysH,
      lyricFont: lyricFont, startW: startW, startW2: startW2, topPad: topPad
    };
  }

  function decomposeRest(start, len, barQL, meter, barIdx) {
    const out = [];
    let pos = start - barIdx * barQL; // 마디 안 위치
    let rem = len;
    let guard = 0;
    while (rem > 1e-6 && guard++ < 32) {
      const eps = 1e-6;
      let d;
      if (pos < eps && rem >= barQL - eps) d = barQL; // 한 마디 전체 쉼표
      else if (Math.abs(pos % 2) < eps && rem >= 2 - eps) d = 2;
      else if (Math.abs(pos - Math.round(pos)) < eps && rem >= 1 - eps) d = 1;
      else if (rem >= 0.5 - eps) d = 0.5;
      else d = 0.25;
      out.push({ t: start + (pos - (start - barIdx * barQL)), d: d, m: null, ly: '', implicit: true });
      pos += d; rem -= d;
    }
    return out;
  }

  // ── 실제 SVG 문자열 그리기 ──
  function render(svgEl, piece, opts) {
    opts = opts || {};
    const L = computeLayout(piece, opts);
    const sp = L.sp, print = L.print;
    const selId = opts.selectedId != null ? opts.selectedId : null;
    const curId = opts.currentNoteId != null ? opts.currentNoteId : null;
    const pfx = opts.idPrefix || 's';
    const parts = [];
    const width = L.width, height = L.height;

    parts.push('<svg class="score-svg' + (print ? ' score-print' : '') + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="img" aria-label="악보">');
    parts.push('<defs><filter id="' + pfx + '-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>');

    for (let si = 0; si < L.systems.length; si++) {
      const sys = L.systems[si];
      const y0 = sys.y0;
      parts.push('<g class="sys" data-sys="' + si + '">');
      // 5줄 오선
      let d = '';
      for (let i = 0; i < 5; i++) {
        const y = y0 + i * GAP;
        d += 'M1 ' + rt(y) + ' H' + rt(sys.x1 + 6) + ' ';
      }
      parts.push('<path class="staff-lines" d="' + d + '"/>');
      // 높은음자리표
      parts.push('<text class="clef" x="18" y="' + rt(y0 + 31) + '" text-anchor="middle" font-size="' + (print ? 44 : 46) + '">' + CLEF + '</text>');
      // 조표
      const kx = 36;
      for (let i = 0; i < sp.sig.n; i++) {
        const step = sp.sig.steps[i];
        const ys = y0 + STAFF_H - step * STEP;
        if (sp.sig.acc === '#') {
          parts.push('<text class="keysig" x="' + rt(kx + i * 7) + '" y="' + rt(ys + 4.4) + '" font-size="12.5">♯</text>');
        } else {
          parts.push('<text class="keysig" x="' + rt(kx + i * 7) + '" y="' + rt(ys + 2.4) + '" font-size="12.5">♭</text>');
        }
      }
      // 박자표 (첫 시스템만)
      if (si === 0) {
        const tx = kx + sp.sig.n * 7 + 11;
        const nums = piece.meter.split('/');
        parts.push('<text class="timesig" x="' + rt(tx) + '" y="' + rt(y0 + 14) + '" text-anchor="middle" font-size="' + (print ? 17 : 18) + '">' + nums[0] + '</text>');
        parts.push('<text class="timesig" x="' + rt(tx) + '" y="' + rt(y0 + 30) + '" text-anchor="middle" font-size="' + (print ? 17 : 18) + '">' + nums[1] + '</text>');
      }

      // 마디들
      for (let k = 0; k < sys.bars.length; k++) {
        const bar = sys.bars[k];
        const b = bar.bar;
        const bx = bar.x, bw = bar.w;
        // 코드 기호
        if (piece.chords && piece.chords[b]) {
          const c = piece.chords[b];
          const rootEff = ((c.rootPc + (piece.transpose || 0)) % 12 + 12) % 12;
          const label = TH.chordName(rootEff, c.q, sp.spelling);
          parts.push('<text class="chord" x="' + rt(bx + 4) + '" y="' + rt(y0 - 16) + '" font-size="' + (print ? 13.5 : 14) + '">' + esc(label) + '</text>');
        }
        // 빈 곳 클릭용 rect
        parts.push('<rect class="bar-hit" data-bar="' + b + '" x="' + rt(bx) + '" y="' + rt(y0 - 14) + '" width="' + rt(bw) + '" height="' + rt(STAFF_H + 46) + '" fill="transparent"/>');
        // 슬롯(쉼표·음표·가사)
        for (let i = 0; i < bar.slots.length; i++) {
          const rec = bar.slots[i];
          const cx = rec.cx;
          if (rec.rest) {
            drawRest(parts, rec, y0, piece.meter, L);
            continue;
          }
          drawNote(parts, rec, L, piece, { selId: selId, curId: curId, pfx: pfx });
        }
        // 마디선
        const isLast = (b === piece.bars - 1);
        if (isLast) {
          parts.push('<line class="barline thin" x1="' + rt(bx + bw - 4.5) + '" y1="' + rt(y0) + '" x2="' + rt(bx + bw - 4.5) + '" y2="' + rt(y0 + STAFF_H) + '"/>');
          parts.push('<line class="barline thick" x1="' + rt(bx + bw) + '" y1="' + rt(y0) + '" x2="' + rt(bx + bw) + '" y2="' + rt(y0 + STAFF_H) + '"/>');
        } else {
          parts.push('<line class="barline" x1="' + rt(bx + bw) + '" y1="' + rt(y0) + '" x2="' + rt(bx + bw) + '" y2="' + rt(y0 + STAFF_H) + '"/>');
        }
      }
      // 재생 커서 (화면용)
      if (!print) {
        parts.push('<line class="playhead" id="' + pfx + '-playhead" x1="0" y1="' + rt(y0 - 8) + '" x2="0" y2="' + rt(y0 + STAFF_H + 30) + '" opacity="0"/>');
      }
      parts.push('</g>');
    }
    parts.push('</svg>');
    svgEl.innerHTML = parts.join('');
    L.svg = svgEl.querySelector('svg');
    return L;
  }

  function drawRest(parts, rec, y0, meter, L) {
    const d = rec.d;
    let glyph, y;
    if (d >= 3.99 || (Math.abs(d - 3) < 1e-6 && meter === '6/8')) { glyph = REST_GLYPH[4]; y = y0 + 8; }        // 한 마디 쉼표(온쉼표 모양)
    else if (Math.abs(d - 3) < 1e-6) { glyph = REST_GLYPH[4]; y = y0 + 8; }
    else if (Math.abs(d - 2) < 1e-6) { glyph = REST_GLYPH[2]; y = y0 + 16.5; }
    else if (Math.abs(d - 1) < 1e-6) { glyph = REST_GLYPH[1]; y = y0 + 17; }
    else if (Math.abs(d - 0.5) < 1e-6) { glyph = REST_GLYPH[0.5]; y = y0 + 17; }
    else { glyph = REST_GLYPH[0.25]; y = y0 + 17; }
    parts.push('<text class="rest" x="' + rt(rec.cx) + '" y="' + rt(y) + '" text-anchor="middle" font-size="' + (L.print ? 21 : 22) + '" data-rest="' + rt(rec.t) + '">' + glyph + '</text>');
  }

  function drawNote(parts, rec, L, piece, o) {
    const pos = L.notePos[rec.id];
    if (!pos) return;
    const cx = pos.x, cy = pos.y, step = pos.step;
    const d = rec.d;
    const wholeBar = d >= 3.99;
    const hollow = isHollow(d);
    const stem = hasStem(d, wholeBar);
    const stemUp = step < 4;
    const cls = ['note'];
    if (o.curId === rec.id) cls.push('is-current');
    if (o.selId === rec.id) cls.push('is-selected');
    const cur = o.curId === rec.id, sel = o.selId === rec.id;
    parts.push('<g class="' + cls.join(' ') + '" data-nid="' + rec.id + '">');
    // 임시표
    if (pos.acc) {
      parts.push('<text class="accidental" x="' + rt(cx - 12) + '" y="' + rt(cy + 4.4) + '" text-anchor="middle" font-size="13">' + pos.acc + '</text>');
    }
    // 보조선
    if (step < 0) {
      for (let s = -2; s >= step; s -= 2) {
        const ly = pos.y0 + STAFF_H - s * STEP;
        parts.push('<line class="ledger" x1="' + rt(cx - 9) + '" y1="' + rt(ly) + '" x2="' + rt(cx + 9) + '" y2="' + rt(ly) + '"/>');
      }
    } else if (step > 8) {
      for (let s = 10; s <= step; s += 2) {
        const ly = pos.y0 + STAFF_H - s * STEP;
        parts.push('<line class="ledger" x1="' + rt(cx - 9) + '" y1="' + rt(ly) + '" x2="' + rt(cx + 9) + '" y2="' + rt(ly) + '"/>');
      }
    }
    // 음표 머리
    parts.push('<ellipse class="note-head' + (hollow ? ' hollow' : '') + '" cx="' + rt(cx) + '" cy="' + rt(cy) + '" rx="5.5" ry="3.9" transform="rotate(-20 ' + rt(cx) + ' ' + rt(cy) + ')"/>');
    // 기둥·깃발
    if (stem) {
      const sx = stemUp ? cx + 5 : cx - 5;
      const tipY = stemUp ? cy - 25 : cy + 25;
      parts.push('<line class="note-stem" x1="' + rt(sx) + '" y1="' + rt(cy) + '" x2="' + rt(sx) + '" y2="' + rt(tipY) + '"/>');
      const flags = d <= 0.25 + 1e-6 ? 2 : (d <= 0.5 + 1e-6 ? 1 : 0);
      for (let f = 0; f < flags; f++) {
        const fy = tipY + (stemUp ? f * 5.5 : -f * 5.5);
        const path = stemUp
          ? 'M' + rt(sx) + ' ' + rt(fy) + ' c 8.2 3.4 10.6 11.2 4.8 17.5 c 1.4 -6 -1.2 -10.2 -4.8 -12.2 Z'
          : 'M' + rt(sx) + ' ' + rt(fy) + ' c -8.2 -3.4 -10.6 -11.2 -4.8 -17.5 c -1.4 6 1.2 10.2 4.8 12.2 Z';
        parts.push('<path class="note-flag" d="' + path + '"/>');
      }
    }
    // 점음표
    if (isDotted(d)) {
      const dx = cx + (stemUp ? 8.5 : 8.5);
      const dy = cy + (step % 2 === 0 ? -1.8 : 0);
      parts.push('<circle class="note-dot" cx="' + rt(dx) + '" cy="' + rt(dy) + '" r="1.6"/>');
    }
    // 가사 (음표 바로 아래)
    if (L.showLyrics && rec.ly) {
      const txt = lyricText(rec.ly);
      const fs = L.lyricFont;
      const tw = textW(txt, fs);
      const maxW = Math.max(rec.w - 2, 12);
      const clip = (txt === '–') ? 'lyric is-dash' : 'lyric';
      let attrs = 'x="' + rt(cx) + '" y="' + rt(pos.lyricY) + '" text-anchor="middle" font-size="' + fs + '"';
      if (tw > maxW) attrs += ' textLength="' + rt(maxW) + '" lengthAdjust="spacingAndGlyphs"';
      parts.push('<text class="' + clip + ((o.curId === rec.id) ? ' is-current' : '') + ((o.selId === rec.id) ? ' is-selected' : '') + '" data-lyric="' + rec.id + '" ' + attrs + '>' + esc(txt) + '</text>');
    }
    parts.push('</g>');
  }

  // 화면용: 현재 음표·가사 강조 + 커서 이동
  function highlight(svgEl, layout, curId, prevId) {
    if (!svgEl) return;
    if (prevId != null && prevId !== curId) {
      svgEl.querySelectorAll('[data-nid="' + prevId + '"]').forEach(function (el) { el.classList.remove('is-current'); });
      svgEl.querySelectorAll('[data-lyric="' + prevId + '"]').forEach(function (el) { el.classList.remove('is-current'); });
    }
    if (curId != null) {
      svgEl.querySelectorAll('[data-nid="' + curId + '"]').forEach(function (el) { el.classList.add('is-current'); });
      svgEl.querySelectorAll('[data-lyric="' + curId + '"]').forEach(function (el) { el.classList.add('is-current'); });
    }
  }

  function setCursor(svgEl, x, visible) {
    if (!svgEl) return;
    const ph = svgEl.querySelector('.playhead');
    if (!ph) return;
    if (x == null) { ph.setAttribute('opacity', '0'); return; }
    ph.setAttribute('x1', rt(x)); ph.setAttribute('x2', rt(x));
    ph.setAttribute('opacity', visible === false ? '0' : '1');
  }

  US.Render = {
    render: render,
    computeLayout: computeLayout,
    highlight: highlight,
    setCursor: setCursor,
    pitchPos: pitchPos,
    spell: spell,
    textW: textW,
    lyricText: lyricText,
    GAP: GAP,
    STAFF_H: STAFF_H
  };
})(window.US);
