// Elenco centrale degli asset e delle loro priorità (letto da Preload.js e da Assets.js).
// "critical" = tutto ciò che serve dalla schermata iniziale fino al Santuario del Legame (hub): parte subito, in parallelo.
// Il resto (boss e zone successive) si scarica dopo, a priorità bassa.
(function () {
  const sprites = [];
  const add = (...k) => sprites.push(...k);
  // Il Vegliante e le camminate direzionali (tavole "movimento"): prima dei nemici perché è sempre sullo schermo
  add('vegliante_idle', 'vegliante_attack', 'vegliante_dodge', 'vegliante_jump', 'vegliante_interact', 'vegliante_hit', 'vegliante_death');
  for (const v of ['front', 'q34', 'back']) add('vegliante_' + v, 'vegliante_' + v + '_hd');
  for (let i = 0; i < 4; i++) add('vegliante_walk' + i);
  for (let i = 0; i < 5; i++) add('vegliante_run' + i);
  for (let i = 0; i < 6; i++) add('vegliante_sr' + i);
  for (let i = 0; i < 3; i++) add('vegliante_wf' + i, 'vegliante_wb' + i);
  for (let i = 0; i < 4; i++) add('vegliante_fd' + i);
  for (let i = 0; i < 5; i++) add('vegliante_bd' + i);
  add('vegliante_fdidle', 'vegliante_bdidle');
  for (const p of ['front', 'q34', 'back']) add('edran_' + p);
  for (let i = 0; i < 5; i++) add('lupo_turn' + i);
  for (let i = 0; i < 3; i++) add('lupo_idle' + i);
  for (let i = 0; i < 2; i++) add('lupo_stalk' + i, 'lupo_lunge' + i);
  add('monumento_vincolo', 'checkpoint', 'druida_corazzato', 'druida_corazzato_front', 'folletto_arciere', 'folletto_guerriero');
  for (const d of ['wd', 'wu', 'wl', 'wr', 'ad', 'au', 'al', 'ar']) for (let i = 0; i < 5; i++) add('tut_boss_' + d + i);
  add('druida_corazzato_d0', 'druida_corazzato_d1', 'druida_corazzato_s0', 'druida_corazzato_s1', 'druida_corazzato_u0', 'druida_corazzato_cast0', 'druida_corazzato_cast1');
  add('folletto_arciere_d0', 'folletto_arciere_s0', 'folletto_arciere_aim0', 'folletto_arciere_u0');
  add('folletto_guerriero_d0', 'folletto_guerriero_s0', 'folletto_guerriero_atk0', 'folletto_guerriero_atk1', 'folletto_guerriero_u0');
  ['spada', 'anello', 'anello_lato', 'anello_sigillo', 'campanella', 'campana', 'lanterna_a', 'lanterna', 'lanterna_c'].forEach(k => add('item_' + k));
  // Boss e finali: servono dopo il Santuario
  for (const k of ['re_oscurita', 'angelo_luce', 'ombra_equilibrio', 'rabbia', 'paura', 'invidia', 'avidita']) for (const p of ['front', 'q34', 'back']) add(k + '_' + p);

  const CRITICAL = /^(vegliante_|edran_|lupo_|item_|monumento_vincolo|checkpoint|tut_boss_|druida_corazzato|folletto_)/;
  window.ASSET_MANIFEST = {
    sprites,
    isCritical: k => CRITICAL.test(k),
    // fondali del percorso: Atrio, Bosco Spoglio (x3), Corridoio, Soglia del Guardiano, Santuario del Legame
    backgroundsCritical: ['tut_1', 'foresta_1', 'foresta_2', 'foresta_3', 'tut_2', 'tut_3', 'santuario',
      // Palazzo di Vetro: caricati insieme al resto prima di entrare nel gioco
      'foresta_pt1', 'foresta_pt2', 'ingresso_giardino', 'via_reale', 'giardini_centro', 'labirinto', 'cupola_di_vetro',
      'stanza_portale_uno', 'reame_di_cristallo', 'via_del_cristallo', 'ultimo_portale', 'stanza_pre_regina_rose', 'arena_boss_regina_rose'],
    // zone successive: Preload.tryBg() prova il file solo quando il giocatore entra nella zona (se manca, sfondo procedurale)
    backgroundsOptional: ['villaggio', 'foresta', 'cratere', 'catacombe', 'palude', 'torre', 'giardino', 'gola', 'monte', 'tesoro', 'bastione', 'cattedrale',
      ],
    map: 'mappa.jpeg',
    // musiche nell'ordine in cui servono: titolo/filmati/boss -> tutorial -> boss del tutorial -> hub
    audioCritical: [
      ['gate', 'assets/audio/The Frameless Gate.mp3'],
      ['chapel', 'assets/audio/Stone Corridors of the Chapel.mp3'],
      ['oath', 'assets/audio/The Oath That Outlived the.mp3'],
      ['sanctuary', 'assets/audio/The Sanctuary Loop.mp3'],
      ['glass', 'assets/audio/Crimson Glass Garden.mp3'],
      ['glassboss', 'assets/audio/The Gardens Wrath.mp3']
    ]
    // 'wistful' (Wistful Solemnity) non è più usata da AudioFX.MUSIC: non viene scaricata.
  };
})();
