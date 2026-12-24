#!/usr/bin/env python3
"""Estrae i frame dalle tavole JPEG (sfondo grigio) di Regina, Druido, Cavaliere e Lupo delle Rose.
Scrive assets/sprites/rose/<nome>.png (atlante con trasparenza) e js/data/roseSprites.js (frame, ancore, animazioni).
Uso: python3 tools/sprites_rose.py [--preview]   (le tavole originali restano intatte in /mnt/user-data/uploads)"""
import cv2, numpy as np, json, os, sys
from scipy import ndimage as nd
root = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(root, 'assets/sprites/rose/sorgenti') if os.path.isdir(os.path.join(root, 'assets/sprites/rose/sorgenti')) else '/mnt/user-data/uploads'
ROWS = ['walk_down', 'walk_up', 'walk_left', 'walk_right', 'attack_down', 'attack_up', 'attack_left', 'attack_right', 'death', 'idle']
SHEETS = {   # file, x oltre le etichette, y centrali delle 10 righe (dalle etichette)
  'regina': dict(f='regina_rose_sprites.jpeg', x0=215, ys=[38 + 75.55 * i for i in range(10)]),
  'lupo': dict(f='lupo_cristallo_sprites.jpeg', x0=245, ys=[38 + 75.55 * i for i in range(10)]),
  'druido': dict(f='druido_rose_sprites.jpeg', x0=215, ys=[53 + 72.3 * i for i in range(10)]),
  'cavaliere': dict(f='cavaliere_rose_sprites.jpeg', x0=232, ys=[54 + 72.1 * i for i in range(10)]),
}
EXPECT = {'regina': [5, 5, 5, 5, 5, 5, 4, 5, 6, 4], 'lupo': [5, 5, 5, 5, 5, 5, 5, 5, 6, 4], 'druido': [5, 5, 5, 5, 5, 5, 4, 4, 6, 4], 'cavaliere': [5, 5, 5, 5, 5, 5, 5, 5, 6, 4]}
def split_cols(col, n):
    """segmenti di colonne occupate; se sono meno dei frame attesi si taglia dove l'occupazione è minima, se sono di più si uniscono i più vicini"""
    occ = col > 1; segs = []; i = 0; L = len(col)
    while i < L:
        if occ[i]:
            j = i
            while j < L and (occ[j] or (j + 5 < L and occ[j:j + 5].any())): j += 1       # i vuoti di 4 px o meno non separano
            segs.append([i, j]); i = j
        else: i += 1
    segs = [sg for sg in segs if col[sg[0]:sg[1]].sum() > 120]
    while len(segs) > n:
        gaps = [segs[k + 1][0] - segs[k][1] for k in range(len(segs) - 1)]; k = int(np.argmin(gaps)); segs[k][1] = segs[k + 1][1]; del segs[k + 1]
    while len(segs) < n:
        k = int(np.argmax([sg[1] - sg[0] for sg in segs])); a, b = segs[k]; w = b - a; lo, hi = a + int(w * 0.3), b - int(w * 0.3)
        c = lo + int(np.argmin(col[lo:hi + 1])) if hi > lo else (a + b) // 2
        segs[k:k + 1] = [[a, c], [c, b]]
    return segs
def frames_of(img, x0, ys, name):
    bg = np.median(img[5:40, 700:1300].reshape(-1, 3), axis=0)
    dist = np.abs(img.astype(int) - bg).max(2)
    fg = dist > 24; fg[:, :x0] = False; fg = nd.binary_opening(fg, iterations=1)
    sp = ys[1] - ys[0]; rows = {}
    for ri, r in enumerate(ROWS):
        ya, yb = int(ys[ri] - sp / 2), int(ys[ri] + sp / 2); ya = max(ya, 0); yb = min(yb, img.shape[0])
        band = fg[ya:yb]; col = band.sum(0); out_r = []
        for ca, cb in split_cols(col, EXPECT[name][ri]):
            m = np.zeros_like(fg); m[ya:yb, ca:cb] = band[:, ca:cb]
            yy, xx = np.nonzero(m)
            if len(yy): out_r.append((ca, (ya, yb, ca, cb), None))
        rows[r] = out_r
    return bg, dist, fg, rows
