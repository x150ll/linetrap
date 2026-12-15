/* ---------- canvas, sprites, zones ---------- */
const cv=$('c'); let ctx=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,S=1,dpr=1,bg,motes=[];
const ZONES=[{n:'الشعاب المضيئة',a:'#0d4656',b:'#06212c',c:'#020d13',m:'#7fe9e0',ray:'90,220,210'},
  {n:'الهاوية الزرقاء',a:'#123466',b:'#08173a',c:'#030a1c',m:'#8fc2ff',ray:'110,170,255'},
  {n:'خندق الجمر',a:'#4a1f22',b:'#240d12',c:'#0f0508',m:'#ffb07a',ray:'255,130,90'},
  {n:'غابة الزمرد',a:'#0f4a32',b:'#072419',c:'#020f0a',m:'#a5f08a',ray:'130,235,140'}];
const glows={};
function glow(col){ if(glows[col])return glows[col]; const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'), r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,col+'ff'); r.addColorStop(.25,col+'88'); r.addColorStop(1,col+'00'); g.fillStyle=r; g.fillRect(0,0,128,128); return glows[col]=c }
const dot=(x,y,r,col,a=1)=>{ctx.globalAlpha=a; ctx.drawImage(glow(col),x-r,y-r,r*2,r*2); ctx.globalAlpha=1};
let G, state='boot', clock=0;
function paintBg(){
  const Z=ZONES[(G&&state!=='hub'?G.zone:0)%ZONES.length];
  bg=document.createElement('canvas'); bg.width=cv.width; bg.height=cv.height; const g=bg.getContext('2d'), w=bg.width, h=bg.height;
  const l=g.createLinearGradient(0,0,0,h); l.addColorStop(0,Z.a); l.addColorStop(.55,Z.b); l.addColorStop(1,Z.c); g.fillStyle=l; g.fillRect(0,0,w,h);
  for(let layer=0;layer<3;layer++){ g.fillStyle=`rgba(0,6,10,${.28+layer*.24})`; g.beginPath(); g.moveTo(0,h);
    for(let x=0;x<=w+30;x+=30) g.lineTo(x,h*(.8+layer*.065)-Math.abs(Math.sin(x*.004*(layer+1)+layer*2)*Math.sin(x*.0017+layer))*h*.11); g.lineTo(w,h); g.fill();
    g.strokeStyle=g.fillStyle; g.lineCap='round';
    for(let i=0;i<14;i++){const x=(i*137+layer*61)%100/100*w, base=h*(.86+layer*.05), len=h*(.05+((i*53)%10)/100); g.lineWidth=(3+layer*2)*dpr; g.beginPath(); g.moveTo(x,h); g.lineTo(x,base); g.quadraticCurveTo(x+((i%2)?30:-30)*dpr,base-len*.5,x+((i%3)-1)*14*dpr,base-len); g.stroke()} }
}
function resize(){
  const r=cv.getBoundingClientRect(); if(!r.width)return; dpr=Math.min(devicePixelRatio||1,2); cv.width=r.width*dpr; cv.height=r.height*dpr;
  S=clamp(Math.min(r.width,r.height)/720,.5,1.6); W=r.width/S; H=r.height/S; paintBg();
  motes=Array.from({length:130},()=>({x:rnd(0,W),y:rnd(0,H),z:rnd(.2,1),p:rnd(0,TAU)}));
  if(G){G.p.x=clamp(G.p.x,0,W);G.p.y=clamp(G.p.y,0,H)}
}

/* ---------- run state ---------- */
const fx=[], texts=[], rings=[], bolts=[], polys=[]; let timers=[];
const later=(s,f)=>timers.push({s,f});
const TYPES={drift:{r:17,hp:1,sp:72,col:'#3df0d0'},tiny:{r:11,hp:1,sp:118,col:'#a5f08a'},dart:{r:15,hp:1,sp:90,col:'#ff6f59'},puff:{r:21,hp:1,sp:52,col:'#ffc65c'},shell:{r:25,hp:2,sp:48,col:'#6fb8ff'},
  split:{r:24,hp:1,sp:60,col:'#a5f08a'},ghost:{r:19,hp:1,sp:80,col:'#eefdf9'},crab:{r:24,hp:3,sp:56,col:'#ff9d6f'},gold:{r:20,hp:3,sp:125,col:'#ffd84d'},orb:{r:10,hp:1,sp:0,col:'#ff4d6d'},boss:{r:64,hp:8,sp:56,col:'#ff4d6d'}};
const BOSSES=[['وحش الأعماق','#ff4d6d'],['ملك القنافذ','#ffc65c'],['الأنقليس العظيم','#5ee6ff'],['ملكة القناديل','#ff8fc7']];
function addEnemy(type,x,y){
  const T=TYPES[type];
  if(x===undefined){const side=Math.random()*4|0; x=side<2?rnd(0,W):side===2?-25:W+25; y=side===0?-25:side===1?H+25:rnd(0,H)}
  const e={type,x,y,vx:0,vy:0,r:T.r,hp:T.hp,max:T.hp,col:T.col,ph:rnd(0,TAU),born:0,hit:0,still:0,stun:0,burn:0,mode:0,mt:rnd(.8,2),a:0,life:0,keep:0};
  if(type!=='orb'&&type!=='boss'&&type!=='gold'){const t=toughness(), n=Math.floor(t/2)+(Math.random()<(t%2)*.5?1:0)+(t>0&&Math.random()<.18?1:0); e.hp+=n; e.max+=n}
  G.en.push(e); return e;
}
function burst(x,y,col,n,sp){ for(let i=0;i<n&&fx.length<800;i++){const a=rnd(0,TAU),v=rnd(.2,1)*sp; fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.3,.8),m:.8,col,r:rnd(3,9)})} }
const say=(x,y,s,col,size=28,l=1)=>{ for(let i=0;i<6&&texts.some(t=>t.l>.3&&Math.abs(t.y-y)<52&&Math.abs(t.x-x)<200);i++)y+=56; texts.push({x,y,s,col,size,l}) };
function addScore(v){G.score+=Math.round(v);$('score').textContent=G.score}
const has=k=>G.fz.has(k);
const hittable=e=>!e.dead&&e.born>.5&&!(e.type==='ghost'&&Math.sin(e.life*1.8)<-.35);

