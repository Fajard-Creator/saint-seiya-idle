// v0.71: a Forja de Hefesto como lugar da Ágora (PDF, Anexo III, pág. 60):
// Ágora → Forja → Fusão / Refino / Reforja, com filtros, ordenação, histórico e saldo.
// As regras continuam em js/core/hefesto.js; esta tela só organiza e confirma.
let fhAba = 'fusao', fhSlot = '', fhRar = '', fhOrdem = 'poder', fhSel = null, fhOcupado = false;

const fhNomeSlot = id => (SLOTS.find(s => s.id === id) || {}).n || id;
const fhDono = id => { const c = equippedBy(id); return c ? C(c).n : ''; };

function fhPecas(lista){
  const ord = {poder:(a, b) => itemPower(b) - itemPower(a), nivel:(a, b) => b.lvl - a.lvl || itemPower(b) - itemPower(a),
    raridade:(a, b) => EQ_RAR.indexOf(b.r) - EQ_RAR.indexOf(a.r) || itemPower(b) - itemPower(a)}[fhOrdem];
  return lista.filter(it => it && HEFESTO.principais[it.slot] && (!fhSlot || it.slot === fhSlot) && (!fhRar || it.r === fhRar)).sort(ord);
}

function fhCartao(it, corpo){
  const dono = fhDono(it.id);
  return `<div class="fh-peca" style="--rc:${RAR[it.r].hex}">
    <span class="fh-ic">${itemSVG(it.slot, it.r)}</span>
    <div class="fh-info"><b>${it.name} +${it.lvl}</b>
      <small>${RAR[it.r].n} · ${fhNomeSlot(it.slot)} · Poder ${fmt(itemPower(it))}${dono ? ' · com ' + dono : ''}${it.protegido ? ' · protegida' : ''}</small></div>
    ${corpo}</div>`;
}

function fhFusao(){
  const H = HEFESTO, grupos = {};
  for (const it of S.storage){
    const i = EQ_RAR.indexOf(it.r);
    if (!H.principais[it.slot] || i < 0 || i > 4) continue;
    if ((fhSlot && it.slot !== fhSlot) || (fhRar && it.r !== fhRar)) continue;
    const k = it.slot + '|' + it.r; (grupos[k] = grupos[k] || {slot:it.slot, r:it.r, i, livres:0, presas:0});
    hfLivre(it) ? grupos[k].livres++ : grupos[k].presas++;
  }
  const lista = Object.values(grupos).sort((a, b) => (b.livres / H.quantidades[b.i]) - (a.livres / H.quantidades[a.i]) || b.i - a.i);
  if (!lista.length) return '<p class="fh-vazio">Nenhuma peça convencional com esse filtro. Peças vêm da História, do AFK, das Atividades e dos baús.</p>';
  return lista.map(g => {
    const q = H.quantidades[g.i], c = H.custos[g.i], cap = H.capitulos[g.i], prox = EQ_RAR[g.i + 1];
    const falta = S.chapter < cap ? `Libera no capítulo ${cap}` : g.livres < q ? (q - g.livres === 1 ? 'Falta 1 peça livre' : `Faltam ${q - g.livres} peças livres`) : S.gold < c ? 'Dracmas insuficientes' : '';
    return `<div class="fh-grupo" style="--rc:${RAR[g.r].hex}">
      <span class="fh-ic">${itemSVG(g.slot, g.r)}</span>
      <div class="fh-info"><b>${fhNomeSlot(g.slot)} · ${RAR[g.r].n} → <span style="color:${RAR[prox].hex}">${RAR[prox].n}</span></b>
        <small>${g.livres}/${q} livres${g.presas ? ` · ${g.presas} em uso ou protegidas (não entram)` : ''} · ${H.chances[g.i]}% · ${c.toLocaleString('pt-BR')} dracmas</small>
        <div class="fh-barra"><i style="width:${Math.min(100, g.livres / q * 100)}%"></i></div></div>
      <button class="btn ${falta ? '' : 'gold'}" ${falta ? 'disabled title="' + falta + '"' : ''} onclick="fhEscolher('${g.slot}','${g.r}')">${falta || 'Escolher peças'}</button></div>`;
  }).join('');
}

