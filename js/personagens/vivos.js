/* =========================================================
   RETRATOS VIVOS (v0.12.6; v0.13: Zeus, Poseidon e os heróis) — clipes curtos em laço gerados localmente com o Wan 2.2 TI2V 5B (ComfyUI, grátis),
   a partir da própria arte pintada sobre fundo verde; o verde é recortado quadro a quadro e o clipe vira
   WebM VP9 com transparência (C:\Users\perse\IA\comfyui\scripts). Os vídeos ficam AO LADO do HTML em
   assets/vivos/ (não entram no arquivo único). Se o vídeo não tocar, a imagem parada continua lá.
   ========================================================= */
/* só entram aqui os clipes revisados (quadro a quadro) — chave = arte do herói (C(cid).art) */
const RETRATOS_VIVOS = Object.fromEntries(['hades', 'zeus', 'poseidon', 'aurelios', 'chloris', 'damon', 'erebos', 'eudora', 'helion', 'ianthe', 'kallias', 'leandros', 'lykos', 'myron', 'nikias', 'nyxara', 'phaedra', 'thalassa', 'theron'].map(k => [k, 'assets/vivos/' + k + '.webm']));
const vivoChave = cid => (typeof C === 'function' && C(cid) && C(cid).art) || cid;
let vivoAtual = null;   /* {cid, el}: reaproveita o mesmo <video> quando a tela de detalhe é redesenhada */
let vivoObs = null;     /* pausa o clipe quando a tela de detalhe sai de vista (outra tela, aba do navegador) */

/* Safari não mostra a transparência do VP9; quem pediu menos movimento também fica com a imagem parada */
function vivoSuportado(){
  if (typeof document === 'undefined') return false;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const ua = navigator.userAgent || '';
  if (/^((?!chrome|chromium|crios|edg|android|fxios|firefox).)*safari/i.test(ua)) return false;
  const v = document.createElement('video');
  return !!(v.canPlayType && v.canPlayType('video/webm; codecs="vp9"'));
}
function vivosLigados(){ return S.settings.retratosVivos !== false && vivoSuportado(); }
/* solta o vídeo atual (troca de herói ou opção desligada): para de decodificar e libera a memória */
function vivoSoltar(){
  if (!vivoAtual) return;
  const v = vivoAtual.el, b = v.parentElement;
  if (b) b.classList.remove('vivo-on');
  if (vivoObs) vivoObs.unobserve(v);
  v.pause(); v.removeAttribute('src'); v.load(); v.remove();
  vivoAtual = null;
}
/* coloca o clipe por cima do retrato (.big) da tela de detalhe; a arte parada some só quando o vídeo já está tocando */
function vivoNoDetalhe(cid){
  const big = document.querySelector('#b-detalhe .det-palco .big');
  const src = RETRATOS_VIVOS[vivoChave(cid)];
  if (!big || !src || !vivosLigados()){ vivoSoltar(); return; }
  if (vivoAtual && vivoAtual.cid !== cid) vivoSoltar();
  let v = vivoAtual ? vivoAtual.el : null;
  if (!v){
    v = document.createElement('video');
    v.className = 'det-vivo'; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.addEventListener('playing', () => { const b = v.parentElement; if (b) b.classList.add('vivo-on'); });
    v.addEventListener('error', () => { if (vivoAtual && vivoAtual.el === v) vivoSoltar(); else v.remove(); });
    v.src = src;
    vivoAtual = {cid, el:v};
    if (!vivoObs && 'IntersectionObserver' in window){
      vivoObs = new IntersectionObserver(es => es.forEach(e => {
        const el = e.target;
        if (e.isIntersecting){ const p = el.play(); if (p && p.catch) p.catch(() => {}); }
        else el.pause();
      }));
    }
    if (vivoObs) vivoObs.observe(v);
  }
  big.appendChild(v);
  if (!v.paused && v.readyState >= 3) big.classList.add('vivo-on');
  const p = v.play(); if (p && p.catch) p.catch(() => {});
}
function alternarRetratosVivos(){
  S.settings.retratosVivos = S.settings.retratosVivos === false;
  if (S.settings.retratosVivos === false) vivoSoltar();
  save();
}
