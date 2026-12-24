// v0.71: a Forja de Hefesto como lugar da Ágora (PDF, Anexo III, pág. 60):
// Ágora → Forja → Fusão / Refino / Reforja, com histórico e saldo.
// v0.72: bancada visual — tipos na lateral, palco com a receita (peças → resultado) e botão grande de forjar;
// no refino e na reforja, grade de ícones para escolher a peça. As regras continuam em js/core/hefesto.js.
let fhAba = 'fusao', fhSlot = 'arma', fhRarF = '', fhPeca = '', fhSel = null, fhOcupado = false;

const fhNomeSlot = id => (SLOTS.find(s => s.id === id) || {}).n || id;
const fhDono = id => { const c = equippedBy(id); return c ? C(c).n : ''; };
const fhLivresDe = (slot, r) => S.storage.filter(x => x.slot === slot && x.r === r && hfLivre(x)).sort((a, b) => a.lvl - b.lvl || itemPower(a) - itemPower(b));
const fhDr = n => `<span class="fh-dr">${Number(n).toLocaleString('pt-BR')}</span>`;

// ---------- seleção da fusão: só peças livres (nunca equipadas, protegidas ou com reforja pendente) ----------
function fhEscolher(slot, r, abrir = true){
  const q = HEFESTO.quantidades[EQ_RAR.indexOf(r)];
  fhSel = {slot, r, ids:new Set(fhLivresDe(slot, r).slice(0, q).map(x => x.id))};
  if (abrir) fhSelecao();
}
function fhMarcar(id){
  if (!fhSel) return; fhSel.ids.has(id) ? fhSel.ids.delete(id) : fhSel.ids.add(id); fhSelecao();
}
function fhSelecao(){
  const {slot, r, ids} = fhSel, i = EQ_RAR.indexOf(r), q = HEFESTO.quantidades[i], prox = EQ_RAR[i + 1];
  const refinos = [...ids].map(itemById).filter(Boolean).reduce((s, x) => s + x.lvl, 0);
  modal(`<div class="fh-modal"><small>FUSÃO · ${fhNomeSlot(slot).toUpperCase()}</small>
    <h3>${RAR[r].n} ×${q} → ${RAR[prox].n} +0</h3>
    <p class="note">Marcadas ${ids.size} de ${q}. As de menor refino vêm marcadas; troque se quiser.</p>
    <div class="fh-lista">${fhLivresDe(slot, r).map(x => `<label class="${ids.has(x.id) ? 'on' : ''}"><input type="checkbox" ${ids.has(x.id) ? 'checked' : ''} onchange="fhMarcar('${x.id}')"> ${x.name} +${x.lvl} · ${fmt(itemPower(x))} de poder</label>`).join('')}</div>
    <div class="fh-previa"><div><b>Sucesso · ${HEFESTO.chances[i]}%</b> uma peça ${RAR[prox].n} +0 de ${fhNomeSlot(slot).toLowerCase()}, com até ${HEFESTO.linhas[i + 1]} linhas de bônus. As ${q} peças marcadas são consumidas${refinos ? `, com ${refinos} níveis de refino` : ''}.</div>
      <div><b>Falha · ${100 - HEFESTO.chances[i]}%</b> você perde só as ${HEFESTO.custos[i].toLocaleString('pt-BR')} dracmas. As peças ficam.</div></div>
    <div class="fh-acoes"><button class="btn" onclick="closeModal();render_forja()">Voltar</button>
    <button class="btn gold" ${ids.size !== q || S.gold < HEFESTO.custos[i] ? 'disabled' : ''} onclick="fhFundir(this)">Forjar · ${HEFESTO.custos[i].toLocaleString('pt-BR')}</button></div></div>`);
}
function fhFundir(bt){
  if (fhOcupado || !fhSel) return; fhOcupado = true; if (bt) bt.disabled = true;   // um clique só, mesmo com duplo clique
  try {
    const f = hfFundir([...fhSel.ids]); fhSel = null; closeModal();
    if (!f) return toast('Seleção ou saldo indisponível');
    if (typeof somUI === 'function') try { somUI(f.novo ? 'sucesso' : 'erro'); } catch (e){}
    if (f.novo){ fhPeca = f.novo.id; }
    toast(f.novo ? `Fusão concluída: ${f.novo.name} (${RAR[f.novo.r].n})` : 'A fusão falhou. As peças foram mantidas.');
    renderHud(); render_forja();
    const r = document.querySelector('.fh-result'); if (r) r.classList.add(f.novo ? 'brilha' : 'apaga');
  } finally { fhOcupado = false; }
}

