"""ASSAR HERÓI (v1.50) — refaz fora do jogo o corpo 3D de cada herói da Ascensão.

Entra:  js/data/herois3d/<k>.js (malha, esqueleto e as 4 pinturas; o Hades usa js/data/modelo-hades.js e rig-hades.js)
Sai:    js/data/herois3d/<k>-pele.js (lido por js/personagens/pele3d.js)
Passos  forma : casca única e fechada por distância (a malha antiga perdeu a costura e virou lasca), sem a parede de dentro
                dos membros, tecido alisado, juntas de volta ao meio do membro, mão descolada da roupa, redução a ~11,9 mil
                triângulos com peso maior no rosto e nas mãos;
        tinta : UV, cada pintura encaixada na silhueta (escala, posição e deformação suave), mistura por normal alisada e
                visibilidade, perfil que discorda do corpo não entra, verso da roupa repete a frente na mesma altura,
                sobra preenchida pela superfície; sombra de contato e relevo (malha densa + traço da pintura);
        peso  : esqueleto conferido nas poses reais do jogo, esticão relaxado, cola que sobrar cortada;
        pacote: metal, tecidos e luz por família de cor (letras em CFG), bytes em colunas e DEFLATE.
Uso:    pip install numpy scipy numba pillow scikit-image trimesh xatlas fast-simplification embreex opencv-python-headless
        node tools/assar-heroi-poses.cjs                    (uma vez: grava as poses do jogo em .build/herois)
        python tools/assar-heroi.py theron kallias ...      (ou "todos"); --cartela saida.png mostra as famílias de cor
        BLENDER_PY=<python com bpy> deixa a redução dar mais triângulos ao rosto; sem ele, usa fast-simplification.
Somente ferramentas livres e locais. As formas e pinturas de entrada são as que já estavam no projeto.
"""
import base64, io, json, os, subprocess, sys, time, zlib
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI); TMP = os.path.join(RAIZ, '.build', 'herois')
if len(sys.argv) > 1 and sys.argv[1] == '--decimar':   # roda dentro do Python do Blender
    import bpy
    z = np.load(sys.argv[2]); v, f, w = z['v'], z['f'], z['w']; alvo = int(z['alvo'])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m=bpy.data.meshes.new('m');m.from_pydata(v.tolist(),[],f.tolist());m.update();o=bpy.data.objects.new('m',m);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o
    g=o.vertex_groups.new(name='w');q=np.round(w*20).astype(int)
    for i in range(21):
        s=np.where(q==i)[0]
        if len(s): g.add(s.tolist(),i/20,'REPLACE')
    d=o.modifiers.new('d','DECIMATE');d.ratio=alvo/len(f);d.vertex_group='w';d.vertex_group_factor=float(z['fator']);d.invert_vertex_group=bool(z['inv']);d.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
    V=np.zeros(len(e.vertices)*3);e.vertices.foreach_get('co',V);F=np.zeros(len(e.loop_triangles)*3,int);e.loop_triangles.foreach_get('vertices',F)
    np.savez(sys.argv[3],v=V.reshape(-1,3),f=F.reshape(-1,3))
    sys.exit(0)
os.makedirs(os.path.join(TMP, 'cache'), exist_ok=True); os.makedirs(os.path.join(TMP, 'f'), exist_ok=True); os.makedirs(os.path.join(TMP, 'cru'), exist_ok=True); os.chdir(TMP)
import cv2, numba as nb, scipy.ndimage as ndi, scipy.sparse as sp, trimesh, xatlas, fast_simplification as fs
from PIL import Image, ImageDraw
from scipy.optimize import minimize
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import dijkstra
from skimage.color import rgb2lab
from skimage.measure import marching_cubes
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
B64 = base64.b64decode

# ---------- leitura ----------
def ler(k):
    H=json.load(open('cru/'+k+'.json'))
    m=H['modelo'];mn,mx=map(np.array,m['caixa'])
    q=np.frombuffer(B64(m['pos']),'<i2').reshape(-1,3).astype(float)
    V=mn+(q+32768)/65535*(mx-mn)
    F=np.frombuffer(B64(m['idx']),'<u4' if m['idx32'] else '<u2').reshape(-1,3).astype(int)
    R=H['rig'];I=np.frombuffer(B64(R['idx']),np.uint8).reshape(-1,4);W=np.frombuffer(B64(R['pes']),np.uint8).reshape(-1,4)/255.
    c=R.get('corte')
    if c:
        ids=np.frombuffer(B64(c),'<u2');keep=np.ones(len(F),bool);keep[ids]=0;Fc=F[keep]
    else: Fc=F
    vis={}
    if 'vistas' in H:
        for v,u in H['vistas'].items(): vis[v]=Image.open(io.BytesIO(B64(u.split(',')[1])))
    else:
        cat={'frente':'7126cbafec5b33f2c9e2e7d1b5626953','costas':'1eb64db308857d9a00af2efa2eff655d','esq':'ddade0f11440a450b8739fcaa30e690e','dir':'e1e0014c16aa1b8cc2d6d5dc6141c177'}
        for v,u in cat.items(): vis[v]=Image.open(RAIZ+'/assets/img/'+u+'.webp')
    return dict(H=H,V=V,F=F,Fc=Fc,I=I,W=W,vis=vis,bb=(V.min(0),V.max(0)))

# ---------- raios e conferência ----------
def cena(V,F):
    s=rs.EmbreeScene(); TriangleMesh(s,V[F].astype(np.float32)); return s
def raio(s,O,D):
    r=s.run(O.astype(np.float32),D.astype(np.float32),query='INTERSECT',output=1) if False else s.run(O.astype(np.float32),D.astype(np.float32),output=1)
    return r
def cam(yaw,w,h,alt=2.4,cy=1.12,pitch=0.):
    y,p=np.radians(yaw),np.radians(pitch)
    d=-np.array([np.sin(y)*np.cos(p),np.sin(p),np.cos(y)*np.cos(p)]);rt=np.array([np.cos(y),0,-np.sin(y)]);up=np.cross(rt,d);up=-up if up[1]<0 else up
    px=alt/h;X=(np.arange(w)+.5-w/2)*px;Y=(h/2-np.arange(h)-.5)*px
    O=np.array([0,cy,0])+X[None,:,None]*rt+Y[:,None,None]*up-d*4
    return O.reshape(-1,3),np.broadcast_to(d,(w*h,3)).copy()
def barro(V,F,yaws=(0,90,180,270),w=300,h=480,N=None,C=None,uv=None,alt=2.4,cy=1.12,pitch=0,luz=1):
    s=cena(V,F);o=[]
    for y in yaws:
        O,D=cam(y,w,h,alt,cy,pitch);r=raio(s,O,D);t=r['primID'];ok=t>=0
        im=np.full((w*h,3),.16)
        f=F[t[ok]];b=np.stack([1-r['u'][ok]-r['v'][ok],r['u'][ok],r['v'][ok]],1)
        if N is None:
            n=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        else: n=(N[f]*b[:,:,None]).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        L=D[0]*-1+np.array([-.5*np.cos(np.radians(y)),.7,.5*np.sin(np.radians(y))]);L/=np.linalg.norm(L)
        nd=n@L; s1=np.clip(nd,0,1)*.75+.2+.1*n[:,1]
        costa=(n@D[0])>0
        if C is None: c=np.where(costa[:,None],[.8,.2,.2],[.82,.8,.78])
        else: c=C(t[ok],b)
        im[ok]=c*(s1[:,None] if luz else 1)
        o.append((np.clip(im,0,1).reshape(h,w,3)*255).astype(np.uint8))
    return np.concatenate(o,1)
def normais(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for i in range(3): np.add.at(N,F[:,i],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)

# ---------- superfície ----------
@nb.njit(fastmath=True)
def _tri2(p,a,b,c):
    ab=b-a;ac=c-a;ap=p-a
    d1=ab@ap;d2=ac@ap
    if d1<=0 and d2<=0: q=a
    else:
        bp=p-b;d3=ab@bp;d4=ac@bp
        if d3>=0 and d4<=d3: q=b
        else:
            vc=d1*d4-d3*d2
            if vc<=0 and d1>=0 and d3<=0: q=a+ab*(d1/(d1-d3+1e-30))
            else:
                cp=p-c;d5=ab@cp;d6=ac@cp
                if d6>=0 and d5<=d6: q=c
                else:
                    vb=d5*d2-d1*d6
                    if vb<=0 and d2>=0 and d6<=0: q=a+ac*(d2/(d2-d6+1e-30))
                    else:
                        va=d3*d6-d5*d4
                        if va<=0 and d4-d3>=0 and d5-d6>=0: q=b+(c-b)*((d4-d3)/((d4-d3)+(d5-d6)+1e-30))
                        else:
                            s=1/(va+vb+vc+1e-30);q=a+ab*vb*s+ac*vc*s
    e=p-q
    return e@e
@nb.njit(parallel=False,fastmath=True)
def udf(V,F,o,h,n,R):
    D=np.full((n[0],n[1],n[2]),np.float32(R*R))
    for f in range(len(F)):
        a=V[F[f,0]];b=V[F[f,1]];c=V[F[f,2]]
        lo=np.zeros(3,np.int64);hi=np.zeros(3,np.int64)
        for k in range(3):
            mn=min(a[k],b[k],c[k])-R;mx=max(a[k],b[k],c[k])+R
            lo[k]=max(0,int(np.floor((mn-o[k])/h)));hi[k]=min(n[k]-1,int(np.ceil((mx-o[k])/h)))
        p=np.zeros(3)
        for i in range(lo[0],hi[0]+1):
            p[0]=o[0]+i*h
            for j in range(lo[1],hi[1]+1):
                p[1]=o[1]+j*h
                for k in range(lo[2],hi[2]+1):
                    p[2]=o[2]+k*h
                    d=_tri2(p,a,b,c)
                    if d<D[i,j,k]: D[i,j,k]=d
    return np.sqrt(D)
def casca(V,F,h=.007,t=.0055,fecha=.009,sig=.7,minfrac=.004):
    """superfície única e fechada em volta de uma malha suja; chapas finas ganham meia espessura t"""
    pad=6*h;o=V[F].reshape(-1,3).min(0)-pad;n=np.ceil((V[F].reshape(-1,3).max(0)+pad-o)/h).astype(int)+1
    R=max(5*h,fecha+3*h);d=udf(V,F,o,h,n,R)
    livre=d>fecha;lab,_=ndi.label(livre);fora=lab==lab[0,0,0]
    fora=ndi.distance_transform_edt(~fora)*h<=fecha+.3*h
    sd=np.where(fora,d,-d)
    # onde há miolo de verdade a pele fica no lugar; onde é chapa, engorda t
    nuc=sd<-1.3*t
    dn=ndi.distance_transform_edt(~nuc)*h if nuc.any() else np.full(d.shape,9.)
    fina=np.clip((dn-1.9*t)/(1.2*t),0,1)
    fina=ndi.gaussian_filter(fina.astype(np.float32),1.2)
    phi=np.minimum(sd,d-t*np.clip(fina*1.15,0,1))
    phi=ndi.gaussian_filter(phi.astype(np.float32),sig)
    v,f,_,_=marching_cubes(phi,0.);v=v*h+o
    f=f[:,::-1] if trimesh.Trimesh(v,f,process=False).volume<0 else f
    m=trimesh.Trimesh(v,f,process=False)
    c=trimesh.graph.connected_component_labels(m.face_adjacency,len(f))
    A=np.bincount(c,m.area_faces);k=A>minfrac*A.sum()
    # componentes viradas para dentro (cavidades) saem
    f=f[k[c]];return compacta(v,f)
def compacta(v,f,*ex):
    u,i=np.unique(f,return_inverse=True);r=(v[u],i.reshape(-1,3))
    return r if not ex else r+tuple(e[u] for e in ex)
def viz(n,f):
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]])
    A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)).tocsr();A.data[:]=1
    return sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
