// Verifica completa delle due ultime modifiche:
// 1. Rimozione completa dell'Altare della Rosa dall'arena della Regina delle Rose (+ migrazione salvataggi legacy).
// 2. Sequenza cinematografica in 4 fasi del Risveglio dell'Altare del Vincolo + trasformazione di santuario_vivo.jpg e atmosfera.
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

function makeCtx(texts = []) {
  const noop = () => {};
  return new Proxy({}, {
    get(_, p) {
      if (p === 'measureText') return s => ({ width: String(s || '').length * 7 });
      if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop: noop });
      if (p === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (p === 'fillText') return (t) => texts.push(String(t));
      return noop;
    },
    set() { return true; }
  });
}

function makeRenderer(texts = []) {
  const g = makeCtx(texts);
  return {
    g, cam: { x: 0, y: 0 },
    clear() {}, rect() {}, circle() {}, ellipse() {}, arc() {}, line() {},
    text(t) { texts.push(String(t)); }, wrap() {}, bar() {}, light() {}, vignette() {}, sprite() {}, spriteBox() {}, spriteFit() {},
    toScreen(x, y) { return { x, y }; }, ui(_x, _y, fn) { fn(); },
    beginWorld() {}, endWorld() {}
  };
}

function makeEnv() {
  const store = new Map();
  const noop = () => {};
  const fakeCanvas = { width: 960, height: 540, getContext: () => makeCtx(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), addEventListener: noop };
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
  const tones = [];
  const plays = [];
  const win = {
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    navigator: { getGamepads: () => [] },
    performance: { now: () => 1000 },
    requestAnimationFrame: noop, setTimeout: (fn) => { try { fn(); } catch (e) {} return 1; }, clearTimeout: noop, setInterval: () => 1, clearInterval: noop,
    addEventListener: noop, removeEventListener: noop,
    document: doc, console,
    Math, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Date, Error, Promise, Proxy,
    Path2D: class { moveTo() {} quadraticCurveTo() {} },
    Audio: class { constructor() { this.paused = true; } play() { return Promise.resolve(); } pause() {} },
    Image: class { constructor() { this.width = 2560; this.height = 2560; } },
    AudioFX: { play: k => plays.push(k), setMusic: noop, tone: (f) => tones.push(f), fade: noop, unlock: noop, onGamepadActivity: noop, currentAudio: null },
    Preload: { files: { bg_santuario: { width: 2560, height: 2560 }, bg_santuario_vivo: { width: 2560, height: 2560 }, checkpoint: { width: 540, height: 720 }, monumento_vincolo: { width: 512, height: 715 } }, ready: true, tryBg: noop }
  };
  win.window = win;
  const ctx = vm.createContext(win);
  const files = [
    'core/Version', 'core/Utils', 'core/Collide', 'core/Assets', 'core/AsciiFX', 'core/GothicUI',
    'core/Canopy', 'core/EnvFX', 'core/AtmosphereFX', 'core/SanctuaryAwakenFX', 'core/PassageFX', 'core/Input',
    'systems/Soul', 'systems/Upgrades', 'systems/Save', 'systems/Checkpoints', 'systems/BossChallenge',
    'data/lore', 'data/world', 'data/palazzo', 'data/zoneLoader', 'data/zones', 'data/items',
    'entities/Entity', 'entities/Projectile', 'entities/Player',
    'entities/bosses/Boss', 'entities/bosses/Bosses', 'entities/bosses/ReginaRose',
    'scenes/ArenaScene', 'scenes/CutsceneScene', 'scenes/WorldScene',
    'entities/Foes', 'data/roseSprites', 'entities/RoseFoes',
    'scenes/MenuScenes', 'core/Renderer2D', 'core/Game'
  ];
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
  return { ctx, win, tones, plays };
}

