"""Auto-rig do Lobo 3D (v0.46, PDF V3 requisito 11) — esqueleto de quadrúpede + pesos de pele, sem programas pagos.

A forma 'lobo' (js/data/modelos-monstros.js) é UMA malha só, saída do Hunyuan3D a partir da pintura do monstro: lobo de
pé, em passo, com a cauda erguida e enrolada sobre o lombo. O corpo NÃO está alinhado aos eixos: o focinho aponta
para (x .61, z .80), achado pelo eixo principal da malha. O esqueleto é escrito no referencial do próprio corpo
(u = para a frente, v = para a direita do lobo, y = cima) e convertido para o do modelo na gravação.

Mesmo método do tools/rigar-quimera.py ("bone heat"): sementes por região, pesos harmônicos na malha (Laplace) e
limite pela distância ao osso. Quatro ossos por vértice. Juntas medidas nas vistas ortográficas da malha
(posição das patas por faixa de altura; cabeça em u .75–1.24; cauda em y 1.5–2.25).

Saída: js/data/rig-lobo.js  (RIG_LOBO = {ossos:[{n, pai, p:[x,y,z]}], idx, pes, frente:[x,z], lado:[x,z]})
       <pasta de depuração>/rig-lobo-*.png (cores por osso dominante e poses de teste)
Uso:   python -I tools/rigar-lobo.py [pasta-de-depuracao] [--teste]
"""
import base64, io, os, re, sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if not os.path.exists(os.path.join(raiz, 'js', 'data', 'modelos-monstros.js')):
    raiz = 'C:/Users/perse/Documents/agora-dos-herois'
args = [a for a in sys.argv[1:] if not a.startswith('--')]
dbg = args[0] if args else os.path.join(raiz, 'tools')
src = io.open(os.path.join(raiz, 'js', 'data', 'modelos-monstros.js'), encoding='utf-8').read()
m_ = re.search(r"'lobo':\{caixa:\[\[([^\]]+)\],\[([^\]]+)\]\], idx32:(true|false), pos:'([^']+)', idx:'([^']+)'", src)
mn = np.array([float(v) for v in m_.group(1).split(',')]); mx = np.array([float(v) for v in m_.group(2).split(',')])
q = np.frombuffer(base64.b64decode(m_.group(4)), dtype=np.int16).astype(np.float64).reshape(-1, 3)
P = mn + (q + 32768) / 65535 * (mx - mn)                      # mesma decodificação do jogo (decodificarModeloIA)
I = np.frombuffer(base64.b64decode(m_.group(5)), dtype=np.uint32 if m_.group(3) == 'true' else np.uint16).astype(np.int64).reshape(-1, 3)
N = len(P)
SUAVE = 4

# ---------- referencial do corpo ----------
F = np.array([.606, .796]); F /= np.linalg.norm(F); R = np.array([-F[1], F[0]])   # R = direita do lobo
C0 = np.array([0., 0.])
def local(Pw):
    d = Pw[:, [0, 2]] - C0
    return np.stack([d @ F, Pw[:, 1], d @ R], 1)
def mundo(L):
    L = np.asarray(L, dtype=np.float64).reshape(-1, 3)
    xz = C0 + L[:, :1] * F + L[:, 2:] * R
    return np.stack([xz[:, 0], L[:, 1], xz[:, 1]], 1)
L = local(P); u, y, v = L[:, 0], L[:, 1], L[:, 2]

