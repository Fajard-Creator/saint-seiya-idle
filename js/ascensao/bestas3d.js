/* =========================================================
   ASCENSÃO 3D · BESTAS (v1.58) — uma espécie nova por domínio: esqueleto, jeito de andar e golpes próprios.
   Hipérion: centauro lanceiro (carga de lança, coice) · Kraken: karkinos (anda de lado, pinça que prende, casco que quebra)
   Équidna: píton do ninho (bote, cuspe) · Tifão: filhote de Ortro (mordidas alternadas, sopro curto das duas bocas)
   Escultura: tools/criaturas/formas2.py. Motor de pose, pé e mola: corpo3d.js. Vida, ataque e ritmo: A3D.mobs (modo3d.js),
   iguais aos do bicho que cada um substitui.
   ========================================================= */
Object.assign(A3_JEITO, {
  centauro:{pas:.95, curto:.74, alto:.17, chao:.52, bal:.9, mola:12, amor:.5, giro:6.4}, karkinos:{pas:.62, alto:.2, chao:.56, bal:.8, mola:15, amor:.6, giro:6.5, lateral:1.2},
  piton:{mola:10, amor:.42, giro:5.5}, ortro:{pas:1.08, alto:.13, chao:.52, bal:1, mola:13, amor:.48, giro:8}});
