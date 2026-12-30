/* ---------------- DETALHES + EQUIPAMENTOS ---------------- */
let detCid = null, selItem = null, selSlot = null, eqFilter = 'todos';
/* navegação entre heróis com setas (v0.10.1): a ordem é a mesma da tela Personagens (maior poder primeiro),
   congelada ao abrir o detalhe para não "pular" quando o poder muda durante a navegação */
let detLista = [], detAbaPedida = null, detAnim = '';
const ordemHerois = () => Object.keys(S.owned).sort((a,b) => charPower(b) - charPower(a));
function prepararDetalhe(cid){
  detCid = cid; selItem = null; selSlot = null; eqFilter = 'todos'; cartaSel = null; cartaSlotSel = 0;
  /* aba pedida que este herói não tem (ex.: Armadura só no Hades): mostra Equipamentos e volta à aba pedida no próximo que tiver */
  const quer = detAbaPedida || detAba; let aba = quer;
  if (aba === 'armadura'){ if (!temArmaduraExclusiva(cid)) aba = 'equip'; }
  else if (aba !== 'estrelas' && aba !== 'bio' && !sistemaLiberado(cid, aba === 'cartas' ? 'cartas' : 'equipamentos')) aba = 'equip';
  detAbaPedida = aba !== quer ? quer : null; detAba = aba;
}
function openDetail(cid){
  if (!S.owned[cid]) return;
  detLista = ordemHerois(); detAbaPedida = null; detAnim = '';
  prepararDetalhe(cid);
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  render_detalhe(); $('s-detalhe').classList.add('on');
}
function vizinhoDetalhe(d){
  const L = detLista.filter(id => S.owned[id]); if (L.length < 2) return null;
  const i = L.indexOf(detCid); return L[((i < 0 ? 0 : i) + d + L.length) % L.length];
}
function navDetalhe(d){
  const prox = vizinhoDetalhe(d); if (!prox) return;
  prepararDetalhe(prox); detAnim = d > 0 ? 'entra-dir' : 'entra-esq';
  render_detalhe(); detAnim = '';
}
/* teclado (← →) e deslizar o dedo sobre o herói */
addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (!$('s-detalhe').classList.contains('on') || $('modal').classList.contains('on')) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || e.altKey || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); navDetalhe(e.key === 'ArrowRight' ? 1 : -1);
});
let detToque = null;
function detToqueIni(e){ if (e.pointerType !== 'mouse') detToque = {x:e.clientX, y:e.clientY}; }
function detToqueFim(e){
  if (!detToque) return; const dx = e.clientX - detToque.x, dy = e.clientY - detToque.y; detToque = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) navDetalhe(dx < 0 ? 1 : -1);
}
function bestFor(slot, cid){
  return S.storage.filter(i => i.slot === slot && (!equippedBy(i.id) || equippedBy(i.id) === cid)).sort((a,b) => itemPower(b) - itemPower(a))[0];
}
const enhCost = it => Math.round(300 * (it.lvl + 1) * RAR[it.r].m);
function render_detalhe(){
  /* v1.07: sem herói escolhido (ou que saiu da conta), volta para Personagens em vez de quebrar (avaliação v1.05) */
  if (!detCid || !C(detCid) || !S.owned[detCid]){ if (typeof openScreen === 'function') openScreen('personagens'); return; }
  const cid = detCid, c = C(cid), o = S.owned[cid], st = heroStats(cid);
  $('detTitle').textContent = c.n;
  const ant = vizinhoDetalhe(-1), seg = vizinhoDetalhe(1), L = detLista.filter(id => S.owned[id]);
  const seta = (d, id) => id ? `<button class="det-seta ${d < 0 ? 'esq' : 'dir'}" onclick="navDetalhe(${d})" title="${d < 0 ? 'Anterior' : 'Próximo'}: ${C(id).n} (${d < 0 ? '←' : '→'})" aria-label="${d < 0 ? 'Herói anterior' : 'Próximo herói'}: ${C(id).n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 4.5 7.5 12l7.5 7.5' : 'M9 4.5 16.5 12 9 19.5'}"/></svg></button>` : '';
  $('detNav').innerHTML = ant ? `${seta(-1, ant).replace('det-seta', 'det-seta mini')}<span class="det-pos">${L.indexOf(cid) + 1} / ${L.length}</span>${seta(1, seg).replace('det-seta', 'det-seta mini')}` : '';
  const cost = o.lvl * CONFIG.progressao.custoNivelPorNivel, cap = !canLevel(o), maxed = o.lvl >= CONFIG.progressao.nivelMax;
  const avail = S.storage.filter(i => !equippedBy(i.id) && (eqFilter === 'todos' || i.slot === eqFilter)).sort((a,b) => EQ_RAR.indexOf(b.r) - EQ_RAR.indexOf(a.r) || itemPower(b) - itemPower(a));
  const sel = selItem ? itemById(selItem) : (selSlot && o.eq[selSlot] ? itemById(o.eq[selSlot]) : null);
  const cur = sel ? (o.eq[sel.slot] ? itemById(o.eq[sel.slot]) : null) : null;
  const isEquipped = sel && o.eq[sel.slot] === sel.id;
  const nextT = o.lvl < 20 ? 'Nv 20: capa e crina na cor da raridade' : o.lvl < 30 ? 'Nv 30: aura elemental' : 'Aparência máxima do protótipo';
  $('b-detalhe').innerHTML = `<div class="detail" style="--ec:${ELEM[c.el].c}">
   <div class="d-col d-hero">
     <div class="det-palco" onpointerdown="detToqueIni(event)" onpointerup="detToqueFim(event)" onpointercancel="detToque=null">${seta(-1, ant)}
       <div class="big ${detAnim}"><div class="d-glow"></div>${Arte150.retrato(c, tier(cid))}</div>${seta(1, seg)}</div><div class="pedestal"></div>
     ${Arte150.botao(cid)}
     <div style="margin-top:8px">${rbadge(c.r)} ${elTag(c.el)} · ${CLASSES[c.cls]} · linha ${ROW_NAME[CLASS_ROW[c.cls]]}</div>
     <div class="det-est" onclick="detAba='estrelas';detAbaPedida=null;render_detalhe()" title="Estrelas">${estrelasHTML(garantirPersonagem(o).stars)} <small>${o.copias ? o.copias + ' cópia(s)' : ''}</small></div>
     <div class="stats">
       <div>Nível<b>${o.lvl}</b></div><div>Poder<b>${fmt(charPower(cid))}</b></div>
       <div>Vida<b>${fmt(st.hp)}</b></div><div>Ataque<b>${fmt(st.atk)}</b></div>
       <div>Defesa<b>${fmt(st.def)}</b></div><div>Velocidade<b>${st.spd}</b></div>
       <div>Crítico<b>${Math.round(st.crit * 100)}%</b></div><div>Especial<b style="font-size:11px">${heroSkill(cid)}</b></div>
     </div>
     ${(b => b ? `<div class="lore bio"><small>Quem é</small>${c.mito && typeof PANTEOES === 'object' ? `<small class="bio-mito">${PANTEOES[c.mito]}</small>` : ''}<b>${b.t}</b>${b.txt}${typeof bioMais === 'function' && bioMais(cid) && detAba !== 'bio' ? `<button class="btn-link bio-mais" onclick="detAba='bio';detAbaPedida=null;render_detalhe();const t=document.querySelector('.det-abas');if(t)t.scrollIntoView({behavior:'smooth'})">Ler a biografia completa ›</button>` : ''}</div>` : c.lore ? `<div class="lore"><b>${c.title || ''}</b>${c.lore}</div>` : '')(typeof bioDe === 'function' && bioDe(cid))}
     ${cid === 'hades' && typeof MODELO_HADES === 'object' ? `<div class="row" style="gap:6px;margin-bottom:8px"><button class="btn gold" onclick="abrirAscensao3D()">Jogar a Ascensão</button><button class="btn" onclick="abrirHades3D()">Ver em 3D</button></div>` : temModelo3D(cid) ? `<button class="btn gold" style="margin-bottom:8px" onclick="abrirVisualizador3D('${cid}')">🔍 Modelo 3D (personagem-piloto)</button>` : ''}
     ${typeof trajesHTML === 'function' ? trajesHTML(cid) : ''}
     <div class="note" style="text-align:left;width:100%">${o.lvl < 30 ? `Próxima evolução visual: ${nextT}.` : "Aparência máxima alcançada."}</div>
     ${maxed ? `<button class="btn" disabled>Nível máximo</button>` : cap ? `<button class="btn red" onclick="breakCap()">Romper limite Nv ${o.lvl} · ${textoCusto(custoRomper(o))}</button>` :
     `<div class="row" style="justify-content:center"><button class="btn gold" ${S.gold < cost ? 'disabled' : ''} onclick="levelUp()">Evoluir · ${fmt(cost)} dracmas</button><button class="btn" onclick="usarPergaminhoUI()" title="Sobe 1 nível sem dracmas">📜 Pergaminho (${S.inv.pergaminho || 0})</button></div>`}
   </div>
   <div class="det-direita">${abasDetalhe(cid)}<div class="det-cols">${detAba === 'habilidades' ? htmlAbaHabilidades(cid) : detAba === 'cartas' ? htmlAbaCartas(cid) : detAba === 'estrelas' ? htmlAbaEstrelas(cid) : detAba === 'armadura' && temArmaduraExclusiva(cid) ? htmlAbaArmadura(cid) : detAba === 'bio' ? htmlAbaBiografia(cid) : `
   <div class="d-col">
     <div class="row" style="justify-content:space-between;margin-bottom:10px"><b class="serif">Equipamentos</b>
       <div class="row"><button class="btn" onclick="autoEquip()">⚡ Melhor equipamento</button><button class="btn" onclick="unequipAll()">Remover tudo</button></div></div>
     <div class="slots">${SLOTS.map(sl => { const it = o.eq[sl.id] ? itemById(o.eq[sl.id]) : null;
       return it ? `<button class="slot filled ${it.r === 'primevo' ? 'primevo' : ''} ${selSlot === sl.id ? 'sel' : ''}" style="--rc:${RAR[it.r].hex}" onclick="selectSlot('${sl.id}')">${itemSVG(sl.id, it.r)}<span class="lv">+${it.lvl}</span><span>${it.name}</span></button>`
       : `<button class="slot vazio ${selSlot === sl.id ? 'sel' : ''}" onclick="selectSlot('${sl.id}')"><span class="slot-sil" aria-hidden="true">${itemSVG(sl.id, 'comum')}</span>${sl.n}<br><small>vazio</small></button>`; }).join('')}</div>
     <div class="sel-info">${sel ? `<h4 style="color:${RAR[sel.r].hex}">${sel.name} +${sel.lvl}</h4>
        <div>${rbadge(sel.r)} · ${SLOTS.find(s => s.id === sel.slot).n} · Poder <b>${itemPower(sel)}</b> · +${sel.lvl} ${sel.lvl>=HEFESTO.max?"(máximo)":""}<span class="eq-subs">${(sel.sub||[]).map(x => `<i>${hfTexto(x)}</i>`).join("")}</span>
        ${!isEquipped && cur ? ` <span style="color:${itemPower(sel) >= itemPower(cur) ? 'var(--ok)' : 'var(--alert)'}">(${itemPower(sel) >= itemPower(cur) ? '+' : ''}${itemPower(sel) - itemPower(cur)} vs. equipado)</span>` : ''}</div>
        ${sel.r === 'primevo' ? '<div style="color:#f87171;font-size:12px;margin-top:4px">Relíquia Primeva — forjada antes dos deuses.</div>' : ''}
        <div class="row" style="margin-top:8px">
          ${isEquipped ? `<button class="btn" onclick="unequip('${sel.slot}')">Remover</button>` : `<button class="btn gold" onclick="equip('${sel.id}')">Equipar</button>`}
          <button class="btn" ${sel.lvl>=HEFESTO.max || S.gold < enhCost(sel) ? 'disabled' : ''} onclick="enhance('${sel.id}')">Aprimorar · ${fmt(enhCost(sel))}</button>
          <button class="btn" ${sel.lvl>=HEFESTO.max?'disabled':''} onclick="usarAfiarUI('${sel.id}')" title="Aprimora +1 sem dracmas">${iconeMaterial('afiar')} Pedra de Afiar (${S.inv.afiar || 0})</button>
        </div>`
       : selSlot ? `<h4>${SLOTS.find(s => s.id === selSlot).n}</h4><div style="color:var(--txt-dim)">Escolha uma peça disponível ao lado para equipar.</div>`
       : `<div style="color:var(--txt-dim)">Toque em um espaço ou em uma peça para ver detalhes. Use “Melhor equipamento” para equipar automaticamente.</div>`}</div>
     <div class="legend">${EQ_RAR.map(r => `<span style="--rc:${RAR[r].hex}">${RAR[r].n}</span>`).join('')}</div>
     <div class="note">Raridade do equipamento é independente da do personagem. Equipamentos não funcionam como coringa elemental.</div>
   </div>
   <div class="d-col">
     <div class="row" style="justify-content:space-between"><b class="serif">Armazenamento</b><small style="color:var(--txt-dim)">${avail.length} ${plural(avail.length, 'peça livre', 'peças livres')}</small></div>
     <div class="tabs" style="margin:8px 0">${['todos', ...SLOTS.map(s => s.id)].map(f => `<button class="${eqFilter === f ? 'on' : ''}" style="padding:4px 8px;font-size:11px" onclick="eqFilter='${f}';render_detalhe()">${f === 'todos' ? 'Todos' : SLOTS.find(s => s.id === f).n}</button>`).join('')}</div>
     <div class="items">${avail.map(it => { const cur = o.eq[it.slot] ? itemById(o.eq[it.slot]) : null; const up = !cur || itemPower(it) > itemPower(cur);
       return `<button class="item ${it.r === 'primevo' ? 'primevo' : ''}" style="--rc:${RAR[it.r].hex};${selItem === it.id ? 'outline:2px solid var(--gold-2)' : ''}" onclick="selectItem('${it.id}')">${up ? '<span class="up">▲</span>' : ''}${itemSVG(it.slot, it.r)}<span>${it.name}</span><span class="pw">${itemPower(it)}</span></button>`; }).join('') || '<div style="color:var(--txt-dim)">Nada disponível. Obtenha peças no farm, baús ou AFK.</div>'}</div>
   </div>`}</div></div></div>`;
  if (Arte150.vestido(cid)) vivoSoltar(); else if (typeof vivoNoDetalhe === 'function') vivoNoDetalhe(cid);   /* v0.12.6: retrato vivo por cima da arte */
}
function selectSlot(s){ selSlot = s; selItem = null; eqFilter = s; render_detalhe(); }
function selectItem(id){ selItem = id; selSlot = itemById(id).slot; render_detalhe(); }
function equip(id){ const it = itemById(id);
  if (!it || !S.owned[detCid] || (equippedBy(id) && equippedBy(id) !== detCid)) return;
  const fp = fotoPoder(detCid); S.owned[detCid].eq[it.slot] = id; selItem = null; save(); render_detalhe(); if (!faixaPoder(detCid, fp)) toast(`${it.name} equipado`); }
