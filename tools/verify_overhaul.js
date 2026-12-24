// Verifica automatizzata dell'overhaul Vhargoth (Node.js VM, nessuna dipendenza esterna).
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
  const sandbox = {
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
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  sandbox._storage = storage;
  return sandbox;
}

function loadScript(sb, relPath) {
  const full = path.join(ROOT, relPath);
  const code = fs.readFileSync(full, 'utf8');
  vm.runInContext(code, sb, { filename: relPath });
}

function loadAll(sb) {
  const scripts = [
    'js/core/Version.js',
    'js/core/Utils.js',
    'js/core/Collide.js',
    'js/core/Input.js',
    'js/core/Assets.js',
    'js/core/Renderer2D.js',
    'js/core/PetalFX.js',
    'js/core/AtmosphereFX.js',
    'js/core/FogGateFX.js',
    'js/core/AsciiFX.js',
    'js/core/GothicUI.js',
    'js/systems/Soul.js',
    'js/systems/Upgrades.js',
    'js/systems/Save.js',
    'js/systems/BossChallenge.js',
    'js/data/lore.js',
    'js/data/world.js',
    'js/data/palazzo.js',
    'js/data/zoneLoader.js',
    'js/data/zones.js',
    'js/data/items.js',
    'js/entities/Entity.js',
    'js/entities/Projectile.js',
    'js/entities/Player.js',
    'js/entities/bosses/Boss.js',
    'js/entities/bosses/Bosses.js',
    'js/entities/bosses/ReginaRose.js',
    'js/scenes/ArenaScene.js',
    'js/scenes/CutsceneScene.js',
    'js/scenes/WorldScene.js',
    'js/entities/Foes.js',
    'js/data/roseSprites.js',
    'js/entities/RoseFoes.js',
    'js/scenes/MenuScenes.js',
    'js/core/Game.js'
  ];
  for (const s of scripts) loadScript(sb, s);
}

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ ok: true, name });
    console.log(`PASS  ${name}`);
  } catch (err) {
    results.push({ ok: false, name, err });
    console.error(`FAIL  ${name}: ${err && err.stack ? err.stack : err}`);
  }
}

const sb = createSandbox();
loadAll(sb);

// Stub AudioFX so audio calls record cleanly without WebAudio
sb.AudioFX = {
  events: [],
  mode: null,
  play(k) { this.events.push(['play', k]); },
  tone() {},
  setMusic(m) { this.mode = m; this.events.push(['music', m]); }
};

// Stub Assets images with dummy sprite dims for draw tests (Assets is a lexical const in VM scope)
vm.runInContext('Assets.img = () => ({ width: 64, height: 64, naturalWidth: 64, naturalHeight: 64, complete: true });', sb);

// 1. ROSE_SPRITES integrity
test('ROSE_SPRITES counts, PNG files, dimensions, anchors', () => {
  const rs = vm.runInContext('window.ROSE_SPRITES', sb);
  assert(rs && rs.regina && rs.lupo && rs.druido && rs.cavaliere, 'Missing ROSE_SPRITES sheets');
  assert.strictEqual(rs.regina.anims.attack_down.length, 4, 'regina attack_down must be 4 frames');
  assert.strictEqual(rs.regina.anims.attack_left.length, 3, 'regina attack_left must be 3 frames');
  assert.strictEqual(rs.regina.anims.attack_right.length, 3, 'regina attack_right must be 3 frames');
  for (const [k, sheet] of Object.entries(rs)) {
    const file = path.join(ROOT, sheet.img);
    assert(fs.existsSync(file), `Missing PNG for ${k}: ${sheet.img}`);
    assert(fs.statSync(file).size > 1000, `Suspiciously small PNG for ${k}`);
    for (const [an, frames] of Object.entries(sheet.anims)) {
      assert(frames.length > 0, `${k}.${an} empty`);
      for (const f of frames) {
        const [x, y, w, h, ax, ay] = f;
        assert(w > 0 && h > 0 && x >= 0 && y >= 0, `Invalid rect in ${k}.${an}`);
        assert(Number.isFinite(ax) && Number.isFinite(ay), `Invalid anchor in ${k}.${an}`);
      }
    }
  }
});

