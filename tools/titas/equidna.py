from comum import *
g=np.random.default_rng(72);Pn=Pintura('equidna',.45,60);cabeca_maior(1.2);K=2.6
FEM={'macrodetails/caucasian-female-young':1,'macrodetails/universal-female-young-maxmuscle-averageweight':.75,'macrodetails/universal-female-young-averagemuscle-averageweight':.25,'macrodetails/proportions/female-young-maxmuscle-averageweight-idealproportions':1.,'neck/measure-neck-height-incr':.35,'torso/torso-vshape-incr':.35,'torso/measure-shoulder-dist-incr':.45,'*arms/#-upperarm-shoulder-muscle-incr':.4,
 '*hands/#-hand-scale-incr':1.0,'*hands/#-hand-fingers-length-incr':1.,'arms/measure-lowerarm-length-incr':.5,'arms/measure-upperarm-length-incr':.35,'*cheek/#-cheek-bones-incr':.8,'*cheek/#-cheek-inner-decr':.8,'chin/chin-triangle':.6,'head/head-invertedtriangular':.5,'eyebrows/eyebrows-angle-up':.7,'expression/units/caucasian/eyebrows-left-down':.35,'expression/units/caucasian/eyebrows-right-down':.35,'*eyes/#-eye-corner2-up':.7,'*eyes/#-eye-scale-incr':.4,'nose/nose-scale-horiz-decr':.5}
H=Humano(FEM,K=1.,musc=.28,limpa=lambda c,n:(c[:,1]<1.2)&(np.abs(c[:,0])<2.2));ossos_pelo(H);o={k:v[1] for k,v in H.h.items()};P=[H.corpo('pele',1.)]+rostos(H)
L_=np.load('lm_equidna.npy');R_=Rosto(H,{i:tuple(L_[i,:2]) for i in IDX})
# coroa de ossos: tiara vazada, espinho central descendo na testa e chifres enormes
L=[]
def ch(p,q,r_,fim,r,n=8,k=12):return tubo(curva([p,q,r_,fim],k),r*(1-np.linspace(0,1,k)**1.7*.97),None,n)
_t=H.V[np.abs(H.V[:,0])<.5][:,1].max();DY=_t-9.17;cx=A(0,8.82+DY,.42);ra=lambda a,k=1.:cx+A(.98*np.sin(a)*k,.0,1.14*np.cos(a)*k)
L.append(tubo(curva([ra(a)+A(0,.10*np.cos(a*2),0) for a in np.linspace(-1.9,1.9,14)],34),.075,.13,7,(0,1,0)));L.append(tubo(curva([ra(a,1.03)+A(0,.42+.22*np.cos(a*1.4),0) for a in np.linspace(-1.35,1.35,12)],28),.055,.08,6,(0,1,0)))
for a in np.linspace(-1.2,1.2,7):L.append(ch(ra(a),ra(a+.07,1.05)+A(0,.22,0),ra(a-.05,1.04)+A(0,.44,0),ra(a,1.02)+A(0,1.0+.85*np.cos(a)**4,0),.125,6,8))
L.append(ch(*[tuple(A(*p_)+A(0,DY,0)) for p_ in ((0,8.98,1.58),(0,8.66,1.75),(0,8.42,1.72),(0,8.16,1.62))],.12,6,8));L.append(ch(*[tuple(A(*p_)+A(0,DY,0)) for p_ in ((0,8.9,1.55),(0,9.6,1.62),(0,10.2,1.5),(0,10.75,1.3))],.13,6,9))
for s in(1,-1):
    L.append(ch(*[tuple(A(*p_)+A(0,DY,0)) for p_ in ((s*.85,8.75,.45),(s*1.75,8.85,.35),(s*2.45,9.45,.45),(s*2.25,10.65,.85))],.30,10,18));L.append(ch(*[tuple(A(*p_)+A(0,DY,0)) for p_ in ((s*.9,8.65,.1),(s*1.6,8.45,-.25),(s*2.15,8.7,-.5),(s*2.4,9.4,-.55))],.17,7,11));L.append(ch(*[tuple(A(*p_)+A(0,DY,0)) for p_ in ((s*.42,8.80,1.42),(s*.62,8.55,1.56),(s*.72,8.35,1.5),(s*.74,8.12,1.38))],.055,5,6))
    L.append(ch(*[tuple(A(*p_)+A(0,DY,0)) for p_ in ((s*1.02,8.1,.35),(s*1.10,7.75,.42),(s*1.08,7.45,.42),(s*1.05,7.1,.4))],.06,5,6))
