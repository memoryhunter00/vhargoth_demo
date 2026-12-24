// Chioma dell'albero del Corridoio delle Prove: dopo il risveglio del Cristallo l'albero morto rifiorisce.
// Centinaia di foglie disegnate (sprite con nervature e sfumature), su 3 strati di profondità, che sbocciano dal tronco verso
// l'esterno e poi ondeggiano al vento. Foglie in più cadono dalla chioma (vedi AsciiFX.Ambient 'leaf'), lucciole di luce e ombra a terra.
class Canopy {
  static sprites = null;
  static PALETTES = [
    ['#123d24', '#1f6a35', '#0b2616'],   // verde profondo
    ['#1f6a35', '#3a9a47', '#12401f'],
    ['#2f8a3c', '#62c24f', '#1a5a28'],
    ['#4fae45', '#9ae35e', '#2c7a2f'],   // verde fresco
    ['#1a6a5c', '#3fb89c', '#0e3f37'],   // verde-acqua
    ['#b98f24', '#f0d46a', '#7d5d12']    // qualche foglia dorata
  ];
  static glowSprite(color) {
    Canopy._gl = Canopy._gl || {};
    if (Canopy._gl[color]) return Canopy._gl[color];
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return (Canopy._gl[color] = c);
  }
  // Salice piangente: foglie lanceolate strette, verde-argento (più chiare verso le punte dei rami)
  static WILLOW_PAL = [
    ['#2a5a2c', '#4f8f3d', '#163a1a'],   // verde scuro (strato dietro)
    ['#3f7a35', '#7fb552', '#244d24'],
    ['#5f9a45', '#a5d172', '#2f6a2c'],
    ['#7fb25a', '#cfe596', '#43723a'],   // verde-giallo chiaro, tipico del salice
    ['#4a8f7a', '#9fd4bf', '#2a5e4f'],   // riflessi argentati
    ['#b8a84a', '#eadf8a', '#7a6a24']    // rare foglie dorate
  ];
  static makeWillowSprites() {
    if (Canopy.wsprites) return Canopy.wsprites;
    const out = [];
    for (const [a, b, edge] of Canopy.WILLOW_PAL) {
      for (let v = 0; v < 2; v++) {
        const W = 46, H = v ? 9 : 12, c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'), cy = H / 2, hh = H * 0.46;
        g.beginPath(); g.moveTo(1, cy);
        g.bezierCurveTo(W * 0.25, cy - hh * 1.3, W * 0.7, cy - hh * 1.1, W - 1, cy);
        g.bezierCurveTo(W * 0.7, cy + hh * 1.1, W * 0.25, cy + hh * 1.3, 1, cy); g.closePath();
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, b); gr.addColorStop(0.55, a); gr.addColorStop(1, edge);
        g.fillStyle = gr; g.fill(); g.lineWidth = 1; g.strokeStyle = edge; g.stroke();
        g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,230,0.38)'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, cy); g.lineTo(W - 4, cy); g.stroke(); g.restore();
        out.push(c);
      }
    }
    return (Canopy.wsprites = out);
  }
  static makeSprites() {
    if (Canopy.sprites) return Canopy.sprites;
    const out = [];
    for (const [a, b, edge] of Canopy.PALETTES) {
      for (let v = 0; v < 2; v++) { // due forme: ovale e allungata
        const W = 56, H = v ? 26 : 34, c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d'), cy = H / 2, hh = H * 0.46;
        g.beginPath(); g.moveTo(2, cy);
        g.bezierCurveTo(W * 0.22, cy - hh * 1.15, W * 0.68, cy - hh * 1.05, W - 3, cy);
        g.bezierCurveTo(W * 0.68, cy + hh * 1.05, W * 0.22, cy + hh * 1.15, 2, cy); g.closePath();
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, b); gr.addColorStop(0.55, a); gr.addColorStop(1, edge);
        g.fillStyle = gr; g.fill(); g.lineWidth = 1.4; g.strokeStyle = edge; g.stroke();
        g.save(); g.clip();
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(3, cy); g.lineTo(W - 6, cy); g.stroke(); // nervatura centrale
        g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1;
        for (let k = 1; k <= 4; k++) { const x = 6 + k * (W - 16) / 5; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + 7, cy - hh * 0.8); g.moveTo(x, cy); g.lineTo(x + 7, cy + hh * 0.8); g.stroke(); }
        const hl = g.createRadialGradient(W * 0.38, cy - hh * 0.4, 1, W * 0.38, cy - hh * 0.4, W * 0.45); // riflesso di luce
        hl.addColorStop(0, 'rgba(255,255,230,0.38)'); hl.addColorStop(1, 'rgba(255,255,230,0)');
        g.fillStyle = hl; g.fillRect(0, 0, W, H); g.restore();
        out.push(c);
      }
    }
    return (Canopy.sprites = out);
  }

  constructor(scene, cfg) {
    this.s = scene; this.cfg = cfg; this.t0 = null; this.grow = 0; this.leaves = []; this.buds = [];
    let seed = 1337 + Math.round(cfg.trunk[0] * 7 + cfg.trunk[1] * 13); const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const tx = cfg.trunk[0], ty = cfg.trunk[1];
    this.cx = tx; this.cy = ty;
    if (cfg.style === 'willow') { this.buildWillow(cfg, R); return; }
    let maxD = 1;
    for (const [lx, ly, lr] of cfg.lobes) maxD = Math.max(maxD, Math.hypot(lx - tx, ly - ty) + lr);
    this.maxD = maxD;
    for (const [lx, ly, lr] of cfg.lobes) {
      const n = Math.round(lr * lr * 0.0105 * (cfg.density || 1));
      for (let k = 0; k < n; k++) {
        const a = R() * 6.2832, d = Math.sqrt(R()) * lr, x = lx + Math.cos(a) * d, y = ly + Math.sin(a) * d * 0.82;
        const layer = R() < 0.3 ? 0 : R() < 0.6 ? 1 : 2; // 0 = fondo (scuro), 2 = davanti (chiaro)
        const pal = layer === 0 ? Math.floor(R() * 2) : layer === 1 ? 1 + Math.floor(R() * 3) : 2 + Math.floor(R() * 3.4);
        this.leaves.push({ x, y, layer, v: Math.min(5, pal) * 2 + (R() < 0.5 ? 0 : 1), sz: (layer === 0 ? 1.18 : layer === 1 ? 1.0 : 0.86) * (0.8 + R() * 0.5),
          rot: R() * 6.2832, ph: R() * 6.2832, fq: 0.9 + R() * 1.5, delay: Math.min(0.6, Math.hypot(x - tx, y - ty) / maxD * 0.55) + R() * 0.14, a: layer === 0 ? 0.85 : 0.96 });
        if (R() < 0.035) this.buds.push({ x, y, ph: R() * 6.2832, r: 1.6 + R() * 1.6 });
      }
    }
    this.leaves.sort((p, q) => p.layer - q.layer || p.y - q.y);
  }

  // ---- Salice piangente ----------------------------------------------------------------------------------------
  // cfg.crown = [cx, cy, rx, ry] cupola di rami; cfg.ground = y a cui arrivano le tende; cfg.strands / cfg.dome = quantità.
  // Le tende (strands) partono dalla cupola e pendono verso terra: più lunghe ai lati, più corte davanti al tronco (che resta visibile).
  buildWillow(cfg, R) {
    const [cx, cy, rx, ry] = cfg.crown, gy = cfg.ground, tx = cfg.trunk[0], ty = cfg.trunk[1];
    this.willow = true; this.maxD = Math.hypot(rx, ry) * 1.1; this.strands = []; this.dome = []; this.buds = [];
    const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    const NS = cfg.strands || 120;
    for (let i = 0; i < NS; i++) {
      const th = Math.PI + R() * Math.PI, rr = 0.5 + 0.5 * Math.sqrt(R());
      const ax = cx + Math.cos(th) * rx * rr, ay = cy + Math.sin(th) * ry * rr * 0.8 + ry * 0.3;
      const k = Math.abs(ax - cx) / rx, target = Math.max(30, gy - ay);
      const len = Math.max(40, target * (0.38 + 0.62 * sm((k - 0.08) / 0.5)) * (0.78 + 0.22 * R()));
      const layer = R() < 0.3 ? 0 : R() < 0.55 ? 1 : 2, N = Math.max(4, Math.round(len / 20));
      const st = { ax, ay, len, N, layer, out: Math.sign(ax - cx) * k * 18, amp: 5 + len * 0.035 + R() * 4, fq: 0.7 + R() * 0.7, ph: R() * 6.2832, leaves: [] };
      const dTrunk = Math.hypot(ax - tx, ay - ty) / this.maxD;
      for (let n = 0; n < N; n++) {
        const tt = (n + 0.6) / N, side = n % 2 ? 1 : -1;
        const pal = layer === 0 ? Math.floor(R() * 2) : layer === 1 ? 1 + Math.floor(R() * 3) : (R() < 0.05 ? 5 : 2 + Math.floor(R() * 3));
        st.leaves.push({ tt, v: pal * 2 + (R() < 0.5 ? 0 : 1), rot: Math.PI / 2 + side * (0.45 + R() * 0.35), sz: 0.9 + R() * 0.3,
          delay: Math.min(0.7, dTrunk * 0.4 + tt * 0.25 + R() * 0.06), a: layer === 0 ? 0.86 : 0.96 });
      }
      if (R() < 0.2) this.buds.push({ st, ph: R() * 6.2832, r: 1.5 + R() * 1.4 });
      this.strands.push(st);
    }
    const ND = cfg.dome || 300;
    for (let i = 0; i < ND; i++) {
      const a = R() * 6.2832, d = Math.sqrt(R()), x = cx + Math.cos(a) * d * rx, y = Math.min(cy + ry * 0.35, cy + Math.sin(a) * d * ry * 0.75 - ry * 0.05);
      const pal = 1 + Math.floor(R() * 4);
      this.dome.push({ x, y, v: pal * 2 + (R() < 0.5 ? 0 : 1), rot: Math.PI / 2 + Math.max(-1, Math.min(1, (x - cx) / rx)) * 0.6 + (R() - 0.5) * 0.8,
        sz: 1.1 + R() * 0.3, ph: R() * 6.2832, fq: 0.9 + R() * 1.4, delay: Math.min(0.6, Math.hypot(x - tx, y - ty) / this.maxD * 0.35 + R() * 0.05), a: 0.95 });
    }
    this.strands.sort((p, q) => p.layer - q.layer);
  }
  // posizione di un punto della tenda (tt 0..1) con l'ondeggiare del vento
  strandPos(st, tt, t, gs) {
    const e = 1 - tt, sw = Math.sin(t * st.fq + st.ph - tt * 1.9) * st.amp * Math.pow(tt, 1.25) * (0.55 + gs * 0.9);
    return [st.ax + st.out * (1 - e * e) + sw, st.ay + st.len * tt, sw];
  }
  drawWillow(r, t) {
    const S = Canopy.makeWillowSprites(), G = r.g, glow = this.s.game.soul.glow, c = this.cfg;
    const gust = (x) => 0.5 + 0.5 * Math.sin(t * 0.8 + x * 0.006);
    const cam = this.s.cam, vx0 = cam.x - 30, vx1 = cam.x + U.W + 30, vy0 = cam.y - 30, vy1 = cam.y + U.H + 30;
    G.save();
    const m = G.getTransform(), ma = m.a, mb = m.b, mc = m.c, md = m.d, me = m.e, mf = m.f; let lastA = -1;
    const leaf = (spr, x, y, ang, sz, e, al) => {
      if (x < vx0 || x > vx1 || y < vy0 || y > vy1) return;
      const w = spr.width * 0.55 * sz * e, h = spr.height * 0.55 * sz * e; if (Math.abs(al - lastA) > 0.01) { G.globalAlpha = al; lastA = al; }
      const cs = Math.cos(ang), sn = Math.sin(ang);
      G.setTransform(ma * cs + mc * sn, mb * cs + md * sn, -ma * sn + mc * cs, -mb * sn + md * cs, ma * x + mc * y + me, mb * x + md * y + mf);
      G.drawImage(spr, -w * 0.5, -h * 0.5, w, h);
    };
    const ease = (u) => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
    const drawStrands = (layer) => {
      for (const st of this.strands) {
        if (st.layer !== layer) continue;
        if (st.ax < vx0 - 40 || st.ax > vx1 + 40 || st.ay > vy1 || st.ay + st.len < vy0) continue;
        const gs = gust(st.ax), reach = Math.max(0, Math.min(1, (this.grow - 0.08) / 0.5)); // il ramo scende man mano che sboccia
        if (reach <= 0) continue;
        G.setTransform(m); G.globalAlpha = 0.5 * this._fade; lastA = -1; G.lineWidth = 1; G.strokeStyle = layer === 0 ? '#1b3a1c' : '#3d5a28'; G.beginPath();
        for (let k = 0; k <= 6; k++) { const p = this.strandPos(st, k / 6 * reach, t, gs); k ? G.lineTo(p[0], p[1]) : G.moveTo(p[0], p[1]); }
        G.stroke();
        for (const f of st.leaves) {
          const u = Math.max(0, Math.min(1, (this.grow - f.delay) / 0.3)); if (u <= 0) continue;
          const p = this.strandPos(st, f.tt, t, gs);
          leaf(S[f.v], p[0], p[1], f.rot + p[2] * 0.012, f.sz, ease(u), f.a * this._fade * Math.min(1, u * 2));
        }
      }
    };
    drawStrands(0);
    for (const f of this.dome) { // cupola di foglie
      const u = Math.max(0, Math.min(1, (this.grow - f.delay) / 0.32)); if (u <= 0) continue;
      const gs = gust(f.x), x = f.x + Math.sin(t * 0.9 + f.ph) * (0.8 + gs * 1.6), y = f.y + Math.cos(t * 1.1 + f.ph) * 0.8;
      leaf(S[f.v], x, y, f.rot + Math.sin(t * f.fq + f.ph) * (0.10 + gs * 0.2), f.sz, ease(u), f.a * this._fade * Math.min(1, u * 2));
    }
    drawStrands(1); drawStrands(2);
    G.setTransform(m);
    // boccioli di luce (colore dell'anima) sulle punte dei rami
    const gl = Canopy.glowSprite(glow); G.globalCompositeOperation = 'lighter';
    const ub = Math.max(0, Math.min(1, (this.grow - 0.6) / 0.35));
    if (ub > 0) for (const b of this.buds) {
      const p = this.strandPos(b.st, 0.96, t, gust(b.st.ax)); if (p[0] < vx0 || p[0] > vx1 || p[1] < vy0 || p[1] > vy1) continue;
      G.globalAlpha = (0.3 + 0.7 * Math.max(0, Math.sin(t * 1.6 + b.ph))) * ub * this._fade;
      const sz = b.r * 7; G.drawImage(gl, p[0] - sz / 2, p[1] - sz / 2, sz, sz);
    }
    G.restore();
    r.light(c.light[0], c.light[1], c.light[2] + Math.sin(t * 1.3) * 10, '#8fd97a', 0.10 * this.grow);
  }

  update(dt) {
    if (!this.awake()) { this.grow = 0; this.t0 = null; return; }
    this.t0 = (this.t0 == null ? 0 : this.t0) + dt;
    const isSanc = this.s && this.s.zoneId === 'santuario';
    this.grow = Math.min(1, Math.max(0, (this.t0 - (isSanc ? 0.35 : 0.5)) / (isSanc ? 4.2 : 3.4)));
  }
  awake() { const s = this.s; return !!(s.game.crystalAwake || (s.awaken && s.awaken.ign)); } // parte appena il Cristallo si accende
  get alive() { return this.grow > 0.02; }
  // l'albero è (almeno in parte) dentro la schermata?
  visible() { const c = this.s.cam, b = this.cfg.bounds; return b[2] > c.x - 40 && b[0] < c.x + U.W + 40 && b[3] > c.y - 40 && b[1] < c.y + U.H + 40; }
  randomPoint() {
    if (this.willow) { const st = this.strands[Math.floor(Math.random() * this.strands.length)], p = this.strandPos(st, 0.3 + Math.random() * 0.7, this.s.t || 0, 0.5); return { x: p[0], y: p[1] }; }
     const L = this.cfg.lobes[Math.floor(Math.random() * this.cfg.lobes.length)], a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * L[2]; return { x: L[0] + Math.cos(a) * d, y: L[1] + Math.sin(a) * d * 0.8 }; }

  // ombra morbida sul pavimento: si disegna sotto personaggi e nemici
  drawGround(r) {
    if (!this.alive || !this.visible()) return;
    const G = r.g, c = this.cfg, k = this.grow; G.save();
    G.translate(c.shadow[0], c.shadow[1]); G.scale(1, 0.55);
    const g = G.createRadialGradient(0, 0, 10, 0, 0, c.shadow[2]);
    g.addColorStop(0, 'rgba(2,12,6,' + (0.42 * k) + ')'); g.addColorStop(1, 'rgba(2,12,6,0)');
    G.fillStyle = g; G.beginPath(); G.arc(0, 0, c.shadow[2], 0, 7); G.fill(); G.restore();
  }

  // chioma: si disegna sopra il giocatore (che è dietro l'albero)
  draw(r, t) {
    if (!this.alive || !this.visible()) return;
    const S = Canopy.makeSprites(), G = r.g, p = this.s.player, glow = this.s.game.soul.glow;
    const c = this.cfg;
    const under = p && p.x > c.bounds[0] && p.x < c.bounds[2] && p.y > c.bounds[1] - 60 && p.y < c.base ? 1 : 0;
    this._fade = (this._fade == null ? 1 : this._fade) + ((under ? 0.55 : 1) - (this._fade == null ? 1 : this._fade)) * 0.12; // sotto la chioma diventa più trasparente
    if (this.willow) return this.drawWillow(r, t);
    const gust = (x) => 0.5 + 0.5 * Math.sin(t * 0.8 + x * 0.006);
    G.save();
    const cam = this.s.cam, vx0 = cam.x - 30, vx1 = cam.x + U.W + 30, vy0 = cam.y - 30, vy1 = cam.y + U.H + 30;
    const m = G.getTransform(), ma = m.a, mb = m.b, mc = m.c, md = m.d, me = m.e, mf = m.f; // trasformazione della camera: una sola setTransform per foglia
    let lastA = -1;
    for (const f of this.leaves) {
      if (f.x < vx0 || f.x > vx1 || f.y < vy0 || f.y > vy1) continue; // fuori schermo
      const u = Math.max(0, Math.min(1, (this.grow - f.delay) / 0.32)); if (u <= 0) continue;
      const e = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); // easeOutBack: foglia che sboccia con un piccolo rimbalzo
      const lay = f.layer, gs = gust(f.x);
      const ang = f.rot + Math.sin(t * f.fq + f.ph) * (0.18 + gs * 0.30) * (0.6 + lay * 0.35);
      const x = f.x + Math.sin(t * 0.9 + f.ph) * (1.2 + gs * 2.4) * (0.7 + lay * 0.3), y = f.y + Math.cos(t * 1.1 + f.ph) * 1.1;
      const spr = S[f.v], w = spr.width * 0.42 * f.sz * e, h = spr.height * 0.42 * f.sz * e;
      const al = f.a * this._fade * Math.min(1, u * 2); if (Math.abs(al - lastA) > 0.01) { G.globalAlpha = al; lastA = al; }
      const cs = Math.cos(ang), sn = Math.sin(ang);
      G.setTransform(ma * cs + mc * sn, mb * cs + md * sn, -ma * sn + mc * cs, -mb * sn + md * cs, ma * x + mc * y + me, mb * x + md * y + mf);
      G.drawImage(spr, -w * 0.5, -h * 0.5, w, h);
    }
    G.setTransform(m);
    // boccioli di luce (oro caldo e argento nel Santuario, colore dell'anima altrove)
    const isSanc = this.s && this.s.zoneId === 'santuario';
    const gl = Canopy.glowSprite(isSanc ? '#ffe38e' : glow);
    const gl2 = isSanc ? Canopy.glowSprite('#eef4ff') : gl;
    G.globalCompositeOperation = 'lighter';
    const ub = Math.max(0, Math.min(1, (this.grow - 0.55) / 0.35));
    if (ub > 0) for (let bi = 0; bi < this.buds.length; bi++) {
      const b = this.buds[bi];
      if (b.x < vx0 || b.x > vx1 || b.y < vy0 || b.y > vy1) continue;
      G.globalAlpha = (0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 + b.ph))) * ub * this._fade;
      const sz = b.r * (isSanc ? 8.0 : 7);
      G.drawImage(isSanc && bi % 3 === 0 ? gl2 : gl, b.x + Math.sin(t * 0.9 + b.ph) * 2 - sz / 2, b.y - sz / 2, sz, sz);
    }
    G.restore();
    r.light(c.light[0], c.light[1], c.light[2] + Math.sin(t * 1.3) * 10, isSanc ? '#d8e882' : '#7bd96a', (isSanc ? 0.14 : 0.10) * this.grow);
    if (isSanc) r.light(c.light[0], c.light[1] - 12, c.light[2] * 0.65, '#ffe49a', 0.08 * this.grow);
  }
}
window.Canopy = Canopy;
