// Atlante del Regno di Terra: 12 grandi regioni interconnesse stile Dark Souls
// con strutture concrete, strade lastricate, fiumi, ponti, alberi, vegetazione fitta, falò e scorciatoie.
// --- Hub (Santuario): le coordinate sono in pixel dell'immagine hub_iniziale.jpg (1024x1024)
// e vengono convertite nel mondo di gioco (1600x1600, scala 1.5625). Per ritoccare la mappa basta
// guardare l'immagine: premi F2 in gioco per vedere muri, ostacoli e uscite.
const HUB_K = 1600 / 1024;
const hW = (x, y, w, h) => ({ x: Math.round(x * HUB_K), y: Math.round(y * HUB_K), w: Math.round(w * HUB_K), h: Math.round(h * HUB_K), hidden: true });
const hB = (x, y, r) => ({ x: Math.round(x * HUB_K), y: Math.round(y * HUB_K), r: Math.round(r * HUB_K) });
const hP = (x, y) => [Math.round(x * HUB_K), Math.round(y * HUB_K)];

// Zone del tutorial illustrate (cappella, cortile, arena): le coordinate di collisione sono in pixel
// dell'anteprima 1280x720 delle immagini 2560x1440; il mondo è 1920x1080 (scala 1.5). F2 mostra le collisioni.
const TUT_K = 1.5;
const tP = (x, y) => [Math.round(x * TUT_K), Math.round(y * TUT_K)];
const TUT_START = { x: tP(640, 260)[0], y: tP(640, 260)[1] };

// --- Bosco Spoglio: chiome che sbocciano col Cristallo, acqua che ondeggia, nebbia. Coordinate dell'anteprima 1280x720 -> mondo (x TUT_K).
// fCan(tx, ty, lobi): albero con base del tronco in (tx, ty) e lobi di foglie [x, y, raggio] sui suoi rami (vedi Canopy.js; cfg.density = foglie per lobo).
const fCan = (tx, ty, lobes, o = {}) => {
  const L = lobes.map(([x, y, r]) => [Math.round(x * TUT_K), Math.round(y * TUT_K), Math.round(r * TUT_K)]);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, sx = 0, sy = 0;
  for (const [x, y, r] of L) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r * 0.82); sx += x; sy += y; }
  const base = Math.round(ty * TUT_K), tr = tP(tx, ty);
  return { trunk: tr, base, bounds: [x0, y0, x1, Math.max(y1, base)], lobes: L, density: o.density || 0.7,
    shadow: [tr[0], base, Math.round((o.sh || 60) * TUT_K)], light: [Math.round(sx / L.length), Math.round(sy / L.length), Math.round(Math.max(x1 - x0, y1 - y0) * 0.7)] };
};
// fWater(poligono, opzioni): zona d'acqua che ondeggia (EnvFX.js). speed = velocità dell'onda, amp = ampiezza in px, flow = velocità degli anelli di luce.
const fWater = (poly, o = {}) => {
  const P = poly.map(q => tP(q[0], q[1])), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  return Object.assign({ poly: P, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), speed: 1.4, amp: 1.5, flow: 14 }, o);
};
// hGrass / fGrass(poligono, opzioni): zone erbose dove spuntano filetti d'erba che ondeggiano e fiorellini a Cristallo acceso (EnvFX.js).
const hGrass = (poly, o = {}) => {
  const P = poly.map(q => hP(q[0], q[1])), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  return Object.assign({ poly: P, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }, o);
};
const fGrass = (poly, o = {}) => {
  const P = poly.map(q => tP(q[0], q[1])), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  return Object.assign({ poly: P, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }, o);
};