V,F,q,R=junta(L);P.append(Peca(V,F,'osso',H.peso(len(V),'cabeca'),q,1.15,'coroa',R=R))
# ombreiras de ossos e corpete de escamas
ombreiras(H,P,'escama',3,.90,1.5,.9,.12);L=[]
for l,s in(('L',1),('R',-1)):
    c=o['braco'+l]
    for i in range(6):an=-1.0+i*.42;b=c+A(s*(.55+.25*np.cos(an)),.85-.05*i,.95*np.sin(an));L.append((ch(b,b+A(s*.25,.30,.10*np.sin(an)),b+A(s*.42,.62,.2*np.sin(an)),b+A(s*.42,1.05-.10*abs(i-2.5),.25*np.sin(an)),.10,6,7),l))
for l in 'LR':
    V,F,q,R=junta([m for m,k in L if k==l]);P.append(Peca(V,F,'osso',H.peso(len(V),'clav'+l),q,1.,'espinhos',R=R))
th=np.radians(np.linspace(-120,120,41));a=np.abs(np.degrees(th));topo=5.05-.55*np.exp(-(a/9)**2)+.10*np.exp(-((a-32)/14)**2)-.55*ss(a,45,85);Pt,Q=casca(H,th,np.full(41,1.4),topo,20,.05,.8,.05,2.2);V,F,q,R=borda(Pt,Q,.06,.05);yc=V[:,1];W=np.zeros((len(V),110));k1=ss(yc,3.2,4.6);W[:,H.nomes.index('peito')]=k1;W[:,H.nomes.index('torax')]=(1-k1)*ss(yc,2.2,3.4);W[:,H.nomes.index('lombar')]=(1-k1)*(1-ss(yc,2.2,3.4));P.append(Peca(V,F,'corpete',W,q,1.05,'corpete',R=R))
L=[]
for i in range(5):  # esterno e costelas de osso sobre o corpete
    y=4.75-.62*i;fr=lambda x,yy:raio_de(P[-1].V,P[-1].F,np.array([[0,yy,0.]]),norma(A(np.sin(x),0,np.cos(x))[None]),1.2)[0]+.05;p=lambda x,yy:A(np.sin(x)*fr(x,yy),yy,np.cos(x)*fr(x,yy));L.append(ch(p(0,y+.18),p(0,y)+A(0,0,.10),p(0,y-.2),p(0,y-.42)+A(0,0,.02),.12,6,6))
    for s in(1,-1):L.append(ch(p(0,y),p(s*.30,y+.12),p(s*.62,y+.06),p(s*1.0,y+.32),.085,5,9))
V,F,q,R=junta(L);yc=V[:,1];W=np.zeros((len(V),110));k1=ss(yc,3.2,4.6);W[:,H.nomes.index('peito')]=k1;W[:,H.nomes.index('torax')]=1-k1;P.append(Peca(V,F,'osso',W,q,1.,'esterno',R=R))
garras(H,P,g,'garra',.95,.10,.8)
def fl(p,n,t,r):
    s=1 if p[0]>0 else -1;w=np.sin(t*7+r[2]*6);tr=ss(p[2],-.6,.7);return n*(.45*np.sin(np.pi*min(1,t*.8)))+A(s*(.25+.55*r[3])*t+.12*w*t**.7+s*.18*tr*t,.12*np.sin(np.pi*min(1,t*1.4))-(2.4+1.5*r[5])*t**1.25,-.15*t+.55*tr*t*(r[4]>.45)+.12*np.cos(t*6+r[0]*6)*t)
