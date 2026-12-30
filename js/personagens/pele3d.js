/* =========================================================
   PELE 3D (v1.50) — o corpo novo dos heróis da Ascensão.
   tools/assar-heroi.py refaz cada herói fora do jogo: superfície única e lisa (sem as lascas da malha antiga),
   cerca de 11 mil triângulos com UV, UMA textura de cor (as 4 pinturas já misturadas), relevo + sombra de contato,
   e um mapa de material. Aqui ficam o leitor do pacote (js/data/herois3d/<k>-pele.js) e o material.
   · Os 27 ossos, a escala e a arma são os de sempre: hades-anim.js, POSE_ARMA e os rastros não mudam.
   · Pacote que não carrega ou não lê: volta o corpo antigo (herois3d.js decide), sem erro na tela.
   · Trajes: o mesmo corpo com outra tinta e outro metal, por máscara (PELE3D_TRAJES). Só visual.
   ========================================================= */
const PELE3D = {
  pasta:'js/data/herois3d/', versao:'1.53',
  vento:{k:46, c:7.5, empurra:.020, lim:.075, onda:.011},          /* balanço secundário: mola, freio, quanto a corrida empurra (m por m/s), teto (m), ondulação parada */
  base:.15, recorte:.62, translucido:.085,
};

/* ---------- leitor: DEFLATE puro (RFC 1951), sem depender do navegador ---------- */
function pele3dInflar(e){
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  let out = new Uint8Array(e.length * 4), n = 0, p = 0, bits = 0, nb = 0;
  const cabe = m => { if (n + m > out.length){ const o = new Uint8Array(Math.max(out.length * 2, n + m)); o.set(out); out = o; } };
  const pega = q => { while (nb < q){ if (p >= e.length + 4) throw new Error('pele: pacote cortado'); bits |= (e[p++] || 0) << nb; nb += 8; } const v = bits & ((1 << q) - 1); bits >>>= q; nb -= q; return v; };
  const arvore = L => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0;
    for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[o[l]++] = i; }); return {c, s}; };
  const le = t => { let cod = 0, pri = 0, ini = 0; for (let l = 1; l < 16; l++){ cod |= pega(1); const c = t.c[l]; if (cod - c < pri) return t.s[ini + cod - pri]; ini += c; pri = (pri + c) << 1; cod <<= 1; } throw new Error('pele: código inválido'); };
  let fixo = null, fim = 0;
  while (!fim){
    fim = pega(1); const tipo = pega(2); let A, B;
    if (tipo === 0){ bits = nb = 0; const l = e[p] | e[p + 1] << 8; p += 4; cabe(l); out.set(e.subarray(p, p + l), n); n += l; p += l; continue; }
    if (tipo === 1){ if (!fixo) fixo = [arvore(Array.from({length:288}, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), arvore(Array(30).fill(5))]; [A, B] = fixo; }
    else if (tipo === 2){
      const hl = pega(5) + 257, hd = pega(5) + 1, hc = pega(4) + 4, cl = Array(19).fill(0); [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15].slice(0, hc).forEach(i => { cl[i] = pega(3); });
      const T = arvore(cl), L = []; while (L.length < hl + hd){ const s = le(T); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; let r = s === 16 ? 3 + pega(2) : s === 17 ? 3 + pega(3) : 11 + pega(7); while (r--) L.push(v); } }
      A = arvore(L.slice(0, hl)); B = arvore(L.slice(hl));
    } else throw new Error('pele: bloco inválido');
    for (;;){ const s = le(A); if (s < 256){ cabe(1); out[n++] = s; continue; } if (s === 256) break;
      const l = LB[s - 257] + pega(LX[s - 257]), d = le(B), r = DB[d] + pega(DX[d]); cabe(l); for (let i = 0; i < l; i++, n++) out[n] = out[n - r]; }
  }
  return out.subarray(0, n);
}
/* pacote → geometria. Os bytes vêm por coluna (cada componente junto, byte baixo e alto separados) e em diferenças:
   é o que faz a compressão render. nv = pontos da forma; nr = pontos de desenho (a costura da textura repete pontos). */
