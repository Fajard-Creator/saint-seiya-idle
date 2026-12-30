/* =========================================================
   A QUEDA DA ILHA (v1.59) — chegada aos sete titãs. Pedido do dono: "tente impactar realmente a ilha desaparecer".
   Antes a tela escurecia e o titã já estava lá. Agora, vencida a última arena:
   1. TREMOR: o chão geme, a luz do titã sobe pelas rachaduras e um rugido vem de baixo (o jogador ainda anda).
   2. DESABA: o piso real se parte em blocos, de fora para dentro; portão, muros e estátuas caem com ele.
   3. QUEDA: o último bloco cede e o grupo despenca com os destroços na direção da luz do titã.
   4. Clarão curto e a travessia de sempre assume (js/ascensao/travessia3d.js): o titã desperta.
   Custo: duas malhas únicas (topos e pedra) com os vértices movidos na CPU, um brilho e a poeira que já existe.
   Um toque depois do tremor pula a cena. Com "efeitos reduzidos" vale a passagem antiga. Tempos em segundos, medidas em metros.
   ========================================================= */
const A3_QUEDA = {treme:.7, desaba:1.55, cai:1.25, clarao:.16, blocos:34, grossura:[1.5, 3.4], abismo:27};
const A3_QUEDA_OLHOS = {hiperion:[[176, 250, 120, .10], [336, 250, 120, -.10]], cronos:[[180, 250, 104, .20], [332, 250, 104, -.20]],
  tifao:[[196, 270, 92, .30], [316, 270, 92, -.30], [70, 190, 44, .3], [122, 176, 44, -.3], [390, 176, 44, .3], [442, 190, 44, -.3], [92, 346, 38, .3], [138, 336, 38, -.3], [374, 336, 38, .3], [420, 346, 38, -.3]],
  kraken:[[204, 300, 70, .5], [308, 300, 70, -.5], [160, 250, 54, .6], [352, 250, 54, -.6], [132, 204, 44, .7], [380, 204, 44, -.7]], encelado:[[178, 256, 112, .28], [334, 256, 112, -.28]],
  equidna:[[186, 250, 96, -.22], [326, 250, 96, .22]], hecatonquiro:[[204, 250, 78, .15], [308, 250, 78, -.15], [62, 214, 54, .15], [132, 214, 54, -.15], [380, 214, 54, .15], [450, 214, 54, -.15]]};
