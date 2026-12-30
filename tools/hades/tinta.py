# Pintura do atlas do Hades por conta: cor (sRGB), metal / pano / brilho, relevo e aspereza. Sem imagem de fora.
import numpy as np, os
from scipy.ndimage import gaussian_filter as gf, zoom
from PIL import Image, ImageDraw
from malha import curva, sm
T=2048
TAM=dict(rosto=(704,704),cabelo=(512,512),manto_fora=(512,512),manto_dentro=(512,448),couro=(448,480),couro2=(256,480),peito=(512,416),ombro1=(448,256),ombro2=(448,192),bracal=(384,288),costas=(320,288),joelho=(256,288),greva=(288,288),quadril=(256,240),tab=(176,448),tabv=(176,448),saia=(480,256),saia_dentro=(320,160),ventre=(144,240),biqueira=(192,160),mao=(160,176),
  lamina=(1024,176),pena=(512,144),lame=(384,88),gola=(448,96),cinto=(448,64),fita=(64,256),espinho=(192,64),olho=(176,176),cabo=(64,128),dedo=(96,64),garra=(96,64),prata=(512,28),prata2=(512,48),gema=(96,96),alma=(256,32),escuro=(32,32),cilio=(24,24))
def empacota():
    R={};x=y=lin=0
    pra=[]; livre=[(0,0,T,T)]   # guilhotina simples: melhor encaixe pela menor sobra
    for n,(w,h) in sorted(TAM.items(),key=lambda k:(-max(k[1]),-k[1][0]*k[1][1])):
        W,H=w+8,h+8; b=None
        for i,(X,Y,a,c) in enumerate(livre):
            if W<=a and H<=c and (b is None or min(a-W,c-H)<b[0]): b=(min(a-W,c-H),i)
        if b is None: raise SystemExit('atlas cheio em '+n)
        X,Y,a,c=livre.pop(b[1]); R[n]=(X+4,Y+4,w,h)
        if a-W<c-H: livre+=[(X+W,Y,a-W,H),(X,Y+H,a,c-H)]
        else: livre+=[(X+W,Y,a-W,c),(X,Y+H,W,c-H)]
    return R
PX=empacota(); R={n:((x+.5)/T,(y+.5)/T,(w-1)/T,(h-1)/T) for n,(x,y,w,h) in PX.items()}
rng=np.random.default_rng(5)
def fbm(h,w,esc=(4,4),o=4,k=.5):
    a=np.zeros((h,w)); s=0
    for i in range(o):
        n=(max(2,int(esc[0]*2**i)+1),max(2,int(esc[1]*2**i)+1)); q=zoom(rng.random(n),(h/n[0]+.01,w/n[1]+.01),order=3,mode='nearest')[:h,:w]; q=np.pad(q,((0,h-q.shape[0]),(0,w-q.shape[1])),'edge'); a+=q*k**i; s+=k**i
    return a/s
def C(*c): return np.array(c,float)
def lerp(a,b,t): return a+(b-a)*np.asarray(t)[...,None]
class Tela:
    """mapas de um retângulo; a = 0..1 na largura, b = 0..1 de baixo para cima (igual ao parâmetro das placas)"""
    def __init__(s,n): s.n=n; s.w,s.h=TAM[n]; s.a,s.b=np.meshgrid(np.linspace(0,1,s.w),np.linspace(1,0,s.h)); s.cor=np.zeros((s.h,s.w,3)); s.met=np.zeros((s.h,s.w)); s.pano=np.zeros_like(s.met); s.luz=np.zeros_like(s.met); s.alt=np.zeros_like(s.met); s.rug=np.full_like(s.met,.6)
    def tracos(s,L,ss=3):
        """L: [(pontos (a,b), largura0, largura1 em px)] -> máscara 0..1"""
        im=Image.new('L',(s.w*ss,s.h*ss),0); d=ImageDraw.Draw(im)
        for P,w0,w1 in L:
            P=np.array(P,float); n=max(8,len(P)*6); q=curva(P,np.linspace(0,1,n)); q=q*[s.w*ss,-s.h*ss]+[0,s.h*ss]; t=np.gradient(q,axis=0); t/=np.maximum(1e-6,np.linalg.norm(t,axis=1,keepdims=True)); m=np.stack([-t[:,1],t[:,0]],1); w=np.linspace(w0,w1,n)[:,None]*ss/2
            d.polygon([tuple(x) for x in np.concatenate([q+m*w,(q-m*w)[::-1]])],fill=255)
        return np.asarray(im.resize((s.w,s.h),Image.LANCZOS))/255.
