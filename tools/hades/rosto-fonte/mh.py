import numpy as np, json, os, subprocess
D=os.environ.get('MH_BASE',os.path.dirname(os.path.abspath(__file__))+'/mh/')   # pasta com base.obj e os .target usados (CC0, ver ../ORIGEM.md)
def ler():
    V=[];VT=[];F=[];FT=[];G=[];g=''
    for l in open(D+'base.obj'):
        a=l.split()
        if not a: continue
        if a[0]=='v': V.append([float(x) for x in a[1:4]])
        elif a[0]=='vt': VT.append([float(x) for x in a[1:3]])
        elif a[0]=='g': g=a[1]
        elif a[0]=='f':
            p=[x.split('/') for x in a[1:]]; F.append([int(q[0])-1 for q in p]); FT.append([int(q[1])-1 for q in p]); G.append(g)
    return np.array(V),np.array(VT),F,FT,G
def alvo(V,n,k):
    for l in open(D+n+'.target'):
        if l.startswith('#') or not l.strip(): continue
        a=l.split(); V[int(a[0])]+=k*np.array([float(x) for x in a[1:4]])
