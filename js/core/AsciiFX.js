// Motore visivo ASCII Dark Fantasy ad alta densità:
// arte procedurale, biomi naturali stratificati, meteo atmosferico, cerchi rituali e VFX.
// Premendo [M] (o cliccando il badge in alto a destra) si attiva/disattiva istantaneamente.
class AsciiFX {
  static enabled = true;

  static ART = {
    soul: [
      '       .  *  .       ',
      '     *   /\\   *     ',
      '   .    /  \\    .   ',
      '  ---  < () >  ---  ',
      '   \'    \\  /    \'   ',
      '     *   \\/   *     ',
      '       \'  *  \'       '
    ],
    remembranceSoul: [
      '         .  ✦  .         ',
      '      *   \\ | /   *      ',
      '    .   .-=(*)=-.   .    ',
      '   /\\  /  / | \\  \\  /\\   ',
      '  /  \\/  | (O) |  \\/  \\  ',
      ' <====   |  ✦  |   ====> ',
      '  \\  /\\  | (_) |  /\\  /  ',
      '   \\/  \\  \\ | /  /  \\/   ',
      '    \'   \'-=(*)=-\'   \'    ',
      '      *   / | \\   *      ',
      '         \'  ·  \'         '
    ],
    rabbia: [
      '  |\\             /|  ',
      '  | \\  /\\   /\\  / |  ',
      '  \\  \\/  \\_/  \\/  /  ',
      '   \\  (><)   (><)/   ',
      '    |   /\\   /\\  |   ',
      '    \\  \\VVVVVVV/ /   ',
      '     `--~~~~~~~--\'   '
    ],
    paura: [
      '   . ~ . ~ . ~ . ~   ',
      '  (   .---------.   )',
      ' (   /   .---.   \\  )',
      '(   |   (  @  )   |  )',
      ' (   \\   \'---\'   /  )',
      '  (   \'---------\'   )',
      '   \' ~ \' ~ \' ~ \' ~   '
    ],
    invidia: [
      '    .-------------.   ',
      '   /   /\\     /\\   \\  ',
      '  |   (o )   ( o)   | ',
      '  |    \\/  |  \\/    | ',
      '   \\    .--+--.    /  ',
      '    \\   \\_____/   /   ',
      '     \'--/-----\\--\'    '
    ],
    avidita: [
      '    .---.   .---.     ',
      '   /  $  \\_/  $  \\    ',
      '  |  [=========]  |   ',
      '  |   \\  \\_/  /   |   ',
      '   \\   \'=====\'   /    ',
      '    `--_______--\'     '
    ],
    final_dark: [
      '  |\\   |\\   /|   /|  ',
      '  | \\__| \\_/ |__/ |  ',
      '  \\   [  X   X  ] /  ',
      '   \\    \\  _  /  /   ',
      '    |  --\\___/--|    ',
      '   /___/#######\\___\\ '
    ],
    final_light: [
      '     \\    |    /     ',
      '  --===(  *  )===--  ',
      '   /  .-.\'|\'.-.  \\   ',
      '  /__/  ( O )  \\__\\  ',
      '     \\  \'---\'  /     ',
      '      \\   |   /      '
    ],
    final_balance: [
      '       .---.         ',
      '    .-/  *  \\-.      ',
      '   / (  ( )  ) \\     ',
      '  |   \\  |  /   |    ',
      '   \\   \'---\'   /     ',
      '    \'-._   _.-\'      '
    ],
    pure: [
      '     \\  |  /     ',
      '   -- * O * --   ',
      '    .\' /|\\ \'.    ',
      '   /  / | \\  \\   ',
      '  \'--\'  \'  \'--\'  '
    ],
    dark: [
      '   ,   .---.   ,   ',
      '  /|  / X X \\  |\\  ',
      '  \\ \\ |  ^  | / /  ',
      '   `-\\\\\\___///-\'   ',
      '     ~~~###~~~     '
    ],
    skull: [
      '     .-------.     ',
      '    /  x   x  \\    ',
      '   |     ^     |   ',
      '    \\  |_|_|  /    ',
      '   --\\-------/--   ',
      '      /|   |\\      '
    ]
  };

  static PROPS = {
    deadTree: {
      lines: [
        '   \\ | /  .  ',
        '  --\\|/--/   ',
        '  \\  |  /    ',
        '   \\ | /     ',
        '    |||      ',
        '   /|||\\     ',
        '  //|||\\\\    '
      ],
      size: 13, sway: 1.4
    },
    willow: {
      lines: [
        '  .~*~*~*~.  ',
        ' /|||||||||\\ ',
        '|;:||;:||;:||',
        '|,\'||,\'||,\'||',
        '   || ||     ',
        '  /|| ||\\    ',
        ' ~~^^~^^~~   '
      ],
      size: 13, sway: 2.2
    },
    pillar: {
      lines: [
        '  [===]  ',
        '  |###|  ',
        '  |#|#|  ',
        '  |###|  ',
        ' /|#|#|\\ ',
        '==+===+=='
      ],
      size: 12, sway: 0
    },
    crystal: {
      lines: [
        '    /\\    ',
        '   /  \\   ',
        '  /|  |\\  ',
        ' / |()| \\ ',
        ' \\_|__|_/ ',
        '  /____\\  '
      ],
      size: 13, sway: 0.4
    },
    tomb: {
      lines: [
        '  .---.  ',
        ' /  +  \\ ',
        ' | -|- | ',
        ' | .:. | ',
        '_|_____|_'
      ],
      size: 12, sway: 0
    },
    corpse: {
      lines: [
        '  .--.   ',
        ' / xx \\  ',
        '/  /|  \\ ',
        '   / \\   '
      ],
      size: 12, sway: 0.2
    },
    brazier: {
      lines: [
        '  ( ^ )  ',
        '  \\***/  ',
        '  [===]  ',
        '   |#|   ',
        '  /___\\  '
      ],
      size: 13, flame: true
    },
    thorns: {
      lines: [
        ' ,\\/\\/\\/, ',
        '/\\/\\/\\/\\/\\',
        '\\,`,~.`.,/'
      ],
      size: 12, sway: 0.8
    },
    loreStone: {
      lines: [
        '   /\\   ',
        '  /::\\  ',
        ' | ** | ',
        ' | :: | ',
        '_|____|_'
      ],
      size: 13, glow: true
    },
    bonfire: {
      lines: [
        '    |    ',
        '   -+*+- ',
        '  ( ^*^ )',
        '  /|###|\\',
        ' ~~~~~~~~'
      ],
      size: 14, flame: true
    },
    chest: {
      lines: [
        ' .-----. ',
        ' |==o==| ',
        ' |_____| '
      ],
      size: 13, glow: true
    },
    chestOpen: {
      lines: [
        ' /-----\\ ',
        ' |     | ',
        ' |_____| '
      ],
      size: 13
    }
  };

