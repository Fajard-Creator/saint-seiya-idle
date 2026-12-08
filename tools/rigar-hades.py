"""Auto-rig do Hades 3D (v0.12) — esqueleto + pesos de pele, sem programas pagos.

O modelo (js/data/modelo-hades.js) é UMA malha só (corpo, espada, asas e capa grudados), saída do Hunyuan3D.
Como o "bone heat" do Blender: cada osso ganha SEMENTES (vértices que certamente são dele, por região), o peso
se espalha pela superfície da malha resolvendo a equação de Laplace (pesos harmônicos) e depois é limitado pela
distância ao osso (evita que o braço puxe o tronco onde a malha está grudada). Quatro ossos por vértice.

Saída: js/data/rig-hades.js  (RIG_HADES = {ossos:[{n, pai, p:[x,y,z]}], idx:base64 u8x4, pes:base64 u8x4})
       tools/rig-hades-debug.png  (vista de frente e de lado colorida pelo osso dominante + uma pose de teste)
Uso:   python -I tools/rigar-hades.py
"""
import base64, io, os, re, sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = io.open(os.path.join(raiz, 'js', 'data', 'modelo-hades.js'), encoding='utf-8').read()
cx = re.search(r"caixa:\[\[([^\]]+)\],\[([^\]]+)\]\]", src)
mn = np.array([float(v) for v in cx.group(1).split(',')]); mx = np.array([float(v) for v in cx.group(2).split(',')])
q = np.frombuffer(base64.b64decode(re.search(r"pos:'([^']+)'", src).group(1)), dtype=np.int16).astype(np.float64).reshape(-1, 3)
P = mn + (q + 32768) / 65535 * (mx - mn)                     # mesma decodificação do jogo (decodificarModeloIA)
idx32 = 'idx32:true' in src
I = np.frombuffer(base64.b64decode(re.search(r"idx:'([^']+)'", src).group(1)), dtype=np.uint32 if idx32 else np.uint16).astype(np.int64).reshape(-1, 3)
N = len(P)
x, y, z = P[:, 0], P[:, 1], P[:, 2]

# ---------- esqueleto (pose de repouso; +y para cima, +z frente, +x = lado ESQUERDO do Hades) ----------
# nome, pai, cabeça do osso, ponta do osso (a ponta só serve para as sementes)
O = [
    ('raiz',       None,        (0, 1.02, .06),      (0, 1.18, .05)),
    ('coluna',     'raiz',      (0, 1.18, .05),      (0, 1.42, .04)),
    ('peito',      'coluna',    (0, 1.42, .04),      (0, 1.74, .05)),
    ('pescoco',    'peito',     (0, 1.76, .07),      (0, 1.9, .09)),
    ('cabeca',     'pescoco',   (0, 1.9, .09),       (0, 2.2, .09)),
    ('ombroE',     'peito',     (.07, 1.73, .05),    (.27, 1.72, .05)),
    ('bracoE',     'ombroE',    (.27, 1.72, .05),    (.40, 1.40, .07)),
    ('antebracoE', 'bracoE',    (.40, 1.40, .07),    (.47, 1.15, .1)),
    ('maoE',       'antebracoE',(.47, 1.15, .1),     (.49, 1.02, .1)),
    ('ombroD',     'peito',     (-.07, 1.73, .05),   (-.27, 1.72, .05)),
    ('bracoD',     'ombroD',    (-.27, 1.72, .05),   (-.41, 1.40, .07)),
    ('antebracoD', 'bracoD',    (-.41, 1.40, .07),   (-.49, 1.07, .07)),
    ('maoD',       'antebracoD',(-.49, 1.07, .07),   (-.50, .99, .07)),
    ('espada',     'maoD',      (-.50, 1.04, .10),   (-.77, .02, .11)),   # a lâmina fica à frente da capa (z≈.11)
    ('coxaE',      'raiz',      (.12, .98, .06),     (.20, .55, .07)),
    ('canelaE',    'coxaE',     (.20, .55, .07),     (.24, .10, .10)),
    ('peE',        'canelaE',   (.24, .10, .10),     (.25, .03, .32)),
    ('coxaD',      'raiz',      (-.12, .98, .06),    (-.20, .55, .07)),
    ('canelaD',    'coxaD',     (-.20, .55, .07),    (-.24, .10, .10)),
    ('peD',        'canelaD',   (-.24, .10, .10),    (-.25, .03, .32)),
    ('asaE1',      'peito',     (.14, 1.62, -.10),   (.48, 1.95, -.13)),
    ('asaE2',      'asaE1',     (.48, 1.95, -.13),   (.78, 1.25, -.11)),
    ('asaD1',      'peito',     (-.14, 1.62, -.10),  (-.48, 1.95, -.13)),
    ('asaD2',      'asaD1',     (-.48, 1.95, -.13),  (-.78, 1.25, -.11)),
    ('capaE1',     'peito',     (.16, 1.50, -.15),   (.28, 1.05, -.20)),
    ('capaE2',     'capaE1',    (.28, 1.05, -.20),   (.38, .55, -.26)),
    ('capaE3',     'capaE2',    (.38, .55, -.26),    (.46, .02, -.30)),
    ('capaD1',     'peito',     (-.16, 1.50, -.15),  (-.28, 1.05, -.20)),
    ('capaD2',     'capaD1',    (-.28, 1.05, -.20),  (-.38, .55, -.26)),
    ('capaD3',     'capaD2',    (-.38, .55, -.26),   (-.46, .02, -.30)),
    ('saia1',      'raiz',      (0, .98, .22),       (0, .52, .26)),
    ('saia2',      'saia1',     (0, .52, .26),       (0, .08, .24)),
    # v0.18: cabelo comprido nas costas (da nuca até a cintura), em cadeia, para balançar com molas
    ('cabelo1',    'cabeca',    (0, 1.92, -.06),     (0, 1.66, -.16)),
    ('cabelo2',    'cabelo1',   (0, 1.66, -.16),     (0, 1.42, -.21)),
    ('cabelo3',    'cabelo2',   (0, 1.42, -.21),     (0, 1.18, -.21)),
]
nomes = [o[0] for o in O]; B = len(O); ix = {n: i for i, n in enumerate(nomes)}
A = np.array([o[2] for o in O], dtype=np.float64); Bt = np.array([o[3] for o in O], dtype=np.float64)

