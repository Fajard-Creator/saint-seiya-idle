# AGUA — mare de pe: corpo de correntes translucidas sob carapaca de coral e concha; bracos que viram ondas; perola no peito
from forja_el import *
r_ = np.random.default_rng(8)
@J
def corrente(x, y, z, d, k, sem=0.):   # musculos de agua: sulcos que descem torcendo
    if d > .2 or d < -.16: return d, 0.
    a = math.atan2(z, x); w = fbm(x * 1.6 + sem, y * 1.1, z * 1.6, 3); f = cris(x * 2.6 + w * 1.1, y * .85 + a * .35 + sem, z * 2.6, 2); g = vn(x * 7 + w * 3, y * 2.4, z * 7); r = d - k * (f * .8 + .25 * g); return r, ss(.25, .75, f) * .55 + ss(.45, .8, g) * .2
def coral(base, n, sem, comp, esp, abre=.6, sobe=.5):   # galhos de coral por divisao
    g = np.random.default_rng(sem); L = []
    def galho(p, d, l, r, k):
        q = p + d * l; m = (p + q) / 2 + g.normal(size=3) * l * .10; L.append((*p, *m, r, r * .88)); L.append((*m, *q, r * .88, r * .74))
        if k == 0: return
        for i in range(2 if k > 1 else 3):
            e = d + g.normal(size=3) * abre; e[1] += sobe * .5; e /= np.linalg.norm(e); galho(q, e, l * (.70 + .2 * g.random()), r * .74, k - 1)
    for p, d in base: d = np.array(d, float); galho(np.array(p, float), d / np.linalg.norm(d), comp, esp, n)
    return np.array(L)
@J
def ramos(x, y, z, L):
    d = 1e9
    for i in range(L.shape[0]):
        q = L[i]; mx, my, mz = (q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2
        if ln(x - mx, y - my, z - mz) < .5: d = smin(d, cap(x, y, z, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]), .025)
    return min(d, .4)
@J
def concha(x, y, z, c0, c1, c2, r, gx_, gz_, n, k):   # leque canelado (vieira) abrindo em +y
    X, Y, Z = x - c0, y - c1, z - c2; Y, Z = gx(Y, Z, gx_); X, Y = gx(X, Y, gz_); a = math.atan2(X, Y + r * .55); R = math.hypot(X, Y + r * .55); s = abs(math.sin(a * n)); b = r * 1.5 * (1 + .03 * s); h = .42 * r * (1 - (R / b) ** 2) + .045 * r * s * ss(.1, .8, R / b)
    d = max(abs(Z - h) - .035 * r - .02, R - b, abs(a) - 1.05) * .7; return d - .008 * math.sin(R * k)
@J
def torso(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 1.14, -.02, .84, .58, .48); d = smin(d, eli(ax, y, z, .42, 1.30, .22, .46, .30, .26), .14); d = smin(d, eli(ax, y, z, .60, 1.58, -.10, .48, .28, .34), .2); d = smin(d, eli(ax, y, z, 0, .45, .0, .56, .66, .42), .22)
    q = math.sqrt(x * x + z * z); a = math.atan2(z, x); d = smin(d, max(q - (.60 + 1.05 * max(0., .28 - y) ** 1.2 + .05 * math.sin(a * 7 + y * 9)), y - .3), .28); d = max(d, -.42 - y); d, e = corrente(x, y, z, d, .075); r = ln(x, y - 1.12, z - .58); d = smax(d, -(r - .25), .06); return d, max(e, ss(.40, .24, r) * .6), 0.
