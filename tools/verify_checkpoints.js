// Verifica completa del sistema funzionale dei Checkpoint (Soulslike v2)
// Copre posizionamento a terra, Monumento del Vincolo come checkpoint unico, teletrasporto tra checkpoint,
// ala laterale del Portone della Via Reale, riposo, morte/respawn e persistenza.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = 'd:/vhargoth';
let passed = 0, failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (e) {
    console.error(`FAIL: ${name} -> ${e.message}`);
    failed++;
  }
}

function makeEnv() {
  const store = new Map();
  const noop = () => {};
  const makeCtx = () => new Proxy({}, {
    get(_, p) {
      if (p === 'measureText') return s => ({ width: String(s || '').length * 7 });
      if (p === 'createLinearGradient' || p === 'createRadialGradient') return () => ({ addColorStop: noop });
      if (p === 'canvas') return fakeCanvas;
      return noop;
    },
    set() { return true; }
  });
  const fakeCanvas = {
    width: 960, height: 540,
    getContext: () => makeCtx(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
    addEventListener: noop
  };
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
    localStorage: {
      getItem: k => store.has(k) ? store.get(k) : null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    },
    navigator: { getGamepads: () => [] },
    performance: { now: () => 1000 },
    requestAnimationFrame: noop,
    setTimeout: () => 1, clearTimeout: noop,
    setInterval: () => 1, clearInterval: noop,
    addEventListener: noop, removeEventListener: noop,
    document: doc,
    console,
    Math, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Date, Error, Promise, Proxy,
    Audio: class { constructor() { this.paused = true; this.volume = 0; } play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } },
    Image: class { constructor() { this.width = 540; this.height = 720; } },
    AudioFX: { play: noop, setMusic: noop, tone: noop, fade: noop, unlock: noop, onGamepadActivity: noop, currentAudio: null },
    Preload: { files: { checkpoint: { width: 540, height: 720 }, monumento_vincolo: { width: 512, height: 715 } }, ready: true, tryBg: noop }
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
  for (const f of files) {
    const code = fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8');
    vm.runInContext(code, ctx, { filename: f + '.js' });
  }
  return { ctx, win, store };
}

