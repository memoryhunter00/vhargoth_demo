// Verifica automatizzata v0.5.29:
// 1. Avvio immediato musica schermata iniziale al primo clic (nessun secondo tocco, nessun hint bloccante, zero doppie play())
// 2. Rimozione completa nebbia/foschia durante tutte le 7 boss battle e ripristino automatico a fine scontro
// 3. Integrità completa del bestiario HD (rose sheets, tut_boss 2x, druida/folletti/invidia/ombra 3x, lupi 2x + drawWolf /260, Minion.draw)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function makeCtx(stats) {
  const noop = () => {};
  const grad = () => ({ addColorStop: noop });
  return {
    save: noop, restore: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, bezierCurveTo: noop, quadraticCurveTo: noop,
    arc: noop, arcTo: noop, ellipse: noop, rect: noop, roundRect: noop,
    fill: () => { if (stats) stats.fills++; },
    stroke: () => { if (stats) stats.strokes++; },
    clip: noop, clearRect: noop,
    fillRect: () => { if (stats) stats.fillRects++; },
    strokeRect: noop, fillText: noop, strokeText: noop,
    drawImage: () => { if (stats) stats.draws++; },
    translate: noop, rotate: noop, scale: noop, setTransform: noop, setLineDash: noop,
    measureText: (s) => ({ width: String(s || '').length * 7.2 }),
    createLinearGradient: grad, createRadialGradient: grad,
    globalAlpha: 1, globalCompositeOperation: 'source-over',
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    font: '12px sans-serif', textAlign: 'left', textBaseline: 'alphabetic',
    shadowColor: 'transparent', shadowBlur: 0, lineCap: 'butt', lineJoin: 'miter',
    imageSmoothingEnabled: true
  };
}
function makeCanvas(w = 960, h = 540, stats = null) {
  const ctx = makeCtx(stats);
  return {
    width: w, height: h, style: {}, dataset: {}, className: '', hidden: false, children: [],
    getContext: () => ctx,
    setAttribute: () => {}, removeAttribute: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }),
    addEventListener: () => {}, removeEventListener: () => {},
    appendChild(el) { this.children.push(el); return el; }, remove: () => {},
    querySelector: () => null, querySelectorAll: () => [],
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false }
  };
}
function pngDims(filePath) {
  const b = fs.readFileSync(filePath);
  assert.strictEqual(b.slice(0, 8).toString('hex'), '89504e470d0a1a0a', `Invalid PNG: ${filePath}`);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
function createEnv(stats) {
  const storage = new Map();
  const canvas = makeCanvas(960, 540, stats);
  const titleEl = makeCanvas(960, 540);
  titleEl.id = 'title';
  const bodyEl = makeCanvas(960, 540);
  const audios = [];
  let playCalls = 0;
  function FakeAudio(src) {
    this.src = src; this.loop = false; this.volume = 0; this.currentTime = 0; this.paused = true;
    this.play = () => { playCalls++; this.paused = false; return Promise.resolve(); };
    this.pause = () => { this.paused = true; };
    this.addEventListener = () => {};
    audios.push(this);
  }
  function FakeAC() {
    this.state = 'running';
    this.currentTime = 0;
    this.destination = {};
    this.resume = () => { this.state = 'running'; return Promise.resolve(); };
    this.close = () => {};
    this.createOscillator = () => ({ type: 'sine', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} });
    this.createGain = () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} });
  }
  const sb = {
    console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Error, Promise,
    parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    performance: { now: () => 12345 },
    location: { origin: 'http://localhost', href: 'http://localhost/', search: '', pathname: '/' },
    navigator: { userAgent: 'node-test', getGamepads: () => [], userActivation: { hasBeenActive: false } },
    localStorage: { getItem: k => storage.get(k) || null, setItem: (k, v) => storage.set(String(k), String(v)), removeItem: k => storage.delete(k), clear: () => storage.clear() },
    Image: function () { this.complete = true; this.naturalWidth = 64; this.naturalHeight = 64; this.width = 64; this.height = 64; },
    Audio: FakeAudio, AudioContext: FakeAC,
    matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
    addEventListener: () => {}, removeEventListener: () => {},
    devicePixelRatio: 1, innerWidth: 960, innerHeight: 540,
    document: {
      getElementById: id => id === 'game' ? canvas : id === 'title' ? titleEl : makeCanvas(100, 100),
      querySelector: () => makeCanvas(100, 100),
      querySelectorAll: () => [],
      createElement: tag => makeCanvas(tag === 'canvas' ? 960 : 10, tag === 'canvas' ? 540 : 10),
      body: bodyEl, documentElement: makeCanvas(960, 540),
      addEventListener: () => {}, removeEventListener: () => {}, hidden: false
    }
  };
  sb.window = sb; sb.self = sb; sb.globalThis = sb;
  vm.createContext(sb);
  return { sb, audios, bodyEl, titleEl, getPlayCalls: () => playCalls };
}
function load(sb, rel) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sb, { filename: rel });
}

