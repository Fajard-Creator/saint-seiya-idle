/* =========================================================
   PROTAGONISTA 3D (v0.50 — Adendo V3.1, etapa C: editor de aparência + modelo-base)
   Corpo humano real (assets CC0 do MakeHuman, preparados no Blender por tools/protagonista-blender.py) com os MESMOS
   ossos do Hades, então as animações de hades-anim.js servem para ele (os golpes por classe são a etapa E).
   Uma malha só (corpo + olhos + sobrancelhas + 7 penteados); a forma vem de base + variações:
   tipo de corpo (a/b), altura e porte (deslizantes, contínuos) e 10 rostos; pele, olhos, cabelo, barba e marca
   são tinta (sem baixar nada a mais). O arquivo (~4,7 MB) só carrega ao abrir o editor ou um modo 3D.
   Barba e marcas são desenhadas no próprio material, em coordenadas do corpo em repouso; os números delas
   são de ajuste visual.
   ========================================================= */
const PROT3D_ARQ = 'js/data/protagonista3d.js';
let cargaProt3D = null;
function carregarProt3D(){
  if (window.PROT3D && PROT3D.imgs) return Promise.resolve(true);
  if (!cargaProt3D) cargaProt3D = (window.THREE ? Promise.resolve() : loadThree())
    .then(() => window.PROT3D ? null : loadScript(PROT3D_ARQ))
    .then(() => {
      const X = window.PROT3D; if (!X || !window.THREE) return false;
      const L = [['pele', X.tex.pele], ['olho', X.tex.olho], ['sobr', X.tex.sobrancelha[0]], ['sobrA', X.tex.sobrancelha[1]]];
      X.tex.cabelos.forEach((c, i) => { L.push(['cab' + i, c[0]], ['cabA' + i, c[1]]); });
      return Promise.all(L.map(([k, src]) => new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok([k, im]); im.onerror = erro; im.src = src; })))
        .then(l => { X.imgs = Object.fromEntries(l); return true; });
    })
    .catch(e => { console.warn('protagonista 3D não carregou:', e && e.message); return false; })
    .finally(() => { cargaProt3D = null; });
  return cargaProt3D;
}

