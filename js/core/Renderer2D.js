// Unica classe che "sa" di disegnare. Per il 3D basterà scrivere Renderer3D (Three.js)
// con la stessa interfaccia: le entità non toccano mai il canvas direttamente.
class Renderer2D {
  constructor(canvas) {
    this.g = canvas.getContext('2d'); this.g.imageSmoothingEnabled = false;
    this.cam = { x: 0, y: 0 };
  }
  ui(anchorX, anchorY, draw) {
    const level = window.Settings && window.Settings.get().video.uiScale;
    const scale = level === 'small' ? 0.9 : level === 'large' ? 1.15 : 1;
    if (scale === 1) { draw(); return; }
    this.g.save(); this.g.translate(anchorX, anchorY); this.g.scale(scale, scale); this.g.translate(-anchorX, -anchorY);
    try { draw(); } finally { this.g.restore(); }
  }
  toScreen(x, y) { return { x: x - this.cam.x, y: y - this.cam.y }; }
  toWorld(x, y) { return { x: x + this.cam.x, y: y + this.cam.y }; }
  beginWorld(sx = 0, sy = 0) { this.g.save(); this.g.translate(-this.cam.x + sx, -this.cam.y + sy); }
  endWorld() { this.g.restore(); }
  clear(c) { this.rect(0, 0, U.W, U.H, c); }
  rect(x, y, w, h, c, a = 1) { const g = this.g; g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
  light(x, y, rad, c, a = 0.28) {
    const g = this.g; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, c); gr.addColorStop(0.45, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.restore();
  }
  vignette(strength = 0.42) {
    const g = this.g; g.save();
    const gr = g.createRadialGradient(U.W / 2, U.H / 2, U.H * 0.28, U.W / 2, U.H / 2, U.W * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(4,2,10,${strength})`);
    g.fillStyle = gr; g.fillRect(0, 0, U.W, U.H); g.restore();
  }
  circle(x, y, r, c, a = 1, glow = 0) {
    const g = this.g; g.globalAlpha = a; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = glow;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.shadowBlur = 0; g.globalAlpha = 1;
  }
  line(x1, y1, x2, y2, c, w = 1, a = 1) { const g = this.g; g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore(); }
  ellipse(x, y, rx, ry, c, a = .4) { const g = this.g; g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  arc(x, y, r, a0, a1, c, a = 1) { const g = this.g; g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); g.globalAlpha = 1; }
  sprite(img, x, y, size, o = {}) {
    const g = this.g; g.save(); g.globalAlpha = o.alpha ?? 1;
    g.translate(x, y); if (o.flipX) g.scale(-1, 1); if (o.rot) g.rotate(o.rot);
    g.drawImage(img, -size / 2, -size / 2, size, size); g.restore();
  }
  // sprite con proporzioni originali: altezza h, ancorato ai piedi (basso al centro) o al centro con o.anchor='c'
  spriteFit(img, x, y, h, o = {}) {
    const g = this.g, w = img.width * h / img.height; g.save(); g.globalAlpha = o.alpha ?? 1;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.flipX) g.scale(-1, 1);
    g.drawImage(img, -w / 2, o.anchor === 'c' ? -h / 2 : -h, w, h); g.restore();
  }
  // sprite adattato dentro un riquadro maxW x maxH centrato in (cx, cy)
  spriteBox(img, cx, cy, maxW, maxH, o = {}) {
    const s = Math.min(maxW / img.width, maxH / img.height); this.spriteFit(img, cx, cy, img.height * s, { ...o, anchor: 'c' });
  }
  bar(x, y, w, h, p, c) {
    this.rect(x, y, w, h, '#000', .6); this.rect(x, y, w * U.clamp(p, 0, 1), h, c);
    this.g.strokeStyle = 'rgba(255,255,255,.5)'; this.g.strokeRect(x, y, w, h);
  }
  text(s, x, y, o = {}) {
    const g = this.g; g.save();
    if (o.alpha !== undefined) g.globalAlpha = o.alpha;
    g.font = `${o.bold ? 'bold ' : ''}${o.size || 14}px monospace`;
    g.fillStyle = o.color || '#fff'; g.textAlign = o.align || 'left';
    if (o.baseline) g.textBaseline = o.baseline;
    if (o.glow) { g.shadowColor = o.glow === true ? g.fillStyle : o.glow; g.shadowBlur = o.blur || 10; }
    g.fillText(s, x, y); g.restore();
  }
  wrap(s, x, y, maxW, lh, o = {}) {
    const g = this.g; g.font = `${o.size || 14}px monospace`; let line = '';
    for (const w of s.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (g.measureText(t).width > maxW && line) { this.text(line, x, y, o); y += lh; line = w; } else line = t;
    }
    this.text(line, x, y, o);
  }
}
