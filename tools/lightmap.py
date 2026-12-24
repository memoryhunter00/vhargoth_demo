#!/usr/bin/env python3
"""Mappa della luce dei fondali: dove i raggi illuminano davvero (anche a metà altezza e fino a terra). Scrive js/data/lightmaps.js.
Uso: python3 tools/lightmap.py [--preview]   -> LIGHT_MAPS[zona] = {w, h, d:'cifre 0-9 per cella'}"""
import cv2, numpy as np, json, os, sys
root = os.path.join(os.path.dirname(__file__), '..')
ZONE = ['ingresso_giardino','via_reale','giardini_centro','labirinto','foresta_pt1','foresta_pt2','cupola_di_vetro','reame_di_cristallo','via_del_cristallo','ultimo_portale','arena_boss_regina_rose']
GW, GH = 64, 36
out = {}
for z in ZONE:
    im = cv2.resize(cv2.imread(f'{root}/assets/backgrounds/{z}.jpg'), (1280, 720)); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    v = hsv[..., 2] / 255; s = hsv[..., 1] / 255
    lb = cv2.GaussianBlur(v, (0, 0), 16); bg = cv2.GaussianBlur(v, (0, 0), 110)
    beam = np.clip((lb - bg) * 3.2 + (lb - 0.5) * 1.1, 0, 1) * (0.5 + 0.5 * np.clip(1 - s * 0.6, 0, 1))   # più chiaro dell'intorno e poco saturo
    g = cv2.resize(beam, (GW, GH), interpolation=cv2.INTER_AREA); g = np.clip(g / max(g.max(), 1e-3), 0, 1) ** 1.2
    d = ''.join(str(int(round(c * 9))) for c in g.flatten()); out[z] = {'w': GW, 'h': GH, 'd': d}
    if '--preview' in sys.argv:
        heat = cv2.resize((g * 255).astype(np.uint8), (1280, 720), interpolation=cv2.INTER_LINEAR); heat = cv2.applyColorMap(heat, cv2.COLORMAP_INFERNO)
        cv2.imwrite(f'/tmp/g/lm_{z}.jpg', cv2.addWeighted(im, 0.55, heat, 0.45, 0))
open(f'{root}/js/data/lightmaps.js', 'w').write('// GENERATO da tools/lightmap.py: intensità della luce per cella (0-9) di ogni fondale\nconst LIGHT_MAPS = ' + json.dumps(out, separators=(',', ':')) + ';\nwindow.LIGHT_MAPS = LIGHT_MAPS;\n')
print(len(out), 'zone')
