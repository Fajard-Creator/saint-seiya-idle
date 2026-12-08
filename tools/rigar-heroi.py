"""Auto-rig de um herói 3D (v0.21) — a mesma ideia do tools/rigar-hades.py, generalizada.

Entrada: assets/gerados/herois3d/<k>-modelo.js (tools/preparar-modelo.ps1 -Saida ...), o esqueleto de
         tools/esqueletos3d.py e as 4 vistas pintadas assets/gerados/herois3d/<k>-{frente,costas,perfil-esq,perfil-dir}-bruto.png
Saída:   js/data/herois3d/<k>.js  — HEROI3D_DADOS.<k> = {modelo, rig, arma, vistas} (carregado só ao abrir a Ascensão)
         assets/gerados/herois3d/<k>-rig.png  — conferência: osso dominante (frente e lado) e uma pose de teste
Pesos: SEMENTES (arma rígida, regiões de capa/cabelo/saia, osso mais perto sem ambiguidade) espalhadas na superfície
pelos pesos harmônicos (Laplace) e limitadas pela distância ao osso. Quatro ossos por vértice.
Uso: python -I tools/rigar-heroi.py <k>
"""
import base64, io, os, sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl
from PIL import Image

aqui = os.path.dirname(os.path.abspath(__file__)); raiz = os.path.dirname(aqui)
sys.path.insert(0, aqui)
import esqueletos3d
from importlib import util as _u
_s = _u.spec_from_file_location('grade', os.path.join(aqui, 'ver-grade-modelo.py')); grade = _u.module_from_spec(_s); _s.loader.exec_module(grade)

k = sys.argv[1]; C = esqueletos3d.HEROIS[k]
P, I = grade.ler_modelo(os.path.join(raiz, 'assets', 'gerados', 'herois3d', k + '-modelo.js'))
N = len(P); x, y, z = P[:, 0], P[:, 1], P[:, 2]

# ---------- esqueleto: z automático = centro do material na coluna (x, y) ----------
def familia(n):
    for f in ('capa', 'cabelo', 'saia'):
        if n.startswith(f): return f
    return n
zf = C.get('z_filtro', {})
def z_auto(n, px, py):
    zmin, zmax = zf.get(familia(n), zf.get('*', (-9, 9)))
    for r in (.035, .05, .08, .12):
        m = (np.abs(x - px) < r) & (np.abs(y - py) < r) & (z > zmin) & (z < zmax)
        if m.sum() >= 6: return float((z[m].min() + z[m].max()) / 2)
    return 0.0
O = []
for n, pai, a, b in C['ossos']:
    a = (a[0], a[1], z_auto(n, a[0], a[1]) if a[2] is None else a[2])
    b = (b[0], b[1], z_auto(n, b[0], b[1]) if b[2] is None else b[2])
    O.append((n, pai, a, b))