def dist_seg(a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t
D = np.zeros((N, B)); T = np.zeros((N, B))
for i in range(B): D[:, i], T[:, i] = dist_seg(A[i], Bt[i])

# ---------- sementes por região ----------
sem = -np.ones(N, dtype=np.int64)
def semear(nome, m):
    sem[m & (sem < 0)] = ix[nome]
ax_ = np.abs(x)
# cabeça e coroa
semear('cabeca', (y > 1.91) & (ax_ < .17))
semear('pescoco', (y > 1.78) & (y < 1.9) & (ax_ < .1) & (z > -.05))
# espada: lâmina (fina) e guarda
lam = (D[:, ix['espada']] < .035) & (y < .95) & (x < -.5) & (z > .04)   # a lâmina; a borda da capa fica atrás (z < 0)
semear('espada', lam)
semear('espada', (x > -.68) & (x < -.36) & (y > .97) & (y < 1.11) & (np.abs(x + .5) > .07))
# mãos
semear('maoD', (D[:, ix['maoD']] < .06) & (z > -.08))
semear('maoE', (D[:, ix['maoE']] < .07) & (z > -.08))
# asas (atrás do corpo, fora da largura dos ombros)
atras = z < -.055
semear('asaE1', atras & (x > .30) & (x < .58) & (y > 1.72))
semear('asaD1', atras & (x < -.30) & (x > -.58) & (y > 1.72))
semear('asaE2', atras & (x > .60) & (y > .85))
semear('asaD2', atras & (x < -.60) & (y > .85))
# braços (frente do corpo, perto do eixo)
for lado in 'ED':
    semear('antebraco' + lado, (D[:, ix['antebraco' + lado]] < .065) & (z > -.06))
    semear('braco' + lado, (D[:, ix['braco' + lado]] < .07) & (z > -.06) & (ax_ > .27))
    semear('ombro' + lado, ((x > 0) == (lado == 'E')) & (ax_ > .24) & (ax_ < .43) & (y > 1.66) & (y < 1.93) & (z > -.07))
# pernas
for lado in 'ED':
    semear('pe' + lado, (D[:, ix['pe' + lado]] < .11) & (y < .13))
    semear('canela' + lado, (D[:, ix['canela' + lado]] < .10) & (z > -.12) & (y > .1))
    semear('coxa' + lado, (D[:, ix['coxa' + lado]] < .075) & (z > -.1))
# v0.18: cabelo = camada mais de trás das costas, no meio (antes da capa: no centro o cabelo cobre a capa)
cel = np.floor(np.stack([x / .04, y / .04], 1)).astype(np.int64); chave = cel[:, 0] * 100000 + cel[:, 1]
_, inv_ = np.unique(chave, return_inverse=True); zmin = np.full(inv_.max() + 1, 9.0); np.minimum.at(zmin, inv_, z)
fora_ = z < zmin[inv_] + .035
semear('cabelo1', fora_ & (z < -.04) & (ax_ < .13) & (y >= 1.66) & (y < 1.95))
semear('cabelo2', fora_ & (z < -.1) & (ax_ < .13) & (y >= 1.42) & (y < 1.66))
semear('cabelo3', fora_ & (z < -.12) & (ax_ < .11) & (y >= 1.2) & (y < 1.42))
# capa (atrás) por altura e lado; saia da frente
capa = ((z < -.17) & (y < 1.3)) | ((z < -.12) & (y < .92))
for lado, sx in (('E', x > .035), ('D', x < -.035)):
    semear('capa' + lado + '1', capa & sx & (y >= 1.1) & (ax_ < .6))
    semear('capa' + lado + '2', capa & sx & (y >= .58) & (y < 1.1) & (ax_ < .62))
    semear('capa' + lado + '3', capa & sx & (y < .58) & (ax_ < .64))
semear('saia1', (z > .2) & (ax_ < .13) & (y < .95) & (y >= .52))
semear('saia2', (z > .2) & (ax_ < .13) & (y < .52))
# tronco
semear('raiz', (D[:, ix['raiz']] < .14) & (ax_ < .2) & (z > -.14))
semear('coluna', (D[:, ix['coluna']] < .15) & (ax_ < .22) & (z > -.15))
semear('peito', (D[:, ix['peito']] < .17) & (ax_ < .24) & (z > -.16))
print('sementes por osso:', {n: int((sem == i).sum()) for i, n in enumerate(nomes)})
print('vértices com semente: %.1f%%' % (100 * (sem >= 0).mean()))

# ---------- pesos harmônicos (Laplace na malha, arestas pesadas por 1/comprimento) ----------
e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.sort(e, axis=1); e = np.unique(e, axis=0)
w = 1 / np.maximum(1e-4, np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1))
W = sp.coo_matrix((np.concatenate([w, w]), (np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]))), shape=(N, N)).tocsr()
L = sp.diags(np.asarray(W.sum(1)).ravel()) - W
# "prior" euclidiano (para pedaços soltos sem semente e para regularizar)
prior = 1 / (D + .02) ** 3; prior /= prior.sum(1, keepdims=True)
lam_ = 1e-3 * float(np.median(np.asarray(W.sum(1)).ravel()))
u = np.where(sem < 0)[0]; s = np.where(sem >= 0)[0]
Ws = np.zeros((len(s), B)); Ws[np.arange(len(s)), sem[s]] = 1
Luu = (L[u][:, u] + lam_ * sp.identity(len(u))).tocsc(); Lus = L[u][:, s]
rhs = -(Lus @ Ws) + lam_ * prior[u]
lu = spl.splu(Luu)
Wu = lu.solve(rhs)
Wt = np.zeros((N, B)); Wt[s] = Ws; Wt[u] = np.clip(Wu, 0, None)
# limite pela distância ao osso (raio de influência por tipo de osso)
raio = {n: .30 for n in nomes}
raio.update({'maoE': .16, 'maoD': .16, 'antebracoE': .17, 'antebracoD': .17, 'bracoE': .2, 'bracoD': .2, 'ombroE': .22, 'ombroD': .22,
             'espada': .06, 'cabeca': .26, 'pescoco': .16, 'coxaE': .26, 'coxaD': .26, 'canelaE': .2, 'canelaD': .2, 'peE': .18, 'peD': .18,
             'asaE1': .5, 'asaD1': .5, 'asaE2': .6, 'asaD2': .6, 'capaE1': .45, 'capaD1': .45, 'capaE2': .45, 'capaD2': .45, 'capaE3': .45, 'capaD3': .45,
             'saia1': .3, 'saia2': .3, 'raiz': .34, 'coluna': .34, 'peito': .4, 'cabelo1': .2, 'cabelo2': .2, 'cabelo3': .2})
