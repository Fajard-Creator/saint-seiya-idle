"""Esqueletos dos heróis 3D (fora o Hades, que tem o seu em tools/rigar-hades.py).
Lido por tools/rigar-heroi.py e tools/ver-grade-modelo.py. Ferramenta de desenvolvimento.

Eixos do modelo (preparar-modelo: altura 2,25, pés em y=0, de frente para +z): +x = lado ESQUERDO do herói.
Os nomes dos ossos são os mesmos do Hades, então as poses de js/personagens/hades-anim.js servem para todos.
Cada osso: (nome, pai, cabeça, ponta). Um z = None vira o centro do material naquela coluna (x, y) da malha,
com o filtro opcional Z_FILTRO[nome] = (zmin, zmax) — assim só x e y precisam ser medidos na vista de frente.
ARMA: osso rígido (nome 'arma'), preso à mão; 'raio' = espessura da peça e 'lamina' = do cabo à ponta (rastro).
"""

def corpo(sh, cot, mao, quadril, joelho, tornozelo, raiz=.92, peito=1.38, pesc=1.72, cab=1.84, topo=2.12, pe_z=.2, tronco_z=None):
    """esqueleto básico simétrico: sh = (x, y) do ombro, cot = cotovelo, mao = (pulso, ponta) por lado."""
    O = [
        ('raiz', None, (0, raiz, tronco_z), (0, (raiz + peito) / 2, tronco_z)),
        ('coluna', 'raiz', (0, (raiz + peito) / 2, tronco_z), (0, peito, tronco_z)),
        ('peito', 'coluna', (0, peito, tronco_z), (0, pesc, tronco_z)),
        ('pescoco', 'peito', (0, pesc, tronco_z), (0, cab, None)),
        ('cabeca', 'pescoco', (0, cab, None), (0, topo, None)),
    ]
    for lado, s in (('E', 1), ('D', -1)):
        m = mao[lado]
        O += [
            ('ombro' + lado, 'peito', (s * .07, sh[1] + .02, tronco_z), (s * sh[0], sh[1], None)),
            ('braco' + lado, 'ombro' + lado, (s * sh[0], sh[1], None), (s * cot[0], cot[1], None)),
            ('antebraco' + lado, 'braco' + lado, (s * cot[0], cot[1], None), (s * m[0][0], m[0][1], None)),
            ('mao' + lado, 'antebraco' + lado, (s * m[0][0], m[0][1], None), (s * m[1][0], m[1][1], None)),
            ('coxa' + lado, 'raiz', (s * quadril[0], quadril[1], None), (s * joelho[0], joelho[1], None)),
            ('canela' + lado, 'coxa' + lado, (s * joelho[0], joelho[1], None), (s * tornozelo[0], tornozelo[1], None)),
            ('pe' + lado, 'canela' + lado, (s * tornozelo[0], tornozelo[1], None), (s * tornozelo[0], .03, pe_z)),
        ]
    return O

def cadeia(prefixo, pai, pontos, lados=('E', 'D')):
    """corrente de ossos (capa, cabelo, saia). pontos = [(x, y, z), ...] do lado ESQUERDO (x espelhado no direito);
    sem lados (lados=('',)) é uma corrente do meio."""
    O = []
    for lado in lados:
        s = -1 if lado == 'D' else 1
        P = [(s * p[0], p[1], p[2]) for p in pontos]
        for i in range(len(P) - 1):
            O.append(('%s%s%d' % (prefixo, lado, i + 1), pai if i == 0 else '%s%s%d' % (prefixo, lado, i), P[i], P[i + 1]))
    return O

HEROIS = {}

# ---------------- Hércules (tanque): clava na mão direita, pele do leão (cabeça sobre a dele, pele nas costas) ----------------
_h = corpo(sh=(.30, 1.64), cot=(.50, 1.30), mao={'E': ((.62, 1.05), (.65, .92)), 'D': ((.57, 1.07), (.58, .97))},
           quadril=(.13, .9), joelho=(.16, .5), tornozelo=(.17, .16), raiz=.92, peito=1.36, pesc=1.72, cab=1.84, topo=2.14)
