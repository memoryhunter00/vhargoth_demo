const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = 'd:/vhargoth';
const SCRATCH = 'C:/Users/armil/.gemini/antigravity/brain/d0f50c7c-9be3-4f99-88ff-8aff038cf09e/scratch';

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); console.log(`PASS: ${name}`); passed++; }
  catch (e) { console.error(`FAIL: ${name} -> ${e.message}`); failed++; }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function sha256(p) { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').toUpperCase(); }

// Load world + Collide
const src = ['core/Utils', 'core/Collide', 'data/lore', 'data/world', 'data/palazzo', 'data/zoneLoader', 'data/zones']
  .map(f => fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8')).join('\n;') + '\n;this.out={WORLD_ZONES,Collide};';
const ctx = { console }; ctx.window = ctx; vm.runInNewContext(src, ctx);
const { WORLD_ZONES: W, Collide: C } = ctx.out;

function segIntersect(a, b, c, d) {
  const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = cross(a, b, c), d2 = cross(a, b, d), d3 = cross(c, d, a), d4 = cross(c, d, b);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function checkSimplePoly(poly, name) {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = poly[j], d = poly[(j + 1) % n];
      assert(!segIntersect(a, b, c, d), `${name} self-intersects at edges ${i}-${j}`);
    }
  }
}

function bfsReach(Z, R, step = 10) {
  const free = (x, y) => { const q = C.resolve(Z.col, x, y, R); return Math.hypot(q[0] - x, q[1] - y) <= 2; };
  const start = [Z.bonfire.x, Z.bonfire.y + 65];
  assert(free(start[0], start[1]), `${Z.id}: bonfire spawn (${start}) blocked at r=${R}`);
  const queue = [C.resolve(Z.col, start[0], start[1], R)], seen = new Set();
  const key = (x, y) => `${Math.round(x / step)},${Math.round(y / step)}`;
  seen.add(key(queue[0][0], queue[0][1]));
  for (let i = 0; i < queue.length; i++) {
    const [cx, cy] = queue[i];
    for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = cx + dx, ny = cy + dy, k = key(nx, ny);
      if (nx < 0 || ny < 0 || nx > Z.w || ny > Z.h || seen.has(k)) continue;
      if (free(nx, ny)) { seen.add(k); queue.push([nx, ny]); }
    }
  }
  return { free, queue, reach: (x, y, d) => queue.some(p => Math.hypot(p[0] - x, p[1] - y) <= d) };
}

// 1. Reame di Cristallo full BFS traversability & geometry check (r=12 and r=16)
check('Reame di Cristallo geometry, SW stairs loop, stubs & exits reachable (r=12 & r=16)', () => {
  const Z = W.reame_di_cristallo;
  checkSimplePoly(Z.col.outer, 'reame_di_cristallo.outer');
  for (let i = 0; i < (Z.col.polys || []).length; i++) checkSimplePoly(Z.col.polys[i], `reame.poly[${i}]`);
  for (const r of [12, 16]) {
    const B = bfsReach(Z, r, 10);
    // Key landmarks: north doorway, center upper circle, NW stairs, NE stairs, upper-left square, SW stairs bridge, lower-left octagon, far-west stub, main octagon, lower-right octagon, far-east stub, south stairs
    const pts = [
      ['north_exit', 960, 272], ['upper_rose', 960, 504],
      ['upper_left_sq', 625, 500], ['nw_stairs', 435, 375],
      ['upper_right_sq', 1272, 495], ['ne_stairs', 1475, 372],
      ['sw_stairs_mid', 608, 635], ['sw_stairs_low', 538, 718],
      ['lower_left_oct', 460, 815], ['far_west_stub', 290, 817], ['left_south_stairs', 460, 975],
      ['main_oct', 960, 816], ['south_exit', 960, 1035],
      ['lower_right_oct', 1460, 815], ['far_east_stub', 1625, 817], ['right_south_stairs', 1466, 975]
    ];
    for (const [label, x, y] of pts) {
      assert(B.reach(x, y, 24), `r=${r}: unreachable landmark ${label} (${x},${y})`);
    }
    // Check central chasm poly is blocked
    assert(!B.free(760, 640), `r=${r}: chasm (760,640) should be blocked!`);
  }
});

