"""Codifica PNGs RGBA em WebM VP9 com transparência (yuva420p) usando o PyAV do ComfyUI portátil.
Uso: python -I vivo_webm.py <pasta_quadros> <saida.webm> [fps] [largura_final]"""
import sys, os, glob
import av
import numpy as np
from PIL import Image


def main():
    pasta, saida = sys.argv[1], sys.argv[2]
    fps = int(sys.argv[3]) if len(sys.argv) > 3 else 24
    larg = int(sys.argv[4]) if len(sys.argv) > 4 else 0
    qs = sorted(glob.glob(os.path.join(pasta, 'q*.png')))
    im0 = Image.open(qs[0])
    W, H = im0.size
    if larg:
        H = int(round(H * larg / W / 2)) * 2; W = larg
    W -= W % 2; H -= H % 2
    c = av.open(saida, 'w', format='webm')
    s = c.add_stream('libvpx-vp9', rate=fps)
    s.width, s.height, s.pix_fmt = W, H, 'yuva420p'
    s.options = {'crf': '34', 'b:v': '0', 'row-mt': '1', 'deadline': 'good', 'cpu-used': '2', 'auto-alt-ref': '0'}
    for q in qs:
        im = Image.open(q).convert('RGBA').resize((W, H), Image.LANCZOS)
        fr = av.VideoFrame.from_ndarray(np.array(im), format='rgba')
        for p in s.encode(fr):
            c.mux(p)
    for p in s.encode():
        c.mux(p)
    c.close()
    print('webm:', saida, os.path.getsize(saida) // 1024, 'KB', W, 'x', H, len(qs), 'quadros')


if __name__ == '__main__':
    main()
