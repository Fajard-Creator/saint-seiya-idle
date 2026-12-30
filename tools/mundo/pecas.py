# junta tudo em sai/mundo.bin : [u32 tam][json][dados]; y para cima, frente +z, metros
import bpy,sys,math,json,os,numpy as np,mathutils
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
R=sys.argv[1];rg=np.random.default_rng(9);OUT={};n3=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
def poe(v,f):
    f=np.asarray(f);m=bpy.data.meshes.new('m');m.vertices.add(len(v));m.vertices.foreach_set('co',np.asarray(v,np.float32).ravel());m.loops.add(f.size);m.loops.foreach_set('vertex_index',f.ravel().astype(np.int32));m.polygons.add(len(f));m.polygons.foreach_set('loop_start',np.arange(0,f.size,f.shape[1]));m.polygons.foreach_set('loop_total',np.full(len(f),f.shape[1]));m.update();m.validate();o=bpy.data.objects.new('m',m);bpy.context.scene.collection.objects.link(o);return o
def tira(o):
    m=o.data;m.calc_loop_triangles();v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);f=np.empty(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('vertices',f);return v.reshape(-1,3).astype(float),f.reshape(-1,3)
def nor(v,f):
    a=v[f];n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);o=np.zeros_like(v)
    for k in range(3): np.add.at(o,f[:,k],n)
    return n3(o)
def compacta(v,f,*x):
    u,i=np.unique(f,return_inverse=True);return (v[u],i.reshape(f.shape),*[a[u] for a in x])
def dizima(v,f,alvo,junta=1e-4):
    limpa();o=poe(v,f);bpy.context.view_layer.objects.active=o
    if junta: w=o.modifiers.new('w','WELD');w.merge_threshold=junta
    d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,alvo/len(f));d.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=bpy.data.meshes.new_from_object(e);q=bpy.data.objects.new('q',m);V,F=tira(q)
    # normais da malha cheia
    N=nor(v,f);k=KDTree(len(v));[k.insert(p,i) for i,p in enumerate(v)] if len(v)<260000 else [k.insert(v[i],i) for i in range(0,len(v),3)];k.balance();nk=nor(V,F);O=np.zeros_like(V)
    for i,p in enumerate(V):
        for _,j,_ in k.find_n(p,6): O[i]+=N[j]
    O=n3(O);O=np.where((O*nk).sum(1,keepdims=True)<.2,nk,n3(O*.75+nk*.25));V,F,O=compacta(V,F,O);return V,F,O
def ao(v,f,n,raios=40,dist=None,chao=None):
    d=dist or .45*np.linalg.norm(v.max(0)-v.min(0));vv=v;ff=f
    if chao is not None: b=len(v);e=60*d;vv=np.vstack([v,[[-e,chao,-e],[e,chao,-e],[e,chao,e],[-e,chao,e]]]);ff=np.vstack([f,[[b,b+2,b+1],[b,b+3,b+2]]])
    t=BVHTree.FromPolygons(vv.tolist(),ff.tolist());g=np.random.default_rng(1);D=n3(g.normal(size=(raios,3)));o=np.zeros(len(v))
    for i in range(len(v)):
        q=D*np.sign(D@n[i])[:,None];w=q@n[i];p=mathutils.Vector(v[i]+n[i]*d*.004);s=0
        for k in range(raios):
            h=t.ray_cast(p,q[k],d);s+=w[k]*(1 if h[0] is None else min(1,(h[3]/d))**.7)
        o[i]=s/w.sum()
    return np.clip(o,0,1)
def guarda(nome,v,f,n=None,cor=(1,1,1),mat=(1,0,0,1),A=None,uv=None,raios=40,chao=None,dist=None,duro=False,cru=None):
    v=np.asarray(v,float);f=np.asarray(f)
    if duro: v=v[f].reshape(-1,3);cor=np.broadcast_to(np.asarray(cor,float),(f.max()+1,3))[f].reshape(-1,3);mat=np.broadcast_to(np.asarray(mat,float),(f.max()+1,4))[f].reshape(-1,4);f=np.arange(len(v)).reshape(-1,3);n=None
    if n is None: n=nor(v,f)
    if cru is None:
        if A is None: A=ao(v,f,n,raios,dist,chao)
        c=np.c_[np.broadcast_to(np.asarray(cor,float),(len(v),3)),A];m=np.broadcast_to(np.asarray(mat,float),(len(v),4))
    else: c,m=cru,np.zeros((len(v),4))
    for q,w in(('v',v),('n',n),('c',c),('m',m),('uv',uv)):
        if w is not None and not np.isfinite(w).all(): print('NAN',nome,q,(~np.isfinite(w)).sum())
    n=np.nan_to_num(n);c=np.nan_to_num(c);uv=None if uv is None else np.nan_to_num(uv)
    OUT[nome]=dict(v=v,f=f,n=n,c=np.clip(c,0,1),m=np.clip(m,0,1),uv=uv);print(nome,len(v),len(f),np.round(v.min(0),2),np.round(v.max(0),2),flush=True)
def ph(n,ob=None,mt=None):
    limpa();bpy.ops.import_scene.gltf(filepath=f'{R}/mod/{n}/{n}.gltf');bpy.context.view_layer.update();o=[x for x in bpy.context.scene.objects if x.type=='MESH' and (ob is None or x.name.startswith(ob))][0];m=o.data;v,f=tira(o)
    if mt is not None:
        i=np.empty(len(m.loop_triangles),np.int32);m.loop_triangles.foreach_get('material_index',i);print([x.name for x in m.materials]);f=f[i==mt];v,f=compacta(v,f)
    M=np.array(o.matrix_world);v=v@M[:3,:3].T+M[:3,3];return np.c_[v[:,0],v[:,2],-v[:,1]],f