juba(H,P,g,92,fl,.29,linha=lambda V:(V[:,1]>7.5)&(V[:,2]<1.45-1.2*ss(9.0-V[:,1],0,1.2)),dens=.9,flex=.45,seg=13)
# capelo de naja: membrana com costelas, aberta atrás da cabeça
nv,nu=26,41;Pc=np.zeros((nv,nu,3))
for i,v_ in enumerate(np.linspace(0,1,nv)):
    larg=.35+3.35*np.sin(np.pi*(.10+.80*v_))**.75*(1-.25*v_)
    for j,u_ in enumerate(np.linspace(-1,1,nu)):
        cst=abs(np.sin(u_*np.pi*5));Pc[i,j]=(u_*larg,10.35+DY-5.35*v_-.35*u_*u_+(.16*cst if i in(0,nv-1) else 0),-1.05-.55*np.sin(np.pi*v_)*(1-u_*u_)+.75*abs(u_)**2.2+.10*cst)
m1=G(Pc);V=np.r_[m1[0],m1[0]-m1[3]['N']*.05];F=np.r_[m1[1],m1[1][:,::-1]+len(m1[0])];uv=np.repeat(np.linspace(0,1,nv),nu);ku=np.tile(np.linspace(-1,1,nu),nv);qq=np.c_[ku,uv,0*uv,0*uv+1];W=np.zeros((len(V),110));k=np.r_[uv,uv];k=ss(k,.45,.95);W[:,H.nomes.index('cabeca')]=1-k;W[:,H.nomes.index('peito')]=k
P.append(Peca(V,F,'capelo',W,np.r_[qq,qq],.75,'capelo',R=dict(N=np.r_[m1[3]['N'],-m1[3]['N']],ab=np.r_[m1[3]['ab'],m1[3]['ab']],rid=np.r_[m1[3]['rid'],m1[3]['rid']+1])))
P+=cobra(g,20.,1.12,30,'cauda','cauda',.40,64,14,20,ponta=True)
cen=cenario(H,P,K);borda_rocha(cen,g,'gruta',26,(.4,1.2),.32,.3,s=7)
L=[penhasco(0,[(1.9,-.2),(2.3,.25),(2.15,.75),(1.7,.55),(1.1,.25),(.05,.15)][::-1],16,.35,5)]
for i in range(16):a_=i*.39+g.random();L.append(tubo(curva([(np.cos(a_)*1.3,.35,np.sin(a_)*1.3),(np.cos(a_+.5)*2.1,.75+.2*g.random(),np.sin(a_+.5)*2.1),(np.cos(a_+1.1)*2.35,.35,np.sin(a_+1.1)*2.35),(np.cos(a_+1.6)*2.2,.95*g.random()+.3,np.sin(a_+1.6)*2.2)],7),.10,None,5))
cen(L,'ninho','ninho',.4);L=[]
for i in range(5):
    a_=i*2.2;r_=.95 if i else 0;t_=torno([(.02,-.85),(.42,-.72),(.66,-.3),(.68,.1),(.52,.55),(.25,.88),(.02,.98)],12);M=giro(.25*np.cos(a_),0,.25*np.sin(a_)).T;L.append((t_[0]@M+A(np.cos(a_)*r_,1.0+(.25 if not i else 0),np.sin(a_)*r_),t_[1],np.c_[t_[2],np.full(len(t_[0]),i)],{**t_[3],'N':t_[3]['N']@M}))
cen(L,'ovo','ovos',.5)
def estal(s,h=16,r=3.4):return penhasco(0,[(r,.0),(r*.86,-h*.12),(r*.62,-h*.3),(r*.5,-h*.45),(r*.3,-h*.65),(r*.16,-h*.85),(r*.02,-h)][::-1],14,1.1,s)
cen(estal(4.),'gruta','estalA',.22);cen(estal(9.,11,2.4),'gruta','estalB',.22);cen(pico(6.,20,5.6,2.6),'gruta','picoA',.22)
def pele(c):
    Pp,N=c['P'],c['N'];n=fbm(Pp*3,4);cor=mist(hexc(0x7a7284)*.62,hexc(0xb8a8ae)*.68,n);br=ss(np.abs(Pp[:,0]),2.2,3.6);u=np.arctan2(N[:,2],N[:,1]);hh,bo,cid=escama_h(tri(Pp,N,lambda a,b:a*5.2),tri(Pp,N,lambda a,b:b*7.5));bd=ss(fbm(Pp*.9,3,3)+.62*br+.35*ss(Pp[:,1],6.4,5.2)-.12*ss(Pp[:,1],7,7.4),.62,.86);ce=mist(hexc(0x0e2018)*.8,hexc(0x3f7a56)*.62,hh*(.45+.8*cid));cor=mist(cor,ce,bd);h=.02*n+.075*hh*bd;f1,b1=fendas(Pp,A(1.2,.9,1.2),.09,ss(fbm(Pp*.8,3,12),.50,.64));emi=.55*f1
    cor,h,emi=rosto_pintado(H,Pn,R_,Pp,N,cor,h,emi,2.3,(0,.0,1.),(6.72,6.95),(.5,.9),.022,.55);return dict(cor=cor,h=h,rug=.38+.12*n-.06*bd,emi=emi)
