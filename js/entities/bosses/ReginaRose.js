// Regina delle Rose: moveset a due fasi. Estende il boss esistente (stessa chiave, sprite, salute, musica, morte): cambia solo il combattimento.
// Fase I «La Sovrana Cremisi»: Frustata, Radici, Pioggia di Spine, poi Fioritura. Fase II «L'Ultima Fioritura» (a metà salute, una sola volta):
// tutte le mosse più Danza delle Spine e Giardino del Supplizio. Ogni mossa ha preavviso visibile, esecuzione e recupero.
// Gli effetti (zone, frustate, rose) sono oggetti in this.fl: puramente locali al boss, azzerati alla morte e al cambio di fase.
// Particelle della Regina: pool fisso, ogni particella ha vita finita (nessun effetto resta bloccato dopo la mossa).
// tipi: 0 petalo, 1 scheggia di spina, 2 scintilla additiva, 3 polvere/detrito, 4 onda d'urto (anello), 5 lampo additivo, 6 granello di polline
const RoseFX = {
  N: 320, p: null, n: 0,
  clear() { if (!this.p) { this.p = []; for (let i = 0; i < this.N; i++) this.p.push({ on: false }); } for (const q of this.p) q.on = false; },
  emit(type, x, y, vx, vy, life, size, o = {}) {
    if (!this.p) this.clear();
    let q = null; for (const c of this.p) if (!c.on) { q = c; break; } if (!q) return null;
    q.on = true; q.type = type; q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = q.max = life; q.size = size; q.rot = o.rot ?? Math.random() * 6.283; q.spin = o.spin ?? (Math.random() - 0.5) * 6;
    q.g = o.g || 0; q.drag = o.drag || 0; q.c = o.c ?? (Math.random() * 7 | 0); q.col = o.col || '#ff3355'; q.a = o.a ?? 1; q.grow = o.grow || 0; q.ph = Math.random() * 6.283; return q;
  },
  update(dt) {
    if (!this.p) return;
    for (const q of this.p) {
      if (!q.on) continue; q.life -= dt; if (q.life <= 0) { q.on = false; continue; }
      const k = Math.max(0, 1 - q.drag * dt); q.vx *= k; q.vy = q.vy * k + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.spin * dt; q.size += q.grow * dt;
      if (q.type === 0 && q.g > 0) q.vx += Math.sin(q.life * 5 + q.ph) * 30 * dt;   // i petali ondeggiano mentre cadono
    }
  },
  draw(r, pass) {   // pass 0: a terra (onde d'urto) · pass 1: in aria
    if (!this.p) return;
    const G = r.g; if (!PetalFX.pool) PetalFX._init();
    if (pass === 0) {
      for (const q of this.p) if (q.on && q.type === 4) { const u = 1 - q.life / q.max; G.save(); G.globalAlpha = q.a * (1 - u) * 0.8; G.strokeStyle = q.col; G.lineWidth = 3 * (1 - u) + 1; G.beginPath(); G.ellipse(q.x, q.y, q.size, q.size * 0.72, 0, 0, 6.2832); G.stroke(); G.restore(); }
      return;
    }
    for (const q of this.p) {
      if (!q.on || q.type === 4 || q.type > 2 && q.type !== 3) continue;
      const u = q.life / q.max;
      if (q.type === 0) { const w = q.size * 2.3; G.globalAlpha = q.a * Math.min(1, u * 3); G.save(); G.translate(q.x, q.y); G.rotate(q.rot); G.scale(1, 0.3 + 0.7 * Math.abs(Math.cos(q.rot * 1.4 + q.ph))); G.drawImage(PetalFX.spr[q.c], -w / 2, -w / 2, w, w); G.restore(); }
      else if (q.type === 1) { G.globalAlpha = q.a * Math.min(1, u * 3); G.save(); G.translate(q.x, q.y); G.rotate(q.rot); G.fillStyle = q.col; G.beginPath(); G.moveTo(-q.size * 0.3, 0); G.lineTo(q.size, 0); G.lineTo(-q.size * 0.3, q.size * 0.22); G.closePath(); G.fill(); G.restore(); }
      else if (q.type === 3) { G.globalAlpha = q.a * u * 0.8; G.fillStyle = q.col; G.beginPath(); G.arc(q.x, q.y, q.size * (1.3 - u * 0.6), 0, 6.2832); G.fill(); }
    }
    G.globalCompositeOperation = 'lighter';
    for (const q of this.p) {
      if (!q.on || (q.type !== 2 && q.type !== 5 && q.type !== 6)) continue; const u = q.life / q.max, s = q.type === 5 ? q.size * (1.4 - u * 0.4) : q.size * 4;
      G.globalAlpha = q.a * (q.type === 5 ? u : Math.min(1, u * 2.5)) * (q.type === 2 ? 0.9 : 0.5); G.drawImage(PetalFX.halo, q.x - s, q.y - s, s * 2, s * 2);
    }
    G.globalCompositeOperation = 'source-over'; G.globalAlpha = 1;
  }
};
window.RoseFX = RoseFX;
class ReginaRoseV2 extends ReginaRose {
  constructor() {
    super();
    this.phaseTwo = false; this.phaseTransition = 0; this.fl = []; this.pose = null; this.hist = []; this.queued = null; this.tt = 0; this.em = 0;
    this.veilCd = 0; this.closePressure = 0; this.recovering = false; this.glideDir = Math.random() < 0.5 ? -1 : 1;
    RoseFX.clear();
  }
  get rage() { return this.phaseTwo; }
  get moves() { return ['whip', 'roots', 'rain', 'bloom', 'dance', 'garden', 'veilStep']; }
  // ---------- utilità ----------
  bounds() { const s = this.scene; return s.arenaBounds || s.bounds; }
  floorPt(x, y) {
    const s = this.scene, B = this.bounds(); x = U.clamp(x, B.x0 + 40, B.x1 - 40); y = U.clamp(y, B.y0 + 40, B.y1 - 40);
    if (s.Z.col) { const q = Collide.resolve(s.Z.col, x, y, 16); return [q[0], q[1]]; }
    return [x, y];
  }
  randFloor() { for (let i = 0; i < 12; i++) { const B = this.bounds(), p = [U.rand(B.x0 + 60, B.x1 - 60), U.rand(B.y0 + 60, B.y1 - 60)], q = this.floorPt(...p); if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 2) return p; } return this.floorPt(this.x, this.y); }
  dmg(m) { return Math.round(this.power * m * (this.phaseTwo ? 1.1 : 1)); }
  hurt(m) { const p = this.scene.player; p.takeDamage(this.dmg(m), this.scene); }
  setPose(k, dur) { this.pose = { k, t: 0, dur }; }
  add(o) { o.t = 0; this.fl.push(o); return o; }
  // ---------- emettitori di particelle ----------
  hand(side) { return [this.x + side * 17, this.y - 8]; }
  petals(x, y, n, spd, o = {}) { for (let i = 0; i < n; i++) { const a = o.a0 === undefined ? Math.random() * 6.283 : o.a0 + (Math.random() - 0.5) * (o.sp || 1), v = spd * (0.4 + Math.random() * 0.8); RoseFX.emit(0, x, y, Math.cos(a) * v, Math.sin(a) * v * 0.8 - (o.up || 0), 1.3 + Math.random() * 1.2, 4 + Math.random() * 4, { g: o.g ?? 120, drag: 1.1 }); } }
  shards(x, y, n, spd, col = '#7a0f26') { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = spd * (0.5 + Math.random() * 0.7); RoseFX.emit(1, x, y, Math.cos(a) * v, Math.sin(a) * v - spd * 0.4, 0.5 + Math.random() * 0.4, 7 + Math.random() * 7, { g: 520, col, rot: a, spin: (Math.random() - 0.5) * 14 }); } }
  sparks(x, y, n, spd, col = '#ff6b8a') { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = spd * Math.random(); RoseFX.emit(2, x, y, Math.cos(a) * v, Math.sin(a) * v, 0.3 + Math.random() * 0.4, 2.2 + Math.random() * 2, { col, drag: 2.5 }); } }
  dust(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 70; RoseFX.emit(3, x + Math.cos(a) * 8, y, Math.cos(a) * v, Math.sin(a) * v * 0.4 - 25, 0.5 + Math.random() * 0.4, 4 + Math.random() * 5, { col: Math.random() < 0.5 ? '#3b2330' : '#5a3446', drag: 2, a: 0.7 }); } }
  wave(x, y, r, life, col = '#ff5d7a') { RoseFX.emit(4, x, y, 0, 0, life, r * 0.2, { grow: r * 0.8 / life, col }); }
  flash(x, y, size, life, a = 1) { RoseFX.emit(5, x, y, 0, 0, life, size, { a }); }
  gather(x, y, R, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = R * (0.7 + Math.random() * 0.4); RoseFX.emit(2, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75, -Math.cos(a) * d * 1.4, -Math.sin(a) * d * 1.05, 0.7, 2.5, { col: '#ff9ab0' }); } }
  *approach(dist, maxT) {
    const p = this.scene.player; let t = 0;
    while (t < maxT && U.dist(this, p) > dist) { const a = this.aim(); this.vx = Math.cos(a) * 150; this.vy = Math.sin(a) * 150; t += 0.05; yield 0.05; }
    this.vx = this.vy = 0;
  }
  // ---------- scivolata regale tra le mosse ----------
  *regalGlide(dur, prefDist = 225) {
    const step = 0.06; let t = 0;
    if (Math.random() < 0.4) this.glideDir = -this.glideDir;
    while (t < dur) {
      const p = this.scene.player, d = U.dist(this, p), a = this.aim();
      const rad = U.clamp((d - prefDist) / 90, -0.85, 0.85);
      const sp = (this.phaseTwo ? 112 : 84) * (this.tempoMult || 1);
      const nx = this.x + (Math.cos(a) * rad - Math.sin(a) * this.glideDir * 0.78) * sp * step;
      const ny = this.y + (Math.sin(a) * rad + Math.cos(a) * this.glideDir * 0.78) * sp * step;
      const q = this.floorPt(nx, ny);
      this.vx = (q[0] - this.x) / step; this.vy = (q[1] - this.y) / step;
      t += step; yield step;
    }
    this.vx = this.vy = 0;
  }
  // ---------- intelligenza ----------
  pick() {
    const p = this.scene.player, d = U.dist(this, p), hp = this.hp / this.maxHp, p2 = this.phaseTwo;
    const healing = p.flaskCd > 0.35;
    const w = {
      whip: d < 410 ? (d > 110 ? 2.2 : 1.35) : 0.95,
      roots: healing ? 2.8 : (d > 210 ? 1.85 : 1.45),
      rain: d > 210 ? 2.25 : 0.8,
      bloom: p2 ? 1.55 : hp < 0.72 ? 1.15 : hp < 0.88 ? 0.55 : 0,
      dance: p2 && d < 250 ? 2.7 : 0,
      garden: p2 ? 2.4 : 0,
      veilStep: (this.veilCd <= 0 && (d < 115 || this.closePressure > 1.25)) ? (p2 ? 2.6 : 1.9) : 0
    };
    this.hist.slice(-2).forEach((k, i, a) => { w[k] *= i === a.length - 1 ? 0.14 : 0.45; });
    let sum = 0; for (const k in w) sum += Math.max(0, w[k]);
    let r = Math.random() * sum; for (const k in w) { r -= Math.max(0, w[k]); if (r <= 0) return k; }
    return 'whip';
  }
  *brain() {
    yield* this.regalGlide(0.75, 240);
    while (true) {
      this.recovering = false;
      const k = this.queued || this.pick(); this.queued = null;
      this.hist.push(k); if (this.hist.length > 5) this.hist.shift();
      yield* this['m_' + k]();
      this.vx = this.vy = 0;
      const p = this.scene.player, d = U.dist(this, p);
      if (this.phaseTwo && !this.queued && Math.random() < 0.42) {
        const followMap = { whip: d < 180 ? 'dance' : 'roots', roots: 'whip', rain: 'roots', bloom: 'whip', dance: 'garden', garden: 'whip', veilStep: 'rain' };
        const cand = followMap[k];
        if (cand && cand !== this.hist[this.hist.length - 2]) this.queued = cand;
      }
      const tm = this.tempoMult || 1;
      if (this.queued) {
        yield 0.28 / tm;
      } else {
        this.recovering = true;
        const win = (k === 'dance' ? 1.15 : (k === 'garden' || k === 'bloom') ? 1.0 : (this.phaseTwo ? 0.72 : 1.02)) / tm;
        yield* this.regalGlide(win * 0.45, k === 'whip' ? 210 : 250);
        yield win * 0.55;
        this.recovering = false;
      }
    }
  }
  // ---------- G. Passo di Petali (riposizionamento difensivo con rosa trappola) ----------
  *m_veilStep() {
    this.veilCd = this.phaseTwo ? 5.6 : 7.0;
    this.closePressure = 0;
    const oldX = this.x, oldY = this.y;
    this.setPose('raise', 0.48);
    this.petals(this.x, this.y - 10, 26, 175, { up: 45 });
    this.sparks(this.x, this.y - 10, 14, 150, '#ff9ab0');
    this.fade = true;
    yield 0.34;
    // Lascia una singola rosa ritardata nella posizione lasciata
    const trap = this.floorPt(oldX, oldY);
    this.add({ k: 'zone', x: trap[0], y: trap[1], r: 78, warn: 1.05, act: 0.32, m: 1.15, kind: 'bloom', done: false, hit: false });
    const p = this.scene.player;
    let best = [this.x, this.y];
    for (let i = 0; i < 12; i++) {
      const a = U.ang(p, this) + (Math.random() - 0.5) * 2.2, dist = U.rand(220, 320);
      const q = this.floorPt(p.x + Math.cos(a) * dist, p.y + Math.sin(a) * dist * 0.78);
      if (Math.hypot(q[0] - oldX, q[1] - oldY) > 150 && Math.hypot(q[0] - p.x, q[1] - p.y) > 190) { best = q; break; }
    }
    this.x = best[0]; this.y = best[1];
    this.fade = false;
    this.petals(this.x, this.y - 10, 24, 155, { up: 35 });
    this.wave(this.x, this.y, 120, 0.42, '#ff7a93');
    yield 0.22;
  }
  // ---------- A. Frustata Cremisi (1, 2 o 3 colpi con fendente finale ritardato in Fase II) ----------
  *m_whip() {
    if (U.dist(this, this.scene.player) > 335) yield* this.approach(255, 0.65);
    const tm = this.tempoMult || 1;
    const n = this.phaseTwo ? (Math.random() < 0.42 ? 3 : 2) : (Math.random() < 0.55 ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const p = this.scene.player, delayed = (i === 2);
      const lead = p.moving ? Math.atan2(p.y + Math.sin(p.lastDir || 0) * p.speed * 0.14 - this.y, p.x + Math.cos(p.lastDir || 0) * p.speed * 0.14 - this.x) : this.aim();
      const a = lead, dir = i % 2 ? -1 : 1;
      const wind = (delayed ? 0.68 : i ? 0.42 : (this.phaseTwo ? 0.48 : 0.62)) / tm, len = delayed ? 335 : 310;
      this.setPose('whip', wind + 0.3);
      if (i > 0) { this.vx = Math.cos(a) * 105; this.vy = Math.sin(a) * 105; }
      const tele = this.add({ k: 'sector', a, arc: delayed ? 1.08 : 0.95, len, dur: wind, update() { }, draw() { } });
      yield wind;
      this.vx = this.vy = 0;
      tele.dead = true;
      this.add({ k: 'whip', a0: a - (delayed ? 1.08 : 0.95) * dir, a1: a + (delayed ? 1.08 : 0.95) * dir, len, dur: 0.26, hit: false, upd: true });
      this.scene.shake = Math.max(this.scene.shake || 0, delayed ? 7 : 4);
      yield (0.26 + (i < n - 1 ? 0.14 : (delayed ? 0.5 : 0.34))) / tm;
    }
  }
  // ---------- B. Radici della Condanna (predittive o anello convergente in Fase II) ----------
  *m_roots() {
    const p = this.scene.player, tm = this.tempoMult || 1;
    const ringMode = this.phaseTwo && Math.random() < 0.42;
    const delay = (this.phaseTwo ? 0.72 : 0.9) / tm;
    if (ringMode) {
      this.setPose('raise', 1.7);
      const count = 6, baseR = 138, gapIdx = Math.floor(Math.random() * count);
      for (let i = 0; i < count; i++) {
        if (i === gapIdx) continue; // corridoio sicuro garantito
        const a = (i / count) * Math.PI * 2 + this.tt * 0.25;
        const q = this.floorPt(p.x + Math.cos(a) * baseR, p.y + Math.sin(a) * baseR * 0.78);
        this.add({ k: 'zone', x: q[0], y: q[1], r: 44, warn: delay + 0.12, act: 0.42, m: 1.2, kind: 'root', done: false, hit: false });
        yield 0.08;
      }
      yield delay + 0.55;
      return;
    }
    const n = this.phaseTwo ? 5 : 3;
    this.setPose('raise', 0.9 + n * 0.2);
    for (let i = 0; i < n; i++) {
      const pvx = p.moving ? Math.cos(p.lastDir || 0) * p.speed * (0.22 + i * 0.08) : 0;
      const pvy = p.moving ? Math.sin(p.lastDir || 0) * p.speed * (0.22 + i * 0.08) : 0;
      const lead = i < 2 ? [p.x + pvx, p.y + pvy] : [p.x + U.rand(-165, 165), p.y + U.rand(-125, 125)];
      const q = this.floorPt(...lead);
      this.add({ k: 'zone', x: q[0], y: q[1], r: 38, warn: delay, act: 0.4, m: 1.2, kind: 'root', done: false, hit: false });
      yield 0.2 / tm;
    }
    yield delay + 0.48;
  }
  // ---------- C. Pioggia di Spine (ondate ritmiche alternate) ----------
  *m_rain() {
    const n = this.phaseTwo ? 8 : 6, roses = [], tm = this.tempoMult || 1;
    this.setPose('raise', 1.0 + n * 0.14 + 1.0);
    yield 0.42 / tm;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + Math.random() * 0.35, d = U.rand(115, 225);
      const q = this.floorPt(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d * 0.7 - 50);
      roses.push(this.add({ k: 'rose', x: q[0], y: q[1], life: 2.8, fired: false }));
      this.sparks(q[0], q[1] - 46, 8, 70); this.flash(q[0], q[1] - 46, 34, 0.35, 0.8);
      yield 0.12 / tm;
    }
    yield 0.45 / tm;
    for (let i = 0; i < roses.length; i++) {
      const r = roses[i], a = U.ang(r, this.scene.player);
      const sp = this.phaseTwo ? (i % 2 === 0 ? 5 : 3) : (i % 2 === 0 ? 3 : 2);
      const speed = (i % 2 === 0 ? 195 : 230) * (this.phaseTwo ? 1.06 : 1);
      for (let s = 0; s < sp; s++) this.shoot(a + (s - (sp - 1) / 2) * (sp === 5 ? 0.24 : 0.3), speed + (s % 2) * 28, 0, r.x, r.y, 6);
      r.fired = true; r.life = 0.5; r.t = 0;
      this.flash(r.x, r.y - 46, 56, 0.3); this.petals(r.x, r.y - 46, 6, 90, { up: 30 }); this.sparks(r.x, r.y - 46, 8, 120);
      yield (this.phaseTwo ? 0.16 : 0.22) / tm;
    }
    yield 0.75 / tm;
  }
  // ---------- D. Fioritura Mortale (su giocatore o difensiva attorno alla Regina) ----------
  *m_bloom() {
    const p = this.scene.player, d = U.dist(this, p);
    const center = d < 125 ? [this.x, this.y] : [p.x, p.y];
    const q = this.floorPt(...center), R = 148, tm = this.tempoMult || 1;
    this.setPose('raise', 1.85);
    const z = this.add({ k: 'zone', x: q[0], y: q[1], r: R, warn: 1.15 / tm, act: 0.32, m: 1.35, kind: 'bloom', done: false, hit: false, burst: true });
    yield 1.15 / tm + 0.05;
    const nn = this.phaseTwo ? 16 : 12;
    for (let i = 0; i < nn; i++) this.shoot(i * 2 * Math.PI / nn + 0.2, 200, 0, z.x, z.y, 6);
    this.scene.shake = Math.max(this.scene.shake || 0, 7);
    yield 0.95 / tm;
  }
  // ---------- E. Danza delle Spine (fase II — apertura finale per punizione) ----------
  *m_dance() {
    if (U.dist(this, this.scene.player) > 205) yield* this.approach(155, 0.65);
    this.setPose('spin', 2.65);
    const arms = this.add({ k: 'spiral', ang: 0, dur: 2.05, wind: 0.68, lastHit: -9, tt: 0 });
    yield 0.68;
    const end = this.tt + 2.05;
    while (this.tt < end) { const a = this.aim(); this.vx = Math.cos(a) * 88; this.vy = Math.sin(a) * 88; yield 0.05; }
    this.vx = this.vy = 0; arms.dead = true;
    yield 0.6;
  }
  // ---------- F. Giardino del Supplizio (fase II, corridoi sicuri garantiti) ----------
  *m_garden() {
    this.setPose('raise', 4.3);
    yield 0.45;
    const waves = 2, per = 6, p = this.scene.player, tm = this.tempoMult || 1;
    for (let w = 0; w < waves; w++) {
      const pts = [this.floorPt(p.x, p.y)];
      for (let tries = 0; pts.length < per && tries < 50; tries++) {
        const c = this.randFloor();
        if (pts.every(o => Math.hypot(o[0] - c[0], o[1] - c[1]) > 158)) pts.push(c);
      }
      for (const c of pts) {
        this.add({ k: 'zone', x: c[0], y: c[1], r: 60, warn: 1.08 / tm, act: 0.58, m: 1.28, kind: 'garden', done: false, hit: false });
        yield 0.28 / tm;
      }
      yield (1.05 + (w < waves - 1 ? 0.22 : 0.42)) / tm;
    }
    yield 0.9;
  }
  // ---------- fasi ----------
  beginPhaseTwo(scene) {
    this.phaseTwo = true; this._raged = true; this.phaseTransition = 2.6; this.vx = this.vy = 0; this.winding = false; this.recovering = false;
    this.fl.length = 0; this.queued = null; this.telegraph = null; this.setPose('transform', 2.6);
    for (const q of scene.projectiles || []) if (q.owner === 'boss') q.dead = true;
    scene.shake = Math.max(scene.shake || 0, 12);
    if (scene.fx) {
      scene.fx.ring(this.x, this.y, this.r * 4, ['*', '+', '✦', '!'], '#e0143c', 1.0, 36);
      scene.fx.burst(this.x, this.y, 40, ['*', '+', '~', '#'], '#c2185b', 220, 18, 1.2);
      scene.fx.popup(this.x, this.y - this.r - 24, "L'ULTIMA FIORITURA", '#ff4d6d', 18);
    }
    if (window.AudioFX) { AudioFX.tone(62, 1.5, 'sawtooth', 0.08, 28); AudioFX.tone(185, 1.2, 'triangle', 0.05, 92); }
    this.flash(this.x, this.y - 10, 260, 0.9); this.wave(this.x, this.y, 340, 1.0, '#ff4d6d'); this.petals(this.x, this.y - 10, 36, 200, { up: 40 });
  }
  beginDeath(scene) { this.fl.length = 0; this.pose = null; this.petals(this.x, this.y - 10, 12, 140, { up: 50 }); this.sparks(this.x, this.y - 10, 10, 150); this.flash(this.x, this.y - 10, 90, 0.4, 0.6); super.beginDeath(scene); }
  update(dt, scene) {
    this.scene = scene; RoseFX.update(dt);
    if (this.dead) { this.fl.length = 0; return super.update(dt, scene); }
    if (!this.phaseTwo && this.hp <= this.maxHp * 0.5) this.beginPhaseTwo(scene);
    this.tt += dt; this.em += dt;
    this.veilCd = Math.max(0, this.veilCd - dt);
    if (scene.player && U.dist(this, scene.player) < 120) this.closePressure += dt;
    else this.closePressure = Math.max(0, this.closePressure - dt * 0.6);
    if (this.pose) { this.pose.t += dt; if (this.pose.t > this.pose.dur) this.pose = null; }
    if (this.phaseTransition > 0) {   // trasformazione: vortice di petali che sale, onde cremisi ogni mezzo secondo
      this.hit = Math.max(0, this.hit - dt); this.phaseTransition = Math.max(0, this.phaseTransition - dt);
      if (this.em > 0.05) { this.em = 0; const a = this.tt * 7, d = 90 * (this.phaseTransition / 2.4) + 20; RoseFX.emit(0, this.x + Math.cos(a) * d, this.y + Math.sin(a) * d * 0.5, -Math.sin(a) * 90, -70, 1.1, 5 + Math.random() * 3, { g: -20, drag: 0.5 }); this.sparks(this.x + U.rand(-30, 30), this.y + U.rand(-10, 30), 1, 60); }
      if (Math.floor(this.tt * 2) !== Math.floor((this.tt - dt) * 2)) this.wave(this.x, this.y, 200, 0.9, '#ff4d6d');
      if (this.phaseTransition === 0) { this.co = this.brain(); this.wait = 0.4; this.flash(this.x, this.y - 10, 300, 0.8); this.petals(this.x, this.y - 10, 40, 240, { up: 50 }); this.shards(this.x, this.y, 12, 260, '#c2185b'); }
      return;
    }
    const pl = scene.player;
    // gesti di lancio: scintille alle mani mentre alza le braccia o carica la frusta
    if (this.pose && this.em > 0.07) { this.em = 0; if (this.pose.k === 'raise') for (const sd of [-1, 1]) { const h = this.hand(sd); this.sparks(h[0] + sd * 8, h[1] - 50, 1, 40, '#ff9ab0'); if (Math.random() < 0.3) RoseFX.emit(0, h[0] + sd * 8, h[1] - 50, sd * 15, -20, 1.2, 4, { g: 40 }); }
      else if (this.pose.k === 'whip') { const h = this.hand(-1); this.gather(h[0], h[1], 36, 2); } }
    for (const f of this.fl) {
      f.t += dt;
      if (f.k === 'whip') {
        const u = Math.min(1, f.t / f.dur), a = f.a0 + (f.a1 - f.a0) * u, tipx = this.x + Math.cos(a) * f.len, tipy = this.y + Math.sin(a) * f.len * 0.9;
        if (f.t > f.dur) { f.dead = true; this.shards(tipx, tipy, 6, 200); this.petals(tipx, tipy, 8, 120, { up: 40 }); this.flash(tipx, tipy, 44, 0.3); this.dust(tipx, tipy, 4); }
        else { this.sparks(tipx, tipy, 2, 90, '#ff9ab0'); if (Math.random() < 0.5) RoseFX.emit(0, tipx, tipy, U.rand(-30, 30), U.rand(-30, 20), 1.0, 4 + Math.random() * 3, { g: 90, drag: 1 });
          if (!f.hit) for (let s = 1; s <= 8; s++) { const d = f.len * s / 8, lag = (1 - s / 8) * 0.25 * Math.sign(f.a1 - f.a0);
            if (Math.hypot(this.x + Math.cos(a - lag) * d - pl.x, this.y + Math.sin(a - lag) * d - pl.y) < pl.r + 13) { f.hit = true; this.hurt(1.1); this.petals(pl.x, pl.y, 8, 140, { up: 40 }); this.sparks(pl.x, pl.y, 8, 160); break; } } }
      } else if (f.k === 'zone') {
        if (!f.done && f.t >= f.warn) { f.done = true; this.zoneBang(f, scene); }
        else if (!f.done) { f.em = (f.em || 0) + dt; if (f.em > (f.kind === 'bloom' ? 0.05 : 0.12)) { f.em = 0; if (f.kind === 'bloom') this.gather(f.x, f.y, f.r * 1.1, 2); else if (Math.random() < 0.6) this.sparks(f.x + U.rand(-f.r, f.r) * 0.8, f.y + U.rand(-f.r, f.r) * 0.6, 1, 30, '#ff7a93'); } }
        if (f.done && !f.hit && f.t < f.warn + f.act && U.dist(f, pl) < f.r + pl.r * 0.6) { f.hit = true; this.hurt(f.m); }
        if (f.done && f.t > f.warn + f.act && !f.gone) { f.gone = true; this.petals(f.x, f.y, f.kind === 'garden' ? 7 : 4, 70, { up: 30, g: 40 }); }
        if (f.t > f.warn + f.act + 0.35) f.dead = true;
      } else if (f.k === 'rose') { f.em = (f.em || 0) + dt; if (f.em > 0.2 && !f.fired) { f.em = 0; this.sparks(f.x + U.rand(-14, 14), f.y - 46 + U.rand(-14, 8), 1, 25, '#ffb3c4'); } if (f.t > f.life) f.dead = true; }
      else if (f.k === 'spiral') {
        f.ang += dt * (f.t < f.wind ? 4 : 7.5);
        const act = f.t > f.wind; f.em = (f.em || 0) + dt;
        if (f.em > (act ? 0.03 : 0.08)) { f.em = 0; const th = f.ang + Math.random() * 6.283, d = 40 + Math.random() * 80; RoseFX.emit(0, this.x + Math.cos(th) * d, this.y + Math.sin(th) * d * 0.9, -Math.sin(th) * (act ? 200 : 90), Math.cos(th) * (act ? 160 : 70), 0.9, 4 + Math.random() * 3, { g: -10, drag: 0.8 }); if (act) this.sparks(this.x + Math.cos(f.ang) * 118, this.y + Math.sin(f.ang) * 106, 1, 60); }
        if (f.t > f.wind + f.dur + 0.3) { f.dead = true; this.petals(this.x, this.y, 22, 190, { up: 30 }); this.wave(this.x, this.y, 150, 0.5); }
        else if (act && this.tt - f.lastHit > 0.45) for (let a = 0; a < 3; a++) {
          const th = f.ang + a * 2.094; let hit = false;
          for (let s = 0; s <= 6; s++) { const d = 35 + (118 - 35) * s / 6; if (Math.hypot(this.x + Math.cos(th) * d - pl.x, this.y + Math.sin(th) * d * 0.9 - pl.y) < pl.r + 12) hit = true; }
          if (hit) { f.lastHit = this.tt; this.hurt(0.9); this.sparks(pl.x, pl.y, 8, 170); this.petals(pl.x, pl.y, 5, 120); break; }
        }
      } else if (f.k === 'sector' && f.t > f.dur + 0.1) f.dead = true;
    }
    this.fl = this.fl.filter(f => !f.dead);
    for (const q of scene.projectiles || []) if (q.owner === 'boss' && !q.dead && Math.random() < 0.3) RoseFX.emit(2, q.x, q.y, U.rand(-10, 10), U.rand(-10, 10), 0.35, 2, { col: '#ff5d7a', drag: 3 });   // scia luminosa delle spine
    super.update(dt, scene);
  }
  // esplosione/eruzione di una zona: ogni tipo ha la propria identità
  zoneBang(f, scene) {
    const x = f.x, y = f.y;
    if (f.kind === 'root') { this.dust(x, y, 12); this.shards(x, y, 8, 230, '#4a2a22'); this.petals(x, y, 4, 90, { up: 50 }); this.wave(x, y, f.r * 1.8, 0.4, '#ff7a93'); this.flash(x, y, 70, 0.25, 0.6); }
    else if (f.kind === 'bloom') { this.flash(x, y, 420, 0.5); this.wave(x, y, f.r * 1.6, 0.5); this.wave(x, y, f.r * 2.4, 0.8, '#ff9ab0'); this.wave(x, y, f.r * 3.2, 1.1, '#ffd1dc'); this.petals(x, y, 44, 300, { up: 20 }); this.shards(x, y, 14, 300, '#9d1236'); this.sparks(x, y, 30, 260); }
    else { this.dust(x, y, 8); this.shards(x, y, 5, 170); this.petals(x, y, 6, 80, { up: 30 }); this.wave(x, y, f.r * 1.5, 0.45, '#ff7a93'); this.flash(x, y, 90, 0.35, 0.7); }
    scene.shake = Math.max(scene.shake || 0, f.kind === 'bloom' ? 7 : 3);
  }
  // ---------- disegno ----------
  barbs(G, pts, col) { G.fillStyle = col; for (let i = 1; i < pts.length - 1; i += 1) { const a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, sz = 7 - i * 0.4;
    for (const sg of [-1, 1]) { G.beginPath(); G.moveTo(pts[i][0] - dx / l * 2, pts[i][1] - dy / l * 2); G.lineTo(pts[i][0] + nx * sz * sg + dx / l * 3, pts[i][1] + ny * sz * sg + dy / l * 3); G.lineTo(pts[i][0] + dx / l * 3, pts[i][1] + dy / l * 3); G.fill(); } } }
  halo(G, x, y, s, a) { G.save(); G.globalCompositeOperation = 'lighter'; G.globalAlpha = a; G.drawImage(PetalFX.halo, x - s, y - s, s * 2, s * 2); G.restore(); }
  spike(G, bx, by, h, lean, w, col, edge) { G.fillStyle = col; G.strokeStyle = edge; G.lineWidth = 1.3; G.beginPath(); G.moveTo(bx - w, by); G.quadraticCurveTo(bx - w * 0.4 + lean * 0.4, by - h * 0.55, bx + lean, by - h); G.quadraticCurveTo(bx + w * 0.4 + lean * 0.4, by - h * 0.5, bx + w, by); G.closePath(); G.fill(); G.stroke(); }
  thorns(G, x, y, r, prog, alpha, n = 9, seed = 0) {
    G.save(); G.globalAlpha = alpha;
    for (let i = 0; i < n; i++) { const a = i * 6.283 / n + 0.3 + seed, rr = r * (0.45 + 0.5 * ((i * 7 + seed * 3) % 3) / 2), h = (18 + 30 * ((i * 5) % 3) / 2) * prog, bx = x + Math.cos(a) * rr, by = y + Math.sin(a) * rr * 0.75;
      this.spike(G, bx, by, h, Math.cos(a) * 8, 6, '#6e0d24', '#ff4d6d'); }
    G.restore();
  }
  ring(G, x, y, r, p, col, runes) {
    G.save(); G.strokeStyle = col; G.globalAlpha = 0.3 + 0.5 * p; G.lineWidth = 2.5; G.setLineDash([9, 6]); G.lineDashOffset = -this.tt * 22; G.beginPath(); G.ellipse(x, y, r, r * 0.75, 0, 0, 6.2832); G.stroke(); G.setLineDash([]);
    G.globalAlpha = 0.1 + 0.2 * p; G.fillStyle = col; G.fill();
    if (runes) { G.globalAlpha = 0.45 * p; G.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * 1.047 + this.tt * 0.8; G.beginPath(); G.ellipse(x, y, r * 0.66, r * 0.5, 0, a, a + 0.5); G.stroke(); } }
    G.restore();
  }
  rose(G, x, y, s, open, a) {   // rosa a tre giri di petali che si apre
    G.save(); G.globalAlpha = a;
    for (const [n, k, rot, col] of [[8, 1, 0, '#8e0f2a'], [6, 0.72, 0.5, '#c8203a'], [5, 0.46, 1.1, '#ff4d6d']]) for (let i = 0; i < n; i++) {
      const ang = i * 6.283 / n + rot + open * 0.5 * (k < 1 ? -1 : 1), rr = s * k * (0.3 + 0.7 * open);
      G.fillStyle = col; G.beginPath(); G.ellipse(x + Math.cos(ang) * rr * 0.5, y + Math.sin(ang) * rr * 0.36, rr * 0.5, rr * 0.28, ang, 0, 6.2832); G.fill(); }
    G.fillStyle = '#ffd9e2'; G.beginPath(); G.arc(x, y, s * 0.12, 0, 6.2832); G.fill(); G.restore();
  }
  drawGround(r, t) {
    const G = r.g;
    for (const f of this.fl) {
      if (f.k === 'zone') {
        const wp = Math.min(1, f.t / f.warn), bloom = f.kind === 'bloom';
        if (f.t < f.warn) {
          this.ring(G, f.x, f.y, f.r, wp, bloom ? '#ff4d6d' : '#ff5252', true);
          if (bloom) { this.halo(G, f.x, f.y, f.r * 1.2, 0.25 * wp); this.rose(G, f.x, f.y, 70 + 16 * Math.sin(t * 9) * wp, wp, 0.95); }
          else if (f.kind === 'garden') for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, bx = f.x + Math.cos(a) * f.r * 0.8, by = f.y + Math.sin(a) * f.r * 0.6; this.rose(G, bx, by, 9 * wp, wp, 0.9 * wp); }
          else for (let i = 0; i < 5; i++) { const a = i * 1.257, bx = f.x + Math.cos(a) * f.r * 0.5, by = f.y + Math.sin(a) * f.r * 0.38; this.spike(G, bx, by, 14 * wp * wp, 0, 3.5, '#4a1a26', '#ff7a93'); }
        } else {
          const u = Math.min(1, (f.t - f.warn) / 0.14), fade = f.t > f.warn + f.act ? 1 - (f.t - f.warn - f.act) / 0.35 : 1, sh = f.t > f.warn + f.act ? fade : 1;
          G.save(); G.globalAlpha = 0.5 * fade; G.strokeStyle = '#2a0a14'; G.lineWidth = 2;   // crepe nel terreno
          for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.x; G.beginPath(); G.moveTo(f.x, f.y); G.lineTo(f.x + Math.cos(a) * f.r * 0.55, f.y + Math.sin(a) * f.r * 0.4); G.lineTo(f.x + Math.cos(a + 0.2) * f.r * 1.0, f.y + Math.sin(a + 0.2) * f.r * 0.75); G.stroke(); } G.restore();
          if (bloom) { G.save(); G.globalAlpha = 0.5 * fade; G.fillStyle = '#c2185b'; G.beginPath(); G.ellipse(f.x, f.y, f.r, f.r * 0.75, 0, 0, 6.2832); G.fill(); G.restore(); this.rose(G, f.x, f.y, 80 * sh, 1, fade); }
          this.thorns(G, f.x, f.y, f.r, u * sh, fade, f.kind === 'garden' ? 13 : 8, f.x * 0.01);
          if (f.kind === 'garden') this.rose(G, f.x, f.y - 22 * u, 22 * sh, u, fade);
        }
      } else if (f.k === 'sector' && f.t < f.dur) {
        const p = f.t / f.dur; G.save(); G.globalAlpha = 0.14 + 0.3 * p; G.fillStyle = '#ff3355'; G.beginPath(); G.moveTo(this.x, this.y); G.ellipse(this.x, this.y, f.len, f.len * 0.75, 0, f.a - f.arc, f.a + f.arc); G.closePath(); G.fill();
        G.globalAlpha = 0.3 + 0.5 * p; G.strokeStyle = '#ff9ab0'; G.lineWidth = 2; G.stroke(); G.restore();
      }
    }
    RoseFX.draw(r, 0);
  }
  drawAir(r, t) {
    const G = r.g;
    for (const f of this.fl) {
      if (f.k === 'rose') {
        const op = Math.min(1, f.t / 0.5), bob = Math.sin(t * 3 + f.x) * 4, a = f.fired ? Math.max(0, 1 - f.t / 0.5) : 1, charge = f.fired ? 0 : Math.min(1, f.t / 1.8);
        this.halo(G, f.x, f.y - 46 + bob, 22 + 22 * charge, (0.35 + 0.4 * charge) * a);
        for (let i = 0; i < 3; i++) { const an = t * 2 + i * 2.094 + f.x; G.save(); G.globalAlpha = 0.8 * a * op; G.fillStyle = '#ff7a93'; G.beginPath(); G.ellipse(f.x + Math.cos(an) * 24, f.y - 46 + bob + Math.sin(an) * 9, 3.4, 1.8, an, 0, 6.2832); G.fill(); G.restore(); }
        this.rose(G, f.x, f.y - 46 + bob, 19, op, a);
      } else if (f.k === 'whip') {
        const u = Math.min(1, f.t / f.dur), sg = Math.sign(f.a1 - f.a0);
        const trace = (uu, w, c, al, barbs) => { const a = f.a0 + (f.a1 - f.a0) * Math.max(0, uu), pts = []; for (let s = 0; s <= 9; s++) { const d = f.len * s / 9, lag = (1 - s / 9) * 0.25 * sg; pts.push([this.x + Math.cos(a - lag) * d, this.y + Math.sin(a - lag) * d * 0.9]); }
          G.save(); G.globalAlpha = al; G.lineCap = 'round'; G.lineWidth = w; G.strokeStyle = c; G.beginPath(); pts.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.stroke(); G.restore(); if (barbs) this.barbs(G, pts, '#3a0614'); return pts; };
        trace(u - 0.24, 5, '#ff3355', 0.12); trace(u - 0.16, 5, '#ff3355', 0.2); trace(u - 0.08, 6, '#ff3355', 0.32);   // scia di movimento
        trace(u, 7, '#5a0a1e', 1, false); const pts = trace(u, 3, '#ff4d6d', 1, true); const tip = pts[pts.length - 1]; this.halo(G, tip[0], tip[1], 28, 0.8);
      } else if (f.k === 'spiral') {
        const act = f.t > f.wind, al = act ? 0.95 : 0.35 + 0.4 * f.t / f.wind;
        for (let a = 0; a < 3; a++) { const th = f.ang + a * 2.094, pts = []; for (let s = 0; s <= 8; s++) { const d = 35 + 83 * s / 8, an = th - s * 0.13; pts.push([this.x + Math.cos(an) * d, this.y + Math.sin(an) * d * 0.9]); }
          G.save(); G.globalAlpha = al * 0.5; G.strokeStyle = '#ff3355'; G.lineWidth = 9; G.lineCap = 'round'; G.beginPath(); pts.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.stroke();
          G.globalAlpha = al; G.strokeStyle = '#ffb3c4'; G.lineWidth = 3; G.stroke(); G.restore(); this.barbs(G, pts, '#4a0a1c'); const e = pts[pts.length - 1]; this.halo(G, e[0], e[1], 22, act ? 0.7 : 0.3); }
      }
    }
    RoseFX.draw(r, 1);
  }
  // sprite definitivo: idle/camminata per direzione, attacchi legati alla mossa in corso, morte sui frame della tavola
  drawSprite(r, t) {
    const K = 'regina', G = r.g, iSc = this.introScale == null ? 1 : this.introScale, iA = this.introAlpha == null ? 1 : this.introAlpha;
    const sc = (this.r * 4.5 * iSc) / RoseSprites.idleH(K), fy = this.y + this.r * 0.95, pl = this.scene && this.scene.player;
    const d = RoseSprites.dirOf(pl ? U.ang(this, pl) : Math.PI / 2), n = a => RoseSprites.len(K, a), ps = this.pose; let an, fi;
    if (this.dead) { an = 'death'; fi = Math.min(n('death') - 1, Math.floor(U.clamp(this.deathElapsed / this.deathDuration, 0, 1) * n('death'))); }
    else if (this.phaseTransition > 0) { an = 'attack_up'; fi = Math.min(n(an) - 1, Math.floor((1 - this.phaseTransition / 2.4) * n(an))); }
    else if (ps && ps.k) {
      const u = U.clamp(ps.t / ps.dur, 0, 0.999), mv = this.hist[this.hist.length - 1];
      if (ps.k === 'whip') { const lr = (d === 'left' || d === 'right') ? d : (pl && pl.x < this.x ? 'left' : 'right'); an = 'attack_' + lr; fi = Math.min(n(an) - 1, Math.floor(u * n(an))); }
      else if (ps.k === 'spin') { an = 'attack_' + (Math.sin(this.tt * 3) > 0 ? 'right' : 'left'); fi = Math.floor(this.tt * 12) % Math.max(1, n(an)); }
      else { an = (mv === 'rain' || mv === 'bloom' || mv === 'veilStep') ? 'attack_up' : 'attack_down'; fi = Math.min(Math.max(0, n(an) - 1), Math.floor(u * n(an))); }
    } else if (Math.hypot(this.vx, this.vy) > 20) { an = 'walk_' + RoseSprites.dirOf(Math.atan2(this.vy, this.vx)); fi = Math.floor(t * 8) % n(an); }
    else { an = 'idle'; fi = Math.floor(t * 4) % n('idle'); }
    r.ellipse(this.x, fy, this.r * 0.95 * iSc, this.r * 0.3 * iSc, '#000', 0.5 * iA);
    RoseSprites.draw(G, K, an, fi, this.x, fy, sc, { flash: this.hit > 0, alpha: (this.fade ? 0.35 : 1) * iA });
  }
  draw(r) {
    if (this.dead) { if (RoseSprites.ready('regina')) this.drawSprite(r, performance.now() / 1000); else super.draw(r); RoseFX.draw(r, 0); RoseFX.draw(r, 1); return; }
    const t = performance.now() / 1000, G = r.g, ps = this.pose, tr = this.phaseTransition;
    this.drawGround(r, t);
    const flipX = this.scene?.player ? this.scene.player.x < this.x : false, sgn = flipX ? -1 : 1;
    let rot = 0, scale = this.phaseTwo ? 1.08 : 1, lift = 0, squash = 1;
    if (ps) { const u = ps.t / ps.dur;
      if (ps.k === 'whip') rot = (u < 0.5 ? -0.2 * u * 2 : 0.25 * (1 - u) * 2) * sgn;
      else if (ps.k === 'raise') { lift = -10 * Math.min(1, ps.t / 0.4); scale *= 1.05; }
      else if (ps.k === 'spin') squash = 0.35 + 0.65 * Math.abs(Math.cos(this.tt * 9)); }
    if (tr > 0) { lift = -14 - Math.sin(t * 14) * 3; scale = 1 + (1 - tr / 2.4) * 0.08; }
    const bob = Math.sin(t * 2.6) * 4;
    if (!RoseSprites.ready('regina')) r.ellipse(this.x, this.y + this.r, this.r * .9, this.r * .3, '#000', .5);
    this.drawAuraAndTrail(r, t);
    if (this.phaseTwo || tr > 0) { this.halo(G, this.x, this.y - this.r * 0.3, this.r * (2.4 + 0.25 * Math.sin(t * 5)), 0.32 + (tr > 0 ? 0.3 : 0)); this.thorns(G, this.x, this.y + this.r * 0.55, this.r * 1.3, 0.9, 0.85, 11); }
    if (RoseSprites.ready('regina')) this.drawSprite(r, t);
    else {   // senza lo sprite (caricamento non ancora finito) resta il disegno di riserva
      G.save(); G.translate(this.x, this.y + this.r); G.scale(squash, 1); G.translate(-this.x, -(this.y + this.r));
      const img = Assets.img(this.key + '_q34') || Assets.img(this.key + '_front') || this.img, al = this.fade ? .3 : (this.hit > 0 ? .65 : 1);
      if (img !== this.img) r.spriteFit(img, this.x, this.y + this.r + bob + lift, this.r * 3.6 * scale, { alpha: al, rot, flipX }); else r.sprite(this.img, this.x, this.y + bob + lift, this.r * 2.9 * scale, { alpha: al, rot, flipX });
      G.restore();
    }
    if (ps && ps.k === 'raise') for (const s of [-1, 1]) { G.save(); G.strokeStyle = '#c2185b'; G.lineWidth = 3; G.beginPath(); G.moveTo(this.x + s * 14, this.y - 4); G.quadraticCurveTo(this.x + s * 30, this.y - 38, this.x + s * 22, this.y - 62 + Math.sin(t * 5) * 3); G.stroke(); G.restore(); this.halo(G, this.x + s * 22, this.y - 62, 16, 0.55); }
    if (ps && ps.k === 'whip' && ps.t < ps.dur * 0.55) { G.save(); G.strokeStyle = '#ff3355'; G.lineWidth = 3; G.beginPath(); G.moveTo(this.x - sgn * 12, this.y); G.quadraticCurveTo(this.x - sgn * 34, this.y - 28, this.x - sgn * 46, this.y - 6); G.stroke(); G.restore(); this.halo(G, this.x - sgn * 46, this.y - 6, 18, 0.5 + 0.3 * Math.sin(t * 20)); }
    this.drawAir(r, t);
  }
}
BOSS_CLASSES.regina_rose = ReginaRoseV2;
