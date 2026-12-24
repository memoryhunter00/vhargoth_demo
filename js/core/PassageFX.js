// Sistema visivo gotico per i collegamenti tra zone e i sigilli di chiusura (modalità Demo).
// Sostituisce le vecchie frecce/scritte flottanti con sigilli a terra, barriere arcane in ferro forgiato
// e stemmi araldici contestuali coerenti con l'estetica nero/cremisi/argento/oro di Vargoth.
(function () {
  function isDemoLocked(ex) {
    return !!(window.DEMO_MODE && ex && ex.demoLocked);
  }

  function themeOf(scene, ex) {
    const id = (ex && ex.to) || '';
    if (ex && ex.theme === 'rose') {
      return { key: 'rose', main: '#d83a5c', accent: '#f0b8c4', glow: '#c4233e', gold: '#e7c982', petal: true };
    }
    if (/^(foresta_pt[12]|ingresso_giardino|via_reale|giardini_centro|labirinto|cupola_di_vetro|stanza_pre_regina_rose)$/.test(id)) {
      return { key: 'rose', main: '#c4233e', accent: '#f2ccd4', glow: '#b01e36', gold: '#e7c982', petal: true };
    }
    if (/^(arena_boss_regina_rose|tut_3)$/.test(id) && scene && scene.Z && scene.Z.bossKey) {
      return { key: 'boss', main: '#d83a5c', accent: '#ffd2dc', glow: '#c4233e', gold: '#e7c982', petal: false };
    }
    if (/^(reame_di_cristallo|via_del_cristallo|ultimo_portale|stanza_portale_uno)$/.test(id)) {
      return { key: 'crystal', main: '#7bc6ff', accent: '#dff2ff', glow: '#4fa4e8', gold: '#e7c982', petal: false };
    }
    return { key: 'ancient', main: '#c9a65e', accent: '#efe4c8', glow: '#b58d3e', gold: '#e7c982', petal: false };
  }

  function orientationOf(scene, ex) {
    if (!scene || !scene.Z || !ex) return 'h';
    if (ex.orient === 'v' || ex.orient === 'h') return ex.orient;
    const dx = Math.min(ex.x, scene.Z.w - ex.x);
    const dy = Math.min(ex.y, scene.Z.h - ex.y);
    return dx < dy ? 'v' : 'h';
  }

  function destMeta(ex) {
    if (!ex) return { title: '', sub: '' };
    const clean = String(ex.label || '').replace(/^(Indietro|Ritorno al|Ritorno alla|Ritorno all['’]|Sentiero Est|Sentiero occidentale)\s*:?\s*/i, '').trim();
    if (ex.subLabel) {
      return { title: ex.label || clean, sub: ex.subLabel };
    }
    const Z = typeof WORLD_ZONES !== 'undefined' ? WORLD_ZONES[ex.to] : null;
    if (Z && Z.name) {
      if (Z.id === 'foresta_pt1') return { title: 'Giardino delle Rose', sub: 'Giardini di Vetro' };
      return { title: Z.name, sub: Z.sub || '' };
    }
    return { title: clean || ex.label || 'Passaggio', sub: '' };
  }

  function hitScreen(scene, ex, mx, my) {
    if (!scene || !ex) return false;
    const cam = scene.cam || { x: 0, y: 0 };
    const sx = mx + cam.x, sy = my + cam.y;
    const rad = Math.max(46, (ex.r || 48) + 8);
    return Math.hypot(sx - ex.x, sy - ex.y) <= rad;
  }

  function focusFactor(scene, ex) {
    const p = scene && scene.player;
    const i = scene && scene.game && scene.game.input;
    const d = p ? Math.hypot(p.x - ex.x, p.y - ex.y) : 9999;
    const near = Math.max(0, Math.min(1, 1 - (d - (ex.r || 48)) / 92));
    const hov = (i && !i.touchMode && i.mouseAim && hitScreen(scene, ex, i.mouse.x, i.mouse.y)) ? 1 : 0;
    return Math.max(near, hov);
  }

  function collideBlocked(scene, x, y, r) {
    let qx = x, qy = y;
    const exits = (scene && scene.exits) || [];
    for (const ex of exits) {
      if (!isDemoLocked(ex)) continue;
      const minD = Math.max(42, (ex.r || 55) * 0.72) + (r || 0);
      const dx = qx - ex.x, dy = qy - ex.y, d = Math.hypot(dx, dy);
      if (d < minD) {
        let nx = d > 0.001 ? dx / d : 0, ny = d > 0.001 ? dy / d : 1;
        // Spinge verso il centro della zona se il punto coincide esattamente col centro del sigillo
        if (d <= 0.001 && scene.Z) {
          const cx = scene.Z.w / 2 - ex.x, cy = scene.Z.h / 2 - ex.y, cd = Math.hypot(cx, cy) || 1;
          nx = cx / cd; ny = cy / cd;
        }
        qx = ex.x + nx * minD;
        qy = ex.y + ny * minD;
      }
    }
    return [qx, qy];
  }

  function drawOpenSigil(scene, r, ex, t, isPortal = false) {
    const G = r.g;
    const th = themeOf(scene, ex);
    const focus = focusFactor(scene, ex);
    const baseR = isPortal ? Math.min(68, ex.r * 0.48) : Math.min(48, Math.max(30, (ex.r || 48) * 0.72));
    const rad = baseR + focus * 7 + Math.sin(t * 2.2 + ex.x * 0.01) * 2;
    const orient = orientationOf(scene, ex);
    const pulse = 0.74 + Math.sin(t * 2.6 + ex.y * 0.01) * 0.16 + focus * 0.25;

    // 1. Alone radiale a terra (proiettato sul piano isometrico)
    G.save();
    G.translate(ex.x, ex.y);
    G.scale(1, 0.56);
    const halo = G.createRadialGradient(0, 0, 2, 0, 0, rad * 1.45);
    halo.addColorStop(0, th.main);
    halo.addColorStop(0.55, th.glow);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    G.globalAlpha = (0.14 + focus * 0.2) * pulse;
    G.globalCompositeOperation = 'screen';
    G.fillStyle = halo;
    G.beginPath(); G.arc(0, 0, rad * 1.45, 0, Math.PI * 2); G.fill();

    // 2. Anello esterno inciso e anello runico controrotante
    G.globalCompositeOperation = 'source-over';
    G.globalAlpha = Math.min(0.95, (0.48 + focus * 0.42) * pulse);
    G.strokeStyle = th.gold;
    G.lineWidth = 1.5 + focus * 0.8;
    G.beginPath(); G.arc(0, 0, rad, 0, Math.PI * 2); G.stroke();

    G.strokeStyle = th.accent;
    G.lineWidth = 1.1;
    G.beginPath(); G.arc(0, 0, rad * 0.72, 0, Math.PI * 2); G.stroke();

    // 4 punte gotiche ruotanti (bussola del passaggio)
    G.save();
    G.rotate(t * (0.42 + focus * 0.25));
    G.fillStyle = th.accent;
    for (let k = 0; k < 4; k++) {
      G.rotate(Math.PI / 2);
      G.beginPath();
      G.moveTo(rad * 0.62, 0);
      G.lineTo(rad * 0.88, -4);
      G.lineTo(rad * 1.12, 0);
      G.lineTo(rad * 0.88, 4);
      G.closePath();
      G.fill();
    }
    G.restore();

    // 3. Sigillo centrale a stella romboidale
    G.save();
    G.rotate(-t * 0.65);
    G.strokeStyle = th.main;
    G.lineWidth = 1.4;
    const s = rad * 0.34;
    G.beginPath();
    G.moveTo(0, -s); G.lineTo(s, 0); G.lineTo(0, s); G.lineTo(-s, 0); G.closePath();
    G.stroke();
    G.fillStyle = th.gold;
    G.beginPath();
    G.moveTo(0, -s * 0.48); G.lineTo(s * 0.48, 0); G.lineTo(0, s * 0.48); G.lineTo(-s * 0.48, 0); G.closePath();
    G.fill();
    G.restore();
    G.restore();

    // 4. Scie verticali o petali cremisi ascendenti (segnale architettonico chiarissimo)
    const moteCount = th.petal ? 8 : (focus > 0.2 ? 6 : 4);
    for (let k = 0; k < moteCount; k++) {
      const spd = 0.28 + (k % 3) * 0.08;
      const ph = (t * spd + k / moteCount) % 1;
      const spread = (orient === 'v' ? 14 : 30) * Math.sin(t * 1.1 + k * 2.1);
      const mx = ex.x + spread;
      const my = ex.y - ph * (38 + focus * 24);
      const ma = (0.35 + focus * 0.42) * Math.sin(ph * Math.PI);
      const col = th.petal ? (k % 2 ? '#ff6f8c' : '#ffe0e6') : (k % 2 ? th.accent : th.gold);
      r.circle(mx, my, th.petal ? 2.1 : 1.45, col, ma, 6);
    }

    // 5. Piccolo faro araldico sospeso sopra la soglia quando il giocatore non è ancora vicinissimo
    const crestY = ex.y - 26 + Math.sin(t * 2.4 + ex.x * 0.02) * 3;
    G.save();
    G.globalAlpha = 0.65 + focus * 0.35;
    G.fillStyle = th.gold;
    G.shadowColor = th.glow;
    G.shadowBlur = 10 + focus * 8;
    const cs = 5.5 + focus * 2.5;
    G.beginPath();
    G.moveTo(ex.x, crestY - cs * 1.3);
    G.lineTo(ex.x + cs, crestY);
    G.lineTo(ex.x, crestY + cs * 1.3);
    G.lineTo(ex.x - cs, crestY);
    G.closePath();
    G.fill();
    G.fillStyle = '#fff5dc';
    G.beginPath(); G.arc(ex.x, crestY, 1.8, 0, Math.PI * 2); G.fill();
    G.restore();
  }

  function drawSealedGate(scene, r, ex, t) {
    const G = r.g;
    const demo = isDemoLocked(ex);
    const orient = orientationOf(scene, ex);
    const focus = focusFactor(scene, ex);
    const halfSpan = Math.max(38, (ex.r || 55) * 0.78);
    const pulse = 0.72 + Math.sin(t * 2.1 + ex.x * 0.01) * 0.18 + focus * 0.2;
    const mainCol = demo ? '#c4233e' : '#b83246';

    G.save();
    // Alone cupo cremisi-ossidiana attorno alla chiusura
    const gx = ex.x, gy = ex.y;
    const gr = G.createRadialGradient(gx, gy - 12, 4, gx, gy - 12, halfSpan * 1.25);
    gr.addColorStop(0, `rgba(170, 22, 46, ${0.28 * pulse})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    G.fillStyle = gr;
    G.beginPath(); G.arc(gx, gy - 12, halfSpan * 1.25, 0, Math.PI * 2); G.fill();

    // Sbarre in ferro scuro forgiato e filamenti cremisi lungo l'arco
    const barCount = 5;
    if (orient === 'h') {
      // Barriera orizzontale (Nord / Sud)
      const x0 = gx - halfSpan, x1 = gx + halfSpan;
      G.fillStyle = 'rgba(12, 6, 12, 0.72)';
      G.fillRect(x0, gy - 48, halfSpan * 2, 52);
      for (let k = 0; k < barCount; k++) {
        const bx = x0 + (x1 - x0) * (k + 0.5) / barCount;
        G.fillStyle = '#201822';
        G.fillRect(bx - 2.5, gy - 54, 5, 60);
        G.fillStyle = 'rgba(216, 222, 232, 0.25)';
        G.fillRect(bx - 1, gy - 54, 1.5, 60);
      }
      // Catene/traverse orizzontali
      for (const ty of [gy - 38, gy - 16, gy + 4]) {
        G.fillStyle = '#1b141c';
        G.fillRect(x0 - 2, ty - 2, halfSpan * 2 + 4, 4);
        G.strokeStyle = `rgba(196, 35, 62, ${0.58 * pulse})`;
        G.lineWidth = 1.2;
        G.beginPath(); G.moveTo(x0, ty); G.lineTo(x1, ty); G.stroke();
      }
    } else {
      // Barriera verticale (Est / Ovest)
      const y0 = gy - halfSpan * 0.85, y1 = gy + halfSpan * 0.85;
      G.fillStyle = 'rgba(12, 6, 12, 0.68)';
      G.fillRect(gx - 12, y0, 24, y1 - y0);
      for (let k = 0; k < barCount; k++) {
        const by = y0 + (y1 - y0) * (k + 0.5) / barCount;
        G.fillStyle = '#201822';
        G.fillRect(gx - 10, by - 2.5, 20, 5);
        G.strokeStyle = `rgba(196, 35, 62, ${0.56 * pulse})`;
        G.lineWidth = 1.1;
        G.beginPath(); G.moveTo(gx - 12, by); G.lineTo(gx + 12, by); G.stroke();
      }
      G.fillStyle = '#1b141c';
      G.fillRect(gx - 2.5, y0 - 4, 5, y1 - y0 + 8);
      G.strokeStyle = 'rgba(216, 222, 232, 0.24)';
      G.lineWidth = 1;
      G.strokeRect(gx - 12, y0, 24, y1 - y0);
    }

    // Sigillo Arcano centrale (doppio rombo cremisi-argento con croce gotica)
    const sy = gy - 18;
    G.shadowColor = mainCol;
    G.shadowBlur = 14 + focus * 8;
    G.fillStyle = '#14060d';
    G.beginPath(); G.moveTo(gx, sy - 16); G.lineTo(gx + 14, sy); G.lineTo(gx, sy + 16); G.lineTo(gx - 14, sy); G.closePath(); G.fill();
    G.strokeStyle = `rgba(255, 110, 134, ${Math.min(1, 0.72 * pulse)})`;
    G.lineWidth = 1.6;
    G.stroke();
    G.strokeStyle = 'rgba(216, 222, 232, 0.65)';
    G.lineWidth = 1;
    G.beginPath(); G.moveTo(gx, sy - 9); G.lineTo(gx, sy + 9); G.moveTo(gx - 7, sy); G.lineTo(gx + 7, sy); G.stroke();
    G.restore();

    // Braci cremisi lente sul sigillo
    for (let k = 0; k < 4; k++) {
      const ph = (t * 0.24 + k * 0.25) % 1;
      const mx = gx + Math.sin(t * 1.4 + k * 2.2) * 14;
      const my = gy - ph * 42;
      r.circle(mx, my, 1.3, '#ff4d6d', 0.45 * Math.sin(ph * Math.PI), 4);
    }
  }

  function drawWorld(scene, r, t) {
    const exits = (scene && scene.exits) || [];
    for (const ex of exits) {
      const unlocked = typeof scene.exitUnlocked === 'function' ? scene.exitUnlocked(ex) : true;
      const lockedShortcut = ex.shortcutId && !(scene.game.shortcuts && scene.game.shortcuts.has(ex.shortcutId));
      if (!unlocked || lockedShortcut) drawSealedGate(scene, r, ex, t);
      else drawOpenSigil(scene, r, ex, t, false);
    }
    if (scene && scene.portal) {
      const pOpen = typeof scene.exitUnlocked === 'function' ? scene.exitUnlocked(scene.portal) : true;
      if (pOpen) drawOpenSigil(scene, r, scene.portal, t, true);
      else drawSealedGate(scene, r, scene.portal, t);
    }
  }

  function drawLights(scene, r, t) {
    const exits = (scene && scene.exits) || [];
    for (const ex of exits) {
      const unlocked = typeof scene.exitUnlocked === 'function' ? scene.exitUnlocked(ex) : true;
      const lockedShortcut = ex.shortcutId && !(scene.game.shortcuts && scene.game.shortcuts.has(ex.shortcutId));
      if (!unlocked || lockedShortcut) {
        r.light(ex.x, ex.y - 12, 108 + Math.sin(t * 2.5 + ex.x) * 10, '#c4233e', 0.2);
      } else {
        const th = themeOf(scene, ex);
        r.light(ex.x, ex.y - 8, (th.key === 'rose' ? 175 : 130) + Math.sin(t * 2.8 + ex.y) * 10, th.glow, th.key === 'rose' ? 0.3 : 0.18);
      }
    }
  }

  function drawPlaque(scene, r, ex, t, isPortal = false) {
    const p = scene.player, g = scene.game, ui = window.GothicUI;
    const S = ui ? ui.SERIF : 'Georgia, serif';
    const nearDist = isPortal ? ex.r : (ex.r + 24);
    const near = Math.hypot(p.x - ex.x, p.y - ex.y) < nearDist;
    const hov = !g.input.touchMode && g.input.mouseAim && hitScreen(scene, ex, g.input.mouse.x, g.input.mouse.y);
    if (!near && !hov) return;

    const demoLocked = isDemoLocked(ex);
    const unlocked = typeof scene.exitUnlocked === 'function' ? scene.exitUnlocked(ex) : true;
    const lockedShortcut = ex.shortcutId && !(g.shortcuts && g.shortcuts.has(ex.shortcutId));
    const th = themeOf(scene, ex);
    const meta = destMeta(ex);
    const G = r.g;

    const sc = r.toScreen(ex.x, ex.y - (orientationOf(scene, ex) === 'h' ? 54 : 58));
    const cx = Math.max(138, Math.min(U.W - 138, sc.x));
    const cy = Math.max(66, Math.min(U.H - 96, sc.y));

    const accent = demoLocked || !unlocked || lockedShortcut ? '#c4233e' : th.main;
    const title = meta.title.toUpperCase();
    const sub = demoLocked ? 'Oltre i confini della Demo'
      : lockedShortcut ? 'Chiuso da questo lato'
        : !unlocked ? (ex.reqBosses ? 'Richiede i 4 Signori' : 'Sigillato finché il Boss vive')
          : meta.sub;
    const act = demoLocked || !unlocked || lockedShortcut
      ? 'PASSAGGIO SIGILLATO'
      : near
        ? (g.input.touchMode ? 'TOCCA PER ENTRARE' : `[${g.input.prompt('interact')}] ATTRAVERSA`)
        : 'CLICCA PER AVVICINARTI';

    G.save();
    G.font = `400 12.5px ${S}`;
    const tw = Math.max(G.measureText(title).width, sub ? G.measureText(sub).width * 0.85 : 0, 140);
    const pw = Math.min(310, Math.max(198, tw + 46));
    const ph = sub ? 52 : 38;
    const px = cx - pw / 2, py = cy - ph / 2;

    const bg = G.createLinearGradient(px, py, px + pw, py);
    bg.addColorStop(0, 'rgba(6, 4, 10, 0.25)');
    bg.addColorStop(0.14, 'rgba(13, 8, 17, 0.94)');
    bg.addColorStop(0.86, 'rgba(13, 8, 17, 0.94)');
    bg.addColorStop(1, 'rgba(6, 4, 10, 0.25)');
    G.fillStyle = bg;
    G.fillRect(px, py, pw, ph);

    if (ui) {
      ui.divider(r, cx, py + 1, pw * 0.44, accent, 0.85);
      ui.divider(r, cx, py + ph - 1, pw * 0.44, accent, 0.85);
    } else {
      G.strokeStyle = accent; G.strokeRect(px, py, pw, ph);
    }

    // Fregio sinistro/destro a rombo
    G.fillStyle = accent;
    G.beginPath(); G.moveTo(px + 9, cy); G.lineTo(px + 13, cy - 4); G.lineTo(px + 17, cy); G.lineTo(px + 13, cy + 4); G.closePath(); G.fill();
    G.beginPath(); G.moveTo(px + pw - 9, cy); G.lineTo(px + pw - 13, cy - 4); G.lineTo(px + pw - 17, cy); G.lineTo(px + pw - 13, cy + 4); G.closePath(); G.fill();

    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.font = `400 12.2px ${S}`;
    G.fillStyle = demoLocked || !unlocked ? '#f0bfc8' : '#f2ead8';
    G.shadowColor = accent; G.shadowBlur = 10;
    G.fillText(title, cx, py + (sub ? 16 : 14));
    G.shadowBlur = 0;

    if (sub) {
      G.font = `italic 9.8px ${S}`;
      G.fillStyle = demoLocked ? '#ff8fa3' : th.gold;
      G.fillText(sub, cx, py + 31);
    }

    G.font = 'bold 8.5px monospace';
    G.fillStyle = demoLocked || !unlocked ? '#d07a88' : (near ? '#e7c982' : '#cfd5e0');
    G.fillText(act, cx, py + ph - 8);
    G.restore();
  }

  function drawOverlay(scene, r, t) {
    if (!scene) return;
    if (scene.portal) drawPlaque(scene, r, scene.portal, t, true);
    for (const ex of (scene.exits || [])) {
      drawPlaque(scene, r, ex, t, false);
    }
  }

  window.PassageFX = {
    isDemoLocked, themeOf, destMeta, orientationOf, hitScreen,
    collideBlocked, drawWorld, drawLights, drawOverlay
  };
})();
