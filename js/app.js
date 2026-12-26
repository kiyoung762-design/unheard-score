/* 세상에 없는 악보 — 앱 컨트롤러 (작곡 · 편집 · 가사 · 재생 연출 · 저장/공유 · 인쇄 · MIDI) */
(function () {
  'use strict';
  const US = window.US;
  const T = US.I18N.t;
  const $ = function (id) { return document.getElementById(id); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const LIB_KEY = 'unheard_score_library_v1';
  const LANG_KEY = 'unheard_score_lang';
  const BAR_QL = { '4/4': 4, '3/4': 3, '6/8': 3 };

  const AUTO_TITLES = {
    ko: ['이름 없는 선율', '바람이 머문 자리', '달빛 아래 왈츠', '잊힌 계절의 노래', '종이 위의 별', '새벽의 발자국', '빈 의자 옆에서', '노을이 접힌 곳', '작은 등불 하나', '겨울 정원의 왈츠'],
    en: ['Untitled Melody', 'Where the Wind Stopped', 'Waltz Under the Moon', 'Song of a Forgotten Season', 'Stars on Paper', 'Footsteps at Dawn', 'Beside the Empty Chair', 'Where the Sunset Folds', 'One Small Lantern', 'Waltz of the Winter Garden'],
    ja: ['名もなき旋律', '風のとどまる場所', '月下のワルツ', '忘れられた季節の歌', '紙の上の星', '夜明けの足音', '空いた椅子のそばで', '夕焼けのたたまれる場所', '小さな灯り', '冬の庭のワルツ']
  };

  const state = {
    lang: 'ko',
    tab: 'compose',
    piece: null,
    selectedId: null,
    currentId: null,
    prevCurrentId: null,
    palette: { d: 1, rest: false },
    inputMode: false,
    showLyrics: true,
    tts: false,
    undo: [],
    cursorT: 0,
    editingLyricId: null,
    layout: null,
    playingPaused: false,
    lastSys: -1,
    lastScrollAt: 0,
    drag: null,
    uid: 1,
    lyricLang: 'ko',
    lyricStyle: 'auto'
  };

  let form = { title: '새벽 5시의 골목', genre: 'ballad', mood: 'tender', mode: 'major', keyRoot: 0, meter: '4/4', bpm: 78, bars: 8 };

  // ───────────────────────────── DOM refs ─────────────────────────────
  const D = {};
  function q() {
    ['cover', 'coverStart', 'app', 'coverBtn', 'langBtn', 'tabs', 'panel-compose', 'panel-editor', 'panel-library', 'stage',
      'seedBadge', 'titleInput', 'genreChips', 'moodChips', 'modeSeg', 'keySelect', 'meterSeg', 'bpmDown', 'bpmUp', 'bpmInput',
      'barsSeg', 'autoBtn', 'againBtn', 'metaStrip', 'palette', 'inputModeBtn', 'undoBtn', 'trDown', 'trUp', 'trVal',
      'addBarBtn', 'delBarBtn', 'cursorInfo', 'inspector', 'inspEmpty', 'inspBody', 'inspName', 'inspMeta', 'inspLyric',
      'inspPitchUp', 'inspPitchDown', 'inspLeft', 'inspRight', 'inspToRest', 'inspDelete', 'libCount', 'libraryList',
      'instRow', 'playBtn', 'playIcon', 'playLbl', 'stopBtn', 'tempoSlider', 'tempoLive', 'optMetro', 'optAccomp', 'optLoop', 'optTts',
      'rewriteBtn', 'lyricLangSeg', 'lyricStyleSel', 'lyricsToggle', 'lyricNow', 'lyricNowTxt', 'sheet', 'sheetTitle', 'sheetSub',
      'sheetBpm', 'sheetKey', 'scoreWrap', 'scoreSvg', 'inlineLyric', 'sheetInst', 'sheetSeed', 'saveBtn', 'shareBtn', 'printBtn',
      'midiBtn', 'keyboard', 'kbHint', 'kbTip', 'printSheet', 'toast'].forEach(function (id) { D[id] = $(id); });
    D.panels = { compose: D['panel-compose'], editor: D['panel-editor'], library: D['panel-library'] };
    D.tabBtns = $$('.tab', D.tabs);
    D.coverStart = D.coverStart;
  }

  // ───────────────────────────── 작은 유틸 ─────────────────────────────
  let toastTimer = null;
  function toast(msg) {
    D.toast.textContent = msg;
    D.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { D.toast.classList.remove('is-show'); }, 2400);
  }
  function fmtTime(sec) {
    const s = Math.round(sec);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function randomSeed() { return Math.floor(Math.random() * 1000000); }
  function barQL() { return BAR_QL[state.piece ? state.piece.meter : form.meter]; }
  function assignIds(piece) {
    let max = 0;
    piece.melody.forEach(function (e) { e.id = state.uid++; e.ly = e.ly || ''; });
    return piece;
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  // ───────────────────────────── UI 빌드 ─────────────────────────────
  function buildGenreChips() {
    const C = US.Composer;
    D.genreChips.innerHTML = C.GENRE_ORDER.map(function (g) {
      const G = C.GENRES[g];
      return '<button type="button" class="chip' + (form.genre === g ? ' is-active' : '') + '" data-genre="' + g + '" role="radio" aria-checked="' + (form.genre === g) + '"><span class="ci">' + G.icon + '</span>' + T('genre.' + g) + '</button>';
    }).join('');
  }
  function buildMoodChips() {
    const C = US.Composer;
    D.moodChips.innerHTML = C.MOOD_ORDER.map(function (m) {
      return '<button type="button" class="chip' + (form.mood === m ? ' is-active' : '') + '" data-mood="' + m + '" role="radio" aria-checked="' + (form.mood === m) + '"><span class="ci">' + C.MOODS[m].icon + '</span>' + T('mood.' + m) + '</button>';
    }).join('');
  }
  function buildKeySelect() {
    D.keySelect.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (k) {
      return '<option value="' + k + '">' + T('keys.k' + k) + '</option>';
    }).join('');
    D.keySelect.value = String(form.keyRoot);
  }
  function buildLyricStyleSel() {
    const opts = ['auto', 'poetic', 'love', 'comfort', 'dream'];
    D.lyricStyleSel.innerHTML = opts.map(function (o) { return '<option value="' + o + '">' + T('ls.' + o) + '</option>'; }).join('');
    D.lyricStyleSel.value = state.lyricStyle;
  }
  function buildPalette() {
    const items = [
      { d: 4, g: '𝅝', k: 'editor.v4' }, { d: 3, g: '𝅗𝅥.', k: 'editor.v2', dot: true }, { d: 2, g: '𝅗𝅥', k: 'editor.v2' },
      { d: 1.5, g: '♩.', k: 'editor.v1', dot: true }, { d: 1, g: '♩', k: 'editor.v1' },
      { d: 0.75, g: '♪.', k: 'editor.v05', dot: true }, { d: 0.5, g: '♪', k: 'editor.v05' }, { d: 0.25, g: '𝅘𝅥𝅯', k: 'editor.v025' },
      { d: 1, g: '𝄽', k: 'editor.rest', rest: true }
    ];
    D.palette.innerHTML = items.map(function (it, i) {
      const on = !state.palette.rest ? (it.d === state.palette.d && !it.rest) : (it.rest === true && state.palette.rest === true);
      return '<button type="button" class="pal-btn' + (on ? ' is-active' : '') + '" data-pal="' + i + '"><span class="pg">' + it.g + '</span><span class="pl">' + T(it.k) + (it.dot ? '·점' : '') + '</span></button>';
    }).join('');
    D.palette._items = items;
  }
  function instLabel(id) {
    if (state.lang === 'en') return T('inst.' + id);
    return T('inst.' + id);
  }
  function buildInstRow() {
    const insts = US.Composer.INSTRUMENTS;
    const cur = state.piece ? state.piece.inst : 'piano';
    D.instRow.innerHTML = insts.map(function (it) {
      return '<button type="button" class="inst-chip' + (it.id === cur ? ' is-active' : '') + '" data-inst="' + it.id + '" role="radio" aria-checked="' + (it.id === cur) + '"><span aria-hidden="true">' + it.icon + '</span>' + T('inst.' + it.id) + '</button>';
    }).join('');
  }
  function buildKeyboard() {
    const whites = [], blacks = [];
    for (let m = 60; m <= 83; m++) {
      if (US.Theory.isBlack(m % 12)) blacks.push(m); else whites.push(m);
    }
    const wW = 100 / whites.length;
    const bW = wW * 0.62;
    let html = '<div class="kb-whites" id="kbWhites">';
    whites.forEach(function (m) {
      const nm = US.Theory.midiName(m).replace('♯', '');
      html += '<button type="button" class="kb-key kb-white" data-midi="' + m + '" tabindex="-1"><span>' + nm + '</span></button>';
    });
    html += '</div><div class="kb-blacks">';
    blacks.forEach(function (m) {
      const before = whites.filter(function (w) { return w < m; }).length;
      const left = before * wW - bW / 2;
      html += '<button type="button" class="kb-key kb-black" data-midi="' + m + '" tabindex="-1" style="left:' + left.toFixed(3) + '%;width:' + bW.toFixed(3) + '%" aria-label="' + US.Theory.midiName(m) + '"></button>';
    });
    html += '</div>';
    D.keyboard.innerHTML = html;
  }

  // ───────────────────────────── form ↔ piece ─────────────────────────────
  function applyFormToControls() {
    D.titleInput.value = form.title;
    D.bpmInput.value = form.bpm;
    D.keySelect.value = String(form.keyRoot);
    $$('button', D.modeSeg).forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-mode') === form.mode); });
    $$('button', D.meterSeg).forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-meter') === form.meter); });
    $$('button', D.barsSeg).forEach(function (b) { b.classList.toggle('is-active', +b.getAttribute('data-bars') === form.bars); });
    buildGenreChips(); buildMoodChips();
  }
  function applyPieceToForm() {
    const p = state.piece; if (!p) return;
    form.title = p.title === '무제' ? '' : p.title;
    form.genre = p.genre; form.mood = p.mood; form.mode = p.mode; form.keyRoot = p.keyRoot;
    form.meter = p.meter; form.bpm = p.bpm; form.bars = p.bars;
    applyFormToControls();
  }
  function readForm() {
    form.title = D.titleInput.value.trim();
    form.bpm = clamp(Math.round(Number(D.bpmInput.value) || 80), 40, 208);
    form.keyRoot = Number(D.keySelect.value) || 0;
    return form;
  }

  // ───────────────────────────── 자동 작곡 ─────────────────────────────
  function makePiece(seed, lyricSeed) {
    const p = US.Composer.compose({
      title: form.title, genre: form.genre, mood: form.mood, mode: form.mode, keyRoot: form.keyRoot,
      meter: form.meter, bpm: form.bpm, bars: form.bars, seed: seed,
      lyricLang: state.lyricLang, lyricStyle: state.lyricStyle, lyricSeed: lyricSeed
    });
    if (!form.title) {
      const rng = US.Composer.mulberry32(seed * 7 + 13);
      const list = AUTO_TITLES[state.lang] || AUTO_TITLES.ko;
      p.title = list[Math.floor(rng() * list.length) % list.length];
    }
    return p;
  }
  function autoCompose(opts) {
    opts = opts || {};
    readForm();
    const seed = opts.seed != null ? opts.seed : randomSeed();
    const piece = makePiece(seed, opts.lyricSeed != null ? opts.lyricSeed : randomSeed());
    assignIds(piece);
    state.piece = piece;
    state.selectedId = null; state.currentId = null; state.prevCurrentId = null;
    state.undo = []; state.cursorT = 0; state.lastSys = -1;
    state.showLyrics = true; state.undoLyric = null;
    form.title = piece.title;
    D.titleInput.value = piece.title;
    US.Audio.setPiece(piece);
    resetPlayVisuals();
    renderAll();
    syncUrl();
    if (!opts.silent) toast(T('toast.autosaved') + ' ' + piece.seedStr + ' — «' + piece.title + '»');
    if (window.innerWidth < 760) {
      // 모바일에서는 결과(악보)가 보이도록 살짝 내려준다
      setTimeout(function () {
        const top = D.stage.getBoundingClientRect().top + window.scrollY - 118;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }, 250);
    }
  }
  function againCompose() {
    readForm();
    const seed = randomSeed();
    const piece = makePiece(seed, randomSeed());
    assignIds(piece);
    state.piece = piece;
    state.selectedId = null; state.currentId = null; state.prevCurrentId = null;
    state.undo = []; state.cursorT = 0; state.lastSys = -1;
    form.title = piece.title; D.titleInput.value = piece.title;
    US.Audio.setPiece(piece);
    resetPlayVisuals();
    renderAll(); syncUrl();
    toast('🎲 ' + piece.seedStr + ' — «' + piece.title + '»');
  }

  // ───────────────────────────── 렌더 ─────────────────────────────
  function renderAll() {
    if (!state.piece) return;
    renderMeta();
    renderTransport();
    renderLyricControls();
    renderSheetHeader();
    renderScore();
    renderInspector();
    renderLibrary();
    renderCursorInfo();
  }

  function renderMeta() {
    const p = state.piece;
    D.seedBadge.textContent = p.seedStr;
    const G = US.Composer.GENRES[p.genre];
    const barQLv = BAR_QL[p.meter];
    const secs = p.bars * barQLv * 60 / p.bpm;
    const keyLbl = US.Theory.keyLabel(p.keyRoot, p.mode).full(state.lang);
    D.metaStrip.innerHTML =
      '<span class="meta-pill"><b>' + p.seedStr + '</b></span>' +
      '<span class="meta-pill">' + (state.lang === 'ja' ? '長さ' : state.lang === 'en' ? 'Length' : '길이') + ' <b>' + p.bars + '</b>' + T('form.barsUnit') + ' · ' + T('info.time') + ' <b>' + fmtTime(secs) + '</b></span>' +
      '<span class="meta-pill">' + keyLbl + ' · ' + p.meter + ' · ♩=' + p.bpm + ' · ' + G.icon + ' ' + T('genre.' + p.genre) + '</span>' +
      (state.showLyrics ? '' : '<span class="meta-pill">' + T('lyric.off.note') + '</span>');
  }

  function renderTransport() {
    const p = state.piece;
    buildInstRow();
    D.tempoSlider.value = p.bpm;
    D.tempoLive.textContent = p.bpm;
    D.sheetBpm.textContent = p.bpm;
    D.optMetro.classList.toggle('is-on', !!US.Audio.getOptions().metronome);
    D.optAccomp.classList.toggle('is-on', !!US.Audio.getOptions().accomp);
    D.optLoop.classList.toggle('is-on', !!US.Audio.getOptions().loop);
    D.optTts.classList.toggle('is-on', !!state.tts);
    D.optMetro.setAttribute('aria-pressed', US.Audio.getOptions().metronome);
    D.optAccomp.setAttribute('aria-pressed', US.Audio.getOptions().accomp);
    D.optLoop.setAttribute('aria-pressed', US.Audio.getOptions().loop);
    D.optTts.setAttribute('aria-pressed', state.tts);
    D.optTts.style.opacity = state.showLyrics ? '' : '.45';
    updatePlayBtn();
  }

  function renderLyricControls() {
    const p = state.piece;
    $$('button', D.lyricLangSeg).forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-ll') === p.lyricLang); });
    D.lyricStyleSel.value = p.lyricStyle || 'auto';
    D.lyricsToggle.classList.toggle('is-on', state.showLyrics);
    D.lyricsToggle.setAttribute('aria-pressed', state.showLyrics);
    D.sheetInst.textContent = T('inst.' + p.inst);
    D.sheetSeed.textContent = p.seedStr;
    if (!US.Audio.isActive()) updateLyricNow(null);
  }

  function renderSheetHeader() {
    const p = state.piece;
    D.sheetTitle.textContent = p.title;
    const G = US.Composer.GENRES[p.genre];
    const tr = p.transpose || 0;
    const keyTxt = US.Theory.keyLabel(((p.keyRoot + tr) % 12 + 12) % 12, p.mode).full(state.lang);
    D.sheetKey.textContent = keyTxt + ' · ' + p.meter;
    const styleResolved = US.Lyrics.resolveStyle(p);
    D.sheetSub.textContent = T('genre.' + p.genre) + ' · ' + T('mood.' + p.mood) + ' · ' + T('inst.' + p.inst) + ' · ' + T('ls.' + styleResolved);
    D.sheetBpm.textContent = p.bpm;
    D.sheetSeed.textContent = p.seedStr;
    D.sheetInst.textContent = T('inst.' + p.inst);
  }

  function renderScore() {
    const p = state.piece; if (!p) return;
    const wrapW = Math.max(300, Math.floor(D.scoreWrap.clientWidth || (window.innerWidth < 760 ? 350 : 790)));
    state.layout = US.Render.render(D.scoreSvg, p, {
      width: wrapW, print: false, showLyrics: state.showLyrics,
      selectedId: state.selectedId, currentNoteId: state.currentId, idPrefix: 's'
    });
    const svg = state.layout.svg;
    if (svg) svg.classList.toggle('is-editing', state.tab === 'editor');
    if (US.Audio.isActive() && state.currentId != null) {
      US.Render.highlight(D.scoreSvg, state.layout, state.currentId, null);
    }
  }

  function renderInspector() {
    const p = state.piece;
    const ev = p && state.selectedId != null ? p.melody.find(function (e) { return e.id === state.selectedId; }) : null;
    if (!ev || state.tab !== 'editor') {
      D.inspEmpty.hidden = false; D.inspBody.hidden = true;
      return;
    }
    D.inspEmpty.hidden = true; D.inspBody.hidden = false;
    const sp = US.Theory.keySpelling(((p.keyRoot + (p.transpose || 0)) % 12 + 12) % 12, p.mode);
    const tr = p.transpose || 0;
    if (ev.m == null) {
      D.inspName.textContent = '𝄽';
      D.inspMeta.textContent = T('editor.leading');
    } else {
      D.inspName.textContent = US.Theory.midiName(ev.m + tr, sp);
      const barQLv = BAR_QL[p.meter];
      const bar = Math.floor(ev.t / barQLv) + 1;
      const beat = (ev.t % barQLv) + 1;
      D.inspMeta.textContent = bar + (state.lang === 'ja' ? '小節 ' : ' bar · ') + 'beats ' + (Math.round(beat * 100) / 100) + ' · ♩' + ev.d;
    }
    if (document.activeElement !== D.inspLyric) D.inspLyric.value = (ev.ly && ev.ly !== '–') ? ev.ly : '';
    D.inspToRest.hidden = ev.m == null;
  }

  function renderCursorInfo() {
    const p = state.piece; if (!p) return;
    const barQLv = BAR_QL[p.meter];
    const t = clamp(state.cursorT, 0, p.bars * barQLv - 0.25);
    const bar = Math.floor(t / barQLv) + 1;
    const beat = Math.round((t - (bar - 1) * barQLv) * 100) / 100 + 1;
    D.cursorInfo.innerHTML = T('editor.cursorAt') + ': <b>' + bar + '</b>' + (state.lang === 'ja' ? '小節' : state.lang === 'en' ? ' bar' : '마디') + ' · <b>' + beat + '</b>' + (state.lang === 'ja' ? '拍' : state.lang === 'en' ? ' beat' : '박');
    D.kbTip.textContent = state.tab === 'editor' && state.inputMode
      ? (state.lang === 'ko' ? '건반을 누르면 입력 위치에 음표가 찍혀요' : state.lang === 'ja' ? '鍵盤を押すと入力位置に音符が置かれます' : 'Press a key to place a note at the input position')
      : (state.lang === 'ko' ? '건반을 누르면 소리가 나요' : state.lang === 'ja' ? '鍵盤を押すと音が鳴ります' : 'Press a key to hear it');
    D.inputModeBtn.classList.toggle('is-on', state.inputMode);
    D.inputModeBtn.setAttribute('aria-pressed', state.inputMode);
  }

  // ───────────────────────────── 탭 ─────────────────────────────
  function setTab(tab) {
    state.tab = tab;
    D.tabBtns.forEach(function (b) {
      const on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on);
    });
    Object.keys(D.panels).forEach(function (k) { D.panels[k].hidden = (k !== tab); });
    D.stage.hidden = (tab === 'library');
    if (tab === 'library') renderLibrary();
    if (tab !== 'library') {
      requestAnimationFrame(function () { renderScore(); renderInspector(); renderCursorInfo(); });
    }
  }

  // ───────────────────────────── 재생 연출 ─────────────────────────────
  function updatePlayBtn() {
    const active = US.Audio.isActive();
    const playing = US.Audio.isPlaying();
    if (active && playing) {
      D.playBtn.classList.add('is-playing');
      D.playIcon.textContent = '❚❚'; D.playLbl.textContent = T('btn.pause');
    } else {
      D.playBtn.classList.remove('is-playing');
      D.playIcon.textContent = '▶'; D.playLbl.textContent = T('btn.play');
    }
  }
  function resetPlayVisuals() {
    const prev = state.currentId;
    state.prevCurrentId = null; state.currentId = null;
    US.Render.highlight(D.scoreSvg, state.layout, null, prev);
    US.Render.setCursor(D.scoreSvg, null, false);
    kbLight(null, null);
    updatePlayBtn();
    D.lyricNow.classList.remove('is-singing');
  }
  function onAudioState(kind) {
    if (kind === 'playing') { updatePlayBtn(); D.lyricNow.classList.add('is-singing'); }
    else if (kind === 'paused') { updatePlayBtn(); D.lyricNow.classList.remove('is-singing'); }
    else {
      resetPlayVisuals();
      D.lyricNow.classList.remove('is-singing');
      updateLyricNow(null);
    }
  }

  let rafId = null;
  function tickPlayback() {
    if (!US.Audio.isActive()) { rafId = null; return; }
    const p = state.piece, L = state.layout;
    if (!p || !L) { rafId = requestAnimationFrame(tickPlayback); return; }
    const beat = clamp(US.Audio.currentBeat(), 0, p.bars * BAR_QL[p.meter]);
    const barQLv = BAR_QL[p.meter];
    let b = Math.floor(beat / barQLv); if (b >= p.bars) b = p.bars - 1;
    const br = L.barRects[b];
    if (!br) { rafId = requestAnimationFrame(tickPlayback); return; }
    let idx = -1;
    for (let i = 0; i < br.slots.length; i++) {
      const sl = br.slots[i];
      if (beat >= sl.t - 1e-6 && beat < sl.t + sl.d - 1e-6) { idx = i; break; }
    }
    let x = br.x + br.w, curId = null, curSlot = null;
    if (idx >= 0) {
      curSlot = br.slots[idx];
      const next = br.slots[idx + 1];
      const nx = next ? next.cx : br.x + br.w;
      const prog = clamp((beat - curSlot.t) / curSlot.d, 0, 1);
      x = curSlot.cx + (nx - curSlot.cx) * prog;
      if (!curSlot.rest && curSlot.id != null) curId = curSlot.id;
    }
    US.Render.setCursor(D.scoreSvg, x, true);
    if (curId !== state.currentId) {
      const prev = state.currentId;
      state.currentId = curId;
      US.Render.highlight(D.scoreSvg, L, curId, prev);
      onCurrentNote(curId, b);
    }
    // 시스템 자동 스크롤
    const sysEl = L.svg ? L.svg.querySelector('.sys[data-sys="' + br.sysIdx + '"]') : null;
    if (sysEl && br.sysIdx !== state.lastSys) {
      state.lastSys = br.sysIdx;
      const now = performance.now();
      if (now - state.lastScrollAt > 450) {
        const r = sysEl.getBoundingClientRect();
        if (r.top < 132 || r.bottom > window.innerHeight - 80) {
          state.lastScrollAt = now;
          window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 168), behavior: 'smooth' });
        }
      }
    }
    rafId = requestAnimationFrame(tickPlayback);
  }

  function onCurrentNote(curId, barIdx) {
    const p = state.piece;
    // 피아노 건반 점등
    let melMidi = null;
    if (curId != null) {
      const ev = p.melody.find(function (e) { return e.id === curId; });
      if (ev && ev.m != null) melMidi = ev.m + (p.transpose || 0);
    }
    const c = p.chords && p.chords[barIdx];
    let chordPcs = null;
    if (c) chordPcs = US.Theory.chordPcs((c.rootPc + (p.transpose || 0)) % 12, c.q);
    kbLight(melMidi, chordPcs);
    updateLyricNow(curId, barIdx);
    // TTS 가이드 리딩
    if (state.tts && curId != null) {
      const ev = p.melody.find(function (e) { return e.id === curId; });
      if (ev && ev.ly && ev.ly !== '–') {
        const rate = clamp(0.9 + (p.bpm - 80) / 160, 0.75, 1.45);
        US.Audio.speak(ev.ly, p.lyricLang, rate);
      }
    }
  }

  function kbLight(midi, chordPcs) {
    const keys = $$('.kb-key', D.keyboard);
    keys.forEach(function (k) {
      k.classList.remove('is-lit', 'is-chord');
      const m = +k.getAttribute('data-midi');
      if (midi != null) {
        let mm = midi;
        while (mm < 60) mm += 12;
        while (mm > 83) mm -= 12;
        if (mm === m) k.classList.add('is-lit');
      } else if (chordPcs && chordPcs.indexOf(m % 12) >= 0) {
        k.classList.add('is-chord');
      }
    });
  }

  function updateLyricNow(curId, barIdx) {
    const p = state.piece; if (!p) return;
    const barQLv = BAR_QL[p.meter];
    let target = curId;
    if (target == null) target = state.selectedId;
    if (target == null) {
      // 첫 번째 음절이 있는 음표
      const first = p.melody.find(function (e) { return e.m != null && e.ly && e.ly !== '–'; });
      if (!first) { D.lyricNowTxt.textContent = state.showLyrics ? T('noLyrics') : T('lyric.off.note'); return; }
      target = first.id;
    }
    const ev = p.melody.find(function (e) { return e.id === target; });
    if (!ev) return;
    const phraseQL = barQLv * 2;
    const ph = Math.floor(ev.t / phraseQL);
    const t0 = ph * phraseQL, t1 = t0 + phraseQL;
    const notes = p.melody.filter(function (e) { return e.m != null && e.t >= t0 - 1e-6 && e.t < t1 - 1e-6 && e.ly; }).sort(function (a, b) { return a.t - b.t; });
    if (!notes.length) { D.lyricNowTxt.textContent = '—'; return; }
    const sep = p.lyricLang === 'ko' || p.lyricLang === 'ja' ? ' ' : '';
    let out = '';
    notes.forEach(function (n) {
      const txt = String(n.ly).replace(/^\s+/, '');
      if (n.id === target) out += '〔' + txt + '〕';
      else out += txt + (p.lyricLang === 'ko' || p.lyricLang === 'ja' ? ' ' : '');
      if (sep && n.id !== target) out += '';
    });
    D.lyricNowTxt.textContent = out.replace(/\s+/g, ' ').trim();
  }

  // ───────────────────────────── 편집(음표·가사) ─────────────────────────────
  function pushUndo() {
    if (!state.piece) return;
    state.undo.push(clone({ melody: state.piece.melody, chords: state.piece.chords, bars: state.piece.bars, transpose: state.piece.transpose, keyRoot: state.piece.keyRoot }));
    if (state.undo.length > 60) state.undo.shift();
  }
  function undo() {
    if (!state.undo.length) return;
    const s = state.undo.pop();
    state.piece.melody = s.melody; state.piece.chords = s.chords; state.piece.bars = s.bars;
    state.piece.transpose = s.transpose; state.piece.keyRoot = s.keyRoot;
    state.selectedId = null;
    afterEdit();
    toast(T('toast.undo'));
  }
  function afterEdit() {
    const p = state.piece;
    p.melody.sort(function (a, b) { return a.t - b.t; });
    form.bars = p.bars;
    applyFormToControls();
    US.Audio.rebuildForChange();
    renderMeta(); renderSheetHeader(); renderScore(); renderInspector(); renderCursorInfo();
    syncUrl();
  }
  function overlapsRemove(t, d) {
    const p = state.piece;
    const out = [];
    for (let i = 0; i < p.melody.length; i++) {
      const e = p.melody[i];
      if (e.t >= t - 1e-6 && e.t < t + d - 1e-6) continue; // 덮어씀
      if (e.t < t - 1e-6 && e.t + e.d > t + 1e-6) {
        const nd = t - e.t;
        if (nd > 0.05) { e.d = nd; out.push(e); }
        continue;
      }
      out.push(e);
    }
    p.melody = out;
  }
  function insertNote(t, m, d) {
    const p = state.piece; if (!p) return null;
    const barQLv = BAR_QL[p.meter];
    const total = p.bars * barQLv;
    if (d >= barQLv) d = barQLv;
    const barIdx = Math.floor(t / barQLv + 1e-6);
    if (barIdx >= p.bars) return null;
    const barEnd = (barIdx + 1) * barQLv;
    const barStart = barIdx * barQLv;
    t = Math.max(barStart, Math.round(t * 4) / 4);
    if (t + 0.25 > barEnd + 1e-6) { t = barStart; }
    if (t + d > barEnd + 1e-6) d = barEnd - t;
    if (d < 0.25 - 1e-6) return null;
    pushUndo();
    overlapsRemove(t, d);
    const ev = { id: state.uid++, t: t, d: d, m: m == null ? null : clamp(Math.round(m), 24, 108), ly: '' };
    p.melody.push(ev);
    state.selectedId = m == null ? null : ev.id;
    state.cursorT = t + d;
    if (state.cursorT >= barEnd - 1e-6) state.cursorT = barEnd;
    afterEdit();
    return ev;
  }
  function deleteSelected() {
    const p = state.piece; if (!p || state.selectedId == null) return;
    pushUndo();
    p.melody = p.melody.filter(function (e) { return e.id !== state.selectedId; });
    state.selectedId = null;
    afterEdit();
  }
  function nudgeSelected(kind) {
    const p = state.piece; if (!p || state.selectedId == null) return;
    const ev = p.melody.find(function (e) { return e.id === state.selectedId; });
    if (!ev) return;
    const barQLv = BAR_QL[p.meter];
    pushUndo();
    if (kind === 'up' && ev.m != null) ev.m = clamp(ev.m + 1, 24, 108);
    else if (kind === 'down' && ev.m != null) ev.m = clamp(ev.m - 1, 24, 108);
    else if (kind === 'left') {
      const barStart = Math.floor((ev.t - 1e-6) / barQLv) * barQLv;
      const nt = Math.max(barStart, Math.round((ev.t - 0.25) * 4) / 4);
      if (nt !== ev.t) { overlapsRemove(nt, ev.d); ev.t = nt; }
    } else if (kind === 'right') {
      const barEnd = (Math.floor(ev.t / barQLv + 1e-6) + 1) * barQLv;
      const nt = Math.min(barEnd - ev.d, Math.round((ev.t + 0.25) * 4) / 4);
      if (nt !== ev.t) { overlapsRemove(nt, ev.d); ev.t = nt; }
    } else if (kind === 'rest') {
      ev.m = null; ev.ly = ''; state.selectedId = null;
    }
    state.cursorT = ev.t + ev.d;
    afterEdit();
  }
  function transposeBy(delta) {
    const p = state.piece; if (!p) return;
    const nt = clamp((p.transpose || 0) + delta, -12, 12);
    if (nt === (p.transpose || 0)) return;
    pushUndo();
    p.transpose = nt;
    afterEdit();
  }
  function addBar() {
    const p = state.piece; if (!p) return;
    if (p.bars >= 64) return;
    pushUndo();
    const barQLv = BAR_QL[p.meter];
    const lastC = p.chords[p.chords.length - 1] || { deg: 1, q: 'maj', rootPc: p.keyRoot };
    p.bars += 1;
    p.chords.push({ bar: p.bars - 1, t: (p.bars - 1) * barQLv, d: barQLv, deg: lastC.deg, q: lastC.q, rootPc: lastC.rootPc, progId: lastC.progId });
    afterEdit();
  }
  function delBar() {
    const p = state.piece; if (!p || p.bars <= 1) return;
    pushUndo();
    const barQLv = BAR_QL[p.meter];
    p.bars -= 1;
    p.chords = p.chords.slice(0, p.bars);
    p.melody = p.melody.filter(function (e) { return e.t < p.bars * barQLv - 1e-6; });
    state.selectedId = null;
    state.cursorT = Math.min(state.cursorT, p.bars * barQLv - 0.25);
    afterEdit();
  }

  function selectNote(id) {
    state.selectedId = id;
    const p = state.piece;
    const ev = p.melody.find(function (e) { return e.id === id; });
    if (ev) state.cursorT = ev.t + ev.d;
    renderScore();
    renderInspector();
    renderCursorInfo();
    if (!US.Audio.isActive()) updateLyricNow(null);
  }

  // 인라인 가사 입력칸
  function openInlineLyric(id) {
    const p = state.piece; const ev = p.melody.find(function (e) { return e.id === id; });
    if (!ev || ev.m == null) return;
    selectNote(id);
    const pos = state.layout && state.layout.notePos[id];
    if (!pos) return;
    const svgEl = state.layout.svg;
    const wrapRect = D.scoreWrap.getBoundingClientRect();
    const svgRect = svgEl.getBoundingClientRect();
    const scale = svgRect.width / state.layout.width;
    const input = D.inlineLyric;
    const w = Math.max(64, Math.min(150, pos.slotW * scale));
    input.style.width = w + 'px';
    input.style.left = (svgRect.left - wrapRect.left + pos.x * scale) + 'px';
    input.style.top = (svgRect.top - wrapRect.top + (pos.lyricY - 9) * scale) + 'px';
    input.value = (ev.ly && ev.ly !== '–') ? ev.ly : '';
    input.hidden = false;
    state.editingLyricId = id;
    state.inlineUndoPushed = false;
    setTimeout(function () { input.focus(); input.select(); }, 20);
  }
  function commitInlineLyric(apply) {
    if (state.editingLyricId == null) return;
    const id = state.editingLyricId;
    const ev = state.piece.melody.find(function (e) { return e.id === id; });
    D.inlineLyric.hidden = true;
    state.editingLyricId = null;
    if (!ev || !apply) return;
    const val = D.inlineLyric.value.trim().slice(0, 16);
    if (val !== (ev.ly || '')) {
      pushUndo();
      ev.ly = val;
      US.Audio.rebuildForChange();
      renderScore(); renderInspector(); updateLyricNow(null); syncUrl();
    }
  }

  // ───────────────────────────── 건반 & 스태프 입력 ─────────────────────────────
  function keyboardPress(midi) {
    const p = state.piece; if (!p) return;
    US.Audio.ensure();
    US.Audio.previewNote(p.inst, midi, state.tab === 'editor' && state.inputMode ? clamp(state.palette.d * 60 / p.bpm, 0.18, 2.4) : 0.6);
    const key = D.keyboard.querySelector('[data-midi="' + midi + '"]');
    if (key) { key.classList.add('is-lit'); setTimeout(function () { key.classList.remove('is-lit'); }, 160); }
    if (state.tab === 'editor' && state.inputMode) {
      const barQLv = BAR_QL[p.meter];
      let t = state.cursorT;
      if (t >= p.bars * barQLv - 1e-6) t = 0;
      const d = state.palette.rest ? 1 : state.palette.d;
      const ev = insertNote(t, state.palette.rest ? null : midi - (p.transpose || 0), d);
      if (ev) {
        state.cursorT = Math.round((ev.t + ev.d) * 40) / 40;
        const newBar = Math.floor((ev.t + ev.d) / barQLv + 1e-6);
        if (newBar < p.bars && Math.abs((ev.t + ev.d) - newBar * barQLv) < 1e-6) state.cursorT = newBar * barQLv;
        renderCursorInfo();
      }
    }
  }

  function handleBarClick(bar, e) {
    const p = state.piece, L = state.layout; if (!L) return;
    const svgEl = L.svg;
    const r = svgEl.getBoundingClientRect();
    const scale = L.width / r.width;
    const x = (e.clientX - r.left) * scale, y = (e.clientY - r.top) * scale;
    const br = L.barRects[bar]; if (!br) return;
    // 슬롯 찾기
    let sl = null;
    for (let i = 0; i < br.slots.length; i++) {
      const s = br.slots[i];
      if (x >= s.cx - s.w / 2 && x < s.cx + s.w / 2) { sl = s; break; }
    }
    if (!sl) sl = br.slots[br.slots.length - 1];
    if (!sl) return;
    const barQLv = BAR_QL[p.meter];
    let beat = sl.t;
    if (sl.implicit) {
      const frac = clamp((x - (sl.cx - sl.w / 2)) / sl.w, 0, 0.999);
      const steps = Math.max(1, Math.round(sl.d / 0.25));
      beat = sl.t + Math.floor(frac * steps) * 0.25;
    }
    // 음높이: y → 온음계 단계
    const sp = US.Render.spell(p);
    const y0 = br.y0;
    const staffBottom = y0 + US.Render.STAFF_H;
    const step = Math.round((staffBottom - y) / 4);
    const letterIdx = ((step + 2) % 7 + 7) % 7;
    const octave = Math.floor((step + 2) / 7) + 4;
    const letter = ['C', 'D', 'E', 'F', 'G', 'A', 'B'][letterIdx];
    let pc = null;
    for (let i = 0; i < sp.spelling.length; i++) if (sp.spelling[i].letter === letter) pc = sp.spelling[i].pc;
    if (pc == null) pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter];
    let midi = 12 * (octave + 1) + pc;
    midi = clamp(midi, 36, 96);
    const d = state.palette.rest ? 1 : state.palette.d;
    const ev = insertNote(beat, state.palette.rest ? null : midi - (p.transpose || 0), d);
    if (ev) {
      state.cursorT = ev.t + ev.d;
      renderCursorInfo();
      US.Audio.ensure();
      if (ev.m != null) US.Audio.previewNote(p.inst, ev.m + (p.transpose || 0), 0.45);
    }
  }

  // 드래그로 음표 이동
  function onSvgPointerDown(e) {
    if (state.tab !== 'editor') return;
    const noteEl = e.target.closest ? e.target.closest('[data-nid]') : null;
    if (!noteEl) return;
    const id = +noteEl.getAttribute('data-nid');
    state.drag = { id: id, x0: e.clientX, y0: e.clientY, moved: false, el: noteEl, lastX: 0, lastY: 0 };
  }
  function onSvgPointerMove(e) {
    const dr = state.drag; if (!dr) return;
    const dx = e.clientX - dr.x0, dy = e.clientY - dr.y0;
    if (!dr.moved && Math.hypot(dx, dy) < 6) return;
    dr.moved = true;
    const svgEl = state.layout.svg;
    const scale = state.layout.width / svgEl.getBoundingClientRect().width;
    dr.lastX = dx * scale; dr.lastY = dy * scale;
    dr.el.setAttribute('transform', 'translate(' + dr.lastX.toFixed(1) + ' ' + dr.lastY.toFixed(1) + ')');
    if (e.cancelable) e.preventDefault();
  }
  function onSvgPointerUp(e) {
    const dr = state.drag; if (!dr) return;
    state.drag = null;
    if (!dr.moved) return;
    dr.el.removeAttribute('transform');
    const p = state.piece, L = state.layout;
    if (!p || !L) return;
    const ev = p.melody.find(function (x) { return x.id === dr.id; });
    if (!ev) return;
    const pos = L.notePos[dr.id];
    const svgEl = L.svg;
    const r = svgEl.getBoundingClientRect();
    const scale = L.width / r.width;
    const nx = pos.x + dr.lastX, ny = pos.y + dr.lastY;
    const barQLv = BAR_QL[p.meter];
    let br = null;
    const sys = L.systems[pos.sysIdx];
    if (sys) {
      for (let k = 0; k < sys.bars.length; k++) {
        const bb = sys.bars[k];
        if (nx >= bb.x && nx < bb.x + bb.w) { br = L.barRects[bb.bar]; break; }
      }
    }
    if (!br) br = L.barRects[pos.bar];
    if (!br) return;
    let bestT = ev.t, bestDist = 1e9;
    br.slots.forEach(function (sl) {
      for (let bt = sl.t; bt < sl.t + sl.d - 1e-6; bt += 0.25) {
        const cx = sl.cx - sl.w / 2 + ((bt - sl.t) / sl.d) * sl.w;
        const dd = Math.abs(cx - nx);
        if (dd < bestDist) { bestDist = dd; bestT = bt; }
      }
    });
    // 음높이
    const sp = US.Render.spell(p);
    const staffBottom = br.y0 + US.Render.STAFF_H;
    const step = clamp(Math.round((staffBottom - ny) / 4), -12, 18);
    const letterIdx = ((step + 2) % 7 + 7) % 7;
    const octave = Math.floor((step + 2) / 7) + 4;
    const letter = ['C', 'D', 'E', 'F', 'G', 'A', 'B'][letterIdx];
    let pc = null;
    for (let i = 0; i < sp.spelling.length; i++) if (sp.spelling[i].letter === letter) pc = sp.spelling[i].pc;
    if (pc == null) pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter];
    let midi = clamp(12 * (octave + 1) + pc, 36, 96) - (p.transpose || 0);
    if (Math.abs(bestT - ev.t) < 1e-6 && midi === ev.m) return;
    pushUndo();
    overlapsRemove(bestT, ev.d);
    ev.t = bestT; ev.m = midi;
    state.selectedId = ev.id;
    state.cursorT = ev.t + ev.d;
    afterEdit();
  }
  let clickGuard = false;

  // ───────────────────────────── 가사 ─────────────────────────────
  function rewriteLyrics() {
    const p = state.piece; if (!p) return;
    pushUndo();
    US.Composer.rewriteLyrics(p);
    state.showLyrics = true;
    US.Audio.rebuildForChange();
    renderMeta(); renderLyricControls(); renderScore(); renderInspector();
    if (!US.Audio.isActive()) updateLyricNow(null);
    toast('🎤 ' + T('toast.rewrote'));
    syncUrl();
  }
  function setLyricLang(ll) {
    const p = state.piece; if (!p) return;
    p.lyricLang = ll; state.lyricLang = ll;
    US.Lyrics.assign(p);
    renderLyricControls(); renderScore(); updateLyricNow(null); syncUrl();
  }
  function setLyricStyle(style) {
    const p = state.piece; if (!p) return;
    p.lyricStyle = style; state.lyricStyle = style;
    US.Lyrics.assign(p);
    renderSheetHeader(); renderScore(); updateLyricNow(null); syncUrl();
  }
  function toggleLyrics() {
    state.showLyrics = !state.showLyrics;
    if (state.showLyrics) US.Audio.stopSpeak();
    renderMeta(); renderTransport(); renderLyricControls(); renderScore();
    if (!US.Audio.isActive()) updateLyricNow(null);
    toast(state.showLyrics ? T('toast.lyricsShown') : T('toast.lyricsHidden'));
  }

  // ───────────────────────────── 내 악보함 ─────────────────────────────
  function loadLib() {
    try { return JSON.parse(localStorage.getItem(LIB_KEY)) || []; } catch (e) { return []; }
  }
  function saveLib(list) {
    try { localStorage.setItem(LIB_KEY, JSON.stringify(list)); } catch (e) { /* 저장 공간 부족 등 */ }
  }
  function snapshotPiece() {
    const p = state.piece;
    return {
      libId: Date.now() + '-' + Math.floor(Math.random() * 1000),
      title: p.title, genre: p.genre, mood: p.mood, mode: p.mode, keyRoot: p.keyRoot, meter: p.meter,
      bpm: p.bpm, bars: p.bars, seed: p.seed, seedStr: p.seedStr, inst: p.inst, accomp: p.accomp, swing: p.swing,
      lyricLang: p.lyricLang, lyricStyle: p.lyricStyle, lyricSeed: p.lyricSeed, lyricStyleResolved: p.lyricStyleResolved,
      transpose: p.transpose || 0, melody: clone(p.melody), chords: clone(p.chords),
      savedAt: new Date().toISOString()
    };
  }
  function saveCurrent() {
    const p = state.piece; if (!p) return;
    const list = loadLib();
    // 같은 곡(같은 시드·가사시드·제목)은 덮어쓰기
    const idx = list.findIndex(function (it) { return it.seed === p.seed && it.lyricSeed === p.lyricSeed && it.title === p.title; });
    const snap = snapshotPiece();
    if (idx >= 0) { snap.libId = list[idx].libId; list.splice(idx, 1); }
    list.unshift(snap);
    while (list.length > 30) list.pop();
    saveLib(list);
    renderLibrary();
    toast('💾 ' + T('toast.saved') + ' (#' + p.seedStr + ')');
  }
  function openSaved(item) {
    const p = clone(item);
    if (!p.melody.some(function (e) { return e.id != null; })) assignIds(p);
    p.seedStr = p.seedStr || US.Composer.seedStr(p.seed);
    let maxId = 0; p.melody.forEach(function (e) { if (e.id > maxId) maxId = e.id; });
    state.uid = Math.max(state.uid, maxId + 1);
    state.piece = p;
    state.selectedId = null; state.currentId = null; state.prevCurrentId = null;
    state.undo = []; state.cursorT = 0; state.lastSys = -1;
    state.lyricLang = p.lyricLang || 'ko'; state.lyricStyle = p.lyricStyle || 'auto';
    US.Audio.setPiece(p);
    resetPlayVisuals();
    applyPieceToForm();
    renderAll(); syncUrl();
    setTab('compose');
    toast('♫ ' + T('toast.loaded') + ' — «' + p.title + '»');
  }
  function deleteSaved(libId) {
    const list = loadLib().filter(function (it) { return it.libId !== libId; });
    saveLib(list); renderLibrary();
    toast(T('toast.deleted'));
  }
  function renderLibrary() {
    const list = loadLib();
    D.libCount.textContent = list.length + ' ' + T('library.count') + ' · ' + T('library.max');
    if (!list.length) { D.libraryList.innerHTML = '<p class="lib-empty">' + T('library.empty') + '</p>'; return; }
    const cur = state.piece;
    D.libraryList.innerHTML = list.map(function (it) {
      const isCur = cur && it.seed === cur.seed && it.title === cur.title;
      let date = '';
      try { date = new Date(it.savedAt).toLocaleDateString(state.lang === 'ko' ? 'ko-KR' : state.lang === 'ja' ? 'ja-JP' : 'en-US', { month: 'short', day: 'numeric' }); } catch (e) { date = ''; }
      const keyLbl = US.Theory.keyLabel(it.keyRoot, it.mode).full(state.lang);
      return '<div class="lib-item' + (isCur ? ' is-current' : '') + '" data-libid="' + it.libId + '">' +
        '<div class="lib-mark" aria-hidden="true">𝄞</div>' +
        '<div class="lib-info"><div class="lib-title">' + escapeHtml(it.title) + '</div>' +
        '<div class="lib-sub">' + (it.seedStr || US.Composer.seedStr(it.seed)) + ' · ' + T('genre.' + it.genre) + ' · ' + keyLbl + ' · ' + it.meter + ' · ' + it.bars + T('form.barsUnit') + ' · ' + date + '</div></div>' +
        '<div class="lib-btns"><button type="button" class="open" data-act="open">' + T('library.load') + '</button><button type="button" class="del" data-act="del">' + T('library.delete') + '</button></div></div>';
    }).join('');
  }
  function escapeHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ───────────────────────────── 공유 URL ─────────────────────────────
  function buildParams() {
    const p = state.piece; if (!p) return '';
    const qs = new URLSearchParams();
    qs.set('seed', String(p.seed));
    qs.set('t', p.title);
    qs.set('g', p.genre); qs.set('m', p.mood); qs.set('md', p.mode); qs.set('k', String(p.keyRoot));
    qs.set('mt', p.meter); qs.set('bpm', String(p.bpm)); qs.set('bars', String(p.bars));
    qs.set('ll', p.lyricLang); qs.set('ls', p.lyricStyle || 'auto'); qs.set('vs', String(p.lyricSeed || 0));
    qs.set('inst', p.inst); if (p.transpose) qs.set('tr', String(p.transpose));
    return qs.toString();
  }
  function syncUrl() {
    if (!state.piece) return;
    try { history.replaceState(null, '', location.pathname + '?' + buildParams()); } catch (e) { /* ignore */ }
  }
  function shareLink() {
    const p = state.piece; if (!p) return;
    const url = location.origin + location.pathname + '?' + buildParams();
    function done() { toast('🔗 ' + T('toast.shared')); }
    function fail() {
      const ta = document.createElement('textarea');
      ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast(T('toast.sharedFail')); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fail);
    else fail();
  }
  function loadFromUrl() {
    const qs = new URLSearchParams(location.search);
    if (!qs.get('seed')) return false;
    const g = qs.get('g'); const m = qs.get('m');
    form = {
      title: qs.get('t') || '',
      genre: US.Composer.GENRES[g] ? g : 'ballad',
      mood: US.Composer.MOODS[m] ? m : 'tender',
      mode: qs.get('md') === 'minor' ? 'minor' : 'major',
      keyRoot: clamp(Number(qs.get('k')) || 0, 0, 11),
      meter: BAR_QL[qs.get('mt')] ? qs.get('mt') : '4/4',
      bpm: clamp(Number(qs.get('bpm')) || 80, 40, 208),
      bars: [8, 16, 24, 32].indexOf(Number(qs.get('bars'))) >= 0 ? Number(qs.get('bars')) : 16
    };
    const ll = qs.get('ll'); state.lyricLang = ['ko', 'en', 'ja'].indexOf(ll) >= 0 ? ll : state.lang;
    const ls = qs.get('ls'); state.lyricStyle = ['auto', 'poetic', 'love', 'comfort', 'dream'].indexOf(ls) >= 0 ? ls : 'auto';
    const piece = makePiece(Number(qs.get('seed')) % 1000000, Number(qs.get('vs')) || 0);
    if (qs.get('inst') && US.Composer.INSTRUMENTS.some(function (i) { return i.id === qs.get('inst'); })) piece.inst = qs.get('inst');
    piece.transpose = clamp(Number(qs.get('tr')) || 0, -12, 12);
    assignIds(piece);
    state.piece = piece; state.undo = []; state.selectedId = null; state.cursorT = 0;
    applyFormToControls();
    US.Audio.setPiece(piece);
    renderAll();
    return true;
  }

  // ───────────────────────────── MIDI · 인쇄 ─────────────────────────────
  function downloadMidi() {
    const p = state.piece; if (!p) return;
    const bytes = US.Midi.build(p);
    const blob = new Blob([bytes], { type: 'audio/midi' });
    const a = document.createElement('a');
    const safe = String(p.title || 'unheard-score').replace(/[\\/:*?"<>|]/g, '').trim() || 'unheard-score';
    a.href = URL.createObjectURL(blob);
    a.download = safe + '_' + String(p.seed).padStart(6, '0') + '.mid';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('💾 ' + T('toast.midi') + ' — ' + a.download);
  }

  function buildPrintSheet() {
    const p = state.piece; if (!p) return;
    const tr = p.transpose || 0;
    const keyTxt = US.Theory.keyLabel(((p.keyRoot + tr) % 12 + 12) % 12, p.mode).full(state.lang);
    const styleResolved = US.Lyrics.resolveStyle(p);
    D.printSheet.innerHTML =
      '<div class="ps-head">' +
      '<div class="ps-kicker">Unheard Score · Daonsoft</div>' +
      '<h1 class="ps-title">' + escapeHtml(p.title) + '</h1>' +
      '<p class="ps-sub">' + T('genre.' + p.genre) + ' · ' + T('mood.' + p.mood) + ' · ' + T('score.for') + ' ' + T('inst.' + p.inst) + '</p>' +
      '<div class="ps-meta">' +
      '<span class="ps-composer">' + T('score.composer') + ' (DAONSOFT)</span>' +
      '<span class="ps-tempo">♩ = ' + p.bpm + '</span>' +
      '<span class="ps-key">' + keyTxt + ' · ' + p.meter + ' · ' + p.bars + ' ' + T('form.barsUnit') + ' · ' + p.seedStr + '</span>' +
      '</div><div class="ps-rule"></div></div>' +
      '<div class="ps-score"><div id="printSvg" class="score-host"></div></div>' +
      '<div class="ps-foot"><span>' + T('score.lyricBy') + ' · ' + T('ls.' + styleResolved) + '</span><span>' + T('print.footer') + '</span></div>';
    const host = document.getElementById('printSvg');
    US.Render.render(host, p, { width: 700, print: true, showLyrics: state.showLyrics, idPrefix: 'p' });
    D.printSheet.setAttribute('aria-hidden', 'false');
  }
  function doPrint() {
    buildPrintSheet();
    toast('📄 ' + T('toast.printHint'));
    setTimeout(function () { window.print(); }, 80);
  }

  // ───────────────────────────── 이벤트 바인딩 ─────────────────────────────
  function bind() {
    // 표지
    D.coverStart.addEventListener('click', function () {
      D.cover.classList.add('is-hidden');
      D.app.setAttribute('aria-hidden', 'false');
      document.body.classList.remove('cover-open');
      state.lang = US.I18N.getLang();
      setTimeout(function () { if (state.tab !== 'library') renderScore(); }, 60);
    });
    D.coverBtn.addEventListener('click', function () {
      D.cover.classList.remove('is-hidden');
      document.body.classList.add('cover-open');
    });

    // 언어
    D.langBtn.addEventListener('click', function () {
      const order = US.I18N.ORDER;
      const next = order[(order.indexOf(state.lang) + 1) % order.length];
      switchLang(next, true);
    });

    // 탭
    D.tabBtns.forEach(function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); }); });

    // 장르·감정
    D.genreChips.addEventListener('click', function (e) {
      const b = e.target.closest('[data-genre]'); if (!b) return;
      form.genre = b.getAttribute('data-genre');
      const G = US.Composer.GENRES[form.genre];
      if (G.meters.indexOf(form.meter) < 0) form.meter = G.meters[0];
      form.bpm = US.Composer.defaultBpm(form.genre, form.mood);
      applyFormToControls();
    });
    D.moodChips.addEventListener('click', function (e) {
      const b = e.target.closest('[data-mood]'); if (!b) return;
      form.mood = b.getAttribute('data-mood');
      form.bpm = US.Composer.defaultBpm(form.genre, form.mood);
      applyFormToControls();
    });
    D.modeSeg.addEventListener('click', function (e) {
      const b = e.target.closest('[data-mode]'); if (!b) return;
      form.mode = b.getAttribute('data-mode'); applyFormToControls();
    });
    D.keySelect.addEventListener('change', function () { form.keyRoot = Number(D.keySelect.value) || 0; });
    D.meterSeg.addEventListener('click', function (e) {
      const b = e.target.closest('[data-meter]'); if (!b) return;
      form.meter = b.getAttribute('data-meter'); applyFormToControls();
    });
    D.barsSeg.addEventListener('click', function (e) {
      const b = e.target.closest('[data-bars]'); if (!b) return;
      form.bars = Number(b.getAttribute('data-bars')); applyFormToControls();
    });
    D.bpmDown.addEventListener('click', function () { D.bpmInput.value = clamp((Number(D.bpmInput.value) || 80) - 1, 40, 208); form.bpm = Number(D.bpmInput.value); });
    D.bpmUp.addEventListener('click', function () { D.bpmInput.value = clamp((Number(D.bpmInput.value) || 80) + 1, 40, 208); form.bpm = Number(D.bpmInput.value); });
    D.titleInput.addEventListener('input', function () { form.title = D.titleInput.value; });

    D.autoBtn.addEventListener('click', function () {
      US.Audio.ensure();
      autoCompose();
    });
    D.againBtn.addEventListener('click', function () { US.Audio.ensure(); againCompose(); });

    // 편집
    D.palette.addEventListener('click', function (e) {
      const b = e.target.closest('[data-pal]'); if (!b) return;
      const it = D.palette._items[+b.getAttribute('data-pal')];
      if (it.rest) state.palette = { d: 1, rest: true };
      else state.palette = { d: it.d, rest: false };
      buildPalette();
    });
    D.inputModeBtn.addEventListener('click', function () {
      state.inputMode = !state.inputMode;
      if (state.inputMode && state.tab !== 'editor') setTab('editor');
      renderCursorInfo();
    });
    D.undoBtn.addEventListener('click', undo);
    D.trDown.addEventListener('click', function () { transposeBy(-1); });
    D.trUp.addEventListener('click', function () { transposeBy(1); });
    D.addBarBtn.addEventListener('click', addBar);
    D.delBarBtn.addEventListener('click', delBar);

    D.inspPitchUp.addEventListener('click', function () { nudgeSelected('up'); });
    D.inspPitchDown.addEventListener('click', function () { nudgeSelected('down'); });
    D.inspLeft.addEventListener('click', function () { nudgeSelected('left'); });
    D.inspRight.addEventListener('click', function () { nudgeSelected('right'); });
    D.inspToRest.addEventListener('click', function () { nudgeSelected('rest'); });
    D.inspDelete.addEventListener('click', deleteSelected);
    let inspPushed = false;
    D.inspLyric.addEventListener('focus', function () { inspPushed = false; });
    D.inspLyric.addEventListener('input', function () {
      const ev = state.piece.melody.find(function (e) { return e.id === state.selectedId; });
      if (!ev) return;
      if (!inspPushed) { pushUndo(); inspPushed = true; }
      ev.ly = D.inspLyric.value.slice(0, 16);
      clearTimeout(state._lyrT);
      state._lyrT = setTimeout(function () { renderScore(); updateLyricNow(null); }, 180);
    });
    D.inspLyric.addEventListener('change', function () {
      const ev = state.piece.melody.find(function (e) { return e.id === state.selectedId; });
      if (!ev) return;
      ev.ly = D.inspLyric.value.trim().slice(0, 16);
      US.Audio.rebuildForChange(); renderScore(); updateLyricNow(null); syncUrl();
    });

    // 인라인 가사
    D.inlineLyric.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commitInlineLyric(true); }
      else if (e.key === 'Escape') { commitInlineLyric(false); }
    });
    D.inlineLyric.addEventListener('blur', function () { commitInlineLyric(true); });

    // 오선지 클릭·드래그
    D.scoreSvg.addEventListener('click', function (e) {
      if (clickGuard) { clickGuard = false; return; }
      const lyricEl = e.target.closest ? e.target.closest('[data-lyric]') : null;
      if (lyricEl) {
        const id = +lyricEl.getAttribute('data-lyric');
        openInlineLyric(id);
        return;
      }
      const noteEl = e.target.closest ? e.target.closest('[data-nid]') : null;
      if (noteEl) {
        const id = +noteEl.getAttribute('data-nid');
        selectNote(id);
        return;
      }
      const barEl = e.target.closest ? e.target.closest('[data-bar]') : null;
      if (barEl && state.tab === 'editor') { handleBarClick(+barEl.getAttribute('data-bar'), e); return; }
      if (barEl && state.tab === 'compose') { /* 작곡 탭은 선택만 */ }
    });
    D.scoreSvg.addEventListener('pointerdown', onSvgPointerDown);
    window.addEventListener('pointermove', onSvgPointerMove, { passive: false });
    window.addEventListener('pointerup', onSvgPointerUp);
    window.addEventListener('pointercancel', onSvgPointerUp);

    // 재생
    D.playBtn.addEventListener('click', function () {
      US.Audio.ensure();
      US.Audio.setPiece !== undefined;
      if (US.Audio.isActive() && US.Audio.isPlaying()) { US.Audio.pause(); return; }
      if (US.Audio.isActive() && !US.Audio.isPlaying()) { US.Audio.play(); }
      else {
        US.Audio.setPiece(state.piece);
        US.Audio.setTempo(state.piece.bpm);
        US.Audio.play(0);
      }
      if (!rafId) rafId = requestAnimationFrame(tickPlayback);
      updatePlayBtn();
    });
    D.stopBtn.addEventListener('click', function () { US.Audio.stop(); state.lastSys = -1; });
    D.tempoSlider.addEventListener('input', function () {
      const v = clamp(Number(D.tempoSlider.value) || 80, 40, 208);
      state.piece.bpm = v; form.bpm = v; D.bpmInput.value = v;
      US.Audio.setTempo(v);
      D.tempoLive.textContent = v; D.sheetBpm.textContent = v; renderMeta();
    });
    D.instRow.addEventListener('click', function (e) {
      const b = e.target.closest('[data-inst]'); if (!b) return;
      state.piece.inst = b.getAttribute('data-inst');
      US.Audio.setOption('instrument', state.piece.inst);
      renderTransport(); renderSheetHeader(); syncUrl();
    });
    D.optMetro.addEventListener('click', function () { const v = !US.Audio.getOptions().metronome; US.Audio.setOption('metronome', v); renderTransport(); });
    D.optAccomp.addEventListener('click', function () { const v = !US.Audio.getOptions().accomp; US.Audio.setOption('accomp', v); renderTransport(); });
    D.optLoop.addEventListener('click', function () { const v = !US.Audio.getOptions().loop; US.Audio.setOption('loop', v); renderTransport(); });
    D.optTts.addEventListener('click', function () {
      state.tts = !state.tts;
      if (!state.tts) US.Audio.stopSpeak();
      renderTransport();
    });

    // 가사
    D.rewriteBtn.addEventListener('click', rewriteLyrics);
    D.lyricLangSeg.addEventListener('click', function (e) {
      const b = e.target.closest('[data-ll]'); if (!b) return;
      setLyricLang(b.getAttribute('data-ll'));
    });
    D.lyricStyleSel.addEventListener('change', function () { setLyricStyle(D.lyricStyleSel.value); });
    D.lyricsToggle.addEventListener('click', toggleLyrics);

    // 저장·공유·인쇄·MIDI
    D.saveBtn.addEventListener('click', saveCurrent);
    D.shareBtn.addEventListener('click', shareLink);
    D.printBtn.addEventListener('click', doPrint);
    D.midiBtn.addEventListener('click', downloadMidi);
    window.addEventListener('beforeprint', buildPrintSheet);

    // 내 악보함
    D.libraryList.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]'); if (!btn) return;
      const item = btn.closest('.lib-item'); if (!item) return;
      const libId = item.getAttribute('data-libid');
      const list = loadLib();
      const it = list.find(function (x) { return String(x.libId) === String(libId); });
      if (!it) return;
      if (btn.getAttribute('data-act') === 'open') openSaved(it);
      else deleteSaved(it.libId);
    });

    // 건반
    function keyFromEvent(e) {
      const k = e.target.closest ? e.target.closest('.kb-key') : null;
      return k ? +k.getAttribute('data-midi') : null;
    }
    D.keyboard.addEventListener('pointerdown', function (e) {
      const m = keyFromEvent(e); if (m == null) return;
      e.preventDefault();
      keyboardPress(m);
    });
    D.keyboard.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const m = keyFromEvent(e); if (m == null) return;
      e.preventDefault(); keyboardPress(m);
    });

    // 리사이즈
    let rT = null;
    window.addEventListener('resize', function () {
      clearTimeout(rT);
      rT = setTimeout(function () {
        if (state.tab !== 'library') { renderScore(); }
        if (state.editingLyricId == null) D.inlineLyric.hidden = true;
      }, 160);
    });
  }

  function switchLang(lang, alsoLyrics) {
    state.lang = lang;
    US.I18N.setLang(lang);
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { }
    US.I18N.apply(document);
    D.langBtn.textContent = T('lang.name');
    buildKeySelect(); buildLyricStyleSel(); buildPalette(); buildKeyboard();
    if (state.piece) {
      if (alsoLyrics) { state.piece.lyricLang = lang; state.lyricLang = lang; if (US.Lyrics.BANKS[lang]) US.Lyrics.assign(state.piece); }
      const p = state.piece;
      // 조성 이름·장르·감정 등 UI 갱신
      applyFormToControls();
      buildInstRow();
      renderAll();
      if (US.Audio.isActive() && state.currentId != null) US.Render.highlight(D.scoreSvg, state.layout, state.currentId, null);
    }
  }

  // ───────────────────────────── 초기화 ─────────────────────────────
  function setCoverDefaults() {
    document.body.classList.add('cover-open');
    D.app.setAttribute('aria-hidden', 'true');
  }

  function init() {
    q();
    US.I18N.setLang(state.lang);
    try { const saved = localStorage.getItem(LANG_KEY); if (saved && US.I18N.D[saved]) state.lang = saved; } catch (e) { }
    US.I18N.setLang(state.lang);

    buildKeySelect(); buildLyricStyleSel(); buildPalette(); buildKeyboard();

    US.Audio.setCallbacks({ onStateChange: onAudioState });

    bind();
    setCoverDefaults();

    const hadUrl = loadFromUrl();
    if (hadUrl) {
      state.lang = US.I18N.getLang(); state.lyricLang = state.piece.lyricLang;
      US.I18N.apply(document);
      D.langBtn.textContent = T('lang.name');
      buildKeySelect(); buildLyricStyleSel(); buildPalette();
      renderAll();
    } else {
      form.bpm = US.Composer.defaultBpm(form.genre, form.mood);
      applyFormToControls();
      // 첫 화면: 시드 #004821 예시 곡이 이미 완성되어 있다
      readForm();
      const piece = makePiece(4821, 1);
      assignIds(piece);
      state.piece = piece;
      state.lyricLang = 'ko';
      form.title = piece.title; D.titleInput.value = piece.title;
      US.Audio.setPiece(piece);
      renderAll();
    }
    D.langBtn.textContent = T('lang.name');
    if (US.I18N.getLang() !== state.lang) switchLang(state.lang, false);
    renderCursorInfo();

    // 표지에서 시작 버튼이 보이도록 initial focus
    try { D.coverStart.focus({ preventScroll: true }); } catch (e) { }

    // 서비스 워커
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { });
      });
    }
    // 첫 사용자 제스처에서 오디오 준비
    window.addEventListener('pointerdown', function once() {
      US.Audio.ensure();
      window.removeEventListener('pointerdown', once);
    }, { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 테스트/디버그용 노출
  window.USApp = {
    state: state, form: form, autoCompose: autoCompose, againCompose: againCompose, insertNote: insertNote,
    renderAll: renderAll, renderScore: renderScore, saveCurrent: saveCurrent, loadLib: loadLib,
    buildPrintSheet: buildPrintSheet, doPrint: doPrint, downloadMidi: downloadMidi, shareLink: shareLink,
    rewriteLyrics: rewriteLyrics, setLyricLang: setLyricLang, setLyricStyle: setLyricStyle, toggleLyrics: toggleLyrics,
    transposeBy: transposeBy, addBar: addBar, delBar: delBar, undo: undo, setTab: setTab, switchLang: switchLang,
    openSaved: openSaved, keyboardPress: keyboardPress, selectNote: selectNote, openInlineLyric: openInlineLyric
  };
  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && state.tab === 'editor' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault(); undo();
    }
    if (e.key === 'Escape' && US.Audio.isActive()) { US.Audio.stop(); }
    if (e.key === ' ' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'BUTTON' && document.activeElement.tagName !== 'SELECT' && state.tab !== 'library') {
      e.preventDefault();
      if (US.Audio.isActive() && US.Audio.isPlaying()) US.Audio.pause();
      else { US.Audio.ensure(); if (US.Audio.isActive()) US.Audio.play(); else { US.Audio.setPiece(state.piece); US.Audio.setTempo(state.piece.bpm); US.Audio.play(0); } if (!rafId) rafId = requestAnimationFrame(tickPlayback); }
      updatePlayBtn();
    }
  });
})();
