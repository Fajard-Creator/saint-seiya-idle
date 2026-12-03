/* ---------------- DETALHES + EQUIPAMENTOS ---------------- */
let detCid = null, selItem = null, selSlot = null, eqFilter = 'todos';
function openDetail(cid){
  if (!S.owned[cid]) return;
  detCid = cid; selItem = null; selSlot = null; eqFilter = 'todos'; cartaSel = null; cartaSlotSel = 0;
  if (detAba === 'armadura'){ if (!temArmaduraExclusiva(cid)) detAba = 'equip'; }
  else if (detAba !== 'estrelas' && !sistemaLiberado(cid, detAba === 'cartas' ? 'cartas' : 'equipamentos')) detAba = 'equip';
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  render_detalhe(); $('s-detalhe').classList.add('on');
}
function bestFor(slot, cid){
  return S.storage.filter(i => i.slot === slot && (!equippedBy(i.id) || equippedBy(i.id) === cid)).sort((a,b) => itemPower(b) - itemPower(a))[0];
}
const enhCost = it => Math.round(300 * (it.lvl + 1) * RAR[it.r].m);
function render_detalhe(){
  const cid = detCid, c = C(cid), o = S.owned[cid], st = heroStats(cid);
  $('detTitle').textContent = c.n;
  const cost = o.lvl * CONFIG.progressao.custoNivelPorNivel, cap = !canLevel(o), maxed = o.lvl >= CONFIG.progressao.nivelMax;
  const avail = S.storage.filter(i => !equippedBy(i.id) && (eqFilter === 'todos' || i.slot === eqFilter)).sort((a,b) => EQ_RAR.indexOf(b.r) - EQ_RAR.indexOf(a.r) || itemPower(b) - itemPower(a));
  const sel = selItem ? itemById(selItem) : (selSlot && o.eq[selSlot] ? itemById(o.eq[selSlot]) : null);
  const cur = sel ? (o.eq[sel.slot] ? itemById(o.eq[sel.slot]) : null) : null;
  const isEquipped = sel && o.eq[sel.slot] === sel.id;
  const nextT = o.lvl < 20 ? 'Nv 20: capa e crina na cor da raridade' : o.lvl < 30 ? 'Nv 30: aura elemental' : 'Aparência máxima do protótipo';
  $('b-detalhe').innerHTML = `<div class="detail" style="--ec:${ELEM[c.el].c}">
   <div class="d-col d-hero">
     <div class="big"><div class="d-glow"></div>${heroSVG(c, tier(cid))}</div><div class="pedestal"></div>
     <div style="margin-top:8px">${rbadge(c.r)} ${elTag(c.el)} · ${CLASSES[c.cls]} · linha ${ROW_NAME[CLASS_ROW[c.cls]]}</div>
     <div class="det-est" onclick="detAba='estrelas';render_detalhe()" title="Estrelas">${estrelasHTML(garantirPersonagem(o).stars)} <small>${o.copias ? o.copias + ' cópia(s)' : ''}</small></div>
     <div class="stats">
       <div>Nível<b>${o.lvl}</b></div><div>Poder<b>${fmt(charPower(cid))}</b></div>
       <div>Vida<b>${fmt(st.hp)}</b></div><div>Ataque<b>${fmt(st.atk)}</b></div>
       <div>Defesa<b>${fmt(st.def)}</b></div><div>Velocidade<b>${st.spd}</b></div>
       <div>Crítico<b>${Math.round(st.crit * 100)}%</b></div><div>Especial<b style="font-size:11px">${heroSkill(cid)}</b></div>
     </div>
     ${c.lore ? `<div class="lore"><b>${c.title || ''}</b>${c.lore}</div><button class="btn" style="margin-bottom:8px" onclick="soloPick='${cid}';openScreen('percurso')">🏃 Jogar no Percurso 3D</button>` : ''}
     ${temModelo3D(cid) ? `<button class="btn gold" style="margin-bottom:8px" onclick="abrirVisualizador3D('${cid}')">🔍 Modelo 3D (personagem-piloto)</button>` : ''}
     <div class="note" style="text-align:left;width:100%">Evolução visual — ${nextT}. O modelo no lobby atualiza automaticamente, mantendo a posição fixa.</div>
     ${maxed ? `<button class="btn" disabled>Nível máximo</button>` : cap ? `<button class="btn red" onclick="breakCap()">Romper limite Nv ${o.lvl} · ${textoCusto(custoRomper(o))}</button>` :
     `<div class="row" style="justify-content:center"><button class="btn gold" ${S.gold < cost ? 'disabled' : ''} onclick="levelUp()">Evoluir · ${fmt(cost)} dracmas</button><button class="btn" onclick="usarPergaminhoUI()" title="Sobe 1 nível sem dracmas">📜 Pergaminho (${S.inv.pergaminho || 0})</button></div>`}
   </div>
   <div class="det-direita">${abasDetalhe(cid)}<div class="det-cols">${detAba === 'cartas' ? htmlAbaCartas(cid) : detAba === 'estrelas' ? htmlAbaEstrelas(cid) : detAba === 'armadura' && temArmaduraExclusiva(cid) ? htmlAbaArmadura(cid) : `
   <div class="d-col">
     <div class="row" style="justify-content:space-between;margin-bottom:10px"><b class="serif">Equipamentos</b>
       <div class="row"><button class="btn" onclick="autoEquip()">⚡ Melhor equipamento</button><button class="btn" onclick="unequipAll()">Remover tudo</button></div></div>
     <div class="slots">${SLOTS.map(sl => { const it = o.eq[sl.id] ? itemById(o.eq[sl.id]) : null;
       return it ? `<button class="slot filled ${it.r === 'primevo' ? 'primevo' : ''} ${selSlot === sl.id ? 'sel' : ''}" style="--rc:${RAR[it.r].hex}" onclick="selectSlot('${sl.id}')">${itemSVG(sl.id, it.r)}<span class="lv">+${it.lvl}</span><span>${it.name}</span></button>`
       : `<button class="slot ${selSlot === sl.id ? 'sel' : ''}" onclick="selectSlot('${sl.id}')"><span style="font-size:24px;opacity:.4">+</span>${sl.n}<br><small>vazio</small></button>`; }).join('')}</div>
     <div class="sel-info">${sel ? `<h4 style="color:${RAR[sel.r].hex}">${sel.name} +${sel.lvl}</h4>
        <div>${rbadge(sel.r)} · ${SLOTS.find(s => s.id === sel.slot).n} · Poder <b>${itemPower(sel)}</b>
        ${!isEquipped && cur ? ` <span style="color:${itemPower(sel) >= itemPower(cur) ? 'var(--ok)' : 'var(--alert)'}">(${itemPower(sel) >= itemPower(cur) ? '+' : ''}${itemPower(sel) - itemPower(cur)} vs. equipado)</span>` : ''}</div>
        ${sel.r === 'primevo' ? '<div style="color:#f87171;font-size:12px;margin-top:4px">Relíquia Primeva — forjada antes dos deuses.</div>' : ''}
        <div class="row" style="margin-top:8px">
          ${isEquipped ? `<button class="btn" onclick="unequip('${sel.slot}')">Remover</button>` : `<button class="btn gold" onclick="equip('${sel.id}')">Equipar</button>`}
          <button class="btn" ${S.gold < enhCost(sel) ? 'disabled' : ''} onclick="enhance('${sel.id}')">Aprimorar · ${fmt(enhCost(sel))}</button>
          <button class="btn" onclick="usarAfiarUI('${sel.id}')" title="Aprimora +1 sem dracmas">${iconeMaterial('afiar')} Pedra de Afiar (${S.inv.afiar || 0})</button>
        </div>`
       : selSlot ? `<h4>${SLOTS.find(s => s.id === selSlot).n}</h4><div style="color:var(--txt-dim)">Escolha uma peça disponível ao lado para equipar.</div>`
       : `<div style="color:var(--txt-dim)">Toque em um espaço ou em uma peça para ver detalhes. Use “Melhor equipamento” para equipar automaticamente.</div>`}</div>
     <div class="legend">${EQ_RAR.map(r => `<span style="background:${RAR[r].hex}">${RAR[r].n}</span>`).join('')}</div>
     <div class="note">Raridade do equipamento é independente da do personagem. Equipamentos não funcionam como coringa elemental. Atributos, slots e custos são provisórios.</div>
   </div>
   <div class="d-col">
     <div class="row" style="justify-content:space-between"><b class="serif">Armazenamento</b><small style="color:var(--txt-dim)">${avail.length} peças livres</small></div>
     <div class="tabs" style="margin:8px 0">${['todos', ...SLOTS.map(s => s.id)].map(f => `<button class="${eqFilter === f ? 'on' : ''}" style="padding:4px 8px;font-size:11px" onclick="eqFilter='${f}';render_detalhe()">${f === 'todos' ? 'Todos' : SLOTS.find(s => s.id === f).n}</button>`).join('')}</div>
     <div class="items">${avail.map(it => { const cur = o.eq[it.slot] ? itemById(o.eq[it.slot]) : null; const up = !cur || itemPower(it) > itemPower(cur);
       return `<button class="item ${it.r === 'primevo' ? 'primevo' : ''}" style="--rc:${RAR[it.r].hex};${selItem === it.id ? 'outline:2px solid var(--gold-2)' : ''}" onclick="selectItem('${it.id}')">${up ? '<span class="up">▲</span>' : ''}${itemSVG(it.slot, it.r)}<span>${it.name}</span><span class="pw">${itemPower(it)}</span></button>`; }).join('') || '<div style="color:var(--txt-dim)">Nada disponível. Obtenha peças no farm, baús ou AFK.</div>'}</div>
   </div>`}</div></div></div>`;
}
function selectSlot(s){ selSlot = s; selItem = null; eqFilter = s; render_detalhe(); }
function selectItem(id){ selItem = id; selSlot = itemById(id).slot; render_detalhe(); }
function equip(id){ const it = itemById(id); S.owned[detCid].eq[it.slot] = id; selItem = null; save(); render_detalhe(); toast(`${it.name} equipado`); }
function unequip(slot){ delete S.owned[detCid].eq[slot]; selItem = null; save(); render_detalhe(); }
function unequipAll(){ S.owned[detCid].eq = {}; save(); render_detalhe(); }
function autoEquip(){ let n = 0; SLOTS.forEach(sl => { const b = bestFor(sl.id, detCid); if (b && S.owned[detCid].eq[sl.id] !== b.id){ S.owned[detCid].eq[sl.id] = b.id; n++; } }); save(); render_detalhe(); toast(n ? `${n} peça(s) trocada(s) pelo melhor equipamento` : 'Já está com o melhor equipamento disponível'); }
function enhance(id){ const it = itemById(id), c = enhCost(it); if (S.gold < c) return; S.gold -= c; it.lvl++; addDaily('enhance'); save(); renderHud(); render_detalhe(); toast(`${it.name} +${it.lvl}`); }
function levelUp(){
  const o = S.owned[detCid], cost = o.lvl * CONFIG.progressao.custoNivelPorNivel; if (S.gold < cost) return;
  if (!canLevel(o)) return;
  const before = tier(detCid); S.gold -= cost; o.lvl++; addDaily('levelup'); gainXp(10); save(); renderHud(); render_detalhe();
  if (tier(detCid) > before) toast('✨ Nova aparência desbloqueada!');
}
/* custo de romper o limite atual: minério (+ cristais de ascensão a partir do teto 50, v0.10) */
const custoRomper = o => { const c = {minerio:CONFIG.progressao.materialRomper}, cr = CRISTAL_ROMPER(levelCapOf(o)); if (cr) c.cristal = cr; return c; };
function breakCap(){
  const o = S.owned[detCid], P = CONFIG.progressao;
  if (canLevel(o) || o.lvl >= P.nivelMax) return;
  const c = custoRomper(o);
  if (!custoOk(c)){ ondeObter(faltaCusto(c), 'ascensao'); return; }   /* material insuficiente: mostra onde obter (v0.10) */
  pagarCusto(c); o.capOpen = o.lvl; save(); render_detalhe(); toast(`Limite rompido! Agora até Nv ${levelCapOf(o)}`);
}
function usarPergaminhoUI(){ const r = usarPergaminho(detCid); if (!r.ok){ if (!(S.inv.pergaminho > 0)) ondeObter('pergaminho', 'ascensao'); else toast(r.msg); return; } gainXp(10); renderHud(); render_detalhe(); toast(`${C(detCid).n} subiu para Nv ${S.owned[detCid].lvl}`); }
function usarAfiarUI(id){ const r = usarPedraAfiar(id); if (!r.ok){ ondeObter('afiar', 'ruinas'); return; } render_detalhe(); toast(`${itemById(id).name} +${itemById(id).lvl}`); }
