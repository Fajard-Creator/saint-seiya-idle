"""Vistas pintadas de um herói 3D, recortadas e com FUNDO TRANSPARENTE (v0.21.1).
Ferramenta de desenvolvimento (não entra no jogo). Usada por tools/rigar-heroi.py e sozinha para trocar só as vistas
de um arquivo já pronto, sem recalcular o esqueleto:
    python -I tools/vistas_heroi.py <herói> [<herói> ...]     (reescreve vistas de js/data/herois3d/<herói>.js)

Por que transparente: antes o fundo era branco e o jogo descartava todo pixel quase branco como "fundo". Tecido
branco, conchas e ouro claro (Panaceia, Zeus, Thalassa) perdiam a pintura e viravam manchas escuras no 3D.
Agora quem decide o que é fundo é a transparência: o branco da roupa fica.
- o fundo é achado por preenchimento a partir dos cantos (como antes) e a borda da figura recua 2 px (o halo claro
  do recorte deixava manchas onde a projeção pega a silhueta de raspão);
- sob o fundo transparente vai a cor da figura mais próxima (espalhada), para a filtragem da placa de vídeo não
  puxar a borda para branco nem para preto.
"""
import base64, io, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def vista(k, nome, raiz=RAIZ):
    im = Image.open(os.path.join(raiz, 'assets', 'gerados', 'herois3d', '%s-%s-bruto.png' % (k, nome))).convert('RGB')
    marca = (255, 0, 255); im2 = im.copy()
    for c in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)):
        if im2.getpixel(c) != marca: ImageDraw.floodfill(im2, c, marca, thresh=26)
    fundo = np.asarray(Image.fromarray(((np.asarray(im2) == marca).all(2) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    fig = ~fundo
    ys, xs = np.where(fig); m = int(.02 * im.height)
    caixa = (max(0, xs.min() - m), max(0, ys.min() - m), min(im.width, xs.max() + m + 1), min(im.height, ys.max() + m + 1))
    a = np.asarray(im).astype(np.float32)
    # cor espalhada para fora da figura (convolução normalizada em 3 escalas: perto, médio, longe)
    w = fig.astype(np.float32); cheio = a.copy(); pend = fundo.copy()
    borra = lambda x, r: gaussian_filter(x.astype(np.float32), r, mode='constant')
    for raio in (3, 9, 27, 81):
        den = borra(w, raio)
        sel = pend & (den > 1e-3)
        if sel.any():
            for i in range(3): cheio[..., i][sel] = (borra(a[..., i] * w, raio)[sel] / den[sel])
            pend &= ~sel
        if not pend.any(): break
    cheio[pend] = a[fig].mean(0)   # longe de tudo: a cor média da figura
    rgba = np.dstack([np.clip(cheio, 0, 255).astype(np.uint8), (fig * 255).astype(np.uint8)])
    out = Image.fromarray(rgba, 'RGBA').crop(caixa)
    if out.height > 760:   # cor e transparência em separado: o resize de RGBA pré-multiplica e zera a cor espalhada
        tam = (round(out.width * 760 / out.height), 760)
        out = Image.merge('RGBA', (*out.convert('RGB').resize(tam, Image.LANCZOS).split(), out.getchannel('A').resize(tam, Image.LANCZOS)))
    b = io.BytesIO(); out.save(b, 'WEBP', quality=82, method=6, exact=True)
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

def todas(k, raiz=RAIZ):
    return {v: vista(k, f, raiz) for v, f in (('frente', 'frente'), ('costas', 'costas'), ('esq', 'perfil-esq'), ('dir', 'perfil-dir'))}

def texto(vistas):
    """trecho gravado no arquivo do herói: alfa:true avisa o jogo que o fundo é transparente"""
    return 'alfa:true,\nvistas:{%s}' % ', '.join("%s:'%s'" % (v, d) for v, d in vistas.items())

if __name__ == '__main__':
    for k in sys.argv[1:]:
        arq = os.path.join(RAIZ, 'js', 'data', 'herois3d', k + '.js')
        src = io.open(arq, encoding='utf-8').read()
        novo, n = re.subn(r"(?:alfa:true,\n)?vistas:\{[^}]*\}", lambda _m: texto(todas(k)), src, count=1)
        if n != 1: sys.exit('vistas não encontradas em ' + arq)
        io.open(arq, 'w', encoding='utf-8', newline='\n').write(novo)
        print(k, 'vistas com fundo transparente: %.0f KB -> %.0f KB' % (len(src) / 1024, len(novo) / 1024))
