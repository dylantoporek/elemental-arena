// Run with Node and Playwright. Exercise real DOM, input dispatch and spell releases.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');

function exercise(){
 let checks=0;
 function check(ok,message){if(!ok)throw Error(message);checks++}
 const $=selector=>document.querySelector(selector);
 const pad={connected:true,mapping:'standard',axes:[0,0,0,0],
  buttons:Array.from({length:18},()=>({pressed:false,value:0}))};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
 function press(...ids){
  pad.buttons.forEach((b,i)=>b.pressed=ids.includes(i));padPoll(1/60)
 }
 function tap(id){press(id);press()}
 function key(code){padKey(code,true);padKey(code,false)}
 function tick(n=1){for(let i=0;i<n;i++)advancePlay(1/60)}
 function fresh(){press();style='practice';start();P.y=135;A.y=-135}
 // Inspect the labels actually painted by the in-game HUD.
 function hudText(){
  const labels=[],paint=hc.fillText;
  hc.fillText=function(t,...args){labels.push(t);paint.call(this,t,...args)};
  try{drawHUD()}finally{hc.fillText=paint}
  return labels
 }
 check(bars.enabled&&!$('[data-magic]'),'bars are the only demo option');
 // Exercise the retained legacy code without adding a menu entry.
 setMagicMode(false);
 fresh();tap(12);tap(15);
 check(P.q.join('+')==='fire+water'&&!P.ctl.cast,'original controller queues elements');
 tap(7);tick();check(P.lCast==='fire+water','R2 still shoots in queue mode');
 setMagicMode(true);showMenu();$('#editLoadout').click();
 check(bars.editing&&document.querySelectorAll('[data-spell]').length===55,'editor has all spells');
 tap(5);tap(13);
 check($('#barTabs [aria-pressed=true]').dataset.bar==='1'&&document.activeElement.dataset.slot==='1','R1 and D-pad select a slot in the editor');
 tap(0);check(document.activeElement.dataset.spell==='water+water','cross focuses equipped spell');
 tap(15);tap(0);check($('#barSlots [data-slot="1"]').textContent.includes('Air bullets'),'equip via controller');
 tap(2);check($('#loadCount').textContent.startsWith('19'),'clear a slot');
 tap(1);check(!bars.editing&&bars.enabled,'cancel keeps bars enabled');
 $('#editLoadout').click();$('#loadTier').value='dragon';$('#loadTier').dispatchEvent(new Event('change'));
 check(document.querySelectorAll('[data-spell]').length===5,'dragon filter');
 $('#loadElement').value='earth';$('#loadElement').dispatchEvent(new Event('change'));
 check(document.querySelectorAll('[data-spell]').length===1,'combine filters');
 $('#loadCancel').click();
 check(bars.enabled,'starter bars stay active');
 const dpad=[12,15,13,14],shapes=[2,3,1,0,4],seen=new Set();
 fresh();
 for(const [i,dir] of dpad.entries()){
  tap(dir);
  const words=hudText(),heading=words.indexOf(['UP','RIGHT','DOWN','LEFT'][i]);
  check(heading>=0&&words.includes('HOLD R2')&&words.includes('L1'),'key visible before holding R2 '+dir);
  let last=heading;
  for(let j=0;j<5;j++){
   last=words.indexOf(bars.slot(j).n,last+1);
   check(last>heading,'spell in button order on bar '+dir+' slot '+j)
  }
 }
 press(7);check(hudText().includes('R2 HELD'),'key shows armed state');
 press();padOn=false;key('ArrowUp');
 const keyboard=hudText();
 check(keyboard.includes('UP')&&keyboard.includes('ARROWS')&&['1','2','3','4','5'].every(k=>keyboard.includes(k)),'keyboard key follows arrow selection');
 for(const dir of dpad)for(const [slot,id] of shapes.entries()){
  fresh();press(dir);press(7);tick();
  check(!P.nCast&&!P.q.length,'modifier alone does nothing');
  const spell=bars.slot(slot);
  check(spell&&!seen.has(spell.key),'unique starter spell '+dir+'/'+id);seen.add(spell.key);
  press(7,id);tick();
  check(P.spell===spell&&P.nCast===1&&!P.q.length,'cast immediately '+spell.n);
  check(!P.nAtk&&!P.dashN&&!P.jumpN&&!P.ctl.altHeld&&P.onG,'no normal action '+spell.n);
  for(let i=0;i<53;i++){press(7,id);tick()}
  check(P.nCast===1&&P.releaseSpell===spell&&P.mana===100,'one release per press in practice '+spell.n);
  press(id);tick();check(!P.nAtk&&!P.dashN&&!P.jumpN,'releasing R2 first does not leak input');
 }
 fresh();press(7,15,2);press(12);tick();
 check(P.lCast==='fire+fire','same frame D-pad and R2 chord uses chosen move, later switch cannot redirect it');
 fresh();press(7);press();press(2);tick();
 check(P.atk===CHAIN[0]&&!P.cast,'square without R2 punches');
 fresh();press(3);tick();check(P.atk===HEAVY_ID&&!P.cast,'triangle without R2 is heavy');
 fresh();press(1);tick();check(P.dashN===1&&!P.cast,'circle without R2 dodges');
 fresh();press(0);tick();check(P.jumpN===1&&!P.cast,'cross without R2 jumps');
 fresh();press(4);tick();check(!P.cast&&!P.q.length,'L1 alone never queues');
 fresh();press(7,5,2);tick();check(P.lWall==='fire'&&!P.nCast,'guard + slot raises wall');
 check(hudText().includes('Fire wall'),'guard shows wall mappings');
 press(7,5);press(7,5,2);tick();check(P.nWall===1&&!P.nCast,'wall cooldown never spends on another spell');
 fresh();press(5);tick();press(7,2);tick();check(!P.nWall&&P.nCast===1,'released guard cannot redirect the spell');
 fresh();press(6);tick(15);check(P.recharging,'L2 still charges');
 fresh();key('ArrowLeft');key('Digit4');tick();
 check(P.lCast==='lightning+lightning+lightning'&&!P.q.length&&!P.ctl.mx,'keyboard slot and D-pad equivalent');
 fresh();key('ArrowDown');key('Numpad3');tick();check(P.spell.bind>0,'keyboard binding spell');
 fresh();key('KeyL');tick();check(!P.nCast&&!P.q.length,'no separate cast button');
 fresh();P.stun=.2;press(7,2);tick(30);check(!P.cast&&!P.nCast&&!P.q.length,'stun does not leave a delayed cast');
 fresh();tap(12);press(7,2);pause(true);pause(false);tick();
 check(!P.nCast,'pause clears pending slot');
 style='mixed';start();introT=0;P.mana=19;press();press(7,2);tick();
 check(!P.nCast&&!P.q.length,'insufficient mana');
 P.mana=100;tick();check(!P.nCast,'no autocast when mana returns');
 press(7);press(7,2);tick();
 check(P.spell===S.fire&&P.mana>=80&&P.mana<81,'normal mana cost');
 fresh();castSpell(P,A,S.fire);castSpell(A,P,S.water);
 for(let i=0;i<60&&!SG;i++)tick();
 check(!!SG,'clash started');
 const before=SG.bal;tap(2);check(SG.bal!==before&&!P.ctl.punch,'clash input still works');
 for(const startMode of [startBoss,startHorde,()=>startRoyale(0,[0,1])]){
  press();startMode();introT=0;P.mana=100;press(7,2);tick();
  check(P.lCast==='fire'&&!P.nAtk,'direct cast in '+mode);
  check(hudText().includes('R2 HELD'),'spell key in '+mode)
 }
 const guest=BR.players[1];
 brInput(guest,{cast:true,quick:'toString',q:[]});tick();
 check(!guest.nCast,'invalid remote key ignored');
 brInput(guest,{cast:true,quick:'water',q:[]});tick();
 check(guest.lCast==='water'&&!guest.ctl.quick,'remote cast is consumed once');
 showMenu();$('#editLoadout').click();$('#clearSlot').click();tap(9);
 fresh();press(7,2);tick();check(!P.cast&&!P.nAtk&&P.notice?.label==='Empty slot','empty slot is safe');
 check(hudText().includes('Empty'),'key marks an empty slot');
 // Assign every move from the editor and drive the normal cast through release.
 for(const s of spellList){
  press();pause(true);$('#pauseLoadout').click();
  $('#loadSearch').value=s.n;$('#loadSearch').dispatchEvent(new Event('input'));
  const card=$('[data-spell="'+s.key+'"]');
  check(card&&card.textContent.includes(s.cost+' MP'),'search for '+s.n);
  card.click();$('#loadSave').click();pause(false);
  check(hudText().includes(s.n),'HUD reflects saved spell '+s.n);
  fresh();press(7,2);tick();press();tick(Math.ceil(castTime(s)*60));
  check(P.releaseSpell===s&&P.lCast===s.key&&P.nCast===1,'equipped spell released '+s.n)
 }
 showMenu();setMagicMode(false);
 fresh();tap(12);tap(12);tap(7);tick();
 check(!hudText().includes('HOLD R2'),'key hidden in queue mode');
 check(P.lCast==='fire+fire','queue works after switching back');
 setMagicMode(true);showMenu();return checks
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const point=src.lastIndexOf('requestAnimationFrame(frame);');
  assert.ok(point>0);
  const html=src.slice(0,point)+'window.barsActive=()=>bars.enabled;window.ready=()=>models.P.rig;window.exercise='+exercise.toString()+';'+src.slice(point+'requestAnimationFrame(frame);'.length);
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='http://arena.test')return r.abort();
   return r.fulfill(u.pathname==='/'?{body:html,contentType:'text/html'}:{path:path.join(root,u.pathname)})
  });
  await page.goto('http://arena.test/');
  await page.waitForFunction(()=>window.ready?.(),null,{timeout:90000});
  const count=await page.evaluate(()=>window.exercise());
  await page.click('#editLoadout');
  await page.click('[data-bar="3"]');await page.click('[data-slot="2"]');
  await page.fill('#loadSearch','winter');await page.click('[data-spell="air+water+water"]');
  await page.click('#loadSave');
  await page.evaluate(()=>{
   const key='ea-spell-bars-v1',saved=JSON.parse(localStorage.getItem(key));
   localStorage.setItem(key,JSON.stringify({...saved,enabled:false}))
  });
  await page.reload();
  assert.equal(await page.locator('[data-magic]').count(),0);
  assert(await page.evaluate(()=>window.barsActive()));
  await page.click('#editLoadout');await page.click('[data-bar="3"]');
  assert.match(await page.textContent('[data-slot="2"]'),/Winter Prison/);
  await page.keyboard.press('Escape');assert.equal(await page.isVisible('#loadout'),false);
  assert.deepEqual(errors,[]);
  console.log(count+' slot, input and spell checks passed. Browser save, reload and cancel passed.')
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