// ---------- coluna de tipos ----------
function fhColunaTipos(contar){
  return `<div class="fh-tipos">${SLOTS.map(s => {
    const n = contar(s.id), pronto = n && EQ_RAR.slice(0, 5).some((r, i) => fhLivresDe(s.id, r).length >= HEFESTO.quantidades[i]);
    return `<button class="${fhSlot === s.id ? 'on' : ''}" title="${s.n}" onclick="fhSlot='${s.id}';fhSel=null;fhPeca='';render_forja()">
      ${itemSVG(s.id, 'comum')}<small>${s.n}</small>${n ? `<i class="${pronto ? 'pronto' : ''}">${n}</i>` : ''}</button>`;
  }).join('')}</div>`;
}

// ---------- palco da fusão ----------
function fhPalcoFusao(){
  const H = HEFESTO, slot = fhSlot;
  const ras = EQ_RAR.slice(0, 5);
  const cont = r => fhLivresDe(slot, r).length;
  if (!fhRarF || !ras.includes(fhRarF)) fhRarF = ras.find(r => cont(r) >= H.quantidades[EQ_RAR.indexOf(r)]) || ras.find(r => cont(r)) || 'comum';
  const r = fhRarF, i = EQ_RAR.indexOf(r), q = H.quantidades[i], prox = EQ_RAR[i + 1], c = H.custos[i], cap = H.capitulos[i];
  if (!fhSel || fhSel.slot !== slot || fhSel.r !== r) fhEscolher(slot, r, false);
  const sel = [...fhSel.ids].map(itemById).filter(Boolean);
  const falta = S.chapter < cap ? `Libera no capítulo ${cap}` : sel.length < q ? (q - sel.length === 1 ? 'Falta 1 peça livre' : `Faltam ${q - sel.length} peças livres`) : S.gold < c ? 'Dracmas insuficientes' : '';
  const presas = S.storage.filter(x => x.slot === slot && x.r === r && !hfLivre(x)).length;
  const circulos = Array.from({length:q}, (_, k) => {
    const it = sel[k];
    return it ? `<button class="fh-mat cheio" style="--rc:${RAR[r].hex}" onclick="fhSelecao()" title="${it.name} +${it.lvl}">${itemSVG(slot, r)}${it.lvl ? `<em>+${it.lvl}</em>` : ''}</button>`
      : `<span class="fh-mat vazio" style="--rc:${RAR[r].hex}">+</span>`;
  }).join('');
  return `<div class="fh-raridades">${ras.map(x => `<button class="${x === r ? 'on' : ''}" style="--rc:${RAR[x].hex}" onclick="fhRarF='${x}';fhSel=null;render_forja()">${RAR[x].n}<i>${cont(x)}</i></button>`).join('')}</div>
    <div class="fh-receita">
      <div class="fh-mats">${circulos}</div>
      <svg class="fh-seta" viewBox="0 0 40 24"><path d="M2 12h30M24 4l10 8-10 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <div class="fh-result" style="--rc:${RAR[prox].hex}">${itemSVG(slot, prox)}<b>${RAR[prox].n}</b></div>
    </div>
    <div class="fh-dados"><span><b>${H.chances[i]}%</b> de sucesso</span><span>${fhDr(c)}</span><span>na falha, só as dracmas</span></div>
    ${presas ? `<p class="fh-nota">${presas} ${presas === 1 ? 'peça equipada ou protegida não entra' : 'peças equipadas ou protegidas não entram'}.</p>` : ''}
    <button class="fh-forjar" ${falta ? 'disabled' : ''} onclick="fhSelecao()">${falta || 'Forjar'}</button>`;
}

