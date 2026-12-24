window.addEventListener('load', () => {
  Assets.init();
  const ver = document.getElementById('ver'); if (ver && window.GAME) ver.textContent = `${GAME.name} · ${GAME.stage} v${GAME.version}`;
  if (window.GAME) document.title = `${GAME.name} — ${GAME.stage} v${GAME.version}`;
  const $ = id => document.getElementById(id), game = window.Game3D ? new Game3D($('game'), $('gl')) : new Game($('game'));
  new Touch(game.input);
  // Barra di caricamento (Preload.js scarica in parallelo tutto fino al Santuario del Legame)
  const bootEl = $('boot'), gateEl = $('loadGate');
  const paintBoot = P => {
    const pct = Math.round(P.progress * 100);
    document.querySelectorAll('#boot .bar i, #loadGate .bar i').forEach(i => { i.style.width = pct + '%'; });
    bootEl.querySelector('span').textContent = P.ready ? 'Risorse pronte' : `Caricamento risorse ${pct}%`;
    gateEl.querySelector('.pct').textContent = pct + '%';
    bootEl.classList.toggle('done', P.ready);
  };
  if (window.Preload) Preload.onProgress(paintBoot);
  // Se si preme «Inizia/Continua» prima che le risorse siano pronte, si aspetta (con uscita dopo 8 s)
  const gate = fn => {
    if (!window.Preload || Preload.ready) { fn(); return; }
    let done = false, t = null;
    const run = () => { if (done) return; done = true; clearTimeout(t); gateEl.hidden = true; fn(); };
    gateEl.hidden = false; $('loadSkip').hidden = true; t = setTimeout(() => { $('loadSkip').hidden = false; }, 8000);
    $('loadSkip').onclick = run; Preload.whenReady(run);
  };
  // Schermata introduttiva di attivazione musica (mostrata solo all'avvio iniziale): al primo clic/tocco/tasto parte la musica una sola volta
  // e compare subito la schermata del titolo VHARGOTH.
  const title = $('title'), audioIntro = $('audioIntro');
  title.classList.add('ds2'); TitleBG.start($('titleBg'));
  let titleStarted = false, introDone = false, introDismissedAt = 0;
  const startTitle = () => {
    if (titleStarted) return;
    titleStarted = true;
    TitleBG.begin(); TitleFX.play(title);
  };
  const activateIntro = (ev, source = 'gesture') => {
    if (introDone) return;
    introDone = true;
    introDismissedAt = performance.now();
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    if (audioIntro) {
      audioIntro.removeEventListener('click', activateIntro);
      audioIntro.removeEventListener('touchend', activateIntro);
      audioIntro.classList.add('out');
      setTimeout(() => { audioIntro.hidden = true; }, 520);
    }
    window.removeEventListener('keydown', activateIntro);
    if (window.AudioFX) {
      if (typeof AudioFX.startFromGesture === 'function') AudioFX.startFromGesture('title', source);
      else { AudioFX.unlock(source === 'gamepad' ? 'gamepad' : 'title'); AudioFX.setMusic('title'); }
    }
    startTitle();
  };
  window.ControllerUI.setRootResolver(() => {
    if (audioIntro && !audioIntro.hidden && !introDone) return null;
    if (window.Settings && Settings.isOpen()) return $('vhSet');
    if (!$('loader').hidden) return $('loader');
    if (!$('creator').hidden) return $('creator');
    if (!$('title').hidden && title.classList.contains('ds2-menu')) return $('title');
    return null;
  });
  game.controllerUIHandler = input => {
    if (audioIntro && !audioIntro.hidden && !introDone) {
      const gpBtn = $('aiGpBtn');
      if (gpBtn) {
        const want = input.device === 'playstation' ? '✕' : input.device === 'xbox' ? 'A' : '✕ / A';
        if (gpBtn.textContent !== want) gpBtn.textContent = want;
      }
      if (input.gpConfirmHit || (input.gpActive && input.hit('Enter'))) {
        input.consume('Enter', 'KeyE', 'Space');
        activateIntro(null, 'gamepad');
        return true;
      }
      return false;
    }
    if (!title.hidden && !title.classList.contains('ds2-menu') && (performance.now() - introDismissedAt > 350) &&
        (input.gpConfirmHit || (input.gpActive && (input.pressedAnyGamepad || input.hit('Enter'))))) {
      input.consume('Enter', 'KeyE', 'Space');
      if (window.TitleFX) TitleFX.skip();
      return true;
    }
    return window.ControllerUI.update(input);
  };
  // Caricamento iniziale a schermo intero: appena le risorse sono pronte (o con «Avvia comunque» dopo 12 s) mostra la schermata introduttiva musica
  let bootReleased = false;
  const release = (ev) => {
    if (bootReleased) return; bootReleased = true; gateEl.hidden = true;
    const fromGesture = !!(ev && (ev.type === 'click' || ev.type === 'keydown' || ev.type === 'touchend'));
    if (fromGesture || !audioIntro) {
      if (audioIntro) audioIntro.hidden = true;
      introDone = true;
      if (window.AudioFX) {
        if (fromGesture && typeof AudioFX.startFromGesture === 'function') AudioFX.startFromGesture('title');
        else if (typeof AudioFX.tryAutoplay === 'function') AudioFX.tryAutoplay('title');
      }
      startTitle();
      return;
    }
    audioIntro.hidden = false;
    audioIntro.addEventListener('click', activateIntro);
    audioIntro.addEventListener('touchend', activateIntro);
    window.addEventListener('keydown', activateIntro);
  };
  if (window.Preload && !Preload.ready) {
    gateEl.hidden = false; $('loadSkip').hidden = true;
    setTimeout(() => { if (!bootReleased) $('loadSkip').hidden = false; }, 12000);
    $('loadSkip').onclick = release; Preload.whenReady(release);
  } else release();
  if (matchMedia('(pointer:coarse)').matches) { document.body.classList.add('touch'); game.input.touchMode = true; }

  const originList = Array.isArray(window.CHARACTER_ORIGINS) ? window.CHARACTER_ORIGINS : [];
  const originGrid = $('originGrid');
  let selectedOrigin = (originList[0] && originList[0].id) || window.DEFAULT_ORIGIN_ID || 'sopravvissuto';
  const originCards = [];

  const getOriginCols = () => {
    const w = window.innerWidth || 960;
    return w <= 480 ? 1 : (w <= 780 ? 2 : 3);
  };
  const selectOrigin = (id, focusCard = false) => {
    const resolved = window.resolveOrigin ? resolveOrigin(id) : { id };
    selectedOrigin = resolved.id;
    if (originGrid) originGrid.classList.add('has-selection');
    for (const card of originCards) {
      const on = card.dataset.origin === selectedOrigin;
      card.classList.toggle('is-selected', on);
      card.setAttribute('aria-checked', String(on));
      if (on && focusCard && typeof card.focus === 'function') card.focus();
    }
  };
  if (originGrid && originList.length) {
    originGrid.textContent = '';
    for (const o of originList) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'origin-card';
      card.dataset.origin = o.id;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', 'false');

      const mark = document.createElement('span'); mark.className = 'oc-mark'; mark.setAttribute('aria-hidden', 'true');
      const sigil = document.createElement('span'); sigil.className = 'oc-sigil'; sigil.setAttribute('aria-hidden', 'true');
      sigil.innerHTML = o.svg || '◈';
      const ttl = document.createElement('span'); ttl.className = 'oc-title'; ttl.textContent = o.name;
      const rule = document.createElement('span'); rule.className = 'oc-rule'; rule.setAttribute('aria-hidden', 'true');
      const desc = document.createElement('p'); desc.className = 'oc-desc'; desc.textContent = o.desc;

      card.append(mark, sigil, ttl, rule, desc);
      card.addEventListener('click', () => selectOrigin(o.id));
      originGrid.appendChild(card);
      originCards.push(card);
    }
    originGrid.addEventListener('keydown', e => {
      if (!originCards.length) return;
      const curIdx = Math.max(0, originCards.findIndex(c => c === document.activeElement));
      const cols = getOriginCols();
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % originCards.length;
      else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + originCards.length) % originCards.length;
      else if (e.key === 'ArrowDown') nextIdx = curIdx + cols < originCards.length ? curIdx + cols : curIdx;
      else if (e.key === 'ArrowUp') nextIdx = curIdx - cols >= 0 ? curIdx - cols : curIdx;
      if (nextIdx >= 0) {
        e.preventDefault();
        selectOrigin(originCards[nextIdx].dataset.origin, true);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectOrigin(originCards[curIdx].dataset.origin);
      }
    });
    selectOrigin(selectedOrigin);
  }
  const nameInput = $('name');
  if (nameInput) {
    nameInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const cur = originCards.find(c => c.dataset.origin === selectedOrigin) || originCards[0];
        if (cur && typeof cur.focus === 'function') cur.focus();
      }
    });
  }
  const cfg = () => ({
    name: ((nameInput && nameInput.value) || '').trim() || 'Eroe',
    origin: selectedOrigin,
    skin: 'vegliante',
    body: '#2c313b',
    hair: '#5a5f6b'
  });

  const enterTouchFullscreen = () => {
    if (document.body.classList.contains('touch')) {
      try { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen).call(d).then(() => screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {}
    }
  };
  let transitioning = false;
  const transitionTo = (fn, ms = 360) => {
    if (transitioning) return;
    transitioning = true;
    const fade = $('screenFade');
    if (!fade) {
      try { fn(); } finally { transitioning = false; }
      return;
    }
    fade.classList.add('on');
    setTimeout(() => {
      try { fn(); } finally {
        transitioning = false;
        requestAnimationFrame(() => fade.classList.remove('on'));
      }
    }, ms);
  };
  const startGame = (customCfg) => gate(() => transitionTo(() => { // nuova partita = nuovo personaggio = nuovo slot di salvataggio
    if (window.TitleFX) TitleFX.stop();
    if (window.ControllerUI) ControllerUI.reset();
    if (window.AudioFX) AudioFX.unlock('start');
    $('title').hidden = true; $('creator').hidden = true;
    game.start(customCfg);
    enterTouchFullscreen();
  }, 420));
  const resumeGame = id => gate(() => transitionTo(() => {
    if (window.TitleFX) TitleFX.stop();
    if (window.ControllerUI) ControllerUI.reset();
    if (window.AudioFX) AudioFX.unlock('start');
    $('loader').hidden = true; $('title').hidden = true; $('creator').hidden = true;
    if (game.continueGame(id)) enterTouchFullscreen();
  }, 380));

  // Menu: «Continua» compare solo dopo la prima partita creata e riprende l'ultimo personaggio giocato;
  // «Carica Partita» elenca tutti i personaggi salvati.
  const zoneName = d => (WORLD_ZONES[(d.bonfire && d.bonfire.zone) || d.zone] || WORLD_ZONES.santuario).name;
  const levelOf = d => 1 + Object.values(d.up || {}).reduce((a, v) => a + (v || 0), 0);
  const setBtn = (btn, label, sub) => { btn.textContent = label; const e = document.createElement('em'); e.textContent = sub; btn.appendChild(e); };
  const refreshMenu = () => {
    const all = Save.all(), last = Save.load(Save.lastId());
    $('btnCont').hidden = !last;
    if (last) setBtn($('btnCont'), 'Continua', `${last.cfg.name} · ${zoneName(last)}`);
    $('btnLoad').disabled = !all.length;
    setBtn($('btnLoad'), 'Carica Partita', all.length ? (all.length === 1 ? '1 personaggio' : `${all.length} personaggi`) : 'nessuna partita salvata');
  };
  // Uscita dalla partita richiesta dal pannello Impostazioni: salva prima di mostrare il menu.
  window.addEventListener('vhargoth:exit-to-title', event => {
    const saved = !!(game.player && Save.write(game));
    if (!saved) {
      if (event.detail) event.detail.complete = false;
      return;
    }
    if (game.scene && typeof game.scene.onExit === 'function') game.scene.onExit();
    if (window.TitleFX) TitleFX.stop();
    game.paused = true;
    $('loader').hidden = true;
    $('creator').hidden = true;
    $('title').hidden = false;
    $('title').classList.add('ds2-done', 'ds2-menu');
    refreshMenu();
    if (window.AudioFX) AudioFX.setMusic('title');
    if (event.detail) event.detail.complete = true;
  });
  const closeLoader = () => transitionTo(() => { $('loader').hidden = true; $('title').hidden = false; $('title').classList.add('ds2-done', 'ds2-menu'); refreshMenu(); }, 220);
  const openLoader = () => transitionTo(() => {
    const list = $('slots'); list.textContent = '';
    for (const d of Save.all()) {
      const row = document.createElement('div'); row.className = 'slot'; row.tabIndex = 0;
      const sw = document.createElement('span'); sw.className = 'sw';
      const info = document.createElement('div'); info.className = 'si';
      const nm = document.createElement('b'); nm.textContent = (d.cfg && d.cfg.name) || 'Eroe';
      const originName = window.resolveOrigin ? resolveOrigin(d.cfg && d.cfg.origin).name : '';
      const det = document.createElement('em');
      const ng = d.ngPlus > 0 ? ` · NG+${d.ngPlus}` : '';
      det.textContent = `${originName ? originName + ' · ' : ''}Lv. ${levelOf(d)}${ng} · ${zoneName(d)} · Anima ${Math.round(d.soul == null ? 80 : d.soul)}% oscura · ${new Date(d.savedAt || 0).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}`;
      info.append(nm, det);
      const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Elimina'; let timer = null;
      del.onclick = e => { // doppio tocco per confermare
        e.stopPropagation();
        if (!del.classList.contains('sure')) { del.classList.add('sure'); del.textContent = 'Sicuro?'; timer = setTimeout(() => { del.classList.remove('sure'); del.textContent = 'Elimina'; }, 3000); return; }
        clearTimeout(timer); Save.remove(d.id); refreshMenu(); if (Save.has()) openLoader(); else closeLoader();
      };
      row.onclick = () => resumeGame(d.id);
      row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); resumeGame(d.id); } };
      row.append(sw, info, del); list.appendChild(row);
    }
    $('title').hidden = true; $('loader').hidden = false;
  }, 220);
  refreshMenu();

  $('btnCont').onclick = () => { const id = Save.lastId(); if (id) resumeGame(id); };
  $('btnLoad').onclick = () => { if (Save.has()) openLoader(); };
  $('backLoad').onclick = closeLoader;
  const closeCreator = () => transitionTo(() => { $('creator').hidden = true; $('title').hidden = false; $('title').classList.add('ds2-done', 'ds2-menu'); refreshMenu(); }, 220);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('loader').hidden) closeLoader();
    else if (e.key === 'Escape' && !$('creator').hidden) closeCreator();
  });
  $('btnCreate').onclick = () => transitionTo(() => {
    if (nameInput) nameInput.value = '';
    if (originList.length) selectOrigin(originList[0].id);
    $('title').hidden = true; $('creator').hidden = false;
  }, 220);
  $('backTitle').onclick = closeCreator;
  $('go').onclick = () => startGame(cfg());
  if (window.AudioFX && AudioFX.canAutoplay() && (!window.Preload || Preload.ready)) begin();

  // PWA: service worker + pulsante "Installa app"
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  let inst = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; $('install').hidden = false; });
  $('install').onclick = () => { if (inst) { inst.prompt(); inst = null; $('install').hidden = true; } };
  window.game = game;
});
