# Peças de armadura por conta: placas com friso, lâminas, tubos, fios e gemas, com espessura, quina e versão de longe.
import numpy as np
def nz(v): return v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def sm(a,b,x): t=np.clip((x-a)/(b-a+1e-12),0,1); return t*t*(3-2*t)
def curva(P,t):
    """Catmull-Rom centrípeta simples por pontos igualmente espaçados em t (0..1)."""
    P=np.asarray(P,float); n=len(P)-1; t=np.asarray(t,float); x=np.clip(t,0,1)*n; i=np.minimum(n-1,x.astype(int)); f=(x-i)[...,None]
    g=lambda k: P[np.clip(k,0,n)]
    a=np.where((i>0)[...,None],g(i-1),2*g(i)-g(i+1)); b=g(i); c=g(i+1); d=np.where((i+1<n)[...,None],g(i+2),2*g(i+1)-g(i))
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def tab(T,x):
    T=np.asarray(T,float); return np.stack([np.interp(x,T[:,0],T[:,k]) for k in range(1,T.shape[1])],-1) if T.shape[1]>2 else np.interp(x,T[:,0],T[:,1])
class Peca:
    def __init__(s,V,F,UV,FL=None,nome=''): s.V=np.asarray(V,float); s.F=np.asarray(F,int).reshape(-1,3); s.UV=np.asarray(UV,float); s.FL=s.F.copy() if FL is None else np.asarray(FL,int).reshape(-1,3); s.nome=nome; s.W=None; s.N=None; s.tan=None; s.ref=None
    def move(s,f): s.V=f(s.V); return s
    def liga(s,W): s.W=W if callable(W) else W; return s
    def espelha(s):
        q=Peca(s.V*[-1,1,1],s.F[:,::-1],s.UV,s.FL[:,::-1],s.nome); q.N=None if s.N is None else s.N*[-1,1,1]; q.tan=None if s.tan is None else s.tan*[-1,1,1]
        q.W=('esp',s.W); return q
def quads(I,J,K,L): return np.concatenate([np.stack([I,J,K],-1).reshape(-1,3),np.stack([I,K,L],-1).reshape(-1,3)])
def grade(i): return quads(i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:])      # i[a,b], normal = da x db
def sub(n,p=2):
    k=list(range(0,n,p));  k+= [n-1] if k[-1]!=n-1 else []; return np.array(k)
def limpa(V,F):
    F=np.asarray(F,int).reshape(-1,3); a=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1); return F[a>1e-9]
def uvr(r,u,v): return np.stack([r[0]+np.clip(u,0,1)*r[2],r[1]+np.clip(v,0,1)*r[3]],-1)
def orienta(S,centro):
    a,b=np.meshgrid(np.linspace(.2,.8,5),np.linspace(.2,.8,5),indexing='ij'); e=1e-3; n=np.cross(S(a+e,b)-S(a-e,b),S(a,b+e)-S(a,b-e)); P=S(a,b)
    return (np.sum(nz(n)*nz(P-np.asarray(centro)))<0)
def normalS(S,a,b,e=2e-3):
    a=np.clip(a,.012,.988); b=np.clip(b,.012,.988); return nz(np.cross(S(a+e,b)-S(a-e,b),S(a,b+e)-S(a,b-e)))
