/* =========================================================
   HADES 3D ANIMADO (v0.12) — esqueleto de 32 ossos (tools/rigar-hades.py → js/data/rig-hades.js)
   e poses PROCEDURAIS: respirar, correr, combo de 3 golpes com a espada, esquiva, giro das Correntes
   do Estige e o Julgamento do Submundo (espada ao alto, asas abertas, golpe no chão).
   Ossos em repouso alinhados aos eixos do modelo (+y cima, +z frente, +x lado ESQUERDO do Hades):
   - osso que aponta para BAIXO (braço, perna, capa): rot.x < 0 leva a ponta para a FRENTE; rot.z > 0 para o lado esquerdo;
   - osso que aponta para CIMA (coluna, cabeça): rot.x > 0 inclina para a frente; rot.y > 0 gira para a esquerda.
   Cada pose vira um alvo e os ossos chegam nele suavemente (slerp), então as transições não "pulam".
   ========================================================= */
function montarRigHades(T, g){
  if (typeof RIG_HADES !== 'object') return null;
  const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const idx = bin(RIG_HADES.idx), pes = bin(RIG_HADES.pes), n = g.attributes.position.count;
  if (idx.length !== n * 4) { console.warn('rig do Hades não casa com o modelo'); return null; }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++){ si[i] = idx[i]; sw[i] = pes[i] / 255; }
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  /* triângulos de "cola" entre espada/mãos/pernas e capa (a IA grudou as peças): sem eles as partes se separam limpas */
  if (RIG_HADES.corte && g.index){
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
  return {ossos, por, esq:new T.Skeleton(ossos), alvo:new T.Quaternion(), eu:new T.Euler(), fase:0, ritmo:0};
}

