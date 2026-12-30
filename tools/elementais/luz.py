# LUZ — ser serafico: mascara e placas de ouro girando em volta de plasma, aneis e seis asas de laminas
from forja_el import *
r_ = np.random.default_rng(2)
@J
def ouro(x, y, z, d, k=1.):   # martelado e gravado: frisos finos, sulcos
    return d - .004 * k * vn(x * 16, y * 16, z * 16) - .003 * k * cris(x * 7, y * 7, z * 7, 2)
@J
def casco(x, y, z, cx_, cy, cz, rx, ry, rz, e):   # casca fina de um elipsoide
    return abs(eli(x, y, z, cx_, cy, cz, rx, ry, rz)) - e
@J
def plasma(x, y, z):   # corpo de luz: tronco esguio que termina em chama
    ax = abs(x); d = eli(ax, y, z, 0, 1.42, .0, .34, .42, .24); d = smin(d, eli(ax, y, z, 0, .92, .0, .20, .42, .17), .16); d = smin(d, cap(ax, y, z, 0, .62, 0, 0, -.35, -.05, .16, .01), .12); d = smin(d, eli(ax, y, z, 0, 1.98, .02, .19, .25, .19), .12); d = smin(d, cap(ax, y, z, .22, 1.62, 0, .56, 1.50, .06, .10, .07), .1); d = smin(d, cap(ax, y, z, .56, 1.50, .06, .92, 1.12, .32, .075, .05), .06)
    f = cris(x * 3.4, y * 1.6, z * 3.4, 3); return d - .035 * f, .62 + .3 * f, 1.
@J
def nucleo(x, y, z): return esf(x, y, z, 0, 1.42, .20, .135), 1., 3.
@J
def mascara(x, y, z):   # rosto impassivel de ouro, coroa de raios
    ax = abs(x); d = casco(ax, y, z, 0, 2.03, .05, .215, .30, .225, .018); d = max(d, -(z - .06)); d = max(d, 1.76 + ax * .35 - y); d = smin(d, cap(ax, y, z, 0, 2.10, .285, 0, 1.955, .315, .018, .028), .03); d = smin(d, cap(ax, y, z, .02, 2.115, .29, .16, 2.150, .215, .014, .012), .02); d = smin(d, eli(ax, y, z, 0, 1.865, .268, .055, .016, .02), .015)
    d = smax(d, -cap(ax, y, z, .055, 2.055, .30, .150, 2.070, .24, .020, .010), .008); d = smax(d, -max(ax - .004, abs(y - 1.80) - .07, .2 - z), .004); e = 0.; m = 0.
    for i in range(7):   # raios da coroa
        a = -1.2 + .4 * i; u, v = math.sin(a), math.cos(a); L = .62 if i == 3 else .42 + .08 * math.cos(i * 2.); X, Y, Z = x - u * .20, y - 2.17 - v * .16, z - .02; t = X * u + Y * v; w = X * v - Y * u; tt = clamp(t / L); b = max(abs(w) - .042 * (1 - tt) ** .8 * (1 + .5 * math.sin(tt * 3.1)), abs(Z + .10 * tt) - .016 * (1 - tt * .6), -t, t - L) * .8; d = min(d, b)
    fr = min(abs(eli(ax, y, z, 0, 2.20, .24, .075, .075, .12)) - .008, esf(ax, y, z, 0, 2.225, .255, .022)); d = min(d, fr); d = ouro(x, y, z, d); o = esf(x, y, z, 0, 2.225, .262, .026)
    if o < d: d = o; e = 1.; m = 3.
    k = cap(ax, y, z, .06, 2.055, .235, .145, 2.070, .19, .022, .014)
    if k < d: d = k; e = 1.; m = 3.
    return d, e, m
def placa(c, r, corte, sem):   # placa curva de armadura com friso e fenda acesa
    c0, c1, c2 = map(float, c); r0, r1, r2 = map(float, r); a0, a1, b0, b1 = map(float, corte)
    @J
    def f(x, y, z):
        d = casco(x, y, z, c0, c1, c2, r0, r1, r2, .020); a = math.atan2(x - c0, z - c2); v = (y - c1) / r1; bo = max((a0 - a) * r0, (a - a1) * r0, (b0 - v) * r1, (v - b1) * r1); bo = bo + .06 * abs(math.sin(v * 6.)) * .3; d = smax(d, bo, .012); d -= .014 * ss(-.055, -.030, bo) * ss(.0, -.02, bo); g = abs(abs(v - (b0 + b1) / 2) - .16 - .25 * abs(a - (a0 + a1) / 2)) - .012; d += .010 * ss(.012, .0, g) * ss(-.05, -.09, bo); return ouro(x, y, z, d), .9 * ss(.014, .0, g) * ss(-.06, -.10, bo), 0.
    return f
