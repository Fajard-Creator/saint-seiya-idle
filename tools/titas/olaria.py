# Olaria: peças -> atlas -> textura sintetizada texel a texel (cor, relevo, máscaras) -> arquivo do jogo.
import numpy as np, ctypes, os, json, base64, subprocess, io, sys, time, xatlas
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.interpolate import RBFInterpolator
from PIL import Image
AQ=os.path.dirname(os.path.abspath(__file__))+'/';JOGO=os.path.dirname(AQ[:-1])+'/wt/titas/'
_r=ctypes.CDLL(AQ+'raster.so');f32=np.float32
A=lambda *v:np.array(v,float)
def norma(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def ss(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mist(a,b,k):
    k=np.asarray(k);cor=any(np.ndim(x)==2 or np.shape(x)==(3,) for x in(a,b))
    if cor and k.ndim==1:k=k[:,None]
    return a*(1-k)+b*k
def hexc(h):c=A(h>>16&255,h>>8&255,h&255)/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c):c=np.clip(c,0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def linear(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# ---------- ruído
def _h(i,s=0):  # dispersão de 32 bits (murmur) para não repetir em vizinhos
    u=lambda x:x.astype(np.int64).astype(np.uint32);n=u(i[...,0])*np.uint32(374761393)^u(i[...,1])*np.uint32(668265263)^u(i[...,2])*np.uint32(2246822519);n=n+np.uint32((int(s)*2654435761)&0xffffffff)
    n^=n>>np.uint32(15);n*=np.uint32(2246822519);n^=n>>np.uint32(13);n*=np.uint32(3266489917);n^=n>>np.uint32(16);return (n&np.uint32(0xffffff))/16777215.
def ruido(p,s=0):
    i=np.floor(p).astype(np.int64);f=p-i;f=f*f*(3-2*f);o=0
    for k in range(8):
        d=np.array([k&1,k>>1&1,k>>2&1]);o=o+_h(i+d,s)*np.prod(np.where(d,f,1-f),axis=-1)
    return o
def fbm(p,n=4,s=0,g=.5):
    o=0;a=1;t=0
    for k in range(n):o=o+a*ruido(p*2**k+17.3*k,s+k);t+=a;a*=g
    return o/t
def crista(p,n=4,s=0):  # ruído com quinas (rocha)
    o=0;a=1;t=0
    for k in range(n):o=o+a*(1-np.abs(2*ruido(p*2**k+9.1*k,s+k)-1));t+=a;a*=.5
    return o/t
def celula(p,s=0,j=.9):  # Worley: F1, F2, id
    i=np.floor(p).astype(np.int64);f1=np.full(p.shape[:-1],9.);f2=f1.copy();cid=np.zeros(p.shape[:-1])
    for a in (-1,0,1):
        for b in (-1,0,1):
            for c in (-1,0,1):
                q=i+np.array([a,b,c]);h=np.stack([_h(q,s),_h(q,s+7),_h(q,s+13)],-1);d=np.linalg.norm(q+.5+j*(h-.5)-p,axis=-1)
                m=d<f1;f2=np.where(m,f1,np.minimum(f2,d));cid=np.where(m,h[...,0],cid);f1=np.where(m,d,f1)
    return f1,f2,cid
# ---------- peças
class Peca:
    def __init__(s,V,F,mat,W,P2=None,dens=1.,nome='',N=None,flex=None,grupo='corpo',R=None):
        s.V=np.asarray(V,float);F=np.asarray(F,int);s.F=F if F.shape[1]==3 else np.r_[F[:,[0,1,2]],F[:,[0,2,3]]]
        a=s.V[s.F];ok=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)>1e-9;s.F=s.F[ok]
        s.mat=mat;s.W=W;s.P2=np.zeros((len(s.V),4)) if P2 is None else np.asarray(P2,float)
        if s.P2.shape[1]<4:s.P2=np.c_[s.P2,np.zeros((len(s.V),4-s.P2.shape[1]))]
        s.dens=dens;s.nome=nome;s.N=N if R is None else R['N'];s.R=R;s.flex=np.zeros(len(s.V)) if flex is None else flex;s.grupo=grupo
    def normais(s):
        if s.N is not None:return s.N
        a=s.V[s.F];n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);N=np.zeros_like(s.V)
        for k in range(3):np.add.at(N,s.F[:,k],n)
        return norma(N)
def grade(P,fechaU=False,fechaV=False,vira=False):  # P: (nv,nu,3) -> V,F
    nv,nu=P.shape[:2];i=np.arange(nv*nu).reshape(nv,nu)
    if fechaU:i=np.c_[i,i[:,:1]]
    if fechaV:i=np.r_[i,i[:1]]
    F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    return P.reshape(-1,3),F[:,::-1] if vira else F
def G(P,Q=None,fecha=False,vira=False):  # grade (nv,nu,3) -> (V,F,Q,R): carta retangular, costura duplicada, normal contínua
    P=np.asarray(P,float);nv,nu=P.shape[:2]
    if Q is None:Q=np.stack(np.meshgrid(np.arange(nu)/(nu if fecha else max(1,nu-1)),np.linspace(0,1,nv)),-1)
    Q=np.asarray(Q,float).reshape(nv,nu,-1)
    if fecha:du=np.roll(P,-1,1)-np.roll(P,1,1);P1=np.concatenate([P,P[:,:1]],1);q1=Q[:,:1].copy();q1[...,0]=Q[:,-1:,0]+(Q[:,-1:,0]-Q[:,-2:-1,0]);Q=np.concatenate([Q,q1],1)
    else:du=np.gradient(P,axis=1);P1=P
    dv=np.gradient(P,axis=0);
    if nv>2:dv[0]=P[1]-P[0];dv[-1]=P[-1]-P[-2]
    N=np.cross(du,dv);z=np.linalg.norm(N,axis=-1)<1e-10
    if z.any():
        m=np.broadcast_to(N.mean(1,keepdims=True),N.shape);N=np.where(z[...,None],m,N)
    N=norma(N);N=np.concatenate([N,N[:,:1]],1) if fecha else N
    if vira:N=-N
    n2=P1.shape[1];V,F=grade(P1,vira=vira);w=np.linalg.norm(np.diff(P1,axis=1),axis=-1).sum(1);h=np.linalg.norm(np.diff(P1,axis=0),axis=-1).sum(0)
    ab=np.stack(np.meshgrid(np.linspace(0,1,n2),np.linspace(0,1,nv)),-1).reshape(-1,2);w=max(np.percentile(w,70),1e-3);h=max(np.mean(h),1e-3);return V,F,Q.reshape(nv*n2,-1),dict(N=N.reshape(-1,3),ab=ab*A(w,h),rid=np.zeros(len(V),int))
def curva(P,n):  # Catmull-Rom
    P=np.asarray(P,float);t=np.linspace(0,len(P)-1,n);i=np.minimum(t.astype(int),len(P)-2);f=(t-i)[:,None];g=lambda k:P[np.clip(i+k,0,len(P)-1)]
    a,b,c,d=g(-1),g(0),g(1),g(2);return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
def quadros(C,up=(0,0,1)):  # transporte paralelo
    T=norma(np.gradient(C,axis=0));U=np.zeros_like(C);u=np.asarray(up,float);u=norma((u-T[0]*(u@T[0]))[None])[0];U[0]=u
    for i in range(1,len(C)):u=u-T[i]*(u@T[i]);u=u/max(1e-9,np.linalg.norm(u));U[i]=u
    return T,U,np.cross(T,U)
def tubo(C,ra,rb=None,lados=8,up=(0,0,1),forma=None,torce=0):  # ra lateral, rb na direção 'up'
    C=np.asarray(C,float);n=len(C);T,U,B=quadros(C,up);ra=np.broadcast_to(ra,n);rb=ra if rb is None else np.broadcast_to(rb,n)
    a=np.linspace(0,2*np.pi,lados,endpoint=False)[None]+np.linspace(0,torce,n)[:,None];c,s=np.cos(a),np.sin(a)
    if forma is not None:k=forma(a);c,s=c*k,s*k
    P=C[:,None]+B[:,None]*(c*ra[:,None])[...,None]+U[:,None]*(s*rb[:,None])[...,None]
    return G(P,None,True,True)
def tris(F):
    F=np.asarray(F)
    if F.shape[1]==3:return F
    t=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]];return t[(t[:,0]!=t[:,2])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,1])]
