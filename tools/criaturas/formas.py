# As criaturas do Olimpo e do Hades, uma a uma. E = lado +x (esquerdo dela), D = lado -x (mao da arma).
from bicho import *
def leva(b, p):
    p = A(*p)
    for q in b.p: q[3:6] += p; 
    for q in b.p:
        if q[1] == 1: q[6:9] += p
    return b
def ombreira(B, b, m=1., dy=.0, n=3):
    e = B.esc; o = J(B, 'bracoE')
    for i in range(n): b.ell(o+A(.03+.022*i, .035-.045*i+dy, 0)*e, ((.1-.006*i)*e*m, (.062)*e*m, (.1-.004*i)*e*m), .006*e, gira(0,0,-22-14*i))
    b.ell(o+A(-.01,-.06+dy,0)*e, (.075*e*m, .1*e*m, .075*e*m), .006*e, op=1)
def grevas(B, b, m=1.):
    e = B.esc; k, h = J(B, 'canelaE'), J(B, 'peE'); b.cap(k*.92+h*.08, k*.1+h*.9, .068*e*m, .046*e*m, .02*e); b.ell(k*.7+h*.3+A(0,0,-.02)*e, (.063*e*m, .1*e, .066*e*m), .03*e); b.ell(k+A(0,.01,.028)*e, (.055*e*m, .062*e, .045*e*m), .01*e); b.cap(k+A(0,-.03,.07)*e, h+A(0,.06,.052)*e, .012*e, .008*e, .012*e)
def bracel(B, b, m=1.):
    e = B.esc; k, h = J(B, 'antebE'), J(B, 'maoE'); b.cap(k*.72+h*.28, k*.06+h*.94, .058*e*m, .042*e*m, .02*e)
    for t in (.3, .92): q = k*(1-t)+h*t; d = (h-k)/np.linalg.norm(h-k); b.cap(q-d*.008*e, q+d*.008*e, (.066-.018*t)*e*m, (.066-.018*t)*e*m, .004*e)

def esqueleto():
    B = Bicho('esqueleto', 1.86, 'bipede', 512, '#ff7a2a'); e = humano(B, 1.8, .185, .085, abre=.13); g = lambda n: J(B, n); b = Barro(); K = .012
    c = g('cabeca'); b.ell(c+A(0,.1,-.005),(.078,.088,.1),.02); b.ell(c+A(0,.035,.055),(.05,.055,.05),.025); b.ell(c+A(.035,.05,.06),(.03,.02,.035),.015); b.cap(c+A(.02,.092,.085),c+A(.06,.085,.06),.017,.014,.012)
    b.ell(c+A(.034,.06,.092),(.025,.024,.035),.008,op=1); b.ell(c+A(0,.026,.105),(.011,.018,.03),.006,op=1); b.ell(c+A(.075,.02,.035),(.03,.035,.03),.02,op=1)
    b.tubo([c+A(.06,.005,.01),c+A(.05,-.045,.03),c+A(.022,-.062,.085),c+A(0,-.064,.092)],[.014,.015,.015,.016],.01,3)
    for i in range(5): b.cap(c+A(.006+.011*i,-.004,.1-.0022*i*i),c+A(.006+.011*i,-.026,.098-.0022*i*i),.0062,.005,.002); b.cap(c+A(.006+.011*i,-.032,.096-.0022*i*i),c+A(.006+.011*i,-.05,.093-.0022*i*i),.0055,.006,.002)
    for i in range(15): t = i/14; y = g('raiz')[1]+.06+t*(g('pescoco')[1]-g('raiz')[1]+.03); z = -.035-.035*math.sin(t*3.1)+.03*t; b.ell((0,y,z),(.024,.0165,.026),.006); b.cap((0,y,z-.02),(0,y-.018,z-.055),.009,.005,.006); b.cap((0,y,z),(.034,y+.004,z-.012),.008,.005,.006)
    p = g('peito')
    for i in range(7):
        y = p[1]+.13-.044*i; w = .098+.05*math.sin((i+1)/8*3.0); d = .085+.035*math.sin((i+1.5)/8*3); b.tubo([(.014,y+.02,-.07),(w*.75,y+.024,-.08),(w,y-.004,-.01),(w*.8,y-.034,d*.72),(.022 if i < 5 else w*.55,y-.045,d)],[.0105,.0115,.0115,.0105,.009],.005,4)
    b.cap(p+A(0,.1,.092),p+A(0,-.075,.108),.017,.012,.01); b.tubo([p+A(.01,.13,.075),p+A(.09,.165,.05),g('bracoE')+A(-.01,.015,0)],[.012,.012,.014],.01,3); b.ell(p+A(.1,.06,-.085),(.055,.08,.012),.01,gira(8,18,-12))
    r = g('raiz'); b.ell(r+A(.07,.035,-.02),(.062,.07,.025),.02,gira(-15,35,-20)); b.ell(r+A(0,.0,-.055),(.045,.055,.028),.02); b.cap(r+A(.08,-.02,.0),r+A(.012,-.055,.05),.018,.014,.012); b.ell(r+A(.03,-.035,.025),(.022,.024,.04),.008,op=1)
    def longo(a, c, r1, r2, m): b.cap(a,c,r1*.62,r1*.55,K); b.ell(a,(r1*1.25,)*3,K); b.ell(c,(r2*1.25,r2,r2*1.15),K)
    longo(g('bracoE'),g('antebE'),.021,.02,0); a, h = g('antebE'), g('maoE'); [b.cap(a+A(s*.012,0,s*.008),h+A(s*.013,.0,-s*.01),.0105,.0095,.006) for s in (-1,1)]
    for i in range(4): b.tubo([h+A(.004,.0,.026-.017*i),h+A(.016,-.04,.032-.021*i),h+A(.004,-.066,.034-.021*i),h+A(-.018,-.062,.032-.02*i)],[.0085,.0095,.0085,.007],.004)
    longo(g('coxaE'),g('canelaE'),.031,.034,0); a, h = g('canelaE'), g('peE'); b.cap(a,h,.02,.017,K); b.cap(a+A(.024,-.03,-.012),h+A(.016,.02,-.008),.0095,.0095,.008); b.ell(a+A(0,.012,.035),(.022,.026,.014),.008); b.ell(h+A(0,-.035,-.03),(.021,.026,.034),.01)
    for i in range(4): t = g('dedoE'); b.tubo([h+A(-.012+.009*i,-.03,.01),t+A(-.026+.018*i,.0,-.01),t+A(-.03+.021*i,-.012,.045-.007*i)],[.011,.0105,.007],.005)
    def olho(Q, N, k, gl, c_, ao): x = np.abs(Q[:,0]); cb = J(B,'cabeca'); d = np.linalg.norm((np.column_stack([x,Q[:,1],Q[:,2]])-(cb+A(.033,.06,.072)))/A(1,1,1.2),axis=1); m = 1-ss(d,.012,.026); d2 = 1-ss(d,.028,.04); return mix(mix(k,hexa('#140a06'),d2*.95),hexa('#ff9a3c'),m), m*1.0
    B.parte('ossos', b, t_liso('#cfc09a','#4a3620','#efe6c8',olho), 3300, 330, rel=r_osso(), amp=.9, vox=.0085, ao=.12)
    f = Barro(); r = g('raiz')   # couro e trapo na cintura
    for i in range(7): a = (i-0)/6*math.pi; f.box(r+A(.125*math.sin(a)+.004,-.12-.02*(i%2),.1*math.cos(a)-.01),(.03,.12+.02*(i%3),.011),.008,.012,gira(-7*math.cos(a),math.degrees(a),6*math.sin(a)))
    f.cap(r+A(0,-.005,0),r+A(0,.03,0),.13,.125,.01); f.ell(r+A(0,.0,0),(.108,.3,.085),.01,op=1); f.box(r+A(0,.16,0),(.4,.1,.4),.001,.002,op=1)
    B.parte('trapo', f, t_liso('#6b2a22','#1c0c0c','#a8553a'), 420, 110, osso='raiz', rel=r_pano(), vox=.009, ao=.14)
    o = Barro(); ombreira(B,o,.9,0,2); B.parte('ombro', o, t_metal(pat=.8), 170, 72, osso='bracoE', rel=r_metal(), lustro=.8, vox=.007)
    h = Barro(); h.ell(c+A(0,.115,-.008),(.092,.095,.115),.01); h.ell(c+A(0,.09,-.012),(.082,.085,.104),.004,op=1); h.box(c+A(0,-.03,.03),(.2,.1,.2),.002,.006,op=1); h.cap(c+A(0,.1,.11),c+A(0,.04,.118),.011,.008,.006); h.tubo([c+A(.02,.1,.112),c+A(.06,.112,.095),c+A(.093,.09,.03)],[.011,.012,.01],.006,2)
    B.parte('elmo', h, t_metal(pat=.9), 380, 110, osso='cabeca', rel=r_metal(), lustro=.8, vox=.007)
    for i in range(11): a = -.95+i*.24; B.espinho('cabeca', c+A(0,.115+.095*math.cos(a),-.01+.112*math.sin(-a)), A(0,.115*math.cos(a)+.015,-.115*math.sin(a)-.05), .026, '#3c0f14,#a8322c', (0,.0,-.05), 4, .42)
    B.junta('arma','maoD',g('maoD')+A(0,-.045,.0)); w = Barro(False)   # kopis: lamina curva que engrossa na ponta
    w.tubo([(0,-.09,0),(0,.08,0)],[.014,.013],.006); w.ell((0,-.1,-.01),(.016,.024,.026),.006); w.box((0,.085,.0),(.014,.012,.052),.006,.006)
    w.tubo([(0,.1,0),(0,.24,-.012),(0,.4,.004),(0,.54,.05),(0,.64,.115)],[.024,.03,.042,.042,.008],.02,5); w.box((.105,.35,0),(.099,.4,.3),.001,.004,op=1); w.box((-.105,.35,0),(.099,.4,.3),.001,.004,op=1); w.box((0,.0,0),(.02,.07,.02),.01,.01)
    leva(w,g('arma')); B.parte('kopis', w, t_metal('#6d6a62','#e6e2d4','#2a241c','#7a4a26',.7), 260, 96, osso='arma', rel=r_metal(), lustro=.9, vox=.007)
    B.junta('escudo','antebE',(g('antebE')+g('maoE'))/2+A(.045,0,.02)); s = Barro(False); s.ell((0,0,-.05),(.27,.27,.1),.01); s.ell((0,0,-.075),(.27,.27,.1),.004,op=1); s.box((0,0,-.2),(.4,.4,.17),.001,.003,op=1); s.cap((0,0,.03),(0,0,.062),.05,.022,.02)
    s.ell((.21,.2,0),(.09,.075,.2),.01,op=1); s.ell((-.24,-.1,0),(.05,.04,.2),.01,op=1); s.p = [(_gx(q)) for q in s.p]; leva(s,g('escudo'))
    def esc(Q,N,k,gl,c_,ao): d = Q-g('escudo'); r_ = np.hypot(d[:,1],d[:,2]); an = np.arctan2(d[:,2],d[:,1]); m = ss(np.sin(an*8+r_*20),-.1,.1)*(r_>.07)*(r_<.2); k = mix(k,hexa('#5e1c18'),m*.75); return k, gl
    B.parte('escudo', s, t_metal('#6f5128','#d8b06a',pat=1.,extra=esc), 340, 110, osso='escudo', rel=r_metal(), lustro=.7, vox=.011)
    for i in range(5): B.espinho('peito', g('peito')+A(0,.16-.075*i,-.1), (0,.03,-.09), .012, '#6b5a3c,#d9cba0', (0,.03,0), 3, 1., elite=1)
    B.espinho('bracoE', g('bracoE')+A(.03,.05,0), (.07,.17,-.02), .024, '#6b5a3c,#d9cba0', (-.03,.06,0), 4, 1., par=True, elite=1); B.espinho('bracoE', g('bracoE')+A(.055,.02,0), (.13,.1,0), .02, '#6b5a3c,#d9cba0', (-.01,.07,0), 4, 1., par=True, elite=1); B.espinho('cabeca', c+A(.075,.14,.0), (.12,.05,.0), .02, '#4a3a22,#e9dcae', (.0,.12,.02), 5, 1., par=True, elite=1)
    return B
def _gx(q):   # escudo esculpido de frente para +z vira de frente para +x
    M = np.array([[0,0,1],[0,1,0],[-1,0,0.]]); q = q.copy(); q[3:6] = M@q[3:6]
    if q[1] == 1: q[6:9] = M@q[6:9]
    else: q[9:18] = (M@q[9:18].reshape(3,3)).ravel()
    return q

def elmo_corintio(B, c, k=1., crista=1):
    h = Barro(); h.ell(c+A(0,.11,-.005)*k,(.098*k,.115*k,.122*k),.01); h.tubo([c+A(.05,.05,.07)*k,c+A(.052,-.04,.085)*k,c+A(.036,-.085,.085)*k],[.055*k,.048*k,.03*k],.02,3); h.cap(c+A(0,.05,-.05)*k,c+A(0,-.045,-.045)*k,.092*k,.096*k,.02)
    h.ell(c+A(0,.05,-.005)*k,(.078*k,.2*k,.095*k),.004,op=1); h.box(c+A(0,-.03,.1)*k,(.011*k,.085*k,.09*k),.008*k,.004,op=1); h.ell(c+A(.036,.058,.11)*k,(.027*k,.019*k,.06*k),.006*k,gira(0,0,14),op=1); h.cap(c+A(0,.075,.112)*k,c+A(0,.012,.135)*k,.012*k,.008*k,.006)
    h.tubo([c+A(.0,.095,.118)*k,c+A(.04,.092,.108)*k,c+A(.08,.075,.075)*k],[.011*k]*3,.006,3); return h
