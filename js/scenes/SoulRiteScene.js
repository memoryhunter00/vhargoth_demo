// Sequenze cinematografiche personalizzate per PURIFICAZIONE e ASSORBIMENTO delle anime dei boss principali.
// - Ogni boss ha palette, motivo particellare (petali, braci, occhi d'ombra, prismi cristallini, scintille auree) e sottotitolo.
// - Purificazione: frattura della corruzione → trasfigurazione radiosa → liberazione e rinascita.
// - Assorbimento: resistenza dell'anima → vortice energetico verso il protagonista → implosione e appropriazione di potere.
// - Durata ~5.4 s, accelerabile/saltabile dopo 1.5 s con Conferma/Invio/Spazio/E/Click.
// - Pool particelle fisso (nessun GC spike) e zero modifiche alla logica di gameplay (gestita in ChoiceScene.commitPick).
class SoulRiteScene {
  static THEMES = {
    regina_rose: {
      sub: 'Sovrana del Giardino di Vetro',
      pure: { bgA: '#1d141c', bgB: '#08050a', core: '#fff5e0', halo: '#ffb0c4', accent: '#e7c982', dark: '#4e0d20', shape: 'petal' },
      dark: { bgA: '#2a0612', bgB: '#060205', core: '#e01e44', halo: '#7a0a24', accent: '#ff7090', dark: '#28030c', shape: 'thorn' }
    },
    rabbia: {
      sub: 'La Fiamma Inquieta',
      pure: { bgA: '#22160c', bgB: '#070506', core: '#fff2d6', halo: '#ffb74d', accent: '#ffe082', dark: '#5e1a0a', shape: 'ember' },
      dark: { bgA: '#2f0904', bgB: '#070202', core: '#ff4500', halo: '#8a1204', accent: '#ff9e60', dark: '#2a0602', shape: 'shard' }
    },
    paura: {
      sub: 'Lo Sguardo Insonne',
      pure: { bgA: '#121626', bgB: '#05060b', core: '#edf2ff', halo: '#9fa8da', accent: '#d8dee8', dark: '#241a46', shape: 'wisp' },
      dark: { bgA: '#18092c', bgB: '#040208', core: '#8d62dc', halo: '#2a0d54', accent: '#c6a9ff', dark: '#120522', shape: 'eye' }
    },
    invidia: {
      sub: 'La Radice Speculare',
      pure: { bgA: '#0d201a', bgB: '#040807', core: '#e6fff3', halo: '#80cbc4', accent: '#b9f6ca', dark: '#13422c', shape: 'prism' },
      dark: { bgA: '#072415', bgB: '#020705', core: '#00c853', halo: '#0b4a28', accent: '#69f0ae', dark: '#041a0e', shape: 'prism' }
    },
    avidita: {
      sub: 'Il Peso d’Oro',
      pure: { bgA: '#241c0c', bgB: '#070604', core: '#fffce0', halo: '#ffe082', accent: '#ffffff', dark: '#5c400a', shape: 'spark' },
      dark: { bgA: '#2a1804', bgB: '#070402', core: '#ffb300', halo: '#6d3e04', accent: '#ffe072', dark: '#291502', shape: 'shard' }
    },
    druida_corazzato: {
      sub: 'Il Custode della Selva',
      pure: { bgA: '#162010', bgB: '#050805', core: '#f2ffe0', halo: '#aed581', accent: '#fff0b0', dark: '#2e3f16', shape: 'petal' },
      dark: { bgA: '#1c240c', bgB: '#050703', core: '#7cb342', halo: '#2f4510', accent: '#dce775', dark: '#141c06', shape: 'thorn' }
    }
  };

