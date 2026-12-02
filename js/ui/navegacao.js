/* ---------------- NAVEGAÇÃO ---------------- */
function openScreen(n){
  closeModal();
  if (n !== 'batalha' && BT){ BT.cancel = true; BT = null; }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const f = window['render_' + n]; if (f) f();
  $('s-' + n).classList.add('on');
}
function closeScreens(){ if (BT){ BT.cancel = true; BT = null; } document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); resetCamera(); renderAll(); }
let detailReturn = null;
function closeDetail(){
  $('s-detalhe').classList.remove('on');
  if (detailReturn){ const r = detailReturn; detailReturn = null; openScreen(r); } else closeScreens();
}
