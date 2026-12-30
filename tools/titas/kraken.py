from sdf import *
t0=time.time();g=np.random.default_rng(48);Pn=Pintura('kraken',.45,70);P=[];K=1.9
X=lambda px,py:((px-500)/100,(760-py)/100)
# ---- cabeça-casco: volumes do quadro (1 un = 100 px), com profundidade própria
dom=ell((0,4.3,-2.4),(4.0,2.75,3.6))
def casco(p):  # telhado de placas: domo com saias em degrau e aba frontal em bico
    q=p-A(0,4.3,-2.4);ang=np.arctan2(q[...,0],q[...,2]);d=dom(p);h=q[...,1];o=d
    for k,(y0,r) in enumerate(((.15,.50),(.95,.30),(1.75,.20))):
        yb=y0+.55*np.cos(ang*1.0)*(k==0)-.16*np.abs(np.sin(ang*5.5+k*1.3))-.12*np.sin(ang*13+k);f=np.clip((h-yb)/1.15,0,1);o=np.minimum(o,np.where(h>yb-.02,d-r*(1-f)*ss(h-yb,-.02,.05),9))
    return np.maximum(o,-(h+.35))
bico=lambda p:np.minimum.reduce([cap((0,4.1,.55),(0,3.35,1.55),.62,.60)(p),cap((0,3.35,1.55),(0.02,2.35,2.25),.60,.40)(p),cap((0.02,2.35,2.25),(.04,1.32,2.55),.40,.05)(p)])
face=mir(U(.45,ell((0,3.5,-1.2),(2.75,1.75,2.3)),fio_([(.35,3.05,1.45),(1.0,3.62,1.35),(1.9,4.45,.55),(2.5,4.9,-.4)],[.30,.36,.40,.42]),fio_([(1.15,2.98,1.05),(1.75,3.35,.75),(2.35,3.9,.2)],[.26,.30,.30]),
    fio_([(.42,2.95,1.6),(.9,2.55,1.55),(1.28,2.9,1.1),(1.75,3.05,.5)],[.30,.26,.30,.34]),fio_([(1.6,2.9,.3),(1.95,2.0,.6),(1.6,1.2,.9)],[.42,.32,.25])))
olhos=[(X(415,432),1.62,.17),(X(338,346),.98,.165),(X(320,392),.86,.165)];OL=[];
def dz(f,x,y,z=4.):  # profundidade da frente em (x,y)
    p=A(x,y,z)
    for _ in range(80):
        d=float(f(p[None])[0]);p[2]-=d*.8
        if abs(d)<.002:break
    return p[2]
cab0=U(.18,face,bico);
for (x,y),_,r in olhos:x=abs(x);OL.append((x,y,dz(cab0,x,y)-r*.62,r*1.3))
bocal=mir(U(.2,ell((0,1.75,.75),(.95,1.25,1.5)),cap((.0,1.5,1.4),(1.1,2.65,.9),.28,.22)))
palp=mir(U(.05,*[fio_([(x-r*1.25,y+r*.30,z+r*.55),(x-.1*r,y+r*.98,z+r*.95),(x+r*1.25,y+r*.85,z+r*.35)],[r*.28,r*.42,r*.26]) for x,y,z,r in OL],*[fio_([(x-r*1.2,y-r*.35,z+r*.6),(x,y-r*.95,z+r*.75),(x+r*1.2,y-r*.35,z+r*.3)],[r*.2,r*.28,r*.2]) for x,y,z,r in OL]))
cabeca=tira(.10,cab0,*[mir(ell((x,y,z+.34),(r*1.15,r*.85,.34))) for x,y,z,r in OL],bocal);cabeca=U(.06,U(.12,cabeca,palp),casco)
jaw0=mir(U(.22,fio_([(0,.32,2.35),(.55,.95,1.85),(1.15,1.75,1.15),(1.75,2.55,.2)],[.16,.24,.28,.30]),ell((0,.75,.9),(.75,.75,1.35))));jaw=tira(.14,jaw0,mir(ell((0,1.55,1.15),(.62,1.05,1.35))))
V,F=malhar(cabeca,(-4.6,1.0,-4.6),(4.6,7.6,3.2),.055,17000);W=pes(len(V),0);P.append(Peca(V,F,'cabeca',W,None,1.,'corpo'))
V,F=malhar(jaw,(-2.4,-.4,-1.4),(2.4,3.2,2.9),.045,3600);W=pes(len(V),1);P.append(Peca(V,F,'mandibula',W,None,1.,'corpo'))
# olhos, dentes, cracas e destroços presos no casco
for x,y,z,r in OL:
    for s in(1,-1):
        V_,F_,q,R=torno([(r*np.sin(a),-r*np.cos(a)) for a in np.linspace(.02,np.pi-.02,9)],14);P.append(Peca(V_[:,[0,2,1]]*A(s,1,1)*A(1,1,.8)+A(s*x,y,z),F_[:,::-1] if s>0 else F_,'olho',pes(len(V_),2 if False else 0),np.c_[V_[:,0]/r,V_[:,2]/r,np.full(len(V_),s)],1.6,'olho',R={**R,'N':norma(V_[:,[0,2,1]]*A(s,1,1))}))
