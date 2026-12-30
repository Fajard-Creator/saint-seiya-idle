# GELO — fera curvada de cristais e presas: corcova de prismas, juba de pingentes, patas de garra
from forja_el import *
r_ = np.random.default_rng(11)
def feixe(l): return np.array(l, float)
# corcova e juba: base, ponta, raio, torcao
CR1 = feixe([(0,1.75,-.30,.02,3.05,-.75,.20,.2), (.30,1.72,-.34,.62,2.86,-.80,.17,.9), (-.30,1.72,-.34,-.66,2.74,-.72,.18,.4), (.58,1.62,-.25,1.16,2.55,-.55,.15,.1), (-.58,1.62,-.25,-1.10,2.62,-.6,.145,.7), (.12,1.8,-.05,.24,2.52,-.02,.11,.3), (-.16,1.8,-.05,-.34,2.42,.0,.10,.8)])
CR2 = feixe([(.82,1.55,-.05,1.62,2.22,-.22,.13,.5), (-.82,1.55,-.05,-1.58,2.30,-.25,.135,.2), (.95,1.45,.05,1.78,1.80,.0,.10,.0), (-.95,1.45,.05,-1.76,1.86,.02,.10,.6), (.72,1.62,.12,1.12,2.08,.2,.085,.3), (-.72,1.62,.12,-1.08,2.12,.18,.09,.9), (.44,1.78,.10,.66,2.32,.10,.09,.2), (-.44,1.78,.10,-.72,2.28,.14,.085,.5)])
@J
def lasca(x, y, z, d, fr, rel, pelo, sem=0):   # gelo lascado e pingentes que escorrem como pelo
    if d > .2 or d < -.16: return d - rel, 0.
    a, b, c = x + .07 * vn(x * 4, y * 4, z * 4), y + .07 * vn(x * 4 + 9, y * 4, z * 4), z; e, s, t = cel(a * fr, b * fr * .72, c * fr, sem)
    e2, s2, t2 = cel(x * fr * 2.6 + 3, y * fr * 1.6, z * fr * 2.6, sem + 1); r = d - rel * (.25 + .85 * s + 1.5 * t) - rel * .42 * (s2 + t2 * 1.4)
    f = cris(x * 6.5 + .8 * vn(x * 2, y * 2, z * 2), y * 1.25, z * 6.5, 2); r -= pelo * (f * .65 + .35 * f * abs(f))
    return r, (1 - ss(.0, .045, e)) * .85 * ss(-.35, .45, vn(x * 2.2, y * 2.2, z * 2.2) + .2)
@J
def corpo(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 1.12, .12, .80, .66, .70); d = smin(d, eli(ax, y, z, 0, 1.55, -.22, .80, .46, .62), .25); d = smin(d, eli(ax, y, z, .70, 1.36, .05, .44, .46, .44), .2); d = smin(d, eli(ax, y, z, 0, 1.0, -.95, .62, .62, .8), .3)
    d = smin(d, cap(ax, y, z, 0, 1.30, .45, 0, 1.14, .95, .42, .34), .2); d = smin(d, eli(ax, y, z, .62, .60, -1.0, .34, .6, .5), .2)
    d, e = lasca(x, y, z, d, 2.8, .055, .075 * ss(1.75, 1.2, y)); r = ln(x, y - .74, z - .72); d = smax(d, -(r - .235), .06); e = max(e, ss(.36, .22, r)); return d, e, 0.