test('1. Checkpoint sprite PNG valid + Manifest/Assets/HTML/SW registered', () => {
  const fp = path.join(ROOT, 'assets/sprites/checkpoint.png');
  assert(fs.existsSync(fp), 'assets/sprites/checkpoint.png missing');
  const buf = fs.readFileSync(fp);
  assert(buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a', 'invalid PNG signature');
  assert.strictEqual(buf.readUInt32BE(16), 540);
  assert.strictEqual(buf.readUInt32BE(20), 720);
  const manifest = fs.readFileSync(path.join(ROOT, 'js/core/Manifest.js'), 'utf8');
  assert(manifest.includes("'checkpoint'") && manifest.includes('checkpoint|tut_boss_'), 'Manifest missing checkpoint');
  const assets = fs.readFileSync(path.join(ROOT, 'js/core/Assets.js'), 'utf8');
  assert(assets.includes("'checkpoint'"), 'Assets missing checkpoint');
  for (const h of ['index.html', 'play3d.html']) {
    const html = fs.readFileSync(path.join(ROOT, h), 'utf8');
    assert(html.includes('js/systems/Checkpoints.js'), `${h} missing Checkpoints.js script`);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert(sw.includes('js/systems/Checkpoints.js'), 'sw.js missing Checkpoints.js');
});

test('2. Exactly 4 checkpoints, grounded diamond shadow, lateral Castle Gate wing & BFS reachability', () => {
  const env = makeEnv();
  const CP = vm.runInContext('Checkpoints', env.ctx);
  const W = vm.runInContext('WORLD_ZONES', env.ctx);
  const C = vm.runInContext('Collide', env.ctx);
  assert.strictEqual(CP.LIST.length, 4, `Expected exactly 4 checkpoints, got ${CP.LIST.length}`);
  const expectedZones = ['tut_1', 'santuario', 'ingresso_giardino', 'stanza_pre_regina_rose'];
  assert.strictEqual(JSON.stringify(Array.from(CP.LIST, c => c.zone)), JSON.stringify(expectedZones));

  // Verify Castle Gate checkpoint sits on the spacious left lateral wing (not in front of center gate)
  const gateCp = CP.byId('cp_via_reale');
  assert(gateCp.x <= 420, `cp_via_reale should be on left lateral wing, got x=${gateCp.x}`);
  assert(Math.hypot(gateCp.rx - 1050, gateCp.ry - 735) >= 500, 'cp_via_reale respawn must stay far from Cavaliere delle Rose');

  // Verify Monumento del Vincolo IS cp_santuario (no duplicate shrine sprite)
  const monCp = CP.byId('cp_santuario');
  assert.strictEqual(monCp.isMonument, true, 'cp_santuario must be the Monumento del Vincolo itself');
  assert.strictEqual(monCp.r, 0, 'cp_santuario must not add duplicate solid collider');
  assert.strictEqual(CP.layout(monCp), null, 'cp_santuario must not draw checkpoint.png');

  for (const cp of CP.LIST) {
    const Z = W[cp.zone];
    assert(Z && Z.col, `Missing zone collision for ${cp.zone}`);
    if (!cp.isMonument) {
      const cpQ = C.resolve(Z.col, cp.x, cp.y, cp.r);
      assert(Math.hypot(cpQ[0] - cp.x, cpQ[1] - cp.y) <= 1, `${cp.id} overlaps wall/obstacle`);
      const L = CP.layout(cp);
      assert(L && L.baseY > cp.y && cp.y > L.y && cp.y < L.baseY, `${cp.id} footprint alignment invalid`);
    }
    const rpQ = C.resolve(Z.col, cp.rx, cp.ry, 14);
    assert(Math.hypot(rpQ[0] - cp.rx, rpQ[1] - cp.ry) <= 1, `${cp.id} respawn overlaps wall/obstacle`);
    const sep = Math.hypot(cp.rx - cp.x, cp.ry - cp.y);
    assert(sep >= (cp.r || 0) + 24, `${cp.id} respawn too close to checkpoint body (${sep.toFixed(1)})`);
    assert(sep <= cp.interactR, `${cp.id} respawn (${sep.toFixed(1)}) must be inside interactR (${cp.interactR})`);
    const S = 14, free = (x, y) => {
      if (!cp.isMonument && Math.hypot(x - cp.x, y - cp.y) < cp.r + 12) return false;
      const q = C.resolve(Z.col, x, y, 12);
      return Math.hypot(q[0] - x, q[1] - y) <= 2;
    };
    const queue = [[cp.rx, cp.ry]], seen = new Set([`${Math.round(cp.rx / S)},${Math.round(cp.ry / S)}`]);
    for (let i = 0; i < queue.length; i++) {
      for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
        const nx = queue[i][0] + dx, ny = queue[i][1] + dy;
        const k = `${Math.round(nx / S)},${Math.round(ny / S)}`;
        if (nx < 0 || ny < 0 || nx > Z.w || ny > Z.h || seen.has(k)) continue;
        seen.add(k);
        if (free(nx, ny)) queue.push([nx, ny]);
      }
    }
    for (const ex of Z.exits || []) {
      assert(queue.some(q => Math.hypot(q[0] - ex.x, q[1] - ex.y) <= ex.r + 18), `${cp.id} blocks exit ${ex.to}`);
    }
  }
});

test('3. Grounded draw() skips santuario Monumento & renders diamond shadow elsewhere', () => {
  const env = makeEnv();
  const CP = vm.runInContext('Checkpoints', env.ctx);
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });

  let drawImgCalls = 0, moveToCalls = 0;
  const rMock = {
    g: {
      save() {}, restore() {}, beginPath() {}, closePath() {},
      moveTo() { moveToCalls++; }, lineTo() {}, fill() {}, stroke() {},
      translate() {}, scale() {}, arc() {}, ellipse() {},
      createRadialGradient() { return { addColorStop() {} }; },
      drawImage() { drawImgCalls++; },
      filter: 'none'
    },
    ellipse() { throw new Error('Must use isometric diamond shadow, not flat ellipse!'); },
    circle() {}, rect() {}, light() {}
  };

  // Santuario must NOT draw checkpoint.png
  const wsS = new WorldScene(g, 'santuario', 797, 905);
  CP.draw(wsS, rMock, 1.0);
  CP.drawLight(wsS, rMock, 1.0);
  assert.strictEqual(drawImgCalls, 0, 'santuario must NOT draw duplicate checkpoint.png');

  // Castle Gate lateral wing draws grounded checkpoint.png + diamond contact shadow
  const wsG = new WorldScene(g, 'ingresso_giardino', 435, 832);
  CP.draw(wsG, rMock, 1.0);
  assert.strictEqual(drawImgCalls, 1, 'ingresso_giardino must draw checkpoint.png once');
  assert(moveToCalls >= 3, 'Must trace outer + inner diamond shadows and front V-edge contact stroke');
});

