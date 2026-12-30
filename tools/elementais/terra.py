# TERRA — montanha de blocos que flutuam e se encaixam: cada bloco e um osso; punhos-rochedo maiores que o tronco
from forja_el import *
r_ = np.random.default_rng(3)
@J
def estratos(x, y, z, d, e0, k=1.):   # camadas de rocha, quinas quebradas, veios de cristal
    if d > .22 or d < -.2: return d - .08 * k, 0.
    E, Q, TT = cel(x * 1.55 + e0 * 2, y * 1.55, z * 1.55, 4)
    f = fbm(x * 2.2 + e0, y * 2.2, z * 2.2, 3); w = y * 6.2 + f * 1.1 + e0; s = w - math.floor(w); cam = ss(0., .22, s) * ss(1., .80, s); h = h3(int(math.floor(w)) + 40, int(e0), 3)
    e, q, t = cel(x * 2.5 + e0, y * 2.5, z * 2.5, 1); r = d - k * (.012 * cam * (.3 + h) + .060 * t + .030 * q + .085 * TT + .055 * (Q - .35)) + k * .050 * (1 - ss(0., .09, E)) - .022 * cris(x * 5, y * 6, z * 5, 3); v = abs(vn(x * 2.1 + e0 * 3, y * 2.1, z * 2.1) + .35 * vn(x * 5, y * 5, z * 5 + e0)); br = (1 - ss(.012, .05, v)) * ss(-.1, .4, vn(x * 1.3 + 7, y * 1.3, z * 1.3 + e0)); r += .035 * br * k; return r, br
