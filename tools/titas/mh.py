# Base humana MakeHuman (CC0): malha, alvos, esqueleto e pesos em numpy. Unidade: dm, Y para cima, olhando para +Z.
import numpy as np, gzip, json, os, re
D='/tmp/claude-0/-home-user-saint-seiya-idle/89541a02-bcd7-555d-b9cc-22c72eac0f9d/scratchpad/garimpo/ias/mpfb/r/src/mpfb/data/'
class MH:
    def __init__(s):
        V=[];VT=[];F=[];G=[];g=''
        for l in open(D+'3dobjs/base.obj'):
            if l[:2]=='v ':V.append([float(x) for x in l.split()[1:4]])
            elif l[:3]=='vt ':VT.append([float(x) for x in l.split()[1:3]])
            elif l[:2]=='g ':g=l.split()[1]
            elif l[:2]=='f ':
                q=[p.split('/') for p in l.split()[1:]]
                if len(q)==3:q.append(q[2])
                F.append([int(a[0])-1 for a in q]+[int(a[1])-1 for a in q]);G.append(g)
        s.V0=np.array(V);s.VT=np.array(VT);F=np.array(F);s.F=F[:,:4];s.FT=F[:,4:];s.G=np.array(G)
        s.V=s.V0.copy();s.gv={g:np.unique(s.F[s.G==g]) for g in set(G)}
        s.rig=json.load(open(D+'rigs/standard/rig.default.json'));s.w=json.load(open(D+'rigs/standard/weights.default.json'))['weights']
    def alvo(s,nome,k=1.):
        p=D+'targets/'+nome+'.target.gz'
        for l in gzip.open(p,'rt'):
            a=l.split()
            if len(a)==4 and a[0][0]!='#':s.V[int(a[0])]+=k*np.array([float(x) for x in a[1:]])
        return s
    def alvos(s,d):
        for n,k in d.items():
            if n.startswith('*'):  # par esquerda/direita
                s.alvo(n[1:].replace('#','l'),k);s.alvo(n[1:].replace('#','r'),k)
            else:s.alvo(n,k)
        return s
    def ponta(s,c):
        if c['strategy']=='CUBE':return s.V[s.gv[c['cube_name']]].mean(0)
        if c['strategy']=='VERTEX':return s.V[c['vertex_index']]
        if c['strategy']=='MEAN':return s.V[c['vertex_indices']].mean(0)
        return s.V[c.get('vertex_index',0)]
    def ossos(s):  # nome -> (pai, cabeca, cauda)
        return {n:(b['parent'],s.ponta(b['head']),s.ponta(b['tail'])) for n,b in s.rig.items()}
    def pesos(s,mapa,nomes):  # mapa: osso MH -> osso nosso
        W=np.zeros((len(s.V),len(nomes)))
        for b,l in s.w.items():
            m=mapa(b)
            if m is None or not len(l):continue
            a=np.array(l);W[a[:,0].astype(int),nomes.index(m)]+=a[:,1]
        return W
