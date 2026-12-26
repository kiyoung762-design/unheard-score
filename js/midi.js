/* 세상에 없는 악보 — 표준 MIDI 파일(SMF Type 1) 직접 생성 */
window.US = window.US || {};
(function (US) {
  'use strict';

  const TPQ = 480;
  const BAR_QL = { '4/4': 4, '3/4': 3, '6/8': 3 };
  const PROGRAMS = { piano: 0, guitar: 24, musicbox: 10, strings: 48, epiano: 4 };

  function vlq(n) {
    n = Math.max(0, Math.round(n));
    const out = [n & 0x7F];
    n >>= 7;
    while (n > 0) { out.unshift((n & 0x7F) | 0x80); n >>= 7; }
    return out;
  }
  function ascii(s) {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      out.push(c < 128 ? c : 63);
    }
    return out;
  }
  function utf8(s) {
    const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s) : null;
    if (enc) return Array.prototype.slice.call(enc);
    return ascii(s);
  }
  function chunk(id, data) {
    const len = data.length;
    return Array.prototype.slice.call(ascii(id)).concat([(len >> 24) & 255, (len >> 16) & 255, (len >> 8) & 255, len & 255], data);
  }
  // 이벤트 목록(절대 tick) → MTrk 데이터
  function makeTrack(events, endTick) {
    events.sort(function (a, b) {
      if (a.tick !== b.tick) return a.tick - b.tick;
      return (a.order || 0) - (b.order || 0);
    });
    const data = [];
    let last = 0;
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      const delta = Math.max(0, e.tick - last);
      last = e.tick;
      data.push.apply(data, vlq(delta));
      data.push.apply(data, e.bytes);
    }
    data.push.apply(data, vlq(Math.max(0, endTick - last)));
    data.push(0xFF, 0x2F, 0x00); // End of Track
    return chunk('MTrk', data);
  }

  function build(piece) {
    const tr = piece.transpose || 0;
    const barQL = BAR_QL[piece.meter];
    const totalTicks = Math.round(piece.bars * barQL * TPQ);
    const th = US.Theory;
    const tonicEff = ((piece.keyRoot + tr) % 12 + 12) % 12;
    const sig = th.keySig(tonicEff, piece.mode);
    const sf = sig.acc === '#' ? sig.n : (sig.n === 0 ? 0 : 256 - sig.n);
    const mi = piece.mode === 'minor' ? 1 : 0;

    // ── Track 0: 지휘 트랙 ──
    const t0 = [];
    const name = utf8('Unheard Score - ' + (piece.title || 'Untitled'));
    t0.push({ tick: 0, order: 0, bytes: [0xFF, 0x03].concat(vlq(name.length), name) });
    const tempo = Math.round(60000000 / Math.max(32, Math.min(260, piece.bpm)));
    t0.push({ tick: 0, order: 1, bytes: [0xFF, 0x51, 0x03, (tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255] });
    let nn, dd, cc, bb;
    if (piece.meter === '6/8') { nn = 6; dd = 3; cc = 36; bb = 8; }
    else if (piece.meter === '3/4') { nn = 3; dd = 2; cc = 24; bb = 8; }
    else { nn = 4; dd = 2; cc = 24; bb = 8; }
    t0.push({ tick: 0, order: 2, bytes: [0xFF, 0x58, 0x04, nn, dd, cc, bb] });
    t0.push({ tick: 0, order: 3, bytes: [0xFF, 0x59, 0x02, sf & 255, mi] });
    const track0 = makeTrack(t0, totalTicks);

    // ── Track 1: 멜로디 ──
    const t1 = [];
    const mname = utf8('Melody');
    t1.push({ tick: 0, order: 0, bytes: [0xFF, 0x03].concat(vlq(mname.length), mname) });
    const prog = PROGRAMS[piece.inst] != null ? PROGRAMS[piece.inst] : 0;
    t1.push({ tick: 0, order: 1, bytes: [0xC0, prog] });
    const mel = piece.melody.filter(function (e) { return e.m != null; }).slice().sort(function (a, b) { return a.t - b.t; });
    for (let i = 0; i < mel.length; i++) {
      const e = mel[i];
      const tick = Math.round(e.t * TPQ);
      const dur = Math.max(60, Math.round(e.d * TPQ * 0.94));
      const m = Math.max(0, Math.min(127, Math.round(e.m + tr)));
      const vel = Math.max(26, Math.min(127, Math.round((e.d >= 1 || Math.abs(e.t % barQL) < 1e-6 ? 92 : 78) + (piece.mood === 'grand' || piece.mood === 'solemn' ? 8 : 0))));
      t1.push({ tick: tick, order: 2, bytes: [0x90, m, vel] });
      t1.push({ tick: tick + dur, order: 1, bytes: [0x80, m, 0] });
    }
    const track1 = makeTrack(t1, totalTicks);

    // ── Track 2: 코드 반주 ──
    const t2 = [];
    const cname = utf8('Chords');
    t2.push({ tick: 0, order: 0, bytes: [0xFF, 0x03].concat(vlq(cname.length), cname) });
    t2.push({ tick: 0, order: 1, bytes: [0xC1, 48] }); // Strings
    for (let b = 0; b < piece.bars; b++) {
      const c = piece.chords && piece.chords[b];
      if (!c) continue;
      const rootEff = ((c.rootPc + tr) % 12 + 12) % 12;
      const voicing = th.chordVoicing(rootEff, c.q, 48);
      const bass = 36 + rootEff;
      const tick = Math.round(b * barQL * TPQ);
      const dur = Math.round(barQL * TPQ * 0.96);
      const notes = [bass].concat(voicing);
      for (let k = 0; k < notes.length; k++) {
        const m = Math.max(0, Math.min(127, notes[k]));
        t2.push({ tick: tick, order: 2, bytes: [0x91, m, k === 0 ? 58 : 48] });
        t2.push({ tick: tick + dur, order: 1, bytes: [0x81, m, 0] });
      }
    }
    const track2 = makeTrack(t2, totalTicks);

    const ntrks = 3;
    const header = chunk('MThd', [0, 1, 0, ntrks, (TPQ >> 8) & 255, TPQ & 255]);
    const all = header.concat(track0, track1, track2);
    return new Uint8Array(all);
  }

  US.Midi = { build: build, TPQ: TPQ };
})(window.US);
