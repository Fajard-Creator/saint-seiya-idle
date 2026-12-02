/* ---------------- PERSONAGENS / COLEÇÃO ---------------- */
let pTab = 'meus';
function render_personagens(){
  const B = $('b-personagens');
  const owned = Object.keys(S.owned).sort((a,b) => charPower(b) - charPower(a));
  const tabs = `<div class="tabs"><button class="${pTab === 'meus' ? 'on' : ''}" onclick="pTab='meus';render_personagens()">Meus personagens (${owned.length})</button><button class="${pTab === 'colecao' ? 'on' : ''}" onclick="pTab='colecao';render_personagens()">Coleção (${owned.length}/${ROSTER.length})</button></div>`;
  let html = '';
  if (pTab === 'meus'){
    html = `<div class="grid">${owned.map(id => { const c = C(id), o = S.owned[id]; return `<button class="card ${c.r === 'mitico' ? 'mitico' : ''}" style="--rc:${RAR[c.r].hex};--ec:${ELEM[c.el].c}" onclick="detailReturn='personagens';openDetail('${id}')">
      <div class="portrait">${heroSVG(c, tier(id))}</div><div class="nm">${c.n}</div>
      <div class="meta">${rbadge(c.r)} ${elTag(c.el)}</div><div class="meta">${CLASSES[c.cls]} · Nv ${o.lvl}</div><div class="pw">⚔ ${fmt(charPower(id))}</div>
      ${S.team.includes(id) ? '<div class="inteam">Equipe</div>' : ''}</button>`; }).join('')}</div>`;
  } else {
    html = `<div class="note">Catálogo de todos os personagens do jogo. Não obtidos aparecem em preto e branco com cadeado.</div>
      <div class="grid">${ROSTER.map(c => { const has = !!S.owned[c.id]; const fr = S.inv.frag[c.id] || 0; return `<div class="card ${has ? '' : 'locked'} ${c.r === 'mitico' ? 'mitico' : ''}" style="--rc:${has ? RAR[c.r].hex : '#444'};--ec:${ELEM[c.el].c}">
      <div class="portrait">${heroSVG(c, 0)}</div><div class="nm">${c.n}</div><div class="meta">${rbadge(c.r)} ${elTag(c.el)}</div>
      <div class="meta">${CLASSES[c.cls]}${isLendaria(c) ? ' · <b style="color:var(--gold-2)">Categoria Lendária</b>' : ''}</div>
      ${!has && fr ? `<div class="meta">Fragmentos: ${fr}/30</div>` : ''}</div>`; }).join('')}</div>`;
  }
  B.innerHTML = tabs + html;
}