def cutout(img, dist, box):
    """ritaglio del frame: sfondo = zona grigia connessa ai bordi (+ grandi vuoti interni identici al fondo); l'armatura scura resta intera"""
    ya, yb, ca, cb = box; crop = img[ya:yb, ca:cb].copy(); d = dist[ya:yb, ca:cb].astype(np.float32)
    far = d <= 10; lab, n = nd.label(far); border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(border))
    lab2, n2 = nd.label(d <= 6)
    if n2: sizes = nd.sum(np.ones_like(d), lab2, range(1, n2 + 1)); bgm |= np.isin(lab2, [i + 1 for i, z in enumerate(sizes) if z >= 60])
    solid = ~bgm
    alpha = np.where(solid, 255, 0).astype(np.uint8)
    edge = nd.binary_dilation(bgm, iterations=1) & solid; alpha[edge] = np.clip((d[edge] - 4) * 14, 60, 255).astype(np.uint8)
    keep = nd.label(alpha > 40)[0]; sizes = np.bincount(keep.ravel()); sizes[0] = 0
    if len(sizes) > 1: alpha[~np.isin(keep, [i for i, z in enumerate(sizes) if z >= 30])] = 0       # via i puntini di rumore JPEG
    rgba = np.dstack([crop, alpha]); ys, xs = np.nonzero(alpha > 40)
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1], (alpha[ys.min():ys.max() + 1, xs.min():xs.max() + 1] > 40)
out = {}
for name, S in SHEETS.items():
    img = cv2.imread(f'{SRC}/{S["f"]}'); bg, dist, fg, rows = frames_of(img, S['x0'], S['ys'], name)
    anims = {}; tiles = []
    for r in ROWS:
        L = []
        for _, sl, mm in sorted(rows[r], key=lambda t: t[0]):
            t, mask = cutout(img, dist, sl); h, w = t.shape[:2]
            # ancora = piedi: base del frame, centro di massa orizzontale della parte bassa (stabile anche con armi e rampicanti protesi)
            low = mask[int(h * 0.62):]; ys_, xs_ = np.nonzero(low); ax = float(xs_.mean()) if len(xs_) else w / 2
            L.append((t, ax, h)); tiles.append((r, len(L) - 1, t, ax, h))
        anims[r] = len(L)
    W = 1024; x = y = rowh = 0; pos = {}; place = []
    for r, i, t, ax, h in tiles:
        h_, w_ = t.shape[:2]
        if x + w_ + 2 > W: x = 0; y += rowh + 2; rowh = 0
        place.append((r, i, x, y, w_, h_, ax)); x += w_ + 2; rowh = max(rowh, h_)
    atlas = np.zeros((y + rowh + 2, W, 4), np.uint8)
    for (r, i, t, ax, h), (_, _, px, py, w_, h_, _) in zip(tiles, place): atlas[py:py + h_, px:px + w_] = t
    cv2.imwrite(f'{root}/assets/sprites/rose/{name}.png', atlas)
    an = {r: [] for r in ROWS}
    for r, i, px, py, w_, h_, ax in place: an[r].append([px, py, w_, h_, round(ax, 1), h_])
    out[name] = {'img': f'assets/sprites/rose/{name}.png', 'anims': an}
    print(name, {r: len(an[r]) for r in ROWS})
    if '--preview' in sys.argv:
        pv = img.copy()
        for r in ROWS:
            for _, sl, mm in rows[r]: cv2.rectangle(pv, (sl[2], sl[0]), (sl[3], sl[1]), (0, 255, 255), 1)
        cv2.imwrite(f'/tmp/g/seg_{name}.jpg', pv)
open(f'{root}/js/data/roseSprites.js', 'w').write('// GENERATO da tools/sprites_rose.py: frame [x, y, w, h, ancoraX, altezza] di ogni animazione\nconst ROSE_SPRITES = ' + json.dumps(out, separators=(',', ':')) + ';\nwindow.ROSE_SPRITES = ROSE_SPRITES;\n')