# ---------------------------------------------------------------- formas
class G:
    def __init__(s): s.v,s.f,s.c,s.m,s.u=[],[],[],[],[]
    def add(s,v,f,c=(1,1,1),m=(1,0,0,1),M=None,t=(0,0,0),uv=None):
        v=np.asarray(v,float);f=np.asarray(f)
        if f.shape[1]==4: f=np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]])
        if M is not None: v=v@np.asarray(M).T
        b=sum(len(a) for a in s.v);s.v.append(v+np.asarray(t,float));s.f.append(f+b);s.c.append(np.broadcast_to(np.asarray(c,float),(len(v),3)));s.m.append(np.broadcast_to(np.asarray(m,float),(len(v),4)));s.u.append(np.zeros((len(v),2)) if uv is None else np.asarray(uv,float));return s
    def fim(s): 
        v,f=np.concatenate(s.v),np.concatenate(s.f);a=v[f];ok=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)>1e-10;return v,f[ok],np.concatenate(s.c),np.concatenate(s.m),np.concatenate(s.u)
def rot(ax=0,ay=0,az=0):
    ax,ay,az=np.radians([ax,ay,az]);c,s=np.cos,np.sin;return np.array([[c(az),-s(az),0],[s(az),c(az),0],[0,0,1]])@np.array([[c(ay),0,s(ay)],[0,1,0],[-s(ay),0,c(ay)]])@np.array([[1,0,0],[0,c(ax),-s(ax)],[0,s(ax),c(ax)]])
def torno(P,n=16,fecha=True,mod=None):
    P=np.asarray(P,float);a=np.arange(n)*2*np.pi/n;k=len(P);r=P[:,:1]*(1 if mod is None else mod(a)[None]);v=np.stack([r*np.sin(a),np.repeat(P[:,1:2],n,1),r*np.cos(a)],-1).reshape(-1,3);i=np.arange((k-1)*n).reshape(k-1,n);j=np.roll(i,-1,1);f=np.stack([i,j,j+n,i+n],-1).reshape(-1,4)
    return v,f
def disco(r,y,n=16,sinal=1):
    a=np.arange(n)*2*np.pi/n;v=np.vstack([[0,y,0],np.stack([np.sin(a)*r,0*a+y,np.cos(a)*r],1)]);i=np.arange(n)+1;j=np.roll(i,-1);return v,np.stack([0*i,i,j] if sinal>0 else [0*i,j,i],1)
