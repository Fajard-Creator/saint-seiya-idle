# Oficina das criaturas: cada bicho = partes esculpidas (SDF) + espinhos leves + juntas; sai uma malha com pele e um atlas.
from esculpe import *
import json
D2 = np.array([-1., 1, 1])
class Bicho:
    def __init__(s, nome, alt, tipo, atlas=512, brasa='#ffb050', **kw): s.nome, s.alt, s.tipo, s.atlas, s.brasa = nome, alt, tipo, atlas, brasa; s.j = {}; s.partes = []; s.esp = []; s.lam = []; s.op = kw
    def junta(s, n, pai, p): s.j[n] = (pai, A(*p)); return A(*p)
    def par(s, n, pai, p):   # E = +x, D = -x
        for l, k in (('E', 1), ('D', -1)): s.junta(n+l, pai+l if pai+'E' in s.j else pai, (p[0]*k, p[1], p[2]))
    def parte(s, nome, b, pinta, tri, px, osso=None, rel=None, amp=1., vox=.012, lustro=0., elite=0, ao=.25, junto=None, folga=.05):
        s.partes.append(dict(nome=nome, b=b, pinta=pinta, tri=tri, px=px, osso=osso, rel=rel, amp=amp, vox=vox, lustro=lustro, elite=elite, ao=ao, junto=junto, folga=folga)); return b
    def espinho(s, osso, p, d, r, cor, dobra=(0,0,0), lados=4, larg=1., par=False, elite=0, lustro=0., brasa=0.):
        for k in ((1, -1) if par else (1,)):
            o = osso[:-1]+('D' if osso.endswith('E') else 'E') if (k < 0 and osso[-1] in 'ED' and osso[:-1]+'E' in s.j) else osso
            s.esp.append((o, A(*p)*A(k,1,1), A(*d)*A(k,1,1), r, cor, A(*dobra)*A(k,1,1), lados, larg, elite, lustro, brasa))

def _lamina(s, osso, p, d, n, larg, cor, dobra=(0,0,0), par=False, elite=0, brasa=0., lustro=0., barriga=.45):
    # pena, crista, juba: folha com nervura; n = para onde a face olha
    for k in ((1, -1) if par else (1,)):
        o = osso[:-1]+('D' if osso.endswith('E') else 'E') if (k < 0 and osso[-1] in 'ED' and osso[:-1]+'E' in s.j) else osso
        s.lam.append((o, A(*p)*A(k,1,1), A(*d)*A(k,1,1), A(*n)*A(k,1,1), larg, cor, A(*dobra)*A(k,1,1), elite, lustro, brasa, barriga))
Bicho.lamina = _lamina
def caixa(b, folga=.05):
    """limites a partir das primitivas"""
    lo, hi = A(9,9,9), A(-9,-9,-9)
    for q in b.p:
        if q[0] == 1: continue
        if q[1] == 0 or q[1] == 2: e = np.abs(q[9:18].reshape(3, 3))@q[6:9]; a, c = q[3:6]-e, q[3:6]+e
        else: r = max(q[9], q[10]); a, c = np.minimum(q[3:6], q[6:9])-r, np.maximum(q[3:6], q[6:9])+r
        lo, hi = np.minimum(lo, a), np.maximum(hi, c)
    if b.esp: hi[0] = max(abs(lo[0]), hi[0]); lo[0] = -.0
    return lo-folga, hi+folga

# ---------------------------------------------------------------- humanoide
def humano(B, H=1.8, ombro=.2, quadril=.1, massa=1., braco=1., perna=1., digit=False, cab=(0,1.6,.02), cunha=0., abre=.17):
    """juntas do corpo em pe, bracos levemente abertos. digit=True: pata de bode/touro"""
    e = H/1.8; P = lambda *v: A(*v)*e; j = B.junta
    j('raiz', None, P(0,.95*perna,0)); j('coluna', 'raiz', P(0,.95*perna+.13,-.005)); j('peito', 'coluna', P(0,.95*perna+.33,-.01+cunha*.5)); y = .95*perna
    j('pescoco', 'peito', P(0,y+.54,cunha)); j('cabeca', 'pescoco', P(cab[0],y+cab[1]-.95,cab[2]+cunha))
    B.par('braco', 'peito', P(ombro,y+.49,cunha*.6)); B.par('anteb', 'braco', P(ombro+abre*braco,y+.49-.25*braco,-.03+cunha*.6)); B.par('mao', 'anteb', P(ombro+abre*1.75*braco,y+.49-.47*braco,.05+cunha*.6))
    if digit: B.par('coxa', 'raiz', P(quadril,y-.03,.0)); B.par('canela', 'coxa', P(quadril+.06,y*.60,.17)); B.par('pe', 'canela', P(quadril+.075,y*.30,-.13)); B.par('dedo', 'pe', P(quadril+.085,.03,.06))
    else: B.par('coxa', 'raiz', P(quadril,y-.03,.0)); B.par('canela', 'coxa', P(quadril+.045,y*.53,.03)); B.par('pe', 'canela', P(quadril+.065,y*.095,-.035)); B.par('dedo', 'pe', P(quadril+.085,.025,.13))
    B.esc = e; return e