def junta(L):
    V=[];F=[];Q=[];k=0;N=[];ab=[];rid=[];c=0
    for v,f,q,r in L:
        q=np.c_[q,np.zeros((len(q),max(0,4-q.shape[1])))];V.append(v);F.append(tris(f)+k);Q.append(q);k+=len(v);N.append(r['N']);ab.append(r['ab']);rid.append(r['rid']+c);c+=r['rid'].max()+1
    return np.concatenate(V),np.concatenate(F),np.concatenate(Q),dict(N=np.concatenate(N),ab=np.concatenate(ab),rid=np.concatenate(rid))
def torno(perfil,n=32,a0=0,a1=2*np.pi):  # perfil [(r,y)] de baixo para cima
    p=np.asarray(perfil,float);f=abs(a1-a0-2*np.pi)<1e-6;a=np.linspace(a0,a1,n,endpoint=not f);P=np.stack([p[:,None,0]*np.sin(a)[None],np.repeat(p[:,None,1],n,1),p[:,None,0]*np.cos(a)[None]],-1)
    return G(P,np.stack([np.broadcast_to(a[None]/(2*np.pi),P.shape[:2]),np.broadcast_to(np.linspace(0,1,len(p))[:,None],P.shape[:2])],-1),f)
def subdivide(V,F,marca,attrs=(),lisa=.75):  # refina (vermelho-verde) os triângulos marcados, com meio curvo (Phong)
    F=tris(F);N=Peca(V,F,None,None).normais();E=np.sort(np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]],1);m=np.r_[marca,marca,marca]
    ue,inv=np.unique(E,axis=0,return_inverse=True);inv=inv.reshape(-1);mk=np.zeros(len(ue),bool);np.logical_or.at(mk,inv,m)
    a,b=ue[mk].T;mid=(V[a]+V[b])/2;pa=mid-N[a]*np.sum((mid-V[a])*N[a],1)[:,None];pb=mid-N[b]*np.sum((mid-V[b])*N[b],1)[:,None];nv=mid*(1-lisa)+lisa*(pa+pb)/2
    ide=np.full(len(ue),-1);ide[mk]=len(V)+np.arange(mk.sum());e=ide[inv].reshape(3,-1).T;out=[]
    for (i,j,k),(x,y,z) in zip(F.tolist(),e.tolist()):
        c=(x>=0)+2*(y>=0)+4*(z>=0)
        if c==0:out.append((i,j,k))
        elif c==7:out+=[(i,x,z),(x,j,y),(z,y,k),(x,y,z)]
        elif c==1:out+=[(i,x,k),(x,j,k)]
        elif c==2:out+=[(i,j,y),(i,y,k)]
        elif c==4:out+=[(i,j,z),(z,j,k)]
        elif c==3:out+=[(x,j,y),(i,x,y),(i,y,k)]
        elif c==6:out+=[(y,k,z),(i,j,y),(i,y,z)]
        else:out+=[(i,x,z),(x,j,k),(x,k,z)]
    return np.r_[V,nv],np.array(out),[np.r_[a_,(a_[a]+a_[b])/2] for a_ in attrs]
