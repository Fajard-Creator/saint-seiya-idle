"""Remenda quadros do Wan: pontos de cor 'azul-claro' (mancha estranha da IA) e arredores viram o quadro 0.
Uso: python -I remenda.py <prefixo_entrada> <pasta_saida> <prefixo_saida>"""
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter
pi, dst, po = sys.argv[1:4]
os.makedirs(dst, exist_ok=True)
qs = sorted(glob.glob(pi + '_*.png'))
f0 = np.asarray(Image.open(qs[0]).convert('RGB')).astype(np.float32)
for k, q in enumerate(qs):
    f = np.asarray(Image.open(q).convert('RGB')).astype(np.float32)
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    m = (b > 90) & (g > 70) & (b - r > 35) & (g - r > 12)
    mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(51)).filter(ImageFilter.GaussianBlur(20))
    a = np.asarray(mi).astype(np.float32)[..., None] / 255
    a = np.clip(a * 1.6, 0, 1)
    o = f * (1 - a) + f0 * a
    Image.fromarray(o.clip(0, 255).astype(np.uint8)).save(os.path.join(dst, '%s_%05d_.png' % (po, k + 1)))
    print(k, int(m.sum()))