/* ---------- dados decodificados (uma vez) ---------- */
const p3bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
function p3Dados(){
  const X = PROT3D; if (X._d) return X._d;
  const d = {corpos:{}, rostos:[null], partes:{}};
  for (const c in X.corpos){
    const r = X.corpos[c], q = new Int16Array(p3bin(r.base)), lo = r.caixa.slice(0, 3), hi = r.caixa.slice(3), b = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++){ const k = i % 3; b[i] = (q[i] + 32767) / 65534 * (hi[k] - lo[k]) + lo[k]; }
    const dd = {};
    for (const k in r.d){ const a = new Int8Array(p3bin(r.d[k][1])), s = r.d[k][0], f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] * s; dd[k] = f; }
    d.corpos[c] = {base:b, d:dd, ossos:r.ossos, od:r.od};
  }
  X.rostos.forEach((r, i) => { if (!r) return; const ib = p3bin(r.i);
    d.rostos[i] = {idx:X.n > 65535 ? new Uint32Array(ib) : new Uint16Array(ib), d:new Int8Array(p3bin(r.d[1])), s:r.d[0]}; });
  X.partes.forEach(p => { const ib = p3bin(p.idx);
    d.partes[p.k] = {ini:p.ini, n:p.n, idx:p.idx32 ? new Uint32Array(ib) : new Uint16Array(ib), uv:new Uint16Array(p3bin(p.uv)), solda:new Uint16Array(p3bin(p.solda))}; });
  d.idx = new Uint8Array(p3bin(X.pesos.idx)); d.pes = new Uint8Array(p3bin(X.pesos.pes)); d.reg = new Uint8Array(p3bin(X.regioes));
  return (X._d = d);
}
/* posições (vértices e ossos) de uma aparência: base do tipo de corpo + altura/porte + rosto */
function p3Forma(ap){
  const D = p3Dados(), C = D.corpos[ap.corpo === 'b' ? 'b' : 'a'], P = C.base.slice();
  const h = (ap.altura ?? .5) * 2 - 1, p = (ap.porte ?? .5) * 2 - 1;
  const w = {pp:Math.max(0, p), pn:Math.max(0, -p)};
  for (const k in w) if (w[k] > 0){ const d = C.d[k], f = w[k]; for (let i = 0; i < P.length; i++) P[i] += d[i] * f; }
  const r = D.rostos[ap.rosto | 0];
  if (r) for (let j = 0; j < r.idx.length; j++){ const v = r.idx[j] * 3; P[v] += r.d[j * 3] * r.s; P[v + 1] += r.d[j * 3 + 1] * r.s; P[v + 2] += r.d[j * 3 + 2] * r.s; }
  const B = C.ossos.map((o, i) => { const q = o.slice(); for (const k in w) if (w[k] > 0){ const e = C.od[k][i]; q[0] += e[0] * w[k]; q[1] += e[1] * w[k]; q[2] += e[2] * w[k]; } return q; });
  /* altura: escala (±8% na altura, metade disso na largura) — ajuste visual */
  const sy = 1 + h * .08, sx = 1 + h * .04;
  for (let i = 0; i < P.length; i += 3){ P[i] *= sx; P[i + 1] *= sy; P[i + 2] *= sx; }
  B.forEach(q => { q[0] *= sx; q[1] *= sy; q[2] *= sx; });
  return {P, B};
}
/* índice com o corpo, os olhos, as sobrancelhas e o penteado escolhido (7 = raspado) */
function p3Indice(T, g, cabelo){
  const D = p3Dados(), lista = [['corpo', 0], ['olhos', 1], ['sobrancelhas', 2]];
  if (cabelo >= 0 && cabelo < PROT3D.penteados.length) lista.push(['cabelo' + (cabelo + 1), 3]);
  let n = 0; lista.forEach(([k]) => { n += D.partes[k].idx.length; });
  const ix = new Uint32Array(n); let j = 0; g.clearGroups();
  lista.forEach(([k, m]) => { const p = D.partes[k]; g.addGroup(j, p.idx.length, m); for (let i = 0; i < p.idx.length; i++) ix[j++] = p.idx[i] + p.ini; });
  g.setIndex(new T.BufferAttribute(ix, 1));
}
/* normais iguais dos dois lados das costuras de UV (senão aparece um risco duro) */
function p3Normais(g){
  g.computeVertexNormals();
  const D = p3Dados(), N = g.attributes.normal.array;
  for (const k in D.partes){ const p = D.partes[k]; let m = 0; for (let i = 0; i < p.n; i++) if (p.solda[i] > m) m = p.solda[i];
    const acc = new Float32Array((m + 1) * 3);
    for (let i = 0; i < p.n; i++){ const s = p.solda[i] * 3, v = (p.ini + i) * 3; acc[s] += N[v]; acc[s + 1] += N[v + 1]; acc[s + 2] += N[v + 2]; }
    for (let i = 0; i < p.n; i++){ const s = p.solda[i] * 3, v = (p.ini + i) * 3, l = Math.hypot(acc[s], acc[s + 1], acc[s + 2]) || 1;
      N[v] = acc[s] / l; N[v + 1] = acc[s + 1] / l; N[v + 2] = acc[s + 2] / l; } }
  g.attributes.normal.needsUpdate = true;
}
/* pontos do rosto (para barba e marcas), medidos na forma atual */
function p3Marcos(P){
  const D = p3Dados(), lab = [0, 0, 0], oE = [0, 0, 0], oD = [0, 0, 0]; let nl = 0, ne = 0, nd = 0;
  const c = D.partes.corpo;
  for (let i = 0; i < c.n; i++) if (D.reg[(c.ini + i) * 2 + 1] > 128){ const v = (c.ini + i) * 3; lab[0] += P[v]; lab[1] += P[v + 1]; lab[2] += P[v + 2]; nl++; }
  const o = D.partes.olhos;
  for (let i = 0; i < o.n; i++){ const v = (o.ini + i) * 3, a = P[v] > 0 ? oE : oD; a[0] += P[v]; a[1] += P[v + 1]; a[2] += P[v + 2]; if (P[v] > 0) ne++; else nd++; }
  const m = (a, n) => a.map(x => x / Math.max(1, n));
  return {lab:m(lab, nl), oE:m(oE, ne), oD:m(oD, nd)};
}

