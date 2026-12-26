/* 세상에 없는 악보 — 「세상에 없는 가사」 생성 엔진 (KO / EN / JA · 음절-음표 매칭) */
window.US = window.US || {};
(function (US) {
  'use strict';

  // ── 가사 스타일 4종: poetic(서정시) · love(사랑) · comfort(위로) · dream(꿈) ──
  const BANKS = {
    ko: {
      poetic: {
        open: [['지금'], ['아직'], ['어느'], ['그날'], ['오늘도'], ['조용히'], ['멀리서'], ['바람이'], ['별빛이'], ['시간이'], ['한참을'], ['아무도'], ['문득'], ['여전히'], ['우리는'], ['새벽이']],
        image: [['골목을'], ['별빛을'], ['너의', '손을'], ['오래된', '꿈을'], ['작은', '창문을'], ['밤하늘을'], ['그리움을'], ['기억의', '조각을'], ['낯선', '거리를'], ['붉은', '노을을'], ['첫눈을'], ['빈', '의자를'], ['우리의', '밤을'], ['길', '위의', '그림자를'], ['잔잔한', '파도를'], ['오래된', '편지를'], ['입가에', '맴도는'], ['잊지', '못할'], ['푸른', '새벽을'], ['작은', '불빛을']],
        end: [['걸어요'], ['그려요'], ['기다려요'], ['불러봐요'], ['안고', '싶어'], ['놓지', '않아'], ['떠올려요'], ['지켜봐요'], ['남겨둘게'], ['흘려보내'], ['접어둬요'], ['따라가요'], ['새겨요'], ['머물러요'], ['감싸안아'], ['노래해요']],
        filler: ['그', '또', '늘', '한', '저']
      },
      love: {
        open: [['그대가'], ['내가'], ['우리는'], ['오늘도'], ['한밤중에'], ['처음처럼'], ['다시', '한번'], ['조용히'], ['눈을', '감으면'], ['우리', '둘이'], ['어느새'], ['그대', '곁에']],
        image: [['내', '손을'], ['그대의', '눈을'], ['우리의', '밤을'], ['사랑이란', '말을'], ['따뜻한', '품을'], ['작은', '약속을'], ['너의', '이름을'], ['첫', '만남을'], ['겨울의', '거리를'], ['별빛', '아래를'], ['우리의', '계절을'], ['한', '줄의', '편지를'], ['떨리는', '마음을'], ['깊어진', '눈빛을']],
        end: [['잡고', '싶어'], ['안아줄게'], ['불러볼게'], ['기다릴게'], ['고백할게'], ['지켜줄게'], ['웃어줄게'], ['쓰여', '있어'], ['머물게', '해'], ['새겨둘게'], ['속삭일게'], ['약속할게']],
        filler: ['그', '늘', '더', '꼭', '한']
      },
      comfort: {
        open: [['괜찮아'], ['오늘도'], ['힘든', '날엔'], ['잠시만'], ['천천히'], ['너의', '곁에'], ['아무', '말', '없이'], ['꼭', '안아줄게'], ['힘내라는', '말'], ['그냥', '쉬어도', '돼']],
        image: [['그', '마음을'], ['지친', '어깨를'], ['흘린', '눈물을'], ['긴긴', '밤을'], ['서툰', '하루를'], ['작은', '숨을'], ['무거운', '짐을'], ['남겨진', '자리를'], ['슬픈', '이야기를'], ['식지', '않은', '차를'], ['흐트러진', '마음을'], ['말하지', '못한', '그리움을']],
        end: [['안아줄게'], ['기대도', '돼'], ['쉬어가자'], ['내려놓아'], ['웃어보자'], ['괜찮을', '거야'], ['잘될', '거야'], ['지나갈', '거야'], ['손잡아줄게'], ['편히', '쉬어'], ['다시', '일어서'], ['빛이', '보여']],
        filler: ['그', '또', '한', '늘', '저']
      },
      dream: {
        open: [['어느', '밤에'], ['꿈속에서'], ['저', '하늘', '위로'], ['멀리', '멀리'], ['은하수', '건너'], ['잠든', '사이에'], ['바람을', '타고'], ['빛을', '따라서'], ['구름', '위에서'], ['별을', '세다가']],
        image: [['별빛을'], ['구름', '위를'], ['우리의', '꿈을'], ['시간', '너머를'], ['푸른', '바다를'], ['작은', '소원을'], ['달빛', '조각을'], ['저', '너머', '세계를'], ['반짝이는', '길을'], ['잊힌', '노래를'], ['흩어진', '별들을'], ['은빛', '물결을']],
        end: [['날아가요'], ['떠오르네'], ['빛나고', '싶어'], ['흘러가요'], ['깨어나지', '않게'], ['닿고', '싶어'], ['소리쳐', '봐요'], ['춤을', '춰요'], ['빛으로', '가요'], ['머물고', '싶어'], ['반짝여요'], ['돌아가요']],
        filler: ['그', '또', '한', '늘', '별']
      }
    },
    en: {
      poetic: {
        open: [['Some', 'times'], ['To', 'night'], ['When', ' the', ' night'], ['In', ' the', ' pale', ' light'], ['Far', ' a', ' way'], ['The', ' wind', ' calls'], ['Soft', ' ly'], ['Once', ' a', ' gain'], ['Si', ' lent', ' streets'], ['Star', ' light', ' falls'], ['All', ' a', ' lone'], ['Here', ' I', ' stand']],
        image: [['the', ' emp', ' ty', ' street'], ['the', ' gold', ' en', ' sky'], ['a', ' thou', ' sand', ' dreams'], ['your', ' gen', ' tle', ' hand'], ['the', ' mid', ' night', ' rain'], ['the', ' old', ' win', ' dow'], ['our', ' fa', ' ded', ' song'], ['the', ' qui', ' et', ' sea'], ['a', ' let', ' ter', ' of', ' spring'], ['the', ' sha', ' dows', ' of', ' time'], ['a', ' lone', ' star'], ['the', ' road', ' home'], ['a', ' thou', ' sand', ' stars'], ['the', ' mel', ' o', ' dy']],
        end: [['I', ' walk', ' a', ' lone'], ['I', ' call', ' your', ' name'], ['I', ' wait', ' for', ' you'], ['I', ' close', ' my', ' eyes'], ['I', ' sing', ' a', ' gain'], ['it', ' fades', ' a', ' way'], ['we', ' drift', ' a', ' part'], ['I', ' hold', ' it', ' close'], ['I', ' keep', ' the', ' light'], ['I', ' won', ' der', ' why'], ['I', ' write', ' it', ' down'], ['we', ' find', ' our', ' way']],
        filler: ['oh', 'oh', 'and', 'so']
      },
      love: {
        open: [['You', ' are'], ['I', ' am'], ['To', ' night'], ['Our', ' hearts'], ['In', ' the', ' dark'], ['Once', ' more'], ['Soft', ' ly'], ['Close', ' to', ' me'], ['When', ' you', ' smile'], ['All', ' night', ' long']],
        image: [['my', ' on', ' ly', ' love'], ['your', ' warm', ' em', ' brace'], ['our', ' end', ' less', ' night'], ['a', ' pro', ' mise', ' true'], ['the', ' words', ' I', ' keep'], ['your', ' hand', ' in', ' mine'], ['the', ' moon', ' a', ' bove'], ['this', ' gen', ' tle', ' song'], ['our', ' sea', ' son', ' of', ' spring'], ['a', ' let', ' ter', ' for', ' you'], ['my', ' qui', ' et', ' heart'], ['the', ' dreams', ' we', ' share']],
        end: [['I', ' hold', ' you', ' close'], ['I', ' call', ' you', ' mine'], ['I', ' sing', ' for', ' you'], ['I', ' wait', ' for', ' you'], ['I', ' fall', ' in', ' love'], ['I', ' prom', ' ise', ' you'], ['you', ' light', ' my', ' way'], ['I', ' need', ' you', ' now'], ['I', ' smile', ' for', ' you'], ['I', ' stay', ' with', ' you']],
        filler: ['oh', 'so', 'and', 'just']
      },
      comfort: {
        open: [['It’s', ' o', ' kay'], ['Some', ' days'], ['To', ' night'], ['Just', ' breathe'], ['Slow', ' ly'], ['By', ' your', ' side'], ['When', ' you', ' fall'], ['You', ' can', ' rest'], ['Take', ' your', ' time'], ['You', ' are', ' not', ' a', ' lone']],
        image: [['the', ' heav', ' y', ' heart'], ['your', ' ti', ' red', ' eyes'], ['the', ' long', ' cold', ' night'], ['your', ' gen', ' tle', ' tears'], ['the', ' qui', ' et', ' pain'], ['your', ' shi', ' ver', ' ing', ' hands'], ['the', ' storm', ' in', ' side'], ['a', ' cup', ' of', ' warm', ' tea'], ['the', ' sun', ' rise', ' a', ' head'], ['your', ' wea', ' ry', ' soul'], ['the', ' weight', ' you', ' hold'], ['the', ' long', ' way', ' home']],
        end: [['I’ll', ' hold', ' you', ' close'], ['you', ' can', ' lean', ' on', ' me'], ['just', ' let', ' it', ' go'], ['we’ll', ' be', ' o', ' kay'], ['rest', ' for', ' a', ' while'], ['I’ll', ' stay', ' with', ' you'], ['it', ' fades', ' a', ' way'], ['the', ' dawn', ' will', ' come'], ['take', ' my', ' hand'], ['bright', ' er', ' days', ' a', ' head']],
        filler: ['oh', 'and', 'so', 'now']
      },
      dream: {
        open: [['One', ' night'], ['In', ' my', ' dream'], ['Up', ' a', ' bove', ' the', ' clouds'], ['Far', ' a', ' way'], ['A', ' cross', ' the', ' stars'], ['While', ' I', ' sleep'], ['On', ' the', ' wind'], ['Through', ' the', ' light'], ['O', ' ver', ' the', ' sea'], ['Count', ' ing', ' stars']],
        image: [['the', ' star', ' light'], ['a', ' sil', ' ver', ' moon'], ['the', ' o', ' cean', ' blue'], ['a', ' thou', ' sand', ' songs'], ['the', ' float', ' ing', ' clouds'], ['a', ' hid', ' den', ' world'], ['a', ' sim', ' ple', ' wish'], ['the', ' shi', ' ning', ' road'], ['a', ' for', ' got', ' ten', ' tune'], ['the', ' gold', ' en', ' sky'], ['the', ' dream', ' we', ' chase'], ['the', ' end', ' less', ' night']],
        end: [['we', ' fly', ' a', ' way'], ['we', ' float', ' a', ' bove'], ['we', ' shine', ' so', ' bright'], ['we', ' fade', ' a', ' way'], ['nev', ' er', ' wake', ' up'], ['we', ' reach', ' the', ' stars'], ['we', ' sing', ' out', ' loud'], ['we', ' dance', ' in', ' light'], ['we', ' stay', ' in', ' dreams'], ['we', ' drift', ' a', ' way']],
        filler: ['oh', 'and', 'so', 'far']
      }
    },
    ja: {
      poetic: {
        open: [['い', 'ま'], ['ま', 'だ'], ['あ', 'の', 'ひ', 'の'], ['い', 'つ', 'も'], ['し', 'ず', 'か', 'に'], ['と', 'お', 'く', 'か', 'ら'], ['か', 'ぜ', 'が'], ['ほ', 'し', 'ぞ', 'ら', 'が'], ['と', 'き', 'が'], ['わ', 'た', 'し', 'た', 'ち', 'は'], ['あ', 'さ', 'の', 'ひ', 'か', 'り'], ['よ', 'る', 'の', 'か', 'な', 'た']],
        image: [['こ', 'の', 'み', 'ち', 'を'], ['ほ', 'し', 'の', 'ひ', 'か', 'り', 'を'], ['あ', 'な', 'た', 'の', 'て', 'を'], ['ふ', 'る', 'い', 'ゆ', 'め', 'を'], ['ち', 'い', 'さ', 'な', 'ま', 'ど', 'を'], ['よ', 'る', 'の', 'そ', 'ら', 'を'], ['な', 'つ', 'か', 'し', 'い', 'う', 'た', 'を'], ['し', 'ろ', 'い', 'ゆ', 'き', 'を'], ['お', 'れ', 'ん', 'じ', 'の', 'か', 'げ', 'を'], ['や', 'さ', 'し', 'い', 'な', 'み', 'を']],
        end: [['あ', 'る', 'き', 'ま', 'す'], ['え', 'が', 'き', 'ま', 'す'], ['ま', 'ち', 'ま', 'す'], ['よ', 'び', 'ま', 'す'], ['だ', 'き', 'し', 'め', 'た', 'い'], ['は', 'な', 'さ', 'な', 'い'], ['お', 'も', 'い', 'だ', 'す'], ['み', 'つ', 'め', 'て', 'い', 'る'], ['の', 'こ', 'し', 'て', 'お', 'く'], ['う', 'た', 'い', 'ま', 'す']],
        filler: ['あ', 'ね', 'よ', 'さ']
      },
      love: {
        open: [['あ', 'な', 'た', 'が'], ['わ', 'た', 'し', 'が'], ['ふ', 'た', 'り', 'は'], ['こ', 'ん', 'や', 'も'], ['は', 'じ', 'め', 'て', 'の'], ['も', 'う', 'い', 'ち', 'ど'], ['し', 'ず', 'か', 'に'], ['め', 'を', 'と', 'じ', 'れ', 'ば']],
        image: [['こ', 'の', 'て', 'を'], ['あ', 'な', 'た', 'の', 'め', 'を'], ['ふ', 'た', 'り', 'の', 'よ', 'る', 'を'], ['あ', 'い', 'の', 'こ', 'と', 'ば', 'を'], ['あ', 'た', 'た', 'か', 'い', 'む', 'ね', 'を'], ['ち', 'い', 'さ', 'な', 'や', 'く', 'そ', 'く', 'を'], ['あ', 'な', 'た', 'の', 'な', 'ま', 'え', 'を'], ['は', 'じ', 'め', 'て', 'の', 'ひ', 'を']],
        end: [['に', 'ぎ', 'り', 'た', 'い'], ['だ', 'き', 'し', 'め', 'る'], ['よ', 'び', 'た', 'い'], ['ま', 'ち', 'ま', 'す'], ['つ', 'た', 'え', 'た', 'い'], ['ま', 'も', 'り', 'た', 'い'], ['わ', 'ら', 'い', 'た', 'い'], ['お', 'も', 'い', 'は', 'あ', 'る']],
        filler: ['あ', 'ね', 'よ', 'さ']
      },
      comfort: {
        open: [['だ', 'い', 'じ', 'ょ', 'う', 'ぶ'], ['こ', 'ん', 'や', 'も'], ['つ', 'ら', 'い', 'ひ', 'は'], ['ち', 'ょ', 'っ', 'と', 'ま', 'で'], ['ゆ', 'っ', 'く', 'り'], ['あ', 'な', 'た', 'の', 'そ', 'ば', 'に'], ['な', 'に', 'も', 'い', 'わ', 'ず'], ['ぎ', 'ゅ', 'っ', 'と', 'だ', 'き', 'し', 'め', 'る']],
        image: [['そ', 'の', 'こ', 'こ', 'ろ', 'を'], ['つ', 'か', 'れ', 'た', 'か', 'た', 'を'], ['こ', 'ぼ', 'れ', 'た', 'な', 'み', 'だ', 'を'], ['な', 'が', 'い', 'よ', 'る', 'を'], ['ふ', 'た', 'し', 'か', 'な', 'ひ', 'を'], ['ち', 'い', 'さ', 'な', 'い', 'き', 'を'], ['お', 'も', 'い', 'し', 'ず', 'を'], ['あ', 'た', 'た', 'か', 'い', 'お', 'ち', 'ゃ', 'を']],
        end: [['だ', 'き', 'し', 'め', 'る'], ['も', 'た', 'れ', 'て', 'い', 'い'], ['や', 'す', 'ん', 'で', 'い', 'こ', 'う'], ['は', 'な', 'し', 'て', 'い', 'い'], ['わ', 'ら', 'っ', 'て', 'み', 'よ', 'う'], ['だ', 'い', 'じ', 'ょ', 'う', 'ぶ'], ['あ', 'さ', 'は', 'く', 'る'], ['て', 'を', 'つ', 'な', 'ご', 'う']],
        filler: ['ね', 'よ', 'さ', 'あ']
      },
      dream: {
        open: [['あ', 'る', 'よ', 'る'], ['ゆ', 'め', 'の', 'な', 'か'], ['あ', 'の', 'そ', 'ら', 'の', 'む', 'こ', 'う'], ['と', 'お', 'く', 'と', 'お', 'く'], ['ぎ', 'ん', 'が', 'を', 'こ', 'え', 'て'], ['ね', 'む', 'る', 'ま', 'に'], ['か', 'ぜ', 'に', 'の', 'っ', 'て'], ['ひ', 'か', 'り', 'を', 'た', 'ど', 'っ', 'て']],
        image: [['ほ', 'し', 'の', 'ひ', 'か', 'り', 'を'], ['く', 'も', 'の', 'う', 'え', 'を'], ['ふ', 'た', 'り', 'の', 'ゆ', 'め', 'を'], ['と', 'き', 'の', 'む', 'こ', 'う', 'を'], ['あ', 'お', 'い', 'う', 'み', 'を'], ['ち', 'い', 'さ', 'な', 'ね', 'が', 'い', 'を'], ['つ', 'き', 'の', 'か', 'け', 'ら', 'を'], ['か', 'え', 'り', 'み', 'ち', 'を']],
        end: [['と', 'ん', 'で', 'い', 'く'], ['う', 'か', 'ん', 'で', 'く', 'る'], ['か', 'が', 'や', 'き', 'た', 'い'], ['な', 'が', 'れ', 'て', 'い', 'く'], ['さ', 'め', 'な', 'い', 'よ', 'う', 'に'], ['と', 'ど', 'き', 'た', 'い'], ['う', 'た', 'い', 'ま', 'す'], ['お', 'ど', 'り', 'ま', 'す']],
        filler: ['あ', 'ね', 'よ', 'さ']
      }
    }
  };

  // 한국어 가사는 낱말을 음절(한 글자) 단위로 쪼개 음표 하나에 한 음절씩 붙인다
  Object.keys(BANKS.ko).forEach(function (style) {
    const b = BANKS.ko[style];
    ['open', 'image', 'end'].forEach(function (key) {
      b[key] = b[key].map(function (words) {
        return [].concat.apply([], words.map(function (w) { return Array.from(String(w).replace(/\s+/g, '')); }));
      });
    });
  });

  const STYLES = ['poetic', 'love', 'comfort', 'dream'];
  const MOOD_STYLE = {
    tender: 'poetic', flutter: 'love', mournful: 'poetic', grand: 'dream', calm: 'comfort',
    upbeat: 'love', dreamy: 'dream', solemn: 'dream', lonely: 'poetic', warm: 'comfort'
  };

  function styleForMood(mood) {
    return MOOD_STYLE[mood] || 'poetic';
  }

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
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  // ── 제목 키워드 → 가사 음절 (첫 프레이즈에 녹여 넣는다) ──
  const KO_PARTICLES = ['으로', '에서', '부터', '까지', '에게', '한테', '처럼', '보다', '의', '에', '를', '을', '이', '가', '은', '는', '도', '로', '와', '과', '만', '아', '야'];
  function koTitleSyllables(title) {
    const out = [];
    String(title || '').split(/\s+/).forEach(function (tok) {
      if (!tok || /[0-9０-９]/.test(tok)) return;
      if (/^[A-Za-z]+$/.test(tok)) return;
      let w = tok.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ]/g, '');
      if (w.length > 1) {
        for (let i = 0; i < KO_PARTICLES.length; i++) {
          const p = KO_PARTICLES[i];
          if (w.length > p.length && w.slice(-p.length) === p) { w = w.slice(0, -p.length); break; }
        }
      }
      for (const ch of w) out.push(ch);
      if (out.length >= 10) return;
    });
    return out.slice(0, 10);
  }
  function enSyllables(word) {
    const w = String(word || '').toLowerCase().replace(/[^a-z']/g, '');
    if (!w) return [];
    const m = w.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]*$|[^aeiouy](?=[^aeiouy]))?/g);
    let parts = m && m.length ? m : [w];
    parts = parts.filter(Boolean);
    return parts.map(function (p, i) { return i < parts.length - 1 ? p + '-' : p; });
  }
  function enTitleSyllables(title) {
    let out = [];
    String(title || '').split(/\s+/).forEach(function (tok) {
      if (!/[A-Za-z]/.test(tok)) return;
      out = out.concat(enSyllables(tok));
    });
    return out.slice(0, 10);
  }
  const JA_SMALL = ['ゃ', 'ゅ', 'ょ', 'っ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ'];
  function jaTitleSyllables(title) {
    const out = [];
    for (const raw of Array.from(String(title || '').replace(/[\s　]+/g, ''))) {
      if (!/[\u3040-\u30ff\u4e00-\u9faf]/.test(raw)) continue;
      if (JA_SMALL.indexOf(raw) >= 0 && out.length) out[out.length - 1] += raw;
      else out.push(raw);
      if (out.length >= 10) break;
    }
    return out;
  }
  function titleSyllables(title, lang) {
    if (lang === 'en') return enTitleSyllables(title);
    if (lang === 'ja') return jaTitleSyllables(title);
    return koTitleSyllables(title);
  }

  // 한 프레이즈(목표 음절 수 N)에 정확히 맞는 가사 한 줄 생성
  function genLine(bank, N, rng, titleSyls) {
    if (N <= 0) return [];
    let bestUnder = null, bestOver = null;
    if (titleSyls && titleSyls.length) {
      const ts = titleSyls.slice();
      if (ts.length === N) return ts;
      if (ts.length < N) {
        const need = N - ts.length;
        const ends = bank.end.filter(function (e) { return e.length === need; });
        if (ends.length) return ts.concat(pick(rng, ends));
        const fillers = bank.filler || [];
        for (let f = 0; f < 3; f++) {
          const fl = pick(rng, fillers);
          const e2 = bank.end.filter(function (e) { return e.length === need - 1; });
          if (e2.length) return ts.concat([fl], pick(rng, e2));
        }
        if (need >= 4) {
          const imgs = bank.image.filter(function (im) { return im.length <= need - 2; });
          for (let t2 = 0; t2 < 10 && imgs.length; t2++) {
            const img = pick(rng, imgs);
            const rest = need - img.length;
            const ends2 = bank.end.filter(function (e) { return e.length === rest; });
            if (ends2.length) return ts.concat(img, pick(rng, ends2));
            const r2 = rest - 1;
            const fl2 = pick(rng, fillers);
            const ends3 = bank.end.filter(function (e) { return e.length === r2; });
            if (ends3.length) return ts.concat(img, [fl2], pick(rng, ends3));
          }
        }
        bestUnder = ts.slice();
      } else {
        return ts.slice(0, N);
      }
    }
    for (let k = 0; k < 160; k++) {
      const useTwoImg = N >= 11 && rng() < 0.5;
      const parts = [pick(rng, bank.open), pick(rng, bank.image)];
      if (useTwoImg) parts.push(pick(rng, bank.image));
      parts.push(pick(rng, bank.end));
      const line = [].concat.apply([], parts);
      if (line.length === N) return line;
      if (line.length < N && line.length >= N - 3) {
        if (!bestUnder || line.length > bestUnder.length) bestUnder = line;
      }
      if (line.length > N && line.length <= N + 2) {
        if (!bestOver || line.length < bestOver.length) bestOver = line;
      }
    }
    if (bestUnder) return bestUnder.concat(new Array(N - bestUnder.length).fill('–'));
    if (bestOver) return bestOver.slice(0, N);
    const pool = [].concat(bank.open, bank.end, bank.filler || []);
    const arr = [];
    let guard = 0;
    while (arr.length < N && guard++ < 40) {
      const w = pick(rng, pool);
      for (const s of w) { if (arr.length < N) arr.push(s); }
    }
    while (arr.length < N) arr.push('–');
    return arr;
  }

  function resolveStyle(piece) {
    const st = piece.lyricStyle;
    if (st && st !== 'auto' && STYLES.indexOf(st) >= 0) return st;
    return styleForMood(piece.mood);
  }

  // 악보 전체에 가사 배치 — piece.melody 각 음표의 .ly 에 음절을 붙인다
  function assign(piece) {
    const lang = BANKS[piece.lyricLang] ? piece.lyricLang : 'ko';
    const style = resolveStyle(piece);
    const bank = BANKS[lang][style];
    const barQL = piece.meter === '4/4' ? 4 : 3;
    const phraseBars = 2;
    const phraseQL = barQL * phraseBars;
    const totalQL = barQL * piece.bars;
    const nPhr = Math.ceil(totalQL / phraseQL);
    const rng = mulberry32(hashStr([piece.seed, piece.lyricSeed == null ? 0 : piece.lyricSeed, lang, style, piece.title || ''].join('|')));
    const titleSyls = titleSyllables(piece.title, lang);
    let usedTitle = false;

    // 초기화
    piece.melody.forEach(function (ev) { ev.ly = ev.m == null ? '' : (ev.ly || ''); });

    for (let p = 0; p < nPhr; p++) {
      const t0 = p * phraseQL, t1 = Math.min(totalQL, t0 + phraseQL);
      const idxs = [];
      for (let i = 0; i < piece.melody.length; i++) {
        const ev = piece.melody[i];
        if (ev.m != null && ev.t >= t0 - 1e-6 && ev.t < t1 - 1e-6) idxs.push(i);
      }
      if (!idxs.length) continue;
      const line = genLine(bank, idxs.length, rng, usedTitle ? null : titleSyls);
      if (!usedTitle && titleSyls.length) usedTitle = true;
      for (let k = 0; k < idxs.length; k++) {
        piece.melody[idxs[k]].ly = line[k] != null ? line[k] : '';
      }
    }
    piece.lyricStyleResolved = style;
    return piece;
  }

  // 검증용: 가사 줄 통계
  function stats(piece) {
    const notes = piece.melody.filter(function (e) { return e.m != null; });
    const withLy = notes.filter(function (e) { return e.ly && e.ly.trim(); }).length;
    const syllables = notes.filter(function (e) { return e.ly && e.ly.trim() && e.ly !== '–'; }).length;
    return { notes: notes.length, withLy: withLy, syllables: syllables };
  }

  US.Lyrics = {
    BANKS: BANKS,
    STYLES: STYLES,
    styleForMood: styleForMood,
    resolveStyle: resolveStyle,
    titleSyllables: titleSyllables,
    genLine: genLine,
    assign: assign,
    stats: stats
  };
})(window.US);
