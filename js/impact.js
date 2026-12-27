// Combat presentation only. No fighter velocities, clocks or game RNG here.
function createImpactFX(scene,K,reduced,puff){
 const V=THREE.Vector3,offset=new V();
 let kick=null;
 function bump(side,lift,back,power){
  if(reduced||kick&&kick.power>power&&kick.t<.055)return;
  kick={side,lift,back,power,t:0}
 }
 // Undo the last render offset before follow smoothing. Translate both ends
 // equally so the camera heading used by movement and spells doesn't rotate.
 function restore(cam,look){
  cam.position.sub(offset);look.sub(offset);offset.setScalar(0)
 }
 function camera(cam,look,dt){
  if(!kick)return;
  const k=kick;
  k.t+=dt;
  const u=Math.min(1,k.t/.19);
  const envelope=Math.sin(Math.PI*Math.sqrt(u))*(1-u)**2*k.power;
  offset.set(k.side*.10,k.lift*.09,k.back*.135).applyQuaternion(cam.quaternion).multiplyScalar(envelope);
  cam.position.add(offset);look.add(offset);
  if(u>=1)kick=null
 }

 // Instanced grit, leaves and paired skid lines. Each pool reuses one draw
 // call and has a hard limit even during a multi-fighter spell collision.
 const pools=[],dummy=new THREE.Object3D();
 function pool(geo,color,max){
  const material=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});
  const mesh=new THREE.InstancedMesh(geo,material,max);
  mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const items=[];
  pools.push({mesh,items});
  return item=>{if(items.length<max)items.push(item)}
 }
 const grit=pool(new THREE.TetrahedronGeometry(1),0xb5855d,36);
 const leaf=pool(new THREE.OctahedronGeometry(1),0xde7625,18);
 const track=pool(new THREE.PlaneGeometry(1,1),0x886347,16);
 const arc=pool(new THREE.RingGeometry(.969,1,30,1,-1.15,2.3),0xffefc3,12);
 function ground(f,dx,dy,power,skid){
  if(reduced||!f.onG)return;
  const x=f.x*K,z=f.y*K,y=f.z*K+.024;
  for(const side of [-1,1]){
   const px=x-side*dy*.16,pz=z+side*dx*.16;
   puff({x:px,y:y+.03,z:pz,vx:dx*power-dy*side*.4,vy:.29*power,vz:dy*power+dx*side*.4,
    life:.29+power*.15,s0:.12,s1:.23+power*.64,a:.24+power*.18,c0:'#e8c195',rotation:side,vr:side*.63});
   if(skid)track({x:px,y,z:pz,t:0,life:.48,dx,dy,length:power*.44});
   const count=power>.6?5:2;
   for(let i=0;i<count;i++){
    const s=(.38+i*.3)*power,w=side*(.38+.23*i);
    const flutter=i===3&&power>.75;
    (flutter?leaf:grit)({x:px,y,z:pz,vx:dx*s-dy*w,vz:dy*s+dx*w,
     vy:flutter?2.6:1.1+.24*i,t:0,life:flutter?.59:.29,flutter})
   }
  }
 }
 function wave(x,y,h,dx,dy,charged){
  if(reduced)return;
  if(charged)ripple={point:new V(x*K,h*K,y*K),age:0};
  for(const side of [-1,1])for(let i=0;i<(charged?2:1);i++){
   arc({x:x*K,y:h*K,z:y*K,t:-i*.043,life:.148+i*.04,dx,dy,side,r:charged?.9:.59})
  }
 }
 // Refract a small patch around a charged strike, never the HUD. Reuse
 // a single GPU texture and skip the pass when no ripple is on screen.
 let ripple=null,lens=null;
 const size=192,origin=new THREE.Vector2(),point=new V();
 function refract(renderer,cam){
  if(!ripple)return;
  const {width:w,height:h}=renderer.domElement;
  point.copy(ripple.point).project(cam);
  const x=Math.round((point.x+1)*w/2-size/2),y=Math.round((point.y+1)*h/2-size/2);
  if(Math.abs(point.z)>1||x<0||y<0||x+size>w||y+size>h)return;
  if(!lens){
   const texture=new THREE.FramebufferTexture(size,size,THREE.RGBAFormat);
   texture.minFilter=texture.magFilter=THREE.LinearFilter;
   const uniforms={image:{value:texture},rect:{value:new THREE.Vector4()},phase:{value:0}};
   const material=new THREE.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:`uniform vec4 rect;
     varying vec2 vUv;
     void main(){vUv=uv;gl_Position=vec4(rect.xy+uv*rect.zw,0.,1.);}`,
    fragmentShader:`uniform sampler2D image;
     uniform float phase;
     varying vec2 vUv;
     void main(){
      vec2 p=vUv-.5;
      float d=length(p);
      float edge=1.-smoothstep(.0,.105,abs(d-mix(.055,.39,phase)));
      if(edge<=.001)discard;
      gl_FragColor=texture2D(image,vUv-p*(.115*edge*(1.-phase)));
     }`});
   const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
   quad.frustumCulled=false;
   lens={texture,uniforms,quad}
  }
  lens.uniforms.rect.value.set(2*x/w-1,2*y/h-1,2*size/w,2*size/h);
  lens.uniforms.phase.value=ripple.age/.145;
  renderer.copyFramebufferToTexture(origin.set(x,y),lens.texture);
  const clear=renderer.autoClear;
  renderer.autoClear=false;
  renderer.render(lens.quad,cam);
  renderer.autoClear=clear
 }
 function update(dt){
  if(ripple&&(ripple.age+=dt)>=.145)ripple=null;
  for(const {mesh,items} of pools){
   if(!items.length&&!mesh.visible)continue;
   let n=0;
   for(let i=items.length-1;i>=0;i--){
    const p=items[i];p.t+=dt;
    if(p.t>=p.life){items.splice(i,1);continue}
    if(p.t<0)continue;
    const u=p.t/p.life,s=1-u;
    dummy.position.set(p.x,p.y,p.z);
    if(p.r){
     dummy.position.x+=p.dx*u*.46;dummy.position.z+=p.dy*u*.46;
     dummy.rotation.set(0,Math.atan2(p.dx,p.dy),p.side<0?Math.PI:0,'YXZ');
     dummy.scale.setScalar(p.r*(1-s*s))
    }else if(p.length){
     const length=p.length*Math.min(1,u*4);
     dummy.position.x+=p.dx*length*.5;dummy.position.z+=p.dy*length*.5;
     dummy.rotation.set(-Math.PI/2,Math.atan2(p.dx,p.dy),0,'YXZ');
     dummy.scale.set(.038*s,length,1)
    }else{
     dummy.position.x+=p.vx*p.t;dummy.position.z+=p.vz*p.t;
     dummy.position.y+=Math.max(0,(p.vy-(p.flutter?4.4:7)*p.t)*p.t);
     dummy.rotation.set(p.t*17,p.t*11,p.t*24,'XYZ');
     if(p.flutter)dummy.scale.set(.12*s,.019*s,.066*s);
     else dummy.scale.setScalar(.044*s)
    }
    dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix)
   }
   mesh.visible=n>0;mesh.count=n;mesh.instanceMatrix.needsUpdate=true
  }
 }
 function clear(){
  kick=null;ripple=null;
  for(const {items,mesh} of pools){items.length=0;mesh.count=0;mesh.visible=false}
 }
 return {bump,camera,restore,ground,wave,update,clear,refract}
}

