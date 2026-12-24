// Sequenza cinematografica in 4 fasi del Risveglio dell'Altare del Vincolo (Monumento del Vincolo, Santuario)
// e illuminazione persistente sacra in oro antico, argento e luce bianca calda.
// Non altera sprite originali, collisioni, checkpoint o teletrasporti.
(function () {
  const DURATION = 8.4;
  const PHASE1_END = 2.6; // Preparazione: 0.0 -> 2.6s (incisioni si accendono, energia converge)
  const WAVE_DUR = 2.8;   // Espansione onda primaria e trasformazione radiale del fondale
  const BG_DUR = 4.2;     // Trasformazione completa verso santuario_vivo.jpg
  const SKIP_AFTER = 5.2;

  const _sprites = {};
  function glowSpr(key, r, g, b) {
    if (_sprites[key]) return _sprites[key];
    if (typeof document === 'undefined' || !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    if (!x) return null;
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},0.96)`);
    gr.addColorStop(0.28, `rgba(${r},${g},${b},0.46)`);
    gr.addColorStop(0.62, `rgba(${r},${g},${b},0.12)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return (_sprites[key] = c);
  }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(t, a, b) {
    const u = clamp01((t - a) / Math.max(1e-5, b - a));
    return u * u * (3 - 2 * u);
  }
  function easeOutCubic(u) { const k = 1 - clamp01(u); return 1 - k * k * k; }
  function easeInOut(u) { u = clamp01(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }

  const bgStateObj = { img: null, ready: false, loading: false };

  function preload() {
    if (bgStateObj.ready || bgStateObj.loading || typeof Image === 'undefined') return bgStateObj.ready ? bgStateObj.img : null;
    bgStateObj.loading = true;
    const im = new Image();
    im.onload = () => { bgStateObj.img = im; bgStateObj.ready = true; bgStateObj.loading = false; };
    im.onerror = () => { bgStateObj.loading = false; };
    im.src = 'assets/backgrounds/santuario_vivo.jpg';
    return null;
  }

  function getVividImg() {
    if (bgStateObj.ready && bgStateObj.img) return bgStateObj.img;
    if (typeof Assets !== 'undefined' && Assets.img && Assets.img('bg_santuario_vivo')) return Assets.img('bg_santuario_vivo');
    return null;
  }

  function bgState(scene) {
    if (!scene || scene.zoneId !== 'santuario') return { alpha: 0, radius: 0 };
    if (scene.game && scene.game.crystalAwake) return { alpha: 1, radius: 9999 };
    const a = scene.awaken;
    if (a && a.t >= PHASE1_END) {
      const u = clamp01((a.t - PHASE1_END) / BG_DUR);
      return { alpha: smooth(u, 0, 1), radius: 60 + easeOutCubic(u) * 1220 };
    }
    return { alpha: 0, radius: 0 };
  }

  function drawVividBg(scene, G, kx, ky) {
    const st = bgState(scene);
    if (st.alpha <= 0.003) return;
    const img = getVividImg();
    if (!img) { preload(); return; }
    const vkx = img.width / scene.Z.w, vky = img.height / scene.Z.h;
    const cx = scene.cam.x, cy = scene.cam.y;
    if (st.alpha >= 0.995 && st.radius >= 2000) {
      G.drawImage(img, cx * vkx, cy * vky, U.W * vkx, U.H * vky, cx, cy, U.W, U.H);
      return;
    }
    const sh = scene.shrine || { x: scene.Z.w / 2, y: scene.Z.h / 2 };
    G.save();
    G.beginPath();
    G.ellipse(sh.x, sh.y, st.radius, st.radius * 0.88, 0, 0, Math.PI * 2);
    if (typeof G.clip === 'function') G.clip();
    G.globalAlpha = Math.min(1, st.alpha * 1.15);
    G.drawImage(img, cx * vkx, cy * vky, U.W * vkx, U.H * vky, cx, cy, U.W, U.H);
    G.restore();

    // Sottile fronte luminoso dorato lungo l'onda che risveglia pietra ed erba
    if (st.radius < 1180) {
      const fade = 1 - st.radius / 1180;
      G.save();
      G.globalCompositeOperation = 'lighter';
      G.translate(sh.x, sh.y);
      G.scale(1, 0.88);
      const rIn = Math.max(1, st.radius - 78);
      const rOut = st.radius + 26;
      const gr = G.createRadialGradient(0, 0, rIn, 0, 0, rOut);
      gr.addColorStop(0, 'rgba(255,214,120,0)');
      gr.addColorStop(0.68, `rgba(255,214,118,${0.32 * fade})`);
      gr.addColorStop(0.86, `rgba(255,246,214,${0.48 * fade})`);
      gr.addColorStop(1, 'rgba(255,224,140,0)');
      G.fillStyle = gr;
      G.beginPath();
      G.arc(0, 0, rOut, 0, Math.PI * 2);
      G.fill();
      G.restore();
    }
  }

  function vividSrc(scene, base) {
    if (!scene || scene.zoneId !== 'santuario') return base;
    const img = getVividImg();
    return (img && bgState(scene).alpha >= 0.55) ? img : base;
  }

  function monumentStages(scene) {
    if (scene && scene.game && scene.game.crystalAwake) {
      return { pedestal: 1, emblems: 1, disc: 1, aura: 1, pillar: 0, burst: 0 };
    }
    const a = scene && scene.awaken;
    if (!a) return { pedestal: 0, emblems: 0, disc: 0, aura: 0, pillar: 0, burst: 0 };
    const t = a.t;
    return {
      pedestal: smooth(t, 0.25, 1.45),
      emblems: smooth(t, 0.85, 2.05),
      disc: smooth(t, 1.45, 2.60),
      aura: smooth(t, 0.15, 2.60) * 0.45 + smooth(t, 2.60, 3.60) * 0.55,
      pillar: t >= PHASE1_END ? smooth(t, PHASE1_END, 2.95) * (1 - smooth(t, 4.0, 6.2)) : 0,
      burst: t >= PHASE1_END ? Math.max(0, 1 - (t - PHASE1_END) / 1.8) : 0
    };
  }

  function start(scene) {
    preload();
    const motes = [];
    for (let i = 0; i < 64; i++) motes.push({ on: false, x: 0, y: 0, tx: 0, ty: 0, sx: 0, sy: 0, t: 0, max: 1, sz: 2, col: 0 });
    const rising = [];
    for (let i = 0; i < 84; i++) rising.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, max: 1, sz: 2, col: 0, ph: 0 });
    scene.awaken = {
      t: 0, dur: DURATION, flash: 0, ign: false, ring2: false, ring3: false,
      s1: false, s2: false, s3: false,
      cam0: { x: scene.cam.x, y: scene.cam.y },
      motes, rising, accIn: 0, accUp: 0
    };
    scene.notify('L’Altare del Vincolo freme: un’antica luce si ridesta...', 2.8);
    if (typeof AudioFX !== 'undefined' && AudioFX.tone) {
      AudioFX.tone(73.42, 2.8, 'sine', 0.08, 110);
      AudioFX.tone(146.83, 2.4, 'sine', 0.04, 220);
    }
  }

  function spawnMote(a, sh, m) {
    const R = Math.random;
    const ang = R() * Math.PI * 2;
    const rad = 135 + R() * 215;
    const sx = sh.x + Math.cos(ang) * rad;
    const sy = (sh.y - 36) + Math.sin(ang) * rad * 0.62;
    const roll = R();
    const tx = sh.x + (roll < 0.38 ? (R() - 0.5) * 46 : roll < 0.72 ? (R() - 0.5) * 28 : 4);
    const ty = sh.y + (roll < 0.38 ? (R() - 0.5) * 18 : roll < 0.72 ? -105 + (R() - 0.5) * 24 : -224 + (R() - 0.5) * 14);
    m.on = true; m.sx = sx; m.sy = sy; m.x = sx; m.y = sy; m.tx = tx; m.ty = ty;
    m.t = 0; m.max = 0.85 + R() * 0.75; m.sz = 2.0 + R() * 2.2;
    m.col = R() < 0.58 ? 0 : R() < 0.82 ? 1 : 2; // 0 gold, 1 warm white, 2 silver
  }

  function spawnRising(a, sh, p, waveR) {
    const R = Math.random;
    let x, y, vx, vy;
    if (waveR > 0 && R() < 0.55) {
      const ang = R() * Math.PI * 2;
      x = sh.x + Math.cos(ang) * waveR;
      y = sh.y + Math.sin(ang) * waveR * 0.82;
      vx = Math.cos(ang) * (18 + R() * 26);
      vy = -(32 + R() * 48);
    } else {
      x = sh.x + (R() - 0.5) * 135;
      y = sh.y + 18 - R() * 140;
      vx = (R() - 0.5) * 28;
      vy = -(45 + R() * 75);
    }
    p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.t = 0; p.max = 1.4 + R() * 1.4; p.sz = 1.8 + R() * 2.4;
    p.col = R() < 0.52 ? 0 : R() < 0.80 ? 1 : 2;
    p.ph = R() * 6.283;
  }

  function tick(scene, dt, input) {
    const a = scene.awaken, sh = scene.shrine;
    if (!a || !sh) return;
    const t = (a.t += dt);
    scene.t += dt;
    if (scene.fx) scene.fx.update(dt);
    scene.shake = Math.max(0, (scene.shake || 0) - 24 * dt);
    a.flash = Math.max(0, a.flash - dt * 0.95);

    // Camera cinematica: scivola sull'Altare, trattiene l'inquadratura sul risveglio, poi torna al pellegrino
    const maxCamX = Math.max(0, scene.Z.w - U.W), maxCamY = Math.max(0, scene.Z.h - U.H);
    const focusX = Math.max(0, Math.min(maxCamX, sh.x - U.W / 2));
    const focusY = Math.max(0, Math.min(maxCamY, (sh.y - 62) - U.H / 2));
    const pl = scene.player || sh;
    const plCamX = Math.max(0, Math.min(maxCamX, pl.x - U.W / 2));
    const plCamY = Math.max(0, Math.min(maxCamY, pl.y - U.H / 2));
    if (t < 2.4) {
      const k = easeInOut(t / 2.4);
      scene.cam.x = a.cam0.x + (focusX - a.cam0.x) * k;
      scene.cam.y = a.cam0.y + (focusY - a.cam0.y) * k;
    } else if (t < 6.6) {
      scene.cam.x = focusX;
      scene.cam.y = focusY;
    } else {
      const k = easeInOut((t - 6.6) / 1.8);
      scene.cam.x = focusX + (plCamX - focusX) * k;
      scene.cam.y = focusY + (plCamY - focusY) * k;
    }

    // FASE 1 — Preparazione: energia dorata e argentea converge sulla statua
    if (t < PHASE1_END + 0.15) {
      const rate = t < 1.1 ? 18 : 42;
      a.accIn += dt * rate;
      while (a.accIn >= 1) {
        a.accIn -= 1;
        const slot = a.motes.find(m => !m.on);
        if (slot) spawnMote(a, sh, slot);
      }
      if (t >= 1.1 && !a.s2) {
        a.s2 = true;
        if (typeof AudioFX !== 'undefined' && AudioFX.tone) {
          AudioFX.tone(220, 1.5, 'triangle', 0.055, 440);
          AudioFX.tone(329.63, 1.4, 'sine', 0.04, 587.33);
        }
      }
      if (t > 1.2) scene.shake = Math.max(scene.shake || 0, 1.2 + (t - 1.2) * 1.6);
    }

    // FASE 2 — Risveglio: onda energetica dorata, lampo champagne caldo e accordo solenne
    if (!a.ign && t >= PHASE1_END) {
      a.ign = true;
      a.flash = 0.72;
      scene.shake = 18;
      if (scene.amb) scene.amb.surge = 3.2;
      if (scene.fx) {
        scene.fx.ring(sh.x, sh.y, 680, ['✦', '*', '·', '+'], '#ffd36e', 1.7, 52);
        scene.fx.burst(sh.x, sh.y - 110, 72, ['✦', '*', '·', '+', '◇'], '#ffe69e', 240, 15, 1.45, -24);
      }
      if (typeof AudioFX !== 'undefined' && AudioFX.tone) {
        [146.83, 220, 293.66, 369.99, 440, 587.33].forEach((f, idx) => {
          setTimeout(() => {
            try { AudioFX.tone(f, 2.2, idx % 2 ? 'triangle' : 'sine', idx === 0 ? 0.07 : 0.055); } catch (e) {}
          }, idx * 55);
        });
      }
    }
    if (a.ign && !a.ring2 && t >= 3.15) {
      a.ring2 = true;
      scene.shake = Math.max(scene.shake || 0, 9);
      if (scene.fx) scene.fx.ring(sh.x, sh.y, 580, ['·', '+', '✦'], '#e9f0ff', 1.5, 42);
      if (typeof AudioFX !== 'undefined' && AudioFX.tone) AudioFX.tone(739.99, 1.7, 'sine', 0.038);
    }
    if (t >= 4.2 && !a.s3) {
      a.s3 = true;
      if (typeof AudioFX !== 'undefined' && AudioFX.tone) {
        AudioFX.tone(587.33, 2.2, 'sine', 0.045);
        AudioFX.tone(880, 2.0, 'sine', 0.028);
      }
    }

    // FASE 3 — Particelle ascendenti lungo il fronte dell'onda e attorno all'Altare
    if (t >= PHASE1_END && t < 7.8) {
      const waveU = clamp01((t - PHASE1_END) / WAVE_DUR);
      const waveR = waveU < 1 ? 32 + easeOutCubic(waveU) * 980 : 0;
      a.accUp += dt * (t < 5.2 ? 48 : 22);
      while (a.accUp >= 1) {
        a.accUp -= 1;
        const slot = a.rising.find(p => !p.on);
        if (slot) spawnRising(a, sh, slot, waveR);
      }
    }

    // Aggiorna pool motes convergenti
    for (const m of a.motes) {
      if (!m.on) continue;
      m.t += dt;
      if (m.t >= m.max) { m.on = false; continue; }
      const u = m.t / m.max;
      const e = u * u * (3 - 2 * u);
      const swirl = (1 - u) * 28 * Math.sin(u * Math.PI * 2.5);
      const dx = m.tx - m.sx, dy = m.ty - m.sy;
      const len = Math.hypot(dx, dy) || 1;
      m.x = m.sx + dx * e + (-dy / len) * swirl;
      m.y = m.sy + dy * e + (dx / len) * swirl;
    }
    // Aggiorna pool scintille ascendenti
    for (const p of a.rising) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.max) { p.on = false; continue; }
      p.x += (p.vx + Math.sin(p.t * 3.1 + p.ph) * 14) * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
    }

    if (t > SKIP_AFTER && input && (input.hit('Escape') || input.hit('Space'))) {
      a.t = DURATION;
    }
    if (a.t >= DURATION) {
      scene.finishAwakening();
    }
  }

  function drawMonumentBack(scene, r, m, t) {
    const st = monumentStages(scene);
    const G = r.g, sh = scene.shrine;
    // Ombra solida sotto il basamento ottagonale della statua
    r.ellipse(sh.x, m.baseY - 10, m.w * 0.46, 22, '#050408', 0.42);

    // Aureola dorata-argentea alla base del sigillo centrale
    if (st.aura > 0.01) {
      const pulse = 0.88 + Math.sin(t * 2.0) * 0.12;
      G.save();
      G.globalCompositeOperation = 'screen';
      G.translate(sh.x, m.baseY - 14);
      G.scale(1, 0.58);
      const rad = 86 + st.burst * 34;
      const gr = G.createRadialGradient(0, 0, 8, 0, 0, rad);
      gr.addColorStop(0, `rgba(255,222,138,${0.32 * st.aura * pulse})`);
      gr.addColorStop(0.55, `rgba(232,188,88,${0.14 * st.aura * pulse})`);
      gr.addColorStop(1, 'rgba(232,188,88,0)');
      G.fillStyle = gr;
      G.beginPath(); G.arc(0, 0, rad, 0, Math.PI * 2); G.fill();

      // Doppio anello filigranato in oro e argento
      G.rotate(t * 0.18);
      G.strokeStyle = `rgba(255,214,118,${0.48 * st.aura * pulse})`;
      G.lineWidth = 1.6;
      G.beginPath(); G.arc(0, 0, 74, 0, Math.PI * 2); G.stroke();
      for (let k = 0; k < 12; k++) {
        const ang = k * Math.PI / 6;
        G.beginPath();
        G.moveTo(Math.cos(ang) * 68, Math.sin(ang) * 68);
        G.lineTo(Math.cos(ang) * 78, Math.sin(ang) * 78);
        G.stroke();
      }
      G.rotate(-t * 0.34);
      G.strokeStyle = `rgba(230,238,252,${0.36 * st.aura * pulse})`;
      G.lineWidth = 1.1;
      G.beginPath(); G.arc(0, 0, 62, 0, Math.PI * 2); G.stroke();
      G.restore();
    }

    // Onde energetiche espansive dalla base della statua durante Fase 2
    const a = scene.awaken;
    if (a && a.ign) {
      const drawWave = (start, dur, maxR, rgb, width) => {
        const u = (a.t - start) / dur;
        if (u < 0 || u > 1) return;
        const rad = 28 + easeOutCubic(u) * maxR;
        const al = (1 - u) * (1 - u * 0.35);
        G.save();
        G.globalCompositeOperation = 'lighter';
        G.translate(sh.x, m.baseY - 12);
        G.scale(1, 0.80);
        G.strokeStyle = `rgba(${rgb},${0.82 * al})`;
        G.lineWidth = width * (1 - u * 0.55);
        G.beginPath(); G.arc(0, 0, rad, 0, Math.PI * 2); G.stroke();
        G.strokeStyle = `rgba(255,250,232,${0.55 * al})`;
        G.lineWidth = 2.0;
        G.beginPath(); G.arc(0, 0, Math.max(2, rad - 8), 0, Math.PI * 2); G.stroke();
        G.restore();
      };
      drawWave(PHASE1_END, WAVE_DUR, 1120, '255,211,110', 11);
      drawWave(3.15, 2.5, 960, '232,240,255', 7);
    }
  }

  function drawStar(G, cx, cy, rOuter, rInner, pts, col, alpha, rot) {
    G.save();
    G.translate(cx, cy);
    G.rotate(rot);
    G.globalAlpha = alpha;
    G.fillStyle = col;
    G.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const rad = i % 2 === 0 ? rOuter : rInner;
      const ang = (i * Math.PI) / pts;
      if (i === 0) G.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else G.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    G.closePath();
    G.fill();
    G.restore();
  }

  function drawMonumentFront(scene, r, m, t) {
    const st = monumentStages(scene);
    const G = r.g, sh = scene.shrine;
    const goldSpr = glowSpr('gold', 255, 214, 118);
    const whiteSpr = glowSpr('white', 255, 248, 224);
    const silSpr = glowSpr('silver', 222, 234, 255);
    const activation = scene.monumentAnimT > 0 ? 1 + 0.14 * Math.sin((2 - scene.monumentAnimT) * 9) : 1;
    const pulse = (0.88 + Math.sin(t * 2.1) * 0.12) * activation;

    // 1) Colonna di luce sacra verticale durante Fase 2 (oro champagne e argento)
    if (st.pillar > 0.01) {
      G.save();
      G.globalCompositeOperation = 'screen';
      const pw = 96 + st.pillar * 34;
      const pGrad = G.createLinearGradient(m.discX - pw / 2, 0, m.discX + pw / 2, 0);
      pGrad.addColorStop(0, 'rgba(255,222,138,0)');
      pGrad.addColorStop(0.32, `rgba(255,214,118,${0.18 * st.pillar})`);
      pGrad.addColorStop(0.5, `rgba(255,250,232,${0.36 * st.pillar})`);
      pGrad.addColorStop(0.68, `rgba(228,238,255,${0.18 * st.pillar})`);
      pGrad.addColorStop(1, 'rgba(255,222,138,0)');
      G.fillStyle = pGrad;
      G.fillRect(m.discX - pw / 2, m.y - 260, pw, m.h + 265);
      G.restore();
    }

    // 2) Incisioni e luminescenza morbida lungo il contorno ottagonale del basamento (Fase 1 iniziale + persistente)
    if (st.pedestal > 0.01) {
      G.save();
      G.globalCompositeOperation = 'screen';
      const pedY = m.y + m.h * 0.865;
      if (goldSpr) {
        G.globalAlpha = 0.28 * st.pedestal * pulse;
        G.drawImage(goldSpr, m.x + m.w * 0.5 - 78, pedY - 30, 156, 62);
      }
      if (silSpr) {
        G.globalAlpha = 0.14 * st.pedestal * pulse;
        G.drawImage(silSpr, m.x + m.w * 0.22 - 36, pedY - 24, 72, 42);
        G.drawImage(silSpr, m.x + m.w * 0.78 - 36, pedY - 24, 72, 42);
      }
      G.lineCap = 'round';
      G.lineJoin = 'round';
      G.strokeStyle = `rgba(255,216,126,${0.26 * st.pedestal * pulse})`;
      G.lineWidth = 3.2;
      G.beginPath();
      G.moveTo(m.x + m.w * 0.08, m.y + m.h * 0.79);
      G.lineTo(m.x + m.w * 0.28, m.y + m.h * 0.868);
      G.lineTo(m.x + m.w * 0.72, m.y + m.h * 0.868);
      G.lineTo(m.x + m.w * 0.92, m.y + m.h * 0.79);
      G.stroke();
      G.strokeStyle = `rgba(255,244,210,${0.32 * st.pedestal * pulse})`;
      G.lineWidth = 1.0;
      G.stroke();
      G.restore();
    }

    // 3) Medaglioni solari sul petto e stelle 8 punte sulle cinture
    if (st.emblems > 0.01) {
      G.save();
      G.globalCompositeOperation = 'screen';
      const chestMarks = [
        [m.x + m.w * 0.443, m.y + m.h * 0.273, 14],
        [m.x + m.w * 0.606, m.y + m.h * 0.303, 13]
      ];
      for (const [ex, ey, er] of chestMarks) {
        if (goldSpr) {
          G.globalAlpha = 0.48 * st.emblems * pulse;
          G.drawImage(goldSpr, ex - er * 1.4, ey - er * 1.4, er * 2.8, er * 2.8);
        }
        G.globalAlpha = 0.65 * st.emblems * pulse;
        G.strokeStyle = '#ffe6a3';
        G.lineWidth = 1.0;
        G.beginPath(); G.arc(ex, ey, er * 0.48, 0, Math.PI * 2); G.stroke();
        drawStar(G, ex, ey, er * 0.58, er * 0.18, 4, '#fff4d2', 0.72 * st.emblems * pulse, t * 0.3);
      }
      const beltMarks = [
        [m.x + m.w * 0.458, m.y + m.h * 0.405, 11],
        [m.x + m.w * 0.610, m.y + m.h * 0.415, 10]
      ];
      for (const [bx, by, br] of beltMarks) {
        if (silSpr) {
          G.globalAlpha = 0.38 * st.emblems * pulse;
          G.drawImage(silSpr, bx - br * 1.5, by - br * 1.5, br * 3.0, br * 3.0);
        }
        drawStar(G, bx, by, br * 0.75, br * 0.22, 8, '#eef3ff', 0.68 * st.emblems * pulse, -t * 0.22);
      }
      // Riflesso caldo sulle mani giunte verso il disco
      for (const hx of [m.x + m.w * 0.505, m.x + m.w * 0.545]) {
        const hy = m.y + m.h * 0.145;
        if (whiteSpr) {
          G.globalAlpha = 0.32 * st.emblems * pulse;
          G.drawImage(whiteSpr, hx - 16, hy - 16, 32, 32);
        }
      }
      G.restore();
    }

    // 4) Disco solare-astrolabio superiore (illuminazione progressiva + persistente elegante)
    if (st.disc > 0.01) {
      G.save();
      G.globalCompositeOperation = 'screen';
      const haloR = m.discR * (3.2 + st.burst * 2.2);
      const halo = G.createRadialGradient(m.discX, m.discY, 1, m.discX, m.discY, haloR);
      halo.addColorStop(0, `rgba(255,244,206,${(0.42 + st.burst * 0.35) * st.disc * pulse})`);
      halo.addColorStop(0.32, `rgba(255,211,110,${(0.28 + st.burst * 0.22) * st.disc * pulse})`);
      halo.addColorStop(0.66, `rgba(214,226,250,${0.09 * st.disc * pulse})`);
      halo.addColorStop(1, 'rgba(255,184,64,0)');
      G.fillStyle = halo;
      G.beginPath(); G.arc(m.discX, m.discY, haloR, 0, Math.PI * 2); G.fill();

      // Raggi astrolabio lenti e fini in oro e argento attorno al disco
      G.save();
      G.translate(m.discX, m.discY);
      G.rotate(t * 0.14);
      G.strokeStyle = `rgba(255,226,150,${0.30 * st.disc * pulse})`;
      G.lineWidth = 1.0;
      for (let k = 0; k < 8; k++) {
        const a0 = k * Math.PI / 4;
        const r1 = m.discR * (1.06 + (k % 2 ? 0.16 : 0.30) + st.burst * 0.45);
        G.beginPath();
        G.moveTo(Math.cos(a0) * m.discR * 0.94, Math.sin(a0) * m.discR * 0.94);
        G.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1);
        G.stroke();
      }
      G.rotate(-t * 0.26);
      G.strokeStyle = `rgba(232,240,255,${0.34 * st.disc * pulse})`;
      G.lineWidth = 1.0;
      G.beginPath(); G.arc(0, 0, m.discR * 1.14, 0, Math.PI * 2); G.stroke();
      G.restore();

      // Incisioni interne originali del disco illuminate in oro antico & bianco caldo
      G.save();
      G.beginPath(); G.arc(m.discX, m.discY, m.discR * 0.94, 0, Math.PI * 2);
      if (typeof G.clip === 'function') G.clip();
      G.globalAlpha = st.disc * pulse;
      G.strokeStyle = '#ffd36e';
      G.fillStyle = '#fff5d6';
      G.lineWidth = 1.3;
      for (let k = 0; k < 8; k++) {
        const ang = k * Math.PI / 4;
        G.beginPath();
        G.moveTo(m.discX + Math.cos(ang) * m.discR * 0.26, m.discY + Math.sin(ang) * m.discR * 0.26);
        G.lineTo(m.discX + Math.cos(ang) * m.discR * 0.89, m.discY + Math.sin(ang) * m.discR * 0.89);
        G.stroke();
      }
      for (const rad of [0.42, 0.72, 0.90]) {
        G.beginPath(); G.arc(m.discX, m.discY, m.discR * rad, 0, Math.PI * 2); G.stroke();
      }
      G.beginPath(); G.arc(m.discX, m.discY, m.discR * 0.14, 0, Math.PI * 2); G.fill();
      G.restore();
      G.restore();
    }

    // 5) Particelle della sequenza attiva (convergenti + ascendenti)
    const a = scene.awaken;
    if (a) {
      G.save();
      G.globalCompositeOperation = 'lighter';
      for (const m0 of a.motes) {
        if (!m0.on) continue;
        const spr = m0.col === 0 ? goldSpr : m0.col === 1 ? whiteSpr : silSpr;
        const al = Math.sin((m0.t / m0.max) * Math.PI) * 0.9;
        const s = m0.sz * 4.5;
        if (spr) { G.globalAlpha = al; G.drawImage(spr, m0.x - s, m0.y - s, s * 2, s * 2); }
        else { G.globalAlpha = al; G.fillStyle = '#ffd36e'; G.fillRect(m0.x - 1.5, m0.y - 1.5, 3, 3); }
      }
      for (const p0 of a.rising) {
        if (!p0.on) continue;
        const spr = p0.col === 0 ? goldSpr : p0.col === 1 ? whiteSpr : silSpr;
        const al = Math.sin((p0.t / p0.max) * Math.PI) * 0.85;
        const s = p0.sz * 4.8;
        if (spr) { G.globalAlpha = al; G.drawImage(spr, p0.x - s, p0.y - s, s * 2, s * 2); }
        else { G.globalAlpha = al; G.fillStyle = '#fff0c2'; G.fillRect(p0.x - 1.5, p0.y - 1.5, 3, 3); }
      }
      G.restore();
    }

    // 6) Particelle sacre persistenti in oro e argento una volta risvegliato (Fase 4)
    if (st.disc > 0.25) {
      G.save();
      G.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 8; k++) {
        const ph = (t * 0.28 + k / 8) % 1;
        const ang = t * 0.48 + k * (Math.PI / 4);
        const orbit = m.discR * (1.22 + 0.22 * Math.sin(t * 0.9 + k));
        const px = m.discX + Math.cos(ang) * orbit;
        const py = m.discY + Math.sin(ang) * orbit * 0.68 - ph * 28;
        const al = st.disc * Math.sin(ph * Math.PI) * 0.72;
        const spr = k % 3 === 0 ? silSpr : k % 2 === 0 ? whiteSpr : goldSpr;
        const sz = (1.6 + (1 - ph) * 0.8) * 4.2;
        if (spr) { G.globalAlpha = al; G.drawImage(spr, px - sz, py - sz, sz * 2, sz * 2); }
      }
      for (let k = 0; k < 6; k++) {
        const ph = (t * 0.16 + k / 6) % 1;
        const px = sh.x + Math.sin(t * 0.35 + k * 1.9) * m.w * 0.38;
        const py = m.baseY - 12 - ph * 95;
        const al = st.disc * Math.sin(ph * Math.PI) * 0.48;
        const spr = k % 2 === 0 ? goldSpr : silSpr;
        const sz = (1.3 + ph * 0.5) * 4.6;
        if (spr) { G.globalAlpha = al; G.drawImage(spr, px - sz, py - sz, sz * 2, sz * 2); }
      }
      G.restore();
    }
  }

  function drawWorldLights(scene, r, t) {
    const sh = scene.shrine;
    const m = scene.monumentLayout ? scene.monumentLayout() : null;
    const st = monumentStages(scene);
    const a = scene.awaken;
    const waveR = a && a.ign ? 28 + easeOutCubic(clamp01((a.t - PHASE1_END) / WAVE_DUR)) * 1120 : -1e4;

    if (m) {
      const col = st.aura > 0.05 ? '#ffd984' : '#8b95a6';
      const dRad = st.disc > 0 ? m.discR * (3.8 + st.disc * 2.5 + st.burst * 6) : 38;
      r.light(m.discX, m.discY, dRad, col, st.disc > 0 ? (0.12 + 0.24 * st.disc + 0.36 * st.burst) : 0.04);
      if (st.aura > 0.05) {
        r.light(sh.x, m.baseY - 18, 170 + st.aura * 125 + st.burst * 140, '#ffe4a6', 0.09 + 0.16 * st.aura + 0.18 * st.burst);
      }
    }
    for (const L of (scene.Z.lights || [])) {
      if (L.x > scene.cam.x - 200 && L.x < scene.cam.x + U.W + 200 && L.y > scene.cam.y - 200 && L.y < scene.cam.y + U.H + 200) {
        const bst = (sh && waveR > 0) ? Math.exp(-Math.pow((Math.hypot(L.x - sh.x, (L.y - sh.y) / 0.8) - waveR) / 135, 2)) : 0;
        const warmBoost = st.aura * 0.06;
        r.light(L.x, L.y, (L.r + Math.sin(t * 9 + L.x) * 12) * (1 + bst * 0.85 + st.aura * 0.12), L.c, 0.30 + warmBoost + 0.32 * bst);
      }
    }
  }

  function drawOverlay(scene, r) {
    const a = scene.awaken;
    if (!a) return;
    const t = a.t, G = r.g;
    const ui = typeof GothicUI !== 'undefined' ? GothicUI : null;
    const S = ui ? ui.SERIF : 'Georgia, serif';

    // Leggera vignettatura solenne in fase di preparazione, che lascia spazio alla luce calda in Fase 2-3
    const dark = t < PHASE1_END ? Math.min(0.32, t * 0.18) : Math.max(0, 0.32 - (t - PHASE1_END) * 0.32);
    if (dark > 0.005) r.rect(0, 0, U.W, U.H, '#040208', dark);

    // Bande cinematografiche nere morbide
    const bar = 34 * smooth(t, 0, 0.7) * (1 - smooth(t, DURATION - 0.9, DURATION));
    if (bar > 0.5) {
      r.rect(0, 0, U.W, bar, '#000', 0.92);
      r.rect(0, U.H - bar, U.W, bar, '#000', 0.92);
    }

    // Lampo radiale oro-champagne centrato sull'Altare (mai bianco accecante piatto)
    if (a.flash > 0.005 && scene.shrine) {
      const sx = scene.shrine.x - scene.cam.x, sy = (scene.shrine.y - 108) - scene.cam.y;
      G.save();
      const fl = G.createRadialGradient(sx, sy, 12, sx, sy, 680);
      fl.addColorStop(0, `rgba(255,248,224,${Math.min(0.85, a.flash)})`);
      fl.addColorStop(0.45, `rgba(255,216,128,${Math.min(0.55, a.flash * 0.68)})`);
      fl.addColorStop(1, 'rgba(255,196,90,0)');
      G.fillStyle = fl;
      G.fillRect(0, 0, U.W, U.H);
      G.restore();
    }

    // Iscrizione solenne in stile dark fantasy (Oro / Argento)
    if (t > 3.3 && t < 7.6) {
      const fade = smooth(t, 3.3, 4.1) * (1 - smooth(t, 6.6, 7.6));
      const cy = U.H - 96;
      const band = G.createLinearGradient(0, cy - 42, 0, cy + 44);
      band.addColorStop(0, 'rgba(4,2,8,0)');
      band.addColorStop(0.5, `rgba(6,4,10,${0.72 * fade})`);
      band.addColorStop(1, 'rgba(4,2,8,0)');
      G.fillStyle = band;
      G.fillRect(0, cy - 42, U.W, 86);
      if (ui) {
        ui.divider(r, U.W / 2, cy - 28, 225 * fade, '#e7c982', 0.8 * fade);
        ui.divider(r, U.W / 2, cy + 30, 225 * fade, '#e7c982', 0.8 * fade);
      }
      G.save();
      G.globalAlpha = fade;
      G.textAlign = 'center';
      G.textBaseline = 'middle';
      G.font = `400 26px ${S}`;
      G.fillStyle = '#f5ecd8';
      G.shadowColor = 'rgba(255,211,110,0.75)';
      G.shadowBlur = 16;
      G.fillText('L’ALTARE DEL VINCOLO SI RISVEGLIA', U.W / 2, cy - 4);
      G.shadowBlur = 0;
      G.font = `italic 13px ${S}`;
      G.fillStyle = '#ffdca0';
      G.fillText('Antica luce torna a scorrere nel Santuario', U.W / 2, cy + 19);
      G.restore();
    }
  }

  window.SanctuaryAwakenFX = {
    DURATION,
    PHASE1_END,
    preload,
    getVividImg,
    bgState,
    drawVividBg,
    vividSrc,
    monumentStages,
    start,
    tick,
    drawMonumentBack,
    drawMonumentFront,
    drawWorldLights,
    drawOverlay
  };
})();