def bloco(c, h, r, giro, sem, tris, n, osso, uv=1., cortes=9, corte=.25, extra=None, borda=.02):
    ax, ay, az = np.radians(giro); cx_, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    M = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx_, -sx], [0, sx, cx_]]); g = np.random.default_rng(sem)
    N = g.normal(size=(cortes, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True); hv = np.array(h, float); K = (np.abs(N) * hv).sum(1) * (1 - corte * (.6 + g.random(cortes))); c0, c1, c2 = map(float, c); h0, h1, h2 = map(float, h); M = M.copy(); e0 = float(sem % 17)
    @J
    def base(x, y, z):
        X, Y, Z = x - c0, y - c1, z - c2; a = M[0, 0] * X + M[1, 0] * Y + M[2, 0] * Z; b = M[0, 1] * X + M[1, 1] * Y + M[2, 1] * Z; w = M[0, 2] * X + M[1, 2] * Y + M[2, 2] * Z; d = cx(a, b, w, h0, h1, h2, r)
        for i in range(N.shape[0]): d = smax(d, N[i, 0] * a + N[i, 1] * b + N[i, 2] * w - K[i], .02)
        return d
    if extra is None:
        @J
        def f(x, y, z): d, e = estratos(x, y, z, base(x, y, z), e0); return d, e, 0.
    else: f = extra(base, e0)
    R = float(np.linalg.norm(h)) + .06; b = np.abs(M) @ hv + .07; return dict(n=n, f=f, osso=osso, bb=(tuple(np.array(c) - b), tuple(np.array(c) + b)), h=max(.0105, R / 62), tris=tris, uv=uv, alisa=8, folga=9)
def rosto(base, e0):   # monolito talhado: testa pesada, olhos em fenda, mandibula reta, runa na testa
    @J
    def f(x, y, z):
        ax = abs(x); d = base(x, y, z); d, e = estratos(x, y, z, d, e0, .55); Y = y - 2.02; m = 0.; Yo = Y - (ax - .165) * .34; Yb = Y + ax * .34 - .03 + .018 * abs(math.sin(ax * 34.))
        d = smin(d, cx(ax, Yo - .125, z - .52, .345, .070, .15, .03) - .012 * cris(x * 7, y * 7, z * 7, 2), .03); d = smin(d, cx(x, Y - .0, z - .56, .058, .16, .12, .03), .03); d = smin(d, cx(ax - .20, Y + .12, z - .47, .085, .07, .12, .03), .04)
        d = smax(d, -cx(ax - .165, Yo - .025, z - .62, .110, .040, .13, .012), .015); d = smax(d, -cx(ax, Yb + .235, z - .60, .20, .042, .16, .01), .015); d = smin(d, cx(ax, Yb + .335, z - .47, .26, .055, .13, .03) - .01 * cris(x * 7, y * 7, z * 7, 2), .03)
        q = Y - .24 + ax * .9; run = max(min(abs(q - .10), abs(q - .02)) - .012, ax - .11)
        if z > .3 and run < .012: d += .02; e = max(e, .9)
        o = cx(ax - .165, Yo - .025, z - .505, .105, .038, .05, .01)
        if o < d: d = o; e = 1.; m = 3.
        b = cx(ax, Yb + .235, z - .46, .19, .042, .06, .01)
        if b < d: d = b; e = .7; m = 3.
        return d, e, m
    return f
def pico(base, e0):   # a montanha nas costas: dois cumes com neve
    @J
    def f(x, y, z):
        d = 1e9
        for (a, b, c, h, r) in ((-.42, 1.7, -.55, 1.45, .62), (.50, 1.7, -.62, 1.12, .52), (.05, 1.8, -.75, 1.0, .5), (-.95, 1.6, -.5, .72, .4), (1.02, 1.6, -.5, .62, .36)):
            X, Y, Z = x - a, y - b, z - c; q = math.sqrt(X * X + Z * Z); t = math.atan2(Z, X); d = smin(d, max((q - r * (1 - Y / h) * (1 + .22 * math.sin(t * 3 + a * 9) + .10 * math.sin(t * 7 + b))) * .72, -Y - .25), .10)
        d -= .09 * cris(x * 2.2, y * 1.5, z * 2.2, 4) - .05; e, q, t = cel(x * 2.8, y * 2.8, z * 2.8, 2); return d - .03 * t, 0., 1.
    return f
def peito(base, e0):   # peito aberto: geodo de ambar
    @J
    def f(x, y, z):
        d = base(x, y, z); d, e = estratos(x, y, z, d, e0); r = ln(x, y - 1.18, (z - .62) * .8); d = smax(d, -(r - .27 - .03 * vn(x * 7, y * 7, z * 7)), .02); m = 0.
        if r < .5:
            c, q, t = cel(x * 9, y * 9, z * 9, 3); g = r - .30 + .07 * q + .12 * t; g = max(g, -(r - .17)) if False else g
            k = max(.225 - r + .06 * q + .05 * t, r - .33)
            if k < d and r > .1 and z < .80: d = k; e = .55 * ss(.30, .16, r); m = 2.
        return d, max(e, ss(.42, .27, r) * .35), m
    return f
@J
def nucleo(x, y, z): X, Y, Z = x, y - 1.18, z - .50; return max(abs(X) * .82 + abs(Y) * .57, abs(X) * .4 + abs(Y) * .5 + abs(Z) * .77, abs(Z) * .8 + abs(Y) * .6) - .13, 1., 3.
def punho(base, e0):   # rochedo com quatro nos de pedra
    @J
    def f(x, y, z):
        d = base(x, y, z); d = smax(d, -cx(x - 1.86, y - .10, z - .98, .55, .025, .12, .01), .02)
        for i in range(3): d = smax(d, -cx(x - 1.86 + .27 * (i - 1), y + .06, z - .95, .022, .30, .16, .01), .02)
        d, e = estratos(x, y, z, d, e0); g = max(abs(y + .06), 0.); return d, max(e, (1 - ss(.0, .05, abs(y - .10))) * ss(.62, .80, z) * .8), 0.
    return f
P = [bloco((0,1.20,.05), (.66,.40,.50), .06, (4,0,2), 21, 2600, 'peito', 'peito', 1.05, 8, .20, peito), dict(n='nucleo', f=nucleo, osso='nucleo', bb=((-.2,1.0,.3), (.2,1.36,.7)), h=.016, tris=120, uv=.5, farelo=20, dobra=99),
     bloco((0,2.02,.22), (.36,.38,.34), .05, (0,0,0), 22, 3000, 'cabeca', 'cabeca', 1.45, 4, .10, rosto),
     dict(bloco((0,2.2,-.5), (1.5,1.0,.7), .1, (0,0,0), 23, 3000, 'pico', 'pico', .85, 1, .01, pico), h=.020),
     bloco((.0,.62,.08), (.44,.15,.34), .05, (0,12,-3), 24, 700, 'ventre1', 'ventre1'), bloco((.03,.24,.06), (.52,.17,.40), .05, (0,-14,4), 25, 800, 'ventre2', 'ventre2'), bloco((-.05,-.20,.0), (.74,.24,.56), .06, (0,8,-2), 26, 900, 'base', 'raiz'),
     bloco((.40,1.72,.02), (.30,.13,.30), .04, (6,10,-14), 27, 500, 'gola1', 'gola'), bloco((-.42,1.70,.03), (.29,.14,.29), .04, (6,-16,13), 28, 500, 'gola2', 'gola'),
     *par(bloco((1.12,1.62,-.02), (.46,.38,.44), .06, (6,18,-16), 31, 1300, 'ombroE', 'ombroE', 1.0, 10, .27)), *par(bloco((1.48,1.10,.12), (.19,.17,.19), .04, (10,30,20), 32, 340, 'bracoE', 'bracoE', .9)),
     *par(bloco((1.74,.82,.26), (.15,.13,.16), .04, (30,10,40), 33, 260, 'pedraE', 'pedraE', .9)), *par(bloco((1.88,.50,.42), (.40,.24,.38), .05, (8,14,6), 34, 900, 'antebE', 'antebE', 1.0, 9, .25)), *par(bloco((1.86,.0,.62), (.50,.34,.44), .07, (0,6,0), 35, 1500, 'maoE', 'maoE', 1.0, 10, .22, punho))]
OS = ossos_par([('raiz', '', (0,0,0)), ('ventre2', 'raiz', (.03,.24,.06)), ('torso', 'raiz', (0,.45,0)), ('ventre1', 'torso', (0,.62,.08)), ('peito', 'torso', (0,1.1,0)), ('nucleo', 'peito', (0,1.18,.50)), ('gola', 'peito', (0,1.7,0)), ('pico', 'peito', (0,1.8,-.5)), ('cabeca', 'peito', (0,1.74,.1)),
     ('ombroE', 'peito', (1.0,1.6,0)), ('bracoE', 'ombroE', (1.40,1.22,.08)), ('pedraE', 'bracoE', (1.66,.92,.2)), ('antebE', 'bracoE', (1.66,.92,.22)), ('maoE', 'antebE', (1.88,.26,.54))])
CORES = [(.36,.27,.19), (.44,.40,.36), (.8,.5,.15), (1.,.7,.2), (1.0,.62,.12), (1.0,.75,.45), (.45,.5,.8)]
if __name__ == '__main__': principal('terra', P, OS, CORES, qual=(42, 34))
