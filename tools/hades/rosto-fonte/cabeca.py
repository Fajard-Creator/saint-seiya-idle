from mh import *
import sys
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def cabeca():
    V,VT,F,FT,G=ler()
    def lr(n,k): alvo(V,'l-'+n,k); lado.append((n,k))
    lado=[]
    alvo(V,'caucasian-male-young',1); alvo(V,'universal-male-young-averagemuscle-averageweight',.6); alvo(V,'universal-male-young-maxmuscle-averageweight',.4)
    B0=V.copy()
    # alvos simétricos
    for n,k in [('head-oval',.45),('head-rectangular',.10),('head-invertedtriangular',.15),('head-fat-decr',.12),('chin-width-decr',.55),('chin-prominent-incr',.45),('chin-triangle',.25),('chin-bones-incr',.45),
                ('nose-scale-horiz-decr',.78),('nose-hump-decr',.9),('nose-point-width-decr',.8),('nose-volume-decr',.45),('nose-flaring-decr',.9),('nose-width1-decr',.35),('nose-nostrils-width-decr',.6),('nose-scale-depth-decr',.5),('nose-scale-vert-incr',.0),('nose-point-up',.05),
                ('mouth-cupidsbow-incr',.35),('eyebrows-angle-down',.55),('eyebrows-trans-down',.50),('neck-scale-horiz-decr',.35),('forehead-temple-decr',-.2)]: alvo(V,n,k)
    # alvos do olho: aplica no esquerdo e espelha
    A=V.copy(); d=np.zeros_like(V)
    W=np.zeros_like(V)
    for n,k in [('eye-scale-incr',.95),('eye-corner2-up',.75),('eye-corner1-up',-.15),('eye-height2-decr',.25),('eye-height3-decr',.15),('eye-bag-decr',1.),('cheek-bones-incr',.22),('cheek-inner-decr',-.55),('cheek-volume-decr',-.55)]: alvo(W,'l-'+n,k)
    # espelho por ponto mais próximo
    from scipy.spatial import cKDTree
    t=cKDTree(B0*[-1,1,1]); dd,j=t.query(B0); ok=dd<.02
    M=W[j]*[-1,1,1]; M[~ok]=0
    V=V+W+M
    x,y,z=V.T
    # caimento: maxilar mais estreito, queixo firme, rosto mais fino
    f=1-.045*sm(8.9,8.2,y)-.115*sm(8.05,7.45,y)*sm(-.4,.4,z); f=np.where(y<7.2,1-.05*(1-sm(7.2,6.8,y)),f)
    V[:,0]=x*f
    x,y,z=V.T   # boca menor, um pouco recolhida, sem dobra no canto
    gb=np.exp(-((y-7.68)/.24)**2)*np.exp(-(x/.55)**4)*sm(.5,.9,z); V[:,0]=x*(1-.10*gb); V[:,1]=y+(7.70-y)*.10*gb; V[:,2]=z-.07*np.exp(-((y-7.70)/.20)**2)*np.exp(-(x/.33)**2)*sm(.7,1.,z)
    # pele lisa: relaxa a face (menos olhos, nariz e boca)
    viz=[set() for _ in V]
    for q,g in zip(F,G):
        if g=='body':
            for a,b in zip(q,q[1:]+q[:1]): viz[a].add(b); viz[b].add(a)
    x,y,z=V.T
    ids=[i for i in range(len(V)) if viz[i] and y[i]>6.4 and abs(x[i])<1.3]
    olho=np.hypot((abs(x)-.30)/.30,(y-8.2)/.20); nariz=np.hypot(x/.24,(y-7.98)/.34); boca=np.hypot(x/.42,(y-7.68)/.22); orelha=(abs(x)>.62)&(z<.55)&(z>-.2)&(y>7.6)&(y<8.6)
    k=sm(1.,1.5,olho)*sm(1.,2.2,nariz)*sm(.8,1.6,boca)*(~orelha)
    for _ in range(6):
        N=V.copy()
        for i in ids: N[i]=V[i]+(V[list(viz[i])].mean(0)-V[i])*.5*k[i]
        V=N
    return V,VT,F,FT,G
def nv(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N/np.maximum(1e-9,np.linalg.norm(N,axis=1,keepdims=True))
def normais_face(P,T,quanto=.62,n=26):
    E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=np.concatenate([E,E[:,::-1]]); c=np.maximum(1,np.bincount(E[:,0],minlength=len(P)))[:,None]
    Q=P.copy()
    for _ in range(n):
        A=np.zeros_like(Q); np.add.at(A,E[:,0],Q[E[:,1]]); Q=Q+(A/c-Q)*.6*(c>1)
    x,y,z=((P-[0,1.83,.03])/.134+[0,7.36,.45]).T
    olho=np.hypot((abs(x)-.31)/.24,(y-8.2)/.15); nariz=np.hypot(x/.17,(y-7.98)/.30); boca=np.hypot(x/.27,(y-7.68)/.12)
    k=quanto*sm(.9,1.6,olho)*sm(.8,1.7,nariz)*sm(.8,1.6,boca)*sm(.35,.7,z)
    M=nv(P,T)*(1-k[:,None])+nv(Q,T)*k[:,None]; return M/np.maximum(1e-9,np.linalg.norm(M,axis=1,keepdims=True))
if __name__=='__main__':
    V,VT,F,FT,G=cabeca(); E=.134; 
    P=(V-[0,7.36,.45])*E+[0,1.83,.03]
    # normais: na face, misturadas com as de uma versão mais lisa (sombra limpa, sem manchas)
    from collections import defaultdict
    T=[]
    for f,g in zip(F,G):
        if g=='body': T+= [[f[0],f[1],f[2]]]+([[f[0],f[2],f[3]]] if len(f)>3 and f[3]!=f[0] else [])
    N=normais_face(P,np.array(T))
    out=[]
    for nome,cor in (('body',0xd8c4b8),('helper-l-eye',0xdfe6ea),('helper-r-eye',0xdfe6ea)):
        tri=[]
        for f,g in zip(F,G):
            if g==nome and P[f,1].min()>1.66 and abs(P[f,0]).max()<.17: tri+=[f[0],f[1],f[2],f[0],f[2],f[3]] if len(f)>3 and f[3]!=f[0] else f[:3]
        u,k=np.unique(tri,return_inverse=True); out.append(dict(p=P[u].round(5).ravel().tolist(),i=k.tolist(),cor=cor,**(dict(n=N[u].round(4).ravel().tolist()) if nome=='body' else {}))); print(nome,len(u),len(tri)//3,P[u].min(0),P[u].max(0))
    json.dump(out,open(sys.argv[1],'w'))