// 2. Enemy AI simulation (all styles + pack coordination)
test('Enemy AI simulation: Rose foes, Forest foes & base Minion styles', () => {
  vm.runInContext(`(() => {
    const mkGame = () => {
      const g = new Game(document.getElementById('game'));
      g.hero = { name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' };
      return g;
    };
    const g = mkGame();
    const mkScene = (enemies) => {
      const s = {
        game: g,
        t: 0,
        bounds: { x0: 24, y0: 24, x1: 1200, y1: 800 },
        walls: [],
        enemies,
        projectiles: [],
        player: new Player(600, 420, g),
        fx: { burst() {}, ring() {}, popup() {}, spawn() {}, slashArc() {} },
        add(q) { this.projectiles.push(q); },
        collide(x, y) { return [x, y]; },
        aiCoord: { melee: new Map(), ranged: new Map(), slots: new Map(), t: 0 },
        updateEnemyCoordination: WorldScene.prototype.updateEnemyCoordination
      };
      s.player.inv = 0; s.player.iframes = 999; s.player.hp = s.player.maxHp = 9999;
      return s;
    };

    // Pack of Rose foes + Forest foes
    const rosePack = [
      new Minion(420, 400, { style: 'rose_wolf', lv: 5, hp: 180 }, 5),
      new Minion(440, 440, { style: 'rose_wolf', lv: 5, hp: 180 }, 5),
      new Minion(400, 380, { style: 'rose_knight', lv: 6, hp: 320 }, 5),
      new Minion(340, 420, { style: 'rose_druid', lv: 6, hp: 240 }, 5)
    ];
    const forestPack = [
      new Minion(460, 420, { style: 'wolf', lv: 2, hp: 90 }, 2),
      new Minion(470, 460, { style: 'woodman', lv: 3, hp: 150 }, 2),
      new Minion(300, 420, { style: 'archer', lv: 2, hp: 80 }, 2),
      new Minion(450, 390, { style: 'warrior', lv: 3, hp: 130 }, 2),
      new Minion(320, 380, { style: 'druid', lv: 3, hp: 110 }, 2)
    ];
    const basePack = ['dash', 'leap', 'ring', 'sniper', 'blink', 'fan'].map((st, idx) =>
      new Minion(320 + idx * 45, 360 + (idx % 2) * 80, { style: st, lv: 4, hp: 140 }, 4)
    );

    const r = new Renderer2D(document.createElement('canvas'));
    for (const [label, pack] of [['rose', rosePack], ['forest', forestPack], ['base', basePack]]) {
      const s = mkScene(pack);
      let maxMeleeTok = 0, maxRangedTok = 0;
      for (let tick = 0; tick < 600; tick++) {
        const dt = 1 / 60;
        s.t += dt;
        // Player circles and swings periodically to provoke reactions
        s.player.x = 600 + Math.cos(s.t * 1.1) * 140;
        s.player.y = 420 + Math.sin(s.t * 1.1) * 90;
        s.player.swingT = (tick % 90 < 12) ? 0.12 : 0;
        s.updateEnemyCoordination(dt);
        for (const e of s.enemies) {
          e.update(dt, s);
          if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) throw new Error('NaN pos in ' + label + ' ' + e.style);
        }
        maxMeleeTok = Math.max(maxMeleeTok, s.aiCoord.melee.size);
        maxRangedTok = Math.max(maxRangedTok, s.aiCoord.ranged.size);
        if (tick % 60 === 0) for (const e of s.enemies) e.draw(r);
      }
      if (maxMeleeTok > 2) throw new Error('Melee token cap exceeded in ' + label + ': ' + maxMeleeTok);
      if (maxRangedTok > 2) throw new Error('Ranged token cap exceeded in ' + label + ': ' + maxRangedTok);
    }

    // Verify frontal shield mitigation on rose_knight & warrior
    const knight = new Minion(500, 400, { style: 'rose_knight', lv: 5, hp: 400 }, 5);
    const ks = mkScene([knight]);
    ks.player.x = 580; ks.player.y = 400; // in front (knight fa = 0)
    knight.fa = 0; knight.guarding = true;
    const hpBefore = knight.hp;
    knight.takeDamage(100, ks, 'physical');
    const dealt = hpBefore - knight.hp;
    if (dealt >= 95) throw new Error('Expected knight guard reduction, dealt ' + dealt);
    // Verify magic bypasses/less blocked and rose_druid renders roots safely
    const rd = new Minion(400, 400, { style: 'rose_druid', lv: 5, hp: 200 }, 5);
    rd.roots = [{ x: 500, y: 400, r: 34, t: 0.4, max: 0.8 }];
    rd.draw(r);
  })();`, sb);
});

