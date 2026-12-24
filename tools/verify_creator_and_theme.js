// Verifica delle modifiche alla schermata iniziale/cinematiche (identità nero-antracite-argento)
// e della nuova Creazione del Personaggio (rimozione colori, nome gotico, 6 Origini narrative, persistenza e controller).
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
    text() {}, wrap() {}, bar() {}, light() {}, vignette() {}, sprite() {}, spriteBox() {}, spriteFit() {},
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
    body: fakeEl(), hidden: false, activeElement: null,
    getElementById: id => id === 'game' ? fakeCanvas : fakeEl(),
    createElement: tag => tag === 'canvas' ? fakeCanvas : fakeEl(),
    addEventListener: noop
  };
  const win = {
    innerWidth: 1280, innerHeight: 720,
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    navigator: { getGamepads: () => [] },
    performance: { now: () => 1000 },
    requestAnimationFrame: noop, setTimeout: () => 1, clearTimeout: noop, setInterval: () => 1, clearInterval: noop,
    addEventListener: noop, removeEventListener: noop,
    document: doc, console,
    Math, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Date, Error, Promise, Proxy,
    Path2D: class { moveTo() {} quadraticCurveTo() {} },
    Audio: class { constructor() { this.paused = true; } play() { return Promise.resolve(); } pause() {} },
    Image: class { constructor() { this.width = 540; this.height = 720; } },
    AudioFX: { play: noop, setMusic: noop, tone: noop, fade: noop, unlock: noop, onGamepadActivity: noop, currentAudio: null },
    Preload: { files: { checkpoint: { width: 540, height: 720 }, monumento_vincolo: { width: 512, height: 715 } }, ready: true, tryBg: noop }
  };
  win.window = win;
  const ctx = vm.createContext(win);
  const files = [
    'core/Version', 'core/Utils', 'core/Collide', 'core/Assets', 'core/AsciiFX', 'core/GothicUI', 'core/Input',
    'systems/Soul', 'systems/Upgrades', 'systems/Save', 'systems/Checkpoints', 'systems/BossChallenge',
    'data/origins', 'data/lore', 'data/world', 'data/palazzo', 'data/zoneLoader', 'data/zones', 'data/items',
    'entities/Entity', 'entities/Projectile', 'entities/Player',
    'entities/bosses/Boss', 'entities/bosses/Bosses', 'entities/bosses/ReginaRose',
    'scenes/ArenaScene', 'scenes/CutsceneScene', 'scenes/WorldScene',
    'entities/Foes', 'data/roseSprites', 'entities/RoseFoes',
    'scenes/MenuScenes', 'core/Renderer2D', 'core/Game'
  ];
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
  return { ctx, win };
}

test('1. Chromatic identity shifted to deep obsidian black & cold silver on intro/title/loader/cinematics', () => {
  const titleCss = fs.readFileSync(path.join(ROOT, 'css/title.css'), 'utf8');
  const styleCss = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  const titleBg = fs.readFileSync(path.join(ROOT, 'js/core/TitleBG.js'), 'utf8');
  const cutscene = fs.readFileSync(path.join(ROOT, 'js/scenes/CutsceneScene.js'), 'utf8');

  for (const bad of ['#220912', '#210a12', '#200a12', '#6e1324', '#2e0810', '#1a0d2e', '#4a2570']) {
    assert(!titleCss.includes(bad), `title.css still contains red/purple dominance color ${bad}`);
  }
  const styleScoped = styleCss.slice(0, styleCss.indexOf('/* ---- iconcine'));
  for (const bad of ['#220912', '#210a12', '#200a12', '#6e1324', '#2e0810', '#1a0d2e', '#4a2570']) {
    assert(!styleScoped.includes(bad), `style.css (title/creator/loadGate) still contains red/purple dominance color ${bad}`);
  }
  assert(!titleBg.includes('#240b14') && !titleBg.includes("'140,26,46'") && !titleBg.includes('rgba(196,35,62,.20)'), 'TitleBG still contains dominant red washes');
  assert(!cutscene.includes('#c4233e'), 'CutsceneScene still uses crimson border/divider/glow');
  assert(titleCss.includes('#14161c') && titleBg.includes('#13161d'), 'Expected deep obsidian-anthracite palette');
});

