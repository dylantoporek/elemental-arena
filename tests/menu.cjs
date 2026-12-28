// Browser checks for mode selection, sprint silhouettes and Colossus movement.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');

function exercise(){
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 const near=(n,target)=>Math.abs(n-target)<.01;
 const get=s=>document.querySelector(s);
 const pick=id=>get('[data-style="'+id+'"]');
 const home=()=>state==='menu'&&get('#diff').hidden&&!get('#home').hidden;
 check(home()&&bars.enabled&&!/queue|race/i.test(get('#home').textContent),'clean home');
 for(const id of ['mixed','melee'])for(const level of ['easy','normal','hard']){
  pick(id).click();
  check(state==='menu'&&!get('#diff').hidden&&get('#home').hidden,'prompt '+id);
  get('[data-d="'+level+'"]').click();
  check(state==='play'&&!watchBrain&&style===id&&diff===level,'duel '+id+' '+level);
  showMenu()
 }
 pick('melee').click();padKey('Escape',true);padKey('Escape',false);
 check(home()&&document.activeElement===pick('melee'),'back to selected mode');
 const gp={connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[gp]});
 function press(i){gp.buttons[i].pressed=true;padPoll(.016);gp.buttons[i].pressed=false;padPoll(.016)}
 press(0);check(get('#home').hidden,'controller opens prompt');
 press(1);check(home(),'controller back');
 press(14);press(0);press(12);press(0);
 check(state==='play'&&style==='mixed'&&diff==='normal','controller starts selected duel');
 showMenu();
 for(const id of ['melee','mixed']){
  pick(id).click();
  check(get('#playDuel').getAttribute('aria-pressed')==='true','play is default');
  get('#watchDuel').click();
  check(get('#watchDuel').getAttribute('aria-pressed')==='true','watch selected');
  get('[data-d="hard"]').click();
  check(watchBrain&&watchBrain!==ai&&!playerFighter(P)&&!playerFighter(A)&&
    P.name==='CPU 1'&&A.name==='CPU 2'&&diff==='hard','independent CPUs '+id);
  for(const c of ['KeyJ','KeyK','KeyU','KeyW','KeyC','Digit1','Space','Tab']){
   padKey(c,true);padKey(c,false)
  }
  gp.buttons[7].pressed=true;press(2);gp.buttons[7].pressed=false;
  check(!P.ctl.cast&&!P.ctl.jump&&!P.ctl.alt&&!P.ctl.punch&&!P.guardTap&&lockOn,'ignore spectator input');
  press(9);check(state==='pause'&&!get('#pauseLoadout'),'spectator pause');
  press(9);check(state==='play','spectator resume');
  const random=Math.random;
  let seed=207;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let n=0;n<60*25&&state==='play';n++){
   advancePlay(1/60);
   if(id==='mixed'?P.nCast&&A.nCast:P.atkN&&A.atkN)break
  }
  Math.random=random;
  check(id==='mixed'?P.nCast&&A.nCast:P.atkN&&A.atkN&&!P.nCast&&!A.nCast,'autonomous '+id);
  syncFighters(clock,1/60);drawHUD();
  A.hp=0;gameOver();
  check(state==='over'&&get('#again').textContent.includes('Watch again')&&get('#ov').textContent.includes('CPU 1 wins'),'spectator result');
  const prev=watchBrain;
  get('#again').click();
  check(watchBrain&&prev!==watchBrain&&P.hp===150&&A.hp===150&&style===id&&diff==='hard','watch again');
  pause(true);get('#quit').click();
  check(home()&&!watchBrain,'exit watch')
 }
 delete navigator.getGamepads;

 showMenu();pick('practice').click();
 check(state==='play'&&training()&&P.mana===100,'practice');
 syncFighters(0,1/60);
 ghost(models.P,P);
 const first=ghosts[0].g;
 fx(.32);
 check(ghosts.length===0&&!first.parent,'afterimage expired');
 models.P.root.position.x+=1;
 ghost(models.P,P);
 check(ghosts[0].g===first&&first.position.x===models.P.root.position.x,'sprint reuses updated pose');
 ghost(models.P,P);
 check(ghosts[1].g!==first,'active afterimages stay independent');
 showMenu();get('#hdgo').click();
 check(!ghosts.length&&!idleEchoes.length,'clear silhouettes between fights');
 check(state==='play'&&mode==='horde','survival');
 showMenu();get('#bfgo').click();
 check(state==='play'&&mode==='boss','boss');

 function fresh(){
  startBoss();solids=[];
  Object.assign(P,{x:-140,y:0,face:0});
  Object.assign(boss,{x:0,y:0,face:Math.PI});
 }
 function wave(hz,blocked=false,variant='',expected=24,crash=false){
  fresh();
  if(crash)P.x=-340;
  boss.guard=boss.ctl.guard=blocked;
  castSpell(P,boss,S['water+water']);
  if(variant)heavies[0][variant]=true;
  for(let i=0;i<2*hz;i++){
   clock+=1/hz;heavyUpdate(1/hz);upd(boss,P,1/hz,true);
   check(boss.onG&&boss.z===0,'boss stays grounded')
  }
  check(near(boss.x,expected)&&near(boss.y,0),'wave '+hz+' '+blocked+' '+variant+' travel '+boss.x);
  check(near(boss.hp,750-(crash?19:7)*(blocked?GUARD_FACTOR:1)*(variant==='weakened'?.5:1)),'wave damage '+boss.hp)
 }
 for(const hz of [30,60,120]){
  wave(hz);wave(hz,true,'',0);wave(hz,false,'charged',30);wave(hz,false,'weakened',12);
  wave(hz,false,'',32,true);wave(hz,true,'',0,true)
 }
 fresh();
 boss.ctl.mx=-1;boss.vx=-110;
 shiftColossus(boss,1,0,24);
 for(let i=0;i<12;i++)upd(boss,P,1/60,true);
 check(near(boss.x,24),'advance cannot erase the push');
 fresh();
 for(const source of [P,...allies])spellDamageHit(source,boss,40,S['fire+fire+fire'],1,0);
 advanceRecoil(boss,.5);
 check(near(boss.x,36),'shared cap');
 clock+=.5;shiftColossus(boss,1,0,24);advanceRecoil(boss,.5);
 check(near(boss.x,45),'cap recovery');
 fresh();
 for(const s of Object.values(S))if(s.bind||s.heavy==='sink')spellDamageHit(P,boss,s.dmg,s);
 check(!boss.recoil,'binds stay in place');
 P.x=-45;startAtk(P,CHAIN[0]);tryHit(P,boss,STR[CHAIN[0]]);
 check(boss.recoil?.x>0&&boss.recoil.x<5,'light melee');
 for(const [fraction,travel] of [[0,8],[.5,11.5],[1,15]]){
  fresh();P.x=-45;startStrike(P,HEAVY_ID);
  P.chg=CHARGE_TIME*fraction;P.chgd=P.chg>=BREAK_TIME;
  tryHit(P,boss,STR[HEAVY_ID]);
  check(near(boss.recoil?.x,travel)&&boss.vz===0,'heavy melee at charge '+fraction);
 }
 fresh();boss.hp=375;bossThink(boss,1/60);
 check(!boss.ai.rage,'calm at half health');
 boss.hp=374;bossThink(boss,1/60);
 check(boss.ai.rage,'enraged below half health');
 fresh();
 startAtk(boss,BA);boss.atkT=ATK[BA].dur-.001;boss.hit=true;
 const dt=1/60;
 upd(boss,P,dt,true);
 let guarded=0;
 for(let i=0;i<45;i++){
  bossThink(boss,dt);upd(boss,P,dt,true);
  if(boss.guard)guarded++;
 }
 check(guarded>=30&&guarded<=33&&!boss.guard,'temporary post-slam guard '+guarded)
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
  await p.goto('http://arena.test/');
  await p.waitForFunction(()=>window.ready?.(),null,{timeout:90000});
  await p.evaluate(()=>exercise());
  assert.deepEqual(errors,[]);
  console.log('Passed mode selection, CPU duels, controller, Colossus recoil, wave variants and slam guard')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
