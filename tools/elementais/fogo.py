# FOGO — bruto de placas de obsidiana sobre magma, ombros-vulcao, boca de fornalha e nucleo com garras
from forja_el import *
NX, NY, NZ = 0., 1.02, .56   # nucleo
LASCAS = np.array([  # base xyz, ponta xyz, raio — estilhacos das costas
    (.16,1.78,-.36,.34,2.62,-.62,.13), (.52,1.78,-.34,.86,2.40,-.58,.12), (.86,1.66,-.32,1.34,2.12,-.62,.11), (.34,1.62,-.45,.62,2.18,-.95,.12), (.0,1.80,-.42,-.02,2.36,-.86,.12)], float)
CHIFRE = curva([(.17,1.98,.34,.105), (.40,2.08,.30,.10), (.62,2.22,.33,.082), (.74,2.44,.46,.058), (.70,2.66,.64,.032), (.60,2.78,.78,.006)], 20)
CHIFRE2 = curva([(.24,1.86,.34,.07), (.42,1.88,.34,.06), (.56,1.96,.42,.04), (.62,2.06,.54,.005)], 10)
@J
def placas(x, y, z, d, fr, rel, ab, sem=0):   # magma por baixo, lascas de obsidiana por cima
    if d > .16 or d < -.14: return d - rel * .9, 0.
    w = .10; a, b, c = x + w * vn(x * 3, y * 3, z * 3), y + w * vn(x * 3 + 9, y * 3, z * 3), z + w * vn(x * 3, y * 3 + 9, z * 3)
    e, s, t = cel(a * fr, b * fr, c * fr, sem); g = clamp(ab + .55 * vn(x * 1.7 + 3, y * 1.7 + sem, z * 1.7), .04, 1.)
    l = .015 + .13 * g; b = ss(l * .45, l + .05, e); f = cris(x * 7, y * 7, z * 7, 3)
    e2, s2, t2 = cel(a * fr * 2.7 + 5, b * fr * 2.7, c * fr * 2.7, sem + 1)
    r = d - rel * (b * (.45 + 1.0 * s) + b * t * 1.15) - .012 * b * f - b * (t2 * .020 + .010 * ss(.0, .09, e2)); r += (1 - b) * .012 * vn(x * 16, y * 16, z * 16)
    br = (1 - ss(l * .35, l * 1.25 + .02, e)) + (1 - ss(.0, .035, e2)) * .55 * ss(.35, .75, g + .25 * vn(x * 5, y * 5, z * 5))
    return r, clamp(br)
@J
def torso(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 1.14, -.04, .90, .60, .48); d = smin(d, eli(ax, y, z, .44, 1.32, .25, .50, .31, .25), .10)
    d = smin(d, eli(ax, y, z, .62, 1.62, -.14, .50, .28, .34), .18); d = smin(d, eli(ax, y, z, 0, 1.62, -.22, .55, .34, .34), .2); d = smin(d, eli(ax, y, z, .74, 1.0, -.1, .27, .46, .32), .12)
    m = eli(x, y, z, 0, .42, .0, .56, .62, .38)
    for i in range(3): m = smin(m, eli(ax, y, z, .17, .66 - .23 * i, .33 - .02 * i, .19, .115, .10), .05)
    d = smin(d, m, .16); q = math.sqrt(x * x + z * z); d = smin(d, max(q - (.62 + .75 * max(0., .15 - y) + .1 * vn(x * 2, y * 2, z * 2)), y - .16), .2)
    r = ln(x - NX, y - NY, z - NZ - .05); d = smax(d, -(ln(x - NX, y - NY, (z - NZ - .06) * .8) - .255), .05); d = max(d, -.38 - y)
    d, e = placas(x, y, z, d, 3.0, .055, .42)
    if abs(z - NZ) < .5 and r < .75:   # garras de obsidiana em volta do nucleo e fendas que saem dele
        a = math.atan2(y - NY, x); n = 9; k = math.floor(a / 6.28318 * n + .5) * 6.28318 / n; u, v = math.cos(k), math.sin(k); gr = .9 + .25 * h3(int(k * 9 + 50), 3, 1)
        g = cap(x, y, z, u * .44 * gr, NY + v * .42 * gr, NZ - .14, u * .30, NY + v * .30, NZ + .075, .085, .062); g = smin(g, cap(x, y, z, u * .30, NY + v * .30, NZ + .075, u * .125, NY + v * .125, NZ + .11, .058, .006), .03)
        g -= .006 * cris(x * 12, y * 12, z * 12, 3); da = abs(a - k - 6.28318 / n / 2) if a > k else abs(a - k + 6.28318 / n / 2)
        rx = 1 - ss(.012, .05, abs(da) * r + .018 * vn(x * 14, y * 14, 1)); e = max(e, rx * ss(.72, .3, r))
        if r < .30: e = max(e, ss(.31, .25, r))
        if g < d: d = g; e = ss(.20, .12, math.hypot(x, y - NY)) * .5
    return d, e, 0.