def J(B, n): return B.j[n][1]
def carne(B, b, m=1., barriga=0., braco=1., perna=1., k=.05, tronco=True, mao=True):
    """musculos do humanoide por cima das juntas"""
    e = B.esc; g = lambda n: J(B, n); r = lambda *v: tuple(np.array(v)*e*m); K = k*e
    ps, co, ra = g('peito'), g('coluna'), g('raiz'); omb = g('bracoE'); lar = omb[0]
    if tronco:
        b.ell(ps+A(0,.02,.0)*e, (lar*.92, .19*e*m**.5, .125*e*m), K*2); b.ell(co+A(0,.03,.01+.03*barriga)*e, (lar*.72, .16*e, .1*e*m+.07*barriga*e), K*2); b.ell(ra+A(0,.0,-.005)*e, (lar*.76, .13*e, .115*e*m), K*2)
        b.ell(ps+A(lar*.45/e,.045,.085*m)*e, (lar*.52, .085*e*m, .055*e*m), K*.6); b.ell(ps+A(lar*.72/e,-.06,-.045)*e, (.075*e*m, .17*e, .085*e*m), K)     # peitoral, dorsal
        b.cap(ps+A(0,.12,-.0)*e, g('pescoco')+A(0,.02,0)*e, .085*e*m, .058*e*m, K); b.cap(g('pescoco')+A(.02,.0,-.02)*e, omb+A(-.02,.05,-.01)*e, .055*e*m, .05*e*m, K)   # trapezio
        for i in range(3): b.ell(co+A(.036,.13-.085*i,.088*m+.045*barriga)*e, r(.036,.04,.026), K*.35)
        b.ell(ra+A(.075,-.045,-.075*m)*e, r(.085,.095,.08), K)
    a, c, h = omb, g('antebE'), g('maoE'); bm = m*braco
    b.ell(a+A(.012,-.01,0)*e, (.075*e*bm, .085*e*bm, .078*e*bm), K); b.cap(a, c, .056*e*bm, .043*e*bm, K*.8); b.ell(a*.45+c*.55+A(0,.0,.022)*e, (.045*e*bm, .085*e, .042*e*bm), K*.6, gira(0,0,-32)); b.ell(a*.5+c*.5+A(.01,0,-.028)*e, (.043*e*bm, .095*e, .04*e*bm), K*.6, gira(0,0,-32))
    b.cap(c, h, .045*e*bm, .03*e*bm, K*.7); b.ell(c*.7+h*.3+A(.008,0,.005)*e, (.05*e*bm, .085*e, .05*e*bm), K*.6, gira(0,0,-28))
    if mao: d = (h-c)/np.linalg.norm(h-c); q = h+d*.05*e; b.ell(q, (.034*e*bm, .052*e*bm, .046*e*bm), K*.4); [b.cap(q+d*.03*e+A(-.018,-.005,.038-.024*i)*e*bm, q+d*.045*e+A(-.05,-.01,.036-.024*i)*e*bm, .0135*e*bm, .012*e*bm, .008*e) for i in range(4)]; b.cap(q+A(-.01,.0,.03)*e*bm, q+A(-.045,-.02,.055)*e*bm, .015*e*bm, .012*e*bm, .01*e)
    a, c, h, t = g('coxaE'), g('canelaE'), g('peE'), g('dedoE'); pm = m*perna
    b.cap(a, c, .092*e*pm, .056*e*pm, K); b.ell(a*.55+c*.45+A(.008,0,.022)*e, (.078*e*pm, .16*e, .074*e*pm), K*.8); b.cap(c, h, .054*e*pm, .033*e*pm, K*.8); b.ell(c*.68+h*.32+A(0,0,-.024 if t[2]-h[2] < .3*e else .0)*e, (.05*e*pm, .11*e, .052*e*pm), K*.7)
    return b