function a3QuedaUsa(J){ return !J.sutil && a3Colossal(J.nivel) && !!J.arenaQueda && !!J.arenaQueda.patamar && !(typeof S === 'object' && S.settings && S.settings.a3SemQueda); }
/* recorta o retângulo do piso em células irregulares (Voronoi por meios-planos) */
function a3QuedaCelulas(meia, comp, n, al){
  const P = [], lin = Math.round(Math.sqrt(n * comp / (meia * 2))), col = Math.ceil(n / lin), hz = comp / 2;
  for (let i = 0; i < lin; i++) for (let j = 0; j < col; j++) P.push([-meia + (j + .5 + (al() - .5) * .86) * meia * 2 / col, -hz + (i + .5 + (al() - .5) * .86) * comp / lin]);
  return P.map((p, i) => { let L = [[-meia, -hz], [meia, -hz], [meia, hz], [-meia, hz]];
    P.forEach((q, k) => { if (k === i || !L.length) return; const nx = q[0] - p[0], nz = q[1] - p[1], d = (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2, R = [];
      for (let a = 0; a < L.length; a++){ const A = L[a], B = L[(a + 1) % L.length], fa = A[0] * nx + A[1] * nz - d, fb = B[0] * nx + B[1] * nz - d;
        if (fa <= 0) R.push(A); if (fa * fb < 0){ const t = fa / (fa - fb); R.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } }
      L = R; }); return {c:p, L}; }).filter(c => c.L.length > 2);
}
function a3QuedaMontar(J, V){
  const T = THREE, s = J.arenaQueda, H = J.h, zc = (s.z0 + s.z1) / 2, Q = V.queda = {t:0, s, zc, y:s.y, blocos:[], objs:[], fim:A3_QUEDA.treme + A3_QUEDA.desaba + A3_QUEDA.cai};
  let sm = 97; const al = () => (sm = Math.imul(sm, 1664525) + 1013904223 >>> 0) / 4294967296;
  const cel = a3QuedaCelulas(s.meia, s.z1 - s.z0, A3_QUEDA.blocos, al), tp = [], tn = [], tu = [], ta = [], lp = [], ln = [], lc = [], E = s.meia * 1.93, cor = new T.Color(a3TitaCorDe(J)), pedra = [.34, .29, .27];
  const no = [H, ...J.aliados].map(h => { let m = 0, dm = 1e9; cel.forEach((c, i) => { const d = Math.hypot(h.x - c.c[0], h.z - zc - c.c[1]); if (d < dm){ dm = d; m = i; } }); return {h, b:m}; });
  Q.grupo = no; const com = new Set(no.map(n => n.b));
  const gx = no.reduce((a, n) => a + n.h.x, 0) / no.length, gz = no.reduce((a, n) => a + n.h.z - zc, 0) / no.length; Q.gx = gx; Q.gz = gz;
  const longe = Math.max(...cel.map(c => Math.hypot(c.c[0] - gx, c.c[1] - gz)));
  cel.forEach((c, i) => { const g = A3_QUEDA.grossura[0] + al() * (A3_QUEDA.grossura[1] - A3_QUEDA.grossura[0]), d = Math.hypot(c.c[0] - gx, c.c[1] - gz) / longe, b = {c:c.c, t0:tp.length / 3, l0:lp.length / 3, grupo:com.has(i), eixo:new T.Vector3(al() - .5, (al() - .5) * .5, al() - .5).normalize(), giro:(.5 + al() * 1.1) * (al() < .5 ? -1 : 1), g:9 + al() * 6};
    b.ini = b.grupo ? A3_QUEDA.treme + A3_QUEDA.desaba + al() * .14 : A3_QUEDA.treme + (1 - d) * A3_QUEDA.desaba * .82 + al() * .16;
    /* topo: leque um pouco encolhido, com o mesmo desenho do piso inteiro */
    const L = c.L.map(p => [c.c[0] + (p[0] - c.c[0]) * .985, c.c[1] + (p[1] - c.c[1]) * .985]), base = c.L.map(p => [c.c[0] + (p[0] - c.c[0]) * (.5 + al() * .3), c.c[1] + (p[1] - c.c[1]) * (.5 + al() * .3), -g * (.75 + al() * .5)]), n = L.length;
    for (let k = 0; k < n; k++){ for (const p of [c.c, L[(k + 1) % n], L[k]]){ tp.push(p[0], 0, p[1]); tn.push(0, 1, 0); tu.push(p[0], p[1]); ta.push(.5 + p[0] / E, .5 + p[1] / E); } }
    const tri = (A, B, C, qa, qb, qc) => { const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], m = Math.hypot(x, y, z) || 1;
      [[A, qa], [B, qb], [C, qc]].forEach(([p, q]) => { lp.push(...p); ln.push(x / m, y / m, z / m); const t = .8 + .35 * al(); lc.push(pedra[0] * t + cor.r * q, pedra[1] * t + cor.g * q, pedra[2] * t + cor.b * q); }); };
    const fundo = [c.c[0], -g * 1.25, c.c[1]];
    for (let k = 0; k < n; k++){ const A = L[k], B = L[(k + 1) % n], a = base[k], e = base[(k + 1) % n], p1 = [A[0], 0, A[1]], p2 = [B[0], 0, B[1]], p3 = [e[0], e[2], e[1]], p4 = [a[0], a[2], a[1]];
      tri(p1, p2, p3, 0, 0, .55); tri(p1, p3, p4, 0, .55, .55); tri(p4, p3, fundo, .55, .55, 1); }
    b.t1 = tp.length / 3; b.l1 = lp.length / 3; Q.blocos.push(b); });
  const malha = (p, n, mat, ex) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); for (const k in ex) g.setAttribute(k, new T.BufferAttribute(new Float32Array(ex[k][0]), ex[k][1]));
    g.attributes.position.usage = T.DynamicDrawUsage; const m = new T.Mesh(g, mat); m.position.set(0, s.y, zc); m.frustumCulled = false; m.visible = false; m.receiveShadow = !J.leve; J.cena.add(m); m.userData.base = Float32Array.from(p); return m; };
  Q.topo = malha(tp, tn, s.patamar.material, {uv:[tu, 2], aArte:[ta, 2]}); Q.topo.name = 'Queda: piso';
  Q.lado = malha(lp, ln, new T.MeshPhongMaterial({vertexColors:true, shininess:8, specular:0x181414, side:T.DoubleSide}), {color:[lc, 3]}); Q.lado.name = 'Queda: pedra';
  /* a luz do titã lá embaixo e nas rachaduras */
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(128, 128, 4, 128, 128, 127), css = (a, k) => `rgba(${[cor.r, cor.g, cor.b].map(v => Math.round(255 * Math.min(1, v * k + (k > 1 ? .25 : 0)))).join()},${a})`;
  gr.addColorStop(0, css(1, 1.5)); gr.addColorStop(.22, css(.85, 1)); gr.addColorStop(.6, css(.3, .8)); gr.addColorStop(1, css(0, .6)); c2.fillStyle = gr; c2.fillRect(0, 0, 256, 256);
  /* abismo: escuro nas bordas, com o titã brilhando no fundo */
  const cw = document.createElement('canvas'); cw.width = cw.height = 256; const c3 = cw.getContext('2d'), g3a = c3.createRadialGradient(128, 128, 2, 128, 128, 127);
  g3a.addColorStop(0, css(1, .20)); g3a.addColorStop(.10, css(1, .13)); g3a.addColorStop(.25, css(1, .06)); g3a.addColorStop(.5, css(1, .025)); g3a.addColorStop(.8, css(1, .012)); g3a.addColorStop(1, css(0, .01)); c3.fillStyle = g3a; c3.fillRect(0, 0, 256, 256);
  const brilho = (r, y, ordem) => { const m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({map:Q.tex, transparent:true, opacity:0, depthWrite:false, fog:false, blending:T.AdditiveBlending, side:T.DoubleSide})); m.position.set(gx, s.y + y, zc + gz); m.renderOrder = ordem; m.frustumCulled = false; J.cena.add(m); return m; };
  Q.tex = new T.CanvasTexture(cv); Q.fundo = brilho(95, -A3_QUEDA.abismo, 0); Q.tex2 = new T.CanvasTexture(cw); Q.fundo.material.map = Q.tex2; Q.fundo.material.blending = T.NormalBlending; Q.fundo.material.toneMapped = false;
  Q.nevoa = J.cena.fog ? {de:J.cena.fog.color.clone(), para:new T.Color(cor.r * .10 + .012, cor.g * .10 + .010, cor.b * .10 + .016)} : null; Q.luz = J.sol ? J.sol.intensity : 0; Q.fenda = brilho(s.meia * 1.5, -1.2, 1);
  /* v1.61: os olhos do titã se abrem no fundo, na cor dele: [x, y, largura, inclinação] numa tela de 512 */
  { const tipo = a3Guardiao(J.nivel).tipo, O = A3_QUEDA_OLHOS[tipo] || A3_QUEDA_OLHOS.hiperion, co = document.createElement('canvas'); co.width = co.height = 512; const c = co.getContext('2d');
    for (const [ox, oy, w, inc] of O){ c.save(); c.translate(ox, oy); c.rotate(inc); const h = w * .42; c.shadowColor = css(.8, .7); c.shadowBlur = w * .4; const g = c.createRadialGradient(0, 0, 1, 0, 0, w * .55); g.addColorStop(0, css(1, 1.15)); g.addColorStop(.4, css(1, .80)); g.addColorStop(1, css(1, .42)); c.fillStyle = g;
      c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(0, -h, w / 2, 0); c.quadraticCurveTo(0, h * .7, -w / 2, 0); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(8,3,4,.92)'; c.beginPath(); c.ellipse(0, -h * .04, w * .05, h * .34, 0, 0, 7); c.fill(); c.restore(); }
    Q.texO = new T.CanvasTexture(co); Q.olhos = brilho(17, -A3_QUEDA.abismo + 2.5, 2); Q.olhos.material.map = Q.texO; Q.olhos.rotation.y = Math.PI; Q.olhos.position.z += 3; }
  /* o resto do mundo: cada peça cai inteira, da mais distante do grupo para a mais perto; céu e horizonte ficam */
  const cx = new T.Box3(), v = new T.Vector3(), t = new T.Vector3();
  for (const o of J.mundoSolar || []){ if (o === s.patamar || !o.visible || !o.isMesh || !o.geometry) continue;
    if (o === J.ceu || o.name === 'Contato dos heróis' || /c[eé]u|domo|faixa/i.test(o.name || '')) continue;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); cx.copy(o.geometry.boundingBox); if (!isFinite(cx.min.x)) continue; o.updateMatrixWorld(); cx.applyMatrix4(o.matrixWorld); cx.getCenter(v); cx.getSize(t); const terreno = o.name === 'Terreno do mundo', meu = [H, ...J.aliados].some(h => { for (let q = o; q; q = q.parent) if (q === h.grp) return true; return false; }); if (meu) continue;
    const arena = Math.abs(v.z - zc) < 13 && t.z < 34, d = Math.min(1, Math.hypot(v.x, v.z - zc) / 60);
    Q.objs.push({o, y:o.position.y, rx:o.rotation.x, rz:o.rotation.z, x:o.position.x, terreno, ini:A3_QUEDA.treme + (terreno ? .12 : arena ? .5 + al() * .45 : .05 + (1 - d) * .4 + al() * .2), g:terreno ? 42 : 11 + al() * 6, ax:terreno ? 0 : (al() - .5) * .1, az:terreno ? 0 : (al() - .5) * .1}); }
  return Q;
}
function a3TitaCorDe(J){ const C = typeof A3_TITA_CENA === 'object' && A3_TITA_CENA[a3Guardiao(J.nivel).tipo]; return C ? C.cor : 0xff8a3a; }
/* devolve true enquanto a cena segura a travessia */
function a3QuedaPasso(J, V, real){
  if (V.quedaFim) return false;
  if (!V.queda){ if (!a3QuedaUsa(J)){ V.quedaFim = true; return false; }
    try { a3QuedaMontar(J, V); } catch (e){ console.warn('queda da ilha', e); a3QuedaLimpar(J, V); return false; }
    J.ov.classList.add('queda'); const pular = ev => { if (V.queda && V.queda.t > A3_QUEDA.treme) V.queda.t = Math.max(V.queda.t, V.queda.fim - .01); }; J.ov.addEventListener('pointerdown', pular); V.queda.soltar = () => J.ov.removeEventListener('pointerdown', pular);
    if (typeof som === 'function') som('terra', {intervalo:0}); a3dVibrar(J, A3D_VIBRA.forte); if (typeof a3dLimparPerigos === 'function') a3dLimparPerigos(J); }
  const Q = V.queda, P = A3_QUEDA, T = THREE; Q.t += real; const t = Q.t, y0 = Q.y, ss = T.MathUtils.smoothstep, cor = a3TitaCorDe(J);
  if (t < P.treme){ a3dTremor(J, .15 + .55 * t / P.treme); Q.fenda.material.opacity = 0; if (!Q.po && t > .3){ Q.po = 1; a3dPoeira(J, Q.gx, Q.zc + Q.gz, 14, 1.1); } return true; }
  J.parado = .1;
  if (!Q.solto){ Q.solto = true; if (J.mundo && J.mundo.fundo) J.mundo.fundo.visible = false; J.cena.remove(Q.s.patamar);   /* aderecos3d.js religa o patamar a cada quadro: aqui ele sai da cena (sol.js ainda o descarta) */
    if (Q.s.barreira) J.cena.remove(Q.s.barreira); Q.topo.visible = Q.lado.visible = true; if (J.vegetacao) J.vegetacao.visible = false;
    const G = a3Guardiao(J.nivel); a3dAviso(`<small>${G.lugar || ''}</small>A ilha desaba`, 1500, 'chefe'); a3dTremor(J, 1); a3dVibrar(J, A3D_VIBRA.forte); if (typeof som === 'function') som('pesado', {intervalo:0});
    if (typeof SOM === 'object') SOM.ataque('monstro:' + G.tipo, 'especial'); const sb = J.cena.getObjectByName('Contato dos heróis'); if (sb) sb.visible = false;
    for (const e of J.inimigos || []){ if (e.golpe && typeof a3dCancelarGolpe === 'function') a3dCancelarGolpe(J, e); for (const o of [e.aura, e.grp, e.sp, e.sombra, e.m3 && e.m3.grp]) if (o && o.isObject3D) o.visible = false; } }
  a3dTremor(J, .32); Q.fenda.material.opacity = .95 * ss(t, P.treme, P.treme + .3) * (1 - ss(t, P.treme + .7, P.treme + 1.4)); Q.fundo.material.opacity = ss(t, P.treme, P.treme + .7); if (Q.nevoa) J.cena.fog.color.copy(Q.nevoa.de).lerp(Q.nevoa.para, ss(t, P.treme, P.treme + 1.3)); if (J.sol) J.sol.intensity = Q.luz * (1 - .55 * ss(t, P.treme, P.treme + 1.6));
  if (Q.olhos){ const ab = ss(t, P.treme + .6, P.treme + 1.05), pis = Math.abs(t - P.treme - 1.8) < .08 ? .1 : 1; Q.olhos.scale.set(1, 1, Math.max(.02, ab * pis)); Q.olhos.material.opacity = Math.min(1, ab * 1.4); Q.olhos.position.x = Q.gx + .3 * Math.sin(t * 3); }
  /* blocos */
  const q = Q.quat || (Q.quat = new T.Quaternion()), v = Q.vec || (Q.vec = new T.Vector3());
  for (const b of Q.blocos){ const u = Math.max(0, t - b.ini), pre = b.grupo ? 0 : Math.max(0, Math.min(1, (t - b.ini + .22) / .22)), dy = u > 0 ? -.5 * b.g * u * u : -.05 * pre + .03 * Math.sin(t * 60 + b.c[0]) * pre; b.dy = dy; if (u > 0 && !b.pop){ b.pop = 1; if (b.t0 % 3 < 2) a3dPoeira(J, b.c[0], Q.zc + b.c[1], 5, .9); if (typeof som === 'function' && !(t - (Q.somT || 0) < .16)){ Q.somT = t; som('terra', {intervalo:0}); } }
    q.setFromAxisAngle(b.eixo, b.giro * u * Math.min(1, u * (b.grupo ? .8 : 1.6)) * (b.grupo ? .22 : 1)); b.q = b.q || new T.Quaternion(); b.q.copy(q); const abre = u * 1.4;
    for (const [m, a, z] of [[Q.topo, b.t0, b.t1], [Q.lado, b.l0, b.l1]]){ const p = m.geometry.attributes.position.array, o = m.userData.base; for (let i = a * 3; i < z * 3; i += 3){ v.set(o[i] - b.c[0], o[i + 1], o[i + 2] - b.c[1]).applyQuaternion(q); p[i] = v.x + b.c[0] + b.c[0] * abre * .06; p[i + 1] = v.y + dy; p[i + 2] = v.z + b.c[1] + b.c[1] * abre * .06; } } }
  Q.topo.geometry.attributes.position.needsUpdate = Q.lado.geometry.attributes.position.needsUpdate = true;
  for (const k of Q.objs){ const u = t - k.ini; if (u <= 0) continue; const o = k.o; o.position.y = k.y - .5 * k.g * u * u; o.rotation.x = k.rx + (k.o.isInstancedMesh ? 0 : k.ax * u * u * .2); if (!o.matrixAutoUpdate) o.updateMatrix(); if (u > 3) o.visible = false; }
  /* heróis: firmes no último bloco; depois caem soltos, um pouco mais devagar que a pedra */
  const tc = t - P.treme - P.desaba;
  for (const n of Q.grupo){ const h = n.h, b = Q.blocos[n.b], g = h.grp; if (!g) continue; const u = Math.max(0, t - b.ini), rig = h.malha && h.malha.userData.rig; n.gy = n.gy ?? g.position.y; n.ry = n.ry ?? g.rotation.y; n.x = n.x ?? g.position.x; n.z = n.z ?? g.position.z; if (h.aura) h.aura.visible = false; h.t = (h.t || 0) + real;
    if (u > 0){ const solta = Math.min(1, u * 3); g.position.y = n.gy - .5 * b.g * u * u * .93 + .25 * Math.sin(u * 3); { const j = .42 * Math.min(1, u * 1.1); g.position.x = n.x + (Q.gx - n.x) * j; g.position.z = n.z + (Q.zc + Q.gz - n.z) * j; } g.rotation.x = -.5 * solta * (1 + .3 * Math.sin(t * 2 + n.b)); g.rotation.z = .35 * solta * Math.sin(t * 2.3 + n.b * 2); g.rotation.y = n.ry + u * .5 * (n.b % 2 ? 1 : -1); }
    if (rig && typeof poseHades === 'function'){ const gp = g.position; poseHades(rig, {estado:'livre', t:h.t, tempo:J.tempo + t, dt:real, vel:0, arma:h.arma, quem:h.k, classe:h.k === 'protagonista' ? h.cls : null, corpo:{x:gp.x, y:gp.y, z:gp.z, giro:g.rotation.y}}); if (u > 0) a3QuedaPose(rig, Math.min(1, u * 4), t + n.b); } }
  /* destroços e brasas sobem pela câmera durante a queda */
  if (tc > 0){ const H = J.h.grp.position; for (let i = 0; i < 2; i++) a3dFaiscas(J, v.set(H.x + (Math.random() - .5) * 9, H.y - 3 - Math.random() * 6, H.z + (Math.random() - .5) * 9), 2, cor, 1.6); }
  const el = J.travEl; if (el && t > Q.fim - P.clarao){ el.style.opacity = ((t - Q.fim + P.clarao) / P.clarao).toFixed(3); el.style.filter = 'brightness(0)'; el.classList.add('on'); }
  if (t < Q.fim) return true;
  a3QuedaLimpar(J, V); V.t = A3D_TRAVESSIA.espera + A3D_TRAVESSIA.entra - .001; if (el){ el.style.opacity = 1; el.style.filter = 'brightness(0)'; el.classList.add('on'); }
  return false;
}
/* braços abertos e pernas dobradas no vazio (soma sobre a pose de guarda) */
function a3QuedaPose(rig, k, t){
  const p = rig.por; if (!p) return; const gira = (n, x, z) => { const o = p[n]; if (o){ o.rotation.x += x * k; o.rotation.z += z * k; } }, m = Math.sin(t * 9) * .18;
  gira('bracoE', -.5 + m, .95); gira('bracoD', -.5 - m, -.95); gira('coxaE', -.7 + m, .12); gira('coxaD', -.35 - m, -.12); gira('canelaE', .9, 0); gira('canelaD', .7, 0);
}
/* câmera: sobe e abre para ver a ilha se partir; depois mergulha atrás do grupo */
function a3QuedaCam(J, c){
  const V = J.travessia, Q = V && V.queda; if (!Q || Q.t < A3_QUEDA.treme * .6 || V.quedaFim) return;
  const P = A3_QUEDA, T = THREE, ss = T.MathUtils.smoothstep, ret = J.retrato, t = Q.t, w = ss(t, P.treme * .6, P.treme + .55), tc = t - P.treme - P.desaba, m = ss(tc, -.1, .7);
  const a = Q.camA || (Q.camA = new T.Vector3()), b = Q.camB || (Q.camB = new T.Vector3()), gy = Q.grupo[0].h.grp.position.y, x = Q.gx, z = Q.zc + Q.gz;
  a.set(x + 1.5 - 3 * ss(t, P.treme, Q.fim), Q.y + (ret ? 13 : 9.5), z - (ret ? 13.5 : 13)); b.set(x + 1.1, gy + (ret ? 7.6 : 5.6), z - (ret ? 4.4 : 4));
  const tremor = J.tremor || 0, r = () => (Math.random() - .5) * tremor * .22; a.lerp(b, m); a.x += r(); a.y += r();
  const olho = Q.camO || (Q.camO = new T.Vector3()); c.getWorldDirection(olho).multiplyScalar(14).add(c.position); c.position.lerp(a, w); b.set(x, t < P.treme + P.desaba ? Q.y - .5 : gy - .3 - 1.2 * m, z + (ret ? .5 : .8) * (1 - m)); olho.lerp(b, w); c.lookAt(olho); c.rotateZ(.10 * m * Math.sin(t * 1.7));
}
function a3QuedaLimpar(J, V){
  const Q = V.queda; V.quedaFim = true; J.ov.classList.remove('queda'); if (!Q) return; if (Q.soltar) Q.soltar();
  for (const m of [Q.topo, Q.lado, Q.fundo, Q.fenda, Q.olhos]) if (m){ J.cena.remove(m); m.geometry.dispose(); if (m !== Q.topo) m.material.dispose(); } if (Q.tex) Q.tex.dispose(); if (Q.tex2) Q.tex2.dispose(); if (Q.texO) Q.texO.dispose(); if (Q.nevoa && J.cena.fog) J.cena.fog.color.copy(Q.nevoa.de); if (J.sol && Q.luz) J.sol.intensity = Q.luz;
  for (const n of Q.grupo || []) if (n.h.grp){ n.h.grp.rotation.x = n.h.grp.rotation.z = 0; if (n.h.aura) n.h.aura.visible = true; if (n.gy != null) n.h.grp.position.y = n.gy; if (n.ry != null) n.h.grp.rotation.y = n.ry; }
  const sb = J.cena.getObjectByName('Contato dos heróis'); if (sb) sb.visible = true; J.tremor = 0;
}
