from pecas import *
t0=time.time();g=np.random.default_rng(24);Pn=Pintura('cronos',.5,60)
ALV={**BASE_H,'macrodetails/caucasian-male-old':1,'eyebrows/eyebrows-trans-forward':.8,'eyebrows/eyebrows-trans-down':.6,'nose/nose-hump-incr':.7,'nose/nose-scale-depth-incr':.6,'nose/nose-scale-vert-incr':.3,'*cheek/#-cheek-bones-incr':.9,'*cheek/#-cheek-inner-decr':.6,'head/head-age-incr':.8,'chin/chin-bones-incr':.6,'expression/units/caucasian/eyebrows-left-down':.5,'expression/units/caucasian/eyebrows-right-down':.5,'head/head-rectangular':1.,'head/head-scale-vert-incr':.6,'*cheek/#-cheek-volume-decr':1.3,'nose/nose-point-down':1.1,'nose/nose-scale-vert-incr':1.,'nose/nose-width3-decr':.7,'forehead/forehead-temple-decr':.9,'*eyes/#-eye-bag-incr':1.,'chin/chin-triangle':.5,'head/head-age-incr':1.2}
import mh
_al=mh.MH.alvos
def alvos(s,d):
    _al(s,d);k=1.2;p=A(0,6.55,.35);m=ss(s.V[:,1],6.5,7.0)[:,None]*(np.abs(s.V[:,:1])<1.6);s.V=s.V+(p+(s.V-p)*k-s.V)*m;return s
mh.MH.alvos=alvos
H=Humano(ALV,K=1.,musc=1.,limpa=lambda c,n:(c[:,1]<5.2)&(np.abs(c[:,0])<1.7)&(c[:,1]>0))
o={k:v[1] for k,v in H.h.items()}
for n,p,x in [('barba1','mandibula',(0,6.75,1.35)),('barba2','barba1',(0,6.0,1.75)),('barba3','barba2',(0,5.1,1.95)),('cabL','cabeca',(.95,7.6,.1)),('cabL2','cabL',(1.35,6.7,-.1)),('cabR','cabeca',(-.95,7.6,.1)),('cabR2','cabR',(-1.35,6.7,-.1)),('capaL','peito',(1.3,6.0,-.9)),('capaL2','capaL',(2.6,3.8,-1.8)),('capaR','peito',(-1.3,6.0,-.9)),('capaR2','capaR',(-2.6,3.8,-1.8))]:H.osso(n,p,x)
X=lambda tx,ty:(673.85+tx/2.6,149.6+ty/2.6)
R_=Rosto(H,{k:X(*v) for k,v in {33:(118,284),133:(185,284),159:(150,265),145:(150,296),362:(312,277),263:(375,276),386:(343,258),374:(343,289),1:(243,238),2:(248,318),98:(190,312),327:(304,302),168:(238,203),61:(180,405),291:(335,392),0:(256,350),13:(256,372),14:(256,379),17:(258,410),107:(205,230),336:(285,222),70:(92,238),300:(400,213),10:(238,150),234:(52,310),454:(446,295),50:(112,335),280:(398,328),152:(262,500)}.items()})
P=[]
P.append(H.corpo('pele',1.))
P[0].dens=1.0
P+= [H.grupo('helper-l-eye','olho','olhoL',2),H.grupo('helper-r-eye','olho','olhoR',2),H.grupo('helper-upper-teeth','dente','cabeca',.8),H.grupo('helper-lower-teeth','dente','mandibula',.8)]
# couraça: gola abaixo do pescoço, cavas, barra na cintura
th=np.radians(np.linspace(-104,104,53));a=np.abs(np.degrees(th));topo=6.02-.35*ss(a,18,50)-1.35*ss(a,52,80);base=np.full(len(th),1.9)
Pt,Q=casca(H,th,base,topo,30,.10,1.3,.05);# quilha e arcos em relevo real
u=np.degrees(th)[None]/104
Pt[...,2]+=.10*np.exp(-(np.degrees(th)[None]/7)**2)*(Pt[...,1]<5.9)
V,F,q,K=borda(Pt,Q,.10,.05);yc=V[:,1];W=np.zeros((len(V),110));k1=ss(yc,3.2,4.6);W[:,H.nomes.index('peito')]=k1;W[:,H.nomes.index('torax')]=(1-k1)*ss(yc,2.2,3.4);W[:,H.nomes.index('lombar')]=(1-k1)*(1-ss(yc,2.2,3.4));P.append(Peca(V,F,'couraca',W,q,1.15,'couraca',R=K))
# ombreiras: três lâminas por ombro; o braço direito (da foice) fica mais à mostra
for l,s in(('L',1),('R',-1)):
    c=o['braco'+l]+A(-.12*s,.02,.0)
    for i in range(4):
        ph=np.linspace(-1.75,1.75,19);el0=1.32-.36*i;el=np.linspace(el0-.46,el0+.06,6);r=1.28+.07*(3-i);D=np.stack([np.cos(el)[:,None]*np.cos(ph)[None],np.sin(el)[:,None]+0*ph[None],np.cos(el)[:,None]*np.sin(ph)[None]],-1)*A(1,1,1.03);bico=.10*np.exp(-(ph/.35)**2)
        Pq=c+A(s,1,1)*D*(r+bico[None]*(1-np.linspace(0,1,6))[:,None])[...,None]*A(1.04,.92,1);Qq=np.stack(np.meshgrid(np.linspace(0,1,19),np.linspace(0,1,6)),-1)
        if s<0:Pq=Pq[:,::-1];Qq=Qq[:,::-1]
        V,F,q,K=borda(Pq[:,::-1],Qq[:,::-1],.09,.06);q=np.c_[q,np.full(len(q),i)];kb=[.15,.4,.68,.9][i];P.append(Peca(V,F,'ombreira',H.peso(len(V),'clav'+l)*(1-kb)+H.peso(len(V),'braco'+l)*kb,q,1.05,'ombro'+l,R=K))
