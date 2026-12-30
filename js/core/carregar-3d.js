/* =========================================================
   CARREGAR 3D — Three.js r128 sob demanda (só ao entrar num modo 3D) e a XP dos modos de ação.
   v0.18.2: estas peças eram do Percurso 3D (protótipo de teste antigo, "expedição 3D"), que saiu do jogo a pedido;
   a Ascensão, o visualizador e os retratos 3D continuam usando o carregador.
   ========================================================= */
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
/* pós-processamento (bloom) da mesma versão do motor; se falhar, o 3D roda sem ele */
const THREE_EXTRAS = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js',
  'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js'].map(f => 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/' + f);
/* v1.41: scripts sob demanda levam a mesma versão do index (evita misturar arquivo novo com antigo do cache) */
const KLEOS_V = ((document.currentScript && /[?&]v=([^&]+)/.exec(document.currentScript.src)) || [])[1] || '';
function loadScript(src){ if (KLEOS_V && !/^(https?:|data:|blob:)|\?/.test(src)) src += '?v=' + KLEOS_V; return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false;
  /* C3PO: timeout — CDN que aceita a conexão e não responde não pode travar a tela de carga para sempre */
  const limite = setTimeout(() => { s.remove(); rej(new Error('tempo esgotado: ' + src)); }, /^https?:/.test(src) ? 12000 : 60000);   /* v1.50: os arquivos do próprio jogo são grandes; 12 s derrubava quem tem internet lenta no celular */
  s.onload = () => { clearTimeout(limite); res(); }; s.onerror = () => { clearTimeout(limite); rej(new Error(src)); }; document.head.appendChild(s); }); }
/* Retratos, visualizador e Ascensão podem pedir o motor simultaneamente. */
let cargaThree = null, cargaBloom = null;
/* C3PO (juiz): bloom só sob demanda — quem usa é o visualizador; Ascensão e retratos não pagam os 6 scripts do CDN.
   loadThree({bloom:true}) pede os passes; sem a opção, só o motor. */
function loadThree(opcoes){
  if (!cargaThree) cargaThree = carregarMotorThree().finally(() => { cargaThree = null; });
  if (!(opcoes && opcoes.bloom)) return cargaThree;
  return cargaThree.then(() => carregarBloom());
}
function carregarBloom(){
  if (window.THREE && THREE.UnrealBloomPass) return Promise.resolve();
  if (!cargaBloom) cargaBloom = (async () => {
    for (const u of THREE_EXTRAS) await loadScript(u);
  })().catch(e => { console.warn('bloom indisponível:', e.message); }).finally(() => { cargaBloom = null; });
  return cargaBloom;
}
async function carregarMotorThree(){
  // Motor e passes locais no mesmo pedido. O CDN cobre instalações antigas sem a pasta vendor.
  if (!window.THREE){
    try { await loadScript('js/vendor/three-r128.min.js'); }
    catch (e){ console.warn('Motor local indisponível, tentando a rede.'); }
  }
  if (!window.THREE){ try { await loadScript(THREE_URL); } catch (e){ throw new Error('o motor 3D não carregou'); } }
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
