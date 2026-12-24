const fs = require('fs');
const vm = require('vm');

// Carica i file nell'ordine esatto di index.html / play3d.html
const lore = fs.readFileSync('D:/vhargoth/js/data/lore.js', 'utf8');
const world = fs.readFileSync('D:/vhargoth/js/data/world.js', 'utf8');
const palazzo = fs.readFileSync('D:/vhargoth/js/data/palazzo.js', 'utf8');
const zoneLoader = fs.readFileSync('D:/vhargoth/js/data/zoneLoader.js', 'utf8');
const zones = fs.readFileSync('D:/vhargoth/js/data/zones.js', 'utf8');
const items = fs.readFileSync('D:/vhargoth/js/data/items.js', 'utf8');

// Stub minimi per U e Assets usati dai file dati
const U = {
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  rand: (a, b) => a + Math.random() * (b - a),
  ang: (a, b) => Math.atan2(b.y - a.y, b.x - a.x)
};
const Assets = { img: () => null, bossSprite: () => null };

const context = { U, Assets, console, module: { exports: {} }, require: () => ({}), window: {}, document: { querySelector: () => null, createElement: () => ({ getContext: () => null }) }, localStorage: { getItem: () => null, setItem: () => {} } };
vm.createContext(context);

vm.runInContext(lore, context);
vm.runInContext(world, context);
vm.runInContext(palazzo, context);
vm.runInContext(zoneLoader, context);
vm.runInContext(zones, context);
vm.runInContext(items, context);

const WORLD_ZONES = vm.runInContext('typeof WORLD_ZONES !== "undefined" ? WORLD_ZONES : null', context);
if (!WORLD_ZONES) { console.log('WORLD_ZONES non trovato. Keys nel contesto:', Object.keys(context)); process.exit(1); }

function verifyBidirectional() {
  const problems = [];
  const checked = new Set();

  for (const [zoneId, Z] of Object.entries(WORLD_ZONES)) {
    if (!Z.exits) continue;
    for (const ex of Z.exits) {
      const key = `${zoneId}->${ex.to}`;
      if (checked.has(key)) continue;
      checked.add(key);

      const targetZone = WORLD_ZONES[ex.to];
      if (!targetZone) {
        problems.push({ from: zoneId, to: ex.to, issue: 'DESTINATION ZONE MISSING from merged WORLD_ZONES', dist: null });
        continue;
      }
      if (!targetZone.exits) {
        problems.push({ from: zoneId, to: ex.to, issue: 'TARGET ZONE HAS NO EXITS', dist: null });
        continue;
      }

      const reverseExits = targetZone.exits.filter(re => re.to === zoneId);
      if (reverseExits.length === 0) {
        problems.push({ from: zoneId, to: ex.to, issue: 'NO REVERSE EXIT FOUND', dist: null });
        continue;
      }

      // Find closest reverse exit
      let bestDist = Infinity, bestRev = null;
      for (const rev of reverseExits) {
        const dx = ex.sx - rev.x;
        const dy = ex.sy - rev.y;
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) { bestDist = dist; bestRev = rev; }
      }

      if (bestDist > 10) {
        problems.push({
          from: zoneId, to: ex.to,
          issue: `SPAWN MISALIGN: ${bestDist.toFixed(1)}px from reverse exit (${bestRev.x},${bestRev.y})`,
          dist: bestDist,
          spawn: { x: ex.sx, y: ex.sy },
          reverseTrigger: { x: bestRev.x, y: bestRev.y }
        });
      }
    }
  }
  return problems;
}

// Verifica anche i portal
function verifyPortals() {
  const problems = [];
  for (const [zoneId, Z] of Object.entries(WORLD_ZONES)) {
    if (Z.portal) {
      const p = Z.portal;
      const targetZone = WORLD_ZONES[p.to];
      if (!targetZone) {
        problems.push({ from: zoneId, to: p.to, issue: 'PORTAL: DESTINATION ZONE MISSING', dist: null });
        continue;
      }
      // Check if target has a matching exit or portal back
      const reverseExits = (targetZone.exits || []).filter(re => re.to === zoneId);
      const reversePortal = targetZone.portal && targetZone.portal.to === zoneId ? [targetZone.portal] : [];
      const allReverse = [...reverseExits, ...reversePortal];
      if (allReverse.length === 0) {
        problems.push({ from: zoneId, to: p.to, issue: 'PORTAL: NO REVERSE CONNECTION', dist: null });
        continue;
      }
      let bestDist = Infinity, bestRev = null;
      for (const rev of allReverse) {
        const dx = p.sx - rev.x;
        const dy = p.sy - rev.y;
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) { bestDist = dist; bestRev = rev; }
      }
      if (bestDist > 10) {
        problems.push({
          from: zoneId, to: p.to,
          issue: `PORTAL SPAWN MISALIGN: ${bestDist.toFixed(1)}px from reverse trigger (${bestRev.x},${bestRev.y})`,
          dist: bestDist,
          spawn: { x: p.sx, y: p.sy },
          reverseTrigger: { x: bestRev.x, y: bestRev.y }
        });
      }
    }
  }
  return problems;
}

const bidirProblems = verifyBidirectional();
const portalProblems = verifyPortals();
const allProblems = [...bidirProblems, ...portalProblems];

console.log('=== MERGED RUNTIME LINK VERIFICATION ===');
console.log(`Total zones in WORLD_ZONES: ${Object.keys(WORLD_ZONES).length}`);
console.log(`Bidirectional problems: ${bidirProblems.length}`);
console.log(`Portal problems: ${portalProblems.length}`);
console.log(`Total problems: ${allProblems.length}\n`);

if (allProblems.length === 0) {
  console.log('✓ ALL LINKS ALIGNED (within 10px tolerance)');
} else {
  for (const p of allProblems) {
    console.log(`[${p.from} -> ${p.to}] ${p.issue}`);
    if (p.spawn && p.reverseTrigger) {
      console.log(`  spawn: (${p.spawn.x}, ${p.spawn.y})  reverse trigger: (${p.reverseTrigger.x}, ${p.reverseTrigger.y})`);
    }
  }
}

// Lista zone per debug
console.log('\n=== ZONES IN MERGED WORLD_ZONES ===');
for (const [id, Z] of Object.entries(WORLD_ZONES)) {
  const hasCol = Z.col ? 'col' : 'no-col';
  const exits = Z.exits ? Z.exits.length : 0;
  const portal = Z.portal ? 'portal' : 'no-portal';
  console.log(`  ${id}: ${hasCol}, ${exits} exits, ${portal}`);
}