def dente(b,d,c,r):
    b=A(*b);d=norma(A(*d)[None])[0];m=b+d*c*.55+A(0,0,.12*c);return tubo(curva([b-d*.12,m,b+d*c+A(0,0,-.10*c)],5),np.array([1,.95,.75,.42,.03])*r,None,6)
Lt=[];Lj=[]
for s in(1,-1):
    cu=curva([(s*.30,2.55,1.95),(s*.62,2.38,1.75),(s*.98,2.55,1.45),(s*1.30,2.85,1.1),(s*1.62,3.0,.62)],9)
    for i,p in enumerate(cu):Lt.append(dente(p,(s*.02-.10*s,-1,.10),.42+.34*np.sin(i*1.9)**2+(.18 if i in(1,4) else 0),.085))
    cu=curva([(s*.10,.42,2.42),(s*.42,.95,2.08),(s*.85,1.55,1.62),(s*1.3,2.15,.98),(s*1.55,2.6,.5)],10)
    for i,p in enumerate(cu):Lj.append(dente(p,(-s*.32,1,.05),.36+.30*np.sin(i*2.3+1)**2,.075))
for L_,b in((Lt,0),(Lj,1)):V,F,q,R=junta(L_);P.append(Peca(V,F,'dente',pes(len(V),b),q,1.1,'dente',R=R))
# língua e goela
V,F,q,R=tubo(curva([(0,1.0,-.6),(0,1.1,.4),(0,.85,1.3),(0,.95,1.95)],8),np.array([.5,.5,.46,.42,.36,.28,.18,.03]),np.array([.28,.26,.24,.2,.17,.13,.09,.02]),10,(0,1,0));P.append(Peca(V,F,'lingua',pes(len(V),1),q,.9,'lingua',R=R))
L=[]
for i in range(46):  # cracas e pedras na borda do casco
    a=(g.random()-.5)*3.6;y=4.55+g.random()*1.6;x_=np.sin(a);D_=A(np.sin(a)*4.4,0,np.cos(a)*4.0);p=A(0,y,-2.4)+D_
    for _ in range(40):p=p-norma(D_[None])[0]*float(cabeca(p[None])[0])*.8
    r=.07+.13*g.random()**2;V_,F_,q,R=torno([(r*1.1,-r*.4),(r,.3*r),(r*.62,r),(r*.34,r*.92),(.001,r*.3)],7);n=norma(D_[None]+A(0,2.2,0))[0];ux=norma(np.cross(n,A(1,.1,0))[None])[0];M=np.stack([ux,n,np.cross(ux,n)*-1]);L.append((V_@M+p,F_,np.c_[q,np.full(len(V_),g.random())],{**R,'N':R['N']@M}))
V,F,q,R=junta(L);P.append(Peca(V,F,'craca',pes(len(V),0),q,.8,'craca',R=R))
# ---- CORPO (v1.60): pescoço e peito com guelras, ombros de onde nascem os tentáculos e o manto de lula erguido atrás da cabeça
def peito(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]
    d=U(1.1,ell((0,-1.7,-3.3),(3.7,3.7,3.0)),ell((0,1.9,-3.0),(2.35,2.0,2.0)),mir(ell((3.5,-1.5,-2.6),(2.2,1.9,2.1))),mir(ell((4.6,-4.2,-2.3),(1.9,2.4,1.9))),ell((0,-5.8,-3.9),(4.9,3.6,3.9)))(p)
    fr=ss(z,-3.2,-1.6)*(1-ss(x,1.9,2.7));fase=(y+.16*x*x*.5)*1.25;t=fase-np.floor(fase)   # placas da barriga, sobrepostas de cima para baixo
    d=d-fr*(.26*t**.7*(1-ss(t,.90,1.0)))
    la=ss(x,2.0,2.7)*(1-ss(x,4.4,5.2))*ss(y,-2.6,-1.6)*(1-ss(y,.6,1.5))   # guelras: três cortes de cada lado
    g_=np.abs(((y*.85-x*.55+.35)*1.15)%1-.5);d=d+la*.30*(1-ss(g_,.10,.24))
    return d-.10*np.sin(y*2.3+x*1.7)*np.sin(z*2.1+x)*ss(x,1.5,3)
