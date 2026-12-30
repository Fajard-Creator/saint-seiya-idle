from comum import *
g=np.random.default_rng(60);Pn=Pintura('encelado',.6,60);cabeca_maior(1.18);K=2.75
def pedra_v(s,V,N):  # corpo de rocha: blocos partidos nas massas grandes, menos no rosto e nas mãos
    m=ss(V[:,1],6.75,6.3);mao=(np.abs(V[:,0])>4.7)&(V[:,1]<3.2);f1,f2,c=celula(V*A(1.15,1.0,1.15)+.3*fbm(V*1.7,2)[:,None],6,.95);b=.20*(c-.5)+.10*ss(f2-f1,0,.16)-.10+.12*(crista(V*1.6,3,2)-.55);return V+N*(b*m*np.where(mao,.30,1))[:,None]
H=Humano({**BASE_H,**BRAVO,'macrodetails/caucasian-male-old':1.,'head/head-round':.7,'head/head-scale-horiz-incr':.7,'chin/chin-bones-incr':1.5,'chin/chin-height-decr':.6,'chin/chin-width-incr':.9,'nose/nose-width1-incr':.5,'nose/nose-width2-incr':.2,'nose/nose-curve-concave':.5,'nose/nose-hump-incr':.4,'eyebrows/eyebrows-trans-down':1.2,'*cheek/#-cheek-volume-incr':.9,'*cheek/#-cheek-inner-decr':0,'forehead/forehead-scale-vert-decr':.8,'*arms/#-upperarm-muscle-incr':1.4,'*arms/#-lowerarm-muscle-incr':1.4,'*hands/#-hand-fingers-diameter-incr':1.,'nose/nose-scale-horiz-incr':.2},K=1.,musc=1.5,limpa=lambda c,n:(c[:,1]<1.9)&(np.abs(c[:,0])<2.2),extra=pedra_v);ossos_pelo(H);o={k:v[1] for k,v in H.h.items()};P=[H.corpo('pele',1.)]+rostos(H)
R_=Rosto(H,pontos_tile({33:(92,246),133:(162,288),159:(125,258),145:(128,280),362:(258,288),263:(338,243),386:(302,254),374:(300,277),1:(205,392),2:(205,415),98:(163,368),327:(250,366),168:(203,262),61:(140,440),291:(266,440),0:(204,432),13:(203,446),14:(203,448),17:(203,466),107:(176,236),336:(240,234),70:(66,214),300:(358,208),10:(205,120),234:(38,280),454:(384,275),50:(78,340),280:(342,340),152:(203,560)},794,230,2.6))
# rochedos presos nos ombros, nas costas e no trapézio: ele É a encosta
L={}
def rocha_em(p,r,b,i):
    d=p-A(0,p[1],-.1);n=norma((d+A(0,.8,0))[None])[0];L.setdefault(b,[]).append(bloco(p+n*r*.35,(r*(.8+.4*g.random()),r*(.9+.7*g.random()),r*(.7+.4*g.random())),giro(g.random()*1.2-.6,g.random()*3,g.random()*1.2-.6),.22,2,.30*r+.05,i))
Vc,Nc=H.V,H.corpo('x').normais()
for l,s in(('L',1),('R',-1)):
    c=o['braco'+l]
    for i in range(13):a,e_=g.random()*4.4-2.2,g.random()*1.1+.25;p=c+A(s*np.cos(a)*np.cos(e_),np.sin(e_),np.sin(a)*np.cos(e_))*1.12;rocha_em(p,.22+.26*g.random(),'clav'+l if i%3 else 'braco'+l,i)
    for i in range(6):t=.25+.65*g.random();p=o['braco'+l]*(1-t)+o['ante'+l]*t+A(s*.45,.25,-.35+.3*g.random());rocha_em(p,.16+.14*g.random(),'braco'+l,i+20)
