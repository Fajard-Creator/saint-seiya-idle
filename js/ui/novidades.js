/* v1.34: aba Novidades — o que mudou em cada atualização (dados de js/data/novidades.js, gerados do README) */
let novBusca = '';
const novLista = () => (typeof NOVIDADES !== 'undefined' && Array.isArray(NOVIDADES)) ? NOVIDADES : [];
const novDataBR = d => d ? d.split('-').reverse().join('/') : '';
function novidadeNaoVista(){ const l = novLista(); return !!l.length && (S.settings || {}).novVista !== l[0].v; }
function render_novidades(){
  const l = novLista(), ult = l[0], prim = l[l.length - 1];
  const topo = ult ? `<div class="nov-topo">
      <div><small>Versão atual</small><b>${ult.v}</b></div>
      <div><small>Atualizações</small><b>${l.length}</b></div>
      <div><small>Desde</small><b>${novDataBR(prim.d) || prim.v}</b></div></div>` : '';
  $('b-novidades').innerHTML = topo
    + `<input class="nov-busca" type="search" placeholder="Buscar (ex.: Ascensão, Hades, Mercado)" value="${novBusca.replace(/"/g, '&quot;')}" oninput="novBusca=this.value;novRelista()">`
    + '<div id="novLista"></div>';
  novRelista();
  if (ult && S.settings && S.settings.novVista !== ult.v){ S.settings.novVista = ult.v; save(); }
  const d = $('dotNov'); if (d) d.classList.remove('on');
}
function novRelista(){   /* refaz só a lista, sem perder o foco da busca */
  const l = novLista(), q = novBusca.trim().toLowerCase(), alvo = $('novLista'); if (!alvo) return;
  const vis = q ? l.filter(x => (x.v + ' ' + x.t + ' ' + x.h.replace(/<[^>]+>/g, ' ')).toLowerCase().includes(q)) : l;
  alvo.innerHTML = vis.map((x, i) => `<details class="nov-v"${i === 0 && !q ? ' open' : ''}><summary><span class="nov-n">v${x.v}</span><span class="nov-t">${x.t}</span>${x.d ? `<small>${novDataBR(x.d)}</small>` : ''}</summary><div class="nov-corpo">${x.h || '<p>Sem detalhes.</p>'}</div></details>`).join('') || '<p class="note">Nada encontrado.</p>';
}
