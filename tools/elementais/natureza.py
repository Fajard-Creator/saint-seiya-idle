# NATUREZA — floresta que anda: troncos trancados, mascara de casca com galhada, raizes, cogumelos e uma flor no lugar do coracao
from forja_el import *
r_ = np.random.default_rng(21)
def ramo(base, n, sem, comp, esp, abre=.6, sobe=.4, filhos=2, curvo=.16):
    g = np.random.default_rng(sem); L = []; F = []
    def galho(p, d, l, r, k):
        a = p
        for j in range(2):
            d2 = d + g.normal(size=3) * curvo; d2[1] += sobe * .25; d2 /= np.linalg.norm(d2); b = a + d2 * l / 2; L.append((*a, *b, r * (1 - .14 * j), r * (1 - .14 * (j + 1)))); a, d = b, d2
        if k == 0: F.append(a); return
        for i in range(filhos):
            e = d + g.normal(size=3) * abre; e[1] += sobe * .5; e /= np.linalg.norm(e); galho(a, e, l * (.62 + .25 * g.random()), r * .68, k - 1)
    for p, d in base: d = np.array(d, float); galho(np.array(p, float), d / np.linalg.norm(d), comp, esp, n)
    return np.array(L), np.array(F)
@J
def galhos(x, y, z, L, k=.03):
    d = 1e9
    for i in range(L.shape[0]):
        q = L[i]; mx, my, mz = (q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2
        if ln(x - mx, y - my, z - mz) < .55: d = smin(d, cap(x, y, z, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]), k)
    return min(d, .4)
@J
def casca(x, y, z, d, k, sem=0.):   # casca sulcada ao longo do tronco + musgo (brasa = veio vivo)
    if d > .16 or d < -.16: return d, 0.
    w = .25 * vn(x * 2.5 + sem, y * 1.5, z * 2.5); f = cris(x * 5.5 + w * 3, y * 1.05 + sem, z * 5.5 + w, 3); e, s, t = cel(x * 6 + w * 2, y * 2.2 + sem, z * 6, 2); r = d - k * (f * .75 + .45 * ss(0., .28, e) + .5 * t) - .006 * cris(x * 20, y * 5, z * 20, 2)
    v = abs(vn(x * 2.6 + sem * 3, y * 1.3, z * 2.6) + .3 * vn(x * 6, y * 3, z * 6)); return r, (1 - ss(.01, .055, v)) * ss(-.05, .5, vn(x * 1.2, y * 1.2 + sem, z * 1.2 + 5)) * .9
def cordas(pts, R, r, n, voltas, sem, m=26, desl=0.):   # raizes trancadas em volta de um eixo
    g = np.random.default_rng(sem); C = curva([(*p, 1) for p in pts], m)[:, :3]; o = []
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); U = np.cross(T, [0, 0, 1.]); U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-9; V = np.cross(T, U); t = np.linspace(0, 1, m)
    for i in range(n):
        a = i / n * 6.283 + voltas * 6.283 * t + .5 * np.sin(t * 7 + i) + desl; rr = np.interp(t, np.linspace(0, 1, len(R)), R) * (.85 + .3 * g.random()); e = np.interp(t, np.linspace(0, 1, len(r)), r) * (.8 + .5 * g.random()); o.append(np.c_[C + (U * np.cos(a)[:, None] + V * np.sin(a)[:, None]) * rr[:, None], e])
    return np.array(o)
@J
def feixe(x, y, z, K, k):
    d = 1e9
    for i in range(K.shape[0]): d = smin(d, tubo(x, y, z, K[i]), k)
    return d
TR = cordas([(0,-.4,0), (0,.25,.02), (0,.8,.04), (0,1.3,-.02), (0,1.75,-.08)], [1.0, .42, .40, .56, .42], [.14, .12, .13, .15, .12], 9, .55, 1, 24)
PT = np.vstack([cordas([(.1,1.45,.1), (.55,1.62,.12), (1.05,1.56,.02)], [.16, .20, .20], [.13, .14, .12], 4, .6, 2, 12), cordas([(-.1,1.45,.1), (-.55,1.62,.12), (-1.05,1.56,.02)], [.16, .20, .20], [.13, .14, .12], 4, -.6, 3, 12)])
RZ = np.array([curva([(math.cos(a) * .5, .10, math.sin(a) * .42, .17), (math.cos(a) * 1.0, -.02, math.sin(a) * .85, .14), (math.cos(a + .2) * 1.5, -.22, math.sin(a + .2) * 1.2, .09), (math.cos(a + .3) * 2.0, -.42, math.sin(a + .3) * 1.5, .03)], 12) for a in np.linspace(0, 6.283, 10)[:-1] + .25])
@J
def torso(x, y, z):
    d = feixe(x, y, z, TR, .07); d = smin(d, feixe(x, y, z, PT, .06), .10); d = smin(d, eli(x, y, z, 0, 1.12, -.10, .50, .55, .34), .1); d = smin(d, feixe(x, y, z, RZ, .05), .12); d = max(d, -.45 - y); r = ln(x, (y - 1.10) * .85, z - .56); d = smax(d, -(r - .30), .07)
    d, e = casca(x, y, z, d, .040, 1.); return d, max(e, ss(.50, .28, r) * .7), 0.
