# Hades: esqueleto e peças do corpo (armadura, mãos, asas, espada, coroa). Lado esquerdo do herói = +x; o direito é espelho.
import numpy as np
from malha import *
OSSOS=[('raiz',None,(0,1.05,.01)),('coluna','raiz',(0,1.17,.01)),('peito','coluna',(0,1.40,0)),('pescoco','peito',(0,1.72,-.005)),('cabeca','pescoco',(0,1.845,.02)),('palpebra','cabeca',(0,1.944,.144))]
_e=[('ombro','peito',(.06,1.67,-.005)),('braco','ombro',(.225,1.655,-.01)),('antebraco','braco',(.335,1.345,-.015)),('mao','antebraco',(.405,1.075,.025)),('coxa','raiz',(.105,1.03,.01)),('canela','coxa',(.14,.575,.025)),('pe','canela',(.16,.10,-.01)),
    ('asa1','peito',(.10,1.60,-.13)),('asa2','asa1',(.33,1.95,-.20))]
PENAS2=[(.150,1.640,-.185),(.140,1.590,-.200),(.125,1.545,-.212)]   # par de baixo, preso às costas
PENAS=[(.335,1.975,-.196),(.340,1.955,-.210),(.335,1.930,-.224),(.320,1.905,-.238),(.300,1.880,-.252)]
def _n(b,l): return b[:-1]+l+b[-1] if b[-1] in '12' and b.startswith('asa') else b+l
for l,s in (('E',1),('D',-1)):
    for n,p,q in _e: OSSOS.append((_n(n,l),{'peito':'peito','raiz':'raiz'}.get(p) or _n(p,l),(q[0]*s,q[1],q[2])))
    OSSOS+=[('pena%s%d'%(l,i+1),'asa'+l+'2',(q[0]*s,q[1],q[2])) for i,q in enumerate(PENAS)]+[('pena%s%d'%(l,i+6),'asa'+l+'1',(q[0]*s,q[1],q[2])) for i,q in enumerate(PENAS2)]
MAO=np.array([.405,1.075,.025])
OSSOS+=[('dedosE1','maoE',(.415,.972,.030)),('dedosE2','dedosE1',(.405,.925,.035)),('polegarE','maoE',(.400,1.035,.062)),('espada','maoD',(-.379,.985,.030))]
CAB={}   # cadeias do cabelo: nome -> pontos (do couro para a ponta)
for i,x in enumerate((-.135,-.065,0,.065,.135)): CAB['cbT%d'%(i+1)]=[(x*.72,1.86,-.095),(x*1.05,1.64,-.180),(x*1.25,1.36,-.220),(x*1.38,1.07,-.228),(x*1.42,.78,-.215)]
CAB['cbE']=[(.102,1.88,.035),(.125,1.72,.085),(.125,1.54,.150),(.122,1.36,.158),(.125,1.17,.150)]; CAB['cbD']=[(-x,y,z) for x,y,z in CAB['cbE']]
for c,P in CAB.items():
    for j,p in enumerate(P[:-1]): OSSOS.append((c+'_%d'%(j+1),'cabeca' if j==0 else c+'_%d'%j,p))
OSSOS+=[('franjaE','cabeca',(.045,2.03,.115)),('franjaD','cabeca',(-.045,2.03,.115))]
NO={n:i for i,(n,_,_) in enumerate(OSSOS)}; POS={n:np.array(p,float) for n,_,p in OSSOS}
# ---------- troncos e membros ----------
TR=np.array([[1.00,.150,.105,.115,0],[1.06,.156,.108,.116,0],[1.14,.143,.100,.100,0],[1.22,.127,.095,.088,.003],[1.30,.133,.104,.092,.004],[1.38,.150,.118,.104,.004],[1.46,.168,.130,.116,.002],[1.54,.178,.132,.124,0],[1.61,.170,.114,.118,-.003],[1.67,.128,.082,.100,-.008],[1.72,.076,.064,.072,-.008],[1.78,.060,.058,.062,0]])
class Tronco:
    n=2.35
    def P(s,y,g,h=0.):
        """y altura; g graus a partir da frente, para a esquerda; h afastamento"""
        w,f,k,z0=np.moveaxis(tab(TR,y),-1,0); r=np.radians(g); sn,cs=np.sin(r),np.cos(r); e=2/s.n; x=w*np.sign(sn)*abs(sn)**e; z=np.where(cs>0,f,k)*np.sign(cs)*abs(cs)**e
        nx=np.sign(sn)*abs(sn)**(2-e)/w; nn=np.sign(cs)*abs(cs)**(2-e)/np.where(cs>0,f,k); l=np.hypot(nx,nn)+1e-9
        return np.stack([x+nx/l*h,np.asarray(y)+0*x,z+z0+nn/l*h],-1)
class Membro:
    def __init__(s,A,B,raios,fr=(0,0,1),prox=None):
        s.A=np.asarray(A,float); s.B=np.asarray(B,float); s.r=np.array(raios,float); s.T=nz(s.B-s.A); fr=np.asarray(fr,float); s.fr=nz(fr-s.T*np.dot(fr,s.T)); s.out=np.cross(s.T,s.fr); s.out*=np.sign(s.out[0]) or 1
    def P(s,t,g,h=0.):
        """t ao longo (0..1, pode passar); g graus: 0 = fora, 90 = frente, 180 = dentro, 270 = trás"""
        t=np.asarray(t,float); r=np.radians(g); T=s.r; ro=np.interp(t,T[:,0],T[:,1]); rf=np.interp(t,T[:,0],T[:,2]); rb=np.interp(t,T[:,0],T[:,3]); ri=np.interp(t,T[:,0],T[:,4]); c,q=np.cos(r),np.sin(r)
        a=np.where(c>0,ro,ri)+h; b=np.where(q>0,rf,rb)+h; e=.92
        return s.A+(s.B-s.A)*t[...,None]+(a*np.sign(c)*abs(c)**e)[...,None]*s.out+(b*np.sign(q)*abs(q)**e)[...,None]*s.fr