def taubin(v,A,forca,it,l=.55,m=-.58):
    """forca: 0..1 por vértice"""
    v=v.copy();w=forca[:,None]
    for i in range(it):
        v+=w*l*(A@v-v);v+=w*m*(A@v-v)
    return v
def difunde(A,x,it):
    for i in range(it): x=.5*x+.5*(A@x)
    return x
def simplifica(v,f,alvo,agg=4):
    v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=alvo,agg=agg);return compacta(v.astype(float),f)

# ---------- encaixe das pinturas ----------
PX=360.; HH=int(2.45*PX); CY=1.125; LADO={'frente':0,'esq':90,'costas':180,'dir':270}
def mapa(V,F,yaw,W=int(2.2*PX)):
    """profundidade e triângulo por pixel, câmera ortográfica do lado yaw"""
    O,D=cam(yaw,W,HH,alt=HH/PX,cy=CY);r=raio(cena(V,F),O,D);t=r['primID'].reshape(HH,W);z=np.where(t>=0,r['tfar'].reshape(HH,W),9)
    return t,z
def proj(P,yaw,W=int(2.2*PX)):
    y=np.radians(yaw);x=P[:,0]*np.cos(y)-P[:,2]*np.sin(y)
    return np.stack([x*PX+W/2-.5,HH/2-(P[:,1]-CY)*PX-.5],1)
def limpa(im,alfa):
    """RGBA float; tira fundo e halo branco solto na borda"""
    a=np.array(im.convert('RGBA')).astype(np.float32)/255
    if not alfa:
        br=a[...,:3].min(2);bg=br>.93;l,n=ndi.label(bg)
        b=np.zeros(n+1,bool);b[np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]]))]=1
        A=np.bincount(l.ravel());b|=(A>1800);b[0]=0;m=~b[l];a[...,3]=ndi.gaussian_filter(ndi.binary_erosion(m,iterations=1).astype(np.float32),.6)
    return a
def semhalo(a,lim,area=90):
    """restos de fundo branco chapado presos dentro da figura (vão do braço, entre as pernas)"""
    if not lim: return a
    l,n=ndi.label((a[...,:3].min(2)>lim)&(a[...,3]>.5))
    if n:
        A=np.bincount(l.ravel());b=A>area;b[0]=0;m=ndi.binary_dilation(b[l],iterations=3);a=a.copy();a[...,3]*=~m
    return a
def bbox(m):
    y,x=np.where(m);return x.min(),y.min(),x.max()+1,y.max()+1
def sdf(m): return ndi.distance_transform_edt(~m)-ndi.distance_transform_edt(m)
def ajusta(sil,img,q=3):
    """acha escala/posição da pintura que melhor cobre a silhueta; devolve matriz 2x3 (saida->entrada) e IoU"""
    s=cv2.resize(sil.astype(np.float32),None,fx=1/q,fy=1/q,interpolation=cv2.INTER_AREA);A=img[...,3]
    b0=bbox(sil);b1=bbox(A>.5)
    p0=np.array([(b1[2]-b1[0])/(b0[2]-b0[0]),(b1[3]-b1[1])/(b0[3]-b0[1]),0,0])
    ca=np.array([(b0[0]+b0[2])/2,(b0[1]+b0[3])/2]);cb=np.array([(b1[0]+b1[2])/2,(b1[1]+b1[3])/2])
    Ab=cv2.GaussianBlur(A,(0,0),1.5)
    def M(p): return np.array([[p[0],0,cb[0]+p[2]-p[0]*ca[0]],[0,p[1],cb[1]+p[3]-p[1]*ca[1]]])
    def custo(p):
        if min(p[:2])<.2: return 2
        m=M(p);mq=m.copy();mq[:,:2]*=q
        w=cv2.warpAffine(Ab,mq,(s.shape[1],s.shape[0]),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
        i=np.minimum(w,s).sum();u=np.maximum(w,s).sum();return 1-i/u+.05*abs(np.log(p[0]/p[1]))
    best=None
    for dx in (-.12,0,.12):
        for e in (.85,1,1.15):
            p=p0.copy();p[2]+=dx*img.shape[1];p[0]*=e
            r=minimize(custo,p,method='Nelder-Mead',options=dict(initial_simplex=np.array([p]+[p+d for d in np.diag([.06*p[0],.04*p[1],14,14])]),maxiter=140,xatol=.01,fatol=1e-4))
            if best is None or r.fun<best.fun: best=r
    return M(best.x),1-best.fun
def demons(sil,w,it=160,sig=16,lim=16):
    """deforma suavemente para a borda da pintura encostar na borda do modelo"""
    q=2;a=np.clip(sdf(sil[::q,::q]),-lim,lim).astype(np.float32);b=np.clip(sdf(w[::q,::q]>.5),-lim,lim).astype(np.float32)
    gy,gx=np.gradient(cv2.GaussianBlur(b,(0,0),1));Y,X=np.mgrid[:a.shape[0],:a.shape[1]].astype(np.float32);u=np.zeros(a.shape+(2,),np.float32)
    for i in range(it):
        x=X+u[...,0];y=Y+u[...,1];r=a-cv2.remap(b,x,y,1,borderMode=cv2.BORDER_REPLICATE)
        g0=cv2.remap(gx,x,y,1);g1=cv2.remap(gy,x,y,1);k=r/(g0*g0+g1*g1+.35)
        u[...,0]+=.9*cv2.GaussianBlur(k*g0,(0,0),sig/q*1.2);u[...,1]+=.9*cv2.GaussianBlur(k*g1,(0,0),sig/q*1.2)
        if i%8==7: u=cv2.GaussianBlur(u,(0,0),3)
    m=np.linalg.norm(u,axis=2,keepdims=True);u*=np.minimum(1,18/np.maximum(m,1e-6))
    return cv2.resize(u*q,(sil.shape[1],sil.shape[0]),interpolation=cv2.INTER_LINEAR)
def registra(V,F,vis,alfa,log=print,cfg={},corpo=None):
    """para cada lado: pintura já no quadro ortográfico do modelo (RGBA pré-espalhado), confiança e mapas de profundidade"""
    R={}
    im={v:semhalo(limpa(i,alfa),cfg.get('halo',.965),cfg.get('halo_area',90)) for v,i in vis.items()}
    for lado,yaw in LADO.items():
        t,z=mapa(V,F,yaw);sil=ndi.binary_closing(t>=0,iterations=2)
        cand=[(v,m) for v in (('esq','dir') if lado in('esq','dir') else (lado,)) for m in ((0,1) if lado in ('esq','dir') else (0,))]
        if lado in cfg.get('de',{}): cand=[cfg['de'][lado]]
        L=[];sils=[sil]
        if corpo is not None and lado in('esq','dir') and len(corpo[1])<len(F): sils.append(ndi.binary_closing(mapa(corpo[0],corpo[1],yaw)[0]>=0,iterations=2))
        for v,m in cand:
            I=im[v][:,::-1].copy() if m else im[v]
            for q_,sl in enumerate(sils):
                M,iou=ajusta(sl,I);L.append((iou-.01*q_,v,m,M,I,sl))
        L.sort(key=lambda q:-q[0]);iou,v,m,M,I,sl=L[0]
        # espalha a cor por baixo do fundo antes de deformar
        A=I[...,3]>.75;A=ndi.binary_erosion(A,iterations=2);ix=ndi.distance_transform_edt(~A,return_distances=False,return_indices=True)
        J=I.copy();J[...,:3]=np.where(A[...,None],I[...,:3],I[ix[0],ix[1],:3])
        sz=(sil.shape[1],sil.shape[0]);w=cv2.warpAffine(I[...,3],M,sz,flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
        u=demons(sl,w);Y,X=np.mgrid[:sz[1],:sz[0]].astype(np.float32);x=X+u[...,0];y=Y+u[...,1]
        sx=M[0,0]*x+M[0,2];sy=M[1,1]*y+M[1,2]
        out=cv2.remap(J,sx.astype(np.float32),sy.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);out=np.clip(out,0,1)
        aa=cv2.remap(np.pad(I[...,3],1),(sx+1).astype(np.float32),(sy+1).astype(np.float32),1);iou2=((aa>.5)&sil).sum()/((aa>.5)|sil).sum()
        out[...,3]=aa;R[lado]=dict(img=out,z=z,t=t,sil=sil,iou=iou,iou2=iou2,de=(v,m))
        log(lado,'<-',v,'espelhada' if m else '', 'IoU %.3f -> %.3f'%(iou,iou2),'outras',[(a[1],a[2],round(a[0],3)) for a in L[1:]])
    return R

# ---------- forma ----------
RIG=('arma','espada','escudo','adaga','machado')
def amostra(V,F,n,seed=1):
    r=np.random.RandomState(seed);a=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)
    i=np.searchsorted(np.cumsum(a)/a.sum(),r.rand(n));i=np.minimum(i,len(F)-1);u=r.rand(n,2);s=u.sum(1)>1;u[s]=1-u[s];b=np.stack([1-u.sum(1),u[:,0],u[:,1]],1)
    return i,b
class Lupa:
    """aumenta uma esfera (rosto) para ganhar triângulos e textura; tem volta exata"""
    def __init__(s,c,r0=.17,r1=.34,k=1.7):
        s.c=np.array(c);r=np.linspace(0,3,3001);t=np.clip((r-r0)/(r1-r0),0,1);t=t*t*(3-2*t)
        d=k*(1-t)+t*1.;s.r=r;s.g=np.concatenate([[0],np.cumsum((d[1:]+d[:-1])/2*(r[1]-r[0]))])
    def ida(s,p): q=p-s.c;r=np.linalg.norm(q,axis=1);return s.c+q*(np.interp(r,s.r,s.g)/np.maximum(r,1e-9))[:,None]
    def volta(s,p): q=p-s.c;r=np.linalg.norm(q,axis=1);return s.c+q*(np.interp(r,s.g,s.r)/np.maximum(r,1e-9))[:,None]
def oclusao(D,DF,DN,A,n=72,R=.38):
    s=cena(D,DF);r=np.random.RandomState(3);i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th=np.pi*(1+5**.5)*i;U=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
    a=np.zeros(len(D));p=np.zeros(len(D));O=D+DN*.004
    for u in U:
        c=DN@u;j=np.where(c>.05)[0];hit=raio(s,O[j],np.repeat(u[None],len(j),0))['tfar']
        w=c[j]*(1+.35*u[1]);a[j]+=w*np.clip(np.where(hit<R,hit/R,1),0,1)**.7;p[j]+=w
    return difunde(A,a/np.maximum(p,1e-6),3)
def externa(v,f,lim,n=160):
    """tira a parede de dentro (membro oco): ponto de onde nenhum raio escapa não é visto nunca"""
    s=cena(v,f);N=normais(v,f);i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th=np.pi*(1+5**.5)*i;U=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1);U=U[U[:,1]>-.45]
    e=np.zeros(len(v));O=v+N*.003
    for u in U: c=N@u;j=np.where(c>.08)[0];e[j]+=raio(s,O[j],np.repeat(u[None],len(j),0))['primID']<0
    e/=len(U);A=viz(len(v),f);e=difunde(A,e,3);ok=e>lim;ok=difunde(A,ok.astype(float),3)>.35;fk=ok[f].any(1);f=f[fk]
    c=trimesh.graph.connected_component_labels(trimesh.Trimesh(v,f,process=False).face_adjacency,len(f));t=np.bincount(c);f=f[t[c]>max(60,.002*len(f))];return compacta(v,f)
