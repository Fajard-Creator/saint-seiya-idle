/* =========================================================
   MONSTROS 3D (v0.18) — a forma vem de IA gratuita (Hunyuan3D-2mv, Space público do Hugging Face) gerada a partir
   da PRÓPRIA arte pintada de cada monstro (tools/gerar-monstros3d.ps1 → js/data/modelos-monstros.js); a pintura é
   projetada de frente, com a mesma imagem do cartão. Assim o monstro mantém o acabamento da arte do jogo e ganha
   volume, luz dos braseiros, sombra do sol e perfil de verdade.
   - A câmera fica atrás do Hades e os monstros encaram o Hades: quase sempre se vê o lado pintado. O corpo fica de
     frente para a câmera e, ao trocar de lado, VIRA (mostra o perfil no meio da virada) em vez de espelhar de estalo.
   - Pose parada e pose de ataque são duas formas (como as duas pinturas do cartão).
   - Tudo o que o cartão fazia continua: passo, respiração, preparação, bote, reação, atordoado, rugido, queda e cinzas.
   - Sem o modelo de um tipo (ou sem WebGL suficiente), o jogo usa o cartão pintado de antes.
   ========================================================= */
const A3D_M3 = {balanco:.07, vira:12, tita:.6,   /* balanço do corpo (rad), rapidez da virada e luz própria do titã — ajuste visual */
  pano:{sacerdote:1, minotauro:.55},             /* v0.18.2: quanto o pano de baixo (manto, saia) ondula, por tipo */
  resp:.025,                                     /* v0.18.2: respiração (o peito abre 2,5%) */
  titaResp:.035, titaRitmo:.4};                  /* v0.18.2: o titã acorrentado respira fundo e devagar (um ciclo a cada ~7 s) */
const m3Modelo = nome => typeof MODELOS_MONSTROS === 'object' && MODELOS_MONSTROS[nome] || null;
const m3NomeDe = img => img ? String(img).split('/').pop() : '';
function m3Geometria(J, nome){
  J.geo3d = J.geo3d || {};
  if (!(nome in J.geo3d)){ const M = m3Modelo(nome), g = M && typeof decodificarModeloIA === 'function' ? decodificarModeloIA(THREE, M) : null;
    /* a caixa ORIGINAL (com as lascas que a junção tirou) é a que casa com a figura na pintura: projeção e âncora usam ela */
    if (g) g.userData.caixa = new THREE.Box3(new THREE.Vector3(...M.caixa[0]), new THREE.Vector3(...M.caixa[1]));
    J.geo3d[nome] = g; }
  return J.geo3d[nome];
}
/* v0.24: LOD — longe da câmera o monstro troca para uma forma simplificada com o MESMO material (mesma pintura
   projetada e os mesmos movimentos do shader). A simplificação agrupa os vértices numa grade (cada célula vira um
   vértice na média deles; triângulos que somem ou se repetem saem): rápida, feita uma vez por tipo no aquecimento,
   e a essa distância a diferença não aparece. Valores de ajuste visual/desempenho. */
const A3D_LOD = {div:16, entra:24, sai:21};   /* células na maior medida da forma; metros da câmera (folga para não piscar) */
function m3Simplificar(T, g, div){
  const P = g.attributes.position.array, I = g.index.array, nV = P.length / 3;
  if (!g.boundingBox) g.computeBoundingBox();
  const bb = g.boundingBox, mn = bb.min, inv = div / Math.max(bb.max.x - mn.x, bb.max.y - mn.y, bb.max.z - mn.z, 1e-6);
  const cel = new Map(), novo = new Int32Array(nV), soma = [];
  for (let v = 0; v < nV; v++){
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const k = (Math.floor((x - mn.x) * inv) * 512 + Math.floor((y - mn.y) * inv)) * 512 + Math.floor((z - mn.z) * inv);
    let n = cel.get(k); if (n === undefined){ n = soma.length / 4; cel.set(k, n); soma.push(0, 0, 0, 0); }
    soma[n * 4] += x; soma[n * 4 + 1] += y; soma[n * 4 + 2] += z; soma[n * 4 + 3]++; novo[v] = n;
  }
  const nN = soma.length / 4, pos = new Float32Array(nN * 3);
  for (let n = 0; n < nN; n++){ const c = soma[n * 4 + 3]; pos[n * 3] = soma[n * 4] / c; pos[n * 3 + 1] = soma[n * 4 + 1] / c; pos[n * 3 + 2] = soma[n * 4 + 2] / c; }
  const idx = [], vistos = new Set();
  for (let i = 0; i < I.length; i += 3){
    const a = novo[I[i]], b = novo[I[i + 1]], c = novo[I[i + 2]];
    if (a === b || b === c || a === c) continue;
    const o = [a, b, c].sort((p, q) => p - q), chave = o[0] + ',' + o[1] + ',' + o[2];
    if (vistos.has(chave)) continue; vistos.add(chave); idx.push(a, b, c);
  }
  const gl = new T.BufferGeometry();
  gl.setAttribute('position', new T.BufferAttribute(pos, 3));
  gl.setIndex(new T.BufferAttribute(nN > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  gl.computeVertexNormals(); gl.computeBoundingBox(); gl.userData.caixa = g.userData.caixa;
  return gl;
}
function m3GeometriaLonge(J, nome){
  J.geo3dL = J.geo3dL || {};
  if (!(nome in J.geo3dL)){ const g = m3Geometria(J, nome); J.geo3dL[nome] = g ? m3Simplificar(THREE, g, A3D_LOD.div) : null; }
  return J.geo3dL[nome];
}
/* v1.2x (moldes): a cor da figura espalhada por baixo do fundo transparente da pintura (empurra-puxa em pirâmide, uma
   vez por imagem). Sem isso a projeção que pega a silhueta de raspão vira bronze escuro e a borda do pelo fica serrilhada. */
function m3EspalharCor(img){
  const W = img.width, H = img.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
  const id = x.getImageData(0, 0, W, H), d = id.data, niveis = []; let w = W, h = H, a = new Float32Array(W * H * 4);
  for (let i = 0; i < W * H; i++){ const k = d[i * 4 + 3] / 255, p = k > .5 ? 1 : k * k; a[i * 4] = d[i * 4] * p; a[i * 4 + 1] = d[i * 4 + 1] * p; a[i * 4 + 2] = d[i * 4 + 2] * p; a[i * 4 + 3] = p; }
  niveis.push({w, h, a});
  while (w > 1 || h > 1){
    const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), b = new Float32Array(w2 * h2 * 4), src = niveis[niveis.length - 1];
    for (let y = 0; y < h2; y++) for (let i = 0; i < w2; i++){ const o = (y * w2 + i) * 4;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++){ const q = (Math.min(h - 1, y * 2 + dy) * w + Math.min(w - 1, i * 2 + dx)) * 4;
        b[o] += src.a[q]; b[o + 1] += src.a[q + 1]; b[o + 2] += src.a[q + 2]; b[o + 3] += src.a[q + 3]; } }
    w = w2; h = h2; niveis.push({w, h, a:b});
  }
  for (let l = niveis.length - 2; l >= 0; l--){ const N = niveis[l], G = niveis[l + 1];
    for (let y = 0; y < N.h; y++) for (let i = 0; i < N.w; i++){ const o = (y * N.w + i) * 4, wt = N.a[o + 3]; if (wt >= .999) continue;
      const q = (Math.min(G.h - 1, y >> 1) * G.w + Math.min(G.w - 1, i >> 1)) * 4, gw = G.a[q + 3] || 1e-6, f = 1 - Math.min(1, wt);
      N.a[o] += f * G.a[q] / gw; N.a[o + 1] += f * G.a[q + 1] / gw; N.a[o + 2] += f * G.a[q + 2] / gw; N.a[o + 3] = 1; } }
  const A = niveis[0].a;
  for (let i = 0; i < W * H; i++){ const k = A[i * 4 + 3] || 1; d[i * 4] = A[i * 4] / k; d[i * 4 + 1] = A[i * 4 + 1] / k; d[i * 4 + 2] = A[i * 4 + 2] / k; }
  x.putImageData(id, 0, 0); return cv;
}
function m3TexEspalhada(J, img){ J.texEsp = J.texEsp || new Map(); let t = J.texEsp.get(img); if (!t){ t = J.tex(m3EspalharCor(img)); J.texEsp.set(img, t); } return t; }
/* v1.2x (moldes): outras vistas pintadas do tipo (giro do Wan 2.2 local, recortado; ver kleos-conhecimento/propostas/moldes).
   ang = ângulo da câmera da vista em volta do corpo (0 = a pintura de frente; câmera em sen/cos). Carregam sem travar:
   até chegar, o peso da vista é zero e fica só a frente. Até 3 por tipo. */