def pata(B, b, m=1., casco=True):   # metatarso + casco fendido
    e = B.esc; h, t = J(B, 'peE'), J(B, 'dedoE'); b.cap(h, t+A(0,.09,0)*e, .042*e*m, .036*e*m, .03*e); b.ell(h+A(0,.0,-.015)*e, (.042*e*m, .05*e*m, .05*e*m), .03*e)
def casco(B, b, m=1.):
    e = B.esc; t = J(B, 'dedoE')
    for s in (-1, 1): b.tubo([t+A(s*.02*m,.085,-.01)*e, t+A(s*.026*m,.035,.02)*e, t+A(s*.024*m,-.002,.058*m)*e], [.036*e*m, .037*e*m, .03*e*m], .008*e, 3)
    b.box(t+A(0,-.08,0)*e, (.3*e, .055*e, .3*e), .002, .004, op=1)
def pe(B, b, m=1.):
    e = B.esc; h, t = J(B, 'peE'), J(B, 'dedoE'); b.ell(h+A(.0,-.035,-.02)*e, (.04*e*m, .045*e, .055*e*m), .03*e); b.cap(h+A(0,-.03,.03)*e, t+A(0,.008,0)*e, .042*e*m, .03*e*m, .03*e)
    for i in range(4): b.cap(t+A(-.032+.021*i,.0,-.01)*e*m, t+A(-.036+.024*i,-.006,.04-.008*abs(i-1))*e*m, .0155*e*m, .013*e*m, .008*e)

# ---------------------------------------------------------------- relevos
def r_escama(r, quilha=.3, fluxo=None, seed=1):
    def faz(vol, f):
        v, t = vol.malha(); R = r(v) if callable(r) else np.full(len(v), r); c, rr, _ = sementes(v, R, seed); F = fluxo(c) if fluxo else np.tile(A(0,-1.,-.15), (len(c), 1)); F = F/np.linalg.norm(F, axis=1, keepdims=True); E = Escamas(c, rr, F, quilha)
        def h(Q, N): q = E(Q, N); return q[0]*rr[q[1]]*.45, q[0], q[1]
        return h
    return faz
def r_pelo(comp=.09, fio=95., alto=.012, fluxo=None):
    """tufos: cada um nasce fundo e termina em ponta clara por cima do seguinte; fio = fios por metro"""
    def faz(vol, f):
        v, t = vol.malha(); r0 = 4.2/fio; c, rr, _ = sementes(v, np.full(len(v), r0), 2); nn = f.grad(c); F = fluxo(c) if fluxo else np.tile(A(0,-1.,-.2), (len(c), 1)); F = F-nn*(F*nn).sum(1)[:, None]; F /= np.maximum(np.linalg.norm(F, axis=1, keepdims=True), 1e-6)
        L = np.cross(nn, F); g = (ruido(c, 3.5, 2)[:, None]-.5)*1.5; F = F+L*g; F /= np.linalg.norm(F, axis=1, keepdims=True); L = np.cross(nn, F); arv = cKDTree(c); fase = np.modf(np.abs(np.sin(np.arange(len(c))*12.9898)*43758.5453))[0]
        def h(Q, N):
            d, i = arv.query(Q, k=12, workers=3); q = Q[:, None]-c[i]; al = (q*F[i]).sum(2)/r0; la = (q*L[i]).sum(2)/r0; la = la+.18*np.sin(al*1.6+fase[i]*6.28)
            m = np.sqrt((np.where(al > .4, (al-.4)/1.9, (al-.4)/.9))**2+(la/(.95-.16*np.clip(al, 0, 2.2)))**2)+fase[i]*.12-.16*np.clip(al, -.5, 2); j = np.argmin(m, 1); k = np.arange(len(Q)); al, la, m = al[k, j], la[k, j], m[k, j]
            fi = .5+.5*np.cos(la*15+fase[i[k, j]]*9+al*1.1); q = np.clip(1-m*.8, 0, 1)*.6+.2*fi+.28*np.clip((al+.4)/2.2, 0, 1); return q*alto*2.2, q*1.25-.05, None
        return h
    return faz
