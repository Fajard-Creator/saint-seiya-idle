# Partes comuns aos titãs de corpo humano: cabeça maior, juba, barba, pele com fendas e rosto pintado, cenário.
from sdf import *
import mh
from olaria import _h
_al=mh.MH.alvos
def cabeca_maior(k,y0=6.5):
    def alvos(s,d):
        _al(s,d);p=A(0,6.55,.35);m=ss(s.V[:,1],y0,y0+.5)[:,None]*(np.abs(s.V[:,:1])<1.6);s.V=s.V+(p+(s.V-p)*k-s.V)*m;return s
    mh.MH.alvos=alvos
BRAVO={'eyebrows/eyebrows-trans-forward':.8,'eyebrows/eyebrows-trans-down':.6,'nose/nose-hump-incr':.7,'nose/nose-scale-depth-incr':.6,'*cheek/#-cheek-bones-incr':.9,'*cheek/#-cheek-inner-decr':.6,'head/head-age-incr':.8,'chin/chin-bones-incr':.6,'expression/units/caucasian/eyebrows-left-down':.6,'expression/units/caucasian/eyebrows-right-down':.6}
def ossos_pelo(H):
    for n,p,x in [('barba1','mandibula',(0,6.75,1.35)),('barba2','barba1',(0,6.0,1.75)),('barba3','barba2',(0,5.1,1.95)),('cabL','cabeca',(.95,7.6,.1)),('cabL2','cabL',(1.35,6.7,-.1)),('cabR','cabeca',(-.95,7.6,.1)),('cabR2','cabR',(-1.35,6.7,-.1))]:H.osso(n,p,x)
def linha_mand(a,lg=1.):return A(.95*np.sin(a)*lg,6.93+.72*np.abs(np.sin(a))**2.0,.44+1.20*np.cos(a))
def barba(H,P,g,camadas=((13,2.8,.30,-.12),(15,2.4,.27,.04),(14,1.95,.235,.16),(12,1.4,.19,.26),(9,.85,.14,.33)),vento=.25,onda=.13,abre=.30,dens=1.3,seg=13,freq=8.5,bigode=4,chato=.42):
    L=[]
    for cam,(n,comp,r,fz) in enumerate(camadas):
        for i in range(n):
            a=(-1.32+2.64*(i+.5*(cam%2)+.25)/n);p0=linha_mand(a)+A(0,.06*cam-.05+.05*g.random(),fz*.55);c=comp*(1-.42*np.abs(a/1.32)**1.5)*(.86+.28*g.random());ab=abre*np.sin(a)+.10*(g.random()-.5);ca=.42*np.cos(a)+fz*.6;fr=.14*np.cos(a);fa=g.random()*6;on=onda*(1+.5*g.random());d=[]
            for t in np.linspace(0,1,8):d.append(p0+A(ab*t+vento*t*t+on*np.sin(fa+t*freq)*t**.55,-c*t**1.08,ca*np.sin(np.pi*min(1,t*.8))+fr*t+.5*on*np.cos(fa+t*freq*.85)*t))
            L.append(mecha(d,r*(.85+.35*g.random()),chato,seg,6,g.random(),up=(0,0,1),torce=1.4*(g.random()-.5)))
    for s in(1,-1):
        for k in range(bigode):y=7.27-.03*k;L.append(mecha([(s*.05,y+.03*k,1.80),(s*.27,y-.02,1.85-.03*k),(s*(.47+.03*k),y-.2-.05*k,1.70),(s*(.56+.05*k),y-.62-.14*k,1.58),(s*(.47+.12*k)+.08,y-1.05-.2*k,1.72),(s*(.62+.12*k)+.14,y-1.4-.2*k,1.7)],.10,.75,11,5,g.random()))
    V,F,q,K=junta(L);cz=ss(6.95-V[:,1],0,2.3);P.append(Peca(V,F,'barba',pesos_cadeia(len(V),H,['mandibula','barba1','barba2','barba3'],cz),q,dens,'barba',flex=.35*cz**2,R=K))
    a=np.linspace(-1.28,1.28,17);v=np.linspace(0,1,9);m=max(c[1] for c in camadas);G_=np.zeros((9,17,3))
    for i,t in enumerate(v):
        for j,x in enumerate(a):G_[i,j]=linha_mand(x)+A(.2*np.sin(x)*t+vento*t*t,-m*.72*(1-.45*abs(x/1.28)**1.5)*t,(.36*np.cos(x))*np.sin(np.pi*min(1,t*.85))-.12)
        G_[i,:,0]*=(1-.45*t**2)
    V,F,q,K=G(G_);cz=ss(6.95-V[:,1],0,2.3);P.append(Peca(V,F[:,::-1],'barba',pesos_cadeia(len(V),H,['mandibula','barba1','barba2','barba3'],cz),np.c_[q[:,0]*6,q[:,1],np.full(len(V),.5),np.full(len(V),.2)],.6,'barba',flex=.35*cz**2,R={**K,'N':-K['N']}))