def decima(v,f,w,alvo):
    if not BPY: return simplifica(v,f,alvo,5)
    t=f'cache/_{os.getpid()}';np.savez(t+'a.npz',v=v,f=f,w=w,alvo=alvo,fator=.55,inv=1)
    subprocess.run([BPY,__file__,'--decimar',t+'a.npz',t+'b.npz'],check=True,capture_output=True);b=np.load(t+'b.npz');os.remove(t+'a.npz');os.remove(t+'b.npz');return compacta(b['v'],b['f'])
def fatias(s,x,y):
    """trechos sólidos ao longo de z em (x,y)"""
    for dx,dy in [(0,0)]+[(r*np.cos(t),r*np.sin(t)) for r in (.02,.04,.065) for t in np.arange(8)*np.pi/4]:
        o=np.array([[x+dx,y+dy,3.]],np.float32);z=3.;h=[]
        for _ in range(24):
            r=raio(s,o,np.array([[0,0,-1.]],np.float32))
            if r['primID'][0]<0: break
            z=z-float(r['tfar'][0])-1e-4;h.append(z);o[0,2]=z
        if len(h)>=2: return x+dx,y+dy,[(b_,a_) for a_,b_ in zip(h[::2],h[1::2]) if a_-b_>.012]
    return x,y,[]
def ajeita(P0,nomes,v,f,cfg,k):
    """junta fora da carne volta para o meio do membro"""
    P=P0.copy();s=cena(v,f);ix={n:i for i,n in enumerate(nomes)};mov=[]
    for n in nomes:
        if not n.startswith(('braco','antebraco','mao','coxa','canela','raiz','coluna','peito','ombro')): continue
        i=ix[n];x,y,S=fatias(s,P0[i,0],P0[i,1])
        if not S: continue
        z=P0[i,2];S=[q for q in S if q[1]-q[0]>.03] or S;q=min(S,key=lambda q:max(q[0]-z,z-q[1],0)*10+abs((q[0]+q[1])/2-z));t=(z-q[0])/(q[1]-q[0])
        if t<.2 or t>.8: P[i]=[x,y,(q[0]+q[1])/2];mov.append(n)
    # tornozelo: fatia baixa de cada pé
    m=(v[:,1]>.09)&(v[:,1]<.17);p=v[m][:,[0,2]]
    if cfg.get('pes',True) and len(p)>40:
        c0=np.array([[p[:,0].max(),0],[p[:,0].min(),0]],float)
        for _ in range(12):
            g=np.linalg.norm(p[:,None]-c0,axis=2).argmin(1)
            if (g==0).sum()<8 or (g==1).sum()<8: break
            c0=np.array([p[g==0].mean(0),p[g==1].mean(0)])
        r=[np.percentile(np.linalg.norm(p[g==i]-c0[i],axis=1),85) for i in (0,1)]
        if max(r)<.13 and np.linalg.norm(c0[0]-c0[1])>.12:
            for i,l in ((0,'E'),(1,'D')): P[ix['pe'+l]]=[c0[i,0],P0[ix['pe'+l],1],c0[i,1]];mov.append('pe'+l)
    for n,p in cfg.get('juntas',{}).items(): P[ix[n]]=p;mov.append(n+'*')
    if mov: print(k,'juntas:',' '.join(mov))
    return P
RAIOS=dict(raiz=.15,coluna=.15,peito=.16,pescoco=.07,cabeca=.13,ombro=.085,braco=.075,antebraco=.055,mao=.05,coxa=.115,canela=.08,pe=.065)
def pesos_novos(v,w0,P,nomes,A,cfg):
    """peso por distância ao osso (na régua do raio do membro), só no corpo; pano, cabelo e asa guardam o que tinham"""
    ix={n:i for i,n in enumerate(nomes)};pano=[j for j,n in enumerate(nomes) if n.startswith(('capa','saia','cabelo','asa','escudo'))];W=np.zeros_like(w0);DN=np.full(w0.shape,9.)
    filho=dict(raiz='coluna',coluna='peito',peito='pescoco',pescoco='cabeca');
    for l in 'ED': filho.update({'ombro'+l:'braco'+l,'braco'+l:'antebraco'+l,'antebraco'+l:'mao'+l,'coxa'+l:'canela'+l,'canela'+l:'pe'+l})
    for n,i in ix.items():
        b=n[:-1] if n[-1] in 'ED' else n
        if b not in RAIOS: continue
        a=P[i];q=P[ix[filho[n]]] if n in filho else a+np.array([0,.18,0]) if n=='cabeca' else a+(a-P[ix['antebraco'+n[-1]]])/np.linalg.norm(a-P[ix['antebraco'+n[-1]]])*.11 if b=='mao' else a+np.array([0,-.06,.11])
        ab=q-a;t=np.clip((v-a)@ab/(ab@ab),0,1);d=np.linalg.norm(v-a-t[:,None]*ab,axis=1)/(RAIOS[b]*cfg.get('raios',{}).get(b,1));d=np.where((b=='pe')&(v[:,1]<a[1]+.05)&(np.hypot(v[:,0]-a[0],v[:,2]-a[2])<.27)&(np.hypot(v[:,0]-a[0],v[:,2]-a[2])<np.hypot(v[:,0]-P[ix['pe'+('D' if n[-1]=='E' else 'E')]][0],v[:,2]-P[ix['pe'+('D' if n[-1]=='E' else 'E')]][2])) if b=='pe' else False,np.minimum(d,.55),d)
        DN[:,i]=d;W[:,i]=1/np.maximum(d,.25)**6*(1 if b!='mao' else np.clip((2.6-d)/.5,0,1))
    W/=W.sum(1,keepdims=True);p=w0[:,pano].sum(1);p=np.clip((p-.25)/.4,0,1)
    W=W*(1-p[:,None]);wp=np.zeros_like(w0);wp[:,pano]=w0[:,pano];wp/=np.maximum(wp.sum(1,keepdims=True),1e-9);W+=wp*p[:,None]
    W[W<.05]=0;W/=W.sum(1,keepdims=True);W=difunde(A,W,cfg.get('mistura',45));return W/W.sum(1,keepdims=True),DN
def separa(v,f,w,nomes,cfg,k):
    """desgruda mão e antebraço da roupa de baixo: corta a cola e tapa os dois lados"""
    G=[('maoE','antebracoE'),('maoD','antebracoD'),('coxa','raiz','coluna','saia'),('canela','peE','peD'),('capa',)]
    P=np.stack([w[:,[i for i,n in enumerate(nomes) if n.startswith(g)]].sum(1) for g in G],1);A=viz(len(v),f)
    lab=np.concatenate([difunde(A,P,8),np.full((len(v),1),.34)],1).argmax(1);t=lab[f];tem=lambda i:(t==i).any(1)
    sai=np.zeros(len(f),bool)
    for a,b in cfg.get('cola',((0,2),(1,2),(0,3),(1,3),(3,4))): sai|=tem(a)&tem(b)
    if sai.sum()<8: return v,f,w
    fora=np.unique(f[sai])
    n0=len(v);f=f[~sai]
    # retalho miúdo que ficou solto entre os dois cortes sai
    tri=trimesh.Trimesh(v,f,process=False);c=trimesh.graph.connected_component_labels(tri.face_adjacency,len(f));ar=np.bincount(c,tri.area_faces);toca=np.zeros(len(ar),bool);bd=np.zeros(len(v),bool);bd[fora]=1;toca[np.unique(c[bd[f].any(1)])]=1
    ruim=toca&(ar<cfg.get('retalho',.012)*ar.sum());f=f[~ruim[c]];v,f,w=tapa(v,f,w);print(k,'cola cortada',sai.sum(),'tampa',len(v)-n0)
    return v,f,w
def tapa(v,f,w,aneis=6):
    E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);H=set(map(tuple,E.tolist()));prox={a:b for b,a in H if (a,b) not in H}
    V=[v];F=[f];Ws=[w];n=len(v);novo=[]
    while prox:
        a0=next(iter(prox));l=[a0]
        while True:
            b=prox.pop(l[-1],None)
            if b is None or b==a0: break
            l.append(b)
            if len(l)>4000: break
        if b!=a0 or len(l)<3: continue
        P=v[l];c=P.mean(0);wc=w[l].mean(0);k=len(l);ant=np.array(l)
        for r in range(1,aneis):
            t=r/aneis;V.append(P*(1-t)+c*t);Ws.append(w[l]*(1-t)+wc*t);at=np.arange(n,n+k);n+=k;q=np.roll(np.arange(k),-1)
            F.append(np.stack([ant,ant[q],at[q]],1));F.append(np.stack([ant,at[q],at],1));ant=at
        V.append(c[None]);Ws.append(wc[None]);q=np.roll(np.arange(k),-1);F.append(np.stack([ant,ant[q],np.full(k,n)],1));n+=1
    v2,f2,w2=np.concatenate(V),np.concatenate(F),np.concatenate(Ws)
    if len(v2)>len(v):
        A=viz(len(v2),f2);m=np.zeros(len(v2),bool);m[len(v):]=1;pert=m|((A@m.astype(float))>0)
        for i in range(60): x=.5*v2+.5*(A@v2);v2=np.where(m[:,None],x,np.where(pert[:,None],.8*v2+.2*x,v2));w2=np.where(m[:,None],.5*w2+.5*(A@w2),w2)
    return v2,f2,w2