_h += [('arma', 'maoD', (-.57, 1.02, None), (-.60, .36, None))]
_h += cadeia('capa', 'peito', [(.16, 1.62, -.17), (.27, 1.15, -.23), (.31, .66, -.26), (.31, .26, -.26)])
_h += [('saia1', 'raiz', (0, .93, None), (0, .64, None)), ('saia2', 'saia1', (0, .64, None), (0, .42, None))]
HEROIS['hercules'] = dict(
    ossos=_h,
    z_filtro={'*': (-.04, 9), 'capa': (-9, -.05), 'saia': (.12, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.15, raio_cabo=.05, cabo_ate=.78, lamina=[0, -.64, 0], tipo='clava'),
    # sementes por região: a pele do leão (atrás), a saia de pele (frente, entre as pernas)
    regioes=[('capa', lambda x, y, z: (z < -.1) & (y < 1.75) & (y > .2)), ('saia', lambda x, y, z: (z > .16) & (abs(x) < .1) & (y < .95) & (y > .4))],
)

# ---------------- Panaceia (curandeira): cajado na mão direita (do chão até acima da cabeça), taça na esquerda, vestido ----------------
_p = corpo(sh=(.24, 1.68), cot=(.38, 1.49), mao={'E': ((.50, 1.40), (.60, 1.38)), 'D': ((.47, 1.40), (.52, 1.36))},
           quadril=(.11, .92), joelho=(.13, .5), tornozelo=(.13, .12), raiz=.94, peito=1.42, pesc=1.75, cab=1.86, topo=2.22, pe_z=.12)
_p += [('arma', 'maoD', (-.52, 2.15, None), (-.52, .02, None))]
_p += cadeia('cabelo', 'cabeca', [(0, 1.92, -.1), (0, 1.62, -.18), (0, 1.35, -.2), (0, 1.12, -.2)], lados=('',))
_p += cadeia('saia', 'raiz', [(0, .9, None), (0, .5, None), (0, .1, None)], lados=('',))
HEROIS['panaceia'] = dict(
    ossos=_p,
    z_filtro={'*': (-.12, 9), 'saia': (.05, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.06, raio_cabo=.06, cabo_ate=1, lamina=[0, 1.0, 0], tipo='cajado', passa_mao=True),
    regioes=[('cabelo', lambda x, y, z: (z < -.12) & (abs(x) < .2) & (y > 1.05) & (y < 1.98)), ('saia', lambda x, y, z: (z > .08) & (abs(x) < .22) & (y < .9))],
    sem_corte={('perna', 'saia')},   # o vestido É a superfície das pernas: nada de abrir entre eles
)

# ---------------- Perseu (guerreiro): harpe na mão direita, escudo espelhado no antebraço esquerdo, capa ----------------
_s = corpo(sh=(.30, 1.72), cot=(.47, 1.37), mao={'E': ((.52, 1.2), (.55, 1.1)), 'D': ((.62, 1.1), (.67, .98))},
           quadril=(.12, .92), joelho=(.14, .5), tornozelo=(.16, .15), raiz=.95, peito=1.42, pesc=1.78, cab=1.9, topo=2.22)
_s += [('arma', 'maoD', (-.66, .98, None), (-.52, .36, None)), ('escudo', 'antebracoE', (.52, 1.18, None), (.52, 1.17, None))]
_s += cadeia('capa', 'peito', [(.16, 1.62, -.16), (.26, 1.2, -.22), (.3, .8, -.24), (.32, .5, -.24)])
HEROIS['perseu'] = dict(
    ossos=_s,
    # a capa fica em z -.2..-.31; a parte de trás das coxas e canelas vai até ~-.14: limite em -.17 (antes -.1/-.14 grudava as pernas na capa)
    z_filtro={'*': (-.1, 9), 'capa': (-9, -.17)},
    arma=dict(osso='arma', mao='maoD', raio=.05, raio_cabo=.05, cabo_ate=1, lamina=[.14, -.64, 0], tipo='espada'),
    escudo=dict(osso='escudo', centro=(.53, 1.15), raio=.42),
    regioes=[('capa', lambda x, y, z: (z < -.18) & (y < 1.7) & (y > .45))],
)

# ---------------- Phaedra (assassina): uma adaga curva em cada mão, cabelo longo nas costas, faixa da frente até o chão ----------------
_f = corpo(sh=(.22, 1.75), cot=(.43, 1.37), mao={'E': ((.53, 1.15), (.57, 1.05)), 'D': ((.53, 1.15), (.57, 1.05))},
           quadril=(.12, .95), joelho=(.15, .5), tornozelo=(.17, .16), raiz=.97, peito=1.45, pesc=1.8, cab=1.9, topo=2.22, pe_z=.14)
_f += [('arma', 'maoD', (-.57, 1.05, None), (-.6, .6, None)), ('arma2', 'maoE', (.57, 1.05, None), (.58, .6, None))]
_f += cadeia('cabelo', 'cabeca', [(0, 1.95, -.08), (0, 1.6, -.13), (0, 1.25, -.15), (0, .9, -.15)], lados=('',))
_f += cadeia('saia', 'raiz', [(0, .95, None), (0, .5, None), (0, .12, None)], lados=('',))
HEROIS['phaedra'] = dict(
    ossos=_f,
    z_filtro={'*': (-.03, 9), 'cabelo': (-9, -.03), 'saia': (.06, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.09, raio_cabo=.05, cabo_ate=.2, lamina=[0, -.45, 0], tipo='adagas'),
    armas_extra=[dict(osso='arma2', mao='maoE', raio=.09, raio_cabo=.05, cabo_ate=.2, lamina=[0, -.45, 0], tipo='adagas')],
    regioes=[('cabelo', lambda x, y, z: (z < -.04) & (abs(x) < .32) & (y > .85) & (y < 2.0)), ('saia', lambda x, y, z: (z > .06) & (abs(x) < .09) & (y < .93))],
)

# ---------------- Thalassa (arqueira): arco de coral em pé na mão ESQUERDA, aljava nas costas, cabelo longo, saia de escamas ----------------
_t = corpo(sh=(.22, 1.77), cot=(.42, 1.48), mao={'E': ((.53, 1.4), (.6, 1.36)), 'D': ((.6, 1.23), (.68, 1.13))},
           quadril=(.11, .95), joelho=(.12, .5), tornozelo=(.13, .15), raiz=.97, peito=1.45, pesc=1.8, cab=1.9, topo=2.22, pe_z=.14)
_t += [('arma', 'maoE', (.48, 2.2, None), (.43, .47, None))]
_t += cadeia('cabelo', 'cabeca', [(0, 1.95, -.1), (0, 1.62, -.2), (0, 1.32, -.24), (0, 1.05, -.24)], lados=('',))
_t += cadeia('saia', 'raiz', [(0, .98, None), (0, .7, None), (0, .45, None)], lados=('',))
HEROIS['thalassa'] = dict(
    ossos=_t,
    z_filtro={'*': (-.12, 9), 'cabelo': (-9, -.08), 'saia': (.06, 9)},
    arma=dict(osso='arma', mao='maoE', raio=.1, raio_cabo=.1, cabo_ate=1, lamina=[0, -1, 0], tipo='arco', passa_mao=True),
    regioes=[('cabelo', lambda x, y, z: (z < -.1) & (abs(x) < .3) & (y > 1.0) & (y < 2.0)), ('saia', lambda x, y, z: (z > .08) & (abs(x) < .2) & (y < 1.0) & (y > .44))],
    sem_corte={('perna', 'saia')},
)

# ---------- Zeus (mago): lança-raio em pé na mão direita (do chão até acima da cabeça), capa ampla até perto do chão ----------
_z = corpo(sh=(.27, 1.66), cot=(.46, 1.44), mao={'E': ((.59, 1.15), (.63, 1.04)), 'D': ((.55, 1.35), (.6, 1.3))},
           quadril=(.12, .93), joelho=(.19, .52), tornozelo=(.2, .14), raiz=.95, peito=1.42, pesc=1.76, cab=1.86, topo=2.15, pe_z=.12)
# braços assimétricos: o direito segura a lança mais alto, o esquerdo pende aberto
_cot = {'D': (-.45, 1.47), 'E': (.47, 1.38)}
_z = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _z]
_z += [('arma', 'maoD', (-.57, 2.22, None), (-.57, .02, None))]
_z += cadeia('capa', 'peito', [(.16, 1.62, -.17), (.3, 1.15, -.21), (.38, .68, -.22), (.42, .25, -.22)])
HEROIS['zeus'] = dict(
    ossos=_z,
    z_filtro={'*': (-.06, 9), 'capa': (-9, -.08)},
    arma=dict(osso='arma', mao='maoD', raio=.11, raio_cabo=.11, cabo_ate=1, lamina=[0, -1, 0], tipo='cetro', passa_mao=True),
    # a capa: atrás do corpo e as duas abas dos lados (fora das pernas, abaixo da mão esquerda)
    regioes=[('capa', lambda x, y, z: ((z < -.11) & (y < 1.68) & (y > .18)) | ((abs(x) > .3) & (abs(x) < .52) & (y < 1.0) & (y > .18) & (z < .05)))],
)

# ---------- Aurélios (guerreiro, v0.65): espadão apoiado no ombro pela mão esquerda (lâmina atrás da cabeça), capa longa até o chão ----------
_a = corpo(sh=(.34, 1.78), cot=(.4, 1.42), mao={'E': ((.5, 1.93), (.45, 2.05)), 'D': ((.31, 1.1), (.3, 1.0))},
           quadril=(.13, 1.0), joelho=(.19, .55), tornozelo=(.26, .13), raiz=1.0, peito=1.5, pesc=1.86, cab=1.95, topo=2.25, pe_z=.12)
# braço esquerdo erguido (cotovelo para fora, mão junto ao cabo acima do ombro); o direito pende ao lado da capa
_cot = {'D': (-.4, 1.42), 'E': (.52, 1.64)}
_a = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _a]
_a += [('arma', 'maoE', (.6, 1.98, None), (-.86, 2.24, None))]
_a += cadeia('capa', 'peito', [(.2, 1.7, -.22), (.36, 1.2, -.36), (.48, .7, -.48), (.56, .2, -.56)])
_a += cadeia('saia', 'raiz', [(0, 1.0, None), (0, .55, None), (0, .1, None)], lados=('',))
HEROIS['aurelios'] = dict(
    ossos=_a,
    z_filtro={'*': (-.08, 9), 'capa': (-9, -.1), 'saia': (.05, 9)},
    arma=dict(osso='arma', mao='maoE', raio=.11, raio_cabo=.08, cabo_ate=.12, lamina=[-1, .14, 0], tipo='espada', passa_mao=True),
    # a capa: atrás do corpo e as abas largas dos lados, fora das pernas, do ombro ao chão
    regioes=[('capa', lambda x, y, z: ((z < -.14) & (y < 1.75) & (y > .05)) | ((abs(x) > .36) & (y < 1.3) & (y > .05))),
             ('saia', lambda x, y, z: (z > .06) & (abs(x) < .34) & (y < .98) & (y > .05))],
    sem_corte={('perna', 'saia')},   # a frente do manto cobre as pernas: acompanha o passo sem abrir
)

# ---------- Nyxara (maga, v0.66): espelho de obsidiana erguido na mão esquerda, braço direito aberto, vestido longo + manto de penas ----------
_n = corpo(sh=(.25, 1.7), cot=(.42, 1.45), mao={'E': ((.5, 1.62), (.53, 1.72)), 'D': ((.6, 1.32), (.68, 1.28))},
           quadril=(.11, .95), joelho=(.13, .52), tornozelo=(.14, .12), raiz=.97, peito=1.45, pesc=1.76, cab=1.86, topo=2.2, pe_z=.12)
_cot = {'D': (-.44, 1.5), 'E': (.42, 1.45)}
_n = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _n]
_n += [('arma', 'maoE', (.53, 1.7, None), (.6, 2.1, None))]
_n += cadeia('capa', 'peito', [(.18, 1.65, -.2), (.32, 1.15, -.3), (.4, .65, -.36), (.44, .15, -.4)])
_n += cadeia('saia', 'raiz', [(0, .95, None), (0, .5, None), (0, .08, None)], lados=('',))
HEROIS['nyxara'] = dict(
    ossos=_n,
    z_filtro={'*': (-.08, 9), 'capa': (-9, -.1), 'saia': (.04, 9)},
    arma=dict(osso='arma', mao='maoE', raio=.16, raio_cabo=.05, cabo_ate=.3, lamina=[.17, .98, 0], tipo='espelho', passa_mao=True),
    regioes=[('capa', lambda x, y, z: ((z < -.14) & (y < 1.68) & (y > .05)) | ((abs(x) > .34) & (y < 1.2) & (y > .05))),
             ('saia', lambda x, y, z: (z > .04) & (abs(x) < .32) & (y < .93) & (y > .03))],
    sem_corte={('perna', 'saia')},   # o vestido cobre as pernas até o chão
)

