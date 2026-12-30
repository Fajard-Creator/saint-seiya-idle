from comum import *
g=np.random.default_rng(36);Pn=Pintura('tifao',.55,60);cabeca_maior(1.18);K=2.6
def rugoso(s,V,N):  # carne de pedra: placas e sulcos fundos
    m=ss(V[:,1],6.6,6.2)*(1-ss(V[:,1],-9,-8.9)*0);f=.10*(crista(V*A(1.1,1.5,1.1),3,2)-.55)+.06*(crista(V*2.6,2,5)-.5);mao=(np.abs(V[:,0])>4.7)&(V[:,1]<3.2);return V+N*(f*m*np.where(mao,.35,1))[:,None]
H=Humano({**BASE_H,**BRAVO,'macrodetails/caucasian-male-old':.8,'macrodetails/african-male-young':.2,'head/head-square':1.1,'head/head-scale-horiz-incr':.5,'nose/nose-scale-horiz-incr':1.3,'nose/nose-flaring-incr':1.1,'nose/nose-hump-incr':0,'nose/nose-curve-concave':.8,'chin/chin-width-incr':1.2,'chin/chin-prognathism-incr':.9,'forehead/forehead-trans-forward':.9,'mouth/mouth-scale-horiz-incr':.8,'*cheek/#-cheek-volume-incr':.6,'*cheek/#-cheek-inner-decr':.2,'*arms/#-upperarm-muscle-incr':1.35},K=1.,musc=1.35,limpa=lambda c,n:(c[:,1]<1.9)&(np.abs(c[:,0])<2.2),extra=rugoso);ossos_pelo(H);o={k:v[1] for k,v in H.h.items()};P=[H.corpo('pele',1.)]+rostos(H)
R_=Rosto(H,pontos_tile({33:(128,180),133:(182,180),159:(155,160),145:(155,186),362:(300,176),263:(352,176),386:(326,158),374:(326,185),1:(240,150),2:(242,224),98:(196,212),327:(290,206),168:(238,118),61:(165,292),291:(320,276),0:(245,262),13:(246,272),14:(247,276),17:(250,300),107:(206,124),336:(270,118),70:(110,128),300:(370,112),10:(240,88),234:(52,210),454:(410,200),50:(85,245),280:(398,228),152:(262,440)},796,140,3.4))
ombreiras(H,P,'escama',3,1.03,1.6,.9,.22)
L=[]
def ch(p,q,r_,fim,r,n=8,k=12):return tubo(curva([p,q,r_,fim],k),r*(1-np.linspace(0,1,k)**1.5*.97),None,n)
for s in(1,-1):
    L.append(ch((s*.55,8.72,.95),(s*1.35,9.05,.95),(s*1.85,9.75,.75),(s*1.42,10.75,.55),.27,9,15));L.append(ch((s*.30,8.95,1.12),(s*.52,9.5,1.25),(s*.62,10.0,1.10),(s*.42,10.55,.9),.15));L.append(ch((s*.95,8.45,.3),(s*1.7,8.55,.0),(s*2.15,9.0,-.35),(s*2.1,9.65,-.6),.19));L.append(ch((s*.95,7.95,-.1),(s*1.55,7.85,-.4),(s*1.95,8.1,-.8),(s*2.0,8.55,-1.1),.14))
