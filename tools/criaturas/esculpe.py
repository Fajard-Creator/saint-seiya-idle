# Escultura por volumes (SDF) em numba: une e corta primitivas, tira a malha, assa cor, relevo e oclusao.
# Uso: python com numpy, scipy, scikit-image, numba, xatlas e bpy (todos livres). Nada de modelo de terceiros.
import numpy as np, numba as nb, math
from scipy.spatial import cKDTree
A = lambda *v: np.array(v, np.float64)

@nb.njit(parallel=True, fastmath=True, cache=True)
def _avalia(P, pr):
    out = np.empty(len(P), np.float32)
    for i in nb.prange(len(P)):
        x, y, z = P[i, 0], P[i, 1], P[i, 2]; d = 1e3
        for j in range(len(pr)):
            q = pr[j]; op, tp, k = q[0], q[1], q[2]
            if tp == 0:   # elipsoide girado: c(3..5) r(6..8) R(9..17)
                a, b, c = x-q[3], y-q[4], z-q[5]
                u = a*q[9]+b*q[12]+c*q[15]; v = a*q[10]+b*q[13]+c*q[16]; w = a*q[11]+b*q[14]+c*q[17]
                k0 = math.sqrt((u/q[6])**2+(v/q[7])**2+(w/q[8])**2)
                k1 = math.sqrt((u/q[6]**2)**2+(v/q[7]**2)**2+(w/q[8]**2)**2)
                e = k0*(k0-1)/max(k1, 1e-9)
            elif tp == 1:  # capsula conica achatavel: a(3..5) b(6..8) ra rb
                dx, dy, dz = q[6]-q[3], q[7]-q[4], q[8]-q[5]; L = dx*dx+dy*dy+dz*dz
                t = ((x-q[3])*dx+(y-q[4])*dy+(z-q[5])*dz)/max(L, 1e-9); t = min(1., max(0., t))
                e = math.sqrt((x-q[3]-t*dx)**2+(y-q[4]-t*dy)**2+(z-q[5]-t*dz)**2)-(q[9]+(q[10]-q[9])*t)
            else:          # caixa arredondada: c h(6..8) R(9..17) r(18)
                a, b, c = x-q[3], y-q[4], z-q[5]
                u = abs(a*q[9]+b*q[12]+c*q[15])-q[6]+q[18]; v = abs(a*q[10]+b*q[13]+c*q[16])-q[7]+q[18]; w = abs(a*q[11]+b*q[14]+c*q[17])-q[8]+q[18]
                e = math.sqrt(max(u, 0)**2+max(v, 0)**2+max(w, 0)**2)+min(max(u, v, w), 0.)-q[18]
            if op == 0:
                h = max(k-abs(d-e), 0.)/k if k > 0 else 0.; d = min(d, e)-h*h*k*.25
            else:
                e = -e; h = max(k-abs(d-e), 0.)/k if k > 0 else 0.; d = max(d, e)+h*h*k*.25
        out[i] = d
    return out

def gira(ax=0, ay=0, az=0):
    ax, ay, az = np.radians([ax, ay, az]); c, s = np.cos, np.sin
    X = np.array([[1,0,0],[0,c(ax),-s(ax)],[0,s(ax),c(ax)]]); Y = np.array([[c(ay),0,s(ay)],[0,1,0],[-s(ay),0,c(ay)]])
    Z = np.array([[c(az),-s(az),0],[s(az),c(az),0],[0,0,1]]); return Z@Y@X

