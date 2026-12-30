/* =========================================================
   TEATRO 3D (v1.50) — o motor que a batalha por turnos e a tela inicial dividem.
   Um canvas e um contexto WebGL só, passados de uma cena para a outra: ao entrar na luta os heróis já estão na placa.
   Reaproveita o render HDR (js/ascensao/cinema3d.js), os corpos dos heróis (js/personagens/pele3d.js) e as criaturas
   (js/ascensao/monstros3d.js). Só apresentação: nenhuma regra de luta passa por aqui.
   Sem WebGL2, com efeitos reduzidos ou se algo falhar, `disponivel()` diz não e as telas ficam como sempre foram.
   ========================================================= */
const TEATRO = {
  pixels:{movel:1.05e6, mesa:3.6e6}, sobra:1.6 /* no computador desenha acima da tela e reduz: contorno sem serrilhado */, dpr:{movel:1.6, mesa:2}, prMin:.6,   /* teto da resolução; a dinâmica desce sozinha */
  guarda:[60000, 15000], /* ms sem nenhuma cena à vista até soltar tudo da placa: [normal, aparelho com pouca memória] */
  heroisNaMao:9,       /* corpos de herói guardados entre uma cena e outra */
  sombra:{movel:1024, mesa:1536},
  malhaSombra:9,     /* células por metro da malha reduzida que faz sombra e reflexo */
  desiste:{quadros:45, seg:.16},   /* nem na menor resolução passa de ~6 quadros por segundo: volta à apresentação de antes */
};
const Teatro3D = (() => {
  let T = null, r = null, cv = null, K = null, base = null, abrindo = null, raf = 0, ant = 0, cena = null, falhas = 0, dyn = null, W = 0, H = 0, ociosoDesde = 0, vigia = 0, recusa = '', lentos = 0, presos = 0;
  const cenas = new Set(), corpos = [], imagens = {};
  const lim = (x, a, b) => x < a ? a : x > b ? b : x, liso = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); }, passa = (a, b, x) => liso((x - a) / (b - a));
  const angulo = d => Math.atan2(Math.sin(d), Math.cos(d));
  const calmo = () => typeof S === 'object' && S && S.settings && S.settings.fxReduz || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const bancada = () => /[?&]semAbertura=1/.test(location.search);

  function disponivel(){
    if (recusa || falhas > 1 || typeof WebGL2RenderingContext !== 'function' || typeof cineCriar !== 'function' || typeof pele3dCriar !== 'function') return false;
    if (typeof S !== 'object' || !S || !S.settings || S.settings.palco3d === false || S.settings.a3Cinema === false || calmo()) return false;
    if (typeof PERFIL_QA !== 'undefined' && PERFIL_QA && !window.TEATRO_QA) return false;   /* o perfil de testes confere a apresentação de reserva */
    return !(typeof A3 === 'object' && A3 && A3.vivo);
  }
  /* carrega o motor e cria o contexto; devolve a base comum ou null */
  function abrir(){
    if (base) return Promise.resolve(base);
    if (!disponivel()) return Promise.resolve(null);
    if (!abrindo) abrindo = loadThree().then(() => {
      if (base || !disponivel()) return base;
      T = window.THREE; cv = document.createElement('canvas'); cv.className = 'teatro3d'; cv.setAttribute('aria-hidden', 'true');
      const ctx = cv.getContext('webgl2', {alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'high-performance'}); if (!ctx){ recusa = 'sem webgl2'; return null; }
      r = new T.WebGLRenderer({canvas:cv, context:ctx, antialias:false}); r.outputEncoding = T.sRGBEncoding; r.toneMappingExposure = .9; r.setPixelRatio(1);
      const movel = typeof DESEMPENHO === 'object' && DESEMPENHO.movel, leve = movel && (navigator.deviceMemory || 4) <= 2;
      r.shadowMap.enabled = true; r.shadowMap.type = movel ? T.PCFShadowMap : T.PCFSoftShadowMap;
      const b = {r, contexto:ctx, movel, leve, graf:leve ? 'baixa' : movel ? 'media' : 'alta', vivo:true, sutil:false, sem3d:false, imgs:imagens, W:0, H:0};
      b.tex = img => { const t = new T.Texture(img); t.encoding = T.sRGBEncoding; t.needsUpdate = true; t.anisotropy = base && base.movel ? 4 : 8; return t; };
      K = cineCriar(b, T); if (!K){ recusa = 'sem hdr'; r.dispose(); r = cv = null; return null; }
      cv.addEventListener('webglcontextlost', perdeu);
      base = b; dyn = null; W = H = 0; ociosoDesde = 0; clearInterval(vigia); vigia = setInterval(vigiar, 500);
      return base;
    }).catch(e => { console.warn('Teatro 3D indisponível:', e && e.message); falhas++; return null; }).finally(() => { abrindo = null; });
    return abrindo;
  }
  function perdeu(e){ e.preventDefault(); falhas++; soltar('contexto'); }
  /* a Ascensão tem o próprio contexto: o teatro sai da placa antes; parado por muito tempo, também */
  function vigiar(){
    if (!base) return;
    if (typeof A3 === 'object' && A3 && A3.vivo){ soltar('ascensao'); return; } if (calmo()){ soltar('reduzido'); return; }
    const vista = cena && cena.visivel(); if (vista || presos > 0){ ociosoDesde = 0; if (vista) acordar(); return; }
    ociosoDesde = ociosoDesde || performance.now(); if (performance.now() - ociosoDesde > TEATRO.guarda[base.leve ? 1 : 0]) soltar('ocioso');
  }
  function soltar(motivo){
    if (!base) return; const b = base; base = null; b.vivo = false; cancelAnimationFrame(raf); raf = 0; clearInterval(vigia);
    [...cenas].forEach(c => { try { c.perdeu && c.perdeu(motivo); } catch (e){ console.warn(e); } }); cenas.clear(); cena = null;
    corpos.splice(0).forEach(descartarCorpo);
    try { cineSoltar({cine3:K}); } catch (e){}
    cv.removeEventListener('webglcontextlost', perdeu); try { r.dispose(); r.forceContextLoss(); } catch (e){}
    cv.remove(); cv = r = K = null;
  }
  /* ---------- a cena da vez ---------- */
  function entrar(c, onde, antes){
    if (!cv) return false;   /* o contexto já foi solto (Ascensão aberta): a cena renasce quando o motor voltar */
    cenas.add(c); cena = c; lentos = 0; if (antes) onde.insertBefore(cv, antes); else onde.appendChild(cv);
    c.J.cine3 = K; K.corDom = null; r.toneMappingExposure = .9; W = H = 0; dyn = null; ociosoDesde = 0; ant = 0; r.shadowMap.needsUpdate = true; acordar();
  }
  function sair(c){ cenas.delete(c); if (cena === c){ cena = null; if (cv) cv.remove(); const v = [...cenas].reverse().find(x => x.voltar); if (v) v.voltar(); } }
  function acordar(){ if (!raf && base){ ant = 0; raf = requestAnimationFrame(quadro); } }
  function medir(c){
    const p = cv.parentElement; if (!p) return false; const w = p.clientWidth, h = p.clientHeight; if (!w || !h) return false;
    if (w !== W || h !== H){ W = w; H = h; const m = base.movel ? 'movel' : 'mesa', teto = Math.min(m === 'mesa' ? Math.max(devicePixelRatio || 1, TEATRO.sobra) : devicePixelRatio || 1, TEATRO.dpr[m], Math.sqrt(TEATRO.pixels[m] / (w * h)));
      dyn = typeof criarResolucaoDinamica === 'function' ? criarResolucaoDinamica(teto, {alvoMax:c.fps || 60, prMin:window.TEATRO_FILME ? teto : Math.min(teto, TEATRO.prMin), prMax:teto}) : {pr:teto, amostra(){ return false; }};
      c.tamanho && c.tamanho(w, h); }
    const a = Math.max(8, Math.round(w * dyn.pr)), b = Math.max(8, Math.round(h * dyn.pr)); if (cv.width !== a || cv.height !== b) r.setSize(a, b, false);
    c.J.W = w; c.J.H = h; return true;
  }
  function quadro(t){
    raf = 0; if (!base || !cena) return; const c = cena;
    if (document.hidden || !c.visivel()){ ant = 0; return; }   /* parado: quem acorda é o vigia (ou a própria tela) */
    raf = requestAnimationFrame(quadro);
    const bruto = ant ? (t - ant) / 1000 : .016, teto = Math.min(c.fps || 60, typeof DESEMPENHO === 'object' && DESEMPENHO.alvoFps || 60); if (ant && bruto < 1 / teto - .004) return;
    ant = t; if (!medir(c)) return;
    const dt = Math.min(bruto, .5);
    try { c.quadro(dt, t); c.J.cine3 = K; cineDesenhar(c.J, K, Math.min(dt, .05)); if (window.TEATRO_FILME) TEATRO_FILME(cv, t); }
    catch (e){ console.warn('Teatro 3D parou:', e); falhas = 2; soltar('erro'); return; }
    dyn.amostra(bruto);
    if (!bancada() && dyn.pr <= dyn.prMin + .01 && bruto > TEATRO.desiste.seg && bruto < 2){ if (++lentos > TEATRO.desiste.quadros){ recusa = 'lento'; soltar('lento'); } } else if (lentos) lentos--;
  }
  /* aquecimento: cada material é preparado num quadro próprio, com a tela antiga ainda no ar. Sem isso o primeiro
     quadro prepararia mais de vinte de uma vez e a luta travaria no celular. */
  const folga = (n = 1) => new Promise(ok => { const t = setTimeout(ok, 400); const f = () => { if (--n < 0){ clearTimeout(t); ok(); } else requestAnimationFrame(f); }; f(); });
  async function aquecer(J, vale){
    const L = [], b = base, alvo = new T.WebGLRenderTarget(32, 32), ja = new Set(); J.cena.traverse(o => { if (o.isMesh && o.visible){ L.push([o, o.frustumCulled]); } }); const um = o => { r.setRenderTarget(alvo); r.render(J.cena, J.cam); r.setRenderTarget(null); };
    L.forEach(([o]) => { o.visible = false; o.frustumCulled = false; }); J.cam.updateMatrixWorld(true); if (J.cine3 && typeof cineAdotar === 'function') cineAdotar(J);
    try { for (const [o] of L){ const ch = [].concat(o.material).map(m => m.type + (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + (m.isShaderMaterial ? m.uuid : '')).join() + !!o.isSkinnedMesh + !!o.isInstancedMesh + (o.geometry.uuid.length ? o.castShadow : ''); o.visible = true; if (!ja.has(ch) || o.isSkinnedMesh){ ja.add(ch); if (!vale() || base !== b) break; um(o); await folga(); } o.visible = false; } }
    finally { L.forEach(([o, f]) => { o.visible = true; o.frustumCulled = f; }); if (base === b) alvo.dispose(); }
  }
  /* ---------- a luz de toda cena: um sol com sombra, uma contraluz e o céu ---------- */
  function criarJ(o = {}){
    const J = Object.create(base), c = J.cena = new T.Scene(); J.tempo = 0; J.h = {x:0, y:0, z:0}; J.cam = new T.PerspectiveCamera(30, 1.5, .1, 230); J.exposicaoK = 1; J.cine3 = K; J.adotar = 0; J.lento = 0; J.inimigos = []; J.perigos = []; J.seg = [{t:'arena', z0:-80, z1:80, y:0, y0:0, y1:0, meia:9.4, comp:160}];   /* v1.64: o corpo das criaturas é o mesmo da Ascensão e espera estas listas */
    c.fog = new T.Fog(0x503a4e, 20, 200); c.background = null;
    J.hemi = new T.HemisphereLight(0xffebd2, 0x473857, .5); J.contra = new T.DirectionalLight(0xd9906a, .5); J.contra.position.set(6, 6, 12);
    const s = J.sol = new T.DirectionalLight(0xffce91, 2), q = TEATRO.sombra[base.movel ? 'movel' : 'mesa'], a = o.area || 8.5; s.castShadow = !base.leve; s.shadow.mapSize.set(q, q); s.shadow.bias = -.0005; s.shadow.normalBias = .045; s.shadow.radius = 1.6;
    Object.assign(s.shadow.camera, {left:-a, right:a, top:a, bottom:-a, near:1, far:46}); c.add(J.hemi, J.contra, J.contra.target, s, s.target);
    return J;
  }
  function descartar(raiz){
    raiz.traverse(o => { if (o.userData && o.userData.corpoTeatro) return; if (o.geometry) o.geometry.dispose(); if (o.skeleton && o.skeleton.dispose) o.skeleton.dispose();
      [].concat(o.material || []).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); if (m.uniforms) for (const k in m.uniforms){ const v = m.uniforms[k].value; if (v && v.isTexture) v.dispose(); } m.dispose(); }); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); if (o.dispose && o.isInstancedMesh) o.dispose(); });
  }
  /* ---------- corpos dos heróis: ficam na placa e mudam de cena ---------- */
  const temCorpo = k => !!k && typeof heroi3dPronto === 'function' && heroi3dPronto(k) && (k !== 'protagonista' || !!HEROIS3D.protagonista);
  function descartarCorpo(h){ h.malha.traverse(o => { if (o.geometry && o.geometry !== h.forma) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); if (m.userData && m.userData.U && m.userData.U.tMat && m.userData.U.tMat.value) m.userData.U.tMat.value.dispose(); m.dispose(); }); if (o.skeleton && o.skeleton.dispose) o.skeleton.dispose(); }); }
  async function carregarCorpo(k){ if (!temCorpo(k)) return false; try { return await carregarHeroi3D(k); } catch (e){ return false; } }
  /* devolve o corpo do herói para `dono`; se estiver com outra cena, ela o entrega (só entre cenas diferentes) */
  function tomarCorpo(k, dono){
    let h = corpos.find(c => c.k === k && !c.dono) || corpos.find(c => c.k === k && c.dono !== dono);
    if (h && h.dono){ h.dono.entregou && h.dono.entregou(h); h.dono = null; }
    if (!h){ let m = null; try { m = criarHeroi3D(T, k, null); } catch (e){ console.warn('corpo 3D não montou:', k, e && e.message); } if (!m || !m.userData.rig) return null;
      const cfg = HEROIS3D[k] || {escala:.8, arma:'espada'}; m.scale.setScalar(cfg.escala || .8); m.castShadow = true; m.traverse(o => { o.userData.corpoTeatro = true; });
      if (typeof a3SombraLeve === 'function') a3SombraLeve(T, m, TEATRO.malhaSombra);
      const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); h = {k, malha:m, rig:m.userData.rig, alt:g.boundingBox.max.y * m.scale.y, cfg}; corpos.push(h);
      while (corpos.length > TEATRO.heroisNaMao){ const i = corpos.findIndex(c => !c.dono && c !== h); if (i < 0) break; descartarCorpo(corpos.splice(i, 1)[0]); } }
    h.dono = dono; if (h.malha.parent) h.malha.parent.remove(h.malha); const ve = h.malha.material && h.malha.material.userData && h.malha.material.userData.vestir; if (ve) ve(pele3dTraje(k));
    return h;
  }
  function devolverCorpo(h){ if (h.malha.parent) h.malha.parent.remove(h.malha); h.dono = null; }
  function imagem(k){ if (imagens[k]) return Promise.resolve(imagens[k]); return new Promise(ok => { const src = typeof ASSETS_IMG === 'object' && ASSETS_IMG[k]; if (!src){ ok(null); return; } const i = new Image(), t = setTimeout(() => ok(null), 12000); i.onload = () => { clearTimeout(t); imagens[k] = i; ok(i); }; i.onerror = () => { clearTimeout(t); ok(null); }; i.src = src; }); }

  /* =========================================================
     ATORES — quem luta. `mover`, `atacar`, `conjurar`, `apanhar`, `morrer`, `vencer`: o palco só dá a ordem.
     Os tempos chegam em ms de luta; `ritmo` é a velocidade escolhida (1x a 4x).
     ========================================================= */
  class Ator {
    constructor(J, o){ this.J = J; Object.assign(this, {x:0, y:0, z:0, giro:0, rumo:0, casa:{x:0, z:0, giro:0}, t:0, idade:0, congela:0, preso:false, ritmo:1, mov:null, agenda:[], dano:0, dLado:0, dFrente:1, flash:0, tinta:null, vivo:true, some:0, altura:1.8, raio:.45, fase:Math.random() * 6, cor:'#e6b84f', visivel:true, vx:0, vz:0}, o); }
    por(x, z, giro){ this.x = x; this.z = z; if (giro != null) this.giro = this.rumo = giro; this.ox = x; this.oz = z; return this; }
    olhar(x, z, ja){ this.rumo = Math.atan2(x - this.x, z - this.z); if (ja) this.giro = this.rumo; }
    mover(x, z, ms, o = {}){ this.mov = {x0:this.x, z0:this.z, x, z, d:Math.max(.016, ms / 1000), t:0, arco:o.arco || 0, ease:o.ease || 'vai', anda:o.anda !== false}; }
    depois(ms, f){ this.agenda.push({t:ms / 1000, f}); }
    pausar(ms){ this.congela = Math.max(this.congela, ms / 1000); }
    /* avança no tempo da luta em passos curtos: o golpe sai inteiro mesmo com quadros lentos */
    passo(dt){ dt *= this.ritmo; let n = 0; while (dt > 1e-4 && n++ < 14){ const h = Math.min(dt, .045); dt -= h; this.um(h, dt <= 1e-4); } }
    um(dt, fim){
      this.idade += dt; this.flash = Math.max(0, this.flash - dt * 6);
      if (this.congela > 0){ this.congela -= dt; this.pose(0, fim); return; }
      for (const a of this.agenda) a.t -= dt; if (this.agenda.some(a => a.t <= 0)){ const L = this.agenda.filter(a => a.t <= 0); this.agenda = this.agenda.filter(a => a.t > 0); L.forEach(a => a.f()); }
      const M = this.mov; if (M){ M.t += dt; const k = Math.min(1, M.t / M.d), e = M.ease === 'vai' ? k * k * (1.9 - .9 * k) : M.ease === 'volta' ? 1 - (1 - k) * (1 - k) : liso(k); this.x = M.x0 + (M.x - M.x0) * e; this.z = M.z0 + (M.z - M.z0) * e; this.y = M.arco * 4 * k * (1 - k); if (k >= 1){ this.mov = null; this.y = 0; } }
      const vx = (this.x - (this.ox ?? this.x)) / dt, vz = (this.z - (this.oz ?? this.z)) / dt; this.ox = this.x; this.oz = this.z; const f = 1 - Math.exp(-dt * 16); this.vx += (vx - this.vx) * f; this.vz += (vz - this.vz) * f;
      this.giro += angulo(this.rumo - this.giro) * (1 - Math.exp(-dt * (this.viraRapido || 13))); this.dano = Math.max(0, this.dano - dt * 3.1); this.t += dt; this.pose(dt, fim);
    }
    peito(v){ return v.set(this.x, this.y + this.altura * .58, this.z); }
  }
  /* ---------- herói: esqueleto e poses por arma (hades-anim.js, herois3d.js) ---------- */
  class Heroi extends Ator {
    constructor(J, h, o){ super(J, o); this.h = h; this.malha = h.malha; this.rig = h.rig; this.estado = 'livre'; this.guarda = 0; this.guardaAlvo = 1; this.combo = 0; this.dur = .46; this.segura = 0; this.altura = h.alt; this.arma = h.k === 'hades' ? null : h.cfg.arma; this.passada = ({hercules:1.62, panaceia:1.27, perseu:1.36, poseidon:1.54, zeus:1.5})[h.k] || 1.48;
      const g = this.grp = new T.Group(); g.add(h.malha); J.cena.add(g); h.rig.ang = null; h.rig.mola = {}; h.rig.ant = null; const m = h.malha.material; this.mat = Array.isArray(m) ? null : m; if (this.mat && this.mat.emissive) this.mat.emissive.setRGB(0, 0, 0);
      const ar = h.malha.userData.arma || {}; this.osso = h.rig.por[ar.osso] || h.rig.por.maoD || h.rig.ossos[0]; this.lamina = ar.lamina || (h.k === 'hades' && typeof HA_LAMINA === 'object' ? HA_LAMINA : null); this.corpoACorpo = !/arco|cajado|cetro|espelho|orbe/.test(this.arma || '');
      if (this.corpoACorpo && this.lamina && typeof criarRastroEspada === 'function') this.rastro = criarRastroEspada(T, J.cena, h.rig, ar.osso || 'espada', this.lamina);
      const c = new T.Color(this.cor).convertSRGBToLinear(), mx = Math.max(c.r, c.g, c.b, .01); this.brilho = {cor:[c.r / mx * .75, c.g / mx * .75, c.b / mx * .75], fio:[.45 + c.r / mx * 1.3, .45 + c.g / mx * 1.3, .45 + c.b / mx * 1.3]};
    }
    ir(estado, dur){ this.estado = estado; this.t = 0; if (dur) this.dur = dur; }
    /* o contato acontece em `ms`; a pose mostra o impacto em 48% do golpe */
    atacar(ms, o = {}){ this.combo = o.combo ?? this.combo; const D = o.dur || .46, espera = Math.max(0, ms / 1000 - D * .48); this.agenda.push({t:espera, f:() => { if (this.vivo) this.ir('golpe', D); }}); }
    conjurar(ms, o = {}){ if (/arco/.test(this.arma || '')) return this.atacar(ms, {combo:0, dur:.62}); this.ir(o.forte ? 'esp' : 'golpe', o.forte ? 1.35 : Math.max(.4, ms / 1000 / .46)); }
    apanhar(dx, dz, k, crit){ const c = Math.cos(this.giro), s = Math.sin(this.giro); this.dano = Math.min(1, .42 + k * .3 + (crit ? .15 : 0)); this.dFrente = dx * s + dz * c > .3 ? -1 : 1; this.dLado = dx * c - dz * s; this.flash = Math.min(1, .55 + .25 * k); this.empurra = {x:dx, z:dz, f:Math.min(.55, .12 + .16 * k)}; }
    morrer(){ this.vivo = false; this.agenda = []; this.ir('derrota'); }
    reviver(){ this.vivo = true; this.ir('livre'); }
    vencer(){ if (this.vivo) this.ir('vitoria'); }
    ponta(v){ this.grp.updateMatrixWorld(true); const L = this.lamina; if (L) v.set(L[0] * .8, L[1] * .8, L[2] * .8); else v.set(0, 0, 0); return v.applyMatrix4(this.osso.matrixWorld); }
    pose(dt, fim){
      const g = this.grp, rig = this.rig, e = this.estado; g.visible = this.visivel;
      if (dt){
        if (e === 'golpe' && this.t >= this.dur || e === 'hab' && this.t > 1.05 || e === 'esp' && !this.segura && this.t > 1.35 || e === 'esq' && this.t > .34){ this.ir('livre'); }
        if (this.segura && this.estado === 'esp') this.t = Math.min(this.t, this.segura);
        this.guarda += (this.guardaAlvo - this.guarda) * Math.min(1, dt * 5); const v = Math.hypot(this.vx, this.vz), corre = this.mov && this.mov.anda && this.estado === 'livre' ? Math.min(1, v / 5.2) : 0;
        if (this.preso) dt *= .02;
        const E = this.empurra; if (E){ E.f *= Math.exp(-dt * 9); if (E.f < .004) this.empurra = null; }
        const px = this.x + (E ? E.x * E.f : 0), pz = this.z + (E ? E.z * E.f : 0);
        poseHades(rig, {avanco:corre ? Math.min(v * dt, dt * 9) * Math.PI / this.passada : 0, estado:this.estado, t:this.t, k:Math.min(1, this.t / this.dur), combo:this.combo, vel:corre, tempo:this.idade + this.fase, dt, guarda:this.guarda, dano:this.dano, danoFrente:this.dFrente, danoLado:this.dLado, arma:this.arma, classe:this.h.k === 'protagonista' ? this.cls : null, corpo:{x:px, y:this.y, z:pz, giro:this.giro}});
        g.position.set(px, this.y - (this.estado === 'derrota' ? .0 : 0), pz); g.rotation.y = this.giro + (this.torce || 0);
        if (this.olhaPara && rig.por.cabeca){ const c = rig.por.cabeca, a = this.olhaPara; rig.eu.set(a.x, a.y, 0); c.quaternion.multiply(rig.alvo.setFromEuler(rig.eu)); }
      }
      const m = this.mat; if (m && m.emissive){ const f = this.flash * this.flash, q = this.tinta, p = q ? q.f * (.7 + .3 * Math.sin(this.idade * 5)) : 0; m.emissive.setRGB(f * .95 + (q ? q.r * p : 0), f * .62 + (q ? q.g * p : 0), f * .42 + (q ? q.b * p : 0)); const k = (q && q.escuro ? 1 - q.escuro : 1) * (this.vivo ? 1 : 1 - .45 * Math.min(1, this.t / .8)); m.color.setRGB(k, k, k); }
      if (this.rastro){ const k = this.t / this.dur, on = dt > 0 && this.estado === 'golpe' && k > .27 && k < .62 && !this.semRastro; if (on || fim) g.updateMatrixWorld(true); this.rastro.atualizar(on, dt, this.brilho, .16); }
    }
    dispor(){ this.grp.parent && this.grp.parent.remove(this.grp); if (this.rastro){ this.rastro.malha.parent && this.rastro.malha.parent.remove(this.rastro.malha); this.rastro.malha.geometry.dispose(); this.rastro.malha.material.dispose(); } if (this.mat && this.mat.emissive){ this.mat.emissive.setRGB(0, 0, 0); this.mat.color.setRGB(1, 1, 1); } devolverCorpo(this.h); }
  }
  /* ---------- criatura: as mesmas formas, esqueletos e gestos da Ascensão ---------- */
  const MONSTRO = {esqueleto:['espartoi', 1.8], hoplita:['hoplita', 1.92], lobo:['lobo', 1.5], satiro:['satiro', 1.8], automato:['automato', 2.3], harpia:['harpia', 1.75], gorgona:['gorgona', 2.2, 3.1], sacerdote:['sacerdote', 1.88], ciclope:['ciclope', 2.6, 3.6], minotauro:['minotauro', 2.6, 3.4], quimera:['quimera', 2.5, 3.5], hidra:['hidra', 2.6, 3.7], lepus:['lepus', 2.2, 3]};
  const temMonstro = key => !!MONSTRO[key] && typeof a3dCorpo3D === 'function';
  async function carregarMonstros(keys){
    keys = [...new Set(keys)].filter(temMonstro); if (!keys.length) return; if (typeof MODELOS_MONSTROS !== 'object') await carregarMalhasAscensao();
    await Promise.all(keys.flatMap(k => [imagem('inimigos2d/' + MONSTRO[k][0]), imagem('inimigos2d/' + MONSTRO[k][0] + '-ataque')]));
  }
  class Monstro extends Ator {
    constructor(J, key, o){ super(J, o); const [img, alt, altChefe] = MONSTRO[key]; this.key = key; this.altura = (this.chefe && altChefe || alt) * (this.escala || 1); const mob = typeof A3D === 'object' && A3D.mobs && A3D.mobs[key] || {};
      const e = this.e = {tipo:key, b:{...mob, img:'inimigos2d/' + img, alt:this.altura, ia:mob.ia || (key === 'minotauro' || key === 'quimera' ? 'corte' : 'pisao')}, chefe:key === 'quimera', sub:key === 'minotauro', voa:key === 'harpia', x:0, y:0, z:0, estado:'andar', t:0, vivo:true, hp:1, golpe:null, stun:0, reage:0, passo:0, sp:{position:new T.Vector3(), visible:true}, t1:{}, t2:{}, alvo:{x:0, z:0}, altSalto:0, coroa:1, fase:1};
      e.m3 = a3dCorpo3D(J, e); if (!e.m3) throw new Error('sem forma: ' + key); this.raio = this.chefe ? 1.15 : key === 'automato' ? .7 : .5; this.grp = e.m3.grp; e.x = this.x; e.z = this.z; this.op = 1; }
    atacar(ms, o = {}){ const e = this.e, p = Math.max(.12, Math.min(ms / 1000, this.chefe ? .7 : .46)), espera = ms / 1000 - p; this.depois(espera * 1000, () => { if (!this.vivo) return; e.estado = 'prep'; e.t = 0; e.golpe = {prep:p, fx:Math.sin(this.rumo), fz:Math.cos(this.rumo), lateral:!!o.lateral, sobe:0, mordida:this.key === 'hidra' ? (o.forte ? 'trio' : 'uma') : null}; }); }
    conjurar(ms, o){ this.atacar(ms, o); }
    apanhar(dx, dz, k, crit){ const e = this.e; this.flash = Math.min(1, .55 + .25 * k); if (e.m3.gesto) a3dRegistrarImpacto(e, dx, dz, k > 1.35, crit, false); e.reage = Math.min(1, .6 + .3 * k); e.impX = dx; e.impZ = dz; e.impForte = k > 1.35; this.empurra = {x:dx, z:dz, f:Math.min(.7, .14 + .2 * k) * (this.chefe ? .3 : 1)}; }
    morrer(dx = 0, dz = 1){ const e = this.e; this.vivo = false; e.vivo = false; e.hp = 0; this.agenda = []; if (e.m3.gesto) a3dRegistrarImpacto(e, dx, dz, true, true, false); e.impX = dx; e.impZ = dz; e.estado = 'morto'; e.t = 0; e.golpe = null; this.mov = null; }
    vencer(){ this.e.ruge = 1.3; }
    reviver(){}
    ponta(v){ const f = this.altura * .3; return v.set(this.x + Math.sin(this.giro) * f, this.y + this.altura * (this.key === 'gorgona' ? .84 : .66) + (this.e.voa ? .6 : 0), this.z + Math.cos(this.giro) * f); }
    peito(v){ return v.set(this.x, this.y + this.altura * .56 + (this.e.voa ? .55 : 0), this.z); }
    pose(dt, fim){
      const e = this.e, M = e.m3, J = this.J, A = this.altura; if (!M) return; const peso = this.chefe ? .45 : 1;
      if (dt){ if (this.preso) dt *= .03; const E = this.empurra; if (E){ E.f *= Math.exp(-dt * 8); if (E.f < .004) this.empurra = null; } e.x = this.x + (E ? E.x * E.f : 0); e.z = this.z + (E ? E.z * E.f : 0); e.alvo.x = this.x + Math.sin(this.rumo) * 9; e.alvo.z = this.z + Math.cos(this.rumo) * 9; e.t += dt;
        if (e.estado === 'prep' && e.t >= e.golpe.prep){ e.estado = 'atq'; e.t = 0; } else if (e.estado === 'atq' && e.t > (this.chefe ? .6 : .45)){ e.estado = 'andar'; e.golpe = null; e.t = 0; } }
      const dx = e.x - (e.px ?? e.x), dz = e.z - (e.pz ?? e.z), d = Math.hypot(dx, dz), vel = dt ? d / dt : 0; if (dt){ e.px = e.x; e.pz = e.z; }
      const marcha = M.gesto && !e.voa && e.tipo !== 'gorgona'; let rot = 0, sx = 1, sy = 1 + .018 * Math.sin(this.idade * 2.2 + this.fase), alt = 0;
      if (dt && e.estado === 'andar' && vel > .2){ const p0 = e.passo || 0; if (marcha){ M.rumoPasso.set(dx / d, dz / d); e.passo = p0 + Math.PI * d / ((e.tipo === 'lobo' ? .56 : .36) * A); } else e.passo = p0 + dt * (7 + Math.min(12, vel) * 1.2); alt = Math.abs(Math.sin(e.passo)) * .02 * A; rot = Math.sin(e.passo) * .05 * peso; }
      const lado = Math.sin(this.giro) > 0 ? 1 : -1;
      if (e.estado === 'prep' && e.golpe){ const k = Math.min(1, e.t / e.golpe.prep); rot += lado * .12 * k * peso; sx *= 1 + .05 * k; sy *= 1 - .045 * k; }
      if (e.estado === 'atq'){ const f = Math.sin(Math.min(1, e.t / .16) * Math.PI); rot -= lado * .2 * f * peso; sx *= 1 + .08 * f; }
      if (e.reage > 0){ e.reage = Math.max(0, e.reage - dt * 4.6); rot += lado * .26 * e.reage * peso; sx *= 1 + .1 * e.reage * peso; sy *= 1 - .08 * e.reage * peso; }
      if (e.ruge > 0){ e.ruge -= dt; const k = 1 - e.ruge / 1.3, p = 1 + .05 * Math.max(0, Math.sin(k * Math.PI * 5)); sx *= p; sy *= p; }
      let cor = 1, op = 1; if (e.estado === 'morto'){ const L = this.chefe ? 1.5 : 1, k = Math.min(1, e.t / (.4 * L)); if (!M.gesto) rot = lado * 1.35 * k * k; cor = 1 - .7 * Math.min(1, e.t / (.6 * L)); op = e.t < .85 * L ? 1 : Math.max(0, 1 - (e.t - .85 * L) / (.55 * L)); if (op <= 0) this.sumiu = true; }
      if (this.entra > 0){ this.entra = Math.max(0, this.entra - dt); const q = Math.min(1, this.entra / .5); op *= 1 - q; if (e.voa) alt += q * q * 4; else alt -= q * q * A * .6; }
      const voo = e.voa ? .55 + Math.sin(this.idade * 3 + this.fase) * .12 : 0, f = this.flash * this.flash; let R = cor + f * .9, G = cor * .97 + f * .66, B = cor * .98 + f * .45; R *= 1.75; G *= 1.68; B *= 1.68; const q = this.tinta; if (q){ const p = q.f * .5; R = R * (1 - (q.escuro || 0)) + q.r * p; G = G * (1 - (q.escuro || 0)) + q.g * p; B = B * (1 - (q.escuro || 0)) + q.b * p; }
      const tema = J.dominioTema; J.dominioTema = null;   /* a tinta do lugar não esconde o elemento da criatura */
      e.sp.position.set(e.x, this.y + voo + alt, e.z); J.tempo = this.idade + this.fase; const vis = this.visivel && !this.sumiu; if (!vis){ M.grp.visible = false; J.dominioTema = tema; return; } M.grp.visible = true;
      a3dCorpo3DPasso(J, e, dt || 1e-4, rot, sx, sy, op, R, G, B); J.dominioTema = tema;
    }
    dispor(){ a3dCorpo3DRemover(this.J, this.e); }
  }
  /* sem forma 3D: a figura pintada continua no DOM; aqui só há a posição dela no palco */
  class Figura extends Ator {
    constructor(J, o){ super(J, o); this.figura = true; this.grp = new T.Group(); J.cena.add(this.grp); }
    atacar(){} conjurar(){} apanhar(dx, dz, k){ this.empurra = {x:dx, z:dz, f:.3}; } morrer(){ this.vivo = false; } reviver(){ this.vivo = true; } vencer(){}
    ponta(v){ return v.set(this.x + Math.sin(this.giro) * .5, this.altura * .62, this.z + Math.cos(this.giro) * .5); }
    pose(){ this.grp.position.set(this.x, this.y, this.z); }
    dispor(){ this.J.cena.remove(this.grp); }
  }
  /* enquanto uma cena carrega (rede lenta), o motor não conta como parado */
  const segurar = async f => { presos++; try { return await f(); } finally { presos--; } };
  return {disponivel, segurar, aquecer, folga, abrir, soltar, entrar, sair, acordar, criarJ, descartar, temCorpo, carregarCorpo, tomarCorpo, devolverCorpo, temMonstro, carregarMonstros, imagem, calmo, lim, liso, passa, angulo, Heroi, Monstro, Figura,
    get T(){ return T; }, get r(){ return r; }, get base(){ return base; }, get canvas(){ return cv; }, get cena(){ return cena; }, get K(){ return K; }, info:() => r && ({recusa, w:cv.width, h:cv.height, pr:dyn && +dyn.pr.toFixed(2), calls:r.info.render.calls, tri:r.info.render.triangles, geo:r.info.memory.geometries, tex:r.info.memory.textures, prog:r.info.programs.length, corpos:corpos.length})};
})();