def hoplita():
    B = Bicho('hoplita', 1.98, 'bipede', 512, '#b46bff'); e = humano(B, 1.82, .215, .1, abre=.15); g = lambda n: J(B, n); c = g('cabeca')
    b = Barro(); carne(B,b,1.08,tronco=False); b.cap(g('peito')+A(0,.1,0),c,.07,.06,.03); b.ell(c+A(0,.06,0),(.07,.085,.085),.02); pe(B,b); b.ell(g('raiz'),(.13,.12,.11),.05)
    def olho(Q,N,k,gl,c_,ao): d = np.linalg.norm(np.column_stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]])-(c+A(.034,.062,.075)),axis=1); m = 1-ss(d,.012,.028); return mix(mix(k,hexa('#120a14'),(Q[:,1]>g('pescoco')[1])*.92),hexa('#e2b8ff'),m), m
    B.parte('corpo', b, t_pele('#a86f4a','#5a3222',extra=olho), 1500, 200, rel=r_pele(), vox=.011)
    t = Barro(); p, q, r = g('peito'), g('coluna'), g('raiz'); t.ell(p+A(0,.03,0),(.19,.17,.135),.06); t.ell(q+A(0,.02,.005),(.145,.16,.112),.06); t.ell(p+A(.075,.05,.092),(.085,.072,.048),.025); t.ell(p+A(0,.13,-.02),(.15,.07,.1),.05)
    for i in range(3): t.ell(q+A(.036,.13-.066*i,.098),(.034,.032,.022),.012)
    t.box(p+A(0,.29,0),(.2,.1,.2),.01,.02,op=1); t.ell(g('bracoE')+A(.03,-.02,0),(.075,.1,.085),.01,op=1); t.cap(p+A(.15,.12,.06),p+A(.13,.17,-.04),.03,.03,.01); t.box(r+A(0,-.02,0),(.4,.06,.3),.01,.02,op=1); t.tubo([r+A(0,.055,.118),r+A(.09,.06,.095),r+A(.146,.06,0),r+A(.09,.06,-.09),r+A(0,.055,-.112)],[.016]*5,.006,3)
    def gorg(Q,N,k,gl,c_,ao): d = Q-(p+A(0,.035,.13)); m = (N[:,2]>.3)*np.exp(-((np.hypot(d[:,0],d[:,1])-.034)/.006)**2); m2 = (N[:,2]>.3)*(1-ss(np.hypot(d[:,0],d[:,1]),.012,.02)); return mix(k,hexa('#e8c27a'),m*.7), np.clip(m*.6+m2,0,1)
    B.parte('couraca', t, t_metal('#6e4c26','#e6bc74',pat=.35,extra=gorg), 900, 190, osso=None, rel=r_metal(), lustro=1., vox=.01)
    s = Barro()
    for i in range(9): a = i/8*math.pi; L = .125 if i%2 else .14; s.box(r+A(.155*math.sin(a),-.07-L*.4,.125*math.cos(a)),(.031,L,.012),.008,.01,gira(-9*math.cos(a),math.degrees(a),8*math.sin(a)))
    s.ell(r,(.135,.4,.105),.01,op=1); s.box(r+A(0,.14,0),(.4,.1,.4),.002,.004,op=1); B.parte('saiote', s, t_liso('#5a2f7a','#180c22','#c79a4a'), 620, 128, osso=None, rel=r_pano(), vox=.01, ao=.14)
    v = Barro(); grevas(B,v,1.12); B.parte('grevas', v, t_metal('#6e4c26','#e6bc74',pat=.4), 260, 84, osso='canelaE', rel=r_metal(), lustro=1., vox=.009)
    v = Barro(); bracel(B,v,1.15); B.parte('bracel', v, t_metal('#6e4c26','#e6bc74',pat=.4), 160, 64, osso='antebE', rel=r_metal(), lustro=1., vox=.008)
    v = Barro(); ombreira(B,v,1.1); B.parte('ombros', v, t_metal('#6e4c26','#e6bc74',pat=.4), 260, 84, osso='bracoE', rel=r_metal(), lustro=1., vox=.008)
    B.parte('elmo', elmo_corintio(B,c,1.05), t_metal('#6e4c26','#e6bc74',pat=.3), 700, 150, osso='cabeca', rel=r_metal(), lustro=1., vox=.0075)
    for i in range(15): a = -1.15+i*.21; B.espinho('cabeca', c+A(0,.115+.115*math.cos(a),-.01-.122*math.sin(a)), A(0,.15*math.cos(a)+.02,-.13*math.sin(a)-.045), .03, '#2a1038,#8d4fc0', (0,.0,-.06), 4, .36)
    B.junta('arma','maoD',g('maoD')+A(0,-.045,.0)); w = Barro(False); w.cap((0,-.75,0),(0,1.05,0),.0135,.0125,.004); w.cap((0,-.76,0),(0,-.88,0),.02,.004,.006); w.tubo([(0,1.03,0),(0,1.09,0),(0,1.17,0),(0,1.36,0)],[.02,.024,.04,.004],.01); w.box((.1,1.2,0),(.088,.2,.2),.001,.004,op=1); w.box((-.1,1.2,0),(.088,.2,.2),.001,.004,op=1); w.box((0,.0,0),(.018,.09,.018),.008,.004)
    leva(w,g('arma')); B.parte('lanca', w, lambda Q,N,h,c_,ao,cel: (np.where(((Q[:,1]-g('arma')[1])>1.0)[:,None]|((Q[:,1]-g('arma')[1])<-.73)[:,None], mix(hexa('#8a8474'),hexa('#f4ecd8'),ss(c_,.0,.4)), hexa('#4a2c18')*(.7+.4*h)[:,None]), 0*h), 240, 100, osso='arma', rel=r_metal(), lustro=.7, vox=.009)
    B.junta('escudo','antebE',(g('antebE')+g('maoE'))/2+A(.055,0,.03)); s = Barro(False); s.ell((0,0,-.09),(.4,.4,.16),.01); s.ell((0,0,-.12),(.4,.4,.16),.004,op=1); s.box((0,0,-.25),(.6,.6,.21),.001,.003,op=1)
    [s.cap((math.cos(a)*.37,math.sin(a)*.37,-.03),(math.cos(a+.27)*.37,math.sin(a+.27)*.37,-.03),.022,.022,.006) for a in np.arange(0,6.28,.262)]
    s.p = [_gx(q) for q in s.p]; leva(s,g('escudo'))
    def coruja(Q,N,k,gl,c_,ao): d = Q-g('escudo'); u, v_ = -d[:,2], d[:,1]; r_ = np.hypot(u,v_); f = N[:,0]>.2; k = mix(k,hexa('#3a1a52'),f*(r_<.335)*.9); a = np.arctan2(v_,u); ch = np.abs(((a/6.28318*12)%1)-.5)*2; m = f*((np.abs(r_-.3)<.012)|((r_>.09)&(r_<.09+.16*(1-ch)**1.3))); k = mix(k,hexa('#e9bd68'),m*.95); n = f*(r_<.05); return mix(k,hexa('#d8a8ff'),n*.8), n*.9+m*.12
    B.parte('escudo', s, t_metal('#6e4c26','#e6bc74',pat=.3,extra=coruja), 420, 150, osso='escudo', rel=r_metal(), lustro=.9, vox=.015)
    # elite: crista atravessada, chifres no ombro e capa
    for i in range(13): a = -1.3+i*.215; B.espinho('cabeca', c+A(.115*math.sin(a),.12+.115*math.cos(a),-.01), A(.17*math.sin(a),.19*math.cos(a)+.02,-.03), .032, '#5a1020,#ff7a3a', (0,.0,-.04), 4, .4, elite=1)
    B.espinho('bracoE', g('bracoE')+A(.06,.05,0), (.12,.12,-.02), .032, '#5a3a18,#f0d080', (.0,.1,0), 5, 1., par=True, elite=1, lustro=.9)
    v = Barro(); [v.box(p+A(.045+.075*i,-.32+.02*i,-.165-.02*math.cos(i*2.2)),(.042,.48,.012),.01,.02,gira(5,-12*i,-3*i)) for i in range(3)]; B.parte('capa', v, t_liso('#6a1626','#1c0610','#b8453a'), 300, 128, osso=None, rel=r_pano(1.6), vox=.014, elite=1)
    return B

def satiro():
    B = Bicho('satiro', 1.92, 'bipede', 512, '#8dff5a'); e = humano(B, 1.72, .2, .1, digit=True, cunha=.05, abre=.2); g = lambda n: J(B, n); c = g('cabeca'); p, q, r = g('peito'), g('coluna'), g('raiz')
    b = Barro(); carne(B,b,1.05,perna=.01); 
    b.ell(c+A(0,.07,-.01),(.078,.09,.095),.03); b.ell(c+A(0,.02,.075),(.04,.045,.055),.03); b.ell(c+A(0,.035,.115),(.028,.022,.03),.015); b.cap(c+A(.015,.095,.085),c+A(.065,.115,.06),.022,.018,.015); b.ell(c+A(.033,.068,.09),(.02,.013,.02),.008,op=1); b.ell(c+A(.05,.025,.05),(.028,.02,.03),.015); b.ell(c+A(.0,-.005,.12),(.028,.006,.03),.004,op=1); b.ell(c+A(.012,.03,.142),(.006,.008,.012),.004,op=1); b.tubo([c+A(.075,.075,-.01),c+A(.13,.09,-.02),c+A(.175,.07,-.03)],[.022,.024,.005],.012,3)
    def olho(Q,N,k,gl,c_,ao): x = np.abs(Q[:,0]); d = np.linalg.norm(np.column_stack([x,Q[:,1],Q[:,2]])-(c+A(.033,.068,.085)),axis=1); m = 1-ss(d,.008,.017); fi = ss(q[1]+.03-Q[:,1]+.05*np.sin(x*40),0,.07); k = mix(k,hexa('#2a180e'),np.clip(fi*.85+.7*(1-ss(d,.016,.028)),0,1)); vinho = (Q[:,1]<c[1]+.02)*(Q[:,2]>c[2]+.03)*(Q[:,1]>c[1]-.09); return mix(mix(k,hexa('#2a180e'),vinho*.6),hexa('#d8ff8a'),m), m
    B.parte('corpo', b, t_pele('#b4794c','#6a3a22',ks=.45,extra=olho), 1900, 250, rel=r_pele(), vox=.0105)
    f = Barro(); f.ell(r+A(0,.0,-.005),(.145,.13,.125),.05); a, k_, h, t = g('coxaE'), g('canelaE'), g('peE'), g('dedoE'); f.cap(a,k_,.115,.075,.05); f.ell(a*.6+k_*.4+A(.012,.0,-.02),(.095,.16,.115),.05); f.cap(k_,h,.07,.046,.04); f.ell(k_*.6+h*.4+A(0,-.02,-.02),(.062,.1,.07),.04); f.cap(h,t+A(0,.1,0),.046,.038,.03); f.ell(t+A(0,.1,.0),(.055,.045,.058),.02)
    fx = lambda Q: np.tile(A(0,-1.,-.35),(len(Q),1))
    B.parte('pelo', f, t_pelo('#1e120a','#7a4f2c'), 1100, 200, rel=r_pelo(.1,110.,.012,fx), amp=1.1, vox=.012)
    k = Barro(); casco(B,k,1.); B.parte('casco', k, t_liso('#2a201a','#0c0806','#7a6a52'), 150, 60, osso='peE', rel=r_osso(), vox=.007, lustro=.35)
    h = Barro(); h.tubo([c+A(.045,.14,.04),c+A(.09,.21,-.0),c+A(.15,.22,-.07),c+A(.19,.15,-.12),c+A(.185,.06,-.1),c+A(.17,.02,-.03),c+A(.2,.045,.045)],[.036,.036,.033,.028,.021,.014,.004],.006,6)
    def anel(Q,N,k,gl,c_,ao): s = np.sin(np.linalg.norm(Q-c-A(.1,.1,-.02),axis=1)*240+Q[:,1]*90); return k*(.75+.3*s)[:,None], gl
    B.parte('chifre', h, t_liso('#7a6440','#2a1c10','#d8c596',anel), 420, 96, osso='cabeca', rel=r_osso(), vox=.0075, lustro=.25)
    for i in range(5): B.espinho('cabeca', c+A(0,-.035-.004*abs(i-2),.075+.012*(2-abs(i-2)))+A((i-2)*.018,0,0), (.0+(i-2)*.008,-.12+.02*abs(i-2),.03), .018, '#1a0e07,#6e4526', (0,0,.02), 4, .8)
    for i in range(6): z = -.04-.005*i; B.espinho('peito' if i > 2 else 'cabeca', (0,c[1]+.1-.055*i,c[2]-.09-.02*i if i < 3 else -.09), (0,-.05,-.075), .03, '#1a0e07,#6e4526', (0,-.03,0), 4, .7)
    for i in range(9): a = i/8*math.pi*2; B.espinho('coxaE', g('coxaE')+A(.09*math.sin(a),-.05,.09*math.cos(a)-.01), (.03*math.sin(a),-.13,.03*math.cos(a)), .036, '#1a0e07,#7a4f2c', (0,-.03,0), 3, .8, par=True)
    B.espinho('raiz', r+A(0,.03,-.11), (0,.07,-.12), .035, '#1a0e07,#7a4f2c', (0,.07,-.02), 5, 1.)
    v = Barro(); bracel(B,v,1.2); B.parte('bracel', v, t_liso('#5a3218','#1c0e06','#c08a4a'), 160, 60, osso='antebE', rel=r_pano(), vox=.008)
    v = Barro(); v.tubo([p+A(-.12,.2,.05),p+A(-.03,.12,.15),p+A(.1,.0,.14),p+A(.18,-.09,.03),p+A(.12,-.02,-.12),p+A(-.02,.13,-.14),p+A(-.12,.2,.05)],[.02]*7,.006,4); v.esp = False
    B.parte('faixa', v, t_liso('#6a7a34','#1c240c','#b8c860'), 200, 64, osso='peito', rel=r_pano(), vox=.008)
    # punhos: garras de bronze (katares) para o salto
    B.espinho('maoE', g('maoE')+A(.0,-.06,.05), (.02,-.12,.16), .02, '#5a4a28,#f0dc9a', (0,-.05,.0), 4, .5, par=True, lustro=.8); B.espinho('maoE', g('maoE')+A(.0,-.07,.02), (.02,-.16,.11), .02, '#5a4a28,#f0dc9a', (0,-.04,.02), 4, .5, par=True, lustro=.8)
    B.espinho('cabeca', c+A(.03,.16,.03), (.05,.2,.0), .026, '#4a3a22,#e9dcae', (.02,.05,-.12), 5, 1., par=True, elite=1); [B.espinho('peito', p+A(.06+.04*i,.17-.03*i,-.08), (.06+.02*i,.16,-.08), .028, '#24401a,#b8f07a', (.02,.03,-.06), 4, .5, par=True, elite=1, brasa=.5) for i in range(3)]
    return B