def placa(S,na,nb,R,rect,prata='prata',borda=.010,alto=.0045,esp=.007,lados=(1,1,1,1),centro=None,verso=True,longe=2,escuro='escuro',nome='',topo=None,fino=False):
    """S(a,b) em [0,1]²; lados = friso em (b=0, a=1, b=1, a=0). topo(a,b) = relevo extra."""
    troca=centro is not None and orienta(S,centro); S0=S
    if troca: S=lambda a,b: S0(1-a,b); lados=(lados[0],lados[3],lados[2],lados[1])
    if topo is not None:
        S1=S; T=(lambda a,b: topo(1-a,b)) if troca else topo; S=lambda a,b: S1(a,b)+normalS(S1,a,b)*T(a,b)[...,None]
    A=np.linspace(0,1,na+1); B=np.linspace(0,1,nb+1); ln=lambda p,q: np.maximum(1e-6,np.linalg.norm(p-q,axis=-1)); d=.03
    def marg(b): return (np.minimum(.40,borda/(ln(S(b*0+d,b),S(b*0,b))/d))*lados[3],np.minimum(.40,borda/(ln(S(b*0+1-d,b),S(b*0+1,b))/d))*lados[1])
    def margb(a): return (np.minimum(.40,borda/(ln(S(a,a*0+d),S(a,a*0))/d))*lados[0],np.minimum(.40,borda/(ln(S(a,a*0+1-d),S(a,a*0+1))/d))*lados[2])
    def mapa(a,b,q): m0,m1=marg(b); n0,n1=margb(a); return m0*q+a*(1-(m0+m1)*q), n0*q+b*(1-(n0+n1)*q)
    V=[];UV=[];F=[];FL=[];n=0
    def poe(P,u): nonlocal n; V.append(P.reshape(-1,3)); UV.append(u.reshape(-1,2)); i=np.arange(n,n+P.reshape(-1,3).shape[0]).reshape(P.shape[:-1]); n+=i.size; return i
    a,b=np.meshgrid(A,B,indexing='ij'); aa,bb=mapa(a,b,1.); i=poe(S(aa,bb),uvr(R[rect],1-aa if troca else aa,1-bb)); F.append(grade(i)); FL.append(grade(i[np.ix_(sub(na+1,longe),sub(nb+1,longe))]))
    per=[(x,0.) for x in A[:-1]]+[(1.,x) for x in B[:-1]]+[(x,1.) for x in A[::-1][:-1]]+[(0.,x) for x in B[::-1][:-1]]; per=np.array(per+[per[0]]); lado=np.concatenate([[0]*na,[1]*nb,[2]*na,[3]*nb]); m=len(per); co=np.linspace(0,1,m)
    tem=np.array([lados[k]>0 for k in lado]); an=[]
    for q,h,v in (((0,.9,.05),(1.,-.05,.95)) if fino else ((0,.30,0.),(.42,1.,.45),(1.,-.05,1.))):
        x,y=mapa(per[:,0],per[:,1],q); an.append(poe(S(x,y)+normalS(S,x,y)*alto*h,uvr(R[prata],co,co*0+v)))
    x,y=per.T; N=normalS(S,x,y); cen=S(np.array([.5]),np.array([.5])); bx=poe(S(x,y)-N*esp,uvr(R[prata],co,co*0+.02))
    for p,q in zip(an[:-1],an[1:]): F.append(quads(p[:-1][tem],p[1:][tem],q[1:][tem],q[:-1][tem]))
    F.append(quads(bx[:-1],bx[1:],an[0][1:],an[0][:-1]))
    # de longe: friso chato, metade dos pontos
    ks=[];k0=0
    for L in (na,nb,na,nb): ks+=[k0+x for x in sub(L+1,longe)[:-1]]; k0+=L
    ks=np.array(ks+[m-1]); tl=tem[np.minimum(ks[:-1],m-2)]; p,q=an[-2][ks],an[-1][ks]; FL.append(quads(p[:-1][tl],p[1:][tl],q[1:][tl],q[:-1][tl]))
    if verso:
        c=np.ix_(sub(na+1,2),sub(nb+1,2)); x,y=a[c],b[c]; j=poe(S(x,y)-normalS(S,x,y)*esp,uvr(R[escuro],x,y)); F.append(grade(j)[:,::-1]); FL.append(grade(j[np.ix_(sub(j.shape[0]),sub(j.shape[1]))])[:,::-1])
    V=np.concatenate(V); return Peca(V,limpa(V,np.concatenate(F)),np.concatenate(UV),limpa(V,np.concatenate(FL)),nome)
def linha(P,t):
    P=np.asarray(P,float); x=np.linspace(0,1,len(P)); return np.stack([np.interp(t,x,P[:,k]) for k in range(P.shape[1])],-1)
def loft(I,E,arco=(0,0,0),quina=0.,exp=1.,k=.5,reta=.0):
    """superfície entre duas curvas (de cima para baixo), com barriga e vinco no meio"""
    arco=np.asarray(arco,float)
    def S(a,b):
        p=curva(I,a); q=curva(E,a)*(1-reta)+linha(E,a)*reta; t=b[...,None]**exp; w=4*b*(1-b)*(1-.0*a)
        return p+(q-p)*t+arco*(w*(1-(2*a-1)**2*.55)+quina*np.maximum(0,1-abs(a-k)/.16)*(b*0+1))[...,None]
    return S