@J
def flor(x, y, z):   # flor-nucleo: tres coroas de petalas em volta do miolo aceso
    X, Y, Z = x, y - 1.10, z - .50; q = math.hypot(X, Y); a = math.atan2(Y, X); d = 1e9; e = 0.
    for c in range(3):
        n = 5 + 2 * c; R = .17 + .125 * c; k = 6.28318 / n; b = a + c * .45; b = b - k * math.floor(b / k + .5); u, v = q * math.cos(b), q * math.sin(b); t = clamp(u / R, 0., 1.3); larg = R * .42 * math.sin(clamp(t * 1.05) * 3.05) ** .7 + .01; h = .20 - .10 * c + (.17 - .05 * c) * t * t - .55 * v * v / R * .6
        g = max(abs(Z - h) - .012, abs(v) - larg, u - R) * .55
        if g < d: d = g; e = ss(.9, .15, t) * .8 + .12
    m = esf(X, Y, Z, 0, 0, .17, .085) - .012 * abs(math.sin(a * 8) * math.sin(q * 60))
    if m < d: return m, 1., 3.
    return d, e, 1.
AR, ARF = ramo([((.17,2.52,.02),(.75,1,-.12))], 3, 5, .52, .085, .62, .55, 2, .22)
@J
def mascara(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 2.18, .20, .28, .36, .24); d = smin(d, cap(ax, y, z, 0, 2.10, .34, 0, 1.78, .50, .17, .10), .1); d = smin(d, cap(ax, y, z, .06, 2.30, .40, .30, 2.46, .22, .055, .07), .05); d = smin(d, cap(ax, y, z, .20, 2.05, .30, .24, 1.80, .30, .07, .03), .05)
    d = smin(d, feixe(ax, y, z, PES, .05), .1); d, e = casca(x, y, z, d, .016, 3.); d = smax(d, -cap(ax, y, z, .095, 2.18, .47, .20, 2.27, .36, .062, .048), .02); d = smax(d, -cap(ax, y, z, .035, 1.83, .61, .05, 1.76, .60, .018, .014), .01); m = 0.
    g = galhos(ax, y, z, AR, .03); g2, e2 = casca(x, y, z, g, .012, 7.)
    if g2 < d + .03: d = smin(d, g2, .04); e = max(e, e2)
    for i in range(6):   # barba de cipo
        u = .02 + .042 * i; b = cap(ax, y, z, u, 1.80 + .03 * i, .47 - .3 * u, u * 1.5 + .02 * math.sin(y * 16 + i * 2), 1.40 + .11 * i, .50 - .6 * u, .030, .006)
        if b < d: d = b; e = 0.
    o = cap(ax, y, z, .108, 2.18, .400, .185, 2.24, .325, .036, .026)
    if o < d: d = o; e = 1.; m = 3.
    return d, e, m
PES = np.array([curva([(.10,1.95,.0,.10), (.20,1.75,.02,.11), (.34,1.58,.05,.11)], 5), curva([(.0,1.95,-.05,.12), (.02,1.70,-.05,.13), (.05,1.5,-.05,.13)], 5)])
BRK = cordas([(1.0,1.56,.02), (1.36,1.30,.05), (1.62,.96,.14)], [.13, .15, .10], [.13, .11, .10], 4, .7, 6, 12)
@J
def braco(x, y, z): d = feixe(x, y, z, BRK, .05); d, e = casca(x, y, z, d, .032, 9.); return d, e, 0.
OBG = ramo([((1.02,1.70,-.06),(.4,1,-.3)), ((1.22,1.62,.0),(1,.8,.0)), ((.82,1.72,-.16),(-.1,1,-.6))], 2, 15, .40, .07, .6, .5, 2)[0]
@J
def ombro(x, y, z):   # tufo do ombro: no de madeira, galhos e cogumelos de prateleira
    d = eli(x, y, z, 1.06, 1.60, -.02, .34, .27, .33); d, e = casca(x, y, z, d, .05, 12.); g = galhos(x, y, z, OBG, .03) - .006 * cris(x * 14, y * 5, z * 14, 2); d = smin(d, g, .06); m = 0.
    for i in range(4):
        a = .5 + i * .62; X, Y, Z = x - 1.06 - .30 * math.cos(a), y - 1.56 - .05 * (i % 2), z + .0 - .30 * math.sin(a); r = .15 - .02 * i; c = eli(X, Y, Z, 0, 0, 0, r, .055, r); c = max(c, -(Y + .02))
        if c < d: d = c; e = .5 * ss(-.02, .0, -Y); m = 2.
    return d, e, m
