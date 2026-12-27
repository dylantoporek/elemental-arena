// Run with Node, Playwright and CHROMIUM_PATH set to the test browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');

function exercise(){
 let checks=0;
 const check=(ok,name)=>{if(!ok)throw Error(name);checks++};
 const near=(a,b)=>Math.abs(a-b)<.001;
 const tap=k=>{padKey(k,true);padKey(k,false)};
 const fresh=()=>{style='practice';drill=0;start();muted=true};
 for(const hz of [24,30,60,120]){
  for(const timing of ['early','contact','without follow-up','before second']){
   fresh();
   const contacts=[];
   let jumped=false,queued=false;
   tap('KeyJ');
   for(let i=0;i<hz*3;i++){
    if(P.atkN===1&&P.contact&&!P.buffer){
     tap('KeyJ');
     if(timing==='before second'){
      advancePlay(1/hz);tap('Space');jumped=true
     }
    }
    if(P.atkN===2&&!jumped&&(timing==='early'||P.contact)){
     tap('Space');jumped=true
    }
    if(jumped&&timing!=='without follow-up'&&!queued&&P.atkN===2&&P.contact){
     tap('KeyJ');queued=true
    }
    advancePlay(1/hz);
    if(P.contact&&P.atk>=0&&contacts.at(-1)?.[0]!==P.atkN){
     contacts.push([P.atkN,P.chainForm,P.cmbStep,Math.round(P.z)]);
     if(P.atkN===3||P.atkN===4)tap('KeyJ')
    }
   }
   const label=timing+' '+hz+' Hz '+JSON.stringify(contacts);
   check(P.jumpN===1&&contacts[1]?.[2]===2,label+' one jump after two lights');
   if(timing==='without follow-up')check(P.atkN===2,label+' no automatic attack');
   else check(contacts.length===5&&contacts.slice(2).every((row,i)=>
    row[1]==='above'&&row[2]===i+1&&row[3]>0),label+' aerial follow-up')
  }
 }
 for(const kind of ['block','whiff']){
  fresh();
  if(kind==='block')drill=1;else A.y=-240;
  tap('KeyJ');advancePlay(.02);tap('Space');
  let hit=false;
  for(let i=0;i<120&&!P.jumpN;i++){
   const before=P.atkT,id=P.atk;
   advancePlay(1/120);
   if(P.hit&&P.atk>=0)hit=true;
   if(P.jumpN)check(id===0&&before>=STR[0].dur-.01,kind+' pays recovery')
  }
  check(hit&&P.jumpN===1&&!P.onG&&P.atk<0,kind+' jump still fires '+[hit,P.jumpN,P.onG,P.atk])
 }
 for(const reason of ['stun','slip','bind','parry']){
  fresh();tap('KeyJ');advancePlay(.02);tap('Space');advancePlay(.01);
  check(P.jumpAfter===P.atkN,reason+' jump stored');
  if(reason==='stun')P.stun=.3;
  if(reason==='bind')P.boundT=.4;
  if(reason==='slip')recoverFromSlip(P);
  if(reason==='parry'){A.pWin=.19;A.guard=true;A.gPrev=true;drill=1}
  for(let i=0;i<90;i++)advancePlay(1/60);
  check(!P.jumpN&&!P.jumpAfter,reason+' clears jump')
 }
 for(const s of spellList)for(const guard of [false,true]){
  fresh();A.guard=guard;
  spellDamageHit(P,A,s.dmg,s);
  const id=s.n+' guard '+guard;
  check(near(A.hp,A.maxHp-s.dmg*(guard?.6:1)),id+' unchanged impact');
  if(s.els.length>=2&&s.els.includes('fire'))check(A.burn>0,id+' fire burns');
  if(s.status)check(A[s.status]>0,id+' status');
  const data=rec(A);readStatus(P,data.effects);
  check(ailments.every(k=>Math.abs((P[k]||0)-(A[k]||0))<.011),id+' replicates');
  readStatus(P);check(!statusPacket(P),id+' clears')
 }
 for(const [key,speed,stamina,mana] of [
  ['frozen',.75,17,4],['paralysis',.8,34,2],['winded',1,23.8,4],['weightedDown',.85,34,4]
 ]){
  fresh();P.sta=P.mana=0;P[key]=.1;
  recoverResources(P,1);
  check(near(statusSpeed(P),speed)&&near(P.sta,stamina)&&near(P.mana,mana),key+' penalties');
  for(let i=0;i<20;i++)upd(P,A,.01,true);
  check(!P[key]&&statusSpeed(P)===1,key+' expires')
 }
 fresh();P.frozen=P.winded=P.weightedDown=P.paralysis=2;P.sta=0;
 recoverResources(P,1);
 check(near(P.sta,17)&&statusSpeed(P)===.75,'strongest penalty wins');
 check(document.querySelectorAll('#conditions svg').length===7,'icon key');
 // The corner layout is also the fallback for an off-screen opponent.
 const gauges=[],badges=[],drawHealth=conditionArt.health,drawBadges=conditionArt.badges;
 conditionArt.health=(f,...args)=>{gauges.push(f);drawHealth(f,...args)};
 conditionArt.badges=(f,...args)=>{badges.push(f);drawBadges(f,...args)};
 fresh();P.burn=1;A.frozen=1;A.paralysis=1;A.frostAge=.3;
 renderer.render=()=>cam.updateMatrixWorld();
 render(0,.016);drawHUD();
 check(gauges.includes(P)&&gauges.includes(A),'both duelists get overhead health');
 const toggle=document.getElementById('t_floating');
 check(floatingHP,'overhead default');toggle.click();check(!floatingHP,'corner option');
 gauges.length=0;badges.length=0;drawHUD();
 check(!gauges.length&&badges.includes(P)&&badges.includes(A),'status follows corner health');
 toggle.click();
 return checks
}

async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await browser.newPage(),errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const frame='requestAnimationFrame(frame);',pos=src.lastIndexOf(frame);
  assert(pos>0);
  const html=src.slice(0,pos)+'window.ready=()=>models.P.rig;window.exercise='+exercise.toString()+';'+src.slice(pos+frame.length);
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='http://arena.test')return r.abort();
   return r.fulfill(u.pathname==='/'?{body:html,contentType:'text/html'}:{path:path.join(root,u.pathname)})
  });
  await p.goto('http://arena.test/');
  await p.waitForFunction(()=>window.ready?.(),null,{timeout:90000});
  const count=await p.evaluate(()=>exercise());
  assert.deepEqual(errors,[]);console.log(count+' jump and status checks passed');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
