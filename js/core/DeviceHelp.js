// Iconcine dei dispositivi di input (tastiera, mouse, controller, touch): quella in uso si illumina e,
// toccandola/cliccandola, si apre una guida con la posizione dei comandi (e, su touch, le etichette sui pulsanti veri).
(function () {
  const ICON = {
    keyboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
    mouse: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="5.5"/><path d="M12 2.5v7M6.5 9.5h11"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10a4 4 0 0 1 3.9 3.1l.9 4.2a2.4 2.4 0 0 1-4.1 2.1L16 16H8l-2.6 1.4a2.4 2.4 0 0 1-4.1-2.1l.9-4.2A4 4 0 0 1 7 8z"/><path d="M8 10.5v3M6.5 12h3M16 11h.01M18 13h.01"/></svg>',
    touch: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V16a5 5 0 0 1-5 5h-1.5a5 5 0 0 1-4-2L4.5 15a1.5 1.5 0 0 1 2.3-1.9L9 15"/></svg>'
  };
  const NAME = { keyboard: 'Tastiera', mouse: 'Mouse', gamepad: 'Controller', touch: 'Touch' };
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };

  // ---- barra icone ----
  const bar = el('div', ''); bar.id = 'devbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Dispositivi di input: tocca per vedere i comandi');
  const btns = {};
  for (const k of ['keyboard', 'mouse', 'gamepad', 'touch']) {
    const b = el('button', 'dv', ICON[k]); b.type = 'button'; b.dataset.dev = k; b.title = `Comandi: ${NAME[k]}`; b.setAttribute('aria-label', `Comandi ${NAME[k]}`);
    b.addEventListener('click', e => { e.stopPropagation(); open(k); });
    b.addEventListener('pointerdown', e => e.stopPropagation());
    bar.appendChild(b); btns[k] = b;
  }

  // ---- pannello guida ----
  const root = el('div'); root.id = 'devHelp'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Guida ai comandi');
  root.innerHTML = '<div class="dhCard"><header><h2>Comandi</h2><button type="button" class="x" aria-label="Chiudi">✕</button></header><nav></nav><div class="dhBody"></div><footer></footer></div>';
  const nav = root.querySelector('nav'), body = root.querySelector('.dhBody'), foot = root.querySelector('footer');
  root.querySelector('.x').onclick = () => close();
  root.addEventListener('pointerdown', e => { if (e.target === root) close(); });
  let current = 'keyboard', wasPaused = null, tags = [];

  const chip = (keys, text) => `<div class="dhRow"><span class="dhKeys">${keys}</span><span class="dhTxt">${text}</span></div>`;
  const kb = s => `<kbd>${s}</kbd>`;
  const rows = {
    keyboard: () => {
      const hl = { W: 'su', A: 'sinistra', S: 'giù', D: 'destra', E: 'usa', Q: 'onda', F: 'cura', K: 'sfera', I: 'diario', N: 'mappa', O: 'opzioni', Shift: 'schivata', Space: 'spada' };
      const keyboard = [['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'], ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'], ['Shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M'], ['Space']]
        .map(r => `<div class="kr">${r.map(k => `<span class="kc${hl[k] ? ' hl' : ''}${k === 'Space' ? ' sp' : ''}${k === 'Shift' ? ' sh' : ''}">${k}${hl[k] ? `<small>${hl[k]}</small>` : ''}</span>`).join('')}</div>`).join('');
      return `<div class="kbd">${keyboard}</div>` +
        chip(kb('W') + kb('A') + kb('S') + kb('D'), 'Movimento (anche frecce)') + chip(kb('Spazio'), 'Attacco con la spada') + chip(kb('K'), 'Sfera d’anima') +
        chip(kb('Q'), 'Onda runica') + chip(kb('Shift'), 'Schivata / scatto') + chip(kb('E'), 'Interagisci / conferma') + chip(kb('F'), 'Fiaschetta di cura') +
        chip(kb('I') + kb('N'), 'Diario · Mappa') + chip(kb('O') + kb('Esc'), 'Impostazioni · chiudi / pausa') + chip(kb('F2'), 'Mostra le collisioni (solo sviluppo)');
    },
    mouse: () => `<svg class="dhSvg" viewBox="0 0 300 190" role="img" aria-label="Mouse"><rect x="105" y="14" width="90" height="150" rx="45" class="sh"/><path d="M105 82h90M150 14v68" class="ln"/><path d="M105 82V59a45 45 0 0 1 45-45v68z" class="hl"/><path d="M195 82V59a45 45 0 0 0-45-45v68z" class="hl2"/>
        <text x="62" y="52" text-anchor="end">Clic sinistro</text><text x="62" y="68" text-anchor="end" class="s">spada</text><path d="M66 56l32 4" class="ln"/>
        <text x="238" y="52">Clic destro</text><text x="238" y="68" class="s">sfera d’anima</text><path d="M234 56l-32 4" class="ln"/>
        <text x="150" y="184" text-anchor="middle" class="s">muovi il mouse per mirare</text></svg>` +
      chip(kb('Clic sinistro'), 'Attacco con la spada') + chip(kb('Clic destro'), 'Sfera d’anima') + chip('Movimento del mouse', 'Mira: il personaggio guarda verso il cursore') + chip('Menu e riquadri', 'Clic per scegliere, comprare e chiudere'),
    gamepad: () => `<svg class="dhSvg" viewBox="0 0 360 200" role="img" aria-label="Controller"><path d="M95 60h170a42 42 0 0 1 41 34l11 48a26 26 0 0 1-44 22l-26-22H113l-26 22a26 26 0 0 1-44-22l11-48a42 42 0 0 1 41-34z" class="sh"/>
        <circle cx="120" cy="96" r="17" class="hl"/><text x="120" y="132" text-anchor="middle">Stick sx</text><text x="120" y="146" text-anchor="middle" class="s">movimento</text>
        <circle cx="258" cy="86" r="7" class="hl2"/><text x="258" y="74" text-anchor="middle" class="s">△ sfera</text>
        <circle cx="258" cy="116" r="7" class="hl2"/><text x="258" y="134" text-anchor="middle" class="s">✕ interagisci</text>
        <circle cx="241" cy="101" r="7" class="hl2"/><text x="214" y="104" text-anchor="end" class="s">□ spada</text>
        <circle cx="275" cy="101" r="7" class="hl2"/><text x="287" y="104" class="s">○ schivata</text>
        <path d="M100 52h38" class="hl" stroke-width="7"/><text x="100" y="40" class="s">LB onda</text><path d="M222 52h38" class="hl" stroke-width="7"/><text x="260" y="40" text-anchor="end" class="s">RB fiaschetta</text>
        <text x="20" y="22" class="s">LT diario</text><text x="340" y="22" text-anchor="end" class="s">RT mappa</text><text x="180" y="86" text-anchor="middle" class="s">Options: menu</text></svg>` +
      chip('Stick sinistro', 'Movimento (stick destro: mira)') + chip('□ / X', 'Attacco con la spada') + chip('△ / Y', 'Sfera d’anima') + chip('○ / B', 'Schivata') + chip('✕ / A', 'Interagisci · conferma') +
      chip('LB / L1', 'Onda runica') + chip('RB / R1', 'Fiaschetta') + chip('LT / L2 · RT / R2', 'Diario · Mappa') + chip('Options', 'Impostazioni / pausa'),
    touch: () => `<svg class="dhSvg" viewBox="0 0 380 190" role="img" aria-label="Schermo touch"><rect x="8" y="8" width="364" height="174" rx="16" class="sh"/>
        <circle cx="76" cy="124" r="40" class="hl"/><circle cx="76" cy="124" r="16" class="hl2"/><text x="76" y="76" text-anchor="middle">Stick</text><text x="76" y="172" text-anchor="middle" class="s">muoviti</text>
        <circle cx="312" cy="134" r="26" class="hl2"/><text x="312" y="139" text-anchor="middle">⚔</text><circle cx="262" cy="144" r="18" class="hl2"/><text x="262" y="149" text-anchor="middle">✦</text><circle cx="216" cy="144" r="18" class="hl2"/><text x="216" y="149" text-anchor="middle">◎</text>
        <circle cx="318" cy="84" r="18" class="hl2"/><text x="318" y="89" text-anchor="middle">⇢</text><circle cx="262" cy="94" r="18" class="hl2"/><text x="262" y="99" text-anchor="middle">E</text>
        <text x="330" y="30" text-anchor="end" class="s">in alto a destra: diario · mappa · ⚙</text></svg>` +
      chip('Stick (basso a sinistra)', 'Movimento') + chip('⚔', 'Attacco con la spada') + chip('✦', 'Sfera d’anima (mira automatica)') + chip('◎', 'Onda runica') + chip('⇢', 'Schivata') + chip('E', 'Interagisci · conferma') +
      chip('🧪', 'Fiaschetta (compare quando la possiedi)') + chip('I · 🗺 · ⚙', 'Diario · mappa · impostazioni (in alto a destra)') +
      '<button type="button" class="dhShow">Mostra i comandi sullo schermo</button>'
  };

  function clearTags() { tags.forEach(t => t.remove()); tags = []; }
  function showTouchTags() {   // etichette sopra i pulsanti veri, per qualche secondo
    clearTags(); close(true);
    const lab = { stick: 'Muoviti', bAtk: 'Spada', bBolt: 'Sfera', bNova: 'Onda', bHeal: 'Cura', bDash: 'Schivata', bUse: 'Interagisci', bMap: 'Mappa', bInv: 'Diario', vhGear: 'Impostazioni' };
    for (const id in lab) {
      const t = document.getElementById(id); if (!t || t.hidden) continue; const r = t.getBoundingClientRect(); if (!r.width) continue;
      const tag = el('div', 'dhTag', lab[id]); tag.style.left = (r.left + r.width / 2) + 'px';
      if (r.top < 46) { tag.classList.add('below'); tag.style.top = (r.bottom + 4) + 'px'; } else tag.style.top = (r.top - 4) + 'px';   // i pulsanti in alto: etichetta sotto document.body.appendChild(tag); tags.push(tag);
    }
    const off = () => { clearTags(); window.removeEventListener('pointerdown', off, true); };
    setTimeout(() => window.addEventListener('pointerdown', off, true), 400); setTimeout(off, 6500);
  }

  function render(dev) {
    current = dev;
    nav.innerHTML = ''; for (const k of visible()) { const b = el('button', k === dev ? 'on' : '', ICON[k] + `<span>${NAME[k]}</span>`); b.type = 'button'; b.onclick = () => render(k); nav.appendChild(b); }
    body.innerHTML = rows[dev](); body.scrollTop = 0;
    const show = body.querySelector('.dhShow'); if (show) show.onclick = showTouchTags;
    foot.textContent = dev === 'gamepad' ? 'I tasti del controller si possono cambiare in Impostazioni → Controlli.' : 'Puoi riaprire questa guida in ogni momento dalle iconcine dei dispositivi.';
  }
  function open(dev) {
    clearTags(); const g = window.game;
    if (root.hidden && g) { wasPaused = !!g.paused; g.paused = true; }
    root.hidden = false; render(dev || active()); const c = root.querySelector('.x'); if (c) c.focus({ preventScroll: true });
  }
  function close(keepPause) {
    if (root.hidden) return; root.hidden = true;
    const g = window.game; if (g && wasPaused !== null) { g.paused = wasPaused; wasPaused = null; }
  }
  window.addEventListener('keydown', e => { if (!root.hidden && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);

  const hasTouch = () => document.body.classList.contains('touch') || navigator.maxTouchPoints > 0;
  const hasPad = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(Boolean); } catch (e) { return false; } };
  function visible() { const t = document.body.classList.contains('touch'); return t ? ['touch', ...(hasPad() ? ['gamepad'] : [])] : ['keyboard', 'mouse', ...(hasPad() ? ['gamepad'] : []), ...(hasTouch() ? ['touch'] : [])]; }
  function active() {
    const g = window.game, i = g && g.input; if (!i) return document.body.classList.contains('touch') ? 'touch' : 'keyboard';
    if (i.touchMode) return 'touch'; if (i.gpActive) return 'gamepad'; return i.mouseAim ? 'mouse' : 'keyboard';
  }
  function refresh() {
    const vis = visible(), act = active();
    for (const k in btns) { btns[k].hidden = !vis.includes(k); btns[k].classList.toggle('on', k === act || (act === 'mouse' && k === 'keyboard')); }
    bar.classList.toggle('single', vis.length === 1);
  }

  document.body.appendChild(bar); document.body.appendChild(root); refresh(); setInterval(refresh, 300);
  window.addEventListener('gamepadconnected', refresh); window.addEventListener('gamepaddisconnected', refresh);
  window.DeviceHelp = { open, close, refresh, active };
})();
