/* =========================================================
   IDIOMA (v0.12) — Português (padrão) ou English.
   O jogo é escrito em português; com English ligado, um tradutor percorre os textos da tela (nós de texto e
   title/placeholder/aria-label) e troca cada frase conhecida pelo dicionário I18N_EN (js/data/i18n-en.js).
   Funciona com números e nomes no meio da frase ({n} = número). Um observador traduz o que aparecer depois
   (telas, janelas, avisos). Voltar ao português devolve o texto original de cada nó.
   Os gritos dos especiais são sempre em inglês (pedido do usuário).
   ========================================================= */
const IDIOMA = (() => {
  const NUM = /\d+(?:[.,]\d+)*/g;
  let dic = null, re = null, obs = null, ativo = false;
  const cache = new Map();
  const ATRS = ['title', 'placeholder', 'aria-label'];
  const PULAR = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CANVAS', 'svg', 'SVG']);
  function montar(){
    if (dic) return;
    dic = new Map();
    if (typeof I18N_EN === 'object') for (const k in I18N_EN) dic.set(k, I18N_EN[k]);
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    /* no meio de frases só entram chaves "seguras": nada que comece por palavrinha solta (de, da, em, a...),
       senão "numa tela de 60 Hz" virava "numa tela of 60 Hz". Essas só valem como texto inteiro. */
    const solta = /^(?:de|da|do|das|dos|em|no|na|nos|nas|e|a|o|as|os|ou|com|por|para|\{n\} a)\s/;   /* só minúsculas: "O modelo..." no começo de frase é seguro */
    const W = /^[\p{L}\p{N}{]/u, Wf = /[\p{L}\p{N}}]$/u;
    const fazer = (lb, la) => [...dic.keys()].filter(k => k.length > 1 && !solta.test(k)).sort((a, b) => b.length - a.length)
      .map(k => (W.test(k) ? lb : '') + esc(k).replace(/\\\{n\\\}/g, '\\d+(?:[.,]\\d+)*') + (Wf.test(k) ? la : ''));
    try { re = new RegExp('(?:' + fazer('(?<![\\p{L}\\p{N}])', '(?![\\p{L}\\p{N}])').join('|') + ')', 'gu'); }
    catch (e){ re = new RegExp('(?:' + fazer('', '').join('|') + ')', 'g'); }   /* navegador antigo sem lookbehind */
  }
  /* preenche os {n} do texto traduzido com os números do original, na ordem */
  function comNumeros(tr, orig){ const ns = orig.match(NUM) || []; let i = 0; return tr.replace(/\{n\}/g, () => ns[i++] != null ? ns[i - 1] : ''); }
  function traduzir(s){
    if (!s || !/[A-Za-zÀ-ÿ]/.test(s)) return s;
    const c = cache.get(s); if (c != null) return c;
    montar();
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], t = s.trim();
    let r;
    const inteira = dic.get(t.replace(NUM, '{n}'));
    if (inteira != null) r = lead + comNumeros(inteira, t) + trail;
    else r = s.replace(re, m => { const v = dic.get(m.replace(NUM, '{n}')); return v != null ? comNumeros(v, m) : m; });
    if (cache.size > 6000) cache.clear();
    cache.set(s, r); return r;
  }
  function noTexto(n){
    const p = n.parentNode; if (!p || PULAR.has(p.nodeName) || (p.closest && p.closest('.notranslate,[contenteditable="true"]'))) return;
    const atual = n.data;
    if (n.__en === atual) return;                  /* já é a tradução que pusemos */
    const orig = n.__pt != null && n.__en !== atual ? atual : (n.__pt != null ? n.__pt : atual);
    const tr = traduzir(orig);
    if (tr !== atual){ n.__pt = orig; n.__en = tr; n.data = tr; } else { n.__pt = orig; n.__en = atual; }
  }
  function elemento(el){
    for (const a of ATRS){ const v = el.getAttribute && el.getAttribute(a); if (!v) continue;
      const k = '__pt_' + a, ke = '__en_' + a; if (el[ke] === v) continue;
      const orig = v; const tr = traduzir(orig); el[k] = orig; el[ke] = tr; if (tr !== v) el.setAttribute(a, tr); }
  }
  function percorrer(raiz){
    if (!raiz) return;
    if (raiz.nodeType === 3){ noTexto(raiz); return; }
    if (raiz.nodeType !== 1 || PULAR.has(raiz.nodeName)) return;
    elemento(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {acceptNode:n => n.nodeType === 1 && PULAR.has(n.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    let n; while ((n = w.nextNode())){ if (n.nodeType === 3) noTexto(n); else elemento(n); }
  }
  function restaurar(){
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n; while ((n = w.nextNode())){
      if (n.nodeType === 3){ if (n.__pt != null && n.data === n.__en) n.data = n.__pt; n.__pt = n.__en = undefined; }
      else for (const a of ATRS){ if (n['__pt_' + a] != null && n.getAttribute(a) === n['__en_' + a]) n.setAttribute(a, n['__pt_' + a]); n['__pt_' + a] = n['__en_' + a] = undefined; }
    }
  }
  function ligar(){
    if (ativo) return; ativo = true; montar();
    document.documentElement.lang = 'en';
    percorrer(document.body);
    obs = new MutationObserver(ms => { for (const m of ms){
      if (m.type === 'characterData') noTexto(m.target);
      else if (m.type === 'attributes') elemento(m.target);
      else m.addedNodes.forEach(percorrer); } });
    obs.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:ATRS});
  }
  function desligar(){ if (!ativo) return; ativo = false; if (obs) obs.disconnect(); obs = null; document.documentElement.lang = 'pt-BR'; restaurar(); }
  return {ligar, desligar, traduzir, get ativo(){ return ativo; }};
})();
const idiomaAtual = () => (typeof S === 'object' && S && S.settings && S.settings.idioma === 'en') ? 'en' : 'pt';
/* texto curto no idioma atual (para o que é montado em código e precisa já sair traduzido, ex.: canvas) */
const T_ = s => idiomaAtual() === 'en' ? IDIOMA.traduzir(s) : s;
function aplicarIdioma(){ if (idiomaAtual() === 'en') IDIOMA.ligar(); else IDIOMA.desligar(); }
function definirIdioma(id){
  if (typeof S !== 'object') return;
  S.settings.idioma = id === 'en' ? 'en' : 'pt'; save();
  aplicarIdioma();
  if (typeof renderAll === 'function') renderAll();
  const cfg = document.getElementById('s-config'); if (cfg && cfg.classList.contains('on') && typeof render_config === 'function') render_config();
  const det = document.getElementById('s-detalhe'); if (det && det.classList.contains('on') && typeof render_detalhe === 'function') render_detalhe();   /* biografia no idioma novo */
  document.querySelectorAll('.idioma-sel button').forEach(b => b.classList.toggle('on', (b.textContent === 'English') === (S.settings.idioma === 'en')));
}
function seletorIdiomaHTML(cls = ''){
  const a = idiomaAtual();
  return `<span class="idioma-sel notranslate ${cls}"><button class="${a === 'pt' ? 'on' : ''}" onclick="definirIdioma('pt')">Português</button><button class="${a === 'en' ? 'on' : ''}" onclick="definirIdioma('en')">English</button></span>`;
}
