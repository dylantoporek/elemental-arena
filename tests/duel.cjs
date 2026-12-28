// Two independent copies of the duel. Pass presence snapshots between
// browsers at 30 Hz, dropping one update while the attacker is moving.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');

function install(){
  window.ready=()=>models.P.rig;
  let incoming,outgoing;
  window.begin=([host,lag,heavy])=>{
    incoming=outgoing=null;
    Object.assign(NET,{host,rm:null,rp:null,on:true,e:35,lag,age:0});
    style='melee';start();introT=0;
    P.rotations={close:host?1:2};
    P.pursuits={close:host?2:1};
    P.heavyTurns=[0,0,host?0:1];
    if(!host){P.face=Math.PI/2;A.face=-Math.PI/2}
    P.y=(host?1:-1)*(heavy?HEAVY_REACH/2:16);A.y=-P.y;
    NET.rm={
      presence:async packet=>{outgoing=packet},
      peers:()=>[{isMe:false,kind:'viewer',presence:incoming||{g:{r:host?'g':'h'}}}]
    };
    netTick();
    return outgoing
  };
  window.stepRoom=([packet,n,attacking,heavy,air])=>{
    incoming=packet;
    if(attacking){
      if(heavy&&n===5)padKey('KeyU',true);
      if(heavy&&n===(heavy==='tap'?5:52))padKey('KeyU',false);
      if(air&&P.atkN===2&&P.contact&&!P.jumpAfter){
        padKey('Space',true);padKey('Space',false)
      }
      const link=P.hit&&P.contact&&!P.buffer&&P.atk>=0&&P.atkN<(heavy?4:air?5:6);
      if((!heavy&&n===5)||link){padKey('KeyJ',true);padKey('KeyJ',false)}
    }
    advancePlay(1/60);netTick();
    const actor=attacking?P:A;
    return {outgoing,key:actor.atk>=0?moveKey(actor):null,hp:P.hp,maxHp:P.maxHp}
  }
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
    const frame='requestAnimationFrame(frame);',i=src.lastIndexOf(frame);
    assert(i>0);
    const html=src.slice(0,i)+'('+install.toString()+')();'+src.slice(i+frame.length);
    const errors=[];
    const pages=await Promise.all([0,1].map(async()=>{
      const page=await browser.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.origin!=='http://arena.test')return route.abort();
        return route.fulfill(u.pathname==='/'?{contentType:'text/html',body:html}:{path:path.join(root,u.pathname)})
      });
      await page.goto('http://arena.test/');
      await page.waitForFunction(()=>window.ready?.(),null,{timeout:90000});
      return page
    }));
    for(const route of ['lights','heavy','tap','air'])for(const lag of [.027,.18])for(const striker of [0,1]){
      const heavy=(route==='heavy'||route==='tap')&&route,air=route==='air';
      let packets=await Promise.all(pages.map((p,j)=>p.evaluate(a=>begin(a),[!j,lag,heavy])));
      const sequences=[[],[]];
      let result;
      for(let n=0;n<(air?210:170);n++){
        result=await Promise.all(pages.map((p,j)=>
          p.evaluate(a=>stepRoom(a),[packets[1-j],n,j===striker,heavy,air])));
        if(n%2===0&&n!==(heavy?46:12))packets=result.map(x=>x.outgoing);
        result.forEach(({key},j)=>{
          if(key&&key!==sequences[j].at(-1))sequences[j].push(key)
        })
      }
      const label=JSON.stringify({route,lag,striker});
      assert.deepEqual(sequences[0],sequences[1],label);
      assert.equal(sequences[0].length,heavy?4:air?5:6,label);
      if(air)assert.deepEqual(sequences[0].slice(2),['dive','chop','stomp'],label);
      assert(Math.abs(result[1-striker].maxHp-result[1-striker].hp-(heavy==='tap'?31:heavy?33.8:air?36:46))<.01,label)
    }
    assert.deepEqual(errors,[]);
    console.log('Both clients agree on six-hit pursuits, jump transitions and tapped and charged heavy links in both directions')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
