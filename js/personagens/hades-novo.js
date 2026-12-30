/* =========================================================
   HADES (v1.50) — o corpo próprio do deus do submundo.
   Peças de verdade (tools/hades/forjar.py → js/data/herois3d/hades-novo.js): rosto esculpido, armadura em camadas com
   friso de prata, asas de lâminas, mãos fechadas no cabo e espada à parte. Três chamadas de desenho:
   corpo (com asas e espada), cabelo (mechas) e panos (manto, saia, faixas).
   · Esqueleto: os nomes de sempre (poses de hades-anim.js, coreografia.js e passada.js valem aqui) e mais os de cabelo,
     penas das asas, dedos e pálpebra, que só este arquivo move.
   · Depois da pose de cada quadro (rig.depois): o punho leva a espada, a outra mão acha o cabo, asas abrem, cabelo e
     panos seguem com inércia e batem nas pernas.
   · Pacote que não carrega ou não monta: volta o corpo de pele3d.js, sem erro na tela.
   ========================================================= */
const HADES_NOVO = {
  arquivo:'js/data/herois3d/hades-novo.js?v=1.60',
  lamina:[0, 0, 1.24],                       /* do osso da espada à ponta */
  longe:118,                                 /* px de altura na tela abaixo dos quais entra a malha leve */
  corpo:{coxa:.122, canela:.104, tronco:.205},
  cabelo:{g:7.5, puxa:26, solta:3.4, ar:.55},
  pano:{g:8.5, ar:.9, passo:1 / 55, voltas:6},
};

/* ---------- leitor ---------- */
function hadesNovoLer(D){
  const b = atob(D.b), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i);
  const u = pele3dInflar(z), n = D.nv, [mn, mx] = D.caixa; let p = 0;
  const c8 = () => { const r = new Uint8Array(n); let a = 0; for (let i = 0; i < n; i++) r[i] = a = (a + u[p + i]) & 255; p += n; return r; }, cru = () => { const r = u.subarray(p, p + n); p += n; return r; };
  const zig = v => (v >>> 1) ^ -(v & 1), c16 = () => { const r = new Uint16Array(n); let a = 0; for (let i = 0; i < n; i++) r[i] = a = (a + zig(u[p + i] | u[p + n + i] << 8)) & 65535; p += 2 * n; return r; };
  const oct = (A, B, out) => { for (let i = 0; i < n; i++){ let x = A[i] / 127.5 - 1, y = B[i] / 127.5 - 1; const w = 1 - Math.abs(x) - Math.abs(y); if (w < 0){ const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, w) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = w / l; } return out; };
  const P = [c16(), c16(), c16()], N = [c8(), c8()], U = [c16(), c16()], O = [cru(), cru(), cru(), cru()], W = [cru(), cru(), cru()], S = c8(), G = cru(), TG = D.tan ? [c8(), c8()] : null;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), ex = new Float32Array(n * 2);
  for (let i = 0; i < n; i++){ for (let k = 0; k < 3; k++) pos[i * 3 + k] = mn[k] + P[k][i] / 65535 * (mx[k] - mn[k]); uv[i * 2] = U[0][i] / 65535; uv[i * 2 + 1] = U[1][i] / 65535;
    const a = W[0][i], c = W[1][i], d = W[2][i]; for (let k = 0; k < 4; k++) si[i * 4 + k] = O[k][i]; sw[i * 4] = a / 255; sw[i * 4 + 1] = c / 255; sw[i * 4 + 2] = d / 255; sw[i * 4 + 3] = Math.max(0, 255 - a - c - d) / 255; ex[i * 2] = S[i] / 255; ex[i * 2 + 1] = G[i]; }
  const t = D.nt * 3, l = D.nl * 3, idx = new Uint16Array(t + l); let alto = 0;
  for (let i = 0; i < t; i++){ const d = u[p + i] | u[p + t + i] << 8; idx[i] = alto - d; if (!d) alto++; } p += 2 * t;
  let a = 0; for (let i = 0; i < l; i++) idx[t + i] = a = a + zig(u[p + i] | u[p + l + i] << 8); p += 2 * l;
  if (p !== u.length) throw new Error('hades: tamanho não confere');
  return {pos, nor:oct(N[0], N[1], new Float32Array(n * 3)), uv, si, sw, ex, tan:TG && oct(TG[0], TG[1], new Float32Array(n * 3)), idx, t, l};
}
function hadesNovoCarregar(){
  if (typeof S === 'object' && S && S.settings && (S.settings.pele3d === false || S.settings.hadesNovo === false)) return Promise.resolve(false);
  const G = () => window.HADES_NOVO_DADOS, pede = () => loadScript(HADES_NOVO.arquivo);
  return (G() ? Promise.resolve() : pede().catch(e => { if (G()) return; if (/esgotado/.test(e && e.message)) return pede(); throw e; })).then(() => {
    const D = G(); if (!D) return false; if (D.imgs) return true;
    D.lido = {corpo:hadesNovoLer(D.corpo), cabelo:hadesNovoLer(D.cabelo)}; D.corpo.b = D.cabelo.b = null;
    return Promise.all(['cor', 'mat', 'nrm'].map(n => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok([n, i]); i.onerror = erro; i.src = D[n]; }))).then(l => { D.imgs = Object.fromEntries(l); return true; });
  }).catch(e => { console.warn('Hades novo indisponível, corpo anterior:', e && e.message); return false; });
}

