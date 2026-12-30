/* =========================================================
   VISUALIZADOR 3D INDIVIDUAL (tela aprofundada do personagem-piloto)
   Iluminação por contexto, estados de animação, peças da armadura e câmeras.
   ========================================================= */
/* pós-processamento compartilhável: bloom + ACES + sRGB + vinheta */
function criarPosProcesso(T, renderer, scene, camera, o = {}){
  if (!(T.EffectComposer && T.UnrealBloomPass && T.RenderPass && T.ShaderPass)) return null;
  const size = renderer.getSize(new T.Vector2()), pr = renderer.getPixelRatio();
  const gl2 = renderer.capabilities.isWebGL2, hf = gl2 && renderer.extensions.get('EXT_color_buffer_float');
  const RTC = gl2 && T.WebGLMultisampleRenderTarget ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget;
  const rt = new RTC(Math.round(size.x * pr), Math.round(size.y * pr), {type:hf ? T.HalfFloatType : T.UnsignedByteType, format:T.RGBAFormat});
  if (rt.samples !== undefined) rt.samples = DESEMPENHO.msaa;
  const composer = new T.EffectComposer(renderer, rt);
  composer.addPass(new T.RenderPass(scene, camera));
  const bloom = new T.UnrealBloomPass(new T.Vector2(size.x, size.y), o.bloom != null ? o.bloom : .5, .5, o.limiar != null ? o.limiar : .92); composer.addPass(bloom);
  const final = new T.ShaderPass({uniforms:{tDiffuse:{value:null}, exposure:{value:o.exp != null ? o.exp : 1}, vig:{value:o.vig != null ? o.vig : .28}},
    vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`uniform sampler2D tDiffuse; uniform float exposure; uniform float vig; varying vec2 vUv;
      vec3 fitRRT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
      vec3 aces(vec3 c){ mat3 I = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        mat3 O = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602); return clamp(O * fitRRT(I * c), 0.0, 1.0); }
      vec3 toSRGB(vec3 c){ return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
      void main(){ vec3 c = aces(texture2D(tDiffuse, vUv).rgb * exposure / 0.6); vec2 q = vUv - 0.5; c *= 1.0 - vig * dot(q, q) * 2.4;
        gl_FragColor = vec4(toSRGB(clamp(c, 0.0, 1.0)), 1.0); }`});
  composer.addPass(final);
  renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding;
  composer.setPixelRatio(pr); composer.setSize(size.x, size.y);
  return {composer, bloom, final, setSize(w, h){ composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }, dispose(){ rt.dispose(); }};
}
/* mapa de ambiente de estúdio: softboxes que desenham reflexos no metal negro */
function ambienteEstudio(T, renderer){
  const pm = new T.PMREMGenerator(renderer), sc = new T.Scene(), lixo = [];
  const g = new T.SphereGeometry(10, 32, 16), cols = [], p = g.attributes.position, cTop = new T.Color('#1c2433'), cMid = new T.Color('#0e1118'), cLow = new T.Color('#050608');
  for (let i = 0; i < p.count; i++){ const y = p.getY(i) / 10, c = y > 0 ? cMid.clone().lerp(cTop, y) : cMid.clone().lerp(cLow, -y); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); const mb = new T.MeshBasicMaterial({vertexColors:true, side:T.BackSide}); sc.add(new T.Mesh(g, mb)); lixo.push(g, mb);
  const caixa = (w, h, c, pos) => { const gg = new T.PlaneGeometry(w, h), m = new T.MeshBasicMaterial({color:new T.Color(c[0], c[1], c[2]), side:T.DoubleSide}), o = new T.Mesh(gg, m); o.position.set(pos[0], pos[1], pos[2]); o.lookAt(0, 1.2, 0); sc.add(o); lixo.push(gg, m); };
  caixa(4, 3, [6, 5.6, 5.1], [4, 5, 6]); caixa(1.6, 6, [2.2, 3, 4.6], [-6, 4, -5]); caixa(1.6, 6, [2.2, 2.8, 4.2], [6, 4, -5]); caixa(7, 1, [1.4, 1.5, 1.7], [0, 9, 0]); caixa(3, 3, [.7, .8, 1], [-6, 2, 5]);
  const env = pm.fromScene(sc, .035).texture; pm.dispose(); lixo.forEach(x => x.dispose()); return env;
}
function texGradiente(T, a, b){ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, b); g.addColorStop(.65, a); g.addColorStop(1, '#030305'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }

