"""Gera js/data/protagonista3d.js (corpo-base 3D do protagonista criado pelo jogador — Adendo V3.1, etapa C).
Ferramenta de desenvolvimento: roda DENTRO do Blender 4.5 com a extensão MPFB 2 (GPLv3) e os assets de sistema do
MakeHuman (CC0). O resultado (malha, pesos, texturas) vem só dos assets CC0, sem código do MPFB no jogo.

  blender -b --python tools/protagonista-blender.py -- <saida.js> <pasta-temp>

Saída: um único arquivo com
  - malha única (corpo + olhos + sobrancelhas + 7 penteados) com UV, separada por grupos;
  - 2 tipos de corpo (a/b) × base + 4 variações (porte +/-; a altura é escala no jogo) + 10 rostos (esparsos);
  - posições dos ossos (mesmos nomes do Hades) para cada variação, pesos dos ossos (4 por vértice);
  - texturas reduzidas (pele, olho, sobrancelha, cabelos) em tons de cinza para tingir no jogo.
Eixos do jogo: altura ~2,25 (corpo 'a' médio), pés em y=0, de frente para +z, +x = lado ESQUERDO do herói.
Valores de forma (músculo, peso, altura, alvos do rosto) são de ajuste visual, não de balanceamento.
"""
import bpy, os, sys, math, base64, json
import numpy as np
from mathutils import Vector, Matrix

from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.locationservice import LocationService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties

ARGS = sys.argv[sys.argv.index('--') + 1:]
SAIDA, TEMP = ARGS[0], ARGS[1]
os.makedirs(TEMP, exist_ok=True)
DADOS = LocationService.get_user_data()
import bl_ext.user_default.mpfb as _mpfb
PASTA_ALVOS = os.path.join(os.path.dirname(_mpfb.__file__), 'data', 'targets')

# penteado 0 = raspado (sem malha); 1..7 = estes (assets CC0 do MakeHuman)
PENTEADOS = ['short02', 'short01', 'short04', 'ponytail01', 'long01', 'braid01', 'afro01']

# ---- macros (0..1) — ajuste visual ----
BASE = dict(age=.5, muscle=.6, weight=.5, height=.5, proportions=.85, cupsize=.5, firmness=.5)
CORPOS = {'a': 1.0, 'b': 0.0}                      # gênero do MakeHuman
VARIA = {   # altura: escala no jogo (o macro de altura do MPFB torcia os braços no reajuste do rig)
         'pp': dict(muscle=.95, weight=.62), 'pn': dict(muscle=.3, weight=.38)}

def LR(nome, w):  # alvo dos dois lados
    return {'l-' + nome: w, 'r-' + nome: w}
ROSTOS = [
    {},
    {'head/head-square': .55, 'chin/chin-width-incr': .4, 'chin/chin-bones-incr': .4, **{'cheek/' + k: v for k, v in LR('cheek-bones-incr', .5).items()}},
    {'head/head-oval': .6, 'chin/chin-height-incr': .3, 'nose/nose-scale-horiz-decr': .3, 'mouth/mouth-scale-horiz-decr': .2},
    {'head/head-round': .5, 'nose/nose-flaring-incr': .45, 'mouth/mouth-scale-horiz-incr': .3, **{'cheek/' + k: v for k, v in LR('cheek-volume-incr', .4).items()}},
    {'head/head-scale-horiz-decr': .4, 'chin/chin-triangle': .5, 'nose/nose-point-width-decr': .4, **{'eyes/' + k: v for k, v in LR('eye-scale-incr', .25).items()}},
    {'nose/nose-greek-incr': .7, 'nose/nose-hump-decr': .3, 'forehead/forehead-trans-backward': .3, 'chin/chin-prominent-incr': .45},
    {'head/head-rectangular': .5, 'nose/nose-hump-incr': .6, 'nose/nose-volume-incr': .3, 'eyebrows/eyebrows-trans-down': .5, 'chin/chin-prognathism-incr': .3},
    {'head/head-diamond': .5, 'nose/nose-scale-vert-incr': .3, **{'cheek/' + k: v for k, v in LR('cheek-inner-decr', .4).items()}, **{'eyes/' + k: v for k, v in LR('eye-corner1-up', .45).items()}},
    {'head/head-age-incr': .5, 'mouth/mouth-laugh-lines-in': .5, 'nose/nose-scale-depth-incr': .3, **{'eyes/' + k: v for k, v in LR('eye-bag-incr', .5).items()}},
    {'head/head-invertedtriangular': .5, 'chin/chin-cleft-incr': .6, 'mouth/mouth-upperlip-volume-incr': .35, 'eyebrows/eyebrows-angle-up': .35},
]

