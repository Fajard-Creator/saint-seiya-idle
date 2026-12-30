/* =========================================================
   HADES 3D ANIMADO (v0.12) — esqueleto de 32 ossos (tools/rigar-hades.py → js/data/rig-hades.js)
   e poses PROCEDURAIS: respirar, correr, combo de 3 golpes com a espada, esquiva, giro das Correntes
   do Estige e o Julgamento do Submundo (espada ao alto, asas abertas, golpe no chão).
   Ossos em repouso alinhados aos eixos do modelo (+y cima, +z frente, +x lado ESQUERDO do Hades):
   - osso que aponta para BAIXO (braço, perna, capa): rot.x < 0 leva a ponta para a FRENTE; rot.z > 0 para o lado esquerdo;
   - osso que aponta para CIMA (coluna, cabeça): rot.x > 0 inclina para a frente; rot.y > 0 gira para a esquerda.
   Cada pose vira um alvo e os ossos chegam nele suavemente (slerp), então as transições não "pulam".
   v0.18: molas no cabelo (3 ossos novos), na capa, na saia e nas pontas das asas; corpo vivo quando parado.
   ========================================================= */
function montarRigHades(T, g){ return typeof RIG_HADES === 'object' ? montarRig(T, g, RIG_HADES) : null; }
/* v0.21: o mesmo para qualquer herói 3D (js/personagens/herois3d.js); RIG = {ossos:[{n, pai, p}], idx, pes, corte?} */
function montarRig(T, g, RIG_HADES){
  const bin = s => { if (s instanceof Uint8Array) return s; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const idx = bin(RIG_HADES.idx), pes = bin(RIG_HADES.pes), n = g.attributes.position.count;
  if (idx.length !== n * 4) { console.warn('esqueleto não casa com o modelo'); return null; }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++){ si[i] = idx[i]; sw[i] = pes[i] / 255; }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  /* triângulos de "cola" entre espada/mãos/pernas e capa (a IA grudou as peças): sem eles as partes se separam limpas */
  if (RIG_HADES.corte && g.index && !g.userData.cortado){
    g.userData.cortado = true;   /* v0.41: a forma é compartilhada pelo tipo — cortar duas vezes tiraria triângulos errados */
    const cb = bin(RIG_HADES.corte), ids = g.index.count / 3 > 65535 ? new Uint32Array(cb.buffer) : new Uint16Array(cb.buffer), fora = new Uint8Array(g.index.count / 3);
    ids.forEach(t => { fora[t] = 1; });
    const ant = g.index.array, nov = new ant.constructor(ant.length - ids.length * 3); let j = 0;
    for (let t = 0; t < fora.length; t++) if (!fora[t]){ nov[j++] = ant[t * 3]; nov[j++] = ant[t * 3 + 1]; nov[j++] = ant[t * 3 + 2]; }
    g.setIndex(new T.BufferAttribute(nov, 1));
  }
  const ossos = RIG_HADES.ossos.map(o => { const b = new T.Bone(); b.name = o.n; return b; });
  RIG_HADES.ossos.forEach((o, i) => {
    const b = ossos[i], p = o.p;
    if (o.pai < 0) b.position.set(p[0], p[1], p[2]);
    else { const q = RIG_HADES.ossos[o.pai].p; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); ossos[o.pai].add(b); }
  });
  const por = {}; ossos.forEach(b => { por[b.name] = b; });
  return {ossos, por, esq:new T.Skeleton(ossos), alvo:new T.Quaternion(), eu:new T.Euler(), fase:0, ritmo:0,
    base:ossos.map(() => new T.Quaternion()), qm:new T.Quaternion(), em:new T.Euler(), mola:{}, ant:null};
}

/* ---- v0.18: movimento secundário (molas) ----
   Capa, cabelo, saia e pontas das asas têm inércia: ao arrancar ficam para trás, ao frear balançam para a frente,
   ao virar abrem para o lado de fora, no giro das Correntes se abrem como um leque e, caindo do salto, sobem.
   Cada osso guarda um desvio (x = para trás, z = para o lado) e uma velocidade; a pose-alvo continua mandando e a
   mola só soma por cima. Na cadeia, o osso de baixo "chicoteia" atrasado em relação ao de cima.
   k = rigidez, c = amortecimento, g = quanto a inércia empurra, w = vento, lado = +1 esquerda / -1 direita / 0 meio,
   lim = desvio máximo (rad) para a malha não rasgar onde o cabelo encosta na capa. Valores de ajuste visual. */