function newRun(){
  const D=DIVERS[SV.diver], mode=SV.mode, hp=Math.max(1,4+sk('heart')+D.hp);
  G={mode,t:0,score:0,hp,maxhp:hp,lv:1,xp:0,need:7,p:{x:W/2,y:H*.62,tx:W/2,ty:H*.62},trail:[],len:0,en:[],pearls:[],items:[],shots:[],mines:[],vortex:[],orbs:[],up:{},fz:new Set(),
     spawn:.5,wave:18,waves:0,boss:null,nextBoss:mode==='boss'?5:60,bosses:0,bk:[0,0,0,0],zone:0,item:14,gold:32,chests:0,picked:0,
     guard:0,seenAt:{},best:0,kills:0,loops:0,combo:0,maxCombo:0,fusions:0,got:0,comboT:0,shake:0,flash:0,stop:0,slow:0,freeze:0,inv:0,hint:SV.stats.loops<3,
     shield:false,shieldT:0,revive:sk('revive')>0,cd:{pulse:0,frost:0,vortex:0},tut:null,auto:{missile:1,nova:3,laser:2,strike:2},achT:0,regen:0,vk:0,pending:sk('headstart')+(mode==='boss'?3:0),rerolls:sk('reroll')};
  for(const k in UP)G.up[k]=0; for(const k in D.up)G.up[k]=D.up[k]; G.edge=sk('edge');
  fx.length=texts.length=rings.length=bolts.length=polys.length=timers.length=0;
  for(let n=0;n<Math.min(2,sk('start'));n++){const pool=['thread','ripple','bolt','orbit','echo','magnet','missile','burn','mines','shards'].filter(k=>!G.up[k]); const k=pool[Math.random()*pool.length|0]; G.up[k]=1; later(.3+n*.3,()=>say(W/2,H*.5,UP[k].n,'#3df0d0',34,1.4))}
  G.shield=shieldTime()>0;
  if(mode!=='boss'&&SV.tut)for(let i=0;i<8;i++){const a=i/8*TAU; const e=addEnemy('drift',W/2+Math.cos(a)*65,H*.34+Math.sin(a)*55); e.born=1; e.still=2}
  fusionCheck(); paintBg();
}
function shieldTime(){const a=[0,45,36,28][sk('shield')], b=[0,35,28,22][G.up.bubble]; return a&&b?Math.min(a,b):a||b}
function fusionCheck(){
  for(const k in FUSE){ if(G.fz.has(k))continue; const [a,b]=FUSE[k].need, x=G.up[a], y=G.up[b];
    if(sk('master')?(x>0&&y>0&&Math.max(x,y)>=2):(x>=2&&y>=2)){ G.fz.add(k); G.fusions++; SV.found[k]=1; save(); snd.fuse(); G.flash=.35; fusedBanner(k) } }
}
function heal(n=1){ if(G.hp>=G.maxhp)return; G.hp=Math.min(G.maxhp,G.hp+n); snd.heal(); hud() }
function pearlDrop(x,y,n){for(let i=0;i<n&&G.pearls.length<260;i++){const v=Math.random()<.25*G.up.greed?2:1; G.pearls.push({x:x+rnd(-10,10),y:y+rnd(-10,10),vx:rnd(-140,140),vy:rnd(-140,140),l:12,v})}}
function itemDrop(x,y,type){ const pool=['bomb','clock','magnet','heart','bomb','magnet','heart']; G.items.push({type:type||pool[Math.random()*(G.hp<G.maxhp?7:3)|0],x:clamp(x,40,W-40),y:clamp(y,120,H-120),l:11}) }
function shot(x,y,a,speed,dmg,kind,life=1.1){ if(G.shots.length<90)G.shots.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,dmg,kind,l:life}) }
function damage(e,d,quiet){
  if(e.dead)return false;
  if(Math.random()<G.up.crit*.12+sk('crit')*.05){d*=2; if(!quiet)say(e.x,e.y-e.r,'حرج','#ffc65c',26,.5)}
  e.hp-=d; e.hit=.16;
  if(e.hp>0){ snd.clink(); burst(e.x,e.y,'#eefdf9',7,200); return false }
  e.dead=true; const boss=e.type==='boss';
  burst(e.x,e.y,e.col,boss?240:e.type==='orb'?6:16,boss?700:340); if(rings.length<60)rings.push({x:e.x,y:e.y,r:e.r,v:300,l:.35,col:e.col}); snd.pop(G.combo);
  if(e.type!=='orb'){
    G.kills++; pearlDrop(e.x,e.y,boss?22:e.type==='shell'||e.type==='crab'?3:1);
    if(G.up.shards)for(let i=0;i<1+G.up.shards;i++)shot(e.x,e.y,rnd(0,TAU),560,1,'shard',.35);
    if(G.up.vamp&&++G.vk>=[0,110,90,75][G.up.vamp]){G.vk=0;heal()}
    if(Math.random()<.008*(1+.35*sk('drops')))itemDrop(e.x,e.y);
  }
  if(has('zero')&&e.stun>0){rings.push({x:e.x,y:e.y,r:10,v:500,l:.25,col:'#6fb8ff'}); for(const o of G.en.slice())if(!o.dead&&o.type!=='boss'&&Math.hypot(o.x-e.x,o.y-e.y)<95+o.r)later(.06,()=>damage(o,1,true))}
  if(e.type==='puff'){ rings.push({x:e.x,y:e.y,r:10,v:620,l:.3,col:'#ffc65c'}); G.shake+=7; for(const o of G.en.slice())if(o!==e&&!o.dead&&o.type!=='boss'&&Math.hypot(o.x-e.x,o.y-e.y)<140+o.r){addScore(15);damage(o,1,true)} }
  if(e.type==='split')for(let i=0;i<3;i++){const o=addEnemy('tiny',e.x+rnd(-45,45),e.y+rnd(-45,45)); o.born=.2}
  if(e.type==='gold'){G.chests++; addScore(500); pearlDrop(e.x,e.y,14+sk('chest')*6); itemDrop(e.x-50,e.y); itemDrop(e.x+50,e.y); snd.coins(); say(e.x,e.y,'كنز','#ffd84d',52,1.3)}
  if(boss){ G.boss=null; G.bosses++; G.bk[e.kind]++; G.nextBoss=G.t+(G.mode==='boss'?8:60); addScore(2000*G.bosses); G.slow=.9; G.flash=.5; G.shake+=26; snd.bossDie(); heal(G.t<300?2:1);
    itemDrop(e.x-60,e.y+40,'heart'); itemDrop(e.x+60,e.y+40,'magnet'); if(G.mode==='boss')G.pending++;
    say(W/2,H*.3,'سقط الزعيم','#ffc65c',60,1.6); G.inv=Math.max(G.inv,1.5); for(const o of G.en)if(o.type==='orb')o.dead=true; G.zone++; later(1.2,()=>{paintBg(); G.flash=.35; say(W/2,H*.42,ZONES[G.zone%ZONES.length].n,'#eefdf9',48,2)}) }
  return true;
}
function arc(a,b){const pts=[{x:a.x,y:a.y}]; for(let i=1;i<7;i++)pts.push({x:a.x+(b.x-a.x)*i/7+rnd(-18,18),y:a.y+(b.y-a.y)*i/7+rnd(-18,18)}); pts.push({x:b.x,y:b.y}); bolts.push({pts,l:.2,w:8,col:'#3df0d0'})}
const nearest=(from,n,skipBoss)=>G.en.filter(e=>hittable(e)&&e.type!=='orb'&&!(skipBoss&&e.type==='boss')).sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y)).slice(0,n);
function zap(from,count){ const list=nearest(from,count,true); if(!list.length)return; snd.zap(); let p=from; for(const e of list){arc(p,e); addScore(10); damage(e,1); p=e} }
function blast(x,y,R,d,col){ rings.push({x,y,r:14,v:R*3,l:.33,col}); for(const e of G.en.slice())if(hittable(e)&&Math.hypot(e.x-x,e.y-y)<R+e.r){addScore(10);damage(e,e.type==='boss'?1:d,true)} }
function inside(x,y,Q){let c=false;for(let i=0,j=Q.length-1;i<Q.length;j=i++){const a=Q[i],b=Q[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
const area=Q=>Math.abs(Q.reduce((s,p,i)=>{const q=Q[(i+1)%Q.length];return s+p.x*q.y-q.x*p.y},0))/2;
function detonate(Q,echo){
  const c=Q.reduce((s,p)=>({x:s.x+p.x/Q.length,y:s.y+p.y/Q.length}),{x:0,y:0});
  const reach=G.up.ripple*22*(has('tide')?1.9:1);
  const near=e=>reach&&Q.some(p=>Math.hypot(p.x-e.x,p.y-e.y)<reach+e.r*.5);
  const hit=G.en.filter(e=>hittable(e)&&(inside(e.x,e.y,Q)||(e.type!=='boss'&&near(e))));
  const big=area(Q)>70000;
  polys.push({P:Q,l:.45,hot:hit.length>0});
  if(!echo){
    if(G.up.gravity){const hole=has('hole'); G.vortex.push({x:c.x,y:c.y,r:150+G.up.gravity*45+(hole?90:0),l:1.3,dmg:hole?3:0})}
    for(let i=0;i<G.up.mines&&G.mines.length<14;i++)G.mines.push({x:c.x+(i?rnd(-70,70):0),y:c.y+(i?rnd(-70,70):0),l:14,arm:.6});
  }
  if(!hit.length){ if(!echo)snd.loop(0); return }
  snd.loop(hit.length); let d=1+G.up.power+G.edge, kills=0; if(big)d+=G.up.giant;
  if(!echo){G.loops++;G.combo++;G.maxCombo=Math.max(G.maxCombo,G.combo);G.comboT=comboWindow()}
  for(const e of hit){let n=d; if(e.type==='boss'){n+=G.up.harpoon*2; if(big&&has('titan'))n*=2} else if(e.max>1)n+=G.up.harpoon; if(damage(e,n)&&e.type!=='orb')kills++}
  if(G.up.chill)for(const e of G.en)if(!e.dead&&e.type!=='boss'&&Math.hypot(e.x-c.x,e.y-c.y)<260)e.stun=1+G.up.chill*.5;
  if(kills){ const gain=kills*10*kills*(1+Math.min(G.combo,30)*(.12+sk('combo')*.04)); addScore(gain); say(c.x,c.y,'+'+Math.round(gain),'#eefdf9',24+Math.min(kills*3,34),.8) }
  G.shake+=Math.min(3+kills*1.5,16); G.stop=Math.min(kills*.005,.045); G.best=Math.max(G.best,kills);
  if(kills>=5){ G.flash=Math.min(.15+kills*.012,.38); if(kills>=12){snd.huge();G.slow=.28}else snd.big(); say(c.x,c.y-50,kills>=20?'خارقة':kills>=14?'أسطورية':kills>=9?'مذهلة':'رائعة','#ffc65c',52,1) }
  if(G.tut)tutLoop(kills);
  if(G.up.bolt)zap(c,G.up.bolt*(echo&&has('storm')?2:1));
  if(!echo)for(let i=1;i<=G.up.echo;i++)later(i*.4,()=>detonate(Q,true));
}
const comboWindow=()=>2.8+sk('chain')*.7+G.up.rhythm*.8;
/* the deep gets tougher: extra hit points for ordinary creatures */
const toughness=()=>{const t=G.mode==='rush'?G.t*2:G.t; return Math.floor(Math.max(0,t-120)/130)+Math.floor(Math.max(0,t-400)/28)};
function cross(a,b,c,d){const rx=b.x-a.x,ry=b.y-a.y,sx=d.x-c.x,sy=d.y-c.y,den=rx*sy-ry*sx;if(!den)return null;const t=((c.x-a.x)*sy-(c.y-a.y)*sx)/den,u=((c.x-a.x)*ry-(c.y-a.y)*rx)/den;return t>=0&&t<=1&&u>=0&&u<=1?{x:a.x+rx*t,y:a.y+ry*t}:null}
const maxLen=()=>1050*(1+.2*G.up.thread+.08*sk('line'));
const lenOf=Q=>Q.reduce((a,q,j)=>j?a+Math.hypot(q.x-Q[j-1].x,q.y-Q[j-1].y):0,0);
function close(Q){ if(area(Q)<=1200)return false; G.hint=false; detonate(Q,false); return true }
function addPoint(x,y){
  const T=G.trail, last=T[T.length-1], p={x,y};
  if(!last){T.push(p);return}
  const d=Math.hypot(x-last.x,y-last.y); if(d<7)return;
  let a=0;
  for(let i=T.length-2;i>=0;i--){
    a+=Math.hypot(T[i+1].x-T[i].x,T[i+1].y-T[i].y);
    let X=a>40?cross(last,p,T[i],T[i+1]):null;
    if(!X&&a>170&&Math.hypot(x-T[i].x,y-T[i].y)<26)X=T[i];
    if(X&&close([X,...T.slice(i+1)])){G.trail=[p]; G.len=0; return}
  }
  T.push(p); G.len+=d;
  while(G.len>maxLen()&&T.length>2){G.len-=Math.hypot(T[1].x-T[0].x,T[1].y-T[0].y);T.shift()}
}
/* lifting the finger near where the loop began also closes it */
function release(){const p=G.p,T=G.trail; if(state!=='play')return; addPoint(p.tx,p.ty); if(T!==G.trail||T.length<6)return;
  const z=T[T.length-1]; let a=0; for(let i=T.length-2;i>=0;i--){a+=Math.hypot(T[i+1].x-T[i].x,T[i+1].y-T[i].y); if(a>170&&Math.hypot(z.x-T[i].x,z.y-T[i].y)<80&&close(T.slice(i))){G.trail=[];G.len=0;return}}}
function hurt(){
  if(G.inv>0)return;
  if(G.shield){G.shield=false;G.shieldT=shieldTime();G.inv=1.1;G.shake+=10;snd.clink();rings.push({x:G.p.x,y:G.p.y,r:20,v:520,l:.45,col:'#6fb8ff'}); if(has('core')){blast(G.p.x,G.p.y,240,4,'#6fb8ff');heal()} hud();return}
  G.hp--; G.inv=1.6+sk('iframe')*.4; G.shake+=18; G.flash=.25; G.combo=0; snd.hurt(); burst(G.p.x,G.p.y,'#ff6f59',40,380); G.trail=[]; G.len=0; hud();
  if(sk('wrath'))blast(G.p.x,G.p.y,120+sk('wrath')*80,2,'#ff6f59');
  if(G.hp<=0){
    if(G.revive){G.revive=false;G.hp=1;G.inv=2.5;hud();say(W/2,H*.4,'الشرارة الأخيرة','#ffc65c',48,1.6);blast(G.p.x,G.p.y,520,4,'#ffc65c')} else {snd.die();end()}
  }
}
/* active skills (bought in the skill tree) */
const ACTIVE={pulse:{n:'النبضة',cd:()=>[0,20,15,11][sk('pulse')]},frost:{n:'التجميد',cd:()=>36-sk('frostC')*4},vortex:{n:'الدوّامة',cd:()=>[0,24,19,14][sk('vortex')]}};
function cast(k){
  if(state!=='play'||!sk(k)||G.cd[k]>0)return; G.cd[k]=ACTIVE[k].cd(); G.shake+=8;
  if(k==='pulse'){snd.pulse(); G.flash=.3; blast(G.p.x,G.p.y,250+sk('pulseR')*60,2+G.up.power+G.edge,'#3df0d0')}
  if(k==='frost'){G.freeze=1.2+sk('frost')*.6; snd.freeze(); G.flash=.3; say(W/2,H*.4,'تجمّد البحر','#6fb8ff',44,1)}
  if(k==='vortex'){snd.vortex(); G.vortex.push({x:G.p.x,y:clamp(G.p.y-170,100,H-100),r:360+sk('vortexR')*90,l:2.2,dmg:sk('vortexR')?sk('vortexR'):0})}
}
function collect(it){
  G.picked++; snd.item();
  if(it.type==='bomb'){say(it.x,it.y,'تطهير','#ff6f59',48,1); G.flash=.5; G.shake+=18; blast(G.p.x,G.p.y,Math.max(W,H)*.6,3,'#ff6f59'); snd.huge()}
  if(it.type==='clock'){say(it.x,it.y,'توقف الزمن','#6fb8ff',42,1); G.freeze=Math.max(G.freeze,2.5); snd.freeze()}
  if(it.type==='magnet'){say(it.x,it.y,'تيار','#ffc65c',42,1); for(const o of G.pearls){o.all=true;o.l=12}}
  if(it.type==='heart'){say(it.x,it.y,'قلب','#ff6f59',42,1); heal()}
}
/* the red fish cut the thread, so only a few may be alive at once */
const dartCap=()=>G.boss?Math.min(4,2+G.bosses):Math.min(10,3+Math.floor((G.mode==='rush'?G.t*2:G.t)/50));
const dartsAlive=()=>G.en.reduce((n,e)=>n+(!e.dead&&e.type==='dart'),0);
function spawnWave(){
  G.waves++; snd.wave(); say(W/2,H*.24,'موجة '+G.waves,'#ff6f59',46,1.3);
  const n=Math.min(12+G.waves*3,36), type=['drift','tiny','drift','dart','drift','ghost'][G.waves%6], R=Math.max(W,H)*.52, c={x:G.p.x,y:G.p.y};
  let room=dartCap()-dartsAlive();
  for(let i=0;i<n;i++){const a=i/n*TAU; addEnemy(type==='dart'&&(i%3||room--<=0)?'drift':type,clamp(c.x+Math.cos(a)*R,-30,W+30),clamp(c.y+Math.sin(a)*R,-30,H+30))}
}
function spawnBoss(){
  const kind=G.bosses%4, e=G.boss=addEnemy('boss',W/2,-80); e.kind=kind; e.born=.6; e.hp=e.max=7+G.bosses*8+G.bosses*G.bosses; e.mt=2; e.col=BOSSES[kind][1];
  if(kind===2){e.r=46;e.seg=Array.from({length:12},()=>({x:e.x,y:e.y}))}
  for(const o of G.en)if(o.type==='dart'||o.type==='crab'){o.dead=true;burst(o.x,o.y,o.col,10,200)}
  snd.boss(); say(W/2,H*.3,BOSSES[kind][0],e.col,56,1.8);
}
function bossThink(e,dt,ax,ay){
  e.mt-=dt*(e.hp<e.max/2?1.35:1); const lv=G.bosses;
  if(e.kind===0&&e.mt<0){snd.bossAct(); for(let i=Math.min(2,dartCap()-dartsAlive());i>0;i--)addEnemy('dart',e.x+rnd(-50,50),e.y+rnd(-50,50)); e.mt=G.bosses?5:7}
  if(e.kind===1&&e.mt<0){snd.bossAct(); const n=8+Math.min(lv*2,12); for(let i=0;i<n;i++){const a=i/n*TAU+G.t, o=addEnemy('orb',e.x,e.y); o.born=1; o.vx=Math.cos(a)*150; o.vy=Math.sin(a)*150} e.mt=2.9}
  if(e.kind===2){ if(e.mode===0&&e.mt<0){e.mode=1;e.mt=.95;e.dx=ax;e.dy=ay;snd.bossAct()} else if(e.mode===1&&e.mt<0){e.mode=2;e.mt=.7} else if(e.mode===2&&e.mt<0){e.mode=0;e.mt=2.6} }
  if(e.kind===3&&e.mt<0){snd.bossAct(); burst(e.x,e.y,e.col,40,300); e.x=rnd(120,W-120); e.y=rnd(160,H*.6); e.born=.1; const n=Math.min(8+Math.min(lv,8),18-G.en.length); for(let i=0;i<n;i++){const a=i/n*TAU; addEnemy('drift',e.x+Math.cos(a)*110,e.y+Math.sin(a)*110)} e.mt=3.6}
}
function autos(dt){
  const U=G.up, A=G.auto, p=G.p;
  if(U.missile&&(A.missile-=dt)<=0){A.missile=[0,2,1.6,1.3,1.1,.9][U.missile]; const t=nearest(p,1)[0]; if(t){snd.shot(); for(let i=0;i<1+(U.missile>>1);i++)shot(p.x,p.y,Math.atan2(t.y-p.y,t.x-p.x)+rnd(-.9,.9),430,1,'missile',2.2)}}
  if(U.nova&&(A.nova-=dt)<=0){A.nova=[0,10,8.5,7,5.5][U.nova]; snd.pulse(); G.shake+=6; blast(p.x,p.y,has('super')?Math.min(W,H)*.55:150+U.nova*20,1+(U.power>>1),'#ffc65c'); if(has('super'))strikes(3)}
  if(U.laser&&(A.laser-=dt)<=0){A.laser=[0,5,4.2,3.5,3][U.laser]; const t=nearest(p,1)[0]; if(t){snd.zap(); const base=Math.atan2(t.y-p.y,t.x-p.x);
    for(const off of has('prism')?[0,-.42,.42]:[0]){const a=base+off, cx=Math.cos(a), cy=Math.sin(a), end={x:p.x+cx*1500,y:p.y+cy*1500}; bolts.push({pts:[{x:p.x,y:p.y},end],l:.22,w:16,col:'#ffc65c'});
      for(const e of G.en.slice()){const dx=e.x-p.x,dy=e.y-p.y; if(hittable(e)&&dx*cx+dy*cy>0&&Math.abs(dx*cy-dy*cx)<e.r+12){addScore(10);damage(e,1,true)}}}}}
  if(U.strike&&(A.strike-=dt)<=0){A.strike=3.5; strikes(U.strike)}
}
function strikes(n){const pool=G.en.filter(hittable); for(let i=0;i<n&&pool.length;i++){const e=pool.splice(Math.random()*pool.length|0,1)[0]; arc({x:e.x+rnd(-60,60),y:-20},e); snd.zap(); addScore(10); damage(e,1,true)}}
function update(dt){
  G.t+=dt; G.inv-=dt; if((G.comboT-=dt)<=0)G.combo=0;
  for(const k in G.cd)G.cd[k]-=dt; G.freeze-=dt;
  if(shieldTime()&&!G.shield&&(G.shieldT-=dt)<=0){G.shield=true;snd.clink();hud()}
  if(sk('regen')&&(G.regen+=dt)>=[0,100,80,60][sk('regen')]){G.regen=0;heal()}
  const p=G.p;
  if(keys.size){p.tx+=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*640*dt; p.ty+=((keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0))*640*dt; drawing=true}
  p.tx=clamp(p.tx,8,W-8); p.ty=clamp(p.ty,8,H-8);
  const ox=p.x,oy=p.y, k=1-Math.exp(-dt*(40+G.up.rhythm*8+sk('swift')*6)); p.x+=(p.tx-p.x)*k; p.y+=(p.ty-p.y)*k;
  if(drawing){const n=Math.ceil(Math.hypot(p.x-ox,p.y-oy)/12)||1; for(let i=1;i<=n;i++)addPoint(ox+(p.x-ox)*i/n,oy+(p.y-oy)*i/n)}
  else if(G.trail.length){G.trail.splice(0,3); if(!G.trail.length)G.len=0}
  for(let i=timers.length-1;i>=0;i--){const t=timers[i]; if((t.s-=dt)<=0){timers.splice(i,1);t.f()}}
  autos(dt);

  if(G.tut)tutTick(dt);
  const frozen=G.freeze>0, rush=G.mode==='rush', bossMode=G.mode==='boss';
  if(!frozen&&!G.tut){
    if((G.spawn-=dt)<=0){
      if(G.en.length<Math.min((rush?36:20)+G.t*.45,G.boss||bossMode?14:90)){
        const tt=rush?G.t*2.2:G.t, r=Math.random();
        let type=tt>130&&r<.06?'crab':tt>50&&r<.12?'ghost':tt>40&&r<.18?'split':tt>45&&r<.26?'shell':tt>14&&r<.34?'puff':tt>10&&r<.46?'dart':tt>18&&r<.56?'tiny':'drift';
        if((type==='dart'&&dartsAlive()>=dartCap())||(G.boss&&(type==='dart'||type==='crab')))type='drift';
        if((type==='drift'||type==='tiny')&&Math.random()<.55){const e=addEnemy(type), m=3+(Math.random()*4|0); for(let i=0;i<m;i++)addEnemy(type,e.x+rnd(-60,60),e.y+rnd(-60,60))} else addEnemy(type);
      }
      G.spawn=Math.max(.22,.8-G.t*.004)*(G.boss?2.2:1)*(rush?.6:1)*(bossMode?2:1);
    }
    if(!G.boss&&!bossMode&&(G.wave-=dt)<=0&&G.nextBoss-G.t>12){spawnWave();G.wave=rush?12:19}
    if(!G.boss&&G.t>=G.nextBoss)spawnBoss();
    if((G.gold-=dt)<=0){G.gold=45-sk('chest')*7; const e=addEnemy('gold'); e.mt=9; snd.item(); say(W/2,H*.2,'سمكة الكنز','#ffd84d',38,1.3)}
  }
  if(!G.tut&&(G.item-=dt)<=0){G.item=24-sk('drops')*3; itemDrop(rnd(80,W-80),rnd(160,H-160))}
  if(rush&&G.t>=180){end(true);return}

  for(const v of G.vortex){ v.l-=dt; for(const e of G.en){if(e.dead||e.type==='boss'||e.type==='orb')continue; const dx=v.x-e.x,dy=v.y-e.y,d=Math.hypot(dx,dy); if(d<v.r&&d>14){const f=Math.min(d,620*dt); e.x+=dx/d*f-dy/d*f*.25; e.y+=dy/d*f+dx/d*f*.25}}
    if(v.l<=0&&v.dmg)blast(v.x,v.y,110,v.dmg+1,'#8fc2ff') }
  G.vortex=G.vortex.filter(v=>v.l>0);

  const slowF=1-G.up.frost*.09, hard=1+Math.min(G.t/300,.5)+Math.min(Math.max(0,G.t-400)/300,.9);
  const orbs=G.up.orbit, or=has('halo')?17:9, ORB=[]; for(let i=0;i<orbs;i++){const a=G.t*3.6+i/orbs*TAU, R=has('halo')?108:72; ORB.push({x:p.x+Math.cos(a)*R,y:p.y+Math.sin(a)*R})}
  G.orbs=ORB;
  const Tn0=G.trail;
  for(const e of G.en.slice()){
    if(e.dead)continue; e.born=Math.min(1,e.born+dt*2.6); e.hit-=dt; e.stun-=dt; e.burn-=dt;
    const still=frozen||e.stun>0; if(!still){e.ph+=dt*6; e.still-=dt; e.life+=dt}
    const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;
    if(e.type==='orb'){ if(!still){e.x+=e.vx*dt;e.y+=e.vy*dt} if(e.x<-30||e.x>W+30||e.y<-30||e.y>H+30){e.dead=true;continue} }
    else if(!still){
      let sp=TYPES[e.type].sp*slowF*(e.type==='boss'?1:hard), ax=dx/d, ay=dy/d;
      if(e.type==='drift'){const w=Math.sin(e.ph*.5)*.8; [ax,ay]=[ax-ay*w,ay+ax*w]}
      if(e.type==='tiny'){const w=Math.sin(e.ph*1.3)*.6; [ax,ay]=[ax-ay*w,ay+ax*w]}
      if(e.type==='dart'||e.type==='crab'){ e.mt-=dt; if(e.mode===0&&e.mt<0){e.mode=1;e.mt=.45;e.dx=ax;e.dy=ay} else if(e.mode===1&&e.mt<0){e.mode=2;e.mt=.45} else if(e.mode===2&&e.mt<0){e.mode=0;e.mt=rnd(.9,1.9)}
        if(e.mode===1)sp*=.1; if(e.mode===2){sp*=e.type==='crab'?5:6;ax=e.dx;ay=e.dy} }
      if(e.type==='gold'){ e.mt-=dt; if(e.mt<0){e.dead=true;continue} const w=Math.sin(e.ph*.4); ax=-ax+w*.9; ay=-ay-w*.9; if(e.x<60)ax=1; if(e.x>W-60)ax=-1; if(e.y<110)ay=1; if(e.y>H-90)ay=-1; const n=Math.hypot(ax,ay)||1; ax/=n; ay/=n }
      if(e.type==='boss'){ bossThink(e,dt,ax,ay); if(e.kind===2){sp=e.mode===2?470:e.mode===1?10:90; if(e.mode===2){ax=e.dx;ay=e.dy}} if(e.kind===3)sp*=.5 }
      if(e.still>0)sp=0;
      const s=1-Math.exp(-dt*(e.mode===2?16:4)); e.vx+=(ax*sp-e.vx)*s; e.vy+=(ay*sp-e.vy)*s; e.x+=e.vx*dt; e.y+=e.vy*dt; e.a=Math.atan2(e.vy,e.vx);
      if(e.type==='boss'&&e.kind===2){e.x=clamp(e.x,-60,W+60);e.y=clamp(e.y,-90,H+60); let q=e; for(const s of e.seg){const gx=s.x-q.x,gy=s.y-q.y,g=Math.hypot(gx,gy); if(g>26){s.x=q.x+gx/g*26;s.y=q.y+gy/g*26} q=s}}
    }
    if(e.born>=1){
      if(!e.counted&&e.x>0&&e.x<W&&e.y>0&&e.y<H)noteSeen(e);
      if(hittable(e)){
        for(const o of ORB) if(!e.dead&&e.hit<=(e.type==='boss'?-.7:0)&&Math.hypot(o.x-e.x,o.y-e.y)<e.r+or){addScore(10);damage(e,has('halo')?2:1,true)}
        if(!e.dead&&G.up.burn&&e.burn<=0&&e.type!=='orb') for(let i=0;i<Tn0.length-3;i+=2)if(Math.hypot(Tn0[i].x-e.x,Tn0[i].y-e.y)<e.r+6){e.burn=(e.type==='boss'?2.4:1.2-G.up.burn*.18); burst(Tn0[i].x,Tn0[i].y,'#ff9d4d',8,160); addScore(10); damage(e,1,true); break}
      }
      if(e.dead)continue;
      let touch=d<e.r*.72+8; if(e.seg)touch=touch||e.seg.some(s=>Math.hypot(p.x-s.x,p.y-s.y)<22);
      if(touch&&!still&&e.type!=='gold'){hurt(); if(state!=='play')return; if(e.type!=='boss'){e.dead=true;burst(e.x,e.y,e.col,16,240)}}
      if(!e.dead&&!still&&G.t>e.keep&&G.t>G.guard&&((e.type==='boss'||e.type==='dart'||e.type==='crab')&&e.mode===2)){const Tn=G.trail;
        for(let i=Tn.length-4;i>=0;i--)if(Math.hypot(Tn[i].x-e.x,Tn[i].y-e.y)<e.r*(e.type==='boss'?.6:1)){ if(Math.random()<sk('trail')*.35){e.keep=G.t+1.2; rings.push({x:Tn[i].x,y:Tn[i].y,r:6,v:200,l:.3,col:'#ffc65c'}); break} burst(Tn[i].x,Tn[i].y,'#ff6f59',14,220); G.trail=Tn.slice(i+1); G.len=lenOf(G.trail); G.guard=G.t+2.5; snd.cut(); break}}
    }
  }
  for(const s of G.shots){
    s.l-=dt;
    if(s.kind==='missile'){let best=null,bd=1e9; for(const e of G.en)if(hittable(e)&&e.type!=='orb'){const d=Math.hypot(e.x-s.x,e.y-s.y); if(d<bd){bd=d;best=e}} if(best){const k=1-Math.exp(-dt*7); s.vx+=((best.x-s.x)/bd*640-s.vx)*k; s.vy+=((best.y-s.y)/bd*640-s.vy)*k}}
    s.x+=s.vx*dt; s.y+=s.vy*dt;
    for(const e of G.en)if(hittable(e)&&Math.hypot(e.x-s.x,e.y-s.y)<e.r+7){ s.l=0; addScore(10); damage(e,s.dmg,true); if(s.kind==='missile'&&has('swarm'))blast(s.x,s.y,75,1,'#ff5530'); break }
  }
  G.shots=G.shots.filter(s=>s.l>0);
  for(const m of G.mines){ m.l-=dt; m.arm-=dt; if(m.arm<0&&G.en.some(e=>hittable(e)&&Math.hypot(e.x-m.x,e.y-m.y)<e.r+18)){m.l=0; snd.big(); G.shake+=5; blast(m.x,m.y,105,2+G.up.power,'#ff9d4d'); if(has('field'))for(let i=0;i<8;i++)shot(m.x,m.y,i/8*TAU,600,1,'shard',.45)} }
  G.mines=G.mines.filter(m=>m.l>0);
  G.en=G.en.filter(e=>!e.dead);

  const mr=(95+G.up.magnet*80)*(1+.25*sk('magnet'));
  G.pearls=G.pearls.filter(o=>{
    const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy)||1, pull=o.all||has('harvest'); o.l-=dt; if(d<mr||pull){const f=pull?5200:3600; o.vx+=dx/d*f*dt;o.vy+=dy/d*f*dt;o.vx*=.9;o.vy*=.9}else{o.vx*=.94;o.vy*=.94}
    o.x+=o.vx*dt;o.y+=o.vy*dt; if(d<28){G.xp+=o.v*(1+sk('xpgain')*.12)*(rush?1.4:1);G.got+=o.v;if(G.tut)G.tut.pearls++;snd.pick();addScore(2);return false} return o.l>0});
  G.items=G.items.filter(it=>{it.l-=dt; if(Math.hypot(p.x-it.x,p.y-it.y)<40){collect(it);return false} return it.l>0});
  if(state!=='play')return;
  hudTick();
  if((G.achT-=dt)<=0){G.achT=.6;checkAch(runStats())}
  if(!G.tut&&((G.pending>0&&G.t>1.2)||G.xp>=G.need))levelUp();
}
function fade(dt){
  for(const a of [fx,texts,rings,bolts,polys])for(let i=a.length-1;i>=0;i--){const o=a[i];o.l-=dt;if(o.l<=0)a.splice(i,1)}
  for(const f of fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=1-3*dt;f.vy*=1-3*dt}
  for(const r of rings)r.r+=r.v*dt; for(const t of texts)t.y-=40*dt;
  for(const m of motes){m.y-=m.z*(state==='play'?34:16)*dt;m.p+=dt;if(m.y<-4){m.y=H+4;m.x=rnd(0,W)}}
  if(G){G.shake*=Math.exp(-dt*9);G.flash=Math.max(0,G.flash-dt*1.5)}
}

/* ---------- drawing ---------- */
function creature(e){
  const s=e.born<1?Math.max(.1,e.born):1+Math.max(0,e.hit)*1.4, r=e.r*s;
  if(e.seg){ctx.save(); for(let i=e.seg.length-1;i>=0;i--){const q=e.seg[i],z=r*(.75-i*.04); ctx.globalCompositeOperation='lighter'; dot(q.x,q.y,z*2,e.col,.3); ctx.globalCompositeOperation='source-over'; ctx.fillStyle=i%2?'#155a72':e.col; ctx.beginPath(); ctx.arc(q.x,q.y,z*.8,0,TAU); ctx.fill()} ctx.restore()}
  ctx.save(); ctx.translate(e.x,e.y);
  if(e.type==='ghost')ctx.globalAlpha=Math.sin((e.life||0)*1.8)<-.35?.14:.9;
  const ga=ctx.globalAlpha;
  ctx.globalCompositeOperation='lighter'; dot(0,0,r*2.6,e.col,.38*ga); ctx.globalAlpha=ga; ctx.globalCompositeOperation='source-over';
  const body=e.hit>0?'#ffffff':e.col; ctx.lineCap='round'; ctx.lineJoin='round';
  const eyes=(x,y,z)=>{ctx.fillStyle='#03131a';ctx.beginPath();ctx.arc(-x,y,z,0,TAU);ctx.arc(x,y,z,0,TAU);ctx.fill()};
  if(e.type==='drift'||e.type==='ghost'){
    ctx.strokeStyle=body;ctx.lineWidth=2;
    for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*r*.32,r*.1);ctx.quadraticCurveTo(i*r*.4+Math.sin(e.ph+i)*r*.3,r*.8,i*r*.3+Math.sin(e.ph*1.3+i)*r*.35,r*1.5);ctx.stroke()}
    const q=1+Math.sin(e.ph)*.1; ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(0,0,r*q,r*.9/q,0,Math.PI,0);ctx.quadraticCurveTo(0,r*.45,-r*q,0);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.ellipse(-r*.35,-r*.55,r*.25,r*.13,-.5,0,TAU);ctx.fill(); eyes(r*.3,-r*.22,r*.14);
  } else if(e.type==='dart'||e.type==='tiny'||e.type==='gold'){
    ctx.rotate(e.a); const w=Math.sin(e.ph*3)*r*.4; ctx.fillStyle=body;
    ctx.beginPath();ctx.moveTo(r*1.35,0);ctx.quadraticCurveTo(0,-r*.95,-r*.8,0);ctx.quadraticCurveTo(0,r*.95,r*1.35,0);ctx.fill();
    ctx.beginPath();ctx.moveTo(-r*.6,0);ctx.lineTo(-r*1.5,-r*.6+w);ctx.lineTo(-r*1.2,w*.5);ctx.lineTo(-r*1.5,r*.6+w);ctx.fill();
    ctx.fillStyle='#03131a';ctx.beginPath();ctx.arc(r*.6,-r*.15,r*.16,0,TAU);ctx.fill();
    if(e.type==='gold'){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-r*.2,-r*.45);ctx.lineTo(-r*.2,r*.45);ctx.moveTo(r*.15,-r*.45);ctx.lineTo(r*.15,r*.45);ctx.stroke()}
    if(e.mode===1){ctx.strokeStyle='#ff6f59';ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(r*1.6,0);ctx.lineTo(r*10,0);ctx.stroke()}
  } else if(e.type==='puff'){
    const q=1+Math.sin(e.ph*1.5)*.08; ctx.strokeStyle=body;ctx.lineWidth=3;
    for(let i=0;i<12;i++){const a=i/12*TAU+e.ph*.1;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.8,Math.sin(a)*r*.8);ctx.lineTo(Math.cos(a)*r*1.35*q,Math.sin(a)*r*1.35*q);ctx.stroke()}
    ctx.fillStyle=body;ctx.beginPath();ctx.arc(0,0,r*.85*q,0,TAU);ctx.fill(); eyes(r*.3,-r*.1,r*.13); ctx.beginPath();ctx.arc(0,r*.35,r*.18,0,TAU);ctx.fill();
  } else if(e.type==='split'){
    ctx.fillStyle=body; const q=Math.sin(e.ph)*r*.1; for(let i=0;i<3;i++){const a=i/3*TAU+e.ph*.15;ctx.beginPath();ctx.arc(Math.cos(a)*(r*.45+q),Math.sin(a)*(r*.45+q),r*.6,0,TAU);ctx.fill()} eyes(r*.28,-r*.1,r*.13);
  } else if(e.type==='crab'){
    ctx.strokeStyle=body;ctx.lineWidth=4; for(const sx of [-1,1])for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(sx*r*.7,r*(i*.3-.2));ctx.lineTo(sx*r*1.35,r*(i*.35-.1)+Math.sin(e.ph*2+i)*4);ctx.stroke()}
    for(const sx of [-1,1]){ctx.beginPath();ctx.moveTo(sx*r*.5,-r*.4);ctx.lineTo(sx*r*.95,-r);ctx.stroke();ctx.fillStyle=body;ctx.beginPath();ctx.arc(sx*r*1.05,-r*1.05,r*.3,.6,TAU-.3);ctx.fill()}
    ctx.fillStyle=e.hp<3?'#7a3420':body;ctx.beginPath();ctx.ellipse(0,0,r,r*.7,0,0,TAU);ctx.fill();ctx.stroke(); eyes(r*.3,-r*.15,r*.14);
  } else if(e.type==='shell'){
    ctx.fillStyle=e.hp>1?'#12415c':body;ctx.strokeStyle=body;ctx.lineWidth=4;
    ctx.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU+e.ph*.08;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.stroke();
    ctx.lineWidth=2;for(let i=0;i<4;i++){const a=i/4*TAU+e.ph*.08;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);ctx.stroke()}
  } else if(e.type==='orb'){
    ctx.fillStyle=body;ctx.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU+e.ph,R=i%2?r*.55:r*1.2;ctx.lineTo(Math.cos(a)*R,Math.sin(a)*R)}ctx.fill();
  } else {
    ctx.strokeStyle=body; const k=e.kind, n=k===1?18:k===2?0:10;
    for(let i=0;i<n;i++){const a=i/n*TAU+(k===1?e.ph*.07:0);ctx.lineWidth=k===1?5:7;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.6,Math.sin(a)*r*.6);
      if(k===1)ctx.lineTo(Math.cos(a)*r*(i%2?1.35:1.75),Math.sin(a)*r*(i%2?1.35:1.75));
      else ctx.quadraticCurveTo(Math.cos(a+Math.sin(e.ph*.6+i)*.5)*r*1.2,Math.sin(a+Math.sin(e.ph*.6+i)*.5)*r*1.2,Math.cos(a+Math.sin(e.ph*.5+i*2)*.4)*r*1.65,Math.sin(a+Math.sin(e.ph*.5+i*2)*.4)*r*1.65);ctx.stroke()}
    ctx.fillStyle=e.hit>0?'#fff':['#5a0f22','#5a3a0f','#0f4a5a','#5a1a44'][k];ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,r*.85,0,TAU);ctx.fill();ctx.stroke();
    if((k===0||k===1)&&e.mt<.7){ctx.strokeStyle='#ff6f59';ctx.lineWidth=5;ctx.globalAlpha=.5+.5*Math.sin(clock*24);ctx.beginPath();ctx.arc(0,0,r*(1.3+e.mt*1.8),0,TAU);ctx.stroke();ctx.globalAlpha=1}
    if(k===3){ctx.fillStyle='#ffc65c';ctx.beginPath();ctx.moveTo(-r*.55,-r*.8);for(let i=0;i<5;i++)ctx.lineTo(-r*.55+i*r*.275,-r*(i%2?.95:1.4));ctx.lineTo(r*.55,-r*.8);ctx.fill()}
    ctx.fillStyle='#ffc65c';ctx.beginPath();ctx.ellipse(0,0,r*.42,r*.3,0,0,TAU);ctx.fill();
    ctx.fillStyle='#03131a';ctx.beginPath();ctx.ellipse(Math.cos(e.a)*r*.14,Math.sin(e.a)*r*.1,r*.09,r*.24,0,0,TAU);ctx.fill();
    ctx.strokeStyle='#eefdf9';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,r*1.08,-Math.PI/2,-Math.PI/2+TAU*Math.max(0,e.hp)/e.max);ctx.stroke();
    if(e.mode===1){ctx.strokeStyle='#ff6f59';ctx.lineWidth=4;ctx.setLineDash([12,12]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(e.dx*700,e.dy*700);ctx.stroke();ctx.setLineDash([])}
  }
  if(e.stun>0){ctx.strokeStyle='#8fc2ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r*1.25,0,TAU);ctx.stroke()}
  ctx.restore();
}
/* draws one creature into its own small canvas for the codex */
function portrait(c,key){
  const main=ctx; ctx=c.getContext('2d'); const w=c.width, boss=key.startsWith('boss'), kind=boss?+key[4]:0, type=boss?'boss':key;
  const e={type,kind,x:w/2,y:w/2,r:boss?w*.24:w*.23,col:boss?BOSSES[kind][1]:TYPES[type].col,born:1,hit:0,ph:1.3,a:0,mode:0,mt:9,stun:0,life:0,hp:3,max:3};
  if(type==='dart'||type==='tiny'||type==='gold'){e.x+=w*.04}
  if(type==='drift'||type==='ghost'){e.y-=w*.08}
  if(kind===2&&boss){e.r=w*.17; e.x=w*.64; e.y=w*.4; e.seg=Array.from({length:9},(_,i)=>({x:e.x-i*w*.055,y:e.y+Math.sin(i*.8)*w*.14+i*w*.02}))}
  ctx.clearRect(0,0,w,w); creature(e); ctx=main;
}
function noteSeen(e){
  e.counted=1; const k=e.type==='boss'?'boss'+e.kind:e.type;
  /* one meeting per kind every 20 seconds, so a whole swarm counts once */
  if(!BEASTS[k]||G.t-(G.seenAt[k]??-99)<20)return; G.seenAt[k]=G.t; SV.seen[k]=(SV.seen[k]||0)+1;
  if(SV.seen[k]===4)toast('كائن جديد في الدليل',BEASTS[k][0]); if(SV.seen[k]<=4)save();
}
function item(it){
  const col={bomb:'#ff6f59',clock:'#6fb8ff',magnet:'#ffc65c',heart:'#ff8fa0'}[it.type], y=it.y+Math.sin(clock*3+it.x)*6; if(it.l<3&&Math.sin(it.l*16)<0)return;
  ctx.globalCompositeOperation='lighter'; dot(it.x,y,48,col,.5); ctx.globalCompositeOperation='source-over';
  ctx.strokeStyle=col;ctx.fillStyle='#06212c';ctx.lineWidth=3;ctx.beginPath();ctx.arc(it.x,y,22,0,TAU);ctx.fill();ctx.stroke();
  ctx.save();ctx.translate(it.x-14,y-14);ctx.scale(1.17,1.17);ctx.lineWidth=2;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle='#eefdf9';ctx.stroke(ITEMPATH[it.type]);ctx.restore();
}
const ITEMPATH={bomb:new Path2D('M11 7a7 7 0 1 0 .1 0M15 9l3-3M18 3v3h3'),clock:new Path2D('M12 3a9 9 0 1 0 .1 0M12 7v5l4 2'),magnet:new Path2D('M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4z'),heart:new Path2D('M12 20S3 14 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 14 12 20 12 20z')};
function path(Q,cl){ctx.beginPath();Q.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));if(cl)ctx.closePath()}
const inRun=()=>state==='play'||state==='level'||state==='paused'||state==='over';
function render(){
  ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(bg,0,0);
  const sh=G&&inRun()&&!calm&&SV.opts.shake?Math.min(G.shake,22):0;
  ctx.setTransform(dpr*S,0,0,dpr*S,rnd(-sh,sh)*dpr*S*.6,rnd(-sh,sh)*dpr*S*.6);
  const Z=ZONES[(inRun()?G.zone:0)%ZONES.length];
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){const x=W*(i+.5)/6+Math.sin(clock*.3+i*1.7)*90; ctx.fillStyle=`rgba(${Z.ray},${.022+.012*Math.sin(clock*.8+i)})`;ctx.beginPath();ctx.moveTo(x-30,-20);ctx.lineTo(x+40,-20);ctx.lineTo(x+170,H);ctx.lineTo(x-90,H);ctx.fill()}
  for(const m of motes)dot(m.x+Math.sin(m.p)*8*m.z,m.y,2+m.z*5,Z.m,.15+m.z*.3);
  if(inRun()){
    for(const q of polys){const a=q.l/.45; path(q.P,true); ctx.fillStyle=q.hot?`rgba(120,255,225,${a*.34})`:`rgba(120,200,210,${a*.12})`; ctx.fill(); ctx.strokeStyle=`rgba(238,253,249,${a})`;ctx.lineWidth=2+a*7;ctx.stroke()}
    for(const v of G.vortex){ctx.strokeStyle='rgba(143,194,255,.45)';ctx.lineWidth=3; for(let i=0;i<5;i++){const a=clock*7+i*TAU/5; ctx.beginPath(); for(let j=0;j<=12;j++){const q=j/12, R=v.r*.6*(1-q), b=a+q*3.4; ctx[j?'lineTo':'moveTo'](v.x+Math.cos(b)*R,v.y+Math.sin(b)*R)} ctx.stroke()} dot(v.x,v.y,60,'#8fc2ff',.8)}
    for(const o of G.pearls){const a=o.l<3?(Math.sin(o.l*16)>0?1:.3):1; dot(o.x,o.y,o.v>1?19:13,'#ffc65c',a); dot(o.x,o.y,5,'#ffffff',a)}
    for(const m of G.mines){dot(m.x,m.y,20+Math.sin(clock*8+m.x)*4,'#ff9d4d',.8); dot(m.x,m.y,7,'#ffffff')}
    ctx.globalCompositeOperation='source-over';
    for(const e of G.en)creature(e);
    ctx.fillStyle='#eefdf9'; for(const e of G.en)if(e.hp>1&&e.type!=='boss'&&e.type!=='gold'){const n=Math.min(Math.ceil(e.hp),8); for(let i=0;i<n;i++){ctx.beginPath();ctx.arc(e.x+(i-(n-1)/2)*8,e.y-e.r*e.born-10,3,0,TAU);ctx.fill()}}
    for(const it of G.items)item(it);
    ctx.globalCompositeOperation='lighter';
    if(G.freeze>0){ctx.fillStyle='rgba(60,120,220,.14)';ctx.fillRect(-30,-30,W+60,H+60)}
    for(const s of G.shots){const c=s.kind==='shard'?'#a5f08a':'#ffc65c'; dot(s.x,s.y,14,c); dot(s.x-s.vx*.02,s.y-s.vy*.02,9,c,.6); dot(s.x,s.y,5,'#ffffff')}
    const T=[...G.trail,G.p];
    if(G.trail.length){ctx.lineCap=ctx.lineJoin='round'; const hot=Math.min(G.combo,10)/10, col=G.up.burn?'255,150,70':hot>.5?'255,198,92':'61,240,208';
      for(const [w,a] of [[24,.09],[12,.28],[4,1]]){path(T);ctx.lineWidth=w;ctx.strokeStyle=w===4?'#eefdf9':`rgba(${col},${a})`;ctx.stroke()}
      dot(T[0].x,T[0].y,14,'#3df0d0',.8)}
    for(const o of G.orbs){const R=has('halo')?17:9; dot(o.x,o.y,R*2.6,'#ffc65c',.85); dot(o.x,o.y,R,'#ffffff')}
    if(G.inv<=0||Math.sin(clock*30)>0){const q=1+Math.sin(clock*8)*.1; dot(G.p.x,G.p.y,48*q,AVA[SV.diver][0],.75); dot(G.p.x,G.p.y,19,'#ffffff')}
    if(G.shield){ctx.strokeStyle='rgba(111,184,255,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(G.p.x,G.p.y,24+Math.sin(clock*5)*2,0,TAU);ctx.stroke()}
    for(const b of bolts){path(b.pts);ctx.strokeStyle=b.col;ctx.lineWidth=b.w;ctx.globalAlpha=Math.min(1,b.l*4);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=b.w*.3;ctx.stroke();ctx.globalAlpha=1}
    for(const r of rings){ctx.strokeStyle=r.col;ctx.globalAlpha=clamp(r.l*2.4,0,1);ctx.lineWidth=2+r.l*10;ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,TAU);ctx.stroke()} ctx.globalAlpha=1;
    for(const f of fx)dot(f.x,f.y,f.r*(.6+f.l),f.col,clamp(f.l/f.m*1.6,0,1));
    ctx.globalCompositeOperation='source-over';
    ctx.textAlign='center';
    for(const t of texts){ctx.direction=t.s[0]==='+'?'ltr':'rtl';ctx.globalAlpha=clamp(t.l*2.5,0,1);const z=t.size*Math.min(1,W/900+.2);ctx.font=`400 ${z}px Lal,sans-serif`;ctx.lineWidth=6;ctx.strokeStyle='#03131a';const x=clamp(t.x,130,W-130);ctx.strokeText(t.s,x,t.y);ctx.fillStyle=t.col;ctx.fillText(t.s,x,t.y)} ctx.globalAlpha=1;ctx.direction='rtl';
    const top=150/S;
    if(G.boss){ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(W/2-120,top,240,9);ctx.fillStyle=G.boss.col;ctx.fillRect(W/2-120,top,240*Math.max(0,G.boss.hp)/G.boss.max,9)}
    if(G.combo>1&&state==='play'){ctx.font=`400 ${28+Math.min(G.combo,18)}px Lal,sans-serif`;ctx.fillStyle='#ffc65c';ctx.fillText('سلسلة '+G.combo,W/2,top+52); ctx.fillRect(W/2-50,top+62,100*clamp(G.comboT/comboWindow(),0,1),5)}
    if(G.hint&&state==='play'&&G.mode!=='boss'&&G.t<20){const y=H*.34,a=clock*3; ctx.strokeStyle='rgba(238,253,249,.55)';ctx.lineWidth=3;ctx.setLineDash([10,12]);ctx.beginPath();ctx.arc(W/2,y,125,0,TAU);ctx.stroke();ctx.setLineDash([]); dot(W/2+Math.cos(a)*125,y+Math.sin(a)*125,20,'#ffffff');
      ctx.font="600 20px Alx,sans-serif";ctx.fillStyle='#eefdf9';if(!G.tut)ctx.fillText('اسحب حولها وأغلق الحلقة',W/2,y+175)}
    if(G.flash>0&&!calm&&SV.opts.shake){ctx.fillStyle=`rgba(200,255,240,${G.flash*.55})`;ctx.fillRect(-30,-30,W+60,H+60)}
  } else {
    for(let i=0;i<8;i++){const x=((W*(.07+i*.137)+Math.sin(clock*.3+i)*60)%W+W)%W,y=H*(.5+.4*Math.sin(clock*.22+i*2)); creature({type:i%3===1?'dart':'drift',x,y,r:13+i%3*6,col:['#3df0d0','#ff6f59','#ffc65c','#6fb8ff'][i%4],born:1,hit:0,ph:clock*3+i,a:Math.sin(clock*.3+i)*.5,mode:0,stun:0})}
    ctx.globalCompositeOperation='source-over'; ctx.fillStyle='rgba(3,19,26,.3)';ctx.fillRect(0,0,W,H) }
  ctx.globalCompositeOperation='source-over';
}
