/* ---------- screens ---------- */
const HEART='<path d="M12 21S3 15 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 15 12 21 12 21z"/>';
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tile=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`;
const upSvg=i=>`<svg class="up" viewBox="0 0 512 512" aria-hidden="true">${i}</svg>`;
const SLOTS=6;
const owned=()=>Object.keys(UP).filter(k=>k!=='heart'&&G.up[k]);
const colOf=k=>PAIR[k]?FUSE[PAIR[k]].col:'#ff8fa0';
const partnerOf=k=>PAIR[k]&&FUSE[PAIR[k]].need.find(o=>o!==k);
const badge=(k,l,cls='')=>`<span class="ub ${cls}" style="--c:${colOf(k)}">${upSvg(UP[k].i)}${l===undefined?'':`<i>${l}</i>`}</span>`;
const fbadge=(f,cls='')=>`<span class="ub fz ${cls}" style="--c:${FUSE[f].col}">${upSvg(FUSE[f].i)}</span>`;
/* two dots: how far a power is from the level a fusion needs */
const dots=(l,next)=>`<span class="dots">${[1,2].map(n=>`<i class="${n<=l?'on':n<=next?'new':''}"></i>`).join('')}</span>`;
function recipe(f,lv={},next={}){const F=FUSE[f], side=k=>`<span class="term">${badge(k)}<small>${UP[k].n}</small>${G&&state!=='hub'?dots(lv[k]||0,next[k]||0):''}</span>`;
  return `<span class="eq">${side(F.need[0])}<b class="op">+</b>${side(F.need[1])}<b class="op">=</b><span class="term">${fbadge(f)}<small>${F.n}</small></span></span><small class="fx" style="color:${F.col}">${F.d}</small>`}
function hud(){
  let h; if(G.maxhp>8)h=`<svg viewBox="0 0 24 24">${HEART}</svg><b>${G.hp}/${G.maxhp}</b>`;
  else h=Array.from({length:G.maxhp},(_,i)=>`<svg viewBox="0 0 24 24" class="${i<G.hp?'':'off'}">${HEART}</svg>`).join('');
  if(G.shield)h+=`<svg viewBox="0 0 24 24" class="sh">${ICON.shield}</svg>`; $('hearts').innerHTML=h; $('score').textContent=G.score; buildStrip();
}
function buildStrip(){ const o=owned(); $('build').innerHTML=Array.from({length:SLOTS},(_,i)=>o[i]?badge(o[i],G.up[o[i]]):'<span class="ub empty"></span>').join('')+[...G.fz].map(k=>fbadge(k)).join('') }
function fusedBanner(f){const b=$('banner'), F=FUSE[f]; b.style.setProperty('--c',F.col); b.innerHTML=`${fbadge(f)}<div><b>اندماج: ${F.n}</b><small>${F.d}</small></div>`; b.hidden=false; b.style.animation='none'; void b.offsetWidth; b.style.animation=''; clearTimeout(fusedBanner.t); fusedBanner.t=setTimeout(()=>b.hidden=true,3200)}
function hudTick(){
  const k=Math.min(1,G.xp/G.need), x=$('xp'); x.firstElementChild.style.transform=`scaleX(${k})`; x.classList.toggle('near',k>.8);
  const label=`المستوى ${G.lv}`, pct=Math.floor(k*100)+'%'; if($('xplv').textContent!==label)$('xplv').textContent=label; if($('xppct').textContent!==pct)$('xppct').textContent=pct;
  const t=G.mode==='rush'?mmss(Math.max(0,180-G.t)):''; if($('timer').textContent!==t)$('timer').textContent=t;
  for(const b of $('skills').querySelectorAll('button')){const a=b.dataset.k, v=Math.round(100*(1-clamp(G.cd[a]/ACTIVE[a].cd(),0,1))); if(b._v!==v){b._v=v;b.style.setProperty('--p',v);b.classList.toggle('ready',v===100)}}
}
function show(s){
  state=s; for(const id of ['boot','hub','level','paused','over'])$(id).hidden=s!==id; $('sheet').hidden=true; $('about').hidden=true; if(s!=='play')$('banner').hidden=true; $('toasts').classList.toggle('low',s==='level'||s==='paused'); if(s==='hub'||s==='over'){$('banner').hidden=true; $('coach').hidden=true}
  $('hud').hidden=$('skills').hidden=!(s==='play'||s==='paused'||s==='level'); drawing=false; pid=null; keys.clear();
  if(updateReady&&(s==='hub'||s==='over'))applyUpdate();
}
/* updates: when a new service worker takes over, reload at the next safe screen (never mid-run) */
let updateReady=false, reloading=false;
function applyUpdate(){if(reloading)return; reloading=true; try{location.reload()}catch(e){reloading=false}}
if(PWA&&'serviceWorker' in navigator){
  let had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(!had){had=true;return} updateReady=true; if(state==='hub'||state==='over'||state==='boot')applyUpdate()});
  const check=()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
  setInterval(()=>{if(!document.hidden)check()},30*60*1000);
}
function buildSkills(){
  $('skills').innerHTML=['pulse','frost','vortex'].filter(sk).map(k=>`<button class="act" data-k="${k}" aria-label="${ACTIVE[k].n}"><span>${svg(ICON[k])}</span></button>`).join('');
  for(const b of $('skills').querySelectorAll('button'))b.onpointerdown=e=>{e.preventDefault();cast(b.dataset.k)};
}
function start(){initAudio(); $('toasts').innerHTML=''; $('banner').hidden=true; $('coach').hidden=true; show('play'); newRun(); buildSkills(); hud(); hudTick(); snd.enter(); if(!SV.tut)tutStart()}
/* ---- confirm dialog ---- */
let onYes=null;
function ask(title,text,yes,fn,opt={}){ $('asktitle').textContent=title; $('asktext').textContent=text; $('askyes').textContent=yes; onYes=fn; $('askyes').classList.toggle('danger',!opt.safe); $('askno').hidden=!!opt.info; $('askbox').value=opt.box??''; $('askbox').hidden=opt.box===undefined; $('askbox').readOnly=!!opt.read; $('ask').hidden=false; snd.alert(); $('askno').focus() }
$('askno').onclick=()=>{$('ask').hidden=true;snd.ui()};
$('askyes').onclick=()=>{$('ask').hidden=true;onYes&&onYes()};

/* ---- achievements ---- */
const runStats=()=>{const s=SV.stats; return{...derived(),runs:s.runs,kills:s.kills+G.kills,loops:s.loops+G.loops,bosses:s.bosses+G.bosses,fusions:s.fusions+G.fusions,chests:s.chests+G.chests,items:s.items+G.picked,time:s.time+G.t,
  b0:s.b0+G.bk[0],b1:s.b1+G.bk[1],b2:s.b2+G.bk[2],b3:s.b3+G.bk[3],bestScore:Math.max(s.bestScore,G.score),bestLoop:Math.max(s.bestLoop,G.best),bestTime:Math.max(s.bestTime,G.t),maxCombo:Math.max(s.maxCombo,G.maxCombo),maxLevel:Math.max(s.maxLevel,G.lv),
  rushBest:Math.max(s.rushBest,G.mode==='rush'?G.score:0),bossBest:Math.max(s.bossBest,G.mode==='boss'?G.bosses:0)}};
function checkAch(s){let n=0,last;for(const a of ACH){const [id,name,,key,goal,rw]=a; if(!SV.ach[id]&&s[key]>=goal){SV.ach[id]=1;SV.pearls+=rw;n++;last=a}} if(n){toast(last[1],'+'+last[5]+' لؤلؤة'+(n>1?` و${n-1} غيرها`:''));snd.ach();save()}}

const needFor=lv=>Math.round(8+12*lv+.6*lv*lv);
function levelUp(){
  if(G.pending>0)G.pending--; else {G.xp-=G.need; G.lv++; G.need=needFor(G.lv)}
  const full=owned().length>=SLOTS;
  const pool=Object.keys(UP).filter(k=>k==='heart'?G.up.heart<UP.heart.max&&(G.maxhp<8||G.hp<G.maxhp):G.up[k]<UP[k].max&&(G.up[k]||!full));
  if(!pool.length){heal(G.maxhp);addScore(500);return}
  snd.level(); show('level'); deal(pool); hudTick();
}
function deal(pool){
  const box=$('cards'); box.innerHTML=''; const opened=performance.now(), n=3+sk('fourth');
  $('slots').textContent=`الخانات ${owned().length} من ${SLOTS}`;
  /* owned powers and their partners come up more often so plans can be finished */
  const want=k=>Math.random()+(k==='heart'?-.15:(G.up[k]?.4:0)+(G.up[partnerOf(k)]&&!G.fz.has(PAIR[k])?.45:0));
  const pick=pool.map(k=>[k,want(k)]).sort((a,b)=>b[1]-a[1]).slice(0,n).map(a=>a[0]);
  for(const k of pick){const u=UP[k], l=G.up[k]+1, f=PAIR[k], o=partnerOf(k), made=f&&G.fz.has(f);
    const min=sk('master')?1:2, fusesNow=f&&!made&&(sk('master')?G.up[o]>0&&Math.max(l,G.up[o])>=2:l>=min&&G.up[o]>=min);
    const tag=fusesNow?'يصنع الاندماج الآن':f&&!made&&G.up[o]?'شريكها معك':'';
    const b=document.createElement('button'); b.className='card'+(fusesNow?' now':tag?' near':''); b.style.setProperty('--c',colOf(k));
    b.innerHTML=`${tag?`<span class="tag">${tag}</span>`:''}<span class="head">${badge(k,undefined,'big')}<span class="ct"><b>${u.n}</b><em>${k==='heart'?'فورية':l===1?'جديدة':l===u.max?'المستوى الأقصى':'ترقية إلى '+l}</em><span>${u.d(l)}</span></span></span>${f?(made?`<span class="done-note">${fbadge(f)} ${FUSE[f].n} مفعّل</span>`:recipe(f,{[k]:G.up[k],[o]:G.up[o]},{[k]:l})):''}`;
    b.onclick=()=>{ if(performance.now()-opened<350)return; G.up[k]=l;
      if(k==='heart'){if(G.maxhp<8)G.maxhp++; G.hp=Math.min(G.maxhp,G.hp+1)} if(k==='bubble'&&l===1)G.shield=true;
      snd.ui(); G.inv=Math.max(G.inv,.8); G.trail=[];G.len=0; G.p.tx=G.p.x;G.p.ty=G.p.y; show('play'); fusionCheck(); hud()};
    box.appendChild(b)}
  const r=$('reroll'); r.hidden=G.rerolls<=0; r.textContent=`بدّل الخيارات (${G.rerolls})`; r.onclick=()=>{G.rerolls--;snd.tab();deal(pool)};
}
function pauseRun(){ show('paused'); $('pmini').innerHTML=owned().map(k=>badge(k,G.up[k])).join('')+[...G.fz].map(k=>fbadge(k)).join('') }
/* ---- skills sheet: what you hold, and every recipe ---- */
let sheetTab='mine';
function recipes(){return Object.keys(FUSE).map(f=>{const have=G&&state!=='hub'; return `<div class="panel rc ${have&&G.fz.has(f)?'made':''}">${recipe(f,have?G.up:{})}</div>`}).join('')}
function mine(){
  const o=owned(); let h=o.map(k=>{const u=UP[k], l=G.up[k], f=PAIR[k], p=partnerOf(k), made=G.fz.has(f);
    return `<div class="panel mine" style="--c:${colOf(k)}"><div class="row">${badge(k,l,'big')}<div class="grow"><b>${u.n}</b><small>${u.d(l)}</small>${l<u.max?`<small class="next">المستوى القادم: ${u.d(l+1)}</small>`:'<small class="next">بلغت أقصاها</small>'}</div><div class="num">${l}/${u.max}</div></div>
      <div class="pairline">${made?`${fbadge(f)}<span><b>${FUSE[f].n}</b> مفعّل: ${FUSE[f].d}</span>`:`${badge(p)}<span>مع <b>${UP[p].n}</b>${G.up[p]?' (معك)':''} تصير <b>${FUSE[f].n}</b>: ${FUSE[f].d}</span>`}</div></div>`}).join('');
  if(!o.length)h='<p>لم تأخذ أي قوة بعد. تظهر الاختيارات حين يمتلئ الشريط العلوي.</p>';
  h+=`<p>خانات فارغة: ${SLOTS-o.length} من ${SLOTS}. الاندماج يحتاج المستوى ${sk('master')?'2 لإحدى القوتين':'2 للقوتين'}.</p>`;
  const act=['pulse','frost','vortex'].filter(sk);
  if(act.length)h+='<h3>أزرارك</h3>'+act.map(a=>`<div class="panel row"><div class="badge">${svg(ICON[a])}</div><div class="grow"><b>${ACTIVE[a].n}</b><small>${BRANCH[0][1].find(n=>n[0]===a)[2].split('.')[0]}. تتجدد كل ${ACTIVE[a].cd()} ثانية</small></div></div>`).join('');
  return h;
}
/* ---- about / privacy / credits ---- */
const BRANDS={
  tiktok:'<svg class="brand" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 3c.3 2.4 1.7 4 4.1 4.2v3.3c-1.5.1-2.9-.4-4.1-1.2v6.2c0 3.2-2.4 5.7-5.7 5.7a5.6 5.6 0 0 1-.9-11.1v3.4a2.3 2.3 0 1 0 2.2 2.3V3z"/></svg>',
  telegram:'<svg class="brand" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 4.2 2.8 11.4c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.8.8s.6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.2-.5-1.8-1.5-1.3zM9 14l9.5-6c.4-.3.8-.1.5.2l-7.9 7.1-.3 3.3z"/></svg>'};
const LINKS=[['tiktok','TikTok','https://www.tiktok.com/@x150ll'],['telegram','Telegram','https://t.me/x150ll']];
const CREDITS=[['الشعارات','Game-icons.net','Lorc, Delapouite','CC BY 3.0','https://game-icons.net'],
 ['المؤثرات الصوتية','SFX Kit','Wyzowl','CC0',''],['الموسيقى','HoliznaCC0, Komiku','','CC0',''],['الخطوط','Alexandria, Lalezar','Fontsource','OFL','']];
const PRIVACY=[['لا حساب ولا تسجيل','تلعب دون إنشاء حساب أو إدخال بريد أو رقم هاتف.'],
 ['ما يُحفظ على جهازك','اسمك وشارتك ونتائجك ومشترياتك وإعداداتك. تُحفظ في ذاكرة متصفحك على جهازك فقط، ولا تصلنا ولا تُرسل إلى أي خادم.'],
 ['لا تتبّع ولا إعلانات','لا نستخدم أدوات تحليل أو ملفات تعريف ارتباط للتتبع أو إعلانات أو مشاركة بيانات مع أطراف أخرى.'],
 ['العمل بلا إنترنت','عند التثبيت يحفظ المتصفح ملفات اللعبة (الصور والأصوات والخطوط) لتعمل دون اتصال.'],
 ['مشاركة نتيجتك','صورة النتيجة تُصنع على جهازك. لا تخرج إلا إذا اخترت أنت المشاركة عبر تطبيق تختاره.'],
 ['الروابط الخارجية','أزرار تيك توك وتيليغرام تفتح مواقع أخرى لها سياساتها الخاصة، ولا نتحكم بها.'],
 ['سجلات الاستضافة','قد تحتفظ شركة الاستضافة بسجلات تقنية عامة عند زيارة الموقع (مثل عنوان الشبكة ونوع المتصفح) وفق سياستها، ولا نصل إلى بيانات اللعبة من خلالها.'],
 ['حذف بياناتك','من الإعدادات اختر «مسح التقدم»، أو امسح بيانات الموقع من متصفحك. يحذف هذا كل ما حفظناه على جهازك. صدّر تقدمك قبل ذلك إن أردت الاحتفاظ به.'],
 ['الأطفال','اللعبة لا تجمع بيانات من أحد، ومنهم الأطفال.'],
 ['التغييرات','إن تغيّرت هذه السياسة فسيظهر تاريخ التحديث أدناه.']];
function aboutPage(v){
  const back=`<button class="go" id="aboutx">رجوع</button>`;
  if(v==='privacy')return `<h2>سياسة الخصوصية</h2><p>باختصار: لعبتك وبياناتك عندك أنت.</p>`+PRIVACY.map(([t,d])=>`<div class="panel"><b>${t}</b><small>${d}</small></div>`).join('')+`<small class="mute">آخر تحديث: 15 ديسمبر 2026 · <span dir="ltr">Line Trap ${VERSION}</span></small><button class="ghost wide" data-about="main">رجوع إلى عن اللعبة</button>`;
  if(v==='credits')return `<h2>الحقوق والمصادر</h2><p>شكراً لكل من شارك أعماله بحرية.</p>`+CREDITS.map(([k,n,a,l,u])=>`<div class="panel row"><div class="grow"><small class="mute">${k}</small><b dir="ltr">${n}</b>${a?`<small dir="ltr">${a}</small>`:''}</div><span class="lic" dir="ltr">${l}</span>${u?`<a class="ghost sm" href="${u}" target="_blank" rel="noopener noreferrer">الموقع</a>`:''}</div>`).join('')+`<small class="mute">شعارات القوى مأخوذة من <span dir="ltr">Game-icons.net</span> وتتطلب رخصتها ذكر المؤلفين، وقد ذُكروا أعلاه. حقوق الأعمال الأخرى لأصحابها.</small><button class="ghost wide" data-about="main">رجوع إلى عن اللعبة</button>`;
  return `<h1 class="logo" dir="ltr">Line Trap</h1><p dir="ltr" class="mute">Version ${VERSION}</p><p>ارسم الضوء، أغلق الحلقة، وانزل أعمق. لعبة أركيد عربية بإصبع واحد.</p>
    <div class="panel dev"><small class="mute">المطوّر</small><b dir="ltr">@x150ll</b><div class="socials">${LINKS.map(([k,n,u])=>`<a class="soc" href="${u}" target="_blank" rel="noopener noreferrer" aria-label="${n}">${BRANDS[k]}<span>${n}</span></a>`).join('')}</div></div>
    <button class="ghost wide" data-about="privacy">سياسة الخصوصية</button><button class="ghost wide" data-about="credits">الحقوق والمصادر</button>
    <small class="mute">صُنعت بحب للاعبين العرب</small>`;
}
function about(v='main'){$('about').hidden=false; $('toasts').innerHTML=''; $('aboutbody').innerHTML=aboutPage(v)+(v==='main'?'<button class="go" id="aboutx">رجوع</button>':''); $('about').scrollTop=0}
$('about').onclick=e=>{const b=e.target.closest('button'); if(!b)return; if(b.dataset.about){snd.tab();about(b.dataset.about)} else if(b.id==='aboutx'){snd.ui();$('about').hidden=true}};
function beasts(){
  const keys=Object.keys(BEASTS), known=keys.filter(k=>(SV.seen[k]||0)>3).length;
  return `<p>اكتشفت ${known} من ${keys.length}. ينكشف الكائن بعد أن تقابله أكثر من ثلاث مرات.</p>`+keys.map(k=>{const n=SV.seen[k]||0, open=n>3;
    return `<div class="panel row beast ${open?'':'locked'}">${n?`<canvas width="144" height="144" data-beast="${k}" aria-hidden="true"></canvas>`:'<span class="unknown">؟</span>'}<div class="grow"><b>${open?BEASTS[k][0]:'كائن مجهول'}</b><small>${open?BEASTS[k][1]:n?`قابلته ${n} من 4`:'لم تقابله بعد'}</small></div></div>`}).join('');
}
function sheet(t){sheetTab=t; $('sheet').hidden=false; $('toasts').innerHTML='';
  $('sheetseg').innerHTML=[['mine','مهاراتي'],['all','الوصفات'],['sea','الكائنات']].map(([k,l])=>`<button data-sheet="${k}" aria-pressed="${k===t}">${l}</button>`).join('');
  $('sheetbody').innerHTML=t==='mine'?mine():t==='all'?recipes():beasts(); if(t==='sea')for(const c of $('sheetbody').querySelectorAll('canvas'))portrait(c,c.dataset.beast); $('sheet').scrollTop=0}
$('sheet').onclick=e=>{const b=e.target.closest('button'); if(!b)return; if(b.dataset.sheet){snd.tab();sheet(b.dataset.sheet)} else if(b.id==='sheetx'){snd.ui();$('sheet').hidden=true}};
$('pskills').onclick=()=>{snd.ui();sheet('mine')}; $('lskills').onclick=()=>{snd.ui();sheet('mine')};

/* ---- first dive: a short guided start ---- */
function coach(t){$('coachtext').textContent=t; $('coach').hidden=false}
function herd(n){const cx=W/2, cy=H*.36; for(let i=0;i<n;i++){const a=i/n*TAU, R=n>5&&i%2?110:65; const e=addEnemy('drift',cx+Math.cos(a)*R,cy+Math.sin(a)*R*.85); e.born=.6; e.still=1e9; e.hp=e.max=1}}
function tutStart(){G.tut={step:0,t:0,pearls:0}; G.hint=true; herd(4); coach('ضع إصبعك في أي مكان واسحب. ارسم دائرة حول الكائنات وأغلقها.')}
function tutLoop(kills){const T=G.tut;
  if(T.step===0&&kills){T.step=1;T.t=0;coach('أحسنت. مرّ فوق اللآلئ الذهبية لتجمعها، فبها تختار قواك.')}
  else if(T.step===2&&kills>=5){T.step=3;T.t=0;coach('هكذا تتضاعف النقاط. لمس الكائنات يؤذيك، والمهاجمة تقطع خيطك. انزل الآن!')}}
function tutTick(dt){const T=G.tut; T.t+=dt; G.inv=Math.max(G.inv,.3);
  if(T.step===0&&!G.en.length)herd(4);
  if(T.step===1&&(T.pearls>=3&&T.t>2.5||T.t>8)){T.step=2;T.t=0;G.en.length=0;herd(10);coach('كلما حصرت أكثر بحلقة واحدة زادت المكافأة. احصر خمسة أو أكثر معاً.')}
  if(T.step===2&&G.en.length<5){G.en.length=0;herd(10)}
  if(T.step===3&&T.t>4.5)tutEnd()}
function tutEnd(){SV.tut=1; save(); $('coach').hidden=true; if(G&&G.tut){G.tut=null; G.t=0; G.hint=false; G.en.length=0; G.wave=18; G.nextBoss=60; G.item=14; G.gold=32; G.inv=1.5; say(W/2,H*.4,'ابدأ الغوص','#3df0d0',54,1.4)}}
$('coachskip').onclick=()=>{snd.ui();tutEnd()};

/* ---- sharing ---- */
let lastRun=null;
function shareCard(r){
  const c=document.createElement('canvas'); c.width=1080; c.height=1350; const g=c.getContext('2d');
  const l=g.createLinearGradient(0,0,0,1350); l.addColorStop(0,'#0d4656'); l.addColorStop(1,'#020d13'); g.fillStyle=l; g.fillRect(0,0,1080,1350);
  g.textAlign='center'; g.direction='rtl'; g.shadowColor='#3df0d0'; g.shadowBlur=40; g.strokeStyle='#3df0d0'; g.lineWidth=18; g.beginPath(); g.arc(540,560,330,0,TAU); g.stroke();
  g.fillStyle='#eefdf9'; g.font="400 110px Lal,sans-serif"; g.direction='ltr'; g.fillText('Line Trap',540,160); g.direction='rtl';
  g.font="400 190px Lal,sans-serif"; g.fillStyle='#ffc65c'; g.shadowColor='#ffc65c'; g.direction='ltr'; g.fillText(String(r.score),540,610); g.direction='rtl';
  g.shadowBlur=0; g.fillStyle='#eefdf9'; g.font="600 48px Alx,sans-serif"; g.fillText('نقطة',540,700);
  g.fillText(`أكبر حلقة ${r.best}  ·  مدة الغوص ${r.time}`,540,1030); g.fillStyle='#93bcbd'; g.fillText('هل تغوص أعمق مني؟',540,1130);
  g.direction='ltr'; g.fillStyle='#3df0d0'; g.fillText(SITE.replace('https://',''),540,1250); return c;
}
async function share(){
  if(!lastRun)return; const text=`جمعت ${lastRun.score} نقطة في Line Trap. هل تغوص أعمق مني؟\n${SITE}`;
  try{const blob=await new Promise(r=>shareCard(lastRun).toBlob(r,'image/png')), file=new File([blob],'linetrap.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text});return}
    if(navigator.share){await navigator.share({text});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text); toast('نُسخت','الصقها لأصدقائك')}catch(_){ask('شارك نتيجتك','انسخ النص التالي.','تم',null,{box:text,read:true,info:true,safe:true})}
}
$('share').onclick=()=>{snd.ui();share()};

/* ---- install to home screen ---- */
let installer=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e; if(state==='hub')page()});
addEventListener('appinstalled',()=>{installer=null;toast('تم التثبيت','تجدها في شاشتك الرئيسية'); if(state==='hub')page()});
async function install(){
  if(installer){installer.prompt(); await installer.userChoice; installer=null; page(); return}
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  ask('أضف اللعبة إلى شاشتك',ios?'افتح الموقع في Safari، واضغط زر المشاركة، ثم اختر «إضافة إلى الشاشة الرئيسية».':'من قائمة المتصفح (النقاط الثلاث) اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».','فهمت',null,{info:true,safe:true});
}

/* ---- progress backup ---- */
const exportCode=()=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(SV))));
function exportSave(){const code=exportCode(); ask('رمز تقدمك','احفظه في مكان آمن، واستخدمه لاستعادة تقدمك في أي جهاز.','انسخ الرمز',async()=>{try{await navigator.clipboard.writeText(code);toast('نُسخ الرمز','احفظه عندك')}catch(_){toast('تعذر النسخ','حدّد النص وانسخه يدوياً')}},{box:code,read:true,safe:true})}
function importSave(){ask('استعادة التقدم','الصق رمزك هنا. سيحل محل تقدمك الحالي.','استعد',()=>{
  try{const r=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob($('askbox').value.trim()),c=>c.charCodeAt(0)))); if(!r||!r.stats)throw 0; SV=hydrate(r); save(); volumes(); hub('me'); toast('استُعيد التقدم','أهلاً بعودتك')}
  catch(e){snd.error(); toast('رمز غير صالح','تأكد من نسخه كاملاً')}},{box:''})}

function end(timeUp){
  if(state==='over'||state==='hub')return;
  const st=SV.stats, rs=runStats(), record=G.score>st.bestScore, prevBest=st.bestScore;
  const pearls=Math.round((G.got/10+G.score/2500+G.bosses*12+G.chests*8)*(1+.2*sk('rich'))), xp=Math.round(G.t*2+Math.sqrt(G.score)*2);
  const before=acct().l;
  for(const k in st)if(k in rs)st[k]=rs[k]; st.runs++;
  SV.pearls+=pearls; SV.xp+=xp; SV.hist=[...SV.hist,{s:G.score,t:G.t|0}].slice(-12); save();
  lastRun={score:G.score,best:G.best,time:mmss(G.t)};
  show('over'); checkAch({...st,...derived()}); if(record&&G.score>0)snd.record();
  const a=acct();
  $('overtitle').textContent=record&&G.score>0?'رقم قياسي جديد':timeUp?'انتهى الوقت':'انطفأ الضوء';
  $('near').textContent=G.boss?`بقي للزعيم ${Math.ceil(100*G.boss.hp/G.boss.max)}% من قوته`:!record&&prevBest>G.score?`ينقصك ${prevBest-G.score} لتكسر رقمك`:'';
  $('ostats').innerHTML=tile(G.score,'النقاط')+tile(G.best,'أكبر حلقة')+tile(G.kills,'كائنات')+tile(mmss(G.t),'مدة الغوص');
  $('reward').innerHTML=`<div class="row"><div class="grow"><b>${a.l>before?'ارتقيت إلى المستوى '+a.l:'المستوى '+a.l}</b><small>${a.title} · +${xp} خبرة</small></div><div class="num">+${pearls}<i class="pearl"></i></div></div><div class="bar" style="margin-top:8px"><i style="transform:scaleX(${a.x/a.need})"></i></div>`;
}

/* ---- hub pages ---- */
let tab='home', sub='ach';
const TABS=[['home','الرئيسية',ICON.home],['skills','المهارات',ICON.skill],['ach','الإنجازات',ICON.cup],['me','ملفي',ICON.user],['set','الإعدادات',ICON.gear]];
function topbar(){const a=acct(); $('topava').innerHTML=avaSvg(SV.ava); const w=$('who'); w.querySelector('b').textContent=SV.name||'غوّاص'; w.querySelector('span').textContent=`المستوى ${a.l} · ${a.title}`; w.querySelector('i').style.transform=`scaleX(${a.x/a.need})`; $('pearls').textContent=SV.pearls}
const achRow=([id,n,d,key,goal,rw])=>{const done=SV.ach[id], v=Math.min(goal,Math.floor({...SV.stats,...derived()}[key]||0));
  return `<div class="panel row ${done?'done':''}"><div class="badge">${svg(done?ICON.check:ICON.cup)}</div><div class="grow"><b>${n}</b><small>${d}</small>${done?'':`<div class="bar gold" style="height:5px"><i style="transform:scaleX(${v/goal})"></i></div>`}</div><div class="num">${done?'تم':rw+'<i class="pearl"></i>'}</div></div>`};
const PAGES={
  home(){const st={...SV.stats,...derived()}, next=ACH.filter(a=>!SV.ach[a[0]]).sort((a,b)=>(st[b[3]]||0)/b[4]-(st[a[3]]||0)/a[4]).slice(0,2), s=SV.stats;
    return `<div class="wrap home"><div><h1 class="logo" dir="ltr">Line Trap</h1><p>ارسم الضوء، أغلق الحلقة، وانزل أعمق.</p></div>
      <div class="seg">${Object.entries(MODES).map(([k,[n]])=>`<button data-mode="${k}" aria-pressed="${SV.mode===k}">${n}</button>`).join('')}</div><p>${MODES[SV.mode][1]}</p>
      <button class="go big" data-play>غوص</button>
      ${PWA&&!standalone()?'<button class="ghost" data-install>ثبّت اللعبة على شاشتك</button>':''}
      <div class="wrap" style="width:100%"><h3>غوّاصك</h3><div class="divers">${DIVERS.map((d,i)=>`<button class="diver" data-diver="${i}" aria-pressed="${SV.diver===i}">${avaSvg(i)}<b>${d.n}</b><span>${SV.divers[i]?(SV.diver===i?'مختار':'اختر'):d.cost+' <i class="pearl"></i>'}</span></button>`).join('')}</div><p>${DIVERS[SV.diver].d}</p>
      <div class="stats">${tile(s.bestScore,'أفضل نتيجة')}${tile(mmss(s.bestTime),'أطول غوصة')}${tile(Object.keys(SV.ach).length+'/'+ACH.length,'الإنجازات')}</div>
      <h3>أقرب الإنجازات</h3>${next.map(achRow).join('')}</div></div>`},
  skills(){return `<div class="wrap">`+BRANCH.map(([title,list],bi)=>`<h3>${title}</h3>`+list.map(([k,n,d,cost,ic],i)=>{const l=sk(k), locked=i>0&&(bi>0||i%2===1)&&!sk(list[i-1][0]), maxed=l>=cost.length;
      return `<div class="panel skill ${locked?'locked':''}"><div class="row"><div class="badge">${svg(locked?ICON.lock:ICON[ic]||ICON.skill)}</div><div class="grow"><b>${n}</b><small>${locked?'افتح «'+list[i-1][1]+'» أولاً':d}</small><div class="pips">${cost.map((_,j)=>`<i class="${j<l?'on':''}"></i>`).join('')}</div></div>
        <button class="buy" data-buy="${k}" ${locked||maxed||SV.pearls<cost[l]?'disabled':''}>${maxed?'مكتمل':cost[l]+' <i class="pearl"></i>'}</button></div></div>`}).join('')).join('')+'</div>'},
  ach(){const seg=`<div class="seg"><button data-sub="ach" aria-pressed="${sub==='ach'}">الإنجازات</button><button data-sub="book" aria-pressed="${sub==='book'}">دليل القوى</button></div>`;
    if(sub==='book')return `<div class="wrap">${seg}<h3>اكتشفت ${Object.keys(SV.found).filter(f=>FUSE[f]).length} من ${Object.keys(FUSE).length}</h3><p>لكل قوة شريك واحد بنفس اللون. ارفع القوتين إلى المستوى 2 داخل الجولة لتندمجا.</p>`+Object.keys(FUSE).map(f=>`<div class="panel rc ${SV.found[f]?'made':''}">${recipe(f)}</div>`).join('')+
      `<h3>القوى ${Object.keys(UP).length}</h3>`+Object.entries(UP).map(([k,u])=>`<div class="panel row">${badge(k,undefined,'big')}<div class="grow"><b>${u.n}</b><small>${u.d(1)}</small></div><div class="num">${u.max} مستويات</div></div>`).join('')+'</div>';
    const done=Object.keys(SV.ach).filter(id=>ACH.some(a=>a[0]===id)).length, groups=[...new Set(ACH.map(a=>a[6]))];
    return `<div class="wrap">${seg}<h3>${done} من ${ACH.length}</h3><div class="bar gold"><i style="transform:scaleX(${done/ACH.length})"></i></div>`+groups.map(g=>`<h3>${g}</h3>`+ACH.filter(a=>a[6]===g).map(achRow).join('')).join('')+'</div>'},
  me(){const s=SV.stats, max=Math.max(1,...SV.hist.map(h=>h.s));
    return `<div class="wrap"><h3>هويتك</h3><div class="panel"><input type="text" id="name" maxlength="18" aria-label="اسمك" value="${esc(SV.name)}"><div class="avatars" style="margin-top:12px">${AVA.map((_,i)=>`<button class="ava" data-ava="${i}" aria-label="الشارة ${i+1}" aria-pressed="${i===SV.ava}">${avaSvg(i)}</button>`).join('')}</div></div>
    <h3>سجلك</h3><div class="stats four">${tile(s.runs,'غوصات')}${tile(s.kills,'كائنات')}${tile(s.loops,'حلقات ناجحة')}${tile(s.bosses,'زعماء')}${tile(s.bestLoop,'أكبر حلقة')}${tile(s.maxCombo,'أطول سلسلة')}${tile(s.maxLevel,'أعلى مستوى')}${tile(mmss(s.time),'وقت الغوص')}</div>
    <h3>آخر الغوصات</h3><div class="panel">${SV.hist.length?`<div class="hist">${SV.hist.map(h=>`<i style="height:${100*h.s/max}%" title="${h.s}"></i>`).join('')}</div><small style="color:var(--mute)">أعلاها ${max} نقطة، والأحدث على اليمين</small>`:'<p>تظهر نتائجك هنا بعد أول غوصة.</p>'}</div></div>`},
  set(){const o=SV.opts, sl=(k,l,min,max)=>`<label class="panel"><b>${l}</b><input type="range" data-opt="${k}" min="${min}" max="${max}" value="${o[k]}"></label>`;
    return `<div class="wrap"><h3>الإعدادات</h3>${sl('music','صوت الموسيقى',0,100)}${sl('sfx','صوت المؤثرات',0,100)}${sl('sens','سرعة استجابة السحب',100,260)}
    <div class="panel row"><div class="grow"><b>الاهتزاز والوميض</b><small>أطفئه إن أزعج عينك</small></div><button class="ghost" data-shake>${o.shake?'مفعّل':'متوقف'}</button></div>
    <div class="panel row"><div class="grow"><b>مسح التقدم</b><small>يعيد اللعبة كأنها جديدة</small></div><button class="ghost danger" data-reset>امسح</button></div>
    <div class="panel row"><div class="grow"><b>حفظ احتياطي</b><small>تقدمك محفوظ في هذا الجهاز فقط</small></div><button class="ghost" data-export>تصدير</button><button class="ghost" data-import>استعادة</button></div>
    <div class="panel row"><div class="grow"><b>التعليم</b><small>يظهر في غوصتك القادمة</small></div><button class="ghost" data-tut>أعده</button></div>
    ${PWA&&!standalone()?'<div class="panel row"><div class="grow"><b>التثبيت</b><small>تعمل بلا إنترنت وتفتح بملء الشاشة</small></div><button class="ghost" data-install>ثبّت</button></div>':''}
    <h3>عن اللعبة</h3><div class="panel row"><div class="grow"><b dir="ltr">Line Trap ${VERSION}</b><small>المطوّر والخصوصية والحقوق</small></div><button class="ghost" data-about="main">افتح</button></div></div>`}
};
function page(){
  const el=$('page'), top=el.scrollTop; topbar(); el.innerHTML=PAGES[tab](); el.classList.toggle('shade2',tab!=='home'); el.scrollTop=top;
  $('tabs').innerHTML=TABS.map(([k,l,i])=>`<button data-tab="${k}" ${k===tab?'aria-current="page"':''}>${svg(i)}<span>${l}</span></button>`).join('');
}
function hub(t='home'){tab=t; show('hub'); paintBg(); $('toasts').innerHTML=''; page(); $('page').scrollTop=0}
function wipe(){SV=blank();save();try{localStorage.removeItem('best')}catch(_){}volumes();hub();toast('مُسح التقدم','بداية جديدة')}
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]'); if(b){snd.tab(); hub(b.dataset.tab)}};
$('topava').onclick=()=>hub('me');
$('page').onclick=e=>{const b=e.target.closest('button'); if(!b)return; const d=b.dataset;
  if('play' in d)start();
  else if('install' in d){snd.ui();install()}
  else if(d.about){snd.ui();about(d.about)}
  else if('export' in d){snd.ui();exportSave()}
  else if('import' in d){snd.ui();importSave()}
  else if('tut' in d){SV.tut=0;save();snd.ui();toast('التعليم','يبدأ مع غوصتك القادمة')}
  else if(d.buy){const n=BRANCH.flatMap(x=>x[1]).find(x=>x[0]===d.buy), c=n[3][sk(d.buy)]; if(SV.pearls>=c){SV.pearls-=c;SV.skills[d.buy]=sk(d.buy)+1;save();snd.buy();page();checkAch({...SV.stats,...derived()});topbar()}}
  else if(d.diver){const i=+d.diver; if(SV.divers[i]){SV.diver=i;snd.ui()} else if(SV.pearls>=DIVERS[i].cost){SV.pearls-=DIVERS[i].cost;SV.divers[i]=1;SV.diver=i;snd.buy()} else {snd.error();toast(DIVERS[i].n,'ينقصك '+(DIVERS[i].cost-SV.pearls)+' لؤلؤة');return} save();page();checkAch({...SV.stats,...derived()});topbar()}
  else if(d.mode){SV.mode=d.mode;save();snd.tab();page()}
  else if(d.sub){sub=d.sub;snd.tab();page();$('page').scrollTop=0}
  else if(d.ava){SV.ava=+d.ava;save();snd.ui();page()}
  else if('shake' in d){SV.opts.shake=!SV.opts.shake;save();snd.tab();page()}
  else if('reset' in d)ask('مسح كل التقدم؟','ستفقد اللآلئ والمهارات والإنجازات والغوّاصين. لا يمكن استرجاعها.','نعم، امسح',wipe);
};
$('page').oninput=e=>{const t=e.target; if(t.id==='name'){SV.name=t.value;save();topbar()} else if(t.dataset.opt){SV.opts[t.dataset.opt]=+t.value;save();volumes()}};
$('again').onclick=start; $('home').onclick=()=>{snd.ui();hub()};
$('pause').onclick=()=>{if(state==='play'){snd.ui();pauseRun()}};
$('resume').onclick=()=>{initAudio();snd.ui();G.inv=Math.max(G.inv,.8);show('play')};
$('quit').onclick=()=>ask('إنهاء الجولة؟','تُحفظ لآلئك ونتيجتك حتى الآن.','أنهِها',()=>end());
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')pauseRun();AC&&AC.suspend()}else AC&&AC.resume()});

/* ---------- input ---------- */
let drawing=false,pid=null,lx=0,ly=0; const keys=new Set();
cv.addEventListener('pointerdown',e=>{if(state!=='play'||(pid!==null&&!e.isPrimary))return; pid=e.pointerId; try{cv.setPointerCapture(pid)}catch(_){} lx=e.clientX;ly=e.clientY; drawing=true; G.trail=[];G.len=0;
  if(e.pointerType==='mouse'){const r=cv.getBoundingClientRect(); G.p.x=G.p.tx=(e.clientX-r.left)/S; G.p.y=G.p.ty=(e.clientY-r.top)/S}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==pid||state!=='play')return; const g=e.pointerType==='mouse'?1:SV.opts.sens/100*(1+G.up.rhythm*.06); G.p.tx=clamp(G.p.tx+(e.clientX-lx)/S*g,8,W-8); G.p.ty=clamp(G.p.ty+(e.clientY-ly)/S*g,8,H-8); lx=e.clientX;ly=e.clientY});
const lift=e=>{if(e.pointerId===pid){release();pid=null;drawing=false}};
cv.addEventListener('pointerup',lift); cv.addEventListener('pointercancel',lift); cv.addEventListener('lostpointercapture',lift);
addEventListener('blur',()=>{pid=null;drawing=false;keys.clear()});
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return; if(e.key.startsWith('Arrow')&&state==='play'){keys.add(e.key);e.preventDefault()} if(e.code==='KeyQ')cast('pulse'); if(e.code==='KeyW')cast('frost'); if(e.code==='KeyE')cast('vortex');
  if(e.key==='Escape'){if(!$('ask').hidden){$('ask').hidden=true} else if(!$('about').hidden)$('about').hidden=true; else if(!$('sheet').hidden)$('sheet').hidden=true; else if(state==='play')pauseRun();else if(state==='paused')$('resume').click()}});
addEventListener('keyup',e=>{keys.delete(e.key);if(!keys.size&&pid===null)drawing=false});

/* ---------- loop & boot ---------- */
let prev=performance.now();
function frame(now){
  requestAnimationFrame(frame); /* queued first: one bad frame must not freeze the game */
  const real=Math.min((now-prev)/1000,.05); prev=now; clock+=real;
  let dt=real;
  if(state==='play'){ if(G.stop>0){G.stop-=real;dt=0} else if(G.slow>0){G.slow-=real;dt*=.45} if(dt)update(dt) }
  if(state!=='paused'&&state!=='level')fade(dt);
  if(state!=='boot'){render(); musicTick()}
}
async function boot(){
  const bar=$('bootbar').firstElementChild, msg=$('bootmsg'), wait=ms=>new Promise(r=>setTimeout(r,ms));
  const set=v=>bar.style.transform=`scaleX(${v})`;
  msg.textContent='نحمّل الخطوط'; try{await Promise.all(['400 16px Alx','800 16px Alx','400 16px Lal'].map(f=>document.fonts.load(f,'حلقة1')))}catch(_){} set(.15); await wait(200);
  msg.textContent='نحمّل الأصوات'; await loadSfx(k=>set(.15+k*.55));
  msg.textContent='نرسم قاع المحيط'; ['#3df0d0','#ff6f59','#ffc65c','#6fb8ff','#ffffff','#ff4d6d','#a5f08a','#eefdf9','#7fe9e0'].forEach(glow); resize(); set(.85); await wait(250);
  msg.textContent='نوقظ الكائنات'; new ResizeObserver(resize).observe(cv); requestAnimationFrame(frame); set(1); await wait(350);
  msg.textContent='نصيحة: القوتان ذواتا اللون الواحد تندمجان في المستوى 2'; $('bootbar').hidden=true; $('enter').hidden=false;
}
$('enter').onclick=()=>{initAudio(); snd.enter(); hub()};
boot();