nomes = [o[0] for o in O]; B = len(O); ix = {n: i for i, n in enumerate(nomes)}
A = np.array([o[2] for o in O], np.float64); Bt = np.array([o[3] for o in O], np.float64)
def dist_seg(a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t
D = np.zeros((N, B)); Tt = np.zeros((N, B))
for i in range(B): D[:, i], Tt[:, i] = dist_seg(A[i], Bt[i])

# ---------- sementes ----------
sem = -np.ones(N, np.int64)
def semear(nome, m): sem[m & (sem < 0)] = ix[nome]
AR = C.get('arma')
ARMAS = ([AR] if AR else []) + C.get('armas_extra', [])   # v0.21: mais de uma arma rígida (as duas adagas da Phaedra)
MAO_DE = {}
rigidos = []
for ar in ARMAS:
    ia = ix[ar['osso']]; t = Tt[:, ia]
    raio = np.where(t < ar.get('cabo_ate', 1), ar.get('raio_cabo', ar['raio']), ar['raio'])
    perto_mao = D[:, ix[ar['mao']]] < (.03 if ar.get('passa_mao') else .055)
    semear(ar['osso'], (D[:, ia] < raio) & ~perto_mao)
    rigidos.append(ar['osso']); MAO_DE[ar['osso']] = ar['mao']
ES = C.get('escudo')
if ES:
    cx_, cy_ = ES['centro']; zc = z_auto('escudo', cx_, cy_)
    disco = (x > cx_ - .1) & (np.hypot(y - cy_, z - zc) < ES['raio'] + .04) & (D[:, ix['antebracoE']] > .055) & (D[:, ix['maoE']] > .05)
    semear(ES['osso'], disco); rigidos.append(ES['osso'])
for fam, cond in C.get('regioes', []):
    m = cond(x, y, z)
    ossos_f = [i for i, n in enumerate(nomes) if familia(n) == fam]
    if not ossos_f: continue
    perto = np.array(ossos_f)[np.argmin(D[:, ossos_f], axis=1)]
    livre = m & (sem < 0); sem[livre] = perto[livre]
# corpo: osso do corpo mais perto, sem ambiguidade
corpo_i = [i for i, n in enumerate(nomes) if familia(n) == n and n not in rigidos]
Dc = D[:, corpo_i]; ordem = np.argsort(Dc, axis=1); d1 = np.take_along_axis(Dc, ordem[:, :1], 1)[:, 0]; d2 = np.take_along_axis(Dc, ordem[:, 1:2], 1)[:, 0]
RS = {'cabeca': .2, 'pescoco': .09, 'raiz': .16, 'coluna': .16, 'peito': .18, 'ombro': .1, 'braco': .08, 'antebraco': .075, 'mao': .07, 'coxa': .1, 'canela': .1, 'pe': .1}
def rs(n):
    for p, r in RS.items():
        if n.startswith(p): return r
    return .08
r_sem = np.array([rs(nomes[corpo_i[j]]) for j in range(len(corpo_i))])[ordem[:, 0]]
ok = (d1 < r_sem) & (d1 < .72 * d2) & (sem < 0)
sem[ok] = np.array(corpo_i)[ordem[ok, 0]]
print('sementes:', {n: int((sem == i).sum()) for i, n in enumerate(nomes)}, '| com semente: %.1f%%' % (100 * (sem >= 0).mean()))

# ---------- pesos harmônicos ----------
e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.unique(np.sort(e, axis=1), axis=0)
w = 1 / np.maximum(1e-4, np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1))
W = sp.coo_matrix((np.concatenate([w, w]), (np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]))), shape=(N, N)).tocsr()
L = sp.diags(np.asarray(W.sum(1)).ravel()) - W
prior = 1 / (D + .02) ** 3
for r_ in rigidos: prior[:, ix[r_]] *= .02   # ninguém "puxa" para a arma por proximidade
prior /= prior.sum(1, keepdims=True)
lam = 1e-3 * float(np.median(np.asarray(W.sum(1)).ravel()))
u = np.where(sem < 0)[0]; s = np.where(sem >= 0)[0]
Ws = np.zeros((len(s), B)); Ws[np.arange(len(s)), sem[s]] = 1
Luu = (L[u][:, u] + lam * sp.identity(len(u))).tocsc(); Lus = L[u][:, s]
Wu = spl.splu(Luu).solve(-(Lus @ Ws) + lam * prior[u])
Wt = np.zeros((N, B)); Wt[s] = Ws; Wt[u] = np.clip(Wu, 0, None)
RAIO = {'mao': .16, 'antebraco': .18, 'braco': .2, 'ombro': .22, 'cabeca': .28, 'pescoco': .16, 'coxa': .26, 'canela': .2, 'pe': .18,
        'capa': .45, 'cabelo': .22, 'saia': .4, 'raiz': .34, 'coluna': .34, 'peito': .4, 'arma': .2, 'escudo': .3}
def raio_de(n):
    for p, r in RAIO.items():
        if n.startswith(p): return r
    return .3
R = np.array([raio_de(n) for n in nomes])
fall = np.clip(1 - (D - R * .45) / (R * .55), 0, 1) ** 2
Wt = Wt * fall; Wt[s] = Ws
# capa, cabelo e saia só pesam na faixa de profundidade delas (senão "vazam" para coxas e costas pela cola da IA)
for fam, (zmin, zmax) in zf.items():
    if fam == '*': continue
    js = [i for i, n in enumerate(nomes) if familia(n) == fam]
    fora = (z < zmin - .05) | (z > zmax + .05); fora[s] = False
    Wt[np.ix_(fora, js)] = 0
