// Optional full sweep. Run with node tests/elements.cjs [results.json].
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');

// Inject only into the test page. Use real casting, collision and resource code
// with fixed inputs. The normal practice refill would hide terrain damage.
function install(){
  const spells=[...ORDER,...ORDER.map(e=>pk(e,e)),...CMB.map(([a,b])=>pk(a,b))].map(k=>S[k]);
  const dt=1/60;
  window.ready=()=>models.P.rig;
  window.names=spells.map(s=>s.n);
  gDraw=()=>{}; // no texture uploads during the simulation
  let events=[];
  const release=castSpell,detonate=fireBlast,deposit=addField,react=gNote;
  castSpell=(f,o,sp)=>{events.push('cast '+sp.n);return release(f,o,sp)};
  fireBlast=p=>{events.push('blast');return detonate(p)};
  addField=(k,...args)=>{events.push('field '+k);return deposit(k,...args)};
  let reactions;
  gNote=(k,c,v)=>{reactions.add(k);react(k,c,v)};
  function queue(f,id,wall){
    if(id<0)return;
    f.q=spells[id].els.slice();
    if(wall){f.ctl.guard=f.gPrev=true;raiseWall(f)}
    else f.ctl.cast=true;
  }
  window.simulate=({i,j,d=240,delay=0,wall=0,prep='',floor='',follow=-1,second=2,
                    taps,angle=0,move=0,duration=5})=>{
    let seed=239;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    events=[];reactions=new Set();
    style='practice';drill=0;start();muted=true;diff='normal';sgCool=taps==null?1.6:0;
    for(const [f,sign] of [[P,-1],[A,1]]){
      f.x=move+sign*d/2*Math.cos(angle);f.y=sign*d/2*Math.sin(angle);
      f.face=angle+(sign===1?Math.PI:0);f.mana=100;
    }
    if(prep.startsWith('zone-'))addField(prep.slice(5),A.x,A.y);
    else if(prep)for(const k of prep.split('+'))gAdd(k,A.x,A.y,91,1);
    if(floor)gAdd(floor,0,0,221,1);
    let feed=0,charged=false,presses=0;
    const layers=new Set();
    for(let tick=0;tick<duration*60;tick++){
      if(tick===Math.max(-delay,0))queue(P,i,wall===2);
      if(tick===Math.max(delay,0))queue(A,j,wall>0);
      if(tick===second*60&&follow>=0)queue(P,follow,false);
      if(SG){
        presses+=(taps||0)*dt;
        while(presses>=1){presses--;mash(SG.pSide)}
        updateStruggle(dt);
      }else{hitstop=0;update(dt)}
      fx(dt);
      for(const h of heavies){
        feed=Math.max(feed,h.feed||0);
        charged ||= !!h.charged;
      }
      if(tick%6===5&&gDirty)for(const k of GL)if(!layers.has(k)&&G[k].some(v=>v>.05))layers.add(k);
      if(![P.hp,A.hp,P.x,A.x,P.y,A.y,P.z,A.z].every(Number.isFinite))throw Error('Invalid fighter state');
    }
    return {loss:[P,A].map(f=>+(f.maxHp-f.hp).toFixed(2)),events,feed,charged,layers:[...layers],reactions:[...reactions]};
  };
}