let V3D = null;
const V3D_ACOES = [
  ['idle', 0, 'Parado'], ['walk', 0, 'Caminhar'], ['run', 0, 'Correr'], ['attack', 0, 'Ataque 1'], ['attack', 1, 'Ataque 2'], ['attack', 2, 'Ataque 3'],
  ['skill', 0, 'Conjuração'], ['skill', 1, 'Especial'], ['dodge', 0, 'Esquiva'], ['hit', 0, 'Dano'], ['death', 0, 'Morte'], ['revive', 0, 'Ressurreição'], ['victory', 0, 'Vitória'],
];
const V3D_CAMERAS = {corpo:{n:'Corpo inteiro', alvo:[0, 1.45, 0], dist:7.4, yaw:.35, pitch:.04}, rosto:{n:'Rosto', alvo:[0, 2.08, .03], dist:.78, yaw:.22, pitch:.02},
  espada:{n:'Espada', alvo:[-.3, .85, .55], dist:1.9, yaw:.9, pitch:.25}, asas:{n:'Asas (costas)', alvo:[0, 2.0, -.2], dist:5.2, yaw:Math.PI + .45, pitch:.12},
  armadura:{n:'Armadura', alvo:[0, 1.45, 0], dist:2.9, yaw:-.35, pitch:.05}};

