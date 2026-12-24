/* =========================================================
   HARPIA COM ESQUELETO (v0.48, PDF V3 requisito 11: moveset próprio por espécie)
   A forma continua a mesma (Hunyuan3D a partir da pintura, com a pintura projetada), agora com 16 ossos
   (tools/rigar-harpia.py → js/data/rig-harpia.js): tronco, pescoço, cabeça, três por asa (braço, gancho e penas longas)
   e três por perna (coxa, canela e garra). O bater de asas deixa de ser o do shader (uVoo) e passa aos ossos.
   Movimento procedural, original (nenhuma animação pronta de terceiros):
   - voo parado: asas abertas batendo (o gancho atrasa em relação ao braço e as penas arrastam atrás), o corpo sobe
     quando as asas descem, as pernas pendem para trás e balançam, a cabeça vigia o alvo;
   - preparo do mergulho: sobe as asas bem alto e abertas, recolhe as garras à frente, cabeça baixa, tremor no fim;
   - mergulho (o golpe em linha): corpo deitado de cabeça à frente, asas varridas para trás, garras esticadas para a
     frente e abertas no contato (o dano continua na mesma janela de antes);
   - reação (encolhe as asas), atordoada (asas caídas e tortas, batida fraca e irregular) e queda na derrota.
   Ângulos no referencial do corpo (RIG_HARPIA.frente/lado). Valores de ajuste visual, provisórios.
   ========================================================= */
const A3D_HP = {
  bate:8.5, abre:.62, amp:.45, atraso:.8, ponta:.35, penas:.22, sobe:.035,
  pernas:.32, balanco:.1, olhar:.2,
  prep:{ergue:1.05, garra:.65, cabeca:.3, treme:.03},
  mergulho:{deita:.62, varre:.7, fecha:.18, garras:.95},
  suave:{prep:10, atq:16, tonto:6, morte:6}
};
const A3D_HP_OSSOS = ['raiz', 'coluna', 'pescoco', 'cabeca', 'asaD', 'pontaD', 'penasD', 'asaE', 'pontaE', 'penasE',
  'coxaD', 'canelaD', 'garraD', 'coxaE', 'canelaE', 'garraE'];
function a3dHarpiaRig(T, g){
  if (typeof RIG_HARPIA !== 'object' || typeof montarRig !== 'function') return null;
  const rig = montarRig(T, g, RIG_HARPIA); if (!rig) return null;
  const [fx, fz] = RIG_HARPIA.frente, [rx, rz] = RIG_HARPIA.lado;
  rig.E = {F:new T.Vector3(fx, 0, fz), R:new T.Vector3(rx, 0, rz), U:new T.Vector3(0, 1, 0)};
  rig.q = new T.Quaternion(); rig.ang = {}; rig.w = {prep:0, atq:0, tonto:0, morte:0};
  A3D_HP_OSSOS.forEach(n => { rig.ang[n] = [0, 0, 0]; });
  rig.pose = a3dHarpiaPose; rig.ossosLista = A3D_HP_OSSOS;
  return rig;
}
/* pose do quadro. ang[n] = [arfagem (+ leva para a frente o que aponta para baixo; + inclina para trás o que aponta
   para cima), guinada (+ vira para a esquerda), rolagem (+ abaixa o lado direito / ergue o esquerdo)].
   Asa direita aberta = rolagem negativa; asa esquerda aberta = rolagem positiva (s = +1 na direita, -1 na esquerda). */
