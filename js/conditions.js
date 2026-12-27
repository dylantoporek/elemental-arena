// Composited in the game's 960 x 540 HUD coordinates. No additional
// scene meshes, lights or postprocessing passes for afflicted fighters.
function createConditionArt(ctx,info,reduced){
 const paths={
  burn:'M0 -7 Q6 -2 5 2 Q5 6 0 6 Q-7 6 -4 -3 L-2 0 Q1 -2 0 -7Z M0 1 Q-3 5 0 5 Q3 5 0 1Z',
  frozen:'M0 -6 V6 M-5.2 -3 L5.2 3 M-5.2 3 L5.2 -3 M-2 -5 L0 -3 L2 -5 M-2 5 L0 3 L2 5',
  paralysis:'M1 -7 L-5 1 H-1 L-2 7 L5 -1 H1 L4 -7Z',
  winded:'M-6 -3 H2 C6 -3 4 -7 2 -5 M-5 0 H5 M-6 3 H0 C4 3 3 7 1 5',
  weightedDown:'M-6 3 L-3 -4 L1 -6 L6 2 L4 5 H-4Z M-6 3 L0 1 L1 -6 M0 1 L4 5',
  wet:'M0 -7 C-1 -4 -5 0 -5 2 A5 5 0 0 0 5 2 C5 0 1 -4 0 -7Z',
  boundT:'M-4 -1 V-3 A4 4 0 0 1 4 -3 V-1 M-5 -1 H5 V5 H-5Z M0 1 V3'
 };
 const symbols=Object.entries(paths).map(([key,d])=>({
  key,d,path:new Path2D(d),fill:['burn','paralysis','wet'].includes(key),color:info[key][1]
 }));
 const list=document.getElementById('conditions');
 list.innerHTML=symbols.map(({key,d,color,fill})=>
  '<li><svg width="21" height="21" viewBox="-10 -10 20 20" aria-hidden="true" style="vertical-align:middle"><circle r="9" fill="#101a22" stroke="'+color+'"/><path d="'+d+'" fill-rule="evenodd" fill="'+(fill?color:'none')+'" stroke="'+color+'" stroke-width="'+(fill?.4:1.5)+'"/></svg> <b>'+info[key][0]+'</b> '+info[key][2]+'</li>').join('');
 const active=(f,k)=>f[k]>0||k==='burn'&&f.floorBurn>0;
 function badges(f,x,y,side=1){
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(const {key,path,fill,color} of symbols){
   if(!active(f,key))continue;
   ctx.save();ctx.translate(x,y);
   ctx.beginPath();ctx.arc(0,0,9,0,2*Math.PI);ctx.fillStyle='#0b141c';ctx.fill();
   ctx.lineWidth=1.25;ctx.strokeStyle=ctx.fillStyle=color;ctx.stroke();
   if(fill)ctx.fill(path,'evenodd');else {ctx.lineWidth=1.6;ctx.stroke(path)}
   ctx.restore();x+=side*21
  }
  ctx.restore()
 }
 // Frost grows from the ankles along the projected limbs. Prefer the
 // animated bones, falling back to body proportions on the simple rigs.
 function body(f,base,top,time,rig,camera){
  const smoke=active(f,'burn');
  if(!smoke&&!f.frozen&&!f.paralysis)return;
  if(!base.ok||!top.ok)return;
  const h=base.y-top.y;
  if(h<12||h>900)return;
  ctx.save();ctx.translate(base.x,base.y);ctx.scale(h/100,h/100);
  const joint=(name,x,y)=>{
   const bone=rig?.bones?.['DEF-'+name];
   if(!bone||!rig.root.visible)return [x,y];
   const pt=new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld).project(camera);
   const u=((pt.x+1)*480-base.x)*100/h,v=((1-pt.y)*270-base.y)*100/h;
   return Math.abs(u)<90&&v>-155&&v<20?[u,v]:[x,y]
  };
  const t=reduced?.37:time;
  if(smoke){
   const [x,y]=joint('hips',0,-49);
   for(let i=0;i<8;i++){
    const a=(t*1.14+i*.125)%1,r=6+a*10;
    const u=x+(i%2?1:-1)*(13+Math.sin(i+t*5)*4+a*10),v=y-14-a*54;
    const g=ctx.createRadialGradient(u,v,0,u,v,r);
    g.addColorStop(0,i%2?'#241813f5':'#79695bf0');g.addColorStop(.45,'#53493fb0');g.addColorStop(1,'#67594d00');
    ctx.globalAlpha=(1-a*a)*.95;ctx.fillStyle=g;ctx.fillRect(u-r,v-r,2*r,2*r)
   }
  }
  if(f.frozen>0){
   ctx.globalAlpha=Math.min(1,f.frozen*4);
   const growth=reduced?1:Math.min(1,(f.frostAge||0)*2.7+.18);
   for(const side of ['L','R']){
    const sign=side==='L'?-1:1;
    const foot=joint('foot'+side,sign*12,-6),knee=joint('shin'+side,sign*10,-28);
    const hip=joint('thigh'+side,sign*8,-50),elbow=joint('forearm'+side,sign*21,-63);
    const hand=joint('hand'+side,sign*24,-48),shoulder=joint('upper_arm'+side,sign*13,-76);
    for(const [i,[a,b]] of [[foot,knee],[knee,hip],[hand,elbow],[elbow,shoulder]].entries()){
     const k=Math.min(1,growth*5-i);
     if(k<=0)continue;
     const len=Math.hypot(b[0]-a[0],b[1]-a[1])*k;
     if(len<2||len>35)continue;
     const r=(i<2?4.1:3.3)*k;
     ctx.save();ctx.translate(...a);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2);
     ctx.fillStyle='#78ccf89c';ctx.strokeStyle='#bff4ff';ctx.lineWidth=.48;
     ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(-r*1.3,-len*.55);ctx.lineTo(-r*.7,-len);
     ctx.lineTo(r*.6,-len*.8);ctx.lineTo(r*1.5,-len-2);
     ctx.lineTo(r,-len*.45);ctx.lineTo(r,.6);ctx.closePath();ctx.fill();ctx.stroke();
     ctx.fillStyle='#d6faffbf';ctx.beginPath();ctx.moveTo(-r,0);
     ctx.lineTo(r*.6,-len*.8);ctx.lineTo(r,-len*.45);ctx.fill();ctx.restore()
    }
   }
  }
  if(f.paralysis>0){
   ctx.globalAlpha=Math.min(1,f.paralysis*5);
   const tick=Math.floor(t*10);
   for(const side of [-1,1]){
    const phase=tick*.7+side*2;
    ctx.beginPath();
    for(let i=0;i<=14;i++){
     const u=i/14;
     const x=side*(15+Math.sin(phase+u*7)*5+Math.sin(i*8.3+phase)*4+(i%2)*4);
     const y=-86+u*70+Math.cos(phase+i*9)*3;
     if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
     if(i===4||i===10){
      ctx.lineTo(x+side*6,y-1);ctx.lineTo(x+side*9,y+4);ctx.moveTo(x,y)
     }
    }
    ctx.lineJoin='round';ctx.strokeStyle='#ffbd27a6';ctx.lineWidth=1.9;ctx.stroke();
    ctx.strokeStyle='#fffcd9';ctx.lineWidth=.76;ctx.stroke()
   }
  }
  ctx.restore()
 }
 const placed=[];
 function begin(){placed.length=0}
 function health(f,at,color,side){
  const w=84,tx=28;
  let n=0;
  for(const icon of symbols)if(active(f,icon.key))n++;
  const left=w/2+4+(side<0?n*21:0),right=w/2+tx+4+(side>0?n*21:0);
  let x=Math.max(left+4,Math.min(956-right,at.x)),y=Math.round(at.y);
  // Start with the hero. Stagger the far plate when both heads line up.
  for(let i=0;i<=placed.length;i++){
   const other=placed.find(p=>x-left<p.r&&x+right>p.l&&Math.abs(p.y-y)<23);
   if(!other)break;
   if(other.y<100){x=other.r+left+5; if(x+right>956)x=other.l-right-5}
   else y=other.y-24
  }
  x=Math.round(Math.max(left+4,Math.min(956-right,x)));y=Math.max(14,y);
  placed.push({l:x-left,r:x+right,y});
  ctx.save();ctx.translate(x,y);ctx.lineJoin='round';
  ctx.fillStyle='#0a131bea';ctx.beginPath();ctx.roundRect(-w/2-4,-6,w+8+tx,12,3);ctx.fill();
  ctx.fillStyle='#455054';ctx.fillRect(-w/2,-3,w,6);
  ctx.fillStyle='#ffe6b3';ctx.fillRect(-w/2,-3,w*Math.min(1,f.hpLag/f.maxHp),6);
  ctx.fillStyle=color;ctx.fillRect(-w/2,-3,w*Math.min(1,f.hp/f.maxHp),6);
  ctx.fillStyle='#ffffff60';ctx.fillRect(-w/2,-3,w*f.hp/f.maxHp,1.25);
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-4,7);ctx.lineTo(4,7);ctx.lineTo(0,11);ctx.fill();
  ctx.font='700 11px sans-serif';ctx.fillStyle='#fff7df';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(Math.ceil(f.hp),w/2+15,.5);
  if(n)badges(f,side<0?-w/2-15:w/2+tx+15,0,side);
  ctx.restore()
 }
 return {begin,health,body,badges}
}
