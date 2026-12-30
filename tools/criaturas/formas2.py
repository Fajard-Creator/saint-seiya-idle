# Bestiário novo da Ascensão: uma espécie por domínio. Mesma oficina de formas.py; E = lado +x, D = lado -x (mao da arma).
from formas import *
def _tira(B, *ns):
    for n in ns: B.j.pop(n, None)
def _pescoco_humano(b, p, c, m=1.): b.cap(p+A(0,.12,0)*m, c+A(0,.02,0)*m, .062*m, .05*m, .03*m)
def _braco_humano(b, o, k, h, m=1.):
    """ombro, cotovelo e mao fechada, sem depender dos nomes das juntas"""
    b.ell(o+A(.01,-.01,0)*m, (.085*m,.09*m,.085*m), .04*m); b.cap(o, k, .062*m, .046*m, .035*m); b.ell(o*.45+k*.55+A(0,0,.024)*m, (.048*m,.09*m,.045*m), .025*m, gira(0,0,-32)); b.cap(k, h, .05*m, .032*m, .03*m); b.ell(k*.7+h*.3, (.054*m,.09*m,.054*m), .025*m, gira(0,0,-28))
    d = (h-k)/np.linalg.norm(h-k); b.ell(h+d*.045*m, (.036*m,.05*m,.046*m), .015*m); [b.cap(h+d*.075*m+A(-.018,-.005,.036-.024*i)*m, h+d*.085*m+A(-.05,-.01,.034-.024*i)*m, .014*m, .012*m, .007*m) for i in range(4)]

# ---------------------------------------------------------------- Hiperion: centauro lanceiro
def _poda_centauro(V, nomes, W):
    hum = np.array([n[:5] in ('cintu','torso','pesco','cabec','ombro','cotov') or n[:3] == 'mao' for n in nomes]); s = ss(V[:,1],1.14,1.26)*ss(V[:,2],.12,.26); W = W.copy(); W[:, ~hum] *= (1-s)[:, None]; W[:, hum] *= ss(V[:,1],1.02,1.2)[:, None]*ss(V[:,2],.1,.3)[:, None]; return W+1e-12
