# Assa a Hidra: malhas leves, atlas 1024 (cor com oclusao; relevo RG + brasa B) e grava js/data/modelo-hidra.js
import sys, time, json
from hidra_forma import *
from scipy.spatial import cKDTree
RAIZ, REL = sys.argv[1], sys.argv[2]; W = 1024; t0 = time.time(); log = lambda *a: print('%.0fs' % (time.time()-t0), *a, flush=True)
COR = np.zeros((W, W, 3)); NOR = np.zeros((W, W, 3)); NOR[:] = (.5, .5, 0); OK = np.zeros((W, W), bool)
C = {k: hexa(v) for k, v in dict(breu='#0b1c1f', dorso='#143832', flanco='#2f6450', musgo='#6f8c4c', ocre='#b49a5e', osso='#d9c794', labio='#4a2a33', boca='#7d1f2c', garganta='#3a0c16', chifre='#3b2f27', crista='#8a2c34', cinza='#3f4d47').items()}
def poe(ok, cor, nt, brasa): COR[ok] = cor; NOR[ok] = np.column_stack([nt[:, 0]*.5+.5, nt[:, 1]*.5+.5, np.clip(brasa, 0, 1)]); OK[ok] = True
def risco(P, s, larg):   # linha de espessura constante onde o ruido cruza o meio
    a = ruido(P, s, 2); e = .01/s; g = np.sqrt(sum((ruido(P+np.eye(3)[i]*e, s, 2)-a)**2 for i in range(3)))/e; return (1-np.abs(a-.5)/np.maximum(g, .25*s)/larg).clip(0, 1)
def veias(P, s, larg=.012): return np.maximum(risco(P, s, larg), .7*risco(P+7.7, s*2.1, larg*.6))

def assa(nome, f, vol, p, raioE, fluxo, pinta, amp, aoR, seed=1, quilha=.35):
    ok, P, N, U, V = texels(p, W, W); Q = projeta(vol, P, N); Ng = f.grad(Q, .004); Ng[(Ng*N).sum(1) < .1] = N[(Ng*N).sum(1) < .1]
    v, t = vol.malha(); v = v[v[:, 0] > -.03]; sR = raioE(v); c, r, _ = sementes(v, sR, seed); E = Escamas(c, r, fluxo(c), quilha); log(nome, 'escamas', len(c), 'texels', len(P))
    h, cel, borda = E(Q, Ng); hh = lambda X: E(X, Ng)[0]*r[E.t.query(X)[1]]
    a = amp(Q, Ng); Nd = relevo(hh, Q, Ng, a, .0035 if nome != 'corpo' else .006); ao = vol.ao(Q, Ng, aoR, 30, True)
    ao = np.clip(ao/np.percentile(ao, 82), 0, 1); cor, brasa = pinta(Q, Ng, h, borda, _h2(cel), np.minimum(a, 1)); poe(ok, cor*(.34+.66*ao**1.1)[:, None], tangente(Nd, N, U, V), brasa*(.4+.6*ao)); log(nome, 'ok')
def _h2(c): return ((c*2654435761) % 1000)/1000.

# ---------------------------------------------------------------- cabeca
cr, qx = cranio(), queixo()
vc, vq = Volume(cr, (-.03,-.32,-1.02), (.56,.62,1.28), .0045), Volume(qx, (-.03,-.32,-.4), (.46,.12,1.2), .004)
def malha(vol, alvo): v, t = vol.malha(); return reduz(v, t, alvo, corta='x')
hc, hq = malha(vc, 800), malha(vq, 330); log('cranio', len(hc[1]), 'queixo', len(hq[1]))
pc, pq = Parte(*hc, 704, 0, 320), Parte(*hq, 704, 320, 224)
def chifre(Q):   # 0 pele .. 1 chifre (pela distancia aos eixos)
    from numpy.linalg import norm; k = np.zeros(len(Q)); X = Q.copy(); X[:, 0] = np.abs(X[:, 0])
    for a, b in [((.2,.41,-.2),(.27,.47,-.45)),((.27,.47,-.45),(.31,.45,-.72)),((.31,.45,-.72),(.3,.39,-.95)),((.32,.21,-.27),(.4,.255,-.47)),((.4,.255,-.47),(.43,.33,-.64)),((.33,-.03,-.2),(.4,-.03,-.36)),((.3,-.17,-.12),(.36,-.19,-.27))]:
        a, b = A(*a), A(*b); d = b-a; t = np.clip((X-a)@d/(d@d), 0, 1); k = np.maximum(k, 1-ss(norm(X-a-t[:, None]*d, axis=1), .055, .095))
    return k
