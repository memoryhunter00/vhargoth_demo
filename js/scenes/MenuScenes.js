class TitleScene {
  constructor(game) { this.game = game; this.t = 0; }
  update(dt) { this.t += dt; }
  draw(r) {
    r.clear('#040307');
    for (let k = 0; k < 75; k++) r.rect((k * 137) % U.W, (k * 71 - this.t * 8 * (1 + k % 3) + 5400) % U.H, 2, 2, k % 3 === 0 ? '#e04f6b' : '#cfd5e0', .42);
    r.light(480, 270, 340, '#6e1024', 0.22);
    AsciiFX.titleBackdrop(r, this.t);
    AsciiFX.art(r, 'soul', 120, 270, { size: 14, color: '#e6ebf2', glow: '#b8c4d8', alpha: 0.55, t: this.t, wave: 2 });
    AsciiFX.art(r, 'soul', 840, 270, { size: 14, color: '#ff8fa3', glow: '#c4233e', alpha: 0.55, t: this.t + 1.5, wave: 2 });
    AsciiFX.prop(r, 'deadTree', 220, 480, this.t, '#4a323c', { alpha: 0.5 });
    AsciiFX.prop(r, 'deadTree', 740, 480, this.t, '#4a323c', { alpha: 0.5 });
    r.vignette(0.55);
  }
}

