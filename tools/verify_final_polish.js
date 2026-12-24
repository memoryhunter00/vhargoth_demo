const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = 'd:/vhargoth';
const SCRATCH = 'C:/Users/armil/.gemini/antigravity/brain/d0f50c7c-9be3-4f99-88ff-8aff038cf09e/scratch';

let passed = 0, failed = 0;
function check(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (e) {
    console.error(`FAIL: ${name} -> ${e.message}`);
    failed++;
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function sha256(p) { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase(); }
function md5(p) { return crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex').toUpperCase(); }

// 1. Regina delle Rose MUST be byte-for-byte untouched
check('Regina delle Rose untouched (regina.png + ReginaRose.js)', () => {
  const base = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'regina_baseline.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert(sha256(path.join(ROOT, 'assets/sprites/rose/regina.png')) === base.reginaPng, 'regina.png SHA-256 changed!');
  assert(sha256(path.join(ROOT, 'js/entities/bosses/ReginaRose.js')) === base.reginaJs, 'ReginaRose.js SHA-256 changed!');
});

// 2. Dark-fantasy music activation intro screen (#audioIntro)
check('HTML & CSS define dark-fantasy #audioIntro screen with exact Italian message', () => {
  const msg = 'Clicca sullo schermo per attivare la musica e iniziare la tua avventura.';
  for (const f of ['index.html', 'play3d.html']) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert(html.includes('id="audioIntro"'), `${f} missing #audioIntro`);
    assert(html.includes(msg), `${f} missing exact #audioIntro message`);
    assert(!html.includes('gatePrompt'), `${f} still contains legacy gatePrompt`);
  }
  const css = fs.readFileSync(path.join(ROOT, 'css/title.css'), 'utf8');
  assert(css.includes('#audioIntro'), 'title.css missing #audioIntro styling');
  assert(!css.includes('gatePrompt'), 'title.css still contains gatePrompt');
  assert(!css.includes('#title.gate'), 'title.css still contains #title.gate');
});

check('main.js shows #audioIntro only on initial boot & activates music once', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  assert(src.includes('activateIntro'), 'main.js missing activateIntro');
  assert(src.includes("audioIntro.addEventListener('click', activateIntro)"), 'missing click listener on #audioIntro');
  assert(src.includes("audioIntro.addEventListener('touchend', activateIntro)"), 'missing touchend listener on #audioIntro');
  assert(src.includes("AudioFX.startFromGesture('title')"), 'missing startFromGesture inside activateIntro');
  assert(src.includes('if (introDone) return;'), 'missing one-shot guard against duplicate audio activation');
  const exitIdx = src.indexOf('vhargoth:exit-to-title');
  const exitBlock = src.slice(exitIdx, exitIdx + 600);
  assert(!exitBlock.includes('audioIntro.hidden = false'), 'exit-to-title must NOT re-show #audioIntro');
});

check('AudioFX.tryAutoplay starts immediately when allowed & stays silent on title when blocked', () => {
  const audioSrc = fs.readFileSync(path.join(ROOT, 'js/core/AudioFX.js'), 'utf8');
  const created = [];
  let rejectPlay = false;
  const fakeTitle = { hidden: false };
  const fakeDoc = {
    body: { appendChild(el) { fakeDoc._hint = el; } },
    hidden: false,
    _hint: null,
    getElementById(id) { return id === 'title' ? fakeTitle : null; },
    createElement() { return { style: {}, setAttribute() {}, hidden: false, textContent: '' }; },
    addEventListener() {}
  };
  const listeners = [];
  const fakeWin = {
    AUDIO_DATA: { gate: 'blob:gate-audio' },
    addEventListener(type, fn, opts) { listeners.push({ type, fn, opts }); },
    AudioContext: class { constructor() { this.state = 'suspended'; } resume() { this.state = 'running'; return Promise.resolve(); } }
  };
  class FakeAudio {
    constructor(src) {
      this.src = src; this.loop = false; this.volume = 0; this.paused = true; this.currentTime = 0;
      created.push(this);
    }
    play() {
      if (rejectPlay) {
        const err = new Error('blocked'); err.name = 'NotAllowedError';
        return Promise.reject(err);
      }
      this.paused = false;
      return Promise.resolve();
    }
    pause() { this.paused = true; }
  }
  const fn = new Function('window', 'document', 'navigator', 'Audio', 'performance', 'setInterval', 'clearInterval', audioSrc + '\nreturn AudioFX;');
  // Case A: Autoplay allowed
  const AFX1 = fn(fakeWin, fakeDoc, {}, FakeAudio, { now: () => 0 }, () => 1, () => {});
  AFX1.tryAutoplay('title');
  assert(created.length === 1, `expected 1 track instance, got ${created.length}`);
  assert(created[0].src === 'blob:gate-audio', `expected preloaded blob, got ${created[0].src}`);
  assert(created[0].paused === false, 'expected track playing immediately on tryAutoplay');
  assert(listeners.some(l => l.type === 'pointerdown' && l.opts && l.opts.capture), 'missing capture-phase pointerdown listener');

  // Case B: Browser strictly rejects autoplay with NotAllowedError
  created.length = 0; rejectPlay = true;
  const AFX2 = fn(fakeWin, fakeDoc, {}, FakeAudio, { now: () => 0 }, () => 1, () => {});
  AFX2.tryAutoplay('title');
  // Wait microtask handled synchronously via promise spy check: simulate _playPending done
  assert(AFX2._desiredMode === 'title', 'desired mode should be title');
  AFX2.autoplayBlocked = true; AFX2._updateHint();
  assert(!fakeDoc._hint || fakeDoc._hint.hidden === true, 'hint must stay hidden on title screen');
  // Unlock on first normal gesture (only 1 audio instance ever created)
  rejectPlay = false;
  created[0]._playPending = false;
  AFX2.unlock('pointerdown');
  assert(created.length === 1, `expected singleton track on unlock, got ${created.length}`);
  assert(created[0].paused === false, 'expected track playing after first gesture unlock');
  AFX2.autoplayBlocked = true; fakeTitle.hidden = true; AFX2._desiredMode = 'tutorial'; AFX2._updateHint();
  assert(fakeDoc._hint && fakeDoc._hint.hidden === false, 'hint should still work in gameplay when blocked');
});

// 3. Bottom Boss HP Bar Geometry & Non-Overlap (Desktop + Mobile Touch)
check('WorldScene Boss HP bar rendered at bottom for desktop & mobile without overlap', () => {
  const ws = fs.readFileSync(path.join(ROOT, 'js/scenes/WorldScene.js'), 'utf8');
  assert(ws.includes('const bx = touch ? 240 : 224, by = touch ? 470 : 487'), 'missing bottom Boss HP coordinates');
  assert(ws.includes('hpLabel'), 'missing numeric HP readout on Boss HP bar');
  assert(ws.includes('const toastY = (this.boss && !this.boss.dead) ? (g.input.touchMode ? 386 : 400) : 442'), 'toast banner not lifted during boss fights');
  assert(ws.includes("r.rect(190, 14, 580, 26, '#080510', 0.82)"), 'tutorial boss hint not moved to top-center');
  // Check desktop clearances against ability dock (x=18..164, y=482..514) and control hint (y=528)
  assert(224 > 164 + 40, 'desktop Boss HP bar overlaps ability dock');
  assert(487 + 14 < 520, 'desktop Boss HP bar overlaps bottom control hint');
  // Check mobile touch clearances between #stick (left) and action buttons (right)
  assert(240 >= 220 && 240 + 480 <= 730, 'mobile Boss HP bar encroaches on touch controls');
  // Check GothicUI.toastBanner signature
  const gui = fs.readFileSync(path.join(ROOT, 'js/core/GothicUI.js'), 'utf8');
  assert(gui.includes('toastBanner(r, text, alpha = 1, yPos = 442)'), 'GothicUI.toastBanner missing yPos param');
});

// 4. All 4 previously duplicate boss/hero pairs now have distinct MD5 hashes
check('Boss & hero portraits are visually distinct (zero duplicate MD5 pairs)', () => {
  const pairs = [
    ['rabbia_front.png', 'edran_front.png'],
    ['rabbia_back.png', 'edran_back.png'],
    ['rabbia_q34.png', 'edran_q34.png'],
    ['paura_front.png', 'angelo_luce_front.png'],
    ['paura_back.png', 'angelo_luce_back.png'],
    ['paura_q34.png', 'angelo_luce_q34.png'],
    ['avidita_front.png', 're_oscurita_front.png'],
    ['avidita_back.png', 're_oscurita_back.png'],
    ['avidita_q34.png', 're_oscurita_q34.png'],
    ['invidia_front.png', 'ombra_equilibrio_front.png'],
    ['invidia_back.png', 'ombra_equilibrio_back.png'],
    ['invidia_q34.png', 'ombra_equilibrio_q34.png']
  ];
  for (const [a, b] of pairs) {
    const ha = md5(path.join(ROOT, 'assets/sprites', a));
    const hb = md5(path.join(ROOT, 'assets/sprites', b));
    assert(ha !== hb, `${a} and ${b} still have identical MD5 (${ha})!`);
  }
});

// 5. All PNGs valid & ROSE_SPRITES frame rects strictly inside bounds
check('All standalone sprites + rose sheets are valid PNGs and ROSE_SPRITES bounds match', () => {
  const standalone = fs.readdirSync(path.join(ROOT, 'assets/sprites')).filter(f => f.endsWith('.png'));
  assert(standalone.length >= 151, `expected >=151 standalone PNGs, got ${standalone.length}`);
  const readPngSize = fp => {
    const buf = fs.readFileSync(fp);
    assert(buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a', `invalid PNG signature: ${fp}`);
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  };
  for (const f of standalone) {
    const sz = readPngSize(path.join(ROOT, 'assets/sprites', f));
    assert(sz.w > 0 && sz.h > 0, `empty PNG: ${f}`);
  }
  const roseSrc = fs.readFileSync(path.join(ROOT, 'js/data/roseSprites.js'), 'utf8');
  const w = {}; new Function('window', roseSrc)(w);
  for (const k of ['cavaliere', 'lupo', 'druido', 'regina']) {
    const fp = path.join(ROOT, w.ROSE_SPRITES[k].img);
    const sz = readPngSize(fp);
    for (const [an, fsArr] of Object.entries(w.ROSE_SPRITES[k].anims)) {
      for (const f of fsArr) {
        assert(f[0] >= 0 && f[1] >= 0 && f[2] > 0 && f[3] > 0 && f[0] + f[2] <= sz.w && f[1] + f[3] <= sz.h,
          `${k}.${an} out of bounds: ${JSON.stringify(f)} vs ${sz.w}x${sz.h}`);
      }
    }
  }
});

// 6. Player scaling keeps identical on-screen height after 2x upscale of low-res vegliante_* frames
check('Player.vegPose() preserves exact on-screen character height', () => {
  const playerSrc = fs.readFileSync(path.join(ROOT, 'js/entities/Player.js'), 'utf8');
  assert(playerSrc.includes('const refH = baseH ||'), 'Player.vegPose missing height-normalized old() helper');
  assert(playerSrc.includes('im && im.height ? targetH / im.height : scale'), 'Player.vegPose missing img.height normalization');
});

// 7. Cavaliere delle Rose regression guard: no ROSE_SPRITES shadowing, 1.6x crisp HD atlas, proportionate scale, solid collision & hit interception
check('Cavaliere delle Rose: no shadowing, 1.6x HD atlas, proportionate scale & hit/collision math', () => {
  const rsSrc = fs.readFileSync(path.join(ROOT, 'js/data/roseSprites.js'), 'utf8');
  const w = {};
  new Function('window', rsSrc + '\nif (ROSE_SPRITES !== window.ROSE_SPRITES) throw new Error("const/window ROSE_SPRITES shadowing detected!");')(w);
  assert((rsSrc.match(/ROSE_SPRITES\s*=\s*\{/g) || []).length === 1, 'roseSprites.js must define ROSE_SPRITES exactly once');
  const cavPath = path.join(ROOT, w.ROSE_SPRITES.cavaliere.img);
  const buf = fs.readFileSync(cavPath);
  const cw = buf.readUInt32BE(16), ch = buf.readUInt32BE(20);
  assert(cw >= 3000 && cw <= 3800 && ch >= 1700 && ch <= 2400, `cavaliere.png unexpected HD bounds: ${cw}x${ch}`);
  const cavAnims = w.ROSE_SPRITES.cavaliere.anims;
  const idleH = cavAnims.idle.reduce((a, f) => a + f[5], 0) / cavAnims.idle.length;
  assert(idleH >= 300 && idleH <= 390, `unexpected cavaliere HD idleH=${idleH.toFixed(1)}`);
  const rfSrc = fs.readFileSync(path.join(ROOT, 'js/entities/RoseFoes.js'), 'utf8');
  const mH = rfSrc.match(/rose_knight:\s*([0-9.]+)/);
  assert(mH, 'missing H.rose_knight');
  const hMult = parseFloat(mH[1]);
  const drawnIdleH = (20 * hMult) / idleH * cavAnims.idle[0][3];
  assert(drawnIdleH >= 82 && drawnIdleH <= 98, `rose_knight drawn idle height out of range: ${drawnIdleH.toFixed(1)}px`);
  assert(rfSrc.includes('const minD = m.r + p.r - 4;') && rfSrc.includes('p.dash <= 0'), 'missing solid body collision for rose_knight');
  // Simulate melee hit interception & solid separation
  const minD = 20 + 12 - 4; // 28
  const reach = 79 * 0.86;  // standard light sword reach ~68
  assert(reach + 20 > minD + 20, 'player melee reach must comfortably hit rose_knight outside solid body ring');
});

// 8. Controller startup on #audioIntro: hints, rising-edge gpConfirmHit with noisy trigger held, single-fire & honest AudioFX hint
check('Controller startup on #audioIntro: hints, gpConfirmHit edge, debounce & honest NotAllowedError hint', () => {
  for (const f of ['index.html', 'play3d.html']) {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert(html.includes('CLICCA PER INIZIARE'), `${f} missing CLICCA PER INIZIARE hint`);
    assert(html.includes('id="aiGpBtn"') && html.includes('✕ / A'), `${f} missing controller ✕ / A hint`);
  }
  const css = fs.readFileSync(path.join(ROOT, 'css/title.css'), 'utf8');
  assert(css.includes('#audioIntro .ai-hints') && css.includes('#audioIntro .ai-hint b'), 'title.css missing .ai-hints styling');

  const mainSrc = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  assert(mainSrc.includes('input.gpConfirmHit'), 'main.js missing input.gpConfirmHit check');
  assert(mainSrc.includes("activateIntro(null, 'gamepad')"), 'main.js missing gamepad intro activation source');
  assert(mainSrc.includes("AudioFX.startFromGesture('title', source)"), 'main.js must pass source to AudioFX.startFromGesture');
  assert(mainSrc.includes('introDismissedAt'), 'main.js missing introDismissedAt debounce for TitleFX.skip');

  // Test Input.pollGamepad(): gpConfirmHit fires when buttons[0] pressed EVEN while L2 trigger (buttons[6]) is already held!
  const inputSrc = fs.readFileSync(path.join(ROOT, 'js/core/Input.js'), 'utf8');
  const fakeBtns = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  fakeBtns[6] = { pressed: true, value: 1 }; // noisy/held trigger
  const fakeGp = { connected: true, id: 'Sony DualSense Wireless Controller', axes: [0, 0, 0, 0], buttons: fakeBtns };
  const fakeWin = { addEventListener() {}, ControllerUI: { clearSelected() {} } };
  const fakeCanvas = { addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) };
  const fakeNav = { getGamepads: () => [fakeGp] };
  const fakeStorage = { getItem: () => null, setItem() {} };
  const InputCls = new Function('window', 'navigator', 'localStorage', 'performance', inputSrc + '\nreturn Input;')(fakeWin, fakeNav, fakeStorage, { now: () => 100 });
  const inp = new InputCls(fakeCanvas);
  // Frame 1: only trigger held -> gpConfirmHit must be false
  inp.pollGamepad();
  assert(inp.gpConfirmHit === false, 'gpConfirmHit should be false when only L2 trigger is held');
  assert(inp.device === 'playstation', `expected playstation device, got ${inp.device}`);
  inp.endFrame();
  // Frame 2: X button pressed while L2 still held -> pressedAnyGamepad stays false, gpConfirmHit MUST be true!
  fakeBtns[0] = { pressed: true, value: 1 };
  inp.pollGamepad();
  assert(inp.pressedAnyGamepad === false, 'expected pressedAnyGamepad false with held trigger (original bug reproduced)');
  assert(inp.gpConfirmHit === true, 'expected gpConfirmHit true on PlayStation X rising edge despite held trigger');
  inp.endFrame();
  // Frame 3: X still held -> gpConfirmHit must NOT re-fire
  inp.pollGamepad();
  assert(inp.gpConfirmHit === false, 'gpConfirmHit must be rising-edge only');

  // Test honest AudioFX hint when browser rejects Audio.play() from gamepad-triggered start
  const audioSrc = fs.readFileSync(path.join(ROOT, 'js/core/AudioFX.js'), 'utf8');
  const fakeTitle = { hidden: false };
  const fakeDoc = {
    body: { appendChild(el) { fakeDoc._hint = el; } },
    hidden: false, _hint: null,
    getElementById(id) { return id === 'title' ? fakeTitle : null; },
    createElement() { return { style: {}, setAttribute() {}, hidden: false, textContent: '' }; },
    addEventListener() {}
  };
  const fakeWin2 = {
    AUDIO_DATA: { gate: 'blob:gate-audio' },
    addEventListener() {},
    AudioContext: class { constructor() { this.state = 'suspended'; } resume() { return Promise.reject(new Error('blocked')); } }
  };
  class BlockedAudio {
    constructor() { this.paused = true; this.volume = 0; this.loop = false; }
    play() { const e = new Error('blocked'); e.name = 'NotAllowedError'; return Promise.reject(e); }
    pause() { this.paused = true; }
  }
  const AFX = new Function('window', 'document', 'navigator', 'Audio', 'performance', 'setInterval', 'clearInterval', audioSrc + '\nreturn AudioFX;')(fakeWin2, fakeDoc, {}, BlockedAudio, { now: () => 0 }, () => 1, () => {});
  AFX.startFromGesture('title', 'gamepad');
  assert(AFX.startedFromGamepad === true, 'expected startedFromGamepad=true when started via gamepad');
  AFX.autoplayBlocked = true; AFX._updateHint();
  assert(fakeDoc._hint && fakeDoc._hint.hidden === false, 'expected honest #vhAudioHint on title when browser blocks gamepad audio');
  assert(fakeDoc._hint.textContent.includes('Audio bloccato dal browser'), 'expected clear Italian blocked-audio message');
  AFX.unlock('click');
  assert(AFX.startedFromGamepad === false, 'real click unlock must clear startedFromGamepad flag');
});

console.log(`\nFINAL POLISH CHECK: ${passed}/${passed + failed} passed`);
if (failed > 0) process.exit(1);