ESC,CLA=C(.215,.200,.240),C(.46,.435,.50); PRA,PRS=C(.90,.87,.88),C(.58,.54,.57)
def aco(s,luz=1.,rug=.30,escala=(3,5)):
    n=fbm(s.h,s.w,escala,5); m=fbm(s.h,s.w,(escala[0]*9,escala[1]*2),3); s.cor=lerp(ESC,CLA,np.clip((n-.32)*1.25+.25*(1-s.b)+.12*(m-.5),0,1)*.8*luz); s.met[:]=.96; s.rug=rug+.16*(n-.5)+.12*(m-.5); s.alt+=.10*gf(m,1)
    k=[]   # riscos de uso
    for _ in range(int(s.w*s.h/2600)): p=rng.random(2); d=(rng.random(2)-.5)*[.16,.10]; k.append(([p,p+d*.5+.004,p+d],.9,.3))
    r=s.tracos(k); s.cor=lerp(s.cor,CLA*1.15,r*.30); s.alt-=r*.10
def prata(s,m,alt=1.,sombra=True):
    """põe prata onde m=1, com relevo e sombra em volta"""
    n=fbm(s.h,s.w,(6,8),4); 
    if sombra: o=np.clip(gf(m,3.2)-m*.9,0,1); s.cor*=(1-.62*np.clip(o*1.7,0,1))[...,None]
    s.cor=lerp(s.cor,lerp(PRS,PRA,np.clip(.35+n*.9,0,1)),m); s.met=s.met*(1-m)+m; s.rug=s.rug*(1-m)+m*(.23+.14*(n-.4)); s.alt+=gf(m,.8)*alt; s.pano*=1-m
def grava(s,m,f=.9): s.alt-=gf(m,.7)*f; s.cor*=(1-.62*m)[...,None]
def borda_escura(s,px=10,f=.5): d=np.minimum(np.minimum(s.a*s.w,(1-s.a)*s.w),np.minimum(s.b*s.h,(1-s.b)*s.h)); s.cor*=(1-f*np.exp(-d/px))[...,None]
def espelho(L): return L+[([(1-a,b) for a,b in P],w0,w1) for P,w0,w1 in L]
def espinhos(s,lado,n,c=.10,w=4.5,sem=0,torto=.05):
    """espinhos de prata que nascem do friso (lado b=0, b=1, a=0) e entram na placa"""
    L=[]
    for i in range(n):
        t=(i+.5+.25*np.sin(i*2.4+sem))/n; k=c*(.6+.55*((i*7+sem)%5)/4); d=torto*(1 if t<.5 else -1)*(1 if i%2 else .5)
        L.append(([(t,-.02),(t+d*.3,k*.5),(t+d,k)] if lado=='0' else [(t,1.02),(t+d*.3,1-k*.5),(t+d,1-k)],w,.4))
    return L
# ---------- as peças ----------
def t_placa(n,frisos=(),gravar=(),esp=None,luz=1.,rug=.30):
    s=Tela(n); aco(s,luz,rug); 
    if len(gravar): grava(s,s.tracos(list(gravar)))
    L=list(frisos)
    if esp: 
        for e in esp: L+=espinhos(s,*e)
    if L: prata(s,s.tracos(L),1.3)
    borda_escura(s,7,.55); return s
def escamas(s,nu,nv,base,alto,met,rug,ponta=.55):
    y=s.b*nv; l=np.floor(y); fy=y-l; x=s.a*nu+(l%2)*.5; fx=(x-np.floor(x))*2-1; d=fy-(1-ponta*(1-abs(fx)))*0; e=np.abs(fx)*.72+np.maximum(0,(1-fy)-.35)*1.05*1.0   # escama com ponta para baixo
    h=np.clip(1-e**2.2,0,1); v=fbm(s.h,s.w,(5,5),4); id_=np.sin(np.floor(x)*12.9+l*78.2)*43758.5; id_-=np.floor(id_); s.cor=lerp(base,alto,np.clip(h*.55+.35*fy-.18+.25*(id_-.5)+.35*(v-.5),0,1)); s.met[:]=met; s.rug=rug-.14*h; s.alt+=h*1.3; s.cor*=(.42+.58*sm(.0,.32,h))[...,None]
def t_couro(n,nu,nv): s=Tela(n); escamas(s,nu,nv,C(.13,.12,.155),C(.36,.33,.41),.72,.46); return s
def t_prata(n):
    s=Tela(n); k=fbm(s.h,s.w,(1,9),4); s.cor=lerp(PRS,PRA,np.clip(.50+k*.55,0,1)); s.met[:]=1; s.rug=.20+.18*(k-.4); s.alt=.12*fbm(s.h,s.w,(2,60),3)
    e=np.minimum(s.b,1-s.b); s.cor*=(.70+.30*sm(0,.30,e))[...,None]; return s