def caixa(w,h,d,ch=.0):
    v=np.array([[x,y,z] for y in(0,h) for x,z in((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))],float);f=[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
    f=[q[::-1] for q in f];a=np.array(v)[np.array(f)];cen=v.mean(0);f=[q if np.dot(np.cross(p[1]-p[0],p[2]-p[0]),p.mean(0)-cen)>0 else q[::-1] for q,p in zip(f,a)];V=np.array(v)[np.array(f)].reshape(-1,3);return V,np.arange(24).reshape(6,4)
def tubo(P,r,n=6):
    P=np.asarray(P,float);k=len(P);r=np.broadcast_to(np.asarray(r,float),k);T=n3(np.gradient(P,axis=0));u=n3(np.cross(T,[.31,.23,.92]));w=np.cross(T,u);a=np.arange(n)*2*np.pi/n;v=(P[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*w[:,None])).reshape(-1,3);i=np.arange((k-1)*n).reshape(k-1,n);j=np.roll(i,-1,1);uv=np.stack(np.broadcast_arrays(np.arange(n)/n,np.linspace(0,1,k)[:,None]),-1).reshape(-1,2);return v,np.stack([i,j,j+n,i+n],-1).reshape(-1,4)[:,::-1],uv
def aro(R_,r,n=32,m=8,ang=2*np.pi,sec=None):
    a=np.linspace(0,ang,n+1);b=np.arange(m)*2*np.pi/m;q=np.stack([np.cos(b)*r,np.sin(b)*r],1) if sec is None else np.asarray(sec,float);m=len(q);v=np.stack([(R_+q[None,:,0])*np.cos(a)[:,None],(R_+q[None,:,0])*np.sin(a)[:,None],np.repeat(q[None,:,1],n+1,0)],-1).reshape(-1,3);i=np.arange(n*m).reshape(n,m);j=np.roll(i,-1,1);return v,np.stack([i,i+m,j+m,j],-1).reshape(-1,4)
esf=lambda r=1,n=10,m=7:torno([[max(1e-4,math.sin(t)*r),-math.cos(t)*r] for t in np.linspace(0,math.pi,m)],n)
MAR=(1,0,0,1);BRO=(.15,1,0,0);cB=(.62,.38,.16);cO=(.86,.60,.26);cE=(.34,.22,.12)
def g2(nome,g,**k): v,f,c,m,u=g.fim();guarda(nome,v,f,cor=c,mat=m,**k)
# ================================================================ ESCANEADOS E ESCULTURAS
def scan(nome,n,alvo,esc=1.,ob=None,cen=True,giro=0,corta=None,extra=None,**k):
    v,f=ph(n,ob)
    if corta is not None: ok=corta(v);f=f[ok[f].all(1)];v,f=compacta(v,f)
    if giro: v=v@rot(0,giro,0).T
    v=(v-[(v[:,0].min()+v[:,0].max())/2,v[:,1].min(),(v[:,2].min()+v[:,2].max())/2])*esc
    V,F,N=dizima(v,f,alvo,1e-4*esc)
    if nome.startswith('falesia'): N=nor(V,F)
    guarda(nome,V,F,N,**k);return V,F,N
def esculpe(nome,arq,alvo,**k):
    z=np.load(f'{R}/npz/{arq}.npz');V,F,N=dizima(z['v'].astype(float),z['f'],alvo,0);guarda(nome,V,F,N,**k);return V,F,N
def tudo_scan():
    esculpe('colosso','hoplita',1500,chao=-.1,dist=.8)
    PED=(1,0,0,1)
    esculpe('hoplita','hoplita',3600,chao=-.1,dist=.8);esculpe('mao','mao',2600,chao=0,dist=1.6);esculpe('coral','coral',1300,dist=.7,mat=(.15,0,.10,0),cor=(.90,.42,.34))
    z=np.load(f'{R}/npz/leao.npz');V,F,N=dizima(z['v'].astype(float),z['f'],1150,0)
    v,f=ph('lion_head');y0=v[:,1].min();h=np.ptp(v[:,1]);ok=v[:,1]>y0+h*.20;f=f[ok[f].all(1)];v,f=compacta(v,f);v=(v-[(v[:,0].min()+v[:,0].max())/2,v[:,1].min(),(v[:,2].min()+v[:,2].max())/2])
    if v[np.argmax(np.abs(v[:,2])),2]<0: pass
    e=.78/np.ptp(v[:,1]);v=v*e;H,HF,HN=dizima(v,f,1350,1e-4);H=H+[0,.66,.20];g=(np.vstack([V,H]),np.vstack([F,HF+len(V)]),np.vstack([N,HN]));guarda('leao',*g,chao=-.13,dist=.7)
    scan('cavalo','horse_statue_01',1700,1/.0868,corta=lambda v:v[:,1]>v[:,1].min()+.022,chao=0,dist=.9)
    V,F,N=scan('deus','gothic_statue',2600,1.6,chao=0,dist=.9);
    scan('busto','marble_bust_01',700,1.25,corta=lambda v:v[:,1]>v[:,1].min()+.085,dist=.3)
    for i,(n,t,e,o) in enumerate((('rock_moss_set_01',110,1.,'rock_moss_set_01_rock01'),('rock_moss_set_01',110,1.,'rock_moss_set_01_rock03'),('rock_moss_set_01',110,1.,'rock_moss_set_01_rock05'),('boulder_01',300,1.,None),('namaqualand_boulder_02',340,1.,None))): 
        v,f=ph(n,o);v=(v-[(v[:,0].min()+v[:,0].max())/2,v[:,1].min(),(v[:,2].min()+v[:,2].max())/2]);v/=np.ptp(v,axis=0).max();V,F,N=dizima(v,f,t,2e-4);N=n3(N*.4+nor(V,F)*.6);guarda(f'pedra{i}',V,F,N,chao=.02,dist=.4)
    for nome,n,t,e in (('falesia0','namaqualand_cliff_02',1100,.62),('falesia1','mountainside',1000,.85),('falesia2','rock_face_02',700,2.4)): scan(nome,n,t,e,chao=.1,dist=3.)
# ================================================================ PROCEDURAIS
def prontos():
    # coluna dorica canelada, tambor e capitel
    can=lambda n:(lambda a:1-.075*np.abs(np.cos(a*n/2))**.7)
    def fuste(g,h,r0,r1,n=14,k=3,M=None,t=(0,0,0),quebra=0):
        P=[[r0+(r1-r0)*(q**1.2),h*q] for q in np.linspace(0,1,k)];v,f=torno(P,n*2,mod=can(n));
        if quebra: a=np.arctan2(v[:,0],v[:,2]);to=v[:,1]>h*.99;v[to,1]+=quebra*(np.sin(a[to]+1)*.42+np.sin(a[to]*3+.5)*.13+np.sin(a[to]*7)*.05);d,df=disco(r1*.96,h-quebra*.1,n*2);d[0,1]-=quebra*.12;aa=np.arctan2(d[1:,0],d[1:,2]);d[1:,1]+=quebra*(np.sin(aa+1)*.42+np.sin(aa*3+.5)*.13+np.sin(aa*7)*.05);g.add(d,df,(.93,.9,.86),MAR,M,t)
        g.add(v,f,(1,1,1),MAR,M,t)
    g=G();[g.add(*caixa(1.14-.16*i,.16,1.14-.16*i),t=(0,.16*i,0)) for i in range(2)];v,f=torno([[.46,.32],[.50,.37],[.46,.44],[.41,.46]],16);g.add(v,f);fuste(g,3.6,.40,.33,t=(0,.45,0));v,f=torno([[.33,4.03],[.36,4.07],[.50,4.21],[.52,4.27],[.40,4.28]],16);g.add(v,f);g.add(*caixa(1.12,.17,1.12),t=(0,4.27,0));g2('coluna',g,chao=0,dist=1.)
    g=G();[g.add(*caixa(1.14-.16*i,.16,1.14-.16*i),t=(0,.16*i,0)) for i in range(2)];fuste(g,1.9,.40,.365,t=(0,.32,0),quebra=.55);g2('coluna_quebrada',g,chao=0,dist=1.)
    g=G();fuste(g,1.05,.40,.385,k=2,M=rot(90,0,0),t=(0,.385,-.5));d,df=disco(.38,0,32);g.add(d,df,M=rot(90,0,0),t=(0,.385,.55));g.add(d,df,M=rot(-90,0,0),t=(0,.385,-.5));g2('tambor',g,chao=0,dist=.8)
    g=G();v,f=torno([[.33,0],[.36,.05],[.52,.20],[.54,.27],[.40,.29]],20);g.add(v,f);g.add(*caixa(1.16,.18,1.16),t=(0,.28,0));v,f,c,m,u=g.fim();v=v@rot(152,20,14).T;v[:,1]-=v[:,1].min()+.06;guarda('capitel',v,f,cor=c,mat=m,chao=0,dist=.6)
    # pedestal com moldura
    g=G();P=[[.5,0],[.5,.14],[.455,.17],[.43,.22],[.40,.24],[.40,.92],[.44,.95],[.50,1.0],[.50,1.10],[.46,1.12],[0.0001,1.12]];P=np.array(P);a=np.array([45,135,225,315])*np.pi/180;k=len(P);v=np.stack([P[:,:1]*np.sin(a)*2**.5,np.repeat(P[:,1:2],4,1),P[:,:1]*np.cos(a)*2**.5],-1).reshape(-1,3);i=np.arange((k-1)*4).reshape(k-1,4);j=np.roll(i,-1,1);g.add(v,np.stack([i,j,j+4,i+4],-1).reshape(-1,4));v,f,c,m,u=g.fim();guarda('pedestal',v,f,cor=c,mat=m,chao=0,duro=True,dist=.6)
    # anfora
    g=G();v,f=torno([[.10,0],[.13,.03],[.09,.07],[.20,.22],[.31,.44],[.325,.60],[.25,.76],[.12,.86],[.095,.93],[.10,1.05],[.15,1.09],[.08,1.10]],12);y=v[:,1];cc=np.where(((y>.40)&(y<.62))[:,None],(.16,.10,.07),(.70,.33,.16));g.add(v,f,cc,(.12,.25,0,0));[g.add(*tubo([[s*.10,1.0,0],[s*.24,1.02,0],[s*.29,.92,0],[s*.24,.76,0]],.021,4)[:2],(.70,.33,.16),(.12,.25,0,0)) for s in(-1,1)];g2('anfora',g,chao=0,dist=.5)
    # braseiro alto de bronze sobre pedestal
    g=G();g.add(*torno([[.34,0],[.34,.08],[.22,.13],[.09,.24],[.075,.9],[.11,.98],[.07,1.04],[.26,1.13],[.44,1.28],[.50,1.46],[.53,1.47],[.53,1.53],[.44,1.53],[.36,1.42]],14),cB,BRO);[g.add(*tubo([[math.sin(a)*.12,.92,math.cos(a)*.12],[math.sin(a)*.32,.80,math.cos(a)*.32],[math.sin(a)*.40,.38,math.cos(a)*.40],[math.sin(a)*.52,.06,math.cos(a)*.52],[math.sin(a)*.62,.05,math.cos(a)*.62]],[.03,.035,.03,.035,.045],4)[:2],cO,BRO) for a in np.arange(3)*2.094+.5];g.add(*torno([[.40,1.455],[.22,1.53],[.0001,1.56]],10),(1,.42,.10),(0,0,1,0));g2('pira',g,chao=0,dist=.6)
    # templo do segundo plano (leve) e arco de aqueduto
    g=G();W,L,h=6.,10.,3.9
    for k in range(3): g.add(*caixa(W+1.5-.5*k,.32,L+1.5-.5*k),t=(0,.32*k,0))
    g.add(*caixa(W+2.4,9,L+2.4),(.80,.78,.75),t=(0,-9,0))
    for i in range(5):
        for j in range(8):
            if i in(0,4) or j in(0,7): v,f=torno([[.34,0],[.32,h*.5],[.27,h-.25],[.42,h-.08],[.42,h]],9);g.add(v,f,t=((i-2)*W*.23,.96,(j-3.5)*L*.132))
    g.add(*caixa(W*.62,h,L*.66),(.72,.68,.64),t=(0,.96,0));g.add(*caixa(W+.25,.75,L+.25),t=(0,.96+h,0));g.add(*caixa(W+.7,.16,L+.7),t=(0,1.71+h,0));y=1.87+h;a,b=W/2+.35,L/2+.35
    for s in(-1,1): g.add([[-a,y,s*b],[a,y,s*b],[0,y+1.35,s*b],[0,y,s*b]],[[0,3,2],[3,1,2]] if s>0 else [[3,0,2],[1,3,2]]);g.add([[s*a*1.06,y-.05,-b*1.02],[s*a*1.06,y-.05,b*1.02],[0,y+1.52,b*1.02],[0,y+1.52,-b*1.02]],[[0,1,2,3]] if s>0 else [[1,0,3,2]],(.60,.27,.17),(.8,0,0,0))
    g2('templo',g,chao=0,raios=24,dist=3.)
    g=G();LL=9.
    for s in(-1,1): g.add(*caixa(1.5,24,2.4),t=(s*(LL/2-.75),-24,0));g.add(*caixa(1.9,.4,2.8),t=(s*(LL/2-.75),-.2,0))
    a=np.linspace(0,np.pi,11);x,y=-np.cos(a)*(LL/2-1.5),np.sin(a)*(LL/2-1.5);
    for z,s in((1.2,1),(-1.2,-1)): v=np.concatenate([np.c_[x,y,0*x+z],np.c_[x,0*x+4.2,0*x+z]]);i=np.arange(10);q=np.stack([i,i+1,i+12,i+11],1);g.add(v,q[:,::-1] if s>0 else q);[g.add(np.array([[b,0,z],[b,4.2,z],[b+1.5,4.2,z],[b+1.5,0,z]]),[[0,3,2,1]] if s>0 else [[0,1,2,3]]) for b in(-LL/2,LL/2-1.5)]
    v=np.concatenate([np.c_[x,y,0*x-1.2],np.c_[x,y,0*x+1.2]]);i=np.arange(10);g.add(v,np.stack([i,i+1,i+12,i+11],1));g.add(*caixa(LL,.9,2.9),t=(0,4.2,0));g2('arco',g,raios=24,dist=3.)
    # ---------------- formacoes dos dominios
    def prisma(g,p,d,r,h,c,m,n=6,ponta=.35,tor=0):
        a=np.arange(n)*2*np.pi/n+tor;w=1+rg.uniform(-.18,.18,n);v=np.vstack([np.stack([np.cos(a)*r*w,0*a,np.sin(a)*r*w],1),np.stack([np.cos(a)*r*w*.86,0*a+h*(1-ponta)+rg.uniform(-.05,.05,n)*h,np.sin(a)*r*w*.86],1),[[rg.uniform(-.2,.2)*r,h,rg.uniform(-.2,.2)*r]]]);i=np.arange(n);j=(i+1)%n;f=np.vstack([np.stack([i,i+n,j+n],1),np.stack([i,j+n,j],1),np.stack([i+n,0*i+2*n,j+n],1)]);d=n3(np.array(d,float));s=n3(np.cross([0,1,.01],d)) if abs(d[1])<.999 else np.array([1.,0,0]);t=np.cross(s,d);M=np.stack([s,d,t],1);g.add(v,f,c,m,M,p)
    for k in range(2):
        g=G()
        for i in range(13): a=rg.uniform(0,6.28);q=rg.uniform(0,1)**.7;h=(2.3-1.7*q)*rg.uniform(.75,1.15);prisma(g,(math.cos(a)*q*.7,-.15,math.sin(a)*q*.7),(math.cos(a)*q*.85,1,math.sin(a)*q*.85),(.24-.10*q)*rg.uniform(.7,1.2),h,(.8,.8,.8),(0,.5,.55,1),tor=rg.uniform(0,2))
        g2(f'cristal{k}',g,duro=True,chao=0,dist=1.)
    g=G()
    for i in range(-3,4):
        for j in range(-3,4):
            x,z=i*.56+(j%2)*.28,j*.485;q=math.hypot(x,z)
            if q>1.75: continue
            a=np.arange(6)*np.pi/3+np.pi/6;h=(3.4-1.5*q)*rg.uniform(.62,1.12)+.2;v=np.vstack([np.stack([np.cos(a)*.315,0*a-.4,np.sin(a)*.315],1),np.stack([np.cos(a)*.30,0*a+h,np.sin(a)*.30],1),[[0,h+.02,0]]]);k=np.arange(6);l=(k+1)%6;g.add(v,np.vstack([np.stack([k,k+6,l+6],1),np.stack([k,l+6,l],1),np.stack([k+6,0*k+12,l+6],1)]),np.array([.62,.6,.6])*rg.uniform(.75,1.15),(1,0,0,1),t=(x,0,z))
    g2('basalto',g,duro=True,chao=0,dist=1.4)
    def cog(g,p,h,r,inc,c):
        x=np.array([[0,0,0],[inc[0]*.2,h*.45,inc[1]*.2],[inc[0]*.7,h*.8,inc[1]*.7],[inc[0],h,inc[1]]])+p;g.add(*tubo(x,[r*.26,r*.17,r*.15,r*.19],8)[:2],(.78,.72,.80),(.1,0,.08,0));P=[[r*.17,-.02*r],[r*.60,-.10*r],[r*.97,-.24*r],[r*1.02,-.18*r],[r*.90,.14*r],[r*.60,.42*r],[r*.27,.56*r],[.0001,.60*r]];v,f=torno(P,16);y=v[:,1]/r;cc=np.where((y<-.09)[:,None],(.62,1.,.30),c);mm=np.where(((y<-.09)&(y>-.23))[:,None],(0,0,.85,0),(.12,.35,.03,0));M=rot(inc[1]*28,0,-inc[0]*28);g.add(v,f,cc,mm,M,x[-1])
        for _ in range(7): a=rg.uniform(0,6.28);q=rg.uniform(.25,.8);v,f=esf(r*rg.uniform(.05,.10),7,5);z=np.array([math.sin(a)*q*r*.95,(.60-.62*q**2.2)*r,math.cos(a)*q*r*.95]);g.add(v*[1,.5,1],f,(.80,1.,.55),(0,0,.7,0),t=M@z+x[-1])
    g=G();[cog(g,np.array(p,float),h,r,i,c) for p,h,r,i,c in(((0,0,0),2.2,1.0,(.25,.1),(.42,.12,.50)),((.9,0,.35),1.25,.62,(.22,.2),(.50,.14,.46)),((-.75,0,.45),.9,.5,(-.25,.1),(.36,.12,.54)),((.25,0,.95),.55,.34,(.05,.18),(.52,.18,.42)),((-.5,0,-.55),1.5,.55,(-.2,-.25),(.40,.10,.48)))];g2('cogumelo',g,chao=0,dist=.9)
    g=G()
    for i in range(9): a=i*2.4;q=.34*math.sqrt(i);v,f=esf(1,12,9);h=rg.uniform(.34,.52);v=v*[h*.68,h,h*.68];nn=.03*np.sin(v[:,1]*22+a);g.add(v*(1+nn[:,None]),f,(.70,.66,.50),(.1,.45,.10 if i%3 else .45,0),rot(rg.uniform(-18,18),0,rg.uniform(-18,18)),(math.cos(a)*q,h*.72,math.sin(a)*q))
    for i in range(11): a=i*.571;P=[[math.cos(a+t*.9)*(.95+.12*math.sin(t*9+i)),.10+.16*math.sin(t*3.1+i)**2,math.sin(a+t*.9)*(.95+.12*math.cos(t*7+i))] for t in np.linspace(0,1,6)];g.add(*tubo(P,[.07,.09,.1,.1,.09,.06],6)[:2],(.20,.14,.20),(.6,.2,0,0))
    g2('ninho',g,chao=0,dist=.8)
    # relogio partido: aro com marcas, ponteiros e engrenagem
    g=G();sec=[[-.22,-.16],[.22,-.16],[.22,.16],[.12,.16],[.12,.09],[-.12,.09],[-.12,.16],[-.22,.16]]
    v,f=aro(2.9,0,40,ang=np.pi*1.62,sec=sec);g.add(v,f,cB,BRO,rot(0,0,-20))
    for i in range(12):
        a=math.radians(-20)+i*np.pi/6
        if i>9: continue
        g.add(*caixa(.10 if i%3 else .2,.62 if i%3==0 else .4,.12),cO,BRO,rot(0,0,math.degrees(a)-90),(math.cos(a)*2.25,math.sin(a)*2.25,0))
    for L_,w,an in((2.0,.13,68),(1.35,.17,128)): v=np.array([[-w,0,-.05],[w,0,-.05],[w*.8,L_*.7,-.05],[0,L_,-.05],[-w*.8,L_*.7,-.05]]);v=np.vstack([v,v+[0,0,.1]]);f=[[0,1,2],[0,2,4],[2,3,4],[5,7,6],[5,9,7],[7,9,8]]+[[a,(a+1)%5,(a+1)%5+5] for a in range(5)]+[[a,(a+1)%5+5,a+5] for a in range(5)];g.add(v,np.array(f)[:,::-1],cO,(0,1,.35,0),rot(0,0,an-90),(0,0,.12))
    v,f=aro(.72,0,48,sec=[[-.22,-.12],[.0,-.12],[.0,.12],[-.22,.12]]);a=np.arctan2(v[:,1],v[:,0]);e=np.hypot(v[:,0],v[:,1])>.70;v[e,:2]*=1+.16*(np.sin(a[e]*12)>0)[:,None];g.add(v,f,cE,BRO,t=(0,0,-.05));v,f,c,m,u=g.fim();v=v@rot(-13,0,9).T+[0,1.55,0];guarda('relogio',v,f,cor=c,mat=m,duro=True,chao=0,dist=1.4)
    # ampulheta
    g=G()
    for y in(0,3.0): g.add(*torno([[.0001,y],[1.0,y],[1.05,y+.1],[.95,y+.2],[1.0,y+.3],[.0001,y+.3]],20),cB,BRO)
    for i in range(4): a=i*np.pi/2+.785;v,f=torno([[.07,.3],[.10,.6],[.06,1.0],[.09,1.65],[.06,2.3],[.10,2.7],[.07,3.0]],8);g.add(v,f,cO,BRO,t=(math.cos(a)*.84,0,math.sin(a)*.84))
    v,f=torno([[.70,.32],[.74,.6],[.60,1.05],[.28,1.45],[.09,1.65],[.28,1.85],[.60,2.25],[.74,2.7],[.70,2.98]],18);y=v[:,1];g.add(v,f,np.where(((y<1.1)|((y>1.62)&(y<2.3)))[:,None],(1.,.74,.32),(.55,.62,.60)),np.where(((y<1.1)|((y>1.62)&(y<2.3)))[:,None],(0,.2,.42,0),(0,1,.06,0)));g2('ampulheta',g,chao=0,dist=1.)
    # corrente colossal (elos) em curva
    g=G()
    for i in range(9):
        v,f=aro(.62,.17,18,7);v=v*[1.35,1,1];t=i/8;p=np.array([(i-4)*1.33,1.9*(2*t-1)**2*1.6-.1,0]);inc=math.degrees(math.atan2(2*1.6*1.9*(2*t-1)*2/8,1.33));g.add(v,f,(.36,.36,.40),(.35,.9,0,0),rot(0,0,inc)@rot(90 if i%2 else 0,0,0),p)
    g2('corrente',g,dist=1.)
    # costelas de navio
    g=G();P=[[0,.15,z] for z in np.linspace(-4.2,4.2,8)];P[0][1]=.9;P[-1][1]=1.3;g.add(*tubo(P,.26,6)[:2],(.62,.52,.42),(.55,0,0,0))
    for i in range(7):
        z=-3.3+i*1.1;w=1.75*math.sin(math.pi*(i+1.2)/9.0)+.25
        for s in(-1,1):
            if (i,s) in((2,1),(5,-1)): h=.42
            else: h=1.
            P=[[s*w*(1-math.cos(t*1.35))/.78*(1-.12*t),.2+2.9*math.sin(t*1.45)*.9,z+.1*t] for t in np.linspace(0,h,7)];g.add(*tubo(P,np.linspace(.17,.09,7),5)[:2],np.array([.62,.52,.42])*rg.uniform(.8,1.15),(.55,0,0,0))
    g.add(*tubo([[0,.5,1.5],[.5,3.6,1.9],[.8,6.1,2.2]],[.17,.14,.09],7)[:2],(.62,.52,.42),(.55,0,0,0));g.add(*tubo([[-1.7,4.5,1.6],[.6,4.4,2.05],[2.5,3.8,2.2]],[.06,.10,.06],6)[:2],(.62,.52,.42),(.55,0,0,0));g2('navio',g,chao=0,dist=1.5)
    # balaustre e parapeito (modulo de 1 m) e estandarte
    g=G();g.add(*torno([[.10,0],[.10,.05],[.062,.08],[.105,.20],[.115,.27],[.062,.42],[.055,.46],[.095,.50],[.095,.55]],8));g2('balaustre',g,raios=24,dist=.3)
    g=G();g.add(*tubo([[0,0,0],[0,3.9,0]],[.05,.04],7)[:2],cE,BRO);g.add(*tubo([[-.75,3.55,.04],[.75,3.55,.04]],.032,6)[:2],cO,BRO);v,f=esf(.10,8,6);g.add(v*[1,1.7,1],f,cO,BRO,t=(0,4.02,0));nx,ny=5,8;X,Y=np.meshgrid(np.linspace(-.6,.6,nx),np.linspace(0,1,ny));Z=.07+.05*np.sin(X*7+Y*5)*Y+.12*Y**2;yb=3.5-2.3*Y-.28*Y*np.abs(X)/.6*0-.35*np.maximum(0,Y-.86)/.14*(1-np.abs(X)/.6);v=np.stack([X,yb,Z],-1).reshape(-1,3);i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].ravel();q=np.stack([i,i+nx,i+nx+1,i+1],1);bd=(np.abs(X)>.5)|(Y>.94)|(Y<.03);cc=np.where(bd.reshape(-1)[:,None],cO,(1,1,1));mm=np.where(bd.reshape(-1)[:,None],(0,.6,0,0),(0,0,0,1));g.add(v,q,cc,mm);g.add(v-[0,0,.012],q[:,::-1],cc,mm);g2('estandarte',g,raios=24,dist=.6)
