"""Auto-rig da Quimera 3D (v0.26) — esqueleto de quadrúpede + pesos de pele, sem programas pagos.

A forma 'quimera' (js/data/modelos-monstros.js) é UMA malha só, saída do Hunyuan3D a partir da pintura do monstro:
leão de pé em três-quartos, cabeça de cabra nas costas, asas e a cauda-serpente erguida. O corpo NÃO está alinhado
aos eixos: o focinho aponta para (x .63, z .78). O esqueleto é escrito no referencial do próprio corpo
(u = para a frente, v = para a direita do leão, y = cima) e convertido para o do modelo na gravação.

Mesmo método do tools/rigar-hades.py ("bone heat"): sementes por região, pesos harmônicos na malha (Laplace) e
limite pela distância ao osso. Quatro ossos por vértice.

Saída: js/data/rig-quimera.js  (RIG_QUIMERA = {ossos:[{n, pai, p:[x,y,z]}], idx, pes, frente:[x,z], lado:[x,z]})
       <pasta de depuração>/rig-quimera-*.png (cores por osso dominante e uma pose de teste)
Uso:   python -I tools/rigar-quimera.py [pasta-de-depuracao]
"""
import base64, io, os, re, sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if not os.path.exists(os.path.join(raiz, 'js', 'data', 'modelos-monstros.js')):
    raiz = 'C:/Users/perse/Documents/agora-dos-herois'
dbg = sys.argv[1] if len(sys.argv) > 1 else os.path.join(raiz, 'tools')
src = io.open(os.path.join(raiz, 'js', 'data', 'modelos-monstros.js'), encoding='utf-8').read()
m_ = re.search(r"'quimera':\{caixa:\[\[([^\]]+)\],\[([^\]]+)\]\], idx32:(true|false), pos:'([^']+)', idx:'([^']+)'", src)
mn = np.array([float(v) for v in m_.group(1).split(',')]); mx = np.array([float(v) for v in m_.group(2).split(',')])
q = np.frombuffer(base64.b64decode(m_.group(4)), dtype=np.int16).astype(np.float64).reshape(-1, 3)
P = mn + (q + 32768) / 65535 * (mx - mn)                      # mesma decodificação do jogo (decodificarModeloIA)
I = np.frombuffer(base64.b64decode(m_.group(5)), dtype=np.uint32 if m_.group(3) == 'true' else np.uint16).astype(np.int64).reshape(-1, 3)
N = len(P)
SUAVE = 4   # passadas de suavização dos pesos