function a3dHarpiaPose(J, e, M, dt){
  const R = M.rig, Q = A3D_HP, a = R.ang, t = J.tempo + (e.x || 0) * .29, w = R.w, sv = Q.suave;
  for (const n in a){ a[n][0] = a[n][1] = a[n][2] = 0; }
  const soma = (n, p, y, r, k = 1) => { const v = a[n]; v[0] += p * k; v[1] += y * k; v[2] += r * k; };
  const morto = e.estado === 'morto';
  const vai = (k, alvo, r) => { w[k] += (alvo - w[k]) * Math.min(1, dt * r); };
  a3ContatoRig(e,M,dt,.22);
  vai('tonto', e.stun > 0 && !morto ? 1 : 0, sv.tonto); vai('morte', morto ? 1 : 0, sv.morte);
  const vivo = 1 - w.morte, voa = vivo * (1 - w.atq) * (1 - .6 * w.tonto);
  let sobe = 0;   /* altura extra do corpo (unidades da forma, ~2,2 de altura) */

  /* --- voo parado: batida com o gancho atrasado e as penas arrastando --- */
  const fase = t * Q.bate * (1 - .45 * w.tonto) + (M.faseAsa || 0), bat = Math.sin(fase);
  const irreg = w.tonto * Math.sin(t * 2.3) * .35;   /* atordoada: uma asa bate mais baixo que a outra */
  [['D', 1], ['E', -1]].forEach(([l, s]) => {
    const abre = Q.abre + Q.amp * bat + (s > 0 ? irreg : -irreg);
    soma('asa' + l, -.12, 0, -s * abre, voa);
    soma('ponta' + l, 0, 0, -s * (Q.ponta * Math.sin(fase - Q.atraso) + .15), voa);
    soma('penas' + l, -Q.penas - .08 * Math.sin(fase - Q.atraso * 1.5), 0, -s * .12 * bat, voa);
    const bal = Math.sin(t * 2.1 + (s > 0 ? 0 : 1.3)) * Q.balanco;
    soma('coxa' + l, -Q.pernas + bal, 0, 0, voa); soma('canela' + l, .35 - bal * .5, 0, 0, voa); soma('garra' + l, .25 + bal, 0, 0, voa);
  });
  sobe += -Q.sobe * bat * voa;   /* asas descendo (bat < 0) levantam o corpo */
  soma('raiz', -.12, 0, 0, voa); soma('coluna', .04 * bat, 0, 0, voa);
  soma('pescoco', .05, Math.sin(t * .47) * Q.olhar * .5, 0, voa); soma('cabeca', -.15 - .03 * bat, Math.sin(t * .47 + .6) * Q.olhar, Math.sin(t * .33) * .05, voa);

  /* --- preparo do mergulho: asas no alto, garras recolhidas à frente, cabeça mirando o alvo --- */
  const P_ = Q.prep;
  if (w.prep > .01){
    const k = R.kPrep || 0, kk = k * k * (3 - 2 * k), wp = w.prep * vivo, tr = k > .65 ? Math.sin(J.tempo * 51) * P_.treme : 0;
    [['D', 1], ['E', -1]].forEach(([l, s]) => {
      soma('asa' + l, .15 * kk, 0, -s * (P_.ergue * kk + tr), wp); soma('ponta' + l, 0, 0, -s * .2 * kk, wp);
      soma('coxa' + l, (P_.garra + Q.pernas) * kk, 0, 0, wp); soma('canela' + l, -.75 * kk, 0, 0, wp); soma('garra' + l, .3 * kk, 0, 0, wp);
    });
    soma('raiz', .15 * kk, 0, 0, wp); soma('pescoco', -.15 * kk, 0, 0, wp); soma('cabeca', -P_.cabeca * kk + tr, 0, 0, wp);
    sobe += .12 * kk * wp;
  }
  /* --- mergulho: deitada de cabeça à frente, asas varridas para trás, garras esticadas --- */
  const G = Q.mergulho;
  if (w.atq > .01){
    const ta = R.tAtq || 0, wa = w.atq * vivo, agarra = Math.min(1, Math.max(0, (ta - .12) / .1));
    soma('raiz', -G.deita, 0, 0, wa); soma('pescoco', .2, 0, 0, wa); soma('cabeca', .1, 0, 0, wa);
    [['D', 1], ['E', -1]].forEach(([l, s]) => {
      soma('asa' + l, -G.varre, 0, -s * G.fecha, wa); soma('ponta' + l, -.25, 0, -s * .1, wa); soma('penas' + l, -.35, 0, 0, wa);
      soma('coxa' + l, G.garras, 0, 0, wa); soma('canela' + l, .4 - .5 * agarra, 0, 0, wa); soma('garra' + l, -.2 + .6 * agarra, 0, 0, wa);
    });
  }
  /* --- reação: encolhe as asas e joga a cabeça para trás --- */
  if (M.tranco.z>0 && !morto){
    const r=M.tranco.z, lado=M.ladoChoque;
    soma('asaD',0,0,.35*r+.24*lado);
    soma('asaE',0,0,-.35*r+.24*lado);
    soma('cabeca',.3*r,.24*lado,0);
    soma('raiz',.12*r,0,-.26*lado);
  }
  /* --- atordoada: cabeça caída e balançando, pernas soltas --- */
  if (w.tonto > .01){
    const wt = w.tonto * vivo, bal = Math.sin(J.tempo * 3.7) * .12;
    soma('pescoco', -.3, bal, 0, wt); soma('cabeca', -.25, bal, bal, wt); soma('raiz', 0, 0, bal * .5, wt);
    soma('coxaD', .2, 0, 0, wt); soma('coxaE', -.1, 0, 0, wt);
    sobe -= .1 * wt;
  }
  /* --- derrota: asas murcham, o corpo tomba de lado e as garras se fecham --- */
  if (w.morte > .01){
    const q = morto ? Math.min(1, e.t / .55) : 1, wm = w.morte;
    soma('raiz', -.3 * q, 0, .85 * q, wm); soma('pescoco', -.4 * q, .3 * q, 0, wm); soma('cabeca', -.2 * q, 0, .2 * q, wm);
    soma('asaD', -.2 * q, 0, .1 * q, wm); soma('asaE', -.2 * q, 0, -.4 * q, wm); soma('penasD', -.3 * q, 0, 0, wm); soma('penasE', -.3 * q, 0, 0, wm);
    ['D', 'E'].forEach(l => { soma('coxa' + l, .8 * q, 0, 0, wm); soma('canela' + l, -1.2 * q, 0, 0, wm); soma('garra' + l, .9 * q, 0, 0, wm); });
  }

  /* aplica: guinada · arfagem · rolagem, no referencial de repouso */
  a3OcioCombate(a, w, t, dt, M.anda, {raiz:'raiz', tronco:'coluna', pesc:'pescoco', cab:'cabeca'});
  const E = R.E, qq = R.q, rz = R.por.raiz;
  if (rz){ if (R.raizY0 == null) R.raizY0 = rz.position.y; rz.position.y = R.raizY0 + sobe; }
  for (const n of A3D_HP_OSSOS){
    const b = R.por[n]; if (!b) continue; const v = a[n];
    b.quaternion.setFromAxisAngle(E.U, v[1]); qq.setFromAxisAngle(E.R, v[0]); b.quaternion.multiply(qq); qq.setFromAxisAngle(E.F, v[2]); b.quaternion.multiply(qq);
  }
}
/* pré-aquecimento do shader com 16 ossos antes da primeira harpia */
function a3dHarpiaAquecer(J, mat){
  if (typeof RIG_HARPIA !== 'object' || !mat) return null;
  const g = typeof m3Geometria === 'function' ? m3Geometria(J, 'harpia') : null; if (!g) return null;
  const rig = a3dHarpiaRig(THREE, g); if (!rig) return null;
  const m = a3dQuimeraMalha(THREE, g, mat.clone(), rig); m.material.onBeforeCompile = mat.onBeforeCompile; m.material.userData.U = mat.userData.U;
  m.material.customProgramCacheKey = mat.customProgramCacheKey;   /* moldes r2: o clone não copia a chave (com vistas ela muda) */
  m.castShadow = true; m.scale.setScalar(.005);
  return m;
}