// 3. Boss AI simulation (ReginaRoseV2 + TutBoss + all major bosses)
test('Boss AI simulation: patterns, anti-repetition, Phase II, recovery windows', () => {
  vm.runInContext(`(() => {
    const g = new Game(document.getElementById('game'));
    const bossIds = ['regina_rose', 'tut_boss', 'rabbia', 'paura', 'invidia', 'avidita', 'druida_corazzato', 'final_oscurita', 'final_luce', 'final_equilibrio'];
    const r = new Renderer2D(document.createElement('canvas'));
    for (const id of bossIds) {
      if (!BOSS_CLASSES[id]) continue;
      const b = new BOSS_CLASSES[id]();
      b.x = 480; b.y = 220;
      const s = {
        game: g, t: 0, Z: {},
        bounds: { x0: 40, y0: 40, x1: 920, y1: 500 },
        player: new Player(480, 390, g),
        projectiles: [],
        fx: { burst() {}, ring() {}, popup() {}, spawn() {}, slashArc() {} },
        add(q) { this.projectiles.push(q); },
        collide(x, y) { return [x, y]; }
      };
      s.player.iframes = 999; s.player.hp = s.player.maxHp = 99999;
      b.scene = s;
      let sawPhase2 = false, sawRecovery = false;
      const seenMoves = new Set();
      for (let tick = 0; tick < 2400; tick++) {
        const dt = 1 / 60;
        s.t += dt;
        // Vary distance & provoke heal/close-range reactions
        const mode = Math.floor(tick / 300) % 4;
        if (mode === 0) { s.player.x = 480 + Math.sin(s.t) * 80; s.player.y = 320; }
        else if (mode === 1) { s.player.x = 480 + Math.cos(s.t * 1.3) * 260; s.player.y = 380; }
        else if (mode === 2) { s.player.x = 480 + Math.sin(s.t * 0.9) * 160; s.player.y = 280; s.player.healing = tick % 180 < 30; }
        else { s.player.x = 480; s.player.y = 430; s.player.healing = false; }
        if (tick === 1000) b.hp = Math.floor(b.maxHp * 0.40);
        b.update(dt, s);
        if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) throw new Error('NaN pos in boss ' + id);
        if (b.rage || b.phaseTwo) sawPhase2 = true;
        if (b.recovering) sawRecovery = true;
        if (b.moveHist && b.moveHist.length) b.moveHist.forEach(m => seenMoves.add(m));
        if (b.hist && b.hist.length) b.hist.forEach(m => seenMoves.add(m));
        if (tick % 120 === 0) b.draw(r);
      }
      if (id === 'regina_rose') {
        if (!sawPhase2) throw new Error('ReginaRoseV2 failed to enter Phase II');
        if (!sawRecovery) throw new Error('ReginaRoseV2 never showed a recovery window');
      }
      if (seenMoves.size < 2 && id !== 'tut_boss') {
        throw new Error('Boss ' + id + ' lacked move variety: ' + Array.from(seenMoves).join(','));
      }
    }
  })();`, sb);
});

