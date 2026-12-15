/* =========================================================
   PROTAGONISTA NOS MODOS 2D (Adendo V3.1, etapa G)
   O combate por turnos, as Atividades e a Conquista usam folhas de sprites
   pintadas. O protagonista não tem arte pintada (a aparência é do jogador),
   então as poses vêm do próprio modelo 3D: corpo, armadura, arma e classe
   atuais, renderizados com a mesma luz dos retratos 3D, recortados e
   registrados em SPRITES_2D como qualquer herói. Gera de novo quando a
   aparência, a classe, o elemento ou a armadura mudam.
   ========================================================= */
const PROT2D = {art:null, chave:'', versao:0, gerando:null};
/* estado do rig para cada pose da folha (k = progresso do golpe/habilidade; t = tempo da vitória/derrota) */
const PROT2D_POSES = {
  idle:{estado:'livre'}, preparo:{estado:'golpe', k:.27}, impacto:{estado:'golpe', k:.5}, habilidade:{estado:'hab', k:.45},
  avanco:{estado:'livre', vel:1}, vitoria:{estado:'vitoria', t:2}, derrota:{estado:'derrota', t:2.5},
};
const PROT2D_PX = 300, PROT2D_TELA = [1000, 1000], PROT2D_CHAO = 940;   /* px por unidade do modelo, tamanho do quadro e linha do chão */
const prot2dChave = () => { const p = typeof temProtagonista === 'function' && temProtagonista() ? S.protagonista : null;
  return p ? JSON.stringify([p.cls, p.el, p.aparencia, p.armadura && p.armadura.estagio, p.armadura && p.armadura.visual]) : ''; };   /* barato: C() chama isto muitas vezes */
/* v0.62: ARTE PINTADA por classe e tipo de corpo (assets/gerados/prot2d, gerada no ComfyUI local), no mesmo padrão
   dos outros heróis. Quando existe, substitui a pose renderizada do modelo 3D (o boneco destoava do elenco pintado).
   rosto = [x, y] do centro do rosto em px da textura recortada (medido na imagem). */
const PROT2D_PINTADA = {'guerreiro-a':[256, 74], 'guerreiro-b':[204, 68], 'tanque-a':[107, 72], 'tanque-b':[193, 99], 'assassino-a':[171, 75], 'assassino-b':[186, 73],
  'arqueiro-a':[158, 77], 'arqueiro-b':[180, 82], 'mago-a':[247, 211], 'mago-b':[199, 122], 'curandeiro-a':[186, 75], 'curandeiro-b':[178, 112]};
const prot2dPintadaChave = (cls, corpo) => 'prot-' + cls + '-' + (corpo === 'b' ? 'b' : 'a');
function prot2dRegistrarPintadas(){
  if (typeof ASSETS_IMG !== 'object' || typeof SPRITES_2D !== 'object') return;
  for (const [ck, [rx, ry]] of Object.entries(PROT2D_PINTADA)){
    const k = 'prot2d/' + ck; if (!ASSETS_IMG[k]) continue;
    SPRITES_2D['prot-' + ck] = {escala:.47, rosto:[rx, ry, 165], poses:{idle:{k}}, prot:true};
  }
}
/* arte pintada da classe/corpo atuais (null se não houver imagem para essa combinação) */
function prot2dPintada(cls, corpo){
  const k = prot2dPintadaChave(cls, corpo);
  return SPRITES_2D[k] && typeof sprite2dDisponivel === 'function' && sprite2dDisponivel(k) ? k : null;
}
const prot2dPintadaAtual = () => { const p = typeof temProtagonista === 'function' && temProtagonista() ? S.protagonista : null;
  return p ? prot2dPintada(p.cls, p.aparencia && p.aparencia.corpo) : null; };
/* chave da arte atual (null enquanto não houver folha para a aparência de agora) */
const prot2dArte = () => prot2dPintadaAtual() || (PROT2D.art && PROT2D.chave === prot2dChave() ? PROT2D.art : null);