vazio = Wt.sum(1) < 1e-6; Wt[vazio] = prior[vazio]; Wt /= Wt.sum(1, keepdims=True)
# peças rígidas: quem é quase toda a peça vira 100% dela; o resto não segue a peça
for r_ in rigidos:
    j = ix[r_]; dono = Wt[:, j] > .5
    Wt[~dono, j] = 0; Wt[dono] = 0; Wt[dono, j] = 1
Wt /= np.maximum(1e-9, Wt.sum(1, keepdims=True))
top = np.argsort(-Wt, axis=1)[:, :4]; tw = np.take_along_axis(Wt, top, 1); tw /= tw.sum(1, keepdims=True)
q8 = np.floor(tw * 255).astype(np.int64); q8[:, 0] += 255 - q8.sum(1)
print('osso dominante:', {n: int((top[:, 0] == i).sum()) for i, n in enumerate(nomes)})

# ---------- "cola" da IA entre peças que se separam ----------
def grupo(n):
    if n in rigidos: return n
    if n in ('maoD', 'antebracoD'): return 'maoD'
    if n in ('maoE', 'antebracoE'): return 'maoE'
    if n.startswith('canela') or n.startswith('pe') or n.startswith('coxa'): return 'perna'
    f = familia(n); return f if f != n else ''
G = np.array([grupo(n) for n in nomes], dtype=object)
sem_corte = C.get('sem_corte', set())
def corta(a, b):
    if a == b or (a, b) in sem_corte or (b, a) in sem_corte: return False
    if a in rigidos or b in rigidos:
        r_, o_ = (a, b) if a in rigidos else (b, a)
        mao = MAO_DE.get(r_, 'maoE')
        return o_ != mao   # a peça só fica presa à própria mão
    return {a, b} in ({'maoD', 'capa'}, {'maoE', 'capa'}, {'maoD', 'saia'}, {'maoE', 'saia'}, {'perna', 'capa'}, {'perna', 'saia'}, {'maoD', 'cabelo'}, {'maoE', 'cabelo'})
tg = G[top[:, 0]][I]
cortar = np.array([corta(t[0], t[1]) or corta(t[1], t[2]) or corta(t[0], t[2]) for t in tg])
print('triângulos de cola cortados:', int(cortar.sum()), 'de', len(I))
cortados = np.where(cortar)[0].astype(np.uint16 if len(I) < 65536 else np.uint32)