// Sequenza cerimoniale dopo ogni boss principale: PURIFICARE vs ASSORBIRE.
// Preserva integralmente la logica narrativa, lo spostamento dell'anima, le reliquie e il salvataggio.
// Non auto-attiva l'altare della Boss Remembrance: il giocatore dovrà prima attivarlo nell'arena!
class ChoiceScene {
  constructor(game, key, returnZone) {
    this.game = game; this.key = key; this.returnZone = returnZone;
    this.L = (typeof LORE !== 'undefined' && LORE[key]) || { name: key, pure: { name: 'Reliquia Pura', lore: '' }, dark: { name: 'Reliquia Oscura', lore: '' } };
    this.t = 0; this.sel = -1; // -1 nessuna pre-selezione, 0 pure, 1 dark
    this.picked = null; this.pickT = 0;
    this.motes = Array.from({ length: 64 }, (_, i) => ({
      side: i % 2, x: (i % 2 === 0 ? 40 + Math.random() * 410 : 510 + Math.random() * 410),
      y: Math.random() * U.H, vy: 18 + Math.random() * 34, s: 1 + Math.random() * 2.2, ph: Math.random() * 6.28
    }));
  }
  update(dt) {
    this.t += dt;
    for (const m of this.motes) {
      m.y -= m.vy * dt;
      if (m.y < -10) { m.y = U.H + 10; m.x = m.side === 0 ? 40 + Math.random() * 410 : 510 + Math.random() * 410; }
    }
    if (this.picked) {
      this.pickT += dt;
      if (this.pickT >= 1.15) this.commitPick(this.picked);
      return;
    }
    if (this.t < 0.45) return; // breve respiro cinematografico d'ingresso
    const i = this.game.input;
    // Aggiornamento hover mouse (non sovrascrive se si usa tastiera/controller)
    if (i.mouseAim && !i.touchMode) {
      const mx = i.mouse.x, my = i.mouse.y;
      if (my >= 182 && my <= 432) {
        if (mx >= 68 && mx <= 448) this.sel = 0;
        else if (mx >= 512 && mx <= 892) this.sel = 1;
      }
    }
    if (i.hit('ArrowLeft')) this.sel = 0;
    else if (i.hit('ArrowRight')) this.sel = 1;
    if (i.hit('KeyP') || i.hit('Digit1')) { this.triggerPick('pure'); return; }
    if (i.hit('KeyA') || i.hit('Digit2')) { this.triggerPick('dark'); return; }
    if ((i.hit('Enter') || i.hit('Space')) && this.sel >= 0) {
      this.triggerPick(this.sel === 0 ? 'pure' : 'dark'); return;
    }
    if (i.mouse.clicked) {
      const mx = i.mouse.x, my = i.mouse.y;
      if (i.touchMode) {
        this.triggerPick(mx < 480 ? 'pure' : 'dark');
      } else if (my >= 182 && my <= 432) {
        if (mx >= 68 && mx <= 448) this.triggerPick('pure');
        else if (mx >= 512 && mx <= 892) this.triggerPick('dark');
      }
    }
  }
  triggerPick(t) {
    if (this.picked) return;
    this.picked = t; this.pickT = 0; this.sel = t === 'pure' ? 0 : 1;
    if (window.AudioFX) AudioFX.play(t === 'pure' ? 'choice_pure' : 'choice_dark');
  }
  // Identico alla logica originale, preservando lore, corruzione, essenze, reliquia e respawn sicuro.
  pick(t) { this.commitPick(t); }
  commitPick(t) {
    const g = this.game, p = g.player, it = this.L[t];
    const BOSS_ESSENCE = { rabbia: 260, paura: 310, druida_corazzato: 320, avidita: 340, invidia: 360, regina_rose: 480 };
    const baseEssence = BOSS_ESSENCE[this.key] != null ? BOSS_ESSENCE[this.key] : (220 + g.stage * 45);
    g.soul.shift(t === 'pure' ? -20 : 10);
    p.addEssence(baseEssence + (t === 'dark' ? 45 : 0));
    const itemKey = this.key + '_' + t;
    if (!p.items.some(x => x.key === itemKey)) {
      p.items.push({ ...it, key: itemKey, sub: t === 'pure' ? 'Reliquia Pura' : 'Reliquia Oscura', equip: t === 'dark' });
    }
    const Z = WORLD_ZONES[this.returnZone];
    // Aggiorna punto di respawn sicuro nell'arena senza segnare ancora l'altare come attivato per la Boss Remembrance
    if (Z && Z.bonfire) g.bonfire = { zone: this.returnZone, x: Z.bonfire.x, y: Z.bonfire.y + 65 };
    p.heal();
    Save.write(g);
    const done = () => g.setScene(new WorldScene(g, this.returnZone, Z.bonfire.x, Z.bonfire.y + 65, { respawnFade: 0.65, showAreaTitle: false }));
    if (window.SoulRiteScene) {
      g.setScene(new SoulRiteScene(g, { bossKey: this.key, mode: t, item: it, returnZone: this.returnZone, onDone: done }));
    } else {
      g.setScene(new CutsceneScene(
        g,
        [{ text: `Ottieni: ${it.name}. ${it.lore}`, bg: t === 'pure' ? '#141722' : '#240710' }],
        done,
        t
      ));
    }
  }
  draw(r) {
    const G = r.g, t = this.t, ui = window.GothicUI, S = ui ? ui.SERIF : 'Georgia, serif';
    const fadeIn = U.clamp(t / 0.85, 0, 1);
    const focus = this.sel === 0 ? -1 : this.sel === 1 ? 1 : 0;

    // Sfondo ossidiana bipartito (luce argento-avorio a sinistra, abisso cremisi a destra)
    r.clear('#050307');
    const bgL = G.createRadialGradient(255, 295, 20, 255, 295, 420);
    bgL.addColorStop(0, `rgba(232, 222, 192, ${0.14 + (focus < 0 ? 0.14 : 0)})`);
    bgL.addColorStop(1, 'rgba(0,0,0,0)');
    G.fillStyle = bgL; G.fillRect(0, 0, 560, U.H);
    const bgR = G.createRadialGradient(705, 295, 20, 705, 295, 420);
    bgR.addColorStop(0, `rgba(196, 35, 62, ${0.18 + (focus > 0 ? 0.16 : 0)})`);
    bgR.addColorStop(1, 'rgba(0,0,0,0)');
    G.fillStyle = bgR; G.fillRect(400, 0, 560, U.H);

    // Particelle tematiche: luce ascendente a sinistra, braci cremisi a destra
    for (const m of this.motes) {
      const a = (0.28 + 0.35 * Math.sin(t * 2.2 + m.ph)) * (m.side === 0 ? (focus > 0 ? 0.45 : 1) : (focus < 0 ? 0.45 : 1));
      r.circle(m.x + Math.sin(t * 1.4 + m.ph) * 6, m.y, m.s, m.side === 0 ? '#f2ead0' : '#ff4d6d', a);
    }

    // Linea verticale di separazione centrale
    const lgV = G.createLinearGradient(480, 150, 480, 455);
    lgV.addColorStop(0, 'rgba(216,222,232,0)');
    lgV.addColorStop(0.5, 'rgba(216,222,232,0.38)');
    lgV.addColorStop(1, 'rgba(216,222,232,0)');
    G.fillStyle = lgV; G.fillRect(479.5, 150, 1, 305);

    r.ui(480, 270, () => {
      // Intestazione centrale monumentale
      G.save();
      G.textAlign = 'center'; G.textBaseline = 'middle';
      G.font = `400 11px ${S}`;
      G.fillStyle = '#b9b2a8';
      G.fillText('SIGNORE CADUTO · IL PESO DELL’ANIMA', 480, 52);
      G.font = `400 32px ${S}`;
      G.fillStyle = '#efe7d6'; G.shadowColor = '#c4233e'; G.shadowBlur = 16;
      G.fillText(this.L.name.toUpperCase(), 480, 82);
      G.shadowBlur = 0;
      G.restore();
      if (ui) ui.divider(r, 480, 102, 240, '#c4233e', 0.8);

      // Bilancia dell'Anima con anteprima dell'esito
      const curC = this.game.soul.corruption;
      const previewC = this.sel === 0 ? U.clamp(curC - 20, 0, 100) : this.sel === 1 ? U.clamp(curC + 10, 0, 100) : curC;
      const bw = 380, bx = 480 - bw / 2, by = 128;
      G.save();
      G.fillStyle = 'rgba(10,7,14,0.85)'; G.fillRect(bx, by, bw, 10);
      const pureW = (1 - previewC / 100) * bw;
      G.fillStyle = '#e7d9b0'; G.fillRect(bx, by + 1, pureW, 8);
      G.fillStyle = '#9e1930'; G.fillRect(bx + pureW, by + 1, bw - pureW, 8);
      G.strokeStyle = 'rgba(216,222,232,0.55)'; G.lineWidth = 1; G.strokeRect(bx, by, bw, 10);
      // Indicatore posizione attuale vs prevista
      const pxCur = bx + (1 - curC / 100) * bw;
      G.fillStyle = '#fff'; G.fillRect(pxCur - 1, by - 4, 2, 18);
      G.font = `400 11px ${S}`; G.textAlign = 'center';
      const deltaTxt = this.sel === 0 ? `  →  ${Math.round(previewC)}% oscura (-20%)` : this.sel === 1 ? `  →  ${Math.round(previewC)}% oscura (+10%)` : '';
      G.fillStyle = this.sel === 0 ? '#f2ead0' : this.sel === 1 ? '#ff8fa3' : '#cfd5e0';
      G.fillText(`Anima attuale: ${Math.round(curC)}% oscura / ${Math.round(100 - curC)}% pura${deltaTxt}`, 480, by + 26);
      G.restore();

      // Due colonne / altari distinti
      const pSel = this.sel === 0, dSel = this.sel === 1;
      const pDim = this.picked === 'dark' ? 0.25 : 1, dDim = this.picked === 'pure' ? 0.25 : 1;

      // PURIFICARE (sinistra)
      G.save(); G.globalAlpha = pDim * fadeIn;
      if (ui) ui.panel(r, 68, 182, 380, 250, {
        accent: pSel ? '#f2ead0' : '#b8ad90',
        border: pSel ? 'rgba(255,245,214,0.88)' : 'rgba(216,208,185,0.42)',
        top: pSel ? 'rgba(54, 48, 34, 0.94)' : 'rgba(22, 20, 18, 0.92)',
        mid: 'rgba(13, 12, 15, 0.95)', bot: 'rgba(7, 6, 10, 0.96)'
      });
      AsciiFX.art(r, 'pure', 258, 240, { size: 11.5, color: '#fff3cc', glow: '#e7d294', t, wave: 1.1, alpha: pSel ? 1 : 0.78 });
      G.font = `400 22px ${S}`; G.textAlign = 'center'; G.fillStyle = pSel ? '#fffaf0' : '#e8dec0';
      G.shadowColor = '#e7d294'; G.shadowBlur = pSel ? 16 : 6;
      G.fillText('PURIFICARE', 258, 304); G.shadowBlur = 0;
      G.font = `italic 12.5px ${S}`; G.fillStyle = '#e7c982';
      G.fillText(`Reliquia: ${this.L.pure.name}`, 258, 328);
      r.wrap('«Sciogli il peso della colpa e restituisci pace al frammento.»', 258, 353, 330, 16, { size: 11, color: '#d4cfc2', align: 'center' });
      r.wrap('−20% Oscurità · +Vita massima e rigenerazione · Meno danno bruto', 258, 392, 340, 16, { size: 10.5, color: '#b5e3c6', align: 'center' });
      if (ui) ui.badge(r, 258, 418, this.game.input.gpActive ? `[← / ${this.game.input.prompt('confirm')}] SCEGLI` : '[P / 1] PURIFICA', '#f2ead0', 'center');
      G.restore();

      // ASSORBIRE (destra)
      G.save(); G.globalAlpha = dDim * fadeIn;
      if (ui) ui.panel(r, 512, 182, 380, 250, {
        accent: dSel ? '#ff4d6d' : '#9e1c34',
        border: dSel ? 'rgba(255,105,135,0.88)' : 'rgba(196,45,70,0.45)',
        top: dSel ? 'rgba(66, 16, 28, 0.94)' : 'rgba(26, 10, 16, 0.92)',
        mid: 'rgba(14, 7, 12, 0.95)', bot: 'rgba(7, 4, 8, 0.96)'
      });
      AsciiFX.art(r, 'dark', 702, 240, { size: 11.5, color: '#ff6b86', glow: '#c4233e', t, wave: 1.4, alpha: dSel ? 1 : 0.78 });
      G.font = `400 22px ${S}`; G.textAlign = 'center'; G.fillStyle = dSel ? '#fff0f3' : '#f2c0ca';
      G.shadowColor = '#e0143c'; G.shadowBlur = dSel ? 16 : 6;
      G.fillText('ASSORBIRE', 702, 304); G.shadowBlur = 0;
      G.font = `italic 12.5px ${S}`; G.fillStyle = '#ff8fa3';
      G.fillText(`Reliquia: ${this.L.dark.name}`, 702, 328);
      r.wrap('«Fa’ tua la sua fame: la cicatrice diventa lama e volontà.»', 702, 353, 330, 16, { size: 11, color: '#d9c6cc', align: 'center' });
      r.wrap('+10% Oscurità · +30 Essenze bonus · +Danno · Meno resistenza', 702, 392, 340, 16, { size: 10.5, color: '#ff9eb0', align: 'center' });
      if (ui) ui.badge(r, 702, 418, this.game.input.gpActive ? `[→ / ${this.game.input.prompt('confirm')}] SCEGLI` : '[A / 2] ASSORBI', '#ff5d7a', 'center');
      G.restore();

      r.text(this.game.input.touchMode ? 'Tocca a sinistra per Purificare · a destra per Assorbire'
        : '[←/→] Seleziona · [Invio] Conferma · [P/A] Scelta diretta', 480, 468, { size: 11, align: 'center', color: '#9b95a3' });
      r.text('Dopo il rito, attiva l’altare nell’arena per risvegliare la Rimembranza del boss.', 480, 492, { size: 10, align: 'center', color: '#787282' });
    });

    // Dissolvenza d'ingresso / fioritura o eclissi alla conferma
    if (fadeIn < 1) r.rect(0, 0, U.W, U.H, '#000', 1 - fadeIn);
    if (this.picked) {
      const u = U.clamp(this.pickT / 1.15, 0, 1);
      r.rect(0, 0, U.W, U.H, this.picked === 'pure' ? '#f5ecd4' : '#3a0410', Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.45);
      r.rect(0, 0, U.W, U.H, '#000', Math.pow(u, 1.5));
    }
  }
}