def r_pele(e=1., fundo=.004):
    def faz(vol, f):
        def h(Q, N): a = ruido(Q, 38/e, 3); b = np.abs(ruido(Q, 15/e, 2)-.5)*2; q = .6*a+.4*b; return q*fundo*e*2, .55+.75*q, None
        return h
    return faz
def r_metal(e=1., fundo=.0035):
    def faz(vol, f):
        def h(Q, N): a = ruido(Q, 20/e, 2); b = ruido(Q*A(1,.25,1), 120/e, 1); c = np.maximum(0, 1-np.abs(ruido(Q+3, 11/e, 2)-.5)/.012); q = .75*a+.18*b-.35*c; return q*fundo*e*2, .6+.6*a-.3*c, None
        return h
    return faz
def r_pano(e=1., fundo=.0025, trama=170.):
    def faz(vol, f):
        def h(Q, N): t = .5+.25*np.sin(Q[:, 1]*trama*2/e)+.25*np.sin((Q[:, 0]+Q[:, 2])*trama*2/e); a = ruido(Q*A(1,.18,1), 26/e, 3); return (t*.25+a)*fundo*e*2, .55+.6*a+.1*t, None
        return h
    return faz
def r_osso(e=1.):
    def faz(vol, f):
        def h(Q, N): a = ruido(Q, 30/e, 3); c = np.maximum(0, 1-np.abs(ruido(Q+3, 13/e, 2)-.5)/.02); p = ss(ruido(Q, 60/e, 1), .72, .9); q = a*.7-.6*c-.5*p; return q*.0028*e*2, .75+.4*a-.45*c-.3*p, None
        return h
    return faz
def r_madeira(eixo=(0,1,0), e=1.):
    def faz(vol, f):
        def h(Q, N): u = A(*eixo)/np.linalg.norm(eixo); s = Q@u; P = Q-u*(s*.9)[:, None]; a = ruido(P, 40/e, 3); b = np.abs(ruido(P, 15/e, 2)-.5)*2; q = .5*a+.5*b; return q*.007*e, .4+.95*q, None
        return h
    return faz
# ---------------------------------------------------------------- tintas: recebem (Q,N,h,c,ao,cel) e devolvem cor, brasa
def t_metal(base='#664625', luz='#dcb06a', funda='#1a1d13', patina='#3f6f5c', pat=.5, extra=None):
    def f(Q, N, h, c, ao, cel):
        n = ruido(Q, 7., 3); k = mix(hexa(base), hexa(luz), ss(c, .05, .5)*.85+.12*ss(n, .5, .8)); k = mix(k, hexa(patina), pat*ss(n, .5, .7)*ss(.98-ao, -.05, .25)); k = mix(k, hexa(funda), ss(-c, .05, .55)*.8); k = k*(.55+.5*h)[:, None]; g = np.zeros(len(Q))
        return extra(Q, N, k, g, c, ao) if extra else (k, g)
    return f
def t_pele(claro, escuro, sangue='#7a3226', ks=.3, extra=None, manchas=None):
    def f(Q, N, h, c, ao, cel):
        n = ruido(Q, 4.5, 3); k = mix(hexa(claro), hexa(escuro), ss(n, .38, .68)*.55+ss(-N[:, 1], .2, 1)*.35); k = mix(k, hexa(sangue), ks*ss(c, .05, .5)*.5+ks*ss(1-ao, .1, .5)); k = mix(k, hexa(claro)*1.15, ss(c, .1, .6)*.35)
        if manchas: k = mix(k, hexa(manchas), ss(ruido(Q+9, 8., 2), .6, .7)*.6)
        k = k*(.5+.55*h)[:, None]; g = np.zeros(len(Q)); return extra(Q, N, k, g, c, ao) if extra else (k, g)
    return f
def t_pelo(raiz, ponta, claro=None, extra=None):
    def f(Q, N, h, c, ao, cel):
        n = ruido(Q, 3.5, 2); k = mix(hexa(raiz), hexa(ponta), np.clip(h*1.15-.15+.3*(n-.5), 0, 1)); 
        if claro: k = mix(k, hexa(claro), ss(-N[:, 1], .1, .9)*.55)
        g = np.zeros(len(Q)); return extra(Q, N, k, g, c, ao) if extra else (k, g)
    return f