def t_gema():
    s=Tela('gema'); x,y=s.a*2-1,s.b*2-1; r=np.hypot(x,y); an=np.arctan2(y,x); f=.5+.5*np.sin(an*8+r*5); s.cor=lerp(C(.42,.0,.03),C(1.,.13,.14),np.clip(1-r*.75+.25*f-.1+.2*(y>0),0,1)); s.cor=lerp(s.cor,C(1.,.62,.55),np.exp(-((x+.22)**2+(y-.3)**2)/.018)*.8); s.rug[:]=.08; s.met[:]=.0; s.luz=np.clip(.55-.35*r+.12*f,0,1); return s
def t_alma(): s=Tela('alma'); e=1-abs(s.b*2-1); s.cor=lerp(C(.02,.52,.42),C(.55,1.,.88),e**1.3); s.luz=.62+.38*e; s.rug[:]=.4; return s
VEIOS=[([(0,1.335),(9,1.375),(16,1.415),(21,1.455),(30,1.490),(40,1.535)],.0085),([(7,1.365),(18,1.378),(30,1.402),(42,1.408),(50,1.432)],.007),([(17,1.418),(30,1.436),(42,1.452),(53,1.486)],.007),([(12,1.395),(11,1.432),(17,1.470),(14,1.500),(21,1.545),(19,1.590)],.0065),([(30,1.490),(29,1.528),(34,1.560),(31,1.595)],.0055),([(41,1.452),(45,1.425)],.005)]
def t_peito():
    s=Tela('peito'); aco(s,.8,.32); top=np.array([(-72,1.565),(-52,1.655),(-26,1.640),(0,1.600),(26,1.640),(52,1.655),(72,1.565)]); bai=np.array([(-80,1.415),(-55,1.400),(-26,1.375),(0,1.315),(26,1.375),(55,1.400),(80,1.415)])
    def ab(g,y): a=(g/76+1)/2; return a,(y-np.interp(g,top[:,0],top[:,1]))/(np.interp(g,bai[:,0],bai[:,1])-np.interp(g,top[:,0],top[:,1]))
    L=[];
    for P,w in VEIOS:
        for sg in (1,-1): L.append(([ab(g*sg,y) for g,y in P],w*1500,w*260))
    g=[([(.5,.02),(.5,.98)],2.,2.)]+espelho([([(.02,.42),(.16,.36),(.30,.46),(.42,.44)],1.6,1.),([(.10,.02),(.17,.20),(.15,.45)],1.6,1.),([(.04,.72),(.20,.70),(.36,.78)],1.4,.8)]); grava(s,s.tracos(g))
    m=s.tracos(L); h=gf(m,9); s.cor=lerp(s.cor,C(.03,.42,.35),np.clip(h*.75,0,.8)); s.cor=lerp(s.cor,C(.05,.86,.68),m); s.met*=1-m*.9; s.luz=np.clip(m*.62+h*.20,0,1); s.alt+=gf(m,1)*.8; prata(s,s.tracos(espinhos(s,'1',9,.09,5,2)+espelho([([(.0,.62),(.05,.60),(.11,.64)],4,.5),([(.0,.25),(.06,.28),(.10,.24)],4,.5)])),1.2); borda_escura(s,8,.5); return s
def t_pena():
    s=Tela('pena'); n=fbm(s.h,s.w,(3,10),5); f=fbm(s.h,s.w,(26,3),3); b=1-s.b   # b = 0 fio de fora, 1 fio de dentro
    s.cor=lerp(ESC*.85,CLA,np.clip((n-.35)*1.1+.3*(f-.5)+.25*(1-abs(b-.5)*2),0,1)*.75); s.met[:]=.95; s.rug=.30+.15*(n-.5)+.16*(f-.5); s.alt=.4*f
    v=sm(.60,.98,b+.05*np.sin(s.a*22)+.10*(f-.5)); s.cor=lerp(s.cor,C(.46,.01,.05),v*.95); q=sm(.86,1.,b+.03*(n-.5)); s.cor=lerp(s.cor,C(1.,.10,.12),q); s.met*=1-.75*v; s.luz=np.clip(.10*v+.62*q,0,1)*sm(0,.12,s.a)
    p=1-sm(.05,.115,b); prata(s,p,.8,False); prata(s,(1-sm(.008,.018,abs(b-.5)))*sm(.03,.2,s.a),.8); L=[]
    for i in range(7): t=.10+i*.125; L.append(([(t,.98),(t+.030,.86),(t+.085,.78)],5,.5))
    prata(s,s.tracos(L),1.); return s