def centauro():
    H = 1.14; B = Bicho('centauro', 2.42, 'centauro', 512, '#ffb43c', qual=(74, 52), dur=3.6, poda=_poda_centauro, raios=dict(ombro=.062, cotov=.05, mao=.05, cintura=.13, torso=.15, pescoco=.06, cabeca=.11, peito=.27)); g = quadru(B,H,1.2,.42,(0,1.9,.6),cauda=[(0,1.03,-.68),(0,.86,-.88),(0,.55,-.98)]); _tira(B,'pescoco','cabeca','mandib'); j = B.junta
    B.par('dF','mF',(.42*.57,.02*H,.6+.05*H)); B.par('dT','mT',(.42*.53,.02*H,-.6-.08*H))
    j('cintura','peito',(0,1.2,.52)); j('torso','cintura',(0,1.5,.56)); j('pescoco','torso',(0,1.86,.56)); j('cabeca','pescoco',(0,1.97,.6)); B.par('ombro','torso',(.225,1.79,.55)); B.par('cotov','ombro',(.4,1.55,.52)); B.par('mao','cotov',(.52,1.33,.62)); c, t, ci = g('cabeca'), g('torso'), g('cintura')
    b = Barro(); fera(B,b,.9,.84,.84,.98,.02,pesc=False); m = 1.12
    for o,k,t_ in (('mFE','mFE','dFE'),('mTE','mTE','dTE')): w, q = g(k), g(t_); b.cap(w+A(0,.02,0), q+A(0,.1,-.05), .046, .038, .03); b.ell(q+A(0,.1,-.05),(.052,.045,.055),.02)
    b.tubo([g('raiz')+A(0,.0,-.1),g('cauda1'),g('cauda2'),g('cauda3')],[.07,.05,.045,.02],.03,3); b.cap(g('peito')+A(0,-.02,.06), ci+A(0,.02,.0), .22, .145, .12); b.ell(ci+A(0,.1,.0),(.15,.17,.115),.07); b.ell(t+A(0,.12,-.0),(.2,.2,.14),.07); b.ell(t+A(.085,.16,.095),(.098,.085,.055),.03); b.ell(t+A(.14,.03,-.05),(.07,.17,.08),.04)
    for i in range(3): b.ell(ci+A(.04,.3-.085*i,.105),(.038,.042,.026),.016)
    b.cap(g('pescoco')+A(.02,-.02,-.01), g('ombroE')+A(-.02,.045,0), .055, .055, .05); _pescoco_humano(b,t+A(0,.2,0),c,1.1); _braco_humano(b,g('ombroE'),g('cotovE'),g('maoE'),m)
    b.ell(c+A(0,.075,-.005),(.08,.098,.095),.02); b.ell(c+A(0,.02,.04),(.052,.055,.055),.02); b.cap(c+A(0,.09,.09),c+A(0,.045,.115),.013,.016,.012); b.cap(c+A(.012,.112,.09),c+A(.062,.115,.06),.018,.013,.01); b.ell(c+A(.033,.082,.092),(.02,.012,.018),.006,op=1); b.tubo([c+A(.075,.07,.0),c+A(.12,.1,-.03)],[.022,.004],.01)
    crina = '#1c0d06,#8a4a20'
    def pinta(Q,N,k,gl,c_,ao):
        x, y, z = np.abs(Q[:,0]), Q[:,1], Q[:,2]; hum = ss(y,1.16,1.34)*ss(z,.2,.32); pl = mix(hexa('#c08a5c'),hexa('#6a3e24'),ss(ruido(Q,6.,3),.38,.7)*.55+.35*ss(-N[:,1],.1,.9)); pl = mix(pl,hexa('#e0ae7c'),ss(c_,.05,.5)*.5)*(.6+.45*ao)[:,None]; k = mix(k,pl,hum); perna = ss(.5-y,0,.25); k = mix(k,hexa('#160c08'),perna*.85)
        d = np.linalg.norm(np.column_stack([x,y,z])-(c+A(.033,.08,.088)),axis=1); m_ = 1-ss(d,.009,.02); cab_ = np.clip(ss(y,c[1]+.115,c[1]+.14)+ss(c[2]-.0-z,0,.03)*(y>c[1]+.02),0,1)*(y>c[1]-.02); k = mix(k,hexa('#2a140a'),cab_*.95); barba = ss(.035-np.abs(y-c[1]+.01)+.03,0,.04)*(z > c[2]+.0)*(y < c[1]+.045); k = mix(k,hexa('#2a140a'),np.clip(barba*.8+.7*(1-ss(d,.018,.03)),0,1))
        sol = np.hypot(Q[:,0]*1.,y-1.63)*(1.); raio = (N[:,2]>.3)*(z>.5)*(y>1.36)*(y<1.9); an = np.arctan2(y-1.63,Q[:,0]); tat = raio*((np.abs(sol-.05)<.008)|((sol>.066)&(sol<.066+.05*np.abs(np.sin(an*6))))); k = mix(k,hexa('#ffdf9a'),tat*.8); return mix(k,hexa('#fff0c0'),m_), np.clip(m_+tat*.75,0,1)
    fx = lambda Q: np.where((Q[:,1]<.62)[:,None],A(0,-1.,-.1),A(0,-.35,-1.))
    B.parte('corpo', b, t_pelo('#3a1c0c','#9c5c2e','#cf9a62',pinta), 2500, 420, rel=r_pelo(.07,120.,.006,fx), amp=.7, vox=.0135)
    k = Barro(); [k.tubo([g(q)+A(0,.09,-.03),g(q)+A(0,.045,.0),g(q)+A(0,-.012,.03)],[.044,.054,.062],.008,3) for q in ('dFE','dTE')]; k.box((0,-.08,0),(1,.082,2),.002,.004,op=1)
    B.parte('cascoF', k, t_liso('#3a2c22','#0c0806','#a08a68'), 200, 60, rel=r_osso(), vox=.0085, lustro=.35)
    # bronze: peitoral do cavalo, ombreira, braceletes e cinto
    v = Barro(); v.ell(g('peito')+A(0,-.16,.14),(.215,.25,.245),.02); v.ell(g('peito')+A(0,-.16,.11),(.2,.28,.24),.004,op=1); v.box(g('peito')+A(0,.1,.2),(.5,.16,.5),.01,.03,op=1); v.box(g('peito')+A(0,-.2,-.12),(.6,.6,.25),.01,.02,op=1); [v.ell(g('peito')+A(.075*i,-.14-.02*i,.37-.03*i),(.024,.024,.018),.006) for i in range(4)]
    B.parte('peitoral', v, t_metal('#6e4c26','#f0c878',pat=.25,extra=lambda Q,N,k,gl,c_,ao: (k, .8*((np.hypot(Q[:,0],Q[:,1]-g('peito')[1]+.16)<.02)*1.))), 520, 150, osso='peito', rel=r_metal(), lustro=1., vox=.012)
    v = Barro(); k_, h_ = g('cotovE'), g('maoE'); v.cap(k_*.74+h_*.26,k_*.08+h_*.92,.066,.047,.02); v.ell(g('ombroE')+A(.02,-.1,0),(.088,.022,.088),.006,gira(0,0,-32)); B.parte('bracel', v, t_metal('#6e4c26','#f0c878',pat=.3), 220, 80, osso='cotovE', rel=r_metal(), lustro=1., vox=.009)
    v = Barro(); v.cap(ci+A(0,.0,0),ci+A(0,.055,0),.178,.168,.012); v.ell(ci+A(0,.02,0),(.15,.3,.13),.008,op=1); v.ell(ci+A(0,.03,.165),(.05,.05,.024),.01); B.parte('cinto', v, t_metal('#5a2c18','#f0c878',pat=.2), 220, 80, osso='cintura', rel=r_metal(), lustro=.8, vox=.012)
    # juba que desce da cabeca ao dorso, barba e cauda
    for i in range(9): a = -1.9+i*.475; B.lamina('cabeca', c+A(.07*math.sin(a),.135-.02*(i%2),-.02-.075*math.cos(a)), (.07*math.sin(a),-.2-.03*(i%2),-.1*math.cos(a)-.02), (math.sin(a),.25,-math.cos(a)), .085, crina, (0,-.05,-.03))
    for i in range(5): B.lamina('cabeca', c+A((i-2)*.022,.16,.05-.03*abs(i-2)), ((i-2)*.03,.07,-.12), ((i-2)*.3,1,.6), .06, crina, (0,-.06,-.06))
    for i in range(7): t_ = i/6; B.lamina('pescoco' if i < 2 else 'torso' if i < 6 else 'peito', (.05*math.sin(i*2.4),1.94-.8*t_,.47-.12*t_), (.05*math.sin(i*2.4),-.04,-.2), (0,1,-.3), .13, crina, (0,-.15,-.02))
    for i in range(6): B.lamina('coluna' if i > 1 else 'peito', (0,1.2-.015*i,.3-.13*i), (.02*(i%2*2-1),.09,-.15), (1,.2,0), .12, crina, (0,-.07,-.05))
    for i in range(5): B.lamina('cabeca', c+A((i-2)*.024,-.02,.085-.012*abs(i-2)), ((i-2)*.012,-.13+.02*abs(i-2),.03), ((i-2)*.2,.1,1), .05, crina, (0,0,-.02))
    for q,(o,y,z,L) in enumerate((('cauda1',1.03,-.68,.34),('cauda2',.86,-.88,.4),('cauda3',.55,-.98,.42))):
        for i in range(4): a = i*1.57+q*.5; B.lamina(o, (.035*math.sin(a),y+.03*math.cos(a),z), (.06*math.sin(a),-L*.8,-.12+.03*math.cos(a)), (math.sin(a),.1,math.cos(a)), .12, crina, (.03*math.sin(a),-.08,.06))
    for q in ('dFE','dTE'):
        for i in range(3): a = i*2.09+.7; B.lamina('mFE' if q == 'dFE' else 'mTE', g(q)+A(.04*math.sin(a),.13,-.04+.04*math.cos(a)), (.03*math.sin(a),-.1,.03*math.cos(a)-.03), (math.sin(a),.2,math.cos(a)), .07, crina, (0,-.03,0), par=True)
    # lanca longa com disco solar
    j('arma','maoD',g('maoD')+A(0,-.045,0)); a_ = g('arma'); w = Barro(False); w.cap((0,-1.05,0),(0,1.2,0),.0165,.0145,.004); w.cap((0,-1.06,0),(0,-1.2,0),.024,.004,.006); w.tubo([(0,1.18,0),(0,1.28,0),(0,1.4,0),(0,1.68,0)],[.024,.03,.055,.004],.01); w.box((.11,1.42,0),(.096,.26,.2),.001,.004,op=1); w.box((-.11,1.42,0),(.096,.26,.2),.001,.004,op=1); w.box((0,0,0),(.022,.1,.022),.008,.004)
    w.ell((0,1.18,0),(.018,.1,.1),.004); [w.cap((0,1.18+.09*math.cos(q),.09*math.sin(q)),(0,1.18+.16*math.cos(q),.16*math.sin(q)),.014,.003,.004) for q in np.arange(.4,6.2,.785) if abs(math.sin(q)) > .3]; leva(w,a_)
    def aco(Q,N,h,c_,ao,cel): y = Q[:,1]-a_[1]; m_ = (y>1.06)|(y<-1.03); o = np.hypot(y-1.18,Q[:,2]-a_[2])<.045; return np.where(m_[:,None], mix(hexa('#a8803c'),hexa('#ffe9b0'),ss(c_,.0,.4)), hexa('#4a2614')*(.7+.4*h)[:,None]), o*.9
    B.parte('lanca', w, aco, 330, 110, osso='arma', rel=r_metal(), lustro=.8, vox=.0095)
    # elite: coroa de raios e manto
    for i in range(9): a = -1.2+i*.3; B.espinho('cabeca', c+A(.09*math.sin(a),.12+.075*math.cos(a),.01), (.12*math.sin(a),.16*math.cos(a)+.03,-.0), .02, '#8a5a1c,#fff0b0', (0,0,-.02), 4, .6, elite=1, lustro=.9, brasa=.3)
    for i in range(5): B.lamina('torso' if i < 3 else 'peito', (.09-.045*i,1.72-.05*(i%2),.42), (.1-.05*i,-.5,-.3), (0,.3,-1), .22, '#7a1c10,#ff9a3c', (0,-.1,-.2), elite=1)
    return B