// Schermata di morte cinematografica ispirata a Dark Souls, nell'identità cremisi/argento/nero di Vargoth.
class GameOverScene {
  constructor(game, zoneId, opts = {}) {
    this.game = game; this.zoneId = zoneId; this.opts = opts || {};
    this.snapshot = opts.snapshot || null;
    this.t = 0; this.leaving = null; this.leaveT = 0;
    this.ash = Array.from({ length: 52 }, () => ({
      x: Math.random() * U.W, y: Math.random() * U.H,
      vx: 6 + Math.random() * 14, vy: -10 - Math.random() * 20,
      s: 1 + Math.random() * 2.1, a: 0.2 + Math.random() * 0.45,
      col: Math.random() < 0.35 ? '#c4233e' : '#cfd5e0'
    }));
    if (window.AudioFX) {
      AudioFX.play('death');
      if (AudioFX.currentAudio && !AudioFX.currentAudio.paused) AudioFX.fade(AudioFX.currentAudio, 0.08, 1200);
    }
  }
  respawn(targetMode) {
    if (this.leaving) return;
    this.leaving = targetMode; this.leaveT = 0;
  }
  commitRespawn() {
    const g = this.game, p = g.player;
    p.heal();
    p.lockedTarget = null; p.combatT = 0; p.dash = 0; p.slashT = 0; p.novaT = 0;
    const target = window.Checkpoints
      ? Checkpoints.resolveRespawn(g)
      : (g.bonfire || { zone: 'tut_1', x: TUT_START.x, y: TUT_START.y });
    Save.write(g);
    g.setScene(new WorldScene(g, target.zone, target.x, target.y, { respawnFade: 0.85, showAreaTitle: true }));
  }
  update(dt) {
    this.t += dt;
    for (const a of this.ash) {
      a.x += a.vx * dt; a.y += a.vy * dt;
      if (a.y < -12) { a.y = U.H + 12; a.x = Math.random() * U.W; }
      if (a.x > U.W + 12) a.x = -12;
    }
    if (this.leaving) {
      this.leaveT += dt;
      if (this.leaveT >= 0.85) this.commitRespawn(this.leaving);
      return;
    }
    const i = this.game.input, tap = i.touchMode && i.mouse.clicked;
    if (this.t >= 1.7) {
      if (i.hit('KeyR') || i.hit('Enter') || i.hit('Space') || i.hit('Escape') || tap) this.respawn('checkpoint');
      else if (this.t >= 5.6) this.respawn('checkpoint'); // transizione fluida automatica dopo la sequenza
    }
  }
  draw(r) {
    const G = r.g, t = this.t, S = window.GothicUI ? GothicUI.SERIF : 'Georgia, serif';
    const darken = U.clamp(t / 1.45, 0, 1);
    const titleIn = U.clamp((t - 0.55) / 1.5, 0, 1);
    const titleEase = titleIn * titleIn * (3 - 2 * titleIn);
    const subIn = U.clamp((t - 2.0) / 0.9, 0, 1);

    // 1. Ambiente di gioco che si oscura progressivamente
    if (this.snapshot) {
      G.save();
      G.drawImage(this.snapshot, 0, 0, U.W, U.H);
      G.restore();
    } else {
      r.clear('#0c0508');
    }
    r.rect(0, 0, U.W, U.H, '#040205', 0.28 + darken * 0.62);
    // Vignetta cremisi-ossidiana profonda
    const vg = G.createRadialGradient(480, 270, 90, 480, 270, 560);
    vg.addColorStop(0, `rgba(60, 4, 16, ${0.08 * darken})`);
    vg.addColorStop(0.65, `rgba(12, 2, 6, ${0.45 * darken})`);
    vg.addColorStop(1, `rgba(0, 0, 0, ${0.9 * darken})`);
    G.fillStyle = vg; G.fillRect(0, 0, U.W, U.H);

    // 2. Cenere e braci cremisi lente
    for (const a of this.ash) {
      r.circle(a.x, a.y, a.s, a.col, a.a * Math.min(1, t / 0.8));
    }

    // 3. Fascia centrale e scritta «SEI MORTO» monumentale
    if (titleEase > 0.005) {
      const bandH = 128;
      const band = G.createLinearGradient(0, 270 - bandH / 2, 0, 270 + bandH / 2);
      band.addColorStop(0, 'rgba(0,0,0,0)');
      band.addColorStop(0.28, `rgba(4,2,6,${0.76 * titleEase})`);
      band.addColorStop(0.5, `rgba(12,2,6,${0.92 * titleEase})`);
      band.addColorStop(0.72, `rgba(4,2,6,${0.76 * titleEase})`);
      band.addColorStop(1, 'rgba(0,0,0,0)');
      G.fillStyle = band; G.fillRect(0, 270 - bandH / 2, U.W, bandH);

      const lineHalf = 290 * titleEase;
      if (window.GothicUI) {
        GothicUI.divider(r, 480, 218, lineHalf, '#b01e36', 0.82 * titleEase);
        GothicUI.divider(r, 480, 322, lineHalf, '#b01e36', 0.82 * titleEase);
      }

      const txt = 'SEI MORTO';
      const size = 60;
      const spEm = 0.20 + 0.14 * U.clamp((t - 0.55) / 4.0, 0, 1);
      G.save();
      G.font = `400 ${size}px ${S}`;
      G.textBaseline = 'middle'; G.textAlign = 'left';
      let totalW = 0;
      for (const ch of txt) totalW += G.measureText(ch).width + size * spEm;
      totalW -= size * spEm;
      G.globalAlpha = titleEase;
      G.shadowColor = '#c4233e'; G.shadowBlur = 24;
      G.fillStyle = '#c4233e';
      let x = 480 - totalW / 2;
      for (const ch of txt) { G.fillText(ch, x, 271); x += G.measureText(ch).width + size * spEm; }
      // Riflesso argento-cremisi interno sottile
      G.shadowBlur = 8; G.shadowColor = 'rgba(235, 220, 225, 0.35)';
      G.fillStyle = '#e03e56';
      x = 480 - totalW / 2;
      for (const ch of txt) { G.fillText(ch, x, 270); x += G.measureText(ch).width + size * spEm; }
      G.restore();
    }

    // 4. Essenze cadute e comandi respawn
    if (subIn > 0.01) {
      G.save(); G.globalAlpha = subIn;
      const bs = this.game.bloodstain;
      if (bs && bs.amount > 0) {
        const zn = (WORLD_ZONES[bs.zone] || {}).name || bs.zone;
        r.text(`✦ ${bs.amount} Essenze perdute in: ${zn}`, 480, 358, { size: 12.5, align: 'center', color: '#e7c982' });
      }
      const sp = window.Checkpoints ? Checkpoints.resolveRespawn(this.game) : { name: 'Atrio del Risveglio' };
      const destLabel = sp.name || 'Atrio del Risveglio';
      const prompt = this.game.input.touchMode ? `Tocca per risorgere presso: ${destLabel}`
        : this.game.input.gpActive
          ? `[${this.game.input.prompt('confirm')}] Risorgi presso: ${destLabel}`
          : `[R / Invio / Spazio] Risorgi presso: ${destLabel}`;
      r.text(prompt, 480, 392, { size: 11.5, align: 'center', color: '#cfd5e0' });
      G.restore();
    }

    // 5. Transizione fluida al nero verso il respawn
    if (this.leaving) {
      const f = U.clamp(this.leaveT / 0.85, 0, 1);
      r.rect(0, 0, U.W, U.H, '#000', f * f);
    }
  }
}