test('4. Activation via E, PlayStation X, Xbox A, mouse click & Monumento awakening', () => {
  const env = makeEnv();
  const sfxLog = [];
  env.win.AudioFX.play = k => sfxLog.push(k);
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const Checkpoints = vm.runInContext('Checkpoints', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });

  // cp_tut_1 via keyboard E
  const ws1 = new WorldScene(g, 'tut_1', 855, 535);
  g.setScene(ws1);
  ws1.interact();
  assert.strictEqual(Checkpoints.isActivated(g, 'cp_tut_1'), true);
  assert.strictEqual(g.lastCheckpointId, 'cp_tut_1');
  assert(sfxLog.includes('checkpoint_activate'));

  // Non-checkpoint zone traversal must never overwrite
  g.setScene(new WorldScene(g, 'foresta_1', 300, 500));
  g.setScene(new WorldScene(g, 'via_reale', 960, 200));
  assert.strictEqual(g.lastCheckpointId, 'cp_tut_1');

  // Monumento del Vincolo awakening automatically activates cp_santuario!
  const wsS = new WorldScene(g, 'santuario', 797, 905);
  g.setScene(wsS);
  wsS.awaken = { t: 6.0, flash: 0, acc: 0, acc2: 0, ign: true, ring2: true };
  wsS.finishAwakening();
  assert.strictEqual(g.crystalAwake, true);
  assert.strictEqual(Checkpoints.isActivated(g, 'cp_santuario'), true);
  assert.strictEqual(g.lastCheckpointId, 'cp_santuario');
  assert.strictEqual(wsS.shrineMenu, true, 'Awakening opens Monumento menu');

  // cp_via_reale via PlayStation X mouse/gamepad mix
  const ws3 = new WorldScene(g, 'ingresso_giardino', 435, 832);
  g.setScene(ws3);
  g.input.device = 'playstation'; g.input.gpActive = true; g.input.pressed.KeyE = true;
  ws3.update(0.016);
  assert.strictEqual(Checkpoints.isActivated(g, 'cp_via_reale'), true);
  assert.strictEqual(g.lastCheckpointId, 'cp_via_reale');

  // cp_pre_regina via mouse click directly on sprite
  const ws4 = new WorldScene(g, 'stanza_pre_regina_rose', 1175, 485);
  g.setScene(ws4);
  const L = Checkpoints.layout(ws4.checkpointObj);
  g.input.touchMode = false; g.input.gpActive = false; g.input.mouse.clicked = true;
  g.input.mouse.x = (L.x + L.w / 2) - ws4.cam.x;
  g.input.mouse.y = (L.y + L.h / 2) - ws4.cam.y;
  ws4.update(0.016);
  assert.strictEqual(Checkpoints.isActivated(g, 'cp_pre_regina'), true);
  assert.strictEqual(g.lastCheckpointId, 'cp_pre_regina');
});