def nucleo_(p):return U(1.7,ell((0,.2,-9.0),(8.4,6.2,4.8)),ell((0,3.9,-8.9),(5.7,5.3,4.0)),mir(ell((6.4,-1.8,-6.0),(3.7,3.9,3.6))),ell((1.6,6.2,-9.6),(3.0,3.4,2.8)))(p)
NIV=(-3.2,-.9,1.4,3.6,5.6,7.4)
def linhas(p):  # altura relativa a cada fileira de placas (borda recortada)
    an=np.arctan2(p[...,0],p[...,2]+14.);x=p[...,0];return [p[...,1]-(y0-.55*np.abs(np.sin(an*(7.5+k%2)+k*1.7))-.16*np.sin(an*23+k*2)-.10*np.abs(x)*(k<4)) for k,y0 in enumerate(NIV)]
def manto(p):  # costas: placas sobrepostas em fileiras, como telhas de casco
    d=nucleo_(p);o=d
    for k,h in enumerate(linhas(p)):f=np.clip(h/2.5,0,1);r=(.95,.9,.85,.75,.62,.5)[k];o=np.minimum(o,np.where(h>-.03,d-r*(1-f)*ss(h,-.03,.07),9))
    return o
V,F=malhar(peito,(-7.2,-8.2,-8.2),(7.2,4.4,1.6),.12,9000);W=np.zeros((len(V),110));k=ss(V[:,1],.2,2.9);W[:,0]=k;W[:,2]=1-k;P.append(Peca(V,F,'peito',W,None,.62,'corpo'))
V,F=malhar(manto,(-11.4,-6.4,-14.8),(11.4,11.2,-1.2),.15,11000);W=np.zeros((len(V),110));k=ss(V[:,1],-3,3.);W[:,2]=1-k;W[:,3]=k;P.append(Peca(V,F,'manto',W,None,.42,'corpo'))
L=[];L2=[]
for i in range(58):  # cracas também no peito e no manto
    f_=peito if i<30 else manto;y=(-2.6+4.*g.random()) if i<30 else (3.+9*g.random());a=(g.random()-.5)*2.9;c_=A(0,y,-3.1 if i<30 else -7.6);D_=A(np.sin(a),0,np.cos(a));p=c_+D_*9
    if i<30 and abs(np.sin(a))<.62:continue
    for _ in range(60):p=p-D_*float(f_(p[None])[0])*.7
    if not np.all(np.abs(p)<16) or abs(float(f_(p[None])[0]))>.1:continue
    r=.10+.20*g.random()**2;V_,F_,q,R=torno([(r*1.1,-r*.4),(r,.3*r),(r*.62,r),(r*.34,r*.92),(.001,r*.3)],7);n=norma(D_[None]+A(0,.35,0))[0];ux=norma(np.cross(n,A(.1,1,0))[None])[0];M=np.stack([ux,n,np.cross(ux,n)*-1]);(L if i<30 else L2).append((V_@M+p,F_,np.c_[q,np.full(len(V_),r)],{**R,'N':R['N']@M}))
for L_,b in((L,2),(L2,3)):V,F,q,R=junta(L_);P.append(Peca(V,F,'craca',pes(len(V),b),q,.6,'cracac',R=R))
L=[]
for an,z0,c,r in((-74,-6.6,2.2,.42),(-55,-7.6,3.3,.55),(-37,-8.2,2.5,.46),(-21,-8.4,3.7,.60),(-4,-8.6,2.9,.52),(12,-8.8,4.3,.68),(30,-8.4,2.7,.5),(47,-7.9,3.6,.58),(66,-7.0,2.6,.46),(82,-6.2,1.7,.36),
    (-46,-5.6,1.7,.36),(-28,-5.8,1.4,.32),(27,-5.8,1.9,.38),(44,-5.5,1.4,.32),(60,-5.2,1.6,.34)):   # espinhos: a serra que recorta o céu
    a=np.deg2rad(an);D_=A(np.sin(a),np.cos(a),.10);p=A(0,1.2,z0)+D_*14
    for _ in range(90):p=p-D_*float(manto(p[None])[0])*.6
    b=p-D_*.5;q_=D_+A(.35*np.sin(a),0,-.45);cu=curva([b,b+D_*c*.45,b+D_*c*.62+norma(q_[None])[0]*c*.42],7);L.append(tubo(cu,np.array([1.15,1,.86,.68,.48,.26,.03])*r,None,8))
