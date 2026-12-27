// CHROMIUM_PATH=/path/to/chromium node tests/nations.cjs
// Route both clients through the real room callbacks, with presence relayed in memory.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');

function client(){
 const roles={arena:start,boss:startBoss,horde:startHorde};
 let local,remote;
 const draw=()=>{
  for(let i=0;i<4;i++)syncFighters(i/60,1/60);
  const roster=[models.P,models.A,...allies.map(f=>f.M)];
  for(const m of roster){
   if(!m.outfit)throw Error('missing player skin');
   m.root.updateMatrixWorld(true);
   const meshes=[];
   m.man.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
   if(meshes.length!==2||meshes[0].skeleton!==meshes[1].skeleton)throw Error('wrong mesh count');
   const sk=meshes[0].skeleton;
   sk.update();
   if(!sk.boneMatrices.every(Number.isFinite)||!sk.bones.includes(m.bones['DEF-handL']))throw Error('invalid pose');
   for(const b of sk.bones)if(!b.parent)throw Error('detached joint');
  }
  if(boss?.M.outfit||foes.some(f=>f.M?.outfit))throw Error('replaced enemy');
  return roster.map(m=>m.outfit.id)
 };
 return {
  base:()=>!!models.P.rig,
  classic(){
   syncFighters(0,1/60);
   return !models.P.outfit&&!models.A.outfit&&!nationLooks&&!nationsRequested
  },
  ready:()=>models.P.rig&&wardrobe.ready(),
  solo(){
   start();const duel=draw();
   startBoss();const team=draw();
   startHorde();spawnWave();draw();
   showMenu();
   return [duel,team]
  },
  connect(host){
   Object.assign(NET,{host,rm:{
    presence:async data=>{local=data},
    peers:()=>remote?[{kind:'viewer',presence:remote}]:[]
   }})
  },
  tick(data){remote=data;netTick();return local},
  begin(id){roles[id]()},
  check(){
   netPre(1/60);netPost(1/60);
   const ids=draw();
   if(mode==='boss'&&NET.on){
    const [ren,sora]=allies.map(f=>f.M);
    if(ren.gi===sora.gi||ren.bones['DEF-handL']===sora.bones['DEF-handL'])throw Error('shared companion state')
   }
   return [mode,partner(),...ids]
  },
  royale(){
   NET.rm=null;NET.on=false;
   startRoyale(3,[0,3,4,9]);
   const ids=BR.players.filter(f=>!f.brBot).map(f=>{
    const m=rigOf(f);
    syncModel(m,f,null,0,1/60);
    return m.outfit.id
   });
   const other=BR.players[4];other.brBot=true;
   syncModel(other.M,other,null,0,1/60);
   if(other.M.outfit)throw Error('bot takeover did not restore base mesh');
   showMenu();start();draw();
   return ids
  }
 }
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const ctx=await browser.newContext(),errors=[];
  const s=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const i=s.lastIndexOf('requestAnimationFrame(frame);');
  assert.ok(i>0);
  const html=s.slice(0,i)+'window.test=('+client.toString()+')();'+s.slice(i+'requestAnimationFrame(frame);'.length);
  await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='http://arena.test')return r.abort();
   return r.fulfill(u.pathname==='/'?{body:html,contentType:'text/html'}:{path:path.join(root,u.pathname)})
  });
  const [h,g]=await Promise.all([0,1].map(async()=>{
   const p=await ctx.newPage();
   p.on('pageerror',err=>errors.push(err.message));
   await p.goto('http://arena.test/',{timeout:90000});
   await p.waitForFunction(()=>window.test?.base(),null,{timeout:90000});
   assert.ok(await p.evaluate(()=>test.classic()));
   await p.evaluate(()=>document.getElementById('t_nations').click());
   await p.waitForFunction(()=>window.test?.ready(),null,{timeout:90000});
   return p
  }));
  const duel=['cedar','sunstone'];
  assert.deepEqual(await h.evaluate(()=>test.solo()),[duel,[...duel,'sunstone','basalt']]);
  await h.evaluate(()=>test.connect(true));await g.evaluate(()=>test.connect(false));
  const tick=(p,x)=>p.evaluate(data=>test.tick(data),x);
  let presence=await tick(g,null);
  await tick(h,presence);
  for(const mode of ['arena','boss','horde','boss']){
   await h.evaluate(m=>test.begin(m),mode);
   for(let i=0;i<3;i++)presence=await tick(g,await tick(h,presence));
   const ai=mode==='boss'?['basalt','basalt']:[];
   assert.deepEqual(await h.evaluate(()=>test.check()),[mode,true,...duel,...ai]);
   assert.deepEqual(await g.evaluate(()=>test.check()),[mode,true,'sunstone','cedar',...ai]);
  }
  await tick(h,null);
  assert.deepEqual(await h.evaluate(()=>test.check()),['boss',false,...duel,'sunstone','basalt']);
  assert.deepEqual(await h.evaluate(()=>test.royale()),['cedar','sunstone','basalt','cedar']);
  await h.reload();
  await h.waitForFunction(()=>window.test?.ready(),null,{timeout:90000});
  assert.deepEqual((await h.evaluate(()=>test.solo()))[0],duel);
  await h.evaluate(()=>document.getElementById('tuneReset').click());
  await h.reload();
  await h.waitForFunction(()=>window.test?.base(),null,{timeout:90000});
  assert.ok(await h.evaluate(()=>test.classic()));
  assert.deepEqual(errors,[]);
  console.log('Passed solo, host/guest identity, co-op companions, role changes, disconnect and Royale takeover')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