const p3Cor = (T, hex) => new T.Color(hex).convertSRGBToLinear();
const p3Tex = (T, im, rep) => { const t = new T.Texture(im); t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; };
/* textura "relativa" (média 0,5): a cor escolhida manda, a textura só dá o detalhe */
function p3Relativo(sh){
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n  vec4 texelColor = texture2D( map, vUv );\n  diffuseColor.rgb *= texelColor.rgb * 2.0;\n#endif');
}
function p3Materiais(T){
  const I = PROT3D.imgs;
  const U = {uBarba:{value:0}, uMarca:{value:0}, uSardas:{value:0}, uCicatriz:{value:0}, uCorCab:{value:new T.Color()}, uCorMarca:{value:new T.Color()}, uRaspado:{value:0},
    uLab:{value:new T.Vector3()}, uOE:{value:new T.Vector3()}, uOD:{value:new T.Vector3()}, uOlhos:{value:.07}, uBrE:{value:new T.Vector4()}, uBrD:{value:new T.Vector4()}, uT:{value:0}, uRoupa:{value:new T.Vector4()}, uLarg:{value:new T.Vector2()}, uCorpoB:{value:0}};
  const pele = new T.MeshStandardMaterial({map:p3Tex(T, I.pele), roughness:.62, metalness:0, skinning:true, side:T.DoubleSide, shadowSide:T.BackSide});
  pele.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 reg;\nvarying vec2 vReg;\nvarying vec3 vP0;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg = reg; vP0 = position;');
    sh.fragmentShader = `uniform float uBarba, uMarca, uSardas, uCicatriz, uRaspado, uOlhos, uT, uCorpoB; uniform vec3 uCorCab, uCorMarca, uLab, uOE, uOD; uniform vec4 uBrE, uBrD, uRoupa; uniform vec2 uLarg;
varying vec2 vReg; varying vec3 vP0;
float p3h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float p3ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(p3h(i), p3h(i + vec2(1., 0.)), f.x), mix(p3h(i + vec2(0., 1.)), p3h(i + vec2(1., 1.)), f.x), f.y); }
float faixa(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
/* roupa de base (até a armadura da etapa E): tanga/saiote de linho escuro com cinto; faixa no peito no tipo 2 */
float cinto = 0.;
float roupa(){
  float y = vP0.y, ax = abs(vP0.x);
  float barra = uRoupa.y + .02 * sin(vP0.x * 60.) ;
  float r = smoothstep(barra - .006, barra + .006, y) * (1. - smoothstep(uRoupa.x - .006, uRoupa.x + .006, y)) * (1. - smoothstep(uLarg.x - .02, uLarg.x, ax));
  cinto = faixa(y, uRoupa.x - .05, uRoupa.x - .012, .004) * r;
  r = max(r, uCorpoB * faixa(y, uRoupa.z, uRoupa.w, .008) * (1. - smoothstep(uLarg.y - .02, uLarg.y, ax)));
  return r;
}
/* costeleta: faixa de pelo à frente da orelha, do cabelo até o meio da orelha; afina embaixo e tem borda irregular */
float costeleta(vec3 q){ float t = clamp((q.y - .3) / 1.4, 0., 1.), z = q.z + (p3ruido(vP0.yz * 150.) - .5) * .12;
  return .88 * smoothstep(.95, 1.1, abs(q.x)) * faixa(q.y, .34, 1.85, .14) * faixa(z, -1.52, mix(-1.3, -.96, t), .09); }   /* medido no visor com faixas: a orelha ocupa z ≈ −2 a −1,5 e, y ≈ 0,1 a 1,1 e */
/* bigode: linha central que desce até os cantos da boca e afina nas pontas, com leve vão sob o nariz */
float bigode(vec3 q){ float ax = abs(q.x), yc = .4 - .5 * ax * ax, h = .14 * (1. - .5 * ax / .7);
  return (1. - smoothstep(h * .6, h, abs(q.y - yc))) * (1. - smoothstep(.6, .72, ax)) * (1. - .35 * (1. - smoothstep(.03, .09, ax))); }
/* barba: 1 rala, 2 cavanhaque, 3 bigode, 4 curta, 5 cheia, 6 costeletas, 7 bigode e costeletas — em unidades da distância entre os olhos (e) */
float barba(){
  if (uBarba < .5) return 0.;
  vec3 q = (vP0 - uLab) / uOlhos; float frente = smoothstep(-1.9, -1.1, q.z), sl = 1. - smoothstep(.3, .7, vReg.y);
  float lado = 1. - smoothstep(1.35, 1.75, abs(q.x)), m = 0.;
  if (uBarba < 1.5) m = .45 * faixa(q.y, -1.95, .62, .12) * lado * frente;
  else if (uBarba < 2.5) m = faixa(q.y, -1.7, .58, .1) * (1. - smoothstep(.45, .62, abs(q.x))) * frente + faixa(q.y, .12, .58, .06) * (1. - smoothstep(.62, .78, abs(q.x)));
  else if (uBarba < 3.5) m = bigode(q) * frente;
  else if (uBarba < 4.5) m = .82 * faixa(q.y, -1.95, .62, .1) * lado * frente;
  else if (uBarba < 5.5) m = faixa(q.y, -2.1, .64, .12) * (1. - smoothstep(1.45, 1.85, abs(q.x))) * smoothstep(-1.75, -1.05, q.z);
  else if (uBarba > 6.5) m = bigode(q) * frente;
  m *= sl * (1. - smoothstep(.9, 1.3, q.y - abs(q.x) * .35));      /* não sobe às bochechas altas */
  if (uBarba > 5.5) m = max(m, costeleta(q));
  return clamp(m, 0., 1.);
}
/* marca mística (brilha na cor do elemento): 1 risco no olho, 2 selo na testa, 3 riscos nas faces, 4 faixas nos braços, 5 linha do queixo */
float marca(){
  if (uMarca < .5) return 0.;
  float e = uOlhos, m = 0.;
  if (uMarca < 1.5){ vec3 d = vP0 - uOE; m = (1. - smoothstep(.04 * e, .075 * e, abs(d.x + d.y * .05))) * faixa(d.y, -1.15 * e, .95 * e, .05 * e) * step(.6 * e, d.z + e); }
  else if (uMarca < 2.5){ vec3 c = (uOE + uOD) * .5 + vec3(0., .78 * e, 0.); vec3 d = vP0 - c; float r = abs(d.x) + abs(d.y) * .8;
    m = (faixa(r, .2 * e, .27 * e, .02 * e) + (1. - smoothstep(.05 * e, .08 * e, r))) * step(c.z - .8 * e, vP0.z); }
  else if (uMarca < 3.5){ for (int s = 0; s < 2; s++){ vec3 o = s == 0 ? uOE : uOD; vec3 d = vP0 - o; float u = d.x * (s == 0 ? 1. : -1.);
      for (int k = 0; k < 3; k++){ float yk = -(.38 + .15 * float(k)) * e + u * .22;   /* três riscos finos em cada face, um pouco inclinados */
        m += (1. - smoothstep(.018 * e, .034 * e, abs(d.y - yk))) * faixa(u, .02 * e, .5 * e - .06 * e * float(k), .03 * e) * step(o.z - .9 * e, vP0.z); } } }
  else if (uMarca < 4.5){ for (int s = 0; s < 2; s++){ vec4 a = s == 0 ? uBrE : uBrD; float t = (vP0.y - a.y) / max(.01, a.w);
      m += faixa(t, .15, .85, .02) * (1. - smoothstep(.07, .14, fract(t * 3.) )) * step(.16, abs(vP0.x)) * step(0., (vP0.x - a.x * .7) * sign(a.x)); } }
  else { vec3 d = vP0 - uLab; m = (1. - smoothstep(.035 * e, .065 * e, abs(d.x))) * faixa(d.y, -1.85 * e, -.42 * e, .05 * e) * step(uLab.z - .8 * e, vP0.z); }
  return clamp(m, 0., 1.);
}
/* etapa F: sardas (1 leves, 2 marcadas) no nariz e nas maçãs do rosto, em pontinhos irregulares */
float sardas(){
  if (uSardas < .5) return 0.;
  float e = uOlhos; vec3 c = (uOE + uOD) * .5; vec3 d = (vP0 - c) / e;
  float zona = faixa(d.y, -.82, -.12, .1) * (1. - smoothstep(.8, 1.05, abs(d.x))) * step(-.9, d.z);
  vec2 p = d.xy * 21., i = floor(p), f = fract(p) - .5; vec2 o = vec2(p3h(i + 3.1), p3h(i + 7.7)) - .5;
  float r = .16 + .14 * p3h(i + 11.3), lim = uSardas > 1.5 ? .38 : .62;
  return zona * step(lim, p3h(i)) * (1. - smoothstep(r * .6, r, length(f - o * .5)));
}
/* etapa F: cicatriz (1 sobrancelha, 2 bochecha, 3 lábio, 4 nariz) — núcleo claro e liso com borda mais escura (relevo) */
float segm(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
vec2 cicatriz(){
  if (uCicatriz < .5) return vec2(0.);
  float e = uOlhos, d = 9., w = .055 * e; vec3 c = (uOE + uOD) * .5, ref = c;
  if (uCicatriz < 1.5){ ref = uOE; d = segm(vP0.xy, uOE.xy + vec2(.02, .08) * e, uOE.xy + vec2(.22, .78) * e); }
  else if (uCicatriz < 2.5){ ref = uOD; d = segm(vP0.xy, uOD.xy + vec2(-.42, -.26) * e, uOD.xy + vec2(-.02, -1.02) * e); w = .065 * e; }
  else if (uCicatriz < 3.5){ ref = uLab; d = segm(vP0.xy, uLab.xy + vec2(.15, -.2) * e, uLab.xy + vec2(.3, .48) * e); }
  else { d = segm(vP0.xy, c.xy + vec2(-.36, -.3) * e, c.xy + vec2(.32, -.12) * e); }
  float z = step(ref.z - .75 * e, vP0.z);
  return vec2(1. - smoothstep(w * .45, w * .7, d), faixa(d, w * .55, w * 1.25, w * .2)) * z;
}
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  float bb = barba(); diffuseColor.rgb = mix(diffuseColor.rgb, uCorCab * (.8 + .2 * p3ruido(vP0.xy * 90.)), bb * .9);
  float rp = roupa(); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.032, .019, .011) * (.85 + .3 * p3ruido(vP0.xy * 22.)) + vec3(.12, .075, .03) * cinto, rp);
  diffuseColor.rgb = mix(diffuseColor.rgb, uCorCab * .7, vReg.x * (uRaspado > .5 ? .42 : .88));
  float sd = sardas(); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.66, .52, .42), sd * .8);
  vec2 cz = cicatriz(); diffuseColor.rgb *= 1. - .28 * cz.y; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.24, 1.05, 1.03) + vec3(.03, .006, .006), cz.x * .72);
  float mk = marca(); diffuseColor.rgb = mix(diffuseColor.rgb, uCorMarca, mk * .85);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += uCorMarca * mk * (1.1 + .35 * sin(uT * 2.2));`);
    p3Relativo(sh);   /* depois: a troca acima usa o ponto do map_fragment */
  };
  const olho = new T.MeshStandardMaterial({map:p3Tex(T, I.olho), roughness:.25, metalness:0, skinning:true});
  const UO = {uIris:{value:new T.Color()}, uIris2:{value:new T.Color()}};   /* uIris2: olho esquerdo (heterocromia) */
  olho.onBeforeCompile = sh => { Object.assign(sh.uniforms, UO);
    sh.vertexShader = 'varying float vLadoO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLadoO = position.x;');
    sh.fragmentShader = 'uniform vec3 uIris, uIris2;\nvarying float vLadoO;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  float g = texture2D( map, vUv ).r; float es = smoothstep(.52, .7, g);
  diffuseColor.rgb = mix((vLadoO > 0. ? uIris2 : uIris) * g * 2.2, vec3(.86, .84, .8) * g * 1.05, es);
