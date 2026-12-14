"""Auto-rig do Minotauro 3D (v0.41) — esqueleto de humanoide com machado rígido + pesos de pele, sem programas pagos.

A forma 'minotauro' (js/data/modelos-monstros.js) é UMA malha só (corpo e machado grudados), saída do Hunyuan3D a partir da
pintura: de pé em três-quartos, segurando o machado com as duas mãos. O corpo NÃO está alinhado
aos eixos: o rosto aponta para (x .71, z .70). O esqueleto é escrito no referencial do próprio corpo
(u = para a frente, v = para a direita dele, y = cima) e convertido para o do modelo na gravação.

Mesmo método do tools/rigar-hades.py ("bone heat"): sementes por região, pesos harmônicos na malha (Laplace) e
limite pela distância ao osso. Quatro ossos por vértice.

Saída: js/data/rig-minotauro.js  (RIG_MINOTAURO = {ossos:[{n, pai, p:[x,y,z]}], idx, pes, corte, frente:[x,z], lado:[x,z]})
       <pasta de depuração>/rig-minotauro-*.png (cores por osso dominante e uma pose de teste)
Uso:   python -I tools/rigar-minotauro.py [pasta-de-depuracao]  (com --teste grava o .js na pasta de depuração)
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
m_ = re.search(r"'minotauro':\{caixa:\[\[([^\]]+)\],\[([^\]]+)\]\], idx32:(true|false), pos:'([^']+)', idx:'([^']+)'", src)
mn = np.array([float(v) for v in m_.group(1).split(',')]); mx = np.array([float(v) for v in m_.group(2).split(',')])
q = np.frombuffer(base64.b64decode(m_.group(4)), dtype=np.int16).astype(np.float64).reshape(-1, 3)
P = mn + (q + 32768) / 65535 * (mx - mn)                      # mesma decodificação do jogo (decodificarModeloIA)
I = np.frombuffer(base64.b64decode(m_.group(5)), dtype=np.uint32 if m_.group(3) == 'true' else np.uint16).astype(np.int64).reshape(-1, 3)
N = len(P)
SUAVE = 4   # passadas de suavização dos pesos

# ---------- referencial do corpo ----------
F = np.array([.71, .70]); F /= np.linalg.norm(F); R = np.array([-F[1], F[0]])   # R = F x cima (direita do leão)
C0 = np.array([-.04, .05])                                                          # meio das quatro patas no chão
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
    ('raiz',     None,       (-.15, .9, 0),      (-.1, 1.3, 0)),
    ('coluna',   'raiz',     (-.1, 1.3, 0),      (-.1, 1.62, 0)),
    ('peito',    'coluna',   (-.1, 1.62, 0),     (-.05, 1.85, 0)),
    ('cabeca',   'peito',    (-.05, 1.85, 0),    (.45, 2.0, 0)),
    ('ombroD',   'peito',    (-.1, 1.7, .25),    (-.1, 1.7, .5)),
    ('bracoD',   'ombroD',   (-.1, 1.7, .5),     (-.1, 1.3, .64)),
    ('antebD',   'bracoD',   (-.1, 1.3, .64),    (.05, 1.0, .56)),
    ('maoD',     'antebD',   (.05, 1.0, .56),    (.15, .92, .55)),
    ('machado',  'maoD',     (.1, .95, .55),     (.5, 1.35, -.05)),
    ('ombroE',   'peito',    (-.15, 1.7, -.25),  (-.25, 1.7, -.5)),
    ('bracoE',   'ombroE',   (-.25, 1.7, -.5),   (-.38, 1.35, -.55)),
    ('antebE',   'bracoE',   (-.38, 1.35, -.55), (-.05, 1.08, -.4)),
    ('maoE',     'antebE',   (-.05, 1.08, -.4),  (.12, 1.05, -.38)),
    ('coxaD',    'raiz',     (-.15, .88, .25),   (-.12, .45, .6)),
    ('canelaD',  'coxaD',    (-.12, .45, .6),    (-.1, .12, .68)),
    ('peD',      'canelaD',  (-.1, .12, .68),    (.12, .03, .73)),
    ('coxaE',    'raiz',     (-.15, .88, -.25),  (-.12, .45, -.5)),
    ('canelaE',  'coxaE',    (-.12, .45, -.5),   (-.1, .12, -.64)),
    ('peE',      'canelaE',  (-.1, .12, -.64),   (.12, .03, -.73)),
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
# machado: a lâmina e o cabo à frente do corpo (u > .3) e o cabo perto da linha mão-lâmina
semear('machado', (u > .3) & (y > .82) & (y < 1.86))
semear('machado', (D[:, ix['machado']] < .06) & (u > .14) & (y < 1.5))
semear('cabeca', (y > 1.88) | ((y > 1.8) & (u > .15)))
for s_, l in ((dir_, 'D'), (esq_, 'E')):
    semear('pe' + l, (D[:, ix['pe' + l]] < .12) & (y < .1) & s_)
    semear('canela' + l, (D[:, ix['canela' + l]] < .12) & (y < .42) & (y >= .1) & s_ & (np.abs(v) > .4))
    semear('coxa' + l, (D[:, ix['coxa' + l]] < .14) & (y < .78) & (y >= .5) & s_ & (np.abs(v) > .3) & (u > -.4))
    semear('mao' + l, (D[:, ix['mao' + l]] < .1) & s_)
    semear('anteb' + l, (D[:, ix['anteb' + l]] < .11) & s_ & (np.abs(v) > .3))
    semear('braco' + l, (D[:, ix['braco' + l]] < .13) & s_ & (np.abs(v) > .42) & (y > 1.25))
    semear('ombro' + l, (D[:, ix['ombro' + l]] < .14) & s_ & (y > 1.55))
tr = [ix[k] for k in ('raiz', 'coluna', 'peito')]
mais_perto = np.array(tr)[np.argmin(D[:, tr], 1)]
reg = (sem < 0) & (np.abs(v) < .34) & (y > .8) & (y < 1.88) & (u < .3)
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
raio.update({'cabeca': .35, 'peito': .5, 'coluna': .5, 'raiz': .45, 'ombroD': .25, 'ombroE': .25, 'bracoD': .2, 'bracoE': .2,
             'antebD': .16, 'antebE': .16, 'maoD': .14, 'maoE': .14, 'machado': .07, 'coxaD': .25, 'coxaE': .25,
             'canelaD': .18, 'canelaE': .18, 'peD': .16, 'peE': .16})
Rr = np.array([raio[n] for n in nomes])
Wt = Wt * np.clip(1 - (D - Rr * .45) / (Rr * .55), 0, 1) ** 2
Wt[ss] = Ws
soma = Wt.sum(1, keepdims=True); vazio = soma[:, 0] < 1e-6
Wt[vazio] = prior[vazio]; Wt /= Wt.sum(1, keepdims=True)
def lados():
    for lado, s_ in (('D', v < -.06), ('E', v > .06)):
        for k in ('ombro', 'braco', 'anteb', 'mao', 'coxa', 'canela', 'pe'):
            Wt[s_, ix[k + lado]] = 0
    Wt[np.ix_(y > .95, [ix[k] for k in ('canelaD', 'canelaE', 'peD', 'peE')])] = 0
    Wt[np.ix_(y < .8, [ix[k] for k in ('ombroD', 'ombroE', 'bracoD', 'bracoE')])] = 0
    # pernas, saiote e quadril nunca seguem antebraço/mão (a mão pende ao lado da coxa)
    bra = [ix[k] for k in ('antebD', 'antebE', 'maoD', 'maoE', 'bracoD', 'bracoE', 'ombroD', 'ombroE')]
    semb = np.isin(sem, bra)
    Wt[np.ix_((y < .86) & ~semb, bra)] = 0
    Wt[np.ix_((np.abs(v) < .42) & (y < 1.2) & ~semb, bra)] = 0
lados()
zero = Wt.sum(1) < 1e-6; Wt[zero] = prior[zero]
Wt /= Wt.sum(1, keepdims=True)
Wn = sp.diags(1 / np.maximum(1e-9, np.asarray(W.sum(1)).ravel())) @ W
firme = np.isin(sem, [ix[k] for k in ('machado', 'peD', 'peE', 'cabeca')])
for _ in range(SUAVE):
    Wt = np.where(firme[:, None], Wt, .5 * Wt + .5 * (Wn @ Wt))
lados()
# segmentação braço x corpo abaixo do ombro: quem é mais braço fica só no braço (e no peito); o resto nunca segue o braço
for lado in 'DE':
    bl = [ix[k + lado] for k in ('braco', 'anteb', 'mao')]
    eb = Wt[:, bl].sum(1) > .5
    abaixo = y < 1.5
    outros = [ix[k] for k in ('raiz', 'coluna', 'coxaD', 'coxaE', 'canelaD', 'canelaE', 'peD', 'peE')]
    Wt[np.ix_(eb & abaixo, outros)] = 0
    Wt[np.ix_(~eb & abaixo, bl)] = 0
zero = Wt.sum(1) < 1e-6; Wt[zero, ix['raiz']] = 1
Wt /= Wt.sum(1, keepdims=True)
# machado RÍGIDO: quem é quase todo machado vira 100% machado; o resto do corpo nunca segue o machado
mach = Wt[:, ix['machado']] > .5; Wt[mach] = 0; Wt[mach, ix['machado']] = 1; Wt[~mach, ix['machado']] = 0
zero = Wt.sum(1) < 1e-6; Wt[zero] = prior[zero]; Wt[zero, ix['machado']] = 0
zero = Wt.sum(1) < 1e-6; Wt[zero, ix['raiz']] = 1
Wt /= Wt.sum(1, keepdims=True)
top = np.argsort(-Wt, axis=1)[:, :4]; tw = np.take_along_axis(Wt, top, 1); tw /= tw.sum(1, keepdims=True)
q8 = np.floor(tw * 255).astype(np.int64); q8[:, 0] += 255 - q8.sum(1)
top8 = top.astype(np.uint8); q8 = q8.astype(np.uint8)
# ---------- corte: triângulos de "cola" (a malha da IA grudou braço/mão na coxa e no quadril, e o machado no corpo) ----------
dom = top[:, 0]
corte = np.zeros(len(I), dtype=bool)
for lado in 'DE':
    eb = np.isin(dom, [ix[k + lado] for k in ('braco', 'anteb', 'mao')])
    f = eb[I]; corte |= f.any(1) & ~f.all(1) & (y[I].max(1) < 1.55)
em = dom == ix['machado']; f = em[I]; corte |= f.any(1) & ~f.all(1)
print('triângulos cortados:', int(corte.sum()), 'de', len(I))
# peças pequenas que só se ligavam ao braço por triângulos cortados (ex.: parte do punho presa à coxa) seguem o braço
from scipy.sparse.csgraph import connected_components
from collections import Counter
Jf = I[~corte]; ee = np.concatenate([Jf[:, [0, 1]], Jf[:, [1, 2]], Jf[:, [2, 0]]])
_, lab = connected_components(sp.coo_matrix((np.ones(len(ee)), (ee[:, 0], ee[:, 1])), shape=(N, N)), directed=False)
braco_ids = set(ix[k + l] for k in ('braco', 'anteb', 'mao') for l in 'DE')
mudou = False
for c, n in Counter(lab[np.unique(Jf)]).items():
    vs = np.where(lab == c)[0]
    if n >= 40 or Counter(dom[vs]).most_common(1)[0][0] in braco_ids | {ix['machado']}: continue
    fc = I[corte & np.isin(I, vs).any(1)].ravel()
    viz = Counter(int(ix['maoD'] if dom[k] == ix['machado'] else dom[k]) for k in fc if lab[k] != c and (dom[k] in braco_ids or dom[k] == ix['machado']))
    if not viz: continue
    b = viz.most_common(1)[0][0]; Wt[vs] = 0; Wt[vs, b] = 1; mudou = True
    print('peça de', n, 'vértices passa a seguir', nomes[b])
if mudou:
    top = np.argsort(-Wt, axis=1)[:, :4]; tw = np.take_along_axis(Wt, top, 1); tw /= tw.sum(1, keepdims=True)
    q8 = np.floor(tw * 255).astype(np.int64); q8[:, 0] += 255 - q8.sum(1)
    top8 = top.astype(np.uint8); q8 = q8.astype(np.uint8)
corte_ids = np.where(corte)[0].astype(np.uint16 if len(I) <= 65535 else np.uint32)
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
        spec = importlib.util.spec_from_file_location('loc', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'local_mino.py')) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'local_mino.py')) else None
    except Exception:
        spec = None
    if spec:
        loc = importlib.util.module_from_spec(spec); sys.argv_ = sys.argv; sys.argv = ['x', os.path.join(dbg, 'minotauro.js')]; spec.loader.exec_module(loc); sys.argv = sys.argv_
        pal = np.random.RandomState(3).rand(B, 3) * .7 + .3
        cores = pal[top[:, 0]]
        ossos_j = [{'n': o[0], 'pai': ix[o[1]] if o[1] else -1, 'p': list(o[2])} for o in O]
        loc.L = L; loc.I = I[~corte]
        a = loc.render(0, 1, 2, cores=cores); b = loc.render(2, 1, 0, cores=cores); c = loc.render(0, 2, 1, sv=-1, oy=280, cores=cores)
        out = Image.new('RGB', (a.width * 3, a.height)); out.paste(a, (0, 0)); out.paste(b, (a.width, 0)); out.paste(c, (a.width * 2, 0)); out.save(os.path.join(dbg, 'rig-minotauro-cores.png'))
        U_, V_ = (0, 0, 1), (1, 0, 0)    # eixos: girar em torno de v = levantar/abaixar para a frente; em torno de u = abrir para o lado
        testes = {
            'passo': {'coxaD': ((0, 0, 1), .4), 'canelaD': ((0, 0, 1), -.5), 'coxaE': ((0, 0, 1), -.3), 'bracoE': ((0, 0, 1), .25), 'cabeca': ((0, 0, 1), -.15)},
            'golpe': {'ombroD': ((0, 0, 1), 1.9), 'antebD': ((0, 0, 1), .5), 'ombroE': ((0, 0, 1), 1.5), 'coluna': ((0, 0, 1), .15)},
        }
        for nome, angs in testes.items():
            Ld, M = pose(angs)
            loc.L = Ld
            oss = []
            for i, o in enumerate(O):
                Rg, tg = M[i]; oss.append({'n': o[0], 'pai': ix[o[1]] if o[1] else -1, 'p': list(Rg @ A[i] + tg)})
            a = loc.render(0, 1, 2, cores=cores); b = loc.render(2, 1, 0, cores=cores)
            out = Image.new('RGB', (a.width * 2, a.height)); out.paste(a, (0, 0)); out.paste(b, (a.width, 0)); out.save(os.path.join(dbg, 'rig-minotauro-%s.png' % nome))
        loc.L = L

# ---------- grava ----------
Pm = mundo(A)
ossos = ',\n  '.join('{n:%r, pai:%s, p:[%s]}' % (n, ix[o[1]] if o[1] else -1, ','.join('%.3f' % c for c in Pm[i])) for i, (n, o) in enumerate(zip(nomes, O)))
saida = os.path.join(dbg if '--teste' in sys.argv else os.path.join(raiz, 'js', 'data'), 'rig-minotauro.js')
io.open(saida, 'w', encoding='utf-8', newline='\n').write(
    '/* GERADO por tools/rigar-minotauro.py - nao editar a mao.\n   Esqueleto do Minotauro 3D (%d ossos: tronco, cabeca, bracos, pernas e o machado rigido na mao direita) e pesos de pele\n'
    '   (4 por vertice): sementes por regiao + pesos harmonicos na malha + limite por distancia.\n'
    '   frente/lado = direcao do rosto e da direita do Minotauro no plano xz do modelo (o corpo esta em tres-quartos). */\n'
    'const RIG_MINOTAURO = {frente:[%.4f,%.4f], lado:[%.4f,%.4f], ossos:[\n  %s],\n  idx:\'%s\',\n  pes:\'%s\',\n  corte:\'%s\'};\n' % (
        B, F[0], F[1], R[0], R[1], ossos, base64.b64encode(top8.tobytes()).decode(), base64.b64encode(q8.tobytes()).decode(), base64.b64encode(corte_ids.tobytes()).decode()))
print('gravado', saida, os.path.getsize(saida) // 1024, 'KB')
