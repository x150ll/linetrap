/* ---------- persistence & progression data ---------- */
const $=id=>document.getElementById(id);
const TAU=Math.PI*2, rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v;
const KEY='linetrap-save', OLDKEY='halqa-save';
const blank=()=>({name:'غوّاص',ava:0,xp:0,pearls:0,skills:{},ach:{},hist:[],divers:{0:1},diver:0,mode:'dive',found:{},seen:{},tut:0,
  stats:{runs:0,kills:0,loops:0,bestScore:0,bestLoop:0,bestTime:0,time:0,bosses:0,maxCombo:0,maxLevel:1,fusions:0,b0:0,b1:0,b2:0,b3:0,chests:0,items:0,rushBest:0,bossBest:0},
  opts:{music:60,sfx:80,shake:true,sens:160}});
const VERSION='1.1.0', SITE='https://linetrap.pages.dev';
/* accept only well-formed values: the same path serves stored and imported saves */
function hydrate(r){
  const b=blank(), num=(v,d=0)=>Number.isFinite(+v)?Math.max(0,+v):d;
  const nums=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[k.replace(/[^\w]/g,''),num(v)]));
  const o={...b.opts,...nums(r.opts)}; o.shake=r.opts?r.opts.shake!==false:true;
  const s={...b,name:String(r.name??b.name).slice(0,18),ava:Math.min(5,num(r.ava))|0,xp:num(r.xp),pearls:num(r.pearls),diver:Math.min(5,num(r.diver))|0,
    mode:['dive','rush','boss'].includes(r.mode)?r.mode:'dive',skills:nums(r.skills),ach:nums(r.ach),found:nums(r.found),seen:nums(r.seen),divers:{...b.divers,...nums(r.divers)},
    stats:{...b.stats,...nums(r.stats)},opts:o,hist:(Array.isArray(r.hist)?r.hist:[]).slice(-12).map(h=>({s:num(h&&h.s),t:num(h&&h.t)})),
    tut:r.tut?1:(r.stats&&r.stats.runs>0?1:0)};
  if(s.skills.start>2)s.skills.start=2; if(!s.divers[s.diver])s.diver=0;
  return s;
}
let SV=blank();
try{const r=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(OLDKEY)||'null'); if(r)SV=hydrate(r); else SV.stats.bestScore=+localStorage.getItem('best')||0}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(SV))}catch(e){}};
const svg=p=>`<svg class="ic" viewBox="0 0 24 24">${p}</svg>`;
const ICON={
 home:'<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',skill:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M11 7 6 16M13 7l5 9M8 18h8"/>',
 cup:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 20h8"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
 gear:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
 pulse:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
 frost:'<path d="M12 2v20M3 7l18 10M3 17 21 7"/>',vortex:'<path d="M12 12a2 2 0 1 1 2 2 4 4 0 1 1 2-6 7 7 0 1 1-9-1 9 9 0 0 1 14 7"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',check:'<path d="m5 13 4 4L19 7"/>',
 line:'<path d="M3 17c3-12 9-12 9-4s6 8 9-6"/>',chain:'<path d="M9 15l6-6M10 6l2-2a4.2 4.2 0 0 1 6 6l-2 2M14 18l-2 2a4.2 4.2 0 0 1-6-6l2-2"/>',
 edge:'<path d="M14 3h7v7L9 22l-7-7zM5 12l7 7"/>',heart:'<path d="M12 21S3 15 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 15 12 21 12 21z"/>',
 shield:'<path d="M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5z"/>',revive:'<path d="M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-3 0-6 2-10z"/>',
 magnet:'<path d="M5 3v9a7 7 0 0 0 14 0V3h-4v9a3 3 0 0 1-6 0V3z"/>',rich:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
 start:'<path d="M5 19 19 5M10 5h9v9"/>',fourth:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
 reroll:'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
 bomb:'<circle cx="11" cy="14" r="7"/><path d="M15 9l3-3M18 3v3h3"/>',book:'<path d="M4 4h6a2 2 0 0 1 2 2v14a3 3 0 0 0-3-2H4zM20 4h-6a2 2 0 0 0-2 2v14a3 3 0 0 1 3-2h5z"/>'};
