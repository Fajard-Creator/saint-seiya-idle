# Corpo de titã a partir da base MakeHuman (CC0): alvos + músculos esculpidos por saliências com vinco.
from olaria import *;from mh import MH
OSSOS=['raiz','lombar','torax','peito','pescoco','cabeca','mandibula','sobrL','sobrR','palpL','palpR','olhoL','olhoR']+[b+l for l in 'LR' for b in ('clav','braco','ante','torc','mao')]+[f'd{i}{j}{l}' for l in 'LR' for i in range(1,6) for j in range(1,4)]
def mapa(b):
    l=b[-1] if b[-2:] in('.L','.R') else '';n=b[:-2] if l else b
    if n in('root','spine05','pelvis') or 'leg' in n or n[:3]=='toe' or n=='foot':return 'raiz'
    if n in('spine04','spine03'):return 'lombar'
    if n in('spine02','breast'):return 'torax'
    if n=='spine01':return 'peito'
    if n[:4]=='neck':return 'pescoco'
    if n in('jaw','oris05','oris06','oris07') or n[:6]=='tongue' or n=='special04':return 'mandibula'
    if n in('oculi01','oculi02'):return 'sobr'+l
    if n=='orbicularis03':return 'palp'+l
    if n=='eye':return 'olho'+l
    if n in('clavicle','shoulder01'):return 'clav'+l
    if n[:8]=='upperarm':return 'braco'+l
    if n=='lowerarm01':return 'ante'+l
    if n=='lowerarm02':return 'torc'+l
    if n=='wrist' or n[:10]=='metacarpal':return 'mao'+l
    if n[:6]=='finger':return 'd'+n[6]+n[8]+l
    return 'cabeca'
BASE_H={'macrodetails/universal-male-old-maxmuscle-averageweight':.4,'macrodetails/universal-male-young-maxmuscle-averageweight':.6,'macrodetails/proportions/male-old-maxmuscle-averageweight-idealproportions':.7,
 'torso/torso-vshape-incr':.7,'torso/torso-muscle-pectoral-incr':.8,'torso/torso-muscle-dorsi-incr':1,'torso/measure-shoulder-dist-incr':.6,'torso/torso-scale-depth-incr':.5,'neck/measure-neck-circ-incr':1.1,
 '*arms/#-upperarm-muscle-incr':1.,'*arms/#-upperarm-shoulder-muscle-incr':1.,'*arms/#-lowerarm-muscle-incr':1.,'arms/measure-upperarm-circ-incr':.7,'*hands/#-hand-scale-incr':.9,'*hands/#-hand-fingers-diameter-incr':.6}
def saliencias(V,N,lista):  # maior saliência vence: os encontros viram vinco
    d=np.zeros(len(V))
    for c,ax,ra,rb,h,dirn,pw in lista:
        ax=norma(np.array(ax,float)[None])[0];dn=norma(np.array(dirn,float)[None])[0];lat=norma(np.cross(ax,dn)[None])[0];q=V-np.array(c)
        a=q@ax/ra;b=q@lat/rb;g=ss(N@dn,-.15,.45)*ss(1-np.abs(q@norma(np.cross(lat,ax)[None])[0])/(1.6*rb),0,.3);r=a*a+b*b
        d=np.maximum(d,h*np.clip(1-r,0,1)**pw*g)
    return d
def espelha(l):return l+[((-c[0],c[1],c[2]),(-a[0],a[1],a[2]),ra,rb,h,(-n[0],n[1],n[2]),p) for c,a,ra,rb,h,n,p in l]
def musculos(o,k=1.):  # em dm, relativos às juntas
    om,co,pu=o['upperarm01.L'][1],o['lowerarm01.L'][1],o['wrist.L'][1];b=norma((co-om)[None])[0];f=norma((pu-co)[None])[0];s=o['spine01'][1];sx=om[0];y=om[1]
    fr=(0,0,1);tr=(0,0,-1);fora=norma(np.cross(b,(0,0,1))[None])[0];fora=fora if fora[0]>0 else -fora
    L=[((sx*.52,y-.42,1),(1,.12,0),sx*.56,.62,.17,fr,.45),((sx*.52,y-.02,.8),(1,-.25,0),sx*.5,.34,.09,fr,.5),              # peitoral, clavicular
       (tuple(om+b*.55+A(.1,.05,.0)),tuple(b),1.02,.55,.17,(.75,.35,.55),.5),(tuple(om+b*.55),tuple(b),1.02,.55,.17,(.6,.4,-.7),.5),     # deltoide ant/post
       (tuple(om+b*1.55+A(0,0,.3)),tuple(b),.85,.36,.19,(-.1,.1,1),.5),(tuple(om+b*1.35),tuple(b),1.05,.42,.17,tuple(fora*.5+A(0,0,-.9)),.5),   # bíceps, tríceps
       (tuple(co+f*.65),tuple(f),1.05,.4,.14,(.6,.5,.4),.5),(tuple(co+f*.7),tuple(f),1.1,.42,.12,(-.7,-.3,.5),.5),                     # antebraço
       ((.62,y+.42,-.1),(1,-.55,0),.95,.5,.13,(.2,.8,-.3),.5),((1.25,y-1.25,-.2),(-.25,1,0),1.25,.55,.13,(1,.0,-.45),.5)]          # trapézio, dorsal
    for i,(yy,h) in enumerate(((-1.42,.12),(-1.9,.12),(-2.38,.11),(-2.95,.09))):L.append(((.32,y+yy,1),(0,1,0),.27,.31,h,fr,.45))          # abdome
    for i in range(4):L.append(((1.12-.05*i,y-1.0-.36*i,.6),(1,-.55,.1),.46,.17,.1,(.75,0,.65),.45))                                      # serrátil
    L.append(((.95,y-2.75,.7),(.15,1,0),.75,.42,.09,(.7,0,.6),.5))
    return [(c,a,ra,rb,h*k,n,p) for c,a,ra,rb,h,n,p in espelha(L)]
