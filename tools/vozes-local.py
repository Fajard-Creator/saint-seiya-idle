"""Gera as falas do especial de cada herói NA PLACA DO USUÁRIO (sem cota), com o Qwen3-TTS
(modelo aberto, Apache-2.0; voz desenhada por descrição, sem imitar pessoa real).
Gera VÁRIAS TOMADAS por herói (sementes diferentes); depois tools/verificar-vozes.py escuta cada uma
com o Whisper e escolhe a que pronunciou o nome certo.
Uso (no ambiente C:\\Users\\perse\\IA\\tts\\venv):
    python tools/vozes-local.py [--so zeus,poseidon] [--tomadas 3] [--idioma English] [--refazer]
Saída: assets/gerados/vozes/tomadas/<heroi>-<n>.wav
"""
import argparse, json, os, time
import torch, soundfile as sf
from qwen_tts import Qwen3TTSModel

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('--so', default=''); ap.add_argument('--refazer', action='store_true')
ap.add_argument('--tomadas', type=int, default=3); ap.add_argument('--idioma', default='English')
a = ap.parse_args()
V = json.load(open(os.path.join(raiz, 'tools', 'vozes.json'), encoding='utf-8'))
grito = V.pop('_grito'); V.pop('_nota', None)
so = [s for s in a.so.split(',') if s]
saida = os.path.join(raiz, 'assets', 'gerados', 'vozes', 'tomadas'); os.makedirs(saida, exist_ok=True)
t0 = time.time()
modelo = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign', device_map='cuda:0', dtype=torch.bfloat16)
print(f'modelo carregado em {time.time() - t0:.0f}s', flush=True)
SEMENTES = [7, 21, 42, 99, 1234, 2026]
for heroi, (fala, desc) in V.items():
    if so and heroi not in so: continue
    for n in range(a.tomadas):
        dest = os.path.join(saida, f'{heroi}-{n + 1}.wav')
        if os.path.exists(dest) and not a.refazer: continue
        torch.manual_seed(SEMENTES[n % len(SEMENTES)])
        t = time.time()
        wavs, sr = modelo.generate_voice_design(text=fala, language=a.idioma, instruct=desc + grito)
        sf.write(dest, wavs[0], sr)
        print(f'OK {heroi}-{n + 1} ({len(wavs[0]) / sr:.1f}s de audio, {time.time() - t:.0f}s)', flush=True)
print('fim', flush=True)