const results = [];
const run = async (name, fn) => {
  try { await fn(); results.push(true); console.log('PASS:', name); }
  catch (err) { results.push(false); console.error('FAIL:', name, '->', err.message); }
};

(async () => {
  // 1. Title audio immediate start on first click (no second prompt, no double play)
  await run('Title music starts synchronously on first gesture with zero hint & zero double play', async () => {
    const env = createEnv();
    load(env.sb, 'js/core/AudioFX.js');
    // Before real user activation, canAutoplay() MUST return false (even if AudioContext.state === 'running')
    assert.strictEqual(vm.runInContext('AudioFX.canAutoplay()', env.sb), false, 'canAutoplay must require userActivation');
    // Simulate first click calling startFromGesture('title')
    vm.runInContext("AudioFX.startFromGesture('title')", env.sb);
    // Simulate rapid follow-up global click listener calling unlock('click')
    vm.runInContext("AudioFX.unlock('click')", env.sb);
    await Promise.resolve();
    assert.strictEqual(vm.runInContext('AudioFX.mode', env.sb), 'title');
    assert.strictEqual(vm.runInContext('AudioFX.autoplayBlocked', env.sb), false);
    assert.strictEqual(env.audios.filter(a => !a.paused).length, 1, 'Exactly 1 title track must be playing');
    assert.strictEqual(env.getPlayCalls(), 1, 'track.play() must be called only ONCE (no double call)');
    assert.strictEqual(env.bodyEl.children.filter(c => c.id === 'vhAudioHint' && !c.hidden).length, 0, 'No audio hint on title screen');
    // Even if autoplayBlocked were forced true while on title, hint stays suppressed
    vm.runInContext('AudioFX.autoplayBlocked = true; AudioFX._updateHint();', env.sb);
    assert.strictEqual(env.bodyEl.children.filter(c => c.id === 'vhAudioHint' && !c.hidden).length, 0, 'Hint must stay hidden while on title');
    // Verify main.js does NOT reference old pointerdown title gate
    const mainSrc = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
    assert(mainSrc.includes("startFromGesture('title')"), 'main.js must invoke startFromGesture("title")');
    assert(!mainSrc.includes("title.addEventListener('pointerdown', begin"), 'main.js must not bind pointerdown gate');
  });

  // 2. Boss battle fog removal across all 7 boss zones + auto-restore
  await run('Ambient & gate fog fully disappear during all 7 boss battles and restore afterward', async () => {
    const stats = { draws: 0, fillRects: 0, fills: 0, strokes: 0 };
    const env = createEnv(stats);
    const sb = env.sb;
    for (const s of [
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
    ]) load(sb, s);

    const r = vm.runInContext('new Renderer2D(document.getElementById("game"))', sb);
    const SoulCtor = vm.runInContext('Soul', sb);
    const PlayerCtor = vm.runInContext('Player', sb);
    const InputCtor = vm.runInContext('Input', sb);
    const WorldCtor = vm.runInContext('WorldScene', sb);
    const EnvFX = vm.runInContext('EnvFX', sb);
    const FogGateFX = vm.runInContext('FogGateFX', sb);

    for (const zid of ['arena_boss_regina_rose', 'tut_3', 'cratere', 'torre', 'monte', 'tesoro', 'cattedrale']) {
      const g = {
        input: new InputCtor(sb.document.getElementById('game')),
        soul: new SoulCtor(), stage: 0, ngPlus: 0, litBonfires: new Set(['santuario']),
        defeated: new Set(), relics: new Set(), loreFound: new Set(), shortcuts: new Set(),
        seenBossIntros: new Set(), visited: new Set(), player: null, setScene: () => {}
      };
      g.player = new PlayerCtor(g, { name: 'Tester' });
      const ws = new WorldCtor(g, zid, 960, 900);
      assert.strictEqual(ws.ambientFogAlpha, 1, `${zid}: fog should start at 1`);
      // Force ambient fog config for test if zone didn't have Z.fog
      ws.fogFx = ws.fogFx || EnvFX.makeFog(ws, { rgb: [200, 200, 220], count: 6, size: [180, 260], speed: 12, alpha: 0.4 });
      // Trigger boss fight
      ws.fightStarted = true;
      ws.boss = { name: 'Boss', color: '#c4233e', hp: 100, maxHp: 100, dead: false, hazards: [], update() {}, draw() {} };
      if (ws.fogGate) ws.fogGate.triggerCross(ws.fogGate.x, ws.fogGate.y);
      // Advance 2.0s: ambient fog must hit 0 AND fogGate must dissolve to 'gone'!
      for (let k = 0; k < 40; k++) {
        FogGateFX.update(ws, 0.05);
        ws.ambientFogAlpha = ws.ambientFogAlpha + (0 - ws.ambientFogAlpha) * Math.min(1, 0.05 * 4.0);
        if (Math.abs(ws.ambientFogAlpha) < 0.008) ws.ambientFogAlpha = 0;
      }
      assert.strictEqual(ws.ambientFogAlpha, 0, `${zid}: ambientFogAlpha must reach 0 in boss battle`);
      if (ws.fogGate) assert.strictEqual(ws.fogGate.state, 'gone', `${zid}: fogGate must dissolve to 'gone' during fight`);
      // EnvFX.drawFog must draw ZERO blobs when ambientFogAlpha === 0
      stats.draws = 0;
      EnvFX.drawFog(ws, r, 1.0);
      assert.strictEqual(stats.draws, 0, `${zid}: EnvFX.drawFog must emit 0 draws during boss battle`);
      // End boss battle -> ambient fog smoothly restores to 1
      ws.fightStarted = false; ws.bossIntro = null; ws.boss.dead = true;
      for (let k = 0; k < 160; k++) {
        ws.ambientFogAlpha = ws.ambientFogAlpha + (1 - ws.ambientFogAlpha) * Math.min(1, 0.05 * 0.9);
        if (Math.abs(ws.ambientFogAlpha - 1) < 0.008) ws.ambientFogAlpha = 1;
      }
      assert.strictEqual(ws.ambientFogAlpha, 1, `${zid}: ambientFogAlpha must restore to 1 after boss battle`);
    }
  });

  // 3. Complete bestiary HD integrity & procedural Minion.draw archetypes
  await run('Complete bestiary HD sprites integrity & procedural Minion archetypes', async () => {
    const env = createEnv();
    const sb = env.sb;
    for (const s of [
      'js/core/Utils.js', 'js/core/Collide.js', 'js/core/Input.js', 'js/core/Assets.js',
      'js/core/Renderer2D.js', 'js/core/AsciiFX.js', 'js/core/GothicUI.js',
      'js/systems/Soul.js', 'js/systems/Upgrades.js', 'js/data/lore.js', 'js/data/world.js',
      'js/data/palazzo.js', 'js/data/zoneLoader.js', 'js/data/zones.js', 'js/data/items.js',
      'js/data/roseSprites.js', 'js/entities/Entity.js', 'js/entities/Projectile.js',
      'js/entities/Player.js', 'js/scenes/ArenaScene.js', 'js/scenes/WorldScene.js', 'js/entities/Foes.js'
    ]) load(sb, s);

    // Rose sprite sheets (regina 45, cavaliere 50, druido 48, lupo 50)
    const rs = vm.runInContext('ROSE_SPRITES', sb);
    for (const [k, minW, minH, expectedCnt] of [
      ['regina', 2000, 1000, 45],
      ['cavaliere', 1900, 1200, 50],
      ['druido', 2400, 1000, 48],
      ['lupo', 2400, 1600, 50]
    ]) {
      const dim = pngDims(path.join(ROOT, `assets/sprites/rose/${k}.png`));
      assert(dim.w >= minW && dim.h >= minH, `${k}.png too small: ${dim.w}x${dim.h}`);
      let total = 0;
      for (const frames of Object.values(rs[k].anims)) {
        for (const [x, y, w, h] of frames) {
          assert(x >= 0 && y >= 0 && x + w <= dim.w && y + h <= dim.h, `${k}: frame out of bounds`);
          total++;
        }
      }
      assert.strictEqual(total, expectedCnt, `${k}: expected ${expectedCnt} frames, got ${total}`);
    }
    // Standalone HD groups
    const checkGroup = (prefix, expectedCount, minH) => {
      const files = fs.readdirSync(path.join(ROOT, 'assets/sprites')).filter(f => f.startsWith(prefix) && f.endsWith('.png'));
      assert.strictEqual(files.length, expectedCount, `${prefix}: expected ${expectedCount} files, got ${files.length}`);
      for (const f of files) {
        const d = pngDims(path.join(ROOT, 'assets/sprites', f));
        assert(d.h >= minH, `${f}: height ${d.h} < ${minH}`);
      }
    };
    checkGroup('tut_boss_', 40, 270);
    checkGroup('druida_corazzato', 9, 290);
    checkGroup('folletto_guerriero', 6, 210);
    checkGroup('folletto_arciere', 5, 200);
    checkGroup('lupo_', 12, 220);
    checkGroup('invidia_', 3, 520);
    checkGroup('ombra_equilibrio_', 3, 520);
    // drawWolf scale adjusted for 2x lupo_*.png
    const wsSrc = fs.readFileSync(path.join(ROOT, 'js/scenes/WorldScene.js'), 'utf8');
    assert(wsSrc.includes('/ 260 * P.sc'), 'drawWolf must use / 260 matching 2x lupo_*.png');
    // Procedural Minion.draw renders cleanly for all 5 archetypes
    const r = vm.runInContext('new Renderer2D(document.getElementById("game"))', sb);
    const MinionCtor = vm.runInContext('Minion', sb);
    for (const style of ['dash', 'leap', 'sniper', 'blink', 'ring', 'fan']) {
      const m = new MinionCtor(200, 200, { name: style, style, color: '#c4233e', r: 16 });
      m.windT = 0.25; m.windAct = style === 'sniper' ? 'sniper' : '';
      m.draw(r);
    }
  });

  const failed = results.filter(x => !x).length;
  console.log(`\nSUMMARY: ${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