  static BIOMES = {
    hub: {
      name: 'Santuario dell\'Anima Spezzata',
      floorA: '#13162b', floorB: '#181c36', wall: '#080812',
      glyphColor: '#7e57c2', accent: '#b388ff',
      ground: ['.', ',', '\'', '`', '+', ':', '~', '°', '░'],
      weather: ['.', '*', '+', '·'], weatherColor: '#b388ff', weatherVy: 18, weatherVx: 6
    },
    rabbia: {
      name: 'Foresta di Cenere e Braci',
      floorA: '#1c0b0b', floorB: '#240e0e', wall: '#100404',
      glyphColor: '#ff5722', accent: '#ff8a65',
      ground: ['^', '~', '.', ',', '`', '*', '!', '░', '_'],
      weather: ['^', '*', '.', '°', '\''], weatherColor: '#ff7043', weatherVy: -36, weatherVx: 14
    },
    paura: {
      name: 'Palude Muta dei Salici',
      floorA: '#0e0b1f', floorB: '#131029', wall: '#060410',
      glyphColor: '#9575cd', accent: '#b39ddb',
      ground: ['~', ':', '.', ',', ';', 'o', '≈', '▒', '?'],
      weather: ['~', '.', '·', '░'], weatherColor: '#b39ddb', weatherVy: 10, weatherVx: -22
    },
    invidia: {
      name: 'Gola di Cristallo e Rovi',
      floorA: '#091b12', floorB: '#0d2318', wall: '#040e09',
      glyphColor: '#4caf50', accent: '#81c784',
      ground: ['/', '\\', '|', '+', '.', ',', '◇', '▒', '='],
      weather: ['/', '\\', '*', '·', '◇'], weatherColor: '#81c784', weatherVy: 28, weatherVx: -8
    },
    avidita: {
      name: 'Volta d\'Oro Sommersa',
      floorA: '#1d1608', floorB: '#261d0b', wall: '#0e0a04',
      glyphColor: '#f9a825', accent: '#ffd54f',
      ground: ['$', '*', '+', '.', '°', '▒', '=', '#'],
      weather: ['*', '°', '$', '·'], weatherColor: '#ffd54f', weatherVy: 18, weatherVx: 6
    },
    final_dark: {
      name: 'Navata dell\'Abisso',
      floorA: '#14051f', floorB: '#1b0729', wall: '#07020d',
      glyphColor: '#ab47bc', accent: '#ff1744',
      ground: ['#', '%', '~', '.', 'X', '!', '▓', ':'],
      weather: ['#', '*', '!', '~'], weatherColor: '#e040fb', weatherVy: -24, weatherVx: 8
    },
    final_light: {
      name: 'Giardino d\'Oro Spezzato',
      floorA: '#1d180a', floorB: '#251e0d', wall: '#0d0a04',
      glyphColor: '#ffd54f', accent: '#fff59d',
      ground: ['+', '*', '.', '\'', '°', 'o', '░', '-'],
      weather: ['+', '*', '°', '·'], weatherColor: '#fff59d', weatherVy: 16, weatherVx: 10
    },
    final_balance: {
      name: 'Soglia del Crepuscolo',
      floorA: '#12171c', floorB: '#181f26', wall: '#080b0e',
      glyphColor: '#90a4ae', accent: '#cfd8dc',
      ground: ['~', '+', '-', ':', '.', '*', '▒', '°'],
      weather: ['~', '*', '+', '.'], weatherColor: '#cfd8dc', weatherVy: 14, weatherVx: -10
    }
  };

  static art(r, key, cx, cy, o = {}) {
    if (!AsciiFX.enabled) return;
    const lines = AsciiFX.ART[key];
    if (!lines) return;
    const size = o.size || 15, lh = o.lh || size * 1.18, t = o.t || 0;
    const y0 = cy - ((lines.length - 1) * lh) / 2;
    lines.forEach((line, idx) => {
      const wave = o.wave ? Math.sin(t * 3 + idx * 0.8) * o.wave : 0;
      r.text(line, cx + wave, y0 + idx * lh, {
        size, align: 'center', baseline: 'middle',
        color: o.color || '#d8b4ff', alpha: o.alpha ?? 0.9,
        glow: o.glow, blur: o.blur || 12, bold: o.bold
      });
    });
  }

  static prop(r, type, x, y, t, color, opts = {}) {
    if (!AsciiFX.enabled) return;
    const def = AsciiFX.PROPS[type];
    if (!def) return;
    const size = opts.size || def.size, lh = size * 1.05;
    r.ellipse(x, y + 6, size * 1.8, size * 0.55, '#000', 0.45);
    const lines = def.lines;
    lines.forEach((line, idx) => {
      let text = line, col = color, gl = opts.glow ? color : null;
      const depth = (lines.length - 1 - idx) / Math.max(1, lines.length - 1);
      let dx = def.sway ? Math.sin(t * 1.7 + x * 0.05 + idx * 0.4) * def.sway * depth : 0;
      if (def.flame && idx <= 1) {
        const f = Math.floor(t * 9 + x) % 3;
        text = idx === 0 ? ['  ( ^ )  ', '  ( * )  ', '   (^)   '][f] : ['  \\*+*/  ', '  \\~*~/  ', '  \\***/  '][f];
        col = '#ffb74d'; gl = '#ff5722'; dx += Math.sin(t * 14 + idx) * 1.2;
      }
      if (def.glow && (idx === 1 || idx === 2)) { col = '#ffd54f'; gl = '#ffd54f'; }
      r.text(text, x + dx, y - (lines.length - 1 - idx) * lh, {
        size, align: 'center', baseline: 'middle',
        color: col, alpha: opts.alpha ?? 0.88, glow: gl, blur: 8, bold: def.flame && idx === 0
      });
    });
  }

  static box(r, x, y, w, h, color = '#9c6ade', alpha = 0.7, title = '') {
    if (!AsciiFX.enabled) return;
    const g = r.g; g.save(); g.font = '13px monospace';
    const cw = g.measureText('-').width || 7.8; g.restore();
    const cols = Math.max(4, Math.round(w / cw));
    const bar = '+' + '-'.repeat(cols - 2) + '+';
    r.text(bar, x, y + 6, { size: 13, color, alpha, glow: color, blur: 6 });
    r.text(bar, x, y + h - 4, { size: 13, color, alpha, glow: color, blur: 6 });
    for (let py = y + 20; py < y + h - 10; py += 16) {
      r.text('|', x, py, { size: 13, color, alpha });
      r.text('|', x + (cols - 1) * cw, py, { size: 13, color, alpha });
    }
    if (title) r.text(`[ ${title} ]`, x + w / 2, y + 6, { size: 12, align: 'center', color: '#ffd54f', alpha: Math.min(1, alpha + 0.2), bold: true });
  }

  static ritualCircle(r, x, y, rad, t, color, chs = ['*', '+', '·', '~', 'o']) {
    if (!AsciiFX.enabled) return;
    const n1 = 16, n2 = 10;
    for (let k = 0; k < n1; k++) {
      const a = t * 0.65 + (k / n1) * Math.PI * 2;
      r.text(chs[k % chs.length], x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.62, {
        size: 12, align: 'center', baseline: 'middle', color, alpha: 0.45, glow: color, blur: 6
      });
    }
    for (let k = 0; k < n2; k++) {
      const a = -t * 1.1 + (k / n2) * Math.PI * 2;
      r.text(chs[(k + 2) % chs.length], x + Math.cos(a) * rad * 0.56, y + Math.sin(a) * rad * 0.35, {
        size: 11, align: 'center', baseline: 'middle', color, alpha: 0.55
      });
    }
  }

  static denseFloor(r, t, key, bounds, cam = { x: 0, y: 0 }) {
    if (!AsciiFX.enabled) return;
    const B = AsciiFX.BIOMES[key] || AsciiFX.BIOMES.hub;
    const chs = B.ground;
    const xStart = Math.max(bounds.x0 + 14, Math.floor((cam.x - 20) / 32) * 32 + 14);
    const xEnd = Math.min(bounds.x1, cam.x + U.W + 32);
    const yStart = Math.max(bounds.y0 + 14, Math.floor((cam.y - 20) / 28) * 28 + 14);
    const yEnd = Math.min(bounds.y1, cam.y + U.H + 28);
    for (let gy = yStart; gy < yEnd; gy += 28) {
      for (let gx = xStart; gx < xEnd; gx += 32) {
        const h = ((gx * 73 + gy * 139) >>> 0) % 23;
        if (h > 14) continue;
        const jx = ((h * 11) % 14) - 7, jy = ((h * 7) % 10) - 5;
        const baseCh = chs[h % chs.length];
        const anim = (baseCh === '~' || baseCh === '^' || baseCh === '≈' || baseCh === '*');
        const ch = chs[(h + Math.floor(t * (anim ? 2.5 : 0.2))) % chs.length];
        const a = 0.14 + 0.12 * Math.sin(t * 1.8 + gx * 0.04 + gy * 0.03);
        r.text(ch, gx + jx, gy + jy, {
          size: h % 3 === 0 ? 13 : 11, align: 'center', baseline: 'middle',
          color: h % 7 === 0 ? B.accent : B.glyphColor, alpha: a
        });
      }
    }
  }