// Layer transients, filtered fabric/grit and a pitched body resonance. Vary
// pitch and sample offset independently of the simulation's random stream.
function impactSound(ctx,noise,kind,power){
 const t=ctx.currentTime;
 const variation=1+.048*Math.sin(t*37);
 const amp=Math.min(1.35,power);
 function voice(hz,end,volume,life,delay=0,band=0){
  const at=t+delay,g=ctx.createGain(),source=band?ctx.createBufferSource():ctx.createOscillator();
  const node=band?ctx.createBiquadFilter():source;
  if(band){
   source.buffer=noise;source.connect(node);node.type='bandpass';node.Q.value=band
  }
  node.frequency.setValueAtTime(hz*variation,at);
  node.frequency.exponentialRampToValueAtTime(end,at+life*.72);
  g.gain.setValueAtTime(.0001,at);
  g.gain.linearRampToValueAtTime(volume*amp,at+(kind==='swish'?.035:.003));
  g.gain.exponentialRampToValueAtTime(.0001,at+life);
  node.connect(g).connect(ctx.destination);
  if(band)source.start(at,(t*.137)%.04);else source.start(at);
  source.stop(at+life)
 }
 switch(kind){
  case 'swish':
   voice(1450,275,.17,.14,0,.74);voice(3500,1300,.067,.083,.025,1.4);return;
  case 'plant':
   voice(345,112,.23,.115,0,.8);voice(2080,590,.094,.11,.014,1.1);return;
  case 'parry':
   voice(4100,900,.38,.105,0,.74);voice(1320,1170,.094,.29);
   voice(2010,1860,.04,.21,.009);voice(245,80,.16,.11);return;
  case 'block':
   voice(890,270,.4,.132,0,.8);voice(255,102,.205,.14);
   voice(1700,430,.135,.19,.035,1.6);return;
  case 'body':
   voice(655,165,.52,.155,0,.9);voice(182,64,.29,.174);
   voice(1560,580,.18,.09,0,1);return;
  case 'heavy':
   voice(2800,610,.39,.10,0,.69);voice(156,44,.31,.23);
   voice(750,185,.45,.19,.024,.96);voice(252,78,.138,.148,.031);return;
  default:
   voice(3200,900,.37,.079,0,.82);voice(1020,360,.28,.12,.007,1);
   voice(220,86,.21,.135)
 }
}

