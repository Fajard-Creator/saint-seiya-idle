/* =========================================================
   ASCENSÃO 3D · IMPACTO NO CORPO (v1.50) — o que a pancada faz com quem apanha.
   · Região (cabeça, tronco, perna) sai da altura da lâmina no contato; a direção é a da força.
   · Três graus: leve = tranco; forte = cambaleia dois passos; quebra = cai de joelho ou de costas e levanta com esforço.
   · Corpo solto: pontos nas juntas ligados pelos ossos (Verlet), chão, degrau, parapeito e muro. Serve para arremesso e para morte,
     em qualquer esqueleto (duas ou quatro patas, asa, cauda, carapaça). Sem biblioteca, sem malha nova.
   · Cada elemento mata do seu jeito: fogo carboniza, gelo congela e estilhaça, sombra traga, raio enrijece, terra esmaga,
     água arrasta, metal parte a arma, luz desfaz para o alto, natureza enraíza.
   A quebra dura mais que o atordoamento comum, e a resistência depois dela cresce na mesma proporção: o tempo parado por minuto é o de antes.
   ========================================================= */
const A3_IMP = {
  quebra:{leve:1.0, pesado:.95}, resiste:{leve:2.58, pesado:5.5},   /* s parado na quebra e s até poder parar de novo: mesma razão do golpe forte (.55/1,42 e .32/1,78) */
  limite:{leve:.38, pesado:.40}, some:.12,   /* fração da vida perdida em sequência que quebra a guarda; quanto dela se perde por segundo */
  grav:15, gravGigante:11.5, atrito:8.5, mureta:.54, abismo:16};
const A3_FORA = /^(arma2?|escudo2?|mandib.?|dedo.|[hk]\d.|garra.|dF.|dT.|pinca.|olho.|fio\d+)$/;   /* juntas que só acompanham a de cima no corpo solto */
const A3_RAIO_OSSO = [[/^(raiz|peito|casco)/, .135], [/^(coluna|torso|cintura)/, .12], [/^cabeca/, .1], [/^(pescoco|coxa|braco|perna\d|ombro)/, .075], [/^(asa|ponta|pena)/, .03], [/^c\d/, .09]];

/* altura do contato: onde a lâmina do herói está; tiro e habilidade pegam no tronco */
function a3Regiao(H, e, o){
  if (o && o.regiao) return o.regiao; const A = e.b.alt, base = e.voa && e.sp ? e.sp.position.y : e.y + (e.altSalto || 0), r = H.rastro && H.rastro.g3, tiro = H.kit && H.kit.tiro;
  let y = (H.y || 0) + (H.combo === 2 ? 1.55 : H.combo === 1 ? 1.0 : 1.3); if (!tiro && H.estado === 'golpe' && r && r.ponta && Math.hypot(r.ponta.x - e.x, r.ponta.z - e.z) < A * .8 + 1.2) y = y * .45 + r.ponta.y * .55; if (tiro || H.estado === 'hab' || H.estado === 'esp') y = base + Math.min(A * .6, 1.7);
  const f = (y - base) / A; return f > .72 ? 'cabeca' : f < .36 ? 'perna' : 'tronco';
}
/* chamada pela a3dFerir: decide o grau. parou = este golpe conseguiu interromper a criatura */
function a3Impacto(J, H, e, I){
  const M = e.m3; e.abalo = Math.max(0, (e.abalo || 0) - (J.tempo - (e.abaloT ?? J.tempo)) * A3_IMP.some) + (I.bloq ? .3 : 1) * I.v / (e.max || 1); e.abaloT = J.tempo;
  const reg = a3Regiao(H, e, I.o), P = e.b.pesado || e.elite, lado = P ? 'pesado' : 'leve'; e.impReg = reg; e.impCausa = typeof g3Nome === 'function' ? g3Mat(g3Nome(H)) : 'luz'; e.impV = I.v / (e.max || 1);
  if (!M || !M.jeito || I.v <= 0) return 0;
  if (M.trapo){ a3TrapoEmpurra(e, M.trapo, I.ix, I.iz, I.forte ? 3.2 : 1.6, I.forte ? 1.8 : 1.1, reg); return 0; }
  if (e.hp <= 0 || I.bloq || !I.parou || !I.forte || e.b.tita) return 1;
  const s = Math.sin(M.giro || 0), c = Math.cos(M.giro || 0), lx = I.ix * c - I.iz * s, lz = I.ix * s + I.iz * c;
  if (e.abalo < A3_IMP.limite[lado] || e.chefe || e.sub || e.vooCombo){ M.camb = {t:0, dur:P ? .78 : .62, x:lx, z:lz, p:lx > 0 ? 1 : -1, forca:P ? .75 : 1}; return 2; }
  e.abalo = 0; e.stun = A3_IMP.quebra[lado]; e.tenaz = A3_IMP.resiste[lado]; e.firme = Math.max(e.firme || 0, e.stun + 1.18); J.tombos = (J.tombos || 0) + 1;
  if (P || reg === 'perna' || e.b.alt > 2.4 || M.sorte() < .35) M.joelho = {t:0, dur:e.stun + .25, bateu:false}; else M.solta = {vivo:true, dur:e.stun - .1, ix:I.ix, iz:I.iz, reg, v:4.2, sobe:3.1};
  return 3;
}

