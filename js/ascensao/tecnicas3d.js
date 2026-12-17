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

/* v0.90 (capricho dos golpes): FINALIZAÇÃO DE CLASSE no 3º golpe do combo do protagonista. Cada classe fecha a sequência
   com um golpe próprio, na cor do elemento: marca no chão, onda, tremor e um acerto extra logo depois do golpe do kit.
   O golpe do kit continua igual; a finalização soma por cima. Multiplicadores, raios e tempos são de apresentação e
   PROVISÓRIOS: o balanço vem depois (não são valores definitivos). */
const A3D_FINAL_NOME = {guerreiro:'Corte do Juramento', tanque:'Martelo da Terra', assassino:'Lâminas Gêmeas',
  arqueiro:'Flecha Perfurante', mago:'Nova Arcana', curandeiro:'Selo Sagrado'};
function a3dFinalCone(J, H, alc, ang){
  const fx = Math.sin(H.rot), fz = Math.cos(H.rot);
  return J.inimigos.filter(e => { if (!e.vivo || e.entra > 0) return false;
    const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) || 1;
    return d - a3dRaioCorpo(e, .3) <= alc && Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))) <= ang; });
}
const A3D_FINAL = {
  /* meia-lua de luz que corre para a frente pelo chão e corta tudo no caminho */
  guerreiro(J, H, cor){
    const fx = Math.sin(H.rot), fz = Math.cos(H.rot), r = Math.atan2(-fz, fx);
    a3dDecal(J, H.x, H.z, 6.5, cor, .5, {cone:1.1, rot:r}); a3dDecal(J, H.x, H.z, 4.2, 0xffffff, .3, {cone:.6, rot:r}); a3dOnda(J, H.x + fx * 2, H.z + fz * 2, cor, 2.6, .3);
    a3dDepois(J, .1, () => { for (const e of a3dFinalCone(J, H, 6.5, .55)) a3dFerir(J, e, .7, {de:H, empurra:2.6, stun:.4, forte:true});
      a3dPoeira(J, H.x + fx * 3, H.z + fz * 3, 9, 1.3); });
  },
  /* golpe no chão: anel de pedra que levanta e atordoa em volta */
  tanque(J, H, cor){
    const fx = Math.sin(H.rot), fz = Math.cos(H.rot), px = H.x + fx * 1.6, pz = H.z + fz * 1.6;
    a3dDecal(J, px, pz, 3.6, cor, .6, {enche:false}); a3dDecal(J, px, pz, 1.8, 0xfff0d0, .35); a3dOnda(J, px, pz, 0xfff0d0, 2.4, .3);
    a3dDepois(J, .08, () => { for (const e of a3dEmVolta(J, px, pz, 3.6)) a3dFerir(J, e, .6, {de:H, stun:.8, forte:true, empurra:1, postura:8});
      a3dOnda(J, px, pz, cor, 4.4, .45); a3dPoeira(J, px, pz, 16, 1.8); });
  },
  /* atravessa o alvo e, um instante depois, o corte em X explode em quem foi tocado */
  assassino(J, H, cor){
    const alvos = a3dFinalCone(J, H, 4.2, .9).slice(0, 4), fx = Math.sin(H.rot), fz = Math.cos(H.rot);
    H.vx += fx * 7; H.vz += fz * 7;
    a3dDepois(J, .32, () => { for (const e of alvos){ if (!e.vivo) continue;
      a3dFerir(J, e, .8, {de:H, crit:Math.random() < .35, stun:.3});
      a3dFx(J, 'vfx/hades-corte', cor, new THREE.Vector3(e.x, e.y + e.b.alt * .55, e.z), 2.6, .22, {prop:.3, rot:.8});
      a3dFx(J, 'vfx/hades-corte', cor, new THREE.Vector3(e.x, e.y + e.b.alt * .55, e.z), 2.6, .22, {prop:.3, rot:-.8}); } });
  },
  /* a última flecha atravessa a fila inteira */
  arqueiro(J, H, cor){
    const fx = Math.sin(H.rot), fz = Math.cos(H.rot);
    a3dNovoTiro(J, H, {etapa:2, tipo:H.kit.tiro, ang:H.rot, mult:.9, forte:true, perfura:true, alc:16, escala:1.6, vel:34});
    a3dDecal(J, H.x + fx * 1.2, H.z + fz * 1.2, 1.6, cor, .3, {enche:false});
  },
  /* explosão arcana no ponto do alvo mais perto, com anel duplo */
  mago(J, H, cor){
    const a = a3dMaisPerto(J, (H.kit.alcance || 10) + 2, H), x = a ? a.x : H.x + Math.sin(H.rot) * 6, z = a ? a.z : H.z + Math.cos(H.rot) * 6;
    a3dDecal(J, x, z, 3.2, cor, .45);
    a3dDepois(J, .38, () => { for (const e of a3dEmVolta(J, x, z, 3.2)) a3dFerir(J, e, .9, {de:H, forte:true, stun:.35, empurra:2});
      a3dOnda(J, x, z, cor, 3.8, .4); a3dOnda(J, x, z, 0xffffff, 2, .25); });
  },
  /* selo de luz no chão: fere quem está dentro e cura um pouco os aliados por perto */
  curandeiro(J, H, cor){
    const a = a3dMaisPerto(J, (H.kit.alcance || 10) + 2, H), x = a ? a.x : H.x, z = a ? a.z : H.z;
    a3dDecal(J, x, z, 2.8, cor, .55, {enche:false});
    a3dDepois(J, .3, () => { for (const e of a3dEmVolta(J, x, z, 2.8)) a3dFerir(J, e, .5, {de:H, stun:.25});
      for (const A of a3dHerois(J)) if (Math.hypot(A.x - x, A.z - z) < 5) a3dCurar(J, A, .03);
      a3dOnda(J, x, z, 0xfff0b0, 3.2, .4); });
  }
};
/* chamada por a3dGolpe quando o protagonista solta o 3º golpe do combo */
function a3dFinalProt(J, H){
  const f = A3D_FINAL[H.cls]; if (!f || !J.inimigos) return false;
  const cor = (H.rastroProt && H.rastroProt.hex) || A3D_TEC_COR[H.cls] || 0xffd27a;
  f(J, H, cor);
  if (H === J.h){ a3dTremor(J, .3); J.parado = Math.max(J.parado || 0, .09); }
  (J.finais = J.finais || {})[H.cls] = ((J.finais || {})[H.cls] || 0) + 1;
  return true;
}

