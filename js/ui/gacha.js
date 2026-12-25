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
  return `<div class="or-saldos">${aba === 'loja' ? pts : bil}<span title="Diamantes">${GEMA} ${fmt(S.gems)}</span></div>`;
}
function render_gacha(){
  const abas = [['invocar', 'Invocar'], ['loja', 'Loja de pontos'], ['historico', 'Histórico']];
  let corpo = oraculoAba === 'invocar' ? htmlInvocar() : oraculoAba === 'loja' ? htmlLoja() : htmlHistorico();
  $('b-gacha').innerHTML = `<div class="tabs">${abas.map(([k, n]) => `<button class="${oraculoAba === k ? 'on' : ''}" onclick="oraculoAba='${k}';render_gacha()">${n}</button>`).join('')}</div>${saldosOraculo()}${corpo}`;
  if (typeof oraculoVitrineViva === 'function') oraculoVitrineViva();   /* v0.20: herói em destaque animado */
  if (typeof SOM === 'object' && SOM.efeitos && typeof ORV_SONS === 'object') SOM.efeitos.prepararChaves(ORV_SONS);   /* v0.22: sons da cena prontos antes de invocar */
}
/* v0.15 (§14): cada banner tem identidade própria — cenário pintado, cor-tema e o que ele oferece em destaque.
   Personagens: o herói em destaque grande no centro (o banner do Hades é o modelo). Cartas: um leque de cartas
   ilustradas num observatório arcano, com outra paleta e outros botões. As regras de invocação não mudaram. */
const TEMA_BANNER = {
  'perm-geral':{fundo:'templo', cor:'#e6b84f', lema:'No santuário eterno do Oráculo, todo o panteão permanente responde ao chamado.'},
  'perm-fogo':{fundo:'chama', cor:'#ff6a3a', lema:'Só os heróis do fogo respondem a esta chama.'},
  'cartas-geral':{fundo:'arcanos', cor:'#c9884a', lema:'As cartas do destino giram no observatório do Oráculo.'},
  'saz-submundo':{fundo:'submundo', cor:'#c8405a', lema:'O chamado de Hades está sempre disponível.'},
  'saz-olimpico':{fundo:'olimpo',cor:'#e8d9a8',lema:'O trovão de Zeus ecoa sobre a Acrópole.'},
  'saz-mares':{fundo:'mares', cor:'#9a3d4f', lema:'Poseidon e Thalassa emergem das profundezas.'},
  'saz-aurora':{fundo:'aurora', cor:'#ffd27a', lema:'A luz da aurora chama os campeões do sol.'},
  'saz-noite':{fundo:'noite', cor:'#bdb5a6', lema:'Na noite sem fim, a rainha da obsidiana desperta.'},
  /* v0.63: panteões de outras terras */
  'saz-norte':{fundo:'norte', cor:'#c9a86a', lema:'Sob a aurora do norte, o Pai de Todos chama os seus.'},
  'saz-nilo':{fundo:'nilo', cor:'#e8b14a', lema:'O sol do Nilo se ergue sobre o templo dourado.'},
};
const temaBanner = b => TEMA_BANNER[b.id] || (b.tipo === 'carta' ? {fundo:'arcanos', cor:'#c9884a', lema:''} : {fundo:'templo', cor:'#e6b84f', lema:''});
const fundoBanner = (b, esc = '#05070fd9') => { const u = typeof ASSETS_IMG === 'object' && ASSETS_IMG[temaBanner(b).fundo==='olimpo'?'lobby/acropole':'oraculo/' + temaBanner(b).fundo];
  return u ? `background-image:linear-gradient(180deg,#0000 30%,${esc} 100%),url(${u})` : ''; };
/* v0.25: FUNDO VIVO — vídeo em laço feito no computador com o Wan 2.2 (grátis) a partir da própria pintura do fundo:
   fogo, névoa, luz e partículas se mexem; a câmera fica parada. Mudo, só no banner aberto, um pouco mais lento que o
   original. Aparece por cima da pintura quando começa a tocar. Sem o arquivo, com "efeitos reduzidos" ou com
   movimento reduzido no sistema, fica a pintura parada. */