V,F,q,R=junta(L);P.append(Peca(V,F,'dente',pes(len(V),3),q,.8,'espinho',R=R))
def viga(a,b,r,n=6):return tubo(curva([a,(A(*a)+A(*b))/2+.04*(g.random(3)-.5),b],4),np.array([r,r*.95,r*.85,r*.6]),None,n)
def nau(o,M,k):  # restos de nau: mastro, vergas, cordas e vela rasgada
    f=lambda *p:A(*p)*k@M+o;L=[viga(f(0,-.4,0),f(0,2.3,0),.075*k),viga(f(-.95,1.5,.03),f(.85,1.72,.03),.045*k),viga(f(-.55,2.05,.03),f(.5,2.0,.03),.03*k),viga(f(0,2.2,0),f(-1.2,-.2,.3),.012*k,4),viga(f(0,2.2,0),f(1.1,-.2,.2),.012*k,4),viga(f(-.9,1.5,0),f(-.3,-.2,.5),.012*k,4)]
    u=np.linspace(0,1,9);v=np.linspace(0,1,7);S_=np.zeros((7,9,3))
    for i,t in enumerate(v):
        for j,w in enumerate(u):S_[i,j]=f(-.8+1.45*w,1.52+.2*w-t*(1.15+.25*np.sin(j*2.1))-(.18*g.random() if i==6 else 0),.08+.28*np.sin(np.pi*w)*np.sin(np.pi*t*.8)+.05*np.sin(j*1.7+i))
    return junta(L),G(S_)
for o,ax,az,k in(((-3.1,5.35,-.8),-.25,.45,.62),((2.35,5.75,-1.2),-.2,-.38,.52)):
    m,v=nau(A(*o),giro(ax,0,az).T,k);P.append(Peca(m[0],m[1],'madeira',pes(len(m[0]),0),m[2],.7,'nau',R=m[3]));P.append(Peca(np.r_[v[0],v[0]-v[3]['N']*.02],np.r_[v[1],v[1][:,::-1]+len(v[0])],'vela',pes(2*len(v[0]),0),np.r_[v[2],v[2]],.6,'pano',flex=np.r_[v[2][:,1],v[2][:,1]]*.5,R=dict(N=np.r_[v[3]['N'],-v[3]['N']],ab=np.r_[v[3]['ab'],v[3]['ab']],rid=np.r_[v[3]['rid'],v[3]['rid']+1])))
P.append(braco_mole(9.,.62,.03,46,12,16,'tent','tentaculo',.62,1,1.05))
# ---- cenário: borda de basalto molhado, nau partida, farol
def cen(L,mat,grupo,dens,k=1/K):
    V,F,q,R=junta(L) if isinstance(L,list) else L;P.append(Peca(V*k,F,mat,pes(len(V),0),q,dens,grupo,grupo=grupo,R={**R,'ab':R['ab']*k}))
L=[]
for i in range(34):
    a=2*np.pi*(i+.5*g.random())/34;r=11.2+.7*g.random();al=.5+1.3*g.random()**2*(.35 if np.sin(a)<-.4 else 1);L.append(bloco((np.cos(a)*r,al*.25-.75,np.sin(a)*r),(.75+.4*g.random(),al,.8+.4*g.random()),giro(.25*(g.random()-.5),g.random()*3,.35*(g.random()-.5)),.12,2,.5,i))
cen(L,'basalto','borda',.3);cen(penhasco(0,[(10.8,-.03),(11.9,-.6),(12.6,-1.7),(12.9,-3.2),(13.5,-5)],72,1.6,3),'basalto','borda',.2)
u=np.linspace(0,1,15);v=np.linspace(-1,1,13);Hn=np.zeros((15,13,3))
for i,t in enumerate(u):
    w=1.9*np.sin(np.pi*np.clip(t*.92+.08,0,1))**.55;fu=1.6+1.5*(2*t-1)**4
    for j,x in enumerate(v):Hn[i,j]=(np.sign(x)*w*np.abs(x)**.75,fu*np.abs(x)**2.2-.9+(.5*g.random()*(abs(x)>.95)),(t-.45)*11+(.8*x*x if t>.9 else 0))