E=POS
BRA=Membro(E['bracoE'],E['antebracoE'],[(-.2,.05,.05,.05,.05),(0,.066,.060,.060,.05),(.25,.064,.060,.060,.055),(.5,.054,.056,.054,.052),(.8,.046,.048,.046,.046),(1,.043,.044,.046,.043),(1.2,.043,.044,.046,.043)])
ANT=Membro(E['antebracoE'],E['maoE'],[(-.2,.043,.044,.046,.043),(0,.045,.046,.048,.044),(.22,.052,.048,.050,.046),(.5,.044,.042,.044,.040),(.8,.033,.033,.034,.032),(1,.030,.031,.031,.030),(1.15,.030,.031,.031,.030)])
COX=Membro(E['coxaE'],E['canelaE'],[(-.2,.085,.09,.10,.06),(0,.088,.092,.100,.075),(.25,.084,.092,.092,.08),(.55,.070,.080,.076,.068),(.85,.057,.062,.060,.056),(1,.054,.058,.055,.053),(1.15,.053,.056,.054,.052)])
CAN=Membro(E['canelaE'],E['peE'],[(-.15,.053,.056,.054,.052),(0,.053,.057,.056,.052),(.2,.056,.052,.066,.054),(.38,.054,.048,.068,.052),(.65,.041,.041,.050,.040),(.88,.033,.036,.038,.033),(1.0,.034,.038,.040,.034),(1.12,.034,.038,.042,.034)])
TRO=Tronco()
def casca(M,I,E,arco=0.,exp=1.,abre=0.):
    """placa que segue o membro: curvas de cima (I) e de baixo (E) em (graus, t, h); arco = barriga; abre = boca de sino no fim"""
    I=np.asarray(I,float); E=np.asarray(E,float)
    def S(a,b):
        p=curva(I,a); q=curva(E,a); w=b[...,None]**exp; k=p+(q-p)*w; return M.P(k[...,1],k[...,0],k[...,2]+arco*4*b*(1-b)+abre*b**4)
    return S
# ---------- pesos ----------
def rig(*p):
    """pesos fixos: ('osso',peso)..."""
    return lambda V:{n:np.full(len(V),w) for n,w in p}
def junta(a,b,eixo,larg):
    """mistura de a para b ao longo do eixo (A,B) em torno de B"""
    def f(V): A,B=eixo; T=nz(B-A); t=(V-B)@T; k=sm(-larg,larg,t); return {a:1-k,b:k}
    return f
def cadeia(ns,V,t,ts,larg):
    W={}; k=np.ones(len(V))
    for i,n in enumerate(ns):
        q=sm(ts[i]-larg[i],ts[i]+larg[i],t) if i<len(ts) else np.zeros(len(V)); W[n]=W.get(n,0)+k*(1-q); k=k*q
    return W
def w_tronco(V):
    y=V[:,1]; W=cadeia(['raiz','coluna','peito','pescoco'],V,y,[1.15,1.36,1.72],[.05,.07,.035]); return W
def w_braco(V):   # do ombro ao pulso, tubo de dentro
    t=(V-BRA.A)@BRA.T/np.linalg.norm(BRA.B-BRA.A); u=(V-ANT.A)@ANT.T/np.linalg.norm(ANT.B-ANT.A); a=sm(-.16,.16,u*1.0); o=1-sm(-.22,.12,t); m=sm(.94,1.08,u); return {'ombroE':o*.6,'peito':o*.4*0,'bracoE':(1-a)*(1-o)+o*.4,'antebracoE':a*(1-m),'maoE':m}
def w_perna(V):
    t=(V-COX.A)@COX.T/np.linalg.norm(COX.B-COX.A); u=(V-CAN.A)@CAN.T/np.linalg.norm(CAN.B-CAN.A); a=sm(-.13,.13,u); o=1-sm(-.16,.22,t); m=sm(.93,1.06,u); return {'raiz':o,'coxaE':(1-a)*(1-o),'canelaE':a*(1-m),'peE':m}