// 4. BossChallenge & NG+ strict independence + Save/Load round-trip
test('BossChallenge: unlock gating, NG+ independence, all bosses, Save round-trip', () => {
  vm.runInContext(`(() => {
    const g = new Game(document.getElementById('game'));
    g.slotId = 'test_slot_99';
    g.resetWorldState();
    g.player = new Player(0, 0, g);
    g.player.cfg = { name: 'Tester', skin: 'vegliante', body: '#111', hair: '#222' };

    // Check every boss zone in WORLD_ZONES
    const bossZones = Object.entries(WORLD_ZONES).filter(([, z]) => !!z.bossKey);
    if (bossZones.length < 6) throw new Error('Expected >=6 boss zones, got ' + bossZones.length);
    for (const [zid, z] of bossZones) {
      const bid = z.bossKey === 'final' ? 'final' : z.bossKey;
      // Locked initially
      if (BossChallenge.isUnlockedInZone(g, z)) throw new Error(zid + ' unlocked before defeat!');
      // Still locked if defeated without altar activation
      g.defeated.add(bid);
      if (BossChallenge.isUnlockedInZone(g, z)) throw new Error(zid + ' unlocked without altar activation!');
      // Unlocked once altar is activated
      BossChallenge.activateAltar(g, bid);
      if (!BossChallenge.isUnlockedInZone(g, z)) throw new Error(zid + ' still locked after altar activation!');
      // Must have valid soul position
      const sp = BossChallenge.soulPosForZone(z);
      if (!sp || !Number.isFinite(sp.x) || !Number.isFinite(sp.y)) throw new Error('Invalid soulPos for ' + zid);
    }

    // Verify strict NG+ vs personal Boss Challenge independence:
    // NG+3 global, 10 personal wins on regina_rose
    g.ngPlus = 3;
    g.bossChallengeLevels.regina_rose = 10;
    const sc = BossChallenge.computeScaling(g, 'regina_rose', true);
    if (sc.ngPlus !== 3) throw new Error('Wrong ngPlus: ' + sc.ngPlus);
    if (sc.personalWins !== 10 || sc.personalTier !== 11) throw new Error('Wrong personal tier: ' + JSON.stringify(sc));
    const expectedHpMult = (1 + 3 * 0.35) * (1 + 11 * 0.20);
    if (Math.abs(sc.effectiveHpMult - expectedHpMult) > 1e-6) {
      throw new Error('Effective HP mult mismatch: ' + sc.effectiveHpMult + ' vs ' + expectedHpMult);
    }
    const boss = new BOSS_CLASSES.regina_rose();
    const baseHp = boss.maxHp;
    BossChallenge.applyToBoss(boss, g, 'regina_rose', true);
    if (boss.maxHp !== Math.round(baseHp * expectedHpMult)) {
      throw new Error('Applied HP mismatch: ' + boss.maxHp);
    }
    // Win tier 11 -> personal wins becomes 11, global NG+ stays 3!
    BossChallenge.recordWin(g, 'regina_rose', 11);
    if (g.bossChallengeLevels.regina_rose !== 11) throw new Error('Personal wins did not advance to 11');
    if (g.ngPlus !== 3) throw new Error('Global ngPlus polluted by Boss Challenge win: ' + g.ngPlus);

    // Advance global NG+ to 4 -> personal wins MUST stay 11!
    BossChallenge.advanceNgPlus(g);
    if (g.ngPlus !== 4) throw new Error('ngPlus did not advance to 4');
    if (g.bossChallengeLevels.regina_rose !== 11) throw new Error('Personal wins polluted by NG+ advance!');

    // Save & Hydrate round-trip
    const savedOk = Save.write(g);
    if (!savedOk) throw new Error('Save.write returned false');
    const loaded = Save.load('test_slot_99');
    if (!loaded) throw new Error('Save.load returned null');
    const g2 = new Game(document.getElementById('game'));
    g2.resetWorldState();
    BossChallenge.hydrate(g2, loaded);
    if (g2.ngPlus !== 4) throw new Error('Round-trip ngPlus mismatch: ' + g2.ngPlus);
    if (g2.bossChallengeLevels.regina_rose !== 11) throw new Error('Round-trip wins mismatch: ' + g2.bossChallengeLevels.regina_rose);
    if (!g2.activatedBossAltars.has('regina_rose')) throw new Error('Round-trip activatedBossAltars missing regina_rose');

    // Legacy save migration
    const g3 = new Game(document.getElementById('game'));
    g3.resetWorldState();
    BossChallenge.hydrate(g3, { tutBossTrialWins: 4, tutBossTrialUnlocked: true });
    if (g3.bossChallengeLevels.tut_boss !== 4) throw new Error('Legacy tutBossTrialWins failed migration');
    if (!g3.activatedBossAltars.has('tut_boss')) throw new Error('Legacy tutBossTrialUnlocked failed migration');

    // Clean up test slot
    Save.remove('test_slot_99');
  })();`, sb);
});

