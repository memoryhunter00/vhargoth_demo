// Mondo interconnesso Dark Fantasy: 8 grandi regioni collegate, falò, scorciatoie,
// forzieri, pietre della lore, luci dinamiche, mappa medievale e boss dietro la nebbia.
const MINION_SIGHT_RANGE = { wolf: 350, woodman: 300, archer: 470, sniper: 500, ring: 370, fan: 390, blink: 380, leap: 330, dash: 320 };

class Minion extends Entity {
  constructor(x, y, cfg, playerLevel = 1) {
    super(x, y, cfg.r || 18);
    const lv = Math.max(1, playerLevel);
    const scale = 1 + (lv - 1) * 0.14;
    const baseHp = cfg.hp || 65;
    const scaledHp = Math.round(baseHp * scale);
    const style = cfg.style || 'dash';
    const sightRange = Number.isFinite(cfg.sightRange) ? cfg.sightRange : (MINION_SIGHT_RANGE[style] || 340) * (0.94 + Math.random() * 0.12);
    Object.assign(this, {
      name: cfg.name, color: cfg.color, hp: scaledHp, maxHp: scaledHp, lv,
      dmgScale: 1 + (lv - 1) * 0.085,
      soulDrop: Math.round((cfg.souls || 18) * (1 + (lv - 1) * 0.15)),
      style, glyph: cfg.glyph || '*', speed: (cfg.speed || 86) * Math.min(1.22, 1 + (lv - 1) * 0.015),
      sprite: cfg.sprite, fa: 0, cd: 0.9 + Math.random() * 0.8, hit: 0, vx: 0, vy: 0, dashT: 0,
      windT: 0, windAct: null, aimAng: 0, burstLeft: 0, burstCd: 0, fanAlt: 0, leapBurst: false,
      recoverT: 0, animT: Math.random() * 10, moveSp: 0, breathT: Math.random() * 6, lastDir: 'down',
      contactDmg: cfg.contactDmg != null ? cfg.contactDmg : 5,
      homeX: x, homeY: y, armor: cfg.armor || 0, resistances: cfg.resistances || {},
      sightRange, loseSightRange: cfg.loseSightRange || sightRange * 1.35,
      noticeDelay: cfg.noticeDelay || 0.18 + Math.random() * 0.32,
      noticeT: 0, lostSightT: 0, alertFlash: 0, aggro: false
    });
  }
  takeDamage(d, scene) {
    this.aggro = true; this.lostSightT = 0; this.alertFlash = 0.65;
    if (scene && Minion.alertPack) Minion.alertPack(scene, this, 220);
    const applied = Math.min(this.hp, d);
    this.hp -= d; this.hit = 0.12;
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true;
      if (scene && Minion.releaseToken) Minion.releaseToken(scene, this);
      const souls = scene.player.addEssence(this.soulDrop);
      if (window.AudioFX) AudioFX.play('pickup');
      if (scene.fx) {
        scene.fx.burst(this.x, this.y, 16, ['#', '*', '+', '~', this.glyph], this.color, 150, 16, 0.55);
        scene.fx.popup(this.x, this.y - 18, `+${souls} Anime`, '#ffd54f', 13);
      }
    }
    return applied;
  }
  static approachVel(m, tx, ty, accel, dt) {
    const k = 1 - Math.exp(-Math.max(0.5, accel) * dt);
    m.vx += (tx - (m.vx || 0)) * k;
    m.vy += (ty - (m.vy || 0)) * k;
  }
  static turnToward(cur, target, rate, dt) {
    const diff = U.angDiff(target, cur || 0);
    return (cur || 0) + U.clamp(diff, -rate * dt, rate * dt);
  }
  static steerAround(m, desiredAng, speed, scene) {
    const probe = Math.max(26, m.r + 18);
    const blocked = (x, y) => {
      if (scene.blockedAt && scene.blockedAt(x, y, Math.min(m.r, 10))) return true;
      if (scene.walls) for (const w of scene.walls) if (x > w.x - m.r && x < w.x + w.w + m.r && y > w.y - m.r && y < w.y + w.h + m.r) return true;
      return false;
    };
    const offsets = [0, 0.55, -0.55, 1.1, -1.1];
    for (const off of offsets) {
      const ang = desiredAng + off;
      if (!blocked(m.x + Math.cos(ang) * probe, m.y + Math.sin(ang) * probe)) return ang;
    }
    return desiredAng + Math.PI * 0.75;
  }
  static ensureCoord(scene) {
    if (!scene.aiCoord) scene.aiCoord = { melee: new Map(), ranged: new Map(), slots: new Map(), t: 0 };
    return scene.aiCoord;
  }
  static requestToken(scene, m, kind = 'melee') {
    const coord = Minion.ensureCoord(scene);
    const map = kind === 'ranged' ? coord.ranged : coord.melee;
    const cap = kind === 'ranged' ? 2 : 2;
    const now = scene.t || 0;
    for (const [k, exp] of map.entries()) if (k.dead || k.dying || exp <= now) map.delete(k);
    if (map.has(m)) { map.set(m, now + 2.2); return true; }
    if (map.size >= cap) return false;
    map.set(m, now + 2.2);
    return true;
  }
  static releaseToken(scene, m) {
    if (!scene || !scene.aiCoord) return;
    scene.aiCoord.melee.delete(m);
    scene.aiCoord.ranged.delete(m);
  }
  static alertPack(scene, src, radius = 220) {
    for (const o of (scene.enemies || [])) {
      if (o === src || o.dead || o.dying || o.aggro) continue;
      if (U.dist(src, o) <= radius) {
        o.noticeT = Math.max(o.noticeT || 0, Math.max(0, o.noticeDelay - 0.18));
        o.aggro = true; o.lostSightT = 0; o.alertFlash = 0.5;
      }
    }
  }
  canSeePlayer(scene, player, dist) {
    if (dist > this.sightRange) return false;
    if (!scene.blockedAt || dist < 36) return true;
    const dx = player.x - this.x, dy = player.y - this.y;
    const steps = Math.min(14, Math.ceil(dist / 40));
    for (let i = 1; i < steps; i++) {
      if (scene.blockedAt(this.x + dx * i / steps, this.y + dy * i / steps, 0)) return false;
    }
    return true;
  }
  updateAwareness(dt, scene, dist) {
    this.alertFlash = Math.max(0, this.alertFlash - dt);
    const visible = this.canSeePlayer(scene, scene.player, dist);
    if (!this.aggro) {
      if (!visible) { this.noticeT = 0; return false; }
      this.noticeT += dt;
      if (this.noticeT < this.noticeDelay) return false;
      this.aggro = true; this.noticeT = 0; this.lostSightT = 0; this.alertFlash = 0.65;
      Minion.alertPack(scene, this, 220);
      if (scene.fx) scene.fx.popup(this.x, this.y - this.r - 22, '!', '#ffd54f', 14);
      return true;
    }
    this.lostSightT = visible && dist <= this.loseSightRange ? 0 : this.lostSightT + dt;
    if (this.lostSightT > (dist > this.loseSightRange ? 0.8 : 1.6)) {
      this.aggro = false; this.noticeT = 0; this.lostSightT = 0;
      this.windT = 0; this.windAct = null; this.dashT = 0; this.recoverT = 0; this.burstLeft = 0;
      this.vx = 0; this.vy = 0;
      if (this.style === 'wolf') this.ws = 'stalk';
      else if (this.style === 'woodman') this.ws = 'walk';
      else if (this.style === 'archer') this.ws = 'move';
      else this.ws = null;
      return false;
    }
    return true;
  }
  moveHome(dt) {
    const d = U.dist(this, { x: this.homeX, y: this.homeY });
    if (d > 22) {
      const a = U.ang(this, { x: this.homeX, y: this.homeY });
      const speed = Math.min(68, this.speed * 0.65);
      Minion.approachVel(this, Math.cos(a) * speed, Math.sin(a) * speed, 6.5, dt);
      this.fa = Minion.turnToward(this.fa, a, 7.5, dt);
    } else {
      Minion.approachVel(this, 0, 0, 10, dt);
      if (Math.hypot(this.vx, this.vy) < 3) this.vx = this.vy = 0;
    }
  }
  drawAwareness(r) {
    if (this.alertFlash > 0) r.text('!', this.x, this.y - this.r - 27, { size: 15, align: 'center', color: '#ffd54f', bold: true, glow: '#ff8a65' });
  }
  update(dt, scene) {
    if (this.dead) return;
    this.hit = Math.max(0, this.hit - dt);
    this.cd -= dt;
    const p = scene.player, a = U.ang(this, p), dist = U.dist(this, p);
    const baseAccel = ({ blink: 10.5, sniper: 8.0, fan: 8.0, ring: 7.5, leap: 7.0, dash: 6.0 }[this.style] || 7.2) * (this.armor >= 0.2 ? 0.8 : 1);
    const turnRate = this.armor >= 0.2 ? 6.0 : (this.style === 'blink' ? 10 : 8.0);
    if (!this.updateAwareness(dt, scene, dist)) {
      this.moveHome(dt);
    } else if (this.recoverT > 0) {
      this.recoverT = Math.max(0, this.recoverT - dt);
      Minion.approachVel(this, 0, 0, 8.5, dt);
      this.fa = Minion.turnToward(this.fa, a, turnRate, dt);
    } else {
    if (this.burstLeft > 0) {
      this.burstCd -= dt;
      if (this.burstCd <= 0) {
        this.burstLeft--; this.burstCd = 0.14;
        scene.add(new Projectile(this.x, this.y, this.aimAng, 295, Math.round(15 * this.dmgScale), 'boss', this.color, 6, 0, 'physical'));
      }
    }
    if (dist > 460 && this.dashT <= 0 && this.windT <= 0) {
      const ha = U.ang(this, { x: this.homeX, y: this.homeY });
      if (U.dist(this, { x: this.homeX, y: this.homeY }) > 30) Minion.approachVel(this, Math.cos(ha) * 52, Math.sin(ha) * 52, baseAccel, dt);
      else Minion.approachVel(this, 0, 0, 10, dt);
    } else if (this.windT > 0) {
      this.windT -= dt;
      Minion.approachVel(this, 0, 0, 11, dt);
      if (this.windT <= 0) {
        if (this.windAct === 'dash' || this.windAct === 'leap') {
          const sp = this.windAct === 'leap' ? 305 : 275;
          this.dashT = this.windAct === 'leap' ? 0.34 : 0.36;
          this.leapBurst = this.windAct === 'leap';
          this.dashKind = this.windAct;
          this.vx = Math.cos(this.aimAng) * sp; this.vy = Math.sin(this.aimAng) * sp;
          this.cd = this.windAct === 'leap' ? 2.15 : 2.05;
        } else if (this.windAct === 'ring') {
          const n = this.lv >= 3 ? 8 : 6;
          for (let k = 0; k < n; k++) scene.add(new Projectile(this.x, this.y, k * 2 * Math.PI / n, 170, Math.round(7 * this.dmgScale), 'boss', this.color, 5, 0, 'magic'));
          if (scene.fx) scene.fx.ring(this.x, this.y, this.r + 28, ['*', '+', '·'], this.color, 0.35, 10);
          Minion.releaseToken(scene, this);
          this.cd = 2.35;
          this.recoverT = 0.8 + Math.random() * 0.5;
        } else if (this.windAct === 'sniper') {
          this.burstLeft = 1; this.burstCd = 0;
          Minion.releaseToken(scene, this);
          this.cd = 2.35;
          this.recoverT = 0.78 + Math.random() * 0.48;
        }
        this.windAct = null;
      }
    } else if (this.dashT > 0) {
      this.dashT -= dt;
      if (this.dashT < 0.08) Minion.approachVel(this, 0, 0, 9, dt);
      if (this.dashT <= 0) {
        if (this.leapBurst) {
          this.leapBurst = false;
          for (let s = -1; s <= 1; s++) scene.add(new Projectile(this.x, this.y, a + s * 0.34, 190, Math.round(8 * this.dmgScale), 'boss', this.color, 5, 0, 'magic'));
          if (scene.fx) scene.fx.burst(this.x, this.y, 7, ['*', '^', '+'], this.color, 110, 13, 0.3);
        }
        this.dashKind = null;
        Minion.releaseToken(scene, this);
        this.recoverT = 0.68 + Math.random() * 0.45;
      }
    } else if (this.style === 'dash') {
      const sa = Minion.steerAround(this, a, this.speed, scene);
      Minion.approachVel(this, Math.cos(sa) * this.speed, Math.sin(sa) * this.speed, baseAccel, dt);
      if (this.cd <= 0 && dist < 275 && Minion.requestToken(scene, this, 'melee')) {
        this.windT = 0.32; this.windAct = 'dash'; this.aimAng = a;
        if (scene.fx) scene.fx.popup(this.x, this.y - 22, '!', '#ff8a65', 14);
      }
    } else if (this.style === 'leap') {
      const flank = (scene.aiCoord && scene.aiCoord.slots.get(this)) || 0.85;
      const sa = Minion.steerAround(this, a + flank, this.speed * 0.9, scene);
      Minion.approachVel(this, Math.cos(sa) * this.speed * 0.9, Math.sin(sa) * this.speed * 0.9, baseAccel, dt);
      if (this.cd <= 0 && dist < 295 && Minion.requestToken(scene, this, 'melee')) {
        this.windT = 0.36; this.windAct = 'leap'; this.aimAng = a;
        if (scene.fx) scene.fx.popup(this.x, this.y - 22, '!!', '#ffd54f', 14);
      }
    } else if (this.style === 'ring') {
      const sp = dist > 180 ? this.speed * 0.72 : this.speed * 0.28;
      const sa = Minion.steerAround(this, a, sp, scene);
      Minion.approachVel(this, Math.cos(sa) * sp, Math.sin(sa) * sp, baseAccel, dt);
      if (this.cd <= 0 && dist < 325 && Minion.requestToken(scene, this, 'ranged')) {
        this.windT = 0.44; this.windAct = 'ring';
        if (scene.fx) scene.fx.popup(this.x, this.y - 22, '◎', this.color, 14);
      }
    } else if (this.style === 'sniper') {
      const dir = dist < 145 ? -1 : dist > 270 ? 0.58 : 0;
      const sa = dir !== 0 ? Minion.steerAround(this, dir < 0 ? a + Math.PI : a, this.speed, scene) : a + Math.PI / 2;
      const tsp = this.speed * (dir !== 0 ? 1 : 0.42);
      Minion.approachVel(this, Math.cos(sa) * tsp, Math.sin(sa) * tsp, baseAccel, dt);
      if (this.cd <= 0 && dist < 420 && Minion.requestToken(scene, this, 'ranged')) {
        this.windT = 0.56; this.windAct = 'sniper'; this.aimAng = a;
      }
    } else if (this.style === 'blink') {
      const sa = Minion.steerAround(this, a + 1.15, this.speed * 0.68, scene);
      Minion.approachVel(this, Math.cos(sa) * this.speed * 0.68, Math.sin(sa) * this.speed * 0.68, baseAccel, dt);
      if (this.cd <= 0 && Minion.requestToken(scene, this, 'ranged')) {
        this.cd = 2.15;
        if (dist > 280) {
          if (scene.fx) scene.fx.burst(this.x, this.y, 8, ['~', '.', '*'], this.color, 90, 13, 0.3);
          this.x = U.clamp(p.x + U.rand(-150, 150), scene.bounds.x0 + 80, scene.bounds.x1 - 80);
          this.y = U.clamp(p.y + U.rand(-120, 120), scene.bounds.y0 + 80, scene.bounds.y1 - 80);
        }
        for (let s = -1; s <= 1; s++) scene.add(new Projectile(this.x, this.y, a + s * 0.28, 208, Math.round(10 * this.dmgScale), 'boss', this.color, 6, 0, 'magic'));
        Minion.releaseToken(scene, this);
        this.recoverT = 0.72 + Math.random() * 0.45;
      }
    } else {
      const sa = Minion.steerAround(this, a, this.speed * 0.55, scene);
      Minion.approachVel(this, Math.cos(sa) * this.speed * 0.55, Math.sin(sa) * this.speed * 0.55, baseAccel, dt);
      if (this.cd <= 0 && Minion.requestToken(scene, this, 'ranged')) {
        this.cd = 1.95; this.fanAlt = 1 - this.fanAlt;
        this.recoverT = 0.58 + Math.random() * 0.52;
        if (this.fanAlt) {
          for (let k = 0; k < 5; k++) scene.add(new Projectile(this.x, this.y, a + (k - 2) * 0.32, 195, Math.round(8 * this.dmgScale), 'boss', this.color, 5, 0, 'magic'));
        } else {
          for (let k = -1; k <= 1; k++) scene.add(new Projectile(this.x, this.y, a + k * 0.16, 232, Math.round(9 * this.dmgScale), 'boss', this.color, 6, 0, 'magic'));
        }
        Minion.releaseToken(scene, this);
      }
    }
    }
    // Separazione morbida tra nemici vicini
    for (const o of (scene.enemies || [])) {
      if (o === this || o.dead || o.dying) continue;
      const dx = this.x - o.x, dy = this.y - o.y, d = Math.hypot(dx, dy), minD = this.r + o.r + 14;
      if (d > 0.1 && d < minD) { const k = (minD - d) / minD * 32 * dt * 8; this.vx += (dx / d) * k; this.vy += (dy / d) * k; }
    }
    let nx = U.clamp(this.x + this.vx * dt, scene.bounds.x0 + 16, scene.bounds.x1 - 16);
    let ny = U.clamp(this.y + this.vy * dt, scene.bounds.y0 + 16, scene.bounds.y1 - 16);
    if (scene.walls) {
      for (const w of scene.walls) {
        if (nx > w.x - this.r && nx < w.x + w.w + this.r && ny > w.y - this.r && ny < w.y + w.h + this.r) {
          nx = this.x; ny = this.y; this.vx *= -0.35; this.vy *= -0.35; break;
        }
      }
    }
    if (scene.collide) { const q = scene.collide(nx, ny, Math.min(this.r, 11)); nx = q[0]; ny = q[1]; }
    this.x = nx; this.y = ny;
    this.moveSp = Math.hypot(this.vx, this.vy);
    this.breathT = (this.breathT || 0) + dt;
    this.animT = (this.animT || 0) + dt * (this.moveSp > 8 ? Math.max(0.45, this.moveSp / Math.max(45, this.speed)) * 6.5 : 1.4);
    const targetFa = this.moveSp > 25 ? Math.atan2(this.vy, this.vx) : this.aggro ? a : this.fa;
    this.fa = Minion.turnToward(this.fa, targetFa, turnRate, dt);
    if (this.aggro && dist < this.r + p.r - 4) {
      const hitDmg = this.dashT > 0 ? (this.dashKind === 'leap' ? 14 : 13) : this.contactDmg;
      p.takeDamage(Math.round(hitDmg * this.dmgScale), scene, 'physical');
    }
  }
  // Lupo di Vetro: sceglie il frame dalla tavola (idle / pedinamento / balzo / viste frontali) in base alla direzione
  wolfPose(t) {
    const s = Math.sin(this.fa), c = Math.cos(this.fa), spd = Math.hypot(this.vx, this.vy);
    const prev = this.lastDir || 'side', h = 0.09;
    let dir;
    if (prev === 'down' && s > 0.75 - h) dir = 'down';
    else if (prev === 'fd' && s > 0.3 - h && s <= 0.75 + h) dir = 'fd';
    else if (prev === 'up' && s < -0.75 + h) dir = 'up';
    else if (prev === 'bd' && s < -0.3 + h && s >= -0.75 - h) dir = 'bd';
    else if (prev === 'side' && s <= 0.3 + h && s >= -0.3 - h) dir = 'side';
    else dir = s > 0.75 ? 'down' : s > 0.3 ? 'fd' : s < -0.75 ? 'up' : s < -0.3 ? 'bd' : 'side';
    this.lastDir = dir;
    let key, sc = 1;
    if (dir === 'down') { key = 'lupo_turn0'; sc = .68; } else if (dir === 'fd') { key = 'lupo_turn1'; sc = .68; }
    else if (dir === 'up') { key = 'lupo_turn4'; sc = .68; } else if (dir === 'bd') { key = 'lupo_turn3'; sc = .68; }
    else if (this.dashT > 0) key = 'lupo_lunge1';
    else if (spd > 20) key = 'lupo_stalk' + (Math.floor(this.animT || t * 5) % 2);
    else key = 'lupo_idle' + (Math.floor((this.breathT || t) * 2.2 + this.homeX) % 3);
    return { key, flip: c < 0, sc };
  }
  drawWolf(r, t) {
    const P = this.wolfPose(t), img = Assets.img(P.key); if (!img) return false;
    const h = img.height * this.r * 2.7 / 260 * P.sc, fy = this.y + this.r * 0.85;
    r.ellipse(this.x, fy, this.r * 1.1, this.r * 0.35, '#000', 0.5);
    r.spriteFit(img, this.x, fy, h, { flipX: P.flip });
    if (this.hit > 0) r.circle(this.x, fy - h / 2, this.r * 0.9, '#fff', 0.35);
    if (this.hp < this.maxHp) {
      if (window.GothicUI && GothicUI.enemyBar) GothicUI.enemyBar(r, this.x - 22, fy - h - 10, 44, 4, this.hp / this.maxHp, '#7fa6d6', false);
      else r.bar(this.x - 22, fy - h - 10, 44, 4, this.hp / this.maxHp, '#7fa6d6');
    }
    return true;
  }
  draw(r) {
    if (this.dead) return;
    const t = performance.now() / 1000;
    if (this.sprite === 'lupo' && this.drawWolf(r, t)) return;
    const spd = Math.hypot(this.vx, this.vy), moving = spd > 14;
    const bob = moving
      ? Math.sin((this.animT || t * 5) * 1.45) * 2.8
      : Math.sin((this.breathT || t) * 2.4 + this.homeX) * 1.6;
    const sway = Math.sin((this.breathT || t) * 3.2 + this.homeX * 0.3) * 2.8;
    const y = this.y + bob, g = r.g, R = this.r;
    const dir = Math.cos(this.fa) < 0 ? -1 : 1;
    const col = this.hit > 0 ? '#ffffff' : (this.color || '#c4233e');
    const dark = this.hit > 0 ? '#e8e8e8' : U.mix(this.color || '#c4233e', '#09050e', 0.78);
    const rim = this.hit > 0 ? '#ffffff' : U.mix(this.color || '#c4233e', '#f4ece0', 0.48);

    if (this.windT > 0 && this.windAct === 'sniper') {
      r.line(this.x, y, this.x + Math.cos(this.aimAng) * 360, y + Math.sin(this.aimAng) * 360, '#ff5252', 1.4, 0.5 + 0.3 * Math.sin(t * 20));
    }
    // Ombra a terra
    r.ellipse(this.x, this.y + R * 0.88, R * 0.96, R * 0.32, '#000', 0.54);
    // Anello di preparazione attacco
    if (this.windT > 0) {
      r.arc(this.x, y, R + 8 + Math.sin(t * 24) * 2, 0, Math.PI * 2, '#ff6f61', 0.65);
    }

    g.save();
    g.translate(this.x, y);
    g.lineJoin = 'round';
    g.lineCap = 'round';

    if (this.style === 'dash') {
      // Cavaliere / Sentinella corazzata dark fantasy: mantello lacero, elmo con visiera, spallacci e lama
      g.fillStyle = dark; g.strokeStyle = '#0d0710'; g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-R * 0.62, -R * 0.55); g.lineTo(R * 0.62, -R * 0.55);
      g.lineTo(R * 0.88 + sway, R * 0.95); g.lineTo(R * 0.25 + sway * 0.6, R * 0.72);
      g.lineTo(-R * 0.22 + sway * 0.5, R * 1.0); g.lineTo(-R * 0.9 + sway, R * 0.88);
      g.closePath(); g.fill(); g.stroke();
      // Torso a corazza
      const ag = g.createLinearGradient(-R * 0.55, -R * 0.6, R * 0.55, R * 0.5);
      ag.addColorStop(0, rim); ag.addColorStop(0.45, U.mix(col, '#201c28', 0.62)); ag.addColorStop(1, '#120d18');
      g.fillStyle = ag; g.strokeStyle = rim; g.lineWidth = 1.25;
      g.beginPath(); g.moveTo(-R * 0.56, -R * 0.52); g.lineTo(R * 0.56, -R * 0.52); g.lineTo(R * 0.36, R * 0.56); g.lineTo(-R * 0.36, R * 0.56); g.closePath();
      g.fill(); g.stroke();
      // Spallacci metallici
      g.fillStyle = U.mix(col, '#323442', 0.55);
      g.beginPath(); g.ellipse(-R * 0.58, -R * 0.42, R * 0.28, R * 0.22, -0.35, 0, 6.2832); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(R * 0.58, -R * 0.42, R * 0.28, R * 0.22, 0.35, 0, 6.2832); g.fill(); g.stroke();
      // Elmo gotico con visiera luminosa
      g.fillStyle = '#181420'; g.strokeStyle = rim;
      g.beginPath(); g.moveTo(0, -R * 1.26); g.lineTo(R * 0.4, -R * 0.92); g.lineTo(R * 0.34, -R * 0.45); g.lineTo(0, -R * 0.34); g.lineTo(-R * 0.34, -R * 0.45); g.lineTo(-R * 0.4, -R * 0.92); g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 7;
      g.fillRect(-R * 0.2, -R * 0.82, R * 0.14, 2.6); g.fillRect(R * 0.06, -R * 0.82, R * 0.14, 2.6);
      g.shadowBlur = 0;
      // Lama orientata
      g.save(); g.rotate(this.fa + (this.windT > 0 ? -0.8 * dir : 0));
      g.fillStyle = rim; g.strokeStyle = '#120a16'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(R * 0.3, -2.2); g.lineTo(R * 1.48, 0); g.lineTo(R * 0.3, 2.2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = col; g.fillRect(R * 0.18, -5.5, 3, 11);
      g.restore();
    } else if (this.style === 'leap') {
      // Predatore / Ombra / Lancia: figura ricurva con criniera di spine, coda/mantello e occhi incandescenti
      g.fillStyle = dark; g.strokeStyle = col; g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(-R * 0.85 * dir, R * 0.2 + sway * 0.4);
      g.quadraticCurveTo(-R * 0.35 * dir, -R * 1.05, R * 0.45 * dir, -R * 0.65);
      g.lineTo(R * 0.88 * dir, -R * 0.18);
      g.lineTo(R * 0.55 * dir, R * 0.68);
      g.lineTo(R * 0.1 * dir, R * 0.34);
      g.lineTo(-R * 0.42 * dir, R * 0.78);
      g.closePath(); g.fill(); g.stroke();
      // Spine dorsali / corna
      g.fillStyle = '#0f0915'; g.strokeStyle = rim; g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(-R * 0.1 * dir, -R * 0.78); g.lineTo(-R * 0.38 * dir, -R * 1.25); g.lineTo(R * 0.12 * dir, -R * 0.88);
      g.lineTo(R * 0.22 * dir, -R * 1.22); g.lineTo(R * 0.38 * dir, -R * 0.68);
      g.fill(); g.stroke();
      // Artigli / punta di lancia in avanti
      g.strokeStyle = rim; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(R * 0.42 * dir, 0); g.lineTo(R * 1.18 * dir, -R * 0.12);
      g.moveTo(R * 0.42 * dir, R * 0.24); g.lineTo(R * 1.08 * dir, R * 0.36); g.stroke();
      // Occhi accesi
      g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 9;
      g.beginPath(); g.arc(R * 0.36 * dir, -R * 0.45, 2.8, 0, 6.2832); g.fill();
      g.shadowBlur = 0;
    } else if (this.style === 'sniper') {
      // Cacciatore / Balestriere incappucciato con arco teso verso aimAng
      g.fillStyle = dark; g.strokeStyle = '#120a16'; g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(0, -R * 1.22); g.lineTo(R * 0.56, -R * 0.38); g.lineTo(R * 0.74 + sway * 0.6, R * 0.9);
      g.lineTo(0, R * 0.68); g.lineTo(-R * 0.74 + sway * 0.6, R * 0.9); g.lineTo(-R * 0.56, -R * 0.38);
      g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = rim; g.lineWidth = 1.1; g.stroke();
      // Viso d'ombra sotto il cappuccio
      g.fillStyle = '#07040a'; g.beginPath(); g.ellipse(0, -R * 0.64, R * 0.26, R * 0.3, 0, 0, 6.2832); g.fill();
      g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 8;
      g.fillRect(-R * 0.14, -R * 0.68, 3.2, 2.2); g.fillRect(R * 0.06, -R * 0.68, 3.2, 2.2);
      g.shadowBlur = 0;
      // Arco / Balestra orientata verso il bersaglio
      g.save(); g.rotate(this.windT > 0 ? this.aimAng : this.fa);
      g.strokeStyle = '#bfa074'; g.lineWidth = 2.4;
      g.beginPath(); g.arc(R * 0.48, 0, R * 0.68, -1.05, 1.05); g.stroke();
      g.strokeStyle = rim; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(R * 0.82, -R * 0.58); g.lineTo(this.windT > 0 ? R * 0.25 : R * 0.76, 0); g.lineTo(R * 0.82, R * 0.58); g.stroke();
      if (this.windT > 0) {
        g.fillStyle = '#ff6b6b'; g.shadowColor = '#ff5252'; g.shadowBlur = 10;
        g.beginPath(); g.moveTo(R * 1.4, 0); g.lineTo(R * 0.9, -3); g.lineTo(R * 0.9, 3); g.closePath(); g.fill();
        g.shadowBlur = 0;
      }
      g.restore();
    } else if (this.style === 'blink') {
      // Negromante / Spettro arcano levitante con tunica lacera, bastone e glifo orbitante
      const aura = 0.18 + 0.12 * Math.sin(t * 5 + this.homeX);
      g.fillStyle = col; g.globalAlpha = aura;
      g.beginPath(); g.arc(0, -R * 0.1, R * 1.32, 0, 6.2832); g.fill();
      g.globalAlpha = 1;
      g.fillStyle = dark; g.strokeStyle = col; g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(0, -R * 1.3); g.lineTo(R * 0.54, -R * 0.52);
      g.lineTo(R * 0.72 + sway * 0.8, R * 0.68); g.lineTo(R * 0.26, R * 0.42);
      g.lineTo(0, R * 0.92 + sway * 0.3); g.lineTo(-R * 0.26, R * 0.42);
      g.lineTo(-R * 0.72 + sway * 0.8, R * 0.68); g.lineTo(-R * 0.54, -R * 0.52);
      g.closePath(); g.fill(); g.stroke();
      // Maschera spettrale / terzo occhio
      g.fillStyle = '#09040e'; g.beginPath(); g.ellipse(0, -R * 0.66, R * 0.24, R * 0.32, 0, 0, 6.2832); g.fill();
      g.fillStyle = rim; g.shadowColor = col; g.shadowBlur = 10;
      g.beginPath(); g.arc(0, -R * 0.66, 3.2, 0, 6.2832); g.fill();
      // Orb runico fluttuante
      const ox = Math.cos(t * 3.4 + this.homeX) * (R * 0.95), oy = -R * 0.35 + Math.sin(t * 4.2 + this.homeX) * 5;
      g.fillStyle = col; g.beginPath(); g.arc(ox, oy, 4.2, 0, 6.2832); g.fill();
      g.shadowBlur = 0;
    } else {
      // Guardiano / Spettro d'Ossa ('ring' / 'fan'): corona di punte, armatura ampia e nucleo pulsante
      g.fillStyle = dark; g.strokeStyle = rim; g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(0, -R * 1.18); g.lineTo(R * 0.78, -R * 0.42); g.lineTo(R * 0.66, R * 0.78);
      g.lineTo(0, R * 0.94); g.lineTo(-R * 0.66, R * 0.78); g.lineTo(-R * 0.78, -R * 0.42);
      g.closePath(); g.fill(); g.stroke();
      // Corona / aureola gotica
      g.strokeStyle = col; g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-R * 0.48, -R * 0.78); g.lineTo(-R * 0.32, -R * 1.24); g.lineTo(0, -R * 0.92); g.lineTo(R * 0.32, -R * 1.24); g.lineTo(R * 0.48, -R * 0.78);
      g.stroke();
      // Nucleo d'energia al petto
      g.fillStyle = '#090512'; g.beginPath(); g.arc(0, -R * 0.06, R * 0.34, 0, 6.2832); g.fill();
      g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(0, -R * 0.32); g.lineTo(R * 0.22, -R * 0.06); g.lineTo(0, R * 0.2); g.lineTo(-R * 0.22, -R * 0.06); g.closePath(); g.fill();
      g.shadowBlur = 0;
    }
    g.restore();

    if (AsciiFX.enabled) {
      const orbN = (this.style === 'ring' || this.style === 'sniper') ? 4 : 3;
      for (let k = 0; k < orbN; k++) {
        const ang = t * (this.style === 'ring' ? -2.8 : 2.5) + k * 2 * Math.PI / orbN;
        r.text('·', this.x + Math.cos(ang) * (R + 7), this.y + Math.sin(ang) * (R + 7), { size: 12, align: 'center', baseline: 'middle', color: this.color, alpha: 0.72 });
      }
    }
    if (this.hp < this.maxHp) {
      if (window.GothicUI && GothicUI.enemyBar) GothicUI.enemyBar(r, this.x - 18, this.y - R - 20, 36, 4, this.hp / this.maxHp, this.color, false);
      else r.bar(this.x - 18, this.y - R - 20, 36, 4, this.hp / this.maxHp, this.color);
    }
    r.text(`Lv.${this.lv}`, this.x, this.y - R - 27, { size: 8.5, align: 'center', color: '#e7c982', alpha: 0.85 });
    this.drawAwareness(r);
  }
}

