# SOMBRA — vazio encapuzado: capuz com muitos olhos, costelas em volta de um nucleo que engole a luz, quatro bracos de garra
from forja_el import *
r_ = np.random.default_rng(5)
OLHOS = np.array([(-.135,2.05,.36,.058,.030,.35), (.135,2.05,.36,.058,.030,-.35), (-.235,2.17,.27,.040,.022,.6), (.235,2.17,.27,.040,.022,-.6), (-.10,2.215,.34,.034,.020,.3), (.10,2.215,.34,.034,.020,-.3), (0,2.325,.30,.040,.034,0), (-.215,1.92,.27,.032,.018,.1), (.215,1.92,.27,.032,.018,-.1), (-.08,1.905,.35,.026,.016,.2), (.08,1.905,.35,.026,.016,-.2)], float)
OLHOM = np.array([(.62,1.56,.40,.070), (-.70,1.40,.40,.082), (.86,1.62,.24,.052), (-.92,1.66,.20,.060), (.74,1.18,.42,.056), (-.56,1.10,.44,.050), (.98,1.32,.24,.075), (-1.02,1.24,.22,.05), (.60,.80,.46,.062), (-.70,.76,.46,.070), (-.44,1.72,.36,.045), (.42,1.74,.36,.05)], float)
@J
def pano(x, y, z, d, k):   # dobras de tecido e fiapos
    f = cris(x * 5 + 1.2 * vn(x * 2, y * 1.2, z * 2), y * .85 + .4 * vn(x * 2, y, z * 2), z * 5, 3); g = cris(x * 15, y * 2.6, z * 15, 2); return d - k * (f * .75 + .25 * g), ss(.30, -.35, f)
@J
def capuz(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 2.08, .03, .50, .62, .52); d = smin(d, cap(x, y, z, .0, 2.50, -.02, .06, 2.86, -.34, .27, .13), .16); d = smin(d, cap(x, y, z, .06, 2.86, -.34, -.10, 3.06, -.66, .13, .02), .08); d = smin(d, eli(ax, y, z, .30, 1.72, .06, .42, .26, .44), .2)
    bico = cap(x, y, z, 0, 2.66, .42, 0, 2.44, .66, .06, .012); d = smin(d, bico, .22); d, s = pano(x, y, z, d, .045)
    b = eli(ax, y, z, 0, 2.06, .44, .335, .46, .46); d = smax(d, -b, .045); e = 0.; m = 0.
    borda = abs(b); d -= .022 * ss(.05, .0, borda) * ss(.0, .3, z)
    if b < .03: m = 1.
    for i in range(11):
        O = OLHOS[i]; X, Y = gx(x - O[0], y - O[1], O[5]); o = eli(X, Y, z - O[2] + .045, 0, 0, 0, O[3], O[4], .05)
        if o < d: d = o; e = 1.; m = 3.
    f = eli(ax, y, z, 0, 2.06, .16, .33, .44, .16)   # o vazio la dentro
    if f < d: d = f; m = 1.; e = 0.
    return d, max(e, s * .0), m
