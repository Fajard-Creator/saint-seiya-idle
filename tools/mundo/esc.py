# esculturas por campo de distancia (numpy): y para cima, frente +z
import numpy as np,sys;from skimage.measure import marching_cubes
A=lambda *v:np.array(v,np.float32)
def ell(c,r):
    c,r=A(*c),A(*r)
    def f(p): q=p-c;a=np.linalg.norm(q/r,axis=-1);b=np.linalg.norm(q/(r*r),axis=-1);return a*(a-1)/np.maximum(b,1e-6)
    return f
def cap(a,b,ra,rb=None):
    a,b=A(*a),A(*b);rb=ra if rb is None else rb;d=b-a;L=d@d
    def f(p): t=np.clip((p-a)@d/L,0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
    return f
def box(c,h,r=.01,M=None):
    c,h=A(*c),A(*h)-r
    def f(p):
        q=p-c
        if M is not None: q=q@M
        q=np.abs(q)-h;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
    return f
def rot(ax=0,ay=0,az=0):
    ax,ay,az=np.radians([ax,ay,az]);c,s=np.cos,np.sin
    X=np.array([[1,0,0],[0,c(ax),-s(ax)],[0,s(ax),c(ax)]]);Y=np.array([[c(ay),0,s(ay)],[0,1,0],[-s(ay),0,c(ay)]]);Z=np.array([[c(az),-s(az),0],[s(az),c(az),0],[0,0,1]]);return (Z@Y@X).astype(np.float32)
def U(k,*fs):
    def f(p):
        d=fs[0](p)
        for g in fs[1:]:
            e=g(p);h=np.maximum(k-np.abs(d-e),0)/k;d=np.minimum(d,e)-h*h*k*.25
        return d
    return f
def S_(k,a,*bs):
    def f(p):
        d=a(p)
        for b in bs:
            e=-b(p);h=np.maximum(k-np.abs(d-e),0)/k;d=np.maximum(d,e)+h*h*k*.25
        return d
    return f
def I_(a,b): return lambda p:np.maximum(a(p),b(p))
def toro(c,R,r,M):
    c=A(*c)
    def f(p): q=(p-c)@M;return np.hypot(np.hypot(q[...,0],q[...,1])-R,q[...,2])-r
    return f
def malha(f,lo,hi,g,nome):
    ax=[np.arange(l,h+g,g,dtype=np.float32) for l,h in zip(lo,hi)];v=np.zeros([len(a) for a in ax],np.float32)
    for i in range(0,len(ax[0]),16): X,Y,Z=np.meshgrid(ax[0][i:i+16],ax[1],ax[2],indexing='ij');v[i:i+16]=f(np.stack([X,Y,Z],-1))
    V,F,_,_=marching_cubes(v,0.,spacing=(g,g,g));V=V+np.array(lo);F=F[:,::-1] if True else F
    # orientacao para fora
    a=V[F];vol=np.einsum('ij,ij->i',a[:,0],np.cross(a[:,1],a[:,2])).sum()
    if vol<0: F=F[:,::-1]
    np.savez_compressed(f'npz/{nome}.npz',v=V.astype(np.float32),f=F.astype(np.int32));print(nome,len(V),len(F),flush=True)
def hoplita():
    ang=lambda p:np.arctan2(p[...,0],p[...,2])
    pernas=[]
    for s in(-1,1):
        z=.05 if s>0 else -.06;pernas+=[cap((s*.105,.98,0),(s*.125,.54,.035+z*.6),.098,.068),cap((s*.125,.54,.035+z*.6),(s*.13,.12,-.02+z),.062,.045),ell((s*.128,.37,-.015+z*.8),(.066,.14,.074)),ell((s*.125,.545,.06+z*.6),(.058,.062,.05)),ell((s*.14,.05,.045+z),(.055,.045,.125))]
    corpo=U(.05,ell((0,1.34,0),(.205,.19,.135)),ell((0,1.13,0),(.160,.18,.115)),ell((0,1.0,-.005),(.175,.12,.125)))
    peito=U(.03,corpo,ell((.085,1.395,.095),(.085,.07,.05)),ell((-.085,1.395,.095),(.085,.07,.05)),*[ell((s*.042,1.25-.075*i,.103-.006*i),(.036,.033,.026)) for i in range(3) for s in(-1,1)])
    def saia(p):
        y=p[...,1];t=np.clip((1.0-y)/.26,0,1);r=np.hypot(p[...,0]/1.12,p[...,2]);a=ang(p);R=.150+.075*t+.012*np.cos(a*16)*np.clip(t*3,0,1);return np.maximum(np.maximum(r-R,y-1.03),(.735+.014*np.cos(a*16)-y))*.8
    ombros=[U(.02,ell((s*.215,1.475,0),(.088,.075,.095)),ell((s*.255,1.40,0),(.066,.085,.08))) for s in(-1,1)]
    bd=[cap((-.24,1.44,0),(-.335,1.19,.03),.058,.05),cap((-.335,1.19,.03),(-.375,1.30,.235),.05,.036),ell((-.392,1.325,.265),(.046,.055,.05))]
    be=[cap((.24,1.44,0),(.32,1.20,.05),.058,.05),cap((.32,1.20,.05),(.24,1.14,.25),.05,.04)]
    lanca=U(.004,cap((-.40,0.0,.27),(-.40,2.36,.27),.0155),ell((-.40,2.46,.27),(.035,.15,.012)),ell((-.40,2.33,.27),(.026,.03,.026)))
    Me=rot(-6,14,0);ce=A(.21,1.05,.33)
    def escudo(p):
        q=(p-ce)@Me;r=np.hypot(q[...,0],q[...,1]);a=np.arctan2(q[...,0],q[...,1]);dome=.095*(1-np.clip(r/.40,0,1)**2)
        rel=.010*(np.abs(r-.30)<.012)+.012*np.clip(1-np.abs(((a/(2*np.pi)*12+.5)%1-.5)*2*np.pi/12*r)/np.maximum(.034*(1-(r-.09)/.18),1e-3),0,1)*((r>.09)&(r<.27))+.022*np.clip(1-(r/.085)**2,0,1)
        d=np.abs(q[...,2]-dome-rel*.5)-.016-rel*.5;return np.maximum(d*.75,r-.43)
    aro=lambda p:toro(ce+Me@A(0,0,.006),.425,.021,Me)(p)
    elmo=U(.02,ell((0,1.765,.0),(.112,.135,.132)),ell((0,1.655,.032),(.098,.105,.108)))
    corte=[box((0,1.60,.15),(.0135,.115,.09),.005),box((.045,1.722,.13),(.033,.0165,.05),.008,rot(0,0,-14)),box((-.045,1.722,.13),(.033,.0165,.05),.008,rot(0,0,14)),box((0,1.525,-.02),(.2,.045,.2),.01)]
    rosto=ell((0,1.66,.02),(.085,.115,.10));elmo=U(.006,S_(.008,elmo,*corte),rosto,ell((0,1.69,.128),(.010,.05,.016)))
    def crista(p):
        y,z=p[...,1]-1.76,p[...,2]+.005;r=np.hypot(y*.95,z);a=np.arctan2(z,y);dente=.006*np.cos(a*40);d=np.maximum(np.abs(p[...,0])-.021+dente*.35,np.maximum(r-.238-dente,.115-r));return np.maximum(d,np.where(a>1.18,r*np.sin(np.clip(a-1.18,0,1.5)),np.where(a<-2.35,r*np.sin(np.clip(-2.35-a,0,1.5)),-1)))*.85
    pesc=cap((0,1.45,0),(0,1.62,0),.066)
    def capa(p):
        y=p[...,1];t=np.clip((1.50-y)/1.36,0,1);x=p[...,0];w=.245+.12*t;f=.020+.022*t;zz=-.125-.115*t**1.4+f*np.cos(x*44+3*np.sin(y*3.1))+.10*(x/w)**2*(1-.3*t);d=np.abs(p[...,2]-zz)*.62-.016;return np.maximum(d,np.maximum(np.abs(x)-w-.012*np.sin(y*19),np.maximum(y-1.50,.13+.02*np.cos(x*30)-y)))
    manto=[cap((-.19,1.50,-.09),(-.10,1.47,.10),.034,.03),cap((.19,1.50,-.09),(.10,1.47,.10),.034,.03),toro((0,1.03,0),.166,.018,rot(90)@np.diag(A(.9,1.28,1)))]
    base=box((0,-.045,.03),(.36,.05,.34),.012)
    k=.86;q0=A(0,1.56,0);cab=lambda p:U(.006,elmo,crista)((p-q0)/k+q0+A(0,.02,0))*k
    corpo_=U(.012,U(.03,peito,*ombros,pesc,*manto[:2]),U(.03,*pernas),saia,manto[2],U(.02,*bd),U(.02,*be),escudo,aro,cab,capa)
    est=lambda p:np.stack([p[...,0],np.where(p[...,1]>1.0,p[...,1]-.10,p[...,1]/1.10),p[...,2]],-1)
    f=U(.006,lambda p:corpo_(est(p)),lambda p:lanca(p-A(0,.06,0)),base)
    malha(f,(-.52,-.11,-.42),(.72,2.74,.60),.0092,'hoplita')
def leao():   # corpo sentado; a cabeca escaneada entra depois
    f=U(.09,ell((0,.62,.08),(.24,.40,.26)),ell((0,.36,-.30),(.29,.32,.36)),ell((0,.88,.16),(.21,.24,.22)))
    for s in(-1,1):
        f=U(.05,f,ell((s*.235,.27,-.28),(.13,.25,.29)),ell((s*.25,.07,.0),(.085,.07,.22)),cap((s*.15,.72,.24),(s*.155,.12,.36),.098,.062),ell((s*.155,.055,.44),(.085,.058,.13)));f=U(.012,f,*[ell((s*.155+k*.04,.052,.55),(.024,.045,.045)) for k in(-1,0,1)])
    f=U(.03,f,cap((.10,.08,-.60),(.36,.06,-.42),.045,.038),cap((.36,.06,-.42),(.40,.06,-.05),.038,.032),ell((.40,.075,.05),(.06,.055,.11)))
    juba=lambda p:(lambda a,y:np.linalg.norm((p-A(0,.96,.12))/A(.29,.36,.27),axis=-1)*.29-.29+.018*np.cos(a*15+y*24+2*np.sin(y*13)))(np.arctan2(p[...,0],p[...,2]),p[...,1]);f=U(.04,f,juba)
    f=U(.01,f,box((0,-.06,-.04),(.42,.07,.74),.012));malha(f,(-.55,-.16,-.85),(.55,1.42,.75),.0125,'leao')
def mao():    # mao colossal que rompe o chao
    P=[];dedo=[((-.44,1.62,.02),(-.60,2.12,.22),(-.58,2.45,.62),(-.50,2.38,.98)),((-.15,1.74,-.02),(-.20,2.36,.16),(-.18,2.78,.56),(-.14,2.74,1.0)),((.15,1.72,-.02),(.20,2.32,.18),(.22,2.70,.60),(.20,2.64,1.02)),((.43,1.58,.02),(.58,2.05,.22),(.62,2.32,.60),(.56,2.24,.92))]
    for d in dedo:
        for i in range(3): P.append(cap(d[i],d[i+1],.175-.022*i,.153-.022*i))
        P+=[ell(d[1],(.185,.17,.18)),ell(d[2],(.158,.15,.155))]
    P+=[cap((.40,.95,.12),(.82,1.28,.42),.22,.18),cap((.82,1.28,.42),(.92,1.62,.78),.18,.145),ell((.82,1.28,.42),(.2,.2,.2))]
    f=U(.12,box((0,1.22,0),(.52,.50,.19),.16),cap((0,-.5,-.12),(0,.95,-.02),.42,.38),ell((.34,1.05,.12),(.24,.34,.22)),ell((-.38,1.0,.10),(.17,.38,.18)));f=U(.07,f,*P)
    q=lambda p:f(p)+.028*np.sin(p[...,1]*9+3*np.sin(p[...,0]*4)+2*np.sin(p[...,2]*5))*np.sin(p[...,0]*11+p[...,2]*7)+.016*np.sin(p[...,1]*27+p[...,0]*13)
    gr=U(.03,q,toro((0,.42,-.06),.47,.075,rot(90,0,8)),toro((0,.60,-.05),.45,.05,rot(90,0,8)));malha(gr,(-1.05,-.5,-.75),(1.2,3.05,1.35),.026,'mao')
def coral():
    r=np.random.default_rng(4);P=[]
    def ramo(p,d,L,R,n):
        q=p+d*L;P.append(cap(p,q,R,R*.78))
        if n==0: P.append(ell(q,(R*1.25,)*3));return
        for k in range(2 if n<3 else 3):
            e=d+r.normal(0,.62,3)*A(1,.5,1);e[1]=abs(e[1])+.35;ramo(q,(e/np.linalg.norm(e)).astype(np.float32),L*r.uniform(.68,.9),R*.76,n-1)
    ramo(A(0,-.1,0),A(0,1,0),.32,.105,4);print(len(P));f=U(.05,*P)
    malha(f,(-1.35,-.2,-1.35),(1.35,1.95,1.35),.03,'coral')
for n in sys.argv[1:]: globals()[n]()