  static weather(r, t, key) {
    if (!AsciiFX.enabled) return;
    const B = AsciiFX.BIOMES[key] || AsciiFX.BIOMES.hub;
    const chs = B.weather;
    for (let k = 0; k < 38; k++) {
      const px = ((k * 197 + t * B.weatherVx * (0.7 + (k % 3) * 0.35) + Math.sin(t * 1.5 + k) * 16) % U.W + U.W) % U.W;
      const py = ((k * 113 + t * B.weatherVy * (0.7 + (k % 4) * 0.25)) % U.H + U.H) % U.H;
      r.text(chs[k % chs.length], px, py, {
        size: 11 + (k % 3) * 2, align: 'center', baseline: 'middle',
        color: B.weatherColor, alpha: 0.22 + 0.16 * Math.sin(t * 2.5 + k)
      });
    }
  }

  static soulEdges(r, t, soul) {
    if (!AsciiFX.enabled) return;
    const c = soul.c;
    const darkChars = ['#', '%', '&', '?', '!', '~'];
    const lightChars = ['+', '*', '.', '\'', '°'];
    const count = 22;
    for (let k = 0; k < count; k++) {
      const side = k % 4;
      const seed = (k * 97 + Math.floor(t * (c > 0.5 ? 6 : 2))) % 100;
      const ch = c > 0.55 ? darkChars[seed % darkChars.length] : lightChars[seed % lightChars.length];
      let x = 16, y = 16;
      if (side === 0) { x = ((k * 137) % (U.W - 40)) + 20; y = 12 + (seed % 12); }
      else if (side === 1) { x = ((k * 137) % (U.W - 40)) + 20; y = U.H - 12 - (seed % 12); }
      else if (side === 2) { x = 12 + (seed % 12); y = ((k * 89) % (U.H - 60)) + 30; }
      else { x = U.W - 12 - (seed % 12); y = ((k * 89) % (U.H - 60)) + 30; }
      const jitter = c > 0.6 ? Math.sin(t * 25 + k) * 2 : Math.sin(t * 2 + k) * 3;
      r.text(ch, x + jitter, y, {
        size: 12, align: 'center', baseline: 'middle',
        color: soul.glow, alpha: 0.2 + 0.15 * Math.abs(Math.sin(t * 2 + k))
      });
    }
  }

  static titleBackdrop(r, t) {
    if (!AsciiFX.enabled) return;
    const glyphs = ['.', '*', '+', ':', '~', '^', '°'];
    for (let k = 0; k < 65; k++) {
      const x = (k * 173 + Math.sin(t * 0.7 + k) * 18) % U.W;
      const y = (k * 97 + t * (12 + (k % 4) * 6)) % U.H;
      const ch = glyphs[k % glyphs.length];
      r.text(ch, x, y, {
        size: 12 + (k % 3) * 2, align: 'center',
        color: k % 5 === 0 ? '#ffd54f' : '#b388ff',
        alpha: 0.25 + 0.2 * Math.sin(t * 2 + k),
        glow: k % 5 === 0 ? '#ffd54f' : null, blur: 6
      });
    }
    const ring = '* . + ~ o . * + : . ~ *';
    for (let k = 0; k < 24; k++) {
      const a = t * 0.25 + (k / 24) * Math.PI * 2;
      const rx = 480 + Math.cos(a) * 330, ry = 270 + Math.sin(a) * 195;
      r.text(ring[k % ring.length], rx, ry, {
        size: 16, align: 'center', baseline: 'middle',
        color: '#9c6ade', alpha: 0.35, glow: '#b388ff', blur: 8
      });
    }
  }

  static telegraphLine(r, x0, y0, x1, y1, color, t) {
    if (!AsciiFX.enabled) return;
    const p0 = r.toScreen(x0, y0), p1 = r.toScreen(x1, y1);
    const steps = 16;
    for (let k = 1; k < steps; k++) {
      const u = k / steps, x = p0.x + (p1.x - p0.x) * u, y = p0.y + (p1.y - p0.y) * u;
      const ch = k === steps - 1 ? '>' : (k % 2 ? '-' : '·');
      r.text(ch, x, y, { size: 13, align: 'center', baseline: 'middle', color, alpha: 0.45 + 0.4 * Math.sin(t * 24 + k), glow: color, blur: 6 });
    }
  }

  static groundWarning(r, x, y, rad, prog, color) {
    if (!AsciiFX.enabled) return;
    const p = r.toScreen(x, y);
    const chs = ['!', '~', '^', '*'];
    for (let k = 0; k < 10; k++) {
      const a = prog * 4 + (k / 10) * Math.PI * 2;
      r.text(chs[k % chs.length], p.x + Math.cos(a) * rad, p.y + Math.sin(a) * rad * 0.75, {
        size: 13, align: 'center', baseline: 'middle', color, alpha: 0.5 + 0.4 * prog, glow: color, blur: 6
      });
    }
    r.text('(!)', p.x, p.y, { size: 15, align: 'center', baseline: 'middle', color: '#fff', alpha: 0.7 + 0.3 * prog, bold: true });
  }

