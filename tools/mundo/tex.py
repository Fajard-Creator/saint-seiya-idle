import numpy as np,cv2;from PIL import Image,ImageDraw;from scipy import ndimage as nd
from lerhdr import srgb,lin
R=np.random.default_rng(11);O='sai/'
def im(p,n): return cv2.resize(cv2.imread(p),(n,n),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255
def g(a,s): return cv2.GaussianBlur(np.pad(a,[(64,64),(64,64)]+[(0,0)]*(a.ndim-2),'wrap'),(0,0),s)[64:-64,64:-64]
def ruido(n,c,oit=4,sem=0):
    r=np.random.default_rng(sem);o=np.zeros((n,n),np.float32);am=1;t=0
    for k in range(oit):
        m=c*2**k
        if m>n//2: break
        b=r.random((m,m)).astype(np.float32);b=np.pad(b,2,'wrap');z=cv2.resize(b,None,fx=n/m,fy=n/m,interpolation=cv2.INTER_CUBIC);q=int(2*n/m);o+=am*z[q:q+n,q:q+n];t+=am;am*=.5
    return o/t
def salva(a,nome,q,n=1024):
    a=np.clip(a,0,1);
    if a.shape[0]!=n: a=cv2.resize(a.astype(np.float32),(int(n*a.shape[1]/a.shape[0]),n),interpolation=cv2.INTER_AREA)
    i=Image.fromarray((a*255+.5).astype(np.uint8));i.save(O+nome+'.webp',quality=q,method=6);import os;print(nome,os.path.getsize(O+nome+'.webp')//1024,'KB',a.shape)
def normal(h,px): # h em metros, px metros por pixel
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px);dy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px);n=np.stack([-dx,dy,np.ones_like(h)],2);return n/np.linalg.norm(n,axis=2,keepdims=True)
# ---------- PISO: lajes de marmore
N=2048;L=4.;px=L/N;y,x=np.mgrid[0:N,0:N].astype(np.float32)*px
wx=(ruido(N,16,3,1)-.5)*.022+(ruido(N,90,2,2)-.5)*.010;wy=(ruido(N,16,3,3)-.5)*.022+(ruido(N,90,2,4)-.5)*.010
X=(x+wx)%L;Y=(y+wy)%L
mar=lin(im('tex2/marble_cliff_05__Diffuse.jpg',N));ml=mar.mean(2);veio=ml/g(ml,40)-1;cor=mar/ml[...,None];cor=cor/cor.mean((0,1))
mdis=im('tex2/marble_cliff_05__Displacement.jpg',N)[...,0];mdis=mdis-g(mdis,30)
sujo=ruido(N,4,5,8);fino=ruido(N,128,3,9)
H=np.zeros((N,N),np.float32);A=np.zeros((N,N,3),np.float32);D=np.zeros((N,N),np.float32)
hs=np.array([.86,.70,.90,.74,.80]);y0=0
for f,h in enumerate(hs):
    k=3 if f%2 else 4;w=R.uniform(.8,1.25,k);w=w/w.sum()*L;x0=R.uniform(0,L)
    for q in range(k):
        cx,cy=x0+w[q]/2,y0+h/2;dx=(X-cx+L/2)%L-L/2;dy=(Y-cy+L/2)%L-L/2
        r=.035;ax=np.abs(dx)-(w[q]/2-.009)+r;ay=np.abs(dy)-(h/2-.009)+r
        d=-(np.hypot(np.maximum(ax,0),np.maximum(ay,0))+np.minimum(np.maximum(ax,ay),0)-r)
        m=d>-.012
        if m.any():
            sx,sy=R.integers(0,N,2);rot=R.integers(0,4)
            def tr(a): return np.roll(np.rot90(a,rot),(sx,sy),(0,1))
            v=tr(veio)[m];c=tr(cor)[m];tom=R.uniform(.86,1.10);quente=R.uniform(-.05,.05)
            a=.60*tom*(1+v*.62)[:,None]*(.45*c+.55)*np.array([1+quente,1,1-quente*1.4],np.float32)*np.array([1.03,.985,.90],np.float32)
            A[m]=a;D[m]=np.maximum(D[m],d[m])
            H[m]=(dx*R.uniform(-.007,.007)+dy*R.uniform(-.007,.007)+R.uniform(-.002,.002))[m]+tr(mdis)[m]*.007
        x0+=w[q]
    y0+=h