def corpo(R):
    """lista de peças; as do lado esquerdo voltam espelhadas"""
    U=[]; L=[]     # U = peças únicas, L = lado esquerdo (espelha)
    p=lambda q,W,lista=L: (lista.append(q.liga(W)),q)[1]
    cT=(0,1.4,0)
    # ===== malha de baixo: tronco, braços, pernas (couro de escamas) =====
    def St(t,k): y=1.00+t*.690; return TRO.P(y,k*360-180,0)
    p(tubo(St,9,12,R,'couro',uv=(1,1),nome='tronco'),w_tronco,U)
    def Sb(t,k): s=t*2.02-.10; b=(s<1)[...,None]; w=sm(.82,1.18,s)[...,None]; return BRA.P(np.minimum(s,1.2),k*360,0)*(1-w)+ANT.P(np.maximum(s-1,-.2),k*360,0)*w
    p(tubo(Sb,12,8,R,'couro2',nome='braço'),w_braco)
    def Sp(t,k): s=t*2.0-.06; w=sm(.84,1.16,s)[...,None]; return COX.P(np.minimum(s,1.15),k*360,.0)*(1-w)+CAN.P(np.maximum(s-1,-.15),k*360,0)*w
    p(tubo(Sp,12,8,R,'couro2',nome='perna'),w_perna)
    # ===== peitoral =====
    def rel(a,b):   # peito em dois volumes, vinco no esterno que desce em ponta
        x=2*a-1; pe=np.exp(-((abs(x)-.40)/.26)**2)*np.exp(-((b-.36)/.30)**2)*.020; v=np.maximum(0,1-abs(x)/.10)*.010*sm(.15,.5,b); s=-np.exp(-((b-.60)/.09)**2)*.006*np.exp(-((abs(x)-.42)/.35)**2); return pe+v+s
    I=[(-72,1.565,.012),(-52,1.655,.010),(-26,1.640,.012),(0,1.600,.016),(26,1.640,.012),(52,1.655,.010),(72,1.565,.012)]
    B=[(-80,1.415,.010),(-55,1.400,.012),(-26,1.375,.016),(0,1.315,.022),(26,1.375,.016),(55,1.400,.012),(80,1.415,.010)]
    p(placa(casca(TRO,I,B),16,9,R,'peito',borda=.011,alto=.005,esp=.010,centro=cT,verso=False,topo=rel,nome='peitoral'),lambda V:{'peito':1-.35*(1-sm(1.33,1.45,V[:,1])),'coluna':.35*(1-sm(1.33,1.45,V[:,1]))},U)
    # gola-peitoral de prata: asas de prata que descem do pescoço até a gema
    for sg in (1,-1):
        P=TRO.P(np.array([1.668,1.655,1.632,1.606,1.588,1.572]),np.array([58,46,33,20,10,1.5])*sg,np.array([.022,.024,.026,.029,.034,.036])); N=nz(P-[0,1.60,-.02]); p(fio(P,N,[.006,.011,.012,.013,.013,.010],.010,R,afina=(1,0)),rig(('peito',1)),U)
        P=TRO.P(np.array([1.632,1.640,1.663]),np.array([33,24,17])*sg,np.array([.026,.028,.024])); p(fio(P,nz(P-[0,1.60,-.02]),.008,.007,R,afina=(0,1)),rig(('peito',1)),U)
        P=TRO.P(np.array([1.606,1.588,1.562]),np.array([20,24,27])*sg,np.array([.029,.030,.031])); p(fio(P,nz(P-[0,1.60,-.02]),.007,.006,R,afina=(0,1)),rig(('peito',1)),U)
    # moldura e gema
    c=TRO.P(np.array(1.520),np.array(0.),np.array(.040)); 
    for sg in (1,-1):
        P=c+np.array([[0,.066,-.004],[.030*sg,.004,-.008],[0,-.070,-.004]]); p(fio(P,(0,0,1),[.007,.0085,.006],.009,R,afina=(0,0)),rig(('peito',1)),U)
        P=c+np.array([[.030*sg,.004,-.010],[.052*sg,.022,-.016],[.060*sg,.050,-.022]]); p(fio(P,(0,0,1),.007,.006,R,afina=(0,1)),rig(('peito',1)),U)
    p(joia(c+[0,-.002,-.004],(.026,0,0),(0,.058,0),(0,.002,.020),R,'gema',nome='gema'),rig(('peito',1)),U)
    # veios de alma em relevo (a cor e o brilho vêm da pintura)
    for sg in (1,-1):
        for Q,w in (([(0,1.335),(9,1.375),(16,1.415),(21,1.455),(30,1.490),(40,1.535)],.0085),([(7,1.365),(18,1.378),(30,1.402),(42,1.408),(50,1.432)],.007),([(17,1.418),(30,1.436),(42,1.452),(53,1.486)],.007),([(12,1.395),(11,1.432),(17,1.470),(14,1.500),(21,1.545),(19,1.590)],.0065),([(30,1.490),(29,1.528),(34,1.560),(31,1.595)],.0055),([(41,1.452),(45,1.425)],.005)):
            q=np.array(Q); q=curva(q,np.linspace(0,1,len(q)*2-1)); P=TRO.P(q[:,1],q[:,0]*sg,.013+rel((q[:,0]*sg/76+1)/2,np.interp(q[:,1],[1.36,1.62],[1,0]))); N=nz(P-np.stack([0*q[:,0],q[:,1],0*q[:,0]],-1)); p(fio(P,N,w,.005,R,'alma',afina=(0,1),nome='alma'),rig(('peito',1)),U)
    # ===== abdome em lâminas, costas =====
    for i in range(4):
        y=1.372-.056*i; h=.013+.001*i; T=[(-86,y+.012,h),(-50,y+.004,h),(-20,y-.010,h+.002),(0,y-.034,h+.006),(20,y-.010,h+.002),(50,y+.004,h),(86,y+.012,h)]; D=[(g,q-.066-(0.012 if g==0 else 0),k+.004) for g,q,k in T]
        p(placa(casca(TRO,T,D,abre=.003),12,3,R,'lame',borda=.0065,alto=.0035,esp=.006,lados=(0,1,1,1),centro=(0,1.25,0),verso=False,nome='lame',fino=True),w_tronco,U)
    I=[(98,1.60,.012),(130,1.665,.014),(160,1.672,.016),(180,1.665,.022),(200,1.672,.016),(230,1.665,.014),(262,1.60,.012)]; D=[(96,1.42,.010),(130,1.39,.012),(160,1.365,.014),(180,1.325,.020),(200,1.365,.014),(230,1.39,.012),(264,1.42,.010)]
    p(placa(casca(TRO,I,D),10,5,R,'costas',borda=.010,esp=.008,centro=cT,verso=False,nome='costas'),rig(('peito',1)),U)
    for i in range(3):
        y=1.375-.066*i; h=.012; T=[(94,y+.01,h),(140,y,h),(180,y-.03,h+.006),(220,y,h),(266,y+.01,h)]; D=[(g,q-.080,k+.004) for g,q,k in T]; p(placa(casca(TRO,T,D),10,2,R,'lame',borda=.007,esp=.006,lados=(0,1,1,1),centro=(0,1.25,0),verso=False,nome='lame',fino=True),w_tronco,U)
    # ===== gola alta =====
    I=[(14,1.690,.020),(40,1.690,.016),(100,1.700,.014),(180,1.715,.016),(260,1.700,.014),(320,1.690,.016),(346,1.690,.020)]; D=[(26,1.792,.030),(48,1.806,.026),(100,1.820,.028),(180,1.835,.034),(260,1.820,.028),(312,1.806,.026),(334,1.792,.030)]
    p(placa(casca(TRO,I,D),12,3,R,'gola',borda=.0085,alto=.004,esp=.006,centro=(0,1.75,0),nome='gola'),lambda V:{'peito':1-.5*sm(1.70,1.80,V[:,1]),'pescoco':.5*sm(1.70,1.80,V[:,1])},U)
    # ===== cinturão, emblema, saiote de placas =====
    I=[(g,1.128+.006*abs(np.cos(np.radians(g))),.018) for g in range(-180,181,30)]; D=[(g,1.082+.004*np.cos(np.radians(g)),.020) for g in range(-180,181,30)]
    p(placa(casca(TRO,I,D,arco=.003),24,2,R,'cinto',borda=.008,alto=.005,esp=.004,lados=(1,0,1,0),centro=(0,1.1,0),verso=False,nome='cinto',fino=True),w_tronco,U)
    c=TRO.P(np.array(1.105),np.array(0.),np.array(.040))
    for d,l,w in (((0,1),.070,.012),((0,-1),.150,.014),((1,.12),.066,.011),((-1,.12),.066,.011),((.8,.8),.034,.007),((-.8,.8),.034,.007),((.75,-.8),.038,.007),((-.75,-.8),.038,.007)):
        d=nz(np.array([d[0],d[1],0.])); C=c+np.outer(np.linspace(0,l,5),d)+np.array([0,0,-.012])*np.linspace(0,1,5)[:,None]**2; p(lamina(C,np.array([.35,1,.72,.36,0])*w,np.array([1.25,1.1,.8,.5,.1])*.013,R,'prata',n=(0,0,1),nome='emblema'),rig(('raiz',.7),('coluna',.3)),U)
    p(joia(c+[0,0,.010],(.009,0,0),(0,.014,0),(0,0,.007),R,'gema'),rig(('raiz',.7),('coluna',.3)),U)
    # placa do ventre em ponta
    def Sv(a,b): x=(a-.5)*2*(1-b**1.25)*.066; y=1.090-b*.185-abs(x)*.12; z=.128+.016*(1-abs(2*a-1))-.012*b; return np.stack([x,y,z],-1)
    p(placa(Sv,6,6,R,'ventre',borda=.007,esp=.006,lados=(0,1,1,1),centro=(0,1.0,0),nome='ventre'),rig(('raiz',1)),U)
    for k,(g0,g1,y0,y1,pt,h,b) in enumerate(((22,74,1.098,.905,.055,.020,.13),(66,128,1.100,.900,.060,.020,.16),(118,172,1.098,.925,.045,.018,.12))):   # três placas de quadril por lado, abertas para fora
        gm=(g0+g1)/2; I=[(g0,y0,h),(gm,y0+.004,h+.004),(g1,y0,h)]; D=[(g0-2,y1+pt,h+.040),(g0+(g1-g0)*.25,y1+pt*.62,h+.052),(gm,y1,h+.066),(g0+(g1-g0)*.75,y1+pt*.62,h+.052),(g1+2,y1+pt,h+.040)]
        p(placa(casca(TRO,I,D,arco=.010),6,3,R,'quadril',borda=.0095,alto=.005,esp=.007,lados=(0,1,1,1),centro=(0,1.0,0),nome='quadril',topo=lambda a,b:.010*np.maximum(0,1-abs(2*a-1)/.35)),(lambda b:(lambda V:{'raiz':1-.55*sm(1.09,.93,V[:,1])*1,'coxaE':.55*sm(1.09,.93,V[:,1])}))(b))
    # pendentes de prata
    c=TRO.P(np.array(1.095),np.array(40.),np.array(.045)); p(lamina(c+np.outer(np.linspace(0,1,5),[.004,-.075,.012]),np.array([.004,.013,.010,.005,0]),np.array([.004,.010,.008,.004,.001]),R,'prata',nome='pendente'),rig(('raiz',.8),('coxaE',.2)))
    p(joia(c+[0,-.012,.010],(.007,0,0),(0,.010,0),(0,0,.005),R,'gema'),rig(('raiz',.8),('coxaE',.2)))
    # ===== ombreiras: três camadas em telhado, pontas para fora, chifre para cima =====
    cO=np.array([.17,1.62,-.01])
    I=[(.100,1.640,.085),(.095,1.722,.062),(.100,1.762,0),(.095,1.730,-.070),(.100,1.655,-.100)]
    D=[(.118,1.470,.158),(.225,1.598,.140),(.340,1.640,.100),(.482,1.790,-.008),(.340,1.645,-.114),(.225,1.606,-.150),(.115,1.490,-.172)]
    p(placa(loft(I,D,arco=(.028,.058,0),reta=.8),12,7,R,'ombro1',borda=.0165,alto=.0075,esp=.010,centro=cO,nome='ombreira1',topo=lambda a,b:.014*np.maximum(0,1-abs(2*a-1)/.13)*sm(.0,.4,b)),rig(('ombroE',.62),('bracoE',.38)))
    I=[(.150,1.590,.120),(.250,1.640,.110),(.315,1.665,0),(.250,1.640,-.125),(.150,1.600,-.135)]; D=[(.170,1.428,.122),(.262,1.508,.112),(.336,1.506,.080),(.452,1.594,-.010),(.336,1.506,-.100),(.262,1.508,-.130),(.170,1.438,-.136)]
    p(placa(loft(I,D,arco=(.022,.016,0),reta=.8),12,4,R,'ombro2',borda=.0145,alto=.006,esp=.009,centro=cO,nome='ombreira2',topo=lambda a,b:.010*np.maximum(0,1-abs(2*a-1)/.14)),rig(('ombroE',.28),('bracoE',.72)))
    I=[(.190,1.500,.095),(.270,1.540,.080),(.318,1.560,-.008),(.270,1.540,-.098),(.190,1.505,-.108)]; D=[(.206,1.366,.084),(.280,1.424,.078),(.340,1.424,.054),(.410,1.462,-.012),(.340,1.424,-.076),(.280,1.424,-.100),(.206,1.372,-.102)]
    p(placa(loft(I,D,arco=(.018,.010,0),reta=.8),12,3,R,'ombro2',borda=.0135,alto=.0055,esp=.008,centro=cO,nome='ombreira3',fino=True,topo=lambda a,b:.008*np.maximum(0,1-abs(2*a-1)/.14)),rig(('bracoE',1)))
    # chifres da ombreira (lâminas curvas, dentro e fora) e friso em Y
    for P,w,e in (([(.170,1.735,.020),(.184,1.812,.026),(.172,1.890,.022),(.124,1.965,.010)],[.036,.030,.018,0],.013),([(.112,1.735,.040),(.108,1.778,.045),(.094,1.818,.042)],[.018,.012,0],.007),([(.235,1.735,-.045),(.250,1.790,-.060),(.250,1.835,-.066)],[.020,.013,0],.008)):
        C=curva(P,np.linspace(0,1,7)); p(lamina(C,np.interp(np.linspace(0,1,7),np.linspace(0,1,len(w)),w),np.linspace(e,.001,7),R,'espinho',n=(.55,.1,.8),nome='chifre'),rig(('ombroE',.62),('bracoE',.38)))
    So=loft([(.100,1.640,.085),(.095,1.722,.062),(.100,1.762,0),(.095,1.730,-.070),(.100,1.655,-.100)],[(.118,1.470,.158),(.225,1.598,.140),(.340,1.640,.100),(.482,1.790,-.008),(.340,1.645,-.114),(.225,1.606,-.150),(.115,1.490,-.172)],arco=(.028,.058,0),reta=.8)
    for ab in ([(.03,.95),(.14,.62),(.24,.40),(.36,.22),(.46,.10)],[(.14,.62),(.22,.66),(.30,.60)],[(.97,.95),(.86,.62),(.76,.40),(.64,.22),(.54,.10)]):
        q=curva(np.array(ab),np.linspace(0,1,7)); P=So(q[:,0],q[:,1]); N=normalS(So,q[:,0],q[:,1]); N=N*np.sign(np.sum(N*(P-cO),-1,keepdims=True)); p(fio(P+N*.001,N,.0095,.008,R,afina=(0,1),nome='friso'),rig(('ombroE',.62),('bracoE',.38)))
    # ===== braçadeira e cotoveleira =====
    I=[(-128,.10,.012),(-70,.02,.014),(-25,-.26,.024),(0,-.44,.034),(25,-.26,.024),(70,.02,.014),(128,.10,.012)]; D=[(-140,.80,.010),(-70,.80,.013),(0,.86,.017),(70,.80,.013),(140,.80,.010)]
    def Sa(a,b,I=np.array(I,float),D=np.array(D,float)): q=curva(I,a)*(1-b[...,None])+curva(D,a)*b[...,None]; g,t,h=q[...,0]-18,q[...,1],q[...,2]; return ANT.P(np.maximum(t,0),g,h+.004*np.sin(np.pi*b))+ANT.T*np.minimum(t,0)[...,None]*.27+ANT.out*(np.minimum(t,0)**2*.16)[...,None]
    p(placa(Sa,12,7,R,'bracal',borda=.010,alto=.005,esp=.007,centro=(.37,1.2,0),nome='braçal',topo=lambda a,b:.009*np.maximum(0,1-abs(2*a-1)/.12)),rig(('antebracoE',1)))
    for t0,t1,h in ((.34,.60,.017),(.60,.86,.016)):
        I=[(-120,t0,h),(-60,t0+.02,h),(0,t0+.10,h+.004),(60,t0+.02,h),(120,t0,h)]; D=[(-124,t1-.06,h+.002),(-60,t1-.02,h+.004),(0,t1+.08,h+.010),(60,t1-.02,h+.004),(124,t1-.06,h+.002)]; 
        p(placa(casca(ANT,[(g-18,a,b) for g,a,b in I],[(g-18,a,b) for g,a,b in D]),10,2,R,'lame',borda=.006,alto=.004,esp=.005,lados=(0,1,1,1),centro=(.37,1.2,0),verso=False,nome='lame',fino=True),rig(('antebracoE',1)))
    # punho em ponta (sai da mão, cobre o giro)
    I=[(-180,.80,.014),(-90,.80,.014),(0,.74,.018),(90,.80,.014),(180,.80,.014)]; D=[(-180,1.02,.018),(-90,1.02,.020),(0,1.12,.024),(90,1.02,.020),(180,1.02,.018)]
    p(placa(casca(ANT,I,D),12,2,R,'cinto',borda=.007,alto=.004,esp=.005,lados=(1,0,1,0),centro=(.40,1.09,.02),nome='punho',fino=True),rig(('antebracoE',.45),('maoE',.55)))
    # cinta de prata no braço
    I=[(-150,.60,.008),(0,.52,.012),(150,.60,.008)]; D=[(-150,.72,.008),(0,.78,.014),(150,.72,.008)]; p(placa(casca(BRA,I,D),10,2,R,'lame',borda=.007,alto=.004,esp=.005,centro=(.28,1.5,0),verso=False,nome='cinta',fino=True),rig(('bracoE',1)))
    # ===== pernas =====
    I=[(20,.10,.012),(55,.06,.015),(90,.02,.020),(125,.06,.015),(160,.10,.012)]; I=[(-70,.62,.010),(10,.60,.013),(90,.54,.016),(170,.60,.012),(230,.62,.010)]; D=[(-70,.86,.010),(10,.88,.012),(90,.92,.014),(170,.88,.012),(230,.86,.010)]
    p(placa(casca(COX,I,D),12,2,R,'lame',borda=.007,alto=.004,esp=.006,centro=(.13,.7,.02),verso=False,nome='coxote',fino=True),rig(('coxaE',1)))
    # joelheira: escudo em ponta para cima, com três asas para baixo
    def Sk(a,b):
        x=2*a-1; g=90-x*82; top=.232*(1-abs(x)**.9)-.062; bot=-.075-.045*(1-abs(x)); y=top+(bot-top)*b; r=.066+.020*(1-abs(x))-.004*b; C=POS['canelaE']; return np.stack([C[0]+np.cos(np.radians(g))*r*1.08,C[1]+y,C[2]+np.sin(np.radians(g))*r*(1.0+.12*(1-abs(x)))+.004],-1)
    p(placa(Sk,10,5,R,'joelho',borda=.011,alto=.0055,esp=.008,centro=(.14,.58,0),nome='joelheira',topo=lambda a,b:.012*np.maximum(0,1-abs(2*a-1)/.30)*np.exp(-((b-.5)/.4)**2)),rig(('coxaE',.42),('canelaE',.58)))
    for i,(t0,ln,h) in enumerate(((.06,.22,.016),(.24,.21,.013))):
        I=[(-10,t0-.02,h),(40,t0+.02,h),(90,t0+.075,h+.006),(140,t0+.02,h),(190,t0-.02,h)]; D=[(-16,t0+ln-.13,h+.012),(20,t0+ln-.06,h+.004),(55,t0+ln-.02,h+.004),(90,t0+ln+.075,h+.012),(125,t0+ln-.02,h+.004),(160,t0+ln-.06,h+.004),(196,t0+ln-.13,h+.012)]
        p(placa(casca(CAN,I,D),10,3,R,'lame',borda=.0085,alto=.005,esp=.006,lados=(0,1,1,1),centro=(.15,.4,0),verso=False,nome='greva-lame',fino=True),rig(('canelaE',1)))
    # greva lisa com vinco e pontas junto ao tornozelo
    I=[(-60,.30,.008),(0,.32,.009),(90,.36,.011),(180,.32,.009),(240,.30,.008)]; D=[(-60,.90,.008),(0,.90,.010),(90,.95,.012),(180,.90,.010),(240,.90,.008)]
    p(placa(casca(CAN,I,D),10,4,R,'greva',borda=.007,alto=.004,esp=.006,lados=(0,1,1,1),centro=(.15,.3,0),verso=False,nome='greva',topo=lambda a,b:.012*np.maximum(0,1-abs(2*a-1)/.20)),rig(('canelaE',1)))
    for sx in (-1,1):   # duas pontas erguidas no tornozelo
        C0=CAN.P(np.array([.98,.88,.76,.60]),np.array([90-sx*70,90-sx*78,90-sx*84,90-sx*88.]),np.array([.010,.016,.022,.030])); C=curva(C0,np.linspace(0,1,6)); p(lamina(C,np.array([.014,.016,.014,.011,.006,0]),np.linspace(.007,.001,6),R,'espinho',n=(sx*.75,.1,.6),nome='ponta'),rig(('canelaE',.7),('peE',.3)))
        P=CAN.P(np.linspace(.97,.78,5),90-sx*np.linspace(8,64,5),np.linspace(.024,.016,5)); p(fio(P,nz(P-CAN.P(np.linspace(.97,.78,5),0.*np.ones(5),-.03)),.008,.007,R,afina=(0,0)),rig(('canelaE',1)))
    # ===== pés =====
    Q=POS['peE']; ax=nz(np.array([.10,0,1.]))   # direção do pé
    lx=np.array([ax[2],0,-ax[0]]); pc=[(-.062,.045,.040,.034),(-.030,.062,.046,.040),(.030,.080,.045,.042),(.085,.066,.047,.045),(.135,.045,.047,.047),(.175,.033,.040,.040),(.215,.018,.016,.016)]; pc=np.array(pc)
    def Spe(t,k):   # sapato: seção em arco, sola plana
        z=np.interp(t,np.linspace(0,1,7),pc[:,0]); top=np.interp(t,np.linspace(0,1,7),pc[:,1]); wo=np.interp(t,np.linspace(0,1,7),pc[:,2]); wi=np.interp(t,np.linspace(0,1,7),pc[:,3]); g=k*2*np.pi; c=np.cos(g); s_=np.sin(g); x=np.where(c>0,wo,wi)*np.sign(c)*abs(c)**.7; y=np.where(s_>0,top*abs(s_)**1.05,-.0*s_)
        return np.array([Q[0],.012,Q[2]])+ax*z[...,None]+lx*x[...,None]+np.array([0,1.,0])*np.maximum(0,y)[...,None]
    p(tubo(Spe,8,12,R,'couro2',tampa=(1,1),nome='pé'),rig(('peE',1)))
    def sola(a,b): t=b; z=np.interp(t,np.linspace(0,1,7),pc[:,0]*1.06); wo=np.interp(t,np.linspace(0,1,7),pc[:,2])*1.10; wi=np.interp(t,np.linspace(0,1,7),pc[:,3])*1.10; x=np.where(a>.5,(2*a-1)*wo,(2*a-1)*wi); return np.array([Q[0],.016,Q[2]])+ax*z[...,None]+lx*x[...,None]
    p(placa(sola,2,6,R,'escuro',borda=.004,alto=.0,esp=.014,lados=(0,0,0,0),verso=False,centro=(Q[0],-1,0),nome='sola'),rig(('peE',1)))
    for i,(z0,z1,hh) in enumerate(((-.005,.050,.024),(.036,.084,.018),(.072,.118,.014))):   # lames do peito do pé
        def Sl(a,b,z0=z0,z1=z1,hh=hh): x=2*a-1; z=z0+(z1-z0)*b+.026*(1-abs(x))*(b*.8+.2); top=np.interp(z,pc[:,0],pc[:,1])+hh*.55+.006*b; w=np.interp(z,pc[:,0],pc[:,2])+.010; g=x*1.28; return np.array([Q[0],.012,Q[2]])+ax*z[...,None]+lx*(np.sin(g)*w)[...,None]+np.array([0,1.,0])*(np.maximum(0,np.cos(g))**.8*top+.012)[...,None]
        p(placa(Sl,8,2,R,'lame',borda=.0065,alto=.0045,esp=.005,lados=(0,1,1,1),centro=(Q[0],.0,Q[2]+.05),verso=False,nome='pé-lame',fino=True),rig(('peE',1)))
    def Sb2(a,b): x=2*a-1; z=.104+.118*b*(1-.42*abs(x)**2.2)+.010*(1-abs(x))*(1-b); w=(np.interp(z,pc[:,0],pc[:,2])+.008)*(1-.55*b**3); top=np.interp(z,pc[:,0],pc[:,1])*1.02+.010; g=x*1.36; return np.array([Q[0],.010,Q[2]])+ax*z[...,None]+lx*(np.sin(g)*w)[...,None]+np.array([0,1.,0])*(np.maximum(0,np.cos(g))**.75*top+.006)[...,None]
    p(placa(Sb2,8,5,R,'biqueira',borda=.007,alto=.0045,esp=.006,centro=(Q[0],0,Q[2]+.12),verso=False,nome='biqueira',topo=lambda a,b:.007*np.maximum(0,1-abs(2*a-1)/.16)),rig(('peE',1)))
    def Sc(a,b): g=(a*200-190)*np.pi/180; r=.046+.004*b; return np.array([Q[0],0,Q[2]-.012])+lx*(np.cos(g)*r)[...,None]+ax*(np.sin(g)*r*1.25)[...,None]+np.array([0,1.,0])*(.020+.085*b*(1+.35*np.sin(np.pi*a)))[...,None]
    p(placa(Sc,8,3,R,'cinto',borda=.006,alto=.004,esp=.005,centro=(Q[0],.05,Q[2]),verso=False,nome='calcanhar',fino=True),rig(('peE',1)))
    # ===== mãos =====
    U+=[q for q in mao(R,False)]; d=[q.espelha() for q in mao(R,True)]; U+=d
    L+=asa(R); U+=espada(R); U+=coroa(R)
    return U+L+[q.espelha() for q in L]