def juba(H,P,g,n,fluxo,r=.24,linha=lambda V:(V[:,1]>7.35)&(V[:,2]<1.15-.9*ss(8.95-V[:,1],0,1.3)),mat='cabelo',dens=1.1,seg=12,chato=.45,ossos='cab',flex=.4):  # mechas nascidas no couro cabeludo; fluxo(p,n,t,rnd)->deslocamento
    V=H.V;N=H.corpo('x').normais();c=np.where(linha(V)&(np.abs(V[:,0])<1.4)&(V[:,1]>7))[0];esc=[c[g.integers(len(c))]];d=np.linalg.norm(V[c]-V[esc[0]],axis=1)
    for _ in range(n-1):i=np.argmax(d*(.8+.4*g.random(len(d))));esc.append(c[i]);d=np.minimum(d,np.linalg.norm(V[c]-V[c[i]],axis=1))
    L=[];Wl=[]
    for i in esc:
        p,nn=V[i],N[i];rn=g.random(6);pts=[p-nn*.06+fluxo(p,nn,t,rn) for t in np.linspace(0,1,7)];m=mecha(pts,r*(.75+.5*rn[0]),chato,seg,6,rn[1],up=tuple(nn+A(0,.001,.01)),torce=1.2*(rn[2]-.5));L.append(m);tt=m[2][:,1];l='L' if p[0]>0 else 'R';Wl.append(pesos_cadeia(len(tt),H,['cabeca',ossos+l,ossos+l+'2'],tt))
    V_,F,q,K=junta(L);P.append(Peca(V_,F,mat,np.concatenate(Wl),q,dens,'cabelo',flex=flex*q[:,1]**1.6,R=K))
    # touca: o couro cabeludo inteiro coberto por fios curtos, para nunca aparecer pele entre as mechas (v1.60)
    yt=V[np.abs(V[:,0])<.5][:,1].max();ab=yt-V[:,1];m_=(np.abs(V[:,0])<1.5)&(ab<2.1)&(V[:,2]<1.12-.35*ss(ab,.15,.6)-.95*ss(ab,.6,1.5));Fb=H.corpo('x').F;fc=Fb[m_[Fb].all(1)]
    if len(fc):
        us=np.unique(fc);re_=np.full(len(V),-1);re_[us]=np.arange(len(us));p=V[us];nn=N[us];an=np.arctan2(p[:,0],p[:,2]-.1);qt=np.c_[(an*7)%1,np.clip((9.4-p[:,1])/2.2,0,1)*.6,np.floor(an*7)*.137%1,np.full(len(us),.12)]
        Pc=Peca(p+nn*(.055+.05*np.sin(an*21+p[:,1]*3))[:,None],re_[fc],mat,H.peso(len(us),'cabeca'),qt,.9,'touca');P.append(Pc)
def fios(c,cor,n=4.5):
    q=c['A'];b=np.abs(2*q[:,0]-1);fio=ss(fbm(np.c_[b*n+q[:,2]*50,q[:,1]*2.2,q[:,2]*31],3),.28,.72);fino=ruido(np.c_[b*n*3+q[:,2]*90,q[:,1]*3,q[:,2]*17]);return cor*((.30+1.05*fio)*(.8+.4*fino))[:,None],.42*q[:,3]*(fio+.3*fino),fio
