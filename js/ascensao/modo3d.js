/* =========================================================
   ASCENSÃO 3D (v0.12, primeira versão jogável) — só o HADES.
   Caminho fechado (nada de mapa aberto): lances de escada da Grécia → patamares-ARENA que se
   fecham com barreira de runas até a onda acabar → SUBCHEFE (Minotauro) → templo com o CHEFE
   (Quimera) em 3 fases, barra de vida grande no topo. Combate de ação sem a dificuldade dos
   "souls": ataques sempre sinalizados no chão, esquiva com invencibilidade e AUTO que vence se
   o Hades estiver forte (a chance de esquivar no AUTO cresce com o poder dele).
   Modelo do Hades: IA gratuita + pintura projetada (hades-ia.js); monstros, colunas, braseiros e
   ciprestes: arte pintada do jogo em "cartões" 3D. Celular primeiro (em pé e deitado).
   Números PROVISÓRIOS (balanceamento).
   ========================================================= */
const A3D = {
  recomendado:n => 900 + 650 * (n - 1),
  fatorHp:n => 1 + .45 * (n - 1), fatorAtk:n => 1 + .3 * (n - 1),
  mobs:{
    esqueleto:{img:'inimigos2d/espartoi', alt:1.75, hp:900, atk:85, vel:2.6, alc:1.8, prep:.55, cd:1.8},
    hoplita:{img:'inimigos2d/hoplita', alt:1.9, hp:1300, atk:80, vel:2.1, alc:2.2, prep:.65, cd:2.1},
    lobo:{img:'inimigos2d/lobo', alt:1.5, hp:800, atk:95, vel:3.6, alc:1.7, prep:.45, cd:1.6},
    satiro:{img:'inimigos2d/satiro', alt:1.75, hp:1000, atk:90, vel:2.8, alc:1.9, prep:.55, cd:1.9},
    automato:{img:'inimigos2d/automato', alt:2.0, hp:1600, atk:95, vel:1.9, alc:2.2, prep:.75, cd:2.2},
  },
  subchefe:{img:'inimigos2d/minotauro', nome:'Minotauro, Guardião da Escadaria', alt:3.2, hp:14000, atk:170, vel:2.4, alc:3, prep:.9, cd:2.2},
  chefe:{img:'inimigos2d/quimera', nome:'Quimera do Templo', alt:3.6, hp:32000, atk:190, vel:2.6, alc:3.4, prep:.95, cd:2},
};
let A3 = null;
function a3dEstado(){ if (!S.a3d || typeof S.a3d !== 'object') S.a3d = {max:0, estrelas:{}}; return S.a3d; }
function a3dStatsHades(){
  const o = S.owned.hades;
  const base = o ? heroStats('hades') : {hp:9000, atk:520, def:260, spd:110, crit:.15};
  return {hp:Math.round(base.hp * 3.2), atk:Math.round(base.atk * 1.6), crit:Math.min(.5, base.crit || .1), poder:o ? charPower('hades') : 1500, previa:!o};
}

/* ---------- tela de escolha (antes de carregar o 3D) ---------- */
function abrirAscensao3D(){
  const E = a3dEstado(), H = a3dStatsHades(), prox = Math.min(12, E.max + 1);
  const n = A3 && A3.nivelSel || prox;
  modal(`<div class="a3-menu"><small class="kicker">Ascensão 3D · só o Hades · primeira versão jogável</small><h3 class="serif">Subir ao Templo ${n}</h3>
    <p>Escadarias com monstros, patamares que se fecham até a onda acabar, o <b>Minotauro</b> no caminho e a <b>Quimera</b> esperando no templo, em 3 fases.</p>
    <div class="a3-niveis">${Array.from({length:12}, (_, i) => i + 1).map(k => `<button class="${k === n ? 'on' : ''}" ${k > prox ? 'disabled' : ''} onclick="A3=A3||{};A3.nivelSel=${k};closeModal();abrirAscensao3D()">${k}${E.estrelas[k] ? '<i>' + '★'.repeat(E.estrelas[k]) + '</i>' : ''}</button>`).join('')}</div>
    <p class="note">Poder recomendado: <b>${fmt(A3D.recomendado(n))}</b> · Hades: <b style="color:${H.poder >= A3D.recomendado(n) ? 'var(--ok)' : '#f87171'}">${fmt(H.poder)}</b>${H.previa ? ' (prévia)' : ''}. Com <b>AUTO</b>, um Hades forte vence sozinho.</p>
    <div class="row"><button class="btn gold big" onclick="closeModal();iniciarAscensao3D(${n})">Subir</button><button class="btn" onclick="closeModal()">Voltar</button></div></div>`);
}

/* ---------- jogo ---------- */
async function iniciarAscensao3D(nivel){
  if (A3 && A3.vivo) return;
  const ov = document.createElement('div'); ov.className = 'a3'; ov.id = 'a3';
  ov.innerHTML = `<canvas></canvas>
    <div class="a3-topo"><div class="a3-heroi"><b>Hades</b><div class="a3-hp"><i id="a3Hp"></i></div><div class="a3-en"><i id="a3En"></i></div></div>
      <div class="a3-meio"><small id="a3Fase">Templo ${nivel}</small><b id="a3Obj">Suba a escadaria</b></div>
      <div class="a3-ctl"><button id="a3Auto" onclick="A3&&A3.alternarAuto()">AUTO</button>${botaoOpcoesLuta()}<button onclick="sairAscensao3D()">✕</button></div></div>
    <div class="a3-chefe" id="a3Chefe" hidden><b id="a3ChefeN"></b><div class="a3-chefe-bar"><i id="a3ChefeHp"></i><s id="a3ChefeRec"></s><em style="left:70%"></em><em style="left:35%"></em></div></div>
    <div class="a3-aviso" id="a3Aviso"></div><div class="a3-flut" id="a3Flut"></div>
    <div class="a3-joy" id="a3Joy"><i></i></div>
    <div class="a3-bts"><button class="a3-b esq" data-b="esq">Esquiva</button><button class="a3-b hab" data-b="hab"><span>Chains</span><i class="cd" id="a3HabCd"></i></button>
      <button class="a3-b esp" data-b="esp"><span>Judgment</span><i class="en" id="a3EspEn"></i></button><button class="a3-b atk" data-b="atk">Atacar</button></div>
    <div class="a3-carregando" id="a3Carr">Preparando a escadaria…</div><div class="a3-res" id="a3Res"></div>`;
  document.body.appendChild(ov);
  document.querySelectorAll('.screen.on').forEach(s => s.classList.remove('on'));
  const J = A3 = {vivo:true, ov, nivel, auto:S.settings.a3Auto !== false, raf:0, tempo:0, inimigos:[], efeitos:[], tremor:0, parado:0, fase:'subindo', acabou:false, quedas:0, abates:0, nivelSel:nivel};
  try {
    await loadThree();
    const imgs = await a3dCarregarImagens();
    if (!J.vivo) return;
    a3dMontar(J, imgs);
    $('a3Carr').remove();
    a3dAviso(`<small>Ascensão · Templo ${nivel}</small>A Escadaria do Submundo`, 2000);
    J.ult = performance.now(); J.raf = requestAnimationFrame(t => a3dQuadro(J, t));
  } catch (e){ const c = $('a3Carr'); if (c) c.innerHTML = `Não foi possível abrir o 3D: ${e.message || e}<br><button class="btn" onclick="sairAscensao3D()">Voltar</button>`; }
}
function a3dCarregarImagens(){
  const ks = ['hades3d/frente', 'hades3d/costas', 'hades3d/perfil-esq', 'hades3d/perfil-dir', 'escadaria/chao', 'escadaria/coluna', 'escadaria/braseiro', 'escadaria/cipreste', 'escadaria/templo',
    ...Object.values(A3D.mobs).map(m => m.img), A3D.subchefe.img, A3D.chefe.img].filter((k, i, a) => a.indexOf(k) === i);
  const extras = [...Object.values(A3D.mobs).map(m => m.img + '-ataque'), A3D.subchefe.img + '-ataque', A3D.chefe.img + '-ataque'];
  const um = k => new Promise(ok => { if (!ASSETS_IMG[k]){ ok([k, null]); return; } const i = new Image(); i.onload = () => ok([k, i]); i.onerror = () => ok([k, null]); i.src = ASSETS_IMG[k]; });
  return Promise.all([...ks, ...extras].map(um)).then(l => Object.fromEntries(l));
}

