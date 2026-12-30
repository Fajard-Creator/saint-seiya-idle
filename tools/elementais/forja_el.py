# Forja dos Elementais: escultura por SDF em numba, malha, atlas, assamento de mapas e exportacao.
# Cada criatura e uma lista de pecas f(x,y,z)->(distancia, brasa, material). Tudo numerico, sem modelo de terceiros.
# Uso: python <criatura>.py barro|tudo   (precisa de numpy numba scikit-image xatlas fast-simplification pillow)
import numpy as np, math, sys, os, io, json, base64, time
from numba import njit, prange
J = njit(fastmath=True, cache=False)
EPS = 1e-9

# ------------------------------------------------------------------ primitivas
@J
def clamp(x, a=0., b=1.): return a if x < a else (b if x > b else x)
@J
def mix(a, b, t): return a + (b - a) * t
@J
def ss(a, b, x):
    t = (x - a) / (b - a); t = 0. if t < 0 else (1. if t > 1 else t); return t * t * (3 - 2 * t)
@J
def smin(a, b, k):
    h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25
@J
def smax(a, b, k):
    h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25
@J
def ln(x, y, z): return math.sqrt(x * x + y * y + z * z)
@J
def esf(x, y, z, cx, cy, cz, r): return ln(x - cx, y - cy, z - cz) - r
@J
def eli(x, y, z, cx, cy, cz, rx, ry, rz):
    a, b, c = (x - cx) / rx, (y - cy) / ry, (z - cz) / rz
    k0 = ln(a, b, c); k1 = ln(a / rx, b / ry, c / rz)
    return k0 * (k0 - 1) / max(k1, 1e-6) if k0 > 1e-4 else -min(rx, ry, rz)
