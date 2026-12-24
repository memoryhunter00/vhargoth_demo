const fs = require('fs');
const vm = require('vm');

const files = ['lore.js', 'world.js', 'palazzo.js', 'zoneLoader.js', 'zones.js', 'items.js'];
const src = {};
for (const f of files) src[f] = fs.readFileSync('D:/vhargoth/js/data/' + f, 'utf8');
const collideSrc = fs.readFileSync('D:/vhargoth/js/core/Collide.js', 'utf8');

const U = {
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  rand: (a, b) => a + Math.random() * (b - a),
  ang: (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
};
const Assets = { img: () => null, bossSprite: () => null };
const context = {
  U, Assets, console, module: { exports: {} }, require: () => ({}),
  window: {}, document: { querySelector: () => null, createElement: () => ({ getContext: () => null }) },
  localStorage: { getItem: () => null, setItem: () => {} }
};
vm.createContext(context);
for (const f of files) vm.runInContext(src[f], context);
vm.runInContext(collideSrc, context);

const WORLD_ZONES = vm.runInContext('WORLD_ZONES', context);
const Collide = vm.runInContext('Collide', context);

function sceneCol(Z) {
  const c = { ...(Z.col || {}) };
  if (Z.walls && Z.walls.length) c.walls = Z.walls;
  if (Z.blocks) c.blocks = Z.blocks;
  return c;
}
function resolveDisp(col, x, y, r) {
  const q = Collide.resolve(col, x, y, r);
  return { q, disp: Math.hypot(q[0] - x, q[1] - y) };
}
function bboxOf(poly) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
}

// ---------- Flood-fill component analysis on a grid ----------
function analyzeComponents(Z, r, step) {
  const col = sceneCol(Z);
  if (!col.outer) return null;
  const bb = bboxOf(col.outer);
  const nx = Math.ceil((bb.x1 - bb.x0) / step) + 1;
  const ny = Math.ceil((bb.y1 - bb.y0) / step) + 1;
  const walk = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = bb.x0 + i * step, y = bb.y0 + j * step;
    if (resolveDisp(col, x, y, r).disp < 2) walk[j * nx + i] = 1;
  }
  const label = new Int32Array(nx * ny).fill(-1);
  const comps = [];
  const stack = [];
  for (let s = 0; s < nx * ny; s++) {
    if (!walk[s] || label[s] >= 0) continue;
    const id = comps.length;
    let size = 0;
    stack.length = 0; stack.push(s); label[s] = id;
    while (stack.length) {
      const c = stack.pop(); size++;
      const ci = c % nx, cj = (c / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const nc = nj * nx + ni;
        if (walk[nc] && label[nc] < 0) { label[nc] = id; stack.push(nc); }
      }
    }
    comps.push({ id, size });
  }
  const cellOf = (x, y) => {
    const i = U.clamp(Math.round((x - bb.x0) / step), 0, nx - 1);
    const j = U.clamp(Math.round((y - bb.y0) / step), 0, ny - 1);
    return j * nx + i;
  };
  const compAt = (x, y) => {
    const c = cellOf(x, y);
    if (walk[c]) return label[c];
    // cerca la cella percorribile più vicina entro 3 celle
    const ci = c % nx, cj = (c / nx) | 0;
    for (let rad = 1; rad <= 3; rad++) {
      for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        const nc = nj * nx + ni;
        if (walk[nc]) return label[nc];
      }
    }
    return -2;
  };
  const anyInCompNear = (compId, tx, ty, radius) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = j * nx + i;
      if (label[c] !== compId) continue;
      const x = bb.x0 + i * step, y = bb.y0 + j * step;
      if (Math.hypot(x - tx, y - ty) < radius) return true;
    }
    return false;
  };
  return { bb, nx, ny, walk, label, comps, compAt, cellOf, anyInCompNear, step, cellsX: x => bb.x0 + x * step };
}

// ---------- ARENA ----------
console.log('=== ARENA: arena_boss_regina_rose (runtime fuso) ===');
const A = WORLD_ZONES.arena_boss_regina_rose;
console.log('w,h:', A.w, A.h, '| bossKey:', A.bossKey, '| fight:', !!(A.col && A.col.fight));
console.log('bossSpawn:', JSON.stringify(A.bossSpawn));
console.log('bossEntrance:', JSON.stringify(A.bossEntrance));
console.log('bossTrigger:', JSON.stringify(A.bossTrigger));
console.log('arenaBounds:', JSON.stringify(A.arenaBounds));
console.log('exits:', JSON.stringify(A.exits));
console.log('fog:', A.fog ? 'present' : 'MISSING');
const acol = sceneCol(A);
console.log('outer pts:', acol.outer.length, 'bbox:', JSON.stringify(bboxOf(acol.outer)));
console.log('polys:', (acol.polys || []).length, 'caps:', (acol.caps || []).length, 'ell:', (acol.ell || []).length);