# ---------- referencial do corpo ----------
F = np.array([.63, .78]); F /= np.linalg.norm(F); R = np.array([-F[1], F[0]])   # R = F x cima (direita do leão)
C0 = np.array([0., .09])                                                          # meio das quatro patas no chão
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
    ('raiz',      None,       (-.62, .95, 0),     (-.30, 1.0, 0)),
    ('coluna',    'raiz',     (-.30, 1.0, 0),     (.10, 1.05, 0)),
    ('peito',     'coluna',   (.10, 1.05, 0),     (.45, 1.0, 0)),
    ('pescoco',   'peito',    (.45, 1.0, 0),      (.66, 1.0, -.04)),
    ('cabeca',    'pescoco',  (.66, 1.0, -.04),   (1.02, .95, -.05)),
    # patas da frente (D = direita do leão, v > 0)
    ('bracoD',    'peito',    (.46, .9, .26),     (.30, .45, .31)),
    ('antebD',    'bracoD',   (.30, .45, .31),    (.52, .09, .37)),
    ('mFD',       'antebD',   (.52, .09, .37),    (.70, .02, .39)),
    ('bracoE',    'peito',    (.50, .9, -.25),    (.32, .45, -.31)),
    ('antebE',    'bracoE',   (.32, .45, -.31),   (.62, .09, -.37)),
    ('mFE',       'antebE',   (.62, .09, -.37),   (.80, .02, -.39)),
    # patas de trás
    ('coxaD',     'raiz',     (-.60, .92, .2),    (-.46, .58, .21)),
    ('canelaD',   'coxaD',    (-.46, .58, .21),   (-.71, .28, .30)),
    ('metaD',     'canelaD',  (-.71, .28, .30),   (-.58, .07, .40)),
    ('mTD',       'metaD',    (-.58, .07, .40),   (-.44, .02, .41)),
    ('coxaE',     'raiz',     (-.68, .92, -.2),   (-.52, .58, -.21)),
    ('canelaE',   'coxaE',    (-.52, .58, -.21),  (-.85, .27, -.28)),
    ('metaE',     'canelaE',  (-.85, .27, -.28),  (-.76, .07, -.40)),
    ('mTE',       'metaE',    (-.76, .07, -.40),  (-.62, .02, -.41)),
    # cauda-serpente (da anca para trás, sobe e volta para a frente; a cabeça da serpente olha para a frente)
    ('cauda1',    'raiz',     (-.78, .95, 0),     (-1.05, 1.15, .08)),
    ('cauda2',    'cauda1',   (-1.05, 1.15, .08), (-1.08, 1.38, .14)),
    ('cauda3',    'cauda2',   (-1.08, 1.38, .14), (-.88, 1.58, .2)),
    ('cauda4',    'cauda3',   (-.88, 1.58, .2),   (-.66, 1.82, .27)),
    ('cobra',     'cauda4',   (-.66, 1.82, .27),  (-.42, 2.02, .3)),
    # cabeça de cabra nas costas (com os chifres)
    ('cabraP',    'coluna',   (.02, 1.25, -.02),  (.20, 1.52, -.06)),
    ('cabra',     'cabraP',   (.20, 1.52, -.06),  (.46, 1.66, -.12)),
    # asas (E = esquerda do leão, v < 0, a grande)
    ('asaE1',     'coluna',   (-.15, 1.32, -.28), (-.15, 1.55, -.72)),
    ('asaE2',     'asaE1',    (-.15, 1.55, -.72), (-.15, 1.2, -.98)),
    ('asaD1',     'coluna',   (-.10, 1.30, .28),  (-.08, 1.45, .62)),
    ('asaD2',     'asaD1',    (-.08, 1.45, .62),  (-.05, 1.1, .76)),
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
dir_, esq_ = v > .04, v < -.04
# serpente e cabra primeiro (são as pontas mais altas)
semear('cobra', (y > 1.9) & (u < -.3) & (v > .05))
semear('cabra', (y > 1.5) & (u > -.3) & (u < .6) & (np.abs(v) < .42) & ~((u < -.3)))
semear('cabraP', (y > 1.36) & (y <= 1.5) & (u > -.1) & (u < .45) & (np.abs(v) < .3))
for k in ('cauda4', 'cauda3', 'cauda2', 'cauda1'):
    semear(k, (D[:, ix[k]] < .1) & (u < -.6) & (np.abs(v) < .4))
# asas: fora da largura do corpo, acima do lombo, atrás da juba
semear('asaE2', (v < -.8) & (y > .95) & (u < .35))
semear('asaE1', (v < -.5) & (y > 1.05) & (u < .3))
semear('asaD2', (v > .66) & (y > .95) & (u < .3) & (u > -.45))
semear('asaD1', (v > .5) & (y > 1.05) & (u < .3) & (u > -.45))
# patas: de baixo para cima
for s, lado in ((dir_, 'D'), (esq_, 'E')):
    semear('mF' + lado, (D[:, ix['mF' + lado]] < .11) & (y < .1) & (u > .2) & s)
    semear('mT' + lado, (D[:, ix['mT' + lado]] < .11) & (y < .1) & (u < -.2) & s)
    semear('meta' + lado, (D[:, ix['meta' + lado]] < .09) & (y < .3) & (u < -.2) & s)
    semear('anteb' + lado, (D[:, ix['anteb' + lado]] < .1) & (y < .42) & (y >= .06) & (u > 0) & s)
    semear('canela' + lado, (D[:, ix['canela' + lado]] < .1) & (y < .6) & (y >= .22) & (u < -.2) & s)
    semear('coxa' + lado, (D[:, ix['coxa' + lado]] < .12) & (y < .85) & (y >= .5) & (u < -.2) & s)
    semear('braco' + lado, (D[:, ix['braco' + lado]] < .11) & (y < .75) & (y >= .42) & (u > .1) & s)
# cabeça do leão: a cara na frente da juba; a juba fica com pescoço/peito
semear('cabeca', (u > .84) & (y > .7) & (y < 1.25))
semear('pescoco', (D[:, ix['pescoco']] < .2) & (u > .5) & (y > .75))
# tronco: o osso de tronco mais perto (a pele fica a ~.4 da espinha: o leão é largo e a juba maior ainda)
tr = [ix[k] for k in ('raiz', 'coluna', 'peito', 'pescoco')]
mais_perto = np.array(tr)[np.argmin(D[:, tr], 1)]
reg = (sem < 0) & (np.abs(v) < .5) & (y > .62) & (y < 1.45) & (u > -.85) & (u < .84) & (D[:, tr].min(1) < .55)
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
raio.update({'cabeca': .3, 'pescoco': .4, 'peito': .5, 'coluna': .5, 'raiz': .45,
             'bracoD': .22, 'bracoE': .22, 'antebD': .16, 'antebE': .16, 'mFD': .16, 'mFE': .16,
             'coxaD': .26, 'coxaE': .26, 'canelaD': .18, 'canelaE': .18, 'metaD': .15, 'metaE': .15, 'mTD': .15, 'mTE': .15,
             'cauda1': .2, 'cauda2': .18, 'cauda3': .18, 'cauda4': .18, 'cobra': .22, 'cabraP': .2, 'cabra': .45,
             'asaE1': .5, 'asaE2': .5, 'asaD1': .4, 'asaD2': .4})
