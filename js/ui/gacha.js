/* ---------------- ORÁCULO v0.9: banners, garantias, benefícios diários, lojas de pontos e histórico ---------------- */
let oraculoAba = 'invocar', bannerSel = 'perm-geral', lojaAba = 'cartas', summoning = false;
const ICO_ATR = {hp:'♥', atk:'⚔', def:'⛨', spd:'➶', crit:'✦', roubo:'❦'};
/* v0.15: carta com ILUSTRAÇÃO própria (assets 'cartas/<id>', pintadas pelo Astra) e MOLDURA por raridade:
   Comum (ferro), Incomum (bronze com pátina), Raro (prata azulada), Épico (violeta dourado com cantos),
   Lendário (ouro com brilho que varre, brasas subindo e a arte "respirando") e Primevo (moldura viva que gira,
   brasas carmesim e núcleo pulsante). A animação é só visual: não muda nenhum atributo.
   Sem a ilustração (asset ausente) cai no símbolo do atributo principal, como antes.
   O nome "cartaSVG" foi mantido para não mexer nos 8 lugares que desenham cartas. */
function cartaSVG(id, extra = ''){
  const d = CARTA(id), cor = RAR[d.r].hex, a = Object.keys(d.at)[0], url = typeof ASSETS_IMG === 'object' && ASSETS_IMG['cartas/' + id];
  const anim = d.r === 'lendario' || d.r === 'primevo';
  return `<span class="carta-svg carta2 r-${d.r} ${extra}" style="--rc:${cor}" role="img" aria-label="${d.n} (${RAR[d.r].n})">
    <span class="c2-arte" ${url ? `style="background-image:url(${url})"` : ''}>${url ? '' : `<b>${ICO_ATR[a] || '✦'}</b>`}</span>
    ${anim ? '<span class="c2-brilho"></span><span class="c2-part"></span>' : ''}<span class="c2-mold"></span><span class="c2-gema"></span></span>`;
}
const descAtr = at => Object.keys(at).map(k => `${ATRIB_NOMES[k]} +${(at[k] * 100).toFixed(k === 'crit' || k === 'roubo' ? 1 : 1)}%`).join(' · ');
function tempoRestante(fim){ const ms = Math.max(0, fim - agoraConfiavel()), d = Math.floor(ms / DIA_MS), h = Math.floor(ms % DIA_MS / 3600e3); return d ? `${d}d ${h}h` : `${h}h ${Math.floor(ms % 3600e3 / 60e3)}min`; }
/* v0.12.3: só os saldos que importam na aba aberta (bilhetes para invocar, pontos na loja) — menos ruído */
function saldosOraculo(aba = oraculoAba){
  S.pontos = S.pontos || {personagem:0, carta:0};
  if (aba === 'historico') return '';
  const pts = `<span title="Pontos de invocação de personagens">✦ ${fmt(S.pontos.personagem)} <small>pts personagens</small></span><span title="Pontos de invocação de cartas">✧ ${fmt(S.pontos.carta)} <small>pts cartas</small></span>`;
  const bil = `<span title="Bilhetes de personagem">🎟 ${fmt(S.inv.bilhetePers || 0)}</span><span title="Bilhetes de carta">🃏 ${fmt(S.inv.bilheteCarta || 0)}</span>`;
  return `<div class="or-saldos">${aba === 'loja' ? pts : bil}<span title="Diamantes">💎 ${fmt(S.gems)}</span></div>`;
}
function render_gacha(){
  const abas = [['invocar', 'Invocar'], ['loja', 'Loja de pontos'], ['historico', 'Histórico']];
  let corpo = oraculoAba === 'invocar' ? htmlInvocar() : oraculoAba === 'loja' ? htmlLoja() : htmlHistorico();
  $('b-gacha').innerHTML = `<div class="tabs">${abas.map(([k, n]) => `<button class="${oraculoAba === k ? 'on' : ''}" onclick="oraculoAba='${k}';render_gacha()">${n}</button>`).join('')}</div>${saldosOraculo()}${corpo}`;
}
function htmlInvocar(){
  const bs = bannersAtivos(); if (!bs.some(b => b.id === bannerSel)) bannerSel = bs[0].id;
  const b = bs.find(x => x.id === bannerSel), P = pityCfg(b), st = estadoPity(b.familia), rs = taxasBanner(b), tot = rs.reduce((a, x) => a + x.w, 0);
  const sup = ofereceSuperior(b), c1 = custoInvocacao(b, 1), c10 = custoInvocacao(b, 10), tk = S.inv[bilheteDe(b)] || 0, tkIco = b.tipo === 'carta' ? '🃏' : '🎟';
  const pend = bannerPendencia(b), trava = pend || summoning ? 'disabled' : '';
  const lista = bs.map(x => { const px = bannerPendencia(x); return `<button class="or-ban ${x.id === bannerSel ? 'on' : ''} ${x.sazonal ? 'saz' : ''} ${px ? 'breve' : ''}" onclick="bannerSel='${x.id}';render_gacha()"><b>${x.n}</b>
    <small>${x.tipo === 'carta' ? 'Cartas · permanente' : x.sazonal ? 'Sazonal · termina em ' + tempoRestante(x.fim) : 'Permanente' + (x.elemento ? ' · ' + ELEM[x.elemento].n : '')}</small>
    ${px ? '<span class="or-free or-breve">Em breve</span>' : !estadoDiaBanner(x.id).gratis ? '<span class="or-free">Grátis hoje</span>' : ''}</button>`; }).join('');
  const dest = b.sazonal ? `<div class="or-dest">${b.destaque.map(cid => `<div class="or-d"><div class="or-port">${heroSVG(C(cid))}</div><b>${C(cid).n}</b>${rbadge(C(cid).r)}</div>`).join('')}</div>` : '';
  const pool = b.tipo === 'carta' ? `<div class="or-pool">${ECO.cartas.raridades.map(r => `<span style="color:${RAR[r].hex}">${RAR[r].n}: ${CARTAS.filter(c => c.r === r).length}</span>`).join(' · ')}</div>`
    : `<div class="or-pool"><small>Personagens disponíveis (${poolBanner(b).length}):</small> ${poolBanner(b).map(id => `<span style="color:${RAR[C(id).r].hex}">${C(id).n}</span>`).join(', ')}</div>`;
  /* v0.12.3: o altar e os botões vêm primeiro; lista de personagens, taxas e garantias ficam recolhidas em "Detalhes" */
  const prox = P.lendario ? `Lendário garantido em <b>${Math.max(0, P.lendario - st.lend)}</b>` : `Múltipla ×10: 1 <b>${RAR[P.multiplaMinimo].n}</b>+ garantido`;
  return `<div class="or-wrap"><div class="or-lista">${lista}</div><div class="or-det">
    <div class="or-topo"><h3 class="serif">${b.n}</h3><span class="or-prox">${prox}</span></div>
    ${dest}
    ${pend ? `<div class="note or-pend">🔒 <b>Em breve.</b> Este banner abre quando o catálogo puder cumprir as garantias: ${pend}.</div>` : ''}
    <div class="altar" id="altar"><div class="ray"></div><div class="orb"></div><div class="tripod"></div></div>
    <div class="row or-bts">
      <button class="btn gold" onclick="summon(1)" ${c1.bilhetes > tk || trava ? 'disabled' : ''}>${c1.gratis ? 'Grátis ×1' : `×1 · ${c1.bilhetes} ${tkIco}`}</button>
      <button class="btn gold" onclick="summon(10)" ${c10.bilhetes > tk || trava ? 'disabled' : ''}>×10 · ${c10.bilhetes} ${tkIco}${c10.desconto ? ' <small>(1ª do dia)</small>' : ''}</button>
      <button class="btn" onclick="comprarBilhetesUI('${b.tipo === 'carta' ? 'carta' : 'personagem'}', 10)">+10 ${tkIco} · ${fmt(ECO.invocacao.bilheteEmDiamantes[b.tipo === 'carta' ? 'carta' : 'personagem'] * 10)} 💎</button></div>
    <div class="results" id="gres"></div>
    <details class="or-info"><summary>Detalhes, taxas e garantias</summary>
      ${b.sazonal ? `<div class="note">Rotação a cada ${ECO.banners.duracaoSazonal} dias. Termina em <b>${tempoRestante(b.fim)}</b>. Estreias entram no permanente após dois banners sazonais (exceto a categoria superior).</div>` : ''}
      ${pool}
      <div class="or-taxas"><b>Taxas (provisórias):</b> ${rs.filter(x => x.w).map(x => `<span style="color:${RAR[x.r].hex}">${RAR[x.r].n} ${(x.w / tot * 100).toFixed(x.w / tot < .02 ? 1 : 0)}%</span>`).join(' · ')}</div>
      <div class="or-gar"><div>Múltipla ×10: ao menos 1 ${b.tipo === 'carta' ? 'carta' : 'personagem completo'} <b>${RAR[P.multiplaMinimo].n}</b> ou superior</div>
        ${P.lendario ? `<div>Lendário garantido em <b>${Math.max(0, P.lendario - st.lend)}</b> invocação(ões) <small>(${st.lend}/${P.lendario})</small></div>` : ''}
        ${sup ? `<div>${RAR[P.raridadeSuperior].n} garantido em <b>${Math.max(0, P.superior - st.sup)}</b> <small>(${st.sup}/${P.superior}, contador independente)</small></div>` : ''}
        <small>Contadores da família "${b.familia}"${b.sazonal ? ' — preservados entre banners sazonais' : ''}.</small></div>
      <small class="note">A invocação grátis tem as mesmas taxas, gera pontos e conta para as garantias. Benefícios renovam a cada dia (00:00 UTC, provisório) e não acumulam.</small>
    </details></div></div>`;
}
/* a revelação fica guardada com o banner de origem: trocar de aba/banner durante a animação
   não perde o resultado nem trava as próximas invocações (antes o summoning ficava preso) */