# medalhões
Mc=[A(1.32,5.62,1.12),A(-1.32,5.62,1.12)]
for c,s in zip(Mc,(1,-1)):
    V,F,q,K=torno([(.47,-.06),(.50,.02),(.47,.09),(.41,.075),(.38,.055),(.2,.085),(.001,.10)],28);ex=norma(A(.22*s,.38,1)[None])[0];ux=norma(np.cross(A(0,1,0),ex)[None])[0];uy=np.cross(ex,ux);xy=V[:,[0,2]]/.5
    V=c+V[:,:1]*ux+V[:,2:]*uy+V[:,1:2]*ex;P.append(Peca(V,F[:,::-1] if np.linalg.det(np.c_[ux,uy,ex])<0 else F[:,::-1],'medalha',H.peso(len(V),'peito'),np.c_[xy,np.full(len(V),s)],1.3,'medalha',R={**K,'N':norma(np.cross(ux,uy)[None]*0+K['N'][:,:1]*ux+K['N'][:,2:]*uy+K['N'][:,1:2]*ex)}))
# panos: drapeado preso aos medalhões e manto rasgado atrás
def pano(top,meio,fim,nu,nv,dobra,nd,rasgo,ossos,s,dens=.8):
    u=np.linspace(0,1,nu);v=np.linspace(0,1,nv);A0=curva(top,nu);B0=curva(meio,nu);C0=curva(fim,nu);vv=v[:,None,None];Pp=(1-vv)**2*A0[None]+2*vv*(1-vv)*B0[None]+vv*vv*C0[None]
    N=Peca(*grade(Pp),None,None).normais().reshape(Pp.shape);fase=g.random()*6;f=np.sin(u*nd*2*np.pi+fase+1.1*np.sin(v[:,None]*2.4+u*5))*(.35+.65*v[:,None])+.4*np.sin(u*nd*4.7*np.pi+fase*2+v[:,None]*1.3);Pp=Pp+N*(dobra*f)[...,None];Pp[-1]+=(C0-B0)/2*(rasgo*(g.random(nu)-.35))[:,None];Pp[-2]+=(C0-B0)/2*(rasgo*.3*(g.random(nu)-.5))[:,None]
    V,F,_q,K=G(Pp);q=uvgrade(nv,nu);W=pesos_cadeia(len(V),H,ossos,q[:,1]);n_=K['N'];return Peca(np.r_[V,V-n_*.035],np.r_[F,F[:,::-1]+len(V)],'pano',np.r_[W,W],np.r_[np.c_[q,f.reshape(-1)],np.c_[q,-f.reshape(-1)]],dens,'pano',flex=np.r_[q[:,1],q[:,1]]**1.6,R=dict(N=np.r_[n_,-n_],ab=np.r_[K['ab'],K['ab']],rid=np.r_[K['rid'],K['rid']+1]))
def uvgrade(nv,nu):v,u=np.meshgrid(np.linspace(0,1,nv),np.linspace(0,1,nu),indexing='ij');return np.stack([u,v],-1).reshape(-1,2)
for s,l in((1,'L'),(-1,'R')):
    sx=lambda *p:[(s*x,y,z) for x,y,z in p]
    P.append(pano(sx((1.0,5.62,1.18),(1.3,5.75,1.2),(1.66,5.62,1.1)),sx((.95,4.7,1.62),(1.6,4.7,1.55),(2.15,4.75,1.05)),sx((.8,3.1,1.5),(1.55,2.8,1.6),(2.3,3.3,1.15)),17,11,.085,3.4,.5,['peito','peito','capa'+l],s))
    P.append(pano(sx((.25,6.25,-.95),(1.0,6.35,-.75),(1.75,6.2,-.55),(2.5,6.15,-.45)),sx((.2,4.6,-1.75),(1.3,4.8,-1.8),(2.6,5.0,-1.7),(3.8,5.2,-1.2)),sx((.15,1.0,-2.3),(1.7,.7,-2.7),(3.4,1.2,-2.9),(5.2,2.1,-2.4)),30,16,.16,4.2,.55,['peito','capa'+l,'capa'+l+'2'],s,.45))