def sacerdote():
    B = Bicho('sacerdote', 1.95, 'bipede', 512, '#8f7bff'); e = humano(B, 1.8, .18, .09, abre=.2, cunha=.03); g = lambda n: J(B, n); c = g('cabeca'); p, q, r = g('peito'), g('coluna'), g('raiz')
    m = Barro(); m.ell(p+A(0,.02,-.01),(.2,.2,.15),.08); m.ell(q,(.15,.18,.125),.08); m.cap(r,(0,.1,-.02),.16,.27,.1); m.ell((0,.05,-.03),(.31,.1,.3),.08); m.ell(p+A(0,.17,0),(.17,.07,.12),.06)
    for i in range(12): a = (i+.5)/12*math.pi; x, z = math.sin(a), math.cos(a); m.tubo([r+A(x*.12,-.05,z*.115),A(x*.235,.32,z*.225-.02),A(x*.33,.02,z*.32-.03)],[.012,.03,.045],.03,2)
    m.box((0,-.09,0),(.6,.1,.6),.001,.004,op=1)
    def runa(Q,N,k,gl,c_,ao): y = Q[:,1]; a = np.arctan2(Q[:,0],Q[:,2]); fr = np.exp(-((y-.13)/.028)**2); g1 = ((a*9/3.1416)%1); gr = (np.abs(g1-.5)<.17)*(np.abs(y-.13)<.02); fx = (np.abs(Q[:,0])<.045+.02*(1-y))*(N[:,2]>.1)*(y<p[1]+.1); k = mix(k,hexa('#c9a45a'),np.clip(np.exp(-((np.abs(y-.13)-.034)/.006)**2)*.9+fx*np.exp(-((np.abs(Q[:,0])-.045-.02*(1-y))/.008)**2)*.9,0,1)); k = mix(k,hexa('#6a4fc0'),fx*.35); return k, gr*.9
    B.parte('manto', m, t_liso('#3a2c66','#0d0a1e','#7a68b8',runa), 1300, 250, rel=r_pano(1.4), vox=.014, ao=.2)
    s = Barro(); a, k_, h = g('bracoE'), g('antebE'), g('maoE'); s.cap(a,k_,.075,.07,.04); s.cap(k_,h+(h-k_)*.05,.07,.115,.04); s.ell(h+A(.0,-.06,-.02),(.07,.13,.09),.05); s.ell(h+(h-k_)*.42,(.085,.075,.095),.01,op=1)
    B.parte('mangas', s, t_liso('#3a2c66','#0d0a1e','#c9a45a'), 460, 130, rel=r_pano(1.4), vox=.011)
    b = Barro(); d = (h-k_)/np.linalg.norm(h-k_); b.cap(k_,h,.032,.026,.02); b.ell(h+d*.045,(.03,.045,.042),.02); [b.tubo([h+d*.07+A(0,0,.03-.02*i),h+d*.115+A(-.012,-.01,.036-.024*i),h+d*.13+A(-.045,-.025,.034-.023*i)],[.011,.0095,.006],.005) for i in range(4)]
    b.ell(c+A(0,.055,.01),(.07,.09,.085),.02); b.cap(p+A(0,.16,0),c,.05,.05,.03); b.box(c+A(0,.05,.09),(.05,.075,.03),.03,.02); b.ell(c+A(.028,.075,.128),(.018,.01,.03),.006,op=1); b.box(c+A(0,.0,.13),(.022,.004,.03),.003,.004,op=1); b.cap(c+A(0,.1,.12),c+A(0,.035,.132),.009,.007,.008)
    def masc(Q,N,k,gl,c_,ao): f = (Q[:,1]>g('pescoco')[1]+.02); x = np.abs(Q[:,0]); d_ = np.linalg.norm(np.column_stack([x,Q[:,1],Q[:,2]])-(c+A(.028,.075,.11)),axis=1); o = 1-ss(d_,.012,.026); k = mix(k,mix(hexa('#8a6a34'),hexa('#f4d488'),ss(c_,0,.4)),f*.95); lag = f*(np.abs(x-.03)<.004)*(Q[:,1]<c[1]+.06)*(N[:,2]>0); return mix(k,hexa('#d8d0ff'),o), np.clip(o+lag*.8,0,1)
    B.parte('mascara', b, t_pele('#8a8a94','#3a3a50',ks=.1,extra=masc), 760, 150, rel=r_pele(), vox=.008, lustro=.5)
    z = Barro(); z.ell(c+A(0,.06,-.02),(.125,.155,.15),.04); z.ell(c+A(0,.19,-.05),(.05,.08,.07),.06); z.ell(c+A(0,-.08,-.02),(.16,.08,.13),.06); z.ell(c+A(0,.04,.06),(.087,.115,.15),.02,op=1); z.box(c+A(0,-.2,0),(.3,.08,.3),.01,.02,op=1); z.tubo([c+A(0,.175,.095),c+A(.07,.14,.105),c+A(.1,.04,.095),c+A(.085,-.07,.09)],[.013]*4,.01,3)
    B.parte('capuz', z, t_liso('#2c2152','#080614','#c9a45a'), 560, 140, osso='cabeca', rel=r_pano(1.4), vox=.01)
    B.junta('arma','maoD',g('maoD')+A(0,-.045,.0)); w = Barro(False); w.cap((0,-1.0,0),(0,.62,0),.014,.016,.004); w.tubo([(0,.6,0),(.09,.68,0),(.12,.8,0),(.06,.92,0),(-.04,.93,0)],[.018,.017,.015,.012,.004],.01,5); w.tubo([(0,.6,0),(-.08,.66,0),(-.11,.76,0),(-.08,.84,0)],[.016,.014,.011,.003],.01,4); w.ell((0,.62,0),(.03,.035,.03),.01); w.cap((0,-1.0,0),(0,-1.07,0),.02,.006,.006); orb = Barro(False); orb.ell((.005,.785,0),(.062,.062,.062),0); leva(w,g('arma')); leva(orb,g('arma'))
    B.parte('cajado', w, t_metal('#6a4c26','#e8c474',pat=.5), 420, 110, osso='arma', rel=r_metal(), lustro=.8, vox=.009); B.parte('orbe', orb, lambda Q,N,h,c_,ao,cel: (np.tile(hexa('#8878ff'),(len(Q),1))*(.6+.4*ruido(Q,30.,3))[:,None], .55+.45*ss(ruido(Q,26.,3),.4,.62)), 90, 44, osso='arma', vox=.012)
    for i in range(5): B.espinho('peito', p+A(.09+.045*i,.185-.035*i,.02), (.05+.018*i,.1-.018*i,-.02), .032, '#4a3618,#e8c474', (.02,.02,0), 4, .35, par=True, lustro=.8)
    for i in range(13): a = -2.1+i*.35; B.espinho('cabeca', c+A(.165*math.sin(a),.09+.165*math.cos(a),-.1), A(.11*math.sin(a),.11*math.cos(a),0)*(1.6 if i%2==0 else 1.), .018, '#6a5020,#fff0b0', (0,0,0), 4, .8, elite=1, lustro=.8, brasa=.8)
    return B
def automato():
    B = Bicho('automato', 2.62, 'bipede', 1024, '#ff6a1e'); e = humano(B, 2.45, .285, .13, massa=1.3, abre=.16, braco=1.12, perna=.88); g = lambda n: J(B, n); c = g('cabeca'); p, q, r = g('peito'), g('coluna'), g('raiz'); E = lambda *v: A(*v)*e; Z = lambda *v: tuple(A(*v)*e)
    n = Barro()   # miolo: juntas, embolos e a veia de icor
    n.cap(r,q,.105*e,.085*e,.03); n.cap(q,p,.085*e,.13*e,.04); n.ell(p+E(0,.03,0),Z(.17,.15,.12),.04); n.cap(p,c+E(0,.03,0),.07*e,.06*e,.02); n.ell(c+E(0,.07,0),Z(.075,.09,.085),.02)
    for s in ('braco','anteb','coxa','canela'): f = {'braco':'anteb','anteb':'mao','coxa':'canela','canela':'pe'}[s]; a, k = g(s+'E'), g(f+'E'); n.cap(a,k,.05*e,.044*e,.01); n.ell(a,Z(.074,.074,.074) if s in('braco','coxa') else Z(.062,.062,.062),.006); v = k-a; [n.cap(a+v*.12+E(ox,0,oz),k-v*.12+E(ox*.8,0,oz*.8),.013*e,.013*e,.003) for ox,oz in ((.05,.02),(-.045,.03),(0,-.052))]
    n.ell(g('peE'),Z(.055,.055,.055),.006)
    def veio(Q,N,k,gl,c_,ao): d = np.abs(ruido(Q,3.2/e,2)-.5)/.02; f = np.exp(-d**2)*(np.abs(Q[:,0])<9); return mix(k,hexa('#ff9a3c'),f*.6), f+.25*ss(.75-ao,0,.4)
    B.parte('miolo', n, t_metal('#3a2c1c','#8a6a3a','#0c0806','#2c3c30',.4,veio), 1500, 330, rel=r_metal(e), lustro=.6, vox=.016)
    t = Barro(); t.ell(p+E(0,.05,-.01),Z(.285,.185,.2),.03); t.ell(p+E(.115,.06,.12),Z(.135,.105,.09),.02); t.ell(p+E(0,.16,-.04),Z(.25,.09,.17),.03); t.cap(p+E(.12,.14,-.17),p+E(.12,.3,-.21),.05*e,.036*e,.02); t.box(p+E(0,-.13,0),Z(.3,.05,.3),.01,.02,op=1); t.ell(g('bracoE')+E(.03,-.02,0),Z(.1,.11,.1),.008,op=1); t.ell(p+E(0,.03,.215),Z(.06,.06,.06),.008,op=1); t.box(p+E(0,.3,0),Z(.09,.12,.09),.01,.01,op=1); [t.box(p+E(.02+.1*i,.04+.0*i,0),Z(.0035,.4,.3),.001,.004,gira(0,0,-14*i),op=1) for i in (1,)]
    for i in range(3): t.ell(q+E(0,.14-.062*i,.012),Z(.145-.012*i,.034,.125-.006*i),.004)
    t.tubo([p+E(.07,.075,.165),p+E(.13,.11,.13),p+E(.19,.12,.05)],[.012*e]*3,.008,3)
    def nuc(Q,N,k,gl,c_,ao): d = np.hypot(Q[:,0],Q[:,1]-p[1]-.03*e); m = (Q[:,2]>.08*e)*(1-ss(d,.042*e,.06*e)); an = (Q[:,2]>.08*e)*np.exp(-((d-.076*e)/.008)**2); return mix(mix(k,hexa('#ffb050'),m),hexa('#f0c070'),an*.8), m
    br = ('#5e4326','#cf9f5c','#17120a','#3f7f6c')
    B.parte('peitoral', t, t_metal(*br,.55,nuc), 1300, 300, osso='peito', rel=r_metal(e), lustro=1., vox=.014)
    s = Barro(); s.cap(r+E(0,-.02,0),r+E(0,.06,0),.15*e,.14*e,.02); [s.box(r+E(.15*math.sin(a),-.085,.125*math.cos(a)),Z(.052,.1,.017),.02,.006,gira(-12*math.cos(a),math.degrees(a),12*math.sin(a))) for a in (0,.78,1.57,2.36,3.1416)]; s.ell(r+E(0,-.12,0),Z(.13,.14,.105),.01,op=1); s.box(r+E(0,.13,0),Z(.3,.06,.3),.004,.01,op=1)
    B.parte('cinta', s, t_metal(*br,.6), 640, 190, osso='raiz', rel=r_metal(e), lustro=1., vox=.014)
    o = Barro(); a = g('bracoE'); o.ell(a+E(.045,.025,0),Z(.155,.145,.16),.01); o.ell(a+E(.02,-.035,0),Z(.115,.12,.12),.006,op=1); o.box(a+E(-.12,0,0),Z(.09,.2,.2),.01,.01,op=1); o.box(a+E(0,-.17,0),Z(.3,.1,.3),.01,.01,op=1); o.tubo([a+E(.06,.1,-.12),a+E(.08,.135,0),a+E(.06,.1,.12)],[.016*e]*3,.01,3); [o.ell(a+E(.12,.03,.07*i),Z(.018,.018,.018),.003) for i in (-1,0,1)]; k = g('antebE'); o2 = Barro(); h = g('maoE')
    B.parte('ombro', o, t_metal(*br,.5), 460, 170, osso='bracoE', rel=r_metal(e), lustro=1., vox=.012)
    o2.cap(k*.8+h*.2,k*.05+h*.95,.112*e,.1*e,.02); o2.ell(k+(h-k)*.1,Z(.075,.06,.075),.01,op=1); [o2.cap(k*(1-t_)+h*t_-(h-k)*.02,k*(1-t_)+h*t_+(h-k)*.02,.12*e,.12*e,.004) for t_ in (.3,.62,.9)]; o2.box(h+(h-k)*.18,Z(.08,.075,.09),.02,.02,gira(0,0,-28)); [o2.box(h+(h-k)*.4+E(-.012,0,.06-.04*i),Z(.038,.045,.018),.008,.004,gira(0,0,-20)) for i in range(4)]
    B.parte('punho', o2, t_metal(*br,.5), 560, 190, osso='antebE', rel=r_metal(e), lustro=1., vox=.013)
    o = Barro(); a, k, h = g('coxaE'), g('canelaE'), g('peE'); o.cap(a*.75+k*.25+E(.008,0,.006),a*.2+k*.8+E(.004,0,.01),.098*e,.076*e,.02); B.parte('coxote', o, t_metal(*br,.6), 260, 130, osso='coxaE', rel=r_metal(e), lustro=1., vox=.014)
    o = Barro(); o.ell(k+E(0,.0,.045),Z(.06,.07,.05),.006); o.cap(k*.82+h*.18,k*.15+h*.85,.085*e,.074*e,.02); o.cap(k+E(0,-.05,.09),h+E(0,.07,.075),.016*e,.012*e,.01); o.box(k*.2+h*.8,Z(.088,.012,.092),.006,.004); B.parte('greva', o, t_metal(*br,.6), 340, 140, osso='canelaE', rel=r_metal(e), lustro=1., vox=.013)
    o = Barro(); t_ = g('dedoE'); o.box((h+t_)/2+E(0,-.012,.0),Z(.062,.038,.12),.02,.02); o.box(t_+E(0,.0,.025),Z(.066,.026,.05),.012,.006); o.ell(h+E(0,.03,0),Z(.045,.05,.045),.01,op=1); o.box((h+t_)/2+E(0,-.125,0),Z(.3,.075,.4),.001,.004,op=1); B.parte('pe', o, t_metal(*br,.8), 200, 110, osso='peE', rel=r_metal(e), lustro=.9, vox=.012)
    h = Barro(); h.ell(c+E(0,.09,-.005),Z(.1,.115,.12),.01); h.box(c+E(0,.02,.03),Z(.085,.07,.09),.03,.03); h.box(c+E(0,.075,.13),Z(.075,.014,.06),.004,.006,op=1); h.box(c+E(0,.02,.135),Z(.01,.06,.05),.004,.004,op=1); h.tubo([c+E(0,.1,.125),c+E(.06,.105,.105),c+E(.1,.09,.03)],[.013*e]*3,.006,3); h.tubo([c+E(0,.18,.09),c+E(0,.225,0),c+E(0,.17,-.11)],[.022*e,.03*e,.022*e],.01,4); h.cap(c+E(.09,.08,0),c+E(.115,.08,0),.035*e,.03*e,.004)
    def visor(Q,N,k,gl,c_,ao): d = Q-c; m = (d[:,2]>.05*e)*(((np.abs(d[:,1]-.075*e)<.0145*e)&(np.abs(d[:,0])<.074*e))|((np.abs(d[:,0])<.0105*e)&(np.abs(d[:,1]-.02*e)<.06*e)))*(c_<.3)*(d[:,2]<.122*e); return mix(k,hexa('#ffb860'),m), m*1.
    B.parte('elmo', h, t_metal(*br,.4,visor), 760, 220, osso='cabeca', rel=r_metal(e), lustro=1., vox=.011)
    for i in range(13): a = -1.0+i*.2; B.espinho('cabeca', c+E(0,.13+.1*math.cos(a),-.11*math.sin(a)), E(0,.13*math.cos(a)+.02,-.12*math.sin(a)-.03), .028*e, '#4a1408,#ff7a2a', E(0,0,-.05), 4, .4)
    B.junta('arma','maoD',g('maoD')+E(0,-.06,.0)); w = Barro(False); w.cap((0,-.45*e,0),(0,.55*e,0),.021*e,.021*e,.004); w.box((0,.56*e,.0),Z(.085,.095,.19),.02,.01); w.box((0,.56*e,.0),Z(.1,.06,.05),.01,.01); [w.box((0,.56*e,s*.205*e),Z(.1,.11,.028),.012,.006) for s in (-1,1)]; w.cap((0,-.46*e,0),(0,-.52*e,0),.035*e,.02*e,.01); w.box((0,.68*e,0),Z(.03,.04,.03),.01,.01); leva(w,g('arma'))
    def grego(Q,N,k,gl,c_,ao): d = (Q-g('arma'))/e; m = (np.abs(d[:,0])>.06)*(d[:,1]>.44)*(np.abs(d[:,2])<.15)*(((d[:,2]*18)%1<.35)|(np.abs((d[:,1]-.56))<.012)); return mix(k,hexa('#ffb050'),m*.8), m*.9
    B.parte('malho', w, t_metal('#4a4238','#c8b48a','#0c0a08','#3f7a68',.4,grego), 420, 190, osso='arma', rel=r_metal(e), lustro=.9, vox=.016)
    B.espinho('bracoE', g('bracoE')+E(.07,.11,0), E(.06,.2,-.02), .045*e, '#5a3414,#ffdc8a', E(-.05,.08,0), 5, .8, par=True, elite=1, lustro=1.); [B.espinho('peito', p+E(.05+.06*i,.12,-.13), E(.05+.05*i,.2,-.1), .03*e, '#5a3414,#ff9a3c', E(0,.04,.06), 4, .5, par=True, elite=1, lustro=1., brasa=.7) for i in range(3)]
    return B