test('2. Color pickers completely removed & new gothic creator markup/scripts present', () => {
  for (const f of ['index.html', 'play3d.html']) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert(!html.includes('type="color"'), `${f} still has color picker`);
    assert(!html.includes('id="body"') && !html.includes('id="hair"') && !html.includes('id="skin"') && !html.includes('id="prev"'), `${f} still has legacy creator controls`);
    assert(html.includes('CREAZIONE DEL PERSONAGGIO'), `${f} missing title CREAZIONE DEL PERSONAGGIO`);
    assert(html.includes('placeholder="Inserisci il nome del tuo personaggio"'), `${f} missing exact placeholder`);
    assert(html.includes('id="originGrid"'), `${f} missing #originGrid`);
    assert(html.includes('js/data/origins.js'), `${f} missing js/data/origins.js`);
  }
  const mainJs = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  assert(!mainJs.includes("$('body')") && !mainJs.includes("$('hair')") && !mainJs.includes("$('skin')") && !mainJs.includes("$('prev')"), 'main.js still references removed creator controls');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert(sw.includes('js/data/origins.js'), 'sw.js missing js/data/origins.js');
  const cm = sw.match(/CACHE = 'vhargoth-v(\d+)\.(\d+)\.(\d+)'/);
  const okVer = cm && ((+cm[1] > 0) || (+cm[2] > 5) || (+cm[2] === 5 && +cm[3] >= 41));
  assert(okVer, 'sw.js cache version should be >= vhargoth-v0.5.41');
});

test('3. Exact 6 Italian narrative origins defined with SVG emblems & safe resolver', () => {
  const env = makeEnv();
  const list = env.win.CHARACTER_ORIGINS;
  assert.strictEqual(list.length, 6, `Expected 6 origins, got ${list.length}`);
  const expected = [
    ['nobile_decaduto', 'Nobile decaduto', 'Un tempo apparteneva a una casata rispettata, ormai cancellata dalla storia. Ha conosciuto il privilegio, il potere e la loro inevitabile caduta.'],
    ['figlio_ceneri', 'Figlio delle ceneri', 'Proviene da una terra devastata, dove la vita ha imparato a sopravvivere tra rovine e cenere. Non ricorda più cosa significhi vivere senza conoscere la perdita.'],
    ['studioso_dimenticato', 'Studioso dimenticato', 'Ha dedicato la propria esistenza alla ricerca della conoscenza, inseguendo segreti che avrebbero dovuto rimanere sepolti. Il sapere, tuttavia, ha sempre un prezzo.'],
    ['errante_senza_patria', 'Errante senza patria', 'Non possiede una casa, una famiglia o un luogo al quale tornare. Ha attraversato terre sconosciute, imparando a convivere con la solitudine.'],
    ['devoto_rinnegato', 'Devoto rinnegato', 'Un tempo affidava la propria esistenza a qualcosa di più grande di sé. Quando la sua fede è crollata, non gli è rimasto altro che il vuoto.'],
    ['sopravvissuto', 'Sopravvissuto', 'Non è un eroe, né qualcuno destinato alla grandezza. È semplicemente una persona che, nonostante tutto, è riuscita a continuare a vivere.']
  ];
  expected.forEach(([id, name, desc], idx) => {
    assert.strictEqual(list[idx].id, id);
    assert.strictEqual(list[idx].name, name);
    assert.strictEqual(list[idx].desc, desc);
    assert(list[idx].svg && list[idx].svg.includes('<svg'), `${id} missing SVG sigil`);
  });
  assert.strictEqual(env.win.resolveOrigin('unknown_id').id, 'sopravvissuto');
  assert.strictEqual(env.win.resolveOrigin(null).id, 'sopravvissuto');
});

test('4. Origins are strictly narrative: identical Player stats, equipment & soul across all 6', () => {
  const env = makeEnv();
  const Player = vm.runInContext('Player', env.ctx);
  const Soul = vm.runInContext('Soul', env.ctx);
  const snaps = env.win.CHARACTER_ORIGINS.map(o => {
    const s = new Soul();
    const p = new Player({ name: 'Viandante', origin: o.id, skin: 'vegliante', body: '#2c313b', hair: '#5a5f6b' }, s);
    return JSON.stringify({
      maxHp: p.maxHp, maxEnergy: p.maxEnergy, maxStamina: p.maxStamina, maxLoad: p.maxLoad,
      speed: p.speed, up: p.up, items: p.items, equipped: p.equipped, weaponKey: p.weaponKey,
      essence: p.essence, corruption: s.corruption
    });
  });
  for (let i = 1; i < snaps.length; i++) {
    assert.strictEqual(snaps[i], snaps[0], `Origin ${env.win.CHARACTER_ORIGINS[i].id} altered player mechanics!`);
  }
});