BPY=os.environ.get('BLENDER_PY')
def forma(k,cfg):
    t0=time.time();h=ler(k);V,F,I,W=h['V'],h['F'],h['I'],h['W'];O=h['H']['rig']['ossos'];nomes=[o['n'] for o in O];P0=np.array([o['p'] for o in O]);B=len(O);ix={n:i for i,n in enumerate(nomes)}
    Wf=np.zeros((len(V),B));np.add.at(Wf,(np.repeat(np.arange(len(V)),4),I.ravel()),W.ravel())
    rig=[i for i,n in enumerate(nomes) if n.startswith(RIG)];wa=Wf[:,rig].sum(1)
    fa=(wa[F]>.5).all(1);mista=(wa[F]>.5).any(1)&~fa
    if 'nao_arma' in cfg:   # rosto que a pintura de pesos antiga deu para a espada volta a ser corpo
        q_=cfg['nao_arma'](*V[F].mean(1).T);fa&=~q_;mista&=~q_;print(k,'devolvidos ao corpo',int(q_.sum()))
    if cfg.get('arma_corpo'): fa[:]=False;mista[:]=False
    # corpo sem a arma; a cola mista com a mão fica no corpo só se não esticar longe da mão
    maos=[ix[n] for n in ('maoD','maoE') if n in ix]
    dm=np.min([np.linalg.norm(V[F].mean(1)-P0[m],axis=1) for m in maos],axis=0)
    fb=~fa&(~mista|(dm<.12))
    vb,ff=casca(V,F[fb],h=cfg.get('h',.007),t=cfg.get('t',.0068),fecha=cfg.get('fecha',.010),minfrac=cfg.get('minfrac',.004))
    vb,ff=simplifica(vb,ff,cfg.get('densa',210000),3);n1=len(ff);vb,ff=externa(vb,ff,cfg.get('foge',.012));print(k,'parede de dentro fora:',n1-len(ff),'de',n1)
    # ruído: normais originais desencontradas = tecido amassado pela simplificação antiga
    n0=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);n0/=np.linalg.norm(n0,axis=1,keepdims=True)+1e-12
    i,b=amostra(V,F[fb],400000);G=F[fb][i];ps=(V[G]*b[:,:,None]).sum(1);ns=n0[fb][i];kd=cKDTree(ps)
    _,q=kd.query(vb,k=48,workers=4);m=ns[q];M=np.einsum('nki,nkj->nij',m,m)/48;lam=np.linalg.eigvalsh(M)[:,2]
    A=viz(len(vb),ff);ru=np.clip((.93-lam)/.2,0,1)
    # pesos do esqueleto
    ws=(Wf[G]*b[:,:,None]).sum(1);ws[:,rig]=0;s=ws.sum(1);boa=s>(.35 if 'nao_arma' not in cfg else .8);kw=cKDTree(ps[boa]);ws=ws[boa]/s[boa][:,None]
    d,q=kw.query(vb,k=24,workers=4);g=np.exp(-(d/.014)**2)+1e-9;wv=np.zeros((len(vb),B))
    for a in range(24): wv+=ws[q[:,a]]*g[:,a:a+1]
    wv/=wv.sum(1,keepdims=True)
    fam=lambda *p:wv[:,[j for j,n in enumerate(nomes) if n.startswith(p)]].sum(1)
    prot=np.clip(fam('cabeca')+fam('mao')*1.2+fam('pe')*.0,0,1);prot=difunde(A,prot,4)
    mas=np.clip(fam('mao')*1.2,0,1);ru=difunde(A,ru,10)*(1-.85*mas);cbz=np.clip(fam('cabeca')*1.3-.15,0,1);forca=np.clip(.35*(1-.7*mas)+ru*1.1+.4*cbz,0,1)
    vb=taubin(vb,A,forca,cfg.get('alisa',26))
    vb=taubin(vb,A,np.clip(ru*1.3-.15,0,1),cfg.get('alisa2',40))
    wv=difunde(A,wv,14);wv/=wv.sum(1,keepdims=True)
    n0_=len(vb);modo=cfg.get('pesos','velho')
    if modo!='velho':
        P1=ajeita(P0,nomes,vb,ff,cfg,k)
        if modo=='perna':
            for n in nomes:
                if n.startswith(('coxa','canela','pe')) and n!='peito' and n!='pescoco': P0[ix[n]]=P1[ix[n]]
        else: P0=P1
        wn,dn=pesos_novos(vb,wv,P0,nomes,A,cfg)
        if modo=='perna':
            g=np.min([dn[:,ix[a+l]] for a in ('canela','pe') for l in 'ED'],axis=0);t=np.clip((1.45-g)/.25,0,1)*np.clip((P0[ix['canelaE']][1]+.06-vb[:,1])/.06,0,1);t=np.maximum(t,(np.min([dn[:,ix['peE']],dn[:,ix['peD']]],axis=0)<.6)&(vb[:,1]<.2));t=difunde(A,t,6)[:,None];wv=wv*(1-t)+wn*t
            # pano que tinha peso de perna sem estar na perna (capa colada na panturrilha): devolve ao pano
            pj=[i for i,n in enumerate(nomes) if n.startswith(('coxa','canela','peE','peD'))];lg=np.min(dn[:,pj],axis=1);f_=np.clip((1.9-lg)/.4,0,1);wv[:,pj]*=f_[:,None];s_=wv.sum(1);z_=s_<.12
            kd=cKDTree(vb[~z_]);_,q=kd.query(vb[z_]);wv[z_]=wv[~z_][q];wv/=wv.sum(1,keepdims=True);wv=difunde(A,wv,12)
        else: wv=wn
    vb,ff,wv=separa(vb,ff,wv,nomes,cfg,k)
    # pingentes: ilha pequena é rígida e segue o ponto mais perto do resto (ou da arma)
    tri=trimesh.Trimesh(vb,ff,process=False);c=trimesh.graph.connected_component_labels(tri.face_adjacency,len(ff));ar=np.bincount(c,tri.area_faces);cvv=np.zeros(len(vb),int);cvv[ff.ravel()]=np.repeat(c,3)
    gr=ar>.03*ar.sum();G_=gr[cvv];px=[vb[G_]];pw_=[wv[G_]]
    if fa.any(): px.append(V[wa>.5]);pw_.append(Wf[wa>.5])
    px=np.concatenate(px);pw_=np.concatenate(pw_);kd=cKDTree(px)
    for i in np.where(~gr)[0]:
        m=cvv==i;d,q=kd.query(vb[m]);wv[m]=pw_[q[d.argmin()]]
    ru=np.concatenate([ru,np.zeros(len(vb)-n0_)]);A=viz(len(vb),ff)
    cbz=np.clip(fam('cabeca')*1.3-.15,0,1)
    # centro da cabeça = centro do que o osso da cabeça move
    c_=fam('cabeca')>.6;cab=P0[ix['cabeca']]+np.array([0,.09,.03])
    if c_.sum()>50:
        pc=vb[c_];pc=pc[pc[:,1]<P0[ix['cabeca']][1]+.26];cab=np.array([*np.median(pc,axis=0)]);cab[1]=P0[ix['cabeca']][1]+.09
    # arma(s)
    pv,pf,pw,pr,parte=[vb],[ff],[wv],[ru],[np.zeros(len(vb),int)];tot=len(vb)
    if fa.any():
        vw,fw=casca(V,F[fa],h=.0045,t=cfg.get('ta',.0045),fecha=cfg.get('fecha_arma',.006),sig=.6,minfrac=.01)
        if len(fw)>40000: vw,fw=simplifica(vw,fw,40000,3)
        Aw=viz(len(vw),fw);vw=taubin(vw,Aw,np.full(len(vw),.6),cfg.get('alisa_arma',10))
        if cfg.get('esfera'):   # orbe facetado vira bola de verdade
            c_=np.median(vw,axis=0)
            for _ in range(6): r_=np.linalg.norm(vw-c_,axis=1);m_=abs(r_-np.percentile(r_,70))<.05;c_=c_+((vw[m_]-c_)*(1-np.median(r_[m_])/r_[m_])[:,None]).mean(0)*1.5
            R_=np.percentile(np.linalg.norm(vw-c_,axis=1),70);d_=vw-c_;r_=np.linalg.norm(d_,axis=1);k_=np.clip(1-abs(r_-R_)/(.45*R_),0,1)**.3;k_[r_<R_*1.12]=1;vw=c_+d_*((1-k_)+k_*R_/np.maximum(r_,1e-6))[:,None];print(k,'esfera',c_.round(3),round(float(R_),3))
        kv=cKDTree(V[wa>.5]);_,q=kv.query(vw);dono=Wf[wa>.5][:,rig].argmax(1)[q];ww=np.zeros((len(vw),B));ww[np.arange(len(vw)),np.array(rig)[dono]]=1
        pv.append(vw);pf.append(fw+tot);pw.append(ww);pr.append(np.zeros(len(vw)));parte.append(np.ones(len(vw),int))
    D=np.concatenate(pv);DF=np.concatenate(pf);DW=np.concatenate(pw);DR=np.concatenate(pr);DP=np.concatenate(parte)
    DN=normais(D,DF)
    # rosto: a forma antiga não tem feições, só calombos; a luz usa uma cabeça lisa e a pintura desenha o resto
    A_=viz(len(D),DF);sx=DN.copy()
    for i in range(70): sx=.5*sx+.5*(A_@sx)
    rd=D-(cab+[0,.0,-.03]);rd/=np.linalg.norm(rd,axis=1,keepdims=True)+1e-9;sx/=np.linalg.norm(sx,axis=1,keepdims=True)+1e-9
    mc=np.zeros(len(D));mc[:len(vb)]=np.clip(1.2-np.linalg.norm((vb-cab)/[1,1.1,1],axis=1)/.17,0,1)*cbz*cfg.get('rosto_liso',.9);mc=difunde(A_,mc,10)[:,None]
    DN=DN*(1-mc)+(sx*.4+rd*.6+np.array([0,.12,.3])*np.clip(.6+rd[:,2:],0,1))*mc;DN/=np.linalg.norm(DN,axis=1,keepdims=True)+1e-9
    AO=oclusao(D,DF,normais(D,DF),A_);AO=AO+(1-AO)*.55*mc[:,0]
    # malha leve: rosto e mãos ganham triângulos, dobra escondida perde
    lp=Lupa(cab,k=1.75)
    nb_=len(vb);cb=np.clip(1-(np.linalg.norm(vb-cab,axis=1)-.16)/.1,0,1);mo=np.clip(fam('mao')*1.4-.2,0,1)
    imp=np.clip(.42*np.clip(AO[:nb_]*3,0,1)+.6*cb+.35*mo,0,1)
    v,f=decima(vb,ff,imp,cfg.get('tris',11000));LP=np.zeros(len(v),int)
    if fa.any():
        v2,f2=simplifica(pv[1],pf[1]-tot,cfg.get('tris_arma',900),5);f=np.concatenate([f,f2+len(v)]);LP=np.concatenate([LP,np.ones(len(v2),int)]);v=np.concatenate([v,v2])
    # encosta a leve na densa e herda normal e peso
    L=[np.zeros_like(v),np.zeros((len(v),B))];Lr=np.zeros(len(v))
    for p in (0,1):
        a=np.where(DP==p)[0];c=np.where(LP==p)[0]
        if not len(a): continue
        kd=cKDTree(D[a]);d,q=kd.query(v[c],k=5,workers=4);g=1/(d+1e-4)**2;g/=g.sum(1,keepdims=True)
        L[0][c]=(DN[a][q]*g[:,:,None]).sum(1);L[1][c]=(DW[a][q]*g[:,:,None]).sum(1);Lr[c]=(DR[a][q]*g).sum(1)
    LN=L[0]/(np.linalg.norm(L[0],axis=1,keepdims=True)+1e-9)
    # triângulos com normal contrária à herdada: usa a própria
    ng=normais(v,f);r=(ng*LN).sum(1)<.2;LN[r]=ng[r]
    os.makedirs('cache',exist_ok=True)
    np.savez_compressed(f'cache/{k}-1.npz',D=D.astype(np.float32),DF=DF.astype(np.int32),DN=DN.astype(np.float32),DW=DW.astype(np.float32),DR=DR,DP=DP,L=v,LF=f.astype(np.int32),LN=LN,LW=L[1],LP=LP,LR=Lr,cab=cab,AO=AO,P0=P0)
    print(k,'densa',len(DF),'leve',len(v),len(f),'%.0fs'%(time.time()-t0),flush=True)
    a=barro(v,f,w=300,h=480,N=LN);n=barro(D,DF,yaws=(0,90,180,270),w=300,h=480,N=DN,C=lambda t,b:np.stack([(AO[DF[t]]*b).sum(1)]*3,1),luz=0)
    Image.fromarray(np.concatenate([a,n],0)).save(f'f/1-{k}.jpg',quality=85)