#endif`); };
  const fios = (map, alfa) => { const m = new T.MeshStandardMaterial({map, alphaMap:alfa, alphaTest:.42, side:T.DoubleSide, roughness:.55, metalness:.05, skinning:true});
    m.onBeforeCompile = p3Relativo; return m; };
  const sobr = fios(p3Tex(T, I.sobr), p3Tex(T, I.sobrA));
  const cab = fios(null, null);
  return {lista:[pele, olho, sobr, cab], pele, olho, sobr, cab, U, UO};
}

/* cria o protagonista: SkinnedMesh com os ossos do Hades; m.userData.prot.aplicar(ap, el) muda a aparência */
function criarProtagonista3D(T, ap, el){
  if (!window.PROT3D || !PROT3D.imgs) return null;
  const D = p3Dados(), X = PROT3D, g = new T.BufferGeometry();
  const uv = new Float32Array(X.n * 2), sk = new Float32Array(X.n * 2);
  for (const k in D.partes){ const p = D.partes[k]; for (let i = 0; i < p.n * 2; i++) uv[p.ini * 2 + i] = p.uv[i] / 65535; }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setAttribute('reg', new T.BufferAttribute(new Uint8Array(D.reg), 2, true));
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(X.n * 3), 3));
  const M = p3Materiais(T);
  let F = p3Forma(ap);
  g.attributes.position.array.set(F.P);
  p3Indice(T, g, ap.cabelo);
  const rig = montarRig(T, g, {ossos:X.ossos.map((o, i) => ({n:o.n, pai:o.pai, p:F.B[i]})), idx:D.idx, pes:D.pes});
  p3Normais(g); g.computeBoundingBox(); g.computeBoundingSphere();
  const mesh = new T.SkinnedMesh(g, M.lista); mesh.add(rig.ossos[0]); mesh.bind(rig.esq);
  mesh.frustumCulled = false; mesh.castShadow = true; mesh.userData.rig = rig; rig.abaixa = 0;
  let atual = {};
  const formaChave = a => [a.corpo, (+a.altura).toFixed(3), (+a.porte).toFixed(3), a.rosto].join('|');
  function forma(a){
    F = p3Forma(a); g.attributes.position.array.set(F.P); g.attributes.position.needsUpdate = true; p3Normais(g); g.computeBoundingSphere();
    /* ossos: novas posições de repouso e novo "bind" (a animação reaplica as rotações no quadro seguinte) */
    rig.ossos.forEach((b, i) => { const o = X.ossos[i], p = F.B[i], q = o.pai >= 0 ? F.B[o.pai] : [0, 0, 0];
      b.position.set(p[0] - (o.pai >= 0 ? q[0] : 0), p[1] - (o.pai >= 0 ? q[1] : 0), p[2] - (o.pai >= 0 ? q[2] : 0)); b.quaternion.identity(); });
    mesh.updateMatrixWorld(true); rig.esq.calculateInverses(); mesh.bind(rig.esq, mesh.matrixWorld);
  }
  /* etapa E: armadura gerada sob medida (refeita quando a forma, o visual ou a classe mudam); o elmo esconde o cabelo */
  let arm = null, armChave = '', armVis = null, armCls = null, armOp = null, elmoCobre = false;
  const cabeloVisivel = () => elmoCobre ? -1 : atual.cabelo;
  function armadura(vis, cls, elem, op){
    armVis = vis; armCls = cls; armOp = op;
    const k = JSON.stringify([vis, cls, elem, formaChave(atual), atual.cabelo, !!(op && op.leve)]); if (k === armChave) return; armChave = k;
    if (arm){ mesh.remove(arm); arm.geometry.dispose(); [].concat(arm.material).forEach(m => m.dispose()); arm = null; }
    if (vis && typeof criarArmaduraProt === 'function'){ arm = criarArmaduraProt(T, mesh, vis, cls, elem, atual, op); if (arm) mesh.add(arm); }
    mesh.userData.arma = arm && arm.userData.arma || null;   /* osso e lâmina da arma, para o rastro do golpe na Ascensão */
    const cobre = typeof paCobreCabelo === 'function' ? paCobreCabelo(vis, cls) : !!(vis && vis.elmo >= 1); if (cobre !== elmoCobre){ elmoCobre = cobre; p3Indice(T, g, cabeloVisivel()); }
  }
  function aplicar(a, elem){
    a = typeof limparAparencia === 'function' ? limparAparencia(a) : a;
    if (formaChave(a) !== formaChave(atual)) forma(a);
    if (a.cabelo !== atual.cabelo){ p3Indice(T, g, elmoCobre ? -1 : a.cabelo);
      const i = a.cabelo; if (i >= 0 && i < X.penteados.length){ M.cab.map = p3Tex(T, X.imgs['cab' + i]); M.cab.alphaMap = p3Tex(T, X.imgs['cabA' + i]); M.cab.needsUpdate = true; } }
    const A = PROT_APARENCIA, cc = p3Cor(T, A.cabelos[a.corCabelo]);
    M.pele.color.copy(p3Cor(T, A.peles[a.pele])); M.cab.color.copy(cc); M.sobr.color.copy(cc).multiplyScalar(.85);
    M.UO.uIris.value.copy(p3Cor(T, A.olhos[a.olhos])); M.UO.uIris2.value.copy(p3Cor(T, A.olhos[a.olho2 >= 0 ? a.olho2 : a.olhos]));
    const mk = p3Marcos(F.P), U = M.U;
    U.uCorCab.value.copy(cc); U.uBarba.value = a.barba; U.uMarca.value = a.marca; U.uSardas.value = a.sardas | 0; U.uCicatriz.value = a.cicatriz | 0; U.uRaspado.value = a.cabelo >= X.penteados.length ? 1 : 0;
    U.uLab.value.set(...mk.lab); U.uOE.value.set(...mk.oE); U.uOD.value.set(...mk.oD); U.uOlhos.value = Math.max(.04, Math.hypot(mk.oE[0] - mk.oD[0], mk.oE[1] - mk.oD[1]));
    const bi = n => X.ossos.findIndex(o => o.n === n), ab = (L) => { const p = F.B[bi('antebraco' + L)], q = F.B[bi('mao' + L)]; return [q[0], q[1], p[2], p[1] - q[1]]; };
    U.uBrE.value.set(...ab('E')); U.uBrD.value.set(...ab('D'));
    const y = n => F.B[bi(n)][1], xb = n => Math.abs(F.B[bi(n)][0]);
    U.uRoupa.value.set(y('coluna') + .03, y('coxaE') - .3, y('peito') + .02, y('peito') + .25); U.uLarg.value.set(xb('coxaE') + .17, xb('bracoE') - .045); U.uCorpoB.value = a.corpo === 'b' ? 1 : 0;
    U.uCorMarca.value.copy(p3Cor(T, elem && typeof ELEM === 'object' && ELEM[elem] ? ELEM[elem].c : '#e6b84f'));
    atual = Object.assign({}, a);
    if (armVis) armadura(armVis, armCls, elem, armOp);   /* forma nova: a armadura é medida de novo */
  }
  aplicar(ap, el);
  mesh.userData.prot = {aplicar, armadura, mat:M, forma:() => F};
  return mesh;
}

