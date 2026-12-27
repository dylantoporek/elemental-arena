// Browser checks for the live comparison, direct guard travel and hit timing.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');

function exercise(){
 const check=(ok,name)=>{if(!ok)throw Error(name)};
 const near=(v,w)=>Math.abs(v-w)<.001;
 const toggle=document.getElementById('t_weight');
 function setup(){
  style='practice';drill=0;start();P.y=16;A.y=-16;
  P.face=-Math.PI/2;A.face=Math.PI/2
 }
 function contact(i,block,parry=false){
  setup();
  const id=i>=3?HEAVY_ID:CHAIN[i],q=STR[id];
  P.cmbStep=i>=3?0:i+1;
  startStrike(P,id);
  P.atkT=q.hitAt;P.hit=true;
  if(i===4){P.chgd=true;P.chg=CHARGE_TIME}
  if(block){A.guard=true;A.gPrev=true;A.ctl.guard=true}
  if(parry)A.pWin=.1;
  tryHit(P,A,q);pairContact(P,A,q,moveKey(P),null);
  fx(.016)
 }
 const signatures=[];
 for(const on of [true,false]){
  if(on!==weighted)toggle.click();
  const pauses=on?[.052,.070,.115,.100,.140]:[.034,.044,.069,.054,.076];
  const signature=[];
  for(const [i,pause] of pauses.entries()){
   contact(i,false);
   check(near(hitstop,pause),'pause '+on+' '+i+' '+hitstop);
   signature.push([A.hp,A.stun,A.vx,A.vy,A.vz,P.mana]);
   for(const hz of [30,60,120]){
    contact(i,true);
    check(near(A.sta,100-[11,17.6,22,17.6,17.6][i]),'guard cost');
    check(A.hp===100&&!!A.guard===(i!==4),'guard or break');
    const before=A.y;
    for(let n=0;n<hz/5;n++)upd(A,P,1/hz,true);
    const travel=before-A.y;
    check(near(travel,[3,5,9,12,16][i]),'travel '+i+' '+hz+' '+travel);
    signature.push([A.hp,A.stun,A.guard,A.y,A.sta])
   }
  }
  contact(0,true,true);
  check(!A.guardSlide&&near(hitstop,on?.110:.084),'parry avoids slide');
  signatures.push(JSON.stringify(signature))
 }
 check(signatures[0]===signatures[1],'identical damage, stamina and displacement');
 toggle.click();setup();
 for(let i=0;i<8;i++)guardPush(A,0,-1,8);
 check(near(A.guardSlide.y,-18),'simultaneous hits capped');
 A.dashT=.1;advanceGuard(A,.02);
 check(!A.guardSlide&&A.y===-16,'dash cancels residual movement');
 setup();A.y=FR-AR+1;guardPush(A,0,-1,12);
 for(let i=0;i<25;i++)upd(A,P,1/120,true);
 check(near(A.y,FR-AR)&&A.hp===100,'slide stops at rim');
 for(const hz of [30,60,120]){
  setup();drill=1;
  for(let i=0;i<2*hz&&A.st.blocks<3;i++){
   if(i===0||P.contact&&!P.buffer)P.ctl.punch=true;
   advancePlay(1/hz)
  }
  check(A.st.blocks===3&&A.hp===100,'three blocked lights at '+hz)
 }
 setup();
 const view=new THREE.PerspectiveCamera(),target=new THREE.Vector3();
 impactsFX.bump(1,0,0,1);impactsFX.camera(view,target,.02);
 check(RM?view.position.x===0:view.position.x>0,'direction and reduced motion');
 impactsFX.restore(view,target);
 check(!view.position.length()&&!target.length(),'no camera drift');
 NET.on=true;NET.host=false;NET.w={weighted:false};
 check(!weightedPause()&&weighted,'guest follows host pause only');
 NET.on=false;NET.w=null;
 contact(4,false);
 render(.05,1/60);
 check(renderer.getContext().getError()===0,'charged impact renders cleanly');
 setup();A.guard=true;
 spellDamageHit(P,A,19,S.earth);
 syncFighters(.05,1/60);
 check(A.response?.kind==='catch'&&A.sta===100,'spell brace costs no stamina');

 // Watch the draw call as well as the underlying counter. The wave cannot
 // drift with presentation time, linger on interruption or end a tick early.
 const drawWave=contactArt.parry;
 let gold=0;
 contactArt.parry=(f,r)=>{if(f===P)gold=r;drawWave(f,r)};
 function drawn(){gold=0;drawHUD();return gold}
 function parry(){
  setup();nextStrike(A,'l');keys.KeyK=true;
  for(let i=0;i<24&&!P.counterT;i++)advancePlay(1/120);
  check(near(P.counterT,.53)&&near(drawn(),1),'parry starts the wave at contact')
 }
 parry();
 fx(1);check(near(drawn(),1),'cosmetic clocks cannot end the wave');
 advancePlay(.08);
 check(drawn()>.97,'wave follows hit-stop');
 for(let n=0;n<90&&P.counterT>1/120;n++)advancePlay(1/120);
 check(drawn()>0&&drawn()<.02,'last visible frame');
 P.ctl.punch=true;advancePlay(1/60);
 check(P.returning&&P.atk===CHAIN[0]&&!drawn(),'last-frame counter consumes the wave');
 parry();keys.KeyK=false;
 for(let i=0;i<44;i++)advancePlay(1/60);
 check(!drawn()&&!counterReady(P),'gold rim gone at expiry');
 P.ctl.punch=true;advancePlay(1/60);
 check(!P.returning&&P.atk===CHAIN[0],'late light is ordinary');
 parry();P.stun=.15;advancePlay(1/60);
 check(!drawn()&&!P.counterT,'stun ends wave');
 contact(0,true);check(!parryFraction(A),'ordinary guard has no wave');
 contactArt.parry=drawWave;

 function step(side=false){
  setup();P.ctl.dash=true;keys.KeyD=side;
  update(1/120);keys.KeyD=false;
 }
 for(const hz of [30,60,120]){
  step();
  check(near(P.dashT,parryTime)&&near(P.evd,.26)&&!slipSlow,'empty slip timing');
  for(let i=0;i<Math.round(hz*.4);i++)advancePlay(1/hz);
  check(!counterReady(P)&&!slipSlow,'empty slip has no reward');
  setup();nextStrike(A,'l');
  for(let i=0;i<Math.round(.06*hz);i++)advancePlay(1/hz);
  P.ctl.dash=true;
  for(let i=0;i<hz*.2&&!slipSlow;i++)advancePlay(1/hz);
  check(near(slipSlow,SLIP_SLOW)&&counterReady(P)&&!parryFraction(P)&&P.hp===100,'slip reads impact '+hz);
  const before=clock;
  for(let i=0;i<hz*.30;i++)advancePlay(1/hz);
  check(!slipSlow&&near(clock-before,.30-.1596),'real-time slip ramp '+hz+' '+(clock-before));
  P.ctl.punch=true;advancePlay(1/hz);
  check(P.returning,'counter after slowdown '+hz)
 }
 // Slip each hit of a pre-buffered string. The attacker must recover
 // from a miss and cannot continue the string without another input.
 for(const hit of [1,2,3]){
  setup();
  if(hit>1){keys.KeyK=true;for(let i=0;i<30;i++)update(1/120)}
  nextStrike(A,'l');
  let stepped=false;
  for(let i=0;i<220&&!counterReady(P);i++){
   if(A.atk>=0&&!A.hit){
    if(A.cmbStep===hit&&!stepped){
     keys.KeyK=false;
     if(A.atkT>.075){P.ctl.dash=true;stepped=true}
    }
    if(A.atkT>=STR[A.atk].hitAt-.025)A.ctl.punch=true
   }
   update(1/120)
  }
  check(stepped&&A.whiff&&A.buffer&&P.st.blocks===hit-1&&counterReady(P),'slip evades queued hit '+hit);
  for(let i=0;i<60;i++)update(1/120);
  check(A.atkN===hit&&A.atk<0&&!A.comboT&&P.hp===100,'slip breaks string on hit '+hit)
 }
 step(true);check(near(P.dashT,.17),'travel duration');
 tryHit(A,P,STR[CHAIN[0]]);
 check(!slipSlow,'directional step keeps full speed');
 step();dodged(P);
 check(!slipSlow,'spell evade keeps full speed');
 step();NET.on=true;tryHit(A,P,STR[CHAIN[0]]);NET.on=false;
 check(!slipSlow,'no time change in a room');
 step();tryHit(A,P,STR[CHAIN[0]]);advancePlay(.04);
 const left=slipSlow;
 tryHit(A,P,STR[CHAIN[0]]);
 check(near(slipSlow,left),'one slowdown per slip');
 setup();check(!slipSlow,'restart clears slowdown');
 keys.KeyK=true;update(1/120);
 check(near(P.pWin,parryTime),'guard and slip use the same window');
 for(let i=0;i<17;i++)update(1/120);
 check(P.pWin>0&&!spellParry(P),'melee extension does not widen vanish');
 setup()
}

