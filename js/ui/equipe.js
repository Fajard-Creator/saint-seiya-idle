/* ---------------- EQUIPE ---------------- */
let benchFilter = 'todos';
const rowClasses = r => Object.keys(CLASS_ROW).filter(k => CLASS_ROW[k] === r).map(k => CLASSES[k]).join(' e ');
/* v0.23.1: a formação escolhida fica numa barra compacta; a lista das 5 só abre ao tocar (antes ocupava meia tela no celular em pé) */
let formAberta = false, equipeAnterior = null;
function guardarEquipe(){ equipeAnterior = {estado:S, formacao:S.formation, ids:S.team.slice()}; }
function desfazerEquipe(){
  if (!equipeAnterior || equipeAnterior.estado !== S) return;
  S.formation = equipeAnterior.formacao; S.team = equipeAnterior.ids;
  equipeAnterior = null; save(); render_equipe();
}
const fcInfo = (fm, lock) => `<b class="serif">${fm.n}</b><span class="ftype t-${fm.tipo === 'Ofensiva' ? 'of' : fm.tipo === 'Defensiva' ? 'de' : 'eq'}">${fm.tipo} · ${fm.rows.tras}-${fm.rows.meio}-${fm.rows.frente}</span><small>${lock ? `🔒 Libera no nível de conta ${fm.lvl}` : fm.desc}</small>`;
function formMini(f){ return `<div class="fmini">${ROW_ORDER.map(r => `<div>${'<i></i>'.repeat(f.rows[r])}</div>`).join('')}</div>`; }
function render_equipe(){
  const B = $('b-equipe'), f = curForm(), slots = formSlots(f);
  const power = S.team.reduce((a, c) => a + (c ? charPower(c) : 0), 0);
  const slotHTML = i => {
    const cid = S.team[i];
    if (cid){ const c = C(cid); return `<button class="fslot" style="--ec:${ELEM[c.el].c}" onclick="teamRemove(${i})" title="Toque para tirar da equipe">${heroSVG(c, tier(cid))}<b class="serif">${c.n}</b><small>${CLASSES[c.cls]} · Nv ${S.owned[cid].lvl}</small><span class="fs-x">✕</span></button>`; }
    return `<button class="fslot empty" onclick="benchFilter='${slots[i]}';render_equipe()" title="Mostrar heróis desta linha"><span class="fs-plus">+</span><small>${rowClasses(slots[i])}</small></button>`;
  };
  const col = r => `<div class="fcol"><h4>${ROW_NAME[r].toUpperCase()}</h4><div class="fcls">${rowClasses(r)}</div>${slots.map((x, i) => x === r ? slotHTML(i) : '').join('')}</div>`;
  const owned = Object.keys(S.owned).filter(id => benchFilter === 'todos' || CLASS_ROW[C(id).cls] === benchFilter).sort((a, b) => charPower(b) - charPower(a));
  B.innerHTML = `
   ${formAberta ? `<div class="form-sel aberta"><div class="fs-topo"><b class="serif">Escolha a formação</b><button class="btn" onclick="formAberta=false;render_equipe()"><span>Fechar</span> <i>▴</i></button></div>
   <div class="forms">${FORMATIONS.map(fm => { const lock = S.plevel < fm.lvl;
     return `<button class="fcard ${fm.id === f.id ? 'on' : ''} ${lock ? 'lock' : ''}" onclick="setFormation('${fm.id}')">
       ${formMini(fm)}<div class="fc-info">${fcInfo(fm, lock)}</div></button>`; }).join('')}</div></div>`
   : `<div class="form-sel"><button class="fcard on form-atual" onclick="formAberta=true;render_equipe()">${formMini(f)}<div class="fc-info"><small class="fa-k">Formação</small>${fcInfo(f, false)}</div><span class="fa-trocar"><span>Trocar</span> <i>▾</i></span></button></div>`}
   <div class="team-head">
     <div class="bonus">${bonusText(teamBonus(S.team)) || '<span class="bon">Sem bônus elemental: junte 2+ do mesmo elemento</span>'}</div>
     <div class="row"><span class="tpow-inline">⚔ <b>${fmt(power)}</b></span><button class="btn gold" onclick="autoTeam()">⚡ Montagem automática</button><button class="btn" onclick="clearTeam()">Limpar</button>${equipeAnterior && equipeAnterior.estado === S ? '<button class="btn" onclick="desfazerEquipe()">Desfazer</button>' : ''}</div>
   </div>
   <div class="formation">${col('tras')}${col('meio')}${col('frente')}</div>
   <div class="bench-head"><b class="serif" title="Toque em um herói para colocar ou tirar da equipe. Ele vai direto para a linha da classe dele.">Seus heróis</b>
     <div class="tabs">${['todos', 'frente', 'meio', 'tras'].map(k => `<button class="${benchFilter === k ? 'on' : ''}" onclick="benchFilter='${k}';render_equipe()">${k === 'todos' ? 'Todos' : ROW_NAME[k]}</button>`).join('')}</div></div>
   <div class="bench">${owned.map(id => { const c = C(id), inT = S.team.includes(id);
     return `<button class="bcardh ${inT ? 'in' : ''}" style="--rc:${RAR[c.r].hex};--ec:${ELEM[c.el].c}" onclick="benchTap('${id}')">
       <div class="bh-face">${heroSVG(c, {tier:tier(id), head:true})}</div><b>${c.n}</b><small>${ROW_NAME[CLASS_ROW[c.cls]]} · ${CLASSES[c.cls]}</small><small>⚔ ${fmt(charPower(id))}</small>${inT ? '<span class="bh-ok">✓ Na equipe</span>' : ''}</button>`; }).join('') || `<div class="note">Você ainda não tem heróis desta linha. Invoque no Oráculo.</div>`}</div>`;
}
function setFormation(id){
  const fm = formById(id);
  if (S.plevel < fm.lvl){ toast(`🔒 ${fm.n} libera no nível de conta ${fm.lvl}.`); return; }
  if (fm.id === S.formation){ formAberta = false; render_equipe(); return; }
  formAberta = false;
  const members = S.team.filter(Boolean).sort((a, b) => charPower(b) - charPower(a));
  guardarEquipe(); S.formation = fm.id; S.team = arrangeTeam(members);
  const out = members.filter(id => !S.team.includes(id));
  save(); render_equipe();
  toast(out.length ? `${fm.n} ativada. Sem vaga na linha: ${out.map(id => C(id).n).join(', ')}` : `${fm.n} ativada`);
}
function benchTap(id){
  const j = S.team.indexOf(id);
  if (j >= 0){ guardarEquipe(); S.team[j] = null; save(); render_equipe(); return; }
  const r = CLASS_ROW[C(id).cls], slots = formSlots(curForm());
  const free = slots.findIndex((x, i) => x === r && !S.team[i]);
  if (free < 0){ toast(`Linha ${ROW_NAME[r]} cheia. Toque em um herói dessa linha no tabuleiro para liberar a vaga.`); return; }
  guardarEquipe(); S.team[free] = id; save(); render_equipe();
}
function teamRemove(i){ guardarEquipe(); S.team[i] = null; save(); render_equipe(); }
function clearTeam(){ guardarEquipe(); S.team = [null, null, null, null, null, null]; save(); render_equipe(); }
function autoTeam(){
  const slots = formSlots(curForm()), t = [null, null, null, null, null, null];
  ROW_ORDER.forEach(r => {
    const cand = Object.keys(S.owned).filter(id => CLASS_ROW[C(id).cls] === r).sort((a, b) => charPower(b) - charPower(a));
    slots.forEach((x, i) => { if (x === r && cand.length) t[i] = cand.shift(); });
  });
  guardarEquipe(); S.team = t; save(); render_equipe(); toast('Equipe montada com os heróis mais fortes de cada linha');
}
function teamReady(){ if (S.team.some(Boolean)) return true; toast('Monte sua equipe antes de lutar.'); openScreen('equipe'); return false; }
