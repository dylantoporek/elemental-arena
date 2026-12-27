// One local profile. Every entry is a spell key from the supplied unlock list.
function createSpellBars(spells,elements,damage,guardFactor){
 const library=new Map(spells.map(s=>[s.key,s]));
 const directions=['↑','→','↓','←'],names=['Up','Right','Down','Left'];
 const shapes=['□','△','○','✕','L1'],inks=['#ff9bcc','#78e1b1','#ff9587','#8ecaff','#fff1d2'];
 const colors={fire:'#ff9060',water:'#74c7ff',air:'#b4efdf',lightning:'#ffdb65',earth:'#daab80'};
 const defaults=[
  ['fire','water','air','lightning','earth'],
  ['fire+fire','water+water','air+air','lightning+lightning','earth+earth'],
  ['air+fire','fire+water','air+water+water','earth+lightning','earth+water'],
  ['fire','water','air','lightning','earth'].map(e=>[e,e,e].join('+'))
 ];
 const storageKey='ea-spell-bars-v1';
 let saved;
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 // The demo always starts with bars, even for an older queue-mode save.
 // Keep the legacy input path and the saved slot assignments intact.
 let enabled=true,active=0;
 const equipped=defaults.map((bar,i)=>bar.map((key,j)=>{
  const stored=saved?.bars?.[i]?.[j];
  if(stored===null)return null;
  return library.has(stored)?stored:library.has(key)?key:null
 }));
 const $=id=>document.getElementById(id);
 const panel=$('loadout'),tabs=$('barTabs'),slots=$('barSlots'),list=$('loadSpells');
 const search=$('loadSearch'),element=$('loadElement'),tier=$('loadTier');
 const detail=$('loadDetail'),tip=$('loadTip');
 let draft,bar,slot,saveMode,repeat=0;
 const paths={
  fire:'M12 2c2 6-5 7-3 12 2-1 4-3 4-5 5 3 7 7 5 10a8 8 0 0 1-13-2C3 11 9 9 12 2Z',
  water:'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13ZM8 15q0 3 3 3',
  lightning:'M14 2 4 14h7l-1 8 10-13h-7Z',
  earth:'M2 19 11 4l5 9 2-3 5 9ZM7 11l4 2 3-3',
  air:'M3 9h10a3 3 0 1 0-3-3M2 13h17a2.5 2.5 0 1 0-2-4M5 17h8a2.5 2.5 0 1 1-2 3'
 };
 const glyph=e=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="${colors[e]}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[e]}"/></svg>`;
 const tone=s=>colors[s.els[0]];
 const cost=s=>`<small>${s.cost} MP</small>`;
 const format=n=>+n.toFixed(3);
 const stats=s=>`${format(damage(s))} / ${format(damage(s)*guardFactor)}`;
 const title=s=>`${s.n} · ${s.cost} MP · ${stats(s)} damage, unguarded / guarded`;
 element.innerHTML=$('bookElement').innerHTML;
 tier.innerHTML=$('bookTier').innerHTML;
 function persist(){
  try{
   localStorage.setItem(storageKey,JSON.stringify({enabled,bars:equipped}));
   $('storageNote').hidden=true
  }catch{$('storageNote').hidden=false}
 }
 function preview(s){
  if(!s){detail.innerHTML='<b>Empty slot</b><p>Choose a spell above to equip it.</p>';return}
  detail.style.setProperty('--tone',tone(s));
  detail.innerHTML=`<div><strong>${s.n}</strong><span>${s.els.map(e=>elements[e].n).join(' + ')}</span></div>
   <p>${s.d}</p><div class="load-damage">Unguarded / guarded <b>${stats(s)}</b> &nbsp; · &nbsp; ${s.cost} MP</div>`
 }
 function markEquipped(){
  for(const b of list.children)if(b.dataset.spell){
   b.setAttribute('aria-pressed',String(b.dataset.spell===draft[bar][slot]))
  }
 }
 function paintBar(){
  for(const [i,b] of Array.from(tabs.children).entries())b.setAttribute('aria-pressed',String(i===bar));
  slots.innerHTML=draft[bar].map((key,i)=>{
   const s=library.get(key);
   return `<button data-slot="${i}" aria-pressed="${slot===i}" style="--tone:${s?tone(s):'#788687'}">
    <span class="load-shape" style="color:${inks[i]}">${shapes[i]}</span>
    <span class="load-bind">Slot ${i+1}</span>
    <span class="load-name">${s?s.n:'Empty'}</span>
    ${s?cost(s)+glyph(s.els[0]):''}</button>`
  }).join('');
  $('loadCount').textContent=draft.flat().filter(Boolean).length+' / 20 equipped';
  $('clearSlot').disabled=!draft[bar][slot];
  markEquipped();preview(library.get(draft[bar][slot]))
 }
 function chooseSlot(i,focus=true){
  slot=i;paintBar();
  if(focus)slots.children[i].focus({preventScroll:true})
 }
 function assign(key){
  draft[bar][slot]=key;
  chooseSlot(slot)
 }
 function chooseBar(i,focus){
  bar=(i+4)%4;chooseSlot(slot,focus)
 }
 function filter(){
  const query=search.value.trim().toLowerCase();
  const results=spells.filter(s=>s.n.toLowerCase().includes(query)&&
   (!element.value||s.els.includes(element.value))&&
   (tier.value==='dragon'?s.dragon:!tier.value||s.els.length===+tier.value));
  list.innerHTML=results.map(s=>`<button data-spell="${s.key}" style="--tone:${tone(s)}" aria-label="${title(s)}">
   ${glyph(s.els[0])}<span>${s.n}</span>${cost(s)}
   <small class="load-values">${stats(s)}</small></button>`).join('')||
   '<p>No spells match these filters.</p>';
  list.scrollTop=0;
  markEquipped();
  preview(library.get(draft[bar][slot]))
 }
 function focusSlot(){slots.children[slot].focus()}
 function move(dx,dy){
  const el=document.activeElement,idx=Array.prototype.indexOf.call(list.children,el);
  if(idx<0){
   if(dx>0)(list.querySelector('[aria-pressed=true]')||list.querySelector('button'))?.focus();
   else if(dy)chooseSlot((slot+dy+5)%5);
   else focusSlot();
   return
  }
  const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length;
  if(dx<0&&idx%cols===0){focusSlot();return}
  if(dx>0&&idx%cols===cols-1)return;
  const next=list.children[idx+dy*cols+dx];
  if(next){next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})}
 }
 function save(){
  for(let i=0;i<4;i++)equipped[i]=draft[i];
  active=bar;
  if(enabled)persist();
  saveMode();panel.close()
 }
 function hints(pad){
  tip.textContent=pad?'L1 / R1  Bar    ·    ✕  Select    ·    □  Clear    ·    ○  Back    ·    Options  Save':
   'Arrows to navigate   ·   Enter to select   ·   Esc to cancel'
 }
 function open(pad,onSave){
  draft=equipped.map(row=>row.slice());saveMode=onSave;
  bar=active;slot=0;repeat=0;
  search.value=element.value=tier.value='';
  filter();paintBar();hints(pad);
  panel.showModal();panel.scrollTop=0;focusSlot()
 }
 function navigate(edge,x,y,dt){
  repeat-=dt;
  const dx=Number(!!edge(15))-Number(!!edge(14)),dy=Number(!!edge(13))-Number(!!edge(12));
  if(edge(1))panel.close();
  else if(edge(9))save();
  else if(edge(4)||edge(5))chooseBar(bar+(edge(4)?-1:1),true);
  else if(edge(2))assign(null);
  else if(edge(0)){
   const el=document.activeElement;
   if(el.dataset.slot)move(1,0);
   else if(el.tagName==='BUTTON')el.click();
   else focusSlot()
  }else if(dx||dy)move(dx,dy);
  else if(Math.max(Math.abs(x),Math.abs(y))<.5){repeat=0;return}
  else if(repeat<=0){
   if(Math.abs(x)>Math.abs(y))move(Math.sign(x),0);else move(0,Math.sign(y));
   repeat=.21
  }else return;
  hints(true)
 }
 tabs.innerHTML=directions.map((dir,i)=>`<button data-bar="${i}" aria-label="Bar ${i+1}, D-pad ${names[i]}"><b>${dir}</b> ${names[i]}</button>`).join('');
 tabs.onclick=e=>{const b=e.target.closest('button');if(b)chooseBar(+b.dataset.bar,false)};
 slots.onclick=e=>{const b=e.target.closest('button');if(b)chooseSlot(+b.dataset.slot)};
 list.onclick=e=>{const b=e.target.closest('button');if(b)assign(b.dataset.spell)};
 function previewButton(e){
  const b=e.target.closest('button');if(b)preview(library.get(b.dataset.spell))
 };
 list.addEventListener('mouseover',previewButton);
 list.addEventListener('focusin',previewButton);
 list.onmouseleave=()=>preview(library.get(draft[bar][slot]));
 search.oninput=element.onchange=tier.onchange=filter;
 $('clearSlot').onclick=()=>assign(null);
 $('loadSave').onclick=save;
 $('loadCancel').onclick=()=>panel.close();
 panel.onkeydown=e=>{
  e.stopPropagation();hints(false);
  if(e.target.matches('input,select'))return;
  if(e.code==='Delete'){e.preventDefault();assign(null)}
  if(!e.target.closest('#barSlots,#loadSpells')||!e.code.startsWith('Arrow'))return;
  e.preventDefault();
  move((e.code==='ArrowRight')-(e.code==='ArrowLeft'),(e.code==='ArrowDown')-(e.code==='ArrowUp'))
 };
 // Clockwise from up, in the same order as the bar selectors.
 function drawPad(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  for(let i=0;i<4;i++){
   ctx.fillStyle=i===active?'#ffda86':'#52666c';
   ctx.beginPath();ctx.moveTo(-5,-16);ctx.lineTo(5,-16);
   ctx.lineTo(5,-7);ctx.lineTo(0,-2);ctx.lineTo(-5,-7);ctx.fill();
   if(i===active){
    ctx.fillStyle='#302716';
    ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(3,-10);ctx.lineTo(-3,-10);ctx.fill()
   }
   ctx.rotate(Math.PI/2)
  }
  ctx.restore()
 }
 // Draw the four face buttons at equal visual weight across system fonts.
 function drawButton(ctx,i,x,y){
  ctx.strokeStyle=inks[i];ctx.lineWidth=2;ctx.lineJoin='round';
  ctx.beginPath();
  if(i===0)ctx.rect(x-5,y-5,10,10);
  if(i===1){ctx.moveTo(x,y-6);ctx.lineTo(x+6,y+5);ctx.lineTo(x-6,y+5);ctx.closePath()}
  if(i===2)ctx.arc(x,y,5.5,0,Math.PI*2);
  if(i===3){ctx.moveTo(x-5,y-5);ctx.lineTo(x+5,y+5);ctx.moveTo(x+5,y-5);ctx.lineTo(x-5,y+5)}
  ctx.stroke()
 }
 function draw(ctx,f,pad,held,free,wallCost){
  const width=196,row=24,header=40,armed=pad&&held;
  const text=(t,x,y,size,color,max,align='left')=>{
   ctx.textAlign=align;ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui,sans-serif';
   ctx.fillText(t,x,y,max)
  };
  ctx.save();ctx.translate(24,362);ctx.textBaseline='middle';
  ctx.fillStyle=armed?'#112a30f5':'#071419dc';
  ctx.fillRect(0,0,width,header+5*row);
  ctx.fillStyle=armed?'#25514d':'#13272ddd';ctx.fillRect(0,0,width,header);
  drawPad(ctx,20,20);
  text(names[active].toUpperCase(),43,14,13,'#ffda86',90);
  text(pad?(armed?'R2 HELD':'HOLD R2'):'ARROWS',43,29,10,armed?'#79f0cc':'#ccdadb',78);
  text(f.guard?'WALL MP':'MP',width-10,25,11,'#ccdadb',58,'right');
  for(let i=0;i<5;i++){
   const s=library.get(equipped[active][i]),y=header+i*row,cy=y+row/2;
   const cost=f.guard?wallCost:s?.cost,ready=s&&(free||f.mana>=cost);
   const casting=s&&f.cast>0&&f.spell===s;
   if(casting){ctx.fillStyle='#35514d';ctx.fillRect(0,y,width,row)}
   ctx.fillStyle='#ffffff16';ctx.fillRect(0,y,width,1);
   ctx.fillStyle=casting?'#fff2cb':s?tone(s):'#435151';ctx.fillRect(0,y+1,3,row-1);
   if(pad&&i<4)drawButton(ctx,i,20,cy);
   else text(pad?shapes[i]:String(i+1),20,cy,13,pad?inks[i]:'#ffda92',23,'center');
   text(s?(f.guard?elements[s.els[0]].n+' wall':s.n):'Empty',37,cy,13,ready?'#fff5da':'#a7b1b5',width-76);
   if(s)text(String(cost),width-10,cy,12,ready?'#bddce9':'#ff9381',26,'right')
  }
  ctx.restore()
 }
 return {
  dpad:[12,15,13,14],arrows:['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'],buttons:[2,3,1,0,4],
  get enabled(){return enabled},get editing(){return panel.open},
  slot:i=>library.get(equipped[active][i]),select:i=>{active=i},
  enable(on){enabled=on;persist()},
  close(){if(panel.open)panel.close()},
  open,navigate,draw
 }
}