@J
def nucleo(x, y, z): return esf(x, y, z, NX, NY, NZ - .04, .165) - .02 * vn(x * 9, y * 9, z * 9), 1., 3.
@J
def costas(x, y, z):   # estilhacos nas costas: a silhueta serrilhada
    d = 1e9; s = 1. if x >= 0 else -1.
    for i in range(LASCAS.shape[0]):
        L = LASCAS[i]; k = 1 + .22 * (h3(i, int(s) + 4, 7) - .5) * 2; bx, by, bz = L[0], L[1], L[2]; px, py, pz = bx + (L[3] - bx) * k, by + (L[4] - by) * k, bz + (L[5] - bz) * k
        X = x * s if i < 4 else x; dx, dy, dz = px - bx, py - by, pz - bz; H = ln(dx, dy, dz); dx, dy, dz = dx / H, dy / H, dz / H; t = (X - bx) * dx + (y - by) * dy + (z - bz) * dz
        ox, oy, oz = X - bx - dx * t, y - by - dy * t, z - bz - dz * t; q = max(abs(ox * .8 + oy * .5) * 1.1 + abs(oz) * .75, abs(ox - .3 * oz)); r = L[6] * 1.25 * (1 - max(t, 0.) / H) ** .8 if t < H else 0.
        d = min(d, max(q - r, -t - .15, t - H) * .75)
    b = .5 + .5 * vn(x * 5, y * 5, z * 5); d -= .010 * cris(x * 8, y * 4, z * 8, 3); return d, .75 * (1 - ss(.0, .035, abs(vn(x * 3.1, y * 2.3, z * 3.1)))) * ss(2.5, 1.7, y), 2.
@J
def cabeca(x, y, z):
    ax = abs(x); d = eli(ax, y, z, 0, 1.90, .30, .27, .22, .29); d = smin(d, eli(ax, y, z, .20, 1.72, .36, .12, .15, .18), .08); d = smin(d, eli(ax, y, z, 0, 1.70, .30, .22, .2, .24), .1)
    d = smin(d, cap(ax, y, z, .0, 1.80, .62, .0, 1.70, .655, .038, .05), .05)              # nariz
    d = smin(d, cap(ax, y, z, .06, 1.665, .60, .20, 1.655, .50, .055, .05), .05)            # labio de pedra
    d = smin(d, cap(ax, y, z, .10, 1.70, .60, .275, 1.79, .42, .045, .07), .03)               # maca do rosto
    d = smin(d, cap(ax, y, z, .0, 1.86, .63, .0, 2.12, .34, .055, .075), .05)                # crista
    d = smax(d, -eli(ax, y, z, 0, 1.52, .52, .20, .135, .30), .03)                            # fornalha
    e0 = ss(.03, -.03, eli(ax, y, z, 0, 1.52, .47, .22, .15, .30)); d, e = placas(x, y, z, d, 4.6, .015, .05, 3); e = max(e * .7 * ss(.55, .42, z), e0)
    d = smax(d, -cap(ax, y, z, .060, 1.768, .70, .215, 1.822, .60, .062, .056), .02)          # orbita rasgada
    d = smin(d, cap(ax, y, z, .02, 1.846, .690, .31, 1.99, .47, .046, .085) - .012 * cris(x * 9, y * 9, z * 9, 2), .02)   # sobrancelha em V
    d = smin(d, cap(ax, y, z, .03, 1.70, .665, .24, 1.745, .55, .030, .05), .03)
    m = 0.; g = 1e9
    for i in range(4): u = .035 + .05 * i; g = min(g, cap(ax, y, z, u, 1.66 - .003 * i, .625 - .5 * u * u * 6 * .55, u * .95, 1.555 + .018 * (i % 2) + .01 * i, .625 - .5 * u * u * 6 * .55, .026, .004))
    c = tubot(ax, y, z, CHIFRE); c2, s2 = tubot(ax, y, z, CHIFRE2); n = .010 * math.sin(c[1] * 62) * ss(.62, .2, c[1]); c1 = min(c[0] - n - .008 * cris(x * 9, y * 9, z * 9, 2), c2 - .006 * math.sin(s2 * 70)) * .85
    if c1 < d: d = c1; e = .8 * (1 - ss(.0, .05, abs(vn(x * 4, y * 4, z * 4)))) * ss(.5, .1, c[1]); m = 2.
    if g < d: d = g; e = .12; m = 2.
    o = cap(ax, y, z, .082, 1.773, .610, .200, 1.815, .535, .036, .026)
    if o < d: d = o; e = 1.; m = 3.
    return d, e, m
