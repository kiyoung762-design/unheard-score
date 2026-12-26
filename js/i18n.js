/* 세상에 없는 악보 — KO / EN / JA 다국어 사전 */
window.US = window.US || {};
(function (US) {
  'use strict';

  const D = {
    ko: {
      'brand.pre': '세상에 없는', 'brand.em': '악보',
      'cover.eyebrow': '작곡가의 살롱', 'cover.sub': '1초 자동 작곡 · 직접 음표 찍기 · 세상에 없는 가사',
      'cover.c1': '✨ 1초 자동 작곡', 'cover.c2': '🎼 오선지 직접 편집', 'cover.c3': '🎤 세상에 없는 가사', 'cover.c4': '📄 A4 PDF · MIDI',
      'cover.start': '시작하기', 'cover.note': '100% 무료 · 가입 없음 · 곡은 이 브라우저에만 저장돼요', 'cover.reopen': '표지 다시 보기',
      'tab.compose': '작곡', 'tab.editor': '악보 편집', 'tab.library': '내 악보함',
      'form.section': '곡 만들기', 'form.title': '제목', 'form.titlePh': '예) 새벽 5시의 골목',
      'form.genre': '장르', 'form.mood': '감정 · 분위기', 'form.key': '조성', 'form.modeMajor': '장조', 'form.modeMinor': '단조',
      'form.meter': '박자', 'form.bpm': '템포', 'form.bars': '길이', 'form.barsUnit': '마디',
      'form.auto': '✨ 1초 자동 작곡', 'form.again': '🎲 다른 버전 생성',
      'info.seed': '시드', 'info.time': '약', 'info.len': '길이',
      'stage.instrument': '악기', 'inst.piano': '그랜드 피아노', 'inst.guitar': '어쿠스틱 기타', 'inst.musicbox': '오르골', 'inst.strings': '스트링 패드', 'inst.epiano': '일렉 피아노',
      'btn.play': '재생', 'btn.pause': '일시정지', 'btn.stop': '정지',
      'opt.metronome': '메트로놈', 'opt.accomp': '코드 반주', 'opt.loop': '반복', 'opt.tts': '가이드 리딩',
      'act.rewrite': '가사만 새로 쓰기', 'act.lyrics': '가사 표시', 'act.save': '저장', 'act.share': '공유', 'act.print': 'A4 인쇄 · PDF', 'act.midi': 'MIDI 다운로드',
      'lyric.section': '세상에 없는 가사', 'lyric.lang': '가사 언어', 'lyric.style': '가사 스타일',
      'ls.auto': '감정 따라', 'ls.poetic': '서정시', 'ls.love': '사랑', 'ls.comfort': '위로', 'ls.dream': '꿈',
      'lyric.off.note': '가사를 다시 켜려면 「가사 표시」를 눌러 주세요',
      'editor.section': '직접 찍는 악보', 'editor.palette': '음표 값', 'editor.dotted': '점음표', 'editor.rest': '쉼표',
      'editor.v4': '온음표', 'editor.v2': '2분음표', 'editor.v1': '4분음표', 'editor.v05': '8분음표', 'editor.v025': '16분음표',
      'editor.inputMode': '건반 입력 모드', 'editor.undo': '실행 취소', 'editor.addBar': '+ 마디 추가', 'editor.delBar': '− 마디 삭제',
      'editor.transpose': '조옮김', 'editor.semi': '반음', 'editor.inspector': '선택한 음표', 'editor.noSel': '오선지나 가사를 탭해 음표를 골라 보세요',
      'editor.lyric': '가사', 'editor.lyricPh': '이 음표의 가사', 'editor.delete': '삭제', 'editor.toRest': '쉼표로', 'editor.toNote': '음표로',
      'editor.pitchUp': '반음 ↑', 'editor.pitchDown': '반음 ↓', 'editor.moveLeft': '◀ 앞으로', 'editor.moveRight': '뒤로 ▶',
      'editor.hint': '오선지를 탭하면 음표가 찍히고, 음표를 끌면 옮겨져요. 가사를 탭하면 바로 고칠 수 있어요.',
      'editor.cursorAt': '건반 입력 위치', 'editor.leading': '쉼표',
      'library.section': '내 악보함', 'library.empty': '아직 저장한 악보가 없어요. 작곡한 곡을 「저장」해 보세요.', 'library.load': '불러오기', 'library.delete': '삭제',
      'library.count': '곡', 'library.max': '최대 30곡', 'library.saved': '저장된 악보',
      'toast.saved': '악보함에 저장했어요', 'toast.shared': '공유 링크를 복사했어요', 'toast.sharedFail': '주소창의 링크를 복사해 주세요',
      'toast.rewrote': '가사를 새로 썼어요', 'toast.printHint': '인쇄 창에서 「PDF로 저장」을 고르면 악보 PDF가 완성돼요',
      'toast.midi': 'MIDI 파일을 내려받았어요', 'toast.loaded': '악보를 불러왔어요', 'toast.deleted': '삭제했어요', 'toast.undo': '되돌렸어요',
      'toast.sharedOpened': '공유된 악보를 열었어요', 'toast.lyricsHidden': '가사를 숨겼어요', 'toast.lyricsShown': '가사를 보여줘요',
      'toast.autosaved': '새 악보를 만들었어요 — 시드', 'toast.copied': '복사했어요',
      'score.composer': '다온소프트', 'score.genre': '장르', 'print.footer': 'DAONSOFT · 세상에 없는 악보 (Unheard Score)', 'print.sheet': '악보',
      'score.for': '피아노를 위한', 'score.lyricBy': '작사 · 세상에 없는 가사',
      'mood.tender': '서정적', 'mood.flutter': '설레는', 'mood.mournful': '아련한', 'mood.grand': '웅장한', 'mood.calm': '평온한',
      'mood.upbeat': '신나는', 'mood.dreamy': '몽환적', 'mood.solemn': '비장한', 'mood.lonely': '쓸쓸한', 'mood.warm': '따뜻한',
      'genre.ballad': '발라드', 'genre.newage': '피아노 뉴에이지', 'genre.jazz': '재즈', 'genre.lofi': '로파이', 'genre.waltz': '클래식 왈츠',
      'genre.folk': '어쿠스틱 포크', 'genre.citypop': '시티팝', 'genre.ost': '영화 OST', 'genre.musicbox': '오르골 자장가', 'genre.rock': '록',
      'genre.bossa': '보사노바', 'genre.ambient': '앰비언트',
      'footer': '© DAONSOFT · 세상에 없는 악보 · 곡은 이 브라우저에만 저장돼요',
      'lang.name': 'KO', 'keys.k0': 'C', 'keys.k1': 'D♭', 'keys.k2': 'D', 'keys.k3': 'E♭', 'keys.k4': 'E', 'keys.k5': 'F', 'keys.k6': 'F♯', 'keys.k7': 'G', 'keys.k8': 'A♭', 'keys.k9': 'A', 'keys.k10': 'B♭', 'keys.k11': 'B',
      'live': '재생 중', 'paused': '일시정지됨', 'stopped': '멈춤', 'noLyrics': '가사 없음'
    },
    en: {
      'brand.pre': 'Unheard', 'brand.em': 'Score',
      'cover.eyebrow': "COMPOSER'S SALON", 'cover.sub': 'Compose in one second · Place notes by hand · Lyrics never heard before',
      'cover.c1': '✨ 1-second auto compose', 'cover.c2': '🎼 Interactive staff', 'cover.c3': '🎤 Unheard lyrics', 'cover.c4': '📄 A4 PDF · MIDI',
      'cover.start': 'Begin', 'cover.note': '100% free · No sign-up · Scores stay in this browser', 'cover.reopen': 'Show cover',
      'tab.compose': 'Compose', 'tab.editor': 'Score Editor', 'tab.library': 'My Scores',
      'form.section': 'Create a piece', 'form.title': 'Title', 'form.titlePh': 'e.g. The Alley at 5 A.M.',
      'form.genre': 'Genre', 'form.mood': 'Mood', 'form.key': 'Key', 'form.modeMajor': 'Major', 'form.modeMinor': 'Minor',
      'form.meter': 'Meter', 'form.bpm': 'Tempo', 'form.bars': 'Length', 'form.barsUnit': 'bars',
      'form.auto': '✨ Compose in 1 second', 'form.again': '🎲 Another version',
      'info.seed': 'Seed', 'info.time': 'about', 'info.len': 'Length',
      'stage.instrument': 'Instrument', 'inst.piano': 'Grand Piano', 'inst.guitar': 'Acoustic Guitar', 'inst.musicbox': 'Music Box', 'inst.strings': 'String Pad', 'inst.epiano': 'Electric Piano',
      'btn.play': 'Play', 'btn.pause': 'Pause', 'btn.stop': 'Stop',
      'opt.metronome': 'Metronome', 'opt.accomp': 'Chord accomp.', 'opt.loop': 'Repeat', 'opt.tts': 'Guide reading',
      'act.rewrite': 'Rewrite lyrics only', 'act.lyrics': 'Show lyrics', 'act.save': 'Save', 'act.share': 'Share', 'act.print': 'A4 Print · PDF', 'act.midi': 'Download MIDI',
      'lyric.section': 'Lyrics never heard before', 'lyric.lang': 'Lyric language', 'lyric.style': 'Lyric style',
      'ls.auto': 'Follow mood', 'ls.poetic': 'Poetic', 'ls.love': 'Love', 'ls.comfort': 'Comfort', 'ls.dream': 'Dream',
      'lyric.off.note': 'Turn lyrics back on with "Show lyrics"',
      'editor.section': 'Hand-written score', 'editor.palette': 'Note value', 'editor.dotted': 'Dotted', 'editor.rest': 'Rest',
      'editor.v4': 'Whole', 'editor.v2': 'Half', 'editor.v1': 'Quarter', 'editor.v05': 'Eighth', 'editor.v025': '16th',
      'editor.inputMode': 'Keyboard input mode', 'editor.undo': 'Undo', 'editor.addBar': '+ Add bar', 'editor.delBar': '− Remove bar',
      'editor.transpose': 'Transpose', 'editor.semi': 'semitones', 'editor.inspector': 'Selected note', 'editor.noSel': 'Tap the staff or a lyric to pick a note',
      'editor.lyric': 'Lyric', 'editor.lyricPh': 'Lyric for this note', 'editor.delete': 'Delete', 'editor.toRest': 'Make rest', 'editor.toNote': 'Make note',
      'editor.pitchUp': 'Semitone ↑', 'editor.pitchDown': 'Semitone ↓', 'editor.moveLeft': '◀ Earlier', 'editor.moveRight': 'Later ▶',
      'editor.hint': 'Tap the staff to place a note, drag a note to move it. Tap a lyric to edit it right away.',
      'editor.cursorAt': 'Keyboard input at', 'editor.leading': 'Rest',
      'library.section': 'My Scores', 'library.empty': 'No saved scores yet. Press "Save" on a piece you like.', 'library.load': 'Open', 'library.delete': 'Delete',
      'library.count': 'scores', 'library.max': 'up to 30', 'library.saved': 'Saved scores',
      'toast.saved': 'Saved to My Scores', 'toast.shared': 'Share link copied', 'toast.sharedFail': 'Please copy the link from the address bar',
      'toast.rewrote': 'Lyrics rewritten', 'toast.printHint': 'Choose "Save as PDF" in the print dialog', 'toast.midi': 'MIDI file downloaded',
      'toast.loaded': 'Score opened', 'toast.deleted': 'Deleted', 'toast.undo': 'Undone', 'toast.sharedOpened': 'Opened the shared score',
      'toast.lyricsHidden': 'Lyrics hidden', 'toast.lyricsShown': 'Lyrics shown', 'toast.autosaved': 'New piece composed — seed', 'toast.copied': 'Copied',
      'score.composer': 'DAONSOFT', 'score.genre': 'Genre', 'print.footer': 'DAONSOFT · Unheard Score', 'print.sheet': 'Score',
      'score.for': 'for Piano', 'score.lyricBy': 'Words — Unheard Lyrics',
      'mood.tender': 'Tender', 'mood.flutter': 'Fluttering', 'mood.mournful': 'Wistful', 'mood.grand': 'Grand', 'mood.calm': 'Calm',
      'mood.upbeat': 'Upbeat', 'mood.dreamy': 'Dreamy', 'mood.solemn': 'Solemn', 'mood.lonely': 'Lonely', 'mood.warm': 'Warm',
      'genre.ballad': 'Ballad', 'genre.newage': 'Piano New Age', 'genre.jazz': 'Jazz', 'genre.lofi': 'Lo-fi', 'genre.waltz': 'Classical Waltz',
      'genre.folk': 'Acoustic Folk', 'genre.citypop': 'City Pop', 'genre.ost': 'Cinematic OST', 'genre.musicbox': 'Music Box Lullaby', 'genre.rock': 'Rock',
      'genre.bossa': 'Bossa Nova', 'genre.ambient': 'Ambient',
      'footer': '© DAONSOFT · Unheard Score · Scores are stored in this browser only',
      'lang.name': 'EN', 'keys.k0': 'C', 'keys.k1': 'C♯', 'keys.k2': 'D', 'keys.k3': 'E♭', 'keys.k4': 'E', 'keys.k5': 'F', 'keys.k6': 'F♯', 'keys.k7': 'G', 'keys.k8': 'G♯', 'keys.k9': 'A', 'keys.k10': 'B♭', 'keys.k11': 'B',
      'live': 'Playing', 'paused': 'Paused', 'stopped': 'Stopped', 'noLyrics': 'No lyrics'
    },
    ja: {
      'brand.pre': '世にない', 'brand.em': '楽譜',
      'cover.eyebrow': '作曲家のサロン', 'cover.sub': '1秒で自動作曲 · 音符を手で置く · 世にない歌詞',
      'cover.c1': '✨ 1秒自動作曲', 'cover.c2': '🎼 五線紙を直接編集', 'cover.c3': '🎤 世にない歌詞', 'cover.c4': '📄 A4 PDF · MIDI',
      'cover.start': 'はじめる', 'cover.note': '100%無料 · 登録なし · 曲はこのブラウザにだけ保存', 'cover.reopen': '表紙を開く',
      'tab.compose': '作曲', 'tab.editor': '楽譜編集', 'tab.library': 'マイ楽譜',
      'form.section': '曲をつくる', 'form.title': 'タイトル', 'form.titlePh': '例）夜明け5時の路地',
      'form.genre': 'ジャンル', 'form.mood': '気分 · 雰囲気', 'form.key': '調', 'form.modeMajor': '長調', 'form.modeMinor': '短調',
      'form.meter': '拍子', 'form.bpm': 'テンポ', 'form.bars': '長さ', 'form.barsUnit': '小節',
      'form.auto': '✨ 1秒自動作曲', 'form.again': '🎲 別バージョン',
      'info.seed': 'シード', 'info.time': '約', 'info.len': '長さ',
      'stage.instrument': '楽器', 'inst.piano': 'グランドピアノ', 'inst.guitar': 'アコースティックギター', 'inst.musicbox': 'オルゴール', 'inst.strings': 'ストリングス', 'inst.epiano': 'エレピ',
      'btn.play': '再生', 'btn.pause': '一時停止', 'btn.stop': '停止',
      'opt.metronome': 'メトロノーム', 'opt.accomp': 'コード伴奏', 'opt.loop': 'リピート', 'opt.tts': 'ガイド朗読',
      'act.rewrite': '歌詞だけ書き直す', 'act.lyrics': '歌詞を表示', 'act.save': '保存', 'act.share': '共有', 'act.print': 'A4 印刷 · PDF', 'act.midi': 'MIDIダウンロード',
      'lyric.section': '世にない歌詞', 'lyric.lang': '歌詞の言語', 'lyric.style': '歌詞スタイル',
      'ls.auto': '気分に合わせる', 'ls.poetic': '叙情詩', 'ls.love': '愛', 'ls.comfort': '癒やし', 'ls.dream': '夢',
      'lyric.off.note': '歌詞を再表示するには「歌詞を表示」を押してください',
      'editor.section': '音符を置く', 'editor.palette': '音符の長さ', 'editor.dotted': '付点', 'editor.rest': '休符',
      'editor.v4': '全音符', 'editor.v2': '2分音符', 'editor.v1': '4分音符', 'editor.v05': '8分音符', 'editor.v025': '16分音符',
      'editor.inputMode': '鍵盤入力モード', 'editor.undo': '元に戻す', 'editor.addBar': '+ 小節を追加', 'editor.delBar': '− 小節を削除',
      'editor.transpose': '移調', 'editor.semi': '半音', 'editor.inspector': '選んだ音符', 'editor.noSel': '五線紙か歌詞をタップして音符を選んでください',
      'editor.lyric': '歌詞', 'editor.lyricPh': 'この音符の歌詞', 'editor.delete': '削除', 'editor.toRest': '休符にする', 'editor.toNote': '音符にする',
      'editor.pitchUp': '半音 ↑', 'editor.pitchDown': '半音 ↓', 'editor.moveLeft': '◀ 前へ', 'editor.moveRight': '後ろへ ▶',
      'editor.hint': '五線紙をタップすると音符が置かれ、音符をドラッグすると移動できます。歌詞をタップすればすぐ直せます。',
      'editor.cursorAt': '鍵盤入力の位置', 'editor.leading': '休符',
      'library.section': 'マイ楽譜', 'library.empty': 'まだ保存した楽譜がありません。気に入った曲を「保存」してみてください。', 'library.load': '開く', 'library.delete': '削除',
      'library.count': '曲', 'library.max': '最大30曲', 'library.saved': '保存した楽譜',
      'toast.saved': 'マイ楽譜に保存しました', 'toast.shared': '共有リンクをコピーしました', 'toast.sharedFail': 'アドレスバーのリンクをコピーしてください',
      'toast.rewrote': '歌詞を書き直しました', 'toast.printHint': '印刷ダイアログで「PDFに保存」を選んでください', 'toast.midi': 'MIDIファイルを保存しました',
      'toast.loaded': '楽譜を開きました', 'toast.deleted': '削除しました', 'toast.undo': '元に戻しました', 'toast.sharedOpened': '共有された楽譜を開きました',
      'toast.lyricsHidden': '歌詞を隠しました', 'toast.lyricsShown': '歌詞を表示します', 'toast.autosaved': '新しい曲を作りました — シード', 'toast.copied': 'コピーしました',
      'score.composer': 'DAONSOFT', 'score.genre': 'ジャンル', 'print.footer': 'DAONSOFT · 世にない楽譜 (Unheard Score)', 'print.sheet': '楽譜',
      'score.for': 'ピアノのために', 'score.lyricBy': '作詞 · 世にない歌詞',
      'mood.tender': '叙情的', 'mood.flutter': 'ときめく', 'mood.mournful': '切ない', 'mood.grand': '壮大', 'mood.calm': '穏やか',
      'mood.upbeat': '弾む', 'mood.dreamy': '幻想的', 'mood.solemn': '荘厳', 'mood.lonely': '孤独', 'mood.warm': 'あたたかい',
      'genre.ballad': 'バラード', 'genre.newage': 'ピアノ・ニューエイジ', 'genre.jazz': 'ジャズ', 'genre.lofi': 'ローファイ', 'genre.waltz': 'クラシック・ワルツ',
      'genre.folk': 'アコースティック・フォーク', 'genre.citypop': 'シティポップ', 'genre.ost': '映画 OST', 'genre.musicbox': 'オルゴール子守唄', 'genre.rock': 'ロック',
      'genre.bossa': 'ボサノバ', 'genre.ambient': 'アンビエント',
      'footer': '© DAONSOFT · 世にない楽譜 · 曲はこのブラウザにだけ保存されます',
      'lang.name': 'JA', 'keys.k0': 'C', 'keys.k1': 'D♭', 'keys.k2': 'D', 'keys.k3': 'E♭', 'keys.k4': 'E', 'keys.k5': 'F', 'keys.k6': 'F♯', 'keys.k7': 'G', 'keys.k8': 'A♭', 'keys.k9': 'A', 'keys.k10': 'B♭', 'keys.k11': 'B',
      'live': '再生中', 'paused': '一時停止', 'stopped': '停止', 'noLyrics': '歌詞なし'
    }
  };

  let lang = 'ko';
  function t(key) {
    const d = D[lang] || D.ko;
    if (d[key] != null) return d[key];
    if (D.ko[key] != null) return D.ko[key];
    return key;
  }
  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(function (el) {
      const k = el.getAttribute('data-i18n');
      el.textContent = t(k);
    });
    root.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    root.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    root.querySelectorAll('[data-i18n-title]').forEach(function (el) { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
    document.documentElement.lang = lang;
  }
  function setLang(l) { if (D[l]) lang = l; }
  function getLang() { return lang; }
  const ORDER = ['ko', 'en', 'ja'];

  US.I18N = { D: D, ORDER: ORDER, t: t, apply: apply, setLang: setLang, getLang: getLang };
})(window.US);
