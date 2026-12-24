#!/usr/bin/env python3
"""Genera assets/backgrounds/<zona>_vivo.jpg: rose e fiori tornano rossi e luminosi, il fogliame verde, la pietra resta com'è.
Uso: python3 tools/vivifica.py [zona ...]   (senza argomenti: tutte le zone del Palazzo di Vetro)"""
import sys, os, numpy as np, cv2
ZONE = ['foresta_pt1','foresta_pt2','ingresso_giardino','via_reale','giardini_centro','labirinto','cupola_di_vetro','stanza_portale_uno',
        'reame_di_cristallo','via_del_cristallo','ultimo_portale','stanza_pre_regina_rose','arena_boss_regina_rose']
root = os.path.join(os.path.dirname(__file__), '..', 'assets', 'backgrounds')
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def vivifica(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV_FULL).astype(np.float32)
    h, s, v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    # maschere morbide: rossi/rosa dei fiori e verdi del fogliame; i grigi della pietra (poca saturazione) restano fuori
    hd = np.minimum(h, 360 - h)                                   # distanza dal rosso
    rose = smooth(20 - hd, 0, 10) * smooth(s, 0.22, 0.45) * smooth(v, 0.07, 0.2)
    rose = np.maximum(rose, smooth(1 - np.abs(h - 330) / 28, 0, 1) * smooth(s, 0.18, 0.4) * smooth(v, 0.1, 0.25))
    leaf = smooth(1 - np.abs(h - 100) / 70, 0, 0.6) * smooth(s, 0.1, 0.32) * smooth(v, 0.06, 0.18)
    rose = cv2.GaussianBlur(rose, (0, 0), 1.2); leaf = cv2.GaussianBlur(leaf, (0, 0), 1.2)
    # rose: cremisi intenso, più luminose
    s2 = np.clip(s * 1.4 + 0.1, 0, 1); v2 = np.clip(v * 1.5 + 0.06, 0, 1)
    h2 = (h + (((355 - h + 180) % 360) - 180) * 0.45) % 360     # verso il cremisi, passando dal lato corto del cerchio dei colori
    # foglie: verde naturale, più saturo e vivo
    hl = h + (108 - h) * 0.3; sl = np.clip(s * 1.14 + 0.03, 0, 1); vl = np.clip(v * 1.1 + 0.03, 0, 1)
    H = h * (1 - rose) + h2 * rose; S = s * (1 - rose) + s2 * rose; V = v * (1 - rose) + v2 * rose
    H = H * (1 - leaf) + hl * leaf; S = S * (1 - leaf) + sl * leaf; V = V * (1 - leaf) + vl * leaf
    out = cv2.cvtColor(np.dstack([H * 255 / 360, S * 255, V * 255]).clip(0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR_FULL).astype(np.float32)
    # leggero alone magico sulle rose (bloom contenuto)
    glow = cv2.GaussianBlur((rose * np.clip(v2, 0, 1) ** 2)[..., None] * np.array([90, 40, 255], np.float32)[None, None], (0, 0), 7)
    return np.clip(out + glow * 0.22, 0, 255).astype(np.uint8)
for z in (sys.argv[1:] or ZONE):
    im = cv2.imread(os.path.join(root, z + '.jpg')); cv2.imwrite(os.path.join(root, z + '_vivo.jpg'), vivifica(im), [cv2.IMWRITE_JPEG_QUALITY, 86]); print(z)
