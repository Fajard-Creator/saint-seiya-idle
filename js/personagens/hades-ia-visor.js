/* =========================================================
   VISOR do Hades 3D novo (v0.11.2, prévia em produção): forma gerada por IA gratuita + pintura projetada
   das vistas do Astra (js/personagens/hades-ia.js). Gira com o dedo/mouse, aproxima com pinça/roda.
   v0.12: com esqueleto (rig-hades.js + hades-anim.js) e botões para ver cada animação. Feito para celular (em pé e deitado).
   ========================================================= */
let VISOR3D = null;
/* v1.50: vale para qualquer herói com corpo 3D e deixa trocar o traje ali mesmo (js/personagens/trajes3d.js) */
async function abrirHades3D(k = 'hades'){
  if (VISOR3D) return;
  const ov = document.createElement('div'); ov.className = 'visor3d'; ov.id = 'visor3d';
  ov.innerHTML = `<canvas></canvas><div class="v3-topo"><div><small>${k === 'hades' ? 'Rei do Submundo' : 'Corpo da Ascensão'}</small><b class="serif">${(C(k) || {n:'Hades'}).n}</b></div><button class="btn" onclick="fecharHades3D()">✕</button></div>
    <div class="v3-anims" id="v3Anims" hidden>${[['parado', 'Parado'], ['correr', 'Correr'], ['golpes', 'Golpes'], ['correntes', k === 'hades' ? 'Correntes' : 'Habilidade'], ['julgamento', k === 'hades' ? 'Julgamento' : 'Especial']].map(([k, n], i) => `<button class="${i ? '' : 'on'}" data-a="${k}">${n}</button>`).join('')}</div>
    ${typeof trajesHTML === 'function' ? trajesHTML(k, true) : ''}<div class="v3-dica">Arraste para girar · pinça ou roda para aproximar</div><div class="v3-carregando">Carregando o modelo…</div>`;
  document.body.appendChild(ov);
  const st = VISOR3D = {ov, raf:0, vivo:true, anim:'parado', ta:0};
  try {
    await loadThree();
    const carregar = v => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = ASSETS_IMG['hades3d/' + v]; });
    if (!await carregarHeroi3D(k)) throw new Error('modelo ausente');
    const nova = window.PELE3D_DADOS && window.PELE3D_DADOS[k] && window.PELE3D_DADOS[k].imgs;   /* as 4 pinturas só fazem falta no corpo antigo do Hades */
    const imgs = k === 'hades' && !nova ? {frente:await carregar('frente'), costas:await carregar('costas'), esq:await carregar('perfil-esq'), dir:await carregar('perfil-dir')} : null;
    if (!st.vivo) return;
    const T = THREE, cv = ov.querySelector('canvas');
    const r = new T.WebGLRenderer({canvas:cv, antialias:true, alpha:false});
    r.setPixelRatio(Math.min(DESEMPENHO.movel?1.5:2, devicePixelRatio || 1)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    const cena = new T.Scene(); cena.background = new T.Color(0x0a0c14); cena.fog = new T.Fog(0x0a0c14, 7, 16);
    cena.add(new T.HemisphereLight(0xb8c8ff, 0x251a14, .75));
    const sol = new T.DirectionalLight(0xfff0d8, 1.7); sol.position.set(2.5, 5, 3.5); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
    Object.assign(sol.shadow.camera, {left:-2, right:2, top:3, bottom:-1, near:1, far:12}); cena.add(sol);
    const contra = new T.DirectionalLight(k === 'hades' ? 0xc8405a : PELE3D_ELEM(k), 1.1); contra.position.set(-3, 2.5, -3.5); cena.add(contra);   /* recorte vinho (fogo das almas, v1.25: era verde-azulado) */
    const rubro = new T.PointLight(k === 'hades' ? 0xc51f36 : PELE3D_ELEM(k), 1.2, 6); rubro.position.set(0, .4, -1.2); cena.add(rubro);
    /* chão: disco de pedra escura com brilho suave */
    const ch = document.createElement('canvas'); ch.width = ch.height = 256; const cx = ch.getContext('2d'), rg = cx.createRadialGradient(128, 128, 10, 128, 128, 128);
    rg.addColorStop(0, '#3a2a30'); rg.addColorStop(.6, '#181219'); rg.addColorStop(1, '#0a0c14'); cx.fillStyle = rg; cx.fillRect(0, 0, 256, 256);
    const tch = new T.CanvasTexture(ch); tch.encoding = T.sRGBEncoding;
    const chao = new T.Mesh(new T.CircleGeometry(3.2, 64), new T.MeshStandardMaterial({map:tch, color:0x3a3036, roughness:.95})); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);
    const h = st.malha = criarHeroi3D(T, k, imgs); if (!h) throw new Error('modelo ausente');
    const arma = k === 'hades' ? null : HEROIS3D[k].arma; const grupo = new T.Group(); grupo.add(h); cena.add(grupo);
    const cam = new T.PerspectiveCamera(32, 1, .1, 40);
    let ang = .35, alt = .08, dist = 5.6, arr = null, pin = 0, auto = true;
    const tam = () => { const w = ov.clientWidth, hh = ov.clientHeight; r.setSize(w, hh, false); cam.aspect = w / hh; cam.fov = w < hh ? 44 : 32; cam.updateProjectionMatrix(); };
    tam(); addEventListener('resize', tam); st.tam = tam;
    const pts = new Map();
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); auto = false; if (pts.size === 2){ const [a, b] = [...pts.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const [x0, y0] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1){ ang -= (e.clientX - x0) * .008; alt = Math.max(-.25, Math.min(.6, alt + (e.clientY - y0) * .004)); }
      else if (pts.size === 2){ const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); dist = Math.max(2.6, Math.min(8, dist * pin / d)); pin = d; } });
    const solta = e => pts.delete(e.pointerId); cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
    cv.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(2.6, Math.min(8, dist * (e.deltaY > 0 ? 1.08 : .93))); }, {passive:false});
    ov.querySelector('.v3-carregando').remove();
    /* v0.12: com esqueleto, botões para ver cada animação */
    const rig = h.userData.rig;
    if (rig){ const bx = $('v3Anims'); bx.hidden = false;
      bx.onclick = e => { const b = e.target.closest('button'); if (!b) return; st.anim = b.dataset.a; st.ta = 0; bx.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }; }
    const t0 = performance.now(); let ult = t0;
    const quadro = agora => {
      if (!st.vivo) return; st.raf = requestAnimationFrame(quadro);
      if(document.hidden || pularQuadro(st,agora,tetoMovel()))return;
      const t = (agora - t0) / 1000, dt = Math.min(.05, (agora - ult) / 1000); ult = agora;
      if (auto) ang += .27*dt;
      if (rig){ st.ta += dt; poseHades(rig, Object.assign(visorEstado(st, grupo, t, dt), {arma, quem:k})); }
      else { h.scale.set(1, 1 + Math.sin(t * 2) * .006, 1); grupo.rotation.z = Math.sin(t * .9) * .008; }   /* respiração (sem esqueleto) */
      rubro.intensity = 1.1 + Math.sin(t * 3.1) * .25;
      cam.position.set(Math.sin(ang) * dist, 1.15 + alt * dist, Math.cos(ang) * dist); cam.lookAt(0, cam.aspect < 1 && ov.querySelector('.trajes') ? .66 : 1.1, 0);
      r.render(cena, cam);
    };
    st.raf = requestAnimationFrame(quadro);
    st.dispor = () => { r.dispose(); h.geometry.dispose(); h.material.dispose(); };
    window.__visor3dPronto = true;
  } catch (e){ const c = ov.querySelector('.v3-carregando'); if (c) c.textContent = 'Não foi possível abrir o 3D: ' + (e.message || e); }
}
/* demonstração de cada animação no visor (mesmos estados da Ascensão 3D) */
function visorEstado(st, grupo, tempo, dt){
  const ta = st.ta; grupo.rotation.y = 0; grupo.position.y = 0;
  if (st.anim === 'correr') return {estado:'livre', vel:1, tempo, dt};
  if (st.anim === 'golpes'){
    const seq = [[0, .36], [1, .36], [2, .55]], pausa = .28, tot = seq.reduce((a, s) => a + s[1] + pausa, 0) + .5;
    let r = ta % tot;
    for (const [c, d] of seq){ if (r < d){ if (c === 2) grupo.position.y = Math.sin(Math.min(1, r / d * 1.4) * Math.PI) * .5; return {estado:'golpe', combo:c, t:r, k:r / d, tempo, dt}; } r -= d + pausa; if (r < 0) break; }
    return {estado:'livre', vel:0, tempo, dt};
  }
  if (st.anim === 'correntes'){ const r = ta % 1.4; if (r < .55){ grupo.rotation.y = Math.min(1, r / .4) * Math.PI * 2; return {estado:'hab', t:r, tempo, dt}; } return {estado:'livre', vel:0, tempo, dt}; }
  if (st.anim === 'julgamento'){ const r = ta % 2.4; if (r < 1.3){ grupo.position.y = Math.sin(Math.min(1, r / .9) * Math.PI) * .45; return {estado:'esp', t:r, tempo, dt}; } return {estado:'livre', vel:0, tempo, dt}; }
  return {estado:'livre', vel:0, tempo, dt};
}
function fecharHades3D(){
  const st = VISOR3D; if (!st) return; VISOR3D = null; st.vivo = false; cancelAnimationFrame(st.raf);
  if (st.tam) removeEventListener('resize', st.tam); try { st.dispor && st.dispor(); } catch (e){}
  st.ov.remove(); window.__visor3dPronto = false;
}