hn=G(Hn);cas=(np.r_[hn[0],hn[0]-hn[3]['N']*.12],np.r_[hn[1],hn[1][:,::-1]+len(hn[0])],np.r_[hn[2],hn[2]],dict(N=np.r_[hn[3]['N'],-hn[3]['N']],ab=np.r_[hn[3]['ab'],hn[3]['ab']],rid=np.r_[hn[3]['rid'],hn[3]['rid']+1]))
m,vl=nau(A(0,.2,.6),giro(.1,.4,.12).T,3.1);cen([cas,m],'madeira','navio',.3);cen((np.r_[vl[0],vl[0]-vl[3]['N']*.05],np.r_[vl[1],vl[1][:,::-1]+len(vl[0])],np.r_[vl[2],vl[2]],dict(N=np.r_[vl[3]['N'],-vl[3]['N']],ab=np.r_[vl[3]['ab'],vl[3]['ab']],rid=np.r_[vl[3]['rid'],vl[3]['rid']+1])),'vela','navio',.3)
cen(torno([(3.0,-6),(2.7,-2),(2.35,3),(2.1,6.6),(2.6,6.9),(2.6,7.3),(1.7,7.35),(1.7,7.5)],18),'pedra','farol',.32);cen(torno([(1.35,7.4),(1.35,9.3)],14),'luzfarol','farol',.3);cen(torno([(1.9,9.2),(1.95,9.45),(1.2,10.2),(.2,10.9),(.01,11.2)],14),'madeira','farol',.3)
cen([bloco((np.cos(i*2.4)*3.6,-3.4+.8*g.random(),np.sin(i*2.4)*3.4),(1.5,1.5,1.4),giro(g.random(),g.random()*3,g.random()),.12,2,.7,i) for i in range(7)],'basalto','farol',.25)
# ---- matéria
def frente(c,ganho=1.35,lim=.05):
    Pp,N=c['P'],c['N'];px=np.c_[780+Pp[:,0]*100-0,760-Pp[:,1]*100];w=ss(N[:,2],lim,lim+.42);return px,w
def couro(P_,N):
    n=fbm(P_*1.6,4);cor=mist(hexc(0x3a2230)*.75,hexc(0x6b4550)*.62,ss(n,.35,.7));f1,f2,_=celula(P_*A(4.5,4.5,4.5),3);b=1-ss(f1,.12,.42);cor=mist(cor,hexc(0x8a6a62)*.5,.35*b);return cor,.05*b+.05*crista(P_*A(2.2,5,2.2),3),n
def lamina(P_):  # placas do casco
    q=P_-A(0,4.3,-2.4);a=np.arctan2(q[:,0],q[:,2]);u=np.c_[a*4.2,q[:,1]*2.6+.35*np.sin(a*9),0*a];f1,f2,cid=celula(u,9,.55);j=1-ss(f2-f1,0,.10);n=fbm(P_*2.2,4);cor=mist(hexc(0x3c4244)*.62,hexc(0x6d6a5e)*.6,ss(n,.35,.72))*(.7+.55*cid)[:,None];fe=ss(fbm(P_*3.1,3,4),.52,.66);cor=mist(cor,hexc(0x8a4f22)*.6,.65*fe);cor=mist(cor,hexc(0xb08a55)*.55,.5*(ss(f2-f1,.05,.12)*(1-ss(f2-f1,.12,.24))));return cor,.10*cid-.10*j+.05*n,j
def cabeca_(c):
    Pp,N=c['P'],c['N'];d=casco(Pp);sh=(d<.05)&(Pp[:,1]>3.9);cor,h,n=couro(Pp,N);c2,h2,j=lamina(Pp);cor=np.where(sh[:,None],c2,cor);h=np.where(sh,h2,h);px,w=frente(c);cf=Pn.ler(px)*1.55;w=w*ss(4.35-np.abs(Pp[:,0]),0,.4);cor=mist(cor,cf,w);h=h*(1-.8*w)+.05*w*Pn.ler(px,'det')
    dentro=ss(-(bocal(Pp)),-.12,.02)*(Pp[:,2]<2.);cor=mist(cor,hexc(0x4a1420)*.5,dentro*(1-.5*w));bi=ss(.10-bico(Pp),0,.1)*(Pp[:,1]<3.3);return dict(cor=cor,h=h,rug=np.where(sh,.50,.34)-.10*bi,met=.18*sh,emi=.36*(1-ss(np.abs(fbm(Pp*1.7,3,8)-.5),0,.02))*(~sh)*(1-w*.6))
