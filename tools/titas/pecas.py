# Gerador de peças comuns: cascas de armadura, mechas, panos, anéis, coroas, correntes.
from humano import *
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
def raio_de(V,F,O,D,padrao):  # distância do último cruzamento (lado de fora) partindo de O em D
    r=RayMeshIntersector(trimesh.Trimesh(V,F,process=False));l,i,_=r.intersects_location(O,D,multiple_hits=True);d=np.full(len(O),-1.);np.maximum.at(d,i,np.linalg.norm(l-O[i],axis=1));return np.where(d<0,padrao,d)
def tronco(H,xmax=2.5):
    j=[H.nomes.index(n) for n in('raiz','lombar','torax','peito','clavL','clavR','pescoco')];w=H.W[:,j].sum(1);ok=(w[H.F].min(1)>.35)&(np.abs(H.V[H.F][:,:,0]).max(1)<xmax);return H.V,H.F[ok]
def casca(H,th,y0,y1,nv,folga=.08,sigma=1.2,z0=0.,xmax=2.5):  # placa em torno do tronco; y0/y1: curvas por ângulo (baixo, cima)
    v=np.linspace(0,1,nv)[:,None];Y=y0[None]*(1-v)+y1[None]*v;D=np.stack([np.sin(th),0*th,np.cos(th)],-1);O=np.stack([0*Y,Y,0*Y+z0],-1);V,F=tronco(H,xmax);r=raio_de(V,F,O.reshape(-1,3),np.broadcast_to(D[None],O.shape).reshape(-1,3),np.nan).reshape(Y.shape)
    r=np.where(np.isnan(r),np.nanmedian(r),r);r=np.maximum(gaussian_filter(r,sigma),gaussian_filter(r,sigma*.5)-.05);return O+D[None]*(r+folga)[...,None],np.stack([np.broadcast_to(np.linspace(0,1,len(th))[None],Y.shape),np.broadcast_to(v,Y.shape)],-1)
def borda(P,Q,esp=.07,rebordo=.05,fecha=False):  # espessura: contorno arredondado + face interna curta. P (nv,nu,3)
    nv,nu=P.shape[:2];V,F=grade(P,fecha);N=Peca(V,F,None,None).normais().reshape(P.shape)
    linhas=[P[0]-N[0]*esp*1.6,P[0]-N[0]*esp*.3+0*N[0]]+[P[i] for i in range(nv)]+[P[-1]-N[-1]*esp*.3,P[-1]-N[-1]*esp*1.6];ql=[Q[0],Q[0]]+[Q[i] for i in range(nv)]+[Q[-1],Q[-1]]
    R=np.stack(linhas);S=np.stack(ql)
    if not fecha:
        NN=np.concatenate([N[:1],N[:1],N,N[-1:],N[-1:]]);R=np.concatenate([(R[:,:1]-NN[:,:1]*esp*1.4),R,(R[:,-1:]-NN[:,-1:]*esp*1.4)],1);S=np.concatenate([S[:,:1],S,S[:,-1:]],1)
    return G(R,S,fecha)
def anel_membro(H,a,b,v0,v1,nv,nu,perfil,marca,sigma=1.):  # tubo ajustado ao membro (a->b), perfil(v)->folga
    ax=b-a;L=np.linalg.norm(ax);ax/=L;u=norma(np.cross(ax,A(0,0,1))[None])[0];w=np.cross(ax,u);t=np.linspace(0,2*np.pi,nu,endpoint=False);v=np.linspace(v0,v1,nv);D=np.cos(t)[:,None]*u+np.sin(t)[:,None]*w;O=a+ax*(v*L)[:,None]
    Oq=np.repeat(O[:,None],nu,1);Dq=np.repeat(D[None],nv,0);ok=(H.W[:,[H.nomes.index(n) for n in marca]].sum(1)>.4)[H.F].all(1);r=raio_de(H.V,H.F[ok],Oq.reshape(-1,3),Dq.reshape(-1,3),np.nan).reshape(nv,nu);r=np.where(np.isnan(r),np.nanmedian(r),r);r=gaussian_filter(np.maximum(r,np.median(r,1,keepdims=True)*.93),(sigma,1),mode=('nearest','wrap'))
    P=Oq+Dq*(r+perfil((v-v0)/(v1-v0))[:,None])[...,None];Q=np.stack([np.broadcast_to(t[None]/(2*np.pi),r.shape),np.broadcast_to(((v-v0)/(v1-v0))[:,None],r.shape)],-1);return G(P,Q,True,True)
def mecha(P,r,chato=.55,seg=11,lados=6,semente=0,up=(0,0,1),torce=.6):  # mecha de cabelo esculpida: grossa no meio, ponta fina
    C=curva(P,seg);v=np.linspace(0,1,seg);R=r*(.35+.65*ss(v,0,.18))*(1-v**2.4*.97);V,F,Q,K=tubo(C,R,R*chato,lados,up,torce=torce);return V,F,np.c_[Q,np.full(len(V),semente),np.full(len(V),r)],K
