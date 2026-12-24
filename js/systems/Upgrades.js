const STAT_BASE = 10;
const STAT_MAX = 99;
const WEAPON_MAX_LEVEL = 10;
const STAT_SOFT_CAPS = [20, 40, 60];
const STAT_NAMES = {
  vigore: 'Vigore',
  mente: 'Mente',
  tempra: 'Tempra',
  vitalita: 'Vitalità',
  forza: 'Forza',
  destrezza: 'Destrezza',
  intelligenza: 'Intelligenza',
  fede: 'Fede',
  fortuna: 'Fortuna'
};
const UPGRADES = [
  { id: 'vigore', name: 'Vigore', desc: '+Vita massima', max: STAT_MAX - STAT_BASE },
  { id: 'mente', name: 'Mente', desc: '+Mana massimo e rigenerazione', max: STAT_MAX - STAT_BASE },
  { id: 'tempra', name: 'Tempra', desc: '+Stamina massima', max: STAT_MAX - STAT_BASE },
  { id: 'vitalita', name: 'Vitalità', desc: '+Carico equipaggiabile', max: STAT_MAX - STAT_BASE },
  { id: 'forza', name: 'Forza', desc: 'Scaling delle armi pesanti', max: STAT_MAX - STAT_BASE },
  { id: 'destrezza', name: 'Destrezza', desc: 'Scaling delle armi agili', max: STAT_MAX - STAT_BASE },
  { id: 'intelligenza', name: 'Intelligenza', desc: 'Potenzia la Sfera d’Anima', max: STAT_MAX - STAT_BASE },
  { id: 'fede', name: 'Fede', desc: 'Potenzia l’Onda runica', max: STAT_MAX - STAT_BASE },
  { id: 'fortuna', name: 'Fortuna', desc: '+Essenze ottenute', max: STAT_MAX - STAT_BASE }
];

function statValue(up, id) {
  return STAT_BASE + Math.max(0, Math.min(STAT_MAX - STAT_BASE, Number(up && up[id]) || 0));
}

function statPower(value) {
  let points = Math.max(0, value - STAT_BASE), power = 0, lower = STAT_BASE;
  for (const [cap, weight] of [[20, 1], [40, 0.55], [60, 0.28], [STAT_MAX, 0.12]]) {
    const span = Math.min(points, cap - lower);
    power += span * weight;
    points -= span;
    lower = cap;
    if (points <= 0) break;
  }
  return power;
}

function characterLevel(up) {
  return 1 + Object.keys(STAT_NAMES).reduce((sum, id) => sum + (Number(up && up[id]) || 0), 0);
}

function upgradeCost(level) {
  return Math.floor(35 + 18 * Math.max(1, level) + 0.65 * Math.max(1, level) ** 2);
}

function weaponUpgradeCost(level) {
  return Math.floor(45 + 55 * level + 25 * level * level);
}

function upgradePreview(player, id) {
  const current = player.statValue(id);
  if (current >= STAT_MAX) return 'Caratteristica al limite';
  const gain = statPower(current + 1) - statPower(current);
  if (id === 'vigore') return `Vita massima +${Math.round(gain * 8 * (1 + 0.3 * (1 - player.c)))}`;
  if (id === 'mente') return `Mana +${Math.round(gain * 5)} · rigenerazione +${(gain * 0.2).toFixed(1)}/s`;
  if (id === 'tempra') return `Stamina massima +${Math.round(gain * 2.2)}`;
  if (id === 'vitalita') return `Carico massimo +${(gain * 2).toFixed(1)}`;
  if (id === 'forza' || id === 'destrezza') {
    const weapon = WEAPONS[player.weaponKey] || WEAPONS.lamento;
    const item = ITEMS[player.weaponKey] || ITEMS.lamento;
    return `Danno ${item.name} +${(gain * (weapon.scaling[id] || 0) * player.dmgMult).toFixed(1)}`;
  }
  if (id === 'intelligenza') return `Sfera d’Anima +${(gain * 1.6 * player.dmgMult).toFixed(1)} danni`;
  if (id === 'fede') return `Onda runica +${(gain * 2.2 * player.dmgMult).toFixed(1)} danni`;
  return `Essenze ottenute +${(gain * 0.6).toFixed(1)}%`;
}