R = np.array([raio[n] for n in nomes])
fall = np.clip(1 - (D - R * .45) / (R * .55), 0, 1) ** 2
Wt = Wt * fall
Wt[s] = Ws                                   # sementes são exatas
soma = Wt.sum(1, keepdims=True); vazio = soma[:, 0] < 1e-6
Wt[vazio] = prior[vazio]; Wt /= Wt.sum(1, keepdims=True)
# espada RÍGIDA: quem é quase todo espada vira 100% espada
# abaixo das mãos, braço e mão não puxam nada (era a capa grudada perto da mão que subia como uma "vela")
for n_, ymin in (('bracoD', .99), ('antebracoD', .99), ('maoD', .97), ('bracoE', 1.04), ('antebracoE', 1.04), ('maoE', 1.0)):
    Wt[y < ymin, ix[n_]] = 0
Wt[np.ix_((z < -.09) & (y < 1.3), [ix['maoD'], ix['maoE'], ix['antebracoD'], ix['antebracoE']])] = 0   # capa atrás das mãos
Wt[((z < .03) & (y < .95)) | (z < -.1) | (x > -.36), ix['espada']] = 0
zero = Wt.sum(1) < 1e-6; Wt[zero] = prior[zero] * (Wt[zero] == 0); Wt[zero & (Wt.sum(1) < 1e-6), ix['raiz']] = 1   # nenhuma linha fica sem osso
Wt /= Wt.sum(1, keepdims=True)   # capa e corpo nunca seguem a espada
esp = (Wt[:, ix['espada']] > .6) & (D[:, ix['espada']] < .035); Wt[esp] = 0; Wt[esp, ix['espada']] = 1
# 4 maiores, quantizados em bytes (soma 255)
top = np.argsort(-Wt, axis=1)[:, :4]; tw = np.take_along_axis(Wt, top, 1); tw /= tw.sum(1, keepdims=True)
q8 = np.floor(tw * 255).astype(np.int64); q8[:, 0] += 255 - q8.sum(1)
top8 = top.astype(np.uint8); q8 = q8.astype(np.uint8)
print('osso dominante (vértices):', {n: int((top[:, 0] == i).sum()) for i, n in enumerate(nomes)})

