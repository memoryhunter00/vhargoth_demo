#!/usr/bin/env python3
"""Individua nei fondali i punti davvero luminosi (frammenti di cristallo, stelle, riflessi) e scrive js/data/crystals.js.
Uso: python3 tools/scintille.py   -> CRYSTAL_SPOTS[zona] = [[x, y, forza, tinta], ...] in coordinate mondo (1920x1080)"""
import cv2, numpy as np, json, os
root = os.path.join(os.path.dirname(__file__), '..')
ZONE = {'reame_di_cristallo': 90, 'via_del_cristallo': 70, 'ultimo_portale': 70, 'cupola_di_vetro': 50, 'stanza_portale_uno': 45, 'arena_boss_regina_rose': 30}
out = {}
for z, N in ZONE.items():
    im = cv2.resize(cv2.imread(f'{root}/assets/backgrounds/{z}.jpg'), (1280, 720)); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    v = hsv[..., 2] / 255; s = hsv[..., 1] / 255; blur = cv2.GaussianBlur(v, (0, 0), 7)
    score = (v - blur) * (v > 0.78) * (s < 0.55)                    # punti piccoli e molto più chiari dell'intorno
    mx = (score == cv2.dilate(score, np.ones((15, 15)))) & (score > 0.10)
    ys, xs = np.nonzero(mx); order = np.argsort(-score[ys, xs])[:N]
    out[z] = [[int(xs[i] * 1.5), int(ys[i] * 1.5), round(float(score[ys[i], xs[i]]), 2), int(hsv[ys[i], xs[i], 0] * 2)] for i in order]
    print(z, len(out[z]))
open(f'{root}/js/data/crystals.js', 'w').write('// GENERATO da tools/scintille.py: punti luminosi dei fondali (coordinate mondo)\nconst CRYSTAL_SPOTS = ' + json.dumps(out, separators=(',', ':')) + ';\nwindow.CRYSTAL_SPOTS = CRYSTAL_SPOTS;\n')
