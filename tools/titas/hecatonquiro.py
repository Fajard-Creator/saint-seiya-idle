from comum import *
from olaria import _h
g=np.random.default_rng(84);Pn=Pintura('hecatonquiro',.55,60);cabeca_maior(1.18);K=2.6
def pedra_v(s,V,N):m=ss(V[:,1],6.75,6.3);mao=(np.abs(V[:,0])>4.7)&(V[:,1]<3.2);return V+N*((.07*(crista(V*1.4,3,2)-.55)+.03*(crista(V*3.4,2,5)-.5))*m*np.where(mao,.4,1))[:,None]
H=Humano({**BASE_H,**BRAVO,'macrodetails/caucasian-male-old':.8,'macrodetails/caucasian-male-young':.2,'head/head-rectangular':.7,'head/head-square':.4,'nose/nose-curve-convex':1.2,'nose/nose-point-width-incr':.7,'nose/nose-greek-incr':.8,'forehead/forehead-scale-vert-decr':.6,'eyebrows/eyebrows-angle-up':.9,'eyebrows/eyebrows-trans-down':.2,'mouth/mouth-angles-down':1.,'mouth/mouth-lowerlip-volume-incr':.8,'chin/chin-cleft-incr':1.,'*cheek/#-cheek-bones-incr':1.3,'*arms/#-upperarm-muscle-incr':1.25},K=1.,musc=1.35,limpa=lambda c,n:(c[:,1]<1.9)&(np.abs(c[:,0])<2.2),extra=pedra_v);ossos_pelo(H);o={k:v[1] for k,v in H.h.items()};P=[H.corpo('pele',1.)]+rostos(H)
R_=Rosto(H,pontos_tile({33:(174,196),133:(232,192),159:(203,176),145:(203,200),362:(322,190),263:(380,193),386:(352,177),374:(352,200),1:(276,150),2:(277,224),98:(240,212),327:(312,208),168:(276,134),61:(220,292),291:(355,280),0:(289,253),13:(290,262),14:(290,265),17:(291,286),107:(246,132),336:(310,129),70:(163,152),300:(421,150),10:(285,92),234:(122,215),454:(450,200),50:(140,258),280:(430,240),152:(291,380)},790,170,2.6))
def arg(m,L,**k):V,F,q,R=junta(L);return V,F,q,R
barba(H,P,g,((13,1.7,.24,-.10),(15,1.45,.21,.05),(13,1.15,.18,.16),(11,.85,.145,.26),(9,.6,.115,.33)),vento=.0,onda=.15,freq=11,abre=.42,dens=1.2)
def fl(p,n,t,r):
    s=1 if p[0]>0 else -1;w=np.sin(t*10+r[2]*6);tr=ss(p[2],-.4,.9);return n*(.50*np.sin(np.pi*min(1,t*.75)))+A(s*(.25+.4*r[3])*t+.15*w*t**.5,.35*tr*np.sin(np.pi*min(1,t*1.2))-(1.2+.8*r[5])*t**1.4+.10*np.cos(t*9+r[1]*6)*t,-.25*t+.13*np.cos(t*10+r[0]*6)*t)
juba(H,P,g,80,lambda p,n,t,r:fl(p,n,t,r)*A(1.12,.8,.75)+A(.5*np.sign(p[0])*t*(p[2]>.3),0,-1.1*t*(p[2]>.3)),.19,linha=lambda V:(V[:,1]>7.45)&(V[:,2]<1.42-1.25*ss(9.0-V[:,1],0,1.2)),dens=1.0,flex=.2,seg=11)
# diadema de bronze quebrado: prende a crina e fecha a testa
_t=H.V[np.abs(H.V[:,0])<.5][:,1].max();_L=[tubo(curva([A(1.14*np.sin(a),_t-.80+.10*np.cos(a*2),.26+1.42*np.cos(a)) for a in np.linspace(-1.75,1.75,15)],34),.085,.17,7,(0,1,0))]
for a in (-1.15,-.72,-.36,0,.36,.72,1.15):
    b=A(1.16*np.sin(a),_t-.66,.26+1.44*np.cos(a));h=.62+.35*np.cos(a*1.3)-(.35 if a in(-.72,.36) else 0);_L.append(tubo(curva([b,b+A(.04*np.sin(a),h*.55,.05*np.cos(a)),b+A(.02*np.sin(a),h,-.04)],5),np.array([1,.9,.7,.4,.06])*.12,None,6))
