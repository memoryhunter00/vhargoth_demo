// Verifica automatica v0.5.43: Effetti di illuminazione e particellari nella stanza pre-boss della Regina delle Rose
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = 'd:/vhargoth';
let passed = 0, failed = 0;

function check(name, fn) {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL  ${name}: ${err.message}`);
    failed++;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function sha256(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex').toUpperCase();
}

function makeMockCtx() {
  const mkGrad = () => ({ addColorStop: () => {} });
  return {
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    imageSmoothingEnabled: true,
    save: () => {},
    restore: () => {},
    translate: () => {},
    scale: () => {},
    rotate: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    arc: () => {},
    ellipse: () => {},
    clip: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    clearRect: () => {},
    drawImage: () => {},
    createRadialGradient: mkGrad,
    createLinearGradient: mkGrad
  };
}

function makeSandbox() {
  const zoneStore = {};
  const mockImg = { width: 1376, height: 768, complete: true, naturalWidth: 1376 };
  const ctx = {
    console, Math, Date, Number, String, Array, Object, Set, Map, JSON, RegExp, Error,
    performance: { now: () => 1000 },
    document: {
      createElement: () => ({ width: 0, height: 0, getContext: () => makeMockCtx() })
    },
    window: null,
    PALAZZO_ZONE_IDS: ['stanza_pre_regina_rose', 'arena_boss_regina_rose', 'via_reale'],
    LIGHT_MAPS: {},
    CRYSTAL_SPOTS: {},
    ZONES_DATA: zoneStore,
    Zones: {
      add: (z) => { zoneStore[z.id] = z; }
    },
    Assets: { img: () => mockImg },
    PetalFX: { pool: [1], _init: () => {} },
    EnvFX: { makeWater: () => [] },
    Awaken: { src: (_s, img) => img },
    U: { W: 960, H: 540, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const rel of [
    'js/data/zones.js',
    'js/core/AtmosphereFX.js',
    'js/core/GardenFX.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
  }
  return ctx;
}

check('1. Protected SHA-256 hashes & stanza_pre_regina_rose.jpg untouched', () => {
  const expected = {
    'assets/backgrounds/stanza_pre_regina_rose.jpg': 'D71A467AD3F63793DD654C393C48DE12D08E10B096ABF851138F1C02975BD6A6',
    'assets/sprites/monumento_vincolo.png': 'E0676946687B16587A85F5EC98A9B5CA87B3C9A2344CF794ABEAC28F62EB544C',
    'assets/sprites/rose/regina.png': '21E20C6106DFC7985A8488E45EC4BDAB6121518D1F03A16C18F9E64E4C3E7893',
    'js/entities/bosses/ReginaRose.js': '7B21FEC4199877F5303CB46C4E06A1270DB69B4B6FB3538694AFD5199BA8BE1B',
    'assets/sprites/rose/lupo.png': '8C32074220BDEE4804B6F8BBC143413FE6161EBEE934F3A5E2245F3D7D18BF7C',
    'assets/sprites/rose/druido.png': '5C6596B7DB16F47D6EDE92C3184F8DE08E7F31028A5A3D6D85AB1B44DD8A9F4C'
  };
  for (const [f, h] of Object.entries(expected)) {
    const got = sha256(f);
    assert(got === h, `${f} hash changed: ${got} !== ${h}`);
  }
});

check('2. stanza_pre_regina_rose JSON & compiled zones.js lights/geometry integrity', () => {
  const sb = makeSandbox();
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zones/stanza_pre_regina_rose.json'), 'utf8'));
  const compiled = sb.ZONES_DATA.stanza_pre_regina_rose;
  assert(compiled && Array.isArray(compiled.lights), 'Compiled stanza_pre_regina_rose missing lights');
  assert(raw.lights.length === 9 && compiled.lights.length === 9, `Expected 9 fire lights (2 bonfire + 7 torches), got ${compiled.lights.length}`);
  assert(compiled.lights.every(l => l.fire === true), 'All pre-boss room lights must be flagged fire: true');
  assert(compiled.lights.filter(l => l.big).length === 2, 'Expected 2 layered central bonfire lights');
  assert(raw.exits.length === 2 && raw.enemies.length === 0 && raw.chests.length === 0, 'Room exits/enemies/chests altered');
  assert(raw.bonfire.x === 960 && raw.bonfire.y === 115, 'Bonfire spawn anchor altered');
  assert(raw.col.outer.length === 42 && raw.col.polys.length === 1, 'Room collision geometry altered');
  // Arena boss must not inherit pre-boss room lights
  const arena = sb.ZONES_DATA.arena_boss_regina_rose;
  assert(!arena.lights || arena.lights.length === 0, 'arena_boss_regina_rose should not have pre-boss lights');
});

check('3. AtmosphereFX uses dedicated indoor hearth profile only for stanza_pre_regina_rose', () => {
  const sb = makeSandbox();
  const [pk] = sb.AtmosphereFX.profileFor('stanza_pre_regina_rose', { biome: 'giardino' });
  assert(pk === 'hearth', `Expected hearth profile, got ${pk}`);
  const P = sb.AtmosphereFX.PROFILES.hearth;
  assert(P && P.shafts === 0 && !P.leaves, 'hearth profile must have 0 sunlit shafts and no falling leaves');

  // Verify neighboring garden zones remain on 'garden'
  for (const z of ['via_reale', 'giardini_centro', 'arena_boss_regina_rose']) {
    const [k] = sb.AtmosphereFX.profileFor(z, { biome: 'giardino' });
    assert(k === 'garden', `Zone ${z} unexpectedly changed profile to ${k}`);
  }

  const s = { zoneId: 'stanza_pre_regina_rose', Z: { w: 1920, h: 1080, biome: 'giardino' }, game: { defeated: new Set() }, cam: { x: 480, y: 270 } };
  sb.AtmosphereFX.make(s);
  assert(s.atmos.key === 'hearth' && Array.isArray(s.atmos.shafts) && s.atmos.shafts.length === 0, 'AtmosphereFX.make hearth mismatch');
  sb.AtmosphereFX.update(s, 0.05);
  const r = { g: makeMockCtx() };
  sb.AtmosphereFX.drawBack(s, r);
  sb.AtmosphereFX.drawFront(s, r);
});

check('4. GardenFX hearth pool counts, animation, heat distortion & clean enter/exit/re-enter', () => {
  const sb = makeSandbox();
  const r = { g: makeMockCtx() };
  const makeScene = (zoneId) => ({
    zoneId,
    Z: { id: zoneId, w: 1920, h: 1080, lights: sb.ZONES_DATA[zoneId].lights || [] },
    cam: { x: 480, y: 260 },
    player: { x: 960, y: 680 },
    checkpointObj: { x: 1235, y: 395 },
    waterFx: []
  });

  // Enter pre-boss room
  const s1 = makeScene('stanza_pre_regina_rose');
  sb.GardenFX.make(s1);
  assert(s1.gfx && s1.gfx.hearth, 'GardenFX.make failed to create hearth state');
  const h = s1.gfx.hearth;
  assert(h.torches.length === 7, `Expected 7 torches, got ${h.torches.length}`);
  assert(h.embers.length === 44, `Expected 44 bonfire embers, got ${h.embers.length}`);
  assert(h.sparks.length === 18, `Expected 18 bonfire sparks, got ${h.sparks.length}`);
  assert(h.torchSparks.length === 35, `Expected 35 torch sparks (5*7), got ${h.torchSparks.length}`);
  assert(h.motes.length === 36, `Expected 36 light-reactive motes, got ${h.motes.length}`);
  assert(h.shadowC && h.shadowC.width === 320 && h.shadowC.height === 180, 'Expected reusable 320x180 shadow contrast canvas');

  const y0 = h.embers[0].y;
  for (let i = 0; i < 60; i++) sb.GardenFX.update(s1, 0.03);
  assert(h.embers.length === 44 && h.sparks.length === 18 && h.torchSparks.length === 35 && h.motes.length === 36, 'Pool sizes mutated (leak/duplication)');
  assert(h.embers.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)), 'NaN in ember positions');
  assert(h.sparks.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)), 'NaN in spark positions');
  assert(h.torchSparks.every(e => Number.isFinite(e.x) && Number.isFinite(e.y)), 'NaN in torchSpark positions');
  assert(h.embers[0].y !== y0, 'Embers did not animate');

  sb.GardenFX.drawGround(s1, r);
  sb.GardenFX.drawAir(s1, r);

  // Transition to boss arena: zero leaking hearth effects or pre-boss lights
  const sArena = makeScene('arena_boss_regina_rose');
  sb.GardenFX.make(sArena);
  assert(!sArena.gfx.hearth, 'hearth leaked into arena_boss_regina_rose');
  assert(!sArena.Z.lights || sArena.Z.lights.length === 0, 'pre-boss lights leaked into arena_boss_regina_rose');

  // Re-enter pre-boss room: clean single instance, no duplication
  const s2 = makeScene('stanza_pre_regina_rose');
  sb.GardenFX.make(s2);
  assert(s2.gfx.hearth.embers.length === 44 && s2.gfx.hearth.torchSparks.length === 35, 'Re-enter duplicated hearth particles');
});

check('5. WorldScene fire flicker support & sw.js cache bumped to v0.5.43', () => {
  const wsSrc = fs.readFileSync(path.join(ROOT, 'js/scenes/WorldScene.js'), 'utf8');
  assert(wsSrc.includes('if (L.fire)'), 'WorldScene missing L.fire flicker branch');
  assert(wsSrc.includes('Math.max(200, (L.r || 160) + 40)'), 'WorldScene missing expanded light culling pad');
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert(swSrc.includes("vhargoth-v0.5.43"), 'sw.js cache not bumped to vhargoth-v0.5.43');
});

console.log(`\n${passed}/${passed + failed} pre-boss fire & lighting checks passed.`);
if (failed > 0) process.exit(1);