def garras(H,P,g,mat='garra',comp=.42,r=.095,curvo=.5):  # unhas em garra nas pontas dos dedos
    L=[];Wl=[]
    for l in 'LR':
        for i in range(1,6):
            a=H.h[f'd{i}3{l}'][1];b=H.pontas[f'd{i}{l}'];d=norma((b-a)[None])[0];pal=norma(np.cross(H.h['d51'+l][1]-H.h['d21'+l][1],d)[None])[0];pal=pal if pal@(H.h['d13'+l][1]-H.h['mao'+l][1])>0 else -pal
            k=.7 if i in(1,5) else 1;m=tubo(curva([b-d*.16-pal*.05,b+d*.12*k,b+d*(comp*.62)*k+pal*.06*curvo,b+d*comp*k+pal*.28*curvo],7),np.array([.9,1,.92,.75,.52,.27,.02])*r*k,np.array([.9,1,.9,.72,.5,.25,.02])*r*k*.8,7);L.append(m);Wl.append(H.peso(len(m[0]),f'd{i}3{l}'))
    V,F,q,K=junta(L);P.append(Peca(V,F,mat,np.concatenate(Wl),q,1.2,'garra',R=K))
def cenario(H,P,K):
    def cen(L,mat,grupo,dens,k=None):
        k=k or 1/K;V,F,q,R=junta(L) if isinstance(L,list) else L;P.append(Peca(V*k,F,mat,pes(len(V),0),q,dens,grupo,grupo=grupo,R={**R,'ab':R['ab']*k}))
    return cen
def rosto_pintado(H,Pn,R_,Pp,N,cor,h,emi,forca=1.1,dirv=(0,-.42,.9),y=(6.75,7.0),z=(.55,.95),det=.026,misto=.5,tinta=0,base_=None):
    rosto=ss(Pp[:,1],*y)*ss(Pp[:,2],*z);i=np.where(rosto>.01)[0]
    if len(i):
        yt=H.V[np.abs(H.V[:,0])<.5][:,1].max();q=R_(Pp[i]);w=(1-.92*ss(Pp[i,1],yt-1.05,yt-.62))*rosto[i]*ss(N[i]@norma(A(*dirv)[None])[0],.02,.34);cf=Pn.ler(q);base=np.median(cf[w>.7],0) if (w>.7).any() else cf.mean(0);
        if tinta:  # v1.63: da pintura fica só o claro-escuro; a cor é a da pele, sem o preto metálico nem o clarão da testa
            lu=cf.mean(1);md=np.median(lu[w>.7]);cl=np.clip((lu/max(md,1e-4))**.55,.62,1.28);bz=base if base_ is None else hexc(base_)*.62;cf=mist(cf,bz*cl[:,None],tinta);base=bz
        cor[i]=mist(cor[i]*(1-misto)+misto*base*forca,cf*forca,w);h[i]=h[i]*(1-.55*w)+1.5*det*w*Pn.ler(q,'det');emi[i]*=1-w
    return cor,h,emi
def olho_brasa(cl,es):
    def f(c):
        ce=c['p'].V[c['p'].V[:,2].argmax()];d=np.linalg.norm(c['P'][:,:2]-ce[:2],axis=1)/.13;return dict(cor=mist(hexc(cl),hexc(es),ss(d,.6,1.3)),h=0*d,rug=.2+0*d,met=1.+0*d,emi=1-.5*ss(d,.5,1.6))
    return f
def dente_osso(c):return dict(cor=np.tile(hexc(0xb9a98a),(len(c['P']),1))*(.6+.5*fbm(c['P']*9,2))[:,None],h=0*c['P'][:,0],rug=.4+0*c['P'][:,0])
def chifre(c):
    v=c['A'][:,1];n=fbm(c['P']*6,3);r=.5+.5*np.sin(v*70+3*n);return dict(cor=mist(hexc(0x241a16),hexc(0x8a7658),ss(v,.1,.95))*(.55+.6*n)[:,None]*.8,h=.025*r*(1-v),rug=.42+.1*n,emi=0*v)
