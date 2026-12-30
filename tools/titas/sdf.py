# escultura por campos de distância + cubos marchantes + simplificação
from pecas import *
from skimage.measure import marching_cubes
import fast_simplification
def ell(c,r,R=None):
    c,r=A(*c),A(*r)
    def f(p):
        q=p-c
        if R is not None:q=q@R
        k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/r**2,axis=-1);return k0*(k0-1)/np.maximum(k1,1e-9)
    return f
def cap(a,b,ra,rb=None):
    a,b=A(*a),A(*b);rb=ra if rb is None else rb;d=b-a;L=d@d
    return lambda p:(lambda t:np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t))(np.clip((p-a)@d/L,0,1))
def fio_(pts,r):  # cápsulas encadeadas
    fs=[cap(pts[i],pts[i+1],r[i],r[i+1]) for i in range(len(pts)-1)];return lambda p:np.minimum.reduce([f(p) for f in fs])
def U(k,*fs):
    def f(p):
        d=fs[0](p)
        for g_ in fs[1:]:e=g_(p);h=np.maximum(k-np.abs(d-e),0)/k;d=np.minimum(d,e)-h*h*k*.25
        return d
    return f
def tira(k,a,*bs):
    def f(p):
        d=a(p)
        for b in bs:e=-b(p);h=np.maximum(k-np.abs(d-e),0)/k;d=np.maximum(d,e)+h*h*k*.25
        return d
    return f
def mir(f):return lambda p:f(np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1))
def malhar(f,mn,mx,passo,alvo,lisa=0):  # -> V,F simplificada
    mn,mx=A(*mn),A(*mx);n=np.ceil((mx-mn)/passo).astype(int)+1;ax=[mn[i]+passo*np.arange(n[i]) for i in range(3)];D=np.zeros(n,f32)
    for i in range(n[0]):Y,Z=np.meshgrid(ax[1],ax[2],indexing='ij');D[i]=f(np.stack([np.full(Y.shape,ax[0][i]),Y,Z],-1))
    if lisa:D=gaussian_filter(D,lisa)
    V,F,_,_=marching_cubes(D,0);V=V*passo+mn;F=F[:,::-1] if False else F
    if len(F)>alvo:V,F=fast_simplification.simplify(V.astype(f32),F.astype(np.int32),target_count=alvo,agg=3)
    V=np.asarray(V,float);p=Peca(V,F,None,None);n_=p.normais();d=f(V+n_*passo*.5)-f(V-n_*passo*.5);return (V,F) if np.mean(d)>0 else (V,F[:,::-1])
def pes(n,i,m=110):W=np.zeros((n,m));W[:,i]=1;return W
def pes_y(V,ys):  # pesos lineares por altura entre centros ys (ossos 0..n-1)
    y=V[:,1];ys=np.asarray(ys,float);W=np.zeros((len(V),110));j=np.clip(np.searchsorted(ys,y)-1,0,len(ys)-2);f=np.clip((y-ys[j])/(ys[j+1]-ys[j]),0,1);W[np.arange(len(V)),j]=1-f;W[np.arange(len(V)),j+1]+=f;return W
def braco_mole(comp,r0,r1,seg,lados,nb,mat,grupo,dens,ventosas=0,pot=1.1,chato=1.,ponta=.02):  # tentáculo reto em +Y, barriga em +Z
    y=np.linspace(0,comp,seg);v=y/comp;R=r0*(1-v)**pot+r1*v;R[-1]=ponta;C=np.c_[0*y,y,0*y];L=[]
    a=np.linspace(0,2*np.pi,lados,endpoint=False);P=np.stack([np.sin(a)[None]*R[:,None],np.repeat(y[:,None],lados,1),np.cos(a)[None]*R[:,None]*chato],-1);P[...,2]=np.where(np.cos(a)[None]>.6,P[...,2]*.9,P[...,2])
    q=np.stack([np.broadcast_to(a[None]/(2*np.pi),P.shape[:2]),np.broadcast_to(v[:,None],P.shape[:2]),0*P[...,0],np.broadcast_to(R[:,None],P.shape[:2])],-1);L.append(G(P,q,True))
    yy=comp*.04
    while ventosas and yy<comp*.86:
        rr=np.interp(yy,y,R);s=rr*.36
        for l in(-1,1):
            am=l*.42;d=A(np.sin(am),0,np.cos(am)*chato);c=A(0,yy+(l*.5)*s,0)+d*rr*.93;V_,F_,q_,R_=torno([(s*1.02,-.3*s),(s*.92,.34*s),(s*.5,.14*s),(.001,-.05*s)],6)
            ux=norma(np.cross(A(0,1,0),d)[None])[0];uy=np.cross(d,ux);M=np.stack([ux,d,uy],0);V_=V_@M+c;L.append((V_,F_,np.c_[q_[:,0],np.full(len(V_),yy/comp),1+q_[:,1],np.full(len(V_),rr)],{**R_,'N':R_['N']@M}))
        yy+=s*2.7
    V,F,q,K=junta(L);return Peca(V,F,mat,pes_y(V,(np.arange(nb)+.5)/nb*comp),q,dens,grupo,grupo=grupo,R=K)