def osso(c):
    v=c['A'][:,1];n=fbm(c['P']*5,4);an=.5+.5*np.sin(v*60+4*n);return dict(cor=mist(hexc(0x4a4048)*.6,hexc(0xcbb89c)*.66,ss(n+.35*v,.3,.8))*(.72+.4*an)[:,None],h=.03*an+.02*n,rug=.48+.15*n,emi=.0*n)
def escama(c):
    q=c['A'];hh,bo,cid=escama_h(q[:,0]*14,q[:,1]*4.5);n=fbm(c['P']*4,3);cor=mist(hexc(0x0c1612)*.8,hexc(0x3e7454)*.66,hh*(.45+.8*cid));e=1-ss(q[:,1],0,.10);cor=mist(cor,hexc(0xb8a084)*.55,e);return dict(cor=cor*(.75+.5*n)[:,None],h=.11*hh+.05*e,rug=.30+.2*n,met=.15+0*n,emi=0*n)
def corpete(c):
    q=c['A'];hh,bo,cid=escama_h(q[:,0]*30,q[:,1]*15);n=fbm(c['P']*3,3);cor=mist(hexc(0x0a1410)*.8,hexc(0x3a6c50)*.66,hh*(.4+.8*cid));t=1-ss(np.minimum(1-q[:,1],1.),0,.05);cor=mist(cor,hexc(0xc0a888)*.5,t);return dict(cor=cor*(.7+.6*n)[:,None],h=.085*hh+.04*t,rug=.28+.2*n,met=.2+0*n,emi=.5*(1-ss(np.abs(fbm(c['P']*1.4,3,8)-.5),0,.03)))
def cauda(c):
    q=c['A'];u,v,t,r=q.T;hh,bo,cid=escama_h(u*22,v*120);fr=np.cos(u*2*np.pi);ba=ss(fr,.45,.85)*(t<1);cr=t>1.9;n=fbm(c['P']*2.2,3);des=ss(np.sin(v*78+2.2*np.sin(u*4*np.pi)),.1,.7)*ss(-fr,-.3,.6);cor=mist(mist(hexc(0x0a1812)*.8,hexc(0x357a54)*.66,hh*(.45+.8*cid)),hexc(0x2a1838)*.7,.65*des);cor=mist(cor,hexc(0xa79a78)*.55,ba)*(.7+.6*n)[:,None];pl=np.abs((v*60)%1-.5)*2;cor=np.where(cr[:,None],hexc(0xb8a488)*(.3+.4*(t-1.9)[:,None]),cor);return dict(cor=cor,h=np.where(cr,0,np.where(ba>.5,.10*ss(pl,0,.4),.13*hh)),rug=.24+.2*n,met=.12*(1-ba),emi=np.where(cr,0,.42*(1-ss(np.abs(fbm(c['P']*1.0,3,8)-.5),0,.022))))
def capelo(c):  # escamas, costelas claras, beira de osso e o par de olhos falsos que acende
    u,v=c['A'][:,0],c['A'][:,1];hh,bo,cid=escama_h(u*26,v*34);n=fbm(c['P']*2.4,3);cos=(1-ss(np.abs(((u*5)%1)-.5)*-1+.5,.0,.14));cor=mist(hexc(0x10221a)*.8,hexc(0x3f8a5e)*.62,hh*(.4+.8*cid));cor=mist(cor,hexc(0x6a3a78)*.55,.75*ss(np.abs(u),.35,.8));cor=mist(cor,hexc(0xc2a888)*.55,.55*cos)
    be=np.maximum(ss(np.abs(u),.93,.985),1-ss(v,.0,.03));cor=mist(cor,hexc(0xd0b890)*.6,be);d=np.hypot((np.abs(u)-.56)/.23,(v-.40)/.135);an=(1-ss(np.abs(d-.86),.10,.22));mi=(1-ss(d,.30,.46));cor=mist(cor,hexc(0x0a0a0c),(1-ss(d,1.1,1.25))*.8);cor=mist(cor,hexc(0xc8f070)*.7,np.maximum(an,mi))
    return dict(cor=cor*(.75+.5*n)[:,None],h=.07*hh+.12*cos,rug=.34+.15*n,emi=np.maximum(.72*np.maximum(an,mi),0*u))