# ---------- pintura
class Pintura:
    def __init__(s,nome,delit=.55,raio=46):
        im=np.asarray(Image.open(JOGO+'assets/titas/'+nome+'.webp').convert('RGB'))/255.;s.im=linear(im);L=s.im@A(.25,.65,.1)
        b=gaussian_filter(L,raio);s.cor=np.clip(s.im*((np.median(L)*.6+.02)/(b*.6+.4*np.median(L)+.004))[...,None]**delit,0,1);l=np.log(L+.012);s.det=l-gaussian_filter(l,7);s.det2=l-gaussian_filter(l,22);s.L=L
    def ler(s,px,que='cor'):
        a=getattr(s,que);c=[np.clip(px[:,1],0,a.shape[0]-1),np.clip(px[:,0],0,a.shape[1]-1)]
        return map_coordinates(a,c,order=1) if a.ndim==2 else np.stack([map_coordinates(a[...,k],c,order=1) for k in range(3)],-1)
def proj(P3,px,suave=0.):  # pontos 3D -> pixels, chapa fina
    f=RBFInterpolator(np.asarray(P3,float),np.asarray(px,float),kernel='thin_plate_spline',smoothing=suave,degree=1)
    return lambda P:np.concatenate([f(P[i:i+50000]) for i in range(0,len(P),50000)]) if len(P) else np.zeros((0,2))