def pele_(c,barriga):  # couro molhado com pintas que acendem em fila (luz viva de bicho de abismo)
    Pp,N=c['P'],c['N'];cor,h,n=couro(Pp*.62,N);x=np.abs(Pp[:,0]);v=fbm(Pp*.55,4,5);cor=cor*(.62+.75*v)[:,None];f1,f2,cid=celula(Pp*A(1.5,1.5,1.5),21);man=(1-ss(f1,.14,.30))*(cid>.45);cor=mist(cor,hexc(0x2a6a70)*.55,.45*man);cor=mist(cor,hexc(0x1a3036)*.5,.55*ss(-N[:,1],-.1,.8))
    a_,b_,ci=celula(Pp*A(2.6,2.6,2.6),33);emi=.0*x;emi=(1-ss(a_,.10,.24))*(ci>.72)*.5;h=h+.10*crista(Pp*A(.9,1.6,.9),4)+.05*man;al=ss(fbm(Pp*.8,3,2),.55,.72)*ss(N[:,1],.0,.6);cor=mist(cor,hexc(0x2c4438)*.5,.6*al);return cor,h,n,emi
def peito_(c):
    Pp,N=c['P'],c['N'];cor,h,n,emi=pele_(c,1);x,y,z=np.abs(Pp[:,0]),Pp[:,1],Pp[:,2];fr=ss(z,-3.2,-1.6)*(1-ss(x,1.9,2.7));fase=(y+.08*x*x)*1.25;t=fase-np.floor(fase);osso=mist(hexc(0x5a5648)*.5,hexc(0xa89a7a)*.55,ss(fbm(Pp*A(1.2,3,1.2),4),.35,.7))*(.45+.75*ss(t,.0,.75))[:,None]
    cor=mist(cor,osso,.88*fr);h=h*(1-.6*fr)+fr*(.10*crista(Pp*A(3,.8,1),3)-.14*(1-ss(np.minimum(t,1-t),0,.07)));la=ss(x,2.0,2.7)*(1-ss(x,4.4,5.2))*ss(y,-2.6,-1.6)*(1-ss(y,.6,1.5));g_=np.abs(((y*.85-x*.55+.35)*1.15)%1-.5);co=la*(1-ss(g_,.08,.20));cor=mist(cor,hexc(0x7a2436)*.6,co)
    return dict(cor=cor,h=h,rug=.34-.06*fr+.1*n,emi=np.maximum(emi*(1-fr),np.maximum(.62*co,.42*fr*(1-ss(t,.0,.10)))))
def manto_(c):
    Pp,N=c['P'],c['N'];cor,h,n,emi=pele_(c,0);H=np.stack(linhas(Pp),-1);H=np.where(H>-.02,H,9);t=H.min(-1);an=np.arctan2(Pp[:,0],Pp[:,2]+14);u=np.c_[an*15,Pp[:,1]*1.1,0*an];f1,f2,cid=celula(u,9,.5);jn=1-ss(f2-f1,0,.09)
    v=fbm(Pp*.9,4);casca=mist(hexc(0x2f3a3c)*.62,hexc(0x7c7a68)*.6,ss(v,.32,.72))*(.55+.5*cid+.55*(1-ss(t,0,.5)))[:,None];casca=casca*(1-.45*jn)[:,None];w=1-ss(t,1.7,2.4);cor=mist(cor,casca,w);al=ss(fbm(Pp*1.1,3,2),.5,.68)*ss(N[:,1],-.1,.5);cor=mist(cor,hexc(0x24483c)*.55,.7*al)
    sob=ss(-N[:,1],.35,.8);cor=mist(cor,hexc(0x1b2c30)*.4,.7*sob);h=h*.6+w*(.12*crista(Pp*A(2.4,.7,2.4),4)-.10*jn);fr=ss(t,1.9,2.35);return dict(cor=cor,h=h,rug=.36+.2*w*n,emi=np.maximum(emi*(1-w)*1.2,.55*fr*ss(v,.45,.6)))
