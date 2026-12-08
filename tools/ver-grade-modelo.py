"""Vista de frente e de lado de um modelo do jogo (modelo-<k>.js), com grade de 0,1 em 0,1, para posicionar juntas.
Ferramenta de desenvolvimento (não entra no jogo).
Uso: python -I tools/ver-grade-modelo.py <modelo.js> <saida.png> [heroi]   (com heroi, desenha o esqueleto de tools/esqueletos3d.py)
"""
import base64, io, os, re, sys
import numpy as np
from PIL import Image, ImageDraw

def ler_modelo(caminho):
    src = io.open(caminho, encoding='utf-8').read()
    cx = re.search(r"caixa:\[\[([^\]]+)\],\[([^\]]+)\]\]", src)
    mn = np.array([float(v) for v in cx.group(1).split(',')]); mx = np.array([float(v) for v in cx.group(2).split(',')])
    q = np.frombuffer(base64.b64decode(re.search(r"pos:'([^']+)'", src).group(1)), dtype=np.int16).astype(np.float64).reshape(-1, 3)
    P = mn + (q + 32768) / 65535 * (mx - mn)
    idx32 = 'idx32:true' in src
    I = np.frombuffer(base64.b64decode(re.search(r"idx:'([^']+)'", src).group(1)), dtype=np.uint32 if idx32 else np.uint16).astype(np.int64).reshape(-1, 3)
    return P, I

def render(P, I, eixo_h, cores=None, esc=300, W=None, H=760, ossos=None):
    """eixo_h: 0 = frente (x na horizontal, x+ = esquerda do herói fica à DIREITA da imagem), 2 = lado (z na horizontal)"""
    W = W or int(esc * 1.6)
    img = Image.new('RGB', (W, H), (22, 26, 38)); d = ImageDraw.Draw(img)
    ox, oy = W / 2, H - 20
    px = lambda h, v: (ox + h * esc, oy - v * esc)
    for k in range(-8, 9):   # grade
        x0, _ = px(k * .1, 0); d.line([(x0, 0), (x0, H)], fill=(60, 66, 84) if k % 5 else (110, 116, 140))
    for k in range(0, 26):
        _, y0 = px(0, k * .1); d.line([(0, y0), (W, y0)], fill=(60, 66, 84) if k % 5 else (110, 116, 140))
        if k % 5 == 0: d.text((2, y0 - 12), '%.1f' % (k * .1), fill=(200, 200, 220))
    for k in range(-8, 9, 5):
        x0, _ = px(k * .1, 0); d.text((x0 + 2, 2), '%.1f' % (k * .1), fill=(200, 200, 220))
    tri = P[I]; prof = 2 if eixo_h == 0 else 0
    sinal = 1 if eixo_h == 0 else -1   # de lado: frente (+z) para a ESQUERDA da imagem
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    luz = np.abs(n[:, prof]) * .65 + .3
    o = np.argsort(tri[:, :, prof].mean(1))   # de longe para perto (frente: câmera em +z; lado: câmera em +x)
    for t in o:
        c = cores[I[t, 0]] if cores is not None else (.8, .78, .74)
        cor = tuple(int(255 * min(1, c[j] * luz[t])) for j in range(3))
        d.polygon([px(sinal * tri[t, j, eixo_h], tri[t, j, 1]) for j in range(3)], fill=cor)
    if ossos:
        for nome, a, b in ossos:
            pa, pb = px(sinal * a[eixo_h], a[1]), px(sinal * b[eixo_h], b[1])
            d.line([pa, pb], fill=(255, 220, 60), width=2); d.ellipse([pa[0] - 3, pa[1] - 3, pa[0] + 3, pa[1] + 3], fill=(255, 80, 60))
            d.text((pa[0] + 4, pa[1] - 6), nome, fill=(255, 255, 255))
    return img

if __name__ == '__main__':
    P, I = ler_modelo(sys.argv[1])
    ossos = None
    if len(sys.argv) > 3:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import esqueletos3d
        O = esqueletos3d.HEROIS[sys.argv[3]]['ossos']
        num = lambda p: np.array([0. if v is None else v for v in p])   # z automático (None) aparece em 0 na vista de lado
        ossos = [(o[0], num(o[2]), num(o[3])) for o in O]
    a = render(P, I, 0, ossos=ossos); b = render(P, I, 2, ossos=ossos)
    out = Image.new('RGB', (a.width + b.width, a.height)); out.paste(a, (0, 0)); out.paste(b, (a.width, 0)); out.save(sys.argv[2])
    print('caixa', P.min(0).round(3), P.max(0).round(3), 'vértices', len(P), 'triângulos', len(I))