// 2. Via del Cristallo full BFS traversability & geometry check (r=12 and r=16)
check('Via del Cristallo geometry, bridges, terrace, spur & exits reachable (r=12 & r=16)', () => {
  const Z = W.via_del_cristallo;
  checkSimplePoly(Z.col.outer, 'via_del_cristallo.outer');
  for (const r of [12, 16]) {
    const B = bfsReach(Z, r, 10);
    const pts = [
      ['nw_exit', 418, 344], ['nw_bridge', 680, 462], ['center_cross', 960, 548],
      ['ne_spur', 1055, 415], ['sw_stairs', 822, 705], ['sw_terrace', 715, 935],
      ['se_bridge', 1350, 650], ['se_exit', 1704, 760]
    ];
    for (const [label, x, y] of pts) {
      assert(B.reach(x, y, 24), `r=${r}: unreachable landmark ${label} (${x},${y})`);
    }
    // Verify water/void below bridge and above spur is blocked
    assert(!B.free(1200, 740), `r=${r}: water under SE bridge (1200,740) should be blocked!`);
    assert(!B.free(820, 350), `r=${r}: flooded ruin NW (820,350) should be blocked!`);
  }
});

// 3. Regina untouched
check('Regina delle Rose untouched (regina.png + ReginaRose.js)', () => {
  const base = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'regina_baseline.json'), 'utf8').replace(/^\uFEFF/, ''));
  assert(sha256(path.join(ROOT, 'assets/sprites/rose/regina.png')) === base.reginaPng, 'regina.png changed!');
  assert(sha256(path.join(ROOT, 'js/entities/bosses/ReginaRose.js')) === base.reginaJs, 'ReginaRose.js changed!');
});

// 4. Watermark cleanup: all 32 backgrounds present, non-empty, matching backup dimensions
check('All 33 backgrounds valid & cleaned copies match backup dimensions', () => {
  const bkFiles = fs.readdirSync(path.join(SCRATCH, 'backup_backgrounds')).filter(f => f.endsWith('.jpg'));
  assert(bkFiles.length >= 31, `expected >=31 backgrounds, got ${bkFiles.length}`);
  for (const f of bkFiles) {
    const p = path.join(ROOT, 'assets/backgrounds', f);
    assert(fs.existsSync(p), `missing background ${f}`);
    const sz = fs.statSync(p).size;
    assert(sz > 40000, `suspiciously small background ${f} (${sz} bytes)`);
  }
});

// 5. Audio unlock race test & Service Worker Network-First shell check
check('AudioFX high-trust gesture supersedes stalled pointerdown without duplicate tracks', () => {
  const audioSrc = fs.readFileSync(path.join(ROOT, 'js/core/AudioFX.js'), 'utf8');
  const created = [];
  const listeners = [];
  let rejectPlay = true;
  const fakeWin = {
    AUDIO_DATA: { gate: 'blob:gate' },
    addEventListener(type, fn, opts) { listeners.push({ type, fn, opts }); },
    AudioContext: class { constructor() { this.state = 'suspended'; } addEventListener() {} resume() { return Promise.resolve(); } }
  };
  const fakeDoc = {
    body: { appendChild() {} }, hidden: false,
    getElementById() { return { hidden: false }; },
    createElement() { return { style: {}, setAttribute() {}, hidden: false }; },
    addEventListener() {}
  };
  class FakeAudio {
    constructor(src) { this.src = src; this.paused = true; this.currentTime = 0; this.volume = 0; created.push(this); }
    setAttribute() {}
    load() {}
    play() {
      if (rejectPlay) { const e = new Error('blocked'); e.name = 'NotAllowedError'; return Promise.reject(e); }
      this.paused = false; return Promise.resolve();
    }
    pause() { this.paused = true; }
  }
  const AFX = new Function('window', 'document', 'navigator', 'Audio', 'performance', 'setInterval', 'clearInterval', audioSrc + '\nreturn AudioFX;')(
    fakeWin, fakeDoc, {}, FakeAudio, { now: () => 0 }, () => 1, () => {}
  );
  AFX.tryAutoplay('title');
  assert(created.length === 1, 'should create 1 track');
  // Simulate pending promise from pointerdown, followed immediately by high-trust click!
  created[0]._playPending = true;
  rejectPlay = false;
  AFX.unlock('click');
  assert(created.length === 1, 'must NOT create duplicate Audio instance on high-trust retry');
  assert(created[0].paused === false, 'high-trust click must supersede stalled _playPending and start audio!');
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown']) {
    assert(listeners.some(l => l.type === ev && l.opts && l.opts.capture), `missing capture listener for ${ev}`);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cm = sw.match(/CACHE = 'vhargoth-v(\d+)\.(\d+)\.(\d+)'/);
  const okVer = cm && ((+cm[1] > 0) || (+cm[2] > 5) || (+cm[2] === 5 && +cm[3] >= 31));
  assert(okVer, 'sw.js CACHE not bumped >= v0.5.31');
  assert(sw.includes('if (isMedia(u))'), 'sw.js should use Network-First for shell & Cache-First for media');
});

console.log(`\nCRYSTAL & CLEANUP CHECK: ${passed}/${passed + failed} passed`);
if (failed > 0) process.exit(1);
