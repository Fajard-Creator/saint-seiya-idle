"""Imagem para imagem com o Wan 2.2 TI2V 5B no ComfyUI local (grátis, na GPU do usuário).
Repinta o atlas do Hipérion com o tema de outro titã, mantendo o encaixe (cabeça em cima, tronco embaixo).
Uso: python -I titas-i2i.py <entrada.png em ComfyUI/input> <prompt.txt> <prefixo_saida> [denoise semente lado passos]
Se existir <prompt>.neg.txt ao lado, ele vira o prompt negativo."""
import json, sys, time, os, urllib.request

RAIZ = r'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable\ComfyUI'
URL = 'http://127.0.0.1:8188'
NEG = ('cartoon, childish, chibi, toy, plastic, lowres, blurry, deformed, text, watermark, signature, logo, '
       'background scenery, landscape, frame, border, insect, bug, multiple characters')


def post(c, d):
    r = urllib.request.Request(URL + c, data=json.dumps(d).encode('utf-8'), headers={'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r))


def get(c):
    return json.load(urllib.request.urlopen(URL + c))


def main():
    entrada, ptxt, prefixo = sys.argv[1], sys.argv[2], sys.argv[3]
    extra = sys.argv[4:8]
    denoise = float(extra[0]) if len(extra) > 0 else .62
    semente = int(extra[1]) if len(extra) > 1 else 7
    lado = int(extra[2]) if len(extra) > 2 else 1024
    passos = int(extra[3]) if len(extra) > 3 else 30
    pos = open(ptxt, encoding='utf-8').read().strip()
    neg = NEG
    ex = os.path.splitext(ptxt)[0] + '.neg.txt'
    if os.path.exists(ex):
        neg = open(ex, encoding='utf-8').read().strip()
    g = {
        '37': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'wan2.2_ti2v_5B_fp16.safetensors', 'weight_dtype': 'default'}},
        '38': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'umt5_xxl_fp8_e4m3fn_scaled.safetensors', 'type': 'wan', 'device': 'default'}},
        '39': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'wan2.2_vae.safetensors'}},
        '48': {'class_type': 'ModelSamplingSD3', 'inputs': {'model': ['37', 0], 'shift': 3}},
        '6': {'class_type': 'CLIPTextEncode', 'inputs': {'text': pos, 'clip': ['38', 0]}},
        '7': {'class_type': 'CLIPTextEncode', 'inputs': {'text': neg, 'clip': ['38', 0]}},
        '10': {'class_type': 'LoadImage', 'inputs': {'image': entrada}},
        '11': {'class_type': 'ImageScale', 'inputs': {'image': ['10', 0], 'upscale_method': 'lanczos', 'width': lado, 'height': lado, 'crop': 'disabled'}},
        '12': {'class_type': 'VAEEncode', 'inputs': {'pixels': ['11', 0], 'vae': ['39', 0]}},
        '3': {'class_type': 'KSampler', 'inputs': {'model': ['48', 0], 'seed': semente, 'steps': passos, 'cfg': 5, 'sampler_name': 'uni_pc',
                                                   'scheduler': 'simple', 'positive': ['6', 0], 'negative': ['7', 0], 'latent_image': ['12', 0], 'denoise': denoise}},
        '8': {'class_type': 'VAEDecode', 'inputs': {'samples': ['3', 0], 'vae': ['39', 0]}},
        '9': {'class_type': 'SaveImage', 'inputs': {'images': ['8', 0], 'filename_prefix': prefixo}},
    }
    t0 = time.time()
    pid = post('/prompt', {'prompt': g})['prompt_id']
    while True:
        time.sleep(3)
        hist = get('/history/' + pid)
        if pid in hist:
            st = hist[pid].get('status', {})
            if st.get('status_str') == 'error':
                print('ERRO', json.dumps(st)[:2000]); sys.exit(1)
            outs = hist[pid].get('outputs', {}).get('9', {}).get('images', [])
            if outs:
                print('pronto em %.0f s' % (time.time() - t0))
                for o in outs:
                    print(os.path.join(RAIZ, 'output', o.get('subfolder', ''), o['filename']))
                return


if __name__ == '__main__':
    main()