test('1. Altare della Rosa completely removed from arena_boss_regina_rose (before & after victory)', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#111', hair: '#222' });

  // Before defeat
  const wsBefore = new WorldScene(g, 'arena_boss_regina_rose', 960, 865);
  assert.strictEqual(wsBefore.bonfire, null, 'bonfire must be null');
  assert.strictEqual(wsBefore.activeAltar, null, 'activeAltar must be null before defeat');
  assert.strictEqual(wsBefore.bonfireLit, false, 'bonfireLit must be false before defeat');

  // After defeat
  g.defeated.add('regina_rose');
  const wsAfter = new WorldScene(g, 'arena_boss_regina_rose', 960, 865);
  assert.strictEqual(wsAfter.bonfire, null, 'bonfire must be null after defeat');
  assert.strictEqual(wsAfter.activeAltar, null, 'activeAltar must be null after defeat');
  assert.strictEqual(wsAfter.bonfireLit, false, 'bonfireLit must be false after defeat');

  // Try interacting right at the old virtual altar coordinates (960, 865)
  wsAfter.interact();
  assert.strictEqual(wsAfter.bonfireMenu, false, 'bonfireMenu must NOT open');
  assert(!g.litBonfires.has('arena_boss_regina_rose'), 'arena_boss_regina_rose must NOT be added to litBonfires');

  // Render pass must emit zero ALTARE DELLA ROSA text
  const texts = [];
  const r = makeRenderer(texts);
  wsAfter.drawWorld(r);
  wsAfter.drawOverlay(r);
  assert(!texts.some(t => /altare della rosa/i.test(t)), 'No ALTARE DELLA ROSA text may render');
  assert(!texts.some(t => /altare spento/i.test(t)), 'No ALTARE SPENTO text may render');

  // BossChallenge metadata no longer names Altare della Rosa
  const BC = vm.runInContext('BossChallenge', env.ctx);
  assert.strictEqual(BC.META.regina_rose.altar, 'Altare del Vincolo');
});

test('2. Legacy save migration strips arena_boss_regina_rose bonfire cleanly', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const Save = vm.runInContext('Save', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  const legacyId = 'legacy_rose_test';
  Save.write({
    slotId: legacyId,
    player: Object.assign(vm.runInContext('new Player({name:"Leg",body:"#111",hair:"#222"}, new Soul())', env.ctx)),
    soul: vm.runInContext('new Soul()', env.ctx),
    visited: new Set(['santuario', 'arena_boss_regina_rose']),
    litBonfires: new Set(['santuario', 'arena_boss_regina_rose']),
    defeated: new Set(['regina_rose']),
    shortcuts: new Set(), relics: new Set(), loreFound: new Set(),
    bonfire: { zone: 'arena_boss_regina_rose', x: 960, y: 930 },
    activatedCheckpoints: new Set(), lastCheckpointId: null,
    ngPlus: 0, bossChallengeLevels: {}, activatedBossAltars: new Set(), seenBossIntros: new Set()
  });
  const ok = g.continueGame(legacyId);
  assert.strictEqual(ok, true);
  assert(!g.litBonfires.has('arena_boss_regina_rose'), 'Legacy arena_boss_regina_rose must be stripped from litBonfires');
  assert.strictEqual(g.bonfire.zone, 'santuario', 'Legacy arena_boss_regina_rose respawn must normalize to santuario');
  Save.remove(legacyId);
});

test('3. santuario_vivo.jpg exists & HTMLs / sw.js include SanctuaryAwakenFX', () => {
  const vivoPath = path.join(ROOT, 'assets/backgrounds/santuario_vivo.jpg');
  assert(fs.existsSync(vivoPath), 'assets/backgrounds/santuario_vivo.jpg missing');
  const st = fs.statSync(vivoPath);
  assert(st.size > 200000, `santuario_vivo.jpg looks unexpectedly small (${st.size} bytes)`);
  for (const f of ['index.html', 'play3d.html']) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert(html.includes('js/core/SanctuaryAwakenFX.js'), `${f} missing SanctuaryAwakenFX.js`);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert(sw.includes('js/core/SanctuaryAwakenFX.js'), 'sw.js missing SanctuaryAwakenFX.js');
  const cm = sw.match(/CACHE = 'vhargoth-v(\d+)\.(\d+)\.(\d+)'/);
  const okVer = cm && ((+cm[1] > 0) || (+cm[2] > 5) || (+cm[2] === 5 && +cm[3] >= 40));
  assert(okVer, 'sw.js cache version should be >= vhargoth-v0.5.40');
});

