/* =========================================================
   ASCENSÃO 3D — ENTORNO (v0.13). A escadaria deixa de flutuar no vazio: ela sobe a crista de uma
   montanha do Submundo ao entardecer.
   · Esquerda: encosta rochosa em terraços, com pedras, colunas quebradas e templos em ruína.
   · Direita: o abismo. Penhascos que somem em camadas de névoa, brilho de brasa lá embaixo,
     templos em patamares mais baixos ligados por escadarias, pináculos de rocha e um TITÃ de pedra
     acorrentado ao lado do Portão do Guardião.
   · Atmosfera: céu de crepúsculo, neblina longa (antes ela fechava a 58 m e escondia tudo) e brasas subindo.
   Tudo é geometria original do jogo, feita por código. Para caber no celular: poucas malhas mescladas,
   cor por vértice e luz por vértice (Lambert). O que está mais perto do caminho recebeu mais cuidado,
   porque a câmera do celular em pé vê uma faixa estreita.
   ========================================================= */
const a3dSuave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ruído de valor determinístico (mesmo cenário em toda partida) */
function a3dRuido(semente = 7){
  const p = new Uint8Array(512); let s = semente * 7919 + 13;
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--){ s = (s * 16807) % 2147483647; const j = s % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const h = (x, z) => p[(p[x & 255] + (z & 255)) & 511] / 255;
  const n = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = h(xi, zi), b = h(xi + 1, zi), c = h(xi, zi + 1), d = h(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, z, o = 4) => { let t = 0, a = .5, f = 1, m = 0; for (let i = 0; i < o; i++){ t += a * n(x * f + i * 17.3, z * f - i * 9.1); m += a; f *= 2.03; a *= .5; } return t / m; };
  const crista = (x, z, o = 4) => { let t = 0, a = .5, f = 1, m = 0; for (let i = 0; i < o; i++){ t += a * (1 - Math.abs(2 * n(x * f + i * 5.7, z * f + i * 3.3) - 1)); m += a; f *= 2.03; a *= .5; } return t / m; };
  let r = semente * 104729 + 7;
  const aleat = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  return {n, fbm, crista, aleat};
}

/* cores por vértice são escritas em sRGB (como as cores do jogo); a cena trabalha em linear */
function a3dLinear(a){ for (let i = 0; i < a.length; i++){ const c = a[i]; a[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); } }
/* junta várias peças (geometria + matriz + cor) numa malha só: uma chamada de desenho */
function a3dJuntar(T, pecas){
  let n = 0;
  const gs = pecas.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); g.applyMatrix4(p.m); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  gs.forEach((g, i) => {
    const c = pecas[i].cor, k = g.attributes.position.count, P = g.attributes.position.array, esc = pecas[i].escurece;
    pos.set(P, o * 3); nor.set(g.attributes.normal.array, o * 3);
    for (let v = 0; v < k; v++){
      /* oclusão falsa: a parte de baixo de cada peça um pouco mais escura */
      const f = esc ? 1 - esc.forca * (1 - a3dSuave(esc.y0, esc.y1, P[v * 3 + 1])) : 1;
      col[(o + v) * 3] = c.r * f; col[(o + v) * 3 + 1] = c.g * f; col[(o + v) * 3 + 2] = c.b * f;
    }
    o += k; g.dispose();
  });
  a3dLinear(col);
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(col, 3));
  return out;
}

/* texturas pintadas por código (canvas): brilho redondo e névoa que emenda nas bordas */
function a3dTexBrilho(T, cores){
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); cores.forEach(([p, cor]) => g.addColorStop(p, cor));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t;
}
function a3dTexNevoa(T, R){
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  for (let i = 0; i < 70; i++){
    const px = R.aleat() * N, py = R.aleat() * N, r = 18 + R.aleat() * 60, a = .05 + R.aleat() * .12;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]){
      const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2);
    }
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

