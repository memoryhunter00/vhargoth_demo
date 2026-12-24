// Verifica collegamenti bidirezionali zone
// Carica zones.js via eval (non è JSON valido)

const fs = require('fs');

// Carica zones.js
const zonesCode = fs.readFileSync('js/data/zones.js', 'utf8');

// Esegui il codice per popolare Zones
const Zones = { _data: {}, add(obj) { this._data[obj.id] = obj; } };
eval(zonesCode);

// Helper per calcolare distanza
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

console.log('=== VERIFICA COLLEGAMENTI BIDIREZIONALI ===\n');

let issues = 0;

for (const [zoneId, zone] of Object.entries(Zones._data)) {
  if (!zone.exits) continue;

  for (const exit of zone.exits) {
    const targetId = exit.to;
    const targetZone = Zones._data[targetId];

    if (!targetZone) {
      console.log(`❌ ${zoneId} -> ${targetId}: zona destinazione NON ESISTE`);
      issues++;
      continue;
    }

    // Cerca exit inverso
    let reverseExit = null;
    if (targetZone.exits) {
      reverseExit = targetZone.exits.find(e => e.to === zoneId);
    }

    if (!reverseExit) {
      console.log(`❌ ${zoneId} -> ${targetId}: NESSUN exit inverso in ${targetId}`);
      issues++;
      continue;
    }

    // Verifica allineamento coordinate
    // exit.sx/sy dovrebbero corrispondere a reverseExit.x/y
    const d = dist(exit.sx, exit.sy, reverseExit.x, reverseExit.y);

    if (d > 10) {
      console.log(`⚠️  ${zoneId} -> ${targetId}: DISALLINEAMENTO ${d.toFixed(1)}px`);
      console.log(`    ${zoneId}.exit: sx=${exit.sx}, sy=${exit.sy}`);
      console.log(`    ${targetId}.reverse: x=${reverseExit.x}, y=${reverseExit.y}`);
      issues++;
    } else {
      console.log(`✅ ${zoneId} <-> ${targetId}: OK (${d.toFixed(1)}px)`);
    }
  }
}

console.log(`\n=== RISULTATO: ${issues} problemi trovati ===`);