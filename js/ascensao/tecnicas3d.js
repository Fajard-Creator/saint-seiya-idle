/* KLEOS — v0.76: golpes do protagonista por grau de técnica (Ascensão 3D).
   O grau 1 é o golpe do kit da classe. Os graus 2 e 3 somam um efeito depois dele, chamado por modo3d.js no instante
   do impacto (a3dTecnicaGrau). Multiplicadores, raios e tempos são de apresentação e PROVISÓRIOS: o balanço vem depois. */
const A3D_TEC_COR = {tanque:0xffb04a, guerreiro:0xffd27a, assassino:0xb48cff, arqueiro:0x7fd6ee, mago:0xcfe4ff, curandeiro:0xf2d46a};
function a3dTecnicaGrau(J, H, estado){
  if (!H || H.k !== 'protagonista' || typeof protGrau !== 'function') return 0;
  const g = protGrau(); if (!g) return 0;
  const f = (estado === 'hab' ? A3D_TEC_HAB : A3D_TEC_ESP)[H.cls];
  if (f) f(J, H, g);
  return g;
}
/* puxa os inimigos em volta para perto (redemoinho) */
function a3dPuxar(J, H, r, forca){
  for (const e of a3dEmVolta(J, H.x, H.z, r)){
    if (e.b && (e.b.tita || e.chefe)) continue;
    const dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz) || 1, k = Math.min(forca, Math.max(0, d - 1.4));
    e.x += dx / d * k; e.z += dz / d * k;
  }
}
const A3D_TEC_HAB = {
  /* Égide Rochosa: fendas que empurram longe · Muralha de Bronze: segunda onda e o grupo protegido */
  tanque(J, H, g){
    a3dDepois(J, .22, () => { for (const e of a3dEmVolta(J, H.x, H.z, 6.4)) a3dFerir(J, e, .6, {de:H, empurra:4.2, forte:false});
      a3dOnda(J, H.x, H.z, 0xe2531d, 6.4, .5); a3dPoeira(J, H.x, H.z, 10, 1.6); });
    if (g > 1) a3dDepois(J, .5, () => { a3dTremorHeracles(J, H); for (const A of a3dHerois(J)) A.escudoT = Math.max(A.escudoT || 0, 2); });
  },
  /* Redemoinho: puxa e corta de novo · Ciclone de Ares: segundo giro com rastro de fogo */
  guerreiro(J, H, g){
    a3dPuxar(J, H, 6.5, 2.6);
    a3dDepois(J, .18, () => { for (const e of a3dEmVolta(J, H.x, H.z, 3.6)) a3dFerir(J, e, .8, {de:H, stun:.3}); a3dOnda(J, H.x, H.z, 0xffd27a, 4.2, .3); });
    if (g > 1) a3dDepois(J, .38, () => { a3dGiro(J, H); a3dOnda(J, H.x, H.z, 0xff6a2a, 5, .45); a3dPoeira(J, H.x, H.z, 8, 1.2); });
  },
  /* Passo de Hermes: segundo salto · Véu da Noite: terceiro salto */
  assassino(J, H, g){
    for (let i = 1; i <= g; i++) a3dDepois(J, .2 * i, () => { a3dPassoInicio(J, H); a3dDepois(J, .1, () => a3dPassoCrepusculo(J, H)); });
  },
  /* Saraivada de Delos: a chuva cai de novo · Tempestade de Prata: terceira chuva, maior */
  arqueiro(J, H, g){
    a3dDepois(J, .7, () => a3dChuvaMare(J, H));
    if (g > 1) a3dDepois(J, 1.3, () => { a3dChuvaMare(J, H); a3dOnda(J, H.x, H.z, 0xcfe8ff, 9, .6); });
  },
  /* Corrente de Éter: o raio salta de novo · Ira do Éter: um segundo ramo */
  mago(J, H, g){
    for (let i = 1; i <= g; i++) a3dDepois(J, .16 * i, () => a3dRaioEncadeado(J, H));
  },
  /* Luz do Santuário: cura a mais · Hino da Aurora: protege o mais ferido */
  curandeiro(J, H, g){
    for (const A of a3dHerois(J)) if (Math.hypot(A.x - H.x, A.z - H.z) < 10) a3dCurar(J, A, .06);
    if (g > 1){ const vivos = a3dHerois(J).filter(A => !A.caido), A = vivos.sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (A){ A.escudoT = Math.max(A.escudoT || 0, 3); a3dNum(J, a3dV(A.x, A.y + 2.4, A.z), 'Protegido', 'buff'); a3dOnda(J, A.x, A.z, 0xfff0b0, 2.6, .5); } }
  }
};
/* especial: o grau 2 soma um eco em volta; o grau 3 soma um segundo eco que cobre a arena */
const A3D_TEC_ESP = {};
for (const c of Object.keys(A3D_TEC_COR)) A3D_TEC_ESP[c] = (J, H, g) => {
  const cor = A3D_TEC_COR[c], cura = c === 'curandeiro';
  a3dDepois(J, .35, () => { if (cura) for (const A of a3dHerois(J)) a3dCurar(J, A, .08);
    for (const e of a3dEmVolta(J, H.x, H.z, 6)) a3dFerir(J, e, cura ? .8 : 1.4, {de:H, stun:.4, forte:true, empurra:1.6, energia:0});
    a3dOnda(J, H.x, H.z, cor, 6, .45); a3dTremor(J, H === J.h ? .3 : .12); });
  if (g > 1) a3dDepois(J, .7, () => {
    for (const e of a3dEmVolta(J, H.x, H.z, 11)) a3dFerir(J, e, cura ? 1 : 2, {de:H, stun:.6, forte:true, empurra:2.4, energia:0, postura:15});
    a3dOnda(J, H.x, H.z, cor, 11, .7); a3dOnda(J, H.x, H.z, 0xffffff, 4, .35); a3dPoeira(J, H.x, H.z, 14, 1.6); a3dTremor(J, H === J.h ? .55 : .2);
    if (typeof som === 'function') som('pesado');
  });
};

/* v0.89 (capricho do protagonista): rastro da arma na cor do elemento escolhido. O miolo escurece a cor e o fio clareia
   para o branco; a cada Estágio da Armadura o fio fica mais claro e o rastro dura mais (de 1× no Comum a 1,5× no Mítico).
   No especial, o miolo é mais intenso. Valores de ajuste visual. */
function a3dRastroProt(T){
  const p = typeof S === 'object' && S.protagonista; if (!p) return null;
  const el = p.el, c = new T.Color(ELEM[el] ? ELEM[el].c : '#e6b84f');
  const ids = typeof PROT_EST_IDS === 'function' ? PROT_EST_IDS() : ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
  const est = Math.max(0, ids.indexOf(p.armadura && p.armadura.estagio)), f = est / Math.max(1, ids.length - 1);
  const mis = (a, k) => [a.r * k, a.g * k, a.b * k], bran = k => { const w = c.clone().lerp(new T.Color(1, 1, 1), k); return [w.r, w.g, w.b]; };
  return {golpe:{cor:mis(c, .45 + .2 * f), fio:bran(.45 + .35 * f)}, esp:{cor:mis(c, .8), fio:bran(.85)}, vida:1 + .5 * f, est, hex:ELEM[el] ? ELEM[el].c : null};
}
