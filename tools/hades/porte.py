# Porte de deus: depois de montado, o corpo é remodelado osso a osso (cabeça menor, tronco largo, pernas longas, ombreiras e asas grandes).
# Ossos e pontos passam pela mesma conta, então nada sai do lugar. hades-vida.js usa as mesmas constantes (PORTE).
import numpy as np
from corpo import POS,CAB,OSSOS,BRA,ANT,COX,CAN
PORTE=dict(perna=.062,geral=1.035,cabeca=.87,ombreira=1.24,asa=1.34,mao=1.09)
P=PORTE; _i=np.interp; DX=.046
def tronco(V):
    y=V[:,1]; sx=_i(y,[1.0,1.12,1.22,1.34,1.46,1.66,1.74,1.84],[1.04,1.04,1.03,1.12,1.20,1.19,1.10,1.02]); sz=_i(y,[1.1,1.22,1.42,1.66,1.80],[1.04,1.02,1.13,1.12,1.0]); return np.stack([V[:,0]*sx,y+P['perna'],V[:,2]*sz],1)
def cabeca(V): k=P['cabeca']; return np.array([0,1.775,.0])+(V-[0,1.775,.0])*k+[0,P['perna'],0]
def _eixo(V,M,k,d): s=np.sign(d); A=M.A*[s,1,1]; T=M.T*[s,1,1]; h=V-A; c=A+np.outer(h@T,T); return c+(V-c)*k
def braco(d): return lambda V: _eixo(V,BRA,1.17,d)+[DX*d,P['perna'],0]
def ante(d): return lambda V: _eixo(V,ANT,1.15,d)+[DX*d,P['perna'],0]
def mao(d):
    o=POS['maoE']*[d,1,1]; return lambda V: o+(V-o)*P['mao']+[DX*d,P['perna'],0]
def coxa(d,M):
    def f(V): Q=_eixo(V,M,1.12,d); return np.stack([Q[:,0]*1.10,.10+(Q[:,1]-.10)*(.93+P['perna'])/.93,Q[:,2]],1)
    return f
def pe(d): o=np.array([.16*d,.0,-.01]); return lambda V: o*[1.10,1,1]+(V-o)*[1.12,1.0,1.10]
def asa(d): o=POS['asaE1']*[d,1,1]; return lambda V: o*[1.15,1,1.08]+(V-o)*P['asa']+[0,P['perna'],0]
def fios(V): return np.stack([V[:,0]*1.16,V[:,1]+P['perna'],V[:,2]*1.14],1)
def de(n):
    d=1 if n.rstrip('12345678').endswith('E') else -1
    if n in('raiz','coluna','peito'): return tronco
    if n=='pescoco': return lambda V: tronco(V)*.5+cabeca(V)*.5
    if n in('cabeca','palpebra') or n.startswith('franja'): return cabeca
    if n.startswith('ombro') or n.startswith('braco'): return braco(d)
    if n.startswith('antebraco'): return ante(d)
    if n=='espada': return mao(-1)
    if n.startswith(('mao','dedos','polegar')): return mao(d)
    if n.startswith('coxa'): return coxa(d,COX)
    if n.startswith('canela'): return coxa(d,CAN)
    if n.startswith('pe') and not n.startswith(('peito','pena','pescoco')): return pe(d)
    if n.startswith(('asa','pena')): return asa(d)
    if n.startswith('cb'): return fios
    raise KeyError(n)
def pontos(V,W,nome):
    G=P['geral']
    if nome.startswith(('ombreira','chifre','friso')):
        d=np.sign(V[:,0].mean()); o=np.array([.16*d,1.63,-.01]); k=P['ombreira']; Q=o+(V-o)*[k,k*.98,k]; return (Q+[DX*.80*d,P['perna']+.004,0])*G
    R=np.zeros_like(V)
    for i,(n,_,_) in enumerate(OSSOS):
        w=W[:,i]; m=w>1e-4
        if m.any(): R[m]+=de(n)(V[m])*w[m,None]
    return R*G
def osso(n,p): return (de(n)(np.array([p],float))[0]*P['geral'])
def cadeias(): return {k:[(osso('cabeca' if j==0 else k,p)).round(4).tolist() for j,p in enumerate(v)] for k,v in CAB.items()}
