from comum import *
g=np.random.default_rng(12);Pn=Pintura('hiperion',.6,60);cabeca_maior(1.2);K=2.6
H=Humano({**BASE_H,**BRAVO,'macrodetails/caucasian-male-old':.6,'macrodetails/caucasian-male-young':.4},K=1.,musc=1.15,limpa=lambda c,n:(c[:,1]<1.9)&(np.abs(c[:,0])<2.2));ossos_pelo(H);o={k:v[1] for k,v in H.h.items()};P=[H.corpo('pele',1.)]+rostos(H)
L_=np.load('lm_hiperion.npy');R_=Rosto(H,{i:tuple(L_[i,:2]) for i in IDX})
ombreiras(H,P,'ombreira',2,1.04)
for l,s in(('L',1),('R',-1)):  # emblema solar de cada ombro
    c=o['braco'+l]+A(.62*s,.72,.62);ex=norma(A(.55*s,.55,.7)[None])[0];ux=norma(np.cross(A(0,1,0),ex)[None])[0];uy=np.cross(ex,ux);M=np.stack([ux,ex,uy]);L=[torno([(.36,-.05),(.37,.05),(.31,.10),(.28,.06),(.2,.13),(.001,.17)],20)]
    for i in range(12):a=i*np.pi/6;d=A(np.sin(a),0,np.cos(a));L.append(tubo(curva([d*.34,d*.5+A(0,.03,0),d*(.68 if i%2 else .54)],4),np.array([.06,.055,.035,.004]),None,4))
    V,F,q,R=junta(L);P.append(Peca(V@M+c,F,'ouro',H.peso(len(V),'clav'+l)*.6+H.peso(len(V),'braco'+l)*.4,q,1.1,'emblema',R={**R,'N':R['N']@M}))
for l in 'LR':
    pf=lambda v:.06+.04*np.abs(np.sin(v*np.pi*2))**.5+.08*(ss(v,.92,1)+1-ss(v,0,.08));V,F,q,R=anel_membro(H,o['ante'+l],o['mao'+l],.62,.96,11,20,pf,['ante'+l,'torc'+l]);P.append(Peca(V,F,'ouro',H.peso(len(V),'torc'+l),np.c_[q,np.full(len(q),3)],.9,'bracelete',R=R))
barba(H,P,g,((13,1.9,.25,-.10),(15,1.65,.22,.05),(14,1.35,.19,.16),(12,1.0,.155,.26),(9,.65,.12,.33)),vento=.0,onda=.17,freq=11,abre=.42,dens=1.35)
def fl(p,n,t,r):
    s=1 if p[0]>0 else -1;w=np.sin(t*9+r[2]*6);tr=ss(p[2],-.4,.9);lad=s*(.35+.75*r[3])*t+.17*w*t**.6*1.2
    return n*(.62+.25*r[4])*np.sin(np.pi*min(1,t*.72))+A(lad*(1+.5*t),(.55*tr*np.sin(np.pi*min(1,t*1.1))-(1.55+.75*r[5])*t**1.5)*1.0+.12*np.cos(t*8+r[1]*6)*t,-.35*t*tr-.25*t*t+.14*np.cos(t*9+r[0]*6)*t)
juba(H,P,g,74,fl,.27,linha=lambda V:(V[:,1]>7.45)&(V[:,2]<1.52-1.25*ss(9.0-V[:,1],0,1.2)),dens=1.05,flex=.55,seg=13)
cen=cenario(H,P,K);L=[]
for i in range(30):
    a=2*np.pi*(i+.5)/30;h=g.random()
    if h<.08:continue
    r=11.3+.3*(g.random()-.5);al=(.3+.55*g.random()**2)*(.7 if np.sin(a)<-.5 else 1);L.append(bloco((np.cos(a)*r,al*.5-.35,np.sin(a)*r),(1.08*(.9+.15*g.random()),al,.9),giro(.1*(g.random()-.5),-a+np.pi/2+.1*(g.random()-.5),.1*(g.random()-.5)),.12,3,.18,i))
cen(L,'arenito','borda',.4);cen(penhasco(0,[(10.7,-.02),(11.6,-.5),(12.2,-1.6),(11.2,-3.4),(11.8,-5),(9.4,-8),(7.5,-13)],80,1.7,4),'arenito','borda',.2)
L=[anel(9.4,.42,.4,0,2*np.pi,72,s=3),anel(10.6,.16,.25,0,2*np.pi,72,s=4)]
for i in range(24):
    a=i*np.pi/12;d=A(np.cos(a),np.sin(a),0);tm=5.2 if i%3==0 else 2.6;p=A(-np.sin(a),np.cos(a),0);w=.55 if i%3==0 else .34;cu=np.stack([d*10.6+p*0,d*(10.6+tm*.5)+p*(.25*(i%2*2-1)),d*(10.6+tm)]);L.append(tubo(curva(cu,6),np.array([1,.95,.8,.55,.28,.01])*w,np.array([1,.9,.8,.6,.4,.02])*.22,6))
