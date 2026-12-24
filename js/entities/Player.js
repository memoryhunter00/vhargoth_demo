class Player extends Entity {
  static healButton = null;

  constructor(cfg, soul) {
    super(900, 580, 12);
    Object.assign(this, {
      cfg, soul, name: cfg.name,
      frames: [0, 1, 2, 3].map(f => Assets.playerSprite(cfg, f)),
      img: Assets.playerSprite(cfg, 0),
      essence: 0, items: [], equipped: [],
      up: { vigore: 0, mente: 0, tempra: 0, vitalita: 0, forza: 0, destrezza: 0, intelligenza: 0, fede: 0, fortuna: 0 },
      weaponKey: 'lamento', weaponLevels: { lamento: 0, lama_pellegrino: 0 },
      face: 0, iframes: 0, dash: 0, dashCd: 0, slashT: 0, slashCd: 0,
      lockedTarget: null,
      novaT: 0, novaCd: 0, combo: 0, comboT: 0, slashDir: 1,
      flasks: 0, maxFlasks: 3, estusOwned: false, flaskCd: 0,
      energy: 0, dvx: 0, dvy: 0, boltCd: 0, lastDir: -Math.PI / 2,
      vx: 0, vy: 0, moveBlend: 0, lastView: 'front', breathT: 0,
      walkT: 0, moving: false, combatT: 0,
      lockSwitchLatched: false,
      staminaConfig: { lightAttackCost: 14, heavyAttackCost: 24, boltCost: 8, novaCost: 16, dodgeCost: 18, regen: 28, regenDelay: 0.65 },
      stamina: 100, staminaDelay: 0
    });
    Items.grantStart(this);
    this.hp = this.maxHp;
    this.energy = this.maxEnergy;
    this.syncEstusControl();
  }
  hasEq(k) { return Array.isArray(this.equipped) && this.equipped.includes(k); }
  syncEstusControl() {
    if (!Player.healButton) Player.healButton = document.getElementById('bHeal');
    if (Player.healButton) Player.healButton.hidden = !this.estusOwned;
  }
  statValue(id) { return statValue(this.up, id); }
  statPower(id) { return statPower(this.statValue(id)); }
  get level() { return characterLevel(this.up); }
  get c() { return this.soul.c; }
  get maxHp() { return Math.round((100 + this.statPower('vigore') * 8 + (this.hasEq('anello') ? 25 : 0)) * (1 + 0.3 * (1 - this.c))); }
  get maxEnergy() { return Math.round(100 + this.statPower('mente') * 5); }
  get dmgMult() { return 0.82 * (1 + 0.5 * this.c) * (this.hasEq('rabbia_dark') ? 1.15 : 1); }
  get speed() { return (154 + this.statPower('destrezza') * 0.6 + (this.hasEq('campanella') ? 16 : 0)) * this.loadFactor; }
  get regen() { return 2 * (1 - this.c) + (this.hasEq('lanterna') ? 0.8 : 0); }
  get maxStamina() { return Math.round(100 + this.statPower('tempra') * 2.2); }
  get maxLoad() { return 28 + this.statPower('vitalita') * 2; }
  get equippedLoad() {
    return (this.equipped || []).reduce((sum, key) => sum + ((ITEMS[key] && ITEMS[key].weight) || 0), 0);
  }
  get loadRatio() { return this.equippedLoad / Math.max(1, this.maxLoad); }
  get loadFactor() {
    const ratio = this.loadRatio;
    return ratio <= 0.65 ? 1 : ratio <= 0.95 ? 0.88 : ratio <= 1.2 ? 0.72 : 0.52;
  }
  get armorDefense() {
    return Math.min(0.65, (this.equipped || []).reduce((sum, key) => sum + ((ITEMS[key] && ITEMS[key].defense) || 0), 0));
  }
  get magicDefense() {
    return Math.min(0.65, (this.equipped || []).reduce((sum, key) => sum + ((ITEMS[key] && ITEMS[key].magicDefense) || 0), 0));
  }
  get weapon() { return WEAPONS[this.weaponKey] || WEAPONS.lamento; }
  get weaponLevel() { return Math.max(0, Number(this.weaponLevels[this.weapon.key]) || 0); }
  weaponDamage() {
    const w = this.weapon;
    const scaling = Object.entries(w.scaling).reduce((sum, [id, rating]) => sum + this.statPower(id) * rating, 0);
    return (w.baseDamage * (1 + this.weaponLevel * 0.12) + scaling) * this.dmgMult;
  }
  spellDamage(stat, base, coefficient) { return (base + this.statPower(stat) * coefficient) * this.dmgMult; }
  addEssence(amount, applyLuck = true) {
    const earned = Math.max(0, Math.round(amount * (applyLuck ? 1 + Math.min(0.35, this.statPower('fortuna') * 0.006) : 1)));
    this.essence += earned;
    return earned;
  }
  heal() {
    this.hp = this.maxHp; this.energy = this.maxEnergy; this.stamina = this.maxStamina;
    this.staminaDelay = 0; this.iframes = 0;
    this.flasks = this.estusOwned ? this.maxFlasks : 0;
    this.syncEstusControl();
  }
  targets(scene) {
    const out = [];
    if (scene.boss && !scene.boss.dead) out.push(scene.boss);
    if (scene.enemies) for (const e of scene.enemies) if (!e.dead) out.push(e);
    return out;
  }
  nearestTarget(scene) {
    let best = null, bestD = 1e9;
    for (const e of this.targets(scene)) { const d = U.dist(this, e); if (d < bestD) { bestD = d; best = e; } }
    return best;
  }
  canLockTarget(target, scene) {
    if (!target || target.dead || !this.targets(scene).includes(target)) return false;
    const dist = U.dist(this, target);
    if (dist < 18 || dist > 520) return false;
    if (scene.blockedAt && dist > 42) {
      const dx = target.x - this.x, dy = target.y - this.y;
      const steps = Math.min(18, Math.ceil(dist / 32));
      for (let k = 1; k < steps; k++) {
        if (scene.blockedAt(this.x + dx * k / steps, this.y + dy * k / steps, 0)) return false;
      }
    }
    return true;
  }
  targetInView(target, scene) {
    const cam = scene.cam || { x: 0, y: 0 };
    return target.x >= cam.x - 24 && target.x <= cam.x + U.W + 24 &&
      target.y >= cam.y - 24 && target.y <= cam.y + U.H + 24;
  }
  findLockTarget(scene) {
    let bestFront = null, frontDist = Infinity, bestAny = null, anyDist = Infinity;
    for (const target of this.targets(scene)) {
      const dist = U.dist(this, target);
      if (!this.canLockTarget(target, scene) || !this.targetInView(target, scene)) continue;
      if (dist < anyDist) { bestAny = target; anyDist = dist; }
      const facing = (Math.cos(this.face) * (target.x - this.x) + Math.sin(this.face) * (target.y - this.y)) / dist;
      if (facing >= -0.15 && dist < frontDist) { bestFront = target; frontDist = dist; }
    }
    return bestFront || bestAny;
  }
  nextLockTarget(scene, direction) {
    const current = this.lockedTarget;
    if (!current) return null;
    const currentAngle = Math.atan2(current.y - this.y, current.x - this.x);
    let best = null, bestSweep = Infinity, bestDist = Infinity;
    for (const target of this.targets(scene)) {
      if (target === current || !this.canLockTarget(target, scene) || !this.targetInView(target, scene)) continue;
      const angle = Math.atan2(target.y - this.y, target.x - this.x);
      let sweep = (angle - currentAngle) * direction;
      while (sweep < 0) sweep += Math.PI * 2;
      if (sweep < 0.08) sweep += Math.PI * 2;
      const dist = U.dist(this, target);
      if (sweep < bestSweep || (sweep === bestSweep && dist < bestDist)) {
        best = target; bestSweep = sweep; bestDist = dist;
      }
    }
    return best;
  }
  takeDamage(d, scene, type = 'physical') {
    if (this.iframes > 0 || this.dash > 0) return;
    const defense = type === 'physical' ? this.armorDefense : this.magicDefense;
    const dealt = Math.max(1, Math.round(d * (1 - defense)));
    this.hp = Math.max(0, this.hp - dealt); this.iframes = 0.8; scene.shake = 10;
    if (window.AudioFX) AudioFX.play('hit');
    if (scene.fx) { scene.fx.burst(this.x, this.y, 10, ['!', 'x', '*', '#'], '#ff5252', 140, 15, 0.45); scene.fx.popup(this.x, this.y - 16, `-${dealt}`, '#ff5252', 15); }
  }
  drinkFlask(scene) {
    if (!this.estusOwned || this.flasks <= 0 || this.flaskCd > 0 || this.hp >= this.maxHp) return;
    this.flasks--; this.flaskCd = 0.7;
    if (window.AudioFX) AudioFX.play('heal');
    const gain = Math.round(this.maxHp * 0.45);
    this.hp = Math.min(this.maxHp, this.hp + gain);
    if (scene.fx) {
      scene.fx.burst(this.x, this.y, 14, ['+', '*', '°'], '#ffd54f', 110, 15, 0.55);
      scene.fx.popup(this.x, this.y - 22, `+${gain} HP`, '#ffd54f', 15);
    }
  }
  update(dt, scene) {
    const i = scene.game.input, B = scene.bounds;
    for (const k of ['iframes', 'dash', 'dashCd', 'slashT', 'slashCd', 'boltCd', 'novaT', 'novaCd', 'comboT', 'flaskCd']) this[k] = Math.max(0, this[k] - dt);
    this.staminaDelay = Math.max(0, this.staminaDelay - dt);
    if (this.staminaDelay <= 0) this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaConfig.regen * dt);
    if (this.comboT <= 0) this.combo = 0;
    { const nt = this.nearestTarget(scene); this.combatT = nt && U.dist(this, nt) < 380 ? 1 : Math.max(0, this.combatT - dt); }
    if (i.hit('KeyR')) {
      this.lockedTarget = this.lockedTarget ? null : this.findLockTarget(scene);
      this.lockSwitchLatched = false;
    }
    if (this.lockedTarget && !this.canLockTarget(this.lockedTarget, scene)) {
      this.lockedTarget = null;
      this.lockSwitchLatched = false;
    }
    if (this.lockedTarget) {
      const lookX = i.gpAim.x;
      if (Math.abs(lookX) < 0.35) this.lockSwitchLatched = false;
      else if (!this.lockSwitchLatched && Math.abs(lookX) > 0.72) {
        this.lockSwitchLatched = true;
        this.lockedTarget = this.nextLockTarget(scene, Math.sign(lookX)) || this.lockedTarget;
      }
    }

    let ax = 0, ay = 0, targetFace = this.face;
    const cam = scene.cam || { x: 0, y: 0 };
    const mouseWorld = i.aim || { x: i.mouse.x + cam.x, y: i.mouse.y + cam.y };
    const near = this.nearestTarget(scene);

    if (i.touchMode) {
      if (i.stick.x || i.stick.y) { ax = i.stick.x; ay = i.stick.y; }
      const rawLen = Math.hypot(ax, ay);
      this.moving = rawLen > 0.05;
      if (this.moving) { ax /= rawLen; ay /= rawLen; this.lastDir = Math.atan2(ay, ax); }
      targetFace = near ? U.ang(this, near) : this.lastDir;
    } else {
      const kx = (i.down('KeyD') || i.down('ArrowRight') ? 1 : 0) - (i.down('KeyA') || i.down('ArrowLeft') ? 1 : 0);
      const ky = (i.down('KeyS') || i.down('ArrowDown') ? 1 : 0) - (i.down('KeyW') || i.down('ArrowUp') ? 1 : 0);
      ax = kx || i.gpMove.x;
      ay = ky || i.gpMove.y;
      const rawLen = Math.hypot(ax, ay);
      if (rawLen > 0.05) {
        const len = Math.min(1, rawLen);
        ax = ax / rawLen * len;
        ay = ay / rawLen * len;
        this.moving = true;
        this.lastDir = Math.atan2(ay, ax);
      } else {
        this.moving = false;
      }
      if (i.gpActive && Math.hypot(i.gpAim.x, i.gpAim.y) > 0.25) {
        targetFace = Math.atan2(i.gpAim.y, i.gpAim.x);
      } else if (i.mouseAim || i.aim) {
        const dm = Math.hypot(mouseWorld.x - this.x, mouseWorld.y - this.y);
        if (dm > 6) targetFace = U.ang(this, mouseWorld);
      } else {
        targetFace = this.lastDir;
      }
    }
    if (this.lockedTarget) {
      const dx = this.lockedTarget.x - this.x, dy = this.lockedTarget.y - this.y, dist = Math.hypot(dx, dy) || 1;
      const targetAngle = Math.atan2(dy, dx);
      let turn = targetAngle - this.face;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      this.face += U.clamp(turn, -10 * dt, 10 * dt);
      if (this.moving) {
        const forward = -ay, strafe = ax, fx = dx / dist, fy = dy / dist;
        ax = fx * forward - fy * strafe;
        ay = fy * forward + fx * strafe;
        this.lastDir = Math.atan2(ay, ax);
      }
    } else {
      const turnDiff = U.angDiff(targetFace, this.face);
      const turnRate = this.slashT > 0 ? 28 : 19;
      this.face += U.clamp(turnDiff, -turnRate * dt, turnRate * dt);
    }

    const dodgeCost = this.staminaConfig.dodgeCost * (1 + Math.max(0, this.loadRatio - 0.65) * 0.7);
    if (i.hit('ShiftLeft') && this.dashCd <= 0 && this.spendStamina(dodgeCost)) {
      const da = this.moving ? Math.atan2(ay, ax) : this.face;
      this.dash = .18 * this.loadFactor; this.dashCd = .75; this.iframes = Math.max(this.iframes, Math.min(.25, this.dash));
      this.dvx = Math.cos(da); this.dvy = Math.sin(da);
      this.vx = this.dvx * this.speed * 2.85; this.vy = this.dvy * this.speed * 2.85;
      if (scene.fx) scene.fx.burst(this.x, this.y, 8, ['~', '.', '*'], this.soul.glow, 95, 13, 0.28);
    }
    const wRatio = U.clamp(this.loadRatio / 1.1, 0, 1);
    const accel = 13.8 - wRatio * 4.4;
    const decel = 15.8 - wRatio * 4.2;
    if (this.dash > 0) {
      const dashScale = this.dash < 0.045 ? (1.5 + (this.dash / 0.045) * 1.35) : 2.85;
      this.vx = this.dvx * this.speed * dashScale;
      this.vy = this.dvy * this.speed * dashScale;
    } else {
      const atkSlow = this.slashT > 0 ? 0.58 : 1;
      const tvx = ax * this.speed * atkSlow, tvy = ay * this.speed * atkSlow;
      const rate = this.moving ? accel : decel;
      const k = 1 - Math.exp(-rate * dt);
      this.vx += (tvx - this.vx) * k;
      this.vy += (tvy - this.vy) * k;
      if (!this.moving && Math.hypot(this.vx, this.vy) < 4) { this.vx = 0; this.vy = 0; }
    }
    let nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
    const prevNx = nx, prevNy = ny;
    const actualSp = Math.hypot(this.vx, this.vy);
    this.breathT += dt;
    const spNorm = U.clamp(actualSp / Math.max(1, this.speed), 0, 2.5);
    this.moveBlend += ((spNorm > 0.08 ? Math.min(1, spNorm) : 0) - this.moveBlend) * (1 - Math.exp(-12 * dt));
    if (actualSp > 12 || this.dash > 0) {
      this.walkT += dt * (this.dash > 0 ? 15 : 8.8 * Math.max(0.35, spNorm));
      if (actualSp > 45 && scene.fx && Math.random() < 8 * dt) {
        const stepCh = scene.biomeKey === 'rabbia' ? '^' : scene.biomeKey === 'paura' ? '~' : '.';
        scene.fx.spawn(this.x + (Math.random() - .5) * 10, this.y + 14, -this.vx * 0.14, -18, stepCh, '#b39ddb', 11, 0.35);
      }
    } else if (this.moveBlend < 0.05) {
      this.moveBlend = 0;
    }
    // Collisione con muri e crepacci/acque della mappa
    if (scene.walls) {
      for (const w of scene.walls) {
        const cx = U.clamp(nx, w.x, w.x + w.w), cy = U.clamp(ny, w.y, w.y + w.h);
        const ddx = nx - cx, ddy = ny - cy, dd = Math.hypot(ddx, ddy);
        if (dd < this.r) {
          if (dd > 0.001) { nx = cx + ddx / dd * this.r; ny = cy + ddy / dd * this.r; }
          else {
            const dl = nx - w.x, dr = w.x + w.w - nx, dt2 = ny - w.y, db = w.y + w.h - ny;
            const m = Math.min(dl, dr, dt2, db);
            if (m === dl) nx = w.x - this.r; else if (m === dr) nx = w.x + w.w + this.r;
            else if (m === dt2) ny = w.y - this.r; else ny = w.y + w.h + this.r;
          }
        }
      }
    }
    if (scene.obstacles) {
      for (const ob of scene.obstacles) {
        const dist = Math.hypot(nx - ob.x, ny - ob.y), minD = this.r + ob.r;
        if (dist < minD && dist > 0.01) { nx = ob.x + (nx - ob.x) / dist * minD; ny = ob.y + (ny - ob.y) / dist * minD; }
      }
    }
    if (scene.collide) { const q = scene.collide(nx, ny, Math.min(this.r, 11)); nx = q[0]; ny = q[1]; }
    const cx = U.clamp(nx, B.x0, B.x1), cy = U.clamp(ny, B.y0, B.y1);
    if (Math.abs(cx - prevNx) > 0.25 && Math.sign(this.vx) === Math.sign(prevNx - cx)) this.vx *= 0.25;
    if (Math.abs(cy - prevNy) > 0.25 && Math.sign(this.vy) === Math.sign(prevNy - cy)) this.vy *= 0.25;
    this.x = cx; this.y = cy;
    if (this.dash > 0 && scene.fx && Math.random() < 0.75) scene.fx.spawn(this.x, this.y, 0, 0, [':', '~', '*', '.'][Math.floor(Math.random() * 4)], this.soul.glow, 15, 0.25);
    if ((i.mouse.down || i.down('Space')) && this.slashCd <= 0) this.slash(scene);
    if ((i.mouse.right || i.down('KeyK')) && this.energy >= 20 && this.boltCd <= 0) this.bolt(scene);
    if (i.hit('KeyQ') && this.energy >= 40 && this.novaCd <= 0) this.nova(scene);
    if (i.hit('KeyF')) this.drinkFlask(scene);
    this.energy = Math.min(this.maxEnergy, this.energy + (15 + this.statPower('mente') * 0.2) * dt);
  }
  spendStamina(cost) {
    cost = Math.max(0, Number(cost) || 0);
    if (cost > this.stamina) return false;
    this.stamina = Math.max(0, this.stamina - cost);
    this.staminaDelay = this.staminaConfig.regenDelay;
    return true;
  }
  slash(scene) {
    const heavy = this.combo === 2, lunge = this.dash > 0;
    const weapon = this.weapon;
    const cost = this.staminaConfig[heavy ? 'heavyAttackCost' : 'lightAttackCost'] * weapon.staminaCost + (lunge ? 4 : 0);
    if (!this.spendStamina(cost)) return;
    this.slashDir = (this.combo % 2 === 0) ? 1 : -1;
    this.combo = (this.combo + 1) % 3; this.comboT = 0.9;
    this.slashT = heavy ? .24 : .16; this.slashCd = (heavy ? .52 : .4) / weapon.attackSpeed;
    if (window.AudioFX) AudioFX.play('slash');
    const reach = weapon.reach * (heavy ? 1.1 : 0.86) + (lunge ? 24 : 0);
    const dmg = this.weaponDamage() * (heavy ? 1.45 : lunge ? 1.25 : 1);
    const col = heavy ? '#ffd54f' : lunge ? '#80d8ff' : this.soul.glow;
    if (scene.fx) scene.fx.slashArc(this.x, this.y, this.face, reach, col, heavy || lunge);
    if (lunge && scene.fx) scene.fx.popup(this.x, this.y - 24, 'AFFONDO!', '#80d8ff', 13);
    if (heavy) { // il terzo colpo della combo scaglia un fendente d'anima a corto raggio
      const wv = new Projectile(this.x + Math.cos(this.face) * 18, this.y + Math.sin(this.face) * 18, this.face, 430, this.weaponDamage() * 0.48, 'player', '#ffd54f', 8, 0, 'physical');
      wv.life = 0.42; scene.add(wv);
    }
    for (const e of this.targets(scene)) {
      if (U.dist(this, e) < reach + e.r && Math.abs(U.angDiff(U.ang(this, e), this.face)) < (heavy ? 1.55 : 1.25)) {
        const dealt = e.takeDamage(dmg, scene, weapon.damageType); this.energy = Math.min(this.maxEnergy, this.energy + (heavy ? 12 : 8));
        if (scene.fx) {
          scene.fx.burst(e.x, e.y, heavy ? 14 : 9, ['/', '\\', '*', '+'], '#ffd54f', 150, 16, 0.35);
          scene.fx.popup(e.x, e.y - e.r, `${heavy ? 'CRIT ' : ''}-${Math.round(dealt || dmg)}`, '#ffd54f', heavy ? 18 : 16);
        }
      }
    }
    for (const p of scene.projectiles)
      if (p.owner === 'boss' && U.dist(this, p) < reach && Math.abs(U.angDiff(U.ang(this, p), this.face)) < 1.35) {
        p.dead = true; this.energy = Math.min(this.maxEnergy, this.energy + 6);
        scene.add(new Projectile(p.x, p.y, this.face, 600, this.spellDamage('intelligenza', 6, 1.1), 'player', '#80d8ff', 5, 0, 'magic'));
        if (scene.fx) { scene.fx.burst(p.x, p.y, 7, ['*', '+', '°'], '#80d8ff', 120, 14, 0.3); scene.fx.popup(p.x, p.y - 8, 'PARRY!', '#80d8ff', 13); }
      }
  }
  bolt(scene) {
    if (!this.spendStamina(this.staminaConfig.boltCost)) return;
    this.energy -= 20; this.boltCd = .3;
    if (window.AudioFX) AudioFX.play('bolt');
    if (scene.fx) scene.fx.burst(this.x + Math.cos(this.face) * 16, this.y + Math.sin(this.face) * 16, 5, ['*', '+', '.'], this.soul.glow, 80, 14, 0.25);
    scene.add(new Projectile(this.x, this.y, this.face, 520, this.spellDamage('intelligenza', 8, 1.6), 'player', this.soul.glow, 6, 0, 'magic'));
  }
  nova(scene) {
    if (!this.spendStamina(this.staminaConfig.novaCost)) return;
    this.energy -= 40; this.novaCd = 1.8; this.novaT = 0.28; scene.shake = Math.max(scene.shake, 6);
    if (window.AudioFX) AudioFX.play('nova');
    const dmg = this.spellDamage('fede', 18, 2.2), rad = 135;
    if (scene.fx) {
      scene.fx.ring(this.x, this.y, rad, ['*', '@', '~', '+', '#'], this.soul.glow, 0.45, 22);
      scene.fx.popup(this.x, this.y - 24, 'ONDA RUNICA!', this.soul.glow, 14);
    }
    for (const e of this.targets(scene)) {
      if (U.dist(this, e) < rad + e.r) {
        const dealt = e.takeDamage(dmg, scene, 'holy');
        if (scene.fx) scene.fx.popup(e.x, e.y - e.r, `-${Math.round(dealt || dmg)}`, this.soul.glow, 16);
      }
    }
    for (const p of scene.projectiles) {
      if (p.owner === 'boss' && U.dist(this, p) < rad) {
        p.dead = true;
        if (scene.fx) scene.fx.burst(p.x, p.y, 4, ['*', '+'], this.soul.glow, 90, 12, 0.25);
      }
    }
  }
  swordAngle() {
    let a = this.face + 0.9;
    if (this.slashT > 0) {
      const dur = this.combo === 0 ? 0.24 : 0.16, p = 1 - this.slashT / dur;
      a = this.combo === 0 ? this.face - Math.PI + p * Math.PI * 2.3 : this.face + (-1.3 + p * 2.6) * this.slashDir;
    }
    return a;
  }
  // Il Vegliante (sprite dalla tavola di riferimento). Vale sia per il 2D che per il 3D.
  vegOn() { return this.cfg.skin === 'vegliante' && !!Assets.img('vegliante_front'); }
  realOn() { return this.cfg.skin === 'edran' && !!Assets.img('edran_front'); }
  realPose() {
    const s = Math.sin(this.face), c = Math.cos(this.face);
    const view = s > 0.38 ? 'front' : s < -0.38 ? 'back' : 'q34';
    return { key: 'edran_' + view, flip: c < 0 && view === 'q34', k: 150 * 0.47 / 600 };
  }
  // Direzione di vista in 8 settori dall'angolo di mira (face): front, fd (diagonale anteriore), side, bd (diagonale posteriore), back.
  // Gli sprite laterali/diagonali guardano a destra: per sinistra si specchia (flip).
  // Ritorna { key: chiave sprite completa, flip, stat: vecchio sprite statico (in 3D usa la versione _hd), k: px di schermo per px di immagine }.
  vegPose() {
    const s = Math.sin(this.face), c = Math.cos(this.face), prev = this.lastView || 'front', h = 0.07;
    let view;
    if (prev === 'front' && s > 0.92 - h) view = 'front';
    else if (prev === 'back' && s < -0.92 + h) view = 'back';
    else if (prev === 'fd' && s > 0.38 - h && s < 0.92 + h) view = 'fd';
    else if (prev === 'bd' && s < -0.38 + h && s > -0.92 - h) view = 'bd';
    else if (prev === 'side' && s <= 0.38 + h && s >= -0.38 - h) view = 'side';
    else view = s > 0.92 ? 'front' : s > 0.38 ? 'fd' : s < -0.92 ? 'back' : s < -0.38 ? 'bd' : 'side';
    this.lastView = view;
    let flip = c < 0;
    if (view === 'front' || view === 'back') flip = false;
    const old = (k, scale = 0.47, baseH = null) => {
      const key = 'vegliante_' + k, im = Assets.img(key);
      const refH = baseH || ({ death: 84, hit: 150, dodge: 101, attack: 122, run0: 94, run1: 94, run2: 94, run3: 94, run4: 94, idle: 136 }[k] || 150);
      const targetH = refH * scale;
      return { key, flip, stat: false, k: im && im.height ? targetH / im.height : scale };
    };
    const isMovingPose = this.moveBlend > 0.14 || this.moving;
    if (this.hp <= 0) return old('death', 0.62);
    if (this.iframes > 0.55 && this.dash <= 0) return old('hit', 0.47);
    if (this.dash > 0) return old('dodge', 0.56);
    if (this.slashT > 0 || this.novaT > 0 || this.boltCd > 0.18) return old('attack', 0.54);
    if (isMovingPose && view === 'side' && this.combatT > 0) return old('run' + (Math.floor(this.walkT) % 5), 0.68);   // corsa in combattimento
    // camminata / idle con i frame nuovi (stessa scala: eroe in piedi = 300 px -> VEG_K)
    const T = Player.VEG_K, n = { side: 6, front: 4, back: 4, fd: 4, bd: 5 }[view];
    let i = Math.floor(this.walkT) % n;
    if (isMovingPose && Math.cos(this.lastDir - this.face) < -0.4) i = (n - i) % n;   // indietro rispetto alla mira: ciclo al contrario
    const pick = { side: 'sr' + i, front: 'wf' + [0, 1, 0, 2][i], back: 'wb' + [0, 1, 0, 2][i], fd: 'fd' + i, bd: 'bd' + i }[view];
    const idle = { side: 'sr0', front: 'wf0', back: 'wb0', fd: 'fdidle', bd: 'bdidle' }[view];
    const key = 'vegliante_' + (isMovingPose ? pick : idle);
    return Assets.img(key) ? { key, flip, stat: false, k: T } : old('idle');   // se il frame non è ancora caricato, usa l'idle storico
  }
  draw(r) {
    const t = performance.now() / 1000, blink = this.iframes > 0 && Math.floor(this.iframes * 20) % 2;
    const isMovingPose = this.moveBlend > 0.14 || this.moving;
    const frame = isMovingPose ? Math.floor(this.walkT) % 4 : 0;
    const breathScale = this.moveBlend < 0.2 ? 1 + Math.sin(this.breathT * 2.6) * 0.014 : 1;
    const stepBob = Math.abs(Math.sin(this.walkT * 1.4)) * 2.2 * this.moveBlend + (1 - this.moveBlend) * Math.sin(this.breathT * 2.6) * 1.0;
    const lean = this.dash > 0 ? Math.cos(this.face) * 0.22 : (this.moveBlend * U.clamp(this.vx / Math.max(1, this.speed), -1, 1) * 0.06);
    const veg = this.vegOn(), real = this.realOn(), swImg = Assets.img('item_spada'), swordAng = this.swordAngle();
    if (this.lockedTarget) {
      const target = this.lockedTarget, radius = target.r + 13, pulse = 0.72 + Math.sin(t * 7) * 0.16;
      r.arc(target.x, target.y, radius, -Math.PI * 0.82, -Math.PI * 0.18, '#ffd54f', pulse);
      r.arc(target.x, target.y, radius, Math.PI * 0.18, Math.PI * 0.82, '#ffd54f', pulse);
      r.circle(target.x, target.y - target.r - 8, 2.5, '#fff0a8', pulse);
    }
    r.ellipse(this.x, this.y + 18, 16, 6, '#000', 0.45);
    const g = r.g;
    if (!(veg && swImg)) {   // spada procedurale (se manca lo sprite)
      g.save();
      g.translate(this.x, this.y - 6 - stepBob);
      g.rotate(swordAng);
      g.globalAlpha = blink ? 0.4 : 0.95;
      g.fillStyle = '#c8d6e5'; g.fillRect(10, -2, this.slashT > 0 ? 30 : 22, 4);
      g.fillStyle = '#ffd54f'; g.fillRect(8, -5, 4, 10);
      if (this.slashT > 0) { g.shadowColor = this.soul.glow; g.shadowBlur = 12; g.fillStyle = this.soul.glow; g.fillRect(14, -2, 28, 3); }
      g.restore();
    }
    if (veg) {
      const pose = this.vegPose(), img = Assets.img(pose.key);
      if (img) r.spriteFit(img, this.x, this.y + 18, img.height * pose.k * breathScale, { alpha: blink ? .4 : 1, flipX: pose.flip });
      if (swImg && this.slashT > 0) {   // Lamento di Aldric durante il fendente
        const len = this.combo === 0 ? 74 : 62, h = len * swImg.height / swImg.width;
        g.save(); g.translate(this.x, this.y - 6 - stepBob); g.rotate(swordAng); g.globalAlpha = blink ? 0.4 : 1;
        g.shadowColor = this.soul.glow; g.shadowBlur = 14; g.imageSmoothingEnabled = true; g.drawImage(swImg, 6, -h / 2, len, h); g.restore();
      }
    } else if (real) {
      const pose = this.realPose(), img = Assets.img(pose.key);
      if (img) r.spriteFit(img, this.x, this.y + 18, img.height * pose.k * breathScale, { alpha: blink ? .4 : 1, flipX: pose.flip });
      if (swImg && this.slashT > 0) {
        const len = this.combo === 0 ? 74 : 62, h = len * swImg.height / swImg.width;
        g.save(); g.translate(this.x, this.y - 6 - stepBob); g.rotate(swordAng); g.globalAlpha = blink ? 0.4 : 1;
        g.shadowColor = this.soul.glow; g.shadowBlur = 14; g.imageSmoothingEnabled = true; g.drawImage(swImg, 6, -h / 2, len, h); g.restore();
      }
    } else {
      r.sprite(this.frames[frame], this.x, this.y - 6 - stepBob, 72, { alpha: blink ? .4 : 1, flipX: Math.cos(this.face) < -0.1, rot: lean });
    }
    const ox = this.x + Math.cos(t * 3) * 30, oy = this.y - 10 + Math.sin(t * 3) * 14;
    r.circle(ox, oy, 7, this.soul.color, 1, 18);
    if (this.slashT > 0) r.arc(this.x, this.y, this.combo === 0 ? 96 : 78, this.face - 1.2, this.face + 1.2, this.combo === 0 ? '#ffd54f' : '#fff', this.slashT / .22);
    if (this.novaT > 0) r.arc(this.x, this.y, 135 * (1 - this.novaT / 0.28), 0, Math.PI * 2, this.soul.glow, this.novaT / 0.28);
  }
}
// Scala dei frame di camminata direzionali: 300 px di immagine -> 70.5 px di schermo (stessa statura degli sprite statici 150 px * 0.47)
Player.VEG_K = 150 * 0.47 / 300;
// Scala locale del personaggio (Z.playerScale): ridimensiona lo sprite attorno ai piedi; l'hitbox segue tramite this.r
{
  const baseDraw = Player.prototype.draw;
  Player.prototype.draw = function (r) {
    const z = this.zoom || 1;
    if (z === 1) return baseDraw.call(this, r);
    const G = r.g, fy = this.y + 18;
    G.save(); G.translate(this.x, fy); G.scale(z, z); G.translate(-this.x, -fy);
    baseDraw.call(this, r);
    G.restore();
  };
}