/* ---- poses ----  s = {estado:'livre'|'golpe'|'esq'|'hab'|'esp', t, combo, vel (0–1), tempo, dt} */
const HA_SUAVE = (a, b, k) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
function poseHadesAlvo(R, s){
  const P = {}, add = (n, x = 0, y = 0, z = 0) => { const v = P[n] || (P[n] = [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; };
  const t = s.tempo || 0;
  /* respiração, asas e capa sempre vivas */
  add('peito', .03 * Math.sin(t * 1.8)); add('cabeca', .02 * Math.sin(t * 1.8 + 1), .07 * Math.sin(t * .55));
  const fl = Math.sin(t * 1.4);
  add('asaE1', 0, 0, .05 * fl); add('asaD1', 0, 0, -.05 * fl); add('asaE2', 0, 0, .05 * Math.sin(t * 1.4 - .6)); add('asaD2', 0, 0, -.05 * Math.sin(t * 1.4 - .6));
  ['E', 'D'].forEach((l, j) => { for (let k = 1; k <= 3; k++) add('capa' + l + k, (k === 1 ? .03 : 0) + .035 * Math.sin(t * 1.2 - k * .6 + j * .9)); });
  add('bracoE', 0, 0, .03 * Math.sin(t * 1.8)); add('bracoD', 0, 0, -.03 * Math.sin(t * 1.8));

  const v = Math.min(1, s.vel || 0);
  if (s.estado === 'livre' && v > .05){
    /* corrida: pernas, joelhos, tronco à frente, braço esquerdo balança, espada baixa para trás, capa e asas ao vento */
    const f = R.fase, sE = Math.sin(f), sD = Math.sin(f + Math.PI);
    add('coxaE', -.55 * sE * v); add('coxaD', -.55 * sD * v);
    add('canelaE', (.2 + .75 * Math.max(0, Math.cos(f))) * v); add('canelaD', (.2 + .75 * Math.max(0, Math.cos(f + Math.PI))) * v);
    add('peE', -.2 * sE * v); add('peD', -.2 * sD * v);
    add('raiz', 0, .12 * sE * v); add('coluna', .2 * v, -.1 * sE * v); add('cabeca', -.08 * v);
    add('bracoE', .45 * sE * v, 0, .08 * v); add('antebracoE', -.5 * v);
    add('bracoD', (.3 + .12 * sD) * v, 0, -.22 * v); add('antebracoD', -.3 * v);
    add('asaE1', 0, .35 * v, .08 * v); add('asaD1', 0, -.35 * v, -.08 * v);
    const vento = Math.sin(2 * f);
    ['E', 'D'].forEach(l => { add('capa' + l + '1', (.45 + .06 * vento) * v); add('capa' + l + '2', (.22 + .1 * Math.sin(2 * f - 1)) * v); add('capa' + l + '3', (.2 + .12 * Math.sin(2 * f - 2)) * v); });
    add('saia1', (.15 - .25 * (sE + sD) * .5) * v + .1 * v);
  }
  if (s.estado === 'golpe'){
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
  if (s.estado === 'esq'){
    const k = Math.min(1, (s.t || 0) / .32), on = Math.sin(k * Math.PI);
    add('coluna', .5 * on); add('coxaE', -.7 * on); add('coxaD', -.5 * on); add('canelaE', 1.1 * on); add('canelaD', .9 * on); add('peE', -.3 * on); add('peD', -.3 * on);
    add('bracoE', .6 * on); add('bracoD', .5 * on); add('asaE1', 0, .5 * on); add('asaD1', 0, -.5 * on);
    ['E', 'D'].forEach(l => { add('capa' + l + '1', .8 * on); add('capa' + l + '2', .3 * on); });
  }
  if (s.estado === 'hab'){   /* Correntes do Estige: braços abertos girando (o grupo gira), capa e asas abrem */
    const on = HA_SUAVE(0, .12, s.t || 0) * (1 - HA_SUAVE(.42, .55, s.t || 0));
    add('bracoD', -.2 * on, 0, -1.4 * on); add('bracoE', -.1 * on, 0, 1.3 * on); add('coluna', .15 * on);
    add('asaE1', 0, 0, -.3 * on); add('asaD1', 0, 0, .3 * on);
    add('capaE1', .5 * on, 0, .22 * on); add('capaD1', .5 * on, 0, -.22 * on); add('capaE2', .2 * on); add('capaD2', .2 * on);
  }
  if (s.estado === 'esp'){   /* Julgamento do Submundo */
    const tt = s.t || 0, sobe = HA_SUAVE(0, .55, tt) * (1 - HA_SUAVE(.95, 1.1, tt)), bate = HA_SUAVE(.95, 1.1, tt) * (1 - HA_SUAVE(1.15, 1.3, tt));
    const treme = tt > .55 && tt < .95 ? Math.sin(tt * 70) * .02 : 0;
    add('bracoD', -2.9 * sobe - .5 * bate + treme); add('bracoE', -2.7 * sobe - .4 * bate); add('antebracoD', -.3 * sobe); add('antebracoE', -.3 * sobe);
    add('coluna', -.3 * sobe + .5 * bate); add('cabeca', -.35 * sobe + .2 * bate);
    add('asaE1', 0, 0, -.45 * sobe - .2 * bate); add('asaD1', 0, 0, .45 * sobe + .2 * bate); add('asaE2', 0, 0, -.3 * sobe); add('asaD2', 0, 0, .3 * sobe);
    add('capaE1', .5 * sobe + .3 * bate, 0, .3 * sobe); add('capaD1', .5 * sobe + .3 * bate, 0, -.3 * sobe);
    add('coxaE', -.6 * bate); add('coxaD', -.4 * bate); add('canelaE', 1 * bate); add('canelaD', .8 * bate);
  }
  return P;
}
/* aplica a pose: cada osso vai ao alvo com rapidez "ritmo" (golpes mais rápidos que a respiração) */
function poseHades(R, s){
  if (!R) return;
  const dt = Math.min(.05, s.dt || .016);
  R.fase += dt * (s.vel || 0) * 11;   /* passos acompanham a velocidade */
  const P = poseHadesAlvo(R, s);
  const rapido = s.estado === 'golpe' || s.estado === 'esp' ? 28 : s.estado === 'esq' || s.estado === 'hab' ? 20 : 11;
  const a = 1 - Math.exp(-rapido * dt);
  for (const b of R.ossos){
    const v = P[b.name];
    if (v) R.eu.set(v[0], v[1], v[2]); else R.eu.set(0, 0, 0);
    R.alvo.setFromEuler(R.eu);
    b.quaternion.slerp(R.alvo, a);
  }
}
