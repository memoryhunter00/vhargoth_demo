// Prologo e frammenti di lore: immagini del mondo, dissolvenze e testo progressivo.
class CutsceneScene {
  constructor(game, slides, done, art = null) {
    this.game = game; this.s = slides; this.i = 0; this.done = done; this.art = art;
    this.t = 0; this.v = null; this.transitionFrom = null; this.ending = false; this.endT = 0; this._doneCalled = false;
    this.enter();
  }

  enter() {
    this.t = 0; this.clearVideo();
    const s = this.s[this.i];
    if (window.AudioFX) AudioFX.setMusic('lore');
    if (s.video) {
      const v = document.createElement('video'); v.src = s.video; v.autoplay = true; v.className = 'cutvideo';
      v.onended = () => this.next();
      v.onerror = () => { v.remove(); if (this.v === v) this.v = null; };
      const w = document.getElementById('wrap'); w.insertBefore(v, w.firstChild); this.v = v;
    }
  }

  clearVideo() { if (this.v) { this.v.remove(); this.v = null; } }
  onExit() { this.clearVideo(); }

  next() {
    if (this.ending) return;
    this.clearVideo();
    if (this.i >= this.s.length - 1) {
      this.ending = true; this.endT = 0;
      return;
    }
    this.transitionFrom = this.s[this.i];
    this.i++;
    this.enter();
  }

  update(dt) {
    if (this.ending) {
      this.endT += dt;
      if (this.endT >= 1.35) {
        if (this._doneCalled) return;
        this._doneCalled = true;
        this.clearVideo();
        this.done();
      }
      return;
    }
    this.t += dt;
    const i = this.game.input;
    if (i.hit('Space') || i.hit('Enter') || i.mouse.clicked) {
      if (window.AudioFX) AudioFX.unlock('cutscene');
      const n = (this.s[this.i].text || '').length;
      if (this.t * 40 < n) this.t = n / 40;
      else this.next();
    }
  }

  drawImage(r, slide, alpha, zoom = 0) {
    const image = slide && slide.image && Assets.img(slide.image);
    if (!image) return false;
    const scale = Math.max(U.W / image.width, U.H / image.height) * (1 + zoom);
    const width = U.W / scale, height = U.H / scale;
    const x = (image.width - width) / 2, y = (image.height - height) / 2;
    const g = r.g;
    g.save(); g.globalAlpha = alpha;
    g.drawImage(image, x, y, width, height, 0, 0, U.W, U.H);
    g.restore();
    return true;
  }

