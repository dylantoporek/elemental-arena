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
  for (const [i, move] of STR.entries()) {
    fresh(31);
    startStrike(P, i, 0, false);
    tick(Math.ceil((move.hitAt + .05) * 120));
    check(A.hp === 100 - move.dmg, move.n + ' should connect once');
  }
  fresh(35);
  P.ctl.punch = true;
  tick(15);
  P.ctl.punch = true;
  tick(16);
  check(P.atk === SID['Rear straight'] && P.notice?.label === 'In rhythm', 'timed follow-up');
  tick(18);
  P.ctl.punch = true;
  tick(50);
  check(P.st.combos === 1 && A.hp === 77, 'three-strike chain');

  fresh(32, 1);
  P.ctl.punch = true;
  tick(18);
  check(A.st.blocks === 1 && A.sta < 100 && A.hp === 100, 'block');
  fresh(32, 1);
  P.ctl.alt = keys.KeyU = true;
  tick(85);
  check(A.stun > 0 && !A.guard && A.notice?.label === 'Guard broken', 'charged alternate');

  fresh();
  nextStrike(A, 'l');
  tick(18);
  keys.KeyK = true;
  tick(1);
  check(A.stun > 0 && P.hp === 100 && P.notice?.label === 'Parry', 'guard on contact frame');
  fresh();
  nextStrike(A, 'l');
  tick(10);
  P.ctl.dash = true;
  tick(11);
  check(P.hp === 100 && P.st.dodges === 1, 'backstep');

  fresh();
  P.ctl.punch = true;
  tick(3);
  keys.KeyK = true;
  tick(14);
  check(P.guard && A.hp === 100 && P.notice?.label === 'Feint', 'feint');
  fresh(75);
  P.ctl.punch = true;
  tick(18);
  check(A.hp === 100 && P.whiff, 'jab out of range');
  for (const hz of [30, 60, 90, 144]) {
    fresh(48);
    P.ctl.punch = true;
    tick(Math.ceil(hz*.18), 1/hz);
    check(A.hp === 95 && Math.abs(P.y-5) < .01, 'step consistency at ' + hz + ' Hz');
  }

  fresh();
  for (let i = 0; i < 180; i++) syncModel(models.P, P, A, i/60, 1/60);
  const height = models.P.bones['DEF-head'].getWorldPosition(new THREE.Vector3()).y;
  check(height > 1.28 && height < 1.6, 'guard pose stays upright');
  keys.KeyD = true;
  tick(16);
  syncModel(models.P, P, A, 3.15, .016);
  check(P.x > 0 && Math.cos(P.yaw - Math.PI) > .85, 'strafe facing');
  fresh(110);
  queue(P, 'fire');
  P.ctl.cast = true;
  tick(50);
  check(proj.length === 1 && P.mana < 40, 'spell cast');
  style = 'melee';
  for (const difficulty of ['easy', 'normal', 'hard']) {
    diff = difficulty;
    start();
    introT = 0;
    tick(480);
    check(P.hp < 100 && !A.nCast, 'sparring pressure on ' + diff);
  }
  for (const [fn, expected] of [[startBoss,'boss'],[startParkour,'parkour'],[startHorde,'horde']]) {
    fn();
    introT = 0;
    tick(10);
    drawHUD();
    check(mode === expected && P.hp > 0, expected + ' starts');
  }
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
    await page.goto('http://arena.test/');
    await page.waitForFunction(() => window.ready?.());
    const count = await page.evaluate(() => window.exercise());
    assert.deepEqual(errors, []);
    console.log(count + ' combat and mode checks passed');
  } finally {
    await browser.close();
  }
}
main().catch(error => {console.error(error); process.exitCode = 1});
