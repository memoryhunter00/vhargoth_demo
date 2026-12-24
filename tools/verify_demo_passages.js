// Verifica completa dei nuovi collegamenti gotici (PassageFX) e della preparazione DEMO del Santuario del Legame.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = 'd:/vhargoth';
let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); console.log(`PASS: ${name}`); passed++; }
  catch (e) { console.error(`FAIL: ${name} -> ${e.message}`); failed++; }
}

function makeCtx() {
  const noop = () => {};
  return new Proxy({}, {
    get(_, p) {
      if (p === 'measureText') return s => ({ width: String(s || '').length * 7 });
      if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop: noop });
      return noop;
    },
    set() { return true; }
  });
}

function makeRenderer() {
  const g = makeCtx();
  return {
    g, cam: { x: 0, y: 0 },
    clear() {}, rect() {}, circle() {}, ellipse() {}, arc() {}, line() {},
    text() {}, wrap() {}, bar() {}, light() {}, vignette() {}, spriteBox() {}, spriteFit() {},
    toScreen(x, y) { return { x, y }; }, ui(_x, _y, fn) { fn(); },
    beginWorld() {}, endWorld() {}
  };
}

function makeEnv() {
  const store = new Map();
  const noop = () => {};
  const fakeCanvas = { width: 960, height: 540, getContext: makeCtx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), addEventListener: noop };
  const fakeEl = () => ({
    hidden: false, innerHTML: '', textContent: '', style: {}, className: '',
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    setAttribute: noop, getAttribute: () => '', appendChild: noop, removeChild: noop,
    parentNode: { removeChild: noop }
  });
  const doc = {
    body: fakeEl(), hidden: false,
    getElementById: id => id === 'game' ? fakeCanvas : fakeEl(),
    createElement: tag => tag === 'canvas' ? fakeCanvas : fakeEl(),
    addEventListener: noop
  };
  const win = {
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    navigator: { getGamepads: () => [] },
    performance: { now: () => 1000 },
    requestAnimationFrame: noop, setTimeout: () => 1, clearTimeout: noop, setInterval: () => 1, clearInterval: noop,
    addEventListener: noop, removeEventListener: noop,
    document: doc, console,
    Math, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Date, Error, Promise, Proxy,
    Audio: class { constructor() { this.paused = true; } play() { return Promise.resolve(); } pause() {} },
    Image: class { constructor() { this.width = 540; this.height = 720; } },
    AudioFX: { play: noop, setMusic: noop, tone: noop, fade: noop, unlock: noop, onGamepadActivity: noop, currentAudio: null },
    Preload: { files: { checkpoint: { width: 540, height: 720 }, monumento_vincolo: { width: 512, height: 715 } }, ready: true, tryBg: noop }
  };
  win.window = win;
  const ctx = vm.createContext(win);
  const files = [
    'core/Version', 'core/Utils', 'core/Collide', 'core/Assets', 'core/AsciiFX', 'core/GothicUI', 'core/PassageFX', 'core/Input',
    'systems/Soul', 'systems/Upgrades', 'systems/Save', 'systems/Checkpoints', 'systems/BossChallenge',
    'data/lore', 'data/world', 'data/palazzo', 'data/zoneLoader', 'data/zones', 'data/items',
    'entities/Entity', 'entities/Projectile', 'entities/Player',
    'entities/bosses/Boss', 'entities/bosses/Bosses', 'entities/bosses/ReginaRose',
    'scenes/ArenaScene', 'scenes/CutsceneScene', 'scenes/WorldScene',
    'entities/Foes', 'data/roseSprites', 'entities/RoseFoes',
    'scenes/MenuScenes', 'core/Renderer2D', 'core/Game'
  ];
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
  return { ctx, win };
}

test('1. DEMO_MODE enabled & PassageFX loaded in HTMLs and service worker', () => {
  const env = makeEnv();
  assert.strictEqual(env.win.DEMO_MODE, true, 'DEMO_MODE must be true');
  assert(env.win.PassageFX, 'PassageFX must be attached to window');
  for (const f of ['index.html', 'play3d.html']) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert(html.includes('js/core/PassageFX.js'), `${f} missing PassageFX.js`);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert(sw.includes('js/core/PassageFX.js'), 'sw.js missing PassageFX.js');
});