const AVA=[
 ['#3df0d0','<path d="M5 13a9 8 0 0 1 18 0c-3-2-6 2-9 0s-6 2-9 0zM8 15c-2 4 1 6-1 9M14 15c-2 4 2 6 0 10M20 15c2 4-1 6 1 9"/>'],
 ['#ff6f59','<path d="M25 14c-5-8-13-8-17 0-1-1-3-4-5-4l1 4-1 4c2 0 4-3 5-4 4 8 12 8 17 0z"/><circle cx="19" cy="12" r="1.5"/>'],
 ['#ffc65c','<circle cx="14" cy="14" r="7"/><path d="M14 2v5M14 21v5M2 14h5M21 14h5M5 5l4 4M19 19l4 4M23 5l-4 4M9 19l-4 4"/>'],
 ['#6fb8ff','<path d="M14 3 24 9v10l-10 6-10-6V9zM14 3v22M4 9l20 10M24 9 4 19"/>'],
 ['#ff4d6d','<circle cx="14" cy="11" r="8"/><circle cx="14" cy="11" r="2"/><path d="M8 17c-1 5-4 4-5 8M12 19c1 4-2 4-1 7M16 19c-1 4 2 4 1 7M20 17c1 5 4 4 5 8"/>'],
 ['#eefdf9','<path d="M14 3l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>']];
const avaSvg=i=>`<svg viewBox="0 0 28 28" fill="none" stroke="${AVA[i][0]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${AVA[i][1]}</svg>`;
/* playable divers */
const DIVERS=[
 {n:'القنديل',d:'متوازن، بلا ميزة ولا عيب',cost:0,up:{},hp:0},
 {n:'سمكة السهم',d:'تبدأ بالإيقاع وخيط أطول',cost:150,up:{rhythm:1,thread:1},hp:0},
 {n:'الشمس',d:'تبدأ بحرّاس الضوء',cost:300,up:{orbit:1},hp:0},
 {n:'الصدفة',d:'تبدأ بفقاعة واقية وقلب إضافي',cost:500,up:{bubble:1},hp:1},
 {n:'الأخطبوط',d:'يبدأ بالبرق والحبر المشتعل',cost:800,up:{bolt:1,burn:1},hp:0},
 {n:'النجمة',d:'تبدأ بالصدى والضربة الحرجة، بقلب أقل',cost:1200,up:{echo:1,crit:1},hp:-1}];