# braçadeiras em faixas
for l in 'LR':
    pf=lambda v:.07+.055*(np.abs(np.sin(v*np.pi*3.0))**.5)+.09*(ss(v,.94,1)+1-ss(v,0,.06));V,F,q,K=anel_membro(H,o['ante'+l],o['mao'+l],.38,.97,17,20,pf,['ante'+l,'torc'+l]);k=ss(q[:,1],.1,.6);P.append(Peca(V,F,'bracadeira',H.peso(len(V),'ante'+l)*(1-k)[:,None]+H.peso(len(V),'torc'+l)*k[:,None],q,1.,'bracadeira',R=K))
# coroa quebrada
nu=150;an=np.linspace(0,2*np.pi,nu,endpoint=False);cx=A(0,8.86,.46);alt=np.full(nu,.34)
for c,w,h in((-.16,.26,1.25),(.42,.13,.95),(-.72,.17,1.0),(.86,.16,.62),(-1.2,.13,.62),(1.35,.2,1.05),(-1.75,.2,.95),(2.0,.16,.7),(-2.5,.2,.9),(2.7,.2,.95)):
    d=np.abs((an-c+np.pi)%(2*np.pi)-np.pi)/w;alt=np.maximum(alt,.34+h*np.clip(1-d,0,1)**.28*(.72+.45*g.random(nu)*(d<1)))
alt-=.12*(g.random(nu)>.93)
ro=lambda a:np.stack([.97*np.sin(a),0*a,1.17*np.cos(a)],-1);lin=[]
for r,y in((.97,-.02),(1.05,-.03),(1.07,.03),(1.03,.06),(1.03,.24),(1.075,.27),(1.075,.33),(1.04,.36)):lin.append(cx+ro(an)*r+A(0,1,0)*y)
t_=np.maximum(alt,.37)[:,None];lin+=[cx+ro(an)*(1.05+.10*(t_-.36)*.6)+A(0,1,0)*(.36+(t_-.36)*.6),cx+ro(an)*(1.05+.10*(t_-.36))+A(0,1,0)*t_,cx+ro(an)*(1.0+.10*(t_-.36))+A(0,1,0)*t_,cx+ro(an)*.985+A(0,1,0)*.34,cx+ro(an)*.96-A(0,.0,0)]
Pc=np.stack(lin);incl=lambda p:cx+(p-cx)@np.array([[1,0,0],[0,np.cos(.10),np.sin(.10)],[0,-np.sin(.10),np.cos(.10)]]);V,F,q,K=G(incl(Pc.reshape(-1,3)).reshape(Pc.shape),None,True);P.append(Peca(V,F,'coroa',H.peso(len(V),'cabeca'),np.c_[q[:,0],q[:,1]*(len(lin)-1),V[:,1]-cx[1]],1.25,'coroa',R=K))
# barba: três camadas de mechas a partir da linha da mandíbula, varridas pelo vento para a esquerda do titã
L=[];B=[]
def bar(p0,comp,abre,cai,r,sem,onda=.12,frente=.0,vento=.25):
    p0=np.array(p0,float);n=8;T=np.linspace(0,1,n);fa=g.random()*6;d=[]
    for t in T:d.append(p0+A(abre*t+vento*t*t+onda*np.sin(fa+t*8.5)*t**.55,-comp*(t**1.08),cai*np.sin(np.pi*min(1,t*.8))+frente*t+.5*onda*np.cos(fa+t*5.5)*t))
    return mecha(d,r,.42,13,6,sem,up=(0,0,1),torce=1.4*(g.random()-.5))
def linha_mand(a):return A(.95*np.sin(a),6.93+.72*np.abs(np.sin(a))**2.0,.44+1.20*np.cos(a))
for cam,(n,comp,r,fz) in enumerate(((13,2.8,.30,-.12),(15,2.4,.27,.04),(14,1.95,.235,.16),(12,1.4,.19,.26),(9,.85,.14,.33))):
    for i in range(n):
        a=(-1.32+2.64*(i+.5*(cam%2)+.25)/n);p=linha_mand(a)+A(0,.06*cam-.05+.05*g.random(),fz*.55)
        c=comp*(1-.42*np.abs(a/1.32)**1.5)*(.86+.28*g.random());L.append(bar(p,c,.30*np.sin(a)+.10*(g.random()-.5),.42*np.cos(a)+fz*.6,r*(.85+.35*g.random()),g.random(),.13+.08*g.random(),.14*np.cos(a)));B.append(np.full(len(L[-1][0]),c))
for s in(1,-1):  # bigode
    for k in range(4):
        y=7.27-.03*k;L.append(mecha([(s*.05,y+.03*k,1.80),(s*.27,y-.02,1.85-.03*k),(s*(.47+.03*k),y-.2-.05*k,1.70),(s*(.56+.05*k),y-.62-.14*k,1.58),(s*(.47+.12*k)+.08,y-1.05-.2*k,1.72),(s*(.62+.12*k)+.14,y-1.4-.2*k,1.7)],.10,.75,11,5,g.random()));B.append(np.full(len(L[-1][0]),1.))
