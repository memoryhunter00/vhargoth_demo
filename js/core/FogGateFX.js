// Barriere di nebbia magica a larghezza integrale per tutti gli ingressi delle boss battle.
// - Copre l'intera ampiezza calpestabile (orizzontale o verticale come in `tesoro`), impossibile da aggirare.
// - Identità cromatica e particellare dedicata a ogni boss.
// - Nebbia animata multi-strato con vortici interni, profondità, reazione di prossimità,
//   apertura/deformazione e dispersione particellare all'attraversamento, richiusura graduale e dissoluzione alla sconfitta.
const FogGateFX = (() => {
  const _mistCache = {};
  const mistTile = (rgb) => {
    const k = rgb.join(',');
    if (_mistCache[k]) return _mistCache[k];
    const W = 256, H = 96, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    let s = (rgb[0] * 73 + rgb[1] * 31 + rgb[2] * 17) | 0;
    const rnd = () => { s = (s * 1664525 + 1013904223) | 0; return (s >>> 0) / 4294967296; };
    for (let i = 0; i < 18; i++) {
      const x = rnd() * W, y = H * (0.22 + rnd() * 0.56), rx = 28 + rnd() * 42, ry = 18 + rnd() * 24;
      for (const ox of [-W, 0, W]) {
        g.save(); g.translate(x + ox, y); g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.56)`);
        gr.addColorStop(0.55, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.22)`);
        gr.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 6.2832); g.fill(); g.restore();
      }
    }
    return (_mistCache[k] = c);
  };

  const PALETTES = {
    tut_boss:         { dark: [22, 22, 28],   mid: [120, 128, 144], rim: [194, 58, 74],   glow: '#9aa4b8', speck: '#d8dee8' },
    regina_rose:      { dark: [42, 8, 20],    mid: [168, 28, 58],   rim: [255, 138, 160], glow: '#e0143c', speck: '#ff9ab0' },
    rabbia:           { dark: [46, 12, 8],    mid: [196, 58, 24],   rim: [255, 160, 74],  glow: '#ff5722', speck: '#ffab66' },
    paura:            { dark: [18, 12, 42],   mid: [108, 80, 178],  rim: [196, 180, 240], glow: '#9575cd', speck: '#d8c8ff' },
    invidia:          { dark: [10, 32, 22],   mid: [58, 148, 92],   rim: [158, 240, 186], glow: '#4caf50', speck: '#b9f6ca' },
    avidita:          { dark: [40, 28, 8],    mid: [196, 148, 34],  rim: [255, 224, 118], glow: '#f9a825', speck: '#fff0a6' },
    druida_corazzato: { dark: [20, 28, 14],   mid: [110, 138, 72],  rim: [198, 226, 152], glow: '#82964c', speck: '#dce775' },
    final_dark:       { dark: [28, 6, 42],    mid: [132, 28, 162],  rim: [255, 68, 118],  glow: '#ab47bc', speck: '#ff80ab' },
    final_light:      { dark: [52, 42, 16],   mid: [224, 192, 92],  rim: [255, 246, 200], glow: '#ffd54f', speck: '#ffffff' },
    final_balance:    { dark: [22, 28, 34],   mid: [128, 148, 162], rim: [216, 224, 232], glow: '#90a4ae', speck: '#eceff1' }
  };

  function paletteFor(scene) {
    const k = scene.Z.bossKey === 'final' ? 'final_' + (scene.game && scene.game.soul ? scene.game.soul.ending : 'balance') : scene.Z.bossKey;
    return PALETTES[k] || PALETTES.tut_boss;
  }

  function polySpanAtY(poly, y) {
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const x1 = poly[j][0], y1 = poly[j][1], x2 = poly[i][0], y2 = poly[i][1];
      if ((y1 <= y && y2 >= y) || (y2 <= y && y1 >= y)) {
        if (Math.abs(y2 - y1) < 1e-4) {
          minX = Math.min(minX, x1, x2); maxX = Math.max(maxX, x1, x2);
        } else {
          const t = (y - y1) / (y2 - y1);
          const ix = x1 + (x2 - x1) * t;
          if (ix < minX) minX = ix;
          if (ix > maxX) maxX = ix;
        }
      }
    }
    return minX < Infinity ? [minX, maxX] : null;
  }

  // Calcola l'estensione esatta dell'intera linea di ingresso (orizzontale o verticale) senza varchi laterali.
  function computeGateGeometry(scene) {
    const Z = scene.Z;
    const e = Z.bossEntrance;
    const trig = Z.bossTrigger;
    const ab = Z.arenaBounds;
    const bf = Z.bonfire;
    const W = Z.w || 1920, H = Z.h || 1080;

    if (e) {
      let x0 = e.x0, x1 = e.x1, y = e.y;
      if (Z.col && Z.col.outer && Z.col.outer.length >= 3) {
        let minX = Infinity, maxX = -Infinity;
        for (const sy of [y - 14, y, y + 14]) {
          const sp = polySpanAtY(Z.col.outer, sy);
          if (sp) { minX = Math.min(minX, sp[0]); maxX = Math.max(maxX, sp[1]); }
        }
        if (minX < maxX) {
          // Estendi di ±14px oltre i bordi interni per ancorare la nebbia dentro le pareti senza spazi vuoti.
          x0 = Math.max(0, Math.min(x0, minX) - 14);
          x1 = Math.min(W, Math.max(x1, maxX) + 14);
        }
      }
      const bossSide = (ab && bf && ((ab.y0 + ab.y1) * 0.5 > bf.y + 40)) ? 1 : -1;
      return { orientation: 'h', x0: Math.round(x0), x1: Math.round(x1), y0: y, y1: y, x: Math.round((x0 + x1) * 0.5), y, w: Math.round(x1 - x0), h: 0, bossSide, isPortal: false };
    }

    if (trig) {
      // Rileva ingressi verticali (es. `tesoro`: falò a ovest, arena a est).
      const isVertical = !!(ab && bf && Math.abs(((ab.x0 + ab.x1) * 0.5) - bf.x) > Math.abs(((ab.y0 + ab.y1) * 0.5) - bf.y) * 1.15);
      const walls = Z.walls || [];
      if (isVertical) {
        const gx = trig.x;
        let y0 = 0, y1 = H;
        for (const wl of walls) {
          if (wl.x <= gx && wl.x + wl.w >= gx) {
            if (wl.y + wl.h <= trig.y && wl.y + wl.h > y0) y0 = wl.y + wl.h;
            if (wl.y >= trig.y && wl.y < y1) y1 = wl.y;
          }
        }
        if (y0 <= 0) y0 = ab ? Math.max(0, ab.y0 - 40) : 90;
        if (y1 >= H) y1 = ab ? Math.min(H, ab.y1 + 40) : H - 90;
        y0 = Math.max(0, y0 - 10);
        y1 = Math.min(H, y1 + 10);
        const bossSide = (ab && bf && ((ab.x0 + ab.x1) * 0.5 >= bf.x)) ? 1 : -1;
        return { orientation: 'v', x0: gx, x1: gx, y0: Math.round(y0), y1: Math.round(y1), x: gx, y: Math.round((y0 + y1) * 0.5), w: 0, h: Math.round(y1 - y0), bossSide, isPortal: true };
      } else {
        const gy = trig.y;
        let x0 = 0, x1 = W;
        for (const wl of walls) {
          if (wl.y <= gy && wl.y + wl.h >= gy) {
            if (wl.x + wl.w <= trig.x && wl.x + wl.w > x0) x0 = wl.x + wl.w;
            if (wl.x >= trig.x && wl.x < x1) x1 = wl.x;
          }
        }
        if (x0 <= 0) x0 = ab ? Math.max(0, ab.x0 - 35) : 105;
        if (x1 >= W) x1 = ab ? Math.min(W, ab.x1 + 35) : W - 105;
        x0 = Math.max(0, x0 - 10);
        x1 = Math.min(W, x1 + 10);
        const bossSide = (ab && bf && ((ab.y0 + ab.y1) * 0.5 > bf.y)) ? 1 : -1;
        return { orientation: 'h', x0: Math.round(x0), x1: Math.round(x1), y0: gy, y1: gy, x: Math.round((x0 + x1) * 0.5), y: gy, w: Math.round(x1 - x0), h: 0, bossSide, isPortal: true };
      }
    }
    return null;
  }

  return {
    PALETTES,
    computeGateGeometry,
    make(scene) {
      if (!scene || !scene.Z || !scene.Z.bossKey) { scene.fogGate = null; return null; }
      const geom = computeGateGeometry(scene);
      if (!geom) { scene.fogGate = null; return null; }
      const pal = paletteFor(scene);
      const isV = geom.orientation === 'v';
      const span = isV ? geom.h : geom.w;
      const nPts = Math.min(72, Math.max(36, Math.round(span / 24)));
      const pts = [];
      for (let i = 0; i < nPts; i++) {
        // Coordinate locali lungo la barriera: u in [0, span], v in [-26, 26]
        pts.push({
          u: Math.random() * span,
          v: (Math.random() - 0.5) * 44,
          vu: (Math.random() - 0.5) * 20,
          vv: -(8 + Math.random() * 20),
          s: 1.2 + Math.random() * 2.2,
          ph: Math.random() * 6.283,
          a: 0.32 + Math.random() * 0.5
        });
      }
      const burst = [];
      for (let i = 0; i < 42; i++) burst.push({ on: false, u: 0, v: 0, vu: 0, vv: 0, life: 0, max: 1, s: 2 });

      const fg = {
        ...geom,
        span,
        pal,
        tileDark: mistTile(pal.dark),
        tileMid: mistTile(pal.mid),
        tileRim: mistTile(pal.rim),
        t: 0,
        state: 'active', // 'active' | 'crossing' | 'sealed' | 'dissolving' | 'gone'
        crossU: span * 0.5,
        crossX: isV ? geom.x : geom.x0 + span * 0.5,
        crossT: 0,
        crossDur: 0.85,
        alpha: 1,
        prox: 0,
        pts,
        burst,
        closestPoint(px, py) {
          if (this.orientation === 'v') {
            return { x: this.x, y: Math.max(this.y0, Math.min(this.y1, py)) };
          }
          return { x: Math.max(this.x0, Math.min(this.x1, px)), y: this.y };
        },
        distTo(px, py) {
          const cp = this.closestPoint(px, py);
          return Math.hypot(px - cp.x, py - cp.y);
        },
        checkCrossing(prevX, prevY, curX, curY, r = 12) {
          if (this.orientation === 'v') {
            const dy = curY - prevY, dx = curX - prevX;
            const crosses = (prevX - this.x) * (curX - this.x) <= 0;
            if (crosses && Math.abs(dx) > 1e-4) {
              const t = (this.x - prevX) / dx;
              const cy = prevY + dy * t;
              if (cy >= this.y0 - r && cy <= this.y1 + r) return true;
            }
            if (Math.abs(curX - this.x) <= r * 0.65 && curY >= this.y0 - r && curY <= this.y1 + r) return true;
            // Rete di sicurezza anti-aggiramento: oltre la soglia verso il lato boss.
            if ((curX - this.x) * this.bossSide >= 6 && curY >= this.y0 - r && curY <= this.y1 + r) return true;
            return false;
          }
          const dx = curX - prevX, dy = curY - prevY;
          const crosses = (prevY - this.y) * (curY - this.y) <= 0;
          if (crosses && Math.abs(dy) > 1e-4) {
            const t = (this.y - prevY) / dy;
            const cx = prevX + dx * t;
            if (cx >= this.x0 - r && cx <= this.x1 + r) return true;
          }
          if (Math.abs(curY - this.y) <= r * 0.65 && curX >= this.x0 - r && curX <= this.x1 + r) return true;
          if ((curY - this.y) * this.bossSide >= 6 && curX >= this.x0 - r && curX <= this.x1 + r) return true;
          return false;
        },
        triggerCross(px, py) {
          this.state = 'crossing';
          const uRaw = this.orientation === 'v' ? py - this.y0 : px - this.x0;
          this.crossU = Math.max(20, Math.min(this.span - 20, uRaw));
          this.crossX = this.orientation === 'v' ? this.x : this.x0 + this.crossU;
          this.crossT = 0;
          if (window.AudioFX) AudioFX.play('fog_cross');
          for (let i = 0; i < this.burst.length; i++) {
            const b = this.burst[i];
            const ang = (Math.random() - 0.5) * Math.PI * 1.4 - Math.PI * 0.5;
            const sp = 55 + Math.random() * 145;
            b.on = true; b.u = this.crossU + (Math.random() - 0.5) * 46; b.v = (Math.random() - 0.5) * 18;
            b.vu = Math.cos(ang) * sp; b.vv = Math.sin(ang) * sp * 0.65;
            b.max = b.life = 0.55 + Math.random() * 0.55; b.s = 2 + Math.random() * 3.5;
          }
        },
        dissolve() {
          if (this.state === 'dissolving' || this.state === 'gone') return;
          this.state = 'dissolving';
          for (let i = 0; i < this.burst.length; i++) {
            const b = this.burst[i];
            b.on = true; b.u = Math.random() * this.span; b.v = (Math.random() - 0.5) * 24;
            b.vu = (Math.random() - 0.5) * 90; b.vv = -(35 + Math.random() * 90);
            b.max = b.life = 0.8 + Math.random() * 0.7; b.s = 2 + Math.random() * 3;
          }
        }
      };
      scene.fogGate = fg;
      return fg;
    },

    update(scene, dt) {
      const fg = scene && scene.fogGate; if (!fg) return;
      dt = Math.min(dt, 0.05); fg.t += dt;
      const p = scene.player;
      if (fg.state === 'active') {
        const uPlayer = fg.orientation === 'v' ? (p ? p.y - fg.y0 : fg.crossU) : (p ? p.x - fg.x0 : fg.crossU);
        const cu = Math.max(0, Math.min(fg.span, uPlayer));
        const d = p ? fg.distTo(p.x, p.y) : 999;
        const targetProx = Math.max(0, Math.min(1, 1 - d / 145));
        fg.prox += (targetProx - fg.prox) * Math.min(1, dt * 6);
        fg.crossU += (cu - fg.crossU) * Math.min(1, dt * 5);
        fg.crossX = fg.orientation === 'v' ? fg.x : fg.x0 + fg.crossU;
      } else if (fg.state === 'crossing') {
        fg.crossT += dt;
        // Dopo l'attraversamento la barriera si dissolve completamente così l'arena resta nitida e priva di nebbia.
        if (fg.crossT >= fg.crossDur) fg.state = 'dissolving';
      } else if (fg.state === 'dissolving') {
        fg.alpha = Math.max(0, fg.alpha - dt * 2.2);
        if (fg.alpha <= 0) fg.state = 'gone';
      }
      for (const q of fg.pts) {
        q.u += (q.vu + Math.sin(fg.t * 1.1 + q.ph) * 14) * dt;
        q.v += q.vv * dt;
        if (q.v < -54) { q.v = 18; q.u = Math.random() * fg.span; }
        if (q.u < -12) q.u = fg.span + 8; else if (q.u > fg.span + 12) q.u = -8;
      }
      for (const b of fg.burst) {
        if (!b.on) continue;
        b.life -= dt; if (b.life <= 0) { b.on = false; continue; }
        b.u += b.vu * dt; b.v += b.vv * dt; b.vu *= 0.96; b.vv *= 0.96;
      }
    },

    draw(scene, r) {
      const fg = scene && scene.fogGate;
      if (!fg || fg.state === 'gone') return;
      const alive = scene.bossAliveHere || fg.state === 'crossing' || fg.state === 'sealed' || fg.state === 'dissolving';
      if (!alive || fg.alpha <= 0.01) return;
      const G = r.g, t = fg.t, pal = fg.pal, span = fg.span;
      const h = fg.isPortal ? 98 : 82;
      const gapAmt = fg.state === 'crossing'
        ? Math.sin(Math.min(1, fg.crossT / fg.crossDur) * Math.PI)
        : fg.prox * 0.22;
      const gapR = 40 + gapAmt * 56;
      const slices = Math.max(16, Math.min(64, Math.round(span / 24)));
      const sw = span / slices;

      G.save();
      if (fg.orientation === 'v') {
        G.translate(fg.x, fg.y0);
        G.rotate(Math.PI * 0.5);
      } else {
        G.translate(fg.x0, fg.y);
      }
      G.globalAlpha = fg.alpha;

      // 1. Glow atmosferico a terra lungo tutta l'ampiezza della soglia
      const floorGr = G.createLinearGradient(0, -34, 0, 34);
      const midA = 0.26 + 0.09 * Math.sin(t * 2.2);
      floorGr.addColorStop(0, 'rgba(0,0,0,0)');
      floorGr.addColorStop(0.5, `rgba(${pal.mid[0]},${pal.mid[1]},${pal.mid[2]},${midA})`);
      floorGr.addColorStop(1, 'rgba(0,0,0,0)');
      G.fillStyle = floorGr;
      G.fillRect(-10, -30, span + 20, 66);

      // 2. Tre strati di nebbia in movimento, con apertura fluida nel punto di contatto crossU
      const drawLayer = (tile, speed, alphaBase, yOff, layerH, comp) => {
        G.save();
        if (comp) G.globalCompositeOperation = comp;
        for (let i = 0; i < slices; i++) {
          const sx = i * sw, cu = sx + sw * 0.5;
          const uEdge = Math.min(cu / 36, (span - cu) / 36, 1);
          const distGap = Math.abs(cu - fg.crossU);
          const part = gapAmt > 0.02 && distGap < gapR ? Math.pow(1 - distGap / gapR, 1.5) * gapAmt : 0;
          const wave = Math.sin(t * 1.9 + i * 0.55) * 6 + Math.cos(t * 1.2 - i * 0.38) * 4;
          const sliceH = layerH * (0.8 + 0.25 * Math.sin(t * 1.5 + i * 0.7)) * (1 - part * 0.72);
          const tx = ((cu + t * speed) % tile.width + tile.width) % tile.width;
          const tw = Math.min(tile.width - tx, sw + 4);
          G.globalAlpha = fg.alpha * alphaBase * (0.45 + 0.55 * uEdge) * (1 - part * 0.75);
          G.drawImage(tile, tx, 0, Math.max(1, tw), tile.height, sx - 2, -sliceH + yOff + wave - part * 28, sw + 4, sliceH);
        }
        G.restore();
      };

      drawLayer(fg.tileDark, 14, 0.86, 16, h * 0.94, null);
      drawLayer(fg.tileMid, -24, 0.74, 12, h * 0.84, null);
      drawLayer(fg.tileRim, 34, 0.50 + 0.12 * Math.sin(t * 3), 8, h * 0.68, 'lighter');

      // 3. Vene luminose lungo l'intera soglia
      G.save(); G.globalCompositeOperation = 'lighter';
      G.lineCap = 'round';
      const veinSteps = Math.max(24, Math.min(72, Math.round(span / 22)));
      for (let k = 0; k < 2; k++) {
        G.strokeStyle = k === 0 ? pal.glow : pal.speck;
        G.lineWidth = k === 0 ? 3.5 : 1.4;
        G.globalAlpha = fg.alpha * (k === 0 ? 0.36 + 0.14 * Math.sin(t * 2.5) : 0.52);
        G.beginPath();
        for (let i = 0; i <= veinSteps; i++) {
          const frac = i / veinSteps, px = frac * span;
          const distGap = Math.abs(px - fg.crossU);
          const lift = gapAmt > 0.02 && distGap < gapR ? Math.pow(1 - distGap / gapR, 1.5) * gapAmt * 22 : 0;
          const py = Math.sin(t * 2.8 + px * 0.02 + k * 2.1) * 4 - lift;
          if (i === 0) G.moveTo(px, py); else G.lineTo(px, py);
        }
        G.stroke();
      }

      // 4. Particelle sospese e dispersione all'attraversamento
      for (const q of fg.pts) {
        const tw = 0.45 + 0.55 * Math.sin(t * 3.2 + q.ph);
        G.globalAlpha = fg.alpha * q.a * tw;
        G.fillStyle = q.s > 2.4 ? pal.speck : pal.glow;
        G.beginPath(); G.arc(q.u, q.v, q.s, 0, 6.2832); G.fill();
      }
      for (const b of fg.burst) {
        if (!b.on) continue;
        const u = Math.max(0, b.life / b.max);
        G.globalAlpha = u * 0.85;
        G.fillStyle = u > 0.5 ? pal.speck : pal.glow;
        G.beginPath(); G.arc(b.u, b.v, b.s * u, 0, 6.2832); G.fill();
      }
      G.restore();

      // 5. Pilastri di ancoraggio luminosi alle due estremità
      for (const ex of [0, span]) {
        const eg = G.createRadialGradient(ex, -10, 2, ex, -10, 34);
        eg.addColorStop(0, `rgba(${pal.rim[0]},${pal.rim[1]},${pal.rim[2]},${0.36 * fg.alpha})`);
        eg.addColorStop(1, 'rgba(0,0,0,0)');
        G.fillStyle = eg; G.beginPath(); G.arc(ex, -10, 34, 0, 6.2832); G.fill();
      }
      G.restore();
    }
  };
})();
window.FogGateFX = FogGateFX;
