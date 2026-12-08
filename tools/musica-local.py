"""v0.21.1: gera uma faixa de MÚSICA instrumental com o ACE-Step 1.5 (turbo) no ComfyUI LOCAL: roda na placa de vídeo
da máquina, sem conta, sem cota e sem custo. Modelo com licença MIT (ACE Studio + StepFun), checkpoint oficial do
Comfy-Org: models/checkpoints/ace_step_1.5_turbo_aio.safetensors (Comfy-Org/ace_step_1.5_ComfyUI_files).
Fluxo = modelo oficial do Comfy-Org (audio_ace_step_1_5_checkpoint.json): 8 passos, euler/simple, cfg 1, shift 3.
A letra é "[Instrumental]" (sem voz cantada); o clima vem só das etiquetas de estilo, descritas com palavras genéricas
(instrumentos, andamento, sensação), nunca com nome de jogo, filme ou compositor.
Uso:  python -I tools/musica-local.py <saida.flac> --tags "..." [--bpm 90] [--tom "D minor"] [--dur 120] [--semente 7]
Precisa do ComfyUI rodando em 127.0.0.1:8188 (tools/gerar-trilhas.ps1 liga e desliga sozinho).
"""
import json, os, shutil, sys, time, urllib.request

COMFY = 'C:/Users/perse/IA/comfyui/ComfyUI_windows_portable/ComfyUI'
URL = 'http://127.0.0.1:8188'

def arg(n, padrao=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else padrao

saida = sys.argv[1]
tags, bpm, tom = arg('--tags'), int(arg('--bpm', 90)), arg('--tom', 'D minor')
dur, semente = float(arg('--dur', 120)), int(arg('--semente', 7))
if not tags: sys.exit('faltou --tags')
prefixo = 'kleos-trilhas/' + os.path.splitext(os.path.basename(saida))[0]

P = {
    '97': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': 'ace_step_1.5_turbo_aio.safetensors'}},
    '78': {'class_type': 'ModelSamplingAuraFlow', 'inputs': {'model': ['97', 0], 'shift': 3}},
    '94': {'class_type': 'TextEncodeAceStepAudio1.5', 'inputs': {
        'clip': ['97', 1], 'tags': tags, 'lyrics': '[Instrumental]', 'seed': semente, 'bpm': bpm, 'duration': dur,
        'timesignature': '4', 'language': 'en', 'keyscale': tom, 'generate_audio_codes': True,
        'cfg_scale': 2.0, 'temperature': 0.85, 'top_p': 0.9, 'top_k': 0, 'min_p': 0.0}},
    '47': {'class_type': 'ConditioningZeroOut', 'inputs': {'conditioning': ['94', 0]}},
    '98': {'class_type': 'EmptyAceStep1.5LatentAudio', 'inputs': {'seconds': dur, 'batch_size': 1}},
    '3': {'class_type': 'KSampler', 'inputs': {'model': ['78', 0], 'positive': ['94', 0], 'negative': ['47', 0], 'latent_image': ['98', 0],
          'seed': semente, 'steps': 8, 'cfg': 1, 'sampler_name': 'euler', 'scheduler': 'simple', 'denoise': 1}},
    '18': {'class_type': 'VAEDecodeAudio', 'inputs': {'samples': ['3', 0], 'vae': ['97', 2]}},
    '106': {'class_type': 'SaveAudio', 'inputs': {'audio': ['18', 0], 'filename_prefix': prefixo}},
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
    if h and (h.get('status', {}).get('completed') is not None or h.get('outputs')):
        break
    if time.time() - t0 > 1800:
        sys.exit('tempo esgotado')
st = h.get('status', {})
if st.get('status_str') == 'error':
    sys.exit('erro no ComfyUI: ' + json.dumps(st.get('messages', [])[-1:])[:800])
arqs = [a for o in h.get('outputs', {}).values() for a in o.get('audio', [])]
if not arqs:
    sys.exit('sem áudio na saída: ' + json.dumps(h.get('outputs', {}))[:600])
a = arqs[0]
orig = os.path.join(COMFY, 'output', a.get('subfolder', ''), a['filename'])
os.makedirs(os.path.dirname(os.path.abspath(saida)), exist_ok=True)
shutil.copyfile(orig, saida)
print('faixa pronta em %.0f s: %s' % (time.time() - t0, saida))