/* ---------- cenário ---------- */
function a3dMontar(J, imgs){
  const T = THREE, ov = J.ov, cv = ov.querySelector('canvas');
  const r = J.r = new T.WebGLRenderer({canvas:cv, antialias:true});
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .8;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  /* luz de entardecer: sol baixo e quente de um lado, céu frio do outro, neblina violeta (nada de mármore "estourado") */
  const cena = J.cena = new T.Scene(); cena.background = new T.Color(0x14121c); cena.fog = new T.Fog(0x2a2232, 16, 58);
  cena.add(new T.HemisphereLight(0x8fa2d8, 0x2a1a1c, .42));
  const contra = new T.DirectionalLight(0x6f8fd0, .35); contra.position.set(-8, 6, 30); cena.add(contra);
  const sol = J.sol = new T.DirectionalLight(0xffb878, 1.75); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0006;
  Object.assign(sol.shadow.camera, {left:-8, right:8, top:8, bottom:-8, near:1, far:40}); cena.add(sol); cena.add(sol.target);
  const tex = (img, rep) => { const t = new T.Texture(img); t.encoding = T.sRGBEncoding; t.needsUpdate = true; if (rep){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 4; return t; };
  /* céu e nuvens antigos: só se o entorno (cenario3d.js, v0.13) não estiver carregado */
  if (typeof a3dEntorno !== 'function' && imgs['escadaria/fundo3']){ const c = new T.Mesh(new T.CylinderGeometry(90, 90, 70, 48, 1, true), new T.MeshBasicMaterial({map:tex(imgs['escadaria/fundo3'], [3, 1]), side:T.BackSide, fog:false}));
    c.position.y = 18; cena.add(c); J.ceu = c; }
  /* mar de nuvens embaixo */
  if (typeof a3dEntorno !== 'function'){ const nv = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshBasicMaterial({color:0x8a7a9a, transparent:true, opacity:.55, fog:true})); nv.rotation.x = -Math.PI / 2; nv.position.y = -6; cena.add(nv); }
  /* caminho: escada → arena → ... → templo */
  const seg = J.seg = []; let z = 0, y = 0;
  const escada = (n, alto = .28, fundo = .62) => { seg.push({t:'escada', z0:z, z1:z + n * fundo, y0:y, y1:y + n * alto, meia:2.7, n, alto, fundo}); z += n * fundo; y += n * alto; };
  const arena = (tam, onda, nome) => { seg.push({t:'arena', z0:z, z1:z + tam, y, meia:tam / 2, onda, nome}); z += tam; };
  escada(10); arena(14, {mobs:['esqueleto', 'esqueleto', 'lobo', 'satiro']}, 'Patamar das Sombras');
  escada(12); arena(14, {mobs:['hoplita', 'esqueleto', 'lobo', 'automato', 'satiro', 'lobo']}, 'Patamar de Bronze');
  escada(10); arena(16, {sub:true, mobs:['esqueleto', 'hoplita']}, 'Portão do Guardião');
  escada(14); arena(22, {chefe:true}, 'Templo da Quimera');
  J.fimZ = z;
  const chaoT = imgs['escadaria/chao'] ? tex(imgs['escadaria/chao'], [1, 1]) : null;
  const marm = (rep) => new T.MeshStandardMaterial({map:chaoT ? (() => { const t = chaoT.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t; })() : null, color:chaoT ? 0x9a9184 : 0x8a8276, roughness:.88, metalness:.02});
  J.marm = marm;
  /* degraus: uma malha instanciada por lance */
  for (const s of seg){
    if (s.t === 'escada'){
      const g = new T.BoxGeometry(s.meia * 2, s.alto, s.fundo), m = new T.InstancedMesh(g, marm([3, .4]), s.n), mt = new T.Matrix4();
      for (let i = 0; i < s.n; i++){ mt.makeTranslation(0, s.y0 + s.alto * (i + .5) - s.alto * .5 + s.alto / 2, s.z0 + s.fundo * (i + .5)); m.setMatrixAt(i, mt); }
      /* base maciça sob a escada */
      const base = new T.Mesh(new T.BoxGeometry(s.meia * 2 + .6, 4, s.z1 - s.z0), new T.MeshStandardMaterial({color:0x6c6470, roughness:.95}));
      base.position.set(0, s.y0 - 2 + (s.y1 - s.y0) * .35, (s.z0 + s.z1) / 2); base.rotation.x = -Math.atan2(s.y1 - s.y0, s.z1 - s.z0); cena.add(base);
      m.receiveShadow = true; cena.add(m);
    } else {
      const p = new T.Mesh(new T.BoxGeometry(s.meia * 2, .5, s.z1 - s.z0), marm([s.meia / 2.5, (s.z1 - s.z0) / 5])); p.position.set(0, s.y - .25, (s.z0 + s.z1) / 2); p.receiveShadow = true; cena.add(p);
      const borda = new T.Mesh(new T.BoxGeometry(s.meia * 2 + .5, 3, s.z1 - s.z0 + .5), new T.MeshStandardMaterial({color:0x5c5462, roughness:.95})); borda.position.set(0, s.y - 2.05, (s.z0 + s.z1) / 2); cena.add(borda);
      /* barreira de runas (aparece quando a arena fecha) */
      const bar = new T.Mesh(new T.CylinderGeometry(Math.max(s.meia, (s.z1 - s.z0) / 2) * 1.05, Math.max(s.meia, (s.z1 - s.z0) / 2) * 1.05, 3.2, 48, 1, true),
        new T.MeshBasicMaterial({color:0x66d6c2, transparent:true, opacity:0, side:T.DoubleSide, depthWrite:false, blending:T.AdditiveBlending}));
      bar.position.set(0, s.y + 1.4, (s.z0 + s.z1) / 2); cena.add(bar); s.barreira = bar;
    }
  }
  /* adereços pintados em "cartões" (colunas, braseiros, ciprestes) ao longo do caminho */
  const cartao = (img, alt, x, yy, zz) => { if (!img) return null; const t = tex(img), sp = new T.Sprite(new T.SpriteMaterial({map:t, transparent:true, alphaTest:.25}));
    sp.center.set(.5, 0); sp.scale.set(alt * img.width / img.height, alt, 1); sp.position.set(x, yy, zz); cena.add(sp); return sp; };
  J.fogos = [];
  seg.forEach((s, i) => {
    if (s.t === 'escada'){ for (let k = 1; k < s.n; k += 4){ const zz = s.z0 + s.fundo * k, yy = s.y0 + s.alto * k; cartao(imgs['escadaria/coluna'], 4.2, -s.meia - .6, yy, zz); cartao(imgs['escadaria/coluna'], 4.2, s.meia + .6, yy, zz);
        if (k % 8 === 1){ cartao(imgs['escadaria/cipreste'], 5.5, -s.meia - 2.4, yy - .6, zz + .8); cartao(imgs['escadaria/cipreste'], 5.5, s.meia + 2.4, yy - .6, zz + .8); } } }
    else {
      const cs = [[-s.meia + .6, s.z0 + .8], [s.meia - .6, s.z0 + .8], [-s.meia + .6, s.z1 - .8], [s.meia - .6, s.z1 - .8]];
      cs.forEach(([x, zz]) => { const b = cartao(imgs['escadaria/braseiro'], 1.6, x, s.y, zz); if (b){ const l = new T.PointLight(0xff9a40, 1.1, 9, 2); l.position.set(x, s.y + 1.7, zz); cena.add(l); J.fogos.push(l); } });
      if (s.onda && s.onda.chefe && imgs['escadaria/templo']){ const tp = cartao(imgs['escadaria/templo'], 13, 0, s.y - .3, s.z1 + 2.5); if (tp) tp.material.fog = true; }
    }
  });
  /* v0.13: montanha, abismo, templos, titã, névoa e brasas em volta do caminho */
  if (typeof a3dEntorno === 'function') J.entorno = a3dEntorno(J, T, imgs);
  /* HADES */
  const h = criarHadesIA(T, {frente:imgs['hades3d/frente'], costas:imgs['hades3d/costas'], esq:imgs['hades3d/perfil-esq'], dir:imgs['hades3d/perfil-dir']});
  h.scale.setScalar(.82); h.castShadow = true;
  const grp = new T.Group(); grp.add(h); cena.add(grp);
  const st = a3dStatsHades();
  J.h = {grp, malha:h, x:0, z:1.2, y:0, rot:0, vx:0, vz:0, hp:st.hp, max:st.hp, atk:st.atk, crit:st.crit, poder:st.poder, energia:0, cdHab:0, cdEsq:0, inv:0, estado:'livre', t:0, combo:0, comboT:0, fila:false};
  /* aura sob os pés (fogo das almas) */
  const aura = new T.Mesh(new T.RingGeometry(.55, .9, 40), new T.MeshBasicMaterial({color:0x66d6c2, transparent:true, opacity:.35, blending:T.AdditiveBlending, depthWrite:false}));
  aura.rotation.x = -Math.PI / 2; cena.add(aura); J.h.aura = aura;
  J.h.rastro = typeof criarRastroEspada === 'function' ? criarRastroEspada(T, cena, h.userData.rig) : null;
  J.chute = new T.Vector3();   /* tranco da câmera no impacto */
  /* câmera */
  J.cam = new T.PerspectiveCamera(50, 1, .1, 200); J.camAlvo = new T.Vector3();
  J.tam = () => { const w = ov.clientWidth, hh = ov.clientHeight, dpr = Math.min(typeof DESEMPENHO === 'object' && DESEMPENHO.movel ? 1.5 : 2, devicePixelRatio || 1) * (J.q || 1); r.setPixelRatio(dpr); r.setSize(w, hh, false); J.cam.aspect = w / hh; J.retrato = hh > w * 1.05; J.cam.fov = J.retrato ? 62 : 50; J.cam.updateProjectionMatrix(); ov.classList.toggle('retrato', J.retrato); };
  J.tam(); addEventListener('resize', J.tam);
  J.imgs = imgs; J.tex = tex;
  a3dControles(J);
  J.alternarAuto = () => { J.auto = !J.auto; S.settings.a3Auto = J.auto; save(); $('a3Auto').classList.toggle('on', J.auto); };
  $('a3Auto').classList.toggle('on', J.auto);
  if (typeof SOM === 'object'){ SOM.prepararVozes(['hades']); }
  a3dHud(J);
}
const a3dSeg = (J, z) => J.seg.find(s => z >= s.z0 - 1e-6 && z <= s.z1 + 1e-6) || (z < 0 ? J.seg[0] : J.seg[J.seg.length - 1]);
function a3dChao(J, z){ const s = a3dSeg(J, z); if (s.t === 'arena') return s.y; const k = Math.max(0, Math.min(1, (z - s.z0) / (s.z1 - s.z0))); return s.y0 + (s.y1 - s.y0) * k; }

