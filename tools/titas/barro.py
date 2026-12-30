from ver3 import *;import json,os
A=os.path.dirname(os.path.abspath(__file__))+'/';z=np.load(A+'tmp_barro.npz');j=json.load(open(A+'tmp_barro.json'));limpa()
for i in range(int(z['n'])):malha(z[f'V{i}'],z[f'F{i}'],f'p{i}')
for k,(p,a,f) in enumerate(j['v']):foto(f'{A}tb{k}.jpg',p,a,j['w'],j['h'],f,10)
os.system('python3 '+A+'../mont.py '+A+j['arq']+f' {len(j["v"])} {j["w"]} '+' '.join(f'{A}tb{k}.jpg' for k in range(len(j['v']))))
