"""Gera em lote os retratos vivos dos heróis (Wan 2.2 local) e prepara tudo para revisão.
Para cada herói de herois-vivos.json: escreve o prompt, gera o clipe no ComfyUI (vivo_gerar.py), recorta o verde na
MESMA caixa do sprite parado do jogo (assets/gerados/<k>.json), codifica o WebM com transparência em
<jogo>/assets/vivos/<id>.webm e salva uma folha de revisão (quadros 1, 25 e 49 sobre fundo escuro) em revisao/.
Uso: python -I lote_vivos.py [id1 id2 ...]  (sem ids: todos os que ainda não têm vídeo)
     python -I lote_vivos.py --refazer id1 ... (gera de novo mesmo se o vídeo já existir)
     python -I lote_vivos.py --so-recorte id1 ... (só refaz o recorte/WebM com os quadros já gerados)
Tudo local e gratuito."""
import json, os, sys, glob, subprocess, time
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
JOGO = r'C:\Users\perse\Documents\agora-dos-herois'
SAIDA = r'C:\Users\perse\IA\comfyui\ComfyUI_windows_portable\ComfyUI\output\vivo'
PY = sys.executable
MODELO = ('{desc} stands still in a calm idle pose in front of a plain flat bright green background. Subtle seamless motion only: '
          '{mov}, and the character breathes slowly. The camera is completely static, the character stays in exactly the same place, '
          'size and pose, no walking, no turning. Weapons, staffs, bows and shields stay perfectly rigid and keep exactly the same shape. '
          'The background stays a uniform solid green. Painted fantasy illustration style, consistent details.')
NEG = 'morphing weapon, deformed weapon, weapon changing shape, bending spear, extra limbs, extra fingers, distorted face, flickering, color shift'


def roda(args):
    r = subprocess.run([PY, '-I'] + args, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        raise RuntimeError(r.stderr[-800:])
    return r.stdout


def um(hid, k, desc, mov, semente=7, opc=None, gerar=True):
    opc = opc or {}
    t0 = time.time()
    meta = json.load(open(os.path.join(JOGO, 'assets', 'gerados', k + '.json'), encoding='utf-8'))
    x0, y0, x1, y1 = meta['recorte']
    caixa = [x0 / 1024, y0 / 1536, (x1 + 1) / 1024, (y1 + 1) / 1536]
    img = os.path.join(AQUI, 'entrada-' + hid + '.png')
    Image.open(os.path.join(JOGO, 'assets', 'gerados', k + '-bruto.png')).convert('RGB').save(img)
    ptxt = os.path.join(AQUI, 'prompts', hid + '.txt')
    os.makedirs(os.path.dirname(ptxt), exist_ok=True)
    open(ptxt, 'w', encoding='utf-8').write(MODELO.format(desc=desc, mov=mov))
    open(os.path.splitext(ptxt)[0] + '.neg.txt', 'w', encoding='utf-8').write(NEG + (', ' + opc['neg'] if opc.get('neg') else ''))   # negativo extra por herói
    if gerar:
        for f in glob.glob(os.path.join(SAIDA, hid + '_*.png')):
            os.remove(f)
        roda([os.path.join(AQUI, 'vivo_gerar.py'), img, 'vivo/' + hid, ptxt, '512', '768', '49', str(semente), '20'])
    quadros = sorted(glob.glob(os.path.join(SAIDA, hid + '_*.png')))
    if opc.get('quadros'):   # o vídeo deforma no fim (ex.: orbe vira redemoinho): usa só os primeiros N quadros
        quadros = quadros[:opc['quadros']]
    if len(quadros) < 25:
        raise RuntimeError('poucos quadros: %d' % len(quadros))
    pasta = os.path.join(AQUI, 'recortes', hid)
    for f in glob.glob(os.path.join(pasta, 'q*.png')):
        os.remove(f)
    extra = (['--limiar=%g' % opc['limiar']] if 'limiar' in opc else []) + (['--halo'] if opc.get('halo') else []) + (['--veu'] if opc.get('veu') else [])
    roda([os.path.join(AQUI, 'vivo_recortar.py')] + extra + [pasta] + ['%.5f' % c for c in caixa] + quadros)
    webm = os.path.join(JOGO, 'assets', 'vivos', hid + '.webm')
    out = roda([os.path.join(AQUI, 'vivo_webm.py'), pasta, webm, '24'])
    # folha de revisão: arte parada do jogo + primeiro, meio e último quadro recortados, sobre o fundo escuro da tela de detalhe
    n = len(quadros)
    qs = [Image.open(os.path.join(pasta, 'q%04d.png' % i)) for i in (0, n // 2, n - 1)]
    W, H = qs[0].size
    parado = Image.open(os.path.join(JOGO, 'assets', 'gerados', k + '.png')).convert('RGBA').resize((W, H))
    folha = Image.new('RGBA', (W * 4, H), (20, 24, 40, 255))
    for i, im in enumerate([parado] + qs):
        folha.alpha_composite(im, (i * W, 0))
    os.makedirs(os.path.join(AQUI, 'revisao'), exist_ok=True)
    folha.convert('RGB').save(os.path.join(AQUI, 'revisao', hid + '.png'))
    print('%s: %s (%.0f s)' % (hid, out.strip(), time.time() - t0), flush=True)


def main():
    args = sys.argv[1:]
    refazer = '--refazer' in args
    so_recorte = '--so-recorte' in args   # refaz só recorte + WebM + folha com os quadros já gerados
    ids = [a for a in args if not a.startswith('--')]
    lista = json.load(open(os.path.join(AQUI, 'herois-vivos.json'), encoding='utf-8'))
    for hid, item in lista.items():
        k, desc, mov = item[:3]
        opc = item[3] if len(item) > 3 else {}
        if ids and hid not in ids:
            continue
        if not refazer and not so_recorte and not ids and os.path.exists(os.path.join(JOGO, 'assets', 'vivos', hid + '.webm')):
            continue
        try:
            um(hid, k, desc, mov, semente=opc.get('semente', 7), opc=opc, gerar=not so_recorte)
        except Exception as e:
            print('%s: FALHOU %s' % (hid, e), flush=True)


if __name__ == '__main__':
    main()
