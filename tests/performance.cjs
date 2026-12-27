// CHROMIUM_PATH=/path/to/chromium node tests/performance.cjs
// Step the real loop at controlled display rates. No reliance on host GPU speed.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');

function exercise(){
 let count=0;
 function check(ok,message){if(!ok)throw Error(message);count++}
 const close=(a,b)=>Math.abs(a-b)<1e-6;
 let draws=0,polls=0,network=0,overlays=0,now=0;
 const poll=padPoll,net=netTick;
 padPoll=dt=>{polls++;poll(dt)};
 netTick=()=>{network++;net()};
 // Count presentations, then check the actual camera, models and buffers below.
 const paint=render,hudPaint=drawHUD;
 render=()=>draws++;
 drawHUD=()=>overlays++;
 last=0;
 const step=ms=>frame(now+=ms);
 function run(n,hz){for(let i=0;i<n;i++)step(1000/hz)}
 const hudWidth=hud.width,hudHeight=hud.height,aspect=cam.aspect;
 const menuWidth=gl.width;
 check(hudWidth===2*stage.clientWidth&&gl.width<=1024,'independent high DPI menu and HUD');
 for(const hz of [60,90,120,144]){
  draws=polls=network=0;
  run(hz,hz);
  check(draws>=29&&draws<=31,'menu should draw 30 frames at '+hz+' Hz, got '+draws);
  check(polls===hz&&network===hz,'keep menu input and network cadence');
 }
 check(overlays===1,'clear HUD once on entering menu');
 style='practice';start();
 draws=overlays=0;
 step(1);
 const startWidth=gl.width;
 check(draws===1&&overlays===1&&startWidth>menuWidth,'play presents immediately');
 const initial=view.level;
 step(95);run(60,60);
 check(view.level===initial,'one slow frame cannot lower quality');
 draws=overlays=polls=network=0;
 run(90,30);
 check(draws===90&&overlays===90&&polls===90&&network===90,'no skipped gameplay frames');
 check(gl.width<startWidth&&view.level===0&&sun.shadow.mapSize.x===512,'sustained pressure lowers 3D cost');
 check(hud.width===hudWidth&&hud.height===hudHeight&&cam.aspect===aspect,'preserve HUD and camera');
 run(180,60);
 check(view.level===0,'short recovery cannot cause oscillation');
 run(840,60);
 check(view.level>initial&&sun.shadow.mapSize.x===1024,'stable fast frames restore quality');
 check(gl.width*gl.height<=1920*1080,'cap physical pixel count');
 const oldWidth=gl.width;
 stage.style.cssText='width:650px;max-width:none';resize();
 check(gl.width<oldWidth&&hud.width===stage.clientWidth*2&&close(cam.aspect,stage.clientWidth/stage.clientHeight),
       'resize updates perspective and buffers');
 pause(true);
 const stopped=clock;
 draws=0;run(60,60);
 check(close(clock,stopped)&&draws<=31,'paused clock and reduced background rendering');
 pause(false);draws=0;step(1);
 check(draws===1,'resume does not wait for the next background frame');

 // Only idle time should pass in these tests. Hit-stop and KO intentionally slow time.
 for(const hz of [10,12,15,20,24,30,60,120]){
  start();run(hz,hz);
  check(close(clock,1),'one second at '+hz+' Hz took '+clock);
 }
 start();step(5000);
 check(clock<=.150001,'bounded work after a stall');
 start();hitstop=.05;step(100);
 check(close(clock,.053),'apply the intentional pause only to its own interval');
 start();padKey('KeyJ',true);padKey('KeyJ',false);step(120);
 check(P.atkN===1,'catch-up does not duplicate an attack');
 start();padKey('ShiftLeft',true);padKey('ShiftLeft',false);step(120);
 check(P.dashN===1,'catch-up does not duplicate a dodge');

 // Exercise the full pose and camera calculations at the lowest and highest
 // settings. Hold the same simulation time and skip only WebGL submission.
 render=paint;drawHUD=hudPaint;renderer.render=()=>cam.updateMatrixWorld();
 function sample(level){
  start();view.level=level;fitBuffer();
  for(let i=0;i<10;i++)step(1000/60);
  padKey('KeyJ',true);padKey('KeyJ',false);
  const poses=[];
  for(let i=0;i<28;i++){
   step(1000/60);
   if(P.hit&&P.contact&&!P.buffer&&P.cmbStep<3){padKey('KeyJ',true);padKey('KeyJ',false)}
   const points=[P.x,P.y,A.hp,P.sta,P.atk,P.atkT];
   for(const rig of [models.P,models.A]){
    for(const name of ['head','hips','handL','handR','footL','footR']){
     points.push(...jointAt(rig,name).toArray())
    }
   }
   poses.push(points)
  }
  return poses
 }
 const low=sample(0),high=sample(renderLevels.length-1);
 check(low.some(row=>row[2]<FIGHTER_HP),'replay includes contact');
 check(low.every((row,i)=>row.every((x,j)=>close(x,high[i][j]))),'identical simulation and poses across quality levels');
 return count
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1340,height:820},deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const s=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const point=s.lastIndexOf('requestAnimationFrame(frame);');
  assert.ok(point>0);
  const html=s.slice(0,point).replace('requestAnimationFrame(frame);','')+
   'window.ready=()=>models.P.rig;window.exercise='+exercise.toString()+';'+s.slice(point+'requestAnimationFrame(frame);'.length);
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='http://arena.test')return r.abort();
   return r.fulfill(u.pathname==='/'?{contentType:'text/html',body:html}:{path:path.join(root,u.pathname)})
  });
  await page.goto('http://arena.test/');
  await page.waitForFunction(()=>window.ready?.(),null,{timeout:90000});
  const count=await page.evaluate(()=>window.exercise());
  assert.deepEqual(errors,[]);
  console.log(count+' adaptive rendering and timing checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