// Seleção: só peças livres (nunca equipadas, protegidas ou com reforja pendente); propõe as de menor refino.
function fhEscolher(slot, r){
  const i = EQ_RAR.indexOf(r), q = HEFESTO.quantidades[i];
  const livres = S.storage.filter(x => x.slot === slot && x.r === r && hfLivre(x)).sort((a, b) => a.lvl - b.lvl || itemPower(a) - itemPower(b));
  fhSel = {slot, r, ids:new Set(livres.slice(0, q).map(x => x.id))};
  fhSelecao();
}
function fhMarcar(id){
  if (!fhSel) return; fhSel.ids.has(id) ? fhSel.ids.delete(id) : fhSel.ids.add(id); fhSelecao();
}
function fhSelecao(){
  const {slot, r, ids} = fhSel, i = EQ_RAR.indexOf(r), q = HEFESTO.quantidades[i], prox = EQ_RAR[i + 1];
  const livres = S.storage.filter(x => x.slot === slot && x.r === r && hfLivre(x)).sort((a, b) => a.lvl - b.lvl);
  const refinos = [...ids].map(itemById).filter(Boolean).reduce((s, x) => s + x.lvl, 0);
  modal(`<div class="fh-modal"><small>FUSÃO · ${fhNomeSlot(slot).toUpperCase()}</small>
    <h3>${RAR[r].n} ×${q} → ${RAR[prox].n} +0</h3>
    <p class="note">Marcadas ${ids.size} de ${q}. As de menor refino vêm marcadas; troque se quiser.</p>
    <div class="fh-lista">${livres.map(x => `<label class="${ids.has(x.id) ? 'on' : ''}"><input type="checkbox" ${ids.has(x.id) ? 'checked' : ''} onchange="fhMarcar('${x.id}')"> ${x.name} +${x.lvl} · ${fmt(itemPower(x))} de poder</label>`).join('')}</div>
    <div class="fh-previa"><div><b>Sucesso · ${HEFESTO.chances[i]}%</b> uma peça ${RAR[prox].n} +0 de ${fhNomeSlot(slot).toLowerCase()}, com até ${HEFESTO.linhas[i + 1]} linhas de bônus. As ${q} peças marcadas são consumidas${refinos ? `, com ${refinos} níveis de refino` : ''}.</div>
      <div><b>Falha · ${100 - HEFESTO.chances[i]}%</b> você perde só as ${HEFESTO.custos[i].toLocaleString('pt-BR')} dracmas. As peças ficam.</div></div>
    <div class="fh-acoes"><button class="btn" onclick="fhSel=null;closeModal()">Cancelar</button>
    <button class="btn gold" ${ids.size !== q || S.gold < HEFESTO.custos[i] ? 'disabled' : ''} onclick="fhFundir(this)">Fundir · ${HEFESTO.custos[i].toLocaleString('pt-BR')}</button></div></div>`);
}
function fhFundir(bt){
  if (fhOcupado || !fhSel) return; fhOcupado = true; if (bt) bt.disabled = true;   // um clique só, mesmo com duplo clique
  try {
    const f = hfFundir([...fhSel.ids]); fhSel = null; closeModal();
    if (!f) return toast('Seleção ou saldo indisponível');
    if (typeof somUI === 'function') try { somUI(f.novo ? 'sucesso' : 'erro'); } catch (e){}
    toast(f.novo ? `Fusão concluída: ${f.novo.name} (${RAR[f.novo.r].n})` : 'A fusão falhou. As peças foram mantidas.');
    renderHud(); render_forja();
  } finally { fhOcupado = false; }
}

function fhRefino(){
  const lista = fhPecas(S.storage);
  if (!lista.length) return '<p class="fh-vazio">Nenhuma peça com esse filtro.</p>';
  return lista.map(it => {
    const c = enhCost(it), max = it.lvl >= HEFESTO.max, prox = 3 - it.lvl % 3;
    const bt = max ? '<span class="fh-max">+15</span>'
      : `<button class="btn gold" ${it.proposta || S.gold < c ? 'disabled' : ''} onclick="fhRefinar('${it.id}')">+1 · ${c.toLocaleString('pt-BR')}</button>`;
    return fhCartao(it, `<div class="fh-lado"><small>${max ? 'Refino máximo' : prox === 1 ? 'próximo: bônus melhora' : `bônus em +${it.lvl + prox}`}</small>${bt}</div>`);
  }).join('');
}
function fhRefinar(id){
  const it = itemById(id); if (!it || it.proposta) return;
  enhance(id, true); render_forja();
}

