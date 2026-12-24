const PALAZZO_ZONE_IDS = [
  'foresta_pt1', 'foresta_pt2', 'ingresso_giardino', 'via_reale', 'giardini_centro',
  'labirinto', 'cupola_di_vetro', 'stanza_portale_uno', 'reame_di_cristallo',
  'via_del_cristallo', 'ultimo_portale', 'stanza_pre_regina_rose', 'arena_boss_regina_rose'
];
const PALAZZO_MAP_POSITIONS = {
  santuario: [75, 285],
  foresta_pt1: [195, 285], foresta_pt2: [315, 285], ingresso_giardino: [435, 285],
  via_reale: [435, 210], giardini_centro: [435, 135], labirinto: [315, 135],
  cupola_di_vetro: [555, 135], stanza_portale_uno: [555, 210], reame_di_cristallo: [555, 285],
  via_del_cristallo: [675, 285], ultimo_portale: [675, 210],
  stanza_pre_regina_rose: [675, 135], arena_boss_regina_rose: [795, 135]
};
const PALAZZO_K = 1.5;
const pP = (x, y) => [Math.round(x * PALAZZO_K), Math.round(y * PALAZZO_K)];
const pCol = (outer, ell = [], polys = [], caps = [], occ = [], fight = false) => ({ outer, ell, polys, caps, occ, fight });
const pExit = (x, y, to, sx, sy, label) => {
  const [wx, wy] = pP(x, y), [spawnX, spawnY] = pP(sx, sy);
  return { x: wx, y: wy, r: 54, to, sx: spawnX, sy: spawnY, label };
};
const pFoe = (x, y, cfg) => {
  const [wx, wy] = pP(x, y);
  return { x: wx, y: wy, ...cfg };
};
const pZone = cfg => {
  const [bx, by] = pP(cfg.spawn[0], cfg.spawn[1]);
  return {
    id: cfg.id, name: cfg.name, mapLabel: cfg.short || cfg.name, sub: cfg.sub, biome: cfg.biome || 'giardino',
    w: 1920, h: 1080, mapX: cfg.map[0], mapY: cfg.map[1], mapIcon: cfg.icon,
    mapDesc: cfg.desc, art: true, checkpoint: true,
    bonfire: { x: bx, y: by - 65, name: cfg.name, hidden: true },
    roads: [], walls: [], blocks: [], props: [], chests: [], exits: [], enemies: [],
    col: cfg.col,
    ...(cfg.data || {})
  };
};
const pRect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
const santuarioPalazzoGate = hP(93, 515);
const forestaPt1Entry = pP(105, 360);
const forestaPt1WestExit = pP(45, 360);

