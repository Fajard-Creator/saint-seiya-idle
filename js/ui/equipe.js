/* ---------------- EQUIPE ---------------- */
let benchFilter = 'todos';
const rowClasses = r => Object.keys(CLASS_ROW).filter(k => CLASS_ROW[k] === r).map(k => CLASSES[k]).join(' e ');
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
   <div class="forms">${FORMATIONS.map(fm => { const lock = S.plevel < fm.lvl;
     return `<button class="fcard ${fm.id === f.id ? 'on' : ''} ${lock ? 'lock' : ''}" onclick="setFormation('${fm.id}')">
       ${formMini(fm)}<div class="fc-info"><b class="serif">${fm.n}</b><span class="ftype t-${fm.tipo === 'Ofensiva' ? 'of' : fm.tipo === 'Defensiva' ? 'de' : 'eq'}">${fm.tipo} · ${fm.rows.tras}-${fm.rows.meio}-${fm.rows.frente}</span><small>${lock ? `🔒 Libera no nível de conta ${fm.lvl}` : fm.desc}</small></div></button>`; }).join('')}</div>
   <div class="team-head">
     <div class="bonus"><span class="bon">⛨ ${f.n}: ${f.desc}</span>${bonusText(teamBonus(S.team)) || '<span class="bon">Sem bônus elemental: junte 2+ do mesmo elemento</span>'}</div>
     <div class="row"><span class="tpow-inline">⚔ <b>${fmt(power)}</b></span><button class="btn gold" onclick="autoTeam()">⚡ Montagem automática</button><button class="btn" onclick="clearTeam()">Limpar</button></div>
   </div>
   <div class="formation">${col('tras')}${col('meio')}${col('frente')}</div>
   <div class="bench-head"><b class="serif">Seus heróis</b><small>Toque em um herói para colocar ou tirar da equipe. Ele vai direto para a linha da classe dele.</small>
     <div class="tabs">${['todos', 'frente', 'meio', 'tras'].map(k => `<button class="${benchFilter === k ? 'on' : ''}" onclick="benchFilter='${k}';render_equipe()">${k === 'todos' ? 'Todos' : ROW_NAME[k]}</button>`).join('')}</div></div>
   <div class="bench">${owned.map(id => { const c = C(id), inT = S.team.includes(id);
     return `<button class="bcardh ${inT ? 'in' : ''}" style="--rc:${RAR[c.r].hex};--ec:${ELEM[c.el].c}" onclick="benchTap('${id}')">
       <div class="bh-face">${heroSVG(c, {tier:tier(id), head:true})}</div><b>${c.n}</b><small>${ROW_NAME[CLASS_ROW[c.cls]]} · ${CLASSES[c.cls]}</small><small>⚔ ${fmt(charPower(id))}</small>${inT ? '<span class="bh-ok">✓ Na equipe</span>' : ''}</button>`; }).join('') || `<div class="note">Você ainda não tem heróis desta linha. Invoque no Oráculo.</div>`}</div>`;
}
function setFormation(id){
  const fm = formById(id);
  if (S.plevel < fm.lvl){ toast(`🔒 ${fm.n} libera no nível de conta ${fm.lvl}.`); return; }
  if (fm.id === S.formation) return;
  const members = S.team.filter(Boolean).sort((a, b) => charPower(b) - charPower(a));
  S.formation = fm.id; S.team = arrangeTeam(members);
  const out = members.filter(id => !S.team.includes(id));
  save(); render_equipe();
  toast(out.length ? `${fm.n} ativada. Sem vaga na linha: ${out.map(id => C(id).n).join(', ')}` : `${fm.n} ativada`);
}
function benchTap(id){
  const j = S.team.indexOf(id);
  if (j >= 0){ S.team[j] = null; save(); render_equipe(); return; }
  const r = CLASS_ROW[C(id).cls], slots = formSlots(curForm());
  const free = slots.findIndex((x, i) => x === r && !S.team[i]);
  if (free < 0){ toast(`Linha ${ROW_NAME[r]} cheia. Toque em um herói dessa linha no tabuleiro para liberar a vaga.`); return; }
  S.team[free] = id; save(); render_equipe();
}
function teamRemove(i){ S.team[i] = null; save(); render_equipe(); }
function clearTeam(){ S.team = [null, null, null, null, null, null]; save(); render_equipe(); }
function autoTeam(){
  const slots = formSlots(curForm()), t = [null, null, null, null, null, null];
  ROW_ORDER.forEach(r => {
    const cand = Object.keys(S.owned).filter(id => CLASS_ROW[C(id).cls] === r).sort((a, b) => charPower(b) - charPower(a));
    slots.forEach((x, i) => { if (x === r && cand.length) t[i] = cand.shift(); });
  });
  S.team = t; save(); render_equipe(); toast('Equipe montada com os heróis mais fortes de cada linha');
}
function teamReady(){ if (S.team.some(Boolean)) return true; toast('Monte sua equipe antes de lutar.'); openScreen('equipe'); return false; }