# ---------------------------------------------------------------- Kraken: karkinos, o caranguejo couracado
def karkinos():
    B = Bicho('karkinos', 1.72, 'caranguejo', 512, '#4ff0ff', dur=4., qual=(74, 46), raios=dict(raiz=.5, braco=.13, anteb=.12, mao=.2, pinca=.1, olho=.05, **{'%s%d'%(n,i): v for i in (1,2,3) for n,v in (('perna',.1),('canela',.08),('ponta',.06))})); B.esc = 1.; j = B.junta; j('raiz',None,(0,.74,0)); g = lambda n: J(B,n)
    Zs = [.2,-.06,-.32]
    for i,z in enumerate(Zs): q = i+1; B.par('perna%d'%q,'raiz',(.44,.68,z)); B.par('canela%d'%q,'perna%d'%q,(.88,1.02,z*1.9-.02)); B.par('ponta%d'%q,'canela%d'%q,(1.24,.04,z*2.7-.04))
    B.par('braco','raiz',(.38,.7,.36)); B.par('anteb','braco',(.74,.78,.66)); B.par('mao','anteb',(.7,.72,1.0)); B.par('pinca','mao',(.73,.83,1.16)); B.par('olho','raiz',(.13,.86,.44))
    r = g('raiz'); b = Barro(); b.ell(r+A(0,.04,-.04),(.64,.27,.5),.05); b.ell(r+A(0,.14,-.1),(.5,.27,.4),.08); b.ell(r+A(0,-.12,-.02),(.5,.16,.42),.06); b.ell(r+A(.3,.13,.05),(.2,.16,.24),.06); b.ell(r+A(.12,.24,-.12),(.17,.12,.22),.05); b.box(r+A(0,-.02,.44),(.3,.05,.09),.03,.05); b.ell(r+A(0,-.1,.46),(.15,.08,.05),.02,op=1)
    [b.cap(r+A(.05+.06*i,-.06,.45-.015*i),r+A(.045+.05*i,-.17,.44),.024,.012,.008) for i in range(3)]; b.cap(r+A(.12,.08,.42),g('olhoE')+A(0,.05,.0),.045,.03,.03); b.ell(g('olhoE')+A(0,.1,.01),(.048,.055,.048),.012)
    for i in range(9): a = -.35+i*.44; b.ell(r+A(.63*math.sin(a),.03,-.04+.49*math.cos(a)),(.055,.05,.055),.02)
    for i in range(1,4):
        a, k, t = g('perna%dE'%i), g('canela%dE'%i), g('ponta%dE'%i); b.ell(a,(.1,.09,.09),.03); b.tubo([a,(a+k)/2+A(0,.05,0),k],[.075,.09,.062],.02,3); b.ell(k,(.075,.07,.07),.02); b.tubo([k,k*.55+t*.45+A(.07,.06,0),t+A(0,.02,0)],[.062,.052,.012],.02,4)
    a, k, h, p = g('bracoE'), g('antebE'), g('maoE'), g('pincaE'); b.ell(a,(.12,.11,.11),.03); b.tubo([a,(a+k)/2,k],[.09,.11,.1],.02,3); b.ell(k,(.12,.115,.11),.02); b.cap(k,h,.1,.09,.02); b.ell(h+A(.0,.0,.16),(.155,.2,.25),.03); b.ell(h+A(-.05,.02,.18),(.12,.15,.2),.03); b.tubo([h+A(0,-.1,.3),h+A(-.03,-.13,.47),h+A(-.1,-.07,.62)],[.085,.07,.012],.03,4)
    [b.ell(h+A(-.035-.012*i,-.05+.008*i,.36+.065*i),(.024,.026,.026),.01) for i in range(4)]
    cel_ = lambda v: np.where(np.linalg.norm((v-(r+A(0,.05,-.05)))/A(.66,.34,.54),axis=1)<1.12,.13,.05)
    def pinta(Q,N,k,gl,c_,ao):
        x = np.abs(Q[:,0]); y = Q[:,1]; casco = ss(y,r[1]+.05,r[1]+.2)*(np.linalg.norm((Q-(r+A(0,.05,-.05)))/A(.68,.4,.56),axis=1)<1.15); v = np.exp(-(np.abs(ruido(Q,3.2,2)-.5)/.014)**2)*casco*(ruido(Q+5,1.6,1)>.42); alga = ss(ruido(Q,5.,3)+.35*N[:,1],.72,.95)*casco; k = mix(k,hexa('#4f6a3a'),alga*.75); k = mix(k,hexa('#d8c8a0'),ss(.5-y,0,.4)*.35*(1-casco)); olho_ = np.linalg.norm(np.column_stack([x,y,Q[:,2]])-(g('olhoE')+A(0,.105,.02)),axis=1); m = 1-ss(olho_,.045,.056); k = mix(k,hexa('#d0fbff'),np.clip(m+v*.4,0,1)); dente = (np.linalg.norm(np.column_stack([x,y,Q[:,2]])-(h+A(-.05,-.03,.47)),axis=1)<.14)*ss(N[:,1],.1,.6); k = mix(k,hexa('#e8dcbc'),dente*.7); return k, np.clip(m*.9+v*.85,0,1)
    B.parte('corpo', b, t_escama('#1d3c46','#3f7f80','#b8a274',extra=pinta), 3000, 420, rel=r_escama(cel_,.18,lambda Z: np.tile(A(0,-.4,-1.),(len(Z),1))), amp=.95, vox=.0165, ao=.3)
    v = Barro(); v.tubo([p+A(0,-.02,-.02),p+A(-.01,.05,.12),p+A(-.05,.02,.3),p+A(-.11,-.08,.44)],[.075,.085,.065,.01],.02,4); [v.ell(p+A(-.045-.014*i,-.045-.012*i,.16+.065*i),(.022,.024,.024),.01) for i in range(4)]
    B.parte('pinca', v, t_escama('#1d3c46','#4f8f8a','#d8c8a0'), 420, 130, osso='pincaE', rel=r_escama(.05,.18), amp=.8, vox=.012)
    # o mar no dorso: cracas, espinhos de coral e um tridente partido cravado na carapaca
    for i,(x,z,L) in enumerate(((.42,.12,.2),(.5,-.14,.2),(.4,-.36,.18),(.2,-.46,.17),(.26,.3,.13),(.24,-.02,.15))): n_ = A(x*.9,.55,z*.7); n_ /= np.linalg.norm(n_); B.espinho('raiz', r+A(x*.96,.17+.13*(1-abs(x)*1.2),z*.96-.03), n_*L, .055, '#25484c,#e8dcb8', (0,.02,-.03), 5, 1., par=True)
    for i,(x,z) in enumerate(((.1,.18),(-.2,.08),(.33,-.2),(-.06,-.3),(-.36,-.05),(.16,-.42))): B.espinho('raiz', r+A(x,.34-.35*(x*x+z*z)+.03,z-.06), A(x*.2,.07,z*.2), .045, '#b8ae94,#f4ecd4', (0,0,0), 6, 1.)
    w = Barro(False); w.cap((0,0,0),(0,.62,0),.02,.018,.004); w.tubo([(-.13,.86,0),(-.13,.7,0),(0,.62,0),(.13,.7,0),(.13,.92,0)],[.004,.02,.024,.02,.004],.008,3); w.cap((0,.6,0),(0,.99,0),.022,.004,.006); w.cap((-.02,-.02,0),(.03,.02,0),.024,.02,.006)
    R = gira(-24,14,-19); [q.__setitem__(slice(3,6),R@q[3:6]) or q.__setitem__(slice(6,9),R@q[6:9]) for q in w.p]; leva(w,r+A(-.2,.24,-.16)); B.parte('tridente', w, t_metal('#4a5a48','#d8b878',patina='#3f8f7c',pat=.9), 260, 100, osso='raiz', rel=r_metal(), lustro=.7, vox=.0105)
    for i in range(6): a = i*1.05; B.lamina('raiz', r+A(.34*math.sin(a),.24,-.1+.3*math.cos(a)), (.1*math.sin(a),-.12,.1*math.cos(a)), (math.sin(a),.6,math.cos(a)), .1, '#16301c,#5f8a4a', (0,-.12,0))
    for i in range(7): a = -1.2+i*.4; B.espinho('raiz', r+A(.34*math.sin(a),.32,-.12+.16*math.cos(a)), (.12*math.sin(a),.28-.03*abs(i-3),-.05), .045, '#7a2a3a,#ff9a8a', (.05*math.sin(a),.05,-.05), 5, 1., elite=1, brasa=.35)
    return B