class WorldScene extends ArenaScene {
  constructor(game, zoneId = 'santuario', sx, sy, options = {}) {
    super(game);
    this.zoneId = zoneId;
    this.Z = WORLD_ZONES[zoneId];
    if (window.Preload) Preload.tryBg(zoneId);   // zone senza fondale precaricato: si prova ora (una volta sola)
    this.trialSoul = null;
    this.syncTrialUnlock();
    this.biomeKey = this.Z.biome;
    if (this.Z.bossKey === 'final') this.biomeKey = 'final_' + game.soul.ending;
    this.bounds = { x0: 24, y0: 24, x1: this.Z.w - 24, y1: this.Z.h - 24 };
    this.player.x = sx ?? this.Z.bonfire.x;
    this.player.y = sy ?? (this.Z.bonfire.y + 65);
    this.player.zoom = this.Z.playerScale || 1; this.player.r = 12 * this.player.zoom; // scala locale (es. Reame dello Specchio): sprite e hitbox insieme
    this.cam.x = U.clamp(this.player.x - U.W / 2, 0, Math.max(0, this.Z.w - U.W));
    this.cam.y = U.clamp(this.player.y - U.H / 2, 0, Math.max(0, this.Z.h - U.H));

    game.currentZone = zoneId;
    game.visited.add(zoneId);
    this.accent = (AsciiFX.BIOMES[this.biomeKey] || AsciiFX.BIOMES.hub).glyphColor;

    this.props = this.Z.props || [];
    this.art = !!this.Z.art;
    this.obstacles = [...this.props.filter(p => p.solid), ...(this.Z.blocks || [])];
    this.dbg = false;
    this.awaken = null; // animazione di risveglio del Monumento (solo la prima volta)
    if (this.art) { this.amb = new AsciiFX.Ambient(this); this.fx.layers.push(this.amb); }
    // Alberi che rifioriscono quando il Monumento viene risvegliato.
    this.canopies = window.Canopy ? [].concat(this.Z.canopy ? [this.Z.canopy] : [], this.Z.canopies || []).map(c => new Canopy(this, c)) : [];
    // Acqua, nebbia e prati reagiscono allo stato persistente del Monumento (EnvFX.js).
    this.waterFx = window.EnvFX && this.Z.water ? EnvFX.makeWater(this.Z.water) : [];
    this.fogFx = window.EnvFX && this.Z.fog ? EnvFX.makeFog(this, this.Z.fog) : null;
    this.meadow = window.EnvFX && this.Z.grass ? EnvFX.makeMeadow(this, this.Z.grass) : null;
    if (window.GardenFX) GardenFX.make(this); // atmosfera dei Giardini di Vetro (acqua, pulviscolo, cristalli, portali)
    if (window.AtmosphereFX) AtmosphereFX.make(this); // atmosfera viva & purificazione dinamica per tutte le 32 aree
    if (zoneId === 'santuario' && window.SanctuaryAwakenFX) SanctuaryAwakenFX.preload();
    if (window.FogGateFX) FogGateFX.make(this); // barriere di nebbia magica per ingressi boss
    this.walls = [...(this.Z.walls || [])];
    this.chests = this.Z.chests || [];
    this.exits = this.Z.exits || [];
    this.portal = this.Z.portal || null;
    this.shrine = this.Z.shrine || null;
    this.bonfire = this.Z.bonfire && !this.Z.bonfire.hidden ? this.Z.bonfire : null;
    this.checkpointObj = window.Checkpoints ? Checkpoints.forZone(zoneId) : null;
    this.boss = null;
    this.arenaBounds = null;
    this.fightStarted = false;
    this.ambientFogAlpha = 1;
    this.bossIntro = null;
    this.fightEnd = 0;
    this.fightReward = 0;
    this.trialResultTier = 0;
    this.deathFxDone = false;
    this.trialActive = false;
    this.trialTier = 0;
    this.trialOffer = false;
    this.trialSel = 0;
    this.invScroll = 0;
    this.uiAnim = 0;
    this.respawnFade = options.respawnFade || 0;
    this.wake = options.awakening ? { elapsed: 0, duration: 4.1, musicStarted: false, overlay: null } : null;

    this.bonfireMenu = false; this.shrineMenu = false; this.shrineTab = 'stats'; this.shrineSel = 0; this.monumentAnimT = 0;
    this.checkpointMenu = false; this.checkpointSel = 0; this.checkpointView = 'main'; this.checkpointTravelSel = 0; this.checkpointAnim = null; this.checkpointRest = null;
    this.modalFadeT = 1; this._lastModalKey = '';
    this.inv = false; this.invSel = 0; this.invTab = 'items';
    this.mapOpen = false; this.mapSel = zoneId;
    // Titolo dell'area (stile Dark Souls): compare entrando in una nuova area o all'avvio/caricamento/respawn esplicito
    this.area = areaOf(zoneId); this.areaT = (options.showAreaTitle || options.awakening || game.lastArea !== this.area.id) ? 0 : -1; game.lastArea = this.area.id;
    this.bannerT = 0; this.toast = ''; this.toastT = 0; this.lorePanel = null;

    // Salvataggi vecchi: se il punto di arrivo cade dentro un muro/ostacolo o sul checkpoint, sposta al punto sicuro
    if (this.art && this.blockedAt(this.player.x, this.player.y)) {
      if (this.checkpointObj) { this.player.x = this.checkpointObj.rx; this.player.y = this.checkpointObj.ry; }
      else { this.player.x = this.Z.bonfire.x; this.player.y = this.Z.bonfire.y + 65; }
      this.cam.x = U.clamp(this.player.x - U.W / 2, 0, Math.max(0, this.Z.w - U.W));
      this.cam.y = U.clamp(this.player.y - U.H / 2, 0, Math.max(0, this.Z.h - U.H));
    }
    if (window.Checkpoints) Checkpoints.ensureState(game);
    this.spawnEnemies();
    if (window.AudioFX && !this.wake) AudioFX.setMusic(this.zoneMusic());
    Save.write(game);
    if (this.wake) {
      const stale = document.getElementById('awakening');
      if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
      const overlay = this.wake.overlay = document.createElement('div');
      overlay.id = 'awakening';
      overlay.setAttribute('aria-hidden', 'true');
      document.getElementById('wrap').appendChild(overlay);
    }
  }

  draw(r) {
    super.draw(r);
    if (!this.wake) return;
    const { elapsed, duration, overlay } = this.wake;
    const hold = 1.25, reveal = U.clamp((elapsed - hold) / (duration - hold), 0, 1);
    const eased = reveal * reveal * (3 - 2 * reveal);
    const aperture = eased * 78;
    overlay.style.background = reveal <= 0
      ? '#000'
      : `radial-gradient(ellipse ${aperture}% ${Math.max(3, aperture * 0.72)}% at 50% 50%, transparent 58%, rgba(0,0,0,${0.18 * (1 - eased)}) 82%, rgba(0,0,0,${0.94 * (1 - eased)}) 100%)`;
    overlay.style.backdropFilter = `blur(${(1 - eased) * 5}px)`;
    overlay.style.webkitBackdropFilter = overlay.style.backdropFilter;
    overlay.style.opacity = String(1 - eased);
  }

  finishWake() {
    if (!this.wake) return;
    if (!this.wake.musicStarted && window.AudioFX) {
      this.wake.musicStarted = true;
      AudioFX.setMusic(this.zoneMusic());
    }
    if (this.wake.overlay && this.wake.overlay.parentNode) this.wake.overlay.parentNode.removeChild(this.wake.overlay);
    this.wake = null;
  }

  onExit() {
    this.finishWake();
  }

  // Grande titolo dell'area in alto: sfuma dentro, resta, sfuma fuori; le lettere si allargano piano piano
  drawAreaTitle(r) {
    const T = this.areaT, IN0 = 0.5, IN1 = 2.2, OUT0 = 5.2, OUT1 = 7.2;
    if (T < 0 || T > OUT1) return;
    const a = T < IN0 ? 0 : T < IN1 ? (T - IN0) / (IN1 - IN0) : T < OUT0 ? 1 : 1 - (T - OUT0) / (OUT1 - OUT0);
    if (a <= 0) return;
    const g = r.g, name = this.area.name.toUpperCase(), cy = 142, k = Math.min(1, T / OUT1);
    const font = s => `400 ${s}px "Trajan Pro","Cinzel","Palatino Linotype","Book Antiqua",Georgia,serif`;
    let size = 46; const spEm = 0.12 + 0.10 * k;
    const width = s => { g.font = font(s); let w = 0; for (const ch of name) w += g.measureText(ch).width + s * spEm; return w - s * spEm; };
    while (size > 22 && width(size) > 840) size -= 2;
    const w = width(size);
    g.save();
    const band = g.createLinearGradient(0, cy - 62, 0, cy + 62);
    band.addColorStop(0, 'rgba(0,0,0,0)'); band.addColorStop(0.5, `rgba(0,0,0,${0.55 * a})`); band.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = band; g.fillRect(0, cy - 62, 960, 124);
    g.font = font(size); g.textBaseline = 'middle'; g.textAlign = 'left';
    g.globalAlpha = a; g.fillStyle = '#efe6d2'; g.shadowColor = 'rgba(255,214,150,0.65)'; g.shadowBlur = 16;
    let x = 480 - w / 2;
    for (const ch of name) { g.fillText(ch, x, cy); x += g.measureText(ch).width + size * spEm; }
    g.shadowBlur = 0;
    const ln = g.createLinearGradient(480 - 230, 0, 480 + 230, 0);
    ln.addColorStop(0, 'rgba(191,174,142,0)'); ln.addColorStop(0.5, 'rgba(230,214,180,0.85)'); ln.addColorStop(1, 'rgba(191,174,142,0)');
    g.fillStyle = ln; g.fillRect(480 - 230, cy + size * 0.62, 460, 1.5);
    g.fillStyle = '#e7c982';
    const dy = cy + size * 0.62 + 0.75;
    g.beginPath(); g.moveTo(480, dy - 4); g.lineTo(485, dy); g.lineTo(480, dy + 4); g.lineTo(475, dy); g.closePath(); g.fill();
    g.restore();
  }