V,F,q,R=junta(_L);P.append(Peca(V,F,'ferro',H.peso(len(V),'cabeca'),q,1.1,'diadema',R=R))
def elo_malha(e=1.):
    t=np.linspace(0,2*np.pi,13)[:-1];el=np.stack([.17*np.sin(t),.265*np.cos(t),0*t],-1)*e;T_=norma(np.roll(el,-1,0)-np.roll(el,1,0));nz=A(0,0,1);nb=np.cross(T_,nz);aa=np.linspace(0,2*np.pi,6)[:-1];Pp=el[:,None]+(np.cos(aa)[None,:,None]*nb[:,None]+np.sin(aa)[None,:,None]*nz)*.066*e;return G(np.r_[Pp,Pp[:1]],None,True,True)
for l in 'LR':
    pf=lambda v:.10+.08*(np.abs(v-.5)>.36);V,F,q,R=anel_membro(H,o['ante'+l],o['mao'+l],.70,.96,9,22,pf,['ante'+l,'torc'+l]);P.append(Peca(V,F,'ferro',H.peso(len(V),'torc'+l),q,.95,'grilhao',R=R))
# corrente atravessada no peito
TV,TF=tronco(H,2.3);L=[]
def corrente_no_corpo(pts,n):
    C=curva(pts,n*6);ac=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))];s=np.linspace(0,ac[-1],n);p=np.stack([np.interp(s,ac,C[:,k]) for k in range(3)],-1)
    ang=np.arctan2(p[:,0],p[:,2]);D=np.stack([np.sin(ang),0*ang,np.cos(ang)],-1);r=raio_de(TV,TF,np.stack([0*ang,p[:,1],0*ang],-1),D,1.2);q=np.stack([0*ang,p[:,1],0*ang],-1)+D*(gaussian_filter(r,1.2)+.07)[:,None];T_=norma(np.gradient(q,axis=0))
    for i in range(n):
        y_=T_[i];z_=norma((D[i]-y_*(D[i]@y_))[None])[0];x_=np.cross(y_,z_)
        if i%2:x_,z_=z_,-x_
        B=np.stack([x_,y_,z_]);v,f,qq,R=elo_malha(1.);L.append((v@B+q[i],f,qq,{**R,'N':R['N']@B}))
corrente_no_corpo([(-1.75,5.75,1),(-.9,5.2,1.4),(0,4.6,1.4),(.9,3.9,1.3),(1.45,3.1,.9)],20);corrente_no_corpo([(1.5,5.35,1.1),(.7,4.4,1.4),(-.2,3.5,1.4),(-1.2,2.7,.9)],17)
V,F,q,R=junta(L);yc=V[:,1];W=np.zeros((len(V),110));k1=ss(yc,3.2,4.6);W[:,H.nomes.index('peito')]=k1;W[:,H.nomes.index('torax')]=(1-k1)*ss(yc,2.2,3.4);W[:,H.nomes.index('lombar')]=(1-k1)*(1-ss(yc,2.2,3.4));P.append(Peca(V,F,'ferro',W,q,.7,'corrente',R=R))
# ---- braço avulso (dedos em garra), endireitado em +Y
def Rot(a,b):  # leva a em b
    a,b=norma(a[None])[0],norma(b[None])[0];v=np.cross(a,b);c=a@b;k=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+k+k@k/(1+c)
def eixo(ax,t):ax=norma(ax[None])[0];k=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(t)*k+(1-np.cos(t))*k@k
Y_=A(0,1,0);b0,a0,m0=o['bracoL'],o['anteL'],o['maoL'];L1=np.linalg.norm(a0-b0);L2=np.linalg.norm(m0-a0);RB=Rot(a0-b0,Y_);RA=Rot(m0-a0,Y_);f_=norma((o['d31L']-m0)[None])[0];RM=Rot(f_,Y_)
X={'bracoL':(RB,A(0,0,0)),'clavL':(RB,A(0,0,0)),'anteL':(RA,A(0,L1,0)),'torcL':(RA,A(0,L1,0)),'maoL':(RM,A(0,L1+L2,0))};org={'bracoL':b0,'clavL':b0,'anteL':a0,'torcL':a0,'maoL':m0}
nn=np.cross(f_,o['d51L']-o['d21L']);nn=nn if nn@(o['d13L']-m0)>0 else -nn;ec=np.cross(f_,nn)
def braco_solto(curl):
    X2=dict(X);or2=dict(org)
    for i in range(1,6):
        R0,p0=X2['maoL'];pr='maoL'
        for j in range(1,4):
            n=f'd{i}{j}L';Rp,pp=X2[pr];p_=pp+Rp@(o[n]-or2[pr]);ax=ec if i>1 else np.cross(norma((o['d13L']-o['d11L'])[None])[0],nn+ .6*(o['d51L']-o['d21L']));X2[n]=(Rp@eixo(ax,curl*(1.2 if j==1 else 1.35)*(.55 if i==1 else 1)),p_);or2[n]=o[n];pr=n
    ks=list(X2);ix=[H.nomes.index(k) for k in ks];w=H.W[:,ix];ok=w.sum(1)>.55;F=H.F[ok[H.F].all(1)];u,inv=np.unique(F,return_inverse=True);F=inv.reshape(-1,3);V=H.V[u];w=w[u]/w[u].sum(1,keepdims=True);out=np.zeros_like(V)
    for j,k in enumerate(ks):R0,p0=X2[k];out+=w[:,j:j+1]*((V-or2[k])@R0.T+p0)
    return out,F
