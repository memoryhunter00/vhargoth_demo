// Verifica finale della rifinitura estetica, HUD, menu, tipografia e nota introduttiva.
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
    Preload: { files: { checkpoint: { width: 540, height: 720 }, monumento_vincolo: { width: 512, height: 715 } }, ready: true, tryBg: noop },
    GAME: { name: 'Vhargoth', stage: 'Demo', version: '0.5.38' },
    GAME_DEMO: true
  };
  win.window = win;
  const ctx = vm.createContext(win);
  const files = [
    'core/Utils', 'core/Collide', 'core/Assets', 'core/AsciiFX', 'core/GothicUI', 'core/Input',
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

test('1. Intro screen displays exact discreet reload notice in both HTMLs and title.css', () => {
  const note = 'Se la musica non dovesse avviarsi, ricarica la pagina e riprova.';
  for (const f of ['index.html', 'play3d.html']) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert(html.includes('class="ai-note"') && html.includes(note), `${f} missing exact .ai-note message`);
    assert(html.indexOf('ai-hints') < html.indexOf('ai-note'), `${f} .ai-note must appear below .ai-hints`);
  }
  const css = fs.readFileSync(path.join(ROOT, 'css/title.css'), 'utf8');
  assert(css.includes('#audioIntro .ai-note'), 'title.css missing .ai-note style');
});

test('2. All GothicUI primitives execute cleanly with standard Canvas 2D methods', () => {
  const env = makeEnv();
  const ui = vm.runInContext('GothicUI', env.ctx);
  const r = makeRenderer();
  for (const k of ['panel', 'divider', 'header', 'tab', 'row', 'button', 'badge', 'bar', 'enemyBar', 'abilitySlot', 'statusPip', 'bossVictoryBanner', 'promptPill', 'toastBanner', 'modalOpen', 'pulseFlash']) {
    assert.strictEqual(typeof ui[k], 'function', `GothicUI.${k} missing`);
  }
  ui.panel(r, 100, 100, 400, 260, { accent: '#c4233e' });
  ui.bar(r, 50, 50, 240, 14, 0.65, '#7d1022', '#e0314b', { ornaments: true, ticks: true, lag: 0.85 });
  ui.enemyBar(r, 200, 180, 44, 4, 0.5, '#e0314b', true);
  ui.abilitySlot(r, 18, 482, 32, '⚔', '3', 'F', true, 0, '#c4233e');
  ui.statusPip(r, 16, 76, '◈', '120 Essenze', '#e7c982');
  ui.bossVictoryBanner(r, 'SIGNORE SCONFITTO', 'Regina delle Rose', 0.9, '#e7c982');
  ui.promptPill(r, 480, 200, '[E] Riposa', '#ffd36e');
  ui.toastBanner(r, 'Checkpoint attivato', 0.9, 442);
  let called = false;
  ui.modalOpen(r, 0.5, () => { called = true; });
  assert(called, 'modalOpen did not invoke callback');
});

test('3. Full HUD, modals, CutsceneScene, ChoiceScene, GameOverScene & EndScene render cleanly', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const CutsceneScene = vm.runInContext('CutsceneScene', env.ctx);
  const ChoiceScene = vm.runInContext('ChoiceScene', env.ctx);
  const GameOverScene = vm.runInContext('GameOverScene', env.ctx);
  const EndScene = vm.runInContext('EndScene', env.ctx);
  const Checkpoints = vm.runInContext('Checkpoints', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
  g.player.estusOwned = true; g.player.flasks = 2; g.player.hp = 20; // triggers low-HP pulse
  g.crystalAwake = true;
  Checkpoints.activate(g, Checkpoints.byId('cp_tut_1'));
  Checkpoints.activate(g, Checkpoints.byId('cp_santuario'));

  const ws = new WorldScene(g, 'santuario', 797, 905, { showAreaTitle: true });
  g.setScene(ws);
  const r = makeRenderer();
  ws.areaT = 2.0;
  ws.drawHud(r);
  ws.drawOverlay(r);

  // Live Boss HUD (desktop + touch) + Victory banner
  ws.boss = { name: 'Regina delle Rose', emotion: 'Ira', color: '#c4233e', hp: 400, maxHp: 1000, rage: true, hazards: [], challengeLevel: 2, ngPlusContext: 1, dead: false };
  g.input.touchMode = false; ws.drawOverlay(r);
  g.input.touchMode = true; ws.drawOverlay(r);
  g.input.touchMode = false;
  ws.boss.dead = true; ws.fightEnd = 0.8; ws.drawOverlay(r);
  ws.boss = null;

  // All modals with animated modalFadeT
  ws.modalFadeT = 0.6;
  ws.demoEnd = 1; ws.drawOverlay(r); ws.demoEnd = 0;
  ws.lorePanel = { title: 'Test', sub: 'Sub', text: 'Lore test.' }; ws.drawOverlay(r); ws.lorePanel = null;
  for (const tab of ['stats', 'weapons', 'checkpoint']) { ws.shrineMenu = true; ws.shrineTab = tab; ws.drawOverlay(r); }
  ws.shrineMenu = false;
  for (const tab of ['items', 'lore']) { ws.inv = true; ws.invTab = tab; ws.drawOverlay(r); }
  ws.inv = false;
  ws.bonfireMenu = true; ws.drawOverlay(r); ws.bonfireMenu = false;
  ws.trialOffer = true; ws.drawOverlay(r); ws.trialOffer = false;

  const wsCp = new WorldScene(g, 'tut_1', 855, 535);
  wsCp.checkpointMenu = true; wsCp.modalFadeT = 0.5;
  wsCp.checkpointView = 'main'; wsCp.drawOverlay(r);
  wsCp.checkpointView = 'travel'; wsCp.drawOverlay(r);

  new CutsceneScene(g, [{ title: 'Prologo', text: 'Nel silenzio antico la cenere attende.' }], () => {}, 'soul').draw(r);
  new ChoiceScene(g, 'regina_rose', 'arena_boss_regina_rose').draw(r);
  new GameOverScene(g, 'santuario').draw(r);
  new EndScene(g).draw(r);
});

test('4. Zero legacy purple leftovers in CSS/GothicUI/ArenaScene/Settings', () => {
  const files = ['css/style.css', 'css/title.css', 'js/core/GothicUI.js', 'js/scenes/ArenaScene.js', 'js/core/Settings.js'];
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert(!src.includes('#1a0d2e') && !src.includes('#4a2570'), `${f} contains old purple palette leftovers`);
  }
});

console.log(`\nUI POLISH VERIFY: ${passed}/${passed + failed} passed`);
if (failed > 0) process.exit(1);