def mao(R,punho):
    """mão esquerda em coordenadas do modelo; punho=True: fechada no cabo (sai espelhada para a direita)"""
    X=[]; f=nz(np.array([.03,-1.,.06])); t=nz(np.array([0,0,1.])-f*np.dot([0,0,1.],f)); q=np.cross(f,t); q*=-np.sign(q[0]); o=MAO   # f dedos, t polegar, q palma (para dentro)
    G=lambda a,b,c: o+f*np.asarray(a)[...,None]+q*np.asarray(b)[...,None]+t*np.asarray(c)[...,None]
    osso='maoE'
    def Sp(s,k): a=-.012+s*.108; g=k*2*np.pi; w=np.interp(s,[0,.25,.7,1],[.029,.040,.046,.042]); e=np.interp(s,[0,.3,.8,1],[.025,.021,.019,.014]); c,n=np.cos(g),np.sin(g); return G(a,e*np.sign(n)*abs(n)**.75,w*np.sign(c)*abs(c)**.75)
    X.append(tubo(Sp,4,10,R,'couro2',tampa=(0,1),nome='palma').liga(rig((osso,1))))
    def Sd(a,b): x=2*a-1; s=.006+b*(.100+.012*(1-abs(x))); w=np.interp(b,[0,.6,1],[.036,.049,.050]); return G(s,-(.024+.010*(1-x**2)-.004*b),x*w)
    X.append(placa(Sd,6,3,R,'mao',borda=.006,alto=.004,esp=.005,centro=G(np.array(.05),np.array(.0),np.array(0.)),verso=False,nome='dorso',topo=lambda a,b:.007*np.maximum(0,1-abs(2*a-1)/.2)).liga(rig((osso,1))))
    fing=[(.033,.92),(.0115,1.04),(-.0105,1.0),(-.031,.86)]; 
    for i,(tt,l) in enumerate(fing):
        if punho: c=np.array([.088,.036]); fi=np.radians([-68,2,80,150]); ra=[.034,.0325,.032,.027]; J=[np.append(c+r*np.array([np.cos(a),np.sin(a)]),tt) for r,a in zip(ra,fi)]
        else:
            an=np.radians(np.cumsum([16+2*i,30+3*i,26])); J=[np.array([.096-.004*abs(i-1.2),-.002,tt])]; 
            for k,le in enumerate((.050*l,.033*l,.040*l)): J.append(J[-1]+le*np.array([np.cos(an[k]),np.sin(an[k]),.10*(tt/.033)*(1 if k==0 else .3)]))
        for k in range(3):
            A,B=G(*J[k]),G(*J[k+1]); T=nz(B-A); nn=nz(np.cross(np.cross(T,-q if k==0 else nz(np.cross(T,t))*np.sign(np.dot(np.cross(T,t),-q) or 1)),T)); nn=nz(np.cross(t,T)); nn*=1 if np.dot(nn,-q)>0 or k>0 and np.dot(nn,X[-1].dor if hasattr(X[-1],'dor') else -q)>0 else -1; s=np.cross(T,nn); r0,r1=[(.0125,.0105),(.0115,.0095),(.0110,.0)][k]
            os=osso if punho else (['dedosE1','dedosE2','dedosE2'][k])
            if k<2:
                def Sf(u,v,A=A-T*.004,B=B+T*.003,r0=r0,r1=r1,s=s,nn=nn): g=v*2*np.pi; r=(r0*1.12+(r1-r0*1.12)*u); return A+(B-A)*u[...,None]+(s*(np.cos(g)*r)[...,None]+nn*(np.maximum(np.sin(g),-.8)*r*np.where(np.sin(g)>.8,1.28,1))[...,None])
                z=tubo(Sf,2,6,R,'dedo',longe=2,nome='dedo',tampa=(1,0))
            else: C=curva([A-T*.004,A+(B-A)*.5+nn*.003,B-nn*.004],np.linspace(0,1,5)); z=lamina(C,np.array([1.,1.05,.85,.5,.0])*r0,np.array([1.1,1.1,.9,.55,.05])*r0,R,'garra',n=nn,perf=((-1,0),(-.45,.8),(0,1.05),(.45,.8),(1,0)),nome='garra')
            z.dor=nn; X.append(z.liga(rig((os,1))))
    Pq=[(.026,.010,.036),(.062,.036,.050),(.090,.056,.040),(.108,.066,.016)] if punho else [(.026,.010,.036),(.060,.022,.062),(.088,.036,.070),(.122,.052,.070)]
    J=[G(*np.array(v)) for v in Pq]
    for k in range(3):
        A,B=J[k],J[k+1]; T=nz(B-A); nn=nz(t*.8-q*.3-T*np.dot(t*.8-q*.3,T)); s=np.cross(T,nn); r0,r1=[(.0175,.0135),(.0135,.0115),(.012,0)][k]
        if k<2:
            def Sf(u,v,A=A,B=B+T*.003,r0=r0,r1=r1,s=s,nn=nn): g=v*2*np.pi; r=r0+(r1-r0)*u; return A+(B-A)*u[...,None]+s*(np.cos(g)*r)[...,None]+nn*(np.sin(g)*r)[...,None]
            z=tubo(Sf,2,6,R,'dedo',nome='polegar',tampa=(1,0))
        else: z=lamina(curva([A-T*.004,(A+B)/2+nn*.003,B],np.linspace(0,1,5)),np.array([1.,1.05,.85,.5,0])*r0,np.array([1.,1.,.9,.5,.05])*r0,R,'garra',n=nn,perf=((-1,0),(-.45,.8),(0,1.05),(.45,.8),(1,0)),nome='garra')
        X.append(z.liga(rig(((osso if punho else 'polegarE'),1))))
    return X
