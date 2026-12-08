"""v0.21.2: gera os EFEITOS SONOROS dos ataques com o Stable Audio 3 Small SFX no ComfyUI LOCAL (placa de vídeo da
máquina, sem conta, sem cota, sem custo). Licença do modelo: Stability AI Community License (grátis abaixo de
US$ 1 milhão de faturamento anual; o som gerado pertence ao jogo). Arquivos do Comfy-Org/stable-audio-3:
  models/checkpoints/stable_audio_3_small_sfx.safetensors e models/text_encoders/t5gemma_b_b_ul2.safetensors
Lista de sons e descrições: tools/sons.json. Gera N tentativas de cada (lote no mesmo pedido); depois
tools/escolher-sons.py escuta com o CLAP e fica com as melhores.
Uso:  python -I tools/sons-local.py [--so ar-espada,el-fogo] [--n 3] [--semente 11] [--refazer]
Saída: assets/gerados/sons/brutos/<chave>-<i>.flac
"""
import json, os, shutil, subprocess, sys, time, urllib.request

COMFY_DIR = 'C:/Users/perse/IA/comfyui/ComfyUI_windows_portable'
COMFY = COMFY_DIR + '/ComfyUI'
URL = 'http://127.0.0.1:8188'
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def arg(n, padrao=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else padrao

so = [s for s in (arg('--so', '') or '').split(',') if s]
N, semente0, refazer = int(arg('--n', 3)), int(arg('--semente', 11)), '--refazer' in sys.argv
L = json.load(open(os.path.join(raiz, 'tools', 'sons.json'), encoding='utf-8'))
estilo = L.pop('_estilo'); L.pop('_nota', None)
saida = os.path.join(raiz, 'assets', 'gerados', 'sons', 'brutos'); os.makedirs(saida, exist_ok=True)

def pedir(caminho, dados=None, tempo=60):
    req = urllib.request.Request(URL + caminho, data=json.dumps(dados).encode() if dados is not None else None, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=tempo) as r:
        return json.loads(r.read().decode())

def no_ar():
    try: pedir('/system_stats', tempo=3); return True
    except Exception: return False

def fluxo(texto, seg, semente, prefixo):
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': 'stable_audio_3_small_sfx.safetensors'}},
        '2': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 't5gemma_b_b_ul2.safetensors', 'type': 'stable_audio'}},
        '3': {'class_type': 'CLIPTextEncode', 'inputs': {'text': texto, 'clip': ['2', 0]}},
        '4': {'class_type': 'ConditioningZeroOut', 'inputs': {'conditioning': ['3', 0]}},
        '5': {'class_type': 'ConditioningStableAudio', 'inputs': {'positive': ['3', 0], 'negative': ['4', 0], 'seconds_start': 0.0, 'seconds_total': float(seg)}},
        '6': {'class_type': 'EmptyLatentAudio', 'inputs': {'seconds': float(seg), 'batch_size': N}},
        '7': {'class_type': 'KSampler', 'inputs': {'model': ['1', 0], 'positive': ['5', 0], 'negative': ['5', 1], 'latent_image': ['6', 0],
              'seed': semente, 'steps': 8, 'cfg': 1.0, 'sampler_name': 'euler_ancestral', 'scheduler': 'simple', 'denoise': 1.0}},
        '8': {'class_type': 'VAEDecodeAudio', 'inputs': {'samples': ['7', 0], 'vae': ['1', 2]}},
        '9': {'class_type': 'SaveAudio', 'inputs': {'audio': ['8', 0], 'filename_prefix': prefixo}},
    }

ligou = None
if not no_ar():
    print('ligando o ComfyUI local...', flush=True)
    ligou = subprocess.Popen([COMFY_DIR + '/python_embeded/python.exe', '-s', 'ComfyUI/main.py', '--windows-standalone-build',
                              '--listen', '127.0.0.1', '--port', '8188', '--disable-auto-launch'], cwd=COMFY_DIR,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000)
    for _ in range(120):
        if no_ar(): break
        time.sleep(2)
    if not no_ar(): sys.exit('o ComfyUI não respondeu')
try:
    t0 = time.time(); fila = {}
    for i, (k, (desc, seg, _mx)) in enumerate(L.items()):
        if so and k not in so: continue
        if not refazer and all(os.path.exists(os.path.join(saida, '%s-%d.flac' % (k, j + 1))) for j in range(N)): continue
        pid = pedir('/prompt', {'prompt': fluxo(desc + ', ' + estilo, seg, semente0 + i * 101, 'kleos-sons/' + k)})['prompt_id']
        fila[pid] = k
    print('%d pedidos na fila' % len(fila), flush=True)
    feitos = 0
    while fila:
        time.sleep(1.5)
        for pid in list(fila):
            h = pedir('/history/' + pid).get(pid)
            if not h or (h.get('status', {}).get('completed') is None and not h.get('outputs')): continue
            k = fila.pop(pid)
            if h.get('status', {}).get('status_str') == 'error':
                print('ERRO', k, json.dumps(h['status'].get('messages', [])[-1:])[:600], flush=True); continue
            arqs = [a for o in h.get('outputs', {}).values() for a in o.get('audio', [])]
            for j, a in enumerate(arqs[:N]):
                shutil.copyfile(os.path.join(COMFY, 'output', a.get('subfolder', ''), a['filename']), os.path.join(saida, '%s-%d.flac' % (k, j + 1)))
            feitos += 1
            print('ok %-18s (%d arquivos) %.0f s' % (k, len(arqs), time.time() - t0), flush=True)
        if time.time() - t0 > 3600: sys.exit('tempo esgotado')
    print('fim: %d sons em %.0f s' % (feitos, time.time() - t0))
finally:
    if ligou: ligou.kill(); print('ComfyUI local desligado')