let V3D_ABERTURA = 0;   /* C3PO: token de abertura — toque duplo/sair no meio da carga não vaza renderer nem loop */
async function abrirVisualizador3D(cid){
  if (!temModelo3D(cid)) return;
  const abertura = ++V3D_ABERTURA;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  $('s-visual3d').classList.add('on');
  $('v3dTitulo').textContent = C(cid).n;
  $('v3dInfo').textContent = 'Carregando o motor 3D…';
  try { await loadThree({bloom:true}); } catch (e){ $('v3dInfo').textContent = 'Não foi possível carregar o motor 3D (sem internet?).'; return; }
  if (abertura !== V3D_ABERTURA) return;   /* outra abertura (ou saída) venceu a corrida */
  fecharVisualizador3D(true);
  const T = THREE, view = $('v3dView');
  const movelV3D = typeof DESEMPENHO === 'object' && DESEMPENHO.movel;
  const renderer = new T.WebGLRenderer({antialias:!movelV3D, powerPreference:'high-performance'});   /* C3PO: celular sem MSAA, como na Ascensão */
  const dyn = criarResolucaoDinamica(); renderer.setPixelRatio(dyn.pr); renderer.setSize(view.clientWidth || innerWidth, view.clientHeight || innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = movelV3D ? T.PCFShadowMap : T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping;
  view.innerHTML = ''; view.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .05, 80);
  scene.environment = ambienteEstudio(T, renderer);
  const hemi = new T.HemisphereLight(0xffffff, 0x111111, .3), chave = new T.DirectionalLight(0xffffff, 2.5), preench = new T.DirectionalLight(0xffffff, .5), recorte = new T.DirectionalLight(0xffffff, 3);
  chave.position.set(3, 5, 4); preench.position.set(-4, 2, 3); recorte.position.set(-1.5, 4, -5);
  chave.castShadow = true; chave.shadow.mapSize.set(DESEMPENHO.sombra, DESEMPENHO.sombra); Object.assign(chave.shadow.camera, {left:-3, right:3, top:4, bottom:-1, near:1, far:20}); chave.shadow.bias = -.0003; chave.shadow.normalBias = .02;
  scene.add(hemi, chave, preench, recorte, chave.target);
  /* chão escuro sem reflexo especular + camada que só recebe sombra */
  const cc = document.createElement('canvas'); cc.width = cc.height = 128; { const x = cc.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#15181f'); gr.addColorStop(.6, '#0a0b0f'); gr.addColorStop(1, '#030304'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const texChao = new T.CanvasTexture(cc); texChao.encoding = T.sRGBEncoding;
  const chao = new T.Mesh(new T.CircleGeometry(6, 64), new T.MeshBasicMaterial({map:texChao}));
  chao.rotation.x = -Math.PI / 2; scene.add(chao);
  const sombra = new T.Mesh(new T.CircleGeometry(4, 48), new T.ShadowMaterial({opacity:.55}));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = .002; sombra.receiveShadow = true; scene.add(sombra);
  const anel = new T.Mesh(new T.RingGeometry(.95, 1, 96), new T.MeshBasicMaterial({color:new T.Color('#c8405a').multiplyScalar(.6), transparent:true, opacity:.35}));
  anel.rotation.x = -Math.PI / 2; anel.position.y = .004; scene.add(anel);
  let pos = null;
  try { pos = criarPosProcesso(T, renderer, scene, camera, {bloom:.45}); } catch (e){ console.warn('bloom indisponível no visualizador:', e.message); }
  let modelo;
  /* celular: qualidade média (o visualizador forçava a alta em qualquer aparelho) */
  try { modelo = await criarModelo3D(cid, {qualidade:DESEMPENHO.movel ? 'media' : 'alta', escalaAsas:MODELOS_3D[cid].escalaAsas.visualizador}); }
  catch (e){ $('v3dInfo').textContent = 'Falha ao montar o modelo: ' + e.message; console.error(e);
    /* C3PO: falha ao montar devolve o contexto WebGL (antes vazava um por tentativa) */
    try { if (pos) pos.dispose(); } catch (e2){}
    try { renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e2){}
    if (renderer.domElement.parentNode) renderer.domElement.remove();
    return; }
  if (abertura !== V3D_ABERTURA){ try { if (pos) pos.dispose(); renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); } catch (e){} return; }
  scene.add(modelo.root, modelo.fxRoot);
  modelo.mats.forEach(m => { if (m.envMapIntensity != null) m.userData.envBase = m.envMapIntensity; });
  const cam = Object.assign({}, V3D_CAMERAS.corpo, {alvo:V3D_CAMERAS.corpo.alvo.slice()}), camAlvo = Object.assign({}, cam, {alvo:cam.alvo.slice()});
  V3D = {T, renderer, scene, camera, modelo, pos, cid, cam, camAlvo, giro:false, acao:['idle', 0], luz:'tela', raf:0, fps:0, fpsN:0, fpsT:0, ultimo:performance.now(), pecasOff:{}, chao, anel, hemi, chave, preench, recorte};
  aplicarLuz3D('tela');
  montarPainel3D();
  const tamanho = () => { if (!V3D) return; const w = view.clientWidth || innerWidth, h = view.clientHeight || innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); if (V3D.pos) V3D.pos.setSize(w, h); };
  V3D.tamanho = tamanho; addEventListener('resize', tamanho); tamanho();
  /* órbita: arrastar gira, roda/pinça aproxima */
  const ptr = new Map(); let pinca = 0;
  const el = renderer.domElement;
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); V3D.giro = false; atualizarBotoes3D(); };
  el.onpointermove = e => { if (!ptr.has(e.pointerId)) return; const [x0, y0] = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1){ camAlvo.yaw -= (e.clientX - x0) * .008; camAlvo.pitch = Math.max(-.35, Math.min(1.1, camAlvo.pitch + (e.clientY - y0) * .006)); }
    else if (ptr.size === 2){ const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinca) camAlvo.dist = Math.max(.45, Math.min(12, camAlvo.dist * pinca / d)); pinca = d; } };
  el.onpointerup = el.onpointercancel = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinca = 0; };
  el.onwheel = e => { e.preventDefault(); camAlvo.dist = Math.max(.45, Math.min(12, camAlvo.dist * (1 + Math.sign(e.deltaY) * .1))); };
  const quadro = now => {
    if (!V3D) return; V3D.raf = requestAnimationFrame(quadro);
    if (document.hidden || pularQuadro(V3D, now, tetoMovel())) return;
    dyn.alvoMax=tetoMovel();
    const raw = (now - V3D.ultimo) / 1000; V3D.ultimo = now; const dt = Math.min(raw, .05);
    if (dyn.amostra(raw)){ renderer.setPixelRatio(dyn.pr); tamanho(); }
    V3D.fpsN++; V3D.fpsT += raw; if (V3D.fpsT >= .5){ V3D.fps = Math.round(V3D.fpsN / V3D.fpsT); V3D.fpsN = 0; V3D.fpsT = 0; const f = $('v3dFps'); if (f) f.textContent = V3D.fps + ' fps'; }
    if (V3D.giro) camAlvo.yaw += dt * .35;
    const k = Math.min(1, dt * 6); cam.yaw += (camAlvo.yaw - cam.yaw) * k; cam.pitch += (camAlvo.pitch - cam.pitch) * k; cam.dist += (camAlvo.dist - cam.dist) * k;
    for (let i = 0; i < 3; i++) cam.alvo[i] += (camAlvo.alvo[i] - cam.alvo[i]) * k;
    camera.position.set(cam.alvo[0] + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, cam.alvo[1] + Math.sin(cam.pitch) * cam.dist, cam.alvo[2] + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist);
    camera.lookAt(cam.alvo[0], cam.alvo[1], cam.alvo[2]);
    const est = modelo.anim.estado(), prog = modelo.anim.progresso ? modelo.anim.progresso() : 0;
    const vx = est === 'run' ? 6.5 : est === 'walk' ? 1.7 : 0;
    const vari = modelo.anim.variante ? modelo.anim.variante() : 0;
    /* V3D.k fixa o quadro de um estado de ação (inspeção de pose e capturas automáticas) */
    modelo.update(dt, {k:V3D.k != null ? V3D.k : undefined, trilha:(est === 'attack' || (est === 'skill' && vari === 2)) && prog > .22 && prog < .72, velExtra:vx ? new T.Vector3(0, 0, vx) : null});
    if (pos) pos.composer.render(); else renderer.render(scene, camera);
  };
  V3D.raf = requestAnimationFrame(quadro);
  const d = MODELOS_3D[cid];
  /* v1.39: dados técnicos do modelo só no modo de teste (?qa=1) */
  $('v3dInfo').innerHTML = (PERFIL_QA ? `<b>Modelo ${modelo.origem === 'glb' ? 'importado (.glb)' : 'procedural'}</b> · ${modelo.info ? fmt(modelo.info.triangulos) + ' triângulos · ' + modelo.info.malhas + ' malhas' : ''}
    <br>${modelo.origem === 'glb' ? '' : 'Não é o resultado gráfico definitivo: o modelo profissional (.glb) ainda não existe. Requisitos em docs/ASSETS-HADES.md.'}<br>` : '')
    + `<small>Armadura: ${d.nomes.armadura} · Espada: ${d.nomes.espada}</small>`;
}
function montarPainel3D(){
  const v = V3D, m = v.modelo;
  $('v3dAcoes').innerHTML = V3D_ACOES.map(([e, var_, n], i) => `<button data-i="${i}" onclick="acao3D(${i})">${n}</button>`).join('');
  $('v3dPecas').innerHTML = Object.keys(PECAS_3D).filter(p => m.pecas[p] && m.pecas[p].length).map(p => `<label><input type="checkbox" ${v.pecasOff[p] ? '' : 'checked'} onchange="peca3D('${p}', this.checked)"> ${PECAS_3D[p]}</label>`).join('');
  $('v3dLuzes').innerHTML = Object.keys(ILUMINACAO_3D).map(k => `<button data-l="${k}" onclick="aplicarLuz3D('${k}')">${ILUMINACAO_3D[k].n}</button>`).join('');
  $('v3dCams').innerHTML = Object.keys(V3D_CAMERAS).map(k => `<button onclick="camera3D('${k}')">${V3D_CAMERAS[k].n}</button>`).join('') + `<button id="v3dGiro" onclick="V3D.giro=!V3D.giro;atualizarBotoes3D()">Girar</button>`;
  atualizarBotoes3D();
}
function atualizarBotoes3D(){ if (!V3D) return;
  document.querySelectorAll('#v3dAcoes button').forEach(b => { const a = V3D_ACOES[+b.dataset.i]; b.classList.toggle('on', a[0] === V3D.acao[0] && a[1] === V3D.acao[1]); });
  document.querySelectorAll('#v3dLuzes button').forEach(b => b.classList.toggle('on', b.dataset.l === V3D.luz));
  const g = $('v3dGiro'); if (g) g.classList.toggle('on', V3D.giro); }