Rr = np.array([raio[n] for n in nomes])
Wt = Wt * np.clip(1 - (D - Rr * .45) / (Rr * .55), 0, 1) ** 2
Wt[ss] = Ws
soma = Wt.sum(1, keepdims=True); vazio = soma[:, 0] < 1e-6
Wt[vazio] = prior[vazio]; Wt /= Wt.sum(1, keepdims=True)
# patas não puxam o que está longe do chão do lado oposto, e as patas de um lado nunca puxam o outro
for lado, s in (('D', v < -.06), ('E', v > .06)):
    for k in ('braco', 'anteb', 'mF', 'coxa', 'canela', 'meta', 'mT'):
        Wt[s, ix[k + lado]] = 0
Wt[np.ix_(y > .95, [ix[k] for k in ('antebD', 'antebE', 'mFD', 'mFE', 'canelaD', 'canelaE', 'metaD', 'metaE', 'mTD', 'mTE')])] = 0
Wt[np.ix_(y < .9, [ix['asaE1'], ix['asaE2'], ix['asaD1'], ix['asaD2'], ix['cabra'], ix['cabraP'], ix['cobra']])] = 0
zero = Wt.sum(1) < 1e-6; Wt[zero] = prior[zero]
Wt /= Wt.sum(1, keepdims=True)
# a juba fica com o peito: o braço só leva o que está abaixo dela
Wt[np.ix_(y > .72, [ix['bracoD'], ix['bracoE']])] = 0
# suavização: as sementes são 0/1 e deixam fronteiras duras entre ossos vizinhos (triângulos esticados em "espinhos"
# quando a junta dobra). Algumas passadas de média com os vizinhos na malha amaciam a transição; as pontas das patas
# e a cabeça da serpente ficam firmes.
Wn = sp.diags(1 / np.maximum(1e-9, np.asarray(W.sum(1)).ravel())) @ W
firme = np.isin(sem, [ix[k] for k in ('mFD', 'mFE', 'mTD', 'mTE', 'cobra', 'cabra')])
for _ in range(SUAVE):
    Wm = Wn @ Wt
    Wt = np.where(firme[:, None], Wt, .5 * Wt + .5 * Wm)
for lado, s_ in (('D', v < -.06), ('E', v > .06)):
    for k in ('braco', 'anteb', 'mF', 'coxa', 'canela', 'meta', 'mT'):
        Wt[s_, ix[k + lado]] = 0
Wt[np.ix_(y > .72, [ix['bracoD'], ix['bracoE']])] = 0
zero = Wt.sum(1) < 1e-6; Wt[zero] = prior[zero]
Wt /= Wt.sum(1, keepdims=True)
top = np.argsort(-Wt, axis=1)[:, :4]; tw = np.take_along_axis(Wt, top, 1); tw /= tw.sum(1, keepdims=True)
q8 = np.floor(tw * 255).astype(np.int64); q8[:, 0] += 255 - q8.sum(1)
top8 = top.astype(np.uint8); q8 = q8.astype(np.uint8)
print('osso dominante (vértices):', {n: int((top[:, 0] == i).sum()) for i, n in enumerate(nomes)})

# ---------- depuração: cores por osso e pose de teste (skinning linear em numpy) ----------
def rot(eixo, ang):
    eixo = np.asarray(eixo, float); eixo /= np.linalg.norm(eixo); k = eixo
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
def pose(angs):
    """angs: {osso: (eixo_local_uyv, ang)} -> posições deformadas (no referencial u,y,v)"""
    M = [None] * B
    for i, o in enumerate(O):
        Rl = rot(*angs[o[0]]) if o[0] in angs else np.eye(3)
        if o[1] is None: M[i] = (Rl, A[i] - Rl @ A[i])
        else:
            Rp, tp = M[ix[o[1]]]; Rg = Rp @ Rl
            cabeca_ = Rp @ A[i] + tp
            M[i] = (Rg, cabeca_ - Rg @ A[i])
    out = np.zeros_like(L)
    for j in range(4):
        b = top[:, j]; wj = tw[:, j][:, None]
        Rg = np.stack([M[k][0] for k in range(B)])[b]; tg = np.stack([M[k][1] for k in range(B)])[b]
        out += wj * (np.einsum('nij,nj->ni', Rg, L) + tg)
    return out, M