# ossos do jogo (nomes do Hades) ← ossos do rig "game_engine" do MPFB (cabeça do primeiro = posição do osso)
OSSOS = [('raiz', None, ['pelvis']), ('coluna', 'raiz', ['spine_01', 'spine_02']), ('peito', 'coluna', ['spine_03']),
         ('pescoco', 'peito', ['neck_01']), ('cabeca', 'pescoco', ['head'])]
for L, s in (('E', 'l'), ('D', 'r')):
    OSSOS += [('ombro' + L, 'peito', ['clavicle_' + s]), ('braco' + L, 'ombro' + L, ['upperarm_' + s]),
              ('antebraco' + L, 'braco' + L, ['lowerarm_' + s]), ('mao' + L, 'antebraco' + L, ['hand_' + s]),
              ('coxa' + L, 'raiz', ['thigh_' + s]), ('canela' + L, 'coxa' + L, ['calf_' + s]), ('pe' + L, 'canela' + L, ['foot_' + s, 'ball_' + s])]
NOMES = [o[0] for o in OSSOS]
def osso_jogo(g):
    if g == 'Root': return 'raiz'
    for n, _, fontes in OSSOS:
        if g in fontes: return n
    for s, L in (('_l', 'E'), ('_r', 'D')):   # dedos e torções
        if g.endswith(s):
            for pre, n in (('thumb', 'mao'), ('index', 'mao'), ('middle', 'mao'), ('ring', 'mao'), ('pinky', 'mao'),
                           ('upperarm', 'braco'), ('lowerarm', 'antebraco'), ('thigh', 'coxa'), ('calf', 'canela')):
                if g.startswith(pre): return n + L
    return None

# ---------------------------------------------------------------------------------------------------------------
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
mac = TargetService.get_default_macro_info_dict(); mac.update(BASE); mac['gender'] = 1.0
mac['race'] = {'asian': .33, 'caucasian': .34, 'african': .33}
bm = HumanService.create_human(mask_helpers=True, detailed_helpers=False, extra_vertex_groups=True, feet_on_ground=False, scale=0.1, macro_detail_dict=mac)   # pés no chão: feito em captura() (o do MPFB move a malha e não o rig)
rig = HumanService.add_builtin_rig(bm, 'game_engine')
ass = {}
for k, f in [('olhos', 'eyes/low-poly/low-poly.mhclo'), ('sobrancelhas', 'eyebrows/eyebrow001/eyebrow001.mhclo')] + \
            [('cabelo%d' % (i + 1), 'hair/%s/%s.mhclo' % (h, h)) for i, h in enumerate(PENTEADOS)]:
    ass[k] = HumanService.add_mhclo_asset(os.path.join(DADOS, f), bm, asset_type='Eyes' if k == 'olhos' else 'Eyebrows' if k == 'sobrancelhas' else 'Hair', subdiv_levels=0)
PARTES = ['corpo', 'olhos', 'sobrancelhas'] + ['cabelo%d' % (i + 1) for i in range(len(PENTEADOS))]
OBJ = dict(corpo=bm, **ass)


def atualiza():
    bpy.context.view_layer.update()

# ---- pose de descanso parecida com a dos heróis: braços ~25° da vertical, antebraço quase reto ----
# reaplicada depois de CADA reajuste do rig (o reajuste muda a orientação de repouso dos ossos e a pose antiga torceria os braços)
def aponta(pb, alvo):
    atualiza()
    M = pb.matrix.copy(); h = M.to_translation(); y = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
    R = y.rotation_difference(alvo.normalized()).to_matrix().to_4x4()
    pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ M
    atualiza()