L.append(ch((0,8.95,1.2),(0,9.35,1.4),(0,9.75,1.35),(0,10.15,1.15),.12))
V,F,q,R=junta(L);P.append(Peca(V,F,'chifre',H.peso(len(V),'cabeca'),q,1.,'chifres',R=R))
V,F,q,R=tubo(curva([A(.98*np.sin(a),8.62-.10*np.cos(a)+.0,.46+1.12*np.cos(a)) for a in np.linspace(-2.2,2.2,16)],36),.11,.17,7,(0,1,0));P.append(Peca(V,F,'chifre',H.peso(len(V),'cabeca'),np.c_[q[:,0],q[:,1]*0+.5],.9,'tiara',R=R))
barba(H,P,g,((11,1.5,.20,-.10),(13,1.25,.17,.05),(11,.95,.14,.16),(9,.65,.11,.26)),vento=.0,onda=.12,freq=9,abre=.5,dens=1.25,seg=10,bigode=3)
def fl(p,n,t,r):  # crina curta e eriçada, sem cobrir os chifres
    s=1 if p[0]>0 else -1;w=np.sin(t*9+r[2]*6);return n*(.42*t)+A(s*(.22+.35*r[3])*t+.12*w*t**.7,(.30+.25*r[4])*np.sin(np.pi*min(1,t*.95))-(.5+1.0*r[5])*t*t*(1.2 if p[1]<8.4 else .5),-.45*t*t+.12*np.cos(t*8+r[0]*6)*t)
juba(H,P,g,46,fl,.22,linha=lambda V:(V[:,1]>7.45)&(V[:,2]<1.45-1.25*ss(9.0-V[:,1],0,1.2)),dens=1.0,flex=.5,seg=10);garras(H,P,g,'garra',.50,.10)
# dragão das costas
def cab_dragao(c0,r,nb,gr):
    e=1.0;Y=lambda x,y,z:(x*e,c0+y*e,z*e)
    cr=mir(U(.12,fio_([Y(0,-.05,0),Y(0,.45,-.10),Y(0,1.0,-.02),Y(0,1.55,.02)],[.31,.34,.24,.15]),fio_([Y(.10,.45,-.30),Y(.20,.85,-.24),Y(.10,1.35,-.14)],[.10,.11,.06]),ell(Y(.24,.30,.08),(.19,.34,.24)),ell(Y(.07,1.52,-.06),(.08,.10,.08))));cr=tira(.05,cr,mir(ell(Y(.24,.80,-.10),(.10,.13,.08))),ell(Y(0,1.0,.24),(.22,.75,.16)))
    ja=mir(U(.10,fio_([Y(.18,.18,.20),Y(.16,.75,.24),Y(.05,1.42,.17)],[.10,.10,.075]),fio_([Y(0,.2,.26),Y(0,1.38,.21)],[.13,.07])));Ps=[]
    V,F=malhar(cr,(-.7,c0-.45,-.7),(.7,c0+1.8,.6),.032,900);Ps.append(Peca(V,F,'dragao',pes(len(V),nb),None,1.3,gr,grupo=gr));V,F=malhar(ja,(-.5,c0-.05,-.05),(.5,c0+1.65,.55),.032,320);Ps.append(Peca(V,F,'dragao',pes(len(V),nb+1),None,1.2,gr,grupo=gr))
    L=[];Lj=[]
    for s in(1,-1):
        L.append(ch(Y(s*.17,.18,-.25),Y(s*.30,-.10,-.42),Y(s*.36,-.45,-.50),Y(s*.28,-.85,-.44),.095,6,7));L.append(ch(Y(s*.29,.20,-.06),Y(s*.46,-.02,-.10),Y(s*.52,-.25,-.10),Y(s*.48,-.50,-.05),.065,5,6))
        for i in range(5):t=i/4;L.append(tubo(curva([Y(s*(.19-.09*t),.62+.85*t,.03),Y(s*(.18-.08*t),.62+.85*t,.14),Y(s*(.16-.07*t),.60+.85*t,.20+.10*(i in(3,4)))],4),np.array([.045,.034,.018,.003]),None,4))
        for i in range(4):t=i/3;Lj.append(tubo(curva([Y(s*(.15-.09*t),.62+.76*t,.16),Y(s*(.15-.09*t),.62+.76*t,.08),Y(s*(.14-.08*t),.60+.76*t,.0)],4),np.array([.04,.03,.016,.003]),None,4))
    for l_,b in((L,nb),(Lj,nb+1)):V,F,q,R=junta(l_);Ps.append(Peca(V,F,'chifre',pes(len(V),b),q,1.,gr,grupo=gr,R=R))
    for s in(1,-1):V,F,q,R=torno([(.075*np.sin(a),-.075*np.cos(a)) for a in np.linspace(.03,np.pi-.03,5)],7);Ps.append(Peca(V+A(*Y(s*.235,.80,-.12)),F,'olhod',pes(len(V),nb),q,1.3,gr,grupo=gr,R=R))
    return Ps