# ---------------------------------------------------------------- Equidna: piton de capelo, filha do ninho
def piton():
    B = Bicho('piton', 2.35, 'serpente', 512, '#a8ff4a', dur=3.6, qual=(76, 48), raios=dict(raiz=.2, coluna=.19, peito=.2, pescoco=.17, cabeca=.17, mandib=.05)); B.esc = 1.; j = B.junta; g = lambda n: J(B,n)
    j('raiz',None,(0,.34,-.04)); j('coluna','raiz',(0,.78,-.2)); j('peito','coluna',(0,1.24,-.18)); j('pescoco','peito',(0,1.68,.02)); j('cabeca','pescoco',(0,1.95,.24)); j('mandib','cabeca',(0,1.9,.26)); c, p, n_ = g('cabeca'), g('peito'), g('pescoco')
    pts = [(0,.34,-.04),(0,.23,-.34),(0,.215,-.72),(0,.2,-1.1),(0,.19,-1.48),(0,.17,-1.86),(0,.15,-2.24),(0,.12,-2.62),(0,.09,-3.0),(0,.05,-3.4)]; rs = [.215,.225,.225,.215,.2,.18,.152,.12,.085,.045]
    for i in range(1,11): j('c%d'%i,'raiz' if i == 1 else 'c%d'%(i-1),pts[i-1] if i > 1 else (0,.3,-.12))
    rb = Barro(); rb.tubo(pts[1:]+[(0,.03,-3.75)],rs[1:]+[.008],.06,3); b = Barro(); b.tubo(pts[:3]+[(0,.21,-.9)],rs[:3]+[.12],.06,3); b.tubo([(0,.3,-.06),(0,.55,-.13),(0,.78,-.2),(0,1.02,-.215),(0,1.24,-.18),(0,1.48,-.1),(0,1.68,.02),(0,1.85,.13),(0,1.95,.24)],[.215,.2,.185,.17,.158,.142,.128,.115,.115],.05,3)
    b.ell(p+A(0,.3,-.0),(.34,.47,.075),.09,gira(16,0,0)); b.ell(p+A(.2,.34,.03),(.17,.34,.05),.05,gira(16,18,-8)); b.ell(p+A(0,.26,.09),(.2,.42,.06),.03,gira(16,0,0),op=1)
    b.ell(c+A(0,.05,.02),(.15,.105,.18),.05); b.cap(c+A(.02,.035,.14),c+A(.012,.005,.4),.092,.05,.05); b.ell(c+A(.1,.02,.02),(.08,.075,.11),.04); b.cap(c+A(.045,.115,.16),c+A(.125,.125,-.02),.036,.03,.025); b.ell(c+A(.098,.07,.16),(.03,.024,.038),.01,op=1); b.ell(c+A(.02,.03,.45),(.01,.01,.02),.006,op=1); b.box(c+A(0,-.075,.24),(.3,.062,.34),.006,.012,op=1)
    def pinta(Q,N,k,gl,c_,ao):
        x, y, z = np.abs(Q[:,0]), Q[:,1], Q[:,2]; tz = z if True else z; dor = ss(N[:,1],-.1,.6)*(y<.62)+ss(-N[:,2],.0,.6)*(y>=.62); los = ss(np.sin(z*9.+ruido(Q,2.4,2)*3)*(y<.6)+np.sin(y*9.+ruido(Q,2.4,2)*3)*(y>=.6),.25,.7)*dor; k = mix(k,hexa('#1a1420'),los*.8); vent = ss(N[:,2],.35,.8)*(y>.45)*(x<.16)*(y<1.8); k = mix(k,hexa('#d8c890')*(.72+.28*np.sin(y*62)**2)[:,None],vent*.85)
        cap = (N[:,2]>.15)*(y>p[1]+.02)*(y<p[1]+.66); u = np.hypot((x-.21),(y-p[1]-.36)*.72); of = cap*((np.abs(u-.085)<.014)|(u<.034)); k = mix(k,hexa('#141018'),cap*(u<.12)*.8); k = mix(k,hexa('#e4ff9a'),of*.9)
        d = np.linalg.norm(np.column_stack([x,y,z])-(c+A(.1,.072,.158)),axis=1); m = 1-ss(d,.016,.03); k = mix(k,hexa('#120c14'),.8*(1-ss(d,.03,.05))); boca = ss(-N[:,1],.6,.9)*(y>c[1]-.05)*(y<c[1]+.0)*(z>c[2]+.02); k = mix(k,hexa('#7a2440'),boca); return mix(k,hexa('#f4ffc0'),m), np.clip(m+of*.95,0,1)
    fl = lambda Z: np.where((Z[:,1]<.45)[:,None]*(Z[:,2]<-.2)[:,None], A(0,-.1,-1.), A(0,-1.,-.1))
    B.parte('rabo', rb, t_escama('#2c2440','#6a5a86','#cfc08a',extra=pinta), 1300, 330, rel=r_escama(lambda v: np.clip(.075-.012*np.maximum(0,-v[:,2]-1),.03,.075),.4,fl), amp=.9, vox=.0155, ao=.22)
    B.parte('corpo', b, t_escama('#2c2440','#6a5a86','#cfc08a',extra=pinta), 2500, 400, rel=r_escama(lambda v: np.where((v[:,1]>1.75),.034,np.clip(.07-.012*np.maximum(0,-v[:,2]-1),.03,.075)),.4,fl), amp=.9, vox=.0155, ao=.22)
    m = Barro(); m.cap(c+A(.055,-.07,.02),c+A(.03,-.085,.34),.045,.03,.04); m.ell(c+A(0,-.095,.18),(.085,.03,.18),.03); m.box(c+A(0,.02,.2),(.25,.072,.34),.004,.012,op=1); B.parte('mandib', m, t_escama('#2c2440','#6a5a86','#cfc08a',extra=lambda Q,N,k,gl,c_,ao: (mix(k,hexa('#8a2a48'),ss(N[:,1],.4,.8)), gl)), 260, 90, osso='mandib', rel=r_escama(.036,.3), amp=.7, vox=.0095)
    B.espinho('cabeca', c+A(.045,-.03,.34), (0,-.17,-.015), .021, '#cabb90,#fffbe4', (0,0,-.045), 5, 1., par=True); [B.espinho('cabeca', c+A(.075,-.025,.25-.06*i), (0,-.045,0), .012, '#cabb90,#fffbe4', (0,0,-.01), 3, par=True) for i in range(3)]; [B.espinho('mandib', c+A(.045,-.075,.3-.07*i), (0,.055,.01), .012, '#cabb90,#fffbe4', (0,0,-.01), 3, par=True) for i in range(3)]
    B.lamina('mandib', c+A(0,-.065,.2), (0,.02,.36), (0,1,0), .045, '#5a1030,#e0506a', (0,.05,.05), barriga=.3)
    B.espinho('cabeca', c+A(.09,.12,.04), (.07,.14,-.13), .034, '#2a2030,#d8c8a0', (.02,.05,-.08), 5, par=True)
    for i in range(6): t = i/5; B.lamina('peito' if i > 2 else 'pescoco', (.33+.02*math.sin(t*3.1),1.86-.68*t,-.06-.14*t), (.1+.05*math.sin(t*3.1),.1-.12*t,-.04), (0,.1,1), .13, '#2c2440,#b45a8a', (.02,.02,-.05), par=True)
    for i in range(13): z = -.3-i*.25; B.lamina('c%d'%min(10,1+int(i*.68+.5)), (0,(rs[min(9,int(i*.66)+1)]*1.9+.0),z), (0,.13-.006*i,-.12), (1,0,0), .13-.005*i, '#1c1628,#a85a86', (0,.0,-.05))
    for i in range(5): B.espinho('c10', (0,.05,-3.42-.05*i), (0,.02,-.07), .05-.007*i, '#6a5a3a,#efe2b8', (0,0,0), 5)
    for i in range(6): B.espinho('peito' if i < 3 else 'coluna', (0,1.62-.17*i,-.24-.05*min(i,3)), (0,.09,-.2), .04, '#5a1a4a,#ff8ad0', (0,.08,-.03), 4, .5, elite=1, brasa=.45)
    for i in range(3): B.espinho('cabeca', c+A(.05+.045*i,.13-.02*i,-.06), (.05+.05*i,.2-.05*i,-.13), .03, '#5a1a4a,#ff8ad0', (.02,.03,-.06), 4, .6, par=True, elite=1, brasa=.45)
    return B