const HA_MOLAS = [
  ['capaE1', {k:62, c:9, g:.05, w:.035, lado:1, lim:.55}], ['capaD1', {k:62, c:9, g:.05, w:.035, lado:-1, lim:.55}],
  ['capaE2', {k:42, c:6.5, g:.07, w:.06, lado:1, lim:.5, pai:'capaE1'}], ['capaD2', {k:42, c:6.5, g:.07, w:.06, lado:-1, lim:.5, pai:'capaD1'}],
  ['capaE3', {k:30, c:5, g:.09, w:.09, lado:1, lim:.5, pai:'capaE2'}], ['capaD3', {k:30, c:5, g:.09, w:.09, lado:-1, lim:.5, pai:'capaD2'}],
  ['cabelo1', {k:70, c:10, g:.035, w:.02, lado:0, lim:.16, cabelo:true}],
  ['cabelo2', {k:50, c:7.5, g:.045, w:.03, lado:0, lim:.14, pai:'cabelo1', cabelo:true}],
  ['cabelo3', {k:36, c:6, g:.055, w:.045, lado:0, lim:.14, pai:'cabelo2', cabelo:true}],
  ['saia1', {k:70, c:10, g:.03, w:.015, lado:0, lim:.3, frente:true}], ['saia2', {k:48, c:7, g:.045, w:.025, lado:0, lim:.3, pai:'saia1', frente:true}],
  ['asaE2', {k:85, c:8, g:.03, w:.02, lado:1, lim:.3, asa:true}], ['asaD2', {k:85, c:8, g:.03, w:.02, lado:-1, lim:.3, asa:true}],
];
/* corpo = {x, y, z, giro}: posição do grupo no mundo (com salto) e direção; devolve o desvio por osso */
function molasHades(R, s, P, dt){
  const c = s.corpo; if (!c || !(dt > 0)) return null;
  const a = R.ant;
  R.ant = {x:c.x, y:c.y, z:c.z, giro:c.giro, vx:0, vy:0, vz:0, w:0};
  if (!a) return null;
  /* velocidade do corpo (mundo) e giro; um "teletransporte" (troca de arena, recomeço) não vira tranco */
  let vx = (c.x - a.x) / dt, vy = (c.y - a.y) / dt, vz = (c.z - a.z) / dt;
  if (Math.hypot(vx, vz) > 40){ vx = vy = vz = 0; }
  let dg = c.giro - a.giro; dg = Math.atan2(Math.sin(dg), Math.cos(dg)); const w = dg / dt;
  Object.assign(R.ant, {vx, vy, vz, w});
  /* variação de velocidade, levada para o referencial do Hades (frente = +z do modelo, esquerda = +x) */
  const lim = (v, m) => Math.max(-m, Math.min(m, v));
  const dvx = lim(vx - a.vx, 9), dvz = lim(vz - a.vz, 9), dvy = lim(vy - a.vy, 6), dw = lim(w - a.w, 12);
  const sn = Math.sin(c.giro), cs = Math.cos(c.giro);
  const fr = dvx * sn + dvz * cs, la = dvx * cs - dvz * sn;          /* Δv para a frente / para a esquerda */
  const vfr = vx * sn + vz * cs, rap = Math.hypot(vx, vz);           /* velocidade atual para a frente e rapidez */
  const t = s.tempo || 0, abre = Math.min(.6, .0028 * w * w);       /* giro rápido (Correntes): a capa abre em leque */
  const queda = Math.max(0, -vy), dano = Math.max(0, (s.dano || 0) - (R.danoAnt || 0)); R.danoAnt = s.dano || 0;
  const out = {};
  for (const [n, m] of HA_MOLAS){
    if (!R.por[n]) continue;
    const st = R.mola[n] || (R.mola[n] = {x:0, z:0, vx:0, vz:0, ph:n.length * 1.7 + (m.lado + 1) * 2.1});
    /* impulsos: a ponta fica para trás quando o corpo arranca, vai para o lado oposto ao da guinada */
    const dir = m.frente ? -1 : 1;   /* na guinada, o que fica na frente vai para o lado contrário do que fica atrás */
    let ix = fr * m.g * 9 - dvy * m.g * 3, iz = -la * m.g * 9 + dw * m.g * 1.6 * dir;
    if (m.asa){ ix = fr * m.g * 6; iz = -dvy * m.g * 4 * m.lado; }   /* subindo, as pontas das asas fecham; caindo, abrem */
    if (dano > .3){ ix += (Math.random() - .3) * 2.2 * m.g * 9; iz += (Math.random() - .5) * 2.2 * m.g * 9; }
    if (m.pai && R.mola[m.pai]){ const p = R.mola[m.pai]; ix -= (p.vx - (p.vx0 || 0)) * .45; iz -= (p.vz - (p.vz0 || 0)) * .45; }   /* chicote */
    st.vx0 = st.vx; st.vz0 = st.vz;
    st.vx += ix; st.vz += iz;
    /* alvo contínuo: velocidade (o pano fica para trás), queda (sobe), giro (abre), vento que cresce correndo */
    const vento = m.w * (Math.sin(t * 1.7 + st.ph) * .6 + Math.sin(t * 2.9 + st.ph * 1.3) * .4) * (1 + rap * .35);
    let ax = (m.asa ? 0 : (m.frente ? .02 : .045) * Math.max(0, vfr) + .06 * queda) * (m.cabelo ? .6 : 1) + vento + (m.asa ? 0 : abre * .5);
    let az = (m.lado ? m.lado * (abre + .02 * queda) : 0) + vento * .7 + .012 * w * (m.asa ? 0 : dir);   /* girando, o pano arrasta para fora */
    /* o cabelo fica pendurado: compensa parte da inclinação da cabeça e do pescoço */
    if (m.cabelo && n === 'cabelo1'){ const hc = P.cabeca || [0, 0, 0], hp = P.pescoco || [0, 0, 0]; ax -= .7 * (hc[0] + hp[0]); az += .45 * (hc[1] + hp[1]) - .5 * (hc[2] + hp[2]); }
    /* mola amortecida (semi-implícita, em 2 passos para ficar estável com quadro lento) */
    const h = dt / 2;
    for (let i = 0; i < 2; i++){
      st.vx += (m.k * (ax - st.x) - m.c * st.vx) * h; st.x += st.vx * h;
      st.vz += (m.k * (az - st.z) - m.c * st.vz) * h; st.z += st.vz * h;
    }
    if (Math.abs(st.x) > m.lim){ st.x = Math.sign(st.x) * m.lim; st.vx *= -.3; }
    if (Math.abs(st.z) > m.lim){ st.z = Math.sign(st.z) * m.lim; st.vz *= -.3; }
    out[n] = st;
  }
  return out;
}