def pintaCab(Q, N, h, bd, cel, a):
    x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; n = ruido(Q, 5.); ch = chifre(Q)
    alto = ss(N[:, 1]+.35*(y-.12)/.2, .0, .9); c = mix(C['flanco'], C['dorso'], alto*.85); c = mix(c, C['breu'], alto*ss(n, .45, .62)*.8)
    c = mix(c, C['musgo'], ss(n, .52, .3)*.55*(1-alto)); baixo = ss(-N[:, 1], .2, .8)*(y < .02); c = mix(c, C['ocre'], baixo)
    c = mix(c, C['ocre'], np.exp(-((y+.03)/.045)**2)*ss(x, .02, .06)*.35)
    olho = np.linalg.norm((np.column_stack([x, y, z])-A(.225,.165,.36))/A(.09,.075,.13), axis=1); c = mix(c, C['breu'], (1-ss(olho, .8, 1.35))*.9); c = mix(c, C['musgo'], np.exp(-((olho-1.55)/.22)**2)*.5)
    c = c*(.62+.5*h[:, None]*(1-ch[:, None])+.12*ch[:, None])*(.86+.28*cel)[:, None]
    anel = .5+.5*np.sin(np.linalg.norm(Q, axis=1)*95); hc_ = mix(C['chifre'], C['osso'], ss(np.linalg.norm(Q-A(0,.2,.1), axis=1), .45, 1.05)); c = mix(c, hc_*(.72+.3*anel)[:, None], ch)
    dentro = ss(-N[:, 1], .3, .8)*(y > -.09)*(x < .2-.12*z)*(z > -.05)*(vq(np.column_stack([x, y+.02, z])) < 9)*(np.abs(y+.045) < .05)
    c = mix(c, mix(C['garganta'], C['boca'], ss(z, .1, .8)), dentro)
    nar = np.linalg.norm((np.column_stack([x, y, z])-A(.092,.15,1.13))/A(.03,.026,.045), axis=1); c = mix(c, C['breu']*.4, 1-ss(nar, .7, 1.2))
    return c, veias(Q, 7.)*ss(z, .55, .0)*ss(y, .2, .0)*(1-ch)*(1-dentro)*.9
def pintaQx(Q, N, h, bd, cel, a):
    x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; ch = chifre(Q); n = ruido(Q, 5.)
    baixo = ss(-N[:, 1], -.1, .75); c = mix(mix(C['flanco'], C['musgo'], ss(n, .4, .65)*.5), C['ocre'], baixo); c = c*(.62+.5*h*(1-ch)+.12*ch)[:, None]*(.86+.28*cel)[:, None]
    dentro = ss(N[:, 1], .35, .8)*(x < .19-.11*z); c = mix(c, mix(C['garganta'], C['boca'], ss(z, .1, .8)), dentro); c = mix(c, C['chifre']*1.1, ch)
    return c, (veias(Q, 7.)*ss(z, .8, .1)*(1-dentro)+.55*(1-bd)*baixo*ss(z, .6, .1))*(1-ch)
lisoC = lambda Q, N: .85*(1-.85*chifre(Q))*(1-.75*(ss(-N[:, 1], .5, .85)*(np.abs(Q[:, 1]+.045) < .045)))
fl = lambda c: np.tile(A(0,.05,-1.), (len(c), 1))
assa('cranio', cr, vc, pc, lambda v: .030+.03*ss(v[:, 2], .75, -.1)*ss(v[:, 1], .05, .25)-.008*(np.abs(v[:, 1]+.03) < .05), fl, pintaCab, lisoC, .22, 3, .25)
assa('queixo', qx, vq, pq, lambda v: .032+.03*ss(-v[:, 1], .1, .18), fl, pintaQx, lambda Q, N: .85*(1-.8*chifre(Q))*(1-.8*ss(N[:, 1], .4, .8)), .2, 4, .1)

