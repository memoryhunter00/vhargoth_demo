// Verifica automatica Step 5: Ribilanciamento Combattimento, Economia Anime e Fluidità Movimenti (v0.5.42)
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
  const buf = fs.readFileSync(path.join(ROOT, rel));
  return crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
}

function makeSandbox() {
  const makeImg = () => ({ complete: true, naturalWidth: 300, width: 300, height: 300 });
  const zoneStore = {};
  const ctx = {
    console, Math, Date, Number, String, Array, Object, Set, Map, JSON, RegExp, Error,
    performance: { now: () => 1000 },
    requestAnimationFrame: () => 0,
    document: { getElementById: () => null },
    window: null,
    ZONES_DATA: zoneStore,
    Zones: { add: (z) => { zoneStore[z.id] = z; } },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    Image: function () { return makeImg(); },
    AudioFX: { play: () => {}, tone: () => {}, setMusic: () => {} },
    Assets: {
      playerSprite: () => makeImg(),
      bossSprite: () => makeImg(),
      img: () => makeImg()
    },
    Save: { write: () => {} },
    U: {
      W: 960, H: 540,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
      dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
      ang: (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
      angDiff: (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; },
      rand: (a, b) => a + (b - a) * 0.5,
      mix: (c1) => c1
    },
    Entity: class Entity {
      constructor(x, y, r) { this.x = x; this.y = y; this.r = r; this.vx = 0; this.vy = 0; this.hp = 100; this.dead = false; }
    },
    Projectile: class Projectile {
      constructor(x, y, ang, sp, dmg, owner, color, r = 6, homing = 0, dmgType = 'magic') {
        this.x = x; this.y = y; this.ang = ang; this.sp = sp;
        this.vx = Math.cos(ang) * sp; this.vy = Math.sin(ang) * sp;
        this.dmg = dmg; this.owner = owner; this.color = color; this.r = r;
        this.homing = homing; this.dmgType = dmgType; this.dead = false;
      }
    },
    ArenaScene: class ArenaScene {
      constructor(game) { this.game = game; }
    },
    ITEMS: {
      anello: { weight: 2, defense: 0 },
      campanella: { weight: 1, defense: 0 },
      rabbia_dark: { weight: 2, defense: 0 },
      lanterna: { weight: 1, defense: 0 }
    },
    WEAPONS: {
      lamento: { key: 'lamento', name: 'Lamento', baseDamage: 14, attackSpeed: 1, reach: 68, staminaCost: 1, damageType: 'physical', scaling: { forza: 0.5 } },
      lama_pellegrino: { key: 'lama_pellegrino', name: 'Lama del Pellegrino', baseDamage: 9, attackSpeed: 1.25, reach: 56, staminaCost: 0.8, damageType: 'physical', scaling: { destrezza: 0.45 } }
    },
    Items: { grantStart: () => {} },
    statValue: (up, id) => 10 + (up[id] || 0),
    statPower: (v) => v,
    characterLevel: (up) => 1 + Object.values(up).reduce((a, b) => a + b, 0),
    AsciiFX: { enabled: false, art: () => {} },
    LORE: {},
    GothicUI: { SERIF: 'Georgia, serif' }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const rel of [
    'js/data/origins.js',
    'js/data/world.js',
    'js/data/zones.js',
    'js/entities/Player.js',
    'js/scenes/WorldScene.js',
    'js/entities/Foes.js',
    'js/entities/RoseFoes.js',
    'js/entities/bosses/Boss.js',
    'js/entities/bosses/Bosses.js',
    'js/entities/bosses/ReginaRose.js',
    'js/scenes/MenuScenes.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
  }
  // Export top-level consts from VM script scope onto ctx for inspection
  vm.runInContext(`
    this.__WORLD_ZONES = typeof WORLD_ZONES !== 'undefined' ? WORLD_ZONES : null;
    this.__ORIGINS = typeof CHARACTER_ORIGINS !== 'undefined' ? CHARACTER_ORIGINS : null;
    this.__Player = typeof Player !== 'undefined' ? Player : null;
    this.__Minion = typeof Minion !== 'undefined' ? Minion : null;
    this.__TutBoss = typeof TutBoss !== 'undefined' ? TutBoss : null;
    this.__Rabbia = typeof Rabbia !== 'undefined' ? Rabbia : null;
    this.__Paura = typeof Paura !== 'undefined' ? Paura : null;
    this.__DruidaCorazzata = typeof DruidaCorazzata !== 'undefined' ? DruidaCorazzata : null;
    this.__Avidita = typeof Avidita !== 'undefined' ? Avidita : null;
    this.__Invidia = typeof Invidia !== 'undefined' ? Invidia : null;
    this.__ReginaRose = typeof ReginaRose !== 'undefined' ? ReginaRose : null;
    this.__ReginaRoseV2 = typeof ReginaRoseV2 !== 'undefined' ? ReginaRoseV2 : null;
    this.__OmbraEquilibrio = typeof OmbraEquilibrio !== 'undefined' ? OmbraEquilibrio : null;
    this.__AngeloLuce = typeof AngeloLuce !== 'undefined' ? AngeloLuce : null;
    this.__ReOscuro = typeof ReOscuro !== 'undefined' ? ReOscuro : null;
  `, ctx);
  ctx.WORLD_ZONES = ctx.__WORLD_ZONES;
  ctx.ORIGINS = ctx.__ORIGINS;
  ctx.Player = ctx.__Player;
  ctx.Minion = ctx.__Minion;
  ctx.TutBoss = ctx.__TutBoss;
  ctx.Rabbia = ctx.__Rabbia;
  ctx.Paura = ctx.__Paura;
  ctx.DruidaCorazzata = ctx.__DruidaCorazzata;
  ctx.Avidita = ctx.__Avidita;
  ctx.Invidia = ctx.__Invidia;
  ctx.ReginaRose = ctx.__ReginaRose;
  ctx.ReginaRoseV2 = ctx.__ReginaRoseV2;
  ctx.OmbraEquilibrio = ctx.__OmbraEquilibrio;
  ctx.AngeloLuce = ctx.__AngeloLuce;
  ctx.ReOscuro = ctx.__ReOscuro;
  return ctx;
}

const sb = makeSandbox();

function makeInput(keys = {}, hits = {}) {
  return {
    touchMode: false, gpActive: false, gpMove: { x: 0, y: 0 }, gpAim: { x: 0, y: 0 },
    mouse: { x: 0, y: 0, down: false, right: false, clicked: false }, aim: null, mouseAim: false,
    stick: { x: 0, y: 0 },
    down: (k) => !!keys[k],
    hit: (k) => { const v = !!hits[k]; hits[k] = false; return v; }
  };
}

function makeScene(input, player) {
  const projs = [];
  return {
    game: { input, stage: 1, soul: player.soul, defeated: new Set(), player },
    bounds: { x0: 0, y0: 0, x1: 2000, y1: 2000 },
    arenaBounds: { x0: 0, y0: 0, x1: 1600, y1: 1200 },
    cam: { x: 0, y: 0 },
    t: 10,
    shake: 0,
    player,
    enemies: [],
    projectiles: projs,
    add: (p) => projs.push(p),
    fx: { spawn: () => {}, burst: () => {}, ring: () => {}, popup: () => {}, slashArc: () => {} }
  };
}

check('1. Protected SHA-256 baseline hashes unchanged', () => {
  const expected = {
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

check('2. Protagonist smooth inertia, crisp dodge, velocity-synced walkT & hysteresis', () => {
  const soul = { c: 0.8, glow: '#fff', color: '#fff', shift: () => {} };
  const p = new sb.Player({ name: 'Test', skin: 'vegliante' }, soul);
  const input = makeInput({ KeyD: true });
  const scene = makeScene(input, p);

  // Frame 1 acceleration: should accelerate smoothly (< full target speed)
  p.update(0.016, scene);
  const sp1 = Math.hypot(p.vx, p.vy);
  assert(sp1 > 5 && sp1 < p.speed * 0.65, `Expected smooth accel frame 1, got ${sp1.toFixed(1)} vs ${p.speed.toFixed(1)}`);

  for (let k = 0; k < 30; k++) p.update(0.016, scene);
  const spMax = Math.hypot(p.vx, p.vy);
  assert(spMax > p.speed * 0.94 && spMax <= p.speed * 1.01, `Expected settled speed near ${p.speed.toFixed(1)}, got ${spMax.toFixed(1)}`);
  const walkAtRun = p.walkT;
  assert(walkAtRun > 3 && walkAtRun < 5, `Expected walkT advancing smoothly (~3.8 over 0.5s), got ${walkAtRun}`);

  // Deceleration: stop input, velocity should decay smoothly (not 0 in 1 frame) and settle cleanly
  input.down = () => false;
  p.update(0.016, scene);
  const dec1 = Math.hypot(p.vx, p.vy);
  assert(dec1 > 10 && dec1 < spMax * 0.92, `Expected smooth decel frame 1, got ${dec1.toFixed(1)}`);
  assert(p.walkT >= walkAtRun, `walkT should not hard-reset to 0 on stop`);
  for (let k = 0; k < 25; k++) p.update(0.016, scene);
  assert(Math.hypot(p.vx, p.vy) === 0, `Expected full stop within ~0.4s, got ${Math.hypot(p.vx, p.vy).toFixed(2)}`);

  // Instant dodge burst
  const dInput = makeInput({}, { ShiftLeft: true });
  const dScene = makeScene(dInput, p);
  p.update(0.016, dScene);
  const dashSp = Math.hypot(p.vx, p.vy);
  assert(dashSp > p.speed * 2.5, `Expected instant crisp dodge burst, got ${dashSp.toFixed(1)}`);

  // Hysteresis on vegPose near boundary s=0.38
  p.face = Math.asin(0.39);
  p.vegPose();
  const v1 = p.lastView;
  p.face = Math.asin(0.35);
  p.vegPose();
  assert(p.lastView === v1, `Expected hysteresis to hold ${v1} across slight angle jitter, got ${p.lastView}`);

  // Identical base stats across all 6 origins
  const snap = (origId) => {
    const pp = new sb.Player({ name: 'T', skin: 'vegliante', origin: origId }, soul);
    return JSON.stringify({ hp: pp.maxHp, en: pp.maxEnergy, st: pp.maxStamina, ld: pp.maxLoad, sp: pp.speed, up: pp.up });
  };
  const origins = sb.ORIGINS || [];
  assert(origins.length === 6, `Expected 6 origins, got ${origins.length}`);
  const base = snap(origins[0].id);
  for (const o of origins) assert(snap(o.id) === base, `Origin ${o.id} altered stats`);
});

check('3. Enemy HP/armor/speed/soul hierarchy across all 90+ enemies', () => {
  const all = [];
  for (const [zid, z] of Object.entries(sb.WORLD_ZONES || {})) {
    for (const e of (z.enemies || [])) all.push({ zid, ...e });
  }
  const rose = {};
  for (const [zid, z] of Object.entries(sb.ZONES_DATA || {})) {
    for (const e of (z.enemies || [])) {
      all.push({ zid, ...e });
      if (['rose_wolf', 'rose_druid', 'rose_knight'].includes(e.style)) rose[e.style] = e;
    }
  }
  assert(all.length >= 85, `Expected >=85 total enemies, got ${all.length}`);

  const midLateMissing = all.filter(e => !['foresta_1', 'foresta_2', 'foresta_3', 'tut_2'].includes(e.zid) && (!e.souls || e.souls <= 18));
  assert(midLateMissing.length === 0, `Mid/late enemies stuck on <=18 souls: ${midLateMissing.map(e => `${e.zid}:${e.name}(${e.souls})`).join(', ')}`);

  assert(rose.rose_wolf && rose.rose_druid && rose.rose_knight, 'Missing rose enemy archetypes');
  assert(rose.rose_wolf.hp < rose.rose_druid.hp && rose.rose_druid.hp < rose.rose_knight.hp, 'Rose HP order broken');
  assert(rose.rose_wolf.souls < rose.rose_druid.souls && rose.rose_druid.souls < rose.rose_knight.souls, 'Rose souls order broken');
  assert((rose.rose_wolf.armor || 0) < rose.rose_druid.armor && rose.rose_druid.armor < rose.rose_knight.armor, 'Rose armor order broken');
  assert(rose.rose_knight.speed < rose.rose_druid.speed && rose.rose_druid.speed < rose.rose_wolf.speed, 'Rose speed order broken');

  const noSpeed = all.filter(e => !e.speed);
  assert(noSpeed.length === 0, `Enemies missing explicit speed: ${noSpeed.map(e => `${e.zid}:${e.name}`).join(', ')}`);
});

check('4. Individual Boss stats, differentiated attacks & ChoiceScene BOSS_ESSENCE', () => {
  const bMap = {
    tut_boss: new sb.TutBoss(),
    rabbia: new sb.Rabbia(),
    paura: new sb.Paura(),
    druida_corazzato: new sb.DruidaCorazzata(),
    avidita: new sb.Avidita(),
    invidia: new sb.Invidia(),
    regina_rose: new sb.ReginaRose(),
    ombra_equilibrio: new sb.OmbraEquilibrio(),
    angelo_luce: new sb.AngeloLuce(),
    re_oscurita: new sb.ReOscuro()
  };
  assert(bMap.rabbia.maxHp < bMap.paura.maxHp && bMap.paura.maxHp < bMap.invidia.maxHp, 'Lord HP progression broken');
  assert(bMap.regina_rose.maxHp === 1120 && bMap.regina_rose.power === 12.5, 'ReginaRose base stats mismatch');
  assert(bMap.re_oscurita.maxHp > bMap.angelo_luce.maxHp && bMap.angelo_luce.maxHp > bMap.ombra_equilibrio.maxHp, 'Final boss HP differentiation broken');

  // ReginaRoseV2 inherits updated base stats from Bosses.js without touching ReginaRose.js
  const rv2 = new sb.ReginaRoseV2();
  assert(rv2.maxHp === 1120 && rv2.power === 12.5 && rv2.contactDmg === 11, `ReginaRoseV2 inherited unexpected stats: hp=${rv2.maxHp}, pow=${rv2.power}, cd=${rv2.contactDmg}`);

  // Differentiated projectile damages in Boss base moves
  const soul = { c: 0.8, glow: '#fff', color: '#fff', shift: () => {} };
  const player = new sb.Player({ name: 'T', skin: 'vegliante' }, soul);
  const scene = makeScene(makeInput(), player);
  const boss = bMap.rabbia;
  boss.scene = scene;
  boss.shoot(0, 180, 0, 100, 100, 7, 0.78, 'magic');
  boss.shoot(0, 375, 0, 100, 100, 6, 1.32, 'physical');
  assert(scene.projectiles[0].dmg < scene.projectiles[1].dmg, `Expected light < charged boss dmg, got ${scene.projectiles[0].dmg} vs ${scene.projectiles[1].dmg}`);
  assert(scene.projectiles[1].dmgType === 'physical', 'Expected charged snipe physical dmgType');

  // ChoiceScene BOSS_ESSENCE check (source-level + runtime simulation)
  const menuSrc = fs.readFileSync(path.join(ROOT, 'js/scenes/MenuScenes.js'), 'utf8');
  assert(menuSrc.includes('BOSS_ESSENCE') && menuSrc.includes('regina_rose: 480') && menuSrc.includes('rabbia: 260'), 'ChoiceScene missing BOSS_ESSENCE table');
  const wsSrc = fs.readFileSync(path.join(ROOT, 'js/scenes/WorldScene.js'), 'utf8');
  assert(wsSrc.includes('addEssence(140)'), 'WorldScene missing TutBoss 140 essence reward');
  assert(wsSrc.includes('_chargeBoost'), 'WorldScene missing boss _chargeBoost contact multiplier');
});

check('5. Enemy inertia & velocity-synced animation simulation without NaNs', () => {
  const soul = { c: 0.8, glow: '#fff', color: '#fff', shift: () => {} };
  const player = new sb.Player({ name: 'T', skin: 'vegliante' }, soul);
  player.x = 600; player.y = 500;
  const scene = makeScene(makeInput(), player);

  const foes = [
    new sb.Minion(420, 500, { name: 'Lupo di Cristallo', style: 'rose_wolf', hp: 64, souls: 36, speed: 134, r: 16 }, 1),
    new sb.Minion(350, 500, { name: 'Druido delle Rose', style: 'rose_druid', hp: 88, souls: 52, speed: 76, r: 18, armor: 0.12 }, 1),
    new sb.Minion(460, 500, { name: 'Cavaliere delle Rose', style: 'rose_knight', hp: 165, souls: 95, speed: 68, r: 22, armor: 0.32 }, 1),
    new sb.Minion(400, 440, { name: 'Lupo Spoglio', style: 'wolf', hp: 34, souls: 20, speed: 132, r: 16 }, 1),
    new sb.Minion(430, 560, { name: 'Folletto Guerriero', style: 'warrior', hp: 86, souls: 56, speed: 66, r: 20, armor: 0.3 }, 1),
    new sb.Minion(380, 520, { name: 'Guardia', style: 'dash', hp: 72, souls: 48, speed: 74, r: 18, armor: 0.2 }, 1)
  ];
  for (const f of foes) { f.aggro = true; f.noticeT = 1; scene.enemies.push(f); }

  // Tick 1: smooth acceleration (not instant full speed)
  const anim0 = foes.map(f => f.animT || 0);
  for (const f of foes) f.update(0.016, scene);
  for (let i = 0; i < foes.length; i++) {
    const f = foes[i];
    assert(Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.vx) && Number.isFinite(f.vy), `${f.name} produced NaN`);
    assert((f.animT || 0) > anim0[i], `${f.name} animT did not advance`);
  }

  for (let k = 0; k < 90; k++) {
    scene.t += 0.016;
    for (const f of foes) f.update(0.016, scene);
  }
  for (const f of foes) {
    assert(Number.isFinite(f.x) && Number.isFinite(f.y) && Number.isFinite(f.fa), `${f.name} produced NaN after 90 ticks`);
  }

  // RoseSprites directional hysteresis sanity
  const d1 = sb.RoseSprites.dirOf(Math.atan2(1.0, 0.8), null);
  const d2 = sb.RoseSprites.dirOf(Math.atan2(1.0, 0.92), d1);
  assert(d1 === 'down' && d2 === 'down', `RoseSprites.dirOf hysteresis failed: ${d1} -> ${d2}`);
});

console.log(`\n${passed}/${passed + failed} combat balance checks passed.`);
if (failed > 0) process.exit(1);