/* ---------- controles (toque + teclado) ---------- */
function a3dControles(J){
  J.tecla = {}; J.toque = {mx:0, mz:0}; J.apertos = {};
  J.onKey = e => { const d = e.type === 'keydown', c = e.code;
    if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c)){ J.tecla[c] = d; e.preventDefault(); }
    if (!d || e.repeat) return;
    const m = {KeyJ:'atk', KeyK:'hab', KeyU:'esp', Space:'esq', ShiftLeft:'esq'}[c]; if (m){ J.apertos[m] = true; e.preventDefault(); }
    if (c === 'KeyT') J.alternarAuto(); if (c === 'Escape') sairAscensao3D(); };
  addEventListener('keydown', J.onKey); addEventListener('keyup', J.onKey);
  J.ov.querySelectorAll('.a3-b').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); J.apertos[b.dataset.b] = true; b.classList.add('ap'); setTimeout(() => b.classList.remove('ap'), 120); }));
  const joy = $('a3Joy'), jb = joy.firstElementChild; let id = null;
  const mv = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const m = Math.hypot(dx, dy); if (m > 1){ dx /= m; dy /= m; }
    J.toque.mx = Math.abs(dx) > .12 ? dx : 0; J.toque.mz = Math.abs(dy) > .12 ? dy : 0; jb.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mv(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const fim = e => { if (e.pointerId !== id) return; id = null; J.toque.mx = J.toque.mz = 0; jb.style.transform = ''; };
  joy.addEventListener('pointerup', fim); joy.addEventListener('pointercancel', fim);
}

/* ---------- efeitos ---------- */
function a3dSprite(J, chave, cor){ const src = typeof vfxSrc === 'function' && vfxSrc(chave, cor); if (!src) return null;
  const im = new Image(); im.src = src; const t = new THREE.Texture(im); im.onload = () => { t.needsUpdate = true; }; t.encoding = THREE.sRGBEncoding;
  return new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending})); }
function a3dFx(J, chave, cor, pos, tam, dur, o = {}){
  const sp = a3dSprite(J, chave, cor); if (!sp) return;
  sp.position.copy(pos); sp.scale.set(tam * (o.prop ? 1 : 1), tam * (o.prop || 1), 1); sp.material.rotation = o.rot || 0; J.cena.add(sp);
  J.efeitos.push({o:sp, t:0, dur, cresce:o.cresce || 1.25, base:tam, prop:o.prop || 1, gira:o.gira || 0});
}
function a3dDecal(J, x, z, raio, cor, dur, o = {}){
  const g = o.cone ? new THREE.CircleGeometry(raio, 32, -o.cone / 2, o.cone) : new THREE.RingGeometry(raio * .08, raio, 40);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:.0, depthWrite:false, side:THREE.DoubleSide}));
  m.rotation.x = -Math.PI / 2; if (o.rot != null) m.rotation.z = o.rot; m.position.set(x, a3dChao(J, z) + .04, z); J.cena.add(m);
  J.efeitos.push({o:m, t:0, dur, decal:true, enche:o.enche !== false});
  return m;
}
function a3dNum(J, pos, txt, cls){
  const v = pos.clone().project(J.cam); if (v.z > 1) return;
  const d = document.createElement('div'); d.className = 'a3-num ' + (cls || ''); d.textContent = txt;
  d.style.left = ((v.x + 1) / 2 * J.ov.clientWidth) + 'px'; d.style.top = ((1 - v.y) / 2 * J.ov.clientHeight) + 'px';
  $('a3Flut').appendChild(d); d.animate([{transform:'translate(-50%,0) scale(.6)', opacity:0}, {transform:'translate(-50%,-26px) scale(1.15)', opacity:1, offset:.2}, {transform:'translate(-50%,-64px)', opacity:0}], {duration:900, easing:'ease-out'}).finished.then(() => d.remove());
}
function a3dAviso(html, ms = 1600, cls = ''){
  const a = $('a3Aviso'); if (!a) return; a.className = 'a3-aviso ' + cls; a.innerHTML = html; a.getAnimations().forEach(x => x.cancel());
  a.animate([{opacity:0, transform:'translate(-50%,-50%) scale(1.2)'}, {opacity:1, transform:'translate(-50%,-50%) scale(1)', offset:.15}, {opacity:1, offset:.8}, {opacity:0}], {duration:ms, fill:'forwards'});
}
function a3dTremor(J, v){ J.tremor = Math.max(J.tremor, v); }

/* ---------- inimigos ---------- */
function a3dCriarInimigo(J, tipo, x, z, o = {}){
  const b = o.chefe ? A3D.chefe : o.sub ? A3D.subchefe : A3D.mobs[tipo], n = J.nivel, img = J.imgs[b.img];
  const t1 = a3dTexDe(J, img), imA = J.imgs[b.img + '-ataque'], t2 = a3dTexDe(J, imA);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t1, transparent:true, alphaTest:.2, color:0xffffff}));
  sp.center.set(.5, 0); const asp = img ? img.width / img.height : .7; sp.scale.set(b.alt * asp, b.alt, 1);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(b.alt * .28, 24), new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:.35, depthWrite:false}));
  sombra.rotation.x = -Math.PI / 2; J.cena.add(sombra); J.cena.add(sp);
  const fHp = o.chefe || o.sub ? 1 + .55 * (n - 1) : A3D.fatorHp(n);
  const e = {tipo, b, sp, sombra, t1, t2, asp, x, z, y:a3dChao(J, z), hp:Math.round(b.hp * fHp), max:Math.round(b.hp * fHp), atk:Math.round(b.atk * A3D.fatorAtk(n)), vivo:true, estado:'andar', t:0, cd:.8 + Math.random(),
    stun:0, chefe:!!o.chefe, sub:!!o.sub, voa:tipo === 'harpia', flash:0, fase:1, entra:.5, vx:0, vz:0, golpe:null};
  if (!o.chefe && !o.sub){ const hb = document.createElement('div'); hb.className = 'a3-hpb'; hb.innerHTML = '<i></i>'; $('a3Flut').appendChild(hb); e.hpEl = hb; }
  J.inimigos.push(e); return e;
}
/* a arte pintada olha para a DIREITA; para olhar para a esquerda usa a mesma textura espelhada
   (no three r128 a escala negativa de um Sprite é ignorada, então o espelho precisa ser na textura) */
function a3dTexDe(J, img){ if (!img) return null; J.texCache = J.texCache || new Map(); let t = J.texCache.get(img); if (!t){ t = J.tex(img); J.texCache.set(img, t); } return t; }
function a3dEspelho(t){ if (!t.espelho){ const m = t.clone(); m.repeat.x = -1; m.offset.x = 1; m.needsUpdate = true; t.espelho = m; } return t.espelho; }
function a3dPose(e, atk){ e.poseAtk = !!atk; const base = atk && e.t2 ? e.t2 : e.t1; if (!base) return; const t = e.rosto < 0 ? a3dEspelho(base) : base;
  if (e.sp.material.map !== t){ e.sp.material.map = t; e.sp.material.needsUpdate = true; const im = base.image; if (im){ e.asp = im.width / im.height; } } }

/* ---------- dano ---------- */
function a3dFerir(J, e, mult, o = {}){
  if (!e.vivo || e.entra > 0) return 0;
  const H = J.h, crit = Math.random() < H.crit;
  let v = Math.round(H.atk * mult * (.9 + Math.random() * .2) * (crit ? 1.6 : 1));
  if (e.invul > 0) v = Math.round(v * .15);
  e.hp -= v; e.flash = 1; e.reage = Math.min(1.3, (e.reage || 0) + (o.forte ? 1.1 : .75)); a3dNum(J, new THREE.Vector3(e.x, e.y + e.b.alt * .8, e.z), fmt(v), crit ? 'crit' : '');
  if (!e.chefe && !e.sub || o.forte){ e.stun = Math.max(e.stun, o.stun || .25); if (e.estado === 'prep'){ e.estado = 'andar'; e.salto = null; } }
  const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) || 1, k = (o.empurra || 2) * (e.chefe || e.sub ? .2 : 1);
  e.vx += dx / d * k * 3; e.vz += dz / d * k * 3;
  H.energia = Math.min(100, H.energia + (o.energia != null ? o.energia : 5));
  if (e.hp <= 0){ e.hp = 0; e.vivo = false; e.estado = 'morto'; e.t = 0; J.abates++;
    if (typeof SOM === 'object') SOM.ataque('monstro:' + (e.chefe ? 'quimera' : e.sub ? 'minotauro' : e.tipo), 'morte');
    a3dFx(J, 'vfx/hades-impacto', null, new THREE.Vector3(e.x, e.y + e.b.alt * .5, e.z), e.b.alt * 1.2, .5);
    a3dAlma(J, new THREE.Vector3(e.x, e.y + e.b.alt * .6, e.z)); }
  if (e.sp) a3dVisualInimigo(J, e, 0);   /* a reação já aparece no quadro congelado do impacto */
  return v;
}
function a3dSofrer(J, mult, fonte, o = {}){
  const H = J.h; if (H.inv > 0 || J.acabou) return;
  const v = Math.max(1, Math.round(fonte.atk * mult * (.9 + Math.random() * .2)));
  H.hp -= v; H.energia = Math.min(100, H.energia + 4); H.flash = 1;
  a3dNum(J, new THREE.Vector3(H.x, H.y + 2, H.z), fmt(v), 'heroi'); a3dTremor(J, o.forte ? .5 : .18);
  if (typeof som === 'function') som('dano', {intervalo:80});
  if (o.forte){ const dx = H.x - fonte.x, dz = H.z - fonte.z, d = Math.hypot(dx, dz) || 1; H.vx += dx / d * 9; H.vz += dz / d * 9; }
  if (H.hp <= 0){ H.hp = 0; a3dFim(J, false); }
}