def garra_(c):v=c['A'][:,1];n=fbm(c['P']*9,2);return dict(cor=mist(hexc(0x4a3a2c),hexc(0x0c0a0a),ss(v,.2,.8))*(.6+.6*n)[:,None],h=.01*n,rug=.28+0*n)
def rostos(H,comeco=True):return [H.grupo('helper-l-eye','olho','olhoL',2),H.grupo('helper-r-eye','olho','olhoR',2),H.grupo('helper-upper-teeth','dente','cabeca',.8),H.grupo('helper-lower-teeth','dente','mandibula',.8)]
TOM={'hiperion':(0xffc860,0x6a2410),'tifao':(0x2a3a30,0x120c0c),'encelado':(0x30343a,0x5a1c10),'hecatonquiro':(0x3f6f68,0x5c4a38),'cronos':(0x9a7440,0x2c2436),'equidna':(0x3a7a5c,0x5a2a60)}
def pele_viva(f,nome,H):  # v1.61: poro, ruga, cicatriz e duas cores de sujeira/metal por cima da pele; rosto fosco
    yt=H.V[np.abs(H.V[:,0])<.5][:,1].max();c1,c2=[hexc(x) for x in TOM[nome]]
    def g(c):
        o=f(c);P_=c['P'];cb=ss(P_[:,1],yt-2.7,yt-2.2);n1=fbm(P_*1.1,4,11);n2=fbm(P_*.75,4,23);m1=ss(n1,.50,.66)*(1-.55*cb);m2=ss(n2,.52,.68)*(1-.5*cb);cor=mist(mist(o['cor'],c1*.55,.50*m1),c2*.55,.55*m2)
        por=ruido(P_*23)-.5;ru=crista(P_*A(3.2,7.5,3.2),3,5);ci=1-ss(np.abs(((P_[:,0]*.62+P_[:,1]*.9+.35*np.sin(P_[:,0]*2.1))*.42)%1-.5),.0,.018);ci=ci*ss(fbm(P_*.6,2,31),.52,.6);cor=mist(cor,cor*1.7+.03,.6*ci);ve=ss(ru,.55,.8)
        o=dict(o);o['cor']=cor*(1-.28*(1-ve)*(.5+.5*n1))[:,None]*(1-.35*cb*ss(P_[:,1],yt-1.0,yt-.4))[:,None];o['h']=o['h']+.014*por+.040*(ru-.5)-.05*ci;o['rug']=np.clip(np.maximum(np.asarray(o.get('rug',.5))+0*n1,.46+.14*cb)+.10*(n1-.5),.3,.95);return o
    return g
def fecha(nome,H,P,MATS,chao,K,ao=1.6,extra=None):
    if nome in TOM and 'pele' in MATS:MATS={**MATS,'pele':pele_viva(MATS['pele'],nome,H)}
    if 'barro' in sys.argv:print({p.nome:len(p.F) for p in P},sum(len(p.F) for p in P));barro('b_'+nome+'.jpg',[p for p in P if p.grupo=='corpo'],[((0,6.4,17),(0,5.6,0),42),((8,6.6,13),(0.3,5.8,0),40),((1.2,6.9,8),(0,7.2,.6),32)],600,600)
    if 'assa' in sys.argv:
        pi=piso(nome,chao);M=assar(P,MATS,1024,nome,ao_dist=ao,ao_n=int(os.environ.get('AO','32')));M['img'].update(pi);exporta(nome,M,H.ossos(),P,dict(pontas={k:v.round(3).tolist() for k,v in H.pontas.items()},**(extra or {})))
IDX=[33,133,159,145,362,263,386,374,1,2,4,5,6,168,98,327,61,291,0,13,14,17,107,336,70,300,105,334,10,109,338,234,454,50,280,205,425,152,136,365,127,356,93,323]
def ombreiras(H,P,mat,n=3,esc=1.,abre=1.75,dens=1.05,bico_=.10):
    o={k:v[1] for k,v in H.h.items()}
    for l,s in(('L',1),('R',-1)):
        c=o['braco'+l]+A(-.12*s,.02,.0)
        for i in range(n):
            ph=np.linspace(-abre,abre,19);el0=1.32-.40*i;el=np.linspace(el0-.50,el0+.06,6);r=(1.28+.07*(n-1-i))*esc;D=np.stack([np.cos(el)[:,None]*np.cos(ph)[None],np.sin(el)[:,None]+0*ph[None],np.cos(el)[:,None]*np.sin(ph)[None]],-1)*A(1,1,1.03);bi=bico_*np.exp(-(ph/.35)**2)
            Pq=c+A(s,1,1)*D*(r+bi[None]*(1-np.linspace(0,1,6))[:,None])[...,None]*A(1.04,.92,1);Qq=np.stack(np.meshgrid(np.linspace(0,1,19),np.linspace(0,1,6)),-1)
            if s<0:Pq=Pq[:,::-1];Qq=Qq[:,::-1]
            V,F,q,K=borda(Pq[:,::-1],Qq[:,::-1],.09,.06);kb=np.linspace(.15,.85,n)[i];P.append(Peca(V,F,mat,H.peso(len(V),'clav'+l)*(1-kb)+H.peso(len(V),'braco'+l)*kb,np.c_[q,np.full(len(q),i)],dens,'ombro'+l,R=K))
