// Controllo zone: node tools/check_zones.js
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
const src = ['core/Utils', 'core/Collide', 'data/lore', 'data/world', 'data/palazzo', 'data/zoneLoader', 'data/zones']
  .map(f => fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8')).join('\n;') + '\n;this.out={WORLD_ZONES,Collide};';
const ctx = { console }; ctx.window = ctx; vm.runInNewContext(src, ctx);
const { WORLD_ZONES: W, Collide: C } = ctx.out, R = 11, S = 12;
let n = 0; const bad = (z, m) => { n++; console.log(`${z}: ${m}`); };
for (const [id, Z] of Object.entries(W)) {
  if (Z.art && !['jpg', 'jpeg', 'png'].some(e => fs.existsSync(`${root}/assets/backgrounds/${id}.${e}`))) bad(id, 'manca il fondale');
  for (const e of Z.enemies || []) if (e.sprite && !(String(e.style).startsWith('rose_') ? fs.existsSync(`${root}/assets/sprites/rose/${e.sprite}.png`) : fs.readdirSync(root + '/assets/sprites').some(f => f.startsWith(e.sprite)))) bad(id, 'manca lo sprite ' + e.sprite);
  for (const x of Z.exits || []) if (!W[x.to]) bad(id, 'uscita verso zona inesistente ' + x.to);
  if (!Z.col) continue;
  const free = (x, y) => { const q = C.resolve(Z.col, x, y, R); return Math.hypot(q[0] - x, q[1] - y) <= 2; };
  const start = [Z.bonfire.x, Z.bonfire.y + 65];
  if (!free(...start)) bad(id, 'punto di ripartenza dentro un ostacolo');
  const q = [C.resolve(Z.col, ...start, R)], seen = new Set();
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
    const x = q[i][0] + dx, y = q[i][1] + dy, k = Math.round(x / S) + ',' + Math.round(y / S);
    if (x < 0 || y < 0 || x > Z.w || y > Z.h || seen.has(k)) continue; seen.add(k); if (free(x, y)) q.push([x, y]);
  }
  const reach = (o, d) => q.some(p => Math.hypot(p[0] - o.x, p[1] - o.y) <= d);
  for (const x of Z.exits || []) { if (!reach(x, x.r)) bad(id, 'uscita irraggiungibile: ' + x.label);
    const T = W[x.to]; if (T && T.col) { const a = C.resolve(T.col, x.sx, x.sy, R); if (Math.hypot(a[0] - x.sx, a[1] - x.sy) > 2) bad(id, `arrivo in ${x.to} dentro un ostacolo`); } }
  for (const c of Z.chests || []) if (!reach(c, 45)) bad(id, 'forziere irraggiungibile: ' + c.id);
  for (const e of Z.enemies || []) if (!free(e.x, e.y) || !reach(e, 30)) bad(id, `nemico fuori area: ${e.name} (${e.x},${e.y})`);
}
console.log(n ? n + ' segnalazioni' : 'Tutto a posto');
