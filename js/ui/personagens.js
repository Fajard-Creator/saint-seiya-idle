/* ---------------- PERSONAGENS / COLEÇÃO ---------------- */
let pTab = 'meus';
let filtroClasse='',filtroElemento='',pOrdem='poder';   /* v1.43: ordem de "Meus personagens" (poder, raridade, nível, nome) */
function render_personagens(){
  const B = $('b-personagens');
  const ORD = {poder:(a,b) => charPower(b) - charPower(a), raridade:(a,b) => CHAR_RAR.indexOf(C(b).r) - CHAR_RAR.indexOf(C(a).r) || charPower(b) - charPower(a),
    nivel:(a,b) => S.owned[b].lvl - S.owned[a].lvl || charPower(b) - charPower(a), nome:(a,b) => C(a).n.localeCompare(C(b).n, 'pt-BR')};
  const owned = Object.keys(S.owned).sort(ORD[pOrdem] || ORD.poder);
  const tabs = `<div class="tabs"><button class="${pTab === 'meus' ? 'on' : ''}" onclick="pTab='meus';render_personagens()">Meus personagens (${owned.length})</button><button class="${pTab === 'colecao' ? 'on' : ''}" onclick="pTab='colecao';render_personagens()">Coleção (${owned.length}/${ROSTER.length})</button></div>`;
  let html = '';
  if (pTab === 'meus'){
    html = `<div class="grid">${owned.map(id => { const c = C(id), o = S.owned[id]; return `<button class="card ${c.r === 'mitico' ? 'mitico' : ''}" style="--rc:${RAR[c.r].hex};--ec:${ELEM[c.el].c}" onclick="detailReturn='personagens';openDetail('${id}')">
      <div class="portrait">${Arte150.retrato(c, tier(id))}</div><div class="nm">${c.n}</div>
      <div class="meta">${rbadge(c.r)} ${elTag(c.el)}</div><div class="meta">${CLASSES[c.cls]} · Nv ${o.lvl}</div><div class="pw">⚔ ${fmt(charPower(id))}</div>
      ${S.team.includes(id) ? '<div class="inteam">Equipe</div>' : ''}</button>`; }).join('')}</div>`;
  } else {
    html = `<div class="note">Catálogo de todos os personagens do jogo. Não obtidos aparecem em preto e branco com cadeado.</div>
      <div class="grid">${ROSTER.map(c => { const has = !!S.owned[c.id]; const fr = S.inv.frag[c.id] || 0; return `<div class="card ${has ? '' : 'locked'} ${c.r === 'mitico' ? 'mitico' : ''}" style="--rc:${has ? RAR[c.r].hex : '#444'};--ec:${ELEM[c.el].c}">
      <div class="portrait">${Arte150.retrato(c, 0)}</div><div class="nm">${c.n}</div><div class="meta">${rbadge(c.r)} ${elTag(c.el)}</div>
      <div class="meta">${CLASSES[c.cls]}${isLendaria(c) ? ' · <b style="color:var(--gold-2)">Categoria Lendária</b>' : ''}</div>
      ${!has && fr ? `<div class="meta">Fragmentos: ${fr}/30</div>` : ''}</div>`; }).join('')}</div>`;
  }
  const filtro=(label,lista,atual,k)=>`<select aria-label="${label}" onchange="${k}=this.value;render_personagens()"><option value="">${label}</option>${lista.map(([id,n])=>`<option value="${id}" ${atual===id?'selected':''}>${n}</option>`).join('')}</select>`;
  B.innerHTML=tabs+(pTab==='meus'&&typeof barraPanteao==='function'?barraPanteao():'')+`<div class="ars-filtros${pTab==='meus'?' tres':''}">${filtro('Classes',Object.entries(CLASSES),filtroClasse,'filtroClasse')}${filtro('Elementos',Object.entries(ELEM).map(([id,o])=>[id,o.n||id]),filtroElemento,'filtroElemento')}${pTab==='meus'?`<select aria-label="Ordenar por" onchange="pOrdem=this.value;render_personagens()">${[['poder','Mais forte'],['raridade','Raridade'],['nivel','Nível'],['nome','Nome (A–Z)']].map(([id,n])=>`<option value="${id}" ${pOrdem===id?'selected':''}>${n}</option>`).join('')}</select>`:''}</div>`+html;
  const cards=B.querySelectorAll('.grid > .card'),lista=pTab==='meus'?owned.map(id=>C(id)):ROSTER;
  let qtd=0;
  cards.forEach((el,i)=>{
    const c=lista[i];if(!c)return;
    el.hidden=!!((filtroClasse&&c.cls!==filtroClasse)||(filtroElemento&&c.el!==filtroElemento));
    if(!el.hidden)qtd++;
  });
  const limpar = '<button class="btn-link" onclick="filtroClasse=\'\';filtroElemento=\'\';render_personagens()">Limpar filtros</button>';   /* v1.43: quantos sobraram e um jeito rápido de voltar */
  if(!qtd)B.insertAdjacentHTML('beforeend','<p class="ars-vazio">Nenhum herói com essa combinação. '+limpar+'</p>');
  else if(filtroClasse||filtroElemento)B.querySelector('.ars-filtros').insertAdjacentHTML('afterend',`<p class="ars-qtd">${qtd} de ${cards.length} heróis · ${limpar}</p>`);

}
/* v1.31: barra do Panteão — uma linha, só depois de liberado (telas sem excesso) */
function barraPanteao(){
  if (!panteaoLiberado()) return '';
  const n = nivelPanteao(), c = custoPanteao(n), max = n >= PANTEAO.teto, pct = (n * PANTEAO.bonus.atk * 100).toLocaleString('pt-BR', {maximumFractionDigits:1});
  return `<div class="pan-barra"><span>🏛 <b>Panteão Nv ${n}</b> · +${pct}% vida, ataque e defesa para todos</span>
    <button class="btn sm gold" ${max || S.gold < c ? 'disabled' : ''} onclick="subirPanteaoUI()">${max ? 'Máximo' : `Fortalecer · 🪙 ${fmt(c)}`}</button></div>`;
}
function subirPanteaoUI(){ const r = subirPanteao(); if (!r.ok){ toast(r.msg); return; } save(); renderHud(); render_personagens(); toast(`Panteão Nv ${r.nivel}`); }