/* ---------- ações do Hades (corpo inteiro: investida, giro, salto; o esqueleto vem na próxima etapa) ---------- */
function a3dGolpe(J){
  const H = J.h, forte = H.combo === 2, alc = forte ? 3.4 : 2.6, mult = [1, 1.15, 2.1][H.combo];
  const fx = Math.sin(H.rot), fz = Math.cos(H.rot);
  const centro = new THREE.Vector3(H.x + fx * 1.2, H.y + 1.25, H.z + fz * 1.2);
  /* com o rastro 3D na lâmina, o corte pintado fica mais discreto (só o brilho do arco) */
  a3dFx(J, 'vfx/hades-corte', null, centro, (forte ? 4.2 : 3.2) * (H.rastro ? .85 : 1), H.rastro ? .2 : .28, {prop:.32, rot:(H.combo === 1 ? .5 : -.4) + (Math.random() - .5) * .3});
  if (forte){ const px = H.x + fx * 1.4, pz = H.z + fz * 1.4;
    a3dDecal(J, px, pz, 2.8, 0xc51f36, .45, {enche:false}); a3dTremor(J, .45);
    a3dPoeira(J, px, pz, 11, 1); }
  let acertou = 0;
  for (const e of J.inimigos){ if (!e.vivo) continue; const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) - (e.chefe || e.sub ? 1.1 : .3);
    if (d > alc) continue; const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)))); if (ang > (forte ? 2.4 : 1.25)) continue;
    a3dFerir(J, e, mult, {empurra:forte ? 3.4 : 1.6, stun:forte ? .55 : .25, forte}); acertou++;
    a3dFx(J, 'vfx/hades-impacto', null, new THREE.Vector3(e.x, e.y + e.b.alt * .55, e.z), forte ? 2.2 : 1.5, .26); }
  if (typeof SOM === 'object') SOM.ataque('heroi:hades', acertou ? (forte ? 'forte' : 'acerto') : 'golpe', {intervalo:50});
  /* peso do golpe: congela um instante (hit-stop) e dá um tranco na câmera para o lado do corte */
  if (acertou){ J.parado = Math.max(J.parado, forte ? .11 : .055 + Math.min(.03, (acertou - 1) * .01));
    if (J.chute) J.chute.set(fx * (forte ? .38 : .16), forte ? -.22 : -.05, fz * (forte ? .38 : .16)); }
}
/* poeira que se espalha do ponto do impacto (sprites de fumaça macia, sem textura externa) */
function a3dPoeira(J, x, z, n, forca, o = {}){
  if (!J.texPoeira){ const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.45, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    J.texPoeira = new THREE.CanvasTexture(c); }
  const y = a3dChao(J, z);
  for (let i = 0; i < n; i++){
    const a = i / n * Math.PI * 2 + Math.random() * .5, v = (2.2 + Math.random() * 1.6) * forca;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:J.texPoeira, color:o.cor != null ? o.cor : 0x7d684e, transparent:true, opacity:.75, depthWrite:false}));
    const tam = 1.1 + Math.random() * .7; sp.position.set(x + Math.sin(a) * .5, y + .4 + Math.random() * .25, z + Math.cos(a) * .5); sp.scale.set(tam, tam, 1); J.cena.add(sp);
    J.efeitos.push({o:sp, t:0, dur:.7 + Math.random() * .3, cresce:2.2, base:tam, prop:1, gira:0, vel:new THREE.Vector3(Math.sin(a) * v, (.5 + Math.random() * .6) * (o.sobe || 1), Math.cos(a) * v), poeira:true});
  }
}
/* Correntes do Estige: o círculo avisa na hora; o puxão e o dano saem quando os braços abrem no giro (H.t ≈ .16) */
function a3dHabilidade(J){
  const H = J.h; H.cdHab = 6; H.estado = 'hab'; H.t = 0; H.habFeito = false;
  a3dAviso('<small>Hades</small>Chains of the Styx', 900, 'hab'); if (typeof SOM === 'object') SOM.ataque('heroi:hades', 'ativa');
  a3dDecal(J, H.x, H.z, 7, 0x66d6c2, .7, {enche:false});
}
function a3dCorrentes(J){
  const H = J.h; let n = 0;
  for (const e of J.inimigos){ if (!e.vivo) continue; const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz); if (d > 7.5) continue;
    if (!e.chefe && !e.sub){ e.x = H.x + dx / d * 1.6; e.z = H.z + dz / d * 1.6; }
    a3dFerir(J, e, 2.2, {stun:1.2, forte:true, empurra:.2}); a3dFx(J, 'vfx/hades-impacto', '#66d6c2', new THREE.Vector3(e.x, e.y + e.b.alt * .5, e.z), 1.8, .4); n++; }
  a3dTremor(J, .3); if (n) J.parado = Math.max(J.parado, .06);
}
/* Julgamento do Submundo: os inimigos ficam suspensos (J.cine) enquanto o Hades salta, ergue a espada e
   CRAVA no chão; o selo, o dano e a poeira saem exatamente na batida da animação (H.t ≈ 1,02) */
function a3dEspecial(J){
  const H = J.h, pula = especialSemAnimacao(); H.energia = 0; H.estado = 'esp'; H.t = pula ? .78 : 0; H.inv = 2; H.espFeito = false;
  J.cine = pula ? .28 : 1.1; J.camZoom = pula ? 0 : 1.2;
  if (typeof som === 'function') som('especial'); if (typeof SOM === 'object'){ SOM.ataque('heroi:hades', 'especial'); SOM.falar('hades', {atraso:.1}); }
  a3dAviso('<small>Hades</small>Judgment of the Underworld', pula ? 900 : 1600, pula ? 'hab' : 'esp');
}
function a3dJulgamento(J){
  const H = J.h, g = new THREE.PlaneGeometry(16, 16), src = vfxSrc('vfx/hades-selo-julgamento');
  if (src){ const im = new Image(); im.src = src; const t = new THREE.Texture(im); im.onload = () => t.needsUpdate = true; t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map:t, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending})); m.rotation.x = -Math.PI / 2; m.position.set(H.x, H.y + .06, H.z); J.cena.add(m);
    J.efeitos.push({o:m, t:0, dur:1.4, selo:true}); }
  for (const e of J.inimigos){ if (!e.vivo) continue; const d = Math.hypot(e.x - H.x, e.z - H.z); if (d > 11) continue;
    a3dFerir(J, e, 6.5, {stun:1, forte:true, empurra:3, energia:0}); a3dFx(J, 'vfx/hades-corte', null, new THREE.Vector3(e.x, e.y + e.b.alt * .5, e.z), 3.6, .35, {prop:.32, rot:Math.random() * 3}); }
  const fx = Math.sin(H.rot), fz = Math.cos(H.rot);
  a3dPoeira(J, H.x + fx * .9, H.z + fz * .9, 14, 1.4);
  a3dTremor(J, .8); J.parado = Math.max(J.parado, .14); if (J.chute) J.chute.set(0, -.35, 0);
  if (typeof som === 'function') som('pesado');
}