V,F,q,K=junta(L);cz=ss(6.95-V[:,1],0,2.3);W=pesos_cadeia(len(V),H,['mandibula','barba1','barba2','barba3'],cz);P.append(Peca(V,F,'barba',W,q,1.35,'barba',flex=.35*cz**2,R=K))
# casco da barba: fecha os vãos entre as mechas
a=np.linspace(-1.28,1.28,17);v=np.linspace(0,1,9);G_=np.zeros((9,17,3))
for i,t in enumerate(v):
    for j,x in enumerate(a):p=linha_mand(x);c=2.0*(1-.45*abs(x/1.28)**1.5);G_[i,j]=p+A(.2*np.sin(x)*t+.25*t*t,-c*t,(.36*np.cos(x))*np.sin(np.pi*min(1,t*.85))-.12)*A(1-.35*t*0,1,1)
    G_[i,:,0]*=(1-.45*t**2)
V,F=grade(G_);cz=ss(6.95-V[:,1],0,2.3);P.append(Peca(V,F[:,::-1],'barba',pesos_cadeia(len(V),H,['mandibula','barba1','barba2','barba3'],cz),np.c_[uvgrade(9,17)[:,[0,1]]*A(6,1),np.full(len(V),.5),np.full(len(V),.2)],.6,'casco',flex=.35*cz**2))
# cabelo: mechas que saem por baixo da coroa e caem até os ombros
L=[];Wl=[]
for cam in range(3):
    n=(15,13,10)[cam]
    for i in range(n):
        a=.98+(2*np.pi-1.96)*(i+.35*cam+.3*g.random())/n;s=1 if np.sin(a)>0 else -1;at=np.abs(np.cos(a)) if np.cos(a)<0 else 0
        p=cx+ro(np.array([a]))[0]*(1.0-.03*cam)+A(0,-.02-.1*cam,0);fora=norma(ro(np.array([a])))[0];c=(2.45+.5*g.random()-.35*cam)*(1-.1*at);fa=g.random()*6;pts=[]
        for t in np.linspace(0,1,8):pts.append(p+fora*(.38*np.sin(np.pi*min(1,t*.72))+(.42+.25*g.random())*t*t+.03*cam)+A(.17*np.sin(fa+9*t)*t**.6+.12*t*t,-c*t,.14*np.cos(fa+8*t)*t**.6-.12*t*(at<.3)))
        m_=mecha(pts,.27*(.8+.4*g.random()),.42,12,6,g.random(),up=tuple(fora+A(0,.01,0)),torce=1.2*(g.random()-.5));L.append(m_);tt=m_[2][:,1];lado='L' if s>0 else 'R';Wl.append(pesos_cadeia(len(tt),H,['cabeca','cab'+lado,'cab'+lado+'2'],tt))
V,F,q,K=junta(L);P.append(Peca(V,F,'cabelo',np.concatenate(Wl),q,1.1,'cabelo',flex=.3*q[:,1]**2,R=K))
# casquete de cachos curtos dentro da coroa: antes aparecia a calota lisa da cabeça (v1.64)
_t=H.V[np.abs(H.V[:,0])<.5][:,1].max();_L=[]
for i in range(74):
    a_=i*2.39996;ra_=1.02*np.sqrt((i+.5)/74);c0=A(ra_*np.sin(a_),_t-.03-.62*ra_**2.2,-.12+1.05*ra_*np.cos(a_));n_=norma(A(ra_*np.sin(a_)*.9,1.,ra_*np.cos(a_)*.9)[None])[0];tg=norma(A(np.cos(a_),0,-np.sin(a_))[None])[0]
    _L.append(mecha([c0-n_*.05,c0+n_*.12+tg*.05,c0+n_*.19+tg*.20,c0+n_*.10+tg*.33,c0+n_*.01+tg*.36],.135,.6,7,5,g.random(),up=tuple(n_),torce=.4))
V,F,q,K=junta(_L);P.append(Peca(V,F,'cabelo',H.peso(len(V),'cabeca'),q,.9,'cabelo',R=K))

