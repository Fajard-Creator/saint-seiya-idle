/* =========================================================
   AUTÔMATO COM ESQUELETO (v0.47, PDF V3 requisito 11: moveset próprio por espécie)
   A forma continua a mesma (Hunyuan3D a partir da pintura, com a pintura projetada), agora com 19 ossos
   (tools/rigar-automato.py → js/data/rig-automato.js): tronco, cabeça, dois braços, duas pernas e o machado de duas
   lâminas rígido na mão direita. Os triângulos de "cola" entre braço, coxa e machado saem da malha (RIG_AUTOMATO.corte).
   Movimento procedural, original (nenhuma animação pronta de terceiros), pensado como MÁQUINA de bronze:
   - marcha pesada de joelho firme: a perna sobe reta, o pé bate plano e o corpo dá um tranco a cada pisada;
   - parada: a cabeça gira em degraus como um servo, o peito pulsa como pistão e o machado não balança;
   - pisão (golpe 'circulo' do autômato): ergue o joelho direito e o machado acima da cabeça, trava, e bate os dois no
     chão de uma vez, afundando o quadril; volta devagar (o dano continua na mesma janela de antes);
   - reação: tranco seco; atordoado: falha de servo (tremidas em degraus, cabeça caída);
   - derrota: desliga — a cabeça cai, os braços pesam, os joelhos cedem e o tronco tomba para a frente.
   Ângulos no referencial do corpo (RIG_AUTOMATO.frente/lado). Valores de ajuste visual, provisórios.
   ========================================================= */
const A3D_AT = {
  passo:.3, ergue:.55, joelho:.5, tranco:.035, bracos:.05,
  resp:.025, servo:{passo:.12, giro:.32, ritmo:.45},
  pisao:{joelho:1.15, canela:-1.2, machado:2.3, costas:.18, desce:.4, frente:.42, afunda:.09},
  tonto:.4, suave:{prep:8, atq:22, tonto:6, morte:6}
};
const A3D_AT_OSSOS = ['raiz', 'coluna', 'peito', 'cabeca', 'ombroD', 'bracoD', 'antebD', 'maoD', 'machado',
  'ombroE', 'bracoE', 'antebE', 'maoE', 'coxaD', 'canelaD', 'peD', 'coxaE', 'canelaE', 'peE'];
function a3dAutomatoRig(T, g){
  if (typeof RIG_AUTOMATO !== 'object' || typeof montarRig !== 'function') return null;
  const rig = montarRig(T, g, RIG_AUTOMATO); if (!rig) return null;
  const [fx, fz] = RIG_AUTOMATO.frente, [rx, rz] = RIG_AUTOMATO.lado;
  rig.E = {F:new T.Vector3(fx, 0, fz), R:new T.Vector3(rx, 0, rz), U:new T.Vector3(0, 1, 0)};
  rig.q = new T.Quaternion(); rig.ang = {}; rig.w = {prep:0, atq:0, tonto:0, morte:0};
  A3D_AT_OSSOS.forEach(n => { rig.ang[n] = [0, 0, 0]; });
  rig.pose = a3dAutomatoPose; rig.ossosLista = A3D_AT_OSSOS;
  return rig;
}
/* degrau de servo: o valor anda em saltos, não em curva contínua */
function a3dServo(x, passo){ return Math.round(x / passo) * passo; }
/* pose do quadro. ang[n] = [arfagem (+ leva para a frente o que aponta para baixo; + inclina para trás o que aponta
   para cima), guinada (+ vira para a esquerda), rolagem (+ ergue o lado esquerdo)] */