  constructor(game, opts = {}) {
    this.game = game;
    this.bossKey = opts.bossKey || 'default';
    this.mode = opts.mode === 'dark' ? 'dark' : 'pure';
    this.item = opts.item || { name: 'Reliquia', lore: '' };
    this.returnZone = opts.returnZone || 'santuario';
    this.onDone = opts.onDone || (() => {});
    const base = SoulRiteScene.THEMES[this.bossKey] || {
      sub: 'Frammento di Signore',
      pure: { bgA: '#18151d', bgB: '#060509', core: '#fff6e0', halo: '#e7d294', accent: '#cfd5e0', dark: '#3b1522', shape: 'spark' },
      dark: { bgA: '#260810', bgB: '#050205', core: '#c4233e', halo: '#660b1c', accent: '#ff5d7a', dark: '#24040a', shape: 'shard' }
    };
    this.theme = base[this.mode];
    this.bossSub = base.sub;
    this.bossName = ((typeof LORE !== 'undefined' && LORE[this.bossKey]) ? LORE[this.bossKey].name : this.bossKey);
    this.t = 0;
    this.dur = 5.4;
    this.leaving = false;
    this.leaveT = 0;
    this.climaxPlayed = false;
    this.shake = 0;
    this.em = 0;
    // Pool fisso di 180 particelle
    this.pool = [];
    for (let i = 0; i < 180; i++) this.pool.push({ on: false, type: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, s: 2, rot: 0, spin: 0, col: '#fff', a: 1, ph: 0 });
    this.rings = [];
    // Polvere ambientale iniziale
    this.dust = Array.from({ length: 42 }, () => ({
      x: Math.random() * U.W, y: Math.random() * U.H,
      vy: 10 + Math.random() * 20, s: 1 + Math.random() * 1.8, ph: Math.random() * 6.283
    }));
    if (window.AudioFX) AudioFX.play(this.mode === 'pure' ? 'rite_purify' : 'rite_absorb');
  }

  emit(type, x, y, vx, vy, life, s, col, a = 0.9) {
    for (const q of this.pool) {
      if (!q.on) {
        q.on = true; q.type = type; q.x = x; q.y = y; q.vx = vx; q.vy = vy;
        q.life = q.max = life; q.s = s; q.rot = Math.random() * 6.283; q.spin = (Math.random() - 0.5) * 6;
        q.col = col; q.a = a; q.ph = Math.random() * 6.283;
        return q;
      }
    }
    return null;
  }

  addRing(x, y, r, maxR, dur, col, lw = 2.5) {
    this.rings.push({ x, y, r, maxR, t: 0, dur, col, lw });
  }

  skipOrAdvance() {
    if (this.leaving) return;
    if (this.t < 3.45) {
      // Salta all'atto finale con la card reliquia
      this.t = 3.5;
      if (!this.climaxPlayed) this.triggerClimax();
      return;
    }
    this.leaving = true;
    this.leaveT = 0;
  }

  triggerClimax() {
    this.climaxPlayed = true;
    const th = this.theme;
    const cx = 480, cy = this.mode === 'pure' ? 208 : 318;
    this.shake = this.mode === 'dark' ? 14 : 6;
    if (window.AudioFX) AudioFX.play(this.mode === 'pure' ? 'rite_purify_climax' : 'rite_absorb_climax');
    this.addRing(cx, cy, 12, this.mode === 'pure' ? 420 : 390, 1.15, th.core, 3.8);
    this.addRing(cx, cy, 8, this.mode === 'pure' ? 300 : 280, 0.9, th.accent, 2.2);
    for (let i = 0; i < 68; i++) {
      const a = Math.random() * 6.283;
      const sp = (this.mode === 'pure' ? 80 : 120) + Math.random() * 240;
      this.emit(this.mode === 'pure' ? 1 : 2, cx, cy, Math.cos(a) * sp, Math.sin(a) * sp * (this.mode === 'pure' ? 0.85 : 0.7),
        0.75 + Math.random() * 0.9, 2.8 + Math.random() * 4.5, i % 3 === 0 ? th.core : (i % 3 === 1 ? th.accent : th.halo), 0.95);
    }
  }

