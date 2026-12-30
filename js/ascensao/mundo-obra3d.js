/* =========================================================
   ASCENSÃO 3D · MUNDO, A OBRA (v1.50) — constrói o cenário com os materiais de mundo3d.js.
   Tudo entra em poucas malhas: o terreno é uma só; muros, estátuas, ruínas e pedras são juntados por trecho de
   32 m; árvores e tufos são instâncias escolhidas a cada passo da câmera (perto: completas; longe: leves).
   As medidas da via, o piso (`a3dChao`) e as colisões não mudam: aqui só há aparência.
   ========================================================= */
const A3M_TRECHO = 32;
/* ---------- malha de cantaria: perfis varridos ao longo de um caminho ---------- */
function a3mFaixa(){ return {p:[], n:[], u:[], c:[], m:[], i:[]}; }
/* secoes: [{x,y,z, ox,oz (para fora), s (metros)}]; perfil: [[fora, altura|f(i), tom, bloco, bronze]] de dentro para fora */
function a3mVarre(F, secoes, perfil){
  const alt = (q, i) => typeof q[1] === 'function' ? q[1](i) : q[1];
  for (let k = 0; k < perfil.length - 1; k++){
    const a = perfil[k], b = perfil[k + 1], v0 = F.p.length / 3; let vira = null;
    for (let i = 0; i < secoes.length; i++){
      const S = secoes[i], ha = alt(a, i), hb = alt(b, i), dO = b[0] - a[0], dH = hb - ha, L = Math.hypot(dO, dH) || 1, nO = -dH / L, nY = dO / L, vert = Math.abs(dH) > Math.abs(dO);
      for (const [q, h] of [[a, ha], [b, hb]]){ F.p.push(S.x + S.ox * q[0], S.y + h, S.z + S.oz * q[0]); F.n.push(S.ox * nO, nY, S.oz * nO); F.u.push(S.s, vert ? h : q[0] + h * .5);
        const t = q[2] ?? 1; F.c.push(t, t, t); F.m.push(a[3] ?? 1, a[4] || 0, 0); }
      if (i){ const o = v0 + (i - 1) * 2;
        if (vira === null){ const P = F.p, g = j => [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]], A = g(o), B = g(o + 1), C = g(o + 2), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
          const cx = e[1] * f[2] - e[2] * f[1], cy = e[2] * f[0] - e[0] * f[2], cz = e[0] * f[1] - e[1] * f[0]; if (Math.abs(cx) + Math.abs(cy) + Math.abs(cz) > 1e-7) vira = cx * F.n[o * 3] + cy * F.n[o * 3 + 1] + cz * F.n[o * 3 + 2] < 0; }
        if (vira) F.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); else F.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
  }
}
/* bloco reto (x,y,z = centro da base), girado em y, com texturas em metros */
function a3mBloco(F, x, y, z, w, h, d, ry = 0, tom = 1, bloco = 1, bronze = 0, topo = 1){
  const c = Math.cos(ry), s = Math.sin(ry), r = Math.abs(x * 3.7 + z * 1.3) % 5;
  const face = (o, a, b, n, A, B) => { const v = F.p.length / 3; [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([q, t]) => { const X = o[0] + a[0] * q + b[0] * t, Y = o[1] + a[1] * q + b[1] * t, Z = o[2] + a[2] * q + b[2] * t;
      F.p.push(x + X * c + Z * s, y + Y, z - X * s + Z * c); F.n.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c); F.u.push(q * A + r, (n[1] ? 0 : y % 7) + t * B); const k = tom * (n[1] ? 1 : .72 + .28 * (Y / h)); F.c.push(k, k, k); F.m.push(bloco, bronze, 0); }); F.i.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  const X = w / 2, Z = d / 2;
  face([X, 0, -Z], [-w, 0, 0], [0, h, 0], [0, 0, -1], w, h); face([-X, 0, Z], [w, 0, 0], [0, h, 0], [0, 0, 1], w, h);
  face([X, 0, Z], [0, 0, -d], [0, h, 0], [1, 0, 0], d, h); face([-X, 0, -Z], [0, 0, d], [0, h, 0], [-1, 0, 0], d, h);
  if (topo) face([-X, h, Z], [w, 0, 0], [0, 0, -d], [0, 1, 0], w, d);
}
/* arco de pedra atravessando a via, com aduelas, cornija e ático */
function a3mArco(F, x, y, z, ry, vao, alt, prof = 1.5){
  const c = Math.cos(ry), s = Math.sin(ry), r = vao / 2, imp = alt, N = 14, L = 1.5;
  for (const l of [-1, 1]){ const X = l * (r + L / 2), wx = x + X * c, wz = z - X * s;
    a3mBloco(F, wx, y - 1.4, wz, L + .5, 1.9, prof + .5, ry, .92); a3mBloco(F, wx, y + .5, wz, L, imp - .5, prof, ry, 1); a3mBloco(F, wx, y + imp - .1, wz, L + .28, .3, prof + .28, ry, 1.08, 0); }
  const quad = (a, b, d, e, n, u) => { const v = F.p.length / 3; [a, b, d, e].forEach((q, i) => { F.p.push(x + q[0] * c + q[2] * s, y + q[1], z - q[0] * s + q[2] * c); F.n.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c); F.u.push(u[i][0], u[i][1]); const t = .82 + .18 * Math.min(1, (q[1] - imp) / r); F.c.push(t, t, t); F.m.push(1, 0, 0); }); F.i.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  const topo = imp + r + 1.0, Z = prof / 2;
  for (let i = 0; i < N; i++){ const a = Math.PI * i / N, b = Math.PI * (i + 1) / N, xa = -Math.cos(a) * r, ya = imp + Math.sin(a) * r, xb = -Math.cos(b) * r, yb = imp + Math.sin(b) * r;
    quad([xb, yb, -Z], [xa, ya, -Z], [xa, topo, -Z], [xb, topo, -Z], [0, 0, -1], [[xb, yb], [xa, ya], [xa, topo], [xb, topo]]); quad([xa, ya, Z], [xb, yb, Z], [xb, topo, Z], [xa, topo, Z], [0, 0, 1], [[xa, ya], [xb, yb], [xb, topo], [xa, topo]]);
    const n = [Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0]; quad([xa, ya, -Z], [xb, yb, -Z], [xb, yb, Z], [xa, ya, Z], n, [[0, a * r], [0, b * r], [prof, b * r], [prof, a * r]]); }
  for (const l of [-1, 1]) a3mBloco(F, x + l * (r + L / 2) * c, y + imp + .2, z - l * (r + L / 2) * s, L, r + .8, prof, ry, 1);
  a3mBloco(F, x, y + topo, z, vao + 2 * L + .5, .34, prof + .5, ry, 1.06, 0);   a3mBloco(F, x, y + topo - .02, z - .29 * 0, vao + 2 * L + .54, .08, prof + .54, ry, 1, 0, 1);
}
function a3mMalha(J, T, F, mat, nome){
  const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n));
  f('position', F.p, 3); f('normal', F.n, 3); f('uv', F.u, 2); f('color', F.c, 3); f('aMat', F.m, 3); g.setIndex(F.i); g.computeBoundingSphere();
  const m = new T.Mesh(g, mat); m.name = nome; return m;
}
/* ---------- peças esculpidas: juntas por trecho e material ---------- */
function a3mPoe(J, lote, nome, x, y, z, ry = 0, e = 1, o = {}){
  const M = J.mundo, L = M.lotes || (M.lotes = {}), k = lote + '|' + Math.floor(z / A3M_TRECHO); if (!M.pecas[nome]) return;
  (L[k] || (L[k] = [])).push({nome, x, y, z, ry, e, ...o});
}
function a3mFecharLotes(J, T){
  const M = J.mundo, D = M.D, E = new T.Euler(), R = new T.Matrix4(), lin = h => { const c = a3mCor(T, h); return [c.r, c.g, c.b]; }, ped = lin(D.pedra), ace = lin(D.acento), bro = lin(D.bronze).map(q => q * 2.1), pano = lin(D.pano);
  M.blocos = M.blocos || [];
  /* cada trecho tem duas versões: a cheia (perto) e a leve (longe, sem miudeza); a leve também projeta as sombras */
  const MIUDO = /^(pedra[012]|anfora|busto|capitel|tambor|pedestal)$/, leve = L => L.filter(i => !(MIUDO.test(i.nome) && i.e < 1.35)).map(i => M.pecas[i.nome + '_s'] ? {...i, nome:i.nome + '_s'} : i);
  const versoes = []; for (const k in M.lotes){ versoes.push([k, M.lotes[k], 0]); const L = leve(M.lotes[k]); if (L.length) versoes.push([k, L, 1]); }
  for (const [k, itens, lv] of versoes){
    const [lote] = k.split('|'); let nv = 0, ni = 0; for (const it of itens){ const P = M.pecas[it.nome]; nv += P.v; ni += P.idx.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), ex = new Float32Array(nv * (lote === 'rocha' ? 2 : 3)), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, q = 0;
    for (const it of itens){
      const P = M.pecas[it.nome]; R.makeRotationFromEuler(E.set(it.rx || 0, it.ry, it.rz || 0, 'YXZ')); const m = R.elements, ex_ = it.ex || 1, ey = it.ey || 1, cor = it.cor || [1, 1, 1], mix = it.mix || [0, 0];
      for (let i = 0; i < P.v; i++){
        const X = P.pos[i * 3] * it.e * ex_, Y = P.pos[i * 3 + 1] * it.e * ey, Z = P.pos[i * 3 + 2] * it.e * ex_, a = P.nor[i * 4], b = P.nor[i * 4 + 1], c = P.nor[i * 4 + 2], o = (v + i) * 3;
        pos[o] = it.x + m[0] * X + m[4] * Y + m[8] * Z; pos[o + 1] = it.y + m[1] * X + m[5] * Y + m[9] * Z; pos[o + 2] = it.z + m[2] * X + m[6] * Y + m[10] * Z;
        nor[o] = (m[0] * a + m[4] * b + m[8] * c) / 127; nor[o + 1] = (m[1] * a + m[5] * b + m[9] * c) / 127; nor[o + 2] = (m[2] * a + m[6] * b + m[10] * c) / 127;
        const ao = .18 + .82 * Math.pow(P.cor[i * 4 + 3] / 255, 1.35), mt = P.mat; let t = [1, 1, 1];
        if (lote !== 'rocha'){ const metal = mt[i * 4 + 1] > 127, tinge = mt[i * 4 + 3] > 127; t = tinge ? (mt[i * 4] < 3 && mt[i * 4 + 2] < 3 ? pano : mt[i * 4] < 3 ? ace : ped) : metal && mt[i * 4 + 2] < 120 ? bro : t; }
        for (let c3 = 0; c3 < 3; c3++) col[o + c3] = Math.pow(P.cor[i * 4 + c3] / 255, 2.2) * t[c3] * cor[c3] * ao;
        if (lote === 'rocha'){ ex[(v + i) * 2] = mix[0]; ex[(v + i) * 2 + 1] = mix[1]; } else { ex[o] = mt[i * 4] / 255; ex[o + 1] = mt[i * 4 + 1] / 255; ex[o + 2] = mt[i * 4 + 2] / 255 * (it.brilho ?? 1); }
      }
      for (let i = 0; i < P.idx.length; i++) idx[q++] = P.idx[i] + v; v += P.v;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute(lote === 'rocha' ? 'aMix' : 'aMat', new T.BufferAttribute(ex, lote === 'rocha' ? 2 : 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    const o = new T.Mesh(g, a3mMat(J, T, lote)); o.name = 'Mundo ' + k + (lv ? ' leve' : ''); o.receiveShadow = !J.leve; J.cena.add(o); const z = (+k.split('|')[1]) * A3M_TRECHO; (M.trechos || (M.trechos = [])).push({o, lv, z, z0:g.boundingBox.min.z, z1:g.boundingBox.max.z, caster:null});
    if (lv && lote === 'peca' && !J.leve){ const s = new T.Mesh(g, M.mat.soSombra || (M.mat.soSombra = new T.MeshBasicMaterial({colorWrite:false, depthWrite:false}))); s.castShadow = true; s.name = 'Sombra ' + k; J.cena.add(s); M.trechos[M.trechos.length - 1].caster = s; }
  }
  M.lotes = {};
}
/* ---------- pisos ---------- */
function a3mPiso(J, T, geo, arte){ const m = new T.Mesh(geo, a3mMat(J, T, 'piso', {arte})); m.receiveShadow = true; J.cena.add(m); return m; }
/* seções ao longo da borda da via, com o vetor para fora */
function a3mBorda(s, lado, passo = 1, folga = 0){
  const L = []; let S = 0, ant = null; const n = Math.round(s.comp / passo);
  for (let i = 0; i <= n; i++){ const z = s.z0 + s.comp * i / n, e = .05, f = q => a3Eixo(s, q) + lado * (a3Largura(s, q) + folga), x = f(z), dx = (f(Math.min(s.z1, z + e)) - f(Math.max(s.z0, z - e))) / (Math.min(s.z1, z + e) - Math.max(s.z0, z - e)), k = Math.hypot(1, dx);
    if (ant) S += Math.hypot(x - ant[0], z - ant[1]); ant = [x, z]; L.push({x, y:s.y, z, ox:lado / k, oz:-lado * dx / k, s:S, ry:Math.atan(dx)}); }
  return L;
}
/* perfil do parapeito com cornija e do muro de contenção; fundo pode variar (arcada das pontes) */
const a3mParapeito = (fundo, h = .52, tom = .45) => [[-.02, -.05, .55], [-.02, .12, .8], [.05, .16, .95], [.05, h - .14, 1], [-.03, h - .09, 1.05, 0], [-.03, h, 1.1, 0], [.44, h, 1.05, 0], [.44, h - .09, .95, 0], [.36, h - .15, .8], [.36, -.32, .85], [.50, -.40, .95, 0], [.50, -.56, .9, 0], [.40, -.64, .7], [.40, fundo, tom]];
function a3MundoVia(J, s, T){
  const M = J.mundo, D = M.D, F = a3mFaixa(), N = Math.round(s.comp), R = a3dRuido(J.nivel * 13 + Math.round(s.z0));
  /* piso: lajes em metros, com a grega de mármore nas bordas */
  const g = new T.BufferGeometry(), p = [], n = [], u = [], a = [], ix = [], K = 8; let S = 0;
  for (let j = 0; j <= N; j++){ const z = s.z0 + s.comp * j / N, x = a3Eixo(s, z), w = a3Largura(s, z); if (j) S += Math.hypot(s.comp / N, x - a3Eixo(s, z - s.comp / N));
    for (let i = 0; i <= K; i++){ const t = i / K * 2 - 1; p.push(x + t * w, s.y, z); n.push(0, 1, 0); u.push(t * w, S); const junto = s.bif && Math.abs(x) < w + .5 && t * a3Eixo(s, s.z0 + s.comp * .5) < 0; a.push(S / 3.12, junto ? -1 : 1 - w * (1 - Math.abs(t)) / .82);   /* sem a grega de dentro onde os pisos se juntam */ if (j && i){ const q = j * (K + 1) + i; ix.push(q, q - K - 1, q - K - 2, q, q - K - 2, q - 1); } } }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('aArte', new T.Float32BufferAttribute(a, 2)); g.setIndex(ix); g.computeBoundingSphere();
  s.piso = a3mPiso(J, T, g, 'friso');
  /* parapeito e contenção: ponte sobre arcadas quando há vão embaixo */
  const ponte = s.bif || s.dupla, vao = 9.2, arco = i => { const z = s.comp * i / N, t = ((z % vao) / vao) * 2 - 1, k = Math.max(0, 1 - (t / .82) ** 2); return Math.abs(t) > .82 ? -30 : -1.5 - 5.2 * (1 - Math.sqrt(k)); };
  for (const lado of [-1, 1]){
    const L = a3mBorda(s, lado, s.comp / N);
    /* na bifurcação, o trecho em que as duas pistas se cruzam não leva muro */
    let ini = 0, fim = L.length - 1; if (s.bif){ const interno = lado * a3Eixo(s, s.z0 + s.comp * .5) < 0, dentro = i => interno && Math.abs(a3Eixo(s, L[i].z)) < a3Largura(s, L[i].z) + .5;   /* v1.54: na boca o eixo vale zero; o lado de dentro sai do meio da ponte */ while (ini < fim && dentro(ini)) ini++; while (fim > ini && dentro(fim)) fim--; }
    const T_ = L.slice(ini, fim + 1), corte = i => arco(i + ini);
    /* onde as duas muretas de dentro se encontram, um pilar com pira fecha a ponta (uma vez por ponte) */
    if (s.bif && s.curva > 0 && lado * a3Eixo(s, s.z0 + s.comp * .5) < 0) for (const [q, d] of [[ini, -1], [fim, 1]]){ if (q <= 0 || q >= L.length - 1) continue; const zz = L[q].z + d * .1;
      a3mBloco(F, 0, s.y - .5, zz, 1.5, 1.35, 1.5, Math.PI / 4, 1); a3mBloco(F, 0, s.y + .85, zz, 1.72, .14, 1.72, Math.PI / 4, 1.1, 0); a3mPoe(J, 'peca', 'pira', 0, s.y + .99, zz, 0, .8); (J.fogosMundo || (J.fogosMundo = [])).push({x:0, y:s.y + .93, z:zz, s:J.seg.indexOf(s), so:true}); }
    if (T_.length > 1) a3mVarre(F, T_, a3mParapeito(ponte ? corte : -9, s.praca ? .46 : .54, ponte ? .55 : .35));
    if (ponte && lado > 0){ /* intradorso */
      for (let i = 0; i < N; i++){ const ya = Math.max(-26, arco(i)), yb = Math.max(-26, arco(i + 1)), A = L[i], B = L[i + 1], wa = 2 * a3Largura(s, A.z) + .4, wb = 2 * a3Largura(s, B.z) + .4, v = F.p.length / 3, dz = B.z - A.z, dy = yb - ya, k = Math.hypot(dz, dy);
        for (const [X, Y, Z, U] of [[A.x + .4, s.y + ya, A.z, 0], [A.x + .4 - wa, s.y + ya, A.z, wa], [B.x + .4, s.y + yb, B.z, 0], [B.x + .4 - wb, s.y + yb, B.z, wb]]){ F.p.push(X, Y, Z); F.n.push(0, -dz / k, dy / k); F.u.push(U, Z + Y * .5); F.c.push(.5, .5, .5); F.m.push(1, 0, 0); }
        F.i.push(v, v + 2, v + 1, v + 1, v + 2, v + 3, v, v + 1, v + 2, v + 1, v + 3, v + 2); } }
    for (let i = 2; i < T_.length - 1; i++){ const S_ = T_[i], z = i + ini;
      if (z % 4 === 2 && !(s.muralha && lado === (J.nivel % 2 ? 1 : -1))){ const x = S_.x + S_.ox * .2, zz = S_.z + S_.oz * .2; a3mBloco(F, x, s.y - .1, zz, .62, .82, .62, S_.ry, 1); a3mBloco(F, x, s.y + .72, zz, .76, .1, .76, S_.ry, 1.1, 0); a3mBloco(F, x, s.y + .82, zz, .5, .07, .5, S_.ry, 1, 0, 0);
        if (z % 12 === 6){ a3mPoe(J, 'peca', 'pira', x, s.y + .88, zz, S_.ry, .62); (J.fogosMundo || (J.fogosMundo = [])).push({x, y:s.y + .82, z:zz, s:J.seg.indexOf(s), so:true}); }
        else if (s.final && z % 8 === 2) a3mPoe(J, 'peca', 'estandarte', x, s.y + .84, zz, Math.PI - lado * .4, 1.15);
        else if (z % 8 === 2 && R.aleat() < .7) a3mPoe(J, 'peca', R.aleat() < .35 ? 'anfora' : 'busto', x, s.y + .88, zz, lado > 0 ? Math.PI / 2 : -Math.PI / 2, 1, {ey:1}); }
      /* ruínas e estátuas da praça aberta */
      if (s.praca && z % 8 === 5){ const x = S_.x + S_.ox * 1.55, zz = S_.z + S_.oz * 1.55, q = (z >> 3) + (lado > 0 ? 0 : 1);
        if (q % 3 === 0){ a3mPoe(J, 'peca', 'pedestal', x, s.y - .55, zz, S_.ry, 1.5, {ex:1.05, ey:1.2}); a3mPoe(J, 'peca', ['hoplita', 'deus', 'leao', 'cavalo'][(q + J.nivel) % 4], x, s.y + 1.46, zz, Math.PI + lado * -.55, 1.12); }
        else a3mPoe(J, 'peca', s.final || q % 3 === 1 ? 'coluna' : 'coluna_quebrada', x, s.y - .35, zz, q, 1.08 + (s.final ? .22 : 0)); }
    }
    /* muralha em ruína de um lado da garganta */
    if (s.muralha && lado === (J.nivel % 2 ? 1 : -1)){ const Q = a3mBorda(s, lado, .5, .35).slice(9, -9), H = []; let h = 1, alvo = 2.2; Q.forEach((q, i) => { if (i % 5 === 0) alvo = [.9, 1.5, 2.1, 2.7, 3.3, 3.3][Math.floor(R.aleat() * 6)]; h += Math.max(-.62, Math.min(.62, alvo - h)); H.push(Math.min(h, .8 + Math.min(i, Q.length - 1 - i) * .35)); });
      a3mVarre(F, Q, [[.02, -.1, .6], [.02, .5, .95], [.10, .55, 1], [.10, i => H[i] - .16, 1], [.04, i => H[i] - .12, 1.05], [.04, i => H[i], 1.12, .8], [.98, i => H[i], 1.1, .8], [.98, i => H[i] - .5, .95], [.98, -1, .5]]); }
  }
  /* arcos triunfais: um por trecho de 16 m nas galerias; nas outras vias, um portal no meio */
  const portal = z => { const e = a3Eixo(s, z), dx = (a3Eixo(s, z + .3) - a3Eixo(s, z - .3)) / .6; a3mArco(F, e, s.y, z, Math.atan(dx), 2 * a3Largura(s, z) + 1.5, s.arcos ? 4.9 : 5.5); };
  if (s.arcos) for (let i = 8; i < s.comp - 3; i += 16) portal(s.z0 + i); else if (!s.bif && !s.praca) portal(s.z0 + s.comp * .5);
  s.lote = a3mMalha(J, T, F, a3mMat(J, T, 'muro', {dupla:false}), 'Cantaria da via'); s.lote.castShadow = !J.leve; s.lote.receiveShadow = !J.leve; J.cena.add(s.lote);
  if (s.bif && s.curva > 0){ const outra = {...s, curva:-s.curva}; s.outra = outra; a3MundoVia(J, outra, T); outra.piso.position.y -= .004; }
}
function a3MundoEscada(J, T, s){
  /* degrau com focinho, chanfro e gasto no meio */
  const W = s.meia * 2, K = 10, pf = [[s.alto / 2 + .02, -s.alto / 2], [s.alto / 2 + .0, -.02 + s.alto / 2 - .07], [-.035 - .0, s.alto / 2 - .06], [-.035, s.alto / 2 - .022], [-.012, s.alto / 2], [s.fundo + .02, s.alto / 2]];
  const P = [[.03, -s.alto / 2 - .02], [.03, s.alto / 2 - .075], [-.03, s.alto / 2 - .055], [-.03, s.alto / 2 - .02], [-.008, s.alto / 2], [s.fundo + .04, s.alto / 2]], p = [], n = [], u = [], ix = []; let L = 0;
  for (let k = 0; k < P.length - 1; k++){ const a = P[k], b = P[k + 1], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy), v = p.length / 3;
    for (let i = 0; i <= K; i++) for (const [q, t] of [[a, 0], [b, 1]]){ const x = (i / K - .5) * W, gasto = q[1] > s.alto / 2 - .03 ? .012 * Math.exp(-((Math.abs(x) - 1.2) ** 2)) : 0; p.push(x, q[1] - gasto, q[0] - s.fundo / 2); n.push(0, dz / l, -dy / l); u.push(x, L + l * t); }
    for (let i = 0; i < K; i++){ const o = v + i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } L += l; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new T.InstancedMesh(g, a3mMat(J, T, 'piso', {arte:'', degrau:1}), s.n), mt = new T.Matrix4(); m.frustumCulled = false;
  for (let i = 0; i < s.n; i++){ mt.makeTranslation(0, s.y0 + s.alto * (i + .5), s.z0 + s.fundo * (i + .5)); m.setMatrixAt(i, mt); }
  m.receiveShadow = true; J.cena.add(m); s.degraus = m;
  /* base: miolo sob os degraus; por fora, guardas de cantaria que acompanham a rampa */
  const h = 9, c = s.z1 - s.z0, b = new T.BoxGeometry(W + .3, h, c, 1, 1, 4), B = b.attributes.position; for (let i = 0; i < B.count; i++) B.setY(i, B.getY(i) + B.getZ(i) * s.alto / s.fundo); b.computeVertexNormals();
  const cor = new Float32Array(B.count * 3).fill(.5), am = new Float32Array(B.count * 3); for (let i = 0; i < B.count; i++) am[i * 3] = 1; b.setAttribute('color', new T.BufferAttribute(cor, 3)); b.setAttribute('aMat', new T.BufferAttribute(am, 3));
  const base = s.base = new T.Mesh(b, a3mMat(J, T, 'muro')); base.position.set(0, (s.y0 + s.y1 - h) / 2 - .04, (s.z0 + s.z1) / 2); J.cena.add(base);
  const F = a3mFaixa(), q = Math.max(2, Math.round(c / 1.2)), inc = Math.hypot(1, s.alto / s.fundo);
  for (const lado of [-1, 1]){ const S = []; for (let i = 0; i <= q; i++){ const z = s.z0 + c * i / q; S.push({x:lado * s.meia, y:s.y0 + (z - s.z0) * s.alto / s.fundo + s.alto * .8, z, ox:lado, oz:0, s:(z - s.z0) * inc}); } a3mVarre(F, S, a3mParapeito(-9.5, .40));
    for (const [z, y] of [[s.z0 + .3, s.y0], [s.z1 - .3, s.y1]]){ a3mBloco(F, lado * (s.meia + .25), y - 1, z, .74, 2.0, .74, 0, 1); a3mBloco(F, lado * (s.meia + .25), y + 1.0, z, .9, .12, .9, 0, 1.1, 0); if (z > s.z0 + 1) a3mPoe(J, 'peca', 'leao', lado * (s.meia + .25), y + 1.18, z, Math.PI - lado * .3, .46); } }
  const guarda = a3mMalha(J, T, F, a3mMat(J, T, 'muro'), 'Guardas da escada'); guarda.receiveShadow = !J.leve; guarda.position.copy(base.position).negate(); base.add(guarda);
}
function a3MundoArena(J, T, s){
  const c = s.z1 - s.z0, g = new T.PlaneGeometry(s.meia * 2, c, 1, 1); g.rotateX(-Math.PI / 2); const P = g.attributes.position, u = [], a = [], E = s.meia * 1.93;
  for (let i = 0; i < P.count; i++){ u.push(P.getX(i), P.getZ(i)); a.push(.5 + P.getX(i) / E, .5 + P.getZ(i) / E); } g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('aArte', new T.Float32BufferAttribute(a, 2));
  const p = a3mPiso(J, T, g, 'emblema'); p.position.set(0, s.y, (s.z0 + s.z1) / 2); s.patamar = p;
  const F = a3mFaixa(), z0 = s.z0, z1 = s.z1, w = s.meia, i = J.arenas.indexOf(s);
  for (const lado of [-1, 1]){ const S = [0, .25, .5, .75, 1].map(t => ({x:lado * w, y:s.y, z:z0 + c * t, ox:lado, oz:0, s:c * t})); a3mVarre(F, S, a3mParapeito(-10, .56));
    for (const t of [.25, .5, .75]){ const z = z0 + c * t; a3mBloco(F, lado * (w + .2), s.y - .1, z, .7, .86, .7, 0, 1); a3mBloco(F, lado * (w + .2), s.y + .76, z, .84, .1, .84, 0, 1.1, 0); if (t !== .5) a3mPoe(J, 'peca', 'estandarte', lado * (w + .2), s.y + .82, z, Math.PI - lado * .5, 1.05); else a3mPoe(J, 'peca', 'busto', lado * (w + .2), s.y + .86, z, -lado * Math.PI / 2, 1.5); }
    /* guardiões nos quatro cantos, voltados para quem chega */
    for (const [z, est] of [[z0 + .9, ['leao', 'cavalo', 'leao', 'deus', 'leao'][i % 5]], [z1 - .9, ['hoplita', 'hoplita', 'deus', 'hoplita', 'cavalo'][i % 5]]]){ const x = lado * (w + 1.05); a3mBloco(F, x, s.y - 7, z, 1.9, 7.6, 1.9, 0, .9); a3mBloco(F, x, s.y + .6, z, 2.1, .16, 2.1, 0, 1.1, 0); a3mBloco(F, x, s.y + .56, z, 2.02, .05, 2.02, 0, 1, 0, 1); a3mPoe(J, 'peca', est, x, s.y + .82, z, Math.PI - lado * .35, est === 'leao' ? 1.25 : 1.2); } }
  for (const [z, d] of [[z0, -1], [z1, 1]]){ const S = [-w - .4, 0, w + .4].map(x => ({x, y:s.y, z, ox:0, oz:d, s:x + w})); a3mVarre(F, S, [[-.02, -.03, 1], [.06, -.03, 1, 0], [.06, -.34, .95, 0], [0, -.40, .7], [0, -10, .35]]); }
  const b = s.borda = a3mMalha(J, T, F, a3mMat(J, T, 'muro'), 'Contenção da arena'); b.receiveShadow = !J.leve; J.cena.add(b); return p;
}
function a3MundoColunas(J, lista){
  const R = a3dRuido(31); lista.forEach((c, i) => { const x = c.x + Math.sign(c.x) * .55; a3mPoe(J, 'peca', 'pedestal', x, c.y - 1.5, c.z, 0, 1.15, {ey:1.75}); a3mPoe(J, 'peca', R.aleat() < .6 ? 'coluna' : 'coluna_quebrada', x, c.y + .72, c.z, R.aleat() * 6, .86); });
}
/* ---------- terreno: crista com falésia de um lado e precipício do outro ----------
   Lado +x fica à esquerda da tela (paredão, pega o sol de frente); −x à direita (vão aberto, o sol e o horizonte). */
const A3M_OFF = [0, .45, 1, 1.7, 2.5, 3.4, 4.4, 5.5, 6.8, 8.2, 9.8, 11.6, 13.6, 16, 19, 22.5, 27, 32.5, 40, 50, 64, 84, 112];
function a3mTerreno(J, T){
  const M = J.mundo, D = M.D, R = a3dRuido(40 + J.nivel % 7), fimZ = J.fimZ, sC = J.seg[J.seg.length - 1], tpl = J.templo && typeof A3D_TEMPLO === 'object' ? A3D_TEMPLO.parede + 2.4 : 0, tFim = tpl ? A3D_TEMPLO.fundo + 3.5 : 1;
  const chao = z => a3dChao(J, Math.max(0, Math.min(z, fimZ)));
  const bordas = z => { if (z < 0) return [-3.4, 3.4, 0]; if (z > fimZ){ const w = Math.max(.6, (tpl || sC.meia + .4) * (z < fimZ + tFim ? 1 : 1 - (z - fimZ - tFim) / 6)); return [-w, w, 0]; }
    if (tpl && z > sC.z0 - 4.6) return [-tpl, tpl, 0]; const s = a3dSeg(J, z); if (s.t === 'via'){ const e = a3Eixo(s, z), w = a3Largura(s, z) + .38; return s.bif ? [-Math.abs(e) - w, Math.abs(e) + w, Math.abs(e)] : [e - w, e + w, 0]; }
    const w = s.meia + .38; return [-w, w, 0]; };
  /* forma da paisagem por trecho: [patamar, altura, corrida] à esquerda (E) e à direita (D) e a ravina sob as pontes */
  const forma = z => { const s = z < 0 ? null : z > fimZ ? 'fim' : a3dSeg(J, z); if (!s) return [4, 7, 12, 4, -15, 16, 0]; if (s === 'fim') return [2, 26, 24, 2, 20, 26, 0];
    if (s.t === 'escada') return [3, 11, 10, 2.6, -20, 13, 0]; if (s.t === 'arena') return [s.onda && s.onda.chefe ? 3 : 4.6, 13, 11, 3.6, -20, 15, 0];
    if (s.bif) return [5, 24, 14, 2, -12, 14, 15]; if (s.dupla) return [4, 20, 14, 2, -14, 14, 11]; if (s.arcos) return [3, 15, 9, 2.6, -18, 12, 0]; if (s.muralha) return [2.8, 17, 9, 4.4, 9, 9, 0];
    if (s.final) return [7, 13, 12, 6, -16, 16, 0]; return [11, 9, 16, 9, -17, 18, 0]; };
  const zA = -30, passo = 1.3, nz = Math.ceil((fimZ + 86 - zA) / passo), nO = A3M_OFF.length, NI = 9, nx = nO * 2 + NI, rows = nz + 1, bruta = [], par = [];
  for (let j = 0; j <= nz; j++) bruta.push(forma(zA + j * passo));
  for (let j = 0; j <= nz; j++){ const a = [0, 0, 0, 0, 0, 0, 0]; let n = 0; for (let k = -5; k <= 5; k++){ const f = bruta[Math.max(0, Math.min(nz, j + k))], w = 6 - Math.abs(k); n += w; for (let c = 0; c < 7; c++) a[c] += f[c] * w; } par.push(a.map(v => v / n)); }
  const X = new Float32Array(nx * rows), Y = new Float32Array(nx * rows), DD = new Float32Array(nx * rows), pads = [];
  const lado = (d, l, p, H0, r, x, z, y0, rav) => {
    const H = H0 * (.72 + .56 * R.fbm(z * .035 + 5, l * 7.7)), t = a3mS(p, p + r, d + (R.fbm(x * .13 + 9, z * .13) - .5) * 5 * a3mS(1.5, 5, d));
    let h = -.34 - .05 * Math.min(d, 4) + (R.fbm(x * .23, z * .23) - .5) * .85 * a3mS(1, 4.5, d) + H * t; h += (R.fbm(x * .10, z * .10 + 3) - .5) * Math.abs(H) * .42 * a3mS(.02, .35, t);
    const te = 2.7, q = h / te, f = Math.floor(q), w = .78 * a3mS(.03, .16, t); h += ((f + a3mS(.58, .98, q - f)) * te - h) * w;
    if (H > 0) h += a3mS(p + r + 3, 105, d) * 34 * (.35 + R.crista(x * .021, z * .021)) - (H > 6 ? 0 : 0); else h -= 12 * a3mS(p + r, 60, d);
    return y0 + h - rav * (H > 0 ? 1 - a3mS(p + 2, p + r + 5, d) : 1) * (.86 + .28 * R.fbm(x * .09, z * .09)); };
  const altura = (j, i) => { const z = zA + j * passo, [a, b] = bordas(z), P = par[j], y0 = chao(z), k = j * nx + i, rv = P[6]; let x, h, d;
    if (i < nO){ d = A3M_OFF[nO - 1 - i]; x = a - d; h = lado(d, -1, P[3], P[4], P[5], x, z, y0, rv); }
    else if (i >= nO + NI){ d = A3M_OFF[i - nO - NI]; x = b + d; h = lado(d, 1, P[0], P[1], P[2], x, z, y0, rv); }
    else { const t = (i - nO + 1) / (NI + 1); x = a + (b - a) * t; d = -1; h = y0 - 1.15 - rv * (.9 + .3 * R.fbm(x * .13, z * .13)); }
    if (z > fimZ + tFim){ const c = a3mS(fimZ + tFim, fimZ + 60, z); h += c * (22 + 26 * R.crista(x * .03, z * .03)); }
    X[k] = x; DD[k] = d; return h; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) Y[j * nx + i] = altura(j, i);
  /* altura na malha (interpolada): tudo o que é plantado assenta de verdade */
  M.altura = (x, z) => { const q = Math.max(0, Math.min(nz - .001, (z - zA) / passo)), j = Math.floor(q), f = q - j; const l = jj => { const o = jj * nx; let i = 0, b = nx - 1; while (b - i > 1){ const m = (i + b) >> 1; if (X[o + m] <= x) i = m; else b = m; } const t = Math.max(0, Math.min(1, (x - X[o + i]) / (X[o + i + 1] - X[o + i] || 1))); return Y[o + i] + (Y[o + i + 1] - Y[o + i]) * t; }; return l(j) + (l(j + 1) - l(j)) * f; };
  M.bordas = bordas; M.par = z => par[Math.max(0, Math.min(nz, Math.round((z - zA) / passo)))];
  /* terraços dos templos no alto do paredão */
  for (let z = 26, q = 0; z < fimZ - 10; z += 62, q++){ const b = bordas(z)[1], P = M.par(z), d = P[0] + P[2] + 7.5, x = b + d; if (x > 60) continue; const y = M.altura(x, z) + .4; pads.push({x, z, y, r:11, a:6.6, q}); }
  for (const p of pads) for (let j = Math.max(0, Math.floor((p.z - p.r - zA) / passo)); j <= Math.min(nz, Math.ceil((p.z + p.r - zA) / passo)); j++) for (let i = 0; i < nx; i++){ const k = j * nx + i, dd = Math.hypot(X[k] - p.x, zA + j * passo - p.z); if (dd < p.r) Y[k] += (p.y - .1 - Y[k]) * (1 - a3mS(p.a, p.r, dd)); }
  M.pads = pads;
  const pos = new Float32Array(nx * rows * 3), col = new Float32Array(nx * rows * 3), mix = new Float32Array(nx * rows * 2), idx = new Uint32Array(nz * (nx - 1) * 6); let o = 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++){ const k = j * nx + i, z = zA + j * passo; pos.set([X[k], Y[k], z], k * 3); if (j < nz && i < nx - 1){ const a = k, b = k + 1, c = k + nx, d = c + 1; if ((i + j) & 1) idx.set([a, c, b, b, c, d], o); else idx.set([a, c, d, a, d, b], o); o += 6; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals(); const N = g.attributes.normal.array;
  /* oclusão pelo horizonte dos vizinhos + tom largo; mistura: relva e magma */
  const viz = [[0, 2], [0, -2], [2, 0], [-2, 0], [0, 5], [0, -5], [5, 0], [-5, 0], [3, 3], [-3, 3], [3, -3], [-3, -3]];
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++){ const k = j * nx + i, x = X[k], y = Y[k], z = zA + j * passo; let oc = 0;
    for (const [dj, di] of viz){ const a = Math.max(0, Math.min(nz, j + dj)), b = Math.max(0, Math.min(nx - 1, i + di)), q = a * nx + b, l = Math.hypot(X[q] - x, (a - j) * passo) || 1, s = (Y[q] - y) / l; if (s > 0) oc += s / Math.sqrt(1 + s * s); }
    const ao = Math.max(.24, 1 - oc / viz.length * 1.75) * (DD[k] >= 0 && DD[k] < 1 ? .62 + .38 * DD[k] : 1), tm = R.fbm(x * .06, z * .06), q = .74 + .52 * tm, quente = (R.fbm(x * .11 + 20, z * .11) - .5) * .22;
    col.set([ao * q * (1 + quente), ao * q, ao * q * (1 - quente)], k * 3);
    mix[k * 2] = Math.max(0, Math.min(1, (R.fbm(x * .09 + 40, z * .09) - (D.denso > .8 ? .24 : .34)) * 2.6)) * Math.min(1, .35 + D.denso * .75) * (.45 + .55 * a3mS(.2, 2.2, DD[k]));
    mix[k * 2 + 1] = D.lava ? a3mS(.8, 4.5, DD[k]) * (.55 + .45 * a3mS(.45, .7, R.fbm(x * .05, z * .05 + 60))) : 0; }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('aMix', new T.BufferAttribute(mix, 2));
  const m = new T.Mesh(g, a3mMat(J, T, 'rocha')); m.name = 'Terreno do mundo'; m.frustumCulled = false; m.receiveShadow = !J.leve; m.userData.faixas = {zA, passo, nz, linha:(nx - 1) * 6}; J.cena.add(m); J.terreno = [m]; J.alturaEntorno = M.altura;
}
/* pináculos de rocha que saem do fundo (três formas, medida 1 × 1) */
function a3mPinaculos(J){
  const M = J.mundo; if (M.pecas.pina0) return;
  for (let s = 0; s < 3; s++){ const R = a3dRuido(70 + s), n = 18, k = 15, v = (n + 1) * k + 1, pos = new Float32Array(v * 3), idx = [], cor = new Uint8Array(v * 4), nor = new Int8Array(v * 4);
    for (let j = 0; j < k; j++) for (let i = 0; i <= n; i++){ const t = j / (k - 1), a = i % n / n * Math.PI * 2, c = Math.cos(a), se = Math.sin(a), est = (t * 7 + R.fbm(c * 1.5 + 5, se * 1.5 + 5)) % 1;
      const r = (1.12 - .42 * Math.pow(t, .8) + .22 * Math.pow(1 - t, 6)) * (.60 + .62 * R.crista(c * 1.3 + 4 + s, se * 1.3 + t * .8 + 4)) * (1 + .13 * (a3mS(.15, .8, est) - .5)) * (t > .97 ? .8 : 1), o = j * (n + 1) + i;
      pos.set([c * r, t * (.9 + .1 * R.fbm(c * 2 + 3, se * 2 + 3)), se * r], o * 3); const l = Math.round(255 * (.5 + .5 * t)); cor.set([255, 255, 255, l], o * 4); if (j && i){ const a_ = o, b = o - 1, c_ = o - n - 1, d = c_ - 1; idx.push(a_, c_, b, b, c_, d); } }
    const topo = v - 1; pos.set([0, .97, 0], topo * 3); cor.set([255, 255, 255, 255], topo * 4); for (let i = 1; i <= n; i++) idx.push(topo, (k - 1) * (n + 1) + i, (k - 1) * (n + 1) + i - 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.map((q, i) => i % 3 === 1 ? q * 3 : q), 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal.array; for (let i = 0; i < v; i++){ let a = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; if (i < (n + 1) * k && i % (n + 1) === n) a = [N[(i - n) * 3], N[(i - n) * 3 + 1], N[(i - n) * 3 + 2]]; nor.set(a.map(q => Math.round(q * 127)), i * 4); }
    M.pecas['pina' + s] = {v, pos, nor, cor, uv:null, mat:new Uint8Array(v * 4), idx:new Uint16Array(idx)}; g.dispose(); }
}
/* ---------- plantio ---------- */
const A3M_ESC = {oliva0:[.8, 1.15], oliva1:[.95, 1.35], cipreste:[.62, 1.12], pinheiro:[.72, 1.08], morta:[.85, 1.3], louro:[.7, 1.25], oleandro:[.75, 1.3], coral:[2.2, 4.2], relogio:[.75, 1.2], ampulheta:[.9, 1.35], cristal0:[1.1, 2.2], cristal1:[1.1, 2.4], basalto:[.9, 1.5], mao:[1.1, 1.9], navio:[.9, 1.2], corrente:[.8, 1.1], cogumelo:[.8, 1.6], ninho:[1, 1.5], coluna_quebrada:[.9, 1.2], capitel:[.9, 1.2], tambor:[.9, 1.3], anfora:[1, 1.6]};
function a3mPlantar(J, T){
  const M = J.mundo, D = M.D, R = a3dRuido(200 + J.nivel), al = () => R.aleat(), G = M.veg = {}, C = M.pecas.celulas, nomes = Object.keys(C), fimZ = J.fimZ - 4;
  const caro = J.leve ? .5 : 1, sorteio = L => { let t = 0; for (const q of L) t += q[1]; let r = al() * t; for (const q of L){ r -= q[1]; if (r <= 0) return q[0]; } return L[0][0]; };
  const incl = (x, z) => { const e = .7; return Math.hypot(M.altura(x + e, z) - M.altura(x - e, z), M.altura(x, z + e) - M.altura(x, z - e)) / (2 * e); };
  const tinta = (k = .14) => { const v = 1 + (al() - .5) * 2 * k, h = (al() - .5) * k; return [D.folha[0] * v * (1 + h), D.folha[1] * v, D.folha[2] * v * (1 - h)]; };
  const por = (g, x, y, z, e, ry, cor, cel) => (G[g] || (G[g] = [])).push({x, y, z, e, ry, cor, cel});
  const boca = (z, d) => J.arenas.some(a => (z > a.z0 - 8 && z < a.z0 + 2.5 || z > a.z1 - 3 && z < a.z1 + 4) && d < 7.5);
  const plantar = (k, x, z, y) => { const [a, b] = A3M_ESC[k] || [1, 1.2], e = a + (b - a) * al();
    if (k === 'leque'){ for (let i = 0; i < 2; i++) por('tufo', x + (al() - .5) * .8, y - .1, z + (al() - .5) * .8, 1.7 + al() * 1.9, al() * 6.3, [.2 + al() * 1.0, .25 + al() * .25, .45 + al() * .45].map(q => q * 1.1), 'leque'); return; }
    if (M.pecas[k + '_0'] || M.pecas[k] && M.pecas[k].uv) por(k, x, y - .08, z, e, al() * 6.3, k === 'morta' && D.carvao ? [.20, .16, .15] : tinta(), null);
    else a3mPoe(J, 'peca', k, x, y - .15, z, al() * 6.3, e, {rx:(al() - .5) * .16, rz:(al() - .5) * .16}); };
  /* árvores, arbustos e formações do domínio */
  for (let z = -10; z < fimZ + 30; z += 2.15) for (const l of [-1, 1]){
    const b = M.bordas(z)[l < 0 ? 0 : 1], P = M.par(z), larg = l > 0 ? P[0] + 2 : P[3] + 1.5;
    if (al() < .50 * D.denso + .12){ const d = 3.1 + al() * Math.max(2.5, larg - 2.2), x = b + l * d; if (!boca(z, d) && incl(x, z) < .75) plantar(sorteio(D.arvores), x, z, M.altura(x, z)); }
    if (l > 0 && al() < .42 * D.denso){ const d = P[0] + P[2] + 1 + al() * 16, x = b + d; if (incl(x, z) < .9) plantar(sorteio(D.arvores), x, z, M.altura(x, z)); }   /* no alto do paredão */
    for (let v = 0; v < (l > 0 ? 2 : 1); v++) if (D.arbustos.length && al() < .85 * D.denso){ const H = l > 0 ? P[1] : P[4], d = (l > 0 ? P[0] : P[3]) + (l > 0 ? P[2] : P[5]) * al() * (H > 0 ? .95 : .4), x = b + l * d, y = M.altura(x, z); if (!boca(z, d - 1)) plantar(al() < .16 && D.arvores[0][0] !== 'coral' ? sorteio(D.arvores) : sorteio(D.arbustos), x, z, y - .25); }   /* agarrados na escarpa */
    if (D.arbustos.length && al() < .55 * D.denso){ const d = 1.7 + al() * Math.max(1.5, larg - 1.5), x = b + l * d; if (!boca(z, d - 1.5) && incl(x, z) < .9) plantar(sorteio(D.arbustos), x, z, M.altura(x, z)); }
  }
  let q = J.nivel % 3; for (let z = 7; z < fimZ; z += 8.5 + al() * 5){ const l = q % 2 ? 1 : -1, b = M.bordas(z)[l < 0 ? 0 : 1], P = M.par(z), d = 3.4 + al() * Math.max(1.2, (l > 0 ? P[0] : P[3]) - 2.4), x = b + l * d, k = D.formas[q++ % D.formas.length]; if (boca(z, d) || incl(x, z) > 1.1) continue; const y = M.altura(x, z), [a, c] = A3M_ESC[k] || [1, 1.2];
    a3mPoe(J, 'peca', k, x, y - (k === 'corrente' ? -.3 : .18), z, k === 'mao' || k === 'relogio' || k === 'navio' ? (l > 0 ? -1 : 1) * (1.2 + al() * .7) : al() * 6.3, a + (c - a) * al(), {rx:(al() - .5) * .2, rz:(al() - .5) * .2}); }
  /* pedras: miúdas na beira, matacões e paredões escaneados colados na falésia */
  for (let z = -8; z < fimZ + 24; z += 1.25) for (const l of [-1, 1]){ if (al() < .38) continue; const b = M.bordas(z)[l < 0 ? 0 : 1], g = al() < .16, d = g ? 3.2 + al() * 9 : .75 + al() * al() * 7, x = b + l * d, y = M.altura(x, z), e = g ? 1.4 + al() * 2.6 : .28 + al() * al() * 1.1; if (g && boca(z, d - 2)) continue;
    a3mPoe(J, 'rocha', 'pedra' + Math.floor(al() * (g ? 5 : 3)), x, y - e * .14, z, al() * 6.3, e, {rx:(al() - .5) * .5, rz:(al() - .5) * .5, cor:[1, 1, 1].map(() => .82 + al() * .3), mix:[g ? .7 : .3, D.lava ? .35 : 0]}); }
  for (let z = 13, k = 0; z < fimZ + 34; z += 8.5 + al() * 5, k++) for (const l of [1, -1]){ const P = M.par(z), H = l > 0 ? P[1] : P[4], p = l > 0 ? P[0] : P[3], r = l > 0 ? P[2] : P[5]; if (l < 0 && H < 0 && al() < .45) continue; if (Math.abs(H) < 7) continue; const d = p + r * (H > 0 ? .34 : .30), x = M.bordas(z)[l < 0 ? 0 : 1] + l * d, n = 'falesia' + (k + (l > 0 ? 0 : 1)) % 3, e = 1.05 + al() * .75;
    a3mPoe(J, 'rocha', n, x, M.altura(x, z) - (H > 0 ? 1.6 : 4.2) * e, z, (H > 0 ? -l : l) * Math.PI / 2 + (al() - .5) * .7, e, {rx:(al() - .5) * .14, cor:[1, 1, 1].map(() => .9 + al() * .16), mix:[.8, D.lava ? .8 : 0]}); }
  /* tufos na beira do caminho */
  const cel = D.tufos.map(i => nomes[i]); for (let z = -9; z < fimZ + 8; z += .42 / (caro * (.35 + .65 * D.denso))) for (const l of [-1, 1]){ const b = M.bordas(z)[l < 0 ? 0 : 1], d = .55 + al() * al() * 8.5, x = b + l * d; if (R.fbm(x * .16 + 7, z * .16) < .38 && d > 1.4) continue; if (incl(x, z) > 1.0) continue; const c = cel[Math.floor(al() * cel.length)], flor = c === 'gazania' || c === 'asfodelo';
    por('tufo', x, M.altura(x, z) - .05, z, (c === 'leque' ? .9 : c === 'samambaia' ? .75 : c === 'gazania' ? .42 : .52) * (.75 + al() * .7), al() * 6.3, c === 'leque' ? [.95, .3 + al() * .3, .5] : flor ? [1, 1, 1] : tinta(.2), c); }
  /* malhas instanciadas */
  M.grupos = [];
  for (const k in G){ const L = G[k].sort((a, b) => a.z - b.z), n = L.length, mt = new Float32Array(n * 16), co = new Float32Array(n * 4), ce = k === 'tufo' ? new Float32Array(n * 4) : null, zs = new Float32Array(n), xs = new Float32Array(n), B = new T.Object3D();
    L.forEach((t, i) => { B.position.set(t.x, t.y, t.z); B.rotation.set(0, t.ry, 0); const as = t.cel ? (C[t.cel][4] || 1) : 1; B.scale.set(t.e * as, t.e, t.e * as); B.updateMatrix(); mt.set(B.matrix.elements, i * 16); co.set([...t.cor, t.y], i * 4); if (ce) ce.set(C[t.cel].slice(0, 4), i * 4); zs[i] = t.z; xs[i] = t.x; });
    const par = k === 'tufo' ? ['tufo'] : M.pecas[k + '_1'] ? [k + '_0', k + '_1'] : [k], ms = par.map((nome, lod) => { const P = M.pecas[nome], g = new T.BufferGeometry(), max = Math.min(n, k === 'tufo' ? 420 : lod ? 90 : par.length > 1 ? 16 : 64);
      g.setAttribute('position', new T.BufferAttribute(P.pos, 3)); const no = new Float32Array(P.v * 3); for (let i = 0; i < P.v; i++) for (let c = 0; c < 3; c++) no[i * 3 + c] = P.nor[i * 4 + c] / 127; g.setAttribute('normal', new T.BufferAttribute(no, 3)); g.setAttribute('uv', new T.BufferAttribute(P.uv, 2, true)); g.setAttribute('aCor', new T.BufferAttribute(P.cor, 4, true)); g.setIndex(new T.BufferAttribute(P.idx, 1));
      const ic = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); ic.setUsage(T.DynamicDrawUsage); g.setAttribute('iCor', ic); if (ce){ const q = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); q.setUsage(T.DynamicDrawUsage); g.setAttribute('iCel', q); }
      const m = new T.InstancedMesh(g, a3mMatFolha(J, T, k === 'tufo'), max); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.name = 'Flora ' + nome; m.receiveShadow = !J.leve && k !== 'tufo';
      if (!lod && k !== 'tufo' && !J.leve){ m.castShadow = true; m.customDepthMaterial = J.mundo.mat.sombra; } J.cena.add(m); return {m, max}; });
    M.grupos.push({k, n, mt, co, ce, zs, xs, ms, longe:k === 'tufo' ? 34 : par.length > 1 ? 118 : 70}); }
}
/* escolhe o que a câmera vê (a cada ~1 m andado ou 2° girados) */
function a3mVegetar(J){
  const M = J.mundo, c = J.cam; if (!M || !M.grupos || !c || M.dentro) return; a3mTrechos(J); const e = c.matrixWorld.elements, fx = -e[8], fz = -e[10], x0 = c.position.x, z0 = c.position.z, u = M.ult || (M.ult = [1e9, 0, 0, 0]);
  if (Math.abs(u[0] - x0) + Math.abs(u[1] - z0) < .9 && Math.abs(u[2] - fx) + Math.abs(u[3] - fz) < .035) return; M.ult = [x0, z0, fx, fz];
  const l = Math.hypot(fx, fz) || 1, ax = fx / l, az = fz / l, th = Math.tan(c.fov * Math.PI / 360) * c.aspect * 1.06, k = J.leve ? .6 : 1, perto = J.leve ? 15 : J.movel ? 21 : 30;
  for (const G of M.grupos){ const lim = G.longe * k, C = [0, 0]; let a = 0, b = G.n; while (a < b){ const m = (a + b) >> 1; if (G.zs[m] < z0 - 10) a = m + 1; else b = m; }
    for (let i = a; i < G.n && G.zs[i] < z0 + lim; i++){ const dx = G.xs[i] - x0, dz = G.zs[i] - z0, p = dx * ax + dz * az, q = Math.abs(dx * -az + dz * ax); if (p < -4 || p > lim || q > Math.max(p, 0) * th + 5.5) continue; const lod = G.ms.length > 1 && p > perto ? 1 : 0; let S = G.ms[lod], o = C[lod]; if (o >= S.max){ if (!lod && G.ms.length > 1 && C[1] < G.ms[1].max){ S = G.ms[1]; o = C[1]++; } else continue; } else C[lod]++;
      for (let v = 0; v < 16; v++) S.m.instanceMatrix.array[o * 16 + v] = G.mt[i * 16 + v]; for (let v = 0; v < 4; v++) S.m.geometry.attributes.iCor.array[o * 4 + v] = G.co[i * 4 + v]; if (G.ce) for (let v = 0; v < 4; v++) S.m.geometry.attributes.iCel.array[o * 4 + v] = G.ce[i * 4 + v]; }
    G.ms.forEach((S, i) => { S.m.count = C[i]; S.m.visible = C[i] > 0; S.m.instanceMatrix.needsUpdate = true; S.m.geometry.attributes.iCor.needsUpdate = true; if (G.ce) S.m.geometry.attributes.iCel.needsUpdate = true; }); }
}
/* perto: versão cheia; longe: leve; atrás ou além do ar: nada */
function a3mTrechos(J){
  const M = J.mundo; if (M.dentro || !M.trechos) return; const z = J.cam.position.z, lim = J.leve ? 84 : 150, perto = J.leve ? 6 : J.movel ? 20 : 34;
  for (const t of M.trechos){ const vis = t.z1 > z - 6 && t.z0 < z + lim, pt = t.z < z + perto && !(J.leve && t.z + A3M_TRECHO < z); t.o.visible = vis && (t.lv ? !pt : pt); if (t.caster) t.caster.visible = t.z < z + 26 && t.z + A3M_TRECHO > z - 8; }
}
/* dentro do templo final nada de fora aparece: sai da conta (e volta se o grupo voltar para fora) */
function a3mDentro(J){
  const M = J.mundo, q = !!(J.templo && J.h && !(J.salaOculta || []).length && J.h.z > J.seg[J.seg.length - 1].z0 - .5); if (q === !!M.dentro) return; M.dentro = q; M.ult = null;
  for (const o of [J.ceu, M.fundo, ...J.terreno]) o.visible = !q;
  if (q) for (const o of [...M.trechos.flatMap(t => [t.o, t.caster]), ...M.grupos.flatMap(g => g.ms.map(s => s.m))]) if (o) o.visible = false;
}
/* ---------- segundo plano: ilhas de rocha, templos, colossos e aqueduto sobre o vão ---------- */
function a3mSegundoPlano(J){
  const M = J.mundo, D = M.D, R = a3dRuido(90 + J.nivel), al = () => R.aleat(), chao = z => a3dChao(J, Math.max(0, Math.min(z, J.fimZ))), fimZ = J.fimZ; a3mPinaculos(J); let q = J.nivel;
  for (const p of M.pads) a3mPoe(J, 'peca', 'templo', p.x, p.y, p.z, -.5 + al() * .5 + (p.q % 2 ? Math.PI / 2 : 0), 1.15);
  for (let z = 18; z < fimZ + 60; z += 21 + al() * 9, q++){
    const b = M.bordas(Math.min(z, fimZ))[0], x = b - 30 - al() * 34, y = chao(z), topo = y - 5 + al() * 11, r = 5.5 + al() * 5, h = topo - (y - 34); a3mPoe(J, 'rocha', 'pina' + q % 3, x, y - 34, z, al() * 6, r, {ey:h / r / .95, cor:[1, 1, 1].map(() => .85 + al() * .2), mix:[.9, D.lava ? .9 : 0]});
    if (q % 3 === 0) a3mPoe(J, 'peca', 'templo', x, topo - .9, z, al() * 3, Math.min(1.05, r / 7.5)); else if (q % 3 === 1){ for (let i = 0; i < 3; i++) a3mPoe(J, 'peca', i ? 'coluna' : 'coluna_quebrada', x + (i - 1) * 2, topo - .5, z + al(), al() * 6, 1.25); } }
  /* colosso: um por prova, de pé no vão, olhando para o caminho */
  J.arenas.forEach((s, i) => { if (i % 2 || s.onda && s.onda.chefe && J.templo) return; const x = -(s.meia + 30 + al() * 6), z = s.z1 + 26; const e = ['colosso', 'cavalo', 'leao'][(J.nivel + i / 2) % 3]; a3mPoe(J, 'peca', e, x, s.y - (e === 'leao' ? 9 : 12), z, (e === 'colosso' ? 2.75 : e === 'cavalo' ? 1.9 : 2.5) + al() * .3, e === 'leao' ? 11 : 11.5); a3mPoe(J, 'rocha', 'pina1', x, s.y - 44, z, 1, 11, {ey:2.95, cor:[.9, .9, .9], mix:[.7, 0]}); });
  /* aqueduto ao longe, atravessando o vão */
  for (let k = 0; k < 2; k++){ const z0 = 34 + k * 150; if (z0 > fimZ - 30) break; const y = chao(z0) + 1.5; for (let i = 0; i < 13; i++){ if (i === 7 || i === 8) continue; a3mPoe(J, 'peca', 'arco', -62 - i * 3.2, y, z0 + i * 13.0, Math.atan2(-13.0, -3.2) + Math.PI, 1.5); } }
  if (J.dominioTema && J.dominioTema.id === 'hecatonquiro') for (let z = 40; z < fimZ; z += 58){ const b = M.bordas(z)[0]; for (let i = 0; i < 3; i++) a3mPoe(J, 'peca', 'corrente', b - 14 - i * 21, chao(z) + 9 - i * 2.5, z + 6, 0, 1.75); }
}
/* ---------- entorno: substitui a3dEntorno quando o mundo novo carregou ---------- */
function a3MundoEntorno(J, T){
  const M = J.mundo, U = a3mU(J, T); a3mCeu(J, T);
  /* patamar antes do primeiro degrau */
  const g = new T.PlaneGeometry(6.1, 15, 1, 1); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) g.attributes.uv.setXY(i, P.getX(i), P.getZ(i)); const pr = a3mPiso(J, T, g, ''); pr.position.set(0, 0, -7.5);
  const F = a3mFaixa(); for (const l of [-1, 1]) a3mVarre(F, [-15, -7, 0].map(z => ({x:l * 3.05, y:0, z, ox:l, oz:0, s:z + 15})), a3mParapeito(-6, .42)); const mu = a3mMalha(J, T, F, a3mMat(J, T, 'muro'), 'Guarda do patamar'); J.cena.add(mu); M.blocos = [{o:mu, z0:-15, z1:0}, {o:pr, z0:-15, z1:0}];
  a3mTerreno(J, T); a3mPlantar(J, T); a3mSegundoPlano(J); a3mFecharLotes(J, T);
  J.atualizaVale = () => { a3mDentro(J); a3mVegetar(J); };
  let t = 0, base = null, calor = 0;
  return {
    atualizar(dt){ t += dt; U.uT.value = t; U.arK.value = M.D.ar * (J.leve ? .64 : 1); const H = J.h, c = J.cam && J.cam.position; if (!c) return;
      U.uCamP.value.copy(c); if (H) U.uH.value.set(H.x, H.y + 1.0, H.z); J.ceu.position.copy(c); const y = a3dChao(J, Math.max(0, Math.min(c.z + 24, J.fimZ))); M.nivel = M.nivel == null ? y : M.nivel + (y - M.nivel) * Math.min(1, dt * .8); M.fundo.position.set(c.x, M.nivel - (M.D.baixo === 'mar' ? 12.5 : 13.5), c.z + 40);
      if (base == null || J.sol.intensity < base) base = J.sol.intensity; const u = J.ceu.material.uniforms; u.raio.value = Math.max(0, Math.min(1, (J.sol.intensity / (base || 1) - 1) / 2.6)); u.calor.value += (calor - u.calor.value) * Math.min(1, dt); },
    fase(n){ calor = n === 3 ? .55 : .28; }
  };
}
/* luz e ar do domínio (as intensidades finais ainda passam por A3D_SOL) */
function a3MundoLuz(J, T){
  const D = J.mundo.D; J.cena.fog.color.setHex(D.nevoa); J.cena.background = new T.Color(D.nevoa); J.cena.fog.near = 20; J.cena.fog.far = D.ar * 2.1; J.nevoaMundo = [20, D.ar * 2.1];
  J.sol.color.copy(a3mCor(T, D.sol)); J.sol.intensity = .86 * D.solF; J.hemi.color.copy(a3mCor(T, D.hemi)); J.hemi.groundColor.copy(a3mCor(T, D.hemiB)); J.hemi.intensity = D.hemiF * 1.45; J.contra.color.copy(a3mCor(T, D.contra)); J.contra.intensity = D.contraF * 1.5; J.r.toneMappingExposure = D.exp;
}
