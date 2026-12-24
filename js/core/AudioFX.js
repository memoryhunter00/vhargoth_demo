// Motore audio: riproduce le tracce MP3 con fallback procedurale WebAudio ed effetti sonori.
// Gestisce correttamente restrizioni di autoplay del browser, attivazione da tastiera/mouse/touch/controller,
// deduplicazione delle riproduzioni (nessuna sovrapposizione musicale) e avviso discreto se il browser blocca l'audio.
class AudioFX {
  static ctx = null;
  static muted = false;
  static mode = null;
  static _desiredMode = null;
  static timer = null;
  static step = 0;
  static tracks = {};
  static currentAudio = null;
  static outputHandlingReady = false;
  static masterVolume = 1;
  static unlocked = false;
  static autoplayBlocked = false;
  static startedFromGamepad = false;
  static _playToken = 0;
  static _unlockInFlight = false;
  static _lastGpUnlockAt = 0;
  static _hintEl = null;
  static lastBlockReason = null;
  static _ctxHooked = false;

  static _ensureContext() {
    if (!AudioFX.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { AudioFX.ctx = new AC(); } catch (e) {} }
    }
    if (AudioFX.ctx && !AudioFX._ctxHooked) {
      AudioFX._ctxHooked = true;
      try {
        AudioFX.ctx.addEventListener('statechange', () => {
          if (AudioFX.ctx && AudioFX.ctx.state === 'running' && !AudioFX.muted && AudioFX.autoplayBlocked) {
            AudioFX.unlock('ctx-state');
          }
        });
      } catch (e) {
        try {
          AudioFX.ctx.onstatechange = () => {
            if (AudioFX.ctx && AudioFX.ctx.state === 'running' && !AudioFX.muted && AudioFX.autoplayBlocked) {
              AudioFX.unlock('ctx-state');
            }
          };
        } catch (e2) {}
      }
    }
    return AudioFX.ctx;
  }

  static setMasterVolume(value) {
    AudioFX.masterVolume = Math.max(0, Math.min(1, Number(value) || 0));
    for (const track of Object.values(AudioFX.tracks)) {
      if (!track._fade && !track.paused) track.volume = (track._targetVolume || 0) * AudioFX.masterVolume;
    }
  }

  static _updateHint() {
    if (typeof document === 'undefined' || !document.body) return;
    const titleEl = typeof document.getElementById === 'function' ? document.getElementById('title') : null;
    const onTitle = AudioFX._desiredMode === 'title' || !!(titleEl && !titleEl.hidden);
    const show = !!(AudioFX.autoplayBlocked && !AudioFX.muted && (!onTitle || AudioFX.startedFromGamepad));
    if (!show) {
      if (AudioFX._hintEl) { AudioFX._hintEl.hidden = true; }
      return;
    }
    if (!AudioFX._hintEl) {
      const el = document.createElement('div');
      el.id = 'vhAudioHint';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:45;pointer-events:none;padding:6px 14px;border:1px solid rgba(231,201,130,.55);background:rgba(10,6,14,.84);color:#efe7d6;font:11.5px "Palatino Linotype",Georgia,serif;letter-spacing:.08em;box-shadow:0 4px 18px rgba(0,0,0,.65)';
      document.body.appendChild(el);
      AudioFX._hintEl = el;
    }
    AudioFX._hintEl.textContent = (onTitle && AudioFX.startedFromGamepad)
      ? 'Audio bloccato dal browser · clicca o premi un tasto per attivare'
      : 'Audio in attesa del browser · premi un tasto o clicca per attivare';
    AudioFX._hintEl.hidden = false;
  }

  static _clearTimer() {
    if (AudioFX.timer) { clearInterval(AudioFX.timer); AudioFX.timer = null; }
  }

  static _stopOtherTracks(keepTrack) {
    for (const tr of Object.values(AudioFX.tracks)) {
      if (tr !== keepTrack && tr !== AudioFX.keptBg) {
        clearInterval(tr._fade); tr._fade = null;
        if (!tr.paused) { try { tr.pause(); } catch (e) {} }
      }
    }
  }

  static _startProcedural(mode) {
    AudioFX._clearTimer();
    const scales = {
      lore: [146.83, 174.61, 220.00, 261.63, 220.00, 174.61, 164.81, 130.81],
      explore: [130.81, 155.56, 196.00, 233.08, 196.00, 155.56, 146.83, 116.54],
      boss: [110.00, 110.00, 130.81, 146.83, 110.00, 164.81, 155.56, 103.83]
    };
    const tempo = mode === 'boss' ? 240 : mode === 'lore' ? 680 : 540;
    AudioFX.timer = setInterval(() => {
      if (!AudioFX.ctx || AudioFX.ctx.state !== 'running' || AudioFX.muted) return;
      const sc = scales[AudioFX.mode] || scales.explore;
      const f = sc[AudioFX.step % sc.length];
      AudioFX.tone(f, mode === 'boss' ? 0.22 : 0.65, mode === 'boss' ? 'sawtooth' : 'triangle', mode === 'boss' ? 0.045 : 0.032);
      if (AudioFX.step % 4 === 0) AudioFX.tone(f * 0.5, 0.9, 'sine', 0.04);
      AudioFX.step++;
    }, tempo);
  }

  static _playCurrentTrack(cfg, resumedBg = false, forceRetry = false) {
    const track = AudioFX.currentAudio;
    if (!track || AudioFX.muted || track._failed) return;
    if (!track.paused) {
      AudioFX.unlocked = true;
      AudioFX.autoplayBlocked = false;
      AudioFX.lastBlockReason = null;
      AudioFX._updateHint();
      AudioFX.fade(track, cfg.vol, cfg.fade || 1400);
      return;
    }
    if (track._playPending && !forceRetry) return;
    const token = ++AudioFX._playToken;
    AudioFX._stopOtherTracks(track);
    if (!resumedBg && track.paused) {
      track.volume = 0;
    }
    track._playPending = true;
    let promise = null;
    try {
      promise = track.play();
    } catch (err) {
      track._playPending = false;
      const name = (err && err.name) || 'UnknownError';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        AudioFX.autoplayBlocked = true;
        AudioFX.lastBlockReason = name;
        AudioFX._updateHint();
      } else {
        track._failed = true;
      }
      return;
    }
    const onSuccess = () => {
      if (token !== AudioFX._playToken) return;
      track._playPending = false;
      if (AudioFX.currentAudio !== track || AudioFX.muted) {
        if (!track.paused && AudioFX.currentAudio !== track) {
          clearInterval(track._fade); track._fade = null;
          try { track.pause(); } catch (e) {}
        }
        return;
      }
      AudioFX.unlocked = true;
      AudioFX.autoplayBlocked = false;
      AudioFX.lastBlockReason = null;
      AudioFX._updateHint();
      AudioFX.fade(track, cfg.vol, cfg.fade || 1400);
    };
    const onFail = err => {
      if (token !== AudioFX._playToken) return;
      track._playPending = false;
      if (AudioFX.currentAudio !== track) return;
      const name = (err && err.name) || 'UnknownError';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        AudioFX.autoplayBlocked = true;
        AudioFX.lastBlockReason = name;
        AudioFX._updateHint();
      } else if (name !== 'AbortError') {
        track._failed = true;
      }
    };
    if (promise && typeof promise.then === 'function') promise.then(onSuccess, onFail);
    else onSuccess();
  }

  static _ensurePlaying() {
    if (AudioFX.muted || !AudioFX._desiredMode) return;
    const mode = AudioFX._desiredMode;
    const cfg = AudioFX.MUSIC[mode] || AudioFX.MUSIC.explore;
    if (cfg.track) {
      let track = AudioFX.currentAudio;
      if (!track || (track._failed && window.AUDIO_DATA && window.AUDIO_DATA[cfg.track])) {
        track = AudioFX.getTrack(cfg.track);
        AudioFX.currentAudio = track;
      }
      if (track && !track._failed && track.paused) {
        AudioFX._playCurrentTrack(cfg, true);
      } else if (track && !track.paused && AudioFX.autoplayBlocked) {
        AudioFX.autoplayBlocked = false;
        AudioFX.unlocked = true;
        AudioFX._updateHint();
      }
    } else {
      if (!AudioFX.timer) AudioFX._startProcedural(mode);
      if (AudioFX.ctx && AudioFX.ctx.state !== 'running') {
        const res = AudioFX.ctx.resume();
        if (res && typeof res.then === 'function') {
          res.then(() => {
            if (AudioFX.ctx && AudioFX.ctx.state === 'running') {
              AudioFX.unlocked = true; AudioFX.autoplayBlocked = false; AudioFX._updateHint();
            }
          }).catch(() => {});
        }
      }
    }
  }

  // Avvio sincrono dentro un evento utente autorizzato (click / keydown / touchend / controller): nessun ritardo né secondo tocco.
  static startFromGesture(mode, source = 'gesture') {
    AudioFX.startedFromGamepad = (source === 'gamepad');
    const ctx = AudioFX._ensureContext();
    if (ctx && ctx.state !== 'running') {
      try {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (e) {}
    }
    AudioFX.autoplayBlocked = false;
    AudioFX.lastBlockReason = null;
    AudioFX._updateHint();
    if (mode) AudioFX.setMusic(mode);
  }

  static unlock(source = 'gesture') {
    if (AudioFX._unlockInFlight) return;
    AudioFX._unlockInFlight = true;
    const highTrust = source === 'click' || source === 'touchend' || source === 'keydown' || source === 'pointerup' || source === 'gamepad';
    if (highTrust && source !== 'gamepad') AudioFX.startedFromGamepad = false;
    try {
      const ctx = AudioFX._ensureContext();
      if (ctx && ctx.state !== 'running') {
        try {
          const res = ctx.resume();
          if (res && typeof res.then === 'function') {
            res.then(() => {
              if (AudioFX.ctx && AudioFX.ctx.state === 'running') {
                AudioFX.unlocked = true;
                if (!AudioFX.currentAudio && AudioFX.autoplayBlocked) {
                  AudioFX.autoplayBlocked = false;
                  AudioFX.lastBlockReason = null;
                  AudioFX._updateHint();
                }
              }
            }).catch(() => {});
          }
        } catch (e) {}
      } else if (ctx && ctx.state === 'running') {
        AudioFX.unlocked = true;
      }
      if (!AudioFX.muted) {
        if (AudioFX.currentAudio && AudioFX.currentAudio.paused && (!AudioFX.currentAudio._playPending || highTrust)) {
          const cfg = AudioFX.MUSIC[AudioFX.mode || AudioFX._desiredMode] || AudioFX.MUSIC.explore;
          AudioFX._playCurrentTrack(cfg, !AudioFX.autoplayBlocked, highTrust);
        } else if (!AudioFX.currentAudio && AudioFX._desiredMode) {
          AudioFX.setMusic(AudioFX._desiredMode);
        } else if (AudioFX.currentAudio && !AudioFX.currentAudio.paused) {
          AudioFX.unlocked = true;
          if (AudioFX.autoplayBlocked) { AudioFX.autoplayBlocked = false; AudioFX.lastBlockReason = null; AudioFX._updateHint(); }
        }
      }
    } finally {
      AudioFX._unlockInFlight = false;
    }
  }

  static onGamepadActivity() {
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (now - AudioFX._lastGpUnlockAt < 250) return;
    const needs = !AudioFX.unlocked
      || AudioFX.autoplayBlocked
      || (AudioFX.currentAudio && AudioFX.currentAudio.paused)
      || (AudioFX.ctx && AudioFX.ctx.state !== 'running');
    if (needs) {
      AudioFX._lastGpUnlockAt = now;
      AudioFX.unlock('gamepad');
    }
  }

  static handleOutputChange() {
    // Audio elements and AudioContext.destination follow the browser/system default output.
    // Never pin playback to a device ID: that would prevent automatic headphone handoff.
    if (AudioFX.ctx && AudioFX.ctx.state !== 'running' && !document.hidden) {
      const res = AudioFX.ctx.resume();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    }
    const track = AudioFX.currentAudio;
    if (track && track.paused && !AudioFX.muted && !AudioFX.autoplayBlocked) {
      const cfg = AudioFX.MUSIC[AudioFX.mode || AudioFX._desiredMode] || AudioFX.MUSIC.explore;
      AudioFX._playCurrentTrack(cfg, true);
    }
  }

  static watchOutputChanges() {
    if (AudioFX.outputHandlingReady) return;
    AudioFX.outputHandlingReady = true;
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', () => AudioFX.handleOutputChange());
    }
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        AudioFX.handleOutputChange();
        if (AudioFX.autoplayBlocked) AudioFX.unlock('visibility');
      }
    });
    window.addEventListener('focus', () => {
      if (!AudioFX.muted && (AudioFX.autoplayBlocked || (AudioFX.currentAudio && AudioFX.currentAudio.paused))) {
        AudioFX.unlock('focus');
      }
    });
  }

  static getTrack(key) {
    const existing = AudioFX.tracks[key];
    const hasPreloaded = !!(window.AUDIO_DATA && window.AUDIO_DATA[key]);
    const canUpgradeToBlob = !!(existing && hasPreloaded && !existing._fromBlob && existing.paused && (!existing.currentTime || existing.currentTime === 0));
    if (existing && !canUpgradeToBlob && !(existing._failed && hasPreloaded)) return existing;
    const map = {
      wistful: 'assets/audio/Wistful Solemnity.mp3',
      gate: 'assets/audio/The Frameless Gate.mp3',
      chapel: 'assets/audio/Stone Corridors of the Chapel.mp3',
      oath: 'assets/audio/The Oath That Outlived the.mp3',
      sanctuary: 'assets/audio/The Sanctuary Loop.mp3',
      glass: 'assets/audio/Crimson Glass Garden.mp3',
      glassboss: 'assets/audio/The Gardens Wrath.mp3'
    };
    const src = (window.AUDIO_DATA && window.AUDIO_DATA[key]) || map[key];
    if (!src) return null;
    if (existing && existing._fade) { clearInterval(existing._fade); existing._fade = null; }
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0;
    a.preload = 'auto';
    a.playsInline = true;
    if (typeof a.setAttribute === 'function') { try { a.setAttribute('playsinline', ''); } catch (e) {} }
    a._targetVolume = 0;
    a._fromBlob = hasPreloaded;
    a.onerror = () => { a._failed = true; };
    if (typeof a.load === 'function') { try { a.load(); } catch (e) {} }
    if (canUpgradeToBlob && AudioFX.currentAudio === existing) AudioFX.currentAudio = a;
    AudioFX.tracks[key] = a;
    return a;
  }

  // Tenta l'avvio automatico reale (non simulato) della musica al caricamento.
  // Se il browser consente l'autoplay parte subito; se lo blocca con NotAllowedError, resta silenzioso senza banner sul titolo
  // e si sblocca automaticamente alla prima interazione normale dell'utente.
  static tryAutoplay(mode = 'title') {
    AudioFX._desiredMode = mode;
    const ctx = AudioFX._ensureContext();
    if (ctx && ctx.state !== 'running') {
      try {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (e) {}
    }
    AudioFX.setMusic(mode);
  }

  static onPreloadedAudio(key) {
    if (!window.AUDIO_DATA || !window.AUDIO_DATA[key]) return;
    const tr = AudioFX.tracks[key];
    if (tr && !tr._fromBlob && tr.paused && (!tr.currentTime || tr.currentTime === 0)) {
      AudioFX.getTrack(key);
    }
  }

  static tone(freq, dur = 0.2, type = 'sine', vol = 0.08, slide = 0) {
    if (AudioFX.muted || !AudioFX.ctx || AudioFX.ctx.state !== 'running') return;
    const c = AudioFX.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * AudioFX.masterVolume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // Quale traccia per quale momento. The Sanctuary Loop SOLO nell'hub; Stone Corridors of the Chapel nel tutorial; The Oath That Outlived the nel boss del tutorial; The Frameless Gate per titolo, filmati e boss.
  // null = nessun MP3: musica procedurale di sottofondo (zone di esplorazione diverse dall'hub).
  static MUSIC = {
    title:   { track: 'gate',    vol: 0.40, fade: 900 },
    lore:    { track: 'gate',    vol: 0.36 },
    boss:    { track: 'gate',    vol: 0.42 },
    hub:     { track: 'sanctuary', vol: 0.30 },   // Santuario del Legame
    tutorial:{ track: 'chapel',  vol: 0.32 },   // tut_1, tut_2, tut_3, foresta_1..3
    tutboss: { track: 'oath',    vol: 0.42 },   // Custode della Soglia
    glass:   { track: 'glass',   vol: 0.32 },   // Palazzo di Vetro
    glassboss:{ track: 'glassboss', vol: 0.42 }, // Regina delle Rose
    explore: { track: null,      vol: 0.28 }
  };

  // true solo se il browser registra una reale attivazione utente (evita falsi positivi su AudioContext desktop).
  static canAutoplay() {
    try {
      return !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
    } catch (e) { return false; }
  }

  static fade(a, to, ms, done) {
    clearInterval(a._fade);
    const from = a.volume, t0 = performance.now(), duration = Math.max(1, ms);
    a._targetVolume = Math.max(0, Math.min(1, to));
    a._fade = setInterval(() => {
      const u = Math.min(1, (performance.now() - t0) / duration), target = a._targetVolume * AudioFX.masterVolume;
      a.volume = Math.max(0, Math.min(1, from + (target - from) * u));
      if (u >= 1) { clearInterval(a._fade); a._fade = null; a.volume = target; if (done) done(); }
    }, 40);
  }

  static setMusic(mode, opts = {}) {
    AudioFX._desiredMode = mode;
    if (AudioFX.mode === mode) {
      const cfg = AudioFX.MUSIC[mode] || AudioFX.MUSIC.explore;
      const playing = cfg.track
        ? (AudioFX.currentAudio && !AudioFX.currentAudio.paused && !AudioFX.autoplayBlocked)
        : (AudioFX.timer && AudioFX.ctx && AudioFX.ctx.state === 'running');
      if (playing) return;
      AudioFX._ensurePlaying();
      return;
    }
    const prevMode = AudioFX.mode;
    AudioFX.mode = mode;
    AudioFX._clearTimer();
    const old = AudioFX.currentAudio; AudioFX.currentAudio = null;
    const cfg = AudioFX.MUSIC[mode] || AudioFX.MUSIC.explore;
    const track = (!mode || AudioFX.muted || !cfg.track) ? null : AudioFX.getTrack(cfg.track);
    if (old && old !== track) {
      if (opts.keepBg && !old.paused && !old._failed) {
        if (AudioFX.keptBg && AudioFX.keptBg !== old) {
          const prevKept = AudioFX.keptBg;
          AudioFX.fade(prevKept, 0, 500, () => { if (prevKept !== AudioFX.currentAudio && prevKept !== AudioFX.keptBg) prevKept.pause(); });
        }
        AudioFX.keptBg = old;
        AudioFX.keptBgMode = prevMode;
        AudioFX.fade(old, 0, 700);
      } else {
        AudioFX.fade(old, 0, 700, () => { if (old !== AudioFX.currentAudio && old !== AudioFX.keptBg) old.pause(); });
      }
    }
    if (AudioFX.keptBg && AudioFX.keptBg !== track && !opts.keepBg) {
      const kb = AudioFX.keptBg; AudioFX.keptBg = null; AudioFX.keptBgMode = null;
      AudioFX.fade(kb, 0, 500, () => { if (kb !== AudioFX.currentAudio && kb !== AudioFX.keptBg) kb.pause(); });
    }
    if (!mode || AudioFX.muted) {
      AudioFX.autoplayBlocked = false;
      AudioFX._updateHint();
      return;
    }
    if (track && !track._failed) {
      AudioFX.currentAudio = track;
      const resumedBg = (track === AudioFX.keptBg);
      if (resumedBg) { AudioFX.keptBg = null; AudioFX.keptBgMode = null; }
      if (old !== track && !resumedBg && track.paused) { track.volume = 0; track.currentTime = 0; }
      AudioFX._playCurrentTrack(cfg, resumedBg || old === track);
      return;
    }
    AudioFX._startProcedural(mode);
  }

  static play(sfx) {
    if (AudioFX.muted || !AudioFX.ctx) return;
    if (sfx === 'slash') AudioFX.tone(320, 0.11, 'sawtooth', 0.07, 95);
    else if (sfx === 'bolt') AudioFX.tone(540, 0.16, 'triangle', 0.07, 240);
    else if (sfx === 'nova') { AudioFX.tone(220, 0.35, 'sawtooth', 0.09, 65); AudioFX.tone(440, 0.3, 'sine', 0.06, 880); }
    else if (sfx === 'hit') AudioFX.tone(140, 0.14, 'square', 0.08, 55);
    else if (sfx === 'heal') { AudioFX.tone(392, 0.18, 'sine', 0.06); setTimeout(() => AudioFX.tone(523.25, 0.25, 'sine', 0.06), 90); }
    else if (sfx === 'pickup') { AudioFX.tone(587, 0.12, 'triangle', 0.06); setTimeout(() => AudioFX.tone(880, 0.22, 'triangle', 0.06), 80); }
    else if (sfx === 'crystal') { AudioFX.tone(523.25, 0.25, 'sine', 0.07); setTimeout(() => AudioFX.tone(659.25, 0.3, 'triangle', 0.06), 80); setTimeout(() => AudioFX.tone(783.99, 0.4, 'sine', 0.07), 160); }
    else if (sfx === 'death') {
      if (!AudioFX._deathAudioTried) {
        AudioFX._deathAudioTried = true;
        try {
          const da = new Audio('assets/audio/death.mp3');
          da.onerror = () => { AudioFX._deathAudio = null; };
          da.oncanplaythrough = () => { AudioFX._deathAudio = da; };
        } catch (e) {}
      }
      if (AudioFX._deathAudio) {
        try { AudioFX._deathAudio.currentTime = 0; AudioFX._deathAudio.volume = 0.72 * AudioFX.masterVolume; AudioFX._deathAudio.play().catch(() => {}); } catch (e) {}
      }
      AudioFX.tone(65.41, 2.8, 'sawtooth', 0.095, 36.71);
      AudioFX.tone(98.00, 2.2, 'triangle', 0.075, 55.00);
      setTimeout(() => { AudioFX.tone(130.81, 1.9, 'sine', 0.06, 98.00); AudioFX.tone(196.00, 1.6, 'triangle', 0.035, 110.00); }, 180);
      setTimeout(() => AudioFX.tone(49.00, 2.5, 'sine', 0.09, 28.00), 420);
    }
    else if (sfx === 'choice_pure') {
      [293.66, 440, 587.33, 880].forEach((f, idx) => setTimeout(() => AudioFX.tone(f, 1.4, 'sine', 0.055), idx * 90));
    }
    else if (sfx === 'choice_dark') {
      AudioFX.tone(73.42, 1.8, 'sawtooth', 0.085, 41.2);
      setTimeout(() => AudioFX.tone(110, 1.4, 'square', 0.04, 55), 110);
      setTimeout(() => AudioFX.tone(146.83, 1.2, 'triangle', 0.05, 65.4), 220);
    }
    else if (sfx === 'checkpoint_activate') {
      AudioFX.tone(196.0, 1.5, 'sine', 0.06, 293.66);
      [293.66, 392.0, 440.0, 587.33, 880.0].forEach((f, idx) =>
        setTimeout(() => AudioFX.tone(f, 1.35, idx % 2 ? 'triangle' : 'sine', 0.052), idx * 75));
    }
    else if (sfx === 'checkpoint_rest') {
      AudioFX.tone(146.83, 1.6, 'sine', 0.055, 196.0);
      [220.0, 293.66, 369.99, 440.0].forEach((f, idx) =>
        setTimeout(() => AudioFX.tone(f, 1.25, 'sine', 0.045), idx * 90));
    }
    else if (sfx === 'remembrance') {
      [196, 293.66, 392, 466.16].forEach((f, idx) => setTimeout(() => AudioFX.tone(f, 0.9, 'triangle', 0.05), idx * 70));
    }
    else if (sfx === 'fog_cross') {
      AudioFX.tone(92, 0.85, 'sine', 0.07, 46);
      AudioFX.tone(184, 0.65, 'triangle', 0.035, 118);
      setTimeout(() => AudioFX.tone(246.94, 0.7, 'sine', 0.028, 164), 120);
    }
    else if (sfx === 'boss_reveal') {
      AudioFX.tone(55.0, 2.2, 'sawtooth', 0.08, 36.71);
      AudioFX.tone(110.0, 1.8, 'triangle', 0.06, 82.41);
      setTimeout(() => { AudioFX.tone(164.81, 1.4, 'sine', 0.045, 110); AudioFX.tone(220, 1.1, 'triangle', 0.03, 146.8); }, 180);
    }
    else if (sfx === 'blade_wave') {
      AudioFX.tone(420, 0.24, 'sawtooth', 0.075, 120);
      AudioFX.tone(840, 0.16, 'triangle', 0.04, 340);
    }
    else if (sfx === 'iron_slam') {
      AudioFX.tone(68, 0.45, 'sawtooth', 0.095, 28);
      AudioFX.tone(150, 0.22, 'square', 0.055, 52);
    }
    else if (sfx === 'rite_purify') {
      AudioFX.tone(146.83, 2.4, 'sine', 0.055, 220.0);
      [293.66, 369.99, 440.0, 587.33, 739.99, 880.0].forEach((f, idx) =>
        setTimeout(() => AudioFX.tone(f, 1.8, idx % 2 ? 'triangle' : 'sine', 0.048), idx * 140));
    }
    else if (sfx === 'rite_purify_climax') {
      [293.66, 440.0, 587.33, 880.0, 1174.66].forEach((f, idx) =>
        setTimeout(() => AudioFX.tone(f, 2.2, idx < 2 ? 'sine' : 'triangle', 0.058), idx * 55));
      AudioFX.tone(146.83, 2.5, 'sine', 0.07, 196.0);
    }
    else if (sfx === 'rite_absorb') {
      AudioFX.tone(65.41, 2.6, 'sawtooth', 0.075, 98.0);
      AudioFX.tone(98.0, 2.2, 'triangle', 0.055, 55.0);
      [130.81, 155.56, 196.0, 233.08].forEach((f, idx) =>
        setTimeout(() => AudioFX.tone(f, 1.1, 'sawtooth', 0.04, f * 0.62), 200 + idx * 240));
    }
    else if (sfx === 'rite_absorb_climax') {
      AudioFX.tone(55.0, 2.0, 'sawtooth', 0.1, 29.0);
      AudioFX.tone(110.0, 1.5, 'square', 0.06, 41.2);
      setTimeout(() => { AudioFX.tone(220.0, 1.2, 'sawtooth', 0.05, 82.41); AudioFX.tone(440.0, 1.0, 'triangle', 0.04, 164.81); }, 80);
    }
  }
}
window.AudioFX = AudioFX;
AudioFX.watchOutputChanges();
window.addEventListener('pointerdown', () => AudioFX.unlock('pointerdown'), { capture: true, passive: true });
window.addEventListener('pointerup', () => AudioFX.unlock('pointerup'), { capture: true, passive: true });
window.addEventListener('touchstart', () => AudioFX.unlock('touchstart'), { capture: true, passive: true });
window.addEventListener('touchend', () => AudioFX.unlock('touchend'), { capture: true, passive: true });
window.addEventListener('keydown', () => AudioFX.unlock('keydown'), { capture: true, passive: true });
window.addEventListener('click', () => AudioFX.unlock('click'), { capture: true, passive: true });
window.addEventListener('gamepadconnected', () => AudioFX.onGamepadActivity());