function a3AtosNovos(R, G, Q4){
  /* centauro: q = garupa, g = peito do cavalo (alto, frente), Q = patas da frente (D, E, frente); t/c/D/E/w = tronco humano */
  R.centauro = G({q:[0, 0, 0], g:[0, 0, 0], t:[.06, .2, 0], c:[-.04, -.15, 0], D:[-.34, -.16, .22], w:[.16, .62, .77], a2:.9, E:[.26, -.1, .34]}, {
    carga:[{q:[0, -.12, -.1], g:[-.05, -.12, 0], Q:[.34, 0, .16], t:[-.1, -.62, .05], c:[0, .5, 0], D:[-.4, .02, -.24], w:[.2, -.02, .98], a2:1, b:.5}, {q:[0, .03, .14], g:[.05, .2, 0], Q:[.42, .3, .4], pD:[0, .08, -.3], t:[.5, .42, -.05], c:[-.3, -.35, 0], D:[-.12, -.05, .52], w:[.02, -.16, .99], a2:1}, {q:[0, 0, .1], g:[-.03, .14, 0], t:[.42, .6, 0], D:[-.06, -.06, .42], w:[.1, -.1, .99], a2:1}, .14],
    coice:[{q:[0, -.16, .05], g:[.02, .08, 0], t:[.3, .3, 0], c:[.1, .7, 0], D:[-.42, -.1, .1], w:[-.3, .8, .5], a2:0}, {q:[0, .3, .08], g:[-.16, .1, 0], pD:[0, .52, -.62], pE:[0, .46, -.7], t:[.34, .3, 0], c:[-.1, .8, 0], D:[-.44, .1, .1], w:[-.4, .85, .3], a2:0}, {q:[0, .2, .06], g:[-.1, .08, 0], pD:[0, .3, -.4], pE:[0, .24, -.44], t:[.2, .2, 0], c:[0, .5, 0], a2:0}, .13]});
  /* karkinos: q/t = casco; D/E = punho das pinças a partir do centro; b = pinça direita, g[2] = pinça esquerda */
  R.karkinos = G({q:[0, 0, 0], t:[0, 0, 0], D:[-.66, .1, .74], E:[.62, -.02, .8], b:.25, g:[0, 0, .2]}, {
    pinca:[{q:[.04, .08, -.2], t:[-.14, -.5, .06], D:[-.86, .34, .4], E:[.46, -.1, .84], b:1.1, g:[0, 0, 0]}, {q:[0, -.05, .24], t:[.12, .42, 0], D:[-.12, .24, 1.12], E:[.7, -.1, .6], b:.0}, {q:[0, .02, .12], t:[-.05, .3, 0], D:[-.14, .42, 1.02], E:[.7, -.1, .6], b:.0}, .14],
    volta:[{q:[-.04, .05, -.12], t:[-.1, .5, 0], E:[.86, .3, .4], D:[-.5, -.05, .8], g:[0, 0, 1.1]}, {q:[0, -.05, .22], t:[.1, -.4, 0], E:[.12, .2, 1.12], D:[-.7, -.1, .6], g:[0, 0, 0]}, null, .11],
    esmaga:[{q:[0, .16, -.14], t:[-.36, 0, 0], D:[-.5, .74, .5], E:[.5, .74, .5], b:.7, g:[0, 0, .7]}, {q:[0, -.26, .16], t:[.24, 0, 0], D:[-.28, -.32, 1.06], E:[.28, -.32, 1.06], b:0, g:[0, 0, 0]}, null, .15]});
  R.piton = G({q:[0, 0, 0], t:[0, 0, 0], c:[0, 0, 0]}, {
    bote:[{q:[0, .03, -.3], t:[-.55, -.22, .05], c:[.6, .1, 0], b:.6, g:[.6, 0, 0]}, {q:[0, -.1, .44], t:[1.05, .12, 0], c:[-.85, 0, 0], b:1.35}, {q:[0, -.16, .4], t:[1.12, 0, 0], c:[-.7, 0, .4], b:.1}, .12],
    cuspe:[{q:[0, .08, -.16], t:[-.5, 0, 0], c:[.25, 0, 0], b:.15, g:[1, 0, 0]}, {q:[0, 0, .2], t:[.42, 0, 0], c:[-.4, 0, 0], b:1.45, g:[1, 0, 0]}, {q:[0, 0, .16], t:[.38, 0, 0], c:[-.36, 0, 0], b:1.3, g:[.8, 0, 0]}, .13]});
  R.ortro = G(Q4({q:[0, -.02, 0], g:[-.03, 0, 0], t:[.08, 0, 0], c:[.05, 0, 0]}), {
    bote:[{q:[0, -.26, -.02], g:[-.2, -.2, 0], t:[.2, 0, 0], c:[-.3, 0, 0], D:[-.04, 0, .1], E:[.04, 0, .1], b:.9}, {q:[0, .1, .1], g:[.2, .28, 0], t:[-.2, 0, 0], c:[-.05, 0, 0], D:[-.02, .38, .38], E:[.02, .3, .34], pD:[0, .12, -.3], pE:[0, .14, -.34], b:1.15}, {q:[0, .03, .04], g:[-.14, .12, 0], t:[.2, 0, 0], c:[.2, 0, .45], b:.05}, .13],
    sopro:[{q:[0, -.05, -.08], g:[.05, -.14, 0], t:[-.45, 0, 0], c:[.15, 0, 0], b:.25}, {q:[0, -.02, .06], g:[-.1, .12, 0], t:[.28, 0, 0], c:[-.25, 0, 0], b:1.2}, {q:[0, -.02, .04], g:[-.08, .1, 0], t:[.25, 0, 0], c:[-.2, 0, 0], b:1.15}, .15]});
}
/* golpe de cada espécie: dois por bicho, em rodízio, sempre avisados no chão como os outros */
function a3BestaGolpe(J, e, ia, fx, fz, d, cone, linha, noHades){
  if (!/^(centauro|karkinos|piton|ortro)$/.test(ia)) return null; const n = e.cicloB = (e.cicloB ?? -1) + 1;
  if (ia === 'centauro') return n % 2 && d < 2.9 ? {tipo:'circulo', x:e.x + fx * 1.3, z:e.z + fz * 1.3, fx, fz, r:1.75, mult:1.3, prep:e.b.prep, forte:true, coice:true, ato:'coice', cor:'#ffc060'} : linha(5.6, .75, 1.3, 13, {forte:true, ato:'carga', cor:'#ffc060'});
  if (ia === 'karkinos'){ if (n % 3 === 2){ const p = noHades(1.7); return {tipo:'circulo', x:p.x, z:p.z, fx, fz, r:1.75, mult:1.25, prep:e.b.prep * 1.1, ato:'esmaga', esmaga:true}; } return cone(3.1, 1.15, 1.2, {ato:n % 3 ? 'volta' : 'pinca', prende:.28}); }
  if (ia === 'piton') return n % 2 ? cone(4.3, .72, 1.05, {ato:'cuspe', corDecal:0x8fe04a, sopra:{cor:[0xd8ff7a, 0x7fe02a, 0x2f6a1a], alc:4.3}}) : linha(3.9, .6, 1.2, 9, {ato:'bote'});
  return n % 2 && d < 3 ? cone(3.4, .85, 1.1, {ato:'sopro', corDecal:0xff6a2a, sopra:{cor:[0xffc05a, 0xff6a1c, 0x8a2408], alc:3.4}}) : linha(4.6, .75, 1.1, 16, {ato:'bote'});
}
/* Hipérion não troca espécies por tema (sol.js monta as tropas): metade dos autômatos vira centauro, com os mesmos números */
function a3BestasHiperion(n, rota){
  if (n > 12) return rota; let k = n; const troca = L => L.map(t => t === 'automato' && k++ % 2 === 0 ? 'centauro' : t);
  for (const s of rota.seg) for (const p of s.postos || []) if (p.bando) p.bando = troca(p.bando); for (const a of rota.arenas){ const o = a.onda; if (o && !o.chefe && o.mobs) o.mobs = troca(o.mobs); } return rota;
}