def amostra(q,esc):return lambda a,b:Pn.ler(quad(None,a*esc,b*esc,q))
COURO=((95,520),(235,500),(255,640),(80,660));MCR=None
def pele(c):
    Pp,N=c['P'],c['N'];px=lambda a,b:Pn.ler(quad(None,a*.42+.2*np.sin(b),b*.42,COURO));cor=tri(Pp,N,px);cor=mist(cor,np.median(cor,0),.35)*A(1.25,1.3,1.35)
    f1,f2,_=celula(Pp*A(1.1,.8,1.1)+.35*fbm(Pp*2.2,3)[:,None],5);d=f2-f1;m=ss(fbm(Pp*.8,3,9),.46,.62);v=(1-ss(d,.0,.045))*m;h=.045*fbm(Pp*5,3)-.03*(1-ss(d,0,.09))*m+.02*crista(Pp*A(5,1.4,5),3)
    topo_=ss(Pp[:,1],8.75,8.95);cor=mist(cor,hexc(0x6a6156)*.5*(.5+fbm(Pp*A(9,2,3),2))[:,None],topo_)
    # rosto pintado
    rosto=ss(Pp[:,1],6.75,7.0)*ss(Pp[:,2],.55,.95);i=np.where(rosto>.01)[0];r=.70+.12*fbm(Pp*3,2);emi=.95*v*ss(m,.3,.8)
    if len(i):
        q=R_(Pp[i]);w=rosto[i]*ss(N[i]@norma(A(0,-.42,.9)[None])[0],.02,.34);cf=Pn.ler(q);base=np.median(cf[w>.7],0) if (w>.7).any() else cf.mean(0);cor[i]=mist(cor[i]*.5+.5*base,cf*1.1,w);h[i]=h[i]*(1-.85*w)+.026*w*Pn.ler(q,'det');emi[i]*=1-w
    return dict(cor=cor,h=h,rug=r,emi=emi)
def ouroid(cor):  # quanto a pintura é ouro/bronze claro
    L=cor.mean(1);return ss(cor[:,0]-cor[:,2],.03,.22)*ss(L,.04,.22)
def metal(px,forca=.05,ganho=1.25):
    cor=Pn.ler(px)*ganho;au=ouroid(cor);d=Pn.ler(px,'det');return dict(cor=cor*mist(np.ones(3),A(1.25,1.05,.7),au),h=forca*d,rug=.52-.22*au,met=.55+.4*au,emi=0*au)
def couraca(c):
    q=c['A'];s=np.abs(2*q[:,0]-1)*104/70;v=q[:,1];px=quad(None,s,1-v,((914,532),(652,487),(612,826),(926,834)));r=metal(px,.06,1.35);u=np.degrees((2*q[:,0]-1)*1.815)
    P_=c['P'];f1,f2,_=celula(P_*1.0+.3*fbm(P_*2,3)[:,None],11);d=f2-f1;k=(1-ss(d,0,.035))*ss(fbm(P_*.7,2,3),.4,.6);r['emi']=.5*k;r['h']=r['h']-.04*k;return r
def ombreira(c):
    q=c['A'];px=quad(None,q[:,0]*2,1-q[:,1]*.96,((432,402),(560,462),(446,520),(292,482)));r=metal(px,.05,1.45);e=1-ss(np.minimum(1-q[:,1],q[:,1]),.0,.10);o=hexc(0xc08a3c)*(.6+.6*fbm(c['P']*5,3))[:,None];r['cor']=mist(r['cor'],o,.85*e);r['rug']=mist(r['rug'],.34,e);r['met']=mist(r['met'],.95,e);r['h']=r['h']+.05*e;return r
def medalha(c):
    q=c['A'];px=np.c_[605+54*q[:,0]*q[:,2]*1.,483-51*q[:,1]];r=metal(px,.07,1.6);r['met']=np.maximum(r['met'],.8);return r
def bracadeira(c):
    q=c['A'];px=quad(None,q[:,0]*4,q[:,1],((250,372),(168,352),(52,540),(205,500)));r=metal(px,.05,1.6);e=np.abs(np.sin(q[:,1]*np.pi*3))<.28;o=hexc(0xb98336)*(.55+.7*fbm(c['P']*6,3))[:,None];r['cor']=mist(r['cor'],o,.8*e);r['met']=np.where(e,.95,r['met']);r['rug']=np.where(e,.36,r['rug']);r['h']=r['h']+.03*e;return r
def coroa(c):
    q=c['A'];Pp=c['P'];px=quad(None,q[:,0]*7,q[:,2]*.7,((760,575),(905,600),(905,655),(740,640)));r=metal(px,.03,1.5);n=fbm(Pp*5,4);o=hexc(0xc9973f)*(.35+.95*n)[:,None];y=q[:,2];band=ss(y,.0,.05)*(1-ss(y,.33,.38));r['cor']=mist(r['cor']*.5+.5*o,o*1.15,band);r['met']=np.full(len(n),.92);r['rug']=.32+.3*(1-n);r['h']=r['h']+.03*crista(Pp*4,3)+.03*np.sin(q[:,0]*2*np.pi*30)*band;return r
def pano_(c):
    q=c['A'];px=quad(None,q[:,0]*2.5,q[:,1]*1.4,((520,520),(642,545),(590,735),(440,760)));cor=Pn.ler(px)*1.5;f=q[:,2];cor=cor*(.55+.45*ss(f,-1,1))[:,None];b=ss(q[:,1],.86,.97)*(fbm(c['P']*6,3)>.45);cor=mist(cor,hexc(0xb07a30)*.8,.7*b);return dict(cor=cor,h=.05*Pn.ler(px,'det')+.01*fbm(c['P']*18,2),rug=.86*np.ones(len(f)),met=.25*b,emi=0*f)