Object.assign(WORLD_ZONES, {
  foresta_pt1: pZone({
    id: 'foresta_pt1', name: 'Foresta — Sentiero Occidentale', short: 'Foresta I', sub: 'Palazzo di Vetro',
    map: [250, 280], icon: '♠', spawn: [105, 360],
    desc: 'Il sentiero si apre tra alberi antichi. A Est conduce alla seconda radura.',
    col: pCol(
      [[20, 225], [130, 155], [355, 115], [520, 165], [705, 150], [925, 155], [1165, 115], [1260, 225], [1260, 515], [1165, 645], [935, 620], [735, 675], [500, 625], [300, 675], [95, 605], [20, 495]],
      [[705, 315, 45, 22], [1145, 455, 24, 20], [150, 520, 30, 22], [360, 150, 24, 18], [1030, 155, 24, 18]],
      [pRect(0, 0, 80, 190), pRect(1180, 0, 1280, 160)],
      [], [
        [175, [[0, 0], [290, 0], [305, 65], [275, 125], [200, 150], [115, 155], [30, 130], [0, 115]], 0.52],
        [315, [[665, 25], [755, 22], [820, 65], [855, 140], [860, 210], [825, 265], [750, 295], [655, 285], [570, 250], [545, 195], [570, 135], [635, 105], [645, 55]], 0.50],
        [560, [[1120, 385], [1185, 370], [1255, 390], [1280, 440], [1280, 550], [1190, 565], [1125, 525], [1095, 460]], 0.50],
        [615, [[0, 435], [120, 425], [235, 445], [335, 495], [380, 560], [365, 635], [240, 655], [80, 635], [0, 590]], 0.50],
        [620, [[990, 460], [1115, 445], [1230, 475], [1280, 530], [1280, 645], [1130, 655], [1000, 625], [955, 550]], 0.50]
      ], false
    ),
    data: {
      exits: [
        pExit(1235, 360, 'foresta_pt2', 1170, 355, 'Sentiero orientale'),
        {
          x: forestaPt1WestExit[0], y: forestaPt1WestExit[1], r: 54,
          to: 'santuario', sx: santuarioPalazzoGate[0], sy: santuarioPalazzoGate[1],
          label: 'Ritorno al Santuario del Legame'
        }
      ]
    }
  }),
  foresta_pt2: pZone({
    id: 'foresta_pt2', name: 'Foresta — Crocevia delle Rose', short: 'Foresta II', sub: 'Palazzo di Vetro',
    map: [370, 280], icon: '♣', spawn: [1170, 355],
    desc: 'Un crocevia di pietra e radici collega il bosco al cancello del giardino.',
    col: pCol(
      [[20, 290], [280, 290], [340, 225], [460, 225], [515, 295], [690, 295], [755, 225], [900, 225], [970, 290], [1260, 290], [1260, 420], [980, 420], [880, 505], [780, 575], [500, 575], [400, 505], [290, 420], [20, 420]],
      [[685, 515, 58, 44], [210, 235, 32, 24], [1075, 240, 32, 24]],
      [pRect(0, 0, 1280, 90), pRect(0, 635, 1280, 720)],
      [],
      [
        [220, [[0, 0], [275, 0], [285, 85], [250, 165], [180, 200], [70, 200], [0, 175]], 0.50],
        [235, [[845, 0], [1280, 0], [1280, 210], [1160, 225], [1010, 210], [890, 165], [840, 95]], 0.50],
        [600, [[0, 430], [180, 425], [330, 445], [420, 515], [440, 600], [310, 635], [110, 635], [0, 595]], 0.50],
        [600, [[870, 440], [1030, 425], [1280, 435], [1280, 610], [1090, 635], [905, 620], [835, 540]], 0.50]
      ]
    ),
    data: {
      exits: [
        pExit(45, 355, 'ingresso_giardino', 640, 610, 'Cancello del Giardino'),
        pExit(1235, 355, 'foresta_pt1', 1170, 360, 'Ritorno alla prima radura')
      ]
    }
  }),
  ingresso_giardino: pZone({
    id: 'ingresso_giardino', name: 'Ingresso del Giardino', short: 'Ingresso', sub: 'Palazzo di Vetro',
    map: [490, 280], icon: '⚿', spawn: [640, 610],
    desc: 'Il cancello reale sbarra il viale. Avvicinati alla soglia e premi E per aprirlo.',
    col: pCol(
      [[355, 700], [355, 435], [890, 435], [890, 700]],
      [[480, 645, 22, 26], [800, 645, 22, 26]],
      [pRect(0, 0, 1280, 430)],
      [],
      []
    ),
    data: {
      exits: [
        pExit(640, 450, 'via_reale', 640, 105, 'Cancello reale — premi E per aprire'),
        pExit(640, 675, 'foresta_pt2', 105, 355, 'Ritorno al bosco')
      ]
    }
  }),
  via_reale: pZone({
    id: 'via_reale', name: 'Via Reale', short: 'Via Reale', sub: 'Palazzo di Vetro',
    map: [490, 210], icon: '║', spawn: [640, 105],
    desc: 'Un corridoio marmoreo attraversa il palazzo da Nord a Sud.',
    col: pCol(
      [[505, 15], [775, 15], [775, 705], [505, 705]],
      [[505, 95, 26, 26], [775, 95, 26, 26], [505, 625, 26, 26], [775, 625, 26, 26]],
      [pRect(0, 0, 470, 720), pRect(810, 0, 1280, 720)],
      [],
      []
    ),
    data: {
      exits: [
        pExit(640, 675, 'giardini_centro', 640, 610, 'Giardini centrali'),
        pExit(640, 45, 'ingresso_giardino', 640, 515, 'Ritorno al cancello')
      ]
    }
  }),
  giardini_centro: pZone({
    id: 'giardini_centro', name: 'Giardini Centrali', short: 'Giardini', sub: 'Palazzo di Vetro',
    map: [490, 140], icon: '✿', spawn: [640, 610],
    desc: 'Il viale centrale si divide: a Ovest il labirinto, a Est la cupola di vetro.',
    col: pCol(
      [[505, 165], [775, 165], [775, 255], [1265, 255], [1265, 450], [775, 450], [775, 705], [505, 705], [505, 450], [15, 450], [15, 255], [505, 255]],
      [[445, 345, 42, 32], [835, 345, 42, 32]],
      [pRect(0, 0, 470, 225), pRect(810, 0, 1280, 225), pRect(0, 480, 470, 720), pRect(810, 480, 1280, 720)],
      [],
      []
    ),
    data: {
      exits: [
        pExit(45, 355, 'labirinto', 640, 610, 'Labirinto delle Rose'),
        pExit(1235, 355, 'cupola_di_vetro', 640, 105, 'Cupola di Vetro'),
        pExit(640, 675, 'via_reale', 640, 610, 'Ritorno alla Via Reale')
      ]
    }
  }),
  labirinto: pZone({
    id: 'labirinto', name: 'Labirinto delle Rose', short: 'Labirinto', sub: 'Palazzo di Vetro',
    map: [370, 140], icon: '♧', spawn: [640, 610],
    desc: 'I rovi formano un dedalo. Il passaggio di ritorno si trova a Sud.',
    col: pCol(
      [[45, 570], [45, 395], [165, 395], [165, 255], [320, 255], [320, 95], [1005, 95], [1005, 255], [1165, 255], [1165, 405], [1240, 405], [1240, 560], [975, 560], [975, 690], [365, 690], [365, 570]],
      [],
      [
        pRect(0, 0, 1280, 85), pRect(0, 580, 355, 720), pRect(990, 580, 1280, 720),
        pRect(195, 195, 390, 290), pRect(510, 185, 595, 325), pRect(690, 185, 795, 325),
        pRect(845, 195, 1020, 290), pRect(340, 385, 595, 460), pRect(690, 385, 965, 460),
        pRect(205, 495, 520, 565), pRect(740, 495, 965, 565)
      ],
      [],
      []
    ),
    data: {
      exits: [pExit(640, 670, 'giardini_centro', 105, 355, 'Ritorno ai Giardini Centrali')]
    }
  }),
  cupola_di_vetro: pZone({
    id: 'cupola_di_vetro', name: 'Cupola di Vetro', short: 'Cupola', sub: 'Palazzo di Vetro',
    map: [610, 140], icon: '◇', spawn: [640, 105],
    desc: 'La cupola custodisce il passaggio verso il primo portale.',
    col: pCol(
      [[640, 45], [885, 65], [1070, 145], [1185, 255], [1215, 360], [1175, 490], [1055, 600], [875, 665], [640, 690], [405, 665], [225, 600], [105, 480], [65, 355], [105, 235], [225, 125], [410, 65]],
      [[415, 165, 88, 36], [865, 165, 88, 36], [415, 535, 88, 36], [865, 535, 88, 36]],
      [pRect(0, 0, 240, 95), pRect(1040, 0, 1280, 95)],
      [],
      []
    ),
    data: {
      exits: [
        pExit(640, 670, 'stanza_portale_uno', 640, 600, 'Stanza del Primo Portale'),
        pExit(640, 60, 'giardini_centro', 1170, 355, 'Ritorno ai Giardini Centrali')
      ]
    }
  }),
  stanza_portale_uno: pZone({
    id: 'stanza_portale_uno', name: 'Stanza del Primo Portale', short: 'Primo Portale', sub: 'Palazzo di Vetro',
    map: [610, 210], icon: '◎', spawn: [640, 600],
    desc: 'Il portale al centro della sala conduce al Reame di Cristallo. Premi E per attraversarlo.',
    col: pCol(
      [[640, 175], [910, 200], [1100, 285], [1135, 445], [1005, 575], [735, 635], [735, 695], [545, 695], [545, 635], [275, 575], [145, 445], [180, 285], [370, 200]],
      [[640, 325, 125, 65]],
      [pRect(0, 0, 1280, 145)],
      [],
      []
    ),
    data: {
      portal: { ...pExit(640, 355, 'reame_di_cristallo', 640, 105, 'Attiva il portale'), r: 155 },
      exits: [pExit(640, 675, 'cupola_di_vetro', 640, 610, 'Ritorno alla Cupola')]
    }
  }),
  reame_di_cristallo: pZone({
    id: 'reame_di_cristallo', name: 'Reame di Cristallo', short: 'Reame', sub: 'Palazzo di Vetro',
    map: [610, 280], icon: '✧', spawn: [640, 105], biome: 'invidia',
    desc: 'Ponti sospesi tra i frammenti conducono alla Via del Cristallo.',
    col: pCol(
      [[595, 20], [685, 20], [685, 185], [645, 240], [645, 315], [685, 340], [685, 385], [645, 385], [645, 365], [1070, 365], [1070, 395], [675, 395], [675, 455], [755, 520], [1140, 520], [1140, 565], [765, 565], [745, 610], [675, 610], [675, 705], [605, 705], [605, 610], [535, 610], [515, 565], [140, 565], [140, 520], [525, 520], [605, 455], [605, 385], [340, 385], [340, 340], [605, 340], [605, 200], [595, 185]],
      [],
      [],
      [],
      []
    ),
    data: {
      exits: [
        pExit(640, 675, 'via_del_cristallo', 640, 105, 'Via del Cristallo'),
        pExit(640, 45, 'stanza_portale_uno', 640, 600, 'Ritorno al Primo Portale')
      ]
    }
  }),
  via_del_cristallo: pZone({
    id: 'via_del_cristallo', name: 'Via del Cristallo', short: 'Via Cristallo', sub: 'Palazzo di Vetro',
    map: [730, 280], icon: '◇', spawn: [640, 105], biome: 'invidia',
    desc: 'Una passerella di pietra attraversa il vuoto e scende verso l’ultimo portale.',
    col: pCol(
      [[595, 20], [685, 20], [685, 255], [735, 255], [735, 315], [685, 355], [650, 395], [595, 470], [540, 560], [555, 640], [520, 700], [415, 700], [415, 580], [485, 530], [545, 430], [595, 350], [605, 255], [595, 220]],
      [[640, 145, 26, 16]],
      [],
      [],
      [
        [155, [[585, 0], [705, 0], [715, 70], [685, 130], [600, 135], [575, 75]], 0.50],
        [165, [[710, 10], [825, 10], [835, 85], [800, 145], [720, 145], [695, 85]], 0.50]
      ]
    ),
    data: {
      exits: [
        pExit(480, 675, 'ultimo_portale', 640, 600, 'Ultimo Portale'),
        pExit(640, 45, 'reame_di_cristallo', 640, 610, 'Ritorno al Reame di Cristallo')
      ]
    }
  }),
  ultimo_portale: pZone({
    id: 'ultimo_portale', name: 'Stanza dell’Ultimo Portale', short: 'Ultimo Portale', sub: 'Palazzo di Vetro',
    map: [730, 210], icon: '◎', spawn: [640, 600], biome: 'invidia',
    desc: 'Il portale finale apre la strada alla sala della Regina delle Rose. Premi E per attivarlo.',
    col: pCol(
      [[640, 245], [835, 275], [925, 385], [845, 515], [695, 555], [695, 700], [585, 700], [585, 555], [435, 515], [355, 385], [445, 275]],
      [[640, 295, 130, 55]],
      [],
      [],
      []
    ),
    data: {
      portal: { ...pExit(640, 355, 'stanza_pre_regina_rose', 640, 610, 'Attiva l’ultimo portale'), r: 145 },
      exits: [pExit(640, 675, 'via_del_cristallo', 480, 610, 'Ritorno alla Via del Cristallo')]
    }
  }),
  stanza_pre_regina_rose: pZone({
    id: 'stanza_pre_regina_rose', name: 'Sala della Regina delle Rose', short: 'Sala Regina', sub: 'Palazzo di Vetro',
    map: [730, 140], icon: '♛', spawn: [640, 610],
    desc: 'La soglia a Nord conduce all’arena. Le porte restano aperte anche per il ritorno.',
    col: pCol(
      [[640, 30], [855, 75], [1035, 165], [1155, 295], [1175, 445], [1095, 580], [925, 660], [745, 685], [745, 705], [535, 705], [535, 685], [355, 660], [185, 580], [105, 445], [125, 295], [245, 165], [425, 75]],
      [[640, 355, 68, 56], [345, 225, 34, 34]],
      [pRect(0, 0, 450, 55), pRect(830, 0, 1280, 55), pRect(480, 575, 540, 715), pRect(740, 575, 800, 715)],
      [],
      []
    ),
    data: {
      exits: [
        pExit(640, 55, 'arena_boss_regina_rose', 640, 610, 'Arena della Regina delle Rose'),
        pExit(640, 675, 'ultimo_portale', 640, 600, 'Ritorno all’Ultimo Portale')
      ]
    }
  }),
  arena_boss_regina_rose: pZone({
    id: 'arena_boss_regina_rose', name: 'Arena della Regina delle Rose', short: 'Arena Regina', sub: 'Palazzo di Vetro',
    map: [850, 140], icon: '⚔', spawn: [640, 610], biome: 'giardino',
    desc: 'La Regina delle Rose attende nell’arena. Attraversa la soglia per iniziare lo scontro.',
    col: pCol(
      [[640, 130], [855, 150], [1030, 225], [1145, 325], [1175, 455], [1095, 585], [935, 655], [640, 685], [345, 655], [185, 585], [105, 455], [135, 325], [250, 225], [425, 150]],
      [[640, 165, 78, 42]],
      [pRect(0, 0, 450, 70), pRect(830, 0, 1280, 70)],
      [],
      [],
      true
    ),
    data: {
      bossKey: 'regina_rose',
      bossSpawn: { x: pP(640, 355)[0], y: pP(640, 355)[1] },
      bossEntrance: { y: pP(640, 560)[1], x0: pP(410, 560)[0], x1: pP(870, 560)[0] },
      arenaBounds: { x0: pP(125, 105)[0], y0: pP(105, 105)[1], x1: pP(1155, 670)[0], y1: pP(1155, 670)[1] },
      exits: [pExit(640, 665, 'stanza_pre_regina_rose', 640, 115, 'Ritorno alla Sala della Regina')]
    }
  })
});