async function checkSound(){
 const results=[];
 for(const kind of ['swish','hit','body','heavy','plant','block','parry']){
  const ctx=new OfflineAudioContext(1,14400,48000);
  const noise=ctx.createBuffer(1,14400,48000),data=noise.getChannelData(0);
  let seed=93;
  for(let i=0;i<data.length;i++)data[i]=(seed=Math.imul(seed,16807)>>>0)/2147483648-1;
  impactSound(ctx,noise,kind,kind==='heavy'?1.35:1);
  const samples=(await ctx.startRendering()).getChannelData(0);
  const peak=Math.max(...samples.map(Math.abs));
  if(!(peak>.01&&peak<1))throw Error(kind+' peak '+peak);
  results.push(peak)
 }
 if(new Set(results).size!==results.length)throw Error('duplicate impact voices')
}

async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await browser.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const s=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const i=s.lastIndexOf('requestAnimationFrame(frame);');
  assert(i>0);
  const html=s.slice(0,i)+'window.exercise='+exercise.toString()+';window.ready=()=>models.P.rig;'+s.slice(i+'requestAnimationFrame(frame);'.length);
  await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='http://arena.test')return r.abort();
   return r.fulfill(u.pathname==='/'?{body:html,contentType:'text/html'}:{path:path.join(root,u.pathname)})
  });
  for(const reducedMotion of ['no-preference','reduce']){
   await p.emulateMedia({reducedMotion});
   await p.goto('http://arena.test/');
   await p.waitForFunction(()=>window.ready?.(),null,{timeout:90000});
   const switcher=p.locator('#t_weight');
   assert(await switcher.isChecked());
   await p.evaluate(()=>exercise());
   if(reducedMotion==='no-preference')await p.evaluate(checkSound);
   await p.keyboard.press('y');
   assert(!await switcher.isChecked());
   await p.reload();
   assert(!await switcher.isChecked());
   await p.locator('#tune summary').click();
   await p.locator('#tuneReset').click();
   assert(await switcher.isChecked())
  }
  // Migrate the old default once, then respect an explicit 120 ms choice.
  await p.evaluate(()=>localStorage.setItem('ea-tune-2',JSON.stringify({parry:120})));
  await p.reload();
  const slider=p.locator('#t_parry');
  assert.equal(await slider.inputValue(),'190');
  await slider.evaluate(input=>{input.value='120';input.dispatchEvent(new Event('input'))});
  await p.reload();
  assert.equal(await slider.inputValue(),'120');
  assert.deepEqual(errors,[]);
  console.log('Passed impact timing, settings, guard travel, pressure, camera, reduced motion and room rules')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
