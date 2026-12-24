// Verifica automatizzata del pacchetto di rifinitura v0.5.28:
// 1. FogGateFX a larghezza integrale su tutte e 7 le zone boss (orizzontale + verticale `tesoro`, bidirezionale, no double trigger)
// 2. Regina delle Rose HD sprite sheet & metadata (45 frame dentro i limiti reali del PNG, altri mob invariati)
// 3. SoulRiteScene (pure & dark, temi per boss, skip, onDone) + integrità ChoiceScene.commitPick
// 4. Restyling HUD & Menu (zero errori di rendering, zero vecchi colori viola in Settings.js / style.css)
// 5. Reame di Cristallo & Via del Cristallo (BFS r=12 su tutti i ponti/rampe/piattaforme, zero auto-intersezioni, vuoto/acqua esclusi)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function makeCtx() {
  const noop = () => {};
  const grad = () => ({ addColorStop: noop });
  return {
    save: noop, restore: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, bezierCurveTo: noop, quadraticCurveTo: noop,
    arc: noop, arcTo: noop, ellipse: noop, rect: noop, roundRect: noop,
    fill: noop, stroke: noop, clip: noop, clearRect: noop,
    fillRect: noop, strokeRect: noop, fillText: noop, strokeText: noop,
    drawImage: noop, translate: noop, rotate: noop, scale: noop, setTransform: noop,
    setLineDash: noop,
    measureText: (s) => ({ width: String(s || '').length * 7.2 }),
    createLinearGradient: grad, createRadialGradient: grad,
    globalAlpha: 1, globalCompositeOperation: 'source-over',
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    font: '12px sans-serif', textAlign: 'left', textBaseline: 'alphabetic',
    shadowColor: 'transparent', shadowBlur: 0, lineCap: 'butt', lineJoin: 'miter',
    imageSmoothingEnabled: true
  };
}
function makeCanvas(w = 960, h = 540) {
  const ctx = makeCtx();
  return {
    width: w, height: h, style: {}, dataset: {}, className: '',
    getContext: () => ctx,
    setAttribute: () => {}, removeAttribute: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }),
    addEventListener: () => {}, removeEventListener: () => {},
    appendChild: () => {}, remove: () => {},
    querySelector: () => null, querySelectorAll: () => [],
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false }
  };
}
function createSandbox() {
  const storage = new Map();
  const canvas = makeCanvas(960, 540);
  const noop = () => {};
  const sb = {
    console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Error, Promise,
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    requestAnimationFrame: () => 0, cancelAnimationFrame: noop,
    performance: { now: () => 12345 },
    location: { origin: 'http://localhost', href: 'http://localhost/', search: '', pathname: '/' },
    navigator: { userAgent: 'node-test', getGamepads: () => [] },
    localStorage: {
      getItem: k => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(String(k), String(v)),
      removeItem: k => storage.delete(k),
      clear: () => storage.clear()
    },
    Image: function () { this.complete = true; this.naturalWidth = 64; this.naturalHeight = 64; this.width = 64; this.height = 64; },
    Audio: function () { this.play = () => Promise.resolve(); this.pause = noop; this.addEventListener = noop; },
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    addEventListener: noop, removeEventListener: noop,
    devicePixelRatio: 1, innerWidth: 960, innerHeight: 540,
    document: {
      getElementById: (id) => id === 'game' ? canvas : makeCanvas(100, 100),
      querySelector: () => makeCanvas(100, 100),
      querySelectorAll: () => [],
      createElement: (tag) => makeCanvas(tag === 'canvas' ? 960 : 10, tag === 'canvas' ? 540 : 10),
      body: makeCanvas(960, 540),
      documentElement: makeCanvas(960, 540),
      addEventListener: noop, removeEventListener: noop,
      hidden: false
    }
  };
  sb.window = sb; sb.self = sb; sb.globalThis = sb;
  vm.createContext(sb);
  return sb;
}
function load(sb, rel) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sb, { filename: rel });
}
function pngDims(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.strictEqual(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG signature valid');
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}
function segIntersect(a, b, c, d) {
  const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = cross(a, b, c), d2 = cross(a, b, d), d3 = cross(c, d, a), d4 = cross(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function checkNoSelfIntersect(poly, name) {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = poly[j], d = poly[(j + 1) % n];
      assert.strictEqual(segIntersect(a, b, c, d), false, `${name}: self-intersection between edge ${i} and ${j}`);
    }
  }
}

const sb = createSandbox();
const SCRIPTS = [
  'js/core/Version.js', 'js/core/Utils.js', 'js/core/Collide.js', 'js/core/Input.js',
  'js/core/AudioFX.js', 'js/core/Canopy.js', 'js/core/EnvFX.js', 'js/core/Awaken.js',
  'js/core/PetalFX.js', 'js/core/GardenFX.js', 'js/core/AtmosphereFX.js', 'js/core/FogGateFX.js',
  'js/core/Assets.js', 'js/core/Renderer2D.js', 'js/core/AsciiFX.js', 'js/core/GothicUI.js',
  'js/systems/Soul.js', 'js/systems/Upgrades.js', 'js/systems/Save.js', 'js/systems/BossChallenge.js',
  'js/data/lore.js', 'js/data/world.js', 'js/data/palazzo.js', 'js/data/zoneLoader.js', 'js/data/zones.js',
  'js/data/items.js', 'js/data/roseSprites.js',
  'js/entities/Entity.js', 'js/entities/Projectile.js', 'js/entities/Player.js',
  'js/entities/bosses/Boss.js', 'js/entities/bosses/Bosses.js', 'js/entities/bosses/ReginaRose.js',
  'js/scenes/ArenaScene.js', 'js/scenes/CutsceneScene.js', 'js/scenes/SoulRiteScene.js',
  'js/scenes/WorldScene.js', 'js/entities/Foes.js', 'js/entities/RoseFoes.js', 'js/scenes/MenuScenes.js'
];
for (const s of SCRIPTS) load(sb, s);

const tests = [];
const run = (name, fn) => {
  try { fn(); tests.push({ name, ok: true }); console.log('PASS:', name); }
  catch (err) { tests.push({ name, ok: false, err }); console.error('FAIL:', name, '->', err.message, '\n', err.stack.split('\n').slice(1,4).join('\n')); }
};

// 1. FogGateFX full-width + vertical + bidirectional + no bypass
run('FogGateFX full-width & un-bypassable on all 7 boss zones', () => {
  const r = vm.runInContext('new Renderer2D(document.getElementById("game"))', sb);
  const WZ = vm.runInContext('WORLD_ZONES', sb);
  const FG = vm.runInContext('FogGateFX', sb);
  const cases = [
    ['tut_3', 'h', 110, 1790],
    ['arena_boss_regina_rose', 'h', 375, 1485],
    ['cratere', 'h', 115, 1525],
    ['torre', 'h', 115, 1525],
    ['monte', 'h', 115, 1525],
    ['tesoro', 'v', 100, 1020],
    ['cattedrale', 'h', 120, 1680]
  ];
  for (const [id, orient, lo, hi] of cases) {
    const sc = { Z: WZ[id], game: { soul: { ending: 'balance' } }, bossAliveHere: true, player: { x: 800, y: 600 } };
    const fg = FG.make(sc);
    assert(fg, `${id}: fog gate missing`);
    assert.strictEqual(fg.orientation, orient, `${id}: expected orientation ${orient}, got ${fg.orientation}`);
    const actualLo = orient === 'v' ? fg.y0 : fg.x0;
    const actualHi = orient === 'v' ? fg.y1 : fg.x1;
    assert(actualLo <= lo && actualHi >= hi, `${id}: gate [${actualLo}..${actualHi}] leaves gap vs [${lo}..${hi}]`);
    // Cross at far-left/top, center, far-right/bottom in BOTH directions
    const pts = [actualLo + 18, (actualLo + actualHi) * 0.5, actualHi - 18];
    for (const q of pts) {
      if (orient === 'h') {
        assert.strictEqual(fg.checkCrossing(q, fg.y + 30, q, fg.y - 30, 12), true, `${id}: h-cross S->N at ${q}`);
        assert.strictEqual(fg.checkCrossing(q, fg.y - 30, q, fg.y + 30, 12), true, `${id}: h-cross N->S at ${q}`);
        // Anti-bypass on boss side
        assert.strictEqual(fg.checkCrossing(q, fg.y + fg.bossSide * 20, q, fg.y + fg.bossSide * 25, 12), true, `${id}: boss-side safety at ${q}`);
        // Far away on safe side must NOT trigger
        assert.strictEqual(fg.checkCrossing(q, fg.y - fg.bossSide * 90, q, fg.y - fg.bossSide * 85, 12), false, `${id}: safe-side false positive at ${q}`);
      } else {
        assert.strictEqual(fg.checkCrossing(fg.x - 30, q, fg.x + 30, q, 12), true, `${id}: v-cross W->E at ${q}`);
        assert.strictEqual(fg.checkCrossing(fg.x + 30, q, fg.x - 30, q, 12), true, `${id}: v-cross E->W at ${q}`);
        assert.strictEqual(fg.checkCrossing(fg.x + fg.bossSide * 20, q, fg.x + fg.bossSide * 25, q, 12), true, `${id}: v boss-side safety at ${q}`);
        assert.strictEqual(fg.checkCrossing(fg.x - fg.bossSide * 90, q, fg.x - fg.bossSide * 85, q, 12), false, `${id}: v safe-side false positive at ${q}`);
      }
    }
    fg.triggerCross(fg.x, fg.y);
    FG.update(sc, 0.05);
    FG.draw(sc, r);
  }
});

// 2. Regina delle Rose HD sprite sheet & metadata
run('Regina delle Rose HD sprites integrity (45 frames in bounds)', () => {
  const rs = vm.runInContext('ROSE_SPRITES', sb);
  const dim = pngDims(path.join(ROOT, 'assets/sprites/rose/regina.png'));
  assert(dim.w >= 1900 && dim.h >= 900, `Expected HD atlas >=1900x900, got ${dim.w}x${dim.h}`);
  const expected = { walk_down: 5, walk_up: 5, walk_left: 5, walk_right: 5, attack_down: 4, attack_up: 5, attack_left: 3, attack_right: 3, death: 6, idle: 4 };
  let total = 0;
  for (const [k, cnt] of Object.entries(expected)) {
    const arr = rs.regina.anims[k];
    assert(Array.isArray(arr) && arr.length === cnt, `regina.${k}: expected ${cnt}, got ${arr && arr.length}`);
    for (const [x, y, w, h, ax, ay] of arr) {
      assert(x >= 0 && y >= 0 && w > 20 && h > 20, `regina.${k}: invalid frame box`);
      assert(x + w <= dim.w && y + h <= dim.h, `regina.${k}: frame exceeds atlas (${x + w}>${dim.w} or ${y + h}>${dim.h})`);
      assert(ax > 0 && ax < w && ay === h, `regina.${k}: bad anchor (${ax},${ay}) for ${w}x${h}`);
      total++;
    }
  }
  assert.strictEqual(total, 45, 'Total regina frames must be 45');
  assert(rs.lupo && rs.druido && rs.cavaliere, 'Other rose sprites must remain intact');
});

// 3. SoulRiteScene + ChoiceScene.commitPick preservation
run('SoulRiteScene purify & absorb themes, skip, and ChoiceScene logic preservation', () => {
  const r = vm.runInContext('new Renderer2D(document.getElementById("game"))', sb);
  const SoulCtor = vm.runInContext('Soul', sb);
  const PlayerCtor = vm.runInContext('Player', sb);
  const SoulRiteCtor = vm.runInContext('SoulRiteScene', sb);
  const ChoiceCtor = vm.runInContext('ChoiceScene', sb);
  const makeInput = (clicked = false) => ({
    hit: () => false, mouse: { x: 480, y: 270, clicked }, touchMode: false, gpActive: false, prompt: () => 'A'
  });
  for (const key of ['regina_rose', 'rabbia', 'paura', 'invidia', 'avidita']) {
    for (const mode of ['pure', 'dark']) {
      let done = false;
      const g = { input: makeInput(false), soul: new SoulCtor() };
      const sc = new SoulRiteCtor(g, { bossKey: key, mode, item: { name: 'Test', lore: 'Lore di prova.' }, returnZone: 'santuario', onDone: () => { done = true; } });
      for (let t = 0; t < 4.5; t += 0.05) { sc.update(0.05); sc.draw(r); }
      assert.strictEqual(sc.climaxPlayed, true, `${key}/${mode}: climax did not play`);
      // Skip/advance from relic card triggers fade then onDone
      sc.skipOrAdvance();
      for (let k = 0; k < 20; k++) sc.update(0.05);
      assert.strictEqual(done, true, `${key}/${mode}: onDone not called after confirming`);
    }
  }
  // Verify ChoiceScene.commitPick routes to SoulRiteScene and does NOT auto-light boss altar
  let setTo = null;
  const g = {
    input: makeInput(false), soul: new SoulCtor(), stage: 1, litBonfires: new Set(['santuario']),
    defeated: new Set(['regina_rose']), relics: new Set(), loreFound: new Set(), shortcuts: new Set(),
    seenBossIntros: new Set(), player: null,
    setScene: (s) => { setTo = s; }
  };
  g.player = new PlayerCtor(g, { name: 'Test' });
  const ch = new ChoiceCtor(g, 'regina_rose', 'arena_boss_regina_rose');
  ch.commitPick('pure');
  assert(setTo instanceof SoulRiteCtor, 'ChoiceScene.commitPick must launch SoulRiteScene');
  assert.strictEqual(g.litBonfires.has('arena_boss_regina_rose'), false, 'Boss altar must NOT be auto-lit by choice');
  assert(g.player.items.some(x => x.key === 'regina_rose_pure'), 'Pure relic must be granted');
});

// 4. Unified HUD & Menu rendering + no old purple leftovers
run('HUD & menus render cleanly with zero old purple palette leftovers', () => {
  const settingsSrc = fs.readFileSync(path.join(ROOT, 'js/core/Settings.js'), 'utf8');
  const settingsCss = settingsSrc.split('const css =')[1] || settingsSrc;
  const styleSrc = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  for (const hex of ['#150a26', '#6a3fa0', '#341c56', '#b388ff', '#2d2240']) {
    assert.strictEqual(settingsCss.includes(hex), false, `Settings.js CSS still contains old purple ${hex}`);
    assert.strictEqual(styleSrc.includes(hex), false, `css/style.css still contains old purple ${hex}`);
  }
  const r = vm.runInContext('new Renderer2D(document.getElementById("game"))', sb);
  const SoulCtor = vm.runInContext('Soul', sb);
  const PlayerCtor = vm.runInContext('Player', sb);
  const WorldCtor = vm.runInContext('WorldScene', sb);
  const GameOverCtor = vm.runInContext('GameOverScene', sb);
  const InputCtor = vm.runInContext('Input', sb);
  const g = {
    input: new InputCtor(sb.document.getElementById('game')),
    soul: new SoulCtor(), stage: 1, ngPlus: 2, litBonfires: new Set(['santuario']),
    defeated: new Set(['tut_boss']), relics: new Set(), loreFound: new Set(), shortcuts: new Set(),
    seenBossIntros: new Set(), visited: new Set(), tutBossTrialUnlocked: true, tutBossTrialWins: 3, bossChallenges: { tut_boss: { wins: 3 } },
    player: null, setScene: () => {}
  };
  g.player = new PlayerCtor(g, { name: 'Test' });
  g.player.estusOwned = true; g.player.flasks = 2; g.player.maxFlasks = 3;
  const ws = new WorldCtor(g, 'tut_3', 960, 900);
  ws.updateBase(0.05);
  ws.drawHud(r);
  ws.inv = true; ws.uiFlash = { t: 0.3, col: '#e7c982', area: 'inv' }; ws.drawOverlay(r); ws.inv = false;
  ws.shrineMenu = true; ws.shrineTab = 'stats'; ws.uiFlash = { t: 0.3, col: '#e7c982', area: 'shrine' }; ws.drawOverlay(r);
  ws.shrineTab = 'weapons'; ws.drawOverlay(r); ws.shrineMenu = false;
  ws.bonfireMenu = true; ws.drawOverlay(r); ws.bonfireMenu = false;
  ws.trialOffer = true; ws.drawOverlay(r); ws.trialOffer = false;
  ws.lorePanel = { title: 'Reliquia', sub: 'Test', text: 'Testo di prova' }; ws.drawOverlay(r); ws.lorePanel = null;
  ws.boss = { name: 'Regina', color: '#e0143c', hp: 320, maxHp: 500, dead: false, rage: true, hazards: [], challengeLevel: 4, ngPlusContext: 2 };
  ws.bossHpLag = 410; ws.drawOverlay(r);
  const go = new GameOverCtor(g, 'tut_3', {});
  go.update(2.4); go.draw(r);
});

// 5. Reame di Cristallo & Via del Cristallo BFS navigability, self-intersection & void exclusion
run('Reame di Cristallo & Via del Cristallo BFS r=12, self-intersection & void exclusion', () => {
  const WZ = vm.runInContext('WORLD_ZONES', sb);
  const C = vm.runInContext('Collide', sb);
  const R = 12, S = 12;
  const bfsReach = (Z, start, targets, voids) => {
    checkNoSelfIntersect(Z.col.outer, Z.id);
    assert((Z.col.occ || []).length > 0, `${Z.id}: expected depth occluders col.occ`);
    const free = (x, y) => { const q = C.resolve(Z.col, x, y, R); return Math.hypot(q[0] - x, q[1] - y) <= 2; };
    assert(free(...start), `${Z.id}: start ${start} blocked`);
    const queue = [C.resolve(Z.col, ...start, R)], seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
        const x = queue[i][0] + dx, y = queue[i][1] + dy;
        const k = Math.round(x / S) + ',' + Math.round(y / S);
        if (x < 0 || y < 0 || x > Z.w || y > Z.h || seen.has(k)) continue;
        seen.add(k); if (free(x, y)) queue.push([x, y]);
      }
    }
    for (const [label, tx, ty, tol] of targets) {
      const ok = queue.some(p => Math.hypot(p[0] - tx, p[1] - ty) <= tol);
      assert(ok, `${Z.id}: target "${label}" (${tx},${ty}) unreachable with r=${R}`);
    }
    for (const [label, vx, vy] of voids) {
      assert(!free(vx, vy), `${Z.id}: void/water point "${label}" (${vx},${vy}) must NOT be walkable`);
    }
  };
  bfsReach(
    WZ.reame_di_cristallo,
    [960, 318],
    [
      ['north exit', 960, 272, 48], ['south exit', 960, 1035, 48],
      ['central rose medallion', 960, 507, 26], ['central octagonal plaza', 960, 815, 26],
      ['upper-right crystal ramp', 1475, 368, 30], ['upper-left crystal ramp', 445, 360, 30],
      ['left checkered platform', 625, 505, 26], ['left lower stair landing', 560, 710, 28],
      ['lower-left octagon stair', 460, 990, 28], ['lower-right octagon stair', 1475, 990, 28]
    ],
    [
      ['cosmic void left', 220, 620], ['cosmic void right', 1700, 620],
      ['gap between central bridges', 760, 650], ['gap upper-right', 1200, 300]
    ]
  );
  bfsReach(
    WZ.via_del_cristallo,
    [462, 375],
    [
      ['NW exit', 402, 333, 48], ['SE exit', 1725, 776, 48],
      ['central intersection', 960, 548, 28], ['upper tree stairs', 1055, 430, 30],
      ['runic circle center', 710, 952, 28], ['runic circle left rim', 622, 952, 28]
    ],
    [
      ['water NE', 1260, 420], ['water SW under bridge', 560, 700],
      ['water SE below bridge', 1260, 820], ['water far left', 240, 520]
    ]
  );
});

const failed = tests.filter(t => !t.ok);
console.log(`\nSUMMARY: ${tests.length - failed.length}/${tests.length} passed`);
if (failed.length) process.exit(1);