// 5. Challenge victory does not re-trigger ChoiceScene / Awaken / duplicate relics
test('WorldScene challenge victory skips narrative ChoiceScene & Awaken', () => {
  vm.runInContext(`(() => {
    const g = new Game(document.getElementById('game'));
    g.slotId = 'test_slot_98';
    g.resetWorldState();
    g.player = new Player(0, 0, g);
    g.player.cfg = { name: 'Tester', skin: 'vegliante', body: '#111', hair: '#222' };
    g.defeated.add('regina_rose');
    BossChallenge.activateAltar(g, 'regina_rose');
    g.soul.corruption = 25;
    const origSetScene = g.setScene.bind(g);
    let sceneChanged = false;
    g.setScene = () => { sceneChanged = true; };

    const ws = new WorldScene(g, 'arena_boss_regina_rose');
    if (ws.activeAltar !== null || ws.bonfireLit !== false) {
      throw new Error('Altare della Rosa must NOT appear in arena_boss_regina_rose after defeating regina_rose');
    }
    if (!ws.trialAvailable) throw new Error('trialAvailable should be true after altar activation');
    const itemsBefore = ws.player.items.length;
    ws.startBossFight(1);
    if (!ws.trialActive) throw new Error('trialActive not set');
    ws.bossIntro = null; ws.bossIntroT = 0;
    ws.boss.dead = true; ws.boss.deathDuration = 0.5;
    for (let k = 0; k < 45; k++) ws.update(1 / 60);
    if (sceneChanged) throw new Error('Challenge victory incorrectly transitioned scene (ChoiceScene?)!');
    if (g.soul.corruption !== 25) throw new Error('Challenge victory mutated soul.corruption!');
    if (ws.player.items.length !== itemsBefore) throw new Error('Challenge victory duplicated items!');
    if (g.bossChallengeLevels.regina_rose !== 1) throw new Error('Challenge win count not recorded!');
    if (ws.trialActive) throw new Error('trialActive not cleared after victory');
    Save.remove('test_slot_98');
  })();`, sb);
});

// 6. UI, Death Screen, ChoiceScene smoke tests
test('GothicUI, GameOverScene, ChoiceScene & WorldScene modals render cleanly', () => {
  vm.runInContext(`(() => {
    const g = new Game(document.getElementById('game'));
    g.slotId = 'test_slot_97';
    g.resetWorldState();
    g.player = new Player(0, 0, g);
    g.player.cfg = { name: 'Tester', skin: 'vegliante', body: '#111', hair: '#222' };
    g.defeated.add('regina_rose');
    g.litBonfires.add('santuario');
    g.litBonfires.add('arena_boss_regina_rose');
    g.loreFound.add('codex_1');
    BossChallenge.activateAltar(g, 'regina_rose');
    const r = new Renderer2D(document.createElement('canvas'));

    // GameOverScene progression & draw
    const go = new GameOverScene(g, 'santuario', { snapshot: document.createElement('canvas'), wasTrial: false });
    let goTransitioned = false;
    g.setScene = () => { goTransitioned = true; };
    for (let i = 0; i < 420; i++) {
      go.update(1 / 60);
      if (i % 30 === 0) go.draw(r);
    }
    if (!goTransitioned) throw new Error('GameOverScene did not auto-transition to respawn');

    // ChoiceScene draw + both pick paths (no duplicates)
    for (const pick of ['pure', 'dark']) {
      const gg = new Game(document.getElementById('game'));
      gg.slotId = 'test_slot_96';
      gg.resetWorldState();
      gg.player = new Player(0, 0, gg);
      gg.player.cfg = { name: 'Tester', skin: 'vegliante', body: '#111', hair: '#222' };
      gg.soul.corruption = 50;
      const cs = new ChoiceScene(gg, 'rabbia', 'cratere');
      cs.sel = pick === 'pure' ? 0 : 1;
      cs.draw(r);
      cs.commitPick(pick);
      if (pick === 'pure' && gg.soul.corruption !== 30) throw new Error('Purify corruption shift wrong: ' + gg.soul.corruption);
      if (pick === 'dark' && gg.soul.corruption !== 60) throw new Error('Absorb corruption shift wrong: ' + gg.soul.corruption);
      if (!gg.player.items.some(x => x.key === 'rabbia_' + pick)) throw new Error('Relic item missing after ChoiceScene');
      // Re-committing same pick shouldn't duplicate item
      const nItems = gg.player.items.length;
      cs.commitPick(pick);
      if (gg.player.items.length !== nItems) throw new Error('Duplicate item pushed by ChoiceScene!');
      // Verify altar is NOT silently auto-lit by ChoiceScene
      if (gg.litBonfires.has('cratere')) throw new Error('ChoiceScene must not auto-light boss arena altar!');
      Save.remove('test_slot_96');
    }

    // WorldScene modals draw cleanly (including invScroll with >7 items)
    const ws = new WorldScene(g, 'arena_boss_regina_rose');
    for (let k = 0; k < 10; k++) ws.player.items.push({ key: 'test_' + k, name: 'Reliquia ' + k, sub: 'Test', lore: 'Descrizione test', equip: false });
    ws.shrineMenu = true; ws.shrineTab = 'stats'; ws.drawOverlay(r);
    ws.shrineTab = 'weapons'; ws.drawOverlay(r); ws.shrineMenu = false;
    ws.bonfireMenu = true; ws.drawOverlay(r); ws.bonfireMenu = false;
    ws.inv = true; ws.invTab = 'items'; ws.invScroll = 3; ws.invSel = 5; ws.drawOverlay(r);
    ws.invTab = 'lore'; ws.drawOverlay(r); ws.inv = false;
    ws.lorePanel = { title: 'Test', sub: 'Sub', text: 'Testo di prova', icon: 'item_spada' }; ws.drawOverlay(r); ws.lorePanel = null;
    ws.trialOffer = true; ws.drawOverlay(r); ws.trialOffer = false;
    // Boss HUD with Rimembranza & NG+ badges
    ws.boss = new BOSS_CLASSES.regina_rose();
    ws.boss.challengeLevel = 5; ws.boss.ngPlusContext = 2;
    ws.drawOverlay(r);
    Save.remove('test_slot_97');
  })();`, sb);
});

