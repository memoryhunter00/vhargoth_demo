// Verifica strutturale dei fix di inizializzazione audio, nome area e controller (7 scenari).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function makeClassList(initial = []) {
  const s = new Set(initial);
  return {
    add: (...c) => c.forEach(x => s.add(x)),
    remove: (...c) => c.forEach(x => s.delete(x)),
    toggle: (x, f) => (f === undefined ? (s.has(x) ? (s.delete(x), false) : (s.add(x), true)) : (f ? s.add(x) : s.delete(x), !!f)),
    contains: x => s.has(x)
  };
}

function makeEl(id = '', tag = 'div') {
  const listeners = new Map();
  const children = [];
  const el = {
    id, tagName: tag.toUpperCase(), hidden: false, disabled: false, value: '', textContent: '',
    dataset: {}, style: { setProperty() {} }, classList: makeClassList(),
    parentNode: null, children, width: 960, height: 540,
    setAttribute() {}, removeAttribute() {}, focus() { el._focused = true; }, blur() { el._focused = false; },
    click() { if (el.onclick) el.onclick({ stopPropagation() {}, preventDefault() {} }); },
    appendChild(c) { c.parentNode = el; children.push(c); return c; },
    append(...cs) { cs.forEach(c => el.appendChild(c)); },
    insertBefore(c) { return el.appendChild(c); },
    removeChild(c) { const i = children.indexOf(c); if (i >= 0) children.splice(i, 1); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    querySelector: () => null, querySelectorAll: () => [],
    closest: () => null, matches: () => false,
    getClientRects: () => [{ width: 100, height: 30 }],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
    getContext: () => ({
      save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
      arc() {}, ellipse() {}, rect() {}, fill() {}, stroke() {}, clip() {}, clearRect() {},
      fillRect() {}, strokeRect() {}, fillText() {}, drawImage() {}, translate() {}, rotate() {}, scale() {},
      quadraticCurveTo() {}, bezierCurveTo() {}, setLineDash() {},
      measureText: s => ({ width: String(s || '').length * 7 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '12px sans-serif'
    }),
    addEventListener(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
    removeEventListener(ev, fn) { const a = listeners.get(ev); if (!a) return; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); },
    dispatch(ev, arg) { for (const fn of (listeners.get(ev) || []).slice()) fn(arg || {}); }
  };
  return el;
}

function makeSandbox(opts = {}) {
  const winListeners = new Map();
  const storage = new Map();
  const createdAudios = [];
  let audioPolicyBlocked = !!opts.autoplayBlocked;
  let nowMs = 1000;
  let timers = [];
  let nextTimerId = 1;
  let fakePads = [];
  const docBody = makeEl('body', 'body');
  const wrap = makeEl('wrap', 'div');
  const gameCanvas = makeEl('game', 'canvas');
  const elems = { game: gameCanvas, wrap };
  docBody.appendChild(wrap);

  function FakeAudio(src) {
    this.src = src; this.loop = false; this.volume = 0; this._targetVolume = 0;
    this.paused = true; this.currentTime = 0; this._playCalls = 0; this._pauseCalls = 0;
    createdAudios.push(this);
  }
  FakeAudio.prototype.play = function () {
    this._playCalls++;
    if (audioPolicyBlocked) {
      const err = new Error('Autoplay prevented');
      err.name = 'NotAllowedError';
      return Promise.reject(err);
    }
    this.paused = false;
    return Promise.resolve();
  };
  FakeAudio.prototype.pause = function () { this._pauseCalls++; this.paused = true; };

  function FakeAudioContext() {
    this.state = audioPolicyBlocked ? 'suspended' : 'running';
    this.currentTime = 0; this.destination = {};
  }
  FakeAudioContext.prototype.resume = function () {
    if (audioPolicyBlocked) return Promise.reject(Object.assign(new Error('blocked'), { name: 'NotAllowedError' }));
    this.state = 'running'; return Promise.resolve();
  };
  FakeAudioContext.prototype.close = function () {};
  FakeAudioContext.prototype.createOscillator = () => ({ type: 'sine', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} });
  FakeAudioContext.prototype.createGain = () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} });

  const sb = {
    console, Math, Date, JSON, Object, Array, Set, Map, Number, String, Boolean, RegExp, Error, Promise,
    parseInt, parseFloat, isNaN, isFinite,
    performance: { now: () => nowMs },
    location: { origin: 'http://localhost', href: 'http://localhost/', search: '', pathname: '/' },
    navigator: {
      userAgent: 'node-controller-test',
      userActivation: { hasBeenActive: false },
      getGamepads: () => fakePads
    },
    localStorage: {
      getItem: k => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(String(k), String(v)),
      removeItem: k => storage.delete(k)
    },
    Audio: FakeAudio,
    AudioContext: FakeAudioContext,
    Image: function () { this.complete = true; this.width = 64; this.height = 64; this.naturalWidth = 64; this.naturalHeight = 64; },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: () => 0,
    setTimeout: (fn, ms) => { const id = nextTimerId++; timers.push({ id, fn, at: nowMs + (ms || 0), interval: 0 }); return id; },
    setInterval: (fn, ms) => { const id = nextTimerId++; timers.push({ id, fn, at: nowMs + (ms || 0), interval: Math.max(1, ms || 16) }); return id; },
    clearTimeout: id => { timers = timers.filter(t => t.id !== id); },
    clearInterval: id => { timers = timers.filter(t => t.id !== id); },
    addEventListener(ev, fn) { if (!winListeners.has(ev)) winListeners.set(ev, []); winListeners.get(ev).push(fn); },
    removeEventListener(ev, fn) { const a = winListeners.get(ev); if (!a) return; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); },
    dispatchEvent(ev) { for (const fn of (winListeners.get(ev.type) || []).slice()) fn(ev); },
    getComputedStyle: () => ({ visibility: 'visible' }),
    document: {
      hidden: false, body: docBody, documentElement: makeEl('html', 'html'), activeElement: docBody,
      getElementById: id => elems[id] || docBody.children.find(c => c.id === id) || wrap.children.find(c => c.id === id) || null,
      createElement: tag => makeEl('', tag),
      querySelector: () => null, querySelectorAll: () => [],
      addEventListener() {}, removeEventListener() {}
    }
  };
  sb.window = sb; sb.self = sb; sb.globalThis = sb;
  vm.createContext(sb);

  const load = rel => vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), sb, { filename: rel });
  for (const rel of [
    'js/core/Version.js','js/core/Utils.js','js/core/Collide.js','js/core/Input.js',
    'js/core/TitleFX.js','js/core/AudioFX.js','js/core/Assets.js','js/core/Renderer2D.js',
    'js/core/PetalFX.js','js/core/AtmosphereFX.js','js/core/FogGateFX.js',
    'js/core/AsciiFX.js','js/core/GothicUI.js','js/systems/Soul.js','js/systems/Upgrades.js',
    'js/systems/Save.js','js/systems/BossChallenge.js','js/data/lore.js','js/data/world.js',
    'js/data/palazzo.js','js/data/zoneLoader.js','js/data/zones.js','js/data/items.js',
    'js/entities/Entity.js','js/entities/Projectile.js','js/entities/Player.js',
    'js/entities/bosses/Boss.js','js/entities/bosses/Bosses.js','js/entities/bosses/ReginaRose.js',
    'js/scenes/ArenaScene.js','js/scenes/CutsceneScene.js','js/scenes/WorldScene.js',
    'js/entities/Foes.js','js/data/roseSprites.js','js/entities/RoseFoes.js',
    'js/scenes/MenuScenes.js','js/core/Game.js'
  ]) load(rel);
  vm.runInContext('Assets.img = () => ({ width: 64, height: 64, naturalWidth: 64, naturalHeight: 64, complete: true });', sb);

  return {
    sb, wrap, docBody, createdAudios,
    advanceTime: async (ms) => {
      nowMs += ms;
      const due = timers.filter(t => t.at <= nowMs);
      for (const t of due) {
        if (t.interval) t.at = nowMs + t.interval;
        else timers = timers.filter(x => x.id !== t.id);
        t.fn();
      }
      await Promise.resolve(); await Promise.resolve();
    },
    setBlocked: v => { audioPolicyBlocked = !!v; },
    setPads: p => { fakePads = p; },
    fireWin: (ev, arg) => { for (const fn of (winListeners.get(ev) || []).slice()) fn(arg || {}); },
    playingTracks: () => createdAudios.filter(a => !a.paused)
  };
}