# ---------------------------------------------------------------- corpo
co = corpo(); vb = Volume(co, (-.05,-.12,-7.), (2.65,3.45,2.05), .024); hb = malha(vb, 2700); log('corpo', len(hb[1])); pb = Parte(*hb, 0, 0, 704)
F_, T_ = [A(*q) for q in FRENTE], [A(*q) for q in TRAS]
def fluxoB(c):
    f = np.tile(A(0,-.25,-1.), (len(c), 1))
    for L in (F_, T_):
        for a, b in zip(L[:-1], L[1:]):
            d = b-a; t = np.clip((c-a)@d/(d@d), 0, 1); k = 1-ss(np.linalg.norm(c-a-t[:, None]*d, axis=1), .3, .55); f = mix(f, d/np.linalg.norm(d), k)
    return f/np.linalg.norm(f, axis=1, keepdims=True)
def pintaCorpo(Q, N, h, bd, cel, a):
    x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; n = ruido(Q, 1.3); n2 = ruido(Q+3, 4.); alto = ss(N[:, 1]*.75+(y-1.2)*.35, -.05, .8)
    faixa = ss(np.sin(z*3.4+n*4+x*1.2), .35, .9); c = mix(C['flanco'], C['dorso'], alto*.9); c = mix(c, C['breu'], np.clip(alto*ss(n, .44, .6)*.7+faixa*.6*ss(y, .2, 1.2), 0, .92)); c = mix(c, C['musgo'], ss(n2, .5, .72)*.6*(1-alto))
    ventre = ss(-N[:, 1]+1.15*ss(z, .75, 1.3)-(y-.95)*.6, .3, .85)*ss(1.05-x, 0, .35)*(z > -3); c = mix(c, C['ocre'], ventre*.92)
    lama = ss(.42-y+n2*.25, 0, .45); c = mix(c, hexa('#4a4030'), lama*.45)
    c = c*(.6+.66*h)[:, None]*(.84+.32*cel)[:, None]; return c, veias(Q, 2.1, .022)*ss(z, .1, 1.1)*ss(y, .7, 1.5)*.9+.25*(1-bd)*ventre*ss(z, .3, 1.)
def raioB(v):
    z, y, x = v[:, 2], v[:, 1], np.abs(v[:, 0]); r = .088+.05*ss(y, 1.4, 2.2)+.05*(ss(.95-y, 0, .3)*(x < .8)*(z > -2.4)); r = np.where(z < -2.6, .1-.055*ss(-z, 3, 6.5), r); r = np.where((x > 1.15) & (y < 1.), .07-.022*ss(.6-y, 0, .5), r); return r
assa('corpo', co, vb, pb, raioB, fluxoB, pintaCorpo, lambda Q, N: np.full(len(Q), .72), .75, 5, .3)

# ---------------------------------------------------------------- pescoco (azulejo periodico): x = volta, y = comprimento
nw, nh, X0, Y0 = 448, 320, 0, 704; Cx, Cy = 1.9, 1.53; rg = np.random.default_rng(3); pts = []
gx, gy = 24, 20
for j in range(gy):
    for i in range(gx):
        u = (i+.5*(j % 2)+.5+rg.uniform(-.13, .13))/gx; 
        if abs(u-.5) > .115: pts.append((u % 1*Cx, ((j+.5+rg.uniform(-.13, .13))/gy % 1)*Cy))
nP = 8
xx, yy = np.meshgrid((np.arange(nw)+.5)/nw*Cx, (np.arange(nh)+.5)/nh*Cy); tr = cKDTree(np.array(pts), boxsize=(Cx, Cy))
def altN(x, y):
    q = np.column_stack([(x % Cx).ravel(), (y % Cy).ravel()]); d, i = tr.query(q, k=3); b = np.clip((d[:, 1]-d[:, 0])/.032, 0, 1); P = np.array(pts)[i[:, 0]]; dy = (q[:, 1]-P[:, 1]+Cy/2) % Cy-Cy/2; dx = (q[:, 0]-P[:, 0]+Cx/2) % Cx-Cx/2
    h = b**.55*(.62+.42*np.clip(-dy/.05+.3, -.4, 1.1))+.3*np.exp(-(dx/.009)**2)*b; h = h.reshape(x.shape); cel = i[:, 0].reshape(x.shape)
    u = (x % Cx)/Cx-.5; ven = 1-ss(np.abs(u), .1, .118); fy = ((y/Cy*nP+.6*u*u*6) % 1); pl = ss(fy, 0, .1)*(.7+.5*(1-fy)); return h*(1-ven)+pl*1.25*ven, cel, ven, b.reshape(x.shape), fy
