// Salvataggi persistenti su localStorage, a più slot: un personaggio = uno slot (più "run" in parallelo).
// Formato: { v: 2, last: <id dell'ultimo personaggio giocato>, slots: { <id>: dati } }. Il vecchio salvataggio singolo (v1) viene migrato da solo.
class Save {
  static KEY = 'vhargoth_saves_v2';
  static OLD = 'terra_fantasy_save_v1';
  static _put(db) {
    try {
      localStorage.setItem(Save.KEY, JSON.stringify(db));
      const check = JSON.parse(localStorage.getItem(Save.KEY) || 'null');
      return !!(check && check.slots);
    } catch (e) { return false; }
  }
  static _db() {
    try { const raw = localStorage.getItem(Save.KEY); if (raw) { const d = JSON.parse(raw); if (d && d.slots) return d; } } catch (e) {}
    const db = { v: 2, last: null, slots: {} };
    try { // migrazione del salvataggio singolo della versione precedente
      const old = localStorage.getItem(Save.OLD);
      if (old) { const o = JSON.parse(old); if (o && o.cfg) { o.id = 's' + (o.savedAt || Date.now()).toString(36); db.slots[o.id] = o; db.last = o.id; Save._put(db); localStorage.removeItem(Save.OLD); } }
    } catch (e) {}
    return db;
  }
  static newId() { return 's' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  static all() { return Object.values(Save._db().slots).filter(s => s && s.cfg).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)); }
  static has() { return Save.all().length > 0; }
  static lastId() {
    const db = Save._db();
    if (db.last && db.slots[db.last]) return db.last;
    const a = Save.all(); return a.length ? a[0].id : null;
  }
  static load(id) { const db = Save._db(); id = id || Save.lastId(); return (id && db.slots[id]) || null; }
  static setLast(id) { const db = Save._db(); if (db.slots[id]) { db.last = id; Save._put(db); } }
  static remove(id) { const db = Save._db(); delete db.slots[id]; if (db.last === id) db.last = null; Save._put(db); }
  static write(game) {
    if (!game || !game.player) return false;
    const p = game.player, id = game.slotId || (game.slotId = Save.newId());
    const data = {
      id,
      cfg: p.cfg,
      essence: p.essence,
      up: { ...p.up },
      items: p.items,
      equipped: p.equipped || [],
      weaponKey: p.weaponKey,
      weaponLevels: { ...p.weaponLevels },
      soul: game.soul.corruption,
      stage: game.stage,
      flasks: p.flasks,
      estusOwned: !!p.estusOwned,
      bonfire: game.bonfire || { zone: 'santuario', x: 805, y: 1159 },
      bloodstain: game.bloodstain || null,
      zone: game.currentZone || 'santuario',
      visited: Array.from(game.visited || ['santuario']),
      bonfires: Array.from(game.litBonfires || ['santuario']),
      defeated: Array.from(game.defeated || []),
      shortcuts: Array.from(game.shortcuts || []),
      relics: Array.from(game.relics || []),
      loreFound: Array.from(game.loreFound || []),
      crystalAwake: !!game.crystalAwake,
      seenBossIntros: Array.from(game.seenBossIntros || []),
      ...(window.BossChallenge ? BossChallenge.serialize(game) : { ngPlus: 0, bossChallengeLevels: {}, activatedBossAltars: [] }),
      ...(window.Checkpoints ? Checkpoints.serialize(game) : { activatedCheckpoints: [], lastCheckpointId: null }),
      tutBossTrialUnlocked: !!game.tutBossTrialUnlocked,
      tutBossTrialWins: Math.max(0, Math.floor(Number(game.tutBossTrialWins) || 0)),
      tutBossTrialRewardTier: Math.max(0, Math.floor(Number(game.tutBossTrialRewardTier) || 0)),
      savedAt: Date.now()
    };
    const db = Save._db(); db.slots[id] = data; db.last = id;
    return Save._put(db);
  }
  static clear() { try { localStorage.removeItem(Save.KEY); localStorage.removeItem(Save.OLD); } catch (e) {} }
}