def mandibula_(c):
    Pp,N=c['P'],c['N'];cor,h,n=couro(Pp,N);px,w=frente(c);cor=mist(cor,Pn.ler(px)*1.5,w*.85);d=ss(-(ell((0,1.55,1.15),(.62,1.05,1.35))(np.stack([np.abs(Pp[:,0]),Pp[:,1],Pp[:,2]],-1))),-.12,.0);cor=mist(cor,hexc(0x5a1826)*.5,d*.7);return dict(cor=cor,h=h+.04*w*Pn.ler(px,'det'),rug=.32+0*n)
def olho_(c):
    x,y,s=c['A'][:,0],c['A'][:,1],c['A'][:,2];r=np.hypot(x,y);fr=c['N'][:,2]>.05;an=np.arctan2(y,x);iris=1-ss(r,.62,.70);pup=1-ss(np.hypot(x*4.2,y*1.15),.55,.66);f=.65+.35*np.sin(an*22+3*fbm(c['P']*30,2));cor=mist(hexc(0x7a5a30)*.6,mist(hexc(0xffd070),hexc(0xd07018),ss(r,.1,.6))*f[:,None],iris*fr);cor=cor*(1-.97*pup*fr)[:,None];return dict(cor=cor,h=0*r,rug=.12+0*r,emi=(.95*iris*(1-pup)*fr*(.55+.45*f)))
def dente_(c):v=c['A'][:,1];n=fbm(c['P']*9,3);return dict(cor=mist(hexc(0x6a4a30)*.6,hexc(0xd8c49a)*.7,ss(v,.05,.55))*(.7+.5*n)[:,None],h=.01*n,rug=.3+0*n)
def lingua_(c):n=fbm(c['P']*7,3);return dict(cor=mist(hexc(0x4a1018),hexc(0x8a3038),n)*.7,h=.03*n,rug=.25+0*n)
def craca_(c):v=c['A'][:,1];n=fbm(c['P']*8,2);return dict(cor=mist(hexc(0x8a8270)*.6,hexc(0x2a2420)*.5,ss(v,.62,.85))*(.6+.7*n)[:,None],h=.02*n,rug=.8+0*n)
def madeira_(c):
    q=c['A'];P_=c['P'];n=fbm(np.c_[q[:,0]*24,q[:,1]*3,q[:,2]*0+P_[:,2]*.0],4);v=fbm(P_*3,3);cor=mist(hexc(0x2e2018)*.6,hexc(0x6e5238)*.55,n)*(.6+.7*v)[:,None];t=np.abs((q[:,0]*13)%1-.5);j=1-ss(t,.0,.09);return dict(cor=cor*(1-.6*j)[:,None],h=.03*n-.03*j,rug=.72+0*n)
def vela_(c):n=fbm(c['P']*4,4);return dict(cor=mist(hexc(0x4e4436)*.55,hexc(0x9a8c70)*.55,n)*(1-.5*ss(c['A'][:,1],.6,1))[:,None],h=.02*fbm(c['P']*14,2),rug=.9+0*n)
def tent_(c):
    q=c['A'];Pp=c['P'];u,v,t,r=q.T;fr=np.cos(u*2*np.pi);cor,h,n=couro(Pp*1.3,c['N']);dor=ss(-fr,-.1,.7);cor=mist(mist(cor*1.25,hexc(0x9a7468)*.62,ss(fr,.35,.9)*(t<.5)),cor*.75,dor);f1,f2,_=celula(np.c_[u*9,v*42,0*u],5);b=(1-ss(f1,.10,.40))*dor;cor=mist(cor,hexc(0x9a5a3a)*.5,.4*b);an=.5+.5*np.sin(v*9*2*np.pi*2.6);h=h*.6+.06*b*r*2+.02*an
    vs=t>=.999;w=(t-1)*.95;cv=mist(hexc(0x7a4a44)*.6,hexc(0xd8b098)*.62,ss(w,.12,.42)*(1-ss(w,.55,.8)));cv=mist(cv,hexc(0x3a141c)*.5,ss(w,.72,.95));cor=np.where(vs[:,None],cv,cor);return dict(cor=cor,h=np.where(vs,0,h),rug=np.where(vs,.35,.30),emi=np.where(vs,.30*(1-ss(np.abs(w-.5),0,.2)),.34*(1-ss(np.abs(fbm(Pp*2.1,3,8)-.5),0,.018))))