def pesos_cadeia(n,H,ossos,t):  # t 0..1 ao longo da cadeia de ossos
    W=np.zeros((n,110));t=np.clip(t,0,1)*(len(ossos)-1);i=np.minimum(t.astype(int),max(0,len(ossos)-2));f=t-i;j=np.array([H.nomes.index(o) for o in ossos]);W[np.arange(n),j[i]]+=1-f
    if len(ossos)>1:W[np.arange(n),j[i+1]]+=f
    return W
def quad(P,u,v,cantos,espelha=True):  # (u,v) em [0,1] -> pixels do quadrilátero (se,sd,id,ie) da pintura
    if espelha:u=1-np.abs(1-np.mod(u,2));v=1-np.abs(1-np.mod(v,2))
    c=np.asarray(cantos,float);return ((1-u)*(1-v))[:,None]*c[0]+(u*(1-v))[:,None]*c[1]+(u*v)[:,None]*c[2]+((1-u)*v)[:,None]*c[3]
class Rosto:  # casa a pintura do rosto com a malha: marcos {indice MediaPipe: px}
    def __init__(s,H,marcos,sup=None):
        vi=np.load(AQ+'lm_vert.npy');k=list(marcos);s.P3=H.Vmh[vi[k]]*H.K+H.chao;s.px=np.array([marcos[i] for i in k],float);s.f=proj(s.P3,s.px,.002)
    def __call__(s,P):return s.f(P)
def tri(P,N,f):  # triplanar de uma função f(u,v)
    w=np.abs(N)**4;w/=w.sum(1,keepdims=True);o=0
    for k,(a,b) in enumerate(((2,1),(0,2),(0,1))):r=f(P[:,a],P[:,b]);o=o+(r*w[:,k:k+1] if r.ndim==2 else r*w[:,k])
    return o

def bloco(c,d,R=None,q=.06,n=3,ruim=.05,s=0):  # pedra lavrada: caixa com quinas gastas; d meia medida
    V=[];F=[];Q=[];k=0;L=[]
    for ax in range(3):
        for sg in (1,-1):
            u,v=np.meshgrid(np.linspace(-1,1,n+1),np.linspace(-1,1,n+1));P=np.zeros((n+1,n+1,3));P[...,ax]=sg;P[...,(ax+1)%3]=u*sg;P[...,(ax+2)%3]=v;L.append(P)
    out=[]
    for P in L:
        p=np.sign(P)*np.abs(P);m=np.sort(np.abs(P),-1)[...,1];p=P*np.asarray(d);p=p*(1-q*(m[...,None]**6));w=(p+np.asarray(c)*0)*1.7+s*7.3;p=p+ruim*(np.stack([fbm(w+k*9.1,2,k) for k in range(3)],-1)-.5)
        if R is not None:p=p@np.asarray(R).T
        v,f,qq,r=G(p+np.asarray(c));out.append((v,f,np.c_[qq,np.full(len(v),s),np.full(len(v),0.)],r))
    return junta(out)
def giro(ax=0,ay=0,az=0):
    c,s=np.cos,np.sin;return np.array([[c(ay),0,s(ay)],[0,1,0],[-s(ay),0,c(ay)]])@np.array([[1,0,0],[0,c(ax),-s(ax)],[0,s(ax),c(ax)]])@np.array([[c(az),-s(az),0],[s(az),c(az),0],[0,0,1]])
def anel(R,larg,alt,a0,a1,n,dentes=0,hd=.0,quebra=0,s=0):  # aro de relógio/engrenagem no plano XY, seção retangular chanfrada
    a=np.linspace(a0,a1,n);g=np.random.default_rng(s);rq=quebra*(fbm(np.c_[a*5,0*a,0*a+s],3)-.4)
    sec=[(-1,.55),(-.94,1),(-.62,1),(-.56,.7),(.56,.7),(.62,1),(.94,1),(1,.55),(1,-.7),(-1,-.7)];P=np.zeros((n,len(sec),3))
    for j,(r,z) in enumerate(sec):
        rr=R+larg*r+(rq if r>0 else -rq*.3)+(hd*(np.sin(a*dentes)>0) if dentes and r>.9 else 0);P[:,j]=np.c_[np.cos(a)*rr,np.sin(a)*rr,np.full(n,alt*z)]
    return G(P,np.stack([np.broadcast_to(np.arange(len(sec))/len(sec),(n,len(sec))),np.broadcast_to(np.linspace(0,1,n)[:,None],(n,len(sec)))],-1),True)
def penhasco(r0,perfil,n,ruim,s=0,quina=.0):  # anel de rocha por baixo da arena: perfil [(raio,y)] em m
    a=np.linspace(0,2*np.pi,n,endpoint=False);P=[]
    for i,(r,y) in enumerate(perfil):
        k=min(1,i/2);w=np.c_[np.cos(a)*3.1,np.sin(a)*3.1,np.full(n,y*.35)];d=ruim*k*(crista(w,3,s)-.5)*2;P.append(np.c_[np.cos(a)*(r+d),y+.35*k*ruim*(fbm(w*1.7,3,s+4)-.5),np.sin(a)*(r+d)])
    return G(np.stack(P),None,True)