def t_liso(cor, escuro, borda=None, extra=None):
    def f(Q, N, h, c, ao, cel):
        k = mix(hexa(cor), hexa(escuro), ss(1-ao, .05, .6)*.6+.35*ss(-c, .02, .4)); k = mix(k, hexa(borda or cor)*1.1, ss(c, .06, .5)*.6); k = k*(.5+.6*h)[:, None]; g = np.zeros(len(Q)); return extra(Q, N, k, g, c, ao) if extra else (k, g)
    return f
def t_escama(dorso, flanco, ventre, eixo=1, extra=None):
    def f(Q, N, h, c, ao, cel):
        n = ruido(Q, 5., 3); k = mix(hexa(flanco), hexa(dorso), ss(-N[:, 2]+.3*N[:, 1]+n-.5, -.2, .6)); k = mix(k, hexa(ventre), ss(N[:, 2], .35, .85)); k = k*(.45+.7*h)[:, None]*(1 if cel is None else (.82+.36*((cel*2654435761) % 1000)/1000.)[:, None]); g = np.zeros(len(Q)); return extra(Q, N, k, g, c, ao) if extra else (k, g)
    return f

# ---------------------------------------------------------------- pele automatica: distancia as capsulas dos ossos
def ossos_de(B):
    L = {}; filhos = {}
    for n, (p, x) in B.j.items(): filhos.setdefault(p, []).append(n)
    for n, (p, x) in B.j.items():
        f = [q for q in filhos.get(n, []) if q not in ('arma', 'escudo')]; seg = []
        if n in ('raiz', 'peito') and B.tipo == 'bipede': seg = [(x, x+A(0,.1,0)*B.esc)] if n == 'raiz' else [(x, J(B, 'pescoco'))]+[(x+A(0,.1,0)*B.esc, J(B, 'braco'+q)*.7+x*.3) for q in 'ED']
        elif f: seg = [(x, B.j[q][1]) for q in f if q[-1] not in 'ED' or n[-1] in 'ED'] or [(x, x+A(0,.02,0))]
        else: d = x-B.j[p][1] if p else A(0,.1,0); seg = [(x, x+d*.7)]
        L[n] = seg
    return L
def pesa(B, V, raios, dur=6.):
    nomes = list(B.j); L = ossos_de(B); W = np.zeros((len(V), len(nomes)))
    for i, n in enumerate(nomes):
        if n in ('arma', 'escudo'): continue
        r = raios.get(n, raios.get(n[:-1], .1*B.alt/1.8))
        d = np.min([np.linalg.norm(V-a-np.clip((V-a)@(b-a)/max((b-a)@(b-a), 1e-9), 0, 1)[:, None]*(b-a), axis=1) for a, b in L[n]], 0)/r
        w = np.maximum(d, .12)**-dur
        if n[-1] in 'ED' and n[:-1]+'E' in B.j: s = V[:, 0]*(1 if n[-1] == 'E' else -1); w *= ss(s, -.03*B.alt/1.8, .04*B.alt/1.8)
        W[:, i] = w
    if 'poda' in B.op: W = B.op['poda'](V, nomes, W)   # corpos compostos: cada metade so ouve os proprios ossos
    ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w /= w.sum(1, keepdims=True); w[w < .04] = 0; w /= w.sum(1, keepdims=True); return ix, w