def basalto_(c):
    P_=c['P']*K;n=crista(P_*A(.7,.9,.7),4);cor=mist(hexc(0x14181b)*.7,hexc(0x3c4446)*.55,n**1.6);al=ss(fbm(P_*.9,3,2),.5,.7)*ss(c['N'][:,1],.1,.7);cor=mist(cor,hexc(0x2c4438)*.45,.6*al);return dict(cor=cor,h=.14*n,rug=.34+.25*n)
def pedra_(c):
    q=c['A'];lin=q[:,1]*16;t=np.abs((q[:,0]*14+.5*np.floor(lin))%1-.5);j=np.maximum(1-ss(np.abs(lin%1-.5)*-1+.5,0,.08),1-ss(.5-t,0,.05));n=fbm(c['P']*K*1.3,4);cor=mist(hexc(0x565a58)*.5,hexc(0x9a988a)*.5,n)*(1-.55*j)[:,None];return dict(cor=cor,h=.04*n-.05*j,rug=.6+0*n)
def luzfarol_(c):v=c['A'][:,0];b=np.abs((v*8)%1-.5)>.42;return dict(cor=np.where(b[:,None],A(.02,.02,.02),A(.9,.6,.25)),h=0*v,rug=.3+0*v,emi=np.where(b,0,1.))
MATS=dict(peito=peito_,manto=manto_,cabeca=cabeca_,mandibula=mandibula_,olho=olho_,dente=dente_,lingua=lingua_,craca=craca_,madeira=madeira_,vela=vela_,tent=tent_,basalto=basalto_,pedra=pedra_,luzfarol=luzfarol_)
def chao(p):  # basalto rachado, com poças e uma espiral gravada pela maré
    x,y=p.T;r=np.hypot(x,y);a=np.arctan2(x,y);P_=np.c_[x,y,0*x];w=.8*(fbm(P_*.4,3)[:,None]-.5);f1,f2,cid=celula(P_*A(.36,.36,1)+w+A(0,0,.5),12,1.);d=f2-f1;j=1-ss(d,0,.05);g1,g2,c2=celula(P_*A(1.1,1.1,1)+w*2+A(0,0,.5),14,1.);j2=(1-ss(g2-g1,0,.035))*.45;n=fbm(P_*1.3,5);cr=crista(P_*.8,4)
    cor=mist(hexc(0x1c2124)*.8,hexc(0x4a5254)*.62,cr**1.5*(.5+.7*cid))*(.8+.4*n)[:,None];po=ss(.52-fbm(P_*.33+4,3),0,.06);cor=mist(cor,hexc(0x10201f)*.8,.8*po);h=(.10*cid+.06*cr)*(1-.9*po)-.12*j-.05*j2
    sp=np.abs(((a/(2*np.pi)*3+np.log(r+.6)*1.35)%1)-.5);es=(1-ss(sp,.03,.055))*ss(r,2.2,2.8)*(1-ss(r,8.6,9.6))*ss(fbm(P_*1.1+8,3),.30,.5);an=(1-ss(np.abs(r-10.1),.10,.16))*ss(fbm(P_*1.5+2,3),.3,.5);e=np.maximum(es,an);h=h-.05*e;cor=mist(cor,hexc(0x1f6e6a)*.7,.75*e);sal=ss(r,9.5,11)*ss(n,.45,.65);cor=mist(cor,hexc(0x9aa8a0)*.5,.45*sal)
    return dict(cor=cor*(1-.35*j)[:,None],h=h,emi=np.maximum(.75*e,.55*j*ss(fbm(P_*.4+1,2),.48,.62)))
if __name__=='__main__':
    assert all(np.abs(p.V).max()<60 for p in P),[(p.nome,np.abs(p.V).max()) for p in P]
    print({p.nome:len(p.F) for p in P},sum(len(p.F) for p in P),round(time.time()-t0,1))
    if 'barro' in sys.argv:barro('b_kraken.jpg',[p for p in P if p.grupo not in('borda','navio','farol','tentaculo')],[((0,.5,34),(0,3.2,-4),36),((24,6,24),(0,3,-4),38)],700,560)
    if 'assa' in sys.argv:
        pi=piso('kraken',chao);M=assar(P,MATS,1024,'kraken',ao_dist=1.6,ao_n=36);M['img'].update(pi);exporta('kraken',M,[('cabeca',-1,(0,3.2,-2.2)),('mandibula',0,(0,2.75,-.2)),('tronco',-1,(0,-1.5,-3.2)),('manto',2,(0,0,-8.6))],P,dict(nb=16,comp=9.))
