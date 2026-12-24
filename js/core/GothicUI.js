// Libreria grafica gotica centralizzata per Vargoth (nero ossidiana, cremisi profondo, argento antico e oro sobrio).
// Mantiene leggibilità elevata, dimensioni compatte e coerenza artistica in tutte le interfacce di gioco.
const GothicUI = {
  PAL: {
    bgTop: '#160d18',
    bgBot: '#050308',
    panelSolid: 'rgba(10, 7, 13, 0.95)',
    borderOuter: 'rgba(202, 208, 220, 0.46)',
    borderInner: 'rgba(176, 40, 62, 0.38)',
    silver: '#d8dee8',
    ivory: '#efe7d6',
    muted: '#9b95a3',
    crimson: '#c4233e',
    crimsonSoft: '#ff5d7a',
    crimsonDark: '#5b1020',
    gold: '#e7c982',
    goldBright: '#fff0bd',
    pure: '#f2ead0',
    pureGlow: '#e7d294'
  },

  SERIF: '"Trajan Pro", "Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif',

  corner(G, x, y, dx, dy, sz, col) {
    G.beginPath();
    G.moveTo(x, y + dy * sz);
    G.lineTo(x, y);
    G.lineTo(x + dx * sz, y);
    G.stroke();
    // Contro-linea metallica interna sottile
    G.save();
    G.globalAlpha *= 0.52;
    G.lineWidth = 0.9;
    G.beginPath();
    G.moveTo(x + dx * 4, y + dy * Math.max(6, sz * 0.62));
    G.lineTo(x + dx * 4, y + dy * 4);
    G.lineTo(x + dx * Math.max(6, sz * 0.62), y + dy * 4);
    G.stroke();
    G.restore();
    // Gemma/rivetto romboidale angolare
    G.fillStyle = col;
    G.beginPath();
    G.moveTo(x + dx * 2, y);
    G.lineTo(x + dx * 5.2, y + dy * 3.2);
    G.lineTo(x + dx * 2, y + dy * 6.4);
    G.lineTo(x - dx * 1.2, y + dy * 3.2);
    G.closePath();
    G.fill();
  },

  // Transizione fluida di apertura modale (scale 0.975 -> 1.0 + fade alpha)
  modalOpen(r, progress, fn) {
    const p = U.clamp(progress == null ? 1 : progress, 0, 1);
    const e = 1 - Math.pow(1 - p, 3);
    const G = r.g;
    if (e >= 0.999) { fn(); return; }
    const sc = 0.975 + 0.025 * e;
    G.save();
    G.globalAlpha *= e;
    G.translate(480, 270);
    G.scale(sc, sc);
    G.translate(-480, -270);
    fn();
    G.restore();
  },

  // Pannello gotico con bevel in pietra/metallo, doppio bordo, incisioni d'angolo e sigilli centrali
  panel(r, x, y, w, h, o = {}) {
    const G = r.g, P = this.PAL, a = o.alpha ?? 1;
    const accent = o.accent || P.crimson;
    G.save();
    G.globalAlpha = a;
    if (o.shadow !== false) {
      G.shadowColor = 'rgba(0,0,0,0.88)';
      G.shadowBlur = 32;
      G.shadowOffsetY = 9;
    }
    const bg = G.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, o.top || 'rgba(24, 14, 26, 0.97)');
    bg.addColorStop(0.5, o.mid || 'rgba(11, 7, 15, 0.97)');
    bg.addColorStop(1, o.bot || 'rgba(5, 3, 8, 0.98)');
    G.fillStyle = bg;
    G.fillRect(x, y, w, h);
    G.shadowBlur = 0; G.shadowOffsetY = 0;

    // Bevel superiore metallico sottile e ombra incassata inferiore
    const topSheen = G.createLinearGradient(x, y, x, y + Math.min(28, h * 0.25));
    topSheen.addColorStop(0, 'rgba(255, 248, 232, 0.075)');
    topSheen.addColorStop(1, 'rgba(255, 248, 232, 0)');
    G.fillStyle = topSheen;
    G.fillRect(x + 1, y + 1, w - 2, Math.min(28, h * 0.25));

    const botShade = G.createLinearGradient(x, y + h - 18, x, y + h);
    botShade.addColorStop(0, 'rgba(0,0,0,0)');
    botShade.addColorStop(1, 'rgba(0,0,0,0.42)');
    G.fillStyle = botShade;
    G.fillRect(x + 1, y + h - 18, w - 2, 17);

    // Bordo esterno argento antico
    G.strokeStyle = o.border || P.borderOuter;
    G.lineWidth = 1.6;
    G.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    // Cornice interna sottile cremisi/tema
    G.strokeStyle = accent;
    G.globalAlpha = a * 0.48;
    G.lineWidth = 1;
    G.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);

    // Fregi angolari gotici con doppia incisione
    G.globalAlpha = a * 0.95;
    G.strokeStyle = o.cornerColor || P.silver;
    G.lineWidth = 1.75;
    const cs = o.cornerSize || 15;
    this.corner(G, x, y, 1, 1, cs, accent);
    this.corner(G, x + w, y, -1, 1, cs, accent);
    this.corner(G, x, y + h, 1, -1, cs, accent);
    this.corner(G, x + w, y + h, -1, -1, cs, accent);

    // Sigillo centrale sui bordi superiore e inferiore
    const mx = x + w / 2;
    for (const py of [y + 0.5, y + h - 0.5]) {
      G.fillStyle = accent;
      G.beginPath();
      G.moveTo(mx, py - 4.5); G.lineTo(mx + 6.5, py); G.lineTo(mx, py + 4.5); G.lineTo(mx - 6.5, py);
      G.closePath(); G.fill();
      G.strokeStyle = P.ivory; G.lineWidth = 0.85; G.stroke();
    }
    G.restore();
  },

  divider(r, cx, y, halfW, color = '#c4233e', alpha = 0.72) {
    const G = r.g;
    G.save();
    G.globalAlpha = alpha;
    const lg = G.createLinearGradient(cx - halfW, y, cx + halfW, y);
    lg.addColorStop(0, 'rgba(216,222,232,0)');
    lg.addColorStop(0.24, color);
    lg.addColorStop(0.5, '#efe7d6');
    lg.addColorStop(0.76, color);
    lg.addColorStop(1, 'rgba(216,222,232,0)');
    G.fillStyle = lg;
    G.fillRect(cx - halfW, y - 0.75, halfW * 2, 1.5);
    G.fillStyle = color;
    G.beginPath(); G.moveTo(cx, y - 4); G.lineTo(cx + 5, y); G.lineTo(cx, y + 4); G.lineTo(cx - 5, y); G.closePath(); G.fill();
    G.fillStyle = '#efe7d6';
    G.beginPath(); G.moveTo(cx, y - 2); G.lineTo(cx + 2.5, y); G.lineTo(cx, y + 2); G.lineTo(cx - 2.5, y); G.closePath(); G.fill();
    G.restore();
  },

  header(r, x, y, w, title, subtitle = '', accent = '#c4233e') {
    const G = r.g, cx = x + w / 2;
    G.save();
    G.font = `400 20px ${this.SERIF}`;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillStyle = '#18050b';
    G.fillText(title, cx, y + 21.5);
    G.fillStyle = this.PAL.ivory;
    G.shadowColor = accent; G.shadowBlur = 14;
    G.fillText(title, cx, y + 20);
    G.shadowBlur = 0;
    if (subtitle) {
      G.font = `400 10.2px ${this.SERIF}`;
      G.fillStyle = this.PAL.silver;
      G.fillText(subtitle.toUpperCase(), cx, y + 38);
    }
    G.restore();
    this.divider(r, cx, y + (subtitle ? 48 : 34), Math.min(w * 0.42, 268), accent, 0.8);
  },

  tab(r, x, y, w, h, label, active, accent = '#c4233e') {
    const G = r.g;
    G.save();
    if (active) {
      const bg = G.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, 'rgba(138, 28, 48, 0.46)');
      bg.addColorStop(0.55, 'rgba(42, 16, 30, 0.78)');
      bg.addColorStop(1, 'rgba(18, 9, 18, 0.94)');
      G.fillStyle = bg;
    } else {
      G.fillStyle = 'rgba(15, 10, 19, 0.72)';
    }
    G.fillRect(x, y, w, h);
    if (active) {
      G.fillStyle = 'rgba(255,248,232,0.08)';
      G.fillRect(x + 1, y + 1, w - 2, Math.max(4, h * 0.35));
    }
    G.strokeStyle = active ? 'rgba(235, 225, 205, 0.68)' : 'rgba(160, 168, 184, 0.22)';
    G.lineWidth = active ? 1.2 : 1;
    G.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (active) {
      G.fillStyle = accent;
      G.fillRect(x + 2, y + h - 2.5, w - 4, 2.5);
    }
    G.font = `${active ? '600' : '400'} 11.6px ${this.SERIF}`;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillStyle = active ? this.PAL.ivory : this.PAL.muted;
    G.fillText((active ? '◈ ' : '') + label + (active ? ' ◈' : ''), x + w / 2, y + h / 2 + 1);
    G.restore();
  },

  row(r, x, y, w, h, selected, accent = '#c4233e') {
    const G = r.g;
    G.save();
    if (selected) {
      const bg = G.createLinearGradient(x, y, x + w, y);
      bg.addColorStop(0, 'rgba(196, 35, 62, 0.30)');
      bg.addColorStop(0.55, 'rgba(54, 24, 42, 0.58)');
      bg.addColorStop(1, 'rgba(18, 11, 20, 0.38)');
      G.fillStyle = bg;
      G.fillRect(x, y, w, h);
      G.fillStyle = 'rgba(255,248,232,0.06)';
      G.fillRect(x + 1, y + 1, w - 2, Math.max(4, h * 0.28));
      G.fillStyle = accent;
      G.fillRect(x, y, 3.5, h);
      G.strokeStyle = 'rgba(231, 201, 130, 0.56)';
      G.lineWidth = 1.1;
      G.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      // Piccola gemma sul lato sinistro della selezione
      G.fillStyle = this.PAL.ivory;
      G.beginPath();
      G.moveTo(x + 3.5, y + h / 2 - 3);
      G.lineTo(x + 6.5, y + h / 2);
      G.lineTo(x + 3.5, y + h / 2 + 3);
      G.lineTo(x + 0.5, y + h / 2);
      G.closePath();
      G.fill();
    } else {
      G.fillStyle = 'rgba(14, 10, 18, 0.62)';
      G.fillRect(x, y, w, h);
      G.strokeStyle = 'rgba(180, 188, 204, 0.14)';
      G.lineWidth = 1;
      G.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
    G.restore();
  },

  button(r, x, y, w, h, label, selected = false, variant = 'crimson') {
    const G = r.g;
    const cols = {
      crimson: selected ? ['#82162b', '#3d0b16', '#ff9db0'] : ['#34131d', '#18090f', '#cbbbc1'],
      gold: selected ? ['#735822', '#33250c', '#fff0bd'] : ['#2d2210', '#161007', '#d8c28a'],
      neutral: selected ? ['#383d4a', '#1a1c24', '#f2f4f8'] : ['#1b1822', '#0f0c14', '#b8beca'],
      pure: selected ? ['#60583c', '#2b271b', '#fff5cc'] : ['#272419', '#14120c', '#e5dab5']
    }[variant] || ['#32131c', '#18090f', '#e8ecf2'];
    G.save();
    const bg = G.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, cols[0]); bg.addColorStop(1, cols[1]);
    G.fillStyle = bg;
    G.fillRect(x, y, w, h);
    G.fillStyle = 'rgba(255,255,255,0.06)';
    G.fillRect(x + 1, y + 1, w - 2, Math.max(3, h * 0.34));
    G.strokeStyle = selected ? cols[2] : 'rgba(180, 188, 204, 0.36)';
    G.lineWidth = selected ? 1.5 : 1;
    G.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (selected) {
      G.shadowColor = cols[2]; G.shadowBlur = 10;
      G.strokeStyle = 'rgba(255,246,224,0.45)';
      G.lineWidth = 0.85;
      G.strokeRect(x + 3, y + 3, w - 6, h - 6);
      G.shadowBlur = 0;
    }
    G.font = `${selected ? '600' : '400'} 11.6px ${this.SERIF}`;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillStyle = selected ? '#ffffff' : cols[2];
    G.fillText(selected && w >= 120 ? `◈ ${label} ◈` : label, x + w / 2, y + h / 2 + 1);
    G.restore();
  },

  badge(r, x, y, text, color = '#e7c982', align = 'left') {
    const G = r.g;
    G.save();
    G.font = 'bold 9.2px monospace';
    const tw = G.measureText(text).width + 11;
    const bx = align === 'right' ? x - tw : align === 'center' ? x - tw / 2 : x;
    G.fillStyle = 'rgba(9, 6, 12, 0.9)';
    G.fillRect(bx, y - 8, tw, 15);
    G.strokeStyle = color;
    G.lineWidth = 1;
    G.strokeRect(bx + 0.5, y - 7.5, tw - 1, 14);
    G.fillStyle = color;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillText(text, bx + tw / 2, y);
    G.restore();
  },

  // Barra gotica incisa con cornice metallica, scia danno (lag), riflesso interno e tacche graduate
  bar(r, x, y, w, h, ratio, c0, c1 = null, o = {}) {
    const G = r.g, p = U.clamp(ratio, 0, 1);
    const lag = o.lag != null ? U.clamp(o.lag, p, 1) : p;
    G.save();
    G.fillStyle = 'rgba(4, 2, 7, 0.9)';
    G.fillRect(x, y, w, h);
    if (lag > p + 0.002) {
      G.fillStyle = o.lagColor || 'rgba(244, 224, 178, 0.76)';
      G.fillRect(x + 1, y + 1, Math.max(1, (w - 2) * lag), h - 2);
    }
    if (p > 0) {
      const gr = G.createLinearGradient(x, y, x + w * p, y);
      gr.addColorStop(0, c0);
      gr.addColorStop(1, c1 || c0);
      G.fillStyle = gr;
      G.fillRect(x + 1, y + 1, Math.max(1, (w - 2) * p), h - 2);
      // Riflesso superiore metallico + ombra inferiore
      G.fillStyle = 'rgba(255,255,255,0.22)';
      G.fillRect(x + 1, y + 1, Math.max(1, (w - 2) * p), Math.max(1, (h - 2) * 0.34));
      G.fillStyle = 'rgba(0,0,0,0.26)';
      G.fillRect(x + 1, y + h - Math.max(1.5, (h - 2) * 0.25) - 1, Math.max(1, (w - 2) * p), Math.max(1.5, (h - 2) * 0.25));
    }
    // Tacche incise discrete sulle barre principali o dei boss
    if ((o.ticks || (o.ornaments && w >= 180)) && h >= 10) {
      G.fillStyle = 'rgba(235, 225, 210, 0.16)';
      for (const f of [0.25, 0.5, 0.75]) {
        const tx = Math.round(x + w * f);
        G.fillRect(tx, y + 2, 1, h - 4);
      }
    }
    G.strokeStyle = o.border || 'rgba(204, 210, 220, 0.62)';
    G.lineWidth = 1;
    G.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (o.ornaments) {
      const ornCol = o.ornColor || '#d8dee8';
      const cy = y + h / 2, tip = Math.min(8, h * 0.56);
      G.fillStyle = ornCol;
      G.beginPath(); G.moveTo(x - tip, cy); G.lineTo(x, cy - 4.8); G.lineTo(x + 3.5, cy); G.lineTo(x, cy + 4.8); G.closePath(); G.fill();
      G.beginPath(); G.moveTo(x + w + tip, cy); G.lineTo(x + w, cy - 4.8); G.lineTo(x + w - 3.5, cy); G.lineTo(x + w, cy + 4.8); G.closePath(); G.fill();
      G.fillStyle = '#fff5d8';
      G.fillRect(x - 1, cy - 1, 2, 2);
      G.fillRect(x + w - 1, cy - 1, 2, 2);
    }
    G.restore();
  },

  // Barra vita gotica miniaturizzata per nemici comuni (con marcatore di aggancio)
  enemyBar(r, x, y, w, h, ratio, color = '#e0314b', locked = false) {
    const G = r.g, p = U.clamp(ratio, 0, 1);
    G.save();
    G.fillStyle = 'rgba(5, 3, 8, 0.88)';
    G.fillRect(x - 1, y - 1, w + 2, h + 2);
    if (p > 0) {
      G.fillStyle = color;
      G.fillRect(x, y, Math.max(1, w * p), h);
      G.fillStyle = 'rgba(255,255,255,0.25)';
      G.fillRect(x, y, Math.max(1, w * p), 1);
    }
    G.strokeStyle = locked ? 'rgba(231, 201, 130, 0.92)' : 'rgba(204, 210, 220, 0.45)';
    G.lineWidth = locked ? 1.15 : 0.85;
    G.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
    if (locked) {
      const mx = x + w / 2;
      G.fillStyle = '#e7c982';
      G.beginPath(); G.moveTo(mx, y - 7); G.lineTo(mx + 3.5, y - 3.5); G.lineTo(mx, y); G.lineTo(mx - 3.5, y - 3.5); G.closePath(); G.fill();
    }
    G.restore();
  },

  // Slot compatto per abilità / fiaschetta con angoli metallici, glow interno, cooldown e badge tasto
  abilitySlot(r, x, y, sz, icon, countText, keyText, ready, cdRatio = 0, accent = '#c4233e') {
    const G = r.g;
    G.save();
    const bg = G.createLinearGradient(x, y, x, y + sz);
    bg.addColorStop(0, ready ? 'rgba(38, 16, 26, 0.92)' : 'rgba(11, 7, 13, 0.88)');
    bg.addColorStop(1, 'rgba(5, 3, 8, 0.96)');
    G.fillStyle = bg;
    G.fillRect(x, y, sz, sz);
    if (ready) {
      const rg = G.createRadialGradient(x + sz / 2, y + sz / 2, 1, x + sz / 2, y + sz / 2, sz * 0.65);
      rg.addColorStop(0, 'rgba(231, 201, 130, 0.14)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      G.fillStyle = rg;
      G.fillRect(x + 1, y + 1, sz - 2, sz - 2);
    }
    if (!ready && cdRatio > 0) {
      const ch = Math.max(1, sz * U.clamp(cdRatio, 0, 1));
      G.fillStyle = 'rgba(0, 0, 0, 0.66)';
      G.fillRect(x + 1, y + sz - ch, sz - 2, ch - 1);
    }
    G.strokeStyle = ready ? accent : 'rgba(160, 166, 180, 0.28)';
    G.lineWidth = ready ? 1.35 : 1;
    G.strokeRect(x + 0.5, y + 0.5, sz - 1, sz - 1);
    // Micro tacche angolari argentate
    G.fillStyle = ready ? 'rgba(239, 231, 214, 0.78)' : 'rgba(150,150,165,0.32)';
    G.fillRect(x, y, 3, 1); G.fillRect(x, y, 1, 3);
    G.fillRect(x + sz - 3, y, 3, 1); G.fillRect(x + sz - 1, y, 1, 3);
    G.fillRect(x + sz * 0.5 - 1.5, y - 1.5, 3, 3);
    G.font = `400 ${Math.round(sz * 0.46)}px ${this.SERIF}`;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillStyle = ready ? '#efe7d6' : '#6c6674';
    G.fillText(icon, x + sz / 2, y + sz / 2 - 1);
    if (countText) {
      G.font = 'bold 9.5px monospace';
      G.textAlign = 'right'; G.textBaseline = 'bottom';
      G.fillStyle = ready ? '#e7c982' : '#968f9e';
      G.fillText(countText, x + sz - 2.5, y + sz - 1.5);
    }
    if (keyText) {
      G.fillStyle = 'rgba(7,4,11,0.94)';
      G.fillRect(x + 1, y + sz - 11, Math.min(sz - 2, 16), 10);
      G.font = 'bold 7.5px monospace';
      G.textAlign = 'left'; G.textBaseline = 'bottom';
      G.fillStyle = ready ? '#cfd5e0' : '#706a78';
      G.fillText(keyText.slice(0, 2), x + 2.5, y + sz - 1.5);
    }
    G.restore();
  },

  // Pillola compatta per stati/buff attivi nell'HUD
  statusPip(r, x, y, icon, label, color = '#e7c982') {
    const G = r.g;
    G.save();
    G.font = 'bold 8.4px monospace';
    const txt = `${icon} ${label}`;
    const pw = G.measureText(txt).width + 12, ph = 15;
    G.fillStyle = 'rgba(10, 6, 14, 0.84)';
    G.fillRect(x, y, pw, ph);
    G.strokeStyle = color;
    G.globalAlpha = 0.72;
    G.lineWidth = 0.9;
    G.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
    G.globalAlpha = 1;
    G.fillStyle = color;
    G.textAlign = 'left'; G.textBaseline = 'middle';
    G.fillText(txt, x + 6, y + ph / 2 + 0.5);
    G.restore();
    return pw;
  },

  // Banner monumentale stile Souls per sconfitta del boss / prova superata
  bossVictoryBanner(r, title, subtitle = '', alpha = 1, color = '#e7c982') {
    const G = r.g;
    const a = U.clamp(alpha, 0, 1);
    if (a <= 0.01) return;
    const bandH = subtitle ? 116 : 92;
    G.save();
    G.globalAlpha = a;
    const band = G.createLinearGradient(0, 250 - bandH / 2, 0, 250 + bandH / 2);
    band.addColorStop(0, 'rgba(0,0,0,0)');
    band.addColorStop(0.28, 'rgba(6,3,9,0.78)');
    band.addColorStop(0.5, 'rgba(14,7,18,0.92)');
    band.addColorStop(0.72, 'rgba(6,3,9,0.78)');
    band.addColorStop(1, 'rgba(0,0,0,0)');
    G.fillStyle = band;
    G.fillRect(0, 250 - bandH / 2, U.W, bandH);
    this.divider(r, 480, 250 - bandH * 0.34, 270 * a, color, 0.82 * a);
    this.divider(r, 480, 250 + bandH * 0.34, 270 * a, color, 0.82 * a);
    G.font = `400 36px ${this.SERIF}`;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillStyle = color;
    G.shadowColor = color; G.shadowBlur = 22;
    G.fillText(title.toUpperCase(), 480, subtitle ? 244 : 250);
    G.shadowBlur = 0;
    if (subtitle) {
      G.font = `italic 12px ${this.SERIF}`;
      G.fillStyle = '#d8d0c4';
      G.fillText(subtitle, 480, 274);
    }
    G.restore();
  },

  // Metadata visiva delle categorie inventario
  categoryMeta(it) {
    if (!it) return { tag: 'OGG', col: '#cfd5e0' };
    if (it.slot === 'weapon' || it.weapon) return { tag: 'ARMA', col: '#ff8fa3' };
    if (it.slot === 'armor') return { tag: 'ARM', col: '#90caf9' };
    if (it.slot === 'ring') return { tag: 'ANL', col: '#e7c982' };
    if (/Reliquia/i.test(it.sub || '')) return { tag: 'REL', col: '#ffd54f' };
    return { tag: 'OGG', col: '#b9e3c6' };
  },

  // Flash di conferma breve su equipaggiamento o potenziamento
  pulseFlash(r, x, y, w, h, tLeft, col = '#e7c982') {
    if (tLeft <= 0) return;
    const G = r.g, u = U.clamp(tLeft / 0.5, 0, 1);
    G.save();
    G.strokeStyle = col; G.lineWidth = 2.5; G.globalAlpha = u * 0.85;
    G.shadowColor = col; G.shadowBlur = 18;
    G.strokeRect(x + 2, y + 2, w - 4, h - 4);
    G.fillStyle = col; G.globalAlpha = u * 0.10;
    G.fillRect(x, y, w, h);
    G.restore();
  },

  // Prompt contestuale nel mondo: nastro gotico elegante con tasto incorniciato e punte a rombo
  promptPill(r, x, y, label, color = '#efe7d6') {
    const G = r.g;
    G.save();
    G.font = `400 11.5px ${this.SERIF}`;
    const tw = G.measureText(label).width;
    const pw = Math.max(104, tw + 30), ph = 23;
    const px = x - pw / 2, py = y - ph / 2;
    const bg = G.createLinearGradient(px, py, px + pw, py);
    bg.addColorStop(0, 'rgba(6,4,10,0.08)');
    bg.addColorStop(0.16, 'rgba(11,7,15,0.9)');
    bg.addColorStop(0.84, 'rgba(11,7,15,0.9)');
    bg.addColorStop(1, 'rgba(6,4,10,0.08)');
    G.fillStyle = bg;
    G.fillRect(px, py, pw, ph);
    G.strokeStyle = 'rgba(216,222,232,0.44)';
    G.lineWidth = 1;
    G.beginPath(); G.moveTo(px + 12, py + 0.5); G.lineTo(px + pw - 12, py + 0.5); G.moveTo(px + 12, py + ph - 0.5); G.lineTo(px + pw - 12, py + ph - 0.5); G.stroke();
    G.fillStyle = '#c4233e';
    G.beginPath(); G.moveTo(px + 7, y); G.lineTo(px + 10, y - 3); G.lineTo(px + 13, y); G.lineTo(px + 10, y + 3); G.closePath(); G.fill();
    G.beginPath(); G.moveTo(px + pw - 7, y); G.lineTo(px + pw - 10, y - 3); G.lineTo(px + pw - 13, y); G.lineTo(px + pw - 10, y + 3); G.closePath(); G.fill();
    G.fillStyle = color;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillText(label, x, y + 1);
    G.restore();
  },

  toastBanner(r, text, alpha = 1, yPos = 442) {
    const G = r.g;
    const w = 620, h = 40, x = 480 - w / 2, y = yPos;
    G.save();
    G.globalAlpha = alpha;
    const bg = G.createLinearGradient(x, y, x + w, y);
    bg.addColorStop(0, 'rgba(6,4,9,0)');
    bg.addColorStop(0.14, 'rgba(14,8,18,0.94)');
    bg.addColorStop(0.86, 'rgba(14,8,18,0.94)');
    bg.addColorStop(1, 'rgba(6,4,9,0)');
    G.fillStyle = bg; G.fillRect(x, y, w, h);
    this.divider(r, 480, y + 1, 258, '#c4233e', alpha * 0.78);
    this.divider(r, 480, y + h - 1, 258, '#c4233e', alpha * 0.78);
    G.font = `400 12px ${this.SERIF}`;
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.fillStyle = '#efe7d6';
    G.fillText(`◈ ${text} ◈`, 480, y + h / 2 + 1);
    G.restore();
  }
};
window.GothicUI = GothicUI;
