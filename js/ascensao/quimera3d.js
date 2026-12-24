/* =========================================================
   QUIMERA COM ESQUELETO (v0.26, pedido do usuário: "chefe 3D bem melhor, com movimentação realista")
   A forma continua a mesma (Hunyuan3D a partir da pintura, com a pintura projetada), agora com 30 ossos
   (tools/rigar-quimera.py → js/data/rig-quimera.js): tronco, 4 patas, cauda-serpente, cabeça de cabra e asas.
   O movimento é todo procedural (nenhuma animação pronta de terceiros):
   - andar de quadrúpede em sequência lateral (trás-esq., frente-esq., trás-dir., frente-dir.), a pata sobe ao
     avançar e pousa plana; o quadril e o peito balançam com o passo e a cabeça compensa;
   - parada: respira, a cabeça do leão olha em volta, a de cabra vira sozinha, a serpente ondula e às vezes dá o bote,
     as asas respiram;
   - preparo (agacha, recolhe a cabeça e abre as asas), bote (cabeça e pata da frente avançam, asas batem para baixo),
     salto (patas da frente esticadas para a frente e as de trás para trás), rugido (empina, abre as asas),
     atordoado (cabeças caídas), reação ao golpe e agonia na morte.
   Os ângulos estão no referencial do corpo: o corpo da forma está em três-quartos (RIG_QUIMERA.frente/lado).
   Valores de ajuste visual, provisórios.
   ========================================================= */
const A3D_QM = {
  passoF:.3, passoT:.26, ergueF:.55, ergueT:.5,   /* patas: balanço para a frente/trás e quanto a pata sobe ao avançar */
  resp:.022, olhar:.12, cabra:.22, serpente:.16, asaResp:.07,
  agacha:.2, recolhe:.28, abreAsas:.55, bote:.42, pata:.85,
  ruge:.42, rugeAsas:.75, tonto:.3, suave:{prep:10, atq:16, ruge:7, tonto:6, morte:8}
};
const A3D_QM_OSSOS = ['raiz', 'coluna', 'peito', 'pescoco', 'cabeca', 'bracoD', 'antebD', 'mFD', 'bracoE', 'antebE', 'mFE',
  'coxaD', 'canelaD', 'metaD', 'mTD', 'coxaE', 'canelaE', 'metaE', 'mTE', 'cauda1', 'cauda2', 'cauda3', 'cauda4', 'cobra',
  'cabraP', 'cabra', 'asaE1', 'asaE2', 'asaD1', 'asaD2'];
/* esqueleto na malha (devolve null sem o arquivo do esqueleto: aí fica a forma parada com as duas poses, como antes) */
function a3dQuimeraRig(T, g){
  if (typeof RIG_QUIMERA !== 'object' || typeof montarRig !== 'function') return null;
  const rig = montarRig(T, g, RIG_QUIMERA); if (!rig) return null;
  const [fx, fz] = RIG_QUIMERA.frente, [rx, rz] = RIG_QUIMERA.lado;
  rig.E = {F:new T.Vector3(fx, 0, fz), R:new T.Vector3(rx, 0, rz), U:new T.Vector3(0, 1, 0)};
  rig.q = new T.Quaternion(); rig.ang = {}; rig.w = {prep:0, atq:0, ruge:0, tonto:0, morte:0};
  A3D_QM_OSSOS.forEach(n => { rig.ang[n] = [0, 0, 0]; });
  rig.pose = a3dQuimeraPose;
  return rig;
}
function a3dQuimeraMalha(T, g, mat, rig){
  mat.skinning = true;
  const m = new T.SkinnedMesh(g, mat); m.add(rig.ossos[0]); m.bind(rig.esq); m.frustumCulled = false; m.userData.rig = rig;
  return m;
}
/* ocioso de combate (rodada 3): troca o peso do corpo, respira mais forte logo depois de golpear e vigia com
   sacadas curtas de cabeça (olha, para, olha de novo). Vale parado e andando; some no golpe, no atordoamento e na morte.
   os = {raiz, tronco, pesc, cab} nomes dos ossos; amp escala tudo (o lobo já tem ocioso próprio quando calmo). */