function a3dAutomatoPose(J, e, M, dt){
  const R = M.rig, Q = A3D_AT, a = R.ang, t = J.tempo + (e.x || 0) * .41, w = R.w, sv = Q.suave;
  for (const n in a){ a[n][0] = a[n][1] = a[n][2] = 0; }
  const soma = (n, p, y, r, k = 1) => { const v = a[n]; v[0] += p * k; v[1] += y * k; v[2] += r * k; };
  const morto = e.estado === 'morto';
  const vai = (k, alvo, r) => { w[k] += (alvo - w[k]) * Math.min(1, dt * r); };
  a3ContatoRig(e,M,dt,.12);
  vai('tonto', e.stun > 0 && !morto ? 1 : 0, sv.tonto); vai('morte', morto ? 1 : 0, sv.morte);
  const vivo = 1 - w.morte, livre = vivo * (1 - w.prep) * (1 - w.atq);
  let queda = 0;   /* quanto o quadril desce (unidades da forma, ~2,3 de altura) */

  /* --- parada: pistão no peito, cabeça em degraus de servo, machado firme --- */
  const pistao = Math.sin(t * 2.2), S_ = Q.servo;
  soma('peito', -pistao * Q.resp, 0, 0, vivo); soma('coluna', pistao * Q.resp * .4, 0, 0, vivo);
  soma('cabeca', a3dServo(Math.sin(t * .41) * .08, .04), a3dServo(Math.sin(t * S_.ritmo) * S_.giro, S_.passo), 0, livre);
  soma('antebE', -.06, 0, 0, vivo);

  /* --- marcha: perna sobe reta, pé bate plano, tranco no corpo a cada pisada --- */
  const wA = (M.anda || 0) * livre, fi = e.passo || 0;
  if (wA > .01){
    [['D', 0], ['E', Math.PI]].forEach(([l, d]) => {
      const p = fi + d, s = Math.sin(p), up = Math.max(0, Math.cos(p)) ** 2;
      const cx = Q.passo * s + Q.ergue * up, cn = -Q.joelho * up;
      soma('coxa' + l, cx, 0, 0, wA); soma('canela' + l, cn, 0, 0, wA); soma('pe' + l, -(cx + cn), 0, 0, wA);
    });
    const pisada = Math.abs(Math.sin(fi)) ** 8;   /* pico quando um pé está no chão e o outro chega */
    soma('raiz', 0, Math.sin(fi) * .05, Math.sin(fi) * .045, wA);
    soma('peito', -Q.tranco * pisada * 2, 0, -Math.sin(fi) * .03, wA); soma('cabeca', Q.tranco * pisada * 3, 0, 0, wA);
    soma('bracoD', Math.sin(fi) * Q.bracos, 0, 0, wA); soma('bracoE', -Math.sin(fi) * Q.bracos, 0, 0, wA);
    queda += .025 * pisada * wA;
  }

  /* --- preparo do pisão: joelho direito alto, machado acima da cabeça com as duas mãos, trava e treme --- */
  const P_ = Q.pisao;
  if (w.prep > .01){
    const k = R.kPrep || 0, kk = k * k * (3 - 2 * k), wp = w.prep * vivo, tr = k > .7 ? a3dServo(Math.sin(J.tempo * 47) * .035, .0175) : 0;
    soma('coluna', P_.costas * kk, 0, 0, wp); soma('peito', .06 * kk, -.08 * kk, 0, wp); soma('cabeca', .08 * kk + tr, 0, 0, wp);
    soma('ombroD', .3 * kk, 0, 0, wp); soma('bracoD', P_.machado * kk + tr, 0, -.1 * kk, wp); soma('antebD', .5 * kk, 0, 0, wp); soma('maoD', .3 * kk, 0, 0, wp);
    soma('ombroE', .25 * kk, 0, 0, wp); soma('bracoE', 1.6 * kk, 0, .2 * kk, wp); soma('antebE', .6 * kk, 0, 0, wp);
    soma('coxaD', P_.joelho * kk, 0, 0, wp); soma('canelaD', P_.canela * kk, 0, 0, wp); soma('peD', .1 * kk, 0, 0, wp);
    soma('coxaE', .08 * kk, 0, 0, wp); soma('canelaE', -.18 * kk, 0, 0, wp); soma('peE', .1 * kk, 0, 0, wp);
    queda += .02 * kk * wp;
  }
  /* --- pisão: pé e machado batem juntos em 0,12 s; o quadril afunda; volta devagar como peso morto --- */
  if (w.atq > .01){
    const ta = R.tAtq || 0, f = ta < .12 ? Math.sin(ta / .12 * Math.PI / 2) : 1, volta = Math.max(0, 1 - Math.max(0, ta - .25) / .6), g = w.atq * vivo * volta;
    const arco = P_.machado + (P_.desce - P_.machado) * f, eco = ta > .12 ? Math.sin((ta - .12) * 38) * Math.exp(-(ta - .12) * 9) * .04 : 0;
    soma('coluna', P_.costas * (1 - f) - P_.frente * f + eco, 0, 0, g); soma('peito', -.08 * f, .1 * f, 0, g); soma('cabeca', -.12 * f - eco, 0, 0, g);
    soma('ombroD', .3 * (1 - f), 0, 0, g); soma('bracoD', arco, 0, -.1, g); soma('antebD', .5 * (1 - f) + .1 * f, 0, 0, g); soma('maoD', .3 * (1 - f) - .2 * f, 0, 0, g);
    soma('ombroE', .25 * (1 - f), 0, 0, g); soma('bracoE', 1.6 - 1.5 * f, 0, .2, g); soma('antebE', .6 * (1 - f), 0, 0, g);
    soma('coxaD', P_.joelho * (1 - f) + .3 * f, 0, 0, g); soma('canelaD', P_.canela * (1 - f) - .45 * f, 0, 0, g); soma('peD', .1 + .15 * f, 0, 0, g);
    soma('coxaE', .08 + .2 * f, 0, 0, g); soma('canelaE', -.18 - .35 * f, 0, 0, g); soma('peE', .1 + .15 * f, 0, 0, g);
    queda += P_.afunda * f * g;
  }
  /* --- atordoado: falha de servo — tremidas em degraus, cabeça caída, machado pendendo --- */
  if (w.tonto > .01){
    const wt = w.tonto * vivo, fal = a3dServo(Math.sin(J.tempo * 13) * Math.sin(J.tempo * 3.1) * .14, .07);
    soma('coluna', -.12, fal * .5, fal, wt); soma('cabeca', -Q.tonto, fal, fal * .7, wt);
    soma('bracoD', -.15, 0, .05, wt); soma('maoD', -.35, 0, 0, wt); soma('bracoE', -.1 + fal, 0, -.1, wt);
    soma('coxaD', .15, 0, 0, wt); soma('canelaD', -.3, 0, 0, wt); soma('peD', .15, 0, 0, wt);
    queda += .03 * wt;
  }
  /* --- reação ao golpe: tranco seco para trás --- */
  if (M.tranco.z>0 && !morto){
    const r=M.tranco.z, lado=M.ladoChoque;
    soma('coluna',.17*r,.14*lado,-.19*lado);
    soma('cabeca',a3dServo(.26*r,.1),a3dServo(.25*lado,.1),0);
    soma('bracoE',.25*r,0,.1*r-.13*lado);
    soma('bracoD',.18*r,0,-.1*r-.13*lado);
  }
  /* --- derrota: desliga — cabeça cai, braços pesam, joelhos cedem e o tronco tomba para a frente --- */
  if (w.morte > .01){
    const ag = morto ? Math.min(1, e.t / .45) : 1, q = morto ? Math.min(1, Math.max(0, (e.t - .45) / .6)) : 0, wm = w.morte;
    soma('cabeca', -.6 * ag, 0, .15 * ag, wm); soma('coluna', -.2 * ag - .45 * q, 0, .08 * q, wm); soma('peito', -.15 * ag, 0, 0, wm);
    soma('coxaD', 1.2 * ag, 0, 0, wm); soma('canelaD', -1.85 * ag, 0, 0, wm); soma('peD', .6 * ag, 0, 0, wm);
    soma('coxaE', 1.0 * ag, 0, 0, wm); soma('canelaE', -1.75 * ag, 0, 0, wm); soma('peE', .7 * ag, 0, 0, wm);
    soma('bracoD', -.25 * ag, 0, .15 * ag, wm); soma('maoD', -.5 * q, 0, 0, wm); soma('bracoE', -.3 * ag, 0, -.2 * ag, wm); soma('antebE', -.1 * ag, 0, 0, wm);
    queda += .44 * ag * wm;
  }

  /* aplica: guinada · arfagem · rolagem, no referencial de repouso */
  a3OcioCombate(a, w, t, dt, M.anda, {raiz:'raiz', tronco:'peito', cab:'cabeca'}, .8);
  const E = R.E, qq = R.q, rz = R.por.raiz;
  if (rz){ if (R.raizY0 == null) R.raizY0 = rz.position.y; rz.position.y = R.raizY0 - queda; }
  for (const n of A3D_AT_OSSOS){
    const b = R.por[n]; if (!b) continue; const v = a[n];
    b.quaternion.setFromAxisAngle(E.U, v[1]); qq.setFromAxisAngle(E.R, v[0]); b.quaternion.multiply(qq); qq.setFromAxisAngle(E.F, v[2]); b.quaternion.multiply(qq);
  }
}
/* pré-aquecimento do shader com 19 ossos (o mesmo programa serve ao Minotauro) antes do primeiro autômato */
function a3dAutomatoAquecer(J, mat){
  if (typeof RIG_AUTOMATO !== 'object' || !mat) return null;
  const g = typeof m3Geometria === 'function' ? m3Geometria(J, 'automato') : null; if (!g) return null;
  const rig = a3dAutomatoRig(THREE, g); if (!rig) return null;
  const m = a3dQuimeraMalha(THREE, g, mat.clone(), rig); m.material.onBeforeCompile = mat.onBeforeCompile; m.material.userData.U = mat.userData.U;
  m.material.customProgramCacheKey = mat.customProgramCacheKey;   /* moldes r2: o clone não copia a chave (com vistas ela muda) */
  m.castShadow = true; m.scale.setScalar(.005);
  return m;
}
