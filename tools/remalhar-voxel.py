"""v0.18.1: refaz a malha que o Hunyuan3D gera no ComfyUI LOCAL.
O "surface net" do ComfyUI liga quatro células vizinhas sempre que existem, mesmo onde a superfície não passa: sai uma
malha cheia de "barbatanas" internas (arestas com 3+ faces) que o simplificador não consegue reduzir. Por isso o
gerador local pede a malha "basic" (os cubinhos de voxel, sempre fechada) e este módulo:
  1. reconstrói a grade de ocupação pela paridade das faces (exata);
  2. suaviza a grade (gaussiana) para sumir a escada dos cubinhos. Todo voxel ocupado fica com um piso um pouco acima
     do limiar: sem ele, partes de 1 voxel de espessura (mantos, véus, asas finas) caem abaixo de 0,5 e somem (o
     sacerdote atacando perdia o manto e a perna de trás). Nas partes grossas o piso não muda nada;
  3. gera a superfície com um surface net correto (só onde o sinal muda ao longo de cada aresta da grade);
  4. tira as ilhas pequenas que a IA deixa em volta (fica a maior e as com >= 2% dela).
Só usa numpy e scipy (já vêm no Python do ComfyUI). Também roda sozinho:
  python -I tools/remalhar-voxel.py <entrada-basic.glb> <saida.glb> [--sigma 1.0]
"""
import json, struct, sys
import numpy as np
from scipy import ndimage
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

PAD = 3


def ler_glb(caminho):
    f = open(caminho, 'rb').read()
    jl = struct.unpack('<I', f[12:16])[0]
    J = json.loads(f[20:20 + jl])
    b0 = 20 + jl
    bl = struct.unpack('<I', f[b0:b0 + 4])[0]
    B = f[b0 + 8:b0 + 8 + bl]

    def acc(i):
        a = J['accessors'][i]
        v = J['bufferViews'][a['bufferView']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
        n = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        x = np.frombuffer(B, dt, a['count'] * n, o)
        return x.reshape(-1, n) if n > 1 else x

    Ps, Is, base = [], [], 0
    for m in J['meshes']:
        for pr in m['primitives']:
            P = acc(pr['attributes']['POSITION']).astype(np.float64)
            I = acc(pr['indices']).astype(np.int64).reshape(-1, 3) if 'indices' in pr else np.arange(len(P)).reshape(-1, 3)
            Ps.append(P); Is.append(I + base); base += len(P)
    return np.concatenate(Ps), np.concatenate(Is)


def gravar_glb(caminho, P, I):
    P = np.ascontiguousarray(P, '<f4'); I = np.ascontiguousarray(I.ravel(), '<u4')
    bp, bi = P.tobytes(), I.tobytes()
    binario = bp + bi
    J = {'asset': {'version': '2.0', 'generator': 'KLEOS remalhar-voxel'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0}, 'indices': 1}]}],
         'buffers': [{'byteLength': len(binario)}],
         'bufferViews': [{'buffer': 0, 'byteOffset': 0, 'byteLength': len(bp), 'target': 34962},
                         {'buffer': 0, 'byteOffset': len(bp), 'byteLength': len(bi), 'target': 34963}],
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(P), 'type': 'VEC3',
                        'min': P.min(0).tolist(), 'max': P.max(0).tolist()},
                       {'bufferView': 1, 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'}]}
    js = json.dumps(J).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binario)
    with open(caminho, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(binario), 0x004E4942)); f.write(binario)


def ocupacao(P, I):
    """grade de voxels a partir da malha 'basic' (faces alinhadas aos eixos, vértices nos cantos da grade)"""
    ux = np.unique(np.round(P[:, 0], 6))
    passo = float(np.min(np.diff(ux)))
    o = P.min(0)
    G = np.rint((P - o) / passo).astype(np.int32)
    T = G[I]
    plano0 = T[:, :, 0].min(1) == T[:, :, 0].max(1)      # faces perpendiculares ao eixo 0
    k = np.unique(np.stack([T[plano0, 0, 0], T[plano0, :, 1].min(1), T[plano0, :, 2].min(1)], 1), axis=0)
    dims = G.max(0) + 1
    tog = np.zeros(dims, np.uint8)
    tog[k[:, 0], k[:, 1], k[:, 2]] = 1
    B = (np.cumsum(tog, axis=0, dtype=np.int16) & 1)[:-1, :-1, :-1].astype(bool)
    return B, o, passo


CANTOS = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]])
ARESTAS = [(0, 1), (0, 2), (0, 4), (1, 3), (1, 5), (2, 3), (2, 6), (3, 7), (4, 5), (4, 6), (5, 7), (6, 7)]


