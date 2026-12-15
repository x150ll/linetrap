/* ---------- audio: CC0 recordings, embedded ---------- */
let AC,sfx,mus,popT=0,popN=0; const BUF={}, MUSBUF={};
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
/* hosted build fetches files; the single-file build carries them inline */
const audioData=(set,dir,k)=>set?Promise.resolve(bytes(set[k])):fetch(`audio/${dir}/${k}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
async function loadSfx(progress){
  const O=window.OfflineAudioContext||window.webkitOfflineAudioContext; if(!O)return;
  const dec=new O(1,1,44100), keys=SFX?Object.keys(SFX):SFXKEYS; let n=0;
  await Promise.all(keys.map(k=>new Promise(res=>{ const done=()=>{progress(++n/keys.length);res()}; audioData(SFX,'sfx',k).then(d=>dec.decodeAudioData(d,b=>{BUF[k]=b;done()},done)).catch(done) })));
}
function volumes(){if(!AC)return;sfx.gain.value=SV.opts.sfx/100;mus.gain.value=SV.opts.music/100*.6}
function initAudio(){
  if(AC){AC.resume();return}
  const C=window.AudioContext||window.webkitAudioContext; if(!C)return;
  AC=new C(); const comp=AC.createDynamicsCompressor(); comp.connect(AC.destination);
  sfx=AC.createGain(); sfx.connect(comp); mus=AC.createGain(); mus.connect(comp); volumes();
}
function play(k,vol=1,rate=1,delay=0){
  if(!AC||!BUF[k])return; const s=AC.createBufferSource(), g=AC.createGain(); s.buffer=BUF[k]; s.playbackRate.value=rate; g.gain.value=vol; s.connect(g); g.connect(sfx); s.start(AC.currentTime+delay);
}
const lastPlay={};
function playT(k,gap,vol,rate){ if(!AC)return; const n=AC.currentTime; if(n-(lastPlay[k]||-9)<gap)return; lastPlay[k]=n; play(k,vol,rate) }
const STEPS=[0,2,4,7,9,12,14,16,19,21,24];
const snd={
  pop(i){ if(!AC)return; const n=AC.currentTime; if(n-popT>.4)popN=0; const t=Math.max(n,popT+.04); if(t>n+.45)return; popT=t; popN++;
    play(['pop1','pop2','pop3'][popN%3],.55,Math.pow(2,STEPS[Math.min(popN+(i>>1),10)]/12),t-n) },
  loop(n){ play('loop',.6,1+Math.min(n,10)*.04); if(n)play('clink',.3,.8) },
  big(){ play('big',.8); play('spark',.5,1,.05) }, huge(){ play('huge',1); play('spark',.7,.8,.08) },
  hurt(){ play('hurt',1) }, die(){ play('die',.9) }, cut(){ playT('cut',.15,.6,1.3) },
  pick(){ playT('pearl',.05,.22,1.5+Math.random()*.5) }, level(){ play('level',.8) }, fuse(){ play('fuse',1); play('spark',.6,1,.1) },
  zap(){ playT('zap',.12,.35,1.2) }, boss(){ play('riser',.6); play('bossdrop',1,1,1.4) }, bossDie(){ play('bossdie',1); play('firework',.6,1,.3) },
  bossAct(){ playT('bossdrop',.8,.35,1.4) }, wave(){ play('wave',.8) }, clink(){ playT('clink',.07,.4,1.4) },
  ui(){ play('ui',.6) }, tab(){ play('tab',.6) }, buy(){ play('buy',.7) }, ach(){ playT('ach',.6,.6) }, alert(){ play('alert',.7) }, error(){ play('error',.5) },
  enter(){ play('enter',.8) }, record(){ play('record',.9) }, heal(){ play('heal',.7) }, item(){ play('item',.8) }, coins(){ play('coins',.7) },
  freeze(){ play('freeze',.9); play('spark',.4,.6) }, pulse(){ play('pulse',1); play('big',.4,1.3) }, vortex(){ play('vortex',.9,.8) }, shot(){ playT('shot',.2,.2,1.8) }
};
let track='', node=null, gainNode=null, wanted='';
function music(name){
  if(!AC||name===wanted)return; wanted=name;
  const swap=buf=>{ if(wanted!==name)return; const t=AC.currentTime;
    if(node){gainNode.gain.setValueAtTime(gainNode.gain.value,t); gainNode.gain.linearRampToValueAtTime(0,t+.8); node.stop(t+.85)}
    node=AC.createBufferSource(); gainNode=AC.createGain(); node.buffer=buf; node.loop=true; gainNode.gain.setValueAtTime(0,t); gainNode.gain.linearRampToValueAtTime(1,t+.9); node.connect(gainNode); gainNode.connect(mus); node.start(); track=name };
  if(MUSBUF[name])swap(MUSBUF[name]); else audioData(MUSIC,'music',name).then(d=>AC.decodeAudioData(d,b=>{ for(const k in MUSBUF)if(k!==track)delete MUSBUF[k]; MUSBUF[name]=b; swap(b) },()=>{})).catch(()=>{wanted=''});
}
function musicTick(){ music(state==='play'||state==='level'||state==='paused' ? (G.boss?'boss':G.mode==='rush'?'rush':'dive') : 'menu') }