const WORLD_ZONES = {
  tut_1: {
    id: 'tut_1', name: 'Atrio del Risveglio', sub: 'Sentiero Iniziale (1/3)',
    biome: 'hub', w: 1920, h: 1080, mapX: 96, mapY: 495, mapIcon: '[1]',
    art: true, // sfondo illustrato: assets/backgrounds/tut_1.jpg (cappella_iniziale)
    mapDesc: 'La cappella in rovina dove ti risvegli. Impara a muoverti con WASD, scattare con Shift e interagire con E.',
    // Punto di ripartenza sotto il portone settentrionale, che resta sigillato.
    bonfire: { x: TUT_START.x, y: TUT_START.y - 65, name: 'Cappella', hidden: true },
    checkpoint: true,
    tutorialHint: 'PROVA 1/3: Muoviti con [WASD], scatta con [Shift] · Raggiungi l\'arco a Sud e premi [E] ↓',
    roads: [], walls: [], blocks: [],
    col: {
      outer: [[284,222],[553,222],[553,228],[600,228],[603,208],[688,208],[692,228],[738,228],[738,222],[1000,222],[1000,522],[694,522],[694,596],[598,596],[598,522],[284,522]],
      ell: [[533,262,6,4],[570,244,6,4],[717,244,6,4],[300,497,6,4],[987,490,6,4]],
      polys: [[[597,352],[692,352],[694,412],[596,412]],[[553,470],[598,470],[598,528],[553,528]],[[693,470],[738,470],[738,528],[693,528]]],
      caps: [[10,[[322,238],[480,238]]],[10,[[300,305],[450,305]]],[10,[[300,362],[450,362]]],[10,[[300,438],[450,438]]],[10,[[320,510],[465,510]]],[10,[[808,238],[965,238]]],[10,[[845,305],[990,305]]],[10,[[845,362],[990,362]]],[10,[[850,440],[990,440]]],[10,[[830,510],[972,510]]]],
      occ: [[412,[[595,338],[694,338],[694,412],[595,412]],0.45],[268,[[528,200],[538,200],[538,268],[528,268]],0.45],[246,[[565,178],[575,178],[575,246],[565,246]],0.45],[246,[[712,178],[722,178],[722,246],[712,246]],0.45],[500,[[295,458],[305,458],[305,500],[295,500]],0.45],[497,[[982,458],[992,458],[992,497],[982,497]],0.45]]
    },
    lights: [[570,185,150,'#ff8a3d'],[716,185,150,'#ff8a3d'],[533,210,130,'#ff8a3d'],[300,468,130,'#ff8a3d'],[987,468,130,'#ff8a3d'],[345,150,120,'#9c6bff'],[480,145,120,'#9c6bff'],[805,145,120,'#9c6bff'],[940,148,120,'#9c6bff'],[645,360,140,'#a040ff']].map(([x, y, r, c]) => ({ x: tP(x, y)[0], y: tP(x, y)[1], r, c })),
    props: [{ id: 'corpse_estus_tut_1', t: 'corpse', x: tP(742, 390)[0], y: tP(742, 390)[1], lootKey: 'estus_flask', asciiHidden: true }],
    chests: [{ id: 'chest_tut_1', x: tP(500, 478)[0], y: tP(500, 478)[1], essence: 30, label: 'Dono del Risveglio' }],
    exits: [{ x: tP(645, 588)[0], y: tP(645, 588)[1], r: 40, to: 'foresta_1', sx: tP(130, 365)[0], sy: tP(130, 365)[1], label: 'Ponte del Fiume Nero (Bosco Spoglio)' }], // si esce dall'arco a Sud verso il bosco; il portone a Nord resta chiuso
    enemies: []
  },

  foresta_1: {
    id: 'foresta_1', name: 'Ponte del Fiume Nero', sub: 'Bosco Spoglio (1/3)',
    biome: 'hub', w: 1920, h: 1080, mapX: 172, mapY: 495, mapIcon: '[=]',
    art: true, // sfondo illustrato: assets/backgrounds/foresta_1.jpg (2560x1440, coordinate in pixel anteprima 1280x720)
    mapDesc: 'Un vecchio ponte di pietra scavalca il fiume nero. Due torce ardono ancora ai suoi capi: il bosco si apre al di là delle acque.',
    // punto di ripartenza (nascosto): la ripartenza è bonfire.y + 65 → (130, 365) nell'anteprima
    bonfire: { x: tP(130, 365)[0], y: tP(130, 365)[1] - 65, name: 'Ponte del Fiume Nero', hidden: true },
    checkpoint: true,
    tutorialHint: 'Il ponte regge ancora: attraversalo verso Est → · Spada [Spazio/Click], scatto [Shift]',
    roads: [], walls: [], blocks: [],
    col: {
      outer: [[24,232],[200,230],[245,246],[350,252],[395,258],[405,322],[820,322],[846,300],[882,262],[940,252],[1000,236],[1120,218],[1258,216],[1258,505],[1100,512],[920,508],[868,488],[852,402],[415,402],[418,470],[330,490],[300,525],[120,525],[110,545],[24,545]],
      ell: [[265,284,6,4],[320,277,20,8],[388,314,16,8],[362,456,15,7],[974,318,16,8],[893,455,14,7],[930,462,6,4],[62,515,40,22],[75,244,28,9],[947,238,24,9]],
      polys: [],
      caps: [],
      occ: [[312,[[372,222],[404,222],[404,312],[372,312]],0.45],[318,[[959,226],[991,226],[991,318],[959,318]],0.45],[456,[[348,400],[378,400],[378,456],[348,456]],0.45],[455,[[879,398],[907,398],[907,455],[879,455]],0.45],[285,[[256,240],[274,240],[274,285],[256,285]],0.45],[462,[[921,416],[939,416],[939,462],[921,462]],0.45],[279,[[296,150],[346,150],[346,279],[296,279]],0.45],[246,[[40,100],[112,100],[112,246],[40,246]],0.45],[240,[[900,100],[1000,100],[1000,240],[900,240]],0.45],[600,[[0,420],[170,420],[170,540],[0,540]],0.4],[560,[[1130,380],[1280,380],[1280,520],[1130,520]],0.4]]
    },
    lights: [[265,255,130,"#ff8a3d"],[930,432,130,"#ff8a3d"]].map(([x, y, r, c]) => ({ x: tP(x, y)[0], y: tP(x, y)[1], r, c })),
    // Alberi che sbocciano dopo il risveglio del Cristallo (lobi di foglie sui rami spogli) + acqua che ondeggia sotto e sopra il ponte + erba e fiori sulle rive.
    canopies: [
      fCan(75, 244, [[55,70,48],[125,60,44],[90,140,50],[40,185,34],[150,160,36],[20,125,38],[152,112,34]]),
      fCan(202, 152, [[175,45,42],[232,38,40],[200,98,44],[158,95,30],[250,92,32]]),
      fCan(320, 278, [[285,115,44],[345,95,42],[320,170,50],[385,155,34],[268,175,32],[330,228,28],[240,122,34],[408,195,32]]),
      fCan(470, 135, [[455,50,42],[505,75,34],[430,100,32],[405,58,34],[525,96,32]]),
      fCan(572, 115, [[552,42,38],[598,48,34],[572,82,32]]),
      fCan(765, 130, [[745,42,40],[795,38,40],[770,88,42],[725,85,30],[822,82,32]]),
      fCan(947, 238, [[905,95,44],[965,75,44],[930,150,48],[880,170,32],[990,150,36],[940,212,26],[1032,148,38],[1072,182,32],[855,132,32]]),
      fCan(1095, 145, [[1070,48,42],[1125,45,40],[1095,105,44],[1045,98,32],[1145,98,32]]),
      fCan(1230, 196, [[1205,60,48],[1255,45,38],[1230,130,46],[1170,150,32],[1152,88,34],[1262,145,34]]),
      fCan(65, 560, [[40,450,42],[105,432,38],[60,505,40],[155,458,40],[185,502,34],[115,535,38],[25,545,34]]),
      fCan(1000, 600, [[960,495,42],[1030,470,42],[1000,545,44],[1065,520,32],[928,552,36],[1072,478,36],[1080,560,34]]),
      fCan(1215, 560, [[1180,445,40],[1245,438,38],[1215,505,42],[1168,382,42],[1238,378,40],[1122,418,38],[1118,482,40],[1148,538,38],[1262,545,36]])
    ],
    grass: [
      fGrass([[15,205],[240,205],[295,245],[375,250],[375,292],[250,292],[175,270],[15,275]], { density: 0.9, flowers: 0.9 }),
      fGrass([[15,425],[235,415],[345,405],[405,425],[405,475],[325,495],[270,545],[120,555],[15,525]], { density: 1.0, flowers: 1.0 }),
      fGrass([[870,210],[1120,205],[1265,205],[1265,275],[1045,280],[960,305],[860,300]], { density: 0.9, flowers: 0.9 }),
      fGrass([[875,405],[1080,405],[1265,410],[1265,505],[1100,520],[920,515],[875,485]], { density: 1.0, flowers: 1.0 })
    ],
    water: [
      fWater([[620,108],[696,108],[704,140],[720,192],[732,248],[722,286],[560,288],[540,280],[548,248],[576,192],[600,144]]),
      fWater([[592,480],[628,462],[680,466],[716,488],[724,540],[700,592],[600,596],[588,540]], { amp: 1.1 }),
      fWater([[568,602],[676,599],[696,620],[704,656],[724,672],[796,684],[808,720],[464,720],[472,700],[520,684],[552,668],[560,644],[564,620]])
    ],
    props: [],
    chests: [{ id: 'chest_f1', x: tP(190, 500)[0], y: tP(190, 500)[1], essence: 28, item: 'armatura_murata', label: 'Offerta del Viandante' }],
    exits: [
      { x: tP(46, 365)[0], y: tP(46, 365)[1], r: 42, to: 'tut_1', sx: tP(645, 490)[0], sy: tP(645, 490)[1], label: 'Indietro: Atrio del Risveglio' },
      { x: tP(1236, 372)[0], y: tP(1236, 372)[1], r: 42, to: 'foresta_2', sx: tP(240, 398)[0], sy: tP(240, 398)[1], label: 'Crocevia delle Lanterne (2/3)' }
    ],
    enemies: [
      { x: tP(230, 420)[0], y: tP(230, 420)[1], name: 'Ombra Errante', color: '#80d8ff', style: 'dash', glyph: '*', hp: 36, souls: 22, speed: 84 },
      { x: tP(580, 362)[0], y: tP(580, 362)[1], name: 'Druida Corazzata', sprite: 'druida_corazzato', color: '#82964c', style: 'druid', hp: 64, souls: 42, r: 20, speed: 64, armor: 0.22 },
      { x: tP(920, 315)[0], y: tP(920, 315)[1], name: 'Lupo Spoglio', hp: 34, souls: 20, style: 'wolf', sprite: 'lupo', color: '#b0bec5', r: 16, speed: 132 },
      { x: tP(1000, 370)[0], y: tP(1000, 370)[1], name: 'Lupo Spoglio', hp: 34, souls: 20, style: 'wolf', sprite: 'lupo', color: '#b0bec5', r: 16, speed: 132 },
      { x: tP(1090, 445)[0], y: tP(1090, 445)[1], name: 'Folletto Arciere Corazzato', hp: 40, souls: 28, style: 'archer', sprite: 'folletto_arciere', color: '#78915c', r: 16, speed: 86, armor: 0.08 }
    ]
  },

  foresta_2: {
    id: 'foresta_2', name: 'Crocevia delle Lanterne', sub: 'Bosco Spoglio (2/3)',
    biome: 'hub', w: 1920, h: 1080, mapX: 248, mapY: 495, mapIcon: '[+]',
    art: true, // sfondo illustrato: assets/backgrounds/foresta_2.jpg (2560x1440, coordinate in pixel anteprima 1280x720)
    mapDesc: 'Un crocevia nel bosco: due lanterne accese segnano il sentiero che prosegue a Est, tra colonne spezzate e un ruscello.',
    // punto di ripartenza (nascosto): la ripartenza è bonfire.y + 65 → (240, 398) nell'anteprima
    bonfire: { x: tP(240, 398)[0], y: tP(240, 398)[1] - 65, name: 'Crocevia delle Lanterne', hidden: true },
    checkpoint: true,
    tutorialHint: 'Segui le lanterne: il sentiero a Est conduce all\'edicola →',
    roads: [], walls: [], blocks: [],
    col: {
      outer: [[140,352],[215,350],[255,335],[300,330],[400,320],[424,268],[446,234],[470,206],[522,180],[600,172],[650,198],[700,206],[760,212],[806,226],[850,218],[900,222],[950,262],[972,298],[1030,312],[1085,326],[1112,350],[1160,372],[1165,432],[1132,470],[1086,496],[1044,520],[960,530],[900,544],[852,548],[832,572],[702,566],[700,690],[595,690],[590,586],[500,580],[470,572],[400,562],[340,528],[292,492],[240,448],[140,440]],
      ell: [[92,430,38,70],[365,462,26,13],[905,472,30,14],[548,536,22,10],[875,324,16,8],[567,396,5,4],[565,424,5,4],[297,516,34,22],[215,466,34,18],[320,336,26,10],[385,330,22,9],[508,222,34,16],[772,230,34,17],[812,292,14,7]],
      polys: [],
      caps: [],
      occ: [[324,[[859,246],[891,246],[891,324],[859,324]],0.45],[396,[[560,372],[574,372],[574,396],[560,396]],0.45],[424,[[558,402],[572,402],[572,424],[558,424]],0.45],[222,[[470,184],[546,184],[546,226],[470,226]],0.45],[232,[[738,194],[808,194],[808,244],[738,244]],0.45],[500,[[0,300],[250,300],[250,440],[0,440]],0.4],[560,[[1100,330],[1280,330],[1280,480],[1100,480]],0.4],[625,[[350,500],[560,500],[560,600],[350,600]],0.4]]
    },
    lights: [[568,385,110,"#ffb060"],[565,415,110,"#ffb060"],[795,585,100,"#ffb060"]].map(([x, y, r, c]) => ({ x: tP(x, y)[0], y: tP(x, y)[1], r, c })),
    // Alberi che sbocciano dopo il risveglio del Cristallo + erba e fiori nelle radure + nebbia bassa.
    canopies: [
      fCan(155, 170, [[115,60,44],[175,45,44],[218,88,36],[145,115,42],[92,110,36],[65,40,38]]),
      fCan(92, 490, [[40,300,50],[120,262,52],[60,380,48],[165,325,36],[30,200,40],[110,160,40],[150,392,36],[102,442,34]], { sh: 70 }),
      fCan(330, 268, [[290,90,48],[350,70,46],[320,160,52],[380,150,36],[260,170,36],[330,225,30],[242,122,36],[265,55,36]]),
      fCan(445, 140, [[440,50,44],[490,75,36],[420,100,32],[522,52,36],[540,92,32]]),
      fCan(610, 105, [[585,38,38],[638,42,36],[608,78,32]]),
      fCan(745, 115, [[715,40,38],[772,44,38],[748,82,34]]),
      fCan(880, 130, [[880,50,40],[915,85,32],[822,95,38],[948,70,38],[855,122,30]]),
      fCan(1012, 286, [[950,150,44],[1030,125,44],[995,215,50],[920,215,34],[1070,200,34],[942,88,36],[1085,125,34],[1095,250,32]]),
      fCan(1195, 175, [[1145,55,44],[1215,48,46],[1260,92,40],[1175,115,44],[1120,108,34]]),
      fCan(1195, 340, [[1160,190,46],[1235,170,44],[1200,265,48],[1130,260,32],[1245,340,34]]),
      fCan(1195, 560, [[1235,405,38],[1245,485,40],[1195,525,36],[1135,388,42],[1100,442,40],[1152,462,42],[1118,512,38]]),
      fCan(285, 675, [[248,575,40],[305,565,42],[348,605,36],[285,625,40],[232,620,34],[225,650,34]]),
      fCan(440, 632, [[400,530,40],[470,520,38],[440,585,42],[368,565,34],[512,558,34]]),
      fCan(110, 640, [[40,520,42],[110,500,40],[60,580,44],[160,560,32],[200,605,36],[195,545,32]]),
      fCan(990, 620, [[930,545,40],[1000,525,44],[970,590,40],[1050,570,34],[888,568,36],[912,620,32],[1058,518,36],[1082,568,34]])
    ],
    grass: [
      fGrass([[155,310],[250,285],[355,250],[410,275],[480,350],[510,390],[360,390],[210,365]], { density: 0.95, flowers: 1.0 }),
      fGrass([[425,195],[570,158],[740,175],[880,218],[955,275],[995,335],[900,365],[740,365],[605,380],[515,340],[455,265]], { density: 1.0, flowers: 1.1 }),
      fGrass([[975,335],[1110,355],[1155,395],[1045,405],[970,375]], { density: 0.85, flowers: 0.9 }),
      fGrass([[175,415],[390,425],[535,440],[585,495],[605,575],[455,570],[330,515],[220,455]], { density: 1.0, flowers: 1.0 }),
      fGrass([[645,445],[770,418],[915,425],[975,455],[900,520],[785,575],[705,575],[680,505]], { density: 1.0, flowers: 1.1 }),
      fGrass([[985,470],[1120,455],[1145,505],[1050,545],[955,540]], { density: 0.9, flowers: 0.9 }),
      fGrass([[685,605],[740,590],[745,665],[685,675]], { density: 0.85, flowers: 0.8 }),
      fGrass([[875,585],[955,565],[960,630],[885,645]], { density: 0.85, flowers: 0.8 })
    ],
    fog: { rgb: [170, 188, 218], alpha: 0.5, speed: 7, count: 22, box: [0, 0.22, 1, 1], size: [420, 760] },
    props: [],
    chests: [{ id: 'chest_f2', x: tP(700, 300)[0], y: tP(700, 300)[1], essence: 32, label: 'Borsa Dimenticata' }],
    exits: [
      { x: tP(152, 398)[0], y: tP(152, 398)[1], r: 42, to: 'foresta_1', sx: tP(1150, 372)[0], sy: tP(1150, 372)[1], label: 'Indietro: Ponte del Fiume Nero' },
      { x: tP(1140, 402)[0], y: tP(1140, 402)[1], r: 42, to: 'foresta_3', sx: tP(130, 400)[0], sy: tP(130, 400)[1], label: 'Edicola del Sentiero (3/3)' }
    ],
    enemies: [
      { x: tP(520, 330)[0], y: tP(520, 330)[1], name: 'Lupo Grigio', hp: 38, souls: 24, style: 'wolf', sprite: 'lupo', color: '#b0bec5', r: 16, speed: 132 },
      { x: tP(760, 485)[0], y: tP(760, 485)[1], name: 'Lupo Grigio', hp: 38, souls: 24, style: 'wolf', sprite: 'lupo', color: '#b0bec5', r: 16, speed: 132 },
      { x: tP(900, 420)[0], y: tP(900, 420)[1], name: 'Folletto Guerriero Corazzato', hp: 86, souls: 56, style: 'warrior', sprite: 'folletto_guerriero', color: '#9a8f78', r: 20, speed: 66, armor: 0.3 },
      { x: tP(940, 345)[0], y: tP(940, 345)[1], name: 'Folletto Arciere Corazzato', hp: 44, souls: 32, style: 'archer', sprite: 'folletto_arciere', color: '#78915c', r: 16, speed: 86, armor: 0.08 },
      { x: tP(640, 260)[0], y: tP(640, 260)[1], name: 'Druida Corazzata', sprite: 'druida_corazzato', color: '#82964c', style: 'druid', hp: 70, souls: 48, r: 20, speed: 64, armor: 0.22 },
      { x: tP(450, 500)[0], y: tP(450, 500)[1], name: 'Fuoco Fatuo', color: '#a5ffd6', style: 'blink', glyph: '~', hp: 34, souls: 24, speed: 90 }
    ]
  },

  foresta_3: {
    id: 'foresta_3', name: 'Edicola del Sentiero', sub: 'Bosco Spoglio (3/3)',
    biome: 'hub', w: 1920, h: 1080, mapX: 324, mapY: 495, mapIcon: '[n]',
    art: true, // sfondo illustrato: assets/backgrounds/foresta_3.jpg (2560x1440, coordinate in pixel anteprima 1280x720)
    mapDesc: 'Una piccola edicola coperta d\'edera, con una candela che non si spegne. Da qui il sentiero riporta al cortile dell\'albero.',
    // punto di ripartenza (nascosto): la ripartenza è bonfire.y + 65 → (130, 400) nell'anteprima
    bonfire: { x: tP(130, 400)[0], y: tP(130, 400)[1] - 65, name: 'Edicola del Sentiero', hidden: true },
    checkpoint: true,
    tutorialHint: 'L\'edicola è sigillata. Il sentiero a Est riconduce al cortile dell\'albero →',
    roads: [], walls: [], blocks: [],
    col: {
      outer: [[24,310],[350,310],[350,388],[500,388],[500,300],[530,288],[580,278],[700,274],[790,278],[822,270],[864,266],[955,262],[1000,268],[1258,266],[1258,515],[24,515]],
      ell: [[428,376,70,14],[528,358,5,4],[845,272,22,9],[625,262,28,10],[1022,262,26,10],[1213,255,28,10],[910,296,48,16]],
      polys: [],
      caps: [],
      occ: [[272,[[832,182],[864,182],[864,272],[832,272]],0.45],[386,[[352,186],[500,186],[500,386],[352,386]],0.45],[320,[[865,272],[975,272],[975,318],[865,318]],0.45]]
    },
    lights: [[528,352,110,"#ffb060"],[440,300,120,"#ffb060"]].map(([x, y, r, c]) => ({ x: tP(x, y)[0], y: tP(x, y)[1], r, c })),
    // Alberi che sbocciano dopo il risveglio del Cristallo (la selva attorno all'edicola) + prati erbosi fioriti.
    canopies: [
      fCan(95, 260, [[50,60,48],[130,50,44],[100,140,52],[40,190,38],[160,180,36]]),
      fCan(245, 305, [[215,150,46],[285,130,40],[240,220,50],[180,235,32],[295,88,38],[325,152,34]]),
      fCan(430, 180, [[400,60,44],[460,80,38],[380,130,36],[440,140,36],[348,72,36],[345,138,32],[498,58,36],[502,122,34]]),
      fCan(625, 258, [[580,80,48],[660,60,48],[620,150,54],[550,170,36],[690,170,38],[522,72,36],[725,110,36]]),
      fCan(825, 130, [[800,40,44],[860,60,34],[755,88,42],[820,95,44],[885,108,40],[778,145,36],[868,152,34]]),
      fCan(1022, 262, [[975,110,44],[1050,95,46],[1010,185,50],[945,185,32],[1090,170,34],[1072,48,36],[1118,108,34]]),
      fCan(1213, 255, [[1185,80,46],[1250,60,36],[1215,160,50],[1150,175,32],[1128,112,34],[1262,122,36]]),
      fCan(110, 600, [[50,470,44],[130,450,38],[90,540,46],[170,520,32],[168,448,34],[175,540,32],[38,580,34],[35,625,34],[75,445,38]]),
      fCan(300, 640, [[270,525,40],[340,505,36],[300,590,42],[225,518,34],[232,578,34]]),
      fCan(470, 640, [[440,525,38],[510,515,34],[470,575,40],[402,552,34],[550,548,34]]),
      fCan(620, 680, [[575,565,42],[640,555,44],[688,595,38],[615,625,44],[545,610,36]]),
      fCan(795, 690, [[748,575,42],[815,568,44],[858,610,38],[792,635,42],[725,625,34]]),
      fCan(940, 620, [[890,505,40],[960,485,40],[930,550,44],[1000,540,30],[1012,492,36],[1045,548,36],[1018,610,32],[875,575,34]]),
      fCan(1190, 630, [[1130,472,40],[1210,455,40],[1180,530,44],[1250,525,30],[1102,518,36],[1108,582,34],[1255,575,34]])
    ],
    grass: [
      fGrass([[25,285],[340,285],[340,362],[25,362]], { density: 0.95, flowers: 0.9 }),
      fGrass([[505,280],[790,275],[905,265],[1260,265],[1260,365],[505,365]], { density: 1.05, flowers: 1.15 }),
      fGrass([[25,358],[1260,358],[1260,376],[25,376]], { density: 0.45, flowers: 0.12, h: 0.72 }),
      fGrass([[25,404],[1260,404],[1260,420],[25,420]], { density: 0.45, flowers: 0.12, h: 0.72 }),
      fGrass([[25,416],[1260,416],[1260,515],[25,515]], { density: 1.05, flowers: 1.1 })
    ],
    props: [],
    chests: [{ id: 'chest_f3', x: tP(640, 448)[0], y: tP(640, 448)[1], essence: 34, label: 'Ex Voto Muschioso' }],
    exits: [
      { x: tP(46, 400)[0], y: tP(46, 400)[1], r: 42, to: 'foresta_2', sx: tP(1050, 440)[0], sy: tP(1050, 440)[1], label: 'Indietro: Crocevia delle Lanterne' },
      { x: tP(1236, 380)[0], y: tP(1236, 380)[1], r: 42, to: 'tut_2', sx: tP(645, 165)[0], sy: tP(645, 165)[1], label: 'Corridoio delle Prove' }
    ],
    enemies: [
      { x: tP(285, 445)[0], y: tP(285, 445)[1], name: 'Lupo Nero', hp: 38, souls: 24, style: 'wolf', sprite: 'lupo', color: '#90a4ae', r: 16, speed: 132 },
      { x: tP(600, 335)[0], y: tP(600, 335)[1], name: 'Druida Corazzata', hp: 70, souls: 48, style: 'druid', sprite: 'druida_corazzato', color: '#82964c', r: 21, speed: 64, armor: 0.24 },
      { x: tP(780, 430)[0], y: tP(780, 430)[1], name: 'Folletto Guerriero Corazzato', hp: 94, souls: 64, style: 'warrior', sprite: 'folletto_guerriero', color: '#9a8f78', r: 20, speed: 66, armor: 0.3 },
      { x: tP(890, 320)[0], y: tP(890, 320)[1], name: 'Folletto Arciere Corazzato', hp: 44, souls: 32, style: 'archer', sprite: 'folletto_arciere', color: '#78915c', r: 16, speed: 86, armor: 0.08 },
      { x: tP(1000, 470)[0], y: tP(1000, 470)[1], name: 'Folletto Arciere Corazzato', hp: 44, souls: 32, style: 'archer', sprite: 'folletto_arciere', color: '#78915c', r: 16, speed: 86, armor: 0.08 }
    ]
  },

  tut_2: {
    id: 'tut_2', name: 'Corridoio delle Prove', sub: 'Addestramento (2/3)',
    biome: 'hub', w: 1920, h: 1080, mapX: 400, mapY: 495, mapIcon: '[2]',
    art: true, // sfondo illustrato: assets/backgrounds/tut_2.jpg (zona_transitiva_tutorial)
    mapDesc: 'Il cortile dell\'albero morto. Affronta le prime ombre con Spazio/Click, lancia sfere con K/Click dx e curati con F.',
    bonfire: { x: tP(650, 590)[0], y: tP(650, 590)[1] - 65, name: 'Cortile delle Prove', hidden: true },
    checkpoint: true,
    tutorialHint: 'PROVA 2/3: Attacca con [Spazio/Click], Sfere con [K/Click dx], Onda [Q], cura [F] · Arco a Sud ↓',
    roads: [], walls: [], blocks: [],
    col: {
      outer: [[80,165],[318,165],[330,140],[570,140],[590,124],[597,92],[693,92],[700,124],[722,140],[915,140],[950,164],[1210,164],[1212,598],[1170,600],[1138,598],[1135,545],[1090,538],[1042,545],[1040,556],[835,556],[832,648],[772,648],[768,578],[710,578],[708,650],[592,650],[592,578],[535,578],[532,648],[470,648],[468,556],[222,556],[225,545],[180,538],[135,545],[132,600],[100,612],[82,598],[78,412],[157,412],[158,492],[300,492],[306,468],[298,446],[190,404],[85,345]],
      ell: [[323,216,12,6],[931,214,13,6],[133,260,5,4],[1130,267,5,4],[102,627,5,4],[1149,627,5,4],[806,645,5,4]],
      polys: [[[618,370],[642,366],[666,370],[678,388],[672,404],[650,414],[634,414],[612,404],[606,388]],[[283,520],[310,515],[315,540],[300,556],[285,550]],[[955,462],[998,454],[998,498],[958,490]],[[1034,449],[1060,447],[1082,452],[1082,500],[1034,501]],[[850,520],[900,498],[962,505],[988,520],[978,556],[855,556]],[[1078,455],[1100,395],[1130,372],[1212,368],[1212,418],[1112,418],[1108,502],[1080,502]]],
      caps: [],
      occ: [[410,[[612,300],[676,300],[684,360],[690,410],[605,410],[608,350]],0.45],[410,[[525,240],[575,195],[660,180],[745,205],[770,255],[740,290],[700,320],[640,300],[560,305],[525,280]],0.45],[218,[[310,90],[336,90],[336,218],[310,218]],0.45],[216,[[915,90],[947,90],[947,216],[915,216]],0.45],[262,[[127,222],[140,222],[140,262],[127,262]],0.45],[268,[[1124,230],[1137,230],[1137,268],[1124,268]],0.45],[628,[[96,590],[108,590],[108,628],[96,628]],0.45],[628,[[1143,590],[1155,590],[1155,628],[1143,628]],0.45],[646,[[800,608],[812,608],[812,646],[800,646]],0.45]]
    },
    lights: [[133,242,140,'#ff8a3d'],[1130,246,140,'#ff8a3d'],[103,616,130,'#ff8a3d'],[805,600,130,'#ff8a3d'],[1150,610,130,'#ff8a3d'],[190,175,120,'#ffb060'],[1060,170,120,'#ffb060'],[645,640,150,'#ffb060']].map(([x, y, r, c]) => ({ x: tP(x, y)[0], y: tP(x, y)[1], r, c })),
    // Dopo il risveglio del Cristallo l'albero morto rifiorisce come un SALICE PIANGENTE (Canopy.js, style 'willow').
    // crown = cupola di rami [cx, cy, rx, ry]; ground = y a cui arrivano le tende di rami; strands/dome = quantità di tende e di foglie della cupola.
    // Coordinate immagine 1280x720 -> mondo.
    canopy: {
      style: 'willow', strands: 135, dome: 330,
      trunk: tP(645, 300), crown: [tP(645, 232)[0], tP(645, 232)[1], 164 * TUT_K, 92 * TUT_K], ground: tP(645, 404)[1], lobes: [],
      base: tP(645, 402)[1], bounds: [tP(475, 138)[0], tP(475, 138)[1], tP(815, 425)[0], tP(815, 425)[1]],
      shadow: [tP(645, 402)[0], tP(645, 400)[1], 260], light: [tP(645, 236)[0], tP(645, 236)[1], 280]
    },
    grass: [
      fGrass([[465,360],[605,360],[605,455],[475,455]], { density: 1.0, flowers: 1.0 }),
      fGrass([[678,355],[815,355],[815,455],[678,455]], { density: 1.0, flowers: 1.0 }),
      fGrass([[520,414],[760,414],[760,472],[520,472]], { density: 1.0, flowers: 1.0 }),
      fGrass([[245,195],[340,195],[375,245],[365,285],[245,275]], { density: 0.55, flowers: 0.55, h: 0.8 }),
      fGrass([[845,195],[985,195],[1055,275],[960,315],[835,265]], { density: 0.55, flowers: 0.55, h: 0.8 }),
      fGrass([[245,305],[435,305],[435,435],[245,435]], { density: 0.45, flowers: 0.45, h: 0.78 }),
      fGrass([[845,305],[1015,305],[1015,420],[845,420]], { density: 0.45, flowers: 0.45, h: 0.78 }),
      fGrass([[255,485],[435,485],[435,545],[255,545]], { density: 0.65, flowers: 0.65, h: 0.85 }),
      fGrass([[810,475],[995,475],[995,545],[810,545]], { density: 0.65, flowers: 0.65, h: 0.85 })
    ],
    props: [],
    chests: [{ id: 'chest_tut_2', x: tP(440, 215)[0], y: tP(440, 215)[1], essence: 35, label: 'Fiasca di Anime' }],
    exits: [
      { x: tP(645, 112)[0], y: tP(645, 112)[1], r: 40, to: 'foresta_3', sx: tP(1150, 385)[0], sy: tP(1150, 385)[1], label: 'Indietro: Edicola del Sentiero (Bosco Spoglio)' },
      { x: tP(650, 640)[0], y: tP(650, 640)[1], r: 40, to: 'tut_3', sx: tP(645, 585)[0], sy: tP(645, 585)[1], label: 'Soglia del Guardiano (3/3)' }
    ],
    enemies: [
      { x: tP(280, 250)[0], y: tP(280, 250)[1], name: 'Druida Corazzata', sprite: 'druida_corazzato', color: '#82964c', style: 'druid', hp: 68, souls: 46, r: 20, speed: 64, armor: 0.22 },
      { x: tP(400, 340)[0], y: tP(400, 340)[1], name: 'Lupo del Cortile', hp: 38, souls: 24, style: 'wolf', sprite: 'lupo', color: '#b0bec5', r: 16, speed: 132 },
      { x: tP(420, 475)[0], y: tP(420, 475)[1], name: 'Folletto Guerriero Corazzato', sprite: 'folletto_guerriero', color: '#9a8f78', style: 'warrior', hp: 88, souls: 58, r: 20, speed: 66, armor: 0.3 },
      { x: tP(840, 240)[0], y: tP(840, 240)[1], name: 'Ombra del Cortile', color: '#80d8ff', style: 'leap', glyph: '>', hp: 38, souls: 26, speed: 90 },
      { x: tP(900, 340)[0], y: tP(900, 340)[1], name: 'Folletto Arciere Corazzato', hp: 44, souls: 32, style: 'archer', sprite: 'folletto_arciere', color: '#78915c', r: 16, speed: 86, armor: 0.08 }
    ]
  },

  tut_3: {
    id: 'tut_3', name: 'Soglia del Guardiano', sub: 'Prova Finale (3/3)',
    biome: 'hub', w: 1920, h: 1080, mapX: 476, mapY: 495, mapIcon: '[3]',
    art: true, // sfondo illustrato: assets/backgrounds/tut_3.jpg (arena_boss_tutorial)
    mapDesc: 'L\'arena del Custode della Soglia. Sconfiggilo per aprire il portone viola e accedere al Santuario del Legame.',
    bonfire: { x: tP(645, 585)[0], y: tP(645, 585)[1] - 65, name: 'Soglia del Guardiano', hidden: true },
    checkpoint: true,
    bossKey: 'tut_boss', bossEntrance: { x0: tP(575, 550)[0], x1: tP(715, 550)[0], y: tP(645, 550)[1] }, bossSpawn: { x: tP(640, 405)[0], y: tP(640, 405)[1] },
    trialSoul: { x: tP(640, 405)[0], y: tP(640, 405)[1] }, trialStart: { x: tP(640, 510)[0], y: tP(640, 510)[1] },
    arenaBounds: { x0: tP(245, 205)[0], y0: tP(245, 205)[1], x1: tP(1035, 620)[0], y1: tP(1035, 620)[1] },
    tutorialHint: 'PROVA 3/3: Attraversa la soglia dell’arena. Schiva i fendenti e contrattacca durante il recupero.',
    roads: [], walls: [], blocks: [],
    col: {
      outer: [[232,190],[520,190],[598,190],[600,185],[690,185],[692,190],[1048,190],[1048,345],[1205,345],[1205,640],[700,640],[700,662],[595,662],[595,640],[70,640],[70,345],[232,345]],
      ell: [[460,205,13,7],[305,483,13,7],[243,333,6,4],[990,328,6,4],[248,498,6,4],[1015,506,6,4],[740,196,12,6]],
      polys: [[[522,577],[578,577],[578,642],[522,642]],[[710,577],[768,577],[768,642],[710,642]],[[70,505],[100,540],[160,590],[230,628],[260,642],[70,642]],[[1205,505],[1175,540],[1110,585],[1040,625],[1010,642],[1205,642]]],
      caps: [],
      occ: [[207,[[445,125],[475,125],[477,207],[443,207]],0.45],[484,[[290,402],[322,402],[322,485],[290,485]],0.45],[335,[[238,270],[250,270],[250,335],[238,335]],0.45],[332,[[985,262],[997,262],[997,332],[985,332]],0.45],[500,[[243,418],[255,418],[255,500],[243,500]],0.45],[508,[[1009,418],[1021,418],[1021,508],[1009,508]],0.45],[200,[[728,150],[752,150],[752,200],[728,200]],0.45]],
      fight: true
    },
    lights: [[243,312,140,'#ff8a3d'],[990,305,140,'#ff8a3d'],[248,435,140,'#ff8a3d'],[1015,435,140,'#ff8a3d'],[640,150,200,'#b050ff'],[645,655,150,'#b050ff'],[160,200,90,'#4da6ff']].map(([x, y, r, c]) => ({ x: tP(x, y)[0], y: tP(x, y)[1], r, c })),
    grass: [
      fGrass([[255,214],[430,214],[420,236],[260,242]], { density: 0.42, flowers: 0.12, h: 0.68 }),
      fGrass([[850,214],[1025,214],[1020,244],[865,240]], { density: 0.42, flowers: 0.12, h: 0.68 }),
      fGrass([[270,590],[500,590],[510,620],[280,620]], { density: 0.48, flowers: 0.18, h: 0.7 }),
      fGrass([[780,590],[1000,590],[1000,620],[770,620]], { density: 0.48, flowers: 0.18, h: 0.7 })
    ],
    props: [],
    chests: [],
    exits: [
      { x: tP(645, 650)[0], y: tP(645, 650)[1], r: 40, to: 'tut_2', sx: tP(645, 590)[0], sy: tP(645, 590)[1], label: 'Indietro: Corridoio delle Prove' },
      { x: tP(640, 205)[0], y: tP(640, 205)[1], r: 50, to: 'santuario', sx: 805, sy: 1406, reqBossKey: 'tut_boss', label: 'Santuario del Legame (Mondo Principale)' }
    ],
    enemies: []
  },

  santuario: {
    id: 'santuario', name: 'Santuario del Legame', sub: 'Cuore del Regno',
    biome: 'hub', w: 1600, h: 1600, mapX: 480, mapY: 280, mapIcon: '[#]',
    art: true, // sfondo illustrato ancorato al mondo (assets/backgrounds/santuario.jpg)
    checkpoint: true, // entrando qui si diventa il punto di ripartenza (non ci sono falò nell'hub)
    mapDesc: 'L\'antico chiostro al centro del regno. Strade lastricate conducono al Borgo, alla Palude, al Bastione a Nord e alle cripte sigillate a Sud.',
    // Nessun falò nell'hub: queste coordinate restano solo come punto di arrivo/ripartenza (hidden = non si disegna e non si usa)
    bonfire: { x: hP(515, 700)[0], y: hP(515, 700)[1], name: 'Cuore del Santuario', hidden: true },
    shrine: { x: hP(510, 512)[0], y: hP(510, 512)[1] },
    roads: [],
    // COLLISIONI di precisione (coordinate immagine, convertite in HUB_COL più sotto)
    walls: [], blocks: [],
    col: {
      // perimetro percorribile: il giocatore resta DENTRO questo poligono (include le tasche sotto gli archi, ai lati del corridoio nord, il pozzo e la corte sud-est)
      outer: [[472,28],[552,28],[552,112],[645,115],[655,190],[640,206],[556,208],[552,216],[556,272],[700,278],[790,322],[832,418],[872,406],[900,426],[955,438],[958,482],[998,482],[1004,545],[842,548],[850,620],[835,668],[870,688],[905,700],[915,735],[905,772],[882,795],[890,830],[905,845],[965,850],[972,895],[1018,925],[1018,1000],[945,1000],[920,945],[900,915],[880,912],[840,930],[800,952],[700,958],[630,952],[630,886],[572,886],[572,960],[568,984],[470,984],[465,960],[462,886],[405,886],[405,958],[270,962],[213,940],[130,924],[128,900],[125,860],[128,775],[135,735],[165,708],[245,705],[225,660],[200,610],[185,560],[185,548],[0,548],[0,482],[50,482],[52,415],[100,402],[160,400],[190,395],[205,345],[222,300],[260,285],[320,290],[325,258],[395,255],[465,252],[472,208],[420,205],[405,190],[400,130],[420,110],[472,108]],
      // Ingombri invisibili del Monumento del Vincolo: il basamento ottagonale include anche gli angoli.
      ell: [[449,484,4,4],[462,475,4,4],[558,475,4,4],[571,484,4,4],[571,514,4,4],[563,528,4,4],[457,528,4,4],[449,514,4,4],
            [609,738,18,8],[631,288,16,9],[246,608,17,8],[374,287,19,8],[216,712,12,8],[172,718,8,6],[749,378,28,16],[870,738,32,18],
            [448,194,6,4],[576,194,6,4],[803,452,6,4],[804,598,6,4],[193,584,6,4],[444,802,6,4],[450,880,5,4],[574,884,6,4],
            [335,945,20,10],[722,950,26,9],[125,436,30,12],[372,198,16,8],[665,188,20,9],[925,430,22,10],[156,416,4,3]],
      // rettangoli/poligoni pieni
      polys: [[[449,484],[462,475],[558,475],[571,484],[571,514],[563,528],[457,528],[449,514]],
              [[832,418],[846,418],[846,462],[832,462]], [[878,866],[902,866],[902,894],[878,894]], [[972,860],[996,860],[996,894],[972,894]]],
      // recinti e muretti: [raggio, [punti...]]
      caps: [[8,[[462,352],[420,385],[380,420],[362,450],[362,478]]], [8,[[558,352],[600,385],[640,420],[660,450],[660,478]]],
             [8,[[362,515],[368,555],[400,585],[430,610],[455,640],[470,655]]], [8,[[660,520],[660,545],[650,570],[620,598],[580,625],[554,648]]],
             [11,[[322,775],[350,780],[400,795],[466,812]]],                                   // muretto sud-ovest (le lastre a sinistra di x=322 sono scalini: si passa)
             [9,[[842,548],[830,600],[805,650],[775,700],[768,732]]],                           // muro est
             [9,[[678,763],[640,774],[600,792],[558,812]]]],                                    // muretto sud-est (le lastre tra x=678 e 768 sono scalini: si passa)
      // profondità: [baseY, [poligono]] — se il giocatore sta più a nord della base, l'oggetto (o la chioma) lo copre
      occ: [[744,[[596,668],[624,668],[628,720],[630,744],[590,744],[594,720]]], [610,[[234,534],[256,534],[258,606],[232,606]]],
            [292,[[354,216],[392,216],[392,292],[354,292]]],
            [802,[[440,742],[450,742],[450,802],[440,802]]], [884,[[570,748],[580,748],[580,884],[570,884]]], [452,[[800,420],[810,420],[810,452],[800,452]]],
            [598,[[800,548],[810,548],[810,598],[800,598]]], [584,[[188,540],[198,540],[198,584],[188,584]]], [392,[[724,345],[779,345],[779,392],[724,392]]],
            [1000,[[466,938],[572,938],[572,970],[466,970]],0.55],                          // architrave del cancello sud (traslucido)
            // CHIOME degli alberi
            [445,[[40,330],[150,322],[215,345],[205,400],[200,482],[40,482],[40,400]],0.5],      // albero NO (sopra la tasca ovest)
            [862,[[55,488],[190,480],[190,548],[55,548]],0.5],                                    // rami sopra la strada ovest
            [205,[[395,70],[462,70],[462,205],[400,205],[385,140]],0.5],                          // albero N sinistro
            [195,[[562,40],[665,40],[670,195],[600,205],[562,140]],0.5],                          // albero NE
            [430,[[850,330],[1000,330],[1000,430],[850,430]],0.5],                                // albero est (tasca est)
            [950,[[575,830],[640,790],[740,790],[795,830],[800,905],[745,948],[690,948],[600,905]],0.5], // albero corte SE
            [950,[[285,860],[330,810],[410,820],[432,885],[400,948],[300,948]],0.5],              // albero SO
            [705,[[870,560],[1000,560],[1000,700],[905,700]],0.5]]                                // albero sotto la strada est
    },
    // Luci delle torce dell'illustrazione (x, y immagine)
    lights: [[448, 158], [576, 158], [803, 428], [805, 555], [193, 550], [445, 750], [573, 758]].map(([x, y]) => { const q = hP(x, y); return { x: q[0], y: q[1] - 14, r: 150, c: '#ff8a3d' }; }),
    // CHIOME che rifioriscono dopo il risveglio del Cristallo, una per albero dell'illustrazione.
    // Coordinate immagine 1024x1024: trunk = dove il tronco si apre in rami, lobes = [x, y, raggio] dei ciuffi di fogliame, base = profondità (come in occ), bounds = [x0,y0,x1,y1]
    canopies: [
      { trunk: [665, 150], base: 195, bounds: [585, 10, 785, 190], shadow: [665, 190, 120], light: [685, 90, 160], // albero NE
        lobes: [[610, 75, 42], [648, 42, 44], [700, 32, 44], [742, 62, 40], [690, 80, 56], [640, 110, 44], [730, 110, 38], [665, 150, 38], [758, 92, 32], [602, 118, 32]] },
      { trunk: [375, 170], base: 205, bounds: [295, 35, 460, 200], shadow: [372, 202, 72], light: [390, 125, 110], // albero N sinistro
        lobes: [[350, 110, 38], [385, 85, 40], [425, 105, 36], [392, 140, 42], [360, 150, 32], [350, 72, 34], [390, 56, 32], [315, 118, 30]] },
      { trunk: [110, 400], base: 445, bounds: [0, 220, 225, 430], shadow: [125, 440, 115], light: [100, 330, 150], // albero NO
        lobes: [[30, 300, 48], [80, 255, 48], [140, 240, 46], [190, 285, 44], [110, 300, 60], [45, 360, 44], [160, 345, 48], [90, 385, 40], [188, 250, 34], [198, 322, 34]] },
      { trunk: [925, 400], base: 430, bounds: [805, 235, 1024, 425], shadow: [925, 434, 115], light: [925, 330, 150], // albero est
        lobes: [[850, 290, 42], [900, 265, 46], [960, 260, 46], [1005, 300, 38], [920, 310, 56], [870, 350, 40], [975, 345, 42], [925, 385, 36], [826, 330, 34], [845, 255, 34]] },
      { trunk: [80, 700], base: 862, bounds: [0, 480, 200, 860], shadow: [90, 862, 100], light: [80, 640, 160], // grande albero ovest (rami sopra la strada)
        lobes: [[40, 520, 50], [95, 500, 46], [150, 530, 42], [60, 585, 56], [120, 590, 50], [40, 650, 44], [100, 650, 46], [55, 720, 48], [30, 780, 50], [85, 770, 44], [162, 622, 36], [145, 745, 38], [168, 782, 32], [52, 818, 36], [115, 810, 34]] },
      { trunk: [950, 690], base: 705, bounds: [845, 520, 1024, 700], shadow: [945, 706, 92], light: [950, 610, 130], // albero sotto la strada est
        lobes: [[900, 560, 40], [950, 545, 44], [1000, 570, 38], [925, 610, 48], [975, 610, 44], [940, 660, 38], [868, 608, 36], [1002, 632, 34]] },
      { trunk: [335, 930], base: 950, bounds: [255, 820, 430, 948], shadow: [335, 950, 82], light: [345, 880, 110], // albero SO
        lobes: [[305, 860, 36], [345, 840, 38], [390, 865, 36], [330, 895, 42], [370, 905, 34], [300, 915, 30], [278, 882, 32], [405, 895, 30]] },
      { trunk: [730, 930], base: 950, bounds: [585, 790, 830, 948], shadow: [722, 952, 105], light: [740, 870, 140], // albero corte SE
        lobes: [[690, 830, 42], [740, 800, 44], [790, 835, 40], [715, 880, 50], [770, 885, 46], [800, 900, 32], [690, 920, 36], [740, 925, 34], [642, 845, 40], [612, 868, 34], [660, 888, 38], [798, 865, 36]] }
    ].map(c => ({ density: 1.05, trunk: hP(...c.trunk), base: hP(0, c.base)[1], bounds: [...hP(c.bounds[0], c.bounds[1]), ...hP(c.bounds[2], c.bounds[3])],
      shadow: [...hP(c.shadow[0], c.shadow[1]), Math.round(c.shadow[2] * HUB_K)], light: [...hP(c.light[0], c.light[1]), Math.round(c.light[2] * HUB_K)],
      lobes: c.lobes.map(([x, y, r]) => [...hP(x, y), Math.round(r * HUB_K)]) })),
    grass: [
      hGrass([[405,130],[465,130],[465,248],[410,248],[395,205]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[260,260],[360,245],[445,255],[445,292],[360,285],[255,325],[220,380],[200,340]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[225,360],[275,340],[330,365],[295,410],[225,410]], { density: 1.0, flowers: 1.1, h: 0.94 }),
      hGrass([[205,405],[280,415],[280,468],[205,468]], { density: 0.95, flowers: 1.05, h: 0.94 }),
      hGrass([[305,405],[355,410],[355,465],[305,465]], { density: 0.8, flowers: 0.9, h: 0.92 }),
      hGrass([[558,125],[625,125],[650,205],[615,265],[558,265]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[565,260],[630,265],[630,295],[565,295]], { density: 0.95, flowers: 1.0, h: 0.94 }),
      hGrass([[655,270],[735,285],[785,325],[750,350],[660,305]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[775,365],[825,375],[830,455],[775,455]], { density: 1.0, flowers: 1.1, h: 0.94 }),
      hGrass([[205,555],[235,555],[240,615],[205,615]], { density: 1.0, flowers: 1.05, h: 0.94 }),
      hGrass([[275,555],[350,555],[350,605],[285,615]], { density: 0.9, flowers: 1.0, h: 0.92 }),
      hGrass([[235,635],[320,655],[415,730],[370,765],[270,715],[225,660]], { density: 1.05, flowers: 1.15, h: 0.96 }),
      hGrass([[380,745],[455,730],[455,800],[380,795]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[140,730],[230,720],[275,765],[230,820],[145,820]], { density: 1.0, flowers: 1.1, h: 0.96 }),
      hGrass([[260,825],[335,840],[330,900],[250,885]], { density: 1.0, flowers: 1.1, h: 0.94 }),
      hGrass([[562,670],[592,650],[592,705],[562,705]], { density: 0.95, flowers: 1.0, h: 0.94 }),
      hGrass([[626,645],[665,670],[626,705]], { density: 0.95, flowers: 1.05, h: 0.94 }),
      hGrass([[650,700],[760,645],[795,685],[720,745],[650,735]], { density: 1.05, flowers: 1.15, h: 0.96 }),
      hGrass([[770,555],[828,555],[822,645],[765,645]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[565,745],[645,735],[645,795],[565,795]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[765,755],[835,735],[865,790],[815,825],[755,800]], { density: 1.05, flowers: 1.15, h: 0.96 }),
      hGrass([[855,785],[925,795],[915,850],[845,840]], { density: 1.05, flowers: 1.1, h: 0.96 }),
      hGrass([[785,875],[855,875],[855,925],[785,925]], { density: 1.0, flowers: 1.1, h: 0.94 }),
      hGrass([[130,415],[205,405],[205,470],[125,470]], { density: 1.0, flowers: 1.05, h: 0.94 }),
      hGrass([[135,555],[190,555],[190,620],[135,620]], { density: 0.95, flowers: 1.0, h: 0.94 }),
      hGrass([[845,425],[915,435],[915,475],[845,475]], { density: 1.0, flowers: 1.1, h: 0.94 }),
      hGrass([[845,555],[905,555],[905,620],[845,620]], { density: 1.0, flowers: 1.1, h: 0.94 }),
      hGrass([[415,820],[462,820],[462,920],[415,920]], { density: 0.9, flowers: 1.0, h: 0.92 }),
      hGrass([[562,820],[612,820],[612,920],[562,920]], { density: 0.9, flowers: 1.0, h: 0.92 })
    ],
    props: [],   // nessun elemento disegnato col codice: l'hub è tutto nell'illustrazione
    chests: [],
    exits: [
      { x: hP(30, 515)[0], y: hP(30, 515)[1], r: 65, to: 'villaggio', sx: 1780, sy: 600, demoLocked: true, label: 'Borgo Dimenticato di Oakhaven' },
      { x: hP(990, 515)[0], y: hP(990, 515)[1], r: 65, to: 'palude', sx: 150, sy: 580, demoLocked: true, label: 'Sentiero Est: Palude Muta' },
      { x: hP(515, 60)[0], y: hP(515, 60)[1], r: 75, to: 'bastione', sx: 950, sy: 1080, reqBosses: 4, demoLocked: true, label: 'Bastione della Corona' },
      { x: hP(515, 975)[0], y: hP(515, 975)[1], r: 70, to: 'tut_3', sx: tP(640, 262)[0], sy: tP(640, 262)[1], label: 'Arena del Custode', subLabel: 'Verso l’Atrio del Risveglio' },
      { x: hP(150, 905)[0], y: hP(150, 905)[1], r: 55, to: 'catacombe', sx: 1540, sy: 160, shortcutId: 'sc_cripta_alta', side: 'locked', demoLocked: true, label: 'Scala delle Catacombe' }
    ],
    enemies: []
  },

  villaggio: {
    id: 'villaggio', name: 'Borgo di Oakhaven', sub: 'Villaggio Dimenticato',
    biome: 'villaggio', w: 1920, h: 1200, mapX: 285, mapY: 280, mapIcon: '⌂⌂',
    mapDesc: 'Antico borgo medievale abbandonato con case diroccate, torre di guardia, pozzo di pietra e un passaggio sotterraneo verso le Catacombe.',
    bonfire: { x: 960, y: 600, name: 'Falò della Piazza' },
    roads: [
      { x: 60, y: 555, w: 1800, h: 90 },
      { x: 915, y: 220, w: 90, h: 920 }
    ],
    walls: [
      { x: 0, y: 0, w: 1920, h: 85 },
      { x: 0, y: 1115, w: 820, h: 85 }, { x: 1100, y: 1115, w: 820, h: 85 },
      { x: 0, y: 0, w: 85, h: 480 }, { x: 0, y: 720, w: 85, h: 480 },
      { x: 1835, y: 0, w: 85, h: 480 }, { x: 1835, y: 720, w: 85, h: 480 },
      // Ruscello di borgo con ponte al centro
      { x: 560, y: 90, w: 70, h: 465, water: true },
      { x: 560, y: 645, w: 70, h: 470, water: true }
    ],
    props: [
      { t: 'bridge', x: 595, y: 600 },
      { t: 'house', x: 320, y: 300, solid: true, r: 34 }, { t: 'house', x: 750, y: 290, solid: true, r: 34 },
      { t: 'house', x: 1240, y: 300, solid: true, r: 34 }, { t: 'house', x: 1560, y: 310, solid: true, r: 34 },
      { t: 'house', x: 340, y: 860, solid: true, r: 34 }, { t: 'house', x: 1260, y: 870, solid: true, r: 34 },
      { t: 'tower', x: 1620, y: 870, solid: true, r: 24 },
      { t: 'well', x: 830, y: 490, solid: true, r: 18 },
      { t: 'fence', x: 240, y: 440 }, { t: 'fence', x: 430, y: 440 }, { t: 'fence', x: 1380, y: 440 }, { t: 'fence', x: 1520, y: 440 },
      { t: 'brazier', x: 870, y: 540 }, { t: 'brazier', x: 1050, y: 540 },
      { t: 'brazier', x: 520, y: 530 }, { t: 'brazier', x: 670, y: 530 },
      { t: 'tomb', x: 1120, y: 820, solid: true, r: 14 }, { t: 'tomb', x: 1180, y: 850, solid: true, r: 14 },
      { t: 'oak', x: 210, y: 210, solid: true, r: 18 }, { t: 'oak', x: 1080, y: 210, solid: true, r: 18 },
      { t: 'deadTree', x: 720, y: 920, solid: true, r: 18 }, { t: 'pine', x: 1440, y: 960, solid: true, r: 18 },
      { t: 'loreStone', x: 960, y: 260, solid: true, r: 16, loreKey: 'stone_villaggio' }
    ],
    chests: [
      { id: 'chest_villaggio_1', x: 195, y: 960, essence: 50, label: 'Cassaforte del Fabbro' },
      { id: 'chest_villaggio_2', x: 1690, y: 210, essence: 45, label: 'Forziere della Torre' }
    ],
    exits: [
      { x: 1865, y: 600, r: 65, to: 'santuario', sx: 148, sy: 805, label: 'Ritorno al Santuario' },
      { x: 55, y: 600, r: 65, to: 'foresta', sx: 1770, sy: 580, label: 'Verso la Foresta di Cenere' },
      { x: 960, y: 1140, r: 70, to: 'catacombe', sx: 300, sy: 160, shortcutId: 'sc_borgo_cat', side: 'open', label: 'Botola delle Catacombe' }
    ],
    enemies: [
      { x: 1400, y: 590, name: 'Sentinella del Borgo', color: '#ff8a65', style: 'dash', glyph: '!', hp: 54, souls: 34, speed: 80, armor: 0.14 },
      { x: 1160, y: 450, name: 'Ombra del Pozzo', color: '#b388ff', style: 'blink', glyph: 'o', hp: 46, souls: 30, speed: 90 },
      { x: 740, y: 600, name: 'Guardiano del Ponte', color: '#ff7043', style: 'ring', glyph: '#', hp: 72, souls: 48, speed: 74, armor: 0.18 },
      { x: 400, y: 600, name: 'Saccheggiatore', color: '#ffa726', style: 'fan', glyph: '*', hp: 50, souls: 32, speed: 88 },
      { x: 960, y: 940, name: 'Custode della Botola', color: '#9575cd', style: 'fan', glyph: '†', hp: 74, souls: 50, speed: 74, armor: 0.16 },
      { x: 480, y: 820, name: 'Predatore del Borgo', color: '#ffab91', style: 'leap', glyph: '>', hp: 54, souls: 36, speed: 92 },
      { x: 1480, y: 420, name: 'Vedetta delle Rovine', color: '#ffd54f', style: 'sniper', glyph: '↑', hp: 52, souls: 36, speed: 84 }
    ]
  },

  foresta: {
    id: 'foresta', name: 'Foresta di Cenere', sub: 'Terre Bruciate dell\'Ovest',
    biome: 'rabbia', w: 1980, h: 1220, mapX: 130, mapY: 250, mapIcon: '♠▲',
    mapDesc: 'Fitta selva carbonizzata attraversata da un fiume di lava con due ponti di pietra. Conduce al Cratere di Rabbia e alla Palude.',
    bonfire: { x: 990, y: 600, name: 'Falò della Radura Cinerea' },
    roads: [
      { x: 120, y: 560, w: 1780, h: 80 },
      { x: 950, y: 70, w: 80, h: 1020 }
    ],
    walls: [
      { x: 0, y: 0, w: 840, h: 85 }, { x: 1140, y: 0, w: 840, h: 85 },
      { x: 0, y: 1135, w: 1980, h: 85 },
      { x: 0, y: 0, w: 85, h: 1220 },
      { x: 1895, y: 0, w: 85, h: 480 }, { x: 1895, y: 720, w: 85, h: 500 },
      // Fiume di lava orizzontale con due ponti!
      { x: 90, y: 360, w: 380, h: 65, lava: true },
      { x: 580, y: 360, w: 340, h: 65, lava: true },
      { x: 1060, y: 360, w: 830, h: 65, lava: true },
      // Faglia sud
      { x: 460, y: 810, w: 340, h: 65, lava: true },
      { x: 1140, y: 810, w: 340, h: 65, lava: true }
    ],
    props: [
      { t: 'bridge', x: 525, y: 392 }, { t: 'bridge', x: 990, y: 392 },
      { t: 'tower', x: 300, y: 220, solid: true, r: 24 },
      { t: 'house', x: 1580, y: 230, solid: true, r: 34 },
      { t: 'arch', x: 990, y: 125 },
      { t: 'statue', x: 780, y: 540, solid: true, r: 16 }, { t: 'statue', x: 1200, y: 540, solid: true, r: 16 },
      { t: 'brazier', x: 890, y: 150 }, { t: 'brazier', x: 1090, y: 150 },
      { t: 'brazier', x: 890, y: 540 }, { t: 'brazier', x: 1090, y: 540 },
      { t: 'deadTree', x: 210, y: 500, solid: true, r: 18 }, { t: 'deadTree', x: 240, y: 940, solid: true, r: 18 },
      { t: 'pine', x: 1400, y: 960, solid: true, r: 18 }, { t: 'pine', x: 1690, y: 950, solid: true, r: 18 },
      { t: 'tomb', x: 640, y: 690, solid: true, r: 14 }, { t: 'tomb', x: 1320, y: 690, solid: true, r: 14 },
      { t: 'loreStone', x: 330, y: 740, solid: true, r: 16, loreKey: 'stone_foresta' }
    ],
    chests: [{ id: 'chest_foresta', x: 195, y: 1020, essence: 65, label: 'Urna di Cenere' }],
    exits: [
      { x: 1925, y: 600, r: 65, to: 'villaggio', sx: 145, sy: 600, label: 'Verso il Borgo di Oakhaven' },
      { x: 990, y: 58, r: 75, to: 'cratere', sx: 800, sy: 940, label: 'Salita al Cratere Rosso' },
      { x: 1925, y: 1010, r: 65, to: 'palude', sx: 150, sy: 980, shortcutId: 'sc_ponte_cenere', side: 'open', label: 'Ponte Basso -> Palude Muta' }
    ],
    enemies: [
      { x: 1520, y: 590, name: 'Brace Errante', color: '#ff5722', style: 'dash', glyph: '^', hp: 58, souls: 40, speed: 86, armor: 0.08 },
      { x: 1240, y: 490, name: 'Tizzone', color: '#ff7043', style: 'fan', glyph: '*', hp: 52, souls: 36, speed: 88 },
      { x: 680, y: 590, name: 'Brace Errante', color: '#ff5722', style: 'leap', glyph: '^', hp: 60, souls: 42, speed: 94 },
      { x: 480, y: 240, name: 'Cavaliere Cinereo', color: '#e64a19', style: 'dash', glyph: '#', hp: 88, souls: 60, speed: 74, armor: 0.22 },
      { x: 990, y: 240, name: 'Guardia del Cratere', color: '#d84315', style: 'ring', glyph: '!', hp: 86, souls: 58, speed: 74, armor: 0.20 },
      { x: 990, y: 930, name: 'Demone delle Braci', color: '#ff3d00', style: 'blink', glyph: 'x', hp: 76, souls: 54, speed: 86, armor: 0.08 },
      { x: 1540, y: 960, name: 'Arciere di Cenere', color: '#ffab40', style: 'sniper', glyph: '†', hp: 60, souls: 42, speed: 84 },
      { x: 350, y: 950, name: 'Spirito Ardente', color: '#ff6e40', style: 'ring', glyph: '◊', hp: 76, souls: 52, speed: 82 }
    ]
  },

  cratere: {
    id: 'cratere', name: 'Cratere Rosso', sub: 'Fornace di Rabbia',
    biome: 'rabbia', w: 1640, h: 1120, mapX: 165, mapY: 115, mapIcon: '▲🔥',
    mapDesc: 'La caldera vulcanica dove arde Rabbia. Sotto la roccia un tunnel scavato conduce alle Catacombe e alla Gola di Cristallo.',
    bonfire: { x: 820, y: 870, name: 'Falò del Cratere', requiresBoss: 'rabbia' },
    bossKey: 'rabbia', bossTrigger: { x: 820, y: 620, r: 140 }, bossSpawn: { x: 820, y: 300 },
    arenaBounds: { x0: 140, y0: 110, x1: 1500, y1: 740 },
    roads: [{ x: 775, y: 740, w: 90, h: 320 }],
    walls: [
      { x: 0, y: 0, w: 1640, h: 90 },
      { x: 0, y: 1030, w: 680, h: 90 }, { x: 960, y: 1030, w: 680, h: 90 },
      { x: 0, y: 0, w: 105, h: 1120 },
      { x: 1535, y: 0, w: 105, h: 430 }, { x: 1535, y: 670, w: 105, h: 450 }
    ],
    props: [
      { t: 'arch', x: 820, y: 1020 },
      { t: 'statue', x: 300, y: 210, solid: true, r: 16 }, { t: 'statue', x: 1340, y: 210, solid: true, r: 16 },
      { t: 'pillar', x: 300, y: 660, solid: true, r: 16 }, { t: 'pillar', x: 1340, y: 660, solid: true, r: 16 },
      { t: 'brazier', x: 220, y: 170 }, { t: 'brazier', x: 1420, y: 170 },
      { t: 'brazier', x: 220, y: 700 }, { t: 'brazier', x: 1420, y: 700 },
      { t: 'deadTree', x: 185, y: 420 }, { t: 'deadTree', x: 1455, y: 420 },
      { t: 'tomb', x: 640, y: 900, solid: true, r: 15 }, { t: 'tomb', x: 1000, y: 900, solid: true, r: 15 },
      { t: 'loreStone', x: 1320, y: 860, solid: true, r: 16, loreKey: 'stone_cratere' }
    ],
    chests: [{ id: 'chest_cratere', x: 240, y: 920, essence: 85, label: 'Scrigno di Magma' }],
    exits: [
      { x: 820, y: 1060, r: 70, to: 'foresta', sx: 990, sy: 145, label: 'Discesa nella Foresta di Cenere' },
      { x: 1570, y: 550, r: 70, to: 'gola', sx: 160, sy: 340, reqBossKey: 'rabbia', label: 'Tunnel Sotterraneo -> Gola di Cristallo' }
    ],
    enemies: []
  },

  catacombe: {
    id: 'catacombe', name: 'Catacombe dei Re', sub: 'Necropoli Sotterranea',
    biome: 'catacombe', w: 1850, h: 1180, mapX: 330, mapY: 400, mapIcon: '†≡',
    mapDesc: 'Bui corridoi di cripta con sarcofagi, colonne e funghi luminescenti. Collega il Borgo, il Santuario (scorciatoia) e la Gola.',
    bonfire: { x: 925, y: 590, name: 'Falò dell\'Ossario' },
    roads: [
      { x: 250, y: 545, w: 1520, h: 90 },
      { x: 260, y: 100, w: 90, h: 520 },
      { x: 1495, y: 100, w: 90, h: 520 }
    ],
    walls: [
      { x: 0, y: 0, w: 200, h: 85 }, { x: 400, y: 0, w: 1040, h: 85 }, { x: 1640, y: 0, w: 210, h: 85 },
      { x: 0, y: 1095, w: 1850, h: 85 },
      { x: 0, y: 0, w: 85, h: 1180 },
      { x: 1765, y: 0, w: 85, h: 480 }, { x: 1765, y: 710, w: 85, h: 470 },
      // Muri interni della cripta
      { x: 440, y: 240, w: 280, h: 56 }, { x: 1130, y: 240, w: 280, h: 56 },
      { x: 440, y: 860, w: 280, h: 56 }, { x: 1130, y: 860, w: 280, h: 56 }
    ],
    props: [
      { t: 'arch', x: 300, y: 120 }, { t: 'arch', x: 1540, y: 120 },
      { t: 'sarcophagus', x: 520, y: 400, solid: true, r: 18 }, { t: 'sarcophagus', x: 660, y: 400, solid: true, r: 18 },
      { t: 'sarcophagus', x: 1190, y: 400, solid: true, r: 18 }, { t: 'sarcophagus', x: 1330, y: 400, solid: true, r: 18 },
      { t: 'sarcophagus', x: 520, y: 740, solid: true, r: 18 }, { t: 'sarcophagus', x: 1330, y: 740, solid: true, r: 18 },
      { t: 'pillar', x: 760, y: 460, solid: true, r: 16 }, { t: 'pillar', x: 1090, y: 460, solid: true, r: 16 },
      { t: 'pillar', x: 760, y: 720, solid: true, r: 16 }, { t: 'pillar', x: 1090, y: 720, solid: true, r: 16 },
      { t: 'statue', x: 925, y: 260, solid: true, r: 18 },
      { t: 'brazier', x: 845, y: 540 }, { t: 'brazier', x: 1005, y: 540 },
      { t: 'brazier', x: 360, y: 510 }, { t: 'brazier', x: 1490, y: 510 },
      { t: 'loreStone', x: 925, y: 880, solid: true, r: 16, loreKey: 'stone_catacombe' }
    ],
    chests: [{ id: 'chest_catacombe', x: 220, y: 950, essence: 80, label: 'Reliquiario Reale' , item: 'anello'}],
    exits: [
      { x: 300, y: 60, r: 65, to: 'villaggio', sx: 960, sy: 1060, shortcutId: 'sc_borgo_cat', side: 'open', label: 'Risalita al Borgo di Oakhaven' },
      { x: 1540, y: 60, r: 65, to: 'santuario', sx: 240, sy: 1414, shortcutId: 'sc_cripta_alta', side: 'open', label: 'Scala Segreta -> Santuario' },
      { x: 1795, y: 590, r: 65, to: 'gola', sx: 160, sy: 600, label: 'Cunicolo -> Gola di Cristallo' }
    ],
    enemies: [
      { x: 590, y: 580, name: 'Scheletro Reale', color: '#b0bec5', style: 'dash', glyph: '†', hp: 66, souls: 46, speed: 82, armor: 0.12 },
      { x: 1260, y: 580, name: 'Scheletro Reale', color: '#b0bec5', style: 'leap', glyph: '†', hp: 68, souls: 48, speed: 88, armor: 0.10 },
      { x: 925, y: 390, name: 'Negromante', color: '#ce93d8', style: 'blink', glyph: '*', hp: 60, souls: 46, speed: 84 },
      { x: 580, y: 980, name: 'Spettro d\'Ossa', color: '#90a4ae', style: 'fan', glyph: 'x', hp: 66, souls: 46, speed: 86 },
      { x: 1540, y: 310, name: 'Guardia della Scala', color: '#cfd8dc', style: 'ring', glyph: '#', hp: 100, souls: 68, speed: 72, armor: 0.24 },
      { x: 1260, y: 980, name: 'Sentinella della Cripta', color: '#b39ddb', style: 'sniper', glyph: '◊', hp: 88, souls: 60, speed: 80, armor: 0.14 },
      { x: 300, y: 360, name: 'Ombra Sepolta', color: '#90a4ae', style: 'ring', glyph: 'o', hp: 64, souls: 44, speed: 84 }
    ]
  },

  palude: {
    id: 'palude', name: 'Palude Muta dei Salici', sub: 'Acquitrini dell\'Est',
    biome: 'paura', w: 1960, h: 1220, mapX: 675, mapY: 270, mapIcon: '≈♣',
    mapDesc: 'Fitta palude di salici piangenti, canali nebbiosi con ponti di legno, una cappella sommersa e il varco per il Giardino delle Spine.',
    bonfire: { x: 980, y: 590, name: 'Falò della Cappella Sommersa' },
    roads: [
      { x: 80, y: 550, w: 1780, h: 85 },
      { x: 935, y: 70, w: 90, h: 1080 }
    ],
    walls: [
      { x: 0, y: 0, w: 840, h: 85 }, { x: 1120, y: 0, w: 840, h: 85 },
      { x: 0, y: 1135, w: 840, h: 85 }, { x: 1120, y: 1135, w: 840, h: 85 },
      { x: 0, y: 0, w: 85, h: 480 }, { x: 0, y: 720, w: 85, h: 480 },
      { x: 1875, y: 0, w: 85, h: 1220 },
      // Canali paludosi con ponti
      { x: 540, y: 90, w: 80, h: 460, water: true },
      { x: 540, y: 635, w: 80, h: 495, water: true },
      { x: 1360, y: 90, w: 80, h: 460, water: true },
      { x: 1360, y: 635, w: 80, h: 495, water: true }
    ],
    props: [
      { t: 'bridge', x: 580, y: 592 }, { t: 'bridge', x: 1400, y: 592 },
      { t: 'house', x: 1130, y: 310, solid: true, r: 34 },
      { t: 'tower', x: 310, y: 240, solid: true, r: 24 },
      { t: 'arch', x: 980, y: 125 },
      { t: 'willow', x: 240, y: 470, solid: true, r: 18 }, { t: 'willow', x: 260, y: 890, solid: true, r: 18 },
      { t: 'willow', x: 780, y: 220, solid: true, r: 18 }, { t: 'willow', x: 1620, y: 230, solid: true, r: 18 },
      { t: 'willow', x: 1620, y: 900, solid: true, r: 18 }, { t: 'willow', x: 770, y: 910, solid: true, r: 18 },
      { t: 'tomb', x: 710, y: 490, solid: true, r: 14 }, { t: 'tomb', x: 1260, y: 710, solid: true, r: 14 },
      { t: 'brazier', x: 890, y: 530 }, { t: 'brazier', x: 1070, y: 530 },
      { t: 'brazier', x: 890, y: 155 }, { t: 'brazier', x: 1070, y: 155 },
      { t: 'loreStone', x: 1550, y: 710, solid: true, r: 16, loreKey: 'stone_palude' }
    ],
    chests: [{ id: 'chest_palude', x: 1730, y: 960, essence: 70, label: 'Reliquiario Umido' }],
    exits: [
      { x: 55, y: 592, r: 65, to: 'santuario', sx: 1469, sy: 805, label: 'Verso il Santuario del Legame' },
      { x: 980, y: 58, r: 75, to: 'torre', sx: 800, sy: 940, label: 'Abisso Sommerso (Paura)' },
      { x: 980, y: 1160, r: 75, to: 'giardino', sx: 925, sy: 150, label: 'Sentiero Sud: Giardino delle Spine' },
      { x: 55, y: 990, r: 65, to: 'foresta', sx: 1810, sy: 1010, shortcutId: 'sc_ponte_cenere', side: 'open', label: 'Ponte Basso -> Foresta di Cenere' }
    ],
    enemies: [
      { x: 420, y: 590, name: 'Occhio della Palude', color: '#9575cd', style: 'blink', glyph: 'o', hp: 66, souls: 48, speed: 88 },
      { x: 800, y: 430, name: 'Spettro Annegato', color: '#7e57c2', style: 'fan', glyph: '~', hp: 64, souls: 46, speed: 86 },
      { x: 1220, y: 590, name: 'Occhio della Palude', color: '#9575cd', style: 'ring', glyph: 'o', hp: 72, souls: 52, speed: 82 },
      { x: 1580, y: 460, name: 'Ombra dei Salici', color: '#673ab7', style: 'leap', glyph: '?', hp: 74, souls: 54, speed: 90 },
      { x: 980, y: 240, name: 'Vigilante Muto', color: '#5e35b1', style: 'blink', glyph: '@', hp: 96, souls: 68, speed: 78, armor: 0.16 },
      { x: 980, y: 950, name: 'Guardia del Chiostro', color: '#7e57c2', style: 'fan', glyph: '♣', hp: 98, souls: 70, speed: 74, armor: 0.18 },
      { x: 350, y: 900, name: 'Cacciatore di Nebbia', color: '#b39ddb', style: 'sniper', glyph: '†', hp: 72, souls: 52, speed: 84 },
      { x: 1620, y: 760, name: 'Spettro del Canale', color: '#9575cd', style: 'ring', glyph: '◊', hp: 74, souls: 54, speed: 84 }
    ]
  },

  torre: {
    id: 'torre', name: 'Abisso della Palude', sub: 'Santuario di Paura',
    biome: 'paura', w: 1640, h: 1120, mapX: 735, mapY: 120, mapIcon: '◎▼',
    mapDesc: 'Rovine sommerse vegliate da Paura. Sotto la torre antica una scala scende nella Gola di Cristallo.',
    bonfire: { x: 820, y: 870, name: 'Falò dell\'Abisso', requiresBoss: 'paura' },
    bossKey: 'paura', bossTrigger: { x: 820, y: 620, r: 140 }, bossSpawn: { x: 820, y: 300 },
    arenaBounds: { x0: 140, y0: 110, x1: 1500, y1: 740 },
    roads: [{ x: 775, y: 740, w: 90, h: 320 }],
    walls: [
      { x: 0, y: 0, w: 1640, h: 90 },
      { x: 0, y: 1030, w: 680, h: 90 }, { x: 960, y: 1030, w: 680, h: 90 },
      { x: 0, y: 0, w: 105, h: 430 }, { x: 0, y: 670, w: 105, h: 450 },
      { x: 1535, y: 0, w: 105, h: 1120 }
    ],
    props: [
      { t: 'tower', x: 240, y: 210, solid: true, r: 24 }, { t: 'tower', x: 1400, y: 210, solid: true, r: 24 },
      { t: 'willow', x: 210, y: 680 }, { t: 'willow', x: 1430, y: 680 },
      { t: 'statue', x: 600, y: 170 }, { t: 'statue', x: 1040, y: 170 },
      { t: 'brazier', x: 640, y: 900 }, { t: 'brazier', x: 1000, y: 900 },
      { t: 'loreStone', x: 300, y: 860, solid: true, r: 16, loreKey: 'stone_torre' }
    ],
    chests: [{ id: 'chest_torre', x: 1360, y: 900, essence: 85, label: 'Lanterna Dimenticata' , item: 'lanterna'}],
    exits: [
      { x: 820, y: 1060, r: 70, to: 'palude', sx: 980, sy: 150, label: 'Ritorno alla Palude Muta' },
      { x: 70, y: 550, r: 70, to: 'gola', sx: 1840, sy: 340, reqBossKey: 'paura', label: 'Scale Profonde -> Gola di Cristallo' }
    ],
    enemies: []
  },

  giardino: {
    id: 'giardino', name: 'Giardino delle Spine', sub: 'Chiostro della Luna',
    biome: 'giardino', w: 1850, h: 1180, mapX: 765, mapY: 410, mapIcon: '✿╬',
    mapDesc: 'Un antico giardino reale soffocato dai rovi, con un gazebo centrale, fontana di pietra, statue spezzate e fiori lunari.',
    bonfire: { x: 925, y: 590, name: 'Falò del Gazebo' },
    roads: [
      { x: 80, y: 545, w: 1650, h: 90 },
      { x: 880, y: 70, w: 90, h: 1020 }
    ],
    walls: [
      { x: 0, y: 0, w: 785, h: 85 }, { x: 1065, y: 0, w: 785, h: 85 },
      { x: 0, y: 1095, w: 1850, h: 85 },
      { x: 0, y: 0, w: 85, h: 480 }, { x: 0, y: 710, w: 85, h: 470 },
      { x: 1765, y: 0, w: 85, h: 480 }, { x: 1765, y: 710, w: 85, h: 470 },
      { x: 430, y: 260, w: 220, h: 65, water: true }, { x: 1200, y: 260, w: 220, h: 65, water: true },
      { x: 430, y: 840, w: 220, h: 65, water: true }, { x: 1200, y: 840, w: 220, h: 65, water: true }
    ],
    props: [
      { t: 'gazebo', x: 925, y: 410, solid: true, r: 22 },
      { t: 'fountain', x: 550, y: 590, solid: true, r: 20 }, { t: 'fountain', x: 1300, y: 590, solid: true, r: 20 },
      { t: 'statue', x: 760, y: 310, solid: true, r: 16 }, { t: 'statue', x: 1090, y: 310, solid: true, r: 16 },
      { t: 'statue', x: 760, y: 870, solid: true, r: 16 }, { t: 'statue', x: 1090, y: 870, solid: true, r: 16 },
      { t: 'arch', x: 925, y: 120 },
      { t: 'oak', x: 240, y: 220, solid: true, r: 20 }, { t: 'willow', x: 1600, y: 220, solid: true, r: 20 },
      { t: 'oak', x: 240, y: 940, solid: true, r: 20 }, { t: 'willow', x: 1600, y: 940, solid: true, r: 20 },
      { t: 'brazier', x: 830, y: 540 }, { t: 'brazier', x: 1020, y: 540 },
      { t: 'loreStone', x: 1490, y: 520, solid: true, r: 16, loreKey: 'stone_giardino' }
    ],
    chests: [{ id: 'chest_giardino', x: 1610, y: 990, essence: 90, label: 'Corona d\'Argento' }],
    exits: [
      { x: 925, y: 58, r: 70, to: 'palude', sx: 980, sy: 1060, label: 'Ritorno alla Palude Muta' },
      { x: 55, y: 590, r: 65, to: 'gola', sx: 1850, sy: 600, label: 'Passaggio Ovest -> Gola di Cristallo' },
      { x: 1795, y: 590, r: 65, to: 'tesoro', sx: 160, sy: 560, label: 'Volta d\'Oro (Avidità)' }
    ],
    enemies: [
      { x: 400, y: 580, name: 'Lupo di Vetro', color: '#7fa6d6', style: 'dash', glyph: 'w', sprite: 'lupo', r: 24, speed: 112, hp: 78, souls: 56 },
      { x: 1180, y: 580, name: 'Ninfa Pallida', color: '#ce93d8', style: 'blink', glyph: '*', hp: 70, souls: 50, speed: 88 },
      { x: 925, y: 230, name: 'Sentinella Lunare', color: '#b39ddb', style: 'ring', glyph: '☾', hp: 108, souls: 76, speed: 74, armor: 0.22 },
      { x: 1460, y: 740, name: 'Lupo di Vetro', color: '#7fa6d6', style: 'dash', glyph: 'w', sprite: 'lupo', r: 24, speed: 112, hp: 78, souls: 56 },
      { x: 640, y: 960, name: 'Spirito della Fontana', color: '#80cbc4', style: 'fan', glyph: '~', hp: 74, souls: 54, speed: 88 },
      { x: 320, y: 380, name: 'Spettro dei Rovi', color: '#a5d6a7', style: 'leap', glyph: '>', hp: 82, souls: 60, speed: 94 },
      { x: 1450, y: 360, name: 'Occhio d\'Argento', color: '#e1bee7', style: 'sniper', glyph: '✦', hp: 76, souls: 56, speed: 86 }
    ]
  },

  gola: {
    id: 'gola', name: 'Gola di Cristallo', sub: 'Profondità del Sud',
    biome: 'invidia', w: 2000, h: 1220, mapX: 480, mapY: 405, mapIcon: '◇╬',
    mapDesc: 'Crocevia sotterraneo di cristalli verdi e rovine. Ricollega Catacombe, Giardino, Cratere, Torre e sblocca la risalita diretta al Santuario.',
    bonfire: { x: 1000, y: 590, name: 'Falò dei Cristalli' },
    roads: [
      { x: 70, y: 550, w: 1860, h: 90 },
      { x: 955, y: 70, w: 90, h: 1080 }
    ],
    walls: [
      { x: 0, y: 0, w: 860, h: 85 }, { x: 1140, y: 0, w: 860, h: 85 },
      { x: 0, y: 1135, w: 860, h: 85 }, { x: 1140, y: 1135, w: 860, h: 85 },
      { x: 0, y: 0, w: 85, h: 240 }, { x: 0, y: 450, w: 85, h: 50 }, { x: 0, y: 710, w: 85, h: 510 },
      { x: 1915, y: 0, w: 85, h: 240 }, { x: 1915, y: 450, w: 85, h: 50 }, { x: 1915, y: 710, w: 85, h: 510 },
      { x: 610, y: 380, w: 230, h: 65, water: true }, { x: 1160, y: 380, w: 230, h: 65, water: true },
      { x: 610, y: 750, w: 230, h: 65, water: true }, { x: 1160, y: 750, w: 230, h: 65, water: true }
    ],
    props: [
      { t: 'arch', x: 1000, y: 120 }, { t: 'arch', x: 1000, y: 1090 },
      { t: 'crystal', x: 330, y: 210, solid: true, r: 18 }, { t: 'crystal', x: 1670, y: 210, solid: true, r: 18 },
      { t: 'crystal', x: 330, y: 940, solid: true, r: 18 }, { t: 'crystal', x: 1670, y: 940, solid: true, r: 18 },
      { t: 'pillar', x: 860, y: 220, solid: true, r: 16 }, { t: 'pillar', x: 1140, y: 220, solid: true, r: 16 },
      { t: 'pillar', x: 860, y: 970, solid: true, r: 16 }, { t: 'pillar', x: 1140, y: 970, solid: true, r: 16 },
      { t: 'statue', x: 520, y: 260, solid: true, r: 16 }, { t: 'statue', x: 1480, y: 260, solid: true, r: 16 },
      { t: 'brazier', x: 900, y: 530 }, { t: 'brazier', x: 1100, y: 530 },
      { t: 'loreStone', x: 1000, y: 310, solid: true, r: 16, loreKey: 'stone_gola' }
    ],
    chests: [{ id: 'chest_gola', x: 1750, y: 980, essence: 95, label: 'Scrigno di Ossidiana' }],
    exits: [
      { x: 1000, y: 58, r: 75, to: 'santuario', sx: 805, sy: 1406, shortcutId: 'sc_cripta', side: 'open', label: 'Grande Porta della Cripta -> Santuario' },
      { x: 1000, y: 1160, r: 75, to: 'monte', sx: 820, sy: 160, label: 'Salita al Monte Specchio (Invidia)' },
      { x: 55, y: 345, r: 65, to: 'cratere', sx: 1440, sy: 550, label: 'Tunnel verso Cratere Rosso' },
      { x: 55, y: 595, r: 65, to: 'catacombe', sx: 1690, sy: 590, label: 'Cunicolo -> Catacombe dei Re' },
      { x: 1945, y: 345, r: 65, to: 'torre', sx: 165, sy: 550, label: 'Scale verso Abisso della Palude' },
      { x: 1945, y: 595, r: 65, to: 'giardino', sx: 150, sy: 590, label: 'Sentiero Est -> Giardino delle Spine' }
    ],
    enemies: [
      { x: 460, y: 350, name: 'Scheggia Specchio', color: '#4caf50', style: 'ring', glyph: '◇', hp: 80, souls: 60, speed: 86, armor: 0.10 },
      { x: 1540, y: 350, name: 'Scheggia Specchio', color: '#4caf50', style: 'sniper', glyph: '◇', hp: 78, souls: 58, speed: 86, armor: 0.08 },
      { x: 750, y: 595, name: 'Lupo di Vetro', color: '#7fa6d6', style: 'dash', glyph: 'w', sprite: 'lupo', r: 24, speed: 112, hp: 88, souls: 66 },
      { x: 1250, y: 595, name: 'Sentinella Vitrea', color: '#2e7d32', style: 'blink', glyph: '/', hp: 118, souls: 84, speed: 78, armor: 0.20 },
      { x: 1000, y: 910, name: 'Custode del Ponte', color: '#66bb6a', style: 'fan', glyph: '#', hp: 128, souls: 94, speed: 74, armor: 0.26 },
      { x: 420, y: 840, name: 'Predatore di Quarzo', color: '#81c784', style: 'leap', glyph: '>', hp: 92, souls: 68, speed: 94, armor: 0.12 },
      { x: 1560, y: 860, name: 'Scheggia Errante', color: '#a5d6a7', style: 'ring', glyph: '✦', hp: 88, souls: 64, speed: 86, armor: 0.10 }
    ]
  },

  monte: {
    id: 'monte', name: 'Monte Specchio', sub: 'Guglia dell\'Invidia',
    biome: 'invidia', w: 1640, h: 1120, mapX: 480, mapY: 505, mapIcon: '▲◇',
    mapDesc: 'Altopiano cristallino dove regna Invidia. Spezzando la sua maschera cade l\'ultimo sigillo verso il Bastione.',
    bonfire: { x: 820, y: 240, name: 'Falò dello Specchio', requiresBoss: 'invidia' },
    bossKey: 'invidia', bossTrigger: { x: 820, y: 510, r: 140 }, bossSpawn: { x: 820, y: 780 },
    arenaBounds: { x0: 140, y0: 350, x1: 1500, y1: 990 },
    roads: [{ x: 775, y: 60, w: 90, h: 310 }],
    walls: [
      { x: 0, y: 0, w: 680, h: 90 }, { x: 960, y: 0, w: 680, h: 90 },
      { x: 0, y: 1030, w: 1640, h: 90 },
      { x: 0, y: 0, w: 105, h: 1120 }, { x: 1535, y: 0, w: 105, h: 1120 }
    ],
    props: [
      { t: 'arch', x: 820, y: 110 },
      { t: 'crystal', x: 230, y: 390 }, { t: 'crystal', x: 1410, y: 390 },
      { t: 'crystal', x: 230, y: 900 }, { t: 'crystal', x: 1410, y: 900 },
      { t: 'statue', x: 450, y: 210, solid: true, r: 16 }, { t: 'statue', x: 1190, y: 210, solid: true, r: 16 },
      { t: 'brazier', x: 640, y: 170 }, { t: 'brazier', x: 1000, y: 170 },
      { t: 'loreStone', x: 1320, y: 240, solid: true, r: 16, loreKey: 'stone_monte' }
    ],
    chests: [{ id: 'chest_monte', x: 280, y: 210, essence: 115, label: 'Calice Riflesso' }],
    exits: [{ x: 820, y: 58, r: 70, to: 'gola', sx: 1000, sy: 1050, label: 'Risalita nella Gola di Cristallo' }],
    enemies: []
  },

  tesoro: {
    id: 'tesoro', name: 'Volta d\'Oro', sub: 'Santuario di Avidità',
    biome: 'avidita', w: 1640, h: 1120, mapX: 890, mapY: 410, mapIcon: '♛$',
    mapDesc: 'Antica camera del tesoro colma di reliquie dorate. Qui Avidità custodisce ciò che non vuole cedere.',
    bonfire: { x: 340, y: 560, name: 'Falò della Volta', requiresBoss: 'avidita' },
    bossKey: 'avidita', bossTrigger: { x: 620, y: 560, r: 140 }, bossSpawn: { x: 1120, y: 560 },
    arenaBounds: { x0: 420, y0: 140, x1: 1500, y1: 980 },
    roads: [{ x: 70, y: 515, w: 380, h: 90 }],
    walls: [
      { x: 0, y: 0, w: 1640, h: 90 },
      { x: 0, y: 1030, w: 1640, h: 90 },
      { x: 0, y: 0, w: 105, h: 430 }, { x: 0, y: 670, w: 105, h: 450 },
      { x: 1535, y: 0, w: 105, h: 1120 }
    ],
    props: [
      { t: 'arch', x: 140, y: 560 },
      { t: 'pillar', x: 540, y: 240, solid: true, r: 16 }, { t: 'pillar', x: 1360, y: 240, solid: true, r: 16 },
      { t: 'pillar', x: 540, y: 880, solid: true, r: 16 }, { t: 'pillar', x: 1360, y: 880, solid: true, r: 16 },
      { t: 'statue', x: 960, y: 190, solid: true, r: 16 }, { t: 'statue', x: 960, y: 930, solid: true, r: 16 },
      { t: 'brazier', x: 260, y: 470 }, { t: 'brazier', x: 260, y: 650 },
      { t: 'brazier', x: 1420, y: 210 }, { t: 'brazier', x: 1420, y: 910 },
      { t: 'loreStone', x: 290, y: 340, solid: true, r: 16, loreKey: 'stone_tesoro' }
    ],
    chests: [{ id: 'chest_tesoro', x: 280, y: 820, essence: 130, label: 'Scrigno Reale d\'Oro' }],
    exits: [{ x: 65, y: 560, r: 70, to: 'giardino', sx: 1690, sy: 590, label: 'Ritorno al Giardino delle Spine' }],
    enemies: []
  },

  bastione: {
    id: 'bastione', name: 'Bastione della Corona', sub: 'Fortezza d\'Assedio',
    biome: 'bastione', w: 1900, h: 1200, mapX: 480, mapY: 165, mapIcon: '♜⚔',
    mapDesc: 'Possente fortezza con torrioni merlati, fossato e ponti di pietra. Difende l\'accesso finale alla Cattedrale dell\'Eclissi.',
    bonfire: { x: 950, y: 900, name: 'Falò del Cortile d\'Armi' },
    roads: [
      { x: 900, y: 60, w: 100, h: 1080 },
      { x: 350, y: 560, w: 1200, h: 85 }
    ],
    walls: [
      { x: 0, y: 0, w: 800, h: 85 }, { x: 1100, y: 0, w: 800, h: 85 },
      { x: 0, y: 1115, w: 800, h: 85 }, { x: 1100, y: 1115, w: 800, h: 85 },
      { x: 0, y: 0, w: 90, h: 1200 }, { x: 1810, y: 0, w: 90, h: 1200 },
      // Fossato con ponte centrale!
      { x: 90, y: 390, w: 760, h: 75, water: true },
      { x: 1050, y: 390, w: 760, h: 75, water: true },
      // Mura merlate interne
      { x: 380, y: 740, w: 380, h: 48 }, { x: 1140, y: 740, w: 380, h: 48 }
    ],
    props: [
      { t: 'bridge', x: 950, y: 428 },
      { t: 'tower', x: 760, y: 170, solid: true, r: 24 }, { t: 'tower', x: 1140, y: 170, solid: true, r: 24 },
      { t: 'tower', x: 300, y: 220, solid: true, r: 24 }, { t: 'tower', x: 1600, y: 220, solid: true, r: 24 },
      { t: 'arch', x: 950, y: 115 }, { t: 'arch', x: 950, y: 1085 },
      { t: 'fountain', x: 540, y: 600, solid: true, r: 20 }, { t: 'fountain', x: 1360, y: 600, solid: true, r: 20 },
      { t: 'banner', x: 830, y: 280 }, { t: 'banner', x: 1070, y: 280 },
      { t: 'banner', x: 830, y: 780 }, { t: 'banner', x: 1070, y: 780 },
      { t: 'statue', x: 760, y: 600, solid: true, r: 16 }, { t: 'statue', x: 1140, y: 600, solid: true, r: 16 },
      { t: 'brazier', x: 850, y: 860 }, { t: 'brazier', x: 1050, y: 860 },
      { t: 'brazier', x: 850, y: 160 }, { t: 'brazier', x: 1050, y: 160 },
      { t: 'loreStone', x: 700, y: 920, solid: true, r: 16, loreKey: 'stone_bastione' }
    ],
    chests: [{ id: 'chest_bastione', x: 1650, y: 950, essence: 130, label: 'Forziere del Capitano' }],
    exits: [
      { x: 950, y: 1140, r: 75, to: 'santuario', sx: 805, sy: 203, label: 'Ritorno al Santuario' },
      { x: 950, y: 58, r: 75, to: 'cattedrale', sx: 900, sy: 1200, label: 'Ingresso alla Cattedrale dell\'Eclissi' }
    ],
    enemies: [
      { x: 950, y: 590, name: 'Cavaliere Reale', color: '#ffd54f', style: 'dash', glyph: '♜', hp: 150, souls: 112, speed: 70, armor: 0.32 },
      { x: 640, y: 590, name: 'Balestriere d\'Ombra', color: '#b388ff', style: 'sniper', glyph: '>', hp: 88, souls: 68, speed: 82, armor: 0.10 },
      { x: 1260, y: 590, name: 'Balestriere d\'Ombra', color: '#b388ff', style: 'sniper', glyph: '<', hp: 88, souls: 68, speed: 82, armor: 0.10 },
      { x: 950, y: 250, name: 'Campione del Ponte', color: '#ff8a65', style: 'ring', glyph: '⚔', hp: 165, souls: 125, speed: 70, armor: 0.34 },
      { x: 350, y: 590, name: 'Lancia della Corona', color: '#ffe082', style: 'leap', glyph: '!', hp: 108, souls: 80, speed: 82, armor: 0.18 },
      { x: 1550, y: 590, name: 'Lancia della Corona', color: '#ffe082', style: 'leap', glyph: '!', hp: 108, souls: 80, speed: 82, armor: 0.18 }
    ]
  },

  cattedrale: {
    id: 'cattedrale', name: 'Cattedrale dell\'Eclissi', sub: 'Trono dell\'Anima',
    biome: 'final_balance', w: 1800, h: 1340, mapX: 480, mapY: 68, mapIcon: '†♛',
    mapDesc: 'La maestosa navata gotica a Nord del Regno. Qui l\'Anima affronta il suo giudizio finale sul Trono dell\'Eclissi.',
    bonfire: { x: 900, y: 1060, name: 'Falò della Navata' },
    bossKey: 'final', bossTrigger: { x: 900, y: 670, r: 150 }, bossSpawn: { x: 900, y: 320 },
    arenaBounds: { x0: 150, y0: 120, x1: 1650, y1: 800 },
    roads: [{ x: 840, y: 120, w: 120, h: 1140 }],
    walls: [
      { x: 0, y: 0, w: 1800, h: 90 },
      { x: 0, y: 1250, w: 760, h: 90 }, { x: 1040, y: 1250, w: 760, h: 90 },
      { x: 0, y: 0, w: 110, h: 1340 }, { x: 1690, y: 0, w: 110, h: 1340 }
    ],
    props: [
      { t: 'arch', x: 900, y: 1210 }, { t: 'arch', x: 900, y: 840 },
      { t: 'pillar', x: 280, y: 230, solid: true, r: 18 }, { t: 'pillar', x: 1520, y: 230, solid: true, r: 18 },
      { t: 'pillar', x: 280, y: 490, solid: true, r: 18 }, { t: 'pillar', x: 1520, y: 490, solid: true, r: 18 },
      { t: 'pillar', x: 280, y: 740, solid: true, r: 18 }, { t: 'pillar', x: 1520, y: 740, solid: true, r: 18 },
      { t: 'pillar', x: 640, y: 950, solid: true, r: 18 }, { t: 'pillar', x: 1160, y: 950, solid: true, r: 18 },
      { t: 'statue', x: 520, y: 190 }, { t: 'statue', x: 1280, y: 190 },
      { t: 'sarcophagus', x: 350, y: 1050, solid: true, r: 18 }, { t: 'sarcophagus', x: 1450, y: 1050, solid: true, r: 18 },
      { t: 'banner', x: 680, y: 890 }, { t: 'banner', x: 1120, y: 890 },
      { t: 'brazier', x: 640, y: 1060 }, { t: 'brazier', x: 1160, y: 1060 },
      { t: 'brazier', x: 460, y: 310 }, { t: 'brazier', x: 1340, y: 310 },
      { t: 'loreStone', x: 510, y: 1060, solid: true, r: 16, loreKey: 'stone_cattedrale' }
    ],
    chests: [{ id: 'chest_cattedrale', x: 1450, y: 1140, essence: 160, label: 'Reliquia della Corona' , item: 'campanella'}],
    exits: [{ x: 900, y: 1285, r: 75, to: 'bastione', sx: 950, sy: 145, label: 'Ritorno al Bastione della Corona' }],
    enemies: [
      { x: 740, y: 880, name: 'Templare dell\'Eclissi', color: '#b388ff', style: 'dash', glyph: '†', hp: 165, souls: 122, speed: 68, armor: 0.32 },
      { x: 1060, y: 880, name: 'Templare dell\'Eclissi', color: '#b388ff', style: 'ring', glyph: '†', hp: 172, souls: 132, speed: 68, armor: 0.32 },
      { x: 520, y: 1020, name: 'Arciere del Crepuscolo', color: '#e1bee7', style: 'sniper', glyph: '✦', hp: 106, souls: 82, speed: 80, armor: 0.16 },
      { x: 1280, y: 1020, name: 'Arciere del Crepuscolo', color: '#e1bee7', style: 'sniper', glyph: '✦', hp: 106, souls: 82, speed: 80, armor: 0.16 }
    ]
  }
};