@J
def manto(x, y, z):
    ax = abs(x); a = math.atan2(z, x); q = math.sqrt(x * x * .72 + z * z * 1.25); al = clamp((1.72 - y) / 1.9); r = .52 + .62 * al ** .7 + .10 * math.sin(a * 9 + 2 * vn(x, y, z)) * al
    d = (q - r) * .8; d = smin(d, eli(ax, y, z, .62, 1.62, -.04, .55, .27, .40), .22); d = smax(d, y - 1.86, .15)
    abre = (.10 + .46 * ss(1.78, 1.05, y) * ss(-.35, .5, y)); f = cx(x, y - .95, z - .75, abre, .82, .72, .10); d, s = pano(x, y, z, d, .075); d = smax(d, -f, .05)
    dentro = (q - r + .13) * .8; d = max(d, -max(dentro, y - 1.45)); rasg = y + .15 - .55 * abs(math.sin(a * 5.5 + 1.3)) - .25 * vn(x * 5, 1, z * 5); d = max(d, -(rasg) * .6); m = 0.; e = 0.
    o2 = 9.
    for i in range(12):
        O = OLHOM[i]; X, Y, Z = x - O[0], y - O[1], z - O[2]; L = ln(X, Y, Z)
        if L < .3: pal = eli(X, Y, Z, 0, 0, 0, O[3] * 1.5, O[3] * 1.05, .14); d = smin(d, pal, .05)
    for i in range(12):
        O = OLHOM[i]; X, Y, Z = x - O[0], y - O[1], z - O[2]
        if ln(X, Y, Z) < .3:
            c = eli(X, Y, Z - .10, 0, 0, 0, O[3], O[3] * (.50 + .1 * math.sin(i * 2.)), .10); d = smax(d, -c, .02); o = esf(X, Y, Z, 0, 0, .055, O[3] * .92)
            if o < o2: o2 = o
    if o2 < d: d = o2; e = 1.; m = 3.
    return d, e, m
@J
def costelas(x, y, z):
    ax = abs(x); d = tubo(x, y, z, ESPINHA); 
    for i in range(5):
        k = i * .165; R = .40 - .035 * abs(i - 1.6); X, Y, Z = ax, y - (1.46 - k) + .22 * ss(0., .5, z + .2), (z - .06) * .95; q = math.sqrt(X * X + Z * Z); a = math.atan2(X, Z); c = math.sqrt((q - R) ** 2 + (Y * 1.0) ** 2) - (.040 - .012 * ss(1.4, .25, a))
        if a < .30: c = max(c, (.30 - a) * R)
        d = smin(d, c, .03)
    return d - .008 * cris(x * 12, y * 12, z * 12, 2), .25 * ss(.45, .15, ln(x, y - 1.12, z - .2)), 2.
ESPINHA = curva([(0,1.62,-.32,.07), (0,1.3,-.38,.075), (0,.95,-.36,.07), (0,.6,-.28,.055), (0,.3,-.2,.03)], 14)
@J
def nucleo(x, y, z): return esf(x, y, z, 0, 1.12, .20, .155), 1., 3.
@J
def braco(x, y, z):   # manga rasgada e braco seco
    d = cap(x, y, z, .92, 1.66, .02, 1.58, 1.28, .20, .10, .065); m = cap(x, y, z, .86, 1.66, .0, 1.36, 1.34, .12, .25, .24); t = clamp((x - .86) / .6); m, s = pano(x * 1.3, y, z, m, .07); m = max(m, (x - 1.36 - .18 * vn(y * 7, z * 7, 3) - .2 * ss(1.5, 1.0, y)) * .7)
    m = smin(m, max(cap(x, y, z, 1.1, 1.35, .05, 1.2, .85, .0, .16, .02) - .05 * cris(x * 6, y, z * 6, 2), -9), .1); return smin(d - .01 * cris(x * 11, y * 5, z * 11, 2), m, .03), 0., 0.
@J
def anteb(x, y, z):
    d = tubo(x, y, z, ANT, .04); d -= .014 * cris(x * 12, y * 4, z * 12, 2); c = cap(x, y, z, 1.60, 1.26, .18, 1.92, .98, -.12, .055, .003); d = smin(d, c, .04); return d, 0., 2.
ANT = curva([(1.58,1.28,.20,.085), (1.72,1.20,.46,.062), (1.80,1.16,.74,.052), (1.83,1.16,.92,.075)], 10)
def garras():
    o = []
    for i in range(5):
        a = math.radians(-62 + 31 * i); u, v = math.sin(a), math.cos(a); L = .42 + .10 * math.cos((i - 2.2) * .8); P0 = np.array([1.84, 1.16, .95]); D = np.array([u * .95, v * .62, .55]); D /= np.linalg.norm(D)
        a1 = P0 + D * L * .55; a2 = a1 + (D * .55 + np.array([0, -.10, .85])) * L * .55; a3 = a2 + np.array([u * .1, -.72, .55]) * L * 1.15
        o.append(curva([(*P0, .055), (*a1, .046), (*a2, .036), (*(a2 * .55 + a3 * .45), .024), (*a3, .002)], 9))
    return np.array(o)
