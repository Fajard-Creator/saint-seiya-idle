/* =========================================================
   MÁQUINA DE ESTADOS DE ANIMAÇÃO (rig procedural humanoide)
   Estados: idle, walk, run, attack, skill, dodge, hit, death, revive, victory.
   Cada estado produz uma pose (rotação por osso + parâmetros secundários);
   a troca de estado faz blending suave a partir da pose atual.
   Ataques têm antecipação → execução → impacto → recuperação (impacto em k≈0,42,
   o mesmo instante em que o Percurso aplica o dano).
   Reutilizável: qualquer rig com os mesmos nomes de ossos usa estas poses.
   ========================================================= */
const ANIM_OSSOS = ['quadril', 'coluna', 'peito', 'pescoco', 'cabeca', 'bracoD', 'antebracoD', 'maoD', 'bracoE', 'antebracoE', 'maoE',
  'coxaD', 'canelaD', 'peD', 'coxaE', 'canelaE', 'peE'];
/* parâmetros escalares (além das rotações) */
const ANIM_PARAMS = {quadrilY:0, quadrilZ:0, asaAbre:.5, asaErgue:0, dedosD:1.05, dedosE:.35, espada:.18, olhos:0, capa:0};
const ANIM_DUR = {attack:.6, skill:1, dodge:.35, hit:.32, death:1.5, revive:1.1, victory:2.4};
const ANIM_FADE = {idle:.3, walk:.22, run:.18, attack:.07, skill:.1, dodge:.05, hit:.04, death:.12, revive:.08, victory:.2};
const ANIM_UMA_VEZ = ['attack', 'skill', 'dodge', 'hit', 'death', 'revive', 'victory'];

const _ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* pose base: postura aristocrática, espada baixa à direita */
function poseBase(){
  return {
    quadril:[0, 0, 0], coluna:[.02, 0, 0], peito:[-.03, 0, 0], pescoco:[0, 0, 0], cabeca:[-.05, 0, 0],
    bracoD:[.06, 0, -.17], antebracoD:[-.22, 0, 0], maoD:[.05, 0, 0],
    bracoE:[.02, 0, .17], antebracoE:[-.3, .1, 0], maoE:[0, 0, .08],
    coxaD:[.02, 0, -.035], canelaD:[.04, 0, 0], peD:[-.06, 0, 0],
    coxaE:[-.07, 0, .045], canelaE:[.1, 0, 0], peE:[-.03, 0, 0],
    ...ANIM_PARAMS,
  };
}
/* combina deltas sobre uma pose */
function poseCom(base, d){ const p = {}; for (const k in base) p[k] = Array.isArray(base[k]) ? base[k].slice() : base[k];
  for (const k in d){ const v = d[k]; if (Array.isArray(v)) p[k] = v.slice(); else p[k] = v; } return p; }
function poseLerp(a, b, t, out){
  out = out || {};
  for (const k in b){ const vb = b[k], va = a[k] != null ? a[k] : vb;
    if (Array.isArray(vb)){ const o = out[k] || (out[k] = [0, 0, 0]); for (let i = 0; i < 3; i++) o[i] = va[i] + (vb[i] - va[i]) * t; }
    else out[k] = va + (vb - va) * t; }
  return out;
}
/* interpolação por quadros-chave [[k, pose], ...] com suavização */
function poseChaves(k, chaves){
  const copia = p => poseLerp(p, p, 0, {}); /* nunca devolve a pose constante (evita mutação) */
  if (k <= chaves[0][0]) return copia(chaves[0][1]);
  for (let i = 1; i < chaves.length; i++){ const [k1, p1] = chaves[i], [k0, p0] = chaves[i - 1];
    if (k <= k1){ const t = _ss(0, 1, (k - k0) / Math.max(1e-6, k1 - k0)); return poseLerp(p0, p1, t, {}); } }
  return copia(chaves[chaves.length - 1][1]);
}