function a3OcioCombate(a, w, t, dt, anda, os, amp = 1){
  w.folego = Math.max((w.folego || 0) - dt * .3, w.atq || 0);
  const k = amp * (1 - w.morte) * (1 - (w.atq || 0)) * (1 - .6 * (w.prep || 0)) * (1 - .7 * (w.tonto || 0)) * (1 - .45 * Math.min(1, anda || 0));
  if (!(k > .001)) return;
  const so = (n, p, y, r) => { const v = n && a[n]; if (v){ v[0] += p * k; v[1] += y * k; v[2] += r * k; } };
  const fo = w.folego, resp = Math.sin(t * (2 + 1.6 * fo)), fr = 1 + 1.5 * fo;
  const peso = Math.sin(t * .55) + .35 * Math.sin(t * 1.27 + 1.3);
  const h = x => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s) - .5; };
  const fa = t * .62, i = Math.floor(fa), f = Math.min(1, (fa - i) / .16), e = f * f * (3 - 2 * f);
  const gy = h(i) + (h(i + 1) - h(i)) * e, gp = h(i + 7.3) + (h(i + 8.3) - h(i + 7.3)) * e;
  so(os.raiz, 0, peso * .03, peso * .045);
  so(os.tronco, resp * .03 * fr, 0, -peso * .03);
  so(os.pesc, -resp * .015 * fr, gy * .22, 0);
  so(os.cab, gp * .14 - resp * .012 * fr, gy * (os.pesc ? .4 : .6), gy * .05);
}
/* pose do quadro. ang[n] = [arfagem (eixo lateral: + ergue o que aponta para a frente e leva a pata para a frente),
   guinada (eixo vertical: + vira para a esquerda do leão), rolagem (eixo do corpo: + ergue a asa esquerda)] */