class EndScene {
  constructor(game) {
    this.game = game; this.t = 0;
    this.motes = Array.from({ length: 42 }, (_, k) => ({
      x: (k * 137) % U.W, y: (k * 89) % U.H,
      v: 10 + (k % 4) * 7, s: 1 + (k % 3) * 0.6,
      col: k % 3 === 0 ? '#e7c982' : k % 2 === 0 ? '#c4233e' : '#cfd5e0'
    }));
  }
  update(dt) { this.t += dt; if (this.game.input.hit('Enter') || (this.game.input.touchMode && this.game.input.mouse.clicked)) location.reload(); }
  draw(r) {
    r.clear('#040307');
    const G = r.g, s = this.game.soul, ui = window.GothicUI, S = ui ? ui.SERIF : 'Georgia, serif';
    const rg = G.createRadialGradient(480, 240, 40, 480, 240, 460);
    rg.addColorStop(0, 'rgba(130, 22, 42, 0.24)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    G.fillStyle = rg; G.fillRect(0, 0, U.W, U.H);
    for (const m of this.motes) {
      r.circle(m.x, (m.y - this.t * m.v + 5400) % U.H, m.s, m.col, 0.34);
    }
    r.ui(480, 270, () => {
      if (ui) ui.panel(r, 170, 56, 620, 420, { accent: s.glow || '#c4233e' });
      AsciiFX.art(r, 'final_' + s.ending, 480, 148, { size: 15, color: s.glow, glow: s.glow, t: this.t, wave: 1.5 });
      if (ui) ui.divider(r, 480, 222, 220, '#c4233e', 0.82);
      G.save(); G.font = `400 32px ${S}`; G.textAlign = 'center'; G.fillStyle = '#efe7d6'; G.shadowColor = s.glow; G.shadowBlur = 18;
      G.fillText('FINE DELLA CRONACA', 480, 266); G.restore();
      r.text(s.label, 480, 306, { size: 14, align: 'center', color: s.glow, bold: true });
      const prompt = this.game.input.touchMode ? 'Tocca per tornare al Titolo'
        : this.game.input.gpActive ? `[${this.game.input.prompt('confirm')}] Torna al Titolo`
          : '[Invio] Torna al Titolo';
      if (ui) ui.button(r, 355, 366, 250, 42, prompt, true, 'gold');
      else r.text(prompt, 480, 384, { align: 'center', color: '#cfd5e0' });
    });
  }
}