const MODES={dive:['الغوص','بلا نهاية، تعمّق قدر ما تستطيع'],rush:['الاندفاع','ثلاث دقائق من الفوضى'],boss:['صيد الزعماء','زعيم بعد زعيم']};
const TITLES=['غوّاص مبتدئ','صيّاد الضوء','حارس الشعاب','فارس الهاوية','سيّد الخندق','أسطورة الأعماق'];
function acct(){let l=1,x=SV.xp;while(x>=l*250){x-=l*250;l++}return{l,x,need:l*250,title:TITLES[Math.min(TITLES.length-1,(l-1)/4|0)]}}
const BRANCH=[
 ['المهارات النشطة',[
  ['pulse','النبضة','زر يفجّر ما حولك. كل مستوى يقصّر الانتظار',[40,110,220],'pulse'],
  ['pulseR','نبضة أوسع','مدى أكبر للنبضة',[90,180,300],'pulse'],
  ['frost','التجميد','زر يوقف الكائنات لحظات. كل مستوى يطيله',[90,180,300],'frost'],
  ['frostC','برد سريع','انتظار أقل للتجميد',[100,200,320],'frost'],
  ['vortex','الدوّامة','زر يجمع الكائنات في نقطة، جاهزة لحلقتك',[150,260,400],'vortex'],
  ['vortexR','دوّامة أعتى','مدى أكبر وضرر عند انتهائها',[180,300,450],'vortex']]],
 ['طريق الضوء',[
  ['line','خيط البداية','خيطك أطول من أول ثانية',[30,70,140,260],'line'],
  ['chain','نَفَس السلسلة','وقت أطول للحفاظ على السلسلة',[50,100,180],'chain'],
  ['combo','بريق السلسلة','نقاط أكثر من السلسلة',[80,160,280,420],'rich'],
  ['crit','عين الصياد','فرصة لضربة مضاعفة',[90,190,320],'edge'],
  ['trail','أثر عنيد','يصعب على الكائنات قطع خيطك',[150,300],'line'],
  ['edge','حدّ الضوء','تبدأ كل جولة بقوة ضرب أعلى',[500],'edge']]],
 ['طريق البقاء',[
  ['heart','قلب صلب','قلب إضافي دائم',[80,220,480],'heart'],
  ['shield','صدفة واقية','درع يمتص ضربة ثم يتجدد',[60,140,260],'shield'],
  ['iframe','انزلاق','حصانة أطول بعد الإصابة',[70,150],'shield'],
  ['regen','التئام','تستعيد قلباً كل فترة',[150,300,480],'heart'],
  ['revive','الشرارة الأخيرة','تنهض مرة واحدة في كل جولة',[400],'revive'],
  ['wrath','غضب الجريح','الإصابة تطلق موجة تدمّر القريب',[200,400],'revive']]],
 ['طريق الكنز',[
  ['magnet','تيار جاذب','تسحب اللآلئ من أبعد',[30,70,130],'magnet'],
  ['rich','محفظة البحّار','لآلئ أكثر بنسبة 20% لكل مستوى',[60,120,220,360],'rich'],
  ['drops','فقاعات الحظ','تظهر الهدايا أكثر',[80,160,280],'rich'],
  ['chest','صيّاد الكنوز','سمكة الكنز تظهر أسرع وتعطي أكثر',[120,240,400],'rich'],
  ['xpgain','تعلّم سريع','تختار قواك داخل الجولة أسرع',[100,220,380],'start'],
  ['fourth','خيار رابع','أربع قوى تختار منها',[550],'fourth']]],
 ['طريق البراعة',[
  ['swift','رشاقة','خيطك يستجيب أسرع',[40,90,160],'start'],
  ['start','بداية قوية','تبدأ بقوة عشوائية لكل مستوى',[200,450],'start'],
  ['reroll','تبديل الخيارات','بدّل بطاقات القوى في الجولة',[90,180,300],'reroll'],
  ['headstart','رأس البداية','تبدأ الجولة باختيار قوة',[250,500],'fourth'],
  ['master','أستاذ الأعماق','الاندماج يتم من المستوى الأول لأحد الطرفين',[900],'edge']]]];