/* ---------- materiais: aço negro que reflete, prata, pele que deixa passar luz, brasas de duas cores ---------- */
const HN_COMUM = `uniform sampler2D tMat; uniform vec3 uRecorte, uVeio; uniform vec4 uTA, uTB, uTM, uBrasa; uniform float uPolido, uTempo; varying vec2 vEx; vec3 gMat; float gPano, gSkin;
/* entardecer em conta: chão escuro, risca clara no horizonte, céu frio em cima e uma janela de luz que corre no metal */
vec3 ceuHN(vec3 d, float r){
  float a = .03 + r * .75, h = d.y; vec3 c = mix(vec3(.040, .032, .050), vec3(.62, .44, .36), smoothstep(-a, a * .5, h)); c = mix(c, vec3(.15, .14, .38), smoothstep(-.02, .20 + a * 1.2, h - .06));
  float f1 = smoothstep(.09 + a * .6, .0, abs(h - .36 - d.x * .25)), f2 = smoothstep(.05 + a * .5, .0, abs(h - .78 + d.z * .15));
  return c + (vec3(1.55, 1.22, .92) * f1 * (.5 + .5 * d.x) + vec3(.50, .40, .98) * f2 * .85) * (1. - r * .85);
}
vec3 tingirHN(vec3 c, vec4 t, float w){ float l = dot(c, vec3(.299, .587, .114)), q = pow(l + .0005, .62); return mix(c, t.rgb * (.22 + 1.30 * q) + (t.rgb * .55 + .035) * q * q * q, w * t.a); }
`;
function hadesNovoMaterial(T, tex, tipo, U){
  const m = new T.MeshStandardMaterial({map:tex.cor, normalMap:tex.nrm, normalScale:new T.Vector2(1, 1), roughness:1, metalness:1, side:tipo === 'corpo' ? T.FrontSide : T.DoubleSide}); m.userData.U = U; m.userData.tipo = tipo;
  const pano = tipo === 'pano', cab = tipo === 'cabelo';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `attribute vec2 extra; varying vec2 vEx; ${cab ? 'attribute vec3 fio; varying vec3 vFio;' : ''} ${pano ? 'attribute vec2 uvDentro; varying vec2 vUvD;' : ''}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vEx = extra; ${pano ? 'vUvD = uvDentro;' : ''}`).replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
  ${cab ? '{ vec3 tf = fio;\n#ifdef USE_SKINNING\n tf = (skinMatrix * vec4(tf, 0.)).xyz;\n#endif\n vFio = normalize(normalMatrix * tf); }' : ''}`);
    let f = HN_COMUM + (cab ? 'varying vec3 vFio;\n' : '') + (pano ? 'varying vec2 vUvD;\n' : '') + sh.fragmentShader;
    f = f.replace('#include <map_fragment>', `
  vec2 uvx = ${pano ? 'gl_FrontFacing ? vUv : vUvD' : 'vUv'}; gMat = texture2D(tMat, uvx).rgb; vec4 tx = mapTexelToLinear(texture2D(map, uvx)); gSkin = ${cab || pano ? '0.' : 'step(.5, vEx.y) * step(vEx.y, 1.5)'};
  float mA = smoothstep(.62, .92, gMat.g), mB = smoothstep(.22, .30, gMat.g) * (1. - mA); gPano = max(mA, mB) * (1. - gMat.r); vec3 cb = tx.rgb; float lb = dot(cb, vec3(.299, .587, .114));
  cb = tingirHN(cb, uTA, mA * (1. - gMat.r)); cb = tingirHN(cb, uTB, mB * (1. - gMat.r)); cb = tingirHN(cb, uTM, gMat.r * step(.02, uTM.a));
  diffuseColor.rgb *= min(cb, vec3(.92)) * mix(1., .50, gSkin);`)
      .replace('#include <roughnessmap_fragment>', `vec3 tn = texture2D(normalMap, uvx).xyz; float roughnessFactor = clamp(tn.z - uPolido * gMat.r, .14, 1.);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMat.r;')
      .replace('#include <normal_fragment_maps>', `vec3 mapN = vec3(tn.xy * 2. - 1., 0.); mapN.xy *= normalScale * ${cab ? '.5' : '1.'}; mapN.z = sqrt(max(.04, 1. - dot(mapN.xy, mapN.xy))); normal = perturbNormal2Arb(-vViewPosition, normal, mapN, ${cab ? '1.' : 'faceDirection'});`)
      .replace('#include <emissivemap_fragment>', `
  { float verde = step(tx.r, tx.g), sab = step(.5, vEx.y - 2.) * step(vEx.y, 3.5), asa = step(3.5, vEx.y) * step(vEx.y, 4.5), br = gMat.b * gMat.b * (1.4 - .4 * gMat.b);
    float pulso = .80 + .20 * sin(uTempo * 2.1 - vViewPosition.y * 3.), ganho = verde > .5 ? uBrasa.x * mix(pulso, 1.15, step(1.5, vEx.y) * step(vEx.y, 2.5)) : sab > .5 ? uBrasa.y : asa > .5 ? uBrasa.z : uBrasa.w;
    vec3 ce = tx.rgb / max(.02, max(tx.r, max(tx.g, tx.b))); totalEmissiveRadiance += mix(ce, vec3(1.), .16 * br) * br * ganho;
    if (uVeio.r + uVeio.g + uVeio.b > .001){ float lm = dot(mapTexelToLinear(texture2D(map, uvx, 4.2)).rgb, vec3(.299, .587, .114)), v = smoothstep(.5, 1.4, (lb - lm) / (lm + .05)) * max(gPano, gMat.r) * (1. - gSkin); totalEmissiveRadiance += uVeio * v * (.30 + .22 * sin(uTempo * 1.9 - vViewPosition.y * 2.2)); } }`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  { vec3 rv = inverseTransformDirection(reflect(-geometry.viewDir, geometry.normal), viewMatrix); radiance += ceuHN(rv, roughnessFactor) * mix(${pano ? '.05' : cab ? '.10' : '.30'}, 1.45, gMat.r) * smoothstep(.0, .75, vEx.x + .12); }`)
      .replace('#include <aomap_fragment>', `
  float oc = clamp(vEx.x * 1.12 + .04, 0., 1.); reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= mix(oc, 1., .25); reflectedLight.directDiffuse *= mix(.45, 1., oc); reflectedLight.directSpecular = min(reflectedLight.directSpecular * smoothstep(.05, .7, oc), vec3(${cab ? '.12' : '1.6'}))${pano ? ' * mix(.12, 1., gMat.r)' : ''};
  { float up = inverseTransformDirection(normal, viewMatrix).y; reflectedLight.indirectDiffuse += diffuseColor.rgb * (.16 + .06 * gSkin) * oc + diffuseColor.rgb * gMat.r * smoothstep(.16, .60, lb) * (.09 + .11 * up) * oc; }`)
      .replace('#include <tonemapping_fragment>', `
  { vec3 vd = normalize(vViewPosition); float nv = clamp(dot(normal, vd), 0., 1.), alto = inverseTransformDirection(normal, viewMatrix).y;
    gl_FragColor.rgb += uRecorte * pow(1. - nv, 3.4) * (.45 + .55 * smoothstep(-.35, .7, alto)) * (.12 + .70 * oc) * (.22 + .5 * lb) * (1. - .6 * gSkin)${cab ? ' * .35' : pano ? ' * .55' : ''};
    #if NUM_DIR_LIGHTS > 0
      vec3 ld = directionalLights[0].direction, lc = directionalLights[0].color; float nl = dot(normal, ld);
      /* pele: a sombra entra em tom quente, e a luz de trás acende orelha e nariz */
      gl_FragColor.rgb += tx.rgb * lc * gSkin * oc * (smoothstep(-.45, .30, nl) - smoothstep(0., .55, nl)) * vec3(.105, .034, .028);
      float tras = max(0., -nl) * max(0., .35 + .65 * dot(vd, -ld)); gl_FragColor.rgb += cb * lc * tras * .10 * gPano * oc;
      ${cab ? `/* fio: dois brilhos em faixa, um claro e um azulado, deslocados pela mecha */
      { vec3 t1 = normalize(vFio + normal * (.10 + .50 * (tn.y - .5))), t2 = normalize(vFio + normal * (-.16 + .6 * (tn.x - .5))), hv = normalize(ld + vd); float a1 = dot(t1, hv), a2 = dot(t2, hv), li = smoothstep(-.25, .45, nl) * oc;
        gl_FragColor.rgb += lc * li * (vec3(.30, .34, .46) * pow(sqrt(max(0., 1. - a1 * a1)), 110.) * .07 + cb * 1.7 * pow(sqrt(max(0., 1. - a2 * a2)), 26.) * .34);
        vec3 zc = normalize((viewMatrix * vec4(.15, .9, .35, 0.)).xyz + vd); float a3 = dot(t1, zc); gl_FragColor.rgb += vec3(.07, .10, .20) * pow(sqrt(max(0., 1. - a3 * a3)), 44.) * oc * .30; }` : ''}
    #endif
  }
  #include <tonemapping_fragment>`);
    if (cab) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal); geometryNormal = normal;');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'hades-novo-1-' + tipo; return m;
}
/* aura: véu violeta-escuro que sobe dos pés; discreto parado, forte no especial (uma chamada, sem luz) */
function hadesAura(T, V){
  const g = new T.CylinderGeometry(.74, .46, 1.9, 28, 5, true); g.translate(0, .95, 0);
  const m = new T.ShaderMaterial({transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor, uniforms:{f:V.aura.f, t:V.aura.t},
    vertexShader:'uniform float t, f; varying vec2 u; varying float b; void main(){ u = uv; vec3 p = position; float a = atan(p.x, p.z); p.xz *= 1. + .13 * uv.y * sin(a * 3. + t * 1.1) + .06 * sin(a * 7. - t * 1.7 + uv.y * 4.); p.y *= .55 + .45 * f; vec4 q = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * vec3(normal.x, 0., normal.z)); b = abs(dot(n, normalize(q.xyz))); gl_Position = projectionMatrix * q; }',
    fragmentShader:`uniform float t, f; varying vec2 u; varying float b; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); vec2 k = vec2(14., 999.); return mix(mix(h(mod(i, k)), h(mod(i + vec2(1., 0.), k)), q.x), mix(h(mod(i + vec2(0., 1.), k)), h(mod(i + 1., k)), q.x), q.y); }
      void main(){ float a = n(vec2(u.x * 14., u.y * 2.2 - t * .75)), c = n(vec2(u.x * 28., u.y * 5. - t * 1.35)), lin = smoothstep(.26 + .44 * u.y, .86, a * .65 + c * .45); float k = lin * smoothstep(0., .10, u.y) * (1. - u.y) * smoothstep(.02, .5, b) * f; vec3 cor = mix(vec3(.050, .018, .120), vec3(.42, .20, 1.10), smoothstep(.45, 1., lin) * .55); gl_FragColor = vec4(cor * k, k * .70);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }`});
  const o = new T.Mesh(g, m); o.name = 'aura do Hades'; o.frustumCulled = false; o.renderOrder = 4; V.aura.o = o; return o;
}
function hadesNovoVestir(U){ return nome => {
  const t = PELE3D_TRAJES[nome] || PELE3D_TRAJES.origem, v = (u, c) => c ? u.value.set(c[0], c[1], c[2], c[3]) : u.value.set(0, 0, 0, 0), a = U.aceso;
  v(U.uTA, t.a); v(U.uTB, t.b); v(U.uTM, t.m); if (t.el) U.uTA.value.set(a.r * .22 + .012, a.g * .22 + .012, a.b * .22 + .012, t.a[3]);
  const c = t.el ? a : t.veio ? new THREE.Color().fromArray(t.veio) : null; U.uVeio.value.setRGB(0, 0, 0); if (c) U.uVeio.value.copy(c).multiplyScalar((t.forca || 1) * .8); U.uPolido.value = (t.polido || 0) * .6; U.traje = nome; }; }

