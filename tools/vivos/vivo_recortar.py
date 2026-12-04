"""Recorta o fundo verde (#00FF00) dos quadros de um clipe e salva PNGs RGBA prontos para virar WebM com transparência.
Mesmo método do tools/recortar-sprite.ps1 do jogo: o fundo é achado por preenchimento a partir das bordas e dos bolsões de verde quase puro
(verdes internos, como o fogo teal do peito, ficam), a borda ganha transparência pela quantidade de verde e o
vazamento verde é removido. Depois corta a caixa dada (em fração da imagem) e faz o "vai e volta" (ping-pong)
para o laço fechar sem emenda.
Uso: python -I vivo_recortar.py [--limiar=70] [--halo] [--veu] <pasta_saida> <x0> <y0> <x1> <y1> <quadro1.png> <quadro2.png> ...
  --limiar: quanto verde um pixel precisa ter para ser fundo (maior = protege roupas verdes)
  --halo: devolve ao azul-marinho fios de cabelo esverdeados perto da borda (Hades)
  --veu: véus e tecidos translúcidos (Chloris): o verde que aparece através do pano em qualquer ponto vira transparência"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage


def recortar(rgb, semente=(150, 200), limiar=70, halo=False, veu=False):
    r, g, b = [rgb[..., i].astype(np.float32) for i in range(3)]
    verde = g - np.maximum(r, b)
    # 1) fundo: regiões "bem verdes" ligadas à borda OU que contenham verde chroma quase puro
    #    (bolsões fechados entre asas, cabelo e corpo). O fogo teal do peito tem azul alto e fica.
    cand = (verde > limiar) & (g > 120)   # limiar maior protege roupas verde-claras (capa do Poseidon)
    lab, n = ndimage.label(cand)
    borda = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()))
    puro = cand & (verde > semente[0]) & (g > semente[1])
    ids = (borda | set(np.unique(lab[puro]).tolist())) - {0}
    fundo = np.isin(lab, list(ids))
    # 2) faixa de borda: até 3 px do fundo (distância de quarteirão, como no recorte do jogo)
    dist = ndimage.distance_transform_cdt(~fundo, metric='taxicab')
    faixa = (dist > 0) & (dist <= 3)
    # 3) alfa e remoção do verde: na faixa, e fora dela só em fios finos misturados ao verde (azul baixo)
    trata = faixa | ((dist > 3) & (verde > 40) & (b < g * 0.55))
    if veu:   # pano translúcido sobre o fundo: o fundo verde atravessa o véu longe da borda
        trata = trata | ((dist > 3) & (verde > 4))
    a = np.ones_like(g)
    a[trata] = np.clip(1.0 - np.maximum(verde[trata], 0) / (160.0 if veu else 230.0), 0, 1)
    a[fundo] = 0
    a[trata & (a < 0.04)] = 0
    gf = g.copy()
    m = trata & (a >= 0.04)
    gf[m] = (g[m] - (1 - a[m]) * 255) / a[m]
    gf = np.where(m, np.clip(gf, 0, np.maximum(r, b) + 12), gf)
    if veu:   # véu creme/rosa: o verde nunca passa do vermelho (sem o tom sálvia do fundo atravessando o pano)
        gf = np.where(m, np.minimum(gf, r * 0.96 + 4), gf)
    # fios de cabelo que o vídeo cria por cima do fundo herdam o verde: perto do fundo (até 18 px) e escuros,
    # voltam ao tom do cabelo (azul-marinho, verde ~0,72 do azul). Fogo teal do peito fica longe da borda; olhos são claros.
    if halo:   # só para cabelo escuro azulado (Hades); em roupa verde deixaria manchas roxas
        h_ = (dist > 3) & (dist <= 18) & (g < 150) & (g > r + 8) & (g > b * 0.85)
        gf = np.where(h_, np.minimum(gf, b * 0.72), gf)
    out = np.dstack([r, gf, b, a * 255])
    out[a == 0] = 0
    return out.clip(0, 255).round().astype(np.uint8)


def main():
    opc = [a for a in sys.argv[1:] if a.startswith('--')]
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    limiar = next((float(o.split('=')[1]) for o in opc if o.startswith('--limiar=')), 70)
    halo = '--halo' in opc
    veu = '--veu' in opc
    saida = args[0]
    x0, y0, x1, y1 = map(float, args[1:5])
    quadros = args[5:]
    os.makedirs(saida, exist_ok=True)
    imgs = []
    for q in quadros:
        im = np.array(Image.open(q).convert('RGB'))
        H, W = im.shape[:2]
        rgba = recortar(im, limiar=limiar, halo=halo, veu=veu)[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]
        imgs.append(rgba)
    seq = imgs + imgs[-2:0:-1]   # vai e volta: o último quadro emenda no primeiro
    for i, f in enumerate(seq):
        Image.fromarray(f, 'RGBA').save(os.path.join(saida, 'q%04d.png' % i))
    print('quadros:', len(seq), 'tamanho:', seq[0].shape[1], 'x', seq[0].shape[0])


if __name__ == '__main__':
    main()