@J
def nucleo(x, y, z): d = max(abs(x) * .85 + abs(y - .74) * .55 + abs(z - .62) * .4, abs(x) * .3 + abs(y - .74) * .62 + abs(z - .62) * .8) - .125; return d, 1., 3.
@J
def cris1(x, y, z): d, k = prismas(x, y, z, CR1); return d - .004 * cris(x * 9, y * 5, z * 9, 2), .55 * ss(2.3, 1.6, y) + .25 * (1 - ss(0., .05, abs(vn(x * 3, y * 1.4, z * 3 + k)))), 1.
@J
def cris2(x, y, z): d, k = prismas(x, y, z, CR2); return d - .004 * cris(x * 9, y * 5, z * 9, 2), .4 * ss(1.0, .6, abs(x)) + .25 * (1 - ss(0., .05, abs(vn(x * 3, y * 2, z * 3 + k)))), 1.
CORN = feixe([(.17,1.34,.98,.62,1.92,.62,.085,.3), (.25,1.28,.94,.86,1.60,.62,.075,.1), (.29,1.18,.95,.88,1.26,.70,.06,.5), (.07,1.40,1.02,.17,1.86,.78,.06,.2), (.28,1.06,1.02,.66,.92,.86,.05,.4)])
SABRE = curva([(.155,1.00,1.52,.055), (.185,.84,1.60,.052), (.19,.66,1.60,.036), (.165,.50,1.54,.004)], 12)
@J
def cabeca(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 1.20, 1.06, .30, .24, .34); d = smin(d, eli(ax, y, z, .20, 1.06, 1.10, .15, .14, .24), .08); d = smin(d, cap(ax, y, z, 0, 1.13, 1.25, 0, 1.05, 1.60, .19, .125), .08); d = smin(d, eli(ax, y, z, .085, 1.045, 1.60, .10, .085, .12), .05)
    d, e = lasca(x, y, z, d, 4.6, .020, .012, 3); d = smin(d, cap(ax, y, z, .035, 1.245, 1.42, .28, 1.36, 1.10, .045, .075), .03)
    d = smax(d, -cap(ax, y, z, .125, 1.175, 1.42, .235, 1.225, 1.26, .042, .04), .015); d = smin(d, eli(ax, y, z, 0, 1.125, 1.70, .065, .04, .05), .02); d = smax(d, -esf(ax, y, z, .035, 1.105, 1.735, .018), .008)
    d = smax(d, -cx(ax, y - .93, z - 1.42, .13, .055, .34, .04), .02); m = 0.
    g, k = prismas(ax, y, z, CORN); s = tubo(ax, y, z, SABRE); g = min(g, s)
    for i in range(4): u = .045 + .012 * i; g = min(g, cap(ax, y, z, u + .02 * i, .99, 1.62 - .11 * i, u + .02 * i, .89 - .02 * (i % 2), 1.63 - .11 * i, .022, .003))
    if g < d: d = g; e = .22 * ss(1.0, .4, abs(x)); m = 1. if s > g + .001 else 2.
    o = cap(ax, y, z, .135, 1.180, 1.375, .225, 1.220, 1.245, .030, .024)
    if o < d: d = o; e = 1.; m = 3.
    return d, e, m
@J
def mandibula(x, y, z):
    ax = abs(x); d = cap(ax, y, z, .19, .93, 1.02, .10, .80, 1.46, .070, .055); d = smin(d, cap(ax, y, z, .10, .80, 1.46, 0, .79, 1.52, .055, .055), .05); d = smin(d, eli(ax, y, z, 0, .80, 1.22, .15, .05, .26), .06); d, e = lasca(x, y, z, d, 5., .014, .01, 4); m = 0.; g = 1e9
    for i in range(4): g = min(g, cap(ax, y, z, .115 + .018 * i, .83, 1.46 - .12 * i, .115 + .018 * i, .955 - .02 * i + .03 * (i == 0), 1.47 - .12 * i, .024, .003))
    for i in range(4): u = .03 + .055 * i; g = min(g, cap(ax, y, z, u, .77, 1.45 - .10 * i, u * 1.08, .54 + .05 * i, 1.43 - .11 * i, .036, .003))
    if g < d: d = g; e = .15; m = 2.
    return d, e, m
@J
def braco(x, y, z): d = cap(x, y, z, .92, 1.30, .12, 1.34, .74, .34, .31, .24); d, e = lasca(x, y, z, d, 3.2, .045, .05, 5); return d, e, 0.
COT = feixe([(1.36,.80,.22,1.92,1.10,-.28,.10,.1), (1.42,.62,.26,2.02,.74,-.10,.085,.5), (1.30,.92,.30,1.66,1.34,.02,.075,.3), (1.40,.42,.44,1.84,.42,.16,.06,.2)])
@J
def anteb(x, y, z):
    d = cap(x, y, z, 1.34, .74, .34, 1.32, .20, .76, .25, .27); d = smin(d, eli(x, y, z, 1.36, .56, .46, .29, .32, .30), .1); d, e = lasca(x, y, z, d, 3.4, .045, .06, 6); g, k = prismas(x, y, z, COT); m = 0.
    if g < d: d = g; e = .25; m = 1.
    return d, e, m
