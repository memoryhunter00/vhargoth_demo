// Classe base dei boss. Le mosse sono generatori: "yield n" = aspetta n secondi.
// Per creare un boss nuovo: estendi Boss, scegli i colori/sprite e restituisci l'elenco di mosse in `moves`.
class Boss extends Entity {
  constructor(o) {
    super(800, 290, o.r || 34);
    Object.assign(this, { key: o.key, name: o.name, emotion: o.emotion, color: o.color, maxHp: o.hp, power: o.power || 10,
      armor: o.armor || 0, resistances: o.resistances || {},
      contactDmg: o.contactDmg != null ? o.contactDmg : 12, _chargeBoost: 1, accel: o.accel || 5.8, breathT: 0,
      variant: o.variant, hit: 0, winding: false, fade: false, wait: 1.0, hazards: [], telegraph: null,
      _raged: false, trail: [], orbitOrbs: [], deathStarted: false, deathElapsed: 0, deathDuration: 2.2, deathParticleTimer: 0,
      moveHist: [], recovering: false, phaseTransition: 0, preferredRange: 210, tempoMult: 1, strafeDir: Math.random() < 0.5 ? -1 : 1 });
    this.hp = this.maxHp; this.img = Assets.bossSprite(o.key, o.color, o.variant); this.co = this.brain();
  }
  get rage() { return this.hp < this.maxHp * .5; }
  get moves() { return ['ring', 'aimed']; }
  takeDamage(d, scene, type = 'physical') {
    if (this.dead) return 0;
    const reduction = Math.max(type === 'physical' ? this.armor : 0, this.resistances[type] || 0);
    const amount = Math.max(1, Math.round(d * (1 - reduction)));
    const applied = Math.min(this.hp, amount);
    this.hp -= amount; this.hit = .1;
    if (this.hp <= 0) { this.hp = 0; this.beginDeath(scene); }
    return applied;
  }
  beginDeath(scene) {
    if (this.deathStarted) return;
    this.dead = true;
    this.deathStarted = true;
    this.deathElapsed = 0;
    this.vx = this.vy = 0;
    this.winding = false;
    this.telegraph = null;
    this.hazards = [];
    this.orbitOrbs = [];
    this.trail = [];
    this.scene = scene || this.scene;
    if (scene) {
      scene.shake = Math.max(scene.shake || 0, 7);
      if (scene.projectiles) for (const q of scene.projectiles) if (q.owner === 'boss') q.dead = true;
      if (scene.fx) {
        scene.fx.ring(this.x, this.y, this.r * 3.2, ['#', '*', '+', '!'], this.color, 1.1, 38);
        scene.fx.ring(this.x, this.y, this.r * 2.1, ['✦', '.', ':'], '#d8c6ff', 1.4, 28);
        scene.fx.burst(this.x, this.y, 52, ['#', '*', '@', '+', '~', '!'], this.color, 220, 18, 1.4, 48);
        scene.fx.burst(this.x, this.y, 24, ['✦', '*', '+', '·'], '#d8c6ff', 150, 16, 1.1, 28);
        scene.fx.popup(this.x, this.y - this.r - 22, 'ANIMA SPEZZATA', '#d8c6ff', 17);
      }
    }
  }
  updateDeath(dt, scene) {
    if (!this.deathStarted) this.beginDeath(scene);
    this.scene = scene || this.scene;
    this.deathElapsed = Math.min(this.deathDuration, this.deathElapsed + dt);
    this.deathParticleTimer -= dt;
    if (scene && scene.fx && this.deathElapsed < this.deathDuration && this.deathParticleTimer <= 0) {
      this.deathParticleTimer = 0.075;
      const a = Math.random() * Math.PI * 2, d = Math.random() * this.r;
      const speed = 28 + this.deathElapsed * 34;
      scene.fx.spawn(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, Math.cos(a) * speed, Math.sin(a) * speed - 16,
        Math.random() < 0.5 ? '*' : '+', Math.random() < 0.45 ? '#d8c6ff' : this.color, 14, 0.5);
    }
  }
  update(dt, scene) {
    if (this.dead) { this.updateDeath(dt, scene); return; }
    this.scene = scene; this.hit -= dt; this.wait -= dt; this.breathT = (this.breathT || 0) + dt;
    if (this.rage && !this._raged) {
      this._raged = true;
      this.beginPhaseShift(scene);
    }
    if (this.phaseTransition > 0) {
      this.phaseTransition = Math.max(0, this.phaseTransition - dt);
      this.vx *= 0.85; this.vy *= 0.85;
      if (this.phaseTransition === 0) { this.co = this.brain(); this.wait = 0.25; }
      return;
    }
    if (this.wait <= 0) this.wait = this.co.next().value || 0;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const B = scene.arenaBounds || scene.bounds;
    const nx = U.clamp(this.x, B.x0 + 25, B.x1 - 25), ny = U.clamp(this.y, B.y0 + 25, B.y1 - 25);
    if (nx !== this.x || ny !== this.y) this.vx = this.vy = 0;
    this.x = nx; this.y = ny;
    if (Math.hypot(this.vx, this.vy) > 120) {
      this.trail.push({ x: this.x, y: this.y, a: 0.45 });
      if (this.trail.length > 7) this.trail.shift();
    }
    for (const tr of this.trail) tr.a -= dt * 1.9;
    this.trail = this.trail.filter(tr => tr.a > 0.02);
    for (const ob of this.orbitOrbs) ob.ang += ob.sp * dt;
    for (const h of this.hazards) {
      h.t -= dt;
      if (h.t <= 0) {
        for (let k = 0; k < 6; k++) this.shoot(k * Math.PI / 3, 150, 0, h.x, h.y, 6, 0.75, 'magic');
        if (U.dist(h, scene.player) < h.r + scene.player.r) scene.player.takeDamage(Math.round(this.power * 1.45), scene, 'magic');
        if (scene.fx) { scene.fx.burst(h.x, h.y, 12, ['^', '*', '#', '!'], this.color, 130, 16, 0.5); scene.fx.ring(h.x, h.y, h.r * 1.4, ['*', '+', '~'], this.color, 0.35, 12); }
      }
    }
    this.hazards = this.hazards.filter(h => h.t > 0);
    if (scene.fx) {
      if (this.winding && Math.random() < 0.35) scene.fx.spawn(this.x + (Math.random() - .5) * this.r * 2, this.y + (Math.random() - .5) * this.r * 2, 0, -35, '!', '#ff5252', 15, 0.3);
      if (Math.hypot(this.vx, this.vy) > 100 && Math.random() < 0.65) scene.fx.spawn(this.x, this.y, 0, 0, ['~', '#', '>'][Math.floor(Math.random() * 3)], this.color, 15, 0.25);
    }
  }
  beginPhaseShift(scene) {
    this.phaseTransition = 1.15;
    this.vx = this.vy = 0; this.winding = false; this.recovering = false; this.telegraph = null;
    if (scene.projectiles) for (const q of scene.projectiles) if (q.owner === 'boss') q.dead = true;
    scene.shake = Math.max(scene.shake || 0, 10);
    if (scene.fx) {
      scene.fx.ring(this.x, this.y, this.r * 3.6, ['✦', '*', '#', '!'], this.color, 0.75, 30);
      scene.fx.burst(this.x, this.y, 28, ['*', '+', '◇', '#'], this.color, 210, 17, 0.85);
      scene.fx.popup(this.x, this.y - this.r - 18, this.tutorial ? 'RISVEGLIO DEL CUSTODE!' : 'FASE II!', this.color, 17);
    }
    if (window.AudioFX) { AudioFX.tone(66, 0.85, 'sawtooth', 0.08, 30); AudioFX.tone(132, 0.6, 'triangle', 0.05, 88); }
  }
  moveWeights(dist, ctx) {
    const out = {};
    for (const m of this.moves) out[m] = 1;
    if (dist < 165) {
      if (out.slam != null) out.slam *= 1.9;
      if (out.nova != null) out.nova *= 1.8;
      if (out.sweep != null) out.sweep *= 1.6;
      if (out.cross != null) out.cross *= 1.5;
      if (out.teleport != null) out.teleport *= 1.4;
      if (out.snipe != null) out.snipe *= 0.45;
    } else if (dist > 320) {
      if (out.charge != null) out.charge *= 2.0;
      if (out.snipe != null) out.snipe *= 1.8;
      if (out.teleport != null) out.teleport *= 1.7;
      if (out.pillars != null) out.pillars *= 1.6;
      if (out.rain != null) out.rain *= 1.5;
      if (out.slam != null) out.slam *= 0.5;
      if (out.nova != null) out.nova *= 0.5;
    }
    if (ctx.healing) {
      if (out.charge != null) out.charge *= 1.7;
      if (out.snipe != null) out.snipe *= 1.7;
      if (out.pillars != null) out.pillars *= 1.6;
      if (out.homing != null) out.homing *= 1.4;
    }
    return out;
  }
  selectMove() {
    const p = this.scene && this.scene.player;
    const dist = p ? U.dist(this, p) : 220;
    const ctx = { healing: !!(p && p.flaskCd > 0.35), dashing: !!(p && p.dash > 0), rage: this.rage };
    const w = this.moveWeights(dist, ctx);
    const list = this.moves.slice();
    // Anti-ripetizione: penalizza fortemente le ultime 2 mosse
    const h = this.moveHist || [];
    h.slice(-2).forEach((k, idx, arr) => {
      if (w[k] != null) w[k] *= idx === arr.length - 1 ? 0.14 : 0.48;
    });
    let sum = 0; for (const m of list) sum += Math.max(0.01, w[m] || 1);
    let r = Math.random() * sum, pick = list[0];
    for (const m of list) { r -= Math.max(0.01, w[m] || 1); if (r <= 0) { pick = m; break; } }
    h.push(pick); if (h.length > 5) h.shift(); this.moveHist = h;
    return pick;
  }
  *reposition(dur, prefDist = this.preferredRange) {
    const step = 0.08; let t = 0;
    const accel = this.accel || 5.8, k = 1 - Math.exp(-accel * step);
    if (Math.random() < 0.35) this.strafeDir = -this.strafeDir;
    while (t < dur) {
      const p = this.scene && this.scene.player; if (!p) break;
      const d = U.dist(this, p), a = this.aim();
      const rad = U.clamp((d - prefDist) / 90, -0.9, 0.9);
      const sp = (this.rage ? 92 : 68) * (this.tempoMult || 1);
      const tvx = (Math.cos(a) * rad - Math.sin(a) * this.strafeDir * 0.72) * sp;
      const tvy = (Math.sin(a) * rad + Math.cos(a) * this.strafeDir * 0.72) * sp;
      this.vx += (tvx - this.vx) * k;
      this.vy += (tvy - this.vy) * k;
      t += step; yield step;
    }
    this.vx *= 0.45; this.vy *= 0.45;
  }
  shoot(ang, sp = 180, homing = 0, x = this.x, y = this.y, r = 7, dmgMult = 1, dmgType = 'magic') {
    this.scene.add(new Projectile(x, y, ang, sp, Math.max(1, Math.round(this.power * dmgMult)), 'boss', this.color, r, homing, dmgType));
  }
  aim() { return U.ang(this, this.scene.player); }
  *brain() {
    while (true) {
      this.recovering = false;
      const move = this.selectMove();
      yield* this['m_' + move]();
      this.vx = this.vy = 0;
      const tm = this.tempoMult || 1;
      const openDur = (this.rage ? 0.56 : 0.92) / tm;
      this.recovering = true;
      yield* this.reposition(openDur * 0.55);
      yield openDur * 0.45;
      this.recovering = false;
    }
  }
  // ---- libreria di mosse ----
  *m_ring() { for (let k = 0; k < 3; k++) { const n = this.rage ? 18 : 12; for (let i = 0; i < n; i++) this.shoot(k * .3 + i * 2 * Math.PI / n, 150 + k * 20, 0, this.x, this.y, 7, 0.78, 'magic'); yield .6; } }
  *m_aimed() { for (let k = 0; k < 4; k++) { const a = this.aim(); for (let s = -1; s <= 1; s++) this.shoot(a + s * .22, 255, 0, this.x, this.y, 7, 0.98, 'magic'); yield this.rage ? .27 : .42; } }
  *m_spiral() { for (let i = 0; i < 28; i++) { this.shoot(i * .55, 185, 0, this.x, this.y, 7, 0.78, 'magic'); if (this.rage) this.shoot(i * .55 + Math.PI, 185, 0, this.x, this.y, 7, 0.78, 'magic'); yield .072; } }
  *m_charge() {
    this.winding = true; if (this.scene?.fx) this.scene.fx.popup(this.x, this.y - this.r - 8, '!!', '#ff5252', 18); yield .62; this.winding = false;
    const a = this.aim(); this._chargeBoost = 1.35;
    this.vx = Math.cos(a) * 390; this.vy = Math.sin(a) * 390; yield .44;
    this.vx *= 0.45; this.vy *= 0.45; yield .12;
    this.vx = this.vy = 0; this._chargeBoost = 1; yield .32;
  }
  *m_teleport() {
    const B = this.scene.arenaBounds || this.scene.bounds;
    this.fade = true; if (this.scene?.fx) this.scene.fx.burst(this.x, this.y, 12, ['*', '~', ':', '.'], this.color, 120, 15, 0.4); yield .35;
    this.x = U.rand(B.x0 + 90, B.x1 - 90); this.y = U.rand(B.y0 + 70, B.y1 - 70);
    this.fade = false; if (this.scene?.fx) this.scene.fx.burst(this.x, this.y, 12, ['*', '~', '+', '.'], this.color, 120, 15, 0.4); yield .25; yield* this.m_aimed();
  }
  *m_homing() { for (let i = 0; i < 3; i++) { this.shoot(this.aim() + (i - 1) * .8, 120, 1.6, this.x, this.y, 9, 1.22, 'magic'); yield .36; } yield 1.2; }
  *m_rain() {
    const B = this.scene.arenaBounds || this.scene.bounds;
    for (let i = 0; i < 14; i++) { this.shoot(Math.PI / 2, U.rand(165, 250), 0, U.rand(B.x0 + 30, B.x1 - 30), B.y0 + 10, 7, 0.78, 'magic'); yield .14; }
  }
  *m_cross() {
    for (let k = 0; k < 4; k++) {
      const off = k * (Math.PI / 4);
      for (let arm = 0; arm < 4; arm++) for (let d = 0; d < 3; d++) this.shoot(off + arm * Math.PI / 2, 160 + d * 45, 0, this.x, this.y, 7, 0.96, 'magic');
      if (this.scene?.fx) this.scene.fx.ring(this.x, this.y, this.r + 24, ['+', 'x', '*'], this.color, 0.3, 8);
      yield this.rage ? .34 : .46;
    }
  }
  *m_nova() {
    this.winding = true;
    if (this.scene?.fx) { this.scene.fx.ring(this.x, this.y, 85, ['<', '>', '*'], this.color, 0.5, 16); this.scene.fx.popup(this.x, this.y - this.r - 12, 'NOVA!', this.color, 16); }
    yield .55; this.winding = false;
    for (let w = 0; w < 2; w++) {
      const n = this.rage ? 20 : 14;
      for (let i = 0; i < n; i++) this.shoot(w * 0.2 + i * 2 * Math.PI / n, 172 + w * 40, 0, this.x, this.y, 7, 1.12, 'magic');
      if (this.scene?.fx) this.scene.fx.ring(this.x, this.y, 120, ['#', '*', '@', '~'], this.color, 0.45, 22);
      yield .3;
    }
  }
  *m_pillars() {
    const p = this.scene.player, B = this.scene.arenaBounds || this.scene.bounds, count = this.rage ? 5 : 3;
    for (let k = 0; k < count; k++) {
      const tx = k === 0 ? p.x : U.clamp(p.x + U.rand(-180, 180), B.x0 + 50, B.x1 - 50);
      const ty = k === 0 ? p.y : U.clamp(p.y + U.rand(-140, 140), B.y0 + 50, B.y1 - 50);
      this.hazards.push({ x: tx, y: ty, r: 36, t: 0.9, max: 0.9 });
    }
    yield .95;
  }
  *m_snipe() {
    const a = this.aim();
    this.telegraph = { x0: this.x, y0: this.y, x1: this.x + Math.cos(a) * 520, y1: this.y + Math.sin(a) * 520 };
    yield .54; this.telegraph = null;
    for (let k = 0; k < 5; k++) { this.shoot(a + (k - 2) * 0.04, 375, 0, this.x, this.y, 6, 1.32, 'physical'); yield .06; }
    yield .38;
  }
  *m_fan() {
    for (let k = 0; k < 3; k++) {
      const a = this.aim();
      for (let s = -2; s <= 2; s++) this.shoot(a + s * 0.17, 225 + k * 20, 0, this.x, this.y, 7, 0.96, 'magic');
      yield this.rage ? .24 : .34;
    }
  }
  *m_sweep() {
    this.winding = true;
    if (this.scene?.fx) this.scene.fx.popup(this.x, this.y - this.r - 10, 'ARCO!', this.color, 14);
    yield .34; this.winding = false;
    const base = this.aim(), N = 11;
    for (let i = 0; i < N; i++) {
      const off = (i / (N - 1) - 0.5) * 1.65;
      this.shoot(base + off, 210, 0, this.x, this.y, 6, 1.0, 'magic');
      yield .048;
    }
    if (this.rage) {
      yield .18;
      const b2 = this.aim();
      for (let i = N - 1; i >= 0; i--) {
        const off = (i / (N - 1) - 0.5) * 1.65;
        this.shoot(b2 + off, 230, 0, this.x, this.y, 6, 1.0, 'magic');
        yield .042;
      }
    }
    yield .32;
  }
  *m_slam() {
    this.winding = true;
    if (this.scene?.fx) {
      this.scene.fx.popup(this.x, this.y - this.r - 12, 'SCHIANTO!', '#ff8a65', 15);
      this.scene.fx.ring(this.x, this.y, this.r + 36, ['!', '*', '#'], '#ff8a65', 0.45, 14);
    }
    yield .54; this.winding = false;
    const a = this.aim(), sp = Math.min(340, U.dist(this, this.scene.player) * 1.35);
    this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp;
    yield .38; this.vx = this.vy = 0;
    this.scene.shake = Math.max(this.scene.shake, 11);
    const n = this.rage ? 14 : 10;
    for (let i = 0; i < n; i++) this.shoot(i * 2 * Math.PI / n, 180, 0, this.x, this.y, 7, 0.85, 'magic');
    if (this.scene?.fx) {
      this.scene.fx.ring(this.x, this.y, 150, ['#', '*', '@', '~'], this.color, 0.5, 24);
      this.scene.fx.burst(this.x, this.y, 18, ['^', '*', '#'], this.color, 180, 16, 0.5);
    }
    if (U.dist(this, this.scene.player) < this.r + 75) this.scene.player.takeDamage(Math.round(this.power * 1.5), this.scene, 'physical');
    yield .48;
  }
  *m_orbitBurst() {
    const n = this.rage ? 7 : 5, rad = this.r + 24;
    this.orbitOrbs = [];
    for (let i = 0; i < n; i++) this.orbitOrbs.push({ ang: i * 2 * Math.PI / n, rad, sp: 3.8 });
    this.winding = true;
    if (this.scene?.fx) this.scene.fx.popup(this.x, this.y - this.r - 12, 'LAME!', this.color, 15);
    yield .65; this.winding = false;
    while (this.orbitOrbs.length) {
      const ob = this.orbitOrbs.shift();
      const ox = this.x + Math.cos(ob.ang) * ob.rad, oy = this.y + Math.sin(ob.ang) * ob.rad * 0.75;
      const a = U.ang({ x: ox, y: oy }, this.scene.player);
      this.shoot(a, 265, 0, ox, oy, 7, 1.18, 'magic');
      if (this.scene?.fx) this.scene.fx.burst(ox, oy, 4, ['*', '✦'], this.color, 70, 12, 0.25);
      yield .1;
    }
    yield .38;
  }
  drawAuraAndTrail(r, t) {
    for (const tr of this.trail) r.circle(tr.x, tr.y, this.r * 0.85, this.color, tr.a * 0.35, 10);
    for (const ob of this.orbitOrbs) {
      const ox = this.x + Math.cos(ob.ang) * ob.rad, oy = this.y + Math.sin(ob.ang) * ob.rad * 0.75;
      r.circle(ox, oy, 7, this.color, 0.9, 14);
      r.circle(ox, oy, 3, '#fff', 0.9);
    }
    if (this.rage) r.arc(this.x, this.y + 4, this.r + 14 + Math.sin(t * 8) * 3, 0, Math.PI * 2, this.color, 0.38);
  }
  draw(r) {
    if (this.dead) {
      const progress = U.clamp(this.deathElapsed / this.deathDuration, 0, 1);
      if (progress >= 1) return;
      const alpha = Math.pow(1 - progress, 1.25), lift = progress * this.r * 0.8;
      const pulse = 0.75 + Math.sin(performance.now() / 1000 * 8) * 0.12;
      r.ellipse(this.x, this.y + this.r * 0.8, this.r * 0.9 * (1 - progress * 0.35), this.r * 0.3, '#000', alpha * 0.45);
      r.circle(this.x, this.y - this.r * 0.35 - lift, this.r * (0.65 + progress * 0.4), this.color, alpha * 0.16, 22);
      r.arc(this.x, this.y - lift, this.r * (0.8 + progress * 0.4), 0, Math.PI * 2, '#d8c6ff', pulse * alpha * 0.7);
      const flipX = this.scene?.player ? this.scene.player.x < this.x : this.vx < -10;
      const real = this.key + '_q34';
      const img = Assets.img(real) || Assets.img(this.key + '_front') || this.img;
      const size = this.r * (1 - progress * 0.28);
      if (img !== this.img) r.spriteFit(img, this.x, this.y + this.r - lift, size * 3.6, { alpha: alpha * 0.82, rot: progress * 0.12, flipX });
      else r.sprite(this.img, this.x, this.y - lift, size * 2.9, { alpha: alpha * 0.82, rot: progress * 0.12, flipX });
      if (progress > 0.25) AsciiFX.art(r, 'soul', this.x, this.y - this.r - lift - 12, {
        size: 3 + progress * 7, color: '#d8c6ff', alpha: Math.min(0.9, progress), glow: '#c6a9ff',
        t: performance.now() / 1000, wave: 1.2
      });
      return;
    }
    const t = this.breathT || (performance.now() / 1000);
    const breath = 1 + Math.sin(t * 2.6) * 0.014;
    const bob = Math.sin(t * 2.4) * 3.5;
    const lean = Math.hypot(this.vx, this.vy) > 80 ? Math.cos(Math.atan2(this.vy, this.vx)) * 0.14 : (this.hit > 0 ? (Math.random() - 0.5) * 0.05 : 0);
    const flipX = this.scene?.player ? this.scene.player.x < this.x : this.vx < -10;
    r.ellipse(this.x, this.y + this.r, this.r * .9, this.r * .3, '#000', .5);
    this.drawAuraAndTrail(r, t);
    const j = this.winding ? (Math.random() - .5) * 6 : 0;
    const baseA = this.introAlpha == null ? 1 : this.introAlpha;
    const iSc = (this.introScale == null ? 1 : this.introScale) * breath;
    const real = this.key + '_q34';
    const img = Assets.img(real) || Assets.img(this.key + '_front') || this.img;
    const G = r.g;
    if (this.hit > 0 && 'filter' in G) { G.save(); G.filter = 'brightness(2.25) saturate(0.45)'; }
    if (img !== this.img) r.spriteFit(img, this.x + j, this.y + this.r + bob, this.r * 3.6 * iSc, { alpha: (this.fade ? .3 : 1) * baseA, rot: lean, flipX });
    else r.sprite(this.img, this.x + j, this.y + bob, this.r * 2.9 * iSc, { alpha: (this.fade ? .3 : 1) * baseA, rot: lean, flipX });
    if (this.hit > 0 && 'filter' in G) G.restore();
    if (this.winding) r.circle(this.x, this.y - this.r * 0.4, this.r + 10, '#f00', .25);
    if (this.recovering) r.arc(this.x, this.y + this.r * 0.35, this.r + 6, 0, Math.PI * 2, '#d8dfe8', 0.22);
    if (this.hit > 0) r.circle(this.x, this.y - this.r * 0.4, this.r * 0.85, '#fff', .28);
  }
}