# ---------- Hélion (guerreiro, v0.66): glaive solar em diagonal pelas duas mãos (direita embaixo, esquerda no meio), capa curta e saiote ----------
_l = corpo(sh=(.3, 1.72), cot=(.38, 1.32), mao={'E': ((.27, 1.36), (.22, 1.32)), 'D': ((.36, .98), (.34, .9))},
           quadril=(.12, .95), joelho=(.16, .5), tornozelo=(.2, .1), raiz=.97, peito=1.45, pesc=1.78, cab=1.9, topo=2.2, pe_z=.14)
_cot = {'D': (-.4, 1.3), 'E': (.38, 1.46)}
_l = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _l]
_l += [('arma', 'maoD', (-.42, .92, .3), (.75, 2.05, .1))]
_l += cadeia('capa', 'peito', [(.18, 1.66, -.18), (.34, 1.2, -.24), (.42, .75, -.26), (.46, .5, -.26)])
_l += cadeia('saia', 'raiz', [(0, .95, None), (0, .55, None)], lados=('',))
HEROIS['helion'] = dict(
    ossos=_l,
    z_filtro={'*': (-.08, 9), 'capa': (-9, -.1), 'saia': (.04, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.15, raio_cabo=.07, cabo_ate=.45, lamina=[.72, .69, -.13], tipo='glaive', passa_mao=True),
    regioes=[('capa', lambda x, y, z: ((z < -.12) & (y < 1.68) & (y > .45)) | ((abs(x) > .36) & (y < 1.25) & (y > .45))),
             ('saia', lambda x, y, z: (z > .04) & (abs(x) < .2) & (y < .93) & (y > .5))],
    sem_corte={('perna', 'saia')},
)

# ---------- Érebo (mago, v0.67): orbe de sombra flutuando sobre a mão esquerda, mão direita diante do peito, túnicas longas até o chão ----------
_e = corpo(sh=(.25, 1.74), cot=(.33, 1.45), mao={'E': ((.43, 1.52), (.48, 1.56)), 'D': ((.15, 1.42), (.08, 1.48))},
           quadril=(.11, .95), joelho=(.13, .52), tornozelo=(.14, .1), raiz=.97, peito=1.46, pesc=1.8, cab=1.9, topo=2.22, pe_z=.12)
_e += [('arma', 'maoE', (.48, 1.56, None), (.5, 1.96, None))]
_e += cadeia('capa', 'peito', [(.18, 1.66, -.18), (.3, 1.15, -.26), (.36, .65, -.3), (.4, .1, -.32)])
_e += cadeia('saia', 'raiz', [(0, .95, None), (0, .5, None), (0, .06, None)], lados=('',))
HEROIS['erebos'] = dict(
    ossos=_e,
    z_filtro={'*': (-.08, 9), 'capa': (-9, -.1), 'saia': (.04, 9)},
    arma=dict(osso='arma', mao='maoE', raio=.23, raio_cabo=.06, cabo_ate=.12, lamina=[.05, 1, 0], tipo='orbe', passa_mao=True),
    regioes=[('capa', lambda x, y, z: ((z < -.14) & (y < 1.68) & (y > .04)) | ((abs(x) > .34) & (y < 1.3) & (y > .04))),
             ('saia', lambda x, y, z: (z > .04) & (abs(x) < .32) & (y < .93) & (y > .03))],
    sem_corte={('perna', 'saia')},
)

# ---------- Theron (mago do gelo, v0.67): cajado de gelo em pé na mão direita, à frente do corpo; mão esquerda erguida conjurando; manto de pele ----------
_t2 = corpo(sh=(.28, 1.72), cot=(.4, 1.45), mao={'E': ((.45, 1.72), (.48, 1.82)), 'D': ((.48, 1.42), (.5, 1.38))},
            quadril=(.12, .95), joelho=(.15, .5), tornozelo=(.17, .1), raiz=.97, peito=1.45, pesc=1.78, cab=1.9, topo=2.15, pe_z=.14)
_cot = {'D': (-.4, 1.42), 'E': (.44, 1.5)}
_t2 = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _t2]
_t2 += [('arma', 'maoD', (-.5, 2.22, .55), (-.5, .02, .57))]
_t2 += cadeia('capa', 'peito', [(.2, 1.68, -.2), (.34, 1.15, -.3), (.42, .65, -.36), (.46, .2, -.4)])
_t2 += cadeia('saia', 'raiz', [(0, .95, None), (0, .55, None)], lados=('',))
HEROIS['theron'] = dict(
    ossos=_t2,
    z_filtro={'*': (-.08, 9), 'capa': (-9, -.1), 'saia': (.04, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.1, raio_cabo=.07, cabo_ate=.82, lamina=[0, 1, 0], tipo='cajado', passa_mao=True),
    regioes=[('capa', lambda x, y, z: ((z < -.14) & (y < 1.7) & (y > .3)) | ((abs(x) > .36) & (y < 1.25) & (y > .3) & (z < .4))),
             ('saia', lambda x, y, z: (z > .04) & (abs(x) < .3) & (y < .93) & (y > .45))],
    sem_corte={('perna', 'saia')},
)

# ---------- Chloris (curandeira, v0.68): cajado de lótus em pé na mão direita, à frente do corpo; mão esquerda aberta no alto; sári e véu ----------
_c = corpo(sh=(.24, 1.7), cot=(.4, 1.6), mao={'E': ((.55, 1.8), (.62, 1.83)), 'D': ((.45, 1.6), (.48, 1.56))},
           quadril=(.11, .95), joelho=(.13, .52), tornozelo=(.14, .1), raiz=.97, peito=1.45, pesc=1.8, cab=1.92, topo=2.22, pe_z=.12)
_cot = {'D': (-.36, 1.45), 'E': (.4, 1.62)}
_c = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _c]
_c += [('arma', 'maoD', (-.48, 2.18, .57), (-.48, .1, .57))]
_c += cadeia('capa', 'peito', [(.18, 1.7, -.2), (.3, 1.2, -.28), (.38, .7, -.32), (.42, .15, -.34)])
_c += cadeia('saia', 'raiz', [(0, .95, None), (0, .5, None), (0, .06, None)], lados=('',))
HEROIS['chloris'] = dict(
    ossos=_c,
    z_filtro={'*': (-.08, 9), 'capa': (-9, -.1), 'saia': (.04, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.12, raio_cabo=.06, cabo_ate=.8, lamina=[0, 1, 0], tipo='cajado', passa_mao=True),
    regioes=[('capa', lambda x, y, z: ((z < -.14) & (y < 1.7) & (y > .04)) | ((abs(x) > .34) & (y < 1.3) & (y > .04) & (z < .4))),
             ('saia', lambda x, y, z: (z > .04) & (abs(x) < .32) & (y < .93) & (y > .03))],
    sem_corte={('perna', 'saia')},
)

# ---------- Leandros (tanque, v0.68): lança curta na mão direita apontada à frente, grande escudo de couro em oito no braço esquerdo, capa de pele ----------
_d = corpo(sh=(.3, 1.72), cot=(.42, 1.35), mao={'E': ((.42, 1.12), (.42, 1.02)), 'D': ((.45, 1.05), (.47, .98))},
           quadril=(.13, .95), joelho=(.18, .5), tornozelo=(.22, .1), raiz=.97, peito=1.45, pesc=1.8, cab=1.92, topo=2.2, pe_z=.14)
_cot = {'D': (-.45, 1.32), 'E': (.38, 1.35)}
_d = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _d]
_d += [('arma', 'maoD', (-.45, 1.05, .3), (-.08, 1.25, .78)), ('escudo', 'antebracoE', (.47, 1.86, .17), (.47, .56, .17))]
_d += cadeia('capa', 'peito', [(.2, 1.7, -.2), (.38, 1.2, -.32), (.46, .75, -.36), (.5, .35, -.38)])
HEROIS['leandros'] = dict(
    ossos=_d,
    z_filtro={'*': (-.08, 9), 'capa': (-9, -.12)},
    arma=dict(osso='arma', mao='maoD', raio=.09, raio_cabo=.07, cabo_ate=.5, lamina=[.6, .33, .8], tipo='lanca', passa_mao=True),
    armas_extra=[dict(osso='escudo', mao='antebracoE', raio=.27, raio_cabo=.27, cabo_ate=1, lamina=[0, -1, 0], tipo='escudo')],
    regioes=[('capa', lambda x, y, z: ((z < -.14) & (y < 1.72) & (y > .3)) | ((x < -.4) & (y < 1.4) & (y > .3) & (z < .1)))],
)