function fhReforja(){
  const lista = fhPecas(S.storage.filter(it => it.sub && it.sub.length));
  if (!lista.length) return '<p class="fh-vazio">Nenhuma peça com linhas de bônus. Peças Incomuns ou melhores ganham linhas; o refino também adiciona a cada três níveis.</p>';
  return lista.map(it => {
    const custo = HEFESTO.reforja * (1 + EQ_RAR.indexOf(it.r)), dono = equippedBy(it.id), p = it.proposta;
    const trava = dono ? 'Tire do herói para reforjar' : it.protegido ? 'Desproteja para reforjar' : '';
    const linhas = it.sub.map((l, j) => `<div class="fh-linha"><span>${hfTexto(l)}</span>
      ${p ? '' : `<button class="btn" ${trava || S.gold < custo ? 'disabled' : ''} onclick="fhSortear('${it.id}',${j})">Reforjar · ${custo.toLocaleString('pt-BR')}</button>`}</div>`).join('');
    const decisao = p ? `<div class="fh-decisao"><span>${hfTexto(it.sub[p.i])} → <b>${hfTexto(p.l)}</b></span>
      <button class="btn" onclick="fhDecidir('${it.id}',false)">Manter</button><button class="btn gold" onclick="fhDecidir('${it.id}',true)">Aceitar</button></div>` : '';
    return `<div class="fh-bloco">${fhCartao(it, `<button class="btn fh-cad" ${p || dono ? 'disabled' : ''} onclick="fhProteger('${it.id}')">${it.protegido ? 'Desproteger' : 'Proteger'}</button>`)}
      ${trava ? `<p class="fh-trava">${trava}.</p>` : ''}${linhas}${decisao}</div>`;
  }).join('') + '<p class="note">A reforja cobra ao sortear, mesmo se você mantiver a linha anterior. Não muda raridade, tipo nem refino.</p>';
}
function fhSortear(id, j){ if (hfSortear(id, j)) renderHud(); render_forja(); }
function fhDecidir(id, troca){ hfAceitar(id, troca); render_forja(); }
function fhProteger(id){ const it = itemById(id); if (!it || it.proposta) return; it.protegido = !it.protegido; save(); render_forja(); }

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

function render_forja(){
  const el = $('b-forja'); if (!el) return;
  const abas = [['fusao', 'Fusão'], ['refino', 'Refino'], ['reforja', 'Reforja'], ['historico', 'Histórico']];
  const arte = typeof ASSETS_IMG === 'object' && ASSETS_IMG['atividades/forja'];
  const sel = (nome, opts, valor, v) => `<label>${nome}<select onchange="${v}=this.value;render_forja()">${opts.map(([id, n]) => `<option value="${id}" ${id === valor ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const filtros = fhAba === 'historico' ? '' : `<div class="fh-filtros">
    ${sel('Tipo', [['', 'Todos'], ...SLOTS.map(s => [s.id, s.n])], fhSlot, 'fhSlot')}
    ${sel('Raridade', [['', 'Todas'], ...EQ_RAR.map(r => [r, RAR[r].n])], fhRar, 'fhRar')}
    ${fhAba === 'fusao' ? '' : sel('Ordem', [['poder', 'Poder'], ['nivel', 'Refino'], ['raridade', 'Raridade']], fhOrdem, 'fhOrdem')}</div>`;
  const corpo = {fusao:fhFusao, refino:fhRefino, reforja:fhReforja, historico:fhHistorico}[fhAba]();
  el.innerHTML = `<div class="fh-topo" ${arte ? `style="background-image:linear-gradient(90deg,#160b0cf2 30%,#2a100c99 70%,transparent),url(${arte})"` : ''}>
      <small>Oficina do deus ferreiro</small><b>Fusão, refino e reforja</b>
      <span>${S.gold.toLocaleString('pt-BR')} dracmas · capítulo ${S.chapter}</span></div>
    <div class="tabs fh-abas">${abas.map(([k, n]) => `<button class="${fhAba === k ? 'on' : ''}" onclick="fhAba='${k}';render_forja()">${n}</button>`).join('')}</div>
    ${filtros}<div class="fh-corpo">${corpo}</div>
    <details class="fh-regras"><summary>Chances e custos</summary>
      ${EQ_RAR.slice(0, 5).map((r, i) => `<div>${RAR[r].n} ×${HEFESTO.quantidades[i]} → ${RAR[EQ_RAR[i + 1]].n} · ${HEFESTO.chances[i]}% · ${HEFESTO.custos[i].toLocaleString('pt-BR')} dracmas · capítulo ${HEFESTO.capitulos[i]}</div>`).join('')}
      <p>Refino garantido até +15; a cada três níveis uma linha de bônus aparece ou melhora. Peças equipadas e protegidas nunca entram numa fusão. Valores provisórios, em calibragem.</p></details>`;
}