# ---------- costuras de "cola" ----------
# A IA grudou espada, mãos, pernas e capa com triângulos finos; quando as partes se separam esses triângulos viram
# "lençóis" esticados. Corta só a cola entre grupos que nunca são uma superfície contínua de verdade.
dom = top[:, 0]
def grupo_de(n_):
    if n_ == 'espada': return 'esp'
    if n_ in ('maoD', 'antebracoD'): return 'maoD'
    if n_ in ('maoE', 'antebracoE'): return 'maoE'
    if n_.startswith('capa'): return 'capa'
    if n_.startswith('asa'): return 'asa'
    if n_.startswith('canela') or n_ in ('peE', 'peD'): return 'perna'
    if n_.startswith('saia'): return 'saia'
    return ''
grupo = np.array([grupo_de(n_) for n_ in nomes], dtype=object)
corta = {('esp', 'capa'), ('esp', 'saia'), ('esp', 'perna'), ('esp', 'asa'), ('esp', ''), ('maoD', 'capa'), ('maoE', 'capa'), ('maoD', 'asa'), ('maoE', 'asa'),
         ('perna', 'capa'), ('perna', 'saia'), ('maoD', 'saia'), ('maoE', 'saia')}
tg = grupo[dom][I]
par = lambda a_, b_: (a_, b_) in corta or (b_, a_) in corta
cortar = np.array([par(t[0], t[1]) or par(t[1], t[2]) or par(t[0], t[2]) for t in tg])   # espada x mão direita continuam presas
from collections import Counter
print('triângulos de cola cortados:', int(cortar.sum()), 'de', len(I), Counter(tuple(sorted(set(t))) for t in tg[cortar]).most_common(8))
cortados = np.where(cortar)[0].astype(np.uint16 if len(I) < 65536 else np.uint32)

