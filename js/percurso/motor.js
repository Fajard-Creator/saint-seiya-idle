function createSolo(startCid, level){
  const T = THREE;
  const view = $('soloView'), fxLayer = $('soloFx');
  const LC = h => new T.Color(h).convertSRGBToLinear();
  const dyn = criarResolucaoDinamica(); /* resolução dinâmica: mantém ≥ 60 fps */
  const g = {level, t:0, time:0, kills:0, bosses:0, gold:0, mat:0, items:[], xp:{}, used:[startCid], auto:true, quality:'Auto',
    hitStop:0, shake:0, slowT:0, groups:0, nextSpawn:22, boss:null, raf:0, fpsN:0, fpsT:0, hudT:0, over:false, swapCd:0,
    dist:0, camZoom:1, camZoomT:1, holdAtk:false, resTxt:'', activeEnd:startCid};
  const LV = 8 + level * 10;
  const EHP = (800 + LV * 165) * .5, EATK = (85 + LV * 17) * .32, EDEF = 28 + LV * 4.5;
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), vIn = new T.Vector3(), vMove = new T.Vector3(), vFwd = new T.Vector3();

  /* ---------- renderizador (1080p alvo, 60 fps) ---------- */
  const renderer = new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .86;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  view.innerHTML = ''; view.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(46, 16 / 9, .1, 420);
  let VW = 1, VH = 1, composer = null, finalPass = null;
  function applySize(){
    VW = view.clientWidth || innerWidth; VH = view.clientHeight || innerHeight;
    let pr = g.quality === 'Auto' ? dyn.pr : g.quality === '720p' ? 720 / VH : g.quality === '1080p' ? 1080 / VH : Math.min(devicePixelRatio || 1, 2);
    pr = Math.max(DESEMPENHO.prMin, Math.min(pr, 2.5));
    renderer.setPixelRatio(pr); renderer.setSize(VW, VH);
    if (composer){ composer.setPixelRatio(pr); composer.setSize(VW, VH); }
    camera.aspect = VW / VH; camera.updateProjectionMatrix();
    g.resTxt = `${Math.round(VW * pr)}×${Math.round(VH * pr)}`;
  }
  applySize();
  addEventListener('resize', applySize);
  /* pós-processamento: bloom, tone mapping ACES, saturação, vinheta e escurecimento do especial */
  try {
    if (T.EffectComposer && T.UnrealBloomPass && T.RenderPass && T.ShaderPass){
      const gl2 = renderer.capabilities.isWebGL2, hf = gl2 && renderer.extensions.get('EXT_color_buffer_float');
      const RTC = gl2 && T.WebGLMultisampleRenderTarget ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget;
      const rt = new RTC(Math.round(VW * renderer.getPixelRatio()), Math.round(VH * renderer.getPixelRatio()), {type:hf ? T.HalfFloatType : T.UnsignedByteType, format:T.RGBAFormat});
      if (rt.samples !== undefined) rt.samples = DESEMPENHO.msaa;
      composer = new T.EffectComposer(renderer, rt);
      composer.addPass(new T.RenderPass(scene, camera));
      composer.addPass(new T.UnrealBloomPass(new T.Vector2(VW, VH), .7, .45, 1.05));
      finalPass = new T.ShaderPass({uniforms:{tDiffuse:{value:null}, exposure:{value:.86}, dark:{value:0}, vig:{value:.3}},
        vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:`uniform sampler2D tDiffuse; uniform float exposure; uniform float dark; uniform float vig; varying vec2 vUv;
          vec3 fitRRT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
          vec3 aces(vec3 c){ mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
            mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
            return clamp(O * fitRRT(I * c), 0.0, 1.0); }
          vec3 toSRGB(vec3 c){ return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
          void main(){
            vec3 c = texture2D(tDiffuse, vUv).rgb * exposure / 0.6;
            float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c = mix(c, vec3(l) * vec3(0.32, 0.22, 0.7) + max(c - 1.0, 0.0) * 0.8, dark * 0.85);
            c = aces(c);
            float gr = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(gr), c, 1.1);
            vec2 q = vUv - 0.5; c *= 1.0 - (vig + dark * 0.35) * dot(q, q) * 2.4;
            gl_FragColor = vec4(toSRGB(clamp(c, 0.0, 1.0)), 1.0); }`});
      composer.addPass(finalPass);
      renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding;
      composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(VW, VH);
    }
  } catch (e){ console.warn('pós-processamento indisponível:', e.message); composer = null; finalPass = null; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputEncoding = T.sRGBEncoding; }

  /* ---------- texturas geradas ---------- */
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const TEX = [];
  function ctex(w, h, draw, srgb, rep){
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = aniso;
    if (rep){ t.wrapS = t.wrapT = T.RepeatWrapping; }
    TEX.push(t); return t;
  }
  const rnd = seeded(level * 977 + 13);
  const glowTex = ctex(128, 128, x => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.22, 'rgba(255,255,255,.75)'); gr.addColorStop(.55, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); });
  const slashTex = ctex(256, 64, (x, w, h) => {
    const a = x.createLinearGradient(0, 0, w, 0); a.addColorStop(0, 'rgba(255,255,255,0)'); a.addColorStop(.65, 'rgba(255,255,255,.5)'); a.addColorStop(.96, 'rgba(255,255,255,1)'); a.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = a; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in';
    const b = x.createLinearGradient(0, 0, 0, h); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(.6, 'rgba(0,0,0,1)'); b.addColorStop(.82, 'rgba(0,0,0,.55)'); b.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = b; x.fillRect(0, 0, w, h); });
  const pillarTex = ctex(64, 128, (x, w, h) => {
    const a = x.createLinearGradient(0, h, 0, 0); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.5, 'rgba(255,255,255,.45)'); a.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 10; i++){ x.fillStyle = `rgba(0,0,0,${.2 + rnd() * .4})`; x.fillRect(rnd() * w, 0, 2 + rnd() * 5, h); } });
  const roadTex = ctex(512, 512, (x, w, h) => {
    x.fillStyle = '#5e5242'; x.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++){
      const y = row * 64; let xx = -rnd() * 90;
      while (xx < w){ const rw = 70 + rnd() * 90, v = 145 + (rnd() * 45 | 0);
        for (const off of [0, -w]){ x.fillStyle = `rgb(${v + 20},${v + 9},${v - 16})`; x.fillRect(xx + off + 3, y + 3, rw - 6, 58);
          x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(xx + off + 3, y + 3, rw - 6, 4); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(xx + off + 3, y + 55, rw - 6, 6); }
        xx += rw; }
    }
    for (let i = 0; i < 5000; i++){ x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * .08})`; x.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }, true, true);
  const groundTex = ctex(256, 256, (x, w, h) => {
    x.fillStyle = '#9c8b62'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++){ const r = 6 + rnd() * 26; x.fillStyle = rnd() < .5 ? `rgba(98,112,58,${.1 + rnd() * .2})` : `rgba(180,160,120,${.1 + rnd() * .2})`;
      for (const ox of [0, -w, w]) for (const oy of [0, -h, h]){ x.beginPath(); x.arc(((i * 53) % w) + ox + rnd() * 10, ((i * 97) % h) + oy, r, 0, 7); x.fill(); } }
    for (let i = 0; i < 4000; i++){ x.fillStyle = `rgba(${rnd() < .5 ? '40,30,10' : '230,220,190'},${rnd() * .12})`; x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  }, true, true);
  const skyTex = ctex(4, 512, (x, w, h) => { const a = x.createLinearGradient(0, 0, 0, h);
    a.addColorStop(0, '#22346a'); a.addColorStop(.38, '#5f78b0'); a.addColorStop(.62, '#e7b088'); a.addColorStop(.72, '#f3c99a'); a.addColorStop(1, '#c8a57d');
    x.fillStyle = a; x.fillRect(0, 0, w, h); }, true);
  scene.background = skyTex;
  const runeTex = ctex(512, 512, (x, w) => { const c = w / 2; x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 6;
    [244, 204, 124].forEach(r => { x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); });
    x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 7; i++){ const a = i * Math.PI * 4 / 7 - Math.PI / 2, px = c + Math.cos(a) * 198, py = c + Math.sin(a) * 198; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke();
    x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const L = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'; for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2; x.save(); x.translate(c + Math.cos(a) * 224, c + Math.sin(a) * 224); x.rotate(a + Math.PI / 2); x.fillText(L[i], 0, 0); x.restore(); }
    for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(c + Math.cos(a) * 124, c + Math.sin(a) * 124); x.lineTo(c + Math.cos(a) * 204, c + Math.sin(a) * 204); x.stroke(); }
  });
  const capeAlpha = ctex(64, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#000';
    x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 8; i++) x.lineTo(i / 8 * w, h - (i % 2 ? 26 + rnd() * 26 : 4 + rnd() * 8)); x.lineTo(w, h); x.fill();
    for (let i = 0; i < 6; i++){ x.beginPath(); x.arc(rnd() * w, h * (.6 + rnd() * .3), 2 + rnd() * 3, 0, 7); x.fill(); } });
  /* manto do Hades: cor com friso dourado + sigilo do Submundo que brilha (emissivo) */
  const capeMap = ctex(256, 512, (x, w, h) => { x.fillStyle = '#2a2140'; x.fillRect(0, 0, w, h);
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,20,110,.55)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = '#c9963a'; x.fillRect(0, 0, 10, h); x.fillRect(w - 10, 0, 10, h); x.fillRect(0, 0, w, 8);
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 6; for (let i = 1; i < 5; i++){ x.beginPath(); x.moveTo(i * w / 5, 0); x.lineTo(i * w / 5 + (i - 2.5) * 14, h); x.stroke(); } }, true);
  const capeSig = ctex(256, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.translate(w, 0); x.scale(-1, 1); /* espelhado: o manto é visto pelo verso */ const cx = w / 2, cy = h * .36;
    x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, 78, 0, 7); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.arc(cx, cy, 64, 0, 7); x.stroke();
    x.lineWidth = 6; x.beginPath(); x.moveTo(cx, cy + 62); x.lineTo(cx, cy - 30); x.stroke();
    x.beginPath(); x.moveTo(cx - 26, cy - 58); x.quadraticCurveTo(cx - 30, cy - 18, cx, cy - 24); x.quadraticCurveTo(cx + 30, cy - 18, cx + 26, cy - 58); x.stroke();
    x.beginPath(); x.moveTo(cx - 30, cy + 22); x.lineTo(cx + 30, cy + 22); x.stroke();
    x.font = 'bold 22px Georgia, serif'; x.textAlign = 'center'; const L = 'ΑΔΗΣ'; for (let i = 0; i < 4; i++){ const a = -Math.PI / 2 + (i - 1.5) * .42; x.fillText(L[i], cx + Math.cos(a + Math.PI) * 0 + Math.cos(a) * 100, cy + Math.sin(a) * 100 + 8); }
    x.lineWidth = 3; for (let i = 0; i < 3; i++){ x.beginPath(); x.moveTo(14, h - 70 - i * 16); x.lineTo(w - 14, h - 70 - i * 16); x.stroke(); } }, true);
  scene.fog = new T.Fog(LC('#e2b993'), 28, 165);

  /* ---------- luz e reflexos do metal ---------- */
  const pm = new T.PMREMGenerator(renderer);
  const envScene = new T.Scene(), envGeo = new T.SphereGeometry(10, 32, 16), cols = [], pa = envGeo.attributes.position;
  const cTop = new T.Color('#6f8fd0'), cHor = new T.Color('#fff0d4'), cLow = new T.Color('#5e4a36');
  for (let i = 0; i < pa.count; i++){ const yy = pa.getY(i) / 10; const c = yy > 0 ? cHor.clone().lerp(cTop, Math.min(1, yy * 1.6)) : cLow; cols.push(c.r, c.g, c.b); }
  envGeo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  envScene.add(new T.Mesh(envGeo, new T.MeshBasicMaterial({vertexColors:true, side:T.BackSide})));
  const sunBlob = new T.Mesh(new T.SphereGeometry(1.4, 16, 8), new T.MeshBasicMaterial({color:new T.Color(7, 6, 4.5)})); sunBlob.position.set(-5, 6, 7); envScene.add(sunBlob);
  scene.environment = pm.fromScene(envScene, .03).texture;
  pm.dispose(); envGeo.dispose();
  scene.add(new T.HemisphereLight(LC('#bcd0ff'), LC('#6b5636'), .42));
  const sun = new T.DirectionalLight(LC('#ffd8a6'), 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(DESEMPENHO.sombra, DESEMPENHO.sombra);
  Object.assign(sun.shadow.camera, {left:-17, right:17, top:17, bottom:-17, near:1, far:90}); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  const SUN_OFF = new T.Vector3(-13, 27, -9);
  const rim = new T.PointLight(LC('#ffb070'), 1.4, 16, 2); scene.add(rim);

  /* ---------- helpers ---------- */
  const GEOS = {}; const geo = (k, f) => GEOS[k] || (GEOS[k] = f());
  const WORLD_MATS = [];
  const mat = (hex, o, list) => { const m = new T.MeshStandardMaterial(Object.assign({color:LC(hex), roughness:.65, metalness:0}, o || {})); (list || WORLD_MATS).push(m); return m; };
  function mesh(gm, m, x, y, z, parent, shadow = true){ const o = new T.Mesh(gm, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = shadow; o.receiveShadow = shadow; if (parent) parent.add(o); return o; }
  /* imagens de efeito geradas (Astra) e embutidas no jogo; sem elas, ficam os efeitos procedurais */
  const texAsset = k => { const url = typeof ASSETS_IMG === 'object' && ASSETS_IMG[k]; if (!url) return null;
    const t = new T.TextureLoader().load(url); t.encoding = T.sRGBEncoding; t.anisotropy = aniso; return t; };
  const seloTex = texAsset('vfx/hades-selo-julgamento'), impactoTex = texAsset('vfx/hades-impacto'), corteTex = texAsset('vfx/hades-corte');
  const ehHades = () => !!(H.c && H.c.art === 'hades');
  const addMat = (hex, op = 1, map) => new T.MeshBasicMaterial({color:new T.Color(hex), map:map || null, transparent:true, opacity:op, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide});
  const glowSprite = (hex, size, op = 1) => { const s = new T.Sprite(new T.SpriteMaterial({map:glowTex, color:new T.Color(hex), blending:T.AdditiveBlending, depthWrite:false, transparent:true, opacity:op, fog:false})); s.scale.set(size, size, 1); return s; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerpAng = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
  const flatDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  /* ---------- cenário: estrada de pedra entre colunatas ---------- */
  const TILE = 32;
  groundTex.repeat.set(200 / 8, TILE * 7 / 8); roadTex.repeat.set(2, TILE * 7 / 4);
  const ground = mesh(new T.PlaneGeometry(200, TILE * 7), new T.MeshStandardMaterial({map:groundTex, roughness:.95, color:LC('#c9b48c'), envMapIntensity:.5}), 0, 0, 0, scene, false);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const road = mesh(new T.PlaneGeometry(8, TILE * 7), new T.MeshStandardMaterial({map:roadTex, roughness:.82, color:LC('#c4b292'), envMapIntensity:.5}), 0, .02, 0, scene, false);
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
  const stoneM = mat('#d6c9b2', {roughness:.78, envMapIntensity:.6});
  const curbs = [-1, 1].map(s => mesh(new T.BoxGeometry(.5, .28, TILE * 7), stoneM, s * 4.25, .14, 0, scene));
  const COLS = 16, SPACING = 7, nInst = COLS * 2;
  const shaftG = new T.CylinderGeometry(.42, .5, 1, 18, 1); shaftG.translate(0, .5, 0);
  const shafts = new T.InstancedMesh(shaftG, stoneM, nInst), caps = new T.InstancedMesh(new T.BoxGeometry(1.3, .32, 1.3), stoneM, nInst), bases = new T.InstancedMesh(new T.BoxGeometry(1.25, .3, 1.25), stoneM, nInst);
  const lintels = new T.InstancedMesh(new T.BoxGeometry(1.1, .5, SPACING + .2), stoneM, nInst);
  [shafts, caps, bases, lintels].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const colZ = [], dmy = new T.Object3D();
  for (let j = 0; j < COLS; j++) colZ.push(-12 + j * SPACING);
  const hash = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
  function placeCol(j){
    for (const side of [-1, 1]){
      const i = j * 2 + (side > 0 ? 1 : 0), h = hash(colZ[j] * .37 + side * 7.1), broken = h > .7, hgt = broken ? 1.1 + (h - .7) * 9 : 5.8, x = side * 6.3, z = colZ[j];
      dmy.position.set(x, .3, z); dmy.rotation.set(0, h * 3, broken ? (h - .85) * .25 : 0); dmy.scale.set(1, hgt, 1); dmy.updateMatrix(); shafts.setMatrixAt(i, dmy.matrix);
      dmy.rotation.set(0, 0, 0); dmy.scale.set(1, 1, 1); dmy.position.set(x, .15, z); dmy.updateMatrix(); bases.setMatrixAt(i, dmy.matrix);
      dmy.position.set(x, broken ? -9 : hgt + .46, z); dmy.updateMatrix(); caps.setMatrixAt(i, dmy.matrix);
      const nextBroken = hash((z + SPACING) * .37 + side * 7.1) > .7;
      dmy.position.set(x, broken || nextBroken ? -9 : hgt + .87, z + SPACING / 2); dmy.updateMatrix(); lintels.setMatrixAt(i, dmy.matrix);
    }
    shafts.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = bases.instanceMatrix.needsUpdate = lintels.instanceMatrix.needsUpdate = true;
  }
  for (let j = 0; j < COLS; j++) placeCol(j);
  const ROCKS = 26, rocks = new T.InstancedMesh(new T.DodecahedronGeometry(.5, 0), mat('#b8ab92', {roughness:.9, flatShading:true}), ROCKS);
  rocks.castShadow = rocks.receiveShadow = true; rocks.frustumCulled = false; scene.add(rocks);
  const rockZ = []; for (let i = 0; i < ROCKS; i++) rockZ.push(-10 + i * 4.3);
  function placeRock(i){ const h = hash(rockZ[i] * 1.31), side = h > .5 ? 1 : -1, s = .35 + hash(rockZ[i] * 2.7) * 1.1;
    dmy.position.set(side * (4.9 + hash(rockZ[i] * 5.3) * 5.5), s * .25, rockZ[i]); dmy.rotation.set(h * 6, h * 9, h * 3); dmy.scale.set(s, s * .7, s); dmy.updateMatrix(); rocks.setMatrixAt(i, dmy.matrix); rocks.instanceMatrix.needsUpdate = true; }
  for (let i = 0; i < ROCKS; i++) placeRock(i);
  const bronzeW = mat('#b98042', {metalness:.85, roughness:.35});
  const braziers = [];
  for (let i = 0; i < 6; i++){
    const gb = new T.Group(); scene.add(gb);
    mesh(geo('brStem', () => new T.CylinderGeometry(.06, .12, 1.1, 8)), bronzeW, 0, .55, 0, gb);
    mesh(geo('brBowl', () => new T.CylinderGeometry(.42, .2, .32, 14)), bronzeW, 0, 1.2, 0, gb);
    const f1 = glowSprite('#ff7a1a', 1.4, .75), f2 = glowSprite('#ffd27a', .8, .8); f1.position.y = 1.65; f2.position.y = 1.55; gb.add(f1, f2);
    gb.userData = {z:8 + i * 21, side:i % 2 ? 1 : -1, f1, f2, ph:i * 1.7};
    gb.position.set(gb.userData.side * 4.95, 0, gb.userData.z); braziers.push(gb);
  }
  const bg = new T.Group(); scene.add(bg);
  const mtnM = mat('#7c7392', {roughness:1, flatShading:true});
  for (let i = 0; i < 16; i++){ const r = 14 + rnd() * 24, h = 10 + rnd() * 24, side = i % 2 ? 1 : -1;
    const m = mesh(new T.ConeGeometry(r, h, 6 + (rnd() * 3 | 0)), mtnM, side * (30 + rnd() * 70), h / 2 - 2, 95 + rnd() * 70, bg, false); m.rotation.y = rnd() * 3; }
  const temple = new T.Group(); temple.position.set(0, 0, 150); bg.add(temple);
  mesh(new T.CylinderGeometry(26, 34, 14, 7), mtnM, 0, 4, 0, temple, false);
  const tM = mat('#f2e7d2', {roughness:.8});
  mesh(new T.BoxGeometry(16, 1, 9), tM, 0, 11.5, 0, temple, false);
  const tColG = new T.CylinderGeometry(.45, .5, 6, 10);
  for (let i = 0; i < 8; i++){ mesh(tColG, tM, -7 + i * 2, 15, -3.5, temple, false); mesh(tColG, tM, -7 + i * 2, 15, 3.5, temple, false); }
  mesh(new T.BoxGeometry(17, 1, 10), tM, 0, 18.5, 0, temple, false);
  const roof = mesh(new T.CylinderGeometry(0, 9.5, 3, 4, 1), tM, 0, 20.5, 0, temple, false); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .62);
  const sunSpr = glowSprite('#ffd9a0', 70, .9); sunSpr.position.set(-40, 34, 220); bg.add(sunSpr);
  const EMB_N = 160, embP = new Float32Array(EMB_N * 3), embGeo = new T.BufferGeometry();
  for (let i = 0; i < EMB_N; i++){ embP[i * 3] = (rnd() - .5) * 22; embP[i * 3 + 1] = rnd() * 7; embP[i * 3 + 2] = -10 + rnd() * 42; }
  embGeo.setAttribute('position', new T.BufferAttribute(embP, 3));
  const embers = new T.Points(embGeo, new T.PointsMaterial({color:new T.Color('#ffb060'), size:.12, map:glowTex, transparent:true, opacity:.8, blending:T.AdditiveBlending, depthWrite:false}));
  embers.frustumCulled = false; scene.add(embers);
  function updWorld(dt, z){
    const base = Math.floor(z / TILE) * TILE + TILE * 2.5;
    ground.position.z = road.position.z = base; curbs.forEach(c => c.position.z = base);
    for (let j = 0; j < COLS; j++) if (z - colZ[j] > 16){ colZ[j] += COLS * SPACING; placeCol(j); }
    for (let i = 0; i < ROCKS; i++) if (z - rockZ[i] > 16){ rockZ[i] += ROCKS * 4.3; placeRock(i); }
    braziers.forEach(b => { const u = b.userData; if (z - u.z > 16){ u.z += 6 * 21; b.position.z = u.z; }
      const f = 1 + Math.sin(g.t * 13 + u.ph) * .12 + Math.sin(g.t * 23 + u.ph) * .06; u.f1.scale.set(1.4 * f, 1.7 * f, 1); u.f2.scale.set(.8 / f, 1.1 * f, 1); });
    bg.position.z = z;
    for (let i = 0; i < EMB_N; i++){ embP[i * 3 + 1] += dt * (.4 + (i % 7) * .08); embP[i * 3] += Math.sin(g.t + i) * dt * .2;
      if (embP[i * 3 + 1] > 7) embP[i * 3 + 1] = 0; if (embP[i * 3 + 2] < z - 10) embP[i * 3 + 2] += 42; }
    embGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- efeitos ---------- */
  const FX = [];
  function disposeTree(o){ o.traverse(x => { if (x.material) [].concat(x.material).forEach(m => m.dispose()); if (x.geometry && x.userData.ownGeo) x.geometry.dispose(); }); }
  function addFx(obj, dur, upd){ scene.add(obj); FX.push({obj, t:0, dur, upd}); return obj; }
  function updFx(dt){ for (let i = FX.length - 1; i >= 0; i--){ const f = FX[i]; f.t += dt; f.upd(Math.min(1, f.t / f.dur), dt); if (f.t >= f.dur){ scene.remove(f.obj); disposeTree(f.obj); FX.splice(i, 1); } } }
  function arcGeo(r0, r1, a0, a1, seg){
    const p = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++){ const t = i / seg, a = a0 + (a1 - a0) * t, c = Math.cos(a), s = Math.sin(a);
      p.push(c * r0, s * r0, 0, c * r1, s * r1, 0); uv.push(t, 0, t, 1);
      if (i < seg){ const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.Float32BufferAttribute(p, 3)); gm.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gm.setIndex(idx); return gm;
  }
  function fxSlash(pos, yaw, tilt, hex, r = 1.9, arc = 2.3, dur = .24, y = 1.1){
    const grp = new T.Group(); grp.position.set(pos.x, y, pos.z); grp.rotation.y = yaw - Math.PI / 2;
    const key = 'arc' + r.toFixed(1) + '_' + arc.toFixed(2), corte = corteTex && ehHades(); /* Hades: rastro pintado (Fio do Eclipse) */
    const m = new T.Mesh(geo(key, () => arcGeo(r * .42, r, -arc / 2, arc / 2, 28)), corte ? addMat('#ffffff', 1, corteTex) : addMat(hex, 1, slashTex));
    const w = new T.Mesh(geo(key + 'w', () => arcGeo(r * .82, r * 1.02, -arc / 2, arc / 2, 28)), addMat('#ffffff', .9, slashTex));
    m.rotation.x = w.rotation.x = -Math.PI / 2 + tilt; grp.add(m, w);
    addFx(grp, dur, k => { const o = k < .35 ? 1 : 1 - (k - .35) / .65; m.material.opacity = o; w.material.opacity = o * .9; grp.scale.setScalar(.82 + k * .32); m.rotation.z = w.rotation.z = (k - .3) * .5; });
  }
  const ringG = () => geo('ring', () => new T.RingGeometry(.8, 1, 72)), discG = () => geo('disc', () => new T.CircleGeometry(1, 48));
  const arrowG = () => geo('arrowS', () => new T.CylinderGeometry(.018, .018, .9, 5));
  function fxRing(pos, hex, r0, r1, dur, y = .07){
    const m = new T.Mesh(ringG(), addMat(hex, 1)); m.rotation.x = -Math.PI / 2; m.position.set(pos.x, y, pos.z);
    addFx(m, dur, k => { const r = r0 + (r1 - r0) * (1 - Math.pow(1 - k, 3)); m.scale.set(r, r, r); m.material.opacity = 1 - k; });
  }
  function fxDisc(pos, hex, r, dur, op = .35){
    const grp = new T.Group(); grp.position.set(pos.x, .06, pos.z);
    const d = new T.Mesh(discG(), new T.MeshBasicMaterial({color:new T.Color(hex), transparent:true, opacity:op * .5, depthWrite:false}));
    const fill = new T.Mesh(discG(), new T.MeshBasicMaterial({color:new T.Color(hex), transparent:true, opacity:op, depthWrite:false}));
    const edge = new T.Mesh(ringG(), addMat(hex, .9)); [d, fill, edge].forEach(x => { x.rotation.x = -Math.PI / 2; grp.add(x); }); fill.position.y = .01; edge.position.y = .02;
    d.scale.setScalar(r); edge.scale.setScalar(r);
    addFx(grp, dur, k => { fill.scale.setScalar(Math.max(.001, r * k)); edge.material.opacity = .5 + Math.sin(k * 30) * .4; });
  }
  function fxBurst(pos, hex, n = 24, spd = 6, size = .35, dur = .6, grav = -7, up = .4, y){
    const gm = new T.BufferGeometry(), p = new Float32Array(n * 3), v = new Float32Array(n * 3), py = y != null ? y : (pos.y || 1);
    for (let i = 0; i < n; i++){ const a = Math.random() * 6.283, b = Math.random() * 2 - 1 + up, s = spd * (.35 + Math.random() * .65), q = Math.sqrt(Math.max(0, 1 - Math.min(1, b * b)));
      p[i * 3] = pos.x; p[i * 3 + 1] = py; p[i * 3 + 2] = pos.z; v[i * 3] = Math.cos(a) * q * s; v[i * 3 + 1] = b * s; v[i * 3 + 2] = Math.sin(a) * q * s; }
    gm.setAttribute('position', new T.BufferAttribute(p, 3));
    const pts = new T.Points(gm, new T.PointsMaterial({color:new T.Color(hex), size, map:glowTex, transparent:true, blending:T.AdditiveBlending, depthWrite:false}));
    pts.userData.ownGeo = true; pts.frustumCulled = false;
    addFx(pts, dur, (k, dt) => { for (let i = 0; i < n; i++){ v[i * 3 + 1] += grav * dt; p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] = Math.max(.05, p[i * 3 + 1] + v[i * 3 + 1] * dt); p[i * 3 + 2] += v[i * 3 + 2] * dt; v[i * 3] *= .97; v[i * 3 + 2] *= .97; }
      gm.attributes.position.needsUpdate = true; pts.material.opacity = 1 - k * k; pts.material.size = size * (1 - k * .6); });
  }
  function fxPillar(pos, hex, r, h, dur){
    const m = new T.Mesh(geo('pillar', () => { const c = new T.CylinderGeometry(1, 1, 1, 36, 1, true); c.translate(0, .5, 0); return c; }), addMat(hex, 1, pillarTex));
    m.position.set(pos.x, 0, pos.z);
    addFx(m, dur, k => { const s = r * (.35 + k * .85); m.scale.set(s, h * Math.min(1, k / .18), s); m.material.opacity = k < .25 ? 1 : 1 - (k - .25) / .75; m.rotation.y += .12; });
  }
  function fxGlow(pos, hex, size, dur, y){
    const s = glowSprite(hex, size); s.position.set(pos.x, y != null ? y : pos.y, pos.z);
    addFx(s, dur, k => { s.material.opacity = 1 - k; s.scale.setScalar(size * (1 + k * .6)); });
  }
  /* imagem residual do herói (rastro em esquivas, investidas e teleportes) */
  function fxGhost(hex, dur = .3, op = .5){
    if (!H.m) return;
    H.m.root.updateMatrixWorld(true);
    const gh = new T.Group(), gm = addMat(hex, op);
    H.m.root.traverse(o => { if (o.isMesh && o.visible && !o.userData.noGhost && !o.material.transparent){ const mm = new T.Mesh(o.geometry, gm); o.matrixWorld.decompose(mm.position, mm.quaternion, mm.scale); gh.add(mm); } });
    addFx(gh, dur, k => { gm.opacity = op * (1 - k); });
  }
  /* jato direcional de partículas (Fogo de Cérbero) */
  function fxJet(yaw, hex, n = 46){
    const gm = new T.BufferGeometry(), p = new Float32Array(n * 3), v = new Float32Array(n * 3), dx = Math.sin(yaw), dz = Math.cos(yaw), del = new Float32Array(n);
    for (let i = 0; i < n; i++){ p[i * 3] = H.pos.x + dx * .7; p[i * 3 + 1] = 1.2; p[i * 3 + 2] = H.pos.z + dz * .7; const s = 9 + Math.random() * 7, sp = (Math.random() - .5) * .35;
      v[i * 3] = (dx + dz * sp) * s; v[i * 3 + 1] = (Math.random() - .3) * 2.5; v[i * 3 + 2] = (dz - dx * sp) * s; del[i] = i / n * .22; }
    gm.setAttribute('position', new T.BufferAttribute(p, 3));
    const pts = new T.Points(gm, new T.PointsMaterial({color:new T.Color(hex), size:.55, map:glowTex, transparent:true, blending:T.AdditiveBlending, depthWrite:false}));
    pts.userData.ownGeo = true; pts.frustumCulled = false;
    addFx(pts, .7, (k, dt) => { const t = k * .7;
      for (let i = 0; i < n; i++){ if (t < del[i]) continue; p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += (v[i * 3 + 1] + 1.5) * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt; v[i * 3] *= .94; v[i * 3 + 2] *= .94; }
      gm.attributes.position.needsUpdate = true; pts.material.opacity = 1 - k * k; pts.material.size = .55 + k * .5; });
  }
  /* corrente do Estige ligando o herói ao inimigo */
  function chainFx(e){
    const grp = new T.Group(), n = 16, links = [], lm = addMat('#66D6C2', 1);
    for (let i = 0; i < n; i++){ const l = new T.Mesh(geo('link', () => new T.TorusGeometry(.075, .02, 6, 12)), lm); l.rotation.order = 'YXZ'; grp.add(l); links.push(l); }
    const tip = glowSprite('#dce5ea', 1); grp.add(tip);
    const by = e.d.boss ? 2.4 : e.d.fly ? 1.6 : 1.1;
    addFx(grp, .65, k => { const ext = Math.min(1, k / .28), ax = H.pos.x, ay = 1.25 + H.y, az = H.pos.z, bx = e.pos.x, bz = e.pos.z, yaw = Math.atan2(bx - ax, bz - az);
      for (let i = 0; i < n; i++){ const t = i / (n - 1) * ext, l = links[i]; l.position.set(ax + (bx - ax) * t, ay + (by - ay) * t + Math.sin(t * Math.PI) * .35 * (1 - k), az + (bz - az) * t); l.rotation.set(i % 2 ? Math.PI / 2 : 0, yaw - Math.PI / 2, 0); }
      lm.opacity = k < .7 ? 1 : 1 - (k - .7) / .3; tip.position.copy(links[n - 1].position); tip.material.opacity = 1 - k; });
  }
  /* círculo de runas no chão (especial do Hades) */
  /* faísca de impacto da lâmina do Hades (imagem gerada) */
  function fxImpacto(pos, y, size){
    if (!impactoTex) return;
    const s = new T.Sprite(new T.SpriteMaterial({map:impactoTex, color:new T.Color('#ffffff'), blending:T.AdditiveBlending, depthWrite:false, transparent:true, fog:false, rotation:Math.random() * 6.283}));
    s.position.set(pos.x, y, pos.z);
    addFx(s, .2, k => { s.scale.setScalar(size * (.7 + k * .6)); s.material.opacity = k < .3 ? 1 : 1 - (k - .3) / .7; });
  }
  function runeFx(c, r, dur){
    const grp = new T.Group(); grp.position.set(c.x, .06, c.z);
    /* com o selo gerado: selo principal em cores próprias + cópia menor girando ao contrário */
    const m1 = new T.Mesh(discG(), seloTex ? addMat('#ffffff', 0, seloTex) : addMat('#c51f36', 0, runeTex)), m2 = new T.Mesh(discG(), seloTex ? addMat('#9fe8db', 0, seloTex) : addMat('#66D6C2', 0, runeTex));
    m1.rotation.x = m2.rotation.x = -Math.PI / 2; m1.scale.setScalar(r); m2.scale.setScalar(r * .55); m2.position.y = .02; grp.add(m1, m2);
    addFx(grp, dur, (k, dt) => { const o = k < .15 ? k / .15 : k > .8 ? (1 - k) / .2 : 1; m1.material.opacity = .9 * o; m2.material.opacity = .8 * o; m1.rotation.z += dt * 1.2; m2.rotation.z -= dt * 2; grp.scale.setScalar(.9 + k * .1); });
  }
  function soulsRise(c, n = 12){
    for (let i = 0; i < n; i++){ const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 6.5, s = glowSprite(i % 3 ? '#66D6C2' : '#dce5ea', .6 + Math.random() * .4, .95), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      s.position.set(x, .2, z); addFx(s, .7 + Math.random() * .5, k => { s.position.y = .2 + k * 5; s.position.x = x + Math.sin(k * 9 + i) * .25; s.material.opacity = k < .2 ? k / .2 : 1 - (k - .2) / .8; }); }
  }

  /* ---------- números de dano e barras (HTML sobre o canvas) ---------- */
  const DN = [];
  function dmgNum(p, yOff, val, cls){
    if (DN.length > 46){ DN[0].el.remove(); DN.shift(); }
    const el = document.createElement('div'); el.className = 'dn ' + (cls || ''); el.textContent = typeof val === 'number' ? fmt(val) : val; fxLayer.appendChild(el);
    DN.push({el, p:new T.Vector3(p.x + (Math.random() - .5) * .7, yOff, p.z), t:0, dur:cls === 'crit' ? 1.05 : .85});
  }
  function toScreen(p, out){ v3.copy(p).project(camera); out.x = (v3.x * .5 + .5) * VW; out.y = (-v3.y * .5 + .5) * VH; out.z = v3.z; return out; }
  const scr = {x:0, y:0, z:0};
  function updDN(dt){
    for (let i = DN.length - 1; i >= 0; i--){ const d = DN[i]; d.t += dt; const k = d.t / d.dur;
      v2.copy(d.p); v2.y += k * 1.3; toScreen(v2, scr);
      const sc = k < .12 ? .5 + k / .12 * .8 : 1.3 - Math.min(.35, (k - .12) * .5);
      d.el.style.transform = `translate(${scr.x}px,${scr.y}px) translate(-50%,-50%) scale(${sc})`; d.el.style.opacity = k < .7 ? 1 : Math.max(0, 1 - (k - .7) / .3);
      if (k >= 1 || scr.z > 1){ d.el.remove(); DN.splice(i, 1); } }
  }

  /* ---------- herói ---------- */
  /* Hades: obsidiana com friso dourado, runas violeta que brilham, manto rasgado, cabelo longo animado,
     Coroa das Sombras, bidente e almas orbitando */
  function buildHades(cid){
    const c = C(cid), mats = [];
    const M = (h, o) => mat(h, o, mats);
    const obs = M('#1e1a2c', {metalness:.92, roughness:.22, envMapIntensity:1.4});
    const gold = M('#d9a441', {metalness:.95, roughness:.24});
    const skin = M('#c4adc2', {roughness:.6});
    const hairM = M('#171124', {roughness:.42, metalness:.15, side:T.DoubleSide});
    const cloth = M('#17121f', {roughness:.85});
    const robe = M('#3e1a72', {roughness:.75, side:T.DoubleSide});
    const capeOut = M('#ffffff', {map:capeMap, roughness:.8, side:T.BackSide, alphaMap:capeAlpha, alphaTest:.5, emissive:LC('#a066ff'), emissiveMap:capeSig, emissiveIntensity:1.7});
    const capeIn = M('#4a1f8a', {roughness:.7, side:T.FrontSide, alphaMap:capeAlpha, alphaTest:.5, emissive:LC('#2a0c5a'), emissiveIntensity:.6});
    const rune = M('#2a1050', {emissive:LC('#a066ff'), emissiveIntensity:2.6, roughness:.4});
    const gem = M('#5a0a2a', {emissive:LC('#ff2a6a'), emissiveIntensity:2.8, roughness:.3});
    const eyeM = new T.MeshBasicMaterial({color:new T.Color(4, 2.6, 7)}); mats.push(eyeM);
    const root = new T.Group(), hip = new T.Group(); hip.position.y = 1.07; root.add(hip);
    const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .12, 0, 0); l.scale.set(.92, 1.1, .92); hip.add(l);
      mesh(geo('hThigh', () => new T.CylinderGeometry(.095, .08, .46, 12)), cloth, 0, -.23, 0, l);
      const fin = mesh(geo('hKneeFin', () => new T.ConeGeometry(.04, .2, 4)), obs, s * .07, -.4, .03, l); fin.scale.z = .3; fin.rotation.z = -s * .6;
      mesh(geo('hGreave', () => new T.CylinderGeometry(.09, .07, .44, 12)), obs, 0, -.68, .01, l);
      const kn = mesh(geo('hKnee', () => new T.ConeGeometry(.085, .24, 6)), obs, 0, -.46, .07, l); kn.rotation.x = Math.PI / 2 - .3;
      mesh(geo('hRingS', () => new T.TorusGeometry(.088, .014, 6, 18)), gold, 0, -.47, 0, l).rotation.x = Math.PI / 2;
      mesh(geo('hBoot', () => new T.BoxGeometry(.14, .1, .28)), obs, 0, -.92, .04, l);
      const toe = mesh(geo('hToe', () => new T.ConeGeometry(.06, .16, 6)), gold, 0, -.93, .22, l); toe.rotation.x = Math.PI / 2;
      mesh(geo('hRuneLeg', () => new T.BoxGeometry(.014, .3, .01)), rune, 0, -.68, .095, l, false);
      return l; });
    const panelG = geo('hPanel', () => { const p = new T.PlaneGeometry(.3, .78); p.translate(0, -.39, 0); return p; });
    mesh(panelG, robe, 0, .02, .27, hip).rotation.x = .08;
    mesh(panelG, robe, 0, .02, -.27, hip).rotation.x = -.08;
    for (let i = 0; i < 8; i++){ const a = (i - 3.5) / 3.5 * 2.3; if (Math.abs(a) < .4) continue;
      const t = mesh(geo('hTasset', () => new T.BoxGeometry(.14, .32, .025)), obs, Math.sin(a) * .31, -.13, Math.cos(a) * .31, hip); t.rotation.y = a; t.rotation.x = .2;
      mesh(geo('hTassetB', () => new T.BoxGeometry(.145, .022, .032)), gold, 0, -.16, 0, t, false); }
    const torso = new T.Group(); torso.scale.set(.92, 1.02, .92); hip.add(torso);
    mesh(geo('hChest', () => new T.CylinderGeometry(.29, .235, .58, 20)), obs, 0, .34, 0, torso);
    /* placas abdominais segmentadas */
    for (let r = 0; r < 2; r++) [-1, 1].forEach(s => mesh(geo('hAb', () => new T.BoxGeometry(.11, .07, .03)), obs, s * .065, .13 + r * .085, .235 - r * .005, torso).rotation.y = s * .12);
    const pec = mesh(geo('hPec', () => new T.SphereGeometry(.28, 20, 12)), obs, 0, .49, .05, torso); pec.scale.set(1, .52, .8);
    mesh(geo('hBelt', () => new T.TorusGeometry(.245, .03, 8, 24)), gold, 0, .07, 0, torso).rotation.x = Math.PI / 2;
    mesh(geo('hBuckle', () => new T.SphereGeometry(.045, 12, 8)), gem, 0, .07, .25, torso, false);
    [-1, 1].forEach(s => { const v = mesh(geo('hVtrim', () => new T.BoxGeometry(.025, .3, .02)), gold, s * .09, .38, .245, torso, false); v.rotation.z = s * .5; v.rotation.x = -.15; });
    mesh(geo('hGem', () => new T.OctahedronGeometry(.055, 0)), gem, 0, .34, .262, torso, false).scale.set(1, 1.3, .6);
    const gg = glowSprite('#ff3a78', .55, .9); gg.position.set(0, .34, .29); torso.add(gg);
    mesh(geo('hRuneV1', () => new T.BoxGeometry(.012, .16, .01)), rune, 0, .2, .245, torso, false);
    mesh(geo('hRuneV2', () => new T.BoxGeometry(.012, .1, .01)), rune, 0, .52, .262, torso, false);
    mesh(geo('hGorget', () => new T.CylinderGeometry(.115, .17, .13, 16, 1, true)), obs, 0, .655, 0, torso);
    mesh(geo('hGorRim', () => new T.TorusGeometry(.115, .012, 6, 20)), gold, 0, .72, 0, torso).rotation.x = Math.PI / 2;
    mesh(geo('hNeck', () => new T.CylinderGeometry(.062, .07, .14, 10)), skin, 0, .72, 0, torso);
    [-1, 1].forEach(s => { const pg = new T.Group(); pg.position.set(s * .35, .6, 0); pg.rotation.z = -s * .25; torso.add(pg);
      for (let i = 0; i < 3; i++){ const sc = 1 - i * .16;
        const d = mesh(geo('hPaul', () => new T.SphereGeometry(.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), obs, s * i * .02, -i * .07, 0, pg); d.scale.set(1.15 * sc, .75 * sc, 1.05 * sc);
        const r = mesh(geo('hPaulRim', () => new T.TorusGeometry(.2, .01, 6, 24)), gold, s * i * .02, -i * .07, 0, pg, false); r.rotation.x = Math.PI / 2; r.scale.set(1.15 * sc, 1.05 * sc, 1); }
      [[0, .1, 0, 0, .32], [-.07, .08, -.06, .35, .24], [.07, .08, .06, -.35, .24]].forEach(([x, y, z, rz, h]) => {
        const sp = mesh(geo('hSpike' + h, () => new T.ConeGeometry(.035, h, 6)), obs, x * s, y + h / 2, z, pg); sp.rotation.z = -s * (.45 + rz); sp.rotation.x = z * 3; });
      [[.08, .5, .42], [.0, .95, .36], [-.07, 1.35, .3]].forEach(([y, ang, len]) => { /* lâminas varrendo para cima */
        const b = mesh(geo('hPBlade' + len, () => new T.ConeGeometry(.075, len, 4)), obs, s * (.05 + Math.sin(ang) * len * .45), y + .04 + Math.cos(ang) * len * .45, -.02, pg);
        b.scale.z = .28; b.rotation.z = -s * ang;
        const be = mesh(geo('hPBladeE' + len, () => new T.ConeGeometry(.018, len * .9, 3)), rune, 0, 0, .025, b, false); be.scale.z = 2; });
      const sg = glowSprite('#a066ff', .3, .8); sg.position.set(0, .05, .18); pg.add(sg); });
    /* asas de penas-lâmina de obsidiana com fio violeta */
    /* penas em forma de lâmina (losango achatado) */
    const kite = (w, L) => { const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -w / 2, -L * .26, 0, 0, -L, 0, w / 2, -L * .26, 0], 3)); g2.setIndex([0, 1, 2, 0, 2, 3]); g2.computeVertexNormals(); return g2; };
    const obsD = M('#1e1a2c', {metalness:.9, roughness:.26, envMapIntensity:1.4, side:T.DoubleSide});
    const runeD = M('#2a1050', {emissive:LC('#a066ff'), emissiveIntensity:2.4, roughness:.4, side:T.DoubleSide});
    const wings = [-1, 1].map(s => { const wg = new T.Group(); wg.position.set(s * .12, .58, -.32); torso.add(wg);
      const WX = s * .78, WY = .62;  /* "pulso" da asa */
      const armM = mesh(geo('hWingArm', () => { const cg = new T.CylinderGeometry(.025, .05, 1, 8); cg.translate(0, .5, 0); return cg; }), obsD, 0, 0, 0, wg);
      const armG = mesh(geo('hWingArmG', () => { const cg = new T.CylinderGeometry(.008, .008, 1, 4); cg.translate(0, .5, 0); return cg; }), gold, 0, 0, -.045, wg, false);
      armG.scale.y = Math.hypot(WX, WY); armG.rotation.z = -Math.atan2(WX, WY);
      armM.scale.y = Math.hypot(WX, WY); armM.rotation.z = -Math.atan2(WX, WY);
      const claw = mesh(geo('hWingClaw', () => new T.ConeGeometry(.04, .22, 4)), obsD, WX + s * .06, WY + .08, 0, wg); claw.rotation.z = -s * .7;
      [.22, .36, .5, .64, .78, .9, 1].forEach((t, i) => { const L = .55 + .85 * t, fg = new T.Group(); fg.position.set(WX * t, WY * t, -.01 * i); fg.rotation.z = s * (.08 + .22 * t); wg.add(fg);
        mesh(geo('hKite' + i, () => kite(.2 - .04 * t, L)), obsD, 0, 0, 0, fg);
        mesh(geo('hKiteE' + i, () => kite(.035, L * .92)), runeD, 0, -.01, .006, fg, false);
        mesh(geo('hKiteE' + i, () => kite(.035, L * .92)), runeD, 0, -.01, -.006, fg, false); });
      [.3, .48, .66, .84, .98].forEach((t, i) => { const fg = new T.Group(); fg.position.set(WX * t, WY * t, .02); fg.rotation.z = s * (.05 + .1 * t); wg.add(fg);
        mesh(geo('hCovert' + i, () => kite(.15, .26 + .22 * t)), obsD, 0, 0, 0, fg); });
      wg.rotation.y = s * .45; return wg; });
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .345, .55, 0); torso.add(a);
      mesh(geo('uarm', () => new T.CylinderGeometry(.068, .06, .3, 10)), cloth, 0, -.16, 0, a);
      const fore = new T.Group(); fore.position.y = -.31; a.add(fore);
      mesh(geo('hGaunt', () => new T.CylinderGeometry(.074, .062, .3, 12)), obs, 0, -.14, 0, fore);
      mesh(geo('hGauntRim', () => new T.TorusGeometry(.074, .011, 6, 16)), gold, 0, 0, 0, fore, false).rotation.x = Math.PI / 2;
      mesh(geo('hHand', () => new T.SphereGeometry(.064, 10, 8)), obs, 0, -.3, 0, fore);
      for (let i = -1; i <= 1; i++){ const cl = mesh(geo('hClaw', () => new T.ConeGeometry(.014, .1, 4)), gold, i * .03, -.37, .02, fore, false); cl.rotation.x = Math.PI; }
      const hand = new T.Group(); hand.position.y = -.31; fore.add(hand);
      a.userData = {fore, hand}; return a; });
    const armR = arms[0], armL = arms[1];
    const head = new T.Group(); head.position.y = .87; head.scale.setScalar(1.1); torso.add(head);
    const hd = mesh(geo('hHead', () => new T.SphereGeometry(.15, 20, 16)), skin, 0, 0, 0, head); hd.scale.set(.94, 1.08, 1);
    const browM = M('#120c1c', {roughness:.6});
    [-1, 1].forEach(s => { const e = mesh(geo('hEye', () => new T.SphereGeometry(.022, 10, 8)), eyeM, s * .05, .012, .146, head, false); e.scale.set(1.75, .7, .55);
      const br = mesh(geo('hBrow', () => new T.BoxGeometry(.06, .012, .012)), browM, s * .05, .045, .143, head, false); br.rotation.z = s * .28;
      const eg = glowSprite('#b27cff', .22, .95); eg.position.set(s * .05, .012, .16); head.add(eg); });
    mesh(geo('hMouth', () => new T.BoxGeometry(.04, .006, .01)), browM, 0, -.075, .136, head, false);
    const cap = mesh(geo('hHairBack', () => new T.SphereGeometry(.166, 20, 14, Math.PI / 2 + .95, Math.PI * 2 - 1.9, 0, Math.PI * .64)), hairM, 0, .02, -.012, head); cap.scale.set(1.04, 1.04, 1.08);
    const top = mesh(geo('hHairTop', () => new T.SphereGeometry(.168, 20, 8, 0, Math.PI * 2, 0, Math.PI * .3)), hairM, 0, .028, 0, head); top.scale.set(1.04, 1.04, 1.06);
    const strands = [];
    const addStrand = (a, len, w, front) => { const sg = new T.PlaneGeometry(w, len, 1, 8); sg.translate(0, -len / 2, 0);
      const m = mesh(sg, hairM, Math.sin(a) * (front ? .15 : .14), front ? -.02 : .03, front ? .06 : -Math.cos(a) * .14, head); m.rotation.y = front ? 0 : -a; if (!front) m.rotation.x = .38;
      strands.push({g:sg, base:Float32Array.from(sg.attributes.position.array), len}); };
    for (let i = 0; i < 7; i++) addStrand(-1.25 + i * (2.5 / 6), .95 + (i % 2) * .12, .11, false);
    addStrand(1.57, .55, .07, true); addStrand(-1.57, .55, .07, true);
    const circ = mesh(geo('hCirc', () => new T.TorusGeometry(.158, .016, 6, 28)), obs, 0, .07, 0, head); circ.rotation.x = Math.PI / 2 - .12;
    mesh(geo('hCircG', () => new T.TorusGeometry(.163, .006, 6, 28)), gold, 0, .055, 0, head, false).rotation.x = Math.PI / 2 - .12;
    [[0, .3], [.42, .2], [-.42, .2], [.85, .16], [-.85, .16]].forEach(([a, h]) => {
      const sp = mesh(geo('hCrown' + h, () => new T.ConeGeometry(.022, h, 5)), obs, Math.sin(a) * .158, .08 + h / 2, Math.cos(a) * .158, head); sp.rotation.z = -Math.sin(a) * .35; sp.rotation.x = -.18 + Math.cos(a) * .1; });
    mesh(geo('hCrownGem', () => new T.OctahedronGeometry(.028, 0)), gem, 0, .085, .17, head, false);
    const cg = glowSprite('#ff3a78', .3, .9); cg.position.set(0, .09, .18); head.add(cg);
    const capeG = new T.PlaneGeometry(.95, 1.5, 6, 14); capeG.translate(0, -.75, 0);
    const cape = mesh(capeG, capeOut, 0, .62, -.24, torso); cape.rotation.x = .08;
    const capeI = mesh(capeG, capeIn, 0, .62, -.24, torso, false); capeI.rotation.x = .08;
    const capeBase = Float32Array.from(capeG.attributes.position.array);
    const wp = new T.Group(); armR.userData.hand.add(wp); wp.rotation.x = -Math.PI / 2 * .95;
    mesh(geo('hShaft', () => new T.CylinderGeometry(.026, .026, 2.5, 10)), obs, 0, -.45, 0, wp);
    [.12, -.6, -1.3].forEach(y => { mesh(geo('hShRing', () => new T.TorusGeometry(.032, .011, 6, 14)), gold, 0, y, 0, wp, false).rotation.x = Math.PI / 2; });
    mesh(geo('hSock', () => new T.BoxGeometry(.16, .07, .05)), gold, 0, -1.72, 0, wp);
    [-1, 1].forEach(s => { const pr = mesh(geo('hProng', () => new T.ConeGeometry(.032, .44, 6)), obs, s * .06, -1.97, 0, wp); pr.rotation.z = Math.PI + s * .1;
      const pe = mesh(geo('hProngE', () => new T.ConeGeometry(.012, .42, 4)), rune, s * .062, -1.97, .025, wp, false); pe.rotation.z = Math.PI + s * .1; });
    const tipG = glowSprite('#a066ff', .8, .9); tipG.position.set(0, -1.95, 0); wp.add(tipG);
    const tipW = glowSprite('#ffffff', .25, .9); tipW.position.set(0, -1.9, 0); wp.add(tipW);
    const flame = glowSprite('#a066ff', .55, .95); flame.position.set(0, -.12, .06); armL.userData.hand.add(flame);
    const flameC = glowSprite('#f1e6ff', .2, 1); flameC.position.set(0, -.1, .06); armL.userData.hand.add(flameC);
    const runeM = new T.Mesh(discG(), addMat('#8a4dff', .45, runeTex)); runeM.rotation.x = -Math.PI / 2; runeM.position.y = .04; runeM.scale.setScalar(1.25); runeM.userData.noGhost = true; root.add(runeM); mats.push(runeM.material);
    const wisps = []; for (let i = 0; i < 4; i++){ const w = glowSprite(i % 2 ? '#b27cff' : '#7af0e0', .32, .95); w.userData = {a:i * Math.PI / 2, r:.85 + (i % 2) * .25, y:.9 + i * .3}; root.add(w); wisps.push(w); }
    const EN2 = 36, ep = new Float32Array(EN2 * 3), eg2 = new T.BufferGeometry();
    for (let i = 0; i < EN2; i++){ ep[i * 3] = (Math.random() - .5) * 1.6; ep[i * 3 + 1] = Math.random() * 2.2; ep[i * 3 + 2] = (Math.random() - .5) * 1.6; }
    eg2.setAttribute('position', new T.BufferAttribute(ep, 3));
    const emb = new T.Points(eg2, new T.PointsMaterial({color:new T.Color('#a066ff'), size:.07, map:glowTex, transparent:true, opacity:.9, blending:T.AdditiveBlending, depthWrite:false}));
    emb.frustumCulled = false; emb.userData.noGhost = true; root.add(emb); mats.push(emb.material);
    const bubble = new T.Mesh(geo('bubble', () => new T.SphereGeometry(1.05, 24, 16)), addMat('#8fd8ff', .22)); bubble.position.y = 1; bubble.visible = false; bubble.userData.noGhost = true; root.add(bubble);
    root.traverse(o => { if (o.isMesh && !o.material.transparent && o !== runeM) o.castShadow = true; });
    root.scale.setScalar(1.08);
    return {root, hip, torso, head, legs, armR, armL, cape, capeG, capeBase, capeLen:1.5, hipY:1.07, mats, orb:null, bubble, c, extra:{strands, rune:runeM, wisps, emb, ep, eg:eg2, flame, wings}};
  }
  /* Hades: modelo do personagem-piloto (registro MODELOS_3D) com a interface usada aqui */
  function buildHades3D(cid){
    const r = criarModeloProcedural(cid, {qualidade:DESEMPENHO.qualidadeModelo, escalaAsas:MODELOS_3D[cid].escalaAsas.percurso});
    const bubble = new T.Mesh(geo('bubble', () => new T.SphereGeometry(1.05, 24, 16)), addMat('#8fd8ff', .22)); bubble.position.y = 1; bubble.visible = false; bubble.userData.noGhost = true; r.root.add(bubble);
    r.root.traverse(o => { if (o.isMesh && o.userData.peca && !['corpo', 'peitoral', 'asas', 'capa', 'espada', 'ombreiras'].includes(o.userData.peca)) o.userData.noGhost = true; });
    return {root:r.root, fxRoot:r.fxRoot, rig:r, anim:r.anim, mats:r.mats, bubble, c:C(cid), orb:null, dispose:() => r.dispose()};
  }
  function buildHero(cid){
    if (C(cid).art === 'hades') return MODELOS_3D[cid] ? buildHades3D(cid) : buildHades(cid);
    const c = C(cid), tr = tier(cid), mats = [];
    const M = (h, o) => mat(h, o, mats);
    const metalHex = c.r === 'mitico' || c.el === 'luz' ? '#e2b23a' : c.el === 'metal' ? '#c4cdd6' : '#c58a45';
    const mMetal = M(metalHex, {metalness:.92, roughness:.27}), mSkin = M(c.skin, {roughness:.6}), mCloth = M(ELEM[c.el].c, {roughness:.8});
    const mLinen = M('#efe6d2', {roughness:.85, side:T.DoubleSide}), mLeather = M('#4a2c14', {roughness:.8}), mHair = M(c.hair, {roughness:.7}), mDark = M('#140f18', {roughness:.5});
    const capeHex = tr >= 1 ? (c.r === 'mitico' ? '#ffd27a' : RAR[c.r].hex) : shade(ELEM[c.el].c, -.35);
    const mCape = M(capeHex, {roughness:.85, side:T.DoubleSide}), mCrest = M(tr >= 1 ? capeHex : '#a3202f', {roughness:.9});
    const mWood = M('#6b4524', {roughness:.8}), mSilver = M('#dfe6ea', {metalness:.95, roughness:.2}), mGold = M('#e8b545', {metalness:.95, roughness:.25});
    const mGlow = new T.MeshBasicMaterial({color:new T.Color(ELEM[c.el].c).multiplyScalar(1.8)}); mats.push(mGlow);
    const root = new T.Group(), hip = new T.Group(); hip.position.y = .95; root.add(hip);
    const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .13, 0, 0); hip.add(l);
      mesh(geo('thigh', () => new T.CylinderGeometry(.09, .076, .46, 10)), mSkin, 0, -.23, 0, l);
      mesh(geo('knee', () => new T.SphereGeometry(.088, 10, 8)), mMetal, 0, -.47, .015, l);
      mesh(geo('greave', () => new T.CylinderGeometry(.084, .066, .4, 10)), mMetal, 0, -.67, .012, l);
      mesh(geo('foot', () => new T.BoxGeometry(.13, .08, .27)), mLeather, 0, -.9, .05, l);
      return l; });
    mesh(geo('skirt', () => new T.CylinderGeometry(.24, .34, .36, 16, 1, true)), mLinen, 0, -.09, 0, hip);
    for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2, p = mesh(geo('pter', () => new T.BoxGeometry(.075, .26, .02)), mCloth, Math.sin(a) * .3, -.13, Math.cos(a) * .3, hip); p.rotation.y = a; p.rotation.x = .18; }
    const torso = new T.Group(); hip.add(torso);
    mesh(geo('chest', () => new T.CylinderGeometry(.27, .23, .56, 18)), mMetal, 0, .33, 0, torso);
    const pec = mesh(geo('pec', () => new T.SphereGeometry(.26, 18, 12)), mMetal, 0, .47, .05, torso); pec.scale.set(1, .5, .78);
    mesh(geo('belt', () => new T.TorusGeometry(.24, .035, 6, 20)), mLeather, 0, .06, 0, torso).rotation.x = Math.PI / 2;
    mesh(geo('emb', () => new T.CircleGeometry(.065, 16)), mGlow, 0, .34, .262, torso, false);
    [-1, 1].forEach(s => { const sh = mesh(geo('shoulder', () => new T.SphereGeometry(.13, 12, 10)), mMetal, s * .31, .56, 0, torso); sh.scale.set(1.12, .75, 1); });
    mesh(geo('neck', () => new T.CylinderGeometry(.07, .08, .14, 10)), mSkin, 0, .67, 0, torso);
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .345, .55, 0); torso.add(a);
      mesh(geo('uarm', () => new T.CylinderGeometry(.068, .06, .3, 10)), mSkin, 0, -.16, 0, a);
      const fore = new T.Group(); fore.position.y = -.31; a.add(fore);
      mesh(geo('farm', () => new T.CylinderGeometry(.06, .052, .27, 10)), mSkin, 0, -.13, 0, fore);
      mesh(geo('bracer', () => new T.CylinderGeometry(.069, .062, .16, 10)), mMetal, 0, -.15, 0, fore);
      mesh(geo('hand', () => new T.SphereGeometry(.062, 10, 8)), mSkin, 0, -.3, 0, fore);
      const hand = new T.Group(); hand.position.y = -.31; fore.add(hand);
      a.userData = {fore, hand}; return a; });
    const armR = arms[0], armL = arms[1];
    const head = new T.Group(); head.position.y = .84; torso.add(head);
    mesh(geo('head', () => new T.SphereGeometry(.15, 18, 14)), mSkin, 0, 0, 0, head);
    [-1, 1].forEach(s => mesh(geo('eye', () => new T.SphereGeometry(.02, 6, 6)), mDark, s * .052, .015, .137, head, false));
    if (c.cls === 'tanque' || c.cls === 'guerreiro'){
      const hm = mesh(geo('helm', () => new T.SphereGeometry(.18, 22, 16)), mMetal, 0, .02, -.005, head); hm.scale.set(1, 1.12, 1.08);
      mesh(geo('visH', () => new T.BoxGeometry(.2, .035, .06)), mDark, 0, .02, .18, head, false);
      mesh(geo('visV', () => new T.BoxGeometry(.045, .13, .06)), mDark, 0, -.05, .185, head, false);
      const cr = mesh(geo('crest', () => new T.TorusGeometry(.2, .06, 8, 26, Math.PI)), mCrest, 0, .1, -.02, head); cr.rotation.y = Math.PI / 2; cr.scale.set(1, 1.08, .5);
    } else if (c.cls === 'assassino'){
      const hood = mesh(geo('hood', () => new T.SphereGeometry(.195, 20, 14, Math.PI / 2 + .95, Math.PI * 2 - 1.9)), M(shade(ELEM[c.el].c, -.55), {roughness:.85, side:T.DoubleSide}), 0, .02, -.02, head); hood.scale.set(1, 1.08, 1.06);
      mesh(geo('mask', () => new T.BoxGeometry(.22, .09, .06)), mDark, 0, -.065, .13, head);
    } else {
      const hr = mesh(geo('hair', () => new T.SphereGeometry(.166, 18, 14)), mHair, 0, .03, -.02, head); hr.scale.set(1.04, 1, 1.04);
      if (c.cls !== 'arqueiro') mesh(geo('hairL', () => new T.BoxGeometry(.27, .4, .1)), mHair, 0, -.15, -.1, head);
      const ci = mesh(geo('circ', () => new T.TorusGeometry(.162, .014, 6, 24)), c.cls === 'curandeiro' ? M('#5f9b4c', {roughness:.7}) : c.cls === 'arqueiro' ? mCloth : mGold, 0, .05, 0, head); ci.rotation.x = Math.PI / 2;
      if (c.cls === 'mago') mesh(geo('gem', () => new T.SphereGeometry(.028, 8, 6)), mGlow, 0, .06, .165, head, false);
    }
    const capeG = new T.PlaneGeometry(.62, 1.05, 4, 10); capeG.translate(0, -.525, 0);
    const cape = mesh(capeG, mCape, 0, .6, -.22, torso); cape.rotation.x = .1;
    const capeBase = Float32Array.from(capeG.attributes.position.array);
    let orb = null;
    const handR = armR.userData.hand, handL = armL.userData.hand;
    const blade = (len, w, hand) => { const wp = new T.Group(); hand.add(wp); wp.rotation.x = -Math.PI / 2 * .95;
      mesh(geo('blade' + len, () => new T.BoxGeometry(w, len, .022)), mSilver, 0, -len / 2 - .1, 0, wp);
      mesh(geo('guard' + w, () => new T.BoxGeometry(w * 3.2, .04, .06)), mGold, 0, -.09, 0, wp);
      mesh(geo('grip', () => new T.CylinderGeometry(.024, .024, .14, 8)), mLeather, 0, 0, 0, wp); return wp; };
    const shield = (r) => { const sh = new T.Group(); handL.add(sh); sh.position.set(.1, .1, .08);
      const d = mesh(geo('shield' + r, () => new T.CylinderGeometry(r, r, .05, 30)), mMetal, 0, 0, 0, sh); d.rotation.x = Math.PI / 2;
      const inn = mesh(geo('shieldIn' + r, () => new T.CylinderGeometry(r * .74, r * .74, .056, 30)), mCloth, 0, 0, .002, sh); inn.rotation.x = Math.PI / 2;
      mesh(geo('shBoss', () => new T.SphereGeometry(.075, 12, 8)), mGlow, 0, 0, .04, sh, false); return sh; };
    switch (c.cls){
      case 'guerreiro': blade(.72, .07, handR); shield(.36); break;
      case 'tanque': { const wp = new T.Group(); handR.add(wp); wp.rotation.x = -Math.PI / 2 * .95;
        mesh(geo('spear', () => new T.CylinderGeometry(.026, .026, 2.3, 8)), mWood, 0, -.35, 0, wp);
        const tip = mesh(geo('spearTip', () => new T.ConeGeometry(.06, .3, 8)), mMetal, 0, -1.63, 0, wp); tip.rotation.x = Math.PI;
        shield(.44); break; }
      case 'assassino': blade(.34, .045, handR); blade(.34, .045, handL); break;
      case 'arqueiro': { const bow = new T.Group(); torso.add(bow); bow.position.set(.42, .3, .32);
        const R = .52, arc = Math.PI * .82; const tb = mesh(geo('bow', () => new T.TorusGeometry(R, .022, 6, 26, arc)), mWood, 0, 0, -R, bow); tb.rotation.set(0, -Math.PI / 2, -arc / 2);
        const x1 = R, y1 = 0, x2 = R * Math.cos(arc), y2 = R * Math.sin(arc), len = Math.hypot(x2 - x1, y2 - y1);
        const str = mesh(geo('bowStr', () => new T.CylinderGeometry(.005, .005, len, 4)), mLinen, (x1 + x2) / 2, (y1 + y2) / 2, 0, tb, false); str.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
        const q = mesh(geo('quiver', () => new T.CylinderGeometry(.075, .06, .52, 10)), mLeather, -.12, .42, -.27, torso); q.rotation.z = -.35;
        for (let i = 0; i < 3; i++) mesh(geo('fletch', () => new T.ConeGeometry(.03, .1, 4)), mCloth, -.2 + i * .04, .72 - i * .01, -.27, torso);
        break; }
      default: { const st = new T.Group(); handR.add(st);
        mesh(geo('staff', () => new T.CylinderGeometry(.024, .03, 1.75, 8)), c.cls === 'curandeiro' ? mLinen : mWood, 0, .42, 0, st);
        orb = mesh(geo('orb', () => new T.SphereGeometry(.095, 14, 10)), mGlow, 0, 1.36, 0, st, false);
        const og = glowSprite(ELEM[c.el].c, .9, .9); og.position.y = 1.36; st.add(og);
        if (c.cls === 'curandeiro'){ [-1, 1].forEach(s => { const w = mesh(geo('wing', () => new T.BoxGeometry(.2, .05, .02)), mGold, s * .12, 1.24, 0, st); w.rotation.z = s * .5; }); }
        else mesh(geo('prong', () => new T.TorusGeometry(.12, .015, 6, 16, Math.PI)), mGold, 0, 1.3, 0, st);
      }
    }
    const bubble = new T.Mesh(geo('bubble', () => new T.SphereGeometry(1.05, 24, 16)), addMat('#8fd8ff', .22)); bubble.position.y = 1; bubble.visible = false; root.add(bubble);
    root.traverse(o => { if (o.isMesh && o !== bubble && !o.material.transparent) o.castShadow = true; });
    return {root, hip, torso, head, legs, armR, armL, cape, capeG, capeBase, mats, orb, bubble, c};
  }

  const H = {pos:new T.Vector3(0, 0, 0), yaw:0, y:0, hp:1, maxHp:1, atk:1, def:1, crit:.1, energy:40, cd:{atk:0, s1:0, s2:0, dash:0}, combo:0, comboT:0,
    act:null, iframe:0, guard:0, dead:0, moveAmt:0, runPhase:0, flash:0, m:null, cid:null, c:null, kit:null, vis:true};
  function setHero(cid, keepPct){
    const pct = keepPct != null ? keepPct : 1;
    if (H.m){ scene.remove(H.m.root); if (H.m.fxRoot) scene.remove(H.m.fxRoot); H.m.bubble.material.dispose();
      if (H.m.dispose) H.m.dispose();
      else { H.m.root.traverse(o => { if (o.isSprite) o.material.dispose(); }); H.m.capeG.dispose(); H.m.mats.forEach(m => m.dispose());
        if (H.m.extra){ H.m.extra.strands.forEach(s => s.g.dispose()); H.m.extra.eg.dispose(); } } }
    H.vis = true; H.reviveT = 0;
    const s = heroStats(cid);
    H.cid = cid; H.c = C(cid); H.kit = soloKit(cid); H.m = buildHero(cid);
    const hd = H.c.art === 'hades'; rim.color.copy(LC(hd ? '#a9c8ff' : '#ffb070')); rim.intensity = hd ? 3 : 1.4;
    if (H.m.fxRoot) scene.add(H.m.fxRoot);
    H.maxHp = Math.round(s.hp * 1.7); H.hp = Math.max(1, Math.round(H.maxHp * pct)); H.atk = s.atk; H.def = s.def; H.crit = s.crit;
    H.cd.s1 = Math.min(H.cd.s1, 1.5); H.cd.s2 = Math.min(H.cd.s2, 1.5); H.act = null;
    scene.add(H.m.root);
    if (!g.used.includes(cid)) g.used.push(cid);
    buildHud();
  }

  /* ---------- inimigos ---------- */
  function buildSkel(mats){
    const M = (h, o) => mat(h, o, mats);
    const bone = M('#e8dfc7', {roughness:.75}), rust = M('#7a5530', {metalness:.7, roughness:.5}), cloth = M('#4a2a22', {roughness:.9, side:T.DoubleSide}), crest = M('#5a1414', {roughness:.9});
    const eyeM = new T.MeshBasicMaterial({color:new T.Color(4, .5, .25)}); mats.push(eyeM);
    const root = new T.Group(), hip = new T.Group(); hip.position.y = .95; root.add(hip);
    const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .12, 0, 0); hip.add(l);
      mesh(geo('femur', () => new T.CylinderGeometry(.036, .03, .44, 6)), bone, 0, -.22, 0, l);
      mesh(geo('bknee', () => new T.SphereGeometry(.052, 8, 6)), bone, 0, -.46, 0, l);
      mesh(geo('tibia', () => new T.CylinderGeometry(.03, .026, .42, 6)), bone, 0, -.68, 0, l);
      mesh(geo('bfoot', () => new T.BoxGeometry(.09, .05, .2)), bone, 0, -.92, .04, l); return l; });
    mesh(geo('pelvis', () => new T.BoxGeometry(.3, .12, .16)), bone, 0, 0, 0, hip);
    mesh(geo('sskirt', () => new T.CylinderGeometry(.2, .27, .3, 10, 1, true)), cloth, 0, -.1, 0, hip);
    const torso = new T.Group(); hip.add(torso);
    mesh(geo('spine', () => new T.CylinderGeometry(.03, .03, .52, 6)), bone, 0, .27, 0, torso);
    for (let i = 0; i < 3; i++){ const rb = mesh(geo('rib' + i, () => new T.TorusGeometry(.17 - i * .025, .02, 6, 14)), bone, 0, .3 + i * .09, .01, torso); rb.rotation.x = Math.PI / 2; rb.scale.set(1, .72, 1); }
    [-1, 1].forEach(s => mesh(geo('bsh', () => new T.SphereGeometry(.056, 8, 6)), bone, s * .21, .55, 0, torso));
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .22, .55, 0); torso.add(a);
      mesh(geo('humer', () => new T.CylinderGeometry(.028, .025, .3, 6)), bone, 0, -.16, 0, a);
      const fore = new T.Group(); fore.position.y = -.32; a.add(fore);
      mesh(geo('radius', () => new T.CylinderGeometry(.024, .022, .28, 6)), bone, 0, -.14, 0, fore);
      const hand = new T.Group(); hand.position.y = -.3; fore.add(hand); a.userData = {fore, hand}; return a; });
    const head = new T.Group(); head.position.y = .8; torso.add(head);
    const sk = mesh(geo('skull', () => new T.SphereGeometry(.13, 14, 10)), bone, 0, 0, 0, head); sk.scale.set(1, 1.05, 1.05);
    mesh(geo('jaw', () => new T.BoxGeometry(.13, .06, .1)), bone, 0, -.11, .04, head);
    [-1, 1].forEach(s => { mesh(geo('beye', () => new T.SphereGeometry(.024, 6, 6)), eyeM, s * .046, .01, .118, head, false); const gl = glowSprite('#ff4a2a', .22, .9); gl.position.set(s * .046, .01, .13); head.add(gl); mats.push(gl.material); });
    mesh(geo('bhelm', () => new T.SphereGeometry(.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * .5)), rust, 0, .03, -.01, head);
    const cr = mesh(geo('crest', () => new T.TorusGeometry(.2, .06, 8, 26, Math.PI)), crest, 0, .08, -.02, head); cr.rotation.y = Math.PI / 2; cr.scale.set(.85, .9, .45);
    const wp = new T.Group(); arms[0].userData.hand.add(wp); wp.rotation.x = -Math.PI / 2 * .95;
    mesh(geo('rblade', () => new T.BoxGeometry(.06, .62, .02)), rust, 0, -.4, 0, wp);
    const sh = new T.Group(); arms[1].userData.hand.add(sh); sh.position.set(.08, .08, .06);
    const d = mesh(geo('shield.3', () => new T.CylinderGeometry(.3, .3, .05, 24)), rust, 0, 0, 0, sh); d.rotation.x = Math.PI / 2;
    return {root, hip, torso, head, legs, armR:arms[0], armL:arms[1]};
  }
  function buildHarpy(mats){
    const M = (h, o) => mat(h, o, mats);
    const feath = M('#5d6b33', {roughness:.85}), wingM = M('#4a5528', {roughness:.85, side:T.DoubleSide}), skin = M('#cfc6a8', {roughness:.7}), hair = M('#1f2a14', {roughness:.8}), talon = M('#c9a23a', {roughness:.6});
    const eyeM = new T.MeshBasicMaterial({color:new T.Color(3, 2.4, .3)}); mats.push(eyeM);
    const root = new T.Group(), hip = new T.Group(); hip.position.y = 1.15; root.add(hip);
    const body = mesh(geo('hbody', () => new T.SphereGeometry(.26, 14, 10)), feath, 0, .1, 0, hip); body.scale.set(.92, 1.3, .8);
    const torso = new T.Group(); hip.add(torso);
    const head = new T.Group(); head.position.y = .55; torso.add(head);
    mesh(geo('hhead', () => new T.SphereGeometry(.14, 14, 10)), skin, 0, 0, 0, head);
    mesh(geo('hhair', () => new T.SphereGeometry(.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6)), hair, 0, .02, -.03, head);
    [-1, 1].forEach(s => mesh(geo('heye', () => new T.SphereGeometry(.024, 6, 6)), eyeM, s * .05, .01, .125, head, false));
    const wings = [-1, 1].map(s => { const w = new T.Group(); w.position.set(s * .16, .32, -.06); torso.add(w);
      const wg = geo('wingP', () => { const p = new T.PlaneGeometry(1.15, .62, 3, 1); p.translate(.575, -.12, 0); return p; });
      const m1 = mesh(wg, wingM, 0, 0, 0, w); if (s < 0) m1.rotation.y = Math.PI;
      const m2 = mesh(wg, feath, 0, -.14, -.02, w); m2.scale.set(.8, .7, 1); if (s < 0) m2.rotation.y = Math.PI; return w; });
    const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .1, -.15, 0); hip.add(l);
      mesh(geo('hleg', () => new T.CylinderGeometry(.03, .022, .4, 6)), talon, 0, -.2, 0, l);
      mesh(geo('talon', () => new T.ConeGeometry(.05, .12, 5)), talon, 0, -.44, .03, l).rotation.x = Math.PI; return l; });
    return {root, hip, torso, head, legs, wings};
  }
  function buildCyc(mats){
    const M = (h, o) => mat(h, o, mats);
    const skin = M('#b8916f', {roughness:.7}), cloth = M('#5a3a22', {roughness:.9, side:T.DoubleSide}), wood = M('#5a3618', {roughness:.85}), spike = M('#cfd6dc', {metalness:.9, roughness:.3}), white = M('#f4efe6', {roughness:.3});
    const iris = new T.MeshBasicMaterial({color:new T.Color(3.2, 1.2, .1)}); mats.push(iris);
    const root = new T.Group(), hip = new T.Group(); hip.position.y = .95; root.add(hip);
    const legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .2, 0, 0); hip.add(l);
      mesh(geo('cleg', () => new T.CylinderGeometry(.16, .13, .9, 10)), skin, 0, -.45, 0, l);
      mesh(geo('cfoot', () => new T.BoxGeometry(.22, .1, .34)), skin, 0, -.92, .06, l); return l; });
    mesh(geo('cskirt', () => new T.CylinderGeometry(.42, .5, .4, 12, 1, true)), cloth, 0, 0, 0, hip);
    const torso = new T.Group(); hip.add(torso);
    const tb = mesh(geo('ctorso', () => new T.SphereGeometry(.46, 16, 12)), skin, 0, .5, 0, torso); tb.scale.set(1, 1.15, .85);
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .5, .82, 0); torso.add(a);
      mesh(geo('carm', () => new T.CylinderGeometry(.13, .1, .5, 10)), skin, 0, -.25, 0, a);
      const fore = new T.Group(); fore.position.y = -.5; a.add(fore);
      mesh(geo('cfore', () => new T.CylinderGeometry(.11, .09, .45, 10)), skin, 0, -.22, 0, fore);
      const hand = new T.Group(); hand.position.y = -.48; fore.add(hand); mesh(geo('chand', () => new T.SphereGeometry(.12, 10, 8)), skin, 0, 0, 0, hand);
      a.userData = {fore, hand}; return a; });
    const head = new T.Group(); head.position.y = 1.18; torso.add(head);
    mesh(geo('chead', () => new T.SphereGeometry(.28, 18, 14)), skin, 0, 0, 0, head);
    mesh(geo('ceye', () => new T.SphereGeometry(.105, 14, 10)), white, 0, .05, .22, head);
    mesh(geo('ciris', () => new T.SphereGeometry(.052, 10, 8)), iris, 0, .05, .31, head, false);
    const eg = glowSprite('#ff9a30', .5, .8); eg.position.set(0, .05, .34); head.add(eg); mats.push(eg.material);
    mesh(geo('cbrow', () => new T.BoxGeometry(.3, .06, .1)), wood, 0, .17, .2, head);
    const club = new T.Group(); arms[0].userData.hand.add(club); club.rotation.x = -Math.PI / 2 * .9;
    mesh(geo('club', () => new T.CylinderGeometry(.09, .17, 1.4, 10)), wood, 0, -.65, 0, club);
    for (let i = 0; i < 6; i++){ const sp = mesh(geo('cspike', () => new T.ConeGeometry(.04, .14, 5)), spike, Math.cos(i) * .15, -.9 - (i % 3) * .2, Math.sin(i) * .15, club); sp.rotation.z = Math.cos(i) * -1.4; sp.rotation.x = Math.sin(i) * 1.4; }
    root.scale.setScalar(2.2);
    return {root, hip, torso, head, legs, armR:arms[0], armL:arms[1]};
  }
  const EN = [];
  function spawnEnemy(kind, x, z){
    const d = SOLO_EN[kind], mats = [];
    const body = d.build === 'skel' ? buildSkel(mats) : d.build === 'harpy' ? buildHarpy(mats) : buildCyc(mats);
    body.root.position.set(x, 0, z); body.root.rotation.y = Math.PI; scene.add(body.root);
    let bar = null; if (!d.boss){ bar = document.createElement('div'); bar.className = 'ebar'; bar.innerHTML = '<i></i>'; fxLayer.appendChild(bar); }
    const e = Object.assign(body, {kind, d, mats, hp:EHP * d.hp, maxHp:EHP * d.hp, atk:EATK * d.atk, def:EDEF, pos:body.root.position, yaw:Math.PI, state:'idle', t:0,
      cd:.6 + Math.random(), aggro:false, kb:new T.Vector3(), flash:0, bar, dead:0, ph:Math.random() * 6, wind:0, walk:0, remove:false, spawnT:0, hitT:0});
    body.root.position.y = -2.2;
    EN.push(e);
    fxBurst(v1.set(x, 0, z), '#9a5cff', 18, 4, .4, .6, -2, .8, .3); fxRing(v1, '#b07aff', .3, 1.6, .5);
    return e;
  }
  function spawnGroup(z){
    g.groups++;
    if (g.groups % 5 === 0){
      const b = spawnEnemy('ciclope', 0, z + 5); g.boss = b;
      $('soloBoss').hidden = false; $('soloBossName').textContent = `${b.d.n} · Nv ${LV + 4}`;
      banner('Chefe', b.d.n, true);
      spawnEnemy('esqueleto', -2.6, z); spawnEnemy('esqueleto', 2.6, z); return;
    }
    const n = Math.min(8, 3 + Math.floor(Math.random() * 3) + Math.floor(level / 2));
    for (let i = 0; i < n; i++) spawnEnemy(Math.random() < .3 ? 'harpia' : 'esqueleto', (Math.random() - .5) * 6.4, z + Math.random() * 6);
  }
  const alive = () => EN.filter(e => !e.dead);
  function nearestEnemy(maxD){ let best = null, bd = maxD; for (const e of EN){ if (e.dead) continue; const d = flatDist(e.pos, H.pos); if (d < bd){ bd = d; best = e; } } return best; }
  const countNear = (p, r) => EN.reduce((n, e) => n + (!e.dead && flatDist(e.pos, p) < r ? 1 : 0), 0);
  const eRad = e => e.d.boss ? 1.4 : .5;

  /* ---------- dano ---------- */
  function hitEnemy(e, mult, o = {}){
    if (e.dead) return 0;
    const crit = o.crit || Math.random() < H.crit;
    const d = Math.max(1, Math.round(H.atk * mult * (.9 + Math.random() * .2) * (crit ? 1.75 : 1) * 260 / (260 + e.def)));
    e.hp -= d; e.flash = 1; e.aggro = true; e.hitT = .16;
    if (o.kb){ v1.copy(e.pos).sub(o.from || H.pos); v1.y = 0; if (v1.lengthSq() < .0001) v1.set(0, 0, 1); v1.normalize().multiplyScalar(o.kb * (e.d.boss ? .12 : 1)); e.kb.add(v1); }
    dmgNum(e.pos, e.d.barY - .2, d, crit ? 'crit' : '');
    if (ehHades() && !o.semFaisca) fxImpacto(e.pos, e.d.boss ? 2 : 1.1, (e.d.boss ? 3.2 : 1.9) * (crit ? 1.35 : 1));
    fxBurst(v2.set(e.pos.x, 0, e.pos.z), ELEM[H.c.el].c, crit ? 16 : 9, crit ? 7 : 5, .26, .35, -9, .5, e.d.boss ? 2.6 : 1.1);
    H.energy = Math.min(100, H.energy + (o.en != null ? o.en : 2.5));
    if (crit) g.hitStop = Math.max(g.hitStop, .045);
    if (e.hp <= 0) killEnemy(e);
    return d;
  }
  function hitCircle(c, r, mult, o = {}){ let n = 0; for (const e of EN){ if (!e.dead && flatDist(e.pos, c) < r + eRad(e)){ hitEnemy(e, mult, Object.assign({from:c}, o)); n++; } } return n; }
  function hitCone(range, cosHalf, mult, o = {}){
    vFwd.set(Math.sin(H.yaw), 0, Math.cos(H.yaw)); let n = 0;
    for (const e of EN){ if (e.dead) continue; v1.copy(e.pos).sub(H.pos); v1.y = 0; const d = v1.length();
      if (d < range + eRad(e) && (d < .9 || v1.dot(vFwd) / d > cosHalf)){ hitEnemy(e, mult, o); n++; } }
    if (n){ g.hitStop = Math.max(g.hitStop, .03); g.shake = Math.max(g.shake, .06); }
    return n;
  }
  function killEnemy(e){
    e.dead = .001; g.kills++;
    const xp = (14 + level * 6) * e.d.xp, gold = Math.round((20 + level * 8) * e.d.xp * (.8 + Math.random() * .4));
    addXp(xp);
    if (e.bar){ e.bar.remove(); e.bar = null; }
    fxBurst(v1.set(e.pos.x, 0, e.pos.z), '#c9a0ff', e.d.boss ? 70 : 26, e.d.boss ? 10 : 5, .45, .9, -4, .7, e.d.boss ? 2.5 : 1);
    fxRing(v1, '#ffd27a', .4, e.d.boss ? 6 : 2.2, .5);
    dropOrb(e.pos, 'gold', gold);
    if (Math.random() < .14 || e.d.boss) dropOrb(e.pos, 'heal', .12);
    if (Math.random() < .22 || e.d.boss) dropOrb(e.pos, 'mat', e.d.boss ? 8 : 1 + (Math.random() < .3 ? 1 : 0));
    if (H.c.art === 'hades') dropOrb(e.pos, 'soul', .03); /* passiva: a alma do inimigo volta como cura */
    if (e.d.boss){
      g.bosses++; g.boss = null; $('soloBoss').hidden = true; banner('Chefe derrotado', `+${fmt(xp)} XP`, false);
      const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [0, 20, 40, 26, 12, 2])); g.items.push(it);
      dmgNum(e.pos, 4, `${it.name} (${RAR[it.r].n})`, 'loot'); g.shake = .6; g.hitStop = .15;
    } else if (Math.random() < .03){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [40, 32, 18, 8, 2, 0])); g.items.push(it); dmgNum(e.pos, 2.6, it.name, 'loot'); }
  }
  function addXp(v){
    g.xp[H.cid] = (g.xp[H.cid] || 0) + v;
    g.used.forEach(id => { if (id !== H.cid) g.xp[id] = (g.xp[id] || 0) + v * SOLO_XP_SHARE; });
  }
  function hurtHero(amount){
    if (H.iframe > 0 || H.dead) return;
    const d = Math.max(1, Math.round(amount * (.9 + Math.random() * .2) * 220 / (220 + H.def) * (H.guard > 0 ? .5 : 1)));
    H.hp -= d; H.flash = 1; H.energy = Math.min(100, H.energy + 2.5); g.shake = Math.max(g.shake, .14);
    dmgNum(H.pos, 2.2, d, 'hurt');
    if (H.hp <= 0){ H.hp = 0; H.dead = 2.6; H.act = null; banner('Herói caído', 'recuperando forças…', true); }
  }
  function revive(){
    H.hp = H.maxHp; H.iframe = 2; H.energy = Math.max(H.energy, 50); H.vis = true; H.reviveT = 1.1;
    fxPillar(H.pos, '#fff2b0', 1.6, 9, 1); fxRing(H.pos, '#ffe28a', .5, 7, .7);
    for (const e of EN){ if (!e.dead && flatDist(e.pos, H.pos) < 7){ v1.copy(e.pos).sub(H.pos).setY(0).normalize().multiplyScalar(9); e.kb.add(v1); } }
  }

  /* ---------- drops ---------- */
  const ORBS = [];
  const ORB_COL = {gold:'#ffd04a', heal:'#7dff9a', mat:'#9fc4ff', soul:'#b27cff'};
  function dropOrb(p, type, val){
    const s = glowSprite(ORB_COL[type], type === 'gold' ? .55 : .7); s.position.set(p.x, 1, p.z); scene.add(s);
    ORBS.push({s, type, val, t:0, vel:new T.Vector3((Math.random() - .5) * 4, 5 + Math.random() * 2, (Math.random() - .5) * 4)});
  }
  function updOrbs(dt){
    for (let i = ORBS.length - 1; i >= 0; i--){ const o = ORBS[i]; o.t += dt; const p = o.s.position;
      if (o.t < .5){ o.vel.y -= 14 * dt; p.addScaledVector(o.vel, dt); if (p.y < .35){ p.y = .35; o.vel.y *= -.4; } }
      else { v1.set(H.pos.x, 1.1 + H.y, H.pos.z).sub(p); const d = v1.length(); p.addScaledVector(v1.normalize(), Math.min(d, dt * (8 + o.t * 26)));
        if (d < .45){ scene.remove(o.s); o.s.material.dispose(); ORBS.splice(i, 1);
          if (o.type === 'gold'){ g.gold += o.val; dmgNum(H.pos, 2.4, `+${o.val} 🪙`, 'loot'); }
          if (o.type === 'heal' || o.type === 'soul'){ const h = Math.round(H.maxHp * o.val); H.hp = Math.min(H.maxHp, H.hp + h); dmgNum(H.pos, 2.2, '+' + fmt(h), 'heal'); fxRing(H.pos, ORB_COL[o.type], .3, 1.6, .4); }
          if (o.type === 'mat'){ g.mat += o.val; dmgNum(H.pos, 2.6, `+${o.val} minério`, 'loot'); }
          continue; } }
      o.s.scale.setScalar((o.type === 'gold' ? .55 : .7) * (1 + Math.sin(g.t * 10 + i) * .15));
    }
  }

  /* ---------- projéteis ---------- */
  const PROJ = [];
  const arrowWood = mat('#7a5530', {roughness:.7});
  function fireProj(dir, kind, mult, o = {}){
    const hex = ELEM[H.c.el].c, obj = new T.Group();
    if (kind === 'arrow'){ const sh = mesh(arrowG(), arrowWood, 0, 0, 0, obj, false); sh.rotation.x = Math.PI / 2; const tip = glowSprite(hex, .45); tip.position.z = .45; obj.add(tip); }
    else { obj.add(glowSprite(hex, 1.1)); obj.add(glowSprite('#ffffff', .4)); }
    obj.position.set(H.pos.x + dir.x * .6, 1.3 + H.y, H.pos.z + dir.z * .6); scene.add(obj);
    PROJ.push({obj, vel:dir.clone().setY(0).normalize().multiplyScalar(kind === 'arrow' ? 30 : 19), life:kind === 'arrow' ? .55 : .7, mult, kind, hex, pierce:!!o.pierce, hit:new Set(), aoe:o.aoe || 0, tr:0});
  }
  function updProj(dt){
    for (let i = PROJ.length - 1; i >= 0; i--){ const p = PROJ[i]; p.life -= dt; p.obj.position.addScaledVector(p.vel, dt);
      v1.copy(p.obj.position).add(p.vel); p.obj.lookAt(v1);
      p.tr -= dt; if (p.tr <= 0){ p.tr = .02; fxGlow(p.obj.position, p.hex, p.kind === 'arrow' ? .3 : .6, .22); }
      let done = p.life <= 0;
      for (const e of EN){ if (e.dead || p.hit.has(e)) continue;
        if (flatDist(e.pos, p.obj.position) < .7 + eRad(e)){ p.hit.add(e); hitEnemy(e, p.mult, {kb:p.kind === 'arrow' ? .8 : 1.4}); fxGlow(p.obj.position, p.hex, 1.4, .25);
          if (p.aoe){ hitCircle(p.obj.position, p.aoe, p.mult * .6); fxRing(p.obj.position, p.hex, .3, p.aoe + .5, .4); fxBurst(p.obj.position, p.hex, 22, 6, .4, .5); }
          if (!p.pierce){ done = true; break; } } }
      if (done){ scene.remove(p.obj); disposeTree(p.obj); PROJ.splice(i, 1); }
    }
  }

  /* ---------- temporizadores ---------- */
  const TIMERS = [];
  const later = (t, fn) => TIMERS.push({t, fn});
  function updTimers(dt){ for (let i = TIMERS.length - 1; i >= 0; i--){ TIMERS[i].t -= dt; if (TIMERS[i].t <= 0){ const f = TIMERS[i].fn; TIMERS.splice(i, 1); f(); } } }

  /* ---------- ações do herói ---------- */
  function faceTo(p){ H.yaw = Math.atan2(p.x - H.pos.x, p.z - H.pos.z); }
  function startAct(type, dur, upd, end, extra){ H.reviveT = 0; /* agir encerra a pose de ressurreição (antes ela escondia o golpe) */ H.act =Object.assign({type, t:0, dur, upd:upd || (() => {}), end}, extra || {}); return H.act; }
  function once(a, key, k, thr, fn){ if (!a[key] && k >= thr){ a[key] = true; fn(); } }
  /* Hades usa a paleta da Regalia: energia carmesim nos golpes */
  const hexE = () => H.c.art === 'hades' ? MODELOS_3D.hades.paleta.rubro : ELEM[H.c.el].c;
  function basicAttack(tgt){
    const k = H.kit; if (H.cd.atk > 0 || H.act || H.dead) return;
    if (tgt) faceTo(tgt.pos);
    H.cd.atk = k.rate; const idx = H.combo; H.combo = (H.combo + 1) % 3; H.comboT = 1.1;
    startAct('atk', k.rate * .85, a => { const kk = a.t / a.dur;
      once(a, 'hit', kk, .42, () => {
        if (k.basic === 'melee'){
          const mult = k.combo[idx], last = idx === 2;
          const acertou = hitCone(k.range + .4, last ? .35 : .5, mult, {kb:last ? 3 : .9, en:3});
          const tilt = idx === 0 ? .25 : idx === 1 ? 1.35 : .7;
          fxSlash(H.pos, H.yaw, tilt, hexE(), k.range * (last ? 1.15 : 1), last ? 2.8 : 2.3, .24);
          /* peso do golpe final: tremor e pausa só quando acerta (antes tremia até no vazio) */
          if (last){ fxRing(v1.set(H.pos.x + Math.sin(H.yaw) * 1.4, 0, H.pos.z + Math.cos(H.yaw) * 1.4), hexE(), .3, 2.4, .35);
            if (acertou){ g.shake = Math.max(g.shake, .14); g.hitStop = Math.max(g.hitStop, .05); } }
        } else {
          const t2 = tgt && !tgt.dead ? tgt.pos : null;
          v2.set(Math.sin(H.yaw), 0, Math.cos(H.yaw)); if (t2) v2.copy(t2).sub(H.pos).setY(0).normalize();
          fireProj(v2, k.basic, k.combo[idx] * (k.basic === 'arrow' ? 1 : 1.1), {pierce:idx === 2 && k.basic === 'arrow', aoe:idx === 2 && k.basic === 'orb' ? 2 : 0});
        }
      });
    }, null, {combo:idx});
  }
  function dash(dir){
    if (H.cd.dash > 0 || H.dead || (H.act && H.act.type !== 'atk')) return;
    H.cd.dash = 1.1; H.iframe = .35;
    const d = dir.clone().setY(0); if (d.lengthSq() < .01) d.set(Math.sin(H.yaw), 0, Math.cos(H.yaw)); d.normalize();
    H.yaw = Math.atan2(d.x, d.z);
    startAct('dash', .2, (a, dt) => { H.pos.addScaledVector(d, 30 * dt); fxGlow(v1.set(H.pos.x, 1, H.pos.z), hexE(), 1.2, .3);
      a.gt = (a.gt || 0) - dt; if (a.gt <= 0){ a.gt = .05; fxGhost(hexE(), .3, .45); } });
    fxRing(H.pos, '#ffffff', .2, 1.4, .3);
  }
  const SK = {
    spin(){ startAct('spin', .6, a => { const k = a.t / a.dur;
      once(a, 'h1', k, .25, () => { hitCircle(H.pos, 3.3, 1.5, {kb:2.2, en:4}); fxSlash(H.pos, H.yaw, .05, hexE(), 3.1, 5.8, .3, .9); fxRing(H.pos, hexE(), .5, 3.8, .4); g.shake = Math.max(g.shake, .15); });
      once(a, 'h2', k, .62, () => { hitCircle(H.pos, 3.3, 1.5, {kb:2.2, en:4}); fxSlash(H.pos, H.yaw + 1, .05, '#ffffff', 3.1, 5.8, .3, 1.1); fxBurst(H.pos, hexE(), 30, 7, .35, .5, -6, .3, .8); }); }); },
    charge(tgt){ const d = new T.Vector3(Math.sin(H.yaw), 0, Math.cos(H.yaw)); if (tgt) d.copy(tgt.pos).sub(H.pos).setY(0).normalize(); H.yaw = Math.atan2(d.x, d.z);
      const hitSet = new Set(); H.iframe = .45;
      startAct('dash', .28, (a, dt) => { H.pos.addScaledVector(d, 26 * dt); fxGlow(v1.set(H.pos.x, 1, H.pos.z), hexE(), 1.6, .35);
        a.gt = (a.gt || 0) - dt; if (a.gt <= 0){ a.gt = .05; fxGhost(hexE(), .35, .5); }
        for (const e of EN){ if (!e.dead && !hitSet.has(e) && flatDist(e.pos, H.pos) < 1.4 + eRad(e)){ hitSet.add(e); hitEnemy(e, 2.3, {kb:3.5, en:4}); } } },
        () => { fxSlash(H.pos, H.yaw, .6, hexE(), 2.4, 3, .3); fxBurst(H.pos, hexE(), 24, 6, .35, .45); g.shake = Math.max(g.shake, .2); }); },
    bash(){ startAct('bash', .45, a => { once(a, 'h', a.t / a.dur, .38, () => {
      hitCone(4.3, .55, 1.9, {kb:5, en:5}); fxSlash(H.pos, H.yaw, .02, hexE(), 4.2, 2, .35, .6);
      fxRing(v1.set(H.pos.x + Math.sin(H.yaw) * 1.5, 0, H.pos.z + Math.cos(H.yaw) * 1.5), '#ffffff', .4, 3.6, .4); g.shake = Math.max(g.shake, .25); }); });
      H.guard = 4; },
    volley(tgt){ if (tgt) faceTo(tgt.pos); startAct('cast', .42, a => { once(a, 'h', a.t / a.dur, .45, () => {
      for (let i = -2; i <= 2; i++){ const yy = H.yaw + i * .22; fireProj(v2.set(Math.sin(yy), 0, Math.cos(yy)), H.kit.basic, 1.15, {pierce:H.kit.basic === 'arrow'}); } }); }); },
    nova(tgt){ const p = tgt ? tgt.pos.clone() : new T.Vector3(H.pos.x + Math.sin(H.yaw) * 6, 0, H.pos.z + Math.cos(H.yaw) * 6); p.y = 0;
      if (tgt) faceTo(p); fxDisc(p, hexE(), 3.3, .38, .3);
      startAct('cast', .4);
      later(.38, () => { hitCircle(p, 3.3, 2.6, {kb:2.6, en:5}); fxPillar(p, hexE(), 1.8, 7, .6); fxRing(p, hexE(), .5, 4.2, .45); fxRing(p, '#ffffff', .3, 3, .3); fxBurst(p, hexE(), 40, 9, .45, .7, -8, .9, .4); g.shake = Math.max(g.shake, .22); }); },
    heal(){ startAct('cast', .5, a => { once(a, 'h', a.t / a.dur, .4, () => {
      const h = Math.round(H.maxHp * .25); H.hp = Math.min(H.maxHp, H.hp + h); dmgNum(H.pos, 2.3, '+' + fmt(h), 'heal');
      fxPillar(H.pos, '#7dff9a', 1.3, 6, .8); fxRing(H.pos, '#bfffc8', .4, 3.4, .5); fxBurst(H.pos, '#9dffb0', 30, 4, .35, .9, 3, 1, .3);
      hitCircle(H.pos, 3, 1, {kb:3}); }); }); },
    chains(){ const ts = alive().filter(e => flatDist(e.pos, H.pos) < 12).sort((x, y) => flatDist(x.pos, H.pos) - flatDist(y.pos, H.pos)).slice(0, 4);
      if (ts.length) faceTo(ts[0].pos);
      startAct('cast', .5); fxRing(H.pos, '#66D6C2', .3, 2.4, .4);
      ts.forEach((e, i) => later(i * .05, () => chainFx(e)));
      later(.24, () => ts.forEach(e => { if (e.dead) return; hitEnemy(e, 1.9, {en:4}); v2.copy(H.pos).sub(e.pos).setY(0); const d = v2.length();
        if (d > 1.6) e.kb.add(v2.multiplyScalar(Math.min(60, (d - 1.4) * 7) * (e.d.boss ? .08 : 1) / d)); fxBurst(e.pos, '#66D6C2', 14, 4, .35, .4, -6, .5, 1.1); })); },
    cerberus(tgt){ if (tgt) faceTo(tgt.pos); startAct('cast', .55, a => { once(a, 'h', a.t / a.dur, .3, () => {
      [-.45, 0, .45].forEach(off => { const yy = H.yaw + off; fxJet(yy, '#ff3d39'); fxJet(yy, '#c51f36', 22); fxGlow(v1.set(H.pos.x + Math.sin(yy) * .9, 0, H.pos.z + Math.cos(yy) * .9), '#ff6a50', 1.6, .35, 1.2); });
      hitCone(6.2, .62, 2.3, {kb:3, en:4}); g.shake = Math.max(g.shake, .3); }); }); },
  };
  const ULT = {
    judgment(){ const c = H.pos.clone().setY(0); H.iframe = 1.8; g.darkT = 2.3; runeFx(c, 7.5, 1.9); Object.assign(g, {cine:1.25, cineDur:1.25, cineFrom:-.9, cineTo:.55, cineR:3.9, cineY:1.6, cineH:1.5});
      startAct('raise', 1.0, a => { const k = a.t / a.dur; once(a, 's1', k, .1, () => soulsRise(c)); once(a, 's2', k, .45, () => soulsRise(c)); once(a, 's3', k, .72, () => fxPillar(c, '#c51f36', 1, 9, .5)); },
        () => { hitCircle(c, 7.5, 6.5, {kb:7, en:0}); fxPillar(c, '#c51f36', 3.4, 20, 1.2); fxPillar(c, '#ffffff', 1.4, 15, .6);
          fxRing(c, '#66D6C2', .5, 9.5, .8); fxRing(c, '#ff3d39', .5, 6.8, .6); fxRing(c, '#ffffff', .3, 4.6, .4);
          fxBurst(c, '#c51f36', 90, 13, .6, 1.2, -6, .9, .5); fxBurst(c, '#dce5ea', 40, 9, .4, .9, -8, .7, .4); soulsRise(c, 18);
          g.shake = .65; g.hitStop = .12; g.fov = 1; }); }, /* um pouco mais contido: o impacto continua forte sem borrar a leitura */
    leap(tgt){ const st = H.pos.clone(), end = tgt ? tgt.pos.clone().setY(0) : new T.Vector3(H.pos.x + Math.sin(H.yaw) * 5, 0, H.pos.z + Math.cos(H.yaw) * 5);
      faceTo(end); H.iframe = 1.1; fxDisc(end, '#ff5a3a', 5.5, .7, .28);
      startAct('leap', .72, a => { const k = a.t / a.dur; H.pos.lerpVectors(st, end, k); H.y = Math.sin(k * Math.PI) * 4.6; },
        () => { H.y = 0; hitCircle(end, 5.5, 5, {kb:6, en:0}); fxRing(end, hexE(), .5, 7, .6); fxRing(end, '#ffffff', .3, 5, .4); fxPillar(end, hexE(), 2.4, 12, .8);
          fxBurst(end, '#d9c8a8', 50, 11, .5, 1, -16, .9, .3); fxBurst(end, hexE(), 40, 8, .5, .8, -4, .6, 1); g.shake = .75; g.hitStop = .12; }); },
    shadow(){ const ts = alive().sort((x, y) => flatDist(x.pos, H.pos) - flatDist(y.pos, H.pos)).slice(0, 7); if (!ts.length) return;
      H.iframe = ts.length * .14 + .5; let last = -1;
      startAct('shadowU', ts.length * .14 + .25, a => { const i = Math.floor(a.t / .14);
        if (i !== last && i < ts.length){ last = i; const e = ts[i]; fxGlow(v1.set(H.pos.x, 1, H.pos.z), '#5a2a9a', 2.2, .5); fxGhost('#7a3aff', .5, .55);
          if (!e.dead){ v2.copy(e.pos).sub(H.pos).setY(0); const d = v2.length() || 1; H.pos.copy(e.pos).addScaledVector(v2, -(eRad(e) + .7) / d); H.pos.y = 0; faceTo(e.pos);
            hitEnemy(e, 2.6, {crit:true, kb:1.5, en:0}); fxSlash(H.pos, H.yaw, Math.random() * 1.4, i % 2 ? '#c9a0ff' : hexE(), 2.2, 2.6, .28); g.shake = Math.max(g.shake, .18); } }
        H.vis = Math.floor(a.t * 30) % 2 === 0; },
        () => { H.vis = true; fxBurst(H.pos, '#8a4aff', 40, 8, .45, .7); fxRing(H.pos, '#c9a0ff', .4, 4, .5); }); },
    rain(tgt){ const c = tgt ? tgt.pos.clone().setY(0) : new T.Vector3(H.pos.x + Math.sin(H.yaw) * 6, 0, H.pos.z + Math.cos(H.yaw) * 6);
      faceTo(c); startAct('cast', .45); fxDisc(c, hexE(), 4.6, 2.4, .2);
      for (let i = 0; i < 34; i++) later(.15 + i * .065, () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 4.5, p = new T.Vector3(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r);
        const ar = new T.Group(); const sh = mesh(arrowG(), arrowWood, 0, 0, 0, ar, false); sh.rotation.x = Math.PI / 2; const tp = glowSprite(hexE(), .6); tp.position.z = .45; ar.add(tp);
        ar.position.set(p.x - 1.5, 11, p.z - 2); addFx(ar, .22, k => { ar.position.set(p.x - 1.5 * (1 - k), 11 * (1 - k) + .2, p.z - 2 * (1 - k)); ar.lookAt(p.x, 0, p.z); });
        later(.22, () => { fxGlow(p, hexE(), 1.2, .25, .3); fxBurst(p, hexE(), 6, 3, .25, .3, -6, .8, .2); }); });
      for (let i = 0; i < 9; i++) later(.3 + i * .25, () => { hitCircle(c, 4.6, .55, {en:0, kb:.3}); }); },
    meteor(tgt){ const c = tgt ? tgt.pos.clone().setY(0) : new T.Vector3(H.pos.x + Math.sin(H.yaw) * 6, 0, H.pos.z + Math.cos(H.yaw) * 6);
      faceTo(c); startAct('cast', .6);
      for (let i = 0; i < 7; i++) later(.12 + i * .22, () => { const ts = alive(); const base = ts.length ? pick(ts).pos : c; const p = new T.Vector3(base.x + (Math.random() - .5) * 2, 0, base.z + (Math.random() - .5) * 2);
        fxDisc(p, hexE(), 2.6, .45, .3);
        const m = new T.Group(); m.add(glowSprite(hexE(), 2.4)); m.add(glowSprite('#ffffff', .9));
        addFx(m, .45, k => { m.position.set(p.x - 7 * (1 - k), 16 * (1 - k) + .3, p.z - 5 * (1 - k)); fxGlow(m.position, hexE(), 1.4, .3); });
        later(.45, () => { hitCircle(p, 2.6, 2.4, {kb:3, en:0}); fxRing(p, hexE(), .4, 3.6, .45); fxPillar(p, hexE(), 1.2, 5, .5); fxBurst(p, hexE(), 36, 10, .5, .7, -12, .8, .3); g.shake = Math.max(g.shake, .35); }); }); },
    sanct(){ const c = H.pos.clone().setY(0); startAct('cast', .5); fxPillar(c, '#fff2b0', 2.2, 14, 1.2);
      const disc = new T.Mesh(discG(), addMat('#ffe9a0', .35)); disc.rotation.x = -Math.PI / 2; disc.position.set(c.x, .05, c.z); disc.scale.setScalar(5);
      addFx(disc, 4.2, k => { disc.material.opacity = .35 * (1 - k) + Math.sin(k * 50) * .05; });
      for (let i = 0; i < 8; i++) later(.3 + i * .5, () => { if (flatDist(H.pos, c) < 5){ const h = Math.round(H.maxHp * .05); H.hp = Math.min(H.maxHp, H.hp + h); dmgNum(H.pos, 2.3, '+' + fmt(h), 'heal'); }
        hitCircle(c, 5, .95, {en:0, kb:.6}); fxRing(c, '#fff2b0', .5, 5.2, .45); fxBurst(c, '#fff2b0', 18, 3, .35, .8, 2.5, 1, .2); }); },
  };
  function castSkill(slot, tgt){
    const s = H.kit[slot]; if (H.cd[slot] > 0 || H.act || H.dead) return false;
    H.cd[slot] = s.cd; SK[s.id](tgt); dmgNum(H.pos, 2.9, s.n, 'skill'); return true;
  }
  function castUlt(tgt){
    if (H.energy < 100 || H.act || H.dead) return false;
    const u = H.kit.ult; if (u.id === 'shadow' && !alive().length) return false;
    H.energy = 0;
    const cut = $('soloCut'); cut.className = 'cutin ci-hero'; cut.style.setProperty('--ec', hexE());
    cut.innerHTML = `<div class="ci-band"></div><div class="ci-art">${heroSVG(H.c, tier(H.cid))}</div><div class="ci-txt"><small>${H.c.n}</small><b>${u.n}</b></div>`;
    void cut.offsetWidth; cut.classList.add('on'); setTimeout(() => cut.classList.remove('on'), 950);
    g.slowT = .55; Object.assign(g, {cine:.95, cineDur:.95, cineFrom:-1.1, cineTo:-.35, cineR:3.4, cineY:1.4, cineH:1.75});
    fxPillar(H.pos, hexE(), 1.2, 6, .6); fxRing(H.pos, hexE(), .3, 3, .5);
    ULT[u.id](tgt); return true;
  }

  /* ---------- controle: teclado, direcional e botões ---------- */
  const keys = {};
  const joy = {active:false, x:0, y:0, id:null};
  function inputVec(){
    let x = 0, z = 0;
    if (keys.KeyW || keys.ArrowUp) z += 1; if (keys.KeyS || keys.ArrowDown) z -= 1; if (keys.KeyA || keys.ArrowLeft) x += 1; if (keys.KeyD || keys.ArrowRight) x -= 1;
    if (joy.active){ x -= joy.x; z -= joy.y; }
    vIn.set(x, 0, z); if (vIn.lengthSq() > 1) vIn.normalize(); return vIn;
  }
  function doAction(a){
    if (H.dead) return; const tgt = nearestEnemy(H.kit.basic === 'melee' ? 6 : H.kit.range + 4);
    if (a === 'atk'){ if (H.kit.basic === 'melee' && tgt && flatDist(tgt.pos, H.pos) > H.kit.range + 1.2) basicAttack(null); else basicAttack(tgt); }
    else if (a === 's1' || a === 's2') castSkill(a, tgt || nearestEnemy(14));
    else if (a === 'ult') castUlt(tgt || nearestEnemy(14));
    else if (a === 'dash'){ const v = inputVec(); dash(v.lengthSq() > .01 ? v : v2.set(Math.sin(H.yaw), 0, Math.cos(H.yaw))); }
  }
  const kd = e => {
    if (!SG || e.repeat && e.code !== 'KeyJ') return;
    keys[e.code] = true;
    if (e.code === 'KeyK') doAction('s1'); if (e.code === 'KeyL') doAction('s2'); if (e.code === 'KeyU' || e.code === 'KeyI') doAction('ult');
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doAction('dash'); if (e.code === 'KeyT') toggleAuto();
    if (e.code === 'Escape') exitSolo();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  };
  const ku = e => { keys[e.code] = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const joyEl = $('soloJoy'), knob = joyEl.querySelector('i');
  function joyMove(e){ const r = joyEl.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const m = Math.hypot(dx, dy), mx = r.width / 2 - 12;
    if (m > mx){ dx *= mx / m; dy *= mx / m; } joy.x = dx / mx; joy.y = dy / mx; knob.style.transform = `translate(${dx}px,${dy}px)`; }
  joyEl.onpointerdown = e => { joy.active = true; joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (_){} joyMove(e); };
  joyEl.onpointermove = e => { if (joy.active && e.pointerId === joy.id) joyMove(e); };
  joyEl.onpointerup = joyEl.onpointercancel = joyEl.onlostpointercapture = () => { joy.active = false; joy.x = joy.y = 0; knob.style.transform = ''; };

  /* ---------- HUD ---------- */
  function buildHud(){
    const c = H.c, k = H.kit;
    $('soloHero').style.setProperty('--ec', ELEM[c.el].c);
    $('soloHero').innerHTML = `<div class="sl-face">${heroSVG(c, {tier:tier(H.cid), head:true})}</div>
      <div class="sl-bars"><b>${c.n}</b> <small>Nv ${S.owned[H.cid].lvl} · ${CLASSES[c.cls]}</small>
      <div class="sl-hp"><i id="slHp"></i><span id="slHpT"></span></div><div class="sl-en"><i id="slEn"></i></div><div class="sl-xp"><i id="slXp"></i></div><small id="slXpT"></small></div>`;
    $('soloSkills').innerHTML = `
      <button class="sk sk-atk" data-a="atk"><b>Atacar</b><em>J</em></button>
      <button class="sk sk-s1" data-a="s1"><div class="cd"></div><b>${k.s1.n}</b><span class="cdt"></span><em>K</em></button>
      <button class="sk sk-s2" data-a="s2"><div class="cd"></div><b>${k.s2.n}</b><span class="cdt"></span><em>L</em></button>
      <button class="sk sk-ult" data-a="ult"><div class="cd"></div><b>${k.ult.n}</b><em>U</em></button>
      <button class="sk sk-dash" data-a="dash"><div class="cd"></div><b>Esquiva</b><em>Shift</em></button>`;
    $('soloSkills').querySelectorAll('.sk').forEach(b => {
      b.onpointerdown = e => { e.preventDefault(); const a = b.dataset.a; if (a === 'atk') g.holdAtk = true; doAction(a); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (b.dataset.a === 'atk') g.holdAtk = false; };
    });
    $('soloParty').innerHTML = g.used.map(id => { const h = C(id); return `<button class="sp-i ${id === H.cid ? 'on' : ''}" style="--ec:${ELEM[h.el].c}" title="Trocar para ${h.n}" onclick="soloSwap('${id}')">${heroSVG(h, {tier:tier(id), head:true})}</button>`; }).join('')
      + `<button class="sp-add" onclick="soloOpenPicker()" title="Trocar por outro herói da coleção">Trocar</button>`;
    $('soloAuto').classList.toggle('on', g.auto); $('soloQ').textContent = g.quality;
  }
  const skBtns = () => $('soloSkills').querySelectorAll('.sk');
  function updHud(){
    $('slHp').style.width = H.hp / H.maxHp * 100 + '%'; $('slHpT').textContent = `${fmt(H.hp)} / ${fmt(H.maxHp)}`;
    $('slEn').style.width = H.energy + '%';
    const o = S.owned[H.cid], need = soloXpNeed(o.lvl), cur = (o.xp || 0) + (g.xp[H.cid] || 0);
    $('slXp').style.width = Math.min(100, cur / need * 100) + '%'; $('slXpT').textContent = `+${fmt(Math.round(g.xp[H.cid] || 0))} XP nesta expedição`;
    skBtns().forEach(b => { const a = b.dataset.a; const cd = b.querySelector('.cd'), ct = b.querySelector('.cdt');
      if (a === 's1' || a === 's2'){ const left = H.cd[a]; cd.style.setProperty('--p', left / H.kit[a].cd); ct.textContent = left > 0 ? Math.ceil(left) : ''; }
      if (a === 'dash') cd.style.setProperty('--p', H.cd.dash / 1.1);
      if (a === 'ult'){ cd.style.setProperty('--p', 1 - H.energy / 100); b.classList.toggle('ready', H.energy >= 100); } });
    const toBoss = g.boss ? 'Chefe em combate' : `Chefe em ${5 - (g.groups % 5)} grupo(s)`;
    $('soloInfo').innerHTML = `<b>Percurso · Nível ${level}</b><small>${Math.floor(g.dist)} m · ${g.kills} abates · 🪙 ${fmt(g.gold)} · ${toBoss}</small>`;
    if (g.boss) $('soloBossHp').style.width = Math.max(0, g.boss.hp / g.boss.maxHp * 100) + '%';
  }
  function updBars(){
    for (const e of EN){ if (!e.bar) continue;
      v2.set(e.pos.x, e.d.barY + (e.d.fly ? .2 : 0), e.pos.z); toScreen(v2, scr);
      if (scr.z > 1 || e.dead){ e.bar.style.display = 'none'; continue; }
      e.bar.style.display = ''; e.bar.style.transform = `translate(${scr.x}px,${scr.y}px) translate(-50%,-50%)`; e.bar.firstChild.style.width = Math.max(0, e.hp / e.maxHp * 100) + '%'; }
  }
  function banner(title, sub, red){ const b = $('soloBanner'); b.className = 'solo-banner' + (red ? ' red' : ''); b.innerHTML = `<b>${title}</b><small>${sub || ''}</small>`; void b.offsetWidth; b.classList.add('on'); }

  /* ---------- IA do herói (modo AUTO) ---------- */
  function useful(s, near, dist){
    if (s.id === 'heal') return H.hp / H.maxHp < .7 || countNear(H.pos, 3) >= 2;
    if (s.id === 'spin' || s.id === 'bash') return countNear(H.pos, 3.4) >= 1;
    if (s.id === 'charge') return dist < 8 && dist > 1.2;
    if (s.id === 'chains') return dist < 11;
    if (s.id === 'cerberus') return dist < 5.5;
    return dist < H.kit.range + 1;
  }
  function autoBrain(near, move){
    if (!near){ move.set(-H.pos.x * .2, 0, 1).normalize(); return; }
    const dist = flatDist(near.pos, H.pos);
    if (H.energy >= 100 && (countNear(H.pos, 7) >= 3 || g.boss)){ if (castUlt(near)) return; }
    if (H.cd.s1 <= 0 && useful(H.kit.s1, near, dist) && castSkill('s1', near)) return;
    if (H.cd.s2 <= 0 && useful(H.kit.s2, near, dist) && castSkill('s2', near)) return;
    const th = EN.find(e => !e.dead && e.state === 'wind' && e.wind < .32 && flatDist(e.pos, H.pos) < e.d.range + (e.d.boss ? 3.2 : .8));
    if (th && H.cd.dash <= 0 && Math.random() < (th.d.boss ? .9 : .3)){ v2.copy(H.pos).sub(th.pos).setY(0).normalize(); v2.x += (Math.random() - .5); dash(v2); return; }
    const want = H.kit.basic === 'melee' ? H.kit.range * .85 : H.kit.range * .8;
    if (dist > want) move.copy(near.pos).sub(H.pos).setY(0).normalize();
    else if (H.kit.basic !== 'melee' && dist < 3.2) move.copy(H.pos).sub(near.pos).setY(0).normalize().multiplyScalar(.6);
    else basicAttack(near);
  }

  /* ---------- atualização ---------- */
  function heroUpdate(dt){
    const k = H.kit;
    for (const key in H.cd) H.cd[key] = Math.max(0, H.cd[key] - dt);
    H.iframe = Math.max(0, H.iframe - dt); H.guard = Math.max(0, H.guard - dt); H.flash = Math.max(0, H.flash - dt * 5); H.reviveT = Math.max(0, (H.reviveT || 0) - dt);
    H.comboT -= dt; if (H.comboT <= 0) H.combo = 0;
    if (H.dead){ H.dead -= dt; if (H.dead <= 0){ H.dead = 0; revive(); } animHero(dt); return; }
    const near = nearestEnemy(16);
    if (!near) H.hp = Math.min(H.maxHp, H.hp + H.maxHp * .05 * dt);
    if (H.act){ const a = H.act; a.t += dt; a.upd(a, dt); if (a.t >= a.dur && H.act === a){ H.act = null; if (a.end) a.end(); } }
    vMove.set(0, 0, 0);
    const mv = inputVec();
    if (!H.act && !g.intro){ if (mv.lengthSq() > .01) vMove.copy(mv); else if (g.auto) autoBrain(near, vMove); }
    if (vMove.lengthSq() > .0001 && !H.act){
      H.pos.addScaledVector(vMove, k.speed * dt * Math.min(1, vMove.length() + .2));
      H.yaw = lerpAng(H.yaw, Math.atan2(vMove.x, vMove.z), Math.min(1, dt * 14)); H.moveAmt = Math.min(1, H.moveAmt + dt * 6);
    } else H.moveAmt = Math.max(0, H.moveAmt - dt * 7);
    H.pos.x = clamp(H.pos.x, -4.2, 4.2);
    g.dist = Math.max(g.dist, H.pos.z);
    animHero(dt);
  }
  /* ações do Percurso → estados da máquina de animação (modelo do personagem-piloto) */
  const ATO_ESTADO = {atk:['attack'], dash:['dodge'], spin:['skill', 2], cast:['skill', 0], raise:['skill', 1], leap:['skill', 1], bash:['attack', 0], shadowU:['attack', 2]};
  function animHeroRig(dt){
    const m = H.m, a = H.act, an = m.anim, o = {};
    let est = 'idle', vari = 0;
    if (H.dead){ est = 'death'; o.k = 1 - H.dead / 2.6; }
    else if (H.reviveT > 0){ est = 'revive'; o.k = 1 - H.reviveT / 1.1; }
    else if (a && ATO_ESTADO[a.type]){ [est, vari] = ATO_ESTADO[a.type]; if (a.type === 'atk') vari = a.combo || 0; o.k = Math.min(1, a.t / a.dur); }
    else if (H.moveAmt > .55) est = 'run'; else if (H.moveAmt > .08) est = 'walk';
    an.definir(est, {variante:vari || 0, reiniciar:!!a && m.ultAto !== a, depois:null});
    m.ultAto = a;
    if (H.flash > (m.ultFlash || 0) + .5) an.dano(); m.ultFlash = H.flash;
    o.vel = .75 + H.moveAmt * .3;
    o.trilha = (est === 'attack' || (est === 'skill' && vari === 2)) && o.k > .25 && o.k < .74;
    m.root.position.set(H.pos.x, H.y, H.pos.z); m.root.rotation.y = H.yaw; m.root.visible = H.vis;
    m.rig.update(dt, o);
    const f = H.flash; m.mats.forEach(x => { if (!x.emissive) return; if (!x.userData.be) x.userData.be = x.emissive.clone(); x.emissive.copy(x.userData.be); if (f > 0) x.emissive.r += f * .9, x.emissive.g += f * .08, x.emissive.b += f * .05; });
    m.bubble.visible = H.guard > 0; if (H.guard > 0) m.bubble.material.opacity = .18 + Math.sin(g.t * 8) * .06;
  }
  function animHero(dt){
    if (H.m.rig){ animHeroRig(dt); return; }
    const m = H.m, run = H.moveAmt;
    H.runPhase += dt * 11 * (run > .05 ? 1 : 0);
    const sw = Math.sin(H.runPhase) * .9 * run;
    let lR = sw, lL = -sw, aR = -sw * .6 - .25, aL = sw * .6 - .1, zR = 0, zL = 0, fR = -.3, fL = -.3, tw = 0, lean = run * .14, spin = 0;
    let bob = Math.abs(Math.sin(H.runPhase)) * .07 * run + Math.sin(g.t * 2.2) * .012;
    const cls = H.c.cls;
    if (cls === 'tanque' || cls === 'guerreiro'){ aL = -.55 + sw * .2; fL = -1.0; }
    if (cls === 'mago' || cls === 'curandeiro'){ aR = -.18 - sw * .3; fR = -.75; }
    if (cls === 'arqueiro'){ aL = -.3 + sw * .4; }
    const a = H.act;
    if (a){ const k = Math.min(1, a.t / a.dur);
      if (a.type === 'atk'){
        if (H.kit.basic === 'melee'){ const w = Math.min(1, k / .4), s = k < .4 ? 0 : Math.min(1, (k - .4) / .25);
          if (a.combo === 0){ aR = -1.35; zR = -1.1 * w + 2.1 * s; tw = .55 * w - 1.1 * s; fR = -.5; }
          else if (a.combo === 1){ aR = -2.8 * w + 2.4 * s; fR = -.3 + .2 * s; tw = -.2 * w + .3 * s; lean += .2 * s; }
          else { aR = -1.2 - .3 * w + .2 * s; fR = -1.7 * w + 1.7 * s; tw = .7 * w - .8 * s; lean += .3 * s; }
          if (cls === 'assassino'){ aL = aR * .9; fL = fR; zL = -zR; }
        } else if (H.kit.basic === 'arrow'){ aL = -1.5; fL = 0; zL = .3; aR = -1.45; fR = -1.9 + Math.min(1, k * 1.6) * .9; tw = -.35; }
        else { aR = -.3 - 1.6 * Math.sin(k * Math.PI); fR = -.4; }
      } else if (a.type === 'spin'){ spin = k * Math.PI * 4; aR = -1.45; zR = -.8; aL = -1.1; }
      else if (a.type === 'cast'){ const r = Math.sin(Math.min(1, k * 1.6) * Math.PI / 2); aR = -2.5 * r; aL = -2.2 * r; fR = fL = -.2; lean -= .1 * r; }
      else if (a.type === 'raise'){ const r = Math.min(1, k * 2.2); aR = -3.05 * r; aL = -2.5 * r; fR = fL = -.1; lean = -.18 * r; bob += Math.sin(k * Math.PI) * .12; }
      else if (a.type === 'bash'){ aL = -1.7 * Math.min(1, k / .35); fL = -.2; tw = -.45; lean += .25; }
      else if (a.type === 'dash'){ lean = .6; aR = .7; aL = .7; lR = -.7; lL = .5; }
      else if (a.type === 'leap'){ aR = -2.9; aL = -2.5; lR = -.9; lL = -.4; lean = .25; }
      else if (a.type === 'shadowU'){ aR = -1.4; zR = 1; aL = -1.2; lean = .4; }
    }
    if (H.dead){ lean = -1.45; lR = lL = -.2; aR = aL = -.4; }
    m.legs[0].rotation.x = lR; m.legs[1].rotation.x = lL;
    m.armR.rotation.set(aR, 0, zR); m.armL.rotation.set(aL, 0, zL); m.armR.userData.fore.rotation.x = fR; m.armL.userData.fore.rotation.x = fL;
    m.torso.rotation.y = tw; m.hip.rotation.x = lean; m.hip.position.y = (m.hipY || .95) + bob - (H.dead ? .7 : 0);
    m.root.position.set(H.pos.x, H.y, H.pos.z); m.root.rotation.y = H.yaw + spin; m.root.visible = H.vis;
    const pos = m.capeG.attributes.position, base = m.capeBase, amt = .1 + run * .38 + (a && (a.type === 'dash' || a.type === 'leap') ? .45 : 0);
    const cl = m.capeLen || 1.05;
    for (let i = 0; i < pos.count; i++){ const v = Math.max(0, -base[i * 3 + 1] / cl);
      pos.array[i * 3 + 2] = base[i * 3 + 2] - Math.pow(v, 1.4) * amt * (1 + .28 * Math.sin(g.t * 9 + v * 6 + base[i * 3] * 4));
      pos.array[i * 3] = base[i * 3] * (1 + v * .18); }
    pos.needsUpdate = true; m.capeG.computeVertexNormals();
    const f = H.flash; m.mats.forEach(x => { if (!x.emissive) return; if (!x.userData.be) x.userData.be = x.emissive.clone(); x.emissive.copy(x.userData.be); if (f > 0) x.emissive.r += f * .9, x.emissive.g += f * .08, x.emissive.b += f * .05; });
    if (m.extra){ const X = m.extra, t = g.t;
      X.strands.forEach((s, j) => { const p = s.g.attributes.position, b = s.base;
        for (let i = 0; i < p.count; i++){ const v = Math.max(0, -b[i * 3 + 1] / s.len);
          p.array[i * 3 + 2] = b[i * 3 + 2] - Math.pow(v, 1.3) * (.05 + run * .3) * (1 + .3 * Math.sin(t * 8 + v * 5 + j));
          p.array[i * 3] = b[i * 3] + Math.sin(t * 3 + j + v * 3) * .025 * v; }
        p.needsUpdate = true; });
      X.rune.rotation.z += dt * .6; X.rune.material.opacity = .35 + Math.sin(t * 3) * .1;
      X.wisps.forEach((w, i) => { const u = w.userData; u.a += dt * (1.1 + i * .15); w.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(t * 2 + i) * .15, Math.sin(u.a) * u.r); });
      for (let i = 0; i < X.ep.length / 3; i++){ X.ep[i * 3 + 1] += dt * (.5 + (i % 5) * .15);
        if (X.ep[i * 3 + 1] > 2.4){ X.ep[i * 3 + 1] = 0; X.ep[i * 3] = (Math.random() - .5) * 1.6; X.ep[i * 3 + 2] = (Math.random() - .5) * 1.6; } }
      X.eg.attributes.position.needsUpdate = true;
      X.flame.scale.setScalar(.55 * (1 + Math.sin(t * 9) * .15));
      /* asas: respiram parado, recolhem correndo, abrem no especial */
      const spread = a && a.type === 'raise' ? -.35 : a && (a.type === 'dash' || a.type === 'leap') ? .9 : .45 + run * .35 + Math.sin(t * 1.6) * .06;
      X.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.y += (s * spread - w.rotation.y) * Math.min(1, dt * 6); w.rotation.x = a && a.type === 'raise' ? -.25 : Math.sin(t * 1.6 + i) * .04; });
      /* postura de rei: flutua levemente quando parado */
      if (!H.dead) m.root.position.y += (1 - run) * (.07 + Math.sin(t * 1.8) * .04);
    }
    m.bubble.visible = H.guard > 0; if (H.guard > 0) m.bubble.material.opacity = .18 + Math.sin(g.t * 8) * .06;
    if (m.orb) m.orb.scale.setScalar(1 + Math.sin(g.t * 6) * .12);
  }
  function updEnemies(dt){
    for (const e of EN){
      if (e.dead){ e.dead += dt; const k = Math.min(1, e.dead / .45);
        e.hip.rotation.x = -k * 1.35; e.root.position.y = -Math.max(0, e.dead - .5) * 1.4;
        if (e.dead > .5) e.mats.forEach(m => { m.transparent = true; m.opacity = Math.max(0, 1 - (e.dead - .5) / .6); });
        if (e.dead > 1.15) e.remove = true; continue; }
      if (e.spawnT < .55){ e.spawnT += dt; const k = Math.min(1, e.spawnT / .55); e.root.position.y = -2.2 * (1 - k) * (1 - k) + (e.wings ? .35 : 0); e.root.rotation.y = e.yaw; continue; }
      v1.copy(H.pos).sub(e.pos); v1.y = 0; const dist = v1.length();
      if (!e.aggro && dist < 15) e.aggro = true;
      e.cd -= dt; e.t += dt;
      if (e.kb.lengthSq() > .0004){ e.pos.addScaledVector(e.kb, dt); e.kb.multiplyScalar(Math.max(0, 1 - dt * 7)); }
      let moving = false;
      if (e.state === 'wind'){ e.wind -= dt; e.yaw = lerpAng(e.yaw, Math.atan2(v1.x, v1.z), Math.min(1, dt * 6));
        if (e.wind <= 0){ e.state = 'strike'; e.t = 0; e.cd = e.d.cd + Math.random() * .4;
          if (e.d.boss){ const p = e.alvo ? v2.copy(e.alvo) : v2.set(e.pos.x + Math.sin(e.yaw) * 2.4, 0, e.pos.z + Math.cos(e.yaw) * 2.4); /* acerta onde o aviso foi desenhado */
            fxRing(p, '#ffb070', .5, 5, .5); fxBurst(p, '#c9a77d', 40, 9, .5, .8, -14, .8, .3); g.shake = Math.max(g.shake, .5);
            if (flatDist(H.pos, p) < 4.3) hurtHero(e.atk); }
          else if (dist < e.d.range + .7) hurtHero(e.atk); } }
      else if (e.state === 'strike'){ if (e.t > .38) e.state = 'idle'; }
      else if (e.aggro && !H.dead){
        e.yaw = lerpAng(e.yaw, Math.atan2(v1.x, v1.z), Math.min(1, dt * 7));
        if (dist > e.d.range){ e.pos.addScaledVector(v1, e.d.spd * dt / dist); moving = true; e.state = 'move'; }
        else { e.state = 'idle'; if (e.cd <= 0){ e.state = 'wind'; e.wind = e.d.wind;
          if (e.d.boss){ e.alvo = (e.alvo || new T.Vector3()).set(e.pos.x + Math.sin(e.yaw) * 2.4, 0, e.pos.z + Math.cos(e.yaw) * 2.4); fxDisc(e.alvo, '#ff3a2a', 4.3, e.d.wind, .3); } } }
      }
      for (const o of EN){ if (o === e || o.dead) continue; const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, d2 = dx * dx + dz * dz, min = eRad(e) + eRad(o) + .3;
        if (d2 < min * min && d2 > .0001){ const d = Math.sqrt(d2), push = (min - d) * .5; e.pos.x += dx / d * push; e.pos.z += dz / d * push; } }
      if (dist < eRad(e) + .55 && dist > .001){ e.pos.addScaledVector(v1, -(eRad(e) + .55 - dist) / dist); }
      e.pos.x = clamp(e.pos.x, -4.6, 4.6);
      e.root.rotation.y = e.yaw;
      e.walk += dt * (moving ? 9 : 0);
      const sw = Math.sin(e.walk) * (moving ? .8 : 0);
      if (e.legs){ e.legs[0].rotation.x = sw; e.legs[1].rotation.x = -sw; }
      if (e.wings){ const fl = Math.sin(g.t * 13 + e.ph); e.wings[0].rotation.z = -.2 - fl * .6; e.wings[1].rotation.z = .2 + fl * .6; e.root.position.y = .35 + Math.sin(g.t * 3 + e.ph) * .2; }
      if (e.armR){ let ar = -.3 - sw * .5;
        if (e.state === 'wind') ar = -2.6 * Math.min(1, 1 - e.wind / e.d.wind);
        else if (e.state === 'strike') ar = -2.6 + Math.min(1, e.t / .15) * 2.9;
        e.armR.rotation.x = ar; if (e.armL) e.armL.rotation.x = -.6 + sw * .4; }
      if (e.wings && e.state === 'wind') e.hip.rotation.x = -.5; else if (e.wings && e.state === 'strike') e.hip.rotation.x = .6 * Math.max(0, 1 - e.t / .3); else if (e.wings) e.hip.rotation.x = .15;
      if (!e.wings) e.hip.rotation.x = 0;
      if (e.hitT > 0){ e.hitT = Math.max(0, e.hitT - dt); e.hip.rotation.x -= .5 * (e.hitT / .16); }
      e.flash = Math.max(0, e.flash - dt * 7);
      e.mats.forEach(m => { if (m.emissive) m.emissive.setRGB(e.flash * .85, e.flash * .85, e.flash * .85); });
      if (e.state === 'wind' && !e.d.boss){ const w = .5 + Math.sin(g.t * 40) * .5; e.mats.forEach(m => { if (m.emissive) m.emissive.setRGB(.5 * w + e.flash * .8, .05 * w + e.flash * .8, e.flash * .8); }); }
      if (H.pos.z - e.pos.z > 26) e.remove = true;
    }
    for (let i = EN.length - 1; i >= 0; i--){ const e = EN[i]; if (!e.remove) continue;
      scene.remove(e.root); e.mats.forEach(m => m.dispose()); if (e.bar) e.bar.remove();
      if (g.boss === e){ g.boss = null; $('soloBoss').hidden = true; }
      EN.splice(i, 1); }
  }
  function spawnLogic(){
    if (!g.boss && H.pos.z > g.nextSpawn - 20 && alive().length < 9){ spawnGroup(g.nextSpawn); g.nextSpawn += 24 + Math.random() * 8; }
  }
  const camPos = new T.Vector3(1.2, 6, -8.4), camLook = new T.Vector3(0, 1.3, 3.2);
  function updCamera(rdt){
    g.camZoom += (g.camZoomT - g.camZoom) * Math.min(1, rdt * 4);
    g.fov = Math.max(0, (g.fov || 0) - rdt * 1.6);
    const fv = 46 + Math.sin(Math.min(1, g.fov) * Math.PI) * 9;
    if (Math.abs(camera.fov - fv) > .05){ camera.fov = fv; camera.updateProjectionMatrix(); }
    if (g.cine > 0){ /* câmera cinematográfica: gira para mostrar o herói de frente (entrada e especial) */
      g.cine = Math.max(0, g.cine - rdt); const k = 1 - g.cine / g.cineDur, s = k * k * (3 - 2 * k), phi = g.cineFrom + (g.cineTo - g.cineFrom) * s, R = g.cineR || 3.6;
      v1.set(H.pos.x + Math.sin(H.yaw + phi) * R, 1.75 + H.y * .5, H.pos.z + Math.cos(H.yaw + phi) * R);
      v1.y = (g.cineH || 1.75) + H.y * .5;
      camPos.lerp(v1, 1 - Math.exp(-rdt * 7)); v2.set(H.pos.x, (g.cineY || 1.4) + H.y * .7, H.pos.z); camLook.lerp(v2, 1 - Math.exp(-rdt * 9));
      camera.position.copy(camPos);
      if (g.shake > .001){ camera.position.x += (Math.random() - .5) * g.shake; camera.position.y += (Math.random() - .5) * g.shake; g.shake = Math.max(0, g.shake - rdt * 2.6); }
      camera.lookAt(camLook);
      sun.position.copy(H.pos).add(SUN_OFF); sun.target.position.copy(H.pos); rim.position.set(H.pos.x + 2.5, 3.2, H.pos.z - 2.5);
      if (g.cine <= 0) g.intro = false;
      return;
    }
    const z = g.camZoom; v1.set(H.pos.x * .6 + 1.2 * z, 6 * z + H.y * .4, H.pos.z - 8.4 * z);
    camPos.lerp(v1, 1 - Math.exp(-rdt * 5));
    v2.set(H.pos.x * .8, 1.25 + H.y * .4, H.pos.z + 3.2); camLook.lerp(v2, 1 - Math.exp(-rdt * 8));
    camera.position.copy(camPos);
    if (g.shake > .001){ camera.position.x += (Math.random() - .5) * g.shake; camera.position.y += (Math.random() - .5) * g.shake; g.shake = Math.max(0, g.shake - rdt * 2.6); }
    camera.lookAt(camLook);
    sun.position.copy(H.pos).add(SUN_OFF); sun.target.position.copy(H.pos);
    rim.position.set(H.pos.x + 2.5, 3.2, H.pos.z - 2.5);
  }

  /* ---------- laço principal ---------- */
  let last = performance.now();
  function frame(now){
    if (g.over) return;
    g.raf = requestAnimationFrame(frame);
    if (pularQuadro(g, now)) return;
    const raw = Math.max(0, (now - last) / 1000), rdt = Math.min(.05, raw); last = now;
    if (g.quality === 'Auto' && dyn.amostra(raw)) applySize();
    g.fpsN++; g.fpsT += raw; if (g.fpsT >= .5){ $('soloFps').innerHTML = `${Math.round(g.fpsN / g.fpsT)} FPS<br><small>${g.resTxt}</small>`; g.fpsN = 0; g.fpsT = 0; }
    let ts = 1; if (g.slowT > 0){ g.slowT -= rdt; ts = .22; } if (g.hitStop > 0){ g.hitStop -= rdt; ts = Math.min(ts, .1); }
    const dt = rdt * ts;
    g.t += dt; g.time += Math.min(raw, 1); g.swapCd -= rdt;
    if (keys.KeyJ || keys.Space || g.holdAtk) doAction('atk');
    heroUpdate(dt); spawnLogic(); updEnemies(dt); updProj(dt); updOrbs(dt); updTimers(dt); updFx(dt); updWorld(dt, H.pos.z);
    updCamera(rdt);
    g.darkT = Math.max(0, (g.darkT || 0) - rdt); const dk = Math.min(1, g.darkT / .6);
    if (finalPass) finalPass.uniforms.dark.value = dk; else renderer.toneMappingExposure = .86 * (1 - .45 * dk);
    if (composer) composer.render(rdt); else renderer.render(scene, camera);
    updDN(rdt); updBars();
    g.hudT -= rdt; if (g.hudT <= 0){ g.hudT = .08; updHud(); }
  }

  /* ---------- API ---------- */
  function toggleAuto(){ g.auto = !g.auto; $('soloAuto').classList.toggle('on', g.auto); toast(g.auto ? 'AUTO ligado: o herói luta sozinho' : 'AUTO desligado: você controla o herói'); }
  function cycleQuality(q){ g.quality = q || ({Auto:'1080p', '1080p':'Nativo', Nativo:'720p', '720p':'Auto'}[g.quality] || 'Auto'); applySize(); $('soloQ').textContent = g.quality; if (!q) toast(`Resolução: ${g.quality} (${g.resTxt})`); }
  function swap(cid){
    if (cid === H.cid || !S.owned[cid]) return;
    if (g.swapCd > 0){ toast('Aguarde para trocar de novo.'); return; }
    if (H.dead){ toast('Espere o herói se recuperar.'); return; }
    /* trocar no meio de uma ação passava o golpe pendente ao herói que entrou (Correntes) ou
       cancelava o impacto final já pago com energia (Julgamento) */
    if (H.act){ toast('Aguarde o golpe terminar para trocar.'); return; }
    g.swapCd = 2; $('soloPick').hidden = true;
    fxPillar(H.pos, '#ffffff', 1.2, 6, .5); fxBurst(H.pos, ELEM[C(cid).el].c, 40, 7, .4, .6);
    setHero(cid, H.hp / H.maxHp); H.iframe = .8; banner(C(cid).n, 'entrou na expedição', false);
  }
  function openPicker(){
    const ids = Object.keys(S.owned).sort((a, b) => charPower(b) - charPower(a)), p = $('soloPick');
    p.innerHTML = `<div class="sp-box orn"><h3 class="serif">Trocar herói</h3><p class="note">O herói que entrar passa a receber a XP principal. Quem já participou continua recebendo ${Math.round(SOLO_XP_SHARE * 100)}%.</p>
      <div class="pgrid">${ids.map(id => { const h = C(id); return `<button class="pg ${id === H.cid ? 'on' : ''}" style="--ec:${ELEM[h.el].c};--rc:${RAR[h.r].hex}" onclick="soloSwap('${id}')">${heroSVG(h, {tier:tier(id), head:true})}<small>${h.n}</small></button>`; }).join('')}</div>
      <button class="btn" onclick="$('soloPick').hidden=true">Fechar</button></div>`;
    p.hidden = false;
  }
  function dispose(){
    g.over = true; cancelAnimationFrame(g.raf); g.activeEnd = H.cid;
    removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', applySize);
    joyEl.onpointerdown = joyEl.onpointermove = joyEl.onpointerup = joyEl.onpointercancel = joyEl.onlostpointercapture = null;
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); });
    Object.values(GEOS).forEach(x => x && x.dispose()); TEX.forEach(t => t.dispose()); WORLD_MATS.forEach(m => m.dispose());
    if (scene.environment) scene.environment.dispose();
    if (composer){ try { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); } catch (_){} }
    renderer.dispose(); try { renderer.forceContextLoss(); } catch (_){}
    view.innerHTML = ''; fxLayer.innerHTML = ''; $('soloSkills').innerHTML = ''; $('soloParty').innerHTML = '';
  }
  setHero(startCid, 1);
  camPos.set(H.pos.x + Math.sin(-.8) * 3.8, 1.75, H.pos.z + Math.cos(-.8) * 3.8);
  Object.assign(g, {cine:2.8, cineDur:2.8, cineFrom:-.8, cineTo:.75, cineR:3.4, cineY:1.55, cineH:1.8, intro:true}); /* apresentação do herói */
  banner('Percurso', `Nível ${level} · avance e farme`, false);
  g.raf = requestAnimationFrame(frame);
  return {g, H, scene, toggleAuto, cycleQuality, swap, openPicker, dispose, bloom:!!composer};
}