if __name__ == '__main__':
    try:
        from PIL import Image
        import importlib.util
        spec = importlib.util.spec_from_file_location('loc', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'local.py')) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'local.py')) else None
    except Exception:
        spec = None
    if spec:
        loc = importlib.util.module_from_spec(spec); sys.argv_ = sys.argv; sys.argv = ['x', os.path.join(dbg, 'quimera.js')]; spec.loader.exec_module(loc); sys.argv = sys.argv_
        pal = np.random.RandomState(3).rand(B, 3) * .7 + .3
        cores = pal[top[:, 0]]
        ossos_j = [{'n': o[0], 'pai': ix[o[1]] if o[1] else -1, 'p': list(o[2])} for o in O]
        loc.L = L
        a = loc.render(0, 1, 2, cores=cores); b = loc.render(2, 1, 0, cores=cores); c = loc.render(0, 2, 1, sv=-1, oy=280, cores=cores)
        out = Image.new('RGB', (a.width * 3, a.height)); out.paste(a, (0, 0)); out.paste(b, (a.width, 0)); out.paste(c, (a.width * 2, 0)); out.save(os.path.join(dbg, 'rig-quimera-cores.png'))
        U_, V_ = (0, 0, 1), (1, 0, 0)    # eixos: girar em torno de v = levantar/abaixar para a frente; em torno de u = abrir para o lado
        testes = {
            'passo': {'bracoD': ((0, 0, 1), .3), 'antebD': ((0, 0, 1), -.5), 'coxaE': ((0, 0, 1), -.3), 'canelaE': ((0, 0, 1), .45),
                      'bracoE': ((0, 0, 1), -.22), 'coxaD': ((0, 0, 1), .22), 'cabeca': ((0, 0, 1), .25),
                      'cauda2': ((1, 0, 0), .35), 'cauda3': ((1, 0, 0), -.4), 'cobra': ((0, 0, 1), -.4)},
            'asas': {'asaE1': ((1, 0, 0), .4), 'asaE2': ((1, 0, 0), .25), 'asaD1': ((1, 0, 0), -.4), 'asaD2': ((1, 0, 0), -.25),
                     'pescoco': ((0, 0, 1), .3), 'cabra': ((0, 0, 1), .4), 'cauda4': ((0, 0, 1), .5)},
        }
        for nome, angs in testes.items():
            Ld, M = pose(angs)
            loc.L = Ld
            oss = []
            for i, o in enumerate(O):
                Rg, tg = M[i]; oss.append({'n': o[0], 'pai': ix[o[1]] if o[1] else -1, 'p': list(Rg @ A[i] + tg)})
            a = loc.render(0, 1, 2, cores=cores); b = loc.render(2, 1, 0, cores=cores)
            out = Image.new('RGB', (a.width * 2, a.height)); out.paste(a, (0, 0)); out.paste(b, (a.width, 0)); out.save(os.path.join(dbg, 'rig-quimera-%s.png' % nome))
        loc.L = L

# ---------- grava ----------
Pm = mundo(A)
ossos = ',\n  '.join('{n:%r, pai:%s, p:[%s]}' % (n, ix[o[1]] if o[1] else -1, ','.join('%.3f' % c for c in Pm[i])) for i, (n, o) in enumerate(zip(nomes, O)))
saida = os.path.join(dbg if '--teste' in sys.argv else os.path.join(raiz, 'js', 'data'), 'rig-quimera.js')
io.open(saida, 'w', encoding='utf-8', newline='\n').write(
    '/* GERADO por tools/rigar-quimera.py - nao editar a mao.\n   Esqueleto da Quimera 3D (%d ossos: tronco, 4 patas, cauda-serpente, cabeca de cabra e asas) e pesos de pele\n'
    '   (4 por vertice): sementes por regiao + pesos harmonicos na malha + limite por distancia.\n'
    '   frente/lado = direcao do focinho e da direita do leao no plano xz do modelo (o corpo esta em tres-quartos). */\n'
    'const RIG_QUIMERA = {frente:[%.4f,%.4f], lado:[%.4f,%.4f], ossos:[\n  %s],\n  idx:\'%s\',\n  pes:\'%s\'};\n' % (
        B, F[0], F[1], R[0], R[1], ossos, base64.b64encode(top8.tobytes()).decode(), base64.b64encode(q8.tobytes()).decode()))
print('gravado', saida, os.path.getsize(saida) // 1024, 'KB')