Fb=proj([(0,7.1),(-.85,6.9),(.85,6.9),(-1.0,5.9),(1.1,5.9),(0,5.9),(-.45,4.9),(.45,4.7),(1.2,5.0),(0,4.3),(-.8,4.6)],[(775,302),(690,332),(852,322),(652,424),(965,424),(800,404),(705,482),(885,512),(1040,480),(850,522),(660,470)],.01)
def fios(c,cor,n=4.5):
    q=c['A'];a=np.arctan2(np.sin(q[:,0]*2*np.pi),np.cos(q[:,0]*2*np.pi));fio=fbm(np.c_[np.abs(2*q[:,0]-1)*n+q[:,2]*50,q[:,1]*2.2,q[:,2]*31],3);fino=ruido(np.c_[np.abs(2*q[:,0]-1)*n*3+q[:,2]*90,q[:,1]*3,q[:,2]*17]);fio=ss(fio,.28,.72);h=.42*q[:,3]*(fio+.3*fino);k=(.30+1.05*fio)*(.8+.4*fino);return cor*k[:,None],h
def barba(c):
    px=Fb(c['P'][:,:2]);cor=Pn.ler(px);cor=mist(cor,hexc(0xc9bca4)*.62,.5)*1.45;cor,h=fios(c,cor);h=h+.02*Pn.ler(px,'det');v=c['A'][:,1];return dict(cor=cor*(.7+.45*ss(v,0,.4))[:,None],h=h,rug=.8+0*v)
def cabelo(c):
    q=c['A'];px=quad(None,q[:,2]*3+q[:,0]*.15,q[:,1],((700,262),(655,262),(560,372),(655,425)));cor=mist(Pn.ler(px),hexc(0xb9ab92)*.55,.5)*1.4;cor,h=fios(c,cor);return dict(cor=cor*(.6+.5*ss(q[:,1],0,.3))[:,None],h=h,rug=.8+0*h)
def olho(c):
    z=c['P'][:,2];ce=c['p'].V[c['p'].V[:,2].argmax()];d=np.linalg.norm(c['P'][:,:2]-ce[:2],axis=1)/.13;return dict(cor=mist(hexc(0xffd27a),hexc(0x6a3a10),ss(d,.6,1.3)),h=0*d,rug=.2+0*d,emi=1-.55*ss(d,.5,1.6))
def dente(c):return dict(cor=np.tile(hexc(0xb9a98a),(len(c['P']),1))*(.6+.5*fbm(c['P']*9,2))[:,None],h=0*c['P'][:,0],rug=.4+0*c['P'][:,0])
# foice: contorno da lâmina tirado da pintura, em plano próprio (x: para a ponta, y: para cima), espessura em cunha
FX=np.array([(352,232),(340,190),(318,142),(352,96),(410,52),(480,24),(560,10),(640,14),(720,40),(790,80),(836,118),(861,152),(820,128),(760,100),(690,78),(610,66),(540,72),(480,96),(442,128),(422,170),(428,232)],float)
def foice():
    k=.0125;zero=A(390,240);f=lambda p:np.c_[(p[:,0]-zero[0])*k,(zero[1]-p[:,1])*k]
    ext=curva(FX[:12],34);inn=curva(np.r_[FX[11:21]],34)[::-1];n=34;L=[]
    fr=[0,.08,.3,.62,.9,1];es=[.0,.075,.10,.075,.03,.0];cam=[]
    for a_,e_ in zip(fr,es):cam.append((a_,e_))
    linhas=[];ps=[]
    esc=np.sin(np.pi*np.linspace(.12,1,n))**.4
    for a_,e_ in cam:q=ext*(1-a_)+inn*a_;linhas.append(np.c_[f(q),e_*esc]);ps.append(q)
    for a_,e_ in cam[::-1][1:-1]:q=ext*(1-a_)+inn*a_;linhas.append(np.c_[f(q),-e_*esc]);ps.append(q)
    ps=np.stack(ps,1);fr2=np.broadcast_to(np.array([x[0] for x in cam]+[x[0] for x in cam[::-1][1:-1]])[None,:,None],ps.shape[:2]+(1,));V,F,q,K=G(np.stack(linhas,1),np.concatenate([ps*0+ps,0*fr2+2,fr2],-1),True);q[-0:,:]=q;m2=np.arange(len(V)).reshape(n,-1);q[m2[:,-1],:]=q[m2[:,0],:];L.append((V,F,q,K))
    y=[-7.2,-7.0,-6.9,-6.6,-6.5,-4.2,-4.1,-3.8,-3.7,-1.5,-1.4,-1.1,-1.0,-.35,-.3,-.05,.05,.35,.42];r=[.02,.10,.15,.15,.095,.095,.14,.14,.09,.09,.14,.14,.1,.1,.17,.17,.2,.16,.1]
    V,F,q,K=torno(list(zip(r,y)),12);V=V+A(.02,-.02,0);L.append((V,F,np.c_[q[:,0]*6,V[:,1],np.full(len(V),1.),q[:,1]],K));V,F,q,K=junta(L);W=H.peso(len(V),'maoR');return Peca(V,F,'foice',W,q,.9,'foice',grupo='foice',R=K)