V,F=braco_solto(.62);V,F=fast_simplification.simplify(V.astype(f32),F.astype(np.int32),target_count=900,agg=6);V=np.asarray(V,float);y=V[:,1];W=np.zeros((len(V),110));k1=ss(y,L1-.45,L1+.45);k2=ss(y,L1+L2-.25,L1+L2+.25);W[:,0]=1-k1;W[:,1]=k1*(1-k2);W[:,2]=k2;P.append(Peca(V,F,'pedrac',W,np.c_[V,np.zeros(len(V))],.62,'bracox',grupo='bracox'))
pf=lambda v:.09+.07*(np.abs(v-.5)>.34);a=np.linspace(0,2*np.pi,13)[:-1];yy=np.linspace(L1+L2*.72,L1+L2*.95,5);rr=np.interp(yy,[L1,L1+L2],[.55,.36])+np.array([.10,.17,.10,.17,.10]);V,F,q,R=G(np.stack([np.sin(a)[None]*rr[:,None],np.repeat(yy[:,None],12,1),np.cos(a)[None]*rr[:,None]],-1),None,True);P.append(Peca(V,F,'ferro',pes(len(V),1),q,.6,'bracox',grupo='bracox',R=R))
# ---- cabeça avulsa: a mesma raça, outra simplificação; ossos 0 crânio, 1 mandíbula
O=A(0,6.55,.35);cj=[H.nomes.index(n) for n in('cabeca','mandibula','sobrL','sobrR','palpL','palpR','pescoco')];w=H.W[:,cj].sum(1);ok=(w>.6)&(H.V[:,1]>6.35);F=H.F[ok[H.F].all(1)];u,inv=np.unique(F,return_inverse=True);F=inv.reshape(-1,3);V0=H.V[u];jw=H.W[u][:,H.nomes.index('mandibula')]
V,F=fast_simplification.simplify(V0.astype(f32),F.astype(np.int32),target_count=1300,agg=6);V=np.asarray(V,float);_,i=cKDTree(V0).query(V);W=np.zeros((len(V),110));W[:,1]=jw[i];W[:,0]=1-jw[i];P.append(Peca(V-O,F,'pedrac',W,np.c_[V,np.ones(len(V))],.85,'cabx',grupo='cabx'))
for e_ in('helper-l-eye','helper-r-eye'):q_=H.grupo(e_,'olho','cabeca',1.2);V,F=fast_simplification.simplify(q_.V.astype(f32),q_.F.astype(np.int32),target_count=40,agg=6);P.append(Peca(np.asarray(V,float)-O,F,'olhox',pes(len(V),0),None,1.,'cabx',grupo='cabx'))
P2=[];barba(H,P2,g,((9,1.05,.30,-.05),(9,.8,.26,.10),(7,.55,.2,.24)),vento=.0,onda=.13,freq=10,abre=.42,dens=.7,seg=7,bigode=1);q_=P2[0];P.append(Peca(q_.V-O,q_.F,'barba',pes(len(q_.V),1),q_.P2,.7,'cabx',grupo='cabx',R=q_.R))
fl2=lambda p,n,t,r:fl(p,n,t,r)*A(.8,.62,.8)
P2=[];juba(H,P2,g,20,fl2,.40,linha=lambda V:(V[:,1]>7.45)&(V[:,2]<1.5-1.25*ss(9.0-V[:,1],0,1.2)),seg=6);q_=P2[0];P.append(Peca(q_.V-O,q_.F,'cabelo',pes(len(q_.V),0),q_.P2,.6,'cabx',grupo='cabx',R=q_.R))
V,F=malhar(lambda p:ell((0,0,0),(1,.86,.92))(p)+.34*(crista(p*1.1,3,4)-.5),(-1.6,-1.5,-1.5),(1.6,1.5,1.5),.09,320);P.append(Peca(V,F,'pedrac',pes(len(V),0),np.c_[V*1.4,np.full(len(V),2.)],.5,'pedra',grupo='pedra'))
v,f,q,R=elo_malha(1.45);P.append(Peca(v,f,'ferro',pes(len(v),0),q,.8,'elo',grupo='elo',R=R))
cen=cenario(H,P,K);borda_rocha(cen,g,'muralha',30,(.35,.8),.34,.12,s=8)
L=[]
for j in range(7):
    for i in range(8):
        if g.random()<.10+.13*j or (j>3 and abs(i-3.5+g.random())>3.6-.5*j):continue
        L.append(bloco(((i-3.5+.5*(j%2))*3.1,j*1.9-2,.5*(g.random()-.5)),(1.5,.92,1.5),giro(.05*(g.random()-.5),.07*(g.random()-.5),.05*(g.random()-.5)),.10,2,.25,i+j*9))