const OR_FUNDO_VIVO = {lista:['templo', 'submundo', 'arcanos', 'chama', 'mares', 'aurora', 'noite'], taxa:.85};
function fundoVivo(f){
  if (!OR_FUNDO_VIVO.lista.includes(f) || S.settings && S.settings.fxReduz) return '';
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return '';
  return `<video class="or-vivo" muted loop playsinline autoplay preload="auto" src="assets/oraculo/${f}-vivo.webm" onloadeddata="this.playbackRate=OR_FUNDO_VIVO.taxa" onplaying="this.parentNode.classList.add('vivo')" onerror="this.remove()"></video>`;
}
const ORD_RAR_TODAS = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico', 'primevo'];
const porRaridade = (ids, r) => [...ids].sort((a, b) => ORD_RAR_TODAS.indexOf(r(b)) - ORD_RAR_TODAS.indexOf(r(a)));
function heroisVitrine(b){ return b.destaque ? b.destaque.slice(0, 2) : porRaridade(poolBanner(b), id => C(id).r).slice(0, 3); }
function vitrineBanner(b){
  if (b.tipo === 'carta'){
    const cs = porRaridade(CARTAS.map(c => c.id), id => CARTA(id).r).slice(0, 5), ordem = [cs[3], cs[1], cs[0], cs[2], cs[4]].filter(Boolean);
    return `<div class="or-leque">${ordem.map((id, i) => `<div class="or-lc" style="--i:${i - (ordem.length - 1) / 2}">${cartaSVG(id)}</div>`).join('')}</div>`;
  }
  const ids = heroisVitrine(b);
  /* v0.20: os heróis da vitrine são o sprite pintado animado (orvHeroi); sem WebGL, o retrato de antes */
  const H = (id, cls) => typeof orvHeroi === 'function' ? orvHeroi(id, cls) : `<div class="or-h ${cls}">${heroSVG(C(id))}</div>`;
  const aura = `<div class="or-aura" style="--ec:${ELEM[C(ids[0]).el].c}"></div>`;
  if (b.destaque) return `<div class="or-herois saz">${aura}${H(ids[0], 'princ')}${ids[1] ? H(ids[1], 'seg') : ''}</div>`;
  return `<div class="or-herois">${aura}${[ids[1], ids[0], ids[2]].filter(Boolean).map(id => H(id, id === ids[0] ? 'princ' : 'lado')).join('')}</div>`;
}
function palcoBanner(b){
  const t = temaBanner(b), carta = b.tipo === 'carta', ids = carta ? [] : heroisVitrine(b), d = ids[0];
  const kicker = carta ? 'Permanente · Cartas' : b.sazonal ? 'Sazonal · Personagens' : 'Permanente · Personagens' + (b.elemento ? ' de ' + ELEM[b.elemento].n : '');
  const bio = d && typeof bioDe === 'function' && bioDe(d), est = b.sazonal && (b.estreias || []).includes(d);
  /* v0.22: o destaque do sazonal tem chance própria (ECO.banners.destaqueChance): a faixa diz isso */
  const up = b.destaque && ECO.banners.destaqueChance ? '<span class="or-up">Chance aumentada</span>' : '';
  const placa = b.destaque && d ? `<div class="or-placa">${up}<small>Em destaque${est ? ' · Estreia' : ''}</small><b class="serif">${C(d).n}</b>${bio ? `<i>${bio.t}</i>` : ''}<span>${rbadge(C(d).r)}${ids[1] ? ` <em>com ${C(ids[1]).n}</em>` : ''}</span></div>`
    : `<div class="or-placa"><b class="serif">${b.n}</b><i>${t.lema}</i></div>`;
  const ar = typeof OFX_AR === 'object' && OFX_AR[t.fundo] || '';   /* v0.24: o "ar" do banner (partículas próprias) */
  return `<div class="or-palco ${carta ? 'carta' : 'pers'} ${b.destaque ? 'saz' : ''}" id="altar" style="--tc:${t.cor}" data-ar="${ar}">
    <div class="or-fundo" style="${fundoBanner(b)}">${fundoVivo(t.fundo)}</div><div class="or-raios"><i></i><i></i><i></i></div><div class="or-luz"></div><div class="or-entrada"></div>
    ${!carta && typeof ofxRunasSVG === 'function' ? `<div class="or-chao">${ofxRunasSVG()}</div>` : ''}${vitrineBanner(b)}
    <div class="or-nevoa"></div><canvas class="or-fx" aria-hidden="true"></canvas>
    <div class="or-faixa"><small>${kicker}</small>${b.sazonal ? `<span class="or-tempo">⏳ ${tempoRestante(b.fim)}</span>` : ''}</div>${placa}<div class="or-moldura"></div></div>`;
}
function miniBanner(x){
  if (x.tipo === 'carta'){ const im = typeof ASSETS_IMG === 'object' && ASSETS_IMG['icones/carta']; return im ? `<img src="${im}" alt="">` : '🂠'; }
  return heroSVG(C(heroisVitrine(x)[0]), {head:true});
}
function htmlInvocar(){
  const bs = bannersAtivos(); if (!bs.some(b => b.id === bannerSel)) bannerSel = bs[0].id;
  const b = bs.find(x => x.id === bannerSel), P = pityCfg(b), st = estadoPity(b.familia), rs = taxasBanner(b), tot = rs.reduce((a, x) => a + x.w, 0);
  const sup = ofereceSuperior(b), c1 = custoInvocacao(b, 1), c10 = custoInvocacao(b, 10), tk = S.inv[bilheteDe(b)] || 0, tkIco = b.tipo === 'carta' ? '🃏' : '🎟';
  const pend = bannerPendencia(b), trava = pend || summoning ? 'disabled' : '';
  const lista = bs.map(x => { const px = bannerPendencia(x); return `<button class="or-ban ${x.tipo === 'carta' ? 'carta' : 'pers'} ${x.id === bannerSel ? 'on' : ''} ${x.destaque ? 'saz' : ''} ${px ? 'breve' : ''}" style="--tc:${temaBanner(x).cor};${fundoBanner(x, '#05070ff2')}" onclick="escolherBanner('${x.id}')">
    <span class="or-mini">${miniBanner(x)}</span><span class="or-bt"><b>${x.n}</b>
    <small>${x.tipo === 'carta' ? 'Cartas · permanente' : x.sazonal ? 'Sazonal · termina em ' + tempoRestante(x.fim) : 'Permanente' + (x.elemento ? ' · ' + ELEM[x.elemento].n : '')}</small>
    ${px ? '<span class="or-free or-breve">Em breve</span>' : !estadoDiaBanner(x.id).gratis ? '<span class="or-free">Grátis hoje</span>' : ''}</span></button>`; }).join('');
  const pool = b.tipo === 'carta' ? `<div class="or-pool">${ECO.cartas.raridades.map(r => `<span style="color:${RAR[r].hex}">${RAR[r].n}: ${CARTAS.filter(c => c.r === r).length}</span>`).join(' · ')}</div>`
    : `<div class="or-pool"><small>Personagens disponíveis (${poolBanner(b).length}):</small> ${poolBanner(b).map(id => `<span style="color:${RAR[C(id).r].hex}">${C(id).n}</span>`).join(', ')}</div>`;
  /* v0.12.3: o altar e os botões vêm primeiro; lista de personagens, taxas e garantias ficam recolhidas em "Detalhes" */
  const dm = miticoDestaque(b), fd = dm ? Math.max(0, P.destaqueMitico - contDestaque(b)) : 0;   /* v0.26: Mítico em destaque garantido */
  const prox = dm ? `${C(dm).n} garantido em <b>${fd}</b>` : P.lendario ? `Lendário garantido em <b>${Math.max(0, P.lendario - st.lend)}</b>` : `Múltipla ×10: 1 <b>${RAR[P.multiplaMinimo].n}</b>+ garantido`;
  /* v0.22.1: o selo da garantia vira uma barrinha (filete embaixo) e pulsa quando falta pouco */
  const pp = dm ? Math.min(1, contDestaque(b) / P.destaqueMitico) : P.lendario ? Math.min(1, Math.max(0, st.lend / P.lendario)) : 0;
  return `<div class="or-wrap"><div class="or-lista">${lista}</div><div class="or-det ${b.tipo === 'carta' ? 'carta' : 'pers'}" style="--tc:${temaBanner(b).cor}">
    <div class="or-topo"><h3 class="serif">${b.n}</h3><span class="or-prox${pp >= .8 ? ' quase' : ''}" style="--pp:${pp.toFixed(3)}">${prox}</span></div>
    ${palcoBanner(b)}
    ${pend ? `<div class="note or-pend">🔒 <b>Em breve.</b> Este banner abre quando o catálogo puder cumprir as garantias: ${pend}.</div>` : ''}
    ${htmlSelosInvocar(b, P, c1, c10, tk, tkIco, trava)}
    <div class="results" id="gres"></div>
    <details class="or-info"><summary>Detalhes, taxas e garantias</summary>
      <div class="or-compra"><button class="or-comprar" onclick="confirmarBilhetes('${b.tipo === 'carta' ? 'carta' : 'personagem'}', 10)">Comprar +10 ${tkIco} <small>${fmt(ECO.invocacao.bilheteEmDiamantes[b.tipo === 'carta' ? 'carta' : 'personagem'] * 10)} 💎</small></button></div>
      ${b.sazonal ? `<div class="note">Rotação a cada ${ECO.banners.duracaoSazonal} dias. Termina em <b>${tempoRestante(b.fim)}</b>. Estreias entram no permanente após dois banners sazonais (exceto a categoria superior).</div>` : ''}
      ${b.id==='saz-submundo'?'<p>Hades está disponível por tempo indeterminado. A garantia de Hades é exclusiva deste banner. As garantias de raridade acompanham a família sazonal.</p>':''}
      ${pool}
      <div class="or-taxas"><b>Taxas (provisórias):</b> ${rs.filter(x => x.w).map(x => `<span style="color:${RAR[x.r].hex}">${RAR[x.r].n} ${(x.w / tot * 100).toFixed(x.w / tot < .02 ? 1 : 0)}%</span>`).join(' · ')}</div>
      <div class="or-gar"><div>Múltipla ×10: ao menos 1 ${b.tipo === 'carta' ? 'carta' : 'personagem completo'} <b>${RAR[P.multiplaMinimo].n}</b> ou superior</div>
        ${P.lendario ? `<div>Lendário garantido em <b>${Math.max(0, P.lendario - st.lend)}</b> invocação(ões) <small>(${st.lend}/${P.lendario})</small></div>` : ''}
        ${dm ? `<div><b>${C(dm).n}</b> (${RAR[P.raridadeSuperior].n} em destaque) garantido em <b>${fd}</b> invocação(ões) neste banner <small>(${contDestaque(b)}/${P.destaqueMitico}; zera quando ${C(dm).n} vem)</small></div>` : ''}
        ${sup ? `<div>${RAR[P.raridadeSuperior].n} garantido em <b>${Math.max(0, P.superior - st.sup)}</b> <small>(${st.sup}/${P.superior}, contador independente)</small></div>` : ''}
        <small>Contadores da família "${b.familia}"${b.sazonal ? ' — preservados entre banners sazonais' : ''}.</small></div>
      <small class="note">A invocação grátis tem as mesmas taxas, gera pontos e conta para as garantias. Benefícios renovam a cada dia (00:00 UTC, provisório) e não acumulam.</small>
    </details></div></div>`;
}
/* v0.24: trocar de banner tem entrada (cenário chega com um clarão, o herói sobe da névoa, a placa se revela) */
function escolherBanner(id){
  const mudou = bannerSel !== id; bannerSel = id; render_gacha();
  if (mudou && typeof ofxEntradaBanner === 'function') ofxEntradaBanner($('altar'));
}
/* a revelação fica guardada com o banner de origem: trocar de aba/banner durante a animação
   não perde o resultado nem trava as próximas invocações (antes o summoning ficava preso) */