# ---------------------------------------------------------------- Tifao: filhote de Ortro, o molosso de duas cabecas
def ortro():
    H = 1.02; B = Bicho('ortro', 1.6, 'quadrupede', 512, '#ff5a1c', dur=4., qual=(76, 50), raios=dict(pescoco=.17, cabeca=.16, mandib=.05)); g = quadru(B,H,1.02,.46,(0,1.,.8),cauda=[(0,.98,-.6),(0,1.1,-.82),(0,1.3,-.92),(0,1.46,-.8)]); _tira(B,'pescoco','cabeca','mandib'); B.par('pescoco','peito',(.115,1.0,.56)); B.par('cabeca','pescoco',(.25,1.15,.82)); B.par('mandib','cabeca',(.26,1.09,.86)); c = g('cabecaE'); R = gira(0,15,0); G = lambda *v: c+R@A(*v)
    b = Barro(); fera(B,b,1.12,1.12,.95,1.05,1.12,pesc=False); b.cap(g('peito')+A(0,.0,.05),g('pescocoE'),.23,.17,.1); b.cap(g('pescocoE'),c+A(0,-.02,-.03),.165,.125,.07)
    b.ell(G(0,.035,.0),(.145,.135,.155),.05,R); b.cap(G(.0,.015,.1),G(0,-.01,.25),.09,.068,.04); b.ell(G(0,.0,.28),(.075,.05,.045),.02,R); b.ell(G(0,.03,.32),(.032,.024,.024),.01,R)
    for s in (1,-1): b.ell(G(.055*s,-.045,.22),(.04,.05,.075),.025,R); b.cap(G(.035*s,.088,.13),G(.1*s,.09,.03),.034,.03,.02); b.ell(G(.066*s,.055,.135),(.022,.014,.022),.008,R,op=1); b.ell(G(.1*s,-.03,.03),(.055,.075,.085),.03,R); b.tubo([G(.085*s,.1,-.04),G(.13*s,.2,-.07),G(.145*s,.25,-.1)],[.05,.036,.005],.015,3); b.ell(G(.125*s,.175,-.035),(.018,.05,.02),.01,R,op=1)
    b.ell(G(0,-.095,.2),(.12,.03,.18),.012,R,op=1); b.tubo([g('raiz')+A(0,.03,-.06),g('cauda1'),g('cauda2'),g('cauda3'),g('cauda4'),g('cauda4')+A(0,.0,.1)],[.075,.06,.052,.045,.04,.03],.02,4); b.ell(g('cauda4')+A(0,.01,.09),(.05,.036,.07),.02); b.ell(g('cauda4')+A(0,-.004,.16),(.032,.022,.045),.015)
    def pinta(Q,N,k,gl,c_,ao):
        X = np.column_stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]]); d = np.min([np.linalg.norm(X-G(.066*s,.056,.14),axis=1) for s in (1,-1)],0); m = 1-ss(d,.011,.022); nar = 1-ss(np.linalg.norm(X-G(0,.03,.325),axis=1),.03,.045); foc = 1-ss(np.linalg.norm((X-G(0,-.01,.24)),axis=1),.1,.17); k = mix(k,hexa('#0c0606'),np.clip(nar+.75*(1-ss(d,.02,.036))+foc*.55,0,1))
        rabo = ss(Q[:,1],1.0,1.1)*(Q[:,2]<-.55); k = mix(k,hexa('#4a5a2c')*(.7+.5*np.sin(Q[:,1]*70+Q[:,2]*70)**2)[:,None],rabo); ro = np.linalg.norm(X-(g('cauda4')+A(.034,.022,.11)),axis=1); m = np.maximum(m,1-ss(ro,.008,.015)); fe = np.exp(-(np.abs(ruido(Q,3.6,2)-.5)/.014)**2)*ss(Q[:,1],.42,.7)*(Q[:,2]<.5)*(1-rabo)*(ruido(Q+3,1.7,1)>.46); gola = (1-ss(np.linalg.norm(X-(g('pescocoE')+A(.02,-.12,.08)),axis=1),.1,.2)); k = mix(k,hexa('#8a3a1c'),gola*.6); return mix(k,hexa('#ffe0a0'),np.clip(m+fe*.45,0,1)), np.clip(m+fe*.85,0,1)
    fx = lambda Q: np.where((Q[:,1]<.55)[:,None],A(0,-1.,-.1),A(0,-.3,-1.))
    B.parte('corpo', b, t_pelo('#180c0a','#5c3226','#8a5438',pinta), 3150, 410, rel=r_pelo(.05,135.,.007,fx), amp=.9, vox=.0135)
    m = Barro(); m.cap(G(.045,-.07,.03),G(.03,-.085,.25),.04,.03,.03); m.cap(G(-.045,-.07,.03),G(-.03,-.085,.25),.04,.03,.03); m.ell(G(0,-.09,.24),(.05,.03,.045),.02,R); m.ell(G(0,-.09,.12),(.06,.03,.11),.02,R); m.box(G(0,.03,.16),(.2,.085,.25),.004,.012,R,op=1)
    B.parte('mandib', m, t_pelo('#180c0a','#4a281e',extra=lambda Q,N,k,gl,c_,ao: (mix(k,hexa('#8a2418'),ss(N[:,1],.4,.8)), .35*ss(N[:,1],.5,.9))), 260, 90, osso='mandibE', rel=r_pelo(.05,130.,.005), vox=.0085)
    for s in (1,-1):
        for i,(z,L) in enumerate(((.27,.075),(.2,.035),(.14,.04))): B.espinho('cabecaE', G(.045*s*(1 if i else .8),-.05,z), R@A(0,-L,.004), .012, '#b8a67a,#fff6dc', (0,0,-.008), 4, par=True); B.espinho('mandibE', G(.04*s*(1 if i else .7),-.075,z-.02), R@A(0,L*.9,.004), .011, '#b8a67a,#fff6dc', (0,0,-.008), 4, par=True)
    # coleiras de bronze com cravos e o elo partido
    v = Barro(); q = g('pescocoE')*.45+c*.55; d = (c-g('pescocoE')); d /= np.linalg.norm(d); v.cap(q-d*.03,q+d*.03,.178,.17,.006); v.cap(q-d*.1,q+d*.1,.152,.142,.004,op=1); B.parte('coleira', v, t_metal('#5a3a1c','#e0a860',pat=.3), 260, 90, osso='pescocoE', rel=r_metal(), lustro=1., vox=.0095)
    u = np.cross(d,A(0,1,0)); u /= np.linalg.norm(u); w = np.cross(u,d)
    for i in range(9): a = i/9*6.283; o = u*math.cos(a)+w*math.sin(a); B.espinho('pescocoE', q+o*.165, o*.085, .02, '#6a4420,#f0d8a0', (0,0,0), 4, par=True, lustro=.9)
    for i in range(3): B.espinho('peito', g('peito')+A(.0,-.28-.075*i,.31), (0,-.07,.01), .022, '#4a4038,#c8b89a', (0,0,.0), 5, 1.-.4*(i%2), lustro=.8)
    for i in range(8): z = .34-.12*i; B.lamina('peito' if z>.12 else 'coluna' if z>-.22 else 'raiz', (0,1.02-.0*i,z), (0,.12,-.1), (1,0,0), .1, '#0c0606,#a03a1c', (0,-.02,-.07), brasa=.12)
    garras(B,'#1a1010,#d8c8a8',1.05)
    for i in range(4): B.espinho('peito' if i < 2 else 'coluna', (.12+.02*(i%2),1.0,.3-.17*i), (.08,.17-.02*i,-.07), .032, '#3a1a10,#ff9a50', (.02,.04,-.05), 5, par=True, elite=1, brasa=.3)
    [B.espinho('cabecaE', G(.05*s,.13,.04), R@A(.05*s,.13,-.08), .024, '#3a1a10,#ff9a50', (.0,.05,-.04), 5, par=True, elite=1, brasa=.3) for s in (1,-1)]
    return B