def ciclope():
    B = Bicho('ciclope', 4.35, 'bipede', 1024, '#ffb040', pesado=1); e = humano(B, 4.05, .285, .13, braco=1.22, perna=.80, cab=(0,1.5,.1), cunha=.07, abre=.17); g = lambda n: J(B, n); c = g('cabeca'); p, q, r = g('peito'), g('coluna'), g('raiz'); E = lambda *v: A(*v)*e; Z = lambda *v: tuple(A(*v)*e)
    b = Barro(); carne(B,b,1.42,barriga=.9,braco=1.0,perna=.92,k=.06); pe(B,b,1.5)
    b.ell(q+E(0,.0,.06),Z(.2,.19,.17),.08*e); b.ell(p+E(0,.12,-.1),Z(.21,.13,.13),.08*e); b.ell(r+E(0,.07,.1),Z(.15,.09,.1),.06*e)
    b.ell(c+E(0,.1,-.01),Z(.105,.11,.115),.03*e); b.ell(c+E(0,.02,.05),Z(.1,.075,.09),.03*e); b.cap(c+E(.0,.155,.095),c+E(.075,.125,.075),.034*e,.026*e,.02*e); b.ell(c+E(0,.09,.115),Z(.04,.036,.035),.012*e,op=1); b.ell(c+E(0,.1,.092),Z(.037,.036,.036),.003*e); b.ell(c+E(0,.035,.13),Z(.034,.026,.032),.016*e); b.ell(c+E(.016,.028,.158),Z(.009,.007,.012),.004*e,op=1); b.box(c+E(0,-.018,.13),Z(.062,.007,.04),.004*e,.01*e,op=1); b.ell(c+E(0,-.045,.09),Z(.08,.035,.05),.03*e); b.tubo([c+E(.105,.08,-.01),c+E(.145,.11,-.02),c+E(.15,.05,-.02)],[.02*e,.018*e,.012*e],.02*e,3)
    def olho(Q,N,k,gl,c_,ao): d = np.linalg.norm(Q-(c+E(0,.1,.125)),axis=1)/e; no = (Q[:,2]>c[2]+.09*e)*(np.linalg.norm((Q-(c+E(0,.1,.09))),axis=1)<.043*e); k = mix(k,hexa('#e8dcc0'),no); iris = no*(1-ss(d,.014,.022)); pup = no*(1-ss(d,.004,.009)); k = mix(k,hexa('#ffb030'),iris); k = mix(k,hexa('#1a0a04'),pup); cic = np.exp(-(np.abs(ruido(Q,2.2,2)-.5)/.012)**2)*(Q[:,1]>q[1])*(ruido(Q+4,1.1,1)>.55); return mix(k,hexa('#e6b6a0'),cic*.55), iris*(1-pup)
    B.parte('corpo', b, t_pele('#857a6c','#3e4048','#7d4438',.5,olho,'#565d68'), 3400, 560, rel=r_pele(e,.005), vox=.021)
    f = Barro(); [f.box(r+E(.16*math.sin(a),-.1-.02*(i%2),.145*math.cos(a)+.02),Z(.045,.13+.02*(i%3),.016),.01*e,.012*e,gira(-10*math.cos(a),math.degrees(a),9*math.sin(a))) for i,a in enumerate(np.linspace(0,math.pi,7))]; f.cap(r+E(0,-.0,.01),r+E(0,.035,.01),.172*e,.17*e,.01*e); f.ell(r+E(0,-.08,.01),Z(.14,.22,.12),.01*e,op=1); f.box(r+E(0,.15,0),Z(.4,.09,.4),.002,.004,op=1)
    B.parte('tanga', f, t_pelo('#2a1a10','#8a6238'), 620, 220, osso='raiz', rel=r_pelo(.07*e,46.,.012*e), vox=.024)
    v = Barro(False); v.tubo([p+E(-.2,.2,.02),p+E(-.08,.13,.15),p+E(.06,.0,.18),p+E(.17,-.14,.14),p+E(.2,-.2,-.0),p+E(.08,-.05,-.15),p+E(-.1,.14,-.17),p+E(-.2,.2,.02)],[.03*e]*8,.008*e,4); B.parte('correia', v, t_liso('#5a3a20','#1c0f08','#a87a48'), 420, 130, osso='peito', rel=r_pano(e), vox=.026)
    v = Barro(False); a = A(-g('bracoE')[0],*g('bracoE')[1:]); [v.ell(a+E(-.03-.03*i,.045-.055*i,0),Z(.125-.008*i,.07,.125-.006*i),.008*e,gira(0,0,24+14*i)) for i in range(3)]; v.ell(a+E(.02,-.08,0),Z(.105,.13,.105),.006*e,op=1); B.parte('ombro', v, t_metal(pat=.8), 420, 170, osso='bracoD', rel=r_metal(e), lustro=.9, vox=.022)
    v = Barro(); bracel(B,v,1.62); B.parte('bracel', v, t_metal(pat=.8), 240, 120, osso='antebE', rel=r_metal(e), lustro=.9, vox=.02)
    for s_ in (1,-1): B.espinho('cabeca', c+E(.045*s_,-.03,.125), E(.012*s_,.06,.02), .014*e, '#8a6a3a,#f0e2b8', E(.008*s_,.012,-.015), 5)
    for i in range(9): t = i/8; B.lamina('cabeca' if i < 5 else 'peito', c+E(0,.2-.17*t,-.05-.09*t-(.05 if i>=5 else 0)), E(0,.02-.05*t,-.1), (1,0,0), .07*e, '#1c1410,#6a4a30', E(0,-.09,-.02))
    for i in range(5): B.espinho('cabeca', c+E(-.05+.025*i,-.075,.105-.02*abs(i-2)), E((i-2)*.012,-.09+.012*abs(i-2),.02), .017*e, '#1c1410,#6a4a30', E(0,0,.01), 4)
    B.junta('arma','maoD',g('maoD')+E(0,-.055,.0)); w = Barro(False); w.tubo([(0,-.16*e,0),(0,.1*e,0),(.01*e,.36*e,.01*e),(0,.62*e,0),(-.01*e,.78*e,0)],[.034*e,.036*e,.058*e,.098*e,.075*e],.02*e,5); [w.ell((.07*e*math.cos(i*2.1),(.42+.075*i)*e,.07*e*math.sin(i*2.1)),Z(.045,.04,.045),.03*e) for i in range(5)]; leva(w,g('arma')); B.parte('clava', w, t_liso('#6a4a2c','#22140a','#b08a58'), 620, 260, osso='arma', rel=r_madeira((0,1,0),e), amp=1.1, vox=.024)
    v = Barro(False); [v.cap((0,(.44+.15*i)*e,0),(0,(.475+.15*i)*e,0),(.084+.016*i)*e,(.088+.016*i)*e,.006*e) for i in range(2)]; leva(v,g('arma')); B.parte('aros', v, t_metal('#4a4640','#b8b0a0','#14100c','#6a3a1a',.7), 200, 90, osso='arma', rel=r_metal(e), lustro=.9, vox=.024)
    for i in range(12): a = i*2.4; y = .4+.032*i; R = .075+.03*(y-.4)/.4; B.espinho('arma', g('arma')+E(R*math.cos(a),y,R*math.sin(a)), E(.075*math.cos(a),.01,.075*math.sin(a)), .02*e, '#3a342c,#d8d0bc', (0,0,0), 4, lustro=.8)
    B.espinho('cabeca', c+E(0,.19,.06), E(0,.17,.05), .03*e, '#6a5030,#f0dca8', E(0,.03,-.07), 6, elite=1); [B.espinho('peito', p+E(.1+.05*i,.2-.04*i,-.12), E(.04+.03*i,.16,-.1), .036*e, '#4a4440,#b8b0a0', E(0,.03,-.03), 5, par=True, elite=1) for i in range(3)]
    return B