def t_espinho(): s=Tela('espinho'); aco(s,1.15,.28); e=1-abs(s.b*2-1); prata(s,np.maximum(1-sm(.10,.24,e),sm(.62,.95,s.a)),.6); return s
def glifo(k,x,w,b0,b1):
    G=[[[(0,0),(0,1)],[(0,1),(1,.6)],[(1,.6),(0,.4)]],[[(0,0),(.5,1)],[(.5,1),(1,0)],[(.25,.45),(.75,.45)]],[[(0,1),(1,1)],[(.5,1),(.5,0)]],[[(0,0),(0,1)],[(1,0),(1,1)],[(0,.5),(1,.5)]],[[(0,0),(1,1)],[(0,1),(1,0)]],[[(0,0),(1,0)],[(1,0),(.3,.5)],[(.3,.5),(1,1)],[(1,1),(0,1)]],[[(0,0),(.5,.55),],[(1,0),(.5,.55)],[(.5,.55),(.5,1)]],[[(0,0),(0,1)],[(0,1),(1,0)],[(1,0),(1,1)]],[[(.5,0),(0,.5)],[(0,.5),(.5,1)],[(.5,1),(1,.5)],[(1,.5),(.5,0)]]][k%9]
    return [([(x+p[0]*w,b0+p[1]*(b1-b0)),(x+(p[0]+q[0])/2*w,b0+(p[1]+q[1])/2*(b1-b0)),(x+q[0]*w,b0+q[1]*(b1-b0))],3.0,3.0) for p,q in G]
def t_lamina():
    s=Tela('lamina'); n=fbm(s.h,s.w,(3,14),5); f=fbm(s.h,s.w,(40,3),3); e=abs(s.b*2-1); s.cor=lerp(ESC*.7,CLA*.95,np.clip((n-.35)+.35*(f-.5)+.10,0,1)); s.met[:]=1; s.rug=.24+.12*(n-.5)+.10*(f-.5); s.alt=.25*f
    s.cor=lerp(s.cor,PRA*1.02,sm(.60,.72,e)*.9); s.rug-=.08*sm(.6,.7,e); s.cor*=(1-.45*np.exp(-((e-.58)/.05)**2))[...,None]; s.cor=lerp(s.cor,ESC*.35,1-sm(.12,.16,e))
    L=[([(.02,.5),(.3,.5),(.6,.5),(.985,.5)],4.6,1.0)]
    for i in range(6):
        t=.05+i*.075; k=.33-.03*i
        for sg in (1,-1): L+=[([(t,.5),(t+.030,.5+sg*k*.45),(t+.024,.5+sg*k*.72),(t+.068,.5+sg*k)],5.0,.4)]; L+=[([(t+.027,.5+sg*k*.5),(t+.052,.5+sg*k*.52),(t+.075,.5+sg*k*.40)],3.0,.4)]
    m=s.tracos(L); gl=[]
    for i in range(18): gl+=glifo(i*5+3,.115+i*.043,.017,.445,.555)
    g=s.tracos(gl); m=np.maximum(m*np.where((abs(s.b-.5)<.075)&(s.a>.105)&(s.a<.90),.0,1),g); h=gf(m,5); s.cor=lerp(s.cor,C(.40,.0,.03),np.clip(h*1.3,0,.85)); s.cor=lerp(s.cor,C(1.,.16,.14),m); s.met*=1-.8*m; s.luz=np.clip(m+h*.30,0,1); s.pano[:]=.12; s.alt-=gf(m,.8)*.8; return s
def t_cabo(): s=Tela('cabo'); k=(s.b*11+s.a*2)%1; e=np.sin(k*np.pi); s.cor=lerp(C(.10,.02,.04),C(.40,.04,.08),e*.9); s.rug[:]=.62; s.alt=e*1.6; s.met[:]=.1; return s
def t_dedo(): s=Tela('dedo'); aco(s,1.1,.30); prata(s,sm(.80,.86,s.b),1.); s.cor*=(.55+.45*sm(0,.25,s.b))[...,None]; return s
def t_garra(): s=Tela('garra'); aco(s,1.3,.25); prata(s,sm(.18,.75,s.a),.6,False); return s
def t_cabelo():
    s=Tela('cabelo'); f=np.zeros((s.h,s.w)); 
    for k,a in ((18,.5),(46,.8),(110,.7),(200,.45)): q=zoom(rng.random((5,k)),((s.h)/5+.01,s.w/k+.01),order=1,mode='nearest')[:s.h,:s.w]; q=np.pad(q,((0,s.h-q.shape[0]),(0,s.w-q.shape[1])),'edge'); f+=q*a
    f=(f-f.min())/(f.max()-f.min()); t=1-s.b; s.cor=lerp(C(.026,.034,.090),C(.170,.235,.480),np.clip((f-.30)*1.5,0,1)*(.45+.55*sm(.0,.5,t))); s.cor=lerp(s.cor,C(.10,.20,.38),sm(.72,1.,t)*.40); s.rug=.42+.2*(f-.5); s.alt=f*2.; return s