function cases(){
  const jobs=[];
  const add=(group,i,j,params={})=>jobs.push({group,i,j,...params});
  const shots=[0,1,2,3,4,5,7];
  for(let i=0;i<20;i++){
    for(let j=0;j<20;j++){
      for(const d of [130,240,360])add('duel',i,j,{d});
      add('delayed',i,j,{delay:12});
      if(shots.includes(i)&&shots.includes(j))for(const taps of [0,5.6,11])add('struggle',i,j,{taps});
    }
    for(let j=0;j<5;j++){
      add('wall',i,j,{wall:1});
      if(i<5)add('barriers',i,j,{d:134,wall:2});
    }
    for(const floor of ['fire','water','ice','mud'])add('terrain',i,-1,{floor});
    for(const d of [130,240,360])add('solo',i,-1,{d});
    for(let follow=-1;follow<20;follow++)add('sequence',i,-1,{follow,duration:7});
  }
  for(const d of [60,90,120,130,150,180,240,300,420])
    for(const delay of [-24,-12,0,12,24])add('volley',12,7,{d,delay});
  const floors=['','water','mud','fire','ice','water+charge','mud+charge','zone-steam',
    'zone-mud','zone-magma','zone-ice','zone-storm','zone-sand','zone-shock'];
  for(const prep of floors)for(let i=-1;i<20;i++)add('surface',i,-1,{d:130,prep});
  const tiles=['fire','water','mud','ice','charge'];
  for(const a of tiles)for(const b of tiles)add('layers',-1,-1,{prep:a+'+'+b,d:130});
  const moving=[[7,12],[6,12],[3,6]];
  for(const [a,b] of moving)for(const d of [130,240,360]){
    add('moving',a,b,{d});add('moving',b,a,{d});
  }
  for(const [i,follow] of [[16,3],[14,0],[10,1],[6,3]])for(const d of [130,240,360])
    for(const second of [1,2,3,4,5])add('timing',i,-1,{follow,d,second,duration:9});
  for(const [a,b] of [[1,5],[0,18],[7,10],[10,19],[0,-1],...moving])
    for(const angle of [0,Math.PI/8,Math.PI/4,Math.PI/2])for(const move of [0,3.75,-3.75]){
      add('position',a,b,{angle,move});add('position',b,a,{angle,move});
    }
  return jobs;
}

function verify(results){
  const duels=new Map();
  for(const r of results){
    const {group,i,j,d,events,loss}=r;
    const detail=JSON.stringify(r);
    assert(loss.every(hp=>hp>=0&&hp<=150),detail);
    assert(events.filter(e=>e==='blast').length<=events.filter(e=>e==='cast Meteor').length,detail);
    if(group==='duel')duels.set([i,j,d].join(),r);
    if(group==='sequence'&&r.follow>=0)assert.equal(events.filter(e=>e.startsWith('cast ')).length,2,detail);
    if(group==='moving'||group==='position'){
      const pair=[i,j].sort((a,b)=>a-b).join();
      if(pair==='7,12')assert(r.feed===(d===130?2:3)&&loss[i===12?0:1]===0,detail);
      if(pair==='3,6')assert(r.charged&&loss[i===6?1:0]===27,detail);
      if(pair==='6,12'||pair==='1,5')assert(events.includes('field steam')&&!r.layers.length&&!loss.some(Boolean),detail);
      if(pair==='0,18')assert(!loss.some(Boolean),detail);
    }
  }
  assert.equal(duels.size,1200);
  for(const r of duels.values()){
    const mirror=duels.get([r.j,r.i,r.d].join());
    assert(Math.abs(r.loss[0]-mirror.loss[1])<.25,'Side swap changed outcome '+JSON.stringify([r,mirror]));
  }
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const source=fs.readFileSync(path.join(root,'index.html'),'utf8');
    const healing='if(training())for(const f of[P,A])';
    assert(source.includes(healing));
    const html=source.replace(healing,'if(false)for(const f of[P,A])');
    const pos=html.lastIndexOf('requestAnimationFrame(frame);');
    assert(pos>0);
    const body=html.slice(0,pos)+'('+install.toString()+')();'+html.slice(pos+'requestAnimationFrame(frame);'.length);
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!=='http://arena.test')return route.abort();
      if(url.pathname==='/')return route.fulfill({body,contentType:'text/html'});
      return route.fulfill({path:path.join(root,url.pathname)});
    });
    await page.goto('http://arena.test/');
    await page.waitForFunction(()=>window.ready?.(),null,{timeout:90000});
    const spells=await page.evaluate(()=>window.names);
    assert.equal(spells.length,20);
    const jobs=cases(),results=[];
    assert.equal(jobs.length,3066);
    for(let n=0;n<jobs.length;n+=20){
      const batch=jobs.slice(n,n+20);
      const rows=await page.evaluate(b=>b.map(window.simulate),batch);
      rows.forEach((r,k)=>results.push({...batch[k],...r}));
    }
    if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify({spells,results},null,2));
    assert.deepEqual(errors,[]);
    verify(results);
    console.log(results.length+' elemental scenarios completed, regression checks passed');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