def minotauro():
    B = Bicho('minotauro', 4.15, 'bipede', 1024, '#ff4a1c', pesado=1); e = humano(B, 3.75, .27, .115, digit=True, braco=1.12, perna=.95, cab=(0,1.5,.13), cunha=.09, abre=.18); g = lambda n: J(B, n); c = g('cabeca'); p, q, r = g('peito'), g('coluna'), g('raiz'); E = lambda *v: A(*v)*e; Z = lambda *v: tuple(A(*v)*e)
    b = Barro(); carne(B,b,1.34,perna=.01,k=.045); b.ell(p+E(0,.13,-.07),Z(.2,.13,.13),.07*e); b.ell(g('pescoco')+E(0,.0,-.02),Z(.12,.12,.13),.06*e)
    b.ell(c+E(0,.07,-.02),Z(.09,.1,.115),.03*e); b.cap(c+E(0,.05,.05),c+E(0,-.03,.185),.072*e,.054*e,.03*e); b.ell(c+E(0,-.035,.2),Z(.062,.05,.048),.02*e); b.ell(c+E(.026,-.028,.243),Z(.016,.013,.018),.006*e,op=1); b.ell(c+E(.06,.0,.03),Z(.045,.06,.07),.03*e); b.cap(c+E(.03,.12,.07),c+E(.085,.1,.04),.03*e,.022*e,.02*e); b.ell(c+E(.066,.073,.078),Z(.02,.016,.026),.008*e,op=1); b.cap(c+E(0,-.075,.05),c+E(0,-.085,.17),.045*e,.036*e,.02*e); b.box(c+E(0,-.068,.19),Z(.08,.004,.08),.002*e,.006*e,op=1); b.tubo([c+E(.09,.075,-.03),c+E(.15,.07,-.05),c+E(.2,.03,-.05)],[.022*e,.03*e,.006*e],.02*e,3)
    def olho(Q,N,k,gl,c_,ao): x = np.abs(Q[:,0]); d = np.linalg.norm(np.column_stack([x,Q[:,1],Q[:,2]])-(c+E(.062,.073,.08)),axis=1)/e; m = 1-ss(d,.007,.016); foc = ss(Q[:,2],c[2]+.13*e,c[2]+.2*e)*(Q[:,1]>c[1]-.12*e); k = mix(k,hexa('#1c100c'),np.clip(foc*.8+.75*(1-ss(d,.016,.03)),0,1)); cic = np.exp(-(np.abs(ruido(Q,2.6,2)-.5)/.012)**2)*(Q[:,1]>q[1])*(Q[:,1]<g('pescoco')[1])*(ruido(Q+4,1.3,1)>.56); return mix(mix(k,hexa('#d89a80'),cic*.5),hexa('#ffb060'),m), m
    B.parte('corpo', b, t_pele('#8a4a34','#3e1c18','#a8402c',.5,olho), 3000, 520, rel=r_pele(e,.005), vox=.019)
    f = Barro(); f.ell(r+E(0,-.01,0),Z(.17,.14,.145),.05*e); a, k_, h, t = g('coxaE'), g('canelaE'), g('peE'), g('dedoE'); f.cap(a,k_,.128*e,.085*e,.05*e); f.ell(a*.6+k_*.4+E(.012,.0,-.02),Z(.11,.17,.13),.05*e); f.cap(k_,h,.078*e,.05*e,.04*e); f.ell(k_*.6+h*.4+E(0,-.02,-.02),Z(.07,.1,.078),.04*e); f.cap(h,t+E(0,.1,0),.05*e,.043*e,.03*e); f.ell(t+E(0,.1,.0),Z(.064,.05,.068),.02*e)
    B.parte('pelo', f, t_pelo('#170c0a','#6a3422'), 1500, 330, rel=r_pelo(.1*e,50.,.012*e,lambda Q: np.tile(A(0,-1.,-.35),(len(Q),1))), vox=.022)
    k = Barro(); casco(B,k,1.25); B.parte('casco', k, t_liso('#2a201a','#0c0806','#8a7a62'), 180, 90, osso='peE', rel=r_osso(e), vox=.015, lustro=.35)
    h = Barro(); h.tubo([c+E(.055,.14,-.01),c+E(.13,.18,-.03),c+E(.22,.19,-.01),c+E(.285,.25,.06),c+E(.29,.35,.12)],[.042*e,.042*e,.036*e,.024*e,.004*e],.01*e,6); B.parte('chifre', h, t_liso('#a08a62','#2a1a0e','#f0e0b8',lambda Q,N,k,gl,c_,ao: (mix(k,hexa('#1c1008'),ss(np.linalg.norm(Q-c,axis=1),.3*e,.42*e)*.8), gl)), 420, 140, osso='cabeca', rel=r_osso(e), vox=.015, lustro=.3)
    n = Barro(False); [n.cap(c+E(.026*math.cos(a),-.072+.03*math.sin(a),.235),c+E(.026*math.cos(a+.55),-.072+.03*math.sin(a+.55),.235),.0062*e,.0062*e,.002) for a in np.arange(0,6.2,.55)]; B.parte('argola', n, t_metal(pat=.1), 130, 50, osso='cabeca', lustro=1., vox=.009, folga=.03)
    for i in range(16): t = i/15; an = (i*2.4)%6.28; B.lamina('pescoco' if i < 9 else 'peito', p+E(.1*math.sin(an),.34-.26*t,-.1-.1*t+.05*math.cos(an)), E(.05*math.sin(an),-.05-.03*t,-.13), (0,1,-.3), .09*e, '#140a08,#6a2c1c', E(0,-.09,-.0))
    for i in range(3): B.lamina('pescoco', p+E(.05+.05*i,.27-.03*i,.06), E(.04,-.12,.04), (.4,.1,1), .08*e, '#140a08,#6a2c1c', E(0,-.05,-.03), par=True)
    B.junta('cauda1','raiz',r+E(0,.03,-.13)); B.junta('cauda2','cauda1',r+E(0,-.12,-.27)); B.junta('cauda3','cauda2',r+E(0,-.32,-.3)); v = Barro(False); v.tubo([r+E(0,.03,-.11),r+E(0,-.02,-.22),r+E(0,-.17,-.28),r+E(0,-.34,-.3)],[.024*e,.018*e,.014*e,.011*e],.01*e,4); B.parte('cauda', v, t_pele('#7a3e2c','#3e1c18'), 150, 80, rel=r_pele(e), vox=.016)
    for i in range(5): a = i*1.256; B.espinho('cauda3', r+E(0,-.33,-.3), E(.03*math.cos(a),-.13,.03*math.sin(a)), .02*e, '#140a08,#6a2c1c', E(0,-.02,0), 3)
    f = Barro(); [f.box(r+E(.175*math.sin(a),-.09,.16*math.cos(a)),Z(.05,.12+.02*(i%2),.013),.01*e,.008*e,gira(-10*math.cos(a),math.degrees(a),9*math.sin(a))) for i,a in enumerate((0,.7,1.4))]; f.cap(r+E(0,.02,0),r+E(0,.065,0),.178*e,.172*e,.012*e); f.ell(r+E(0,-.0,0),Z(.148,.3,.135),.01*e,op=1); f.box(r+E(0,.16,0),Z(.4,.08,.4),.002,.004,op=1); f.ell(r+E(0,.04,.17),Z(.05,.05,.03),.01*e)
    def selo(Q,N,k,gl,c_,ao): d = np.hypot(Q[:,0],Q[:,1]-r[1]-.04*e)/e; m = (Q[:,2]>.15*e)*((np.abs(d-.03)<.005)|(d<.012)); return mix(k,hexa('#ff9050'),m*.7), m*.9
    B.parte('cinto', f, t_metal('#5a2c18','#e0a860','#180a06','#4a2418',.5,selo), 620, 190, osso='raiz', rel=r_metal(e), lustro=.6, vox=.021)
    v = Barro(); bracel(B,v,1.6); B.parte('bracel', v, t_metal(pat=.5), 220, 110, osso='antebE', rel=r_metal(e), lustro=.95, vox=.018)
    v = Barro(False); a = A(-g('bracoE')[0],*g('bracoE')[1:]); [v.ell(a+E(-.03-.03*i,.045-.055*i,0),Z(.128-.008*i,.07,.128-.006*i),.008*e,gira(0,0,24+14*i)) for i in range(3)]; v.ell(a+E(.02,-.085,0),Z(.108,.135,.108),.006*e,op=1); B.parte('ombro', v, t_metal(pat=.4), 420, 170, osso='bracoD', rel=r_metal(e), lustro=.95, vox=.02)
    for i in range(3): B.espinho('bracoD', a+E(-.06-.03*i,.1-.045*i,0), E(-.07-.03*i,.1-.035*i,0), .03*e, '#3a2a1c,#f0d8a0', E(0,.04,0), 5, lustro=.9)
    B.junta('arma','maoD',g('maoD')+E(0,-.055,.0)); w = Barro(False); w.cap((0,-.55*e,0),(0,.62*e,0),.021*e,.021*e,.004); w.cap((0,.62*e,0),(0,.76*e,0),.03*e,.004*e,.01*e); w.cap((0,-.56*e,0),(0,-.63*e,0),.034*e,.012*e,.01*e); w.box((0,.5*e,0),Z(.036,.06,.05),.012*e,.01*e)
    for s_ in (1,-1): w.ell((0,.5*e,s_*.2*e),Z(.02,.24,.15),.006*e); 
    for s_ in (1,-1): w.ell((0,.76*e,s_*.1*e),Z(.2,.165,.115),.008*e,op=1); w.ell((0,.24*e,s_*.1*e),Z(.2,.165,.115),.008*e,op=1)
    w.cap((0,.44*e,0),(0,.56*e,0),.034*e,.034*e,.004); leva(w,g('arma'))
    def greg(Q,N,k,gl,c_,ao): d = (Q-g('arma'))/e; z = np.abs(d[:,2]); f_ = (np.abs(N[:,0])>.6)*(z>.06)*(z<.36)*(np.abs(d[:,1]-.5)<.2); u, v_ = ((z-.09)*22), ((d[:,1]-.5)*22); m = f_*(((np.abs(z-.255)<.006)|((np.abs(v_)<1.6)&(z<.24)&((np.maximum(np.abs((u%1.8)-.9),np.abs((v_%1.8)-.9))*4%1)>.6)))); fio = ss(z,.3,.345); return mix(mix(k,hexa('#fff0d0'),fio*.6),hexa('#ff7a3a'),m*.8), m*.95
    B.parte('labrys', w, t_metal('#5c4a3a','#e8d4b0','#140c08','#6a3a1a',.5,greg), 700, 280, osso='arma', rel=r_metal(e), lustro=.95, vox=.018)
    return B

