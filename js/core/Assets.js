// Sprite procedurali di segnaposto. Per usare i tuoi sprite basta mettere
// assets/sprites/<chiave>.png (player, rabbia, paura, invidia, re_oscurita, angelo_luce, ombra_equilibrio):
// se il file esiste sostituisce automaticamente quello procedurale.
class Assets {
  static files = window.Preload ? Preload.files : {};   // lo stesso oggetto riempito da Preload.js
  // Sprite veri (ritagliati dalle tavole di riferimento): Vegliante, Lupo di Vetro, oggetti.
  // Se esiste window.SPRITE_DATA (versione single-file) le immagini arrivano da lì, altrimenti da assets/sprites/.
  static SPRITES = window.ASSET_MANIFEST ? ASSET_MANIFEST.sprites : (() => {
    const a = ['vegliante_idle', 'vegliante_attack', 'vegliante_dodge', 'vegliante_jump', 'vegliante_interact', 'vegliante_hit', 'vegliante_death'];
    for (const k of ['edran', 're_oscurita', 'angelo_luce', 'ombra_equilibrio', 'rabbia', 'paura', 'invidia', 'avidita']) {
      for (const p of ['front', 'q34', 'back']) a.push(k + '_' + p);
    }
    for (const v of ['front', 'q34', 'back']) a.push('vegliante_' + v, 'vegliante_' + v + '_hd');
    for (let i = 0; i < 4; i++) a.push('vegliante_walk' + i);
    for (let i = 0; i < 5; i++) a.push('vegliante_run' + i, 'lupo_turn' + i);
    // Camminate direzionali del Vegliante (tavole "movimento"): laterale 6 frame, frontale/schiena 3, diagonali 4/5 + idle diagonali.
    // Tutti questi frame hanno il corpo centrato sull'immagine e i piedi sul bordo basso; il "in piedi" è alto 300 px (vedi Player.VEG_K).
    for (let i = 0; i < 6; i++) a.push('vegliante_sr' + i);
    for (let i = 0; i < 3; i++) a.push('vegliante_wf' + i, 'vegliante_wb' + i);
    for (let i = 0; i < 4; i++) a.push('vegliante_fd' + i);
    for (let i = 0; i < 5; i++) a.push('vegliante_bd' + i);
    a.push('vegliante_fdidle', 'vegliante_bdidle');
    for (let i = 0; i < 3; i++) a.push('lupo_idle' + i);
    for (let i = 0; i < 2; i++) a.push('lupo_stalk' + i, 'lupo_lunge' + i);
    ['spada', 'anello', 'anello_lato', 'anello_sigillo', 'campanella', 'campana', 'lanterna_a', 'lanterna', 'lanterna_c'].forEach(k => a.push('item_' + k));
    a.push('monumento_vincolo', 'checkpoint');
    a.push('druida_corazzato', 'druida_corazzato_front', 'folletto_arciere', 'folletto_guerriero');
    for (const d of ['wd', 'wu', 'wl', 'wr', 'ad', 'au', 'al', 'ar']) for (let i = 0; i < 5; i++) a.push('tut_boss_' + d + i);
    a.push('druida_corazzato_d0', 'druida_corazzato_d1', 'druida_corazzato_s0', 'druida_corazzato_s1', 'druida_corazzato_u0', 'druida_corazzato_cast0', 'druida_corazzato_cast1');
    a.push('folletto_arciere_d0', 'folletto_arciere_s0', 'folletto_arciere_aim0', 'folletto_arciere_u0');
    a.push('folletto_guerriero_d0', 'folletto_guerriero_s0', 'folletto_guerriero_atk0', 'folletto_guerriero_atk1', 'folletto_guerriero_u0');
    return a;
  })();
  static init() {
    if (window.Preload) { Preload.start(); return; }   // il caricamento con priorità è già in corso (Preload.js)
    ['player', 'rabbia', 'paura', 'invidia', 'avidita', 're_oscurita', 'angelo_luce', 'ombra_equilibrio', 'edran', ...Assets.SPRITES].forEach(k => {
      const im = new Image();
      im.onload = () => { Assets.files[k] = im; if (Assets.onLoad) Assets.onLoad(k); };
      im.src = (window.SPRITE_DATA && window.SPRITE_DATA[k]) || 'assets/sprites/' + k + '.png';
    });
    for (const z of ['tut_1', 'foresta_1', 'foresta_2', 'foresta_3', 'tut_2', 'tut_3', 'santuario', 'villaggio', 'foresta', 'cratere', 'catacombe', 'palude', 'torre', 'giardino', 'gola', 'monte', 'tesoro', 'bastione', 'cattedrale',
      ...((typeof PALAZZO_ZONE_IDS !== 'undefined') ? PALAZZO_ZONE_IDS : [])]) {
      const bg = new Image();
      bg.onload = () => { Assets.files['bg_' + z] = bg; };
      bg.onerror = () => {
        if (!bg.dataset.jpg) { bg.dataset.jpg = '1'; bg.src = 'assets/backgrounds/' + z + '.jpg'; }
      };
      bg.src = (window.BG_DATA && window.BG_DATA[z]) || 'assets/backgrounds/' + z + '.png';
    }
    const map = new Image();
    map.onload = () => { Assets.files.map_regno = map; };
    map.src = 'mappa.jpeg';
  }
  static img(k) { return Assets.files[k] || null; }
  static make(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); fn((x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); }); return c;
  }
  static playerSprite(cfg, frame = 0) {
    if (Assets.files.player) return Assets.files.player;
    const step = frame % 4;
    const bob = (step === 1 || step === 3) ? -2 : 0;
    const legL = step === 1 ? 3 : step === 3 ? -3 : 0, legR = -legL;
    const armL = step === 1 ? -3 : step === 3 ? 3 : 0, armR = -armL;
    const c = document.createElement('canvas'); c.width = 96; c.height = 96;
    const g = c.getContext('2d');
    const cloak = cfg.body || '#3a6ea5', darkCloak = U.mix(cloak, '#000000', 0.48), lightCloak = U.mix(cloak, '#ffffff', 0.25);
    const trim = cfg.hair || '#8b4513', metal = '#7c8896', darkMetal = '#3b424c';
    // Mantello posteriore svolazzante
    g.fillStyle = darkCloak;
    g.beginPath(); g.moveTo(30, 32 + bob); g.lineTo(66, 32 + bob); g.lineTo(74 + (step === 1 ? 3 : -2), 82); g.lineTo(22 - (step === 3 ? 3 : -2), 82); g.closePath(); g.fill();
    // Gambe e stivali
    g.fillStyle = '#1f2029'; g.fillRect(35, 64 + legL, 9, 22); g.fillRect(52, 64 + legR, 9, 22);
    g.fillStyle = '#141318'; g.fillRect(33, 80 + legL, 12, 8); g.fillRect(51, 80 + legR, 12, 8);
    // Tunica e cintura
    g.fillStyle = cloak; g.fillRect(32, 34 + bob, 32, 34);
    g.fillStyle = lightCloak; g.fillRect(42, 36 + bob, 12, 30);
    g.fillStyle = trim; g.fillRect(32, 54 + bob, 32, 5);
    g.fillStyle = '#ffd54f'; g.fillRect(45, 54 + bob, 6, 5);
    // Spallacci corazzati
    g.fillStyle = metal; g.fillRect(26, 33 + bob, 11, 10); g.fillRect(59, 33 + bob, 11, 10);
    g.fillStyle = darkMetal; g.fillRect(26, 40 + bob, 11, 3); g.fillRect(59, 40 + bob, 11, 3);
    // Braccia e guanti
    g.fillStyle = cloak; g.fillRect(24, 42 + bob + armL, 8, 16); g.fillRect(64, 42 + bob + armR, 8, 16);
    g.fillStyle = darkMetal; g.fillRect(24, 56 + bob + armL, 8, 6); g.fillRect(64, 56 + bob + armR, 8, 6);
    // Cappuccio / Elmo Dark Fantasy + Capelli/Cresta
    g.fillStyle = trim; g.fillRect(36, 10 + bob, 24, 8);
    g.fillStyle = darkCloak;
    g.beginPath(); g.moveTo(48, 8 + bob); g.lineTo(64, 22 + bob); g.lineTo(62, 36 + bob); g.lineTo(34, 36 + bob); g.lineTo(32, 22 + bob); g.closePath(); g.fill();
    g.fillStyle = '#0d0914'; g.fillRect(37, 19 + bob, 22, 14);
    // Occhi luminosi sotto il cappuccio
    g.fillStyle = '#d8b4ff'; g.fillRect(41, 24 + bob, 4, 3); g.fillRect(51, 24 + bob, 4, 3);
    return c;
  }
  static bossSprite(key, color, variant) {
    return Assets.files[key] || Assets.make(32, 32, px => {
      const dark = U.mix(color, '#000000', .45), light = U.mix(color, '#ffffff', .5);
      for (let y = 6; y < 30; y++) for (let x = 2; x < 30; x++) {
        const dx = (x - 16) / 13, dy = (y - 18) / 11.5, d = dx * dx + dy * dy;
        if (d < 1) px(x, y, 1, 1, d > .75 ? dark : color);
      }
      if (variant === 'horns') { px(6, 2, 3, 7, color); px(23, 2, 3, 7, color); }
      if (variant === 'halo') { px(8, 1, 16, 2, light); px(8, 3, 2, 2, light); px(22, 3, 2, 2, light); }
      if (variant === 'mask') { px(8, 11, 16, 9, light); }
      if (variant === 'eye') { px(10, 12, 12, 10, '#fff'); px(14, 14, 5, 6, '#000'); return; }
      px(10, 14, 4, 4, '#fff'); px(18, 14, 4, 4, '#fff'); px(12, 15, 2, 2, '#000'); px(20, 15, 2, 2, '#000');
      px(12, 23, 8, 2, '#000');
    });
  }
}