/* pancada no corpo vivo: as molas de massa recebem força no ponto certo. lx/lz = para onde ela vai, no referencial da criatura */
function a3ApanhaRegiao(e, M, lx, lz, f, forte, reg){
  const o = M.mo, E = M.E, quad = M.D.tipo !== 'bipede', al = M.sorte(), tor = (al - .5) * 2 || .5; o[8] += lx * (reg === 'cabeca' ? .3 : .2) * f;
  if (reg === 'cabeca'){   /* a cabeça estala para trás e o tronco vai atrás dela */
    o[7] += lz * 15 * f; o[9] += (lx * 11 + tor * 3) * f; o[19] -= lx * 6 * f; o[1] += lz * 4.6 * f; o[3] -= lx * 5 * f; o[5] += lx * 4 * f; o[15] += lz * .6 * f * E; o[17] += (forte ? 4 : 1.4) * f;
  } else if (reg === 'perna'){   /* o apoio some: o quadril cai para o lado e o tronco compensa */
    o[13] -= (forte ? 2.6 : 1.3) * f * E; o[11] += lx * 1.5 * f * E; o[15] += lz * 1.3 * f * E; o[1] -= lz * 5 * f; o[3] += lx * 5 * f; o[7] += lz * 4 * f; o[17] += (forte ? 5 : 2.4) * f;
    for (const p of M.pernas) if (p.t < 0 && (M.pernas.length < 3 || p.s * lx <= 0)){ p.pe.x += (lx * M.X_co + lz * M.X_si) * .16 * f * E; p.pe.z += (-lx * M.X_si + lz * M.X_co) * .16 * f * E; break; }
  } else {   /* tronco: pela frente dobra sobre o golpe; pelas costas arqueia; de lado torce */
    const fr = lz < -.3 ? 1 : 0; o[1] += (fr ? 5.2 : lz * 6.6) * f; o[0] += (fr ? .1 : lz * .13) * f; o[3] -= lx * 6 * f; o[5] += (lx * 4.4 + tor * 3.4) * f; o[4] += (lx * .16 + tor * .08) * f; o[7] += (fr ? 7 : -lz * 7) * f * (al > .3 ? 1 : .5); o[9] += lx * 5 * f;
    o[15] += lz * (fr ? 1.9 : 1) * f * E; o[11] += lx * 1.1 * f * E; o[13] -= (forte ? 1.2 : .45) * f * E; o[17] += (forte ? 5 : 2) * f;
  }
  if (quad){ o[13] -= .5 * f * E; o[17] = 0; }
}

/* poses do cambaleio e do joelho, por cima da pose pedida; q = garupa/quadril, g = peito do quadrúpede */
function a3ImpPose(J, e, M, V, dt){
  const car = M.D.tipo === 'caranguejo', quad = M.D.tipo === 'quadrupede' || M.D.tipo === 'centauro', S_ = a3BxS;
  const C = M.camb; if (C){ C.t += dt; const u = C.t / C.dur; if (u >= 1 || e.estado === 'morto') M.camb = null; else {
      const a = Math.sin(Math.PI * Math.min(1, u * 1.9)), b = Math.sin(Math.PI * Math.max(0, Math.min(1, (u - .36) * 1.7))), q = C.forca * Math.max(a, b * .7), z = C.z, x = C.x;
      V[2] += z * .13 * q; V[0] += x * .12 * q; V[1] -= .07 * q; V[8] -= x * .26 * q; V[11] -= x * .2 * q; V[10] += .3 * Math.sin(u * 9) * q;
      if (quad){ V[33] += z * .16 * q; V[32] -= .15 * a * C.forca; V[6] += .3 * q; V[31] = Math.max(V[31], .7 * q); }
      else { V[6] += (z < 0 ? -.2 * a + .3 * b : .34 * a) * C.forca; V[12] -= .17 * q; V[18] += .17 * q; V[13] += .16 * q; V[19] += .2 * q; V[14] -= .1 * q; V[20] -= .12 * q; V[31] = Math.max(V[31], .6 * q);
        const A = C.p > 0 ? 27 : 24, B = C.p > 0 ? 24 : 27, p1 = S_(u, .02, .22) * (1 - S_(u, .8, 1)), p2 = S_(u, .4, .6) * (1 - S_(u, .84, 1)); V[A + 2] += z * .44 * p1 * C.forca; V[A] += x * .3 * p1; V[B + 2] += z * .5 * p2 * C.forca; V[B] += x * .3 * p2; } } }
  let q = 0; const K = M.joelho; if (K){ K.t += dt; const u = K.t / K.dur; if (u >= 1) M.joelho = null; else { q = S_(u, 0, .15) * (1 - S_(u, .6, 1)); q += .1 * Math.sin(Math.max(0, Math.min(1, (u - .5) * 3)) * Math.PI); if (!K.bateu && u > .13){ K.bateu = true; a3Tombou(J, e, e.x, e.z, .55); } } }
  if (e.chefe || e.sub){ M.jq = (M.jq || 0) + ((e.quebra > .35 ? 1 : 0) - (M.jq || 0)) * (1 - Math.exp(-dt * (e.quebra > 0 ? 8 : 3.4))); if (e.quebra > 0 && M.jq > .8 && !M.jb){ M.jb = 1; a3Tombou(J, e, e.x, e.z, .8); } if (!(e.quebra > 0)) M.jb = 0; q = Math.max(q, M.jq); }
  if (q > .004){ const ar = Math.sin(J.tempo * 4.2 + M.fase) * .03 * q;
    if (car){ V[1] -= (.3 + ar) * q; V[6] += .16 * q; V[8] += .12 * q; V[13] -= .3 * q; V[19] -= .3 * q; V[31] = Math.max(V[31], .8 * q); }
    else if (quad){ V[32] -= (.36 + ar) * q; V[33] += .06 * q; V[6] += .42 * q; V[9] += .25 * q; V[11] += .16 * Math.sin(J.tempo * 1.7) * q; V[1] -= .05 * q; V[31] = Math.max(V[31], .5 * q); }
    else { V[1] -= (.38 + ar) * q; V[2] -= .04 * q; V[6] += (.5 - ar * 2) * q; V[8] += .1 * q; V[9] += .34 * q; V[27] += .04 * q; V[29] -= .4 * q; V[26] += .2 * q; V[24] -= .05 * q; V[30] *= 1 - q; V[13] += (-.32 - V[13]) * .7 * q; V[14] += (.26 - V[14]) * .7 * q; V[12] -= .04 * q; V[19] += (-.2 - V[19]) * .6 * q; V[20] += (.2 - V[20]) * .6 * q; if (M.idx.arma != null){ V[15] += (-.15 - V[15]) * q; V[16] += (.95 - V[16]) * q; V[17] += (.3 - V[17]) * q; } } }
  M.joelhoQ = q;
}
/* corpo pesado encontrou o chão */
function a3Tombou(J, e, x, z, forca = 1){
  const A = e.b.alt, pesa = A * forca; a3dPoeira(J, x, z, A > 3 ? 11 : 5, .28 + .1 * pesa, {tam:.45 + .13 * A, op:.75, sobe:.5, dur:1.1, cor:0x7a6a52}); if (typeof som === 'function') som(A > 2.2 ? 'pesado' : 'pisada', {intervalo:70, vol:Math.min(1, .28 + pesa * .16)});
  if (A > 3){ a3dTremor(J, .16 * Math.min(3, pesa)); a3dLascas(J, x, z, 6, .9); if (typeof g3Chao === 'function' && !J.sutil) g3Chao(J, 'rachadura', 'bronze', x, z, .5 * A * forca, 1.6); }
}