/* v0.93 (capricho dos golpes): o eco do especial nos graus 2 e 3 ganha a assinatura visual da classe, por cima do eco
   comum (que continua dando o dano: aqui é só apresentação, sem dano extra). Cor do elemento do protagonista. */
const A3D_ECO_CLASSE = {
  /* fendas que se abrem em estrela a partir do herói */
  tanque(J, H, cor){
    for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4, fx = Math.sin(a), fz = Math.cos(a);
      a3dDecal(J, H.x, H.z, 9, cor, .8, {cone:.12, rot:Math.atan2(-fz, fx)}); a3dDecal(J, H.x, H.z, 7.5, 0xfff2c0, .6, {cone:.04, rot:Math.atan2(-fz, fx)}); }
    a3dPoeira(J, H.x, H.z, 20, 2.2);
  },
  /* três anéis de lâmina que se abrem um depois do outro */
  guerreiro(J, H, cor){
    for (let i = 0; i < 3; i++) a3dDepois(J, i * .09, () => { a3dOnda(J, H.x, H.z, i === 1 ? 0xffffff : cor, 5 + i * 3, .35);
      a3dFx(J, 'vfx/hades-corte', cor, a3dV(H.x, H.y + 1.2, H.z), 5 + i * 1.5, .25, {prop:.32, rot:i * 1.1}); });
  },
  /* sombras do herói cortam cada inimigo em volta */
  assassino(J, H, cor){
    if (typeof a3dFantasma === 'function') a3dFantasma(J, H);
    a3dEmVolta(J, H.x, H.z, 11).slice(0, 6).forEach((e, i) => a3dDepois(J, .05 * i, () => {
      a3dFx(J, 'vfx/hades-corte', cor, a3dV(e.x, e.y + e.b.alt * .55, e.z), 2.8, .22, {prop:.3, rot:.8});
      a3dFx(J, 'vfx/hades-corte', cor, a3dV(e.x, e.y + e.b.alt * .55, e.z), 2.8, .22, {prop:.3, rot:-.8}); }));
  },
  /* chuva de flechas de luz sobre a arena */
  arqueiro(J, H, cor){
    for (let i = 0; i < 7; i++){ const a = i * 2.39, r = 3 + (i % 3) * 2.6, x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r;
      a3dDecal(J, x, z, 1.4, cor, .3 + i * .04, {});
      a3dDepois(J, .3 + i * .04, () => { a3dFx(J, 'vfx/neutro-explosao', cor, a3dV(x, a3dChao(J, z) + .5, z), 2.2, .3); a3dOnda(J, x, z, cor, 1.8, .3); }); }
  },
  /* raios caem do céu sobre os inimigos */
  mago(J, H, cor){
    a3dEmVolta(J, H.x, H.z, 11).slice(0, 5).forEach((e, i) => a3dDepois(J, .07 * i, () => { const y = a3dChao(J, e.z);
      if (typeof a3dRaioLinha === 'function') a3dRaioLinha(J, [a3dV(e.x + (Math.random() - .5) * 2, y + 10, e.z), a3dV(e.x, y + .1, e.z)], new THREE.Color(cor).getHex(), .3);
      a3dFx(J, 'vfx/neutro-explosao', cor, a3dV(e.x, y + .5, e.z), 3, .3); }));
  },
  /* colunas de luz sobre cada aliado */
  curandeiro(J, H, cor){
    for (const A of a3dHerois(J)){ if (A.caido) continue;
      a3dFx(J, 'vfx/neutro-explosao', '#fff0b0', a3dV(A.x, A.y + 1.4, A.z), 3.4, .4); a3dOnda(J, A.x, A.z, cor, 2.4, .45); }
  }
};
{ const base = Object.assign({}, A3D_TEC_ESP);
  for (const c of Object.keys(A3D_ECO_CLASSE)) A3D_TEC_ESP[c] = (J, H, g) => {
    base[c](J, H, g);
    if (g > 1) a3dDepois(J, .7, () => { const f = A3D_ECO_CLASSE[c]; const c0 = (H.rastroProt && H.rastroProt.hex) || A3D_TEC_COR[c]; if (f) f(J, H, typeof c0 === 'number' ? '#' + c0.toString(16).padStart(6, '0') : c0); (J.ecos = J.ecos || {})[c] = (J.ecos[c] || 0) + 1; });
  }; }
