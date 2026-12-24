// Armi, protezioni e reliquie. I modelli usano le illustrazioni già presenti nel progetto.
const WEAPONS = {
  lamento: {
    key: 'lamento', baseDamage: 14, weight: 8, attackSpeed: 0.84, staminaCost: 1.14, reach: 92,
    scaling: { forza: 3.2, destrezza: 0.6 }, damageType: 'physical', description: 'Spadone lento e pesante; trae forza soprattutto da Forza.'
  },
  lama_pellegrino: {
    key: 'lama_pellegrino', baseDamage: 9, weight: 2.5, attackSpeed: 1.28, staminaCost: 0.72, reach: 66,
    scaling: { forza: 0.8, destrezza: 3.0 }, damageType: 'physical', description: 'Lama leggera e rapida; cresce soprattutto con Destrezza.'
  }
};

const ITEMS = {
  lamento: { key: 'lamento', name: 'Lamento di Aldric', sub: 'Spadone · Arma', icon: 'item_spada', glyph: '⚔', equip: true, slot: 'weapon', weapon: 'lamento', weight: 8, effect: 'Fendente pesante a combo da 3 colpi e parata dei proiettili.',
    lore: '«Non fu la lama a tradire il Re. Fu la mano che non seppe più distinguere ciò che amava da ciò che temeva di perdere.» Corrotto, ma intriso di memoria e dolore.' },
  lama_pellegrino: { key: 'lama_pellegrino', name: 'Lama del Pellegrino', sub: 'Lama leggera · Arma', icon: 'item_spada', glyph: '†', equip: true, slot: 'weapon', weapon: 'lama_pellegrino', weight: 2.5, effect: 'Attacchi rapidi e poco costosi; scala soprattutto con Destrezza.',
    lore: 'Il filo è consumato da mani che non lasciarono iscrizioni. La guardia, invece, è stata lucidata fino a brillare.' },
  mantello_cenere: { key: 'mantello_cenere', name: 'Mantello di cenere', sub: 'Veste leggera · Armatura', glyph: '◇', equip: true, slot: 'armor', weight: 3, defense: 0.05, magicDefense: 0.08, effect: 'Protezione lieve, peso ridotto: non ostacola la schivata.',
    lore: 'Un tessuto ruvido, riparato più volte. Trattiene il calore di un fuoco che nessuno ricorda.' },
  armatura_murata: { key: 'armatura_murata', name: 'Corazza del Guardavia', sub: 'Armatura pesante', glyph: '⛨', equip: true, slot: 'armor', weight: 20, defense: 0.3, magicDefense: 0.08, effect: 'Riduce i danni fisici, ma il peso grava sulla corsa e sulla schivata.',
    lore: 'Una corazza di piastre annerite, lasciata accanto al sentiero. La ruggine non è riuscita a coprire i colpi ricevuti.' },
  estus_flask: { key: 'estus_flask', name: 'Fiasca d’Estus', sub: 'Rituale di cura', glyph: '⚗', effect: 'Cura una parte della Vita. Si ricarica al falò.',
    lore: 'Il vetro è caldo, benché il fuoco al suo interno sembri spento. Qualcuno l’ha stretta fino a lasciare un’impronta nel metallo.' },
  anello: { key: 'anello', name: 'Anello del Primo Sigillo', sub: 'Reliquia runica (Equipaggiabile)', icon: 'item_anello_sigillo', equip: true, effect: '+25 Vita Massima quando equipaggiato.',
    lore: 'Antico metallo ossidato con rune luminose incastonate. Capace di attivare meccanismi ormai dimenticati.' },
  campanella: { key: 'campanella', name: 'Campanella Muta', sub: 'Reliquia della Cattedrale (Equipaggiabile)', icon: 'item_campanella', equip: true, effect: '+18 Velocità di movimento quando equipaggiata.',
    lore: 'Bronzo scuro e patinato, iscrizioni religiose usurate. Il suono non è udibile, ma risuona negli echi.' },
  lanterna: { key: 'lanterna', name: 'Lanterna del Viaggiatore', sub: 'Reliquia comune (Equipaggiabile)', icon: 'item_lanterna', equip: true, effect: 'Luce più ampia attorno all\'eroe e +0.8 rigenerazione HP/s.',
    lore: 'Ferro battuto annerito, vetro crepato e fuligginoso. Emette ancora un fioco calore: basta per non perdere la strada.' }
};
const Items = {
  grantStart(p) {
    if (!Array.isArray(p.items)) p.items = [];
    for (const key of ['lamento', 'lama_pellegrino', 'mantello_cenere']) {
      if (!p.items.some(x => x.key === key)) p.items.unshift({ ...ITEMS[key] });
    }
    if (!Array.isArray(p.equipped)) p.equipped = [];
    if (!p.equipped.includes('lamento')) p.equipped.push('lamento');
    if (!p.equipped.includes('mantello_cenere')) p.equipped.push('mantello_cenere');
    if (!WEAPONS[p.weaponKey]) p.weaponKey = 'lamento';
  },
  effectOf(it) {
    if (!it) return '';
    if (it.effect) return it.effect;
    if (it.weapon && WEAPONS[it.weapon]) return WEAPONS[it.weapon].description;
    if (it.key && ITEMS[it.key]) return ITEMS[it.key].effect;
    if (it.key && it.key.endsWith('_pure')) return 'Reliquia della Luce: simbolo di purificazione dell\'Anima.';
    if (it.key && it.key.endsWith('_dark')) return 'Reliquia dell\'Abisso: +15% Danno se equipaggiata (Rabbia) o potere oscuro.';
    return 'Reliquia raccolta durante il pellegrinaggio.';
  }
};