/* ================================================================ corpo solto ================================================================ */
function a3TrapoLado(J, z){ const s = a3dSeg(J, z), arena = s.t === 'arena', lado = J.nivel % 2 ? 1 : -1; return {eixo:arena || s.t === 'escada' ? 0 : a3Rumo(s, z), larg:a3Largura(s, z), cai:l => arena || s.t === 'escada' || !!s.bif || !!s.dupla ? true : !(s.muralha && l === lado) && !s.praca, muro:l => !!s.muralha && l === lado}; }
function a3TrapoNovo(J, e, M, o){
  const X = a3BxAux(), D = M.D.j, n = D.length, P = [], ix = new Int16Array(n).fill(-1), L = [], g = M.grp, k = g.scale.x, E = M.E * k, u = new THREE.Vector3(), quad = M.D.tipo !== 'bipede';
  X.k = k; X.gx = g.position.x; X.gy = g.position.y; X.gz = g.position.z; X.si = Math.sin(M.giro); X.co = Math.cos(M.giro);
  const R = {P, L, ix, k, t:0, gx:X.gx, gy:X.gy, gz:X.gz, giro:M.giro, vivo:!!o.vivo, dur:o.dur || 9, afunda:0, grav:e.b.alt > 3 ? A3_IMP.gravGigante : A3_IMP.grav, atrito:A3_IMP.atrito, tonus:o.tonus || (t => .4 * (1 - a3BxS(t, 0, .4)) + .015), resto:0, bateu:false, muro:false, fora:false, solta:o.solta || [], ossos:[], curva:1};
  const pt = (x, y, z, r, i) => (P.push({x, y, z, ax:x, ay:y, az:z, r, m:Math.min(1, .055 * E / r), i, chao:false}) - 1), dist = (a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y, P[a].z - P[b].z);
  const paiS = i => { let p = M.pai[i]; while (p >= 0 && ix[p] < 0) p = M.pai[p]; return p; }, raio = nm => { for (const [re, r] of A3_RAIO_OSSO) if (re.test(nm)) return r * (quad && r > .11 ? 1.35 : 1); return .045; };
  for (let i = 0; i < n; i++){ if (A3_FORA.test(D[i][0])) continue; a3BxMundo(u, M.W[i].x, M.W[i].y, M.W[i].z); ix[i] = pt(u.x, u.y, u.z, raio(D[i][0]) * E, i); }
  const filhos = {}, liga = (a, b, tipo, min = 0, max = 0) => L.push({a, b, d:dist(a, b), d0:dist(a, b), tipo, min, max});
  for (let i = 0; i < n; i++){ if (ix[i] < 0) continue; const nm = D[i][0], p = paiS(i); if (p >= 0) (filhos[p] = filhos[p] || []).push(i); const solto = R.solta.some(q => nm.startsWith(q)); if (p < 0 || solto) continue;
    liga(ix[i], ix[p], 0); const a = paiS(p); if (a >= 0 && !R.solta.some(q => D[p][0].startsWith(q))){ const s = dist(ix[i], ix[p]) + dist(ix[p], ix[a]); const d0 = dist(ix[i], ix[a]); liga(ix[i], ix[a], 1, Math.min(s * .46, d0 * .97), Math.max(s * .998, d0)); } }
  for (const p in filhos){ const F = filhos[p].filter(i => !R.solta.some(q => D[i][0].startsWith(q))); for (let a = 0; a < F.length; a++) for (let b = a + 1; b < F.length; b++) liga(ix[F[a]], ix[F[b]], 0); }
  for (const l of ['E', 'D']) if (M.idx['coxa' + l] != null && M.idx['braco' + l] != null && !R.solta.length) liga(ix[M.idx['coxa' + l]], ix[M.idx['braco' + l]], 2);
  /* ponta da cabeça e das armas: dão peso e direção */
  const extra = (i, x, y, z, r, livre) => { a3BxMundo(u, ...X.a.set(x, y, z).multiplyScalar(M.E).applyQuaternion(M.Q[i]).add(M.W[i]).toArray()); const q = pt(u.x, u.y, u.z, r * E, -1); if (!livre) liga(q, ix[i], 0); return q; };
  if (o.duro){ const rz = ix[0], pt2 = M.idx.peito != null ? ix[M.idx.peito] : -1; for (let i = 1; i < P.length; i++){ if (i !== rz) liga(i, rz, 3); if (pt2 >= 0 && i !== pt2) liga(i, pt2, 3); } }   /* corpo enrijecido: cai como estátua */
  const pontas = {}; for (const nm in M.idx) if (/^cabeca/.test(nm) && ix[M.idx[nm]] >= 0 && pontas[M.idx[nm]] == null){ const i = M.idx[nm], q = pontas[i] = quad ? extra(i, 0, 0, .2, .07) : extra(i, 0, .13, .05, .08), p = paiS(i); if (p >= 0 && !R.solta.some(z => nm.startsWith(z))) liga(q, ix[p], 1, .05 * E, 9); }
  for (let i = 0; i < n; i++) R.ossos.push({i, sim:ix[i] >= 0, p:M.pai[i], Q0:M.Q[i].clone(), rel:M.pai[i] >= 0 ? M.Q[M.pai[i]].clone().invert().multiply(M.Q[i]) : M.Q[i].clone(), off:M.pai[i] >= 0 ? M.W[i].clone().sub(M.W[M.pai[i]]).applyQuaternion(X.q1.copy(M.Q[M.pai[i]]).invert()) : new THREE.Vector3(), d0:null});
  for (const O of R.ossos){ if (!O.sim) continue; const F = (filhos[O.i] || []).filter(i => !R.solta.some(q => D[i][0].startsWith(q))), cen = F.find(i => !/[ED]$/.test(D[i][0])), al = pontas[O.i] ?? (cen != null ? ix[cen] : F.length ? ix[F[0]] : null); if (al == null) continue; O.al = al;
    const fE = F.find(i => /E$/.test(D[i][0])), fD = fE != null ? M.idx[D[fE][0].slice(0, -1) + 'D'] : null; if (fE != null && fD != null && cen != null){ O.lE = ix[fE]; O.lD = ix[fD]; } a3TrapoBase(R, O, X.q2); O.fix = X.q2.clone().invert().multiply(O.Q0); }
  /* a arma cai da mão; com corte forte ela e o escudo partem em dois */
  R.armas = []; if (o.larga) for (const [nm, nm2, plano] of [['arma', 'arma2', false], ['escudo', 'escudo2', true]]){ const i = M.idx[nm]; if (i == null) continue; const parte = !!o.parte && M.idx[nm2] != null;
      const novo = (id, sin) => { const a = extra(id, 0, 0, 0, .03, true), alt = plano ? .3 : Math.max(.3, (M.ponta.position.y || .8) / M.E * (parte ? .45 : .9)), b = plano ? extra(id, 0, alt, sin * .12, .03, true) : extra(id, 0, alt, 0, .035, true), c = plano ? extra(id, 0, 0, sin * .3 || .3, .03, true) : null; liga(a, b, 0); if (c != null){ liga(a, c, 0); liga(b, c, 0); }
        const O = {i:id, a, b, c, fix:null}; a3TrapoArma(R, O, X.q2, X.a); O.fix = X.q2.clone().invert().multiply(M.Q[id]); O.des = M.W[id].clone().sub(X.a).applyQuaternion(X.q1.copy(X.q2).invert()); R.armas.push(O); const f = parte ? 1 : .45, vx = o.ix * 3.4 * f + (M.sorte() - .5) * 3, vz = o.iz * 3.4 * f + (M.sorte() - .5) * 3, vy = (parte ? 4.2 : 1.8) + M.sorte() * 1.2; for (const q of [a, b, c]) if (q != null){ const w = q === b ? 1.5 : .8; P[q].ax -= vx * w / 90; P[q].ay -= vy * w / 90; P[q].az -= vz * w / 90; P[q].arma = true; } return O; };
      if (parte){ novo(i, -1); novo(M.idx[nm2], 1); if (!J.sutil) a3dFaiscas(J, a3BxMundo(new THREE.Vector3(), M.W[i].x, M.W[i].y, M.W[i].z), 9, 0xffd89a, 1); if (typeof som === 'function') som('metal', {intervalo:60, vol:.8}); } else { novo(i, 1); const j = M.idx[nm2]; if (j != null) R.ossos[j].junto = true; } }
  for (const p of P){ const g0 = a3dChao(J, p.z); if (p.y - p.r < g0) p.r = Math.max(.012, p.y - g0); }   /* pé já encostado não vira mola */
  if (o.finca){ R.finca = o.finca; for (const l of M.pernas) if (ix[l.c] >= 0){ const p = P[ix[l.c]]; p.m0 = p.m; p.m = 0; p.preso = true; } }   /* o gigante tomba como árvore: o pé só solta depois */
  R.lado = a3TrapoLado(J, e.z); M.camb = M.joelho = null; M.volta = null;
  a3TrapoEmpurra(e, R, o.ix, o.iz, o.v, o.sobe, o.reg, o.giro);
  if (o.rola){ let lo = 1e9; for (const p of P) lo = Math.min(lo, p.y); for (const p of P) if (!p.arma){ const h = (p.y - lo) * 2.6 * o.rola; p.ax -= X.co * h / 90; p.az += X.si * h / 90; } }   /* quatro patas tombam de lado */
  if (o.vx || o.vz) for (const p of P){ p.ax -= (o.vx || 0) / 90; p.az -= (o.vz || 0) / 90; }
  /* golpe final perto da beira: o corpo passa por cima do parapeito */
  if (!o.vivo && o.v > 3 && e.b.alt < 3){ const S1 = R.lado, l = Math.sign(o.ix) || 1, falta = S1.larg - Math.abs(e.x - S1.eixo) * (Math.sign(e.x - S1.eixo) === l ? 1 : -1); if (Math.abs(o.ix) > .45 && falta < 2.4 && S1.cai(l)){ const v = Math.max(0, (falta + 1.1) / .5 - Math.abs(o.ix * o.v)); for (const p of P){ p.ax -= l * v / 90; p.ay -= 2.6 / 90; } R.passa = true; } }
  return M.trapo = R;
}
/* força no ponto do contato: quem está perto dele sai mais rápido, e o corpo gira sozinho */
function a3TrapoEmpurra(e, R, ix, iz, v, sobe, reg, giro = 0){
  let lo = 1e9, hi = -1e9, cx = 0, cz = 0; for (const p of R.P){ lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); cx += p.x; cz += p.z; } cx /= R.P.length; cz /= R.P.length; const A = Math.max(.3, hi - lo), yh = lo + A * (reg === 'cabeca' ? .92 : reg === 'perna' ? .12 : .6);
  for (const p of R.P){ if (p.arma) continue; const q = Math.exp(-(((p.y - yh) / (A * .3)) ** 2)), w = .5 + .75 * q; p.ax -= (ix * v * w + (p.z - cz) * giro) / 90; p.az -= (iz * v * w - (p.x - cx) * giro) / 90; p.ay -= sobe * (.75 + .4 * q) / 90; } R.parado = false; R.calma = 0;
}
function a3TrapoBase(R, O, Q){
  const X = a3Bx, P = R.P, a = P[R.ix[O.i]], b = P[O.al], c = Math.cos(R.giro), s = Math.sin(R.giro), loc = (v, p, q) => { const x = p.x - q.x, z = p.z - q.z; return v.set(x * c - z * s, p.y - q.y, x * s + z * c); };
  loc(X.y, b, a).normalize(); if (O.lE != null){ loc(X.x, P[O.lE], P[O.lD]); X.x.addScaledVector(X.y, -X.x.dot(X.y)); if (X.x.lengthSq() < 1e-8) X.x.set(1, 0, 0); X.x.normalize(); X.z.crossVectors(X.x, X.y); return Q.setFromRotationMatrix(X.m.makeBasis(X.x, X.y, X.z)); }
  if (!O.d0) O.d0 = X.y.clone(); return Q.setFromUnitVectors(O.d0, X.y);
}
function a3TrapoArma(R, O, Q, C){
  const X = a3Bx, P = R.P, a = P[O.a], b = P[O.b]; X.k = R.k; X.gx = R.gx; X.gy = R.gy; X.gz = R.gz; X.si = Math.sin(R.giro); X.co = Math.cos(R.giro); a3BxLocal(C, a.x, a.y, a.z); a3BxLocal(X.y, b.x, b.y, b.z).sub(C).normalize();
  if (O.c != null){ a3BxLocal(X.z, P[O.c].x, P[O.c].y, P[O.c].z).sub(C); X.z.addScaledVector(X.y, -X.z.dot(X.y)).normalize(); X.x.crossVectors(X.y, X.z); return Q.setFromRotationMatrix(X.m.makeBasis(X.x, X.y, X.z)); }
  if (!O.d0) O.d0 = X.y.clone(); return Q.setFromUnitVectors(O.d0, X.y);
}
function a3TrapoSim(J, e, M, R, h){
  const P = R.P, L = R.L, S1 = R.lado, ton = R.tonus(R.t), gv = R.grav * h * h, ar = .992, mur = A3_IMP.mureta; let mexe = 0;
  if (R.finca && R.t > R.finca){ R.finca = 0; for (const p of P) if (p.preso){ p.preso = false; p.m = p.m0; p.ax = p.x; p.ay = p.y; p.az = p.z; } }
  for (const p of P){ if (p.preso){ p.ax = p.x; p.ay = p.y; p.az = p.z; continue; } const vx = (p.x - p.ax) * ar, vy = (p.y - p.ay) * ar, vz = (p.z - p.az) * ar; p.ax = p.x; p.ay = p.y; p.az = p.z; p.x += vx; p.y += vy - gv; p.z += vz; p.chao = false; mexe = Math.max(mexe, vx * vx + vy * vy + vz * vz); }
  for (let it = 0; it < 6; it++){
    for (const l of L){ const a = P[l.a], b = P[l.b], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; let alvo = l.d, f = 1; if (l.tipo === 1){ if (d < l.min) alvo = l.min; else if (l.max && d > l.max) alvo = l.max; else { alvo = l.d * R.curva; f = ton; } } else if (l.tipo === 2) f = .12 + ton * .5; else if (l.tipo === 3){ if (ton < .9) continue; f = .8; } const q = (d - alvo) / d * f / (a.m + b.m || 1), qa = q * a.m, qb = q * b.m; a.x += dx * qa; a.y += dy * qa; a.z += dz * qa; b.x -= dx * qb; b.y -= dy * qb; b.z -= dz * qb; }
    for (const p of P){ if (p.preso) continue; const lx = p.x - S1.eixo, s = lx < 0 ? -1 : 1, d = Math.abs(lx), y0 = a3dChao(J, p.z) - (p.arma ? 0 : R.afunda); let piso = y0;
      if (d + p.r > S1.larg){ const livre = !R.vivo && S1.cai(s); if (!livre || p.y - p.r < y0 + mur && d < S1.larg + .22 && !p.passou){ if (!livre || d < S1.larg + .22){ const vn = (p.x - p.ax) * s / h; p.x = S1.eixo + s * (S1.larg - p.r); if (vn > 1.6 && !R.muro && p.i >= 0){ R.muro = true; R.muroP = [p.x, p.y, p.z, s, vn]; } p.az += (p.z - p.az) * .3; if (p.y > p.ay) p.ay += (p.y - p.ay) * .3; } } else if (d < S1.larg + .5) piso = y0 + mur; else { p.passou = true; piso = y0 - A3_IMP.abismo; } }
      if (p.y - p.r < piso){ if (it === 0 && !p.arma && p.r > .09 * M.E * R.k){ const vn = (p.ay - p.y) / h; if (vn > 2.1 && !R.bateu && R.t > .05){ R.bateu = true; R.bateuP = [p.x, p.z, vn]; } } if (it === 0 && p.arma && (p.ay - p.y) / h > 1.5 && !R.armaSom && typeof som === 'function'){ R.armaSom = true; som('bronze', {intervalo:90, vol:.5}); } p.y = piso + p.r; p.chao = true; } }
  }
  for (const p of P) if (p.chao){ let vx = p.x - p.ax, vz = p.z - p.az, vy = p.y - p.ay; const v = Math.hypot(vx, vz), q = v > 0 ? Math.max(0, v - R.atrito * h * h) / v * .985 : 0; p.ax = p.x - vx * q; p.az = p.z - vz * q; if (vy > 0) p.ay = p.y - vy * .18; }
  R.t += h; R.calma = mexe < (.16 * h) ** 2 ? (R.calma || 0) + h : 0;
}
/* volta true enquanto o corpo solto manda na pose */
function a3TrapoPasso(J, e, M, dt, op){
  const R = M.trapo, X = a3BxAux(), P = R.P, vivo = e.estado !== 'morto'; if (!vivo) R.vivo = false;
  if (dt > 0 && !(R.calma > .3 && !R.afunda)){ R.resto += dt; let n = 0; const r0 = P[0]; R.lado = a3TrapoLado(J, Math.max(0, Math.min(J.fimZ, r0.z))); while (R.resto >= 1 / 90 && n++ < 6){ R.resto -= 1 / 90; a3TrapoSim(J, e, M, R, 1 / 90); } if (n >= 6) R.resto = 0; } else R.t += dt;
  if (R.bateuP){ const [x, z, v] = R.bateuP; R.bateuP = null; a3Tombou(J, e, x, z, Math.min(1.2, .3 + v * .12)); }
  if (R.muroP){ const [x, y, z, s, v] = R.muroP; R.muroP = null; a3dPoeira(J, x, z, 6, .5, {tam:.6, op:.8, sobe:.8, dur:.9, cor:0xb8a88c}); if (v > 2.6) a3dLascas(J, x - s * .15, z, 5, .7); a3dTremor(J, Math.min(.3, v * .035)); if (typeof som === 'function') som('pesado', {intervalo:90, vol:.55}); J.muros = (J.muros || 0) + 1; }
  /* do mundo para o corpo */
  X.k = R.k; X.gx = R.gx; X.gy = R.gy; X.gz = R.gz; X.si = Math.sin(R.giro); X.co = Math.cos(R.giro); M.grp.position.set(R.gx, R.gy, R.gz); M.grp.rotation.set(0, R.giro, 0); M.grp.scale.setScalar(R.k);
  for (const O of R.ossos){ const i = O.i; if (O.sim){ const p = P[R.ix[i]]; a3BxLocal(M.W[i], p.x, p.y, p.z); if (O.al != null) M.Q[i].copy(a3TrapoBase(R, O, X.q2)).multiply(O.fix); else if (O.p >= 0) M.Q[i].copy(M.Q[O.p]).multiply(O.rel); else { const v = Math.hypot(p.x - p.ax, p.z - p.az) * 90, w = v * dt * 2.2; if (w > 1e-4){ X.a.set(M.cai ? M.cai.lz : 1, .3, M.cai ? -M.cai.lx : 0).normalize(); O.Q0.premultiply(X.q1.setFromAxisAngle(X.a, w)); } M.Q[i].copy(O.Q0); } } }   /* bacia solta do esqueleto rola */
  for (const O of R.ossos) if (O.sim && O.al == null && O.p >= 0) M.Q[O.i].copy(M.Q[O.p]).multiply(O.rel);
  for (const A of R.armas){ a3TrapoArma(R, A, X.q2, X.a); M.Q[A.i].copy(X.q2).multiply(A.fix); M.W[A.i].copy(A.des).applyQuaternion(X.q2).add(X.a); A.feito = true; }
  for (const O of R.ossos) if (!O.sim && !R.armas.some(a => a.i === O.i)){ M.W[O.i].copy(O.off).applyQuaternion(M.Q[O.p]).add(M.W[O.p]); M.Q[O.i].copy(M.Q[O.p]).multiply(O.rel); }
  if (R.treme > 0){ R.treme -= dt; M.grp.position.x += (M.sorte() - .5) * .05; M.grp.position.z += (M.sorte() - .5) * .05; }
  const r = P[0]; e.x = r.x; e.z = r.z; R.fora = Math.abs(r.x - R.lado.eixo) > R.lado.larg + .4 && r.y < a3dChao(J, r.z) - .5; if (!R.fora) e.y = a3dChao(J, r.z); e.vx = e.vz = 0; M.px = null; e.sp.position.set(r.x, Math.max(e.y - 20, r.y - .5 * M.E * R.k), r.z); e.sombra.position.set(r.x, a3dChao(J, r.z) + .02, r.z); e.sombra.visible = !R.fora;
  if (vivo && R.t > R.dur){ a3TrapoLevanta(J, e, M, R); }
  a3BichoPele(J, e, M, op, 0, 0, vivo, false); return true;
}
/* fim do arremesso: do chão para o joelho e do joelho para a guarda, sem trocar de corpo num quadro */
function a3TrapoLevanta(J, e, M, R){
  const c = Math.cos(R.giro), s = Math.sin(R.giro); a3LimitarVia(a3dSeg(J, e.z), e, .4); const dx = (e.x - R.gx) / R.k, dz = (e.z - R.gz) / R.k, dy = (a3dChao(J, e.z) - R.gy) / R.k, lx = dx * c - dz * s, lz = dx * s + dz * c;
  M.volta = {t:0, dur:.62, W:M.W.map(w => { const v = w.clone(); v.x -= lx; v.y -= dy; v.z -= lz; return v; }), Q:M.Q.map(q => q.clone())}; M.trapo = null; M.px = null; M.vx = M.vz = 0; M.mo.fill(0); for (const p of M.pernas) p.ar = true; M.joelho = {t:.3, dur:1, bateu:true}; e.y = a3dChao(J, e.z); e.stun = Math.max(e.stun, .32); M.pose.set(M.atos.g); e.altSalto = 0;
}
function a3TrapoVolta(M, dt){ const V = M.volta; V.t += dt; const q = 1 - a3BxS(V.t / V.dur, 0, 1); if (q <= 0){ M.volta = null; return; } for (let i = 0; i < M.W.length; i++){ M.W[i].lerp(V.W[i], q); M.Q[i].slerp(V.Q[i], q); } }

