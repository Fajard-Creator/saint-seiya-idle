/* =========================================================
   MINOTAURO COM ESQUELETO (v0.41) — o subchefe da escadaria, mesma forma de antes (pintura projetada), agora com
   19 ossos (tools/rigar-minotauro.py → js/data/rig-minotauro.js): tronco, cabeça, dois braços, duas pernas e o
   machado rígido na mão direita. Os triângulos de "cola" que a IA criou entre braço, coxa e machado saem da malha
   (RIG_MINOTAURO.corte), então o braço sobe sem arrastar a pele do quadril.
   Movimento procedural, original (nenhuma animação pronta de terceiros):
   - andar pesado de bípede: a perna que avança dobra o joelho e o casco pousa plano; os braços balançam em oposição
     (o do machado balança menos), o tronco gira contra o quadril e a cabeça compensa;
   - parada: respira fundo (peito e ombros), bufa, olha em volta e o machado pesa na mão;
   - golpe de machado ('circulo' e o golpe comum): ergue o machado acima da cabeça, inclina o tronco para trás e
     desce em arco até o chão na frente, com o tronco acompanhando; volta devagar;
   - investida ('linha'): abaixa a cabeça com os chifres para a frente, recolhe o machado e corre;
   - rugido (troca de fase), atordoado, reação ao golpe e queda de joelhos na derrota.
   Ângulos no referencial do corpo (RIG_MINOTAURO.frente/lado). Valores de ajuste visual, provisórios.
   ========================================================= */
const A3D_MN = {
  passo:.42, joelho:.75, bracos:.3, machadoBal:.12, tronco:.07,
  resp:.03, olhar:.22, bufa:.06,
  ergue:2.45, costas:.22, desce:.55, frente:.5,
  chifre:.5, inclina:.42, corre:9,
  ruge:.5, tonto:.35, suave:{prep:9, atq:18, ruge:7, tonto:6, morte:7}
};
const A3D_MN_OSSOS = ['raiz', 'coluna', 'peito', 'cabeca', 'ombroD', 'bracoD', 'antebD', 'maoD', 'machado',
  'ombroE', 'bracoE', 'antebE', 'maoE', 'coxaD', 'canelaD', 'peD', 'coxaE', 'canelaE', 'peE'];

/* qual monstro ganha esqueleto (null = forma parada com as duas poses, como antes) */
function a3dRigMonstro(T, e, nome, g){
  if (e.chefe && nome === 'quimera' && typeof a3dQuimeraRig === 'function') return a3dQuimeraRig(T, g);
  if (e.sub && nome === 'minotauro' && typeof a3dMinotauroRig === 'function') return a3dMinotauroRig(T, g);
  if (nome === 'lobo' && !e.chefe && !e.sub && typeof a3dLoboRig === 'function') return a3dLoboRig(T, g);   /* v0.46 (PDF V3, req. 11) */
  if (nome === 'automato' && !e.chefe && !e.sub && typeof a3dAutomatoRig === 'function') return a3dAutomatoRig(T, g);   /* v0.47 */
  if (nome === 'harpia' && !e.chefe && !e.sub && typeof a3dHarpiaRig === 'function') return a3dHarpiaRig(T, g);   /* v0.48 */
  return null;
}
function a3dMinotauroRig(T, g){
  if (typeof RIG_MINOTAURO !== 'object' || typeof montarRig !== 'function') return null;
  const rig = montarRig(T, g, RIG_MINOTAURO); if (!rig) return null;
  const [fx, fz] = RIG_MINOTAURO.frente, [rx, rz] = RIG_MINOTAURO.lado;
  rig.E = {F:new T.Vector3(fx, 0, fz), R:new T.Vector3(rx, 0, rz), U:new T.Vector3(0, 1, 0)};
  rig.q = new T.Quaternion(); rig.ang = {}; rig.w = {prep:0, atq:0, ruge:0, tonto:0, morte:0};
  A3D_MN_OSSOS.forEach(n => { rig.ang[n] = [0, 0, 0]; });
  rig.pose = a3dMinotauroPose; rig.ossosLista = A3D_MN_OSSOS;
  return rig;
}