def asa(R):
    """asa esquerda: braço de osso negro, cinco lâminas longas e o gancho de cima"""
    X=[]; a1,a2=POS['asaE1'],POS['asaE2']
    C=curva([a1+[-.02,-.03,.03],a1+[.04,.10,-.03],a2-[.07,.10,-.01],a2],np.linspace(0,1,8))
    def Sm(t,k): c=curva(C,t); T=nz(curva(C,np.minimum(1,t+.02))-curva(C,np.maximum(0,t-.02))); n=nz(np.cross(T,np.array([0,0,1.]))); r=np.interp(t,[0,.3,.8,1],[.060,.046,.042,.050]); g=k*2*np.pi; return c+n*(np.cos(g)*r)[...,None]+np.array([0,0,1.])*(np.sin(g)*r*.75)[...,None]
    X.append(tubo(Sm,8,8,R,'couro2',tampa=(0,1),nome='asa-braço').liga(junta('asaE1','asaE2',(a1,a2),.05)))
    for i in range(3):   # escamas sobre o osso
        t0=.14+.25*i; P=C; c0=curva(C,np.array([t0]))[0]; c1=curva(C,np.array([min(1,t0+.34)]))[0]; T=nz(c1-c0); n=nz(np.cross(T,[0,0,1.])); X.append(lamina(np.linspace(c0,c1+n*.030,5)+np.array([0,0,-.022]),np.array([.022,.040,.038,.022,0]),np.array([.016,.020,.016,.010,.002]),R,'espinho',n=(0,0,-1),nome='asa-escama').liga(rig(('asaE1',1) if i<2 else ('asaE2',1))))
        X.append(lamina(np.linspace(c0,c1+n*.030,5)+np.array([0,0,.018]),np.array([.022,.040,.038,.022,0]),np.array([.012,.016,.014,.010,.002]),R,'espinho',n=(0,0,1),nome='asa-escama').liga(rig(('asaE1',1) if i<2 else ('asaE2',1))))
    # gancho que sobe e volta para dentro
    H=curva([a2+[-.03,-.05,0],a2+[.035,.05,-.005],a2+[.03,.105,-.005],a2+[-.055,.145,0]],np.linspace(0,1,9)); X.append(lamina(H,np.array([.044,.062,.064,.058,.048,.036,.024,.012,0]),np.linspace(.026,.001,9),R,'pena',n=(0,0,1),nome='gancho').liga(rig(('asaE2',1))))
    pts=[[(0,0),(.20,.03),(.37,-.22),(.455,-.72)],[(0,0),(.17,-.03),(.33,-.35),(.405,-1.02)],[(0,0),(.13,-.08),(.235,-.34),(.255,-.80)],[(0,0),(.09,-.10),(.165,-.31),(.190,-.63)],[(0,0),(.05,-.10),(.105,-.27),(.135,-.50)]]; W=[.088,.098,.086,.074,.060]
    for i,(P,w) in enumerate(zip(pts,W)):
        o=np.array(PENAS[i]); C=o+np.stack([[x for x,_ in P],[y for _,y in P],[0,-.012,-.010,.02]],-1); n=12 if i<2 else 9; s=np.linspace(0,1,n); C=curva(C,s); L=w*np.interp(s,[0,.12,.30,.62,.86,1],[.42,.86,1.,.86,.46,0]); D=np.stack([L*1.0,L*.85],-1)
        for k in (int(n*.36),int(n*.64)): D[k,1]*=1.30; D[k+1,1]*=.74    # entalhes no fio de fora
        X.append(lamina(C,D,.0185*np.interp(s,[0,.5,1],[1.25,1,.12]),R,'pena',n=(.10,0,1),perf=((-1,0),(-.62,.62),(-.12,1),(.52,.55),(1,0)),nome='pena').liga(rig(('penaE%d'%(i+1),1))))
    for i,(P,w) in enumerate((([(0,0),(.17,.05),(.36,-.10),(.52,-.44)],.080),([(0,0),(.14,-.02),(.29,-.22),(.38,-.60)],.072),([(0,0),(.10,-.07),(.19,-.28),(.235,-.58)],.060))):
        o=np.array(PENAS2[i]); n=9; s=np.linspace(0,1,n); C=curva(o+np.stack([[x for x,_ in P],[y for _,y in P],[0,-.02,-.02,.01]],-1),s); L=w*np.interp(s,[0,.12,.30,.62,.86,1],[.40,.84,1.,.84,.45,0]); D=np.stack([L,L*.85],-1); D[4,1]*=1.28; D[5,1]*=.76
        X.append(lamina(C,D,.0165*np.interp(s,[0,.5,1],[1.25,1,.12]),R,'pena',n=(.10,0,1),perf=((-1,0),(-.62,.62),(-.12,1),(1,0)),nome='pena').liga(rig(('penaE%d'%(i+6),1))))
    return X