lasca=np.maximum(0,ruido(N,24,3,21)-.60)*.16*np.exp(-np.maximum(D,0)/.045);De=D-lasca
# rachas
tr=Image.new('L',(N,N));dr=ImageDraw.Draw(tr)
for i in range(9):
    p=R.uniform(0,N,2);a=R.uniform(0,6.28);pts=[tuple(p)]
    for j in range(int(R.integers(14,34))): a+=R.normal(0,.33);p=p+18*np.array([np.cos(a),np.sin(a)]);pts.append(tuple(p))
    for ox in (-N,0,N):
        for oy in (-N,0,N): dr.line([(u+ox,v+oy) for u,v in pts],fill=int(R.integers(120,255)),width=int(R.integers(2,5)))
racha=g(np.asarray(tr,np.float32)/255,1.1)
borda=np.clip(De/.026,0,1);borda=borda*borda*(3-2*borda);dentro=(De>.004).astype(np.float32)
alto=H*dentro+borda*.014-racha*.006+(1-borda)*(fino-.5)*.006
gasto=np.exp(-np.maximum(De,0)/.075)
terra=np.array([.20,.165,.12],np.float32)*(.7+.6*fino[...,None])
Af=A*(1-.34*gasto*(.35+sujo))[...,None]*(.86+.26*sujo)[...,None]*(1-.55*racha)[...,None]
Af=Af*borda[...,None]+terra*(1-borda)[...,None]
n=normal(g(alto,.8),px)
lisura=np.clip(borda*(1-.42*gasto)*(1-racha*.8)*(.72+.5*(sujo-.5)-.22*np.clip(-veio*3,0,1)),0,1)
salva(srgb(Af),'piso-cor',80);rel=np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,.12+.88*lisura],2);salva(rel,'piso-rel',84)
# ---------- PEDRAS ESCANEADAS
def scan(n,nome,sat,alvo,q=(76,78),aux=None,fn=1.):
    c=lin(im(f'tex2/{n}__Diffuse.jpg',1024));ao=im(f'tex2/{n}__AO.jpg',1024)[...,0];l=c.mean(2,keepdims=True);c=l+(c-l)*sat;c=c/c.mean()*alvo;c=c*(.55+.45*ao[...,None]);big=g(c.mean(2),60);c=c*(big.mean()/big)[...,None]**.6
    nn=im(f'tex2/{n}__nor_gl.jpg',1024);b=im(f'tex2/{n}__Displacement.jpg',1024)[...,0];lo,hi=np.percentile(b,[1,99]);b=np.clip((b-lo)/(hi-lo),0,1)*(.4+.6*ao)
    if aux is not None: b=aux(n)
    salva(srgb(np.clip(c,0,1)),nome+'-cor',q[0]);salva(np.stack([nn[...,0],nn[...,1],b],2),nome+'-rel',q[1])
scan('marble_cliff_01','rocha',.55,.36);scan('large_sandstone_blocks_01','muro',.55,.42)
def verde(n):
    c=lin(im(f'tex2/{n}__Diffuse.jpg',1024));v=(c[...,1]-(c[...,0]+c[...,2])*.5)/c.mean(2);lo,hi=np.percentile(v,[25,88]);return g(np.clip((v-lo)/(hi-lo),0,1),1.2)
scan('coast_sand_rocks_02','solo',.35,.30,aux=verde)
# ---------- EMBLEMA E FRISO (R pedra escura, G bronze, B pedra clara)
def chave(u=64):
    W,Hh=8*u,8*u;i=Image.new('L',(W,Hh));d=ImageDraw.Draw(i)
    P=[(0,7),(0,1),(6,1),(6,5),(3,5),(3,3),(4.6,3)]
    for ox in (-8,0,8): d.line([((a+1+ox)*u,b*u) for a,b in P],fill=255,width=int(u*.9),joint='curve');d.line([((1+ox)*u-u*.45,7*u),((9+ox)*u,7*u)],fill=255,width=int(u*.9));[d.rectangle([(a+1+ox)*u-u*.45,b*u-u*.45,(a+1+ox)*u+u*.45,b*u+u*.45],fill=255) for a,b in P]
    return np.asarray(i,np.float32)/255