GAR = garras()
@J
def mao(x, y, z):
    d = eli(x, y, z, 1.84, 1.17, .94, .125, .09, .10)
    for i in range(5):
        d = smin(d, tubo(x, y, z, GAR[i]), .02)
        for j in (2, 5): d = smin(d, esf(x, y, z, GAR[i, j, 0], GAR[i, j, 1], GAR[i, j, 2], GAR[i, j, 3] * 1.35), .015)
    return d - .006 * cris(x * 14, y * 14, z * 14, 2), 0., 2.
def menor(p, n):   # segundo par de bracos: menor e mais baixo
    q = escala(dict(p, n=p['n'][:-1] + '2E', tris=int(p['tris'] * .6), h=p['h'] * .72, uv=p.get('uv', 1) * 1.1, osso=n), .66, (.70, 1.5, 0), (-.02, -.62, .18)); return q
B = dict(n='bracoE', f=braco, osso='bracoE', bb=((.55,.7,-.4), (1.85,2.0,.55)), h=.0125, tris=900, uv=.9); AT = dict(n='antebE', f=anteb, osso='antebE', bb=((1.42,.9,-.2), (2.0,1.44,1.06)), h=.0095, tris=560, uv=1.0); MA = escala(dict(n='maoE', f=mao, osso='maoE', bb=((1.1,.45,.8), (2.6,1.82,1.72)), h=.0115, tris=1300, uv=.95), 1.42, (1.83, 1.16, .90))
P = [dict(n='capuz', f=capuz, osso='cabeca', bb=((-.85,1.4,-.85), (.85,3.2,.9)), h=.0125, tris=3600, uv=1.15), dict(n='manto', f=manto, osso='peito', osso2='manto', de=(0, 1.3, 0), ate=(0, .1, 0), bb=((-1.45,-.75,-1.2), (1.45,1.95,1.2)), h=.0165, tris=5000, uv=.95),
     dict(n='costelas', f=costelas, osso='peito', bb=((-.5,.1,-.5), (.5,1.75,.55)), h=.0105, tris=2200, uv=1.0, folga=9), dict(n='nucleo', f=nucleo, osso='nucleo', bb=((-.2,.9,0), (.2,1.32,.4)), h=.016, tris=260, uv=.5, farelo=20),
     *par(B), *par(AT), *par(MA), *par(menor(B, 'brac2E')), *par(menor(AT, 'ante2E')), *par(menor(MA, 'mao2E'))]
def m2(c): c = np.array(c, float); q = (c - [.70, 1.5, 0]) * .66 + [.70, 1.5, 0] + [-.02, -.62, .18]; return tuple(q)
OS = ossos_par([('raiz', '', (0,0,0)), ('torso', 'raiz', (0,.5,0)), ('peito', 'torso', (0,1.3,-.05)), ('manto', 'peito', (0,1.2,-.1)), ('nucleo', 'peito', (0,1.12,.20)), ('cabeca', 'peito', (0,1.72,0)), ('bracoE', 'peito', (.86,1.68,.0)), ('antebE', 'bracoE', (1.58,1.28,.20)), ('maoE', 'antebE', (1.83,1.16,.90)),
     ('brac2E', 'peito', m2((.86,1.68,.0))), ('ante2E', 'brac2E', m2((1.58,1.28,.20))), ('mao2E', 'ante2E', m2((1.83,1.16,.90)))])
CORES = [(.10,.08,.13), (.01,.008,.012), (.30,.27,.30), (.9,.6,1.), (.75,.35,1.0), (.55,.3,1.), (.25,.4,.9)]
if __name__ == '__main__': principal('sombra', P, OS, CORES)