cen(L,'muralha','muro',.17)
L=[bloco((np.cos(i*2.4)*(2+3*g.random()),(g.random()-.5)*5,np.sin(i*2.4)*2.5),(.5+.9*g.random(),.35+.5*g.random(),.4+.6*g.random()),giro(*g.random(3)*3),.16,2,.4,i) for i in range(9)];cen(L,'muralha','cacos',.26)
def runa(u,v,s=0):  # traços gravados: haste e braços sorteados por célula
    i,j=np.floor(u),np.floor(v);x,y=u-i,v-j;h=lambda k:_h(np.stack([i,j,0*i+k+s],-1),2);d=np.full(u.shape,9.)
    def seg(ax,ay,bx,by,m):
        nonlocal d
        t=np.clip(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2),0,1);d=np.where(m,np.minimum(d,np.hypot(x-ax-t*(bx-ax),y-ay-t*(by-ay))),d)
    seg(.35,.15,.35,.85,h(1)>-1);seg(.35,.85,.72,.62,h(2)>.35);seg(.35,.5,.72,.28,h(3)>.4);seg(.35,.5,.72,.72,h(4)>.6);seg(.35,.15,.72,.38,h(5)>.6);seg(.72,.28,.72,.72,h(6)>.7);return d
def base_pedra(P_,N,s=1.):
    n=fbm(P_*1.3,5);cr=crista(P_*A(2.4,3.,2.4),4);cor=mist(hexc(0x5a5658)*.66,hexc(0xc4bcb8)*.68,ss(n,.28,.72))*(.72+.45*cr)[:,None];li=ss(fbm(P_*.8,3,7),.52,.68)*ss(N[:,1],-.2,.6);cor=mist(cor,hexc(0x4a5648)*.5,.45*li);e,b=fendas(P_,A(1.0,.8,1.0),.075,ss(fbm(P_*.7,3,9),.44,.6),.45);return cor*(1-.6*b)[:,None],.05*cr-.07*b+.02*n,e,n
def pele(c):
    Pp,N=c['P'],c['N'];cor,h,e,n=base_pedra(Pp,N);br=np.abs(Pp[:,0]);fx=(br>2.75)&(br<3.35);y=Pp[:,1];fp=(np.abs(y-3.05)<.26)&(br<1.8)
    d1=runa(np.arctan2(Pp[:,2]-.1,y-4.4+(br-2.6)*1.05)*2.6+20,(br-2.75)/.6,1);d2=runa(np.arctan2(Pp[:,0],Pp[:,2])*6+30,(y-2.79)/.52,3);ru=np.where(fx,1-ss(d1,.05,.12),0)+np.where(fp,1-ss(d2,.05,.12),0);mo=np.where(fx,(1-ss(np.abs(br-3.05)-.26,-.03,.02))*ss(np.abs(br-3.05),.24,.27),0);h=h-.05*ru-.03*mo;emi=np.maximum(.95*ru,.5*e)
    cor,h,emi=rosto_pintado(H,Pn,R_,Pp,N,cor,h,emi,1.25,(0,-.5,.86),tinta=.88,base_=0xb4a294);return dict(cor=cor,h=h,rug=.74-.1*n,emi=emi)