// Popolamento procedurale deterministico di alberi, rocce e vegetazione per riempire ogni zona
(function populateZones() {
  const PAL = {
    hub: { trees: ['oak', 'pine'], veg: ['bush', 'fern', 'flower', 'rock'], nT: 18, nV: 48 },
    villaggio: { trees: ['oak', 'pine', 'deadTree'], veg: ['bush', 'fern', 'rock', 'thorns'], nT: 22, nV: 56 },
    rabbia: { trees: ['deadTree', 'pine'], veg: ['rock', 'thorns', 'bush'], nT: 28, nV: 58 },
    catacombe: { trees: [], veg: ['mushrooms', 'rock', 'tomb'], nT: 0, nV: 44 },
    paura: { trees: ['willow', 'deadTree'], veg: ['fern', 'mushrooms', 'thorns', 'rock'], nT: 28, nV: 62 },
    giardino: { trees: ['oak', 'willow'], veg: ['bush', 'flower', 'fern', 'thorns'], nT: 26, nV: 72 },
    invidia: { trees: ['crystal', 'pine'], veg: ['rock', 'thorns', 'mushrooms', 'fern'], nT: 24, nV: 58 },
    avidita: { trees: ['deadTree'], veg: ['rock', 'mushrooms'], nT: 8, nV: 36 },
    bastione: { trees: ['pine', 'deadTree'], veg: ['rock', 'bush', 'thorns'], nT: 16, nV: 46 },
    final_balance: { trees: [], veg: ['rock', 'mushrooms'], nT: 0, nV: 28 }
  };
  let seed = 1337;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const id of Object.keys(WORLD_ZONES)) {
    const Z = WORLD_ZONES[id], P = PAL[Z.biome] || PAL.hub;
    if (Z.art) continue; // zona con sfondo illustrato: niente prop casuali sopra l'immagine
    const isClear = (x, y, pad) => {
      if (x < 125 || x > Z.w - 125 || y < 125 || y > Z.h - 125) return false;
      if (Z.arenaBounds && x > Z.arenaBounds.x0 + 40 && x < Z.arenaBounds.x1 - 40 && y > Z.arenaBounds.y0 + 40 && y < Z.arenaBounds.y1 - 40) return false;
      if (Z.bonfire && Math.hypot(x - Z.bonfire.x, y - Z.bonfire.y) < 130) return false;
      if (Z.shrine && Math.hypot(x - Z.shrine.x, y - Z.shrine.y) < 120) return false;
      for (const rd of (Z.roads || [])) if (x > rd.x - pad && x < rd.x + rd.w + pad && y > rd.y - pad && y < rd.y + rd.h + pad) return false;
      for (const w of (Z.walls || [])) if (x > w.x - pad && x < w.x + w.w + pad && y > w.y - pad && y < w.y + w.h + pad) return false;
      for (const ex of (Z.exits || [])) if (Math.hypot(x - ex.x, y - ex.y) < 120) return false;
      for (const pr of Z.props) if (Math.hypot(x - pr.x, y - pr.y) < pad + (pr.r || 18)) return false;
      return true;
    };
    for (let k = 0; k < P.nT * 3 && Z.props.length < 130; k++) {
      const x = 130 + rnd() * (Z.w - 260), y = 130 + rnd() * (Z.h - 260);
      if (isClear(x, y, 42)) Z.props.push({ t: P.trees[(rnd() * P.trees.length) | 0], x: Math.round(x), y: Math.round(y), solid: true, r: 17 });
    }
    for (let k = 0; k < P.nV * 2 && Z.props.length < 180; k++) {
      const x = 115 + rnd() * (Z.w - 230), y = 115 + rnd() * (Z.h - 230);
      if (isClear(x, y, 22)) {
        const vt = P.veg[(rnd() * P.veg.length) | 0];
        Z.props.push({ t: vt, x: Math.round(x), y: Math.round(y), solid: vt === 'rock' || vt === 'tomb', r: vt === 'rock' ? 14 : 12 });
      }
    }
  }
})();