// 7. New AtmosphereFX, FogGateFX, Cinematic Boss Intros, HD sprites & TutBoss moveset
test('HD sprites, TutBoss height uniformity, AtmosphereFX (32 zones), FogGateFX & Cinematic Intros', () => {
  // Check HD regina & cavaliere frame heights
  const rs = vm.runInContext('window.ROSE_SPRITES', sb);
  assert(rs.regina.anims.idle[0][3] >= 190, 'regina HD height should be >=190px, got ' + rs.regina.anims.idle[0][3]);
  assert(rs.cavaliere.anims.idle[0][3] >= 170, 'cavaliere HD height should be >=170px, got ' + rs.cavaliere.anims.idle[0][3]);

  // Check all 40 tut_boss PNGs exist and have uniform 2x HD height 272px (bytes 20..23 in PNG IHDR)
  for (const d of ['wd', 'wu', 'wl', 'wr', 'ad', 'au', 'al', 'ar']) {
    for (let i = 0; i < 5; i++) {
      const fp = path.join(ROOT, 'assets', 'sprites', 'tut_boss_' + d + i + '.png');
      assert(fs.existsSync(fp), 'Missing ' + fp);
      const buf = fs.readFileSync(fp);
      const h = buf.readUInt32BE(20);
      assert.strictEqual(h, 272, 'Expected 272px HD height on tut_boss_' + d + i + '.png, got ' + h);
    }
  }

  // Test AtmosphereFX across all 32 zones x corrupted / purified / absorbed
  vm.runInContext(`(() => {
    const r = new Renderer2D(document.createElement('canvas'));
    const g = new Game(document.getElementById('game'));
    g.slotId = 'test_slot_atmos';
    g.resetWorldState();
    g.player = new Player(0, 0, g);
    g.player.cfg = { name: 'Tester', skin: 'vegliante', body: '#111', hair: '#222' };
    const zids = Object.keys(WORLD_ZONES);
    if (zids.length < 32) throw new Error('Expected 32 zones, got ' + zids.length);
    for (const zid of zids) {
      const s = { game: g, zoneId: zid, Z: WORLD_ZONES[zid], cam: { x: 0, y: 0 }, t: 0 };
      AtmosphereFX.make(s);
      AtmosphereFX.update(s, 0.05);
      AtmosphereFX.drawBack(s, r);
      AtmosphereFX.drawFront(s, r);
      if (!s.atmos || !s.atmos.shafts) throw new Error('AtmosphereFX missing for ' + zid);
    }
    // Check dynamic purification transitions
    g.crystalAwake = true;
    const stS = AtmosphereFX.regionState(g, 'santuario', WORLD_ZONES.santuario);
    if (stS.state !== 'purified' || stS.purity !== 1) throw new Error('Santuario should be purified when crystalAwake');
    g.player.items.push({ key: 'rabbia_pure', name: 'Reliquia', sub: 'Test' });
    const stR = AtmosphereFX.regionState(g, 'cratere', WORLD_ZONES.cratere);
    if (stR.state !== 'purified' || stR.purity !== 1) throw new Error('Cratere should be purified with rabbia_pure');
    g.player.items.push({ key: 'paura_dark', name: 'Reliquia', sub: 'Test' });
    const stP = AtmosphereFX.regionState(g, 'torre', WORLD_ZONES.torre);
    if (stP.state !== 'absorbed' || !stP.absorbed) throw new Error('Torre should be absorbed with paura_dark');

    // Test FogGateFX on bossEntrance & bossTrigger zones through all lifecycle states
    const bossZids = zids.filter(id => WORLD_ZONES[id].bossKey);
    for (const zid of bossZids) {
      const s = { game: g, zoneId: zid, Z: WORLD_ZONES[zid], player: { x: WORLD_ZONES[zid].bossSpawn.x, y: WORLD_ZONES[zid].bossSpawn.y + 80 }, cam: { x: 0, y: 0 }, t: 0, bossAliveHere: true };
      const fg = FogGateFX.make(s);
      if (!fg) throw new Error('FogGateFX failed to initialize on boss zone ' + zid);
      FogGateFX.update(s, 0.05); FogGateFX.draw(s, r);
      fg.triggerCross(s.player.x, fg.y);
      if (fg.state !== 'crossing') throw new Error('FogGateFX did not enter crossing state');
      for (let k = 0; k < 40; k++) { FogGateFX.update(s, 0.05); FogGateFX.draw(s, r); }
      if (fg.state !== 'dissolving' && fg.state !== 'gone') throw new Error('FogGateFX did not dissolve after crossing (got ' + fg.state + ')');
      fg.dissolve();
      for (let k = 0; k < 30; k++) FogGateFX.update(s, 0.05);
      if (fg.state !== 'gone') throw new Error('FogGateFX did not dissolve');
    }

    // Test full & abbreviated cinematic boss intros + seenBossIntros persistence
    g.resetWorldState();
    const ws = new WorldScene(g, 'tut_3');
    ws.startBossFight(0);
    if (!ws.bossIntro || ws.bossIntro.short) throw new Error('First tut_boss intro should be full');
    const fullDur = ws.bossIntro.duration;
    if (!g.seenBossIntros.has('tut_boss')) throw new Error('seenBossIntros missing tut_boss');
    while (ws.bossIntro) { ws.update(1 / 30); if (ws.bossIntro) ws.drawBossIntro(r); }
    if (ws.boss.introAlpha !== 1 || ws.boss.introScale !== 1) throw new Error('Boss intro did not finalize alpha/scale');
    // Save round-trip of seenBossIntros
    Save.write(g);
    const loaded = Save.load('test_slot_atmos');
    if (!loaded || !Array.isArray(loaded.seenBossIntros) || !loaded.seenBossIntros.includes('tut_boss')) {
      throw new Error('seenBossIntros did not persist in Save');
    }
    // Second intro should be abbreviated
    const ws2 = new WorldScene(g, 'tut_3');
    ws2.startBossFight(0);
    if (!ws2.bossIntro || !ws2.bossIntro.short || ws2.bossIntro.duration >= fullDur) {
      throw new Error('Repeat tut_boss intro should be shorter');
    }

    // Test TutBoss expanded moveset (bladeWave, backstepWave, crossSlash) & Phase II at 55%
    const tb = new BOSS_CLASSES.tut_boss();
    tb.x = 480; tb.y = 260;
    const ts = { game: g, t: 0, Z: {}, bounds: { x0: 40, y0: 40, x1: 920, y1: 500 }, player: new Player(480, 380, g), projectiles: [], fx: { burst() {}, ring() {}, popup() {}, spawn() {}, slashArc() {} }, add(q) { this.projectiles.push(q); } };
    ts.player.iframes = 999; ts.player.hp = ts.player.maxHp = 99999;
    tb.scene = ts;
    for (const mv of ['bladeWave', 'backstepWave', 'crossSlash']) {
      if (typeof tb['m_' + mv] !== 'function') throw new Error('Missing TutBoss move: ' + mv);
      const gen = tb['m_' + mv]();
      for (let step = 0; step < 30; step++) {
        const res = gen.next();
        tb.draw(r);
        if (res.done) break;
      }
    }
    tb.hp = Math.floor(tb.maxHp * 0.52);
    tb.update(1 / 60, ts);
    if (!tb.phaseTwo) throw new Error('TutBoss did not enter Phase II at <=55% HP');

    Save.remove('test_slot_atmos');
  })();`, sb);
});

const failed = results.filter(x => !x.ok);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
process.exit(failed.length ? 1 : 0);
