/* =========================================================
   PALCO ELEMENTAL — a arena 3D da Caçada: chão, planos de fundo, céu, névoa, câmera de cinema e revelação própria
   (brilho pequeno + curva fílmica). Um canvas e um contexto WebGL só, soltos ao sair.
   js/batalha/tita.js cria com PalcoElemental.criar(id, recipiente) e manda ataques, acertos e fases.
   ========================================================= */
const PalcoElemental = (() => {
  const lim = (x, a, b) => x < a ? a : x > b ? b : x, liso = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
  const CAM = {fov:36, pos:[0, 1.75, 11], alvo:[0, 2.75, 0]};   /* heróis em z≈0,5 (0,88 da altura); criatura em z≈-6 */
  const TELA = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
  const glHDR = r => { const gl = r.getContext(); if (!r.capabilities.isWebGL2) return false; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
    const t = gl.createTexture(), f = gl.createFramebuffer(), a = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, ok ? gl.RGBA16F : gl.RGBA8, 4, 4); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); r.temMSAA = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && gl.getError() === gl.NO_ERROR;
    gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.deleteRenderbuffer(rb); gl.deleteFramebuffer(f); gl.deleteTexture(t); r.state.reset(); return ok; };

  /* ladrilho do chão: normal (RG), altura (B) e fenda (A), 256² feito na hora */
  function ladrilho(THREE, o = {}){
    const N = 256, C = o.cel || 5, H = new Float32Array(N * N), F = new Float32Array(N * N), d = new Uint8Array(N * N * 4), h = (i, j, s) => { let n = (i * 374761393 + j * 668265263 + (s + (o.semente || 0)) * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 8 & 0xffff) / 65535; }, w = (k, p) => ((k % p) + p) % p;
    const vn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), u = liso(x - i), v = liso(y - j), a = h(w(i, p), w(j, p), s), b = h(w(i + 1, p), w(j, p), s), c = h(w(i, p), w(j + 1, p), s), e = h(w(i + 1, p), w(j + 1, p), s); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const u = x / N, v = y / N; let X = u * C + (vn(u * 6, v * 6, 6, 3) - .5) * (o.torto == null ? .5 : o.torto), Y = v * C + (vn(u * 6, v * 6, 6, 4) - .5) * (o.torto == null ? .5 : o.torto), a = 9, b = 9, id = 0; const ci = Math.floor(X), cj = Math.floor(Y); let ax = 0, ay = 0; const P = [];
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++){ const p = w(ci + i, C), q = w(cj + j, C), dx = ci + i + .12 + .76 * h(p, q, 11) - X, dy = cj + j + .12 + .76 * h(p, q, 12) - Y, m = dx * dx + dy * dy; P.push([dx, dy]); if (m < a){ a = m; ax = dx; ay = dy; id = h(p, q, 13); } }
      for (const [dx, dy] of P){ const ux = dx - ax, uy = dy - ay, L = Math.hypot(ux, uy); if (L > 1e-5) b = Math.min(b, ((ax + dx) * ux + (ay + dy) * uy) * .5 / L); }
      const f = liso(b / (o.borda || .09)), n = vn(u * 8, v * 8, 8, 5) * .5 + vn(u * 20, v * 20, 20, 6) * .3 + vn(u * 48, v * 48, 48, 7) * .2, k = y * N + x;
      H[k] = f * (.55 + id * .35) + n * (o.rug || .35) + (o.inclina || .25) * (-ax * (h(id * 999 | 0, 1, 14) - .5) - ay * (h(id * 999 | 0, 2, 15) - .5)) * f; F[k] = 1 - liso(b / (o.fenda || .05));
    }
    const s = o.forca || 7; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const k = y * N + x, gx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], gy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]; d[k * 4] = lim(127.5 - gx * s * 40, 0, 255); d[k * 4 + 1] = lim(127.5 - gy * s * 40, 0, 255); d[k * 4 + 2] = lim(H[k] / 1.4, 0, 1) * 255; d[k * 4 + 3] = F[k] * 255; }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  /* pedra facetada para instâncias */
  function pedra(THREE, semente, alto = 1, d = 2){ const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, h = (i, j, k) => { const n = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719 + semente * 9.1) * 43758.5453; return n - Math.floor(n); };
    const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = liso(x - i), v = liso(y - j), w = liso(z - k); let s = 0; for (let c = 0; c < 8; c++) s += h(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2)) * (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w); return s; };
    const cortes = []; for (let i = 0; i < 9; i++){ const v = new THREE.Vector3(h(i, 1, 2) - .5, h(i, 3, 4) - .5, h(i, 5, 6) - .5).normalize(); cortes.push([v, .55 + .32 * h(i, 7, 8)]); }
    for (let i = 0; i < p.count; i++){ const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)); let r = 1; for (const [n, q] of cortes){ const c = v.dot(n); if (c > 0) r = Math.min(r, q / c); } r += (vn(v.x * 3 + 9, v.y * 3, v.z * 3) - .5) * .22; p.setXYZ(i, v.x * r, v.y * r * alto, v.z * r); } g.computeVertexNormals();
    /* quina meio viva: mistura a normal da faceta com a média dos vizinhos */
    const N = g.attributes.normal, som = new Map(), ch = i => Math.round(p.getX(i) * 400) + ',' + Math.round(p.getY(i) * 400) + ',' + Math.round(p.getZ(i) * 400); for (let i = 0; i < p.count; i++){ const k = ch(i), a = som.get(k) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); som.set(k, a); }
    for (let i = 0; i < p.count; i++){ const a = som.get(ch(i)), m = Math.hypot(...a) || 1, x = N.getX(i) * .38 + a[0] / m * .62, y = N.getY(i) * .38 + a[1] / m * .62, z = N.getZ(i) * .38 + a[2] / m * .62, l = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / l, y / l, z / l); } return g; }

  const PEDRA_V = `varying vec3 vP, vN, vO; varying float vH; attribute vec3 position2; void main(){ mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 w = m * vec4(position, 1.); vP = w.xyz; vO = position; vN = normalize(mat3(m) * normal); vH = uv.y; gl_Position = projectionMatrix * viewMatrix * w; }`.replace('attribute vec3 position2; ', '');

  function criar(id, rec, op = {}){
    if (window.PALCO_TESTE) op = Object.assign({}, op, window.PALCO_TESTE);   /* bancada de fotos: resolução fixa */
    const THREE = window.THREE, E = Elementais.ESTILOS[id], A = E.arena, leve = !!op.leve; const V3 = THREE.Vector3;
    const cv = document.createElement('canvas'); cv.className = 'tc-3d';
    const r = new THREE.WebGLRenderer({canvas:cv, antialias:false, alpha:false, powerPreference:'high-performance', stencil:false, depth:false}); if (!r.capabilities.isWebGL2 && !r.extensions.get('OES_standard_derivatives')) throw new Error('sem derivadas'); if (r.capabilities.maxVertexUniforms < 200) throw new Error('poucos uniformes');
    r.autoClear = true; r.info.autoReset = false; r.outputEncoding = THREE.LinearEncoding; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1);
    rec.appendChild(cv); const lixo = [], cena = new THREE.Scene(), hdr = glHDR(r), sombra = r.capabilities.isWebGL2 && !leve;
    const cam = new THREE.PerspectiveCamera(CAM.fov, 1.5, .5, 160), alvoCam = new V3(...CAM.alvo); cam.position.set(...CAM.pos); cam.lookAt(alvoCam);
    const el = Elementais.criar(THREE, id, {cena, leve, sombra}), eu = el.uniformes, P = Object.assign({pos:[0, -1.15, -6.4], esc:3.4}, A.criatura); el.grupo.position.set(...P.pos); el.grupo.scale.setScalar(P.esc);
    const ladr = ladrilho(THREE, A.ladrilho); lixo.push(ladr);
    /* o que a arena enxerga: mesma luz da criatura + golpe no chão (x, z, idade, força) + fase */
    const U = {t:eu.t, tR:eu.tR, tL:{value:ladr}, fase:eu.fase, nucPos:eu.nucPos, nucCor:eu.nucCor, nucleo:eu.nucleo, solDir:eu.solDir, solCor:eu.solCor, ladoA:eu.ladoA, ladoB:eu.ladoB, corA:eu.corA, corB:eu.corB, ceu:eu.ceu, chao:eu.chao, morte:eu.morte, furia:eu.furia, choque:{value:new THREE.Vector4(0, 0, 9, 0)}, raio:{value:0}, nevoaCor:{value:new V3(...A.nevoa)}, corpo:{value:new V3(P.pos[0], P.pos[1], P.pos[2])}, vista:{value:0}, cor1:{value:new V3(...(A.cor1 || [1, 1, 1]))}};
    for (const k in (E.uniformes || {})) U[k] = eu[k];
    const COMUM = `uniform float t, fase, nucleo, raio, morte, furia; uniform sampler2D tL; uniform vec3 nevoaCor, corpo, cor1; uniform vec4 choque; ${Elementais.RUIDO}`.replace('', '') , LZ = Elementais.LUZ.replace('uniform float nucleo;', '');
    const extraU = Object.keys(E.uniformes || {}).map(k => `uniform ${typeof E.uniformes[k] === 'number' ? 'float' : 'vec3'} ${k};`).join('');
    const mat = (vs, fs, o = {}) => { const m = new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign({}, U, o.u), vertexShader:vs, fragmentShader:`${COMUM}${LZ}${extraU}\n${A.comum || ''}\n${fs}`, extensions:{derivatives:true}}, o.m)); lixo.push(m); return m; };
    const poe = (g, m, ordem) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; if (ordem != null) o.renderOrder = ordem; cena.add(o); lixo.push(g); return o; };

    /* céu */
    poe(new THREE.SphereGeometry(120, 24, 16), mat(`varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); gl_Position = p.xyww; }`, `varying vec3 vD; ${A.ceu} void main(){ vec3 d = normalize(vD); gl_FragColor = vec4(ceuEl(d), 1.); }`, {m:{side:THREE.BackSide, depthWrite:false}}), -10);
    /* serras: paredões com relevo, do mais longe ao mais perto */
    (A.serras || []).forEach((s, si) => {
      const nx = leve ? 70 : 170, ny = leve ? 12 : 18, g = new THREE.PlaneGeometry(s.larg || 90, 1, nx, ny), p = g.attributes.position, uv = g.attributes.uv, hs = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7 + (s.semente || si) * 17.3) * 43758.5453; return n - Math.floor(n); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = liso(x - i), v = liso(y - j); return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v; };
      for (let i = 0; i < p.count; i++){ const x = p.getX(i), v = p.getY(i) + .5; let a = s.perfil ? s.perfil(x, vn) : s.alt * (.45 + .55 * vn(x * .12, 1)); a += (vn(x * .55, 3) - .5) * (s.quebra || 1.2) + (vn(x * 1.7, 5) - .5) * (s.quebra || 1.2) * .45; a = Math.max(.1, a);
        const rel = (vn(x * .5, v * 3) - .5) * 3 + (vn(x * 1.6, v * 6) - .5) * 1.4 + Math.abs(vn(x * .9, v * 1.4 + 20) - .5) * 3.2; a *= 1 - .10 * vn(x * 2.3, v * 8) * v; p.setXYZ(i, x + (vn(x, v * 5) - .5) * .6, (s.y || -2) + v * a, s.z + rel * (s.rel || 1) - v * a * (s.recuo || .5)); uv.setY(i, v); }
      g.computeVertexNormals(); poe(g, mat(PEDRA_V, `varying vec3 vP, vN, vO; varying float vH; uniform float longe; ${A.pedra} void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); vec3 c = pedraEl(vP, N, V, vH, longe); gl_FragColor = vec4(mix(c, nevoaCor * (1. + raio), longe), 1.); }`, {u:{longe:{value:s.nevoa == null ? .5 : s.nevoa}}, m:{side:THREE.DoubleSide}}), -8 + si);
    });
    /* mar de lava, água, névoa… até o horizonte */
    if (A.liquido){ const g = new THREE.PlaneGeometry(130, 74, leve ? 40 : 90, leve ? 30 : 60); g.rotateX(-Math.PI / 2); g.translate(0, A.nivel == null ? -1.15 : A.nivel, -39.5); poe(g, mat(`varying vec3 vP; uniform float t, fase; uniform vec3 corpo; ${A.onda || 'float onda(vec2 p){ return 0.; }'} void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.y += onda(w.xz); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `varying vec3 vP; ${A.liquido} void main(){ vec3 V = normalize(cameraPosition - vP); gl_FragColor = liquidoEl(vP, V); }`, {m:{transparent:!!A.liquidoAlfa}}), -2); }
    /* plataforma onde a equipe luta */
    { const g = new THREE.PlaneGeometry(44, 16, 88, 24); g.rotateX(-Math.PI / 2); g.translate(0, 0, 4.2); const p = g.attributes.position, hs = x => { const n = Math.sin(x * 91.7) * 43758.5; return n - Math.floor(n); }; for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), b = lim((-2.2 - z) / 1.6, 0, 1), q = hs(Math.round(x * 2)) * .8; p.setY(i, -b * b * (1.2 + q) - Math.max(0, Math.abs(x) - 9) * .0); p.setZ(i, z + b * (q - .3)); }
      g.computeVertexNormals(); poe(g, mat(PEDRA_V, `varying vec3 vP, vN, vO; varying float vH; ${A.chao} void main(){ vec3 V = normalize(cameraPosition - vP); vec2 q = vP.xz * ${(A.ladrEsc || .17).toFixed(3)}; vec4 l = texture2D(tL, q); vec3 N = normalize(normalize(vN) + vec3(l.x * 2. - 1., 0., -(l.y * 2. - 1.)) * ${(A.relevo || 1).toFixed(2)});
        float d = distance(vP.xz, choque.xy), k = choque.z, anel = choque.w * exp(-pow((d - k * 7.) * 1.6, 2.)) * max(0., 1. - k * 1.1), racha = choque.w * exp(-d * .75) * max(0., 1. - k * .55);
        float so = 1. - .55 * exp(-dot((vP.xz - corpo.xz) * vec2(.16, .32), (vP.xz - corpo.xz) * vec2(.16, .32))); vec3 c = chaoEl(vP, N, V, l, anel, racha) * mix(so, 1., .3); float f = smoothstep(-1., -6., vP.z) * .35; gl_FragColor = vec4(mix(c, nevoaCor, f), 1.); }`), 0); }
    /* rochas soltas na borda e nas laterais */
    if (A.rochas !== false) [0, 1].forEach(q => { const n = leve ? 14 : 26, g = pedra(THREE, q + 1, (A.rochaAlta || 1)), m = mat(PEDRA_V, `varying vec3 vP, vN, vO; varying float vH; ${A.pedra} void main(){ vec3 V = normalize(cameraPosition - vP); vec3 c = pedraEl(vP, normalize(vN), V, .5, 0.); gl_FragColor = vec4(c, 1.); }`), o = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), e = new THREE.Euler(); let s = q * 31 + 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < n; i++){ const borda = i < n * .62, x = borda ? (i / (n * .62) - .5) * 25 + rnd() * 1.6 : (rnd() < .5 ? -1 : 1) * (8.4 + rnd() * 5), z = borda ? -3.35 + (rnd() - .5) * .9 : -2.8 + rnd() * 4.5, k = borda ? .22 + rnd() * .42 : .5 + rnd() * .9, meio = borda ? .55 + .45 * lim(Math.abs(x) / 5, 0, 1) : 1; e.set(rnd() * .7 - .35, rnd() * 6, rnd() * .7 - .35); M.compose(new V3(x, borda ? -.18 : -.1, z), Q.setFromEuler(e), new V3(k * (1 + rnd()) * meio, k * (.6 + rnd() * .9) * meio, k * meio)); o.setMatrixAt(i, M); }
      o.frustumCulled = false; cena.add(o); lixo.push(g); });
    /* partículas do ambiente e bancos de fumaça/névoa */
    (A.particulas || []).forEach(c => { const n = Math.round(c.n * (leve ? .45 : 1)), g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), a = new Float32Array(n * 4); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('sorte', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const f = v => v.map(x => (+x).toFixed(3)).join(','), F = x => (+x).toFixed(3);
      const o = poe(g, mat(`attribute vec4 sorte; uniform float t, fase; varying vec2 vU; varying vec4 vS; varying float vK, vF; void main(){ vS = sorte; vU = uv - .5; float vida = ${F(c.vida || 6)} * (.7 + .6 * sorte.w), k = fract(t / vida + sorte.x * 7.3); vK = k; vec3 p = vec3(${f(c.centro)}) + (vec3(sorte.x, sorte.y, sorte.z) - .5) * vec3(${f(c.caixa)}) + vec3(${f(c.vel)}) * k * vida * (.6 + .8 * sorte.y); p += vec3(sin(t * ${F(c.vaiFreq || 1.1)} + sorte.y * 40.), cos(t * .9 + sorte.z * 30.) * .5, cos(t * .8 + sorte.x * 20.)) * ${F(c.vai || .25)}; vec4 w = viewMatrix * vec4(p, 1.); vF = -w.z; float s = mix(${F(c.tam[0])}, ${F(c.tam[1])}, sorte.w * sorte.w) * (1. + k * ${F(c.cresce || 0)}); float a = sorte.z * 6.28 + t * ${F(c.giro || 0)} * (sorte.x - .5); vec2 q = vU * vec2(${F(c.estica || 1)}, 1.); q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; w.xy += q * s; gl_Position = projectionMatrix * w; }`,
        `varying vec2 vU; varying vec4 vS; varying float vK, vF; void main(){ float vida = smoothstep(0., .15, vK) * smoothstep(1., .7, vK); ${c.frag} }`, {m:{transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor}}), c.ordem == null ? 5 : c.ordem); });
    if (A.montar) A.montar({THREE, cena, mat, poe, U, lixo, el, PEDRA_V, pedra, leve});

    /* ---------- revelação ---------- */
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cq = new THREE.Scene(), cqCam = new THREE.Camera(); quad.frustumCulled = false; cq.add(quad); lixo.push(quad.geometry);
    const passo = (fs, u) => { const m = new THREE.ShaderMaterial({uniforms:u, vertexShader:TELA, fragmentShader:'varying vec2 vUv;' + fs, depthTest:false, depthWrite:false}); lixo.push(m); return m; };
    const mClaro = passo(`uniform sampler2D tC; uniform vec2 px; uniform float corte; void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = 0; i < 4; i++){ vec2 o = vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.) * px; vec3 c = min(texture2D(tC, vUv + o).rgb, vec3(12.)); float l = max(c.r, max(c.g, c.b)), k = 1. / (1. + l * .25); s += c * max(l - corte, 0.) / max(l, .001) * k; w += k; } gl_FragColor = vec4(s / w, 1.); }`, {tC:{value:null}, px:{value:new THREE.Vector2()}, corte:{value:hdr ? .85 : .7}});
    const mDesce = passo(`uniform sampler2D tC; uniform vec2 px; void main(){ vec3 s = texture2D(tC, vUv).rgb * 4.; s += texture2D(tC, vUv + px).rgb + texture2D(tC, vUv - px).rgb + texture2D(tC, vUv + vec2(px.x, -px.y)).rgb + texture2D(tC, vUv - vec2(px.x, -px.y)).rgb; gl_FragColor = vec4(s / 8., 1.); }`, {tC:{value:null}, px:{value:new THREE.Vector2()}});
    const mSobe = passo(`uniform sampler2D tC, tB; uniform vec2 px; uniform float peso; void main(){ vec3 s = texture2D(tC, vUv + vec2(-2., 0.) * px).rgb + texture2D(tC, vUv + vec2(2., 0.) * px).rgb + texture2D(tC, vUv + vec2(0., 2.) * px).rgb + texture2D(tC, vUv + vec2(0., -2.) * px).rgb; s += 2. * (texture2D(tC, vUv + vec2(-1., 1.) * px).rgb + texture2D(tC, vUv + px).rgb + texture2D(tC, vUv - px).rgb + texture2D(tC, vUv + vec2(1., -1.) * px).rgb); gl_FragColor = vec4(s / 12. * peso + texture2D(tB, vUv).rgb, 1.); }`, {tC:{value:null}, tB:{value:null}, px:{value:new THREE.Vector2()}, peso:{value:.9}});
    const G = Object.assign({expo:1, brilho:.55, sat:1.05, contraste:1.04, vinheta:.5, tinta:[1, 1, 1], sombraCor:[0, 0, 0], miragem:0}, A.revela);
    const uF = {tC:{value:null}, tB:{value:null}, tR:eu.tR, t:eu.t, brilho:{value:G.brilho}, expo:{value:G.expo}, clarao:{value:0}, aber:{value:0}, claraoCor:{value:new V3(...L0(E))}, razao:{value:1.5}, escuro:{value:0}, px:{value:new THREE.Vector2()}, vista:U.vista};
    function L0(E){ const c = E.luz.nucCor, m = Math.max(...c); return c.map(x => .35 + .65 * x / m); }
    const mFim = passo(`uniform sampler2D tC, tB, tR; uniform float t, brilho, expo, clarao, aber, razao, escuro; uniform vec3 claraoCor; uniform vec2 px; vec3 filme(vec3 x){ x = max(x - .002, 0.) * .72; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){ vec2 u = vUv, c0 = u - .5; ${G.miragem ? `vec2 mi = (texture2D(tR, vec2(u.x * 1.7, u.y * 1.2 - t * .16)).ra - .5) * ${G.miragem.toFixed(4)} * smoothstep(.15, .5, u.y) * smoothstep(1., .55, u.y); u += mi;` : ''}
      vec3 c; vec2 ab = c0 * dot(c0, c0) * (.004 + aber * .05); c.r = texture2D(tC, u - ab).r; c.g = texture2D(tC, u).g; c.b = texture2D(tC, u + ab).b;
      ${leve ? '' : 'vec3 viz = texture2D(tC, u + vec2(px.x, 0.)).rgb + texture2D(tC, u - vec2(px.x, 0.)).rgb + texture2D(tC, u + vec2(0., px.y)).rgb + texture2D(tC, u - vec2(0., px.y)).rgb; c = max(c + clamp((c - viz * .25), -.25, .25) * .45, 0.);'}
      c += texture2D(tB, vUv).rgb * brilho; c = c * (1. + clarao * .9) + claraoCor * clarao * .16 * smoothstep(.95, .0, length(c0 * vec2(1.1, 1.) + vec2(0., .22))); c *= expo * (1. - escuro);
      float v = dot(c0 * vec2(min(razao * .75, 1.25), 1.), c0 * vec2(min(razao * .75, 1.25), 1.)); c *= mix(1., smoothstep(.62, .05, v), ${G.vinheta.toFixed(2)}); c *= vec3(${G.tinta.map(x => x.toFixed(3)).join(',')}); c = filme(c); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, ${G.sat.toFixed(3)}); c = mix(vec3(.18), c, ${G.contraste.toFixed(3)}); c += vec3(${G.sombraCor.map(x => x.toFixed(4)).join(',')}) * (1. - l) * (1. - l); c = pow(max(c, 0.), vec3(1. / 2.2)); c += (texture2D(tR, gl_FragCoord.xy / 256. + fract(t * vec2(3.7, 5.3))).a - .5) * .022; gl_FragColor = vec4(c, 1.); }`, uF);
    let rtC = null, niveis = [], rtS = null, sCam = null;
    if (sombra){ rtS = new THREE.WebGLRenderTarget(1024, 1024, {minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter}); rtS.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); const s = P.esc; sCam = new THREE.OrthographicCamera(-2.9 * s, 2.9 * s, 2.3 * s, -1.9 * s, .1, 14 * s); lixo.push(rtS); }
    const LADO = {w:0, h:0}; let quali = op.quali || (leve ? .7 : op.movel ? .85 : 1), box = null;
    function medidas(){
      if (!box) return; const teto = op.fixa ? 9 : leve ? 700e3 : 1500e3, dpr = op.dpr || Math.min(window.devicePixelRatio || 1, 2); let k = dpr * quali; k = Math.min(k, Math.sqrt(teto / (box.W * box.H))); if (op.fixa) k = op.fixa; const w = Math.max(16, Math.round(box.W * k)), h = Math.max(16, Math.round(box.H * k)); if (w === LADO.w && h === LADO.h) return; LADO.w = w; LADO.h = h; r.setSize(w, h, false);
      const o = {minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, format:THREE.RGBAFormat, type:hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, stencilBuffer:false, generateMipmaps:false}; if (rtC) rtC.dispose(); niveis.forEach(n => n.forEach(x => x.dispose()));
      rtC = r.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget && r.temMSAA && !leve ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o); rtC.depthBuffer = true; if (rtC.samples) rtC.samples = 4; niveis = []; for (let i = 0, a = w >> 2, b = h >> 2; i < 4 && a > 3 && b > 3; i++, a >>= 1, b >>= 1) niveis.push([new THREE.WebGLRenderTarget(a, b, Object.assign({depthBuffer:false}, o)), new THREE.WebGLRenderTarget(a, b, Object.assign({depthBuffer:false}, o))]);
    }
    function pinta(m, alvo){ quad.material = m; r.setRenderTarget(alvo); r.render(cq, cqCam); }
    const tremor = {f:0, t:0}, cam0 = {x:0, y:0, z:0, zoom:0, zAlvo:0, entrada:0};
    function enquadra(dt){ tremor.t += dt; tremor.f *= Math.exp(-dt * 4.2); const f = tremor.f, a = tremor.t, T = el.t; cam0.zoom += (cam0.zAlvo - cam0.zoom) * Math.min(1, dt * 3.4); const e = cam0.entrada > 0 ? liso(cam0.entrada) : 0; if (cam0.entrada > 0) cam0.entrada = Math.max(0, cam0.entrada - dt / cam0.durE);
      cam.position.set(CAM.pos[0] + Math.sin(T * .19) * .22 * (1 - e) + Math.sin(a * 61) * f * .16 + e * (cam0.ladoE || 2.6), CAM.pos[1] + Math.sin(T * .27) * .05 + Math.sin(a * 53 + 1) * f * .13 - e * .9, CAM.pos[2] - cam0.zoom * 1.0 - e * 5.2);
      cam.up.set(Math.sin(a * 37) * f * .012 + e * .06, 1, 0); cam.lookAt(alvoCam.x + Math.sin(T * .19) * .1, alvoCam.y + e * 1.5 + Math.sin(a * 47) * f * .06, alvoCam.z); }
    function desenha(){
      if (!rtC || !el.carregado) return; cam.updateMatrixWorld(); r.info.reset();
      if (sombra && el.prof){ const d = eu.solDir.value, q = eu.nucPos.value, s = P.esc; sCam.position.set(q.x + d.x * 7 * s, q.y + d.y * 7 * s, q.z + d.z * 7 * s); sCam.up.set(0, 1, 0); sCam.lookAt(q); sCam.updateMatrixWorld(); sCam.updateProjectionMatrix(); eu.sombraM.value.multiplyMatrices(sCam.projectionMatrix, sCam.matrixWorldInverse);
        eu.tS.value = null; const m = el.malha.material, outros = cena.children.filter(o => o !== el.grupo && o.visible), filhos = el.grupo.children.filter(o => o !== el.malha && o.visible); outros.forEach(o => { o.visible = false; }); filhos.forEach(o => { o.visible = false; }); el.malha.material = el.prof; r.setRenderTarget(rtS); r.render(cena, sCam); el.malha.material = m; outros.forEach(o => { o.visible = true; }); filhos.forEach(o => { o.visible = true; }); eu.tS.value = rtS.depthTexture; }
      r.setRenderTarget(rtC); r.render(cena, cam);
      const w = LADO.w, h = LADO.h; mClaro.uniforms.tC.value = rtC.texture; mClaro.uniforms.px.value.set(1 / w, 1 / h); pinta(mClaro, niveis[0][0]);
      for (let i = 1; i < niveis.length; i++){ const a = niveis[i - 1][0]; mDesce.uniforms.tC.value = a.texture; mDesce.uniforms.px.value.set(1 / a.width, 1 / a.height); pinta(mDesce, niveis[i][0]); }
      let ult = niveis[niveis.length - 1][0]; for (let i = niveis.length - 2; i >= 0; i--){ mSobe.uniforms.tC.value = ult.texture; mSobe.uniforms.tB.value = niveis[i][0].texture; mSobe.uniforms.px.value.set(.5 / ult.width, .5 / ult.height); pinta(mSobe, niveis[i][1]); ult = niveis[i][1]; }
      uF.tC.value = rtC.texture; uF.tB.value = ult.texture; uF.px.value.set(1 / w, 1 / h); pinta(mFim, null);
    }
    /* ---------- laço ---------- */
    const est = {alvo:null, furia:false}; let quadroId = 0, antes = 0, viva = true, somaT = 0, somaN = 0, ritmo = 1, proxRaio = 3, pausado = false, vez = 0, fora = false;
    function simula(dt){
      dt *= ritmo; let q = Math.min(dt, .4); while (q > 1e-4){ const h = Math.min(q, .045); el.atualizar(h, est); q -= h; }
      U.choque.value.z += dt; uF.clarao.value *= Math.exp(-dt * 5); uF.aber.value *= Math.exp(-dt * 6); U.raio.value *= Math.exp(-dt * 7); if (A.raios && (proxRaio -= dt) < 0){ proxRaio = 2.5 + Math.random() * 6 / (1 + eu.fase.value); U.raio.value = .7 + Math.random() * .8; }
      if (el.batida){ el.batida = 0; const f = el.tipo === 'especial' || el.rugido ? 1 : .62; el.rugido = 0; tremor.f = Math.max(tremor.f, f); uF.clarao.value = Math.max(uF.clarao.value, f * .42); uF.aber.value = f; U.choque.value.set(U.choque.x || 0, -.6, 0, f * 1.5); }
      if (A.quadro) A.quadro(dt, U, el); enquadra(dt); }
    function laco(agora){ if (!viva) return; quadroId = requestAnimationFrame(laco); if (++vez % 30 === 0) fora = !cv.isConnected || !cv.getClientRects().length; if (pausado || fora || document.hidden){ antes = 0; return; } const dt = antes ? (agora - antes) / 1000 : .016; antes = agora; simula(dt); desenha();
      if (!op.fixa && dt < .5){ somaT += dt; somaN++; if (somaT > 1.2){ const m = somaT / somaN; somaT = somaN = 0; if (m > .0195 && quali > .5){ quali = Math.max(.5, quali * (m > .03 ? .78 : .9)); medidas(); } else if (m < .0172 && quali < (leve ? .8 : 1) && Math.random() < .3){ quali = Math.min(leve ? .8 : 1, quali * 1.06); medidas(); } } } }
    const perdeu = e => { e.preventDefault(); if (op.perdeu) op.perdeu(); }; cv.addEventListener('webglcontextlost', perdeu);
    const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), pl = new THREE.Plane(new V3(0, 0, 1), 0);
    /* ponto da tela (px do recipiente) → ponto no corpo: aproxima a frente da criatura por um cilindro */
    const noCorpo = (x, y) => { nd.set(x / box.W * 2 - 1, 1 - y / box.H * 2); cam.updateMatrixWorld(); ray.setFromCamera(nd, cam); const s = P.esc, cz = P.pos[2], a = ray.ray.origin, d = ray.ray.direction; const zf = cz + (E.frente || .42) * s; let k = (zf - a.z) / d.z, X = a.x + d.x * k; const af = lim(Math.abs(X - P.pos[0]) / (1.3 * s), 0, 1); k = (zf - af * af * .55 * s - a.z) / d.z; return new V3(a.x + d.x * k, a.y + d.y * k, a.z + d.z * k); };
    const palco = {canvas:cv, el, est, cam, uniformes:U, renderer:r, pronto:el.pronto.then(() => { palco.pre(); return palco; }),
      /* a caixa 3:2 da cena (x0, y0, w, h) dentro do recipiente W×H: o enquadramento é o da caixa, o canvas cobre tudo */
      layout(W, H, x0, y0, w, h){ box = {W, H, x0, y0, w, h}; cam.aspect = w / h; cam.setViewOffset(w, h, -x0, -y0, W, H); uF.razao.value = W / H; medidas(); },
      pre(){ if (!box || !rtC) return; try { r.compile(cena, cam); } catch (e){} },
      inicia(){ if (!quadroId) quadroId = requestAnimationFrame(laco); }, pausa(v){ pausado = v; },
      ritmo(v){ ritmo = v; }, simula, desenha, avanca(ms){ let q = ms / 1000; while (q > 0){ simula(Math.min(q, .033)); q -= .033; } desenha(); },
      atacar(tipo, ms, xz){ el.atacar(tipo, ms); U.choque.x = xz == null ? 0 : xz; }, reagir(x, y, forca, cor){ const p = noCorpo(x, y); el.reagir(p, forca, cor); tremor.f = Math.max(tremor.f, forca * .22); return p; }, noCorpo,
      noChao(x, y){ nd.set(x / box.W * 2 - 1, 1 - y / box.H * 2); cam.updateMatrixWorld(); ray.setFromCamera(nd, cam); const a = ray.ray.origin, d = ray.ray.direction, k = d.y < -.01 ? -a.y / d.y : 12; return new V3(a.x + d.x * k, 0, lim(a.z + d.z * k, -3, 6)); },
      projeta(v){ const q = v.clone().project(cam); return [(q.x * .5 + .5) * box.W, (.5 - q.y * .5) * box.H]; },
      zoom(v){ cam0.zAlvo = v; }, treme(f){ tremor.f = Math.max(tremor.f, f); }, clarao(f){ uF.clarao.value = Math.max(uF.clarao.value, f); },
      entrada(ms){ el.surgir(ms); cam0.entrada = 1; cam0.durE = ms / 1000; uF.clarao.value = 0; }, info:() => ({chamadas:r.info.render.calls, tri:r.info.render.triangles, w:LADO.w, h:LADO.h, hdr, quali}),
      dispor(){ if (!viva) return; viva = false; cancelAnimationFrame(quadroId); cv.removeEventListener('webglcontextlost', perdeu); el.dispor(); lixo.forEach(x => x.dispose && x.dispose()); if (rtC) rtC.dispose(); niveis.forEach(n => n.forEach(x => x.dispose())); cena.clear(); r.dispose(); try { r.forceContextLoss(); } catch (e){} cv.remove(); }};
    return palco;
  }
  return {criar, CAM};
})();