/* ---------- visor do editor: girar (arrastar), aproximar (roda/pinça), restaurar a câmera ---------- */
let protVisor = null;
function visorProtagonista(){
  if (protVisor) return protVisor;
  const T = THREE, cv = document.createElement('canvas'); cv.className = 'pc-3d';
  let rd; try { rd = new T.WebGLRenderer({canvas:cv, antialias:true, alpha:true, preserveDrawingBuffer:true}); } catch (e){ return null; }
  rd.outputEncoding = T.sRGBEncoding; rd.toneMapping = T.ACESFilmicToneMapping; rd.toneMappingExposure = 1.05;
  rd.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rd.shadowMap.enabled = true; rd.shadowMap.type = T.PCFSoftShadowMap;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 40);
  cena.add(new T.HemisphereLight(0xffe9cf, 0x2a1d14, .55));
  const sol = new T.DirectionalLight(0xffe2b8, 1.55); sol.position.set(1.6, 3.2, 2.6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, {left:-1.4, right:1.4, top:2.6, bottom:-.2, near:.5, far:9}); cena.add(sol);
  /* v1.06: contorno em bronze e um segundo em vinho (antes azul); ambiente de forja para o metal ter o que refletir (pesquisa Odin) */
  const borda = new T.DirectionalLight(0xff9a50, .85); borda.position.set(-2.2, 2.4, -2.4); cena.add(borda);
  const borda2 = new T.DirectionalLight(0x8e2a3a, .5); borda2.position.set(2.4, 1.6, -2.2); cena.add(borda2);
  try { cena.environment = protForjaAmbiente(T, rd); } catch (e){}
  const elLuz = new T.PointLight(0xffffff, .0, 4); elLuz.position.set(0, 1.2, -1.2); cena.add(elLuz);
  const chao = new T.Mesh(new T.CircleGeometry(1.1, 48), new T.MeshStandardMaterial({color:0x0d0a08, roughness:.95, transparent:true, opacity:.7}));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);
  const V = {cv, mesh:null, giro:.35, zoom:0, alvoGiro:.35, alvoZoom:0, t:0, vivo:false, ap:null, el:null};
  const ajusta = () => { const p = cv.parentElement; if (!p) return; const w = p.clientWidth, h = p.clientHeight; if (!w || !h) return;
    if (cv.width !== Math.round(w * rd.getPixelRatio()) || cv.height !== Math.round(h * rd.getPixelRatio())){ rd.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  function quadro(){
    if (!V.vivo) return;
    if (!cv.isConnected){ V.vivo = false; return; }
    requestAnimationFrame(quadro);
    const dt = 1 / 60; V.t += dt;
    V.giro += (V.alvoGiro - V.giro) * .18; V.zoom += (V.alvoZoom - V.zoom) * .15;
    ajusta();
    if (V.mesh){
      const R = V.mesh.userData.rig, b = R.por, s = Math.sin(V.t * 1.6);
      /* v0.55: com a classe definida, o visor usa a MESMA animação do combate (postura da classe), parado */
      if (V.cls && typeof poseHades === 'function' && typeof PA_ARMA === 'object'){ R.abaixa = .12; poseHades(R, {estado:'livre', t:V.t, tempo:V.t, dt, vel:0, arma:PA_ARMA[V.cls], classe:V.cls}); }
      else { R.ossos.forEach(o => o.rotation.set(0, 0, 0));
      b.peito.rotation.x = .02 * s; b.coluna.rotation.x = -.01 * s; b.cabeca.rotation.y = .1 * Math.sin(V.t * .45); b.cabeca.rotation.x = .02 * s;
      b.bracoE.rotation.z = -.12 + .02 * s; b.bracoD.rotation.z = .12 - .02 * s; b.antebracoE.rotation.x = -.12; b.antebracoD.rotation.x = -.12; }
      V.mesh.rotation.y = V.giro;
      V.mesh.userData.prot.mat.U.uT.value = V.t;
    }
    const z = V.zoom, alt = V.mesh ? V.mesh.userData.prot.forma().B[4][1] : 1.9;   /* 4 = cabeça */
    const ay = 1.12 + (alt + .17 - 1.12) * z, dist = 6.1 - 5.15 * z;
    cam.position.set(0, ay + .1 * (1 - z), dist); cam.lookAt(0, ay, 0);
    rd.render(cena, cam);
  }
  V.montar = el => { el.appendChild(cv); if (!V.vivo){ V.vivo = true; requestAnimationFrame(quadro); } };
  V.atualizar = (ap, elem, cls, vis) => {
    V.ap = ap; V.el = elem; if (cls) V.cls = cls;
    if (!V.mesh){ V.mesh = criarProtagonista3D(T, ap, elem); if (V.mesh) cena.add(V.mesh); }
    else V.mesh.userData.prot.aplicar(ap, elem);
    if (V.mesh && vis) V.mesh.userData.prot.armadura(vis, cls, elem);
    if (elem && ELEM[elem]){ elLuz.color.set(ELEM[elem].c); elLuz.intensity = .9; }
  };
  V.restaurar = () => { V.alvoGiro = .35; V.alvoZoom = 0; };
  V.foco = z => { V.alvoZoom = z; };
  /* gestos: arrastar gira, roda/pinça aproxima; toque duplo volta ao corpo inteiro */
  let arr = null, pinca = null, ultimoToque = 0;
  const pts = new Map();
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1){ arr = {x:e.clientX, g:V.alvoGiro}; const ag = performance.now(); if (ag - ultimoToque < 300) V.restaurar(); ultimoToque = ag; }
    if (pts.size === 2){ const [a, b] = [...pts.values()]; pinca = {d:Math.hypot(a[0] - b[0], a[1] - b[1]), z:V.alvoZoom}; arr = null; } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinca && pts.size === 2){ const [a, b] = [...pts.values()]; V.alvoZoom = Math.max(0, Math.min(1, pinca.z + (Math.hypot(a[0] - b[0], a[1] - b[1]) - pinca.d) / 180)); }
    else if (arr) V.alvoGiro = arr.g + (e.clientX - arr.x) / 70; });
  const fim = e => { pts.delete(e.pointerId); if (pts.size < 2) pinca = null; if (!pts.size) arr = null; };
  cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
  cv.addEventListener('wheel', e => { e.preventDefault(); V.alvoZoom = Math.max(0, Math.min(1, V.alvoZoom - e.deltaY / 900)); }, {passive:false});
  return (protVisor = V);
}