let ultimaRevelacao = null;
function summon(n){
  if (summoning) return; const banner = bannerSel, r = invocar(banner, n, novaTx());
  if (!r.ok){ toast(r.msg); return; }
  summoning = true; ultimaRevelacao = {banner, res:r.res, vista:false}; renderHud(); render_gacha();
  const a = $('altar'); if (a) a.classList.add('spin');
  som('invocar');
  setTimeout(() => { summoning = false; if (r.res.some(x => ['lendario', 'mitico', 'primevo'].includes(x.r))) som('raro'); mostrarRevelacao(); }, 900);
}
function mostrarRevelacao(){
  const rv = ultimaRevelacao; if (!rv || rv.vista) return; rv.vista = true;
  const aberto = $('s-gacha').classList.contains('on');
  if (aberto) render_gacha();   /* religa os botões (summoning já é false) */
  if (aberto && oraculoAba === 'invocar' && bannerSel === rv.banner && $('gres')) $('gres').innerHTML = htmlRevelacao(rv.res);
  else toast(`Invocação concluída: ${rv.res.length} resultado(s). Veja em Histórico.`);
}
function htmlRevelacao(res){
  return res.map((x, i) => { const carta = !!CARTA(x.id), nm = carta ? CARTA(x.id).n : C(x.id).n, hx = RAR[x.r].hex;
      return `<div class="card ${x.r === 'mitico' ? 'mitico' : ''}" style="--rc:${hx};animation-delay:${i * .08}s;${['lendario', 'mitico', 'primevo'].includes(x.r) ? 'box-shadow:0 0 24px ' + hx : ''}">
        <div class="portrait">${carta ? cartaSVG(x.id) : heroSVG(C(x.id))}</div><div class="nm">${nm}</div><div class="meta">${rbadge(x.r)}</div>
        <div class="meta">${x.entrega === 'novo' ? '<b style="color:var(--ok)">NOVO!</b>' : x.entrega === 'copia' ? 'Cópia +1 (estrelas)' : 'Carta'}${x.garantia ? ' · <b style="color:var(--gold-2)">garantia</b>' : ''}</div></div>`; }).join('');
}
function comprarBilhetesUI(tipo, q){ const r = comprarBilhetes(tipo, q, novaTx()); toast(r.ok ? `+${q} bilhetes` : r.msg); renderHud(); render_gacha(); }
function htmlLoja(){
  S.pontos = S.pontos || {personagem:0, carta:0};
  const sub = `<div class="tabs"><button class="${lojaAba === 'cartas' ? 'on' : ''}" onclick="lojaAba='cartas';render_gacha()">Cartas (✧ ${fmt(S.pontos.carta)})</button><button class="${lojaAba === 'personagens' ? 'on' : ''}" onclick="lojaAba='personagens';render_gacha()">Personagens (✦ ${fmt(S.pontos.personagem)})</button></div>`;
  if (lojaAba === 'cartas') return sub + `<p class="note">Pontos de cartas vêm de cada invocação de cartas (1 por resultado, inclusive grátis). Sem limite de compras: o saldo é o limite. Preços provisórios; só a ordem foi aprovada.</p>
    <div class="loja-grade">${ECO.cartas.raridades.map(r => ['aleatoria', 'escolha'].map((m, i) => { const p = ECO.lojaCartas[r][i];
      return `<div class="loja-it" style="--rc:${RAR[r].hex}"><b>Carta ${RAR[r].n} ${m === 'escolha' ? 'à escolha' : 'aleatória'}</b><small>${CARTAS.filter(c => c.r === r).length} cartas elegíveis</small>
        <button class="btn ${S.pontos.carta >= p ? 'gold' : ''}" ${S.pontos.carta < p ? 'disabled' : ''} onclick="${m === 'escolha' ? `escolherCartaLoja('${r}')` : `comprarCartaUI('${r}','aleatoria')`}">✧ ${fmt(p)}</button></div>`; }).join('')).join('')}</div>`;
  const eleg = personagensElegiveisLoja();
  return sub + `<p class="note">Pontos de personagens vêm de cada invocação de personagens. Catálogo: personagens do permanente e estreias já transferidas (a categoria superior não entra; elegibilidade pendente).</p>
    <div class="loja-grade">${itensLojaPersonagens().map(it => `<div class="loja-it" style="--rc:${it.r ? RAR[it.r].hex : 'var(--gold)'}"><b>${it.n}</b><small>${it.r ? eleg.filter(c => C(c).r === it.r).length + ' elegíveis' : eleg.length + ' personagens no catálogo'}</small>
      <button class="btn ${S.pontos.personagem >= it.preco ? 'gold' : ''}" ${S.pontos.personagem < it.preco ? 'disabled' : ''} onclick="${it.escolha ? `escolherPersLoja('${it.id}')` : `comprarPersUI('${it.id}')`}">✦ ${fmt(it.preco)}</button></div>`).join('')}</div>`;
}
function comprarCartaUI(r, modo, id){ const tx = novaTx(), x = comprarCartaLoja(r, modo, id, tx); closeModal();
  if (!x.ok){ toast(x.msg); return; } modal(`<h3>Compra concluída</h3><div class="loja-res">${cartaSVG(x.carta.id)}<b>${CARTA(x.carta.id).n}</b>${rbadge(r)}<small>${descAtr(CARTA(x.carta.id).at)}</small></div><button class="btn gold" onclick="closeModal()">Ok</button>`); render_gacha(); }