def gorgona():
    B = Bicho('gorgona', 2.5, 'serpente', 1024, '#7dffb0'); H = 1.72; e = H/1.8; j = B.junta; B.esc = e; y0 = .72
    j('raiz',None,(0,y0+.28,0)); j('coluna','raiz',(0,y0+.45,0)); j('peito','coluna',(0,y0+.68,0)); j('pescoco','peito',(0,y0+.93,-.0)); j('cabeca','pescoco',(0,y0+1.03,.02)); B.par('braco','peito',(.165,y0+.87,0)); B.par('anteb','braco',(.33,y0+.63,-.02)); B.par('mao','anteb',(.46,y0+.42,.08)); g = lambda n: J(B, n); c = g('cabeca'); p, q, r = g('peito'), g('coluna'), g('raiz')
    pts = [(0,y0+.28,0),(0,y0+.02,-.0),(0,y0-.24,-.05),(0,y0-.46,-.22),(0,.19,-.52),(0,.175,-.9),(0,.16,-1.3),(0,.14,-1.72),(0,.115,-2.15),(0,.09,-2.58),(0,.06,-3.0),(0,.03,-3.4)]; rs = [.135,.165,.19,.2,.195,.18,.16,.135,.108,.08,.05,.012]
    for i in range(1,11): j('c%d'%i, 'raiz' if i == 1 else 'c%d'%(i-1), pts[i])
    b = Barro(); b.tubo(pts,rs,.05,3); b.ell(r+A(0,.0,0),(.155,.13,.12),.06)
    b.ell(q+A(0,.05,0),(.105,.17,.085),.05); b.ell(p+A(0,.02,-.005),(.135,.17,.1),.05); b.ell(p+A(.062,.045,.075),(.062,.062,.058),.02); b.cap(p+A(0,.13,0),c+A(0,.02,0),.06,.044,.04); b.cap(g('pescoco')+A(.02,-.02,-.01),g('bracoE')+A(-.01,.02,0),.045,.045,.04)
    a, k, h = g('bracoE'), g('antebE'), g('maoE'); b.ell(a,(.055,.06,.055),.03); b.cap(a,k,.042,.034,.03); b.cap(k,h,.036,.024,.03); d = (h-k)/np.linalg.norm(h-k); b.ell(h+d*.04,(.028,.045,.036),.02); [b.tubo([h+d*.07+A(0,0,.028-.019*i),h+d*.12+A(-.008,0,.034-.023*i),h+d*.15+A(-.03,-.01,.034-.022*i)],[.0105,.009,.005],.005) for i in range(4)]
    b.ell(c+A(0,.075,-.005),(.075,.092,.092),.02); b.ell(c+A(0,.025,.04),(.05,.058,.055),.025); b.cap(c+A(0,.095,.088),c+A(0,.05,.105),.011,.013,.012); b.cap(c+A(.012,.105,.085),c+A(.06,.112,.058),.014,.01,.01); b.ell(c+A(.032,.082,.088),(.019,.011,.02),.006,op=1); b.ell(c+A(0,.012,.098),(.026,.006,.02),.004,op=1); b.ell(c+A(0,.004,.085),(.026,.01,.018),.008); b.ell(c+A(.05,.05,.05),(.022,.02,.025),.012)
    def pinta(Q,N,k,gl,c_,ao):
        x, y, z = np.abs(Q[:,0]), Q[:,1], Q[:,2]; rosto = ss(y,q[1]+.04,q[1]+.2); d_ = np.linalg.norm(np.column_stack([x,y,z])-(c+A(.032,.082,.082)),axis=1); m = 1-ss(d_,.009,.02); s = np.maximum(0,-z+.0); fx = ss(np.sin(z*11+ruido(Q,3.,2)*4),.3,.8)*ss(N[:,1],-.2,.6)*(1-rosto); k = mix(k,hexa('#101c1c'),fx*.7)
        pl = hexa('#9db08a'); k2 = mix(pl,hexa('#4a6a58'),ss(ruido(Q,7.,3),.4,.65)*.6+.3*ss(np.abs(N[:,0]),.4,1)); k2 = k2*(.75+.35*ao)[:,None]; k = mix(k,k2,rosto*.9); boca = np.linalg.norm((np.column_stack([x,y,z])-(c+A(0,.012,.095)))/A(.03,.012,.025),axis=1); k = mix(k,hexa('#4a1426'),1-ss(boca,.7,1.1)); som_ = np.linalg.norm((np.column_stack([x,y,z])-(c+A(.034,.085,.08)))/A(.034,.022,.03),axis=1); k = mix(k,hexa('#17332a'),(1-ss(som_,.6,1.2))*.8); return mix(k,hexa('#e8ffd0'),m), np.clip(m+.4*np.exp(-(np.abs(ruido(Q,6.,2)-.5)/.012)**2)*(1-rosto)*ss(y,.2,.9),0,1)
    fl = lambda Z: np.where((Z[:,2] < -.3)[:,None], A(0,-.1,-1.), A(0,-1.,-.1))
    B.parte('corpo', b, lambda Q,N,h,c_,ao,cel: pinta(Q,N,*t_escama('#1d4a3e','#3f7a5c','#c8b27a')(Q,N,h,c_,ao,cel),c_,ao), 3900, 640, rel=r_escama(lambda v: np.where(v[:,1]>q[1]+.12,.02,np.clip(.052-.012*np.maximum(0,-v[:,2]-1),.022,.06)),.35,fl), amp=.75, vox=.0125, ao=.2)
    # diadema, peitoral de bronze e braceletes
    v = Barro(); v.ell(p+A(.063,.045,.082),(.066,.062,.056),.008); v.ell(p+A(0,-.02,.05),(.12,.045,.07),.02); v.ell(p+A(0,.03,-.02),(.128,.2,.112),.004,op=1); v.tubo([p+A(.0,.1,.1),p+A(.07,.13,.07),p+A(.12,.175,.0)],[.012]*3,.008,3); B.parte('peitoral', v, t_metal(pat=.5), 420, 150, osso='peito', rel=r_metal(), lustro=1., vox=.009)
    v = Barro(); bracel(B,v,.95); v.ell(a+A(.02,-.07,.0),(.0535,.02,.0535),.004,gira(0,0,-30)); B.parte('bracel', v, t_metal(pat=.4), 240, 96, osso='antebE', rel=r_metal(), lustro=1., vox=.009)
    v = Barro(); v.tubo([c+A(0,.15,.08),c+A(.05,.145,.06),c+A(.078,.12,.01)],[.013,.01,.008],.004,3); v.cap(c+A(0,.15,.08),c+A(0,.2,.075),.016,.004,.01); B.parte('diadema', v, t_metal(pat=.1,extra=lambda Q,N,k,gl,c_,ao: (k, (np.linalg.norm(Q-(c+A(0,.155,.094)),axis=1)<.012)*1.)), 130, 70, osso='cabeca', rel=r_metal(), lustro=1., vox=.007)
    # cabeleira: cinco pares de serpentes
    cob = Barro(); C5 = [(.02,.17,.02,.35,1.0),(.05,.16,-.02,.85,.95),(.075,.12,-.03,1.3,.9),(.07,.07,-.06,1.8,.95),(.035,.12,-.085,.6,1.05)]
    for i,(x,y,z,a_,L) in enumerate(C5):
        o = c+A(x,y,z); dr = A(math.sin(a_),math.cos(a_),-.35 if i<4 else -.9); dr /= np.linalg.norm(dr); m1 = o+dr*.13*L+A(0,.03,0); m2 = m1+dr*.11*L+A(.03,.03,.05); fim = m2+A(.03,.015,.09); B.par('h%d'%i,'cabeca',o); B.par('k%d'%i,'h%d'%i,m1); cob.tubo([o-dr*.03,o+dr*.07*L,m1,m2],[.027,.026,.023,.017],.006,4); cob.ell(m2+A(.012,.01,.03),(.024,.017,.036),.012); cob.ell(m2+A(.02,.01,.065),(.015,.011,.02),.01)
    def cobra(Q,N,k,gl,c_,ao): 
        m = np.zeros(len(Q))
        for i,(x,y,z,a_,L) in enumerate(C5):
            m2 = J(B,'k%dE'%i); dr = A(math.sin(a_),math.cos(a_),-.35 if i<4 else -.9); dr /= np.linalg.norm(dr); ot = m2+dr*.11*L+A(.03,.03,.05)+A(.012,.02,.045); X = np.column_stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]]); m = np.maximum(m,1-ss(np.abs(np.linalg.norm(X-ot,axis=1)-.018),.0,.006)*1-(X[:,1]<ot[1])*1.)
        return mix(k,hexa('#e8ffc0'),np.clip(m,0,1)), np.clip(m,0,1)
    B.parte('cobras', cob, t_escama('#17403a','#4a8a5a','#c8b27a',extra=cobra), 1100, 200, rel=r_escama(.013,.3), amp=.7, vox=.0072, ao=.12)
    for i in range(12): z = -.35-i*.23; B.lamina('c%d'%min(10,3+int(i*.62+.3)), (0,.36-.02*i if i else .42,z), (0,.13-.007*i,-.1), (1,0,0), .1-.004*i, '#17332a,#c84a5a', (0,.0,-.05))
    for i in range(4): B.espinho('maoE', g('maoE')+d*.145+A(-.03,-.01,.034-.022*i), d*.05+A(-.02,0,0), .007, '#2a2016,#e8dcae', (-.01,0,0), 3, par=True)
    for i in range(5): B.lamina('cabeca', c+A(.075,.16-.045*i,-.05), (.13+.02*i,.17-.08*i,-.1), (.4,0,1), .1, '#5a1a30,#ff8a6a', (.03,.02,-.04), par=True, elite=1, brasa=.35)
    return B

def harpia():
    B = Bicho('harpia', 1.85, 'alada', 512, '#6ad0ff'); e = humano(B, 1.5, .135, .07, abre=.14, cab=(0,1.62,.05), cunha=.03, perna=.98); g = lambda n: J(B, n); c = g('cabeca'); p, q, r = g('peito'), g('coluna'), g('raiz'); B.par('asa','peito',(.11,p[1]+.14,-.09)); B.par('ponta','asa',(.46,p[1]+.36,-.16)); B.par('pena','ponta',(.95,p[1]+.42,-.14)); B.junta('cauda','raiz',r+A(0,-.02,-.1))
    b = Barro(); b.ell(p+A(0,.02,0),(.125,.15,.1),.05); b.ell(q+A(0,.02,0),(.088,.13,.075),.05); b.ell(r,(.115,.1,.095),.05); b.ell(p+A(.055,.04,.075),(.055,.055,.05),.02); b.cap(p+A(0,.12,.0),c+A(0,.02,0),.05,.042,.03)
    a, k, h = g('bracoE'), g('antebE'), g('maoE'); b.ell(a,(.05,.052,.048),.03); b.cap(a,k,.036,.03,.02); b.cap(k,h,.03,.021,.02); d = (h-k)/np.linalg.norm(h-k); b.ell(h+d*.03,(.024,.036,.03),.015); [b.tubo([h+d*.05+A(0,0,.022-.016*i),h+d*.09+A(-.006,0,.028-.02*i),h+d*.115+A(-.025,-.008,.027-.019*i)],[.009,.0078,.004],.004) for i in range(4)]
    b.ell(c+A(0,.07,-.005),(.068,.082,.085),.02); b.ell(c+A(0,.03,.035),(.045,.05,.05),.02); b.tubo([c+A(0,.09,.07),c+A(0,.07,.115),c+A(0,.035,.135)],[.026,.02,.004],.012,3); b.cap(c+A(.014,.1,.075),c+A(.062,.115,.045),.014,.01,.01); b.ell(c+A(.036,.08,.072),(.016,.011,.02),.006,op=1)
    B.par('garra','pe',J(B,'dedoE')); f = g('coxaE'); kn, tz = g('canelaE'), g('peE')
    b.cap(f,kn,.082,.045,.03); b.ell(f*.65+kn*.35,(.07,.12,.075),.03); b.cap(kn,tz,.03,.02,.02); [b.tubo([tz+A(0,-.02,.0),tz+A(s_*.035,-.05,.05 if s_ != 9 else -.05),tz+A(s_*.06,-.055,.11)],[.018,.0155,.012],.006,3) for s_ in (-1,0,1)]; b.tubo([tz+A(0,-.02,0),tz+A(0,-.045,-.05),tz+A(0,-.055,-.085)],[.017,.014,.011],.006,2)
    s1,s2,s3 = g('asaE'),g('pontaE'),g('penaE'); b.cap(s1,s2,.042,.03,.03); b.cap(s2,s3,.03,.016,.02)
    def pin(Q,N,k,gl,c_,ao): x = np.abs(Q[:,0]); y = Q[:,1]; pen = ss(ruido(Q,9.,2)+.8*ss(c[2]+.045-Q[:,2],0,.05)*(y>c[1]+.0)+.7*ss(y,c[1]+.095,c[1]+.13)+.9*ss(r[1]+.05-y,0,.12)-.9*ss(r[1]-.45-y,0,.05)+.9*(x>.3)*(y>p[1]+.12)+.8*ss(-(Q[:,2]+.03),0,.05)*(y>q[1])*(y<p[1]+.16),.75,.95); k = mix(k,hexa('#243247')*(.7+.7*ruido(Q*A(1,.3,1),60.,2))[:,None],pen); per = ss(r[1]-.42-y,0,.05); k = mix(k,hexa('#a8823c')*(.6+.6*ruido(Q*A(.2,1,.2),70.,2))[:,None],per); bico = ss(Q[:,2],c[2]+.085,c[2]+.11)*(y>c[1]); k = mix(k,hexa('#2a2420'),bico); d_ = np.linalg.norm(np.column_stack([x,y,Q[:,2]])-(c+A(.036,.08,.07)),axis=1); m = 1-ss(d_,.007,.016); k = mix(k,hexa('#10202c'),(1-ss(d_,.015,.034))*.8); return mix(k,hexa('#d8f4ff'),m), m
    B.parte('corpo', b, t_pele('#a8a0a8','#5a5a70','#6a4a5a',.35,pin), 2500, 300, rel=r_pele(), vox=.0092)
    cs = ['#101826,#3c5a80','#16223a,#5a86ac','#2a1c2c,#8fb8d0']
    def pt(t): return s1*(1-t*2)+s2*t*2 if t < .5 else s2*(2-2*t)+s3*(2*t-1)
    for lay,(n_,L,w_,dz) in enumerate([(13,.62,.15,-.012),(12,.36,.13,.012),(10,.2,.11,.032)]):
        for i in range(n_):
            t = (i+.4)/n_; o = pt(t); an = -1.75+1.5*t**1.5+(.1 if lay else 0); l = L*(.72+.5*math.sin(t*2.6)); os = 'asaE' if t < .46 else 'pontaE' if t < .86 else 'penaE'
            B.lamina(os, o+A(0,.0,dz), (math.cos(an)*l,math.sin(an)*l,-.05*l), (0,0,1), w_*(.85+.3*t), cs[lay], (.05*l,-.03*l,-.12*l), par=True)
    for i in range(4): B.lamina('penaE', s3+A(0,0,-.01), (.34-.05*i,.1-.14*i,-.03), (0,0,1), .11, cs[1], (.05,-.06,-.03), par=True)
    for i in range(7): a_ = (i-3)*.24; B.lamina('cauda', r+A(.02*(i-3),-.03,-.1), (.32*math.sin(a_),-.3,-.36), (0,1,-.8), .13, cs[0 if i%2 else 1], (0,.03,-.1))
    for i in range(9): a_ = -1.2+i*.3; B.lamina('cabeca', c+A(.05*math.sin(a_),.12+.03*math.cos(a_),-.03), (.11*math.sin(a_),.13*math.cos(a_)+.03,-.13), (.0,.6,.8), .055, cs[1 if i%2 else 2], (0,.0,-.08))
    for i in range(8): a_ = i/8*6.283; B.lamina('raiz', r+A(.09*math.sin(a_),.0,.075*math.cos(a_)), (.05*math.sin(a_),-.2,.05*math.cos(a_)), (math.sin(a_),0,math.cos(a_)), .1, cs[1 if i%2 else 0], (0,-.02,0))
    for s_ in (-1,0,1): B.espinho('peE', tz+A(s_*.06,-.055,.11), (s_*.012,-.03,.055), .012, '#1a1410,#c8b890', (0,-.03,-.01), 4, par=True)
    B.espinho('peE', tz+A(0,-.055,-.085), (0,-.03,-.045), .012, '#1a1410,#c8b890', (0,-.02,0), 4, par=True); [B.espinho('maoE', h+d*.11+A(-.025,-.008,.027-.019*i), d*.05+A(-.02,0,.0), .0065, '#1a1410,#c8b890', (-.01,0,0), 3, par=True) for i in range(4)]
    for i in range(3): B.lamina('cabeca', c+A(.03+.02*i,.13,-.01), (.1+.06*i,.2-.04*i,-.12), (0,.3,1), .07, '#401828,#ff7a5a', (.03,.02,-.06), par=True, elite=1, brasa=.4)
    for i in range(6): B.lamina('pontaE', s2*(1-i/6)+s3*(i/6)+A(0,.0,.02), (.02+.02*i,.16+.02*i,.02), (0,0,1), .07, '#401828,#ff7a5a', (.05,.03,0), par=True, elite=1, brasa=.35)
    return B

