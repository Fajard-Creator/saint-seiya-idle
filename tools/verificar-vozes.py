"""Escuta as tomadas geradas por tools/vozes-local.py com o Whisper (modelo aberto, roda na placa) e
escolhe, para cada herói, a tomada que pronunciou o nome do especial corretamente (maior semelhança com o
texto pedido; desempate pela duração mais natural). Copia a escolhida para assets/gerados/vozes/<heroi>-especial.wav
e grava um relatório em assets/gerados/vozes/tomadas/relatorio.json.
Uso: python tools/verificar-vozes.py [--so zeus,poseidon]
"""
import argparse, difflib, json, os, re, shutil
import torch, soundfile as sf, numpy as np
from transformers import pipeline

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(); ap.add_argument('--so', default=''); a = ap.parse_args()
so = [s for s in a.so.split(',') if s]
V = json.load(open(os.path.join(raiz, 'tools', 'vozes.json'), encoding='utf-8')); V.pop('_grito'); V.pop('_nota', None)
pasta = os.path.join(raiz, 'assets', 'gerados', 'vozes'); tom = os.path.join(pasta, 'tomadas')
asr = pipeline('automatic-speech-recognition', model='openai/whisper-large-v3-turbo', torch_dtype=torch.float16, device='cuda:0')
norm = lambda s: re.sub(r'[^a-z ]', '', s.lower()).split()
rel = json.load(open(os.path.join(tom, 'relatorio.json'), encoding='utf-8')) if os.path.exists(os.path.join(tom, 'relatorio.json')) else {}
for heroi, (fala, _) in V.items():
    if so and heroi not in so: continue
    cands = sorted(f for f in os.listdir(tom) if re.fullmatch(re.escape(heroi) + r'-\d+\.wav', f))
    if not cands: continue
    notas = []
    for f in cands:
        x, sr = sf.read(os.path.join(tom, f), dtype='float32')
        if x.ndim > 1: x = x.mean(1)
        txt = asr({'raw': x, 'sampling_rate': sr}, generate_kwargs={'language': 'english', 'task': 'transcribe'})['text'].strip()
        sim = difflib.SequenceMatcher(None, norm(fala), norm(txt)).ratio()
        dur = len(x) / sr; pico = float(np.abs(x).max())
        alvo = 0.42 * len(fala.split()) + 0.6   # duração "natural" aproximada de um grito curto
        nota = sim - 0.04 * abs(dur - alvo) - (0.3 if pico < 0.05 else 0)
        notas.append({'arquivo': f, 'ouvido': txt, 'semelhanca': round(sim, 3), 'duracao': round(dur, 2), 'nota': round(nota, 3)})
        print(f'{f}: "{txt}" sim={sim:.2f} dur={dur:.1f}s', flush=True)
    melhor = max(notas, key=lambda n: n['nota'])
    shutil.copyfile(os.path.join(tom, melhor['arquivo']), os.path.join(pasta, f'{heroi}-especial.wav'))
    rel[heroi] = {'fala': fala, 'escolhida': melhor['arquivo'], 'tomadas': notas}
    print(f'>> {heroi}: {melhor["arquivo"]} ("{melhor["ouvido"]}")' + ('' if melhor['semelhanca'] >= .85 else '  !! REVISAR'), flush=True)
json.dump(rel, open(os.path.join(tom, 'relatorio.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('fim', flush=True)
