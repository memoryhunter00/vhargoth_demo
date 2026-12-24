class Rabbia extends Boss {
  constructor() { super({ key: 'rabbia', name: 'Rabbia', emotion: 'La collera che consuma', color: '#d32f2f', hp: 580, power: 12, contactDmg: 14, accel: 6.2, variant: 'horns', armor: 0.14, resistances: { magic: 0.1 } }); this.preferredRange = 180; }
  get moves() { return this.rage ? ['charge', 'slam', 'nova', 'spiral', 'snipe', 'sweep'] : ['charge', 'slam', 'ring', 'aimed', 'snipe']; }
  moveWeights(dist, ctx) {
    const w = super.moveWeights(dist, ctx);
    if (w.charge) w.charge *= dist > 200 ? 1.55 : 0.7;
    if (w.slam) w.slam *= dist < 190 ? 1.5 : 0.85;
    if (w.nova && ctx.rage) w.nova *= 1.35;
    return w;
  }
}
class Paura extends Boss {
  constructor() { super({ key: 'paura', name: 'Paura', emotion: 'Il terrore di muoversi', color: '#7e57c2', hp: 640, power: 11.5, contactDmg: 10, accel: 7.0, variant: 'eye', armor: 0.06, resistances: { magic: 0.28, holy: 0.12 } }); this.preferredRange = 255; }
  get moves() { return this.rage ? ['teleport', 'pillars', 'orbitBurst', 'rain', 'cross'] : ['teleport', 'aimed', 'rain', 'pillars', 'sweep']; }
  moveWeights(dist, ctx) {
    const w = super.moveWeights(dist, ctx);
    if (w.teleport) w.teleport *= dist < 160 ? 2.1 : 0.9;
    if (w.pillars) w.pillars *= ctx.healing ? 1.8 : 1.25;
    return w;
  }
}
class Invidia extends Boss {
  constructor() { super({ key: 'invidia', name: 'Invidia', emotion: 'La fame di ciò che non hai', color: '#43a047', hp: 840, power: 13, contactDmg: 12, accel: 6.4, variant: 'mask', armor: 0.16, resistances: { magic: 0.08, holy: 0.12 } }); this.preferredRange = 225; }
  get moves() { return this.rage ? ['homing', 'orbitBurst', 'cross', 'teleport', 'fan', 'snipe'] : ['homing', 'ring', 'teleport', 'fan', 'sweep']; }
  moveWeights(dist, ctx) {
    const w = super.moveWeights(dist, ctx);
    if (w.homing) w.homing *= 1.45;
    if (w.orbitBurst && ctx.rage) w.orbitBurst *= 1.5;
    return w;
  }
}
class Avidita extends Boss {
  constructor() { super({ key: 'avidita', name: 'Avidità', emotion: 'Il vuoto che non si colma', color: '#f9a825', hp: 760, power: 13, contactDmg: 13, accel: 5.5, variant: 'horns', armor: 0.12, resistances: { magic: 0.08, holy: 0.05 } }); this.preferredRange = 230; }
  get moves() { return this.rage ? ['spiral', 'slam', 'orbitBurst', 'snipe', 'pillars', 'charge', 'nova'] : ['fan', 'ring', 'snipe', 'spiral', 'sweep']; }
  moveWeights(dist, ctx) {
    const w = super.moveWeights(dist, ctx);
    if (w.spiral) w.spiral *= 1.35;
    if (w.snipe) w.snipe *= dist > 230 ? 1.45 : 0.8;
    return w;
  }
}
class ReginaRose extends Boss {
  constructor() { super({ key: 'regina_rose', name: 'Regina delle Rose', emotion: 'La corona che non appassisce', color: '#c2185b', hp: 1120, power: 12.5, contactDmg: 11, accel: 6.0, r: 42, variant: 'halo', armor: 0.12, resistances: { magic: 0.1 } }); this.preferredRange = 230; }
  get moves() { return this.rage ? ['spiral', 'sweep', 'orbitBurst', 'teleport', 'nova', 'charge'] : ['ring', 'aimed', 'fan', 'sweep', 'teleport']; }
}
class DruidaCorazzata extends Boss {
  constructor() { super({ key: 'druida_corazzato', name: 'Druida Corazzata', emotion: 'La foresta che rifiuta di cadere', color: '#82964c', hp: 760, power: 12, contactDmg: 12, accel: 5.2, r: 42, variant: 'mask', armor: 0.22, resistances: { magic: 0.1 } }); this.preferredRange = 210; }
  get moves() { return this.rage ? ['slam', 'nova', 'fan', 'sweep', 'pillars'] : ['charge', 'slam', 'ring', 'fan', 'pillars']; }
}
// Boss finali: ne appare uno solo, in base alla corruzione (>=75 oscuro, <=25 luminoso, altrimenti equilibrio)
class ReOscuro extends Boss {
  constructor() { super({ key: 're_oscurita', name: 'Vaelgrim, il Senza Volto', emotion: 'La tua corruzione fatta carne', color: '#4a148c', hp: 1440, power: 15, contactDmg: 16, accel: 5.2, r: 44, variant: 'horns', armor: 0.22, resistances: { magic: 0.18, holy: 0.12, dark: 0.35 } }); this.preferredRange = 195; }
  get moves() { return ['charge', 'slam', 'nova', 'pillars', 'snipe', 'spiral', 'homing', 'orbitBurst']; }
}
class AngeloLuce extends Boss {
  constructor() { super({ key: 'angelo_luce', name: 'Serathiel, la Regina Annegata', emotion: 'La prova della purezza', color: '#ffd54f', hp: 1320, power: 14.5, contactDmg: 12, accel: 6.8, r: 44, variant: 'halo', armor: 0.10, resistances: { magic: 0.2, holy: 0.35 } }); this.preferredRange = 265; }
  get moves() { return ['rain', 'cross', 'nova', 'pillars', 'teleport', 'ring', 'sweep', 'orbitBurst']; }
}
class OmbraEquilibrio extends Boss {
  constructor() { super({ key: 'ombra_equilibrio', name: 'Mordrath, il Padre delle Radici', emotion: 'Luce e buio in bilico', color: '#90a4ae', hp: 1180, power: 14, contactDmg: 14, accel: 6.0, r: 40, variant: 'mask', armor: 0.15, resistances: { magic: 0.14, holy: 0.14 } }); this.preferredRange = 220; }
  get moves() { return ['charge', 'slam', 'cross', 'snipe', 'pillars', 'nova', 'homing', 'teleport', 'sweep', 'orbitBurst']; }
}
class TutBoss extends Boss {
  // Custode della Soglia: cavaliere oscuro solitario, IA reattiva, 2 fasi e moveset ampliato.
  constructor() {
    super({ key: 'tut_boss', name: 'Custode della Soglia', emotion: 'La prova del risveglio', color: '#87313a', hp: 580, power: 11, contactDmg: 11, accel: 5.6, r: 38, variant: 'mask', armor: 0.16, resistances: { magic: 0.1, holy: 0.1 } });
    this.tutorial = true;
    this.attackType = null; this.attackPhase = null; this.attackAngle = 0;
    this.attackRange = 0; this.attackArc = 0; this.lastMelee = null; this.moveHist = [];
    this.phaseT = 0; this.walkAnimT = 0; this.lastDir = 'd'; this.closePressure = 0; this.backstepCd = 2.0;
    this.phaseTwo = false; this.phaseTransition = 0; this.phaseFxTimer = 0;
    this.airborne = 0; this.introPose = 1; this.introSwordLift = 1; this.introHeadLift = 1;
    this.introAlpha = 1; this.introScale = 1;
    this.slashFx = null; this.afterimages = [];
  }
  get rage() { return this.phaseTwo; }
  get moves() {
    return this.phaseTwo
      ? ['horizontal', 'overhead', 'combo', 'thrust', 'heavy', 'spin', 'leapSlam', 'chargeHeavy', 'heavyCombo', 'bladeWave', 'backstepWave', 'crossSlash']
      : ['horizontal', 'overhead', 'combo', 'thrust', 'heavy', 'spin', 'leapSlam', 'chargeHeavy', 'heavyCombo', 'bladeWave', 'backstepWave'];
  }
  beginSecondPhase(scene) {
    this.phaseTwo = true;
    this._raged = true;
    this.phaseTransition = 2.05;
    this.phaseFxTimer = 0;
    this.vx = this.vy = 0;
    this.airborne = 0;
    this.attackType = this.attackPhase = null;
    this.winding = false; this.recovering = false; this.slashFx = null;
    scene.shake = Math.max(scene.shake || 0, 12);
    if (scene.fx) {
      scene.fx.ring(this.x, this.y, this.r * 4.4, ['!', '#', '@', '*'], '#17191d', 0.9, 42);
      scene.fx.ring(this.x, this.y, this.r * 3.1, ['✦', '*', '+'], '#c4233e', 0.75, 28);
      scene.fx.burst(this.x, this.y, 40, ['#', '*', '!', '+'], '#b83244', 240, 20, 1.1);
      scene.fx.burst(this.x, this.y, 20, ['~', '.', '+'], '#cfd5e0', 115, 14, 0.85);
      scene.fx.popup(this.x, this.y - this.r - 24, 'LAMA DEL GIURAMENTO!', '#ff6b7a', 18);
    }
    if (window.AudioFX) {
      AudioFX.play('iron_slam');
      AudioFX.tone(58, 1.65, 'sawtooth', 0.1, 24);
      AudioFX.tone(116, 0.9, 'triangle', 0.06, 42);
    }
  }
  update(dt, scene) {
    this.scene = scene;
    if (this.dead) { this.updateDeath(dt, scene); return; }
    if (!this.phaseTwo && this.hp <= this.maxHp * 0.55) this.beginSecondPhase(scene);
    this.backstepCd = Math.max(0, this.backstepCd - dt);
    const spd = Math.hypot(this.vx, this.vy);
    if (spd > 15) this.walkAnimT += dt * (spd / 120);
    if (this.slashFx) { this.slashFx.t += dt; if (this.slashFx.t >= this.slashFx.dur) this.slashFx = null; }
    for (const af of this.afterimages) af.a -= dt * 3.2;
    this.afterimages = this.afterimages.filter(af => af.a > 0.04);
    if ((spd > 210 || this.airborne > 4) && Math.random() < 0.65) {
      this.afterimages.push({ x: this.x, y: this.y + this.r + 6 - this.airborne, dir: this.lastDir, a: 0.42 });
      if (this.afterimages.length > 6) this.afterimages.shift();
    }
    if (scene.player && U.dist(this, scene.player) < 118) this.closePressure += dt;
    else this.closePressure = Math.max(0, this.closePressure - dt * 0.65);

    if (this.phaseTransition > 0) {
      this.hit = Math.max(0, this.hit - dt);
      this.phaseTransition = Math.max(0, this.phaseTransition - dt);
      this.phaseFxTimer -= dt;
      if (this.phaseFxTimer <= 0 && scene.fx) {
        this.phaseFxTimer = 0.09;
        const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * (this.r + 8);
        scene.fx.spawn(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, Math.cos(a) * 22, -40 - Math.random() * 40, Math.random() < 0.5 ? '*' : '+', Math.random() < 0.4 ? '#ff6b7a' : '#cfd5e0', 13, 0.45);
      }
      if (this.phaseTransition === 0) {
        this.co = this.brain();
        this.wait = 0;
      }
      return;
    }
    this.phaseT += dt;
    super.update(dt, scene);
  }
  setAttackPhase(type, phase, angle, range, arc) {
    this.attackType = type; this.attackPhase = phase; this.phaseT = 0;
    this.attackAngle = angle; this.attackRange = range; this.attackArc = arc;
    this.winding = phase === 'windup';
  }
  resolveMelee(angle, range, halfArc, damage) {
    const p = this.scene.player, dist = U.dist(this, p), toward = U.ang(this, p);
    if (dist <= range + p.r && Math.abs(U.angDiff(toward, angle)) <= halfArc) {
      const dealt = Math.round(damage * (this.phaseTwo ? 1.08 : 1));
      p.takeDamage(dealt, this.scene);
      if (this.scene.fx) this.scene.fx.popup(p.x, p.y - p.r - 14, `-${dealt}`, '#ff8a80', 14);
    }
    this.scene.shake = Math.max(this.scene.shake || 0, damage > 20 ? 9 : 4.5);
    this.slashFx = { ang: angle, r: range, arc: halfArc, t: 0, dur: 0.24, heavy: damage > 20 };
    if (this.scene.fx) this.scene.fx.slashArc(this.x, this.y, angle, range, damage > 20 ? '#ff6b7a' : '#d8dee8', damage > 20);
  }
  fireWave(angle, speed, dmgScale = 1.0, col = '#d84558') {
    const p = this.scene && this.scene.add ? new Projectile(this.x + Math.cos(angle) * 28, this.y + Math.sin(angle) * 28, angle, speed, Math.round(this.power * 1.15 * dmgScale), 'boss', col, 11) : null;
    if (p && this.scene.add) {
      p.life = 2.4;
      this.scene.add(p);
      if (this.scene.fx) this.scene.fx.burst(p.x, p.y, 7, ['*', '>', '+'], '#ff9ab0', 105, 13, 0.35);
      if (window.AudioFX) AudioFX.play('blade_wave');
    }
  }
  recordMove(m) {
    this.lastMelee = m;
    this.moveHist.push(m);
    if (this.moveHist.length > 5) this.moveHist.shift();
  }
  // IA migliorata: gestione distanze, anti-ripetizione sugli ultimi 3 attacchi, punizione cura e passo indietro tattico
  *brain() {
    let strafe = Math.random() < 0.5 ? -1 : 1;
    while (true) {
      const p = this.scene.player, dist = U.dist(this, p), angle = this.aim();
      const healing = p.flaskCd > 0.35;
      const tm = this.tempoMult || 1;
      // Punizione immediata quando il giocatore si cura
      if (healing && dist > 140 && dist < 380) {
        this.vx = this.vy = 0;
        const pick = dist > 260 ? (Math.random() < 0.55 ? 'bladeWave' : 'leapSlam') : (Math.random() < 0.55 ? 'leapSlam' : 'chargeHeavy');
        this.recordMove(pick);
        yield* this['m_' + pick]();
        this.recovering = true; yield (this.phaseTwo ? 0.38 : 0.62) / tm; this.recovering = false;
        continue;
      }
      // Passo indietro tattico sotto pressione prolungata ravvicinata
      if (this.closePressure > 1.35 && this.backstepCd <= 0 && dist < 120) {
        this.vx = this.vy = 0;
        this.recordMove('backstepWave');
        yield* this.m_backstepWave();
        this.recovering = true; yield (this.phaseTwo ? 0.40 : 0.64) / tm; this.recovering = false;
        continue;
      }
      if (dist > 310) {
        this.attackType = null; this.attackPhase = null; this.winding = false;
        if (Math.random() < (this.phaseTwo ? 0.42 : 0.28) && this.moveHist[this.moveHist.length - 1] !== 'bladeWave') {
          this.vx = this.vy = 0;
          this.recordMove('bladeWave');
          yield* this.m_bladeWave();
          this.recovering = true; yield (this.phaseTwo ? 0.42 : 0.68) / tm; this.recovering = false;
          continue;
        }
        const chaseSpeed = (this.phaseTwo ? 178 : 146) * Math.min(1.18, tm);
        if (window.Minion && Minion.approachVel) Minion.approachVel(this, Math.cos(angle) * chaseSpeed, Math.sin(angle) * chaseSpeed, this.accel || 5.6, 0.16);
        else { this.vx = Math.cos(angle) * chaseSpeed; this.vy = Math.sin(angle) * chaseSpeed; }
        yield 0.16; continue;
      }
      if (dist > 205) {
        this.vx *= 0.35; this.vy *= 0.35;
        const pick = Math.random() < 0.32 ? 'bladeWave' : (Math.random() < (this.phaseTwo ? 0.72 : 0.56) ? 'leapSlam' : 'chargeHeavy');
        this.recordMove(pick);
        yield* this['m_' + pick]();
        this.recovering = true; yield (this.phaseTwo ? 0.36 : 0.64) / tm; this.recovering = false;
        continue;
      }
      if (dist > 135) {
        if (Math.random() < 0.35) strafe = -strafe;
        const approachSpeed = (this.phaseTwo ? 162 : 118) * Math.min(1.15, tm);
        const tvx = (Math.cos(angle) * 0.82 - Math.sin(angle) * strafe * 0.54) * approachSpeed;
        const tvy = (Math.sin(angle) * 0.82 + Math.cos(angle) * strafe * 0.54) * approachSpeed;
        if (window.Minion && Minion.approachVel) Minion.approachVel(this, tvx, tvy, this.accel || 5.6, this.phaseTwo ? 0.14 : 0.2);
        else { this.vx = tvx; this.vy = tvy; }
        yield this.phaseTwo ? 0.14 : 0.2;
        this.vx *= 0.45; this.vy *= 0.45;
        continue;
      }
      this.vx = this.vy = 0;
      const reach = { horizontal: 118, overhead: 122, combo: 112, thrust: 195, heavy: 138, spin: 126, leapSlam: 330, chargeHeavy: 295, heavyCombo: 140, bladeWave: 380, backstepWave: 150, crossSlash: 148 };
      const pool = this.moves.filter(m => dist <= reach[m] && (m !== 'backstepWave' || this.backstepCd <= 0));
      const baseW = this.phaseTwo
        ? { horizontal: 0.9, overhead: 1.0, combo: 2.0, thrust: 1.1, heavy: 1.1, spin: 1.7, leapSlam: 1.8, chargeHeavy: 1.4, heavyCombo: 1.9, bladeWave: 1.4, backstepWave: 1.2, crossSlash: 2.2 }
        : { horizontal: 1.4, overhead: 1.2, combo: 1.2, thrust: 1.1, heavy: 1.0, spin: 0.85, leapSlam: 0.9, chargeHeavy: 0.9, heavyCombo: 0.6, bladeWave: 0.95, backstepWave: 0.75 };
      const weights = {};
      for (const m of pool) weights[m] = baseW[m] || 1;
      // Forte anti-ripetizione sulle ultime 3 mosse
      this.moveHist.slice(-3).forEach((hm, idx, arr) => {
        if (weights[hm] != null) weights[hm] *= idx === arr.length - 1 ? 0.08 : idx === arr.length - 2 ? 0.35 : 0.65;
      });
      const total = pool.reduce((sum, m) => sum + weights[m], 0);
      let roll = Math.random() * total, move = pool[0] || 'horizontal';
      for (const candidate of pool) { roll -= weights[candidate]; if (roll <= 0) { move = candidate; break; } }
      this.recordMove(move);
      yield* this['m_' + move]();
      this.vx = this.vy = 0;
      this.recovering = true;
      yield (this.phaseTwo ? 0.34 + Math.random() * 0.16 : 0.58 + Math.random() * 0.2) / tm;
      this.recovering = false;
    }
  }
  *m_horizontal() {
    const angle = this.aim(), range = 106, arc = 0.92;
    this.setAttackPhase('horizontal', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'FENDENTE!', '#ff8a80', 15);
    yield this.phaseTwo ? 0.28 : 0.50;
    this.setAttackPhase('horizontal', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 15);
    yield 0.14;
    this.setAttackPhase('horizontal', 'recovery', angle, range, arc);
    yield 0.50;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_overhead() {
    const angle = this.aim(), range = 112, arc = 0.64;
    this.setAttackPhase('overhead', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'DALL’ALTO!', '#ffd54f', 16);
    yield this.phaseTwo ? 0.36 : 0.66;
    this.setAttackPhase('overhead', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 22);
    if (this.scene.fx) {
      const ix = this.x + Math.cos(angle) * 62, iy = this.y + Math.sin(angle) * 62;
      this.scene.fx.burst(ix, iy, 12, ['*', '.', '^'], '#cfd5e0', 125, 13, 0.45);
    }
    if (window.AudioFX) AudioFX.play('iron_slam');
    yield 0.16;
    this.setAttackPhase('overhead', 'recovery', angle, range, arc);
    yield 0.60;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_combo() {
    const count = this.phaseTwo ? (Math.random() < 0.55 ? 3 : 2) : (Math.random() < 0.3 ? 3 : 2);
    let angle = this.aim();
    for (let k = 0; k < count; k++) {
      const range = 100, arc = 0.96;
      this.setAttackPhase('combo', 'windup', angle, range, arc);
      if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, k === 0 ? 'COMBO!' : k === 2 ? 'FINALE!' : 'FENDENTE!', k === 2 ? '#ffd54f' : '#ff8a80', 14);
      // In Fase II il 3° colpo è ritardato per spezzare le schivate automatiche
      yield k === 0 ? 0.42 : (k === 2 && this.phaseTwo ? 0.46 : 0.27);
      angle = this.aim();
      this.setAttackPhase('combo', 'strike', angle, range, arc);
      this.resolveMelee(angle, range, arc, k === 2 ? 18 : (k === 1 ? 13 : 11));
      yield 0.12;
      this.setAttackPhase('combo', 'recovery', angle, range, arc);
      if (k < count - 1) yield 0.14;
    }
    yield 0.56;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_thrust() {
    const range = 98, arc = 0.56;
    let angle = this.aim();
    this.setAttackPhase('thrust', 'windup', angle, 195, 0.42);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'AFFONDO!', '#ffd54f', 15);
    yield this.phaseTwo ? 0.26 : 0.46;
    angle = this.aim();
    this.setAttackPhase('thrust', 'strike', angle, 195, 0.42);
    this.vx = Math.cos(angle) * 320; this.vy = Math.sin(angle) * 320;
    yield 0.22;
    this.vx = this.vy = 0;
    this.resolveMelee(angle, range, arc, 18);
    yield 0.14;
    this.setAttackPhase('thrust', 'recovery', angle, range, arc);
    yield 0.54;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_heavy() {
    const angle = this.aim(), range = 126, arc = 0.6;
    this.setAttackPhase('heavy', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'COLPO PESANTE!', '#ffd54f', 16);
    yield this.phaseTwo ? 0.46 : 0.80;
    this.setAttackPhase('heavy', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 26);
    if (window.AudioFX) AudioFX.play('iron_slam');
    yield 0.18;
    this.setAttackPhase('heavy', 'recovery', angle, range, arc);
    yield 0.74;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_spin() {
    const angle = this.aim(), range = 114;
    this.setAttackPhase('spin', 'windup', angle, range, Math.PI);
    if (this.scene.fx) {
      this.scene.fx.popup(this.x, this.y - this.r - 12, 'TURBINE OSCURA!', '#b84b54', 15);
      this.scene.fx.ring(this.x, this.y, range, ['*', '#', '+'], '#87313a', 0.55, 22);
    }
    yield this.phaseTwo ? 0.44 : 0.62;
    this.setAttackPhase('spin', 'strike', angle, range, Math.PI);
    this.resolveMelee(angle, range, Math.PI, this.phaseTwo ? 20 : 18);
    yield 0.18;
    this.setAttackPhase('spin', 'recovery', angle, range, Math.PI);
    yield 0.60;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_leapSlam() {
    let angle = this.aim(), distance = U.dist(this, this.scene.player);
    const approach = Math.min(this.phaseTwo ? 0.60 : 0.52, Math.max(0.24, (distance - 92) / (this.phaseTwo ? 410 : 360)));
    this.setAttackPhase('leapSlam', 'windup', angle, 150, 0.8);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'SALTO DEL CAVALIERE!', '#b84b54', 15);
    yield this.phaseTwo ? 0.34 : 0.48;
    angle = this.aim();
    this.setAttackPhase('leapSlam', 'strike', angle, 145, 0.9);
    this.vx = Math.cos(angle) * (this.phaseTwo ? 360 : 320);
    this.vy = Math.sin(angle) * (this.phaseTwo ? 360 : 320);
    this.airborne = 34;
    yield approach;
    this.vx = this.vy = 0;
    this.setAttackPhase('leapSlam', 'windup', angle, 114, Math.PI);
    this.airborne = 48;
    if (this.scene.fx) this.scene.fx.ring(this.x, this.y, 110, ['!', '*', '#'], '#87313a', 0.72, 28);
    yield this.phaseTwo ? 0.28 : 0.42;
    this.airborne = 0;
    this.setAttackPhase('leapSlam', 'strike', angle, 114, Math.PI);
    this.scene.shake = Math.max(this.scene.shake || 0, 12);
    this.resolveMelee(angle, 114, Math.PI, this.phaseTwo ? 24 : 22);
    if (this.phaseTwo) {
      // 3 onde sismiche evitabili lungo il terreno all'atterraggio
      for (const off of [-0.34, 0, 0.34]) this.fireWave(angle + off, 255, 1.05, '#c4233e');
    }
    if (this.scene.fx) {
      this.scene.fx.ring(this.x, this.y, 146, ['#', '*', '@', '+'], '#87313a', 0.58, 30);
      this.scene.fx.burst(this.x, this.y, 26, ['^', '*', '#', '.'], '#a9444c', 185, 18, 0.65);
    }
    if (window.AudioFX) AudioFX.play('iron_slam');
    yield 0.18;
    this.setAttackPhase('leapSlam', 'recovery', angle, 114, Math.PI);
    yield this.phaseTwo ? 0.58 : 0.82;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_chargeHeavy() {
    let angle = this.aim();
    this.setAttackPhase('chargeHeavy', 'windup', angle, 220, 0.45);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'CARICA!', '#b84b54', 16);
    yield this.phaseTwo ? 0.36 : 0.56;
    angle = this.aim();
    this.setAttackPhase('chargeHeavy', 'strike', angle, 180, 0.5);
    this.vx = Math.cos(angle) * (this.phaseTwo ? 395 : 345);
    this.vy = Math.sin(angle) * (this.phaseTwo ? 395 : 345);
    yield 0.34;
    this.vx = this.vy = 0;
    this.setAttackPhase('chargeHeavy', 'windup', angle, 134, 0.62);
    yield this.phaseTwo ? 0.28 : 0.42;
    this.setAttackPhase('chargeHeavy', 'strike', angle, 134, 0.62);
    this.resolveMelee(angle, 134, 0.62, this.phaseTwo ? 25 : 22);
    yield 0.16;
    this.setAttackPhase('chargeHeavy', 'recovery', angle, 134, 0.62);
    yield this.phaseTwo ? 0.56 : 0.80;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  *m_heavyCombo() {
    yield* this.m_heavy();
    const angle = this.aim(), range = 104, arc = 1.0;
    this.setAttackPhase('heavyCombo', 'windup', angle, range, arc);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'RISPOSTA!', '#b84b54', 14);
    yield this.phaseTwo ? 0.22 : 0.34;
    this.setAttackPhase('heavyCombo', 'strike', angle, range, arc);
    this.resolveMelee(angle, range, arc, 15);
    yield 0.14;
    this.setAttackPhase('heavyCombo', 'recovery', angle, range, arc);
    yield this.phaseTwo ? 0.48 : 0.68;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  // NUOVO: Onda della Lama — proiettile a mezzaluna cremisi/argento schivabile (1 in P1, 2 in P2)
  *m_bladeWave() {
    let angle = this.aim();
    this.setAttackPhase('bladeWave', 'windup', angle, 340, 0.24);
    this.telegraph = { x0: this.x, y0: this.y, x1: this.x + Math.cos(angle) * 320, y1: this.y + Math.sin(angle) * 320 };
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 14, 'ONDA DI FERRO!', '#ff7084', 15);
    yield this.phaseTwo ? 0.46 : 0.64;
    angle = this.aim(); this.telegraph = null;
    this.setAttackPhase('bladeWave', 'strike', angle, 118, 0.85);
    this.resolveMelee(angle, 102, 0.72, 13);
    this.fireWave(angle, this.phaseTwo ? 335 : 295, 1.0, this.phaseTwo ? '#ff4d6d' : '#d8dee8');
    if (this.phaseTwo) {
      yield 0.22;
      const a2 = this.aim();
      this.setAttackPhase('bladeWave', 'strike', a2, 118, 0.85);
      this.fireWave(a2 + 0.16, 315, 0.88, '#c4233e');
      this.fireWave(a2 - 0.16, 315, 0.88, '#c4233e');
    }
    yield 0.16;
    this.setAttackPhase('bladeWave', 'recovery', angle, 110, 0.75);
    yield this.phaseTwo ? 0.56 : 0.74;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  // NUOVO: Passo Indietro Tattico — spezza la pressione continua e apre a onda o affondo
  *m_backstepWave() {
    this.backstepCd = 4.6; this.closePressure = 0;
    const away = this.aim() + Math.PI;
    this.setAttackPhase('backstepWave', 'windup', this.aim(), 120, 0.6);
    this.vx = Math.cos(away) * 340; this.vy = Math.sin(away) * 340;
    yield 0.28;
    this.vx = this.vy = 0;
    const doWave = Math.random() < 0.58;
    if (doWave) {
      yield* this.m_bladeWave();
    } else {
      const a = this.aim();
      this.setAttackPhase('thrust', 'windup', a, 210, 0.36);
      if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'CONTRATTACCO!', '#ffd54f', 15);
      yield this.phaseTwo ? 0.34 : 0.48;
      this.setAttackPhase('thrust', 'strike', a, 210, 0.42);
      this.vx = Math.cos(a) * 355; this.vy = Math.sin(a) * 355;
      yield 0.24;
      this.vx = this.vy = 0;
      this.resolveMelee(a, 108, 0.62, 20);
      yield 0.14;
      this.setAttackPhase('thrust', 'recovery', a, 108, 0.62);
      yield this.phaseTwo ? 0.54 : 0.72;
      this.attackType = this.attackPhase = null; this.winding = false;
    }
  }
  // NUOVO (Fase II): Fendente Incrociato — doppio arco diagonale + fenditura cremisi frontale
  *m_crossSlash() {
    let angle = this.aim();
    this.setAttackPhase('crossSlash', 'windup', angle, 142, 1.15);
    if (this.scene.fx) this.scene.fx.popup(this.x, this.y - this.r - 14, 'CROCE DEL CREPUSCOLO!', '#ff5d7a', 16);
    yield 0.54;
    angle = this.aim();
    this.setAttackPhase('crossSlash', 'strike', angle - 0.38, 134, 1.0);
    this.vx = Math.cos(angle) * 200; this.vy = Math.sin(angle) * 200;
    this.resolveMelee(angle - 0.38, 130, 0.92, 15);
    yield 0.16;
    this.vx = Math.cos(angle) * 210; this.vy = Math.sin(angle) * 210;
    this.setAttackPhase('crossSlash', 'strike', angle + 0.38, 138, 1.05);
    this.resolveMelee(angle + 0.38, 134, 0.96, 20);
    this.fireWave(angle, 290, 0.85, '#ff4d6d');
    yield 0.14; this.vx = this.vy = 0;
    this.setAttackPhase('crossSlash', 'recovery', angle, 128, 0.9);
    yield 0.84;
    this.attackType = this.attackPhase = null; this.winding = false;
  }
  updateFacingDir(ang) {
    // Isteresi angolare: evita sfarfallii vicino alle diagonali 45°
    const c = Math.cos(ang), s = Math.sin(ang);
    const bias = 0.18;
    const prev = this.lastDir || 'd';
    if (prev === 'd' && s > Math.abs(c) - bias) return 'd';
    if (prev === 'u' && -s > Math.abs(c) - bias) return 'u';
    if (prev === 'r' && c > Math.abs(s) - bias) return 'r';
    if (prev === 'l' && -c > Math.abs(s) - bias) return 'l';
    if (Math.abs(s) >= Math.abs(c)) return (s >= 0 ? 'd' : 'u');
    return (c >= 0 ? 'r' : 'l');
  }
  draw(r) {
    if (this.dead) return;
    const t = performance.now() / 1000, g = r.g, rage = this.rage;
    const pose = this.introPose == null ? 1 : this.introPose;
    const baseA = this.introAlpha == null ? 1 : this.introAlpha;
    const sc = this.introScale == null ? 1 : this.introScale;
    const bob = pose < 1 ? 0 : Math.sin(t * 2.8) * 3.5;
    const j = this.winding ? (Math.random() - 0.5) * 4 : 0;
    const coreCol = rage ? '#c4233e' : '#74262e';
    const x = this.x + j, y = this.y + bob - this.airborne;

    // Ombra scalata in base alla quota (chiara leggibilità durante leapSlam)
    const shScale = Math.max(0.55, 1 - this.airborne / 110);
    r.ellipse(this.x, this.y + this.r + 4, this.r * 1.05 * shScale, this.r * 0.34 * shScale, '#000', 0.55 * shScale * baseA);
    this.drawAuraAndTrail(r, t);

    // Scia di immagini residue durante carica / salto / passo indietro
    for (const af of this.afterimages) {
      const aspr = Assets.img('tut_boss_w' + af.dir + '2') || Assets.img('tut_boss_wd0');
      if (aspr) r.spriteFit(aspr, af.x, af.y, 134 * sc, { alpha: af.a * 0.45 * baseA });
    }

    // Telegrafo d'area netto
    if (this.attackPhase === 'windup') {
      g.save(); g.translate(this.x, this.y);
      if (this.attackType === 'spin' || this.attackType === 'leapSlam') {
        g.beginPath(); g.ellipse(0, 0, this.attackRange, this.attackRange * 0.68, 0, 0, Math.PI * 2);
      } else {
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, this.attackRange, this.attackAngle - this.attackArc, this.attackAngle + this.attackArc); g.closePath();
      }
      g.fillStyle = `rgba(196, 35, 62, ${0.09 + 0.08 * (0.5 + 0.5 * Math.sin(t * 20))})`;
      g.strokeStyle = this.attackType === 'bladeWave' ? 'rgba(255,130,150,0.88)' : 'rgba(184, 75, 84, 0.78)';
      g.lineWidth = 1.6; g.fill(); g.stroke(); g.restore();
    }

    // Nastro di fendente argentato/cremisi sincronizzato allo strike
    if (this.slashFx) {
      const u = this.slashFx.t / this.slashFx.dur, a = 1 - u;
      g.save(); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = this.slashFx.heavy ? `rgba(255,95,120,${a * 0.85})` : `rgba(216,222,232,${a * 0.8})`;
      g.lineWidth = (this.slashFx.heavy ? 12 : 7) * a; g.lineCap = 'round';
      g.beginPath(); g.arc(this.x, this.y - 6, this.slashFx.r * (0.78 + u * 0.16), this.slashFx.ang - this.slashFx.arc, this.slashFx.ang + this.slashFx.arc); g.stroke();
      g.strokeStyle = `rgba(255,244,246,${a * 0.7})`; g.lineWidth = 2.5 * a;
      g.stroke(); g.restore();
    }

    const ang = this.attackPhase ? this.attackAngle : (Math.hypot(this.vx, this.vy) > 20 ? Math.atan2(this.vy, this.vx) : (this.scene?.player ? U.ang(this, this.scene.player) : Math.PI / 2));
    const sprDir = this.lastDir = this.updateFacingDir(ang);
    let sprKey = 'tut_boss_w' + sprDir + (Math.hypot(this.vx, this.vy) > 15 ? (Math.floor(this.walkAnimT * 7) % 5) : 0);
    if (pose < 0.99) {
      sprKey = pose < 0.45 ? 'tut_boss_wd0' : (pose < 0.85 ? 'tut_boss_ad0' : 'tut_boss_ad4');
    } else if (this.attackPhase === 'windup') {
      sprKey = 'tut_boss_a' + sprDir + (this.phaseT < 0.14 ? 0 : 1);
    } else if (this.attackPhase === 'strike') {
      sprKey = 'tut_boss_a' + sprDir + (this.phaseT < 0.08 ? 2 : 3);
    } else if (this.attackPhase === 'recovery') {
      sprKey = 'tut_boss_a' + sprDir + 4;
    }
    const spr = Assets.img(sprKey) || Assets.img('tut_boss_wd0');
    if (spr) {
      const h = 136 * sc * (0.94 + 0.06 * pose) * (1 + Math.sin(t * 2.7) * 0.01);
      const lean = this.hit > 0 ? (Math.random() - 0.5) * 0.055 : (Math.hypot(this.vx, this.vy) > 95 ? U.clamp(this.vx / 420, -1, 1) * 0.05 : 0);
      if (this.hit > 0 && 'filter' in g) { g.save(); g.filter = 'brightness(2.3) saturate(0.45)'; }
      r.spriteFit(spr, x, this.y + this.r + 6 - this.airborne, h, { alpha: baseA, rot: lean });
      if (this.hit > 0 && 'filter' in g) g.restore();
      // Bagliore a stella sul picco del windup (chiaro segnale per la schivata)
      if (this.attackPhase === 'windup' && this.phaseT > 0.18) {
        const gx = x + Math.cos(this.attackAngle) * 26, gy = y - 22 + Math.sin(this.attackAngle) * 14;
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.75 * baseA;
        g.fillStyle = this.attackType === 'bladeWave' ? '#ff9ab0' : '#ffe59c';
        g.fillRect(gx - 12, gy - 1.2, 24, 2.4); g.fillRect(gx - 1.2, gy - 12, 2.4, 24);
        g.restore();
      }
      if (rage) {
        g.save(); g.globalAlpha = (0.48 + 0.22 * Math.sin(t * 9)) * baseA; g.shadowColor = coreCol; g.shadowBlur = 10; g.fillStyle = '#d8384e';
        for (let k = 0; k < 5; k++) {
          const a = t * 2.0 + k * 6.283 / 5, sx = x + Math.cos(a) * (this.r + 10), sy = y - 5 + Math.sin(a) * 15;
          g.fillRect(sx - 1.2, sy - 2.2, 2.4, 4.4);
        }
        g.restore();
      }
      if (this.recovering) r.arc(x, y + this.r * 0.35, this.r + 8, 0, Math.PI * 2, '#d8dfe8', 0.22 * baseA);
      if (this.winding) r.arc(x, y - 4, this.r + 12, 0, Math.PI * 2, '#c4233e', 0.45 * baseA);
      if (this.hit > 0) r.circle(x, y - 6, this.r * 0.9, '#ffffff', 0.42 * baseA);
      return;
    }

    // Fallback procedurale minimale (solo se gli sprite non sono ancora caricati)
    r.ellipse(x, y - 10, this.r * 0.7, this.r * 1.15, '#1b1d22', baseA);
    r.circle(x, y - 34, 14, '#24272e', baseA);
    if (this.hit > 0) r.circle(x, y - 6, this.r * 0.9, '#ffffff', 0.45 * baseA);
  }
}
const BOSS_CLASSES = { tut_boss: TutBoss, rabbia: Rabbia, paura: Paura, invidia: Invidia, avidita: Avidita, regina_rose: ReginaRose, druida_corazzato: DruidaCorazzata, final_dark: ReOscuro, final_light: AngeloLuce, final_balance: OmbraEquilibrio };
