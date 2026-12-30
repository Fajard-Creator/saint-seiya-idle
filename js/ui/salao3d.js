/* =========================================================
   SALÃO 3D (v1.50) — a equipe em 3D na tela inicial, em composição de cartaz: líder à frente e três planos.
   A pintura do salão continua sendo o fundo; aqui a câmera é casada com a perspectiva dela (o mosaico pintado é um
   círculo no chão), então os corpos pisam o mármore, projetam sombra e deixam reflexo. Divide o canvas com a batalha
   (js/batalha/teatro3d.js). Falhou, efeitos reduzidos ou aparelho sem WebGL2 → as figuras pintadas de sempre.
   ========================================================= */
const SALAO3D = {
  fps:30, fpsToque:60,
  /* f = foco em alturas da pintura, h = altura do olho (m), yh = linha do horizonte, fogo = braseiros pintados (x, y) */
  cenas:{
    treino:{img:'lobby/treino', f:1.55, h:2.57, yh:.42, sol:[0xffdcb0, 2.35, [-4.6, 8.6, 5.2]], contra:[0x8fb0ff, 1.5, [3.4, 5.2, -7]], hemi:[0xffe6cc, 0x4c3a3c, .72], sombra:0x1a0d08, fogo:[[.05, .385], [.956, .385]], raio:1},
    acropole:{img:'lobby/acropole', f:1.3, h:2.5, yh:.43, sol:[0xffcaa2, 1.9, [4.2, 7.6, 5.6]], contra:[0xff7a3c, 2.4, [-5, 4, -8]], hemi:[0xe0a8b4, 0x4a2c34, .74], sombra:0x1c0810, fogo:[[.045, .435], [.958, .435]], raio:0, perto:.86, sobe:.03},
  },
  /* [x, distância, giro]: 0 = líder. Deitado: o cartaz fica entre o perfil e o menu; em pé: embaixo da faixa da Ascensão */
  deitado:{janela:.60, topo:.288, centro:.592, vagas:[[-.05, 9.35, .10], [-1.52, 10.3, .34], [1.40, 10.35, -.30], [-2.92, 11.7, .46], [2.78, 11.9, -.42], [.78, 12.7, -.08]]},
  /* tela grande: o painel de missões ocupa a esquerda, então o grupo fica no meio e mais junto */
  mesa:{janela:.60, topo:.285, centro:.512, vagas:[[-.05, 9.35, .10], [-1.10, 10.2, .32], [1.12, 10.3, -.30], [-1.88, 11.7, .42], [1.92, 11.9, -.40], [.60, 12.9, -.08]]},
  empe:{janela:.94, topo:.03, centro:.5, vagas:[[-.02, 11.4, .08], [-.86, 12.8, .30], [.86, 13.0, -.28], [-1.62, 16.4, .3], [1.62, 16.8, -.3], [.62, 18.8, -.1]]}   /* v1.63: a fileira de trás abre para os lados: os seis aparecem */,
};
const Salao3D = (() => {
  const {lim, passa} = Teatro3D; let SL = null, montando = false, espera = 0, falhou = 0;
  const coberto = () => !!document.querySelector('.screen.on') || !!document.getElementById('abertura');
  const emPe = () => innerHeight > innerWidth * 1.08;
  class Salao {
    constructor(J, chave, img){
      const T = this.T = Teatro3D.T, c = J.cena, Q = this.Q = SALAO3D.cenas[chave]; Object.assign(this, {J, chave, fps:SALAO3D.fps, vagas:[], rel:0, foco:null, zoom:0, on:false, toque:0, gesto:4, V:[new T.Vector3(), new T.Vector3()], olho:{x:0, y:0}});
      CINE.cor.salao = {sombra:[.96, .97, 1.04], luz:[1.02, 1.0, .97], sat:1.02, contraste:1.04, brilho:.9}; J.dominioTema = {id:'salao'}; J.exposicaoK = 1 / .9;
      const luz = (l, [cor, f, p]) => { l.color.setHex(cor).convertSRGBToLinear(); l.intensity = f; l.position.set(p[0], p[1], p[2] - 10); if (l.target) l.target.position.set(0, .6, -10.6); }; luz(J.sol, Q.sol); luz(J.contra, Q.contra); J.hemi.color.setHex(Q.hemi[0]).convertSRGBToLinear(); J.hemi.groundColor.setHex(Q.hemi[1]).convertSRGBToLinear(); J.hemi.intensity = Q.hemi[2]; c.fog.near = 60; c.fog.far = 200;
      Object.assign(J.sol.shadow.camera, {left:-5.4, right:5.4, top:5, bottom:-5, near:2, far:26}); J.sol.shadow.camera.updateProjectionMatrix();
      const t = this.tex = new T.Texture(img); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
      /* a pintura entra como luz: chamas e raios passam do limiar e ganham halo; longe do foco ela amacia um pouco */
      this.U = {t:{value:t}, j:{value:new T.Vector4(0, 0, 1, 1)}, T:{value:0}, f0:{value:new T.Vector2(...Q.fogo[0])}, f1:{value:new T.Vector2(...Q.fogo[1])}, raio:{value:Q.raio}, foco:{value:0}};
      const fundo = new T.Mesh(g, new T.ShaderMaterial({depthTest:false, depthWrite:false, fog:false, uniforms:this.U, vertexShader:'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader:`uniform sampler2D t; uniform vec4 j; uniform vec2 f0, f1; uniform float T, raio, foco; varying vec2 u; ${CINE_VOLTA}
        float chama(vec2 p, vec2 f){ vec2 d = (p - f) * vec2(1.5, 1.0); return smoothstep(.085, .01, length(d * vec2(1.0, .72))); }
        void main(){ vec2 p = vec2(j.x + u.x * j.z, j.y + (1.0 - u.y) * j.w); float a = chama(p, f0), b = chama(p, f1), q = max(a, b);
          p.x += q * sin(p.y * 95.0 + T * 9.0) * .0022 * (1.0 + sin(T * 5.3)); p.y += q * sin(p.x * 70.0 - T * 7.0) * .0028; vec3 c = texture2D(t, vec2(p.x, 1.0 - p.y), .35 + foco * 2.2).rgb; vec3 l = cineVolta(c);
          float lu = dot(l, vec3(.3, .6, .1)), pis = .84 + .16 * sin(T * 8.1 + p.x * 9.0) * sin(T * 5.7); l *= 1.0 + q * smoothstep(.45, 1.1, lu) * 1.9 * pis; l += vec3(1.0, .42, .12) * .10 * pis * (smoothstep(.42, .0, length((p - f0) * vec2(1.5, 1.0))) + smoothstep(.42, .0, length((p - f1) * vec2(1.5, 1.0))));
          if (raio > .5){ float d = p.x + p.y * .62, r = pow(max(0.0, sin(d * 34.0 + T * .05)), 6.0) * smoothstep(.62, .05, p.y) * smoothstep(.12, .34, p.x) * smoothstep(.66, .5, p.x); l += vec3(1.0, .78, .46) * r * .085 * (.8 + .2 * sin(T * .6 + d * 9.0)); }
          gl_FragColor = vec4(l * (1.0 - foco * .28), 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`})); fundo.frustumCulled = false; fundo.renderOrder = -20; c.add(fundo);
      const chao = new T.Mesh(new T.PlaneGeometry(30, 22), new T.ShadowMaterial({color:Q.sombra, opacity:.62, depthWrite:false})); chao.rotation.x = -Math.PI / 2; chao.position.set(0, 0, -11); chao.receiveShadow = true; chao.renderOrder = 1; c.add(chao);
      this.fx = efeitos3dCriar(T, c, {leve:true}); this.asp = innerWidth / innerHeight; this.jan = {x:.5, y:.5, s:.6, vx:0}; this.alvoJan(this.jan);
    }
    cfg(){ return emPe() ? SALAO3D.empe : innerHeight >= 560 ? SALAO3D.mesa : SALAO3D.deitado; }
    visivel(){ return !coberto(); }
    tamanho(w, h){ this.asp = w / h; this.alvoJan(this.jan, true); this.dom = true; }
    /* a janela da pintura que a tela mostra: centro (x, y) e fração da altura */
    alvoJan(d){ const c = this.cfg(), a = this.asp || innerWidth / innerHeight, s = Math.min(c.janela, 1.47 / a); d.s = s; d.x = lim(c.centro, .012 + s * a / 3, .988 - s * a / 3); d.y = Math.min(c.topo - (this.Q.sobe || 0) + s / 2, 1 - s / 2); return d; }
    /* quem está na equipe; o mais forte com corpo 3D lidera o cartaz */
    async elenco(){
      const time = (S.team || []).filter(Boolean), forca = c => { try { return charPower(c); } catch (e){ return 0; } }; /* v1.63: quem saiu da equipe sai de cena já, e quem chega espera o corpo 3D sem a figura pintada por cima (apareciam doze heróis) */
      const sai = this.vagas.filter(v => !time.includes(v.cid)); if (sai.length){ sai.forEach(v => this.tirar(v)); this.vagas = this.vagas.filter(v => time.includes(v.cid)); this.luzSombras(); }
      const espera3d = this.on ? [...document.querySelectorAll('#heroes .hero')].filter(e => Teatro3D.temCorpo(e.dataset.cid) && !this.vagas.some(v => v.cid === e.dataset.cid && v.A)) : []; espera3d.forEach(e => e.classList.add('h3-espera'));
      try { await Promise.all(time.map(k => Teatro3D.temCorpo(k) ? Teatro3D.carregarCorpo(k) : null)); } finally { espera3d.forEach(e => e.classList.remove('h3-espera')); } if (SL !== this || coberto()) return;
      const lider = [...time].sort((a, b) => (Teatro3D.temCorpo(b) - Teatro3D.temCorpo(a)) || forca(b) - forca(a))[0], resto = time.filter(c => c !== lider), peso = c => ({tanque:0, guerreiro:0, assassino:1, arqueiro:1, curandeiro:2, mago:2}[C(c).cls] ?? 1); resto.sort((a, b) => peso(a) - peso(b)); const ordem = lider ? [lider, ...resto] : [];
      this.vagas.filter(v => !ordem.includes(v.cid)).forEach(v => this.tirar(v)); this.vagas = this.vagas.filter(v => ordem.includes(v.cid));
      ordem.forEach((cid, i) => { let v = this.vagas.find(x => x.cid === cid); if (!v){ v = {cid, A:null}; this.vagas.push(v); } v.i = i; if (!v.A && Teatro3D.temCorpo(cid)){ const h = Teatro3D.tomarCorpo(cid, this); if (h){ v.h = h; v.A = new Teatro3D.Heroi(this.J, h, {cor:ELEM[C(cid).el].c, cls:C(cid).cls}); v.A.semRastro = true; v.A.guarda = v.A.guardaAlvo = i ? .22 : .5; this.reflexo(v); } } });
      this.luzSombras(); this.arrumar(); this.J.adotar = 0;
    }
    tirar(v){ if (v.r){ this.J.cena.remove(v.r); v.r.geometry.dispose(); v.r.material.dispose(); v.r = null; } if (v.A){ v.A.dispor(); v.A = null; } v.h = null; }
    entregou(h){ const v = this.vagas.find(x => x.h === h); if (v) this.tirar(v); }
    luzSombras(){ const sl = this.J.sombrasLeves; if (sl) for (let i = sl.length - 1; i >= 0; i--) if (!this.vagas.some(v => v.A && v.A.malha === sl[i])) sl.splice(i, 1); try { a3SombrasLeves(this.J, this.vagas.filter(v => v.A).map(v => v.A.malha)); } catch (e){} for (const v of this.vagas) if (v.A && !v.r) this.reflexo(v); }
    /* reflexo no mármore: o mesmo esqueleto, espelhado no chão, com a malha reduzida da sombra */
    reflexo(v){ const m = v.A.malha, g0 = m.geometry, s = g0.userData.sombra, T = this.T; if (v.r || !s || this.J.leve || !m.isSkinnedMesh || !m.material.map) return; const g = new T.BufferGeometry(); for (const k of ['position', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, g0.attributes[k]); g.setIndex(new T.BufferAttribute(g0.index.array.slice(s[0], s[0] + s[1]), 1));
      const mt = new T.MeshBasicMaterial({map:m.material.map, skinning:true, transparent:true, opacity:.34, color:0x9a8f88, fog:false}); mt.onBeforeCompile = sh => { sh.vertexShader = 'varying float vAl;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vAl = (modelMatrix * vec4(transformed, 1.0)).y;'); sh.fragmentShader = 'varying float vAl;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= smoothstep(-1.5, .05, vAl);'); }; mt.customProgramCacheKey = () => 'salao-reflexo';
      const r = v.r = new T.SkinnedMesh(g, mt); r.bindMode = 'detached'; r.bind(m.skeleton, new T.Matrix4()); r.frustumCulled = false; r.matrixAutoUpdate = false; r.matrix.makeScale(1, -1, 1); r.matrixWorldNeedsUpdate = true; r.renderOrder = 0; this.J.cena.add(r); }
    arrumar(){ const c = this.cfg(); this.alvoJan(this.alvo || (this.alvo = {})); for (const v of this.vagas){ const p = c.vagas[v.i] || c.vagas[5]; const q = this.Q.perto || 1; v.x = p[0] * q; v.z = -p[1] * q; v.g = p[2]; if (v.A){ if (!v.i && emPe()) v.z *= lim(Math.pow(v.A.altura / 1.8, .55), .84, 1.04);   /* em pé, líder baixo ou agachado vem mais à frente */ if (v.A.x !== v.x || v.A.z !== v.z) v.A.por(v.x, v.z, v.g); } } this.dom = true; this.ligarDom(); }
    /* o DOM continua dono do toque e das plaquinhas; aqui ele só acompanha o corpo */
    ligarDom(){ const L = [...document.querySelectorAll('#heroes .hero')]; for (const v of this.vagas){ v.el = L.find(e => e.dataset.cid === v.cid) || null; if (v.el){ v.el.classList.toggle('h3', !!v.A); v.el.classList.toggle('h3-pintado', !v.A); v.el.classList.toggle('h3-fundo', v.i > 2); } } }
    /* ---------- quadro ---------- */
    camera(dt){
      const Q = this.Q, d = this.alvo, j = this.jan, r = this.rel, foco = this.foco, cs = getComputedStyle ? this.par || (this.par = {x:0, y:0}) : null; let ax = d.x + this.olho.x * .006, ay = d.y + this.olho.y * .004, as = d.s * (1 - .012 * (1 + Math.sin(r * .22)));
      if (foco && foco.A){ const z = -foco.A.z, px = .5 + Q.f * foco.A.x / z / 1.5, py = Q.yh + Q.f * (Q.h - foco.A.altura * .60) / z, s = Math.min(1, Q.f * foco.A.altura / z / (emPe() ? .66 : .98)); ax = px + (emPe() ? 0 : s * this.asp / 1.5 * .02); ay = py; as = s; }
      const k = foco ? 1 - Math.exp(-dt * 5.5) : 1 - Math.exp(-dt * 4); j.x += (ax - j.x) * k; j.y += (ay - j.y) * k; j.s += (as - j.s) * k; this.zoom += ((foco ? 1 : 0) - this.zoom) * k; this.U.foco.value = this.zoom;
      const w = j.s * this.asp / 1.5, x0 = lim(j.x - w / 2, 0, Math.max(0, 1 - w)), y0 = lim(j.y - j.s / 2, 0, 1 - j.s), n = .5, F = 60, c = this.J.cam; this.U.j.value.set(x0, y0, w, j.s);
      c.position.set(0, Q.h, 0); c.rotation.set(0, 0, 0); c.updateMatrixWorld(true); c.near = n; c.far = F; c.projectionMatrix.makePerspective((x0 - .5) * 1.5 / Q.f * n, (x0 + w - .5) * 1.5 / Q.f * n, (Q.yh - y0) / Q.f * n, (Q.yh - y0 - j.s) / Q.f * n, n, F); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    }
    quadro(dt){
      this.rel += dt; this.U.T.value = this.rel % 1000; this.J.tempo = this.rel; this.fps = this.foco || performance.now() < this.toque ? SALAO3D.fpsToque : SALAO3D.fps;
      if ((this.gesto -= dt) < 0){ this.gesto = 6 + Math.random() * 6; const L = this.vagas.filter(v => v.A && v.A.estado === 'livre'); const v = L[Math.floor(Math.random() * L.length)]; if (v && !this.foco) this.pose(v, 1.5); }
      const mk = []; for (const v of this.vagas){ const A = v.A; if (!A) continue; if (v.solta && this.rel > v.solta){ v.solta = 0; A.ir('livre'); } const F = this.foco === v, tx = F ? 0 : this.olho.x * .35 + .28 * Math.sin(this.rel * .31 + v.i * 2.1) * Math.sin(this.rel * .17 + v.i); v.ox = (v.ox || 0) + ((tx - A.giro * .55) - (v.ox || 0)) * Math.min(1, dt * 2.4); A.olhaPara = {x:F ? -.04 : .05 * Math.sin(this.rel * .4 + v.i), y:lim(v.ox, -.5, .5)}; A.rumo = F ? 0 : v.g; A.visivel = !(this.foco && !F && v.z > this.foco.z - .4 && this.zoom > .12); if (v.r) v.r.visible = A.visivel; A.passo(dt); if (!A.visivel) continue; mk.push({x:A.x, z:A.z, r:.46, sombra:.62, marcas:[[A.cor, (F ? .9 : v.i ? .12 : .3) + .06 * Math.sin(this.rel * 1.6 + v.i), 1]]}); }
      this.fx.marcar(mk); this.fx.passo(dt); this.camera(dt); if (this.on) this.domSync();
    }
    domSync(){ const c = this.J.cam, V = this.V, W = this.J.W, H = this.J.H, foco = this.zoom > .02; for (const v of this.vagas){ const el = v.el; if (!el) continue; const alt = v.A ? v.A.altura : 1.85; V[0].set(v.x, 0, v.z).project(c); V[1].set(v.x, alt * 1.0, v.z).project(c); const x = (V[0].x * .5 + .5) * W, y = (.5 - V[0].y * .5) * H, h = y - (.5 - V[1].y * .5) * H; if (!this.dom && Math.abs((v.dx ?? 1e9) - x) < .4 && Math.abs(v.dy - y) < .4) continue; v.dx = x; v.dy = y; el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; if (this.dom || foco || Math.abs((v.dh || 0) - h) > 2){ v.dh = h; el.style.setProperty('--hh', h.toFixed(0) + 'px'); el.style.setProperty('--hw', (h * (v.A ? .46 : .62)).toFixed(0) + 'px'); el.style.zIndex = 20 + Math.round(20 + v.z); } } this.dom = false; }
    pose(v, seg){ v.A.ir('vitoria'); v.solta = this.rel + seg; }
    focar(cid){ const v = this.vagas.find(x => x.cid === cid); if (!v || !v.A) return false; this.foco = v; v.solta = 0; $('scene').classList.add('salao-foco'); v.A.ir('vitoria'); this.fx.onda(v.x, v.z, 1.5, v.A.cor, 1.1, 1); this.fx.brasas(this.V[0].set(v.x, .1, v.z), v.A.cor, 40, .8, 1.2, 1.2); this.toque = performance.now() + 2500; return true; }
    desfocar(){ if (!this.foco) return; const v = this.foco; this.foco = null; $('scene').classList.remove('salao-foco'); if (v.A) v.A.ir('livre'); }
    voltar(){ if (SL !== this || coberto()) return; const s = $('scene'); if (!s) return; Teatro3D.entrar(this, s, s.querySelector('.cena-reflexo')); this.elenco(); if (!this.on) this.ligar(); }
    ligar(){ this.on = true; $('scene').classList.add('salao3d'); this.dom = true; const cv = Teatro3D.canvas; if (cv && cv.animate) cv.animate([{opacity:0}, {opacity:1}], {duration:600, easing:'ease-out'}); }
    perdeu(){ this.on = false; if (SL === this) SL = null; const s = $('scene'); if (s) s.classList.remove('salao3d'); document.querySelectorAll('#heroes .hero').forEach(e => { e.classList.remove('h3', 'h3-pintado', 'h3-fundo'); e.style.translate = ''; }); this.vagas.forEach(v => { if (v.el){ v.el.style.translate = ''; } if (v.r){ v.r.geometry.dispose(); v.r.material.dispose(); } if (v.A) try { v.A.dispor(); } catch (e){} }); this.vagas = []; this.tex.dispose(); try { Teatro3D.descartar(this.J.cena); } catch (e){} const h = $('heroes'); if (h && h.children.length && !coberto()) renderHeroes(); }
  }
  const chaveCena = () => capituloDaCena() >= 2 ? 'acropole' : 'treino';
  async function montar(){
    if (SL || montando || !Teatro3D.disponivel() || falhou > 1) return; if (coberto() || document.hidden){ marcar(700); return; } montando = true; let s = null;
    try { const base = await Teatro3D.abrir(); if (!base) return; const chave = chaveCena(), img = await Teatro3D.imagem(SALAO3D.cenas[chave].img); if (!img || Teatro3D.base !== base) return;
      const J = Teatro3D.criarJ({area:5}); s = SL = new Salao(J, chave, img); const largar = () => { if (SL === s) SL = null; s.vagas.forEach(v => s.tirar(v)); s.tex.dispose(); if (Teatro3D.base === base) Teatro3D.descartar(J.cena); };   /* outra tela abriu no meio: os corpos ficam livres para ela */
      await s.elenco(); if (SL !== s || Teatro3D.base !== base) return; if (coberto()){ largar(); return; } if (!s.vagas.some(v => v.A)){ SL = null; falhou = 9; return; }
      s.asp = innerWidth / innerHeight; s.alvoJan(s.jan); s.camera(.016); await Teatro3D.aquecer(J, () => SL === s && !BT); if (SL !== s || Teatro3D.base !== base) return; if (BT || coberto()){ largar(); return; } Teatro3D.entrar(s, $('scene'), $('scene').querySelector('.cena-reflexo')); requestAnimationFrame(() => requestAnimationFrame(() => { if (SL === s){ s.ligar(); s.ligarDom(); } })); }
    catch (e){ console.warn('Salão 3D indisponível:', e); falhou++; if (s) s.perdeu(); SL = null; }
    finally { montando = false; }
  }
  function marcar(ms){ clearTimeout(espera); espera = setTimeout(() => Teatro3D.segurar(montar), ms); }
  /* chamado por renderHeroes(): as plaquinhas acabaram de ser refeitas */
  function arrumar(){
    if (!SL){ if (typeof Teatro3D === 'object' && Teatro3D.disponivel()) marcar(document.getElementById('abertura') ? 900 : 350); return; }
    if (SL.chave !== chaveCena()){ const v = SL; SL = null; v.on = false; v.vagas.forEach(x => v.tirar(x)); Teatro3D.descartar(v.J.cena); v.tex.dispose(); Teatro3D.sair(v); $('scene').classList.remove('salao3d'); marcar(50); return; }
    SL.ligarDom(); SL.dom = true; if (Teatro3D.cena === SL){ Teatro3D.acordar(); SL.elenco(); } else if (!BT && !montando) SL.voltar();
  }
  addEventListener('pointermove', e => { if (SL && e.pointerType === 'mouse'){ SL.olho.x = e.clientX / innerWidth * 2 - 1; SL.olho.y = e.clientY / innerHeight * 2 - 1; } }, {passive:true});
  addEventListener('pointerdown', () => { if (SL) SL.toque = performance.now() + 1500; }, {passive:true});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Teatro3D.acordar(); });
  return {arrumar, focar:cid => !!SL && SL.on && Teatro3D.cena === SL && SL.focar(cid), desfocar(){ if (SL) SL.desfocar(); }, get cena(){ return SL; }};
})();