for i in range(16):x=(g.random()-.5)*3.6;y=3.6+2.6*g.random();rocha_em(A(x,y,-1.05-.25*g.random()),.35+.35*g.random(),'peito' if y>4.4 else 'torax',i+40)
for i in range(9):s=1 if i%2 else -1;rocha_em(A(s*(.75+1.1*g.random()),6.15-.10*i*.2,-.35+.35*g.random()),.20+.16*g.random(),'peito',i+60)
for b,l_ in L.items():V,F,q,R=junta(l_);P.append(Peca(V,F,'rocha',H.peso(len(V),b),q,.55,'pedras',R=R))
for l in 'LR':  # grilhão grosso e cravos
    pf=lambda v:.13+.09*(np.abs(v-.5)>.34);V,F,q,R=anel_membro(H,o['ante'+l],o['mao'+l],.70,.98,9,22,pf,['ante'+l,'torc'+l]);P.append(Peca(V,F,'ferro',H.peso(len(V),'torc'+l),q,.95,'grilhao',R=R))
    a0=o['ante'+l]*.16+o['mao'+l]*.84;Lk=[torno([(.10,-.05),(.13,.05),(.07,.12),(.001,.13)],8) for _ in range(6)];ax=norma((o['mao'+l]-o['ante'+l])[None])[0];u=norma(np.cross(ax,A(0,0,1))[None])[0];w=np.cross(ax,u);M_=[]
    for i,(v_,f_,q_,r_) in enumerate(Lk):a=i*np.pi/3;d=np.cos(a)*u+np.sin(a)*w;B_=np.stack([ax,d,np.cross(ax,d)]);M_.append((v_@B_+a0+d*.60,f_,q_,{**r_,'N':r_['N']@B_}))
    V,F,q,R=junta(M_);P.append(Peca(V,F,'ferro',H.peso(len(V),'torc'+l),q,.8,'cravos',R=R))
barba(H,P,g,((13,2.2,.27,-.10),(15,1.9,.24,.05),(13,1.55,.21,.16),(11,1.1,.17,.26),(9,.75,.13,.33)),vento=.0,onda=.15,freq=8,abre=.55,dens=1.2)
def fl(p,n,t,r):
    s=1 if p[0]>0 else -1;w=np.sin(t*8+r[2]*6);tr=ss(p[2],-.4,.9);return n*(1.05*t-.25*t*t)+A(s*(.45+.55*r[3])*t+.16*w*t**.6,(1.0+.55*r[4])*np.sin(np.pi*min(1,t*.8))*.9-(.2+1.1*r[5])*t*t,-.30*t*t+.13*np.cos(t*7+r[0]*6)*t-.3*tr*t)
fl2_=lambda p,n,t,r:n*(.62*t-.2*t*t)+A((1 if p[0]>0 else -1)*(.30+.35*r[3])*t+.10*np.sin(t*8+r[2]*6)*t**.6,(.62+.35*r[4])*np.sin(np.pi*min(1,t*.85))-(.35+.9*r[5])*t*t,-(.55+.75*ss(p[2],-.4,.9))*t+.10*np.cos(t*7+r[0]*6)*t)   # crina curta penteada para trás: o rosto fica livre
juba(H,P,g,96,fl2_,.185,linha=lambda V:(V[:,1]>7.45)&(V[:,2]<1.12-1.05*ss(9.0-V[:,1],0,1.2)),dens=.95,flex=.35,seg=9)
cen=cenario(H,P,K);borda_rocha(cen,g,'rocha',30,(.45,1.7),.32,.45,s=5)
# a serra que nasce da cintura e envolve a arena por trás
L=[]
for i in range(17):
    a=-1.35+2.7*i/16+.06*g.random();r=6.5+3.5*g.random()+(3 if i%2 else 0);h=(3.4+4.2*g.random())*(1.35 if abs(a)>.75 else .62);V,F,q,R=pico(20.+i,h,2.3+1.2*g.random(),1.3);V=(V-A(0,2,0))+A(np.sin(a)*(r+4),0,-3.5+np.cos(a)*r*.6);L.append((V,F,q,R))