# ---------- vistas pintadas (recortadas na figura, WebP) ----------
def vista(nome):
    im = Image.open(os.path.join(raiz, 'assets', 'gerados', 'herois3d', '%s-%s-bruto.png' % (k, nome))).convert('RGB')
    # fundo -> branco PURO (preenchimento a partir das bordas) e a borda da figura recua 2 px: o halo claro do
    # recorte deixava manchas brancas onde a projeção pega a silhueta de raspão
    from PIL import ImageDraw, ImageFilter
    marca = (255, 0, 255); im2 = im.copy()
    for c in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)):
        if im2.getpixel(c) != marca: ImageDraw.floodfill(im2, c, marca, thresh=26)
    fundo = Image.fromarray(((np.asarray(im2) == marca).all(2) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    a = np.asarray(im).copy(); a[np.asarray(fundo) > 0] = 255; im = Image.fromarray(a)
    a = np.asarray(im).astype(np.int16); fig = (a.min(2) < 236)
    ys, xs = np.where(fig); m = int(.02 * im.height)
    im = im.crop((max(0, xs.min() - m), max(0, ys.min() - m), min(im.width, xs.max() + m + 1), min(im.height, ys.max() + m + 1)))
    if im.height > 760: im = im.resize((round(im.width * 760 / im.height), 760), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=82, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
vistas = {v: vista(f) for v, f in (('frente', 'frente'), ('costas', 'costas'), ('esq', 'perfil-esq'), ('dir', 'perfil-dir'))}

# ---------- grava ----------
src = io.open(os.path.join(raiz, 'assets', 'gerados', 'herois3d', k + '-modelo.js'), encoding='utf-8').read()
modelo = src[src.index('{'):src.rindex('}') + 1]
ossos = ',\n  '.join('{n:%r, pai:%s, p:[%s]}' % (n, ix[o[1]] if o[1] else -1, ','.join('%.3f' % v for v in o[2])) for n, o in zip(nomes, O))
arma = ('{osso:%r, tipo:%r, lamina:[%s]}' % (AR['osso'], AR['tipo'], ','.join('%.3f' % v for v in AR['lamina']))) if AR else 'null'
os.makedirs(os.path.join(raiz, 'js', 'data', 'herois3d'), exist_ok=True)
saida = os.path.join(raiz, 'js', 'data', 'herois3d', k + '.js')
io.open(saida, 'w', encoding='utf-8', newline='\n').write(
    '/* GERADO por tools/rigar-heroi.py - nao editar a mao. Herói 3D "%s": forma por IA gratuita (Hunyuan3D-2mv, local),\n'
    '   esqueleto de %d ossos com pesos de pele (4 por vértice) e as 4 vistas pintadas projetadas no modelo. */\n' % (k, B) +
    '(window.HEROI3D_DADOS = window.HEROI3D_DADOS || {})[%r] = {\nmodelo:%s,\nrig:{ossos:[\n  %s\n],\n' % (k, modelo, ossos) +
    "idx:'" + base64.b64encode(top.astype(np.uint8).tobytes()).decode() + "',\n" +
    "pes:'" + base64.b64encode(q8.astype(np.uint8).tobytes()).decode() + "',\n" +
    "corte:'" + base64.b64encode(cortados.tobytes()).decode() + "'},\n" +
    'arma:%s,\nvistas:{%s}};\n' % (arma, ', '.join("%s:'%s'" % (v, d) for v, d in vistas.items())))
print('gravado', saida, os.path.getsize(saida) // 1024, 'KB')

# ---------- conferência: osso dominante + pose de teste ----------
rng = np.random.RandomState(5); cores = rng.rand(B, 3) * .75 + .25
def rot(eixo, a):
    c, s_ = np.cos(a), np.sin(a)
    return {'x': np.array([[1, 0, 0], [0, c, -s_], [0, s_, c]]), 'y': np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]), 'z': np.array([[c, -s_, 0], [s_, c, 0], [0, 0, 1]])}[eixo]
pose = {'bracoD': rot('x', -1.5) @ rot('z', -.3), 'antebracoD': rot('x', -.7), 'bracoE': rot('z', 1.0), 'antebracoE': rot('x', -.8), 'coxaE': rot('x', -.8), 'canelaE': rot('x', 1.0),
        'coluna': rot('y', .3), 'cabeca': rot('y', -.3), 'capaE1': rot('x', .5), 'capaD1': rot('x', .5), 'cabelo1': rot('z', .3), 'saia1': rot('x', -.3)}
Gm = [None] * B
for i, o in enumerate(O):
    Rl = pose.get(o[0], np.eye(3)); pai = ix[o[1]] if o[1] else None
    if pai is None: Gm[i] = (Rl, A[i] - Rl @ A[i])
    else:
        Rp, tp = Gm[pai]; Rg = Rp @ Rl; Gm[i] = (Rg, (Rp @ A[i] + tp) - Rg @ A[i])
Pp = np.zeros_like(P); Rs = np.stack([g[0] for g in Gm]); ts = np.stack([g[1] for g in Gm])
for j in range(4):
    bi = top[:, j]; Pp += tw[:, j:j + 1] * (np.einsum('nij,nj->ni', Rs[bi], P) + ts[bi])
cv = cores[top[:, 0]]
oss = [(n, A[i], Bt[i]) for i, n in enumerate(nomes)]
ims = [grade.render(P, I, 0, cores=cv, ossos=oss), grade.render(P, I, 2, cores=cv), grade.render(Pp, I, 0, cores=cv), grade.render(Pp, I, 2, cores=cv)]
out = Image.new('RGB', (sum(i.width for i in ims), ims[0].height)); xo = 0
for im in ims: out.paste(im, (xo, 0)); xo += im.width
out.save(os.path.join(raiz, 'assets', 'gerados', 'herois3d', k + '-rig.png'))
print('conferência: assets/gerados/herois3d/%s-rig.png' % k)