/* pose do quadro. ang[n] = [arfagem (+ leva para a frente o que aponta para baixo; + inclina para trás o que aponta
   para cima), guinada (+ vira para a esquerda), rolagem (+ ergue o lado esquerdo)] */
function a3dMinotauroPose(J, e, M, dt){
  const R = M.rig, Q = A3D_MN, a = R.ang, t = J.tempo + (e.x || 0) * .37, w = R.w, sv = Q.suave;
  for (const n in a){ a[n][0] = a[n][1] = a[n][2] = 0; }
  const soma = (n, p, y, r, k = 1) => { const v = a[n]; v[0] += p * k; v[1] += y * k; v[2] += r * k; };
  const morto = e.estado === 'morto';
  const vai = (k, alvo, r) => { w[k] += (alvo - w[k]) * Math.min(1, dt * r); };
  vai('prep', e.estado === 'prep' ? 1 : 0, sv.prep); vai('atq', e.estado === 'atq' ? 1 : 0, sv.atq);
  vai('ruge', e.ruge > 0 && !morto ? 1 : 0, sv.ruge); vai('tonto', e.stun > 0 && !morto ? 1 : 0, sv.tonto); vai('morte', morto ? 1 : 0, sv.morte);
  if (e.estado === 'prep'){ R.kPrep = e.golpe ? Math.min(1, e.t / e.golpe.prep) : Math.min(1, e.t / .5); R.corre = !!(e.golpe && e.golpe.tipo === 'linha'); }
  if (e.estado === 'atq'){ R.tAtq = e.t; if (e.golpe) R.corre = e.golpe.tipo === 'linha'; }
  const vivo = 1 - w.morte;
  let queda = 0;   /* quanto o quadril desce (unidades da forma, ~2,2 de altura): agachar, ajoelhar */

  /* --- parada: respiração funda, bufo, olhar, peso do machado --- */
  const resp = Math.sin(t * 1.5), bufo = Math.max(0, Math.sin(t * .9)) ** 16;
  soma('peito', -resp * Q.resp, 0, 0, vivo); soma('coluna', resp * Q.resp * .5, 0, 0, vivo);
  soma('ombroD', 0, 0, -resp * .025, vivo); soma('ombroE', 0, 0, resp * .025, vivo);
  soma('cabeca', Math.sin(t * .53) * .05 + bufo * Q.bufa, Math.sin(t * .37) * Q.olhar + Math.sin(t * 1.1) * .03, Math.sin(t * .31) * .04, vivo);
  soma('bracoD', Math.sin(t * .8) * .03, 0, 0, vivo); soma('maoD', Math.sin(t * .8 - .6) * .05, 0, 0, vivo);
  soma('bracoE', Math.sin(t * .8 + 1) * .03, 0, .04, vivo); soma('antebE', -.12 + Math.sin(t * .8 + .5) * .04, 0, 0, vivo);

  /* --- andar pesado --- */
  const wA = (M.anda || 0) * vivo * (1 - w.prep) * (1 - w.atq), fi = e.passo || 0;
  if (wA > .01){
    [['D', 0], ['E', Math.PI]].forEach(([l, d]) => {
      const p = fi + d, s = Math.sin(p), up = Math.max(0, Math.cos(p)) ** 1.4;
      const cx = Q.passo * s + Q.joelho * .35 * up, cn = -Q.joelho * up;
      soma('coxa' + l, cx, 0, 0, wA); soma('canela' + l, cn, 0, 0, wA); soma('pe' + l, -(cx + cn) * .85, 0, 0, wA);
      const br = -s * (l === 'D' ? Q.machadoBal : Q.bracos);   /* braço contrário à perna do mesmo lado */
      soma('braco' + l, br, 0, 0, wA); soma('anteb' + l, -Math.max(0, br) * .6, 0, 0, wA);
    });
    soma('raiz', 0, Math.sin(fi) * Q.tronco, Math.sin(fi) * .035, wA);
    soma('peito', -.04, -Math.sin(fi) * Q.tronco * 1.4, -Math.sin(fi) * .03, wA);
    soma('cabeca', Math.abs(Math.sin(fi)) * .05, Math.sin(fi) * Q.tronco * .5, 0, wA);
  }

  // O contato coincide com o fim do aviso. Não somar a pose de ataque
  // à de preparo, que ainda tem peso durante a transição.
  const golpe=e.golpe, prepara=e.estado==='prep', ataca=e.estado==='atq';
  const perto=golpe && (golpe.machado || golpe.pisao) && (prepara||ataca) && !morto && !(e.stun>0);
  if(perto){
    const t=prepara?e.t-golpe.prep:e.t, suave=THREE.MathUtils.smoothstep;
    const peso=suave(t,-golpe.prep,-.21)*(1-suave(t,.09,.4));
    const bate=1-Math.pow(1-Math.max(0,Math.min(1,(t+.10)/.10))**4,2);
    const alto=1-bate;
    if(golpe.pisao){
      soma('coluna',-.12-.22*bate,0,-.14*alto,peso);
      soma('coxaE',1.22*alto+.23*bate,0,.12,peso);
      soma('canelaE',-.94*alto-.38*bate,0,0,peso);
      soma('peE',-.28*alto+.15*bate,0,0,peso);
      soma('coxaD',.22*bate,0,0,peso);
      soma('canelaD',-.39*bate,0,0,peso);
      soma('peD',.17*bate,0,0,peso);
      soma('bracoE',.43*alto,0,.55,peso);
      soma('bracoD',.42,0,-.34,peso);
      queda+=.08*bate*peso;
    }else if(golpe.machado==='lateral'){
      const gira=-.98*(1-suave(t,-.21,0))+.94*suave(t,0,.15);
      soma('coluna',-.18,.42*gira,0,peso);
      soma('peito',0,.53*gira,.09,peso);
      soma('cabeca',0,-.54*gira,0,peso);
      soma('ombroD',.15,.21*gira,0,peso);
      soma('bracoD',1.1,.53*gira,-.21,peso);
      soma('antebD',.15,.18,0,peso);
      soma('bracoE',.36,-.25*gira,.25,peso);
      soma('coxaD',.17+.12*gira,0,0,peso);
      soma('coxaE',.17-.12*gira,0,0,peso);
      soma('canelaD',-.28,0,0,peso);
      soma('canelaE',-.28,0,0,peso);
      queda+=.035*peso;
    }else{
      soma('coluna',Q.costas*alto-Q.frente*bate,0,0,peso);
      soma('peito',.08*alto-.1*bate,.12*bate-.1*alto,0,peso);
      soma('cabeca',.1*alto-.15*bate,0,0,peso);
      soma('ombroD',.25*alto,0,0,peso);
      soma('bracoD',Q.ergue*alto+Q.desce*bate,0,-.1,peso);
      soma('antebD',.55*alto+.1*bate,0,0,peso);
      soma('maoD',.35*alto-.25*bate,0,0,peso);
      soma('bracoE',.9*alto-.3*bate,0,.25,peso);
      soma('coxaD',.12+.25*bate,0,0,peso);
      soma('canelaD',-.2-.35*bate,0,0,peso);
      soma('peD',.08+.1*bate,0,0,peso);
      queda+=.07*bate*peso;
    }
    w.atq=w.prep=0;
  }
  /* --- preparo --- */
  if (w.prep > .01){
    const k = R.kPrep || 0, kk = k * k * (3 - 2 * k), wp = w.prep * vivo, tr = k > .75 ? Math.sin(J.tempo * 43) * .03 : 0;
    if (R.corre){   /* investida: cabeça baixa com os chifres apontados, machado recolhido, joelhos dobrados raspando o chão */
      soma('coluna', -Q.inclina * kk, 0, 0, wp); soma('peito', -.12 * kk, 0, 0, wp); soma('cabeca', -Q.chifre * kk + tr, tr, 0, wp);
      soma('bracoD', -.55 * kk, 0, -.15 * kk, wp); soma('antebD', -.7 * kk, 0, 0, wp); soma('maoD', .3 * kk, 0, 0, wp);
      soma('bracoE', -.35 * kk, 0, .2 * kk, wp); soma('antebE', -.5 * kk, 0, 0, wp);
      const raspa = Math.max(0, Math.sin(J.tempo * 9)) * kk;   /* raspa o casco direito no chão, como touro */
      soma('coxaD', .25 * kk - .35 * raspa, 0, 0, wp); soma('canelaD', -.45 * kk + .2 * raspa, 0, 0, wp); soma('peD', .2 * kk, 0, 0, wp);
      soma('coxaE', .35 * kk, 0, 0, wp); soma('canelaE', -.6 * kk, 0, 0, wp); soma('peE', .25 * kk, 0, 0, wp);
      queda += .09 * kk * wp;
    } else {   /* machado: sobe acima da cabeça e o corpo arqueia para trás */
      soma('coluna', Q.costas * kk, 0, 0, wp); soma('peito', .08 * kk, -.1 * kk, 0, wp); soma('cabeca', .1 * kk, 0, 0, wp);
      soma('ombroD', .25 * kk, 0, 0, wp); soma('bracoD', Q.ergue * kk + tr, 0, -.1 * kk, wp); soma('antebD', .55 * kk, 0, 0, wp); soma('maoD', .35 * kk, 0, 0, wp);
      soma('bracoE', .9 * kk, 0, .25 * kk, wp); soma('antebE', .35 * kk, 0, 0, wp);
      soma('coxaD', .12 * kk, 0, 0, wp); soma('canelaD', -.2 * kk, 0, 0, wp); soma('peD', .08 * kk, 0, 0, wp);
      soma('coxaE', -.12 * kk, 0, 0, wp); soma('canelaE', -.15 * kk, 0, 0, wp); soma('peE', .27 * kk, 0, 0, wp);
    }
  }

  /* --- golpe --- */
  if (w.atq > .01){
    const ta = R.tAtq || 0, wa = w.atq * vivo;
    if (R.corre){   /* corrida de investida: passos curtos e rápidos, cabeça baixa */
      const fc = J.tempo * Q.corre;
      soma('coluna', -Q.inclina, 0, 0, wa); soma('cabeca', -Q.chifre - .1, 0, 0, wa);
      soma('bracoD', -.5, 0, -.15, wa); soma('antebD', -.7, 0, 0, wa); soma('bracoE', -.3 + Math.sin(fc) * .25, 0, .2, wa); soma('antebE', -.6, 0, 0, wa);
      [['D', 0], ['E', Math.PI]].forEach(([l, d]) => { const s = Math.sin(fc + d), up = Math.max(0, Math.cos(fc + d));
        soma('coxa' + l, .2 + .5 * s + .3 * up, 0, 0, wa); soma('canela' + l, -.3 - .9 * up, 0, 0, wa); soma('pe' + l, .1 - .4 * s, 0, 0, wa); });
    } else {   /* o machado desce em arco: 0,13 s até o chão, depois volta devagar */
      const f = ta < .13 ? Math.sin(ta / .13 * Math.PI / 2) : 1, volta = Math.max(0, 1 - Math.max(0, ta - .2) / .55);
      const arco = Q.ergue + (Q.desce - Q.ergue) * f, g = wa * volta;
      soma('coluna', Q.costas * (1 - f) - Q.frente * f, 0, 0, g); soma('peito', -.1 * f, .12 * f, 0, g); soma('cabeca', -.15 * f, 0, 0, g);
      soma('ombroD', .25 * (1 - f), 0, 0, g); soma('bracoD', arco, 0, -.1, g); soma('antebD', .55 * (1 - f) + .1 * f, 0, 0, g); soma('maoD', .35 * (1 - f) - .25 * f, 0, 0, g);
      soma('bracoE', .9 * (1 - f) - .3 * f, 0, .25, g); soma('antebE', .35 * (1 - f) - .4 * f, 0, 0, g);
      soma('coxaD', .12 + .25 * f, 0, 0, g); soma('canelaD', -.2 - .35 * f, 0, 0, g); soma('peD', .08 + .1 * f, 0, 0, g);
      soma('coxaE', -.12 - .1 * f, 0, 0, g); soma('canelaE', -.15, 0, 0, g); soma('peE', .27 + .1 * f, 0, 0, g);
      queda += .07 * f * g;
    }
  }

  /* --- rugido (troca de fase): ergue a cabeça, abre os braços e o peito --- */
  if (w.ruge > .01){
    const k = e.ruge > 0 ? 1 - e.ruge / 1.3 : 1, sobe = Math.sin(Math.min(1, k * 1.6) * Math.PI / 2), tr = Math.sin(J.tempo * 37) * .03, wr = w.ruge * vivo;
    soma('coluna', .12 * sobe, 0, 0, wr); soma('peito', .1 * sobe, 0, 0, wr); soma('cabeca', Q.ruge * sobe + tr, tr, 0, wr);
    soma('bracoD', .5 * sobe, 0, -.7 * sobe, wr); soma('antebD', .4 * sobe, 0, 0, wr);
    soma('bracoE', .5 * sobe, 0, .7 * sobe, wr); soma('antebE', .6 * sobe, 0, 0, wr);
    soma('coxaD', .1 * sobe, 0, 0, wr); soma('canelaD', -.2 * sobe, 0, 0, wr); soma('coxaE', .1 * sobe, 0, 0, wr); soma('canelaE', -.2 * sobe, 0, 0, wr);
  }
  /* --- atordoado: cabeça pesa, o corpo balança e o machado arrasta --- */
  if (w.tonto > .01){
    const wt = w.tonto * vivo, bal = Math.sin(J.tempo * 3.9) * .1;
    soma('coluna', -.18, bal * .5, bal * .6, wt); soma('cabeca', -Q.tonto, bal, bal * .6, wt);
    soma('bracoD', -.1, 0, .1, wt); soma('maoD', -.3, 0, 0, wt); soma('bracoE', 0, 0, -.1, wt);
    soma('coxaD', .2, 0, 0, wt); soma('canelaD', -.4, 0, 0, wt); soma('peD', .2, 0, 0, wt);
    queda += .04 * wt;
  }
  /* --- reação ao golpe --- */
  if (e.reage > 0 && !morto){ const r = Math.min(1, e.reage); soma('coluna', .12, 0, 0, r); soma('cabeca', .22, -.1, 0, r); soma('bracoE', .3, 0, .2, r); soma('antebE', .3, 0, 0, r); }
  /* --- derrota: cai de joelhos, o machado escorrega e o tronco tomba para a frente --- */
  if (w.morte > .01){
    const ag = morto ? Math.min(1, e.t / .5) : 1, q = morto ? Math.min(1, Math.max(0, (e.t - .5) / .7)) : 0, wm = w.morte;
    const es = Math.sin(J.tempo * 29) * .06 * (1 - q);
    soma('cabeca', .35 * ag * (1 - q) - .5 * q + es, es, 0, wm); soma('coluna', .15 * ag * (1 - q) - .55 * q, 0, .1 * q, wm);
    soma('coxaD', 1.25 * ag, 0, 0, wm); soma('canelaD', -1.9 * ag, 0, 0, wm); soma('peD', .6 * ag, 0, 0, wm);
    soma('coxaE', .9 * ag, 0, 0, wm); soma('canelaE', -1.7 * ag, 0, 0, wm); soma('peE', .7 * ag, 0, 0, wm);
    queda += .42 * ag * wm;
    soma('bracoD', .3 * ag - .1 * q, 0, .2 * q, wm); soma('maoD', -.6 * q, 0, 0, wm); soma('bracoE', .5 * ag, 0, -.2, wm); soma('antebE', .5 * ag, 0, 0, wm);
  }

  /* aplica: guinada · arfagem · rolagem, no referencial de repouso */
  a3OcioCombate(a, w, t, dt, M.anda, {raiz:'raiz', tronco:'peito', cab:'cabeca'});
  const E = R.E, q = R.q, rz = R.por.raiz;
  if (rz){ if (R.raizY0 == null) R.raizY0 = rz.position.y; rz.position.y = R.raizY0 - queda; }
  for (const n of A3D_MN_OSSOS){
    const b = R.por[n]; if (!b) continue; const v = a[n];
    b.quaternion.setFromAxisAngle(E.U, v[1]); q.setFromAxisAngle(E.R, v[0]); b.quaternion.multiply(q); q.setFromAxisAngle(E.F, v[2]); b.quaternion.multiply(q);
  }
}