// Project the contact through the gameplay camera. Keep the middle of each
// silhouette clear and draw the trailing edge beyond the struck fighter.
function createContactArt(ctx,project,reduced){
 const bursts=[],tau=Math.PI*2;
 function hit(x,y,h,dx,dy,power,high){
  if(reduced)return;
  if(bursts.length===8)bursts.shift();
  bursts.push({x,y,h,dx,dy,power,high,age:0,life:.125+.095*power})
 }
 function update(dt){
  for(let i=bursts.length-1;i>=0;i--){
   const b=bursts[i];
   if((b.age+=dt)>=b.life)bursts.splice(i,1)
  }
 }
 function stroke(r,from,to,width,color){
  ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.arc(0,0,r,from,to);ctx.stroke()
 }
 function shard(a,start,end,width,color){
  const x=Math.cos(a),y=Math.sin(a),mid=start+.24*(end-start);
  ctx.beginPath();ctx.moveTo(x*start,y*start);
  ctx.lineTo(x*mid-y*width,y*mid+x*width);ctx.lineTo(x*end,y*end);
  ctx.lineTo(x*mid+y*width*.45,y*mid-x*width*.45);
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
 }
 function scale(p,x,y,h){
  return Math.min(105,Math.abs(project(x,y,h+30).y-p.y))
 }
 function impacts(){
  for(const b of bursts){
   const {x,y,h,dx,dy,power}=b;
   const p=project(x,y,h),exit=project(x+dx*22,y+dy*22,h+b.high);
   if(!p.ok||!exit.ok)continue;
   const u=b.age/b.life,grow=1-(1-u)**3;
   const r=scale(p,x,y,h)*(.50+power*.49);
   if(r<6)continue;
   ctx.save();ctx.translate(p.x,p.y);
   ctx.rotate(Math.atan2(exit.y-p.y,exit.x-p.x));
   // A white core breaks into a fan of hot orange strokes. The longer
   // strokes travel along the blow, including on an upward launcher.
   ctx.globalAlpha=Math.min(1,(1-u)*1.7);
   const start=r*(.05+grow*.48);
   for(let i=-4;i<=4;i++){
    const a=i*.38+.09*Math.sin(i*7);
    const length=(i%2?.58:1)*(1-Math.abs(i)*.084);
    const end=start+r*length*(.61+grow*.89);
    shard(a,start,end,r*.072,'#ec5522');
    shard(a,start,end*.94,r*.036,'#fff2a3')
   }
   if(u<.48){
    ctx.globalAlpha=1-u/.48;
    for(let i=0;i<6;i++)shard(i*tau/6+.17,0,r*(i%2?.39:.66),r*.098,'#fffce2')
   }
   if(power>=1){
    ctx.translate(Math.hypot(exit.x-p.x,exit.y-p.y)*grow,0);
    ctx.scale(.44,1);
    ctx.globalAlpha=.92*(1-u);
    stroke(r*(.3+grow),-2.25,2.25,5*(1-u)+1,'#fff6cf')
   }
   ctx.restore()
  }
 }
 // The gold rim is the counter clock itself. It never has a separate fade
 // or lifetime, including during hit-stop, pause and an immediate response.
 function parry(f,remaining){
  const h=f.z+35,p=project(f.x,f.y,h);
  if(!p.ok||remaining<=0)return;
  const size=scale(p,f.x,f.y,h);
  if(size<7)return;
  const u=1-remaining,front=1-(1-Math.min(1,u*3.4))**3;
  const r=size*(reduced?.82:.34+.61*front+.18*u);
  ctx.save();ctx.translate(p.x,p.y);
  if(!reduced&&u<.50){
   ctx.globalAlpha=.84*(1-2*u);
   for(let i=0;i<12;i++){
    const a=i*tau/12+.13;
    shard(a,r*.93,r*(i%3===0?1.52:1.23),size*.027,'#fff8ce')
   }
   stroke(r*1.15,0,tau,2.5,'#ffbd37');
   stroke(r*.83,0,tau,1.5,'#fff4bc')
  }
  const a=-Math.PI/2,b=a+tau*remaining;
  ctx.globalAlpha=.92;ctx.lineCap='round';
  stroke(r,0,tau,1.4,'#ffce6380');
  stroke(r,a,b,6,'#85390f');
  stroke(r,a,b,4.3,'#ffae21');
  stroke(r,a,b,2,'#fffad2');
  ctx.translate(r*Math.cos(b),r*Math.sin(b));
  for(let i=0;i<4;i++)shard(i*tau/4,0,i%2?8:5,2.4,'#fffada');
  ctx.restore()
 }
 return {hit,update,impacts,parry,clear(){bursts.length=0}}
}