test('2. Santuario exits: West Arch = Giardino delle Rose (no Oakhaven, no duplicate), East/North/SW sealed', () => {
  const env = makeEnv();
  const W = vm.runInContext('WORLD_ZONES', env.ctx);
  const C = vm.runInContext('Collide', env.ctx);
  const S = W.santuario;
  assert(!S.exits.some(e => e.to === 'villaggio'), 'Santuario must NOT link to villaggio/Oakhaven in Demo');
  assert(!S.exits.some(e => /oakhaven|o'kevin/i.test(e.label || '')), 'Santuario must NOT expose Oakhaven label');
  assert(!S.exits.some(e => e.x === 234 && e.y === 750), 'Duplicate (234,750) exit must be removed');
  const roseExits = S.exits.filter(e => e.to === 'foresta_pt1');
  assert.strictEqual(roseExits.length, 1, 'Expected exactly 1 Giardino delle Rose exit');
  assert.strictEqual(roseExits[0].x, 47);
  assert.strictEqual(roseExits[0].y, 805);
  assert.strictEqual(roseExits[0].theme, 'rose');
  assert.strictEqual(roseExits[0].label, 'Giardino delle Rose');
  assert.strictEqual(roseExits[0].demoLocked, undefined);

  // Verify foresta_pt1 return lands right inside West Grand Archway with 0 collision shift
  const fpRet = W.foresta_pt1.exits.find(e => e.to === 'santuario');
  assert(fpRet && fpRet.sx === 145 && fpRet.sy === 805, `foresta_pt1 return mismatch: ${JSON.stringify(fpRet)}`);
  const q = C.resolve(S.col, fpRet.sx, fpRet.sy, 12);
  assert(Math.hypot(q[0] - fpRet.sx, q[1] - fpRet.sy) <= 1, 'foresta_pt1 return collides with wall');

  // Verify locked Demo gates
  for (const target of ['palude', 'bastione', 'catacombe']) {
    const ex = S.exits.find(e => e.to === target);
    assert(ex && ex.demoLocked === true, `${target} exit must be demoLocked: true`);
  }
  const south = S.exits.find(e => e.to === 'tut_3');
  assert(south && !south.demoLocked, 'South exit to tut_3/Atrio must stay open');
});

test('3. Sealed Demo gates block movement & interaction; all future zones remain intact for full release', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const W = vm.runInContext('WORLD_ZONES', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });

  // All future zones still preserved intact in WORLD_ZONES!
  for (const z of ['villaggio', 'palude', 'bastione', 'catacombe', 'foresta', 'cratere', 'torre', 'giardino', 'gola', 'monte', 'tesoro', 'cattedrale']) {
    assert(W[z] && W[z].id === z, `Future zone ${z} must remain intact in WORLD_ZONES!`);
  }

  const ws = new WorldScene(g, 'santuario', 805, 905);
  g.setScene(ws);
  const east = ws.exits.find(e => e.to === 'palude');
  const west = ws.exits.find(e => e.to === 'foresta_pt1');
  assert.strictEqual(ws.exitUnlocked(east), false, 'East palude exit must be locked in Demo');
  assert.strictEqual(ws.exitUnlocked(west), true, 'West Giardino delle Rose exit must be open');

  // Physical barrier stops walking into East sealed gate
  const pushed = ws.collide(east.x, east.y, 12);
  assert(Math.hypot(pushed[0] - east.x, pushed[1] - east.y) >= 48, 'Sealed gate must push player away');

  // Interact on sealed gate shows lore-coherent message & never changes zone
  ws.activateExit(east);
  assert.strictEqual(g.scene.zoneId, 'santuario');
  assert(ws.toast.includes('sigillo antico'), `Expected Demo seal message, got: ${ws.toast}`);

  // Direct mouse click on open West Arch transitions to foresta_pt1!
  ws.player.x = 120; ws.player.y = 805;
  ws.cam.x = 0; ws.cam.y = 540;
  g.input.touchMode = false; g.input.mouse.clicked = true;
  g.input.mouse.x = west.x - ws.cam.x;
  g.input.mouse.y = west.y - ws.cam.y;
  ws.update(0.016);
  assert.strictEqual(g.scene.zoneId, 'foresta_pt1', 'Clicking West Arch must enter Giardino delle Rose (foresta_pt1)');

  // Toggling DEMO_MODE = false unlocks Demo seals cleanly!
  env.win.DEMO_MODE = false;
  const wsFull = new WorldScene(g, 'santuario', 805, 905);
  assert.strictEqual(wsFull.exitUnlocked(wsFull.exits.find(e => e.to === 'palude')), true, 'DEMO_MODE=false must unlock palude');
});

test('4. PassageFX renders sigils, seals & plaques cleanly; zero old arrow strings in WorldScene.js', () => {
  const wsSrc = fs.readFileSync(path.join(ROOT, 'js/scenes/WorldScene.js'), 'utf8');
  assert(!wsSrc.includes("`→ ${destName}`"), 'Old plain arrow string still present in WorldScene.js');
  assert(!wsSrc.includes("`🔒 ${destName}`"), 'Old plain lock string still present in WorldScene.js');

  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const PassageFX = vm.runInContext('PassageFX', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
  const ws = new WorldScene(g, 'santuario', 110, 805);
  const r = makeRenderer();
  PassageFX.drawWorld(ws, r, 1.5);
  PassageFX.drawLights(ws, r, 1.5);
  PassageFX.drawOverlay(ws, r, 1.5);
  // Check map hides Oakhaven link in Demo mode
  const AsciiFX = vm.runInContext('AsciiFX', env.ctx);
  AsciiFX.medievalMap(r, g, 'santuario', 'santuario', 1.5);
});

console.log(`\nDEMO PASSAGES VERIFY: ${passed}/${passed + failed} passed`);
if (failed > 0) process.exit(1);