/* ---------- atualização ---------- */
function a3dQuadro(J, agora){
  if (!J.vivo) return; J.raf = requestAnimationFrame(t => a3dQuadro(J, t));
  const real = Math.min(.05, Math.max(0, (agora - J.ult) / 1000)); J.ult = agora;
  if (J.pausado || document.hidden) return;
  let dt = real; if (J.parado > 0){ J.parado -= real; dt = 0; }
  /* J.cine (especial): só o Hades se move; inimigos e roteiro esperam a batida */
  if (dt > 0 && !J.acabou){ J.tempo += dt; a3dHeroi(J, dt); if (J.cine > 0) J.cine -= dt; else { a3dInimigos(J, dt); a3dRoteiro(J); } }
  a3dEfeitos(J, real); a3dCamera(J, real); a3dHud(J, real);
  if (J.entorno) J.entorno.atualizar(real);
  J.r.render(J.cena, J.cam);
}
function a3dEntrada(J){
  const H = J.h, ent = {mx:0, mz:0, atk:J.apertos.atk, hab:J.apertos.hab, esp:J.apertos.esp, esq:J.apertos.esq};
  ent.mx = (J.tecla.KeyD || J.tecla.ArrowRight ? 1 : 0) - (J.tecla.KeyA || J.tecla.ArrowLeft ? 1 : 0) || J.toque.mx;
  ent.mz = (J.tecla.KeyW || J.tecla.ArrowUp ? 1 : 0) - (J.tecla.KeyS || J.tecla.ArrowDown ? 1 : 0) || -J.toque.mz;
  J.apertos = {};
  const manual = ent.mx || ent.mz || ent.atk || ent.hab || ent.esp || ent.esq;
  if (J.auto && !manual) a3dAuto(J, ent);
  return ent;
}
/* AUTO: vai ao inimigo mais perto, ataca, usa habilidades e esquiva dos golpes marcados (melhor quanto mais forte o Hades) */
function a3dAuto(J, ent){
  const H = J.h, vivos = J.inimigos.filter(e => e.vivo && e.entra <= 0);
  const razao = H.poder / A3D.recomendado(J.nivel), chanceEsq = Math.max(.5, Math.min(.95, .5 + .8 * (razao - .8)));
  for (const e of vivos){ if (e.estado === 'prep' && e.golpe && !e.decidiu){ e.decidiu = true; e.vaiEsquivar = Math.random() < chanceEsq; }
    if (e.estado === 'prep' && e.vaiEsquivar && H.cdEsq <= 0 && a3dNaArea(e, H.x, H.z, .8)){ ent.esq = true; const dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz) || 1; ent.mx = dx / d; ent.mz = dz / d; return; } }
  if (!vivos.length){ ent.mz = 1; return; }
  const alvo = vivos.sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z))[0];
  const dx = alvo.x - H.x, dz = alvo.z - H.z, d = Math.hypot(dx, dz), alc = (alvo.chefe || alvo.sub ? 2.9 : 2.1);
  if (d > alc){ ent.mx = dx / d; ent.mz = dz / d; } else { H.rot = Math.atan2(dx, dz); ent.atk = true; }
  if (H.cdHab <= 0 && (vivos.filter(e => Math.hypot(e.x - H.x, e.z - H.z) < 6).length >= 2 || (alvo.chefe || alvo.sub) && d < 6)) ent.hab = true;
  if (H.energia >= 100 && (vivos.length >= 3 || alvo.chefe || alvo.sub)) ent.esp = true;
}
function a3dHeroi(J, dt){
  const H = J.h, ent = a3dEntrada(J);
  H.inv = Math.max(0, H.inv - dt); H.cdHab = Math.max(0, H.cdHab - dt); H.cdEsq = Math.max(0, H.cdEsq - dt); H.comboT = Math.max(0, H.comboT - dt); H.t += dt;
  const vel = 5.2;
  if (H.estado === 'golpe'){
    const dur = H.combo === 2 ? .55 : .36, imp = H.combo === 2 ? .26 : .14;
    if (!H.bateu && H.t >= imp){ H.bateu = true; a3dGolpe(J); const f = H.combo === 2 ? 5 : 3; H.vx += Math.sin(H.rot) * f; H.vz += Math.cos(H.rot) * f; }
    if (ent.atk && H.t > dur * .4) H.fila = true;
    if (H.t >= dur){ if (H.fila && H.combo < 2){ H.combo++; a3dIniciarGolpe(J); } else { H.estado = 'livre'; H.comboT = .4; } }
  } else if (H.estado === 'esq'){ if (H.t > .32) H.estado = 'livre'; }
  else if (H.estado === 'hab' || H.estado === 'esp'){
    if (H.estado === 'hab' && !H.habFeito && H.t >= .16){ H.habFeito = true; a3dCorrentes(J); }
    if (H.estado === 'esp' && !H.espFeito && H.t >= 1.02){ H.espFeito = true; a3dJulgamento(J); }
    if (H.t > (H.estado === 'esp' ? 1.3 : .55)) H.estado = 'livre'; }
  else {
    if (ent.esq && H.cdEsq <= 0){ const m = Math.hypot(ent.mx, ent.mz); const dx = m ? ent.mx / m : -Math.sin(H.rot), dz = m ? ent.mz / m : -Math.cos(H.rot);
      H.estado = 'esq'; H.t = 0; H.inv = .38; H.cdEsq = .7; H.vx = dx * 15; H.vz = dz * 15; if (typeof som === 'function') som('esquiva'); a3dFantasma(J); }
    else if (ent.esp && H.energia >= 100) a3dEspecial(J);
    else if (ent.hab && H.cdHab <= 0) a3dHabilidade(J);
    else if (ent.atk){ H.combo = H.comboT > 0 ? (H.combo + 1) % 3 : 0; const a = a3dMaisPerto(J, 4.5); if (a) H.rot = Math.atan2(a.x - H.x, a.z - H.z); a3dIniciarGolpe(J); }
    else { const m = Math.hypot(ent.mx, ent.mz); if (m > .05){ H.vx = ent.mx / Math.max(1, m) * vel; H.vz = ent.mz / Math.max(1, m) * vel; H.rot = Math.atan2(ent.mx, ent.mz); } else { H.vx *= .5; H.vz *= .5; } }
  }
  if (H.estado !== 'livre'){ H.vx *= Math.pow(.02, dt); H.vz *= Math.pow(.02, dt); }
  H.x += H.vx * dt; H.z += H.vz * dt;
  /* limites: corredor da escada / arena; arena fechada prende até a onda acabar */
  const s = a3dSeg(J, H.z); H.x = Math.max(-s.meia + .6, Math.min(s.meia - .6, H.x));
  if (J.arenaFechada){ const A = J.arenaFechada; H.z = Math.max(A.z0 + .6, Math.min(A.z1 - .6, H.z)); }
  H.z = Math.max(.4, Math.min(J.fimZ - .5, H.z)); H.y = a3dChao(J, H.z);
  /* v0.12: com esqueleto, o corpo é animado osso a osso (hades-anim.js); o grupo só cuida de salto, giro e direção */
  const g = H.grp, velH = Math.hypot(H.vx, H.vz), andando = H.estado === 'livre' && velH > .5, rig = H.malha.userData.rig;
  let giro = H.rot, incl = 0, salto = 0, s2 = 1;
  const durG = H.combo === 2 ? .55 : .36, kG = H.t / durG;
  if (andando) salto = Math.abs(Math.sin((rig ? rig.fase : J.tempo * 9))) * (rig ? .045 : .07);
  if (H.estado === 'golpe' && H.combo === 2) salto = Math.sin(Math.min(1, kG * 1.4) * Math.PI) * .9;
  if (H.estado === 'hab'){ giro += Math.min(1, H.t / .4) * Math.PI * 2; }
  if (H.estado === 'esp'){ salto = Math.sin(Math.min(1, H.t / .9) * Math.PI) * 1.4; s2 = 1 + Math.sin(Math.min(1, H.t / .9) * Math.PI) * .06; }
  if (rig){
    poseHades(rig, {estado:H.estado, t:H.t, k:kG, combo:H.combo, vel:H.estado === 'livre' ? Math.min(1, velH / vel) : 0, tempo:J.tempo, dt});
    if (H.estado === 'esq') incl = .12;
  } else {   /* sem esqueleto: inclina o boneco inteiro (versão antiga) */
    if (andando) incl = .12;
    if (H.estado === 'golpe'){
      if (H.combo === 2) incl = kG < .45 ? -.25 : .35;
      else { const lado = H.combo === 1 ? -1 : 1; giro += lado * (kG < .35 ? -.6 * (kG / .35) : -.6 + 1.5 * Math.min(1, (kG - .35) / .3)); incl = kG < .35 ? -.12 : .22; } }
    if (H.estado === 'esq') incl = .35;
    H.malha.scale.set(.82, .82 * (1 + Math.sin(J.tempo * 2) * .006), .82);
  }
  g.position.set(H.x, H.y + salto, H.z); g.rotation.set(incl, giro, 0); g.scale.setScalar(s2);
  /* rastro da lâmina só na parte do golpe em que a espada corta (não na preparação nem na volta) */
  if (H.rastro){
    let ativo = false, tipo = 'golpe';
    if (H.estado === 'golpe'){ ativo = H.combo === 2 ? kG > .3 && kG < .64 : kG > .22 && kG < .62; tipo = H.combo === 2 ? 'forte' : 'golpe'; }
    else if (H.estado === 'hab'){ ativo = H.t > .06 && H.t < .46; tipo = 'hab'; }
    else if (H.estado === 'esp'){ ativo = H.t > .94 && H.t < 1.14; tipo = 'esp'; }
    if (ativo) g.updateMatrixWorld(true);
    H.rastro.atualizar(ativo, dt, tipo, tipo === 'hab' ? .24 : .2);
  }
  /* "corte no ar" quando a lâmina começa a descer (o impacto vem logo depois, em a3dGolpe) */
  if (H.estado === 'golpe' && !H.zuniu && kG > (H.combo === 2 ? .34 : .22)){ H.zuniu = true; if (typeof som === 'function') som('golpe', {intervalo:70}); }
  H.aura.position.set(H.x, H.y + .03, H.z); H.auraBrilho = Math.max(0, (H.auraBrilho || 0) - dt * 2.5); H.aura.material.opacity = .14 + Math.sin(J.tempo * 3) * .05 + H.auraBrilho * .5;   /* brilha ao receber uma alma */
  H.malha.material.emissive = H.malha.material.emissive || new THREE.Color(0);
  if (H.flash > 0){ H.flash = Math.max(0, H.flash - dt * 5); H.malha.material.emissive.setRGB(H.flash * .6, H.flash * .1, H.flash * .1); } else H.malha.material.emissive.setRGB(0, 0, 0);
  if (H.inv > 0 && H.estado === 'esq') H.malha.material.opacity = .6;
}
function a3dIniciarGolpe(J){ const H = J.h; H.estado = 'golpe'; H.t = 0; H.bateu = false; H.fila = false; H.zuniu = false; }
function a3dMaisPerto(J, r){ let m = null, md = r; for (const e of J.inimigos){ if (!e.vivo) continue; const d = Math.hypot(e.x - J.h.x, e.z - J.h.z); if (d < md){ md = d; m = e; } } return m; }
function a3dFantasma(J){
  const H = J.h, m = new THREE.Mesh(H.malha.geometry, new THREE.MeshBasicMaterial({color:0x66d6c2, transparent:true, opacity:.35, depthWrite:false}));
  m.scale.copy(H.malha.scale); m.position.copy(H.grp.position); m.rotation.copy(H.grp.rotation); J.cena.add(m); J.efeitos.push({o:m, t:0, dur:.35, fantasma:true});
}
/* área do golpe marcado de um inimigo */
function a3dNaArea(e, x, z, folga = 0){
  const g = e.golpe; if (!g) return false;
  if (g.tipo === 'circulo') return Math.hypot(x - g.x, z - g.z) < g.r + folga;
  if (g.tipo === 'linha'){ const dx = x - g.x, dz = z - g.z, f = dx * g.fx + dz * g.fz, lado = Math.abs(dx * g.fz - dz * g.fx); return f > -1 && f < g.comp && lado < g.larg + folga; }
  if (g.tipo === 'cone'){ const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); if (d > g.r + folga) return false; return Math.acos(Math.max(-1, Math.min(1, (dx * g.fx + dz * g.fz) / (d || 1)))) < g.ang / 2 + .1; }
  return false;
}
function a3dInimigos(J, dt){
  const H = J.h;
  for (const e of J.inimigos){
    e.t += dt; if (e.entra > 0){ e.entra -= dt; e.sp.material.opacity = 1 - Math.max(0, e.entra) / .5; }
    if (e.estado === 'morto'){ if (e.hpEl) e.hpEl.style.display = 'none'; a3dVisualInimigo(J, e, dt); continue; }
    e.vx *= Math.pow(.02, dt); e.vz *= Math.pow(.02, dt); e.x += e.vx * dt; e.z += e.vz * dt;
    if (e.invul > 0) e.invul -= dt;
    if (e.stun > 0){ e.stun -= dt; a3dPose(e, false); }
    else if (!J.acabou){
      const b = e.b, dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz), fx = dx / (d || 1), fz = dz / (d || 1);
      e.cd -= dt;
      if (e.estado === 'andar'){
        a3dPose(e, false);
        const perto = d < b.alc * .9;
        let sx = 0, sz = 0; for (const o of J.inimigos){ if (o === e || !o.vivo) continue; const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz); if (od < 1.4 && od > 0){ sx += ox / od; sz += oz / od; } }
        if (!perto){ e.x += (fx * b.vel + sx * 1.5) * dt; e.z += (fz * b.vel + sz * 1.5) * dt; } else { e.x += sx * 1.5 * dt; e.z += sz * 1.5 * dt; }
        if (perto && e.cd <= 0) a3dPreparar(J, e, fx, fz);
      } else if (e.estado === 'prep'){
        if (e.salto){   /* chefe: agacha, salta em arco e cai sobre a marca */
          const k = Math.min(1, e.t / e.golpe.prep), kk = k < .3 ? 0 : (k - .3) / .7, S2 = e.salto;
          e.x = S2.x0 + (S2.x1 - S2.x0) * kk; e.z = S2.z0 + (S2.z1 - S2.z0) * kk; e.vx = e.vz = 0; e.altSalto = Math.sin(kk * Math.PI) * 3.2; }
        if (e.t >= e.golpe.prep){ e.estado = 'atq'; e.t = 0; a3dPose(e, true);
          if (e.salto){ e.salto = null; e.altSalto = 0; a3dOnda(J, e.x, e.z, 0xff6a3a, 7, .6); a3dPoeira(J, e.x, e.z, 14, 1.5); }
          if (typeof SOM === 'object') SOM.ataque('monstro:' + (e.chefe ? 'quimera' : e.sub ? 'minotauro' : e.tipo), e.chefe || e.sub ? 'forte' : 'golpe', {intervalo:60});
          const g = e.golpe;
          if (g.tipo === 'linha'){ e.vx += g.fx * 22; e.vz += g.fz * 22; a3dPoeira(J, e.x, e.z, 6, .6); }
          if (a3dNaArea(e, H.x, H.z)) a3dSofrer(J, g.mult, e, {forte:g.forte});
          if (g.forte){ a3dTremor(J, .5); a3dFx(J, 'vfx/neutro-explosao', g.cor || '#ff7a4a', new THREE.Vector3(g.x, a3dChao(J, g.z) + .6, g.z), g.r ? g.r * 1.6 : 3, .45); if (typeof som === 'function') som('pesado', {intervalo:120}); }
          if (g.decal) g.decal.material.opacity = 0;
        }
      } else if (e.estado === 'atq'){ if (e.t > .4){ e.estado = 'andar'; e.cd = e.b.cd * (.75 + Math.random() * .5) / (e.fase >= 3 ? 1.35 : 1); a3dPose(e, false); e.golpe = null; e.decidiu = false; } }
      if (e.chefe || e.sub) a3dFases(J, e);
    }
    const s = a3dSeg(J, e.z); e.x = Math.max(-s.meia + .4, Math.min(s.meia - .4, e.x));
    if (J.arenaFechada){ const A = J.arenaFechada; e.z = Math.max(A.z0 + .5, Math.min(A.z1 - .5, e.z)); }
    e.y = a3dChao(J, e.z);
    a3dVisualInimigo(J, e, dt);
  }
  for (let i = J.inimigos.length - 1; i >= 0; i--){ const e = J.inimigos[i]; if (e.estado === 'morto' && e.t > 1.05){ J.cena.remove(e.sp); J.cena.remove(e.sombra); if (e.hpEl) e.hpEl.remove(); J.inimigos.splice(i, 1); } }
}
/* corpo "vivo" das cartas pintadas: passo, respiração, preparação (recua), ataque (avança), reação ao golpe,
   atordoado (cambaleia), rugido do chefe e queda ao morrer (tomba, vira cinza e some). Tudo procedural. */