# ================================================================ ARVORES
AT=1/4.
def cel(i): return (i%4)*AT,1-(i//4+1)*AT   # canto inferior esquerdo
from PIL import Image
ALFA=np.asarray(Image.open(R+'/sai/folhas.webp'))[...,3]
def ret(i):   # retangulo util da celula (sem vazio)
    a=ALFA[i//4*256:(i//4+1)*256,i%4*256:(i%4+1)*256]>60;y=np.where(a.any(1))[0];x=np.where(a.any(0))[0];u,v=cel(i);e=AT/256
    c=128;m=max(c-x[0],x[-1]-c)+2;return u+(c-m)*e,v+(256-y[-1]-1)*e,u+(c+m)*e,v+(256-y[0]+1)*e,(2*m)/(y[-1]-y[0]+2)
class Arv:
    def __init__(s): s.v,s.f,s.n,s.c,s.u=[],[],[],[],[]
    def junta(s,v,f,n,c,u): b=sum(len(a) for a in s.v);s.v.append(np.asarray(v,float));s.f.append(np.asarray(f)+b);s.n.append(np.asarray(n,float));s.c.append(np.asarray(c,float));s.u.append(np.asarray(u,float))
    def tronco(s,v,f,n,A,uv): x,y=cel(15);u=np.c_[x+AT*(.04+.92*np.abs((uv[:,0]*2)%2-1)),y+AT*(.04+.92*np.abs((uv[:,1])%2-1))];s.junta(v,f,n,np.c_[A,np.clip(v[:,1]/9,0,1)**2*.5,0*A,0*A],u)
    def galho(s,P,r,A=.7,n=5): v,f,uv=tubo(P,r,n);f=np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]]);s.tronco(v,f,nor(v,f),np.full(len(v),A),uv*[1,2])
    def carta(s,p,cima,face,h,c,cen,raio,A,curva=.18,mex=1.):
        x0,y0,x1,y1,asp=ret(c);cima=n3(np.asarray(cima,float));face=np.asarray(face,float);face=n3(face-cima*(face@cima));l=np.cross(cima,face);w=h*asp;V=[];U=[]
        for i,t in enumerate((0,.5,1)):
            for q in(-.5,.5): V.append(np.asarray(p)+cima*h*(t-.12)+l*w*q-face*h*curva*(t*t+ (abs(q)*2)*.25));U.append((x0+(x1-x0)*(q+.5),y0+(y1-y0)*t))
        V=np.array(V);N=n3((V-cen)/raio);N=n3(N*.85+np.array([0,.25,0])+face*.12);s.junta(V,[[0,1,3],[0,3,2],[2,3,5],[2,5,4]],N,np.c_[A*np.array([.80,.80,.94,.94,1.06,1.06]),mex*np.array([.35,.35,.7,.7,1,1]),np.ones(6),np.zeros(6)],U)
    def fim(s,nome):
        v,f,n,c,u=(np.concatenate(a) for a in(s.v,s.f,s.n,s.c,s.u));guarda(nome,v,f,n,uv=u,cru=c)