/* ---------- biblioteca de poses ---------- */
const POSES_HUMANOIDE = (() => {
  const B = poseBase();
  const GUARDA = poseCom(B, {coluna:[.08, 0, 0], peito:[.02, -.12, 0], cabeca:[.02, .1, 0], bracoD:[-.35, 0, -.22], antebracoD:[-.65, 0, 0], maoD:[-.2, 0, 0],
    bracoE:[-.2, 0, .3], antebracoE:[-.7, .2, 0], coxaD:[.18, 0, -.08], canelaD:[.22, 0, 0], coxaE:[-.28, 0, .07], canelaE:[.3, 0, 0], peE:[.05, 0, 0],
    quadrilY:-.04, asaAbre:.62, espada:.55});
  /* três golpes do combo (variante = índice do combo) */
  const ATQ = [
    [[0, GUARDA],
     [.3, poseCom(GUARDA, {peito:[-.05, -.65, .05], coluna:[.0, -.25, 0], bracoD:[-2.0, 0, -.7], antebracoD:[-.75, 0, 0], maoD:[-.35, 0, 0], bracoE:[-.5, 0, .6], quadrilY:-.06, asaAbre:.75, espada:.9})],
     [.45, poseCom(GUARDA, {peito:[.1, .6, -.05], coluna:[.15, .25, 0], bracoD:[-.65, 0, .55], antebracoD:[-.15, 0, 0], maoD:[.35, 0, 0], bracoE:[.2, 0, .45], antebracoE:[-.3, 0, 0],
       coxaE:[-.6, 0, .08], canelaE:[.35, 0, 0], coxaD:[.32, 0, -.06], canelaD:[.3, 0, 0], quadrilZ:.14, quadrilY:-.08, asaAbre:.85, espada:1})],
     [.62, poseCom(GUARDA, {peito:[.12, .7, -.05], coluna:[.15, .3, 0], bracoD:[-.55, 0, .65], antebracoD:[-.12, 0, 0], maoD:[.4, 0, 0], bracoE:[.25, 0, .45],
       coxaE:[-.6, 0, .08], canelaE:[.35, 0, 0], coxaD:[.32, 0, -.06], canelaD:[.3, 0, 0], quadrilZ:.14, quadrilY:-.08, asaAbre:.8, espada:.85})],
     [1, GUARDA]],
    [[0, GUARDA],
     [.3, poseCom(GUARDA, {peito:[.2, -.35, 0], coluna:[.18, -.15, 0], bracoD:[.45, 0, -.35], antebracoD:[-.2, 0, 0], maoD:[.5, 0, 0], quadrilY:-.11, coxaE:[-.45, 0, .08], canelaE:[.55, 0, 0], coxaD:[.25, 0, -.08], canelaD:[.5, 0, 0], espada:.9})],
     [.45, poseCom(GUARDA, {peito:[-.18, .3, 0], coluna:[-.08, .15, 0], cabeca:[-.15, .1, 0], bracoD:[-2.7, 0, -.25], antebracoD:[-.08, 0, 0], maoD:[-.3, 0, 0], bracoE:[.3, 0, .7], quadrilY:.02, quadrilZ:.08, asaAbre:.95, asaErgue:.15, espada:1})],
     [.62, poseCom(GUARDA, {peito:[-.2, .35, 0], coluna:[-.1, .15, 0], cabeca:[-.15, .1, 0], bracoD:[-2.8, 0, -.25], antebracoD:[-.06, 0, 0], maoD:[-.35, 0, 0], bracoE:[.3, 0, .7], quadrilZ:.08, asaAbre:.9, asaErgue:.15, espada:.85})],
     [1, GUARDA]],
    [[0, GUARDA],
     [.32, poseCom(GUARDA, {peito:[-.25, -.1, 0], coluna:[-.12, 0, 0], cabeca:[-.12, 0, 0], bracoD:[-3.05, 0, -.12], antebracoD:[-1.1, 0, 0], maoD:[-.2, 0, 0], bracoE:[-1.2, 0, .35], antebracoE:[-.4, 0, 0],
       quadrilY:-.02, asaAbre:1.05, asaErgue:.3, espada:1, olhos:.4})],
     [.45, poseCom(GUARDA, {peito:[.45, 0, 0], coluna:[.3, 0, 0], cabeca:[.15, 0, 0], bracoD:[-.75, 0, .05], antebracoD:[-.1, 0, 0], maoD:[.55, 0, 0], bracoE:[.35, 0, .55],
       coxaE:[-.85, 0, .1], canelaE:[.75, 0, 0], coxaD:[.5, 0, -.08], canelaD:[.45, 0, 0], quadrilY:-.2, quadrilZ:.3, asaAbre:1.15, asaErgue:-.1, espada:1, olhos:.5})],
     [.66, poseCom(GUARDA, {peito:[.48, 0, 0], coluna:[.32, 0, 0], cabeca:[.12, 0, 0], bracoD:[-.7, 0, .05], antebracoD:[-.1, 0, 0], maoD:[.6, 0, 0], bracoE:[.35, 0, .55],
       coxaE:[-.85, 0, .1], canelaE:[.75, 0, 0], coxaD:[.5, 0, -.08], canelaD:[.45, 0, 0], quadrilY:-.2, quadrilZ:.3, asaAbre:1.05, espada:.9, olhos:.3})],
     [1, GUARDA]],
  ];
  /* habilidades: 0 = conjuração com a mão livre, 1 = espada erguida (especial), 2 = varredura */
  const HAB = [
    [[0, GUARDA],
     [.35, poseCom(GUARDA, {peito:[-.05, -.35, 0], bracoE:[-1.55, 0, .15], antebracoE:[-.08, 0, 0], maoE:[-.3, 0, 0], dedosE:-.15, bracoD:[.35, 0, -.4], antebracoD:[-.3, 0, 0], asaAbre:1.1, asaErgue:.15, olhos:.8, espada:.6})],
     [.7, poseCom(GUARDA, {peito:[.05, -.4, 0], coluna:[.08, 0, 0], bracoE:[-1.5, 0, .05], antebracoE:[-.02, 0, 0], maoE:[-.45, 0, 0], dedosE:-.25, bracoD:[.4, 0, -.45], antebracoD:[-.3, 0, 0], quadrilZ:.06, asaAbre:1.15, asaErgue:.2, olhos:1, espada:.6})],
     [1, GUARDA]],
    [[0, GUARDA],
     [.3, poseCom(B, {peito:[-.15, 0, 0], cabeca:[-.28, 0, 0], bracoD:[-2.95, 0, -.12], antebracoD:[-.25, 0, 0], maoD:[-.15, 0, 0], bracoE:[-.25, 0, 1.15], antebracoE:[-.2, 0, 0], dedosE:-.1,
       coxaD:[.05, 0, -.12], coxaE:[-.05, 0, .12], quadrilY:.02, asaAbre:1.35, asaErgue:.45, olhos:1, espada:1, capa:.6})],
     [.75, poseCom(B, {peito:[-.2, 0, 0], cabeca:[-.32, 0, 0], bracoD:[-3.05, 0, -.1], antebracoD:[-.15, 0, 0], maoD:[-.2, 0, 0], bracoE:[-.2, 0, 1.25], antebracoE:[-.1, 0, 0], dedosE:-.15,
       coxaD:[.05, 0, -.12], coxaE:[-.05, 0, .12], quadrilY:.04, asaAbre:1.4, asaErgue:.5, olhos:1, espada:1, capa:.8})],
     [1, poseCom(GUARDA, {asaAbre:1.1, olhos:.5, espada:.9})]],
    [[0, GUARDA],
     [.3, poseCom(GUARDA, {peito:[0, -1.1, 0], bracoD:[-1.4, 0, -1.2], antebracoD:[-.2, 0, 0], asaAbre:.3, espada:1})],
     [.7, poseCom(GUARDA, {peito:[0, 1.2, 0], bracoD:[-1.4, 0, .9], antebracoD:[-.1, 0, 0], asaAbre:1.1, espada:1})],
     [1, GUARDA]],
  ];
  const ESQ = [[0, GUARDA],
    [.35, poseCom(GUARDA, {coluna:[.45, 0, 0], peito:[.2, 0, 0], cabeca:[-.2, 0, 0], bracoD:[.75, 0, -.3], antebracoD:[-.3, 0, 0], bracoE:[.7, 0, .35], coxaD:[.6, 0, -.05], canelaD:[.6, 0, 0], coxaE:[-.7, 0, .05], canelaE:[.9, 0, 0],
      quadrilY:-.22, asaAbre:-.05, asaErgue:.1, capa:1})],
    [.75, poseCom(GUARDA, {coluna:[.3, 0, 0], bracoD:[.4, 0, -.3], quadrilY:-.12, asaAbre:.2, capa:.6})],
    [1, GUARDA]];
  const DANO = [[0, GUARDA],
    [.25, poseCom(GUARDA, {coluna:[-.12, 0, 0], peito:[-.22, .15, 0], cabeca:[-.28, .1, 0], bracoE:[-.1, 0, .55], antebracoE:[-.9, 0, 0], quadrilY:-.05, quadrilZ:-.06, asaAbre:.3, olhos:0})],
    [1, GUARDA]];
  const MORTE = [[0, GUARDA],
    [.3, poseCom(GUARDA, {coluna:[-.2, 0, 0], peito:[-.3, .2, 0], cabeca:[-.35, 0, 0], bracoE:[0, 0, .6], quadrilZ:-.08, asaAbre:.35})],
    [.65, poseCom(B, {quadrilY:-.5, coluna:[.35, 0, 0], peito:[.3, 0, 0], cabeca:[.55, 0, 0], coxaE:[-1.45, 0, .12], canelaE:[1.45, 0, 0], peE:[.05, 0, 0], coxaD:[.15, 0, -.08], canelaD:[1.85, 0, 0], peD:[.4, 0, 0],
      bracoD:[-.7, 0, -.25], antebracoD:[-.5, 0, 0], maoD:[.6, 0, 0], bracoE:[.15, 0, .3], antebracoE:[-.4, 0, 0], asaAbre:.08, asaErgue:-.35, espada:.05, olhos:0})],
    [1, poseCom(B, {quadrilY:-.55, coluna:[.6, 0, 0], peito:[.35, 0, 0], cabeca:[.6, 0, 0], coxaE:[-1.5, 0, .12], canelaE:[1.5, 0, 0], coxaD:[.15, 0, -.08], canelaD:[1.9, 0, 0], peD:[.4, 0, 0],
      bracoD:[-.55, 0, -.2], antebracoD:[-.5, 0, 0], maoD:[.6, 0, 0], bracoE:[.3, 0, .2], antebracoE:[-.2, 0, 0], dedosE:.1, asaAbre:0, asaErgue:-.45, espada:0, olhos:0})]];
  const REVIVE = [[0, MORTE[3][1]],
    [.35, poseCom(MORTE[2][1], {cabeca:[-.2, 0, 0], peito:[-.05, 0, 0], olhos:1, espada:.8, asaAbre:.2, asaErgue:-.1})],
    [.62, poseCom(B, {peito:[-.15, 0, 0], cabeca:[-.25, 0, 0], bracoD:[-.3, 0, -.5], bracoE:[-.3, 0, .9], quadrilY:.05, asaAbre:1.45, asaErgue:.5, olhos:1, espada:1, capa:1})],
    [1, poseCom(B, {asaAbre:.75, olhos:.3, espada:.4})]];
  const VITORIA = [[0, B],
    [.25, poseCom(B, {peito:[-.12, -.2, 0], cabeca:[-.3, -.1, 0], bracoD:[-2.95, 0, -.25], antebracoD:[-.15, 0, 0], maoD:[-.2, 0, 0], bracoE:[-.1, 0, .9], asaAbre:1.4, asaErgue:.45, espada:1, olhos:.8, capa:.7})],
    [.55, poseCom(B, {peito:[-.12, -.2, 0], cabeca:[-.3, -.1, 0], bracoD:[-3, 0, -.25], antebracoD:[-.1, 0, 0], maoD:[-.25, 0, 0], bracoE:[-.1, 0, .95], asaAbre:1.45, asaErgue:.5, espada:1, olhos:.8, capa:.8})],
    [1, poseCom(B, {peito:[-.06, .15, 0], cabeca:[-.12, -.25, 0], bracoD:[-.35, .2, -.55], antebracoD:[-.25, 0, 0], maoD:[.6, 0, 0], bracoE:[.05, 0, .2], antebracoE:[-1.4, .6, 0], maoE:[.2, 0, 0],
      coxaE:[-.12, 0, .1], asaAbre:1.2, asaErgue:.3, espada:.6, olhos:.35, capa:.3})]];

  /* ciclos de locomoção (fase em radianos) */
  function ciclo(f, amp, corrida){
    const sL = Math.sin(f), sR = Math.sin(f + Math.PI);
    const joelho = s => (corrida ? .25 : .1) + (corrida ? 1.25 : .62) * Math.max(0, Math.cos(s === 'L' ? f : f + Math.PI)) ** 1.5;
    const bob = Math.abs(Math.cos(f));
    return {
      coxaE:[-amp * sL, 0, .03], canelaE:[joelho('L'), 0, 0], peE:[amp * sL * .35 - .05, 0, 0],
      coxaD:[-amp * sR, 0, -.03], canelaD:[joelho('R'), 0, 0], peD:[amp * sR * .35 - .05, 0, 0],
      quadril:[0, amp * sL * .18, 0], quadrilY:-(corrida ? .07 : .035) * bob + (corrida ? -.05 : 0),
      coluna:[corrida ? .26 : .06, -amp * sL * .12, 0], peito:[corrida ? .04 : -.03, amp * sL * .22, 0], cabeca:[corrida ? -.18 : -.06, -amp * sL * .08, 0],
    };
  }
  return {
    idle(c){ const r = Math.sin(c.T * 1.55), r2 = Math.sin(c.T * .53 + 1.3);
      return poseCom(B, {peito:[-.03 - r * .018, r2 * .03, 0], coluna:[.02 + r * .006, 0, 0], cabeca:[-.05 + r * .01, r2 * .09, r2 * .015], quadril:[0, r2 * .025, r2 * .012],
        bracoE:[.02 + r * .015, 0, .17], asaAbre:.5 + r * .04, asaErgue:r * .03, espada:.18 + (r2 + 1) * .04, capa:.05}); },
    walk(c){ const L = ciclo(c.fase, .44, false);
      return poseCom(B, {...L, bracoD:[.08 + Math.sin(c.fase) * .18, 0, -.18], antebracoD:[-.3, 0, 0], bracoE:[-Math.sin(c.fase) * .35, 0, .15], antebracoE:[-.32 - Math.max(0, -Math.sin(c.fase)) * .3, .1, 0],
        asaAbre:.38, asaErgue:.02, espada:.22, capa:.35}); },
    run(c){ const L = ciclo(c.fase, .9, true);
      return poseCom(B, {...L, bracoD:[.55 + Math.sin(c.fase) * .2, 0, -.28], antebracoD:[-.55, 0, 0], maoD:[.25, 0, 0], bracoE:[-Math.sin(c.fase) * .85, 0, .2], antebracoE:[-.9, .1, 0],
        asaAbre:.08, asaErgue:.12, espada:.3, capa:1}); },
    attack(c){ return poseChaves(c.k, ATQ[c.variante % ATQ.length]); },
    skill(c){ return poseChaves(c.k, HAB[c.variante % HAB.length]); },
    dodge(c){ return poseChaves(c.k, ESQ); },
    hit(c){ return poseChaves(c.k, DANO); },
    death(c){ return poseChaves(c.k, MORTE); },
    revive(c){ return poseChaves(c.k, REVIVE); },
    victory(c){ const p = poseChaves(c.k, VITORIA); if (c.k >= 1){ const r = Math.sin(c.T * 1.5); p.peito = [p.peito[0] - r * .015, p.peito[1], 0]; p.asaAbre += r * .04; } return p; },
  };
})();

