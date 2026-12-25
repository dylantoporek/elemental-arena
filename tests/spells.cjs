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
 let direct=0,first=-1,tick=0;
 const damage=dmgF;
 const parry=spellParry;
 spellParry=f=>{if(f===A&&first<0)first=tick;return parry(f)};
 dmgF=(target,value,src,quiet)=>{
  if(!quiet&&target===A&&src===P){direct+=value;if(first<0)first=tick}
  damage(target,value,src,quiet)
 };
 const report=[];
 for(const s of spellList){
  const stats=[...book.querySelector('[data-key="'+s.key+'"]').querySelectorAll('strong')].map(x=>+x.textContent);
  check(stats.length===2&&near(stats[1],stats[0]*.6),s.n+' guarded card');
  fresh();P.mana=s.cost-1;
  for(const e of s.els)queue(P,e);
  P.ctl.cast=true;frame();
  check(!P.cast&&P.q.length===s.els.length,s.n+' under cost');
  const hits=[];let contact;
  for(const guard of [false,true]){
   fresh(guard);P.mana=s.cost;
   for(const e of s.els)queue(P,e);
   P.ctl.cast=true;direct=0;first=-1;tick=0;frame();
   check(P.spell===s&&P.mana<.1&&!P.q.length,s.n+' cost and queue');
   for(tick=1;tick<285;tick++){
    frame();
    if(proj.length&&tick%3===0){
     for(const p of proj){
      const v=Math.hypot(p.vx,p.vy)||1;
      p.vis.upd(p,.05,tick/60,W3(p.x,p.y,p.h),{x:-p.vx/v,z:-p.vy/v})
     }
    }
   }
   check(Number.isFinite(A.hp)&&direct>0,s.n+' connects '+guard);
   if(!guard)contact=first;
   const max=(s.heavy==='cloud'?1:s.wetBonus||1)*stats[+guard];
   check(direct<=max+.001,s.n+' hit cap '+direct+' vs '+max);
   if(!s.falloff&&s.heavy!=='tornado')
    check(near(direct,stats[+guard]),s.n+' card '+direct+' vs '+stats[+guard]);
   hits.push([+direct.toFixed(2),+(100-A.hp).toFixed(2)])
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
 dmgF=damage;spellParry=parry;
 fresh();P.q=['air','fire','air'];queue(P,'water');
 check(P.q.join()==='fire,air,water','fourth element rotates queue');
 // Guard edge through actual keyboard handling. Holding early should block normally.
 for(const early of [true,false]){
  fresh(false,38);
  if(early){keys.KeyK=true;for(let i=0;i<12;i++)frame()}
  else{keys.KeyD=true;padKey('KeyK',true);padKey('KeyK',false)}
  castSpell(A,P,S.earth);frame();
  check(early?near(P.hp,88.6)&&!P.blinks:P.blinks===1&&P.y>95&&P.hp===100,'keyboard guard '+early)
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
 check(P.blinks===1&&P.y<-95&&P.hp===100,'guard button and left stick');
 pad.buttons[5]={pressed:false,value:0};pad.axes[0]=0;padPoll(1/60);
 for(const s of TRIPLES)for(const el of ORDER){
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
 for(const [i,left] of TRIPLES.entries())for(const right of TRIPLES.slice(i)){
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
 Object.assign(three,{x:0,y:-70,guard:true});
 const freeze=spellOf(['earth','air','water']);
 castSpell(P,one,freeze);hitF(one,proj[0]);
 check(one.hp===82&&two.hp===91&&near(three.hp,94.6),'area hit and guarded splash');
 check(one.boundT===1&&two.boundT===.5&&!three.boundT,'splash bind and guard immunity');
 for(let n=0;n<12;n++)upd(two,one,1/60,true);
 two.ctl.guard=true;two.ctl.mx=1;upd(two,one,1/60,true);
 castSpell(P,one,spellOf(['lightning','fire','lightning']));hitF(one,proj[1]);
 check(one.hp===53&&two.blinks===1&&two.hp===91&&near(three.hp,94.6),'arc vanish '+[one.hp,two.hp,three.hp,two.blinks,two.stun,two.guard,two.pWin]);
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
