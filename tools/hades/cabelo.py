# Cabelo do Hades: calota lisa + mechas em fita com ponta, presas às cadeias de mola (CAB). Cabeça e olhos.
import numpy as np, os
from malha import *
from corpo import POS,CAB,rig,CO
A=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rosto.npz'))
C0=np.array([0,1.965,.022])
def raio_cranio(d):
    """raio do couro cabeludo na direção d (elipsoide medido na cabeça)"""
    r=np.array([.092,.128,.128]); q=d/r; return 1/np.sqrt((q*q).sum(-1))
def couro(az,v,h=0.):
    """az graus a partir da frente (para a esquerda); v 0 no topo, 1 na linha do cabelo"""
    az=np.asarray(az,float); v=np.asarray(v,float); az,v=np.broadcast_arrays(az,v); a=((az+180)%360)-180
    fim=np.interp(abs(a),[0,20,45,62,80,95,120,150,180],[46,50,60,82,96,100,122,140,146]); t=np.radians(v*fim); r=np.radians(az); d=np.stack([np.sin(t)*np.sin(r),np.cos(t),np.sin(t)*np.cos(r)],-1); return C0+d*(raio_cranio(d)+h)[...,None]
def cabeca(R):
    X=[]; V=A['V'].astype(float); x,y,z=V.T; r=R['rosto']; fi=np.arctan2(x,z-.030)
    q=Peca(V,A['F'],uvr(r,.5+fi/np.radians(210),(2.10-y)/.42),A['FL'],'rosto'); q.N=A['N'].astype(float)
    def W(V):
        x,y,z=V.T; ax=abs(x); p=sm(1.9585,1.9515,y)*(y>1.9443)*sm(.070,.062,ax)*sm(.012,.019,ax)*(z>.140); n=sm(1.845,1.775,y+.35*np.maximum(0,-z)); m=sm(1.76,1.70,y); return {'palpebra':p,'cabeca':(1-p)*(1-n),'pescoco':(1-p)*n*(1-m),'peito':(1-p)*n*m}
    X.append(q.liga(W))
    for sg in (1,-1):   # olhos
        c=np.array([.0373*sg,1.9452,.1440]); ro=.0213; g=np.radians
        def So(t,k): a=t*1.25; b=k*2*np.pi; return c+ro*np.stack([np.sin(a)*np.cos(b),np.sin(a)*np.sin(b),np.cos(a)+.0*a],-1)
        t,k=np.meshgrid(np.linspace(0,1,6),np.linspace(0,1,13),indexing='ij'); P=So(t,k); i=np.arange(t.size).reshape(t.shape); F=grade(i); o=R['olho']; uv=uvr(o,.5+.5*t*np.cos(k*2*np.pi),.5-.5*t*np.sin(k*2*np.pi)); V=P.reshape(-1,3); F=limpa(V,F); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if n[0][2]>0 else F[:,::-1]
        X.append(Peca(V,F,uv.reshape(-1,2),F[::1],'olho').liga(rig(('cabeca',1))))
    # cílios: faixa escura curta acima do olho
    V=A['cil'].astype(float).copy(); f=A['cilF']; F=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]); e=np.array([.0373,1.9452,.1440]); d=V-e; k=np.linalg.norm(d,axis=1); V=e+d*np.minimum(1.,(.0222+(k-.0222)*.55)/k)[:,None]; V[:,1]+=.0012
    for sg in (1,-1): 
        q=np.unique(np.round(np.arctan2(V[:,2]-e[2],V[:,0]-e[0]),3)); an=np.linspace(q.min()+.05,q.max()-.02,9); s=np.linspace(0,1,9); A0=[]
        for i,a in enumerate(an):   # raiz na borda da pálpebra e ponta curta, mais longa para fora
            w=np.exp(-((np.arctan2(V[:,2]-e[2],V[:,0]-e[0])-a)/.12)**2); r=np.linalg.norm(V-e,axis=1); k0=w*(r<np.quantile(r,.35)); b=(V*k0[:,None]).sum(0)/k0.sum(); u=nz(b-e); A0+=[b,b+(u*.0045+np.array([0,.0028,0]))*(.55+.9*(1-s[i]))]
        P=np.array(A0)*[sg,1,1]; i=np.arange(18).reshape(9,2); G=np.concatenate([grade(i),grade(i)[:,::-1]+18]); X.append(Peca(np.concatenate([P,P+[0,-.0002,0]]),G,uvr(R['cilio'],np.full(36,.5),np.full(36,.5)),np.zeros((0,3),int),'cilio').liga(rig(('palpebra',1))))
    # brinco de prata
    for sg in (1,-1): c=np.array([.092*sg,1.898,.012]); X.append(joia(c,(0,0,.005),(0,.012,0),(.005*sg,0,0),R,'prata',nome='brinco').liga(rig(('cabeca',1))))
    return X
