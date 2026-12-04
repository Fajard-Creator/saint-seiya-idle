"""Gera um clipe curto com o Wan 2.2 TI2V 5B no ComfyUI local (http://127.0.0.1:8188).
Uso: python -I vivo_gerar.py <imagem.png> <prefixo_saida> <arquivo_prompt.txt> [largura altura quadros semente passos]
Se existir <arquivo_prompt>.neg.txt ao lado, o texto dele é somado ao prompt negativo padrão do modelo.
Salva os quadros PNG em ComfyUI/output/<prefixo>_*.png e imprime a lista.
Tudo local e gratuito; nenhum dado sai da máquina."""
import json, sys, time, shutil, os, urllib.request

RAIZ = r'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable\ComfyUI'
URL = 'http://127.0.0.1:8188'
FLUXO = r'C:\Users\perse\IA\comfyui\fluxos\video_wan2_2_5B_ti2v.json'


def neg_padrao():
    d = json.load(open(FLUXO, encoding='utf-8'))
    for n in d['nodes']:
        if n['id'] == 7:
            return n['widgets_values'][0]
    return ''


def post(caminho, dados):
    r = urllib.request.Request(URL + caminho, data=json.dumps(dados).encode('utf-8'), headers={'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r))


def get(caminho):
    return json.load(urllib.request.urlopen(URL + caminho))


def main():
    img, prefixo, ptxt = sys.argv[1], sys.argv[2], sys.argv[3]
    w, h, n, semente, passos = (list(map(int, sys.argv[4:9])) + [512, 768, 49, 7, 20][len(sys.argv[4:9]):])
    nome = os.path.basename(img)
    shutil.copy(img, os.path.join(RAIZ, 'input', nome))
    pos = open(ptxt, encoding='utf-8').read().strip()
    neg = neg_padrao()
    extra = os.path.splitext(ptxt)[0] + '.neg.txt'
    if os.path.exists(extra):
        neg = open(extra, encoding='utf-8').read().strip() + ', ' + neg
    g = {
        '37': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'wan2.2_ti2v_5B_fp16.safetensors', 'weight_dtype': 'default'}},
        '38': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'umt5_xxl_fp8_e4m3fn_scaled.safetensors', 'type': 'wan', 'device': 'default'}},
        '39': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'wan2.2_vae.safetensors'}},
        '48': {'class_type': 'ModelSamplingSD3', 'inputs': {'model': ['37', 0], 'shift': 8}},
        '6': {'class_type': 'CLIPTextEncode', 'inputs': {'text': pos, 'clip': ['38', 0]}},
        '7': {'class_type': 'CLIPTextEncode', 'inputs': {'text': neg, 'clip': ['38', 0]}},
        '56': {'class_type': 'LoadImage', 'inputs': {'image': nome}},
        '55': {'class_type': 'Wan22ImageToVideoLatent', 'inputs': {'vae': ['39', 0], 'width': w, 'height': h, 'length': n, 'batch_size': 1, 'start_image': ['56', 0]}},
        '3': {'class_type': 'KSampler', 'inputs': {'model': ['48', 0], 'seed': semente, 'steps': passos, 'cfg': 5, 'sampler_name': 'uni_pc', 'scheduler': 'simple',
                                                   'positive': ['6', 0], 'negative': ['7', 0], 'latent_image': ['55', 0], 'denoise': 1}},
        '8': {'class_type': 'VAEDecode', 'inputs': {'samples': ['3', 0], 'vae': ['39', 0]}},
        '9': {'class_type': 'SaveImage', 'inputs': {'images': ['8', 0], 'filename_prefix': prefixo}},
    }
    t0 = time.time()
    pid = post('/prompt', {'prompt': g})['prompt_id']
    print('enviado', pid, flush=True)
    while True:
        time.sleep(5)
        hist = get('/history/' + pid)
        if pid in hist:
            st = hist[pid].get('status', {})
            if st.get('status_str') == 'error':
                print('ERRO', json.dumps(st)[:2000]); sys.exit(1)
            outs = hist[pid].get('outputs', {}).get('9', {}).get('images', [])
            if outs:
                print('pronto em %.0f s, %d quadros' % (time.time() - t0, len(outs)))
                for o in outs:
                    print(os.path.join(RAIZ, 'output', o.get('subfolder', ''), o['filename']))
                return


if __name__ == '__main__':
    main()