@J
def perola(x, y, z): return esf(x, y, z, 0, 1.12, .50, .165), 1., 3.
@J
def valvas(x, y, z):   # concha do nucleo, aberta em cima e embaixo, e o peitoral de coral
    d = concha(x, y, z, 0, 1.10, .36, .40, -.10, 0., 8.5, 46.); d = min(d, concha(x, -(y - .97) * 1. , z, 0, -.02, .52, .27, -1.05, 0., 7.5, 60.)); e = 0.; ax = abs(x)
    X, Y, Z = x, y - 1.60 - .12 * ax, z - .02; Y, Z = gx(Y, Z, .30); p = (toro(X * .80, Y, Z, .47, .135) - .035 * abs(vn(x * 4, y * 4, z * 4))) * .8; c, s, t = cel(x * 6.5, y * 6.5, z * 6.5, 2); p -= .040 * ss(0., .35, c) + .025 * t - .02; p = smax(p, -(z + .1), .05); d = min(d, p)
    return d, e, 1.
COR = coral([((.0,2.30,.05),(0,1,-.15)), ((.17,2.24,.05),(.55,1,-.1)), ((-.17,2.24,.05),(-.55,1,-.1)), ((.29,2.10,.0),(1.1,.55,-.1)), ((-.29,2.10,.0),(-1.1,.55,-.1))], 2, 4, .30, .062, .42)
@J
def cabeca(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 1.98, .20, .32, .30, .32); d = smin(d, eli(ax, y, z, .16, 1.80, .30, .18, .14, .22), .1); d, e = corrente(x, y, z, d, .035, 3.); m = 0.
    d = smax(d, -cap(ax, y, z, .085, 1.93, .54, .22, 1.99, .42, .062, .050), .02); d = smax(d, -eli(ax, y, z, 0, 1.70, .50, .20, .085, .20), .03); e = max(e, .7 * ss(.04, -.04, eli(ax, y, z, 0, 1.70, .44, .22, .11, .2)))
    c = smin(cap(ax, y, z, .02, 2.03, .54, .30, 2.12, .34, .055, .080), eli(ax, y, z, 0, 2.18, .22, .33, .14, .27), .06); c = smin(c, cap(ax, y, z, .0, 2.10, .52, .0, 1.86, .575, .05, .03), .04); c = smin(c, ramos(x, y, z, COR), .05); q, s, t = cel(x * 9, y * 9, z * 9, 4); c -= .012 * ss(0., .4, q) + .010 * t
    if c < d: d = c; e = 0.; m = 1.
    for i in range(5):   # barba de correntes
        u = -.20 + .10 * i; b = cap(x, y, z, u, 1.62, .46 - u * u, u * 1.35 + .03 * math.sin(y * 14 + i), 1.30 + .1 * abs(i - 2), .52 - u * u * 2, .058, .012)
        if b < d + .03: d = smin(d, b, .05)
    o = cap(ax, y, z, .10, 1.93, .455, .205, 1.975, .37, .036, .028)
    if o < d: d = o; e = 1.; m = 3.
    return d, e, m
COS = np.vstack([coral([((1.02,1.74,-.10),(.35,1,-.2)), ((1.32,1.66,-.02),(.9,.8,0)), ((.80,1.78,-.22),(-.05,1,-.5))], 2, 9, .27, .066, .45), coral([((1.50,1.48,.10),(1,.35,.2))], 1, 12, .2, .055, .5)])
@J
def ombro(x, y, z):   # caracol gigante e coral
    X, Y, Z = x - 1.14, y - 1.52, z - .02; X, Y = gx(X, Y, -.55); q = math.sqrt(X * X + Z * Z); a = math.atan2(Z, X); h = clamp(Y / .55); d = eli(X, Y, Z, 0, 0, 0, .52, .36, .47); w = Y * 13 - a / 6.28318 * 2.; d -= .030 * abs(math.sin(w * 1.57)) * ss(-.1, .12, Y); d = smax(d, -(Y + .10), .04); d = smax(d, -eli(X, Y + .16, Z, 0, 0, 0, .44, .26, .40), .03); s = .5 + .5 * math.sin(a * 26); d -= .008 * s
    q, s, t = cel(x * 7, y * 7, z * 7, 6); c = ramos(x, y, z, COS) - .010 * ss(0., .4, q) - .008 * t; d = min(d, c); return d, 0., 1. if c > d + .001 else 2.