function checkPoint(label, x, y, r) {
  const { q, disp } = resolveDisp(acol, x, y, r);
  console.log(`  ${label} (${x},${y}) r=${r}: resolve -> (${q[0].toFixed(1)},${q[1].toFixed(1)}) disp=${disp.toFixed(1)}px ${disp < 2 ? 'OK (libero)' : 'SPOSTATO'}`);
  return disp;
}
console.log('-- Punti chiave (r boss=34 / r player=11) --');
const bs = A.bossSpawn || { x: 960, y: 533 };
checkPoint('bossSpawn', bs.x, bs.y, 34);
if (A.bossEntrance) {
  const be = A.bossEntrance;
  const midx = (be.x0 + be.x1) / 2;
  checkPoint('bossEntrance mid', midx, be.y, 11);
  checkPoint('bossEntrance x0', be.x0, be.y, 11);
  checkPoint('bossEntrance x1', be.x1, be.y, 11);
}
if (A.exits && A.exits[0]) checkPoint('arena exit trigger', A.exits[0].x, A.exits[0].y, 11);
if (A.bossTrigger) checkPoint('bossTrigger center', A.bossTrigger.x, A.bossTrigger.y, 11);

console.log('-- Componenti connesse arena (player r=11, passo 10px) --');
const an = analyzeComponents(A, 11, 10);
const compSizes = an.comps.map(c => c.size).sort((a, b) => b - a);
const totalWalk = compSizes.reduce((s, v) => s + v, 0);
console.log(`  celle percorribili: ${totalWalk}, componenti: ${an.comps.length}, top: ${compSizes.slice(0, 5).join(', ')}`);
const entrySpawn = (() => {
  const pre = WORLD_ZONES.stanza_pre_regina_rose;
  const e = (pre.exits || []).find(e2 => e2.to === 'arena_boss_regina_rose');
  return e ? { x: e.sx, y: e.sy } : null;
})();
console.log('  spawn giocatore in arena (da stanza_pre):', JSON.stringify(entrySpawn));
if (entrySpawn) {
  const cb = an.compAt(bs.x, bs.y), ce = an.compAt(entrySpawn.x, entrySpawn.y);
  console.log(`  componente bossSpawn=${cb}  spawnGiocatore=${ce}  -> ${cb >= 0 && cb === ce ? 'STESSA COMPONENTE (percorso libero)' : 'COMPONENTI DIVERSE (PROBLEMA)'}`);
  if (A.exits && A.exits[0]) {
    const cx = an.compAt(A.exits[0].x, A.exits[0].y);
    console.log(`  componente exitTrigger=${cx} -> ${cx === ce ? 'raggiungibile dallo spawn' : 'NON raggiungibile dallo spawn (PROBLEMA)'}`);
  }
}

console.log('-- Linee rette di percorribilità (player r=11) --');
function lineCheck(label, x0, y0, x1, y1) {
  let maxDisp = 0, blocked = 0, n = 0;
  const len = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.round(len / 5));
  for (let i = 0; i <= steps; i++) {
    const x = x0 + (x1 - x0) * i / steps, y = y0 + (y1 - y0) * i / steps;
    const d = resolveDisp(acol, x, y, 11).disp;
    maxDisp = Math.max(maxDisp, d); n++;
    if (d >= 2) blocked++;
  }
  console.log(`  ${label}: campioni=${n}, bloccati=${blocked}, dispMax=${maxDisp.toFixed(1)}px`);
}
if (entrySpawn) lineCheck('spawn -> bossSpawn (verticale centrale)', entrySpawn.x, entrySpawn.y, bs.x, bs.y);
lineCheck('attraversamento orizzontale a y=bossSpawn', an.bb.x0 + 30, bs.y, an.bb.x1 - 30, bs.y);
lineCheck('attraversamento orizzontale a y=entrata boss', an.bb.x0 + 30, (A.bossEntrance ? A.bossEntrance.y : bs.y + 300), an.bb.x1 - 30, (A.bossEntrance ? A.bossEntrance.y : bs.y + 300));

