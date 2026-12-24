// Fix remaining 7 issues
const fs = require('fs');
const path = require('path');

const zonesDir = 'data/zones';

// Carica tutti i JSON esistenti
const zones = {};
for (const file of fs.readdirSync(zonesDir).filter(f => f.endsWith('.json'))) {
  const data = JSON.parse(fs.readFileSync(path.join(zonesDir, file), 'utf8'));
  zones[data.id] = { data, file };
}

// 1. Aggiungi exit reame_di_cristallo -> stanza_portale_uno
// reame_di_cristallo.json ha già exit verso stanza_portale_uno, basta aggiungere il reverse in stanza_portale_uno.json
if (!zones['stanza_portale_uno']?.data?.exits?.some(e => e.to === 'reame_di_cristallo')) {
  zones['stanza_portale_uno'].data.exits.push({
    x: 960, y: 758, r: 48, to: 'reame_di_cristallo',
    sx: 960, sy: 158, label: 'Attiva il portale'
  });
  console.log('Aggiunto exit reame_di_cristallo in stanza_portale_uno');
}

// 2. Aggiungi exit inversi sanctuary -> missing zones (creiamo file JSON minimali)
const missingZones = ['villaggio', 'palude', 'bastione', 'tut_3', 'catacombe'];
for (const missingId of missingZones) {
  if (!zones[missingId]) {
    const zoneData = {
      id: missingId,
      col: { outer: [], polys: [], caps: [], occ: [] },
      exits: [],
      enemies: [], chests: [], bonfire: { x: 960, y: 512, name: missingId.replace('_', ' '), hidden: true }
    };

    // Determina coordinate uscite basate sulle vicine
    let exits = [];
    if (missingId === 'villaggio') {
      exits = [{ x: 960, y: 805, r: 65, to: 'santuario', sx: 1780, sy: 600, label: 'Borgo Dimenticato di Oakhaven' }];
    } else if (missingId === 'palude') {
      exits = [{ x: 1547, y: 805, r: 65, to: 'santuario', sx: 150, sy: 580, label: 'Sentiero Est: Palude Muta' }];
    } else if (missingId === 'bastione') {
      exits = [{ x: 805, y: 94, r: 75, to: 'santuario', sx: 950, sy: 1080, reqBosses: 4, label: 'Bastione della Corona (4 Signori)' }];
    } else if (missingId === 'tut_3') {
      exits = [{ x: 805, y: 1523, r: 70, to: 'santuario', sx: 960, sy: 393, label: 'Indietro: Arena del Custode' }];
    } else if (missingId === 'catacombe') {
      exits = [{ x: 234, y: 1414, r: 55, to: 'santuario', sx: 1540, sy: 160, shortcutId: 'sc_cripta_alta', side: 'locked', label: 'Scala delle Catacombe' }];
    }

    zoneData.exits = exits;
    zones[missingId] = { data: zoneData, file: `${missingId}.json` };
    console.log(`Creato file JSON ${missingId}.json`);
  }
}

// 3. Aggiungi exit ultimo_portale -> stanza_pre_regina_rose
if (!zones['ultimo_portale']?.data?.exits?.some(e => e.to === 'stanza_pre_regina_rose')) {
  zones['ultimo_portale'].data.exits.push({
    x: 960, y: 1017, r: 48, to: 'stanza_pre_regina_rose',
    sx: 960, sy: 900, label: 'Sala della Regina delle Rose'
  });
  console.log('Aggiunto exit ultimo_portale -> stanza_pre_regina_rose');
}

// Scrivi tutti i file corretti
for (const { data, file } of Object.values(zones)) {
  fs.writeFileSync(path.join(zonesDir, file), JSON.stringify(data));
}

console.log('\nFix completato. Ricarica verify_links.js...');