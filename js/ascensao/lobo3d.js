/* =========================================================
   LOBO COM ESQUELETO (v0.46, PDF V3 requisito 11: moveset próprio por espécie, sem esqueleto humanoide genérico)
   A forma continua a mesma (Hunyuan3D a partir da pintura, com a pintura projetada), agora com 20 ossos
   (tools/rigar-lobo.py → js/data/rig-lobo.js): tronco, pescoço, cabeça, mandíbula, quatro patas e cauda.
   Movimento procedural, original (nenhuma animação pronta de terceiros):
   - trote de quadrúpede em pares diagonais (frente-dir. com trás-esq.), a pata sobe ao avançar e o lombo ondula;
   - parada: respira de boca entreaberta, fareja, a cabeça baixa vigia o alvo e a cauda abana devagar;
   - preparo do bote: abaixa o peito e a cabeça, recolhe as patas de trás como mola, arreganha a mandíbula e treme;
   - bote: as patas de trás empurram, as da frente se esticam para a frente, o corpo se alonga e a mandíbula fecha
     no contato (o dano continua na mesma janela de antes: só o visual mudou);
   - recuo: depois do bote ele dá alguns passos para trás de frente para o alvo, de cabeça baixa (estado `recuo`);
   - reação (encolhe e vira a cabeça), atordoado (cabeça pende e as patas abrem) e queda de lado na derrota.
   Ângulos no referencial do corpo (RIG_LOBO.frente/lado). Valores de ajuste visual, provisórios.
   ========================================================= */
const A3D_LB = {
  passoF:.42, passoT:.36, ergueF:.7, ergueT:.55, lombo:.05,
  resp:.03, fareja:.07, olhar:.18, abana:.22, boca:.12,
  agacha:.32, mola:.42, cabecaBaixa:.32, arreganha:.5, treme:.03,
  estica:.75, empurra:.6, fecha:.55, alonga:.14,
  recuo:{dur:.55, vel:.85, cabeca:.22},   /* segundos de recuo após o bote, fração da velocidade e cabeça baixa */
  tonto:.38, suave:{prep:12, atq:20, recuo:8, tonto:7, morte:7}
};
const A3D_LB_OSSOS = ['raiz', 'coluna', 'pescoco', 'cabeca', 'mandib', 'bracoD', 'antebD', 'mFD', 'bracoE', 'antebE', 'mFE',
  'coxaD', 'canelaD', 'mTD', 'coxaE', 'canelaE', 'mTE', 'cauda1', 'cauda2', 'cauda3'];
function a3dLoboRig(T, g){
  if (typeof RIG_LOBO !== 'object' || typeof montarRig !== 'function') return null;
  const rig = montarRig(T, g, RIG_LOBO); if (!rig) return null;
  const [fx, fz] = RIG_LOBO.frente, [rx, rz] = RIG_LOBO.lado;
  rig.E = {F:new T.Vector3(fx, 0, fz), R:new T.Vector3(rx, 0, rz), U:new T.Vector3(0, 1, 0)};
  rig.q = new T.Quaternion(); rig.ang = {}; rig.w = {prep:0, atq:0, recuo:0, tonto:0, morte:0};
  A3D_LB_OSSOS.forEach(n => { rig.ang[n] = [0, 0, 0]; });
  rig.pose = a3dLoboPose; rig.ossosLista = A3D_LB_OSSOS;
  return rig;
}
/* recuo depois do bote: chamado quando o lobo sai do ataque (o movimento fica em a3dLoboRecuo, por quadro) */
function a3dLoboRecuar(e){ if (e.tipo === 'lobo' && !e.chefe && !e.sub) e.recuo = A3D_LB.recuo.dur; }
function a3dLoboRecuo(e, H, dt){
  if (!(e.recuo > 0)) return false;
  e.recuo -= dt; const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) || 1, k = A3D_LB.recuo.vel * e.b.vel * Math.min(1, e.recuo / .15 + .3);
  e.x += dx / d * k * dt; e.z += dz / d * k * dt;
  return true;
}
/* pose do quadro. ang[n] = [arfagem (+ ergue o que aponta para a frente / leva a pata para a frente),
   guinada (+ vira para a esquerda do lobo), rolagem (+ tomba para a direita)] */