function acao3D(i){ if (!V3D) return; const [e, v] = V3D_ACOES[i]; V3D.acao = [e, v]; V3D.modelo.anim.definir(e, {variante:v, reiniciar:true, depois:['attack', 'skill', 'dodge', 'hit', 'revive'].includes(e) ? 'idle' : null}); atualizarBotoes3D(); }
function peca3D(p, on){ if (!V3D) return; V3D.pecasOff[p] = !on; V3D.modelo.mostrarPeca(p, on); }
function camera3D(k){ if (!V3D) return; const c = V3D_CAMERAS[k]; Object.assign(V3D.camAlvo, {dist:c.dist, yaw:c.yaw, pitch:c.pitch, alvo:c.alvo.slice()}); }
function aplicarLuz3D(k){
  if (!V3D) return; const L = ILUMINACAO_3D[k], v = V3D, T = v.T; v.luz = k;
  if (v.scene.background && v.scene.background.dispose) v.scene.background.dispose();
  v.scene.background = texGradiente(T, L.fundo[0], L.fundo[1]);
  const lc = h => new T.Color(h).convertSRGBToLinear();
  v.chave.color.copy(lc(L.chave[0])); v.chave.intensity = L.chave[1]; v.preench.color.copy(lc(L.preench[0])); v.preench.intensity = L.preench[1];
  v.recorte.color.copy(lc(L.recorte[0])); v.recorte.intensity = L.recorte[1]; v.hemi.intensity = L.amb;
  v.modelo.mats.forEach(m => { if (m.userData.envBase != null) m.envMapIntensity = m.userData.envBase * L.env; });
  if (v.pos){ v.pos.final.uniforms.exposure.value = L.exp; v.pos.bloom.strength = L.bloom; } else v.renderer.toneMappingExposure = L.exp;
  atualizarBotoes3D();
}
function fecharVisualizador3D(silencioso){
  if (V3D){ cancelAnimationFrame(V3D.raf); removeEventListener('resize', V3D.tamanho);
    try { V3D.modelo.dispose(); if (V3D.pos) V3D.pos.dispose(); V3D.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
      if (V3D.scene.environment) V3D.scene.environment.dispose(); V3D.renderer.dispose(); V3D.renderer.forceContextLoss(); } catch (e){ console.warn(e); }
    V3D = null; }
  $('v3dView').innerHTML = '';
  if (!silencioso){ $('s-visual3d').classList.remove('on'); if (detCid) openDetail(detCid); else closeScreens(); }
}
