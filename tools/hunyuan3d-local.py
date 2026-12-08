"""v0.18: gera a FORMA 3D de uma imagem com o Hunyuan3D-2mv (turbo) no ComfyUI LOCAL — roda na placa de vídeo da
máquina, sem cota, sem conta e sem custo (o Space gratuito tem cota diária de GPU).
Fluxo = modelo oficial do Comfy-Org (3d_hunyuan3d_multiview_to_model_turbo.json), só com a vista de frente.
A imagem é preparada como o Space fazia: recorte pela transparência, centralizada num quadrado BRANCO com margem.
A malha sai no modo "basic" (cubinhos de voxel, fechada) e é refeita por tools/remalhar-voxel.py — o "surface net" do
ComfyUI deixa barbatanas internas que travam a simplificação.
Uso:  python -I tools/hunyuan3d-local.py <imagem.png> <saida-bruto.glb> [--semente N]
Precisa do ComfyUI rodando em 127.0.0.1:8188 (tools/gerar-monstros3d.ps1 -Local liga e desliga sozinho) e do
checkpoint models/checkpoints/hunyuan3d-dit-v2-mv-turbo_fp16.safetensors (Comfy-Org/hunyuan3D_2.0_repackaged).
"""
import importlib.util, json, os, sys, time, urllib.request
from PIL import Image

COMFY = 'C:/Users/perse/IA/comfyui/ComfyUI_windows_portable/ComfyUI'
URL = 'http://127.0.0.1:8188'
img, saida = sys.argv[1], sys.argv[2]
semente = int(sys.argv[sys.argv.index('--semente') + 1]) if '--semente' in sys.argv else 1234

im = Image.open(img).convert('RGBA')
im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox())
lado = int(max(im.size) / .85)
fundo = Image.new('RGBA', (lado, lado), (255, 255, 255, 255))
fundo.alpha_composite(im, ((lado - im.width) // 2, (lado - im.height) // 2))
nome = 'kleos_' + os.path.splitext(os.path.basename(img))[0] + '.png'
fundo.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(COMFY, 'input', nome))

pref = 'mesh/kleos_' + os.path.splitext(os.path.basename(img))[0]
P = {
    '54': {'class_type': 'ImageOnlyCheckpointLoader', 'inputs': {'ckpt_name': 'hunyuan3d-dit-v2-mv-turbo_fp16.safetensors'}},
    '70': {'class_type': 'ModelSamplingAuraFlow', 'inputs': {'model': ['54', 0], 'shift': 1.0}},
    '56': {'class_type': 'LoadImage', 'inputs': {'image': nome}},
    '51': {'class_type': 'CLIPVisionEncode', 'inputs': {'clip_vision': ['54', 1], 'image': ['56', 0], 'crop': 'none'}},
    '65': {'class_type': 'Hunyuan3Dv2ConditioningMultiView', 'inputs': {'front': ['51', 0]}},
    '78': {'class_type': 'FluxGuidance', 'inputs': {'conditioning': ['65', 0], 'guidance': 3.5}},
    '66': {'class_type': 'EmptyLatentHunyuan3Dv2', 'inputs': {'resolution': 3072, 'batch_size': 1}},
    '3': {'class_type': 'KSampler', 'inputs': {'model': ['70', 0], 'positive': ['78', 0], 'negative': ['65', 1], 'latent_image': ['66', 0],
                                                'seed': semente, 'steps': 20, 'cfg': 4.0, 'sampler_name': 'euler', 'scheduler': 'normal', 'denoise': 1.0}},
    '61': {'class_type': 'VAEDecodeHunyuan3D', 'inputs': {'samples': ['3', 0], 'vae': ['54', 2], 'num_chunks': 8000, 'octree_resolution': 256}},
    '83': {'class_type': 'VoxelToMesh', 'inputs': {'voxel': ['61', 0], 'algorithm': 'basic', 'threshold': 0.6}},
    '67': {'class_type': 'SaveGLB', 'inputs': {'mesh': ['83', 0], 'filename_prefix': pref}},
}


def pedir(caminho, dados=None):
    req = urllib.request.Request(URL + caminho, data=json.dumps(dados).encode() if dados is not None else None, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())


t0 = time.time()
pid = pedir('/prompt', {'prompt': P})['prompt_id']
while True:
    time.sleep(2)
    h = pedir('/history/' + pid).get(pid)
    if h and h.get('status', {}).get('completed') is not None or (h and h.get('outputs')):
        break
    if time.time() - t0 > 1800:
        sys.exit('tempo esgotado')
st = h.get('status', {})
if st.get('status_str') == 'error':
    sys.exit('erro no ComfyUI: ' + json.dumps(st.get('messages', [])[-1:])[:800])


def achar(o):
    if isinstance(o, dict):
        if str(o.get('filename', '')).endswith('.glb'):
            return o
        for v in o.values():
            r = achar(v)
            if r: return r
    if isinstance(o, list):
        for v in o:
            r = achar(v)
            if r: return r
    return None


f = achar(h.get('outputs', {}))
if not f:
    sys.exit('sem GLB na saída: ' + json.dumps(h.get('outputs', {}))[:600])
orig = os.path.join(COMFY, 'output', f.get('subfolder', ''), f['filename'])
os.makedirs(os.path.dirname(os.path.abspath(saida)), exist_ok=True)
sp = importlib.util.spec_from_file_location('remalhar', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'remalhar-voxel.py'))
rv = importlib.util.module_from_spec(sp); sp.loader.exec_module(rv)
V, Fc, info = rv.remalhar(*rv.ler_glb(orig))
rv.gravar_glb(saida, V, Fc)
print('forma local: %s (%d KB, %.0f s) %s' % (saida, os.path.getsize(saida) // 1024, time.time() - t0, info))