# ---------- esqueleto (u, y, v): nome, pai, cabeça do osso, ponta ----------
O = [
    ('raiz',     None,      (-.45, 1.0, .02),   (-.05, 1.08, .02)),
    ('coluna',   'raiz',    (-.05, 1.08, .02),  (.40, 1.12, .02)),
    ('pescoco',  'coluna',  (.40, 1.12, .02),   (.74, 1.15, 0)),
    ('cabeca',   'pescoco', (.74, 1.15, 0),     (1.22, .95, 0)),
    ('mandib',   'cabeca',  (.86, .9, 0),       (1.18, .8, 0)),
    # patas dianteiras (D = direita, v > 0)
    ('bracoD',   'coluna',  (.38, .95, .28),    (.37, .52, .44)),
    ('antebD',   'bracoD',  (.37, .52, .44),    (.40, .17, .52)),
    ('mFD',      'antebD',  (.40, .17, .52),    (.56, .03, .50)),
    ('bracoE',   'coluna',  (.48, .95, -.22),   (.49, .52, -.36)),
    ('antebE',   'bracoE',  (.49, .52, -.36),   (.53, .19, -.37)),
    ('mFE',      'antebE',  (.53, .19, -.37),   (.66, .03, -.40)),
    # patas traseiras
    ('coxaD',    'raiz',    (-.50, .95, .22),   (-.68, .50, .28)),
    ('canelaD',  'coxaD',   (-.68, .50, .28),   (-.58, .20, .36)),
    ('mTD',      'canelaD', (-.58, .20, .36),   (-.40, .03, .41)),
    ('coxaE',    'raiz',    (-.30, .95, -.18),  (-.30, .50, -.28)),
    ('canelaE',  'coxaE',   (-.30, .50, -.28),  (-.18, .19, -.37)),
    ('mTE',      'canelaE', (-.18, .19, -.37),  (-.05, .03, -.44)),
    # cauda erguida e enrolada
    ('cauda1',   'raiz',    (-.62, 1.25, 0),    (-.86, 1.62, -.04)),
    ('cauda2',   'cauda1',  (-.86, 1.62, -.04), (-.84, 2.0, -.08)),
    ('cauda3',   'cauda2',  (-.84, 2.0, -.08),  (-.45, 2.2, -.08)),
]
nomes = [o[0] for o in O]; B = len(O); ix = {n: i for i, n in enumerate(nomes)}
A = np.array([o[2] for o in O], dtype=np.float64); Bt = np.array([o[3] for o in O], dtype=np.float64)

def dist_seg(a, b):
    ab = b - a; t = np.clip(((L - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(L - (a + t[:, None] * ab), axis=1), t
D = np.zeros((N, B)); T = np.zeros((N, B))
for i in range(B): D[:, i], T[:, i] = dist_seg(A[i], Bt[i])

# ---------- sementes por região ----------
sem = -np.ones(N, dtype=np.int64)
def semear(nome, m):
    sem[m & (sem < 0)] = ix[nome]
dir_, esq_ = v > .02, v < -.02
semear('cauda3', (y > 2.0) & (u < -.2))
semear('cauda2', (y > 1.68) & (u < -.45))
semear('cauda1', (y > 1.38) & (u < -.5))
semear('mandib', (u > .86) & (y < .92) & (y > .72) & (np.abs(v) < .25))
semear('cabeca', (u > .8) & (y >= .92))
for s, lado in ((dir_, 'D'), (esq_, 'E')):
    semear('mF' + lado, (D[:, ix['mF' + lado]] < .12) & (y < .12) & (u > .2) & s)
    semear('mT' + lado, (D[:, ix['mT' + lado]] < .12) & (y < .12) & (u < .1) & s)
    semear('anteb' + lado, (D[:, ix['anteb' + lado]] < .12) & (y < .45) & (y >= .1) & (u > .2) & s)
    semear('canela' + lado, (D[:, ix['canela' + lado]] < .12) & (y < .45) & (y >= .1) & (u < .1) & s)
    semear('braco' + lado, (D[:, ix['braco' + lado]] < .13) & (y < .72) & (y >= .45) & (u > .2) & s)
    semear('coxa' + lado, (D[:, ix['coxa' + lado]] < .15) & (y < .75) & (y >= .45) & (u < .1) & s)
semear('pescoco', (D[:, ix['pescoco']] < .3) & (u > .5) & (u <= .8) & (y > .8))
tr = [ix[k] for k in ('raiz', 'coluna', 'pescoco')]
mais_perto = np.array(tr)[np.argmin(D[:, tr], 1)]
reg = (sem < 0) & (y > .78) & (y < 1.7) & (u > -.75) & (u < .8) & (D[:, tr].min(1) < .55)
sem[reg] = mais_perto[reg]
print('sementes por osso:', {n: int((sem == i).sum()) for i, n in enumerate(nomes)})
print('vértices com semente: %.1f%%' % (100 * (sem >= 0).mean()))

# ---------- pesos harmônicos ----------
e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.sort(e, axis=1); e = np.unique(e, axis=0)
w = 1 / np.maximum(1e-4, np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1))
W = sp.coo_matrix((np.concatenate([w, w]), (np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]))), shape=(N, N)).tocsr()
Lp = sp.diags(np.asarray(W.sum(1)).ravel()) - W
prior = 1 / (D + .03) ** 3; prior /= prior.sum(1, keepdims=True)
lam_ = 1e-3 * float(np.median(np.asarray(W.sum(1)).ravel()))
uu = np.where(sem < 0)[0]; ss = np.where(sem >= 0)[0]
Ws = np.zeros((len(ss), B)); Ws[np.arange(len(ss)), sem[ss]] = 1
Luu = (Lp[uu][:, uu] + lam_ * sp.identity(len(uu))).tocsc(); Lus = Lp[uu][:, ss]
Wu = spl.splu(Luu).solve(-(Lus @ Ws) + lam_ * prior[uu])
Wt = np.zeros((N, B)); Wt[ss] = Ws; Wt[uu] = np.clip(Wu, 0, None)
raio = {n: .4 for n in nomes}
raio.update({'cabeca': .4, 'mandib': .2, 'pescoco': .45, 'coluna': .55, 'raiz': .5,
             'bracoD': .24, 'bracoE': .24, 'antebD': .16, 'antebE': .16, 'mFD': .16, 'mFE': .16,
             'coxaD': .28, 'coxaE': .28, 'canelaD': .17, 'canelaE': .17, 'mTD': .16, 'mTE': .16,
             'cauda1': .3, 'cauda2': .3, 'cauda3': .3})
