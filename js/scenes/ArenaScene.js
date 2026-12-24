// Base per le scene giocabili: camera, particelle, HUD comune, fiaschette e scorciatoie tastiera.
class ArenaScene {
  constructor(game) {
    this.game = game; this.player = game.player; this.projectiles = []; this.enemies = []; this.boss = null;
    this.shake = 0; this.t = 0; this.cam = { x: 0, y: 0 };
    this.hpLag = game && game.player ? game.player.hp : 100;
    this.bossHpLag = null;
    this.bounds = { x0: 40, y0: 70, x1: 920, y1: 490 };
    this.fx = new AsciiFX.Particles();
  }
  add(p) { this.projectiles.push(p); }
  updateBase(dt) {
    this.t += dt; this.player.update(dt, this);
    const p = this.player;
    if (this.hpLag == null || p.hp > this.hpLag) this.hpLag = p.hp;
    else this.hpLag += (p.hp - this.hpLag) * Math.min(1, dt * 3.2);
    if (this.boss && !this.boss.dead) {
      if (this.bossHpLag == null || this.boss.hp > this.bossHpLag) this.bossHpLag = this.boss.hp;
      else this.bossHpLag += (this.boss.hp - this.bossHpLag) * Math.min(1, dt * 2.8);
    } else {
      this.bossHpLag = null;
    }
    this.projectiles.forEach(p => p.update(dt, this));
    this.projectiles = this.projectiles.filter(p => !p.dead);
    this.fx.update(dt);
    this.shake = Math.max(0, this.shake - 40 * dt);
  }
  floor(r, a, b) {
    const x0 = Math.floor(this.cam.x / 60) * 60, y0 = Math.floor(this.cam.y / 60) * 60;
    for (let y = y0; y < this.cam.y + U.H + 60; y += 60)
      for (let x = x0; x < this.cam.x + U.W + 60; x += 60)
        r.rect(x, y, 60, 60, (((x + y) / 60) & 1) ? a : b);
  }
  draw(r) {
    r.cam = this.cam;
    if (!r.noWorld) {
      const sx = (Math.random() - .5) * this.shake, sy = (Math.random() - .5) * this.shake;
      r.beginWorld(sx, sy);
      this.drawWorld(r);
      r.endWorld();
      r.vignette(0.38);
    }
    this.fx.draw(r);
    this.drawHud(r); this.drawOverlay(r);
  }
  drawWorld(r) {}
  drawOverlay(r) {}
  drawHud(r) {
    const p = this.player, s = this.game.soul, G = r.g;
    if (!this.particlesOn || this.particlesOn()) AsciiFX.soulEdges(r, this.t, s);
    const input = this.game.input;
    const ui = window.GothicUI;
    const hpRatio = U.clamp(p.hp / Math.max(1, p.maxHp), 0, 1);
    const hpLagRatio = U.clamp((this.hpLag ?? p.hp) / Math.max(1, p.maxHp), hpRatio, 1);
    // Blocco vitale in alto a sinistra con medaglione Anima, barre incise e badge stato
    const S = ui ? ui.SERIF : 'Georgia, serif';
    const lowHpPulse = hpRatio < 0.25 ? (0.55 + 0.45 * Math.sin(this.t * 7)) : 0;
    if (ui) {
      const hg = G.createLinearGradient(0, 0, 360, 0);
      hg.addColorStop(0, 'rgba(6, 4, 9, 0.84)');
      hg.addColorStop(0.72, 'rgba(6, 4, 9, 0.34)');
      hg.addColorStop(1, 'rgba(6, 4, 9, 0)');
      G.fillStyle = hg; G.fillRect(0, 0, 360, 114);
      // Medaglione circolare dell'Anima con livello
      G.save();
      const mg = G.createRadialGradient(28, 32, 3, 28, 32, 22);
      mg.addColorStop(0, s.glow || '#e7c982');
      mg.addColorStop(0.65, 'rgba(18, 9, 20, 0.92)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      G.fillStyle = mg; G.beginPath(); G.arc(28, 32, 22, 0, Math.PI * 2); G.fill();
      G.fillStyle = '#0c0712'; G.beginPath(); G.arc(28, 32, 15.5, 0, Math.PI * 2); G.fill();
      G.strokeStyle = lowHpPulse ? `rgba(255,93,122,${0.7 + lowHpPulse * 0.3})` : 'rgba(231,201,130,0.72)';
      G.lineWidth = 1.4; G.beginPath(); G.arc(28, 32, 15.5, 0, Math.PI * 2); G.stroke();
      G.strokeStyle = s.glow || '#c4233e';
      G.globalAlpha = 0.55; G.lineWidth = 0.9; G.beginPath(); G.arc(28, 32, 12.5, 0, Math.PI * 2); G.stroke();
      G.globalAlpha = 1;
      G.font = `400 8px ${S}`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillStyle = '#b9b2a8';
      G.fillText('LV', 28, 26);
      G.font = `bold 11.5px ${S}`; G.fillStyle = '#efe7d6';
      G.fillText(`${p.level}`, 28, 37);
      G.restore();

      ui.bar(r, 52, 14, 212, 14, hpRatio, '#7d1022', lowHpPulse ? '#ff4d6d' : '#e0314b', {
        ornaments: true, ornColor: lowHpPulse ? '#ff8fa3' : '#e7c982', lag: hpLagRatio, ticks: true,
        border: lowHpPulse ? `rgba(255,93,122,${0.65 + lowHpPulse * 0.35})` : 'rgba(204,210,220,0.62)'
      });
      ui.bar(r, 52, 33, 186, 8, p.energy / Math.max(1, p.maxEnergy), '#1d4d88', '#6ab3ff', { border: 'rgba(180,200,225,0.48)' });
      ui.bar(r, 52, 46, 164, 8, p.stamina / Math.max(1, p.maxStamina), '#23633c', '#72c987', { border: 'rgba(180,215,190,0.48)' });
    } else {
      r.bar(20, 14, 224, 14, hpRatio, '#e53935');
      r.bar(20, 33, 198, 8, p.energy / Math.max(1, p.maxEnergy), '#42a5f5');
      r.bar(20, 46, 176, 8, p.stamina / Math.max(1, p.maxStamina), '#66bb6a');
    }
    r.text(`${Math.ceil(p.hp)}/${p.maxHp}`, ui ? 274 : 254, 25, { size: 9.8, color: lowHpPulse ? '#ffb3c0' : '#f2e4e6', bold: true });
    r.text(`${Math.ceil(p.energy)}`, ui ? 245 : 225, 41, { size: 8.5, color: '#a8d2ff' });
    r.text(`${Math.ceil(p.stamina)}`, ui ? 223 : 203, 54, { size: 8.5, color: '#a6e3b4' });
    const ngTxt = (this.game.ngPlus > 0) ? ` · NG+${this.game.ngPlus}` : '';
    r.text(`${s.label}${ngTxt}`, ui ? 52 : 20, 68, { size: 9.5, color: '#d8dee8' });
    if (ui) {
      let sx = 16;
      sx += ui.statusPip(r, sx, 76, '◈', `${p.essence} Essenze`, '#e7c982') + 5;
      if (p.hasEq && p.hasEq('lanterna')) sx += ui.statusPip(r, sx, 76, '☼', 'Lanterna', '#ffe082') + 5;
      if (p.regen > 0.25) sx += ui.statusPip(r, sx, 76, '✚', `+${p.regen.toFixed(1)}`, '#9be7b5') + 5;
      if ((p.equippedLoad / Math.max(1, p.maxLoad)) > 0.72) ui.statusPip(r, sx, 76, '⚖', 'Pesante', '#ff8fa3');
    } else {
      r.text(`◈ ${p.essence} Essenze`, 20, 86, { size: 11, color: '#e7c982', bold: true });
    }

    // Dock abilità gotico compatto (strettamente x=12..182 per non sfiorare la barra boss a x=224)
    if (ui && !input.touchMode) {
      const sy = 482, sz = 32, gap = 6;
      const slotCount = p.estusOwned ? 4 : 3;
      const dockW = slotCount * sz + (slotCount - 1) * gap + 12;
      G.save();
      G.fillStyle = 'rgba(7, 4, 11, 0.78)';
      G.fillRect(12, sy - 5, dockW, sz + 10);
      G.strokeStyle = 'rgba(204, 210, 220, 0.28)';
      G.lineWidth = 1;
      G.strokeRect(12.5, sy - 4.5, dockW - 1, sz + 9);
      G.fillStyle = '#c4233e';
      G.fillRect(12, sy - 4.5, 2, sz + 9);
      G.restore();

      const novaReady = p.novaCd <= 0 && p.energy >= 40;
      const novaCdRatio = p.novaCd > 0 ? U.clamp(p.novaCd / 4.0, 0, 1) : (p.energy < 40 ? 1 : 0);
      ui.abilitySlot(r, 18, sy, sz, '⚔', '', input.gpActive ? input.prompt('attack') : 'SP', true, 0, '#c4233e');
      ui.abilitySlot(r, 18 + (sz + gap), sy, sz, '✦', '', input.gpActive ? input.prompt('sphere') : 'DX', p.energy >= 10, p.energy < 10 ? 1 : 0, '#6ab3ff');
      ui.abilitySlot(r, 18 + (sz + gap) * 2, sy, sz, '◎', p.novaCd > 0 ? p.novaCd.toFixed(0) : '', input.gpActive ? input.prompt('nova') : 'Q', novaReady, novaCdRatio, '#e7c982');
      if (p.estusOwned) {
        ui.abilitySlot(r, 18 + (sz + gap) * 3, sy, sz, '⚗', `${p.flasks}`, input.gpActive ? input.prompt('flask') : 'F', p.flasks > 0, p.flasks <= 0 ? 1 : 0, '#ff9800');
      }
    }

    // Widget Arma, Carico & ASCII in alto a destra
    const weapon = ITEMS[p.weaponKey];
    const loadRatio = p.equippedLoad / Math.max(1, p.maxLoad);
    const loadCol = loadRatio > 0.7 ? '#e0314b' : loadRatio > 0.45 ? '#e7c982' : '#72c987';
    if (ui) {
      const rg = G.createLinearGradient(690, 0, 960, 0);
      rg.addColorStop(0, 'rgba(6,4,9,0)');
      rg.addColorStop(0.32, 'rgba(6,4,9,0.56)');
      rg.addColorStop(1, 'rgba(6,4,9,0.84)');
      G.fillStyle = rg; G.fillRect(690, 0, 270, 68);
      G.fillStyle = '#c4233e'; G.fillRect(948, 12, 2, 46);
      G.fillStyle = '#e7c982'; G.fillRect(947, 11, 4, 2);
      ui.bar(r, 822, 46, 118, 5, loadRatio, loadCol, loadCol, { border: 'rgba(196,202,214,0.38)' });
    }
    r.text(`[M] ASCII: ${AsciiFX.enabled ? 'ON' : 'OFF'}`, 940, 20, { size: 9.6, align: 'right', color: AsciiFX.enabled ? '#e7c982' : '#7d7785', bold: AsciiFX.enabled });
    r.text(`${weapon ? weapon.name : 'Senz’arma'} +${p.weaponLevel}`, 940, 36, { size: 10.2, align: 'right', color: '#efe7d6', bold: true });
    r.text(`Carico ${p.equippedLoad.toFixed(1)}/${p.maxLoad.toFixed(1)}`, 816, 51, { size: 8.5, align: 'right', color: loadCol });
  }
}