test('4. 4-Phase Santuario awakening sequence, engraving stages, vivid bg & environment transform', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const SFX = vm.runInContext('SanctuaryAwakenFX', env.ctx);
  const Atmos = vm.runInContext('AtmosphereFX', env.ctx);
  const CP = vm.runInContext('Checkpoints', env.ctx);

  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#111', hair: '#222' });
  const ws = new WorldScene(g, 'santuario', 797, 905);
  g.setScene(ws);

  assert.strictEqual(g.crystalAwake, false);
  assert.strictEqual(SFX.bgState(ws).alpha, 0);
  assert.strictEqual(Atmos.profileFor('santuario', ws.Z)[0], 'santuario');
  assert.strictEqual(ws.meadow.isSantuario, true);

  ws.startAwakening();
  assert(ws.awaken, 'awaken object must be created');
  assert.strictEqual(ws.awaken.dur, 8.4);

  const texts = [];
  const r = makeRenderer(texts);
  const dt = 1 / 60;
  const tickTo = (targetT) => {
    while (ws.awaken && ws.awaken.t < targetT) {
      ws.update(dt);
    }
  };

  // Phase 1 check (~1.3s): pedestal lighting up, not ignited yet
  tickTo(1.3);
  const s1 = SFX.monumentStages(ws);
  assert(s1.pedestal > 0.7, `Expected pedestal glowing in Phase 1, got ${s1.pedestal}`);
  assert(s1.emblems > 0.1, `Expected emblems beginning in Phase 1, got ${s1.emblems}`);
  assert.strictEqual(ws.awaken.ign, false, 'Must not ignite before 2.6s');
  ws.drawWorld(r); ws.drawOverlay(r);

  // Phase 2 check (~3.0s): ignited, pillar active, energy wave expanding, golden inscription rendering
  tickTo(3.0);
  assert.strictEqual(ws.awaken.ign, true, 'Must ignite at 2.6s');
  const s2 = SFX.monumentStages(ws);
  assert(s2.disc > 0.99, `Disc should be fully lit in Phase 2, got ${s2.disc}`);
  assert(s2.pillar > 0.5, `Sacred pillar should be visible in Phase 2, got ${s2.pillar}`);
  assert(SFX.bgState(ws).radius > 100, 'Vivid bg wave should expand in Phase 2');
  ws.drawWorld(r); ws.drawOverlay(r);

  // Phase 3 check (~5.6s): radial transform well underway, grass/canopies blooming, atmosphere warming live
  tickTo(5.6);
  const bg3 = SFX.bgState(ws);
  assert(bg3.alpha > 0.75, `Vivid bg alpha should be high in Phase 3, got ${bg3.alpha}`);
  const at3 = Atmos.regionState(g, 'santuario', ws.Z, ws);
  assert(at3.purity > 0.65, `Atmosphere purity should ramp up in Phase 3, got ${at3.purity}`);
  assert(ws.meadow.grow > 0.5, `Sanctuary meadow should be blooming in Phase 3, got ${ws.meadow.grow}`);
  assert(ws.canopies.every(c => c.grow > 0.5), 'Sanctuary canopies should be blooming in Phase 3');
  ws.drawWorld(r); ws.drawOverlay(r);

  // Phase 4 completion (>8.4s)
  tickTo(8.6);
  assert.strictEqual(ws.awaken, null, 'Awakening must finish cleanly');
  assert.strictEqual(g.crystalAwake, true, 'crystalAwake must be true');
  assert.strictEqual(CP.isActivated(g, 'cp_santuario'), true, 'cp_santuario must activate automatically');
  assert.strictEqual(SFX.bgState(ws).alpha, 1, 'Vivid bg must stay fully active');
  const s4 = SFX.monumentStages(ws);
  assert.strictEqual(s4.disc, 1); assert.strictEqual(s4.emblems, 1); assert.strictEqual(s4.pedestal, 1); assert.strictEqual(s4.pillar, 0);
  const at4 = Atmos.regionState(g, 'santuario', ws.Z, ws);
  assert.strictEqual(at4.state, 'purified'); assert.strictEqual(at4.purity, 1);
  assert(texts.some(t => /ALTARE DEL VINCOLO SI RISVEGLIA/i.test(t)), 'Awakening overlay title must render');
  assert(env.plays.includes('crystal'), 'crystal SFX must play on completion');
  assert(env.tones.length >= 6, 'Harmonic chord tones must play during sequence');

  // Persistent Phase 4 render clean
  ws.drawWorld(r); ws.drawOverlay(r);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