# ---------------------------------------------------------------- assado e gravacao
def assa(B, destino, raios={}, previa=None, qual=(82, 78)):
    W = B.atlas; COR = np.zeros((W, W, 3)); NOR = np.zeros((W, W, 3)); OK = np.zeros((W, W), bool); nomes = list(B.j); fim = []; x = y = lin = 0; TIL = 24
    nl = 1+(len({(q[4], q[10]) for q in B.esp}|{(q[5], q[9]) for q in B.lam})-1)//8
    for p in B.partes:   # primeiro a malha e o desdobramento; o atlas e montado com o formato real de cada ilha
        b = p['b']; lo, hi = caixa(b, p['folga'])
        if b.esp: lo[0] = -p['vox']*3
        p['vol'] = Volume(b, lo, hi, p['vox']); v, t = p['vol'].malha(); m = reduz(v, t, p['tri']*(.6 if b.esp else 1), corta='x' if b.esp else None)
        i, t2, uv, (w, h) = desdobra(*m, p['px'], p['px'], 2); uv = uv*(np.array([w, h]) if uv.max() <= 1.001 else 1); uv = uv-uv.min(0); w, h = uv.max(0)
        if h > w: uv = uv[:, ::-1].copy(); w, h = h, w
        p['m'], p['i'], p['t2'], p['uv'], p['w'], p['h'] = m, i, t2, uv, w, h; p['e'] = p['px']/math.sqrt(w*h)
    def cabe(f):   # prateleiras; o rodape direito guarda os azulejos dos espinhos
        x = y = lin = 0; o = []
        for p in sorted(B.partes, key=lambda p: -p['h']*p['e']):
            tw, th = int(p['w']*p['e']*f)+6, int(p['h']*p['e']*f)+6
            if x+tw > W: x = 0; y += lin; lin = 0
            if y+th > W-TIL*nl and x+tw > W-TIL*8: x = 0; y += lin; lin = 0
            if y+th > W or tw > W: return None
            o.append((p, x, y, p['e']*f)); x += tw; lin = max(lin, th)
        return o
    f = next(f for f in np.arange(2.6, .2, -.02) if cabe(f))
    class Ilha: pass
    for p, x, y, e in cabe(f): P = p['P'] = Ilha(); P.v = p['m'][0][p['i']]; P.t = p['t2']; P.uv = p['uv']*e+A(x+3, y+3); P.n = normais(*p['m'])[p['i']]
    ty, tx = W-TIL*nl, W-TIL*8
    cores = {}
    for s in B.esp: cores.setdefault((s[4], s[10]), len(cores))
    folhas = {(s[5], s[9]) for s in B.lam}
    for s in B.lam: cores.setdefault((s[5], s[9]), len(cores))
    for (c, br), i in cores.items():
        X, Y = tx+(i % 8)*TIL, ty+(i//8)*TIL; a, b = [hexa(v) for v in c.split(',')]; yy, xx = np.mgrid[0:TIL, 0:TIL]/(TIL-1.); R = np.s_[Y:Y+TIL, X:X+TIL]; COR[R] = mix(a, b, 1-yy)*((.86+.14*np.sin(yy*26)) if (c, br) not in folhas else (.62+.42*(1-np.abs(xx*2-1)**1.3)+.16*np.sin((xx*2-1)*13+yy*5*np.sign(xx-.5))))[..., None]; NOR[R] = np.stack([(0*xx+.5) if (c, br) not in folhas else .5+.2*np.cos((xx*2-1)*13), .5+(.1*np.cos(yy*26) if (c, br) not in folhas else 0*yy), br*(1-yy)], -1); OK[R] = True
    G = dict(p=[], n=[], u=[], si=[], sw=[], l=[]); idx = {0:[], 1:[]}; base = 0
    def poe(V, N, UV, ix, w, lu, T, el):
        nonlocal base; G['p'].append(V); G['n'].append(N/np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)); G['u'].append(UV); G['si'].append(ix); G['sw'].append(w); G['l'].append(np.full(len(V), lu)); idx[el].append(T+base); base += len(V)
    for p in B.partes:
        b, vol, P = p['b'], p['vol'], p['P']
        ok, X, N, U, V_ = texels(P, W, W); N[np.linalg.norm(N, axis=1) < .5] = A(0,1,0); Q = projeta(vol, X, N, 5, .04); Ng = b.grad(Q, .003*B.alt/1.8); ruim = ~((Ng*N).sum(1) >= .2); Ng[ruim] = N[ruim]
        e = p['vox']*1.5; a = np.cross(Ng, np.where(np.abs(Ng[:, :1]) < .8, A(1,0,0), A(0,1,0))); a /= np.linalg.norm(a, axis=1, keepdims=True); c = np.cross(Ng, a); curv = (b(Q+a*e)+b(Q-a*e)+b(Q+c*e)+b(Q-c*e))/(2*e)
        ao = vol.ao(Q, Ng, p['ao']*B.alt/1.8, 24, b.esp); ao = np.clip(ao/np.percentile(ao, 80), 0, 1)
        if p['junto'] is not None:   # oclusao de outra parte (corpo sob armadura)
            pass
        if p['rel']: hh = p['rel'](vol, b); h, tom, cel = hh(Q, Ng); Nd = relevo(lambda Z: hh(Z, Ng)[0], Q, Ng, p['amp'], .0022*B.alt/1.8)
        else: tom, cel, Nd = np.ones(len(Q)), None, Ng
        cor, brasa = p['pinta'](Q, Ng, tom, curv, ao, cel); COR[ok] = cor*(.3+.7*ao**1.2)[:, None]; nt = tangente(Nd, N, U, V_); NOR[ok] = np.column_stack([nt[:, 0]*.5+.5, nt[:, 1]*.5+.5, np.clip(brasa, 0, 1)]); OK[ok] = True
        for k in ((1, -1) if b.esp else (1,)):
            Vv = P.v*A(k,1,1); Nn = P.n*A(k,1,1); T = P.t if k > 0 else P.t[:, ::-1]; os = p['osso']
            if os:
                if k < 0 and os[-1] == 'E': os = os[:-1]+'D'
                ix = np.zeros((len(Vv), 4), int); ix[:, 0] = nomes.index(os); w = np.zeros((len(Vv), 4)); w[:, 0] = 1
            else: ix, w = pesa(B, Vv, raios, B.op.get('dur', 6.))
            if b.esp: Nn[np.abs(Vv[:, 0]) < 1e-4, 0] = 0
            poe(Vv, Nn, P.uv, ix, w, p['lustro'], T, p['elite'])
    for os, p, d, r, c, dob, lad, larg, el, lu, br in B.esp:
        i = cores[(c, br)]; X, Y = tx+(i % 8)*TIL+3, ty+(i//8)*TIL+2; n = np.linalg.norm(d); a = d/n; u = np.cross(a, A(0,1,0) if abs(a[1]) < .9 else A(1,0,0)); u /= np.linalg.norm(u); w = np.cross(a, u); V, Nn, UV = [], [], []
        for k in (0, .5):
            for q in range(lad): g = q/lad*2*np.pi+.6; o = u*np.cos(g)*larg+w*np.sin(g); V.append(p+d*k+dob*k*k+o*r*(1-.62*k)); Nn.append(o/np.linalg.norm(o)); UV.append((X+(TIL-6)*q/lad, Y+(TIL-4)*(1-k)))
        V.append(p+d+dob); Nn.append(a); UV.append((X+TIL/2-3, Y)); T = []
        for q in range(lad): z = (q+1) % lad; T += [[q, z, lad+q], [z, lad+z, lad+q], [lad+q, lad+z, 2*lad]]
        T = np.array(T); V = np.array(V); v1 = np.cross(V[T[0,1]]-V[T[0,0]], V[T[0,2]]-V[T[0,0]]); T = T if v1@np.array(Nn[0]) > 0 else T[:, ::-1]
        ix = np.zeros((len(V), 4), int); ix[:, 0] = nomes.index(os); w4 = np.zeros((len(V), 4)); w4[:, 0] = 1; poe(V, np.array(Nn), np.array(UV, float), ix, w4, lu, T, el)
    for os, p, d, n, larg, c, dob, el, lu, br, bar in B.lam:
        i = cores[(c, br)]; X, Y = tx+(i % 8)*TIL+2, ty+(i//8)*TIL+2; L = TIL-5; n = n/np.linalg.norm(n); u = np.cross(d, n); u /= np.linalg.norm(u); n2 = np.cross(u, d); n2 /= np.linalg.norm(n2); f = lambda t: p+d*t+dob*t*t
        V = [f(0)-u*larg*.35, f(0)+u*larg*.35, f(bar)-u*larg*.5, f(bar)+n2*larg*.13, f(bar)+u*larg*.5, f(.8)-u*larg*.36, f(.8)+u*larg*.36, f(1.)]; t = np.array([0,0,bar,bar,bar,.8,.8,1]); q = np.array([0,1,0,.5,1,.14,.86,.5])
        T = np.array([[0,1,3],[0,3,2],[1,4,3],[2,3,5],[3,6,5],[3,4,6],[5,6,7]]); V = np.array(V); UV = np.column_stack([X+L*q, Y+L*(1-t)]); m1 = np.cross(V[1]-V[0], V[3]-V[0]); T = T if m1@n2 > 0 else T[:, ::-1]
        ix = np.zeros((8, 4), int); ix[:, 0] = nomes.index(os); w4 = np.zeros((8, 4)); w4[:, 0] = 1; lado = np.array([-1,1,-1,0,1,-1,1,0.])[:, None]*u*.45; poe(V, n2+lado, UV, ix, w4, lu, T, el); poe(V-n2*.004, -n2+lado, UV, ix, w4, lu, T[:, ::-1], el)
    im = espalha(np.concatenate([COR, NOR], -1), OK); COR, NOR = im[..., :3], im[..., 3:]; NOR[~OK, 2] = 0
    G = {k: np.concatenate(v) for k, v in G.items()}; S = float(np.abs(G['p']).max()*1.001); I = [np.concatenate(idx[k]) if idx[k] else np.zeros((0, 3), int) for k in (0, 1)]
    w8 = np.round(G['sw']*255).astype(int); w8[:, 0] += 255-w8.sum(1)
    D = dict(e=round(B.esc, 4), alt=B.alt, tipo=B.tipo, s=S, j=[[n, nomes.index(p) if p else -1, *[round(float(c), 4) for c in x]] for n, (p, x) in B.j.items()], n=len(G['p']), p=b64(np.round(G['p']/S*32767).astype('<i2')), m=b64(np.round(G['n']*127).astype('i1')), u=b64(np.round(G['u']/W*65535).clip(0, 65535).astype('<u2')), b=b64(G['si'].astype('u1')), w=b64(w8.clip(0, 255).astype('u1')), l=b64(np.round(G['l']*255).astype('u1')), i=b64(np.concatenate(I).astype('<u2')), t=len(I[0]), te=len(I[1]), brasa=B.brasa, op={k: v for k, v in B.op.items() if k not in ('raios', 'qual', 'dur', 'poda')},
        cor='data:image/webp;base64,'+webp(COR, qual[0]), nor='data:image/webp;base64,'+webp(NOR, qual[1]))
    s = '/* '+B.nome+': escultura propria (tools/criaturas). */\n(window.BICHOS=window.BICHOS||{}).'+B.nome+'='+json.dumps(D, separators=(',', ':'))+';\n'; open(destino+'/js/data/bichos/'+B.nome+'.js', 'w').write(s)
    if previa: from PIL import Image; Image.fromarray((np.hstack([COR, NOR]).clip(0, 1)*255).astype(np.uint8)).resize((1024, 512)).save(previa)
    print(B.nome, 'KB', len(s)//1024, 'cor', len(D['cor'])//1024, 'nor', len(D['nor'])//1024, 'tri', len(I[0]), '+', len(I[1]), 'v', len(G['p']), 'ossos', len(nomes), 'uso atlas %.2f' % OK.mean(), flush=True)
def mostra(B, vox=.018, vistas=((30, 8), (95, 5), (180, 10)), W=300, H=360):
    """todas as partes num volume so, para julgar a silhueta"""
    fs = [p['b'] for p in B.partes]; lo, hi = A(9,9,9), A(-9,-9,-9)
    for b in fs: a, c = caixa(b, .06); a = a.copy(); a[0] = min(a[0], -c[0]) if b.esp else a[0]; lo, hi = np.minimum(lo, a), np.maximum(hi, c)
    es = Barro(False)
    for s in B.esp: es.cap(s[1], s[1]+s[2]*.6+s[5]*.4, s[3], s[3]*.4, .0); es.cap(s[1]+s[2]*.6+s[5]*.4, s[1]+s[2]+s[5], s[3]*.4, .003, .0); hi = np.maximum(hi, s[1]+s[2]+.05); lo = np.minimum(lo, s[1]+s[2]-.05)
    for s in B.lam:
        for a, b_ in ((0,.45),(.45,1.)): es.cap(s[1]+s[2]*a+s[6]*a*a, s[1]+s[2]*b_+s[6]*b_*b_, s[4]*.3, s[4]*(.36 if a == 0 else .05), .0)
        hi = np.maximum(hi, s[1]+s[2]+s[6]+.05); lo = np.minimum(lo, s[1]+s[2]+s[6]-.05)
    if B.esp or B.lam: fs = fs+[es]
    v = Volume(lambda P: np.min([f(P) for f in fs], 0), lo, hi, vox*B.alt/1.8); c = (lo+hi)/2; tam = max(hi[1]-lo[1], (hi[0]-lo[0])*H/W, (hi[2]-lo[2])*H/W*.9)*1.04; return ve(v, [(a, e, c, tam) for a, e in vistas], W, H, False)
