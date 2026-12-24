// Sistema riutilizzabile di atmosfera viva e trasformazione post-purificazione per tutte le 32 aree di Vhargoth.
// REGOLE:
// - Legge ESCLUSIVAMENTE lo stato reale già salvato nel gioco (defeated, player.items, crystalAwake, soul.corruption/ending, awakeForced).
// - Nessun salvataggio parallelo né modifiche alle collisioni/gameplay.
// - Pool fissi preallocati, sprite soft pre-renderizzati, culling di viewport e doppia profondità (drawBack / drawFront).
const AtmosphereFX = (() => {
  const _sprCache = {};
  const glowSprite = (r, g, b) => {
    const k = `${r},${g},${b}`;
    if (_sprCache[k]) return _sprCache[k];
    const c = document.createElement('canvas'); c.width = c.height = 48;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, `rgba(${r},${g},${b},0.92)`);
    gr.addColorStop(0.32, `rgba(${r},${g},${b},0.34)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 48, 48);
    return (_sprCache[k] = c);
  };

  const PROFILES = {
    chapel: {
      shafts: 3, shaftRgb: [195, 206, 228], shaftPurRgb: [255, 224, 152], shaftA: 0.055, shaftPurA: 0.11,
      dustCount: 42, dustCol: [210, 218, 232], dustPurCol: [255, 232, 168], dustVy: 8, dustVx: 5,
      darkCount: 16, darkCol: [88, 78, 96], darkVy: -12,
      vitalCount: 28, vitalCol: [255, 236, 178], vitalVy: -14,
      ambientTint: 'rgba(18,20,30,0.08)', purTint: 'rgba(255,222,150,0.06)',
      wind: 0.35, hazeRgb: [110, 118, 138], hazePurRgb: [232, 206, 148], hazeA: 0.06
    },
    santuario: {
      shafts: 4, shaftRgb: [176, 188, 214], shaftPurRgb: [255, 228, 158], shaftA: 0.042, shaftPurA: 0.125,
      dustCount: 44, dustCol: [196, 206, 224], dustPurCol: [255, 238, 178], dustVy: 6, dustVx: 5,
      darkCount: 14, darkCol: [78, 74, 96], darkVy: -10,
      vitalCount: 40, vitalCol: [255, 244, 198], vitalVy: -12,
      leaves: true, leafCol: '#4b5c42', leafPurCol: '#7fd16b',
      wind: 0.42, hazeRgb: [98, 108, 130], hazePurRgb: [242, 214, 150], hazeA: 0.058,
      warmWash: true
    },
    woodland: {
      shafts: 3, shaftRgb: [165, 180, 172], shaftPurRgb: [248, 238, 172], shaftA: 0.045, shaftPurA: 0.10,
      dustCount: 38, dustCol: [185, 198, 182], dustPurCol: [235, 248, 180], dustVy: 10, dustVx: 14,
      darkCount: 18, darkCol: [92, 76, 68], darkVy: 18,
      vitalCount: 34, vitalCol: [195, 248, 168], vitalVy: -9,
      leaves: true, leafCol: '#4a5a3a', leafPurCol: '#7cc268',
      wind: 0.85, hazeRgb: [96, 108, 102], hazePurRgb: [196, 232, 172], hazeA: 0.055
    },
    rabbia: {
      shafts: 2, shaftRgb: [220, 92, 54], shaftPurRgb: [255, 204, 128], shaftA: 0.05, shaftPurA: 0.095,
      dustCount: 34, dustCol: [255, 118, 66], dustPurCol: [255, 218, 142], dustVy: -28, dustVx: 12,
      darkCount: 36, darkCol: [66, 38, 36], darkVy: -22,
      vitalCount: 24, vitalCol: [255, 214, 130], vitalVy: -18,
      absCol: [232, 36, 58],
      wind: 0.9, hazeRgb: [148, 52, 32], hazePurRgb: [240, 184, 110], hazeA: 0.08
    },
    paura: {
      shafts: 2, shaftRgb: [128, 116, 176], shaftPurRgb: [208, 224, 255], shaftA: 0.045, shaftPurA: 0.09,
      dustCount: 36, dustCol: [158, 144, 210], dustPurCol: [208, 232, 255], dustVy: 6, dustVx: -14,
      darkCount: 28, darkCol: [64, 54, 88], darkVy: -8,
      vitalCount: 28, vitalCol: [188, 228, 255], vitalVy: -11,
      absCol: [168, 72, 212],
      wind: 0.55, hazeRgb: [84, 72, 126], hazePurRgb: [182, 208, 240], hazeA: 0.09
    },
    invidia: {
      shafts: 2, shaftRgb: [96, 168, 122], shaftPurRgb: [176, 244, 234], shaftA: 0.048, shaftPurA: 0.095,
      dustCount: 36, dustCol: [130, 208, 152], dustPurCol: [192, 248, 240], dustVy: 18, dustVx: -10,
      darkCount: 24, darkCol: [42, 74, 54], darkVy: 16,
      vitalCount: 28, vitalCol: [168, 255, 236], vitalVy: -10,
      absCol: [74, 210, 108], shards: true,
      wind: 0.72, hazeRgb: [62, 118, 86], hazePurRgb: [152, 228, 220], hazeA: 0.07
    },
    crystal: {
      shafts: 3, shaftRgb: [152, 198, 255], shaftPurRgb: [255, 222, 238], shaftA: 0.055, shaftPurA: 0.115,
      dustCount: 40, dustCol: [192, 224, 255], dustPurCol: [255, 228, 236], dustVy: -7, dustVx: 7,
      darkCount: 10, darkCol: [86, 78, 122], darkVy: -6,
      vitalCount: 32, vitalCol: [228, 242, 255], vitalVy: -9,
      shards: true,
      wind: 0.3, hazeRgb: [110, 146, 218], hazePurRgb: [232, 196, 226], hazeA: 0.06
    },
    garden: {
      shafts: 3, shaftRgb: [188, 148, 162], shaftPurRgb: [255, 214, 188], shaftA: 0.048, shaftPurA: 0.11,
      dustCount: 38, dustCol: [204, 162, 174], dustPurCol: [255, 228, 198], dustVy: 9, dustVx: 10,
      darkCount: 20, darkCol: [96, 46, 58], darkVy: 16,
      vitalCount: 32, vitalCol: [255, 196, 212], vitalVy: -11,
      leaves: true, leafCol: '#6b3342', leafPurCol: '#ff7d99',
      absCol: [212, 34, 68],
      wind: 0.68, hazeRgb: [120, 74, 88], hazePurRgb: [248, 192, 200], hazeA: 0.06
    },
    avidita: {
      shafts: 2, shaftRgb: [196, 152, 64], shaftPurRgb: [255, 232, 144], shaftA: 0.045, shaftPurA: 0.11,
      dustCount: 38, dustCol: [236, 196, 108], dustPurCol: [255, 242, 174], dustVy: 11, dustVx: 6,
      darkCount: 20, darkCol: [84, 66, 38], darkVy: 14,
      vitalCount: 30, vitalCol: [255, 236, 148], vitalVy: -12,
      absCol: [218, 142, 32],
      wind: 0.28, hazeRgb: [126, 98, 42], hazePurRgb: [248, 220, 128], hazeA: 0.065
    },
    bastione: {
      shafts: 2, shaftRgb: [164, 170, 184], shaftPurRgb: [236, 226, 204], shaftA: 0.042, shaftPurA: 0.085,
      dustCount: 34, dustCol: [184, 190, 204], dustPurCol: [242, 232, 210], dustVy: 14, dustVx: 18,
      darkCount: 22, darkCol: [74, 72, 82], darkVy: 12,
      vitalCount: 22, vitalCol: [232, 224, 204], vitalVy: -10,
      wind: 0.95, hazeRgb: [100, 106, 120], hazePurRgb: [204, 198, 186], hazeA: 0.065
    },
    hearth: {
      shafts: 0, shaftRgb: [255, 168, 92], shaftPurRgb: [255, 208, 138], shaftA: 0, shaftPurA: 0,
      dustCount: 24, dustCol: [232, 168, 108], dustPurCol: [255, 212, 148], dustVy: -8, dustVx: 3,
      darkCount: 16, darkCol: [56, 36, 32], darkVy: -15,
      vitalCount: 22, vitalCol: [255, 214, 138], vitalVy: -14,
      absCol: [212, 42, 54],
      wind: 0.22, hazeRgb: [36, 18, 12], hazePurRgb: [96, 56, 32], hazeA: 0.045
    },
    cattedrale: {
      shafts: 4, shaftRgb: [198, 188, 212], shaftPurRgb: [255, 238, 186], shaftA: 0.065, shaftPurA: 0.12,
      dustCount: 46, dustCol: [216, 208, 228], dustPurCol: [255, 244, 198], dustVy: 9, dustVx: 6,
      darkCount: 20, darkCol: [112, 42, 74], darkVy: -14,
      vitalCount: 34, vitalCol: [255, 238, 176], vitalVy: -13,
      absCol: [212, 48, 122],
      wind: 0.35, hazeRgb: [120, 112, 138], hazePurRgb: [244, 226, 172], hazeA: 0.065
    }
  };

  function profileFor(zoneId, Z) {
    if (zoneId === 'santuario') return ['santuario', 'santuario'];
    if (/^tut_[123]$/.test(zoneId)) return ['chapel', 'chapel'];
    if (/^foresta_[123]$/.test(zoneId) || zoneId === 'villaggio' || /^foresta_pt[12]$/.test(zoneId)) return ['woodland', 'woodland'];
    if (zoneId === 'foresta' || zoneId === 'cratere') return ['rabbia', 'rabbia'];
    if (zoneId === 'palude' || zoneId === 'torre' || zoneId === 'catacombe') return ['paura', 'paura'];
    if (zoneId === 'gola' || zoneId === 'monte') return ['invidia', 'invidia'];
    if (zoneId === 'reame_di_cristallo' || zoneId === 'via_del_cristallo' || zoneId === 'ultimo_portale' || zoneId === 'cupola_di_vetro' || zoneId === 'stanza_portale_uno') return ['crystal', 'crystal'];
    if (zoneId === 'stanza_pre_regina_rose') return ['hearth', 'hearth'];
    if (zoneId === 'giardino' || zoneId === 'ingresso_giardino' || zoneId === 'via_reale' || zoneId === 'giardini_centro' || zoneId === 'labirinto' || zoneId === 'arena_boss_regina_rose') return ['garden', 'garden'];
    if (zoneId === 'tesoro') return ['avidita', 'avidita'];
    if (zoneId === 'bastione') return ['bastione', 'bastione'];
    if (zoneId === 'cattedrale') return ['cattedrale', 'cattedrale'];
    if (Z && PROFILES[Z.biome]) return [Z.biome, Z.biome];
    return ['chapel', 'chapel'];
  }

  function hasRelic(game, key) {
    return !!(game && game.player && Array.isArray(game.player.items) && game.player.items.some(it => it && it.key === key));
  }

  // Derivazione pura dallo stato di gioco esistente (zero sistemi paralleli)
  function regionState(game, zoneId, Z, scene) {
    if (!game) return { state: 'corrupted', purity: 0, absorbed: false };
    const def = game.defeated || new Set();
    const awake = !!game.crystalAwake;
    const roseDone = !!(def.has('regina_rose') || (scene && scene.awakeForced));
    const isPalazzo = typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(zoneId) >= 0;

    if (zoneId === 'santuario' && !awake && scene && scene.awaken && scene.awaken.ign) {
      const pu = Math.max(0, Math.min(1, (scene.awaken.t - 2.6) / 4.2));
      return { state: pu > 0.5 ? 'purified' : 'corrupted', purity: pu, absorbed: false };
    }
    if (zoneId === 'santuario' || /^tut_[123]$/.test(zoneId) || /^foresta_[123]$/.test(zoneId) || zoneId === 'villaggio') {
      return { state: awake ? 'purified' : 'corrupted', purity: awake ? 1 : 0, absorbed: false };
    }
    if (isPalazzo || zoneId === 'giardino') {
      if (roseDone) {
        if (hasRelic(game, 'regina_rose_dark')) return { state: 'absorbed', purity: 0.35, absorbed: true };
        return { state: 'purified', purity: 1, absorbed: false };
      }
      return { state: 'corrupted', purity: 0, absorbed: false };
    }
    if (zoneId === 'foresta' || zoneId === 'cratere') {
      if (hasRelic(game, 'rabbia_pure')) return { state: 'purified', purity: 1, absorbed: false };
      if (hasRelic(game, 'rabbia_dark')) return { state: 'absorbed', purity: 0.15, absorbed: true };
      return def.has('rabbia') ? { state: 'purified', purity: 0.72, absorbed: false } : { state: 'corrupted', purity: 0, absorbed: false };
    }
    if (zoneId === 'palude' || zoneId === 'torre' || zoneId === 'catacombe') {
      if (hasRelic(game, 'paura_pure')) return { state: 'purified', purity: 1, absorbed: false };
      if (hasRelic(game, 'paura_dark')) return { state: 'absorbed', purity: 0.15, absorbed: true };
      return def.has('paura') ? { state: 'purified', purity: 0.72, absorbed: false } : { state: 'corrupted', purity: 0, absorbed: false };
    }
    if (zoneId === 'gola' || zoneId === 'monte') {
      if (hasRelic(game, 'invidia_pure')) return { state: 'purified', purity: 1, absorbed: false };
      if (hasRelic(game, 'invidia_dark')) return { state: 'absorbed', purity: 0.15, absorbed: true };
      return def.has('invidia') ? { state: 'purified', purity: 0.72, absorbed: false } : { state: 'corrupted', purity: 0, absorbed: false };
    }
    if (zoneId === 'tesoro') {
      if (hasRelic(game, 'avidita_pure')) return { state: 'purified', purity: 1, absorbed: false };
      if (hasRelic(game, 'avidita_dark')) return { state: 'absorbed', purity: 0.15, absorbed: true };
      return def.has('avidita') ? { state: 'purified', purity: 0.72, absorbed: false } : { state: 'corrupted', purity: 0, absorbed: false };
    }
    if (zoneId === 'bastione' || zoneId === 'cattedrale') {
      const end = game.soul ? game.soul.ending : 'balance';
      if (end === 'light') return { state: 'purified', purity: 1, absorbed: false };
      if (end === 'dark') return { state: 'absorbed', purity: 0, absorbed: true };
      return { state: 'corrupted', purity: 0.45, absorbed: false };
    }
    const c = game.soul ? (1 - game.soul.corruption / 100) : 0.5;
    return { state: c > 0.6 ? 'purified' : 'corrupted', purity: c, absorbed: false };
  }

  function lerpRgb(a, b, t) {
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
  }
  function seed(n) { let s = n | 0 || 1; return () => { s = (s * 1664525 + 1013904223) | 0; return (s >>> 0) / 4294967296; }; }

  return {
    PROFILES,
    regionState,
    profileFor,

    make(scene) {
      if (!scene || !scene.Z) return;
      const [key] = profileFor(scene.zoneId, scene.Z);
      const P = PROFILES[key] || PROFILES.chapel;
      const st = regionState(scene.game, scene.zoneId, scene.Z, scene);
      const W = scene.Z.w, H = scene.Z.h;
      const R = seed(1337 + W + scene.zoneId.split('').reduce((a, c) => a + c.charCodeAt(0) * 31, 0));

      const shafts = [];
      for (let i = 0; i < P.shafts; i++) {
        shafts.push({
          x: W * (0.14 + (i / Math.max(1, P.shafts)) * 0.72 + (R() - 0.5) * 0.08),
          y: -60, w: 120 + R() * 110, skew: 130 + R() * 120, h: H * (0.72 + R() * 0.35),
          ph: R() * 6.283, spd: 0.25 + R() * 0.28, a: 0.75 + R() * 0.35
        });
      }

      const dust = [];
      for (let i = 0; i < P.dustCount; i++) {
        dust.push({
          x: R() * W, y: R() * H, z: i % 3,
          vx: (R() - 0.5) * 14 + P.dustVx * (0.4 + R() * 0.8),
          vy: (R() - 0.45) * 8 + P.dustVy * (0.4 + R() * 0.8),
          s: 1.0 + R() * 1.9, ph: R() * 6.283, a: 0.25 + R() * 0.45
        });
      }

      const dark = [];
      for (let i = 0; i < P.darkCount; i++) {
        dark.push({
          x: R() * W, y: R() * H,
          vx: (R() - 0.5) * 18 + P.wind * 12,
          vy: P.darkVy * (0.55 + R() * 0.9),
          s: 1.6 + R() * 2.4, ph: R() * 6.283, a: 0.22 + R() * 0.38
        });
      }

      const vital = [];
      for (let i = 0; i < P.vitalCount; i++) {
        vital.push({
          x: R() * W, y: R() * H,
          vx: (R() - 0.5) * 12, vy: P.vitalVy * (0.5 + R() * 0.9),
          s: 1.5 + R() * 2.2, ph: R() * 6.283, a: 0.3 + R() * 0.48, rot: R() * 6.283
        });
      }

      const streaks = [];
      const streakN = Math.max(3, Math.round(P.wind * 9));
      for (let i = 0; i < streakN; i++) {
        streaks.push({ x: R() * W, y: R() * H, len: 55 + R() * 90, sp: 45 + R() * 55 * Math.max(0.4, P.wind), ph: R() * 6.283, a: 0.04 + R() * 0.06 });
      }

      scene.atmos = { key, P, t: 0, purity: st.purity, targetPurity: st.purity, state: st.state, absorbed: st.absorbed, shafts, dust, dark, vital, streaks };
    },

    update(scene, dt) {
      const A = scene && scene.atmos; if (!A) return;
      dt = Math.min(dt, 0.05); A.t += dt;
      // Ricalcola periodicamente lo stato di purificazione per reazioni fluide in tempo reale
      if (Math.floor((A.t - dt) * 2) !== Math.floor(A.t * 2)) {
        const st = regionState(scene.game, scene.zoneId, scene.Z, scene);
        A.targetPurity = st.purity; A.state = st.state; A.absorbed = st.absorbed;
      }
      A.purity += (A.targetPurity - A.purity) * Math.min(1, dt * 0.85);
      const W = scene.Z.w, H = scene.Z.h, t = A.t, gust = Math.sin(t * 0.42) * 0.6 + Math.sin(t * 1.13) * 0.4;
      const windX = gust * A.P.wind * 16;

      for (const m of A.dust) {
        m.x += (m.vx + windX * 0.45 + Math.sin(t * 0.8 + m.ph) * 4) * dt;
        m.y += (m.vy + Math.cos(t * 0.6 + m.ph) * 3) * dt;
        if (m.x < -20) m.x += W + 40; else if (m.x > W + 20) m.x -= W + 40;
        if (m.y < -20) m.y += H + 40; else if (m.y > H + 20) m.y -= H + 40;
      }
      for (const m of A.dark) {
        m.x += (m.vx + windX * 0.7 + Math.sin(t * 1.1 + m.ph) * 7) * dt;
        m.y += m.vy * dt;
        if (m.x < -20) m.x += W + 40; else if (m.x > W + 20) m.x -= W + 40;
        if (m.y < -20) m.y += H + 40; else if (m.y > H + 20) m.y -= H + 40;
      }
      for (const m of A.vital) {
        m.x += (m.vx + windX * 0.35 + Math.sin(t * 1.4 + m.ph) * 9) * dt;
        m.y += (m.vy + Math.cos(t * 0.9 + m.ph) * 3) * dt;
        m.rot += dt * 0.9;
        if (m.x < -20) m.x += W + 40; else if (m.x > W + 20) m.x -= W + 40;
        if (m.y < -20) m.y += H + 40; else if (m.y > H + 20) m.y -= H + 40;
      }
      for (const s of A.streaks) {
        s.x += (s.sp + Math.abs(windX)) * dt;
        if (s.x > W + s.len) { s.x = -s.len; s.y = ((s.y + 137) % H); }
      }
    },

    // Passata posteriore (dietro personaggi e nemici): fasci volumetrici, leggera velatura atmosferica e scie di vento
    drawBack(scene, r) {
      const A = scene && scene.atmos; if (!A) return;
      const G = r.g, cam = scene.cam, t = A.t, p = A.purity, P = A.P;
      const shRgb = A.absorbed && P.absCol ? lerpRgb(P.shaftRgb, P.absCol, 0.5) : lerpRgb(P.shaftRgb, P.shaftPurRgb, p);
      const shA = P.shaftA + (P.shaftPurA - P.shaftA) * p;
      const hzRgb = lerpRgb(P.hazeRgb, P.hazePurRgb, p);

      G.save();
      // 0. Velatura calda dorata-argentea nel Santuario risvegliato (accogliente e mai abbagliante)
      if (P.warmWash && p > 0.02) {
        G.fillStyle = `rgba(255,224,148,${0.055 * p})`;
        G.fillRect(cam.x, cam.y, U.W, U.H);
      }
      // 1. Delicate environmental floor haze band (dissolta completamente durante le boss battle)
      const fa = scene.ambientFogAlpha == null ? 1 : scene.ambientFogAlpha;
      if (fa > 0.005) {
        const hg = G.createLinearGradient(0, cam.y + U.H * 0.55, 0, cam.y + U.H);
        hg.addColorStop(0, `rgba(${hzRgb[0]},${hzRgb[1]},${hzRgb[2]},0)`);
        hg.addColorStop(1, `rgba(${hzRgb[0]},${hzRgb[1]},${hzRgb[2]},${P.hazeA * fa * (0.85 + 0.25 * Math.sin(t * 0.6))})`);
        G.fillStyle = hg; G.fillRect(cam.x, cam.y + U.H * 0.55, U.W, U.H * 0.45);
      }

      // 2. Volumetric slanted light shafts (boosted smoothly when region is purified)
      G.globalCompositeOperation = 'lighter';
      for (const s of A.shafts) {
        if (s.x + s.w + s.skew < cam.x || s.x - s.w > cam.x + U.W) continue;
        const pulse = 0.72 + 0.28 * Math.sin(t * s.spd + s.ph);
        const gr = G.createLinearGradient(s.x, s.y, s.x + s.skew, s.y + s.h);
        gr.addColorStop(0, `rgba(${shRgb[0]},${shRgb[1]},${shRgb[2]},${shA * s.a * pulse})`);
        gr.addColorStop(0.55, `rgba(${shRgb[0]},${shRgb[1]},${shRgb[2]},${shA * s.a * pulse * 0.52})`);
        gr.addColorStop(1, `rgba(${shRgb[0]},${shRgb[1]},${shRgb[2]},0)`);
        G.fillStyle = gr;
        G.beginPath();
        G.moveTo(s.x - s.w * 0.35, s.y);
        G.lineTo(s.x + s.w * 0.55, s.y);
        G.lineTo(s.x + s.skew + s.w * 0.9, s.y + s.h);
        G.lineTo(s.x + s.skew - s.w * 0.2, s.y + s.h);
        G.closePath(); G.fill();
      }

      // 3. Correnti d'aria sottili e traslucide
      G.lineCap = 'round';
      for (const st of A.streaks) {
        if (st.x + st.len < cam.x || st.x - st.len > cam.x + U.W || st.y < cam.y - 20 || st.y > cam.y + U.H + 20) continue;
        const a = st.a * (0.45 + 0.55 * Math.sin(t * 1.3 + st.ph)) * (0.65 + 0.5 * p);
        G.strokeStyle = `rgba(${shRgb[0]},${shRgb[1]},${shRgb[2]},${a})`;
        G.lineWidth = 1.2;
        G.beginPath();
        G.moveTo(st.x, st.y);
        G.quadraticCurveTo(st.x + st.len * 0.5, st.y + Math.sin(t * 2 + st.ph) * 6, st.x + st.len, st.y);
        G.stroke();
      }
      G.restore();
    },

    // Passata anteriore (sopra personaggi e chiome): pulviscolo, cenere/spore oscure, particelle vitali post-purificazione
    drawFront(scene, r) {
      const A = scene && scene.atmos; if (!A) return;
      const G = r.g, cam = scene.cam, t = A.t, p = A.purity, P = A.P;
      const vx0 = cam.x - 24, vx1 = cam.x + U.W + 24, vy0 = cam.y - 24, vy1 = cam.y + U.H + 24;

      const dRgb = A.absorbed && P.absCol ? lerpRgb(P.dustCol, P.absCol, 0.55) : lerpRgb(P.dustCol, P.dustPurCol, p);
      const dSpr = glowSprite(dRgb[0], dRgb[1], dRgb[2]);
      const vSpr = glowSprite(P.vitalCol[0], P.vitalCol[1], P.vitalCol[2]);

      // 1. Particelle oscure / cenere / spore (si dissolvono drasticamente con la purificazione!)
      const darkKeep = A.absorbed ? 1.0 : Math.max(0.18, 1 - p * 0.82);
      const maxDark = Math.round(A.dark.length * darkKeep);
      G.save();
      for (let i = 0; i < maxDark; i++) {
        const m = A.dark[i];
        if (m.x < vx0 || m.x > vx1 || m.y < vy0 || m.y > vy1) continue;
        const tw = 0.55 + 0.45 * Math.sin(t * 2.1 + m.ph);
        G.globalAlpha = m.a * tw * darkKeep;
        const c = A.absorbed && P.absCol && i % 3 === 0 ? P.absCol : P.darkCol;
        G.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        if (P.shards && i % 2 === 0) {
          G.save(); G.translate(m.x, m.y); G.rotate(t * 1.4 + m.ph);
          G.fillRect(-m.s * 0.5, -m.s * 1.3, m.s, m.s * 2.6); G.restore();
        } else {
          G.beginPath(); G.arc(m.x, m.y, m.s * 0.85, 0, 6.2832); G.fill();
        }
      }
      G.restore();

      // 2. Pulviscolo sospeso illuminato (si accende nei fasci di luce)
      G.save(); G.globalCompositeOperation = 'lighter';
      for (const m of A.dust) {
        if (m.x < vx0 || m.x > vx1 || m.y < vy0 || m.y > vy1) continue;
        let boost = 1;
        for (const s of A.shafts) {
          if (Math.abs(m.x - (s.x + s.skew * Math.max(0, Math.min(1, m.y / Math.max(1, s.h))))) < s.w * 0.65) { boost = 1.9; break; }
        }
        const a = Math.min(0.95, m.a * (0.45 + 0.55 * Math.sin(t * 1.6 + m.ph)) * boost * (0.75 + 0.45 * p));
        if (a < 0.04) continue;
        const sz = m.s * (boost > 1 ? 4.8 : 3.2);
        G.globalAlpha = a * 0.72; G.drawImage(dSpr, m.x - sz, m.y - sz, sz * 2, sz * 2);
        G.globalAlpha = Math.min(1, a * 1.1); G.fillStyle = '#fff9ee';
        G.fillRect(m.x - 0.7, m.y - 0.7, 1.4, 1.4);
      }

      // 3. Particelle vitali / luminose (appaiono progressivamente dopo la purificazione della zona!)
      if (p > 0.08 && !A.absorbed) {
        const vCount = Math.round(A.vital.length * p);
        for (let i = 0; i < vCount; i++) {
          const m = A.vital[i];
          if (m.x < vx0 || m.x > vx1 || m.y < vy0 || m.y > vy1) continue;
          const tw = 0.45 + 0.55 * Math.sin(t * 2.8 + m.ph);
          const sz = m.s * 5.2;
          G.globalAlpha = m.a * tw * p;
          G.drawImage(vSpr, m.x - sz, m.y - sz, sz * 2, sz * 2);
          if (P.shards) {
            G.save(); G.translate(m.x, m.y); G.rotate(m.rot);
            G.fillStyle = '#fff'; G.beginPath(); G.moveTo(0, -m.s * 1.8); G.lineTo(m.s * 0.7, 0); G.lineTo(0, m.s * 1.8); G.lineTo(-m.s * 0.7, 0); G.closePath(); G.fill();
            G.restore();
          }
        }
      }
      G.restore();

      // 4. Foglie/petali leggeri dove appropriato (es. woodland e garden prima/dopo purificazione)
      if (P.leaves) {
        const col = p > 0.45 ? P.leafPurCol : P.leafCol;
        G.save(); G.fillStyle = col;
        const n = Math.min(14, Math.round(6 + p * 8));
        for (let i = 0; i < n; i++) {
          const m = A.vital[i];
          if (m.x < vx0 || m.x > vx1 || m.y < vy0 || m.y > vy1) continue;
          G.globalAlpha = 0.38 + p * 0.35;
          G.save(); G.translate(m.x, m.y); G.rotate(m.rot);
          G.beginPath(); G.ellipse(0, 0, 3.6, 1.7, 0, 0, 6.2832); G.fill(); G.restore();
        }
        G.restore();
      }
    }
  };
})();
window.AtmosphereFX = AtmosphereFX;