# ---------------------------------------------------------------- quatro patas
def quadru(B, H, comp, larg, cab, casco=False, cauda=None, tras=.05):
    """H = altura da cernelha; comp = distancia entre os pares de patas"""
    j = B.junta; f, t = comp*.5, -comp*.5; B.esc = H; j('raiz',None,(0,H*.93,t+.06*H)); j('coluna','raiz',(0,H*.93,-.0)); j('peito','coluna',(0,H*.92,f*.72)); j('pescoco','peito',(0,H*1.02,f+.12*H)); j('cabeca','pescoco',cab); j('mandib','cabeca',(0,cab[1]-.05*H,cab[2]+.03*H))
    B.par('braco','peito',(larg*.5,H*.74,f)); B.par('anteb','braco',(larg*.56,H*.46,f-.09*H)); B.par('mF','anteb',(larg*.56,H*.13,f+.0*H)); B.par('dF','mF',(larg*.57,.02*H,f+.12*H))
    B.par('coxa','raiz',(larg*.42,H*.78,t+.02*H)); B.par('canela','coxa',(larg*.52,H*.48,t+.14*H+tras*0)); B.par('mT','canela',(larg*.52,H*.27,t-.13*H-tras)); B.par('dT','mT',(larg*.53,.02*H,t-.0*H))
    for i,q in enumerate(cauda or []): j('cauda%d'%(i+1),'raiz' if i == 0 else 'cauda%d'%i,q)
    return lambda n: J(B, n)
def fera(B, b, m=1., peito=1., barriga=1., coxa=1., patas=1., K=.06, pesc=True):
    H = B.esc; g = lambda n: J(B, n); k = K*H; L = g('bracoE')[0]*2; E = lambda *v: A(*v)*H; r, c, p = g('raiz'), g('coluna'), g('peito')
    b.ell(p+E(0,-.17,.0),(L*.62*peito,.3*H*peito,.33*H),k*2); b.ell(c+E(0,-.13,0),(L*.52*barriga,.22*H*barriga,.36*H),k*2); b.ell(r+E(0,-.1,.02),(L*.52,.23*H,.27*H),k*2); pesc and b.cap(p+E(0,.0,-.1),g('pescoco'),.2*H*peito,.17*H*peito,k*2) and b.cap(g('pescoco'),g('cabeca'),.17*H*peito,.125*H,k*1.5); b.cap(r+E(0,.0,0),p+E(0,.02,-.1),.09*H,.1*H,k)
    a, e, w, t = g('bracoE'), g('antebE'), g('mFE'), g('dFE'); b.ell(a+E(-.01,.02,0),(.12*H*m,.2*H*m,.15*H*m),k); b.cap(a,e,.1*H*m,.072*H*m,k*.8); b.cap(e,w,.066*H*m,.042*H*m,k*.6); b.ell(e*.7+w*.3+E(.005,0,.015),(.06*H*m,.11*H,.062*H*m),k*.6)
    A1, k1, h1, t1 = g('coxaE'), g('canelaE'), g('mTE'), g('dTE'); b.ell(A1*.6+k1*.4+E(-.01,.03,-.02),(.115*H*m*coxa,.22*H*m*coxa,.19*H*m*coxa),k); b.cap(A1,k1,.13*H*m*coxa,.075*H*m,k); b.cap(k1,h1,.068*H*m,.04*H*m,k*.6); b.ell(k1*.7+h1*.3+E(0,0,-.03),(.052*H*m,.09*H,.06*H*m),k*.6); b.cap(h1,t1*.8+h1*.2,.042*H*m,.04*H*m,k*.5)
    for W,T in ((w,t),(t1*.75+h1*.25,t1)):
        b.ell((W+T)/2+E(0,.02,.01),(.062*H*patas,.045*H,.085*H*patas),k*.5); [b.cap(T+E(-.045+.03*i,.022,-.03)*A(patas,1,patas),T+E(-.052+.035*i,.02,.035-.01*abs(i-1.5))*A(patas,1,patas),.025*H*patas,.021*H*patas,.01*H) for i in range(4)]
    return b
def garras(B, cor, m=1., n=4):
    H = B.esc
    for o,T in (('mFE','dFE'),('mTE','dTE')):
        for i in range(n): B.espinho(o, J(B,T)+A(-.052+.035*i,.02,.05-.01*abs(i-1.5))*H*m, A(-.004+.003*i,-.0,.06)*H*m, .014*H*m, cor, A(0,-.03,0)*H*m, 4, par=True)
def _juba(B, osso, centro, raio, n, comp, larg, cor, dz=-.5, y=0., a0=0., par=False, elite=0, brasa=0., achat=1.):
    for i in range(n): a = a0+i/n*6.283; d = A(math.sin(a),math.cos(a)*achat,0); B.lamina(osso, A(*centro)+d*raio, d*comp+A(0,y,dz*comp), (0,0,1), larg, cor, (0,-.25*comp,-.35*comp), elite=elite, brasa=brasa)

def lobo():
    B = Bicho('lobo', 1.52, 'quadrupede', 512, '#b05aff'); H = 1.0; g = quadru(B,H,1.0,.36,(0,1.12,.86),cauda=[(0,.9,-.62),(0,.82,-.86),(0,.86,-1.1)]); c = g('cabeca'); b = Barro(); fera(B,b,.95,1.0,.82,.95,1.)
    b.ell(c+A(0,.03,.02),(.115,.105,.14),.05); b.cap(c+A(0,.02,.09),c+A(0,-.02,.31),.068,.04,.04); b.ell(c+A(0,-.008,.33),(.028,.024,.028),.012); b.cap(c+A(.04,.075,.12),c+A(.085,.085,.03),.028,.028,.02); b.ell(c+A(.062,.05,.12),(.02,.013,.022),.008,op=1); b.ell(c+A(.08,-.02,.02),(.05,.06,.075),.03); b.box(c+A(0,-.09,.2),(.2,.052,.25),.004,.012,op=1); b.tubo([c+A(.06,.09,-.02),c+A(.095,.19,-.05),c+A(.1,.27,-.075)],[.045,.034,.005],.015,3); b.ell(c+A(.092,.18,-.02),(.018,.055,.02),.01,op=1); b.tubo([g('raiz')+A(0,.02,-.12),g('cauda1'),g('cauda2'),g('cauda3'),g('cauda3')+A(0,.08,-.18)],[.06,.075,.1,.09,.01],.04,4)
    def olho(Q,N,k,gl,c_,ao): x = np.abs(Q[:,0]); X = np.column_stack([x,Q[:,1],Q[:,2]]); d = np.linalg.norm(X-(c+A(.062,.05,.115)),axis=1); m = 1-ss(d,.01,.02); nar = ss(Q[:,2],c[2]+.315,c[2]+.335); k = mix(k,hexa('#08060a'),np.clip(nar+.8*(1-ss(d,.018,.035)),0,1)); fe = np.exp(-(np.abs(ruido(Q,3.4,2)-.5)/.012)**2)*ss(Q[:,1],.55,.8)*(Q[:,2]<c[2]-.1)*(ruido(Q+3,1.5,1)>.5); return mix(k,hexa('#e8c0ff'),np.clip(m+fe*.4,0,1)), np.clip(m+fe*.75,0,1)
    fx = lambda Q: np.where((Q[:,1]<.55)[:,None],A(0,-1.,-.1),A(0,-.35,-1.))
    B.parte('corpo', b, t_pelo('#0c0a10','#4c4656','#8a8292',olho), 2700, 330, rel=r_pelo(.1,100.,.013,fx), amp=1.1, vox=.0125)
    m = Barro(); m.cap(c+A(0,-.06,.05),c+A(0,-.075,.28),.05,.03,.03); m.cap(c+A(.055,-.05,.02),c+A(.025,-.07,.24),.03,.018,.02); m.box(c+A(0,.03,.2),(.2,.073,.25),.004,.012,op=1); B.parte('mandib', m, t_pelo('#0c0a10','#3c3644',extra=lambda Q,N,k,gl,c_,ao: (mix(k,hexa('#6a1a2a'),ss(N[:,1],.4,.8)), gl)), 260, 100, osso='mandib', rel=r_pelo(.08,110.,.008), vox=.008)
    n = Barro(); n.ell(c+A(0,.075,.1),(.075,.045,.14),.02); n.cap(c+A(0,.06,.18),c+A(0,.025,.31),.042,.026,.02); n.cap(c+A(.045,.1,.11),c+A(.095,.12,-.03),.022,.014,.015); n.ell(c+A(.062,.05,.125),(.028,.022,.03),.006,op=1); n.ell(c+A(0,.03,.1),(.072,.05,.2),.006,op=1); n.box(c+A(0,-.05,.2),(.2,.07,.3),.002,.006,op=1); B.parte('mascara', n, t_liso('#cfc4a4','#4a3c30','#f0e8cc'), 360, 110, osso='cabeca', rel=r_osso(), vox=.0075, lustro=.15)
    for s_ in (0,1): [B.espinho('cabeca' if not s_ else 'mandib', c+A(.05-.028*(t/3)**1.5,-.045 if not s_ else -.055,.1+.065*t), (0,(-.045 if t in(2,3) else -.025)*(1 if not s_ else -1)*(1.3 if t == 3 else 1),.004), .009, '#b8a67a,#fff6dc', (0,0,-.006), 4, par=True) for t in range(4)]
    for i in range(4): _juba(B,'pescoco' if i < 3 else 'peito',(0,1.04-.05*i,.74-.12*i),.12+.03*i,9 if i<3 else 10,.17+.015*i,.1,'#08060a,#5a5068' if i%2 else '#0c0a10,#7a6c8a',-.9,a0=.35*i)
    for i in range(9): z = .3-.13*i; B.lamina('peito' if z>.15 else 'coluna' if z>-.25 else 'raiz', (0,.99+.03*math.sin(i),z), (0,.13,-.12), (1,0,0), .11, '#08060a,#5a5068', (0,-.03,-.08))
    for i in range(4): B.espinho('peito' if i < 2 else 'coluna', (0,1.02,.28-.17*i), (0,.13-.015*i,-.07), .024, '#5a4c3c,#e8dcb8', (0,.0,-.05), 5)
    for i in range(7): a = i*.9; B.lamina('cauda3', g('cauda3')+A(.05*math.sin(a),.05*math.cos(a),0), (.07*math.sin(a),.07*math.cos(a)+.06,-.2), (math.sin(a),math.cos(a),0), .09, '#0c0a10,#6a5c7a', (0,.03,-.03))
    for i in range(11): t = i/10; B.lamina('peito', (.14*math.sin((i-5)*.4),.76-.03*(i%3),.62+.04*math.cos((i-5)*.4)), (.014*(i-5),-.17,.05), (.12*(i-5),.2,1), .09, '#08060a,#6a5f78', (0,-.03,-.05))
    for s_ in range(5): B.lamina('coxaE', (.2,.8-.07*s_,-.42-.03*s_), (.05,-.06,-.14), (1,.3,.2), .1, '#0c0a10,#5a5068', (0,-.04,-.03), par=True); B.lamina('bracoE', (.2,.86-.08*s_,.42), (.05,-.08,-.12), (1,.3,.2), .1, '#0c0a10,#5a5068', (0,-.05,-.03), par=True)
    garras(B,'#1a1410,#d8ccaa'); B.espinho('cabeca', c+A(.075,.12,-.01), (.09,.12,-.1), .022, '#5a4c3c,#e8dcb8', (.0,.05,-.05), 5, par=True, elite=1); [B.espinho('peito', (.13+.03*i,.98-.05*i,.3-.1*i), (.1,.13-.03*i,-.06), .026, '#5a4c3c,#e8dcb8', (0,.04,-.05), 5, par=True, elite=1) for i in range(3)]
    return B