# ---------- tinta ----------
TX=1024
@nb.njit(fastmath=True)
def rasteriza(uv,F,n):
    T=np.full((n,n),-1,np.int32);B=np.zeros((n,n,3),np.float32)
    for f in range(len(F)):
        a=uv[F[f,0]]*n;b=uv[F[f,1]]*n;c=uv[F[f,2]]*n
        x0=max(0,int(min(a[0],b[0],c[0])-1));x1=min(n-1,int(max(a[0],b[0],c[0])+1));y0=max(0,int(min(a[1],b[1],c[1])-1));y1=min(n-1,int(max(a[1],b[1],c[1])+1))
        d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px=x+.5;py=y+.5
                w1=((px-a[0])*(c[1]-a[1])-(c[0]-a[0])*(py-a[1]))/d;w2=((b[0]-a[0])*(py-a[1])-(px-a[0])*(b[1]-a[1]))/d;w0=1-w1-w2
                m=min(w0,w1,w2)
                if m>=-1e-4 or (T[y,x]<0 and m>-.02):
                    T[y,x]=f;B[y,x,0]=w0;B[y,x,1]=w1;B[y,x,2]=w2
    return T,B
def interp(img,xy):
    n=len(xy);w=4096;m=-(-n//w)*w;q=np.zeros((m,2),np.float32);q[:n]=xy;q=q.reshape(-1,w,2)
    return cv2.remap(np.ascontiguousarray(img),q[...,0].copy(),q[...,1].copy(),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(m,-1)[:n]
def borra(a,m,s):
    """desfoque que não vaza para fora da máscara"""
    w=cv2.GaussianBlur(m.astype(np.float32),(0,0),s);r=cv2.GaussianBlur((a*(m[...,None] if a.ndim==3 else m)).astype(np.float32),(0,0),s)
    return r/np.maximum(w,1e-3)[...,None] if a.ndim==3 else r/np.maximum(w,1e-3)
def espalha(a,m):
    i=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True);return a[i[0],i[1]]
def escorre(D,A,Vc,Vw,it=80):
    ok=Vw>.06;C=np.where(ok[:,None],Vc/np.maximum(Vw,1e-6)[:,None],0);x=C.copy()
    kd=cKDTree(D[ok]);_,j=kd.query(D[~ok],k=6,workers=4);x[~ok]=C[ok][j].mean(1)
    for i in range(it): x=np.where(ok[:,None],C,A@x)
    return x
def gemeas(vis):
    a,b=vis['esq'].convert('RGB'),vis['dir'].convert('RGB')
    if a.size!=b.size: return False
    a,b=(np.asarray(i.resize((64,128))).astype(float) for i in (a,b));return abs(a-b[:,::-1]).mean()<8
def tinta(k,cfg):
    t0=time.time();h=ler(k);z=np.load(f'cache/{k}-1.npz');D,DF,DN,DP,AO=z['D'].astype(float),z['DF'],z['DN'].astype(float),z['DP'],z['AO'];L,LF,LN,LP=z['L'],z['LF'],z['LN'],z['LP']
    A=viz(len(D),DF)
    # ---- UV
    at=xatlas.Atlas();lp=Lupa(z['cab'],k=1.7);at.add_mesh(lp.ida(L).astype(np.float32),LF.astype(np.uint32),LN.astype(np.float32))
    co=xatlas.ChartOptions();co.max_iterations=4;co.max_cost=cfg.get('uvcusto',4.);co.normal_seam_weight=1.;co.normal_deviation_weight=1.2
    po=xatlas.PackOptions();po.resolution=TX;po.padding=5;po.bilinear=True;po.create_image=False
    at.generate(co,po);vm,F2,uv=at[0];uv=uv*np.array([at.width,at.height])/max(at.width,at.height);F2=F2.astype(np.int32)
    print(k,'uv',at.chart_count,'cartas',at.width,at.height,'uso %.2f'%at.utilization,'verts',len(vm),'%.0fs'%(time.time()-t0),flush=True)
    T,Bc=rasteriza(uv.astype(np.float64),F2,TX);M=T>=0;tf=F2[T[M]];bc=Bc[M].astype(float)
    P=(L[vm][tf]*bc[:,:,None]).sum(1);Nl=(LN[vm][tf]*bc[:,:,None]).sum(1);Nl/=np.linalg.norm(Nl,axis=1,keepdims=True)+1e-9;part=LP[vm][tf[:,0]]
    # ---- ponto correspondente na densa (vizinhos de normal parecida)
    q=np.zeros((len(P),4),int);g=np.zeros((len(P),4))
    for p in (0,1):
        a=np.where(DP==p)[0];c=np.where(part==p)[0]
        if not len(a) or not len(c): continue
        e=.035;kd=cKDTree(np.concatenate([D[a],DN[a]*e],1));d,j=kd.query(np.concatenate([P[c],Nl[c]*e],1),k=4,workers=4);q[c]=a[j];w=1/(d+1e-3)**2;g[c]=w/w.sum(1,keepdims=True)
    I=lambda x:(x[q]*(g[...,None] if x.ndim>1 else g)).sum(1)
    Nd=I(DN);Nd/=np.linalg.norm(Nd,axis=1,keepdims=True)+1e-9;Pd=P+Nl*np.clip(((I(D)-P)*Nl).sum(1,keepdims=True),-.012,.012)
    # ---- vistas
    if 'pinta' in cfg: h['vis']=cfg['pinta'](dict(h['vis']))
    R=registra(D[:],DF,h['vis'],h['H'].get('alfa'),cfg=cfg,corpo=(D,DF[(DP[DF]==0).all(1)]))
    Ns=DN.copy()
    for i in range(12): Ns=.5*Ns+.5*(A@Ns)
    Ns/=np.linalg.norm(Ns,axis=1,keepdims=True)+1e-9
    Cb=np.zeros((len(P),3));Ca=np.zeros((len(P),3));wb=np.zeros(len(P));wa=np.zeros(len(P));Vc=np.zeros((len(D),3));Vw=np.zeros(len(D));rel={}
    cab=np.clip(1-(np.linalg.norm(D-z['cab'],axis=1)-.15)/.08,0,1)
    gem=cfg.get('gemeas',gemeas(h['vis']))
    for lado,yaw in (('frente',0),('costas',180),('esq',90),('dir',270)):
        r=R[lado];y=np.radians(yaw);dv=np.array([np.sin(y),0,np.cos(y)]);img=r['img'].astype(np.float32)
        dentro=(img[...,3]>.6)&r['sil'];ed=ndi.distance_transform_edt(np.pad(dentro,1))[1:-1,1:-1];ed=np.clip((ed-1.5)/7,0,1).astype(np.float32)
        ed*=np.clip((r['img'][...,3]-.5)*2,0,1)
        baixa=borra(img[...,:3],(ed>.5),7);baixa=np.where((cv2.GaussianBlur((ed>.5).astype(np.float32),(0,0),7)>.01)[...,None],baixa,espalha(img[...,:3],ed>.5) if (ed>.5).any() else img[...,:3]).astype(np.float32)
        # visibilidade: raio saindo do ponto para a câmera
        cs=Ns@dv;j=np.where(cs>.02)[0];s=cena(D,DF);vis=np.zeros(len(D));vis[j]=(raio(s,D[j]+DN[j]*.006+dv*.004,np.repeat(dv[None],len(j),0))['primID']<0)
        vis=np.clip(difunde(A,vis,3)*1.5-.5,0,1)
        xy=proj(D,yaw);e_=interp(ed,xy)[:,0]
        conf=cfg.get('conf',{}).get(lado,1. if lado in('frente','costas') else .75)
        cc=np.full(len(D),conf);arma=DP==1
        if lado in('esq','dir'): cc[arma]*=cfg.get('conf_arma_lado',.03);cc*=1-cab*cfg.get('rosto_lado',.97 if gem else .7)
        if lado=='costas' and not cfg.get('arma_costas'): cc[arma]*=0
        fr=np.clip(cs,0,1)
        # perfil que discorda do que frente e costas mostram ali perto (braço ou arma pintados por cima do corpo) não entra
        if lado=='esq': base=escorre(D,A,Vc,Vw)
        if lado in('esq','dir'):
            pv=interp(baixa,xy);dif=np.linalg.norm((pv-base)*[.8,1,.8],axis=1);ac=np.exp(-(dif/cfg.get('acordo',.2))**2)
            cc*=np.clip(difunde(A,ac,10),0,1)*(cfg.get('copia',.35) if gem and lado=='esq' else 1)
        if lado=='frente': fr=np.clip(fr+cab*.3*(cs>-.1),0,1)
        ww=vis*e_*cc;w1=ww*fr**2.2;w2=ww*fr**7
        # na arma, a pintura da frente vale também para o verso
        if lado=='frente' and not cfg.get('arma_costas'): w1[arma]=np.maximum(w1[arma],.02+e_[arma]*.3);w2[arma]=np.maximum(w2[arma],.02+.3*e_[arma])
        pv=interp(baixa,xy);Vc+=pv*w1[:,None];Vw+=w1
        xt=proj(Pd,yaw);a=I(w1);b=I(w2);c=interp(img[...,:3],xt);l=interp(baixa,xt);Cb+=l*a[:,None];wb+=a;Ca+=(c-l)*b[:,None];wa+=b
    # ---- por baixo da capa: a roupa dá a volta no corpo, então o verso repete a pintura da frente na mesma altura
    if cfg.get('verso',True):
        r=R['frente'];fz=np.array([b.startswith(('capa','cabelo','asa')) for b in [o_['n'] for o_ in h['H']['rig']['ossos']]]);cp=z['DW'][:,fz].sum(1);xy=proj(D,0);u_=xy.round().astype(int);u_[:,0]=u_[:,0].clip(0,r['z'].shape[1]-1);u_[:,1]=u_[:,1].clip(0,r['z'].shape[0]-1)
        tf_=r['t'][u_[:,1],u_[:,0]];zf=4-r['z'][u_[:,1],u_[:,0]];dz=zf-D[:,2];ct=np.where(tf_>=0,cp[DF[np.maximum(tf_,0),0]],1)
        w_=((tf_>=0)&(dz>.004)&(dz<.42)&(cp<.4)&(ct<.4)&(DP==0)&(DP[DF[np.maximum(tf_,0),0]]==0)).astype(float)*np.clip((.10-Vw)/.06,0,1)*np.clip(-Ns[:,2]+.45,0,1);w_=np.clip(difunde(A,w_,6),0,1)*np.clip((.12-Vw)/.06,0,1)
        img=r['img'].astype(np.float32);dentro=(img[...,3]>.6)&r['sil'];bx=borra(img[...,:3],dentro,7).astype(np.float32);e_=interp(ndi.binary_erosion(dentro,iterations=5).astype(np.float32),xy)[:,0];w_*=e_
        Vc+=interp(bx,xy)*w_[:,None];Vw+=w_;xt=proj(Pd,0);a=I(w_);l=interp(bx,xt);c=interp(img[...,:3],xt);Cb+=l*a[:,None];wb+=a;Ca+=(c-l)*a[:,None];wa+=a
    # ---- zonas que nenhuma vista viu: cor escorre pela superfície
    x=escorre(D,A,Vc,Vw)
    # verso de chapa fina (dentro da capa): escurece levemente
    fill=I(x)
    f=np.clip(wb/.09,0,1)[:,None];cor=(Cb/np.maximum(wb,1e-5)[:,None])*f+fill*(1-f)
    cor=cor+Ca/np.maximum(wa,.05)[:,None]
    cor=np.clip(cor,0,1);ao=np.clip(I(AO),0,1)
    im=np.zeros((TX,TX,3),np.float32);im[M]=cor;im=espalha(im,M)
    # ---- luz pintada: tira parte do claro-escuro largo, guarda o desenho
    lum=(im*[.3,.59,.11]).sum(2).astype(np.float32)
    # ---- relevo: normais da densa + dobras da pintura
    a_,b_,c_=(L[vm][F2[:,i]] for i in range(3));ua,ub,uc=(uv[F2[:,i]] for i in range(3));e1,e2=b_-a_,c_-a_;d1,d2=ub-ua,uc-ua;de=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];de=np.where(abs(de)<1e-12,1e-12,de)[:,None]
    Tg=(e1*d2[:,1:]-e2*d1[:,1:])/de;Bt=(e2*d1[:,:1]-e1*d2[:,:1])/de   # dP/du, dP/dv (v para baixo na imagem)
    esc=np.linalg.norm(Tg,axis=1)/TX  # metros por texel
    t_=Tg[T[M]];b_t=Bt[T[M]];t_=t_-Nl*(t_*Nl).sum(1,keepdims=True);t_/=np.linalg.norm(t_,axis=1,keepdims=True)+1e-9;s=np.sign((np.cross(Nl,t_)*b_t).sum(1,keepdims=True));b_t=np.cross(Nl,t_)*s
    n=np.stack([(Nd*t_).sum(1),(Nd*b_t).sum(1),np.clip((Nd*Nl).sum(1),.15,1)],1)
    hh=borra(lum,M,.8)-borra(lum,M,7);hh=np.tanh(hh*5)/5
    mpt=np.zeros((TX,TX),np.float32);mpt[M]=np.clip(esc[T[M]],.0006,.02);mpt=espalha(mpt,M)
    gx=cv2.Sobel(hh,cv2.CV_32F,1,0,ksize=3)/8/mpt;gy=cv2.Sobel(hh,cv2.CV_32F,0,1,ksize=3)/8/mpt
    kk=cfg.get('relevo',.02);n[:,0]-=np.clip(gx[M]*kk,-.9,.9)*n[:,2];n[:,1]-=np.clip(gy[M]*kk,-.9,.9)*n[:,2]
    n/=np.linalg.norm(n,axis=1,keepdims=True);nm=np.zeros((TX,TX,3),np.float32);nm[...,2]=1;nm[M]=n;nm=espalha(nm,M)
    am=np.zeros((TX,TX),np.float32);am[M]=ao;am=espalha(am,M)
    pt=np.zeros((TX,TX),np.float32);pt[M]=part;pt=espalha(pt,M)
    pos=np.zeros((TX,TX,3),np.float32);pos[M]=P;pos=espalha(pos,M)
    np.savez(f'cache/{k}-2.npz',vm=vm,uv=uv,F=F2,cor=im,nm=nm,ao=am,parte=pt,M=M,T=T,pos=pos,w=np.array([wb.min()]))
    Image.fromarray((im*255).astype(np.uint8)).save(f'f/2-{k}-cor.png')
    ver(k);print(k,'assado %.0fs'%(time.time()-t0),flush=True)