def copa(a,pts,cen,raio,cs,tam,por,sem,mex=1.,aberta=1.):
    r=np.random.default_rng(sem)
    for p in pts:
        d=(p-cen)/raio;q=min(1.,np.linalg.norm(d));for_=n3(d+[0,.45,0]);y=(p[1]-cen[1])/raio[1]
        for k in range(por):
            e=n3(for_*aberta+r.normal(0,.62,3));fc=n3(d*.6+r.normal(0,1,3));A=np.clip(.42+.42*q+.20*y,.26,1.)*r.uniform(.86,1.1);a.carta(p+r.normal(0,.16,3)*tam,e,fc,tam*r.uniform(.82,1.2),int(r.choice(cs)),cen,raio,A,mex=mex)
def aglomera(L,k,sem=0,it=14):
    r=np.random.default_rng(sem);L=L[r.choice(len(L),min(6000,len(L)),False)];C=L[r.choice(len(L),k,False)]
    for _ in range(it): d=((L[:,None]-C[None])**2).sum(-1);i=d.argmin(1);C=np.array([L[i==j].mean(0) if (i==j).any() else C[j] for j in range(k)])
    return C
def oliveiras():
    for q,n in enumerate(('island_tree_01','island_tree_02')):
        limpa();bpy.ops.import_scene.gltf(filepath=f'{R}/mod/{n}/{n}.gltf');o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0];m=o.data;v,f=tira(o);mi=np.empty(len(m.loop_triangles),np.int32);m.loop_triangles.foreach_get('material_index',mi);nm=[x.name for x in m.materials];print(nm,[(mi==i).sum() for i in range(len(nm))]);M=np.array(o.matrix_world);v=v@M[:3,:3].T+M[:3,3];v=np.c_[v[:,0],v[:,2],-v[:,1]]
        il=[i for i,x in enumerate(nm) if 'leaves' in x][0];it=[i for i,x in enumerate(nm) if 'leaves' not in x and 'branch' not in x][0];fo=v[np.unique(f[mi==il])];T,TF=compacta(v,f[mi==it]);E=1.12;v0=T[:,1].min();c0=T[T[:,1]<v0+.4].mean(0)*[1,0,1];T=(T-c0)*E;fo=(fo-c0)*E;V,F,N=dizima(T,TF,520,2e-4);A=ao(V,F,N,32,1.2,chao=0)
        a=np.arctan2(V[:,0],V[:,2])/(2*np.pi)+.5;C=aglomera(fo,30,q+1);cen=C.mean(0)-[0,.35,0];raio=np.maximum(np.abs(C-cen).max(0),1.)*1.05
        for lod,(por,tam) in enumerate(((4,1.02),(2,1.38))):
            z=Arv()
            if lod==0: z.tronco(V,F,N,.35+.65*A,np.c_[a*3,V[:,1]*.6]);to=V[V[:,1]>V[:,1].max()*.52]
            else: V1,F1,N1=dizima(V,F,110,0);z.tronco(V1,F1,N1,np.full(len(V1),.62),np.c_[(np.arctan2(V1[:,0],V1[:,2])/(2*np.pi)+.5)*3,V1[:,1]*.6])
            if lod==0:
                for p in C[::2]: b=to[((to-p)**2).sum(1).argmin()];z.galho([b,(b+p)/2+[0,-.12,0],p],[.05,.035,.012],.5,4)
            copa(z,C if lod==0 else C[::2],cen,raio,(0,1),tam*1.0,por,q*7+lod);z.fim(f'oliva{q}_{lod}')
        if q==0:   # tronco morto: so madeira e galhos secos
            z=Arv();z.tronco(V,F,N,.35+.65*A,np.c_[a*3,V[:,1]*.6]);r=np.random.default_rng(3);topo=V[V[:,1]>V[:,1].max()*.45]
            for k in range(13): b=topo[r.integers(len(topo))];d=n3((b-[0,1.2,0])*[1.2,.6,1.2]+r.normal(0,.4,3)+[0,.5,0]);z.carta(b,d,r.normal(0,1,3),r.uniform(1.5,2.4),13,b-d,np.ones(3)*2,.8,mex=.4)
            for k in range(6): b=topo[r.integers(len(topo))];d=n3((b-[0,1.2,0])*[1.2,.4,1.2]+r.normal(0,.35,3)+[0,.35,0]);P=[b-d*.2,b+d*.6+[0,.1,0],b+d*1.2+[0,.05,0],b+d*1.7+[0,.35,0]];z.galho(P,[.10,.07,.045,.012],.7,5)
            z.fim('morta')