P+=cobra(g,6.4,.50,14,'dragao','serpente',.75,cabeca=cab_dragao)
P+=cobra(g,13.,1.02,20,'dragao','cauda',.42,42,12,16,ponta=True)
cen=cenario(H,P,K);borda_rocha(cen,g,'rocha',30,(.45,1.5),.32,.4);cen(pico(3.,21,5.5,3.),'rocha','picoA',.22);cen(pico(11.,14,4.2,2.6),'rocha','picoB',.22)
def pele(c):
    Pp,N=c['P'],c['N'];px=lambda a,b:Pn.ler(quad(None,a*.42+.2*np.sin(b),b*.42,((700,265),(980,265),(960,420),(720,420))));cor=tri(Pp,N,px);cor=mist(cor,np.median(cor,0),.35);cor=mist(cor,hexc(0x7a5a50)*.62,.55)*1.5;cen_=np.exp(-((Pp[:,0]*.9)**2+((Pp[:,1]-4.6)*.45)**2)*.55);m=np.clip(ss(fbm(Pp*.8,3,9),.36,.56)*.85+cen_,0,1);e1,b1=fendas(Pp,A(1.25,.9,1.25),.15,m,.45);e2,b2=fendas(Pp,A(3.,2.5,3.),.11,m*ss(fbm(Pp*1.4,2,4),.42,.6),.35,8);e=np.clip(np.maximum(e1,.75*e2),0,1);b=np.maximum(b1,.6*b2);h=.09*crista(Pp*A(2.4,3.2,2.4),4)-.09*b+.02*fbm(Pp*9,2);mao=ss(np.abs(Pp[:,0]),4.1,5.4);cor=mist(cor,hexc(0x4a3634)*.7,.5*mao)
    cor,h,emi=rosto_pintado(H,Pn,R_,Pp,N,cor,h,.98*e,1.25,(0,-.5,.86));L=cor.mean(1);return dict(cor=cor*(1-.6*b*(1-e))[:,None],h=h,rug=.62-.15*fbm(Pp*4,2),emi=emi)
def dragao(c):
    q=c['A'];Pp=c['P'];cab=(q[:,3]==0);u,v,t,r=q.T;big=c['p'].grupo=='cauda';nu,nv=(16,64) if big else (12,46);hh,bo,cid=escama_h(np.where(cab,np.arctan2(Pp[:,0],-Pp[:,2])*1.6,u*nu),np.where(cab,Pp[:,1]*7,v*nv));ba=ss(np.cos(u*2*np.pi),.35,.8)*(~cab);cr=t>1.9
    cor=mist(hexc(0x2c2226)*.8,hexc(0x7c5648)*.72,hh*(.5+.8*cid));cor=mist(cor,hexc(0xa8764e)*.6,ba);f1,b1=fendas(Pp,A(1.5,1.1,1.5)*(.8 if big else 1.5),.13,ss(fbm(Pp*1.1,2,6),.40,.58),.4,4);n=fbm(Pp*3,3);cor=cor*(.75+.5*n)[:,None];placa=np.abs((v*nv*.5)%1-.5)*2;h=np.where(cr,0,np.where(ba>.5,.05*ss(placa,.0,.4),.09*hh))*(1.7 if big else 1.)
    cor=np.where(cr[:,None],mist(hexc(0x2a1814),hexc(0x8a6248),ss(t-2,.3,1))*.7,cor);boca=cab&(np.abs(Pp[:,2]-.14)<.12)&(np.abs(Pp[:,0])<.17)&(Pp[:,1]>6.4+.5);return dict(cor=np.where(boca[:,None],hexc(0x5a1408)*.6,cor)*(1-.5*b1*(1-f1))[:,None],h=h-.05*b1,rug=.42+.2*n,emi=np.maximum(np.where(boca,.85,.95*f1)*(~cr),.55*bo*ba*0))