# ---------- atlas e assar
CARTA=[7.,.7]
SEM_ORIENTA=set()
def longe(pecas):  # cada grupo num canto, para um não sombrear o outro
    gs=list(dict.fromkeys(p.grupo for p in pecas));return [np.array([400.*gs.index(p.grupo),0,0]) for p in pecas]
def orienta(pecas):  # cada casca solta fica com a frente para o lado livre
    import trimesh
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    lo=longe(pecas);V=np.concatenate([p.V+o for p,o in zip(pecas,lo)]);k=np.cumsum([0]+[len(p.V) for p in pecas]);F=np.concatenate([p.F+k[i] for i,p in enumerate(pecas)]);ri=RayMeshIntersector(trimesh.Trimesh(V,F,process=False))
    for p,off in zip(pecas,lo):
        if p.nome in('corpo','pano') or p.mat in SEM_ORIENTA:continue
        n=len(p.V);e=np.r_[p.F[:,:2],p.F[:,1:]];_,c=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False);cf=c[p.F[:,0]];a=(p.V+off)[p.F];N=norma(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]));C=a.mean(1);r=[]
        for s in(1,-1):
            l,i,_t=ri.intersects_location(C+s*N*.004,s*N,multiple_hits=False);d=np.full(len(C),3.);np.minimum.at(d,i,np.linalg.norm(l-C[i],axis=1));r.append(np.bincount(cf,d,c.max()+1))
        vira=(r[1]>r[0])[cf];p.F[vira]=p.F[vira][:,::-1];mv=np.zeros(n,bool);mv[p.F[vira].ravel()]=True
        if p.N is not None:p.N=np.where(mv[:,None],-p.N,p.N)
def poda(pecas,alcance=.8,n=40,lim=.03):  # tira faces que nunca aparecem (tudo em volta bloqueado de perto)
    import trimesh
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    V=np.concatenate([p.V+o for p,o in zip(pecas,longe(pecas))]);k=np.cumsum([0]+[len(p.V) for p in pecas]);F=np.concatenate([p.F+k[i] for i,p in enumerate(pecas)]);ri=RayMeshIntersector(trimesh.Trimesh(V,F,process=False));a=V[F];N=norma(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]));C=a.mean(1)+N*.004;g=np.random.default_rng(1);livre=np.zeros(len(F))
    for _ in range(n):
        d=norma(g.normal(size=N.shape));d*=np.sign(np.sum(d*N,1))[:,None];l,i,_t=ri.intersects_location(C,d,multiple_hits=False);r=np.full(len(F),9.);np.minimum.at(r,i,np.linalg.norm(l-C[i],axis=1));livre+=r>alcance
    ok=(livre/n>np.repeat([.004 if p.nome in('pano','barba','cabelo') else lim for p in pecas],[len(p.F) for p in pecas]))|np.repeat([p.grupo!='corpo' for p in pecas],[len(p.F) for p in pecas]);antes=len(F)
    j=0;novos=[]
    for p in pecas:novos.append(ok[j:j+len(p.F)]);j+=len(p.F)
    for p,m in zip(pecas,novos):
        p.F=p.F[m];u,inv=np.unique(p.F,return_inverse=True);
        if len(u)<len(p.V):
            if p.N is not None:p.N=p.N[u]
            if p.R is not None:p.R=dict(N=p.N,ab=p.R['ab'][u],rid=p.R['rid'][u])
            p.V=p.V[u];p.W=p.W[u];p.P2=p.P2[u];p.flex=p.flex[u];p.F=inv.reshape(-1,3)
    print('poda',antes,'->',sum(len(p.F) for p in pecas))