def descanso():
    for pb in rig.pose.bones:
        pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); pb.rotation_euler = (0, 0, 0); pb.scale = (1, 1, 1)
    atualiza()
    for s, sx in (('l', 1), ('r', -1)):
        aponta(rig.pose.bones['upperarm_' + s], Vector((sx * math.sin(math.radians(24)), 0, -math.cos(math.radians(24)))))
        aponta(rig.pose.bones['lowerarm_' + s], Vector((sx * math.sin(math.radians(14)), -.18, -1)))
        aponta(rig.pose.bones['hand_' + s], Vector((sx * math.sin(math.radians(8)), -.12, -1)))

def macros(d):
    for k, v in d.items(): HumanObjectProperties.set_value(k, v, entity_reference=bm)
    TargetService.reapply_macro_details(bm)
    HumanService.refit(bm); atualiza(); descanso()

carregados = set()
def rosto(d):
    for nome in list(carregados):
        TargetService.set_target_value(bm, os.path.basename(nome), 0.0)
    for nome, w in d.items():
        if nome not in carregados:
            TargetService.load_target(bm, os.path.join(PASTA_ALVOS, nome + '.target.gz'), weight=w, name=os.path.basename(nome))
            carregados.add(nome)
        else:
            TargetService.set_target_value(bm, os.path.basename(nome), w)
    HumanService.refit(bm); atualiza(); descanso()

descanso()

# ---- topologia: vértices separados nas costuras de UV (o jogo precisa de 1 UV por vértice) ----
def malha(obj):
    dg = bpy.context.evaluated_depsgraph_get(); e = obj.evaluated_get(dg); me = e.to_mesh()
    P = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
    return e, me, P
TOPO = {}
for k in PARTES:
    e, me, P = malha(OBJ[k]); me.calc_loop_triangles()
    uvl = me.uv_layers.active.data
    chave, src, uv, tris = {}, [], [], []
    for t in me.loop_triangles:
        tri = []
        for li in t.loops:
            vi = me.loops[li].vertex_index; u, v = uvl[li].uv
            c = (vi, round(u * 8192), round(v * 8192))
            if c not in chave: chave[c] = len(src); src.append(vi); uv.append((u, v))
            tri.append(chave[c])
        tris.append(tri)
    TOPO[k] = dict(src=np.array(src), uv=np.array(uv), tris=np.array(tris, dtype=np.int64), nsrc=len(me.vertices))
    e.to_mesh_clear()
    print('PARTE', k, 'vértices', len(src), 'triângulos', len(tris))

# ---- pesos: grupos do objeto original → ossos do jogo ----
def pesos(k):
    obj = OBJ[k]; nomes = {g.index: g.name for g in obj.vertex_groups}
    if k == 'corpo':
        gb = obj.vertex_groups['body'].index
        manter = [v.index for v in obj.data.vertices if any(g.group == gb and g.weight > 0 for g in v.groups)]
    else:
        manter = list(range(len(obj.data.vertices)))
    assert len(manter) == TOPO[k]['nsrc'], (k, len(manter), TOPO[k]['nsrc'])
    W = np.zeros((len(manter), len(NOMES))); R = np.zeros((len(manter), 2))
    faltou = set()
    for i, vi in enumerate(manter):
        for g in obj.data.vertices[vi].groups:
            n = nomes.get(g.group); o = osso_jogo(n) if n else None
            if o: W[i, NOMES.index(o)] += g.weight
            elif n in ('scalp', 'lips'): R[i, ('scalp', 'lips').index(n)] = g.weight
            elif n and g.weight > 0 and not n.startswith(('body', 'Left', 'Right', 'Mid', 'nipple', 'Helper', 'Joint', 'helper', 'joint')): faltou.add(n)
    if faltou: print('SEM OSSO', k, sorted(faltou)[:20])
    return W, R