  update(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.shake = Math.max(0, this.shake - 22 * dt);

    const i = this.game.input;
    const confirm = i.hit('Enter') || i.hit('Space') || i.hit('KeyE') || i.hit('Escape') || i.mouse.clicked;
    if (this.t >= 1.5 && confirm) this.skipOrAdvance();
    if (this.leaving) {
      this.leaveT += dt;
      if (this.leaveT >= 0.55) this.onDone();
      return;
    }

    const th = this.theme, cx = 480;
    const pure = this.mode === 'pure';
    const soulY = pure ? 210 : 164;
    const heroY = 326;

    // Polvere ambientale
    for (const d of this.dust) {
      d.y -= d.vy * dt;
      if (d.y < -8) { d.y = U.H + 8; d.x = Math.random() * U.W; }
    }

    // Emissioni orchestrate per atto
    this.em += dt;
    if (pure) {
      if (this.t < 1.55) {
        // Atto I: frammenti di corruzione si staccano e si dissolvono verso l'alto
        while (this.em > 0.045) {
          this.em -= 0.045;
          const a = Math.random() * 6.283, rad = 18 + Math.random() * 38;
          this.emit(0, cx + Math.cos(a) * rad, soulY + Math.sin(a) * rad * 0.7,
            Math.cos(a) * 42, -30 - Math.random() * 48, 0.8 + Math.random() * 0.6, 3 + Math.random() * 3.5, th.dark, 0.85);
          if (Math.random() < 0.45) {
            this.emit(1, cx + (Math.random() - 0.5) * 18, soulY + (Math.random() - 0.5) * 18,
              (Math.random() - 0.5) * 28, -55 - Math.random() * 55, 0.9, 2.5 + Math.random() * 2.5, th.core, 0.9);
          }
        }
      } else if (this.t < 3.35) {
        // Atto II: trasfigurazione luminosa e spirale di particelle del boss
        while (this.em > 0.032) {
          this.em -= 0.032;
          const a = this.t * 3.4 + Math.random() * 6.283, rad = 12 + Math.random() * 65;
          this.emit(1, cx + Math.cos(a) * rad, soulY + Math.sin(a) * rad * 0.55,
            Math.cos(a + 1.2) * 58, -42 - Math.random() * 62, 1.1 + Math.random() * 0.8, 3.2 + Math.random() * 3.8,
            Math.random() < 0.5 ? th.halo : th.accent, 0.92);
        }
        if (Math.random() < dt * 2.4) this.addRing(cx, soulY, 16, 190 + Math.random() * 70, 0.95, th.halo, 1.8);
      } else if (!this.climaxPlayed) {
        this.triggerClimax();
      }
    } else {
      if (this.t < 1.45) {
        // Atto I: resistenza violenta dell'anima del boss
        this.shake = Math.max(this.shake, 3.2);
        while (this.em > 0.05) {
          this.em -= 0.05;
          const a = Math.random() * 6.283;
          this.emit(2, cx, soulY, Math.cos(a) * (120 + Math.random() * 90), Math.sin(a) * (80 + Math.random() * 60),
            0.45 + Math.random() * 0.35, 2.5 + Math.random() * 3, Math.random() < 0.5 ? th.accent : th.core, 0.9);
        }
        if (Math.random() < dt * 3.2) this.addRing(cx, soulY, 18, 125, 0.48, th.accent, 2.0);
      } else if (this.t < 3.30) {
        // Atto II: vortice dinamico verso il protagonista
        this.shake = Math.max(this.shake, 4.5 + (this.t - 1.45) * 2.2);
        while (this.em > 0.022) {
          this.em -= 0.022;
          const spread = (Math.random() - 0.5) * 140;
          const sx = cx + spread * 0.45, sy = soulY + (Math.random() - 0.5) * 40;
          const q = this.emit(3, sx, sy, spread * 1.4, -20 + Math.random() * 40, 0.72 + Math.random() * 0.25,
            2.4 + Math.random() * 3.2, Math.random() < 0.45 ? th.core : (Math.random() < 0.75 ? th.accent : '#efe7d6'), 0.95);
          if (q) { q.tx = cx; q.ty = heroY; }
        }
        if (Math.random() < dt * 2.8) this.addRing(cx, heroY, 95, 18, 0.65, th.accent, 1.8);
      } else if (!this.climaxPlayed) {
        this.triggerClimax();
      }
    }

    // Aggiornamento pool particelle
    for (const q of this.pool) {
      if (!q.on) continue;
      q.life -= dt;
      if (q.life <= 0) { q.on = false; continue; }
      if (q.type === 3) {
        // Attrazione curve/spirale verso il protagonista
        const dx = q.tx - q.x, dy = q.ty - q.y;
        const d = Math.hypot(dx, dy) || 1;
        const pull = 560 + (1 - q.life / q.max) * 720;
        q.vx += (dx / d * pull - dy / d * 120) * dt;
        q.vy += (dy / d * pull + dx / d * 60) * dt;
        q.vx *= 0.92; q.vy *= 0.92;
        if (d < 14) { q.on = false; continue; }
      } else if (q.type === 1 && th.shape === 'petal') {
        q.vx += Math.sin(q.life * 5 + q.ph) * 38 * dt;
      } else if (q.type === 0) {
        q.vx *= 0.96;
      } else {
        q.vx *= 0.97; q.vy *= 0.97;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.rot += q.spin * dt;
    }

    // Onde/anelli
    for (const rg of this.rings) {
      rg.t += dt;
      const u = U.clamp(rg.t / rg.dur, 0, 1);
      rg.cur = rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - u, 3));
    }
    this.rings = this.rings.filter(rg => rg.t < rg.dur);
  }

  drawShape(G, q, shape) {
    G.save();
    G.translate(q.x, q.y);
    G.rotate(q.rot);
    G.fillStyle = q.col;
    if (shape === 'petal') {
      G.beginPath(); G.ellipse(0, 0, q.s * 1.45, q.s * 0.72, 0, 0, 6.2832); G.fill();
    } else if (shape === 'thorn' || shape === 'shard') {
      G.beginPath(); G.moveTo(-q.s * 0.5, -q.s * 0.45); G.lineTo(q.s * 1.8, 0); G.lineTo(-q.s * 0.5, q.s * 0.45); G.closePath(); G.fill();
    } else if (shape === 'prism') {
      G.beginPath(); G.moveTo(0, -q.s * 1.4); G.lineTo(q.s * 0.85, 0); G.lineTo(0, q.s * 1.4); G.lineTo(-q.s * 0.85, 0); G.closePath(); G.fill();
    } else if (shape === 'eye') {
      G.beginPath(); G.ellipse(0, 0, q.s * 1.35, q.s * 0.65, 0, 0, 6.2832); G.fill();
      G.fillStyle = '#09030e'; G.beginPath(); G.arc(0, 0, q.s * 0.36, 0, 6.2832); G.fill();
    } else {
      G.beginPath(); G.arc(0, 0, q.s, 0, 6.2832); G.fill();
    }
    G.restore();
  }

  draw(r) {
    const G = r.g, t = this.t, th = this.theme, ui = window.GothicUI, S = ui ? ui.SERIF : 'Georgia, serif';
    const pure = this.mode === 'pure';
    const cx = 480, soulY = pure ? 210 : 164, heroY = 326;
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;

    // 1. Sfondo dinamico atmosferico
    const bgPhase = U.clamp(t / 3.4, 0, 1);
    r.clear(th.bgB);
    const radBg = G.createRadialGradient(cx, pure ? soulY : (soulY + heroY) * 0.5, 20, cx, 270, 560);
    radBg.addColorStop(0, pure ? `rgba(235, 224, 196, ${0.1 + 0.22 * bgPhase})` : `rgba(180, 26, 52, ${0.14 + 0.2 * bgPhase})`);
    radBg.addColorStop(0.55, th.bgA);
    radBg.addColorStop(1, th.bgB);
    G.fillStyle = radBg; G.fillRect(0, 0, U.W, U.H);

    // Fasci radiali nella Purificazione (Atto II & III)
    if (pure && t > 1.3) {
      const rayA = U.clamp((t - 1.3) / 1.4, 0, 1) * 0.22;
      G.save();
      G.translate(cx + sx, soulY + sy);
      G.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 10; k++) {
        const ang = t * 0.14 + (k * Math.PI * 2) / 10;
        const lg = G.createLinearGradient(0, 0, Math.cos(ang) * 440, Math.sin(ang) * 440);
        lg.addColorStop(0, `rgba(255,244,210,${rayA})`);
        lg.addColorStop(1, 'rgba(255,244,210,0)');
        G.strokeStyle = lg; G.lineWidth = 14 + (k % 2) * 10;
        G.beginPath(); G.moveTo(0, 0); G.lineTo(Math.cos(ang) * 440, Math.sin(ang) * 440); G.stroke();
      }
      G.restore();
    }

    // Polvere ambientale
    for (const d of this.dust) {
      r.circle(d.x, d.y, d.s, pure ? th.core : th.accent, 0.22 + 0.18 * Math.sin(t * 2 + d.ph));
    }

    G.save();
    G.translate(sx, sy);

    // 2. Anelli / onde d'urto
    for (const rg of this.rings) {
      const a = Math.max(0, 1 - rg.t / rg.dur);
      G.save();
      G.globalAlpha = a * 0.78;
      G.strokeStyle = rg.col;
      G.lineWidth = rg.lw * (0.4 + 0.6 * a);
      G.beginPath(); G.ellipse(rg.x, rg.y, rg.cur, rg.cur * 0.68, 0, 0, 6.2832); G.stroke();
      G.restore();
    }

    // 3. Nucleo dell'anima del boss
    const coreShrink = !pure && t > 1.45 ? U.clamp(1 - (t - 1.45) / 1.85, 0, 1) : 1;
    if (coreShrink > 0.02) {
      const pulse = 1 + Math.sin(t * (pure ? 4.2 : 9.5)) * 0.09;
      const soulR = (pure ? 34 + bgPhase * 12 : 34 * coreShrink) * pulse;
      const jitterX = (!pure && t < 2.6) ? Math.sin(t * 42) * 3.5 : 0;
      const sg = G.createRadialGradient(cx + jitterX, soulY, 2, cx + jitterX, soulY, soulR * 2.9);
      sg.addColorStop(0, pure && t > 1.6 ? '#ffffff' : th.core);
      sg.addColorStop(0.38, th.halo);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      G.fillStyle = sg; G.beginPath(); G.arc(cx + jitterX, soulY, soulR * 2.9, 0, 6.2832); G.fill();

      // Sigillo ASCII al centro del nucleo
      const artKey = pure ? (t < 1.5 ? 'soul' : 'pure') : 'dark';
      AsciiFX.art(r, artKey, cx + jitterX, soulY, {
        size: (pure ? 8.5 + bgPhase * 1.8 : 9 * coreShrink),
        color: pure && t > 1.6 ? th.core : th.accent,
        glow: th.halo, t, wave: pure ? 1.1 : 2.1, alpha: U.clamp(coreShrink * 1.2, 0, 1)
      });

      // Spire di corruzione (Atto I Purificazione)
      if (pure && t < 2.1) {
        const corA = U.clamp(1 - (t - 0.6) / 1.5, 0, 1);
        G.save(); G.strokeStyle = th.dark; G.lineWidth = 2.6; G.globalAlpha = corA * 0.85;
        for (let k = 0; k < 4; k++) {
          const a0 = t * 2.2 + k * Math.PI * 0.5;
          G.beginPath(); G.arc(cx, soulY, 44 + (1 - corA) * 26, a0, a0 + 1.05); G.stroke();
        }
        G.restore();
      }
    }

    // 4. Protagonista / Recettore di potere (solo in Assorbimento)
    if (!pure) {
      const charge = U.clamp((t - 1.35) / 1.95, 0, 1);
      AsciiFX.ritualCircle(r, cx, heroY + 14, 48 + charge * 42, -t * (1.2 + charge * 2.4), th.accent, ['✦', '·', '+', '*']);
      const hg = G.createRadialGradient(cx, heroY, 4, cx, heroY, 48 + charge * 78);
      hg.addColorStop(0, `rgba(255, 220, 228, ${0.15 + charge * 0.5})`);
      hg.addColorStop(0.45, `rgba(196, 35, 62, ${0.22 + charge * 0.45})`);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      G.fillStyle = hg; G.beginPath(); G.arc(cx, heroY, 48 + charge * 78, 0, 6.2832); G.fill();

      // Sagoma stilizzata del protagonista che accoglie l'energia
      G.save();
      G.fillStyle = '#09050c'; G.strokeStyle = charge > 0.2 ? th.accent : '#8d8698'; G.lineWidth = 1.6;
      G.beginPath(); G.arc(cx, heroY - 22, 9, 0, 6.2832); G.fill(); G.stroke();
      G.beginPath(); G.moveTo(cx - 18, heroY + 18); G.lineTo(cx - 11, heroY - 12); G.lineTo(cx + 11, heroY - 12); G.lineTo(cx + 18, heroY + 18); G.closePath(); G.fill(); G.stroke();
      G.restore();
    }

    // 5. Particelle del rito
    for (const q of this.pool) {
      if (!q.on) continue;
      const u = Math.max(0, q.life / q.max);
      G.save(); G.globalAlpha = q.a * Math.min(1, u * 2.4);
      if (q.type === 1 || q.type === 2 || q.type === 3) G.globalCompositeOperation = 'lighter';
      this.drawShape(G, q, q.type === 0 ? 'shard' : th.shape);
      G.restore();
    }

    // Lampo del climax
    if (this.climaxPlayed && t < 4.15) {
      const f = Math.max(0, 1 - (t - 3.35) / 0.8);
      if (f > 0) r.rect(-20, -20, U.W + 40, U.H + 40, pure ? '#fff8e8' : th.core, f * f * (pure ? 0.55 : 0.42));
    }
    G.restore();

    // 6. Intestazione discreta durante il rito + Card finale reliquia
    const capIn = U.clamp(t / 0.7, 0, 1);
    const title = pure ? 'ANIMA PURIFICATA' : 'ANIMA ASSORBITA';
    G.save();
    G.globalAlpha = capIn * (t > 3.55 ? 0.35 : 1);
    G.textAlign = 'center'; G.textBaseline = 'middle';
    G.font = `400 11px ${S}`; G.fillStyle = th.accent;
    G.fillText(`${this.bossName.toUpperCase()} · ${this.bossSub.toUpperCase()}`, cx, 44);
    G.font = `400 28px ${S}`; G.fillStyle = '#efe7d6'; G.shadowColor = th.halo; G.shadowBlur = 14;
    G.fillText(title, cx, 74);
    G.restore();
    if (ui) ui.divider(r, cx, 94, 210 * capIn, pure ? th.accent : th.core, 0.75 * capIn);

    if (t >= 3.55) {
      const cardIn = U.clamp((t - 3.55) / 0.65, 0, 1);
      const ease = cardIn * cardIn * (3 - 2 * cardIn);
      r.ui(cx, 270, () => {
        G.save(); G.globalAlpha = ease;
        const cw = 640, ch = 152, bx = cx - cw / 2, by = 326 - ch * 0.12;
        if (ui) {
          ui.panel(r, bx, by, cw, ch, {
            accent: pure ? th.accent : th.core,
            top: pure ? 'rgba(28, 25, 20, 0.94)' : 'rgba(34, 10, 18, 0.94)',
            mid: 'rgba(11, 8, 14, 0.96)', bot: 'rgba(6, 4, 9, 0.98)'
          });
        } else {
          r.rect(bx, by, cw, ch, '#0c0810', 0.94);
        }
        G.textAlign = 'center'; G.textBaseline = 'middle';
        G.font = `400 10.5px ${S}`; G.fillStyle = th.accent;
        G.fillText(pure ? 'RELIQUIA PURA OTTENUTA' : 'RELIQUIA OSCURA OTTENUTA', cx, by + 26);
        G.font = `400 22px ${S}`; G.fillStyle = '#efe7d6'; G.shadowColor = th.halo; G.shadowBlur = 10;
        G.fillText(this.item.name, cx, by + 54);
        G.shadowBlur = 0;
        r.wrap(this.item.lore || '', cx, by + 84, cw - 68, 18, { size: 12, color: '#d8d2cb', align: 'center' });
        const prompt = this.game.input.gpActive ? `[${this.game.input.prompt('confirm')}] Prosegui` : '[Invio / Click] Prosegui';
        G.font = `400 10.5px ${S}`; G.fillStyle = '#b9b2a8';
        G.fillText(prompt, cx, by + ch - 18);
        G.restore();
      });
    } else if (t >= 1.5) {
      r.text('[Invio / Click] Salta sequenza', 936, 520, { size: 10, align: 'right', color: '#8f8898' });
    }

    // Transizione d'ingresso / uscita fluida
    if (t < 0.45) r.rect(0, 0, U.W, U.H, '#000', 1 - t / 0.45);
    if (this.leaving) {
      const f = U.clamp(this.leaveT / 0.55, 0, 1);
      r.rect(0, 0, U.W, U.H, '#000', f * f);
    }
  }
}
window.SoulRiteScene = SoulRiteScene;
