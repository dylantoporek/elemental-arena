// Render-only wardrobe. IDs come from stable room roles, never local camera order.
function createNationWardrobe(){
 const ids=['cedar','sunstone','basalt'];
 const templates=new Map();
 const identity=new THREE.Matrix4();
 function load(){
  const loader=new THREE.GLTFLoader();
  for(const id of ids){
   loader.load('assets/'+id+'.glb',g=>{
    let skin;
    g.scene.traverse(o=>{if(o.isSkinnedMesh)skin=o});
    if(!skin?.geometry.attributes._ink){
     console.warn('Missing nation mesh',id);
     return
    }
    skin.geometry.computeVertexNormals();
    templates.set(id,skin)
   },undefined,error=>console.warn('Keeping base fighter for '+id,error))
  }
 }

 const ink=new THREE.MeshBasicMaterial({color:'#21131a',side:THREE.BackSide});
 ink.onBeforeCompile=shader=>{
  shader.fragmentShader='varying float vEdge;\n'+shader.fragmentShader.replace('#include <output_fragment>',
   'if(vEdge<.0002)discard;\n#include <output_fragment>');
  shader.vertexShader='varying float vEdge;attribute vec4 _ink;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nvEdge=_ink.x*.0051;transformed+=normal*vEdge;')
 };
 function fabric(){
  const mat=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide});
  const accent={value:0};
  mat.onBeforeCompile=shader=>{
   shader.uniforms.warmSash=accent;
   shader.vertexShader='attribute vec4 _ink;uniform float warmSash;\n'+shader.vertexShader.replace('#include <color_vertex>',
    '#include <color_vertex>\nvColor.rgb=mix(vColor.rgb,vec3(.99,.69,.26),warmSash*_ink.y);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
    vec3 L = (viewMatrix*vec4(normalize(vec3(-.45,.82,.38)),0.)).xyz;
    float a = dot(normal,L)*.76+normal.y*.18+normal.z*.19;
    float light = smoothstep(.02,.055,a);
    vec3 tone = mix(vec3(.58,.48,.53),vec3(1.03,1.01,.97),light);
    tone += .10*smoothstep(.69,.73,a);
    float rim = (1.-smoothstep(.05,.30,abs(dot(normal,normalize(vViewPosition))))) * smoothstep(-.25,.22,normal.y-normal.x*.36);
    outgoingLight = diffuseColor.rgb*diffuseColor.rgb*tone+vec3(.056,.039,.019)*rim+totalEmissiveRadiance;
    #include <output_fragment>`);
  };
  return {mat,accent}
 }

 // The three GLBs share the fighter's bind pose. Reuse the gameplay bones,
 // cloning only cloth and hair joints. Each actor gets a private skeleton.
 function equip(M,id){
  if(!id&&!M.outfit||M.outfit?.id===id)return;
  const skin=templates.get(id);
  if(M.outfit){
   M.outfit.remove();
   M.outfit=null
  }
  if(!skin)return; // Keep the base rig while streaming or if an asset failed.
  const original=M.gi,hidden=[],roots=[],joints=new Map();
  const source=skin.skeleton;
  const bones=source.bones.map(b=>{
   if(M.bones[b.name])return M.bones[b.name];
   const joint=b.clone(false),parent=M.bones[b.parent.name];
   if(parent)roots.push(joint);
   (parent||joints.get(b.parent.name).joint).add(joint);
   joints.set(b.name,{joint,rest:b.quaternion});
   return joint
  });
  const skeleton=new THREE.Skeleton(bones,source.boneInverses);
  M.man.traverse(o=>{if(o.isMesh&&o.visible){hidden.push(o);o.visible=false}});
  const {mat,accent}=fabric();
  const meshes=[mat,ink].map(material=>{
   const mesh=new THREE.SkinnedMesh(skin.geometry,material);
   mesh.name=material===ink?'Ink':skin.name;
   mesh.userData.outline=material===ink;
   mesh.castShadow=material===mat;mesh.frustumCulled=false;
   M.man.add(mesh);mesh.bind(skeleton,identity);
   return mesh
  });
  M.gi=mat;
  function turn(name,x,y,z){
   const b=joints.get('DEF-'+name);
   b.joint.quaternion.copy(b.rest).multiply(rotation.setFromEuler(angles.set(x,y,z)))
  }
  let sway=0;
  function animate(f,t,dt){
   const speed=M.rib||0;
   sway+=(Math.min(.85,Math.hypot(f.vx,f.vy)/269+(f.atk>=0?.3:0))-sway)*Math.min(1,dt*10);
   accent.value=f.ally&&f.role==='brawler'?1:0;
   if(id==='sunstone'){
    turn('braid',.09+speed*.52,.09*Math.sin(4*t),-.05+.09*Math.sin(5*t));
    turn('braidB',.12+speed*.6+.1*Math.sin(6*t),.07*Math.sin(5*t),.16*Math.sin(5*t-.7))
   }
   M.bones['DEF-hips'].getWorldQuaternion(invHip).invert();
   for(const s of sides){
    if(id==='cedar'){
     turn('tie'+s,.12+speed*.72+Math.sin(t*5+s)*.065,s*.08+Math.sin(t*3)*.1,s*.07);
     turn('tie'+s+'B',.03+Math.sin(t*9+s)*.16,Math.sin(t*4+s)*.13,s*.1)
    }
    const side=s===1?'L':'R';
    M.bones['DEF-thigh'+side].getWorldPosition(hip);
    M.bones['DEF-shin'+side].getWorldPosition(leg).sub(hip).applyQuaternion(invHip).normalize();
    const z=leg.z+.246*leg.y;
    for(const a of sides){
     const name='skirt'+s+'_'+a;
     const flare=Math.max(0,a*z),lateral=Math.max(0,leg.x*s);
     turn(name,-a*flare*.96+sway*.14-a*(id==='cedar'?.066:.018),Math.sin(t*3+s)*.04,s*(.018+lateral*.76+.13*sway+.028*Math.sin(t*3+s)));
     turn(name+'B',sway*.31-a*.052+Math.sin(t*5+s)*.051,s*.04,s*(.05+.088*sway))
    }
   }
  }
  function remove(){
   M.man.remove(...meshes);
   for(const b of roots)b.removeFromParent();
   for(const o of hidden)o.visible=true;
   skeleton.dispose();mat.dispose();M.gi=original
  }
  M.outfit={id,animate,remove}
 }
 const sides=[-1,1],angles=new THREE.Euler(),rotation=new THREE.Quaternion();
 const hip=new THREE.Vector3(),leg=new THREE.Vector3(),invHip=new THREE.Quaternion();
 return {load,equip,ready:()=>templates.size===ids.length,seat:i=>ids[i%ids.length]}
}
