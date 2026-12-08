"""v0.21.1: prepara uma faixa bruta do ACE-Step (tools/gerar-trilhas.ps1) para o jogo.
- corta o silêncio do começo e o rabo quase mudo do fim;
- nivela o volume (RMS alvo, pico abaixo de -1 dBFS): todas as trilhas tocam no mesmo nível, abaixo dos efeitos;
- fade-out curto no fim (o jogo cruza o fim com o começo em ~5 s, então o laço não tem emenda; js/core/trilhas.js);
- grava MP3 estéreo 44,1 kHz (toca em qualquer navegador, inclusive iPhone) e uma imagem do envelope para conferir.
Uso:  python -I tools/laco-trilha.py <bruta.flac> <saida.mp3> [--kbps 112] [--rms -19] [--png envelope.png]
"""
import sys
import av
import numpy as np

def arg(n, padrao=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else padrao

ent, sai = sys.argv[1], sys.argv[2]
kbps, alvo_db = int(arg('--kbps', 112)), float(arg('--rms', -19))
SR = 44100

# ---- lê (qualquer formato) e reamostra para 44,1 kHz estéreo float ----
c = av.open(ent); rs = av.AudioResampler(format='fltp', layout='stereo', rate=SR); blocos = []
for fr in c.decode(audio=0):
    for f2 in rs.resample(fr): blocos.append(f2.to_ndarray())
for f2 in rs.resample(None): blocos.append(f2.to_ndarray())
c.close()
a = np.concatenate(blocos, axis=1).astype(np.float64)          # (2, N)

# ---- envelope RMS em janelas de 0,25 s ----
J = SR // 4
n = a.shape[1] // J
env = np.sqrt((a[:, :n * J].reshape(2, n, J) ** 2).mean(axis=(0, 2)) + 1e-12)
ref = max(np.percentile(env, 90) * 10 ** (-30 / 20), 10 ** (-60 / 20))   # 30 dB abaixo das partes fortes, nunca abaixo de -60 dBFS
vivo = np.where(env > ref)[0]                                  # abaixo disso: silêncio ou o chiado do rabo
i0, i1 = (vivo[0], vivo[-1] + 1) if len(vivo) else (0, n)
a = a[:, max(0, i0 * J - J // 2): min(a.shape[1], i1 * J + J)]

# ---- volume: RMS alvo e pico a -1 dBFS ----
rms = np.sqrt((a ** 2).mean()) + 1e-12
a *= 10 ** (alvo_db / 20) / rms
pico = np.abs(a).max()
if pico > 10 ** (-1 / 20):
    # compressão suave só nos picos (tanh acima de -6 dBFS), depois garante o teto
    lim = 10 ** (-6 / 20)
    acima = np.abs(a) > lim
    a[acima] = np.sign(a[acima]) * (lim + (1 - lim) * np.tanh((np.abs(a[acima]) - lim) / (1 - lim)))
    a *= min(1, 10 ** (-1 / 20) / np.abs(a).max())

# ---- entradas e saídas suaves ----
fi, fo = int(.05 * SR), int(1.5 * SR)
a[:, :fi] *= np.linspace(0, 1, fi)
a[:, -fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2

# ---- grava MP3 ----
o = av.open(sai, 'w')
st = o.add_stream('libmp3lame', rate=SR)
st.layout = 'stereo'; st.bit_rate = kbps * 1000
x = a.astype(np.float32)
for k in range(0, x.shape[1], 1152 * 8):
    fr = av.AudioFrame.from_ndarray(np.ascontiguousarray(x[:, k:k + 1152 * 8]), format='fltp', layout='stereo'); fr.sample_rate = SR
    for p in st.encode(fr): o.mux(p)
for p in st.encode(None): o.mux(p)
o.close()
dur = x.shape[1] / SR
print('%s: %.1f s, RMS %.1f dBFS, pico %.1f dBFS' % (sai, dur, 20 * np.log10(np.sqrt((x.astype(np.float64) ** 2).mean()) + 1e-12), 20 * np.log10(np.abs(x).max() + 1e-12)))

# ---- envelope (para conferir sem ouvir: começo, fim, partes mudas) ----
png = arg('--png')
if png:
    from PIL import Image, ImageDraw
    n = x.shape[1] // J; e = np.sqrt((x[:, :n * J].astype(np.float64).reshape(2, n, J) ** 2).mean(axis=(0, 2)))
    W, H = max(200, n * 2), 120; im = Image.new('RGB', (W, H), (20, 22, 30)); d = ImageDraw.Draw(im)
    for i, v in enumerate(e):
        h = int(min(1, max(0, (20 * np.log10(v + 1e-9) + 50) / 50)) * (H - 10))
        d.line([(i * 2, H - 1), (i * 2, H - 1 - h)], fill=(220, 170, 80)); d.line([(i * 2 + 1, H - 1), (i * 2 + 1, H - 1 - h)], fill=(220, 170, 80))
    for s in range(0, int(dur), 10): d.line([(s * 8, 0), (s * 8, 6)], fill=(200, 200, 220))
    im.save(png)