def lepus():
    B = Bicho('lepus', 2.55, 'quadrupede', 512, '#ffc23c', salto=1); H = 1.32; g = quadru(B,H,1.25,.62,(0,1.56,.98),cauda=[(0,1.16,-.86)],tras=.08); c = g('cabeca'); b = Barro(); fera(B,b,.92,1.1,1.25,1.5,1.25)
    b.ell(c+A(0,.03,.0),(.19,.185,.22),.08); b.ell(c+A(0,-.03,.18),(.125,.115,.15),.07); b.ell(c+A(.065,-.05,.27),(.07,.06,.06),.03); b.ell(c+A(0,.02,.32),(.032,.024,.02),.012); b.ell(c+A(.15,.055,.12),(.035,.032,.04),.014,op=1); b.cap(c+A(.08,.12,.16),c+A(.18,.13,.03),.035,.03,.03); b.box(c+A(0,-.078,.3),(.004,.05,.06),.002,.012,op=1)
    b.tubo([c+A(.08,.15,-.05),c+A(.13,.42,-.14),c+A(.2,.72,-.26),c+A(.23,.95,-.38)],[.065,.085,.07,.012],.03,5); b.ell(c+A(.155,.52,-.1),(.036,.3,.055),.02,gira(-14,0,-14),op=1); b.ell(g('cauda1')+A(0,.0,-.06),(.13,.14,.14),.05)
    def olho(Q,N,k,gl,c_,ao):
        x = np.abs(Q[:,0]); X = np.column_stack([x,Q[:,1],Q[:,2]]); d = np.linalg.norm(X-(c+A(.148,.055,.125)),axis=1); m = 1-ss(d,.016,.03); ore = ss(Q[:,1],c[1]+.25,c[1]+.35)*ss(N[:,2],.2,.7); k = mix(k,hexa('#a8604a'),ore*.75); k = mix(k,hexa('#1a0e06'),np.clip(.85*(1-ss(d,.028,.05)),0,1)); est = np.zeros(len(Q))
        pts = [A(.4,.95,-.55),A(.42,1.15,-.3),A(.4,1.0,-.05),A(.38,1.28,.2),A(.36,1.05,.42),A(.3,1.4,.45)]
        for a_, b_ in zip(pts[:-1],pts[1:]): dd = b_-a_; t_ = np.clip((X[:,1:]-a_[1:])@dd[1:]/(dd[1:]@dd[1:]),0,1); est = np.maximum(est,.45*(1-ss(np.linalg.norm(X[:,1:]-a_[1:]-t_[:,None]*dd[1:],axis=1),.005,.011)))
        for a_ in pts: est = np.maximum(est,1-ss(np.linalg.norm(X[:,1:]-a_[1:],axis=1),.014,.028))
        est = est*(x > .2); return mix(k,hexa('#ffe2a0'),np.clip(m+est,0,1)), np.clip(m+est,0,1)
    fx = lambda Q: np.where((Q[:,1]>c[1]+.2)[:,None],A(0,1.,-.3),np.where((Q[:,1]<.6)[:,None],A(0,-1.,-.1),A(0,-.4,-1.)))
    B.parte('corpo', b, t_pelo('#3a2010','#b07c48','#e4cfa4',olho), 3100, 370, rel=r_pelo(.12,70.,.017,fx), amp=1.05, vox=.016)
    for s_ in (1,): B.espinho('mandib', c+A(.018,-.07,.3), (0,-.1,.012), .02, '#b8a67a,#fff6dc', (0,0,-.02), 4, .7, par=True)
    for i in range(3): _juba(B,'pescoco' if i < 2 else 'peito',(0,1.42-.07*i,.84-.15*i),.17+.04*i,11,.2,.13,'#3a2010,#caa06a' if i%2 else '#2a160a,#a87444',-.85,a0=.3*i)
    for i in range(6): a = i*1.05; B.lamina('cauda1', g('cauda1')+A(.09*math.sin(a),.09*math.cos(a),-.06), (.09*math.sin(a),.09*math.cos(a)+.04,-.12), (math.sin(a),math.cos(a),.2), .11, '#8a6a44,#fff0d0', (0,.04,-.02))
    v = Barro(); v.cap(g('peito')+A(0,-.05,.0),g('peito')+A(0,-.04,.07),.375,.36,.01); v.cap(g('peito')+A(0,-.05,-.1),g('peito')+A(0,-.04,.17),.355,.34,.004,op=1); B.parte('coleira', v, t_metal(pat=.3), 260, 90, osso='peito', rel=r_metal(1.4), lustro=1., vox=.016)
    # coroa do rei: galhada (so no Rei Lepus; a lebre comum nasce sem ela)
    h = Barro(); h.tubo([c+A(.05,.2,.06),c+A(.12,.38,.05),c+A(.27,.52,.0),c+A(.32,.74,.04)],[.036,.032,.026,.004],.01,5); h.tubo([c+A(.12,.38,.05),c+A(.13,.5,.16),c+A(.12,.62,.2)],[.026,.02,.004],.01,4); h.tubo([c+A(.25,.5,.0),c+A(.38,.55,.04),c+A(.46,.66,.08)],[.022,.018,.004],.01,4)
    B.parte('galhada', h, t_liso('#8a6a3c','#3a2410','#ffe6a8',lambda Q,N,k,gl,c_,ao: (mix(k,hexa('#ffdf90'),ss(np.linalg.norm(Q-c,axis=1),.5,.78)*.8), ss(np.linalg.norm(Q-c,axis=1),.52,.8)*.7)), 420, 120, osso='cabeca', rel=r_osso(1.3), vox=.012, lustro=.3, elite=1)
    for i in range(11): B.lamina('peito', (.2*math.sin((i-5)*.36),1.05-.05*(i%3),.93+.05*math.cos((i-5)*.36)), (.02*(i-5),-.24,.08), (.12*(i-5),.2,1), .13, '#8a6238,#f0d8a8', (0,-.05,-.08))
    for s_ in range(6): B.lamina('coxaE', (.36,1.12-.1*s_,-.5-.05*s_), (.07,-.08,-.18), (1,.3,.2), .14, '#3a2010,#c89a62', (0,-.05,-.04), par=True)
    garras(B,'#1a1410,#d8ccaa',1.2); return B

def quimera():
    B = Bicho('quimera', 3.3, 'quadrupede', 1024, '#ff7a26', pesado=1); H = 1.75; g = quadru(B,H,1.85,.72,(0,2.02,1.62),cauda=[(0,1.62,-1.16),(0,1.72,-1.6),(0,2.12,-1.92),(0,2.6,-1.92),(0,2.92,-1.62),(0,2.96,-1.3)]); c = g('cabeca'); K = H/1.32
    B.junta('bodeP','coluna',(0,1.9,.02)); B.junta('bodeN','bodeP',(0,2.5,.08)); B.junta('bodeC','bodeN',(0,3.04,.3)); o = g('bodeC'); b = Barro(); fera(B,b,1.02,1.12,.9,1.05,1.2)
    b.ell(c+A(0,.06,.0),(.24,.24,.28),.08); b.cap(c+A(0,.05,.15),c+A(0,.0,.38),.15,.125,.07); b.cap(c+A(.02,.16,.18),c+A(.012,.075,.44),.075,.062,.05); b.ell(c+A(.085,-.055,.42),(.1,.088,.085),.04); b.ell(c+A(0,.05,.5),(.075,.048,.045),.02); b.ell(c+A(.15,-.01,.1),(.09,.12,.12),.05); b.ell(c+A(0,-.13,.38),(.09,.05,.08),.04); b.cap(c+A(.05,.2,.24),c+A(.18,.17,.16),.05,.04,.04); b.ell(c+A(.115,.115,.255),(.04,.028,.045),.014,op=1); b.box(c+A(0,-.19,.35),(.4,.065,.4),.006,.02,op=1); b.tubo([c+A(.17,.2,-.05),c+A(.25,.33,-.08)],[.07,.05],.04,2)
    def olho(Q,N,k,gl,c_,ao): x = np.abs(Q[:,0]); X = np.column_stack([x,Q[:,1],Q[:,2]]); d = np.linalg.norm(X-(c+A(.115,.115,.245)),axis=1); m = 1-ss(d,.016,.036); nar = np.linalg.norm((X-(c+A(0,.03,.54)))/A(.07,.05,.05),axis=1); k = mix(k,hexa('#1c0c08'),np.clip(1-ss(nar,.7,1.1)+.85*(1-ss(d,.036,.066)),0,1)); esc = ss(-Q[:,2],.1,.6); fe = np.exp(-(np.abs(ruido(Q,1.8,2)-.5)/.012)**2)*ss(-Q[:,2],-.3,.4)*(ruido(Q+3,1.,1)>.48); k = mix(k,k*hexa('#c88a78'),esc*.6); return mix(k,hexa('#ffc070'),np.clip(m+fe*.5,0,1)), np.clip(m+fe*.8,0,1)
    fx = lambda Q: np.where((Q[:,1]<.95)[:,None],A(0,-1.,-.1),A(0,-.4,-1.))
    B.parte('corpo', b, t_pelo('#3c1c0c','#b8743a','#e6c08a',olho), 3500, 560, rel=r_pelo(.14,52.,.02,fx), amp=1.05, vox=.021)
    m = Barro(); m.cap(c+A(.09,-.14,.05),c+A(.045,-.16,.4),.06,.05,.05); m.ell(c+A(0,-.17,.42),(.09,.055,.08),.03); m.ell(c+A(0,-.17,.2),(.11,.05,.2),.04); m.box(c+A(0,.1,.25),(.4,.22,.5),.006,.02,op=1); B.parte('mandib', m, t_pelo('#3c1c0c','#c88a50','#e6c08a',lambda Q,N,k,gl,c_,ao: (mix(k,hexa('#7a1c1c'),ss(N[:,1],.4,.8)), gl)), 340, 140, osso='mandib', rel=r_pelo(.1,60.,.012), vox=.013)
    for t in range(4): B.espinho('cabeca', c+A(.075-.02*(t==3),-.11,.27+.065*t), (0,-.12 if t == 3 else -.05,.01), .022 if t == 3 else .015, '#b8a67a,#fff6dc', (0,0,-.02), 4, par=True); B.espinho('mandib', c+A(.07-.02*(t==3),-.13,.24+.06*t), (0,.095 if t == 3 else .045,.01), .018 if t == 3 else .013, '#b8a67a,#fff6dc', (0,0,-.01), 4, par=True)
    # cabeca de bode sobre o dorso
    d_ = Barro(); d_.tubo([(0,1.62,-.02),g('bodeP'),g('bodeN'),o+A(0,-.02,-.04)],[.24,.2,.15,.125],.08,4); d_.ell(o+A(0,.05,-.0),(.125,.13,.15),.05); d_.cap(o+A(0,.03,.1),o+A(0,-.06,.32),.085,.062,.04); d_.ell(o+A(0,-.075,.34),(.06,.045,.045),.02); d_.cap(o+A(.04,.12,.09),o+A(.1,.1,.04),.032,.03,.02); d_.ell(o+A(.088,.065,.1),(.026,.022,.032),.01,op=1); d_.tubo([o+A(.1,.06,-.04),o+A(.2,.05,-.06),o+A(.28,-.02,-.05)],[.035,.045,.006],.03,3); d_.cap(o+A(0,-.1,.12),o+A(0,-.14,.29),.055,.04,.02); d_.box(o+A(0,-.108,.32),(.1,.005,.12),.002,.01,op=1)
    def ob(Q,N,k,gl,c_,ao): X = np.column_stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]]); d = np.linalg.norm(X-(o+A(.088,.065,.1)),axis=1); m = 1-ss(d,.012,.026); fe = np.exp(-(np.abs(ruido(Q,2.4,2)-.5)/.014)**2)*ss(o[1]-Q[:,1],.05,.4)*(N[:,2]>0); return mix(mix(k,hexa('#120a08'),.8*(1-ss(d,.026,.045))),hexa('#ffb860'),np.clip(m+fe*.5,0,1)), np.clip(m+fe*.8,0,1)
    B.parte('bode', d_, t_pelo('#241c1a','#7a6a5e','#a89a88',ob), 1300, 300, rel=r_pelo(.1,60.,.013), vox=.0165)
    h = Barro(); h.tubo([o+A(.055,.15,-.01),o+A(.11,.32,-.1),o+A(.17,.42,-.28),o+A(.22,.4,-.48),o+A(.27,.28,-.6)],[.058,.054,.044,.028,.005],.01,6)
    B.parte('chifre', h, t_liso('#6a5638','#1c120a','#e0cc9c',lambda Q,N,k,gl,c_,ao: (k*(.75+.3*np.sin(np.linalg.norm(Q-o,axis=1)*95))[:,None], gl)), 460, 140, osso='bodeC', rel=r_osso(1.6), vox=.014, lustro=.25)
    # cauda: serpente de cabeca erguida
    s_ = Barro(); q = [g('raiz')+A(0,.0,-.2)]+[g('cauda%d'%i) for i in range(1,7)]; s_.tubo(q,[.15,.14,.115,.1,.085,.07,.075],.06,5); z = g('cauda6'); s_.ell(z+A(0,.02,.05),(.1,.07,.13),.04); s_.ell(z+A(0,.005,.18),(.07,.045,.09),.03); s_.ell(z+A(.065,.045,.1),(.02,.018,.026),.008,op=1); s_.box(z+A(0,-.02,.2),(.2,.005,.12),.002,.008,op=1)
    def oc(Q,N,k,gl,c_,ao): X = np.column_stack([np.abs(Q[:,0]),Q[:,1],Q[:,2]]); d = np.linalg.norm(X-(z+A(.065,.045,.1)),axis=1); m = 1-ss(d,.012,.024); f_ = ss(np.sin((Q[:,1]+Q[:,2])*13),.2,.8); return mix(mix(k,k*.35,f_*.8),hexa('#e8ff90'),m), m
    B.parte('serpente', s_, t_escama('#3a4a20','#6a7a34','#cdb878',extra=oc), 1300, 300, rel=r_escama(.045,.35,lambda Z: np.tile(A(0,-.4,-.6),(len(Z),1))), amp=.8, vox=.0165)
    [B.lamina('cauda5', z+A(.05*k_,-.05,-.02), (.1*k_,.02,-.08), (0,.2,1), .16, '#2a3414,#c8602a', (0,-.05,-.03)) for k_ in (1,-1)]; B.espinho('cauda6', z+A(.022,-.015,.23), (0,-.075,.0), .01, '#d8cc9a,#fffbe0', (0,0,-.02), 4, par=True)
    # juba em camadas, com pontas em brasa
    for i in range(5): _juba(B,'cabeca' if i == 0 else 'pescoco' if i < 4 else 'peito',(0,2.02-.035*i,1.56-.16*i),.23+.075*min(i,3),23,.38+.02*i,.125,['#6a2c10,#ffb04a','#4a1c0a,#d8742a','#34140a,#a84a1c','#24100a,#7a3416','#1c0c08,#5a2814'][i],-.62,a0=.21*i)
    for i in range(23): a = i/23*6.283; B.lamina('cabeca', c+A(.2*math.sin(a),.02+.21*math.cos(a),.03-.05*math.cos(a)), A(math.sin(a)*.24,math.cos(a)*.24,-.09), (.0,.0,1), .11, '#5a240c,#ffc060', (0,-.07,-.12))
    for i in range(9): B.lamina('peito', (.28*math.sin((i-4)*.33),1.42-.05*(i%2),1.02+.12*math.cos((i-4)*.33)), (.03*(i-4),-.3,.1), (.12*(i-4),.2,1), .2, '#34140a,#a84a1c', (0,-.08,-.1))
    for i in range(6): B.lamina('mandib', c+A((i-2.5)*.03,-.2,.34-.03*abs(i-2.5)), ((i-2.5)*.02,-.2,.0), (0,0,1), .07, '#4a1c0a,#d8742a', (0,-.02,-.06))
    for i in range(6): B.lamina('bodeC', o+A((i-2.5)*.012,-.13,.27-.012*i), (0,-.17+.02*abs(i-2.5),.03), (0,0,1), .05, '#1c1412,#8a7a6a', (0,0,-.05))
    for i in range(7): B.lamina('bodeN' if i < 4 else 'bodeP', A(0,3.05-.17*i,.12-.06*i), (0,.03,-.2), (1,0,0), .16, '#140e0c,#6a5a4e', (0,-.12,-.02))
    garras(B,'#1a1410,#e8dcb8',1.15); [B.espinho('raiz' if i > 2 else 'coluna', (0,1.8-.02*i,-.12-.2*i), (0,.2-.02*i,-.12), .05, '#3a2416,#e8b070', (0,.0,-.07), 5) for i in range(5)]
    return B