function makePad(id = 'Xbox Wireless Controller', pressedButtons = []) {
  const buttons = Array.from({ length: 16 }, (_, i) => ({ pressed: pressedButtons.includes(i) }));
  return { id, connected: true, axes: [0, 0, 0, 0], buttons };
}

const results = [];
async function test(name, fn) {
  try { await fn(); results.push(true); console.log('PASS  ' + name); }
  catch (err) { results.push(false); console.error('FAIL  ' + name + ': ' + (err && err.stack ? err.stack : err)); }
}

(async () => {
  await test('1. Controller connected BEFORE startup activates AudioFX without mouse/keyboard', async () => {
    const env = makeSandbox({ autoplayBlocked: false });
    env.setPads([makePad('DualSense Wireless Controller', [])]);
    const g = vm.runInContext("new Game(document.getElementById('game'))", env.sb);
    g.input.pollGamepad();
    env.setPads([makePad('DualSense Wireless Controller', [0])]); // fresh button A/X press
    g.input.pollGamepad();
    await env.advanceTime(50);
    assert.strictEqual(g.input.device, 'playstation');
    assert.strictEqual(g.input.gpActive, true);
    assert.strictEqual(g.input.pressedAnyGamepad, true);
    const unlocked = vm.runInContext('AudioFX.unlocked', env.sb);
    assert.strictEqual(unlocked, true, 'AudioFX should unlock from gamepad button press');
  });

  await test('2. Controller connected AFTER startup (gamepadconnected hotplug)', async () => {
    const env = makeSandbox({ autoplayBlocked: false });
    const g = vm.runInContext("new Game(document.getElementById('game'))", env.sb);
    assert.strictEqual(g.input.gpConnected, false);
    const pad = makePad('Xbox Controller', []);
    env.setPads([pad]);
    env.fireWin('gamepadconnected', { gamepad: pad });
    await env.advanceTime(50);
    assert.strictEqual(g.input.gpConnected, true);
    assert.strictEqual(g.input.device, 'xbox');
    assert.strictEqual(vm.runInContext('AudioFX.unlocked', env.sb), true);
  });

  await test('3. New Game via controller: area title advances during wake & no stale #awakening overlay', async () => {
    const env = makeSandbox({ autoplayBlocked: false });
    const g = vm.runInContext("new Game(document.getElementById('game'))", env.sb);
    g.start({ name: 'Eroe', skin: 'vegliante', body: '#333', hair: '#222' });
    // Advance through intro cutscene via controller Confirm button
    assert(g.scene.constructor.name === 'CutsceneScene', 'Should start in CutsceneScene');
    let guard = 0;
    while (g.scene.constructor.name === 'CutsceneScene' && guard++ < 40) {
      env.setPads([makePad('Xbox Controller', [0])]);
      g.input.pollGamepad(); g.scene.update(0.2); g.input.endFrame();
      env.setPads([makePad('Xbox Controller', [])]);
      g.input.pollGamepad(); g.scene.update(0.2); g.input.endFrame();
    }
    assert.strictEqual(g.scene.constructor.name, 'WorldScene', 'Should enter WorldScene');
    const ws = g.scene;
    assert(ws.wake, 'New game should start with wake overlay');
    assert.strictEqual(ws.areaT, 0, 'areaT must initialize to 0 on new game');
    // Advance wake past 1.55s (music) and 1.85s (area title)
    for (let i = 0; i < 60; i++) ws.update(0.05);
    await env.advanceTime(100);
    assert(ws.areaT > 0.5, 'Area title should advance during wake! got ' + ws.areaT);
    assert.strictEqual(vm.runInContext('AudioFX.mode', env.sb), 'tutorial');
    assert.strictEqual(env.playingTracks().length, 1, 'Exactly one music track should play');
    // Finish wake cleanly
    for (let i = 0; i < 40; i++) ws.update(0.05);
    assert.strictEqual(ws.wake, null, 'Wake should finish cleanly');
    assert.strictEqual(env.wrap.children.filter(c => c.id === 'awakening').length, 0, 'No leaked #awakening DOM node');
  });

  await test('4. Continue/Load existing save via controller shows area title & plays zone music', async () => {
    const env = makeSandbox({ autoplayBlocked: false });
    const g = vm.runInContext("new Game(document.getElementById('game'))", env.sb);
    g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
    g.bonfire = { zone: 'santuario', x: 805, y: 1159 };
    vm.runInContext('Save.write', env.sb)(g);
    const id = g.slotId;
    const g2 = vm.runInContext("new Game(document.getElementById('game'))", env.sb);
    const ok = g2.continueGame(id);
    assert.strictEqual(ok, true);
    await env.advanceTime(1600);
    assert.strictEqual(g2.scene.zoneId, 'santuario');
    assert.strictEqual(g2.scene.areaT, 0, 'Loaded game must show area title');
    assert.strictEqual(vm.runInContext('AudioFX.mode', env.sb), 'hub');
    assert.strictEqual(env.playingTracks().length, 1);
  });

  await test('5. Zone transitions keep exactly 1 active music track & update area title properly', async () => {
    const env = makeSandbox({ autoplayBlocked: false });
    const g = vm.runInContext("new Game(document.getElementById('game'))", env.sb);
    g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
    g.setScene(vm.runInContext('WorldScene', env.sb) && new (vm.runInContext('WorldScene', env.sb))(g, 'tut_1', 600, 400, { showAreaTitle: true }));
    await env.advanceTime(800);
    assert.strictEqual(vm.runInContext('AudioFX.mode', env.sb), 'tutorial');
    assert.strictEqual(g.scene.areaT, 0);
    // Same area (foresta_1 shares 'sentiero') -> areaT = -1
    g.setScene(new (vm.runInContext('WorldScene', env.sb))(g, 'foresta_1', 400, 400));
    await env.advanceTime(800);
    assert.strictEqual(g.scene.areaT, -1);
    // Different area (santuario) -> areaT = 0, music switches cleanly to 'hub'
    g.setScene(new (vm.runInContext('WorldScene', env.sb))(g, 'santuario', 800, 1100));
    await env.advanceTime(1500);
    assert.strictEqual(g.scene.areaT, 0);
    assert.strictEqual(vm.runInContext('AudioFX.mode', env.sb), 'hub');
    assert.strictEqual(env.playingTracks().length, 1, 'No overlapping tracks after zone change');
    // Palazzo di Vetro -> music switches cleanly to 'glass'
    g.setScene(new (vm.runInContext('WorldScene', env.sb))(g, 'foresta_pt1', 300, 500));
    await env.advanceTime(1500);
    assert.strictEqual(g.scene.areaT, 0);
    assert.strictEqual(vm.runInContext('AudioFX.mode', env.sb), 'glass');
    assert.strictEqual(env.playingTracks().length, 1);
  });

  await test('6. Death & respawn via controller only restores area title & music', async () => {
    const env = makeSandbox({ autoplayBlocked: false });
    const g = vm.runInContext("new Game(document.getElementById('game'))", env.sb);
    g.start({ name: 'Tester', skin: 'vegliante', body: '#333', hair: '#222' });
    g.bonfire = { zone: 'santuario', x: 805, y: 1159 };
    const go = new (vm.runInContext('GameOverScene', env.sb))(g, 'santuario', { wasTrial: false });
    g.setScene(go);
    go.commitRespawn('bonfire');
    await env.advanceTime(1600);
    assert.strictEqual(g.scene.constructor.name, 'WorldScene');
    assert.strictEqual(g.scene.zoneId, 'santuario');
    assert.strictEqual(g.scene.areaT, 0, 'Respawn must show area title');
    assert.strictEqual(vm.runInContext('AudioFX.mode', env.sb), 'hub');
    assert.strictEqual(env.playingTracks().length, 1);
  });

  await test('7. Strict autoplay block shows hint & recovers cleanly to 1 track on authorization', async () => {
    const env = makeSandbox({ autoplayBlocked: true });
    vm.runInContext("AudioFX.setMusic('tutorial')", env.sb);
    await env.advanceTime(100);
    assert.strictEqual(vm.runInContext('AudioFX.autoplayBlocked', env.sb), true, 'Must honestly record autoplay block');
    assert.strictEqual(env.playingTracks().length, 0, 'Must not fake playing state while blocked');
    const hint = env.docBody.children.find(c => c.id === 'vhAudioHint');
    assert(hint && !hint.hidden, 'Should display subtle non-intrusive audio hint while blocked');
    // Now browser authorizes playback and user presses a controller button
    env.setBlocked(false);
    vm.runInContext('AudioFX.onGamepadActivity()', env.sb);
    await env.advanceTime(1600);
    assert.strictEqual(vm.runInContext('AudioFX.autoplayBlocked', env.sb), false);
    assert.strictEqual(vm.runInContext('AudioFX.unlocked', env.sb), true);
    assert.strictEqual(hint.hidden, true, 'Hint must disappear after unlock');
    assert.strictEqual(env.playingTracks().length, 1, 'Exactly one track should play after recovery');
  });

  const failed = results.filter(x => !x).length;
  console.log(`\nSummary: ${results.length - failed}/${results.length} passed.`);
  process.exit(failed ? 1 : 0);
})();