# ---------- grava ----------
ossos =',\n  '.join('{n:%r, pai:%s, p:[%s]}' % (n, ix[o[1]] if o[1] else -1, ','.join('%.3f' % v for v in o[2])) for n, o in zip(nomes, O))
saida = os.path.join(raiz, 'js', 'data', 'rig-hades.js')
io.open(saida, 'w', encoding='utf-8', newline='\n').write(
    '/* GERADO por tools/rigar-hades.py - nao editar a mao.\n   Esqueleto do Hades 3D (35 ossos) e pesos de pele (4 por vertice), calculados como o "bone heat":\n'
    '   sementes por regiao + pesos harmonicos na malha + limite por distancia. Espada rigida na mao direita. */\n'
    'const RIG_HADES = {ossos:[\n  ' + ossos + '\n],\n'
    "idx:'" + base64.b64encode(top8.tobytes()).decode() + "',\n"
    "pes:'" + base64.b64encode(q8.tobytes()).decode() + "',\n"
    "corte:'" + base64.b64encode(cortados.tobytes()).decode() + "'};\n")
print('gravado', saida, os.path.getsize(saida) // 1024, 'KB')

# ---------- imagem de conferência: osso dominante + pose de teste (skinning linear) ----------
try:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    from matplotlib.collections import PolyCollection
except Exception:
    sys.exit(0)
rng = np.random.RandomState(3); cores = rng.rand(B, 3) * .75 + .2
def rot(eixo, a):
    c, s_ = np.cos(a), np.sin(a)
    return {'x': np.array([[1, 0, 0], [0, c, -s_], [0, s_, c]]), 'y': np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]), 'z': np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]])}[eixo]
pose = {'bracoD': rot('x', -1.4) @ rot('z', -.3), 'antebracoD': rot('x', -.6), 'bracoE': rot('z', 1.1), 'coxaE': rot('x', -.7), 'canelaE': rot('x', .9),
        'asaE1': rot('z', .35) @ rot('y', -.3), 'asaD1': rot('z', -.35) @ rot('y', .3), 'capaE1': rot('x', .4), 'capaD1': rot('x', .4), 'coluna': rot('y', .3), 'cabeca': rot('y', -.3),
        'cabelo1': rot('z', .35), 'cabelo2': rot('z', .3), 'cabelo3': rot('x', .5)}
G = [None] * B   # transformação global de cada osso (R, t) aplicada à pose de repouso
for i, o in enumerate(O):
    Rl = pose.get(o[0], np.eye(3)); pai = ix[o[1]] if o[1] else None
    if pai is None: G[i] = (Rl, A[i] - Rl @ A[i])
    else:
        Rp, tp = G[pai]; Rg = Rp @ Rl; cabeca = Rp @ A[i] + tp
        G[i] = (Rg, cabeca - Rg @ A[i])
Pp = np.zeros_like(P)
for k in range(4):
    bi = top[:, k]; wk = tw[:, k]
    Rs = np.stack([G[b][0] for b in range(B)]); ts = np.stack([G[b][1] for b in range(B)])
    Pp += wk[:, None] * (np.einsum('nij,nj->ni', Rs[bi], P) + ts[bi])
fig, axs = plt.subplots(1, 3, figsize=(21, 10), dpi=70)
for ax, (Q, a, tit) in zip(axs, [(P, 0, 'osso dominante (frente)'), (P, 2, 'osso dominante (lado)'), (Pp, 0, 'pose de teste (frente)')]):
    tri = Q[I]; d = 2 if a == 0 else 0; o_ = np.argsort(tri[:, :, d].mean(1))
    cor = cores[top[I[:, 0], 0]]
    n_ = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n_ /= np.linalg.norm(n_, axis=1, keepdims=True) + 1e-9
    cor = cor * (np.abs(n_[:, d:d + 1]) * .6 + .4)
    ax.add_collection(PolyCollection(tri[o_][:, :, [a, 1]], facecolors=np.clip(cor[o_], 0, 1), edgecolors='none'))
    ax.set_xlim(-1.1, 1.1); ax.set_ylim(-.05, 2.6); ax.set_aspect('equal'); ax.set_title(tit); ax.set_facecolor('#1b2030')
    for i, nn in enumerate(nomes):
        if a == 0 and Q is P: ax.text(A[i, 0], A[i, 1], nn, fontsize=6, color='white')
plt.tight_layout(); plt.savefig(os.path.join(raiz, 'tools', 'rig-hades-debug.png'))
print('imagem: tools/rig-hades-debug.png')