def lamina(C,L,E,R,rect,n=(0,0,1),perf=((-1,0),(0,1),(1,0)),assim=(1,1),rect2=None,longe=2,nome='',fecha=True,larg_dir=None):
    """C pontos do eixo (m,3); L meia largura por ponto (ou par esq/dir); E meia espessura; perf = seção do lado de cima"""
    C=np.asarray(C,float); m=len(C); T=nz(np.gradient(C,axis=0)); n=np.asarray(n,float); n=np.broadcast_to(n,C.shape); W=nz(np.cross(T,n)) if larg_dir is None else nz(np.broadcast_to(np.asarray(larg_dir,float),C.shape)-T*np.sum(T*np.broadcast_to(larg_dir,C.shape),-1,keepdims=True)); N=nz(np.cross(W,T))
    L=np.asarray(L,float); L=np.stack([L,L],-1) if L.ndim==1 else L; E=np.broadcast_to(np.asarray(E,float),(m,)); x=np.array([p[0] for p in perf]); h=np.array([p[1] for p in perf]); k=len(x)
    lw=np.where(x[None]<0,L[:,:1]*assim[0],L[:,1:]*assim[1])*x[None]; s=np.linspace(0,1,m); V=[];UV=[];F=[];FL=[]
    for j,(sg,rr) in enumerate(((1,rect),(-1,rect2 or rect))):
        P=C[:,None]+W[:,None]*lw[...,None]+N[:,None]*(sg*h[None]*E[:,None])[...,None]; i=np.arange(m*k).reshape(m,k)+j*m*k; V.append(P.reshape(-1,3)); u,v=np.broadcast_arrays(s[:,None],(x[None]+1)/2); UV.append(uvr(R[rr],u,v).reshape(-1,2))
        f=grade(i); fl=grade(i[np.ix_(sub(m,longe),np.unique([0,k//2,k-1]))]);  ok=np.dot(np.cross(T[0],W[0]),N[0])*sg>0; F.append(f if ok else f[:,::-1]); FL.append(fl if ok else fl[:,::-1])
    V=np.concatenate(V); return Peca(V,limpa(V,np.concatenate(F)),np.concatenate(UV),limpa(V,np.concatenate(FL)),nome)
def tubo(S,nt,nk,R,rect,tampa=(0,0),longe=2,nome='',centro=None,uv=(1,1)):
    """S(t,k) com k dando a volta (0..1); fecha a costura com pontos repetidos"""
    t,k=np.meshgrid(np.linspace(0,1,nt+1),np.linspace(0,1,nk+1),indexing='ij'); P=S(t,k); i=np.arange(t.size).reshape(t.shape); UV=uvr(R[rect],k*uv[0],t*uv[1]); F=grade(i); FL=grade(i[np.ix_(sub(nt+1,longe),sub(nk+1,longe))]); V=P.reshape(-1,3); UV=UV.reshape(-1,2)
    m=P.mean(1,keepdims=True); n=np.cross(P[1:,:-1]-P[:-1,:-1],P[:-1,1:]-P[:-1,:-1]); 
    if np.sum(n*(P[:-1,:-1]-m[:-1]))<0: F=F[:,::-1]; FL=FL[:,::-1]; vira=True
    else: vira=False
    for j,q in ((0,tampa[0]),(nt,tampa[1])):
        if q:
            c=len(V); V=np.concatenate([V,P[j].mean(0)[None]+ (P[j].mean(0)-P[1 if j==0 else nt-1].mean(0))[None]*(q-1)]); UV=np.concatenate([UV,UV[i[j,nk//2]][None]]); f=np.stack([i[j,:-1],i[j,1:],np.full(nk,c)],-1); f=f if (j==0)!=vira else f[:,::-1]; f=f[:,::-1] if (j==0) else f; f=f if j==0 else f[:,::-1]
            nn=np.cross(V[f[0,1]]-V[f[0,0]],V[f[0,2]]-V[f[0,0]]); dd=P[j].mean(0)-P[1 if j==0 else nt-1].mean(0)
            if np.dot(nn,dd)<0: f=f[:,::-1]
            F=np.concatenate([F,f]); FL=np.concatenate([FL,f])
    return Peca(V,limpa(V,F),UV,limpa(V,FL),nome)
def fio(P,N,w,h,R,rect='prata',afina=(1,1),longe=True,nome=''):
    """friso em relevo: fita com quina no meio, ponta fina"""
    P=np.asarray(P,float); N=np.broadcast_to(np.asarray(N,float),P.shape); m=len(P); T=nz(np.gradient(P,axis=0)); W=nz(np.cross(T,N)); s=np.linspace(0,1,m); k=np.ones(m)
    if afina[0]: k*=np.clip(s/.35*1.,0.06,1)
    if afina[1]: k*=np.clip((1-s)/.45,0.03,1)
    w=np.broadcast_to(np.asarray(w,float),(m,))*k; V=np.stack([P-W*w[:,None],P+N*(h*k)[:,None],P+W*w[:,None]],1); i=np.arange(m*3).reshape(m,3); F=grade(i)[:,::-1]; q=V[0]; 
    f=grade(i); n=np.cross(V.reshape(-1,3)[f[:,1]]-V.reshape(-1,3)[f[:,0]],V.reshape(-1,3)[f[:,2]]-V.reshape(-1,3)[f[:,0]]); F=f if np.sum(n*N[f[:,0]//3])>0 else f[:,::-1]
    u,v=np.broadcast_arrays(s[:,None],np.array([0,.5,1])[None]); UV=uvr(R[rect],u,v).reshape(-1,2); V=V.reshape(-1,3); fl=grade(i[np.ix_(sub(m,2),[0,2])]) if longe else np.zeros((0,3),int); fl=fl if (F is f) else fl[:,::-1]
    return Peca(V,limpa(V,F),UV,limpa(V,fl),nome)
def joia(c,u,v,n,R,rect='gema',mesa=.45,alto=1.,nome=''):
    """losango lapidado: u, v = semieixos; n = altura"""
    c,u,v,n=[np.asarray(x,float) for x in (c,u,v,n)]; o=[u,(u+v)*.52,v,(v-u)*.52,-u,(-u-v)*.52,-v,(u-v)*.52]; B=[c+q for q in o]; M=[c+q*mesa+n*alto for q in o]; V=np.array(B+M+[c+n*alto*1.12]); F=[]
    for i in range(8): j=(i+1)%8; F+=[[i,j,8+j],[i,8+j,8+i],[8+i,8+j,16]]
    F=np.array(F); 
    if np.dot(np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]),n)<0: F=F[:,::-1]
    d=np.array([[.5+.5*np.cos(i*np.pi/4),.5+.5*np.sin(i*np.pi/4)] for i in range(8)]); uv=np.concatenate([d,.5+(d-.5)*mesa,[[.5,.5]]]); return Peca(V,F,uvr(R[rect],uv[:,0],uv[:,1]),F,nome)
def vinca(p,ang=40.):
    """separa pontos nas quinas e calcula normais; devolve V,N,UV,F,FL,W,idx de origem"""
    V,F=p.V,p.F; c=np.cos(np.radians(ang)); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); ar=np.linalg.norm(fn,axis=1); fu=fn/np.maximum(1e-12,ar)[:,None]
    _,sol=np.unique(np.round(V,5),axis=0,return_inverse=True); sol=sol.ravel(); canto=sol[F].ravel(); fc=np.repeat(np.arange(len(F)),3); o=np.argsort(canto,kind='stable'); ini=np.searchsorted(canto[o],np.arange(sol.max()+2)); CN=np.zeros((len(canto),3))
    # peso = área * ângulo aproximado pela área
    for s in range(sol.max()+1):
        k=o[ini[s]:ini[s+1]]
        if not len(k): continue
        f=fc[k]; D=fu[f]@fu[f].T; CN[k]=nz((D>c).astype(float)@(fn[f]))
    if p.N is not None: CN=p.N[F].reshape(-1,3)
    q=np.concatenate([F.ravel()[:,None],np.round(CN*40).astype(int)],1); _,pri,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); de=F.ravel()[pri]; NN=np.zeros((len(pri),3)); np.add.at(NN,inv,CN); NN=nz(NN); NF=inv.reshape(-1,3)
    # versão de longe: usa o ponto repetido cuja normal mais se parece com a da face
    por={}; 
    for i,d in enumerate(de): por.setdefault(int(d),[]).append(i)
    L=[]
    for f in p.FL:
        n=nz(np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]])); r=[]
        for x in f:
            op=por.get(int(x))
            if not op: r=None; break
            r.append(op[int(np.argmax(NN[op]@n))] if len(op)>1 else op[0])
        if r: L.append(r)
    return V[de],NN,p.UV[de],NF,np.array(L,int).reshape(-1,3),de