// Converte i dati di collisione delle zone illustrate da pixel immagine a pixel mondo
function convertCol(c, k) {
  const P = p => [p[0] * k, p[1] * k];
  c.outer = c.outer.map(P); c.polys = (c.polys || []).map(q => q.map(P));
  c.ell = c.ell.map(([x, y, rx, ry]) => { const n = 12, pts = []; for (let i = 0; i < n; i++) pts.push([(x + Math.cos(i / n * 6.2832) * rx) * k, (y + Math.sin(i / n * 6.2832) * ry) * k]); return pts; });
  const segs = []; for (const [r, pts] of c.caps) for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i][0] * k, pts[i][1] * k, pts[i + 1][0] * k, pts[i + 1][1] * k, r * k]);
  c.caps = segs; c.occ = c.occ.map(([b, poly, a]) => ({ b: b * k, poly: poly.map(P), a: a == null ? 1 : a }));
}
convertCol(WORLD_ZONES.santuario.col, HUB_K);
for (const id of ['tut_1', 'foresta_1', 'foresta_2', 'foresta_3', 'tut_2', 'tut_3']) convertCol(WORLD_ZONES[id].col, TUT_K);

const WORLD_LINKS = [
  { a: 'tut_1', b: 'foresta_1' },
  { a: 'foresta_1', b: 'foresta_2' },
  { a: 'foresta_2', b: 'foresta_3' },
  { a: 'foresta_3', b: 'tut_2' },
  { a: 'tut_2', b: 'tut_3' },
  { a: 'tut_3', b: 'santuario', reqBossKey: 'tut_boss' },
  { a: 'santuario', b: 'villaggio', demoLocked: true },
  { a: 'villaggio', b: 'foresta' },
  { a: 'foresta', b: 'cratere' },
  { a: 'foresta', b: 'palude', shortcutId: 'sc_ponte_cenere' },
  { a: 'santuario', b: 'palude', demoLocked: true },
  { a: 'palude', b: 'torre' },
  { a: 'palude', b: 'giardino' },
  { a: 'giardino', b: 'gola' },
  { a: 'villaggio', b: 'catacombe', shortcutId: 'sc_borgo_cat' },
  { a: 'santuario', b: 'catacombe', shortcutId: 'sc_cripta_alta', demoLocked: true },
  { a: 'catacombe', b: 'gola' },
  { a: 'santuario', b: 'gola', shortcutId: 'sc_cripta', demoLocked: true },
  { a: 'cratere', b: 'gola', reqBossKey: 'rabbia' },
  { a: 'torre', b: 'gola', reqBossKey: 'paura' },
  { a: 'gola', b: 'monte' },
  { a: 'giardino', b: 'tesoro' },
  { a: 'santuario', b: 'bastione', reqBosses: 4, demoLocked: true },
  { a: 'bastione', b: 'cattedrale' }
];

// Aree: più stanze possono appartenere alla stessa area. Il grande titolo (stile Dark Souls) compare solo quando si entra in un'area DIVERSA.
// Per cambiare il nome di un'area basta modificare qui.
const AREAS = {
  tut_1: { id: 'sentiero', name: 'Sentiero dei Risvegliati' },
  tut_2: { id: 'sentiero', name: 'Sentiero dei Risvegliati' },
  tut_3: { id: 'sentiero', name: 'Sentiero dei Risvegliati' },
  // il Bosco Spoglio fa parte dello stesso sentiero: passando da una stanza all'altra il titolo grande non riappare
  foresta_1: { id: 'sentiero', name: 'Sentiero dei Risvegliati' },
  foresta_2: { id: 'sentiero', name: 'Sentiero dei Risvegliati' },
  foresta_3: { id: 'sentiero', name: 'Sentiero dei Risvegliati' }
};
function areaOf(zoneId) { return AREAS[zoneId] || { id: zoneId, name: (WORLD_ZONES[zoneId] || {}).name || zoneId }; }
window.areaOf = areaOf;
