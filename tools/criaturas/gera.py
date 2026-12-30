# python gera.py <raiz do projeto> <pasta de previas ou -> nome...   -> js/data/bichos/<nome>.js
import sys, time; from formas import *; from formas2 import *
raiz, prev = sys.argv[1:3]
TODOS = ['esqueleto','hoplita','satiro','sacerdote','automato','ciclope','minotauro','gorgona','harpia','lobo','lepus','quimera','centauro','karkinos','piton','ortro']
BI = dict(raiz=.16, coluna=.15, peito=.17, pescoco=.075, cabeca=.12, braco=.08, anteb=.06, mao=.055, coxa=.1, canela=.07, pe=.055, dedo=.05, asa=.055, ponta=.05, pena=.04, garra=.03, cauda=.05)
QD = dict(raiz=.28, coluna=.3, peito=.32, pescoco=.22, cabeca=.19, mandib=.05, braco=.14, anteb=.085, mF=.065, dF=.06, coxa=.2, canela=.1, mT=.065, dT=.06, bodeP=.12, bodeN=.1, bodeC=.1)
for n in (sys.argv[3:] or TODOS):
    t = time.time(); B = globals()[n](); e = B.esc; m = 1.35 if n in ('ciclope','minotauro','automato') else 1
    r = {k: v*e*m for k, v in (QD if B.tipo in ('quadrupede','centauro') else BI).items()}
    for k in B.j:
        if k.startswith('cauda'): r[k] = .09*e if B.tipo == 'quadrupede' else .05*e
        if k[0] == 'c' and k[1:].isdigit(): r[k] = .2-.016*int(k[1:])
        if k[0] in 'hk' and k[1:-1].isdigit(): r[k] = .028; r[k[:-1]] = .028
    r.update({k: v*e for k, v in B.op.get('raios', {}).items()})
    if n == 'sacerdote': r.update({k: .3*e for k in ('coxa','canela','pe')}); r['raiz'] = .24*e
    assa(B, raiz, r, None if prev == '-' else prev+'/cr-bx-'+n+'.jpg', B.op.get('qual', (82, 78))); print('   ', round(time.time()-t), 's', flush=True)