  static medievalMap(r, game, curId, selId, t) {
    const g = r.g;
    r.rect(0, 0, U.W, U.H, '#07040c', 0.82);
    const mapImage = Assets.img('map_regno');
    if (mapImage) {
      const mapH = 856 * mapImage.height / mapImage.width;
      const mapY0 = (U.H - mapH) / 2;
      g.save();
      g.fillStyle = '#08070a'; g.fillRect(52, 0, 856, U.H);
      g.drawImage(mapImage, 52, mapY0, 856, mapH);
      g.fillStyle = 'rgba(5,3,7,0.12)'; g.fillRect(52, 0, 856, U.H);
      g.strokeStyle = '#d7b76b'; g.lineWidth = 2; g.strokeRect(52, 2, 856, 536);
      g.restore();

      const palazzoIds = typeof PALAZZO_ZONE_IDS !== 'undefined' ? PALAZZO_ZONE_IDS : [];
      const landmarks = [
        [0.16, 0.21, ['tut_1']],
        [0.19, 0.29, ['foresta_1', 'foresta_2', 'foresta_3', 'tut_2', 'tut_3']],
        [0.37, 0.19, [...palazzoIds, 'giardino']],
        [0.42, 0.39, ['santuario']],
        [0.42, 0.56, ['bastione']],
        [0.60, 0.29, ['cattedrale']],
        [0.80, 0.28, ['foresta', 'cratere']],
        [0.17, 0.37, ['villaggio']],
        [0.12, 0.48, ['gola']],
        [0.66, 0.49, ['palude']],
        [0.82, 0.54, ['tesoro']],
        [0.15, 0.65, ['torre']],
        [0.40, 0.76, ['catacombe']],
        [0.52, 0.87, ['monte']],
        [0.69, 0.74, []]
      ];
      for (const [u, v, zlist] of landmarks) {
        const dx = 52 + u * 856, dy = mapY0 + v * mapH;
        const active = zlist.indexOf(curId) >= 0;
        if (active) {
          const pulse = 11 + Math.sin(t * 6) * 2.5;
          r.circle(dx, dy, pulse, '#ffab00', 0.34, 14);
          r.circle(dx, dy, 6.2, '#fff59d', 0.98, 10);
          g.save(); g.strokeStyle = '#ff6d00'; g.lineWidth = 2; g.beginPath(); g.arc(dx, dy, 6.5, 0, Math.PI * 2); g.stroke(); g.restore();
        } else {
          r.circle(dx, dy, 4.2, '#1c140f', 0.88);
          g.save(); g.strokeStyle = '#c8a65d'; g.lineWidth = 1.4; g.beginPath(); g.arc(dx, dy, 4.2, 0, Math.PI * 2); g.stroke(); g.restore();
        }
      }
    } else {
      g.save();
      const gr = g.createRadialGradient(480, 270, 80, 480, 270, 460);
      gr.addColorStop(0, '#ead8b8'); gr.addColorStop(0.75, '#d2b78a'); gr.addColorStop(1, '#9e7f52');
      g.fillStyle = gr; g.fillRect(46, 26, 868, 488);
      g.strokeStyle = '#3b2412'; g.lineWidth = 4; g.strokeRect(52, 32, 856, 476);
      g.restore();
    }

    const glassMap = typeof PALAZZO_ZONE_IDS !== 'undefined' && PALAZZO_ZONE_IDS.indexOf(curId) >= 0;
    const mapIds = glassMap
      ? ['santuario', ...PALAZZO_ZONE_IDS]
      : Object.keys(WORLD_ZONES).filter(id => !PALAZZO_ZONE_IDS || PALAZZO_ZONE_IDS.indexOf(id) < 0);
    const pos = id => {
      const [x, y] = glassMap && PALAZZO_MAP_POSITIONS[id]
        ? PALAZZO_MAP_POSITIONS[id]
        : [WORLD_ZONES[id].mapX, WORLD_ZONES[id].mapY];
      return AsciiFX.mapPoint(x, y);
    };

    // Collegamenti tra regioni
    const visited = game.visited || new Set(['santuario']);
    const shortcuts = game.shortcuts || new Set();
    const defeated = game.defeated || new Set();
    const bossCount = ['rabbia', 'paura', 'invidia', 'avidita'].filter(k => defeated.has(k)).length;

    for (const lk of WORLD_LINKS) {
      if (mapIds.indexOf(lk.a) < 0 || mapIds.indexOf(lk.b) < 0) continue;
      const A = WORLD_ZONES[lk.a], B = WORLD_ZONES[lk.b];
      if (!A || !B) continue;
      const bothKnown = visited.has(lk.a) || visited.has(lk.b);
      if (!bothKnown) continue;
      let locked = false;
      if (window.DEMO_MODE && lk.demoLocked) locked = true;
      if (lk.shortcutId && !shortcuts.has(lk.shortcutId)) locked = true;
      if (lk.reqBosses && bossCount < lk.reqBosses) locked = true;
      if (lk.reqBossKey && !defeated.has(lk.reqBossKey)) locked = true;
      // In modalità Demo nasconde il collegamento unused verso il Borgo di Oakhaven dal Santuario
      if (window.DEMO_MODE && ((lk.a === 'santuario' && lk.b === 'villaggio') || (lk.a === 'villaggio' && lk.b === 'santuario'))) continue;
      g.save();
      g.strokeStyle = locked ? '#ff5c55' : (lk.shortcutId ? '#8de2b5' : '#ffe08a');
      g.lineWidth = locked ? 2 : 3;
      g.shadowColor = '#1a0806'; g.shadowBlur = 4;
      if (locked) g.setLineDash([6, 5]);
      const a = pos(lk.a), b = pos(lk.b);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      g.restore();
      if (locked) {
        r.text('[X]', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { size: 11, align: 'center', baseline: 'middle', color: '#ff9a8f', bold: true });
      }
    }

    // Nodi delle regioni
    const lit = game.litBonfires || new Set(['santuario']);
    const bs = game.bloodstain;
    const biomeTint = { hub: '#efe0be', villaggio: '#e8d7b7', rabbia: '#f0cfc5', paura: '#dfd6ec', invidia: '#d4e6d2', avidita: '#f3e3b4', giardino: '#dce8da', catacombe: '#d6d2cc', bastione: '#dcd9d2', final_balance: '#e2dff0' };
    for (const id of mapIds) {
      const Z = WORLD_ZONES[id];
      const [mapX, mapY] = pos(id);
      const known = visited.has(id);
      const isCur = id === curId, isSel = id === selId;
      const bossDone = Z.bossKey && defeated.has(Z.bossKey === 'final' ? 'final' : Z.bossKey);
      if (isCur) {
        const pulse = 23 + Math.sin(t * 5) * 3;
        r.arc(mapX, mapY, pulse, 0, Math.PI * 2, '#9e1c1c', 0.85);
      }
      if (isSel) r.arc(mapX, mapY, 27, 0, Math.PI * 2, '#2b1608', 0.65);

      const markerR = known ? 17 : isSel ? 13 : 7;
      r.circle(mapX, mapY, markerR, known ? (biomeTint[Z.biome] || '#f3e5c8') : '#45362d', 0.96);
      g.save(); g.strokeStyle = isCur ? '#ff5247' : '#f2d89a'; g.lineWidth = isCur ? 3 : 2;
      g.beginPath(); g.arc(mapX, mapY, markerR, 0, 7); g.stroke(); g.restore();

      if (known || isSel) {
        r.text(known ? Z.mapIcon : '?', mapX, mapY, { size: 13, align: 'center', baseline: 'middle', color: known ? '#201711' : '#f2ddad', bold: true });
        const label = known ? (Z.mapLabel || Z.name) : 'Terra Ignota';
        g.save(); g.font = `bold ${glassMap ? 9 : 10}px monospace`;
        const labelW = Math.min(150, g.measureText(label).width + 8);
        g.restore();
        r.rect(mapX - labelW / 2, mapY + 19, labelW, 13, '#100b0b', 0.78);
        r.text(label, mapX, mapY + 29, { size: glassMap ? 9 : 10, align: 'center', color: isCur ? '#ffb19a' : '#f4e7c9', bold: isCur || isSel });
      }

      if (known && lit.has(id)) r.text('*', mapX + 20, mapY - 12, { size: 15, align: 'center', color: '#c65102', bold: true });
      if (known && Z.bossKey) r.text(bossDone ? '†' : '⚔', mapX - 20, mapY - 12, { size: 12, align: 'center', color: bossDone ? '#2e6b3e' : '#8b1a1a', bold: true });
      if (bs && bs.zone === id && bs.amount > 0) r.text('✦', mapX, mapY - 22, { size: 13, align: 'center', color: '#7b1fa2', bold: true });
    }

    // Scheda informativa in basso sulla pergamena
    const infoZ = WORLD_ZONES[selId || curId];
    const infoKnown = visited.has(infoZ.id);
    const infoBoss = infoZ.bossKey ? (defeated.has(infoZ.bossKey === 'final' ? 'final' : infoZ.bossKey) ? 'Sconfitto †' : 'Attivo ⚔') : 'Nessuno';
    r.rect(76, 424, 808, 66, '#d8c098', 0.94);
    g.save(); g.strokeStyle = '#4a2b13'; g.lineWidth = 1.5; g.strokeRect(76, 424, 808, 66); g.restore();
    r.text(infoKnown ? `${infoZ.name} — ${infoZ.sub}` : 'Regione non ancora esplorata', 92, 442, { size: 13, color: '#2b1608', bold: true });
    if (infoKnown) r.text(`Boss: ${infoBoss}  ·  Falò: ${lit.has(infoZ.id) ? 'Acceso *' : 'Spento'}`, 868, 442, { size: 11, align: 'right', color: '#4a2b13', bold: true });
    r.wrap(infoKnown ? infoZ.mapDesc : 'Esplora i sentieri e le scorciatoie del regno per svelare questa terra.', 92, 460, 775, 15, { size: 11, color: '#4a2b13' });
    r.text('* Falò   ⚔ Boss   † Sconfitto   ✦ Essenze cadute   [X] Sigillo   [N / Tab / Esc] Chiudi', 480, 502, { size: 10, align: 'center', color: '#3b2412', bold: true });
  }

