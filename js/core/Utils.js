// Utilità matematiche. Il piano di gioco è (x,y): in 3D diventerà il piano (x,z).
const U = {
  W: 960, H: 540,
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  ang: (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
  angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; },
  rand: (a, b) => a + Math.random() * (b - a),
  mix(a, b, t) {
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
};
