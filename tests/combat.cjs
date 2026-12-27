// Run with Node and Playwright. Read the same HTML, scripts and GLB the game ships.
// Inject the assertions into a test-only copy so gameplay needs no debug globals.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');

function exercise() {
  let passed = 0;
  function check(condition, name) {
    if (!condition) throw new Error(name);
    passed++;
  }
  function tick(steps, dt = 1/120) {
    for (let i = 0; i < steps; i++) {
      update(dt);
      fx(dt);
    }
  }
  function fresh(distance = 32, partner = 0) {
    style = 'practice';
    drill = partner;
    start();
    P.y = distance/2;
    A.y = -P.y;
  }
  style='mixed';start();
  check([P,A].every(f=>f.maxHp===150 && f.hp===150 && f.hpLag===150 && f.sta===100 && f.mana===40),
    'both duelists start with full health and stamina and 40 magic');
  fresh(42);
  P.hp=0;A.hp=60;tick(1);
  check([P,A].every(f=>f.hp===150 && f.hpLag===150), 'practice restores full health after an exchange');
  fresh(42);tick(1);
  check([P,A].every(f=>stanceOn(f)&&!f.guard&&!f.pWin&&rigPick(f,0)[0]==='Punch_Enter'),
    'both fighters square up without a free block or parry');
  A.ctl.mx = 1;
  for (let n=0; n<18; n++) upd(A,P,1/60,true);
  check(A.vx > MOVE && stanceOn(A) && !A.guard, 'duel opponent circles at full stride');
  for (const [i, move] of STR.entries()) {
    fresh(31);
    startStrike(P, i);
    tick(Math.ceil((move.hitAt + .05) * 120));
    check(A.hp === A.maxHp - move.dmg, move.n + ' should connect once');
  }
  fresh(35);
  P.ctl.punch = true;
  tick(15);
  P.ctl.punch = true;
  tick(16);
  check(P.atk === SID['Wide cross'] && P.notice?.label === 'In rhythm', 'timed follow-up');
  tick(23);
  P.ctl.punch = true;
  tick(50);
  check(P.st.combos === 1 && A.hp === A.maxHp - 23, 'three-strike chain');

  fresh(32, 1);
  P.ctl.punch = true;
  tick(18);
  check(A.st.blocks === 1 && A.sta < 100 && A.hp === A.maxHp, 'block');
  fresh(32, 1);
  P.ctl.alt = keys.KeyU = true;
  tick(94);
  check(A.stun > 0 && !A.guard && A.notice?.label === 'Guard broken', 'charged alternate');

  fresh();
  nextStrike(A, 'l');
  tick(18);
  keys.KeyK = true;
  tick(1);
  check(A.stun > 0 && P.hp === P.maxHp && P.notice?.label === 'Parry', 'guard on contact frame');
  fresh();
  nextStrike(A, 'l');
  tick(10);
  P.ctl.dash = true;
  tick(11);
  check(P.hp === P.maxHp && P.st.dodges === 1, 'timed neutral dodge');

  fresh();
  P.ctl.punch = true;
  tick(3);
  keys.KeyK = true;
  tick(14);
  check(P.guard && A.hp === A.maxHp && P.notice?.label === 'Feint', 'feint');
  check(STR.map(q=>q.sta).join()==='4,5,7,9'&&STA_DODGE===11,'shared stamina costs');
  fresh(32,1);
  tap('KeyJ');
  for(let i=0;i<200&&A.st.blocks<3;i++){
    tick(1);
    if(P.contact&&P.atk>=0&&!P.buffer&&P.cmbStep<3)tap('KeyJ')
  }
  check(P.sta===84&&Math.abs(A.sta-62.05)<.001,'full string costs 16 on block and 37.95 to absorb');
  fresh(140);
  P.ctl.punch = true;
  tick(26);
  check(A.hp === A.maxHp && P.whiff, 'opener out of range');
  for (const hz of [30, 60, 90, 144]) {
    fresh(48);
    P.ctl.punch = true;
    tick(Math.ceil(hz*.18), 1/hz);
    check(A.hp === A.maxHp-5 && Math.abs(P.y-2) < .01, 'medium opener closes to 26 units at ' + hz + ' Hz');
  }

  function tap(code) {
    padKey(code, true);
    padKey(code, false);
  }
  if(exchanges()){
    // Include the real impact pause. The first press and dodge stay quick,
    // while the time between confirmed hits increases down the chain.
    for(const hz of [30,60,120]){
      fresh(32);
      tap('KeyJ');
      const contacts=[],pauses=[];
      for(let i=1;i<hz*1.4;i++){
        advancePlay(1/hz);
        if(!P.contact||P.atk<0||P.cmbStep<=contacts.length)continue;
        contacts.push(i/hz);
        pauses.push(hitstop);
        if(contacts.length===3)break;
        tap('KeyJ');
      }
      const [a,b,c]=contacts;
      const label=hz+' Hz '+contacts.map(t=>Math.round(1000*t)).join('/');
      check(contacts.length===3&&P.st.dmg===23,'real-time manual string '+label);
      check(a>=.11&&a<=.111+1/hz,'no extra startup on a first press '+label);
      check(b-a>=.30&&b-a<=.4&&c-b>=.37&&c-b<=.48,'measured beat spacing '+label);
      check(c>=.83&&c<=.96,'full-speed third contact '+label);
      check(pauses[0]>0&&pauses[2]>pauses[1]&&Math.abs(pauses[2]-.095)<.024,'short, weighted finish '+label);
      fresh(32);
      tap('KeyU');
      let i=0;
      while(!P.contact&&i<hz){advancePlay(1/hz);i++}
      check(P.st.dmg===8&&i/hz>=.22&&i/hz<.27,'tap heavy remains responsive at '+hz+' Hz');
    }
    fresh(32);
    nextStrike(A,'l');
    tick(12);
    keys.KeyK=true;tick(1);
    check(Math.abs(P.pWin-.19)<.001,'shared 190 ms parry input');
    tick(6);
    check(P.response?.kind==='parry'&&P.response.left>.2&&Math.abs(hitstop-.110)<.001,'parry holds through contact');
    tap('KeyJ');tick(1);keys.KeyK=false;
    check(P.returning&&P.atk===CHAIN[0],'parry can be interrupted immediately with a counter');
  }

  // An early tap using the previous cadence still queues the finisher.
  // It gets normal recovery, with no link bonus for pressing before impact.
  fresh(35);
  tap('KeyJ');tick(15);tap('KeyJ');tick(34);
  check(P.cmbStep===2&&!P.hit,'third press precedes the new second contact');
  tap('KeyJ');tick(1);
  check(P.buffer==='l'&&!P.link,'early finisher survives the longer recovery');
  tick(65);
  check(P.st.combos===1&&P.st.dmg===23,'previous input cadence completes one string');
  fresh();
  // Force specific bot decisions. A normal cover used to perfect-parry
  // every fast opener just because it started inside the parry window.
  if(exchanges()){
    const savedRandom=Math.random,level=diff;
    try{
      diff='hard';
      for(const game of ['melee','mixed']){
        for(const read of [false,true]){
          fresh(32);style=game;ai.t=ai.modeT=2;ai.strafe=1;
          Math.random=()=>read?(game==='mixed'?.1:.26):.42;
          tap(read&&game==='mixed'?'KeyU':'KeyJ');
          tick(read&&game==='mixed'?31:16);
          check(A.st.blocks===1&&!P.st.dmg&&!!P.stun===read,
           game+' AI '+(read?'timed parry':'plain guard')+' stun '+P.stun);
        }
      }
    }finally{Math.random=savedRandom;diff=level;fresh()}
  }
  // Reproduce a forward button press during a sidestep. The opponent
  // crosses the old world-space aim cone before the queued strike fires.
  if(exchanges()){
    for(const key of ['KeyJ','KeyU']){
      fresh(38);
      keys.KeyD=true;keys.KeyW=key==='KeyU';tap('ShiftLeft');tick(2);keys.KeyD=keys.KeyW=false;
      padMove=[.24,1];tap(key);padMove=null;
      tick(65);
      check(P.aimT===A&&P.st.dmg===(key==='KeyJ'?5:8),'forward during step keeps target '+key);
      startHorde();spawnWave();hz.next=0;
      const [front,near]=foes;
      Object.assign(front,{x:0,y:P.y-61,stun:1});
      Object.assign(near,{x:18,y:P.y-29,stun:1});
      lockOn=true;tgt=front;
      padMove=[.33,.95];tap(key);padMove=null;tick(1);
      check(P.aimT===front&&tgt===front,'slight drift keeps crowd lock '+key);
    }
    for(const hz of [30,60,120]){
      fresh(133);
      tap('KeyJ');
      tick(1,1/hz);
      check(P.entryTime>0&&P.stepTaken<15&&!P.dashT&&!P.evd&&!spellSafe(P),'vulnerable entry '+hz);
      for(let i=0;i<hz*.25&&!P.hit;i++)tick(1,1/hz);
      check(P.contact&&P.st.dmg===5&&Math.abs(P.y-A.y)<=31.01&&P.stepTaken<=105.01,'kick arrives in body range '+hz);
      // Drive both directly so the Still drill cannot zero the partner's stick.
      for(const step of [true,false]){
        fresh(133);
        nextStrike(P,'l');
        for(let i=0;i<hz*.28&&!P.hit;i++){
          if(step&&i===Math.ceil(.09*hz)){A.ctl.mx=1;A.ctl.dash=true}
          if(!step)A.ctl.my=-1;
          upd(P,A,1/hz,true);upd(A,P,1/hz,true);A.ctl.dash=false;resolveDuel(1/hz)
        }
        check(P.whiff&&!P.st.dmg&&(step?A.x>10:A.y<-82),
          (step?'late sidestep':'retreat')+' escapes entry '+hz);
      }
    }
    fresh(96);
    tap('KeyJ');tick(4);
    const peer=mk('Peer','#ccc',0,48);
    peer.seen={a:0,c:0,w:0,j:0,d:0};puppetPre(peer,rec(P));
    check(peer.entryTime===P.entryTime&&peer.chainForm==='long','peer replays the opening step');
  }
  for(const hz of [30,60,120]){
    for(const hold of [true,false]){
      fresh(32,1);tap('KeyJ');
      let strikes=0,interrupted=false;
      for(let i=0;i<hz*2;i++){
        tick(1,1/hz);
        if(A.atk>=0||A.st.dmg)interrupted=true;
        if(!P.contact||P.atk<0||P.cmbStep<=strikes)continue;
        strikes++;
        if(strikes===3)break;
        check(underPressure(A),'no immediate counter on contact '+hz);
        if(!hold){drill=0;A.ctl.punch=true}
        tap('KeyJ')
      }
      check(!interrupted&&strikes===3&&!underPressure(A),'three hits through guard pressure '+hz+' '+hold);
      check(hold?A.st.blocks===3&&!P.st.dmg:A.st.blocks===1&&P.st.dmg===18,
        'guard absorbs each defended hit '+hz+' '+hold);
    }
  }
  // Defender releases and mashes the instant a light touches the guard.
  for(const action of ['mash','parry','dodge','stop']){
    fresh(32);keys.KeyK=true;tick(25);
    nextStrike(A,'l');
    for(let i=0;i<35&&!A.hit;i++)tick(1);
    check(A.blocked&&underPressure(P),'first light blocked '+action);
    keys.KeyK=false;
    if(action!=='stop')A.ctl.punch=true;
    let answered=false;
    for(let i=0;i<125;i++){
      if(action==='mash'||action==='stop')tap('KeyJ');
      if(!answered&&A.cmbStep===2&&A.atkT>.11){
        if(action==='parry')tap('KeyK');
        if(action==='dodge')tap('ShiftLeft');
        answered=true
      }
      tick(1);
      if(P.st.dmg||A.st.dmg||P.st.blocks>1||A.whiff)break
    }
    if(action==='mash')check(!P.st.dmg&&A.st.dmg===8,'block cannot steal the second strike');
    if(action==='parry')check(P.st.blocks===2&&A.parried>0,'fresh parry reverses a blocked chain');
    if(action==='dodge')check(P.st.dodges===1&&A.whiff,'dodge can still escape a blocked string');
    if(action==='stop')check(P.st.dmg===5,'pressure expires when attacker stops')
  }
  function parriedPlayer(){
    fresh(32,1);tap('KeyJ');tick(9);A.pWin=.1;tick(5);drill=0;
    check(P.parried>.58&&P.stun>.58&&(!exchanges()||A.counterT>.51),'parry grants an extended opening');
  }
  for(const input of ['tap','hold','mash']){
    parriedPlayer();
    if(input==='hold')keys.KeyK=true;
    tick(30);nextStrike(A,'l');tick(11);
    if(input==='tap')tap('KeyK');
    if(input==='mash'){tap('KeyJ');tap('ShiftLeft')}
    tick(10);keys.KeyK=false;
    if(input==='tap'){
      check(P.st.blocks===1&&!P.stun&&!A.st.dmg&&A.parried>.56,'timed R1 can parry the return');
      tap('KeyJ');tick(1);
      check(P.atk===CHAIN[0],'defender can immediately answer a successful reversal')
    }else check(A.st.dmg===5&&!P.guard&&!P.dashT&&P.nAtk===1,'parry recovery rejects '+input);
  }
  parriedPlayer();tick(16);tap('KeyK');castSpell(A,P,S.earth);tick(12);
  check(P.blinks===1&&!P.stun&&!A.st.dmg,'R1 can vanish through a spell during parry recoil');
  fresh(32);P.stun=.35;tap('KeyK');tick(1);
  check(!P.pWin&&!spellParry(P),'ordinary stun does not permit a reversal');
  fresh();

  // Maximum range comes from footwork. The opener still needs to reach the opponent.
  fresh(64);
  tap('KeyJ');
  tick(15);
  check(P.st.dmg === 5 && Math.abs(P.y+6) < .01, 'medium opener steps in from 64 units');
  fresh(exchanges()?137:86);
  tap('KeyJ');
  tick(26);
  check(!P.st.dmg && P.whiff, 'one unit beyond opener range');
  {
    const tapReach = 89;
    const name = STR[HEAVY_ID].n;
    function alternate(distance, hold) {
      fresh(distance);
      padKey('KeyU', true);
      for (let i=0; i<120 && !P.hit; i++) {
        if (P.chg >= hold) padKey('KeyU', false);
        tick(1);
      }
      padKey('KeyU', false);
      return distance/2-P.y;
    }
    alternate(tapReach, 0);
    check(P.st.dmg===8,name+' 89-unit tap');
    alternate(tapReach+1, 0);
    check(P.whiff,name+' outside tap reach');
    alternate(223,.45);
    check(P.st.dmg>8,name+' 223-unit full charge');
    alternate(224,.45);
    check(P.whiff,name+' outside full reach');
    alternate(tapReach+12, 0);
    check(!P.st.dmg, name + ' tap has limited range');
    alternate(tapReach+12, .21);
    check(P.st.dmg === STR[HEAVY_ID].dmg && !P.chgd, name + ' partial extends before guard break');
    const partial = alternate(236, .23);
    const travel = alternate(236, .45);
    check(!P.st.dmg && travel > partial && Math.abs(travel-188)<.01, name + ' full drive capped at 6.27 m');
    alternate(214, .45);
    check(P.st.dmg > STR[HEAVY_ID].dmg && fullHeavy(P) && Math.abs(P.y-A.y-26)<.01,
      name + ' closes seven metres before contact');
    tap('KeyJ');
    let linked = 0;
    for (let i=0; i<270 && !P.st.combos; i++) {
      A.ctl.punch = true;
      if (P.atkN>1 && P.contact && P.atkN!==linked && P.cmbStep<3) {
        tap('KeyJ');
        linked = P.atkN;
      }
      tick(1);
    }
    check(P.st.combos === 1 && !A.st.dmg && P.atkN === 4, name + ' into a clean three-hit chain');
    check(alternate(24, .45) <= 1.01 && P.st.dmg > 0, name + ' remains point blank');
  }
  for (const hz of [30,60,120]) {
    fresh(150);
    padKey('KeyU',true);
    let stopped = false;
    for (let i=0; i<hz && !P.hit; i++) {
      tick(1,1/hz);
      syncFighters(i/hz,1/hz);
      if (!P.hit && P.y-A.y < 26.01) stopped = true;
    }
    check(P.st.dmg > 8 && stopped, 'rush arrives before heavy contact at ' + hz + ' Hz');
    check(RM || models.P.strikeFX.strip.visible, 'rush trail follows striking limb at ' + hz + ' Hz');
    padKey('KeyU',false);
  }
  fresh(150);
  padKey('KeyU',true);
  tick(72);
  A.ctl.mx = 1;
  A.ctl.dash = true;
  tick(25);
  check(!P.st.dmg && P.whiff, 'late evade avoids a committed full rush');
  fresh(94);
  padKey('KeyU', true);
  tick(26);
  const planted = P.y;
  tick(30);
  check(P.chgd && P.y === planted && !P.hit, 'no drift while charging');
  drawHUD();
  A.ctl.dash = true;
  tick(39);
  check(!P.st.dmg && P.whiff, 'a backstep can beat a fully charged attack');
  fresh(84, 1);
  padKey('KeyU', true);
  tick(94);
  check(A.stun > 0 && !A.guard && !P.st.dmg, 'extended guard break respects blocking');

  if(exchanges()) check(A.response?.kind==='open','charged knee clears the guard');

  // Let the Elemental rival move normally while suppressing random
  // guard, evade and spell decisions for this one opening.
  {
    style = 'mixed';
    start();
    introT = 0;
    P.y = 16; A.y = -16;
    ai.seen = 1;
    ai.modeT = ai.t = 2;
    ai.strafe = 1;
    tap('KeyJ');
    tick(26);
    check(P.st.dmg > 0, 'opening step catches a circling opponent');
  }

  // Test both orders inside one simulation tick, plus an exact trade.
  for (const offset of [-.002, 0, .002]) {
    fresh(28);
    nextStrike(P,'l');
    nextStrike(A,'l');
    P.atkT = STR[P.atk].hitAt - .004;
    A.atkT = STR[A.atk].hitAt - (.004+offset)*.72;
    tick(1);
    check(P.st.dmg === (offset>=0 ? 5 : 0) && A.st.dmg === (offset<=0 ? 5 : 0),
      'first contact wins regardless of update order, offset ' + offset);
  }
  { const chain = CHAIN;
    for (const delay of [.045, .14]) {
      fresh(54);
      tap('KeyJ');
      let queued = 0;
      for (let i=0; i<240 && !P.st.combos && !A.st.dmg; i++) {
        if (A.stun <= 0 && A.atk < 0 && P.st.dmg > 0) A.ctl.punch = true;
        if (P.atk >= 0 && P.contact && P.atkN !== queued && P.cmbStep < 3 &&
            P.atkT >= STR[P.atk].hitAt + delay) {
          tap('KeyJ');
          queued = P.atkN;
        }
        tick(1);
      }
      check(!A.st.dmg && P.st.dmg === chain.reduce((sum,id)=>sum+STR[id].dmg,0),
        'a mashing rival cannot steal a clean chain at ' + delay);
      check(!underPressure(A) && A.punchCd <= A.stun, 'third hit does not extend priority');
    }
  }
  // Try to steal the turn every tick, including slower links entered
  // shortly after recovery. Test both simulation orders and both speeds.
  { const chain = CHAIN;
    for (const rival of [false,true]) {
      for (const hz of [60,120]) {
        fresh(32);
        const [attacker, defender] = rival ? [A,P] : [P,A];
        attacker.ctl.punch = true;
        let wait = 0, stoleTurn = false;
        for (let i=0; i<3*hz && !attacker.st.combos; i++) {
          if (attacker.st.dmg) {
            defender.ctl.punch = true;
            if (attacker.atk < 0 && ++wait >= hz*.09) {
              attacker.ctl.punch = true;
              wait = 0;
            }
          }
          tick(1,1/hz);
          if (defender.atk >= 0) stoleTurn = true;
        }
        const name = [rival?'rival':'player',hz].join(' ');
        check(!stoleTurn && !defender.st.dmg && attacker.st.combos === 1 &&
          attacker.st.dmg === chain.reduce((sum,id)=>sum+STR[id].dmg,0), 'protected follow-ups ' + name);
        check(!underPressure(defender) && defender.stun >= .3, 'finisher ends pressure ' + name);
      }
    }
    for (const edge of [false,true]) {
      fresh(32);
      if (edge) {
        A.y = FR - AR;
        P.y = A.y + 32;
      }
      tap('KeyJ');
      for (let i=0; i<240 && !P.st.combos; i++) {
        if (P.contact && !P.buffer && P.cmbStep < 3) tap('KeyJ');
        tick(1);
      }
      check(P.st.combos === 1 && !!A.recoil, 'clean finisher starts push');
      tick(48);
      const gap = Math.hypot(P.x-A.x,P.y-A.y);
      check(gap > 80 && gap < 96 && Math.abs(A.y) <= AR-FR+.01 && Math.abs(P.y) <= AR-FR+.01,
        'finisher preserves its full push in court and against wall');
      const damage = P.st.dmg;
      if (edge) {
        keys.KeyW = true;
        tick(24); // 0.20 s brings the jab into range
        keys.KeyW = false;
      }
      tap('KeyJ');
      tick(39);
      check(P.st.dmg>damage,'a fresh light closes the finisher gap '+edge);
    }
  }

  // A queued opener closes the gap at the rim without erasing the push.
  { const chain = CHAIN;
    fresh(32);
    A.y = FR - AR;
    P.y = A.y + 32;
    for (let i=0; i<240 && !(P.atkN === 4 && P.hit); i++) {
      P.ctl.punch = true;
      tick(1);
    }
    check(P.contact && P.atkN === 4 && P.st.dmg === STR[CHAIN[0]].dmg+chain.reduce((sum,id)=>sum+STR[id].dmg,0),
      'buffered fourth strike closes even at rim');
  }

  fresh(32);
  tap('KeyJ');
  tick(15);
  tap('KeyJ');
  tick(36);
  drill = 1;
  tap('KeyJ');
  tick(50);
  check(A.st.blocks === 1 && !P.st.combos && !A.recoil && Math.abs(P.y-A.y)<55,
    'guarding the last hit prevents finisher knockback');

  // An immediate fourth light still leaves time for a deliberate defense.
  for(const answer of ['block','parry','slip','side']){
    fresh();A.ctl.punch=true;
    let responded=false,third=0;
    for(let i=0;i<350;i++){
      if(A.contact&&A.atk>=0&&A.atkN<=3&&!A.buffer)A.ctl.punch=true;
      if(A.st.combos){
        if(!third)third=clock;
        if(answer==='block')keys.KeyK=true;
        if(!responded&&A.atkN===4&&P.stun<=0&&Math.abs(A.y-P.y)<39){
          if(answer==='parry')tap('KeyK');
          if(answer==='side')keys.KeyD=true;
          if(answer==='side'||answer==='slip')tap('ShiftLeft');
          responded=true
        }
      }
      tick(1);
      if(A.atkN===4&&(A.hit||A.stun>0))break
    }
    check(responded&&clock-third>.43&&A.st.dmg===23,'defense after finisher '+answer);
    if(answer==='block')check(P.st.blocks===1&&A.blocked,'block returning opener');
    if(answer==='parry')check(A.parried>0,'parry returning opener');
    if(answer==='slip')check(A.slippedStrike&&A.punchCd>.44,'slip returning opener');
    if(answer==='side')check(!A.slippedStrike&&A.whiff,'travel out of returning opener')
  }

  // Even the fastest jab link must leave a usable defensive window.
  const defaultRate = ATKS;
  for (const response of ['block','parry','dodge']) {
    fresh(32);
    ATKS = 1/duelRate(A); // offset the practice partner's slower pace
    A.ctl.punch = true;
    tick(15);
    A.ctl.punch = true;
    if (response === 'block') keys.KeyK = true;
    for (let i=0; i<36; i++) {
      if (A.cmbStep === 2 && !A.hit && STR[A.atk].hitAt-A.atkT < .08) {
        if (response === 'parry') keys.KeyK = true;
        if (response === 'dodge' && !P.dashT) tap('ShiftLeft');
      }
      tick(1);
    }
    check(A.st.dmg === 5 && underPressure(P)===(response==='block') && !P.recoil,
      response + ' only a plain block keeps the string active');
    if (response === 'parry') check(A.stun > 0 && P.st.blocks === 1, 'timed link can be parried');
    if (response === 'block') check(P.st.blocks === 1 && !A.stun, 'held guard blocks the link');
    if (response === 'dodge') check(P.st.dodges === 1, 'dodge evades the link');
    ATKS = defaultRate;
  }
  fresh();
  tap('KeyJ');
  tick(17);
  drill = 1;
  tick(10);
  tap('KeyJ');
  tick(34);
  check(A.st.blocks === 1 && P.st.dmg === 5, 'guard works between slower punches');
  fresh();
  nextStrike(A, 'l');
  tick(61);
  check(P.stun <= 0 && P.pressureT > 0, 'same advantage for a rival who hits first');
  keys.KeyK = true;
  tick(1);
  check(P.guard && P.pWin > 0, 'parry available during counterattack delay');
  fresh();
  tap('KeyJ');
  tick(58);
  check(A.stun <= 0 && A.pressureT > 0, 'defense returns before offense');
  A.ctl.dash = true;
  tick(1);
  check(A.dashT > 0, 'dodge available while a counterpunch must wait');
  fresh();
  tap('KeyJ');
  tick(58);
  A.ctl.punch = true;
  tick(26);
  check(A.st.dmg === 5, 'opponent can retaliate when attacker stops');

  for (const hz of [30, 60, 90, 144]) {
    fresh();
    castSpell(A, P, S.earth);
    keys.KeyS=true;tap('ShiftLeft');
    tick(1,1/hz);keys.KeyS=false;
    tick(Math.ceil(.4 * hz)-1, 1/hz);
    check(P.y-16 > 60 && P.y-16 < 72, 'backstep distance at ' + hz + ' Hz');
    check(A.st.dmg === 0 && P.st.dodges === 1, 'earth passes once at ' + hz + ' Hz');
  }
  for (const spell of ['fire','water','lightning','air','earth','fire+fire','water+water','lightning+lightning']) {
    fresh();
    castSpell(A, P, S[spell]);
    tick(56);
    // Practice refills HP, so compare damage dealt by the caster.
    check(A.st.dmg > 0, spell + ' connects without a step');
    fresh();
    castSpell(A, P, S[spell]);
    tap('ShiftLeft');
    tick(56);
    check(P.st.dodges === 1 && A.st.dmg === 0 && !P.stun, spell + ' evaded up close');
  }
  fresh();
  tap('ShiftLeft');
  tick(25);
  check(P.dashT === 0 && spellSafe(P), 'spell protection lasts through follow-through');
  A.y = P.y-32;
  castSpell(A, P, S.earth);
  tick(10);
  check(!spellSafe(P) && P.st.dodges === 1 && !A.st.dmg, 'late overlap stays evaded');
  A.y = P.y-32;
  castSpell(A, P, S.earth);
  tick(4);
  check(A.st.dmg === S.earth.dmg, 'new spell can hit after protection expires');

  // Attack edges can fall on the same frame as the dodge or anywhere in it.
  for (const hz of [30,60,120]) {
    for (const kind of ['duel','long','boss','survival']) {
      for (const key of ['KeyJ','KeyU']) {
        for (const delay of [0,.075,.135]) {
          fresh(kind==='long'?420:62);
          if (kind==='boss') startBoss();
          if (kind==='survival') startHorde();
          const frame=()=>tick(1,1/hz);
          tap('ShiftLeft');
          for(let n=0;n<Math.floor(delay*hz);n++)frame();
          tap(key);
          frame();
          const label=kind+' '+key+' '+delay+'s at '+hz+'Hz';
          check(P.dashN===1 && P.atk<0, 'no early strike '+label);
          for(let n=0;n<hz&&P.dashT>0;n++)frame();
          check(P.atk===(key==='KeyU'?HEAVY_ID:CHAIN[0]),'first free frame '+label);
          tick(Math.ceil(hz*.56),1/hz);
          check(P.nAtk===1,'no duplicate '+label)
        }
      }
    }
  }
  fresh();
  tap('ShiftLeft');tick(3);tap('KeyJ');tick(2);tap('KeyU');tick(20);
  check(P.atk===HEAVY_ID&&P.nAtk===1,'latest dodge follow-up wins');
  fresh();
  tap('ShiftLeft');tick(2);tap('KeyJ');tick(3);keys.KeyK=true;tick(24);
  keys.KeyK=false;tick(18);
  check(!P.nAtk,'guard cancels the pending follow-up');
  fresh();
  tap('ShiftLeft');tick(2);tap('KeyJ');tick(2);P.stun=.1;tick(40);
  check(!P.nAtk,'stun does not leak an old attack');
  fresh();
  tap('ShiftLeft');tick(2);tap('KeyJ');tick(2);pause(true);pause(false);tick(40);
  check(!P.nAtk,'pause clears queued attack');
  fresh();
  tap('KeyJ');tick(14);tap('ShiftLeft');tick(1);tap('KeyJ');tick(35);
  check(P.dashN===1&&P.nAtk===2,'attack follows a dodge buffered in recovery');
  fresh();
  tap('ShiftLeft');tick(2);padKey('KeyU',true);tick(55);
  check(P.atk===HEAVY_ID&&P.chg>0,'hold heavy during dodge to charge on recovery');
  padKey('KeyU',false);
  fresh();
  keys.KeyK = true;
  tick(5);
  tap('ShiftRight');
  tick(1);
  check(P.dashT > 0 && !P.guard && P.sta === 100-STA_DODGE, 'step out of guard');
  tick(24);
  check(P.guard && !P.pWin, 'held guard resumes without an automatic parry');
  fresh();
  keys.KeyD = true;
  tick(60);
  check(Math.hypot(P.vx,P.vy)>MOVE&&stanceOn(P),'close circling keeps the ready pose');
  tap('ShiftLeft');
  tick(45);
  check(P.runT>.6&&!stanceOn(P)&&Math.hypot(P.vx,P.vy)>MOVE*1.25,'directional dodge into close sprint');
  keys.KeyD=false;tick(4);
  check(stanceOn(P)&&!P.guard&&!P.runT,'stop after dodge restores stance');
  fresh(125);
  padMove=[0,1];tap('ShiftLeft');tick(23);
  padMove=[1,0];tick(15);
  check(P.nearLock&&!stanceOn(P)&&P.runT>.6,'step into reach and sprint around opponent');
  padMove=[.4,0];tick(2);
  check(stanceOn(P)&&!P.guard,'ease off after step');
  padMove=null;
  fresh();tap('ShiftLeft');tick(34);
  check(stanceOn(P)&&P.y===16&&!P.runExit,'neutral slip stays planted');
  for(const hz of [30,60,120]){
    fresh(245);
    padMove=[0,1];
    tick(Math.round(.97*hz),1/hz);
    check(P.nearLock&&P.runT>.6&&!stanceOn(P)&&-P.vy>200,'incoming sprint keeps speed at '+hz);
    padMove=[1,0];tick(Math.round(.28*hz),1/hz);
    check(P.nearLock&&P.runT>.6&&!stanceOn(P),'continuous sprint turns in range at '+hz);
    padMove=[0,-.38];tick(2,1/hz);
    check(stanceOn(P)&&!P.guard&&!P.pWin&&!P.runT,'ease off to face opponent at '+hz);
    padMove=null;
  }
  fresh(80);tick(1);
  P.y+=12;tick(1);check(stanceOn(P),'small retreat retains stance');
  P.y+=12;tick(1);check(!stanceOn(P),'release beyond outer boundary');
  P.y-=12;tick(1);check(!stanceOn(P),'no boundary flicker');
  P.y-=12;tick(1);check(stanceOn(P),'return to close range');
  lockOn=false;tick(1);check(!stanceOn(P),'unlock to move freely');
  lockOn=true;tick(1);tap('Space');tick(3);
  check(P.z>0&&!P.onG&&!stanceOn(P),'jump directly from ready stance');
  tick(125);check(P.onG&&stanceOn(P),'square up on landing');
  fresh();
  tap('KeyJ');
  tick(14);
  keys.KeyD = true;
  tap('ShiftLeft');
  tick(1);
  keys.KeyD = false;
  tick(28);
  check(P.x > 50 && P.dashN === 1, 'step remembers direction through recovery');
  for (const key of ['KeyJ','KeyU']) {
    for (const [axis,x,y] of [['KeyA',-1,0],['KeyD',1,0],['KeyS',0,1]]) {
      fresh(38);
      keys[axis] = true;
      tap(key);
      tick(1);
      keys[axis] = false;
      for(let i=0;i<60&&!P.hit;i++)tick(1);
      check(P.hit && !P.contact && !P.st.dmg && x*Math.cos(P.face)+y*Math.sin(P.face)>.99,
        'strike travels along movement away from lock '+key+axis);
    }
    fresh(36);
    tap('KeyJ');
    for(let i=0;i<40&&!P.contact;i++)tick(1);
    keys.KeyD=true;tap(key);keys.KeyD=false;
    for(let i=0;i<80&&P.nAtk<2;i++)tick(1);
    check(P.atk===(key==='KeyJ'?CHAIN[1]:HEAVY_ID)&&Math.cos(P.face)>.99,
      'new aim on buffered link '+key);

    fresh(120);
    tap('ShiftLeft');tick(2);
    keys.KeyA=true;tap(key);keys.KeyA=false;tick(1);
    for(let i=0;i<60&&P.atk<0;i++)tick(1);
    check(P.atk>=0 && Math.cos(P.face)<-.99,'dodge remembers strike direction '+key);

    startHorde();spawnWave();hz.next=0;
    const [front,left]=foes;
    Object.assign(front,{x:0,y:P.y-48,stun:1});
    Object.assign(left,{x:-46,y:P.y,stun:1});
    lockOn=true;tgt=front;
    keys.KeyA=true;tap(key);keys.KeyA=false;tick(1);
    for(let i=0;i<80&&!P.hit;i++)tick(1);
    check(tgt===left && left.hp<30 && front.hp===30,'side strike switches targets '+key);
  }
  fresh(200);
  tap('Space');
  let apex=0;
  for(let i=0;i<110;i++){tick(1);apex=Math.max(apex,P.z*K)}
  check(apex>2.55&&apex<2.7&&P.onG,'shorter jump apex and landing');
  fresh();
  check(P.mana===100,'practice starts full');
  for(let i=0;i<3;i++){
    P.q=['fire','fire','fire'];P.ctl.cast=true;tick(1);
    check(P.cast>0&&P.mana===100,'practice repeat dragon '+i);
    tick(110)
  }
  P.q=['water'];raiseWall(P);
  check(P.wallCd>0&&P.mana===100,'practice wall is free');
  fresh();
  for (let i = 0; i < 3; i++) tap('KeyV');
  tick(124);
  check(drill === 3 && A.cast > 0 && A.spell === S.earth, 'close cast warning');
  keys.KeyD = true;
  tap('ShiftLeft');
  tick(1);
  keys.KeyD = false;
  tick(59);
  check(!A.st.dmg && P.x > 50 && proj.length === 1 && Math.abs(proj[0].vx) < .01, 'sidestep beats cast tracking');
  fresh(32, 3);
  tick(132);
  check(A.notice?.label === 'Step!', 'late backstep cue');
  tap('ShiftLeft');
  tick(60);
  check(P.st.dodges === 1 && !A.st.dmg, 'close cast drill is dodgeable');

  fresh();
  const pad = {connected:true, mapping:'standard', axes:[0,0,0,0],
    buttons:Array.from({length:18}, () => ({pressed:false, value:0}))};
  Object.defineProperty(navigator, 'getGamepads', {configurable:true, value:() => [pad]});
  function circle(back=0){
    pad.axes[1]=back;pad.buttons[1].pressed=true;padPoll(1/60);tick(2);
    pad.axes[1]=0;pad.buttons[1].pressed=false;padPoll(1/60)
  }
  for(const d of [32,40,41]){
    fresh(d);circle();tick(10);
    check(d<=40?P.y===d/2&&exchangeAction(P)==='slip':P.y>d/2+30,
      'neutral Circle uses close range boundary at '+d);
    check(!P.st.dodges&&!counterReady(P)&&P.sta===100-STA_DODGE,'empty dodge costs stamina without a counter');
    tick(12);
    check(!P.dashT&&spellSafe(P),'melee protection ends before spell protection');
    tick(12);
    check(!spellSafe(P)&&!P.response,'no extended protection')
  }
  fresh();circle(1);tick(22);
  check(P.y-16>60&&P.y-16<72&&!P.response,'back plus Circle still retreats in melee');
  if(exchanges()){
    fresh(32,2);
    tick(68);
    check(A.notice?.label==='Jab'&&A.atk<0,'early Return jab cue');
    circle();tick(52);
    check(P.hp<P.maxHp&&!P.st.dodges&&!counterReady(P),'early slip cannot cover a later jab');
    fresh(32,2);
    tick(102);circle();tick(16);
    check(P.y===16&&P.hp===P.maxHp&&P.st.dodges===1&&counterReady(P),'timed Circle slips a Return jab in place');
    fresh(38);
    pad.axes[0]=1;pad.buttons[1].pressed=true;padPoll(1/60);tick(2);
    pad.buttons[1].pressed=false;pad.axes[0]=.38;pad.axes[1]=-1;
    pad.buttons[2].pressed=true;padPoll(1/60);
    pad.axes.fill(0);pad.buttons[2].pressed=false;padPoll(1/60);tick(60);
    check(P.st.dmg===5&&P.aimT===A,'controller forward targets lock at end of sidestep');
    parriedPlayer();tick(22);nextStrike(A,'l');tick(10);
    pad.buttons[5].pressed=true;padPoll(1/60);tick(1);
    pad.buttons[5].pressed=false;padPoll(1/60);tick(10);
    check(P.st.blocks===1&&A.parried>0,'controller R1 reverses the counter');
  }
  fresh();
  pad.axes[2] = .6;
  padPoll(1/60);
  padPoll(1/60);
  check(!('stance' in P) && !P.atkN, 'right stick leaves the combo alone');
  pad.axes[2] = 0;
  padPoll(1/60);
  pad.axes[0] = 1;
  pad.buttons[1].pressed = true;
  padPoll(1/60);
  tick(2);
  pad.axes[3] = -.6;
  pad.buttons[1].pressed = false;
  padPoll(1/60);
  tick(24);
  check(P.x > 50, 'controller sidestep during vertical flick');
  fresh(150);
  pad.axes.fill(0);
  pad.buttons[1].pressed=true;
  padPoll(1/60); tick(2);
  pad.buttons[1].pressed=false;
  pad.buttons[2].pressed=true;
  padPoll(1/60); tick(2);
  pad.buttons[2].pressed=false;
  padPoll(1/60); tick(19);
  check(P.nAtk===1 && P.atk===CHAIN[0], 'controller tap survives dodge');
  for(const button of [2,3]){
    fresh(64);
    pad.axes[0]=-1;pad.buttons[button].pressed=true;padPoll(1/60);
    pad.axes[0]=0;pad.buttons[button].pressed=false;padPoll(1/60);
    tick(1);
    check(P.atk===(button===2?CHAIN[0]:HEAVY_ID)&&Math.cos(P.face)<-.99,
      'controller remembers left aim between frames '+button)
  }
  fresh(150);
  tap('ShiftLeft');tap('KeyJ');tap('KeyU');tick(24);
  check(P.nAtk===1 && P.atk===HEAVY_ID, 'latest input between two frames');
  fresh(150);
  pad.axes.fill(0);
  pad.buttons[3].pressed = true;
  padPoll(1/60);
  tick(94);
  check(P.chgd && P.st.dmg > 8, 'held Triangle drives the heavy into range');
  pad.buttons[3].pressed = false;
  padPoll(1/60);

  fresh(110);
  P.mana = 10;
  P.sta = 15;
  P.q = ['earth','water'];
  pad.buttons[6].value = .9;
  padPoll(1/60);
  tick(24);
  const chargePosition = [P.x,P.y];
  pad.axes[0] = 1;
  padPoll(1/60);
  for (const key of ['KeyJ','KeyL','Space','ShiftLeft','KeyK']) tap(key);
  tick(96);
  check(P.recharging && rec(P).rc === 1 && P.x === chargePosition[0] && P.y === chargePosition[1],
    'holding analog L2 plants the fighter against stick input');
  check(P.onG && !P.guard && P.atk < 0 && !P.cast && !P.dashT, 'charge suppresses actions');
  check(Math.abs(P.mana-18) < 1e-6 && Math.abs(P.sta-83) < 1e-6, 'L2 grants one second of double regen');
  syncModel(models.P, P, A, 1, 1/60);
  drawHUD();
  check(models.P.recovery.visible, 'charge effect is visible');
  pad.buttons[6].value = 0;
  padPoll(1/60);
  tick(12);
  syncModel(models.P, P, A, 1.1, 1/60);
  check(!P.recharging && !models.P.recovery.visible && P.x > chargePosition[0] && P.q.join() === 'earth,water',
    'release resumes movement and preserves queued elements');
  check(Math.abs(P.mana-18.4) < 1e-6 && Math.abs(P.sta-86.4) < 1e-6, 'release restores normal regen');
  pad.axes.fill(0);
  pad.buttons[6].pressed = true;
  padPoll(1/60);
  tick(8);
  pad.buttons[6].pressed = false;
  padPoll(1/60);
  check(!P.q.length && !P.recharging, 'L2 tap still clears the queue');
  pad.buttons[6].pressed = true;
  padPoll(1/60);
  tick(24);
  check(P.recharging, 'second hold starts another charge');
  delete navigator.getGamepads;
  padPoll(1/60);
  padOn = false;

  check(!P.recharging && !P.rechargePress, 'controller disconnect releases charge');

  for (const hz of [30,60,120]) {
    function drained(held) {
      fresh(110);
      P.sta = P.mana = 0;
      P.tired = true;
      P.staT = .6;
      if (held) padKey('KeyC', true);
    }
    drained(false);
    tick(hz*3, 1/hz);
    const passive = [P.mana,P.sta];
    drained(true);
    tick(hz*1.5, 1/hz);
    check(Math.abs(P.mana-passive[0]) < 1e-6 && Math.abs(P.sta-passive[1]) < 1e-6 && !P.tired,
      'double recovery through stamina delay and exhaustion at ' + hz + ' Hz');
    tick(hz*11, 1/hz);
    check(P.mana === 100 && P.sta === 100 && rechargeText(P) === 'FULL', 'full after 12.5s at ' + hz + ' Hz');
    padKey('KeyC', false);
  }
  fresh();
  P.q = ['fire'];
  tap('KeyC');
  check(!P.q.length, 'C tap clears queued spells');
  padKey('KeyC', true);
  tick(25);
  nextStrike(A, 'l');
  tick(21);
  check(A.st.dmg > 0 && !P.recharging, 'a jab interrupts charging');
  tick(90);
  check(P.recharging, 'continued hold resumes after hit stun');
  pause(true);
  padKey('KeyC', false);
  pause(false);
  check(!P.recharging && !P.rechargePress, 'pause cancels charging');

  fresh(400);
  keys.KeyW = true;
  tick(135);
  check(P.runT>.6 && Math.abs(P.vy+201)<.1, 'duel sprint at two thirds of 301.5');
  startHorde();
  P.ctl.mx=1;
  for(let i=0;i<150;i++)upd(P,dummyT,1/120,true);
  check(P.runT>.6 && Math.abs(P.vx-201)<.1, 'group sprint matches duel');

  // The same stick should let a player creep up close and run across open ground.
  fresh(260);
  keys.KeyW = true;
  tick(30);
  check(260 - (P.y-A.y) > 37 && !P.dashN && P.sta === 100, 'approach without spending an evade');
  const full = -P.vy;
  for (let i=0; i<14; i++) syncModel(models.P, P, A, i/60, 1/60);
  check(models.P.rush > .9, 'open run uses the low sprint pose');
  keys.KeyW = false;
  keys.KeyS = true;
  tick(4);
  check(P.vy > 80, 'full reversal in four physics ticks');
  keys.KeyS = false;
  tick(12);
  check(Math.abs(P.vy) < 4, 'stop cleanly after a reversal');
  fresh(260);
  padMove = [0,.25];
  tick(30);
  check(Math.abs(-P.vy/full - .25) < .01, 'proportional left stick for walking');
  padMove = null;
  fresh(260);
  keys.KeyW = keys.KeyD = true;
  tick(30);
  check(Math.abs(Math.hypot(P.vx,P.vy)-full) < 2, 'diagonal speed cap');
  fresh(260);
  keys.KeyD = true;
  tap('Space');
  tick(30);
  check(!P.onG && P.x > 25 && P.airDash, 'air steering without consuming the dash');
  keys.KeyD = false;
  keys.KeyA = true;
  tick(12);
  check(P.vx < 0, 'change direction in the air');
  tap('ShiftLeft');
  tick(2);
  check(!P.airDash && P.dashN === 1 && P.dashCd > .8, 'air dash cost and cooldown');
  tick(72);
  check(P.onG && P.airDash, 'landing restores air dash');
  fresh();
  keys.KeyS=true;tap('ShiftLeft');
  tick(1);keys.KeyS=false;
  const launchSpeed = P.vy;
  tick(9);
  check(P.vy > launchSpeed * 1.35 && P.y-16 > 32, 'burst reaches peak mid-step');
  showSlipstream(slipstreams[0], P);
  check(slipstreams[0].visible === !RM, 'dash effect respects reduced motion');
  tick(10);
  check(P.vy < launchSpeed && P.evd > 0, 'brake while still spell protected');
  tick(3);
  showSlipstream(slipstreams[0], P);
  check(!slipstreams[0].visible && P.dashCd > 0, 'trail clears on step recovery');

  // Sample the actual rig through a close dodge in both movement systems.
  for (const group of [false,true]) {
    for (const key of ['KeyA','KeyD','KeyS','KeyW']) {
      if (group) {
        startHorde();
        spawnWave();
        foes[0].x=0; foes[0].y=-60;
        lockOn=true; tgt=foes[0];
      } else fresh(120);
      const M=models.P;
      for (let i=0;i<25;i++) syncModel(M,P,A,0,1/60);
      keys[key]=true;
      tap('ShiftLeft');
      let farthest=0, height=0;
      for (let i=0; i<15; i++) {
        tick(2);
        syncModel(M,P,A,i/60,1/60);
        for (const side of ['L','R']) {
          const v=M.bones['DEF-foot'+side].getWorldPosition(new THREE.Vector3()).sub(M.root.position);
          farthest=Math.max(farthest, Math.hypot(v.x,v.z));
          height=Math.max(height, v.y);
        }
      }
      check(farthest < .55 && height < .36 && P.dashN===1 && P.evd>0,
        mode+' compact dodge '+key+' reach '+farthest+' height '+height);
    }
  }

  // Place one stationary Survival grunt five metres out. Use the real
  // group hit and crowd separation rules, then check the next light.
  {
    const id=HEAVY_ID;
    startHorde();
    spawnWave();
    hz.next=0;
    const target=foes[0];
    target.x=0; target.y=P.y-150; target.stun=1;
    lockOn=true; tgt=target;
    padKey('KeyU',true);
    for (let i=0; i<120 && !P.hit; i++) tick(1);
    padKey('KeyU',false);
    const hp=target.hp;
    check(hp < 30 && P.y-target.y >= 23 && P.y-target.y < 35,
      'Survival closes without passing through target '+STR[id].n);
    tap('KeyJ');
    tick(85);
    check(target.hp < hp, 'Survival follow-up connects '+STR[id].n);
  }
  startHorde();
  const origin=P.y;
  padKey('KeyU',true);
  tick(92);
  padKey('KeyU',false);
  check(Math.abs(origin-P.y-188)<.01, 'untargeted heavy still has a bounded forward rush');

  // All four motions must stay aligned to the gameplay clock.
  for (const q of STR) {
    const {marks,frames}=q.motion;
    check(marks.length===5 && marks[0]===0 && marks[4]===frames.length-1 &&
      marks.every((k,i)=>Number.isFinite(k) && (!i || k>marks[i-1])),
      q.n+' ordered motion keys');
    check(frames.every(row=>row.length===15 && row.every(Number.isFinite)),
      q.n+' finite shoulder, hip and arm targets');
    const pose=sampleStrike(q,q.h),lo=frames[Math.floor(marks[2])],hi=frames[Math.ceil(marks[2])];
    check(pose.align===1 && pose.row.every((v,i)=>Math.abs(v-lo[i]-(hi[i]-lo[i])*(marks[2]%1))<1e-8),
      q.n+' reaches its motion key on contact');
    check(sampleStrike(q,0).weight===0 && sampleStrike(q,1).weight===0,
      q.n+' enters and leaves the base clip cleanly');
  }
  if (!exchanges()) for (const [id,side] of [[CHAIN[2],'L'],[HEAVY_ID,'R']]) {
    for (const player of [true,false]) {
      fresh(32);
      const [M,f,o]=player?[models.P,P,A]:[models.A,A,P];
      startStrike(f,id);
      const q=STR[id];
      const height=u=>{
        f.atkT=q.dur*u;
        f.hit=u>=q.h;
        for(let i=0;i<15;i++) syncModel(M,f,o,clock,1/60);
        return M.bones['DEF-hand'+side].getWorldPosition(new THREE.Vector3()).y;
      };
      const load=height(q.wu*.73),contact=height(q.h),finish=height(q.ho);
      check(contact>load+.12 && finish>contact+.025,
        q.n+' rises through contact for '+(player?'player':'opponent')+' '+[load,contact,finish]);
    }
  }

  if (exchanges()) {
    // Use real input edges and contact resolution, including a light
    // buffered before the step has finished and one while holding guard.
    for (const defense of ['parry','slip']) {
      fresh(32);
      nextStrike(A,'l');
      tick(10);
      if (defense==='parry') keys.KeyK=true;
      else tap('ShiftLeft');
      tick(10);
      check(P.hp===P.maxHp && counterReady(P) && nextName(P)===(defense==='parry'?'Rising palm':'Rib counter'),
        defense+' opens counter');
      check(P.response?.kind===defense && Math.abs(P.y-16)<1, defense+' stays in range');
      if(defense==='parry'){
        check(P.response.pair?.key==='jab' && P.response.pair===A.response?.pair,
          'parry and redirection share the same contact after attack cancellation');
      }else{
        const r=P.response;
        check(r.evadeAt>0 && Math.abs(responsePhase({...r,left:r.duration-r.evadeAt})-.29)<1e-6,
          'slip peaks as the incoming strike arrives');
      }
      tap('KeyJ');
      tick(1);
      keys.KeyK=false;
      const seen=[];
      for(let i=0;i<200&&!P.st.combos;i++){
        if(P.atk>=0 && seen.at(-1)!==moveKey(P))seen.push(moveKey(P));
        if(P.hit && P.contact && P.atk>=0 && P.cmbStep<3 && !P.buffer)tap('KeyJ');
        tick(1);
      }
      check(seen.join()===(defense==='parry'?'palm,backfist,thrust':'body,elbow,sweep') && P.st.combos===1 && P.st.dmg===23,
        defense+' gets its own counter string '+seen);
      check(A.response?.kind==='fall' && A.vz===0 && !!A.recoil, 'grounded breakfall');
      tick(63);
      check(!A.response && !counterReady(P) && nextName(P)==='Flying kick', 'clean reset after counter knockback');
    }
    for(const action of ['wait','dodge','counter']){
      fresh(32);
      nextStrike(A,'l');
      tick(10);keys.KeyK=true;tick(10);keys.KeyK=false;
      check(stoppedStrike(A)?.key==='jab'&&A.atk<0&&parryFraction(P)>0,'held contact without an active attack');
      if(action==='dodge'){
        keys.KeyD=true;tap('ShiftLeft');tick(3);keys.KeyD=false;
        check(P.dashT>0&&!stoppedStrike(A)&&!P.response?.hold,'step releases the contact pose');
        check(parryFraction(P)>0&&nextName(P)==='Rising palm','step preserves parry window');
        continue
      }
      for(let i=0;i<80&&P.counterT>.025;i++){
        tick(1);
        check(exchangeAction(P)==='parry'&&stoppedStrike(A)?.key==='jab'&&A.atk<0,'pose lasts with shockwave');
      }
      check(P.counterT>0&&P.counterT<=.025,'reach final frames of the window');
      if(action==='counter')tap('KeyJ');
      tick(5);
      check(!stoppedStrike(A)&&!parryFraction(P)&&exchangeAction(P)!=='parry','release both at '+action);
      check(action==='counter'?moveKey(P)==='palm':P.atk<0,'late input or natural expiry')
    }
    fresh(32);
    keys.KeyK=true;
    tick(20);
    nextStrike(A,'l');
    tick(20);
    check(!counterReady(P) && P.response?.kind==='catch', 'ordinary guard catches without counter');
    fresh(32);
    nextStrike(A,'l');
    tick(10);keys.KeyD=true;tap('ShiftLeft');tick(19);
    check(Math.abs(P.x)>50 && !P.response,'directional evade still travels');
    fresh(32);
    startStrike(A,CHAIN[2]);
    tick(22);tap('ShiftLeft');tick(14);
    check(P.response?.kind==='lean' && counterReady(P),'lean under a high kick');
    tick(60);
    check(!counterReady(P) && !P.response,'unused counter expires');
    fresh(32);
    startStrike(A,HEAVY_ID);
    A.ctl.altHeld=true;
    // Step the fighters directly because Practice clears the partner's held inputs.
    for(let i=0;i<30;i++)upd(A,P,1/120,true);
    P.ctl.dash=true;
    for(let i=0;i<18;i++)upd(P,A,1/120,true);
    check(A.chg>0 && P.y===16 && P.response?.kind==='slip' && P.response.evadeAt==null && !counterReady(P),'slip stays planted without predicting a charge');
    fresh(32);
    giveCounter(P);
    tap('KeyU');tick(1);
    check(moveKey(P)==='knee' && !P.returning && !counterReady(P),'heavy consumes opening');
    fresh(32);
    giveCounter(P);
    P.stun=.1;tick(2);
    check(!counterReady(P) && !P.counterT,'interruption cancels opening');
    fresh(32);
    giveCounter(P);nextStrike(P,'l');
    const remote=mk('Peer','#aaa',0,16);
    remote.seen={a:0,c:0,w:0,j:0,d:0};
    puppetPre(remote,rec(P));
    check(remote.returning && moveKey(remote)==='body','peer replays the counter route');
    for(const player of [true,false]) {
      for(const [id,counter,bone,low,high] of [
          [0,false,'handL',1.3,1.61],[0,true,'handR',.88,1.18],
          [1,false,'handR',.84,1.05],[1,true,'forearmL',1.25,1.6],[2,false,'footR',1.2,1.58],
          [2,true,'footR',.08,.33],[3,false,'shinL',.9,1.2]]) {
        fresh(32);
        const [m,f,o]=player?[models.P,P,A]:[models.A,A,P];
        startStrike(f,id);
        f.returning=counter;
        f.atkT=STR[id].hitAt;f.hit=true;f.impactGap=.84;
        for(let i=0;i<15;i++)syncModel(m,f,o,clock,1/60);
        const tip=m.bones['DEF-'+bone].getWorldPosition(new THREE.Vector3()).sub(m.root.position);
        check(tip.y>low && tip.y<high && Math.abs(tip.z)>.43,
          moveKey(f)+' connects at intended height for '+f.name+' '+tip.toArray());
      }
    }
  } else {
    fresh(32);
    giveCounter(P);
    check(!counterReady(P) && nextName(P)==='Snap jab' && moveName(P,HEAVY_ID)==='Rear uppercut',
      'C + E keeps the original move set');
  }

  if (exchanges()) {
    // Sample both sides of a real impact. A guard follows the incoming
    // limb without moving either fighter or granting another block.
    for(const hz of [30,60,120]) for(const swap of [false,true]){
      for(const id of [0,1,2,HEAVY_ID]){
        fresh(30);
        const [f,o,m,r]=swap?[A,P,models.A,models.P]:[P,A,models.P,models.A];
        const sample=()=>{
          syncModel(m,f,o,clock,1/hz);
          syncModel(r,o,f,clock,1/hz);
        };
        o.ctl.guard=true;
        for(let i=0;i<12;i++){upd(o,f,1/40,true);sample()}
        startStrike(f,id);
        const key=moveKey(f),label=key+' '+hz+' Hz '+f.name;
        const joint=(model,name)=>model.bones['DEF-'+name].getWorldPosition(new THREE.Vector3());
        const steps=Math.ceil(90/hz),dt=1/(hz*steps);
        for(let i=0;i<hz&&!f.hit;i++){
          for(let j=0;j<steps&&!f.hit;j++){
            upd(f,o,dt,true);upd(o,f,dt,true);resolveDuel();
          }
          syncFighters(clock,1/hz);
        }
        const pair=o.response?.pair;
        check(pair?.key===key && pair.seq===f.atkN && f.blocked && o.hp===o.maxHp && o.st.blocks===1,
          label+' matches the blocked strike once');
        const tip=joint(m,techniques[key].tip);
        const gap=Math.min(...['handL','handR'].map(hand=>joint(r,hand).distanceTo(tip)));
        check(gap<.20,label+' meets the guard within 20 cm, got '+gap);
        check(Math.abs(pair.follow-(STR[id].dur-STR[id].hitAt)/duelRate(f))<1e-6,
          label+' follows the attacker speed');
        const prev=joint(r,'handR');
        startStrike(f,id);
        meetGuard(r,o,m,f);
        check(prev.distanceTo(joint(r,'handR'))<1e-6,label+' releases the previous strike');
      }
    }
    // The rival cuts across an already committed knee. Exercise the same
    // off-axis approach from either side at multiple rendering rates.
    for(const hz of [30,60,120]) for(const swap of [false,true]){
      fresh(24);
      const [f,o,m,r]=swap?[A,P,models.A,models.P]:[P,A,models.P,models.A];
      const dt=1/hz, label=' at '+hz+' Hz '+f.name;
      for(let i=0;i<hz/3;i++)syncFighters(i*dt,dt);
      startStrike(f,HEAVY_ID);
      const face=f.face, sign=swap?-1:1;
      const q=STR[f.atk];
      for(let i=1;i<=hz/5;i++){
        const u=i/(hz/5);
        f.atkT=q.hitAt*u;
        o.x=sign*15*u*u;
        o.y=f.y-sign*(24-6*u*u);
        if(i===hz/5){
          f.hit=true;
          impacts.push([f,o,q,0]);resolveDuel();
        }
        syncFighters(i*dt,dt);
      }
      const ribs=jointAt(r,'hips').lerp(jointAt(r,'head'),.43);
      const gap=jointAt(m,'shinL').distanceTo(ribs);
      check(f.contact && gap<.35,'knee turns into the moving torso'+label+' gap '+gap+' contact '+f.contact);
      check(f.face===face && f.atkT===q.hitAt && o.x===sign*15,
        'contact alignment leaves facing, clock and position alone'+label);
      const pair=o.response?.pair;
      check(pair?.key==='knee'&&contactLines.has(pair),'receiver samples incoming direction'+label);
      const fit=strikeFit(m,f,r,o),point=fit.target.clone();
      r.root.position.x+=.4;
      check(strikeFit(m,f,r,o).target.distanceTo(point)<1e-6,'no tracking through knockback'+label);
      o.dashT=.1;
      check(!strikeFit(m,f,r,o),'no fitting during a dodge'+label);
      o.dashT=0;f.contact=false;
      check(!strikeFit(m,f,r,o),'no fitting after a whiff'+label);
    }
    // Same distance, but just outside the original hit arc. The animation
    // cannot rescue a committed miss even at point blank.
    fresh(24);
    startStrike(P,HEAVY_ID);
    P.atkT=STR[P.atk].hitAt;P.hit=true;
    A.x=18;A.y=P.y-15;
    impacts.push([P,A,STR[P.atk],0]);resolveDuel();
    syncFighters(clock,1/60);
    check(P.whiff&&!A.response&&A.hp===A.maxHp&&!strikeFit(models.P,P,models.A,A),
      'off-axis miss leaves defender untouched');
    fresh(24);
    startStrike(P,CHAIN[2]);
    const kick=STR[P.atk];
    for(let i=0;i<20;i++){
      P.atkT=kick.hitAt*(.55+i*.02);
      syncFighters(i/60,1/60);
    }
    const planted=jointAt(models.P,'toeL');
    P.x+=2;
    P.atkT=kick.hitAt*.98;
    syncFighters(20/60,1/60);
    const drift=jointAt(models.P,'toeL').sub(planted).setY(0).length();
    check(drift<.045,'support toe stays planted through high kick '+drift);
    const hand=models.P.flow.joints.find(j=>j.bone===models.P.bones['DEF-handL']);
    const from=hand.display.clone();
    P.atk=-1;P.dashT=.12;P.evd=.09;
    syncFighters(21/60,1/60);
    check(!models.P.flow.plant && hand.from.angleTo(from)<1e-5,
      'dodge releases the support foot and blends from the last displayed pose');
    fresh(150);
    nextStrike(P,'l');tick(26);
    check(P.whiff && !A.response,'a miss cannot animate the opponent');

    // No overshoot between keys, including the turn back from a kick and hit reactions.
    for (const [name,track] of Object.entries({...closeTracks,...recoilTracks,highArc,lowArc,fallTrack})) {
      for (const [t,...values] of track) {
        const sample=motionSample(track,t);
        check(values.every((v,i)=>Math.abs(v-sample[i])<1e-7), name+' reaches key '+t);
      }
      const bounded=track.slice(1).every((b,i)=>{
        const a=track[i];
        for(let j=1;j<20;j++){
          const pose=motionSample(track,a[0]+(b[0]-a[0])*j/20);
          if(!pose.every((v,k)=>v>=Math.min(a[k+1],b[k+1])-1e-7 &&
                                 v<=Math.max(a[k+1],b[k+1])+1e-7))return false;
        }
        return true;
      });
      check(bounded,name+' stays within the authored range');
    }

    // Only a confirmed, queued link should change the recovery pose.
    fresh();
    nextStrike(P,'l');
    const jab=STR[P.atk];
    P.atkT=jab.hitAt+linkRecovery(jab)*.96;
    P.hit=P.contact=P.link=true;
    function recovery(buffer,contact,blocked) {
      Object.assign(P,{buffer,contact,blocked});
      for(let i=0;i<10;i++)syncModel(models.P,P,A,clock,1/60);
      return models.P.bones['DEF-handR'].getWorldPosition(new THREE.Vector3());
    }
    const single=recovery(false,true,false);
    check(recovery('l',true,false).distanceTo(single)>.05,'jab starts loading a queued body hook');
    // A blocked jab stops at the guard. Compare like recoveries to
    // isolate any change caused by the follow-up input itself.
    const blocked=recovery(false,true,true);
    check(recovery('l',true,true).distanceTo(blocked)<.005,'no hook preparation on block');
    check(recovery('l',false,false).distanceTo(single)<.005,'no hook preparation on miss');

  }

  // Run the skinned fighter through every strike and fast link. Measure
  // in metres relative to the moving fighter, excluding deliberate travel.
  const joints=models.P.bones;
  const position=(name,side)=>joints['DEF-'+name+side].getWorldPosition(new THREE.Vector3())
    .sub(models.P.root.position);
  const bend=(a,b,c)=>a.clone().sub(b).angleTo(c.clone().sub(b))*180/Math.PI;
  for (const hz of [30,60,120]) {
    { const chain = CHAIN;
      for (const heavy of [false,true]) {
        fresh(heavy?144:36);
        const frame=()=>{
          // Simulate at the game's physics cadence. Skip the cosmetic
          // impact pause here so a frozen frame cannot conceal a snap.
          const steps=Math.ceil(90/hz);
          tick(steps,1/(hz*steps));
          hitstop=0;
          syncModel(models.P,P,A,clock,1/hz);
        };
        for (let i=0;i<hz*.33;i++) frame();
        if (heavy) padKey('KeyU',true);
        else tap('KeyJ');
        const seen=new Set(),feet={},msg=hz+' Hz '+(heavy?'heavy':'lights');
        let maxFootSpeed=0,minBend=180,maxBend=0,lowest=0;
        let lowHead=Infinity,highHead=-Infinity;
        const contacts=new Map();
        for (let i=0;i<hz*2;i++) {
          if (!heavy && P.contact && !P.buffer && P.atk>=0 && P.cmbStep<3) tap('KeyJ');
          frame();
          if (P.atk<0) break;
          seen.add(P.atk);
          if(exchanges()){
            const head=position('head','').y;
            lowHead=Math.min(lowHead,head);highHead=Math.max(highHead,head);
            const key=moveKey(P);
            if(P.contact&&!contacts.has(key))contacts.set(key,
              joints['DEF-'+techniques[key].tip].getWorldPosition(new THREE.Vector3()).y);
          }
          for (const side of ['L','R']) {
            const [hand,elbow,shoulder,foot,knee,hip]=['hand','forearm','upper_arm','foot','shin','thigh']
              .map(name=>position(name,side));
            const arm=bend(hand,elbow,shoulder),leg=bend(foot,knee,hip);
            minBend=Math.min(minBend,arm,leg);
            maxBend=Math.max(maxBend,arm,leg);
            if (feet[side]) maxFootSpeed=Math.max(maxFootSpeed,foot.distanceTo(feet[side])*hz);
            feet[side]=foot;
            lowest=Math.min(lowest,foot.y,position('toe',side).y);
          }
        }
        if (heavy) padKey('KeyU',false);
        check((heavy?[HEAVY_ID]:chain).every(id=>seen.has(id)), 'all poses sampled '+msg);
        if(exchanges()){
          check(highHead-lowHead>.31,'visible change of level through '+msg+' '+(highHead-lowHead));
          if(!heavy)check(contacts.get('jab')>1.3 && contacts.get('hook')<1.05 && contacts.get('kick')>1.25,
            'high, body, high on real light inputs '+msg+' '+JSON.stringify([...contacts]));
        }
        check(minBend>29 && maxBend<178, 'joint range '+msg+' '+minBend+' to '+maxBend);
        check(maxFootSpeed<23, 'no foot teleport '+msg+' '+maxFootSpeed);
        check(lowest>-.045, 'feet stay above floor '+msg+' '+lowest);
      }
    }
  }

  // Hit-stop should hold a contact pose, not freeze the previous frame's
  // half-extended limb. Compare the live hit to its settled pose.
  for (const hz of [24,30,60,120]) {
    for (const [id,q] of STR.entries()) {
      const joint=exchanges()?techniques[normalMoves[id]].tip:q.hand==='lead'?'handL':'handR';
      const bone=joint.slice(0,-1),side=joint.slice(-1),name=exchanges()?normalMoves[id]:q.n;
      fresh(32);
      const M=models.P;
      for (let i=0;i<25;i++) syncModel(M,P,A,i/hz,1/hz);
      startStrike(P,id);
      const steps=Math.ceil(90/hz);
      for (let i=0;i<hz && !P.hit;i++) {
        for (let k=0;k<steps && !P.hit;k++) tick(1,1/(hz*steps));
        syncModel(M,P,A,i/hz,1/hz);
      }
      const contact=position(bone,side);
      check(P.contact && hitstop>0, name+' hit pause at '+hz+' Hz');
      if(exchanges()){
        const response={jab:'glance',hook:'fold',elbow:'rock',kick:'lift',knee:'fold'}[name];
        check(A.response?.kind===response, name+' gives '+response+' at '+hz+' Hz');
      }
      hitstop=0;
      for (let i=0;i<6;i++) syncModel(M,P,A,clock,1/hz);
      check(contact.distanceTo(position(bone,side))<.09, name+' reaches contact before freeze at '+hz+' Hz');
    }
  }

  // Blend from a run into jump, landing, guard, charge and casting.
  fresh(260);
  let groundMin=0,poses=new Set();
  for (let i=0;i<210;i++) {
    keys.KeyW=i<25;
    keys.KeyK=i>=85 && i<102;
    if (i===18) tap('Space');
    if (i===108) padKey('KeyC',true);
    if (i===146) { padKey('KeyC',false);tap('Digit1'); }
    tick(2);
    syncModel(models.P,P,A,i/60,1/60);
    poses.add(models.P.key);
    if (P.onG) for (const side of ['L','R']) {
      groundMin=Math.min(groundMin,position('foot',side).y,position('toe',side).y);
    }
  }
  check(['loco:s','recharge','cast','shoot'].every(key=>poses.has(key)), 'run to spell transitions '+[...poses]);
  check(groundMin>-.045, 'grounded feet through landing and cast '+groundMin);

  // The locked camera should follow the same shoulder all the way from
  // spell range into contact, including the alternate combat animations.
  {
    const draw=renderer.render;
    renderer.render=()=>cam.updateMatrixWorld();
    try {
      fresh(240);
      render(0,1/60);
      const shoulder=()=>camPos.clone().sub(new THREE.Vector3(P.x*K,P.z*K,P.y*K));
      const offset=shoulder();
      check(offset.z>Math.abs(offset.x) && offset.y>1.9,'behind player with a view of the ground');
      for(const d of [181,130,90,32,26,86,160,240]){
        P.y=d/2;A.y=-P.y;
        render(1/60,1/60);
        check(shoulder().distanceTo(offset)<.001,'consistent third-person offset at '+d);
      }
      fresh(26);
      render(0,1/60);
      const player=toScreen(P.x,P.y,PH),rival=toScreen(A.x,A.y,PH);
      check(player.ok && rival.ok && Math.abs(player.x-rival.x)>.04*W,
        'opponent visible past the player at melee range');
      fresh(132);
      render(0,1/60);
      const from=camPos.clone(),aim=camLook.clone();
      castSpell(P,A,S.fire);castSpell(A,P,S.water);
      for(let i=0;i<30&&!SG;i++)tick(1);
      check(!!SG,'fire and water enter a clash');
      render(.2,1/60);
      check(from.distanceTo(camPos)<.001 && aim.distanceTo(camLook)<.001,
        'elemental clash keeps the normal lock-on view');
      toggleLock();
      cYaw=0;
      render(.3,1/60);
      check(!lockOn && Math.abs(camPos.x-P.x*K)<.001 && camPos.z>P.y*K,
        'manual view remains available during the clash');
      fresh(32);
      render(0,1/60);
      koT=1.8;A.hp=0;
      render(9.5,1/60);
      check(shoulder().distanceTo(offset)<.001,'no camera cut on knockout');
    } finally { renderer.render=draw; }
  }

  // Context changes the technique, never the combo clock or input count.
  if (exchanges()) {
    // A target is optional for a jump-heavy, including one outside
    // tracking range and one thrown without lock-on in free space.
    for(const locked of [true,false])for(const held of [true,false]){
      fresh(350);lockOn=locked;tap('Space');tick(25);
      const height=P.z;
      check(height>40&&!P.onG&&heavyName(P)===techniques.dive.name,'airborne heavy preview');
      padKey('KeyU',true);if(!held)padKey('KeyU',false);
      tick(2);
      check(!P.aimT&&P.atk===HEAVY_ID&&moveKey(P)==='dive'&&!P.onG,'no-target dive starts in air');
      if(held){
        tick(38);
        check(!P.onG&&P.heldDive&&Math.abs(P.z-height)<.01,'free dive can hang while charging')
      }
      for(let i=0;i<80&&!P.hit;i++)tick(1);
      check(P.whiff&&!P.st.dmg&&P.stepTaken<=FULL_DRIVE+.01&&moveKey(P)==='dive','free dive has finite reach');
      padKey('KeyU',false);tick(85);
      check(P.onG&&P.atk<0&&P.atkN===1,'dive recovers once');
    }
    // Exercise each starting distance on the floor, above and below.
    // Charge is measured on the actual Triangle clock. One light input
    // per hit must complete a fresh three-hit string against an idle target.
    const heavies=new Set();
    for(let slot=0;slot<9;slot++)for(let v=0;v<2;v++)for(const power of [0,.22,.45]){
      const hz=60,d=[32,54,85][slot%3],label='heavy '+slot+' variant '+v+' charge '+power;
      fresh(d);
      P.heavyTurns=[];P.heavyTurns[slot]=v;
      if(slot>=3&&slot<6){P.onG=false;P.z=74}
      if(slot>=6){A.onG=false;A.z=40}
      const expected=heavyKeys[slot*2+v];
      check(heavyName(P)===techniques[expected].name,label+' preview');
      if(power)padKey('KeyU',true);else tap('KeyU');
      let linked=0,openingGap=0;
      for(let n=0;n<hz*3;n++){
        if(P.chg>=power)padKey('KeyU',false);
        tick(1,1/hz);
        if(n===0){
          check(moveKey(P)===expected,label+' active');
          const remote=mk('Peer','#aaa',0,16);
          remote.seen={a:0,c:0,w:0,j:0,d:0};
          puppetPre(remote,rec(P));
          check(moveKey(remote)===expected,label+' remote')
        }
        if(P.atkN===2&&!openingGap)openingGap=Math.hypot(A.x-P.x,A.y-P.y);
        if(P.atk<0||!P.hit||P.atkN<=linked)continue;
        check(P.contact,label+' missed hit '+P.atkN+' '+moveKey(P)+' gap '+Math.round(A.y-P.y)+' height '+Math.round(P.z-A.z));
        if(P.atkN===1)heavies.add(moveKey(P));
        else check(moveKey(P)!==expected,label+' light string avoids repeating the heavy');
        linked=P.atkN;
        if(linked===4)break;
        tap('KeyJ')
      }
      padKey('KeyU',false);
      check(linked===4&&P.st.combos===1,label+' completed');
      check(power===0?openingGap<=40:power===.45?openingGap>64&&openingGap<=85:openingGap>40&&openingGap<=64,
        label+' follow-up gap '+openingGap);
      check(P.heavyTurns[slot]===1-v,label+' advanced once')
    }
    check(heavies.size===18,'unique grounded, diving and rising heavy attacks');
    // Move the target after the wind-up. Charging from point blank must
    // never inherit the far rush when the target retreats.
    for(const above of [false,true])for(const [d,limit] of [[32,117],[54,168],[85,223]]){
      for(const extra of [0,1]){
        fresh(d);
        if(above){P.onG=false;P.z=74}
        padKey('KeyU',true);tick(30);
        A.y=P.y-limit-extra;
        for(let n=0;n<100&&!P.hit;n++)tick(1);
        padKey('KeyU',false);
        check(P.hit&&P.contact===(extra===0),'locked charge range '+[d,limit,extra,above])
      }
    }
    // Inspect real rig contacts with hit-stop active. A descending kick
    // must land on the fighter, and a rising pursuit must clear the floor.
    for(const form of ['above','below'])for(let v=0;v<3;v++){
      fresh(32);
      P.rotations={[form]:v};P.pursuits={[form]:v};
      const jumper=form==='above'?P:A;
      jumper.z=form==='above'?74:38;jumper.onG=false;
      for(let i=0;i<10;i++)syncFighters(i/60,1/60);
      tap('KeyJ');
      let landed=0;
      for(let i=0;i<220&&landed<6;i++){
        advancePlay(1/60);syncFighters(i/60,1/60);
        if(P.atk<0||!P.contact||P.atkN<=landed)continue;
        const key=moveKey(P),tip=jointAt(models.P,techniques[key].tip);
        check(tip.y<=jointAt(models.A,'head').y+.17&&tip.y>=A.z*K+.06,
          form+' '+key+' strikes at opponent height');
        landed++;
        if(landed<6)tap('KeyJ')
      }
      check(landed===6,form+' six visible contacts '+v)
    }
    const cadence=new Map(),openers=new Set();
    for(const form of [...Object.keys(forms),'counter','parry'])for(const hz of [30,60,120])for(let v=0;v<3;v++){
      fresh(form==='medium'?53:form==='long'?88:32);
      const family=forms[form]?form:'close';
      const chase=(v+[30,60,120].indexOf(hz))%3;
      P.rotations={[form]:v};P.pursuits={[family]:chase};
      const base=form==='counter'?returnMoves:form==='parry'?parryMoves:variations[form][v];
      const expected=[...base.slice(0,3),...continuations[family][chase]];
      if(forms[form])openers.add(expected.slice(0,3).join());
      const frames=[];
      if(form==='above'){P.z=78;P.onG=false}
      if(form==='below'){A.z=38;A.onG=false}
      if(form==='counter')giveCounter(P);
      if(form==='parry')giveCounter(P,.53);
      check(previewMoves(P)===base&&nextName(P)===techniques[base[0]].name,form+' stable preview');
      tap('KeyJ');
      let hits=0,third=0;
      for(let n=0;n<4*hz&&hits<6;n++){
        tick(1,1/hz);
        if(P.atk<0||!P.hit||P.atkN<=hits)continue;
        hits++;
        check(P.contact&&P.impactGap<1.16,form+' reaches hit '+hits+' at '+hz);
        frames.push(n);
        check(moveKey(P)===expected[hits-1],form+' variation '+v+' hit '+hits);
        if(hits<6)check(nextName(P)===techniques[expected[hits]].name,form+' preview after hit '+hits);
        if(hits===3)third=clock;
        if(hits===4){
          check(clock-third>.43,form+' real defensive gap');
          const peer=mk('Peer','#aaa',0,16),lag=NET.lag;
          peer.seen={a:3,c:0,w:0,j:0,d:0};
          NET.lag=.18;puppetPre(peer,rec(P));NET.lag=lag;
          check(moveKey(peer)===expected[3]&&peer.afterFinish&&peer.entryTime===P.entryTime&&peer.atkT<=STR[CHAIN[0]].hitAt*.18,
             form+' peer preserves the approach before contact')
        }
        if(hits<6)tap('KeyJ')
      }
      check(hits===6&&P.st.dmg===46,form+' two full strings at '+hz);
      const key=form+hz,signature=JSON.stringify([frames,P.sta]);
      if(!v)cadence.set(key,signature);
      check(cadence.get(key)===signature,form+' variation preserves hit frames and stamina');
      check(P.pursuits[family]===chase+1&&(!forms[form]||P.rotations[form]===(v+1)%3),
        form+' rotate once per string')
    }
    check(openers.size===15,'fifteen different light strings');
    const pairs=new Set(),pursuits=new Set();
    for(const form of Object.keys(forms)){
      const f={};
      for(let i=0;i<9;i++){
        f.route=nextRoute(f,form,true);
        const chase=nextContinuation(f);
        const moves=[...f.route.slice(0,3),...chase];
        check(new Set(moves).size===6,form+' no move repeated in six hits');
        check(nextContinuation(f,true)===chase,form+' preview matches committed pursuit');
        f.route=chase;
        check(nextContinuation(f)!==chase&&familyOf.get(nextContinuation(f))===form,form+' continued chase');
        pairs.add(moves.join());pursuits.add(chase.join())
      }
      check(f.pursuits[form]===0&&new Set([...continuations[form].flat(),...variations[form].flatMap(r=>r.slice(0,3))]).size===18,
        form+' all eighteen moves distinct across three strings')
    }
    check(pursuits.size===15&&pairs.size===45,'fifteen contextual continuations and all 45 pairings');
    const clocks={};
    for (const [form,distance,expected] of [
      ['close',32,['jab','hook','kick','knee']],
      ['medium',54,['slide','piston','wheel','heel']],
      ['long',66,['fly','backfist','thrust','spear']],
      ['above',48,['dive','chop','stomp','hammer']],
      ['below',48,['rise','instep','flipKick','spiral']]
    ]) {
      function setup() {
        fresh(distance);
        if(form==='above'){P.z=78;P.vz=0;P.onG=false}
        if(form==='below'){A.z=38;A.vz=0;A.onG=false}
      }
      for(const kind of ['chain','tap','charge']) {
        setup();
        const light=kind==='chain',label=form+' '+kind;
        check(nextName(P)===techniques[expected[0]].name &&
          heavyName(P)===techniques[expected[3]].name,label+' preview');
        if(kind==='charge')padKey('KeyU',true);
        else tap(light?'KeyJ':'KeyU');
        const frames=[];
        for(let n=1;n<=140;n++) {
          tick(1);
          if(n===1) {
            const peer=mk('Peer','#aaa',0,16);
            peer.seen={a:0,c:0,w:0,j:0,d:0};
            puppetPre(peer,rec(P));
            check(peer.chainForm===form && moveKey(peer)===expected[light?0:3],label+' peer');
          }
          if(P.atk<0||!P.hit||light&&P.cmbStep<=frames.length)continue;
          check(P.contact && moveKey(P)===expected[light?frames.length:3],label+' contact '+n);
          frames.push(n);
          if(!light||frames.length===3)break;
          tap('KeyJ');
        }
        padKey('KeyU',false);
        check(frames.length===(light?3:1),label+' hit count');
        const signature=JSON.stringify([frames,P.st.dmg,P.sta]);
        clocks[kind]??=signature;
        check(clocks[kind]===signature,label+' timing, damage and stamina '+signature);
      }
      setup();
      tap('KeyJ');tick(105);
      check(P.st.dmg===5 && P.nAtk===1 && P.atk<0,form+' one input gives exactly one strike');
    }
    for(const hz of [30,60,120]) {
      for(const d of [40,41,64,65,78,79,102,103,136,137]) {
        fresh(d);tap('KeyJ');tick(Math.ceil(.21*hz),1/hz);
        check(P.chainForm===(d<=40?'close':d<=64?'medium':'long') &&
          A.hp===(d<=136?A.maxHp-5:A.maxHp),'entry boundary '+d+' at '+hz+' Hz');
      }
    }
    fresh(73,1);
    tap('KeyJ');tick(18);
    check(A.st.blocks===1 && A.hp===A.maxHp,'guard catches the flying kick');
    fresh(73);
    nextStrike(A,'l');tick(10);P.ctl.dash=true;tick(14);
    check(P.hp===P.maxHp && A.whiff && P.evd>0,'step dodges a committed flying kick');
    fresh(32);
    A.z=78;A.onG=false;A.vz=0;
    tap('KeyJ');tick(17);
    check(P.chainForm==='below' && P.whiff && A.hp===A.maxHp,'a high jump clears the rising fist');
  }

  // The flash confirms a parry, the afterimage marks the start of a dodge,
  // and only an actual evade adds the crescents. All effects must expire.
  if(exchanges()&&!RM){
    const cues=geo=>shocks.filter(s=>s.m.geometry===geo).length;
    fresh(32,1);
    tap('KeyJ');tick(16);
    check(A.st.blocks===1 && !cues(parryGlint),'a held guard does not flash');
    fresh();
    nextStrike(A,'l');tick(18);keys.KeyK=true;tick(1);
    check(P.st.blocks===1 && cues(parryGlint)===1,'melee parry glint');
    fresh();
    syncFighters(0,1/60);
    nextStrike(A,'l');tick(10);P.ctl.dash=true;tick(1);
    syncFighters(.1,1/60);syncFighters(.12,1/60);
    check(ghosts.length===1 && !cues(evadeArc),'one starting silhouette before contact');
    tick(11);
    check(cues(evadeArc)===1 && P.st.dodges===1,'teal arcs after a clean slip');
    dodged(P);
    check(cues(evadeArc)===1,'no repeated flashes in a volley');
    fx(.6);
    check(!ghosts.length && !cues(evadeArc),'dodge cues expire');
  }

  // Exercise the rendered skeleton. Verify which limb leads, the inversion
  // on the cartwheel, and that both hands actually extend for the palm.
  if(exchanges()){
    const bone=name=>models.P.bones['DEF-'+name].getWorldPosition(new THREE.Vector3());
    for(const [d,side] of [[54,'footL'],[73,'footR']]){
      fresh(d);
      for(let i=0;i<18;i++)syncFighters(i/60,1/60);
      tap('KeyJ');
      let count=0;
      for(let n=0;n<100;n++){
        tick(2);hitstop=0;syncFighters(clock,1/60);
        if(P.atk<0||!P.contact||P.cmbStep===count)continue;
        count++;
        if(count===1)check(techniques[moveKey(P)].tip===side,'opening foot at '+d);
        if(count<3){tap('KeyJ');continue}
        if(d===54)check(bone('head').y<bone('hips').y && bone('handL').y<.24,
          'a planted hand and inverted torso on the cartwheel');
        else check(['handL','handR'].every(k=>bone(k).z<models.P.root.position.z-.46),
          'both hands drive the long finisher');
        break
      }
      check(count===3,'all three contacts animated at '+d);
    }
  }

  // Read live altitude throughout the exchange, including between presses.
  if(exchanges()){
    for(const hz of [30,60,120]){
      for(const form of ['above','below','guard']){
        fresh(46,form==='guard'?1:0);
        const fromBelow=form==='below',jumper=fromBelow?A:P;
        jumper.onG=false;jumper.z=fromBelow?38:77;jumper.vz=0;
        tap('KeyJ');
        const contacts=[];
        let landed=false,top=0,intermediate=0;
        for(let i=0;i<hz*1.8;i++){
          tick(1,1/hz);
          if(contacts.length>0){
            if(P.onG||fromBelow&&A.onG)landed=true;
            top=Math.max(top,A.z);
            intermediate=Math.max(intermediate,P.z);
          }
          if(!P.contact||P.atk<0||P.cmbStep<=contacts.length)continue;
          contacts.push([Math.round(P.z),Math.round(A.z)]);
          check(!P.onG && P.vz>0 && (!fromBelow||A.vz>0),form+' has upward impulse at hit '+contacts.length);
          if(contacts.length===3)break;
          tap('KeyJ')
        }
        const label=form+' '+hz+' Hz '+JSON.stringify(contacts);
        check(!landed && contacts.length===3,'three uninterrupted airborne contacts '+label);
        if(fromBelow){
          check(contacts[1][1]>contacts[0][1]+12 && contacts[2][1]>contacts[1][1]+12,
            'each hit carries the opponent higher '+label);
          check(contacts[2][0]>55 && top>70,'attacker follows launch '+label);
        }else check(intermediate>25,'attacker springs away '+label);
        check(form==='guard'?A.st.blocks===3 && A.hp===A.maxHp:P.st.dmg===23,'guard and damage '+label);
        tick(hz*2,1/hz);
        check(P.onG&&A.onG&&!A.juggled,'gravity and guard reset '+label);
      }
    }
    fresh(46,1);
    P.z=78;P.onG=false;tap('KeyJ');tick(15);
    check(P.rebound && P.vz>0 && A.hp===A.maxHp,'one blocked dive rebounds');
    tick(95);
    check(P.onG && P.nAtk===1,'rebound alone never queues a move');
    fresh(95);
    P.z=78;P.onG=false;tap('KeyJ');tick(16);
    check(!P.rebound&&P.whiff&&P.vz<0,'missed dive keeps falling');
    fresh(46);
    A.z=78;A.onG=false;nextStrike(A,'l');tick(14);keys.KeyK=true;tick(8);
    check(P.st.blocks===1 && !A.rebound && A.stun>0,'a parry ends the dive');
    for(const action of ['guard','parry','dash']){
      fresh(42);
      P.z=42;P.onG=false;
      nextStrike(A,'l');
      for(let n=0;n<40&&!A.hit;n++)tick(1);
      check(P.juggled===1&&P.hp===P.maxHp-5,'first hit launches '+action);
      A.ctl.punch=true;
      let acted=false;
      for(let n=0;n<100;n++){
        if(action==='guard')keys.KeyK=true;
        if(!acted&&A.cmbStep===2&&A.atkT>.10){
          if(action==='parry')keys.KeyK=true;
          if(action==='dash')P.ctl.dash=true;
          acted=true
        }
        tick(1);
        if(P.st.blocks||A.whiff||P.hp<P.maxHp-5)break;
      }
      check(acted&&P.hp===P.maxHp-5&&P.z>0,'aerial escape '+action+' '+[P.hp,P.z,A.cmbStep]);
      if(action==='parry')check(A.stun>0,'aerial parry interrupts');
      if(action==='guard')check(A.blocked&&!A.stun,'aerial guard stops relaunch');
      if(action==='dash')check(A.whiff,'air dash escapes the second hit')
    }
  }

  if(exchanges()){
    for(const form of ['above','below']){
      startHorde();spawnWave();hz.next=0;
      const partner=foes[0];
      partner.x=P.x;partner.y=P.y-48;
      partner.stun=3;partner.hp=100;
      lockOn=true;tgt=partner;
      const jumper=form==='above'?P:partner;
      jumper.z=form==='above'?77:38;jumper.onG=false;jumper.vz=0;
      tap('KeyJ');
      const points=[];
      for(let i=0;i<185;i++){
        tick(1);
        if(P.atk<0||!P.hit||P.cmbStep<=points.length)continue;
        points.push([P.chainForm,Math.round(P.z),Math.round(partner.z),partner.hp]);
        if(points.length===3)break;
        tap('KeyJ');
      }
      check(points.length===3&&partner.hp===77&&points.every(a=>a[0]===form),
        'Survival aerial string '+form+' '+JSON.stringify(points));
      check(form==='above'?points.every(a=>a[1]>0):points[2][2]>points[1][2],
        'Survival height '+form+' '+JSON.stringify(points))
    }
  }
  // Same player inputs, with terrain and autonomous decisions isolated.
  // Keep the real mode update, fighter separation, impact and combo code.
  if(exchanges()){
    function setup(kind,d=54){
      if(kind==='arena')fresh(d);
      if(kind==='horde'){startHorde();spawnWave();hz.next=0}
      if(kind==='boss'){startBoss();for(const f of allies)f.stun=10}
      if(kind==='royale')startRoyale();
      solids=[];introT=0;
      const other=mode==='arena'?A:mode==='boss'?boss:foes[0];
      Object.assign(P,{x:0,y:0,z:0,plat:null,face:-Math.PI/2,onG:true});
      Object.assign(other,{x:0,y:-d-((other.rad||FR)-FR),stun:5});
      for(const e of foes)e.stun=5;
      if(multi()){tgt=other;lockOn=true}
      return other
    }
    const examples={};
    for(const kind of ['arena','horde','boss','royale']){
      let other=setup(kind,240);
      P.ctl.mx=1;
      for(let n=0;n<120;n++)upd(P,other,1/120,true);
      check(Math.abs(P.vx-201)<.1,kind+' shared sprint '+P.vx);
      P.ctl.jump=true;upd(P,other,1/120,true);P.ctl.jump=false;
      let peak=0;
      for(let n=0;n<80;n++){upd(P,other,1/120,true);peak=Math.max(peak,P.z)}
      check(peak>77&&peak<81,kind+' shared jump '+peak);
      other=setup(kind,36);
      tap('ShiftLeft');tick(1);
      check(P.stepDirX===0&&P.stepDirY===0&&P.response?.kind==='slip'&&!counterReady(P),kind+' stationary neutral slip');
      other=setup(kind);
      keys.KeyD=true;tap('ShiftLeft');tick(1);keys.KeyD=false;
      check(P.dashT===STEP_TIME&&P.dashCd===.4&&P.evd===STEP_EVADE&&P.sta===89,kind+' shared step');
      for(const [form,d] of [['close',32],['medium',54],['long',72],['above',48],['below',48],['heavy',144]]){
        if(kind==='boss'&&form==='below')continue; // immune to launches
        other=setup(kind,d);
        if(form==='above'){P.z=77;P.onG=false}
        if(form==='below'){other.z=38;other.onG=false}
        const heavy=form==='heavy';
        if(heavy)padKey('KeyU',true);else tap('KeyJ');
        const hits=[];
        for(let n=0;n<145;n++){
          tick(1);
          if(!P.contact||P.atk<0||!heavy&&P.cmbStep<=hits.length)continue;
          syncFighters(clock,1/60);
          hits.push([n,moveKey(P),P.st.dmg,Math.round(P.sta)]);
          if(heavy||hits.length===3)break;
          tap('KeyJ');
        }
        padKey('KeyU',false);
        const trace=JSON.stringify(hits);
        examples[form]??=trace;
        check(hits.length===(heavy?1:3)&&examples[form]===trace,kind+' '+form+' '+trace+' vs '+examples[form]);
      }
    }
    for(const locked of [false,true]){
      const attacker=setup('horde',36);
      attacker.stun=0;attacker.face=Math.PI/2;
      startAtk(attacker,GA);
      attacker.atkT=ATK[GA].hitAt-.08;
      lockOn=locked;tgt=locked?foes[1]:null;
      tap('ShiftLeft');tick(1);
      check(P.response?.kind==='lean'&&P.stepDirX===0&&P.stepDirY===0,
        'neutral dodge reads incoming grunt with alternate lock '+locked);
      tick(13);
      check(P.hp===P.maxHp&&P.st.dodges===1&&counterReady(P),'counter off an untargeted swing '+locked);
    }
    fresh();
  }

  // Reproduce an aerial dash back into close combat. Run the real camera
  // and animation code without drawing the whole scene for every test frame.
  fresh(170);
  const draw = renderer.render;
  renderer.render = () => cam.updateMatrixWorld();
  let visible = true;
  try {
    keys.KeyA = true;
    tap('Space');
    for (let i=0; i<26; i++) {
      if (i === 10) {
        keys.KeyA = false;
        keys.KeyW = true;
      }
      if (i === 18) tap('ShiftLeft');
      tick(4);
      render(i/30, 1/30);
      if (P.onG) continue;
      for (const fighter of [P,A]) {
        for (const height of [0,1.88]) {
          const pt = new THREE.Vector3(fighter.x*K, fighter.z*K+height, fighter.y*K).project(cam);
          visible &&= Math.abs(pt.x) < .85 && Math.abs(pt.y) < .77 && pt.z < 1;
        }
      }
    }
    check(P.dashN === 1 && visible, 'both fighters stay visible during jump and air dash');
  } finally {
    renderer.render = draw;
  }

  // A grounded retreat just after the kick used to lose the near fighter.
  // Check the actual rig on the same frame as the camera, including both
  // players stepping apart, the knockout hold and a narrow window.
  const savedAspect=cam.aspect,savedDistance=CAMD;
  renderer.render=()=>cam.updateMatrixWorld();
  try{
    for(const hz of [24,36,60,120])for(const both of [false,true]){
      fresh(88);
      cam.aspect=both?4/3:16/9;
      CAMD=both?.65:1;
      cam.updateProjectionMatrix();
      render(0,1/hz);
      let edge=0,vertical=0,gap=0;
      for(let i=0;i<Math.ceil(hz*.32);i++){
        keys.KeyS=i===0;
        if(!i)tap('ShiftLeft');
        const steps=Math.ceil(90/hz),dt=1/(hz*steps);
        for(let j=0;j<steps;j++){
          if(both){
            A.ctl.my=-1;
            if(!i&&!j)A.ctl.dash=true;
            readMovement(P.ctl);
            upd(P,A,dt,true);upd(A,P,dt,true);
            P.ctl.dash=A.ctl.dash=false;
          }else tick(1,dt);
        }
        gap=Math.max(gap,Math.hypot(P.x-A.x,P.y-A.y));
        render(i/hz,1/hz);
        for(const m of [models.P,models.A]){
          for(const bone of ['head','hips','handL','handR','toeL','toeR']){
            const point=m.bones['DEF-'+bone].getWorldPosition(new THREE.Vector3()).project(cam);
            edge=Math.max(edge,Math.abs(point.x));
            vertical=Math.max(vertical,Math.abs(point.y));
          }
        }
      }
      check(gap>(both?185:140) && edge<.86 && vertical<.79,
        'grounded retreat '+hz+' Hz both='+both+' gap='+gap+' bounds='+edge+','+vertical);
      koT=.8;A.hp=0;P.y=145;A.y=-145;
      render(.4,1/hz);
      check([P,A].every(f=>Math.abs(new THREE.Vector3(f.x*K,.9,f.y*K).project(cam).x)<.85),
        'both fighters visible through KO at '+hz+' Hz');
    }
  }finally{
    renderer.render=draw;keys.KeyS=false;CAMD=savedDistance;
    cam.aspect=savedAspect;cam.updateProjectionMatrix();
  }

  fresh();tick(1);
  for (let i = 0; i < 180; i++) syncModel(models.P, P, A, i/60, 1/60);
  const height = models.P.bones['DEF-head'].getWorldPosition(new THREE.Vector3()).y;
  check(height>1.28&&height<1.75&&models.P.key==='guard'&&models.P.stw>.99,'ready at point blank '+height);
  check(Math.abs(basePose(P,0,0,0,0).e0)>1,'fallback also raises hands');
  keys.KeyK=true;
  tick(2);
  for(let n=0;n<18;n++)syncModel(models.P,P,A,n/60,1/60);
  check(P.guard&&models.P.stw>.9,'explicit guard still uses the stance');
  keys.KeyK=false;
  tick(2);
  keys.KeyD = true;
  tick(16);
  syncModel(models.P, P, A, 3.15, .016);
  check(P.x>0&&models.P.key==='guard'&&!P.guard,'strafe with hands raised');
  for(let n=0;n<30;n++)syncModel(models.P,P,A,n/60,1/60);
  check(Math.cos(P.yaw+P.face-Math.PI/2)>.98&&models.P.stw>.99&&models.P.rush<.01,'torso stays on target while strafing');
  for(const amount of [.2,.45,1]){
    const speeds=[];
    for(const gap of [32,100,260]){
      fresh(gap);
      padMove=[0,-amount];
      tick(22);
      padMove=null;
      speeds.push(P.vy);
      check(stanceOn(P)===(gap===32)&&lockOn&&!P.guard,'back away without blocking');
      if(gap===32){
        for(let i=0;i<24;i++)syncModel(models.P,P,A,i/60,1/60);
        check(P.vy>0&&Math.cos(P.yaw-Math.PI)>.98,'backpedal facing the opponent');
      }
    }
    check(Math.max(...speeds)-Math.min(...speeds)<.01,'equal run speed independent of distance '+amount);
  }
  startHorde();
  spawnWave();
  const nearby=foes[0];nearby.x=P.x;nearby.y=P.y-55;tgt=nearby;lockOn=true;
  P.ctl.mx=1;
  for(let n=0;n<25;n++)upd(P,nearby,1/120,true);
  check(P.vx>MOVE*.85&&stanceOn(P)&&!P.guard,'group lock allows a full stride');
  fresh(110);
  queue(P, 'fire');
  P.ctl.cast = true;
  tick(50);
  check(proj.length === 1 && P.mana === 100, 'practice cast');
  style = 'melee';
  for (const difficulty of ['easy', 'normal', 'hard']) {
    diff = difficulty;
    start();
    introT = 0;
    tick(480);
    check(P.hp < P.maxHp && !A.nCast, 'sparring pressure on ' + diff);
  }
  for (const [fn, expected] of [[startBoss,'boss'],[startHorde,'horde']]) {
    fn();
    if(expected==='boss'){
      check(boss.hp===750 && boss.hpLag===750 && boss.maxHp===750, 'Colossus starts with 750 HP');
      check([P,...allies].every(f=>f.hp===150 && f.maxHp===150),'boss party starts at full fighter health');
    }
    introT = 0;
    tick(10);
    drawHUD();
    check(mode === expected && P.hp > 0, expected + ' starts');
    padKey('KeyC', true);
    tick(30);
    drawHUD();
    check(P.recharging, expected + ' supports charging');
    padKey('KeyC', false);
  }
  check(P.hp===150, 'survival starts at full health');
  spawnWave();hz.next=0;
  check(foes.every(f=>f.hp===30 && f.maxHp===30),'survival grunts keep their health');
  P.hp=139;for(const f of foes)f.hp=0;
  hordeUpdate(1/60);
  check(P.hp===150, 'wave recovery caps at fighter health');
  // Spell contacts. The left/right assignment and the update cadence
  // must not decide whether a physically overlapping spell reacts.
  function exchange(a,b,hz,d=240) {
    fresh(d);gOn=true;sgCool=1.6;
    for (const [f,k] of [[P,a],[A,b]]) {
      f.mana=100;
      f.q=S[k].els.slice();
      f.ctl.cast=true;
    }
    let feed=0,steam=0,wet=false,charged=false;
    for (let i=0;i<hz*3.5;i++) {
      tick(1,1/hz);
      for (const h of heavies) {
        feed=Math.max(feed,h.feed||0);
        charged ||= !!h.charged;
      }
      steam=Math.max(steam,fields.filter(z=>z.k==='steam').length);
      wet ||= G.water.some(v=>v>.1);
    }
    return {feed,steam,wet,charged};
  }
  for (const hz of [24,30,60,120]) for (const swap of [false,true]) {
    const run=(a,b)=>exchange(swap?b:a,swap?a:b,hz);
    const left=()=>swap?A:P, right=()=>swap?P:A;
    let report=run('air+fire','air+air');
    check(report.feed===3&&right().st.dmg===0,'air bullets feed instead of passing '+hz+' '+swap);
    check(left().st.dmg>10,'boost increases direct damage '+hz+' '+swap);
    report=run('air+fire','water+water');
    check(report.steam===1&&!report.wet,'tornado and wave turn into one steam field '+hz+' '+swap);
    check(P.st.dmg+A.st.dmg===0,'cancelled wave cannot hit or crash');
    report=run('water+water','lightning');
    check(report.charged&&report.wet,'bolt charges a moving wave '+hz+' '+swap);
    check(left().st.dmg===27&&right().st.dmg===0,'charged crash adds eight exactly once');
  }
  fresh(240);gOn=true;
  castSpell(P,A,S['water+water']);
  const movingWave=heavies[0];
  castSpell(P,A,S.lightning);
  movingSpellContacts(1/60);
  check(movingWave.charged&&proj[0].dead,'same owner can charge a wave');
  fresh(240);gOn=true;
  castSpell(P,A,S['air+fire']);
  const funnel=heavies[0];
  for(let n=0;n<5;n++){
    castSpell(A,P,S['air+air']);heavyUpdate(1/60);
    const shot=proj.at(-1);
    shot.x=funnel.x;shot.y=funnel.y;shot.h=250;
    movingSpellContacts(1/60);
    check(!shot.dead,'a high shot passes above the tornado');
    shot.h=30;movingSpellContacts(1/60);movingSpellContacts(1/60);
    check(shot.dead&&funnel.feed===Math.min(3,n+1),'each bullet consumed once, even at the cap');
  }
  for (const [zone,tile] of [['mud','mud'],['ice','ice'],['magma','fire']]){
    fresh();gOn=true;
    addField(zone,0,0);
    check(fields.length===0&&gAt(tile,0,0)>.3,'one ground representation for '+zone);
    if(zone==='mud') {
      gAdd('charge',0,0,20,1);
      check(gAt('charge',0,0)>.5,'mud from quicksand conducts');
    }
    if(zone==='ice'||zone==='magma'){
      const sp=zone==='ice'?S.fire:S.water,base=gAt(tile,0,0);
      residue([{sp,els:sp.els,dmg:sp.dmg,r:sp.r}],0,0);
      for(let step=0;step<5;step++)gStep(1/30);
      check(gAt(tile,0,0)<base-.05,'basic hit reacts with '+zone);
    }
    gClear();gOn=false;addField(zone,0,0);
    check(fields.length===1&&fields[0].k===zone,'retain fallback outside the grid '+zone);
  }
  for (const sp of [S.fire,S.water]) {
    fresh();gOn=true;
    residue([{sp,els:sp.els,dmg:sp.dmg,r:sp.r}],0,0);
    check(gAt(sp.key,0,0)>0&&gAt(sp.key,45,0)===0,'basic impact is localized '+sp.key);
  }
  // Verify the entire shot-to-wall path with normal movement and cleanup.
  function singleWall(el,swap=false,hz=60) {
    fresh(240);
    const [caster,guard]=swap?[A,P]:[P,A];
    guard.q=[el];guard.mana=100;raiseWall(guard);
    const wall=walls[0];
    tick(Math.ceil(.25*hz),1/hz);
    castSpell(caster,guard,S['fire+fire']);
    const meteor=proj[0];
    tick(Math.ceil(1.3*hz),1/hz);
    check(!proj.includes(meteor),'Meteor removed against '+el);
    return {caster,guard,wall,meteor};
  }
  for(const hz of [24,60,120]) for(const swap of [false,true]){
    let {caster,guard,wall,meteor}=singleWall('water',swap,hz);
    check(wall.gone&&wall.quiet&&!meteor.blasted&&fields.filter(z=>z.k==='steam').length===1,'Water cancels Meteor exactly once');
    check(!G.fire.some(Boolean)&&!G.water.some(Boolean)&&caster.st.dmg===0,'no fire, wall residue or scald damage');
    ({caster,guard,wall,meteor}=singleWall('earth',swap,hz));
    check(meteor.blasted&&wall.hp===WALL.earth.hp-14&&wall.hp>0,'stone absorbs one blast');
    check(caster.st.dmg===0&&!guard.burn&&!guard.floorBurn&&!guard.stun,'Earth shields defender');
    check(G.fire.some(Boolean)&&!G.fire.some((v,i)=>v>0&&wLoc(wall,(i%GN+.5)*GC-GH,(Math.floor(i/GN)+.5)*GC-GH)[0]<0),'stone clips burning ground');
    for(const el of ['lightning','fire']){
      ({caster,guard,wall,meteor}=singleWall(el,swap,hz));
      check(meteor.blasted&&caster.st.dmg>0&&caster.st.dmg<=20&&wall.hp===WALL[el].hp-14,'one radial impact through '+el);
      check(G.fire.some(Boolean),'explosion creates fire against '+el);
    }
    ({caster,guard,wall,meteor}=singleWall('air',swap,hz));
    check(meteor.fanned&&meteor.blasted&&meteor.dmg===27&&caster.st.dmg>0,'air feeds and passes Meteor');
  }
  fresh(240);
  A.q=['earth'];A.mana=100;raiseWall(A);tick(30);
  const stone=walls[0];
  castSpell(P,A,S['fire+fire']);
  const incoming=proj[0];
  incoming.x=stone.x;incoming.y=stone.y+16;
  A.x=stone.x;A.y=stone.y+52;
  wallVsSpell(stone,incoming);
  const damage=P.st.dmg;
  fireBlast(incoming);
  check(damage>0&&P.st.dmg===damage,'Earth still exposes the incoming side and blast is idempotent');
  fresh(240);
  castSpell(P,A,S['fire+fire']);const expired=proj[0];expired.life=.001;tick(2);
  check(!expired.blasted&&!G.fire.some(Boolean),'expired Meteor dissipates');
  fresh(240);
  castSpell(P,A,S['fire+fire']);const sinking=proj[0];sinking.h=3;tick(2);
  check(sinking.blasted&&G.fire.some(Boolean),'Meteor detonates at ground contact');
  for(const swap of [false,true]){
    const cast=(a,b,d)=>exchange(swap?b:a,swap?a:b,60,d);
    const left=()=>swap?A:P,right=()=>swap?P:A;
    for(const d of [130,240,360]){
      cast('fire','air+air',d);
      check(Math.abs(left().st.dmg-20.689)<.01&&right().st.dmg===0,'one Fire amplification per volley');
    }
    for(const key of ['fire','air']){
      const r=cast('air+fire',key,240);
      check(r.feed===1&&right().st.dmg===0,'ordinary shot feeds tornado '+key);
    }
    for(const key of ['fire','water','air','lightning','earth']){
      cast('air+earth',key,240);
      check(right().st.dmg===0,'Sandstorm neutralizes '+key+' in either order');
    }
    for(const d of [130,240]){
      cast('fire+fire','air+earth',d);
      check(left().st.dmg>0&&left().st.dmg<=12,'Sandstorm weakens a released Meteor');
    }
    cast('fire+fire','water',240);
    check(!G.fire.some(Boolean)&&left().st.dmg===0,'Meteor and Water cancellation leaves no fire');
    cast('water+water','fire+fire',240);
    check(left().st.dmg===9.5&&right().st.dmg===0&&!G.fire.some(Boolean),'wave loses half its damage extinguishing Meteor');
  }
  fresh(140);
  castSpell(P,A,S['fire+fire']);const intercepted=proj[0];
  castSpell(A,P,S['lightning+lightning']);tick(35);
  check(intercepted.blasted&&intercepted.dead,'Discharge detonates Meteor');
  function pit(){
    fresh(180);
    castSpell(P,A,S['earth+water']);const h=heavies[0];tick(30);
    check(h.erupt&&gAt('mud',h.x,h.y)>.3,'active pit has conductive mud');
    return h;
  }
  let pitZone=pit();
  for(let i=0;i<5;i++)gAdd('water',pitZone.x,pitZone.y,24,.8,A);
  check(pitZone.life===4.6,'pit extension capped');
  gAdd('fire',pitZone.x,pitZone.y,24,.32,A);tick(290);
  check(pitZone.dead&&gAt('mud',pitZone.x,pitZone.y)===0,'heat dries the active pit early');
  pitZone=pit();
  gEarth(pitZone.x,pitZone.y,30,1,A);
  check(pitZone.dead&&!G.mud.some(Boolean),'Earth hardens pit');
  pitZone=pit();
  addField('ice',pitZone.x,pitZone.y,A);
  check(pitZone.dead&&!G.mud.some(Boolean)&&G.ice.some(Boolean),'Glacier freezes pit');
  pitZone=pit();
  gAdd('charge',A.x,A.y,60,1.3,P);
  let hp=A.hp;gFeel(A,.1);const activeLoss=hp-A.hp;
  killH(pitZone);hp=A.hp;gFeel(A,.1);
  check(activeLoss>0&&Math.abs(hp-A.hp-activeLoss*2)<.001,'half shock while pulled');
  function exposure(kind,own,big=false){
    fresh(160);
    A.x=A.y=0;A.boss=big;
    if(kind==='charge')gAdd('water',0,0,60,1,P);
    gAdd(kind,0,0,60,1,own?A:P);
    const sm=gFeel(A,.1).sm;
    return kind==='mud'?1-sm:A.maxHp-A.hp;
  }
  for(const [k,factor] of [['fire',.25],['charge',.5],['mud',.5]]){
    const other=exposure(k,false);
    check(other>0&&Math.abs(exposure(k,true)-other*factor)<.001,'caster terrain scaling '+k);
    if(k!=='mud')check(Math.abs(exposure(k,false,true)-other*.5)<.001,'reduced boss exposure '+k);
  }
  for(const key of ['lightning+lightning','air+lightning','lightning+water']){
    fresh(120);gAdd('water',0,0,150,.7,P);
    castSpell(P,A,S[key]);
    castSpell(A,P,S['water+water']);const w=heavies.find(h=>h.k==='wave');
    w.spd=0;w.d=120;w.x=A.x;w.y=A.y;
    tick(120);
    check(w.charged&&G.charge.some(Boolean),'wet ground and moving wave conduct '+key);
  }
  fresh(180);castSpell(P,A,S['water+water']);
  const dryWave=heavies[0];
  electricContact(A,dryWave.x,dryWave.y,200,8,10);
  check(!dryWave.charged&&!G.charge.some(Boolean),'high bolt misses wave and dry ground');
  startBoss();
  gAdd('mud',550,0,64,1,P);gAdd('charge',550,0,30,1,A);
  check(gOn&&gAt('charge',550,0)>.1&&gPlane.position.y>.05,'full grove has visible terrain');
  fresh();check(gOn&&!G.fire.some(Boolean)&&gCell(550,0)<0,'normal arena restored after mode changes');
  return passed;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const src = fs.readFileSync(path.join(root,'index.html'),'utf8');
    const point = src.lastIndexOf('requestAnimationFrame(frame);');
    assert.ok(point > 0);
    const html = src.slice(0,point) + 'window.ready = () => models.P.rig; window.exercise = ' +
      exercise.toString() + ';' + src.slice(point+'requestAnimationFrame(frame);'.length);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://arena.test') return route.abort();
      if (url.pathname === '/') return route.fulfill({body:html,contentType:'text/html'});
      return route.fulfill({path:path.join(root,url.pathname)});
    });
    await page.goto('http://arena.test/'+(process.argv.includes('--ce')?'?combat=ce':''));
    await page.waitForFunction(() => window.ready?.());
    const count = await page.evaluate(() => window.exercise());
    assert.deepEqual(errors, []);
    console.log(count + ' combat and mode checks passed');
  } finally {
    await browser.close();
  }
}
main().catch(error => {console.error(error); process.exitCode = 1});