def anel(R, r, n, sem):   # anel de ouro com gomos e runas
    @J
    def f(x, y, z):
        q = math.sqrt(x * x + y * y); a = math.atan2(y, x); k = 6.28318 / n; b = a - k * math.floor(a / k + .5); d = max(abs(q - R) - r * (1. + .55 * ss(.22 * k, .16 * k, abs(b))), abs(z) - r * .55); d = smax(d, -max(abs(q - R) - r * .30, abs(b) - k * .10, .0 - z + r * .3), .004); p = cone(abs(b) * R * 1.6, q - R - r, z, r * 4.5, r * 1.1, .002) if abs(b) < k * .2 else 1e9; d = min(d, p * .8); return ouro(x, y, z, d, .7), .95 * ss(.0, -.01, max(abs(q - R) - r * .34, abs(b) - k * .12)), 0.
    return f
def asa(ang, comp, n, esp, z0, ab, x0, y0):   # leque de laminas: penas como espadas
    A_ = np.array([[ang + ab * (i / (n - 1) - .5), comp * (.70 + .34 * math.sin(math.pi * (i + 1.2) / (n + 1.2))), .16 + .055 * i, z0 - .030 * i] for i in range(n)])
    @J
    def f(x, y, z):
        d = 1e9; e = 0.
        for i in range(A_.shape[0]):
            a, L, s0, zi = A_[i]; u, v = math.cos(a), math.sin(a); X, Y, Z = x - x0, y - y0, z - zi; t = X * u + Y * v; w = -X * v + Y * u + .10 * (t / L) ** 2 * L; tt = clamp((t - s0) / (L - s0)); lar = .088 * (.55 + .8 * math.sin(tt * 2.5)) * (1 - tt ** 5); h = .020 * (1 - .8 * tt) * (1 - .75 * clamp(abs(w) / max(lar, .001))); Z += .16 * tt * tt
            g = max(abs(w) - lar, abs(Z) - h - .004, s0 - t, t - L) * .75; g = min(g, max(cap(t, w, Z, s0 - .10, 0, 0, s0 + .06, 0, 0, .030, .042), -9.))
            if g < d: d = g; e = .95 * ss(.010, .002, abs(w)) * ss(.02, .15, tt) * ss(1., .8, tt)
        q = math.hypot(x - x0, y - y0); return ouro(x, y, z, d, .5), e, 0.
    return f
@J
def mao(x, y, z):   # manopla que flutua, palma aberta
    X, Y, Z = x - 1.12, y - .92, z - .52; d = cx(X, Y, Z, .085, .10, .040, .03); d = smin(d, cap(x, y, z, .98, 1.10, .40, 1.08, .99, .48, .085, .060), .03)
    for i in range(4): u = -.066 + .044 * i; d = min(d, cap(X, Y, Z, u, -.10, .0, u * 1.5, -.22 + .10 * u * u * 40, .035, .022, .018)); d = min(d, cap(X, Y, Z, u * 1.5, -.235, .037, u * 1.7, -.37 + .02 * abs(i - 1.5), .06, .018, .003))
    d = min(d, cap(X, Y, Z, -.08, .0, .01, -.17, -.12, .05, .022, .005)); X2 = casco(x, y, z, .98, 1.12, .40, .15, .19, .14, .014); d = min(d, max(X2, 1.02 - y, .36 - z - .3 * (x - .98))); return ouro(x, y, z, d, .6), .8 * ss(.03, .0, math.hypot(X, Y) - .02) * ss(.0, .03, Z), 0.