@J
def cap(x, y, z, ax, ay, az, bx, by, bz, ra, rb):
    dx, dy, dz = bx - ax, by - ay, bz - az; L = dx * dx + dy * dy + dz * dz
    t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L)
    return ln(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (ra + (rb - ra) * t)
@J
def cx(x, y, z, hx, hy, hz, r):   # caixa arredondada na origem
    a, b, c = abs(x) - hx + r, abs(y) - hy + r, abs(z) - hz + r
    return ln(max(a, 0.), max(b, 0.), max(c, 0.)) + min(max(a, b, c), 0.) - r
@J
def gx(y, z, a): c, s = math.cos(a), math.sin(a); return c * y + s * z, -s * y + c * z   # gira o ponto
@J
def toro(x, y, z, R, r): q = math.sqrt(x * x + z * z) - R; return math.sqrt(q * q + y * y) - r   # deitado em xz
@J
def cone(x, y, z, h, r0, r1):   # tronco de cone em y, 0..h (aproximado)
    q = math.sqrt(x * x + z * z); t = clamp(y / h); a = q - mix(r0, r1, t); n = math.sqrt(1 + ((r0 - r1) / h) ** 2)
    return max(a / n, -y, y - h)
@J
def tubo(x, y, z, P, k=.0):   # P: (n,4) x,y,z,raio — chifres, raizes, garras, tentaculos
    d = 1e9
    for i in range(P.shape[0] - 1):
        e = cap(x, y, z, P[i, 0], P[i, 1], P[i, 2], P[i + 1, 0], P[i + 1, 1], P[i + 1, 2], P[i, 3], P[i + 1, 3])
        d = min(d, e) if k <= 0 else smin(d, e, k)
    return d
@J
def tubot(x, y, z, P):   # distancia e comprimento percorrido (aneis, nervuras)
    d = 1e9; s = 0.; S = 0.
    for i in range(P.shape[0] - 1):
        dx, dy, dz = P[i + 1, 0] - P[i, 0], P[i + 1, 1] - P[i, 1], P[i + 1, 2] - P[i, 2]; L = dx * dx + dy * dy + dz * dz
        t = clamp(((x - P[i, 0]) * dx + (y - P[i, 1]) * dy + (z - P[i, 2]) * dz) / L)
        e = ln(x - P[i, 0] - dx * t, y - P[i, 1] - dy * t, z - P[i, 2] - dz * t) - mix(P[i, 3], P[i + 1, 3], t); L = math.sqrt(L)
        if e < d: d = e; s = S + t * L
        S += L
    return d, s
@J
def prisma(x, y, z, L):   # cristal hexagonal: base xyz, ponta xyz, raio, torcao
    dx, dy, dz = L[3] - L[0], L[4] - L[1], L[5] - L[2]; H = ln(dx, dy, dz); dx, dy, dz = dx / H, dy / H, dz / H; ax, ay, az = (0., 1., 0.) if abs(dy) < .8 else (1., 0., 0.)
    ux, uy, uz = dy * az - dz * ay, dz * ax - dx * az, dx * ay - dy * ax; n = ln(ux, uy, uz); ux, uy, uz = ux / n, uy / n, uz / n; vx, vy, vz = dy * uz - dz * uy, dz * ux - dx * uz, dx * uy - dy * ux
    X, Y, Z = x - L[0], y - L[1], z - L[2]; t = X * dx + Y * dy + Z * dz; u, v = X * ux + Y * uy + Z * uz, X * vx + Y * vy + Z * vz; c, s = math.cos(L[7]), math.sin(L[7]); u, v = u * c + v * s, v * c - u * s; r = L[6]
    q = max(abs(v), abs(v) * .5 + abs(u) * .866, -.12 * r + abs(u * .9 + v * .43)); lado = q - r * (1 - .22 * clamp(t / H)); ponta = (t - H + r * 1.9 * (q / r) * (1 + .35 * u / r)) * .5
    return max(lado, ponta, -t - r)
@J
def prismas(x, y, z, P):
    d = 1e9; k = 0
    for i in range(P.shape[0]):
        e = prisma(x, y, z, P[i])
        if e < d: d = e; k = i
    return d, k
def curva(pts, n=14):   # Catmull-Rom por (x,y,z,r)
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for u in np.linspace(0, len(P) - 3 - 1e-6, n):
        i = int(u); t = u - i; a, b, c, d = P[i:i + 4]
        o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.array(o); o[:, 3] = np.maximum(o[:, 3], .002); return o

# ------------------------------------------------------------------ ruido
@J
def h3(i, j, k):
    n = (i * 374761393 + j * 668265263 + k * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff
    return ((n ^ (n >> 15)) & 0xffffff) / 16777216.
@J
def vn(x, y, z):
    i, j, k = math.floor(x), math.floor(y), math.floor(z); u, v, w = x - i, y - j, z - k; i, j, k = int(i), int(j), int(k)
    u, v, w = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10), w * w * w * (w * (w * 6 - 15) + 10)
    a = mix(mix(h3(i, j, k), h3(i + 1, j, k), u), mix(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v)
    b = mix(mix(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), mix(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v)
    return mix(a, b, w) * 2 - 1
@J
def fbm(x, y, z, o=4):
    s = 0.; a = .5
    for _ in range(o): s += a * vn(x, y, z); x, y, z, a = x * 2.03 + 7.1, y * 2.03 + 3.7, z * 2.03 + 1.3, a * .5
    return s
@J
def cris(x, y, z, o=4):   # cristas (rocha, casca)
    s = 0.; a = .5
    for _ in range(o): s += a * (1 - abs(vn(x, y, z)) * 2); x, y, z, a = x * 2.07 + 5.1, y * 2.07 + 2.7, z * 2.07 + 8.3, a * .5
    return s
@J
def cel(x, y, z, sem=0):   # voronoi 3D: distancia a borda, sorte da celula, inclinacao da faceta
    i, j, k = int(math.floor(x)), int(math.floor(y)), int(math.floor(z)); m = 9.; ax = ay = az = 0.; ai = aj = ak = 0
    for c in range(-1, 2):
        for b in range(-1, 2):
            for a in range(-1, 2):
                p, q, r = i + a, j + b, k + c + sem * 57
                dx, dy, dz = p + .15 + .7 * h3(p, q, r) - x, q + .15 + .7 * h3(p + 71, q, r) - y, k + c + .15 + .7 * h3(p, q + 71, r) - z
                d = dx * dx + dy * dy + dz * dz
                if d < m: m = d; ax, ay, az = dx, dy, dz; ai, aj, ak = p, q, r
    e = 9.
    for c in range(-1, 2):
        for b in range(-1, 2):
            for a in range(-1, 2):
                p, q, r = i + a, j + b, k + c + sem * 57
                dx, dy, dz = p + .15 + .7 * h3(p, q, r) - x, q + .15 + .7 * h3(p + 71, q, r) - y, k + c + .15 + .7 * h3(p, q + 71, r) - z
                ux, uy, uz = dx - ax, dy - ay, dz - az; L = ux * ux + uy * uy + uz * uz
                if L > 1e-6: e = min(e, ((ax + dx) * ux + (ay + dy) * uy + (az + dz) * uz) * .5 / math.sqrt(L))
    s = h3(ai + 13, aj + 29, ak + 5); tx, ty, tz = h3(ai, aj + 3, ak) * 2 - 1, h3(ai + 5, aj, ak) * 2 - 1, h3(ai, aj, ak + 9) * 2 - 1
    return e, s, -(ax * tx + ay * ty + az * tz)

# ------------------------------------------------------------------ criatura
def cena_de(pecas):   # junta as pecas em uma funcao so, com caixa de corte
    amb = {'J': J, 'max': max, 'min': min}; L = ['@J', 'def cena(x, y, z):', '    d = 1e9; e = 0.; m = 0.']
    for i, p in enumerate(pecas):
        amb[f'f{i}'] = p['f']; a, b = p['bb']; p['bb'] = (np.array(a, float), np.array(b, float))
        c = (p['bb'][0] + p['bb'][1]) / 2; h = (p['bb'][1] - p['bb'][0]) / 2
        L.append(f'    q = max(abs(x - {c[0]}) - {h[0]}, abs(y - {c[1]}) - {h[1]}, abs(z - {c[2]}) - {h[2]})')
        L.append(f'    if q < min(d, .06):\n        a, b, c = f{i}(x, y, z)\n        if a < d: d, e, m = a, b, c')
        L.append(f'    elif q + .02 < d: d = q + .02')
    L += ['    return d, e, m', '@J', 'def despacho(i, x, y, z):'] + [f'    if i == {i}: return f{i}(x, y, z)' for i in range(len(pecas))] + ['    return cena(x, y, z)']
    exec('\n'.join(L), amb); return amb['cena'], amb['despacho']

@njit(parallel=True, fastmath=True)
def _barro(cena, W, H, C, X, Y, Z, fov, img, cores, passos):
    for j in prange(H):
        for i in range(W):
            u, v = (i + .5 - W / 2) / H * 2 * fov, -(j + .5 - H / 2) / H * 2 * fov
            dx, dy, dz = Z[0] + X[0] * u + Y[0] * v, Z[1] + X[1] * u + Y[1] * v, Z[2] + X[2] * u + Y[2] * v
            L = ln(dx, dy, dz); dx, dy, dz = dx / L, dy / L, dz / L; t = 2.; ok = False; gl = 0.; e = 0.; m = 0.
            for _ in range(passos):
                d, e, m = cena(C[0] + dx * t, C[1] + dy * t, C[2] + dz * t)
                if d < .0012 * t * .5: ok = True; break
                t += d * .72
                if t > 14: break
            if ok:
                x, y, z = C[0] + dx * t, C[1] + dy * t, C[2] + dz * t; h = .003
                nx = cena(x + h, y, z)[0] - cena(x - h, y, z)[0]; ny = cena(x, y + h, z)[0] - cena(x, y - h, z)[0]; nz = cena(x, y, z + h)[0] - cena(x, y, z - h)[0]
                L = ln(nx, ny, nz) + 1e-9; nx, ny, nz = nx / L, ny / L, nz / L
                ao = 0.; w = 1.
                for k in range(1, 6): r = .035 * k * k * .6; ao += (r - min(cena(x + nx * r, y + ny * r, z + nz * r)[0], r)) / r * w; w *= .75
                ao = max(0., 1 - ao * .42)
                lx, ly, lz = -.45, .72, .53; dif = max(0., nx * lx + ny * ly + nz * lz); s = .02; sh = 1.
                if dif > 0:
                    for k in range(26):
                        q = cena(x + nx * .01 + lx * s, y + ny * .01 + ly * s, z + nz * .01 + lz * s)[0]; sh = min(sh, 9 * q / s)
                        if sh < .01: break
                        s += max(q, .02)
                    sh = clamp(sh)
                rim = max(0., nx * .75 + ny * .25 - nz * .55); rim2 = max(0., -nx * .8 + ny * .1 - nz * .5); hx, hy, hz = lx - dx, ly - dy, lz - dz; L = ln(hx, hy, hz)
                sp = max(0., (nx * hx + ny * hy + nz * hz) / L) ** 40 * sh; c = cores[int(m + .5)]; e2 = clamp(e); a = .10 + .12 * ny + dif * sh * .95
                for k in range(3):
                    img[j, i, k] = c[k] * a * ao + sp * .35 + (rim * 1.1 * cores[-2][k] + rim2 * .5 * cores[-1][k]) * ao + e2 * e2 * cores[-3][k] * 1.6 * (1 if k == 0 else e2 ** (1.0 * k))
            else:
                for k in range(3): img[j, i, k] = .035 + .03 * (1 - j / H)
def barro(cena, arq, cores, olho=(0, .6, 9), alvo=(0, 1.0, 0), fov=20, W=720, H=480, passos=110):
    C, A = np.array(olho, float), np.array(alvo, float); Z = A - C; Z /= np.linalg.norm(Z); X = np.cross(Z, [0, 1, 0]); X /= np.linalg.norm(X); Y = np.cross(X, Z)
    img = np.zeros((H, W, 3)); _barro(cena, W, H, C, X, Y, Z, math.tan(math.radians(fov / 2)), img, np.array(cores, float), passos)
    from PIL import Image; Image.fromarray((np.clip(img, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(arq, quality=88)

@njit(parallel=True, fastmath=True)
def _grade(f, q, o, h, n, G):
    for i in prange(n[0]):
        for j in range(n[1]):
            for k in range(n[2]): G[i, j, k] = f(q, o[0] + i * h, o[1] + j * h, o[2] + k * h)[0]
@njit(parallel=True, fastmath=True)
def _dist(f, P, D):
    for i in prange(P.shape[0]): D[i] = f(-1, P[i, 0], P[i, 1], P[i, 2])[0]
@njit(parallel=True, fastmath=True)
def _assenta(f, q, P, N, it, h):   # leva cada ponto a superficie e devolve a normal
    for i in prange(P.shape[0]):
        x, y, z = P[i]
        for _ in range(it):
            d = f(q, x, y, z)[0]; a = f(q, x + h, y, z)[0] - f(q, x - h, y, z)[0]; b = f(q, x, y + h, z)[0] - f(q, x, y - h, z)[0]; c = f(q, x, y, z + h)[0] - f(q, x, y, z - h)[0]
            L = ln(a, b, c) + 1e-12; s = d if abs(d) < .03 else (.03 if d > 0 else -.03); s *= .8; x -= a / L * s; y -= b / L * s; z -= c / L * s
        a = f(q, x + h, y, z)[0] - f(q, x - h, y, z)[0]; b = f(q, x, y + h, z)[0] - f(q, x, y - h, z)[0]; c = f(q, x, y, z + h)[0] - f(q, x, y, z - h)[0]; L = ln(a, b, c) + 1e-12
        P[i, 0], P[i, 1], P[i, 2] = x, y, z; N[i, 0], N[i, 1], N[i, 2] = a / L, b / L, c / L
@njit(parallel=True, fastmath=True)
def _mapas(f, q, P, N, O, h):   # curvatura fina e brasa
    for i in prange(P.shape[0]):
        x, y, z = P[i]; a, b, c = N[i]; d, e, m = f(q, x, y, z); O[i, 2] = clamp(e)
        k = 0.
        for g in range(4):
            r = h * (1 + g * 1.6); k += (f(q, x + a * r, y + b * r, z + c * r)[0] - d) / r - 1 + 1 - (d - f(q, x - a * r, y - b * r, z - c * r)[0]) / r
        # laplaciano tangente: aresta > 0, fenda < 0
        tx, ty, tz = (0., 1., 0.) if abs(b) < .8 else (1., 0., 0.); ux, uy, uz = b * tz - c * ty, c * tx - a * tz, a * ty - b * tx; L = ln(ux, uy, uz); ux, uy, uz = ux / L, uy / L, uz / L
        vx, vy, vz = b * uz - c * uy, c * ux - a * uz, a * uy - b * ux; s = 0.
        for r in (h * 2.4, h * 6.):
            s += (f(q, x + ux * r, y + uy * r, z + uz * r)[0] + f(q, x - ux * r, y - uy * r, z - uz * r)[0] + f(q, x + vx * r, y + vy * r, z + vz * r)[0] + f(q, x - vx * r, y - vy * r, z - vz * r)[0] - 4 * d) / r
        O[i, 1] = clamp(.5 + s * .24); O[i, 3] = m
        w = 0.; pw = 1.
        for t in range(1, 5): r = h * 2.2 * t * t; w += (r - min(f(q, x + a * r, y + b * r, z + c * r)[0], r)) / r * pw; pw *= .7
        O[i, 0] = max(0., 1 - w * .5)
@njit(parallel=True, fastmath=True)
def _oclusao(G, o, h, P, N, A, D, passos, alc):   # cones na grade da uniao
    n = G.shape
    for i in prange(P.shape[0]):
        s = 0.; w = 0.
        for k in range(D.shape[0]):
            c = D[k, 0] * N[i, 0] + D[k, 1] * N[i, 1] + D[k, 2] * N[i, 2]
            if c < .08: continue
            t = h * 1.6; v = 1.
            for _ in range(passos):
                a, b, e = (P[i, 0] + N[i, 0] * h * .8 + D[k, 0] * t - o[0]) / h, (P[i, 1] + N[i, 1] * h * .8 + D[k, 1] * t - o[1]) / h, (P[i, 2] + N[i, 2] * h * .8 + D[k, 2] * t - o[2]) / h
                ia, ib, ie = int(a), int(b), int(e)
                if ia < 0 or ib < 0 or ie < 0 or ia >= n[0] - 1 or ib >= n[1] - 1 or ie >= n[2] - 1: break
                d = G[ia, ib, ie]; v = min(v, clamp(.5 + d / (t * .5)))
                if v < .02 or t > alc: break
                t += max(abs(d) * .8, h)
            s += v * c; w += c
        A[i] = s / max(w, 1e-6)

def malha(p, F_, i):
    from skimage.measure import marching_cubes
    import fast_simplification as fs
    a, b = p['bb']; h = p.get('h', .02); n = np.ceil((b - a) / h).astype(int) + 1; G = np.empty(n, np.float32); _grade(F_, i, a, h, n, G)
    if G.min() > 0: raise SystemExit('peca vazia: ' + p['n'])
    V, F, _, _ = marching_cubes(G, 0., spacing=(h, h, h)); V = (V + a).astype(np.float32); F = F[:, ::-1].astype(np.int32); F = F[ilhas(V, F, p.get('farelo', 600))]; us, inv = np.unique(F, return_inverse=True); V = V[us]; F = inv.reshape(-1, 3).astype(np.int32)
    for agg in (1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7):   # aos poucos: reducao brusca come dentes, garras e pontas
        if len(F) <= p['tris'] * 1.04: break
        V, F = fs.simplify(V, F, target_count=max(int(p['tris']), int(len(F) * .5)), agg=agg); V, F = V.astype(np.float32), F.astype(np.int32)
    P = V.astype(float); N = np.empty_like(P); _assenta(F_, i, P, N, 4, h * .5)
    ruim = np.linalg.norm(P - V, axis=1) > h * 3; P[ruim] = V[ruim]
    t = P[F]; q = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); s = (q * N[F].sum(1)).sum(1)
    if (s < 0).mean() > .5: F = F[:, ::-1]
    return P, F

def ilhas(P, F, minimo):   # tira farelos soltos: componentes pequenos demais
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    n, r = connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (len(P), len(P))), directed=False)
    c = np.bincount(r[F[:, 0]], minlength=n); return c[r[F[:, 0]]] >= minimo
def _comp(A, B, n):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    return connected_components(coo_matrix((np.ones(len(A)), (A, B)), (n, n)), directed=False)[1]
EIXOS = np.array([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], float); PLANO = [(0, 1, 1), (0, 1, -1), (2, 1, -1), (2, 1, 1), (0, 2, -1), (0, 2, 1)]
def abre(P, F, p, frente):   # abre a peca em poucos pedacos planos: pela normal da copia lisa, e o que ficou por baixo vira pedaco a parte
    Q = alisa(P, F, p.get('alisa', 24)); t = Q[F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    m = len(F); e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); k = e[:, 0].astype(np.int64) * len(P) + e[:, 1]; q = np.tile(np.arange(m), 3); o = np.argsort(k, kind='stable'); ig = k[o][1:] == k[o][:-1]; A, B = q[o][:-1][ig], q[o][1:][ig]
    peso = n @ EIXOS.T; peso[:, :2] *= 1.25; peso[:, 1] *= 1.1
    for _ in range(12): s = peso.copy(); np.add.at(s, A, peso[B] * .6); np.add.at(s, B, peso[A] * .6); peso = s / np.abs(s).max(1, keepdims=True).clip(1e-9)
    L = peso.argmax(1)
    def pedacos(L): j = L[A] == L[B]; return _comp(A[j], B[j], m)
    NC = n @ EIXOS.T
    for lim_ in (8, 16, 40, 40):   # manchas pequenas seguem o vizinho
        c = pedacos(L); tam = np.bincount(c); peq = tam[c] < lim_; j = np.flatnonzero(c[A] != c[B]); V_ = {}
        for x, y in np.r_[np.c_[A[j], B[j]], np.c_[B[j], A[j]]]:
            if peq[x] and tam[c[y]] > tam[c[x]]: V_.setdefault(c[x], []).append(L[y])
        for a_, v in V_.items(): k_ = np.bincount(v).argmax(); g_ = c == a_; L[g_] = k_ if g_.sum() < 9 or NC[g_, k_].mean() > .30 else L[g_]
    c = np.unique(pedacos(L), return_inverse=True)[1]; pl = np.array(PLANO)[L]; T = P[F]; U = np.stack([np.take_along_axis(T, pl[:, None, None, 0].repeat(3, 1), 2)[..., 0] * pl[:, 2:3], np.take_along_axis(T, pl[:, None, None, 1].repeat(3, 1), 2)[..., 0]], -1)
    prof = np.einsum('fvc,fc->fv', T, EIXOS[L]); n0 = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ruim = _dobras(U, prof, c, p['h'] * .9); ruim |= (n0 / (np.linalg.norm(n0, axis=1, keepdims=True) + 1e-12) * EIXOS[L]).sum(1) < -.35
    for _ in range(2): v = np.bincount(A, ruim[B], m) + np.bincount(B, ruim[A], m); ruim = v >= 2   # tira o sal e pimenta
    j = ruim[A] & ruim[B]; c2 = _comp(A[j], B[j], m); ruim &= np.bincount(c2)[c2] >= p.get('dobra', 16)
    # o que ficou escondido: pedacos proprios, cada um no seu melhor plano
    if ruim.any():
        n1 = n0 / (np.linalg.norm(n0, axis=1, keepdims=True) + 1e-12); L2 = (n1 @ EIXOS.T).argmax(1); j = ruim[A] & ruim[B] & (L2[A] == L2[B]); c2 = _comp(A[j], B[j], m); L = np.where(ruim, L2, L); c = np.where(ruim, c.max() + 1 + c2, c)
        pl = np.array(PLANO)[L]; U = np.stack([np.take_along_axis(T, pl[:, None, None, 0].repeat(3, 1), 2)[..., 0] * pl[:, 2:3], np.take_along_axis(T, pl[:, None, None, 1].repeat(3, 1), 2)[..., 0]], -1); c = np.unique(c, return_inverse=True)[1]
    esc = np.where((L == 1) | ((L == 5)), p.get('tras', .34), 1.) * np.where(ruim, .6, 1.) * p.get('uv', 1.); esc = (np.bincount(c, esc) / np.bincount(c))[c]; return c, U * esc[:, None, None]
@njit(fastmath=True)
def _dobras(U, Z, c, eps):   # triangulos cobertos por outro do mesmo pedaco na projecao
    n = U.shape[0]; R = 420; ruim = np.zeros(n, np.bool_); K = c.max() + 1; esc = 0.
    for i in range(n):
        for v in range(3): esc = max(esc, abs(U[i, v, 0]), abs(U[i, v, 1]))
    H = R / esc / 2; buf = np.empty((R + 4, R + 4)); ordem = np.argsort(c); ini = 0
    while ini < n:
        fim = ini
        while fim < n and c[ordem[fim]] == c[ordem[ini]]: fim += 1
        buf[:] = -1e9
        for passo in range(2):
            for q in range(ini, fim):
                f = ordem[q]; ax, ay, bx, by, cx_, cy = U[f, 0, 0] * H + R / 2, U[f, 0, 1] * H + R / 2, U[f, 1, 0] * H + R / 2, U[f, 1, 1] * H + R / 2, U[f, 2, 0] * H + R / 2, U[f, 2, 1] * H + R / 2; D = (bx - ax) * (cy - ay) - (cx_ - ax) * (by - ay); tot = 0; cob = 0
                if abs(D) < 1e-9: continue
                for j in range(int(min(ay, by, cy)), int(max(ay, by, cy)) + 2):
                    for i in range(int(min(ax, bx, cx_)), int(max(ax, bx, cx_)) + 2):
                        if i < 0 or j < 0 or i > R + 3 or j > R + 3: continue
                        v = ((i - ax) * (cy - ay) - (cx_ - ax) * (j - ay)) / D; w = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / D; u = 1 - v - w
                        if u < 0 or v < 0 or w < 0: continue
                        z = Z[f, 0] * u + Z[f, 1] * v + Z[f, 2] * w
                        if passo == 0: buf[j, i] = max(buf[j, i], z)
                        else:
                            tot += 1
                            if z < buf[j, i] - eps: cob += 1
                if passo == 1 and tot > 0 and cob > tot * .4: ruim[f] = True
        ini = fim
    return ruim
def alisa(P, F, n):   # copia lisa, so para abrir o atlas em pedacos grandes
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]).astype(np.int64); E = np.concatenate([E, E[:, ::-1]]); g = np.bincount(E[:, 0], minlength=len(P)).astype(float); Q = P.copy()
    for _ in range(n):
        S = np.stack([np.bincount(E[:, 0], weights=Q[E[:, 1], c], minlength=len(P)) for c in range(3)], 1); Q = .35 * Q + .65 * S / np.maximum(g, 1)[:, None]
    return Q

def tudo(id, pecas, ossos, saida, F_, tex=1024, frente=(0, .1, 1), qual=(54, 44), sup=2):
    import xatlas
    from PIL import Image
    t0 = time.time(); at = xatlas.Atlas(); lotes = []; frente = np.array(frente, float); frente /= np.linalg.norm(frente)
    for i, p in enumerate(pecas):
        P, F = malha(p, F_, i); t = P[F]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        # tira o que fica enterrado dentro das outras pecas (com folga para os movimentos)
        dc = np.empty(len(P)); _dist(F_, P, dc); fundo = (dc[F] < -p.get('folga', .06)).all(1); F, n = F[~fundo], n[~fundo]; q = ilhas(P, F, 14); F, n = F[q], n[q]
        ch, uv = abre(P, F, p, frente); print('  ', p['n'], len(F), 'pedacos', ch.max() + 1)
        cv, inv = np.unique(ch[:, None].repeat(3, 1).ravel() * (len(P) + 1) + F.ravel(), return_index=True, return_inverse=True)[1:]
        lotes.append((i, P[F.ravel()[cv]], inv.reshape(-1, 3), uv.reshape(-1, 2)[cv], ch))
    VP, VU, VO, FI, CH, base, cb = [], [], [], [], [], 0, 0
    for i, pp, f, uv, ch in lotes: VP.append(pp); VU.append(uv); VO.append(np.full(len(pp), i)); FI.append(f + base); CH.append(ch + cb); base += len(pp); cb += ch.max() + 1
    VP, VU, VO, FI, CH = map(np.concatenate, (VP, VU, VO, FI, CH)); d = VU[FI]; ar = np.abs((d[:, 1, 0] - d[:, 0, 0]) * (d[:, 2, 1] - d[:, 0, 1]) - (d[:, 2, 0] - d[:, 0, 0]) * (d[:, 1, 1] - d[:, 0, 1])).sum() / 2
    VU[:, 0] += 0; vc = np.zeros(len(VP), int); vc[FI.ravel()] = np.repeat(CH, 3); VU = VU + np.stack([(vc % 40) * 20., (vc // 40) * 20.], 1)
    at.add_uv_mesh(VU.astype(np.float32), FI.astype(np.uint32), CH.astype(np.uint32)[:, None]); co = xatlas.ChartOptions(); po = xatlas.PackOptions(); po.padding = 3; po.bilinear = True; po.bruteForce = False; po.texels_per_unit = tex * math.sqrt(.70 / ar)
    at.generate(co, po); vm, ix, uv = at[0]; VP, VO, VU, FI = VP[vm], VO[vm], (uv if uv.max() <= 1.0001 else uv / [at.width, at.height]), ix.astype(np.int64)
    print(id, 'tri', len(FI), 'vert', len(VP), 'pedacos', cb, 'atlas', at.width, at.height, 'uso %.2f' % at.utilization, '%.0fs' % (time.time() - t0))
    # rasteriza o atlas
    TX = tex * sup; pos = np.zeros((TX, TX, 3)); quem = np.full((TX, TX), -1, np.int32); _raster(VP, VU * TX, FI, VO, pos, quem)
    ii = quem >= 0; PT = pos[ii]; QP = quem[ii]; NT = np.zeros_like(PT); OT = np.zeros((len(PT), 4)); esp = .5 * 3.2 / tex
    for i, p in enumerate(pecas):
        m = QP == i
        if m.any(): a = PT[m].copy(); b = np.empty_like(a); o = np.zeros((len(a), 4)); q0 = a.copy(); _assenta(F_, i, a, b, 2, .0035); r = np.linalg.norm(a - q0, axis=1) > .035; a[r] = q0[r]; _mapas(F_, i, a, b, o, .006); PT[m], NT[m], OT[m] = a, b, o
    a = np.min([p['bb'][0] for p in pecas], 0); b = np.max([p['bb'][1] for p in pecas], 0); h = (b - a).max() / 190; n = np.ceil((b - a) / h).astype(int) + 1; G = np.empty(n, np.float32); _grade(F_, -1, a, h, n, G)
    k = np.arange(48) + .5; ph = np.arccos(1 - 2 * k / 48); th = np.pi * (1 + 5 ** .5) * k; D = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1)
    AO = np.empty(len(PT)); _oclusao(G, a, h, PT, NT, AO, D, 14, .9)
    OT[:, 0] = np.clip(OT[:, 0], 0, 1) * np.clip(AO * 1.35, 0, 1) ** 1.15
    mn = np.zeros((TX, TX, 3)); mo = np.zeros((TX, TX, 3)); mn[ii] = NT; mo[ii] = OT[:, :3]; mn, mo = _borda(mn, ii), _borda(mo, ii)
    from scipy.ndimage import median_filter
    for M, lim_ in ((mn, .45), (mo, .3)): md = np.stack([median_filter(M[..., c], 5) for c in range(3)], -1); f = np.abs(M - md).max(-1) > lim_; M[f] = md[f]
    if sup > 1: mn, mo = (M.reshape(tex, sup, tex, sup, 3).mean((1, 3)) for M in (mn, mo))
    mn = mn / (np.linalg.norm(mn, axis=-1, keepdims=True) + 1e-9) * .5 + .5
    im = []
    for arr, qq in ((mn, qual[0]), (mo, qual[1])):
        bf = io.BytesIO(); Image.fromarray((np.clip(arr[::-1], 0, 1) * 255 + .5).astype(np.uint8)).save(bf, 'WEBP', quality=qq, method=6, use_sharp_yuv=True); im.append(bf.getvalue()); open(os.environ.get('MAPAS', '/tmp') + f'/{id}{len(im)}.webp', 'wb').write(im[-1]) if 'MAPAS' in os.environ else 0
    # vertices: material, oclusao, ossos e pesos
    MA = np.zeros(len(VP)); OC = np.empty(len(VP)); NV = np.zeros_like(VP); O1 = np.zeros(len(VP), int); O2 = np.zeros(len(VP), int); W = np.ones(len(VP)); nomes = [o[0] for o in ossos]
    for i, p in enumerate(pecas):
        m = VO == i; a_ = VP[m].copy(); b_ = np.empty_like(a_); _assenta(F_, i, a_, b_, 0, .004); o = np.zeros((m.sum(), 4)); _mapas(F_, i, a_, b_, o, .006); MA[m] = o[:, 3]; NV[m] = b_; O1[m] = O2[m] = nomes.index(p['osso'])
        if 'osso2' in p:
            O2[m] = nomes.index(p['osso2']); A, B = np.array(p['de'], float), np.array(p['ate'], float); t = np.clip(((a_ - A) @ (B - A)) / ((B - A) @ (B - A)), 0, 1); W[m] = 1 - t * t * (3 - 2 * t)
    _oclusao(G, a, h, VP.astype(float), NV, OC, D, 14, .9)
    exporta(id, saida, VP, VU, FI, O1, O2, W, MA, np.clip(OC * 1.35, 0, 1), NV, ossos, im); print('%.0fs' % (time.time() - t0)); return mn, mo

@njit(fastmath=True)
def _raster(V, U, F, O, pos, quem):
    T = pos.shape[0]
    for f in range(F.shape[0]):
        a, b, c = F[f]; ax, ay, bx, by, cx_, cy = U[a, 0], U[a, 1], U[b, 0], U[b, 1], U[c, 0], U[c, 1]; D = (bx - ax) * (cy - ay) - (cx_ - ax) * (by - ay)
        if abs(D) < 1e-9: continue
        for j in range(max(0, int(min(ay, by, cy)) - 1), min(T, int(max(ay, by, cy)) + 2)):
            for i in range(max(0, int(min(ax, bx, cx_)) - 1), min(T, int(max(ax, bx, cx_)) + 2)):
                x, y = i + .5, j + .5; v = ((x - ax) * (cy - ay) - (cx_ - ax) * (y - ay)) / D; w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; u = 1 - v - w; e = -.6 / math.sqrt(abs(D))
                dentro = u >= 0 and v >= 0 and w >= 0
                if dentro or (u > e and v > e and w > e and quem[j, i] < 0):
                    for k in range(3): pos[j, i, k] = V[a, k] * u + V[b, k] * v + V[c, k] * w
                    quem[j, i] = O[a]
def _borda(A, m, n=10):
    A = A.copy(); m = m.copy()
    for _ in range(n):
        S = np.zeros_like(A); C = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            r = np.roll(m, (dy, dx), (0, 1)); S += np.roll(A, (dy, dx), (0, 1)) * r[..., None]; C += r
        novo = ~m & (C > 0); A[novo] = S[novo] / C[novo][:, None]; m |= novo
    A[~m] = A[m].mean(0); return A

# ------------------------------------------------------------------ exportacao: varint com diferencas (o jogo tambem abre por file://)
def _varint(v):
    v = np.asarray(v, np.int64).ravel(); u = np.where(v < 0, -v * 2 - 1, v * 2); o = bytearray()
    for x in u.tolist():
        while x > 127: o.append(x & 127 | 128); x >>= 7
        o.append(x)
    return bytes(o)
def exporta(id, saida, V, U, F, O1, O2, W, M, AO, N, ossos, im):
    # reordena os vertices na ordem de uso dos triangulos vizinhos
    F = F[np.argsort(_morton(V[F].mean(1)), kind='stable')]; ordem = np.full(len(V), -1); k = 0; seq = []
    for v in F.ravel():
        if ordem[v] < 0: ordem[v] = k; k += 1; seq.append(v)
    seq = np.array(seq); F = ordem[F]; V, U, O1, O2, W, M, AO, N = (x[seq] for x in (V, U, O1, O2, W, M, AO, N))
    mi, ma = V.min(0), V.max(0); esc = (ma - mi).max() / 16383; PQ = np.round((V - mi) / esc).astype(int); UQ = np.round(np.clip(U, 0, 1) * 8191).astype(int)
    nx = N / (np.abs(N).sum(1, keepdims=True) + 1e-9); ox, oy = nx[:, 0], nx[:, 1]; ng = nx[:, 2] < 0
    ox, oy = np.where(ng, (1 - np.abs(nx[:, 1])) * np.where(nx[:, 0] >= 0, 1, -1), ox), np.where(ng, (1 - np.abs(nx[:, 0])) * np.where(nx[:, 1] >= 0, 1, -1), oy)
    At = np.stack([O1, O2, np.round(W * 255), np.round(M), np.round(AO * 255), np.round((ox * .5 + .5) * 255), np.round((oy * .5 + .5) * 255)], 1).astype(int)
    d = lambda a: np.diff(np.vstack([np.zeros((1, a.shape[1]), int), a]), axis=0).T   # por coluna
    ix = F.ravel(); mx = np.maximum.accumulate(ix); ini = np.concatenate([[-1], mx[:-1]]) + 1; IQ = ini - ix
    b = lambda v: base64.b64encode(_varint(v)).decode()
    dados = dict(n=len(V), t=len(F), esc=round(float(esc), 9), min=[round(float(x), 5) for x in mi], p=b(d(PQ)), u=b(d(UQ)), a=b(d(At)), i=b(IQ),
                 ossos=[[o[0], o[1], [round(float(c), 4) for c in o[2]]] for o in ossos], tn='data:image/webp;base64,' + base64.b64encode(im[0]).decode(), to='data:image/webp;base64,' + base64.b64encode(im[1]).decode())
    s = f"/* gerado por tools/elementais/{id}.py */\n(self.ELEMENTAL_DADOS=self.ELEMENTAL_DADOS||{{}}).{id}=" + json.dumps(dados, separators=(',', ':')) + ';\n'
    os.makedirs(os.path.dirname(saida), exist_ok=True); open(saida, 'w').write(s); print(id, 'arquivo %d KB' % (len(s) // 1024), 'malha %d KB' % (sum(len(dados[c]) for c in 'puai') // 1024), 'mapas', [len(x) // 1024 for x in im])
def _morton(P):
    q = ((P - P.min(0)) / (np.ptp(P, axis=0).max() + 1e-9) * 1023).astype(np.int64); r = np.zeros(len(P), np.int64)
    for b in range(10):
        for k in range(3): r |= ((q[:, k] >> b) & 1) << (3 * b + k)
    return r

def espelha(f):   # peca do lado direito a partir da esquerda (x -> -x)
    @J
    def g(x, y, z): return f(-x, y, z)
    return g
def par(p, **k):   # peca esquerda (x>0, sufixo E) e a sua gemea direita (sufixo D)
    a, b = p['bb']; q = dict(p, n=p['n'][:-1] + 'D', f=espelha(p['f']), bb=((-b[0], a[1], a[2]), (-a[0], b[1], b[2])))
    for c in ('osso', 'osso2'):
        if c in q and q[c].endswith('E'): q[c] = q[c][:-1] + 'D'
    for c in ('de', 'ate'):
        if c in q: q[c] = (-q[c][0], q[c][1], q[c][2])
    return [p, dict(q, **k)]
def escala(p, s, c, d=(0, 0, 0)):   # aumenta uma peca em volta de c e desloca
    f = p['f']; a, b, e = c; u, v, w = d
    @J
    def g(x, y, z):
        q = f((x - u - a) / s + a, (y - v - b) / s + b, (z - w - e) / s + e); return q[0] * s, q[1], q[2]
    c, d = np.array(c, float), np.array(d, float); return dict(p, f=g, bb=tuple((np.array(k, float) - c) * s + c + d for k in p['bb']))
def ossos_par(l):
    o = []
    for n, pai, c in l:
        o.append((n, pai, c))
        if n.endswith('E'): o.append((n[:-1] + 'D', pai[:-1] + 'D' if pai.endswith('E') else pai, (-c[0], c[1], c[2])))
    return o
def principal(id, pecas, ossos, cores, **k):
    aqui = os.path.dirname(os.path.abspath(__file__)); cena, F_ = cena_de(pecas); modo = sys.argv[1] if len(sys.argv) > 1 else 'tudo'
    if modo == 'barro':
        a = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}; t = time.time(); barro(cena, sys.argv[2], cores, **a); print('barro %.0fs' % (time.time() - t))
    else: tudo(id, pecas, ossos, os.path.join(aqui, '../../js/data/elementais', id + '.js'), F_, **k)