function pele3dLer(D){
  const b = atob(D.malha), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i);
  const u = pele3dInflar(z), nv = D.nv, nr = D.nr, nt = D.nt; let p = 0;
  const col8 = n => { const r = new Uint8Array(n); let a = 0; for (let i = 0; i < n; i++) r[i] = a = (a + u[p + i]) & 255; p += n; return r; };
  const cru8 = n => { const r = u.subarray(p, p + n); p += n; return r; };
  const zig = v => (v >>> 1) ^ -(v & 1);
  const col16 = n => { const r = new Uint16Array(n); let a = 0; for (let i = 0; i < n; i++) r[i] = a = (a + zig(u[p + i] | u[p + n + i] << 8)) & 65535; p += 2 * n; return r; };
  const P = [col16(nv), col16(nv), col16(nv)], N = [col8(nv), col8(nv)], O = [cru8(nv), cru8(nv), cru8(nv), cru8(nv)], W = [cru8(nv), cru8(nv), cru8(nv)], S = col8(nv);
  const de = col16(nr), U = [col16(nr), col16(nr)];
  const idx = nr > 65535 ? new Uint32Array(nt * 3) : new Uint16Array(nt * 3); let alto = 0;
  for (let i = 0; i < nt * 3; i++){ const d = u[p + i] | u[p + nt * 3 + i] << 8; idx[i] = alto - d; if (!d) alto++; } p += nt * 6;
  if (p !== u.length) throw new Error('pele: tamanho não confere');
  const pos = new Float32Array(nr * 3), nor = new Float32Array(nr * 3), uv = new Float32Array(nr * 2), si = new Uint16Array(nr * 4), sw = new Float32Array(nr * 4), ba = new Float32Array(nr), [mn, mx] = D.caixa;
  for (let i = 0; i < nr; i++){
    const v = de[i]; for (let k = 0; k < 3; k++) pos[i * 3 + k] = mn[k] + P[k][v] / 65535 * (mx[k] - mn[k]);
    let x = N[0][v] / 127.5 - 1, y = N[1][v] / 127.5 - 1, w = 1 - Math.abs(x) - Math.abs(y); if (w < 0){ const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); }
    const l = Math.hypot(x, y, w) || 1; nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = w / l;
    uv[i * 2] = U[0][i] / 65535; uv[i * 2 + 1] = U[1][i] / 65535;
    const a = W[0][v], c = W[1][v], d = W[2][v]; for (let k = 0; k < 4; k++) si[i * 4 + k] = O[k][v]; sw[i * 4] = a / 255; sw[i * 4 + 1] = c / 255; sw[i * 4 + 2] = d / 255; sw[i * 4 + 3] = Math.max(0, 255 - a - c - d) / 255;
    ba[i] = S[v] / 255;
  }
  return {position:[pos, 3], normal:[nor, 3], uv:[uv, 2], skinIndex:[si, 4], skinWeight:[sw, 4], balanco:[ba, 1], idx};
}
function pele3dGeometria(T, L){
  const g = new T.BufferGeometry(); for (const n in L) if (n !== 'idx') g.setAttribute(n, new T.BufferAttribute(L[n][0], L[n][1]));
  g.setIndex(new T.BufferAttribute(L.idx, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}

/* ---------- trajes: a mesma forma com outra tinta. a/b = tecidos, m = metal ([r,g,b] linear, quanto troca), veio = luz nos frisos ---------- */
const PELE3D_TRAJES = {
  origem:{nome:'Origem', texto:'O traje de sempre.'},
  bronze:{nome:'Bronze de Troia', texto:'Manto carmesim, couro curtido e bronze batido na forja.', a:[.34, .022, .018, .95], b:[.20, .098, .042, .92], m:[1.0, .50, .20, .95], polido:.12},
  eclipse:{nome:'Eclipse', texto:'Pano de noite, aço negro e o bordado aceso como a borda do sol.', a:[.030, .024, .052, .97], b:[.075, .058, .120, .95], m:[.26, .24, .32, .95], veio:[1.0, .42, .10], forca:1.5, polido:.18},
  elemental:{nome:'Elemental', texto:'Veios acesos na cor do elemento.', el:true, a:[.2, .2, .2, .92], b:[.022, .024, .034, .95], m:[.60, .60, .66, .75], forca:2.6, polido:.12},
};
const pele3dTraje = k => { const t = typeof S === 'object' && S && S.trajes && S.trajes[k]; return PELE3D_TRAJES[t] ? t : 'origem'; };
const PELE3D_ELEM = k => { try { const c = typeof C === 'function' && C(k), e = c && typeof ELEM === 'object' && ELEM[c.el]; return e ? e.c : '#e6b84f'; } catch (e){ return '#e6b84f'; } };

/* ---------- material ---------- */
function pele3dMaterial(T, tex, D, k){
  const m = new T.MeshStandardMaterial({map:tex.cor, normalMap:tex.nrm, normalScale:new T.Vector2(1, 1), roughness:1, metalness:1, side:T.DoubleSide, shadowSide:T.BackSide}); /* dobras da coxa/capa: verso nao some */
  const el = new T.Color(PELE3D_ELEM(k)).convertSRGBToLinear(), mx = Math.max(el.r, el.g, el.b, .01), aceso = new T.Color(el.r / mx, el.g / mx, el.b / mx), luz = D.luz ? new T.Color().fromArray(D.luz) : aceso;
  const U = m.userData.U = {
    tMat:{value:tex.mat}, uTempo:{value:0}, uVento:{value:new T.Vector4(0, 0, 0, 1)}, uRecorte:{value:aceso.clone().lerp(new T.Color(1, .82, .62), .35).multiplyScalar(PELE3D.recorte)},
    uLuz:{value:luz.clone().multiplyScalar(D.forca || 2.4)}, uTA:{value:new T.Vector4()}, uTB:{value:new T.Vector4()}, uTM:{value:new T.Vector4()}, uVeio:{value:new T.Color(0, 0, 0)}, uPolido:{value:0},
  };
  m.userData.vestir = nome => {
    const t = PELE3D_TRAJES[nome] || PELE3D_TRAJES.origem, v = (u, c) => c ? u.value.set(c[0], c[1], c[2], c[3]) : u.value.set(0, 0, 0, 0);
    v(U.uTA, t.a); v(U.uTB, t.b); v(U.uTM, t.m);
    if (t.el) U.uTA.value.set(aceso.r * .22 + .012, aceso.g * .22 + .012, aceso.b * .22 + .012, t.a[3]);
    const c = t.el ? aceso : t.veio ? new T.Color().fromArray(t.veio) : null; U.uVeio.value.setRGB(0, 0, 0); if (c) U.uVeio.value.copy(c).multiplyScalar(t.forca || 1);
    U.uPolido.value = t.polido || 0; m.userData.traje = nome;
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float balanco; uniform float uTempo; uniform vec4 uVento; varying float vBal;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vBal = balanco;
  { float b = balanco, f = position.y * 5.1 + position.x * 3.7 - uTempo * 2.7;
    /* onda sempre para fora do corpo (só soma na direção da normal), e a inércia da corrida e do giro */
    transformed += objectNormal * b * uVento.w * (.55 + .45 * sin(f)) * (.6 + .4 * sin(uTempo * 1.3 + position.z * 4.));
    transformed += uVento.xyz * b * b * (.8 + .2 * sin(f * 1.7)); }`);
    sh.fragmentShader = `uniform sampler2D tMat; uniform vec3 uRecorte, uLuz, uVeio; uniform vec4 uTA, uTB, uTM; uniform float uPolido, uTempo; varying float vBal; vec3 gMat; float gAO, gVeio, gPano;
/* céu de entardecer em conta: horizonte quente, zênite frio, chão escuro e uma faixa clara que risca o metal */
vec3 ceuPele(vec3 d, float r){
  float a = .05 + r * .9, h = d.y; vec3 c = mix(vec3(.10, .070, .085), vec3(.62, .43, .32), smoothstep(-a, a * .6, h)); c = mix(c, vec3(.23, .27, .44), smoothstep(-.05, .25 + a * 1.4, h - .05));
  float faixa = smoothstep(.10 + a * .5, .0, abs(h - .34 - d.x * .22)); return c + vec3(1.25, .98, .70) * faixa * (1. - r) * (.55 + .45 * d.x);
}
vec3 tingir(vec3 c, vec4 t, float w){ float l = dot(c, vec3(.299, .587, .114)), q = pow(l + .0005, .62); return mix(c, t.rgb * (.22 + 1.30 * q) + (t.rgb * .55 + .035) * q * q * q, w * t.a); }
` + sh.fragmentShader
      .replace('#include <map_fragment>', `
  gMat = texture2D(tMat, vUv).rgb; vec4 tx = mapTexelToLinear(texture2D(map, vUv));
  float mA = smoothstep(.62, .92, gMat.g), mB = smoothstep(.22, .46, gMat.g) * (1. - mA); gPano = max(mA, mB) * (1. - gMat.r);
  vec3 cb = tx.rgb; float lb = dot(cb, vec3(.299, .587, .114));
  cb = tingir(cb, uTA, mA * (1. - gMat.r)); cb = tingir(cb, uTB, mB * (1. - gMat.r)); cb = tingir(cb, uTM, gMat.r);
  gVeio = 0.;
  if (uVeio.r + uVeio.g + uVeio.b > .001){   /* bordado: o que a pintura tem de mais claro que o pano em volta */
    float lm = dot(mapTexelToLinear(texture2D(map, vUv, 4.2)).rgb, vec3(.299, .587, .114)); gVeio = smoothstep(.42, 1.25, (lb - lm) / (lm + .05)) * max(gPano, gMat.r * .8) * (1. - .6 * smoothstep(.5, .9, lm));
    gVeio += .34 * smoothstep(.62, 1., vBal) * gPano * (.6 + .4 * sin(vUv.x * 91. + vUv.y * 67. - uTempo * 1.6)); }   /* e a barra do pano, como brasa que corre */
  cb = max(vec3(0.), mix(vec3(lb), cb, 1.05)) * mix(.98 / (1. + 1.45 * lb), .95, max(gMat.r * .7, gMat.b));   /* a pintura já vem iluminada: comprime o claro para o sol da cena ter o que acender */
  diffuseColor.rgb *= min(cb, vec3(.9));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(.86 - .16 * gPano * smoothstep(.02, .2, lb), .40 - uPolido - .12 * smoothstep(.1, .6, lb), gMat.r) - gMat.b * .3, .16, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMat.r * .82;')
      .replace('#include <normal_fragment_maps>', `vec3 tn = texture2D(normalMap, vUv).xyz; gAO = tn.z; vec3 mapN = vec3(tn.xy * 2. - 1., 0.); mapN.xy *= normalScale; mapN.z = sqrt(max(.04, 1. - dot(mapN.xy, mapN.xy)));
  normal = perturbNormal2Arb(-vViewPosition, normal, mapN, faceDirection);`)
      .replace('#include <emissivemap_fragment>', `
  { float br = gMat.b * gMat.b * (1.6 - .6 * gMat.b); vec3 miolo = mix(uLuz, vec3(max(uLuz.r, max(uLuz.g, uLuz.b))), .30 * smoothstep(.45, .95, lb));
    totalEmissiveRadiance += (miolo * (.25 + 1.1 * lb) + cb * .5) * br * (.92 + .08 * sin(uTempo * 3.1));
    totalEmissiveRadiance += uVeio * gVeio * (.30 + .28 * sin(uTempo * 1.9 - vViewPosition.y * 2.2)) ; }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  { vec3 rv = inverseTransformDirection(reflect(-geometry.viewDir, geometry.normal), viewMatrix); radiance += ceuPele(rv, roughnessFactor) * mix(.35, 1.25, gMat.r); }`)
      .replace('#include <aomap_fragment>', `
  reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO; reflectedLight.directDiffuse *= mix(.62, 1., gAO); reflectedLight.directSpecular = min(reflectedLight.directSpecular * gAO, vec3(1.15));
  reflectedLight.indirectDiffuse += diffuseColor.rgb * ${PELE3D.base.toFixed(2)} * gAO;`)
      .replace('#include <tonemapping_fragment>', `
  { float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), alto = inverseTransformDirection(normal, viewMatrix).y;
    gl_FragColor.rgb += uRecorte * pow(1. - nv, 3.2) * (.45 + .55 * smoothstep(-.35, .7, alto)) * (.10 + .55 * gAO) * (.30 + .5 * lb);
    #if NUM_DIR_LIGHTS > 0
      /* pano e pele deixam passar a luz que vem de trás */
      float tras = max(0., -dot(normal, directionalLights[0].direction)) * max(0., .35 + .65 * dot(normalize(vViewPosition), -directionalLights[0].direction));
      gl_FragColor.rgb += cb * directionalLights[0].color * tras * ${PELE3D.translucido.toFixed(2)} * (gPano * (.35 + .65 * vBal) + .12) * gAO;
    #endif
  }
  #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => 'pele3d-5';
  return m;
}

/* balanço secundário: uma mola por herói, no referencial do corpo. Chamado pelo próprio desenho (onBeforeRender). */
function pele3dVento(mesh){
  const R = {t:0, x:0, y:0, z:0, g:0, vx:0, vy:0, vz:0, o:[0, 0, 0], v:[0, 0, 0], pronto:false};
  return () => {
    const U = mesh.material.userData.U; if (!U) return; const V = PELE3D.vento, e = mesh.matrixWorld.elements, t = performance.now() / 1000, dt = Math.min(.05, t - R.t);
    if (dt < .004) return; const sutil = typeof S === 'object' && S.settings && S.settings.fxReduz, novo = !R.pronto || t - R.t > .5, x = e[12], y = e[13], z = e[14], g = Math.atan2(e[8], e[10]); R.t = t; R.pronto = true;
    let vx = (x - R.x) / dt, vy = (y - R.y) / dt, vz = (z - R.z) / dt, w = Math.atan2(Math.sin(g - R.g), Math.cos(g - R.g)) / dt; R.x = x; R.y = y; R.z = z; R.g = g;
    if (novo || Math.hypot(vx, vz) > 40) vx = vy = vz = w = 0;
    const c = Math.cos(g), s = Math.sin(g), alvo = sutil ? [0, 0, 0] : [-(vx * c - vz * s) * V.empurra - w * .006, -vy * V.empurra * .8, -(vx * s + vz * c) * V.empurra];
    for (let i = 0; i < 3; i++){ R.v[i] += ((alvo[i] - R.o[i]) * V.k - R.v[i] * V.c) * dt; R.o[i] = Math.max(-V.lim, Math.min(V.lim, R.o[i] + R.v[i] * dt)); }
    const rap = Math.min(1, Math.hypot(vx, vz) / 6); U.uTempo.value = t % 1000; U.uVento.value.set(Math.max(-.03,Math.min(.03,R.o[0])), Math.max(-.02,R.o[1]), Math.min(.02, R.o[2]), sutil ? 0 : V.onda * (1 + 1.6 * rap));   /* nunca empurra o pano para dentro das pernas */
  };
}

/* ---------- carregar e criar ---------- */
function pele3dCarregar(k){
  if (typeof S === 'object' && S && S.settings && S.settings.pele3d === false) return Promise.resolve(false);
  const G = () => window.PELE3D_DADOS && window.PELE3D_DADOS[k];
  const pede = () => loadScript(PELE3D.pasta + k + '-pele.js');
  /* rede lenta: tenta de novo uma vez antes de cair para o corpo antigo, que pesa mais */
  return (G() ? Promise.resolve() : pede().catch(e => { if (G()) return; if (/esgotado/.test(e && e.message)) return pede(); throw e; })).then(() => {
    const D = G(); if (!D) return false; if (D.imgs) return true;
    D.lida = pele3dLer(D); D.malha = null;   /* pacote ruim falha aqui, a tempo de carregar o corpo antigo */
    return Promise.all(['cor', 'nrm', 'mat'].map(n => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok([n, i]); i.onerror = erro; i.src = D[n]; }))).then(l => { D.imgs = Object.fromEntries(l); return true; });
  }).catch(e => { console.warn('pele 3D indisponível, corpo antigo:', k, e && e.message); return false; });
}
function pele3dCriar(T, k){
  const D = window.PELE3D_DADOS && window.PELE3D_DADOS[k]; if (!D || !D.imgs) return null;
  try {
    const g = D.geo && D.geo.isBufferGeometry ? D.geo : (D.geo = pele3dGeometria(T, D.lida)), tex = {};
    for (const n of ['cor', 'nrm', 'mat']){ let img=D.imgs[n]; try{const pesado=(typeof DESEMPENHO==='object'&&DESEMPENHO.movel)&&typeof a3NivelGrafico==='function'&&['alta','ultra'].includes(a3NivelGrafico()); if(pesado&&n==='cor'&&Math.max(img.width,img.height)>512){ if(!D.imgs.cor512){const c=document.createElement('canvas'),e=512/Math.max(img.width,img.height);c.width=Math.round(img.width*e);c.height=Math.round(img.height*e);c.getContext('2d').drawImage(img,0,0,c.width,c.height);D.imgs.cor512=c;} img=D.imgs.cor512; }}catch(e){} const t = new T.Texture(img); t.flipY = false; if (n === 'cor') t.encoding = T.sRGBEncoding; t.anisotropy = n === 'cor' ? 4 : 2; t.needsUpdate = true; tex[n] = t; }
    const mat = pele3dMaterial(T, tex, D, k), ossos = D.ossos.map(o => { const b = new T.Bone(); b.name = o.n; return b; });
    D.ossos.forEach((o, i) => { const p = o.p, q = o.pai < 0 ? [0, 0, 0] : D.ossos[o.pai].p; ossos[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (o.pai >= 0) ossos[o.pai].add(ossos[i]); });
    const por = {}; ossos.forEach(b => { por[b.name] = b; });
    const rig = {ossos, por, esq:new T.Skeleton(ossos), alvo:new T.Quaternion(), eu:new T.Euler(), fase:0, ritmo:0, base:ossos.map(() => new T.Quaternion()), qm:new T.Quaternion(), em:new T.Euler(), mola:{}, ant:null};
    mat.skinning = true; mat.userData.vestir(pele3dTraje(k));
    const mesh = new T.SkinnedMesh(g, mat); mesh.add(ossos[0]); mesh.updateMatrixWorld(true); mesh.bind(rig.esq); mesh.frustumCulled = false; mesh.castShadow = true;
    Object.assign(mesh.userData, {rig, heroi:k, arma:D.arma, pele:true}); mesh.onBeforeRender = pele3dVento(mesh);
    if (k === 'poseidon' && typeof a3OrnamentosMar === 'function') a3OrnamentosMar(T, rig);   /* o tridente e a coroa dele são peças de metal à parte */
    return mesh;
  } catch (e){ console.warn('pele 3D não montou, corpo antigo:', k, e && e.message); return null; }
}