  // Musica di sottofondo della zona (fuori dal combattimento col boss)
  zoneMusic() {
    if (this.zoneId === 'santuario') return 'hub';
    if (this.zoneId === 'tut_1' || this.zoneId === 'tut_2' || this.zoneId === 'tut_3' || /^foresta_[123]$/.test(this.zoneId)) return 'tutorial'; // il Bosco Spoglio continua la musica del Sentiero
    if (typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(this.zoneId) >= 0) return 'glass';
    return 'explore';
  }

  mapZoneIds() {
    const inGlassPalace = typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(this.zoneId) >= 0;
    return inGlassPalace
      ? ['santuario', ...PALAZZO_ZONE_IDS]
      : Object.keys(WORLD_ZONES).filter(id => !PALAZZO_ZONE_IDS || PALAZZO_ZONE_IDS.indexOf(id) < 0);
  }

  mapPosition(id) {
    const inGlassPalace = typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(this.zoneId) >= 0;
    const [x, y] = inGlassPalace && PALAZZO_MAP_POSITIONS[id]
      ? PALAZZO_MAP_POSITIONS[id]
      : [WORLD_ZONES[id].mapX, WORLD_ZONES[id].mapY];
    return AsciiFX.mapPoint(x, y);
  }

  collide(x, y, r) {
    let q = this.Z.col && (!this.fightStarted || this.Z.col.fight) ? Collide.resolve(this.Z.col, x, y, r) : [x, y];
    const cp = this.checkpointObj;
    if (cp && cp.r > 0 && !cp.isMonument) {
      const dx = q[0] - cp.x, dy = q[1] - cp.y, d = Math.hypot(dx, dy), minD = cp.r + (r || 0);
      if (d < minD) {
        const nx = d > 0.001 ? dx / d : 0, ny = d > 0.001 ? dy / d : 1;
        q = [cp.x + nx * minD, cp.y + ny * minD];
      }
    }
    if (window.PassageFX) q = PassageFX.collideBlocked(this, q[0], q[1], r || 0);
    return q;
  }

  blockedAt(x, y, pad = 14) {
    const cp = this.checkpointObj;
    if (cp && cp.r > 0 && !cp.isMonument && Math.hypot(x - cp.x, y - cp.y) < cp.r + pad) return true;
    if (this.Z.col) { const q = Collide.resolve(this.Z.col, x, y, 11); return Math.hypot(q[0] - x, q[1] - y) > 2; }
    for (const w of this.walls) if (x > w.x - pad && x < w.x + w.w + pad && y > w.y - pad && y < w.y + w.h + pad) return true;
    for (const o of this.obstacles) if (Math.hypot(x - o.x, y - o.y) < o.r + pad) return true;
    return false;
  }

  spawnEnemies() {
    this.aiCoord = { melee: new Map(), ranged: new Map(), slots: new Map(), t: 0 };
    const ng = window.BossChallenge ? BossChallenge.globalScaling(this.game) : { hpMult: 1, dmgMult: 1, essenceMult: 1 };
    this.enemies = (this.Z.enemies || []).map(e => {
      const m = new Minion(e.x, e.y, e, this.player ? this.player.level : 1);
      if (ng.hpMult !== 1) {
        m.maxHp = Math.round(m.maxHp * ng.hpMult); m.hp = m.maxHp;
        m.dmgScale *= ng.dmgMult;
        m.soulDrop = Math.round(m.soulDrop * ng.essenceMult);
      }
      return m;
    });
  }

  updateEnemyCoordination(dt) {
    const coord = Minion.ensureCoord(this);
    coord.t += dt;
    const now = this.t || 0;
    for (const [k, exp] of coord.melee.entries()) if (k.dead || k.dying || exp <= now) coord.melee.delete(k);
    for (const [k, exp] of coord.ranged.entries()) if (k.dead || k.dying || exp <= now) coord.ranged.delete(k);
    coord.slots.clear();
    const meleeActive = (this.enemies || []).filter(e => !e.dead && !e.dying && e.aggro &&
      ['wolf', 'rose_wolf', 'woodman', 'warrior', 'rose_knight', 'dash', 'leap'].includes(e.style));
    meleeActive.sort((a, b) => U.dist(a, this.player) - U.dist(b, this.player));
    const n = meleeActive.length;
    if (n > 1) {
      meleeActive.forEach((m, idx) => {
        // Distribuisce gli angoli di fiancheggiamento attorno al giocatore (-1.1..+1.1 rad)
        const off = ((idx - (n - 1) / 2) / Math.max(1, n - 1)) * 1.65;
        coord.slots.set(m, off);
      });
    }
  }

  get bossDefId() {
    if (!this.Z.bossKey) return null;
    return this.Z.bossKey === 'final' ? 'final' : this.Z.bossKey;
  }

  get bossAliveHere() {
    return this.Z.bossKey && !this.game.defeated.has(this.bossDefId);
  }

  // Altare della zona: restituisce solo eventuali falò reali della mappa (l'Altare della Rosa è stato rimosso)
  get activeAltar() {
    return this.bonfire || null;
  }

  get trialAvailable() {
    if (!this.Z.bossKey || !this.trialSoul || this.boss || this.trialActive) return false;
    return window.BossChallenge
      ? BossChallenge.isUnlockedInZone(this.game, this.Z)
      : (this.zoneId === 'tut_3' && this.game.defeated.has('tut_boss') && !!this.game.tutBossTrialUnlocked);
  }

  syncTrialUnlock() {
    const g = this.game;
    let unlocked = false;
    if (window.BossChallenge) {
      BossChallenge.ensureState(g);
      if (g.defeated.has('tut_boss') && g.crystalAwake && !g.activatedBossAltars.has('tut_boss')) {
        BossChallenge.activateAltar(g, 'tut_boss');
        unlocked = true;
      }
      if (BossChallenge.isUnlockedInZone(g, this.Z)) {
        const pos = BossChallenge.soulPosForZone(this.Z);
        if (!this.trialSoul && pos) this.trialSoul = { id: this.bossDefId + '_remembrance_soul', bossId: this.bossDefId, x: pos.x, y: pos.y };
      } else {
        this.trialSoul = null;
      }
      return unlocked;
    }
    unlocked = g.defeated.has('tut_boss') && g.crystalAwake && !g.tutBossTrialUnlocked;
    if (unlocked) g.tutBossTrialUnlocked = true;
    if (this.Z.trialSoul && g.defeated.has('tut_boss') && g.tutBossTrialUnlocked) {
      if (!this.trialSoul) this.trialSoul = { id: 'tut_boss_trial_soul', x: this.Z.trialSoul.x, y: this.Z.trialSoul.y };
    } else this.trialSoul = null;
    return unlocked;
  }

  get bonfireLit() {
    const alt = this.activeAltar;
    if (!alt) return false;
    if (alt.requiresBoss && !this.game.defeated.has(alt.requiresBoss)) return false;
    return this.game.litBonfires.has(this.zoneId) || !alt.requiresBoss;
  }

  exitUnlocked(ex) {
    const g = this.game;
    if (this.trialActive) return false;
    if (window.PassageFX && PassageFX.isDemoLocked(ex)) return false;
    const bossCount = ['rabbia', 'paura', 'invidia', 'avidita'].filter(k => g.defeated.has(k)).length;
    if (ex.reqBosses && bossCount < ex.reqBosses) return false;
    if (ex.reqBossKey && !g.defeated.has(ex.reqBossKey)) return false;
    if (ex.shortcutId && !g.shortcuts.has(ex.shortcutId) && ex.side === 'locked') return false;
    return true;
  }

  notify(msg, dur = 3.2) { this.toast = msg; this.toastT = dur; }

  startBossFight(challengeLevel = 0) {
    const challenge = challengeLevel > 0;
    if (this.fightStarted || (challenge ? !this.trialAvailable : !this.bossAliveHere)) return;
    this.trialOffer = false;
    this.fightStarted = true;
    const bossId = this.bossDefId;
    if (window.Awaken && this.Z.bossKey === 'regina_rose' && !challenge) Awaken.image(this.zoneId);
    const actualKey = this.Z.bossKey === 'final' ? 'final_' + this.game.soul.ending : this.Z.bossKey;
    this.boss = new BOSS_CLASSES[actualKey]();
    this.trialActive = challenge;
    this.trialTier = challenge ? Math.max(1, Math.floor(challengeLevel)) : 0;
    this.fightEnd = 0; this.fightReward = 0; this.trialResultTier = 0; this.deathFxDone = false;
    if (window.BossChallenge) {
      BossChallenge.applyToBoss(this.boss, this.game, bossId, challenge, challenge ? this.trialTier : null);
    } else if (challenge) {
      const tier = this.trialTier;
      this.boss.maxHp = Math.round(this.boss.maxHp * (1 + 0.2 * tier));
      this.boss.hp = this.boss.maxHp;
      this.boss.power *= (1 + tier * 0.1);
      this.boss.challengeLevel = tier;
    }
    if (challenge) {
      const start = window.BossChallenge ? BossChallenge.startPosForZone(this.Z, { x: this.player.x, y: this.player.y }) : this.Z.trialStart;
      if (start) { this.player.x = start.x; this.player.y = start.y; }
    }
    this.boss.x = this.Z.bossSpawn.x; this.boss.y = this.Z.bossSpawn.y;
    this.boss.scene = this;
    this.arenaBounds = this.Z.arenaBounds;
    this.bounds = { ...this.arenaBounds };
    this.player.x = U.clamp(this.player.x, this.bounds.x0 + 24, this.bounds.x1 - 24);
    this.player.y = U.clamp(this.player.y, this.bounds.y0 + 24, this.bounds.y1 - 24);
    this.enemies = []; // libera l'arena
    if (this.fogGate) this.fogGate.triggerCross(this.player.x, this.player.y);

    // Introduzione cinematografica unica per ogni boss (versione abbreviata se già incontrato o in Rimembranza)
    const g = this.game;
    const seen = g.seenBossIntros && g.seenBossIntros.has(bossId);
    const shortIntro = challenge || seen;
    if (g.seenBossIntros) g.seenBossIntros.add(bossId);
    const startY = this.boss.tutorial || challenge ? this.Z.bossSpawn.y : Math.max(this.arenaBounds.y0 + 36, this.Z.bossSpawn.y - (shortIntro ? 28 : 68));
    this.boss.y = startY;
    this.boss.introAlpha = 0.08;
    this.boss.introScale = 0.88;
    if (this.boss.tutorial) {
      this.boss.introPose = shortIntro ? 0.35 : 0;
      this.boss.introSwordLift = shortIntro ? 0.35 : 0;
      this.boss.introHeadLift = shortIntro ? 0.45 : 0;
    }
    const introStyles = {
      tut_boss:         { dur: shortIntro ? 1.55 : 4.2, sub: 'Il ferro si ridesta. La soglia non verrà oltrepassata.', fx: 'iron' },
      regina_rose:      { dur: shortIntro ? 1.5 : 3.2,  sub: 'Petali di sangue si raccolgono attorno alla corona.', fx: 'rose' },
      rabbia:           { dur: shortIntro ? 1.45 : 2.9, sub: 'Dalle braci ardenti emerge la collera antica.', fx: 'ember' },
      paura:            { dur: shortIntro ? 1.45 : 2.9, sub: 'Le ombre convergono: lo sguardo insonne si apre.', fx: 'shadow' },
      invidia:          { dur: shortIntro ? 1.45 : 2.9, sub: 'Spine e radici si intrecciano nell’oscurità.', fx: 'thorn' },
      avidita:          { dur: shortIntro ? 1.45 : 2.9, sub: 'L’oro sepolto trema al risveglio del suo signore.', fx: 'gold' },
      druida_corazzato: { dur: shortIntro ? 1.45 : 2.9, sub: 'La selva antica solleva la propria corazza.', fx: 'leaf' },
      final_dark:       { dur: shortIntro ? 1.6 : 3.4,  sub: 'La tua corruzione prende forma nel vuoto.', fx: 'abyss' },
      final_light:      { dur: shortIntro ? 1.6 : 3.4,  sub: 'La luce accecante pretende l’ultimo giudizio.', fx: 'light' },
      final_balance:    { dur: shortIntro ? 1.6 : 3.4,  sub: 'Crepuscolo e radici si fronteggiano in equilibrio.', fx: 'twilight' }
    };
    const st = introStyles[actualKey] || { dur: shortIntro ? 1.4 : 2.6, sub: this.boss.emotion || '', fx: 'iron' };
    const focusX = (this.player.x + this.Z.bossSpawn.x) / 2, focusY = (this.player.y + this.Z.bossSpawn.y) / 2;
    this.bossIntro = {
      elapsed: 0, duration: st.dur, style: st.fx, sub: st.sub, key: actualKey,
      fromY: startY, toY: this.Z.bossSpawn.y,
      fromCam: { x: this.cam.x, y: this.cam.y },
      toCam: {
        x: U.clamp(focusX - U.W / 2, 0, Math.max(0, this.Z.w - U.W)),
        y: U.clamp(focusY - U.H / 2, 0, Math.max(0, this.Z.h - U.H))
      },
      sounds: { reveal: false, wake: false },
      boss: this.boss,
      trial: challenge,
      short: shortIntro,
      fxTimer: 0
    };
    this.bossIntroT = this.bossIntro.duration;
    if (window.AudioFX) AudioFX.setMusic(this.Z.bossKey === 'tut_boss' ? 'tutboss' : this.Z.bossKey === 'regina_rose' ? 'glassboss' : 'boss', { keepBg: true });
  }

  get bossBattleActive() {
    return !!(this.fightStarted || this.bossIntro || (this.boss && !this.boss.dead));
  }