def coniferas():
    for lod,(k,tam) in enumerate(((104,1.02),(40,1.5))):
        r=np.random.default_rng(5);z=Arv();H=8.2;prof=lambda t:.78*np.clip(t/.16,0,1)**.7*np.clip((1-t)/.84,0,1)**.62+.05;z.galho([[0,-.4,0],[0,.5,0],[.02,1.5,0]],[.16,.12,.09],.45,6)
        v,f=torno([[prof(t)*.62,.35+t*(H-1.0)] for t in np.linspace(0,1,6)],7);f=np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]]);x,y=cel(4);z.junta(v,f,nor(v,f),np.c_[np.full(len(v),.30),np.clip(v[:,1]/H,0,1)**1.6*.5,np.ones(len(v)),np.zeros(len(v))],np.c_[x+AT*(.46+.08*np.sin(np.arange(len(v)))),y+AT*(.35+.2*np.cos(np.arange(len(v))*2.1))])
        for i in range(k):
            t=(i+.5)/k;t=t**.94;a=i*2.39996+r.normal(0,.2);d=np.array([math.sin(a),0,math.cos(a)]);R_=prof(t)*.66;p=d*R_+[0,.25+t*(H-1.15),0];h=tam*(1.12-.45*t)*r.uniform(.85,1.12);z.carta(p,n3(d*(.34-.10*t)+[0,1,0]),d+r.normal(0,.28,3),h,4+i%2,np.array([0,p[1]-.12,0]),np.array([1,1,1.])*max(.3,R_),np.clip(.62+.38*t,0,1)*r.uniform(.82,1.12),curva=.06,mex=.25+.75*t)
        z.fim(f'cipreste_{lod}')
    for lod,(k,por,tam) in enumerate(((34,3,1.28),(17,2,1.75))):
        r=np.random.default_rng(8);z=Arv();T=np.array([[0,-.4,0],[.12,1.2,.05],[.45,2.8,.1],[.55,4.4,-.05],[.35,5.7,-.1]]);z.galho(T,[.30,.23,.19,.16,.12],.75,8 if lod==0 else 5);cen=np.array([.3,6.3,-.1]);raio=np.array([2.9,1.15,2.7]);P=[]
        for i in range(k): a=i*2.39996;q=math.sqrt((i+.5)/k);P.append(cen+[math.cos(a)*q*raio[0]*.92,raio[1]*(.62*math.sqrt(max(0,1-q*q))-.12)+r.normal(0,.12),math.sin(a)*q*raio[2]*.92])
        P=np.array(P)
        for i in range(0,k,4 if lod==0 else 6): b=T[3]+(T[4]-T[3])*r.uniform(0,1);z.galho([b,(b+P[i])/2+[0,-.25,0],P[i]],[.09,.06,.02],.6,4)
        copa(z,P,cen-[0,.7,0],raio,(6,7),tam,por,lod,aberta=1.6);z.fim(f'pinheiro_{lod}')
