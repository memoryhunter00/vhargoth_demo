// Zone da data/zones/*.json (compilate in zones.js con: node tools/build_zones.js). Coordinate in pixel MONDO.
const LIGHT_TYPES = { torcia: [190, '#ff8a3d'], lanterna: [160, '#ffb060'], braciere: [220, '#ff7043'], runa: [180, '#9c6bff'], finestra: [150, '#4da6ff'] };
const Zones = {
  light(l) { const [r, c] = LIGHT_TYPES[l.type] || LIGHT_TYPES.torcia; return Object.assign({ r, c }, l); },
  col(c) { const o = Object.assign({ outer: [], ell: [], polys: [], caps: [], occ: [] }, JSON.parse(JSON.stringify(c))); convertCol(o, 1); return o; },
  add(d) {
    const old = WORLD_ZONES[d.id];
    const Z = old || { id: d.id, name: d.id, sub: '', biome: 'hub', w: 1920, h: 1080, mapX: 40, mapY: 40, mapIcon: '[?]', mapDesc: '', art: true, checkpoint: true,
      roads: [], walls: [], blocks: [], props: [], chests: [], exits: [], enemies: [], lights: [] };
    Object.assign(Z, d);
    if (d.col) Z.col = d.col.outer && d.col.outer.length > 2 ? Zones.col(d.col) : null;
    if (d.lights) Z.lights = d.lights.map(Zones.light);
    if (!Z.bonfire) { const s = d.spawn || [Z.w / 2, Z.h / 2]; Z.bonfire = { x: s[0], y: s[1] - 65, name: Z.name, hidden: true }; }
    WORLD_ZONES[d.id] = Z;
    return Z;
  }
};
