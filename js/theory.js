/* 세상에 없는 악보 — 음악 이론 코어 (음이름·조표·음계·화음) */
window.US = window.US || {};
(function (US) {
  'use strict';

  const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SCALE = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10]
  };
  // 장조 조표 (샵 개수)
  const MAJOR_SHARPS = { 0: 0, 7: 1, 2: 2, 9: 3, 4: 4, 11: 5, 6: 6 };
  const MAJOR_FLATS = { 5: 1, 10: 2, 3: 3, 8: 4, 1: 5 };
  // 조표 임시표가 놓이는 자리 (E4 밑줄 = 0 단계 기준의 온음계 단계)
  const SHARP_STEPS = [8, 5, 9, 6, 3, 7, 4]; // F C G D A E B
  const FLAT_STEPS = [4, 7, 3, 6, 2, 5, 1];  // B E A D G C F

  const CHORD_INTERVALS = {
    maj: [0, 4, 7],
    min: [0, 3, 7],
    dim: [0, 3, 6],
    aug: [0, 4, 8],
    maj7: [0, 4, 7, 11],
    min7: [0, 3, 7, 10],
    dom7: [0, 4, 7, 10],
    m7b5: [0, 3, 6, 10],
    sus4: [0, 5, 7],
    sus2: [0, 2, 7],
    add9: [0, 4, 7, 14],
    six: [0, 4, 7, 9],
    m6: [0, 3, 7, 9],
    maj9: [0, 4, 7, 11, 14],
    min9: [0, 3, 7, 10, 14]
  };
  const CHORD_SUFFIX = {
    maj: '', min: 'm', dim: 'dim', aug: 'aug', maj7: 'maj7', min7: 'm7', dom7: '7',
    m7b5: 'm7♭5', sus4: 'sus4', sus2: 'sus2', add9: 'add9', six: '6', m6: 'm6',
    maj9: 'maj9', min9: 'm9'
  };

  function keySig(tonic, mode) {
    const maj = mode === 'major' ? tonic : (tonic + 3) % 12;
    if (MAJOR_SHARPS.hasOwnProperty(maj)) return { acc: '#', n: MAJOR_SHARPS[maj] };
    return { acc: 'b', n: MAJOR_FLATS[maj] || 0 };
  }

  // 조성에 맞는 7개 음이름 철자 (음계 순서대로)
  function keySpelling(tonic, mode) {
    const sig = keySig(tonic, mode);
    const name = sig.acc === '#' ? SHARP_NAMES[tonic] : FLAT_NAMES[tonic];
    const letter = name[0];
    const startIdx = LETTERS.indexOf(letter);
    const scale = SCALE[mode];
    const out = [];
    for (let i = 0; i < 7; i++) {
      const l = LETTERS[(startIdx + i) % 7];
      const pc = (tonic + scale[i]) % 12;
      let diff = (pc - LETTER_PC[l] + 12) % 12;
      if (diff > 6) diff -= 12;
      out.push({
        letter: l,
        pc: pc,
        alter: diff,
        name: l + (diff === 1 ? '♯' : diff === -1 ? '♭' : '')
      });
    }
    return out;
  }

  // MIDI → 음이름 문자열 (조성 철자 우선)
  function midiName(midi, spelling) {
    const pc = ((midi % 12) + 12) % 12;
    const oct = Math.floor(midi / 12) - 1;
    if (spelling) {
      for (let i = 0; i < spelling.length; i++) {
        if (spelling[i].pc === pc) return spelling[i].name + oct;
      }
      // 임시표가 필요한 반음
      const sig = { C: 0 };
      return (FLAT_NAMES[pc] || SHARP_NAMES[pc]) + oct;
    }
    return SHARP_NAMES[pc] + oct;
  }

  function keyLabel(tonic, mode) {
    const sig = keySig(tonic, mode);
    const name = sig.acc === '#' ? SHARP_NAMES[tonic] : FLAT_NAMES[tonic];
    const suffix = mode === 'major'
      ? { ko: '장조', en: 'Major', ja: '長調' }
      : { ko: '단조', en: 'Minor', ja: '短調' };
    return { name: name, suffix: suffix, full: (lang) => name + ' ' + (suffix[lang] || suffix.en) };
  }

  // 조성·음계 안에서 온음계 단계(0 = tonicMidi) → MIDI
  function degreeToMidi(deg, tonicMidi, mode) {
    const sc = SCALE[mode];
    const oct = Math.floor(deg / 7);
    const idx = ((deg % 7) + 7) % 7;
    return tonicMidi + oct * 12 + sc[idx];
  }

  // 피아노 건반(검은 건반) 판별
  function isBlack(pc) {
    return [1, 3, 6, 8, 10].indexOf(((pc % 12) + 12) % 12) >= 0;
  }

  function chordIntervals(q) {
    return CHORD_INTERVALS[q] || CHORD_INTERVALS.maj;
  }

  function chordPcs(rootPc, q) {
    const r = ((rootPc % 12) + 12) % 12;
    return chordIntervals(q).map(function (i) { return (r + i) % 12; });
  }

  // MIDI 화음 보이싱 (기준 옥타브 이상으로 올림)
  function chordVoicing(rootPc, q, baseMidi) {
    const r = ((rootPc % 12) + 12) % 12;
    const base = baseMidi == null ? 48 : baseMidi;
    const root = base + ((r - (base % 12) + 12) % 12);
    return chordIntervals(q).map(function (i) { return root + i; });
  }

  function chordName(rootPc, q, spelling) {
    const pc = ((rootPc % 12) + 12) % 12;
    let nm = SHARP_NAMES[pc];
    if (spelling) {
      for (let i = 0; i < spelling.length; i++) {
        if (spelling[i].pc === pc) { nm = spelling[i].name; break; }
      }
    }
    return nm + (CHORD_SUFFIX[q] != null ? CHORD_SUFFIX[q] : '');
  }

  // 조표 위치 (SVG 온음계 단계)
  function keySigSteps(tonic, mode) {
    const sig = keySig(tonic, mode);
    const arr = sig.acc === '#' ? SHARP_STEPS : FLAT_STEPS;
    return { acc: sig.acc, steps: arr.slice(0, sig.n), n: sig.n };
  }

  US.Theory = {
    SHARP_NAMES: SHARP_NAMES,
    FLAT_NAMES: FLAT_NAMES,
    SCALE: SCALE,
    keySig: keySig,
    keySpelling: keySpelling,
    midiName: midiName,
    keyLabel: keyLabel,
    degreeToMidi: degreeToMidi,
    isBlack: isBlack,
    chordIntervals: chordIntervals,
    chordPcs: chordPcs,
    chordVoicing: chordVoicing,
    chordName: chordName,
    keySigSteps: keySigSteps
  };
})(window.US);