def arbustos():
    for nome,cs,n,h,sem in(('louro',(2,2,0),22,1.0,1),('oleandro',(3,3,2),20,1.05,2)):
        r=np.random.default_rng(sem);z=Arv();cen=np.array([0,.25,0]);raio=np.array([1.0,1.0,1.0])
        for i in range(n): a=i*2.39996;q=math.sqrt((i+.5)/n);d=n3(np.array([math.cos(a)*q,1.05-.75*q,math.sin(a)*q]));z.carta(d*[.42,.36,.42],n3(d+r.normal(0,.2,3)),r.normal(0,1,3)+d*.3,h*r.uniform(.8,1.15),int(cs[i%len(cs)]),cen,raio,np.clip(.55+.5*d[1],0,1)*r.uniform(.88,1.1))
        z.fim(nome)
    # tufo: tres cartas cruzadas com uv 0..1 (a celula vem por instancia)
    v,f,u,n,c=[],[],[],[],[]
    for k in range(3):
        a=k*np.pi/3+.2;l=np.array([math.cos(a),0,math.sin(a)]);b=len(v)
        for t in(0,1):
            for q in(-.5,.5): v.append(l*q+np.array([0,t,0])+np.cross(l,[0,1,0])*(.10*(k-1)+.10*t));u.append((q+.5,t));n.append(n3(np.array([l[0]*q*.6,1,l[2]*q*.6])));c.append((.55 if t==0 else 1.05,t,1,0))
        f+=[[b,b+1,b+3],[b,b+3,b+2]]
    guarda('tufo',np.array(v),np.array(f),np.array(n),uv=np.array(u),cru=np.array(c,float))
    J['celulas']={x:[round(float(y),5) for y in ret(i)] for i,x in enumerate(['oliva1','oliva2','louro1','louro2','cipreste1','cipreste2','pinho1','pinho2','relva1','relva2','gazania','asfodelo','samambaia','seco','leque'])}