/* ================================================================ morte por causa ================================================================ */
/* some: quando a cinza começa e quanto dura; tonus: rigidez do corpo no tempo */
const A3_CAUSA = {
  fogo:{fica:1.5, tinta:[.09, .072, .066], cinza:0xff6a1c, curva:.86, tonus:t => .3 + .5 * a3BxS(t, .3, .9)},
  gelo:{congela:.52, fica:.2, tinta:[1.05, 1.75, 2.5], cinza:0x9adfff},
  raio:{fica:1.4, v:.4, tinta:[.34, .33, .38], cinza:0x9cc4ff, treme:.42, tonus:t => t < 1 ? 1 : .3},
  sombra:{fica:1.0, v:.22, sobe:.3, tinta:[.16, .11, .24], cinza:0x9a4cff, traga:true},
  terra:{fica:1.6, cinza:0xffa040, grav:2.3, esmaga:true}, agua:{fica:1.5, cinza:0x7fe0ff, atrito:.34, v:1.35, molha:1.6}, metal:{fica:1.6, cinza:0xffd89a, parte:true}, luz:{fica:1.0, cinza:0xffe09a, grav:.62}, natureza:{fica:1.5, cinza:0x9cff6a, tonus:t => .25}
};
const A3_PECAS = {esqueleto:['cabeca', 'braco', 'coxa', 'coluna'], automato:['cabeca', 'braco', 'canela']};
function a3Morre(J, e, M, V, dt, X){
  let C = M.cai; if (!C){
    const nm = M.nome, forte = !!e.impForte || e.impV > .34, causa = J.sutil ? 'nada' : e.impCausa || 'luz', K = A3_CAUSA[causa] || {}, grande = e.b.alt > 3 || e.chefe || e.sub, A = e.b.alt; const d = Math.hypot(e.impX || 0, e.impZ || 0) || 1; let ix = (e.impX || -Math.sin(M.giro)) / d, iz = (e.impZ || -Math.cos(M.giro)) / d;
    /* o elemento toma o corpo inteiro quando o golpe foi forte (ou o alvo é elite); num toque leve a queda é a comum, na cor dele */
    const cheio = causa !== 'nada' && (forte || e.elite) && !e.chefe && !e.sub, pedra = nm === 'gorgona' && !(cheio && causa === 'gelo'), pano = nm === 'sacerdote' && !(cheio && (causa === 'gelo' || causa === 'raio' || causa === 'sombra'));
    C = M.cai = {K, causa, cheio, forte, ix, iz, pedra, pano, grande, pre:cheio && K.congela || (grande ? .42 : pedra ? .3 : forte ? 0 : .05), reg:e.impReg || 'tronco', monte:false, vx:e.vx || 0, vz:e.vz || 0}; M.dor = 1; const s = Math.sin(M.giro), c = Math.cos(M.giro); C.lx = ix * c - iz * s; C.lz = ix * s + iz * c; const fk = cheio && K.fica != null ? K.fica : 1.45; if (grande) C.reg = 'cabeca';
    e.fimT = C.pre + (cheio && K.congela ? .9 : .55 + fk + (grande ? .75 : 0)) + .75; if (e.chefe) e.fimT = Math.max(2.8, e.fimT); if (e.t > .6) e.fimT = Math.min(e.fimT, 1.5);   /* o tempo pulou (volta de aba): some logo */ e.cinzaT = e.fimT - .8; if (cheio && K.congela) e.cinzaT = 9;
    M.mo[1] += C.lz * 5; M.mo[3] -= C.lx * 5; M.mo[7] -= C.lz * 7; if (cheio && !e.voa) a3CausaNasce(J, e, C); if (grande && C.lz > .2) M.joelho = {t:0, dur:1.6, bateu:false};
  }
  if (C && !C.fila){ C.fila = true; const L = J.inimigos.filter(o => o.estado === 'morto' && o !== e && o.m3 && o.fimT && !o.chefe && !o.sub); for (let i = 0; i < L.length - (J.movel ? 2 : 4); i++) if (L[i].t < L[i].cinzaT){ L[i].fimT = L[i].t + .7; L[i].cinzaT = L[i].t; } }   /* no chão ficam poucos corpos: o mais antigo vira cinza antes */
  const t = e.t; if (C.grande && !M.joelho && !M.trapo){ const q = a3BxS(t, 0, C.pre), quad = M.D.tipo !== 'bipede'; V[1] -= .2 * q; V[31] = Math.max(V[31], q); if (quad){ V[32] += .2 * q; V[6] -= .4 * q; } else { V[6] -= .42 * q; V[9] -= .45 * q; V[12] -= .16 * q; V[18] += .16 * q; V[13] += .34 * q; V[19] += .34 * q; V[30] *= 1 - q; V[29] -= .1 * q; } }   /* o gigante arqueia antes de tombar */
  if (C.pano){ a3BxMorrendo(J, e, M, V, dt, X); return; }
  if (C.cheio && C.K.congela){ if (dt > 0 && t < C.pre) M.parou = true; if (t >= C.pre && !C.quebrou){ C.quebrou = true; a3Estilhaca(J, e, C); } return; }
  if (t >= C.pre && dt > 0 && !M.trapo){ const K = C.cheio ? C.K : {}, P = C.grande, f = C.forte ? 1 : .55, corte = C.forte && (C.causa === 'metal' || C.causa === 'sombra' || M.sorte() < .4), pecas = A3_PECAS[M.nome] && (M.nome === 'esqueleto' || C.forte) && !K.traga && !K.treme;
    M.solta = {vivo:false, larga:true, parte:corte, solta:pecas ? A3_PECAS[M.nome] : [], ix:C.ix, iz:C.iz, reg:C.reg, vx:C.vx * .6, vz:C.vz * .6, v:(P ? 2.4 : e.b.pesado ? 2.9 : 5.4) * f * (K.v || 1) * (K.esmaga ? .35 : 1), sobe:(P ? .2 : e.b.pesado ? 1.1 : 2.7) * f * (K.esmaga ? -3 : 1) * (K.sobe || 1) - (e.impCrava ? 11 : 0), duro:C.pedra || !!K.treme, finca:P && !e.voa ? .62 : 0, rola:M.D.tipo !== 'bipede' ? (C.lx > 0 ? 1 : -1) * (1.15 + M.sorte() * .5) : 0, giro:(M.sorte() - .5) * (C.forte ? 5 : 2), tonus:C.pedra ? () => 1 : K.tonus || (P ? t => .55 * (1 - a3BxS(t, .2, .9)) + .05 : null), causa:K}; }
}
/* o que o elemento deixa no lugar, no instante do golpe final */
function a3CausaNasce(J, e, C){
  const G = typeof g3 === 'function' && g3(J); if (!G) return; const A = Math.min(3.4, e.b.alt), x = e.x, z = e.z, y = e.y, c = C.causa;
  if (c === 'gelo'){ g3Cristais(J, 'gelo', x, z, 5, .42 * A, {r:.3 * A, dur:1.1}); g3Chao(J, 'geada', 'gelo', x, z, .75 * A, 1.8); }
  else if (c === 'sombra'){ g3Chao(J, 'fenda', 'sombra', x, z, .72 * A, 2.4, {ang:Math.random() * 3}); if (C.forte && !J.leve) for (let i = 0; i < 4; i++){ const a = i * 1.57 + Math.random(), r = .3 * A; g3Solido(J, 'mao', 'almas', x + Math.cos(a) * r, y - .05, z + Math.sin(a) * r, {alt:.5 * A, larg:.5 * A, dur:1.3, atraso:.12 + i * .06, modo:'surge', ang:Math.atan2(-Math.cos(a), -Math.sin(a)), tempo:.2}); } }
  else if (c === 'terra') g3Chao(J, 'rachadura', 'bronze', x, z, .8 * A, 2, {ang:Math.random() * 3});
  else if (c === 'agua') g3Chao(J, 'espuma', 'agua', x + C.ix * .6, z + C.iz * .6, .85 * A, 1.4);
  else if (c === 'fogo') g3Chao(J, 'queimado', 'fogo', x + C.ix * .5, z + C.iz * .5, .7 * A, 2.4);
  else if (c === 'natureza') g3Chao(J, 'flor', 'natureza', x, z, .75 * A, 2.2);
}
function a3Estilhaca(J, e, C){
  const G = typeof g3 === 'function' && g3(J), A = Math.min(3.6, e.b.alt), piso = e.y + .04; e.m3.grp.visible = false; e.sombra.visible = false; if (typeof som === 'function'){ som('metal', {intervalo:40, vol:.7}); som('pesado', {intervalo:90, vol:.35}); }
  if (!G) return; const n = Math.round((e.elite ? 40 : 28) * G.k); for (let i = 0; i < n; i++){ const h = Math.random(), a = Math.random() * 6.283, v = 1.4 + Math.random() * 3.2; g3P(G, 'estilhaco', 'gelo', e.x + Math.cos(a) * .16 * A, e.y + .1 + h * A * .85, e.z + Math.sin(a) * .16 * A, {v:[Math.cos(a) * v + C.ix * 2.6, .8 + h * 2.6, Math.sin(a) * v + C.iz * 2.6], tam:(.14 + .2 * Math.random()) * Math.sqrt(A), dur:1.0 + Math.random() * .6, grav:13, freio:.8, alonga:1.7, ang:Math.random() * 6, giro:(Math.random() - .5) * 18, piso}); }
  for (let i = 0; i < 7; i++) g3P(G, 'fumaca', 'gelo', e.x + (Math.random() - .5) * A * .5, e.y + Math.random() * A * .7, e.z + (Math.random() - .5) * A * .5, {v:[C.ix + Math.random() - .5, .5, C.iz + Math.random() - .5], tam:.9, dur:.7, grav:-.2, freio:2});
}
/* pele enquanto morre: carvão, gelo, sombra; e o corpo que afunda */
function a3CausaPele(J, e, M, dt){
  const C = M.cai, U = M.U; if (!C) return; const K = C.K, t = e.t, R = M.trapo; if (!M.tinta0){ M.tinta0 = U.uTinta.value.clone(); if (K.cinza && !e.chefe && !e.sub) U.uFimCor.value.set(K.cinza).convertSRGBToLinear(); }
  if (C.cheio && K.tinta){ const q = a3BxS(t, 0, K.congela ? .12 : .4), T = U.uTinta.value; T.setRGB(M.tinta0.r + (K.tinta[0] - M.tinta0.r) * q, M.tinta0.g + (K.tinta[1] - M.tinta0.g) * q, M.tinta0.b + (K.tinta[2] - M.tinta0.b) * q); if (K.congela){ U.uMolha.value = .32 + 1.3 * q; U.uDom.value.set(.35, .8, 1, .8 * q); } }
  if (C.cheio && K.molha) U.uMolha.value = K.molha; if (C.cheio && C.causa === 'fogo'){ U.uBrasa.value.setRGB(1, .2, .03); U.uBrasaK.value = 3.4 * (1 - a3BxS(t, .5, 1.6)) + .3; }
  const G = J.g3, r = R ? R.P[0] : null, x = r ? r.x : e.x, y = r ? r.y : e.y + e.b.alt * .5, z = r ? r.z : e.z; if (!(C.cheio && G && dt > 0) || R && R.fora) return; C.solta = (C.solta || 0) + dt; const A = Math.min(3, e.b.alt), q = () => (Math.random() - .5) * A * .5;
  if (t < e.fimT - .3 && C.solta > (J.leve ? .11 : .055)){ C.solta = 0; if (C.causa === 'fogo') g3P(G, Math.random() < .45 ? 'fumaca' : 'brasa', 'fogo', x + q(), y + q() * .4, z + q(), {v:[0, 1 + Math.random(), 0], tam:Math.random() < .45 ? .5 : .13, dur:.7, grav:-.8, freio:1}); else if (C.causa === 'luz' || C.causa === 'natureza') g3P(G, C.causa === 'luz' ? 'brasa' : 'folha', C.causa, x + q(), y + q() * .4, z + q(), {v:[0, 1.5 + Math.random(), 0], tam:.15, dur:.9, grav:-.4, freio:1, giro:3}); else if (C.causa === 'sombra') g3P(G, 'fumaca', 'sombra', x + q(), e.y + .1, z + q(), {v:[0, .7, 0], tam:.6, dur:.7, grav:-.3, freio:1}); else if (C.causa === 'agua' && t < .8) g3P(G, 'gota', 'agua', x + q(), y, z + q(), {v:[q(), 1.6, q()], tam:.13, dur:.5, grav:12, freio:1, alonga:1.7}); }
  if (C.causa === 'raio' && t < .75 && R && (C.raio = (C.raio || 0) - dt) <= 0){ C.raio = .09; const P = R.P, a = P[Math.random() * P.length | 0], b = P[Math.random() * P.length | 0]; g3Raio(J, [a.x, a.y, a.z], [b.x, b.y, b.z], {larg:.14, dur:.1, ramos:1, n:6, caos:.35}); }
  if (K.traga && R && R.t > .5) R.afunda = Math.max(R.afunda, (R.t - .5) * .95 * Math.sqrt(A));
}
/* a arma e o escudo de cada espécie ganham um segundo osso: as metades andam juntas até o dia em que partem */
function a3BxRacha(B){
  const D = B.D; if (B.rachou) return; B.rachou = true;
  for (const [nm, novo] of [['arma', 'arma2'], ['escudo', 'escudo2']]){ const ia = D.j.findIndex(j => j[0] === nm); if (ia < 0) continue; const [, , ox, oy, oz] = D.j[ia], nv = B.p.length / 3, e = v => B.b[v * 4] === ia && B.w[v * 4] > .9; let alto = 0; for (let v = 0; v < nv; v++) if (e(v)) alto = Math.max(alto, B.p[v * 3 + 1] - oy);
    const corte = nm === 'arma' ? v => B.p[v * 3 + 1] - oy - alto * .46 - .05 * Math.sin((B.p[v * 3] - ox) * 90) : v => (B.p[v * 3 + 2] - oz) + (B.p[v * 3 + 1] - oy) * .4, mapa = new Map(), copia = []; const tira = B.i; let mudou = 0;
    for (let q = 0; q < tira.length; q += 3){ const a = tira[q], b = tira[q + 1], c = tira[q + 2]; if (!(e(a) && e(b) && e(c)) || corte(a) + corte(b) + corte(c) <= 0) continue; mudou++; for (let r = 0; r < 3; r++){ const v = tira[q + r]; if (!mapa.has(v)){ mapa.set(v, nv + copia.length); copia.push(v); } tira[q + r] = mapa.get(v); } }
    if (!mudou || nv + copia.length > 65535) continue; const cresce = (A, k) => { const N = new A.constructor(A.length + copia.length * k); N.set(A); copia.forEach((v, i) => { for (let r = 0; r < k; r++) N[A.length + i * k + r] = A[v * k + r]; }); return N; }, in2 = D.j.length;
    B.p = cresce(B.p, 3); B.m = cresce(B.m, 3); B.u = cresce(B.u, 2); B.l = cresce(B.l, 1); B.w = cresce(B.w, 4); B.b = cresce(B.b, 4); for (let i = 0; i < copia.length; i++) B.b[(nv + i) * 4] = in2; D.j.push([novo, ia, ox, oy + (nm === 'arma' ? alto * .46 : 0), oz]); }
}
