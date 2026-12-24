class Game {
  constructor(canvas) {
    this.r = new Renderer2D(canvas); this.input = new Input(canvas); this.soul = new Soul(); this.paused = false;
    this.player = null; this.stage = 0; this.resetWorldState();
    this.scene = new TitleScene(this); this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
  }
  resetWorldState() {
    this.visited = new Set(['tut_1']);
    this.litBonfires = new Set();
    this.activatedCheckpoints = new Set();
    this.lastCheckpointId = null;
    this.defeated = new Set();
    this.shortcuts = new Set();
    this.relics = new Set();
    this.loreFound = new Set();
    this.crystalAwake = false;
    this.ngPlus = 0;
    this.bossChallengeLevels = {};
    this.activatedBossAltars = new Set();
    this.seenBossIntros = new Set();
    this.tutBossTrialUnlocked = false;
    this.tutBossTrialWins = 0;
    this.tutBossTrialRewardTier = 0;
    this.bonfire = { zone: 'tut_1', x: TUT_START.x, y: TUT_START.y };
    this.bloodstain = null;
    this.currentZone = 'tut_1';
    this.lastArea = null; // ultima area di cui è stato mostrato il titolo
  }
  start(cfg) {
    this.resumeFromMenu(); // «Esci al menu» lascia il gioco in pausa: una nuova partita deve ripartire sempre
    const cleanCfg = {
      ...(cfg || {}),
      name: (cfg && cfg.name && cfg.name.trim()) || 'Eroe',
      origin: window.resolveOrigin ? resolveOrigin(cfg && cfg.origin).id : ((cfg && cfg.origin) || 'sopravvissuto'),
      skin: (cfg && cfg.skin) || 'vegliante',
      body: (cfg && cfg.body) || '#2c313b',
      hair: (cfg && cfg.hair) || '#5a5f6b'
    };
    this.soul = new Soul(); this.player = new Player(cleanCfg, this.soul); this.stage = 0;
    this.resetWorldState();
    this.slotId = Save.newId(); // ogni nuova partita è un personaggio (slot) a sé
    Save.write(this);
    this.setScene(new CutsceneScene(this, LORE.intro, () => this.setScene(new WorldScene(this, 'tut_1', TUT_START.x, TUT_START.y, { awakening: true, showAreaTitle: true })), 'soul'));
  }
  continueGame(id) {
    const d = Save.load(id);
    if (!d) return false;
    this.resumeFromMenu(); // idem per «Continua»/«Carica Partita»
    this.slotId = d.id || id || Save.lastId(); Save.setLast(this.slotId);
    this.soul = new Soul(); this.soul.corruption = d.soul ?? 80;
    const loadedCfg = {
      ...(d.cfg || {}),
      name: (d.cfg && d.cfg.name) || 'Eroe',
      origin: window.resolveOrigin ? resolveOrigin(d.cfg && d.cfg.origin).id : ((d.cfg && d.cfg.origin) || window.DEFAULT_ORIGIN_ID || 'sopravvissuto'),
      skin: (d.cfg && d.cfg.skin) || 'vegliante',
      body: (d.cfg && d.cfg.body) || '#2c313b',
      hair: (d.cfg && d.cfg.hair) || '#5a5f6b'
    };
    this.player = new Player(loadedCfg, this.soul);
    this.player.essence = Math.max(0, Number(d.essence) || 0);
    const oldUp = d.up || {};
    const stat = value => Math.max(0, Math.min(89, Math.floor(Number(value) || 0)));
    Object.assign(this.player.up, {
      vigore: stat(oldUp.vigore ?? oldUp.vita),
      mente: stat(oldUp.mente ?? oldUp.anima),
      tempra: stat(oldUp.tempra),
      vitalita: stat(oldUp.vitalita),
      forza: stat(oldUp.forza),
      destrezza: stat(oldUp.destrezza ?? oldUp.velocita),
      intelligenza: stat(oldUp.intelligenza),
      fede: stat(oldUp.fede),
      fortuna: stat(oldUp.fortuna)
    });
    for (const key of Object.keys(WEAPONS)) {
      this.player.weaponLevels[key] = Math.max(0, Math.min(WEAPON_MAX_LEVEL, Math.floor(Number(d.weaponLevels && d.weaponLevels[key]) || 0)));
    }
    this.player.weaponKey = WEAPONS[d.weaponKey] ? d.weaponKey : 'lamento';
    this.player.items = Array.isArray(d.items) ? d.items.filter(it => it && typeof it.key === 'string') : [];
    this.player.equipped = Array.isArray(d.equipped) ? d.equipped.filter(key => typeof key === 'string') : [];
    Items.grantStart(this.player);
    const activeWeapon = this.player.items.find(it => it.weapon === this.player.weaponKey);
    const armor = this.player.items.filter(it => it.slot === 'armor' && this.player.equipped.includes(it.key)).pop();
    this.player.equipped = this.player.equipped.filter(key => !ITEMS[key] || (ITEMS[key].slot !== 'weapon' && ITEMS[key].slot !== 'armor'));
    if (activeWeapon) this.player.equipped.push(activeWeapon.key);
    if (armor) this.player.equipped.push(armor.key);
    this.player.estusOwned = d.estusOwned === true || (d.estusOwned == null && Number(d.flasks) > 0);
    this.player.heal();
    if (typeof d.flasks === 'number') this.player.flasks = this.player.estusOwned ? U.clamp(d.flasks, 0, this.player.maxFlasks) : 0;
    this.stage = d.stage || 0;
    this.visited = new Set(d.visited || ['santuario']);
    this.litBonfires = new Set(d.bonfires || ['santuario']);
    this.litBonfires.delete('arena_boss_regina_rose'); // l'ex Altare della Rosa è stato rimosso
    this.defeated = new Set(d.defeated || []);
    this.shortcuts = new Set(d.shortcuts || []);
    this.relics = new Set(d.relics || []);
    this.loreFound = new Set(d.loreFound || []);
    this.crystalAwake = !!d.crystalAwake;
    this.seenBossIntros = new Set(Array.isArray(d.seenBossIntros) ? d.seenBossIntros : []);
    this.tutBossTrialUnlocked = !!d.tutBossTrialUnlocked ||
      (this.crystalAwake && this.defeated.has('tut_boss'));
    this.tutBossTrialWins = Math.max(0, Math.floor(Number(d.tutBossTrialWins) || 0));
    this.tutBossTrialRewardTier = Math.max(0, Math.floor(Number(d.tutBossTrialRewardTier) || 0));
    if (window.BossChallenge) BossChallenge.hydrate(this, d);
    if (window.Checkpoints) Checkpoints.hydrate(this, d);
    const savedBf = d.bonfire || { zone: 'santuario', x: 805, y: 1159 };
    this.bonfire = (savedBf.zone === 'arena_boss_regina_rose' && !this.lastCheckpointId)
      ? { zone: 'santuario', x: 805, y: 1159 }
      : savedBf;
    this.bloodstain = d.bloodstain || null;
    const sp = window.Checkpoints ? Checkpoints.resolveRespawn(this) : this.bonfire;
    this.currentZone = sp.zone;
    this.lastArea = null; // riprendendo una partita il titolo dell'area compare di nuovo
    this.setScene(new WorldScene(this, sp.zone, sp.x, sp.y, { showAreaTitle: true }));
    return true;
  }
  setScene(s) {
    if (this.scene && typeof this.scene.onExit === 'function') this.scene.onExit();
    this.scene = s;
    if (this.input) this.input.endFrame();
  }
  handleGlobal() {
    const i = this.input, m = i.mouse;
    if (i.hit('Options') && window.Settings) { window.Settings.toggle(); i.consume('Options'); }
    if (i.hit('KeyO') && window.Settings && i.device !== 'keyboard') window.Settings.toggle();
    const hitBadge = m.clicked && m.x > 790 && m.y < 36;
    if (i.hit('KeyM') || hitBadge) {
      AsciiFX.enabled = !AsciiFX.enabled;
      if (!AsciiFX.enabled && this.scene && this.scene.fx) { this.scene.fx.list = []; this.scene.fx.rings = []; }
      if (hitBadge) m.clicked = false;
    }
  }
  loop(t) {
    const dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
    this.input.gameplayBlocked = this.paused;
    this.input.pollGamepad();
    this.handleGlobal();
    this.input.gameplayBlocked = this.paused;
    const uiHandled = this.controllerUIHandler ? this.controllerUIHandler(this.input) : false;
    // Un errore in un singolo frame non deve mai fermare il gioco: prima il ciclo si interrompeva per sempre (schermo congelato).
    try {
      if (!this.paused && !uiHandled) this.scene.update(dt);
      if (!window.Settings || window.Settings.renderDue(t)) this.scene.draw(this.r);
    } catch (e) { this.reportError(e); }
    this.input.endFrame();
    requestAnimationFrame(n => this.loop(n));
  }
  resumeFromMenu() { this.paused = false; if (this.input) this.input.gameplayBlocked = false; }
  reportError(e) {   // log in console, elenco in window.__vgErrors e avviso a schermo (una volta per errore distinto)
    const msg = (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e));
    (window.__vgErrors = window.__vgErrors || []).push({ t: Math.round(performance.now()), zona: this.scene && this.scene.zoneId, msg });
    if (window.__vgErrors.length > 30) window.__vgErrors.shift();
    if (msg === this._lastErr) return; this._lastErr = msg; console.error('[Vargoth] errore nel frame:', e);
    let el = document.getElementById('vgErr');
    if (!el) { el = document.createElement('div'); el.id = 'vgErr'; el.style.cssText = 'position:fixed;left:8px;bottom:8px;max-width:70vw;z-index:99999;background:rgba(80,0,10,.88);color:#ffd9d9;font:12px monospace;padding:6px 9px;border:1px solid #ff5a5a;pointer-events:none'; document.body.appendChild(el); }
    el.textContent = 'Errore (il gioco continua): ' + msg.slice(0, 220) + (this.scene && this.scene.zoneId ? ' — zona ' + this.scene.zoneId : ''); el.style.display = 'block';
    clearTimeout(this._errT); this._errT = setTimeout(() => { el.style.display = 'none'; this._lastErr = null; }, 9000);
  }
}