/* ---------------------------------------------------------------- centauro: o homem em cima do cavalo compensa o galope e segura a lança com as duas mãos */
function a3BxCavaleiro(J, e, M, Y, dt, X, pit, yB, rol, anda, resp, exato, vivo){
  const I = M.idx, o = M.mo, tp = J.tempo, ph = M.ph * 6.2832, gal = M.gal ? 1 : .45, vai = anda * gal, ox = Math.sin(ph * (M.gal ? 1 : 2) - 1.1) * .09 * vai, q = Y[6], fr = .12 * vai;
  a3BxFilho(M, I.cintura, -pit * .8 + q * .42 + o[0] * .55 + fr + ox + .012 * resp, Y[7] * .3 - yB + o[4] * .5 + M.olhoY * .16, Y[8] * .45 + o[2] * .6 - rol * .5); a3BxFilho(M, I.torso, q * .58 + o[0] * .6 - ox * .6 + .02 * resp, Y[7] * .45 + o[4] * .6 + M.olhoY * .18, Y[8] * .55 + o[2] * .5);
  const pb = -(q + fr) * .62; a3BxFilho(M, I.pescoco, Y[9] * .4 + pb * .5 + M.olhoP * .3 + o[6] * .4 - ox * .4, Y[10] * .4 * (M.ato ? 1 : 0) + M.olhoY * .28 + o[8] * .4, Y[11] * .4); a3BxFilho(M, I.cabeca, Y[9] * .6 + pb * .5 + M.olhoP * .35 + o[6] * .7, Y[10] * .6 * (M.ato ? 1 : 0) + M.olhoY * .34 + o[8] * .8, Y[11] * .6 + o[18] + (M.ato ? 0 : .05 * Math.sin(tp * .8 + M.fase)));
  a3BxBracos(M, Y, dt, 0); M.dor = Math.max(0, (M.dor || 0) - dt * 3.2);
}
/* ---------------------------------------------------------------- ortro: uma cabeça lidera o golpe, a outra vigia e morde logo depois */
function a3BxDuasCabecas(J, e, M, Y, dt, X, pit, yB, bal, b2, resp, vivo){
  const I = M.idx, o = M.mo, tp = J.tempo, g = M.gAto; if (g && M.gCab !== g){ M.gCab = g; M.lidera = -(M.lidera || 1); } const L = M.lidera || 1, sop = g && g.sopra, tc = M.tc;
  for (const s of [1, -1]){ const l = s > 0 ? 'E' : 'D', lid = s === L || sop, q = !M.ato ? 1 : lid ? 1 : .3, f = tp * (s > 0 ? .9 : 1.17) + M.fase + s, tarde = M.ato && !lid ? a3BxS(tc, -.02, .08) * (1 - a3BxS(tc, .13, .2)) : 0, rosna = vivo && !M.ato ? Math.max(0, Math.sin(f * .7) - .55) : 0;
    a3BxFilho(M, I['pescoco' + l], -pit * .6 + Y[6] * q + M.olhoP * .45 + o[6] * .6 + .05 * bal * b2 + .05 * Math.sin(f) - .2 * tarde, M.olhoY * .4 + Y[7] * .5 + o[8] * .5 + yB + s * (.05 * Math.sin(f * .6) + (M.ato && !lid ? .16 - .3 * tarde : 0)) - s * .06, s * .05 * Math.sin(f * .8));
    a3BxFilho(M, I['cabeca' + l], Y[9] * q + M.olhoP * .3 + o[6] * .7 - .04 * bal * b2 + .06 * Math.sin(f * 1.3) + .35 * tarde, M.olhoY * .45 + Y[10] * q + o[8] * .8 - s * (sop ? .2 : .17) + (vivo && !M.ato ? .16 * Math.sin(f * .53 + s) : 0), Y[11] * q * s * L + o[18] * s + .1 * Math.sin(f * .7) * (M.ato ? 0 : 1));
    const b = Y[31] * q + 1.1 * tarde + rosna * .5 + (M.dor > 0 ? .7 * M.dor : 0); a3BxFilho(M, I['mandib' + l], .72 * Math.min(1.25, b) + .03 * (1 + resp), 0, 0); }
  M.dor = Math.max(0, (M.dor || 0) - dt * 3.2);
}
/* ---------------------------------------------------------------- karkinos: seis patas em dois trios, casco que range, pinças com vida própria */
function a3CorpoCaranguejo(J, e, M, Y, dt, X, solto, anda, ph, resp, exato, vivo){
  const E = M.E, o = M.mo, I = M.idx, tp = J.tempo, W0 = M.W[0], l = Math.sin(ph), v = vivo ? 1 : 0;
  W0.copy(M.P0[0]); W0.x += (Y[0] + .025 * l * anda) * E + o[10]; W0.y += (Y[1] + .03 * Math.cos(ph * 2) * anda + .014 * resp * v) * E + o[12]; W0.z += Y[2] * E + o[14]; X.e.set(Y[6] + o[0] * .6 + .03 * Math.sin(ph + 1) * anda, Y[7] + o[4] * .6, Y[8] + o[2] * .7 + .06 * l * anda); M.Q[0].setFromEuler(X.e);
  for (const p of M.pernas){ p.px = p.s * Math.max(0, -Y[1]) * .35 * E; p.py = 0; p.pz = 0; } a3BxPassos(J, e, M, dt, solto, exato); X.r.copy(W0).sub(X.h.copy(M.P0[0]).applyQuaternion(M.Q[0])); for (const p of M.pernas) a3BxFilho(M, p.a); a3BxPernas(M, solto);
  for (const [l1, s] of [['E', 1], ['D', -1]]) a3BxFilho(M, I['olho' + l1], .22 * Math.sin(tp * 1.1 + s) * v + o[6] * .5 + (v ? 0 : .8), M.olhoY * .6, .16 * Math.sin(tp * .9 + s * 2) * v + o[8] * .4);
  a3BxBracos(M, Y, dt, 0); for (const [l1, ab, f] of [['D', Y[31], 0], ['E', Y[34], 2.1]]){ const est = v && !M.ato ? Math.max(0, Math.sin(tp * 1.4 + M.fase + f) - .8) * 3 : 0; a3BxFilho(M, I['pinca' + l1], -(.08 + .62 * Math.max(0, ab) + .5 * est * Math.abs(Math.sin(tp * 11))), 0, 0); }
  /* casco: até metade da vida segura os golpes leves; depois racha, solta lascas e deixa a carne à mostra */
  if (vivo && dt > 0 && e.b.escudo && e.hp < e.max * .5){ e.b = Object.assign({}, e.b, {escudo:false}); M.rachou = 1; a3dLascas(J, e.x, e.z, 9, 1); a3dPoeira(J, e.x, e.z, 6, .6, {tam:.6, op:.8, sobe:.9, dur:.9, cor:0x4f8f8a}); a3dNum(J, new THREE.Vector3(e.x, e.y + e.b.alt + .4, e.z), 'Casco quebrado', 'bronze'); if (typeof som === 'function') som('pesado', {intervalo:90, vol:.6}); o[13] -= 2.2 * E; o[3] += 3; }
}
/* fogo ou veneno saindo da boca, dentro da área avisada no chão */
function a3BxSopro(J, e, M, dt, g){
  const X = a3Bx; if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0); const B = [M.por.mandibE, M.por.mandibD, M.por.mandib].filter(Boolean), S1 = g.sopra, passo = J.leve ? .05 : .024; M.fogo = (M.fogo || 0) + dt; M.grp.updateMatrixWorld(true); const base = Math.atan2(g.fx, g.fz);
  while (M.fogo > passo){ M.fogo -= passo; for (const b of B){ X.a.set(0, 0, .26); b.localToWorld(X.a); const al = (M.sorte() - .5) * g.ang * .85, q = M.sorte(); a3Sopro(J, X.a.x, X.a.y - .5, X.a.z, base + al, S1.alc * (1.2 + .7 * q), .62, {tam:.62, op:.95, sobe:.25, dur:.45, cor:S1.cor[q > .62 ? 0 : q > .25 ? 1 : 2]}); } }
}