  update(dt) {
    if (this.uiFlash && this.uiFlash.t > 0) this.uiFlash.t = Math.max(0, this.uiFlash.t - dt);
    const fogTarget = this.bossBattleActive ? 0 : 1;
    const fogRate = fogTarget === 0 ? 4.0 : 0.9;
    this.ambientFogAlpha = this.ambientFogAlpha + (fogTarget - this.ambientFogAlpha) * Math.min(1, dt * fogRate);
    if (Math.abs(this.ambientFogAlpha - fogTarget) < 0.008) this.ambientFogAlpha = fogTarget;
    if (window.PetalFX) PetalFX.update(this, dt);
    if (window.GardenFX) GardenFX.update(this, dt);
    if (window.AtmosphereFX) AtmosphereFX.update(this, dt);
    if (window.FogGateFX) FogGateFX.update(this, dt);
    const i = this.game.input, p = this.player, g = this.game;
    if (this.wake) {
      this.wake.elapsed = Math.min(this.wake.elapsed + dt, this.wake.duration);
      if (!this.wake.musicStarted && this.wake.elapsed >= 1.55) {
        this.wake.musicStarted = true;
        if (window.AudioFX) AudioFX.setMusic(this.zoneMusic());
      }
      if (this.wake.elapsed >= 1.85 && this.areaT >= 0) this.areaT += dt;
      if (this.wake.elapsed >= this.wake.duration) this.finishWake();
      return;
    }
    if (this.bossIntro) {
      const intro = this.bossIntro, b = intro.boss, t = intro.elapsed = Math.min(intro.duration, intro.elapsed + dt);
      const u = U.clamp(t / Math.max(0.01, intro.duration), 0, 1);
      const ease = 1 - Math.pow(1 - Math.min(1, u / 0.72), 3);
      b.y = intro.fromY + (intro.toY - intro.fromY) * ease;
      b.introAlpha = U.clamp(u / (intro.short ? 0.45 : 0.52), 0, 1);
      b.introScale = 0.88 + 0.12 * ease;
      if (b.tutorial) {
        b.introHeadLift = U.clamp((u - 0.16) / 0.3, 0, 1);
        b.introPose = U.clamp((u - 0.28) / 0.42, 0, 1);
        b.introSwordLift = U.clamp((u - 0.42) / 0.38, 0, 1);
      }
      if (!intro.sounds.reveal && u >= 0.08) {
        intro.sounds.reveal = true;
        if (window.AudioFX) AudioFX.play('boss_reveal');
      }
      if (!intro.sounds.wake && u >= 0.52) {
        intro.sounds.wake = true;
        this.shake = Math.max(this.shake || 0, b.tutorial ? 7 : 5);
        if (this.fx) {
          const glyphs = intro.style === 'rose' ? ['❀', '*', '+', '·'] : intro.style === 'ember' ? ['^', '*', '#', '!']
            : intro.style === 'gold' ? ['✦', '$', '*', '+'] : intro.style === 'thorn' ? ['/', '\\', '*', '+'] : ['#', '*', '+', '!'];
          this.fx.ring(b.x, b.y, b.r * 3.0, glyphs, b.color, 0.7, 28);
          this.fx.burst(b.x, b.y, 24, glyphs, b.color, 155, 16, 0.85);
        }
      }
      intro.fxTimer -= dt;
      if (intro.fxTimer <= 0 && this.fx && u < 0.85) {
        intro.fxTimer = 0.07;
        const a = Math.random() * 6.283, rad = 32 + (1 - u) * 76;
        const sym = intro.style === 'rose' ? '❀' : intro.style === 'light' ? '✦' : intro.style === 'ember' ? '^' : '·';
        this.fx.spawn(b.x + Math.cos(a) * rad, b.y - 12 + Math.sin(a) * rad * 0.65, -Math.cos(a) * 45, -Math.sin(a) * 30 - 14, sym, b.color, 15, 0.55);
      }
      const camEase = 1 - Math.pow(1 - U.clamp(t / Math.min(1.2, intro.duration * 0.7), 0, 1), 3);
      this.cam.x = intro.fromCam.x + (intro.toCam.x - intro.fromCam.x) * camEase;
      this.cam.y = intro.fromCam.y + (intro.toCam.y - intro.fromCam.y) * camEase;
      b.attackAngle = U.ang(b, p);
      this.bossIntroT = Math.max(0, intro.duration - t);
      if (t >= intro.duration) {
        b.introAlpha = 1; b.introScale = 1;
        if (b.tutorial) { b.introPose = 1; b.introHeadLift = 1; b.introSwordLift = 1; }
        this.bossIntro = null; this.bossIntroT = 0;
      }
      return;
    }
    this.bannerT = Math.max(0, this.bannerT - dt);
    if (this.areaT >= 0) this.areaT += dt;
    this.toastT = Math.max(0, this.toastT - dt);
    this.respawnFade = Math.max(0, (this.respawnFade || 0) - dt);
    this.monumentAnimT = Math.max(0, this.monumentAnimT - dt);
    const activeModalKey = this.lorePanel ? 'lore'
      : this.shrineMenu ? 'shrine'
        : this.checkpointMenu ? ('cp_' + (this.checkpointView || 'main'))
          : this.bonfireMenu ? 'bonfire'
            : this.inv ? 'inv'
              : this.mapOpen ? 'map'
                : this.trialOffer ? 'trial' : '';
    if (activeModalKey !== this._lastModalKey) {
      this._lastModalKey = activeModalKey;
      this.modalFadeT = activeModalKey ? 0 : 1;
    } else if (activeModalKey && this.modalFadeT < 1) {
      this.modalFadeT = Math.min(1, this.modalFadeT + dt / 0.18);
    }
    if (this.checkpointAnim) {
      this.checkpointAnim.t += dt;
      if (this.checkpointAnim.t >= this.checkpointAnim.duration) this.checkpointAnim = null;
    }
    if (this.checkpointRest) {
      this.checkpointRest.t += dt;
      if (i.hit('Escape') || this.checkpointRest.t >= this.checkpointRest.duration) {
        this.checkpointRest = null;
        this.checkpointMenu = false;
      }
      return;
    }
    for (const c of this.canopies) c.update(dt);
    if (this.meadow) this.meadow.update(dt);

    if (i.hit('F2')) this.dbg = !this.dbg;
    if (this.awaken) { this.tickAwaken(dt, i); return; }
    if (this.demoEnd === 1 && !this.shrineMenu && (i.hit('Enter') || (i.touchMode && i.mouse.clicked))) this.demoEnd = 2; // chiude il riquadro di fine demo
    if (this.trialOffer) {
      if (i.hit('Escape')) { this.trialOffer = false; return; }
      if (i.hit('ArrowLeft') || i.hit('ArrowRight') || i.hit('KeyA') || i.hit('KeyD')) this.trialSel = 1 - this.trialSel;
      const nextTier = window.BossChallenge ? BossChallenge.nextTierOf(this.game, this.bossDefId) : (this.game.tutBossTrialWins + 1);
      if (i.mouse.clicked) {
        const m = i.mouse;
        if (m.y >= 334 && m.y <= 382 && m.x >= 220 && m.x <= 465) { this.trialSel = 0; this.startBossFight(nextTier); }
        else if (m.y >= 334 && m.y <= 382 && m.x >= 495 && m.x <= 740) this.trialOffer = false;
        else if (m.x < 155 || m.x > 805 || m.y < 102 || m.y > 438) this.trialOffer = false;
        return;
      }
      if (i.hit('Enter') || i.hit('Space') || i.hit('KeyE')) {
        if (this.trialSel === 0) this.startBossFight(nextTier);
        else this.trialOffer = false;
      }
      return;
    }

    // Mappa medievale [N] / [Tab]
    if (i.hit('KeyN') || i.hit('Tab')) {
      this.mapOpen = !this.mapOpen; this.inv = false; this.bonfireMenu = false; this.checkpointMenu = false; this.shrineMenu = false; this.lorePanel = null;
      this.mapSel = this.zoneId;
      return;
    }
    if (this.mapOpen) {
      if (i.hit('Escape') || (i.mouse.clicked && i.mouse.y > 495)) { this.mapOpen = false; return; }
      const ids = this.mapZoneIds();
      if (i.hit('ArrowRight') || i.hit('ArrowDown')) this.mapSel = ids[(ids.indexOf(this.mapSel) + 1) % ids.length];
      if (i.hit('ArrowLeft') || i.hit('ArrowUp')) this.mapSel = ids[(ids.indexOf(this.mapSel) - 1 + ids.length) % ids.length];
      if (i.mouse.clicked) {
        let hitNode = false;
        for (const id of ids) {
          const [mapX, mapY] = this.mapPosition(id);
          if (Math.hypot(i.mouse.x - mapX, i.mouse.y - mapY) < 24) { this.mapSel = id; hitNode = true; break; }
        }
        if (!hitNode) this.mapOpen = false;
      }
      return;
    }

    // Pannello Lore
    if (this.lorePanel) {
      if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape') || i.hit('Space') || i.hit('Enter') || i.mouse.clicked) this.lorePanel = null;
      return;
    }

    // Menu del Monumento del Vincolo (potenziamenti + Altare del Vincolo come Checkpoint: Riposo e Teletrasporto)
    if (this.shrineMenu) {
      const tabs = ['stats', 'weapons', 'checkpoint'];
      if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape')) { this.shrineMenu = false; return; }
      if (i.hit('ArrowRight')) {
        this.shrineTab = tabs[(tabs.indexOf(this.shrineTab) + 1) % tabs.length];
        this.shrineSel = 0;
      } else if (i.hit('ArrowLeft')) {
        this.shrineTab = tabs[(tabs.indexOf(this.shrineTab) - 1 + tabs.length) % tabs.length];
        this.shrineSel = 0;
      }
      const weapons = p.items.filter(it => it.weapon && WEAPONS[it.weapon]);
      const cpList = window.Checkpoints ? Checkpoints.activatedList(g) : [];
      const choices = this.shrineTab === 'stats' ? UPGRADES : this.shrineTab === 'weapons' ? weapons : [null, ...cpList];
      if (!choices.length) this.shrineSel = 0;
      else {
        this.shrineSel = Math.max(0, Math.min(choices.length - 1, Number(this.shrineSel) || 0));
        if (i.hit('ArrowUp') || i.hit('KeyW')) this.shrineSel = (this.shrineSel - 1 + choices.length) % choices.length;
        if (i.hit('ArrowDown') || i.hit('KeyS')) this.shrineSel = (this.shrineSel + 1) % choices.length;
        if (this.shrineTab === 'stats' && (i.hit('Enter') || i.hit('Space') || i.hit('KeyE'))) this.buy(choices[this.shrineSel]);
        if (this.shrineTab === 'weapons') {
          if (i.hit('Enter') || i.hit('KeyE')) this.buyWeapon(choices[this.shrineSel].weapon);
          if (i.hit('Space')) this.buyWeapon(choices[this.shrineSel].weapon, true);
        }
        if (this.shrineTab === 'checkpoint' && (i.hit('Enter') || i.hit('Space') || i.hit('KeyE'))) {
          if (this.shrineSel === 0) {
            this.shrineMenu = false;
            this.restAtCheckpoint(Checkpoints.byId('cp_santuario'));
            return;
          }
          const dest = cpList[this.shrineSel - 1];
          if (dest) this.teleportToCheckpoint(dest.id);
          return;
        }
      }
      if (this.shrineTab === 'stats') UPGRADES.forEach((u, k) => { if (i.hit('Digit' + (k + 1))) { this.shrineSel = k; this.buy(u); } });
      else if (this.shrineTab === 'weapons') weapons.forEach((it, k) => { if (i.hit('Digit' + (k + 1))) { this.shrineSel = k; this.buyWeapon(it.weapon); } });
      if (i.mouse.clicked) {
        const m = i.mouse;
        if (m.y >= 120 && m.y <= 150 && m.x >= 135 && m.x <= 357) { this.shrineTab = 'stats'; this.shrineSel = 0; }
        else if (m.y >= 120 && m.y <= 150 && m.x >= 369 && m.x <= 591) { this.shrineTab = 'weapons'; this.shrineSel = 0; }
        else if (m.y >= 120 && m.y <= 150 && m.x >= 603 && m.x <= 825) { this.shrineTab = 'checkpoint'; this.shrineSel = 0; }
        else if (this.shrineTab === 'stats' && m.y >= 156 && m.y <= 406 && m.x >= 136 && m.x <= 824) {
          const row = Math.floor((m.y - 156) / 51), rowTop = 156 + row * 51;
          const col = (m.x >= 136 && m.x <= 468) ? 0 : (m.x >= 492 && m.x <= 824) ? 1 : -1;
          const k = col >= 0 && m.y <= rowTop + 46 ? row + col * 5 : -1;
          if (k >= 0 && UPGRADES[k]) { this.shrineSel = k; this.buy(UPGRADES[k]); }
        } else if (this.shrineTab === 'weapons' && m.y >= 158 && m.y <= 350 && m.x >= 136 && m.x <= 824) {
          const k = Math.floor((m.y - 158) / 102), rowTop = 158 + k * 102;
          if (weapons[k] && m.y <= rowTop + 90) {
            this.shrineSel = k;
            const btnTop = rowTop + 54, btnBot = btnTop + 26;
            if (m.y >= btnTop && m.y <= btnBot && m.x >= 686 && m.x <= 812) this.buyWeapon(weapons[k].weapon, true);
            else if (m.y >= btnTop && m.y <= btnBot && m.x >= 560 && m.x <= 678) this.buyWeapon(weapons[k].weapon);
            else if (m.x < 560) this.buyWeapon(weapons[k].weapon);
          }
        } else if (this.shrineTab === 'checkpoint' && m.x >= 136 && m.x <= 824) {
          if (m.y >= 162 && m.y <= 216) {
            this.shrineSel = 0; this.shrineMenu = false;
            this.restAtCheckpoint(Checkpoints.byId('cp_santuario'));
            return;
          }
          const ry = m.y - 246;
          if (ry >= 0) {
            const idx = Math.floor(ry / 44);
            if (ry % 44 <= 38 && cpList[idx]) {
              this.shrineSel = idx + 1;
              this.teleportToCheckpoint(cpList[idx].id);
              return;
            }
          }
        } else if (m.x < 110 || m.x > 850 || m.y < 62 || m.y > 480) this.shrineMenu = false;
      }
      return;
    }

    // Menu Checkpoint (Riposo, Teletrasporto e chiusura)
    if (this.checkpointMenu && this.checkpointObj && !this.checkpointObj.isMonument) {
      const M = window.Checkpoints.MENU_BOX;
      const list = window.Checkpoints.activatedList(g);
      if (this.checkpointView === 'travel') {
        const count = list.length + 1;
        if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape')) { this.checkpointView = 'main'; return; }
        if (i.hit('ArrowUp') || i.hit('KeyW')) this.checkpointTravelSel = (this.checkpointTravelSel - 1 + count) % count;
        if (i.hit('ArrowDown') || i.hit('KeyS')) this.checkpointTravelSel = (this.checkpointTravelSel + 1) % count;
        if (i.mouseAim && !i.touchMode) {
          for (let k = 0; k < list.length; k++) {
            const ry = M.travelRowsStartY + k * (M.travelRowH + M.travelRowGap);
            if (i.mouse.x >= M.x + 26 && i.mouse.x <= M.x + M.w - 26 && i.mouse.y >= ry && i.mouse.y <= ry + M.travelRowH) {
              this.checkpointTravelSel = k;
            }
          }
          if (i.mouse.x >= M.x + 26 && i.mouse.x <= M.x + M.w - 26 && i.mouse.y >= M.travelBackY && i.mouse.y <= M.travelBackY + M.travelBackH) {
            this.checkpointTravelSel = list.length;
          }
        }
        if (i.hit('Enter') || i.hit('Space') || (i.gpActive && i.hit('KeyE'))) {
          if (this.checkpointTravelSel >= list.length) { this.checkpointView = 'main'; return; }
          const dest = list[this.checkpointTravelSel];
          if (dest) this.teleportToCheckpoint(dest.id);
          return;
        }
        if (i.mouse.clicked) {
          const m = i.mouse;
          for (let k = 0; k < list.length; k++) {
            const ry = M.travelRowsStartY + k * (M.travelRowH + M.travelRowGap);
            if (m.x >= M.x + 26 && m.x <= M.x + M.w - 26 && m.y >= ry && m.y <= ry + M.travelRowH) {
              this.checkpointTravelSel = k; this.teleportToCheckpoint(list[k].id); return;
            }
          }
          if (m.x >= M.x + 26 && m.x <= M.x + M.w - 26 && m.y >= M.travelBackY && m.y <= M.travelBackY + M.travelBackH) {
            this.checkpointView = 'main'; return;
          }
          if (m.x < M.x || m.x > M.x + M.w || m.y < M.y || m.y > M.y + M.h) {
            this.checkpointMenu = false; this.checkpointView = 'main';
          }
        }
        return;
      }

      if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape')) { this.checkpointMenu = false; return; }
      if (i.hit('ArrowUp') || i.hit('KeyW')) this.checkpointSel = (this.checkpointSel - 1 + 3) % 3;
      if (i.hit('ArrowDown') || i.hit('KeyS')) this.checkpointSel = (this.checkpointSel + 1) % 3;
      const r0 = M.rows[0], r1 = M.rows[1], r2 = M.rows[2];
      if (i.mouseAim && !i.touchMode) {
        if (i.mouse.x >= r0.x && i.mouse.x <= r0.x + r0.w && i.mouse.y >= r0.y && i.mouse.y <= r0.y + r0.h) this.checkpointSel = 0;
        else if (i.mouse.x >= r1.x && i.mouse.x <= r1.x + r1.w && i.mouse.y >= r1.y && i.mouse.y <= r1.y + r1.h) this.checkpointSel = 1;
        else if (i.mouse.x >= r2.x && i.mouse.x <= r2.x + r2.w && i.mouse.y >= r2.y && i.mouse.y <= r2.y + r2.h) this.checkpointSel = 2;
      }
      const chooseMain = idx => {
        if (idx === 0) this.restAtCheckpoint(this.checkpointObj);
        else if (idx === 1) {
          const chk = Checkpoints.canTeleport(this);
          if (!chk.ok) { this.notify(chk.reason, 2.8); return; }
          this.checkpointView = 'travel';
          this.checkpointTravelSel = 0;
        } else this.checkpointMenu = false;
      };
      if (i.hit('Enter') || i.hit('Space') || (i.gpActive && i.hit('KeyE'))) { chooseMain(this.checkpointSel); return; }
      if (i.mouse.clicked) {
        const m = i.mouse;
        if (m.x >= r0.x && m.x <= r0.x + r0.w && m.y >= r0.y && m.y <= r0.y + r0.h) { this.checkpointSel = 0; chooseMain(0); }
        else if (m.x >= r1.x && m.x <= r1.x + r1.w && m.y >= r1.y && m.y <= r1.y + r1.h) { this.checkpointSel = 1; chooseMain(1); }
        else if (m.x >= r2.x && m.x <= r2.x + r2.w && m.y >= r2.y && m.y <= r2.y + r2.h) { this.checkpointSel = 2; chooseMain(2); }
        else if (m.x < M.x || m.x > M.x + M.w || m.y < M.y || m.y > M.y + M.h) this.checkpointMenu = false;
      }
      return;
    }

    // Menu Falò (Solo Riposo, Cura e Viaggio rapido tra Falò)
    if (this.bonfireMenu) {
      if ((!i.gpActive && i.hit('KeyE')) || i.hit('Escape')) { this.bonfireMenu = false; return; }
      const lits = Array.from(g.litBonfires);
      if (typeof this.bonfireSel !== 'number') this.bonfireSel = 0;
      if (i.hit('ArrowUp') || i.hit('KeyW')) this.bonfireSel = (this.bonfireSel - 1 + lits.length) % Math.max(1, lits.length);
      if (i.hit('ArrowDown') || i.hit('KeyS')) this.bonfireSel = (this.bonfireSel + 1) % Math.max(1, lits.length);
      if (i.hit('Enter') && lits[this.bonfireSel]) this.travelTo(lits[this.bonfireSel]);
      lits.forEach((zid, k) => { if (i.hit('Digit' + (k + 1))) this.travelTo(zid); });
      if (i.mouse.clicked) {
        const m = i.mouse, k = Math.floor((m.y - 138) / 31), rowTop = 138 + k * 31;
        if (m.x >= 212 && m.x <= 748 && m.y >= 138 && m.y <= 416 && m.y <= rowTop + 28 && (148 + k * 31) <= 390 && lits[k]) this.travelTo(lits[k]);
        else if (m.x < 185 || m.x > 775 || m.y < 76 || m.y > 448) this.bonfireMenu = false;
      }
      return;
    }

    // Inventario & Diario [I] (con scroll fluido sulla lista oggetti)
    if (i.hit('KeyI') || (this.inv && i.hit('Escape'))) { this.inv = !this.inv; this.checkpointMenu = false; return; }
    if (this.inv) {
      if (i.hit('ArrowLeft') || i.hit('ArrowRight') || i.hit('KeyT')) this.invTab = this.invTab === 'items' ? 'lore' : 'items';
      if (this.invTab === 'items') {
        const n = p.items.length, vis = 7;
        if (n > 0) {
          if (i.hit('ArrowUp') || i.hit('KeyW')) this.invSel = (this.invSel - 1 + n) % n;
          if (i.hit('ArrowDown') || i.hit('KeyS')) this.invSel = (this.invSel + 1) % n;
          if (this.invSel < this.invScroll) this.invScroll = this.invSel;
          if (this.invSel >= this.invScroll + vis) this.invScroll = this.invSel - vis + 1;
          this.invScroll = Math.max(0, Math.min(Math.max(0, n - vis), this.invScroll));
          if (i.hit('KeyE') || i.hit('Enter') || i.hit('Space')) this.toggleEquip(p.items[this.invSel]);
          if (i.mouse.clicked) {
            const m = i.mouse;
            if (m.y >= 118 && m.y <= 148 && m.x >= 114 && m.x <= 846) {
              if (m.x <= 472) this.invTab = 'items';
              else if (m.x >= 488) this.invTab = 'lore';
            } else if (m.x >= 112 && m.x <= 418 && m.y >= 162 && m.y <= 410) {
              const idx = this.invScroll + Math.floor((m.y - 162) / 36);
              if (p.items[idx]) this.invSel = idx;
            } else if (m.x >= 460 && m.x <= 690 && m.y >= 364 && m.y <= 400) {
              this.toggleEquip(p.items[this.invSel]);
            } else if (m.x < 88 || m.x > 872 || m.y < 56 || m.y > 482) {
              this.inv = false;
            }
          }
        }
      } else if (i.mouse.clicked) {
        const m = i.mouse;
        if (m.y >= 118 && m.y <= 148 && m.x >= 114 && m.x <= 472) this.invTab = 'items';
        else if (m.x < 88 || m.x > 872 || m.y < 56 || m.y > 482) this.inv = false;
      }
      return;
    }

    // Clic diretto del mouse sul checkpoint o sui passaggi tra zone (evita fendenti involontari)
    if (!this.boss && i.mouse.clicked && !i.touchMode) {
      if (this.checkpointObj && !this.checkpointObj.isMonument &&
          U.dist(p, this.checkpointObj) < this.checkpointObj.interactR + 30 &&
          window.Checkpoints && Checkpoints.hitScreenBox(this, this.checkpointObj, i.mouse.x, i.mouse.y)) {
        i.mouse.clicked = false;
        this.interactCheckpoint(this.checkpointObj);
        return;
      }
      if (window.PassageFX) {
        if (this.portal && U.dist(p, this.portal) < this.portal.r + 36 && PassageFX.hitScreen(this, this.portal, i.mouse.x, i.mouse.y)) {
          i.mouse.clicked = false;
          this.activatePortal();
          return;
        }
        for (const ex of this.exits) {
          if (U.dist(p, ex) < ex.r + 48 && PassageFX.hitScreen(this, ex, i.mouse.x, i.mouse.y)) {
            i.mouse.clicked = false;
            this.activateExit(ex);
            return;
          }
        }
      }
    }

    // Aggiornamento base mondo
    const previousPlayer = { x: p.x, y: p.y };
    this.updateBase(dt);
    // Camera fluida centrata sul giocatore
    const target = p.lockedTarget || (this.boss && this.boss.dead && this.fightEnd < this.boss.deathDuration ? this.boss : null);
    const focusX = target ? (p.x + target.x) / 2 : p.x;
    const focusY = target ? (p.y + target.y) / 2 : p.y;
    const tx = U.clamp(focusX - U.W / 2, 0, Math.max(0, this.Z.w - U.W));
    const ty = U.clamp(focusY - U.H / 2, 0, Math.max(0, this.Z.h - U.H));
    const cameraFollow = target ? 6 : 8;
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * cameraFollow);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * cameraFollow);

    // Zona sicura (Santuario e Atrio iniziale) rigenera lentamente
    if (this.zoneId === 'santuario' || this.zoneId === 'tut_1') p.hp = Math.min(p.maxHp, p.hp + 20 * dt);
    p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);

    if (this.bossAliveHere && !this.fightStarted && !this.boss && this.fogGate && this.fogGate.checkCrossing(previousPlayer.x, previousPlayer.y, p.x, p.y, p.r || 12)) {
      this.startBossFight();
      return;
    }

    // Coordinatore tattico di gruppo (slot fiancheggiamento + token attacco)
    this.updateEnemyCoordination(dt);
    // Nemici comuni
    for (const e of this.enemies) e.update(dt, this);
    for (const q of this.projectiles) {
      if (q.dead) continue;
      if (this.boss && this.boss.dead && q.owner === 'boss') { q.dead = true; continue; }
      if (q.owner === 'player') {
        if (this.boss && !this.boss.dead && U.dist(q, this.boss) < this.boss.r + q.r) {
          const dealt = this.boss.takeDamage(q.dmg, this, q.damageType); q.dead = true;
          this.fx.burst(q.x, q.y, 7, ['*', '+', 'x', '.'], g.soul.glow, 110, 14, 0.35);
          this.fx.popup(this.boss.x, this.boss.y - this.boss.r, `-${Math.round(dealt || q.dmg)}`, '#fff', 14);
        } else {
          for (const e of this.enemies) {
            if (!e.dead && U.dist(q, e) < e.r + q.r) {
              const dealt = e.takeDamage(q.dmg, this, q.damageType); q.dead = true;
              this.fx.burst(q.x, q.y, 6, ['*', '+', '.'], g.soul.glow, 100, 14, 0.3);
              this.fx.popup(e.x, e.y - e.r, `-${Math.round(dealt || q.dmg)}`, '#fff', 13);
              break;
            }
          }
        }
      } else if (U.dist(q, p) < p.r + q.r && p.iframes <= 0 && p.dash <= 0) {
        p.takeDamage(q.dmg, this); q.dead = true;
      }
    }

    // Boss attivo
    if (this.boss) {
      const b = this.boss;
      if (this.bossIntroT > 0) this.bossIntroT -= dt;
      else if (!b.dead) {
        b.update(dt, this);
        if (!b.dead && b.contactDmg > 0 && U.dist(b, p) < b.r + p.r - 6) p.takeDamage(Math.round(b.contactDmg * (b._chargeBoost || 1)), this);
      } else {
        b.updateDeath(dt, this);
        if (!this.deathFxDone) {
          this.deathFxDone = true;
          if (this.fogGate) this.fogGate.dissolve();
          const bossId = this.bossDefId;
          if (!this.trialActive) {
            g.defeated.add(bossId);
            g.stage = ['rabbia', 'paura', 'invidia', 'avidita'].filter(k => g.defeated.has(k)).length;
          }
          this.syncTrialUnlock();
          if (this.trialActive) {
            this.trialResultTier = this.trialTier;
            if (window.BossChallenge) {
              BossChallenge.recordWin(g, bossId, this.trialResultTier);
              this.fightReward = p.addEssence(BossChallenge.repeatableReward(g, bossId, this.trialResultTier));
            } else {
              g.tutBossTrialWins = Math.max(Number(g.tutBossTrialWins) || 0, this.trialResultTier);
              this.fightReward = p.addEssence(80 + this.trialResultTier * 20);
            }
            Save.write(g);
          } else if (b.tutorial) {
            this.fightReward = p.addEssence(140);
            p.heal();
            Save.write(g);
          }
        }
        if (window.AudioFX && AudioFX.mode === 'glassboss') AudioFX.setMusic(this.zoneMusic());
        if (window.Awaken && this.Z.bossKey === 'regina_rose' && !this.trialActive && !this.awakeForced) Awaken.begin(this, 6);
        this.fightEnd += dt; this.projectiles.forEach(q => q.dead = true);
        if (this.fightEnd >= b.deathDuration) {
          if (this.trialActive) {
            const clearedTier = this.trialResultTier || this.trialTier;
            const reward = this.fightReward;
            const bossName = window.BossChallenge ? BossChallenge.metaOf(this.bossDefId, g).name : 'Boss';
            this.boss = null; this.fightStarted = false; this.trialActive = false; this.trialTier = 0;
            this.arenaBounds = null;
            this.bounds = { x0: 24, y0: 24, x1: this.Z.w - 24, y1: this.Z.h - 24 };
            this.syncTrialUnlock();
            if (window.AudioFX) AudioFX.setMusic(this.zoneMusic());
            Save.write(g);
            this.notify(`Rimembranza di ${bossName} (Grado ${clearedTier}) superata! +${reward} Essenze — Grado ${clearedTier + 1} pronto.`, 5);
            return;
          }
          if (b.tutorial) {
            const reward = this.fightReward;
            this.boss = null;
            this.fightStarted = false;
            this.arenaBounds = null;
            this.bounds = { x0: 24, y0: 24, x1: this.Z.w - 24, y1: this.Z.h - 24 };
            if (window.AudioFX) AudioFX.setMusic(this.zoneMusic());
            Save.write(g);
            this.notify(g.tutBossTrialUnlocked
              ? `Prova superata! +${reward} Anime — L’Anima della Rimembranza ti attende nell’arena.`
              : `Prova superata! +${reward} Anime — Al Santuario risveglia il Monumento del Vincolo per sbloccare la Rimembranza.`, 5);
            return;
          }
          if (this.Z.bossKey === 'final') {
            const fk = 'final_' + g.soul.ending;
            Save.write(g);
            g.setScene(new CutsceneScene(g, LORE[fk].ending, () => g.setScene(new EndScene(g)), fk));
          } else {
            g.setScene(new ChoiceScene(g, this.Z.bossKey, this.zoneId));
          }
          return;
        }
      }
    } else if (this.bossAliveHere && !this.fightStarted && this.fogGate && this.fogGate.checkCrossing(previousPlayer.x, previousPlayer.y, p.x, p.y, p.r || 12)) {
      // Rete di sicurezza: attiva lo scontro attraversando qualsiasi punto della nebbia
      this.startBossFight();
    }

    // Recupero essenze cadute (macchia di morte)
    if (g.bloodstain && g.bloodstain.zone === this.zoneId && U.dist(p, g.bloodstain) < 42) {
      const amt = g.bloodstain.amount;
      p.addEssence(amt, false);
      g.bloodstain = null;
      Save.write(g);
      if (window.AudioFX) AudioFX.play('pickup');
      this.fx.burst(p.x, p.y, 24, ['*', '✦', '+', '$'], '#ffd54f', 160, 17, 0.7);
      this.fx.popup(p.x, p.y - 24, `+${amt} Essenze recuperate!`, '#ffd54f', 15);
      this.notify(`Hai recuperato ${amt} Essenze dal punto di morte!`);
    }

    // Interazioni [E] (quando non si è dentro un boss fight)
    if (!this.boss && i.hit('KeyE')) this.interact();

    if (p.hp <= 0) {
      if (p.essence > 0) {
        g.bloodstain = { zone: this.zoneId, x: Math.round(p.x), y: Math.round(p.y), amount: p.essence };
        p.essence = 0;
      } else {
        g.bloodstain = null;
      }
      let snapshot = null;
      try {
        const srcCv = document.getElementById('game');
        if (srcCv && srcCv.width && srcCv.height) {
          snapshot = document.createElement('canvas');
          snapshot.width = srcCv.width; snapshot.height = srcCv.height;
          snapshot.getContext('2d').drawImage(srcCv, 0, 0);
        }
      } catch (e) { snapshot = null; }
      Save.write(g);
      g.setScene(new GameOverScene(g, this.zoneId, { snapshot, wasTrial: this.trialActive }));
    }
  }

  particlesOn() { return !this.art || this.game.crystalAwake || !!(this.awaken && this.awaken.ign); } // il flag conserva il nome dei salvataggi esistenti

  monumentLit() { // Il vecchio flag di salvataggio resta compatibile, la luce del sigillo cresce gradualmente.
    if (window.SanctuaryAwakenFX) return SanctuaryAwakenFX.monumentStages(this).disc;
    const aw = this.awaken;
    if (this.game.crystalAwake) return 1;
    if (!aw) return 0;
    const progress = U.clamp((aw.t - 1.0) / 3.2, 0, 1);
    return progress * progress * (3 - 2 * progress);
  }

  monumentLayout() {
    const img = this.shrine && Assets.img('monumento_vincolo');
    if (!img) return null;
    const h = 270, w = img.width * h / img.height, baseY = this.shrine.y + 26;
    const x = this.shrine.x - w / 2, y = baseY - h;
    return { img, x, y, w, h, baseY, discX: x + w * 0.518, discY: y + h * 0.0713, discR: h * 0.0685 };
  }

  drawMonument(r, t) {
    const m = this.monumentLayout();
    if (!m) return;
    if (window.SanctuaryAwakenFX) {
      SanctuaryAwakenFX.drawMonumentBack(this, r, m, t);
      r.g.save();
      r.g.drawImage(m.img, m.x, m.y, m.w, m.h);
      r.g.restore();
      SanctuaryAwakenFX.drawMonumentFront(this, r, m, t);
      return;
    }
    const lit = this.monumentLit(), g = r.g, gold = '#ffd36e';
    r.ellipse(this.shrine.x, m.baseY - 10, m.w * 0.46, 22, '#050408', 0.38);
    if (lit > 0) AsciiFX.ritualCircle(r, this.shrine.x, m.baseY - 16, 82, -t * 0.22, '#b99548', ['·', '+', '*']);
    g.save();
    g.drawImage(m.img, m.x, m.y, m.w, m.h);
    g.restore();

    if (lit <= 0) return;
    const activation = this.monumentAnimT > 0 ? 1 + 0.14 * Math.sin((2 - this.monumentAnimT) * 9) : 1;
    const pulse = (0.88 + Math.sin(t * 2.1) * 0.12) * activation;
    const halo = g.createRadialGradient(m.discX, m.discY, 1, m.discX, m.discY, m.discR * 2.8);
    halo.addColorStop(0, `rgba(255,211,110,${0.27 * lit * pulse})`);
    halo.addColorStop(0.55, `rgba(255,184,64,${0.13 * lit * pulse})`);
    halo.addColorStop(1, 'rgba(255,184,64,0)');
    g.save();
    g.globalCompositeOperation = 'screen';
    g.fillStyle = halo;
    g.beginPath();
    g.arc(m.discX, m.discY, m.discR * 2.8, 0, Math.PI * 2);
    g.fill();

    g.beginPath();
    g.arc(m.discX, m.discY, m.discR * 0.93, 0, Math.PI * 2);
    g.clip();
    g.globalAlpha = lit * pulse;
    g.strokeStyle = gold;
    g.fillStyle = '#fff0bd';
    g.lineWidth = 1.25;
    g.shadowColor = gold;
    g.shadowBlur = 8 * lit;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      g.beginPath();
      g.moveTo(m.discX + Math.cos(a) * m.discR * 0.28, m.discY + Math.sin(a) * m.discR * 0.28);
      g.lineTo(m.discX + Math.cos(a) * m.discR * 0.88, m.discY + Math.sin(a) * m.discR * 0.88);
      g.stroke();
    }
    for (const radius of [0.42, 0.72, 0.9]) {
      g.beginPath();
      g.arc(m.discX, m.discY, m.discR * radius, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.arc(m.discX, m.discY, m.discR * 0.13, 0, Math.PI * 2);
    g.fill();
    g.restore();

    for (const hx of [m.x + m.w * 0.51, m.x + m.w * 0.55]) {
      r.light(hx, m.y + m.h * 0.14, 17, gold, 0.12 * lit);
    }
    for (let k = 0; k < 6; k++) {
      const phase = (t * 0.34 + k / 6) % 1, angle = t * 0.58 + k * Math.PI / 3;
      const orbit = m.discR * (1.18 + 0.18 * Math.sin(t + k));
      const alpha = lit * (0.22 + 0.55 * Math.sin(phase * Math.PI));
      r.circle(m.discX + Math.cos(angle) * orbit, m.discY + Math.sin(angle) * orbit * 0.68 - phase * 25,
        1 + (1 - phase) * 0.55, gold, alpha, 5);
    }
    for (let k = 0; k < 3; k++) {
      const phase = (t * 0.16 + k / 3) % 1;
      const x = this.shrine.x + Math.sin(t * 0.38 + k * 2.1) * m.w * 0.29;
      r.circle(x, m.baseY - 12 - phase * 35, 0.9 + phase * 0.45, '#d7bd80', lit * (0.13 + 0.26 * Math.sin(phase * Math.PI)), 3);
    }
  }

  startAwakening() {
    if (window.SanctuaryAwakenFX) { SanctuaryAwakenFX.start(this); return; }
    this.awaken = { t: 0, flash: 0, acc: 0, acc2: 0, ign: false, ring2: false };
    this.notify('Il Monumento del Vincolo tace... qualcosa si agita al suo interno.', 2.4);
    if (window.AudioFX) AudioFX.tone(70, 2.4, 'sine', 0.09, 160);
  }

  tickAwaken(dt, i) {
    if (window.SanctuaryAwakenFX) { SanctuaryAwakenFX.tick(this, dt, i); return; }
    const a = this.awaken, g = this.game, sh = this.shrine, col = '#ffd36e', R = Math.random, A = (a.t += dt);
    this.t += dt; this.fx.update(dt); this.shake = Math.max(0, this.shake - 30 * dt); a.flash = Math.max(0, a.flash - dt * 1.3);
    // 1) L'energia dormiente converge verso il sigillo.
    if (A < 2.6) {
      a.acc += dt * (A < 1.4 ? 14 : 40);
      while (a.acc >= 1) {
        a.acc--;
        const ang = R() * 6.283, rad = 150 + R() * 150, sp = 120 + R() * 90;
        this.fx.spawn(sh.x + Math.cos(ang) * rad, sh.y - 8 + Math.sin(ang) * rad * 0.7, -Math.cos(ang) * sp, -Math.sin(ang) * sp * 0.7,
          ['.', ':', '+', '·', '*'][Math.floor(R() * 5)], col, 19, rad / sp * 0.95, 0);
      }
      if (A > 1.4) { this.shake = Math.max(this.shake, 2 + (A - 1.4) * 4); if (!a.s2) { a.s2 = 1; if (window.AudioFX) AudioFX.tone(180, 1.3, 'triangle', 0.07, 520); } }
    }
    // 2) ignizione: lampo, onde d'urto di caratteri ASCII, esplosione di glifi
    if (!a.ign && A >= 2.6) {
      a.ign = true; a.flash = 1; this.shake = 26;
      this.fx.ring(sh.x, sh.y, 760, ['*', '+', '#', '@'], col, 1.6, 64);
      this.fx.ring(sh.x, sh.y, 520, ['·', '.', ':'], '#ffffff', 1.2, 48);
      this.fx.ring(sh.x, sh.y, 980, ['/', '\\', '|', '-'], col, 2.0, 80);
      this.fx.burst(sh.x, sh.y - 12, 150, ['✦', '*', '+', '◇', '#', '@'], col, 340, 17, 1.5, 30);
      if (this.amb) this.amb.surge = 3;
      if (window.AudioFX) [261.63, 392, 523.25, 783.99].forEach((f, k) => setTimeout(() => AudioFX.tone(f, 1.8, k % 2 ? 'triangle' : 'sine', 0.08), k * 40));
    }
    if (a.ign && !a.ring2 && A >= 2.95) { a.ring2 = true; this.shake = Math.max(this.shake, 12); this.fx.ring(sh.x, sh.y, 700, ['◇', '✦', '*'], '#ffffff', 1.5, 56); }
    if (A >= 2.6 && A < 4.4) { // scia di glifi sul fronte dell'onda
      const Rw = (A - 2.6) * 520; a.acc2 += dt * 90;
      while (a.acc2 >= 1) { a.acc2--; const ang = R() * 6.283;
        this.fx.spawn(sh.x + Math.cos(ang) * Rw, sh.y + Math.sin(ang) * Rw * 0.8, Math.cos(ang) * 40, Math.sin(ang) * 30 - 20, ['#', '*', '+', '=', '~', '/'][Math.floor(R() * 6)], col, 15, 0.7, 0); }
    }
    if (A > 3.6 && (i.hit('Escape') || i.hit('Space'))) a.t = 6;
    if (a.t >= 6) this.finishAwakening();
  }

  finishAwakening() {
    const g = this.game;
    g.crystalAwake = true; this.awaken = null;
    if (window.Checkpoints && Checkpoints.byId('cp_santuario')) {
      Checkpoints.activate(g, Checkpoints.byId('cp_santuario'));
    }
    const trialUnlocked = this.syncTrialUnlock();
    Save.write(g);
    this.monumentAnimT = 2.0; this.shrineMenu = true;
    if (window.GAME_DEMO) this.demoEnd = 1;
    if (window.AudioFX) AudioFX.play('crystal');
    this.notify(trialUnlocked
      ? 'Il Monumento ricorda il Custode. La sua anima ti attende nell’arena.'
      : 'Il Monumento del Vincolo è di nuovo desto · Checkpoint attivato.');
  }

  drawAwakenOverlay(r) {
    if (window.SanctuaryAwakenFX) { SanctuaryAwakenFX.drawOverlay(this, r); return; }
    const a = this.awaken, A = a.t, col = '#ffd36e';
    const dark = A < 2.6 ? Math.min(0.38, A * 0.22) : Math.max(0, 0.38 - (A - 2.6) * 0.45);
    if (dark > 0) r.rect(0, 0, U.W, U.H, '#02000a', dark);
    const bar = 38 * Math.min(1, A / 0.6) * (A > 5.4 ? Math.max(0, (6 - A) / 0.6) : 1);
    r.rect(0, 0, U.W, bar, '#000'); r.rect(0, U.H - bar, U.W, bar, '#000');
    if (a.flash > 0) r.rect(0, 0, U.W, U.H, '#ffffff', Math.min(0.92, a.flash));
    if (A > 3.2 && A < 6) { // titolo ASCII con effetto macchina da scrivere
      const fade = Math.min(1, (A - 3.2) * 2) * Math.min(1, (6 - A) * 2.2);
      const title = '·:*:·  IL MONUMENTO SI RISVEGLIA  ·:*:·', n = Math.min(title.length, Math.floor((A - 3.2) * 30));
      const line = '=-'.repeat(20);
      const Y = U.H - 118;
      r.text(line, U.W / 2, Y - 52, { size: 14, align: 'center', color: col, alpha: fade * 0.7, glow: col });
      r.text(title.slice(0, n), U.W / 2 - title.length * 7.2, Y - 26, { size: 24, align: 'left', color: '#ffffff', alpha: fade, glow: col, blur: 16, bold: true });
      r.text('~ il Santuario torna a respirare ~', U.W / 2, Y, { size: 14, align: 'center', color: col, alpha: fade * (A > 4 ? 1 : 0) });
      r.text(line, U.W / 2, Y + 18, { size: 14, align: 'center', color: col, alpha: fade * 0.7, glow: col });
    }
  }

  interactCheckpoint(cp) {
    const g = this.game;
    if (!cp || !window.Checkpoints) return;
    if (!Checkpoints.isActivated(g, cp.id)) {
      Checkpoints.activate(g, cp);
      this.checkpointAnim = { id: cp.id, t: 0, duration: 1.65 };
      if (this.fx) this.fx.burst(cp.x, cp.y - 54, 28, ['✦', '*', '·', '+', '°'], '#ffd36e', 165, 16, 0.85);
      if (window.AudioFX) AudioFX.play('checkpoint_activate');
      Save.write(g);
      this.notify('Checkpoint attivato', 3.4);
      return;
    }
    this.checkpointMenu = true;
    this.checkpointView = 'main';
    this.checkpointSel = 0;
  }

  teleportToCheckpoint(cpId) {
    const g = this.game, p = this.player;
    if (!window.Checkpoints) return false;
    const chk = Checkpoints.canTeleport(this);
    if (!chk.ok) { this.notify(chk.reason, 3.0); return false; }
    const cp = Checkpoints.byId(cpId);
    if (!cp || !Checkpoints.isActivated(g, cp.id)) {
      this.notify('Checkpoint non ancora scoperto.', 2.6);
      return false;
    }
    if (cp.zone === this.zoneId) {
      this.checkpointMenu = false; this.checkpointView = 'main'; this.shrineMenu = false;
      this.notify('Ti trovi già presso questo checkpoint.', 2.2);
      return false;
    }
    Checkpoints.setLast(g, cp);
    p.lockedTarget = null; p.combatT = 0; p.dash = 0; p.slashT = 0; p.novaT = 0;
    this.checkpointMenu = false; this.checkpointView = 'main'; this.shrineMenu = false;
    Save.write(g);
    if (window.AudioFX) AudioFX.play('checkpoint_rest');
    g.setScene(new WorldScene(g, cp.zone, cp.rx, cp.ry, { respawnFade: 0.72, showAreaTitle: true }));
    return true;
  }

  restAtCheckpoint(cp) {
    const p = this.player, g = this.game;
    if (!cp || !window.Checkpoints) return;
    p.heal();
    p.lockedTarget = null; p.combatT = 0; p.dash = 0; p.slashT = 0; p.novaT = 0;
    this.projectiles = [];
    Checkpoints.setLast(g, cp);
    this.spawnEnemies();
    Save.write(g);
    this.checkpointMenu = false;
    this.checkpointRest = { t: 0, duration: 1.15, x: cp.x, y: cp.y };
    if (this.fx) this.fx.burst(cp.x, cp.y - 54, 24, ['✦', '*', '·', '+'], '#ffd36e', 140, 15, 0.75);
    if (window.AudioFX) AudioFX.play('checkpoint_rest');
    this.notify('Hai riposato · Salute e risorse ripristinate', 3.0);
  }

  interact() {
    const p = this.player, g = this.game;
    if (this.trialAvailable && U.dist(p, this.trialSoul) < 108) {
      this.trialOffer = true; this.trialSel = 0;
      if (window.AudioFX) AudioFX.play('remembrance');
      return;
    }
    if (this.checkpointObj && !this.checkpointObj.isMonument && U.dist(p, this.checkpointObj) < this.checkpointObj.interactR) {
      this.interactCheckpoint(this.checkpointObj);
      return;
    }
    const altar = this.activeAltar;
    if (altar && U.dist(p, altar) < 90) {
      if (altar.requiresBoss && !g.defeated.has(altar.requiresBoss)) {
        this.notify('Il falò è spento finché il Signore di questa terra vive.');
        return;
      }
      g.litBonfires.add(this.zoneId);
      g.lastCheckpointId = null;
      g.bonfire = { zone: this.zoneId, x: altar.x, y: altar.y + 65 };
      p.heal(); this.spawnEnemies();
      let unlockedBoss = false;
      if (this.bossDefId && g.defeated.has(this.bossDefId) && window.BossChallenge) {
        unlockedBoss = BossChallenge.activateAltar(g, this.bossDefId);
        if (unlockedBoss) this.syncTrialUnlock();
      }
      Save.write(g);
      this.fx.burst(altar.x, altar.y - 10, 20, ['*', '^', '+', '°'], '#ffb74d', 135, 16, 0.65);
      if (unlockedBoss) {
        const meta = BossChallenge.metaOf(this.bossDefId, g);
        if (window.AudioFX) AudioFX.play('remembrance');
        this.notify(`${altar.name} acceso! L’Anima della Rimembranza di ${meta.name} è apparsa al centro dell’arena.`, 5);
      } else {
        this.notify(`${altar.name}: energie e fiaschette ricaricate! (Usa il Monumento del Vincolo per potenziarti)`);
      }
      this.bonfireMenu = true;
      return;
    }
    if (this.shrine && U.dist(p, this.shrine) < 118) {
      if (!g.crystalAwake) { this.startAwakening(); return; }
      if (window.Checkpoints && Checkpoints.byId('cp_santuario') && !Checkpoints.isActivated(g, 'cp_santuario')) {
        Checkpoints.activate(g, Checkpoints.byId('cp_santuario'));
        Save.write(g);
        this.notify('Checkpoint attivato · Altare del Vincolo', 3.2);
      }
      const trialUnlocked = this.syncTrialUnlock();
      if (trialUnlocked) {
        this.notify('Il Monumento ricorda il Custode. La sua anima ti attende nell’arena.');
        Save.write(g);
      }
      this.monumentAnimT = 2.0;
      if (window.AudioFX) AudioFX.play('crystal');
      this.fx.burst(this.shrine.x, this.shrine.y - 2, 22, ['✦', '*', '+', '◇'], '#ffd36e', 150, 17, 0.75);
      this.shrineMenu = true; return;
    }
    for (const c of this.chests) {
      if (!g.relics.has(c.id) && U.dist(p, c) < 70) {
        g.relics.add(c.id); const reward = p.addEssence(c.essence);
        this.fx.burst(c.x, c.y, 16, ['*', '+', '$', '°'], '#ffd54f', 120, 16, 0.6);
        this.notify(`Apri "${c.label}": +${reward} Essenze!`);
        if (c.item && ITEMS[c.item]) {
          const it = ITEMS[c.item]; if (!p.items.some(x => x.key === it.key)) p.items.push({ ...it });
          this.lorePanel = { title: it.name, sub: it.sub, text: it.lore, icon: it.icon };
        }
        Save.write(g);
        return;
      }
    }
    for (const pr of this.props) {
      if (pr.lootKey && !g.relics.has(pr.id) && U.dist(p, pr) < 75) {
        const it = ITEMS[pr.lootKey];
        if (!it) { this.notify(`Contenuto non disponibile: ${pr.lootKey}`); return; }
        g.relics.add(pr.id);
        if (!p.items.some(x => x.key === it.key)) p.items.push({ ...it });
        if (pr.lootKey === 'estus_flask') {
          p.estusOwned = true; p.flasks = p.maxFlasks; p.syncEstusControl();
        }
        if (window.AudioFX) AudioFX.play('pickup');
        this.fx.burst(pr.x, pr.y, 14, ['*', '+', '°'], '#ffd54f', 120, 15, 0.55);
        this.lorePanel = { title: it.name, sub: it.sub, text: it.lore, icon: it.icon };
        Save.write(g);
        this.notify(`Raccolto: ${it.name}`);
        return;
      }
      if (pr.loreKey && U.dist(p, pr) < 75) {
        const entry = LORE.codex[pr.loreKey];
        if (entry) {
          if (!g.loreFound.has(pr.loreKey)) { g.loreFound.add(pr.loreKey); p.addEssence(20); Save.write(g); }
          this.lorePanel = entry;
          return;
        }
      }
    }
    if (this.bossAliveHere && !this.fightStarted && this.fogGate && this.fogGate.distTo(p.x, p.y) < 110) {
      this.startBossFight(); return;
    }
    if (this.portal && U.dist(p, this.portal) < this.portal.r) {
      this.activatePortal();
      return;
    }
    for (const ex of this.exits) {
      if (U.dist(p, ex) < ex.r + 18) {
        this.activateExit(ex);
        return;
      }
    }
  }

  activatePortal() {
    const g = this.game;
    if (!this.portal) return;
    if (window.PassageFX && PassageFX.isDemoLocked(this.portal)) {
      if (window.AudioFX) AudioFX.tone(92, 0.35, 'triangle', 0.04, 62);
      this.notify('Un sigillo antico sbarra questo cammino — oltre i confini della Demo.', 3.4);
      return;
    }
    if (!this.exitUnlocked(this.portal)) {
      this.notify('Il portale è sigillato.');
      return;
    }
    g.setScene(new WorldScene(g, this.portal.to, this.portal.sx, this.portal.sy));
  }

  activateExit(ex) {
    const g = this.game;
    if (!ex) return;
    if (window.PassageFX && PassageFX.isDemoLocked(ex)) {
      if (window.AudioFX) AudioFX.tone(92, 0.35, 'triangle', 0.04, 62);
      this.notify('Un sigillo antico sbarra questo cammino — oltre i confini della Demo.', 3.4);
      return;
    }
    if (ex.shortcutId && !g.shortcuts.has(ex.shortcutId)) {
      if (ex.side === 'locked') { this.notify('Non si apre da questo lato.'); return; }
      g.shortcuts.add(ex.shortcutId); Save.write(g);
      this.fx.burst(ex.x, ex.y, 20, ['*', '+', '#'], '#ffd54f', 140, 16, 0.6);
      this.notify('Scorciatoia sbloccata permanentemente!');
    }
    if (!this.exitUnlocked(ex)) {
      this.notify(ex.reqBosses ? 'Sigillato: sconfiggi i 4 Signori (Rabbia, Paura, Invidia, Avidità).' : 'Passaggio sigillato finché il Signore di questa zona vive.');
      return;
    }
    g.setScene(new WorldScene(g, ex.to, ex.sx, ex.sy));
  }

  toggleEquip(it) {
    if (!it || !it.key || !it.equip) {
      this.notify('Questo oggetto non può essere equipaggiato.');
      return;
    }
    const p = this.player;
    if (!Array.isArray(p.equipped)) p.equipped = [];
    const idx = p.equipped.indexOf(it.key);
    if (it.slot === 'weapon') {
      if (p.weaponKey === it.weapon) {
        this.notify(`${it.name} è già in uso.`);
        return;
      }
      p.equipped = p.equipped.filter(key => !ITEMS[key] || ITEMS[key].slot !== 'weapon');
      p.equipped.push(it.key);
      p.weaponKey = WEAPONS[it.weapon] ? it.weapon : 'lamento';
      this.notify(`Arma impugnata: ${it.name}`);
    } else if (it.slot === 'armor') {
      if (idx >= 0) {
        p.equipped.splice(idx, 1);
        this.notify(`Rimosso: ${it.name}`);
      } else {
        p.equipped = p.equipped.filter(key => !ITEMS[key] || ITEMS[key].slot !== 'armor');
        p.equipped.push(it.key);
        this.notify(`Armatura indossata: ${it.name}`);
      }
    } else if (idx >= 0) {
      p.equipped.splice(idx, 1);
      this.notify(`Rimosso: ${it.name}`);
    } else {
      p.equipped.push(it.key);
      this.notify(`Equipaggiato: ${it.name}`);
    }
    p.hp = Math.min(p.hp, p.maxHp);
    this.uiFlash = { t: 0.45, col: '#b9e3c6', area: 'inv' };
    Save.write(this.game);
  }

  buy(u) {
    const p = this.player;
    if (!u || !p.up || !Object.prototype.hasOwnProperty.call(p.up, u.id)) return;
    const lv = Math.max(0, Number(p.up[u.id]) || 0), cost = upgradeCost(p.level);
    if (lv >= u.max) { this.notify(`${u.name} ha raggiunto il limite.`); return; }
    if (p.essence < cost) { this.notify(`Servono ${cost} essenze per migliorare ${u.name}.`); return; }
    const oldHp = p.maxHp, oldEnergy = p.maxEnergy, oldStamina = p.maxStamina;
    p.essence -= cost; p.up[u.id] = lv + 1;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp - oldHp);
    p.energy = Math.min(p.maxEnergy, p.energy + p.maxEnergy - oldEnergy);
    p.stamina = Math.min(p.maxStamina, p.stamina + p.maxStamina - oldStamina);
    this.notify(`${u.name} sale a ${p.statValue(u.id)}. ${cost} essenze spese.`);
    this.uiFlash = { t: 0.55, col: '#e7c982', area: 'shrine' };
    this.monumentAnimT = 1.4;
    if (window.AudioFX) AudioFX.play('crystal');
    if (this.shrine && this.fx) this.fx.burst(this.shrine.x, this.shrine.y - 2, 16, ['✦', '*', '+'], '#ffd36e', 140, 16, 0.6);
    Save.write(this.game);
  }

  buyWeapon(key, improve = false) {
    const p = this.player, weapon = WEAPONS[key], item = p.items.find(it => it.weapon === key);
    if (!weapon || !item) { this.notify('Quest’arma non appartiene al pellegrino.'); return; }
    if (!improve) {
      if (p.weaponKey === key) { this.notify(`${item.name} è già in uso.`); return; }
      p.equipped = (p.equipped || []).filter(eq => !ITEMS[eq] || ITEMS[eq].slot !== 'weapon');
      p.equipped.push(item.key);
      p.weaponKey = key;
      this.notify(`Arma impugnata: ${item.name}`);
      Save.write(this.game);
      return;
    }
    if (p.weaponKey !== key) { this.notify('Impugna quest’arma prima di migliorarla.'); return; }
    const level = Math.max(0, Number(p.weaponLevels[key]) || 0);
    if (level >= WEAPON_MAX_LEVEL) { this.notify(`${item.name} ha raggiunto il livello massimo.`); return; }
    const cost = weaponUpgradeCost(level);
    if (p.essence < cost) { this.notify(`Servono ${cost} essenze per migliorare ${item.name}.`); return; }
    p.essence -= cost;
    p.weaponLevels[key] = level + 1;
    this.notify(`${item.name} +${level + 1}: ${cost} essenze spese.`);
    this.uiFlash = { t: 0.55, col: '#e7c982', area: 'shrine' };
    this.monumentAnimT = 1.4;
    if (window.AudioFX) AudioFX.play('crystal');
    if (this.shrine && this.fx) this.fx.burst(this.shrine.x, this.shrine.y - 2, 16, ['✦', '*', '+'], '#ffd36e', 140, 16, 0.6);
    Save.write(this.game);
  }

  travelTo(zid) {
    if (zid === this.zoneId) { this.bonfireMenu = false; return; }
    const Z = WORLD_ZONES[zid];
    this.game.setScene(new WorldScene(this.game, zid, Z.bonfire.x, Z.bonfire.y + 65));
  }

  drawWorld(r) {
    const B = AsciiFX.BIOMES[this.biomeKey] || AsciiFX.BIOMES.hub;
    const t = this.t, g = this.game;
    const bgImg = Assets.img('bg_' + this.zoneId);
    const artOn = this.art && bgImg;
    if (artOn) {
      // L'illustrazione copre tutto il mondo (non lo schermo): si ritaglia solo la parte inquadrata
      const kx = bgImg.width / this.Z.w, ky = bgImg.height / this.Z.h;
      r.g.drawImage(bgImg, this.cam.x * kx, this.cam.y * ky, U.W * kx, U.H * ky, this.cam.x, this.cam.y, U.W, U.H);
      if (window.Awaken) Awaken.draw(this, r.g, kx, ky); // fondale «risvegliato» dopo la Regina
      if (window.SanctuaryAwakenFX) SanctuaryAwakenFX.drawVividBg(this, r.g, kx, ky); // fondale «risvegliato» del Santuario
    } else if (bgImg) { r.g.drawImage(bgImg, this.cam.x, this.cam.y, U.W, U.H); }
    else { this.floor(r, B.floorA, B.floorB); }
    if (!artOn) AsciiFX.denseFloor(r, t, this.biomeKey, this.bounds, this.cam);
    if (window.PetalFX) PetalFX.drawGround(this, r); // petali posati (Regina sconfitta)
    if (artOn && this.waterFx.length) EnvFX.drawWater(this, r); // l'acqua dell'illustrazione ondeggia (sotto a tutto il resto)
    if (artOn && window.GardenFX) GardenFX.drawGround(this, r); // riflessi sull'acqua, alone e distorsione dei portali
    if (window.AtmosphereFX) AtmosphereFX.drawBack(this, r); // fasci volumetrici, foschia bassa e scie di vento

    // Muri, fiumi di lava e acquitrini
    for (const w of this.walls) {
      if (w.hidden) continue;
      if (w.x + w.w < this.cam.x - 40 || w.x > this.cam.x + U.W + 40 || w.y + w.h < this.cam.y - 40 || w.y > this.cam.y + U.H + 40) continue;
      if (w.lava) {
        r.rect(w.x, w.y, w.w, w.h, '#420a04');
        r.rect(w.x + 4, w.y + 6, w.w - 8, w.h - 12, '#b71c1c', 0.65 + 0.15 * Math.sin(t * 4));
      } else if (w.water) {
        r.rect(w.x, w.y, w.w, w.h, '#091522');
        r.rect(w.x + 4, w.y + 6, w.w - 8, w.h - 12, '#162d3d', 0.7);
      } else {
        r.rect(w.x, w.y, w.w, w.h, B.wall);
        r.rect(w.x, w.y + w.h - 6, w.w, 6, U.mix(B.glyphColor, '#000000', 0.55));
      }
    }

    // Passaggi tra zone e sigilli di chiusura gotici (sostituisce le vecchie frecce/scritte flottanti)
    if (window.PassageFX) {
      PassageFX.drawWorld(this, r, t);
    } else {
      for (const ex of this.exits) {
        if (this.art) continue;
        const open = this.exitUnlocked(ex);
        r.circle(ex.x, ex.y, 34, open ? '#140826' : '#180a0a', 0.85, open ? 20 : 6);
        if (open) AsciiFX.ritualCircle(r, ex.x, ex.y, 40, t, B.accent, ['*', '~', '+']);
      }
    }

    // Barriera di nebbia magica dinamica (sostituisce la vecchia linea viola e il cerchio trigger)
    if (window.FogGateFX && this.fogGate) FogGateFX.draw(this, r);

    // Il Monumento e il Checkpoint vengono disegnati in base alla profondità del personaggio.
    const monument = this.monumentLayout();
    if (monument && this.player.y > monument.baseY) this.drawMonument(r, t);
    if (this.checkpointObj && !this.checkpointObj.isMonument && window.Checkpoints && this.player.y > this.checkpointObj.y + 8) Checkpoints.draw(this, r, t);

    // Falò / Altare reale della zona
    const drawAlt = this.activeAltar;
    if (drawAlt) {
      const bf = drawAlt;
      if (this.bonfireLit) {
        AsciiFX.ritualCircle(r, bf.x, bf.y + 6, 38, t * 0.8, '#ffb74d', ['*', '^', '+']);
        AsciiFX.prop(r, 'bonfire', bf.x, bf.y, t, '#ff9800');
      } else {
        AsciiFX.prop(r, 'tomb', bf.x, bf.y, t, '#666');
      }
    }

    if (this.meadow) this.meadow.draw(r, t);
    for (const c of this.canopies) c.drawGround(r);

    // Forzieri
    for (const c of this.chests) {
      const opened = g.relics.has(c.id);
      AsciiFX.prop(r, opened ? 'chestOpen' : 'chest', c.x, c.y, t, opened ? '#777' : '#ffd54f');
      if (c.item && !opened && ITEMS[c.item]) { const ic = Assets.img(ITEMS[c.item].icon); if (ic) r.spriteBox(ic, c.x, c.y - 58 + Math.sin(t * 2.4) * 4, 40, 40); }
    }

    // Prop naturali (visibili in camera)
    const visProps = this.props.filter(pr => pr.x > this.cam.x - 80 && pr.x < this.cam.x + U.W + 80 && pr.y > this.cam.y - 80 && pr.y < this.cam.y + U.H + 120);
    visProps.sort((a, b) => a.y - b.y);
    for (const pr of visProps) {
      const collected = pr.lootKey && g.relics.has(pr.id);
      if (!pr.asciiHidden) {
        AsciiFX.prop(r, pr.t, pr.x, pr.y, t, pr.loreKey ? '#9c6ade' : collected ? '#666' : pr.lootKey ? '#ffd54f' : B.glyphColor);
      }
    }

    if (this.trialAvailable) {
      const spirit = this.trialSoul, pulse = 0.78 + Math.sin(t * 3.0) * 0.16;
      const meta = window.BossChallenge ? BossChallenge.metaOf(this.bossDefId, g) : { name: 'Custode della Soglia', color: '#d8c6ff', glow: '#9c6bff' };
      const tier = window.BossChallenge ? BossChallenge.nextTierOf(g, this.bossDefId) : ((Number(g.tutBossTrialWins) || 0) + 1);
      AsciiFX.ritualCircle(r, spirit.x, spirit.y + 12, 42 + Math.sin(t * 2.2) * 5, -t * 0.85, meta.color, ['✦', '·', '+', '*']);
      AsciiFX.ritualCircle(r, spirit.x, spirit.y + 12, 24, t * 1.4, '#efe7d6', ['*', '·', 'o']);
      AsciiFX.art(r, 'remembranceSoul', spirit.x, spirit.y - 26 + Math.sin(t * 2.4) * 5, { size: 7.5, color: meta.color, alpha: pulse, glow: meta.glow, t, wave: 1.5 });
      r.text(`RIMEMBRANZA · GRADO ${tier}`, spirit.x, spirit.y - 84, { size: 10.5, align: 'center', color: '#efe7d6', glow: meta.glow, alpha: pulse, bold: true });
      r.text(meta.name.toUpperCase(), spirit.x, spirit.y - 70, { size: 9.5, align: 'center', color: meta.color, alpha: pulse * 0.9 });
      r.light(spirit.x, spirit.y - 10, 120 + Math.sin(t * 2.8) * 16, meta.glow, 0.28);
    }

    // Macchia delle essenze perse nel punto di morte
    if (g.bloodstain && g.bloodstain.zone === this.zoneId) {
      const bs = g.bloodstain;
      AsciiFX.ritualCircle(r, bs.x, bs.y, 26 + Math.sin(t * 4) * 3, -t * 2, '#ffd54f', ['✦', '*', '+']);
      r.circle(bs.x, bs.y, 12, '#7b1fa2', 0.75, 16);
      r.text('✦', bs.x, bs.y, { size: 16, align: 'center', baseline: 'middle', color: '#ffd54f', bold: true });
      r.light(bs.x, bs.y, 90, '#ffd54f', 0.25);
    }

    // Nemici, Boss, Giocatore, Proiettili
    for (const e of this.enemies) e.draw(r);
    if (this.boss) {
      if (!this.boss.dead) AsciiFX.ritualCircle(r, this.boss.x, this.boss.y + 8, this.boss.r + 18, t, this.boss.color, ['*', '~', '#', '+']);
      this.boss.draw(r);
    }
    this.player.draw(r);
    if (monument && this.player.y <= monument.baseY) this.drawMonument(r, t);
    if (this.checkpointObj && !this.checkpointObj.isMonument && window.Checkpoints && this.player.y <= this.checkpointObj.y + 8) Checkpoints.draw(this, r, t);
    // Profondità di campo: se il giocatore è dietro un oggetto alto, la sagoma dell'oggetto lo copre
    if (artOn && this.Z.col) {
      const G = r.g, kx = bgImg.width / this.Z.w, ky = bgImg.height / this.Z.h;
      // vale per giocatore, nemici e boss: la sagoma si ridisegna solo attorno a chi sta dietro
      const actors = [this.player, ...(this.enemies || []).filter(e => !e.dead), ...(this.boss && !this.boss.dead ? [this.boss] : [])];
      for (const o of this.Z.col.occ) {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const q of o.poly) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
        const behind = actors.filter(p => p.y < o.b && p.x > x0 - 40 && p.x < x1 + 40 && p.y > y0 - 10 && p.y - 90 < y1);
        if (!behind.length) continue;
        G.save(); G.globalAlpha = o.a == null ? 1 : o.a; G.beginPath(); o.poly.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); G.clip();
        G.beginPath(); for (const p of behind) { const w = (p.r || 12) * 3; G.rect(p.x - 80, p.y - 210, 160, 230); } G.clip();
        const occSrc = window.SanctuaryAwakenFX
          ? SanctuaryAwakenFX.vividSrc(this, window.Awaken ? Awaken.src(this, bgImg) : bgImg)
          : (window.Awaken ? Awaken.src(this, bgImg) : bgImg);
        const okx = occSrc.width / this.Z.w, oky = occSrc.height / this.Z.h;
        G.drawImage(occSrc, x0 * okx, y0 * oky, (x1 - x0) * okx, (y1 - y0) * oky, x0, y0, x1 - x0, y1 - y0); G.restore();
      }
    }
    if (window.PetalFX) PetalFX.drawAir(this, r); // petali in caduta
    if (window.GardenFX) GardenFX.drawAir(this, r); // pulviscolo, scintillii, vuoto galattico, particelle dei portali
    if (this.fogFx) EnvFX.drawFog(this, r, t); // nebbia bassa: vela appena personaggi e nemici, resta sotto le chiome
    for (const c of this.canopies) c.draw(r, t);
    if (window.AtmosphereFX) AtmosphereFX.drawFront(this, r); // pulviscolo illuminato, cenere/spore e particelle post-purificazione
    for (const pr of visProps) {
      if (!pr.asciiHidden || !pr.lootKey || g.relics.has(pr.id)) continue;
      const x = pr.x + 22, y = pr.y - 28 + Math.sin(t * 3) * 2;
      r.circle(x, y, 15, '#ffd54f', 0.12 + Math.sin(t * 4) * 0.04);
      r.text('⚗', x, y, { size: 18, align: 'center', baseline: 'middle', color: '#ffe082', glow: '#ffb300' });
    }
    this.projectiles.forEach(p => p.draw(r));

    // LUCI AMBIENTALI DINAMICHE (torce, falò, altare, anima del giocatore, boss, cristalli)
    r.light(this.player.x, this.player.y - 6, this.player.hasEq('lanterna') ? 260 : 150, g.soul.glow, this.player.hasEq('lanterna') ? 0.30 : 0.22);
    const lightAlt = this.activeAltar;
    if (lightAlt && this.bonfireLit) r.light(lightAlt.x, lightAlt.y - 8, 190 + Math.sin(t * 8) * 14, '#ff9800', 0.34);
    if (this.checkpointObj && window.Checkpoints) Checkpoints.drawLight(this, r, t);
    if (window.PassageFX) PassageFX.drawLights(this, r, t);
    const awk = this.awaken;
    if (this.zoneId === 'santuario' && window.SanctuaryAwakenFX) {
      SanctuaryAwakenFX.drawWorldLights(this, r, t);
    } else {
      const lit0 = this.monumentLit(), flare = awk && awk.ign ? Math.max(0, 1 - (awk.t - 2.6) / 1.6) : 0;
      const monumentLight = this.monumentLayout();
      if (monumentLight) {
        const lightColor = lit0 > 0 ? '#ffd36e' : '#87909d';
        const lightRadius = lit0 > 0 ? monumentLight.discR * (3.4 + lit0 * 2 + flare * 5) : 34;
        r.light(monumentLight.discX, monumentLight.discY, lightRadius, lightColor, lit0 > 0 ? 0.08 + 0.22 * lit0 + 0.4 * flare : 0.035);
      }
      for (const L of (this.Z.lights || [])) {
        const pad = Math.max(200, (L.r || 160) + 40);
        if (L.x > this.cam.x - pad && L.x < this.cam.x + U.W + pad && L.y > this.cam.y - pad && L.y < this.cam.y + U.H + pad) {
          const sh = this.shrine, Rw = awk && awk.ign && sh ? (awk.t - 2.6) * 520 : -1e4;
          const bst = sh ? Math.exp(-(((Math.hypot(L.x - sh.x, (L.y - sh.y) / 0.8) - Rw) / 130) ** 2)) : 0;
          if (L.fire) {
            const flk = 1 + 0.055 * Math.sin(t * 7.3 + L.x * 0.03) + 0.035 * Math.sin(t * 13.9 + L.y * 0.05) + 0.018 * Math.sin(t * 22.1 + L.x);
            const baseA = L.a != null ? L.a : 0.30;
            r.light(L.x, L.y, (L.r * flk) * (1 + bst * 0.9), L.c, baseA * (0.9 + 0.16 * (flk - 0.92) / 0.18) + 0.3 * bst);
          } else {
            r.light(L.x, L.y, (L.r + Math.sin(t * 9 + L.x) * 12) * (1 + bst * 0.9), L.c, (L.a != null ? L.a : 0.30) + 0.3 * bst);
          }
        }
      }
      if (awk && awk.ign && this.shrine) { // anello di luce dell'onda d'urto
        const sh = this.shrine, Rw = (awk.t - 2.6) * 520;
        if (Rw < 1150) {
          const G = r.g; G.save(); G.globalCompositeOperation = 'lighter'; G.translate(sh.x, sh.y); G.scale(1, 0.8);
          const gr = G.createRadialGradient(0, 0, Math.max(1, Rw - 120), 0, 0, Rw + 30);
          gr.addColorStop(0, 'transparent'); gr.addColorStop(0.78, g.soul.glow); gr.addColorStop(0.92, '#ffffff'); gr.addColorStop(1, 'transparent');
          G.globalAlpha = 0.45 * (1 - Rw / 1150); G.fillStyle = gr; G.beginPath(); G.arc(0, 0, Rw + 30, 0, 7); G.fill(); G.restore();
        }
      }
    }
    if (this.boss && !this.boss.dead) {
      const radius = this.boss.tutorial ? 130 : 210;
      const strength = this.boss.tutorial ? (this.boss.phaseTwo ? 0.16 : 0.08) : 0.28;
      r.light(this.boss.x, this.boss.y, radius, this.boss.color, strength);
    }
    if (this.dbg) {
      const G = r.g; G.save(); G.lineWidth = 2;
      G.strokeStyle = '#ff1744'; for (const w of this.walls) G.strokeRect(w.x, w.y, w.w, w.h);
      const C = this.Z.col;
      if (C) {
        const path = (pts, close) => { G.beginPath(); pts.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); if (close) G.closePath(); G.stroke(); };
        G.strokeStyle = '#ff1744'; path(C.outer, true);
        G.strokeStyle = '#00e5ff'; C.ell.forEach(e => path(e, true)); (C.polys || []).forEach(e => path(e, true));
        G.strokeStyle = '#ffd600'; C.caps.forEach(s => { G.beginPath(); G.arc(s[0], s[1], s[4], 0, 7); G.arc(s[2], s[3], s[4], 0, 7); G.stroke(); G.beginPath(); G.moveTo(s[0], s[1]); G.lineTo(s[2], s[3]); G.stroke(); });
        G.strokeStyle = '#e040fb'; C.occ.forEach(o => path(o.poly, true));
      }
      G.strokeStyle = '#00e5ff'; for (const o of this.obstacles) { G.beginPath(); G.arc(o.x, o.y, o.r, 0, 7); G.stroke(); }
      G.strokeStyle = '#76ff03'; for (const ex of this.exits) { G.beginPath(); G.arc(ex.x, ex.y, ex.r, 0, 7); G.stroke(); }
      G.restore();
    }
    for (const pr of visProps) {
      if (pr.t === 'brazier') r.light(pr.x, pr.y - 12, 145 + Math.sin(t * 9 + pr.x) * 12, '#ff7043', 0.28);
      else if (pr.t === 'loreStone') r.light(pr.x, pr.y - 10, 105, '#b388ff', 0.2);
      else if (pr.t === 'crystal') r.light(pr.x, pr.y - 10, 95, B.accent, 0.14);
    }
  }

  drawDemoEnd(r) {
    const ui = window.GothicUI, S = ui ? ui.SERIF : 'Georgia, serif';
    r.rect(0, 0, 960, 540, '#030206', 0.72);
    if (ui) {
      ui.panel(r, 180, 118, 600, 304, { accent: '#c4233e' });
      ui.header(r, 180, 134, 600, 'VHARGOTH', `Fine della Demo · v${GAME.version}`, '#e7c982');
    } else {
      r.text('VHARGOTH', 480, 170, { size: 44, align: 'center', color: '#efe7d6', bold: true });
    }
    r.g.save();
    r.g.font = `italic 14.5px ${S}`; r.g.textAlign = 'center'; r.g.fillStyle = '#e8dfd0';
    r.g.fillText('Il Monumento del Vincolo si è risvegliato: il viaggio è appena cominciato.', 480, 268);
    r.g.font = `400 13px ${S}`; r.g.fillStyle = '#cfd5e0';
    r.g.fillText('Grazie per aver giocato!', 480, 298);
    r.g.restore();
    const prompt = this.game.input.touchMode ? 'Tocca per continuare a esplorare' : '[Invio] Continua a esplorare il Santuario';
    if (ui) ui.button(r, 310, 344, 340, 40, prompt, true, 'gold');
    else r.text(prompt, 480, 372, { size: 13, align: 'center', color: '#e7c982', bold: true });
  }

  drawBossIntro(r) {
    const intro = this.bossIntro, b = intro.boss, t = intro.elapsed, dur = intro.duration, u = U.clamp(t / Math.max(0.01, dur), 0, 1);
    const ui = window.GothicUI, S = ui ? ui.SERIF : 'Georgia, serif';
    // Bande cinematografiche e leggero oscuramento iniziale
    const veil = u < 0.2 ? (1 - u / 0.2) * 0.52 : 0;
    if (veil > 0.01) r.rect(0, 0, U.W, U.H, '#030206', veil);
    const barAmt = Math.min(U.clamp(u / 0.14, 0, 1), U.clamp((1 - u) / 0.18, 0, 1));
    if (barAmt > 0) {
      r.rect(0, 0, U.W, 40 * barAmt, '#000', 0.88);
      r.rect(0, U.H - 40 * barAmt, U.W, 40 * barAmt, '#000', 0.88);
    }
    // Titolo gotico del boss
    const titleAlpha = Math.min(U.clamp((u - 0.34) / 0.2, 0, 1), U.clamp((0.96 - u) / 0.2, 0, 1));
    if (titleAlpha <= 0.01) return;
    const G = r.g, col = b.color || '#c4233e';
    const band = G.createLinearGradient(0, 198, 0, 304);
    band.addColorStop(0, 'rgba(3,2,6,0)');
    band.addColorStop(0.5, `rgba(5,3,8,${0.76 * titleAlpha})`);
    band.addColorStop(1, 'rgba(3,2,6,0)');
    G.fillStyle = band; G.fillRect(0, 198, U.W, 106);
    if (ui) {
      ui.divider(r, 480, 208, 250 * titleAlpha, col, 0.85 * titleAlpha);
      ui.divider(r, 480, 294, 250 * titleAlpha, col, 0.85 * titleAlpha);
    }
    G.save();
    G.globalAlpha = titleAlpha; G.textAlign = 'center'; G.textBaseline = 'middle';
    G.font = `400 32px ${S}`; G.fillStyle = '#efe7d6'; G.shadowColor = col; G.shadowBlur = 16;
    G.fillText(b.name.toUpperCase(), 480, 240);
    G.shadowBlur = 0; G.font = `italic 13px ${S}`; G.fillStyle = '#d4c9c2';
    G.fillText(intro.sub || b.emotion || '', 480, 272);
    if (intro.trial && b.challengeLevel > 0) {
      G.font = `400 10.5px ${S}`; G.fillStyle = '#e7c982';
      G.fillText(`RIMEMBRANZA · GRADO ${b.challengeLevel}`, 480, 218);
    }
    G.restore();
  }

  drawOverlay(r) {
    if (window.GAME_DEMO && this.demoEnd === 1 && !this.shrineMenu) this.drawDemoEnd(r);
    if (this.awaken) this.drawAwakenOverlay(r);
    if (this.particlesOn() && !this.amb && !this.bossBattleActive && this.ambientFogAlpha > 0.05) AsciiFX.weather(r, this.t, this.biomeKey); // sospeso durante le boss battle per visibilità nitida
    const p = this.player, g = this.game;

    // Telegrafi Boss & Barra Boss gotica monumentale
    const ui = window.GothicUI;
    if (this.boss && !this.boss.dead) {
      const b = this.boss;
      for (const h of b.hazards) AsciiFX.groundWarning(r, h.x, h.y, h.r, 1 - h.t / h.max, b.color);
      if (b.telegraph) AsciiFX.telegraphLine(r, b.telegraph.x0, b.telegraph.y0, b.telegraph.x1, b.telegraph.y1, '#ff5252', this.t);
      const touch = !!g.input.touchMode;
      const bx = touch ? 240 : 224, by = touch ? 470 : 487, bw = touch ? 480 : 512, bh = touch ? 13 : 14;
      const nameY = touch ? 456 : 472, hpY = touch ? 457 : 473;
      const bossHpRatio = U.clamp(b.hp / Math.max(1, b.maxHp), 0, 1);
      const hpLabel = `${Math.ceil(b.hp)} / ${b.maxHp}`;
      if (ui) {
        const gy0 = touch ? 438 : 452, gy1 = touch ? 498 : 516, gx0 = touch ? 212 : 192, gw = touch ? 536 : 576;
        const bg = r.g.createLinearGradient(0, gy0, 0, gy1);
        bg.addColorStop(0, 'rgba(5,3,8,0)');
        bg.addColorStop(0.35, 'rgba(5,3,8,0.88)');
        bg.addColorStop(0.75, 'rgba(5,3,8,0.88)');
        bg.addColorStop(1, 'rgba(5,3,8,0)');
        r.g.fillStyle = bg; r.g.fillRect(gx0, gy0, gw, gy1 - gy0);
        ui.divider(r, 480, touch ? 464 : 480, touch ? 210 : 230, b.rage ? '#ff8fa3' : '#c4233e', 0.46);
        const bossLagRatio = this.bossHpLag != null ? U.clamp(this.bossHpLag / Math.max(1, b.maxHp), bossHpRatio, 1) : bossHpRatio;
        const pulse = b.rage ? (0.65 + 0.35 * Math.sin(this.t * 6)) : 0;
        ui.bar(r, bx, by, bw, bh, bossHpRatio, b.rage ? '#7a0c1e' : '#5f0d1e', b.color, {
          ornaments: true, ornColor: b.rage ? '#ff8fa3' : '#e7c982', ticks: true,
          border: b.rage ? `rgba(255,143,163,${0.65 + pulse * 0.3})` : 'rgba(216,222,232,0.68)',
          lag: bossLagRatio, lagColor: 'rgba(248,228,186,0.78)'
        });
        r.g.save(); r.g.font = `400 ${touch ? 12.5 : 13.5}px ${ui.SERIF}`; r.g.textAlign = 'center'; r.g.fillStyle = '#efe7d6';
        r.g.shadowColor = b.color; r.g.shadowBlur = b.rage ? 14 : 10;
        const suffix = b.rage ? ' · FASE II' : '';
        r.g.fillText(`${b.name.toUpperCase()}${suffix}`, 480, nameY);
        r.g.restore();
        r.g.save(); r.g.font = `bold ${touch ? 9.5 : 10}px monospace`; r.g.textAlign = 'right'; r.g.fillStyle = '#efe7d6'; r.g.globalAlpha = 0.90;
        r.g.fillText(hpLabel, bx + bw, hpY);
        r.g.restore();
        if (b.challengeLevel > 0) ui.badge(r, bx, nameY, `RIMEMBRANZA ${b.challengeLevel}`, '#e7c982', 'left');
        if (b.ngPlusContext > 0) {
          if (touch) ui.badge(r, 480, 493, `NG+${b.ngPlusContext}`, '#ff8fa3', 'center');
          else ui.badge(r, bx + bw + 14, by + bh / 2, `NG+${b.ngPlusContext}`, '#ff8fa3', 'left');
        }
      } else {
        r.bar(bx, by, bw, bh, bossHpRatio, b.color);
        r.text(`${b.name}  (${hpLabel})`, 480, nameY, { align: 'center', size: 12 });
      }
      if (b.tutorial) {
        const attack = g.input.gpActive ? `[${g.input.prompt('attack')}]` : '[Spazio/Click]';
        const dodge = g.input.gpActive ? `[${g.input.prompt('dash')}]` : '[Shift]';
        const hints = [
          `CUSTODE: "Osserva la preparazione e schiva con ${dodge}!"`,
          `CUSTODE: "Evita il fendente, poi colpisci con ${attack} durante il recupero!"`,
          'CUSTODE: "Non avere fretta: la lama lascia sempre un’apertura."'
        ];
        r.rect(190, 14, 580, 26, '#080510', 0.82);
        if (ui) {
          ui.divider(r, 480, 14, 240, '#c4233e', 0.5);
          ui.divider(r, 480, 40, 240, '#c4233e', 0.5);
        }
        r.text(hints[Math.floor(this.t / 4.5) % hints.length], 480, 31, { size: 12, align: 'center', color: '#80d8ff', bold: true });
      }
      if (this.bossIntroT > 0 && !b.tutorial && !this.bossIntro) {
        const ak = this.Z.bossKey === 'final' ? 'final_' + g.soul.ending : this.Z.bossKey;
        AsciiFX.art(r, ak, 480, 150, { size: 15, color: b.color, alpha: 0.9, glow: b.color, t: this.t, wave: 2 });
        r.text(b.name, 480, 250, { size: 40, align: 'center', color: b.color }); r.text(b.emotion, 480, 285, { size: 16, align: 'center' });
      }
      if (b.dead) {
        if (ui && ui.bossVictoryBanner) {
          const vA = U.clamp((this.fightEnd || 0.4) / 0.55, 0, 1);
          ui.bossVictoryBanner(r, b.tutorial ? 'PROVA SUPERATA' : 'SIGNORE SCONFITTO', b.name || '', vA, b.tutorial ? '#e7c982' : '#f0ca78');
        } else {
          AsciiFX.art(r, 'soul', 480, 180, { size: 13, color: '#ffd54f', alpha: 0.85, glow: '#ffd54f', t: this.t });
          r.text(b.tutorial ? 'PROVA SUPERATA!' : 'SIGNORE SCONFITTO', 480, 270, { size: 34, align: 'center', color: '#ffd54f' });
        }
      }
    } else {
      if (ui) {
        const zlbl = `${this.Z.name.toUpperCase()}`;
        const hg = r.g.createLinearGradient(320, 0, 640, 0);
        hg.addColorStop(0, 'rgba(6,4,9,0)');
        hg.addColorStop(0.25, 'rgba(6,4,9,0.52)');
        hg.addColorStop(0.75, 'rgba(6,4,9,0.52)');
        hg.addColorStop(1, 'rgba(6,4,9,0)');
        r.g.fillStyle = hg; r.g.fillRect(320, 4, 320, 32);
        r.g.save(); r.g.font = `400 12px ${ui.SERIF}`; r.g.textAlign = 'center'; r.g.textBaseline = 'middle';
        r.g.fillStyle = '#efe7d6'; r.g.shadowColor = this.accent || '#c4233e'; r.g.shadowBlur = 8;
        r.g.fillText(zlbl, 480, 17); r.g.restore();
        if (this.Z.sub) r.text(this.Z.sub, 480, 30, { size: 8.5, align: 'center', color: '#a8a2b2' });
        ui.divider(r, 480, 36, 110, '#c4233e', 0.42);
      } else {
        r.text(`${this.Z.name.toUpperCase()} — ${this.Z.sub}`, 480, 22, { size: 13, align: 'center', color: this.accent, glow: this.accent, bold: true });
      }
      if (this.Z.tutorialHint) {
        r.rect(120, 482, 720, 26, '#080510', 0.82);
        if (ui) ui.divider(r, 480, 482, 300, '#c4233e', 0.55);
        else AsciiFX.box(r, 120, 482, 720, 26, '#80d8ff', 0.7);
        r.text(this.Z.tutorialHint, 480, 499, { size: 10.5, align: 'center', color: '#d8dee8', bold: true });
      }
    }

    this.drawAreaTitle(r);

    // Prompt contestuali [E] in stile gotico
    if (!this.boss) {
      const drawP = (x, y, txt, col) => ui ? ui.promptPill(r, x, y, txt, col) : r.text(txt, x, y, { align: 'center', color: col });
      if (this.checkpointObj && !this.checkpointObj.isMonument && !this.checkpointMenu && !this.checkpointRest && window.Checkpoints && U.dist(p, this.checkpointObj) < this.checkpointObj.interactR) {
        const cp = this.checkpointObj, lit = Checkpoints.isActivated(g, cp.id);
        const s = r.toScreen(cp.x, cp.y - 104);
        drawP(s.x, s.y, `[${g.input.prompt('interact')}] ${lit ? 'Riposa / Teletrasporto' : 'Attiva Checkpoint'}`, lit ? '#ffd36e' : '#e7c982');
      }
      const alt = this.activeAltar;
      if (alt && U.dist(p, alt) < 90) {
        const s = r.toScreen(alt.x, alt.y - 48);
        drawP(s.x, s.y, alt.requiresBoss && !g.defeated.has(alt.requiresBoss) ? 'Altare spento (sconfiggi il Boss)' : `[${g.input.prompt('interact')}] ${alt.name}`, '#e7c982');
      }
      if (this.shrine && !this.awaken && U.dist(p, this.shrine) < 118) {
        const s = r.toScreen(this.shrine.x, this.shrine.y - 54);
        drawP(s.x, s.y, g.crystalAwake ? `[${g.input.prompt('interact')}] Monumento del Vincolo · Checkpoint` : `[${g.input.prompt('interact')}] Risveglia il Monumento del Vincolo`, g.crystalAwake ? '#e7c982' : '#d8dee8');
      }
      if (this.trialAvailable && U.dist(p, this.trialSoul) < 135) {
        const s = r.toScreen(this.trialSoul.x, this.trialSoul.y - 72);
        const meta = window.BossChallenge ? BossChallenge.metaOf(this.bossDefId, g) : { name: 'Custode della Soglia', color: '#d8c6ff' };
        drawP(s.x, s.y, `[${g.input.prompt('interact')}] Rimembranza: ${meta.name}`, meta.color);
      }
      for (const c of this.chests) {
        if (!g.relics.has(c.id) && U.dist(p, c) < 70) {
          const s = r.toScreen(c.x, c.y - 34);
          drawP(s.x, s.y, `[${g.input.prompt('interact')}] Apri ${c.label}`, '#e7c982');
        }
      }
      for (const pr of this.props) {
        if (pr.lootKey && !g.relics.has(pr.id) && U.dist(p, pr) < 75) {
          const s = r.toScreen(pr.x, pr.y - 46);
          drawP(s.x, s.y, `[${g.input.prompt('interact')}] Raccogli`, '#e7c982');
        }
        if (pr.loreKey && U.dist(p, pr) < 75) {
          const s = r.toScreen(pr.x, pr.y - 46);
          drawP(s.x, s.y, `[${g.input.prompt('interact')}] Esamina iscrizione`, '#d8b4ff');
        }
      }
      if (this.bossAliveHere && this.fogGate && this.fogGate.distTo(p.x, p.y) < 175) {
        const cp = this.fogGate.closestPoint(p.x, p.y);
        const s = r.toScreen(cp.x, cp.y - (this.fogGate.orientation === 'v' ? 42 : 48));
        const bn = this.Z.bossKey === 'final' ? 'Giudizio Finale' : LORE[this.Z.bossKey].name;
        const lbl = this.Z.bossEntrance
          ? `Attraversa la soglia: ${bn}`
          : `[${g.input.prompt('interact')}] Attraversa la Nebbia: ${bn}`;
        drawP(s.x, s.y, lbl, this.Z.bossEntrance ? '#d8dee8' : '#ff8fa3');
      }
      if (window.PassageFX) {
        PassageFX.drawOverlay(this, r, this.t);
      }
      if (g.bloodstain && g.bloodstain.zone === this.zoneId) {
        const s = r.toScreen(g.bloodstain.x, g.bloodstain.y - 30);
        if (s.x > -80 && s.x < U.W + 80 && s.y > -40 && s.y < U.H + 40) {
          r.text(`✦ Essenze cadute (${g.bloodstain.amount})`, s.x, s.y, { size: 11, align: 'center', color: '#e7c982', bold: true });
        }
      }
    }

    if (this.toastT > 0) {
      const ta = Math.min(1, this.toastT / 0.45);
      const toastY = (this.boss && !this.boss.dead) ? (g.input.touchMode ? 386 : 400) : 442;
      if (ui) ui.toastBanner(r, this.toast, ta, toastY);
      else { r.rect(200, toastY + 3, 560, 34, '#000', 0.85 * ta); r.text(this.toast, 480, toastY + 24, { size: 12, align: 'center', color: '#fff3b0', alpha: ta }); }
    }

    r.text(g.input.touchMode ? 'Stick muovi · Spada · Sfera · Onda · Cura · E' : g.input.gpActive
      ? `Levetta muovi · ${g.input.prompt('attack')} attacco · ${g.input.prompt('sphere')} sfera · ${g.input.prompt('nova')} onda · ${g.input.prompt('flask')} cura · ${g.input.prompt('dash')} schiva · ${g.input.prompt('target')} aggancia · ${g.input.prompt('interact')} interagisci`
      : 'WASD muovi · Spazio/Click spada · Click dx sfera · Q onda · F fiaschetta · Shift schiva · R/rotella aggancia · N mappa · M ASCII', 480, 528, { size: 9.5, align: 'center', color: '#9b95a3' });

    // Modali UI Gotiche (con transizione di apertura fluida)
    const openWrap = fn => (ui && ui.modalOpen) ? ui.modalOpen(r, this.modalFadeT, fn) : fn();
    if (this.lorePanel) {
      r.ui(480, 270, () => openWrap(() => {
        r.rect(0, 0, U.W, U.H, '#030206', 0.52);
        if (ui) {
          ui.panel(r, 130, 136, 700, 258, { accent: '#e7c982' });
          ui.header(r, 130, 144, 700, this.lorePanel.title || 'RELIQUIA', this.lorePanel.sub || 'Frammento di Memoria', '#e7c982');
        } else {
          r.rect(140, 145, 680, 240, '#090612', 0.94);
          AsciiFX.box(r, 140, 145, 680, 240, '#ffd54f', 0.85, this.lorePanel.title);
        }
        const lic = this.lorePanel.icon && Assets.img(this.lorePanel.icon);
        r.wrap(this.lorePanel.text, 174, 224, lic ? 448 : 612, 23, { size: 14, color: '#efe7d6' });
        if (lic) {
          r.rect(650, 206, 152, 142, '#0a070d', 0.85);
          r.g.strokeStyle = 'rgba(231,201,130,0.45)'; r.g.strokeRect(650.5, 206.5, 151, 141);
          r.spriteBox(lic, 726, 277, 134, 124);
        }
        r.text(`[${g.input.prompt('close')} / ${g.input.prompt('confirm')}] Chiudi`, 480, 374, { size: 10.5, align: 'center', color: '#a8a2b2' });
      }));
    }

    if (this.shrineMenu) {
      r.ui(480, 270, () => openWrap(() => {
        r.rect(0, 0, U.W, U.H, '#030206', 0.56);
        const accent = '#c4233e', gold = '#e7c982';
        if (ui) {
          ui.panel(r, 110, 62, 740, 418, { accent });
          ui.header(r, 110, 68, 740, 'MONUMENTO DEL VINCOLO', `Livello ${p.level} · ◈ ${p.essence} Essenze · Carico ${p.equippedLoad.toFixed(1)}/${p.maxLoad.toFixed(1)}`, gold);
          ui.tab(r, 135, 120, 222, 30, 'ATTRIBUTI', this.shrineTab === 'stats', gold);
          ui.tab(r, 369, 120, 222, 30, 'ARMI & FORGIA', this.shrineTab === 'weapons', gold);
          ui.tab(r, 603, 120, 222, 30, 'RIPOSO & VIAGGIO', this.shrineTab === 'checkpoint', '#8fd8ff');
        } else {
          r.rect(130, 75, 700, 400, '#080510', 0.95);
        }
        if (this.shrineTab === 'stats') {
          UPGRADES.forEach((u, k) => {
            const col = k < 5 ? 0 : 1, row = k < 5 ? k : k - 5, x = col === 0 ? 136 : 492, y = 160 + row * 51;
            const lv = Math.max(0, Number(p.up[u.id]) || 0), value = p.statValue(u.id), max = lv >= u.max, cost = upgradeCost(p.level);
            const sel = this.shrineSel === k;
            if (ui) ui.row(r, x, y - 4, 332, 46, sel, gold);
            r.text(`${k + 1}. ${u.name}`, x + 12, y + 12, { size: 12.5, color: max ? '#7a7582' : (sel ? '#fff6e5' : '#e6dfd2'), bold: sel });
            r.text(max ? 'MAX' : `${value}  →  ${value + 1}`, x + 318, y + 12, { size: 12, align: 'right', color: max ? '#7a7582' : (p.essence >= cost ? gold : '#b8b0bd'), bold: true });
            r.text(max ? u.desc : `${upgradePreview(p, u.id)} · ${cost} Essenze`, x + 12, y + 31, { size: 9.8, color: !max && p.essence >= cost ? '#b9e3c6' : '#968f9e' });
          });
        } else if (this.shrineTab === 'weapons') {
          const weapons = p.items.filter(it => it.weapon && WEAPONS[it.weapon]);
          weapons.forEach((it, k) => {
            const y = 164 + k * 102, level = Math.max(0, Number(p.weaponLevels[it.weapon]) || 0), max = level >= WEAPON_MAX_LEVEL;
            const active = p.weaponKey === it.weapon, cost = weaponUpgradeCost(level), wDef = WEAPONS[it.weapon];
            const sel = this.shrineSel === k;
            if (ui) ui.row(r, 136, y - 6, 688, 90, sel, gold);
            const ic = it.icon && Assets.img(it.icon);
            if (ic) r.spriteBox(ic, 180, y + 39, 62, 62);
            const pips = Array.from({ length: WEAPON_MAX_LEVEL }, (_, j) => j < level ? '◆' : '◇').join(' ');
            r.text(`${it.name}  +${level}`, 226, y + 14, { size: 15, color: active ? gold : '#efe7d6', bold: true });
            r.text(pips, 470, y + 14, { size: 11, color: active ? gold : '#9b95a3' });
            if (active && ui) ui.badge(r, 808, y + 12, 'IMPUGNATA', '#b9e3c6', 'right');
            r.text(`${wDef.description} · Peso ${wDef.weight}`, 226, y + 35, { size: 10.5, color: '#bfb8c6' });
            r.text(`Danno ${wDef.baseDamage} · Portata ${wDef.reach} · Scaling FOR ${wDef.scaling.forza} / DES ${wDef.scaling.destrezza}`, 226, y + 54, { size: 10, color: '#a8d2ff' });
            const action = max ? 'LIVELLO MASSIMO' : active ? `Migliora: ${cost} Essenze` : 'Impugnala prima di migliorarla';
            if (ui) {
              ui.button(r, 560, y + 48, 118, 26, active ? 'IN USO' : 'IMPUGNA', sel && !active, active ? 'neutral' : 'gold');
              ui.button(r, 686, y + 48, 126, 26, max ? 'MAX' : `FORGIA (${cost})`, sel && active && p.essence >= cost, 'crimson');
            } else {
              r.text(action, 226, y + 72, { size: 10.5, color: '#ffd54f' });
            }
          });
          if (!weapons.length) r.text('Nessuna arma disponibile.', 480, 210, { size: 13, align: 'center', color: '#918b96' });
        } else {
          const cpList = window.Checkpoints ? Checkpoints.activatedList(g) : [];
          const restSel = this.shrineSel === 0;
          if (ui) ui.row(r, 136, 162, 688, 54, restSel, gold);
          r.text('Riposa all’Altare del Vincolo', 154, 184, { size: 14, color: restSel ? '#fff6e0' : '#efe7d6', bold: true });
          r.text('Ripristina salute, energia e fiasche · Salva automaticamente · Imposta l’Altare come respawn', 154, 203, { size: 10.2, color: restSel ? '#e7d0a0' : '#a8a0ae' });
          if (ui && restSel) ui.badge(r, 810, 189, 'RIPOSA', gold, 'right');
          r.text('CHECKPOINT ATTIVATI · TELETRASPORTO', 142, 236, { size: 10.2, color: '#8fd8ff', bold: true });
          cpList.forEach((dest, k) => {
            const ry = 246 + k * 44;
            const here = dest.zone === this.zoneId;
            const sel = this.shrineSel === k + 1;
            const zName = (WORLD_ZONES[dest.zone] && WORLD_ZONES[dest.zone].name) || dest.zone;
            if (ui) ui.row(r, 136, ry, 688, 38, sel, here ? gold : '#8fd8ff');
            r.text(dest.name, 154, ry + 15, { size: 12.8, color: here ? '#f6e2ab' : (sel ? '#fff' : '#e6dfd2'), bold: sel || here });
            r.text(zName, 154, ry + 30, { size: 9.6, color: here ? '#c9b482' : '#9ca8b8' });
            if (ui) ui.badge(r, 810, ry + 19, here ? 'QUI' : 'VIAGGIA', here ? gold : '#8fd8ff', 'right');
          });
        }
        if (ui && this.uiFlash && this.uiFlash.area === 'shrine' && this.uiFlash.t > 0) {
          ui.pulseFlash(r, 110, 62, 740, 418, this.uiFlash.t, this.uiFlash.col);
        }
        const hints = this.shrineTab === 'stats'
          ? '[↑/↓] Seleziona · [Invio] Potenzia · [←/→] Scheda'
          : this.shrineTab === 'weapons'
            ? '[↑/↓] Seleziona · [Invio] Impugna · [Spazio] Forgia'
            : '[↑/↓] Seleziona · [Invio] Riposa / Teletrasportati · [←/→] Scheda';
        if (g.tutBossTrialUnlocked) r.text('◈ Rimembranze sbloccabili nelle arene dei boss sconfitti ◈', 480, 438, { size: 9.8, align: 'center', color: '#c6a9ff' });
        r.text(`${hints} · [${g.input.prompt('close')}] Chiudi`, 480, 456, { size: 10, align: 'center', color: '#a8a2b2' });
      }));
    }

    if (this.checkpointRest && window.Checkpoints) Checkpoints.drawRestOverlay(this, r);

    if (this.checkpointMenu && window.Checkpoints) Checkpoints.drawMenu(this, r);

    if (this.bonfireMenu) {
      r.ui(480, 270, () => openWrap(() => {
        r.rect(0, 0, U.W, U.H, '#030206', 0.54);
        const lits = Array.from(g.litBonfires);
        if (ui) {
          ui.panel(r, 185, 76, 590, 372, { accent: '#d87a36' });
          ui.header(r, 185, 82, 590, 'ALTARE & VIAGGIO RAPIDO', 'Energie e Fiasche ripristinate · Riposa tra le ceneri', '#e7a960');
        } else {
          r.rect(200, 88, 560, 346, '#080510', 0.92);
        }
        lits.forEach((zid, k) => {
          const Z = WORLD_ZONES[zid], y = 148 + k * 31;
          if (y > 390 || !Z || !Z.bonfire) return;
          const sel = this.bonfireSel === k, here = zid === this.zoneId;
          if (ui) ui.row(r, 212, y - 10, 536, 28, sel, '#e7a960');
          r.text(`${k + 1}. ${Z.bonfire.name} — ${Z.name}`, 226, y + 8, { size: 12, color: here ? '#e7c982' : (sel ? '#fff' : '#d8d2e0'), bold: here || sel });
          if (here && ui) ui.badge(r, 738, y + 4, 'QUI', '#e7c982', 'right');
        });
        r.text(`◈ ${p.essence} Essenze · [1-9 / ↑↓ + Invio] Viaggia · [${g.input.prompt('close')}] Alzati`, 480, 426, { size: 10, align: 'center', color: '#e7b878' });
      }));
    }

    if (this.inv) {
      r.ui(480, 270, () => openWrap(() => {
        r.rect(0, 0, U.W, U.H, '#030206', 0.56);
        if (ui) {
          ui.panel(r, 88, 56, 784, 426, { accent: '#c4233e' });
          const statsSub = `VIT ${p.statValue('vita')} · FOR ${p.statValue('forza')} · DES ${p.statValue('destrezza')} · INT ${p.statValue('intelligenza')} · RES ${p.statValue('resistenza')}  |  Carico ${p.equippedLoad.toFixed(1)}/${p.maxLoad.toFixed(1)} · Dif ${Math.round(p.armorDefense * 100)}%/${Math.round(p.magicDefense * 100)}%`;
          ui.header(r, 88, 62, 784, 'DIARIO & EQUIPAGGIAMENTO', statsSub, '#e7c982');
          ui.tab(r, 114, 118, 358, 30, `OGGETTI & RELIQUIE (${p.items.length})`, this.invTab === 'items', '#c4233e');
          ui.tab(r, 488, 118, 358, 30, `CRONACHE (${g.loreFound.size}/13)`, this.invTab === 'lore', '#c4233e');
        } else {
          r.rect(90, 66, 780, 410, '#080510', 0.95);
        }

        if (this.invTab === 'items') {
          const items = p.items, vis = 7;
          if (this.invSel >= items.length) this.invSel = Math.max(0, items.length - 1);
          const slice = items.slice(this.invScroll, this.invScroll + vis);
          slice.forEach((it, idx) => {
            const k = this.invScroll + idx, y = 162 + idx * 36, sel = k === this.invSel, eq = it.key && p.hasEq(it.key);
            const cat = ui ? ui.categoryMeta(it) : { tag: 'OGG', col: '#cfd5e0' };
            if (ui) ui.row(r, 112, y, 306, 32, sel, cat.col);
            if (ui) ui.badge(r, 120, y + 16, cat.tag, cat.col, 'left');
            r.text((eq ? '◈ ' : '') + it.name, 160, y + 20, { size: 11.4, color: sel ? '#fff6e5' : (eq ? '#b9e3c6' : '#d8d2e0'), bold: sel || eq });
            if (eq && ui) ui.badge(r, 410, y + 16, it.slot === 'weapon' && p.weaponKey === it.weapon ? 'ARMA' : 'EQUIP', '#b9e3c6', 'right');
          });
          if (items.length > vis) {
            r.text(`${this.invScroll + 1}–${Math.min(items.length, this.invScroll + vis)} di ${items.length} (↑/↓ scorri)`, 265, 426, { size: 9.5, align: 'center', color: '#968f9e' });
          }
          const cur = items[this.invSel];
          if (cur) {
            const cat = ui ? ui.categoryMeta(cur) : { tag: 'OGG', col: '#e7c982' };
            if (ui) ui.panel(r, 438, 162, 408, 256, { accent: cat.col, shadow: false, cornerSize: 10 });
            const ic = cur.icon && Assets.img(cur.icon);
            if (ic) {
              r.rect(752, 178, 76, 76, 'rgba(6,4,10,0.85)');
              r.g.strokeStyle = 'rgba(231,201,130,0.45)'; r.g.strokeRect(752.5, 178.5, 75, 75);
              r.spriteBox(ic, 790, 216, 66, 66);
            }
            r.text(cur.name, 460, 190, { size: 15, color: '#e7c982', bold: true });
            r.text(`${cur.sub || 'Reliquia'}`, 460, 208, { size: 10, color: cat.col });
            r.wrap(Items.effectOf(cur), 460, 232, ic ? 280 : 362, 15, { size: 10.5, color: '#a8d2ff' });
            if (ui) ui.divider(r, 642, 272, 160, cat.col, 0.38);
            r.wrap(cur.lore || '', 460, 290, 364, 14.5, { size: 10.4, color: '#d8d2cb' });
            if (cur.equip) {
              const eq = p.hasEq(cur.key);
              const active = cur.slot === 'weapon' && p.weaponKey === cur.weapon;
              const lbl = active ? 'IN USO' : cur.slot === 'weapon' ? `[${g.input.prompt('equip')}] IMPUGNA` : eq ? `[${g.input.prompt('equip')}] RIMUOVI` : `[${g.input.prompt('equip')}] EQUIPAGGIA`;
              if (ui) ui.button(r, 460, 364, 230, 36, lbl, !active, active ? 'neutral' : (eq ? 'crimson' : 'gold'));
            }
          }
          if (ui && this.uiFlash && this.uiFlash.area === 'inv' && this.uiFlash.t > 0) {
            ui.pulseFlash(r, 438, 162, 408, 256, this.uiFlash.t, this.uiFlash.col);
          }
        } else {
          const keys = Array.from(g.loreFound);
          if (keys.length === 0) {
            r.text('Nessuna cronaca scoperta. Esamina le stele antiche lungo il cammino.', 480, 280, { size: 13.5, align: 'center', color: '#9c95a6' });
          } else {
            keys.slice(-5).forEach((lk, k) => {
              const entry = LORE.codex[lk], y = 166 + k * 52;
              if (!entry) return;
              if (ui) ui.row(r, 114, y - 4, 732, 46, false, '#c4233e');
              r.text(`◈ ${entry.title}`, 128, y + 12, { size: 12.5, color: '#e7c982', bold: true });
              r.wrap(entry.text, 128, y + 29, 704, 14, { size: 10.5, color: '#d4ced8' });
            });
          }
        }
        r.text(`${g.soul.label} · [${g.input.prompt('up')}/${g.input.prompt('down')}] Seleziona · [${g.input.prompt('equip')}] Azione · [←/→] Scheda · [${g.input.prompt('inventory')}/${g.input.prompt('close')}] Chiudi`, 480, 460, { align: 'center', size: 10, color: '#a8a2b2' });
      }));
    }

    if (this.mapOpen) {
      r.ui(480, 270, () => openWrap(() => AsciiFX.medievalMap(r, g, this.zoneId, this.mapSel, this.t)));
    }
    if (this.trialOffer) {
      r.ui(480, 270, () => openWrap(() => {
        const bossId = this.bossDefId;
        const meta = window.BossChallenge ? BossChallenge.metaOf(bossId, g) : { name: 'Custode della Soglia', color: '#d8c6ff', glow: '#9c6bff' };
        const sc = window.BossChallenge ? BossChallenge.computeScaling(g, bossId, true) : { personalTier: (Number(g.tutBossTrialWins) || 0) + 1, personalWins: Number(g.tutBossTrialWins) || 0, ngPlus: 0, effectiveHpMult: 1.2, effectiveDmgMult: 1.1 };
        r.rect(0, 0, U.W, U.H, '#030206', 0.78);
        if (ui) {
          ui.panel(r, 155, 102, 650, 336, { accent: meta.glow });
          ui.header(r, 155, 110, 650, 'ANIMA DELLA RIMEMBRANZA', meta.name, meta.color);
        } else {
          r.rect(165, 122, 630, 300, '#0c0914', 0.97);
        }
        AsciiFX.art(r, 'remembranceSoul', 480, 212, { size: 5.8, color: meta.color, alpha: 0.95, glow: meta.glow, t: this.t, wave: 1.2 });
        r.text(`GRADO PERSONALE ${sc.personalTier}  ·  Vittorie: ${sc.personalWins}`, 480, 266, { size: 14, align: 'center', color: '#efe7d6', bold: true });
        const ngLine = sc.ngPlus > 0
          ? `Contesto globale indipendente: NG+${sc.ngPlus}  ·  Scala effettiva HP ×${sc.effectiveHpMult.toFixed(2)} / Danni ×${sc.effectiveDmgMult.toFixed(2)}`
          : `Scala sfida personale: HP ×${sc.personalHpMult.toFixed(2)} / Danni ×${sc.personalDmgMult.toFixed(2)} (NG+ globale indipendente)`;
        r.text(ngLine, 480, 288, { size: 10, align: 'center', color: '#e7c982' });
        r.wrap('«Nessuna reliquia unica né scelta verrà ripetuta. Solo la prova, sempre più aspra, senza limite alcuno.»', 480, 310, 560, 16, { size: 11, color: '#c9bed8', align: 'center' });
        if (ui) {
          ui.button(r, 220, 334, 245, 48, 'AFFRONTA LA SFIDA', this.trialSel === 0, 'crimson');
          ui.button(r, 495, 334, 245, 48, 'RITIRATI', this.trialSel === 1, 'neutral');
        }
        r.text('←/→ Seleziona · Invio/E Conferma · Esc Chiudi', 480, 412, { size: 10, align: 'center', color: '#9b95a3' });
      }));
    }
    if (this.bossIntro) this.drawBossIntro(r);
    if (this.respawnFade > 0) r.rect(0, 0, U.W, U.H, '#000', U.clamp(this.respawnFade / 0.85, 0, 1));
  }
}