def assar(pecas,mats,R=1024,saida='x',ao_dist=6.,ao_n=40,escala=1.):
    t0=time.time();orienta(pecas);poda(pecas);pecas[:]=[p for p in pecas if len(p.F)];co=xatlas.ChartOptions();co.max_cost=CARTA[0];co.normal_deviation_weight=CARTA[1];co.max_iterations=3;co.straightness_weight=3.;co.normal_seam_weight=1.
    livres=[p for p in pecas if p.R is None];ini={};pk0=xatlas.PackOptions();pk0.resolution=2048
    if livres:
        a0=xatlas.Atlas()
        for p in livres:a0.add_mesh((p.V*p.dens).astype(f32),p.F.astype(np.uint32),p.normais().astype(f32))
        a0.generate(co,pk0);asp=A(a0.width,a0.height)/a0.width
        for i,p in enumerate(livres):vm,idx,uv=a0.get_mesh(i);ini[id(p)]=(vm,idx.astype(int),uv*asp)
    at=xatlas.Atlas();vms=[]
    for p in pecas:
        if p.R is None:vm,idx,uv=ini[id(p)]
        else:vm=np.arange(len(p.V));idx=p.F;uv=p.R['ab']*p.dens+np.c_[p.R['rid']*37.,0*p.R['rid']]
        vms.append((vm,idx));at.add_mesh(np.ascontiguousarray((p.V[vm]*p.dens).astype(f32)),np.ascontiguousarray(idx.astype(np.uint32)),np.ascontiguousarray(p.normais()[vm].astype(f32)),np.ascontiguousarray(uv.astype(f32)))
    co=xatlas.ChartOptions();co.use_input_mesh_uvs=True;po=xatlas.PackOptions();po.resolution=R;po.padding=2;po.bilinear=True;po.rotate_charts=True
    at.generate(co,po);print('cartas',at.chart_count,'atlas',at.width,at.height,'n',at.atlas_count,'uso',at.utilization,round(time.time()-t0,1))
    V=[];N=[];UV=[];F=[];P2=[];W=[];FX=[];PID=[];n=0
    for k,p in enumerate(pecas):
        vm,idx,uv=at.get_mesh(k);vm=vms[k][0][vm];V.append(p.V[vm]);N.append(p.normais()[vm]);UV.append(uv);F.append(idx.astype(int)+n);P2.append(p.P2[vm]);W.append(p.W[vm]);FX.append(p.flex[vm]);PID.append(np.full(len(idx),k));n+=len(vm)
    V,N,UV,F,P2,W,FX,PID=map(np.concatenate,(V,N,UV,F,P2,W,FX,PID))
    tid=np.full(R*R,-1,np.int32);bar=np.zeros((R*R,2),f32);uvp=np.ascontiguousarray((UV*R).astype(f32));Fi=np.ascontiguousarray(F.astype(np.int32))
    q=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t));_r.raster(q(uvp,ctypes.c_float),q(Fi,ctypes.c_int),len(F),R,q(tid,ctypes.c_int),q(bar,ctypes.c_float))
    ok=np.where(tid>=0)[0];t=tid[ok];b=np.clip(bar[ok],0,1).astype(float);w=np.c_[np.clip(1-b.sum(1),0,1),b];w/=w.sum(1,keepdims=True)
    it=lambda a:np.einsum('ij,ij...->i...',w,a[F[t]]);TP=it(V);TN=norma(it(N));TA=it(P2);tp=PID[t];print('texels',len(ok),'tris',len(F),'verts',len(V))
    cor=np.zeros((len(ok),3));h=np.zeros(len(ok));rug=np.full(len(ok),.7);met=np.zeros(len(ok));emi=np.zeros(len(ok))
    for k,p in enumerate(pecas):
        m=np.where(tp==k)[0]
        if not len(m):continue
        r=mats[p.mat](dict(P=TP[m],N=TN[m],A=TA[m],p=p));cor[m]=r['cor']
        for a,n_ in ((h,'h'),(rug,'rug'),(met,'met'),(emi,'emi')):
            if n_ in r:a[m]=r[n_]
    print('materiais',round(time.time()-t0,1))
    # oclusão por embree, com alcance ao_dist
    import trimesh
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    lo=np.array(longe(pecas));Vd=V.copy();Vd[F.ravel()]=V[F.ravel()]+lo[np.repeat(PID,3)];ri=RayMeshIntersector(trimesh.Trimesh(Vd,F,process=False));g=np.random.default_rng(3);yy,xx=np.divmod(ok,R);e=(yy%2==0)&(xx%2==0);e|=g.random(len(ok))<.02;ie=np.where(e)[0]
    P0=TP[ie]+lo[tp[ie]]+TN[ie]*.03*escala;T_=norma(np.cross(TN[ie],np.where(np.abs(TN[ie][:,:1])<.8,A(1,0,0),A(0,1,0))));B_=np.cross(TN[ie],T_);ac=np.zeros(len(ie))
    for s_ in range(ao_n):
        u1=(s_+g.random(len(ie)))/ao_n;a_=2*np.pi*((s_*.618034)%1+g.random(len(ie))*.3);r_=np.sqrt(u1*.96);d=T_*(r_*np.cos(a_))[:,None]+B_*(r_*np.sin(a_))[:,None]+TN[ie]*np.sqrt(1-r_*r_)[:,None]
        loc,ir,_t=ri.intersects_location(P0,d,multiple_hits=False);dist=np.linalg.norm(loc-P0[ir],axis=1);np.add.at(ac,ir,np.clip(1-dist/ao_dist,0,1)**.7)
    aoi=np.zeros(R*R);wm=np.zeros(R*R);aoi[ok[ie]]=1-ac/ao_n;wm[ok[ie]]=1;aoi=gaussian_filter(aoi.reshape(R,R),1.1);wm=gaussian_filter(wm.reshape(R,R),1.1);ao=(aoi/np.maximum(wm,1e-5)).ravel()[ok];print('ao',round(time.time()-t0,1))
    # normal de tangente a partir do relevo h (m), por diferenças dentro da mesma ilha
    img=np.full(R*R,-1);img[ok]=np.arange(len(ok));a3=V[F];ar=np.linalg.norm(np.cross(a3[:,1]-a3[:,0],a3[:,2]-a3[:,0]),axis=1).sum()/2;passo=np.sqrt(ar/len(ok))
    # passo por texel (a densidade muda por peça)
    dens=np.array([p.dens for p in pecas]);pl=passo*np.average(dens,weights=np.bincount(tp,minlength=len(pecas)))/dens[tp]
    def viz(dx,dy):
        j=img[np.clip(yy+dy,0,R-1)*R+np.clip(xx+dx,0,R-1)];me=np.arange(len(ok));j=np.where(j<0,me,j);d=np.linalg.norm(TP[j]-TP,axis=1);return np.where((tp[j]!=tp)|(d>pl*4),me,j)
    e1=a3[:,1]-a3[:,0];e2=a3[:,2]-a3[:,0];uvv=UV.copy();uvv[:,1]=1-uvv[:,1];ua=uvv[F];d1=ua[:,1]-ua[:,0];d2=ua[:,2]-ua[:,0];det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];det=np.where(np.abs(det)<1e-12,1e-12,det)
    Tt=norma((e1*d2[:,1:]-e2*d1[:,1:])/det[:,None])[t];Tb=norma((e2*d1[:,:1]-e1*d2[:,:1])/det[:,None])[t];Tt=norma(Tt-TN*np.sum(Tt*TN,1)[:,None]);Tb=norma(Tb-TN*np.sum(Tb*TN,1)[:,None])
    l,r_,u_,d_=viz(-1,0),viz(1,0),viz(0,-1),viz(0,1)
    def grad(i,j,T):dP=TP[j]-TP[i];s_=np.sum(dP*T,1);s_=np.where(np.abs(s_)<pl*.25,np.sign(s_+1e-12)*pl*.25,s_);return np.where(i==j,0,(h[j]-h[i])/s_)
    gx=grad(l,r_,Tt);gy=grad(d_,u_,Tb);nx,ny=-np.clip(gx,-3,3),-np.clip(gy,-3,3);z=1/np.sqrt(1+nx*nx+ny*ny);nx*=z;ny*=z
    def quadro(*c):
        o=np.zeros((R*R,len(c)));o[ok]=np.stack(c,-1);falta=np.ones(R*R,bool);falta[ok]=False;i=distance_transform_edt(falta.reshape(R,R),return_distances=False,return_indices=True);return o.reshape(R,R,-1)[i[0],i[1]]
    c8=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    I={'cor':c8(srgb(quadro(*cor.T))),'nor':c8(quadro(nx*.5+.5,ny*.5+.5,ao)),'mas':c8(quadro(emi,rug,met)).resize((R//2,R//2),Image.BOX)}
    for k,im in I.items():im.save(AQ+saida+'_'+k+'.png')
    print('fim',round(time.time()-t0,1));return dict(V=V,N=N,UV=UV,F=F,W=W,FX=FX,PID=PID,img=I)
def exporta(nome,M,ossos,pecas,extra=None,q=(76,58,72)):  # ossos: [(nome,pai,(x,y,z))]
    grupos=list(dict.fromkeys(p.grupo for p in pecas));cab={};d=AQ+'tmp_'+nome;os.makedirs(d,exist_ok=True)
    for g in grupos:
        ks=[k for k,p in enumerate(pecas) if p.grupo==g];F=M['F'][np.isin(M['PID'],ks)];u,inv=np.unique(F,return_inverse=True);F=inv.reshape(-1,3);V=M['V'][u];mn,mx=V.min(0),V.max(0);esc=(mx-mn).max()
        W=M['W'][u];top=np.argsort(-W,1)[:,:4];tw=np.take_along_axis(W,top,1);tw=tw/np.maximum(tw.sum(1,keepdims=True),1e-9);tw[:,3]=0;tw/=np.maximum(tw.sum(1,keepdims=True),1e-9);t8=np.floor(tw*15+.5).astype(int);t8[:,0]+=15-t8.sum(1);top=np.where(t8>0,top,0)
        r=np.zeros(len(V),np.dtype([('p','<u2',3),('x','<u2'),('n','i1',3),('f','u1'),('uv','<u2',2),('i','u1',4),('w','u1',4)]))
        r['p']=np.round((V-mn)/esc*8191);r['n']=np.round(M['N'][u]*42);r['f']=np.round(np.clip(M['FX'][u],0,1)*15);uv=M['UV'][u]*A(1,-1)+A(0,1);r['uv']=np.round(np.clip(uv,0,1)*4095);r['i']=top;r['w']=t8
        open(f'{d}/{g}.v','wb').write(r.tobytes());open(f'{d}/{g}.i','wb').write(F.astype('<u4').tobytes());cab[g]=dict(n=len(V),nf=len(F),min=mn.round(5).tolist(),esc=float(round(esc,6)))
    json.dump({'g':cab},open(d+'/m.json','w'));subprocess.run(['node',AQ+'cod.mjs',d],check=True);cab=json.load(open(d+'/m.json'))['g'];b64=lambda x:base64.b64encode(x).decode()
    for g in grupos:cab[g]['v']=b64(open(f'{d}/{g}.vc','rb').read());cab[g]['i']=b64(open(f'{d}/{g}.ic','rb').read())
    tex={};tam={}
    for k,qq in zip(('cor','nor','mas'),q):
        f=io.BytesIO();M['img'][k].save(f,'WEBP',quality=qq,method=6);tex[k]='data:image/webp;base64,'+b64(f.getvalue());tam[k]=len(f.getvalue())//1024
    for k,qq in (('piso',72),('pisoN',58)):
        if k in M['img']:f=io.BytesIO();M['img'][k].save(f,'WEBP',quality=qq,method=6);tex[k]='data:image/webp;base64,'+b64(f.getvalue());tam[k]=len(f.getvalue())//1024
    D=dict(ossos=[[n,p,[round(float(c),4) for c in x]] for n,p,x in ossos],malhas=cab,tex=tex);D.update(extra or {})
    os.makedirs(JOGO+'js/data/titas',exist_ok=True);s='/* Titã 3D "'+nome+'": malha esculpida para o KLEOS. Gerado; origem e licença em assets/titas/ORIGEM.md. */\n(window.TITA3D_DADOS=window.TITA3D_DADOS||{})["'+nome+'"]='+json.dumps(D,separators=(',',':'))+';\n'
    open(JOGO+'js/data/titas/'+nome+'.js','w').write(s);print(nome,'js KB',len(s)//1024,'tex KB',tam,{g:(b['n'],b['nf'],(len(b['v'])+len(b['i']))//1024) for g,b in cab.items()})

def piso(nome,f,raio=11.3,R=1024,ao=1.):  # f(x,y em m)->dict(cor,h em m); grava cor (com sombra das frestas) e normal
    y,x=np.meshgrid((np.arange(R)+.5)/R*2-1,(np.arange(R)+.5)/R*2-1,indexing='ij');P_=np.stack([x.ravel()*raio,-y.ravel()*raio],-1);o=f(P_);h=o['h'].reshape(R,R);px=2*raio/R
    gy,gx=np.gradient(h,px);n=np.stack([-gx,gy,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);oc=np.clip(1-ao*np.clip(gaussian_filter(h,9)-h,0,.2)*7,.25,1);c=srgb(o['cor'].reshape(R,R,3)*oc[...,None])
    c8=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8));e=o.get('emi',np.zeros(R*R)).reshape(R,R);I=dict(piso=c8(c),pisoN=c8(np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,e],-1)).resize((704,704),Image.LANCZOS))
    for k,im in I.items():im.save(AQ+nome+'_'+k+'.png')
    return I