const M3_VISTAS = {
  lepus:[{img:'assets/gerados/monstros3d/vistas/lepus-flanco-esq2.webp', ang:4.89},
         {img:'assets/gerados/monstros3d/vistas/lepus-costas2.webp', ang:3.84},
         {img:'assets/gerados/monstros3d/vistas/lepus-flanco-dir2.webp', ang:2.41}],
  /* rodada 2 dos moldes (giro do Wan 2.2 local). As Lebres de Órion usam a pintura do Lépus (nome = arquivo), então já
     recebem as vistas dele sem entrada própria */
  lobo:[{img:'assets/gerados/monstros3d/vistas/lobo-flanco-esq.webp', ang:5.06},
         {img:'assets/gerados/monstros3d/vistas/lobo-costas3.webp', ang:3.91},   /* moldes r6: costas pintadas (sem corrente cromada); ângulo = perfil + pi */
         {img:'assets/gerados/monstros3d/vistas/lobo-flanco-dir.webp', ang:2.76}],
  ciclope:[{img:'assets/gerados/monstros3d/vistas/ciclope-flanco-esq.webp', ang:4.97},
         {img:'assets/gerados/monstros3d/vistas/ciclope-costas2.webp', ang:3.59},   /* moldes r5: costas de verdade (imagem-para-imagem; ângulo = perfil + pi) */
         {img:'assets/gerados/monstros3d/vistas/ciclope-flanco-dir.webp', ang:2.22}],
  minotauro:[{img:'assets/gerados/monstros3d/vistas/minotauro-flanco-esq.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/minotauro-costas2.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/minotauro-flanco-dir.webp', ang:1.57}],
  quimera:[{img:'assets/gerados/monstros3d/vistas/quimera-flanco-esq.webp', ang:5.06},
         {img:'assets/gerados/monstros3d/vistas/quimera-costas.webp', ang:3.93},
         {img:'assets/gerados/monstros3d/vistas/quimera-flanco-dir.webp', ang:2.41}],
  harpia:[{img:'assets/gerados/monstros3d/vistas/harpia-flanco-esq2.webp', ang:4.71},   /* moldes r6: flancos pintados, rosto escondido no cabelo */
         {img:'assets/gerados/monstros3d/vistas/harpia-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/harpia-flanco-dir2.webp', ang:2.61}],
  sacerdote:[{img:'assets/gerados/monstros3d/vistas/sacerdote-flanco-esq.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/sacerdote-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/sacerdote-flanco-dir.webp', ang:2.25}],
  /* rodada 3 dos moldes. O esqueleto usa a pintura espartoi (nome = arquivo) */
  satiro:[{img:'assets/gerados/monstros3d/vistas/satiro-flanco-esq.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/satiro-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/satiro-flanco-dir.webp', ang:2.11}],
  espartoi:[{img:'assets/gerados/monstros3d/vistas/espartoi-flanco-esq.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/espartoi-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/espartoi-flanco-dir.webp', ang:2.49}],
  hoplita:[{img:'assets/gerados/monstros3d/vistas/hoplita-costas.webp', ang:3.14}],
  gorgona:[{img:'assets/gerados/monstros3d/vistas/gorgona-flanco-esq.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/gorgona-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/gorgona-flanco-dir.webp', ang:2.39}],
  /* corpo de IA do Kraken na Caçada (formas-titas.js): o giro do Wan só chegou ao perfil, então são dois flancos */
  kraken:[{img:'assets/gerados/monstros3d/vistas/kraken-flanco-esq.webp', ang:5.0},
         {img:'assets/gerados/monstros3d/vistas/kraken-flanco-dir.webp', ang:1.28},
         {img:'assets/gerados/monstros3d/vistas/kraken-costas.webp', ang:3.14}],   /* moldes r4: costas pintadas (Wan imagem-para-imagem) */
  /* moldes r4: giro novo do autômato (semente 29, câmera andando desde o 1º quadro) */
  automato:[{img:'assets/gerados/monstros3d/vistas/automato-flanco-esq.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/automato-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/automato-flanco-dir.webp', ang:2.29}],
  /* moldes r4: corpo de IA do Tifão na Caçada (formas-titas.js) */
  tifao:[{img:'assets/gerados/monstros3d/vistas/tifao-flanco-esq.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/tifao-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/tifao-flanco-dir.webp', ang:1.57}],
  equidna:[{img:'assets/gerados/monstros3d/vistas/equidna-flanco-esq.webp', ang:5.06},
         {img:'assets/gerados/monstros3d/vistas/equidna-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/equidna-flanco-dir.webp', ang:1.22}],
  hecatonquiro:[{img:'assets/gerados/monstros3d/vistas/hecatonquiro-flanco-esq2.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/hecatonquiro-costas2.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/hecatonquiro-flanco-dir2.webp', ang:1.57}]   /* moldes r5: corpos de IA da Équidna e do Hecatonquiro (formas-titas.js) */,
  encelado:[{img:'assets/gerados/monstros3d/vistas/encelado-flanco-esq.webp', ang:5.06},
         {img:'assets/gerados/monstros3d/vistas/encelado-costas.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/encelado-flanco-dir.webp', ang:1.22}],
  cronos:[{img:'assets/gerados/monstros3d/vistas/cronos-flanco-esq2.webp', ang:4.71},
         {img:'assets/gerados/monstros3d/vistas/cronos-costas2.webp', ang:3.14},
         {img:'assets/gerados/monstros3d/vistas/cronos-flanco-dir2.webp', ang:1.57}]   /* moldes r6: corpos de IA do Encélado e do Cronos */
};
function m3Vistas(J, nome, g){
  const L = M3_VISTAS[nome]; if (!L || J.sem3d) return null;
  J.vistas3d = J.vistas3d || {}; if (J.vistas3d[nome]) return J.vistas3d[nome];
  const P = g.attributes.position.array, vazio = document.createElement('canvas'); vazio.width = vazio.height = 1;
  const V = L.slice(0, 3).map(v => { const sn = Math.sin(v.ang), cs = Math.cos(v.ang); let a = 1e9, b = -1e9;
    for (let i = 0; i < P.length; i += 3){ const u = P[i] * cs - P[i + 2] * sn; if (u < a) a = u; if (u > b) b = u; }
    const t = J.tex(vazio), cx = new THREE.Vector4(0, 0, 1, 1), im = new Image();
    im.onload = () => { if (J.vivo === false) return; try { t.image = m3EspalharCor(im); t.needsUpdate = true; cx.set(...caixaDaVista(im, true)); } catch (e){} }; im.src = v.img;   /* file:// pode bloquear getImageData: fica só a frente */
    return {t, cx, p:new THREE.Vector4(sn, cs, a, b), k:/-costas/.test(v.img) ? 1 : 0}; });   /* moldes r5: k = vista de costas */
  while (V.length < 3) V.push(V[0]);
  return (J.vistas3d[nome] = {n:Math.min(3, L.length), V});
}
function m3Caixa(J, img){ J.cx3d = J.cx3d || new Map(); let c = J.cx3d.get(img); if (!c){ c = caixaDaVista(img); J.cx3d.set(img, c); } return c; }
/* material: Phong (luz por pixel, mais leve que o Standard) com a cor vinda da arte projetada de frente.
   O que fica atrás recebe a mesma pintura, um pouco mais escura; onde a projeção cai fora da figura, bronze escuro. */