/* ---------- P-E3: o protagonista na Ascensão 3D ----------
   Mesma malha do editor, com a armadura do estágio atual (ou o transmog) e a arma da classe. Os ossos são os do Hades,
   então correr, esquivar, apanhar e cair vêm de hades-anim.js, e os golpes vêm de POSE_ARMA (a arma da classe). */
function criarProtagonista3DLuta(T){
  if (typeof temProtagonista !== 'function' || !temProtagonista() || !window.PROT3D || !PROT3D.imgs) return null;
  const p = S.protagonista, m = criarProtagonista3D(T, p.aparencia || aparenciaPadrao(), p.el);
  if (!m) return null;
  /* gráficos "Baixa": a armadura sai sem os ornamentos do elemento (menos malha para aparelho fraco) */
  const leve = typeof a3NivelGrafico === 'function' && typeof A3_GRAFICOS === 'object' && !!(A3_GRAFICOS[a3NivelGrafico()] || {}).leve;
  m.userData.prot.armadura(visualArmadura(p), p.cls, p.el, {leve});
  m.userData.rig.abaixa = (HEROIS3D[PROT_ID] || {}).bracos || 0;   /* braços junto ao corpo em pé (o mesmo ângulo do editor) */
  m.userData.heroi = PROT_ID;
  return m;
}