def pedrac(c):
    q=c['A'];Pp=q[:,:3];N=c['N'];cor,h,e,n=base_pedra(Pp*1.0,N);emi=.45*e
    if c['p'].nome=='cabx':cor,h,emi=rosto_pintado(H,Pn,R_,Pp,N,cor,h,emi,1.25,(0,-.5,.86),tinta=.88,base_=0xb4a294)
    if c['p'].nome=='bracox':m=(Pp[:,1]>1.05)&(Pp[:,1]<1.6);d=runa(np.arctan2(Pp[:,0],Pp[:,2])*2.6+20,(Pp[:,1]-1.05)/.55,5);r=np.where(m,1-ss(d,.05,.13),0);emi=np.maximum(emi,.95*r);h=h-.04*r
    return dict(cor=cor,h=h,rug=.76-.1*n,emi=emi)
def ferro(c):n=fbm(c['P']*5,4);f=ss(fbm(c['P']*3,3,4),.50,.66);cor=mist(mist(hexc(0x2a2624)*.8,hexc(0x9a7c54)*.7,n),hexc(0x5a3420)*.6,.55*f);return dict(cor=cor,h=.03*n,rug=.38+.35*f,met=.9-.5*f)
def pelo(c):v=c['A'][:,1];cor,h,f=fios(c,np.tile(hexc(0x8e8a98)*.62,(len(v),1)));return dict(cor=cor*(1.0+.6*ss(v,.05,.6))[:,None],h=h,rug=.97+0*v,emi=0*v)
def muralha(c):P_=c['P']*K;cor,h,e,n=base_pedra(P_*.45,c['N']);return dict(cor=cor*.85,h=h*3,rug=.82+0*n,emi=.6*e)
def chao(p):
    x,y=p.T;r=np.hypot(x,y);a=np.arctan2(x,y);P_=np.c_[x,y,0*x];w=.12*(fbm(P_*.9,3)[:,None]-.5);an=np.digitize(r,[1.7,3.6,5.6,7.6,9.5,10.6]);nb=np.array([1,10,18,26,34,42,54])[an];t=a/(2*np.pi)*nb+.5*(an%2)+w[:,0]*2;k=np.floor(t);ft=np.abs(t-k-.5);be=np.array([0,1.7,3.6,5.6,7.6,9.5,10.6,12.])
    dr=np.minimum(np.abs(r-be[an]+w[:,0]*2),np.abs(r-be[np.minimum(an+1,7)]+w[:,0]*2));da=(.5-ft)*2*np.pi*r/np.maximum(nb,1);d=np.minimum(dr,np.where(nb>1,da,9));j=1-ss(d,.03,.13);cid=_h(np.stack([k,an*1.,0*k],-1),4);n=fbm(P_*1.2,5);cr=crista(P_*1.1,4);cor=mist(hexc(0x4a4854)*.6,hexc(0x9c98a4)*.58,ss(n,.28,.72))*(.68+.5*cid)[:,None]*(.75+.4*cr)[:,None];h=.10*cid+.05*cr-.16*j
    f1,f2,_=celula(P_*A(.28,.28,1)+.9*(fbm(P_*.5,3)[:,None]-.5)+A(0,0,.5),84,1.);tr=(1-ss(f2-f1,0,.03))*ss(fbm(P_*.3+2,2),.45,.6);h=h-.12*tr;m=(an==4);d_=runa(a/(2*np.pi)*46+100,(r-7.75)/1.55,9);ru=np.where(m&(r>7.75)&(r<9.3),1-ss(d_,.05,.10),0)*ss(fbm(P_*.4+8,3),.30,.46);m2=(an==1);d2=runa(a/(2*np.pi)*14+100,(r-1.95)/1.35,12);ru=np.maximum(ru,np.where(m2&(r>1.95)&(r<3.3),1-ss(d2,.05,.10),0));h=h-.05*ru
    return dict(cor=cor*(1-.5*np.maximum(j,tr))[:,None]*(1-.4*ru)[:,None],h=h,emi=np.clip(np.maximum(.95*ru,.8*tr),0,1))
def olhox(c):n=len(c['P']);return dict(cor=np.tile(hexc(0xd8e4ff),(n,1)),h=np.zeros(n),rug=np.full(n,.2),emi=np.full(n,.95),met=np.ones(n))
MATS=dict(pele=pele,pedrac=pedrac,ferro=ferro,barba=pelo,cabelo=pelo,muralha=muralha,olho=olho_brasa(0xe8f0ff,0x6a90ff),olhox=olhox,dente=dente_osso)
jr=(o['mandibula']-O).round(4).tolist()
fecha('hecatonquiro',H,P,MATS,chao,K,extra=dict(L1=round(float(L1),4),L2=round(float(L2),4),bracoR=[[0,0,0],[0,round(float(L1),4),0],[0,round(float(L1+L2),4),0]],cabR=[[0,0,0],jr]))