function escolherCartaLoja(r){ modal(`<h3>Escolha a carta ${RAR[r].n}</h3><div class="loja-esc">${CARTAS.filter(c => c.r === r).map(c => `<button class="loja-op" onclick="comprarCartaUI('${r}','escolha','${c.id}')">${cartaSVG(c.id)}<b>${c.n}</b><small>${descAtr(c.at)}</small></button>`).join('')}</div>
  <p class="note">Custo: ✧ ${fmt(ECO.lojaCartas[r][1])}. Cópias idênticas servem para evoluir estrelas.</p><button class="btn" onclick="closeModal()">Cancelar</button>`); }
function comprarPersUI(item, cid){ const x = comprarLojaPersonagem(item, cid, novaTx()); closeModal();
  if (!x.ok){ toast(x.msg); return; }
  const txt = x.frag ? `${x.frag} fragmentos de <b>${C(x.cid).n}</b>` : x.bau ? 'Baú de fragmentos (abra no Inventário)' : `<b>${C(x.cid).n}</b> — ${x.entrega === 'novo' ? 'novo personagem!' : 'cópia +1 para estrelas'}`;
  modal(`<h3>Compra concluída</h3><p>${txt}</p><button class="btn gold" onclick="closeModal()">Ok</button>`); renderHud(); render_gacha(); }