  static mapPoint(x, y) {
    if (!Assets.img('map_regno')) return [x, y];
    return [52 + x * 856 / 960, (U.H - 856 * 1024 / 1536) / 2 + y * (856 * 1024 / 1536) / U.H];
  }
}

AsciiFX.Particles = class {
  constructor() { this.list = []; this.rings = []; this.layers = []; }
  spawn(x, y, vx, vy, ch, color, size = 14, life = 0.5, grav = 0) {
    if (!AsciiFX.enabled || this.list.length > 320) return;
    this.list.push({ x, y, vx, vy, ch, color, size, life, max: life, grav });
  }
  burst(x, y, n, chars, color, speed = 130, size = 15, life = 0.5, grav = 0) {
    if (!AsciiFX.enabled) return;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, sp = speed * (0.35 + Math.random() * 0.85);
      const ch = chars[k % chars.length];
      this.spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, ch, color, size, life * (0.7 + Math.random() * 0.6), grav);
    }
  }
  ring(x, y, maxR, chars, color, life = 0.45, count = 20) {
    if (!AsciiFX.enabled) return;
    this.rings.push({ x, y, maxR, chars, color, life, max: life, count });
  }
  slashArc(x, y, ang, radius, color, wide = false) {
    if (!AsciiFX.enabled) return;
    const chars = wide ? ['*', '#', '/', '-', '\\', '|', '+'] : ['/', '-', '\\', '|', '*', '+'];
    const steps = wide ? 6 : 4;
    for (let k = -steps; k <= steps; k++) {
      const a = ang + k * (wide ? 0.24 : 0.26);
      const px = x + Math.cos(a) * (radius * 0.84), py = y + Math.sin(a) * (radius * 0.84);
      const ch = chars[(k + steps) % chars.length];
      this.spawn(px, py, Math.cos(a) * 65, Math.sin(a) * 65, ch, color, wide ? 19 : 17, wide ? 0.28 : 0.22, 0);
    }
  }
  popup(x, y, txt, color = '#fff', size = 14) {
    if (!AsciiFX.enabled) return;
    this.spawn(x + (Math.random() - 0.5) * 14, y - 14, 0, -45, String(txt), color, size, 0.65, 0);
  }
  update(dt) {
    for (const L of this.layers) L.update(dt);
    for (const p of this.list) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.life -= dt; }
    this.list = this.list.filter(p => p.life > 0);
    for (const g of this.rings) g.life -= dt;
    this.rings = this.rings.filter(g => g.life > 0);
  }
  draw(r) {
    if (!AsciiFX.enabled) return;
    for (const L of this.layers) L.draw(r);
    for (const g of this.rings) {
      const u = 1 - g.life / g.max, rad = g.maxR * u, c = r.toScreen(g.x, g.y);
      const a = U.clamp(g.life / g.max, 0, 1);
      for (let k = 0; k < g.count; k++) {
        const ang = u * 2 + (k / g.count) * Math.PI * 2;
        r.text(g.chars[k % g.chars.length], c.x + Math.cos(ang) * rad, c.y + Math.sin(ang) * rad * 0.85, {
          size: 16, align: 'center', baseline: 'middle', color: g.color, alpha: a, glow: g.color, blur: 8, bold: true
        });
      }
    }
    for (const p of this.list) {
      const s = r.toScreen(p.x, p.y);
      const a = U.clamp(p.life / p.max, 0, 1);
      r.text(p.ch, s.x, s.y, {
        size: p.size, align: 'center', baseline: 'middle',
        color: p.color, alpha: a, glow: p.color, blur: 8, bold: true
      });
    }
  }
};