function a3dEntorno(J, T, imgs){
  const cena = J.cena, R = a3dRuido(11), fimZ = J.fimZ, yFim = J.seg[J.seg.length - 1].y;
  const chao = z => a3dChao(J, Math.max(0, Math.min(z, fimZ)));
  /* largura da obra (escada/patamar) em cada z: o terreno começa na borda dela */
  const borda = z => { if (z < 0) return 3.05; if (z > fimZ) return Math.max(0, 11.3 * (1 - (z - fimZ) / 5)); const s = a3dSeg(J, z); return s.t === 'arena' ? s.meia + .3 : 3.05; };
  const segPorNome = n => J.seg.filter(s => s.t === 'arena')[n];
  const A3a = segPorNome(2);   /* Portão do Guardião: onde fica o titã */

  /* ---------- atmosfera ---------- */
  cena.background = new T.Color(0x3a2638);
  cena.fog = new T.Fog(0x4a3044, 24, 150);
  const ceu = new T.Mesh(new T.SphereGeometry(175, 32, 16), new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{cTopo:{value:new T.Color(0x171328)}, cHor:{value:new T.Color(0x6e3c4c)}, cBaixo:{value:new T.Color(0x2c1f30)}, cSol:{value:new T.Color(0xff9a5a)}, dSol:{value:new T.Vector3(1, .1, .45).normalize()}},
    vertexShader:'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader:`uniform vec3 cTopo, cHor, cBaixo, cSol, dSol; varying vec3 vP;
      void main(){ vec3 d = normalize(vP - cameraPosition); float h = d.y;
        vec3 c = mix(cHor, cTopo, smoothstep(0.0, 0.55, h)); c = mix(c, cBaixo, smoothstep(0.0, -0.3, h));
        float s = max(dot(d, dSol), 0.0); c += cSol * (pow(s, 5.0) * 0.5 + pow(s, 90.0) * 1.1) * smoothstep(-0.25, 0.1, h);
        gl_FragColor = vec4(c, 1.0); }`
  }));
  ceu.renderOrder = -10; cena.add(ceu); J.ceu = ceu;

  /* patamar de pedra antes do primeiro degrau (a câmera vê o chão atrás do Hades no começo) */
  const praca = new T.Mesh(new T.BoxGeometry(6.1, 1.2, 14), J.marm ? J.marm([1.2, 2.8]) : new T.MeshLambertMaterial({color:0x8a8276}));
  praca.position.set(0, -.6, -7); praca.receiveShadow = true; cena.add(praca);

  /* ---------- patamares onde ficam os templos (o terreno se aplaina neles) ---------- */
  const tB = [ /* abaixo do caminho, no abismo (dentro da faixa que o celular em pé enxerga) */
    {x:13.5, z:16, y:-3.2, r:7.5, rot:-.35, esc:1.05, ruina:.25},
    {x:14.5, z:36, y:-1.5, r:7, rot:.25, esc:.95, ruina:.45},
    {x:15.5, z:78, y:4.2, r:8, rot:-.2, esc:1.15, ruina:.15},
  ];
  const tC = [ /* acima do caminho, na encosta */
    {x:-14.5, z:25, y:6.4, r:6.5, rot:.4, esc:.9, ruina:.55},
    {x:-17, z:58, y:11.6, r:7, rot:-.3, esc:1, ruina:.35},
    {x:-16, z:86, y:15.8, r:7.5, rot:.2, esc:1.1, ruina:.2},
  ];
  const pads = [...tB, ...tC];
  /* trilhas de degraus entre o caminho e os templos: o terreno ganha um leito de rocha por baixo delas */
  const naBorda = (z, lado = 1) => [lado * (borda(z) + .4), chao(z) - .05, z];
  const rotas = [
    [naBorda(9.5), [11.4, .2, 8.4], [12.2, -2.9, 12.2]],
    [[15.4, -2.9, 19.6], [17.2, -2.4, 26], [15.8, -1.6, 32.2]],
    [naBorda(69), [9.5, 6.6, 71.5], [12.5, 4.5, 74.4]],
    [naBorda(22, -1), [-8, 4.6, 23.2], [-11.2, 6.1, 24.4]],
    [naBorda(56, -1), [-11, 10, 56.4], [-13.4, 11.3, 57.8]],
    [naBorda(84, -1), [-14.2, 14.2, 82.6]],
  ];
  rotas.forEach(r => { for (let k = 0; k < r.length - 1; k++){ const a = r[k], b = r[k + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5);
    for (let i = 0; i <= n; i++){ const q = i / n; pads.push({x:a[0] + (b[0] - a[0]) * q, z:a[2] + (b[2] - a[2]) * q, y:a[1] + (b[1] - a[1]) * q - .1, r:2.4}); } } });

  /* ---------- terreno: duas encostas (esquerda sobe, direita cai no abismo) ---------- */
  const altura = (lado, d, x, z) => {
    const y0 = chao(z) - .05;
    let h;
    if (lado < 0){
      const sobe = 46 * Math.pow(a3dSuave(2.4, 72, d), 1.15);
      const rugas = (R.crista(x * .05, z * .05) - .55) * 13 * a3dSuave(5, 32, d);
      const miudo = (R.fbm(x * .32, z * .32) - .5) * 1.1 * a3dSuave(.5, 3, d);
      h = y0 - .2 * Math.min(d, 2.4) + sobe + rugas + miudo;
      if (d > 6){ const t = 3.4, q = (h - y0) / t, f = q - Math.floor(q), ter = y0 + (Math.floor(q) + a3dSuave(.62, 1, f)) * t; h += (ter - h) * .6 * a3dSuave(6, 13, d); }
    } else {
      const cai = 33 * a3dSuave(2.1, 12.5, d) * (1 - .3 * R.fbm(z * .05, 3.7));
      const longe = 52 * a3dSuave(50, 118, d) * (.4 + .85 * R.crista(x * .022, z * .022));
      const rugas = (R.fbm(x * .11, z * .11) - .5) * 11 * a3dSuave(2.4, 11, d);
      const miudo = (R.fbm(x * .32, z * .32) - .5) * 1.1 * a3dSuave(.5, 3, d);
      h = y0 - .3 * Math.min(d, 2.1) - cai + longe + rugas + miudo;
    }
    /* atrás do templo final a montanha sobe até o cume e fecha o abismo */
    const cume = a3dSuave(fimZ + 1, fimZ + 60, z);
    if (cume > 0) h += cume * (14 + 20 * a3dSuave(-12, 12, x)) * (.75 + .5 * R.crista(x * .035, z * .035));   /* contínuo em x = 0: os dois lados se encontram */
    for (const p of pads){ const dd = Math.hypot(x - p.x, z - p.z); if (dd < p.r){ const k = 1 - a3dSuave(p.r * .5, p.r, dd); h += (p.y - .3 - h) * k; } }
    return h;
  };
  J.alturaEntorno = (x, z) => { const e = borda(z), lado = x < 0 ? -1 : 1, d = Math.abs(x) - e; return d < 0 ? chao(z) : altura(lado, d, x, z); };
  const cores = {rochaC:new T.Color(0x8c7a6c), rochaE:new T.Color(0x3c3238), po:new T.Color(0x7f6d58), mato:new T.Color(0x56503a), fundo:new T.Color(0x1d1722), brasa:new T.Color(0x6a2c22)};
  const tmp = new T.Color();
  const terreno = lado => {
    const nx = 64, nz = 160, zA = -24, zB = fimZ + 95, g = new T.PlaneGeometry(1, 1, nx, nz), P = g.attributes.position;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++){
      const v = j * (nx + 1) + i, z = zA + (zB - zA) * j / nz, u = i / nx, d = 125 * Math.pow(u, 1.6), x = lado * (borda(z) + d);
      P.setXYZ(v, x, altura(lado, d, x, z), z);
    }
    /* o PlaneGeometry nasce virado para +z; com os vértices reescritos, a face de cima depende do lado */
    if (lado < 0){ const I = g.index.array; for (let k = 0; k < I.length; k += 3){ const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } }
    g.computeVertexNormals();
    const N = g.attributes.normal, col = new Float32Array(P.count * 3);
    for (let v = 0; v < P.count; v++){
      const x = P.getX(v), y = P.getY(v), z = P.getZ(v), ny = N.getY(v), rel = y - chao(z);
      tmp.copy(cores.rochaE).lerp(cores.rochaC, .25 + .75 * R.fbm(x * .16 + 3, z * .16));
      const plano = a3dSuave(.74, .92, ny);
      if (plano > 0) tmp.lerp(R.fbm(x * .09, z * .09 + 7) > .56 && lado < 0 ? cores.mato : cores.po, plano * .8);
      tmp.lerp(cores.fundo, a3dSuave(-3, -22, rel) * .85);
      tmp.lerp(cores.brasa, a3dSuave(-20, -34, rel) * .55);
      col[v * 3] = tmp.r; col[v * 3 + 1] = tmp.g; col[v * 3 + 2] = tmp.b;
    }
    a3dLinear(col);
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.Mesh(g, new T.MeshLambertMaterial({vertexColors:true}));
    m.receiveShadow = true; cena.add(m); return m;
  };
  J.terreno = [terreno(-1), terreno(1)];

  /* ---------- peças mescladas: pedras, ruínas, templos, escadarias, pináculos, titã e correntes ---------- */
  const pecas = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S3 = new T.Vector3();
  const cor = h => new T.Color(h);
  const marmore = () => new T.Color(0xcbbfab).multiplyScalar(.82 + R.aleat() * .2);
  const pedra = () => tmp.copy(cores.rochaE).lerp(cores.rochaC, .3 + R.aleat() * .6).clone();
  const peca = (g, x, y, z, c, o = {}) => {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(E); S3.set(o.sx || 1, o.sy || 1, o.sz || 1);
    const m = new T.Matrix4().compose(V.set(x, y, z), Q, S3); if (o.pai) m.premultiply(o.pai);
    pecas.push({g, m, cor:c, escurece:o.escurece});
  };
  const caixa = new T.BoxGeometry(1, 1, 1), bola = new T.IcosahedronGeometry(1, 1), rocha = new T.DodecahedronGeometry(1, 0);
  const coluna = new T.CylinderGeometry(.32, .36, 1, 12), tambor = new T.CylinderGeometry(.36, .36, 1, 12);

  /* pedras soltas e colunas quebradas nas bordas do caminho */
  for (let z = -2; z < fimZ + 2; z += 1.6){
    for (const lado of [-1, 1]){
      if (R.aleat() < .35) continue;
      const d = .6 + R.aleat() * (lado < 0 ? 5 : 2.2), x = lado * (borda(z) + d), y = J.alturaEntorno(x, z), s = .25 + R.aleat() * .75;
      peca(rocha, x, y + s * .2, z, pedra(), {sx:s * (1 + R.aleat() * .6), sy:s * .6, sz:s, ry:R.aleat() * 6, rx:R.aleat() * .4});
    }
  }
  for (let z = 3; z < fimZ - 2; z += 4.5 + R.aleat() * 4){
    const lado = R.aleat() < .6 ? -1 : 1, d = 1.6 + R.aleat() * (lado < 0 ? 4.5 : 1.2), x = lado * (borda(z) + d), y = J.alturaEntorno(x, z) - .1;
    if (R.aleat() < .35){ /* tambor caído, deitado no chão */
      const r = R.aleat() * 3; peca(tambor, x, y + .3, z, marmore(), {sy:1.3 + R.aleat(), rz:Math.PI / 2, ry:r, escurece:{y0:y, y1:y + .7, forca:.35}});
    } else {
      const h = .7 + R.aleat() * 2.6;
      peca(coluna, x, y + h / 2, z, marmore(), {sy:h, rz:(R.aleat() - .5) * .12, escurece:{y0:y, y1:y + 1.2, forca:.4}});
      if (h > 2.2 && R.aleat() < .5) peca(caixa, x, y + h + .1, z, marmore(), {sx:.85, sy:.2, sz:.85, ry:R.aleat()});
      peca(rocha, x + .5, y + .1, z + .3, marmore(), {sx:.35, sy:.22, sz:.3, ry:R.aleat() * 6});   /* lasca */
    }
  }

  /* templo grego simples (original): base em degraus, colunatas, arquitrave e frontão; "ruina" tira colunas e telhado */
  const templo = t => {
    const pai = new T.Matrix4().compose(new T.Vector3(t.x, t.y - .3, t.z), new T.Quaternion().setFromEuler(new T.Euler(0, t.rot, 0)), new T.Vector3(t.esc, t.esc, t.esc));
    const W = 5.6, L = 8.4, hc = 3.4, base = 1.05, mc = marmore();
    for (let k = 0; k < 3; k++) peca(caixa, 0, .175 + k * .35, 0, mc.clone().multiplyScalar(.92 - k * .03), {sx:W + 1.4 - k * .45, sy:.35, sz:L + 1.4 - k * .45, pai, escurece:{y0:t.y - .4, y1:t.y + .6, forca:.4}});
    const pos = [];
    for (let i = 0; i < 5; i++){ const x = -W / 2 + .45 + i * (W - .9) / 4; pos.push([x, -L / 2 + .45], [x, L / 2 - .45]); }
    for (let i = 1; i < 5; i++){ const z = -L / 2 + .45 + i * (L - .9) / 5; pos.push([-W / 2 + .45, z], [W / 2 - .45, z]); }
    let caidas = 0;
    pos.forEach(([x, z]) => {
      const some = R.aleat() < t.ruina, h = some ? hc * (.2 + R.aleat() * .5) : hc;
      if (some) caidas++;
      peca(coluna, x, base + h / 2, z, marmore(), {sy:h, sx:1.05, sz:1.05, pai});
      if (!some) peca(caixa, x, base + hc + .1, z, mc, {sx:.8, sy:.2, sz:.8, pai});
    });
    const inteiro = caidas < pos.length * .3;
    peca(caixa, 0, base + hc + .45, inteiro ? 0 : -L * .22, mc, {sx:W + .2, sy:.5, sz:inteiro ? L + .2 : L * .55, pai});
    if (inteiro){ /* frontão: prisma triangular deitado */
      const r = (W + .5) / Math.sqrt(3);
      peca(new T.CylinderGeometry(r, r, L + .3, 3, 1), 0, base + hc + .7 + r * .18, 0, mc.clone().multiplyScalar(.9), {rx:-Math.PI / 2, sy:1, sz:.36, pai});
    }
    /* braseiros na frente: brilho entra na lista de fogos distantes */
    for (const sx of [-1, 1]){ V.set(sx * (W / 2 + .3), base + .9, -L / 2 - .6).applyMatrix4(pai); fogosLonge.push(V.clone()); peca(tambor, 0, 0, 0, cor(0x4a3a2e), {sx:.5, sy:.8, sz:.5, pai:new T.Matrix4().makeTranslation(V.x, V.y - .45, V.z)}); }
  };
  const fogosLonge = [];
  [...tB, ...tC].forEach(templo);

  /* escadarias entre os patamares (degraus seguem a reta; um ponto do meio faz o zigue-zague) */
  const degraus = (pts, larg = 1.5) => {
    for (let k = 0; k < pts.length - 1; k++){
      const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], hz = Math.hypot(dx, dz);
      const n = Math.max(2, Math.ceil(Math.max(hz / .55, Math.abs(dy) / .26))), rot = Math.atan2(dx, dz);
      for (let i = 0; i < n; i++){ const q = (i + .5) / n; peca(caixa, a[0] + dx * q, a[1] + dy * q - .16, a[2] + dz * q, marmore(), {sx:larg, sy:.32, sz:Math.max(.55, hz / n * 1.15), ry:rot}); }
    }
  };
  rotas.forEach(r => degraus(r));

  /* pináculos de rocha subindo do abismo */
  const pinaculo = (x, z, topo, r) => {
    const h = topo + 46, g = new T.CylinderGeometry(r * .28, r, h, 7, 6), P = g.attributes.position;
    for (let v = 0; v < P.count; v++){ const yy = P.getY(v), k = .75 + .5 * R.n(P.getX(v) * 1.3 + x, yy * .25 + z); P.setX(v, P.getX(v) * k); P.setZ(v, P.getZ(v) * k); }
    g.computeVertexNormals();
    peca(g, x, topo - h / 2, z, pedra(), {ry:R.aleat() * 6, escurece:{y0:topo - 30, y1:topo - 2, forca:.6}});
    if (R.aleat() < .5) peca(coluna, x, topo + .9, z, marmore(), {sy:1.8, sx:1.4, sz:1.4});
  };
  const pinas = [[24, 6, -2, 3.2], [30, 24, 1, 4], [42, 34, -3, 5], [27, 44, 3, 3.5], [36, 70, 4, 4.5], [26, 92, 8, 3.8], [48, 58, 0, 6], [55, 20, -6, 6], [33, 108, 12, 5]]
    .map(([x, z, t, r]) => { const topo = chao(z) + t - 4; pinaculo(x, z, topo, r); return {x, z, topo}; });
  const topoPina = (x, z) => { const p = pinas.find(q => q.x === x && q.z === z); return new T.Vector3(x, p.topo + .6, z); };

  /* TITÃ de pedra acorrentado, de frente para quem sobe, com a espada cravada no abismo */
  const tit = {x:A3a ? A3a.meia + 11.5 : 19.5, z:A3a ? A3a.z1 - 1 : 62, rot:-.32};
  tit.y = (A3a ? A3a.y : 9) + 2.2 - 48;
  const u = 6, paiT = new T.Matrix4().compose(new T.Vector3(tit.x, tit.y, tit.z), new T.Quaternion().setFromEuler(new T.Euler(0, tit.rot, 0)), new T.Vector3(1, 1, 1));
  const ped = () => new T.Color(0x56505a).multiplyScalar(.85 + R.aleat() * .25);
  const entre = (a, b, r1, r2, c) => { /* cilindro de a até b (coordenadas do titã) */
    const va = new T.Vector3(...a).multiplyScalar(u), vb = new T.Vector3(...b).multiplyScalar(u), meio = va.clone().add(vb).multiplyScalar(.5), dir = vb.clone().sub(va), L = dir.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()), m = new T.Matrix4().compose(meio, q, new T.Vector3(1, 1, 1)).premultiply(paiT);
    pecas.push({g:new T.CylinderGeometry(r2 * u, r1 * u, L, 10), m, cor:c || ped()});
  };
  const pT = (g, x, y, z, c, o = {}) => peca(g, x * u, y * u, z * u, c || ped(), Object.assign({pai:paiT}, o));
  for (const s of [-1, 1]){
    entre([s * .55, 0, 0], [s * .6, 3.6, 0], .3, .42);                                 /* pernas */
    pT(caixa, s * .55, .9, -.05, null, {sx:.78 * u, sy:1.5 * u, sz:.78 * u});           /* grevas */
    pT(caixa, s * .55, .17, -.25, null, {sx:.72 * u, sy:.34 * u, sz:1.1 * u});          /* pés */
    pT(bola, s * 1.32, 6.72, 0, null, {sx:.78 * u, sy:.46 * u, sz:.66 * u});            /* ombreiras */
    entre([s * 1.36, 6.5, 0], [s * 1.25, 5.2, -.55], .33, .38);                         /* braço */
    entre([s * 1.25, 5.2, -.55], [s * .3, 4.92, -1.02], .28, .32);                      /* antebraço */
    pT(bola, s * .28, 4.92, -1.05, null, {sx:.34 * u, sy:.34 * u, sz:.34 * u});         /* mãos no pomo */
  }
  pT(new T.CylinderGeometry(.95, 1.32, 1, 12), 0, 3.95, 0, null, {sx:u, sy:1.15 * u, sz:u});       /* saia de placas */
  pT(new T.CylinderGeometry(1, 1, 1, 12), 0, 4.55, 0, cor(0x3e3842), {sx:1.02 * u, sy:.3 * u, sz:.7 * u});   /* cinto */
  pT(new T.CylinderGeometry(1.22, .95, 1, 10), 0, 5.8, 0, null, {sx:u, sy:2.3 * u, sz:.64 * u});   /* tronco */
  pT(caixa, 0, 5.85, -.6, cor(0x4a444e), {sx:.24 * u, sy:1.5 * u, sz:.22 * u});                    /* quilha do peitoral */
  pT(new T.CylinderGeometry(.32, .36, 1, 10), 0, 7.08, 0, null, {sx:u, sy:.45 * u, sz:u});         /* pescoço */
  pT(bola, 0, 7.55, -.08, null, {sx:.47 * u, sy:.55 * u, sz:.52 * u, rx:.3});                       /* elmo (cabeça baixa) */
  pT(caixa, 0, 7.62, -.5, cor(0x2c262e), {sx:.5 * u, sy:.2 * u, sz:.1 * u, rx:.3});                 /* fenda do visor */
  pT(caixa, 0, 8.12, .12, null, {sx:.13 * u, sy:.5 * u, sz:1.25 * u, rx:.3});                       /* crista */
  /* espada: pomo, punho, guarda e lâmina cravada */
  const aco = cor(0x3a3640);
  pT(bola, 0, 5.42, -1.05, aco, {sx:.22 * u, sy:.22 * u, sz:.22 * u});
  pT(tambor, 0, 4.95, -1.05, aco, {sx:.32 * u, sy:.8 * u, sz:.32 * u});
  pT(caixa, 0, 4.48, -1.05, aco, {sx:1.75 * u, sy:.22 * u, sz:.3 * u});
  pT(caixa, 0, 2.15, -1.05, cor(0x4a4650), {sx:.42 * u, sy:4.5 * u, sz:.1 * u});
  /* olhos em brasa (fora da malha mesclada: não recebem luz) */
  const olhos = new T.Group(); olhos.applyMatrix4(paiT); cena.add(olhos);
  const olhoMat = new T.SpriteMaterial({map:a3dTexBrilho(T, [[0, 'rgba(255,220,160,1)'], [.25, 'rgba(255,120,40,.9)'], [1, 'rgba(255,60,20,0)']]), transparent:true, depthWrite:false, blending:T.AdditiveBlending, fog:false});
  for (const s of [-1, 1]){ const o = new T.Sprite(olhoMat); o.position.set(s * .16 * u, 7.62 * u, -.56 * u); o.scale.set(1.3, 1.3, 1); olhos.add(o); }
  J.olhosTita = olhoMat;

  /* correntes: elos alternados seguindo uma curva que cede no meio */
  const elo = new T.TorusGeometry(.5, .13, 5, 10);
  const corrente = (a, b, folga, tam = 1.1) => {
    const L = a.distanceTo(b), n = Math.ceil(L / (tam * .78)), ferro = cor(0x2e2a30);
    for (let i = 0; i <= n; i++){
      const q = i / n, p = a.clone().lerp(b, q); p.y -= folga * 4 * q * (1 - q);
      const tg = b.clone().sub(a); tg.y -= folga * 4 * (1 - 2 * q); tg.normalize();
      const qq = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), tg).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), i % 2 ? Math.PI / 2 : 0));
      pecas.push({g:elo, m:new T.Matrix4().compose(p, qq, new T.Vector3(tam * 1.45, tam, tam)), cor:ferro.clone().multiplyScalar(.85 + R.aleat() * .3)});
    }
  };
  const ponto = (x, y, z) => new T.Vector3(x * u, y * u, z * u).applyMatrix4(paiT);
  if (A3a){
    const ancora = (z) => { const x = A3a.meia + 1.1, y = A3a.y - .1; peca(caixa, x, y + .3, z, cor(0x3a3438), {sx:1.3, sy:1.1, sz:1.3, escurece:{y0:y - .5, y1:y + .8, forca:.4}}); peca(elo, x + .2, y + 1.1, z, cor(0x2e2a30), {sx:1.6, sy:1.6, sz:1.6, ry:Math.PI / 2}); return new T.Vector3(x + .5, y + 1, z); };
    corrente(ponto(-.45, 4.9, -1.0), ancora(A3a.z0 + 4), 3.5);
    corrente(ponto(-1.3, 6.8, .1), ancora(A3a.z1 - 3), 2.2);
    corrente(ponto(.45, 4.9, -1.0), topoPina(48, 58), 5);
    corrente(ponto(1.3, 6.8, .1), topoPina(42, 34), 6);
  }

  const malha = new T.Mesh(a3dJuntar(T, pecas), new T.MeshLambertMaterial({vertexColors:true}));
  malha.receiveShadow = true; cena.add(malha); J.pecasEntorno = malha;
  [caixa, bola, rocha, coluna, tambor, elo].forEach(g => g.dispose());

  /* fogos distantes dos templos: brilho sem luz (barato) */
  if (fogosLonge.length){
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(fogosLonge.flatMap(v => [v.x, v.y, v.z])), 3));
    const m = new T.PointsMaterial({size:1.6, map:a3dTexBrilho(T, [[0, 'rgba(255,230,170,1)'], [.3, 'rgba(255,140,50,.8)'], [1, 'rgba(255,80,20,0)']]), transparent:true, depthWrite:false, blending:T.AdditiveBlending, sizeAttenuation:true});
    J.fogosLonge = new T.Points(g, m); cena.add(J.fogosLonge);
  }

  /* ---------- abismo: brilho de brasa no fundo e camadas de névoa ---------- */
  const brilho = new T.Mesh(new T.PlaneGeometry(320, 320), new T.MeshBasicMaterial({map:a3dTexBrilho(T, [[0, 'rgba(255,110,40,.85)'], [.45, 'rgba(160,40,30,.35)'], [1, 'rgba(60,10,20,0)']]), transparent:true, depthWrite:false, blending:T.AdditiveBlending, fog:false}));
  brilho.rotation.x = -Math.PI / 2; brilho.position.set(55, -30, fimZ / 2); brilho.renderOrder = 1; cena.add(brilho); J.brilhoAbismo = brilho;
  const texN = a3dTexNevoa(T, R);
  J.nevoas = [[-6.5, 0xb08aa0, .5, 1], [-13, 0x8a5a70, .55, -.7], [-21, 0x7a3a40, .6, .5]].map(([y, c, op, vel], i) => {
    const t = texN.clone(); t.needsUpdate = true; t.repeat.set(3 + i, 3 + i);
    const m = new T.Mesh(new T.PlaneGeometry(340, 340), new T.MeshBasicMaterial({map:t, color:c, transparent:true, opacity:op, depthWrite:false}));
    m.rotation.x = -Math.PI / 2; m.position.set(40, y, fimZ / 2); m.renderOrder = 2 + i; cena.add(m); m.userData.vel = vel; return m;
  });

  /* ---------- brasas subindo do abismo ---------- */
  const NB = 240, pb = new Float32Array(NB * 3), cb = new Float32Array(NB * 3), vb = [];
  const nascer = (i, H, primeira) => {
    pb[i * 3] = -18 + R.aleat() * 52; pb[i * 3 + 2] = H.z - 6 + R.aleat() * 48;
    pb[i * 3 + 1] = primeira ? H.y - 22 + R.aleat() * 32 : H.y - 22 - R.aleat() * 6;
    vb[i] = {v:.7 + R.aleat() * 1.5, f:.6 + R.aleat() * 1.4, fase:R.aleat() * 6.3};
  };
  for (let i = 0; i < NB; i++){ nascer(i, {x:0, y:0, z:0}, true); const k = .6 + R.aleat() * .4; cb[i * 3] = 1; cb[i * 3 + 1] = .45 * k + .15; cb[i * 3 + 2] = .12 * k; }
  const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.BufferAttribute(pb, 3)); gb.setAttribute('color', new T.BufferAttribute(cb, 3));
  const brasas = new T.Points(gb, new T.PointsMaterial({size:.2, map:a3dTexBrilho(T, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending, sizeAttenuation:true}));
  brasas.frustumCulled = false; brasas.renderOrder = 6; cena.add(brasas);

  let t = 0;
  return {
    atualizar(dt){
      t += dt; const H = J.h;
      J.nevoas.forEach((m, i) => { m.material.map.offset.x += dt * .004 * m.userData.vel; m.material.map.offset.y += dt * .0025 * (i + 1); });
      J.brilhoAbismo.material.opacity = .85 + Math.sin(t * .9) * .1 + Math.sin(t * 2.3) * .05;
      if (J.olhosTita) J.olhosTita.opacity = .75 + Math.sin(t * 1.7) * .2;
      if (J.fogosLonge) J.fogosLonge.material.size = 1.5 + Math.sin(t * 8) * .12 + Math.random() * .1;
      if (!H) return;
      for (let i = 0; i < NB; i++){
        const b = vb[i]; pb[i * 3 + 1] += b.v * dt; pb[i * 3] += Math.sin(t * b.f + b.fase) * .35 * dt; pb[i * 3 + 2] += Math.cos(t * b.f * .7 + b.fase) * .2 * dt;
        if (pb[i * 3 + 1] > H.y + 9 || pb[i * 3 + 2] < H.z - 9 || pb[i * 3 + 2] > H.z + 46) nascer(i, H, false);
      }
      gb.attributes.position.needsUpdate = true;
    },
    /* fases do chefe: o céu e o abismo esquentam */
    fase(n){
      const u2 = ceu.material.uniforms;
      if (n === 2){ u2.cHor.value.setHex(0x7a3440); u2.cSol.value.setHex(0xff7a44); J.brilhoAbismo.material.color.setRGB(1.15, .9, .85); }
      if (n === 3){ u2.cHor.value.setHex(0x84262c); u2.cSol.value.setHex(0xff5a30); u2.cTopo.value.setHex(0x1c0e18); J.brilhoAbismo.material.color.setRGB(1.35, .8, .7); }
    }
  };
}
