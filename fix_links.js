// Corregge i disallineamenti sx/sy nei file JSON sorgente
const fs = require('fs');
const path = require('path');

const zonesDir = 'data/zones';

// Carica tutti i JSON
const zones = {};
for (const file of fs.readdirSync(zonesDir).filter(f => f.endsWith('.json'))) {
  const data = JSON.parse(fs.readFileSync(path.join(zonesDir, file), 'utf8'));
  zones[data.id] = { data, file };
}

// Per ogni exit, trova l'inverso e correggi sx/sy
for (const [zoneId, { data: zone }] of Object.entries(zones)) {
  if (!zone.exits) continue;

  for (const exit of zone.exits) {
    const target = zones[exit.to];
    if (!target) continue;

    const reverse = target.data.exits?.find(e => e.to === zoneId);
    if (!reverse) continue;

    // Correggi sx/sy per allinearsi a reverse.x/y
    if (exit.sx !== reverse.x || exit.sy !== reverse.y) {
      console.log(`${zoneId} -> ${exit.to}: sx/sy ${exit.sx},${exit.sy} -> ${reverse.x},${reverse.y}`);
      exit.sx = reverse.x;
      exit.sy = reverse.y;
    }
  }
}

// Scrivi i file corretti
for (const { data, file } of Object.values(zones)) {
  fs.writeFileSync(path.join(zonesDir, file), JSON.stringify(data));
}

console.log('\nFile JSON corretti. Rigenerare zones.js...');
console.log('node tools/build_zones.js');