class Barro:
    """lista ordenada de primitivas; espelho=True simetriza em x"""
    def __init__(s, espelho=True): s.p = []; s.esp = espelho
    def _add(s, *v): q = np.zeros(20); q[:len(v)] = v; s.p.append(q); return s
    def ell(s, c, r, k=.05, R=None, op=0): R = np.eye(3) if R is None else R; return s._add(op, 0, k, *c, *r, *R.ravel())
    def cap(s, a, b, ra, rb=None, k=.05, op=0): return s._add(op, 1, k, *a, *b, ra, ra if rb is None else rb)
    def box(s, c, h, r=.02, k=.05, R=None, op=0): R = np.eye(3) if R is None else R; return s._add(op, 2, k, *c, *h, *R.ravel(), r)
    def tubo(s, pts, rs, k=.05, n=0, op=0):
        pts, rs = curva(pts, rs, n) if n else (np.array(pts, float), np.array(rs, float))
        for a, b, ra, rb in zip(pts[:-1], pts[1:], rs[:-1], rs[1:]): s.cap(a, b, ra, rb, k, op)
        return s
    def __call__(s, P):
        P = np.asarray(P, np.float64)
        if s.esp: P = P.copy(); P[:, 0] = np.abs(P[:, 0])
        return _avalia(P, np.array(s.p))
    def grad(s, P, e=.002):
        g = np.stack([s(P+np.eye(3)[i]*e)-s(P-np.eye(3)[i]*e) for i in range(3)], 1); return g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

def curva(pts, rs=None, n=6):
    """Catmull-Rom por n passos em cada trecho"""
    P = np.array(pts, float); R = None if rs is None else np.array(rs, float); Q = np.column_stack([P, R]) if rs is not None else P
    Q = np.vstack([2*Q[0]-Q[1], Q, 2*Q[-1]-Q[-2]]); o = []
    for i in range(1, len(Q)-2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = Q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(Q[-2]); o = np.array(o); return (o[:, :3], np.maximum(o[:, 3], .002)) if rs is not None else o

class Volume:
    """grade densa do SDF, com leitura trilinear rapida"""
    def __init__(s, f, lo, hi, h):
        s.lo = A(*lo); s.h = h; n = np.ceil((A(*hi)-s.lo)/h).astype(int)+1; s.n = n
        ax = [s.lo[i]+h*np.arange(n[i]) for i in range(3)]; G = np.empty(tuple(n), np.float32)
        for i in range(0, n[0], 24):
            X = np.stack(np.meshgrid(ax[0][i:i+24], ax[1], ax[2], indexing='ij'), -1); G[i:i+24] = f(X.reshape(-1, 3)).reshape(X.shape[:3])
        s.G = G
    def malha(s, passo=1):
        from skimage.measure import marching_cubes
        v, t, n, _ = marching_cubes(s.G[::passo, ::passo, ::passo], 0.); return v*s.h*passo+s.lo, t
    def __call__(s, P): return _tri(s.G, (np.asarray(P, np.float64)-s.lo)/s.h)
    def ao(s, P, N, raio=.35, dirs=26, esp=False): return _ao(s.G, s.lo, s.h, np.asarray(P, np.float64), np.asarray(N, np.float64), _esfera(dirs), raio, esp)

@nb.njit(fastmath=True, cache=True)
def _t1(G, x, y, z):
    a, b, c = G.shape; x = min(max(x, 0.), a-1.001); y = min(max(y, 0.), b-1.001); z = min(max(z, 0.), c-1.001)
    i, j, k = int(x), int(y), int(z); u, v, w = x-i, y-j, z-k
    return ((G[i,j,k]*(1-w)+G[i,j,k+1]*w)*(1-v)+(G[i,j+1,k]*(1-w)+G[i,j+1,k+1]*w)*v)*(1-u)+((G[i+1,j,k]*(1-w)+G[i+1,j,k+1]*w)*(1-v)+(G[i+1,j+1,k]*(1-w)+G[i+1,j+1,k+1]*w)*v)*u
@nb.njit(parallel=True, fastmath=True, cache=True)
def _tri(G, Q):
    o = np.empty(len(Q), np.float32)
    for i in nb.prange(len(Q)): o[i] = _t1(G, Q[i,0], Q[i,1], Q[i,2])
    return o
def _esfera(n):
    i = np.arange(n)+.5; f = np.arccos(1-2*i/n); t = np.pi*(1+5**.5)*i; return np.stack([np.cos(t)*np.sin(f), np.sin(t)*np.sin(f), np.cos(f)], 1)
@nb.njit(parallel=True, fastmath=True, cache=True)
def _ao(G, lo, h, P, N, D, R, esp):
    o = np.empty(len(P), np.float32)
    for i in nb.prange(len(P)):
        s = 0.; w = 0.
        for d in D:
            a, b, c = d[0]+N[i,0]*1.02, d[1]+N[i,1]*1.02, d[2]+N[i,2]*1.02; L = math.sqrt(a*a+b*b+c*c)+1e-9; a/=L; b/=L; c/=L
            v = 1.
            for t in (.08, .2, .42, .7, 1.):
                r = R*t; x = P[i,0]+N[i,0]*.008+a*r
                if esp: x = abs(x)
                e = _t1(G, (x-lo[0])/h, (P[i,1]+N[i,1]*.008+b*r-lo[1])/h, (P[i,2]+N[i,2]*.008+c*r-lo[2])/h)
                v = min(v, max(0., min(1., .5+e/(r*.55))))
            s += v; w += 1.
        o[i] = s/w
    return o

# ------------------------------------------------ malha leve e desdobramento
def reduz(v, t, alvo, liso=0, corta=None):
    """Blender: suaviza e reduz ate `alvo` triangulos. corta='x' fica so com x>=0 e fecha em 0"""
    import bpy, bmesh
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], t.tolist()); me.update()
    ob = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    if corta: 
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0,0,0), plane_no=(-1,0,0), clear_outer=True, dist=1e-4); bm.to_mesh(me); bm.free()
        g = ob.vertex_groups.new(name='b'); g.add([q.index for q in me.vertices if q.co.x > .0005], 1, 'REPLACE')
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, alvo/max(1, len(me.polygons)))
    bpy.ops.object.modifier_apply(modifier='d')
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges[:]); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    V = np.array([q.co for q in me.vertices]); T = np.array([list(p.vertices) for p in me.polygons]); 
    if corta: V[np.abs(V[:, 0]) < 2e-3, 0] = 0
    return V, T

