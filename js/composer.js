/* 세상에 없는 악보 — 1초 자동 작곡 엔진 (화성 진행 40+ · 동기 변주 · 프레이즈 호흡 · 가사 매칭) */
window.US = window.US || {};
(function (US) {
  'use strict';

  const SCALE = US.Theory.SCALE;
  const degreeToMidi = US.Theory.degreeToMidi;
  const chordPcs = US.Theory.chordPcs;

  // ───────────────────────── 장르 12종 ─────────────────────────
  const GENRES = {
    ballad: {
      ko: '발라드', en: 'Ballad', ja: 'バラード', icon: '💧', bpm: [70, 84], meters: ['4/4'], inst: 'piano',
      dens: 0.42, sync: 0.15, range: [60, 84], accomp: 'block', seventh: 0.15, meter: '4/4',
      pmaj: ['pop1', 'pop2', 'pop3', 'pop4', 'pop6', 'pop7', 'pop8', 'pop9', 'pop12', 'ballad1', 'pop11'],
      pmin: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm11', 'm14', 'm15']
    },
    newage: {
      ko: '피아노 뉴에이지', en: 'Piano New Age', ja: 'ピアノ・ニューエイジ', icon: '🌊', bpm: [72, 92], meters: ['4/4', '3/4'], inst: 'piano',
      dens: 0.55, sync: 0.1, range: [62, 88], accomp: 'arp', seventh: 0.25, meter: '4/4',
      pmaj: ['pop1', 'pop2', 'pop4', 'pop5', 'pop10', 'pop32', 'jazz3', 'jazz14', 'pop9', 'ballad1'],
      pmin: ['m1', 'm3', 'm4', 'm5', 'm9', 'm13', 'm14', 'm15', 'm7']
    },
    jazz: {
      ko: '재즈', en: 'Jazz', ja: 'ジャズ', icon: '🎷', bpm: [100, 130], meters: ['4/4'], inst: 'epiano',
      dens: 0.62, sync: 0.6, swing: 0.62, range: [60, 85], accomp: 'comp', seventh: 0.95, meter: '4/4',
      pmaj: ['jazz1', 'jazz2', 'jazz3', 'jazz4', 'jazz5', 'city3'],
      pmin: ['mj1', 'mj2', 'mj3', 'm14', 'm16']
    },
    lofi: {
      ko: '로파이', en: 'Lo-fi', ja: 'ローファイ', icon: '📻', bpm: [74, 88], meters: ['4/4'], inst: 'epiano',
      dens: 0.45, sync: 0.3, swing: 0.56, range: [58, 83], accomp: 'comp', seventh: 0.8, meter: '4/4',
      pmaj: ['jazz1', 'jazz2', 'jazz3', 'jazz5', 'city3', 'pop8', 'pop32', 'jazz14'],
      pmin: ['mj1', 'mj2', 'm14', 'm4', 'm13']
    },
    waltz: {
      ko: '클래식 왈츠', en: 'Classical Waltz', ja: 'クラシック・ワルツ', icon: '💃', bpm: [126, 156], meters: ['3/4'], inst: 'piano',
      dens: 0.45, sync: 0.1, range: [60, 86], accomp: 'waltz', seventh: 0.1, meter: '3/4',
      pmaj: ['folk1', 'folk2', 'folk3', 'pop9', 'pop6', 'pop2', 'pop7', 'pop1'],
      pmin: ['m1', 'm3', 'm5', 'm7', 'm9', 'm13']
    },
    folk: {
      ko: '어쿠스틱 포크', en: 'Acoustic Folk', ja: 'アコースティック・フォーク', icon: '🪕', bpm: [88, 108], meters: ['4/4', '3/4'], inst: 'guitar',
      dens: 0.5, sync: 0.25, range: [57, 81], accomp: 'strum', seventh: 0.15, meter: '4/4',
      pmaj: ['folk1', 'folk2', 'folk3', 'pop9', 'pop1', 'pop2', 'pop4', 'pop11', 'pop6', 'ballad1'],
      pmin: ['m3', 'm6', 'm7', 'm13', 'm4', 'm9']
    },
    citypop: {
      ko: '시티팝', en: 'City Pop', ja: 'シティポップ', icon: '🌆', bpm: [100, 116], meters: ['4/4'], inst: 'epiano',
      dens: 0.58, sync: 0.55, range: [60, 86], accomp: 'comp', seventh: 0.85, meter: '4/4',
      pmaj: ['city1', 'city2', 'city3', 'jazz2', 'jazz5', 'jazz1', 'pop1', 'jazz3'],
      pmin: ['mj1', 'mj2', 'm14', 'm16', 'm4']
    },
    ost: {
      ko: '영화 OST', en: 'Cinematic OST', ja: '映画 OST', icon: '🎬', bpm: [70, 100], meters: ['4/4', '3/4'], inst: 'strings',
      dens: 0.46, sync: 0.1, range: [57, 86], accomp: 'pad', seventh: 0.3, meter: '4/4',
      pmaj: ['pop1', 'pop4', 'pop5', 'pop28', 'ballad1', 'pop6'],
      pmin: ['m1', 'm2', 'm3', 'm4', 'm5', 'm8', 'm9', 'm14', 'm15', 'm11']
    },
    musicbox: {
      ko: '오르골 자장가', en: 'Music Box Lullaby', ja: 'オルゴール子守唄', icon: '🎠', bpm: [78, 96], meters: ['3/4', '6/8'], inst: 'musicbox',
      dens: 0.45, sync: 0.05, range: [72, 94], accomp: 'arp', seventh: 0.1, meter: '3/4',
      pmaj: ['pop1', 'pop2', 'pop9', 'folk1', 'folk2', 'pop10', 'ballad1', 'pop6'],
      pmin: ['m1', 'm4', 'm7', 'm9', 'm5', 'm3']
    },
    rock: {
      ko: '록', en: 'Rock', ja: 'ロック', icon: '🎸', bpm: [118, 148], meters: ['4/4'], inst: 'guitar',
      dens: 0.62, sync: 0.5, range: [57, 86], accomp: 'strum', seventh: 0.1, meter: '4/4',
      pmaj: ['folk1', 'folk2', 'pop3', 'folk3', 'pop1', 'pop4', 'pop9', 'pop6', 'ballad1'],
      pmin: ['m1', 'm2', 'm6', 'm7', 'm8', 'm11', 'm13']
    },
    bossa: {
      ko: '보사노바', en: 'Bossa Nova', ja: 'ボサノバ', icon: '🌴', bpm: [96, 116], meters: ['4/4'], inst: 'guitar',
      dens: 0.5, sync: 0.45, range: [57, 83], accomp: 'bossa', seventh: 0.7, meter: '4/4',
      pmaj: ['jazz1', 'jazz2', 'jazz5', 'city3', 'pop10', 'pop8', 'jazz3'],
      pmin: ['mj1', 'mj2', 'mj3', 'm14']
    },
    ambient: {
      ko: '앰비언트', en: 'Ambient', ja: 'アンビエント', icon: '🌌', bpm: [60, 78], meters: ['4/4'], inst: 'strings',
      dens: 0.3, sync: 0.05, range: [60, 86], accomp: 'pad', seventh: 0.5, meter: '4/4',
      pmaj: ['sus1', 'pop1', 'pop4', 'pop32', 'ballad1', 'pop10'],
      pmin: ['m1', 'm3', 'm4', 'm7', 'm15', 'm16']
    }
  };
  const GENRE_ORDER = ['ballad', 'newage', 'jazz', 'lofi', 'waltz', 'folk', 'citypop', 'ost', 'musicbox', 'rock', 'bossa', 'ambient'];

  // ───────────────────────── 감정 10종 ─────────────────────────
  const MOODS = {
    tender: { ko: '서정적', en: 'Tender', ja: '叙情的', icon: '🌙', dens: 0.0, sync: 0.0, leap: 1.0, reg: 0, bpmMul: 0.97, seventh: 0.15, shapes: ['arch', 'wave', 'descend'] },
    flutter: { ko: '설레는', en: 'Fluttering', ja: 'ときめく', icon: '💓', dens: 0.12, sync: 0.35, leap: 1.1, reg: 1, bpmMul: 1.05, seventh: 0.2, shapes: ['arch', 'ascend', 'wave'] },
    mournful: { ko: '아련한', en: 'Wistful', ja: '切ない', icon: '🍂', dens: -0.08, sync: 0.05, leap: 0.9, reg: -1, bpmMul: 0.95, seventh: 0.3, shapes: ['descend', 'valley', 'arch'] },
    grand: { ko: '웅장한', en: 'Grand', ja: '壮大', icon: '🏛️', dens: 0.02, sync: 0.1, leap: 1.35, reg: 0, bpmMul: 0.98, seventh: 0.1, shapes: ['arch', 'ascend', 'valley'] },
    calm: { ko: '평온한', en: 'Calm', ja: '穏やか', icon: '🕊️', dens: -0.14, sync: 0.0, leap: 0.75, reg: 0, bpmMul: 0.94, seventh: 0.15, shapes: ['flat', 'arch', 'wave'] },
    upbeat: { ko: '신나는', en: 'Upbeat', ja: '弾む', icon: '✨', dens: 0.18, sync: 0.5, leap: 1.15, reg: 1, bpmMul: 1.07, seventh: 0.1, shapes: ['ascend', 'wave', 'arch'] },
    dreamy: { ko: '몽환적', en: 'Dreamy', ja: '幻想的', icon: '☁️', dens: -0.02, sync: 0.15, leap: 1.05, reg: 2, bpmMul: 0.96, seventh: 0.6, shapes: ['wave', 'arch', 'ascend'] },
    solemn: { ko: '비장한', en: 'Solemn', ja: '荘厳', icon: '⚔️', dens: -0.06, sync: 0.1, leap: 1.2, reg: -2, bpmMul: 0.93, seventh: 0.2, shapes: ['descend', 'valley', 'arch'] },
    lonely: { ko: '쓸쓸한', en: 'Lonely', ja: '孤独', icon: '🌫️', dens: -0.12, sync: 0.0, leap: 0.85, reg: -1, bpmMul: 0.95, seventh: 0.25, shapes: ['descend', 'flat', 'valley'] },
    warm: { ko: '따뜻한', en: 'Warm', ja: 'あたたかい', icon: '🕯️', dens: 0.04, sync: 0.1, leap: 0.9, reg: 0, bpmMul: 1.0, seventh: 0.2, shapes: ['arch', 'wave', 'ascend'] }
  };
  const MOOD_ORDER = ['tender', 'flutter', 'mournful', 'grand', 'calm', 'upbeat', 'dreamy', 'solemn', 'lonely', 'warm'];

  // ───────────────────────── 화성 진행 44종 ─────────────────────────
  // [음계 도(1~7), 화음 성질]
  const P = function (mode, degs) { return { mode: mode, degs: degs }; };
  const PROGS = {
    // 장조 28종
    pop1: P('major', [[1, 'maj'], [5, 'maj'], [6, 'min'], [4, 'maj']]),
    pop2: P('major', [[1, 'maj'], [6, 'min'], [4, 'maj'], [5, 'maj']]),
    pop3: P('major', [[1, 'maj'], [4, 'maj'], [6, 'min'], [5, 'maj']]),
    pop4: P('major', [[6, 'min'], [4, 'maj'], [1, 'maj'], [5, 'maj']]),
    pop5: P('major', [[1, 'maj'], [5, 'maj'], [6, 'min'], [3, 'min'], [4, 'maj'], [1, 'maj'], [4, 'maj'], [5, 'maj']]),
    pop6: P('major', [[1, 'maj'], [3, 'min'], [4, 'maj'], [5, 'maj']]),
    pop7: P('major', [[4, 'maj'], [5, 'maj'], [3, 'min'], [6, 'min']]),
    pop8: P('major', [[1, 'maj'], [6, 'min'], [2, 'min'], [5, 'maj']]),
    pop9: P('major', [[1, 'maj'], [4, 'maj'], [1, 'maj'], [5, 'maj']]),
    pop10: P('major', [[6, 'min'], [2, 'min'], [5, 'maj'], [1, 'maj']]),
    pop11: P('major', [[1, 'maj'], [4, 'maj'], [2, 'min'], [5, 'maj']]),
    pop12: P('major', [[3, 'min'], [6, 'min'], [4, 'maj'], [5, 'maj']]),
    ballad1: P('major', [[1, 'maj'], [5, 'maj'], [4, 'maj'], [5, 'maj']]),
    folk1: P('major', [[1, 'maj'], [4, 'maj'], [5, 'maj'], [1, 'maj']]),
    folk2: P('major', [[1, 'maj'], [5, 'maj'], [4, 'maj'], [1, 'maj']]),
    folk3: P('major', [[1, 'maj'], [4, 'maj'], [5, 'maj'], [6, 'min']]),
    jazz1: P('major', [[2, 'min7'], [5, 'dom7'], [1, 'maj7'], [6, 'min7']]),
    jazz2: P('major', [[1, 'maj7'], [6, 'min7'], [2, 'min7'], [5, 'dom7']]),
    jazz3: P('major', [[4, 'maj7'], [3, 'min7'], [2, 'min7'], [5, 'dom7']]),
    jazz4: P('major', [[1, 'maj7'], [3, 'min7'], [6, 'min7'], [2, 'min7'], [5, 'dom7']]),
    jazz5: P('major', [[6, 'min7'], [2, 'min7'], [5, 'dom7'], [1, 'maj7']]),
    jazz14: P('major', [[1, 'maj7'], [6, 'min7'], [4, 'maj7'], [5, 'dom7']]),
    city1: P('major', [[1, 'maj7'], [4, 'maj7'], [6, 'min7'], [5, 'dom7']]),
    city2: P('major', [[4, 'maj7'], [5, 'dom7'], [3, 'min7'], [6, 'min7']]),
    city3: P('major', [[2, 'min7'], [5, 'dom7'], [3, 'min7'], [6, 'min7']]),
    sus1: P('major', [[1, 'sus4'], [1, 'maj'], [6, 'min'], [4, 'maj']]),
    pop32: P('major', [[1, 'maj7'], [5, 'maj'], [6, 'min'], [4, 'maj']]),
    pop28: P('major', [[1, 'maj'], [4, 'maj'], [5, 'maj'], [6, 'min'], [4, 'maj'], [5, 'maj'], [3, 'min'], [6, 'min']]),
    // 단조 16종
    m1: P('minor', [[1, 'min'], [6, 'maj'], [3, 'maj'], [7, 'maj']]),
    m2: P('minor', [[1, 'min'], [7, 'maj'], [6, 'maj'], [5, 'maj']]),
    m3: P('minor', [[1, 'min'], [4, 'min'], [6, 'maj'], [5, 'maj']]),
    m4: P('minor', [[1, 'min'], [6, 'maj'], [4, 'min'], [5, 'maj']]),
    m5: P('minor', [[1, 'min'], [3, 'maj'], [7, 'maj'], [6, 'maj']]),
    m6: P('minor', [[1, 'min'], [4, 'min'], [5, 'min'], [1, 'min']]),
    m7: P('minor', [[1, 'min'], [6, 'maj'], [7, 'maj'], [1, 'min']]),
    m8: P('minor', [[1, 'min'], [5, 'maj'], [6, 'maj'], [4, 'maj']]),
    m9: P('minor', [[1, 'min'], [3, 'maj'], [6, 'maj'], [7, 'maj']]),
    m10: P('minor', [[1, 'min'], [2, 'dim'], [5, 'maj'], [1, 'min']]),
    m11: P('minor', [[1, 'min'], [7, 'maj'], [3, 'maj'], [6, 'maj']]),
    m13: P('minor', [[1, 'min'], [5, 'min'], [6, 'maj'], [4, 'min']]),
    m14: P('minor', [[1, 'min'], [6, 'maj'], [3, 'maj'], [7, 'maj'], [1, 'min'], [6, 'maj'], [4, 'min'], [5, 'maj']]),
    m15: P('minor', [[1, 'min'], [4, 'min'], [7, 'maj'], [3, 'maj']]),
    m16: P('minor', [[1, 'min7'], [4, 'min7'], [5, 'dom7'], [1, 'min7']]),
    mj1: P('minor', [[1, 'min7'], [6, 'maj7'], [3, 'maj7'], [7, 'dom7']]),
    mj2: P('minor', [[1, 'min7'], [4, 'min7'], [6, 'maj7'], [5, 'dom7']]),
    mj3: P('minor', [[1, 'min7'], [7, 'dom7'], [6, 'maj7'], [5, 'dom7']])
  };

  // ───────────────────────── 리듬 템플릿 (단위: 4분음표 QL) ─────────────────────────
  function T(arr, cls, cad) { return { t: arr, cls: cls, cad: !!cad }; }
  const TPL = {
    '4/4': [
      T([1, 1, 1, 1], 'mid'),
      T([0.5, 0.5, 1, 1, 1], 'dense'),
      T([1.5, 0.5, 1, 1], 'mid'),
      T([1, 1, 1.5, 0.5], 'mid'),
      T([2, 1, 1], 'sparse'),
      T([1, 2, 1], 'mid'),
      T([2, 2], 'sparse', true),
      T([0.5, 0.5, 0.5, 0.5, 1, 1], 'dense'),
      T([1, -1, 1, 1], 'rest'),
      T([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1], 'dense'),
      T([3, 1], 'sparse'),
      T([-0.5, 0.5, 1, 1, 1], 'rest'),
      T([1, 0.5, 0.5, 1, 1], 'mid'),
      T([1, 1, 0.5, 0.5, 1], 'mid'),
      T([1, 1, 2], 'mid', true),
      T([1.5, 0.5, 2], 'mid', true),
      T([0.5, 0.5, 1, 1.5, 0.5], 'sync'),
      T([1, -0.5, 0.5, 1, 1], 'sync'),
      T([0.5, 0.5, 0.5, 0.5, 2], 'mid', true),
      T([2, 0.5, 0.5, 1], 'mid'),
      T([1, 0.5, 0.5, 0.5, 0.5, 1], 'dense'),
      T([-1, 1, 1, 1], 'rest'),
      T([1, 3], 'sparse', true),
      T([0.5, 0.5, 3], 'sparse', true),
      T([1, -0.5, 0.5, 2], 'rest', true),
      T([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], 'dense')
    ],
    '3/4': [
      T([1, 1, 1], 'mid'),
      T([1.5, 0.5, 1], 'mid'),
      T([2, 1], 'sparse'),
      T([1, 2], 'mid', true),
      T([0.5, 0.5, 1, 1], 'dense'),
      T([1, 0.5, 0.5, 1], 'mid'),
      T([3], 'sparse', true),
      T([-0.5, 0.5, 0.5, 1.5], 'rest', true),
      T([1, 1, 0.5, 0.5], 'mid'),
      T([2.5, 0.5], 'mid'),
      T([0.5, 0.5, 0.5, 0.5, 1], 'dense'),
      T([-1, 1, 1], 'rest'),
      T([1.5, 1.5], 'sparse', true),
      T([0.5, 0.5, 2], 'mid', true),
      T([1, 0.5, 1.5], 'mid', true)
    ],
    '6/8': [
      T([1.5, 1.5], 'sparse', true),
      T([0.5, 0.5, 0.5, 1.5], 'dense', true),
      T([1.5, 0.5, 0.5, 0.5], 'mid'),
      T([0.5, 0.5, 0.5, 0.5, 0.5, 0.5], 'dense'),
      T([1, 1, 1], 'mid'),
      T([0.5, 1, 1.5], 'mid', true),
      T([-0.5, 0.5, 0.5, 0.5, 1], 'rest'),
      T([1, 0.5, 1.5], 'mid', true),
      T([0.5, 0.5, 2], 'mid', true),
      T([1.5, 0.5, 1], 'mid'),
      T([1, 1.5, 0.5], 'sync')
    ]
  };

  const BAR_QL = { '4/4': 4, '3/4': 3, '6/8': 3 };

  // ───────────────────────── 유틸 ─────────────────────────
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
  function wpick(rng, arr, w) {
    let s = 0; for (let i = 0; i < w.length; i++) s += w[i];
    let r = rng() * s;
    for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; }
    return arr[arr.length - 1];
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function seedStr(seed) { return '#' + String(seed % 1000000).padStart(6, '0'); }

  // 기본 BPM (장르 중앙값 × 감정 배율)
  function defaultBpm(genre, mood) {
    const G = GENRES[genre] || GENRES.ballad, M = MOODS[mood] || MOODS.tender;
    return Math.round((G.bpm[0] + G.bpm[1]) / 2 * M.bpmMul);
  }

  // ───────────────────────── 작곡 ─────────────────────────
  function compose(o) {
    o = o || {};
    const genre = GENRES[o.genre] ? o.genre : 'ballad';
    const mood = MOODS[o.mood] ? o.mood : 'tender';
    const G = GENRES[genre], M = MOODS[mood];
    const mode = o.mode === 'minor' ? 'minor' : 'major';
    const tonic = ((Number(o.keyRoot) || 0) % 12 + 12) % 12;
    const meter = BAR_QL[o.meter] ? o.meter : '4/4';
    const bars = [8, 16, 24, 32].indexOf(Number(o.bars)) >= 0 ? Number(o.bars) : 16;
    const bpm = clamp(Math.round(Number(o.bpm) || defaultBpm(genre, mood)), 40, 208);
    const seed = ((Number(o.seed) || 0) % 1000000 + 1000000) % 1000000;
    const title = (o.title || '').trim();
    const lyricLang = o.lyricLang || 'ko';
    const lyricStyle = o.lyricStyle || 'auto';
    const lyricSeed = Math.max(0, Number(o.lyricSeed) || 0);
    const barQL = BAR_QL[meter];
    const totalQL = barQL * bars;
    const sc = SCALE[mode];
    const tonicMidi = 60 + tonic;

    const rng = mulberry32(hashStr([seed, title, genre, mood, mode, tonic, meter, bpm, bars, 'v1'].join('|')));

    function degRootPc(deg) { return (tonic + sc[((deg - 1) % 7 + 7) % 7]) % 12; }

    // ── 1) 코드 진행 (4마디 블록 = A/B 번갈아, 마지막 두 마디 V→I 종지) ──
    const progPool = mode === 'major' ? G.pmaj : G.pmin;
    const pA = pick(rng, progPool);
    let pB = pick(rng, progPool);
    for (let k = 0; k < 6 && pB === pA && progPool.length > 1; k++) pB = pick(rng, progPool);

    function colorChord(deg, q) {
      if (q === 'sus4') return q;
      const want7 = Math.max(G.seventh || 0, M.seventh || 0);
      const r = rng();
      if (q === 'maj') {
        if (want7 >= 0.7) return (deg === 1 ? 'maj7' : 'maj7');
        if (want7 >= 0.35 && r < want7 * 0.6) return deg === 1 ? 'maj7' : (r < 0.4 ? 'add9' : 'maj7');
        if (want7 >= 0.2 && r < 0.16) return 'add9';
        return 'maj';
      }
      if (q === 'min') {
        if (want7 >= 0.45 && r < want7) return 'min7';
        return 'min';
      }
      if (q === 'dom7') return 'dom7';
      if (q === 'maj7') return 'maj7';
      if (q === 'min7') return 'min7';
      return q;
    }

    const chords = [];
    const blocks = Math.ceil(bars / 4);
    for (let b = 0; b < bars; b++) {
      const blk = Math.floor(b / 4);
      const progId = (blk % 2 === 0) ? pA : pB;
      const prog = PROGS[progId];
      const h = b % 4;
      let deg = prog.degs[h % prog.degs.length][0];
      let q = prog.degs[h % prog.degs.length][1];
      if (bars >= 8 && b === bars - 2) { deg = 5; q = 'maj'; }         // 도미넌트
      if (b === bars - 1) { deg = 1; q = mode === 'major' ? 'maj' : 'min'; } // 토닉 종지
      const cq = colorChord(deg, q);
      chords.push({ bar: b, t: b * barQL, d: barQL, deg: deg, q: cq, progId: progId, rootPc: degRootPc(deg) });
    }

    // ── 2) 멜로디 범위·음계 음 목록 ──
    const regShift = M.reg * 2;
    const lo = G.range[0] + regShift, hi = G.range[1] + regShift;
    const allowed = [];
    for (let d = -7; d <= 21; d++) {
      const m = degreeToMidi(d, tonicMidi, mode);
      if (m >= lo && m <= hi) allowed.push(d);
    }
    const minDeg = allowed[0], maxDeg = allowed[allowed.length - 1];
    const centerDeg = allowed[Math.floor(allowed.length * 0.42)];
    function degMidi(d) { return degreeToMidi(d, tonicMidi, mode); }
    function degPc(d) { return ((degMidi(d) % 12) + 12) % 12; }
    function chordPcSet(chord) { return chordPcs(chord.rootPc, chord.q); }
    function chordDegs(chord) {
      const pcs = chordPcSet(chord);
      const out = [];
      for (let i = 0; i < allowed.length; i++) if (pcs.indexOf(degPc(allowed[i])) >= 0) out.push(allowed[i]);
      return out;
    }
    function nearestOf(list, target) {
      let best = list[0], bd = 1e9;
      for (let i = 0; i < list.length; i++) {
        const dd = Math.abs(list[i] - target);
        const md = Math.abs(degMidi(list[i]) - degMidi(target));
        const score = dd + md * 0.01;
        if (score < bd) { bd = score; best = list[i]; }
      }
      return best;
    }
    function snapChord(deg, chord, target) {
      const cd = chordDegs(chord);
      if (!cd.length) return clamp(deg, minDeg, maxDeg);
      return nearestOf(cd, target == null ? deg : target);
    }
    // 후보들 중 (목표에 가깝고 · 앞 음에서 9반음 이내) 인 음 선택
    function chooseCand(cands, target, prevD) {
      if (!cands.length) return null;
      let best = cands[0], bs = 1e9;
      for (let i = 0; i < cands.length; i++) {
        const d = cands[i];
        const md = prevD == null ? 0 : Math.abs(degMidi(d) - degMidi(prevD));
        let sc = Math.abs(d - target) + (md > 9 ? 60 + md * 2 : 0);
        if (sc < bs) { bs = sc; best = d; }
      }
      return best;
    }
    function anchorFor(chord, target) {
      const cd = chordDegs(chord);
      if (!cd.length) return clamp(Math.round(target), minDeg, maxDeg);
      return nearestOf(cd, clamp(Math.round(target), minDeg, maxDeg));
    }

    // ── 3) 리듬 템플릿 가중치 ──
    const dens = clamp((G.dens || 0.45) + M.dens, 0.12, 0.92);
    const weights = {
      sparse: Math.max(0.25, 1.5 - dens * 1.55),
      mid: 1.0,
      dense: Math.max(0.15, dens * 1.9 - 0.1),
      sync: Math.max(0.05, (G.sync || 0.1) * 0.9 + (M.sync || 0) * 1.15),
      rest: Math.max(0.08, 0.34 - dens * 0.22)
    };
    function chooseTpl(forceCad) {
      let pool = TPL[meter];
      if (forceCad) pool = pool.filter(function (t) { return t.cad; });
      if (!pool.length) pool = TPL[meter];
      return wpick(rng, pool, pool.map(function (t) { return weights[t.cls] || 0.5; }));
    }

    function biasAt(shape, pos) {
      switch (shape) {
        case 'arch': return pos < 0.38 ? 0.6 : pos < 0.62 ? 0.0 : -0.55;
        case 'ascend': return 0.45;
        case 'descend': return -0.45;
        case 'wave': return Math.sin(pos * Math.PI * 2) * 0.65;
        case 'valley': return pos < 0.45 ? -0.5 : 0.5;
        default: return 0;
      }
    }
    const STEP_OPTS = [-3, -2, -1, 0, 1, 2, 3];
    function pickStep(bias, leap) {
      const base = [0.14 * leap, 1.2, 3.0, 0.35, 3.0, 1.2, 0.14 * leap];
      const w = base.map(function (wi, i) {
        const s = STEP_OPTS[i];
        return s === 0 ? wi : wi * Math.max(0.12, 1 + bias * s * 0.7);
      });
      return wpick(rng, STEP_OPTS, w);
    }

    function isStrong(bar, beat, mtr) {
      if (mtr === '4/4') return beat < 1e-6 || Math.abs(beat - 2) < 1e-6;
      if (mtr === '3/4') return beat < 1e-6;
      return beat < 1e-6 || Math.abs(beat - 1.5) < 1e-6;
    }

    // 한 프레이즈(2마디) 음 생성
    function genPhrase(b0, tplA, tplB, opt) {
      const slots = [];
      for (let j = 0; j < 2; j++) {
        const b = b0 + j, tpl = j === 0 ? tplA : tplB;
        let t = b * barQL;
        for (let k = 0; k < tpl.t.length; k++) {
          const v = tpl.t[k], dur = Math.abs(v);
          slots.push({ t: t, d: dur, rest: v < 0, bar: b, beat: t - b * barQL });
          t += dur;
        }
      }
      const noteCount = slots.filter(function (s) { return !s.rest; }).length;
      const events = [];
      const noteDegs = [];
      let prevDeg = null, prevMidi = null;
      let k = 0;
      const shape = opt.shape || 'arch';
      for (let s = 0; s < slots.length; s++) {
        const sl = slots[s];
        if (sl.rest) { events.push({ t: sl.t, d: sl.d, m: null, ly: '' }); continue; }
        const chord = chords[sl.bar];
        const strong = isStrong(sl.bar, sl.beat, meter);
        const isLast = k === noteCount - 1;
        const pos = noteCount > 1 ? k / (noteCount - 1) : 0.5;
        let deg;
        if (k === 0) {
          deg = opt.startDeg != null ? opt.startDeg : anchorFor(chord, centerDeg);
        } else if (opt.steps && opt.steps[k] != null) {
          deg = prevDeg + opt.steps[k];
        } else {
          deg = prevDeg + pickStep(biasAt(shape, pos) + (opt.biasAdd || 0), M.leap);
        }
        // 범위 안으로 (넘치면 반사)
        if (deg > maxDeg) deg = maxDeg - (deg - maxDeg);
        if (deg < minDeg) deg = minDeg + (minDeg - deg);
        deg = clamp(deg, minDeg, maxDeg);
        // 강박·긴 음: 코드톤으로
        const snapP = strong ? 0.84 : sl.d >= 1.5 ? 0.62 : 0.18;
        if (!isLast && rng() < snapP) deg = snapChord(deg, chord, deg);
        // 같은 음 3연속 방지
        if (noteDegs.length >= 2 && noteDegs[noteDegs.length - 1] === deg && noteDegs[noteDegs.length - 2] === deg) {
          const alt = deg + (rng() < 0.5 ? 1 : -1);
          if (alt >= minDeg && alt <= maxDeg) deg = alt;
        }
        // 프레이즈 첫 음: 앞 프레이즈 끝 음에서 너무 멀지 않게
        if (k === 0 && opt.prevEndDeg != null) {
          const md0 = Math.abs(degMidi(deg) - degMidi(opt.prevEndDeg));
          if (md0 > 9) {
            const folds = [deg - 7, deg + 7].filter(function (d) { return d >= minDeg && d <= maxDeg; });
            folds.sort(function (a, b) { return Math.abs(degMidi(a) - degMidi(opt.prevEndDeg)) - Math.abs(degMidi(b) - degMidi(opt.prevEndDeg)); });
            if (folds.length && Math.abs(degMidi(folds[0]) - degMidi(opt.prevEndDeg)) <= 9) deg = folds[0];
            else {
              const near = chordDegs(chord).filter(function (d) { return Math.abs(degMidi(d) - degMidi(opt.prevEndDeg)) <= 7; });
              if (near.length) deg = nearestOf(near, deg);
              else deg = clamp(opt.prevEndDeg + (deg > opt.prevEndDeg ? 1 : -1), minDeg, maxDeg);
            }
          }
        }
        // 프레이즈 끝: 종지음
        if (isLast) {
          if (opt.cadence === 'tonic') {
            const tonDegs = allowed.filter(function (d) { return degPc(d) === tonic; });
            if (tonDegs.length) deg = chooseCand(tonDegs, deg, prevDeg);
          } else if (opt.cadence !== 'none') {
            const cd = chordDegs(chord);
            if (cd.length) deg = chooseCand(cd, deg, prevDeg);
          }
        }
        // 큰 도약 제한 (최대 장6도 = 9반음)
        if (prevDeg != null) {
          let md = degMidi(deg) - degMidi(prevDeg);
          if (Math.abs(md) > 9) {
            const folds = [deg - 7, deg + 7].filter(function (d) { return d >= minDeg && d <= maxDeg; });
            folds.sort(function (a, b) { return Math.abs(degMidi(a) - degMidi(prevDeg)) - Math.abs(degMidi(b) - degMidi(prevDeg)); });
            if (folds.length && Math.abs(degMidi(folds[0]) - degMidi(prevDeg)) <= 9) deg = folds[0];
            else {
              const near = allowed.filter(function (d) { return Math.abs(degMidi(d) - degMidi(prevDeg)) <= 9; });
              deg = near.length ? nearestOf(near, deg) : clamp(deg, minDeg, maxDeg);
            }
          }
        }
        noteDegs.push(deg);
        events.push({ t: sl.t, d: sl.d, m: degMidi(deg), ly: '' });
        prevDeg = deg; prevMidi = degMidi(deg);
        k++;
      }
      const steps = [null];
      for (let i = 1; i < noteDegs.length; i++) steps.push(noteDegs[i] - noteDegs[i - 1]);
      return { events: events, steps: steps, noteDegs: noteDegs };
    }

    // ── 4) 프레이즈 구조: A(주제) → A'(변주) → B(대조) → A''(종지) 반복 ──
    const phrases = bars / 2;
    const melody = [];
    let motif = null;
    let prevEndDeg = null;
    const shapes = M.shapes || ['arch', 'wave'];

    for (let p = 0; p < phrases; p++) {
      const b0 = p * 2;
      const phase = p % 4;
      const isFinal = p === phrases - 1;
      const cadence = isFinal ? 'tonic' : 'chord';
      let tplA, tplB, opt, res;

      if (p === 0 || phase === 2) {
        // 자유 프레이즈 (p===0 은 주제 motif)
        const shape = p === 0 ? shapes[0] : pick(rng, shapes);
        tplA = chooseTpl(false);
        tplB = chooseTpl(isFinal || rng() < 0.75);
        const anchorChord = chords[b0];
        const startDeg = anchorFor(anchorChord, centerDeg + (phase === 2 ? 2 : 0));
        opt = { shape: shape, startDeg: startDeg, cadence: cadence, prevEndDeg: prevEndDeg };
        res = genPhrase(b0, tplA, tplB, opt);
        if (p === 0) motif = { tplA: tplA, tplB: tplB, steps: res.steps, startDeg: res.noteDegs[0], shape: shape, rootDeg: chords[b0].deg };
      } else {
        // 주제 변주 (모티프 리듬 그대로 + 음정 도식 이동)
        tplA = motif.tplA;
        tplB = (isFinal && !motif.tplB.cad) ? chooseTpl(true) : motif.tplB;
        if (isFinal && !tplB.cad) tplB = chooseTpl(true);
        const steps = motif.steps.slice();
        for (let i = 2; i < steps.length - 1; i++) {
          if (rng() < 0.22) {
            const nv = steps[i] + (rng() < 0.5 ? 1 : -1);
            if (Math.abs(nv) <= 3) steps[i] = nv;
          }
        }
        let shift = chords[b0].deg - motif.rootDeg;
        if (shift > 3) shift -= 7; if (shift < -3) shift += 7;
        const startDeg = anchorFor(chords[b0], motif.startDeg + shift);
        opt = { shape: motif.shape, startDeg: startDeg, steps: steps, cadence: cadence, prevEndDeg: prevEndDeg };
        res = genPhrase(b0, tplA, tplB, opt);
      }
      if (res.noteDegs.length) prevEndDeg = res.noteDegs[res.noteDegs.length - 1];
      for (let i = 0; i < res.events.length; i++) melody.push(res.events[i]);
    }
    melody.sort(function (a, b) { return a.t - b.t; });

    const piece = {
      title: title || '무제',
      genre: genre, mood: mood, mode: mode, keyRoot: tonic,
      meter: meter, bpm: bpm, bars: bars, seed: seed, seedStr: seedStr(seed),
      inst: o.inst && US_AUDIO_INSTS.indexOf(o.inst) >= 0 ? o.inst : G.inst,
      accomp: G.accomp, swing: G.swing || 0,
      melody: melody, chords: chords,
      lyricLang: lyricLang, lyricStyle: lyricStyle, lyricSeed: lyricSeed,
      transpose: 0, version: 1
    };
    if (US.Lyrics) US.Lyrics.assign(piece);
    return piece;
  }

  const US_AUDIO_INSTS = ['piano', 'guitar', 'musicbox', 'strings', 'epiano'];

  // 가사만 새로 쓰기 (멜로디·코드 유지, lyricSeed 변경)
  function rewriteLyrics(piece) {
    piece.lyricSeed = Math.floor(Math.random() * 1000000);
    US.Lyrics.assign(piece);
    return piece;
  }

  US.Composer = {
    GENRES: GENRES, GENRE_ORDER: GENRE_ORDER,
    MOODS: MOODS, MOOD_ORDER: MOOD_ORDER,
    PROGS: PROGS, TPL: TPL, BAR_QL: BAR_QL,
    INSTRUMENTS: [
      { id: 'piano', ko: '그랜드 피아노', en: 'Grand Piano', ja: 'グランドピアノ', icon: '🎹' },
      { id: 'guitar', ko: '어쿠스틱 기타', en: 'Acoustic Guitar', ja: 'アコースティックギター', icon: '🎸' },
      { id: 'musicbox', ko: '오르골', en: 'Music Box', ja: 'オルゴール', icon: '✨' },
      { id: 'strings', ko: '스트링 패드', en: 'String Pad', ja: 'ストリングス', icon: '🎻' },
      { id: 'epiano', ko: '일렉 피아노', en: 'Electric Piano', ja: 'エレピ', icon: '🎶' }
    ],
    compose: compose,
    rewriteLyrics: rewriteLyrics,
    defaultBpm: defaultBpm,
    seedStr: seedStr,
    hashStr: hashStr,
    mulberry32: mulberry32
  };
})(window.US);