for (const id of PALAZZO_ZONE_IDS) convertCol(WORLD_ZONES[id].col, PALAZZO_K);

const santuarioWestArch = WORLD_ZONES.santuario.exits.find(e => e.x < 120 && Math.abs(e.y - 805) < 40);
if (window.DEMO_MODE && santuarioWestArch) {
  Object.assign(santuarioWestArch, {
    to: 'foresta_pt1', sx: forestaPt1Entry[0], sy: forestaPt1Entry[1],
    demoLocked: false, label: 'Giardino delle Rose', subLabel: 'Giardini di Vetro',
    theme: 'rose', fullVersionTo: 'villaggio'
  });
} else {
  WORLD_ZONES.santuario.exits.push({
    x: santuarioPalazzoGate[0], y: santuarioPalazzoGate[1], r: 55,
    to: 'foresta_pt1', sx: forestaPt1Entry[0], sy: forestaPt1Entry[1],
    label: 'Giardino delle Rose', subLabel: 'Giardini di Vetro', theme: 'rose'
  });
}

WORLD_LINKS.push(
  { a: 'santuario', b: 'foresta_pt1' },
  { a: 'foresta_pt1', b: 'foresta_pt2' },
  { a: 'foresta_pt2', b: 'ingresso_giardino' },
  { a: 'ingresso_giardino', b: 'via_reale' },
  { a: 'via_reale', b: 'giardini_centro' },
  { a: 'giardini_centro', b: 'labirinto' },
  { a: 'giardini_centro', b: 'cupola_di_vetro' },
  { a: 'cupola_di_vetro', b: 'stanza_portale_uno' },
  { a: 'stanza_portale_uno', b: 'reame_di_cristallo' },
  { a: 'reame_di_cristallo', b: 'via_del_cristallo' },
  { a: 'via_del_cristallo', b: 'ultimo_portale' },
  { a: 'ultimo_portale', b: 'stanza_pre_regina_rose' },
  { a: 'stanza_pre_regina_rose', b: 'arena_boss_regina_rose' }
);
for (const id of PALAZZO_ZONE_IDS) AREAS[id] = { id: 'palazzo_di_vetro', name: 'Palazzo di Vetro' };