cen(L,'rocha','serra',.16);cen(pico(3.,24,7.5,3.2),'rocha','picoA',.2)
t=np.linspace(0,2*np.pi,15)[:-1];el=np.stack([.26*np.sin(t),.40*np.cos(t)+.0,0*t],-1);V_=[]
Cc=np.r_[el,el[:1]];n=len(Cc);T_=norma(np.roll(el,-1,0)-np.roll(el,1,0));nz=A(0,0,1);nb=np.cross(T_,nz);aa=np.linspace(0,2*np.pi,7)[:-1];Pp=el[:,None]+(np.cos(aa)[None,:,None]*nb[:,None]+np.sin(aa)[None,:,None]*nz)*.095;Pp=np.r_[Pp,Pp[:1]];cen(G(Pp,None,True,True),'ferro','elo',.9,1.)
def pele(c):
    Pp,N=c['P'],c['N'];px=lambda a,b:Pn.ler(quad(None,a*.42+.2*np.sin(b),b*.42,((640,400),(1020,400),(960,560),(700,560))));cor=tri(Pp,N,px);cor=mist(cor,np.median(cor,0),.4);cor=mist(cor,hexc(0x6a5650)*.62,.6)*1.35;f1,f2,cid=celula(Pp*A(1.15,1.0,1.15)+.3*fbm(Pp*1.7,2)[:,None],6,.95);d=f2-f1;cen_=np.exp(-((Pp[:,0]*.75)**2+((Pp[:,1]-4.7)*.42)**2)*.5);m=np.clip(ss(fbm(Pp*.8,3,9),.34,.54)*.9+cen_,0,1)*ss(Pp[:,1],6.9,6.5);e1=(1-ss(d,.05,.17))*m;b1=(1-ss(d,0,.26))*np.clip(m+.4,0,1);e2,b2=fendas(Pp,A(2.8,2.4,2.8),.12,m*ss(fbm(Pp*1.4,2,4),.44,.62),.35,8);e=np.clip(np.maximum(e1,.7*e2),0,1);h=.10*crista(Pp*A(2.6,3.,2.6),4)-.10*b1+.06*cid;cor=cor*(.75+.5*cid)[:,None]
    cor,h,emi=rosto_pintado(H,Pn,R_,Pp,N,cor,h,.98*e,1.3,(0,.05,1.),det=.03,tinta=.7,base_=0x96705c);return dict(cor=cor*(1-.55*b1*(1-e))[:,None],h=h,rug=.74-.12*cid,emi=emi)
def rocha(c):
    Kk=K if c['p'].grupo!='corpo' else 2.75;P_=c['P']*Kk;n=crista(P_*A(.6,.9,.6),4);e,b=fendas(P_,A(.34,.30,.34)*(1 if c['p'].grupo!='corpo' else 2.),.14,ss(fbm(P_*.25,2,5),.42,.55),.8,9);cor=mist(hexc(0x1c1614)*.85,hexc(0x6a5850)*.6,n**1.5);nv_=ss(c['N'][:,1],.45,.8)*ss(fbm(P_*.6,3,3),.4,.6);cor=mist(cor,hexc(0x8a7c74)*.5,.5*nv_);return dict(cor=cor*(1-.5*b)[:,None],h=.18*n-.10*b,rug=.82-.12*n,emi=.95*e)
def ferro(c):n=fbm(c['P']*(4 if c['p'].grupo!='elo' else 6),4);f=ss(fbm(c['P']*3,3,4),.50,.66);cor=mist(mist(hexc(0x3a2a1c)*.8,hexc(0xb07c40)*.75,n),hexc(0x6a3018)*.6,.6*f);return dict(cor=cor,h=.03*n,rug=.36+.35*f,met=.9-.5*f)
def pelo(c):v=c['A'][:,1];cor,h,f=fios(c,mist(hexc(0x2a1c18)*.9,hexc(0x6a3a24)*.8,ss(v,0,.6)));return dict(cor=cor*1.35,h=h,rug=.72+0*v,emi=np.clip(.96*ss(v,.42,.95)*(.3+.75*f),0,1))
def chao(p):  # lajes de basalto afundando na lava
    x,y=p.T;r=np.hypot(x,y);a=np.arctan2(x,y);P_=np.c_[x,y,0*x];w=1.0*(fbm(P_*.42,3)[:,None]-.5);f1,f2,cid=celula(P_*A(.30,.30,1)+w+A(0,0,.5),62,1.);d=f2-f1;j=1-ss(d,.0,.075);g1,g2,c2=celula(P_*A(.95,.95,1)+w*2+A(0,0,.5),64,1.);j2=1-ss(g2-g1,0,.05);n=fbm(P_*1.2,5);cr=crista(P_*.8,4);cor=mist(hexc(0x1e1816)*.9,hexc(0x6a5a52)*.6,cr**1.5*(.45+.8*cid))*(.78+.45*n)[:,None];h=.17*cid+.09*cr-.20*j-.06*j2;cal=ss(fbm(P_*.26+1,3),.40,.58);an=(1-ss(np.abs(r-9.9),.12,.2))+(1-ss(np.abs(r-3.4),.10,.16));elo_=an*(np.abs(np.sin(a*np.where(r>6,16,7)))>.35);cor=mist(cor,hexc(0x8a5c34)*.6,.75*elo_);h=h+.05*elo_
    return dict(cor=cor*(1-.55*j)[:,None],h=h,emi=np.clip(np.maximum(.98*j*cal,.5*j2*cal*ss(fbm(P_*.8,2,3),.46,.6)),0,1))
MATS=dict(pele=pele,rocha=rocha,ferro=ferro,barba=pelo,cabelo=pelo,olho=olho_brasa(0xffc860,0xff4008),dente=dente_osso)
fecha('encelado',H,P,MATS,chao,K)
