"""v0.18: junta as formas 3D dos monstros (assets/gerados/monstros3d/modelo-*.js, saída do tools/preparar-modelo.ps1)
num arquivo só, js/data/modelos-monstros.js, tirando as "ilhas" soltas que a IA deixa em volta (tufos de pelo e
lascas flutuando). Fica o pedaço principal e as peças grandes de verdade (escudo, lança, asas).
Uso: python -I tools/juntar-monstros3d.py
"""
import base64, glob, io, os, re
import numpy as np

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pasta = os.path.join(raiz, 'assets', 'gerados', 'monstros3d')
saida = os.path.join(raiz, 'js', 'data', 'modelos-monstros.js')


def ler(arq):
    t = io.open(arq, encoding='utf-8').read()
    cx = re.search(r"caixa:\[\[([^\]]+)\],\[([^\]]+)\]\]", t)
    mn = [float(v) for v in cx.group(1).split(',')]; mx = [float(v) for v in cx.group(2).split(',')]
    i32 = 'idx32:true' in t
    q = np.frombuffer(base64.b64decode(re.search(r"pos:'([^']+)'", t).group(1)), dtype=np.int16).reshape(-1, 3)
    I = np.frombuffer(base64.b64decode(re.search(r"idx:'([^']+)'", t).group(1)), dtype=np.uint32 if i32 else np.uint16).astype(np.int64).reshape(-1, 3)
    return mn, mx, q, I


def componentes(I, n):
    pai = np.arange(n)
    def raiz_(a):
        while pai[a] != a:
            pai[a] = pai[pai[a]]; a = pai[a]
        return a
    for a, b, c in I:
        ra, rb, rc = raiz_(a), raiz_(b), raiz_(c)
        pai[rb] = ra; pai[raiz_(rc)] = ra
    return np.array([raiz_(v) for v in range(n)])


L = ['/* GERADO por tools/juntar-monstros3d.py - nao editar a mao.',
     '   Formas 3D dos monstros (IA gratuita Hunyuan3D-2mv a partir da arte pintada do jogo; simplificadas com meshoptimizer;',
     '   sem as ilhas soltas). A pintura NAO esta aqui: o jogo projeta a propria arte do monstro sobre a forma. */',
     'const MODELOS_MONSTROS = {']
for arq in sorted(glob.glob(os.path.join(pasta, 'modelo-*.js'))):
    nome = os.path.basename(arq)[7:-3]
    mn, mx, q, I = ler(arq)
    comp = componentes(I, len(q))
    ct = comp[I[:, 0]]
    tam = {c: int(k) for c, k in zip(*np.unique(ct, return_counts=True))}
    maior = max(tam.values())
    fica = np.array([tam[c] >= max(40, maior * .02) for c in ct])   # peças com pelo menos 2% do corpo principal
    I2 = I[fica]
    usados = np.unique(I2)
    mapa = -np.ones(len(q), dtype=np.int64); mapa[usados] = np.arange(len(usados))
    q2 = q[usados]; I2 = mapa[I2]
    i32 = len(q2) > 65535
    pos = base64.b64encode(q2.astype(np.int16).tobytes()).decode()
    idx = base64.b64encode(I2.astype(np.uint32 if i32 else np.uint16).tobytes()).decode()
    cx = '[[%s],[%s]]' % (','.join(repr(v) for v in mn), ','.join(repr(v) for v in mx))
    L.append("'%s':{caixa:%s, idx32:%s, pos:'%s', idx:'%s'}," % (nome, cx, 'true' if i32 else 'false', pos, idx))
    print('%-18s tri %5d -> %5d  vert %5d -> %5d  pecas %d -> %d' % (nome, len(I), len(I2), len(q), len(q2), len(tam), len({c for c, f in zip(ct, fica) if f})))
L.append('};')
io.open(saida, 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
print('gravado', saida, os.path.getsize(saida) // 1024, 'KB')
