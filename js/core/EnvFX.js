// Effetti d'ambiente delle zone illustrate (non sono particelle ASCII: si disegnano sul canvas).
//  - ACQUA (Z.water): le zone d'acqua dell'illustrazione ondeggiano davvero. Il disegno viene ridisegnato a strisce orizzontali
//    spostate di 1-2 px con un'onda, quindi i pixel dell'acqua "tremano"; sopra scorrono anelli di luce (increspature).
//  - NEBBIA (Z.fog): nuvole basse e morbide che scorrono lentamente col vento e velano un po' anche personaggi e nemici.
//  - PRATO (Z.grass): fili d'erba che ondeggiano e fiorellini che sbocciano nelle zone erbose dell'illustrazione quando il Cristallo è acceso.
// Le coordinate delle configurazioni (world.js) sono già in pixel di mondo.
const EnvFX = {
  _seed(n) { let s = n | 0 || 1; return () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 0) / 4294967296); }; },
  _pip(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi)) inside = !inside;
    }
    return inside;
  },
  _nearPoly(x, y, poly, pad) {
    const p2 = pad * pad;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const ax = poly[j][0], ay = poly[j][1], bx = poly[i][0], by = poly[i][1];
      const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / d2));
      const px = ax + dx * t - x, py = ay + dy * t - y;
      if (px * px + py * py < p2) return true;
    }
    return false;
  },
  _polyArea(poly) {
    let a = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    return Math.abs(a) * 0.5;
  },
  _distSeg2(x, y, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, d2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / d2));
    const px = x1 + dx * t - x, py = y1 + dy * t - y;
    return px * px + py * py;
  },

  // ---------------------------------------------------------------- ACQUA
  makeWater(list) {
    if (!list || !list.length) return [];
    return list.map((w, i) => {
      const R = EnvFX._seed(917 + i * 131 + Math.round(w.x0 + w.y0));
      const n = Math.max(8, Math.min(40, Math.round((w.x1 - w.x0) * (w.y1 - w.y0) / 5500)));
      const rip = [];
      for (let k = 0; k < n; k++) rip.push({ x: w.x0 + R() * (w.x1 - w.x0), ph: R(), sp: (0.025 + R() * 0.035) * (w.flow / 14), len: 10 + R() * 22, a: 0.35 + R() * 0.65, big: R() < 0.25 });
      return Object.assign({}, w, { rip });
    });
  },
  drawWater(scene, r) {
    let bg = Assets.img('bg_' + scene.zoneId); if (bg && window.Awaken) bg = Awaken.src(scene, bg); if (!bg || !scene.waterFx || !scene.waterFx.length) return;
    const G = r.g, cam = scene.cam, t = scene.t, kx = bg.width / scene.Z.w, ky = bg.height / scene.Z.h;
    for (const w of scene.waterFx) {
      if (w.x1 < cam.x || w.x0 > cam.x + U.W || w.y1 < cam.y || w.y0 > cam.y + U.H) continue;
      G.save();
      G.beginPath(); w.poly.forEach((q, i) => i ? G.lineTo(q[0], q[1]) : G.moveTo(q[0], q[1])); G.closePath(); G.clip();
      // 1) ondeggio: strisce di 3 px spostate in orizzontale (due onde sovrapposte: l'acqua "respira" invece di scorrere a scatti)
      const step = 3, ya = Math.max(w.y0, cam.y), yb = Math.min(w.y1, cam.y + U.H), xa = Math.max(w.x0 - 8, cam.x), xb = Math.min(w.x1 + 8, cam.x + U.W);
      if (xb > xa) for (let y = Math.floor(ya / step) * step; y < yb; y += step) {
        const dx = (Math.sin(t * w.speed + y * 0.045) + 0.6 * Math.sin(t * w.speed * 1.9 - y * 0.09 + 1.3)) * w.amp * 0.62;
        G.drawImage(bg, (xa - dx) * kx, y * ky, (xb - xa) * kx, step * ky, xa, y, xb - xa, step);
      }
      // 2) riflessi: velo di luce che pulsa piano + anelli di luce che scorrono lungo il fiume
      G.globalCompositeOperation = 'lighter';
      G.globalAlpha = 0.035 + 0.025 * Math.sin(t * 0.9 + w.x0 * 0.01); G.fillStyle = '#6f9be0';
      G.fillRect(xa, ya, xb - xa, yb - ya);
      const H = w.y1 - w.y0;
      G.lineCap = 'round';
      for (const p of w.rip) {
        const u = (((p.ph + t * p.sp) % 1) + 1) % 1, y = w.y0 + u * H, x = p.x + Math.sin(t * 0.55 + p.ph * 9) * 7;
        if (x < cam.x - 40 || x > cam.x + U.W + 40 || y < cam.y - 10 || y > cam.y + U.H + 10) continue;
        const a = Math.sin(Math.PI * u) * p.a;
        G.globalAlpha = a * (p.big ? 0.30 : 0.42); G.strokeStyle = p.big ? '#9fbff2' : '#b9d4ff'; G.lineWidth = p.big ? 1.6 : 1.1;
        const l = p.len * (0.7 + 0.5 * u);
        G.beginPath(); G.ellipse(x, y, l, l * 0.13, 0, 0, 6.2832); G.stroke();
        if (p.big) { G.globalAlpha *= 0.55; G.beginPath(); G.ellipse(x, y, l * 0.55, l * 0.07, 0, 0, 6.2832); G.stroke(); }
      }
      G.restore();
    }
  },

  // ---------------------------------------------------------------- NEBBIA
  fogSprite(rgb) {
    EnvFX._fs = EnvFX._fs || {}; const key = rgb.join(','); if (EnvFX._fs[key]) return EnvFX._fs[key];
    const W = 256, H = 112, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = EnvFX._seed(77);
    // più "sbuffi" sovrapposti: bordo sempre sfumato fino a zero, forma irregolare
    for (let i = 0; i < 9; i++) {
      const x = W * (0.16 + R() * 0.68), y = H * (0.3 + R() * 0.4), rx = W * (0.16 + R() * 0.16), ry = H * (0.26 + R() * 0.2);
      g.save(); g.translate(x, y); g.scale(1, ry / rx);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.55)`); gr.addColorStop(0.55, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.22)`); gr.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 6.2832); g.fill(); g.restore();
    }
    return (EnvFX._fs[key] = c);
  },
  makeFog(scene, cfg) {
    const Z = scene.Z, R = EnvFX._seed(4242 + Z.w + (Z.id || '').length * 17), box = cfg.box || [0, 0.3, 1, 1], blobs = [];
    for (let i = 0; i < (cfg.count || 14); i++) {
      const w = cfg.size[0] + R() * (cfg.size[1] - cfg.size[0]);
      blobs.push({ w, h: w * (0.34 + R() * 0.12), x: R() * (Z.w + w * 1.5), y: (box[1] + R() * (box[3] - box[1])) * Z.h, sp: cfg.speed * (0.5 + R()), ph: R() * 6.2832, bob: 6 + R() * 12, a: 0.6 + R() * 0.4 });
    }
    return Object.assign({}, cfg, { blobs, spr: EnvFX.fogSprite(cfg.rgb) });
  },
  drawFog(scene, r, t) {
    const f = scene.fogFx; if (!f || (f.awakeOnly && !scene.particlesOn())) return;
    const fa = scene.ambientFogAlpha == null ? 1 : scene.ambientFogAlpha;
    if (fa <= 0.005) return;
    const G = r.g, cam = scene.cam, Z = scene.Z; G.save();
    for (const b of f.blobs) {
      const P = Z.w + b.w * 1.5, x = ((b.x + t * b.sp) % P) - b.w * 0.75, y = b.y + Math.sin(t * 0.17 + b.ph) * b.bob;
      if (x + b.w * 0.5 < cam.x || x - b.w * 0.5 > cam.x + U.W || y + b.h * 0.5 < cam.y || y - b.h * 0.5 > cam.y + U.H) continue;
      G.globalAlpha = f.alpha * b.a * fa * (0.6 + 0.4 * Math.sin(t * 0.11 + b.ph));
      G.drawImage(f.spr, x - b.w / 2, y - b.h / 2, b.w, b.h);
    }
    G.restore();
  },

  // ---------------------------------------------------------------- PRATO (filetti d'erba e fiorellini a Cristallo acceso)
  GRASS_COLS: ['#1f5129', '#2c6d33', '#3d8b3e', '#58ad4b', '#3f9172'],
  SANCTUARY_GRASS_COLS: ['#1c5228', '#2a6f35', '#3e9240', '#5eb84c', '#82cb5e', '#469c6d'],
  SANCTUARY_FLOWER_PALS: [
    ['#fff8e6', '#d8cba6', '#ffd66b'], // margherite d'oro caldo
    ['#f5f7ff', '#c2cfe3', '#ffe59c'], // stelle d'argento
    ['#ffdf8a', '#cfa03c', '#fff7d6'], // fiori solari del Vincolo
    ['#dff5e2', '#82bd8f', '#ffffff'], // boccioli di giada chiara
    ['#f0f2e6', '#b8c4a0', '#ffca52'], // trifoglio dorato
    ['#ffecc2', '#cfa76a', '#fffaf0']  // corolle champagne
  ],
  FLOWER_PALS: [
    ['#f5f2e8', '#cfc8b2', '#ffd54f'], // margheritine avorio
    ['#9bc9ff', '#5d8ec7', '#fff2a6'], // nontiscordardimé azzurri
    ['#cfb2ff', '#8f6bc7', '#ffffff'], // fiori lilla dell'anima
    ['#f7d354', '#c9931c', '#9c520a'], // ranuncoli dorati
    ['#f2b2cc', '#b8688a', '#fff0a8'], // roselline selvatiche
    ['#b8f0cf', '#64ad84', '#ffffff']  // stellette verde-acqua
  ],
  flowerSprites(santuario = false) {
    const key = santuario ? '_flSanc' : '_fl';
    if (EnvFX[key]) return EnvFX[key];
    const pals = santuario ? EnvFX.SANCTUARY_FLOWER_PALS : EnvFX.FLOWER_PALS;
    const out = [];
    for (const [pet, shd, ctr] of pals) {
      for (let v = 0; v < 2; v++) {
        const S = 18, c = document.createElement('canvas'); c.width = c.height = S;
        const g = c.getContext('2d'), cx = S / 2, cy = S / 2, n = v ? 4 : 5;
        // alone scuro leggero per staccare dal fondo
        g.fillStyle = 'rgba(6,16,10,0.45)';
        for (let k = 0; k < n; k++) {
          const a = k * 6.2832 / n + (v ? 0.4 : -0.3);
          g.beginPath(); g.arc(cx + Math.cos(a) * 3.8, cy + Math.sin(a) * 3.8, v ? 3.1 : 2.9, 0, 6.2832); g.fill();
        }
        // petali con leggera sfumatura
        for (let k = 0; k < n; k++) {
          const a = k * 6.2832 / n + (v ? 0.4 : -0.3);
          const px = cx + Math.cos(a) * 3.7, py = cy + Math.sin(a) * 3.7, pr = v ? 2.6 : 2.4;
          const gr = g.createRadialGradient(px - 0.5, py - 0.5, 0.3, px, py, pr);
          gr.addColorStop(0, pet); gr.addColorStop(1, shd);
          g.fillStyle = gr; g.beginPath(); g.arc(px, py, pr, 0, 6.2832); g.fill();
        }
        // centro del fiore
        g.fillStyle = ctr; g.beginPath(); g.arc(cx, cy, 1.9, 0, 6.2832); g.fill();
        out.push(c);
      }
    }
    return (EnvFX[key] = out);
  },
  makeMeadow(scene, list) {
    if (!list || !list.length) return null;
    const Z = scene.Z, R = EnvFX._seed(7331 + Z.w + (Z.id || '').length * 97);
    const isSantuario = scene.zoneId === 'santuario';
    const sh = scene.shrine, maxD = sh ? Math.hypot(Z.w, Z.h) * 0.55 : 1;
    const waters = scene.waterFx || [], col = Z.col;
    const blocked = (x, y) => {
      for (const w of waters) if (EnvFX._pip(x, y, w.poly) || EnvFX._nearPoly(x, y, w.poly, 8)) return true;
      if (col) {
        for (const p of (col.ell || [])) if (EnvFX._pip(x, y, p) || EnvFX._nearPoly(x, y, p, 4)) return true;
        for (const p of (col.polys || [])) if (EnvFX._pip(x, y, p) || EnvFX._nearPoly(x, y, p, 4)) return true;
        for (const s of (col.caps || [])) if (EnvFX._distSeg2(x, y, s[0], s[1], s[2], s[3]) <= (s[4] + 5) * (s[4] + 5)) return true;
        for (const o of (col.occ || [])) {
          // Esclude le sagome opache degli oggetti verticali (colonne, statue, torce, edicola, massi, tronchi), lasciando libere le chiome (0.5) e i bordi sfumati (0.4).
          if (o.a === 0.5 || o.a === 0.4) continue;
          if (y <= o.b + 4 && (EnvFX._pip(x, y, o.poly) || EnvFX._pip(x, y - 12, o.poly) || EnvFX._nearPoly(x, y, o.poly, 4))) return true;
        }
      }
      if (sh && Math.hypot(x - sh.x, y - sh.y) < 76) return true;
      for (const ch of (Z.chests || [])) if (Math.hypot(x - ch.x, y - ch.y) < 28) return true;
      for (const L of (Z.lights || [])) if (Math.hypot(x - L.x, y - (L.y + 18)) < 18) return true;
      return false;
    };
    const delayAt = (x, y) => sh ? Math.min(0.68, Math.hypot(x - sh.x, y - sh.y) / maxD * 0.62) + R() * 0.12 : R() * 0.45;
    const tufts = [], flowers = [];
    for (const g of list) {
      const dens = g.density == null ? 1 : g.density, flDens = g.flowers == null ? 1 : g.flowers, hs = g.h == null ? 1 : g.h;
      if (dens > 0) {
        const step = Math.sqrt(1 / (0.00165 * dens));
        for (let gy = g.y0 + step * 0.3; gy < g.y1; gy += step * 0.92) {
          for (let gx = g.x0 + step * 0.3; gx < g.x1; gx += step) {
            const x = gx + (R() - 0.5) * step * 0.88, y = gy + (R() - 0.5) * step * 0.85;
            if (!EnvFX._pip(x, y, g.poly) || blocked(x, y)) continue;
            const n = (isSantuario ? 4 : 3) + Math.floor(R() * 2), blades = [];
            for (let k = 0; k < n; k++) {
              blades.push({
                dx: (R() - 0.5) * (isSantuario ? 9.0 : 7.5), h: (8 + R() * (isSantuario ? 10 : 8)) * hs, lean: (R() - 0.5) * 6.5,
                ci: Math.floor(R() * (isSantuario ? 6 : 5)), ph: R() * 6.2832, fq: 1.5 + R() * 1.4,
                dew: isSantuario && k === 0 && R() < 0.14
              });
            }
            tufts.push({ x, y, blades, delay: delayAt(x, y) });
          }
        }
      }
      if (flDens > 0) {
        const fStep = Math.sqrt(1 / (0.00038 * flDens));
        for (let fy = g.y0 + fStep * 0.35; fy < g.y1; fy += fStep * 0.95) {
          for (let fx = g.x0 + fStep * 0.35; fx < g.x1; fx += fStep) {
            const x = fx + (R() - 0.5) * fStep * 0.85, y = fy + (R() - 0.5) * fStep * 0.85;
            if (!EnvFX._pip(x, y, g.poly) || blocked(x, y)) continue;
            const v = Math.floor(R() * 12), d0 = delayAt(x, y);
            const cnt = R() < 0.25 ? 2 : 1;
            for (let m = 0; m < cnt; m++) {
              const ox = m ? (R() - 0.5) * 11 : 0, oy = m ? (R() - 0.5) * 6 : 0;
              if (m && (!EnvFX._pip(x + ox, y + oy, g.poly) || blocked(x + ox, y + oy))) continue;
              flowers.push({
                x: x + ox, y: y + oy, v: m && R() < 0.3 ? (v ^ 1) : v,
                sz: 0.72 + R() * 0.4, stemH: (6 + R() * 6) * hs, lean: (R() - 0.5) * 3.5,
                ph: R() * 6.2832, fq: 1.3 + R() * 1.2, delay: Math.min(0.82, d0 + 0.14 + R() * 0.1)
              });
            }
          }
        }
      }
    }
    flowers.sort((a, b) => a.y - b.y);
    return {
      s: scene, tufts, flowers, t0: null, grow: 0, isSantuario,
      awake() { const s = this.s; return !!(s.game.crystalAwake || (s.awaken && s.awaken.ign)); },
      update(dt) {
        if (!this.awake()) { this.grow = 0; this.t0 = null; return; }
        this.t0 = (this.t0 == null ? 0 : this.t0) + dt;
        const dur = this.isSantuario ? 4.0 : 3.2;
        const delay = this.isSantuario ? 0.15 : 0.35;
        this.grow = Math.min(1, Math.max(0, (this.t0 - delay) / dur));
      },
      draw(r, t) {
        if (this.grow <= 0.01) return;
        const G = r.g, cam = this.s.cam, p = this.s.player;
        const vx0 = cam.x - 24, vx1 = cam.x + U.W + 24, vy0 = cam.y - 24, vy1 = cam.y + U.H + 24;
        const cols = this.isSantuario ? EnvFX.SANCTUARY_GRASS_COLS : EnvFX.GRASS_COLS;
        const paths = cols.map(() => new Path2D());
        const dews = this.isSantuario ? [] : null;
        const px = p ? p.x : -1e5, py = p ? p.y : -1e5;
        for (const tf of this.tufts) {
          if (tf.x < vx0 || tf.x > vx1 || tf.y < vy0 || tf.y > vy1) continue;
          const u = Math.max(0, Math.min(1, (this.grow - tf.delay) / 0.32)); if (u <= 0) continue;
          const e = u * (2 - u), gs = 0.5 + 0.5 * Math.sin(t * 0.85 + tf.x * 0.006 + tf.y * 0.002);
          let push = 0;
          const dpx = tf.x - px, dpy = tf.y - py, dp2 = dpx * dpx + dpy * dpy;
          if (dp2 < 784) push = (dpx >= 0 ? 1 : -1) * (1 - Math.sqrt(dp2) / 28) * 7;
          for (const b of tf.blades) {
            const rx = tf.x + b.dx, ry = tf.y, bh = b.h * e;
            const sw = Math.sin(t * b.fq + b.ph) * (1.2 + gs * 2.8) + gs * 2.4;
            const tx = rx + (b.lean + sw + push) * e, ty = ry - bh;
            const p2d = paths[b.ci];
            p2d.moveTo(rx, ry);
            p2d.quadraticCurveTo(rx + (tx - rx) * 0.35, ry - bh * 0.55, tx, ty);
            if (dews && b.dew && u > 0.72) {
              const tw = Math.sin(t * 2.1 + b.ph);
              if (tw > 0.35) dews.push([tx, ty, (tw - 0.35) / 0.65]);
            }
          }
        }
        G.save();
        G.lineCap = 'round';
        for (let i = 0; i < paths.length; i++) {
          G.strokeStyle = cols[i];
          G.lineWidth = i < 2 ? 1.7 : (this.isSantuario && i === 4 ? 1.2 : 1.3);
          G.stroke(paths[i]);
        }
        // steli e fiorellini
        const S = EnvFX.flowerSprites(this.isSantuario), stemPath = new Path2D(), visFl = [];
        for (const f of this.flowers) {
          if (f.x < vx0 || f.x > vx1 || f.y < vy0 || f.y > vy1) continue;
          const u = Math.max(0, Math.min(1, (this.grow - f.delay) / 0.3)); if (u <= 0) continue;
          const eStem = Math.min(1, u * 1.4);
          const es = eStem * (2 - eStem), gs = 0.5 + 0.5 * Math.sin(t * 0.85 + f.x * 0.006 + f.y * 0.002);
          let push = 0;
          const dpx = f.x - px, dpy = f.y - py, dp2 = dpx * dpx + dpy * dpy;
          if (dp2 < 784) push = (dpx >= 0 ? 1 : -1) * (1 - Math.sqrt(dp2) / 28) * 6;
          const sw = Math.sin(t * f.fq + f.ph) * (1.1 + gs * 2.4) + gs * 2.0;
          const tx = f.x + (f.lean + sw + push) * es, ty = f.y - f.stemH * es;
          stemPath.moveTo(f.x, f.y);
          stemPath.quadraticCurveTo(f.x + (tx - f.x) * 0.35, f.y - f.stemH * es * 0.55, tx, ty);
          const pop = 1 + 2.1 * Math.pow(u - 1, 3) + 1.1 * Math.pow(u - 1, 2);
          visFl.push({ f, tx, ty, pop, sw, u });
        }
        G.strokeStyle = '#2d7435'; G.lineWidth = 1.15; G.stroke(stemPath);
        for (const it of visFl) {
          const sz = 9 * it.f.sz * Math.max(0, it.pop);
          G.save();
          G.globalAlpha = Math.min(1, it.u * 2.2);
          G.translate(it.tx, it.ty);
          G.rotate(it.sw * 0.055);
          G.drawImage(S[it.f.v], -sz * 0.5, -sz * 0.5, sz, sz);
          G.restore();
        }
        if (dews && dews.length) {
          G.fillStyle = '#fff5cf';
          for (const [dx, dy, da] of dews) {
            G.globalAlpha = da * 0.72;
            G.fillRect(dx - 0.9, dy - 0.9, 1.8, 1.8);
          }
        }
        G.restore();
      }
    };
  }
};
window.EnvFX = EnvFX;