// Particelle ASCII ambientali per le zone illustrate. Ogni zona ha il suo PROFILO atmosferico (AsciiFX.ATMOS): invece di un mix casuale
// su tutto lo schermo, ogni effetto nasce dalla sua fonte (candele, torce, vetrate, altare, chioma, portale, cristallo) e segue il vento
// della zona, con i colori dell'illustrazione.
//  - wind: [vx, vy] vento della zona (le foglie ondeggiano insieme alla chioma del salice); torch: scintille '#' per ogni torcia (0 = nessuna)
//  - emit: elenco di emettitori { k: tipo, r: nascite al secondo, from: fonte, colors, ch, ... }
//    fonti: 'lights' (luci della zona di colore c, r è per ogni luce visibile) · 'region' (box = [x0,y0,x1,y1] in frazioni della zona)
//           'canopy' (dalla chioma rifiorita) · 'floor' (sotto la chioma) · 'shrine' (cristallo)
//    tipi: mote (pulviscolo) · beam (pulviscolo che scende da una luce) · ember (scintilla di candela) · rune (fili che salgono dall'altare)
//          mist (nebbia bassa) · ash (cenere) · leaf (foglia) · firefly · pollen · soul · orbit · sparkle · stream (verso to = [fx, fy])
AsciiFX.ATMOS = {
  // Cappella: interno chiuso, aria ferma. Pulviscolo freddo nella navata, polvere viola che scende dalle vetrate, scintille di candela e fili viola dall'altare.
  tut_1: { wind: [0, 0], torch: 0, emit: [
    { k: 'mote', r: 9, from: 'region', box: [0.2, 0.28, 0.8, 0.78], colors: ['#8e8ba8', '#a49cc6', '#7d7a99'], ch: ['·', '.', ','] },
    { k: 'beam', r: 3, from: 'lights', c: '#9c6bff', colors: ['#b79cff', '#a58af5'], ch: ['·', '.', ':'] },
    { k: 'ember', r: 1.6, from: 'lights', c: '#ff8a3d', colors: ['#ffb74d', '#ffd54f', '#ff9f43'], ch: ['·', '*', '°'] },
    { k: 'rune', r: 4, from: 'lights', c: '#a040ff', colors: ['#b388ff', '#9c6bff'], ch: ['·', '+', '°'] }
  ] },
  // Cortile all'aperto con il salice: vento da ovest verso est. Foglie del salice, lucciole, nebbia bassa blu-grigia, polvere fredda e luce calda nelle nicchie.
  tut_2: { wind: [14, 0], torch: 4, emit: [
    { k: 'leaf', r: 4, from: 'canopy', colors: ['#7ad65a', '#a6e86a', '#8fd97a', '#cfe596', '#3fb89c'], ch: ['~', '"', '`'] },
    { k: 'firefly', r: 2, from: 'floor', colors: ['#c8ff9a', '#a5ffd6', '#d4ff8a'], ch: ['·', '*', '+'] },
    { k: 'firefly', r: 1.4, from: 'region', box: [0.05, 0.3, 0.95, 0.9], colors: ['#c8ff9a', '#a5ffd6', '#d4ff8a'], ch: ['·', '*', '+'] },
    { k: 'mist', r: 1.5, from: 'region', box: [0.05, 0.5, 0.95, 0.92], colors: ['#7f93b8', '#8a9cc0'] },
    { k: 'mote', r: 3.5, from: 'region', box: [0, 0, 1, 1], colors: ['#8fa0b8', '#a8b4c8'], ch: ['·', '.', ','] },
    { k: 'mote', r: 3, from: 'lights', c: '#ffb060', colors: ['#e3c98a', '#f0d9a0'], ch: ['·', '.'] }
  ] },
  // Arena del Custode: cenere dalle rovine, polvere viola che scorre dalle porte verso il cerchio, nebbia violacea, un filo di luce blu dall'arco.
  tut_3: { wind: [6, 0], torch: 5, emit: [
    { k: 'stream', r: 4, from: 'lights', c: '#b050ff', to: [0.5, 0.53], colors: ['#b050ff', '#c58bff'], ch: ['·', '+', '°'] },
    { k: 'ash', r: 4, from: 'region', box: [0.1, 0.18, 0.9, 0.5], colors: ['#a9a6b8', '#8f8ca3'], ch: [',', '.', "'", '`'] },
    { k: 'mist', r: 1.4, from: 'region', box: [0.08, 0.5, 0.92, 0.92], colors: ['#6b5a8a', '#7a6a9a'] },
    { k: 'mote', r: 3, from: 'region', box: [0, 0, 1, 1], colors: ['#9a8fb8', '#b3a6d1'], ch: ['·', '.', ','] },
    { k: 'mote', r: 1.6, from: 'lights', c: '#4da6ff', colors: ['#7fc4ff', '#4da6ff'], ch: ['·', '.'] }
  ] },
  // Santuario: vegetazione rigogliosa + luce sacra oro/argento. Foglie dalle chiome, polline dorato, soffioni e scintille calde attorno all'Altare.
  santuario: { wind: [10, 0], torch: 6, emit: [
    { k: 'leaf', r: 4.5, from: 'canopy', colors: ['#3fae4a', '#7ad65a', '#2e8b3d', '#a6e86a', '#e8d97c'], ch: ['~', '"', '`'] },
    { k: 'pollen', r: 3.8, from: 'region', box: [0, 0, 1, 1], colors: ['#ffe082', '#fff4cc', '#f0dc9a'], ch: ['.', '·', ':'] },
    { k: 'pollen', r: 1.5, from: 'floor', colors: ['#ffe082', '#fff4cc'], ch: ['.', '·', ':'] },
    { k: 'fluff', r: 1.4, from: 'region', box: [0, 0, 1, 1], colors: ['#f4efe0', '#dce8f8'], ch: ['°', '˚', '*', 'o'] },
    { k: 'firefly', r: 2.2, from: 'region', box: [0, 0, 1, 1], colors: ['#ffe082', '#fff4cc', '#9be87a'], ch: ['·', '*', '+'] },
    { k: 'firefly', r: 1.4, from: 'floor', colors: ['#ffe082', '#fff4cc', '#9be87a'], ch: ['·', '*', '+'] },
    { k: 'soul', r: 3.5, from: 'region', box: [0, 0, 1, 1], colors: ['#ffe396', '#dce8f8', '#fff4cc'], ch: ['·', '.', '°', '˚'] },
    { k: 'soul', r: 3.2, from: 'shrine', colors: ['#ffd878', '#fff4cc', '#dce8f8'], ch: ['·', '.', '°', '˚'] },
    { k: 'orbit', r: 1.4, from: 'shrine', ch: ['+', 'x', '*', '◇', '✦'] },
    { k: 'sparkle', r: 1.6, from: 'shrine', colors: ['#ffd36e', '#fff0bd', '#dce8f8'], ch: ['✦', '+', '*'] },
    { k: 'mist', r: 0.7, from: 'region', box: [0, 0.35, 1, 0.95], colors: ['#d8c9a8'] }
  ] },
  // Bosco Spoglio — Ponte del Fiume Nero: foglie verdi dalle chiome rifiorite, nebbia che sale dal fiume, foglie secche dal bosco, scintille '#' dalle due torce, lucciole pallide sull'acqua.
  foresta_1: { wind: [8, 0], torch: 3, emit: [
    { k: 'leaf', r: 3.5, from: 'canopy', colors: ['#7ad65a', '#a6e86a', '#8fd97a', '#cfe596', '#3fb89c'], ch: ['~', '\"', '`'] },
    { k: 'firefly', r: 0.8, from: 'floor', colors: ['#c8ff9a', '#a5ffd6', '#d4ff8a'], ch: ['·', '*', '+'] },
    { k: 'mist', r: 2.2, from: 'region', box: [0.28, 0.2, 0.72, 0.98], colors: ['#7f93b8', '#8aa0c4'] },
    { k: 'mist', r: 1, from: 'region', box: [0, 0.5, 1, 0.95], colors: ['#6f82a8'] },
    { k: 'leaf', r: 3, from: 'region', box: [0, 0, 1, 0.55], colors: ['#b5651d', '#8d4e1b', '#c68642', '#9c5a2a'], ch: ['~', '\"', '`'] },
    { k: 'firefly', r: 1.6, from: 'region', box: [0.3, 0.25, 0.7, 0.95], colors: ['#a5d6ff', '#8fc4ff', '#c8e6ff'], ch: ['·', '*', '+'] },
    { k: 'mote', r: 3, from: 'region', box: [0, 0, 1, 1], colors: ['#8fa0b8', '#a8b4c8'], ch: ['·', '.', ','] },
    { k: 'mote', r: 3, from: 'lights', c: '#ff8a3d', colors: ['#e3c98a', '#f0d9a0'], ch: ['·', '.'] },
    { k: 'ember', r: 1.2, from: 'lights', c: '#ff8a3d', colors: ['#ffb74d', '#ffd54f', '#ff9f43'], ch: ['·', '*', '°'] }
  ] },
  // Bosco Spoglio — Crocevia delle Lanterne: luce calda delle lanterne tra la nebbia, spore verdi sul prato, lucciole sul ruscello, foglie secche.
  foresta_2: { wind: [10, 0], torch: 0, emit: [
    { k: 'leaf', r: 5, from: 'canopy', colors: ['#7ad65a', '#a6e86a', '#8fd97a', '#cfe596', '#3fb89c'], ch: ['~', '\"', '`'] },
    { k: 'firefly', r: 1.6, from: 'floor', colors: ['#c8ff9a', '#a5ffd6', '#d4ff8a'], ch: ['·', '*', '+'] },
    { k: 'firefly', r: 2.6, from: 'lights', c: '#ffb060', colors: ['#ffd98a', '#ffe9a8', '#ffc66b'], ch: ['·', '*', '+'] },
    { k: 'mote', r: 3.2, from: 'lights', c: '#ffb060', colors: ['#e3c98a', '#f0d9a0'], ch: ['·', '.'] },
    { k: 'ember', r: 0.9, from: 'lights', c: '#ffb060', colors: ['#ffd98a', '#ffb74d'], ch: ['·', '°'] },
    { k: 'pollen', r: 3, from: 'region', box: [0.15, 0.3, 0.9, 0.8], colors: ['#9be0a0', '#bff0a8', '#7fd1b0'], ch: ['.', '·', ':'] },
    { k: 'firefly', r: 1.8, from: 'region', box: [0.55, 0.75, 0.8, 0.95], colors: ['#a5ffd6', '#7ee8ff', '#d4ff8a'], ch: ['·', '*', '+'] },
    { k: 'leaf', r: 3, from: 'region', box: [0, 0, 1, 0.5], colors: ['#b5651d', '#8d4e1b', '#c68642', '#9c5a2a'], ch: ['~', '\"', '`'] },
    { k: 'mist', r: 1.8, from: 'region', box: [0, 0.45, 1, 0.98], colors: ['#6f86b0', '#7f93b8'] },
    { k: 'mote', r: 3, from: 'region', box: [0, 0, 1, 1], colors: ['#8fa0b8', '#a8b4c8'], ch: ['·', '.', ','] }
  ] },
  // Bosco Spoglio — Edicola del Sentiero: nebbia fitta a terra, polvere calda nella luce della candela e dalla porta dell'edicola, foglie secche.
  foresta_3: { wind: [8, 0], torch: 0, emit: [
    { k: 'leaf', r: 5, from: 'canopy', colors: ['#7ad65a', '#a6e86a', '#8fd97a', '#cfe596', '#3fb89c'], ch: ['~', '\"', '`'] },
    { k: 'firefly', r: 1.2, from: 'floor', colors: ['#c8ff9a', '#a5ffd6', '#d4ff8a'], ch: ['·', '*', '+'] },
    { k: 'mist', r: 2.6, from: 'region', box: [0, 0.4, 1, 0.8], colors: ['#7f93b8', '#8a9cc0'] },
    { k: 'mist', r: 1.2, from: 'region', box: [0, 0.75, 1, 1], colors: ['#6f82a8'] },
    { k: 'beam', r: 3.5, from: 'lights', c: '#ffb060', colors: ['#e3c98a', '#f0d9a0'], ch: ['·', '.', ':'] },
    { k: 'ember', r: 1.6, from: 'lights', c: '#ffb060', colors: ['#ffd98a', '#ffb74d', '#ff9f43'], ch: ['·', '*', '°'] },
    { k: 'leaf', r: 3.2, from: 'region', box: [0, 0, 1, 0.55], colors: ['#b5651d', '#8d4e1b', '#c68642', '#9c5a2a'], ch: ['~', '\"', '`'] },
    { k: 'firefly', r: 1, from: 'region', box: [0.05, 0.35, 0.95, 0.75], colors: ['#a5ffd6', '#c8ff9a'], ch: ['·', '*', '+'] },
    { k: 'mote', r: 3.2, from: 'region', box: [0, 0, 1, 1], colors: ['#8fa0b8', '#a8b4c8'], ch: ['·', '.', ','] }
  ] },
  _default: { wind: [8, 0], torch: 6, emit: [{ k: 'mote', r: 2, from: 'region', box: [0, 0, 1, 1], colors: ['#9a96b8'], ch: ['·', '.'] }] }
};

