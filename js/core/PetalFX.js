// L'ultima pioggia della Regina: dopo la sconfitta della Regina delle Rose (game.defeated 'regina_rose', salvato con la partita)
// tutte le zone del Palazzo di Vetro vengono attraversate da una pioggia di petali luminosi. Solo visivo: non tocca hitbox né movimento.
// Ogni petalo ha un punto d'atterraggio su terreno calpestabile (stesse collisioni della zona) e una quota h che scende a 0: non resta
// a mezz'aria né finisce sotto il pavimento. Tre livelli di profondità, brezza, riflessi e polline. Pool fisso, tetto adattivo, sprite precalcolate.
const PetalFX = {
  MAX: 300, cap: 170, dtAvg: 0.016, acc: 0, t: 0, owner: null, pool: null, pollen: null, spr: null, halo: null,
  COLORS: ['#ff5d7a', '#e8224a', '#c81640', '#ff8aa0', '#d9264f', '#ff3b63', '#b3122b'],
  LAYER: [{ s: 0.62, a: 0.55, v: 0.72 }, { s: 1.0, a: 0.88, v: 1.0 }, { s: 1.5, a: 1.0, v: 1.3 }],
  _init() {
    this.pool = []; for (let i = 0; i < this.MAX; i++) this.pool.push({ on: false, st: 0, x: 0, y: 0, h: 0, h0: 1, vz: 0, ph: 0, f: 0, amp: 0, D: 0, rot: 0, spin: 0, sz: 4, a: 1, c: 0, z: 1, gl: false, rest: 0, restDur: 4 });
    this.pollen = []; for (let i = 0; i < 70; i++) this.pollen.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, s: 1, ph: 0 });
    this.spr = this.COLORS.map(c => this._petal(c));
    const h = document.createElement('canvas'); h.width = h.height = 48; const g = h.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,150,180,.9)'); gr.addColorStop(0.35, 'rgba(255,60,110,.35)'); gr.addColorStop(1, 'rgba(255,40,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); this.halo = h;
  },
  _petal(col) {   // petalo a goccia con sfumatura, nervatura e riflesso
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const gr = g.createRadialGradient(15, 12, 1, 16, 15, 16); gr.addColorStop(0, '#ffd9e2'); gr.addColorStop(0.35, col); gr.addColorStop(1, '#5c0a1e');
    g.fillStyle = gr; g.beginPath(); g.moveTo(16, 29); g.bezierCurveTo(1, 22, 3, 6, 16, 2); g.bezierCurveTo(29, 6, 31, 22, 16, 29); g.fill();
    g.strokeStyle = 'rgba(255,230,235,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(16, 27); g.quadraticCurveTo(15, 15, 16, 5); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(11.5, 10, 3.2, 6, -0.35, 0, 6.2832); g.fill(); return c;
  },
  wind(t) { return Math.sin(t * 0.31) * 0.6 + Math.sin(t * 0.83 + 1.7) * 0.4; },   // brezza lenta con raffiche
  active(scene) {
    return !!(scene.Z.col && (scene.game.defeated.has('regina_rose') || scene.awakeForced) && typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(scene.zoneId) >= 0);
  },
  _free(Z, x, y) { const q = Collide.resolve(Z.col, x, y, 5); return Math.abs(q[0] - x) < 1.5 && Math.abs(q[1] - y) < 1.5; },
  _spawn(scene, warm) {
    let p = null; for (const q of this.pool) if (!q.on) { p = q; break; }
    if (!p) return false;
    const cam = scene.cam;
    for (let k = 0; k < 6; k++) {
      const x = cam.x - 40 + Math.random() * (U.W + 80), y = cam.y + Math.random() * (U.H + 40);
      if (!this._free(scene.Z, x, y)) continue;
      const z = Math.random() < 0.3 ? 0 : Math.random() < 0.55 ? 1 : 2, L = this.LAYER[z];
      p.on = true; p.x = x; p.y = y; p.z = z; p.h0 = 150 + Math.random() * 250; p.vz = (16 + Math.random() * 16) * L.v;
      p.ph = Math.random() * 6.283; p.f = 0.5 + Math.random() * 1.0; p.amp = 6 + Math.random() * 12; p.D = this.wind(this.t) * 75 + (Math.random() - 0.5) * 50;
      p.rot = Math.random() * 6.283; p.spin = (Math.random() - 0.5) * 2.8; p.sz = (3.4 + Math.random() * 3.4) * L.s; p.a = L.a * (0.8 + Math.random() * 0.2);
      p.c = (Math.random() * this.COLORS.length) | 0; p.gl = Math.random() < 0.22; p.restDur = 5 + Math.random() * 5; p.rest = 0; p.st = 0;
      p.h = warm ? Math.random() * p.h0 : p.h0;
      if (warm && Math.random() < 0.3) { p.h = 0; p.st = 1; p.rest = Math.random() * p.restDur; }
      return true;
    }
    return false;
  },
  _mote(scene) {
    for (const m of this.pollen) if (!m.on) { const cam = scene.cam; m.on = true; m.x = cam.x + Math.random() * U.W; m.y = cam.y + U.H * (0.3 + Math.random() * 0.7); m.vx = (Math.random() - 0.3) * 10; m.vy = -(5 + Math.random() * 12);
      m.max = m.life = 3 + Math.random() * 4; m.s = 1.2 + Math.random() * 1.8; m.ph = Math.random() * 6.283; return; }
  },
  update(scene, dt) {
    if (!this.pool) this._init();
    if (this.owner !== scene) {   // nuova zona: pool svuotato (niente duplicati) e ripartenza con petali già in caduta
      this.owner = scene; for (const p of this.pool) p.on = false; for (const m of this.pollen) m.on = false;
      if (this.active(scene)) for (let i = 0; i < this.cap * 0.5; i++) this._spawn(scene, true);
    }
    if (!this.active(scene)) { if (this.acc !== 0) { this.acc = 0; for (const p of this.pool) p.on = false; for (const m of this.pollen) m.on = false; } return; }
    dt = Math.min(dt, 0.05); this.t += dt;
    this.dtAvg = this.dtAvg * 0.95 + dt * 0.05;
    if (this.dtAvg > 0.028) this.cap = Math.max(80, this.cap - 1); else if (this.dtAvg < 0.02) this.cap = Math.min(170, this.cap + 0.15);
    const cam = scene.cam; let n = 0;
    for (const p of this.pool) {
      if (!p.on) continue;
      if (p.x < cam.x - 200 || p.x > cam.x + U.W + 200 || p.y < cam.y - 340 || p.y > cam.y + U.H + 160) { p.on = false; continue; }   // fuori schermo: torna nel pool
      p.rot += p.spin * dt;
      if (p.st === 0) { p.h -= p.vz * dt; if (p.h <= 0) { p.h = 0; p.st = 1; p.rest = 0; } }
      else { p.rest += dt; if (p.rest > p.restDur + 3) { p.on = false; continue; } }
      n++;
    }
    this.acc += dt * (this.cap / 13);
    while (this.acc >= 1) { this.acc -= 1; if (n < this.cap && this._spawn(scene, false)) n++; }
    for (const m of this.pollen) { if (!m.on) continue; m.life -= dt; if (m.life <= 0) { m.on = false; continue; } m.x += (m.vx + this.wind(this.t) * 8) * dt; m.y += m.vy * dt; }
    if (Math.random() < dt * 14) this._mote(scene);
  },
  // petali posati: sul pavimento, sotto personaggi e nemici
  drawGround(scene, r) {
    if (!this.pool || this.owner !== scene) return;
    const G = r.g;
    for (const p of this.pool) {
      if (!p.on || p.st !== 1) continue;
      const fade = p.rest > p.restDur ? 1 - (p.rest - p.restDur) / 3 : 1, w = p.sz * 2.3;
      G.globalAlpha = p.a * Math.max(0, fade); G.save(); G.translate(p.x, p.y); G.rotate(p.rot * 0.25); G.scale(1, 0.45); G.drawImage(this.spr[p.c], -w / 2, -w / 2, w, w); G.restore();
    }
    G.globalAlpha = 1;
  },
  // petali in caduta, su tre livelli di profondità, con riflessi additivi e polline
  drawAir(scene, r) {
    if (!this.pool || this.owner !== scene) return;
    const G = r.g, t = this.t;
    for (let z = 0; z < 3; z++) for (const p of this.pool) {
      if (!p.on || p.st !== 0 || p.z !== z) continue;
      const k = p.h / p.h0, sx = p.x + p.D * k + Math.sin(t * p.f + p.ph) * p.amp * Math.min(1, p.h / 80) + this.wind(t + p.y * 0.01) * 14 * k, sy = p.y - p.h;
      G.globalAlpha = p.a * Math.min(1, (p.h0 - p.h) / 25 + 0.2); const w = p.sz * 2.3, flip = 0.25 + 0.75 * Math.abs(Math.cos(p.rot * 1.3 + p.ph));
      G.save(); G.translate(sx, sy); G.rotate(p.rot); G.scale(1, flip); G.drawImage(this.spr[p.c], -w / 2, -w / 2, w, w); G.restore();
    }
    G.globalCompositeOperation = 'lighter';
    for (const p of this.pool) {   // riflessi magici sui petali luminosi (in caduta e a terra)
      if (!p.on || !p.gl || p.z === 0) continue;
      const k = p.st === 0 ? p.h / p.h0 : 0, sx = p.x + p.D * k, sy = p.y - p.h, pulse = 0.55 + 0.45 * Math.sin(t * 4 + p.ph), s = p.sz * (p.st ? 4.5 : 6);
      G.globalAlpha = (p.st ? Math.max(0, 1 - Math.max(0, p.rest - p.restDur) / 3) * 0.28 : 0.38) * pulse; G.drawImage(this.halo, sx - s, sy - s, s * 2, s * 2);
    }
    for (const m of this.pollen) {
      if (!m.on) continue; const tw = 0.5 + 0.5 * Math.sin(t * 5 + m.ph), s = m.s * 5; G.globalAlpha = Math.min(1, m.life / 0.8, (m.max - m.life) / 0.8) * (0.25 + 0.4 * tw);
      G.drawImage(this.halo, m.x - s, m.y - s, s * 2, s * 2);
    }
    G.globalCompositeOperation = 'source-over'; G.globalAlpha = 1;
  }
};
window.PetalFX = PetalFX;