function a3dLoboPose(J, e, M, dt){
  const R = M.rig, Q = A3D_LB, a = R.ang, t = J.tempo + (e.x || 0) * .53, w = R.w, sv = Q.suave;
  for (const n in a){ a[n][0] = a[n][1] = a[n][2] = 0; }
  const soma = (n, p, y, r, k = 1) => { const v = a[n]; v[0] += p * k; v[1] += y * k; v[2] += r * k; };
  const morto = e.estado === 'morto';
  const vai = (k, alvo, r) => { w[k] += (alvo - w[k]) * Math.min(1, dt * r); };
  a3ContatoRig(e,M,dt,.145);
  vai('recuo', e.recuo > 0 && !morto && !(e.stun > 0) ? 1 : 0, sv.recuo); vai('tonto', e.stun > 0 && !morto ? 1 : 0, sv.tonto); vai('morte', morto ? 1 : 0, sv.morte);
  const vivo = 1 - w.morte, calmo = vivo * (1 - w.prep) * (1 - w.atq);
  /* --- parada: respira de boca entreaberta, fareja, vigia e abana a cauda --- */
  const resp = Math.sin(t * 2.4), far = Math.max(0, Math.sin(t * .8)) ** 6;
  soma('coluna', resp * Q.resp, 0, 0, vivo); soma('pescoco', -resp * Q.resp * .6 - .06, Math.sin(t * .37) * .05, 0, calmo);
  soma('cabeca', Math.sin(t * 11) * Q.fareja * far + .04, Math.sin(t * .51) * Q.olhar, Math.sin(t * .43) * .04, calmo);
  soma('mandib', -Q.boca * (.6 + .4 * resp), 0, 0, calmo);
  soma('cauda1', 0, Math.sin(t * 2.1) * Q.abana * .5, 0, vivo); soma('cauda2', Math.sin(t * 1.3) * .05, Math.sin(t * 2.1 - .7) * Q.abana, 0, vivo);
  soma('cauda3', 0, Math.sin(t * 2.1 - 1.4) * Q.abana, 0, vivo);
  /* --- trote: pares diagonais (frente-dir. com trás-esq.) --- */
  const wA = (M.anda || 0) * vivo, fi = (e.passo || 0) * 1.15;
  if (wA > .01){
    [['D', 0], ['E', Math.PI]].forEach(([l, d]) => {
      const oposto = l === 'D' ? 'E' : 'D';
      let s = Math.sin(fi - d)*(e.recuo>0?-1:1), up = Math.max(0, Math.cos(fi - d)) ** 1.5;
      soma('braco' + l, Q.passoF * s, 0, 0, wA); soma('anteb' + l, -Q.ergueF * up, 0, 0, wA); soma('mF' + l, -Q.passoF * s * .6 + Q.ergueF * up * .6, 0, 0, wA);
      soma('coxa' + oposto, Q.passoT * s, 0, 0, wA); soma('canela' + oposto, Q.ergueT * up, 0, 0, wA); soma('mT' + oposto, -Q.passoT * s * .5 - Q.ergueT * .5 * up, 0, 0, wA);
    });
    soma('raiz', Math.sin(fi * 2) * Q.lombo, Math.sin(fi) * .04, Math.sin(fi) * .03, wA); soma('coluna', -Math.sin(fi * 2) * Q.lombo, -Math.sin(fi) * .03, 0, wA);
    soma('pescoco', Math.sin(fi * 2 + 1) * .05, 0, 0, wA); soma('cabeca', -Math.sin(fi * 2 + 1) * .05, Math.sin(fi) * .03, 0, wA);
    soma('cauda1', .1, Math.sin(fi) * .12, 0, wA); soma('cauda2', 0, Math.sin(fi - .6) * .1, 0, wA);
  }
  /* --- preparo do bote: abaixa o peito, mola nas patas de trás, mandíbula arreganhada e tremor no fim --- */
  if (w.prep > .01){
    const k = R.kPrep || 0, kk = k * k * (3 - 2 * k), tr = k > .6 ? Math.sin(J.tempo * 53) * Q.treme : 0, wp = w.prep * vivo;
    ['D', 'E'].forEach(l => {
      soma('braco' + l, -Q.agacha * kk, 0, 0, wp); soma('anteb' + l, Q.agacha * 1.3 * kk, 0, 0, wp); soma('mF' + l, -Q.agacha * .5 * kk, 0, 0, wp);
      soma('coxa' + l, Q.mola * kk, 0, 0, wp); soma('canela' + l, -Q.mola * 1.4 * kk, 0, 0, wp); soma('mT' + l, Q.mola * .7 * kk, 0, 0, wp);
    });
    soma('raiz', -.1 * kk + tr, 0, 0, wp); soma('coluna', -.08 * kk, 0, 0, wp);
    soma('pescoco', -Q.cabecaBaixa * kk, tr, 0, wp); soma('cabeca', .14 * kk, -tr, 0, wp); soma('mandib', -Q.arreganha * kk, 0, 0, wp);
    soma('cauda1', -.35 * kk, 0, 0, wp); soma('cauda2', -.25 * kk, 0, 0, wp);
  }
  /* --- o bote (estado 'atq', 0,4 s): empurra com as de trás, estica as da frente; a boca fecha no contato --- */
  if (w.atq > .01){
    const ta = R.tAtq || 0, f = (ta < .1 ? ta / .1 : 1-THREE.MathUtils.smoothstep(ta,.208,.445)) * w.atq * vivo, morde = Math.min(1, Math.max(0, (ta - .08) / .07));
    ['D', 'E'].forEach(l => {
      soma('braco' + l, Q.estica, 0, 0, f); soma('anteb' + l, -.15, 0, 0, f); soma('mF' + l, -.25, 0, 0, f);
      soma('coxa' + l, -Q.empurra, 0, 0, f); soma('canela' + l, .35, 0, 0, f); soma('mT' + l, .3, 0, 0, f);
    });
    soma('raiz', Q.alonga, 0, 0, f); soma('coluna', -Q.alonga * .5, 0, 0, f); soma('pescoco', .12, 0, 0, f); soma('cabeca', -.1, 0, 0, f);
    soma('mandib', -Q.arreganha * (1 - morde) + Q.fecha * morde * .2, 0, 0, f); soma('cauda1', -.3, 0, 0, f); soma('cauda2', -.2, 0, 0, f);
  }
  /* --- recuo: passos curtos para trás, cabeça baixa e rosnando --- */
  if (w.recuo > .01){
    const wr = w.recuo * vivo, fr = J.tempo * 13;
    ['D', 'E'].forEach((l, i) => { const s = Math.sin(fr + i * Math.PI); soma('braco' + l, -.22 * s, 0, 0, wr); soma('anteb' + l, -.3 * Math.max(0, s), 0, 0, wr); soma('coxa' + l, .2 * s, 0, 0, wr); });
    soma('pescoco', -Q.recuo.cabeca, 0, 0, wr); soma('cabeca', .1, 0, 0, wr); soma('mandib', -.3 - .08 * Math.sin(J.tempo * 30), 0, 0, wr); soma('cauda1', -.4, 0, 0, wr);
  }
  /* --- reação e atordoado --- */
  if (M.tranco.z>0 && !morto){
    const r=M.tranco.z, lado=M.ladoChoque;
    soma('raiz',-.08*r,0,-.15*lado);
    soma('pescoco',.22*r,.31*lado,0);
    soma('cabeca',.1*r,.18*lado,0);
    soma('mandib',-.35*r,0,0);
    soma('cauda1',-.3*r,-.24*lado,0);
  }
  if (w.tonto > .01){
    const wt = w.tonto * vivo, bal = Math.sin(J.tempo * 4.1) * .09;
    soma('pescoco', -Q.tonto, bal, 0, wt); soma('cabeca', -.12, bal, bal, wt); soma('mandib', -.25, 0, 0, wt); soma('raiz', 0, 0, bal * .6, wt);
    ['D', 'E'].forEach(l => { soma('braco' + l, -.1, 0, 0, wt); soma('anteb' + l, .25, 0, 0, wt); });
    soma('cauda1', -.45, 0, 0, wt); soma('cauda2', -.3, 0, 0, wt);
  }
  /* --- derrota: as patas cedem e ele tomba de lado --- */
  if (w.morte > .01){
    const q = morto ? Math.min(1, e.t / .5) : 1, wm = w.morte;
    soma('raiz', -.1 * q, 0, .9 * q, wm); soma('coluna', 0, 0, .3 * q, wm); soma('pescoco', -.25 * q, .3 * q, .2 * q, wm); soma('cabeca', -.1, 0, 0, wm); soma('mandib', -.3 * q, 0, 0, wm);
    ['D', 'E'].forEach(l => { soma('braco' + l, .35 * q, 0, 0, wm); soma('anteb' + l, -.5 * q, 0, 0, wm); soma('coxa' + l, -.35 * q, 0, 0, wm); soma('canela' + l, .4 * q, 0, 0, wm); });
    soma('cauda1', -.5 * q, 0, 0, wm); soma('cauda2', -.3 * q, 0, 0, wm);
  }
  a3OcioCombate(a, w, t, dt, M.anda, {raiz:'raiz', tronco:'coluna', pesc:'pescoco', cab:'cabeca'}, .7);
  /* aplica: guinada · arfagem · rolagem, no referencial de repouso */
  const E = R.E, qq = R.q;
  for (const n of A3D_LB_OSSOS){
    const b = R.por[n]; if (!b) continue; const v = a[n];
    b.quaternion.setFromAxisAngle(E.U, v[1]); qq.setFromAxisAngle(E.R, v[0]); b.quaternion.multiply(qq); qq.setFromAxisAngle(E.F, v[2]); b.quaternion.multiply(qq);
  }
}
/* pré-aquecimento do shader com 20 ossos (outro programa que o da Quimera): compila antes da primeira matilha */
function a3dLoboAquecer(J, mat){
  if (typeof RIG_LOBO !== 'object' || !mat) return null;
  const g = typeof m3Geometria === 'function' ? m3Geometria(J, 'lobo') : null; if (!g) return null;
  const rig = a3dLoboRig(THREE, g); if (!rig) return null;
  const m = a3dQuimeraMalha(THREE, g, mat.clone(), rig); m.material.onBeforeCompile = mat.onBeforeCompile; m.material.userData.U = mat.userData.U;
  m.material.customProgramCacheKey = mat.customProgramCacheKey;   /* moldes r2: o clone não copia a chave (com vistas ela muda) */
  m.castShadow = true; m.scale.setScalar(.005);
  return m;
}