/* ---- poses ----  s = {estado:'livre'|'golpe'|'esq'|'hab'|'esp', t, combo, vel (0–1), tempo, dt,
                        guarda (0–1: parado com inimigos perto), dano (0–1: acabou de levar um golpe)} */
const HA_PESO_ARMA = {arco:.3, cajado:.5, cetro:.5, espelho:.5, orbe:.5};   /* v0.24: quanto o corpo torce no golpe, por arma (espada/clava/adagas = 1) */
const HA_PESO_FINAL = 1.6;   /* v1.30: o 3º golpe do protagonista recolhe e entra 60% mais (antecipação da finalização) */
/* escala y do osso capa*1 por herói de capa longa (barra medida na malha pele3d: hades 0,13 · zeus/poseidon 0,22 ·
   aurelios 0,10 · chloris 0,03 · erebos 0,08 · nyxara 0,05 · theron 0,21 m; perseu 0,54 e afins ficam de fora) */
const HA_CAPA_CURTA = {hades:.76, zeus:.78, poseidon:.78, aurelios:.76, chloris:.74, erebos:.76, nyxara:.74, theron:.78};
const HA_SUAVE = (a, b, k) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
function poseHadesAlvo(R, s){
  const P = {}, add = (n, x = 0, y = 0, z = 0) => { const v = P[n] || (P[n] = [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; };
  const t = s.tempo || 0;
  /* v0.21: golpes, guarda e habilidades próprios da arma de cada herói (js/personagens/herois3d.js); sem arma = espada do Hades */
  const PA = s.arma && typeof POSE_ARMA === 'object' ? POSE_ARMA[s.arma] : null;
  /* respiração, asas e capa sempre vivas */
  add('peito', .03 * Math.sin(t * 1.8)); add('cabeca', .02 * Math.sin(t * 1.8 + 1), .07 * Math.sin(t * .55));
  const fl = Math.sin(t * 1.4);
  add('asaE1', 0, 0, .05 * fl); add('asaD1', 0, 0, -.05 * fl); add('asaE2', 0, 0, .05 * Math.sin(t * 1.4 - .6)); add('asaD2', 0, 0, -.05 * Math.sin(t * 1.4 - .6));
  /* capa longa (barra a ~0,2 m do chão: Hades/Zeus/Poseidon e afins) pendurada reta vira cortina de costas e
     esconde as pernas — só sobram as botas soltas embaixo da barra. Base erguida e aberta em leque: a barra
     sobe para a canela e o meio abre, então coxa/canela/bota leem de costas parado e andando. Correndo, o
     vento de baixo já ergue, por isso a base encolhe com a velocidade; em golpe/hab/especial fica só um resto. */
  const capaBase = (s.estado === 'livre' ? 1 : s.coreo ? .85 : .35) /* coreografia nao ergue a capa: base quase inteira */ * (1 - .55 * Math.min(1, s.vel || 0));
  /* a capa é um cone fechado ao redor das pernas: só erguer/abrir alarga o cone e a barra continua na bota.
     Quem nasceu com a barra a <=0,22 m do chão (medido na malha) encurta a capa no osso (escala y do capa*1),
     levando a barra para a canela (~0,5 m, como a do Perseu, 0,54 m) sem tocar na malha nem nos dados.
     Quem não está na tabela (capa já curta, protagonista sem ossos capa*) fica como nasceu. */
  const capaCurta = HA_CAPA_CURTA[s.quem] || 1;
  if (R.capaCurta !== capaCurta){ R.capaCurta = capaCurta;
    for (const l of ['E', 'D']) if (R.por && R.por['capa' + l + '1']) R.por['capa' + l + '1'].scale.y = capaCurta; }
  ['E', 'D'].forEach((l, j) => { const lado = l === 'E' ? 1 : -1;
    for (let k = 1; k <= 3; k++) add('capa' + l + k,
      [.22, .11, .06][k - 1] * capaBase + (R.mola && R.mola.capaE1 ? 0 : .035 * Math.sin(t * 1.2 - k * .6 + j * .9)),
      0, lado * [.16, .07, .04][k - 1] * capaBase); });   /* com molas, o vento vem delas */
  /* v0.18: parado e sem perigo por perto, o corpo vive: o peso passa de uma perna à outra e a cabeça olha em volta */
  const calmo = s.estado === 'livre' ? Math.max(0, 1 - Math.min(1, (s.vel || 0) * 6)) * (1 - Math.min(1, s.guarda || 0)) : 0;
  /* v1.50: andar, correr e respirar saem de passada.js (juntas de verdade, descontando a pose em que o corpo nasceu) */
  const PN = s.estado === 'livre' && typeof passadaAlvo === 'function' && passadaAlvo(add, R, s, t);
  if (PN) add('cabeca', .04 * Math.sin(t * .37) * calmo, .34 * Math.sin(t * .23) * Math.sin(t * .11 + 1.3) * calmo);
  else if (calmo > .01){
    const pe = Math.sin(t * .62), olha = Math.sin(t * .23) * Math.sin(t * .11 + 1.3);
    add('raiz', 0, .05 * pe * calmo, .035 * pe * calmo); add('coluna', 0, -.04 * pe * calmo, -.03 * pe * calmo);
    add('coxaE', -.05 * Math.max(0, pe) * calmo); add('canelaE', .1 * Math.max(0, pe) * calmo); add('coxaD', -.05 * Math.max(0, -pe) * calmo); add('canelaD', .1 * Math.max(0, -pe) * calmo);
    add('cabeca', .04 * Math.sin(t * .37) * calmo, .32 * olha * calmo);
    add('bracoD', -.06 * calmo, 0, -.04 * calmo); add('antebracoD', -.1 * calmo + .04 * Math.sin(t * .9) * calmo);
  }
  add('bracoE', 0, 0, .03 * Math.sin(t * 1.8)); add('bracoD', 0, 0, -.03 * Math.sin(t * 1.8));

  const v = Math.min(1, s.vel || 0);
  if (s.estado === 'livre' && v > .05){
    /* corrida: pernas, joelhos, tronco à frente, braço esquerdo balança, espada baixa para trás, capa e asas ao vento */
    const f = R.fase, sE = Math.sin(f), sD = Math.sin(f + Math.PI);
    /* A coxa puxa a passada, o joelho recolhe na recuperação e o tornozelo estende no impulso. */
    const corrida = HA_SUAVE(.36, .94, v), passo = .42 + .29*corrida;
    if (!PN){
    add('coxaE', -passo*sE*v); add('coxaD', -passo*sD*v);
    add('coluna', .06*corrida, (s.curva || 0)*.22, 0);
    add('cabeca', 0, (s.curva || 0)*.27, (s.curva || 0)*.11);
    add('ombroE', .17*sE*v); add('ombroD', -.16*sE*v);
    for(const lado of ['E','D']){
      const fase=f+(lado==='D'?Math.PI:0), dobra=Math.max(0,Math.cos(fase+.25));
      add('canela'+lado, (.12 + (.55+.55*corrida)*dobra*dobra)*v);
      add('pe'+lado, (.21*Math.sin(fase-.6)-.32*dobra)*v);
    }
    add('peE', -.25 * sE * v); add('peD', -.25 * sD * v);
    add('raiz', 0, .12 * sE * v); add('coluna', .2 * v, -.1 * sE * v); add('cabeca', -.08 * v);
    /* v0.24: o quadril balança de lado a cada passo, o peito gira ao contrário dele e a cabeça fica firme olhando à frente */
    add('raiz', 0, 0, .06 * sE * v); add('peito', .03 * v, -.12 * sE * v, -.04 * sE * v); add('cabeca', 0, .1 * sE * v, -.02 * sE * v);
    add('bracoE', .45 * sE * v, 0, .08 * v); add('antebracoE', -.5 * v);
    add('bracoD', (.3 + .12 * sD) * v, 0, -.22 * v); add('antebracoD', -.3 * v);
    }
    add('asaE1', 0, .35 * v, .08 * v); add('asaD1', 0, -.35 * v, -.08 * v);
    if (!PN){ add('coluna',.095*corrida);add('cabeca',-.084*corrida);
    add('bracoE',.22*sE*corrida);add('antebracoE',-.21*corrida); }
    add('capaE1',.25*corrida);add('capaD1',.25*corrida);
    const vento = Math.sin(2 * f);
    ['E', 'D'].forEach(l => { add('capa' + l + '1', (.27 + .05 * vento) * v); add('capa' + l + '2', (.12 + .06 * Math.sin(2 * f - 1)) * v); add('capa' + l + '3', (.11 + .09 * Math.sin(2 * f - 2)) * v); });
    add('saia1', (.15 - .25 * (sE + sD) * .5) * v + .1 * v);
  }
  /* v0.14: guarda de combate — parado com inimigos por perto, abaixa o corpo e aponta a espada à frente */
  const gd = s.estado === 'livre' ? Math.min(1, s.guarda || 0) * (1 - v) : 0;
  /* v0.21.1: os heróis novos nasceram em pose "A" (braços abertos, para a IA ver o corpo); em pé e correndo os braços
     descem para junto do corpo (R.abaixa, por herói em HEROIS3D.bracos); na guarda e nos golpes a pose da arma manda */
  const ab = (R.abaixa || 0) * (PN ? .55 : 1) * (s.estado === 'livre' ? 1 - .7 * gd : s.estado === 'vitoria' ? .5 : 0);
  if (ab > .001){ add('bracoE', 0, 0, -ab); add('bracoD', 0, 0, ab); }
  if (gd > .01 && PA && PA.guarda) PA.guarda(add, gd);
  else if (gd > .01){
    add('coxaE', -.22 * gd); add('coxaD', -.12 * gd, 0, -.06 * gd); add('canelaE', .42 * gd); add('canelaD', .3 * gd); add('peE', -.18 * gd); add('peD', -.16 * gd);
    add('raiz', 0, -.22 * gd); add('coluna', .14 * gd, .18 * gd); add('cabeca', -.05 * gd, -.12 * gd);
    add('bracoD', -.55 * gd, 0, -.18 * gd); add('antebracoD', -.45 * gd); add('bracoE', .15 * gd, 0, .32 * gd); add('antebracoE', -.35 * gd);
    add('asaE1', 0, .12 * gd, -.06 * gd); add('asaD1', 0, -.12 * gd, .06 * gd); add('capaE1', .1 * gd); add('capaD1', .1 * gd);
  }
  if (s.coreo) coreoPose(add, s.coreo, s.tau);   /* v1.50: golpe desenhado do herói (coreografia.js) */
  else if (s.estado === 'golpe' && s.giroSaida){
    /* Depois da esquiva, o pé de apoio pivota e o braço faz uma varredura baixa.
       O braço livre compensa o peso e a capa acompanha com atraso. */
    const k = s.k || 0, abre = HA_SUAVE(0,.32,k), volta = 1-HA_SUAVE(.58,1,k);
    const arco = abre*volta, apoio = Math.sin(Math.PI*k);
    add('raiz',.1*apoio,-.37*volta,.1*apoio); add('peito',.23*apoio,.55*arco,-.2*arco);
    add('cabeca',-.11*apoio,.45*volta,.12*arco);
    add('bracoD',-1.12*arco,0,-1.04*arco); add('antebracoD',-.42*(1-abre)*volta);
    add('bracoE',.35*volta,0,.85*arco); add('antebracoE',-.45*arco);
    add('coxaD',-.37*apoio,0,-.14*apoio); add('canelaD',.74*apoio);
    add('coxaE',.18*apoio,0,.43*arco); add('peE',-.28*arco);
    add('asaD1',0,-.3*arco,.31*arco); add('asaE1',0,.3*arco,-.31*arco);
    for(const l of ['E','D']) add('capa'+l+'1',.66*apoio,0,.43*apoio);
  } else if (s.estado === 'golpe' && PA && PA.golpe) PA.golpe(add, s);
  else if (s.estado === 'golpe'){
    const k = s.k || 0, ida = HA_SUAVE(0, .3, k), corte = HA_SUAVE(.3, .55, k), volta = HA_SUAVE(.7, 1, k), on = 1 - volta;
    if (s.combo === 2){   /* golpe de cima, com salto */
      const sobe = ida * (1 - corte), desce = corte;
      add('bracoD', (-2.7 * sobe - .7 * desce) * on); add('bracoE', (-2.3 * sobe - .5 * desce) * on); add('antebracoD', -.3 * on); add('antebracoE', -.3 * on);
      add('coluna', (-.25 * sobe + .45 * desce) * on); add('cabeca', (-.2 * sobe + .1 * desce) * on);
      add('coxaE', -.45 * desce * on); add('coxaD', -.45 * desce * on); add('canelaE', .75 * desce * on); add('canelaD', .75 * desce * on);
      add('asaE1', 0, 0, (-.3 * sobe + .1 * desce) * on); add('asaD1', 0, 0, (.3 * sobe - .1 * desce) * on);
      ['E', 'D'].forEach(l => add('capa' + l + '1', .5 * desce * on));
    } else {             /* corte horizontal: 0 = direita→esquerda, 1 = de volta */
      const d = s.combo === 1 ? -1 : 1, prep = ida * (1 - corte);
      add('coluna', .1 * on, (-.5 * d * prep + .6 * d * corte) * on); add('raiz', 0, (-.2 * d * prep + .25 * d * corte) * on);
      add('bracoD', (-1.0 * prep - 1.35 * corte) * on, 0, ((d > 0 ? -.85 : .3) * prep + (d > 0 ? .25 : -.9) * corte) * on);
      add('antebracoD', (-.6 * prep - .15 * corte) * on);
      add('bracoE', .2 * on, 0, .45 * on); add('antebracoE', -.4 * on);
      add('coxaE', -.2 * on); add('canelaD', .25 * on);
      add('asaE1', 0, 0, -.15 * corte * on); add('asaD1', 0, 0, .15 * corte * on);
      add('capaE1', .25 * corte * on, 0, -.15 * d * corte * on); add('capaD1', .25 * corte * on, 0, -.15 * d * corte * on);
    }
  }
  /* v0.24: peso no golpe (todas as armas): antes do impacto o corpo recolhe e torce para trás (antecipação); no impacto
     o quadril entra primeiro, o peito vem depois e a cabeça segura o olhar no alvo. As molas fazem o resto (passa do
     ponto e volta). O arco e os cajados torcem menos (mirar pede o corpo quieto). */
  if (s.estado === 'golpe' && !s.coreo){
    const k = s.k || 0, rec = HA_SUAVE(0, .26, k) * (1 - HA_SUAVE(.26, .42, k)), ent = HA_SUAVE(.28, .48, k) * (1 - HA_SUAVE(.62, 1, k));
    const d = s.combo === 1 ? -1 : 1, q = (HA_PESO_ARMA[s.arma] != null ? HA_PESO_ARMA[s.arma] : 1) * (s.classe && s.combo === 2 ? HA_PESO_FINAL : 1);
    add('raiz', 0, (-.12 * rec + .16 * ent) * d * q, .05 * d * ent * q); add('peito', (-.06 * rec + .08 * ent) * q, (.1 * rec - .06 * ent) * d * q);
    add('cabeca', (.05 * rec - .04 * ent) * q, (-.08 * rec + .05 * ent) * d * q);
    add('coxaE', (-.04 * rec - .12 * ent) * q); add('canelaE', (.12 * rec + .18 * ent) * q); add('canelaD', (.12 * rec + .1 * ent) * q);
  }
  if(s.estado==='golpe' && s.combo===1 && !s.giroSaida && !s.coreo){
    const p=HA_SUAVE(0,.2,s.k),f=HA_SUAVE(.19,.46,s.k),volta=1-HA_SUAVE(.55,.93,s.k);
    const abaixa=p*(1-f),estica=f*volta;
    add('coxaE',-.48*abaixa);add('canelaE',.77*abaixa);
    add('coxaD',-.32*abaixa);add('canelaD',.55*abaixa);
    add('coluna',.18*abaixa-.18*estica);add('capaD1',.48*estica);
    if(s.arma!=='cetro'&&s.arma!=='glaive')add('bracoD',.42*abaixa-.53*estica);
  }
  if (s.arma==='tridente' && s.estado==='livre'){
    add('arma',-.65*v,0,.17*v); add('bracoD',-.13*v);
  }
  if (s.estado === 'esq'){
    const k = Math.min(1, (s.t || 0) / .32), on = Math.sin(k * Math.PI);
    add('raiz',0,-.46*on,.21*on); add('peito',.12*on,-.26*on,.16*on);
    add('cabeca',-.22*on,.43*on,-.18*on);
    add('coluna', .5 * on); add('coxaE', -.7 * on); add('coxaD', -.5 * on); add('canelaE', 1.1 * on); add('canelaD', .9 * on); add('peE', -.3 * on); add('peD', -.3 * on);
    add('bracoE', .6 * on); add('bracoD', .5 * on); add('asaE1', 0, .5 * on); add('asaD1', 0, -.5 * on);
    ['E', 'D'].forEach(l => { add('capa' + l + '1', .8 * on); add('capa' + l + '2', .3 * on); });
  }
  if (s.estado === 'esp' && !s.coreo){
    const tempo=s.t||0, impulso=HA_SUAVE(0,.27,tempo)*(1-HA_SUAVE(.27,.52,tempo));
    const pouso=HA_SUAVE(.82,1.03,tempo)*(1-HA_SUAVE(1.06,1.29,tempo));
    const apoio=impulso+pouso;
    add('coxaD',-.34*apoio); add('canelaD',.55*apoio);
    add('coxaE',-.22*apoio); add('canelaE',.35*apoio);
    add('raiz',0,-.27*impulso+.21*pouso); add('peito',.11*apoio,.17*impulso);
    add('asaE2',0,.18*apoio,-.42*apoio); add('asaD2',0,-.18*apoio,.42*apoio);
  }
  if (s.coreo){}
  else if (s.estado === 'hab' && PA && PA.hab) PA.hab(add, s);
  else if (s.estado === 'hab'){   /* Correntes do Estige: braços abertos girando (o grupo gira), capa e asas abrem */
    const on = HA_SUAVE(0, .12, s.t || 0) * (1 - HA_SUAVE(.42, .55, s.t || 0));
    add('bracoD', -.2 * on, 0, -1.4 * on); add('bracoE', -.1 * on, 0, 1.3 * on); add('coluna', .15 * on);
    add('asaE1', 0, 0, -.3 * on); add('asaD1', 0, 0, .3 * on);
    add('capaE1', .5 * on, 0, .22 * on); add('capaD1', .5 * on, 0, -.22 * on); add('capaE2', .2 * on); add('capaD2', .2 * on);
  }
  if (s.coreo){}
  else if (s.estado === 'esp' && PA && PA.esp) PA.esp(add, s);
  else if (s.estado === 'esp'){   /* Julgamento do Submundo */
    const tt = s.t || 0, sobe = HA_SUAVE(0, .55, tt) * (1 - HA_SUAVE(.95, 1.1, tt)), bate = HA_SUAVE(.95, 1.1, tt) * (1 - HA_SUAVE(1.15, 1.3, tt));
    const treme = tt > .55 && tt < .95 ? Math.sin(tt * 70) * .02 : 0;
    add('bracoD', -2.9 * sobe - .5 * bate + treme); add('bracoE', -2.7 * sobe - .4 * bate); add('antebracoD', -.3 * sobe); add('antebracoE', -.3 * sobe);
    add('coluna', -.3 * sobe + .5 * bate); add('cabeca', -.35 * sobe + .2 * bate);
    add('asaE1', 0, 0, -.45 * sobe - .2 * bate); add('asaD1', 0, 0, .45 * sobe + .2 * bate); add('asaE2', 0, 0, -.3 * sobe); add('asaD2', 0, 0, .3 * sobe);
    add('capaE1', .5 * sobe + .3 * bate, 0, .3 * sobe); add('capaD1', .5 * sobe + .3 * bate, 0, -.3 * sobe);
    add('coxaE', -.6 * bate); add('coxaD', -.4 * bate); add('canelaE', 1 * bate); add('canelaD', .8 * bate);
  }
  /* v0.14: fim da luta — vitória: ergue a espada, peito aberto, asas abertas; derrota: cai de joelho apoiado na espada */
  if (s.estado === 'vitoria' && PA && PA.vitoria) PA.vitoria(add, HA_SUAVE(0, .5, s.t || 0));
  else if (s.estado === 'vitoria'){
    const k = HA_SUAVE(0, .5, s.t || 0);
    add('bracoD', -2.75 * k, 0, -.25 * k); add('antebracoD', -.15 * k); add('bracoE', .15 * k, 0, .75 * k); add('antebracoE', -.2 * k);
    add('coluna', -.16 * k); add('cabeca', -.22 * k); add('raiz', 0, .18 * k);
    add('asaE1', 0, -.2 * k, -.5 * k); add('asaD1', 0, .2 * k, .5 * k); add('asaE2', 0, 0, -.3 * k); add('asaD2', 0, 0, .3 * k);
    ['E', 'D'].forEach((l, j) => { add('capa' + l + '1', .4 * k + .08 * Math.sin(t * 3 + j)); add('capa' + l + '2', .18 * k + .06 * Math.sin(t * 3 - 1 + j)); });
  }
  if (s.estado === 'derrota'){
    const k = HA_SUAVE(0, .55, s.t || 0);
    add('coxaE', -1.3 * k); add('canelaE', 1.6 * k); add('coxaD', .35 * k); add('canelaD', 1.9 * k); add('peD', -.6 * k);
    add('raiz', 0, .1 * k); add('coluna', .45 * k); add('cabeca', .4 * k);
    add('bracoD', -.7 * k, 0, -.2 * k); add('antebracoD', -.5 * k); add('bracoE', .3 * k, 0, .15 * k); add('antebracoE', -.6 * k);
    add('asaE1', 0, .3 * k, .35 * k); add('asaD1', 0, -.3 * k, -.35 * k); add('capaE1', .15 * k); add('capaD1', .15 * k);
  }
  /* v0.14: reação ao levar um golpe (por cima de qualquer estado): tronco e cabeça para trás, joelhos cedem, capa sacode */
  const dn = Math.min(1, s.dano || 0);
  if (dn > .01){
    const q = Math.sin(dn * Math.PI * .5);
    const fr = s.danoFrente === -1 ? -.7 : 1, la = Math.max(-1, Math.min(1, s.danoLado || 0));   /* v1.30: golpe por trás joga o tronco para a frente */
    add('coluna', -.38 * q * fr); add('cabeca', -.3 * q * fr, .1 * q); add('raiz', -.06 * q);
    add('peito', 0, -.2 * la * q, .16 * la * q);   /* medido (pesquisas/ascensao/s2-02): z > 0 com la > 0 inclina para longe do golpe */
    add('canelaE', .35 * q); add('canelaD', .3 * q); add('coxaE', -.12 * q); add('coxaD', -.08 * q);
    add('bracoE', .25 * q, 0, .35 * q); add('bracoD', .15 * q, 0, -.25 * q);
    add('asaE1', 0, 0, .18 * q); add('asaD1', 0, 0, -.18 * q);
    ['E', 'D'].forEach((l, j) => { add('capa' + l + '1', .35 * q + .12 * Math.sin(t * 40 + j)); add('capa' + l + '2', .15 * q); });
  }
  /* v0.55: o protagonista soma a postura da classe (parado, corrida, esquiva, golpe recebido, vitória) — protagonista-movimento.js */
  if (s.classe && typeof posturaClasse === 'function') posturaClasse(add, s, v, gd);
  if (R.antes) R.antes(add, R, s, t, v);   /* v1.50: jeito próprio do corpo novo do Hades (hades-vida.js) */
  return P;
}
/* ---- rastro da lâmina ----  fita presa ao osso da espada (do fio perto da guarda até a ponta), em coordenadas
   do mundo; cada quadro do golpe acrescenta uma amostra e as antigas somem em "vida" segundos. Entre amostras a
   fita é suavizada (Catmull-Rom), então o arco fica liso mesmo com poucos quadros por segundo. */
const HA_LAMINA = [-.27, -1.02, .01];   /* da empunhadura à ponta, no espaço do osso (rig-hades.py: espada) */
const HA_RASTRO_COR = {
  golpe:{cor:[.42, 0, .05], fio:[1, .58, .42]},     /* carmesim com fio incandescente */
  forte:{cor:[.5, .01, .06], fio:[1, .78, .52]},
  hab:{cor:[.46, .06, .16], fio:[1, .74, .8]},      /* Correntes: almas em vinho luminoso (v1.25: era verde-água) */
  esp:{cor:[.7, .06, .1], fio:[1, .9, .7]},
};
/* v0.21: serve a qualquer herói — ossoN = osso da arma, lamina = do cabo à ponta no espaço desse osso */
function criarRastroEspada(T, cena, rig, ossoN = 'espada', lamina = HA_LAMINA){
  if (!rig || !rig.por[ossoN]) return null;
  const N = 40, pos = new Float32Array(N * 6), aA = new Float32Array(N * 2), aU = new Float32Array(N * 2), ind = [];
  for (let i = 0; i < N; i++){ aU[i * 2 + 1] = 1; if (i < N - 1){ const b = i * 2; ind.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aA', new T.BufferAttribute(aA, 1)); g.setAttribute('aU', new T.BufferAttribute(aU, 1)); g.setIndex(ind);
  const U = {cor:{value:new T.Color()}, fio:{value:new T.Color()}};
  /* depthTest desligado: com a câmera atrás do Hades, o corpo e a capa escondiam o arco do corte */
  const mat = new T.ShaderMaterial({uniforms:U, transparent:true, depthWrite:false, depthTest:false, side:T.DoubleSide,
    vertexShader:'attribute float aA; attribute float aU; varying float vA; varying float vU; void main(){ vA = aA; vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:'uniform vec3 cor; uniform vec3 fio; varying float vA; varying float vU; void main(){ float e = smoothstep(.6, 1.0, vU); gl_FragColor = vec4(mix(cor, fio, e), min(1.0, vA * (.16 + .95 * vU * vU))); }'});   /* meia-lua: forte no fio, suave perto da mão */
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = 50; cena.add(m);
  const osso = rig.por[ossoN], am = [], V = () => new T.Vector3(), tmp = V(), tmp2 = V();
  const cr = (a, b, c, d, f, k) => .5 * ((2 * b[k]) + (-a[k] + c[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * f * f * f);
  return {
    malha:m,
    /* ativo: acrescenta a posição atual da lâmina; tipo: chave de HA_RASTRO_COR ou {cor, fio}; vida: segundos até sumir */
    atualizar(ativo, dt, tipo = 'golpe', vida = .17){
      for (const s of am) s.idade += dt;
      while (am.length && am[0].idade > vida) am.shift();
      if (ativo){
        const L = lamina;   /* quem chama atualiza as matrizes do grupo do Hades antes (updateMatrixWorld) */
        tmp.set(L[0] * .16, L[1] * .16, L[2] * .16).applyMatrix4(osso.matrixWorld);
        tmp2.set(L[0] * 1.03, L[1] * 1.03, L[2] * 1.03).applyMatrix4(osso.matrixWorld);
        am.push({b:tmp.toArray(), p:tmp2.toArray(), idade:0});
        if (am.length > 24) am.shift();
        const c = typeof tipo === 'object' && tipo ? tipo : HA_RASTRO_COR[tipo] || HA_RASTRO_COR.golpe; U.cor.value.setRGB(...c.cor); U.fio.value.setRGB(...c.fio);
      }
      if (am.length < 2){ m.visible = false; return; }
      m.visible = true;
      const M = am.length;
      for (let i = 0; i < N; i++){
        const s = i / (N - 1) * (M - 1), j = Math.min(M - 2, Math.floor(s)), f = s - j;
        const a = am[Math.max(0, j - 1)], b = am[j], c = am[j + 1], d = am[Math.min(M - 1, j + 2)];
        for (let k = 0; k < 3; k++){ pos[i * 6 + k] = cr(a.b, b.b, c.b, d.b, f, k); pos[i * 6 + 3 + k] = cr(a.p, b.p, c.p, d.p, f, k); }
        const idade = b.idade + (c.idade - b.idade) * f, r = Math.min(1, i / (N * .4)), q = Math.min(1, idade / vida), al = (1 - q * q) * r * r * (3 - 2 * r);
        aA[i * 2] = aA[i * 2 + 1] = al;
      }
      g.attributes.position.needsUpdate = true; g.attributes.aA.needsUpdate = true;
    },
    limpar(){ am.length = 0; m.visible = false; },
  };
}
/* v0.24 (pedido do usuário: "os movesets tão travados, queria algo mais fluido"): cada osso deixa de "deslizar" até a
   pose e vira uma MOLA de 2ª ordem — acelera, passa um tico do alvo e assenta (o peso do golpe) — e quem fica mais
   longe do tronco chega depois: quadril → coluna → peito → braço → antebraço → mão; pescoço → cabeça. É esse atraso
   em cadeia que tira a cara de boneco. HA_ELO = rapidez relativa de cada osso; HA_AMORT = amortecimento por estado
   (menor = passa mais do ponto). Valores de ajuste visual. */
const HA_ELO = {raiz:1.12, coluna:1, peito:.94, pescoco:.84, cabeca:.74, ombroE:.92, ombroD:.92, bracoE:.86, bracoD:.86, antebracoE:.68, antebracoD:.68,
  maoE:.55, maoD:.55, coxaE:1.05, coxaD:1.05, canelaE:.92, canelaD:.92, peE:.82, peD:.82, espada:.62, arma:.62, arma2:.62, escudo:.7};
const HA_AMORT = {golpe:.58, esp:.66, hab:.7, esq:.8, livre:.9, vitoria:.72, derrota:.85};
const HA_MOLA = {ganho:1.25, passos:240};   /* ω = rapidez do estado × ganho; sub-passos por segundo (estável a 30–144 fps) */
/* aplica a pose (v0.18: com s.corpo = {x, y, z, giro}, capa, cabelo, saia e asas ganham as molas de inércia por cima) */
function poseHades(R, s){
  if (!R) return;
  const dt = Math.max(0, Math.min(.05, s.dt ?? .016));   /* o 1º quadro do visor pode vir com relógio para trás */
  if (R.prepara) R.prepara(s, dt);   /* v1.58: Hades fora da Ascensão ganha a mesma coreografia (hades-vida.js) */
  R.fase += s.avanco ?? (dt * (s.vel || 0) * 11);   /* passos acompanham a velocidade */
  const P = poseHadesAlvo(R, s);
  const M = molasHades(R, s, P, dt);
  const forte = (s.dano || 0) > .5;
  const rapido = s.estado === 'golpe' || s.estado === 'esp' || forte ? 28 : s.estado === 'vitoria' || s.estado === 'derrota' ? 9 : s.estado === 'esq' || s.estado === 'hab' ? 20 : 11;
  const w0 = rapido * HA_MOLA.ganho * (s.coreo ? 1.55 : 1), ze = forte ? .55 : s.coreo ? .78 : HA_AMORT[s.estado] || .85;   /* v1.50: pose desenhada pede mola firme, para o contato cair no instante certo */
  const n = Math.max(1, Math.ceil(dt * HA_MOLA.passos * (R.passo && s.estado === 'livre' && R.passo.mov > .02 ? 1.6 : 1))), h = dt / n;
  if (!R.ang) R.ang = R.ossos.map(() => new Float32Array(6));   /* ângulos (x, y, z) e velocidades de cada osso */
  R.ossos.forEach((b, i) => {
    const v = P[b.name], A = R.ang[i], w = w0 * (HA_ELO[b.name] || .8) * (R.passo && s.estado === 'livre' && PASSADA_CICLO.has(b.name) ? 1 + (PASSADA.mola - 1) * R.passo.mov : 1), k = w * w, c = 2 * ze * w;
    for (let e = 0; e < 3; e++){
      const alvo = v ? v[e] : 0; let x = A[e], vel = A[e + 3];
      for (let j = 0; j < n; j++){ vel += (k * (alvo - x) - c * vel) * h; x += vel * h; }
      A[e] = x; A[e + 3] = vel;
    }
    R.eu.set(A[0], A[1], A[2]); b.quaternion.setFromEuler(R.eu);
    const m = (M||R.mola)[b.name];
    if (m){
      const pano=b.name.startsWith('capa'), cabelo=b.name.startsWith('cabelo');
      const ondula=(pano||cabelo) ? Math.sin((s.tempo||0)*5.6+Number(b.name.slice(-1))*1.7+(s.vel||0)*2)*(.014+.035*(s.vel||0)) : 0;
      R.em.set((pano ? Math.max(-.08, m.x * .64) : m.x)+ondula /* pano nao atravessa as pernas ao frear */, ondula*.55, m.z); R.qm.setFromEuler(R.em); b.quaternion.multiply(R.qm); }
  });
  if (typeof passadaChao === 'function') passadaChao(R, s, dt);   /* v1.50: o quadril assenta até o pé tocar o chão */
  if (R.depois){ s.alvos = P; R.depois(R, s, dt); return; }   /* v1.50: punho, asas, cabelo e panos do Hades */
  if (typeof coreoLamina === 'function' && (s.coreo || R.punhos)) coreoLamina(R, s, dt);
}
