// Sfondo cinematografico gotico della schermata iniziale: cattedrale in rovina stratificata, rosone spezzato,
// eclisse ossidiana e argento, nebbia antracite con parallasse, cenere pallida e i sette Frammenti Primordiali.
const TitleBG = {
  FRAG: [['Lamento', '#9db3cc'], ['Brama', '#a36878'], ['Ira', '#9e3244'], ['Dogma', '#d6c8a2'], ['Avidità', '#b89f72'], ['Terrore', '#8f96a6'], ['Vuoto', '#e2e6ef']],
  t0: null,
  begin() { TitleBG.t0 = performance.now(); },
  drawCathedral(g, W, H, tt, cx, cy, u) {
    // Rosone spezzato gotico dietro l'eclisse
    const rr = u * 0.29;
    g.save();
    g.strokeStyle = 'rgba(205,212,226,0.08)';
    g.lineWidth = Math.max(1, u * 0.004);
    g.beginPath(); g.arc(cx, cy - u * 0.02, rr, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy - u * 0.02, rr * 0.78, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.sin(tt * 0.04) * 0.02;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * rr * 0.26, cy - u * 0.02 + Math.sin(a) * rr * 0.26);
      g.lineTo(cx + Math.cos(a) * rr, cy - u * 0.02 + Math.sin(a) * rr);
      g.stroke();
    }
    // Silhouette laterali delle guglie e degli archi gotici
    g.fillStyle = '#050308';
    const spire = (x, baseW, h) => {
      g.beginPath();
      g.moveTo(x - baseW, H);
      g.lineTo(x - baseW * 0.52, H - h * 0.52);
      g.lineTo(x - baseW * 0.24, H - h * 0.56);
      g.lineTo(x - baseW * 0.14, H - h * 0.82);
      g.lineTo(x, H - h);
      g.lineTo(x + baseW * 0.14, H - h * 0.82);
      g.lineTo(x + baseW * 0.24, H - h * 0.56);
      g.lineTo(x + baseW * 0.52, H - h * 0.52);
      g.lineTo(x + baseW, H);
      g.closePath(); g.fill();
    };
    const px = Math.sin(tt * 0.06) * W * 0.004;
    spire(W * 0.07 + px, W * 0.12, H * 0.92);
    spire(W * 0.18 + px, W * 0.08, H * 0.66);
    spire(W * 0.93 - px, W * 0.12, H * 0.92);
    spire(W * 0.82 - px, W * 0.08, H * 0.66);
    // Fioca luce lunare fredda nelle finestre laterali della cattedrale
    g.globalCompositeOperation = 'lighter';
    for (const wx of [W * 0.07 + px, W * 0.93 - px]) {
      const wg = g.createRadialGradient(wx, H * 0.56, 0, wx, H * 0.56, u * 0.12);
      wg.addColorStop(0, `rgba(182, 194, 214, ${0.08 + 0.03 * Math.sin(tt * 1.4 + wx)})`);
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = wg; g.fillRect(wx - u * 0.12, H * 0.56 - u * 0.12, u * 0.24, u * 0.24);
    }
    g.restore();
  },
  start(cv) {
    if (cv._bg) return; cv._bg = 1;
    const g = cv.getContext('2d'), R = Math.random, FR = TitleBG.FRAG, tilt = -0.11;
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motes = Array.from({ length: 82 }, () => {
      const roll = R();
      const isEmber = roll < 0.12;
      return {
        x: R(), y: R(), v: 0.006 + R() * 0.018, ph: R() * 6.28,
        kind: isEmber ? 'ember' : (roll < 0.72 ? 'ash' : 'glyph'),
        ch: ['.', '·', '+', '*', '✦'][Math.floor(R() * 5)],
        c: isEmber ? '#9e283b' : (roll < 0.44 ? '#8a92a0' : (roll < 0.80 ? '#dce2ec' : '#eef2f7')),
        s: 1.0 + R() * 1.9
      };
    });
    const trail = FR.map(() => []);
    let W = 0, H = 0, dpr = 1, last = performance.now();
    const fit = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return false;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      W = cv.width; H = cv.height; return true;
    };
    const frame = now => {
      requestAnimationFrame(frame);
      if (!cv.offsetParent) { last = now; return; }
      if (!fit()) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (window.Settings && !window.Settings.renderDue(now, 'title')) return;
      g.globalCompositeOperation = 'source-over';
      if (TitleBG.t0 == null) { g.fillStyle = '#030206'; g.fillRect(0, 0, W, H); return; }
      const T = (now - TitleBG.t0) / 1000, tt = still ? 8 : now / 1000, cx = W * 0.5, cy = H * 0.45, u = Math.min(W / 1.7, H);

      // Cielo nero ossidiana e antracite freddo con fioca luce lunare argento al centro
      let gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.78);
      gr.addColorStop(0, '#13161d'); gr.addColorStop(0.45, '#07080b'); gr.addColorStop(1, '#010103');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);

      // Fasci di luce lunare/argento dall'alto
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x = W * (0.16 + i * 0.17) + Math.sin(tt * 0.06 + i * 1.7) * W * 0.025;
        const wt = W * 0.018, wb = W * (0.09 + 0.025 * Math.sin(tt * 0.1 + i)), sk = (i - 2) * W * 0.065;
        const a = 0.048 * (0.55 + 0.45 * Math.sin(tt * 0.22 + i * 2.1));
        const lg = g.createLinearGradient(0, 0, 0, H * 0.92);
        lg.addColorStop(0, i === 2 ? `rgba(240,226,205,${a * 1.4})` : `rgba(195,205,222,${a})`);
        lg.addColorStop(1, 'rgba(195,205,222,0)');
        g.fillStyle = lg;
        g.beginPath(); g.moveTo(x - wt, 0); g.lineTo(x + wt, 0); g.lineTo(x + sk + wb, H); g.lineTo(x + sk - wb, H); g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'source-over';

      // Architettura gotica in silhouette
      TitleBG.drawCathedral(g, W, H, tt, cx, cy, u);

      // Eclisse pallida argento-bianco dietro al titolo
      g.globalCompositeOperation = 'lighter';
      const r0 = u * 0.19 * (1 + 0.05 * Math.sin(tt * 0.55));
      const ng = g.createRadialGradient(cx, cy, r0 * 0.15, cx, cy, r0 * 2.5);
      ng.addColorStop(0, 'rgba(232,238,248,.16)');
      ng.addColorStop(0.28, 'rgba(146,156,174,.10)');
      ng.addColorStop(0.6, 'rgba(60,66,80,.04)');
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = ng; g.fillRect(cx - r0 * 2.5, cy - r0 * 2.5, r0 * 5, r0 * 5);

      // Nebbia bassa a strati antracite e grigio argento
      for (let i = 0; i < 8; i++) {
        const x = ((i * 0.17 + tt * (0.006 + 0.004 * (i % 3))) % 1.5 - 0.25) * W;
        const y = H * (0.64 + 0.12 * Math.sin(i * 2.1 + tt * 0.05));
        const r = W * (0.28 + 0.07 * (i % 3));
        const col = i % 3 === 0 ? '72,78,92' : '108,116,132';
        const fg = g.createRadialGradient(x, y, 0, x, y, r);
        fg.addColorStop(0, `rgba(${col},.11)`); fg.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = fg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }

      // Anelli del sigillo rotanti e i 7 Frammenti Primordiali
      g.globalCompositeOperation = 'source-over';
      g.lineWidth = 1.2 * dpr;
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = k === 1 ? 'rgba(150,36,52,0.09)' : `rgba(196,204,218,${0.16 - k * 0.03})`;
        g.beginPath();
        g.ellipse(cx, cy, r0 * (0.72 + k * 0.24), r0 * (0.72 + k * 0.24) * 0.92, tt * 0.04 * (k % 2 ? -1 : 1), 0, 6.283);
        g.stroke();
      }
      const rx = Math.min(W * 0.37, u * 0.96), ry = rx * 0.34;
      g.setLineDash([2 * dpr, 10 * dpr]); g.strokeStyle = 'rgba(220,224,235,.08)';
      g.beginPath(); g.ellipse(cx, cy, rx, ry, tilt, 0, 6.283); g.stroke(); g.setLineDash([]);
      FR.forEach(([, col], i) => {
        const ang = tt * (0.048 + 0.005 * i) + i * 6.283 / 7, k = 0.88 + 0.06 * (i % 3);
        const ox = Math.cos(ang) * rx * k, oy = Math.sin(ang) * ry * k;
        const x = cx + ox * Math.cos(tilt) - oy * Math.sin(tilt), y = cy + ox * Math.sin(tilt) + oy * Math.cos(tilt);
        const depth = Math.sin(ang), s = u * 0.015 * (0.85 + 0.35 * depth);
        g.strokeStyle = 'rgba(205,195,210,.05)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
        const tr = trail[i]; tr.push([x, y]); if (tr.length > 24) tr.shift();
        tr.forEach((p, j) => { g.globalAlpha = (j / tr.length) * 0.22; g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], s * 0.26 * (j / tr.length), 0, 6.283); g.fill(); });
        g.globalAlpha = 0.88; g.save(); g.translate(x, y); g.rotate(tt * 0.38 + i);
        g.shadowColor = col; g.shadowBlur = 18 * dpr; g.fillStyle = col;
        g.beginPath(); g.moveTo(0, -s * 1.45); g.lineTo(s * 0.72, 0); g.lineTo(0, s * 1.45); g.lineTo(-s * 0.72, 0); g.closePath(); g.fill();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1 * dpr; g.beginPath(); g.moveTo(0, -s * 1.45); g.lineTo(0, s * 1.45); g.stroke();
        g.restore(); g.globalAlpha = 1;
      });

      // Cenere, braci cremisi e glifi sottili ascendenti
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const m of motes) {
        if (!still) {
          m.y -= m.v * dt; m.x += Math.sin(tt * 0.45 + m.ph) * 0.0005;
          if (m.y < -0.05) { m.y = 1.05; m.x = R(); }
        }
        const a = (m.kind === 'ember' ? 0.35 : 0.22) + 0.24 * (0.5 + 0.5 * Math.sin(tt * 1.6 + m.ph));
        g.globalAlpha = a; g.fillStyle = m.c;
        if (m.kind === 'glyph') {
          g.font = `${10 * dpr}px monospace`; g.fillText(m.ch, m.x * W, m.y * H);
        } else {
          g.beginPath(); g.arc(m.x * W, m.y * H, m.s * dpr, 0, Math.PI * 2); g.fill();
        }
      }
      g.globalAlpha = 1;

      // Riflesso argenteo trasversale e vignetta profonda ossidiana
      g.globalCompositeOperation = 'lighter';
      const sx = ((tt / 18) % 1.6 - 0.3) * W, sg = g.createLinearGradient(sx - W * 0.11, 0, sx + W * 0.11, H * 0.45);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(220,228,242,.028)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      const vg = g.createRadialGradient(cx, cy, Math.min(W, H) * 0.22, cx, cy, Math.max(W, H) * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.68, 'rgba(2,2,4,.40)'); vg.addColorStop(1, 'rgba(0,0,0,.90)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      const fadeIn = 1 - Math.min(1, T / 2.2);
      if (fadeIn > 0) { g.fillStyle = `rgba(0,0,0,${fadeIn})`; g.fillRect(0, 0, W, H); }
    };
    requestAnimationFrame(frame);
  }
};