def pregas(s,n,f=1.): q=.5+.5*np.sin(s.a*n*2*np.pi+1.8*np.sin(s.a*7.)+.7*np.sin(s.b*5)); return q*f*(.35+.65*(1-s.b))
def barra(s,w=.022,recorte=True):
    d=np.minimum(s.b*s.h,np.minimum(s.a,1-s.a)*s.w*1.) ; m=(1-sm(w*s.h*.85,w*s.h,d))*(d>1); return m
def t_manto(n,dentro):
    s=Tela(n); k=fbm(s.h,s.w,(3,6),5); f=fbm(s.h,s.w,(70,70),2); p=pregas(s,8); v=np.clip(.30+.45*p+.35*(k-.5),0,1); x=abs(s.a*2-1)
    if dentro: s.cor=lerp(C(.24,.0,.035),C(.80,.035,.10),v)
    else:
        s.cor=lerp(C(.26,.0,.04),C(.82,.04,.11),v); lado=sm(.62,.80,x+.05*np.sin(s.b*9)); s.cor=lerp(s.cor,lerp(C(.055,.035,.065),C(.20,.13,.20),v),lado)
    s.cor*=(1-.25*sm(.75,1.,s.b)*(1 if not dentro else .5))[...,None]; s.cor*=(.92+.16*(f[...,None]-.5)); s.pano[:]=.95; s.rug=.70-.10*v; s.alt=.35*f
    m=barra(s,.020); ouro=lerp(C(.42,.24,.20),C(.88,.62,.54),np.clip(.3+k*.8,0,1)); s.cor=lerp(s.cor,ouro,m); s.met=m*.95; s.pano*=1-m; s.rug=s.rug*(1-m)+.30*m; s.alt+=gf(m,.8)*1.2
    if not dentro:   # grega fina acima da barra e losango nas costas
        L=[]
        for i in range(22):
            a=(i+.5)/22; w=.013
            if x[0,int(a*(s.w-1))]<.93: L+=[([(a-w,.052),(a-w,.076),(a+w*.6,.076)],1.8,1.8),([(a+w*.6,.076),(a+w*.6,.062),(a-w*.2,.062)],1.8,1.8)]
        g=s.tracos(L); s.cor=lerp(s.cor,ouro,g*.8); s.met=np.maximum(s.met,g*.8); s.pano*=1-g*.8
    return s
def t_saia(n,dentro):
    s=Tela(n); k=fbm(s.h,s.w,(3,8),5); f=fbm(s.h,s.w,(50,90),2); v=np.clip(.40+.25*pregas(s,9)+.22*(k-.5),0,1)
    s.cor=lerp(C(.22,.0,.03),C(.66,.03,.085),v) if dentro else lerp(C(.055,.050,.070),C(.215,.195,.255),v); s.cor*=(.92+.16*(f[...,None]-.5)); s.pano[:]=.95 if dentro else .34; s.rug=.68-.12*v; s.alt=.3*f
    m=barra(s,.026); prata(s,m*(0 if dentro else 1),.9,False); return s
def t_tab(n,verm):
    s=Tela(n); k=fbm(s.h,s.w,(8,3),5); f=fbm(s.h,s.w,(90,36),2); v=np.clip(.35+.4*np.sin(s.a*5*np.pi)*.5+.6*(k-.5),0,1); s.cor=lerp(C(.24,.0,.04),C(.68,.03,.10),v) if verm else lerp(C(.050,.046,.066),C(.17,.155,.205),v); s.pano[:]=.95 if verm else .34; s.rug=.66-.1*v; s.alt=.3*f
    d=np.minimum(np.minimum(s.a,1-s.a)*s.w,s.b*s.h); w=9 if verm else 8; m=(1-sm(w*.85,w,d))
    if verm: ouro=lerp(C(.42,.24,.20),C(.88,.62,.54),np.clip(.3+k*.8,0,1)); m=m*(s.b*s.h<16); s.cor=lerp(s.cor,ouro,m); s.met=m*.95; s.pano*=1-m
    else:
        L=[([(.5,.99),(.5,.75),(.5,.40),(.5,.10)],3.,7.),([(.5,.16),(.5,.08),(.5,.0)],16,.5)]+espelho([([(.5,.32),(.40,.40),(.30,.52)],9,.6),([(.5,.26),(.38,.26),(.28,.34)],8,.6),([(.05,.12),(.18,.05),(.30,.09)],8,.6),([(.5,.70),(.44,.76),(.38,.85)],5,.5)]); prata(s,np.maximum(m,s.tracos(L)),1.4)
    return s
