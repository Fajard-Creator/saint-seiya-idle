"""v0.21.2: empacota os efeitos escolhidos (tools/escolher-sons.py) em js/data/sons-embutidos.js.
Cada variante: volume igualado POR CATEGORIA (pelo trecho de 80 ms mais forte; pico no máximo -1 dBFS),
48 kHz mono, Opus em WebM (o mesmo formato das vozes) em base64. O jogo carrega o arquivo só quando o som
liga (não pesa na abertura) e decodifica só os sons dos personagens que estão na luta.
Uso (Python do ComfyUI, tem PyAV):  python -I tools/juntar-sons.py [--kbps 40]
"""
import glob, io, json, os, sys, base64
import numpy as np, av

raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kbps = int(sys.argv[sys.argv.index('--kbps') + 1]) if '--kbps' in sys.argv else 40
L = json.load(open(os.path.join(raiz, 'tools', 'sons.json'), encoding='utf-8'))
esc = os.path.join(raiz, 'assets', 'gerados', 'sons', 'escolhidos')
SR = 48000
# nível de cada categoria (dBFS no trecho de 80 ms mais forte); o jogo ainda ajusta o ganho de cada uso
ALVO = {'ar': -16, 'acerto': -11, 'el': -14, 'ass': -14, 'grito': -13, 'morte': -12, 'esp': -11, 'inv': -12}

def forte(x):
    J = int(.08 * SR); h = J // 4
    if len(x) <= J: return np.sqrt((x ** 2).mean() + 1e-12)
    return max(np.sqrt((x[i:i + J] ** 2).mean() + 1e-12) for i in range(0, len(x) - J, h))

def ler(f):
    """FLAC 16 bits mono (como escolher-sons.py grava) -> float32"""
    c = av.open(f); sr = c.streams.audio[0].rate
    b = [fr.to_ndarray().reshape(-1).astype(np.float32) / 32768 for fr in c.decode(audio=0)]
    c.close(); return np.concatenate(b), sr

def opus(x):
    buf = io.BytesIO()
    c = av.open(buf, 'w', format='webm')
    s = c.add_stream('libopus', rate=SR); s.bit_rate = kbps * 1000; s.layout = 'mono'
    q = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    for i in range(0, len(q), 960):
        bloco = q[i:i + 960]
        if len(bloco) < 960: bloco = np.pad(bloco, (0, 960 - len(bloco)))
        f = av.AudioFrame.from_ndarray(bloco[None, :], format='s16', layout='mono'); f.sample_rate = SR; f.pts = i
        for p in s.encode(f): c.mux(p)
    for p in s.encode(None): c.mux(p)
    c.close()
    return buf.getvalue()

saida, total, n = {}, 0, 0
for k in L:
    if k.startswith('_'): continue
    cat = k.split('-')[0]; vs = []
    for f in sorted(glob.glob(os.path.join(esc, k + '-*.flac'))):
        x, sr = ler(f); assert sr == SR, (f, sr)
        g = 10 ** (ALVO[cat] / 20) / forte(x)
        g = min(g, 10 ** (-1 / 20) / (np.abs(x).max() + 1e-9))
        b = opus(x * g); total += len(b); n += 1
        vs.append('data:audio/webm;base64,' + base64.b64encode(b).decode())
    if vs: saida[k] = vs
    else: print('FALTA', k)
# Hidra de Lerna. Rugido original criado com fal e ElevenLabs Sound Effects v3.
# As duas mixagens em MP3 mono também funcionam onde o WebM não é decodificado.
saida['grito-hidra'] = []
for variante in (1, 2):
    with open(os.path.join(raiz, 'tools', 'audio', f'hidra-{variante}.mp3'), 'rb') as clip:
        dados = clip.read()
    saida['grito-hidra'].append('data:audio/mpeg;base64,' + base64.b64encode(dados).decode())
    total += len(dados)
    n += 1
linhas = ['/* GERADO por tools/juntar-sons.py - nao editar a mao.',
          '   Efeitos GRAVADOS dos ataques (Stable Audio 3 Small SFX local; escolhidos pelo CLAP; Opus %d kbps). Provisorios. */' % kbps,
          'var SONS_GRAV = {']
linhas += ["  '%s':[%s]," % (k, ','.join("'%s'" % v for v in vs)) for k, vs in saida.items()]
linhas.append('};')
arq = os.path.join(raiz, 'js', 'data', 'sons-embutidos.js')
open(arq, 'w', encoding='utf-8', newline='\n').write('\n'.join(linhas) + '\n')
print('gerado: js/data/sons-embutidos.js  %d sons, %d variantes, audio %d KB, arquivo %d KB' % (len(saida), n, total // 1024, os.path.getsize(arq) // 1024))