function gerarProt2D(){
  const chave = prot2dChave(); if (!chave) return Promise.resolve(false);
  if (prot2dPintadaAtual()) return Promise.resolve(true);
  if (PROT2D.art && PROT2D.chave === chave) return Promise.resolve(true);
  if (PROT2D.gerando) return PROT2D.gerando.then(() => gerarProt2D());
  PROT2D.gerando = (async () => {
    try { await loadThree(); } catch (e){ return false; }
    if (typeof carregarProt3D !== 'function' || !(await carregarProt3D())) return false;
    const T = THREE, p = S.protagonista, [W, Hh] = PROT2D_TELA; let r;
    try { r = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); } catch (e){ return false; }
    let m = null, amb = null;
    try {
      r.setPixelRatio(1); r.setSize(W, Hh, false); r.setClearColor(0x000000, 0);
      r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping;
      const L = ILUMINACAO_3D.tela; r.toneMappingExposure = L.exp / .6;
      const cena = new T.Scene(); if (typeof ambienteEstudio === 'function') cena.environment = amb = ambienteEstudio(T, r);
      const lc = h => new T.Color(h).convertSRGBToLinear();
      const luz = (cor, i, q) => { const d = new T.DirectionalLight(lc(cor), i); d.position.set(q[0], q[1], q[2]); cena.add(d); };
      luz(L.chave[0], L.chave[1], [3, 5, 4]); luz(L.preench[0], L.preench[1] * 1.4, [-4, 2, 3]); luz(L.recorte[0], L.recorte[1], [-1.5, 4, -5]);
      cena.add(new T.HemisphereLight(0xffffff, 0x111111, L.amb + .1));
      /* câmera ortográfica: 1 unidade = PROT2D_PX px; o chão (y = 0) fica na linha PROT2D_CHAO */
      const cam = new T.OrthographicCamera(-W / 2 / PROT2D_PX, W / 2 / PROT2D_PX, PROT2D_CHAO / PROT2D_PX, -(Hh - PROT2D_CHAO) / PROT2D_PX, .1, 50);
      cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
      m = criarProtagonista3D(T, p.aparencia || aparenciaPadrao(), p.el); if (!m) return false;
      m.userData.prot.armadura(visualArmadura(p), p.cls, p.el, {});
      m.rotation.y = .95;   /* de três quartos, virado para a direita, como a arte pintada */
      cena.add(m);
      const R = m.userData.rig, arma = typeof PA_ARMA === 'object' && PA_ARMA[p.cls] || 'espada', raiz = R.por ? R.por.raiz : null;
      R.abaixa = typeof HEROIS3D === 'object' && HEROIS3D[PROT_ID] ? HEROIS3D[PROT_ID].bracos || 0 : .12;
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = Hh; const cx = tmp.getContext('2d', {willReadFrequently:true});
      const versao = ++PROT2D.versao, base = 'prot2d/v' + versao + '/', poses = {};
      for (const [nome, E] of Object.entries(PROT2D_POSES)){
        R.ang = null; R.fase = 1.2;   /* parte do zero: cada pose assenta sozinha */
        for (let i = 0; i < 70; i++) poseHades(R, {estado:E.estado, k:E.k || 0, t:E.t || 0, tempo:1, dt:.05, vel:E.vel || 0, arma, classe:p.cls});
        m.updateMatrixWorld(true); r.render(cena, cam);
        cx.clearRect(0, 0, W, Hh); cx.drawImage(r.domElement, 0, 0);
        const px = cx.getImageData(0, 0, W, Hh).data; let x0 = W, y0 = Hh, x1 = -1, y1 = -1;
        for (let y = 0; y < Hh; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 10){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) continue;
        x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W - 1, x1 + 4); y1 = Math.min(Hh - 1, y1 + 4);
        const c2 = document.createElement('canvas'); c2.width = x1 - x0 + 1; c2.height = y1 - y0 + 1;
        c2.getContext('2d').drawImage(tmp, x0, y0, c2.width, c2.height, 0, 0, c2.width, c2.height);
        const q = raiz ? raiz.getWorldPosition(new T.Vector3()).project(cam) : {x:0};
        ASSETS_IMG[base + nome] = c2.toDataURL('image/png');
        poses[nome] = {k:base + nome, recorte:[x0, y0, x1, y1], ancora:[Math.round((q.x + 1) / 2 * W), Math.min(y1, PROT2D_CHAO)]};
      }
      if (!poses.idle) return false;
      /* rosto: centro da cabeça na pose parada, em px da textura recortada */
      R.ang = null; for (let i = 0; i < 70; i++) poseHades(R, {estado:'livre', tempo:1, dt:.05, vel:0, arma, classe:p.cls}); m.updateMatrixWorld(true);
      const cab = R.por && R.por.cabeca ? R.por.cabeca.getWorldPosition(new T.Vector3()) : new T.Vector3(0, 2.1, 0); cab.y += .08;
      const qc = cab.project(cam), I = poses.idle.recorte;
      const art = 'prot2d-' + versao;
      SPRITES_2D[art] = {escala:1, rosto:[Math.round((qc.x + 1) / 2 * W - I[0]), Math.round((1 - qc.y) / 2 * Hh - I[1]), 150], poses, prot:true};
      prot2dEstiloRosto(art);
      PROT2D.art = art; PROT2D.chave = chave;
      return true;
    } catch (e){ console.warn('protagonista 2D: falha ao gerar:', e.message); return false; }
    finally {
      if (m){ m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      if (amb) amb.dispose(); r.dispose(); try { r.forceContextLoss(); } catch (e){}
    }
  })().finally(() => { PROT2D.gerando = null; });
  return PROT2D.gerando;
}
/* recorte do rosto (retratos pequenos da Conquista e da barra de turnos), no mesmo formato de estiloRosto */
function prot2dEstiloRosto(k){
  const d = SPRITES_2D[k], [rx, ry, lado] = d.rosto, P = d.poses.idle;
  const tw = P.recorte[2] - P.recorte[0] + 1, th = P.recorte[3] - P.recorte[1] + 1;
  let st = document.getElementById('prot2dRosto'); if (!st){ st = document.createElement('style'); st.id = 'prot2dRosto'; document.head.appendChild(st); }
  st.textContent = `.sp2d-rosto.r-${k}{background-image:url(${ASSETS_IMG[P.k]});background-size:${(tw / lado * 100).toFixed(1)}% auto;background-position:${((rx - lado / 2) / (tw - lado) * 100).toFixed(1)}% ${((ry - lado / 2) / (th - lado) * 100).toFixed(1)}%}`;
}
/* chamada depois de criar/editar o protagonista ou mexer na armadura: gera em segundo plano e redesenha */
function prot2dAtualizar(){
  if (!prot2dChave()) return;
  if (prot2dArte()){ if (typeof renderHeroes === 'function') try { renderHeroes(); } catch (e){} return; }
  setTimeout(() => gerarProt2D().then(ok => { if (ok && typeof renderHeroes === 'function') try { renderHeroes(); } catch (e){} }), 60);
}
prot2dRegistrarPintadas();