def escama(c):
    q=c['A'];hh,bo,cid=escama_h(q[:,0]*13,q[:,1]*4.5);n=fbm(c['P']*4,3);cor=mist(hexc(0x2a2024)*.8,hexc(0x84584a)*.75,hh*(.5+.7*cid))*(.7+.6*n)[:,None];f1,b1=fendas(c['P'],A(1.3,1.3,1.3),.12,ss(fbm(c['P'],2,6),.42,.6));return dict(cor=cor,h=.12*hh-.05*b1,rug=.40+.2*n,emi=.9*f1)
def pelo(c):v=c['A'][:,1];cor,h,f=fios(c,mist(hexc(0x241c1e)*.9,hexc(0x6a4c40)*.85,ss(v,0,.6)));return dict(cor=cor*1.3,h=h,rug=.7+0*v,emi=.95*ss(v,.62,1)*f)
def rocha(c):
    P_=c['P']*K;n=crista(P_*A(.6,.9,.6),4);e,b=fendas(P_,A(.34,.30,.34),.13,ss(fbm(P_*.25,2,5),.42,.55),.8,9);cor=mist(hexc(0x120c0d)*.8,hexc(0x4a3630)*.6,n**1.6);return dict(cor=cor*(1-.5*b)[:,None],h=.20*n-.10*b,rug=.72-.2*n,emi=.95*e)
def chao(p):  # obsidiana partida sobre brasas, com um selo de escamas
    x,y=p.T;r=np.hypot(x,y);a=np.arctan2(x,y);P_=np.c_[x,y,0*x];w=.9*(fbm(P_*.45,3)[:,None]-.5);f1,f2,cid=celula(P_*A(.34,.34,1)+w+A(0,0,.5),52,1.);d=f2-f1;j=1-ss(d,0,.055);g1,g2,c2=celula(P_*A(1.2,1.2,1)+w*2+A(0,0,.5),54,1.);j2=1-ss(g2-g1,0,.05);n=fbm(P_*1.2,5);cr=crista(P_*.9,4);cor=mist(hexc(0x120e10)*.9,hexc(0x4a3c3a)*.6,cr**1.6*(.5+.7*cid))*(.8+.4*n)[:,None];h=.12*cid+.07*cr-.15*j-.04*j2
    an=((np.abs(r-10.2)<.10)|(np.abs(r-3.1)<.09)|(np.abs(r-2.6)<.04));sg=(r>3.3)*(r<9.9)*(np.abs(((a/(2*np.pi)*7+.16*np.sin(r*1.5))%1)-.5)<.012+.010*np.sin(np.pi*np.clip((r-3.3)/6.6,0,1)));e=np.maximum(an,sg)*ss(fbm(P_*.5+8,3),.30,.48);cor=mist(cor,hexc(0x7a2c12)*.7,.7*e);h=h-.05*e;cal=ss(fbm(P_*.33+1,3),.42,.62);return dict(cor=cor*(1-.5*j)[:,None],h=h,emi=np.clip(np.maximum.reduce([.95*j*cal,.45*j2*cal*ss(fbm(P_*.9,2,3),.5,.65),.7*e]),0,1))
MATS=dict(pele=pele,dragao=dragao,escama=escama,barba=pelo,cabelo=pelo,rocha=rocha,chifre=chifre,garra=garra_,olho=olho_brasa(0xffd070,0xff5010),olhod=lambda c:dict(cor=np.tile(hexc(0xffa030),(len(c['P']),1)),h=0*c['P'][:,0],rug=.2+0*c['P'][:,0],emi=1.+0*c['P'][:,0]),dente=dente_osso)
fecha('tifao',H,P,MATS,chao,K,extra=dict(nbS=14,compS=6.4,nbC=20,compC=13.))