def foice_(c):
    q=c['A'];lam=q[:,2]>1.5;px=np.where(lam[:,None],q[:,:2],quad(None,q[:,0],(q[:,1]+7)*.55,((250,372),(168,352),(52,540),(205,500))));px[lam]=np.stack([np.clip(px[lam,0],330,850),px[lam,1]],-1)
    r=metal(px,.05,1.7);fio=np.where(lam,ss(q[:,3],.80,.97),0);n=fbm(c['P']*4,4);r['cor']=np.where(lam[:,None],r['cor']*.7+hexc(0x4a4038)*(.4+.8*n)[:,None]*.6,r['cor']);r['cor']=mist(r['cor'],A(.75,.62,.42),.8*fio);r['met']=np.where(lam,.95,r['met']);r['rug']=np.where(lam,.42-.2*fio+.15*n,r['rug']);f1,f2,_=celula(c['P']*A(1.6,1.6,.2)+.3*fbm(c['P']*3,3)[:,None],4);k=(1-ss(f2-f1,0,.05))*ss(fbm(c['P']*.9,2,8),.42,.6)*lam;r['emi']=np.maximum(.9*k,.62*fio);r['h']=r['h']-.05*k+.03*n;return r
P.append(foice())
MATS=dict(pele=pele,couraca=couraca,ombreira=ombreira,medalha=medalha,bracadeira=bracadeira,coroa=coroa,pano=pano_,barba=barba,cabelo=cabelo,olho=olho,dente=dente,foice=foice_)
# ---------- cenário das eras (metros da arena; K leva para dm)
K=2.6
def cen(L,mat,grupo,dens,k=1/K):
    V,F,q,R=junta(L) if isinstance(L,list) else L;P.append(Peca(V*k,F,mat,H.peso(len(V),0),q,dens,grupo,grupo=grupo,R={**R,'ab':R['ab']*k}))
L=[]
for i in range(26):
    a=2*np.pi*(i+.5)/26;fr=np.sin(a)<-.55;h=g.random()
    if h<.1:continue
    r=11.35+.35*(g.random()-.5);al=(.34+.5*g.random()**2)*(.7 if fr else 1);L.append(bloco((np.cos(a)*r,al*.5-.35+(-.5 if h<.2 else 0),np.sin(a)*r),(1.28*(.9+.12*g.random()),al,.95),giro(.12*(g.random()-.5),-a+np.pi/2+.08*(g.random()-.5),.10*(g.random()-.5)),.10,3,.16,i))
cen(L,'marmore','borda',.42)
cen(penhasco(0,[(10.7,-.02),(11.6,-.5),(12.0,-1.6),(11.2,-3.4),(11.6,-5),(9.4,-8),(7.5,-13)],80,1.5),'rocha','borda',.2)
cen([anel(13.2,1.25,.5,.35,5.6,96,quebra=.5,s=3)]+[bloco((np.cos(a)*10.2,np.sin(a)*10.2,0),(1.75,.16,.22),giro(0,0,a),.05,2,.05,i) for i,a in enumerate(np.linspace(.6,5.4,9))]+[anel(8.3,.35,.35,.5,5.5,64,s=5)],'relogio','anelA',.4)
cen([anel(8.6,.8,.42,1.0,6.9,72,36,.7,.4,8)]+[bloco((np.cos(a)*4.7,np.sin(a)*4.7,0),(3.2,.22,.2),giro(0,0,a),.05,2,.05,i) for i,a in enumerate(np.linspace(1.2,6.1,5))]+[anel(1.7,.5,.5,0,6.283,24,s=2)],'relogio','anelB',.42)
L=[]
for y,rr in((6.1,1.),(-6.1,1.)):V,F,q,R=torno([(0.01,y-.6),(4.6,y-.6),(5.0,y-.35),(4.7,y-.1),(5.0,y+.15),(4.8,y+.5),(.01,y+.5)],28);L.append((V,F,q,R))
for i in range(3):
    a=i*2.094+.5;V,F,q,R=torno([(.5,-5.5),(.62,-5.1),(.34,-4.8),(.3,-.6),(.5,-.35),(.5,.35),(.3,.6),(.34,4.8),(.62,5.1),(.5,5.5)],10);L.append((V+A(np.cos(a)*4.1,0,np.sin(a)*4.1),F,q,R))
cen(L,'relogio','ampulheta',.36)
L=[]
for i in range(9):
    a=i*2.4;L.append(bloco((np.cos(a)*(2+3*g.random()),(g.random()-.5)*5,np.sin(a)*2.5),(.5+.9*g.random(),.35+.5*g.random(),.4+.6*g.random()),giro(g.random()*3,g.random()*3,g.random()*3),.16,2,.4,i))