let ultimaRevelacao = null;
function summon(n){
  if (summoning) return; const banner = bannerSel, r = invocar(banner, n, novaTx());
  if (!r.ok){ toast(r.msg); return; }
  summoning = true; ultimaRevelacao = {banner, res:r.res, vista:false}; renderHud(); render_gacha();
  /* v0.20: cena da invocação (só visual). v0.22: com a cena, os sons são os dela (gravados); sem ela, os de antes */
  const cena = typeof cinematicaInvocacao === 'function' && cinematicaInvocacao(r.res, bannerPorId(banner) || {id:banner});
  const a = $('altar'); if (a) a.classList.add('spin');
  if (!cena) som('invocar');
  setTimeout(() => { summoning = false; if (!cena && r.res.some(x => ['lendario', 'mitico', 'primevo'].includes(x.r))) som('raro'); mostrarRevelacao(); }, 900);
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
        <div class="meta">${x.entrega === 'novo' ? '<b style="color:var(--ok)">NOVO!</b>' : x.entrega === 'copia' ? 'Cópia +1 (estrelas)' : x.entrega === 'maximo' ? `<b style="color:var(--gold-2)">+${x.bonus} pts</b> · estrela máxima` : 'Carta'}${x.garantia ? ' · <b style="color:var(--gold-2)">garantia</b>' : ''}</div></div>`; }).join('');
}
function comprarBilhetesUI(tipo, q){ closeModal(); const r = comprarBilhetes(tipo, q, novaTx()); toast(r.ok ? `+${q} bilhetes` : r.msg); renderHud(); render_gacha(); return r.ok; }
/* v0.23.1: os botões de invocar viram dois selos grandes (×1 e ×10). O custo fica num selo próprio, a múltipla mostra a
   garantia e o desconto do dia, e quem não tem bilhetes suficientes vê quantos faltam e pode comprá-los (com confirmação)
   em vez de tocar num botão morto. A compra avulsa de +10 fica como ação secundária, também com confirmação. */
function htmlSelosInvocar(b, P, c1, c10, tk, tkIco, trava){
  const tipo = b.tipo === 'carta' ? 'carta' : 'personagem', f1 = Math.max(0, c1.bilhetes - tk), f10 = Math.max(0, c10.bilhetes - tk);
  const acao = (n, f) => f ? `faltamBilhetes('${tipo}', ${f}, ${n}, ${tk >= c1.bilhetes && !f1 ? 1 : 0})` : `summon(${n})`;   /* v1.06: sem bilhetes, avisa antes de oferecer a troca */
  const custo = (c, f, cheio) => f ? `<span class="or-sl-c falta">Faltam ${f} ${tkIco}</span>`
    : c.gratis ? '<span class="or-sl-c">Grátis hoje</span>'
    : `<span class="or-sl-c">${c.desconto ? `<s>${cheio}</s> ` : ''}${c.bilhetes} ${tkIco}${c.desconto ? ' <small>1ª do dia</small>' : ''}</span>`;
  const olho = typeof ORV_SELO === 'string' ? `<span class="or-sl-olho">${ORV_SELO}</span>` : '';
  const destaque = c1.gratis ? 'um' : f10 ? '' : 'dez';
  return `<div class="or-bts or-selos">
      <button class="or-selo um${c1.gratis ? ' gratis' : ''}${destaque === 'um' ? ' vivo' : ''}${f1 ? ' sem' : ''}" onclick="${acao(1, f1)}" ${trava}><span class="or-sl-t">Invocar <b>×1</b></span>${custo(c1, f1)}</button>
      <button class="or-selo dez${destaque === 'dez' ? ' vivo' : ''}${f10 ? ' sem' : ''}" onclick="${acao(10, f10)}" ${trava}>${olho}<span class="or-sl-g">${RAR[P.multiplaMinimo].n}+ garantido</span><span class="or-sl-t">Invocar <b>×10</b></span>${custo(c10, f10, ECO.invocacao.custoMultipla)}</button>
    </div>`;
}
/* compra de bilhetes com confirmação (preço e saldo antes e depois); com n, invoca logo em seguida */
function confirmarBilhetes(tipo, q, n, doAviso){
  const preco = ECO.invocacao.bilheteEmDiamantes[tipo] * q, ok = S.gems >= preco, ico = tipo === 'carta' ? '🃏' : '🎟';
  modal(`<h3>${doAviso ? 'Trocar diamantes por bilhetes' : n ? `Faltam ${q} ${ico}` : 'Comprar bilhetes'}</h3>
    <p>${n ? `Para <b>Invocar ×${n}</b> ${q === 1 ? 'falta 1 bilhete' : `faltam ${q} bilhetes`}. ` : ''}Trocar <b>${fmt(preco)} 💎</b> por <b>${q} ${ico}</b>?</p>
    <p class="note">Diamantes: 💎 ${fmt(S.gems)} → <b>💎 ${fmt(Math.max(0, S.gems - preco))}</b>.${ok ? '' : ` Faltam 💎 ${fmt(preco - S.gems)}.`}</p>
    <div class="row" style="justify-content:center"><button class="btn gold" ${ok ? '' : 'disabled'} onclick="${n ? `comprarEInvocar('${tipo}', ${q}, ${n})` : `comprarBilhetesUI('${tipo}', ${q})`}">${n ? 'Comprar e invocar' : 'Confirmar'}</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`);
}
function comprarEInvocar(tipo, q, n){
  const b = bannerPorId(bannerSel, agoraConfiavel());
  if (summoning || !b || b.tipo !== tipo || bannerPendencia(b) || ![1,10].includes(n) ||
      custoInvocacao(b, n).bilhetes - (S.inv[bilheteDe(b)] || 0) !== q){
    closeModal(); render_gacha(); toast('Oferta atualizada. Confira os bilhetes antes de confirmar.'); return;
  }
  if (comprarBilhetesUI(tipo, q)) summon(n);
}
/* v0.15 (§14): toda compra com pontos pede confirmação, mostrando o preço e o saldo antes e depois */
function confirmarLoja(tipo, a, b, c){
  S.pontos = S.pontos || {personagem:0, carta:0};
  let nome, preco, saldo, sim, exec;
  if (tipo === 'carta'){ preco = ECO.lojaCartas[a][b === 'escolha' ? 1 : 0]; saldo = S.pontos.carta; sim = '✧';
    nome = b === 'escolha' ? `<b>${CARTA(c).n}</b> (${RAR[a].n})` : `uma carta <b>${RAR[a].n}</b> aleatória`; exec = `comprarCartaUI('${a}','${b}'${c ? `,'${c}'` : ''})`; }
  else { const it = itensLojaPersonagens().find(x => x.id === a); preco = it.preco; saldo = S.pontos.personagem; sim = '✦';
    nome = b ? `${it.n}: <b>${C(b).n}</b>` : `<b>${it.n}</b>`; exec = `comprarPersUI('${a}'${b ? `,'${b}'` : ''})`; }
  const ok = saldo >= preco;
  modal(`<h3>Confirmar compra</h3>${tipo==='pers' && b && C(b)?`<div class="loja-res"><div class="or-port sm">${heroSVG(C(b),{head:true})}</div>${rbadge(C(b).r)}<small>${S.owned[b]?'Cópia +1 para estrelas':'Novo herói'}</small></div>`:''}<p>Trocar <b>${sim} ${fmt(preco)}</b> por ${nome}?</p>
    <p class="note">Saldo de ${tipo === 'carta' ? 'pontos de cartas' : 'pontos de personagens'}: ${sim} ${fmt(saldo)} → <b>${sim} ${fmt(Math.max(0, saldo - preco))}</b>.${ok ? '' : ` Faltam ${sim} ${fmt(preco - saldo)}.`} Pontos de cartas e de personagens são moedas separadas.</p>
    <div class="row" style="justify-content:center"><button class="btn gold" ${ok ? '' : 'disabled'} onclick="${exec}">Confirmar</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`);
}
const faltaPontos = (tem, preco) => tem >= preco ? '' : `<small class="loja-falta">faltam ${fmt(preco - tem)}</small>`;
const molduraLoja = (r, sim) => `<span class="carta-svg carta2 r-${r} loja-mold" style="--rc:${RAR[r].hex}" aria-hidden="true"><span class="c2-arte"><b>${sim}</b></span><span class="c2-mold"></span><span class="c2-gema"></span></span>`;
function htmlLoja(){
  S.pontos = S.pontos || {personagem:0, carta:0};
  const sub = `<div class="tabs"><button class="${lojaAba === 'cartas' ? 'on' : ''}" onclick="lojaAba='cartas';render_gacha()">Cartas (✧ ${fmt(S.pontos.carta)})</button><button class="${lojaAba === 'personagens' ? 'on' : ''}" onclick="lojaAba='personagens';render_gacha()">Personagens (✦ ${fmt(S.pontos.personagem)})</button></div>`;
  if (lojaAba === 'cartas') return sub + `<p class="note">Pontos de cartas vêm de cada invocação de cartas (1 por resultado, inclusive grátis). Sem limite de compras: o saldo é o limite. Preços provisórios; só a ordem foi aprovada.</p>
    <div class="loja-grade">${ECO.cartas.raridades.map(r => ['aleatoria', 'escolha'].map((m, i) => { const p = ECO.lojaCartas[r][i];
      return `<div class="loja-it" style="--rc:${RAR[r].hex}">${molduraLoja(r, m === 'escolha' ? '★' : '?')}<b>Carta ${RAR[r].n} ${m === 'escolha' ? 'à escolha' : 'aleatória'}</b><small>${CARTAS.filter(c => c.r === r).length} cartas elegíveis${m === 'escolha' ? ' · você escolhe' : ' · sorteada'}</small>
        <button class="btn ${S.pontos.carta >= p ? 'gold' : ''}" ${S.pontos.carta < p ? 'disabled' : ''} onclick="${m === 'escolha' ? `escolherCartaLoja('${r}')` : `confirmarLoja('carta','${r}','aleatoria')`}">✧ ${fmt(p)}</button>${faltaPontos(S.pontos.carta, p)}</div>`; }).join('')).join('')}</div>`;
  const eleg = personagensElegiveisLoja();
  return sub + `<p class="note">Pontos de personagens vêm de cada invocação de personagens. A escolha Mítica tem catálogo próprio. Se já possui o herói, recebe uma cópia para evoluir estrelas.</p>
    <div class="loja-grade">${itensLojaPersonagens().map(it => `<div class="loja-it" style="--rc:${it.r ? RAR[it.r].hex : 'var(--gold)'}"><b>${it.n}</b><small>${it.r ? catalogoItemLoja(it).length + ' elegíveis' : eleg.length + ' personagens no catálogo'}</small>
      <button class="btn ${S.pontos.personagem >= it.preco ? 'gold' : ''}" ${S.pontos.personagem < it.preco ? 'disabled' : ''} onclick="${it.escolha ? `escolherPersLoja('${it.id}')` : `confirmarLoja('pers','${it.id}')`}">✦ ${fmt(it.preco)}</button>${faltaPontos(S.pontos.personagem, it.preco)}</div>`).join('')}</div>`;
}
function comprarCartaUI(r, modo, id){ const tx = novaTx(), x = comprarCartaLoja(r, modo, id, tx); closeModal();
  if (!x.ok){ toast(x.msg); return; } modal(`<h3>Compra concluída</h3><div class="loja-res">${cartaSVG(x.carta.id)}<b>${CARTA(x.carta.id).n}</b>${rbadge(r)}<small>${descAtr(CARTA(x.carta.id).at)}</small></div><button class="btn gold" onclick="closeModal()">Ok</button>`); render_gacha(); }
function escolherCartaLoja(r){ modal(`<h3>Escolha a carta ${RAR[r].n}</h3><div class="loja-esc">${CARTAS.filter(c => c.r === r).map(c => `<button class="loja-op" onclick="confirmarLoja('carta','${r}','escolha','${c.id}')">${cartaSVG(c.id)}<b>${c.n}</b><small>${descAtr(c.at)}</small></button>`).join('')}</div>
  <p class="note">Custo: ✧ ${fmt(ECO.lojaCartas[r][1])}. Cópias idênticas servem para evoluir estrelas.</p><button class="btn" onclick="closeModal()">Cancelar</button>`); }
function comprarPersUI(item, cid){ const x = comprarLojaPersonagem(item, cid, novaTx()); closeModal();
  if (!x.ok){ toast(x.msg); return; }
  const txt = x.frag ? `${x.frag} fragmentos de <b>${C(x.cid).n}</b>` : x.bau ? 'Baú de fragmentos (abra no Inventário)' : `<b>${C(x.cid).n}</b> — ${x.entrega === 'novo' ? 'novo personagem!' : 'cópia +1 para estrelas'}`;
  modal(`<h3>Compra concluída</h3><p>${txt}</p><button class="btn gold" onclick="closeModal()">Ok</button>`); renderHud(); render_gacha(); }
function escolherPersLoja(item){ const it = itensLojaPersonagens().find(x => x.id === item), eleg = catalogoItemLoja(it);
  modal(`<h3>${it.n}</h3><div class="loja-esc">${eleg.map(c => `<button class="loja-op" onclick="confirmarLoja('pers','${item}','${c}')"><div class="or-port sm">${heroSVG(C(c), {head:true})}</div><b>${C(c).n}</b>${rbadge(C(c).r)}<small>${S.owned[c] ? `${S.owned[c].stars}★ · cópias ${S.owned[c].copias || 0}` : 'Não obtido'}</small></button>`).join('')}</div>
  <p class="note">Custo: ✦ ${fmt(it.preco)}</p><button class="btn" onclick="closeModal()">Cancelar</button>`); }
function htmlHistorico(){
  const h = (S.historicoInv || []).slice(-60).reverse();
  return h.length ? `<div class="or-hist">${h.map(x => { const carta = !!CARTA(x.id), nm = carta ? CARTA(x.id).n : C(x.id).n;
    return `<div><span style="color:${RAR[x.r].hex}">${RAR[x.r].n}</span> <b>${nm}</b> <small>${(bannersAtivos().find(b => b.id === x.b) || {n:x.b}).n} · ${new Date(x.t).toLocaleString('pt-BR')}${x.g ? ' · garantia' : ''}</small></div>`; }).join('')}</div>`
    : '<div class="note">Nenhuma invocação registrada ainda.</div>';
}
/* v1.06: faltam bilhetes → aviso curto. Nada é trocado sem a segunda confirmação (confirmarBilhetes mostra preço e saldo).
   Com bilhetes para ×1, oferece invocar só um (pesquisa Arknights/Reverse: 1999). */
/* v1.36: a bolinha do Oráculo (diamantes guardados) leva direto à troca "Trocar diamantes por bilhetes" com o que falta para o ×10 */
function abrirOraculoPeloAviso(){
  const aviso = !!($('dotOra') && $('dotOra').classList.contains('on'));
  openScreen('gacha'); if (!aviso) return;
  const b = bannerPorId(bannerSel, agoraConfiavel()); if (!b || bannerPendencia(b)) return;
  const falta = custoInvocacao(b, 10).bilhetes - (S.inv[bilheteDe(b)] || 0);
  if (falta > 0) confirmarBilhetes(b.tipo === 'carta' ? 'carta' : 'personagem', falta, 10, true);
}
function faltamBilhetes(tipo, f, n, podeUm){
  const ico = tipo === 'carta' ? '🃏' : '🎟';
  modal(`<h3>Faltam ${f} ${ico}</h3>
    <p>Para <b>Invocar ×${n}</b> ${f === 1 ? 'falta 1 bilhete' : `faltam ${f} bilhetes`}.</p>
    <div class="row" style="justify-content:center;flex-wrap:wrap">
      ${podeUm && n > 1 ? `<button class="btn gold" onclick="closeModal(); summon(1)">Invocar ×1</button>` : ''}
      <button class="btn${podeUm && n > 1 ? '' : ' gold'}" onclick="confirmarBilhetes('${tipo}', ${f}, ${n})">Obter bilhetes ›</button>
      <button class="btn" onclick="closeModal()">Cancelar</button></div>`);
}
