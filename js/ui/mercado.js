/* =========================================================
   MERCADO DA ÁGORA — tela (v0.17, PDF §17/§18). Regras em js/core/mercado.js.
   Cartão enxuto: arte, nome, conteúdo, para que serve, disponibilidade e o PREÇO como ação principal.
   Tocar no cartão abre a ficha completa (moeda, condições, chances, trilhas do passe).
   ========================================================= */
let mkSec = 'gratis';
const mkArte = k => typeof ASSETS_IMG === 'object' && ASSETS_IMG[k] ? `<img ${k.startsWith('icones/') || k.startsWith('mercado/moldura') ? 'class="ic" ' : ''}src="${ASSETS_IMG[k]}" alt="" draggable="false">` : '<span class="mk-sem">✦</span>';
const MK_QUANDO = {diario:'hoje', semanal:'nesta semana', mensal:'neste mês', temporada:'nesta temporada', conta:'por conta'};
const MK_LIMITE = {diario:'por dia', semanal:'por semana', mensal:'por mês', temporada:'por temporada', conta:'por conta'};
function mkPrecoHTML(p){
  const m = mercadoMoeda(p);
  if (m === 'gratis') return 'Grátis';
  if (m === 'brl') return fmtBRL(p.preco.brl);
  return `${iconeItem(m, m === 'gold' ? '🪙' : '💎', 'preco-ic')} ${fmt(p.preco[m])}`;
}
const mkMoedaNome = p => ({gratis:'sem custo', gold:'dracmas (moeda do jogo)', gems:'diamantes', brl:'real (BRL), dinheiro de verdade'})[mercadoMoeda(p)];
function mkDispTxt(p){
  if (p.previa) return 'Em breve · preço proposto';
  if (mercadoReal(p)) return p.lim ? `Limite: ${p.lim.n} ${MK_LIMITE[p.lim.por]}` : 'Sem limite';
  const d = mercadoDisp(p);
  if (d.tem) return '✔ Já é seu';
  if (p.moldura) return 'Compra única · fica na conta';
  if (!p.lim) return 'Sem limite';
  if (!d.pode) return d.motivo;
  return `${d.resta}/${p.lim.n} ${MK_QUANDO[p.lim.por]}`;
}
const mkParaTxt = p => p.gems ? 'Invocar no Oráculo, comprar recursos e cosméticos. Também se ganha jogando (História, Central e eventos).' : mercadoPara(p);
function mkBotao(p, ficha){
  const d = mercadoDisp(p), m = mercadoMoeda(p), real = m === 'brl';
  if (p.previa) return `<button class="btn mk-btn" disabled>Em breve</button>`;
  if (d.tem){ const uso = S.perfil && S.perfil.moldura === p.moldura;
    return `<button class="btn mk-btn ${uso ? '' : 'gold'}" ${uso ? 'disabled' : ''} onclick="event.stopPropagation();mkUsarMoldura('${p.id}')">${uso ? 'Em uso' : 'Usar'}</button>`; }
  if (!real && !d.pode) return `<button class="btn mk-btn" disabled>${d.motivo}</button>`;
  return `<button class="btn mk-btn ${real ? 'mk-real' : m === 'gems' ? 'mk-gem' : 'gold'}" onclick="event.stopPropagation();${ficha ? 'closeModal();' : ''}mkComprar('${p.id}')">${m === 'gratis' ? 'Resgatar' : mkPrecoHTML(p)}</button>`;
}
function mkCard(p){
  const d = mercadoDisp(p), real = mercadoReal(p);
  return `<article class="mk-p ${d.pode || real || d.tem ? '' : 'off'} ${p.previa ? 'previa' : ''} ${real ? 'real' : ''}" onclick="mkFicha('${p.id}')">
    <div class="mk-arte">${mkArte(p.arte)}${real ? '<em class="mk-tag">Simulação</em>' : p.previa ? '<em class="mk-tag pv">Prévia</em>' : ''}</div>
    <b class="mk-n">${p.n}</b><div class="mk-cont">${mercadoConteudo(p)}</div>
    <small class="mk-para">${p.gems ? `${(p.gems / p.preco.brl).toFixed(1).replace('.', ',')} 💎 por R$ 1` : mkParaTxt(p)}</small>
    <small class="mk-disp">${mkDispTxt(p)}</small>${mkBotao(p)}</article>`;
}
function mkAbrir(id){ mkSec = id; som('abrir'); render_mercado(); }
function render_mercado(){
  const sec = MERCADO.secoes.find(s => s.id === mkSec) || MERCADO.secoes[0];
  const temGratis = MERCADO.produtos.some(p => p.sec === 'gratis' && mercadoDisp(p).pode);
  $('b-mercado').innerHTML = `<div class="mk">
    <nav class="mk-abas">${MERCADO.secoes.map(s => `<button class="mk-aba ${s.id === sec.id ? 'on' : ''}" onclick="mkAbrir('${s.id}')"><i>${s.ic}</i><span>${s.n}</span>${s.id === 'gratis' && temGratis ? '<em class="mk-dot"></em>' : ''}</button>`).join('')}</nav>
    <p class="mk-desc">${sec.d}</p>
    ${sec.id === 'diamantes' ? `<div class="mk-sim"><b>Compra simulada</b><span>Nenhum pagamento é feito: os diamantes simulados entram direto na sua conta. Pagamento real só depois de um servidor seguro e da aprovação do dono do jogo.</span></div>` : ''}
    ${sec.id === 'passe' ? `<div class="mk-sim"><b>Compra simulada</b><span>Nenhum pagamento é feito e nada é creditado. Pagamento real só depois de um servidor seguro e da aprovação do dono do jogo.</span></div>` : ''}
    <div class="mk-grade">${MERCADO.produtos.filter(p => p.sec === sec.id).map(mkCard).join('')}</div>
    <details class="mk-nota"><summary>Como funciona o Mercado</summary><ul>
      <li>Preços, quantidades, limites e durações são provisórios, em aprovação.</li>
      <li>Sem promoção falsa: nenhum preço "de/por" e nenhum cronômetro de urgência. O valor de cada pacote de diamantes aparece em 💎 por R$ 1.</li>
      <li>O que é sorteado mostra as chances na ficha (toque no produto).</li>
      <li>Cosméticos só mudam a aparência: nenhum atributo, alcance ou visibilidade em combate.</li>
      <li>O Mercado nunca vende: ${MERCADO.nunca.join('; ')}.</li></ul></details>
  </div>`;
}
function mkTrilhaHTML(){
  const T = trilhaPasse(), lin = x => x.cosmetico ? `✦ <em>${x.cosmetico}</em>` : textoRw(x);
  return `<div class="mk-tot"><span><b>Trilha grátis (todos)</b><em>${textoRw(T.totalG)}</em></span><span><b>Trilha premium</b><em>${textoRw(T.totalP)} <span>+ ${T.cosmeticos.length} cosméticos</span></em></span></div>
    <details class="mk-trilha"><summary>Ver os ${MERCADO.passe.niveis} níveis</summary><table><tr><th>Nv</th><th>Grátis</th><th>Premium</th></tr>${T.niveis.map(x => `<tr><td>${x.n}</td><td>${lin(x.g)}</td><td>${lin(x.p)}</td></tr>`).join('')}</table></details>
    <p class="note">Proposta: os pontos do passe viriam das missões diárias e da Central. O progresso ainda não é contado nesta versão.</p>`;
}
function mkFicha(id){
  const p = mercadoProduto(id); if (!p) return;
  const ch = mercadoChances(p), real = mercadoReal(p);
  const chances = ch ? `<div class="mk-ch"><b>Chances</b><small>${ch.t}</small>${ch.l.map(([n, v, q]) => `<span><em>${n}</em>${q ? ` ×${q}` : ''}<i>${String(+(v * 100).toFixed(2)).replace('.', ',')}%</i></span>`).join('')}</div>` : '';
  modal(`<div class="mk-ficha">${real ? `<div class="mk-sim-faixa">${mkFaixaSim(p)}</div>` : ''}
    <div class="mk-f-topo"><div class="mk-f-arte">${mkArte(p.arte)}</div><div><h3>${p.n}</h3><div class="mk-cont">${mercadoConteudo(p)}</div></div></div>
    ${p.moldura?`<div class="mk-prova"><div>${avatarHTML(avatarCid(),molduraAtual())}<small>Atual</small></div><div>${avatarHTML(avatarCid(),p.moldura)}<small>Prévia no seu avatar</small></div></div>`:''}
    <dl class="mk-dl"><dt>Para que serve</dt><dd>${mkParaTxt(p)}</dd><dt>Preço</dt><dd>${mkPrecoHTML(p)} · <span>${mkMoedaNome(p)}</span></dd><dt>Disponibilidade</dt><dd>${mkDispTxt(p)}</dd>
      ${real ? '<dt>Condições</dt><dd>Entrega logo após a loja confirmar o pagamento. Reembolso e impostos seguirão a política da loja e a lei local (a definir).</dd>' : ''}</dl>
    ${chances}${p.passe ? mkTrilhaHTML() : ''}<p class="note">Valores provisórios, em aprovação.</p>
    <div class="mk-f-acoes">${mkBotao(p, true)}<button class="btn" onclick="closeModal()">Fechar</button></div></div>`);
}
function mkComprar(id){
  const p = mercadoProduto(id); if (!p) return;
  const m = mercadoMoeda(p);
  if (m === 'brl') return mkSimular(id);
  if (m === 'gems') return mkConfirmar(id);   /* diamantes: sempre com confirmação na tela */
  mkEfetivar(id);
}
function mkConfirmar(id){
  const p = mercadoProduto(id), falta = S.gems < p.preco.gems;
  modal(`<div class="mk-ficha"><div class="mk-f-topo"><div class="mk-f-arte">${mkArte(p.arte)}</div><div><h3>Confirmar compra</h3><b>${p.n}</b><div class="mk-cont">${mercadoConteudo(p)}</div></div></div>
    <p class="mk-saldo"><span>Preço</span> ${mkPrecoHTML(p)} <span>· você tem</span> ${iconeItem('gems', '💎', 'preco-ic')} ${fmt(S.gems)}${falta ? ' <span class="mk-falta">faltam ' + fmt(p.preco.gems - S.gems) + ' diamantes</span>' : ' · saldo após a compra: ' + fmt(S.gems - p.preco.gems)}</p>
    <div class="mk-f-acoes"><button class="btn gold" ${falta ? 'disabled' : ''} onclick="mkEfetivar('${id}')">Comprar</button><button class="btn" onclick="closeModal()">Cancelar</button></div></div>`);
}
function mkEfetivar(id){
  const r = comprarMercado(id); if (!r.ok){ toast(r.msg); return; }
  const p = mercadoProduto(id); closeModal(); som('moeda'); renderHud();
  if (p.moldura) modal(`<div class="mk-ficha"><div class="mk-f-topo"><div class="mk-f-arte">${mkArte(p.arte)}</div><div><h3>Moldura comprada</h3><b>${MOLDURAS_LOJA[p.moldura].n}</b><div class="mk-cont">Já está na aba Moldura do seu perfil.</div></div></div>
    <div class="mk-f-acoes"><button class="btn gold" onclick="mkUsarMoldura('${id}')">Usar agora</button><button class="btn" onclick="closeModal()">Depois</button></div></div>`);
  else toast(`<span>${r.moeda === 'gratis' ? 'Resgatado' : 'Comprado'}:</span> ${r.linhas.join(' · ')}`);
  render_mercado();
}
function mkUsarMoldura(id){
  const p = mercadoProduto(id); if (!p || !p.moldura) return;
  if (escolherMoldura(p.moldura) === false){ toast('Moldura ainda não liberada'); return; }
  closeModal(); toast(`Moldura em uso: ${MOLDURAS_LOJA[p.moldura].n}`); render_mercado();
}
/* fluxo com dinheiro real: revisar → simular → recibo. Nenhum dado de pagamento é pedido. */
const mkFaixaSim = p => mercadoCreditaSimulado(p) ? 'Compra simulada · nada é cobrado · os diamantes entram na sua conta' : 'Compra simulada · nada é cobrado · nada é creditado';
function mkSimular(id){
  const p = mercadoProduto(id);
  modal(`<div class="mk-ficha"><div class="mk-sim-faixa">${mkFaixaSim(p)}</div>
    <div class="mk-f-topo"><div class="mk-f-arte">${mkArte(p.arte)}</div><div><h3>${p.n}</h3><div class="mk-cont">${mercadoConteudo(p)}</div></div></div>
    ${p.moldura?`<div class="mk-prova"><div>${avatarHTML(avatarCid(),molduraAtual())}<small>Atual</small></div><div>${avatarHTML(avatarCid(),p.moldura)}<small>Prévia no seu avatar</small></div></div>`:''}
    <dl class="mk-dl"><dt>Preço</dt><dd>${fmtBRL(p.preco.brl)} (provisório)</dd><dt>Limite</dt><dd>${mkDispTxt(p).replace('Limite: ', '')}</dd>
      <dt>Condições</dt><dd>Entrega logo após a loja confirmar o pagamento. Reembolso e impostos seguirão a política da loja e a lei local (a definir).</dd></dl>
    <div class="mk-f-acoes"><button class="btn gold" onclick="mkSimularOk('${id}')">Simular pagamento</button><button class="btn" onclick="closeModal()">Cancelar</button></div></div>`);
}
function mkSimularOk(id){
  const p = mercadoProduto(id), r = simularCompraMercado(id); if (!r.ok){ toast(r.msg); return; }
  if (r.gems){ som('diamante'); renderHud(); }
  modal(`<div class="mk-ficha"><div class="mk-sim-faixa">Recibo simulado</div><h3>Simulação concluída</h3>
    ${p.moldura?`<div class="mk-prova"><div>${avatarHTML(avatarCid(),molduraAtual())}<small>Atual</small></div><div>${avatarHTML(avatarCid(),p.moldura)}<small>Prévia no seu avatar</small></div></div>`:''}
    <dl class="mk-dl"><dt>Recibo</dt><dd class="notranslate">${r.recibo}</dd><dt>Produto</dt><dd>${p.n}</dd><dt>Valor</dt><dd>${fmtBRL(r.preco)}</dd>${r.gems ? `<dt>Creditado</dt><dd>${iconeItem('gems', '💎', 'preco-ic')} ${fmt(r.gems)} diamantes · saldo ${fmt(S.gems)}</dd>` : ''}</dl>
    <p class="note"><b>Nada foi cobrado${r.gems ? '; os diamantes já estão na sua conta' : ' e nada foi creditado'}.</b> Pagamento real exige servidor seguro, validação do recibo, proteção contra compra duplicada, política de reembolso e aprovação do dono do jogo.</p>
    <div class="mk-f-acoes"><button class="btn gold" onclick="closeModal()">Fechar</button></div></div>`);
}
