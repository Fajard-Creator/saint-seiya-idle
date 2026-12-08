"""v0.18.1: o Astra pinta os véus finos do Chloris "vendo" o fundo verde de recorte atrás do pano (tom sálvia que o
recortar-sprite.ps1 não tira, porque não está ligado à borda). Os tons entre amarelo-esverdeado e verde (matiz 55°–170°)
viram pano branco translúcido; o dourado do bordado (matiz < 52°) não muda. Uso: python -I tools/veu-sem-verde.py <sprite.png> ...
"""
import sys
import numpy as np
from PIL import Image
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGBA'); a = np.asarray(im).astype(np.float32) / 255
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); d = mx - mn + 1e-6
    h = np.where(mx == r, 60 * ((g - b) / d % 6), np.where(mx == g, 60 * ((b - r) / d + 2), 60 * ((r - g) / d + 4)))
    sat = d / (mx + 1e-6)
    alvo = (al > 0) & (h >= 55) & (h <= 170) & (sat > .1)
    f = np.clip((sat - .1) / .15, 0, 1) * alvo          # transição suave
    L = .3 * r + .59 * g + .11 * b
    nova = np.stack([np.minimum(1, L * 1.04 + .06), np.minimum(1, L * .99 + .05), np.minimum(1, L * .97 + .05)], -1)
    out = a.copy()
    out[..., :3] = a[..., :3] * (1 - f[..., None]) + nova * f[..., None]
    out[..., 3] = al * (1 - .35 * f)
    Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(p)
    print(p, 'pixels do véu:', int((f > 0).sum()))