console.log('-- Simulazione cariche boss (nuovo codice: collide r=34, velocita 430, 0.55s) --');
function simCharge(x0, y0, angDeg) {
  const a = angDeg * Math.PI / 180, sp = 430, dt = 1 / 60;
  let x = x0, y = y0;
  for (let t = 0; t < 0.55; t += dt) {
    x += Math.cos(a) * sp * dt; y += Math.sin(a) * sp * dt;
    const q = Collide.resolve(acol, x, y, 34); x = q[0]; y = q[1];
    const near = Collide.nearest(x, y, acol.outer);
    if (!near.inside) return { x, y, escapedOuter: true };
  }
  return { x, y, escapedOuter: false };
}
for (const deg of [0, 45, 90, 135, 180, 225, 270, 315]) {
  const end = simCharge(bs.x, bs.y, deg);
  const moved = Math.hypot(end.x - bs.x, end.y - bs.y);
  console.log(`  carica ${deg}deg da bossSpawn: fine (${end.x.toFixed(0)},${end.y.toFixed(0)}) distanza=${moved.toFixed(0)}px fuoriOuter=${end.escapedOuter}`);
}
// teletrasporto: campioni casuali in arenaBounds, verifica che resolve li riporti dentro
let teleOut = 0, teleDispMax = 0;
for (let i = 0; i < 200; i++) {
  const x = acol.outer ? U.rand((A.arenaBounds ? A.arenaBounds.x0 : an.bb.x0) + 90, (A.arenaBounds ? A.arenaBounds.x1 : an.bb.x1) - 90) : 0;
  const y = U.rand((A.arenaBounds ? A.arenaBounds.y0 : an.bb.y0) + 70, (A.arenaBounds ? A.arenaBounds.y1 : an.bb.y1) - 70);
  const { q, disp } = resolveDisp(acol, x, y, 34);
  teleDispMax = Math.max(teleDispMax, disp);
  if (!Collide.nearest(q[0], q[1], acol.outer).inside) teleOut++;
}
console.log(`  teletrasporto (200 campioni): fuoriOuter dopo resolve=${teleOut}, dispMax=${teleDispMax.toFixed(0)}px`);

// ---------- Catena portali: raggiungibilità trigger ----------
console.log('\n=== CATENA PORTALI: raggiungibilità trigger ===');
function inboundSpawn(zoneId) {
  for (const [zid, Z] of Object.entries(WORLD_ZONES)) {
    for (const e of (Z.exits || [])) if (e.to === zoneId) return { from: zid, x: e.sx, y: e.sy };
    if (Z.portal && Z.portal.to === zoneId) return { from: zid + '(portal)', x: Z.portal.sx, y: Z.portal.sy };
  }
  return null;
}
function portalReach(zoneId, target) {
  const Z = WORLD_ZONES[zoneId];
  const entry = inboundSpawn(zoneId);
  if (!entry) { console.log(`  ${zoneId}: nessun ingresso trovato`); return; }
  const { disp } = resolveDisp(sceneCol(Z), entry.x, entry.y, 11);
  const an2 = analyzeComponents(Z, 11, 8);
  if (!an2) { console.log(`  ${zoneId}: nessun outer (zona rettangolare), disp spawn=${disp.toFixed(1)}`); return; }
  const ce = an2.compAt(entry.x, entry.y);
  const reach = ce >= 0 && an2.anyInCompNear(ce, target.x, target.y, target.radius);
  console.log(`  ${zoneId}: ingresso da ${entry.from} (${entry.x},${entry.y}) disp=${disp.toFixed(1)}px comp=${ce} -> target entro ${target.radius}px: ${reach ? 'RAGGIUNGIBILE' : 'NON RAGGIUNGIBILE'}`);
}
portalReach('stanza_portale_uno', { x: 960, y: 758, radius: 60 });
portalReach('ultimo_portale', { x: 960, y: 668, radius: 60 });
portalReach('stanza_pre_regina_rose', { x: 960, y: 90, radius: 48 + 18 });
portalReach('reame_di_cristallo', { x: 960, y: 52, radius: 48 + 18 });
portalReach('arena_boss_regina_rose', { x: bs.x, y: bs.y, radius: 120 });

// ---------- Spawn in collisione (tutte le zone) ----------
console.log('\n=== SPAWN CHE CADONO IN COLLISIONE (disp > 5px, r=11) ===');
let spawnTotal = 0, spawnBad = [];
for (const [zid, Z] of Object.entries(WORLD_ZONES)) {
  const col = sceneCol(Z);
  const hasAny = col.outer || (col.walls && col.walls.length) || (col.blocks && col.blocks.length);
  if (!hasAny) continue;
  for (const e of (Z.exits || [])) {
    spawnTotal++;
    const t = WORLD_ZONES[e.to];
    if (!t) continue;
    const { disp } = resolveDisp(sceneCol(t), e.sx, e.sy, 11);
    if (disp > 5) spawnBad.push(`${zid}->${e.to} spawn(${e.sx},${e.sy}) disp=${disp.toFixed(0)}px`);
  }
  if (Z.portal) {
    spawnTotal++;
    const t = WORLD_ZONES[Z.portal.to];
    if (t) {
      const { disp } = resolveDisp(sceneCol(t), Z.portal.sx, Z.portal.sy, 11);
      if (disp > 5) spawnBad.push(`${zid}(portal)->${Z.portal.to} spawn(${Z.portal.sx},${Z.portal.sy}) disp=${disp.toFixed(0)}px`);
    }
  }
}
console.log(`  spawn controllati: ${spawnTotal}, spostati >5px: ${spawnBad.length}`);
for (const s of spawnBad) console.log('  ' + s);
console.log('\nFINE SIMULAZIONE');