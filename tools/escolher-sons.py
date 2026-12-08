"""v0.21.2: "escuta" as tentativas de cada efeito (tools/sons-local.py) com o CLAP (laion/clap-htsat-unfused, Apache-2.0,
roda na placa) e fica com as MELHORES: maior semelhança entre o som e a descrição pedida em tools/sons.json.
Antes de comparar, cada tentativa é RECORTADA no som de verdade: começa no ataque (30 dB abaixo do pico) e
termina quando o som decai (45 dB abaixo do pico) ou na duração máxima da chave, com saída suave. Pico em -1 dBFS.
Uso (no ambiente C:\\Users\\perse\\IA\\tts\\venv):  python tools/escolher-sons.py [--so ar-espada] [--fica 2]
Saída: assets/gerados/sons/escolhidos/<chave>-<v>.flac (48 kHz mono; .flac fica fora do envio ao GitHub) e assets/gerados/sons/escolhidos/relatorio.json
"""
import argparse, glob, json, os
import numpy as np, soundfile as sf, torch
from transformers import ClapModel, ClapProcessor

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(); ap.add_argument('--so', default=''); ap.add_argument('--fica', type=int, default=2); a = ap.parse_args()
so = [s for s in a.so.split(',') if s]
L = json.load(open(os.path.join(raiz, 'tools', 'sons.json'), encoding='utf-8')); L.pop('_estilo'); L.pop('_nota', None)
brutos = os.path.join(raiz, 'assets', 'gerados', 'sons', 'brutos')
saida = os.path.join(raiz, 'assets', 'gerados', 'sons', 'escolhidos'); os.makedirs(saida, exist_ok=True)
SR = 48000

def ler(f):
    x, sr = sf.read(f, dtype='float32', always_2d=True); x = x.mean(1)
    if sr != SR:
        t = np.arange(int(len(x) * SR / sr)) * sr / SR
        x = np.interp(t, np.arange(len(x)), x).astype(np.float32)
    return x

def recortar(x, maximo):
    J = int(.005 * SR); n = len(x) // J
    if n < 4: return None
    env = np.sqrt((x[:n * J].reshape(n, J) ** 2).mean(1) + 1e-12)
    p = env.max()
    if p < 1e-3: return None                                    # tentativa muda
    vivo = np.where(env > p * 10 ** (-30 / 20))[0]
    i0 = max(0, vivo[0] - 1) * J
    ip = int(env.argmax())
    cauda = np.where(env[ip:] > p * 10 ** (-45 / 20))[0]
    i1 = (ip + (cauda[-1] if len(cauda) else 0) + 2) * J
    i1 = min(i1, i0 + int(maximo * SR), len(x))
    y = x[i0:i1].copy()
    if len(y) < int(.06 * SR): return None
    fi = int(.002 * SR); y[:fi] *= np.linspace(0, 1, fi)
    fo = max(int(.03 * SR), int(len(y) * .25)); y[-fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
    y *= 10 ** (-1 / 20) / (np.abs(y).max() + 1e-9)
    return y

dev = 'cuda' if torch.cuda.is_available() else 'cpu'
modelo = ClapModel.from_pretrained('laion/clap-htsat-unfused').to(dev).eval()
proc = ClapProcessor.from_pretrained('laion/clap-htsat-unfused')
rel = {}
for k, (desc, _seg, maximo) in L.items():
    if so and k not in so: continue
    cands = []
    for f in sorted(glob.glob(os.path.join(brutos, k + '-*.flac'))):
        y = recortar(ler(f), maximo)
        if y is not None: cands.append((os.path.basename(f), y))
    if not cands: print('SEM CANDIDATO', k); continue
    with torch.no_grad():
        ti = proc(text=[desc], return_tensors='pt', padding=True).to(dev)
        te = modelo.get_text_features(**ti); te = te / te.norm(dim=-1, keepdim=True)
        ai = proc(audios=[c[1] for c in cands], sampling_rate=SR, return_tensors='pt').to(dev)
        ae = modelo.get_audio_features(**ai); ae = ae / ae.norm(dim=-1, keepdim=True)
        nota = (ae @ te.T).squeeze(-1).cpu().numpy()
    ordem = np.argsort(-nota)
    for f in glob.glob(os.path.join(saida, k + '-*.*')): os.remove(f)
    rel[k] = []
    for v, i in enumerate(ordem[:a.fica]):
        sf.write(os.path.join(saida, '%s-%d.flac' % (k, v + 1)), cands[i][1], SR, subtype='PCM_16')
    for i in ordem:
        rel[k].append({'tentativa': cands[i][0], 'clap': round(float(nota[i]), 3), 'seg': round(len(cands[i][1]) / SR, 2), 'fica': bool(i in ordem[:a.fica])})
    print('%-18s %s' % (k, '  '.join('%s=%.2f%s' % (r['tentativa'].split('-')[-1][:-5], r['clap'], '*' if r['fica'] else '') for r in rel[k])), flush=True)
arq = os.path.join(saida, 'relatorio.json')
velho = json.load(open(arq, encoding='utf-8')) if os.path.exists(arq) else {}
velho.update(rel); json.dump(velho, open(arq, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('fim')