function unequip(slot){ delete S.owned[detCid].eq[slot]; selItem = null; save(); render_detalhe(); }
function unequipAll(){ S.owned[detCid].eq = {}; save(); render_detalhe(); }
function autoEquip(){ const fp = fotoPoder(detCid); let n = 0; SLOTS.forEach(sl => { const b = bestFor(sl.id, detCid); if (b && S.owned[detCid].eq[sl.id] !== b.id){ S.owned[detCid].eq[sl.id] = b.id; n++; } }); save(); render_detalhe(); if (!faixaPoder(detCid, fp)) toast(n ? `${n} peça(s) trocada(s) pelo melhor equipamento` : 'Já está com o melhor equipamento disponível'); }
function enhance(id,forja=false){ const it = itemById(id); if (!it) return; const c = enhCost(it); const dono = typeof equippedBy === "function" && equippedBy(id), fp = fotoPoder(dono); if (S.gold < c || !hfMelhorar(it)) return; S.gold -= c; addDaily('enhance'); save(); renderHud(); if(!forja)render_detalhe(); if (!faixaPoder(dono, fp)) toast(`${it.name} +${it.lvl}`); }
function levelUp(){
  const o = S.owned[detCid], cost = o.lvl * CONFIG.progressao.custoNivelPorNivel; if (S.gold < cost) return;
  if (!canLevel(o)) return;
  const before = tier(detCid), fp = fotoPoder(detCid); S.gold -= cost; o.lvl++; addDaily('levelup'); gainXp(10); save(); renderHud(); render_detalhe(); faixaPoder(detCid, fp);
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