def pontos_tile(pts,cx,cy,z):return {k:(cx-250/z+x/z,cy-300/z+y/z) for k,(x,y) in pts.items()}
def fendas(Pp,esc,larg,m,warp=.35,s=5):  # rede de fendas; m: máscara 0..1; devolve (centro aceso, borda escura)
    f1,f2,_=celula(Pp*esc+warp*fbm(Pp*2.2,3)[:,None],s);d=f2-f1;return (1-ss(d,larg*.25,larg))*m,(1-ss(d,0,larg*2.2))*m
def pico(s,h=15,r=5.2,ruim=2.2):return penhasco(0,[(r*1.5,-9),(r*1.25,-5),(r*1.05,-1),(r*.98,2.2),(r*.8,5),(r*.84,h*.55),(r*.55,h*.8),(r*.42,h*.93),(r*.05,h)][::-1],18,ruim,s)
def borda_rocha(cen,g,mat,n=32,alt=(.4,1.1),dens=.32,giroz=.25,prof=((10.7,-.03),(11.8,-.6),(12.5,-1.7),(11.8,-3.4),(12.4,-5.5),(9.6,-9)),ruim=1.6,s=3):
    L=[]
    for i in range(n):
        a=2*np.pi*(i+.5*g.random())/n;r=11.2+.6*g.random();al=alt[0]+alt[1]*g.random()**2*(.4 if np.sin(a)<-.4 else 1);L.append(bloco((np.cos(a)*r,al*.3-.6,np.sin(a)*r),(.8+.4*g.random(),al,.75+.4*g.random()),giro(giroz*(g.random()-.5),g.random()*3,giroz*(g.random()-.5)),.13,2,.45,i))
    cen(L,mat,'borda',dens);cen(penhasco(0,list(prof),72,ruim,s),mat,'borda',.2)
def escama_h(u,v,s=1.):  # telhas de escama: devolve altura 0..1 e borda
    r=np.floor(v);x=u+.5*(r%2);fx=x-np.floor(x)-.5;fy=v-r;d=np.hypot(fx*1.05,(fy-.15)*.72);h=np.clip(1-d*1.25,0,1);return h,1-ss(h,.02,.22),_h(np.stack([np.floor(x),r,0*r+3],-1),1)
def cobra(g,comp,r0,nb,mat,grupo,dens,seg=34,lados=10,cristas=11,cabeca=None,ponta=False):  # corpo de serpente em +Y com cabeça própria nos ossos nb (crânio) e nb+1 (mandíbula)
    y=np.linspace(0,comp,seg);v=y/comp;R=r0*((1-v**2.2*.985) if ponta else (1-.52*v**1.2)*(1+.10*np.sin(v*np.pi)));a=np.linspace(0,2*np.pi,lados,endpoint=False);P=np.stack([np.sin(a)[None]*R[:,None],np.repeat(y[:,None],lados,1),np.cos(a)[None]*R[:,None]*.92],-1)
    q=np.stack([np.broadcast_to(a[None]/(2*np.pi),P.shape[:2]),np.broadcast_to(v[:,None],P.shape[:2]),0*P[...,0],np.broadcast_to(R[:,None],P.shape[:2])],-1);L=[G(P,q,True)]
    for i in range(cristas):
        yy=comp*(.06+.90*i/cristas);rr=np.interp(yy,y,R);h=rr*(.75-.25*i/cristas);m=tubo(curva([(0,yy-.15*h,-rr*.75),(0,yy-.05*h,-rr*1.1-h*.35),(0,yy-.55*h,-rr*1.1-h)],4),np.array([.5,.36,.2,.01])*h*.55,np.array([.8,.6,.32,.01])*h*.9,5,(0,1,0));L.append((m[0],m[1],np.c_[m[2][:,0],np.full(len(m[0]),yy/comp),2+m[2][:,1],np.full(len(m[0]),rr)],m[3]))
    V,F,q,K=junta(L);W=pes_y(V,(np.arange(nb)+.5)/nb*comp);fim=ss(V[:,1],comp*.955,comp*.995)[:,None];W=W*(1-fim);W[:,nb]+=fim[:,0];Ps=[Peca(V,F,mat,W,q,dens,grupo,grupo=grupo,R=K)]
    if cabeca:Ps+=cabeca(comp,R[-1],nb,grupo)
    return Ps
