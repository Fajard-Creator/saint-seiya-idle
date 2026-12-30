/* =========================================================
   TRAJES (v1.50) — a aparência do herói na Ascensão. De graça, só visual: nenhum atributo muda.
   A escolha fica no save em S.trajes = {herói:traje}; quem pinta é o material de js/personagens/pele3d.js.
   ========================================================= */
const temTrajes = k => k !== 'protagonista' && typeof PELE3D_TRAJES === 'object' && typeof heroi3dPronto === 'function' && heroi3dPronto(k);
const trajeCor = c => { const l = v => Math.round(255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2)); return `rgb(${l(c[0])},${l(c[1])},${l(c[2])})`; };
/* a amostra é uma dobra de pano (cor principal, secundária) presa por um filete do metal do traje */
function trajeAmostra(k, id){
  const t = PELE3D_TRAJES[id], el = PELE3D_ELEM(k);
  if (id === 'origem') return `--ta:${el};--tb:color-mix(in srgb,${el} 38%,#15121c);--tm:#e6c67a`;
  return `--ta:${t.el ? el : trajeCor(t.a.map(v => v * 1.5))};--tb:${trajeCor(t.b)};--tm:${t.veio ? trajeCor(t.veio) : t.el ? el : trajeCor(t.m)}`;
}
function trajesHTML(k, visor){
  if (!temTrajes(k)) return '';
  const at = pele3dTraje(k);
  return `<div class="trajes${visor ? ' no-visor' : ''}" data-heroi="${k}"><div class="trajes-topo"><b class="serif">Traje da Ascensão</b><small class="trajes-txt">${PELE3D_TRAJES[at].texto}</small></div>
    <div class="trajes-fila" role="radiogroup" aria-label="Traje de ${C(k).n}">${Object.entries(PELE3D_TRAJES).map(([id, t]) => `<button role="radio" aria-checked="${id === at}" class="traje${id === at ? ' on' : ''}" data-t="${id}" style="${trajeAmostra(k, id)}" onclick="vestirTraje('${k}','${id}')"><i aria-hidden="true"></i><span>${t.nome}</span></button>`).join('')}</div>
    ${visor || k === 'hades' ? '' : `<button class="btn trajes-ver" onclick="abrirHades3D('${k}')">Ver em 3D</button>`}</div>`;
}
function vestirTraje(k, id){
  if (!temTrajes(k) || !PELE3D_TRAJES[id]) return;
  const T0 = S.trajes && typeof S.trajes === 'object' ? S.trajes : (S.trajes = {});
  if (id === 'origem') delete T0[k]; else T0[k] = id;
  save();
  document.querySelectorAll(`.trajes[data-heroi="${k}"]`).forEach(d => {
    d.querySelectorAll('.traje').forEach(b => { const on = b.dataset.t === id; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    d.querySelector('.trajes-txt').textContent = PELE3D_TRAJES[id].texto;
  });
  const st = typeof VISOR3D === 'object' && VISOR3D, m = st && st.malha; if (m && m.userData.heroi === k && m.material.userData.vestir) m.material.userData.vestir(id);
  if (typeof som === 'function') som('toque');
}