def pc(n, c, r, corte, osso, tris, sem, uv=1.1): return dict(n=n, f=placa(c, r, corte, sem), osso=osso, bb=tuple(np.array([np.array(c) - np.array(r) * 1.12 - .04, np.array(c) + np.array(r) * 1.12 + .04])), h=.0095, tris=tris, uv=uv, folga=9)
P = [dict(n='plasma', f=plasma, osso='peito', osso2='torso', de=(0, 1.2, 0), ate=(0, .5, 0), bb=((-1.05,-.45,-.4), (1.05,2.35,.5)), h=.016, tris=2200, uv=.55), dict(n='nucleo', f=nucleo, osso='nucleo', bb=((-.18,1.24,0), (.18,1.6,.4)), h=.014, tris=260, uv=.4, farelo=20, folga=9),
     escala(dict(n='mascara', f=mascara, osso='cabeca', bb=((-.75,1.68,-.25), (.75,3.05,.42)), h=.0085, tris=3200, uv=1.7, folga=9), 1.18, (0, 1.9, .1), (0, .06, .02)),
     *par(pc('peitoE', (.0,1.46,.0), (.42,.40,.33), (.10, 1.35, -.55, .75), 'placaE', 900, 1, 1.4)), pc('ventre1', (0,1.02,.0), (.28,.24,.25), (-1.0, 1.0, -.55, .55), 'ventre1', 700, 2, 1.3), pc('ventre2', (0,.68,.0), (.23,.22,.21), (-.85, .85, -.5, .5), 'ventre2', 500, 3, 1.3), pc('ventre3', (0,.36,.0), (.17,.22,.16), (-.7, .7, -.55, .45), 'ventre3', 380, 4, 1.3),
     *par(pc('ombroE', (.62,1.66,.02), (.30,.30,.30), (-1.0, 2.4, -.15, .98), 'ombroE', 900, 5, 1.2)), *par(dict(n='maoE', f=mao, osso='maoE', bb=((.78,.48,.2), (1.36,1.34,.68)), h=.0075, tris=1100, uv=1.3, folga=9)),
     *par(dict(n='asa1E', f=asa(.95, 2.15, 7, .1, -.30, .62, .10, 1.55), osso='asa1E', bb=((.05,1.4,-.85), (2.2,3.75,-.15)), h=.0115, tris=1500, uv=.8, folga=9, alisa=2)), *par(dict(n='asa2E', f=asa(.22, 2.25, 7, .1, -.38, .60, .10, 1.45), osso='asa2E', bb=((.05,.9,-.9), (2.5,2.9,-.2)), h=.0115, tris=1500, uv=.8, folga=9, alisa=2)), *par(dict(n='asa3E', f=asa(-.52, 1.75, 6, .1, -.34, .62, .08, 1.30), osso='asa3E', bb=((.05,-.4,-.85), (1.95,1.45,-.15)), h=.0115, tris=1100, uv=.8, folga=9, alisa=2)),
     dict(n='anel1', f=anel(.98, .040, 24, 1), osso='anel1', bb=((-1.2,-1.2,-.05), (1.2,1.2,.05)), h=.0105, tris=1700, uv=.9, folga=99, alisa=2), dict(n='anel2', f=anel(1.32, .030, 36, 2), osso='anel2', bb=((-1.5,-1.5,-.045), (1.5,1.5,.045)), h=.0115, tris=1700, uv=.8, folga=99, alisa=2)]
OS = ossos_par([('raiz', '', (0,0,0)), ('torso', 'raiz', (0,.6,0)), ('peito', 'torso', (0,1.3,0)), ('nucleo', 'peito', (0,1.42,.20)), ('cabeca', 'peito', (0,1.80,.0)), ('placaE', 'peito', (.2,1.46,.2)), ('ventre1', 'peito', (0,1.02,.1)), ('ventre2', 'torso', (0,.68,.1)), ('ventre3', 'torso', (0,.36,.08)), ('ombroE', 'peito', (.60,1.62,0)), ('maoE', 'peito', (.90,1.18,.30)),
     ('asa1E', 'peito', (.10,1.55,-.2)), ('asa2E', 'peito', (.10,1.45,-.25)), ('asa3E', 'peito', (.08,1.30,-.2)), ('anel1', 'raiz', (0,0,0)), ('anel2', 'raiz', (0,0,0))])
CORES = [(.75,.52,.18), (1.,.85,.5), (.8,.6,.3), (1.,.95,.7), (1.0,.85,.45), (1.,.85,.5), (.5,.6,1.)]
if __name__ == '__main__': principal('luz', P, OS, CORES)