class Humano:
    def __init__(s,alvos,K=3.,chao=(0,0,0),musc=1.,corte=1.4,sub_y=6.35,extra=None,limpa=None):
        m=s.m=MH();m.alvos(alvos);s.o0=m.ossos();s.K=K
        corpo=m.F[m.G=='body'];V=m.V.copy();P=Peca(V,corpo,None,None);N=P.normais()
        if musc:V[m.gv['body']]+=(N*saliencias(V,N,musculos(s.o0,musc))[:,None])[m.gv['body']]*.55
        if extra:V=extra(s,V,N)
        W=m.pesos(mapa,OSSOS);sem=W.sum(1)<=0;W[sem,OSSOS.index('cabeca')]=1;W/=W.sum(1,keepdims=True)
        keep=(V[corpo][:,:,1].min(1)>corte)|((np.abs(V[corpo][:,:,0]).min(1)>2.3)&(V[corpo][:,:,1].min(1)>-3))
        if limpa is not None:keep&=~limpa(V[corpo].mean(1),N[corpo].mean(1))
        F=corpo[keep];T=tris(F);c=V[T].mean(1);reg=(c[:,1]<sub_y)&~((np.abs(c[:,0])>4.45)&(c[:,1]<3.0));s.reg=reg
        ref=np.arange(len(V)).astype(float)
        V2,F2,(W2,)=subdivide(V,T,reg,(W,));  # malha mais fina no tronco e braços
        P=Peca(V2,F2,None,None);N2=P.normais();novo=np.zeros(len(V2),bool);novo[np.unique(F2)]=True
        if musc:d=saliencias(V2,N2,musculos(s.o0,musc))*.45;V2=V2+N2*(d*(V2[:,1]<6.7))[:,None]
        u,inv=np.unique(F2,return_inverse=True);s.vid=u;s.F=inv.reshape(-1,3);s.V=(V2[u]*K+np.array(chao));s.W=W2[u];s.chao=np.array(chao,float);s.Vmh=V
        s.nv0=len(V);o=s.o0;g=lambda n,i=1:o[n][i]*K+s.chao
        h={'raiz':(None,g('spine05')),'lombar':('raiz',g('spine04')),'torax':('lombar',g('spine02')),'peito':('torax',g('spine01')),'pescoco':('peito',g('neck01')),'cabeca':('pescoco',g('head')),'mandibula':('cabeca',g('jaw'))}
        for l in 'LR':
            h['sobr'+l]=('cabeca',g('oculi01.'+l,2));h['palp'+l]=('cabeca',g('eye.'+l));h['olho'+l]=('cabeca',g('eye.'+l));h['clav'+l]=('peito',g('clavicle.'+l));h['braco'+l]=('clav'+l,g('upperarm01.'+l));h['ante'+l]=('braco'+l,g('lowerarm01.'+l));h['torc'+l]=('ante'+l,g('lowerarm02.'+l));h['mao'+l]=('torc'+l,g('wrist.'+l))
            for i in range(1,6):
                for j in range(1,4):h[f'd{i}{j}{l}']=('mao'+l if j==1 else f'd{i}{j-1}{l}',g(f'finger{i}-{j}.{l}'))
        s.h=h;s.nomes=list(OSSOS);s.pontas={f'd{i}{l}':g(f'finger{i}-3.{l}',2) for l in 'LR' for i in range(1,6)}
    def ossos(s,mais=()):  # lista ordenada para o arquivo
        return [(n,-1 if s.h[n][0] is None else s.nomes.index(s.h[n][0]),s.h[n][1]) for n in s.nomes]
    def osso(s,nome,pai,pos):s.nomes.append(nome);s.h[nome]=(pai,np.asarray(pos,float))
    def grupo(s,g,mat,osso,dens=1.,nome=''):
        F=tris(s.m.F[s.m.G==g]);u,i=np.unique(F,return_inverse=True);V=s.m.V[u]*s.K+s.chao;return Peca(V,i.reshape(-1,3),mat,s.peso(len(V),osso),dens=dens,nome=nome or g)
    def peso(s,n,osso):W=np.zeros((n,110));W[:,s.nomes.index(osso) if isinstance(osso,str) else osso]=1;return W
    def herda(s,V,raio=6):  # pesos copiados do corpo mais próximo
        d,i=cKDTree(s.V).query(V,k=raio);w=1/(d+1e-3)**2;w/=w.sum(1,keepdims=True);W=np.zeros((len(V),110));W[:,:s.W.shape[1]]=np.einsum('ij,ijk->ik',w,s.W[i]);return W
    def corpo(s,mat,dens=1.,dens_cab=None):
        W=np.zeros((len(s.V),110));W[:,:s.W.shape[1]]=s.W;return Peca(s.V,s.F,mat,W,dens=dens,nome='corpo')
def barro(arq,pecas,vistas,w=700,h=700,cor=None):
    np.savez(AQ+'tmp_barro.npz',n=len(pecas),**{f'V{i}':p.V for i,p in enumerate(pecas)},**{f'F{i}':p.F for i,p in enumerate(pecas)});json.dump(dict(arq=arq,v=vistas,w=w,h=h),open(AQ+'tmp_barro.json','w'))
    subprocess.run([AQ+'../../garimpo/ias/venv/bin/python',AQ+'barro.py'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