# ---------- Kallias (guerreiro, v0.69): espada curva incandescente baixa na mão direita, cruzando à frente do corpo; armadura laqueada, calças largas ----------
_k = corpo(sh=(.27, 1.78), cot=(.42, 1.4), mao={'E': ((.45, 1.12), (.46, 1.03)), 'D': ((.45, 1.12), (.44, 1.04))},
           quadril=(.13, .95), joelho=(.2, .48), tornozelo=(.25, .1), raiz=.97, peito=1.48, pesc=1.84, cab=1.95, topo=2.22, pe_z=.14)
_k += [('arma', 'maoD', (-.44, 1.1, .2), (.72, .58, .6))]
HEROIS['kallias'] = dict(
    ossos=_k,
    z_filtro={'*': (-.12, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.07, raio_cabo=.07, cabo_ate=.15, lamina=[.86, -.39, .32], tipo='espada', passa_mao=True),
)

# ---------- Nikias (tanque, v0.69): maça de flanges na mão direita apontando à frente, escudo-torre curvo no braço esquerdo, armadura de escamas ----------
_k2 = corpo(sh=(.32, 1.78), cot=(.42, 1.35), mao={'E': ((.45, 1.1), (.46, 1.0)), 'D': ((.72, 1.05), (.71, .97))},
            quadril=(.14, .95), joelho=(.2, .48), tornozelo=(.22, .1), raiz=.97, peito=1.48, pesc=1.84, cab=1.95, topo=2.2, pe_z=.16)
_cot = {'D': (-.55, 1.4), 'E': (.42, 1.35)}
_k2 = [(n, p, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('antebraco') else a, (_cot[n[-1]][0], _cot[n[-1]][1], None) if n.startswith('braco') else b) for n, p, a, b in _k2]
_k2 += [('arma', 'maoD', (-.72, 1.02, .12), (-.62, .58, .75)), ('escudo', 'antebracoE', (.48, 1.68, -.15), (.48, .52, -.15))]
HEROIS['nikias'] = dict(
    ossos=_k2,
    z_filtro={'*': (-.2, 9)},
    arma=dict(osso='arma', mao='maoD', raio=.13, raio_cabo=.06, cabo_ate=.7, lamina=[.13, -.57, .81], tipo='maca', passa_mao=True),
    armas_extra=[dict(osso='escudo', mao='antebracoE', raio=.26, raio_cabo=.26, cabo_ate=1, lamina=[0, -1, 0], tipo='escudo')],
)