cen(L,'marmore','cacos',.3)
def marmore(c):
    P_=c['P']*K;n=fbm(P_*.9,4);f1,f2,_=celula(P_*.55+.6*fbm(P_*.7,3)[:,None],21);v=1-ss(f2-f1,0,.05);cor=mist(hexc(0xb9ad9d)*.62,hexc(0x6d665f)*.55,ss(n,.35,.7));q=ss(fbm(P_*.5,2,5),.45,.6)*v;cor=mist(cor*(.75+.5*fbm(P_*4,3))[:,None],hexc(0xc8923c),.8*q);return dict(cor=cor,h=.03*fbm(P_*3,4)-.05*v,rug=.62-.25*q,met=.8*q,emi=.45*q)
def rocha(c):
    P_=c['P']*K;n=crista(P_*A(.5,1.1,.5),4);cor=mist(hexc(0x4a4038)*.5,hexc(0x8a7a66)*.5,n**2);t=ss(P_[:,1],-1.8,-.2);return dict(cor=mist(cor,hexc(0x9d9282)*.55,t),h=.16*n,rug=.85+0*n)
def relogio(c):
    P_=c['P']*K;q=c['A'];px=quad(None,q[:,1]*7,q[:,0]*2.4,((78,190),(180,72),(262,118),(160,232)));r=metal(px,.05,1.5);n=fbm(P_*1.4,4);o=hexc(0xb88a42)*(.35+.9*n)[:,None];e=ss(np.abs(((q[:,0]*10)%5)-2.4),1.2,1.6);r['cor']=mist(r['cor']*1.1,o,.75*e);r['met']=np.maximum(r['met'],.85*e);r['h']=r['h']+.03*n;return r
MATS.update(marmore=marmore,rocha=rocha,relogio=relogio)
def chao(p):
    x,y=p.T;r=np.hypot(x,y);a=np.arctan2(x,y);P_=np.c_[x,y,0*x];w=.45*(fbm(P_*.55,3)[:,None]-.5);f1,f2,cid=celula(P_*A(.52,.52,1)+w+A(0,0,.5),31,.95);d=(f2-f1);junt=1-ss(d,.0,.045);n=fbm(P_*1.1,5);vei=1-ss(np.abs(fbm(P_*.8+3,4)-.5),0,.018)
    cor=mist(hexc(0xc9beb0)*.52,hexc(0x857c74)*.42,ss(n,.3,.72))*(.82+.36*cid)[:,None]*(.85+.3*fbm(P_*6,3))[:,None];cor=mist(cor,hexc(0x4b433d)*.4,.55*vei);h=.05*cid+.018*n-.09*junt
    # mostrador: aros e marcas das horas embutidos em bronze, gastos
    gasto=ss(fbm(P_*.42+9.3,3),.30,.52);aro=0*r
    for c0,l in((10.55,.12),(9.95,.05),(7.7,.09),(7.35,.035),(3.2,.10),(2.75,.04)):aro=np.maximum(aro,1-ss(np.abs(r-c0),l,l+.05))
    k=np.round(a/(np.pi/6));da=(a-k*np.pi/6)*r;grande=(k%3==0);m=(r>7.95)*(r<np.where(grande,9.75,9.35));marca=m*(1-ss(np.abs(np.where(grande,np.abs(da)-.22,da)),.10 if False else .11,.16));k2=np.round(a/(np.pi/30));mi=(r>9.98)*(r<10.45)*(1-ss(np.abs((a-k2*np.pi/30)*r),.035,.07));raio_=(r<2.6)*(1-ss(np.abs(np.sin(a*6)*r*.5),.06,.12))*(r>.5)
    b=np.clip(np.maximum.reduce([aro,marca,mi,raio_]),0,1)*(.25+.75*gasto);o=mist(hexc(0x7a5526),hexc(0xd8a850),ss(fbm(P_*5,3),.35,.7))*.8;cor=mist(cor,o,b);h=h*(1-.7*b)+.02*b
    ouro=junt*ss(fbm(P_*.45+5,2),.5,.62);cor=mist(cor,hexc(0xe0a840)*.8,.8*ouro)*(1-.35*ss(r,9.8,11.2))[:,None];return dict(cor=cor,h=h,emi=.8*ouro)
if __name__=='__main__' and 'barro' in sys.argv:
    print({p.nome:len(p.F) for p in P},sum(len(p.F) for p in P),round(time.time()-t0,1))
    barro('b_cronos.jpg',P,[((0,6.4,17),(0,5.6,0),38),((8,6.6,13),(0.3,5.8,0),34),((1.2,6.9,8),(0,7.2,.6),32)],640,640)

if __name__=='__main__' and 'assa' in sys.argv:
    pi=piso('cronos',chao)
    M=assar(P,MATS,1024,'cronos',ao_dist=1.6,ao_n=int(os.environ.get('AO','36')))
    M['img'].update(pi)
    ponta=((861-390)*.0125,(240-152)*.0125,0);None if 'so' in sys.argv else exporta('cronos',M,H.ossos(),P,dict(ponta=ponta,pontas={k:v.round(3).tolist() for k,v in H.pontas.items()}))
