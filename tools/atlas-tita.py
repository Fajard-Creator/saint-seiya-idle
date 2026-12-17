"""Prepara o atlas pintado de um colosso de domínio (v0.73) para o jogo.
Uso: python atlas-tita.py <entrada.png> <id> [escurece] [tinta r,g,b ou -] [saida_dir]
- Redimensiona para 1254 px (as UV do Hipérion foram medidas nesse tamanho).
- 'escurece' (0–1) escurece só as áreas pouco saturadas (pedra, cabelo), preservando o brilho dos veios.
- Força o fundo a preto puro (a juba descarta pixels escuros no shader).
- Grava js/data/herois3d/tita-<id>.js com A3_ATLAS[id] = data URL WebP."""
import sys, os, base64, io
from PIL import Image
import numpy as np

ent, ident = sys.argv[1], sys.argv[2]
esc = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
tinta = [float(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 and sys.argv[4] != '-' else None   # cor da pedra e do cabelo
raiz = sys.argv[5] if len(sys.argv) > 5 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
im = Image.open(ent).convert('RGB').resize((1254, 1254), Image.LANCZOS)
a = np.asarray(im).astype(np.float32) / 255
mx, mn = a.max(2), a.min(2)
sat = np.where(mx > 1e-4, (mx - mn) / np.maximum(mx, 1e-4), 0)
if esc < 1:
    # veio = saturado E brilhante (lava, luz); o resto (pedra, cabelo) escurece e perde cor
    veio = np.clip((sat - 0.55) / 0.2, 0, 1) * np.clip((mx - 0.55) / 0.25, 0, 1)
    k = 1 - veio
    cinza = a.mean(2, keepdims=True)
    a = a * (1 - k[..., None] * 0.7) + cinza * k[..., None] * 0.7      # tira a cor
    a *= (1 - k * (1 - esc))[..., None]
    if tinta:
        a = a * (1 - k[..., None]) + a * np.array(tinta, np.float32) * k[..., None] * 1.25
a[mx < 0.07] = 0                                       # fundo preto puro
out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
buf = io.BytesIO(); out.save(buf, 'WEBP', quality=84, method=6)
dados = base64.b64encode(buf.getvalue()).decode()
destino = os.path.join(raiz, 'js', 'data', 'herois3d', 'tita-' + ident + '.js')
with open(destino, 'w', encoding='utf-8') as f:
    f.write("// Atlas pintado do colosso '%s' (Wan 2.2 local, imagem para imagem a partir do atlas do Hipérion). v0.73\n" % ident)
    f.write("(window.A3_ATLAS=window.A3_ATLAS||{})['%s']='data:image/webp;base64,%s';\n" % (ident, dados))
out.save(os.path.splitext(destino)[0] + '-previa.png') if '--previa' in sys.argv else None
print(destino, len(dados) // 1024, 'KB')