h, cel, ven, bd, fy = altN(xx, yy); e = .0022; amp = .05
gu = (altN(xx+e, yy)[0]-altN(xx-e, yy)[0])/(2*e)*amp; gv = -(altN(xx, yy+e)[0]-altN(xx, yy-e)[0])/(2*e)*amp   # v da textura sobe
n = np.stack([-gu, -gv, np.ones_like(gu)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
ang = xx/Cx*2*np.pi; Pc = np.stack([np.cos(ang)*.3, np.sin(ang)*.3, np.zeros_like(ang)], -1); per = lambda s, o=0: ruido(np.stack([np.cos(ang)*.3*s+o, np.sin(ang)*.3*s, np.cos(yy/Cy*2*np.pi)*.243*s], -1).reshape(-1, 3)+np.stack([np.zeros_like(ang), np.zeros_like(ang), 0*ang], -1).reshape(-1, 3)+np.column_stack([np.zeros(nw*nh)]*2+[(np.sin(yy/Cy*2*np.pi)*.243*s).ravel()*0+(np.sin(yy/Cy*2*np.pi)*.243*s).ravel()]), 1., 3).reshape(ang.shape)
u = np.abs(xx/Cx-.5)*2; n1, n2 = per(5.), per(9., 4.); dor = ss(u, .45, .9)
c = mix(C['flanco'], C['dorso'], dor*.9); c = mix(c, C['breu'], np.clip(dor*ss(n1, .44, .6)*.85+ss(np.sin(yy/Cy*4*np.pi+n1*3), .35, .9)*.7*ss(u, .28, .55), 0, .93)); c = mix(c, C['musgo'], ss(n2, .5, .7)*.6*(1-dor)*(1-ven)); c = mix(c, mix(C['ocre'], C['osso'], .3*ss(fy, .2, .9)), ven)
c = c*(.52+.6*np.clip(h, 0, 1.2))[..., None]*(.84+.32*_h2(cel)*(1-ven)+.16*ven)[..., None]; c = mix(c, C['musgo']*.7, np.exp(-((u-.235)/.03)**2)*.4)
v1, v2 = per(4.2, 2.), per(8., 8.); fio = lambda q, l: (1-np.abs(q-.5)/np.maximum(np.hypot(*np.gradient(q)), .004)/l).clip(0, 1)
vein = np.maximum(fio(v1, 2.6), .7*fio(v2, 1.7))*ss(u, .75, .3)*(1-ven)+ven*(1-ss(fy, 0, .16))*.95
R = np.s_[Y0:Y0+nh, X0:X0+nw]; COR[R] = c; NOR[R] = np.stack([n[..., 0]*.5+.5, n[..., 1]*.5+.5, vein.clip(0, 1)], -1); OK[R] = True

# ---------------------------------------------------------------- pecas pequenas: olho, chifre/dente, carne, membrana
def azulejo(x0, y0, w, h, f):
    y, x = np.mgrid[0:h, 0:w]; c, b, r = f((x+.5)/w, (y+.5)/h); g = np.gradient(r) if r is not None else (0*x, 0*x); n = np.stack([-g[1]*w/18, g[0]*h/18, np.ones((h, w))], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    R = np.s_[y0:y0+h, x0:x0+w]; COR[R] = c; NOR[R] = np.stack([n[..., 0]*.5+.5, n[..., 1]*.5+.5, b], -1); OK[R] = True
def olho(x, y):
    dx, dy = (x-.5)*2, (y-.5)*2; r = np.hypot(dx, dy); a = np.arctan2(dy, dx); f = .5+.5*np.sin(a*23+3*np.sin(a*5)); pup = 1-ss(np.abs(dx)/(.03+.13*np.sqrt(np.clip(1-(dy/.72)**2, 0, 1))), .75, 1.15); iris = 1-ss(r, .7, .8)
    c = mix(hexa('#2a1408'), mix(hexa('#c6430c'), hexa('#ffd24a'), ss(r, .75, .15)*(.55+.45*f)), iris); c = mix(c, hexa('#050302'), pup*iris); return c, iris*(1-pup)*(.55+.45*f), None
azulejo(928, 320, 96, 96, olho)
azulejo(928, 416, 96, 128, lambda x, y: (mix(mix(C['chifre'], C['osso'], ss(y, .75, .1)), hexa('#efe6c4'), ss(y, .35, 0))*(.8+.2*np.sin(y*60+np.sin(x*9)))[..., None], 0*x, .5*np.sin(y*60)))   # y=0 ponta, 1 base
def carne(x, y):
    r = np.hypot(x-.5, y-.5)*2; a = np.arctan2(y-.5, x-.5); P = np.stack([x*6, y*6, 0*x], -1).reshape(-1, 3); q = ruido(P, 1.4).reshape(x.shape); q2 = ruido(P+9, 3.).reshape(x.shape); osso = 1-ss(r, .2, .27)
    c = mix(hexa('#5c0f16'), hexa('#a83328'), q2); c = mix(c, hexa('#2c060b'), ss(q, .5, .7)); c = mix(c, C['osso'], osso*.9); c = mix(c, hexa('#2a0a10'), np.exp(-((r-.32)/.05)**2)); c = mix(c, C['dorso']*.6, ss(r, .86, .98)); return c, (np.exp(-((r-.32)/.06)**2)*.8+.5*ss(q, .56, .7)*(r < .85)), .8*q2+.8*osso
azulejo(448, 704, 160, 160, carne)
def lingua(x, y): m = np.abs(x-.5)*2; return mix(hexa('#8c1f33'), hexa('#3a0a1c'), ss(y, .55, 1)*.8+.3*(1-ss(m, 0, .18))), 0*x, .4*ruido(np.stack([x*30, y*60, 0*x], -1).reshape(-1, 3), 1.).reshape(x.shape)
azulejo(448, 864, 80, 160, lingua)
def membrana(x, y):   # x: entre espinhas, y: 0 raiz .. 1 ponta
    P = np.stack([x*5, y*5, 0*x], -1).reshape(-1, 3); q = ruido(P, 1.3).reshape(x.shape); v = np.abs(ruido(P+4, 1.6, 2).reshape(x.shape)-.5); vv = (1-v/.03).clip(0, 1); esp = np.minimum(x, 1-x); k = 1-ss(esp, .02, .07)
    c = mix(C['crista'], hexa('#c96a3a'), ss(y, .55, 1)*.7); c = mix(c, hexa('#3b0f22'), ss(y, .35, 0)*.8); c = c*(.7+.5*q)[..., None]; c = mix(c, hexa('#4a0f1c'), vv*.6); c = mix(c, C['dorso'], k*.9); c = mix(c, C['musgo'], (y > .95)*.6)
    return c, vv*.55, .6*np.sin(x*np.pi*10)*.3+k*1.5
azulejo(704, 544, 320, 160, membrana)
i = espalha(np.concatenate([COR, NOR], -1), OK); COR, NOR = i[..., :3], i[..., 3:]; NOR[~OK, 2] = 0; log('atlas')
from PIL import Image; Image.fromarray((np.hstack([COR, NOR]).clip(0, 1)*255).astype(np.uint8)).resize((1024, 512)).save(REL)
q = lambda p: dict(p=b64(np.round(p.v/8*32767).astype('<i2')), u=b64(np.round(p.uv/W*65535).clip(0, 65535).astype('<u2')), i=b64(p.t.astype('<u2')), n=len(p.v), t=len(p.t))
D = dict(cranio=q(pc), queixo=q(pq), corpo=q(pb), cor='data:image/webp;base64,'+webp(COR, 84), nor='data:image/webp;base64,'+webp(NOR, 86))
s = '/* Hidra de Lerna: malha e atlas proprios (tools/criaturas/hidra_assa.py). Metades espelhadas; posicoes em i16/8 m. */\nconst MODELO_HIDRA='+json.dumps(D, separators=(',', ':'))+';\n'; open(RAIZ+'/js/data/modelo-hidra.js', 'w').write(s); log('KB', len(s)//1024, 'cor', len(D['cor'])//1024, 'nor', len(D['nor'])//1024, {k: (D[k]['n'], D[k]['t']) for k in ('cranio', 'queixo', 'corpo')})