BARBA = np.array([(.0,1.40,.62,.0,1.22,.71,.055), (.09,1.41,.60,.10,1.25,.67,.05), (.17,1.44,.53,.21,1.25,.57,.05), (.24,1.50,.44,.31,1.30,.45,.045), (.05,1.38,.55,.05,1.20,.55,.05)], float)
@J
def mandibula(x, y, z):
    ax = abs(x); d = cap(ax, y, z, .25, 1.63, .28, .20, 1.44, .50, .075, .07); d = smin(d, cap(ax, y, z, .20, 1.44, .50, .0, 1.405, .60, .07, .078), .05); d = smin(d, eli(ax, y, z, 0, 1.38, .42, .19, .07, .2), .08)
    d, e = placas(x, y, z, d, 5.2, .014, .06, 4); m = 0.
    if y > 1.44 and ax < .17: e = max(e, ss(1.43, 1.47, y) * ss(.20, .13, ax))
    for i in range(5):
        L = BARBA[i]; c = cap(ax, y, z, L[0], L[1], L[2], L[3], L[4], L[5], L[6], .004) - .006 * cris(x * 11, y * 6, z * 11, 2)
        if c < d: d = c; e = .5 * (1 - ss(.0, .06, abs(vn(x * 6, y * 4, z * 6)))) * ss(1.2, 1.4, y); m = 2.
    for i in range(4):
        u = .06 + .052 * i; zz = .635 - 1.7 * u * u; c = cap(ax, y, z, u, 1.44, zz, u, 1.565 - .012 * (i % 2) + (.045 if i == 2 else 0.), zz + .01, .027, .004)
        if c < d: d = c; e = .12; m = 2.
    return d, e, m
@J
def ombro(x, y, z):   # um vulcao em cada ombro
    X, Y, Z = x - 1.16, y - 1.56, z + .04; Y, X = Y * .90 + X * .436, X * .90 - Y * .436   # eixo para cima e para fora
    q = math.sqrt(X * X + Z * Z); a = math.atan2(Z, X); d = eli(X, Y, Z, 0, -.02, .02, .55, .40, .50); w = .05 * vn(math.cos(a) * 3, Y * 2, math.sin(a) * 3)
    c = cone(X, Y - .06, Z, .52, .47 + w, .235 + w); d = smin(d, c, .14); d = smax(d, -cone(X, Y - .30, Z, .5, .02, .30), .03)
    s = .5 + .5 * math.sin(a * 11 + 3 * vn(X * 3, Y * 3, Z * 3)); d -= .035 * s * ss(.1, .3, Y) * ss(.62, .5, Y)
    b = ss(.24, .15, q) * ss(.28, .34, Y); d, e = placas(x, y, z, d, 2.6, .05, .32, 5); rio = ss(.82, .98, 1 - s) * ss(-.15, .5, Y)
    d += rio * .02; return d, max(e, b, rio), 0.
BR = np.array([(1.30,1.50,.0,.27), (1.52,1.20,.02,.30), (1.70,.92,.06,.23)], float); AN = np.array([(1.70,.92,.06,.23), (1.80,.66,.16,.40), (1.90,.32,.32,.46), (1.96,.06,.44,.33)], float)
@J
def braco(x, y, z): d = tubo(x, y, z, BR, .12); d, e = placas(x, y, z, d, 3.4, .045, .50, 6); return d, e, 0.
ESP = np.array([(1.98,.80,.02,2.30,1.16,-.22,.10), (2.12,.58,.08,2.52,.86,-.10,.11), (2.20,.34,.18,2.60,.52,.04,.10), (1.80,.84,-.12,1.96,1.20,-.40,.09)], float)
@J
def antebraco(x, y, z):
    d = tubo(x, y, z, AN, .16); d = smin(d, eli(x, y, z, 2.02, .46, .16, .30, .40, .36), .1); d, e = placas(x, y, z, d, 2.5, .062, .36, 7); m = 0.
    for i in range(4):
        L = ESP[i]; c = cap(x, y, z, L[0], L[1], L[2], L[3], L[4], L[5], L[6], .004) - .008 * cris(x * 9, y * 9, z * 9, 2)
        if c < d: d = c; e = .7 * (1 - ss(0., .05, abs(vn(x * 4, y * 4, z * 4)))); m = 2.
    q = ln(x - 1.96, y - .06, z - .44); e = max(e, .9 * ss(.36, .28, q)); return d, e, m
@J
def mao(x, y, z):   # palma e polegar
    X, Y, Z = x - 1.99, y + .16, z - .53; d = cx(X, Y, Z, .27, .20, .19, .09); d = smin(d, cap(x, y, z, 1.76, -.10, .56, 1.60, -.30, .72, .115, .10), .06); d = smin(d, cap(x, y, z, 1.60, -.30, .72, 1.64, -.50, .82, .10, .055), .03)
    d, e = placas(x, y, z, d, 4.2, .032, .30, 8); return d, e, 0.
