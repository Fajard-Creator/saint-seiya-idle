/* ---------------- NAVEGAÇÃO ---------------- */
function openScreen(n){
  closeModal(); { const op = document.getElementById('opLuta'); if (op) op.remove(); }   /* v1.28: trocar de tela fecha o painel Opções da luta */
  if (n !== 'batalha' && BT) closeBattle();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const f = window['render_' + n]; if (f) f();
  $('s-' + n).classList.add('on');
}
/* v1.30: o toque num "‹" marca a próxima entrada de tela como VOLTA (o CSS faz o conteúdo vir da esquerda) */
document.addEventListener('pointerdown', e => { const a = document.getElementById('app'); if (a) a.classList.toggle('volta', !!(e.target.closest && e.target.closest('.back'))); }, true);
function closeScreens(){ if (BT) closeBattle(); document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); resetCamera(); renderAll(); }
let detailReturn = null;
function closeDetail(){
  $('s-detalhe').classList.remove('on');
  if (detailReturn){ const r = detailReturn; detailReturn = null; openScreen(r); } else closeScreens();
}

/* v0.96 (travamento nos menus no celular): as telas são opacas e ficam por cima do Início, mas o cenário de baixo
   (poeira, plataformas, raios, heróis respirando: ~50 animações) seguia sendo animado e pintado a cada quadro.
   Com qualquer tela aberta, o Início fica escondido e parado; volta na hora em que a tela fecha. A espera curta
   deixa o esmaecimento de entrada da tela (.25s) terminar sem mostrar o fundo vazio. */
const TELA_COBRE = {espera:300};
function telaAbertaSinc(){
  const app = $('app'); if (!app) return;
  const aberta = !!document.querySelector('#app > .screen.on');
  clearTimeout(telaAbertaSinc.t);
  if (!aberta){ app.classList.remove('tela-aberta'); return; }
  if (!app.classList.contains('tela-aberta')) telaAbertaSinc.t = setTimeout(() => { if (document.querySelector('#app > .screen.on')) app.classList.add('tela-aberta'); }, TELA_COBRE.espera);
}
(function(){
  const ligar = () => { const telas = document.querySelectorAll('#app > .screen'); if (!telas.length) return;
    const mo = new MutationObserver(telaAbertaSinc); telas.forEach(s => mo.observe(s, {attributes:true, attributeFilter:['class']})); telaAbertaSinc(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar, {once:true}); else ligar();
})();
