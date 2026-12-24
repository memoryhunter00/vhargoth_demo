// Schermata iniziale in stile Dark Souls II: dal buio emerge il titolo lettera per lettera, poi il sottotitolo, infine il menu.
// Un tasto, un click o un pulsante del controller salta l'animazione. Le tempistiche sono nel CSS (css/title.css) e qui sotto (MENU_AT).
const TitleFX = {
  MENU_AT: 3900, // ms: da quando i tasti diventano cliccabili
  _root: null,
  _timer: null,
  _skipFn: null,
  stop() {
    if (TitleFX._timer) { clearTimeout(TitleFX._timer); TitleFX._timer = null; }
    if (TitleFX._skipFn) {
      window.removeEventListener('keydown', TitleFX._skipFn, true);
      if (TitleFX._root) TitleFX._root.removeEventListener('pointerdown', TitleFX._skipFn, true);
      TitleFX._skipFn = null;
    }
  },
  skip() {
    const root = TitleFX._root;
    TitleFX.stop();
    if (root) root.classList.add('ds2-done', 'ds2-menu');
  },
  play(root) {
    TitleFX.stop();
    TitleFX._root = root;
    const h1 = root.querySelector('h1');
    if (h1 && !h1.dataset.split) {
      const txt = h1.textContent.trim(); h1.setAttribute('aria-label', txt); h1.textContent = '';
      [...txt].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i); h1.appendChild(s); });
      h1.dataset.split = '1';
    }
    root.querySelectorAll('.menuBtns button:not([hidden])').forEach((b, i) => b.style.setProperty('--k', i));
    root.classList.remove('ds2-go', 'ds2-menu', 'ds2-done'); void root.offsetWidth; root.classList.add('ds2');
    const quick = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (quick) { root.classList.add('ds2-done', 'ds2-menu'); return; }
    root.classList.add('ds2-go');
    TitleFX._timer = setTimeout(() => { TitleFX._timer = null; root.classList.add('ds2-menu'); }, TitleFX.MENU_AT);
    const skip = () => TitleFX.skip();
    TitleFX._skipFn = skip;
    setTimeout(() => {
      if (TitleFX._skipFn !== skip) return;
      window.addEventListener('keydown', skip, true);
      root.addEventListener('pointerdown', skip, true);
    }, 80);
  }
};
window.TitleFX = TitleFX;
