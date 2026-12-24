/* =========================================================
   CARREGAR 3D — Three.js r128 sob demanda (só ao entrar num modo 3D) e a XP dos modos de ação.
   v0.18.2: estas peças eram do Percurso 3D (protótipo de teste antigo, "expedição 3D"), que saiu do jogo a pedido;
   a Ascensão, o visualizador e os retratos 3D continuam usando o carregador.
   ========================================================= */
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
/* pós-processamento (bloom) da mesma versão do motor; se falhar, o 3D roda sem ele */
const THREE_EXTRAS_ARQ = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js',
  'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js'];
const THREE_EXTRAS = THREE_EXTRAS_ARQ.map(f => 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/' + f);   /* reserva: CDN */
function loadScript(src){ return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = () => res(); s.onerror = () => rej(new Error(src)); document.head.appendChild(s); }); }
/* Retratos, visualizador e Ascensão podem pedir o motor simultaneamente. */
let cargaThree = null;
function loadThree(){
  if (!cargaThree) cargaThree = carregarMotorThree().finally(() => { cargaThree = null; });
  return cargaThree;
}
async function carregarMotorThree(){
  // Motor e passes locais no mesmo pedido. O CDN cobre instalações antigas sem a pasta vendor.
  if (!window.THREE){
    try { await loadScript('js/vendor/three-r128.min.js'); }
    catch (e){ console.warn('Motor local indisponível, tentando a rede.'); }
  }
  if (!window.THREE){ try { await loadScript(THREE_URL); } catch (e){ throw new Error('o motor 3D não carregou'); } }
  /* v1.21: brilho (bloom) local primeiro, para funcionar sem internet e no app; o CDN fica de reserva */
  if (!THREE.UnrealBloomPass){
    try { for (const f of THREE_EXTRAS_ARQ) await loadScript('js/vendor/r128/' + f.split('/').pop()); }
    catch (e){ try { for (const u of THREE_EXTRAS) await loadScript(u); } catch (e2){ console.warn('bloom indisponível:', e2.message); } }
  }
}
/* XP para subir de nível nos modos de ação (Escadaria e Ascensão) — provisório */
const soloXpNeed = lvl => CONFIG.percurso.xpBase + lvl * CONFIG.percurso.xpPorNivel;

// A Ascensão é a única consumidora dessas malhas. Compartilha a carga entre
// entradas rápidas e permite tentar de novo se a rede cair durante a leitura.
let promessaMonstros;
function carregarMalhasAscensao(){
  if(typeof MODELOS_MONSTROS==='object')return Promise.resolve();
  if(!promessaMonstros){
    promessaMonstros=loadScript('js/data/modelos-monstros.js').then(()=>{
      if(typeof MODELOS_MONSTROS!=='object')throw new Error('Malhas ausentes');
    }).finally(()=>{promessaMonstros=null;});
  }
  return promessaMonstros;
}