def surface_net(F, iso=.5):
    s = F > iso
    n = np.array(s.shape)
    sl = lambda d: s[d[0]:n[0] - 1 + d[0], d[1]:n[1] - 1 + d[1], d[2]:n[2] - 1 + d[2]]
    algum = np.zeros(n - 1, bool); todos = np.ones(n - 1, bool)
    for d in CANTOS:
        c = sl(d); algum |= c; todos &= c
    cel = np.argwhere(algum & ~todos)
    vid = np.full(n - 1, -1, np.int64); vid[tuple(cel.T)] = np.arange(len(cel))
    val = np.stack([F[tuple((cel + d).T)] for d in CANTOS], 1)
    soma = np.zeros((len(cel), 3)); cont = np.zeros(len(cel))
    for a, b in ARESTAS:
        va, vb = val[:, a], val[:, b]
        x = (va > iso) != (vb > iso)
        t = np.where(x, (iso - va) / np.where(vb != va, vb - va, 1), 0)
        soma[x] += CANTOS[a] + t[x, None] * (CANTOS[b] - CANTOS[a]); cont[x] += 1
    V = cel + soma / cont[:, None]
    faces = []
    for k, (i, j) in ((0, (1, 2)), (1, (2, 0)), (2, (0, 1))):
        a = [slice(None)] * 3; b = [slice(None)] * 3; a[k] = slice(0, -1); b[k] = slice(1, None)
        p = np.argwhere(s[tuple(a)] != s[tuple(b)])
        p = p[(p[:, i] >= 1) & (p[:, j] >= 1) & (p[:, i] < n[i] - 1) & (p[:, j] < n[j] - 1)]
        dentro = s[tuple(p.T)]
        ei = np.zeros(3, int); ei[i] = 1; ej = np.zeros(3, int); ej[j] = 1
        q = np.stack([vid[tuple((p - ei - ej).T)], vid[tuple((p - ej).T)], vid[tuple(p.T)], vid[tuple((p - ei).T)]], 1)
        q[~dentro] = q[~dentro][:, ::-1]          # normal para fora: de dentro para fora ao longo de k
        faces.append(np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]))
    Fc = np.concatenate(faces)
    return V, Fc[(Fc >= 0).all(1)]


def sem_ilhas(V, Fc, minimo=.02):
    n = len(V)
    e = np.concatenate([Fc[:, [0, 1]], Fc[:, [1, 2]]])
    m = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n))
    nc, rot = connected_components(m, directed=False)
    tris = np.bincount(rot[Fc[:, 0]], minlength=nc)
    fica = tris >= minimo * tris.max()
    Fc = Fc[fica[rot[Fc[:, 0]]]]
    usados = np.unique(Fc); mapa = np.full(n, -1, np.int64); mapa[usados] = np.arange(len(usados))
    return V[usados], mapa[Fc], int(nc), int(fica.sum())


PISO = .52


def remalhar(P, I, sigma=1.0, piso=PISO):
    B, o, passo = ocupacao(P, I)
    Bp = np.pad(B, PAD)
    F = np.maximum(ndimage.gaussian_filter(Bp.astype(np.float32), sigma), Bp * np.float32(piso))
    V, Fc = surface_net(F)
    V, Fc, nc, ficou = sem_ilhas(V, Fc)
    V = (V - PAD + .5) * passo + o                     # volta para o mesmo espaço da malha do ComfyUI
    # confere a orientação pelo volume (positivo = normais para fora)
    a, b, c = V[Fc[:, 0]], V[Fc[:, 1]], V[Fc[:, 2]]
    if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0:
        Fc = Fc[:, ::-1]
    ed = np.sort(np.concatenate([Fc[:, [0, 1]], Fc[:, [1, 2]], Fc[:, [2, 0]]]), 1)
    _, cnt = np.unique(ed, axis=0, return_counts=True)
    info = {'grade': list(B.shape), 'tris': len(Fc), 'verts': len(V), 'ilhas': nc, 'ficaram': ficou,
            'borda': int((cnt == 1).sum()), 'nao_manifold': int((cnt > 2).sum())}
    return V, Fc, info


if __name__ == '__main__':
    sig = float(sys.argv[sys.argv.index('--sigma') + 1]) if '--sigma' in sys.argv else 1.0
    P, I = ler_glb(sys.argv[1])
    V, Fc, info = remalhar(P, I, sig)
    gravar_glb(sys.argv[2], V, Fc)
    print('remalhado:', info)