const sk=k=>SV.skills[k]||0;
/* achievements: [id,name,desc,stat,goal,reward,group] */
const ACH=[];
function fam(group,key,desc,list){list.forEach(([goal,name,rw],i)=>ACH.push([key+i,name,desc(goal),key,goal,Math.max(5,Math.round(rw*.4/5)*5),group]))}
const mm=s=>s/60+' دقيقة';
fam('الحلقة','loops',g=>`أغلق ${g} حلقة ناجحة`,[[1,'أول حلقة',10],[50,'يد ثابتة',30],[250,'رسّام الضوء',80],[1000,'خطّاط الأعماق',250],[5000,'دائرة لا تنتهي',600]]);
fam('الحلقة','bestLoop',g=>`فجّر ${g} كائناً بحلقة واحدة`,[[5,'قبضة واحدة',25],[10,'شبكة ممتلئة',60],[15,'صيد وفير',120],[20,'دوامة',200],[30,'ابتلاع البحر',400]]);
fam('الحلقة','maxCombo',g=>`اصنع سلسلة من ${g}`,[[5,'إيقاع',30],[10,'تدفّق',60],[15,'لا توقف',120],[25,'غيبوبة الضوء',250],[40,'يد من برق',500]]);
fam('الصيد','kills',g=>`فجّر ${g} كائن`,[[100,'صيّاد',30],[500,'صيّاد متمرّس',60],[1000,'حصاد البحر',120],[5000,'لا يبقى أحد',350],[20000,'إعصار',800]]);
fam('الصيد','chests',g=>`اصطد ${g} من أسماك الكنز`,[[1,'أول كنز',30],[10,'قرصان',120],[50,'ملك الكنوز',400]]);
fam('الزعماء','bosses',g=>`أسقط ${g} من الزعماء`,[[1,'قاهر الوحش',60],[5,'صائد الوحوش',150],[15,'ملك الخندق',350],[50,'رعب الأعماق',900]]);
fam('الزعماء','b0',()=>'أسقط وحش الأعماق',[[1,'قاطع الأذرع',60]]); fam('الزعماء','b1',()=>'أسقط ملك القنافذ',[[1,'كاسر الأشواك',90]]);
fam('الزعماء','b2',()=>'أسقط الأنقليس العظيم',[[1,'مروّض البرق',120]]); fam('الزعماء','b3',()=>'أسقط ملكة القناديل',[[1,'خالع التاج',180]]);
fam('الصمود','bestTime',g=>`اصمد ${mm(g)} في جولة`,[[60,'دقيقة أولى',20],[120,'دقيقتان',40],[300,'عمق سحيق',150],[600,'لا قاع له',400],[900,'ساكن القاع',800]]);
fam('الصمود','bestScore',g=>`اجمع ${g} نقطة في جولة`,[[5000,'بريق',40],[25000,'وهج',100],[100000,'شمس تحت الماء',250],[300000,'منارة',500],[1000000,'نجم القاع',1000]]);
fam('الصمود','rushBest',g=>`اجمع ${g} نقطة في الاندفاع`,[[10000,'مندفع',60],[60000,'عاصف',200],[200000,'جامح',600]]);
fam('الصمود','bossBest',g=>`أسقط ${g} زعماء في جولة صيد واحدة`,[[2,'جريء',80],[4,'مبارز',200],[8,'لا يُهزم',600]]);
fam('التقدم','maxLevel',g=>`بلغ المستوى ${g} في جولة`,[[5,'متعلّم',20],[10,'متمرّس',60],[20,'خبير',180],[30,'حكيم البحر',450]]);
fam('التقدم','fusions',g=>`اصنع ${g} اندماج`,[[1,'كيميائي',60],[10,'صانع العجائب',180],[50,'سيّد الخلطات',500]]);
fam('التقدم','found',g=>`اكتشف ${g} من الاندماجات المختلفة`,[[3,'مستكشف',80],[6,'باحث',180],[12,'الموسوعة',700]]);
fam('التقدم','skillLv',g=>`اشترِ ${g} مستوى مهارة`,[[5,'طالب',40],[25,'محترف',150],[60,'أستاذ',500]]);
fam('التقدم','divers',g=>`امتلك ${g} غوّاصين`,[[2,'رفيق جديد',40],[4,'طاقم',150],[6,'الأسطول كله',500]]);
const derived=()=>({found:Object.keys(SV.found).length,skillLv:Object.values(SV.skills).reduce((a,b)=>a+b,0),divers:Object.keys(SV.divers).length});
function toast(title,sub){const d=document.createElement('div');d.className='toast';d.innerHTML=svg(ICON.cup)+`<span>${title} · ${sub}</span>`;$('toasts').appendChild(d);while($('toasts').children.length>2)$('toasts').firstChild.remove();setTimeout(()=>d.remove(),2600)}
