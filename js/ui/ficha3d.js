/* =========================================================
   FICHA 3D (v1.50) — no detalhe do personagem, o herói em 3D sobre um pedestal, com o traje escolhido.
   Mesmo canvas da tela inicial e da batalha (js/batalha/teatro3d.js). Trocar de traje veste o corpo na hora.
   Sem corpo 3D, sem WebGL2 ou com efeitos reduzidos, continua a figura pintada.
   ========================================================= */
const Ficha3D = (() => {
  let FI = null, pedido = 0;
  class Ficha {
    constructor(J, img){
      const T = this.T = Teatro3D.T, c = J.cena; Object.assign(this, {J, fps:30, rel:0, A:null, cid:'', V:new T.Vector3()});
      CINE.cor.ficha = {sombra:[.90, .94, 1.08], luz:[1.03, 1.0, .96], sat:1.04, contraste:1.12, brilho:1}; J.dominioTema = {id:'ficha'}; J.exposicaoK = 1.06; c.fog.near = 60; c.fog.far = 200;
      const cor = (l, h, f) => { l.color.setHex(h).convertSRGBToLinear(); l.intensity = f; }; cor(J.sol, 0xffe0b8, 2.2); J.sol.position.set(-3.4, 6.4, 4.6); J.sol.target.position.set(0, .9, 0); cor(J.contra, 0x9ab4ff, 2.2); J.contra.position.set(3.2, 3.6, -4.4); J.contra.target.position.set(0, 1, 0); cor(J.hemi, 0xffe8d2, .55); J.hemi.groundColor.setHex(0x3a2c34).convertSRGBToLinear();
      Object.assign(J.sol.shadow.camera, {left:-2.2, right:2.2, top:2.6, bottom:-1.6, near:1, far:16}); J.sol.shadow.camera.updateProjectionMatrix();
      const t = this.tex = new T.Texture(img); t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      this.U = {t:{value:t}, a:{value:1}, T:{value:0}, c:{value:new T.Vector3(1, .7, .3)}};
      const f = new T.Mesh(g, new T.ShaderMaterial({depthTest:false, depthWrite:false, fog:false, uniforms:this.U, vertexShader:'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader:`uniform sampler2D t; uniform float a, T; uniform vec3 c; varying vec2 u; ${CINE_VOLTA}
        void main(){ vec2 p = vec2(.5 + (u.x - .5) * a * .52, .20 + u.y * .74); vec3 l = cineVolta(texture2D(t, p, 3.6).rgb) * .42; vec2 d = (u - vec2(.5, .56)) * vec2(a, 1.0); float r = length(d);
          l += c * (.17 * smoothstep(.62, .0, r) + .16 * smoothstep(.02, .0, abs(r - .40 - .006 * sin(T * .9))) + .05 * smoothstep(.35, 1.0, sin(atan(d.y, d.x) * 12.0 + T * .12)) * smoothstep(.62, .2, r)); gl_FragColor = vec4(l * smoothstep(1.25, .25, r), 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`})); f.frustumCulled = false; f.renderOrder = -20; c.add(f);
      const pedra = new T.MeshStandardMaterial({color:0x241f1c, roughness:.5, metalness:.05}), ouro = this.ouro = new T.MeshStandardMaterial({color:0x7a4a18, roughness:.36, metalness:.75, emissive:0x000000}), disco = (r0, r1, h, y, m) => { const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 56), m); o.position.y = y; o.receiveShadow = true; c.add(o); }; disco(.92, .96, .16, -.08, pedra); disco(1.0, 1.0, .035, -.175, ouro); disco(1.16, 1.24, .2, -.29, pedra);
      this.fx = efeitos3dCriar(T, c, {leve:true});
    }
    visivel(){ const s = $('s-detalhe'); return !!s && s.classList.contains('on') && !!Teatro3D.canvas && Teatro3D.canvas.isConnected && !(typeof VISOR3D === 'object' && VISOR3D); }
    tamanho(w, h){ this.asp = w / h; }
    vestir(k, festa){ if (!this.A || this.cid !== k) return; const m = this.A.malha.material, ve = m && m.userData && m.userData.vestir; if (ve) ve(pele3dTraje(k)); if (festa){ this.fx.onda(0, 0, 1.3, this.A.cor, 1, 1); this.fx.brasas(this.V.set(0, .1, 0), this.A.cor, 46, .75, 1.6, 1.1); this.A.flash = .8; this.pose(1.6); } }
    pose(s){ if (this.A && this.A.ir){ this.A.ir('vitoria'); this.solta = this.rel + s; } }
    async heroi(k){
      if (this.cid === k && this.A) return true; const ok = await Teatro3D.carregarCorpo(k); if (!ok || FI !== this || detCid !== k) return false; this.largar(); const h = Teatro3D.tomarCorpo(k, this); if (!h) return false;
      const c = C(k), q = this.U.c.value, e = new this.T.Color(ELEM[c.el].c).convertSRGBToLinear(), mx = Math.max(e.r, e.g, e.b, .01); q.set(e.r / mx, e.g / mx, e.b / mx); this.J.contra.color.setRGB(.45 + .55 * q.x, .45 + .55 * q.y, .45 + .55 * q.z); this.ouro.emissive.setRGB(q.x * .22, q.y * .22, q.z * .22);
      this.cid = k; this.A = new Teatro3D.Heroi(this.J, h, {cor:ELEM[c.el].c, cls:c.cls}); this.A.semRastro = true; this.A.guarda = this.A.guardaAlvo = .3; this.A.por(0, 0, .3); try { a3SombrasLeves(this.J, [h.malha]); } catch (x){} this.J.adotar = 0; this.pose(1.5); this.fx.onda(0, 0, 1.2, this.A.cor, .9, 1); return true;
    }
    largar(){ if (this.A){ const sl = this.J.sombrasLeves, i = sl ? sl.indexOf(this.A.malha) : -1; if (i >= 0) sl.splice(i, 1); this.A.dispor(); this.A = null; } this.cid = ''; }
    entregou(){ this.largar(); }
    quadro(dt){ this.rel += dt; this.U.T.value = this.rel; this.U.a.value = this.asp || 1; const A = this.A, c = this.J.cam; this.J.tempo = this.rel; if (A){ if (this.solta && this.rel > this.solta){ this.solta = 0; A.ir('livre'); } A.rumo = .12 + .42 * Math.sin(this.rel * .38 + 5.6); A.viraRapido = 5; A.olhaPara = {x:0, y:Math.max(-.45, Math.min(.45, -A.giro * .6))}; A.passo(dt); this.fx.marcar([{x:0, z:0, r:.42, sombra:.7, marcas:[]}]); } this.fx.passo(dt);
      const alt = A ? A.altura : 1.8, a = this.asp || 1, fov = 26, d = Math.max((alt * 1.27 + .34) / 2 / Math.tan(fov * Math.PI / 360), 1.36 / 2 / Math.tan(fov * Math.PI / 360) / a); c.fov = fov; c.aspect = a; c.position.set(Math.sin(this.rel * .21) * .14, alt * .50, d); c.lookAt(0, alt * .505, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
    perdeu(){ if (FI === this) FI = null; document.querySelectorAll('.big.ficha3d').forEach(e => e.classList.remove('ficha3d')); if (this.A) try { this.A.dispor(); } catch (e){} this.A = null; this.tex.dispose(); try { Teatro3D.descartar(this.J.cena); } catch (e){} }
  }
  async function arrumar(){
    const k = detCid, n = ++pedido, onde = () => document.querySelector('#b-detalhe .det-palco .big'), vale = () => n === pedido && detCid === k && $('s-detalhe').classList.contains('on') && !BT; if (!k || !Teatro3D.disponivel() || !Teatro3D.temCorpo(k)) return;
    if (FI && FI.A && FI.cid === k && onde()){ encaixar(onde()); return; }
    try { await Teatro3D.folga(); const base = await Teatro3D.abrir(); if (!base || !vale()) return; if (!FI){ const img = await Teatro3D.imagem('lobby/treino'); if (!img || !vale() || FI) return; FI = new Ficha(Teatro3D.criarJ({area:2.4}), img); } if (!await FI.heroi(k) || !vale() || !onde()) return; encaixar(onde()); }
    catch (e){ console.warn('Ficha 3D indisponível:', e && e.message); if (FI) FI.perdeu(); }
  }
  function encaixar(el){ el.classList.add('ficha3d'); if (Teatro3D.canvas.parentElement !== el || Teatro3D.cena !== FI) Teatro3D.entrar(FI, el, el.firstChild); }
  { const desenha = render_detalhe; render_detalhe = window.render_detalhe = function(){ const r = desenha.apply(this, arguments); setTimeout(() => Teatro3D.segurar(arrumar), 0); return r; }; }
  if (typeof vestirTraje === 'function'){ const veste = vestirTraje; vestirTraje = window.vestirTraje = function(k, id){ const antes = S.trajes && S.trajes[k], r = veste.apply(this, arguments); if (FI) FI.vestir(k, (S.trajes && S.trajes[k]) !== antes); return r; }; }
  return {arrumar, get cena(){ return FI; }};
})();
