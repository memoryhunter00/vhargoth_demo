#!/usr/bin/env python3
"""python3 tools/bozza_zona.py sfondo.jpg id_zona  -> data/zones/id.json + tools/anteprime/id.jpg (serve numpy, Pillow, scipy)"""
import sys, json, os, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
src, zid = sys.argv[1], sys.argv[2]
root = os.path.join(os.path.dirname(__file__), '..')
out = f'{root}/data/zones/{zid}.json'
if os.path.exists(out): sys.exit(out + ' esiste già: non lo sovrascrivo')
orig = Image.open(src).convert('RGB'); W = 1920; H = round(W * orig.height / orig.width)
S = 4; im = orig.resize((W // S, H // S)); a = np.asarray(im).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lights = []
for kind, m in (('torcia', (r > 190) & (g > 90) & (r - b > 90)), ('runa', (b > 170) & (r > 110) & (b - g > 70))):
    lab, n = nd.label(nd.binary_dilation(m, iterations=2))
    for i in range(1, n + 1):
        ys, xs = np.nonzero((lab == i) & m)
        if 3 <= len(xs) <= 400:
            c = a[ys, xs].mean(0).astype(int)
            lights.append((len(xs), {'type': kind, 'x': int(xs.mean() * S), 'y': int(ys.mean() * S), 'c': '#%02x%02x%02x' % tuple(c)}))
lights = [l for _, l in sorted(lights, key=lambda t: -t[0])[:14]]
# pavimento: colori simili a quelli della zona centrale
soft = nd.gaussian_filter(a, (2, 2, 0)); h, w = r.shape
sample = soft[h * 2 // 5:h * 3 // 5, w * 2 // 5:w * 3 // 5].reshape(-1, 3)
d = np.sqrt((((soft - np.median(sample, 0)) / (sample.std(0) + 12)) ** 2).sum(2))
floor = nd.binary_opening(d < 2.6, iterations=3)
lab, n = nd.label(floor)
if n: floor = nd.binary_fill_holes(lab == 1 + np.argmax(nd.sum(floor, lab, range(1, n + 1))))
# contorno a raggi dal baricentro: approssimato, da rifinire nell'editor
cy, cx = nd.center_of_mass(floor) if floor.any() else (h / 2, w / 2)
outer = []
for t in np.linspace(0, 2 * np.pi, 32, endpoint=False):
    last = (cx, cy)
    for k in range(1, w):
        x, y = cx + k * np.cos(t), cy + k * np.sin(t)
        if not (0 <= x < w and 0 <= y < h) or not floor[int(y), int(x)]: break
        last = (x, y)
    outer.append([int(last[0] * S), int(last[1] * S)])
zone = {'id': zid, 'name': zid.replace('_', ' ').title(), 'w': W, 'h': H, 'spawn': [int(cx * S), int(cy * S)],
        'col': {'outer': outer, 'polys': [], 'caps': [], 'occ': []}, 'lights': lights, 'exits': [], 'chests': [], 'enemies': []}
json.dump(zone, open(out, 'w'), indent=1)
bg = f'{root}/assets/backgrounds/{zid}.jpg'
if not os.path.exists(bg): orig.save(bg, quality=90)
p = orig.resize((W, H)); D = ImageDraw.Draw(p); D.line([tuple(q) for q in outer + outer[:1]], fill=(255, 0, 60), width=4)
for l in lights: D.ellipse([l['x'] - 12, l['y'] - 12, l['x'] + 12, l['y'] + 12], outline=(0, 255, 120), width=4)
os.makedirs(f'{root}/tools/anteprime', exist_ok=True); p.save(f'{root}/tools/anteprime/{zid}.jpg')
print(f'{len(lights)} luci proposte. Controlla tools/anteprime/{zid}.jpg')
