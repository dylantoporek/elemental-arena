// Run with CHROMIUM_PATH=/path/to/chromium node tests/royale.cjs.

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
// Test transport uses a same-origin channel, so CI needs no signaling or STUN service.
// WEBRTC=1 uses the shipped PeerJS transport with local signaling on networked hosts.
function localTransport(){
 const bus=new BroadcastChannel('arena-test');
 const peers=new Map();
 class Endpoint{
  constructor(){this.handlers={};this.open=false}
  on(name,fn){(this.handlers[name]??=[]).push(fn)}
  emit(name,m){for(const fn of this.handlers[name]||[])fn(m)}
 }
 function send(m){bus.postMessage(m);queueMicrotask(()=>receive(structuredClone(m)))}
 class Link extends Endpoint{
  constructor(src,dst){super();this.src=src;this.dst=dst}
  send(data){send({type:'data',src:this.src,dst:this.dst,data})}
  close(){send({type:'close',src:this.src,dst:this.dst});this.open=false}
 }
 function receive({type,src,dst,data}){
  const p=peers.get(dst);if(!p)return;
  if(type==='connect'){
   const c=p.link(src);p.emit('connection',c);c.open=true;
   send({type:'open',src:dst,dst:src});c.emit('open');return
  }
  const c=p.links.get(src);
  if(c){if(type==='open')c.open=true;c.emit(type,data)}
 }
 bus.onmessage=e=>receive(e.data);
 window.Peer=class extends Endpoint{
  constructor(id){super();this.id=typeof id==='string'?id:Math.random().toString(36);
   this.links=new Map();peers.set(this.id,this);queueMicrotask(()=>this.emit('open'))}
  link(dst){const c=new Link(this.id,dst);this.links.set(dst,c);return c}
  connect(dst){send({type:'connect',src:this.id,dst});return this.link(dst)}
  destroy(){for(const c of this.links.values())c.close();peers.delete(this.id)}
 }
}
function exercise(){
 let count=0,seed=1995;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function check(ok,label){if(!ok)throw Error(label);count++}
 function climb(s,kind){
  const a=s.rot||0,nx=Math.cos(a),ny=Math.sin(a),d=(s.r||s.w/2)+FR+2;
  Object.assign(P,{x:s.x+d*nx,y:s.y+d*ny,z:0,onG:true,plat:null,wall:null,wrCd:0,vx:0,vy:0,vz:0,mana:75,stun:0});
  P.ctl.mx=-nx;P.ctl.my=-ny;
  const tick=()=>upd(P,dummyT,1/60,true);
  for(let i=0;i<9;i++)tick();
  check(P.wall?.up&&P.z>0&&!P.onG&&P.mana<75,kind+' grounded entry');
  for(let i=0;i<140&&P.wall;i++)tick();
  check(P.onG&&P.z>=s.top&&P.plat,kind+' crest '+[P.z,s.top,P.onG]);
  Object.assign(P,{x:s.x+d*nx,y:s.y+d*ny,z:0,onG:true,plat:null,wrCd:0,vx:0,vy:0,vz:0,mana:5});
  for(let i=0;i<22;i++)tick();
  check(!P.wall&&P.mana<2,kind+' exhaustion')
 }
 startHorde();
 const trees=ARENA_OBJS.filter(o=>o.userData.courtTree);
 check(trees.length===2&&trees.every(o=>!o.visible),'Survival tree batches');
 start();check(trees.every(o=>o.visible),'duel trees restored');
 startBoss();climb(solids.find(s=>s.climb),'grove');
 climb(solids.find(s=>s.k==='box'&&s.wr),'grove wall');
 showMenu();document.querySelector('#brgo').click();
 for(const d of ['easy','normal','hard']){
  document.querySelector('[data-level="'+d+'"]').click();check(diff===d,'difficulty '+d)
 }
 document.querySelector('#brstart').click();
 check(inRoyale()&&BR.players.length===16&&foes.every(f=>f.brBot),'solo roster');
 check(new Set(FIGHTERS().map(team)).size===16&&enemiesOf(P).length===15,'free for all');
 check(BR.players.every(f=>!solids.some(s=>inFoot(s,f.x,f.y,FR))),'clear starts');
 foes[1].brBot=false;
 foes[1].pup=true;
 for(const [i,f] of [P,foes[0],foes[1]].entries()){
  const target=BR.players[4];
  Object.assign(f,{x:0,y:0,face:Math.PI,brTarget:target});
  Object.assign(target,{x:0,y:42});
  tgt=target;lockOn=true;
  if(f.pup)puppetPre(f,rec(P));
  upd(f,target,1/60,true);
  check(stanceOn(f)&&!f.guard&&rigPick(f,0)[0]==='Punch_Enter','ready in reach '+i);
  f.ctl.mx=1;
  for(let n=0;n<18;n++)upd(f,target,1/60,true);
  check(f.vx>MOVE*.9&&stanceOn(f)&&!f.guard,'full stride in reach '+i+' '+f.vx)
 }
 P.closeReady=false;P.carryRun=true;P.runT=.7;
 puppetPre(foes[1],rec(P));
 check(!stanceOn(foes[1])&&foes[1].runT>.6,'guest sees the transition to a sprint');
 startRoyale();
 for(const region of ['Cedar forest','Sunstone desert','Basalt heights']){
  const s=solids.find(s=>s.k==='cyl'&&brRegion(s.x,s.y)===region);
  climb(s,region)
 }
 climb(solids.find(s=>s.k==='box'&&!s.br),'ruin');
 const pillar=solids.find(s=>s.k==='cyl');
 const a={x:pillar.x-pillar.r-35,y:pillar.y,z:0},b={x:pillar.x+pillar.r+35,y:pillar.y,z:0,hp:100};
 check(!brVisible(a,b),'terrain hides a target');
 a.z=b.z=pillar.top;check(brVisible(a,b),'high sightline');
 startRoyale();
 P.ctl.dash=true;update(.016);P.ctl.alt=true;update(.016);
 check(P.atk<0&&P.dashT>0,'no attack inside dodge');
 for(let i=0;i<12;i++)update(.016);
 check(P.nAtk===1&&P.atk===HEAVY_ID,'royale dodge follow-up');
 startRoyale();
 const perch={k:'box',x:0,y:40,w:80,d:80,top:135,bot:0,wr:true};
 solids.push(perch);
 Object.assign(P,{x:0,y:5,z:135,face:-Math.PI/2,plat:perch});
 const target=foes[0];Object.assign(target,{x:0,y:-135,z:0,brBot:false});
 check(brVisible(P,target),'perch sees valley');
 castSpell(P,target,S.fire);
 for(let i=0;i<30;i++)update(1/60);
 check(target.hp<target.maxHp&&P.kills===0,'aimed spell descends from high ground');
 startRoyale();
 for(let i=0;i<230;i++){update(1/30);fx(1/30)}
 check(foes.some(f=>f.nCast>0&&f.brTarget&&f.brTarget!==P),'independent duel bots');
 check(foes.some(f=>f.hp<f.maxHp),'bot damage');
 render(1,.016);drawHUD();
 clock=150;update(.016);check(BR.radius<1500,'ring shrinks');
 P.hp=0;update(.016);check(spectating()&&P.rank>1,'spectator');
 const watched=specF();specCycle(1);check(specF()!==watched,'cycle fighters');
 // Combat can eliminate the first bot before the scripted endgame.
 const survivor=FIGHTERS()[0];
 for(const f of foes)if(f!==survivor)f.hp=0;
 update(.016);check(state==='over'&&FIGHTERS().length===1,'last standing');
 document.querySelector('#again').click();check(FIGHTERS().length===16&&FIGHTERS().every(f=>f.hp===150&&f.maxHp===150),'rematch');
 showMenu();check(!BR.map.visible&&BR.players.length===0&&solids.length===0&&GC===15&&models.P.root.visible,'arena restored');
 return count
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const ctx=await browser.newContext(),errors=[],sockets=new Map();
  let seq=0;
  const src=fs.readFileSync(path.join(root,'index.html'),'utf8'),point=src.lastIndexOf('requestAnimationFrame(frame);');
  assert.ok(point>0);
  const html=src.slice(0,point).replace('return opt\n}', 'return {...opt,config:{iceServers:[]}}\n}')+'window.exercise='+exercise.toString()+
   (process.env.WEBRTC?'':';('+localTransport.toString()+')()')+';window.game=()=>({BR,P,keys,heavies,state,diff,update,fx,showMenu,brConnect,render,drawHUD,ready:models.P.rig});'+src.slice(point+'requestAnimationFrame(frame);'.length);
  await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname==='signal.test')return r.fulfill({body:'client'+(++seq),headers:{'Access-Control-Allow-Origin':'*'}});
   if(u.hostname!=='arena.test')return r.abort();
   return r.fulfill(u.pathname==='/'?{body:html,contentType:'text/html'}:{path:path.join(root,u.pathname)})
  });
  await ctx.routeWebSocket(/signal\.test/,ws=>{
   const src=new URL(ws.url()).searchParams.get('id');sockets.set(src,ws);
   ws.onMessage(raw=>{const m=JSON.parse(raw);sockets.get(m.dst)?.send(JSON.stringify({...m,src}))});
   ws.send(JSON.stringify({type:'OPEN'}))
  });
  async function page(){
   const p=await ctx.newPage();p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
   await p.goto('http://arena.test/?peerhost=signal.test');
   await p.waitForFunction(()=>window.game?.().ready,null,{timeout:60000});return p
  }
  const h=await page();
  if(!process.env.ROOM_ONLY)console.log(await h.evaluate(()=>exercise()),'solo, terrain and cleanup checks passed');
  assert.deepEqual(errors,[]);if(process.env.SOLO_ONLY)return;
  const g=await page();
  await h.click('#brgo');await h.click('#brhost');
  await h.waitForFunction(()=>game().BR.lobby?.ready);
  const code=await h.evaluate(()=>game().BR.lobby.code);
  await g.click('#brgo');await g.fill('#brcode',code);await g.click('#brjoin button');
  await g.waitForFunction(()=>game().BR.lobby?.count===2);
  if(!process.env.WEBRTC){
   await g.evaluate(code=>{
    window.clients=Array.from({length:15},()=>{
     const p=new Peer();p.on('open',()=>p.connect('elemental-br-'+code).on('data',m=>{
      if(m.type==='closed'&&m.full)window.full=true
     }));return p
    })
   },code);
   await g.waitForFunction(()=>window.full&&game().BR.lobby.count===16);
   assert.equal(await h.evaluate(()=>game().BR.lobby.links.size),15);
   await g.evaluate(()=>window.clients.forEach(p=>p.destroy()));
   await g.waitForFunction(()=>game().BR.lobby.count===2)
  }
  await h.click('[data-level="easy"]');await h.click('#brstart');
  await g.waitForFunction(()=>game().state==='play');
  assert.deepEqual(await g.evaluate(()=>[game().P.slot,game().diff,game().BR.players.filter(f=>f.brBot).length]),[1,'easy',14]);
  await g.evaluate(()=>{const {P,keys,update}=game();keys.KeyW=true;P.q=['water','air','water'];P.ctl.cast=true;update(.04)});
  await h.waitForFunction(()=>game().BR.players[1].ctl.cast);
  await h.evaluate(()=>{for(let i=0;i<15;i++)game().update(1/30)});
  await g.waitForFunction(()=>game().BR.snapshot?.time>.4);
  assert.equal(await g.evaluate(()=>{const {P,update}=game();update(.04);return P.mana<45&&Math.hypot(P.x,P.y)<1920}),true);
  // The guest should see the host's fixed mark exactly once even when
  // the caster keeps moving and we reuse the same room snapshot.
  const center=await h.evaluate(()=>{
   const {BR,update}=game();
   for(let i=0;i<9;i++)update(1/30);
   const seal=game().heavies.find(a=>a.o===BR.players[1]&&a.k==='seal');
   return [seal.sp.n,seal.x,seal.y,seal.z]
  });
  assert.equal(center[0],'Winter Prison');
  await g.waitForFunction(()=>game().BR.snapshot?.fighters[1].seal);
  assert.deepEqual(await g.evaluate(()=>{
   game().update(.02);game().update(.02);
   const {P,heavies}=game();
   return heavies.filter(a=>a.o===P&&a.k==='seal').map(a=>[a.sp.n,a.x,a.y,a.z])
  }),[center]);
  await h.evaluate(()=>{const {BR,update}=game();for(const f of BR.players.slice(1))f.hp=0;update(.02)});
  await g.waitForFunction(()=>game().state==='over');
  await h.click('#again');await g.waitForFunction(()=>game().state==='play');
  await g.evaluate(()=>{const {P,update}=game();P.ctl.dash=true;update(.04);P.ctl.punch=true;update(.04)});
  await h.waitForFunction(()=>game().BR.players[1].ctl.punch);
  assert.deepEqual(await h.evaluate(()=>{
   const {BR,update}=game(),f=BR.players[1];
   for(let i=0;i<14;i++)update(1/60);
   return [f.dashN,f.nAtk]
  }),[1,1]);
  await g.evaluate(()=>game().showMenu());await h.waitForFunction(()=>game().BR.players[1].brBot);
  assert.deepEqual(errors,[]);console.log('Lobby, inputs, snapshots, results, rematch and bot takeover passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