def cadeiaP(nome): return np.array(CAB[nome],float)
def cabelo(R):
    rng=np.random.default_rng(11); X=[]; r=R['cabelo']
    # calota
    def Sc(t,k): return couro(k*360-180,t**.92,.010+.008*np.sin(np.pi*np.minimum(1,t*1.1)))
    q=tubo(Sc,7,16,R,'cabelo',nome='calota'); t,k=np.meshgrid(np.linspace(0,1,8),np.linspace(0,1,17),indexing='ij'); q.UV=uvr(r,(k*3)%1.*.999,t*.45).reshape(-1,2); q.tan=np.zeros_like(q.V); q.tan[:]=[0,-1,0]; q.ref='calota'; X.append(q.liga(rig(('cabeca',1))))
    T5=['cbT%d'%i for i in range(1,6)]
    def peso_tras(V):
        """entre duas cadeias vizinhas; cada uma com 4 ossos; acima da nuca fica na cabeça"""
        W={}; Y=cadeiaP('cbT3')[:,1]; lane=np.stack([np.interp(-V[:,1],-Y,cadeiaP(n)[:,0]) for n in T5],1); k=np.array([np.interp(x,l,np.arange(5)) for x,l in zip(V[:,0],lane)]); i=np.minimum(3,k.astype(int)); f=k-i
        topo=sm(1.80,1.92,V[:,1]); seg=np.interp(-V[:,1],-Y,np.arange(len(Y)))
        for j in range(5):
            wj=np.where(i==j,1-f,0)+np.where(i+1==j,f,0)
            for s in range(4):
                ws=np.clip(1-abs(np.clip(seg-.5,0,3)-s),0,1); W['%s_%d'%(T5[j],s+1)]=wj*ws*(1-topo)
        W['cabeca']=topo; return W
    def peso_lado(n):
        def f(V):
            Y=cadeiaP(n)[:,1]; topo=sm(1.84,1.93,V[:,1]); seg=np.interp(-V[:,1],-Y,np.arange(len(Y))); W={'%s_%d'%(n,s+1):np.clip(1-abs(np.clip(seg-.5,0,3)-s),0,1)*(1-topo) for s in range(4)}; W['cabeca']=topo; return W
        return f
    def mecha(P,L,N,W,n=9,curv=.42,ponta=.35,nome='mecha',raiz=.55,longe=2):
        s=np.linspace(0,1,n)**(1.3 if n>=10 else 1.); C=curva(P,s); Nn=curva(N,s); T=nz(np.gradient(C,axis=0)); Nn=nz(Nn-T*np.sum(Nn*T,-1,keepdims=True)); w=L*np.interp(s,[0,.18,1-ponta,1],[raiz,1,.92,0]); w=w*(1+.10*np.sin(s*9+P[0][0]*90)); B=np.cross(T,Nn)
        V=np.stack([C-B*w[:,None],C+Nn*(w*curv)[:,None],C+B*w[:,None]],1); i=np.arange(n*3).reshape(n,3); F=grade(i); V=V.reshape(-1,3); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if np.sum(fn*Nn[F[:,0]//3])>0 else F[:,::-1]
        u0=rng.uniform(0,.72); u,v=np.broadcast_arrays(s[:,None],np.array([0,.5,1.])[None]); q=Peca(V,limpa(V,F),uvr(r,u0+v*.26,u).reshape(-1,2),limpa(V,grade(i[np.ix_(sub(n,longe),[0,2])]) if longe else np.zeros((0,3),int)),nome); 
        # normal arredondada: segue a mecha, com um pouco do volume da cabeleira
        nn=np.stack([-B*.62+Nn*.8,Nn,B*.62+Nn*.8],1).reshape(-1,3); q.N=nz(nn); q.tan=np.repeat(T,3,axis=0); X.append(q.liga(W)); return q
    # ---- costas: três camadas longas até o quadril
    for cam,(nl,h,esp_,y1,larg) in enumerate(((9,.006,1.16,1.18,.044),(12,.022,1.28,1.04,.038),(10,.042,1.14,1.08,.031))):
        for i in range(nl):
            u=(i+.5)/nl*2-1+rng.uniform(-.05,.05); az=180-u*88; h0=h+rng.uniform(0,.004); fim=y1+rng.uniform(-.09,.16)+.10*abs(u)**2
            K=[couro(az,.10+.10*cam*0+.05*(cam==0),h0+.006),couro(az,.42,h0+.016),couro(az,.78,h0+.018)]; ln=np.clip((u*esp_+1)*2,0,4)
            Y=np.linspace(1.80,fim,4); on=rng.uniform(-1,1); 
            for j,yy in enumerate(Y):
                cx=np.interp(ln,np.arange(5),[np.interp(-yy,-cadeiaP(n)[:,1],cadeiaP(n)[:,0]) for n in T5]); cz=np.interp(-yy,-cadeiaP('cbT3')[:,1],cadeiaP('cbT3')[:,2]); K.append(np.array([cx*(1+.10*j*(cam-.6)*.5)+.016*np.sin(on*3+j*1.7),yy,cz-h0*.9+.030*(abs(u)**2)*(1-j*.15)]))
            K=np.array(K); N=np.array([K[0]-C0,K[1]-C0,K[2]-C0]+[[u*.45,.05,-1.]]*4); mecha(K,larg*rng.uniform(.85,1.2),nz(N),peso_tras,n=11 if cam else 10,ponta=.42)
    # ---- mechas da frente, dos dois lados do peito
    for sg,n in ((1,'cbE'),(-1,'cbD')):
        cd=cadeiaP(n)
        for i in range(6):
            o=(i-2.5)/2.5; az=(80+o*17)*sg; K=[couro(az-18*sg,.30,.018),couro(az,.80,.020),cd[0]+[sg*(.006+.010*o),-.02,-.016-.012*o]]
            fim=[1.30,1.17,1.12,1.20,1.27,1.38][i]; 
            for j,yy in enumerate(np.linspace(1.74,fim,4)): K.append(np.array([np.interp(-yy,-cd[:,1],cd[:,0])+sg*(o*.026*(1-j*.14)+.006*np.sin(j*2+i)),yy,np.interp(-yy,-cd[:,1],cd[:,2])+.010*np.cos(i*2.1)+.006*j*(i%2)]))
            K=np.array(K); N=nz(np.array([K[0]-C0,K[1]-C0,[sg*.8,0,.6]]+[[sg*.35,0,1.]]*4)); mecha(K,.0205*rng.uniform(.85,1.2),N,peso_lado(n),n=11,ponta=.45)
        # ---- franja que abre no meio e emoldura o rosto
        Wf=lambda n_: (lambda V:{'cabeca':sm(1.985,2.035,V[:,1]),n_:1-sm(1.985,2.035,V[:,1])}); fr='franja'+('E' if sg>0 else 'D')
        for x0,P1,P2,P3,L in ((.006,(.030,2.072,.166),(.064,2.018,.176),(.083,1.935,.142),.0150),(.012,(.044,2.066,.158),(.078,2.012,.158),(.097,1.905,.112),.0170),(.004,(.020,2.066,.176),(.040,2.012,.190),(.052,1.963,.181),.0085),(.018,(.050,2.074,.150),(.088,2.020,.132),(.105,1.93,.080),.0175),(.010,(.034,2.080,.160),(.070,2.035,.166),(.090,1.965,.140),.0120),(.030,(.066,2.066,.126),(.098,2.000,.098),(.108,1.880,.062),.0165),(.003,(.012,2.070,.178),(.022,2.028,.193),(.026,1.985,.187),.0065)):
            K=np.array([[x0*sg,2.098,.092]]+[[a*sg,b,c] for a,b,c in (P1,P2,P3)]); N=nz(K-(C0+[0,0,-.02])); mecha(K,L,N,Wf(fr),n=9,ponta=.55,raiz=.75)
        # ---- pontas curtas e arrepiadas dos lados e da nuca
        for i in range(8):
            az=(76+i*11)*sg; h=.026; v0=[.62,.84,.70,.92,.58,.80,.66,.88][i]; K=[couro(az-10*sg,v0*.5,h),couro(az,v0,h+.010)]; d=nz(np.array([np.sin(np.radians(az)),0,np.cos(np.radians(az))])); b=K[-1]; ln=[.075,.095,.080][i%3]; K+=[b+d*.026+np.array([0,-ln*.62,0]),b+d*(.060+.012*(i%2))+np.array([0,-ln*1.05,0])]; K=np.array(K); mecha(K,.0185,nz(K-C0),rig(('cabeca',1)),n=7,ponta=.6,longe=3)
    # topo: mechas penteadas para trás por baixo da coroa
    for i in (0,1,6,7):
        az=(i+.5)*45; K=np.array([couro(az,.05,.012),couro(az,.25,.020),couro(az,.5,.022),couro(az,.80,.016)]); mecha(K,.030,nz(K-C0),rig(('cabeca',1)),n=6,ponta=.4,longe=0)
    return X