function a3dVisualInimigo(J, e, dt){
  const H = J.h, peso = e.chefe || e.sub ? .45 : 1, A = e.b.alt;
  /* vira para o Hades (com folga, para não ficar trocando de lado) */
  const lado = (H.x - e.x) * (J.cam.position.z < e.z ? -1 : 1);
  if (e.estado !== 'morto' && Math.abs(H.x - e.x) > .35){ const r = lado < 0 ? -1 : 1; if (r !== e.rosto){ e.rosto = r; a3dPose(e, e.poseAtk); } }
  const rosto = e.rosto || 1;
  const vel = dt > 0 ? Math.hypot(e.x - (e.px != null ? e.px : e.x), e.z - (e.pz != null ? e.pz : e.z)) / dt : 0; e.px = e.x; e.pz = e.z;
  let rot = 0, sx = 1, sy = 1 + .018 * Math.sin(J.tempo * 2.2 + e.x * 3), alt = 0;
  if (e.estado === 'andar' && vel > .4 && vel < 12){ e.passo = (e.passo || 0) + dt * (7 + vel * 1.2); alt += Math.abs(Math.sin(e.passo)) * .09 * A * peso; rot += Math.sin(e.passo) * .05 * peso; }
  if (e.estado === 'prep' && e.golpe){ const k = Math.min(1, e.t / e.golpe.prep); rot += rosto * .14 * k * peso; sx *= 1 + .05 * k; sy *= 1 - .045 * k; if (k > .7) rot += Math.sin(e.t * 60) * .02; }
  if (e.estado === 'atq'){ const f = Math.sin(Math.min(1, e.t / .16) * Math.PI); rot -= rosto * .24 * f * peso; sx *= 1 + .08 * f; sy *= 1 - .03 * f; }
  if (e.reage > 0){ e.reage = Math.max(0, e.reage - dt * 5); const r = Math.min(1, e.reage); rot += rosto * .3 * r * peso; sx *= 1 + .12 * r * peso; sy *= 1 - .1 * r * peso; }
  else if (e.stun > 0 && e.estado !== 'morto') rot += Math.sin(J.tempo * 13 + e.x) * .07 * peso;
  if (e.ruge > 0){ e.ruge -= dt; const k = 1 - e.ruge / 1.3; rot += rosto * .12 * Math.sin(Math.min(1, k * 1.6) * Math.PI); const p = 1 + .06 * Math.max(0, Math.sin(k * Math.PI * 5)); sx *= p; sy *= p; }
  let cor = 1, op = e.entra > 0 ? 1 - Math.max(0, e.entra) / .5 : 1;
  if (e.estado === 'morto'){ const k = Math.min(1, e.t / .38); rot = rosto * 1.45 * k * k; sy *= 1 - .08 * k; cor = 1 - .72 * Math.min(1, e.t / .5); op = e.t < .55 ? 1 : Math.max(0, 1 - (e.t - .55) / .45);
    if (!e.cinza && e.t > .42){ e.cinza = true; a3dPoeira(J, e.x, e.z, 8, .45, {cor:0x2b2326, sobe:1.6}); } }
  e.altSalto = e.estado === 'prep' ? (e.altSalto || 0) : Math.max(0, (e.altSalto || 0) - dt * 8);
  const voo = e.voa ? 1.2 + Math.sin(J.tempo * 3 + e.x) * .15 : 0;
  e.sp.position.set(e.x, e.y + voo + alt + e.altSalto, e.z); e.sombra.position.set(e.x, e.y + .02, e.z);
  const sh = 1 / (1 + e.altSalto * .25); e.sombra.scale.set(sh, sh, 1);
  e.sp.scale.set(A * e.asp * sx, A * sy, 1); e.sp.material.rotation = rot; e.sp.material.opacity = op;
  /* cor: lampejo do acerto, vermelho na preparação, rugido pulsando, cinza ao morrer */
  let r = cor, g = cor * .97, b = cor * .98;
  if (e.estado === 'prep'){ r *= 1.25; g *= .85; b *= .8; }
  if (e.ruge > 0){ const p = .5 + .5 * Math.sin(J.tempo * 20); r *= 1 + .5 * p; g *= 1 - .25 * p; b *= 1 - .3 * p; }
  if (e.flash > 0){ e.flash = Math.max(0, e.flash - dt * 6); r += e.flash * 2; g -= e.flash * .3; b -= e.flash * .3; }
  e.sp.material.color.setRGB(r, g, b);
}
/* onda de choque no chão (rugido do chefe, aterrissagem do salto) */
function a3dOnda(J, x, z, cor, raio, dur){
  const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:.7, depthWrite:false, side:THREE.DoubleSide}));
  m.rotation.x = -Math.PI / 2; m.position.set(x, a3dChao(J, z) + .06, z); m.scale.setScalar(.3); J.cena.add(m);
  J.efeitos.push({o:m, t:0, dur, onda:true, raio});
}
/* alma verde-água que sai do inimigo derrotado e voa até o Hades (senhor dos mortos) */
function a3dAlma(J, de){
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);   /* cria a textura macia */
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:J.texPoeira, color:0x3fd0bb, transparent:true, opacity:1, depthWrite:false}));   /* mistura normal: somada, ficava branca sobre o mármore */
  sp.scale.set(.75, .75, 1); sp.position.copy(de); J.cena.add(sp);
  J.efeitos.push({o:sp, t:0, dur:.8, alma:true, de:de.clone()});
}
/* golpes sempre SINALIZADOS no chão (círculo, linha de investida ou cone de fogo) */
function a3dPreparar(J, e, fx, fz){
  const b = e.b, H = J.h; e.estado = 'prep'; e.t = 0; e.decidiu = false; e.salto = null;
  let g;
  if (e.chefe){
    const op = e.fase === 1 ? ['garras', 'cone'] : e.fase === 2 ? ['garras', 'cone', 'salto'] : ['cone', 'salto', 'aneis'];
    const k = op[Math.floor(Math.random() * op.length)];
    if (k === 'garras') g = {tipo:'cone', x:e.x, z:e.z, fx, fz, r:b.alc + .8, ang:1.6, mult:1.2, prep:b.prep};
    if (k === 'cone') g = {tipo:'cone', x:e.x, z:e.z, fx, fz, r:b.alc + 3.5, ang:.9, mult:1.6, prep:b.prep * 1.2, forte:true, cor:'#ff7a2a'};
    if (k === 'salto') g = {tipo:'circulo', x:H.x, z:H.z, r:3.2, mult:2, prep:b.prep * 1.4, forte:true, salto:true};
    if (k === 'aneis') g = {tipo:'circulo', x:e.x, z:e.z, r:6.5, mult:1.5, prep:b.prep * 1.3, forte:true, cor:'#ff5a2a'};
  } else if (e.sub){
    g = Math.random() < .5 ? {tipo:'linha', x:e.x, z:e.z, fx, fz, comp:9, larg:1.2, mult:1.6, prep:b.prep * 1.2, forte:true}
      : {tipo:'circulo', x:e.x + fx * 1.8, z:e.z + fz * 1.8, r:2.8, mult:1.5, prep:b.prep, forte:true};
  } else g = {tipo:'cone', x:e.x, z:e.z, fx, fz, r:b.alc + .3, ang:1.4, mult:1, prep:b.prep};
  e.golpe = g;
  const cor = 0xff3d39;
  if (g.tipo === 'circulo') g.decal = a3dDecal(J, g.x, g.z, g.r, cor, g.prep, {});
  else if (g.tipo === 'cone') g.decal = a3dDecal(J, g.x, g.z, g.r, cor, g.prep, {cone:g.ang, rot:Math.atan2(g.fz, g.fx) * -1});
  else { const m = new THREE.Mesh(new THREE.PlaneGeometry(g.larg * 2, g.comp), new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide}));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(g.fx, g.fz) * -1 + Math.PI; m.position.set(g.x + g.fx * g.comp / 2, a3dChao(J, g.z) + .05, g.z + g.fz * g.comp / 2); J.cena.add(m);
    J.efeitos.push({o:m, t:0, dur:g.prep, decal:true, enche:true}); g.decal = m; }
  if (g.salto) e.salto = {x0:e.x, z0:e.z, x1:g.x, z1:g.z - .01};   /* o salto em arco acontece durante a preparação */
}
/* fases do chefe: a 70% e 35% ruge (invulnerável por instantes), muda os golpes e chama reforços */
function a3dFases(J, e){
  const f = e.hp / e.max, alvo = f <= .35 ? 3 : f <= .7 ? 2 : 1;
  if (alvo > e.fase){ e.fase = alvo; e.invul = 1.4; e.stun = 1.2; e.ruge = 1.3; a3dTremor(J, .7); a3dOnda(J, e.x, e.z, 0xff4a2a, 9, .8); if (typeof SOM === 'object') SOM.ataque('monstro:' + (e.chefe ? 'quimera' : 'minotauro'), 'especial');
    a3dAviso(`<small>${e.b.nome}</small>${alvo === 2 ? 'Fúria desperta!' : 'Último fôlego!'}`, 1600, 'chefe');
    if (e.chefe){ J.sol.color.setHex(alvo === 2 ? 0xff9a6a : 0xff6a4a); J.cena.fog.color.setHex(alvo === 2 ? 0x4a2a36 : 0x4e2026); if (J.entorno) J.entorno.fase(alvo);
      if (alvo === 2) ['lobo', 'lobo'].forEach((t, i) => { const s = J.arenaFechada; a3dCriarInimigo(J, t, (i ? 1 : -1) * 4, (s.z0 + s.z1) / 2 + 3); }); } }
}
/* roteiro: subir → fechar a arena → ondas → abrir → ... → chefe */
function a3dRoteiro(J){
  const H = J.h;
  if (!J.arenaFechada){
    const s = J.seg.find(s => s.t === 'arena' && !s.feita && H.z > s.z0 + 2.2);
    if (s){ J.arenaFechada = s; s.barreira.material.opacity = .0; J.barreiraAlvo = .13;
      const cz = (s.z0 + s.z1) / 2, o = s.onda;
      if (o.chefe){ const c = a3dCriarInimigo(J, 'quimera', 0, s.z1 - 4, {chefe:true}); J.chefeAtual = c; $('a3Chefe').hidden = false; $('a3ChefeN').textContent = A3D.chefe.nome;
        a3dAviso(`<small>Templo ${J.nivel}</small>${A3D.chefe.nome}`, 2200, 'chefe'); if (typeof som === 'function') som('pesado'); a3dTremor(J, .6); }
      else { if (o.sub){ const c = a3dCriarInimigo(J, 'minotauro', 0, s.z1 - 3, {sub:true}); J.chefeAtual = c; $('a3Chefe').hidden = false; $('a3ChefeN').textContent = A3D.subchefe.nome; a3dAviso(`<small>Subchefe</small>${A3D.subchefe.nome}`, 1800, 'chefe'); }
        o.mobs.forEach((t, i) => { const e = a3dCriarInimigo(J, t, (i % 3 - 1) * 3.2, cz + 2 + Math.floor(i / 3) * 2.4); e.entra = .5 + i * .15; });
        if (!o.sub) a3dAviso(`<small>${s.nome}</small>A arena se fechou!`, 1400); }
      if (typeof som === 'function') som('sombra');
    }
  } else if (!J.inimigos.some(e => e.vivo)){
    const s = J.arenaFechada; s.feita = true; J.arenaFechada = null; J.barreiraAlvo = 0; $('a3Chefe').hidden = true; J.chefeAtual = null;
    if (s.onda.chefe){ a3dFim(J, true); return; }
    a3dAviso('Caminho livre — continue subindo', 1300, 'ok');
  }
}
function a3dEfeitos(J, dt){
  for (let i = J.efeitos.length - 1; i >= 0; i--){
    const f = J.efeitos[i]; f.t += dt; const k = f.t / f.dur;
    if (f.decal){ f.o.material.opacity = f.enche ? .15 + .45 * Math.min(1, k) : .55 * (1 - k); }
    else if (f.selo){ f.o.material.opacity = k < .2 ? k / .2 : 1 - (k - .2) / .8; f.o.rotation.z += dt * .8; f.o.scale.setScalar(.6 + .5 * Math.min(1, k * 2)); }
    else if (f.fantasma){ f.o.material.opacity = .35 * (1 - k); }
    else if (f.onda){ const q = Math.min(1, k), s = .3 + (f.raio - .3) * (1 - (1 - q) * (1 - q)); f.o.scale.setScalar(s); f.o.material.opacity = .7 * (1 - q); }
    else if (f.alma){ const q = Math.min(1, k), H = J.h, alvo = new THREE.Vector3(H.x, H.y + 1.3, H.z), c = f.de.clone().add(new THREE.Vector3(0, 2.2, 0)), u = 1 - q;
      f.o.position.set(u * u * f.de.x + 2 * u * q * c.x + q * q * alvo.x, u * u * f.de.y + 2 * u * q * c.y + q * q * alvo.y, u * u * f.de.z + 2 * u * q * c.z + q * q * alvo.z);
      const s = .75 * (1 - .45 * q) * (1 + .15 * Math.sin(f.t * 30)); f.o.scale.set(s, s, 1); f.o.material.opacity = q < .85 ? 1 : (1 - q) / .15;
      if (q >= 1 && J.h.aura) J.h.auraBrilho = 1; }
    else if (f.o.isSprite){ const s = f.base * (1 + (f.cresce - 1) * (f.poeira ? Math.sqrt(Math.min(1, k)) : k)); f.o.scale.set(s, s * f.prop, 1); f.o.material.rotation += f.gira * dt;
      f.o.material.opacity = (f.poeira ? .7 : 1) * (k < .3 ? 1 : 1 - (k - .3) / .7);
      if (f.vel){ f.o.position.addScaledVector(f.vel, dt); f.vel.multiplyScalar(Math.pow(.04, dt)); } }
    if (k >= 1){ J.cena.remove(f.o); if (f.o.geometry && !f.fantasma) f.o.geometry.dispose(); J.efeitos.splice(i, 1); }
  }
  if (J.arenaFechada || J.barreiraAlvo != null) J.seg.forEach(s => { if (s.barreira){ const alvo = s === J.arenaFechada ? (J.barreiraAlvo || 0) : 0; s.barreira.material.opacity += (alvo - s.barreira.material.opacity) * Math.min(1, dt * 4); s.barreira.rotation.y += dt * .3; } });
  J.fogos.forEach((l, i) => { l.intensity = 1 + Math.sin(J.tempo * 7 + i * 1.7) * .25 + Math.random() * .1; });
}
function a3dCamera(J, dt){
  const H = J.h, c = J.cam, ret = J.retrato;
  const zoom = J.camZoom ? 1 - .2 * Math.min(1, J.camZoom) : 1, dist = (ret ? 9.5 : 8) * zoom, alt = (ret ? 6.4 : 4.6) * zoom;   /* aproxima sem perder o Hades do quadro */
  if (J.camZoom){ J.camZoom = Math.max(0, J.camZoom - dt * .8); }
  let fx = H.x * .55, fz = H.z, fy = H.y, afasta = 1;
  /* com chefe: a câmera continua no Hades, só inclina um pouco para o chefe e recua para caber os dois */
  if (J.chefeAtual && J.chefeAtual.vivo){ const C3 = J.chefeAtual, dx = C3.x - H.x, dz = C3.z - H.z, d = Math.hypot(dx, dz) || 1, k = Math.min(ret ? 1.4 : .8, d * .2);
    fz = H.z + dz / d * k; fx = (H.x + dx / d * k) * .55; afasta = ret ? 1.18 : 1.1; }
  J.camAlvo.lerp(new THREE.Vector3(fx, fy + 1.4, fz + 2), Math.min(1, dt * 5));
  const tr = J.tremor; J.tremor *= Math.pow(.01, dt);
  J.afasta = (J.afasta || 1) + (afasta - (J.afasta || 1)) * Math.min(1, dt * 2);
  const ch = J.chute || {x:0, y:0, z:0};   /* tranco do impacto: a câmera "acompanha" o golpe e volta rápido */
  c.position.set(J.camAlvo.x + (Math.random() - .5) * tr + ch.x, J.camAlvo.y + alt * J.afasta + (Math.random() - .5) * tr + ch.y, J.camAlvo.z - dist * J.afasta + ch.z);
  c.lookAt(J.camAlvo.x + ch.x * .5, J.camAlvo.y + ch.y * .5, J.camAlvo.z + (ret ? 2 : .2) + ch.z * .5);
  if (J.chute) J.chute.multiplyScalar(Math.pow(.0004, dt));
  J.ov.classList.toggle('com-chefe', !!(J.chefeAtual && J.chefeAtual.vivo));
  J.sol.position.set(H.x + 6, H.y + 12, H.z - 4); J.sol.target.position.set(H.x, H.y, H.z);
  if (J.ceu) J.ceu.position.set(H.x, 18 + H.y * .5, H.z);
}
function a3dHud(J){
  const H = J.h; if (!H) return;
  const hp = $('a3Hp'); if (hp) hp.style.width = Math.max(0, H.hp / H.max * 100) + '%';
  const en = $('a3En'); if (en) en.style.width = H.energia + '%';
  const cd = $('a3HabCd'); if (cd) cd.style.setProperty('--p', H.cdHab > 0 ? H.cdHab / 6 : 0);
  const ee = $('a3EspEn'); if (ee) ee.style.setProperty('--p', H.energia / 100);
  const be = J.ov.querySelector('.a3-b.esp'); if (be) be.classList.toggle('cheio', H.energia >= 100);
  const C2 = J.chefeAtual; if (C2){ $('a3ChefeHp').style.width = Math.max(0, C2.hp / C2.max * 100) + '%'; const rec = $('a3ChefeRec'); rec.style.width = Math.max(parseFloat(rec.style.width || '100'), C2.hp / C2.max * 100) + '%';
    J.recDecai = (J.recDecai || 0) + 1; if (J.recDecai % 3 === 0) rec.style.width = Math.max(C2.hp / C2.max * 100, parseFloat(rec.style.width) - 1.2) + '%'; }
  const obj = $('a3Obj'); if (obj) obj.textContent = J.arenaFechada ? (J.arenaFechada.onda.chefe ? 'Derrote a Quimera' : J.arenaFechada.onda.sub ? 'Derrote o Minotauro' : `Inimigos: ${J.inimigos.filter(e => e.vivo).length}`) : 'Suba a escadaria';
  /* barras de vida dos inimigos comuns (posição projetada) */
  if (J.cam) for (const e of J.inimigos){ if (!e.hpEl || !e.vivo) continue; const v = new THREE.Vector3(e.x, e.y + e.b.alt + (e.voa ? 1.3 : .15), e.z).project(J.cam);
    e.hpEl.style.display = v.z < 1 ? '' : 'none'; e.hpEl.style.left = ((v.x + 1) / 2 * J.ov.clientWidth) + 'px'; e.hpEl.style.top = ((1 - v.y) / 2 * J.ov.clientHeight) + 'px'; e.hpEl.firstElementChild.style.width = e.hp / e.max * 100 + '%'; }
}

