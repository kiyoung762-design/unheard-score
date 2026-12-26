const US = window.US;
const {GENRES, GENRE_ORDER, MOODS, MOOD_ORDER, PROGS} = US.Composer;
const out = [];
out.push('genres '+GENRE_ORDER.length+' progs '+Object.keys(PROGS).length+' moods '+MOOD_ORDER.length);
let bad=[];
for (const g of GENRE_ORDER){ const G=GENRES[g]; [...G.pmaj,...G.pmin].forEach(id=>{ if(!PROGS[id]) bad.push(g+':'+id); }); }
out.push('bad prog refs '+JSON.stringify(bad));
let fails=[]; let total=0, lyCover=0, strongCt=0, strongTot=0, maxLeap=0, notesCt=0, dash=0, exact=0;
const t0=Date.now();
for (const g of GENRE_ORDER){ for (const m of MOOD_ORDER){ for (const mode of ['major','minor']){ for (const meter of GENRES[g].meters){
  for (const key of [0,4,9]) {
    const bars = [8,16,24,32][(total+key)%4];
    const p = US.Composer.compose({title:'새벽 5시의 골목', genre:g, mood:m, mode, keyRoot:key, meter, bpm: null, bars, seed: 1000+total, lyricLang:'ko', lyricStyle:'auto'});
    total++;
    const barQL = US.Composer.BAR_QL[meter];
    for (let b=0;b<p.bars;b++){
      const evs = p.melody.filter(e=> e.t>= b*barQL-1e-6 && e.t < (b+1)*barQL-1e-6);
      let t=b*barQL; let sum=0;
      for (const e of evs){ if (Math.abs(e.t - t) > 1e-6) { fails.push(['gap',g,m,mode,meter,b,e.t,t]); break;} t+=e.d; sum+=e.d; }
      if (evs.length===0) fails.push(['emptybar',g,m,mode,meter,b]);
      if (Math.abs(t-(b+1)*barQL)>1e-6) fails.push(['barsum',g,m,mode,meter,b,t]);
      const chord = p.chords[b]; const pcs = US.Theory.chordPcs(chord.rootPc, chord.q);
      for (const e of evs){ if (e.m==null) continue; notesCt++;
        const pc = ((e.m%12)+12)%12;
        const beat = e.t - b*barQL;
        const strong = meter==='4/4' ? (beat<1e-6||Math.abs(beat-2)<1e-6) : meter==='3/4' ? beat<1e-6 : (beat<1e-6||Math.abs(beat-1.5)<1e-6);
        if (strong){ strongTot++; if (pcs.includes(pc)) strongCt++; }
      }
    }
    const noteEvs = p.melody.filter(e=>e.m!=null);
    for (let i=1;i<noteEvs.length;i++){ const d=Math.abs(noteEvs[i].m-noteEvs[i-1].m); if(d>maxLeap) maxLeap=d; if (d>12) fails.push(['leap',g,m,mode,meter,d]); }
    for (const e of p.melody){ if (e.m==null) { if (e.ly) fails.push(['restly',g,m]); continue; }
      if (!e.ly) fails.push(['noly', g, m, mode, meter, e.t]); else { lyCover++; if (e.ly==='–') dash++; else exact++; }
    }
    if (!p.chords.every(c=> c.rootPc>=0 && c.rootPc<12)) fails.push(['chord',g]);
  }
}}}}
out.push('tested pieces '+total+' in '+(Date.now()-t0)+'ms notes '+notesCt+' maxLeap '+maxLeap);
out.push('strong chord-tone % '+(100*strongCt/strongTot).toFixed(1)+' lyric coverage '+(100*lyCover/notesCt).toFixed(1)+'% exact '+exact+' dash '+dash);
out.push('fails '+fails.length+' '+JSON.stringify(fails.slice(0,8)));
const p = US.Composer.compose({title:'새벽 5시의 골목', genre:'ballad', mood:'tender', mode:'major', keyRoot:0, meter:'4/4', bpm:78, bars:8, seed:4821, lyricLang:'ko'});
out.push(p.seedStr+' '+p.title+' inst '+p.inst);
out.push('chords '+p.chords.map(c=> US.Theory.chordName(c.rootPc, c.q, US.Theory.keySpelling(0,'major'))+'('+c.deg+c.progId+')').join(' '));
const sp = US.Theory.keySpelling(0,'major');
let line='';
for (const e of p.melody){ if (e.m==null) line += ' [rest'+e.d+'] '; else line += ' '+US.Theory.midiName(e.m, sp)+'('+e.d+')“'+e.ly+'”'; if (Math.abs((e.t+e.d)%4)<1e-6 && e.t+e.d>0) line+=' |'; }
out.push(line);
const p2 = US.Composer.compose({title:'새벽 5시의 골목', genre:'ballad', mood:'tender', mode:'major', keyRoot:0, meter:'4/4', bpm:78, bars:8, seed:4821, lyricLang:'ko'});
out.push('deterministic '+ (JSON.stringify(p.melody)===JSON.stringify(p2.melody)));
const before = JSON.stringify(p.melody.map(e=>e.m));
US.Composer.rewriteLyrics(p);
out.push('rewrite keeps melody '+(before===JSON.stringify(p.melody.map(e=>e.m)))+' lyricsChanged '+ (JSON.stringify(p.melody.map(e=>e.ly))!==JSON.stringify(p2.melody.map(e=>e.ly))));
for (const lang of ['ko','en','ja']) for (const style of US.Lyrics.STYLES){
  const bank = US.Lyrics.BANKS[lang][style];
  let exacts=[]; let bads=[];
  for (let N=3; N<=20; N++){
    const rng = US.Composer.mulberry32(N*77+lang.length);
    let ex=0, hold=0, lenbad=0;
    for (let k=0;k<30;k++){ const line=US.Lyrics.genLine(bank,N,rng,null); if (line.length!==N) lenbad++; if (line.includes('–')) hold++; else ex++; }
    exacts.push(N+':'+ex+'/'+hold+(lenbad?'!':''));
  }
  out.push(lang+' '+style+' exact/hold '+exacts.join(' '));
}
return out.join('\n');