Rr = np.array([raio[n] for n in nomes])
Wt = Wt * np.clip(1 - (D - Rr * .45) / (Rr * .55), 0, 1) ** 2
Wt[ss] = Ws
soma = Wt.sum(1, keepdims=True); vazio = soma[:, 0] < 1e-6
Wt[vazio] = prior[vazio]; Wt /= Wt.sum(1, keepdims=True)
PATAS = ('braco', 'anteb', 'mF', 'coxa', 'canela', 'mT')
def limpar(Wt):
    for lado, s in (('D', v < -.08), ('E', v > .08)):
        for k in PATAS: Wt[s, ix[k + lado]] = 0
    Wt[np.ix_(y > .9, [ix[k] for k in ('antebD', 'antebE', 'mFD', 'mFE', 'canelaD', 'canelaE', 'mTD', 'mTE')])] = 0
    Wt[np.ix_(u < .4, [ix[k] for k in ('bracoD', 'bracoE', 'antebD', 'antebE', 'mFD', 'mFE')])] *= (u[u < .4, None] > .05)
    Wt[np.ix_(u > .15, [ix[k] for k in ('coxaD', 'coxaE', 'canelaD', 'canelaE', 'mTD', 'mTE')])] = 0
    Wt[np.ix_(y < 1.2, [ix['cauda1'], ix['cauda2'], ix['cauda3']])] = 0
    Wt[np.ix_(u < .7, [ix['cabeca'], ix['mandib']])] = 0
    z = Wt.sum(1) < 1e-6; Wt[z] = prior[z]
    Wt /= Wt.sum(1, keepdims=True)
    return Wt
Wt = limpar(Wt)
Wn = sp.diags(1 / np.maximum(1e-9, np.asarray(W.sum(1)).ravel())) @ W
firme = np.isin(sem, [ix[k] for k in ('mFD', 'mFE', 'mTD', 'mTE', 'cauda3')])
for _ in range(SUAVE):
    Wm = Wn @ Wt
    Wt = np.where(firme[:, None], Wt, .5 * Wt + .5 * Wm)
Wt = limpar(Wt)
top = np.argsort(-Wt, axis=1)[:, :4]; tw = np.take_along_axis(Wt, top, 1); tw /= tw.sum(1, keepdims=True)
q8 = np.floor(tw * 255).astype(np.int64); q8[:, 0] += 255 - q8.sum(1)
top8 = top.astype(np.uint8); q8 = q8.astype(np.uint8)
print('osso dominante (vértices):', {n: int((top[:, 0] == i).sum()) for i, n in enumerate(nomes)})

# ---------- depuração: cores por osso e poses de teste (skinning linear em numpy) ----------
def rot(eixo, ang):
    k = np.asarray(eixo, float); k = k / np.linalg.norm(k)
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
def pose(angs):
    M = [None] * B
    for i, o in enumerate(O):
        Rl = rot(*angs[o[0]]) if o[0] in angs else np.eye(3)
        if o[1] is None: M[i] = (Rl, A[i] - Rl @ A[i])
        else:
            Rp, tp = M[ix[o[1]]]; Rg = Rp @ Rl
            M[i] = (Rg, Rp @ A[i] + tp - Rg @ A[i])
    out = np.zeros_like(L)
    for j in range(4):
        b = top[:, j]; wj = tw[:, j][:, None]
        Rg = np.stack([M[k][0] for k in range(B)])[b]; tg = np.stack([M[k][1] for k in range(B)])[b]
        out += wj * (np.einsum('nij,nj->ni', Rg, L) + tg)
    return out
