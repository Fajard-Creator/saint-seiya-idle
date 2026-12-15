"""Auto-rig da Harpia 3D (v0.48, PDF V3 requisito 11) — esqueleto de ave-mulher + pesos de pele, sem programas pagos.

A forma 'harpia' (js/data/modelos-monstros.js) é UMA malha só, saída do Hunyuan3D a partir da pintura do monstro: de pé,
asas fechadas na vertical (ganchos no alto, penas longas pendendo até os joelhos), garras abertas. Ela encara +z do modelo
(medido no jogo); o esqueleto é escrito no referencial do corpo (u = frente, v = direita dela, y = cima).

Mesmo método do tools/rigar-lobo.py ("bone heat"): sementes por região, pesos harmônicos na malha (Laplace) e limite pela
distância ao osso. Quatro ossos por vértice. Juntas medidas em fatias de 10 cm da malha.

Saída: js/data/rig-harpia.js  (RIG_HARPIA = {ossos:[{n, pai, p:[x,y,z]}], idx, pes, frente:[x,z], lado:[x,z]})
       <pasta de depuração>/rig-harpia-*.png (cores por osso dominante e poses de teste)
Uso:   python -I tools/rigar-harpia.py [pasta-de-depuracao] [--teste] [--fotos]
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
m_ = re.search(r"'harpia':\{caixa:\[\[([^\]]+)\],\[([^\]]+)\]\], idx32:(true|false), pos:'([^']+)', idx:'([^']+)'", src)
mn = np.array([float(v) for v in m_.group(1).split(',')]); mx = np.array([float(v) for v in m_.group(2).split(',')])
q = np.frombuffer(base64.b64decode(m_.group(4)), dtype=np.int16).astype(np.float64).reshape(-1, 3)
P = mn + (q + 32768) / 65535 * (mx - mn)                      # mesma decodificação do jogo (decodificarModeloIA)
I = np.frombuffer(base64.b64decode(m_.group(5)), dtype=np.uint32 if m_.group(3) == 'true' else np.uint16).astype(np.int64).reshape(-1, 3)
N = len(P)
SUAVE = 4

# ---------- referencial do corpo ----------
# a harpia encara +z do modelo (medido no jogo); o eixo principal da malha é a envergadura (x)
F = np.array([0., 1.]); R = np.array([-F[1], F[0]])   # R = direita da harpia (-x)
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
# medido em fatias de 10 cm. As asas estão fechadas na vertical: o "braço" vai do ombro ao gancho do alto e as penas
# longas pendem da borda até a altura do joelho.
def asa(l, s):
    return [('asa' + l,   'coluna',    (.1, 1.55, .15 * s), (.15, 1.75, .45 * s)),
            ('ponta' + l, 'asa' + l,   (.15, 1.75, .45 * s), (.25, 2.12, .5 * s)),
            ('penas' + l, 'asa' + l,   (.15, 1.65, .62 * s), (.12, .55, .62 * s))]
O = [
    ('raiz',     None,      (0, .9, 0),        (0, 1.25, 0)),
    ('coluna',   'raiz',    (0, 1.25, 0),      (.08, 1.6, 0)),
    ('pescoco',  'coluna',  (.08, 1.6, -.03),  (.2, 1.72, -.05)),
    ('cabeca',   'pescoco', (.2, 1.72, -.05),  (.35, 1.92, -.08)),
] + asa('D', 1) + asa('E', -1) + [
    ('coxaD',    'raiz',    (0, .92, .12),     (.08, .6, .25)),
    ('canelaD',  'coxaD',   (.08, .6, .25),    (-.05, .3, .35)),
    ('garraD',   'canelaD', (-.05, .3, .35),   (.18, .03, .4)),
    ('coxaE',    'raiz',    (0, .92, -.12),    (.2, .62, -.2)),
    ('canelaE',  'coxaE',   (.2, .62, -.2),    (-.25, .25, -.15)),
    ('garraE',   'canelaE', (-.25, .25, -.15), (-.15, .03, -.25)),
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
semear('cabeca', (y > 1.68) & (np.abs(v) < .28) & (u > .1))
for s, lado in ((v > .02, 'D'), (v < -.02, 'E')):
    semear('ponta' + lado, (y > 1.88) & (np.abs(v) > .25) & s)
    semear('penas' + lado, (np.abs(v) > .5) & (y > .45) & (y < 1.55) & s)
    semear('asa' + lado, (D[:, ix['asa' + lado]] < .13) & (np.abs(v) > .15) & (y > 1.45) & s)
    semear('garra' + lado, (D[:, ix['garra' + lado]] < .1) & (y < .2) & s)
    semear('canela' + lado, (D[:, ix['canela' + lado]] < .09) & (y < .55) & (y >= .2) & s & (np.abs(v) < .45))
    semear('coxa' + lado, (D[:, ix['coxa' + lado]] < .1) & (y < .8) & (y >= .58) & s & (np.abs(v) < .4))
tr = [ix[k] for k in ('raiz', 'coluna', 'pescoco')]
mais_perto = np.array(tr)[np.argmin(D[:, tr], 1)]
reg = (sem < 0) & (y > .85) & (y < 1.66) & (np.abs(v) < .3) & (D[:, tr].min(1) < .4)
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
raio.update({'cabeca': .32, 'pescoco': .3, 'coluna': .45, 'raiz': .45,
             'asaD': .3, 'asaE': .3, 'pontaD': .25, 'pontaE': .25, 'penasD': .3, 'penasE': .3,
             'coxaD': .2, 'coxaE': .2, 'canelaD': .15, 'canelaE': .15, 'garraD': .16, 'garraE': .16})
Rr = np.array([raio[n] for n in nomes])
Wt = Wt * np.clip(1 - (D - Rr * .45) / (Rr * .55), 0, 1) ** 2
Wt[ss] = Ws
soma = Wt.sum(1, keepdims=True); vazio = soma[:, 0] < 1e-6
Wt[vazio] = prior[vazio]; Wt /= Wt.sum(1, keepdims=True)
LADO = ('asa', 'ponta', 'penas', 'coxa', 'canela', 'garra')
def limpar(Wt):
    for lado, s in (('D', v < -.05), ('E', v > .05)):
        for k in LADO: Wt[s, ix[k + lado]] = 0
    Wt[np.ix_(y > .85, [ix[k] for k in ('canelaD', 'canelaE', 'garraD', 'garraE')])] = 0
    Wt[np.ix_(y > 1.0, [ix['coxaD'], ix['coxaE']])] = 0
    Wt[np.ix_(np.abs(v) < .12, [ix[k + l] for k in ('asa', 'ponta', 'penas') for l in 'DE'])] = 0
    Wt[np.ix_(y < 1.6, [ix['cabeca']])] = 0
    z = Wt.sum(1) < 1e-6; Wt[z] = prior[z]
    Wt /= Wt.sum(1, keepdims=True)
    return Wt
Wt = limpar(Wt)
Wn = sp.diags(1 / np.maximum(1e-9, np.asarray(W.sum(1)).ravel())) @ W
firme = np.isin(sem, [ix[k] for k in ('garraD', 'garraE', 'cabeca', 'pontaD', 'pontaE')])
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
    X_ = (1, 0, 0)   # girar em torno de u (frente): + abaixa o lado direito
    testes = {'repouso': {},
      'bate': {'asaD': (X_, -.7), 'asaE': (X_, .7), 'pontaD': (X_, -.4), 'pontaE': (X_, .4)},
      'mergulho': {'raiz': (Z, -.6), 'asaD': (Z, -.6), 'asaE': (Z, -.6), 'coxaD': (Z, .9), 'coxaE': (Z, .9), 'canelaD': (Z, .5), 'canelaE': (Z, .5), 'cabeca': (Z, -.3)}}
    for nome_, angs in testes.items():
        Ld = pose(angs); a = render(Ld, 0, 1, 2, 1, cores); b = render(Ld, 2, 1, 0, -1, cores)
        out = Image.new('RGB', (a.width + b.width, a.height)); out.paste(a, (0, 0)); out.paste(b, (a.width, 0)); out.save(os.path.join(dbg, 'rig-harpia-%s.png' % nome_))

# ---------- grava ----------
Pm = mundo(A)
ossos = ',\n  '.join('{n:%r, pai:%s, p:[%s]}' % (n, ix[o[1]] if o[1] else -1, ','.join('%.3f' % c for c in Pm[i])) for i, (n, o) in enumerate(zip(nomes, O)))
saida = os.path.join(dbg if '--teste' in sys.argv else os.path.join(raiz, 'js', 'data'), 'rig-harpia.js')
io.open(saida, 'w', encoding='utf-8', newline='\n').write(
    '/* GERADO por tools/rigar-harpia.py - nao editar a mao.\n   Esqueleto da Harpia 3D (%d ossos: tronco, pescoco, cabeca, 3 por asa e 3 por perna) e pesos de pele\n'
    '   (4 por vertice): sementes por regiao + pesos harmonicos na malha + limite por distancia.\n'
    '   frente/lado = direcao do rosto e da direita da harpia no plano xz do modelo. */\n'
    'const RIG_HARPIA = {frente:[%.4f,%.4f], lado:[%.4f,%.4f], ossos:[\n  %s],\n  idx:\'%s\',\n  pes:\'%s\'};\n' % (
        B, F[0], F[1], R[0], R[1], ossos, base64.b64encode(top8.tobytes()).decode(), base64.b64encode(q8.tobytes()).decode()))
print('gravado', saida, os.path.getsize(saida) // 1024, 'KB')
