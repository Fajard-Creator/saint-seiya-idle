/* ---------------- TELAS v0.9: estrelas, cartas, fragmentos e Provação de Equipe ---------------- */
let detAba = 'equip', cartaSlotSel = 0, cartaSel = null;
const estrelasHTML = (n, max = ECO.estrelas.teto) => `<span class="estrelas">${Array.from({length:max}, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
/* v0.15 (§06): abas em dois grupos — o que o herói VESTE (equipamentos, cartas, armadura) e o que ele É (habilidades,
   estrelas, biografia). A barra fica presa no topo ao rolar no celular. */
function abasDetalhe(cid){
  const veste = [['equip', 'Equipamentos', 'equipamentos', '⚔'], ['cartas', 'Cartas', 'cartas', '🂠']];
  if (temArmaduraExclusiva(cid)) veste.push(['armadura', 'Armadura', 'armadura', '🛡']);   /* v0.10 piloto Hades; v0.15: todo o elenco */
  const e = [['habilidades', 'Habilidades', null, '✦'], ['estrelas', 'Estrelas', null, '★']];
  if (typeof bioMais === 'function' && bioMais(cid)) e.push(['bio', 'Biografia', null, '📜']);
  const bt = ([k, n, sis, ic]) => { const lib = !sis || sistemaLiberado(cid, sis), d = sis && sistema(sis);
    return `<button class="${detAba === k ? 'on' : ''} ${lib ? '' : 'bloq'}" data-aba="${k}" onclick="detAba='${k}';detAbaPedida=null;render_detalhe()" title="${lib ? '' : 'Requer ' + reqTexto(d.req)}"><i>${lib ? ic : '🔒'}</i>${n}</button>`; };
  return `<div class="tabs det-abas"><div class="det-grupo">${veste.map(bt).join('')}</div><div class="det-grupo">${e.map(bt).join('')}</div></div>`;
}
/* ----- aba Biografia: origem, em batalha, vínculos e a armadura exclusiva (textos provisórios) ----- */
function htmlAbaBiografia(cid){
  const c = C(cid), b = bioDe(cid), m = bioMais(cid), A = typeof ARMADURA_EXCLUSIVA === 'object' && ARMADURA_EXCLUSIVA.personagens[cid];
  if (!m) return `<div class="d-col">${b ? b.txt : c.lore || ''}</div>`;
  return `<div class="d-col bio-col" style="--ac:${A && A.cor || ELEM[c.el].c}">
    <small class="kicker">Biografia</small><h3 class="serif">${b ? b.t : c.title || c.n}</h3>${b ? `<p class="bio-resumo">${b.txt}</p>` : ''}
    <div class="bio-secs">
      <section><h4>Origem</h4><p>${m.origem}</p></section>
      <section><h4>Em batalha</h4><p>${m.batalha}</p><div class="bio-fichas"><span>${CLASSES[c.cls]}</span><span style="border-color:${ELEM[c.el].c}88;color:${ELEM[c.el].c}">${ELEM[c.el].n}</span><span>Linha ${ROW_NAME[CLASS_ROW[c.cls]]}</span><span>Especial: ${heroSkill(cid)}</span></div></section>
      <section><h4>Vínculos</h4><p>${m.lacos}</p></section>
      ${A ? `<section class="bio-arm"><h4>Armadura exclusiva</h4><b class="serif">${A.n}</b><p>${A.d}</p><button class="btn sm" onclick="detAba='armadura';detAbaPedida=null;render_detalhe()">🛡 Ver a armadura</button></section>` : ''}
    </div><div class="note">Textos originais e provisórios, aguardando a aprovação da identidade narrativa.</div></div>`;
}
/* ----- aba Cartas: cinco espaços, requisitos, seleção, comparação e equipar/desequipar ----- */
function htmlAbaCartas(cid){
  const o = garantirPersonagem(S.owned[cid]);
  if (!sistemaLiberado(cid, 'cartas')) return `<div class="d-col"><b class="serif">Cartas</b><div class="note">Sistema bloqueado. Requer <b>${reqTexto(sistema('cartas').req)}</b> (requisito provisório).</div></div>`;
  const slots = ECO.cartas.slots.map((rq, i) => { const lib = slotCartaLiberado(cid, i), uid = o.cartas[i], k = uid && cartaPorUid(uid);
    return `<button class="cslot ${lib ? '' : 'bloq'} ${cartaSlotSel === i ? 'sel' : ''}" ${lib ? `onclick="cartaSlotSel=${i};cartaSel=null;render_detalhe()"` : 'disabled'}>
      ${!lib ? `<span class="cs-lock">🔒</span><small>${reqTexto(rq)}</small>` : k ? `${cartaSVG(k.id)}<small>${CARTA(k.id).n}</small><span class="cs-lv">Nv${k.lvl} ${'★'.repeat(k.stars)}</span>` : `<span class="cs-add">+</span><small>Espaço ${i + 1}</small>`}</button>`; }).join('');
  const atual = o.cartas[cartaSlotSel] && cartaPorUid(o.cartas[cartaSlotSel]), cand = cartaSel && cartaPorUid(cartaSel);
  const linha = (k, tit) => k ? `<div class="cmp-col"><small>${tit}</small>${cartaSVG(k.id)}<b style="color:${RAR[CARTA(k.id).r].hex}">${CARTA(k.id).n}</b><span>Nv ${k.lvl}/${tetoNivelCarta(k)} · ${estrelasHTML(k.stars)}</span><small>${descAtr(atributosCarta(k))}</small>${CARTA(k.id).efeito ? `<small class="cmp-ef">${CARTA(k.id).efeito}</small>` : ''}</div>` : `<div class="cmp-col vazio"><small>${tit}</small>—</div>`;
  const livres = (S.cartas || []).slice().sort((a, b) => ECO.cartas.raridades.indexOf(CARTA(b.id).r) - ECO.cartas.raridades.indexOf(CARTA(a.id).r) || b.lvl - a.lvl);
  const lista = livres.map(k => { const em = cartaEquipadaEm(k.uid);
    return `<button class="citem ${cartaSel === k.uid ? 'sel' : ''} ${em && em !== cid ? 'usada' : ''}" style="--rc:${RAR[CARTA(k.id).r].hex}" onclick="cartaSel='${k.uid}';render_detalhe()">${cartaSVG(k.id)}<span>${CARTA(k.id).n}</span><small>Nv${k.lvl} ${'★'.repeat(k.stars)}${em ? ' · ' + (em === cid ? 'equipada' : C(em).n) : ''}</small></button>`; }).join('');
  const emOutro = cand && cartaEquipadaEm(cand.uid) && cartaEquipadaEm(cand.uid) !== cid;
  return `<div class="d-col"><div class="row" style="justify-content:space-between"><b class="serif">Cartas</b><small style="color:var(--txt-dim)">Universais: qualquer carta em qualquer personagem</small></div>
      <div class="cslots">${slots}</div>
      <div class="cmp">${linha(atual, 'No espaço ' + (cartaSlotSel + 1))}${linha(cand, 'Selecionada')}</div>
      <div class="row">${cand ? (emOutro ? `<span class="note">Equipada em ${C(cartaEquipadaEm(cand.uid)).n}: desequipe lá antes.</span>` : `<button class="btn gold" onclick="equiparCartaUI('${cid}')">Equipar no espaço ${cartaSlotSel + 1}</button>`) : ''}
        ${atual ? `<button class="btn" onclick="desequiparCarta('${cid}',${cartaSlotSel});render_detalhe()">Desequipar</button>` : ''}
        ${cand ? botoesEvolucaoCarta(cand, 'render_detalhe()') : ''}</div>
      <div class="note">Requisitos dos espaços são provisórios (2–5 vêm da referência discutida; ainda serão ajustados à curva de níveis). Atributos e efeitos das cartas são provisórios.</div></div>
    <div class="d-col"><div class="row" style="justify-content:space-between"><b class="serif">Suas cartas</b><small style="color:var(--txt-dim)">${(S.cartas || []).length} cartas</small></div>
      <div class="citems">${lista || '<div class="note">Nenhuma carta. Obtenha na Provação de Equipe, no Oráculo de cartas ou na loja de pontos.</div>'}</div></div>`;
}
function botoesEvolucaoCarta(k, refaz){
  const custo = ECO.cartas.custoNivel(k.lvl, CARTA(k.id).r), maxN = k.lvl >= tetoNivelCarta(k), ve = checarEstrelaCarta(k.uid);
  return `<button class="btn" ${maxN || S.gold < custo ? 'disabled' : ''} onclick="subirNivelCarta('${k.uid}');renderHud();${refaz}">${maxN ? 'Nível máximo' : `Subir nível · ${fmt(custo)} 🪙`}</button>
    ${maxN ? '' : `<button class="btn" onclick="{const r = usarSeloArcano('${k.uid}'); if (!r.ok){ if (!(S.inv.selo > 0)) ondeObter('selo', 'equipe'); else toast(r.msg); } else toast('Carta Nv ' + cartaPorUid('${k.uid}').lvl);} ${refaz}" title="Sobe 1 nível sem dracmas">${iconeMaterial('selo')} Selo (${S.inv.selo || 0})</button>`}
    <button class="btn" ${ve.ok ? '' : 'disabled'} title="${ve.msg || ''}" onclick="evoluirCartaUI('${k.uid}', () => ${refaz})">${ve.max ? 'Estrela máxima' : `Evoluir ★ (${ve.need} cópia${ve.need > 1 ? 's' : ''} idêntica${ve.need > 1 ? 's' : ''})`}</button>`;
}
/* se a evolução for consumir cópias já aprimoradas, pede confirmação mostrando o que será perdido */
let _evoluirCartaPend = null;
function evoluirCartaUI(uid, refaz, confirmado){
  const v = checarEstrelaCarta(uid); if (!v.ok){ toast(v.msg); return; }
  if (v.investidas && !confirmado){
    _evoluirCartaPend = refaz;
    const lista = v.consumir.map(cartaPorUid).map(x => `<li>${CARTA(x.id).n} · Nv ${x.lvl} · ${'★'.repeat(x.stars)}${x.lvl > 1 || x.stars > 1 ? ' <b style="color:var(--gold-2)">(aprimorada)</b>' : ''}</li>`).join('');
    modal(`<h3>Consumir cartas aprimoradas?</h3><p>Esta evolução usa ${v.need} cópia(s), e ${v.investidas} delas já recebeu nível ou estrela. Esse investimento será perdido.</p><ul style="text-align:left">${lista}</ul>
      <div class="row"><button class="btn red" onclick="closeModal();evoluirCartaUI('${uid}', _evoluirCartaPend, true)">Evoluir mesmo assim</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`);
    return;
  }
  if (evoluirEstrelaCarta(uid, !!confirmado)) toast('Carta evoluída ★'); if (refaz) refaz();
}
function equiparCartaUI(cid){ const r = equiparCarta(cid, cartaSlotSel, cartaSel); if (!r.ok) toast(r.msg); else { cartaSel = null; toast('Carta equipada'); } render_detalhe(); }
/* ----- aba Estrelas: cópias, evolução, desbloqueios e fragmentos ----- */
function htmlAbaEstrelas(cid){
  const o = garantirPersonagem(S.owned[cid]), c = C(cid), v = checarEstrela(cid), bc = ECO.estrelas.bonusClasse[c.cls];
  const need = fragNecessarios(cid), q = fragDisponiveis(cid);
  const desb = ECO.desbloqueios.filter(d => !d.oculto || reqOk(d.req, o)).map(d => { const ok = reqOk(d.req, o);
    return `<div class="desb ${ok && !d.emBreve ? 'ok' : ''}">${ok && !d.emBreve ? '✔' : d.emBreve && ok ? '…' : '🔒'} <b>${d.n}</b><small>${d.emBreve ? 'Em desenvolvimento' : ok ? 'Liberado' : 'Requer ' + reqTexto(d.req)}</small></div>`; }).join('');
  return `<div class="d-col"><b class="serif">Estrelas</b>
      <div class="est-grande">${estrelasHTML(o.stars)}</div>
      <div class="est-info">Cópias idênticas guardadas: <b>${o.copias}</b>${v.max ? '' : ` · próxima estrela exige <b>${copiasParaProxima(o)}</b>`}</div>
      <button class="btn gold" ${v.ok ? '' : 'disabled'} onclick="evoluirEstrelaUI('${cid}')">${v.max ? 'Estrela máxima (6★)' : v.ok ? `Evoluir para ${o.stars + 1}★` : v.msg}</button>
      <div class="note">Ganho por estrela (${CLASSES[c.cls]}, provisório): ${Object.keys(bc).map(k => `${ATRIB_NOMES[k]} +${(bc[k] * 100).toFixed(1)}%`).join(' · ')} · especial +${ECO.estrelas.habilidadePorEstrela * 100}%.
        Tabela [v0.9]: 1★ na obtenção; 1/2/3/4/5 cópias para 2★…6★ (16 obtenções).</div>
      ${htmlHabilidade(cid)}
      <b class="serif" style="margin-top:10px">Fragmentos</b>
      <div class="frag-bar"><i style="width:${Math.min(100, q / need * 100)}%"></i><span>${q}/${need}</span></div>
      <button class="btn" ${q >= need ? '' : 'disabled'} onclick="formarUI('${cid}')">Formar cópia com fragmentos</button>
      <small style="color:var(--txt-dim)">Fontes: ${ECO.fragmentos.fontes.join(' · ')}. Quantidade necessária provisória.</small></div>
    <div class="d-col"><b class="serif">Sistemas do personagem</b><div class="desb-lista">${desb}</div>
      <div class="note">Desbloqueio gradual (níveis provisórios, ~20 níveis entre sistemas como referência). Sistemas de desbloqueio narrativo ficam ocultos até serem conquistados.</div></div>`;
}
/* v0.10: nível da habilidade especial (essência elemental, das Provações de Ascensão) */
function htmlHabilidade(cid){
  const nv = nivelHabilidade(cid), max = nv >= HABILIDADE_NIVEL.max, c = max ? null : HABILIDADE_NIVEL.custo(nv);
  return `<b class="serif" style="margin-top:10px">Habilidade especial · Nv ${nv}/${HABILIDADE_NIVEL.max}</b>
    <div class="est-info">${heroSkill(cid)} · potência +${Math.round((nv - 1) * HABILIDADE_NIVEL.porNivel * 100)}%</div>
    <button class="btn" ${max ? 'disabled' : ''} onclick="evoluirHabilidadeUI('${cid}')">${max ? 'Nível máximo' : `Evoluir · ${textoCusto(c)}`}</button>`;
}
function evoluirHabilidadeUI(cid){
  const nv = nivelHabilidade(cid), c = HABILIDADE_NIVEL.custo(nv);
  if (!custoOk(c)){ const f = faltaCusto(c); if (f === 'gold') toast('Dracmas insuficientes'); else ondeObter(f, 'ascensao'); return; }
  const r = evoluirHabilidade(cid); if (r.ok){ toast(`${heroSkill(cid)} Nv ${nivelHabilidade(cid)}`); renderHud(); } render_detalhe();
}
/* v0.10: aba da armadura exclusiva — seis peças, materiais universais dos Templos da Forja */
/* v0.15: vitrine da armadura exclusiva — o herói (retrato aprovado, que já veste a armadura) no centro e as seis
   peças em volta; as forjadas acendem na cor da armadura. Aparece também bloqueada, como prévia. */
const ICONE_PECA = {elmo:['eq-elmo', '⛑'], peitoral:['eq-peitoral', '🛡'], ombreiras:['arm-ombreiras', '◭'], manoplas:['arm-manoplas', '✊'], cinturao:['arm-cinturao', '⊜'], grevas:['eq-grevas', '🥾']};
const iconePeca = id => { const [k, r] = ICONE_PECA[id] || ['', '◆'], im = typeof ASSETS_IMG === 'object' && ASSETS_IMG['icones/' + k]; return im ? `<img src="${im}" alt="">` : `<span>${r}</span>`; };
function vitrineArmadura(cid, bloq){
  const A = ARMADURA_EXCLUSIVA, d = A.personagens[cid], P = bloq ? {} : pecasArmadura(cid), n = A.pecas.filter(x => P[x.id]).length;
  const slot = x => { const p = P[x.id]; return `<button class="arm-slot ${p ? 'ok' : ''}" ${bloq ? 'disabled' : `onclick="const el=document.getElementById('armp-${x.id}');if(el)el.scrollIntoView({behavior:'smooth',block:'center'})"`}>
    <i>${iconePeca(x.id)}</i><b>${x.n}</b><small>${p ? `Nv ${p.nv}${p.desp ? ' · ' + '◆'.repeat(p.desp) : ''}` : bloq ? 'bloqueada' : 'não forjada'}</small></button>`; };
  return `<div class="arm-vit ${bloq ? 'bloq' : ''}" style="--ac:${d.cor || ELEM[C(cid).el].c}">
    <div class="arm-lado">${A.pecas.slice(0, 3).map(slot).join('')}</div>
    <div class="arm-heroi"><div class="arm-aura" style="opacity:${.25 + n / 6 * .75}"></div>${heroSVG(C(cid))}</div>
    <div class="arm-lado">${A.pecas.slice(3).map(slot).join('')}</div>
    <div class="arm-id"><b class="serif">${d.n}</b><p>${d.d || ''}</p><small>${bloq ? 'Prévia' : `${n}/6 peças forjadas`}</small></div></div>`;
}
function htmlAbaArmadura(cid){
  const A = ARMADURA_EXCLUSIVA, d = A.personagens[cid];
  if (!sistemaLiberado(cid, 'armadura')) return `<div class="d-col arm-col">${vitrineArmadura(cid, true)}<div class="note">🔒 Requer <b>${reqTexto(sistema('armadura').req)}</b> (provisório). Enquanto isso, junte materiais nos <a href="#" onclick="abrirAtividade('forja');return false">Templos da Forja</a>: eles servem para a armadura de qualquer herói.</div></div>`;
  const P = pecasArmadura(cid), b = bonusArmadura(cid);
  const acao = (pid, a, rot) => { const c = custoPeca(cid, pid, a); return c ? `<button class="btn sm ${custoOk(c) ? 'gold' : ''}" onclick="melhorarPecaUI('${cid}','${pid}','${a}')">${rot}<small>${textoCusto(c)}</small></button>` : ''; };
  const pecas = A.pecas.map(x => { const p = P[x.id];
    return `<div class="arm-peca ${p ? 'ok' : ''}" id="armp-${x.id}"><div class="arm-cab"><i class="arm-pic">${iconePeca(x.id)}</i><b>${x.n}</b><small>${Object.keys(x.at).map(k => ATRIB_NOMES[k]).join(' + ')}</small></div>
      ${p ? `<div class="arm-niv">Nv <b>${p.nv}/${nivelMaxPeca(p)}</b> · Refino <b>+${p.ref}</b> · Aprim. <b>+${p.apr}</b> · Despertar <b>${'◆'.repeat(p.desp)}${'◇'.repeat(A.despertar.max - p.desp)}</b></div>
        <div class="arm-acoes">${acao(x.id, 'nivel', 'Nível')}${acao(x.id, 'refino', 'Refinar')}${acao(x.id, 'aprim', 'Aprimorar')}${acao(x.id, 'desp', 'Despertar')}</div>`
      : `<div class="arm-acoes">${acao(x.id, 'forjar', 'Forjar')}</div>`}</div>`; }).join('');
  const tot = Object.keys(b).filter(k => b[k] > 0).map(k => `${ATRIB_NOMES[k]} +${(b[k] * 100).toFixed(1)}%`).join(' · ') || 'nenhuma peça forjada';
  return `<div class="d-col arm-col">${vitrineArmadura(cid)}<div class="row" style="justify-content:flex-end"><button class="btn sm" onclick="abrirAtividade('forja')">⚒ Templos da Forja</button></div>
      <div class="arm-grade">${pecas}</div>
      <div class="note">Bônus total: <b>${tot}</b>. Materiais universais (servem a qualquer personagem com armadura exclusiva). Valores provisórios.</div></div>
    <div class="d-col"><b class="serif">Materiais</b><div class="arm-mats">${['lingote', 'brasa', 'refino', 'estelar', 'centelha'].map(k => `<button class="arm-mat" onclick="ondeObter('${k}')">${iconeMaterial(k)}<b>${S.inv[k] || 0}</b><small>${MATERIAIS[k].n}</small></button>`).join('')}</div>
      <div class="note">Forjar → subir nível → refinar e aprimorar → despertar (no nível máximo; aumenta o teto em ${A.nivel.porDespertar}). Toque num material para ver onde obter.</div></div>`;
}
function melhorarPecaUI(cid, pid, a){
  const r = melhorarPeca(cid, pid, a);
  if (!r.ok){ if (r.falta && r.falta !== 'gold') ondeObter(r.falta, 'forja'); else toast(r.falta === 'gold' ? 'Dracmas insuficientes' : r.msg); return; }
  som('metal'); toast({forjar:'Peça forjada!', nivel:'Nível +1', refino:'Refino +1', aprim:'Aprimoramento +1', desp:'Peça despertada!'}[a]); renderHud(); render_detalhe();
}
function evoluirEstrelaUI(cid){ if (evoluirEstrela(cid)){ toast(`${C(cid).n} agora tem ${S.owned[cid].stars}★`); renderHud(); } render_detalhe(); }
function formarUI(cid){ const r = formarComFragmentos(cid); if (!r){ toast('Fragmentos insuficientes'); return; } toast(r === 'novo' ? `${C(cid).n} se juntou a você!` : `Cópia de ${C(cid).n} obtida (use para estrelas)`); renderHud();
  if ($('s-detalhe').classList.contains('on')) render_detalhe(); if ($('s-inventario').classList.contains('on')) render_inventario(); }

/* ----- inventário: cartas e fragmentos ----- */
function htmlInvCartas(){
  const L = (S.cartas || []).slice().sort((a, b) => ECO.cartas.raridades.indexOf(CARTA(b.id).r) - ECO.cartas.raridades.indexOf(CARTA(a.id).r) || a.id.localeCompare(b.id));
  if (!L.length) return '<div class="note">Nenhuma carta.</div>';
  return `<div class="inv-cartas">${L.map(k => { const em = cartaEquipadaEm(k.uid); return `<div class="inv-carta" style="--rc:${RAR[CARTA(k.id).r].hex}">${cartaSVG(k.id)}
    <b>${CARTA(k.id).n}</b><small>${RAR[CARTA(k.id).r].n} · Nv ${k.lvl}/${tetoNivelCarta(k)} · ${estrelasHTML(k.stars)}</small><small>${descAtr(atributosCarta(k))}</small><small>${em ? 'Equipada em ' + C(em).n : 'Livre'}</small>
    <div class="row">${botoesEvolucaoCarta(k, 'render_inventario()')}</div></div>`; }).join('')}</div>`;
}
function htmlInvFragmentos(semItens){
  const ids = [...new Set([...Object.keys(S.inv.frag || {}).filter(id => S.inv.frag[id] > 0)])];
  const itens = [['fragAleat', 'Fragmento aleatório', `Rende ${ECO.fragmentos.aleatorioQtd} fragmentos de um personagem elegível`, 'abrirFragUI()'],
    ['bauFrag', 'Baú de fragmentos', `${ECO.fragmentos.bauQtd[0]} sorteios de ${ECO.fragmentos.bauQtd[1]} fragmentos`, 'abrirBauFragUI()'],
    ['seletorFrag', 'Seletor de fragmentos', `${ECO.fragmentos.seletorQtd} fragmentos do personagem escolhido`, 'seletorUI()']];
  return `${semItens ? '' : `<div class="invgrid">${itens.map(([k, n, d, f]) => `<div class="inv"><span class="qty">×${S.inv[k] || 0}</span><div class="ic">🧩</div>${n}<small style="display:block;color:var(--txt-dim)">${d}</small>${S.inv[k] ? `<button class="btn gold" onclick="${f}">Usar</button>` : ''}</div>`).join('')}</div>`}
    <div class="frag-lista">${ids.map(id => { const c = C(id), q = fragDisponiveis(id), need = fragNecessarios(id), o = S.owned[id];
      return `<div class="frag-it"><div class="or-port sm">${heroSVG(c, {head:true})}</div><div><b>${c.n}</b> ${rbadge(c.r)}<small>${o ? `${o.stars}★ · cópias ${o.copias || 0}` : 'Não obtido'}</small>
        <div class="frag-bar"><i style="width:${Math.min(100, q / need * 100)}%"></i><span>${q}/${need}</span></div><small>Fontes: ${ECO.fragmentos.fontes.join(' · ')}</small></div>
        <button class="btn ${q >= need ? 'gold' : ''}" ${q >= need ? '' : 'disabled'} onclick="formarUI('${id}')">${o ? 'Formar cópia' : 'Formar personagem'}</button></div>`; }).join('') || '<div class="note">Nenhum fragmento de personagem ainda.</div>'}</div>`;
}
const listaFrag = r => r.map(x => `${x.n} fragmentos de <b>${C(x.cid).n}</b>`).join('<br>');
function abrirFragUI(){ const r = abrirFragAleatorio(); if (r) modal(`<h3>Fragmentos</h3><p>${listaFrag(r)}</p><button class="btn gold" onclick="closeModal();render_inventario()">Ok</button>`); }
function abrirBauFragUI(){ const r = abrirBauFragmentos(); if (r) modal(`<h3>Baú de fragmentos</h3><p>${listaFrag(r)}</p><button class="btn gold" onclick="closeModal();render_inventario()">Ok</button>`); }
function seletorUI(){ modal(`<h3>Seletor de fragmentos</h3><div class="loja-esc">${personagensElegiveisLoja().map(c => `<button class="loja-op" onclick="const r=usarSeletorFragmentos('${c}');closeModal();if(r)toast('+${ECO.fragmentos.seletorQtd} fragmentos de ${C(c).n}');render_inventario()"><div class="or-port sm">${heroSVG(C(c), {head:true})}</div><b>${C(c).n}</b>${rbadge(C(c).r)}</button>`).join('')}</div><button class="btn" onclick="closeModal()">Cancelar</button>`); }

/* ----- Provação de Equipe ----- */
/* v0.10: a Provação mora na Central de Atividades; esta tela antiga virou um atalho com batalha rápida */
function render_provacao(){
  const st = estadoProvacao(), rest = ECO.provacao.desafiosPorDia - st.feitos.length, h = estadoModo('equipe').hist, max = h.max != null ? h.max : -1;
  $('b-provacao').innerHTML = `<div class="note">A Provação de Equipe agora fica na <b>Central de Atividades</b> (batalha completa, 6 dificuldades e conclusão rápida). ${ECO.provacao.desafiosPorDia} desafios por dia (${rest} restante${rest === 1 ? '' : 's'} hoje). Cartas Primevas nunca saem na Provação.</div>
    <button class="btn gold" onclick="abrirAtividade('equipe')">✦ Abrir na Central de Atividades</button>
    <div class="prov-lista">${difsProvacao().map((E, i) => { const ok = i <= max + 1;
      return `<div class="prov ${i <= max ? 'feito' : ''}"><b class="serif">${E.n}</b><small>Dificuldade ${i + 1} · pacote com ${ATIV.equipe.cartas[i]} cartas</small>
        <button class="btn ${ok && rest ? 'gold' : ''}" ${!ok || !rest ? 'disabled' : ''} onclick="provacaoUI(${i}, this)">${ok ? 'Batalha rápida' : '🔒'}</button></div>`; }).join('')}</div>
    <div class="note">Poder da equipe: ⚔ ${fmt(poderEquipe())}. Monte a equipe na tela Equipe.</div>`;
}
async function provacaoUI(i, btn){ if (btn) btn.disabled = true; const r = await jogarProvacao(i);
  if (!r.ok){ toast(r.msg); render_provacao(); return; }
  if (!r.win){ modal(`<h3>Derrota</h3><p>A equipe não venceu. O desafio não foi consumido: fortaleça a equipe e tente de novo.</p><button class="btn" onclick="closeModal()">Ok</button>`); render_provacao(); return; }
  modal(`<h3>Vitória! Pacote de cartas</h3><div class="loja-esc">${r.cartas.map(k => `<div class="loja-op">${cartaSVG(k.id)}<b>${CARTA(k.id).n}</b>${rbadge(CARTA(k.id).r)}</div>`).join('')}</div><button class="btn gold" onclick="closeModal()">Ok</button>`);
  render_provacao(); }