def ver(k,arq=None,**kw):
    z=np.load(f'cache/{k}-1.npz');y=np.load(f'cache/{k}-2.npz');v=z['L'][y['vm']];n=z['LN'][y['vm']];F=y['F'];uv=y['uv'].astype(np.float32);ao=y['ao'];im=y['cor']
    def C(t,b):
        p=(uv[F[t]]*b[:,:,None]).sum(1)*TX-.5;return interp(im,p)*(.35+.65*interp(ao,p))
    a=barro(v,F,yaws=(0,40,90,140),w=430,h=700,N=n,C=C);b=barro(v,F,yaws=(180,220,270,320),w=430,h=700,N=n,C=C)
    Image.fromarray(np.concatenate([a,b],0)).save(arq or f'f/2-{k}.jpg',quality=86)

# ---------- peso ----------
def deforma(P,W,X):  # X: poses x ossos x 4x4 (coluna)
    H=np.concatenate([P,np.ones((len(P),1))],1);T=np.einsum('vb,pbij->pvij',W,X[:,:,:,:3],optimize=True);return np.einsum('pvji,vj->pvi',T,H,optimize=True)
def poses(k):
    d=json.load(open(f'cru/{k}-poses.json'));X=np.array(d['out']).reshape(len(d['nomes']),-1,4,4);O=json.load(open(f'cru/{k}.json'))['rig']['ossos'];P=np.load(f'cache/{k}-1.npz')['P0'];Y=X.copy();Q=np.zeros((len(X),len(O),3))
    for j,o in enumerate(O):
        R=X[:,j,:3,:3];i=o['pai'];Q[:,j]=P[j] if i<0 else Q[:,i]+np.einsum('pab,a->pb',X[:,i,:3,:3],P[j]-P[i]);Y[:,j,3,:3]=Q[:,j]-np.einsum('pab,a->pb',R,P[j])
    return d['nomes'],Y,d['ossos']
def arestas(F): e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);return np.unique(e,axis=0)
def pesa(k,cfg,log=True):
    z=np.load(f'cache/{k}-1.npz');D,DF,DP=z['D'].astype(float),z['DF'],z['DP'];W=z['DW'].astype(float);n,X,o=poses(k);L,F,LP=z['L'],z['LF'],z['LP']
    e=arestas(DF);l=np.linalg.norm(D[e[:,0]]-D[e[:,1]],axis=1);G=sp.coo_matrix((l,(e[:,0],e[:,1])),shape=(len(D),)*2).tocsr()
    s=W.sum(1);vazio=s<.05
    if vazio.any():
        kd=cKDTree(D[~vazio]);_,q=kd.query(D[vazio]);W[vazio]=W[~vazio][q]
    W/=W.sum(1,keepdims=True);A=viz(len(D),DF)
    b=DP==0;W=np.where(b[:,None],difunde(A,W,10),W)
    # leve herda da densa
    w=np.zeros((len(L),W.shape[1]))
    for p in (0,1):
        a=np.where(DP==p)[0];c=np.where(LP==p)[0]
        if len(a) and len(c):
            d,q=cKDTree(D[a]).query(L[c],k=5);g=1/(d+1e-4)**2;g/=g.sum(1,keepdims=True);w[c]=(W[a][q]*g[:,:,None]).sum(1)
    B=viz(len(L),F);ea=arestas(F);l0=np.linalg.norm(L[ea[:,0]]-L[ea[:,1]],axis=1)
    def mede(w):
        w4=quatro(w);Q=deforma(L,w4,X);l=np.linalg.norm(Q[:,ea[:,0]]-Q[:,ea[:,1]],axis=2);return (l/np.maximum(l0,.008)).max(0),(l-l0).max(0)
    for i in range(cfg.get('relaxa',36)):
        r,g=mede(w);m=(r>1.7)&(g>.03);h=np.zeros(len(L));np.maximum.at(h,ea[m].ravel(),1.);
        if i in(0,cfg.get('relaxa',36)-1) and log: print(k,'esticadas',m.sum(),'muito',((r>2.6)&(g>.07)).sum(),'maior %.2f m'%g.max())
        for _ in range(3): h=np.maximum(h,(B@h)*.95)
        h=np.clip(h,0,1)*(LP==0);w=w*(1-h[:,None])+h[:,None]*(.4*w+.6*(B@w));w/=w.sum(1,keepdims=True)
    w=quatro(w);r,g=mede(w);pano=[j for j,a in enumerate(o) if a.startswith(('capa','saia','asa','cabelo'))];pn=w[:,pano].sum(1);pe=(pn[ea[:,0]]>.25)|(pn[ea[:,1]]>.25)
    ruim=(r>np.where(pe,5,cfg.get('corta_r',3.2)))&(g>np.where(pe,.25,cfg.get('corta_g',.11)));S={tuple(x) for x in ea[ruim]}
    ft=np.array([any(tuple(sorted((f[a],f[b]))) in S for a,b in ((0,1),(1,2),(2,0))) for f in F])
    if log: print('  corta',ft.sum(),'triângulos de',len(F))
    # corta e tira ilhas miúdas que sobram
    F2=F[~ft];c=trimesh.graph.connected_component_labels(trimesh.Trimesh(L,F2,process=False).face_adjacency,len(F2));t=np.bincount(c);F2k=~ft;F2k[np.where(~ft)[0][t[c]<14]]=False
    np.savez(f'cache/{k}-3.npz',W=w,fica=F2k);return w,F2k
def quatro(w):
    i=np.argsort(-w,1)[:,4:];w=w.copy();np.put_along_axis(w,i,0,1);w[w<.02]=0;return w/w.sum(1,keepdims=True)
def verpose(k,quais=(('correr',2,200),('correr',8,160),('golpe0',2,30),('golpe1',2,200),('golpe2',2,150),('hab',2,0),('esp',2,180),('vitoria',0,20)),w=430,h=560):
    z=np.load(f'cache/{k}-1.npz');y=np.load(f'cache/{k}-2.npz');u=np.load(f'cache/{k}-3.npz');n,X,o=poses(k);vm=y['vm'];F=y['F'][u['fica']];uv=y['uv'].astype(np.float32);ao=y['ao'];im=y['cor']
    C=lambda t,b:interp(im,(uv[F[t]]*b[:,:,None]).sum(1)*TX-.5)*(.4+.6*interp(ao,(uv[F[t]]*b[:,:,None]).sum(1)*TX-.5))
    I=[]
    for nome,j,yaw in quais:
        p=[i for i,a in enumerate(n) if a==nome][j];x=X[p:p+1];V=deforma(z['L'],u['W'],x)[0][vm];N=deforma(z['L']+z['LN']*.01,u['W'],x)[0][vm]-V;N/=np.linalg.norm(N,axis=1,keepdims=True)
        I.append(barro(V,F,yaws=(yaw,),w=w,h=h,N=N,C=C,alt=2.9,cy=1.15,pitch=12))
    m=len(I)//2;return np.concatenate([np.concatenate(I[:m],1),np.concatenate(I[m:],1)],0)