ANK = cordas([(1.62,.96,.14), (1.78,.66,.24), (1.86,.30,.42), (1.88,.05,.56)], [.09, .20, .23, .13], [.10, .115, .12, .09], 6, .6, 8, 16)
@J
def anteb(x, y, z):
    d = feixe(x, y, z, ANK, .05); d = smin(d, eli(x, y, z, 1.83, .42, .34, .20, .34, .20), .08); d, e = casca(x, y, z, d, .040, 14.); m = 0.
    for i in range(4):
        X, Y, Z = 2.02 + .02 * i, .78 - .17 * i, .10 + .07 * i; s = cap(x, y, z, X, Y, Z, X + .30 - .03 * i, Y + .24, Z - .16, .055, .004)
        if s < d: d = smin(d, s, .03)
    return d, e, m
@J
def mao(x, y, z):
    d = eli(x, y, z, 1.89, -.02, .60, .19, .13, .16)
    for i in range(5): d = smin(d, tubo(x, y, z, DD[i]), .03)
    d, e = casca(x, y, z, d, .018, 17.); return d, e, 0.
DD = np.array([curva([(1.89 + .13 * u, -.06, .62, .075), (1.89 + .24 * u, -.24 + .03 * abs(u), .72 - .03 * abs(u), .062), (1.89 + .30 * u, -.44 + .04 * abs(u), .80, .046), (1.89 + .30 * u, -.68 + .06 * abs(u), .74, .006)], 8) for u in (-1.7, -.9, 0, .9, 1.7)])
P = [dict(n='torso', f=torso, osso='peito', osso2='torso', de=(0, 1.0, 0), ate=(0, .35, 0), bb=((-2.0,-.47,-1.55), (2.0,2.05,1.6)), h=.019, tris=5200, uv=.85), dict(n='flor', f=flor, osso='nucleo', bb=((-.5,.6,.4), (.5,1.6,1.0)), h=.009, tris=1500, uv=1.0, folga=9),
     dict(n='mascara', f=mascara, osso='cabeca', bb=((-1.75,1.3,-.75), (1.75,4.1,.85)), h=.0165, tris=5200, uv=1.0), *par(dict(n='ombroE', f=ombro, osso='ombroE', bb=((.4,1.2,-1.1), (2.2,2.75,.6)), h=.0145, tris=1500, uv=.9)), *par(dict(n='bracoE', f=braco, osso='bracoE', bb=((.75,.72,-.35), (1.9,1.85,.45)), h=.014, tris=700, uv=.85)),
     *par(dict(n='antebE', f=anteb, osso='antebE', bb=((1.4,-.15,-.12), (2.5,1.15,.85)), h=.013, tris=1400, uv=.95)), *par(dict(n='maoE', f=mao, osso='maoE', bb=((1.2,-.75,.38), (2.6,.2,.98)), h=.0105, tris=1100, uv=1.0))]
OS = ossos_par([('raiz', '', (0,0,0)), ('torso', 'raiz', (0,.3,0)), ('peito', 'torso', (0,1.0,0)), ('nucleo', 'peito', (0,1.10,.50)), ('cabeca', 'peito', (0,1.75,.05)), ('ombroE', 'peito', (.75,1.55,.0)), ('bracoE', 'ombroE', (1.03,1.55,.02)), ('antebE', 'bracoE', (1.62,.96,.14)), ('maoE', 'antebE', (1.88,.05,.56))])
CORES = [(.20,.14,.08), (.85,.35,.55), (.75,.55,.30), (.9,1.,.5), (.55,1.0,.25), (.9,.8,.5), (.3,.6,.5)]
if __name__ == '__main__': principal('natureza', P, OS, CORES)
