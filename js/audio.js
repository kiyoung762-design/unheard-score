/* 세상에 없는 악보 — Web Audio 합성 악기 5종 · 스케줄러 · 반주 · 메트로놈 · TTS */
window.US = window.US || {};
(function (US) {
  'use strict';

  const BAR_QL = { '4/4': 4, '3/4': 3, '6/8': 3 };
  let ctx = null, master = null, comp = null;
  let audioPiece = null;
  let timeline = null;
  let state = { playing: false, paused: false, beat: 0, bpm: 84, startTime: 0, startBeat: 0, spb: 0.714 };
  let opts = { instrument: 'piano', metronome: false, accomp: true, loop: false };
  let activeNodes = [];
  let timer = null;
  let onStateChange = null;
  let onEnd = null;
  let ksCache = {};

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.82;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ctx.destination);
    return ctx;
  }
  function registerNode(n) { activeNodes.push(n); }
  function stopAllNodes() {
    for (let i = 0; i < activeNodes.length; i++) {
      try { activeNodes[i].stop(0); } catch (e) { /* already stopped */ }
    }
    activeNodes = [];
  }
  function freq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ───────────── 악기 5종 ─────────────
  function synthPiano(t, midi, dur, vel) {
    const f = freq(midi);
    const g = ctx.createGain(); g.connect(master);
    const hold = Math.min(Math.max(dur, 0.16), 4.5);
    const rel = 0.26;
    const partials = [[1, 1.0], [2, 0.46], [3, 0.24], [4, 0.12], [5, 0.065], [6, 0.032], [8, 0.014]];
    const kb = Math.max(0.55, Math.min(1.7, 260 / f));
    for (let i = 0; i < partials.length; i++) {
      const n = partials[i][0], amp = partials[i][1];
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f * n * (1 + 0.00032 * n * n), t);
      const og = ctx.createGain();
      const a = 0.42 * amp * vel;
      const sus = a * (n === 1 ? 0.22 : 0.12);
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(a, t + 0.004);
      og.gain.exponentialRampToValueAtTime(Math.max(0.0002, sus), t + Math.max(0.08, Math.min(hold, 1.1 * kb)));
      og.gain.setTargetAtTime(0.0001, t + hold, rel / 3);
      o.connect(og); og.connect(g);
      o.start(t); o.stop(t + hold + rel * 2 + 0.08);
      registerNode(o);
    }
    // 은은한 해머 어택 (아주 짧은 노이즈성 사인)
    const ha = ctx.createOscillator(); ha.type = 'triangle';
    ha.frequency.setValueAtTime(f * 4.02, t);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.07 * vel, t);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    ha.connect(hg); hg.connect(g); ha.start(t); ha.stop(t + 0.05);
    registerNode(ha);
  }

  function ksBuffer(midi) {
    const key = midi + '@' + ctx.sampleRate;
    if (ksCache[key]) return ksCache[key];
    const sr = ctx.sampleRate, f = freq(midi);
    const N = Math.max(2, Math.round(sr / f));
    const len = Math.floor(sr * 1.9);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    const delay = new Float32Array(N);
    let lp = 0, seed = (12345 + midi * 7919) >>> 0;
    for (let i = 0; i < N; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const r = (seed / 4294967296) * 2 - 1;
      lp = lp * 0.55 + r * 0.45;
      delay[i] = lp;
    }
    const damp = 0.9968 - Math.min(0.004, Math.max(0, (midi - 44) * 0.00006));
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const cur = delay[idx];
      const nxt = delay[(idx + 1) % N];
      data[i] = cur;
      delay[idx] = (cur + nxt) * 0.5 * damp;
      idx = (idx + 1) % N;
    }
    const fade = Math.floor(sr * 0.12);
    for (let i = len - fade; i < len; i++) data[i] *= (len - i) / fade;
    let peak = 0; for (let i = 0; i < len; i++) { const a = Math.abs(data[i]); if (a > peak) peak = a; }
    if (peak > 0) for (let i = 0; i < len; i++) data[i] *= 0.82 / peak;
    ksCache[key] = buf;
    return buf;
  }
  function synthGuitar(t, midi, dur, vel) {
    const src = ctx.createBufferSource(); src.buffer = ksBuffer(midi);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(7200, freq(midi) * 7 + 900), t); lp.Q.value = 0.4;
    const g = ctx.createGain();
    const hold = Math.max(0.22, Math.min(dur + 0.28, 1.7));
    g.gain.setValueAtTime(0.52 * vel, t);
    g.gain.setValueAtTime(0.52 * vel, t + hold * 0.8);
    g.gain.linearRampToValueAtTime(0, t + hold + 0.16);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(t); src.stop(t + hold + 0.2);
    registerNode(src);
  }

  function synthMusicbox(t, midi, dur, vel) {
    const f = freq(midi);
    const g = ctx.createGain(); g.connect(master);
    const partials = [[1, 1.0, 1.5], [2.01, 0.42, 0.95], [3.93, 0.2, 0.5], [6.1, 0.09, 0.26]];
    const scale = Math.max(0.55, Math.min(1.4, dur * 0.9 + 0.4));
    for (let i = 0; i < partials.length; i++) {
      const n = partials[i][0], amp = partials[i][1], dec = partials[i][2] * scale;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * n;
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(amp * vel * 0.34, t + 0.002);
      og.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp * vel * 0.05), t + dec);
      og.gain.setTargetAtTime(0.0001, t + dec, 0.12);
      o.connect(og); og.connect(g);
      o.start(t); o.stop(t + dec + 0.6);
      registerNode(o);
    }
  }

  function synthStrings(t, midi, dur, vel) {
    const f = freq(midi);
    const g = ctx.createGain(); g.connect(master);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5200, f * 4.2 + 320), t); lp.Q.value = 0.5;
    lp.connect(g);
    const attack = 0.15, rel = 0.42, hold = Math.max(dur, 0.25);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.26 * vel, t + attack);
    g.gain.setValueAtTime(0.26 * vel, t + hold);
    g.gain.setTargetAtTime(0.0001, t + hold, rel / 3);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.1;
    const lfoG = ctx.createGain(); lfoG.gain.value = 4.2;
    lfo.connect(lfoG); lfo.start(t); lfo.stop(t + hold + rel * 2 + 0.2);
    registerNode(lfo);
    const voices = [['sawtooth', -7, 0.36], ['sawtooth', 7, 0.36], ['triangle', 0, 0.5]];
    for (let i = 0; i < voices.length; i++) {
      const o = ctx.createOscillator(); o.type = voices[i][0];
      o.frequency.value = f; o.detune.value = voices[i][1];
      lfoG.connect(o.detune);
      const og = ctx.createGain(); og.gain.value = voices[i][2];
      o.connect(og); og.connect(lp);
      o.start(t); o.stop(t + hold + rel * 2 + 0.25);
      registerNode(o);
    }
  }

  function synthEpiano(t, midi, dur, vel) {
    const f = freq(midi);
    const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = f;
    const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = f * 2;
    const modG = ctx.createGain();
    modG.gain.setValueAtTime(f * 2.1 * (0.55 + vel * 0.45), t);
    modG.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.22), t + 0.33);
    mod.connect(modG); modG.connect(car.frequency);
    const mod2 = ctx.createOscillator(); mod2.type = 'sine'; mod2.frequency.value = f * 7.0;
    const mod2G = ctx.createGain();
    mod2G.gain.setValueAtTime(f * 0.7, t);
    mod2G.gain.exponentialRampToValueAtTime(Math.max(0.5, f * 0.02), t + 0.1);
    mod2.connect(mod2G); mod2G.connect(car.frequency);
    const trem = ctx.createOscillator(); trem.frequency.value = 4.6;
    const tremG = ctx.createGain(); tremG.gain.value = 0.035 * vel;
    const g = ctx.createGain(); g.connect(master);
    trem.connect(tremG); tremG.connect(g.gain);
    const hold = Math.min(Math.max(dur, 0.2), 3.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.4 * vel, t + 0.006);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0003, 0.17 * vel), t + Math.max(0.12, hold * 0.88));
    g.gain.setTargetAtTime(0.0001, t + hold, 0.075);
    car.connect(g);
    const stopT = t + hold + 0.55;
    car.start(t); mod.start(t); mod2.start(t); trem.start(t);
    car.stop(stopT); mod.stop(stopT); mod2.stop(stopT); trem.stop(stopT);
    registerNode(car); registerNode(mod); registerNode(mod2); registerNode(trem);
  }

  function playSynth(inst, t, midi, dur, vel) {
    if (inst === 'guitar') return synthGuitar(t, midi, dur, vel);
    if (inst === 'musicbox') return synthMusicbox(t, midi, dur, vel);
    if (inst === 'strings') return synthStrings(t, midi, dur, vel);
    if (inst === 'epiano') return synthEpiano(t, midi, dur, vel);
    return synthPiano(t, midi, dur, vel);
  }

  function synthClick(t, accent) {
    const o = ctx.createOscillator(); o.type = 'triangle';
    const fq = accent ? 1860 : 1240;
    o.frequency.setValueAtTime(fq, t);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = 5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(accent ? 0.2 : 0.12, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.08);
    registerNode(o);
  }

  // ───────────── 반주 패턴 ─────────────
  function buildAccomp(piece) {
    const out = [];
    const tr = piece.transpose || 0;
    const meter = piece.meter, barQL = BAR_QL[meter];
    const style = piece.accomp || 'block';
    const inst = piece.inst;
    const TH = US.Theory;
    for (let b = 0; b < piece.bars; b++) {
      const c = piece.chords && piece.chords[b];
      if (!c) continue;
      const rootEff = ((c.rootPc + tr) % 12 + 12) % 12;
      const t0 = b * barQL;
      const voicing = TH.chordVoicing(rootEff, c.q, 48);
      const bass = 36 + ((rootEff - 0 + 12) % 12);
      const bassMidi = 36 + rootEff; // C2..B2
      function hit(t, d, midis, vel, soft) { out.push({ t: t, d: d, midis: midis, vel: vel, soft: !!soft, done: false }); }
      if (style === 'arp') {
        const ext = voicing.concat([voicing[0] + 12, voicing[1] + 12, voicing[2] + 12]);
        const seq = [0, 1, 2, 3, 2, 1, 0, 2];
        const step = 0.5;
        const n = Math.round(barQL / step);
        for (let k = 0; k < n; k++) {
          const m = ext[seq[k % seq.length] % ext.length];
          hit(t0 + k * step, Math.min(0.95, step * 1.6), [m], k % 4 === 0 ? 0.4 : 0.3, true);
        }
        hit(t0, barQL, [bassMidi], 0.3, true);
      } else if (style === 'waltz') {
        hit(t0, barQL * 0.5, [bassMidi], 0.46, true);
        const beats = meter === '6/8' ? [1.5] : [1, 2];
        for (let k = 0; k < beats.length; k++) hit(t0 + beats[k], 0.8, voicing, 0.34, true);
      } else if (style === 'strum') {
        const beats = meter === '3/4' ? [0, 1, 2] : meter === '6/8' ? [0, 1.5] : [0, 1, 1.5, 2.5, 3];
        for (let k = 0; k < beats.length; k++) {
          const strumNotes = voicing.concat([voicing[0] + 12]).sort(function (a, b2) { return a - b2; });
          hit(t0 + beats[k], 0.42, strumNotes, k % 2 === 0 ? 0.42 : 0.33, true);
        }
        hit(t0, barQL * 0.5, [bassMidi], 0.32, true);
      } else if (style === 'comp') {
        hit(t0, barQL * 0.45, [bassMidi], 0.42, true);
        const beats = meter === '3/4' ? [0.5, 1.5, 2.5] : [0.75, 1.5, 2.5];
        for (let k = 0; k < beats.length; k++) hit(t0 + beats[k], 0.42, voicing, k === 1 ? 0.38 : 0.33, true);
      } else if (style === 'bossa') {
        hit(t0, 1.2, [bassMidi], 0.42, true);
        hit(t0 + 2, 1.2, [bassMidi + 7], 0.36, true);
        const beats = [0.5, 1.5, 3];
        for (let k = 0; k < beats.length; k++) hit(t0 + beats[k], 0.4, voicing, 0.33, true);
      } else if (style === 'pad') {
        const padNotes = voicing.concat([voicing[0] + 12]);
        hit(t0, barQL * 0.98, padNotes, 0.3, true);
        hit(t0, barQL * 0.98, [bassMidi], 0.32, true);
      } else { // block
        const beats = meter === '3/4' ? [0, 1.5] : [0, 2];
        for (let k = 0; k < beats.length; k++) hit(t0 + beats[k], barQL * 0.48, voicing, 0.36, true);
        hit(t0, barQL * 0.48, [bassMidi], 0.34, true);
      }
    }
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }

  // ───────────── 타임라인·스케줄러 ─────────────
  function compile(piece) {
    const tr = piece.transpose || 0;
    const barQL = BAR_QL[piece.meter];
    const melody = [];
    for (let i = 0; i < piece.melody.length; i++) {
      const e = piece.melody[i];
      if (e.m == null) continue;
      melody.push({ t: e.t, d: e.d, m: e.m + tr, id: e.id, done: false });
    }
    melody.sort(function (a, b) { return a.t - b.t; });
    const metro = [];
    for (let b = 0; b < piece.bars; b++) {
      if (piece.meter === '6/8') {
        for (let k = 0; k < 6; k++) metro.push({ t: b * 3 + k * 0.5, accent: k === 0 || k === 3, done: false });
      } else {
        for (let k = 0; k < barQL; k++) metro.push({ t: b * barQL + k, accent: k === 0, done: false });
      }
    }
    const tl = {
      melody: melody, accomp: buildAccomp(piece), metro: metro,
      totalBeats: piece.bars * barQL, barQL: barQL, piece: piece
    };
    return tl;
  }
  function resetDone(tl, fromBeat) {
    for (let i = 0; i < tl.melody.length; i++) tl.melody[i].done = tl.melody[i].t < fromBeat - 1e-6;
    for (let i = 0; i < tl.accomp.length; i++) tl.accomp[i].done = tl.accomp[i].t < fromBeat - 1e-6;
    for (let i = 0; i < tl.metro.length; i++) tl.metro[i].done = tl.metro[i].t < fromBeat - 1e-6;
  }

  function setPiece(piece) {
    if (state.playing) stopInternal(false);
    audioPiece = piece;
    timeline = piece ? compile(piece) : null;
  }
  function rebuildForChange() {
    if (!audioPiece) return;
    const cur = currentBeat();
    timeline = compile(audioPiece);
    resetDone(timeline, cur);
    if (state.playing) { state.startTime = ctx.currentTime + 0.03; state.startBeat = cur; }
    else state.beat = Math.min(cur, timeline.totalBeats);
  }

  function currentBeat() {
    if (!state.playing) return state.beat;
    if (state.paused) return state.beat;
    if (!ctx) return state.beat;
    return state.startBeat + (ctx.currentTime - state.startTime) / state.spb;
  }
  function totalBeats() { return timeline ? timeline.totalBeats : 0; }

  function scheduleTick() {
    if (!state.playing || state.paused || !timeline || !ctx) return;
    const now = ctx.currentTime;
    const horizon = state.startBeat + (now + 0.2 - state.startTime) / state.spb;
    const barQL = timeline.barQL;
    // 멜로디
    for (let i = 0; i < timeline.melody.length; i++) {
      const n = timeline.melody[i];
      if (n.done) continue;
      if (n.t >= horizon) break;
      n.done = true;
      const when = state.startTime + (n.t - state.startBeat) * state.spb;
      if (when < now - 0.05) continue;
      const dur = n.d * state.spb;
      const inBar = ((n.t % barQL) + barQL) % barQL;
      const strong = inBar < 1e-6 || (barQL === 4 && Math.abs(inBar - 2) < 1e-6);
      playSynth(opts.instrument, Math.max(now + 0.005, when), n.m, dur * 0.96, strong ? 0.92 : 0.8);
    }
    // 반주
    if (opts.accomp) {
      for (let i = 0; i < timeline.accomp.length; i++) {
        const a = timeline.accomp[i];
        if (a.done) continue;
        if (a.t >= horizon) break;
        a.done = true;
        const when = state.startTime + (a.t - state.startBeat) * state.spb;
        if (when < now - 0.05) continue;
        const accInst = (opts.instrument === 'musicbox') ? 'piano' : opts.instrument;
        for (let k = 0; k < a.midis.length; k++) {
          const strumDelay = (accInst === 'guitar' && a.midis.length > 3) ? k * 0.016 : k * 0.004;
          playSynth(accInst, Math.max(now + 0.005, when + strumDelay), a.midis[k], a.d * state.spb, a.vel);
        }
      }
    }
    // 메트로놈
    if (opts.metronome) {
      for (let i = 0; i < timeline.metro.length; i++) {
        const mt = timeline.metro[i];
        if (mt.done) continue;
        if (mt.t >= horizon) break;
        mt.done = true;
        const when = state.startTime + (mt.t - state.startBeat) * state.spb;
        if (when < now - 0.05) continue;
        synthClick(Math.max(now + 0.005, when), mt.accent);
      }
    }
    const cur = currentBeat();
    if (cur >= timeline.totalBeats + 0.05) {
      if (opts.loop) {
        // 처음으로 되돌아가 이어서 재생 (꼬리 음은 자연스럽게 울림)
        state.startBeat = 0;
        state.startTime = ctx.currentTime + 0.04;
        resetDone(timeline, 0);
      } else {
        finish();
      }
    }
  }

  function finish() {
    state.playing = false; state.paused = false;
    state.beat = timeline ? timeline.totalBeats : 0;
    stopAllNodes();
    if (timer) { clearInterval(timer); timer = null; }
    if (onStateChange) onStateChange('ended');
    if (onEnd) onEnd();
  }
  function stopInternal(notify) {
    state.playing = false; state.paused = false; state.beat = 0;
    stopAllNodes();
    if (timer) { clearInterval(timer); timer = null; }
    if (notify && onStateChange) onStateChange('stopped');
  }

  function play(fromBeat) {
    ensure();
    if (ctx.state === 'suspended') ctx.resume();
    if (!audioPiece) return;
    if (!timeline) timeline = compile(audioPiece);
    if (state.playing && state.paused) { /* resume */ }
    let start = fromBeat != null ? fromBeat : (state.paused ? state.beat : (state.beat >= timeline.totalBeats - 0.01 ? 0 : state.beat));
    if (start >= timeline.totalBeats - 0.01) start = 0;
    state.bpm = audioPiece.bpm;
    state.spb = 60 / state.bpm;
    if (state.playing && state.paused) {
      // 멈춘 지점부터
      state.paused = false;
      state.startBeat = state.beat;
    } else {
      state.startBeat = start;
    }
    state.beat = state.startBeat;
    state.startTime = ctx.currentTime + 0.05;
    state.playing = true; state.paused = false;
    resetDone(timeline, state.startBeat);
    if (timer) clearInterval(timer);
    timer = setInterval(scheduleTick, 28);
    scheduleTick();
    if (onStateChange) onStateChange('playing');
  }
  function pause() {
    if (!state.playing || state.paused) return;
    state.beat = Math.min(currentBeat(), timeline ? timeline.totalBeats : 0);
    state.paused = true;
    stopAllNodes();
    if (onStateChange) onStateChange('paused');
  }
  function stop() {
    stopInternal(true);
  }
  function toggle() {
    if (state.playing && !state.paused) pause();
    else play();
  }
  function setTempo(bpm) {
    state.bpm = Math.max(40, Math.min(208, Number(bpm) || 80));
    state.spb = 60 / state.bpm;
    if (state.playing && !state.paused && timeline) {
      const cur = Math.min(currentBeat(), timeline.totalBeats);
      stopAllNodes();
      state.startBeat = cur; state.startTime = (ctx ? ctx.currentTime : 0) + 0.04;
      resetDone(timeline, cur);
    }
  }
  function setOption(k, v) {
    opts[k] = v;
    if (k === 'accomp' && timeline) {
      const cur = state.playing ? currentBeat() : state.beat;
      if (!v) { timeline.accomp.forEach(function (a) { a.done = true; }); }
      else { timeline.accomp = buildAccomp(audioPiece); resetDone(timeline, cur); }
      if (state.playing) {
        // 반주만 다시 채우기 위해 멜로디 done 은 유지
      }
    }
  }
  function previewNote(inst, midi, dur) {
    ensure();
    if (ctx.state === 'suspended') ctx.resume();
    playSynth(inst || opts.instrument, ctx.currentTime + 0.01, midi, dur || 0.55, 0.85);
  }

  // ───────────── TTS 가이드 리딩 ─────────────
  let ttsVoice = null;
  function speak(text, lang, rate) {
    if (!('speechSynthesis' in window)) return false;
    try {
      const clean = String(text || '').replace(/^[-–—]+$/, '');
      if (!clean) return false;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = lang === 'ko' ? 'ko-KR' : lang === 'ja' ? 'ja-JP' : 'en-US';
      u.rate = Math.max(0.7, Math.min(1.5, rate || 1));
      u.volume = 1;
      const vs = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      for (let i = 0; i < vs.length; i++) {
        if (vs[i].lang && vs[i].lang.indexOf(u.lang.slice(0, 2)) === 0) { u.voice = vs[i]; break; }
      }
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }
  function stopSpeak() { try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { } }

  US.Audio = {
    ensure: ensure,
    setPiece: setPiece,
    rebuildForChange: rebuildForChange,
    play: play, pause: pause, stop: stop, toggle: toggle,
    setTempo: setTempo,
    setOption: setOption,
    previewNote: previewNote,
    speak: speak, stopSpeak: stopSpeak,
    currentBeat: currentBeat,
    totalBeats: totalBeats,
    isPlaying: function () { return state.playing && !state.paused; },
    isActive: function () { return state.playing; },
    getState: function () { return state; },
    getOptions: function () { return opts; },
    setCallbacks: function (cb) { onStateChange = cb.onStateChange || onStateChange; onEnd = cb.onEnd || onEnd; },
    _buildAccomp: buildAccomp
  };
})(window.US);