def normais(v, t, f=None):
    a, b, c = v[t[:,0]], v[t[:,1]], v[t[:,2]]; n = np.cross(b-a, c-a); o = np.zeros_like(v)
    for i in range(3): np.add.at(o, t[:, i], n)
    return o/np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)

def desdobra(v, t, larg, alt, folga=3, peso=None):
    """xatlas -> (indice de origem, triangulos, uv 0..1 dentro do retangulo larg x alt)"""
    import xatlas
    at = xatlas.Atlas(); at.add_mesh(v.astype(np.float32), t.astype(np.uint32), normais(v, t).astype(np.float32))
    co = xatlas.ChartOptions(); co.max_iterations = 4; co.normal_deviation_weight = 1.6; co.max_cost = 3.; po = xatlas.PackOptions(); po.padding = folga; po.resolution = int(math.sqrt(larg*alt)); po.bruteForce = True
    at.generate(co, po); vm, idx, uv = at[0]; return vm.astype(int), idx.astype(int), uv, (at.width, at.height)

@nb.njit(cache=True)
def _rasteriza(uv, t, W, H, B, I):
    for f in range(len(t)):
        x0, y0 = uv[t[f,0]]; x1, y1 = uv[t[f,1]]; x2, y2 = uv[t[f,2]]
        D = (x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(D) < 1e-9: continue
        for y in range(max(0, int(min(y0,y1,y2))-1), min(H-1, int(max(y0,y1,y2))+1)+1):
            for x in range(max(0, int(min(x0,x1,x2))-1), min(W-1, int(max(x0,x1,x2))+1)+1):
                px, py = x+.5, y+.5
                b = ((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/D; c = ((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/D; a = 1-b-c
                m = min(a, b, c)
                if m >= -.0005 or (m > -.6 and I[y,x] < 0 and m*math.sqrt(abs(D)) > -1.2): B[y,x,0] = a; B[y,x,1] = b; B[y,x,2] = c; I[y,x] = f
def rasteriza(uv, t, W, H):
    """uv em pixels (y para baixo). devolve baricentricas e indice do triangulo por texel"""
    B = np.zeros((H, W, 3)); I = -np.ones((H, W), np.int32); _rasteriza(uv.astype(np.float64), t.astype(np.int64), W, H, B, I); return B, I

def espalha(img, ok, n=24):
    """preenche fora das ilhas com a cor mais perto (evita costura nos mips)"""
    from scipy.ndimage import distance_transform_edt
    d, (i, j) = distance_transform_edt(~ok, return_indices=True); return img[i, j]

# ------------------------------------------------ escamas (celulas sobre a superficie)
@nb.njit(cache=True)
def _poisson(P, R, ordem, cel, lo, n):
    cab = -np.ones(n[0]*n[1]*n[2], np.int64); prox = -np.ones(len(P), np.int64); fica = np.zeros(len(P), nb.boolean)
    for q in ordem:
        a, b, c = int((P[q,0]-lo[0])/cel), int((P[q,1]-lo[1])/cel), int((P[q,2]-lo[2])/cel); r = R[q]; ok = True; m = int(r/cel)+1
        for i in range(max(0,a-m), min(n[0],a+m+1)):
            for j in range(max(0,b-m), min(n[1],b+m+1)):
                for k in range(max(0,c-m), min(n[2],c+m+1)):
                    e = cab[(i*n[1]+j)*n[2]+k]
                    while e >= 0 and ok:
                        if (P[e,0]-P[q,0])**2+(P[e,1]-P[q,1])**2+(P[e,2]-P[q,2])**2 < (.5*(r+R[e]))**2: ok = False
                        e = prox[e]
                    if not ok: break
                if not ok: break
            if not ok: break
        if ok: k = (a*n[1]+b)*n[2]+c; prox[q] = cab[k]; cab[k] = q; fica[q] = True
    return fica
def sementes(P, R, seed=1):
    cel = max(R.min(), 1e-3); lo = P.min(0)-.01; n = ((P.max(0)-lo)/cel).astype(np.int64)+2
    f = _poisson(P, R, np.random.default_rng(seed).permutation(len(P)), cel, lo, n); return P[f], R[f], np.nonzero(f)[0]
class Escamas:
    """h(p): altura 0..1 de cada escama; inclina na direcao do fluxo (imbricada)"""
    def __init__(s, C, R, F, quilha=.35, cai=.45): s.C, s.R, s.F, s.q, s.cai = C, R, F, quilha, cai; s.t = cKDTree(C)
    def __call__(s, P, N=None):
        d, i = s.t.query(P, k=5, workers=3); r = s.R[i]; w = d/r; o = np.argsort(w, 1); w = np.take_along_axis(w, o, 1); i = np.take_along_axis(i, o, 1)
        a = i[:, 0]; borda = np.clip((w[:, 1]-w[:, 0])/.42, 0, 1); q = P-s.C[a]; F = s.F[a]; ao = (q*F).sum(1)/s.R[a]
        lat = q-F*(q*F).sum(1)[:, None]
        if N is not None: lat -= N*(lat*N).sum(1)[:, None]
        lat = np.linalg.norm(lat, axis=1)/s.R[a]
        h = borda**.55*(.62+s.cai*np.clip(ao+.35, -.4, 1.1))+s.q*np.exp(-(lat/.13)**2)*borda*np.clip(.9-np.abs(ao), 0, 1)
        return h, a, borda

# ------------------------------------------------ ver (raio marchando na grade)
@nb.njit(parallel=True, fastmath=True, cache=True)
def _raio(G, lo, h, O, D, U, V, W, H, cor, esp):
    im = np.zeros((H, W, 3), np.float32)
    for j in nb.prange(H):
        for i in range(W):
            a, b = (i/W-.5)*cor*W/H, (.5-j/H)*cor; ox, oy, oz = O[0]+U[0]*a+V[0]*b, O[1]+U[1]*a+V[1]*b, O[2]+U[2]*a+V[2]*b; t = 0.
            for _ in range(260):
                x, y, z = ox+D[0]*t, oy+D[1]*t, oz+D[2]*t; e = _t1(G, ((abs(x) if esp else x)-lo[0])/h, (y-lo[1])/h, (z-lo[2])/h)
                if e < h*.3: break
                t += max(e*.8, h*.3)
                if t > 40: break
            if t > 40: im[j,i,:] = .16; continue
            n = np.zeros(3)
            for k in range(3):
                q = np.array([x, y, z]); q[k] += h*1.5; p2 = _t1(G, ((abs(q[0]) if esp else q[0])-lo[0])/h, (q[1]-lo[1])/h, (q[2]-lo[2])/h); q[k] -= h*3; p1 = _t1(G, ((abs(q[0]) if esp else q[0])-lo[0])/h, (q[1]-lo[1])/h, (q[2]-lo[2])/h); n[k] = p2-p1
            n /= math.sqrt((n*n).sum())+1e-9
            o = 0.
            for s in (.05, .12, .25): o += max(0., s-_t1(G, ((abs(x+n[0]*s) if esp else x+n[0]*s)-lo[0])/h, (y+n[1]*s-lo[1])/h, (z+n[2]*s-lo[2])/h))/s
            ao = 1-min(.8, o*.33); l = max(0., n[0]*-.45+n[1]*.7+n[2]*.55); r = max(0., n[0]*.8+n[1]*.1-n[2]*.5)
            for k in range(3): im[j,i,k] = min(1., (l*(.95,.88,.78)[k]*.8+.2*(.6,.7,.95)[k]*(1+n[1])*.7+r*.25*(.4,.7,1.)[k])*ao)
    return im
def ve(vol, vistas, W=420, H=420, esp=True):
    ims = []
    for (az, el, alvo, tam) in vistas:
        a, e = math.radians(az), math.radians(el); D = -A(math.sin(a)*math.cos(e), math.sin(e), math.cos(a)*math.cos(e)); U = np.cross(D, A(0,1,0)); U /= np.linalg.norm(U); V = np.cross(U, D)
        ims.append(_raio(vol.G, vol.lo, vol.h, A(*alvo)-D*15., D, U, V, W, H, tam, esp))
    return ims
def salva(ims, path, cols=4):
    from PIL import Image
    H, W = ims[0].shape[:2]; n = len(ims); o = np.zeros((H*(-(-n//cols)), W*cols, 3))
    for k, im in enumerate(ims): o[k//cols*H:k//cols*H+H, k%cols*W:k%cols*W+W] = im
    Image.fromarray((np.clip(o, 0, 1)**(1/2.0)*255).astype(np.uint8)).save(path, quality=88)

# ------------------------------------------------ ruido e assado
@nb.njit(cache=True)
def _h(i, j, k):
    n = (i*374761393+j*668265263+k*2147483647) & 0xffffffff; n = ((n ^ (n >> 13))*1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff)/65535.
@nb.njit(parallel=True, cache=True)
def ruido(P, s, oit=3):
    o = np.zeros(len(P), np.float32)
    for q in nb.prange(len(P)):
        a = 1.; w = 0.; f = s
        for t in range(oit):
            x, y, z = P[q,0]*f+t*17.3, P[q,1]*f+t*5.1, P[q,2]*f+t*9.7; i, j, k = math.floor(x), math.floor(y), math.floor(z); u, v, r = x-i, y-j, z-k
            u = u*u*(3-2*u); v = v*v*(3-2*v); r = r*r*(3-2*r)
            c = ((_h(i,j,k)*(1-u)+_h(i+1,j,k)*u)*(1-v)+(_h(i,j+1,k)*(1-u)+_h(i+1,j+1,k)*u)*v)*(1-r)+((_h(i,j,k+1)*(1-u)+_h(i+1,j,k+1)*u)*(1-v)+(_h(i,j+1,k+1)*(1-u)+_h(i+1,j+1,k+1)*u)*v)*r
            o[q] += a*c; w += a; a *= .5; f *= 2.03
        o[q] /= w
    return o
def ss(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mix(a, b, k): k = np.asarray(k)[..., None] if np.ndim(a) > 0 or np.ndim(b) > 0 else k; return np.asarray(a)*(1-k)+np.asarray(b)*k
hexa = lambda h: A(*(int(h[i:i+2], 16)/255 for i in (1, 3, 5)))
class Parte:
    """malha leve + uv em pixels do atlas"""
    def __init__(s, v, t, x0, y0, L, folga=3):
        i, t2, uv, (w, h) = desdobra(v, t, L, L, folga); e = (L-2*folga)/max(w, h) if w > 1.5 else (L-2*folga)
        s.v = v[i]; s.t = t2; s.i = i; s.uv = uv*(np.array([w, h]) if uv.max() <= 1.001 else 1)*e+A(x0+folga, y0+folga); s.n = normais(v, t)[i]
def texels(p, W, H):
    B, I = rasteriza(p.uv, p.t, W, H); ok = I >= 0; b = B[ok]; T = p.t[I[ok]]; b = np.maximum(b, 0); b /= b.sum(1, keepdims=True)
    P = (p.v[T]*b[..., None]).sum(1); N = (p.n[T]*b[..., None]).sum(1); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    e1, e2 = p.v[T[:,1]]-p.v[T[:,0]], p.v[T[:,2]]-p.v[T[:,0]]; d1, d2 = p.uv[T[:,1]]-p.uv[T[:,0]], p.uv[T[:,2]]-p.uv[T[:,0]]
    D = d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; D = np.where(np.abs(D) < 1e-9, 1e-9, D)[:, None]
    U = (e1*d2[:,1:]-e2*d1[:,1:])/D; V = -(e2*d1[:,:1]-e1*d2[:,:1])/D   # V para cima (v da textura)
    return ok, P, N, U, V
def projeta(vol, P, N, passos=6, lim=.06):
    Q = P.copy()
    for _ in range(passos): Q -= np.clip(vol(Q), -lim, lim)[:, None]*N*.9
    return Q
def tangente(Nd, N, U, V):
    U = U/np.maximum(np.linalg.norm(U, axis=1, keepdims=True), 1e-9); V = V/np.maximum(np.linalg.norm(V, axis=1, keepdims=True), 1e-9)
    M = np.stack([U, V, N], 2); x = np.linalg.solve(M+np.eye(3)*1e-6, Nd[..., None])[..., 0]; x[:, 2] = np.maximum(x[:, 2], .12); return x/np.linalg.norm(x, axis=1, keepdims=True)
def relevo(h, Q, N, amp, e=.004):
    """normal com o relevo h(P) aplicado sobre N"""
    a = np.cross(N, np.where(np.abs(N[:, :1]) < .8, A(1,0,0), A(0,1,0))); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(N, a)
    ga = (h(Q+a*e)-h(Q-a*e))/(2*e); gb = (h(Q+b*e)-h(Q-b*e))/(2*e); n = N-(a*ga[:, None]+b*gb[:, None])*(amp if np.ndim(amp) == 0 else amp[:, None]); return n/np.linalg.norm(n, axis=1, keepdims=True)
def b64(a): import base64; return base64.b64encode(a.tobytes()).decode()
def webp(im, q, path=None):
    import io, base64; from PIL import Image; b = io.BytesIO(); Image.fromarray((np.clip(im, 0, 1)*255+.5).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6)
    if path: open(path, 'wb').write(b.getvalue())
    return base64.b64encode(b.getvalue()).decode()
