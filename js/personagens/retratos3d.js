/* =========================================================
   RETRATOS 3D — a arte 2D dos personagens com modelo 3D vem do próprio modelo.
   Gera (uma vez) imagens de corpo inteiro e de rosto a partir do modelo 3D e
   guarda no navegador; heroSVG passa a usá-las em todo o jogo (lobby, cartas,
   batalha, retratos, avatar, cut-in). Sem 3D disponível, usa o SVG de reserva.
   Ao mudar o modelo, aumente RETRATO_VERSAO para gerar de novo.
   ========================================================= */
const RETRATO_VERSAO = 'hades-3d-v1';
const RETRATO_CHAVE = 'agora-retratos3d';
const RETRATOS3D = {};
(function carregarCacheRetratos(){
  try { const r = JSON.parse(localStorage.getItem(RETRATO_CHAVE) || 'null'); if (r && r.v === RETRATO_VERSAO) Object.assign(RETRATOS3D, r.img); } catch (e){}
})();
const retrato3D = (cid, tipo) => RETRATOS3D[cid] && RETRATOS3D[cid][tipo];
/* SVG com a imagem do modelo, no mesmo enquadramento (viewBox) usado pela arte 2D */
function retratoSVG(cid, o = {}){
  /* arte 2D pintada (Astra) tem prioridade sobre a foto do modelo 3D */
  const pint = typeof retratoPintadoSVG === 'function' && retratoPintadoSVG(cid, o);
  if (pint) return pint;
  const img = retrato3D(cid, o.head ? 'rosto' : 'corpo'); if (!img) return null;
  return o.head ? `<svg viewBox="0 0 100 100"${o.style ? ` style="${o.style}"` : ''}><image href="${img}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice"/></svg>`
    : `<svg viewBox="0 0 120 170"${o.style ? ` style="${o.style}"` : ''}><image href="${img}" x="-6" y="0" width="132" height="170" preserveAspectRatio="xMidYMax meet"/></svg>`;
}
let gerandoRetratos = null;
/* forcar: ignora o cache (testes e depois de mudar o modelo) */
function gerarRetratos3D(forcar){
  if (gerandoRetratos) return gerandoRetratos;
  const faltam = Object.keys(MODELOS_3D).filter(cid => forcar || !retrato3D(cid, 'corpo') || !retrato3D(cid, 'rosto'));
  if (!faltam.length) return Promise.resolve(false);
  gerandoRetratos = (async () => {
    try { await loadThree(); } catch (e){ console.warn('retratos 3D: motor indisponível, mantendo a arte de reserva'); return false; }
    const T = THREE; let renderer;
    try { renderer = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); }
    catch (e){ console.warn('retratos 3D: WebGL indisponível'); return false; }
    try {
      renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
      renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping;
      const L = ILUMINACAO_3D.tela; renderer.toneMappingExposure = L.exp / .6;
      const scene = new T.Scene(); scene.environment = ambienteEstudio(T, renderer);
      const lc = h => new T.Color(h).convertSRGBToLinear();
      const luz = (cor, i, p) => { const d = new T.DirectionalLight(lc(cor), i); d.position.set(p[0], p[1], p[2]); scene.add(d); };
      luz(L.chave[0], L.chave[1], [3, 5, 4]); luz(L.preench[0], L.preench[1] * 1.4, [-4, 2, 3]); luz(L.recorte[0], L.recorte[1], [-1.5, 4, -5]);
      scene.add(new T.HemisphereLight(0xffffff, 0x111111, L.amb + .1));
      for (const cid of faltam){
        const m = criarModeloProcedural(cid, {qualidade:'alta', escalaAsas:MODELOS_3D[cid].escalaAsas.lobby});
        scene.add(m.root);
        m.mostrarPeca('aura', false);
        for (let i = 0; i < 40; i++) m.update(1 / 30, {}); /* assenta pose, cabelo e capa */
        m.root.updateMatrixWorld(true);
        const box = new T.Box3(); m.root.traverse(o => { if (o.isMesh && o.visible && o.userData.peca !== 'aura') box.expandByObject(o); });
        const foto = (w, h, alvo, altura, yaw) => {
          renderer.setSize(w, h, false);
          const cam = new T.PerspectiveCamera(18, w / h, .05, 100), dist = altura / 2 / Math.tan(9 * Math.PI / 180);
          cam.position.set(alvo.x + Math.sin(yaw) * dist, alvo.y, alvo.z + Math.cos(yaw) * dist); cam.lookAt(alvo);
          renderer.render(scene, cam);
          let url = renderer.domElement.toDataURL('image/webp', .9); if (!url.startsWith('data:image/webp')) url = renderer.domElement.toDataURL('image/png');
          return url; };
        const centro = box.getCenter(new T.Vector3()), tam = box.getSize(new T.Vector3());
        /* corpo inteiro no formato 120×170 (cabe a envergadura das asas, pés na base) */
        const alturaCorpo = Math.max(tam.y, tam.x * 170 / 120) * 1.04;
        const alvoCorpo = new T.Vector3(centro.x, box.min.y + alturaCorpo / 2 - .02, centro.z);
        const corpo = foto(480, 680, alvoCorpo, alturaCorpo, .18);
        const cab = m.ossos.cabeca.getWorldPosition(new T.Vector3()); cab.y += .1;
        const rosto = foto(256, 256, cab, .46, .12);
        RETRATOS3D[cid] = {corpo, rosto};
        scene.remove(m.root); m.dispose();
      }
      try { localStorage.setItem(RETRATO_CHAVE, JSON.stringify({v:RETRATO_VERSAO, img:RETRATOS3D})); } catch (e){ console.warn('retratos 3D: sem espaço para guardar no navegador'); }
      if (scene.environment) scene.environment.dispose();
      return true;
    } catch (e){ console.warn('retratos 3D: falha ao gerar:', e.message); return false; }
    finally { renderer.dispose(); try { renderer.forceContextLoss(); } catch (e){} }
  })().finally(() => { gerandoRetratos = null; }); /* libera a trava em QUALQUER saída (antes, falha do motor/WebGL travava novas tentativas) */
  return gerandoRetratos;
}
/* depois de gerar, redesenha o que estiver visível */
async function prepararArte3D(){
  const ok = await gerarRetratos3D();
  if (!ok) return;
  try { renderHeroes(); renderHud();
    ['personagens', 'detalhe', 'equipe', 'percurso', 'perfil', 'eventos'].forEach(n => { const s = $('s-' + n); if (s && s.classList.contains('on')) window['render_' + n](); });
    const intro = document.querySelector('.hd-intro .hd-art'); if (intro) intro.innerHTML = heroSVG(C('hades'));
  } catch (e){ console.warn(e); }
}
