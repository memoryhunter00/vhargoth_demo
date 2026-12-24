// Collisioni di precisione per zone illustrate (Z.col): perimetro + ellissi di base + capsule.
// Il giocatore è un cerchio "ai piedi": conta solo la base degli oggetti, non la loro altezza (profondità di campo).
const Collide = {
  nearest(x, y, poly) { // punto più vicino sul contorno e se (x,y) è dentro
    let best = 1e18, bx = x, by = y, inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [x1, y1] = poly[j], [x2, y2] = poly[i], dx = x2 - x1, dy = y2 - y1;
      const t = U.clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const px = x1 + dx * t, py = y1 + dy * t, d = (x - px) ** 2 + (y - py) ** 2;
      if (d < best) { best = d; bx = px; by = py; }
      if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside;
    }
    return { bx, by, d: Math.sqrt(best), inside };
  },
  keepIn(x, y, r, poly) { // deve restare dentro il poligono, a distanza r dal bordo
    const n = Collide.nearest(x, y, poly);
    if (n.inside && n.d >= r) return [x, y];
    const dx = n.inside ? x - n.bx : n.bx - x, dy = n.inside ? y - n.by : n.by - y, l = Math.hypot(dx, dy) || 1;
    return [n.bx + dx / l * r, n.by + dy / l * r];
  },
  pushOut(x, y, r, poly) { // deve restare fuori dal poligono, a distanza r
    const n = Collide.nearest(x, y, poly);
    if (!n.inside && n.d >= r) return [x, y];
    const dx = n.inside ? n.bx - x : x - n.bx, dy = n.inside ? n.by - y : y - n.by, l = Math.hypot(dx, dy) || 1;
    return [n.bx + dx / l * r, n.by + dy / l * r];
  },
  pushCap(x, y, r, s) { // segmento spesso [x1,y1,x2,y2,raggio]
    const dx = s[2] - s[0], dy = s[3] - s[1], t = U.clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const px = s[0] + dx * t, py = s[1] + dy * t, d = Math.hypot(x - px, y - py), m = r + s[4];
    if (d >= m) return [x, y];
    const l = d || 1; return [px + (x - px) / l * m, py + (y - py) / l * m];
  },
  resolve(c, x, y, r) {
    for (let it = 0; it < 3; it++) {
      [x, y] = Collide.keepIn(x, y, r, c.outer);
      for (const p of c.ell) [x, y] = Collide.pushOut(x, y, r, p);
      for (const p of (c.polys || [])) [x, y] = Collide.pushOut(x, y, r, p);
      for (const s of c.caps) [x, y] = Collide.pushCap(x, y, r, s);
    }
    return [x, y];
  }
};