function a3dQuimeraPose(J, e, M, dt){
  const R = M.rig, Q = A3D_QM, a = R.ang, t = J.tempo + (e.x || 0) * .37, w = R.w, sv = Q.suave;
  for (const n in a){ a[n][0] = a[n][1] = a[n][2] = 0; }
  const soma = (n, p, y, r, k = 1) => { const v = a[n]; v[0] += p * k; v[1] += y * k; v[2] += r * k; };
  const morto = e.estado === 'morto';
  const vai = (k, alvo, r) => { w[k] += (alvo - w[k]) * Math.min(1, dt * r); };
  vai('prep', e.estado === 'prep' ? 1 : 0, sv.prep); vai('atq', e.estado === 'atq' ? 1 : 0, sv.atq);
  vai('ruge', e.ruge > 0 && !morto ? 1 : 0, sv.ruge); vai('tonto', e.stun > 0 && !morto ? 1 : 0, sv.tonto); vai('morte', morto ? 1 : 0, sv.morte);
  if (e.estado === 'prep' && e.golpe){ R.kPrep = Math.min(1, e.t / e.golpe.prep); R.salta = !!e.salto; }
  if (e.estado === 'atq') R.tAtq = e.t;
  const vivo = 1 - w.morte;
  /* --- parada (sempre por baixo) --- */
  const resp = Math.sin(t * 1.7) * Q.resp;
  soma('coluna', resp, 0, 0, vivo); soma('peito', -resp * .7, 0, 0, vivo);
  soma('pescoco', Math.sin(t * .5 + 1) * .03, Math.sin(t * .29) * .04, 0, vivo);
  soma('cabeca', Math.sin(t * .57) * .05, Math.sin(t * .41) * Q.olhar + Math.sin(t * 1.3) * .03, Math.sin(t * .37) * .03, vivo);
  soma('cabraP', Math.sin(t * .8 + 2) * .05, Math.sin(t * .63 + 2) * Q.cabra, 0, vivo);
  soma('cabra', Math.sin(t * .9) * .09, Math.sin(t * .47 + 1) * Q.cabra * .6, Math.sin(t * .7) * .05, vivo);
  for (let i = 1; i <= 4; i++) soma('cauda' + i, Math.sin(t * 1.1 - i * .7) * .05, Math.sin(t * 1.5 - i * .9) * Q.serpente, 0, vivo);
  const sib = Math.max(0, Math.sin(t * 1.46)) ** 12;   /* a serpente dá o bote de vez em quando (pico curto a cada ~4 s) */
  soma('cauda4', -.12 * sib, 0, 0, vivo); soma('cobra', Math.sin(t * .9) * .1 - .38 * sib, Math.sin(t * 1.5 - 4.5) * .22, 0, vivo);
  const asa = Math.sin(t * 1.2) * Q.asaResp + .02, asa2 = Math.sin(t * 1.2 - .8) * .05;
  soma('asaE1', 0, 0, asa, vivo); soma('asaD1', 0, 0, -asa, vivo); soma('asaE2', 0, 0, asa2, vivo); soma('asaD2', 0, 0, -asa2, vivo);
  /* --- andar --- */
  const wA = (M.anda || 0) * vivo, fi = e.passo || 0;
  if (wA > .01){
    [['E', 0], ['D', Math.PI]].forEach(([l, d]) => {
      const pT = fi - d, pF = fi - d - Math.PI / 2;
      let s = Math.sin(pF), up = Math.max(0, Math.cos(pF)) ** 1.5;
      soma('braco' + l, Q.passoF * s, 0, 0, wA); soma('anteb' + l, -Q.ergueF * up, 0, 0, wA); soma('mF' + l, -Q.passoF * s + Q.ergueF * up * .8, 0, 0, wA);
      s = Math.sin(pT); up = Math.max(0, Math.cos(pT)) ** 1.5;
      soma('coxa' + l, Q.passoT * s, 0, 0, wA); soma('canela' + l, -Q.ergueT * .5 * up, 0, 0, wA); soma('meta' + l, Q.ergueT * up, 0, 0, wA);
      soma('mT' + l, -Q.passoT * s * (1 - up) - Q.ergueT * .5 * up, 0, 0, wA);
    });
    soma('raiz', 0, Math.sin(fi) * .03, Math.sin(fi) * .04, wA); soma('peito', 0, -Math.sin(fi) * .03, -Math.sin(fi + Math.PI / 2) * .03, wA);
    soma('cabeca', -Math.sin(fi * 2) * .04, Math.sin(fi) * .03, 0, wA);
    soma('asaE1', 0, 0, Math.sin(fi * 2) * .04, wA); soma('asaD1', 0, 0, -Math.sin(fi * 2) * .04, wA);
    for (let i = 1; i <= 4; i++) soma('cauda' + i, 0, Math.sin(fi - i * .6) * .06, 0, wA);
  }
  // A cauda e a segunda cabeça se erguem gradualmente conforme a fera enfurece.
  R.furia=(R.furia||0)+(Math.min(1,(e.fase-1)*.5)-(R.furia||0))*(1-Math.exp(-dt*3));
  const alerta=R.furia*vivo*(1-w.prep)*(1-w.atq);
  soma('cabra',.19+Math.sin(t*4)*.06,.13*Math.sin(t*2),.08,alerta);
  soma('cobra',.31+.12*Math.sin(t*4.2),.28*Math.sin(t*3.5),-.11,alerta);
  /* --- preparo do golpe --- */
  if (w.prep > .01){
    const k = R.kPrep || 0, wp = w.prep * vivo;
    if (R.salta){   /* salto: agacha até 30% e voa com as patas esticadas */
      const ag = Math.min(1, k / .3), voo = k < .3 ? 0 : Math.sin(Math.min(1, (k - .3) / .5) * Math.PI / 2);
      const ag2 = ag * (1 - voo);
      ['D', 'E'].forEach(l => {
        soma('braco' + l, .2 * ag2 + .55 * voo, 0, 0, wp); soma('anteb' + l, -.4 * ag2 + .25 * voo, 0, 0, wp); soma('mF' + l, .2 * ag2 + .2 * voo, 0, 0, wp);
        soma('coxa' + l, .15 * ag2 - .55 * voo, 0, 0, wp); soma('canela' + l, -.2 * ag2 + .25 * voo, 0, 0, wp); soma('meta' + l, .25 * ag2 - .2 * voo, 0, 0, wp);
      });
      soma('pescoco', -.15 * ag2 + .2 * voo, 0, 0, wp); soma('cabeca', -.1 * ag2 + .1 * voo, 0, 0, wp);
      soma('asaE1', 0, 0, Q.abreAsas * (.4 * ag + .9 * voo), wp); soma('asaD1', 0, 0, -Q.abreAsas * (.4 * ag + .9 * voo), wp);
      soma('asaE2', 0, 0, .2 * voo, wp); soma('asaD2', 0, 0, -.2 * voo, wp);
      for (let i = 1; i <= 4; i++) soma('cauda' + i, -.12 * voo, 0, 0, wp);
    } else {   /* golpe no chão: agacha a frente, recolhe a cabeça, ergue as asas e as cabeças de cabra e serpente */
      const kk = k * k * (3 - 2 * k), tr = k > .72 ? Math.sin(J.tempo * 47) * .025 : 0;
      ['D', 'E'].forEach(l => { soma('braco' + l, Q.agacha * kk, 0, 0, wp); soma('anteb' + l, -Q.agacha * 1.6 * kk, 0, 0, wp); soma('mF' + l, Q.agacha * .6 * kk, 0, 0, wp); });
      soma('pescoco', Q.recolhe * kk + tr, 0, 0, wp); soma('cabeca', .12 * kk, tr, 0, wp);
      soma('asaE1', 0, 0, Q.abreAsas * kk, wp); soma('asaD1', 0, 0, -Q.abreAsas * kk, wp);
      soma('cabra', .3 * kk, 0, 0, wp); soma('cobra', .3 * kk, 0, 0, wp); soma('cauda4', .15 * kk, 0, 0, wp);
    }
  }
  /* --- o bote (estado 'atq', ~0,4 s): rápido para a frente e volta devagar --- */
  if (w.atq > .01){
    const ta = R.tAtq || 0, f = (ta < .12 ? ta / .12 : Math.max(0, 1 - (ta - .12) / .5)) * w.atq * vivo;
    soma('pescoco', -Q.bote, 0, 0, f); soma('cabeca', -.18, 0, 0, f);
    soma('bracoD', Q.pata, 0, 0, f); soma('antebD', -.45, 0, 0, f); soma('mFD', -.3, 0, 0, f);
    soma('bracoE', -.12, 0, 0, f); soma('coxaD', -.1, 0, 0, f); soma('coxaE', -.1, 0, 0, f);
    soma('asaE1', 0, 0, -.35, f); soma('asaD1', 0, 0, .35, f); soma('asaE2', 0, 0, -.2, f); soma('asaD2', 0, 0, .2, f);
    soma('cabra', -.4, 0, 0, f); soma('cobra', -.5, 0, 0, f); soma('cauda4', -.2, 0, 0, f);
  }
  /* A onda do bote alcança primeiro os ombros, depois as pontas e a cauda. */
  if (!morto){
    const acento = atraso => {
      const t = (R.tAtq || 0) - atraso;
      return t > 0 && t < .5 ? Math.sin(t*Math.PI*4) * (1-t*2) * w.atq : 0;
    };
    const r = Math.min(1,e.reage || 0);
    const ponta = acento(.085)*.65 + r*.33;
    soma('asaE2',.08*r,.12*r,ponta,vivo);
    soma('asaD2',.08*r,-.12*r,-ponta,vivo);
    soma('cabra',.22*r,-.24*r,0,vivo);
    soma('cobra',-.13*r,.33*r,0,vivo);
    for (let i=1;i<=4;i++) soma('cauda'+i,.21*acento(.03*i),.23*acento(.05*i),0,vivo);
  }
  /* --- rugido (troca de fase) --- */
  if (w.ruge > .01){
    const k = e.ruge > 0 ? 1 - e.ruge / 1.3 : 1, sobe = Math.sin(Math.min(1, k * 1.5) * Math.PI / 2), tr = Math.sin(J.tempo * 38) * .03, wr = w.ruge * vivo;
    soma('raiz', .1 * sobe, 0, 0, wr); soma('coxaD', -.1 * sobe, 0, 0, wr); soma('coxaE', -.1 * sobe, 0, 0, wr);
    soma('pescoco', Q.ruge * sobe + tr, 0, 0, wr); soma('cabeca', .22 * sobe, tr, 0, wr);
    soma('asaE1', 0, 0, Q.rugeAsas * sobe, wr); soma('asaD1', 0, 0, -Q.rugeAsas * sobe, wr); soma('asaE2', 0, 0, .25 * sobe, wr); soma('asaD2', 0, 0, -.25 * sobe, wr);
    soma('cabra', .4 * sobe, 0, 0, wr); soma('cobra', .45 * sobe, 0, 0, wr); soma('cauda3', .1 * sobe, 0, 0, wr);
  }
  /* --- atordoado e reação ao golpe --- */
  if (w.tonto > .01){
    const wt = w.tonto * vivo, bal = Math.sin(J.tempo * 4.3) * .08;
    soma('pescoco', -Q.tonto, bal, 0, wt); soma('cabeca', -.15, bal, bal * .5, wt); soma('cabra', -.3, -bal, 0, wt); soma('cobra', -.45, bal, 0, wt);
    soma('asaE1', 0, 0, -.25, wt); soma('asaD1', 0, 0, .25, wt);
  }
  if (e.reage > 0 && !morto){ const r = Math.min(1, e.reage); soma('pescoco', .2, 0, 0, r); soma('cabeca', .1, 0, 0, r); soma('asaE1', 0, 0, .18, r); soma('asaD1', 0, 0, -.18, r); }
  /* --- agonia e queda (o grupo ainda tomba e some; aqui o corpo se contorce e desaba) --- */
  if (w.morte > .01){
    const ag = morto ? Math.min(1, e.t / A3D_MORTE_CHEFE.agonia) : 1, q = morto ? Math.min(1, Math.max(0, (e.t - A3D_MORTE_CHEFE.agonia) / .6)) : 0;
    const es = Math.sin(J.tempo * 31) * .08 * (1 - q), wm = w.morte;
    soma('pescoco', .5 * ag * (1 - q) - .6 * q + es, es, 0, wm); soma('cabeca', .25 * ag - .2 * q, -es, 0, wm);
    soma('asaE1', 0, 0, (.9 * ag + es * 3) * (1 - q) - .4 * q, wm); soma('asaD1', 0, 0, -(.9 * ag + es * 3) * (1 - q) + .4 * q, wm);
    soma('cabra', .4 * ag - .5 * q, 0, 0, wm); soma('cobra', .5 * ag - .7 * q, es, 0, wm);
    ['D', 'E'].forEach(l => { soma('braco' + l, .25 * q, 0, 0, wm); soma('anteb' + l, -.6 * q, 0, 0, wm); soma('canela' + l, -.3 * q, 0, 0, wm); soma('meta' + l, .4 * q, 0, 0, wm); });
  }
  a3OcioCombate(a, w, t, dt, M.anda, {raiz:'raiz', tronco:'peito', pesc:'pescoco', cab:'cabeca'});
  /* aplica: guinada · arfagem · rolagem, no referencial de repouso (todos os ossos começam sem giro) */
  const E = R.E, q = R.q;
  for (const n of A3D_QM_OSSOS){
    const b = R.por[n]; if (!b) continue; const v = a[n];
    b.quaternion.setFromAxisAngle(E.U, v[1]); q.setFromAxisAngle(E.R, v[0]); b.quaternion.multiply(q); q.setFromAxisAngle(E.F, v[2]); b.quaternion.multiply(q);
  }
}
/* pré-aquecimento: o shader com esqueleto é outro programa; compila antes da luta (some na hora em que o chefe surge) */
function a3dQuimeraAquecer(J, mat){
  if (typeof RIG_QUIMERA !== 'object') return null;
  const g = typeof m3Geometria === 'function' ? m3Geometria(J, 'quimera') : null; if (!g || !mat) return null;
  const rig = a3dQuimeraRig(THREE, g); if (!rig) return null;
  const m = a3dQuimeraMalha(THREE, g, mat.clone(), rig); m.material.onBeforeCompile = mat.onBeforeCompile; m.material.userData.U = mat.userData.U;
  m.material.customProgramCacheKey = mat.customProgramCacheKey;   /* moldes r2: o clone não copia a chave (com vistas ela muda) */
  m.castShadow = true; m.scale.setScalar(.005);
  return m;
}
