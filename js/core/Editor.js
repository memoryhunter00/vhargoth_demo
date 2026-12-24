// Editor delle zone (F3), solo versione 2D.
(function () {
  const TOOLS = ['Perimetro', 'Ostacolo', 'Sagoma (copre)', 'Luce', 'Uscita', 'Forziere', 'Nemico'];
  const E = { on: false, tool: 0, type: 0, draft: [], drag: null, keys: {}, m: [0, 0], msg: '' };
  const sc = () => window.game && game.scene instanceof WorldScene ? game.scene : null;
  const clone = o => JSON.parse(JSON.stringify(o));
  const R = p => [Math.round(p[0]), Math.round(p[1])];
  function read(Z) { // dati di gioco -> formato file
    const C = Z.col || { outer: [], ell: [], polys: [], caps: [], occ: [] };
    return clone({ id: Z.id, name: Z.name, w: Z.w, h: Z.h,
      col: { outer: C.outer.map(R), ell: [], polys: [...C.ell, ...(C.polys || [])].map(p => p.map(R)),
        caps: C.caps.map(s => [Math.round(s[4]), [R([s[0], s[1]]), R([s[2], s[3]])]]), occ: C.occ.map(o => [Math.round(o.b), o.poly.map(R), o.a]), fight: !!C.fight },
      lights: Z.lights || [], exits: Z.exits || [], chests: Z.chests || [], enemies: Z.enemies || [], portal: Z.portal, bonfire: Z.bonfire });
  }
  const points = d => [...d.col.outer, ...d.col.polys.flat(), ...d.col.occ.flatMap(o => o[1])];
  const objects = d => [d.lights, d.exits, d.chests, d.enemies];
  const near = (a, x, y) => Math.hypot(a[0] - x, a[1] - y) < 12;
  function down(x, y, right) {
    const d = E.d, p = points(d).find(q => near(q, x, y));
    const list = objects(d).find(l => l.some(o => near([o.x, o.y], x, y))), o = list && list.find(o => near([o.x, o.y], x, y));
    if (right) {
      if (E.draft.length) return E.draft.pop();
      if (o) return list.splice(list.indexOf(o), 1);
      if (p) { for (const poly of [d.col.outer, ...d.col.polys, ...d.col.occ.map(q => q[1])]) { const i = poly.indexOf(p); if (i >= 0) poly.splice(i, 1); }
        d.col.polys = d.col.polys.filter(q => q.length > 2); d.col.occ = d.col.occ.filter(q => q[1].length > 2); }
      return;
    }
    if (!E.draft.length && o) return void (E.drag = o);
    if (!E.draft.length && p) return void (E.drag = p);
    if (E.tool < 3) return E.draft.push([x, y]);
    if (E.tool === 3) d.lights.push({ type: Object.keys(LIGHT_TYPES)[E.type % 5], x, y });
    if (E.tool === 4) { const to = prompt('Zona di destinazione (id)', 'santuario'), T = WORLD_ZONES[to]; E.keys = {};
      if (!T) { E.msg = 'Zona inesistente'; return; }
      d.exits.push({ x, y, r: 50, to, sx: T.bonfire.x, sy: T.bonfire.y + 65, label: T.name }); }
    if (E.tool === 5) d.chests.push({ id: `chest_${d.id}_${Date.now() % 100000}`, x, y, essence: 30, label: 'Forziere' });
    if (E.tool === 6) d.enemies.push(Object.assign({}, templates()[E.type % templates().length], { x, y }));
  }
  const templates = () => { const m = {}; for (const Z of Object.values(WORLD_ZONES)) for (const e of Z.enemies || []) m[e.name] = e; return Object.values(m); };
  function close() { // Invio
    if (E.draft.length < 3) return;
    const c = E.d.col, p = E.draft; E.draft = [];
    if (E.tool === 0) c.outer = p; else if (E.tool === 1) c.polys.push(p); else if (E.tool === 2) c.occ.push([Math.max(...p.map(q => q[1])), p, 0.45]);
  }
  function apply() {
    const s = sc(), d = clone(E.d); Zones.add(d);
    game.scene = new WorldScene(game, d.id, s.player.x, s.player.y);
  }
  function save() {
    const text = JSON.stringify(E.d, null, 1), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = E.d.id + '.json'; a.click();
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    E.msg = `${E.d.id}.json scaricato: mettilo in data/zones/ e lancia node tools/build_zones.js`;
  }
  function key(e) {
    if (e.code === 'F3') { e.preventDefault(); const s = sc(); if (!s) return;
      if (E.on) { E.on = false; apply(); } else { E.on = true; E.d = read(s.Z); E.draft = []; E.keys = {}; E.msg = ''; } }
    else if (!E.on) return;
    else if (/^Digit[1-7]$/.test(e.code)) { E.tool = +e.code[5] - 1; E.draft = []; }
    else if (e.code === 'KeyT') E.type++;
    else if (e.code === 'Enter') close();
    else if (e.code === 'KeyC') save();
    else E.keys[e.code] = true;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  window.addEventListener('keydown', key, true);
  window.addEventListener('keyup', e => { E.keys[e.code] = false; }, true);
  for (const type of ['pointerdown', 'mousedown', 'pointermove', 'mousemove', 'pointerup', 'mouseup', 'contextmenu']) window.addEventListener(type, e => {
    const s = sc(); if (!E.on || !s || e.target.id !== 'game') return;
    e.preventDefault(); e.stopImmediatePropagation();
    const b = e.target.getBoundingClientRect();
    const x = Math.round((e.clientX - b.left) * U.W / b.width + s.cam.x), y = Math.round((e.clientY - b.top) * U.H / b.height + s.cam.y);
    if (type === 'pointerdown') down(x, y, e.button === 2);
    if (type === 'pointermove' && E.drag) { if (Array.isArray(E.drag)) { E.drag[0] = x; E.drag[1] = y; } else { E.drag.x = x; E.drag.y = y; } }
    if (type === 'pointerup') E.drag = null;
  }, true);
  const update = WorldScene.prototype.update, draw = WorldScene.prototype.draw;
  WorldScene.prototype.update = function (dt) {
    if (!E.on) return update.call(this, dt);
    const k = E.keys, v = 600 * dt;
    this.cam.x = U.clamp(this.cam.x + ((k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0)) * v, 0, Math.max(0, this.Z.w - U.W));
    this.cam.y = U.clamp(this.cam.y + ((k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0)) * v, 0, Math.max(0, this.Z.h - U.H));
  };
  WorldScene.prototype.draw = function (r) {
    draw.call(this, r);
    if (!E.on) return;
    const G = r.g, d = E.d; G.save(); G.translate(-this.cam.x, -this.cam.y); G.lineWidth = 2; G.font = '12px monospace';
    const poly = (p, c, closed = true) => { G.strokeStyle = G.fillStyle = c; G.beginPath(); p.forEach((q, i) => i ? G.lineTo(...q) : G.moveTo(...q)); if (closed) G.closePath(); G.stroke(); p.forEach(q => G.fillRect(q[0] - 3, q[1] - 3, 6, 6)); };
    poly(d.col.outer, '#ff1744'); d.col.polys.forEach(p => poly(p, '#00e5ff')); d.col.occ.forEach(o => poly(o[1], '#e040fb')); poly(E.draft, '#fff', false);
    for (const [r2, p] of d.col.caps) { G.globalAlpha = 0.4; G.lineWidth = r2 * 2; poly(p, '#ffd600', false); G.globalAlpha = 1; G.lineWidth = 2; }
    objects(d).forEach((l, i) => l.forEach(o => { G.fillStyle = G.strokeStyle = ['#ffb060', '#76ff03', '#ffd600', '#ff5252'][i];
      G.beginPath(); G.arc(o.x, o.y, 9, 0, 7); G.stroke(); G.fillText(o.type || o.to || o.label || o.name || '', o.x + 12, o.y); }));
    G.restore(); G.save(); G.fillStyle = 'rgba(0,0,0,.75)'; G.fillRect(0, 0, U.W, 46); G.fillStyle = '#fff'; G.font = '13px monospace'; G.textAlign = 'left';
    const t = E.tool === 3 ? Object.keys(LIGHT_TYPES)[E.type % 5] : E.tool === 6 ? (templates()[E.type % templates().length] || {}).name : '';
    G.fillText(`EDITOR ${d.id} · [1-7] ${TOOLS[E.tool]} ${t ? '· [T] ' + t : ''}`, 10, 18);
    G.fillText(E.msg || 'Click: aggiungi/trascina · Destro: togli · Invio: chiudi · WASD: vista · C: salva · F3: prova', 10, 36); G.restore();
  };
})();
