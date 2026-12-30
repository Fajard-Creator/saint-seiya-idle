/* =========================================================
   ELEMENTAIS 3D — as sete criaturas da Caçada Elemental, vivas e em tempo real.
   Malhas esculpidas por nós (tools/elementais → js/data/elementais/<id>.js); aparência em js/cacada/estilos.js.
   Uso (serve também para a Ascensão):
     const e = Elementais.criar(THREE, 'fogo', {cena, leve});  e.pronto.then(...)
     e.grupo · e.atualizar(dt, {alvo, furia, resiste}) · e.reagir(ponto, forca, cor) · e.fase(0|1|2)
     e.atacar('golpe'|'especial', ms) · e.surgir(ms) · e.morrer(ms) · e.dispor()
   Tudo que a criatura precisa (luz, brilho, chamas, lascas) está no próprio grupo: não depende das luzes da cena.
   ========================================================= */
const Elementais = (() => {
  const MAX_OSSOS = 34, G = Math.PI / 180;
  const ESTILOS = {}, cargas = {};
  const lim = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, liso = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
  const EASE = {liso, entra:t => t * t * t, sai:t => 1 - Math.pow(1 - t, 3), mola:t => 1 + Math.pow(2, -9 * t) * Math.sin((t * 8 - .75) * 2.094) * (t < 1 ? 1 : 0)};

  /* ---------- dados ---------- */
  function carregar(id){
    if (window.ELEMENTAL_DADOS && ELEMENTAL_DADOS[id]) return Promise.resolve(ELEMENTAL_DADOS[id]);
    if (!cargas[id]) cargas[id] = loadScript(`js/data/elementais/${id}.js`).then(() => ELEMENTAL_DADOS[id]).catch(e => { delete cargas[id]; throw e; });
    return cargas[id];
  }
  function varint(txt, n){
    const s = atob(txt), o = new Int32Array(n); let k = 0;
    for (let i = 0; k < n; k++){ let v = 0, d = 0, b; do { b = s.charCodeAt(i++); v |= (b & 127) << d; d += 7; } while (b > 127); o[k] = v & 1 ? -((v + 1) >> 1) : v >> 1; }
    return o;
  }
  function geometria(THREE, D){
    const n = D.n, p = varint(D.p, n * 3), u = varint(D.u, n * 2), a = varint(D.a, n * 7), q = varint(D.i, D.t * 3);
    const soma = (v, c) => { for (let k = 0; k < c; k++){ let s = 0; for (let i = k * n; i < (k + 1) * n; i++){ s += v[i]; v[i] = s; } } };
    soma(p, 3); soma(u, 2); soma(a, 7);
    const P = new Float32Array(n * 3), U = new Float32Array(n * 2), O = new Float32Array(n * 4), E = new Float32Array(n * 3), I = new Uint16Array(D.t * 3);
    for (let i = 0; i < n; i++){
      for (let k = 0; k < 3; k++) P[i * 3 + k] = p[k * n + i] * D.esc + D.min[k];
      U[i * 2] = u[i] / 8191; U[i * 2 + 1] = u[n + i] / 8191;
      O[i * 4] = a[i]; O[i * 4 + 1] = a[n + i]; O[i * 4 + 2] = a[2 * n + i] / 255; O[i * 4 + 3] = a[3 * n + i];
      E[i * 3] = a[4 * n + i] / 255; E[i * 3 + 1] = a[5 * n + i] / 127.5 - 1; E[i * 3 + 2] = a[6 * n + i] / 127.5 - 1;
    }
    let m = 0; for (let i = 0; i < I.length; i++){ I[i] = m - q[i]; if (!q[i]) m++; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setAttribute('osso', new THREE.BufferAttribute(O, 4)); g.setAttribute('extra', new THREE.BufferAttribute(E, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 6); return g;
  }
  function imagem(THREE, url, aniso){
    return new Promise((ok, erro) => { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.anisotropy = aniso || 1; t.needsUpdate = true; ok(t); }; im.onerror = erro; im.src = url; });
  }
  /* ruído ladrilhado: R nuvem, G células, B cristas, A fino (feito uma vez, 256²) */
  let ruidoT = null, ruidoUso = 0;
  function ruido(THREE){
    ruidoUso++; if (ruidoT) return ruidoT;
    const N = 256, d = new Uint8Array(N * N * 4), h = (i, j, s) => { let n = (i * 374761393 + j * 668265263 + s * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 8 & 0xffff) / 65535; };
    const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const w = k => ((k % p) + p) % p;
      return mix(mix(h(w(i), w(j), s), h(w(i + 1), w(j), s), u), mix(h(w(i), w(j + 1), s), h(w(i + 1), w(j + 1), s), u), v); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const u = x / N, v = y / N, k = (y * N + x) * 4; let a = 0, b = 0, c = 0, w = .5;
      for (let o = 0, f = 4; o < 5; o++, f *= 2, w *= .5){ a += w * vn(u * f, v * f, f, o); b += w * (1 - Math.abs(vn(u * f, v * f, f, o + 9) * 2 - 1)); }
      w = .5; for (let o = 0, f = 32; o < 3; o++, f *= 2, w *= .5) c += w * vn(u * f, v * f, f, o + 20);
      let m = 9; const X = u * 8, Y = v * 8, ci = Math.floor(X), cj = Math.floor(Y);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++){ const p = (ci + i + 8) % 8, q = (cj + j + 8) % 8, dx = ci + i + h(p, q, 31) - X, dy = cj + j + h(p, q, 32) - Y; m = Math.min(m, dx * dx + dy * dy); }
      d[k] = lim((a - .485) * 1.5 + .5, 0, 1) * 255; d[k + 1] = Math.min(1, Math.sqrt(m)) * 255; d[k + 2] = lim((b - .2) * 1.35, 0, 1) * 255; d[k + 3] = lim(c * 1.14, 0, 1) * 255;
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return ruidoT = t;
  }

  /* ---------- sombreadores ---------- */
  const LUZ = `
    uniform vec3 solDir, solCor, ladoA, ladoB, corA, corB, ceu, chao, nucPos, nucCor; uniform float nucleo;
    float ggx(vec3 N, vec3 V, vec3 L, float a, float f0){ vec3 H = normalize(V + L); float nh = max(dot(N, H), 0.), nv = max(dot(N, V), .06), nl = max(dot(N, L), 0.), a2 = a * a; a2 *= a2;
      float d = nh * nh * (a2 - 1.) + 1.; float k = a * a * .5; float g = 1. / ((nv * (1. - k) + k) * (nl * (1. - k) + k) * 4. + .001); float f = f0 + (1. - f0) * pow(1. - max(dot(V, H), 0.), 5.); return min(a2 / (3.1416 * d * d + 1e-5) * g * f * nl, 14.); }
    vec3 ambiente(vec3 d, float asp){ float y = d.y; vec3 c = mix(chao, ceu, smoothstep(-.35, .55, y)); float faixa = exp(-pow((y - .12) * mix(7., 1.6, asp), 2.)); c += (corA * max(dot(d, ladoA), 0.) + corB * max(dot(d, ladoB), 0.)) * faixa * mix(1.1, .35, asp); return c; }`;
  const RUIDO = `uniform sampler2D tR; vec4 R2(vec2 p){ return texture2D(tR, p); }
    /* sem escolha automática de nível: para ângulos (atan), que saltam na emenda */
    #if __VERSION__ >= 300
    vec4 R0(vec2 p){ return texture2DLodEXT(tR, p, 1.); }
    #else
    vec4 R0(vec2 p){ return texture2D(tR, p, -8.); }
    #endif

    vec4 tri(vec3 p, vec3 w){ return texture2D(tR, p.zy) * w.x + texture2D(tR, p.xz) * w.y + texture2D(tR, p.xy) * w.z; }
    /* fenda fina no contorno do ruído: abre em rede conforme k (0..1) */
    float trinca(vec4 a, vec4 b, float k){ float l = abs(a.r - .5 + (b.r - .5) * .30), m = abs(a.b - .52 + (b.b - .5) * .25); return (1. - smoothstep(.004, .012 + .030 * k, l) + (1. - smoothstep(.003, .008 + .020 * k, m)) * .8 * k) * smoothstep(.02, .25, k); }`;
  const CABV = `uniform mat4 ossos[${MAX_OSSOS}]; attribute vec4 osso; attribute vec3 extra; uniform float t, morte, forma, ondaK; uniform vec3 nucLoc; uniform vec4 golpes[4];
    mat4 pele(){ return ossos[int(osso.x + .5)] * osso.z + ossos[int(osso.y + .5)] * (1. - osso.z); }`;
  const VERT = d => `${CABV}
    varying vec3 vP, vL, vRest, vX, vY, vZ; varying vec2 vUv; varying float vM, vAo; varying vec4 vS; uniform mat4 sombraM;
    ${d.vert || ''}
    void main(){ mat4 M = pele(); vRest = position; vUv = uv; vM = osso.w; vAo = extra.x; vec4 p = M * vec4(position, 1.);
      ${d.vertMain || ''}
      vL = p.xyz; vec4 w = modelMatrix * p; vP = w.xyz; mat3 m = mat3(modelMatrix) * mat3(M); vX = m[0]; vY = m[1]; vZ = m[2];
      #ifdef SOMBRA
        vS = sombraM * w;
      #endif
      gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FRAG = d => `
    uniform sampler2D tN, tO; uniform float t, fase, morte, dor, furia, exibe; uniform vec4 golpes[4]; uniform vec3 golpeCor, tinta; uniform vec4 nevoa; uniform vec2 baseY; uniform vec3 nucLoc;
    varying vec3 vP, vL, vRest, vX, vY, vZ; varying vec2 vUv; varying float vM, vAo; varying vec4 vS;
    ${RUIDO}${LUZ}
    #ifdef SOMBRA
      uniform sampler2D tS; float sombra(){ vec3 q = vS.xyz * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.; float s = 0., b = q.z - .0035, e = 1.3 / 1024.;
        s += step(b, texture2D(tS, q.xy + vec2(-e, -e * .4)).r); s += step(b, texture2D(tS, q.xy + vec2(e, e * .4)).r); s += step(b, texture2D(tS, q.xy + vec2(-e * .4, e)).r); s += step(b, texture2D(tS, q.xy + vec2(e * .4, -e)).r); return s * .25; }
    #else
      float sombra(){ return 1.; }
    #endif
    struct Sup { vec3 cor, emi, N; float asp, f0, ao, alfa, env; };
    ${d.frag}
    void main(){
      vec4 o = texture2D(tO, vUv); vec3 n = texture2D(tN, vUv).xyz * 2. - 1.; vec3 N = normalize(vX * n.x + vY * n.y + vZ * n.z), V = normalize(cameraPosition - vP);
      vec3 w = abs(n); w = w * w * w; w /= w.x + w.y + w.z; float solta = texture2D(tO, vUv, 4.5).b;
      Sup s; s.cor = vec3(.1); s.emi = vec3(0.); s.N = N; s.asp = .6; s.f0 = .04; s.ao = o.r; s.alfa = 1.; s.env = 1.;
      float pancada = 0.; for (int i = 0; i < 4; i++){ float d = distance(vL, golpes[i].xyz); pancada += golpes[i].w * exp(-d * d * 9.); }
      superficie(s, vRest, w, o, solta, V, pancada);
      N = s.N; float a = max(s.asp, .06), sb = sombra(); vec3 R = reflect(-V, N); float nv = max(dot(N, V), 0.), fr = s.f0 + (1. - s.f0) * pow(1. - nv, 5.) * (1. - a * .7);
      vec3 dif = solCor * max(dot(N, solDir), 0.) * sb + mix(chao, ceu, N.y * .5 + .5) * s.ao;
      float ra = max(dot(N, ladoA), 0.), rb = max(dot(N, ladoB), 0.); dif += (corA * ra + corB * rb) * (.25 + .75 * s.ao);
      vec3 dn = nucPos - vP; float dd = dot(dn, dn); dn /= sqrt(dd); vec3 ln = nucCor * nucleo * max(dot(N, dn) * .8 + .2, 0.) / (1. + dd * ${(d.nucQueda || .9).toFixed(3)}); dif += ln * (.35 + .65 * s.ao);
      vec3 c = s.cor * dif * (1. - .94 * smoothstep(.2, .7, s.f0)); float so = mix(1., s.ao, .85);
      c += (solCor * ggx(N, V, solDir, a, s.f0) * sb + corA * ggx(N, V, ladoA, a, s.f0) * 1.2 + corB * ggx(N, V, ladoB, a, s.f0) * 1.2 + nucCor * nucleo * ggx(N, V, dn, a, s.f0) / (1. + dd * 1.4)) * so * (s.f0 > .3 ? s.cor : vec3(1.));
      c += ambiente(R, a) * fr * so * s.env * (s.f0 > .3 ? s.cor : vec3(1.)) * 1.3;
      c += s.emi + golpeCor * pancada * (.35 + o.g) * .9; c *= 1. + dor * .35; c += golpeCor * dor * .10 * pow(1. - max(dot(N, V), 0.), 2.);
      float base = smoothstep(baseY.x, baseY.y, vP.y); c = mix(nevoa.rgb, c, mix(base, 1., .0)); c = mix(c, nevoa.rgb, nevoa.a);
      ${d.fim || ''}
      gl_FragColor = vec4(c * exibe, s.alfa); }`;
  /* chamas, plasma e fumaça presas aos ossos: cartões que olham para a câmera e seguem o corpo */
  const CHAMA_V = `uniform mat4 ossos[${MAX_OSSOS}]; attribute vec4 lugar, jeito; attribute float qual; uniform float t, forca, morte; uniform vec3 arrasto; varying vec2 vUv; varying vec4 vJ; varying float vF;
    void main(){ vec4 b = ossos[int(lugar.w + .5)] * vec4(lugar.xyz, 1.); vec4 w = modelMatrix * b; float e = length(modelMatrix[0].xyz), al = uv.y; vJ = jeito; vUv = uv; vF = forca * (1. - morte);
      vec3 dir = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), cim = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * .35 + vec3(0., 1., 0.));
      float g = jeito.w, c = cos(g), s = sin(g); vec2 q = vec2(uv.x - .5, uv.y); float esc = (.82 + .18 * sin(t * (2. + jeito.z) + jeito.z * 40.)) * mix(.35, 1.25, forca); q *= vec2(jeito.x, jeito.y * esc); q = mat2(c, s, -s, c) * q;
      w.xyz += (dir * q.x + cim * q.y) * e - arrasto * al * al * e + dir * sin(t * 1.7 + jeito.z * 30. + al * 2.) * al * al * .06 * jeito.y * e; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= .0006 * gl_Position.w; }`;

  /* ---------- criatura ---------- */
  function criar(THREE, id, op = {}){
    const E = ESTILOS[id]; if (!E) throw new Error('elemental desconhecido: ' + id);
    const grupo = new THREE.Group(), leve = !!op.leve, V3 = THREE.Vector3; grupo.name = 'elemental-' + id;
    const u = {t:{value:0}, fase:{value:0}, morte:{value:0}, dor:{value:0}, furia:{value:0}, exibe:{value:1}, nucleo:{value:1}, forma:{value:1}, ondaK:{value:1}, ossos:{value:[]}, golpes:{value:[0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0))}, golpeCor:{value:new V3(1, .7, .4)}, tinta:{value:new V3(...(E.tinta || [1, 1, 1]))},
      tN:{value:null}, tO:{value:null}, tR:{value:ruido(THREE)}, tS:{value:null}, sombraM:{value:new THREE.Matrix4()}, nucPos:{value:new V3()}, nucLoc:{value:new V3()}, nevoa:{value:new THREE.Vector4(0, 0, 0, 0)}, baseY:{value:new THREE.Vector2(-9999, -9998)}, arrasto:{value:new V3()}, forca:{value:.6}};
    const L = Object.assign({sol:[-.45, .62, .64], solCor:[1, 1, 1], ladoA:[.9, .15, -.4], corA:[1, .5, .2], ladoB:[-.85, .1, -.5], corB:[.3, .4, 1], ceu:[.1, .1, .12], chao:[.1, .05, .03], nucCor:[1, .5, .1]}, E.luz);
    for (const [k, v] of [['solDir', L.sol], ['ladoA', L.ladoA], ['ladoB', L.ladoB]]) u[k] = {value:new V3(...v).normalize()};
    for (const k of ['solCor', 'corA', 'corB', 'ceu', 'chao', 'nucCor']) u[k] = {value:new V3(...L[k])};
    for (let i = 0; i < MAX_OSSOS; i++) u.ossos.value.push(new THREE.Matrix4());
    for (const k in (E.uniformes || {})) u[k] = {value:typeof E.uniformes[k] === 'number' ? E.uniformes[k] : new V3(...(E.uniformes[k] || [1, 1, 1]))};
    const raiz = new THREE.Object3D(), ossos = {}, lista = [], lixo = [];
    const self = {id, estilo:E, grupo, uniformes:u, ossos, malha:null, prof:null, morto:false, t:Math.random() * 20};
    const mola = {}, solto = {}, m4 = new THREE.Matrix4(), v3 = new V3(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(); let clipe = null, nivel = 0, faseAlvo = 0, viva = true, olhar = new V3(), olhoA = [0, 0], golpeN = 0, nucleoAlvo = 1, ultimaPose = {}, posicaoFixa = null;
    const defs = E.poses || {};

    self.pronto = carregar(id).then(async D => {
      const [tn, to] = await Promise.all([imagem(THREE, D.tn, leve ? 1 : 4), imagem(THREE, D.to, 1)]); if (!viva){ tn.dispose(); to.dispose(); return self; }
      u.tN.value = tn; u.tO.value = to; lixo.push(tn, to);
      const g = geometria(THREE, D); lixo.push(g); const def = {}; if (op.sombra) def.SOMBRA = 1; if (leve) def.LEVE = 1;
      const mat = new THREE.ShaderMaterial({uniforms:u, defines:def, vertexShader:VERT(E), fragmentShader:FRAG(E), transparent:!!E.transparente, side:THREE.DoubleSide, extensions:{derivatives:true}});
      D.ossos.forEach(([n, pai, p], i) => { const o = new THREE.Object3D(); o.name = n; const pp = pai ? ossos[pai].def : [0, 0, 0]; o.base = new V3(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]); o.def = p; o.inv = new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]); o.i = i; (pai ? ossos[pai] : raiz).add(o); o.position.copy(o.base); ossos[n] = o; lista.push(o); mola[n] = [0, 0, 0, 0, 0, 0]; });
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = E.ordem || 0; grupo.add(mesh); self.malha = mesh; lixo.push(mat);
      if (E.transparente || E.avesso){ /* corpo translúcido: primeiro só a profundidade, depois a cor (sem ver as costas por dentro) */
        const dp = new THREE.ShaderMaterial({uniforms:u, vertexShader:VERT(E), fragmentShader:'void main(){ gl_FragColor = vec4(0.); }', colorWrite:false}); const m0 = new THREE.Mesh(g, dp); m0.frustumCulled = false; m0.renderOrder = (E.ordem || 0) - 1; grupo.add(m0); lixo.push(dp); }
      if (op.sombra){ const mp = new THREE.ShaderMaterial({uniforms:u, vertexShader:VERT(Object.assign({}, E)), fragmentShader:'void main(){ gl_FragColor = vec4(1.); }', side:THREE.DoubleSide}); self.prof = mp; lixo.push(mp); }
      (E.chamas || []).forEach(c => cartoes(c)); estilhacos(); if (E.montar) E.montar(self, THREE, {u, ossos, lixo, leve});
      passo(0, {}); self.carregado = true; return self;
    });

    function cartoes(c){
      const its = c.itens(leve), n = its.length, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv;
      const l = new Float32Array(n * 4), j = new Float32Array(n * 4), q = new Float32Array(n);
      its.forEach((i, k) => { l.set([i.p[0], i.p[1], i.p[2], ossos[i.o] ? ossos[i.o].i : 0], k * 4); j.set([i.l, i.a, Math.random(), (i.g || 0) * G], k * 4); q[k] = i.q || 0; });
      g.setAttribute('lugar', new THREE.InstancedBufferAttribute(l, 4)); g.setAttribute('jeito', new THREE.InstancedBufferAttribute(j, 4)); g.setAttribute('qual', new THREE.InstancedBufferAttribute(q, 1)); g.instanceCount = n;
      const m = new THREE.ShaderMaterial({uniforms:u, vertexShader:CHAMA_V.replace('varying float vF;', 'varying float vF, vQ;').replace('void main(){', 'void main(){ vQ = qual;'), fragmentShader:`varying vec2 vUv; varying vec4 vJ; varying float vF, vQ; uniform float t, fase, furia, exibe, morte; uniform vec3 tinta; ${RUIDO}\n${c.frag}`,
        transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:c.soma ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, blendEquation:THREE.AddEquation, side:THREE.DoubleSide});
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = c.ordem == null ? 3 : c.ordem; grupo.add(me); lixo.push(g, m); (self.cartoes = self.cartoes || []).push(me);
    }

    /* lascas (pedras, cristais, gotas…) e faíscas: anel de instâncias, tudo calculado no vértice */
    const LN = leve ? 48 : 96, FN = leve ? 90 : 180; let la = null, fa = null, li = 0, fi = 0;
    function estilhacos(){
      const X = E.lasca || {}, faz = (n, geo, vs, fs, soma) => {
        const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.attributes[k] = geo.attributes[k];
        const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4), v = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
        g.setAttribute('ini', a); g.setAttribute('vel', v); g.setAttribute('cor4', c); g.instanceCount = n;
        const m = new THREE.ShaderMaterial({uniforms:u, vertexShader:vs, fragmentShader:fs, transparent:soma, depthWrite:!soma, blending:soma ? THREE.CustomBlending : THREE.NormalBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, side:THREE.DoubleSide, extensions:{derivatives:true}});
        const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 4; grupo.add(me); lixo.push(g, m, geo); return {a, v, c, n, me}; };
      const oc = new THREE.IcosahedronGeometry(1, 0), p = oc.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = .7 + .6 * Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7)); p.setXYZ(i, x * r, y * r * (X.fino ? 2.1 : 1), z * r * .62); }
      la = faz(LN, oc, `attribute vec4 ini, vel, cor4; uniform float t; varying vec3 vP, vC; varying float vK; void main(){ float i = t - ini.w, k = i / vel.w; vK = k; vC = cor4.rgb; vec3 p = position * cor4.a * (k > 1. || k < 0. ? 0. : 1. - smoothstep(.75, 1., k)); float a = i * (6. + cor4.a * 30.) + ini.x * 9., c = cos(a), s = sin(a); p.xy = mat2(c, s, -s, c) * p.xy; a *= .7; c = cos(a); s = sin(a); p.yz = mat2(c, s, -s, c) * p.yz; vec4 w = modelMatrix * vec4(ini.xyz + vel.xyz * i + vec3(0., ${(X.peso == null ? -2.6 : X.peso).toFixed(2)} * i * i, 0.) + p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        `varying vec3 vP, vC; varying float vK; uniform float exibe; ${LUZ} void main(){ vec3 N = normalize(cross(dFdx(vP), dFdy(vP))), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; vec3 c = vec3(${(X.cor || [.05, .045, .05]).map(x => x.toFixed(3)).join(',')}); vec3 l = c * (solCor * max(dot(N, solDir), 0.) + corA * max(dot(N, ladoA), 0.) + corB * max(dot(N, ladoB), 0.) + ceu + chao) + solCor * ggx(N, V, solDir, .3, .05) + corA * ggx(N, V, ladoA, .35, .05) + ambiente(reflect(-V, N), .3) * ${(X.brilho || .08).toFixed(3)}; l += vC * (1. - vK) * (1. - vK); gl_FragColor = vec4(l * exibe, 1.); }`, false);
      fa = faz(FN, new THREE.PlaneGeometry(1, 1), `attribute vec4 ini, vel, cor4; uniform float t; varying vec2 vU; varying vec4 vC; void main(){ float i = t - ini.w, k = i / vel.w, d = 1. - exp(-i * 2.2); vU = uv - .5; vC = vec4(cor4.rgb, k > 1. || k < 0. ? 0. : (1. - k) * (1. - k)); vec3 p = ini.xyz + vel.xyz * d * .55 + vec3(0., -.55 * i * i, 0.); vec4 a = viewMatrix * modelMatrix * vec4(p, 1.); vec3 vv = mat3(viewMatrix) * vel.xyz * (1. - d); vec2 e = normalize(vv.xy + 1e-4), r = vec2(-e.y, e.x); float s = cor4.a * length(modelMatrix[0].xyz) * (1. - k * .6), al = 1. + min(length(vv) * 1.6, 5.); a.xy += e * vU.x * s * al + r * vU.y * s; gl_Position = projectionMatrix * a; }`,
        `varying vec2 vU; varying vec4 vC; uniform float exibe; void main(){ float d = length(vU) * 2.; float b = max(1. - d, 0.); gl_FragColor = vec4(vC.rgb * vC.a * (b * b * 1.2 + smoothstep(.45, 0., d) * 1.6) * exibe, 0.); }`, true);
    }
    /* solta lascas e faíscas a partir de um ponto (coordenada local do grupo) */
    function estouro(p, dir, forca, cor, op2 = {}){
      if (!la) return; const c = cor || (E.lasca && E.lasca.fogo) || L.nucCor, nl = Math.round((op2.lascas == null ? 7 : op2.lascas) * (.6 + forca)), nf = Math.round((op2.faiscas == null ? 16 : op2.faiscas) * (.6 + forca)), r = () => Math.random() - .5, esp = op2.espalha || .12;
      const solta = (X, i, vel, vida, tam, k) => { X.a.setXYZW(i, p.x + r() * esp, p.y + r() * esp, p.z + r() * esp, self.t + Math.random() * .04); X.v.setXYZW(i, dir.x * vel * (.4 + Math.random()) + r() * vel * 1.3, dir.y * vel * (.4 + Math.random()) + (r() + .25) * vel * 1.3, dir.z * vel * (.4 + Math.random()) + r() * vel, vida); X.c.setXYZW(i, c[0] * k, c[1] * k, c[2] * k, tam); };
      for (let k = 0; k < Math.min(nl, LN); k++, li = (li + 1) % LN) solta(la, li, 1.1 + forca * 1.2, .7 + Math.random() * .7, (.018 + Math.random() * Math.random() * .075) * (.8 + forca * .8), .55);
      for (let k = 0; k < Math.min(nf, FN); k++, fi = (fi + 1) % FN) solta(fa, fi, 1.8 + forca * 2, .25 + Math.random() * .7, .02 + Math.random() * .045, 2.2);
      for (const X of [la, fa]) for (const a of [X.a, X.v, X.c]) a.needsUpdate = true;
    }

    /* ---------- atuação ---------- */
    const alvoPose = {};
    function somaPose(p, k){ if (p && k) for (const n in p){ const a = alvoPose[n] || (alvoPose[n] = [0, 0, 0, 0, 0, 0]), b = p[n]; for (let i = 0; i < b.length; i++) a[i] += b[i] * k; } }
    function curvaClipe(dt){
      if (!clipe) return; clipe.t += dt * 1000; const ks = clipe.ks; let i = 0; while (i < ks.length - 1 && clipe.t >= ks[i + 1][0]) i++;
      if (i >= ks.length - 1){ somaPose(ks[ks.length - 1][1], 1); if (clipe.fica) return; const f = clipe.fim; clipe = null; if (f) f(); return; }
      const [a, pa] = ks[i], [b, pb, ez] = ks[i + 1], k = (EASE[ez] || liso)(lim((clipe.t - a) / Math.max(1, b - a), 0, 1)); somaPose(pa, 1 - k); somaPose(pb, k);
      for (const ev of clipe.ev) if (!ev.ok && clipe.t >= ev[0]){ ev.ok = 1; ev[1](); }
    }
    const pose = n => typeof n === 'string' ? defs[n] || {} : n || {};
    /* quadros: [tempo em fração do impacto (0..1) ou ms depois dele (+n), pose, curva] */
    function toca(ks, ms, extra = {}){ const q = [[0, Object.assign({}, ultimaPose)]].concat(ks.map(([a, p, e]) => [typeof a === 'string' ? ms + parseFloat(a) : a * ms, pose(p), e])); clipe = {t:0, ks:q, ev:(extra.ev || []).map(([a, f]) => [typeof a === 'string' ? ms + parseFloat(a) : a * ms, f]), fim:extra.fim, fica:extra.fica}; }
    self.atacar = (tipo, ms = 900) => { if (self.morto || !self.carregado) return; const g = E.golpes || {}, l = g[tipo] || g.golpe; if (!l) return; const op2 = Array.isArray(l[0][0]) ? l[Math.floor(Math.random() * l.length)] : l; self.tipo = tipo;
      toca(op2, ms, {ev:[[.25, () => { self.carga = 1; }], [1, () => { self.carga = 0; self.batida = 1; if (E.impacto) E.impacto(self, tipo, estouro); }]]}); };
    self.gesto = (nome, ms = 700) => { const g = E.gestos && E.gestos[nome]; if (g && self.carregado && !self.morto) toca(g, ms, {ev:[[1, () => { if (E.aoGesto) E.aoGesto(self, nome, estouro); }]]}); };
    self.estouro = estouro; self.local = p => grupo.worldToLocal(p.clone());
    /* acerto: ponto no mundo, força 0..1, cor do golpe */
    self.reagir = (ponto, forca = .3, cor) => {
      if (!self.carregado || self.morto) return; const p = grupo.worldToLocal(v3.copy(ponto)).clone(), nuc = u.nucLoc.value, dir = new V3(p.x * .35, .35, 1).normalize(), f = lim(forca, .08, 1.2);
      estouro(p, dir, f, cor); u.golpes.value[golpeN++ % 4].set(p.x, p.y, p.z, .5 + f * 1.1); if (cor) u.golpeCor.value.set(cor[0], cor[1], cor[2]); u.dor.value = Math.min(1, u.dor.value + .25 + f * .6);
      let perto = null, md = 9; for (const o of lista){ if (o.name === 'raiz') continue; const m = u.ossos.value[o.i].elements, x = m[0] * o.def[0] + m[4] * o.def[1] + m[8] * o.def[2] + m[12], y = m[1] * o.def[0] + m[5] * o.def[1] + m[9] * o.def[2] + m[13], d = Math.hypot(x - p.x, y - p.y); if (d < md){ md = d; perto = o.name; } }
      const kx = lim(p.x - nuc.x, -1.4, 1.4), ch = (n, a) => { const m = mola[n]; if (m) for (let i = 0; i < 6; i++) m[i] += a[i] || 0; }, T = E.tranco || 1;
      ch('peito', [-70 * f * T, -kx * 90 * f * T, -kx * 40 * f * T]); ch('torso', [-34 * f * T, -kx * 40 * f, 0, 0, 0, -.7 * f]); ch('cabeca', [-(p.y > nuc.y ? 150 : -60) * f * T, -kx * 110 * f * T, kx * 60 * f]); if (perto && perto !== 'peito' && perto !== 'torso') ch(perto, [-110 * f * T, -kx * 60 * f, 90 * f * Math.sign(kx || 1)]);
    };
    self.fase = (n, calado) => { n = lim(n | 0, 0, 2); if (n <= nivel){ nivel = n; faseAlvo = n; return; } nivel = n; faseAlvo = n; if (!self.carregado) return;
      if (!calado){ u.dor.value = 1; const c = u.nucLoc.value; estouro(c.clone().add(new V3(0, .1, .3)), new V3(0, .5, 1), 1, null, {lascas:26, faiscas:60, espalha:.7}); if (!clipe && E.gestos && E.gestos.muda) self.gesto('muda', 600); }
      ((E.perde || [])[n - 1] || []).forEach((nm, i) => solta(nm, calado ? 9 : i * .09)); };
    /* a peça se solta do corpo: gira, cai e some no elemento */
    function solta(n, atraso = 0, fr = 1){ const o = ossos[n]; if (!o || solto[n]) return; const s = Math.sign(o.def[0]) || (Math.random() < .5 ? -1 : 1); solto[n] = {t:-atraso, v:new V3(s * (.5 + Math.random() * .7) * fr, (1 + Math.random() * .8) * fr * fr, (.7 + Math.random() * .6) * fr), g:new V3((Math.random() - .5) * 5 * fr, (Math.random() - .5) * 4 * fr, -s * (2 + Math.random() * 3) * fr), m:null}; if (atraso >= 9) solto[n].t = 9; }
    self.solta = solta;
    self.surgir = (ms = 2000) => { self.nasce = {t:0, ms}; if (E.golpes && E.golpes.surgir) toca(E.golpes.surgir, ms * .62, {ev:[[1, () => { self.batida = 1; self.rugido = 1; if (E.impacto) E.impacto(self, 'rugido', estouro); }]]}); };
    self.morrer = (ms = 2600, seco) => { if (self.morto) return; self.morto = true; self.fim = {t:seco ? ms : 0, ms}; if (E.golpes && E.golpes.morrer) toca(E.golpes.morrer, ms * .4, {fica:true}); else clipe = null; };
    self.congela = p => { posicaoFixa = p ? pose(p) : null; };

    function passo(dt, est){
      const T = self.t += dt; u.t.value = T; const f = u.fase; f.value += (faseAlvo - f.value) * Math.min(1, dt * 2.4); u.furia.value += ((est.furia ? 1 : 0) - u.furia.value) * Math.min(1, dt * 3); u.dor.value *= Math.exp(-dt * 6);
      for (const g of u.golpes.value) g.w *= Math.exp(-dt * 3.2);
      for (const n in alvoPose){ const a = alvoPose[n]; for (let i = 0; i < 6; i++) a[i] = 0; }
      if (posicaoFixa) somaPose(posicaoFixa, 1); else curvaClipe(dt);
      ultimaPose = {}; for (const n in alvoPose) ultimaPose[n] = alvoPose[n].slice();
      const calma = self.morto ? Math.max(0, 1 - self.fim.t / (self.fim.ms * .3)) : 1; if (E.repouso) E.repouso(somaPose, T, {fase:f.value, furia:u.furia.value, k:calma, vivo:!self.morto, clipe});
      /* olhar: a cabeça e o peito seguem o alvo */
      const la0 = est.alvo ? grupo.worldToLocal(v3.copy(est.alvo)) : null, oa = la0 ? lim(Math.atan2(la0.x, Math.max(la0.z, .8)) / G, -34, 34) : Math.sin(T * .31) * 9, ob = est.alvo ? 6 : Math.sin(T * .23 + 1) * 3; olhoA[0] += (oa - olhoA[0]) * Math.min(1, dt * 3.2); olhoA[1] += (ob - olhoA[1]) * Math.min(1, dt * 3.2);
      const kk = E.olhar || {cabeca:.75, peito:.18}; for (const n in kk) somaPose({[n]:[olhoA[1] * kk[n], olhoA[0] * kk[n], 0]}, calma);
      for (const o of lista){
        const a = alvoPose[o.name], m = mola[o.name], h = Math.min(dt, .05); o.k = o.k || [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 6; i++){ m[i] += (-o.k[i] * 120 - m[i] * 9) * h; o.k[i] += m[i] * h; }
        const k = o.k, g = a || [0, 0, 0, 0, 0, 0]; o.position.set(o.base.x + g[3] + k[3], o.base.y + g[4] + k[4], o.base.z + g[5] + k[5]); o.rotation.set((g[0] + k[0]) * G, (g[1] + k[1]) * G, (g[2] + k[2]) * G); o.scale.setScalar(E.escalaOsso && E.escalaOsso[o.name] ? E.escalaOsso[o.name](self, T) : 1);
      }
      raiz.updateMatrixWorld(true);
      if (self.fim){ self.fim.t += dt * 1000; const k = lim(self.fim.t / self.fim.ms, 0, 1), md = E.morte || 'desmorona'; u.morte.value = k; nucleoAlvo = k < .55 ? 1 + Math.sin(T * 26) * .35 * (1 - k) : Math.max(0, 1 - (k - .55) * 3.2);
        if (md === 'desmorona') lista.forEach((o, i) => { if (o.i > 1 && !/^(nucleo|peito)$/.test(o.name) && !solto[o.name] && k > .40 + .34 * ((o.i * 7) % lista.length) / lista.length) solta(o.name, 0, .4); }); }
      if (self.fim) grupo.position.y = (self.y1 = self.y1 == null ? grupo.position.y : self.y1) - EASE.entra(lim((u.morte.value - .72) / .28, 0, 1)) * (E.afunda || 1.2) * grupo.scale.y * .8; else nucleoAlvo = (E.pulso ? E.pulso(T, f.value) : .85 + .15 * Math.sin(T * 2.4)) * (1 + f.value * .3 + u.furia.value * .3) + (self.carga ? .9 : 0);
      if (self.nasce){ const N = self.nasce; N.t += dt * 1000; const k = lim(N.t / N.ms, 0, 1); u.forma.value = k; if (E.nascer) E.nascer(self, k); else grupo.position.y = (self.y0 = self.y0 == null ? grupo.position.y : self.y0) - (1 - EASE.sai(lim(k * 1.25, 0, 1))) * (E.afunda || 1.2) * grupo.scale.y; if (k >= 1){ self.nasce = null; if (self.y0 != null) grupo.position.y = self.y0; } }
      u.nucleo.value += (nucleoAlvo - u.nucleo.value) * Math.min(1, dt * (self.fim ? 9 : 5)); if (self.fim && self.fim.t > self.fim.ms) u.nucleo.value = 0;
      for (const o of lista){
        const M = u.ossos.value[o.i], s = solto[o.name];
        if (!s){ let q = o.parent, cai = null; while (q && q !== raiz){ if (solto[q.name] && solto[q.name].m){ cai = q; break; } q = q.parent; } if (cai) M.copy(u.ossos.value[cai.i]); else M.multiplyMatrices(o.matrixWorld, o.inv); continue; }
        s.t += dt; if (s.t < 0){ M.multiplyMatrices(o.matrixWorld, o.inv); continue; } if (!s.m) s.m = o.matrixWorld.clone(); const i = s.t, e = Math.max(.0001, 1 - liso((i - 1.1) / .5)); v3.setFromMatrixPosition(s.m).addScaledVector(s.v, i); v3.y -= (E.cai || 3.4) * i * i * .5; q4.setFromRotationMatrix(s.m); m4.makeRotationFromEuler(eu.set(s.g.x * i, s.g.y * i, s.g.z * i)); const q2 = new THREE.Quaternion().setFromRotationMatrix(m4); q2.multiply(q4); M.compose(v3, q2, new V3(e, e, e)).multiply(o.inv);
      }
      const nb = ossos[E.nucleoOsso || 'nucleo'] || ossos.peito; if (nb){ u.nucLoc.value.set(...nb.def).applyMatrix4(u.ossos.value[nb.i]); grupo.updateMatrixWorld(); u.nucPos.value.copy(u.nucLoc.value).applyMatrix4(grupo.matrixWorld); }
      const cb = ossos.cabeca; if (cb){ v3.set(...cb.def).applyMatrix4(u.ossos.value[cb.i]); if (self.cbA && dt > 0){ const a = u.arrasto.value; const vx = lim((v3.x - self.cbA.x) / dt, -3, 3), vz = lim((v3.z - self.cbA.z) / dt, -3, 3); a.x += (vx * .16 - a.x) * Math.min(1, dt * 7); a.z += (vz * .16 - a.z) * Math.min(1, dt * 7); } (self.cbA = self.cbA || new V3()).copy(v3); }
      u.forca.value += ((.78 + .14 * f.value + .3 * u.furia.value + (self.carga ? .35 : 0)) * (self.morto ? Math.max(0, 1 - self.fim.t / (self.fim.ms * .6)) : 1) - u.forca.value) * Math.min(1, dt * 4);
      if (E.quadro) E.quadro(self, dt, est, {somaPose, estouro});
    }
    self.atualizar = (dt, est) => { if (self.carregado) passo(Math.min(dt, .1), est || {}); };
    self.recomeca = () => { for (const k in solto) delete solto[k]; nivel = faseAlvo = 0; u.fase.value = 0; u.morte.value = 0; self.morto = false; self.fim = null; clipe = null; };
    self.dispor = () => { viva = false; lixo.forEach(x => x.dispose && x.dispose()); grupo.clear(); if (grupo.parent) grupo.parent.remove(grupo); if (--ruidoUso <= 0 && ruidoT){ ruidoT.dispose(); ruidoT = null; ruidoUso = 0; } };
    if (op.cena) op.cena.add(grupo); return self;
  }
  return {criar, carregar, ESTILOS, LUZ, RUIDO, ruido, soltaRuido:() => { if (--ruidoUso <= 0 && ruidoT){ ruidoT.dispose(); ruidoT = null; ruidoUso = 0; } }, ids:() => Object.keys(ESTILOS)};
})();