def pelo(c):v=c['A'][:,1];cor,h,f=fios(c,mist(hexc(0x100c14)*.9,hexc(0x3c3048)*.8,ss(v,0,.8)));return dict(cor=cor*1.4,h=h,rug=.42+0*v,emi=0*v)
def gruta(c):P_=c['P']*K;n=crista(P_*A(.6,.8,.6),4);l=ss(fbm(P_*.5,3,2),.5,.68)*ss(c['N'][:,1],-.2,.6);e,b=fendas(P_,A(.4,.35,.4),.10,ss(fbm(P_*.25,2,5),.5,.6),.8,9);cor=mist(hexc(0x16121c)*.8,hexc(0x4e4458)*.6,n**1.4);cor=mist(cor,hexc(0x2c5a3a)*.5,.6*l);return dict(cor=cor,h=.18*n,rug=.55-.2*l,emi=.62*e)
def ninho(c):n=fbm(c['P']*K*A(2,6,2),3);return dict(cor=mist(hexc(0x201820)*.7,hexc(0x7a6a5c)*.55,n),h=.08*n,rug=.8+0*n)
def ovo(c):v=c['A'][:,1];n=fbm(c['P']*K*2.2,4);ve=1-ss(np.abs(n-.5),0,.05);return dict(cor=mist(hexc(0xc8b088)*.7,hexc(0x6a4a6a)*.6,ve),h=.04*ve,rug=.3+0*n,emi=.40+.42*ve)
def chao(p):
    x,y=p.T;r=np.hypot(x,y);a=np.arctan2(x,y);P_=np.c_[x,y,0*x];w=.8*(fbm(P_*.45,3)[:,None]-.5);f1,f2,cid=celula(P_*A(.40,.40,1)+w+A(0,0,.5),72,1.);d=f2-f1;j=1-ss(d,0,.05);n=fbm(P_*1.2,5);cr=crista(P_*.9,4);cor=mist(hexc(0x1c1822)*.85,hexc(0x5c5266)*.6,cr**1.4*(.5+.7*cid))*(.8+.4*n)[:,None];h=.09*cid+.06*cr-.12*j
    # serpente mordendo a própria cauda, em relevo
    ce=8.6+.42*np.sin(a*3);t=np.abs(r-ce);lar=.95*(.55+.45*np.sin(np.clip((a+np.pi)/(2*np.pi),0,1)*np.pi)**.5);co=t<lar;hh,bo,c2=escama_h(a*9.5,(r-ce)*3.2);cor=mist(cor,mist(hexc(0x141f1a)*.8,hexc(0x4a7a5e)*.6,hh*(.5+.7*c2)),.85*co);h=np.where(co,.16*np.sqrt(np.clip(1-(t/lar)**2,0,1))+.05*hh,h);bd=(1-ss(np.abs(t-lar),0,.07));mu=ss(fbm(P_*.45+3,3),.52,.66)*(1-co);cor=mist(cor,hexc(0x2a5a3a)*.5,.7*mu)
    an=(1-ss(np.abs(r-3.2),.05,.10));return dict(cor=cor*(1-.45*j*(1-co))[:,None]*(1-.4*bd)[:,None],h=h,emi=np.clip(np.maximum.reduce([.8*j*(1-co)*ss(fbm(P_*.36+1,3),.46,.62),.55*bd*ss(fbm(P_*.5+7,3),.4,.6),.6*an]),0,1))
MATS=dict(capelo=capelo,pele=pele,osso=osso,escama=escama,corpete=corpete,cauda=cauda,cabelo=pelo,gruta=gruta,ninho=ninho,ovo=ovo,garra=garra_,olho=olho_brasa(0xffd860,0xd08010),dente=dente_osso)
fecha('equidna',H,P,MATS,chao,K,extra=dict(nbC=30,compC=20.))
