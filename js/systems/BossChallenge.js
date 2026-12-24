// Sistema unificato Boss Remembrance / Boss Challenge.
// REGOLE FONDAMENTALI:
// - Ogni boss ha il proprio livello individuale persistente (game.bossChallengeLevels[bossId]) senza limite superiore.
// - Il livello individuale della Boss Challenge e il ciclo NG+ globale (game.ngPlus) sono sistemi COMPLETAMENTE INDIPENDENTI:
//   la difficoltà combinata moltiplica il fattore NG+ globale per il fattore personale del boss senza mai sommare o fondere i due contatori.
// - Per sbloccare la Rimembranza occorre prima sconfiggere il boss e poi attivare il relativo altare/falò.
// - Le sfide ripetute non duplicano mai reliquie uniche né riattivano scelte/cutscene/conseguenze narrative già compiute.
const BossChallenge = {
  // Nomi e colori dei boss per il prompt e l'Anima ASCII
  META: {
    tut_boss: { name: 'Custode della Soglia', color: '#c6a9ff', glow: '#9c6bff', altar: 'Monumento del Vincolo' },
    rabbia: { name: 'Rabbia, Signore delle Braci', color: '#ff8a65', glow: '#ff3d00', altar: 'Falò del Cratere' },
    paura: { name: 'Paura, l’Occhio Insonne', color: '#b39ddb', glow: '#7e57c2', altar: 'Falò dell’Abisso' },
    invidia: { name: 'Invidia, la Maschera', color: '#a5d6a7', glow: '#43a047', altar: 'Falò dello Specchio' },
    avidita: { name: 'Avidità, la Volta', color: '#ffe082', glow: '#f9a825', altar: 'Falò della Volta' },
    regina_rose: { name: 'Regina delle Rose', color: '#ff8fa3', glow: '#e0143c', altar: 'Altare del Vincolo' },
    druida_corazzato: { name: 'Druida Corazzata', color: '#c5e1a5', glow: '#82964c', altar: 'Altare della Selva' },
    final: { name: 'Giudizio dell’Eclissi', color: '#d8c6ff', glow: '#c84b6b', altar: 'Falò della Navata' }
  },

  metaOf(bossId, game) {
    if (bossId === 'final' && game && game.soul && typeof LORE !== 'undefined') {
      const fk = 'final_' + game.soul.ending;
      if (LORE[fk]) return { name: LORE[fk].name, color: game.soul.glow || '#d8c6ff', glow: '#c84b6b', altar: 'Falò della Navata' };
    }
    return this.META[bossId] || {
      name: (typeof LORE !== 'undefined' && LORE[bossId] && LORE[bossId].name) || bossId,
      color: '#d8c6ff', glow: '#9c6bff', altar: 'Altare'
    };
  },

  // Inizializzazione e migrazione retrocompatibile dei campi sul Game
  ensureState(game) {
    if (!game) return;
    const ng = Math.max(0, Math.floor(Number(game.ngPlus) || 0));
    game.ngPlus = ng;
    if (!game.bossChallengeLevels || typeof game.bossChallengeLevels !== 'object' || Array.isArray(game.bossChallengeLevels)) {
      game.bossChallengeLevels = {};
    }
    if (!(game.activatedBossAltars instanceof Set)) {
      game.activatedBossAltars = new Set(Array.isArray(game.activatedBossAltars) ? game.activatedBossAltars : []);
    }
    // Migrazione salvataggi precedenti (Custode della Soglia)
    const legacyWins = Math.max(0, Math.floor(Number(game.tutBossTrialWins) || 0));
    if (legacyWins > (Number(game.bossChallengeLevels.tut_boss) || 0)) {
      game.bossChallengeLevels.tut_boss = legacyWins;
    }
    if (game.tutBossTrialUnlocked || (game.crystalAwake && game.defeated && game.defeated.has('tut_boss'))) {
      game.activatedBossAltars.add('tut_boss');
      game.tutBossTrialUnlocked = true;
    }
  },

  // Vittorie personali accumulate per uno specifico boss (senza NG+)
  winsOf(game, bossId) {
    this.ensureState(game);
    return Math.max(0, Math.floor(Number(game.bossChallengeLevels[bossId]) || 0));
  },

  // Prossimo grado personale della sfida (illimitato: 1, 2, 3, ..., 100, ...)
  nextTierOf(game, bossId) {
    return this.winsOf(game, bossId) + 1;
  },

  // Registra una vittoria in Boss Challenge (NON tocca game.ngPlus né state narrativo!)
  recordWin(game, bossId, clearedTier) {
    this.ensureState(game);
    const tier = Math.max(1, Math.floor(Number(clearedTier) || this.nextTierOf(game, bossId)));
    const prev = this.winsOf(game, bossId);
    const next = Math.max(prev + 1, tier);
    game.bossChallengeLevels[bossId] = next;
    if (bossId === 'tut_boss') {
      game.tutBossTrialWins = next;
    }
    return next;
  },

  // Controlla se l'altare del boss è stato effettivamente attivato dopo la sconfitta
  isAltarActivated(game, bossId) {
    this.ensureState(game);
    if (!bossId) return false;
    if (bossId === 'tut_boss') return !!(game.crystalAwake || game.activatedBossAltars.has('tut_boss'));
    return game.activatedBossAltars.has(bossId);
  },

  activateAltar(game, bossId) {
    this.ensureState(game);
    if (!bossId || !game.defeated || !game.defeated.has(bossId)) return false;
    const isNew = !game.activatedBossAltars.has(bossId);
    game.activatedBossAltars.add(bossId);
    if (bossId === 'tut_boss') game.tutBossTrialUnlocked = true;
    return isNew;
  },

  // Disponibilità dell'Anima ASCII nell'arena di un boss sconfitto
  isUnlockedInZone(game, zone) {
    if (!game || !zone || !zone.bossKey) return false;
    const bossId = zone.bossKey === 'final' ? 'final' : zone.bossKey;
    return game.defeated.has(bossId) && this.isAltarActivated(game, bossId);
  },

  // Posizione centrale dell'Anima ASCII nell'arena (riutilizza Z.trialSoul, Z.bossSpawn o centro arenaBounds)
  soulPosForZone(zone) {
    if (!zone) return null;
    if (zone.trialSoul) return { x: zone.trialSoul.x, y: zone.trialSoul.y };
    if (zone.bossSpawn) return { x: zone.bossSpawn.x, y: zone.bossSpawn.y };
    if (zone.arenaBounds) {
      const B = zone.arenaBounds;
      return { x: Math.round((B.x0 + B.x1) / 2), y: Math.round((B.y0 + B.y1) / 2) };
    }
    return { x: Math.round(zone.w / 2), y: Math.round(zone.h / 2) };
  },

  // Punto sicuro di ingresso del giocatore all'inizio della sfida
  startPosForZone(zone, fallback) {
    if (zone && zone.trialStart) return { x: zone.trialStart.x, y: zone.trialStart.y };
    if (zone && zone.bossTrigger) return { x: zone.bossTrigger.x, y: zone.bossTrigger.y };
    if (zone && zone.bossEntrance) {
      const e = zone.bossEntrance;
      return { x: Math.round((e.x0 + e.x1) / 2), y: e.y + 18 };
    }
    if (zone && zone.arenaBounds) {
      const B = zone.arenaBounds;
      return { x: Math.round((B.x0 + B.x1) / 2), y: Math.round(B.y1 - 60) };
    }
    return fallback || { x: 640, y: 500 };
  },

  // Calcolo scala NG+ globale (completamente separata dal livello personale del boss)
  globalScaling(game) {
    const ng = Math.max(0, Math.floor(Number(game && game.ngPlus) || 0));
    return {
      ngPlus: ng,
      hpMult: 1 + ng * 0.35,
      dmgMult: 1 + ng * 0.18,
      essenceMult: 1 + ng * 0.25
    };
  },

  // Calcolo combinato e indipendente tra NG+ globale e livello personale del boss (nessun cap al livello personale!)
  computeScaling(game, bossId, isChallenge = false, explicitTier = null) {
    const g = this.globalScaling(game);
    const personalWins = this.winsOf(game, bossId);
    const personalTier = isChallenge
      ? Math.max(1, Math.floor(explicitTier != null ? explicitTier : personalWins + 1))
      : 0;
    const personalHpMult = isChallenge ? (1 + 0.20 * personalTier) : 1;
    const personalDmgMult = isChallenge ? (1 + 0.10 * personalTier) : 1;
    const personalTempoMult = isChallenge ? Math.min(1.28, 1 + 0.025 * personalTier) : 1;
    return {
      ngPlus: g.ngPlus,
      personalWins,
      personalTier,
      globalHpMult: g.hpMult,
      globalDmgMult: g.dmgMult,
      personalHpMult,
      personalDmgMult,
      personalTempoMult,
      effectiveHpMult: g.hpMult * personalHpMult,
      effectiveDmgMult: g.dmgMult * personalDmgMult,
      essenceMult: g.essenceMult
    };
  },

  applyToBoss(boss, game, bossId, isChallenge = false, explicitTier = null) {
    const sc = this.computeScaling(game, bossId, isChallenge, explicitTier);
    boss.maxHp = Math.max(1, Math.round(boss.maxHp * sc.effectiveHpMult));
    boss.hp = boss.maxHp;
    boss.power = Math.max(1, Math.round(boss.power * sc.effectiveDmgMult * 10) / 10);
    boss.tempoMult = sc.personalTempoMult;
    boss.challengeLevel = isChallenge ? sc.personalTier : 0;
    boss.ngPlusContext = sc.ngPlus;
    boss.scalingInfo = sc;
    return sc;
  },

  // Avanza di 1 il ciclo NG+ globale SENZA alterare i livelli personali delle Boss Challenge
  advanceNgPlus(game) {
    this.ensureState(game);
    game.ngPlus += 1;
    return game.ngPlus;
  },

  // Ricompensa ripetibile (solo essenze, nessuna reliquia unica duplicata!)
  repeatableReward(game, bossId, clearedTier) {
    const sc = this.globalScaling(game);
    if (bossId === 'tut_boss') {
      const legacyCap = Math.max(0, Math.floor(Number(game.tutBossTrialRewardTier) || 0));
      if (clearedTier <= 5 && clearedTier > legacyCap) {
        game.tutBossTrialRewardTier = clearedTier;
        return Math.round((80 + clearedTier * 20) * sc.essenceMult);
      }
      return Math.round((35 + Math.min(clearedTier, 20) * 5) * sc.essenceMult);
    }
    return Math.round((70 + Math.min(clearedTier, 25) * 14) * sc.essenceMult);
  },

  // Formato serializzabile per Save.js
  serialize(game) {
    this.ensureState(game);
    return {
      ngPlus: game.ngPlus,
      bossChallengeLevels: { ...game.bossChallengeLevels },
      activatedBossAltars: Array.from(game.activatedBossAltars)
    };
  },

  // Ripristino da salvataggio
  hydrate(game, data) {
    game.ngPlus = Math.max(0, Math.floor(Number(data && data.ngPlus) || 0));
    const map = {};
    if (data && data.bossChallengeLevels && typeof data.bossChallengeLevels === 'object') {
      for (const [k, v] of Object.entries(data.bossChallengeLevels)) {
        const n = Math.max(0, Math.floor(Number(v) || 0));
        if (n > 0) map[k] = n;
      }
    }
    game.bossChallengeLevels = map;
    game.activatedBossAltars = new Set(Array.isArray(data && data.activatedBossAltars) ? data.activatedBossAltars : []);
    // Migrazione diretta dai campi legacy nel salvataggio
    if (data && data.tutBossTrialWins != null) {
      const legacyWins = Math.max(0, Math.floor(Number(data.tutBossTrialWins) || 0));
      game.tutBossTrialWins = Math.max(Math.max(0, Math.floor(Number(game.tutBossTrialWins) || 0)), legacyWins);
    }
    if (data && data.tutBossTrialUnlocked) {
      game.tutBossTrialUnlocked = true;
    }
    this.ensureState(game);
  }
};
window.BossChallenge = BossChallenge;