LAM=1.13   # do centro do punho à ponta
def espada(R):
    """lâmina para +z no osso 'espada' (mão direita); fio no plano dos nós dos dedos (y)"""
    X=[]; o=POS['espada']; Z=np.array([0,0,1.]); Y=np.array([0,1.,0]); W=rig(('espada',1)); P=lambda z,y=0.,x=0.: o+np.stack(np.broadcast_arrays(np.asarray(x,float),np.asarray(y,float),np.asarray(z,float)),-1)
    s=np.array([0,.035,.07,.10,.13,.165,.20,.26,.33,.42,.55,.70,.84,.94,1.]); z=.120+s*(LAM-.120)
    L=np.array([.036,.050,.066,.046,.040,.054,.038,.036,.037,.036,.034,.030,.024,.014,0]); 
    X.append(lamina(P(z),L,np.interp(s,[0,.5,1],[.0105,.0085,.0015]),R,'lamina',n=(1,0,0),larg_dir=(0,1,0),perf=((-1,0),(-.60,.80),(-.24,1.),(-.13,.55),(0,.50),(.13,.55),(.24,1.),(.60,.80),(1,0)),nome='lamina').liga(W))
    # guarda: dois ganchos de prata, coroa de pontas
    for sg in (1,-1):
        C=curva(P(np.array([.085,.092,.115,.060]),np.array([0,.055,.118,.158])*sg),np.linspace(0,1,8)); X.append(lamina(C,np.array([.026,.022,.018,.017,.017,.013,.007,0]),np.array([.020,.018,.015,.013,.011,.008,.005,.001]),R,'prata',n=(1,0,0),nome='guarda').liga(W))
        C=curva(P(np.array([.100,.135,.168]),np.array([.066,.090,.082])*sg),np.linspace(0,1,5)); X.append(lamina(C,np.array([.012,.011,.008,.004,0]),np.linspace(.010,.001,5),R,'prata',n=(1,0,0),nome='guarda').liga(W))
        C=curva(P(np.array([.095,.150,.200]),np.array([.020,.034,.030])*sg),np.linspace(0,1,5)); X.append(lamina(C,np.array([.012,.011,.008,.004,0]),np.linspace(.016,.003,5),R,'prata',n=(1,0,0),nome='guarda').liga(W))
        X.append(joia(o+[sg*.017,0,.100],(0,0,.034),(0,.015,0),(sg*.009,0,0),R,'gema',nome='gema').liga(W))
    def cabo(t,k): g=k*2*np.pi; zz=-.110+t*.200; r=.0145+.0022*np.sin(t*np.pi)+.0012*np.sin(t*60); return o+Z*zz[...,None]+np.array([1.,0,0])*(np.cos(g)*r*.86)[...,None]+Y*(np.sin(g)*r)[...,None]
    X.append(tubo(cabo,10,8,R,'cabo',nome='cabo').liga(W))
    X.append(lamina(P(np.array([-.105,-.125,-.150,-.190])),np.array([.015,.024,.017,0]),np.array([.014,.020,.014,.001]),R,'prata',n=(1,0,0),larg_dir=(0,1,0),nome='pomo').liga(W)); X.append(joia(o+[.012,0,-.130],(0,0,.014),(0,.010,0),(.010,0,0),R,'gema').liga(W)); X.append(joia(o+[-.012,0,-.130],(0,0,.014),(0,.010,0),(-.010,0,0),R,'gema').liga(W))
    return X
