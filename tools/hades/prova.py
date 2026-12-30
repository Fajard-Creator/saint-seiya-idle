# prova rápida em argila: python prova.py saida.json
import sys,json,time; from corpo import *; from cabelo import cabeca,cabelo
class D(dict):
    def __missing__(s,k): return (0,0,1,1)
t=time.time(); P=corpo(D())+cabeca(D())+cabelo(D()); O=[]; n=nl=0
COR={'prata':0xcfc8cc}
for q in P:
    V,N,UV,F,FL,de=vinca(q); n+=len(F); nl+=len(FL); nm=q.nome; cor=0x4a4654
    if nm in('coroa','ponta-coroa','guarda','emblema','pendente','friso','garra','pomo','') : cor=0xcfc8cc
    if 'gema' in nm: cor=0xcc2030
    if nm=='alma': cor=0x20c0a0
    if nm in('mecha','calota'): cor=0x2a3866
    if nm=='rosto': cor=0xe0ccc0
    if nm in('tronco','braço','perna','palma','pé','asa-braço'): cor=0x7a5a50
    O.append(dict(p=V.round(4).ravel().tolist(),n=N.round(3).ravel().tolist(),i=(FL if len(sys.argv)>2 else F).ravel().tolist(),cor=cor))
from collections import Counter
c=Counter()
for q in P: c[q.nome]+=len(q.F)
print('tri',n,'longe',nl,round(time.time()-t,1),'s'); print(dict(c.most_common(40)))
json.dump(O,open(sys.argv[1],'w'))