  drawText(r, slide, alpha) {
    const g = r.g, title = slide.title || '';
    const text = (slide.text || '').slice(0, Math.floor(this.t * 40));
    r.ui(480, 370, () => {
    g.save(); g.globalAlpha = alpha;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const ui = window.GothicUI, S = ui ? ui.SERIF : '"Palatino Linotype", "Book Antiqua", Georgia, serif';
    // Velo d'ombra morbido nero ossidiana dietro al testo per massima leggibilità su ogni illustrazione
    const tg = g.createLinearGradient(0, 304, 0, 476);
    tg.addColorStop(0, 'rgba(2,2,4,0)');
    tg.addColorStop(0.28, 'rgba(2,2,4,0.72)');
    tg.addColorStop(0.76, 'rgba(2,2,4,0.82)');
    tg.addColorStop(1, 'rgba(2,2,4,0)');
    g.fillStyle = tg; g.fillRect(0, 304, U.W, 172);
    g.font = `400 13px ${S}`;
    g.fillStyle = '#d6dce6'; g.fillText(title.toUpperCase(), U.W / 2, 336);
    if (ui) ui.divider(r, 480, 354, 150, '#aeb8c8', alpha * 0.65);
    else { g.fillStyle = 'rgba(174,184,200,.58)'; g.fillRect(390, 356, 180, 1); }
    g.font = `18.5px ${S}`;
    g.fillStyle = '#efe7d6'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 14;

    const words = text.split(/\s+/), lines = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (g.measureText(candidate).width > 760 && line) { lines.push(line); line = word; }
      else line = candidate;
    }
    if (line) lines.push(line);
    const firstY = 388 - Math.max(0, lines.length - 1) * 13;
    lines.forEach((value, index) => g.fillText(value, U.W / 2, firstY + index * 27));
    g.restore();
    });
  }

  draw(r) {
    const s = this.s[this.i];
    if (!s) return;
    const g = r.g;
    if (this.v) {
      g.clearRect(0, 0, U.W, U.H);
      r.rect(0, 0, U.W, U.H, '#030207', 0.18);
      this.drawText(r, s, U.clamp(this.t / 0.9, 0, 1));
    } else {
      r.clear(s.bg || '#07060a');
      if (this.transitionFrom) {
        const crossfade = U.clamp(this.t / 0.85, 0, 1);
        this.drawImage(r, this.transitionFrom, 1 - crossfade);
        if (crossfade >= 1) this.transitionFrom = null;
        this.drawImage(r, s, crossfade, Math.min(this.t, 1) * 0.012);
      } else if (!this.drawImage(r, s, 1, Math.min(this.t, 1) * 0.012)) {
        for (let k = 0; k < 45; k++) {
          const px = (k * 173 + this.t * (10 + (k % 4) * 5)) % U.W;
          const py = (k * 97 - this.t * (6 + (k % 3) * 4) + 5400) % U.H;
          r.rect(px, py, 2, 2, k % 3 === 0 ? '#b7a88f' : '#79727d', 0.35);
        }
        r.light(480, 140, 260, '#6c7588', 0.12 + 0.03 * Math.sin(this.t * 2));
      }

      const veil = g.createLinearGradient(0, 0, 0, U.H);
      veil.addColorStop(0, 'rgba(0,0,0,.68)'); veil.addColorStop(.38, 'rgba(0,0,0,.08)');
      veil.addColorStop(.62, 'rgba(0,0,0,.14)'); veil.addColorStop(1, 'rgba(0,0,0,.82)');
      g.fillStyle = veil; g.fillRect(0, 0, U.W, U.H);
      for (let k = 0; k < 48; k++) {
        const px = (k * 173 + this.t * (5 + (k % 4) * 3)) % U.W;
        const py = (k * 97 - this.t * (7 + (k % 3) * 3) + 5400) % U.H;
        r.circle(px, py, k % 5 === 0 ? 1.5 : 1, '#c2b9ae', 0.22);
      }
      r.rect(0, 0, U.W, 38, '#020204', 0.86);
      r.rect(0, U.H - 38, U.W, 38, '#020204', 0.90);
      r.rect(0, 38, U.W, 1, '#9aa4b4', 0.24);
      r.rect(0, U.H - 39, U.W, 1, '#9aa4b4', 0.24);

      const ui = window.GothicUI;
      const showArt = !s.image && AsciiFX.enabled && this.art;
      if (showArt) {
        AsciiFX.art(r, this.art, 480, 128, { size: 15, color: '#efe7d6', glow: '#b8c4d8', t: this.t, wave: 1.2 });
        if (ui) ui.panel(r, 60, 225, 840, 200, { accent: '#8f99aa', alpha: 0.78, cornerSize: 12 });
        else AsciiFX.box(r, 60, 225, 840, 200, '#8f99aa', 0.45);
      } else if (!s.image && !this.v) {
        if (ui) ui.panel(r, 60, 185, 840, 220, { accent: '#8f99aa', alpha: 0.78, cornerSize: 12 });
        else AsciiFX.box(r, 60, 185, 840, 220, '#8f99aa', 0.35);
      }
      this.drawText(r, s, U.clamp(this.t / 0.9, 0, 1));
    }

    r.ui(U.W, U.H, () => {
      const lbl = this.game.input.touchMode ? 'Tocca per continuare' : this.game.input.gpActive
        ? `[${this.game.input.prompt('confirm')}] Continua`
        : 'Spazio / Invio / Click per continuare';
      if (window.GothicUI) GothicUI.promptPill(r, 818, 520, lbl, '#cfd6e2');
      else r.text(lbl, 940, 520, { size: 11, align: 'right', color: '#cfc4b2' });
    });
    r.rect(0, 0, U.W, U.H, '#000', U.clamp(1 - this.t / 0.8, 0, 1));
    if (this.ending) r.rect(0, 0, U.W, U.H, '#000', U.clamp(this.endT / 1.35, 0, 1));
  }
}