def t_fita(): s=Tela('fita'); k=fbm(s.h,s.w,(8,3),4); s.cor=lerp(C(.24,.0,.04),C(.66,.03,.10),np.clip(k*1.1-.05,0,1)); s.pano[:]=.95; s.rug[:]=.62; prata(s,np.maximum(1-sm(4,5,np.minimum(s.a,1-s.a)*s.w),1-sm(.055,.06,s.b)),1.,False); return s
def t_olho():
    s=Tela('olho'); x,y=(s.a*2-1),(s.b*2-1); r=np.hypot(x,y)*71.6; an=np.arctan2(y,x)   # graus a partir da pupila
    n=fbm(s.h,s.w,(10,10),3); s.cor=lerp(C(.84,.83,.86),C(.62,.50,.56),sm(28,66,r)); ir=25.5; ra=np.clip(r/ir,0,1); st=.5+.5*np.sin(an*46+6*n); i=lerp(C(.03,.30,.27),C(.25,1.,.82),np.clip(.25+.75*sm(.25,.80,ra)*(.65+.35*st),0,1)); i=lerp(i,C(.62,1.,.93),np.exp(-((ra-.52)/.16)**2)*.55*st); i=lerp(i,C(.0,.07,.08),sm(.84,.99,ra)); i=lerp(i,C(.0,.02,.02),1-sm(.27,.36,ra)); m=1-sm(ir-1.,ir+1.,r); s.cor=lerp(s.cor,i,m)
    s.cor*=(1-.55*sm(-.02,.22,y)*sm(0,1,1.))[...,None]*1.; s.luz=m*np.clip(sm(.32,.50,ra)*(1-sm(.80,.95,ra))*(.55+.30*st),0,1)*(1-.45*sm(.02,.30,y)); b=np.exp(-((x+.12)**2+(y-.115)**2)/.0022); s.cor=lerp(s.cor,C(1,1,1),np.clip(b*1.3,0,1)); s.luz=np.maximum(s.luz,b*.8); s.rug[:]=.12; return s