cen(L,'ouro','coroa',.36)
def pico(s,h=15,r=5.2):return penhasco(0,[(r*1.5,-9),(r*1.25,-5),(r*1.05,-1),(r*.98,2.2),(r*.8,5),(r*.84,h*.55),(r*.55,h*.8),(r*.42,h*.93),(r*.05,h)][::-1],18,2.2,s)
cen(pico(2.),'arenito','penhaA',.24);cen(pico(7.,19,4.2),'arenito','penhaB',.24)
L=[bloco((np.cos(i*2.4)*(2+3*g.random()),(g.random()-.5)*5,np.sin(i*2.4)*2.5),(.5+.9*g.random(),.35+.5*g.random(),.4+.6*g.random()),giro(*g.random(3)*3),.16,2,.4,i) for i in range(9)];cen(L,'arenito','cacos',.28)
LUZ=((620,300),(790,330),(760,470),(600,430));mr=o['maoR'];ar=o['anteR']
def pele(c):
    Pp,N=c['P'],c['N'];px=lambda a,b:Pn.ler(quad(None,a*.40+.2*np.sin(b),b*.40,((620,560),(800,560),(790,740),(640,740))));cor=tri(Pp,N,px);cor=mist(cor,np.median(cor,0),.5);cor=mist(cor,hexc(0x9a6c48)*.62,.6)*.92
    lin=np.hypot((Pp[:,0]-.28*np.sin(Pp[:,1]*2.2))*1.1,np.maximum(0,np.abs(Pp[:,1]-4.4)-1.1)*.7);A_=np.exp(-lin**2/.9);m=np.clip(ss(fbm(Pp*.7,3,9),.40,.60)*.75+A_,0,1);e1,b1=fendas(Pp,A(1.05,.78,1.05),.15,m);e2,b2=fendas(Pp,A(2.7,2.2,2.7),.10,m*ss(fbm(Pp*1.3,2,4),.45,.6),.3,8)
    rio=1-ss(np.abs(Pp[:,0]-.28*np.sin(Pp[:,1]*2.2)-.16*(fbm(Pp*3,3)-.5)*2),.03,.12);rio=rio*(Pp[:,2]>.3)*ss(Pp[:,1],2.0,2.6)*(1-ss(Pp[:,1],5.55,5.85));e=np.clip(np.maximum.reduce([e1,.8*e2,rio]),0,1);b=np.maximum.reduce([b1,.6*b2,rio])
    # mão de luz: o braço direito vira ouro líquido
    ax=norma((mr-ar)[None])[0];tl=ss((Pp-ar)@ax,.6,2.6)*(Pp[:,0]<-2.6);cor=mist(cor,hexc(0xffc070)*.85,tl*.8);e=np.maximum(e,tl*(.42+.5*(1-ss(np.abs(fbm(Pp*3.2,3,3)-.5),.0,.09))));h=.04*fbm(Pp*5,3)+.02*crista(Pp*A(5,1.4,5),3)-.06*b;emi=.98*e
    cor,h,emi=rosto_pintado(H,Pn,R_,Pp,N,cor,h,emi,1.05,(0,-.3,.95));cor=cor*(1-.55*b*(1-e))[:,None];return dict(cor=cor,h=h,rug=.52+.15*fbm(Pp*3,2),emi=emi,met=.25*tl)
def ouro(c):
    q=c['A'];Pp=c['P'];n=fbm(Pp*(4 if c['p'].grupo=='corpo' else 2.2),4);cor=mist(hexc(0x7a4a1c)*.7,hexc(0xe8b45a)*.85,ss(n,.3,.7));f=np.sin(q[:,0]*2*np.pi*14)*(q[:,2]==3);return dict(cor=cor,h=.03*n+.02*f,rug=.30+.25*(1-n),met=.92+0*n,emi=.0*n)