@J
def pata(x, y, z):
    d = eli(x, y, z, 1.32, .10, .88, .31, .17, .30)
    for i in range(4): u = 1.08 + .16 * i; d = smin(d, cap(x, y, z, u + .02, .12, 1.0, u, .06, 1.20 - .03 * (i - 1.5) ** 2, .095, .085), .05)
    d, e = lasca(x, y, z, d, 4.4, .025, .02, 7); m = 0.; g = 1e9
    for i in range(4): u = 1.08 + .16 * i; k = .03 * (i - 1.5) ** 2; w = .035 * (i - 1.5); g = min(g, cap(x, y, z, u, .09, 1.22 - k, u + w, .10, 1.42 - k, .062, .045), cap(x, y, z, u + w, .10, 1.42 - k, u + w * 1.8, -.08, 1.66 - k, .045, .003))
    if g < d: d = g; e = .2; m = 1.
    return d, e, m
P = [dict(n='corpo', f=corpo, osso='peito', osso2='torso', de=(0, 1.1, 0), ate=(0, 1.0, -.75), bb=((-1.4,-.05,-1.9), (1.4,2.2,1.42)), h=.0145, tris=4200, uv=.95),
     dict(n='nucleo', f=nucleo, osso='nucleo', bb=((-.3,.45,.3), (.3,1.05,.95)), h=.02, tris=120, uv=.5, dobra=99, farelo=20),
     dict(n='cris1', f=cris1, osso='cris1', bb=((-1.4,1.3,-1.1), (1.4,3.15,.3)), h=.014, tris=900, uv=.7, alisa=2),
     dict(n='cris2', f=cris2, osso='cris2', bb=((-2.0,1.2,-.5), (2.0,2.5,.4)), h=.013, tris=900, uv=.7, alisa=2),
     escala(dict(n='cabeca', f=cabeca, osso='cabeca', bb=((-1.0,.44,.5), (1.0,2.0,1.82)), h=.0105, tris=3600, uv=1.3), 1.22, (0, 1.12, .95), (0, .10, .0)),
     escala(dict(n='mandibula', f=mandibula, osso='mandibula', bb=((-.32,.5,.88), (.32,1.02,1.62)), h=.0095, tris=1300, uv=1.25), 1.22, (0, 1.12, .95), (0, .10, .0)),
     *par(dict(n='bracoE', f=braco, osso='bracoE', bb=((.5,.38,-.3), (1.7,1.72,.68)), h=.013, tris=800, uv=.9)),
     *par(dict(n='antebE', f=anteb, osso='antebE', bb=((.95,-.1,-.4), (2.12,1.42,1.14)), h=.013, tris=1100, uv=.95)),
     *par(dict(n='pataE', f=pata, osso='maoE', bb=((.88,-.12,.5), (1.78,.34,1.72)), h=.0115, tris=1200, uv=1.0))]
OS = ossos_par([('raiz', '', (0,0,0)), ('torso', 'raiz', (0,1.0,-.9)), ('peito', 'torso', (0,1.2,-.1)), ('nucleo', 'peito', (0,.74,.62)), ('cris1', 'peito', (0,1.7,-.3)), ('cris2', 'peito', (0,1.55,0)), ('cabeca', 'peito', (0,1.25,.62)), ('mandibula', 'cabeca', (0,1.04,.98)),
     ('bracoE', 'peito', (.86,1.36,.08)), ('antebE', 'bracoE', (1.34,.74,.34)), ('maoE', 'antebE', (1.32,.16,.80))])
CORES = [(.42,.62,.78), (.55,.8,.95), (.8,.88,.92), (.6,.9,1.), (.25,.75,1.0), (.55,.8,1.), (.5,.35,.9)]
if __name__ == '__main__': principal('gelo', P, OS, CORES)