IDX, PES, REG = [], [], []
for k in PARTES:
    W, R = pesos(k); W = W[TOPO[k]['src']]; REG.append(np.round(R[TOPO[k]['src']] * 255).astype(np.uint8))
    o = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, o, 1)
    sem = w.sum(1) <= 0
    w[sem] = [1, 0, 0, 0]; o[sem, 0] = NOMES.index('cabeca' if k != 'corpo' else 'raiz')
    w = w / w.sum(1, keepdims=True); wq = np.round(w * 255).astype(np.int64)
    wq[:, 0] += 255 - wq.sum(1)
    IDX.append(o.astype(np.uint8)); PES.append(wq.astype(np.uint8))
IDX = np.concatenate(IDX); PES = np.concatenate(PES); REG = np.concatenate(REG)

# ---- posições (jogo) de todas as partes + ossos, para o estado atual do Blender ----
ESCALA = None
def captura():
    global ESCALA
    atualiza()
    partes = []
    for k in PARTES:
        e, me, P = malha(OBJ[k]); partes.append(P[TOPO[k]['src']]); e.to_mesh_clear()
    pc = np.concatenate(partes)
    chao = partes[0][:, 2].min()
    if ESCALA is None: ESCALA = 2.25 / (partes[0][:, 2].max() - chao)
    J = np.stack([pc[:, 0], pc[:, 2] - chao, -pc[:, 1]], 1) * ESCALA
    B = []
    for n, _, fontes in OSSOS:
        h = rig.pose.bones[fontes[0]].head   # espaço do rig = espaço local da malha
        B.append([h.x, h.z - chao, -h.y])
    hd = rig.pose.bones["hand_r"].tail
    B.append([hd.x, hd.z - chao, -hd.y])          # 'arma' (presa à mão direita; as armas por classe vêm na etapa E)
    return J, np.array(B) * ESCALA

b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def delta(D):
    s = float(np.abs(D).max()) / 127 or 1e-6
    return [round(s, 7), b64(np.clip(np.round(D / s), -127, 127).astype(np.int8))]

CORP = {}
for c, gen in CORPOS.items():
    rosto({}); macros(dict(BASE, gender=gen))
    J0, B0 = captura()
    lo, hi = J0.min(0) - .01, J0.max(0) + .01
    q = np.round((J0 - lo) / (hi - lo) * 65534 - 32767).astype(np.int16)
    J0q = (q.astype(np.float64) + 32767) / 65534 * (hi - lo) + lo    # deltas contra a base JÁ quantizada
    reg = dict(caixa=[round(float(x), 5) for x in list(lo) + list(hi)], base=b64(q), ossos=np.round(B0, 5).tolist(), d={}, od={})
    for k, d in VARIA.items():
        macros(dict(BASE, gender=gen, **d)); J, B = captura()
        reg['d'][k] = delta(J - J0q); reg['od'][k] = np.round(B - B0, 5).tolist()
    macros(dict(BASE, gender=gen))
    if c == 'a':   # rostos: medidos no corpo 'a', só da cabeça (o resto é ruído do reajuste), e servem aos dois corpos
        ROST = [None]; pesc = B0[NOMES.index('pescoco')][1] - .03
        for i, d in enumerate(ROSTOS[1:], 1):
            rosto(d); J, B = captura(); D = J - J0
            m = np.where((np.abs(D).max(1) > .002) & (J0[:, 1] > pesc))[0]
            ROST.append(dict(i=b64(m.astype(np.uint32 if len(J) > 65535 else np.uint16)), d=delta(D[m])))
            print('ROSTO', i, 'vértices', len(m))
        rosto({})
    CORP[c] = reg
    print('CORPO', c, 'altura', float(J0[:, 1].max()))