test('5. Save/load round-trip preserves origin & name; legacy saves default safely to sopravvissuto', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const Save = vm.runInContext('Save', env.ctx);
  for (const o of env.win.CHARACTER_ORIGINS) {
    const g = new Game(env.win.document.getElementById('game'));
    g.start({ name: 'Kaelen', origin: o.id });
    const id = g.slotId;
    assert.strictEqual(g.player.cfg.origin, o.id);
    assert.strictEqual(g.player.cfg.name, 'Kaelen');
    const g2 = new Game(env.win.document.getElementById('game'));
    assert.strictEqual(g2.continueGame(id), true);
    assert.strictEqual(g2.player.cfg.origin, o.id);
    assert.strictEqual(g2.player.cfg.name, 'Kaelen');
    Save.remove(id);
  }
  // Legacy save with no origin field
  const gLeg = new Game(env.win.document.getElementById('game'));
  Save.write({
    slotId: 'legacy_no_origin',
    player: vm.runInContext('new Player({name:"Antico",body:"#3a6ea5",hair:"#8b4513",skin:"vegliante"}, new Soul())', env.ctx),
    soul: vm.runInContext('new Soul()', env.ctx),
    visited: new Set(['santuario']), litBonfires: new Set(['santuario']),
    defeated: new Set(['tut_boss']), shortcuts: new Set(), relics: new Set(), loreFound: new Set(),
    bonfire: { zone: 'santuario', x: 805, y: 1159 },
    activatedCheckpoints: new Set(), lastCheckpointId: null,
    ngPlus: 0, bossChallengeLevels: {}, activatedBossAltars: new Set(), seenBossIntros: new Set()
  });
  const ok = gLeg.continueGame('legacy_no_origin');
  assert.strictEqual(ok, true);
  assert.strictEqual(gLeg.player.cfg.name, 'Antico');
  assert.strictEqual(gLeg.player.cfg.origin, 'sopravvissuto');
  assert.strictEqual(gLeg.defeated.has('tut_boss'), true, 'Legacy save progress must stay intact');
  Save.remove('legacy_no_origin');
});

test('6. CutsceneScene obsidian render & ControllerUI 2D grid navigation inside #creator', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const CutsceneScene = vm.runInContext('CutsceneScene', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  const r = makeRenderer();
  new CutsceneScene(g, [{ title: 'Prologo', text: 'Nel silenzio antico la cenere attende.' }], () => {}, 'soul').draw(r);

  // Mock #creator DOM for ControllerUI 2D grid navigation
  const makeNode = (id, isCard = false) => {
    const n = {
      id, clicked: 0, focused: 0,
      classList: {
        _s: new Set(isCard ? ['origin-card'] : []),
        add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
        contains(c) { return this._s.has(c); }
      },
      getClientRects: () => [{}],
      matches: () => false,
      focus() { n.focused++; env.win.document.activeElement = n; },
      click() { n.clicked++; },
      scrollIntoView() {}
    };
    return n;
  };
  const nameEl = makeNode('name');
  const cards = [0, 1, 2, 3, 4, 5].map(i => makeNode('card_' + i, true));
  const backBtn = makeNode('backTitle');
  const goBtn = makeNode('go');
  const allNodes = [nameEl, ...cards, backBtn, goBtn];
  const root = {
    id: 'creator',
    querySelectorAll: sel => sel === '.controller-selected' ? [] : allNodes,
    querySelector: sel => sel === '#name' ? nameEl : sel === '#go' ? goBtn : sel === '#backTitle' ? backBtn : null
  };
  env.win.getComputedStyle = () => ({ visibility: 'visible' });
  env.win.ControllerUI.setRootResolver(() => root);
  const inp = g.input; inp.gpActive = true;
  // First update focuses #name
  env.win.ControllerUI.update(inp);
  assert.strictEqual(env.win.document.activeElement, nameEl);
  // Move down to card_0, right to card_1, down to card_4, down to #go
  inp.pressed = { ArrowDown: true }; env.win.ControllerUI.update(inp);
  assert.strictEqual(env.win.document.activeElement, cards[0]);
  inp.pressed = { ArrowRight: true }; env.win.ControllerUI.update(inp);
  assert.strictEqual(env.win.document.activeElement, cards[1]);
  inp.pressed = { ArrowDown: true }; env.win.ControllerUI.update(inp);
  assert.strictEqual(env.win.document.activeElement, cards[4]);
  inp.pressed = { Enter: true }; env.win.ControllerUI.update(inp);
  assert.strictEqual(cards[4].clicked, 1, 'Confirm on origin card must trigger click selection');
  inp.pressed = { ArrowDown: true }; env.win.ControllerUI.update(inp);
  assert.strictEqual(env.win.document.activeElement, goBtn);
  // Move up from card_0 back to #name
  cards[0].focus();
  inp.pressed = { ArrowUp: true }; env.win.ControllerUI.update(inp);
  assert.strictEqual(env.win.document.activeElement, nameEl);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