BR = np.array([(1.12,1.48,.0,.30), (1.45,1.12,.04,.27), (1.66,.84,.10,.22)], float)
@J
def braco(x, y, z): d = tubo(x, y, z, BR, .14); d, e = corrente(x, y, z, d, .06, 5.); return d, e, 0.
@J
def onda(x, y, z):   # antebraco: vagalhao que enrola para a frente, com crista de dedos de espuma
    d = tubo(x, y, z, AN, .18); X = x - 1.92; t = clamp((.95 - y) / 1.15); lx = .16 + .32 * ss(.0, .8, t); cr = tubo(0., y, z, CRI); cz_ = max(cr, abs(X) - lx) ; cz_ = smax(cr, abs(X) - lx, .10); d = smin(d, cz_, .16); d, e = corrente(x, y, z, d, .05, 9.)
    m = 0.; g = 1e9
    for i in range(6): u = -.36 + .145 * i; k = .06 * math.sin(i * 2.4); g = min(g, tubo(X - u, y + k, z - k * .5, DED, .02))
    if g < d + .04: d = smin(d, g, .05); e = max(e, ss(.75, 1.15, z) * .9)
    return d - .010 * cris(x * 8, y * 8, z * 8, 2) * ss(.6, 1., z), max(e, ss(.80, 1.15, z) * .75), 0.
AN = np.array([(1.66,.84,.10,.24), (1.80,.55,.16,.33), (1.92,.20,.22,.42), (1.96,-.12,.20,.40)], float)
CRI = curva([(0,.60,.05,.16), (0,.52,.42,.17), (0,.32,.74,.14), (0,.06,.90,.10), (0,-.14,.86,.06), (0,-.22,.72,.025)], 16)
DED = curva([(0,.02,.90,.070), (0,-.18,.99,.058), (0,-.36,.96,.040), (0,-.47,.84,.006)], 9)
P = [dict(n='torso', f=torso, osso='peito', osso2='torso', de=(0, .95, 0), ate=(0, .45, 0), bb=((-1.55,-.44,-1.5), (1.55,2.0,1.5)), h=.0165, tris=4200, uv=.85), dict(n='perola', f=perola, osso='nucleo', bb=((-.2,.92,.3), (.2,1.32,.72)), h=.016, tris=300, uv=.4, farelo=20),
     dict(n='valvas', f=valvas, osso='peito', bb=((-.95,.6,-.15), (.95,2.0,1.05)), h=.0115, tris=1900, uv=1.0, folga=9), escala(dict(n='cabeca', f=cabeca, osso='cabeca', bb=((-1.15,1.2,-.5), (1.15,3.2,.75)), h=.0125, tris=4200, uv=1.15), 1.15, (0, 1.75, .1), (0, .04, .05)),
     *par(dict(n='ombroE', f=ombro, osso='ombroE', bb=((.4,1.1,-.8), (2.15,2.7,.65)), h=.0135, tris=2100, uv=.9)), *par(dict(n='bracoE', f=braco, osso='bracoE', bb=((.75,.55,-.38), (1.95,1.86,.42)), h=.014, tris=500, uv=.8)), *par(dict(n='antebE', f=onda, osso='antebE', bb=((1.25,-.62,-.35), (2.5,1.15,1.16)), h=.0135, tris=2300, uv=.95))]
OS = ossos_par([('raiz', '', (0,0,0)), ('torso', 'raiz', (0,.3,0)), ('peito', 'torso', (0,.85,-.05)), ('nucleo', 'peito', (0,1.12,.50)), ('cabeca', 'peito', (0,1.76,.08)), ('ombroE', 'peito', (.85,1.48,-.05)), ('bracoE', 'ombroE', (1.12,1.48,.0)), ('antebE', 'bracoE', (1.66,.84,.10))])
CORES = [(.05,.28,.38), (.75,.35,.28), (.80,.68,.52), (.9,1.,1.), (.35,.95,1.0), (.4,.85,1.), (.3,.45,.9)]
if __name__ == '__main__': principal('agua', P, OS, CORES)