// ---------- palco do refino e da reforja ----------
function fhGrade(lista){
  if (!lista.length) return `<p class="fh-vazio">${fhAba === 'reforja' ? 'Nenhuma peça deste tipo com linhas de bônus. Peças Incomuns ou melhores têm linhas; o refino adiciona a cada três níveis.' : 'Nenhuma peça deste tipo. Elas vêm da História, do AFK, das Atividades e dos baús.'}</p>`;
  return `<div class="fh-grade">${lista.map(it => `<button class="${it.id === fhPeca ? 'on' : ''}" style="--rc:${RAR[it.r].hex}" onclick="fhPeca='${it.id}';render_forja()" title="${it.name}">
    ${itemSVG(it.slot, it.r)}<em>+${it.lvl}</em>${equippedBy(it.id) ? '<u title="equipada">E</u>' : ''}${it.protegido ? '<s title="protegida">◆</s>' : ''}${it.proposta ? '<s class="pend">!</s>' : ''}</button>`).join('')}</div>`;
}
function fhPalcoPeca(it){
  if (!it) return '<p class="fh-vazio fh-escolha">Escolha uma peça na grade abaixo.</p>';
  const dono = fhDono(it.id);
  const topo = `<div class="fh-destaque" style="--rc:${RAR[it.r].hex}"><div class="fh-grande">${itemSVG(it.slot, it.r)}</div>
    <div><small>${RAR[it.r].n} · ${fhNomeSlot(it.slot)}${dono ? ' · com ' + dono : ''}</small><b>${it.name} +${it.lvl}</b><span>Poder ${fmt(itemPower(it))}</span>
    <button class="fh-cad" ${it.proposta || equippedBy(it.id) ? 'disabled' : ''} onclick="fhProteger('${it.id}')">${it.protegido ? '◆ Protegida' : '◇ Proteger'}</button></div></div>`;
  if (fhAba === 'refino'){
    const c = enhCost(it), max = it.lvl >= HEFESTO.max;
    const pips = Array.from({length:HEFESTO.max}, (_, k) => `<i class="${k < it.lvl ? 'on' : ''} ${(k + 1) % 3 === 0 ? 'marco' : ''}"></i>`).join('');
    const prox = 3 - it.lvl % 3;
    return topo + `<div class="fh-pips">${pips}</div>
      <div class="fh-dados"><span>Poder ${fmt(itemPower(it))}${max ? '' : ` → <b>${fmt(Math.round(it.base * (1 + (it.lvl + 1) * .12)))}</b>`}</span><span>${max ? 'refino máximo' : prox === 1 ? 'no próximo nível, um bônus' : `bônus em +${it.lvl + prox}`}</span></div>
      <button class="fh-forjar" ${max || it.proposta || S.gold < c ? 'disabled' : ''} onclick="fhRefinar('${it.id}')">${max ? 'Refino máximo' : it.proposta ? 'Decida a reforja antes' : S.gold < c ? 'Dracmas insuficientes' : `Refinar +1 · ${c.toLocaleString('pt-BR')}`}</button>`;
  }
  const custo = HEFESTO.reforja * (1 + EQ_RAR.indexOf(it.r)), p = it.proposta;
  const trava = equippedBy(it.id) ? 'Tire do herói para reforjar' : it.protegido ? 'Desproteja para reforjar' : '';
  const linhas = (it.sub || []).map((l, j) => `<div class="fh-linha ${p && p.i === j ? 'alvo' : ''}"><span>${hfTexto(l)}</span>
    ${p ? '' : `<button class="btn" ${trava || S.gold < custo ? 'disabled' : ''} onclick="fhSortear('${it.id}',${j})">Reforjar · ${custo.toLocaleString('pt-BR')}</button>`}</div>`).join('');
  const decisao = p ? `<div class="fh-decisao"><span>${hfTexto(it.sub[p.i])} → <b>${hfTexto(p.l)}</b></span>
    <div><button class="btn" onclick="fhDecidir('${it.id}',false)">Manter</button><button class="btn gold" onclick="fhDecidir('${it.id}',true)">Aceitar</button></div></div>` : '';
  return topo + `<div class="fh-linhas">${linhas || '<p class="fh-vazio">Sem linhas de bônus.</p>'}</div>${decisao}
    ${trava ? `<p class="fh-nota">${trava}.</p>` : '<p class="fh-nota">A reforja cobra ao sortear, mesmo se você mantiver a linha anterior.</p>'}`;
}
function fhRefinar(id){
  const it = itemById(id); if (!it || it.proposta) return;
  enhance(id, true); render_forja();
}
function fhSortear(id, j){ if (hfSortear(id, j)) renderHud(); render_forja(); }
function fhDecidir(id, troca){ hfAceitar(id, troca); render_forja(); }
function fhProteger(id){ const it = itemById(id); if (!it || it.proposta || equippedBy(id)) return; it.protegido = !it.protegido; save(); render_forja(); }

