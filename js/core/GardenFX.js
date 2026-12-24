// Atmosfera viva dei Giardini di Vetro: acqua che riflette, pulviscolo nei fasci di luce, scintillio dei cristalli, vuoto galattico del Reame
// e portali attivi. Solo visivo (nessuna hitbox, nessuna collisione), pool preallocati: nessun oggetto nuovo per frame.
// Le zone d'azione sono polilinee in coordinate dell'anteprima 1280x720 (x1.5 = mondo); i punti dei cristalli vengono dai fondali (tools/scintille.py).
const GardenFX = (() => {
  const E = (x, y, rx, ry, n = 14) => { const p = []; for (let i = 0; i < n; i++) p.push([x + rx * Math.cos(i * 6.2832 / n), y + ry * Math.sin(i * 6.2832 / n)]); return p; };
  const CFG = {
    ingresso_giardino: { water: [[[366, 552], [562, 552], [562, 650], [366, 650]], [[715, 552], [912, 552], [912, 650], [715, 650]]], shafts: [[[0, 0], [260, 0], [420, 260], [80, 330]]] },
    via_reale: { water: [[[48, 338], [163, 338], [163, 428], [48, 428]], [[952, 338], [1062, 338], [1062, 428], [952, 428]], [[1126, 338], [1244, 338], [1244, 428], [1126, 428]]], fountains: [[105, 372], [1007, 372], [1185, 372]], shafts: [[[830, 0], [1280, 0], [1230, 230], [880, 190]]] },
    giardini_centro: { water: [E(450, 302, 42, 26), E(826, 302, 42, 26), [[310, 198], [560, 198], [560, 228], [310, 228]], [[722, 200], [1000, 200], [1000, 232], [722, 232]]], fountains: [[450, 268], [826, 268]], shafts: [[[0, 0], [470, 0], [430, 190], [0, 230]]] },
    labirinto: { water: [E(1062, 616, 30, 19)], fountains: [[1062, 600]], shafts: [[[900, 0], [1280, 0], [1150, 250], [840, 170]]] },
    foresta_pt1: { shafts: [[[100, 0], [340, 0], [470, 300], [250, 250]]] },
    foresta_pt2: { water: [E(695, 516, 42, 28)], shafts: [[[30, 0], [300, 0], [260, 330], [40, 300]]] },
    cupola_di_vetro: { shafts: [[[60, 20], [480, 20], [520, 330], [200, 270]]], crystals: 1 },
    stanza_portale_uno: { portals: [{ x: 647, y: 335, rx: 138, ry: 122, col: [90, 170, 255], col2: [200, 235, 255] }], crystals: 1 },
    reame_di_cristallo: { galaxy: 1, pulse: 1, fragments: 18, crystals: 1, shafts: [[[400, 0], [560, 0], [640, 170], [480, 170]], [[880, 0], [1100, 0], [1000, 200], [900, 150]]],
      extra: [[330, 330], [220, 410], [1050, 400], [1060, 440], [930, 260], [480, 245], [405, 230], [545, 465], [720, 465], [905, 660], [1070, 480], [530, 615], [770, 630], [345, 320], [225, 395]],
      portals: [{ x: 640, y: 128, rx: 46, ry: 46, col: [150, 200, 255], col2: [235, 245, 255] }] },
    via_del_cristallo: { fragments: 10, pulse: 1, crystals: 1, shafts: [[[180, 0], [520, 0], [560, 240], [300, 300]]],
      water: [[[470, 190], [690, 190], [690, 245], [600, 320], [470, 290]], [[780, 270], [960, 270], [1040, 330], [960, 380], [830, 345]], [[540, 430], [690, 430], [770, 480], [740, 550], [580, 535]], [[350, 360], [420, 365], [430, 470], [370, 540], [320, 480]]] },
    ultimo_portale: { fragments: 12, pulse: 1, crystals: 1, shafts: [[[130, 0], [430, 0], [480, 330], [250, 250]]], portals: [{ x: 640, y: 298, rx: 98, ry: 112, col: [160, 130, 255], col2: [225, 210, 255] }] },
    stanza_pre_regina_rose: {
      hearth: {
        bonfire: { x: 960, y: 510, baseY: 552, r: 440, floorRx: 370, floorRy: 255, heat: { x: 960, y: 446, rx: 74, ry: 86 } },
        torches: [
          { x: 749, y: 133, scale: 0.85, ph: 0.4 },
          { x: 1160, y: 132, scale: 0.85, ph: 1.7 },
          { x: 340, y: 262, scale: 0.72, ph: 2.9 },
          { x: 1568, y: 260, scale: 0.72, ph: 4.1 },
          { x: 322, y: 471, scale: 0.72, ph: 5.2 },
          { x: 812, y: 1000, scale: 0.85, ph: 1.1 },
          { x: 1112, y: 1002, scale: 0.85, ph: 3.6 }
        ],
        shadowAlpha: 0.48
      }
    },
    arena_boss_regina_rose: { shafts: [[[0, 0], [420, 0], [480, 170], [210, 250]]], crystals: 1 }
  };
  const sprite = (r, g, b) => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24); gr.addColorStop(0, `rgba(${r},${g},${b},.95)`); gr.addColorStop(0.3, `rgba(${r},${g},${b},.4)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = gr; x.fillRect(0, 0, 48, 48); return c; };
  const WARM = sprite(255, 236, 190), COLD = sprite(205, 228, 255), VIOL = sprite(205, 185, 255);
  const EMBER = sprite(255, 132, 42), HOT = sprite(255, 224, 138), CRIMSON = sprite(210, 48, 24);
  const fireFlicker = (t, ph) => 0.90 + 0.065 * Math.sin(t * 7.1 + ph) + 0.04 * Math.sin(t * 13.7 + ph * 1.9) + 0.022 * Math.sin(t * 22.3 + ph * 0.7);
  const K = 1.5, rnd = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) | 0; return (s >>> 0) / 4294967296; }; })();
  const pip = (x, y, P) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (((P[i][1] > y) !== (P[j][1] > y)) && (x < (P[j][0] - P[i][0]) * (y - P[i][1]) / ((P[j][1] - P[i][1]) || 1e-9) + P[i][0])) o = !o; return o; };
  const world = P => P.map(q => [q[0] * K, q[1] * K]);
  const box = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of P) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
  const inside = (P, bb) => { for (let i = 0; i < 40; i++) { const x = bb[0] + rnd() * (bb[2] - bb[0]), y = bb[1] + rnd() * (bb[3] - bb[1]); if (pip(x, y, P)) return [x, y]; } return [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2]; };
  return {
    active(scene) { return typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(scene.zoneId) >= 0 && !!CFG[scene.zoneId]; },
    make(scene) {   // costruisce una volta sola, all'ingresso nella zona; tutto il resto è riuso
      scene.gfx = null; if (!this.active(scene)) return;
      const c = CFG[scene.zoneId], W = scene.Z.w, H = scene.Z.h, g = { t: 0, water: [], shafts: [], spots: [], portals: [], fl: [], gal: [], drop: [], ring: [], shed: [], pulse: !!c.pulse, fountains: (c.fountains || []).map(f => [f[0] * K, f[1] * K]), fa: 0 };
      for (const p of c.water || []) { const P = world(p), bb = box(P), n = Math.min(22, Math.max(5, Math.round((bb[2] - bb[0]) * (bb[3] - bb[1]) / 3500)));
        const w = { P, bb, sp: [] }; for (let i = 0; i < n; i++) { const q = inside(P, bb); w.sp.push({ x: q[0], y: q[1], ph: rnd() * 9, per: 1.6 + rnd() * 3, s: 4 + rnd() * 5, star: rnd() < 0.3 }); } g.water.push(w); }
      for (const p of c.shafts || []) { const P = world(p), bb = box(P), n = Math.min(48, Math.round((bb[2] - bb[0]) * (bb[3] - bb[1]) / 5200)); const s = { P, bb, m: [] };
        for (let i = 0; i < n; i++) { const q = inside(P, bb); s.m.push({ x: q[0], y: q[1], vx: (rnd() - 0.5) * 9, vy: (rnd() - 0.4) * 6, ph: rnd() * 9, s: 0.9 + rnd() * 1.6, a: 0.25 + rnd() * 0.4, c: rnd() < 0.5 ? 0 : rnd() < 0.5 ? 1 : 2 }); } g.shafts.push(s); }
      const lm = window.LIGHT_MAPS && LIGHT_MAPS[scene.zoneId];
      if (lm && c.shafts) {   // pulviscolo distribuito su tutta l'area illuminata (dall'alto fino a terra), pesato dall'intensità della luce
        const cw = W / lm.w, ch = H / lm.h, cells = []; let tot = 0;
        for (let i = 0; i < lm.d.length; i++) { const v = +lm.d[i]; if (v >= 2) { const w = Math.pow(v, 1.5); tot += w; cells.push({ x: (i % lm.w) * cw, y: Math.floor(i / lm.w) * ch, w, tot }); } }
        const D = { lm, cw, ch, cells, tot, m: [] }, n = Math.min(190, Math.max(60, Math.round(cells.length * 0.4)));
        for (let i = 0; i < n; i++) { const m = { x: 0, y: 0, vx: (rnd() - 0.5) * 9, vy: (rnd() - 0.45) * 6, ph: rnd() * 9, s: 0.9 + rnd() * 1.6, a: 0.3 + rnd() * 0.45, c: (rnd() * 3) | 0, k: 1 }; this._place(D, m); D.m.push(m); }
        g.dust = D; g.shafts = [];
      }
      if (c.crystals && window.CRYSTAL_SPOTS) { for (const q of CRYSTAL_SPOTS[scene.zoneId] || []) g.spots.push({ x: q[0], y: q[1], str: q[2], next: rnd() * 8, u: 9, life: 0.5 + rnd() * 0.9, big: q[2] > 0.3, ph: rnd() * 9 });
        for (const q of c.extra || []) g.spots.push({ x: q[0] * K, y: q[1] * K, str: 0.5, next: rnd() * 6, u: 9, life: 0.8 + rnd() * 1.0, big: true, ph: rnd() * 9 }); }
      for (const p of c.portals || []) { const o = { x: p.x * K, y: p.y * K, rx: p.rx * K, ry: p.ry * K, col: p.col, col2: p.col2, sp: sprite(p.col2[0], p.col2[1], p.col2[2]), sp1: sprite(p.col[0], p.col[1], p.col[2]), pt: [], rg: [0, 0.6, 1.2], ph: rnd() * 9 }; for (let i = 0; i < 46; i++) o.pt.push({ on: false, a: 0, d: 0, sp: 0, life: 0, max: 1, dir: 1, s: 1 }); g.portals.push(o); }
      for (let i = 0; i < (c.fragments || 0) * 2; i++) g.fl.push({ x: rnd() * W, y: rnd() * H, vx: (rnd() - 0.5) * 7, vy: (rnd() - 0.5) * 5, rot: rnd() * 6, sp: (rnd() - 0.5) * 0.5, s: 2.5 + rnd() * 3.5, f: 0.9 + rnd() * 0.3, ph: rnd() * 9 });
      if (c.galaxy) for (let i = 0; i < 260; i++) { const l = i < 120 ? 0 : i < 200 ? 1 : 2; g.gal.push({ x: rnd() * W, y: rnd() * H, vx: (rnd() - 0.5) * 4 * (l + 1), vy: (rnd() - 0.5) * 3 * (l + 1), l, s: [1.1, 1.7, 2.6][l] * (0.7 + rnd() * 0.8), a: [0.45, 0.6, 0.75][l] * (0.7 + rnd() * 0.5), ph: rnd() * 9, sp: 0.5 + rnd() * 1.4, c: rnd() < 0.62 ? 0 : rnd() < 0.5 ? 1 : 2 }); }   // posizioni nel MONDO: restano ferme rispetto allo scenario
      for (let i = 0; i < 40; i++) g.drop.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, g0: 0 });
      for (let i = 0; i < 24; i++) g.ring.push({ on: false, x: 0, y: 0, life: 0 });
      for (let i = 0; i < 40; i++) g.shed.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, s: 1 });
      if (c.hearth) g.hearth = this._makeHearth(c.hearth, W, H);
      scene.gfx = g;
      if (g.water.length && window.EnvFX && !scene.waterFx.length) scene.waterFx = EnvFX.makeWater(g.water.map(w => ({ poly: w.P, x0: w.bb[0], y0: w.bb[1], x1: w.bb[2], y1: w.bb[3], speed: 1.1, amp: 1.1, flow: 5 })));   // riuso dell'acqua animata esistente
    },
    _resetEmber(e, bf, seedFrac) {
      const a = Math.random() * 6.2832, rad = Math.random() * 34;
      e.max = 1.9 + Math.random() * 2.2;
      e.age = seedFrac != null ? seedFrac * e.max : 0;
      e.x0 = bf.x + Math.cos(a) * rad * 1.15;
      e.y0 = bf.y + 18 + Math.sin(a) * rad * 0.55;
      e.vx = (Math.random() - 0.5) * 30;
      e.vy = -(48 + Math.random() * 52);
      e.sway = 14 + Math.random() * 22;
      e.fq = 1.6 + Math.random() * 2.2;
      e.ph = Math.random() * 6.2832;
      e.s = 1.6 + Math.random() * 2.2;
      e.x = e.x0 + e.vx * e.age;
      e.y = e.y0 + e.vy * e.age;
    },
    _resetSpark(s, bf, seedFrac) {
      const a = Math.random() * 6.2832, rad = Math.random() * 22;
      s.max = 0.65 + Math.random() * 0.75;
      s.age = seedFrac != null ? seedFrac * s.max : 0;
      s.x = bf.x + Math.cos(a) * rad;
      s.y = bf.y + 10 + Math.sin(a) * rad * 0.45;
      s.vx = (Math.random() - 0.5) * 62;
      s.vy = -(95 + Math.random() * 88);
      s.ph = Math.random() * 6.2832;
      s.s = 1.1 + Math.random() * 1.3;
    },
    _resetTorchSpark(s, tc, ti, seedFrac) {
      const sc = tc.scale || 0.8;
      s.ti = ti;
      s.max = 0.85 + Math.random() * 0.95;
      s.age = seedFrac != null ? seedFrac * s.max : 0;
      s.x = tc.x + (Math.random() - 0.5) * 14 * sc;
      s.y = tc.y + (Math.random() - 0.5) * 10 * sc;
      s.vx = (Math.random() - 0.5) * 20 * sc;
      s.vy = -(34 + Math.random() * 38) * sc;
      s.sway = (5 + Math.random() * 8) * sc;
      s.ph = Math.random() * 6.2832;
      s.s = (1.0 + Math.random() * 1.2) * sc;
    },
    _makeHearth(cfg, W, H) {
      const bf = cfg.bonfire, torches = cfg.torches || [];
      const embers = [], sparks = [], torchSparks = [], motes = [];
      for (let i = 0; i < 44; i++) { const e = {}; this._resetEmber(e, bf, Math.random()); embers.push(e); }
      for (let i = 0; i < 18; i++) { const s = {}; this._resetSpark(s, bf, Math.random()); sparks.push(s); }
      for (let ti = 0; ti < torches.length; ti++) {
        for (let k = 0; k < 5; k++) { const s = {}; this._resetTorchSpark(s, torches[ti], ti, Math.random()); torchSparks.push(s); }
      }
      for (let i = 0; i < 36; i++) {
        motes.push({
          x: 240 + rnd() * (W - 480),
          y: 60 + rnd() * (H - 120),
          vx: (rnd() - 0.5) * 10,
          vy: -(3 + rnd() * 7),
          s: 1.0 + rnd() * 1.7,
          ph: rnd() * 6.2832,
          a: 0.45 + rnd() * 0.45
        });
      }
      let shadowC = null, shadowG = null;
      if (typeof document !== 'undefined' && document.createElement) {
        const sc = document.createElement('canvas'); sc.width = 320; sc.height = 180;
        const sg = sc.getContext && sc.getContext('2d');
        if (sg && sg.createRadialGradient) { shadowC = sc; shadowG = sg; }
      }
      return { bonfire: bf, torches, shadowAlpha: cfg.shadowAlpha != null ? cfg.shadowAlpha : 0.48, embers, sparks, torchSparks, motes, shadowC, shadowG, W, H };
    },
    _lm(D, x, y) { const cx = Math.floor(x / D.cw), cy = Math.floor(y / D.ch); return (cx < 0 || cy < 0 || cx >= D.lm.w || cy >= D.lm.h) ? 0 : +D.lm.d[cy * D.lm.w + cx]; },
    _place(D, m) { let r = Math.random() * D.tot, lo = 0, hi = D.cells.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (D.cells[mid].tot < r) lo = mid + 1; else hi = mid; } const c = D.cells[lo]; m.x = c.x + Math.random() * D.cw; m.y = c.y + Math.random() * D.ch; m.k = this._lm(D, m.x, m.y) / 9; },
    update(scene, dt) {
      const g = scene.gfx; if (!g) return; dt = Math.min(dt, 0.05); g.t += dt; const t = g.t, cam = scene.cam;
      for (const s of g.shafts) for (const m of s.m) { m.x += (m.vx + Math.sin(t * 0.7 + m.ph) * 4) * dt; m.y += (m.vy + Math.cos(t * 0.5 + m.ph) * 3) * dt; if (!pip(m.x, m.y, s.P)) { const q = inside(s.P, s.bb); m.x = q[0]; m.y = q[1]; } }
      if (g.dust) for (const m of g.dust.m) { m.x += (m.vx + Math.sin(g.t * 0.7 + m.ph) * 4) * dt; m.y += (m.vy + Math.cos(g.t * 0.5 + m.ph) * 3) * dt; m.k = this._lm(g.dust, m.x, m.y) / 9; if (m.k < 0.2) this._place(g.dust, m); }
      for (const p of g.spots) { p.u += dt; if (p.u > p.life && t > p.next) { if (Math.random() < 0.16) { p.u = 0; p.next = t + 3 + Math.random() * 9; if (Math.random() < 0.3) this._shed(g, p.x, p.y); } else p.next = t + 0.4 + Math.random() * 2; } }
      for (const q of g.shed) if (q.on) { q.life -= dt; if (q.life <= 0) q.on = false; else { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 6 * dt; } }
      const WW = scene.Z.w, HH = scene.Z.h;
      for (const f of g.fl) { f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.sp * dt; if (f.x < -30) f.x += WW + 60; else if (f.x > WW + 30) f.x -= WW + 60; if (f.y < -30) f.y += HH + 60; else if (f.y > HH + 30) f.y -= HH + 60; }
      for (const m of g.gal) { m.x += m.vx * dt; m.y += m.vy * dt; if (m.x < -30) m.x += WW + 60; else if (m.x > WW + 30) m.x -= WW + 60; if (m.y < -30) m.y += HH + 60; else if (m.y > HH + 30) m.y -= HH + 60; }
      if (g.fountains.length) { g.fa += dt; while (g.fa > 0.07) { g.fa -= 0.07; const f = g.fountains[(Math.random() * g.fountains.length) | 0]; for (const d of g.drop) if (!d.on) { d.on = true; d.x = f[0] + (Math.random() - 0.5) * 6; d.y = f[1]; d.vx = (Math.random() - 0.5) * 34; d.vy = -(70 + Math.random() * 60); d.life = 1.2; d.g0 = f[1] + 14 + Math.random() * 10; break; } } }
      for (const d of g.drop) if (d.on) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 230 * dt; if (d.y >= d.g0 && d.vy > 0) { d.on = false; for (const r of g.ring) if (!r.on) { r.on = true; r.x = d.x; r.y = d.y; r.life = 0.9; break; } } }
      for (const r of g.ring) if (r.on) { r.life -= dt; if (r.life <= 0) r.on = false; }
      for (const o of g.portals) {
        for (const q of o.pt) if (q.on) { q.life -= dt; if (q.life <= 0) q.on = false; else { const u = 1 - q.life / q.max; q.d = q.dir > 0 ? q.d0 * (1 - u * u) : q.d0 * (0.15 + u * 0.95); q.a += q.dir * 0.9 * dt; } }
        o.acc = (o.acc || 0) + dt * 22; while (o.acc >= 1) { o.acc -= 1; for (const q of o.pt) if (!q.on) { q.on = true; q.dir = Math.random() < 0.55 ? 1 : -1; q.a = Math.random() * 6.283; q.d0 = q.dir > 0 ? 1.0 + Math.random() * 0.7 : 1; q.d = q.d0; q.max = q.life = 1.1 + Math.random() * 0.9; q.s = 1 + Math.random() * 1.6; break; } }
        for (let i = 0; i < 3; i++) { o.rg[i] += dt * 0.28; if (o.rg[i] > 1) o.rg[i] -= 1; }
      }
      if (g.hearth) this._updateHearth(g.hearth, dt, t);
    },
    _updateHearth(h, dt, t) {
      const bf = h.bonfire;
      for (const e of h.embers) {
        e.age += dt;
        if (e.age >= e.max) { this._resetEmber(e, bf); continue; }
        e.x += (e.vx + Math.sin(t * e.fq + e.ph) * e.sway + Math.cos(t * 0.9 + e.ph * 1.4) * 8) * dt;
        e.y += e.vy * dt;
        e.vx *= Math.max(0, 1 - dt * 0.45);
      }
      for (const s of h.sparks) {
        s.age += dt;
        if (s.age >= s.max) { this._resetSpark(s, bf); continue; }
        s.x += (s.vx + Math.sin(t * 9.2 + s.ph) * 28) * dt;
        s.y += s.vy * dt;
        s.vx *= Math.max(0, 1 - dt * 0.8);
      }
      for (const s of h.torchSparks) {
        s.age += dt;
        const tc = h.torches[s.ti];
        if (s.age >= s.max) { this._resetTorchSpark(s, tc, s.ti); continue; }
        s.x += (s.vx + Math.sin(t * 5.4 + s.ph) * s.sway) * dt;
        s.y += s.vy * dt;
      }
      const WW = h.W, HH = h.H;
      for (const m of h.motes) {
        const dx = m.x - bf.x, dy = m.y - bf.y, d = Math.hypot(dx, dy);
        const updraft = d < 320 ? (1 - d / 320) * 14 : 0;
        m.x += (m.vx + Math.sin(t * 0.7 + m.ph) * 6) * dt;
        m.y += (m.vy - updraft + Math.cos(t * 0.55 + m.ph) * 2.5) * dt;
        if (m.x < 180) m.x = WW - 190; else if (m.x > WW - 180) m.x = 190;
        if (m.y < 30) m.y = HH - 40; else if (m.y > HH - 30) m.y = 40;
      }
    },
    _shed(g, x, y) { for (const q of g.shed) if (!q.on) { q.on = true; q.x = x; q.y = y; q.vx = (Math.random() - 0.5) * 8; q.vy = 3 + Math.random() * 7; q.max = q.life = 2 + Math.random() * 1.6; q.s = 1.2 + Math.random(); return; } },
    // sotto personaggi e nemici: acqua, alone e distorsione dei portali
    drawGround(scene, r) {
      const g = scene.gfx; if (!g) return; if (!PetalFX.pool) PetalFX._init();
      const G = r.g, cam = scene.cam, t = g.t, halo = COLD;
      G.save(); G.globalCompositeOperation = 'lighter';
      for (const w of g.water) {
        if (w.bb[2] < cam.x || w.bb[0] > cam.x + U.W || w.bb[3] < cam.y || w.bb[1] > cam.y + U.H) continue;
        for (const s of w.sp) { const u = 0.5 + 0.5 * Math.sin(t * 6.283 / s.per + s.ph), a = Math.pow(u, 5); if (a < 0.05) continue; G.globalAlpha = a * 0.75; G.drawImage(halo, s.x - s.s, s.y - s.s * 0.6, s.s * 2, s.s * 1.2);
          if (s.star && a > 0.5) { G.globalAlpha = a * 0.6; G.fillStyle = '#e6f2ff'; G.fillRect(s.x - s.s * 1.3, s.y - 0.4, s.s * 2.6, 0.8); G.fillRect(s.x - 0.4, s.y - s.s * 0.8, 0.8, s.s * 1.6); } } }
      for (const q of g.ring) if (q.on) { const u = 1 - q.life / 0.9; G.globalAlpha = (1 - u) * 0.5; G.strokeStyle = '#cfe6ff'; G.lineWidth = 1; G.beginPath(); G.ellipse(q.x, q.y, 2 + u * 14, 1 + u * 6, 0, 0, 6.2832); G.stroke(); }
      G.restore();
      for (const o of g.portals) this._portalGround(scene, G, o, t);
      if (g.hearth) this._drawHearthGround(scene, G, g.hearth, t);
    },
    _drawHearthGround(scene, G, h, t) {
      const cam = scene.cam, bf = h.bonfire, ht = bf.heat;
      // 1) Distorsione termica sopra le fiamme del grande falò centrale (stessa tecnica a strisce del portale)
      const bg = window.Awaken ? Awaken.src(scene, Assets.img('bg_' + scene.zoneId)) : Assets.img('bg_' + scene.zoneId);
      if (bg && ht && ht.x + ht.rx > cam.x && ht.x - ht.rx < cam.x + U.W && ht.y + ht.ry > cam.y && ht.y - ht.ry < cam.y + U.H) {
        const kx = bg.width / scene.Z.w, ky = bg.height / scene.Z.h, step = 3;
        const y0 = Math.max(ht.y - ht.ry, cam.y), y1 = Math.min(ht.y + ht.ry, cam.y + U.H);
        const x0 = ht.x - ht.rx - 4, wd = ht.rx * 2 + 8;
        G.save();
        G.beginPath(); G.ellipse(ht.x, ht.y, ht.rx, ht.ry, 0, 0, 6.2832); G.clip();
        for (let y = Math.floor(y0 / step) * step; y < y1; y += step) {
          const vy = Math.max(0, Math.min(1, (y - (ht.y - ht.ry)) / (ht.ry * 2)));
          const env = Math.sin(vy * Math.PI);
          const dx = (Math.sin(t * 5.2 + y * 0.085) + 0.55 * Math.sin(t * 8.7 + y * 0.16)) * 2.0 * env;
          G.drawImage(bg, (x0 - dx) * kx, y * ky, wd * kx, step * ky, x0, y, wd, step);
        }
        G.restore();
      }

      // 2) Maschera di contrasto ombra/luce (offscreen 320x180 riutilizzato: zero allocazioni per frame)
      if (h.shadowC && h.shadowG) {
        const sg = h.shadowG, sw = h.shadowC.width, sh = h.shadowC.height;
        const sx = sw / h.W, sy = sh / h.H;
        const punch = (wx, wy, rad, str = 1) => {
          const px = wx * sx, py = wy * sy, pr = rad * sx;
          const gr = sg.createRadialGradient(px, py, pr * 0.08, px, py, pr);
          gr.addColorStop(0, `rgba(0,0,0,${str})`);
          gr.addColorStop(0.45, `rgba(0,0,0,${str * 0.62})`);
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          sg.fillStyle = gr; sg.beginPath(); sg.arc(px, py, pr, 0, 6.2832); sg.fill();
        };
        sg.save();
        sg.globalCompositeOperation = 'source-over';
        sg.clearRect(0, 0, sw, sh);
        sg.fillStyle = `rgba(4,2,7,${h.shadowAlpha})`;
        sg.fillRect(0, 0, sw, sh);
        sg.globalCompositeOperation = 'destination-out';
        const bFlk = fireFlicker(t, 0);
        punch(bf.x, bf.y + 8, 485 * bFlk, 1);
        for (const tc of h.torches) {
          const tf = fireFlicker(t, tc.ph);
          punch(tc.x, tc.y, (195 + (tc.scale - 0.72) * 140) * tf, 0.88);
        }
        if (scene.player) punch(scene.player.x, scene.player.y, 145, 0.42);
        if (scene.checkpointObj) punch(scene.checkpointObj.x, scene.checkpointObj.y - 24, 135, 0.55);
        sg.restore();

        G.save();
        G.imageSmoothingEnabled = true;
        G.drawImage(h.shadowC, cam.x * sx, cam.y * sy, U.W * sx, U.H * sy, cam.x, cam.y, U.W, U.H);
        G.restore();
      }

      // 3) Riflessi caldi tremolanti sul pavimento marmoreo e sull'architettura circostante
      const bFlk = fireFlicker(t, 0);
      G.save(); G.globalCompositeOperation = 'lighter';
      G.save(); G.translate(bf.x, bf.baseY); G.scale(1, bf.floorRy / bf.floorRx);
      const rg = G.createRadialGradient(0, 0, 12, 0, 0, bf.floorRx * bFlk);
      rg.addColorStop(0, `rgba(255,156,56,${0.18 * bFlk})`);
      rg.addColorStop(0.38, `rgba(235,108,34,${0.10 * bFlk})`);
      rg.addColorStop(0.75, `rgba(180,68,22,${0.035 * bFlk})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      G.fillStyle = rg; G.beginPath(); G.arc(0, 0, bf.floorRx * bFlk, 0, 6.2832); G.fill();
      G.restore();

      // Riflessi sottili lungo la croce marmorea (asse N-S e E-O)
      const gNS = G.createLinearGradient(bf.x, bf.y - 310, bf.x, bf.y + 330);
      gNS.addColorStop(0, 'rgba(255,140,48,0)');
      gNS.addColorStop(0.5, `rgba(255,152,58,${0.055 * bFlk})`);
      gNS.addColorStop(1, 'rgba(255,140,48,0)');
      G.fillStyle = gNS; G.fillRect(bf.x - 108, bf.y - 310, 216, 640);

      const gEW = G.createLinearGradient(bf.x - 420, bf.y, bf.x + 420, bf.y);
      gEW.addColorStop(0, 'rgba(255,140,48,0)');
      gEW.addColorStop(0.5, `rgba(255,152,58,${0.05 * bFlk})`);
      gEW.addColorStop(1, 'rgba(255,140,48,0)');
      G.fillStyle = gEW; G.fillRect(bf.x - 420, bf.y - 84, 840, 168);

      // Bagliori caldi sulle pareti/scale intorno alle 7 torce
      for (const tc of h.torches) {
        const rad = 110 * tc.scale * fireFlicker(t, tc.ph);
        if (tc.x + rad < cam.x || tc.x - rad > cam.x + U.W || tc.y + rad < cam.y || tc.y - rad > cam.y + U.H) continue;
        G.globalAlpha = 0.17 * tc.scale * fireFlicker(t, tc.ph + 0.8);
        G.drawImage(EMBER, tc.x - rad, tc.y - rad, rad * 2, rad * 2);
      }
      G.restore();
    },
    _portalGround(scene, G, o, t) {
      const cam = scene.cam; if (o.x + o.rx * 2 < cam.x || o.x - o.rx * 2 > cam.x + U.W || o.y + o.ry * 2 < cam.y || o.y - o.ry * 2 > cam.y + U.H) return;
      const pulse = 0.65 + 0.35 * Math.sin(t * 1.3 + o.ph), c = o.col, c2 = o.col2, rgb = (a, k) => `rgba(${k[0]},${k[1]},${k[2]},${a})`;
      // distorsione dell'aria nell'apertura: il fondale stesso, a fettine, spostato con onde lente (clip ellittico)
      const bg = window.Awaken ? Awaken.src(scene, Assets.img('bg_' + scene.zoneId)) : Assets.img('bg_' + scene.zoneId);
      if (bg) { const kx = bg.width / scene.Z.w, ky = bg.height / scene.Z.h, step = 3, y0 = Math.max(o.y - o.ry * 0.96, cam.y), y1 = Math.min(o.y + o.ry * 0.96, cam.y + U.H);
        G.save(); G.beginPath(); G.ellipse(o.x, o.y, o.rx * 0.96, o.ry * 0.96, 0, 0, 6.2832); G.clip();
        const x0 = o.x - o.rx - 6, wd = o.rx * 2 + 12;
        for (let y = Math.floor(y0 / step) * step; y < y1; y += step) { const dx = (Math.sin(t * 1.5 + y * 0.07) + 0.6 * Math.sin(t * 2.3 - y * 0.12)) * 2.4 * (0.6 + 0.4 * pulse); G.drawImage(bg, (x0 - dx) * kx, y * ky, wd * kx, step * ky, x0, y, wd, step); }
        G.restore(); }
      G.save(); G.globalCompositeOperation = 'lighter';
      G.globalAlpha = 0.22 * pulse; G.drawImage(o.sp1, o.x - o.rx * 1.6, o.y - o.ry * 1.6, o.rx * 3.2, o.ry * 3.2);
      for (const [w, a, k] of [[16, 0.05, c], [8, 0.09, c], [3, 0.2, c2]]) { G.strokeStyle = rgb(a * (0.6 + 0.8 * pulse), k); G.lineWidth = w; G.beginPath(); G.ellipse(o.x, o.y, o.rx * 1.02, o.ry * 1.02, 0, 0, 6.2832); G.stroke(); }
      G.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const u = o.rg[i]; G.strokeStyle = rgb(0.35 * (1 - u), c2); G.beginPath(); G.ellipse(o.x, o.y, o.rx * (0.25 + 0.7 * u), o.ry * (0.25 + 0.7 * u), 0, 0, 6.2832); G.stroke(); }   // onde di energia verso il bordo
      G.restore();
    },
    // in aria (sopra tutto, additivo e molto leggero): pulviscolo, scintillii, vuoto galattico, particelle dei portali
    drawAir(scene, r) {
      const g = scene.gfx; if (!g) return; const G = r.g, cam = scene.cam, t = g.t, halo = COLD;
      G.save(); G.globalCompositeOperation = 'lighter';
      const COL = ['#fff3d6', '#ffe0a8', '#ffd1dc'];
      if (g.dust) for (const m of g.dust.m) {
        if (m.x < cam.x - 20 || m.x > cam.x + U.W + 20 || m.y < cam.y - 20 || m.y > cam.y + U.H + 20) continue;
        const a = m.a * (0.4 + 0.6 * Math.sin(g.t * 1.4 + m.ph)) * (0.35 + 0.65 * m.k); if (a < 0.05) continue; G.globalAlpha = Math.min(1, a * 1.1); const z = m.s * 5.5; G.drawImage(WARM, m.x - z, m.y - z, z * 2, z * 2);
        G.globalAlpha = Math.min(1, a * 1.5); G.fillStyle = COL[m.c]; G.fillRect(m.x - 0.9, m.y - 0.9, 1.8, 1.8); }
      for (const s of g.shafts) { if (s.bb[2] < cam.x || s.bb[0] > cam.x + U.W || s.bb[3] < cam.y || s.bb[1] > cam.y + U.H) continue;
        for (const m of s.m) { const a = m.a * (0.45 + 0.55 * Math.sin(t * 1.4 + m.ph)); if (a < 0.05) continue; G.globalAlpha = Math.min(1, a * 1.1); const z = m.s * 5.5; G.drawImage(WARM, m.x - z, m.y - z, z * 2, z * 2);
          G.globalAlpha = Math.min(1, a * 1.5); G.fillStyle = COL[m.c]; G.fillRect(m.x - 0.9, m.y - 0.9, 1.8, 1.8); } }
      for (const p of g.spots) { if (p.u > p.life || p.x < cam.x - 20 || p.x > cam.x + U.W + 20 || p.y < cam.y - 20 || p.y > cam.y + U.H + 20) continue;
        const u = p.u / p.life, a = Math.sin(Math.PI * u), s = (p.big ? 13 : 8) * (0.6 + 0.6 * a); G.globalAlpha = a * 0.85; G.drawImage(halo, p.x - s, p.y - s, s * 2, s * 2);
        if (p.big || p.str > 0.3) { G.globalAlpha = a * 0.8; G.fillStyle = '#f2f8ff'; G.fillRect(p.x - s * 1.4, p.y - 0.5, s * 2.8, 1); G.fillRect(p.x - 0.5, p.y - s * 1.2, 1, s * 2.4); } }
      for (const q of g.shed) if (q.on) { G.globalAlpha = Math.min(1, q.life / 0.6, (q.max - q.life) / 0.3) * 0.7; const z = q.s * 2.6; G.drawImage(halo, q.x - z, q.y - z, z * 2, z * 2); }
      for (const m of g.gal) { if (m.x < cam.x - 24 || m.x > cam.x + U.W + 24 || m.y < cam.y - 24 || m.y > cam.y + U.H + 24) continue; const tw = 0.5 + 0.5 * Math.sin(t * m.sp + m.ph), z = m.s * 4.2;
        G.globalAlpha = Math.min(1, m.a * (0.45 + 0.75 * tw)); G.drawImage(m.c === 0 ? COLD : m.c === 1 ? WARM : VIOL, m.x - z, m.y - z, z * 2, z * 2);
        if (m.l === 2 && tw > 0.8) { G.globalAlpha = 0.6 * tw; G.fillStyle = '#fff'; G.fillRect(m.x - 0.6, m.y - 0.6, 1.2, 1.2); } }
      for (const d of g.drop) if (d.on) { G.globalAlpha = 0.7; G.fillStyle = '#d8ecff'; G.fillRect(d.x - 0.8, d.y - 0.8, 1.6, 1.6); }
      for (const o of g.portals) for (const q of o.pt) { if (!q.on) continue; const u = q.life / q.max, a = (q.dir > 0 ? Math.sin(Math.PI * (1 - u)) : Math.sin(Math.PI * (1 - u))) * 0.8, x = o.x + Math.cos(q.a) * o.rx * q.d, y = o.y + Math.sin(q.a) * o.ry * q.d; G.globalAlpha = a; const z = q.s * 3.6; G.drawImage(o.sp, x - z, y - z, z * 2, z * 2); }
      if (g.pulse) { G.globalAlpha = 0.018 + 0.016 * Math.sin(t * 0.5); const gr = G.createRadialGradient(cam.x + 480, cam.y + 270, 40, cam.x + 480, cam.y + 270, 560); gr.addColorStop(0, 'rgba(150,185,255,1)'); gr.addColorStop(1, 'rgba(60,80,180,0)'); G.fillStyle = gr; G.fillRect(cam.x, cam.y, U.W, U.H); }
      G.restore();
      if (g.fl.length) for (const f of g.fl) {   // frammenti cristallini sospesi: lenti, su piani diversi, con riflesso che passa
        const wx = f.x, wy = f.y; if (wx < cam.x - 24 || wx > cam.x + U.W + 24 || wy < cam.y - 24 || wy > cam.y + U.H + 24) continue;
        G.save(); G.translate(wx, wy); G.rotate(f.rot); G.globalAlpha = 0.7; G.fillStyle = 'rgba(200,228,255,.7)'; G.beginPath(); G.moveTo(0, -f.s * 1.8); G.lineTo(f.s, 0); G.lineTo(0, f.s * 1.8); G.lineTo(-f.s * 0.8, 0); G.closePath(); G.fill();
        const sh = Math.max(0, Math.sin(t * 0.9 + f.ph)); G.globalAlpha = 0.9 * sh * sh; G.fillStyle = '#fff'; G.beginPath(); G.moveTo(0, -f.s * 1.8); G.lineTo(f.s * 0.4, -f.s * 0.2); G.lineTo(-f.s * 0.2, -f.s * 0.4); G.closePath(); G.fill(); G.restore(); }
      if (g.hearth) this._drawHearthAir(scene, G, g.hearth, t);
    },
    _drawHearthAir(scene, G, h, t) {
      const cam = scene.cam, bf = h.bonfire;
      const vx0 = cam.x - 40, vx1 = cam.x + U.W + 40, vy0 = cam.y - 40, vy1 = cam.y + U.H + 40;
      G.save(); G.globalCompositeOperation = 'lighter';

      // 1) Cuore luminoso dinamico del falò e delle 7 torce (vivido ma contenuto per preservare il dettaglio artistico)
      const bFlk = fireFlicker(t, 0.3);
      if (bf.x + 160 > vx0 && bf.x - 160 < vx1 && bf.y + 160 > vy0 && bf.y - 160 < vy1) {
        const z1 = 108 * bFlk, z2 = 54 * fireFlicker(t, 1.4);
        G.globalAlpha = 0.20 * bFlk; G.drawImage(EMBER, bf.x - z1, bf.y - z1 + 8, z1 * 2, z1 * 2);
        G.globalAlpha = 0.24 * bFlk; G.drawImage(HOT, bf.x - z2, bf.y - z2 + 4, z2 * 2, z2 * 2);
      }
      for (const tc of h.torches) {
        if (tc.x < vx0 || tc.x > vx1 || tc.y < vy0 || tc.y > vy1) continue;
        const tf = fireFlicker(t, tc.ph);
        const z = 44 * tc.scale * tf;
        G.globalAlpha = 0.24 * tf; G.drawImage(EMBER, tc.x - z, tc.y - z, z * 2, z * 2);
        const zc = 18 * tc.scale * tf;
        G.globalAlpha = 0.32 * tf; G.drawImage(HOT, tc.x - zc, tc.y - zc, zc * 2, zc * 2);
      }

      // 2) Pulviscolo sensibile alla luce (quasi invisibile nel buio, caldo oro quando attraversa falò/torce)
      for (const m of h.motes) {
        if (m.x < vx0 || m.x > vx1 || m.y < vy0 || m.y > vy1) continue;
        let lit = Math.max(0, 1 - Math.hypot(m.x - bf.x, m.y - bf.y) / 420);
        for (const tc of h.torches) {
          const tl = Math.max(0, 1 - Math.hypot(m.x - tc.x, m.y - tc.y) / (190 * tc.scale + 40));
          if (tl > lit) lit = tl;
        }
        const tw = 0.55 + 0.45 * Math.sin(t * 1.9 + m.ph);
        const a = (0.03 + lit * 0.62) * m.a * tw;
        if (a < 0.04) continue;
        const z = m.s * (2.6 + lit * 2.2);
        G.globalAlpha = Math.min(1, a); G.drawImage(lit > 0.35 ? WARM : EMBER, m.x - z, m.y - z, z * 2, z * 2);
        if (lit > 0.25) { G.globalAlpha = Math.min(1, a * 1.3); G.fillStyle = '#fff0d0'; G.fillRect(m.x - 0.7, m.y - 0.7, 1.4, 1.4); }
      }

      // 3) Braci del grande falò: oro caldo -> arancio brace -> cremisi in dissolvenza
      for (const e of h.embers) {
        if (e.x < vx0 || e.x > vx1 || e.y < vy0 || e.y > vy1) continue;
        const u = Math.min(1, Math.max(0, e.age / e.max));
        const a = Math.sin(Math.min(1, u * 4.5) * Math.PI * 0.5) * Math.pow(1 - u, 1.25);
        if (a < 0.03) continue;
        const spr = u < 0.28 ? HOT : u < 0.7 ? EMBER : CRIMSON;
        const z = e.s * (3.6 - u * 1.1);
        G.globalAlpha = a * 0.85; G.drawImage(spr, e.x - z, e.y - z, z * 2, z * 2);
        G.globalAlpha = a; G.fillStyle = u < 0.35 ? '#fff2cc' : u < 0.72 ? '#ffaa4a' : '#d64526';
        G.fillRect(e.x - 0.9, e.y - 0.9, 1.8, 1.8);
      }

      // 4) Scintille incandescenti del falò centrale
      for (const s of h.sparks) {
        if (s.x < vx0 || s.x > vx1 || s.y < vy0 || s.y > vy1) continue;
        const u = Math.min(1, Math.max(0, s.age / s.max));
        const a = Math.pow(1 - u, 1.1);
        const z = s.s * 3.1;
        G.globalAlpha = a * 0.9; G.drawImage(u < 0.4 ? HOT : EMBER, s.x - z, s.y - z, z * 2, z * 2);
        G.globalAlpha = a; G.fillStyle = '#fff8dc'; G.fillRect(s.x - 0.7, s.y - 1.6, 1.4, 3.2);
      }

      // 5) Scintille proporzionate delle 7 torce/candelabri
      for (const s of h.torchSparks) {
        if (s.x < vx0 || s.x > vx1 || s.y < vy0 || s.y > vy1) continue;
        const u = Math.min(1, Math.max(0, s.age / s.max));
        const a = Math.sin(Math.min(1, u * 5) * Math.PI * 0.5) * Math.pow(1 - u, 1.25);
        if (a < 0.04) continue;
        const z = s.s * 3.0;
        G.globalAlpha = a * 0.85; G.drawImage(u < 0.45 ? HOT : EMBER, s.x - z, s.y - z, z * 2, z * 2);
        G.globalAlpha = a; G.fillStyle = u < 0.5 ? '#ffe7aa' : '#ff9842'; G.fillRect(s.x - 0.65, s.y - 0.65, 1.3, 1.3);
      }
      G.restore();
    }
  };
})();
window.GardenFX = GardenFX;