/* Cria o animador de um rig procedural (rig.aplicarPose recebe a pose final) */
function criarAnimador(rig, poses = POSES_HUMANOIDE){
  const st = {estado:'idle', t:0, k:0, fase:0, variante:0, dur:1, fade:1, fadeDur:.2, de:null, atual:poseBase(), T:0, danoT:0, fimAuto:null};
  const anim = {
    estado:() => st.estado, variante:() => st.variante, progresso:() => st.k,
    definir(estado, o = {}){
      if (!poses[estado]) estado = 'idle';
      const v = o.variante || 0;
      if (estado === st.estado && v === st.variante && !o.reiniciar) return;
      st.de = poseLerp(st.atual, st.atual, 0, {}); st.fade = 0; st.fadeDur = o.fade != null ? o.fade : ANIM_FADE[estado] || .2;
      st.estado = estado; st.variante = v; st.t = 0; st.k = 0; st.dur = o.dur || ANIM_DUR[estado] || 1;
      st.fimAuto = o.depois !== undefined ? o.depois : (ANIM_UMA_VEZ.includes(estado) && !['death', 'victory'].includes(estado) ? 'idle' : null);
    },
    /* reação a dano sem trocar o estado (camada aditiva) */
    dano(){ st.danoT = 1; },
    /* o — {k: progresso externo 0..1 (sincroniza com o jogo), mov: 0..1, vel: velocidade da caminhada/corrida} */
    atualizar(dt, o = {}){
      st.T += dt; st.t += dt;
      const loop = !ANIM_UMA_VEZ.includes(st.estado);
      if (o.k != null) st.k = Math.max(0, Math.min(1, o.k)); else if (!loop) st.k = Math.min(1, st.t / st.dur);
      if (st.estado === 'walk') st.fase += dt * 7.4 * (o.vel || 1);
      if (st.estado === 'run') st.fase += dt * 11 * (o.vel || 1);
      let alvo = poses[st.estado]({T:st.T, k:st.k, fase:st.fase, variante:st.variante});
      if (st.fade < 1){ st.fade = Math.min(1, st.fade + dt / st.fadeDur); alvo = poseLerp(st.de, alvo, _ss(0, 1, st.fade), {}); }
      if (st.danoT > 0){ const h = Math.sin(Math.min(1, st.danoT) * Math.PI) * .9; st.danoT = Math.max(0, st.danoT - dt * 3.2);
        alvo = poseLerp(alvo, alvo, 0, {}); alvo.peito = [alvo.peito[0] - .2 * h, alvo.peito[1] + .1 * h, alvo.peito[2]]; alvo.cabeca = [alvo.cabeca[0] - .25 * h, alvo.cabeca[1], alvo.cabeca[2]]; alvo.quadrilZ -= .05 * h; }
      st.atual = alvo;
      rig.aplicarPose(alvo);
      if (o.k == null && !loop && st.k >= 1 && st.fimAuto) anim.definir(st.fimAuto);
      return alvo;
    },
  };
  return anim;
}