def t_rosto(V,N):
    from scipy.interpolate import LinearNDInterpolator as LI, NearestNDInterpolator as NI
    s=Tela('rosto'); k=N[:,2]>-.35; x,y,z=V[k].T; fi=np.arctan2(x,z-.030); f=(s.a-.5)*np.radians(210); yy=2.10-(1-s.b)*.42; q=np.stack([fi,y*6],1); X=LI(q,x)(f,yy*6); X=np.where(np.isnan(X),NI(q,x)(f,yy*6),X); X=np.where(abs(f)>.75,np.sin(f)*gf(np.abs(X/np.where(abs(np.sin(f))<.2,.2,np.sin(f))),14),X); ax=gf(abs(X),1.5); n=fbm(s.h,s.w,(6,6),5); po=rng.random((s.h,s.w))
    frente=np.exp(-(f/1.25)**6); g=lambda cx,cy,rx,ry,p=2: np.exp(-(np.hypot((ax-cx)/rx,(yy-cy)/ry))**p)
    pele=lerp(C(.755,.655,.640),C(.835,.745,.725),np.clip(.35+n*.6,0,1)); pele=lerp(pele,C(.86,.60,.60),.12*g(.052,1.905,.026,.020)+.14*g(0,1.893,.014,.012)); pele=lerp(pele,C(.60,.46,.58),.42*g(.040,1.945,.034,.017)+.20*g(.024,1.950,.012,.014)); pele=lerp(pele,C(.66,.52,.56),.42*sm(1.835,1.785,yy)+.40*sm(.045,.080,ax)*sm(1.925,1.85,yy)*sm(1.80,1.84,yy)); pele=lerp(pele,C(.97,.93,.92),.45*g(0,1.925,.006,.030)+.30*g(0,2.005,.040,.022))
    pele=lerp(pele,C(.52,.36,.40),.45*g(0.013,1.898,.004,.007)+.30*g(0,1.8805,.012,.0028)+.40*g(0,1.8365,.013,.0032)); pele=lerp(pele,C(.30,.26,.36),.55*sm(2.035,2.065,yy)+.5*sm(.082,.10,ax)*sm(1.96,2.0,yy))
    rug=.50+.06*(n-.5)+.03*(po-.5); cor=pele
    # boca
    cx=.0235; t=np.clip(ax/cx,0,1); meio=1.8512+.0010*np.sin(t*np.pi)-.0022*t**2; cima=meio+(.0098+.0012*np.exp(-((ax-.005)/.0035)**2)-.0008*np.exp(-(ax/.0025)**2))*(1-t**1.7)*.72; baixo=meio-.0092*(1-t**2.4)**.8; sv=.0008
    lab=sm(baixo-sv,baixo+sv,yy)*(1-sm(cima-sv,cima+sv,yy))*(ax<cx); L=lerp(C(.62,.45,.45),C(.74,.57,.56),np.clip(.35+.5*(yy<meio)*g(0,1.8445,.012,.004)*1.6+.3*(n-.5),0,1)); L=lerp(L,C(.50,.35,.37),(yy>meio)*.45); cor=lerp(cor,L,lab*.72*frente); rug=rug-.16*lab*(yy<meio); li=np.exp(-((yy-meio)/.0013)**2)*(1-sm(.0215,.0250,ax)); cor=lerp(cor,C(.20,.08,.11),np.clip(li*1.15,0,1)*frente)
    # sobrancelhas: finas, inclinadas para o meio, com fios
    e=np.clip((ax-.0105)/.057,0,1); eixo=1.9563+.0135*np.sin(np.clip(e*1.10,0,1)*np.pi*.56)-.0030*np.maximum(0,e-.75)*3.; gr=.0044*np.interp(e,[0,.10,.55,1],[.70,1.,.88,.10]); fio=.75+.25*np.sin((ax*2400)+(yy-eixo)*2600); so=(1-sm(gr*.72,gr*1.15,abs(yy-eixo)))*(ax>.0095)*(ax<.0685)*sm(.009,.014,ax); cor=lerp(cor,C(.085,.085,.14),np.clip(so*(.72+.35*fio),0,1)*.95*frente)
    # contorno dos olhos: linha de cima grossa que puxa para fora, dobra e linha de baixo leve
    u=np.clip((ax-.0195)/.0415,0,1); sup=1.9432+.0092*np.sin(u**.86*np.pi)**.80+.0026*u; inf=1.9428-.0078*np.sin(u**1.1*np.pi)**.85+.0024*u; dz=(ax>.0165)*(ax<.0665)
    li=np.exp(-(np.maximum(0,yy-sup)/(.0011+.0007*u))**2)*(yy>sup-.004)*sm(.017,.021,ax)*(1-sm(.0625,.0665,ax)); cor=lerp(cor,C(.05,.035,.06),np.clip(li*1.1,0,1)*dz*frente); cor=lerp(cor,C(.34,.22,.26),np.exp(-((yy-inf)/.0009)**2)*.45*dz*frente); cor=lerp(cor,C(.50,.34,.38),np.exp(-((yy-sup-.0052)/.0009)**2)*.60*dz*sm(.02,.03,ax)*(1-sm(.056,.064,ax))*frente)
    g_=1-sm(1.722,1.726,yy+.02*sm(.02,.06,ax)); fr=np.exp(-((yy+.02*sm(.02,.06,ax)-1.727)/.0022)**2); cor=lerp(cor,C(.10,.092,.118),g_); cor=lerp(cor,PRS,fr); s.met=np.maximum(g_*.5,fr*.9)
    s.cor=np.clip(cor,0,1); s.rug=rug; s.pano[:]=.05; s.alt=.10*po+.25*n; return s