def ombreira(c):
    q=c['A'];px=quad(None,q[:,0]*2,1-q[:,1]*.96,((420,280),(690,300),(640,410),(440,420)));cor=Pn.ler(px)*1.2;n=fbm(c['P']*4,4);o_=hexc(0xd49a48)*(.5+.7*n)[:,None];e=1-ss(np.minimum(1-q[:,1],q[:,1]),0,.12);cor=mist(mist(cor,o_,.35),o_*1.15,e);a=q[:,0]*2*np.pi*4.5;gr=np.clip(1-np.abs(np.sin(a))*6,0,1)*ss(q[:,1],.15,.3)*(1-ss(q[:,1],.7,.85));f1,b1=fendas(c['P'],A(1.2,1.2,1.2),.05,ss(fbm(c['P'],2,6),.45,.6));return dict(cor=cor,h=.05*Pn.ler(px,'det')+.05*e+.03*gr-.04*b1,rug=.36+.15*(1-n),met=.85+0*n,emi=.8*f1)
def barba_(c):cor=np.tile(hexc(0xd9a25a)*.75,(len(c['P']),1));cor,h,f=fios(c,cor);v=c['A'][:,1];return dict(cor=mist(cor*1.25,hexc(0xffe0a0)*.8,.25*ss(v,.5,1)),h=h,rug=.7+0*v,emi=.30*ss(v,.55,1)*f)
def cabelo(c):v=c['A'][:,1];cor=mist(hexc(0x8a4a18)*.7,hexc(0xffc860)*.95,ss(v,.05,.7));cor,h,f=fios(c,cor*1.2);return dict(cor=cor,h=h,rug=.65+0*v,emi=np.clip(ss(v,.30,1)*(.35+.65*f),0,1)*.92)
def arenito(c):
    P_=c['P']*K;n=fbm(P_*A(.5,1.6,.5),4);cr=crista(P_*A(.6,.9,.6),4);cor=mist(hexc(0x6a4426)*.62,hexc(0xc8965a)*.62,ss(n,.3,.7))*(.6+.6*cr)[:,None];e,b=fendas(P_,A(.42,.42,.42),.04,ss(fbm(P_*.35,2,5),.46,.6),.4,9);return dict(cor=cor*(1-.5*b)[:,None],h=.16*cr-.08*b,rug=.82+0*n,emi=.55*e)
def chao(p):
    x,y=p.T;r=np.hypot(x,y);a=np.arctan2(x,y);P_=np.c_[x,y,0*x];w=.6*(fbm(P_*.5,3)[:,None]-.5);f1,f2,cid=celula(P_*A(.42,.42,1)+w+A(0,0,.5),41,1.);d=f2-f1;j=1-ss(d,0,.05);n=fbm(P_*1.1,5);n2=fbm(P_*5,3);cor=mist(hexc(0x8a6a4a)*.60,hexc(0xd8c0a0)*.62,ss(n,.28,.72))*(.8+.35*cid)[:,None]*(.85+.3*n2)[:,None];h=.06*cid+.02*n-.10*j
    gasto=ss(fbm(P_*.42+9.3,3),.30,.52);N_=16;k=np.round(a/(2*np.pi/N_));da=a-k*2*np.pi/N_;la=np.where(k%2==0,.115,.07);co=np.where(k%2==0,9.3,6.4);ra=(np.abs(da)*r<la*(co-r)*1.05)*(r>3.0)*(r<co);bor=ra*(np.abs(da)*r>la*(co-r)*1.05-.09);an=0*r
    for c0,l in((10.35,.14),(9.8,.05),(3.0,.13),(2.5,.05)):an=np.maximum(an,1-ss(np.abs(r-c0),l,l+.05))
    ce=(r<2.3)*(1-ss(np.abs(np.sin(a*8+r*1.3)),.0,.25))*(r>.8);b=np.clip(np.maximum.reduce([an,bor*1.,ce*.8]),0,1)*(.25+.75*gasto);o_=mist(hexc(0x8a5420),hexc(0xffcc70),ss(n2,.3,.7))*.8;cor=mist(cor,hexc(0x7a4a28)*.6,.45*ra*(1-bor));cor=mist(cor,o_,b);h=h*(1-.6*b)+.02*b
    return dict(cor=cor*(1-.4*j)[:,None]*(1-.3*ss(r,9.8,11.2))[:,None],h=h,emi=np.clip(.75*j*ss(fbm(P_*.4+5,2),.46,.6)+.30*b*gasto,0,1))
MATS=dict(pele=pele,ouro=ouro,ombreira=ombreira,barba=barba_,cabelo=cabelo,arenito=arenito,olho=olho_brasa(0xfff0c0,0xffb040),dente=dente_osso)
fecha('hiperion',H,P,MATS,chao,K)