def leves():
    for nome,t in dict(hoplita=340,leao=300,cavalo=330,deus=340,coluna=110,coluna_quebrada=80,templo=640,falesia0=320,falesia1=320,falesia2=240,pedra3=130,pedra4=150,mao=560,navio=420,relogio=460,cogumelo=620,ninho=420,corrente=560,ampulheta=300,coral=460,busto=160,anfora=110,pira=170,basalto=330).items():
        o=OUT[nome];v,f=o['v'],o['f']
        # solda por posicao (pecas de face reta tem vertices separados)
        q,i=np.unique(np.round(v,4),axis=0,return_inverse=True);i=i.reshape(-1);ff=i[f];ff=ff[(ff[:,0]!=ff[:,1])&(ff[:,1]!=ff[:,2])&(ff[:,0]!=ff[:,2])];V,F,N=dizima(q,ff,t,0);k=KDTree(len(v));[k.insert(p,j) for j,p in enumerate(v)];k.balance();j=np.array([k.find(p)[1] for p in V])
        guarda(nome+'_s',V,F,N,cru=o['c'][j]);OUT[nome+'_s']['m']=o['m'][j]
J={};SO=sys.argv[2:]
for x in SO or ['tudo_scan','prontos','oliveiras','coniferas','arbustos','leves']: globals()[x]()
def grava():
    d=b'';J['m']={}
    for k,o in OUT.items():
        lo,hi=o['v'].min(0),o['v'].max(0);e=np.maximum(hi-lo,1e-6);p=np.zeros((len(o['v']),4),'<u2');p[:,:3]=np.round((o['v']-lo)/e*65535);n=np.zeros((len(p),4),np.int8);n[:,:3]=np.round(np.clip(o['n'],-1,1)*127);c=np.round(o['c']*255).astype(np.uint8);m=np.round(o['m']*255).astype(np.uint8);h=dict(v=len(p),i=int(o['f'].size),lo=[round(float(x),4) for x in lo],e=[round(float(x),4) for x in e],o=len(d));d+=p.tobytes()+n.tobytes()+c.tobytes()
        if o['uv'] is not None: h['uv']=1;d+=np.round(np.clip(o['uv'],0,1)*65535).astype('<u2').tobytes()
        else: d+=m.tobytes()
        f=o['f'].astype('<u2').tobytes();d+=f+b'\0'*(-len(f)%4);J['m'][k]=h
    j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-(len(j))%4);open(R+'/sai/mundo.bin','wb').write(len(j).to_bytes(4,'little')+j+d);print('bin',(len(d)+len(j))//1024,'KB','tris',sum(len(o['f']) for o in OUT.values()))
if not SO: grava()