# ---------- material e pacote ----------
NG=12
def grupos(k,n=NG):
    y=np.load(f'cache/{k}-2.npz');M=y['M'];c=cv2.GaussianBlur(y['cor'],(0,0),1.6)[M];lab=rgb2lab(c).astype(np.float32);x=lab*[.55,1,1]
    r=np.random.RandomState(2);s=x[r.choice(len(x),60000)].astype(np.float32);cv2.setRNGSeed(3)
    _,_,ce=cv2.kmeans(s,n,None,(3,60,.1),3,cv2.KMEANS_PP_CENTERS);o=np.argsort(ce[:,0]);ce=ce[o]
    np.save(f'cache/{k}-ce.npy',ce);return ce
def perto(k,ce,cor):
    lab=(rgb2lab(cor)*[.55,1,1]).astype(np.float32);d=np.stack([((lab-c)**2).sum(-1) for c in ce],-1);return d
def cartela(k):
    ce=grupos(k);CENTROS[k]=ce.round(1).tolist();y=np.load(f'cache/{k}-2.npz');z=np.load(f'cache/{k}-1.npz');v=z['L'][y['vm']];F=y['F'];uv=y['uv'].astype(np.float32)
    g=perto(k,ce,cv2.GaussianBlur(y['cor'],(0,0),1.6)).argmin(-1).astype(np.uint8)
    pal=np.array([[1,0,0],[0,1,0],[.1,.3,1],[1,1,0],[1,0,1],[0,1,1],[1,.5,0],[.5,0,1],[1,1,1],[.45,.45,.45],[0,.45,.2],[.6,.3,.1]])
    def pega(t,b): p=(uv[F[t]]*b[:,:,None]).sum(1)*TX;return p.astype(int).clip(0,TX-1)
    Cg=lambda t,b:pal[g[tuple(pega(t,b)[:,::-1].T)]];Cc=lambda t,b:y['cor'][tuple(pega(t,b)[:,::-1].T)]
    w,h=230,380;a=[barro(v,F,yaws=(0,180),w=w,h=h,C=c,luz=0) for c in (Cc,Cg)];im=Image.fromarray(np.concatenate(a,1));from PIL import ImageDraw;d=ImageDraw.Draw(im);d.text((4,4),k,fill=(255,255,0))
    m=np.bincount(g[y['M']],minlength=len(ce))/y['M'].sum()
    for i in range(len(ce)): d.rectangle([4,20+i*26,18,42+i*26],fill=tuple(int(q*255) for q in pal[i]));d.rectangle([18,20+i*26,34,42+i*26],fill=tuple(int(q) for q in y['cor'][y['M']][g[y['M']]==i].mean(0)*255));d.text((36,24+i*26),f'{i} {m[i]*100:.0f}%',fill=(255,255,255))
    return np.array(im)