function escolherPersLoja(item){ const it = itensLojaPersonagens().find(x => x.id === item), eleg = personagensElegiveisLoja().filter(c => !it.r || C(c).r === it.r);
  modal(`<h3>${it.n}</h3><div class="loja-esc">${eleg.map(c => `<button class="loja-op" onclick="comprarPersUI('${item}','${c}')"><div class="or-port sm">${heroSVG(C(c), {head:true})}</div><b>${C(c).n}</b>${rbadge(C(c).r)}<small>${S.owned[c] ? `${S.owned[c].stars}★ · cópias ${S.owned[c].copias || 0}` : 'Não obtido'}</small></button>`).join('')}</div>
  <p class="note">Custo: ✦ ${fmt(it.preco)}</p><button class="btn" onclick="closeModal()">Cancelar</button>`); }
function htmlHistorico(){
  const h = (S.historicoInv || []).slice(-60).reverse();
  return h.length ? `<div class="or-hist">${h.map(x => { const carta = !!CARTA(x.id), nm = carta ? CARTA(x.id).n : C(x.id).n;
    return `<div><span style="color:${RAR[x.r].hex}">${RAR[x.r].n}</span> <b>${nm}</b> <small>${(bannersAtivos().find(b => b.id === x.b) || {n:x.b}).n} · ${new Date(x.t).toLocaleString('pt-BR')}${x.g ? ' · garantia' : ''}</small></div>`; }).join('')}</div>`
    : '<div class="note">Nenhuma invocação registrada ainda.</div>';
}