def render(Lx, ia, ib, ic, sinal, cores, S=200):
    from PIL import Image, ImageDraw
    a, b, c = Lx[:, ia], Lx[:, ib], Lx[:, ic] * sinal
    lo = np.array([-1.4, -.1]) if ia == 0 else np.array([-1.0, -.1]); W_ = int(2.8 * S) if ia == 0 else int(2.0 * S); H_ = int(2.5 * S)
    im = Image.new('RGB', (W_, H_), (245, 245, 245)); g = ImageDraw.Draw(im)
    X = (a - lo[0]) * S; Y = H_ - (b - lo[1]) * S
    T3 = Lx[I]; n = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    luz = np.zeros(3); luz[ic] = sinal * .8; luz[ib] = .5; luz /= np.linalg.norm(luz); sh = .45 + .55 * np.abs(n @ luz)
    for t in np.argsort(c[I].mean(1)):
        col = cores[I[t]].mean(0) * sh[t]; g.polygon([(X[j], Y[j]) for j in I[t]], fill=tuple(int(255 * x) for x in col))
    return im
if '--fotos' in sys.argv:
    from PIL import Image
    pal = np.random.RandomState(5).rand(B, 3) * .7 + .3; cores = pal[top[:, 0]]
    Z = (0, 0, 1)   # girar em torno de v: levantar/abaixar para a frente
    testes = {'repouso': {},
      'passo': {'bracoD': (Z, .35), 'antebD': (Z, -.6), 'bracoE': (Z, -.3), 'coxaD': (Z, -.3), 'canelaD': (Z, .4), 'coxaE': (Z, .3)},
      'bote': {'raiz': (Z, -.12), 'coluna': (Z, -.1), 'pescoco': (Z, -.25), 'cabeca': (Z, .1), 'mandib': (Z, -.45),
               'bracoD': (Z, .7), 'antebD': (Z, -.3), 'bracoE': (Z, .7), 'antebE': (Z, -.3), 'coxaD': (Z, -.5), 'coxaE': (Z, -.5),
               'cauda1': (Z, .35), 'cauda2': (Z, .3)}}
    for nome_, angs in testes.items():
        Ld = pose(angs); a = render(Ld, 0, 1, 2, 1, cores); b = render(Ld, 2, 1, 0, -1, cores)
        out = Image.new('RGB', (a.width + b.width, a.height)); out.paste(a, (0, 0)); out.paste(b, (a.width, 0)); out.save(os.path.join(dbg, 'rig-lobo-%s.png' % nome_))

# ---------- grava ----------
Pm = mundo(A)
ossos = ',\n  '.join('{n:%r, pai:%s, p:[%s]}' % (n, ix[o[1]] if o[1] else -1, ','.join('%.3f' % c for c in Pm[i])) for i, (n, o) in enumerate(zip(nomes, O)))
saida = os.path.join(dbg if '--teste' in sys.argv else os.path.join(raiz, 'js', 'data'), 'rig-lobo.js')
io.open(saida, 'w', encoding='utf-8', newline='\n').write(
    '/* GERADO por tools/rigar-lobo.py - nao editar a mao.\n   Esqueleto do Lobo 3D (%d ossos: tronco, pescoco, cabeca, mandibula, 4 patas e cauda) e pesos de pele\n'
    '   (4 por vertice): sementes por regiao + pesos harmonicos na malha + limite por distancia.\n'
    '   frente/lado = direcao do focinho e da direita do lobo no plano xz do modelo. */\n'
    'const RIG_LOBO = {frente:[%.4f,%.4f], lado:[%.4f,%.4f], ossos:[\n  %s],\n  idx:\'%s\',\n  pes:\'%s\'};\n' % (
        B, F[0], F[1], R[0], R[1], ossos, base64.b64encode(top8.tobytes()).decode(), base64.b64encode(q8.tobytes()).decode()))
print('gravado', saida, os.path.getsize(saida) // 1024, 'KB')