/* brilho por material da criatura: bronze/autômato reluz, escama acetina, osso e pelo quase não brilham */
const M3_MATERIAL={automato:[48,0x6a5a3a],hoplita:[48,0x6a5a3a],
  gorgona:[32,0x2a3a3a],hidra:[32,0x2a3a3a],kraken:[32,0x2a3a3a],equidna:[32,0x2a3a3a],
  espartoi:[8,0x1a1611],esqueleto:[8,0x1a1611],
  lobo:[6,0x14100c],satiro:[6,0x14100c],ciclope:[6,0x14100c],minotauro:[6,0x14100c],quimera:[6,0x14100c],
  lepus:[6,0x14100c],harpia:[6,0x14100c],tifao:[6,0x14100c],encelado:[6,0x14100c],hecatonquiro:[6,0x14100c]};
function materialMonstro(T, tex, caixa, bb, vistas, tipo){
  const [shininess, specular] = M3_MATERIAL[tipo] || [16, 0x2c2620];
  const m = new T.MeshPhongMaterial({shininess, specular});
  const U = {uMarcha:{value:new T.Vector4()},uMob:{value:0}, uBracos:{value:new T.Vector4()}, uTranco:{value:new T.Vector4()}, tArte:{value:tex}, cArte:{value:new T.Vector4(...caixa)}, bMin:{value:bb.min.clone()}, bMax:{value:bb.max.clone()}, uAcao:{value:new T.Vector3()}, uForma:{value:new T.Vector4()}, uPasso:{value:0}, uAnda:{value:0}, uVoo:{value:0}, uBate:{value:0}, uAuto:{value:0}, uPano:{value:0}, uT:{value:0}, uResp:{value:0}};
  m.userData.U = U;
  const nV = vistas ? vistas.n : 0;
  if (nV){ U.pV = {value:vistas.V.map(v => v.p)}; U.kV = {value:vistas.V.map(v => v.k || 0)}; U.cV = {value:vistas.V.map(v => v.cx)}; vistas.V.forEach((v, k) => { U['tV' + k] = {value:v.t}; }); }
  if (nV) m.customProgramCacheKey = () => 'm3v' + nV;   /* sem vistas fica a chave de sempre: o pré-aquecimento continua valendo */
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    /* passo: a parte de baixo de cada lado da figura (pernas/patas) levanta e avança alternada, no ritmo do passo;
       a projeção usa a posição de repouso, então a pintura acompanha */
    /* voo (harpia): a parte de fora da figura, da cintura para cima (as asas abertas), bate em volta dos ombros */
    /* pano (v0.18.2): a faixa entre a canela e a cintura ondula como tecido; os pés ficam parados (não escorregam) */
    sh.vertexShader = 'uniform float uMob; uniform vec4 uMarcha,uBracos,uTranco,uForma; uniform vec3 bMin, bMax, uAcao; uniform float uPasso, uAnda, uVoo, uBate, uPano, uT, uResp;\nvarying vec3 vP0;\nvarying vec3 vN0;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vP0 = position; vN0 = normal;
  vec3 sN = (position - bMin) / (bMax - bMin); float hT = bMax.y - bMin.y;
  float pe = 1.0 - smoothstep(0.0, 0.36, sN.y), lado = smoothstep(0.4, 0.6, sN.x);
  float f = mix(sin(uPasso), sin(uPasso + 3.14159), lado);
  // Lobo: alternância diagonal das patas e extensão da nuca durante o bote.
  float frente = smoothstep(0.32,0.68,sN.z);
  f *= 1.0 - 2.0*uForma.x*(1.0-frente);
  transformed.z += uForma.x*hT*(0.086*f*pe*uAnda+frente*sN.y*(0.16*uAcao.y-0.1*uAcao.x));
  transformed.y += uForma.x*hT*sN.y*(0.03*sin(2.0*uPasso+sN.z*2.0)*uAnda-0.14*uAcao.x);
  if(uMob>.5 && uForma.z<.5 && uVoo<.5){
    // O pé de apoio recua em relação à raiz. O outro só sobe na fase de balanço.
    float balanco=max(0.,cos(uPasso)*(1.-2.*lado));
    float curso=f*(.76+.24*f*f);
    transformed.xz+=hT*pe*uMarcha.xy*curso*uAnda;
    transformed.y+=hT*.066*pe*pe*balanco*balanco*uAnda;
    // Mantém os pés no lugar ao armar. O da frente acompanha parte do avanço.
    transformed.xz-=hT*pe*uMarcha.zw*(1.-.58*lado*uAcao.y);
    transformed.y+=hT*.027*lado*pe*sin(3.14159*uAcao.y);
  }else{
  transformed.y += max(0.0, f) * uAnda * 0.075 * hT * pe * pe;
  transformed.z += f * uAnda * 0.05 * hT * pe;
  }
  // Armado, avanço e recuo. A pintura continua ancorada na posição de repouso.
  float tronco = smoothstep(0.18, 0.84, sN.y);
  vec2 centro = (bMin.xz + bMax.xz) * 0.5;
  if(uMob<.5){
  float ang = tronco * (dot(uAcao,vec3(-0.45,0.56,-0.22)) + sin(uPasso)*uAnda*0.11);
  transformed.xz = centro + mat2(cos(ang),sin(ang),-sin(ang),cos(ang)) * (transformed.xz-centro);
  transformed.z += tronco * hT * dot(uAcao, vec3(-0.095,0.18,-0.13));
  transformed.y -= tronco * hT * (0.06*uAcao.x + 0.04*uAcao.y);
  }
  float fora = max(0.0, abs(sN.x - 0.5) - 0.16), asa = smoothstep(0.3, 0.55, sN.y);
  // Gigantes apoiam o peso e baixam os ombros no impacto.
  float peso = uForma.y * tronco * hT * (1.-uMob);
  transformed.y += peso*(0.12*uAcao.x-0.16*uAcao.y-0.025*abs(sin(uPasso))*uAnda);
  transformed.x += peso*(0.08*uAcao.x-0.075*uAcao.y);
  // Na harpia a ponta das penas segue a raiz com atraso e fecha no mergulho.
  float batida = uBate - 2.3*fora;
  float ponta = uVoo*hT*fora*asa;
  transformed.y += ponta*(0.72*sin(batida)+0.34*uAcao.x-0.41*uAcao.y);
  transformed.z -= ponta*(0.35*cos(batida)+0.73*uAcao.y);
  transformed.x -= ponta*(lado-0.5)*(0.28*cos(batida)+0.56*uAcao.y);
  // Cauda ancorada no piso, braços levantados antes da descarga do autômato.
  float cauda=uForma.z*(1.0-smoothstep(.34,.65,sN.y))*smoothstep(.01,.11,sN.y);
  transformed.x+=sin(uT*3.75-sN.y*9.0)*cauda*hT*(.028+.039*uAnda);
  transformed.z+=cos(uT*3.75-sN.y*9.0)*cauda*hT*.02;
  float ombros=smoothstep(.36,.62,sN.y)*smoothstep(.12,.31,abs(sN.x-.5));
  transformed.y+=ombros*hT*((1.-uMob)*(uForma.w+.48*uForma.y))*(.173*uAcao.x-.139*uAcao.y);
  transformed.z+=ombros*hT*uForma.w*(.076*uAcao.x+.085*uAcao.y);
  if(uMob>.5){
    // Peso de cada região em coordenadas normalizadas da malha de repouso.
    float alto=smoothstep(.16,.65,sN.y);
    float cabeca=smoothstep(.72,.97,sN.y);
    float lateral=smoothstep(.085,.26,abs(sN.x-.5));
    float mao=lateral*smoothstep(.26,.49,sN.y)*(1.-smoothstep(.79,.97,sN.y));
    float guarda=smoothstep(.52,.69,sN.x);
    float armado=1.-smoothstep(.34,.51,sN.x);
    float eleva=uBracos.x, estende=uBracos.y;
    if(uBracos.w==1. || uBracos.w==2.){
      // O braço da frente cobre o peito. O outro cruza em corte ou estoca.
      float ataque=mao*armado;
      transformed.y+=hT*ataque*(.39*eleva+.32*estende);
      transformed.z+=hT*(ataque*(estende-.31*eleva)+mao*guarda*(.07*uAcao.x+.18*uTranco.w));
      transformed.x+=hT*ataque*estende*(uBracos.w==2.?.64:.24);
    }else if(uBracos.w==3.){
      transformed.y+=hT*mao*eleva*.45;
      transformed.z+=hT*mao*estende*(.45+guarda);
    }else{
      // Palmas em arco ao redor da linha dos ombros.
      float arco=mao*(eleva-.21*estende);
      vec2 pivo=vec2(bMin.y+.72*hT,centro.y);
      transformed.yz=pivo+mat2(cos(arco),-sin(arco),sin(arco),cos(arco))*(transformed.yz-pivo);
      transformed.z+=hT*mao*estende*.61;
    }
    // Braços em oposição às pernas, passada curta no retorno à guarda.
    transformed.z-=hT*mao*f*uAnda*.057*(1.-uVoo)*(1.-uForma.x);
    // Pisada, flexão dos joelhos e cauda em varredura.
    transformed.y+=hT*uForma.w*pe*lado*.16*uAcao.x;
    transformed.x+=hT*cauda*uBracos.z*.39;
    float golpe=uAcao.y-.61*uAcao.x;
    transformed.y-=hT*tronco*(.05*uAcao.x+.044*uAcao.y);
    transformed.z+=hT*alto*golpe*.085;
    float torcao=smoothstep(.08,.56,sN.y)*(uBracos.z+.082*sin(uPasso)*uAnda);
    transformed.xz=centro+mat2(cos(torcao),-sin(torcao),sin(torcao),cos(torcao))*(transformed.xz-centro);
    // A raiz fica no piso. A cabeça recua mais que a caixa torácica.
    transformed.xz+=hT*(.126*alto+.058*cabeca)*uTranco.xy;
    transformed.y-=hT*(.041*tronco+.02*mao)*uTranco.z;
  }
  float pano = smoothstep(0.04, 0.14, sN.y) * (1.0 - smoothstep(0.22, 0.55, sN.y)) * uPano * (1.0 + 1.2 * uAnda);
  transformed.x += sin(uT * 3.1 + sN.y * 9.0 + sN.x * 4.0) * 0.018 * hT * pano;
  transformed.z += sin(uT * 2.3 + sN.y * 7.0 - sN.x * 5.0) * 0.026 * hT * pano;
  float peito = smoothstep(0.45, 0.62, sN.y) * (1.0 - smoothstep(0.78, 0.92, sN.y));
  transformed.xz += (position.xz - 0.5 * (bMin.xz + bMax.xz)) * peito * uResp * sin(uT * 2.2);
  // v1.2x: ocioso vivo. Parado, o peso passa de um lado ao outro e a cabeça vigia com atraso.
  float ocio = step(0.001, uResp) * (1.0 - uAnda) * (1.0 - clamp(uAcao.x + uAcao.y, 0.0, 1.0));
  transformed.x += hT * ocio * 0.014 * sN.y * sN.y * sin(uT * 1.3 - sN.y * 1.4);
  transformed.y -= hT * ocio * 0.007 * tronco * (0.5 + 0.5 * sin(uT * 2.2 - 0.6));
  transformed.z += hT * ocio * 0.018 * smoothstep(0.7, 0.95, sN.y) * sin(uT * 0.9 + 1.7);`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
      float faceLuz=dot(normal,vec3(-.46,.74,.49));
      float contorno=abs(dot(normal,normalize(vViewPosition)));
      vec3 plano=diffuseColor.rgb*(.34+.78*smoothstep(.02,.1,faceLuz))+totalEmissiveRadiance;
      gl_FragColor.rgb=mix(vec3(.007,.004,.016),mix(gl_FragColor.rgb,plano,.34),smoothstep(.04,.145,contorno));
      #include <tonemapping_fragment>`);
    sh.fragmentShader = (nV ? '#define M3_VISTAS ' + nV + '\nuniform sampler2D tV0, tV1, tV2; uniform vec4 cV[3], pV[3]; uniform float kV[3];\n' : '') + 'uniform sampler2D tArte; uniform vec4 cArte; uniform vec3 bMin, bMax; uniform float uAuto; uniform vec3 uAcao; varying vec3 vP0; varying vec3 vN0;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
  vec3 s = clamp((vP0 - bMin) / (bMax - bMin), 0.0, 1.0);
  vec3 n0 = normalize(vN0);
  vec2 uvF = vec2(mix(cArte.x, cArte.z, s.x), 1.0 - mix(cArte.y, cArte.w, 1.0 - s.y));
  // v1.2x: de lado a projeção de frente estica em listras. Ali a amostra borra (mip alto)...
  float lat = smoothstep(0.38, 0.9, abs(n0.x)) * (1.0 - 0.5 * smoothstep(0.5, 0.95, abs(n0.y)));
  vec4 c = texture2D(tArte, uvF, 3.4 * lat);
  // ...e recebe só o grão do pincel, amostrado no plano lateral (a luz da pintura, não o desenho)
  vec2 uvL = vec2(mix(cArte.x, cArte.z, 0.5 + (s.z - 0.5) * 0.85 * sign(n0.x)), uvF.y);
  float grao = dot(texture2D(tArte, uvL).rgb, vec3(0.3, 0.59, 0.11)) / max(0.05, dot(texture2D(tArte, uvL, 4.0).rgb, vec3(0.3, 0.59, 0.11)));
  c.rgb *= mix(1.0, clamp(grao, 0.62, 1.45), lat * 0.75);
  float wF = (pow(max(n0.z, 0.0), 3.0) + 0.02 + 0.6 * (1.0 - lat)) * smoothstep(0.12, 0.55, c.a);
  #ifdef M3_VISTAS
    wF *= mix(1.0, 0.2, 1.0 - smoothstep(-0.6, 0.0, n0.z));   // moldes r5: de costas a vista de costas manda
  #endif
  vec3 soma = c.rgb * wF; float pesos = wF;
  #ifdef M3_VISTAS
    float cab = smoothstep(0.68, 0.76, s.y);   // orelhas e chifres: o giro do Wan erra, a frente manda
    for (int k = 0; k < M3_VISTAS; k++){
      vec4 p = pV[k];                          // (sen, cos, u mínimo, u máximo) da câmera da vista
      float u = (dot(vP0.xz, vec2(p.y, -p.x)) - p.z) / (p.w - p.z);
      vec4 cv = k == 0 ? texture2D(tV0, vec2(mix(cV[0].x, cV[0].z, u), 1.0 - mix(cV[0].y, cV[0].w, 1.0 - s.y)))
             : k == 1 ? texture2D(tV1, vec2(mix(cV[1].x, cV[1].z, u), 1.0 - mix(cV[1].y, cV[1].w, 1.0 - s.y)))
                      : texture2D(tV2, vec2(mix(cV[2].x, cV[2].z, u), 1.0 - mix(cV[2].y, cV[2].w, 1.0 - s.y)));
      float wv = pow(max(dot(n0, vec3(p.x, 0.0, p.y)), 0.0), 3.0) * 1.6 * smoothstep(0.3, 0.85, cv.a) * (1.0 - cab * (1.0 - kV[k]));   // moldes r5: na cabeça, só a vista de costas vale
      soma += cv.rgb * wv; pesos += wv;
    }
  #endif
  vec3 cor = mix(c.rgb * 0.55, soma / max(pesos, 1e-4), smoothstep(0.0, 0.08, pesos));   // sem vista: a cor pintada mais próxima, escura (não bronze)
  float costas = 1.0 - smoothstep(-0.55, 0.15, n0.z);
  #ifdef M3_VISTAS
    costas *= 0.35;
  #endif
  diffuseColor.rgb *= sRGBToLinear(vec4(cor * (1.0 - 0.4 * costas), 1.0)).rgb;
  diffuseColor.rgb *= 0.72 + 0.28 * smoothstep(0.0, 0.35, s.y);   /* C3PO B4: AO de base (pé assenta no chão) */
  float borda = pow(1.0 - abs(dot(normalize(vNormal),normalize(vViewPosition))),3.0);
  totalEmissiveRadiance += diffuseColor.rgb * uAuto + borda * (vec3(0.065,0.035,0.02) + uAcao.x * vec3(0.96,0.13,0.012));`);
  };
  return m;
}
// O último trecho do aviso já é o movimento de ataque. O quadro zero
// de "atq" coincide com o dano, lançamento ou aterrissagem da lógica.
const A3D_GESTOS = {
  corte:    {disparo:.145, volta:.29, giro:.39, passo:.092, ergue:.34, alcance:.18},
  lanca:    {disparo:.12,  volta:.32, giro:.12, passo:.095, ergue:.12, alcance:.24},
  bote:     {disparo:.13,  volta:.23, giro:.04, passo:.18,  ergue:0,   alcance:0},
  pisao:    {disparo:.205, volta:.39, giro:.16, passo:.035, ergue:.36, alcance:.08},
  pulo:     {disparo:.19,  volta:.34, giro:.26, passo:0,    ergue:.51, alcance:.14},
  mergulho: {disparo:.17,  volta:.25, giro:.13, passo:.13,  ergue:0,   alcance:0},
  olhar:    {disparo:.14,  volta:.32, giro:.06, passo:0,    ergue:.14, alcance:.04},
  cauda:    {disparo:.16,  volta:.35, giro:.43, passo:.04,  ergue:.06, alcance:.09},
  orbe:     {disparo:.145, volta:.36, giro:.23, passo:.02,  ergue:.21, alcance:.13},
  clava:    {disparo:.29,  volta:.4, giro:.24, passo:.065, ergue:.48, alcance:.13},
  centauro: {disparo:.17,  volta:.36, giro:.1,  passo:.2,   ergue:.2,  alcance:.24},
  karkinos: {disparo:.15,  volta:.36, giro:.1,  passo:.06,  ergue:.3,  alcance:.2},
  piton:    {disparo:.14,  volta:.32, giro:.06, passo:.05,  ergue:.14, alcance:.1},
  ortro:    {disparo:.13,  volta:.25, giro:.04, passo:.18,  ergue:0,   alcance:0},
  lepus:    {disparo:.21,  volta:.38, giro:.18, passo:.06,  ergue:.46, alcance:.12}
};
/* v1.42 (rodada 9): nos corpos sem gesto (chefes, subchefes e modelos com esqueleto) a inclinação do acerto segue a direção do golpe.
   lado: força do tombo para o lado; chefeLeve: fração no chefe quando o golpe não é forte */
const A3D_INCLINA = {lado:1.2, chefeLeve:.35};
function a3dRegistrarImpacto(e, dx, dz, forte, crit, bloqueio){
  const M=e.m3;
  if(!M?.gesto)return;
  const imp=M.impacto, d=Math.hypot(dx,dz);
  if(M.jeito)a3BichoApanha(e,dx,dz,forte,crit,bloqueio);
  const peso=e.b.pesado ? .52 : 1;
  const forca=bloqueio ? .22 : peso*(forte?1.25:crit?1:.76);
  // Em uma rajada dos aliados, um toque não apaga um impacto forte.
  if(e.hp>0 && imp.t<.062 && imp.forca>forca)return;
  imp.t=0; imp.forca=forca; imp.bloqueio=bloqueio;
  imp.dur=bloqueio ? .145 : forte ? .34 : crit ? .265 : .21;
  imp.x=d>.001?dx/d:-Math.sin(M.giro||0);
  imp.z=d>.001?dz/d:-Math.cos(M.giro||0);
}
function a3dGestoPasso(e,M,dt,g,prepara,tempo){
  const p=g?.cauda?A3D_GESTOS.cauda:M.gesto;
  const suave=THREE.MathUtils.smoothstep;
  const ativo=e.estado==='atq' && !(e.stun>0);
  const fim=ativo?suave(e.t,.048,p.volta):0;
  let golpe=ativo?1-fim:prepara?suave(e.t,g.prep-p.disparo,g.prep):0;
  let arma=suave(prepara,0,.62)*(1-golpe);
  // Quando a IA cancela um golpe, solta os braços ao longo do recuo.
  // A animação interrompida não volta a ganhar força quando termina o stun.
  if(!e.vivo || e.stun>0 || (!g && e.estado==='andar')){
    const solta=Math.exp(-dt*28);
    arma=M.acao.x*solta; golpe=M.acao.y*solta;
  }
  const imp=M.impacto;
  const fase=Math.min(1,imp.t/imp.dur);
  const choque=imp.forca*(.60+.4*suave(fase,0,.16))*(1-suave(fase,.24,1));
  // Os modelos foram esculpidos em três quartos. Compensa a direção
  // da cabeça sem girar o vetor do ataque ou sua área de dano.
  const rumo=M.giro-M.perfil;
  const c=Math.cos(rumo),s=Math.sin(rumo);
  const lado=imp.x*c-imp.z*s, frente=imp.x*s+imp.z*c;
  M.tranco.set(lado*choque,frente*choque,choque,imp.bloqueio?choque:0);
  imp.t+=dt;
  // O tronco absorve o choque. O deslocamento físico continua a cargo da IA.
  const gesto=golpe-.73*arma;
  const avanco=p.passo*e.b.alt*gesto;
  M.grp.position.x+=Math.sin(M.giro)*avanco;
  M.grp.position.z+=Math.cos(M.giro)*avanco;
  const dir=M.rumoPasso, amplitude=e.b.pesado?.16:.18;
  M.marcha.set(amplitude*(dir.x*c-dir.y*s),amplitude*(dir.x*s+dir.y*c),
    Math.sin(M.perfil)*avanco/e.b.alt,Math.cos(M.perfil)*avanco/e.b.alt);
  // Os ossos usam o eixo da criatura, sem o desvio da pintura em três quartos.
  M.ladoChoque=(imp.x*Math.cos(M.giro)-imp.z*Math.sin(M.giro))*choque;
  const queda=e.vooCombo?Math.min(1,e.altSalto/1.25):0;
  const pouso=e.voa && g?.sobe ? -.48*golpe : 0;
  const clava=e.tipo==='ciclope'?golpe:0;
  // A arma atravessa o centro quando o cone resolve o dano.
  const arco=g?.lateral?(ativo?1.04*suave(e.t,0,.19)*(1-suave(e.t,.19,.4)):-1.03*arma):0;
  M.grp.rotation.set(-.54*queda+.065*gesto+pouso+.075*clava,rumo+.17*clava+arco,0);
  if(!e.vivo){
    // A rotação de queda se dá em torno dos pés, no plano do último impacto.
    const t=suave(e.t,.038,.39), rebote=Math.sin(Math.PI*suave(e.t,.39,.55));
    const angulo=1.43*t-.087*rebote;
    M.eixo.set(imp.z,0,-imp.x);
    if(M.eixo.lengthSq()<.01)M.eixo.set(-c,0,s);
    M.grp.quaternion.premultiply(M.tombo.setFromAxisAngle(M.eixo,angulo));
    M.grp.position.y+=e.b.alt*(.14*t+.031*rebote);
    if(e.voa)M.grp.position.y-=(1.2+.15*Math.sin(tempo*3+e.x))*t;
  }
  M.acao.set(arma,golpe,choque);
  M.bracos.set(p.ergue*arma,p.alcance*golpe,p.giro*gesto,
    e.tipo==='hoplita'?1:e.tipo==='esqueleto'?2:e.tipo==='sacerdote'?3:0);
}

/* corpo 3D de um inimigo (parado + ataque); devolve null sem modelo — aí o cartão continua */
function a3dCorpo3D(J, e){
  if(e.b.finalDominio)return a3FinalModelo(J,e);
  if(e.tipo==='hidra') return a3HidraCarregar.imagens&&J.r.capabilities.floatVertexTextures ? a3HidraNova(J,e) : a3CriarHidra(J,e);   /* v1.50: a de antes fica de reserva */
  if (J.sem3d) return null;
  { const novo = !e.b.tita && typeof a3BichoNovo === 'function' && a3BichoNovo(J, e); if (novo) return novo; }   /* v1.50: criatura esculpida; sem ela, segue a de antes */
  const nome = m3NomeDe(e.b.img), g1 = m3Geometria(J, nome), im1 = J.imgs[e.b.img];
  if (!g1 || !im1 || !e.t1) return null;
  const grp = new THREE.Group(); grp.rotation.order = 'YXZ';
  /* v0.26: a Quimera (chefe) ganha esqueleto (js/ascensao/quimera3d.js); v0.41: o Minotauro (subchefe) também
     (js/ascensao/minotauro3d.js). Uma forma só, animada osso a osso; rig.pose escolhe o movimento */
  const rig = nome==='ciclope'?a3RigClava(THREE,g1):a3dRigMonstro(THREE,e,nome,g1);
  const corpo = (g, tex, img, r) => { const bb = g.userData.caixa, mt = materialMonstro(THREE, m3TexEspalhada(J, img), m3Caixa(J, img), bb, g === g1 ? m3Vistas(J, nome, g) : null, nome), m = r ? a3dQuimeraMalha(THREE, g, mt, r) : new THREE.Mesh(g, mt); m.castShadow = true;
    m.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); grp.add(m); return m; };
  const m1 = corpo(g1, e.t1, im1, rig);
  const gesto=(!e.sub && !e.chefe || nome==='ciclope') && A3D_GESTOS[e.b.ia];
  // Corpo único também na versão simplificada. Evita trocar a silhueta ao atacar.
  const g2 = rig || gesto ? null : m3Geometria(J, nome + '-ataque'), im2 = J.imgs[e.b.img + '-ataque'];
  const m2 = g2 && im2 && e.t2 ? corpo(g2, e.t2, im2) : null; if (m2) m2.visible = false;
  /* v0.24: as formas de longe dividem o material (e a sombra) com as de perto */
  const lod = (m, n) => { const gL = m && m3GeometriaLonge(J, n); if (!gL) return null;
    const l = new THREE.Mesh(gL, m.material); l.castShadow = true; l.position.copy(m.position); l.visible = false; grp.add(l); return l; };
  const l1 = rig ? null : lod(m1, nome), l2 = m2 ? lod(m2, nome + '-ataque') : null;   /* com esqueleto, sem forma de longe (ela ficaria parada) */
  J.cena.add(grp);
  e.sp.visible = false;
  const perfil=gesto ? ({lobo:.77,harpia:.52,hoplita:.48,esqueleto:.46,ciclope:.45,
    satiro:.27,automato:.36,sacerdote:.34,gorgona:.41,lepus:.6,lebre:.6}[e.tipo]||0) : 0;
  return {grp, gesto, perfil, bracos:new THREE.Vector4(),tranco:new THREE.Vector4(),
    rumoPasso:new THREE.Vector2(), marcha:new THREE.Vector4(),
    eixo:new THREE.Vector3(),tombo:new THREE.Quaternion(),
    impacto:{x:0,z:0,t:1,dur:1,forca:0,bloqueio:false}, acao:new THREE.Vector3(), m1, m2, l1, l2, rig, longe:false, alt:g1.userData.caixa.max.y - g1.userData.caixa.min.y, giro:null, pano:A3D_M3.pano[nome] || 0};
}
/* aplica no corpo 3D o que a3dVisualInimigo calculou para o cartão (posição, inclinação, escala, opacidade e cor) */
function a3dCorpo3DPasso(J, e, dt, rot, sx, sy, op, r, g, b){
  const M = e.m3, k = e.b.alt / M.alt, cam = J.cam.position;
  if (M.viva){ M.viva(J, e, dt, op); return; }   /* v1.50: criatura com corpo próprio (Hidra) */
  M.grp.position.copy(e.sp.position);
  /* Mantém o volume ao virar. O ataque continua apontado para a área marcada. */
  const alvo = e.alvo && !e.alvo.caido ? e.alvo : J.h;
  const golpe = (e.estado === 'prep' || e.estado === 'atq') && e.golpe;
  const rumo = golpe && golpe.fx != null ? Math.atan2(golpe.fx,golpe.fz) : Math.atan2(alvo.x-e.x,alvo.z-e.z);
  if (M.giro == null) M.giro = rumo;
  if (e.estado !== 'morto' && !(e.stun>0)){
    const d = rumo - M.giro;
    M.giro += Math.atan2(Math.sin(d),Math.cos(d)) * (1-Math.exp(-dt*(e.chefe ? 5 : 10)));
  }
  const prepara = e.estado === 'prep' && golpe ? Math.min(1,e.t/golpe.prep) : 0;
  // Transferência de peso: aceleração até o contato e retorno mais longo.
  const colosso=e.b.colossal, pesado=colosso||e.b.pesado||e.sub||e.chefe;
  const tempo=colosso?.4:pesado?.35:e.voa?.24:.29;
  const t=e.estado==='atq'?Math.min(1,e.t/tempo):1;
  const bote=Math.sin(Math.PI*(t**.55));
  const carga=golpe?.revide?prepara:prepara*prepara;
  const recuo = Math.min(1,e.reage || 0);
  if(M.gesto){
    a3dGestoPasso(e,M,dt,golpe,prepara,J.tempo);
    sx=sy=1;
  }else{
    const avanco=(e.voa?.38:e.tipo==='lobo'?.29:pesado?.105:.16)*e.b.alt;
    const desloca=avanco*(bote-.36*carga-.46*(e.reage||0));
    M.grp.position.x+=Math.sin(M.giro)*desloca;
    M.grp.position.z+=Math.cos(M.giro)*desloca;
    const braco=e.tipo==='automato'||e.tipo==='ciclope'||e.sub;
    const giro=e.sub?0:golpe?.revide?-.26:braco?.34:e.voa?.16:.07;
    const aereo=e.vooCombo?Math.min(1,e.altSalto/1.25):0;
    // De frente recua, de costas tomba para a frente, de lado tomba para o lado (sem direção conhecida, como antes).
    const ix=e.impX||0, iz=e.impZ||0, tem=!!(ix||iz), sg=Math.sin(M.giro), cg=Math.cos(M.giro);
    const fr=tem?-(ix*sg+iz*cg):1, la=tem?ix*cg-iz*sg:0;
    const kr=(pesado?.1:.21)*recuo*((e.chefe||e.sub)&&!e.impForte?A3D_INCLINA.chefeLeve:1);
    M.grp.rotation.set(-.54*aereo+.13*bote-.12*carga-kr*fr,
      M.giro+giro*(bote-carga), rot*(pesado?.58:.82)+(tem?-A3D_INCLINA.lado*kr*la:.06*recuo));
    if(pesado){sx=1+(sx-1)*.36;sy=1+(sy-1)*.42-.052*carga-.03*bote;}
  }
  M.grp.scale.set(k*sx, k*sy, k*sx);
  if(M.cabecas||M.pose){
    const m=M.m1.material;m.color.setRGB(r,g,b);m.opacity=op;
    if(m.transparent!==(op<.99)){m.transparent=op<.99;m.depthWrite=!m.transparent;m.needsUpdate=true;}
    if(M.pose)M.pose(J.tempo,prepara,bote,recuo);else a3HidraPose(J,e,M,dt,prepara,bote,recuo); return;
  }
  const atk = !!(e.poseAtk && M.m2);
  if (M.l1){ const dc = Math.hypot(cam.x - M.grp.position.x, cam.z - M.grp.position.z); M.longe = M.longe ? dc > (J.leve?8:J.movel&&!e.chefe&&!e.sub?10:A3D_LOD.sai) : dc > (J.leve?10:J.movel&&!e.chefe&&!e.sub?12:A3D_LOD.entra); }
  const L = !!M.longe;
  M.m1.visible = !atk && !L; if (M.l1) M.l1.visible = !atk && L;
  if (M.m2) M.m2.visible = atk && !(L && M.l2); if (M.l2) M.l2.visible = atk && L;
  /* passo nas pernas: só andando no chão (a harpia voa) */
  const anda = !e.voa && !(e.stun>0) && e.estado === 'andar' && e.passo !== M.pp ? 1 : 0; M.pp = e.passo;
  M.anda = (M.anda || 0) + (anda - (M.anda || 0)) * (1-Math.exp(-dt*12));
  if (M.rig) M.rig.pose(J, e, M, dt);   /* v0.26/v0.41: o corpo todo pelo esqueleto (o passo do shader fica desligado) */
  const dom = !e.chefe && !e.sub && J.dominioTema;   /* v0.73: criaturas no elemento do domínio */
  if (dom){ r *= dom.tinta[0]; g *= dom.tinta[1]; b *= dom.tinta[2]; }
  for (const m of [M.m1, M.m2]){ if (!m) continue; const mt = m.material, tr = op < .99;
    mt.color.setRGB(r, g, b);
    if (dom) mt.emissive.setHex(dom.brilho).multiplyScalar(.09 + .05 * Math.sin(J.tempo * 3 + e.x));
    else if ((e.chefe || e.sub) && J.dominioTema) mt.emissive.setHex(J.dominioTema.brilho).multiplyScalar(.045 + .02 * Math.sin(J.tempo * 3 + e.x));   /* C3PO B4: chefe/sub no domínio, sem tinta cheia */
    mt.opacity = op; const u = mt.userData.U; u.uPasso.value = e.passo || 0; u.uAnda.value = M.rig ? 0 : M.anda;
    u.uMob.value=M.gesto && !M.rig ? 1 : 0;
    if(u.uMob.value){
      u.uMarcha.value.copy(M.marcha); u.uAcao.value.copy(M.acao); u.uBracos.value.copy(M.bracos); u.uTranco.value.copy(M.tranco);
    }else if (!M.rig) u.uAcao.value.lerp(M.acao.set(prepara,bote,recuo),1-Math.exp(-dt*24));
    u.uForma.value.set(e.tipo === "lobo" ? 1 : 0, e.sub || e.tipo === "ciclope" ? 1 : 0,e.tipo==="gorgona"?1:0,e.tipo==="automato"?1:0);
    u.uVoo.value = e.voa && e.estado !== 'morto' && !M.rig ? 1 : 0;   /* v0.48: com esqueleto as asas batem pelos ossos */ u.uBate.value = J.tempo * 8.5 + (M.faseAsa ??= e.x * 3);
    u.uPano.value = e.estado === 'morto' ? 0 : M.pano; u.uT.value = J.tempo + e.x;
    u.uResp.value = e.estado === 'morto' || M.rig ? 0 : A3D_M3.resp;
    if (mt.transparent !== tr){ mt.transparent = tr; mt.depthWrite = !tr; mt.needsUpdate = true; } }
}
function a3dCorpo3DRemover(J, e){
  if (!e.m3) return;
  if(e.m3.viva){ e.m3.m1.skeleton.dispose(); e.m3.m1.material.dispose(); if(e.m3.propria)e.m3.m1.geometry.dispose(); J.cena.remove(e.m3.grp); e.m3=null; return; }
  if(e.m3.rig)e.m3.m1.skeleton?.dispose();
  if(e.m3.cabecas||e.m3.pose){e.m3.m1.material.normalMap?.dispose();e.m3.m1.geometry.dispose();e.m3.m1.skeleton.dispose();}
  J.cena.remove(e.m3.grp); [e.m3.m1, e.m3.m2].forEach(m => { if (m) m.material.dispose(); });   /* a forma é compartilhada pelo tipo */
  e.m3 = null;
}
/* v0.18.1: TITÃ acorrentado em 3D (cenário, js/ascensao/cenario3d.js). A forma foi gerada da própria pintura do titã; a
   figura fica onde estava no cartão (mesmo centro, mesma altura da figura pintada, mesma direção) e recebe a pintura
   projetada de frente. Devolve o grupo já no lugar, ou null sem a forma (aí fica o cartão). */
function a3dTita3D(J, T, tex, img, card, WT, HT){
  const g = m3Geometria(J, 'tita'); if (!g) return null;
  const bb = g.userData.caixa, cx = m3Caixa(J, img), mat = materialMonstro(T, tex, cx, bb);
  mat.userData.U.uAuto.value = A3D_M3.tita;   /* luz própria: de longe a pintura do titã lê como no cartão, mesmo do lado da sombra */
  mat.transparent = true;   /* com a tela em pé ele se desfaz na névoa quando o Hades chega perto (opacidade) */
  const m = new T.Mesh(g, mat); m.position.set(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
  const grp = new T.Group(); grp.add(m);
  const k = (cx[3] - cx[1]) * HT / (bb.max.y - bb.min.y);
  grp.scale.setScalar(k); grp.rotation.copy(card.rotation); grp.renderOrder = 1;
  /* a frente do corpo (não o meio) fica no plano da pintura: com o volume para trás, ele não avança sobre a escada nem cresce no quadro */
  const recuo = -.85 * k * (bb.max.z - bb.min.z) / 2;
  grp.position.copy(new T.Vector3(((cx[0] + cx[2]) / 2 - .5) * WT, (.5 - (cx[1] + cx[3]) / 2) * HT, recuo).applyMatrix4(card.matrixWorld));
  grp.updateMatrixWorld(true);
  grp.material = mat;   /* o cenário ajusta a opacidade em J.tita.material, como fazia no cartão */
  return grp;
}
/* pré-aquecimento: decodifica as formas de todos os tipos e devolve um material para compilar o shader antes da luta */
function a3dAquecer3D(J){
  const novas = typeof a3BichosAquecer === 'function' ? a3BichosAquecer(J) : [];
  if (typeof MODELOS_MONSTROS !== 'object'){ J.vsAquecer = novas; return null; }
  let mat = null;
  Object.values(A3D.mobs).concat([A3D.chefe, A3D.subchefe]).forEach(b => {
    const n = m3NomeDe(b.img), g = m3Geometria(J, n); m3Geometria(J, n + '-ataque');
    m3GeometriaLonge(J, n); m3GeometriaLonge(J, n + '-ataque');   /* v0.24: as formas de longe também ficam prontas antes da luta */
    const img = J.imgs[b.img], t = img && a3dTexDe(J, img);
    if (!mat && g && t) mat = materialMonstro(THREE, t, m3Caixa(J, img), g.userData.caixa, null, n);
  });
  /* moldes r2: com vistas a chave do shader muda ('m3v' + quantidade). Aquece o material com vistas de cada tipo que tem
     esqueleto, e um corpo sem esqueleto por quantidade de vistas; sem isso o 1º monstro com vistas compilava na luta */
  const tudo = Object.values(A3D.mobs).concat([A3D.chefe, A3D.subchefe]);
  const matV = n => { const b = tudo.find(x => x && m3NomeDe(x.img) === n), img = b && J.imgs[b.img], g = img && m3Geometria(J, n), V = g && m3Vistas(J, n, g);
    return mat && V ? materialMonstro(THREE, m3TexEspalhada(J, img), m3Caixa(J, img), g.userData.caixa, V, n) : mat; };
  J.vsAquecer = novas;   /* v1.50: malha, pele e programa das criaturas esculpidas sobem antes da luta */
  if (mat){ const feitas = new Set(); for (const n of Object.keys(M3_VISTAS)){ const k = Math.min(3, M3_VISTAS[n].length); if (feitas.has(k)) continue;
    const m = matV(n); if (m === mat) continue; feitas.add(k); const o = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), m); o.castShadow = true; J.vsAquecer.push(o); } }
  if (mat && typeof a3dQuimeraAquecer === 'function') J.qmAquecer = a3dQuimeraAquecer(J, matV('quimera'));   /* v0.26: o shader com esqueleto */
  if (mat && typeof a3dLoboAquecer === 'function') J.lbAquecer = a3dLoboAquecer(J, matV('lobo'));         /* v0.46: o do lobo (20 ossos) */
  if (mat && typeof a3dAutomatoAquecer === 'function') J.atAquecer = a3dAutomatoAquecer(J, matV('automato'));   /* moldes r4: com as vistas */ /* v0.47: 19 ossos (autômato e Minotauro) */
  if (mat && typeof a3dAutomatoAquecer === 'function' && matV('minotauro') !== mat) J.mnAquecer = a3dAutomatoAquecer(J, matV('minotauro'));   /* moldes r2: Minotauro com vistas (19 ossos) */
  if (mat && typeof a3dHarpiaAquecer === 'function') J.hpAquecer = a3dHarpiaAquecer(J, matV('harpia'));     /* v0.48: 16 ossos (harpia) */
  return mat;
}

// O arco começa no fim do aviso. O pico coincide com a resolução do dano.
// As curvas de recuperação de cada esqueleto continuam após o contato.
function a3ContatoRig(e,M,dt,antecipacao){
  const R=M.rig,w=R.w;
  if(e.estado==='prep' && e.golpe && !(e.stun>0)){
    const dur=e.golpe.prep;
    R.kPrep=Math.min(1,e.t/Math.max(.01,dur-M.gesto.disparo));
    w.prep=M.acao.x;
    w.atq=M.acao.y;
    R.tAtq=antecipacao*w.atq;
  }else if(e.estado==='atq' && !(e.stun>0)){
    w.prep=0;w.atq=1;R.tAtq=e.t+antecipacao;
  }else{
    const k=Math.exp(-dt*18);
    w.prep*=k;w.atq*=k;
  }
}

// A mão e a clava da malha original formam uma ilha rígida.
// Máscara por vértice do Ciclope (corte mínimo nas faces fundidas à coxa).
function a3RigClava(T,g){
  const ossos=[];
  function osso(pai,x,y,z){
    const b=new T.Bone();b.position.set(x,y,z);ossos.push(b);if(pai)pai.add(b);return b;
  }
  const raiz=osso(null,0,0,0),peito=osso(raiz,0,1.05,0);
  const ombro=osso(peito,-.45,.65,.21),punho=osso(ombro,-.08,-.74,.3);
  const pernaD=osso(raiz,-.27,.92,.1),pernaE=osso(raiz,.27,.92,-.1);
  const ponta=osso(punho,.65,-.6,.16);
  if(!g.attributes.skinWeight){
    const mask=atob('///wOfHAwAH/gBwAAAf+AEAAMcAf4AAB+ADx8AAA/dg/gAAO+IMDgeMAAeH4BgAyADdwIAHAAcAAwAAAAAAAAAAwAEAAAAAAAAHAAAKegD4AAA4A4AABgHHB4cAcAAAYfABgAcAD8DwAH+AHAAGADAMAA+AAAAAAMAHAAHAAHgAAMAAA4+AAADgAAHAAAAAAAAOAAAAAAAOAAAAAAH84AAAA8AAAAPAAAeAAAAB+AAwAAAEAAAAAYCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH6DsD4fjl2D5AjjgAgDyAAGggAAAAAAAABJAjgAAAAIIAkAAAEwDABwYgAR4AcYAAAABAAABAAAAAEAAgAAACAAAAAAAAAAAAAH9iQGAH4MFvA6MIAKAAAgAAALQBAkQAwAAAAAQAADAQAAAHAAADAAAAAAAAPCAABAACAEAB4AoBAAAAMBDwgQAYQACAAAAAAAAAAAAAAAPP/rIeoAAAAAQiAAAlgCAAAAAAAOOmADOPYc5EeGiBnw3CAtAAADAAAAAAAAAA');
    const p=g.attributes.position,I=g.index.array,idx=[],ids=[],w=[],suave=T.MathUtils.smoothstep;
    const arma=i=>!!(mask.charCodeAt(i>>3)&(128>>(i&7)));
    for(let i=0;i<I.length;i+=3){
      const a=I[i],b=I[i+1],c=I[i+2];
      if(Math.max(p.getY(a),p.getY(b),p.getY(c))<1.35 && (arma(a)!==arma(b)||arma(b)!==arma(c)))continue;
      idx.push(a,b,c);
    }
    g.setIndex(idx);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(arma(i)|| (y>=1.45 && x<-.32 && z>.12)){
        const mao=1-suave(y,1.02,1.22),braco=1-suave(y,1.47,1.89);
        ids.push(3,2,1,0);w.push(mao,braco-mao,1-braco,0);
      }else{
        const pernas=1-suave(y,.63,1.03),tronco=suave(y,.93,1.42);
        ids.push(x<0?4:5,1,0,0);w.push(pernas,tronco,1-pernas-tronco,0);
      }
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));
  }
  const eixo=new T.Vector3(1,0,0).normalize(),de=ponta.position.clone().normalize();
  const alvo=new T.Vector3(),q=new T.Quaternion(),inv=new T.Quaternion();
  return {ossos,esq:new T.Skeleton(ossos),ponta,pose(J,e,M){
    const lateral=e.golpe?.lateral;
    const a=M.acao.x,b=M.acao.y,passo=Math.sin(e.passo||0)*M.anda;
    pernaD.quaternion.setFromAxisAngle(eixo,.34*passo);
    pernaE.quaternion.setFromAxisAngle(eixo,-.34*passo);
    peito.quaternion.setFromAxisAngle(eixo,-(lateral?.03:.15)*a+(lateral?.16:.42)*b-.13*M.tranco.z+.018*Math.sin(J.tempo*2));
    ombro.rotation.set(-(lateral?.73:1.86)*a-.62*b+.12*passo,-.1*a,-.25*a+.61*b);
    // O punho acompanha o ombro. A cabeça da arma descreve um arco até o solo.
    const ang=(lateral?.1:.72)*a-(lateral?.17:.6)*b;
    alvo.set(.68*Math.cos(ang),Math.sin(ang),.73*Math.cos(ang)).normalize();
    inv.copy(peito.quaternion).multiply(ombro.quaternion).invert();
    alvo.applyQuaternion(inv);
    q.setFromUnitVectors(de,alvo);
    punho.quaternion.identity().slerp(q,Math.min(1,a+b));
  }};
}