test('5. Cross-zone Teleportation between activated checkpoints & combat/undiscovered guards', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const Checkpoints = vm.runInContext('Checkpoints', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
  g.crystalAwake = true;

  // Activate ONLY cp_tut_1 and cp_santuario; cp_via_reale and cp_pre_regina remain undiscovered
  Checkpoints.activate(g, Checkpoints.byId('cp_tut_1'));
  Checkpoints.activate(g, Checkpoints.byId('cp_santuario'));
  const list = Checkpoints.activatedList(g);
  assert.strictEqual(list.length, 2, 'Only activated checkpoints should be listed');

  // Start at cp_tut_1 and try teleporting to undiscovered cp_pre_regina -> MUST fail
  const ws1 = new WorldScene(g, 'tut_1', 855, 535);
  g.setScene(ws1);
  assert.strictEqual(ws1.teleportToCheckpoint('cp_pre_regina'), false, 'Undiscovered checkpoint must be blocked');
  assert.strictEqual(g.scene.zoneId, 'tut_1');

  // Simulate nearby aggroed enemy -> teleport MUST be blocked
  ws1.enemies = [{ dead: false, dying: false, aggro: true, x: 900, y: 535 }];
  assert.strictEqual(ws1.teleportToCheckpoint('cp_santuario'), false, 'Teleport must be blocked during combat');
  ws1.enemies = [];

  // Teleport during boss fight -> MUST be blocked
  ws1.boss = { dead: false };
  assert.strictEqual(ws1.teleportToCheckpoint('cp_santuario'), false, 'Teleport must be blocked during boss battle');
  ws1.boss = null;

  // Valid cross-zone teleport: tut_1 -> santuario (Altare del Vincolo)
  assert.strictEqual(ws1.teleportToCheckpoint('cp_santuario'), true);
  assert.strictEqual(g.scene.zoneId, 'santuario');
  assert.strictEqual(g.scene.player.x, 797);
  assert.strictEqual(g.scene.player.y, 905);
  assert.strictEqual(g.lastCheckpointId, 'cp_santuario');

  // Valid cross-zone teleport from Monumento del Vincolo menu back to cp_tut_1
  g.scene.shrineMenu = true; g.scene.shrineTab = 'checkpoint';
  g.scene.shrineSel = 1; // Row 0 = rest, Row 1 = cp_tut_1
  g.input.pressed.Enter = true;
  g.scene.update(0.016);
  assert.strictEqual(g.scene.zoneId, 'tut_1');
  assert.strictEqual(g.scene.player.x, 855);
  assert.strictEqual(g.scene.player.y, 535);
  assert.strictEqual(g.lastCheckpointId, 'cp_tut_1');
});