function fhHistorico(){
  const log = (S.hefestoLog || []).slice().reverse();
  if (!log.length) return '<p class="fh-vazio">Nenhuma operação ainda.</p>';
  const nome = id => { const it = itemById(id); return it ? it.name : 'peça consumida'; };
  return `<div class="fh-hist">${log.map(l => {
    const res = l.resultado === 'falha' ? 'falhou' : typeof l.resultado === 'object' && l.resultado ? 'sorteou ' + hfTexto(l.resultado)
      : l.acao === 'fusão' ? 'criou ' + nome(l.resultado) : l.resultado;
    const d = new Date(l.t);
    return `<div><small>${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}</small>
      <b>${l.acao}</b> <span>${(l.ids || []).length > 1 ? l.ids.length + ' peças' : nome((l.ids || [])[0])} · ${res}${l.custo ? ' · ' + l.custo.toLocaleString('pt-BR') + ' dracmas' : ''}</span></div>`;
  }).join('')}</div>`;
}

/* v0.79: Desafios de Hefesto (diário, chefe e semanal) */
function fhDesafios(){
  const e = hfDesafiosEstado(), ops = hfOperacoesSemana(), afiar = S.inv && S.inv.afiar || 0;
  const rwTxt = rw => [rw.gold ? fhDr(rw.gold) : '', ...Object.keys(rw.mats || {}).map(k => `${rw.mats[k]} ${MATERIAIS[k].n}`)].filter(Boolean).join(' · ');
  const card = (tipo, corpo, acao) => { const D = HF_DESAFIOS[tipo];
    return `<div class="fh-des ${e[tipo] ? 'feito' : ''}"><small>${tipo === 'diario' ? 'Diário' : tipo === 'chefe' ? 'Chefe · diário' : 'Semanal'}</small>
      <b>${D.n}</b><p>${D.d}</p>${corpo || ''}<em>${rwTxt(D.rw)}</em>${acao}</div>`; };
  const jogar = tipo => e[tipo] ? '<span class="fh-ok">Concluído hoje</span>' : !hfDesafioLiberado(tipo) ? `<span class="fh-ok">Capítulo ${HF_DESAFIOS[tipo].capitulo}</span>`
    : `<button class="btn gold" onclick="fhDesafio('${tipo}')">⚒ Forjar</button>`;
  const D = HF_DESAFIOS.semanal;
  return `<div class="fh-desafios">
    ${card('diario', `<p class="fh-extra">${HF_DESAFIOS.diario.extra.perfeitos} golpes perfeitos: +${HF_DESAFIOS.diario.extra.mats.afiar} Pedra de Afiar</p>`, jogar('diario'))}
    ${card('chefe', '', jogar('chefe'))}
    ${card('semanal', `<div class="fh-meta"><i style="width:${Math.min(100, ops / D.meta * 100)}%"></i></div><p>${Math.min(ops, D.meta)} / ${D.meta} operações (fusão, refino ou reforja)</p>`,
      e.semanal ? '<span class="fh-ok">Entregue nesta semana</span>' : `<button class="btn gold" ${ops < D.meta ? 'disabled' : ''} onclick="fhSemanal()">Entregar</button>`)}
  </div><p class="fh-nota">Você tem ${afiar} Pedra${afiar === 1 ? '' : 's'} de Afiar: cada uma refina +1 sem gastar dracmas. Recompensas provisórias.</p>`;
}
function fhDesafio(tipo){ const r = hfDesafioJogar(tipo); if (!r.ok) toast(r.msg); }
function fhSemanal(){ const r = hfDesafioSemanal(); if (!r.ok){ toast(r.msg); return; } modal(`<h3>Encomenda entregue</h3><div class="rw">${r.rw.map(x => `<span>${x}</span>`).join('')}</div><button class="btn gold" onclick="closeModal()">OK</button>`); render_forja(); }
function render_forja(){
  const el = $('b-forja'); if (!el) return;
  if (!SLOTS.some(s => s.id === fhSlot)) fhSlot = 'arma';
  const abas = [['fusao', 'Fusão'], ['refino', 'Refino'], ['reforja', 'Reforja'], ['desafios', 'Desafios'], ['historico', 'Histórico']];
  const arte = typeof ASSETS_IMG === 'object' && ASSETS_IMG['atividades/forja'];
  const fundo = arte ? `style="background-image:radial-gradient(ellipse at 50% 45%,#2a100c55,#0c0706e8 75%),url(${arte})"` : '';
  let corpo;
  if (fhAba === 'historico') corpo = fhHistorico();
  else if (fhAba === 'desafios') corpo = fhDesafios();
  else if (fhAba === 'fusao'){
    corpo = `<div class="fh-bancada">${fhColunaTipos(s => S.storage.filter(x => x.slot === s && EQ_RAR.indexOf(x.r) < 5 && hfLivre(x)).length)}
      <div class="fh-palco" ${fundo}>${fhPalcoFusao()}</div></div>`;
  } else {
    const lista = S.storage.filter(it => it.slot === fhSlot && (fhAba === 'refino' || (it.sub && it.sub.length))).sort((a, b) => itemPower(b) - itemPower(a));
    if (!lista.some(x => x.id === fhPeca)) fhPeca = (lista[0] || {}).id || '';
    corpo = `<div class="fh-bancada">${fhColunaTipos(s => S.storage.filter(x => x.slot === s && (fhAba === 'refino' || (x.sub && x.sub.length))).length)}
      <div class="fh-palco" ${fundo}>${fhPalcoPeca(itemById(fhPeca))}</div></div>${fhGrade(lista)}`;
  }
  el.innerHTML = `<div class="fh-barra-topo"><div class="tabs fh-abas">${abas.map(([k, n]) => `<button class="${fhAba === k ? 'on' : ''}" onclick="fhAba='${k}';render_forja()">${n}</button>`).join('')}</div>
      <span class="fh-saldo">${fhDr(S.gold)}</span></div>
    ${corpo}
    <details class="fh-regras"><summary>Chances e custos</summary>
      ${EQ_RAR.slice(0, 5).map((r, i) => `<div>${RAR[r].n} ×${HEFESTO.quantidades[i]} → ${RAR[EQ_RAR[i + 1]].n} · ${HEFESTO.chances[i]}% · ${HEFESTO.custos[i].toLocaleString('pt-BR')} dracmas · capítulo ${HEFESTO.capitulos[i]}</div>`).join('')}
      <p>Refino garantido até +15; a cada três níveis uma linha de bônus aparece ou melhora. Peças equipadas e protegidas nunca entram numa fusão. Valores provisórios, em calibragem.</p></details>`;
}
