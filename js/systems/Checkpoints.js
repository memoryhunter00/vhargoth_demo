// Sistema funzionale dei Checkpoint (stile Soulslike) per Vargoth.
// Riutilizza il modello visivo checkpoint.png (appoggiato a terra con ombra isometrica aderente)
// e riconosce direttamente il Monumento/Altare del Vincolo nel Santuario come checkpoint senza duplicati.
(function () {
  const BASE_NORM_Y = 0.9306;
  const CRYSTAL_NORM_X = 0.4539;
  const CRYSTAL_NORM_Y = 0.4840;
  const FOOTPRINT_NORM_Y = 0.805; // centro verticale della base in pietra di checkpoint.png

  const LIST = [
    {
      id: 'cp_tut_1',
      zone: 'tut_1',
      name: 'Atrio del Risveglio',
      sub: 'Cappella Iniziale',
      x: 795, y: 485,
      rx: 855, ry: 535,
      r: 22, interactR: 92
    },
    {
      id: 'cp_santuario',
      zone: 'santuario',
      name: 'Altare del Vincolo',
      sub: 'Santuario del Legame',
      x: 797, y: 800,
      rx: 797, ry: 905,
      r: 0, interactR: 118,
      isMonument: true
    },
    {
      id: 'cp_via_reale',
      zone: 'ingresso_giardino',
      name: 'Portone della Via Reale',
      sub: 'Ingresso del Giardino',
      x: 355, y: 825,
      rx: 435, ry: 832,
      r: 22, interactR: 110
    },
    {
      id: 'cp_pre_regina',
      zone: 'stanza_pre_regina_rose',
      name: 'Anticamera della Regina',
      sub: 'Sala della Regina delle Rose',
      x: 1235, y: 395,
      rx: 1175, ry: 485,
      r: 22, interactR: 120
    }
  ];

  const BY_ID = Object.create(null);
  const BY_ZONE = Object.create(null);
  for (const cp of LIST) {
    BY_ID[cp.id] = cp;
    BY_ZONE[cp.zone] = cp;
  }

  const MENU_BOX = {
    x: 230, y: 108, w: 500, h: 332,
    rows: [
      { x: 256, y: 186, w: 448, h: 60 },
      { x: 256, y: 256, w: 448, h: 60 },
      { x: 256, y: 326, w: 448, h: 52 }
    ],
    travelRowsStartY: 184,
    travelRowH: 40,
    travelRowGap: 5,
    travelBackY: 374,
    travelBackH: 34
  };

  function ensureState(game) {
    if (!game) return;
    if (!(game.activatedCheckpoints instanceof Set)) {
      game.activatedCheckpoints = new Set(Array.isArray(game.activatedCheckpoints) ? game.activatedCheckpoints : []);
    }
    if (game.lastCheckpointId && !BY_ID[game.lastCheckpointId]) {
      game.lastCheckpointId = null;
    }
  }

  function byId(id) {
    return (id && BY_ID[id]) || null;
  }

  function forZone(zoneId) {
    return (zoneId && BY_ZONE[zoneId]) || null;
  }

  function isActivated(game, id) {
    if (!game || !id) return false;
    ensureState(game);
    return game.activatedCheckpoints.has(id);
  }

  function activatedList(game) {
    if (!game) return [];
    ensureState(game);
    return LIST.filter(cp => game.activatedCheckpoints.has(cp.id));
  }

  function activate(game, cp) {
    if (!game || !cp) return false;
    ensureState(game);
    const first = !game.activatedCheckpoints.has(cp.id);
    game.activatedCheckpoints.add(cp.id);
    game.lastCheckpointId = cp.id;
    game.bonfire = { zone: cp.zone, x: cp.rx, y: cp.ry };
    if (game.litBonfires instanceof Set) game.litBonfires.add(cp.zone);
    return first;
  }

  function setLast(game, cp) {
    if (!game || !cp) return;
    ensureState(game);
    game.activatedCheckpoints.add(cp.id);
    game.lastCheckpointId = cp.id;
    game.bonfire = { zone: cp.zone, x: cp.rx, y: cp.ry };
    if (game.litBonfires instanceof Set) game.litBonfires.add(cp.zone);
  }

  function canTeleport(scene) {
    if (!scene) return { ok: false, reason: 'Teletrasporto non disponibile.' };
    if (scene.boss && !scene.boss.dead) return { ok: false, reason: 'Non puoi teletrasportarti durante una boss battle.' };
    if (scene.fightStarted || scene.trialActive) return { ok: false, reason: 'Non puoi teletrasportarti durante lo scontro.' };
    if (scene.awaken) return { ok: false, reason: 'Attendi la fine del risveglio dell’Altare.' };
    const p = scene.player;
    if (p && Array.isArray(scene.enemies)) {
      for (const e of scene.enemies) {
        if (!e || e.dead || e.dying) continue;
        if (e.aggro && Math.hypot(e.x - p.x, e.y - p.y) < 260) {
          return { ok: false, reason: 'Non puoi teletrasportarti in combattimento.' };
        }
      }
    }
    return { ok: true };
  }

  function resolveRespawn(game) {
    if (game) {
      ensureState(game);
      if (game.lastCheckpointId) {
        const cp = BY_ID[game.lastCheckpointId];
        if (cp && game.activatedCheckpoints.has(cp.id)) {
          return { zone: cp.zone, x: cp.rx, y: cp.ry, checkpointId: cp.id, name: cp.name };
        }
      }
      if (game.bonfire && game.bonfire.zone && typeof WORLD_ZONES !== 'undefined' && WORLD_ZONES[game.bonfire.zone]) {
        const z = WORLD_ZONES[game.bonfire.zone];
        return {
          zone: game.bonfire.zone,
          x: game.bonfire.x,
          y: game.bonfire.y,
          checkpointId: null,
          name: z.name || 'Atrio del Risveglio'
        };
      }
    }
    const sx = typeof TUT_START !== 'undefined' ? TUT_START.x : 960;
    const sy = typeof TUT_START !== 'undefined' ? TUT_START.y : 390;
    return { zone: 'tut_1', x: sx, y: sy, checkpointId: null, name: 'Atrio del Risveglio' };
  }

  function serialize(game) {
    ensureState(game);
    return {
      activatedCheckpoints: Array.from(game.activatedCheckpoints),
      lastCheckpointId: game.lastCheckpointId || null
    };
  }

  function hydrate(game, data) {
    if (!game) return;
    const arr = data && Array.isArray(data.activatedCheckpoints) ? data.activatedCheckpoints : [];
    game.activatedCheckpoints = new Set(arr.filter(id => !!BY_ID[id]));
    // Salvataggi precedenti con il Monumento già risvegliato includono automaticamente l'Altare del Vincolo
    if (data && data.crystalAwake && BY_ID.cp_santuario) {
      game.activatedCheckpoints.add('cp_santuario');
    }
    const lastId = data && typeof data.lastCheckpointId === 'string' && BY_ID[data.lastCheckpointId] ? data.lastCheckpointId : null;
    game.lastCheckpointId = (lastId && game.activatedCheckpoints.has(lastId)) ? lastId : null;
  }

  function layout(cp) {
    if (!cp || cp.isMonument) return null;
    const img = typeof Assets !== 'undefined' && Assets.img('checkpoint');
    const h = 128;
    const ratio = (img && img.height) ? (img.width / img.height) : 0.75;
    const w = h * ratio;
    // Allinea il centro del basamento isometrico in pietra esattamente a cp.y (zero effetto fluttuante)
    const y = cp.y - h * FOOTPRINT_NORM_Y;
    const baseY = y + h * BASE_NORM_Y;
    const x = cp.x - w / 2;
    return {
      img: img || null,
      x, y, w, h, baseY,
      crystalX: x + w * CRYSTAL_NORM_X,
      crystalY: y + h * CRYSTAL_NORM_Y
    };
  }

  function hitScreenBox(scene, cp, mx, my) {
    if (!scene || !cp || cp.isMonument) return false;
    const L = layout(cp);
    if (!L) return false;
    const cam = scene.cam || { x: 0, y: 0 };
    const sx = mx + cam.x, sy = my + cam.y;
    return sx >= L.x - 8 && sx <= L.x + L.w + 8 && sy >= L.y - 6 && sy <= L.baseY + 8;
  }

  function traceDiamond(g, x, y, w, h, dx = 0, dy = 0) {
    g.beginPath();
    g.moveTo(x + w * 0.04 + dx, y + h * 0.755 + dy);
    g.lineTo(x + w * 0.505 + dx, y + h * 0.64 + dy);
    g.lineTo(x + w * 0.96 + dx, y + h * 0.755 + dy);
    g.lineTo(x + w * 0.525 + dx, y + h * 0.942 + dy);
    g.closePath();
  }

  function draw(scene, r, t) {
    const cp = scene && scene.checkpointObj;
    if (!cp || cp.isMonument) return;
    const L = layout(cp);
    if (!L) return;
    const g = r.g;
    const lit = isActivated(scene.game, cp.id);
    const anim = scene.checkpointAnim && scene.checkpointAnim.id === cp.id ? scene.checkpointAnim : null;
    const rest = scene.checkpointRest || null;
    const animU = anim ? Math.max(0, Math.min(1, anim.t / Math.max(0.01, anim.duration))) : 0;
    const restU = rest ? Math.max(0, Math.min(1, rest.t / Math.max(0.01, rest.duration))) : 0;
    const flare = (anim ? Math.sin(animU * Math.PI) : 0) + (rest ? Math.sin(restU * Math.PI) * 0.65 : 0);

    // Ombra isometrica aderente alla forma reale del basamento in pietra (elimina l'effetto sospeso)
    g.save();
    traceDiamond(g, L.x, L.y, L.w, L.h, 2, 2.5);
    g.fillStyle = 'rgba(3, 2, 6, 0.24)';
    g.fill();
    traceDiamond(g, L.x, L.y, L.w, L.h, 0.5, 1.0);
    g.fillStyle = 'rgba(2, 1, 5, 0.44)';
    g.fill();
    g.restore();

    // Cerchio runico dorato proiettato sul piano isometrico del pavimento
    if (lit && typeof AsciiFX !== 'undefined') {
      g.save();
      g.translate(cp.x, cp.y + 4);
      g.scale(1, 0.56);
      AsciiFX.ritualCircle(r, 0, 0, 56 + flare * 10, t * 0.36, '#d9a441', ['·', '✦', '+']);
      g.restore();
    }

    // Onda d'urto luminosa dorata durante la prima attivazione
    if (anim) {
      const ringR = 14 + animU * 112;
      const ringA = (1 - animU) * 0.85;
      g.save();
      g.globalCompositeOperation = 'screen';
      g.strokeStyle = `rgba(255, 214, 118, ${ringA})`;
      g.lineWidth = 3.2 - animU * 2.2;
      g.beginPath();
      g.ellipse(cp.x, cp.y + 4, ringR, ringR * 0.56, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Sprite originale checkpoint.png (integro: attenuato leggermente se ancora dormiente)
    if (L.img) {
      g.save();
      if (!lit) {
        try { g.filter = 'brightness(0.72) saturate(0.35)'; } catch (e) {}
      }
      g.drawImage(L.img, L.x, L.y, L.w, L.h);
      try { if (!lit) g.filter = 'none'; } catch (e) {}
      g.restore();
    } else {
      r.rect(L.x + 14, L.y + 18, L.w - 28, L.h - 24, lit ? '#4c3e32' : '#2f2c33', 0.9);
      r.circle(L.crystalX, L.crystalY, 10, lit ? '#ffd36e' : '#787280', 0.9, 10);
    }

    // Sottile linea di occlusione di contatto lungo il bordo inferiore anteriore del basamento
    g.save();
    g.strokeStyle = 'rgba(2, 1, 5, 0.55)';
    g.lineWidth = 2;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(L.x + L.w * 0.055, L.y + L.h * 0.758);
    g.lineTo(L.x + L.w * 0.525, L.y + L.h * 0.936);
    g.lineTo(L.x + L.w * 0.945, L.y + L.h * 0.758);
    g.stroke();
    g.restore();

    // Alone ambrato sul cristallo centrale
    const pulse = 0.86 + Math.sin(t * 2.5) * 0.14;
    const glowStr = lit ? (0.34 * pulse + flare * 0.42) : (0.11 + Math.sin(t * 1.9) * 0.04);
    const glowR = lit ? (30 + flare * 36) : 16;
    const halo = g.createRadialGradient(L.crystalX, L.crystalY, 1, L.crystalX, L.crystalY, glowR);
    halo.addColorStop(0, `rgba(255, 232, 158, ${Math.min(0.95, glowStr)})`);
    halo.addColorStop(0.5, `rgba(255, 174, 58, ${Math.min(0.7, glowStr * 0.52)})`);
    halo.addColorStop(1, 'rgba(255, 140, 28, 0)');
    g.save();
    g.globalCompositeOperation = 'screen';
    g.fillStyle = halo;
    g.beginPath();
    g.arc(L.crystalX, L.crystalY, glowR, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Particelle dorate ascendenti
    const count = lit ? (rest ? 14 : 9) : 3;
    for (let k = 0; k < count; k++) {
      const spd = lit ? (rest ? 0.58 : 0.36) : 0.22;
      const ph = (t * spd + k / count) % 1;
      const ox = Math.sin(t * 1.2 + k * 2.3) * (lit ? 18 : 10);
      const oy = -ph * (lit ? (rest ? 72 : 48) : 26);
      const a = (lit ? (rest ? 0.88 : 0.68) : 0.28) * Math.sin(ph * Math.PI);
      const sz = lit ? (1.1 + (1 - ph) * 1.25) : 0.9;
      r.circle(L.crystalX + ox, L.crystalY + oy, sz, k % 3 === 0 ? '#fff0bd' : '#ffbd4a', a, 5);
    }
  }

  function drawLight(scene, r, t) {
    const cp = scene && scene.checkpointObj;
    if (!cp || cp.isMonument) return;
    const L = layout(cp);
    if (!L) return;
    const lit = isActivated(scene.game, cp.id);
    const anim = scene.checkpointAnim && scene.checkpointAnim.id === cp.id ? scene.checkpointAnim : null;
    const rest = scene.checkpointRest || null;
    const boost = (anim ? Math.sin((anim.t / Math.max(0.01, anim.duration)) * Math.PI) : 0)
      + (rest ? Math.sin((rest.t / Math.max(0.01, rest.duration)) * Math.PI) * 0.7 : 0);
    if (lit) {
      r.light(L.crystalX, L.crystalY, 155 + Math.sin(t * 3.1) * 12 + boost * 130, '#ffb74d', 0.26 + boost * 0.28);
    } else {
      r.light(L.crystalX, L.crystalY, 64 + Math.sin(t * 1.8) * 6, '#d9a441', 0.08);
    }
  }

  function drawRestOverlay(scene, r) {
    const rest = scene && scene.checkpointRest;
    if (!rest) return;
    const u = Math.max(0, Math.min(1, rest.t / Math.max(0.01, rest.duration)));
    const env = Math.sin(u * Math.PI);
    const G = r.g;
    r.rect(0, 0, U.W, U.H, '#030206', env * 0.62);
    const vg = G.createRadialGradient(480, 270, 30, 480, 270, 420);
    vg.addColorStop(0, `rgba(255, 204, 102, ${env * 0.22})`);
    vg.addColorStop(1, 'rgba(0,0,0,0)');
    G.fillStyle = vg; G.fillRect(0, 0, U.W, U.H);
    const ui = window.GothicUI, S = ui ? ui.SERIF : 'Georgia, serif';
    G.save();
    G.globalAlpha = Math.min(1, env * 1.4);
    G.font = `400 22px ${S}`;
    G.textAlign = 'center';
    G.textBaseline = 'middle';
    G.fillStyle = '#f6e2ab';
    G.shadowColor = '#c47b2b';
    G.shadowBlur = 16;
    G.fillText('RIPOSANDO AL CHECKPOINT…', 480, 270);
    G.restore();
  }

  function drawMenu(scene, r) {
    if (!scene || !scene.checkpointMenu || !scene.checkpointObj) return;
    const cp = scene.checkpointObj, g = scene.game, p = scene.player;
    const ui = window.GothicUI;
    const view = scene.checkpointView === 'travel' ? 'travel' : 'main';
    const M = MENU_BOX;
    const renderBody = () => {
      r.rect(0, 0, U.W, U.H, '#030206', 0.56);
      const status = `Salute ${Math.ceil(p.hp)}/${p.maxHp} · Energia ${Math.ceil(p.energy)}/${p.maxEnergy}` +
        (p.estusOwned ? ` · Fiasche ${p.flasks}/${p.maxFlasks}` : '');
      const titleTxt = view === 'travel' ? 'TELETRASPORTO' : cp.name.toUpperCase();
      const subTxt = view === 'travel' ? 'Scegli un checkpoint già scoperto e attivato' : `${cp.sub} · ${status}`;
      if (ui) {
        ui.panel(r, M.x, M.y, M.w, M.h, { accent: '#d99838' });
        ui.header(r, M.x, M.y + 8, M.w, titleTxt, subTxt, '#f0ca78');
      } else {
        r.rect(M.x, M.y, M.w, M.h, '#0b0710', 0.94);
        r.text(titleTxt, 480, M.y + 32, { size: 16, align: 'center', color: '#f0ca78', bold: true });
      }

      if (view === 'main') {
        const sel = scene.checkpointSel || 0;
        const tpCheck = canTeleport(scene);
        const list = activatedList(g);
        const r0 = M.rows[0], r1 = M.rows[1], r2 = M.rows[2];

        if (ui) ui.row(r, r0.x, r0.y, r0.w, r0.h, sel === 0, '#f0ca78');
        r.text('Riposa al Checkpoint', r0.x + 16, r0.y + 22, { size: 14, color: sel === 0 ? '#fff6e0' : '#e6dfd2', bold: true });
        r.text('Ripristina salute e risorse, salva la partita e risveglia i nemici', r0.x + 16, r0.y + 42, { size: 10.1, color: sel === 0 ? '#e7d0a0' : '#a8a0ae' });
        if (ui && sel === 0) ui.badge(r, r0.x + r0.w - 12, r0.y + 22, 'RIPOSA', '#f0ca78', 'right');

        if (ui) ui.row(r, r1.x, r1.y, r1.w, r1.h, sel === 1, tpCheck.ok ? '#8fd8ff' : '#8a7a82');
        r.text('Teletrasporto', r1.x + 16, r1.y + 22, { size: 14, color: !tpCheck.ok ? '#8e8490' : (sel === 1 ? '#eef9ff' : '#e0dde8'), bold: sel === 1 });
        r.text(tpCheck.ok
          ? `Viaggia tra i ${list.length} checkpoint attivati`
          : tpCheck.reason, r1.x + 16, r1.y + 42, { size: 10.1, color: tpCheck.ok ? (sel === 1 ? '#b8e8ff' : '#9ca8b8') : '#d08892' });
        if (ui && tpCheck.ok) ui.badge(r, r1.x + r1.w - 12, r1.y + 22, `${list.length}/${LIST.length}`, '#8fd8ff', 'right');

        if (ui) ui.row(r, r2.x, r2.y, r2.w, r2.h, sel === 2, '#cfd5e0');
        r.text('Alzati e continua', r2.x + 16, r2.y + 20, { size: 13.5, color: sel === 2 ? '#ffffff' : '#d0cbd6', bold: sel === 2 });
        r.text('Torna subito all’esplorazione', r2.x + 16, r2.y + 36, { size: 9.8, color: '#9c95a6' });
      } else {
        const list = activatedList(g);
        const sel = Math.max(0, Math.min(list.length, Number(scene.checkpointTravelSel) || 0));
        if (!list.length) {
          r.text('Nessun checkpoint attivo.', 480, 262, { size: 13, align: 'center', color: '#b5aebc' });
        } else {
          list.forEach((dest, k) => {
            const ry = M.travelRowsStartY + k * (M.travelRowH + M.travelRowGap);
            if (ry + M.travelRowH > M.travelBackY - 4) return;
            const here = dest.zone === scene.zoneId;
            const active = sel === k;
            const zName = (typeof WORLD_ZONES !== 'undefined' && WORLD_ZONES[dest.zone]) ? WORLD_ZONES[dest.zone].name : dest.zone;
            if (ui) ui.row(r, M.x + 26, ry, M.w - 52, M.travelRowH, active, here ? '#e7c982' : '#8fd8ff');
            r.text(dest.name, M.x + 42, ry + 16, { size: 12.6, color: here ? '#f6e2ab' : (active ? '#fff' : '#e6dfd2'), bold: active || here });
            r.text(zName, M.x + 42, ry + 31, { size: 9.4, color: here ? '#c9b482' : '#a0a8b8' });
            if (ui) ui.badge(r, M.x + M.w - 38, ry + 20, here ? 'QUI' : 'VIAGGIA', here ? '#e7c982' : '#8fd8ff', 'right');
          });
        }
        const backSel = sel === list.length;
        if (ui) ui.row(r, M.x + 26, M.travelBackY, M.w - 52, M.travelBackH, backSel, '#cfd5e0');
        r.text('← Indietro', 480, M.travelBackY + 21, { size: 12, align: 'center', color: backSel ? '#fff' : '#d0cbd6', bold: backSel });
      }

      const hint = g.input.touchMode
        ? 'Tocca un’opzione o fuori dal pannello per chiudere'
        : g.input.gpActive
          ? `[↑/↓] Seleziona · [${g.input.prompt('confirm')}] Conferma · [${g.input.prompt('close')}] ${view === 'travel' ? 'Indietro' : 'Chiudi'}`
          : `[↑/↓ o Mouse] Seleziona · [Invio / Click] Conferma · [Esc] ${view === 'travel' ? 'Indietro' : 'Chiudi'}`;
      r.text(hint, 480, M.y + M.h - 14, { size: 9.8, align: 'center', color: '#cfc4b2' });
    };
    r.ui(480, 270, () => (ui && ui.modalOpen) ? ui.modalOpen(r, scene.modalFadeT, renderBody) : renderBody());
  }

  window.Checkpoints = {
    LIST, BY_ID, BY_ZONE, MENU_BOX,
    BASE_NORM_Y, CRYSTAL_NORM_X, CRYSTAL_NORM_Y, FOOTPRINT_NORM_Y,
    ensureState, byId, forZone, isActivated, activatedList,
    activate, setLast, canTeleport,
    resolveRespawn, serialize, hydrate, layout, hitScreenBox,
    draw, drawLight, drawRestOverlay, drawMenu
  };
})();