AsciiFX.Ambient = class {
  constructor(scene) {
    this.s = scene; this.list = []; this.surge = 0; this.t = 0;
    this.profile = AsciiFX.ATMOS[scene.zoneId] || AsciiFX.ATMOS._default;
    this.accs = this.profile.emit.map(() => 0); this.torchAcc = 0;
  }
  pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  inView(x, y, m = 60) { const c = this.s.cam; return x > c.x - m && x < c.x + U.W + m && y > c.y - m && y < c.y + U.H + m; }
  gust(x) { return 0.5 + 0.5 * Math.sin(this.t * 0.8 + x * 0.006); } // stessa raffica che fa ondeggiare la chioma del salice
  windX(x) { return this.profile.wind[0] * (0.45 + 0.9 * this.gust(x)); }
  canopiesInView() { return (this.s.canopies || []).filter(o => o.alive && o.visible()); }
  // punto di nascita di un emettitore (o null se la fonte non è in vista)
  anchor(e) {
    const s = this.s, c = s.cam, Z = s.Z, R = Math.random;
    if (e.from === 'lights') { const ls = (Z.lights || []).filter(L => L.c === e.c && this.inView(L.x, L.y, 40)); if (!ls.length) return null; const L = this.pick(ls); return { x: L.x, y: L.y, L }; }
    if (e.from === 'region') {
      const b = e.box, x0 = Math.max(b[0] * Z.w, c.x), x1 = Math.min(b[2] * Z.w, c.x + U.W), y0 = Math.max(b[1] * Z.h, c.y), y1 = Math.min(b[3] * Z.h, c.y + U.H);
      if (x1 <= x0 || y1 <= y0) return null; return { x: x0 + R() * (x1 - x0), y: y0 + R() * (y1 - y0) };
    }
    if (e.from === 'canopy' || e.from === 'floor') {
      const cs = this.canopiesInView(); if (!cs.length) return null; const cn = this.pick(cs);
      if (e.from === 'canopy') { const q = cn.randomPoint(); return { x: q.x, y: q.y }; }
      const b = cn.cfg.bounds, h = b[3] - b[1]; return { x: b[0] + (0.08 + R() * 0.84) * (b[2] - b[0]), y: b[3] - R() * h * 0.5 };
    }
    if (e.from === 'shrine') { const sh = s.shrine; if (!sh || !this.inView(sh.x, sh.y, 260)) return null; return { x: sh.x, y: sh.y, sh }; }
    return null;
  }
  make(e, A) {
    const s = this.s, R = Math.random, glow = s.game.soul.glow, awake = s.game.crystalAwake, Z = s.Z, pc = (a) => a[Math.floor(R() * a.length)];
    const shrineGlow = s.zoneId === 'santuario' && awake ? '#ffd36e' : glow;
    const ch = e.ch ? pc(e.ch) : '·', col = e.colors ? pc(e.colors) : glow, L = A.L;
    const P = { kind: e.k, x: A.x, y: A.y, vx: 0, vy: 0, wf: 0, sway: 6, ph: R() * 6.28, fq: 1 + R() * 1.5, alpha: 0.6, glow: false, size: 12, age: 0, rot: 0, vr: 0, ch, color: col, life: 5 };
    switch (e.k) {
      case 'mote': // pulviscolo sospeso: quasi fermo, appena mosso dall'aria
        if (L) { P.x = L.x + (R() - 0.5) * L.r * 1.2; P.y = L.y + (R() - 0.3) * L.r * 0.8; }
        Object.assign(P, { vx: (R() - 0.5) * 3, vy: (R() - 0.5) * 3 - 0.6, life: 9 + R() * 6, sway: 4, size: 12 + R() * 3, alpha: 0.38, wf: 0.35 }); break;
      case 'beam': // pulviscolo che scende lento nel fascio di luce
        Object.assign(P, { x: L.x + (R() - 0.5) * L.r * 0.7, y: L.y + R() * 14, vx: (R() - 0.5) * 3, vy: 6 + R() * 6, life: 6 + R() * 3, sway: 5, size: 12 + R() * 2, alpha: 0.5, glow: R() < 0.4 }); break;
      case 'ember': // scintilla di candela
        Object.assign(P, { x: L.x + (R() - 0.5) * 6, y: L.y - 4, vx: (R() - 0.5) * 8, vy: -(16 + R() * 18), life: 1.4 + R() * 1.2, sway: 6, size: 11 + R() * 3, alpha: 1, glow: true, wf: 0.3 }); break;
      case 'rune': // fili di luce che salgono dall'altare
        Object.assign(P, { x: L.x + (R() - 0.5) * 90, y: L.y + 20 + R() * 30, vx: (R() - 0.5) * 4, vy: -(10 + R() * 10), life: 3.2 + R() * 1.6, sway: 5, size: 13 + R() * 4, alpha: 0.8, glow: true }); break;
      case 'mist': // nebbia bassa che scorre col vento
        Object.assign(P, { ch: pc(['~ ~~ ~', '-~~-~', '_ ~ __', '~~-~~']), vx: 3 + R() * 5, vy: (R() - 0.5) * 2, wf: 0.6, life: 11 + R() * 5, sway: 4, size: 26 + R() * 8, alpha: 0.17 }); break;
      case 'ash': // cenere che cade piano
        Object.assign(P, { vx: 3 + R() * 5, vy: 13 + R() * 12, wf: 0.8, life: 8, sway: 12, size: 13, alpha: 0.5 }); break;
      case 'leaf': // foglia staccata dalla chioma, portata dal vento
        Object.assign(P, { vx: 4 + R() * 8, vy: 16 + R() * 18, wf: 1, life: 5 + R() * 3.5, sway: 22, fq: 1.2 + R() * 1.4, size: 14 + R() * 3, alpha: 0.85, rot: R() * 6.28, vr: (R() - 0.5) * 1.6 }); break;
      case 'fluff': // soffioni portati dal vento
        Object.assign(P, { vx: 5 + R() * 8, vy: -(6 + R() * 8), wf: 0.8, life: 6 + R() * 4, sway: 20, fq: 0.8 + R(), size: 14 + R() * 4, alpha: 0.75 }); break;
      case 'firefly':
        Object.assign(P, { vx: (R() - 0.5) * 8, vy: (R() - 0.5) * 8, wf: 0.15, life: 6 + R() * 5, sway: 20, fq: 0.7 + R() * 0.8, size: 18 + R() * 5, alpha: 1, glow: true }); break;
      case 'pollen':
        Object.assign(P, { vx: (R() - 0.5) * 6, vy: -(1 + R() * 4), wf: 0.5, life: 5 + R() * 5, sway: 12, size: 13 + R() * 4, alpha: 0.6, glow: R() < 0.4 }); break;
      case 'soul': { // polvere d'anima che sale piano (dal cristallo, o dall'aria del Santuario)
        const sh = A.sh; if (!sh) { Object.assign(P, { vx: (R() - 0.5) * 6, vy: -(4 + R() * 8), color: awake ? glow : col, life: 5 + R() * 4, sway: 9, size: 14 + R() * 5, alpha: 0.7, glow: R() < 0.4, wf: 0.3 }); break; }
        Object.assign(P, { x: sh.x + (R() - 0.5) * 120, y: sh.y + (R() - 0.2) * 50, color: awake ? shrineGlow : col, life: 4 + R() * 3.5, sway: 8, size: 14 + R() * 5, alpha: 0.8, glow: R() < 0.5 });
        P.vx = (P.x - sh.x) * 0.04; P.vy = -(6 + R() * 9); break; }
      case 'orbit': { // rune che orbitano il sigillo dell'altare
        const sh = A.sh; Object.assign(P, { orbit: { cx: sh.x, cy: sh.y - 6, rad: 110 + R() * 110, ang: R() * 6.28, w: (R() < 0.5 ? -1 : 1) * (0.25 + R() * 0.45) }, color: awake ? shrineGlow : '#6a5f8a', life: 3.5 + R() * 3, size: 16 + R() * 4, alpha: awake ? 0.95 : 0.5, glow: true }); break; }
      case 'sparkle': { const sh = A.sh; Object.assign(P, { x: sh.x + (R() - 0.5) * 160, y: sh.y - R() * 90, vy: -2, life: 1.6 + R() * 1.6, sway: 0, size: 15 + R() * 8, alpha: 1, glow: true }); break; }
      case 'stream': { // polvere che scorre da una porta verso il centro dell'arena
        const T = { x: e.to[0] * Z.w, y: e.to[1] * Z.h }, dx = T.x - L.x, dy = T.y - L.y, d = Math.hypot(dx, dy) || 1, sp = 10 + R() * 8;
        Object.assign(P, { x: L.x + (R() - 0.5) * 30, y: L.y + (R() - 0.5) * 20, vx: dx / d * sp, vy: dy / d * sp, life: Math.min(7, d / sp), sway: 8, size: 13 + R() * 3, alpha: 0.75, glow: true }); break; }
    }
    P.max = P.life; this.list.push(P);
  }
  update(dt) {
    if (!AsciiFX.enabled) return;
    this.t += dt; this.surge = Math.max(0, this.surge - dt);
    if (!this.s.particlesOn()) { this.list.length = 0; this.onT = 0; return; } // cristallo spento: aria vuota
    this.onT = (this.onT || 0) + dt;
    const bossOn = !!this.s.bossBattleActive;
    const k = Math.min(1, 0.25 + this.onT / 2.5) * (1 + this.surge * 2.2);
    const em = this.profile.emit;
    for (let i = 0; i < em.length; i++) {
      const e = em[i];
      if (bossOn && e.k === 'mist') { this.accs[i] = 0; continue; }
      let n = 1;
      if (e.from === 'lights') n = (this.s.Z.lights || []).filter(L => L.c === e.c && this.inView(L.x, L.y, 40)).length;
      this.accs[i] = Math.min(4, this.accs[i] + dt * e.r * n * k);
      let guard = 4;
      while (this.accs[i] >= 1 && guard--) { this.accs[i]--; if (this.list.length >= 340) continue; const A = this.anchor(e); if (A) this.make(e, A); }
    }
    // torce: flusso continuo di scintille con caratteri '#' (ogni torcia visibile)
    const torches = this.profile.torch ? (this.s.Z.lights || []).filter(L => L.c === '#ff8a3d' && this.inView(L.x, L.y, 60)) : [];
    this.torchAcc += dt * torches.length * this.profile.torch * Math.min(1, 0.25 + this.onT / 2.5);
    let guard = 8;
    while (this.torchAcc >= 1 && guard--) {
      this.torchAcc--; if (!torches.length || this.list.length > 300) break;
      const L = this.pick(torches), R = Math.random;
      this.list.push({ kind: 'ember', sway: 16, ph: R() * 6.28, fq: 1 + R() * 1.5, alpha: 1, glow: true, size: 15 + R() * 7, age: 0, rot: 0, vr: 0, wf: 0.2,
        x: L.x + (R() - 0.5) * 8, y: L.y - 6, vx: (R() - 0.5) * 16, vy: -(30 + R() * 40), ch: this.pick(['#', '#', '#', '*', '+', '%', '·']),
        color: this.pick(['#ffb74d', '#ff8a3d', '#ffd54f', '#ff7043']), life: 2 + R() * 2.2, max: 0 });
      const q = this.list[this.list.length - 1]; q.max = q.life;
    }
    const c = this.s.cam;
    for (const p of this.list) {
      p.age += dt; p.life -= dt; p.rot += p.vr * dt;
      if (bossOn && p.kind === 'mist') p.life = Math.min(p.life, 0.12);
      if (p.orbit) { const o = p.orbit; o.ang += o.w * dt; p.x = o.cx + Math.cos(o.ang) * o.rad; p.y = o.cy + Math.sin(o.ang) * o.rad * 0.55; }
      else { p.x += (p.vx + (p.wf ? this.windX(p.x) * p.wf : 0) + Math.sin(p.ph + p.age * p.fq) * p.sway) * dt; p.y += (p.vy + (p.wf ? this.profile.wind[1] * p.wf : 0)) * dt; }
    }
    this.list = this.list.filter(p => p.life > 0 && p.x > c.x - 200 && p.x < c.x + U.W + 200 && p.y > c.y - 200 && p.y < c.y + U.H + 200);
  }
  draw(r) {
    if (!AsciiFX.enabled) return;
    const fa = this.s.ambientFogAlpha == null ? 1 : this.s.ambientFogAlpha;
    for (const p of this.list) {
      if (p.kind === 'mist' && fa <= 0.005) continue;
      const u = p.age / p.max;
      let a = p.alpha * Math.min(1, u * 6) * Math.min(1, (1 - u) * 3.5), size = p.size;
      if (p.kind === 'mist') a *= fa;
      if (p.kind === 'firefly') a *= 0.3 + 0.7 * Math.max(0, Math.sin(p.age * p.fq * 2.4 + p.ph));
      else if (p.kind === 'sparkle') { const e = Math.sin(Math.PI * u); a *= e; size *= 0.6 + 0.8 * e; }
      if (a <= 0.01) continue;
      const q = r.toScreen(p.x, p.y);
      if (q.x < -40 || q.x > U.W + 40 || q.y < -40 || q.y > U.H + 40) continue;
      if (p.kind === 'leaf') { // le foglie ruotano mentre cadono
        const G = r.g; G.save(); G.globalAlpha = a; G.translate(q.x, q.y); G.rotate(p.rot + Math.sin(p.age * p.fq * 2) * 0.6);
        G.font = `${size}px monospace`; G.fillStyle = p.color; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText(p.ch, 0, 0); G.restore();
      } else r.text(p.ch, q.x, q.y, { size, align: 'center', baseline: 'middle', color: p.color, alpha: a, glow: p.glow ? p.color : undefined, blur: 7 });
    }
  }
};