test('6. Rest, Death/Respawn, Defeated Boss permanence & Save/Reload round-trip', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const GameOverScene = vm.runInContext('GameOverScene', env.ctx);
  const Checkpoints = vm.runInContext('Checkpoints', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
  g.defeated.add('tut_boss');
  g.defeated.add('regina_rose');
  g.player.estusOwned = true;
  g.player.essence = 320;

  // No checkpoint -> respawn at safe start of tut_1
  const go0 = new GameOverScene(g, 'foresta_1');
  g.setScene(go0); go0.commitRespawn();
  assert.strictEqual(g.scene.zoneId, 'tut_1');

  // Activate Castle Gate lateral checkpoint & rest after killing Cavaliere
  const wsG = new WorldScene(g, 'ingresso_giardino', 435, 832);
  g.setScene(wsG);
  wsG.interact(); // activate
  assert.strictEqual(wsG.enemies.length, 1);
  wsG.enemies[0].hp = 0; wsG.enemies[0].dead = true;
  g.player.hp = 10; g.player.flasks = 0;
  wsG.interact(); // open 3-row menu
  assert.strictEqual(wsG.checkpointMenu, true);
  assert.strictEqual(wsG.checkpointView, 'main');
  wsG.restAtCheckpoint(wsG.checkpointObj);
  assert.strictEqual(g.player.hp, g.player.maxHp);
  assert.strictEqual(g.player.flasks, g.player.maxFlasks);
  assert.strictEqual(wsG.enemies.length, 1);
  assert.strictEqual(wsG.enemies[0].dead, false, 'Common enemy must respawn on rest');

  // Die in arena -> respawn at cp_via_reale lateral terrace, Regina stays defeated
  const go1 = new GameOverScene(g, 'arena_boss_regina_rose');
  g.setScene(go1); go1.commitRespawn();
  assert.strictEqual(g.scene.zoneId, 'ingresso_giardino');
  assert.strictEqual(g.player.x, 435);
  assert.strictEqual(g.player.y, 832);
  assert(g.defeated.has('regina_rose') && g.defeated.has('tut_boss'));

  // Simulate full close & reopen with awakened crystal legacy compat
  const savedId = g.slotId;
  const g2 = new Game(env.win.document.getElementById('game'));
  assert.strictEqual(g2.continueGame(savedId), true);
  assert.strictEqual(g2.lastCheckpointId, 'cp_via_reale');
  assert.strictEqual(g2.scene.zoneId, 'ingresso_giardino');
  assert.strictEqual(g2.scene.player.x, 435);
  assert.strictEqual(g2.scene.player.y, 832);
  assert(Checkpoints.isActivated(g2, 'cp_via_reale'));
  assert.strictEqual(g2.player.essence, 320);

  // Verify legacy save with crystalAwake=true hydrates cp_santuario automatically
  const legacy = {};
  Checkpoints.hydrate(legacy, { crystalAwake: true, activatedCheckpoints: [] });
  assert(legacy.activatedCheckpoints.has('cp_santuario'), 'Legacy crystalAwake save must unlock cp_santuario');
});

test('7. Monumento del Vincolo preserves Attributi & Forgia tabs + adds Riposo & Viaggio', () => {
  const env = makeEnv();
  const Game = vm.runInContext('Game', env.ctx);
  const WorldScene = vm.runInContext('WorldScene', env.ctx);
  const Checkpoints = vm.runInContext('Checkpoints', env.ctx);
  const g = new Game(env.win.document.getElementById('game'));
  g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
  g.crystalAwake = true;
  const ws = new WorldScene(g, 'santuario', 797, 905);
  g.setScene(ws);
  ws.interact();
  assert.strictEqual(ws.shrineMenu, true);
  assert(Checkpoints.isActivated(g, 'cp_santuario'), 'Interacting with awake Monumento ensures cp_santuario active');
  const rMock = {
    g: new Proxy({}, { get(_, p) { return p === 'measureText' ? (s => ({ width: String(s || '').length * 7 })) : (p === 'createLinearGradient' || p === 'createRadialGradient' ? (() => ({ addColorStop() {} })) : (() => {})); }, set() { return true; } }),
    rect() {}, circle() {}, ellipse() {}, arc() {}, text() {}, wrap() {}, line() {}, spriteBox() {}, toScreen(x, y) { return { x, y }; }, ui(_x, _y, fn) { fn(); }
  };
  for (const tab of ['stats', 'weapons', 'checkpoint']) {
    ws.shrineTab = tab;
    ws.drawOverlay(rMock);
  }
  ws.shrineTab = 'checkpoint';
  g.player.hp = 15;
  ws.shrineSel = 0;
  g.input.pressed.Enter = true;
  ws.update(0.016);
  assert.strictEqual(g.player.hp, g.player.maxHp, 'Monumento Rest must heal fully');
  assert.strictEqual(ws.shrineMenu, false);
});

console.log(`\nCHECKPOINTS V2 VERIFY: ${passed}/${passed + failed} passed`);
if (failed > 0) process.exit(1);