/* ---------- fim ---------- */
function a3dFim(J, venceu){
  if (J.acabou) return; J.acabou = true;
  const E = a3dEstado(), n = J.nivel, primeira = venceu && n > E.max;
  const est = venceu ? 1 + (J.h.hp > J.h.max * .5 ? 1 : 0) + (J.tempo < 240 ? 1 : 0) : 0;
  const linhas = [];
  if (venceu){
    const ouro = 2500 + 900 * n; S.gold += ouro; linhas.push(`${iconeItem('gold', '🪙', 'preco-ic')} ${fmt(ouro)} dracmas`);
    if (primeira){ const g = ganharDiamantes(60 + 15 * n, 'Ascensão 3D: Templo ' + n); if (g) linhas.push(`${iconeItem('gems', '💎', 'preco-ic')} ${g} diamantes (1ª conquista)`); }
    const o = S.owned.hades; if (o){ const xp = 120 + 40 * n; o.xp = (o.xp || 0) + xp; const antes = o.lvl; while (o.xp >= soloXpNeed(o.lvl) && canLevel(o)){ o.xp -= soloXpNeed(o.lvl); o.lvl++; } linhas.push(`Hades +${xp} XP${o.lvl > antes ? ` · Nv ${antes} → ${o.lvl}` : ''}`); }
    E.max = Math.max(E.max, n); E.estrelas[n] = Math.max(E.estrelas[n] || 0, est);
    if (typeof som === 'function') som('vitoria');
  } else if (typeof som === 'function') som('derrota');
  save(); renderHud();
  setTimeout(() => { const R = $('a3Res'); if (!R) return;
    R.innerHTML = `<div class="a3-res-box ${venceu ? 'win' : 'lose'}"><small class="kicker">Ascensão · Templo ${n}</small><h2>${venceu ? 'Templo conquistado' : 'O Hades caiu'}</h2>
      ${venceu ? `<div class="stars">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}">★</span>`).join('')}</div><div class="rw">${linhas.map(l => `<span>${l}</span>`).join('')}</div>`
        : '<p>Suba de nível o Hades, use a esquiva nas marcas vermelhas ou ligue o AUTO.</p>'}
      <div class="row">${venceu && n < 12 ? `<button class="btn gold" onclick="sairAscensao3D(true);iniciarAscensao3D(${n + 1})">Próximo templo ›</button>` : ''}<button class="btn" onclick="sairAscensao3D(true);iniciarAscensao3D(${n})">↻ Repetir</button><button class="btn" onclick="sairAscensao3D()">Sair</button></div></div>`;
    R.classList.add('on'); }, venceu ? 1400 : 900);
}
function sairAscensao3D(silencioso){
  const J = A3; if (!J || !J.ov) { A3 = null; return; }
  J.vivo = false; cancelAnimationFrame(J.raf);
  removeEventListener('keydown', J.onKey); removeEventListener('keyup', J.onKey); if (J.tam) removeEventListener('resize', J.tam);
  try { J.r && J.r.dispose(); } catch (e){}
  J.ov.remove(); A3 = null;
  if (!silencioso) openScreen('percurso');
}