# ---- texturas: reduzidas e normalizadas (o jogo tinge com a cor escolhida) ----
def textura(caminho, lado, modo, nome):
    im = bpy.data.images.load(caminho); im.scale(lado, lado)
    px = np.array(im.pixels[:]).reshape(lado, lado, 4)
    rgb, a = px[..., :3], px[..., 3:4]
    lum = (rgb * [.3, .59, .11]).sum(2, keepdims=True)
    if modo == 'pele':     # cor relativa à média da pele (lábios e unhas continuam mais rosados)
        med = rgb[(a[..., 0] > .5) & (lum[..., 0] > .15)].mean(0)
        out = np.clip(rgb / med * .5, 0, 1); out = np.concatenate([out, np.ones_like(a)], 2)
    elif modo == 'olho':   # cinza (a íris é tingida no jogo; a esclera é clara)
        out = np.concatenate([lum, lum, lum, np.ones_like(a)], 2)
    else:                  # cabelo/sobrancelha: [brilho (jpg) relativo à média, recorte (png preto e branco)]
        m = lum[a[..., 0] > .5].mean() if (a > .5).any() else .5
        g = np.clip(lum / m * .5, 0, 1)
        return [salva(im, np.concatenate([g, g, g, np.ones_like(a)], 2), nome, 'JPEG'),
                salva(im, np.concatenate([a, a, a, np.ones_like(a)], 2), nome + '-alfa', 'PNG')]
    return salva(im, out, nome, 'JPEG')
def salva(im, out, nome, fmt):
    im.pixels[:] = out.ravel().tolist()
    arq = os.path.join(TEMP, nome + ('.jpg' if fmt == 'JPEG' else '.png'))
    im.filepath_raw = arq; im.file_format = fmt
    bpy.context.scene.render.image_settings.quality = 82
    im.save()   # (save direto: sem a transformação de cor da renderização)
    with open(arq, 'rb') as f: dado = f.read()
    return ('data:image/jpeg;base64,' if fmt == 'JPEG' else 'data:image/png;base64,') + base64.b64encode(dado).decode()
TEX = dict(pele=textura(os.path.join(DADOS, 'skins/young_caucasian_male/young_lightskinned_male_diffuse.png'), 1024, 'pele', 'pele'),
           olho=textura(os.path.join(DADOS, 'eyes/materials/brown_eye.png'), 256, 'olho', 'olho'),
           sobrancelha=textura(os.path.join(DADOS, 'eyebrows/eyebrow001/eyebrow001.png'), 256, 'cab', 'sobrancelha'),
           cabelos=[textura(os.path.join(DADOS, 'hair/%s/%s' % (h, [l for l in open(os.path.join(DADOS, 'hair', h, h + '.mhmat')) if l.startswith('diffuseTexture')][0].split()[1])), 512, 'cab', 'cabelo%d' % (i + 1)) for i, h in enumerate(PENTEADOS)])

# ---- montagem ----
ini, partes = 0, []
for k in PARTES:
    T = TOPO[k]; n = len(T['src'])
    tr = T['tris']; it = np.uint16 if n <= 65535 else np.uint32
    _, inv = np.unique(T['src'], return_inverse=True)       # vértices da mesma origem (para soldar as normais nas costuras)
    partes.append(dict(k=k, ini=ini, n=n, idx=b64(tr.astype(it)), idx32=bool(it is np.uint32),
                       uv=b64(np.round(np.clip(T['uv'], 0, 1) * 65535).astype(np.uint16)), solda=b64(inv.astype(np.uint16))))
    ini += n
saida = dict(v=1, n=ini, partes=partes, penteados=PENTEADOS, ossos=[dict(n=n, pai=(NOMES.index(p) if p else -1)) for n, p, _ in OSSOS] + [dict(n='arma', pai=NOMES.index('maoD'))],
             pesos=dict(idx=b64(IDX), pes=b64(PES)), regioes=b64(REG), corpos=CORP, rostos=ROST, tex=TEX,
             fonte='MakeHuman system assets (CC0) via MPFB 2.0.18 no Blender 4.5.17 — tools/protagonista-blender.py')
with open(SAIDA, 'w', encoding='utf-8') as f:
    f.write('/* GERADO por tools/protagonista-blender.py — não editar à mão. Corpo-base do protagonista (assets CC0 do MakeHuman). */\n')
    f.write('window.PROT3D = ' + json.dumps(saida, separators=(',', ':')) + ';\n')
print('OK', SAIDA, os.path.getsize(SAIDA) // 1024, 'KB', 'vértices', ini)