/* celular: cor em 1024 e material em 512 (o rosto continua nítido a um braço de distância; memória de vídeo cai de 32 para 12 MB) */
function hadesNovoTeto(D, n){
  const i = D.imgs[n], l = n === 'mat' ? 512 : 1024; if (!(typeof DESEMPENHO === 'object' && DESEMPENHO.movel) || i.width <= l) return i; const k = n + l; if (D.imgs[k]) return D.imgs[k];
  try { const c = document.createElement('canvas'); c.width = c.height = l; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, l, l); return D.imgs[k] = c; } catch (e){ return i; }
}

/* ---------- montar ---------- */
function hadesNovoCriar(T){
  const D = window.HADES_NOVO_DADOS; if (!D || !D.imgs || typeof S === 'object' && S.settings && S.settings.hadesNovo === false) return null;
  try {
    const tex = {}; for (const n of ['cor', 'mat', 'nrm']){ const t = new T.Texture(hadesNovoTeto(D, n)); t.flipY = false; if (n === 'cor') t.encoding = T.sRGBEncoding; t.anisotropy = n === 'cor' ? 4 : 2; t.needsUpdate = true; tex[n] = t; }
    const geo = L => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(L.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(L.nor, 3)); g.setAttribute('uv', new T.BufferAttribute(L.uv, 2)); g.setAttribute('extra', new T.BufferAttribute(L.ex, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(L.si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(L.sw, 4)); if (L.tan) g.setAttribute('fio', new T.BufferAttribute(L.tan, 3));
      g.setIndex(new T.BufferAttribute(L.idx, 1)); g.setDrawRange(0, L.t); g.userData.sombra = [L.t, L.l]; g.userData.cheio = L.t; g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
    if (!D.geo) D.geo = {corpo:geo(D.lido.corpo), cabelo:geo(D.lido.cabelo)};
    if (!D.leve){ const g = D.leve = new T.BufferGeometry(), o = D.geo.corpo; for (const n in o.attributes) g.setAttribute(n, o.attributes[n]); g.setIndex(new T.BufferAttribute(D.lido.corpo.idx.slice(D.lido.corpo.t), 1)); g.boundingSphere = o.boundingSphere; }   /* silhuetas da esquiva */
    const el = new T.Color(PELE3D_ELEM('hades')).convertSRGBToLinear(), mx = Math.max(el.r, el.g, el.b, .01), aceso = new T.Color(el.r / mx, el.g / mx, el.b / mx);
    const U = {tMat:{value:tex.mat}, uTempo:{value:0}, uRecorte:{value:new T.Color(.62, .50, .66)}, uVeio:{value:new T.Color(0, 0, 0)}, uTA:{value:new T.Vector4()}, uTB:{value:new T.Vector4()}, uTM:{value:new T.Vector4()}, uPolido:{value:0}, uBrasa:{value:new T.Vector4(2.2, .8, .8, .9)}, aceso};
    const mC = hadesNovoMaterial(T, tex, 'corpo', U), mK = hadesNovoMaterial(T, tex, 'cabelo', U), mP = hadesNovoMaterial(T, tex, 'pano', U); mC.skinning = mK.skinning = true; mC.userData.vestir = hadesNovoVestir(U); mC.userData.vestir(pele3dTraje('hades'));
    for (const m of [mK, mP]){ m.color = mC.color; m.emissive = mC.emissive; }   /* pisca ao apanhar e petrifica junto com o corpo */
    const ossos = D.ossos.map(o => { const b = new T.Bone(); b.name = o.n; return b; }), por = {}; ossos.forEach(b => { por[b.name] = b; });
    D.ossos.forEach((o, i) => { const p = o.p, q = o.pai < 0 ? [0, 0, 0] : D.ossos[o.pai].p; ossos[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (o.pai >= 0) ossos[o.pai].add(ossos[i]); });
    const rig = {ossos, por, esq:new T.Skeleton(ossos), alvo:new T.Quaternion(), eu:new T.Euler(), fase:0, ritmo:0, base:ossos.map(() => new T.Quaternion()), qm:new T.Quaternion(), em:new T.Euler(), mola:{}, ant:null, novo:true, lamina:HADES_NOVO.lamina};
    const mesh = new T.SkinnedMesh(D.geo.corpo, mC); mesh.add(ossos[0]); mesh.updateMatrixWorld(true); mesh.bind(rig.esq); const cab = new T.SkinnedMesh(D.geo.cabelo, mK); cab.bind(rig.esq, mesh.bindMatrix); cab.name = 'cabelo'; mesh.add(cab);
    const V = rig.vida = hadesVida(T, rig, D, U), pano = new T.Mesh(V.panos.geo, mP); pano.name = 'panos'; mesh.add(pano);
    for (const m of [mesh, cab, pano]){ m.frustumCulled = false; m.castShadow = true; }
    const au = hadesAura(T, V); mesh.add(au); Object.assign(mesh.userData, {rig, heroi:'hades', arma:{osso:'espada', tipo:'espada', lamina:HADES_NOVO.lamina}, pele:true, partes:[mesh, cab, pano], leve:D.leve});
    rig.prepara = s => V.prepara(s); rig.depois = (R, s, dt) => V.passo(s, dt); rig.antes = (add, R, s, t, v) => V.estilo(add, s, t, v); rig.punho = (s, dt) => V.punho(s, dt);
    /* de longe, a malha leve (mesmos pontos, outro índice) */
    const c = new T.Vector3(), tam = new T.Vector2(), lod = g => function(r, cena, cam){ const n = g.userData.sombra; c.setFromMatrixPosition(mesh.matrixWorld).applyMatrix4(cam.matrixWorldInverse); r.getSize(tam); const alto = r.getRenderTarget() ? r.getRenderTarget().height : tam.y * r.getPixelRatio(), px = 1.7 * alto * .5 * cam.projectionMatrix.elements[5] / Math.max(.1, -c.z); g.setDrawRange(px < HADES_NOVO.longe ? n[0] : 0, px < HADES_NOVO.longe ? n[1] : n[0]); U.uTempo.value = performance.now() / 1000 % 1000; const k = 1 + 1.1 * Math.max(0, Math.min(1, (230 - px) / 150)); U.uRecorte.value.setRGB(.62 * k, .50 * k, .66 * k); };   /* pequeno na tela: contorno mais aceso */
    mesh.onBeforeRender = lod(D.geo.corpo); cab.onBeforeRender = lod(D.geo.cabelo);
    V.passo({estado:'livre', tempo:0}, 0); return mesh;
  } catch (e){ console.warn('Hades novo não montou, corpo anterior:', e && e.message); return null; }
}
