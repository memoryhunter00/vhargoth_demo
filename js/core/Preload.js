// Precaricamento con priorità. Parte subito (è il primo script della pagina): sprite, fondali e musiche
// necessari fino al Santuario del Legame si scaricano in parallelo mentre l'utente guarda il titolo.
// Il resto arriva dopo, a priorità bassa. Le immagini restano in Preload.files (condiviso con Assets.files),
// le musiche diventano blob locali in window.AUDIO_DATA (AudioFX.getTrack li usa al posto dell'URL di rete).
(function () {
  if (window.Preload) return;
  const M = window.ASSET_MANIFEST, mode3d = !!(document.currentScript && document.currentScript.dataset.mode === '3d');
  const P = window.Preload = { files: {}, ready: false, progress: 0, loaded: 0, total: 0, failed: [], started: false, mode3d, _cbs: [], _ready: [], _audioCbs: [] };
  const SD = window.SPRITE_DATA || {}, BD = window.BG_DATA || {}, AD = (window.AUDIO_DATA = window.AUDIO_DATA || {});
  const W = { sprite: 1, bg: 4, audio: 10 };       // peso di ogni tipo nella barra di avanzamento

  P.onProgress = fn => { P._cbs.push(fn); fn(P); };
  P.whenReady = fn => { if (P.ready) fn(); else P._ready.push(fn); };
  P.onAudioReady = (key, fn) => {
    if (AD[key]) { try { fn(key); } catch (e) {} return; }
    P._audioCbs.push({ key, fn });
  };
  const emit = () => P._cbs.forEach(f => { try { f(P); } catch (e) {} });
  const emitAudio = key => {
    if (window.AudioFX && typeof AudioFX.onPreloadedAudio === 'function') {
      try { AudioFX.onPreloadedAudio(key); } catch (e) {}
    }
    const left = [];
    for (const c of P._audioCbs) {
      if (c.key === key) { try { c.fn(key); } catch (e) {} } else left.push(c);
    }
    P._audioCbs = left;
  };
  const bump = w => {
    P.loaded += w; P.progress = P.total ? Math.min(1, P.loaded / P.total) : 1; emit();
    if (!P.ready && P.loaded >= P.total - 1e-6) finish();
  };
  const finish = () => {
    P.ready = true; P.progress = 1; emit();
    P._ready.splice(0).forEach(f => { try { f(); } catch (e) {} });
    startDeferred();
  };
  const notify = k => { try { if (typeof Assets !== 'undefined' && Assets.onLoad) Assets.onLoad(k); } catch (e) {} };

  const spriteSrc = k => [SD[k] || 'assets/sprites/' + k + '.png'];
  const bgSrc = z => BD[z] ? [BD[z]] : ['assets/backgrounds/' + z + '.jpg', 'assets/backgrounds/' + z + '.png'];
  const skip3d = k => k.endsWith('_hd') && !mode3d;       // le versioni HD servono solo alla pagina 3D

  function loadImage(key, srcs, priority, weight) {
    return new Promise(res => {
      let i = 0; const im = new Image(); im.decoding = 'async'; if ('fetchPriority' in im) im.fetchPriority = priority;
      const next = () => { if (i >= srcs.length) { P.failed.push(key); res(false); } else im.src = srcs[i++]; };
      im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { P.files[key] = im; notify(key); res(true); });
      im.onerror = next; next();
    }).then(ok => { if (weight) bump(weight); return ok; });
  }

  async function loadAudio(key, url, priority, weight) {
    let credited = 0; const credit = x => { const d = Math.min(weight - credited, x); if (d > 0) { credited += d; bump(d); } };
    if (!AD[key]) {
      try {
        const r = await fetch(url, { priority }); if (!r.ok) throw new Error(r.status);
        const len = +r.headers.get('content-length') || 0, rd = r.body && r.body.getReader ? r.body.getReader() : null, parts = [];
        if (rd) for (;;) { const s = await rd.read(); if (s.done) break; parts.push(s.value); if (len) credit(weight * s.value.length / len * 0.98); }
        AD[key] = URL.createObjectURL(rd ? new Blob(parts, { type: 'audio/mpeg' }) : await r.blob());
        emitAudio(key);
      } catch (e) { P.failed.push(key); }
    }
    credit(weight);
  }

  P.start = () => {
    if (P.started) return; P.started = true;
    const jobs = [];
    const bgJob = z => () => loadImage('bg_' + z, bgSrc(z), 'high', W.bg);
    const spJob = k => () => loadImage(k, spriteSrc(k), 'high', W.sprite);
    const crit = M.sprites.filter(k => !skip3d(k));   // tutti gli sprite: il caricamento iniziale copre l'intero gioco
    // Ordine di partenza: primi due fondali + sprite dell'eroe -> musica del titolo -> resto dei fondali -> altre musiche
    jobs.push(...M.backgroundsCritical.slice(0, 2).map(bgJob), ...crit.map(spJob));
    jobs.push(() => loadAudio(M.audioCritical[0][0], M.audioCritical[0][1], 'high', W.audio));
    jobs.push(...M.backgroundsCritical.slice(2).map(bgJob));
    jobs.push(...M.audioCritical.slice(1).map(([k, u]) => () => loadAudio(k, u, 'high', W.audio)));
    if (M.map) jobs.push(() => loadImage('map_regno', [M.map], 'high', W.bg));
    P.total = (M.map ? W.bg : 0) + (M.backgroundsCritical.length * W.bg) + (crit.length * W.sprite) + (M.audioCritical.length * W.audio);
    jobs.forEach(j => j());      // tutto parte subito, in parallelo
    emit();
  };

  // Fondali delle zone successive: si provano solo quando il giocatore ci entra (evita decine di richieste 404 per zone senza disegno)
  const tried = {};
  P.tryBg = z => { if (P.files['bg_' + z] || tried[z]) return; tried[z] = 1; loadImage('bg_' + z, bgSrc(z), 'auto', 0); };

  let deferred = false;
  function startDeferred() {
    if (deferred) return; deferred = true;
    const go = () => {
      for (const k of M.sprites) if (!P.files[k] && !M.isCritical(k) && !skip3d(k)) loadImage(k, spriteSrc(k), 'low', 0);
    };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
  }
  P.start();
})();