def pinta(V,N):
    L=[t_rosto(V,N),t_olho(),t_cabelo(),t_manto('manto_fora',False),t_manto('manto_dentro',True),t_saia('saia',False),t_saia('saia_dentro',True),t_tab('tab',False),t_tab('tabv',True),t_fita(),t_peito(),t_couro('couro',16,20),t_couro('couro2',7,18),t_pena(),t_espinho(),t_lamina(),t_cabo(),t_dedo(),t_garra(),t_prata('prata'),t_prata('prata2'),t_gema(),t_alma()]
    q=[([(.5,.04),(.5,.96)],2.2,2.2)]
    L+= [t_placa('ombro1',espelho([([(.30,.98),(.34,.80),(.44,.62)],7,.6),([(.12,.99),(.20,.84),(.21,.68)],6,.6)]),q+espelho([([(.05,.55),(.22,.50),(.40,.62)],1.6,.9),([(.10,.80),(.28,.74),(.47,.84)],1.6,.9)]),[('1',11,.15,6,1),('0',8,.10,5,3)]),
      t_placa('ombro2',(),q+espelho([([(.04,.40),(.25,.34),(.46,.52)],1.6,.9)]),[('1',13,.24,6,2)]), t_placa('costas',(),q+espelho([([(.05,.3),(.25,.4),(.45,.3)],1.8,1),([(.1,.6),(.3,.7),(.47,.6)],1.8,1)]),[('0',9,.10,5,1)]),
      t_placa('bracal',espelho([([(.5,.62),(.38,.50),(.30,.30)],7,.6),([(.5,.80),(.36,.72),(.22,.60)],6,.6)]),q+espelho([([(.08,.2),(.2,.5),(.18,.9)],1.6,1.),([(.02,.55),(.16,.62),(.34,.95)],1.6,1.)]),[('0',9,.10,5,4),('1',7,.10,5,1)]),
      t_placa('joelho',espelho([([(.5,.70),(.36,.46),(.30,.16)],9,.7),([(.5,.78),(.30,.68),(.10,.52)],8,.7)])+[([(.5,.98),(.5,.5),(.5,.06)],9,2.)],espelho([([(.42,.35),(.40,.20),(.46,.12)],8,3)])), t_placa('greva',[],q+espelho([([(.05,.1),(.22,.4),(.16,.92)],1.8,1.),([(.20,.02),(.36,.30),(.34,.80)],1.6,.8)]),[('0',9,.12,5,2)]),
      t_placa('quadril',espelho([([(.5,.96),(.40,.74),(.24,.60)],8,.6)]),q+espelho([([(.05,.25),(.30,.35),(.46,.75)],1.8,1.)]),[('1',7,.16,6,2)]), t_placa('ventre',espelho([([(.5,.55),(.3,.35),(.12,.12)],7,.6)]),q),
      t_placa('biqueira',[([(.5,.0),(.5,.5),(.5,.98)],4,16)],espelho([([(.05,.3),(.25,.5),(.40,.92)],1.6,1.)])), t_placa('mao',espelho([([(.5,.95),(.36,.7),(.30,.35)],6,.6)]),q), t_placa('lame',(),[([(0,.10),(.5,.10),(1,.10)],1.6,1.6)],[('1',13,.30,5,2)]), t_placa('gola',(),[([(0,.5),(.5,.5),(1,.5)],1.5,1.5)],[('0',15,.32,5,3)]), t_placa('cinto',(),[([(.0,.5),(.5,.5),(1,.5)],2,2)]+[([(i/14,.1),((i+.5)/14,.9),((i+1)/14,.1)],1.8,1.8) for i in range(14)])]
    s=Tela('escuro'); s.cor[:]=C(.10,.09,.12); s.met[:]=.6; s.rug[:]=.6; L.append(s); s=Tela('cilio'); s.cor[:]=C(.03,.025,.045); s.rug[:]=.7; L.append(s)
    cor=np.zeros((T,T,3)); mat=np.zeros((T,T,3)); nrm=np.zeros((T,T,3)); nrm[...,:2]=.5; nrm[...,2]=.6
    for s in L:
        x,y,w,h=PX[s.n]; p=4; ed=lambda a: np.pad(a,((p,p),(p,p))+(((0,0),) if a.ndim==3 else ()),'edge'); H=gf(s.alt,.6); gx=np.gradient(H,axis=1)*1.6; gy=np.gradient(H,axis=0)*1.6; l=np.sqrt(gx*gx+gy*gy+1); sl=(slice(y-p,y+h+p),slice(x-p,x+w+p))
        cor[sl]=ed(np.clip(s.cor,0,1)); mat[sl]=ed(np.clip(np.stack([s.met,s.pano,s.luz],-1),0,1)); nrm[sl]=ed(np.stack([.5-.5*gx/l,.5+.5*gy/l,np.clip(s.rug,.04,1)],-1))
    im=lambda a: Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')); return im(cor),im(mat),im(nrm)
if __name__=='__main__':
    import sys,time; t=time.time(); A=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rosto.npz')); c,m,n=pinta(A['V'].astype(float),A['N'].astype(float)); d=sys.argv[1]; c.save(d+'/cor.png'); m.save(d+'/mat.png'); n.save(d+'/nrm.png'); print(round(time.time()-t,1),'s')
