/* =========================================================
   HADES: O QUE SE MEXE (v1.50) — roda depois da pose de cada quadro, no espaço do modelo (hades-novo.js monta).
   · punho: a mão direita leva a espada na direção pedida (coreografia ou estado) dividindo o ângulo entre punho e cabo,
     então os dedos nunca largam o cabo; com `duas`, a mão esquerda acha o cabo por conta de dois ossos;
   · asas: abrem na corrida, no salto e no especial, recolhem parado, cada lâmina com sua mola;
   · cabelo: 7 cadeias; panos: manto, saia e faixas em malha pequena (verlet), desenhados em malha fina com pregas.
   Tudo é imagem: posição, dano e tempo do herói não mudam.
   ========================================================= */
function hadesVida(T, rig, D, U){
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), QT = () => new T.Quaternion(), por = rig.por, OS = D.ossos, nO = OS.length, IX = {}; OS.forEach((o, i) => { IX[o.n] = i; });
  const X = OS.map(() => V3()), Q = OS.map(QT), POS0 = OS.map(o => V3(...o.p)), lim = (v, a, b) => Math.max(a, Math.min(b, v)), sua = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* posição e giro de cada osso no espaço do modelo */
  const cine = (de = 0) => { for (let i = de; i < nO; i++){ const b = rig.ossos[i], p = OS[i].pai; if (p < 0){ X[i].copy(b.position); Q[i].copy(b.quaternion); } else { X[i].copy(b.position).applyQuaternion(Q[p]).add(X[p]); Q[i].multiplyQuaternions(Q[p], b.quaternion); } } };
  const giraLocal = (i, q) => { const p = OS[i].pai; rig.ossos[i].quaternion.copy(Q[p]).invert().multiply(q); Q[i].copy(q); };
  const a = V3(), b = V3(), c = V3(), d = V3(), n = V3(), f = V3(), e = V3(), w = V3(), q1 = QT(), q2 = QT(), q3 = QT(), M4 = new T.Matrix4();
  const base = (x, y, z, out) => out.setFromRotationMatrix(M4.makeBasis(x, y, z));
  /* ---------- punho ---------- */
  const dir0 = (i, j) => POS0[IX[j]].clone().sub(POS0[IX[i]]).normalize(), G0 = V3(0, 0, 1), FD0 = dir0('antebracoD', 'maoD'), FE0 = dir0('antebracoE', 'maoE');
  /* mão em repouso: f0 para os dedos, g0 para o polegar (a espada), n0 = f0 × g0 */
  const mao0 = l => { const f0 = V3(l === 'E' ? .03 : -.03, -1, .06).normalize(), g0 = G0.clone().addScaledVector(f0, -f0.z).normalize(), n0 = f0.clone().cross(g0).normalize(), B = QT(); base(f0, g0, n0, B); return {f0, g0, n0, inv:B.invert()}; };
  const MD = mao0('D'), ME = mao0('E'), pD = {d:V3(-.2, -.8, .57).normalize(), v:V3(), N:V3(-1, 0, 0), dev:0}, pE = {N:V3(-1, 0, 0), k:0};
  const LIVRE = {parado:V3(-.20, -.80, .56).normalize(), guarda:V3(.06, -.02, 1).normalize(), corre:V3(-.36, .02, -.93).normalize(), esq:V3(-.62, -.05, -.78).normalize(), vitoria:V3(-.05, 1, .10).normalize(), derrota:V3(.05, -.99, .16).normalize()};
  function maoNoCabo(M, st, F, dv, saida){   /* F antebraço, dv lâmina → giro da mão; devolve quanto a lâmina gira dentro da mão */
    const fi = Math.acos(lim(F.dot(dv), -1, 1)), s = Math.sin(fi); n.copy(F).cross(dv); if (s > .02) n.divideScalar(s); if (n.dot(st.N) < -.55 && s < .6) n.negate();
    n.multiplyScalar(s * s + .02).addScaledVector(st.N, .30 * (1 - s) + .02); n.addScaledVector(F, -n.dot(F)).normalize(); st.N.copy(n);
    const dev = fi - 1.63, pu = lim(dev * .62, -1.15, .75), ga = lim(dev - pu, -.75, .60); f.copy(F).applyQuaternion(q3.setFromAxisAngle(n, dev - ga)); e.crossVectors(n, f); base(f, e, n, saida).multiply(M.inv); return ga;
  }
  function braco2(l, alvo, polo, k){   /* braço de dois ossos até o alvo (posição do pulso) */
    const iB = IX['braco' + l], iA = IX['antebraco' + l], l1 = OS_len(iA), l2 = OS_len(IX['mao' + l]); d.copy(alvo).sub(X[iB]); const L = lim(d.length(), .12, (l1 + l2) * .995); d.normalize(); const co = lim((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), si = Math.sqrt(1 - co * co);
    e.copy(polo).addScaledVector(d, -polo.dot(d)).normalize(); a.copy(d).multiplyScalar(co).addScaledVector(e, si); q1.setFromUnitVectors(U0[l][0], a); q2.copy(Q[iB]).slerp(q1, k); giraLocal(iB, q2); X[iA].copy(rig.ossos[iA].position).applyQuaternion(Q[iB]).add(X[iB]);
    b.copy(X[iB]).addScaledVector(d, L).sub(b.copy(X[iB]).addScaledVector(a, l1).sub(X[iB]).add(X[iB])); b.copy(X[iB]).addScaledVector(d, L); c.copy(X[iB]).addScaledVector(a, l1); b.sub(c).normalize(); q1.setFromUnitVectors(U0[l][1], b); Q[iA].multiplyQuaternions(Q[iB], rig.ossos[iA].quaternion); q2.copy(Q[iA]).slerp(q1, k); giraLocal(iA, q2); X[IX['mao' + l]].copy(rig.ossos[IX['mao' + l]].position).applyQuaternion(Q[iA]).add(X[iA]);
  }
  const OS_len = i => rig.ossos[i].position.length(), U0 = {E:[dir0('bracoE', 'antebracoE'), FE0], D:[dir0('bracoD', 'antebracoD'), FD0]}, alvoD = V3(), tmpD = V3(), punhoP = V3(), polo = V3();
  const tabela = (L, t) => { if (!L) return 0; let i = 1; while (i < L.length - 1 && L[i][0] < t) i++; const A = L[i - 1], B = L[i]; return A[1] + (B[1] - A[1]) * sua(A[0], B[0], t); };
  function punho(s, dt){
    const M = s.coreo, st = s.estado; let k = 420, am = 34, tem = false; if (M && M.L && typeof coreoDir === 'function'){ const r = coreoDir(M.L, s.tau, tmpD); if (r){ alvoD.copy(r); k = 2600; am = 80; tem = true; } }
    if (!tem && s.giroSaida && s.tau != null){ const g = -2.0 + 2.0 * Math.min(1, s.tau) + 1.3 * lim(s.tau - 1, 0, .6); alvoD.set(Math.sin(g), -.10, Math.cos(g)).normalize(); k = 2600; am = 80; tem = true; }   /* corte de saída da esquiva */
    if (!tem){ const v = lim(s.vel || 0, 0, 1), gd = lim(s.guarda || 0, 0, 1) * (1 - v); alvoD.copy(st === 'vitoria' ? LIVRE.vitoria : st === 'derrota' ? LIVRE.derrota : st === 'esq' ? LIVRE.esq : LIVRE.parado);
      if (st === 'livre'){ alvoD.lerp(LIVRE.guarda, sua(.1, .9, gd)).lerp(LIVRE.corre, sua(.15, .7, v)); alvoD.y += .05 * Math.sin((s.tempo || 0) * 1.7); } alvoD.normalize(); if (st === 'golpe' || st === 'esq'){ k = 900; am = 50; } }
    if (pD.d.dot(alvoD) < -.25) alvoD.multiplyScalar(.5).add(tmpD.set(-.9, -.1, 0)).normalize();   /* nunca atravessa o corpo: passa por fora */
    if (dt > 0){ const h = dt / 4; for (let i = 0; i < 4; i++){ tmpD.copy(alvoD).sub(pD.d); pD.v.addScaledVector(tmpD, k * h).multiplyScalar(Math.max(0, 1 - am * h)); pD.d.addScaledVector(pD.v, h); } pD.d.normalize(); } else pD.d.copy(alvoD);
    const iM = IX.maoD, iS = IX.espada; f.copy(FD0).applyQuaternion(Q[IX.antebracoD]); const F = w.copy(f); const ga = maoNoCabo(MD, pD, F, pD.d, q2); giraLocal(iM, q2);
    pD.dev += (ga - pD.dev) * Math.min(1, dt * 30 || 1); rig.ossos[iS].quaternion.setFromAxisAngle(MD.n0, ga); X[iS].copy(rig.ossos[iS].position).applyQuaternion(Q[iM]).add(X[iM]); Q[iS].multiplyQuaternions(Q[iM], rig.ossos[iS].quaternion);
    /* mão esquerda no cabo */
    const quer = M && M.duas ? tabela(M.duas, s.tau) : 0; pE.k += (quer - pE.k) * Math.min(1, dt * 26 || 1); if (pE.k > .01){
      const lam = tmpD.copy(G0).applyQuaternion(Q[iS]); punhoP.copy(X[iS]).addScaledVector(lam, -.096);
      for (let i = 0; i < 2; i++){ f.copy(FE0).applyQuaternion(Q[IX.antebracoE]); w.copy(f); maoNoCabo(ME, pE, w, lam, q2); a.set(-.038, -.099, .006).applyQuaternion(q2); c.copy(punhoP).sub(a); polo.set(.75, -.65, -.25).applyQuaternion(Q[IX.peito]); braco2('E', punhoP.clone().sub(a), polo, 1 * pE.k); }
      f.copy(FE0).applyQuaternion(Q[IX.antebracoE]); w.copy(f); maoNoCabo(ME, pE, w, lam, q2); Q[IX.maoE].multiplyQuaternions(Q[IX.antebracoE], rig.ossos[IX.maoE].quaternion); q1.copy(Q[IX.maoE]).slerp(q2, pE.k); giraLocal(IX.maoE, q1); } else { f.copy(FE0).applyQuaternion(Q[IX.antebracoE]); pE.N.set(-1, 0, 0).applyQuaternion(Q[IX.antebracoE]); }
  }
  /* ---------- asas e rosto ---------- */
  let tem = 0, chao = -9; const aura = {f:{value:.3}, t:{value:0}, o:null};
  const mola1 = (k, c) => ({x:0, v:0, k, c}), passoM = (m, alvo, dt) => { const h = dt / 3; for (let i = 0; i < 3; i++){ m.v += ((alvo - m.x) * m.k - m.v * m.c) * h; m.x += m.v * h; } return m.x; };
  const AS = {}; for (const l of ['E', 'D']) AS[l] = {ab:mola1(70, 12), arm:mola1(90, 13), y:mola1(60, 11), p:[0, 1, 2, 3, 4, 5, 6, 7].map(i => mola1(80 - i * 6, 10.5 - i * .5))};
  const FOLHA = [[-.60, 1.02], [-.50, .74], [-.42, .48], [-.36, .26], [-.31, .10], [-.62, .46], [-.46, .16], [-.32, -.04]]; let abre = 0, aberto = 0;
  function asas(s, dt){
    const st = s.estado, v = lim(s.vel || 0, 0, 1), t = s.tempo || 0, P = s.alvos && s.alvos.asaE1, extra = P ? -P[2] * 1.5 : 0; let q = .06 + .20 * lim(s.guarda || 0, 0, 1);
    if (st === 'livre') q = Math.max(q, .10 + .52 * sua(.3, .9, v)); if (st === 'golpe') q = .30 + Math.max(0, extra); if (st === 'esq') q = .12; if (st === 'hab') q = .85; if (st === 'esp') q = .55 + Math.max(-.4, extra); if (st === 'vitoria') q = 1; if (st === 'derrota') q = -.15;
    if (s.corpo && s.corpo.y - (s.corpo.chao ?? s.corpo.y) > .25) q = Math.max(q, .95); if (tem < 2.2 && st === 'livre') q = Math.max(q, 1 * (1 - sua(1.3, 2.2, tem)));   /* entra em cena de asas abertas */
    abre = q; aberto = q; aura.f.value += ((st === 'esp' ? 1.25 : st === 'hab' || st === 'vitoria' ? .85 : st === 'golpe' ? .50 : st === 'derrota' ? .1 : .30) - aura.f.value) * Math.min(1, dt * 5); aura.t.value = tem % 600; if (aura.o){ aura.o.position.y = chao > -8 ? chao : 0; aura.o.visible = !(typeof S === 'object' && S.settings && S.settings.fxReduz); } const bat = st === 'livre' ? .035 * Math.sin(t * 1.4) + v * .06 * Math.sin(rig.fase * 2) : 0, tras = sua(.3, .9, v) * (st === 'livre' ? 1 : 0) * .55 + (st === 'esq' ? .7 : 0);
    for (const l of ['E', 'D']){ const g = l === 'E' ? 1 : -1, A = AS[l], x = passoM(A.ab, q, dt) + bat; rig.eu.set(0, g * (.10 + .26 * Math.max(0, 1 - x * 1.6) + passoM(A.y, tras, dt) * .8), g * (-.36 + .58 * x)); por['asa' + l + '1'].quaternion.setFromEuler(rig.eu); rig.eu.set(0, g * A.y.x * .35, g * (-.10 + .20 * x)); por['asa' + l + '2'].quaternion.setFromEuler(rig.eu);
      for (let i = 0; i < 8; i++){ const F = FOLHA[i], z = passoM(A.p[i], F[0] + (F[1] - F[0]) * q + bat * (1 + i * .3), dt); rig.eu.set(-.04 * i * (1 - q), g * (.05 * (i % 5) - .02 + .16 * (1 - q)), g * z); por['pena' + l + (i + 1)].quaternion.setFromEuler(rig.eu); } }
  }
  let pisca = 2.2, brasa = [2, .5, .6, .8]; const ang = QT();
  function rosto(s, dt){
    pisca -= dt; if (pisca < -.16) pisca = 2.4 + ((s.tempo || 0) * 7.3 % 3.1); const p = pisca < 0 ? Math.sin(Math.min(1, -pisca / .15) * Math.PI) : 0, cerra = s.estado === 'golpe' || s.estado === 'esp' ? .20 : s.estado === 'derrota' ? .5 : .11; por.palpebra.quaternion.setFromEuler(rig.eu.set(Math.max(p * .60, cerra), 0, 0));
    const at = s.estado === 'golpe' ? sua(.35, .95, s.tau ?? s.k * 2 ?? 1) * (1 - sua(1.35, 1.9, s.tau ?? 1)) : s.estado === 'esp' || s.estado === 'hab' ? 1 : 0, alvo = [1.15 + 1.5 * at, .55 + 2.9 * at + (s.estado === 'esp' ? 1 : 0), .55 + 1.9 * lim(aberto - .25, 0, 1), .75 + .6 * at]; for (let i = 0; i < 4; i++) brasa[i] += (alvo[i] - brasa[i]) * Math.min(1, dt * 14 || 1); U.uBrasa.value.fromArray(brasa);
    /* dedos da mão esquerda: fechados no golpe e na corrida, meio soltos parado, garra aberta na magia */
    const v = lim(s.vel || 0, 0, 1), fe = Math.max(pE.k, s.estado === 'hab' || s.estado === 'esp' && !(pE.k > .2) ? -.25 : s.estado === 'golpe' ? .55 : .10 + .45 * v + .25 * lim(s.guarda || 0, 0, 1)); rosto.f = (rosto.f ?? fe) + (fe - (rosto.f ?? fe)) * Math.min(1, dt * 14 || 1); const x = rosto.f;
    por.dedosE1.quaternion.setFromEuler(rig.eu.set(0, 0, -1.02 * x)); por.dedosE2.quaternion.setFromEuler(rig.eu.set(0, 0, -1.35 * x)); por.polegarE.quaternion.setFromEuler(rig.eu.set(0, .55 * x, -.55 * x));
  }
  /* ---------- espaço: leva pontos do quadro anterior para o de agora, guardando a inércia do mundo ---------- */
  const E = .82; let ant = null; const inerc = {x:0, z:0, g:0, y:0, vale:false}; let vento = 0;
  function corpoAndou(s, dt){
    const c = s.corpo; inerc.vale = false; tem += dt; chao = -9; if (!c) { ant = null; return; } if (c.chao != null) chao = (c.chao - c.y) / E + .012;
    if (ant && dt > 0){ const dx = c.x - ant.x, dz = c.z - ant.z, dy = c.y - ant.y; let dg = c.giro - ant.giro; dg = Math.atan2(Math.sin(dg), Math.cos(dg)); if (Math.hypot(dx, dz) < 1.1 && Math.abs(dy) < 1){ const cs = Math.cos(c.giro), sn = Math.sin(c.giro); inerc.x = (dx * cs - dz * sn) / E; inerc.z = (dx * sn + dz * cs) / E; inerc.y = dy / E; inerc.g = dg; inerc.vale = true; } }
    ant = {x:c.x, y:c.y, z:c.z, giro:c.giro};
  }
  const arrasta = (P, i, k, ky) => { if (!inerc.vale) return; const x = P[i], z = P[i + 2], g = -inerc.g * k, c = Math.cos(g), s = Math.sin(g); P[i] = x * c + z * s - inerc.x * k; P[i + 2] = -x * s + z * c - inerc.z * k; P[i + 1] -= inerc.y * ky; };
  /* cápsulas do corpo: [x1,y1,z1,x2,y2,z2,raio] */
  const CAPS = new Float32Array(7 * 6); let nC = 0; const cap = (i, j, r, ext = 0) => { const o = nC++ * 7, A = X[i], B = X[j]; CAPS[o] = A.x; CAPS[o + 1] = A.y; CAPS[o + 2] = A.z; CAPS[o + 3] = B.x + (B.x - A.x) * ext; CAPS[o + 4] = B.y + (B.y - A.y) * ext; CAPS[o + 5] = B.z + (B.z - A.z) * ext; CAPS[o + 6] = r; };
  function fora(P, i, de, ate, mais){ for (let k = de; k < ate; k++){ const o = k * 7, ax = CAPS[o], ay = CAPS[o + 1], az = CAPS[o + 2], bx = CAPS[o + 3] - ax, by = CAPS[o + 4] - ay, bz = CAPS[o + 5] - az, px = P[i] - ax, py = P[i + 1] - ay, pz = P[i + 2] - az, u = lim((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1), x = px - bx * u, y = py - by * u, z = pz - bz * u, r = CAPS[o + 6] + mais, q = x * x + y * y + z * z; if (q < r * r && q > 1e-8){ const l = Math.sqrt(q), m = (r - l) / l; P[i] += x * m; P[i + 1] += y * m; P[i + 2] += z * m; } } if (P[i + 1] < chao) P[i + 1] = chao; }
  /* ---------- cabelo ---------- */
  const CAD = Object.entries(D.cab).map(([nome, pts], j) => { const r = pts.map(p => V3(...p)), P = new Float32Array(pts.length * 3); r.forEach((p, i) => p.toArray(P, i * 3)); return {nome, r, P, A:P.slice(), l:r.slice(1).map((p, i) => p.distanceTo(r[i])), o:r.slice(1).map((_, i) => IX[nome + '_' + (i + 1)]), d0:r.slice(1).map((p, i) => p.clone().sub(r[i]).normalize()), frente:!nome.startsWith('cbT'), j}; });
  const REST = {cab:POS0[IX.cabeca], pei:POS0[IX.peito], rai:POS0[IX.raiz]}, leva = (v, o, i, out) => out.copy(v).sub(o).applyQuaternion(Q[i]).add(X[i]);
  function cabelo(s, dt){
    const C = HADES_NOVO.cabelo, iC = IX.cabeca, iP = IX.peito, passos = dt > 0 ? Math.min(3, Math.ceil(dt / .017)) : 0, h = passos ? dt / passos : 0, vv = s.corpo && dt > 0 ? Math.hypot(inerc.x, inerc.z) / dt : 0;
    for (const K of CAD){ const P = K.P, A = K.A, m = K.r.length, novo = !K.ok; K.ok = true;
      const alvo = i => { leva(K.r[i], REST.cab, iC, a); leva(K.r[i], REST.pei, iP, b); return a.lerp(b, lim((i - .4) / (m - 1), 0, 1) * (K.frente ? .96 : .85)); };
      for (let i = 0; i < m; i++){ if (novo || !passos){ alvo(i).toArray(P, i * 3); A.set(P.subarray(i * 3, i * 3 + 3), i * 3); } else if (i){ const g = .80 * i / (m - 1); arrasta(P, i * 3, g, g * .7); arrasta(A, i * 3, g, g * .7); } }
      for (let q = 0; q < passos; q++){ alvo(0).toArray(P, 0);
        for (let i = 1; i < m; i++){ const o = i * 3, u = i / (m - 1), pu = (C.puxa * (1 - u) * (1 - u) + C.solta) * (K.frente ? 2.2 : 1); alvo(i); const vt = Math.sin(tem * 1.9 + K.j * 1.3 - i * .8) * .55 + Math.sin(tem * 3.1 + K.j * 2.1 - i) * .25;
          for (let k = 0; k < 3; k++){ const x = P[o + k], vel = (x - A[o + k]) * Math.exp(-h * 3.2); A[o + k] = x; P[o + k] = x + vel + (pu * (k === 0 ? a.x - x : k === 1 ? a.y - x : a.z - x) + (k === 1 ? -C.g * .35 : k === 0 ? vt * C.ar : vt * C.ar * .5 - vv * .10)) * h * h * (k === 1 ? 1 : 1); }
          { const te = P[1] + (K.frente ? -.30 : .10) * u; if (P[o + 1] > te) P[o + 1] += (te - P[o + 1]) * .5; }   /* não arrepia para cima */
          fora(P, o, 0, 2, K.frente ? .012 : .055); if (K.frente){ const zf = .150 + .02 * u; leva(c.set(K.r[i].x, K.r[i].y, zf), REST.pei, iP, b); if (P[o + 2] < b.z) P[o + 2] = b.z; if (i < 3){ const g = K.r[0].x > 0 ? 1 : -1, X0 = X[iC]; c.set(g, 0, 0).applyQuaternion(Q[iC]); const d = (P[o] - X0.x) * c.x + (P[o + 1] - X0.y) * c.y + (P[o + 2] - X0.z) * c.z; if (d < .104){ P[o] += c.x * (.104 - d); P[o + 1] += c.y * (.104 - d); P[o + 2] += c.z * (.104 - d); } } } }   /* não cruza o rosto */
        for (let i = 1; i < m; i++){ const o = i * 3, x = P[o] - P[o - 3], y = P[o + 1] - P[o - 2], z = P[o + 2] - P[o - 1], l = Math.hypot(x, y, z) || 1, k = K.l[i - 1] / l; P[o] = P[o - 3] + x * k; P[o + 1] = P[o - 2] + y * k; P[o + 2] = P[o - 1] + z * k; } }
      /* cordão → ossos: cada um gira o mínimo a partir da cabeça */
      let pai = Q[iC]; for (let i = 0; i < K.o.length; i++){ const o = i * 3; a.copy(K.d0[i]).applyQuaternion(pai); b.set(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]).normalize(); q1.setFromUnitVectors(a, b); const B = rig.ossos[K.o[i]], z = Q[K.o[i]]; z.multiplyQuaternions(q1, pai); B.quaternion.copy(pai).invert().multiply(z); pai = z; } }
    for (const [l, g] of [['E', 1], ['D', -1]]){ const F = franja[l], ax = lim(-inerc.z / Math.max(dt, .008), -9, 9), al = lim(-inerc.x / Math.max(dt, .008), -9, 9) + inerc.g / Math.max(dt, .008) * .25; rig.eu.set(passoM(F.x, inerc.vale ? -ax * .035 : 0, dt) + .02 * Math.sin(tem * 2.3 + g), 0, passoM(F.z, (inerc.vale ? al * .03 : 0) + .02 * Math.sin(tem * 1.7 + g * 2), dt)); rig.eu.x = lim(rig.eu.x, -.10, .45); rig.eu.z = lim(rig.eu.z, -.3, .3); por['franja' + l].quaternion.setFromEuler(rig.eu); }
  }
  const franja = {E:{x:mola1(120, 11), z:mola1(120, 11)}, D:{x:mola1(105, 10), z:mola1(105, 10)}};
  /* ---------- panos ---------- */
  const RD = D.R, PN = [], rad = Math.PI / 180, PT = D.porte, no = p => [p[0] * PT.geral * 1.06, (p[1] + PT.perna) * PT.geral, p[2] * PT.geral * 1.07];   /* mesmo porte do corpo (tools/hades/porte.py) */
  const cinto = (g, y, r) => { const s = Math.sin(g * rad), c = Math.cos(g * rad); return [(.146 + r) * Math.sign(s) * Math.abs(s) ** .85, y, (c > 0 ? .105 + r : .115 + r) * Math.sign(c) * Math.abs(c) ** .85]; };
  function novoPano(N, M, ponto, o){ const P = new Float32Array(N * M * 3), L = []; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) P.set(no(ponto(i / (N - 1) * 2 - 1, j / (M - 1))), (j * N + i) * 3);
    const dist = (x, y) => Math.hypot(P[x * 3] - P[y * 3], P[x * 3 + 1] - P[y * 3 + 1], P[x * 3 + 2] - P[y * 3 + 2]), liga = (x, y, k) => L.push([x * 3, y * 3, dist(x, y), k]);
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++){ const k = j * N + i; if (j) liga(k - N, k, 1); if (i) liga(k - 1, k, .7); if (i && j){ liga(k - N - 1, k, .35); liga(k - N, k - 1, .35); } if (j > 1) liga(k - 2 * N, k, .55); if (i > 1) liga(k - 2, k, .3); }
    const p = Object.assign({N, M, R:P.slice(), P, A:P.slice(), L, faces:[]}, o); PN.push(p); return p; }
  /* manto: nasce sob as ombreiras, cai pelas costas e abre em duas caudas: as pernas aparecem de costas (pedido do dono) */
  const manto = novoPano(11, 11, (u, v) => { const k = v ** .85, q = Math.abs(u); return [u * (.270 + .42 * k), 1.640 - .03 * q * q - 1.355 * v, -.175 + .150 * q ** 2.6 - (.26 - .20 * q ** 2) * k]; }, {osso:[IX.peito, IX.raiz], o:[REST.pei, REST.rai], puxa:[90, 7.5], de:0, ate:6, folga:.020, arr:.60, sobe:.30, atras:.05, largo:1});
  /* saia: do cinto aos joelhos, aberta na frente */
  const saia = novoPano(15, 7, (u, v) => { const g = 180 + u * 146, q = Math.abs(u), y = 1.088 - (.47 - .13 * q ** 3) * v, r = .018 + .125 * v ** .9 * (1 - .25 * q ** 4); return cinto(g, y, r); }, {osso:[IX.raiz, IX.raiz], o:[REST.rai, REST.rai], puxa:[90, 5.5], de:2, ate:6, folga:.014, arr:.70, sobe:.4});
  const faixa = novoPano(3, 9, (u, v) => [u * (.050 + .018 * v), 1.078 - .84 * v, .152 + .045 * v ** .7], {osso:[IX.raiz, IX.raiz], o:[REST.rai, REST.rai], puxa:[90, 16], de:2, ate:6, folga:.030, arr:.30, sobe:.12});
  const fitas = [1, -1].map(g => novoPano(2, 6, (u, v) => { const p = cinto(40 * g, 1.075 - .47 * v, .052 + .035 * v); p[0] += u * .017; return p; }, {osso:[IX.raiz, IX.raiz], o:[REST.rai, REST.rai], puxa:[90, 14], de:2, ate:6, folga:.040, arr:.32, sobe:.12}));
  /* malha fina: cada face desenha um trecho do pano, com pregas que crescem até a barra */
  const ret = (r, u, v) => [r[0] + u * r[2], r[1] + v * r[3]]; let nv = 0, ni = 0;
  const face = (p, nu, nvv, fo, de, o = {}) => { const F = Object.assign({p, nu, nv:nvv, de0:nv, fora:RD[fo], dentro:RD[de], u0:0, u1:1, v1:1, sobe:0, prega:() => 0, barra:() => 0}, o); nv += (nu + 1) * (nvv + 1); ni += nu * nvv * 6; p.faces.push(F); return F; };
  face(manto, 38, 16, 'manto_fora', 'manto_dentro', {prega:(u, v) => (.006 + .036 * v ** 1.3) * (Math.cos(u * 6.2832 * 6.5 + 1.1 * Math.sin(u * 9)) + .35 * Math.cos(u * 6.2832 * 13 + 2)), barra:u => { const q = Math.abs(2 * u - 1); const i = Math.floor(u * 11), f = u * 11 - i, r = Math.abs(Math.sin(i * 12.99 + 4.1) * 43758.5) % 1; return .46 * (1 - sua(.02, .34, q)) + .10 * sua(.80, 1, q) + (.03 + .11 * r) * Math.abs(2 * f - 1) ** .8 + .03 * Math.abs(((u * 26) % 1) * 2 - 1); }});
  face(saia, 34, 9, 'saia', 'saia_dentro', {prega:(u, v) => (.003 + .015 * v) * Math.cos(u * 6.2832 * 11 + Math.sin(u * 13)), barra:u => .06 * Math.cos(u * 6.2832 * 5.5)});
  face(faixa, 4, 14, 'tabv', 'saia_dentro', {prega:(u, v) => .008 * v * Math.cos(u * 9.4 + 1)}); face(faixa, 4, 11, 'tab', 'escuro', {u0:.17, u1:.83, v1:.80, sobe:.010, ponta:.055}); for (const p of fitas) face(p, 2, 6, 'fita', 'saia_dentro', {ponta:.02});
  const G = new T.BufferGeometry(), gp = new Float32Array(nv * 3), gn = new Float32Array(nv * 3), gu = new Float32Array(nv * 2), gd = new Float32Array(nv * 2), gx = new Float32Array(nv * 2), id = new Uint16Array(ni); let ii = 0;
  const pesoCR = (N, x) => { const t = lim(x, 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(t)), f = t - i, f2 = f * f, f3 = f2 * f, W = [-.5 * f3 + f2 - .5 * f, 1.5 * f3 - 2.5 * f2 + 1, -1.5 * f3 + 2 * f2 + .5 * f, .5 * f3 - .5 * f2], I = [i - 1, i, i + 1, i + 2], o = new Float32Array(N); W.forEach((w, k) => { const j = I[k]; if (j < 0){ o[0] += 2 * w; o[1] -= w; } else if (j > N - 1){ o[N - 1] += 2 * w; o[N - 2] -= w; } else o[j] += w; }); const r = []; o.forEach((w, j) => { if (w) r.push(j, w); }); return r; };
  for (const p of PN) for (const F of p.faces){ F.cu = []; F.cv = []; F.pg = new Float32Array((F.nu + 1) * (F.nv + 1)); for (let i = 0; i <= F.nu; i++) F.cu.push(pesoCR(p.N, F.u0 + (F.u1 - F.u0) * i / F.nu));
    for (let j = 0; j <= F.nv; j++){ F.cv.push(null); for (let i = 0; i <= F.nu; i++){ const u = i / F.nu, v = j / F.nv, k = F.de0 + j * (F.nu + 1) + i; F.pg[j * (F.nu + 1) + i] = F.prega(u, v); gu.set(ret(F.fora, u, v), k * 2); gd.set(ret(F.dentro, u, v), k * 2); { const pg = F.pg[j * (F.nu + 1) + i], mx = p === manto ? .042 : p === saia ? .018 : .03, fundo = sua(-mx, mx * .8, pg) * .55 + .45; gx[k * 2] = (p === manto ? .55 + .45 * sua(0, .25, v) : p === saia ? .45 + .5 * sua(0, .5, v) : .9) * (p === manto || p === saia ? fundo : 1); }
      if (i < F.nu && j < F.nv){ const A = k, B = k + 1, C = k + F.nu + 1, Z = C + 1; id.set(p === manto || p === saia ? [A, B, C, B, Z, C] : [A, C, B, B, C, Z], ii); ii += 6; } } }
    F.vv = []; for (let j = 0; j <= F.nv; j++) for (let i = 0; i <= F.nu; i++){ const u = i / F.nu, v = j / F.nv; let x = v * F.v1; if (F.barra) x -= F.barra(u) * v * v; if (F.ponta) x -= F.ponta * Math.abs(2 * u - 1) * v * v; F.vv.push(pesoCR(p.M, x)); } }
  G.setAttribute('position', new T.BufferAttribute(gp, 3).setUsage(T.DynamicDrawUsage)); G.setAttribute('normal', new T.BufferAttribute(gn, 3).setUsage(T.DynamicDrawUsage)); G.setAttribute('uv', new T.BufferAttribute(gu, 2)); G.setAttribute('uvDentro', new T.BufferAttribute(gd, 2)); G.setAttribute('extra', new T.BufferAttribute(gx, 2)); G.setIndex(new T.BufferAttribute(id, 1)); G.boundingSphere = new T.Sphere(V3(0, 1, 0), 3); G.userData.sombra = [ni, 0]; G.userData.sombra = null;
  function alvoPano(p, k, v){ const i = k * 3; a.fromArray(p.R, i); leva(a, p.o[0], p.osso[0], b); if (p.osso[0] !== p.osso[1]){ leva(a, p.o[1], p.osso[1], c); b.lerp(c, sua(.15, .75, v)); } return b; }
  function panos(s, dt){
    nC = 0; const cr = HADES_NOVO.corpo; cap(IX.raiz, IX.peito, cr.tronco, .25); cap(IX.raiz, IX.coluna, cr.tronco); cap(IX.coxaE, IX.canelaE, cr.coxa); cap(IX.canelaE, IX.peE, cr.canela, .1); cap(IX.coxaD, IX.canelaD, cr.coxa); cap(IX.canelaD, IX.peD, cr.canela, .1);
    const C = HADES_NOVO.pano, passos = dt > 0 ? Math.min(3, Math.ceil(dt / C.passo)) : 0, h = passos ? dt / passos : 0, vz = dt > 0 && inerc.vale ? inerc.z / dt : 0;
    for (const p of PN){ const {N, M, P, A, L} = p, novo = !p.ok || !passos; p.ok = true;
      for (let k = 0; k < N * M; k++){ const j = k / N | 0, v = j / (M - 1); if (!novo && !(Math.abs(P[k * 3]) + Math.abs(P[k * 3 + 1]) + Math.abs(P[k * 3 + 2]) < 9)){ alvoPano(p, k, v).toArray(P, k * 3); A.set(P.subarray(k * 3, k * 3 + 3), k * 3); } if (novo){ alvoPano(p, k, v).toArray(P, k * 3); A.set(P.subarray(k * 3, k * 3 + 3), k * 3); if (j) fora(P, k * 3, p.de, p.ate, p.folga); } else if (j){ const g = p.arr * sua(0, .55, v); arrasta(P, k * 3, g, g * p.sobe); arrasta(A, k * 3, g, g * p.sobe); } }
      if (novo && passos) for (let k = 0; k < A.length; k++) A[k] = P[k];
      for (let q = 0; q < passos; q++){
        for (let k = 0; k < N * M; k++){ const j = k / N | 0, i = k % N, o = k * 3, v = j / (M - 1); alvoPano(p, k, v); if (!j){ b.toArray(P, o); continue; } const pb = p.largo && s.estado !== 'livre' ? 24 : p.puxa[1], pu = pb + (p.puxa[0] - pb) * (1 - v) ** 5, u = i / (N - 1) * 2 - 1, on = Math.sin(tem * 1.6 + u * 2.4 - v * 3) * .7 + Math.sin(tem * 2.7 - u * 3.1 - v * 4) * .4, fr = Math.exp(-h * 2.6);
          const vx = (P[o] - A[o]) * fr, vy = (P[o + 1] - A[o + 1]) * fr, vzz = (P[o + 2] - A[o + 2]) * fr; A[o] = P[o]; A[o + 1] = P[o + 1]; A[o + 2] = P[o + 2]; const hh = h * h;
          P[o] += vx + (pu * (b.x - P[o]) + on * C.ar * .8 * v) * hh; P[o + 1] += vy + (pu * .8 * (b.y - P[o + 1]) - C.g * (p.largo ? .55 : .45) + Math.abs(vz) * .35 * v) * hh; P[o + 2] += vzz + (pu * (b.z - P[o + 2]) + on * C.ar * v - Math.max(0, vz) * .30 * v) * hh; }
        for (let r = 0; r < C.voltas; r++) for (const l of L){ const x = l[0], y = l[1], dx = P[y] - P[x], dy = P[y + 1] - P[x + 1], dz = P[y + 2] - P[x + 2], D2 = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, m = (D2 - l[2]) / D2 * l[3] * (l[3] < .5 && D2 < l[2] ? .4 : 1), px = x < N * 3 ? 0 : y < N * 3 ? 0 : .5, py = 1 - px; if (y < N * 3) continue; P[x] += dx * m * px; P[x + 1] += dy * m * px; P[x + 2] += dz * m * px; P[y] -= dx * m * py; P[y + 1] -= dy * m * py; P[y + 2] -= dz * m * py; }
        for (let k = N; k < N * M; k++) fora(P, k * 3, p.de, p.ate, p.folga);
        if (p.atras != null){ const o = X[IX.peito]; c.set(0, 0, 1).applyQuaternion(Q[IX.peito]); w.set(0, 1, 0).applyQuaternion(Q[IX.peito]);   /* o manto fica atrás do peito e não passa por cima da cabeça */
          for (let k = N; k < N * M; k++){ const i = k * 3, u = Math.abs((k % N) / (N - 1) * 2 - 1), x = P[i] - o.x, y = P[i + 1] - o.y, z = P[i + 2] - o.z, d = x * c.x + y * c.y + z * c.z, al = p.atras + .10 * u - .10, up = x * w.x + y * w.y + z * w.z, te = .50; if (d > al){ const m = d - al; P[i] -= c.x * m; P[i + 1] -= c.y * m; P[i + 2] -= c.z * m; } if (up > te){ const m = (up - te) * .3; P[i] -= w.x * m; P[i + 1] -= w.y * m; P[i + 2] -= w.z * m; } } } }
      desenha(p); }
    G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true;
  }
  function desenha(p){
    const {N, P} = p;
    for (const F of p.faces){ const w = F.nu + 1, H = F.nv + 1, o = F.de0;
      for (let j = 0; j < H; j++) for (let i = 0; i < w; i++){ const U1 = F.cu[i], V1 = F.vv[j * w + i]; let x = 0, y = 0, z = 0; for (let r = 0; r < V1.length; r += 2){ const l = V1[r] * N, q = V1[r + 1]; for (let e = 0; e < U1.length; e += 2){ const k = (l + U1[e]) * 3, m = q * U1[e + 1]; x += P[k] * m; y += P[k + 1] * m; z += P[k + 2] * m; } } const k = (o + j * w + i) * 3; gp[k] = x; gp[k + 1] = y; gp[k + 2] = z; }
      normais(F, w, H, o); for (let k = 0; k < w * H; k++){ const m = F.pg[k] + F.sobe, q = (o + k) * 3; gp[q] += gn[q] * m; gp[q + 1] += gn[q + 1] * m; gp[q + 2] += gn[q + 2] * m; } normais(F, w, H, o); }
  }
  function normais(F, w, H, o){ const s = F.p === manto || F.p === saia ? 1 : -1; for (let j = 0; j < H; j++) for (let i = 0; i < w; i++){ const k = o + j * w + i, l = (i ? k - 1 : k) * 3, r = (i < w - 1 ? k + 1 : k) * 3, t = (j ? k - w : k) * 3, m = (j < H - 1 ? k + w : k) * 3, ax = gp[r] - gp[l], ay = gp[r + 1] - gp[l + 1], az = gp[r + 2] - gp[l + 2], bx = gp[m] - gp[t], by = gp[m + 1] - gp[t + 1], bz = gp[m + 2] - gp[t + 2]; let x = (ay * bz - az * by) * s, y = (az * bx - ax * bz) * s, z = (ax * by - ay * bx) * s; const q = Math.hypot(x, y, z) || 1; gn[k * 3] = x / q; gn[k * 3 + 1] = y / q; gn[k * 3 + 2] = z / q; } }
  /* ---------- jeito próprio: somado aos alvos da pose ---------- */
  /* sola no chão em qualquer estado: não afunda; no ar, fica livre */
  const SOLA = [[0, -.092, .235], [0, -.092, -.062]]; let solo = 0;
  function pisa(s, dt){
    const co = s.corpo; if (!co || co.chao == null || s.estado === 'livre'){ solo *= Math.exp(-dt * 14); if (Math.abs(solo) > .001){ por.raiz.position.y += solo; } return; }
    cine(); let y = 9; for (const l of ['E', 'D']) for (const p of SOLA){ a.fromArray(p).applyQuaternion(Q[IX['pe' + l]]).add(X[IX['pe' + l]]); y = Math.min(y, a.y); }
    por.raiz.position.y += solto.salto; y += solto.salto; const alt = co.y - co.chao + solto.salto * E, falta = .010 - (y + (co.y - co.chao) / E); const alvo = falta > 0 ? falta : alt < .02 ? falta : 0; solo += (alvo - solo) * (alvo > solo ? 1 - Math.exp(-dt * 60) : 1 - Math.exp(-dt * 16)); if (alvo > solo + .03) solo = alvo - .03; por.raiz.position.y += solo;
  }
  /* fora da Ascensão (História, ficha) ninguém manda coreografia: a pose sai daqui, com o contato no mesmo instante de sempre.
     O giro e o salto acontecem dentro do esqueleto, porque lá o grupo não gira nem pula */
  const solto = {gira:0, salto:0, n:0, t:9, i:0};
  /* as molas atrasam o corpo e a lâmina uns 30 ms: o alvo é lido adiante, para a lâmina passar pelo corpo do inimigo no instante do acerto */
  const ADIANTE = .032;
  function adianta(s){
    const t = s.t || 0, u = s.tau, g = s.estado === 'golpe', dur = g && s.k > .01 ? t / s.k : 0; if (!(u > .02)) return u || 0; let imp, resto;
    if (u < 1){ imp = t / u; resto = dur ? dur - imp : .4; } else { if (!dur || u > 1.97) return Math.min(2, u + .06); imp = (t - (u - 1) * dur) / (2 - u); resto = dur - imp; }
    const x = t + ADIANTE; return x < imp ? x / imp : Math.min(2, 1 + (x - imp) / Math.max(.05, resto));
  }
  function prepara(s){ sintetiza(s); if (s.coreo && s.tau != null) s.tau = adianta(s); }
  function sintetiza(s){
    solto.gira = solto.salto = 0; const e = s.estado; if (s.coreo || s.giroSaida || typeof coreoDe !== 'function' || !(e === 'golpe' || e === 'esp' || e === 'hab')){ if (e !== 'golpe') solto.t = 9; return; }
    const t = s.t || 0; let i = 0; if (e === 'golpe'){ if (t < solto.t){ solto.i = (s.combo || 0) >= 2 ? 4 : solto.n++ % 4; } solto.t = t; i = solto.i; }
    const M = coreoDe('hades', e, i); if (!M) return; const imp = e === 'golpe' ? .48 : e === 'esp' ? 1.02 : .30, k = e === 'golpe' ? s.k || 0 : t, fim = e === 'golpe' ? 1 : e === 'esp' ? 1.32 : .95; s.coreo = M; s.tau = k < imp ? k / imp : 1 + Math.min(1, (k - imp) / (fim - imp)); const u = Math.min(1, s.tau);
    const G = typeof A3D_KITS_HEROI === 'object' && A3D_KITS_HEROI.hades && A3D_KITS_HEROI.hades.golpes[i] || {}; if (e === 'golpe'){ if (i === 2) solto.gira = Math.PI * 2 * u * u * (3 - 2 * u); const v = lim((u - .1) / .9, 0, 1); solto.salto = s.tau < 1 ? 4 * v * (1 - v) * (G.salto || [0, 0, 0, .85, .55][i]) * .75 : 0; } if (e === 'esp') solto.salto = .5 * sua(.22, .62, s.tau) * (1 - lim((s.tau - .86) / .14, 0, 1) ** 2);
    solto.salto /= E; if (s.corpo && s.corpo.chao == null && Math.abs(s.corpo.y) < 2) s.corpo.chao = 0;
  }
  const est = {freia:0, vAnt:0, lz:mola1(120, 22), lx:mola1(120, 22)};
  function estilo(add, s, t, v){
    if (s.estado === 'esq'){ const k = Math.sin(Math.PI * Math.min(1, (s.t || 0) / .32)); add('coluna', .22 * k); add('cabeca', -.30 * k); add('coxaE', -.35 * k); add('canelaE', .45 * k); add('coxaD', .75 * k); add('canelaD', .30 * k); add('bracoD', .55 * k, 0, -.30 * k); add('bracoE', .55 * k, 0, .40 * k); add('antebracoE', -.35 * k); }   /* passo de sombra */
    if (s.estado !== 'livre') return; const cor = sua(.35, .85, v), gd = lim(s.guarda || 0, 0, 1) * (1 - v), cal = (1 - v) * (1 - gd), f = est.freia, c = Math.sin(rig.fase);
    /* corrida baixa: tronco à frente, braço da espada para trás e para fora, passada comprida */
    add('raiz', .10 * cor); add('coluna', .26 * cor); add('peito', .10 * cor); add('cabeca', -.38 * cor); add('coxaE', -.16 * cor); add('coxaD', -.16 * cor); add('canelaE', .26 * cor); add('canelaD', .26 * cor);
    add('ombroD', 0, .22 * cor, 0); add('bracoD', .82 * cor, 0, -.42 * cor); add('antebracoD', -.12 * cor); add('bracoE', .10 * cor, 0, .16 * cor); add('peito', 0, -.12 * cor, 0);
    /* parado: porte de rei, espada um pouco afastada, mão livre solta */
    add('coluna', -.06 * cal); add('peito', -.05 * cal); add('cabeca', .13 * cal, .05 * cal); add('bracoD', -.10 * cal, 0, -.02 * cal); add('antebracoD', -.24 * cal); add('bracoE', .05 * cal, 0, -.02 * cal); add('antebracoE', -.20 * cal);
    /* guarda: base larga, espada à frente, mão esquerda como garra */
    add('bracoD', -.10 * gd, 0, .06 * gd); add('antebracoD', -.55 * gd); add('coxaE', -.16 * gd, 0, .06 * gd); add('coxaD', .10 * gd, 0, -.10 * gd); add('canelaE', .20 * gd); add('canelaD', .26 * gd); add('peito', 0, -.16 * gd); add('cabeca', 0, .12 * gd); add('bracoE', .22 * gd, 0, .10 * gd); add('antebracoE', -.35 * gd);
    /* freada: o corpo passa do ponto, o pé da frente trava e desliza */
    if (f > .01){ add('raiz', -.04 * f, -.34 * f); add('coluna', -.06 * f, .12 * f); add('cabeca', .16 * f, .22 * f); add('coxaE', -.52 * f); add('canelaE', .10 * f); add('coxaD', .02 * f); add('canelaD', .74 * f); add('bracoD', -.10 * f, 0, -.40 * f); add('bracoE', -.25 * f, 0, .60 * f); }
  }
  function passo(s, dt){
    dt = Math.max(0, dt || 0); const v = lim(s.vel || 0, 0, 1); corpoAndou(s, dt);
    if (dt > 0){ est.freia = Math.max(0, est.freia - dt * 3.1); if (s.estado !== 'livre') est.freia = 0; else if (est.vAnt > .72 && v < .30) est.freia = 1; est.vAnt = Math.max(v, est.vAnt - dt * 5);
      /* peso: o corpo sai depois e chega deslizando */
      const vx = inerc.vale ? inerc.x / dt : 0, vz = inerc.vale ? inerc.z / dt : 0, k = s.estado === 'livre' ? .042 : 0; passoM(est.lz, lim(-vz * k, -.30, .30), dt); passoM(est.lx, lim(-vx * k, -.2, .2), dt); por.raiz.position.x = POS0[0].x + est.lx.x; por.raiz.position.z = POS0[0].z + est.lz.x; }
    if (solto.gira) por.raiz.quaternion.premultiply(q1.setFromAxisAngle(a.set(0, 1, 0), solto.gira)); pisa(s, dt); asas(s, dt); rosto(s, dt); cine(); punho(s, dt); cine(); cabelo(s, dt); panos(s, dt);
  }
  return {aura, panos:{geo:G}, prepara, passo, estilo, punho, X, Q, IX, cine, est, PN};
}