SAI = os.path.join(RAIZ, 'js', 'data', 'herois3d', '')
CENTROS = json.load(open(os.path.join(AQUI, 'assar-heroi-cores.json')))   # centro (Lab) de cada família de cor, na ordem das letras de CFG
def suave(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def material(k,cfg):
    y=np.load(f'cache/{k}-2.npz');z=np.load(f'cache/{k}-1.npz');u=np.load(f'cache/{k}-3.npz');M,T,pos=y['M'],y['T'],y['pos'];cor=y['cor'];o=[q['n'] for q in ler(k)['H']['rig']['ossos']]
    ce=np.array(CENTROS[k],np.float32);cc=cfg.get('classes','B'*len(ce));d=perto(k,ce,cv2.GaussianBlur(cor,(0,0),cfg.get('borra',1.6)));p=np.exp(-d/(2*6.**2)).astype(np.float32);p/=p.sum(-1,keepdims=True)+1e-9
    for i in range(p.shape[-1]): p[...,i]=borra(p[...,i],M,2.2)
    p**=2;p/=p.sum(-1,keepdims=True)+1e-9
    sel=lambda l:p[...,[i for i,c in enumerate(cc) if c in l]].sum(-1).astype(np.float32)
    # osso dominante por texel: separa pele de bronze
    W=u['W'];vm=y['vm'];F=y['F'];b=np.zeros(M.shape+(len(o),),np.float32) if False else None
    grp={n:np.array([a.startswith(tuple(v)) for a in o],float) for n,v in dict(cab=('cabeca','pescoco'),mao=('mao','antebraco'),braco=('braco','ombro'),perna=('coxa','canela'),pe=('pe',),tronco=('raiz','coluna','peito'),pano=('capa','saia'),cabelo=('cabelo',),arma=('arma','espada','escudo')).items()}
    grp['pe'][[i for i,a in enumerate(o) if a.startswith('peito') or a.startswith('pescoco')]]=0
    Tx=y['T'];tf=F[Tx[M]];R={}
    for n,g in grp.items(): q=np.zeros(M.shape,np.float32);q[M]=(W@g)[vm][tf].mean(1);R[n]=espalha(q,M)
    yy,xx,zz=pos[...,1],pos[...,0],pos[...,2];arma=y['parte']>.5
    metal=sel('M');A=sel('A');B=sel('B');pele=sel('P')
    # M minúsculo: metal só fora de pele nua (as regiões de pele vêm no cfg)
    m2=sel('m');reg=np.clip(sum(R[r] for r in cfg.get('pele',['cab','mao'])),0,1) if cfg.get('pele',True) else 0
    if 'pele_f' in cfg: reg=cfg['pele_f'](xx,yy,zz,R)*1.
    reg=np.where(arma,0,reg);metal=metal+m2*(1-reg);pele=pele+m2*reg
    # 'a': pano só nas regiões de capa/saia/cabelo; 'x': pano ali, metal no resto (couro de boi do Leandros)
    rp=suave(np.clip(R['pano']+(R['cabelo'] if cfg.get('cabelo_pano') else 0),0,1),.3,.6)*(~arma);A=A+(sel('a')+sel('x'))*rp;metal=metal+sel('x')*(1-rp)*(1-reg)
    f=1-np.clip(R['cabelo']*1.15,0,1)*(0 if cfg.get('cabelo_pano') else 1);A*=f;B*=f;metal*=f
    # rosto nunca vira metal nem muda de tinta
    ct=z['cab'];rosto=np.clip(1.25-np.linalg.norm((pos-ct)/[1,1.15,1],axis=2)/.155,0,1);rosto=suave(rosto,0,.35)*cfg.get('rosto',1.)*(~arma)
    f=1-rosto;metal*=f;A*=f;B*=f
    if 'metal_f' in cfg: metal=np.clip(cfg['metal_f'](xx,yy,zz,R,metal,cor),0,1);A*=1-metal;B*=1-metal
    pano=np.where(A+B>.5,np.where(A>B,1.,.5),0.)*np.clip((A+B)*1.6-.3,0,1);pano=np.where(A>B,np.maximum(pano,.5*((A+B)>.5)),pano)
    pano=cv2.GaussianBlur(pano.astype(np.float32),(0,0),.8)
    luz=np.zeros(M.shape,np.float32)
    if 'luz_f' in cfg: luz=np.clip(cfg['luz_f'](xx,yy,zz,R,cor,arma),0,1).astype(np.float32);luz=cv2.GaussianBlur(luz,(0,0),1.)
    metal=metal*(1-luz)
    return espalha(np.stack([metal,pano,luz],-1).astype(np.float32),M),R
def pano_peso(k,cfg,W,L,LF,o):
    """quanto cada ponto balança: longe do corpo e perto da barra"""
    P0=np.array([q['p'] for q in ler(k)['H']['rig']['ossos']]);ix={n:i for i,n in enumerate(o)};f=lambda *p:W[:,[j for j,n in enumerate(o) if n.startswith(p)]].sum(1)
    c=f('capa','saia');cb=f('cabelo');topo=P0[ix['peito']][1]+.1;y=L[:,1]
    s=c*np.clip((topo-y)/(topo-.25),0,1)**1.3
    s=np.maximum(s,cb*np.clip((P0[ix['cabeca']][1]+.1-y)/.7,0,1)*.6)
    if 'balanco_f' in cfg: s=np.maximum(s,cfg['balanco_f'](L[:,0],L[:,1],L[:,2],f))
    s*=1-np.clip(f('arma','espada','escudo')+f('mao','antebraco')*.7,0,1)
    A=viz(len(L),LF);return np.clip(difunde(A,s,6),0,1)
def webp(a,q,n=None,met=6):
    i=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    if n and n!=i.width: i=i.resize((n,n),Image.LANCZOS)
    b=io.BytesIO();i.save(b,'WEBP',quality=q,method=met);return b.getvalue()
def ordena(F,n):
    """triângulos em sequência de vizinhança e pontos na ordem de uso: índices e diferenças pequenos"""
    m=trimesh.Trimesh(np.zeros((n,3)),F,process=False);adj=[[] for _ in F]
    e={}
    for i,t in enumerate(F.tolist()):
        for a,b in ((0,1),(1,2),(2,0)):
            c=(min(t[a],t[b]),max(t[a],t[b]));j=e.pop(c,None)
            if j is None: e[c]=i
            else: adj[i].append(j);adj[j].append(i)
    vis=np.zeros(len(F),bool);O=[]
    for s in range(len(F)):
        if vis[s]: continue
        st=[s]
        while st:
            t=st.pop()
            if vis[t]: continue
            vis[t]=1;O.append(t);st+=[j for j in adj[t] if not vis[j]]
    F=F[O];_,pri=np.unique(F.ravel(),return_index=True);ord_=F.ravel()[np.sort(pri)];nv=np.full(n,-1);nv[ord_]=np.arange(len(ord_));return nv[F],ord_
def pacote(k,cfg):
    y=np.load(f'cache/{k}-2.npz');z=np.load(f'cache/{k}-1.npz');u=np.load(f'cache/{k}-3.npz');H=ler(k)['H'];o=[q['n'] for q in H['rig']['ossos']]
    mat,R=material(k,cfg);F=y['F'][u['fica']];F,od=ordena(F,len(y['vm']));vm=y['vm'][od];uv=y['uv'][od]
    # pontos de forma na ordem de uso
    _,pri=np.unique(vm,return_index=True);g=vm[np.sort(pri)];inv=np.full(len(z['L']),-1);inv[g]=np.arange(len(g));de=inv[vm]
    L,N,W=z['L'][g],z['LN'][g],quatro(u['W'])[g];S=pano_peso(k,cfg,u['W'],z['L'],z['LF'],o)[g]
    mn,mx=L.min(0),L.max(0);Q=np.round((L-mn)/(mx-mn)*65535).astype(np.int64)
    n=N/np.abs(N).sum(1,keepdims=True);x,yy=n[:,0].copy(),n[:,1].copy();neg=n[:,2]<0;sg=lambda v:np.where(v<0,-1,1);x[neg],yy[neg]=((1-abs(n[:,1]))*sg(n[:,0]))[neg],((1-abs(n[:,0]))*sg(n[:,1]))[neg];oc=np.round((np.stack([x,yy],1)+1)*127.5).clip(0,255).astype(np.int64)
    I=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,I,1);w/=w.sum(1,keepdims=True);w8=np.floor(w*255+.5).astype(np.int64);w8[:,0]+=255-w8.sum(1);I=np.where(w8>0,I,0)
    bs=[]
    def c8(a): bs.append(np.diff(a,prepend=0).astype(np.int64)%256)
    def r8(a): bs.append(a)
    def c16(a): d=(np.diff(a,prepend=0)+32768)%65536-32768;q=np.where(d>=0,2*d,-2*d-1);bs.extend([q&255,q>>8])
    for i in range(3): c16(Q[:,i])
    for i in range(2): c8(oc[:,i])
    for i in range(4): r8(I[:,i])
    for i in range(3): r8(w8[:,i])
    c8(np.round(S*255).astype(np.int64));c16(de)
    for i in range(2): c16(np.round(uv[:,i]*65535/16).astype(np.int64)*16)
    hw=0;q=np.zeros(F.size,np.int64)
    for i,v in enumerate(F.ravel()):
        q[i]=hw-v
        if v==hw: hw+=1
    bs.extend([q&255,q>>8]);raw=np.concatenate(bs).astype(np.uint8).tobytes()
    c=zlib.compressobj(9,zlib.DEFLATED,-15,9);zp=c.compress(raw)+c.flush()
    nr=np.concatenate([y['nm'][...,:2]*.5+.5,(y['ao'][...,None])],-1)
    cor=y['cor'].copy()
    # nitidez de dobra: realça o contraste médio da pintura (tecido e metal), sem mexer no rosto
    l=(cor*[.3,.59,.11]).sum(2).astype(np.float32);dl=np.clip(l-borra(l,y['M'],11),-.16,.16)*cfg.get('dobra',.55);rs_=np.clip(1.3-np.linalg.norm(y['pos']-z['cab'],axis=2)/.17,0,1);dl*=1-rs_
    cor=np.clip(cor*(1+dl/np.maximum(l,.12))[...,None],0,1)
    if 'cor_f' in cfg: cor=cfg['cor_f'](cor,mat,y['pos'])
    lim=cfg.get('kb',452)*1024
    for ql in (84,80,76,72,68,64,58,52,47,42):
        t=dict(cor=webp(cor,ql),nrm=webp(nr,min(ql,66),512),mat=webp(mat,46,512));tot=sum(map(len,t.values()))
        if (tot+len(zp))*4/3+3500<lim: break
    b64=lambda b:base64.b64encode(b).decode()
    J=dict(nv=len(g),nr=len(vm),nt=len(F),caixa=[[round(float(v),5) for v in mn],[round(float(v),5) for v in mx]],ossos=[dict(n=q['n'],pai=q['pai'],p=[round(float(v),4) for v in p]) for q,p in zip(H['rig']['ossos'],z['P0'] if 'P0' in z else [q['p'] for q in H['rig']['ossos']])],arma=cfg.get('arma',H['arma']),luz=cfg.get('luz'),forca=cfg.get('forca',2.4),malha=b64(zp),**{n:'data:image/webp;base64,'+b64(b) for n,b in t.items()})
    s='/* GERADO por tools/assar-heroi.py - nao editar a mao. Corpo novo de "%s" (js/personagens/pele3d.js): superfície refeita, %d triângulos, cor, relevo e material assados. */\n(window.PELE3D_DADOS = window.PELE3D_DADOS || {}).%s = %s;\n'%(k,len(F),k,json.dumps(J,separators=(',',':')))
    open(SAI+k+'-pele.js','w').write(s);print(k,'pacote %d KB'%(len(s)//1024),'malha',len(zp)//1024,'cor',len(t['cor'])//1024,'nrm',len(t['nrm'])//1024,'mat',len(t['mat'])//1024,'q',ql,'pontos',len(g),len(vm),'tri',len(F),flush=True)
    Image.fromarray(np.concatenate([(np.clip(a,0,1)*255).astype(np.uint8)[::2,::2] for a in (cor,nr,mat)],1)).save(f'f/5-{k}.jpg')

# ---------- ajustes por herói ----------
# classes: uma letra por família de cor (cartela) — A pano principal, B pano secundário, M metal, m metal fora da pele nua,
# P protegido (pele, couro, cabelo), a pano só na capa, x pano na capa e metal no resto. pesos: velho | perna | novo.
c01=lambda x:np.clip(x,0,1)
ciano=lambda c:c01((np.minimum(c[...,1],c[...,2])-c[...,0])*2.6-.25)
roxo=lambda c:c01((c[...,2]-c[...,1])*3-.35)
quente=lambda c:c01((c[...,0]-c[...,2])*1.6-.35)*c01(c[...,0]*2-.7)
def capa_limpa(vis):
    """Aurélios: o verso pintado mostra um saiote de metal no lugar da capa; a metade boa da capa é espelhada para o meio"""
    import cv2
    from PIL import Image
    a=np.array(vis['costas'].convert('RGBA')).astype(np.float32);H,W=a.shape[:2];X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
    u=X/W;v=Y/H;m=np.where(u<.5,u,1-u);sx=(.03+m*.60)*W+0*Y;b=cv2.remap(a,sx.astype(np.float32),Y,cv2.INTER_LINEAR);b=b*np.array([1,1,1,1],np.float32)
    t=c01((v-.40)/.09)[...,None];t=t*(b[...,3:]>200);o=a*(1-t)+b*t;o[...,3]=a[...,3];vis['costas']=Image.fromarray(o.clip(0,255).astype(np.uint8),'RGBA');return vis
def nua(R,y,alto=.72,extra=()): return c01(R['cab']+R['braco']+R['perna']*(y>alto)+sum(R[e] for e in extra))
CFG=dict(
 hades=dict(halo=0,classes='BMAPAAABMAPM',pele=['cab'],luz=[.08,1.,.72],forca=1.9,luz_f=lambda x,y,z,R,c,a:ciano(c)*1.3*(y>1.35)*(y<1.75)*(abs(x)<.2)*(z>0)),
 zeus=dict(halo=.965,halo_area=900,classes='AAABBmmBMBMB',pele_f=lambda x,y,z,R:nua(R,y),luz=[1.,.78,.28],forca=2.,luz_f=lambda x,y,z,R,c,a:a*quente(c)*np.maximum(c01((y-1.9)/.1),c01((.3-y)/.1))*.8),
 poseidon=dict(halo=0,classes='BAABPMABMMPM',pele_f=lambda x,y,z,R:nua(R,y,9)),
 perseu=dict(halo=0,classes='PAAmBAmMBPmB',pele_f=lambda x,y,z,R:nua(R,y)),
 hercules=dict(halo=0,classes='PPBBPaBAAPPA',pele=['cab'],metal_f=lambda x,y,z,R,m,c:np.maximum(m,c01((c[...,0]-.38)*5)*(c[...,0]-c[...,2]>.18)*np.maximum((R['pano']<.3)*(y>.99)*(y<1.17)*(abs(x)<.3)*(z>0),(R['mao']>.45)*(y>1.08)*(y<1.27)*.8))),
 panaceia=dict(halo=0,classes='PPPmPPmABBAB',pele=['cab','mao','braco','cabelo'],luz=[.35,1.,.55],forca=1.6),
 phaedra=dict(halo=0,classes='BBABAPPmPAMP',pele=['cab','mao','braco'],luz=[.62,.18,1.],forca=2.1,luz_f=lambda x,y,z,R,c,a:a*roxo(c)),
 thalassa=dict(halo=0,classes='PPPAPPmAPBBB',pele=['cab','mao','braco','perna']),
 theron=dict(pesos='perna',classes='BBBBAPBPAAPA',luz=[.16,.72,1.],forca=2.3,
   luz_f=lambda x,y,z,R,c,a:np.where(a,ciano(c)*c01((y-1.72)/.06),ciano(c)*(R['mao']>.45)*(x>.3)*.8)),
 chloris=dict(classes='PABmBPAmABBB',pele=['cab','mao','braco'],luz=[1.,.36,.62],forca=1.7,luz_f=lambda x,y,z,R,c,a:a*c01((y-2.0)/.05)*c01((c[...,0]-c[...,1])*4-.2),fecha=.02,t=.0085,alisa=50,alisa2=130),
 erebos=dict(classes='AAAABBMBBMPP',pele=['cab','mao'],luz=[.34,.05,1.],forca=2.4,luz_f=lambda x,y,z,R,c,a:a*c01(.12+roxo(c)),esfera=True,conf_arma_lado=0,fecha=.013),
 nyxara=dict(classes='BBBBAAmAAPAP',pele=['mao','braco','perna'],luz=[.50,.16,1.],forca=2.3,luz_f=lambda x,y,z,R,c,a:a*roxo(c)*c01((y-1.55)/.06)),
 kallias=dict(pesos='novo',classes='BBAABAmAPAPM',pele=['cab','mao','braco','tronco'],luz=[1.,.24,.03],forca=2.2,
   luz_f=lambda x,y,z,R,c,a:a*c01((x+.33)/.05)*(.35+.65*c01(c[...,0]*1.3-.2))),
 leandros=dict(fecha_arma=.02,pesos='novo',classes='PBxxxxBBmxAA',pele_f=lambda x,y,z,R:nua(R,y,.62),metal_f=lambda x,y,z,R,m,c:np.where((x>.24)&(R['arma']>.4),m*c01((c[...,0]-c[...,2]-.22)*5),m),acordo=.14),
 nikias=dict(fecha_arma=.04,pesos='novo',classes='BBAMBMMAMMAA',pele=['cab']),
 aurelios=dict(classes='BBmmmmxxMxxx',pele=['cab'],luz=[1.,.74,.26],forca=1.8,luz_f=lambda x,y,z,R,c,a:a*quente(c)*(abs(x-.45)<.2)*.7,pesos='perna',nao_arma=lambda x,y,z:(x>-.36)&(x<.28)&(z>.165)&(y>1.7),halo=.985,halo_area=500,fecha=.016,t=.008,alisa=60,alisa2=140,pinta=capa_limpa,conf=dict(esq=.35,dir=.5),copia=1.),
 helion=dict(classes='AAABmAmBmMBM',pele_f=lambda x,y,z,R:nua(R,y,.62),luz=[1.,.56,.12],forca=1.9,luz_f=lambda x,y,z,R,c,a:a*quente(c)*c01((y-1.35)/.1)*.75,pesos='perna',cola=((0,2),(1,2))),
)


if __name__ == '__main__':
    K = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--cartela' in sys.argv:
        saida = os.path.join(RAIZ, K.pop(0)); G = [cartela(k) for k in K]; G += [np.zeros_like(G[0])] * (len(G) % 2)
        Image.fromarray(np.concatenate([np.concatenate(G[i:i + 2], 1) for i in range(0, len(G), 2)], 0)).save(saida); json.dump(CENTROS, open(os.path.join(AQUI, 'assar-heroi-cores.json'), 'w')); sys.exit(0)
    for k in (list(CFG) if K == ['todos'] else K):
        c = CFG[k]; forma(k, c); tinta(k, c); pesa(k, c); Image.fromarray(verpose(k)).save(f'f/3-{k}.jpg', quality=85); pacote(k, c)