CO=dict(c=(0,2.045,.022),rx=.116,rz=.134,tomba=.20)
def coroa(R):
    X=[]; c=np.array(CO['c']); W=rig(('cabeca',1))
    def an(g,h,d=0.): r=np.radians(g); x=np.sin(r)*(CO['rx']+d); z=np.cos(r)*(CO['rz']+d); return c+np.stack([x,h-z*CO['tomba']*(-1)*-1*0+(-.0)*z+z*.16,z],-1)
    def S(a,b): g=a*360-180; return an(g,-.012+.030*b+.012*np.cos(np.radians(g*9))*b-.010*np.cos(np.radians(g*9))*(1-b),.004*np.sin(np.pi*b)+.003*b)
    X.append(placa(S,36,1,R,'prata2',borda=.006,alto=.004,esp=.006,lados=(1,0,1,0),centro=c,nome='coroa',fino=True).liga(W))
    for i in range(9):
        g=i*40.; h=[.158,.125,.108,.100,.092,.092,.100,.108,.125][i]; b=an(np.array([g]),np.array([.004]),np.array([.004]))[0]; d=nz(np.array([np.sin(np.radians(g))*.10,1.,np.cos(np.radians(g))*.10])); n=np.array([np.sin(np.radians(g)),0,np.cos(np.radians(g))]); s=np.array([-.17,-.02,.10,.22,.34,.60,1.]); C=b+np.outer(s*h,d)
        X.append(lamina(C,np.array([0,.012,.0070,.0125,.0100,.0055,0]),np.array([.001,.009,.006,.0100,.0085,.0045,.0005]),R,'prata',n=n,nome='ponta-coroa',longe=3).liga(W))
        # arcos entre as pontas
        g2=g+40; Q=np.array([an(np.array([q]),np.array([y]),np.array([.004]))[0] for q,y in zip(np.linspace(g+3,g2-3,5),[.046,.022,.014,.022,.046])]); X.append(fio(Q,nz(Q-c-[0,.02,0]),.0045,.005,R,afina=(0,0),longe=False).liga(W))
    X.append(joia(an(np.array([0.]),np.array([.006]),np.array([.014]))[0],(.007,0,0),(0,.013,0),(0,.001,.006),R,'gema').liga(W))
    return X