/* v1.06: mapa de ambiente procedural de forja — fundo carvão, brasas quentes embaixo e duas "janelas" de luz âmbar.
   Gerado uma vez (PMREM) e reaproveitado; sem arquivo externo. */
let protForjaEnv = null;
function protForjaAmbiente(T, rd){
  if (protForjaEnv) return protForjaEnv;
  if (!T.PMREMGenerator) return null;
  const s = new T.Scene(), bg = new T.Mesh(new T.SphereGeometry(10, 24, 16), new T.MeshBasicMaterial({side:T.BackSide, vertexColors:true}));
  const pos = bg.geometry.attributes.position, cores = new Float32Array(pos.count * 3), c = new T.Color(), alto = new T.Color(0x1a120c), baixo = new T.Color(0x6a2a10);
  for (let i = 0; i < pos.count; i++){ const k = (pos.getY(i) / 10 + 1) / 2; c.copy(baixo).lerp(alto, Math.min(1, k * 1.4)); cores.set([c.r, c.g, c.b], i * 3); }
  bg.geometry.setAttribute('color', new T.BufferAttribute(cores, 3)); s.add(bg);
  const painel = (cor, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color:cor, side:T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  painel(0xffb060, 6, 3, 4, 3, 5); painel(0xff8a3a, -6, 2, -3, 2.5, 4); painel(0xffe2b0, 0, 8, 0, 4, 4);
  const g = new T.PMREMGenerator(rd); protForjaEnv = g.fromScene(s, .04).texture; g.dispose();
  s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return protForjaEnv;
}
