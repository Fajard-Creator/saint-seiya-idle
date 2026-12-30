import sys; from formas import *; from formas2 import *; import time
nomes = sys.argv[2:]; ims = []
for n in nomes: t = time.time(); B = globals()[n](); ims += mostra(B); print(n, round(time.time()-t), 's', len(B.partes), 'partes', len(B.esp), 'espinhos', flush=True)
salva(ims, sys.argv[1], 6)