K=chave()
def amostra(u,v): return K[np.clip((v*K.shape[0]).astype(int),0,K.shape[0]-1),((u%1)*K.shape[1]).astype(int)%K.shape[1]]
M=3072;yy,xx=np.mgrid[0:M,0:M].astype(np.float32);xx=(xx+.5)/M*2-1;yy=(yy+.5)/M*2-1;r=np.hypot(xx,yy);t=np.arctan2(xx,-yy)
esc=np.zeros((M,M),np.float32);bro=esc.copy();cla=esc.copy();a01=lambda c,w:(np.abs(r-c)<w).astype(np.float32)
faixa=((r>.80)&(r<.945)).astype(np.float32);m=amostra(t/(2*np.pi)*44,(.935-r)/.125)*((r>.81)&(r<.935));esc+=faixa*(1-m);cla+=faixa*m
for c,w in ((.965,.0075),(.80,.006),(.948,.004),(.745,.0045),(.232,.0065),(.165,.004)): bro=np.maximum(bro,a01(c,w))
dente=((r>.752)&(r<.79)&(((t/(2*np.pi)*96)%1)<.5)).astype(np.float32);esc=np.maximum(esc,dente)
def raio(n,fase,ponta,base,larg):
    a=((t/(2*np.pi)*n+fase+.5)%1-.5)*2*np.pi/n;X=np.abs(r*np.sin(a));Z=r*np.cos(a);s=np.sign(np.sin(a))
    w=np.where(Z<base,larg*np.clip((Z-.0)/base,0,1),larg*np.clip((ponta-Z)/(ponta-base),0,1));d=w-X;return (d>0)&(r>.232),s,np.abs(d)<.0045
for n,fa,p,b,w in ((16,.5,.50,.30,.030),(8,.5,.60,.30,.055),(8,0.,.735,.30,.078)):
    dn,s,bd=raio(n,fa,p,b,w);bd&=(r>.232)&(r*np.cos(((t/(2*np.pi)*n+fa+.5)%1-.5)*2*np.pi/n)<p)
    esc=np.where(dn,(s>0)*1.,esc);cla=np.where(dn,(s<=0)*1.,cla);bro=np.where(dn,0,bro);bro=np.maximum(bro,bd*1.)
dn,s,bd=raio(12,0,.15,.05,.024);
c0=r<.165;esc=np.where(c0,1.,esc);a=((t/(2*np.pi)*12+.5)%1-.5)*2*np.pi/12;w=np.where(r>.05,.03*np.clip((.15-r*np.cos(a))/.1,0,1),0);sol=(np.abs(r*np.sin(a))<w)|(r<.055);bro=np.where(c0&sol,1.,bro);bro=np.where(np.abs(r-.068)<.006,0,bro)
for z in (esc,bro,cla): z*=(r<.975)
esc*=(1-bro);cla*=(1-bro)
salva(np.stack([esc,bro,cla],2),'emblema',82)
W,Hh=2048,512;v,u=np.mgrid[0:Hh,0:W].astype(np.float32);u/=W;v/=Hh  # v 0 = borda da via
e=np.zeros((Hh,W),np.float32);b=e.copy();c=e.copy();f=(v>.12)&(v<.80);m=amostra(u*8,(v-.17)/.58)*((v>.17)&(v<.75));e[f]=1-m[f];c[f]=m[f]
for q,w in ((.095,.020),(.825,.020),(.90,.010)): b=np.maximum(b,np.abs(v-q)<w)
e*=(1-b);c*=(1-b);z=np.stack([e,b,c],2);z=cv2.resize(z,(1024,256),interpolation=cv2.INTER_AREA);Image.fromarray((z*255).astype(np.uint8)).save(O+'friso.webp',quality=84,method=6)
# ---------- ruido de nuvem/agua (R,G fbm; B dobras)
n1=ruido(512,4,6,31);n2=ruido(512,6,6,33);d=1-np.abs(ruido(512,5,5,35)*2-1);f=lambda a:(a-a.min())/(a.max()-a.min());salva(np.stack([f(n1),f(n2),f(d)],2),'ruido',80,512)