@J
def dedos1(x, y, z):
    d = 1e9
    for i in range(4): u = 1.79 + .135 * i; k = .02 * (i - 1.5) ** 2; d = min(d, cap(x, y, z, u, -.32, .55 - k, u + .012 * (i - 1.5), -.54 + k, .64 - k, .088, .080)); d = min(d, esf(x, y, z, u, -.31, .60 - k, .098))
    d, e = placas(x, y, z, d, 5.2, .022, .30, 9); return d, e, 0.
@J
def dedos2(x, y, z):
    d = 1e9; g = 1e9
    for i in range(4):
        u = 1.79 + .135 * i + .012 * (i - 1.5); k = .02 * (i - 1.5) ** 2; d = min(d, cap(x, y, z, u, -.545 + k, .64 - k, u, -.70 + k, .75 - k, .078, .066)); g = min(g, cap(x, y, z, u, -.70 + k, .76 - k, u, -.90 + k, .80 - k, .058, .004))
    d, e = placas(x, y, z, d, 5.6, .020, .30, 9); m = 0.
    if g < d: d = g; e = .55 * ss(-.86, -.70, y); m = 2.
    return d, e, m
CB = (1.30, (0, 1.70, .20), (0, .10, .10))   # cabeca: escala, centro, deslocamento
P = [dict(n='torso', f=torso, osso='peito', osso2='torso', de=(0, .95, 0), ate=(0, .55, 0), bb=((-1.35,-.42,-.75), (1.35,2.12,.85)), h=.0125, tris=4600, uv=1.0),
     dict(n='nucleo', f=nucleo, osso='nucleo', bb=((-.22,.80,.28), (.22,1.24,.76)), h=.02, tris=260, uv=.5),
     dict(n='costas', f=costas, osso='costas', bb=((-1.75,1.4,-1.3), (1.75,2.95,-.1)), h=.014, tris=900, uv=.6),
     escala(dict(n='cabeca', f=cabeca, osso='cabeca', bb=((-.85,1.42,-.04), (.85,2.86,.86)), h=.011, tris=3300, uv=1.35), *CB),
     escala(dict(n='mandibula', f=mandibula, osso='mandibula', bb=((-.38,1.05,.12), (.38,1.75,.78)), h=.011, tris=1500, uv=1.35), *CB),
     *par(dict(n='ombroE', f=ombro, osso='ombroE', bb=((.5,1.0,-.66), (1.95,2.36,.62)), h=.0125, tris=1500, uv=1.0)),
     *par(dict(n='bracoE', f=braco, osso='bracoE', bb=((.95,.62,-.36), (2.04,1.86,.4)), h=.0125, tris=600, uv=.9)),
     *par(dict(n='antebE', f=antebraco, osso='antebE', bb=((1.36,-.32,-.44), (2.64,1.24,.94)), h=.0125, tris=1450, uv=1.0)),
     *par(dict(n='maoE', f=mao, osso='maoE', bb=((1.48,-.60,.28), (2.36,.12,.92)), h=.011, tris=560, uv=1.0)),
     *par(dict(n='ded1E', f=dedos1, osso='ded1E', bb=((1.64,-.68,.38), (2.34,-.16,.8)), h=.0095, tris=560, uv=1.0)),
     *par(dict(n='ded2E', f=dedos2, osso='ded2E', bb=((1.64,-.95,.52), (2.34,-.42,.9)), h=.009, tris=560, uv=1.0))]
OS = ossos_par([('raiz', '', (0,0,0)), ('torso', 'raiz', (0,.35,-.05)), ('peito', 'torso', (0,.85,-.08)), ('nucleo', 'peito', (NX,NY,NZ-.04)), ('costas', 'peito', (0,1.8,-.4)), ('cabeca', 'peito', (0,1.76,.08)), ('mandibula', 'cabeca', (0,1.72,.38)),
     ('ombroE', 'peito', (.85,1.50,-.08)), ('bracoE', 'ombroE', (1.30,1.48,.0)), ('antebE', 'bracoE', (1.70,.92,.06)), ('maoE', 'antebE', (1.96,.02,.46)), ('ded1E', 'maoE', (1.99,-.32,.55)), ('ded2E', 'ded1E', (1.99,-.545,.63))])
CORES = [(.075,.07,.075), (.2,.05,.02), (.05,.045,.05), (.3,.1,.02), (1.0,.42,.08), (1.0,.35,.12), (.35,.4,.9)]
if __name__ == '__main__': principal('fogo', P, OS, CORES, qual=(44, 34))
