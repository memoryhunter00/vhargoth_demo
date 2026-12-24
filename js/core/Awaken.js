// Il risveglio dei Giardini: dopo la Regina delle Rose (game.defeated 'regina_rose', già salvato con la partita) ogni zona del Palazzo di Vetro
// mostra la versione «viva» del proprio fondale (assets/backgrounds/<zona>_vivo.jpg, generata da tools/vivifica.py: rose cremisi, fogliame verde).
// Nell'arena la transizione parte alla morte del boss e dura 6 secondi; nelle altre zone è una breve dissolvenza all'ingresso.
const Awaken = {
  imgs: {},
  on(s) { return !!(s.awakeForced || (s.game.defeated.has('regina_rose') && typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(s.zoneId) >= 0)); },
  image(id) {
    let e = this.imgs[id];
    if (!e) { e = this.imgs[id] = { img: new Image(), ready: false, t: 0 }; e.img.onload = () => { e.ready = true; e.t = performance.now(); }; e.img.src = 'assets/backgrounds/' + id + '_vivo.jpg'; }
    return e.ready ? e : null;
  },
  begin(s, sec) { s.awakeForced = true; s.awakeStart = performance.now(); s.awakeDur = sec * 1000; this.image(s.zoneId); },
  alpha(s) {
    if (!this.on(s)) return 0;
    const e = this.image(s.zoneId); if (!e) return 0;
    if (s.awakeStart == null) { s.awakeStart = Math.max(performance.now(), e.t); s.awakeDur = 1500; }
    const u = Math.max(0, Math.min(1, (performance.now() - Math.max(s.awakeStart, s.awakeForced ? 0 : e.t)) / s.awakeDur));
    return u * u * (3 - 2 * u);
  },
  src(s, base) { const e = this.imgs[s.zoneId]; return e && e.ready && this.alpha(s) >= 0.5 ? e.img : base; },
  draw(s, G, kx, ky) {
    const a = this.alpha(s); if (a <= 0.003) return;
    const e = this.imgs[s.zoneId]; G.globalAlpha = a;
    G.drawImage(e.img, s.cam.x * kx, s.cam.y * ky, U.W * kx, U.H * ky, s.cam.x, s.cam.y, U.W, U.H); G.globalAlpha = 1;
  }
};
window.Awaken = Awaken;
