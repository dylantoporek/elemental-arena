// Real game logic, with a fixed clock and no practice-mode healing.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
function exercise(){
 let checks=0,seed=31;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const check=(ok,msg)=>{if(!ok)throw Error(msg);checks++};
 const near=(a,b)=>Math.abs(a-b)<.0001;
 const frame=()=>{hitstop=0;update(1/60);fx(1/60)};
 const fresh=(guard=false,d=142)=>{
  style='practice';drill=guard?1:0;start();muted=true;
  P.x=-d/2;A.x=d/2;P.y=A.y=0;P.face=0;A.face=Math.PI;P.mana=A.mana=100
 };
 gDraw=()=>{};
 check(spellList.length===55&&Object.keys(S).length===55,'55 distinct spells');
 for(const a of ORDER)for(const b of ORDER)for(const c of ORDER){
  const s=spellOf([a,b,c]);
  check(s&&s===spellOf([c,a,b])&&s===spellOf([b,a,c]),'order '+[a,b,c]);
  check(s.cost===(a===b&&b===c?50:60),'triple cost');
  if(a===b)check(s.els[0]===a,'repeated element leads');
 }
 const book=document.getElementById('spells');
 check(book.children.length===55&&!book.textContent.includes('undefined'),'spell book');
 for(const card of document.querySelectorAll('.cards .card')){
  const vals=card.querySelectorAll('.damage strong');
  check(vals.length===2&&[...vals].every(v=>Number.isFinite(+v.textContent)),card.textContent)
 }
 const tier=document.getElementById('bookTier');
 tier.value='dragon';filterBook();
 check(book.querySelectorAll('article:not([hidden])').length===5,'dragon filter');
 tier.value='';filterBook();
 let burnLoss=0,direct=0,first=-1,tick=0;
 const damage=dmgF;
 const parry=spellParry;
 spellParry=f=>{if(f===A&&first<0)first=tick;return parry(f)};
 dmgF=(target,value,src,quiet)=>{
  if(!quiet&&target===A&&src===P){direct+=value;if(first<0)first=tick}
  if(target===P&&quiet)burnLoss+=value;
  damage(target,value,src,quiet)
 };
 const report=[];
 for(const s of spellList){
  const stats=[...book.querySelector('[data-key="'+s.key+'"]').querySelectorAll('strong')].map(x=>+x.textContent);
  check(stats.length===2&&near(stats[1],stats[0]*.6),s.n+' guarded card');
  fresh();style='mixed';P.mana=s.cost-1;
  for(const e of s.els)queue(P,e);
  P.ctl.cast=true;frame();
  check(!P.cast&&P.q.length===s.els.length,s.n+' under cost');
  const hits=[];let contact;
  for(const guard of [false,true]){
   fresh(guard);style='mixed';P.mana=s.cost;
   for(const e of s.els)queue(P,e);
   P.ctl.cast=true;direct=0;first=-1;tick=0;frame();
   check(P.spell===s&&P.mana<.1&&!P.q.length,s.n+' cost and queue');
   style='practice';
   let slide=0,freeze=0;
   for(tick=1;tick<285;tick++){
    frame();
    if(A.guardSlide)slide=Math.max(slide,Math.hypot(A.guardSlide.x,A.guardSlide.y));
    freeze=Math.max(freeze,A.stun);
    if(proj.length&&tick%3===0){
     for(const p of proj){
      const v=Math.hypot(p.vx,p.vy)||1;
      p.vis.upd(p,.05,tick/60,W3(p.x,p.y,p.h),{x:-p.vx/v,z:-p.vy/v})
     }
    }
   }
   check(Number.isFinite(A.hp)&&direct>0,s.n+' connects '+guard);
   if(!guard)contact=first;
   else{
    const control=s.bind||s.pull||['sink','glacier','magnet','tornado'].includes(s.heavy);
    const cap=[0,1.15,3.6,8.5][s.els.length];
    check(control?slide===0:slide>0&&slide<=cap+.001,s.n+' guarded slide '+slide);
    if(s.heavy==='glacier')check(near(freeze,1.15),'guard does not shorten the freeze');
    if(s.heavy==='water')check(near(direct,s.dmg*.6)&&A.x<76,'guard stops carry before the remote crash')
   }
   const max=(s.heavy==='cloud'?1:s.wetBonus||1)*stats[+guard];
   check(direct<=max+.001,s.n+' hit cap '+direct+' vs '+max);
   if(!s.falloff&&s.heavy!=='tornado'&&!(guard&&s.heavy==='water'))
    check(near(direct,stats[+guard]),s.n+' card '+direct+' vs '+stats[+guard]);
   hits.push([+direct.toFixed(2),+(A.maxHp-A.hp).toFixed(2)])
  }
  if(s.heavy==='fire'||s.heavy==='magma')
   check(hits[1][1]<hits[0][1]&&hits[0][1]<35,s.n+' lingering fire');
  report.push([s.n,...hits]);
  // Raise guard two simulation frames before the first actual contact.
  fresh();P.q=s.els.slice();P.ctl.cast=true;direct=0;
  const practice=drillThink;
  for(tick=0;tick<=contact+3&&!A.blinks;tick++){
   if(tick===contact-2)drillThink=()=>{A.ctl.guard=true;A.ctl.mx=0;A.ctl.my=-1};
   frame()
  }
  drillThink=practice;
  check(A.blinks===1&&A.pWin===0&&A.y<-95&&direct===0&&!A.boundT,s.n+' vanish '+[contact,A.blinks,A.y,direct]);
 }
 spellParry=parry;
 fresh();P.q=['air','fire','air'];queue(P,'water');
 check(P.q.join()==='fire,air,water','fourth element rotates queue');
 // Guard edge through actual keyboard handling. Holding early should block normally.
 for(const early of [true,false]){
  fresh(false,38);
  if(early){keys.KeyK=true;for(let i=0;i<12;i++)frame()}
  else{keys.KeyD=true;padKey('KeyK',true);padKey('KeyK',false)}
  castSpell(A,P,S.earth);frame();
  check(early?near(P.hp,P.maxHp-11.4)&&!P.blinks:P.blinks===1&&P.y>95&&P.hp===P.maxHp,'keyboard guard '+early)
 }
 fresh();P.x=AR-FR-1;P.guard=true;P.ctl.mx=1;P.pWin=.09;
 check(spellParry(P)&&Math.hypot(P.x,P.y)<=AR-FR&&Math.abs(P.y)>35,'rim fallback');
 fresh();P.guard=true;P.pWin=.1;P.ctl.mx=1;
 solids=[{k:'box',x:0,y:0,w:24,d:220,top:150,bot:0}];
 check(spellParry(P)&&P.x<=-30,'solid blocks blink');
 fresh();P.boundT=.75;keys.KeyD=true;P.ctl.dash=P.ctl.jump=true;
 for(let i=0;i<12;i++)frame();
 check(P.y===0&&P.onG&&P.dashT===0,'bound feet');
 keys.KeyK=true;frame();check(P.guard&&P.pWin>0,'bound guard');
 keys.KeyK=false;for(let i=0;i<53;i++)frame();
 check(P.y>10,'bind ends');
 keys.KeyD=keys.KeyK=false;
 fresh(false,38);
 const pad={connected:true,mapping:'standard',axes:[-1,0,0,0],
  buttons:Array.from({length:18},(_,i)=>({pressed:i===5,value:i===5?1:0}))};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
 padPoll(1/60);castSpell(A,P,S.earth);frame();
 check(P.blinks===1&&P.y<-95&&P.hp===P.maxHp,'guard button and left stick');
 pad.buttons[5]={pressed:false,value:0};pad.axes[0]=0;padPoll(1/60);
 // Exercise the real rig through wind-up and release, including the
 // procedural gestures. A bad IK target can poison future animations.
 for(const s of TRIPLES){
  fresh(false,320);P.q=s.els.slice();P.ctl.cast=true;
  for(let i=0;i<56;i++){
   frame();syncModel(models.P,P,A,i/60,1/60);
   if(i===20||i===45){
    const gesture=formGesture(P);
    check(gesture===(s.dragon?null:s.bind?'press':s.els[0]),s.n+' cast gesture');
    for(const side of ['L','R']){
     const b=models.P.bones,arm=b['DEF-upper_arm'+side],hand=b['DEF-hand'+side];
     const reach=arm.getWorldPosition(new THREE.Vector3()).distanceTo(hand.getWorldPosition(new THREE.Vector3()));
     check(reach>.1&&reach<.95,s.n+' finite arm reach '+reach)
    }
   }
  }
 }
 const flying=TRIPLES.filter(s=>!s.bind),seals=TRIPLES.filter(s=>s.bind);
 check(flying.length===27&&seals.length===8,'all triple casts accounted for');
 check(new Set(TRIPLES.filter(s=>!s.dragon).map(s=>s.form)).size===30,'distinct forms');
 for(const s of seals){
  for(const hz of [30,60,120]){
   for(const escape of ['stay','jump','dodge','run','late dodge']){
    fresh(false,155);
    burnLoss=0;
    castSpell(A,P,s);
    const mark=heavies[0],x=P.x,y=P.y;
    check(!proj.length&&mark.k==='seal'&&near(mark.x,x)&&near(mark.y,y)&&mark.m.parent===scene,s.n+' mark');
    for(let i=0;i<Math.ceil(SEAL_DELAY*hz)+2;i++){
     if(escape==='jump'&&i===3)P.ctl.jump=true;
     if((escape==='dodge'&&i===0)||(escape==='late dodge'&&i===Math.floor(.38*hz)))P.ctl.dash=true;
     if(escape==='run')keys.KeyD=true;
     hitstop=0;update(1/hz);fx(1/hz);
     if((i+1)/hz<SEAL_DELAY-1e-6)check(P.hp===P.maxHp&&!P.boundT,s.n+' early trigger')
    }
    check(mark.erupt&&mark.x===x&&mark.y===y,s.n+' fixed position');
    check(escape==='stay'?near(P.hp+burnLoss,P.maxHp-s.dmg)&&P.boundT>0:P.hp===P.maxHp&&!P.boundT,
     s.n+' '+escape+' at '+hz+'Hz '+[P.hp,P.x,P.y,P.z,P.boundT]);
    const loss=P.hp+burnLoss;keys.KeyD=false;
    for(let i=0;i<110;i++)frame();
    const burn=escape==='stay'?(s.burn||0)*BURN_DPS:0;
    check(near(burnLoss,burn),s.n+' burn after contact only '+[hz,escape,burnLoss,burn]);
    check(near(P.hp+burnLoss,loss)&&!P.boundT&&!heavies.length&&!mark.m.parent,s.n+' one pulse and cleanup')
   }
  }
  fresh();castSpell(P,A,s);A.x+=SEAL_RADIUS+1;heavyUpdate(.46);
  check(A.hp===A.maxHp&&!A.boundT,s.n+' outside warning');
  fresh();castSpell(P,A,s);A.z=120;heavyUpdate(.46);
  check(A.hp===A.maxHp&&!A.boundT,s.n+' another floor');
  fresh(true);for(let i=0;i<14;i++)frame();castSpell(P,A,s);heavyUpdate(.46);
  check(near(A.hp,A.maxHp-s.dmg*.6)&&near(A.boundT,s.bind)&&!A.guardSlide,s.n+' guard reduces damage but still binds');
  fresh();A.q=['air'];raiseWall(A);castSpell(P,A,s);heavyUpdate(.46);
  check(!proj.length&&walls[0].hp===WALL.air.hp&&A.boundT>0,s.n+' no projectile reflection');
  fresh(false,460);castSpell(P,A,s);heavyUpdate(.46);
  check(near(heavies[0].x-P.x,360)&&!A.boundT,s.n+' max range');
  fresh();lockOn=false;P.face=Math.PI/2;castSpell(P,A,s);
  check(near(heavies[0].x,P.x)&&heavies[0].y>P.y&&!proj.length,s.n+' free aim')
 }
 dmgF=damage;
 for(const s of flying)for(const el of ORDER){
  fresh(false,240);A.q=[el];raiseWall(A);castSpell(P,A,s);
  const shot=proj[0],wall=walls[0],lead=s.els[0];
  const stop=wallVsSpell(wall,shot);
  check(shot.els.length===1&&shot.els[0]===lead&&Number.isFinite(wall.hp),s.n+' wall identity '+el);
  if(BEATS[lead]===el)check(!stop&&near(shot.dmg,s.dmg*.6*(el==='air'?1.35:1)),s.n+' pierce '+el);
  else if(el==='air')check(!stop&&shot.o===A&&shot.vx<0,s.n+' deflect');
  else check(stop,s.n+' stop '+el)
 }
 // Resolve every unordered triple matchup through the same instant
 // clash path as Battle Royale. Matching spells should cancel cleanly.
 for(const [i,left] of flying.entries())for(const right of flying.slice(i)){
  fresh(false,280);
  castSpell(P,A,left);castSpell(A,P,right);
  const [a,b]=proj;
  quickClash(a,b);
  check((a.dead||b.dead)&&[a.dmg,b.dmg,a.pw,b.pw].every(Number.isFinite)&&
   (left!==right||a.dead&&b.dead),left.n+' vs '+right.n)
 }
 // A setup can immobilize a group. One timely guard should protect
 // the target of an arc without cancelling the hit on the primary.
 startRoyale();
 Object.assign(P,{x:-150,y:0,face:0});
 const [one,two,three]=foes;
 Object.assign(one,{x:0,y:0});
 Object.assign(two,{x:0,y:46});
 Object.assign(three,{x:0,y:-55,guard:true});
 const freeze=spellOf(['earth','air','water']);
 P.brTarget=tgt=one;lockOn=true;
 castSpell(P,one,freeze);heavyUpdate(.46);
 check(one.hp===one.maxHp-18&&two.hp===two.maxHp-9&&near(three.hp,three.maxHp-5.4),'area hit and guarded splash');
 check(one.boundT===1&&two.boundT===.5&&three.boundT===.5&&!three.guardSlide,'guarded secondary is bound in place');
 for(let n=0;n<12;n++)upd(two,one,1/60,true);
 two.ctl.guard=true;two.ctl.mx=1;upd(two,one,1/60,true);
 castSpell(P,one,spellOf(['lightning','fire','lightning']));hitF(one,proj[0]);
 check(one.hp===one.maxHp-47&&two.blinks===1&&two.hp===two.maxHp-9&&near(three.hp,three.maxHp-5.4),'arc vanish '+[one.hp,two.hp,three.hp,two.blinks,two.stun,two.guard,two.pWin]);
 // A replay of the cast must show the original mark, even if the target
 // has moved by the time the next snapshot arrives.
 fresh();P.nCast=7;castSpell(P,A,freeze);const snapshot=rec(P);
 clearHeavies();P.x+=114;A.pup=true;
 castSpell(A,P,freeze);receiveSeal(A,snapshot);receiveSeal(A,snapshot);
 check(!proj.length&&heavies.length===1&&near(heavies[0].x,snapshot.seal.x),'one synchronized mark');
 start();check(!heavies.length,'restart during warning');
 return {checks,report}
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await browser.newPage(),errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const src=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('if(training())for(const f of[P,A])','if(false)for(const f of[P,A])');
  const pos=src.lastIndexOf('requestAnimationFrame(frame);');
  assert(pos>0);
  const html=src.slice(0,pos)+'window.ready=()=>models.P.rig;window.exercise='+exercise.toString()+';'+src.slice(pos+'requestAnimationFrame(frame);'.length);
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='http://arena.test')return r.abort();
   return r.fulfill(u.pathname==='/'?{body:html,contentType:'text/html'}:{path:path.join(root,u.pathname)})
  });
  await p.goto('http://arena.test/');
  await p.waitForFunction(()=>window.ready?.(),null,{timeout:60000});
  const {checks,report}=await p.evaluate(()=>exercise());
  if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2));
  assert.deepEqual(errors,[]);console.log(checks+' spell checks passed');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
