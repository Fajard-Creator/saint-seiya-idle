/* =========================================================
   PERFIL DO JOGADOR (sistema global da conta)
   Nickname, avatar (retrato de qualquer personagem conquistado), moldura,
   título, conquistas e estatísticas reais.
   Conquistas, molduras e títulos são EXEMPLOS PROVISÓRIOS para validar o sistema.
   As condições derivam do progresso salvo, que nunca regride: o que foi
   conquistado continua disponível.
   ========================================================= */
const _qtdPersonagens = s => Object.keys(s.owned || {}).length;
const CONQUISTAS = [
  {id:'lerna',n:'As sete bocas',d:'Vença a Hidra no quarto templo da Ascensão.',cond:s=>s.a3d?.max>=4,rw:{moldura:'hidra'}},
  {id:'reinos',n:'Todos os reinos',d:'Conquiste as 36 estrelas dos 12 primeiros templos.',cond:s=>Array.from({length:12},(_,i)=>s.a3d?.estrelas?.[i+1]===3).every(Boolean),rw:{titulo:'reinos'}},
  {id:'chamado', n:'Primeiro chamado', d:'Comece sua jornada na Ágora.', cond:() => true, rw:{moldura:'bronze', titulo:'aspirante'}},
  {id:'cap1', n:'Capítulo I', d:'Conclua o Capítulo 1 da História.', cond:s => s.chapter > 1, rw:{moldura:'prata', titulo:'desbravador'}},
  {id:'cap2', n:'Capítulo II', d:'Conclua o Capítulo 2 da História.', cond:s => s.chapter > 2, rw:{moldura:'ouro'}},
  {id:'arco1', n:'Primeiro arco', d:() => `Conclua o primeiro arco narrativo (${CONFIG.perfil.capitulosPorArco} capítulos).`, cond:s => s.chapter > CONFIG.perfil.capitulosPorArco, rw:{moldura:'arco1', titulo:'veterano'}},
  {id:'col10', n:'Colecionador', d:'Conquiste 10 personagens.', cond:s => _qtdPersonagens(s) >= 10, rw:{moldura:'brasas', titulo:'colecionador'}},
  {id:'col15', n:'Grande coleção', d:'Conquiste 15 personagens.', cond:s => _qtdPersonagens(s) >= 15, rw:{titulo:'curador'}},
  {id:'epico', n:'Brilho épico', d:'Tenha um personagem Épico ou de raridade superior.', cond:s => Object.keys(s.owned || {}).some(c => ['epico', 'lendario', 'mitico'].includes(C(c).r)), rw:{moldura:'epica'}},
  {id:'lendaria', n:'Chamado lendário', d:'Tenha um personagem da categoria Lendária.', cond:s => Object.keys(s.owned || {}).some(c => isLendaria(C(c))), rw:{moldura:'eclipse', titulo:'arauto'}},
  /* v0.10 — Central de Atividades (exemplos provisórios) */
  {id:'torre25', n:'Abismo vencido', d:'Conquiste o andar 25 da Torre do Abismo.', cond:s => (_hist(s, 'torre').max || 0) >= 25, rw:{titulo:'abismo'}},
  {id:'defesa15', n:'Muralha inabalável', d:'Defenda 15 ondas na Defesa do Reino.', cond:s => (_hist(s, 'defesa').recorde || 0) >= 15, rw:{moldura:'muralha'}},
  {id:'guardioes14', n:'Caminho completo', d:'Conclua as 14 etapas do Caminho dos Guardiões.', cond:s => (_hist(s, 'guardioes').max || 0) >= 14, rw:{moldura:'guardia', titulo:'guardiao'}},
  {id:'infinito30', n:'Sem fim', d:() => `Alcance ${ATIV.infinito.recordeCosmetico} etapas no Desafio Infinito (recorde histórico).`, cond:s => (_hist(s, 'infinito').recorde || 0) >= ATIV.infinito.recordeCosmetico, rw:{moldura:'infinita', titulo:'semfim'}},
  {id:'titanica', n:'Caçador de elementais', d:'Alcance a faixa Divina (75%) em qualquer elemental.', cond:s => Object.values(_hist(s, 'titas').rec || {}).some(r => r.f >= .75), rw:{titulo:'cacador'}},
];
function _hist(s, id){ return (s.atividades && s.atividades.modos && s.atividades.modos[id] && s.atividades.modos[id].hist) || {}; }
/* progresso das conquistas que têm meta numérica: [atual, meta, sufixo] */
const PROG_CONQ = {
  lerna:s => [s.a3d?.max || 0, 4],
  reinos:s => [Array.from({length:12}, (_, i) => Math.min(3, s.a3d?.estrelas?.[i + 1] || 0)).reduce((a, b) => a + b, 0), 36],
  cap1:s => [s.chapter > 1 ? 30 : s.stage || 0, 30],
  cap2:s => [s.chapter > 2 ? 30 : s.chapter === 2 ? s.stage || 0 : 0, 30],
  arco1:s => [s.chapter - 1, CONFIG.perfil.capitulosPorArco],
  col10:s => [_qtdPersonagens(s), 10],
  col15:s => [_qtdPersonagens(s), 15],
  torre25:s => [_hist(s, 'torre').max || 0, 25],
  defesa15:s => [_hist(s, 'defesa').recorde || 0, 15],
  guardioes14:s => [_hist(s, 'guardioes').max || 0, 14],
  infinito30:s => [_hist(s, 'infinito').recorde || 0, ATIV.infinito.recordeCosmetico],
  titanica:s => [Math.round(Math.max(0, ...Object.values(_hist(s, 'titas').rec || {}).map(r => r.f || 0)) * 100), 75, '%'],
};
function progConq(id){
  const [a, m, suf = ''] = PROG_CONQ[id](S), v = Math.max(0, Math.min(a, m));
  return `<span class="pf-cq-pr"><span class="pf-cq-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${m}" aria-valuenow="${v}"><i style="width:${(v / m * 100).toFixed(1)}%"></i></span><em class="pf-cq-num">${fmt(v)}/${fmt(m)}${suf}</em></span>`;
}
/* tipo: estatica | animada | particulas (suporte preparado para as três) */
const MOLDURAS = {
  hidra:{n:'Escamas de Lerna',tipo:'animada'},
  bronze:{n:'Bronze da Ágora', tipo:'estatica'}, prata:{n:'Prata do Desbravador', tipo:'estatica'}, ouro:{n:'Ouro Antigo', tipo:'estatica'},
  epica:{n:'Brilho Épico', tipo:'animada'}, eclipse:{n:'Eclipse', tipo:'animada'}, brasas:{n:'Brasas do Colecionador', tipo:'particulas'}, arco1:{n:'Coroa do Primeiro Arco', tipo:'particulas'},
  muralha:{n:'Muralha de Bronze', tipo:'estatica'}, guardia:{n:'Vigília dos Guardiões', tipo:'animada'}, infinita:{n:'Espiral Infinita', tipo:'particulas'},
  /* v0.17: molduras PINTADAS do Mercado (Visual) — só aparência */
  ...Object.fromEntries(Object.entries(typeof MOLDURAS_LOJA === 'object' ? MOLDURAS_LOJA : {}).map(([k, m]) => [k, {n:m.n, tipo:'pintada', img:m.img, ri:m.ri, loja:true}])),
};
const TITULOS = {aspirante:'Aspirante da Ágora', desbravador:'Desbravador', veterano:'Veterano do Primeiro Arco', colecionador:'Colecionador de Lendas', curador:'Curador do Panteão', arauto:'Arauto do Eclipse',
  reinos:'Soberano dos Reinos', abismo:'Senhor do Abismo', guardiao:'Herdeiro dos Guardiões', semfim:'Sem Fim', cacador:'Caçador de Elementais'};

/* conquistas obtidas ficam registradas no save: continuam valendo mesmo que o progresso
   seja alterado depois (ex.: ferramentas de teste do cenário) */
const conquistasFeitas = (s = S) => { const ob = (s.perfil && s.perfil.obtidas) || []; return CONQUISTAS.filter(c => ob.includes(c.id) || c.cond(s)).map(c => c.id); };
function sincronizarConquistas(){ const f = conquistasFeitas(), ob = S.perfil.obtidas || (S.perfil.obtidas = []); const novas = f.filter(id => !ob.includes(id)); if (novas.length){ ob.push(...novas); save(); } return novas; }
function liberados(tipo, s = S){ const f = conquistasFeitas(s), r = CONQUISTAS.filter(c => f.includes(c.id) && c.rw[tipo]).map(c => c.rw[tipo]);
  return tipo === 'moldura' && typeof molduraComprada === 'function' ? r.concat(Object.keys(MOLDURAS).filter(k => MOLDURAS[k].loja && molduraComprada(k))) : r; }
const conquistaDe = (tipo, id) => CONQUISTAS.find(c => c.rw[tipo] === id);
function perfilPadrao(s){ const av = (s.team || []).find(c => c && s.owned[c]) || Object.keys(s.owned || {})[0] || null; return {avatar:av, moldura:'bronze', titulo:'aspirante', vistos:['chamado'], obtidas:[]}; }
/* avatar efetivo: o escolhido, se ainda for um personagem conquistado */
function avatarCid(){ const p = S.perfil || {}; if (p.avatar && S.owned[p.avatar]) return p.avatar; return perfilPadrao(S).avatar; }
const molduraAtual = () => (S.perfil && liberados('moldura').includes(S.perfil.moldura)) ? S.perfil.moldura : 'bronze';
const tituloAtual = () => (S.perfil && S.perfil.titulo && liberados('titulo').includes(S.perfil.titulo)) ? S.perfil.titulo : null;
const novidadesPerfil = () => conquistasFeitas().filter(id => !(S.perfil.vistos || []).includes(id));
const poderEquipe = () => S.team.reduce((a, c) => a + (c ? charPower(c) : 0), 0);
function estatisticasConta(){
  const estrelas = Object.values(S.stars || {}).reduce((a, b) => a + b, 0);
  return [
    ['Nível da conta', S.plevel], ['História', `Capítulo ${S.chapter} · Fase ${S.stage}/30`], ['Estrelas na História', estrelas],
    ['Personagens conquistados', `${_qtdPersonagens(S)}/${ROSTER.length}`], ['Poder da equipe', fmt(poderEquipe())],
    ['Conquistas concluídas', `${conquistasFeitas().length}/${CONQUISTAS.length}`],
    ['Ascensão 3D', `${S.a3d?.max || 0} templos · ${Object.values(S.a3d?.estrelas || {}).reduce((a,b) => a + b, 0)} ★`],
    ['Elementais na faixa Titânica', `${ATIV.titas.chefes.filter(t => (_hist(S, 'titas').rec || {})[t.id]?.f >= 1).length}/${ATIV.titas.chefes.length}`],
    ['Torre do Abismo', `andar ${_hist(S, 'torre').max || 0}`], ['Defesa do Reino', `recorde ${_hist(S, 'defesa').recorde || 0} ${plural(_hist(S, 'defesa').recorde || 0, 'onda', 'ondas')}`],
    ['Desafio Infinito', `recorde ${_hist(S, 'infinito').recorde || 0} ${plural(_hist(S, 'infinito').recorde || 0, 'etapa', 'etapas')}`], ['Caminho dos Guardiões', `${_hist(S, 'guardioes').max || 0}/${ATIV.guardioes.etapas}`],
  ];
}
function avatarHTML(cid, moldura, extra = ''){
  const c = cid ? C(cid) : null, m = MOLDURAS[moldura] || MOLDURAS.bronze;
  const pint = m.tipo === 'pintada' && typeof ASSETS_IMG === 'object' && ASSETS_IMG[m.img];   /* arte do anel por cima; o retrato encolhe até o miolo */
  return `<span class="av-frame mold-${moldura} tipo-${m.tipo} ${extra}" style="--ec:${c ? ELEM[c.el].c : '#888'}${pint ? `;--pad:${((1 - 1.32 * m.ri) / 2).toFixed(3)}` : ''}">${m.tipo === 'particulas' ? '<i class="pt"></i><i class="pt"></i><i class="pt"></i><i class="pt"></i>' : ''}<span class="av-img">${c ? heroSVG(c, {head:true}) : ''}</span>${pint ? `<img class="av-pint" src="${pint}" alt="">` : ''}</span>`;
}
/* HUD superior esquerdo */
function renderPerfilHud(){
  sincronizarConquistas();
  const av = $('avatar'); av.innerHTML = avatarHTML(avatarCid(), molduraAtual()) + `<span class="lvl" id="plvl">${S.plevel}</span>`;
  $('pname').textContent = S.nick;
  const t = tituloAtual(); $('ptitulo').textContent = t ? TITULOS[t] : ''; $('ptitulo').hidden = !t;
  $('powerTxt').textContent = fmt(poderEquipe());
}
let perfilAba = 'resumo';
function openProfile(){ perfilAba = 'resumo'; openScreen('perfil'); }
function render_perfil(){
  const abas = [['resumo', 'Resumo'], ['avatar', 'Avatar'], ['moldura', 'Moldura'], ['titulo', 'Título'], ['conquistas', 'Conquistas']];
  const novas = novidadesPerfil(), feitas = conquistasFeitas(), cidAv = avatarCid(), mold = molduraAtual(), tit = tituloAtual();
  let corpo = '';
  if (perfilAba === 'resumo'){
    corpo = `<div class="pf-cartao">${avatarHTML(cidAv, mold, 'grande')}
      <div class="pf-nome"><b>${escHTML(S.nick)}</b>${tit ? `<span class="pf-tit">${TITULOS[tit]}</span>` : '<span class="pf-tit vazio">Sem título</span>'}
      <div class="pf-nick"><input id="nickIn" class="inp" maxlength="${CONFIG.perfil.nickMax}" value="${escHTML(S.nick)}" aria-label="Nickname"><button class="btn" onclick="salvarNick()">Salvar nickname</button></div></div></div>
      ${(() => { const est = estatisticasConta(), cel = ([k, v]) => `<div><small>${k}</small><b class="${+String(v).replace(/\D/g, '') ? '' : 'zero'}">${v}</b></div>`;
        return `<div class="pf-stats">${est.slice(0, 6).map(cel).join('')}</div>`
          + (est.length > 6 ? `<details class="pf-mais"><summary>Recordes dos modos (${est.length - 6})</summary><div class="pf-stats">${est.slice(6).map(cel).join('')}</div></details>` : ''); })()}`;
  } else if (perfilAba === 'avatar'){
    corpo = `<p class="note">Use o retrato de qualquer personagem conquistado (não precisa estar na equipe). Personagens não obtidos ficam bloqueados.</p>
      <div class="pf-grade">${ROSTER.map(c => { const tem = !!S.owned[c.id];
        return `<button class="pf-op ${c.id === cidAv ? 'on' : ''} ${tem ? '' : 'bloq'}" ${tem ? `onclick="escolherAvatar('${c.id}')"` : 'disabled'} title="${tem ? c.n : 'Bloqueado: conquiste ' + c.n}">${avatarHTML(tem ? c.id : null, mold)}<span>${tem ? c.n : '🔒 Bloqueado'}</span></button>`; }).join('')}</div>`;
  } else if (perfilAba === 'moldura'){
    const lib = liberados('moldura');
    corpo = `<div class="pf-grade">${Object.keys(MOLDURAS).map(id => { const ok = lib.includes(id), cq = conquistaDe('moldura', id), m = MOLDURAS[id];
      return `<button class="pf-op ${id === mold ? 'on' : ''} ${ok ? '' : 'bloq'}" ${ok ? `onclick="escolherMoldura('${id}')"` : 'disabled'}>${avatarHTML(cidAv, id)}<span>${m.n}</span><small>${ok ? {estatica:'Estática', animada:'Animada', particulas:'Com partículas', pintada:'Pintada · Mercado'}[m.tipo] : '🔒 ' + (m.loja ? 'Mercado · Visual' : cq ? cq.n : '')}</small></button>`; }).join('')}</div>`;
  } else if (perfilAba === 'titulo'){
    const lib = liberados('titulo');
    corpo = `<div class="pf-lista"><button class="pf-tit-op ${!tit ? 'on' : ''}" onclick="escolherTitulo(null)">Não usar título</button>
      ${Object.keys(TITULOS).map(id => { const ok = lib.includes(id), cq = conquistaDe('titulo', id);
        return `<button class="pf-tit-op ${id === tit ? 'on' : ''}" ${ok ? `onclick="escolherTitulo('${id}')"` : 'disabled'}>${ok ? TITULOS[id] : '🔒 ' + TITULOS[id]}<small>${ok ? 'Exibido no perfil, ao lado do nickname e acima do seu personagem representativo no lobby' : (cq ? 'Conquista: ' + cq.n : '')}</small></button>`; }).join('')}</div>`;
  } else {
    const item = c => { const ok = feitas.includes(c.id), nv = novas.includes(c.id), d = typeof c.d === 'function' ? c.d() : c.d,
        rw = [c.rw.moldura && 'Moldura ' + MOLDURAS[c.rw.moldura].n, c.rw.titulo && 'Título ' + TITULOS[c.rw.titulo]].filter(Boolean);
      return `<div class="pf-cq ${ok ? 'ok' : ''} ${nv ? 'nova' : ''}"><i class="pf-cq-selo" aria-hidden="true"></i><div class="pf-cq-tx"><b>${c.n}</b>${nv ? '<span class="pf-novo">Novo</span>' : ''}<small>${d}</small>${!ok && PROG_CONQ[c.id] ? progConq(c.id) : ''}${rw.length ? `<small class="rw">${rw.map(r => `<span>${r}</span>`).join('')}</small>` : ''}</div></div>`; };
    const recentes = CONQUISTAS.filter(c => novas.includes(c.id)), pend = CONQUISTAS.filter(c => !feitas.includes(c.id)), antigas = CONQUISTAS.filter(c => feitas.includes(c.id) && !novas.includes(c.id));
    corpo = `<div class="pf-cq-topo"><b>${feitas.length}/${CONQUISTAS.length}</b> conquistas<span class="pf-cq-barra"><i style="width:${Math.round(feitas.length / CONQUISTAS.length * 100)}%"></i></span></div>
      ${recentes.length ? `<h4 class="pf-cq-sec">Recém-conquistadas</h4><div class="pf-lista">${recentes.map(item).join('')}</div>` : ''}
      ${pend.length ? `<h4 class="pf-cq-sec">A conquistar · ${pend.length}</h4><div class="pf-lista">${pend.map(item).join('')}</div>` : ''}
      ${antigas.length ? `<details class="pf-mais pf-cq-feitas"><summary>Concluídas (${antigas.length})</summary><div class="pf-lista">${antigas.map(item).join('')}</div></details>` : ''}`;
  }
  $('b-perfil').innerHTML = `<div class="tabs pf-abas">${abas.map(([k, n]) => `<button class="${perfilAba === k ? 'on' : ''}" onclick="perfilAba='${k}';render_perfil()">${n}${k === 'conquistas' && novas.length ? ' <span class="pf-novo">' + novas.length + '</span>' : ''}</button>`).join('')}</div>${corpo}`;
  if (perfilAba === 'conquistas' && novas.length){ S.perfil.vistos = [...new Set([...(S.perfil.vistos || []), ...novas])]; save(); renderPerfilHud(); }
}
const escHTML = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
function validarNick(n){ n = String(n || '').trim().replace(/\s+/g, ' '); const P = CONFIG.perfil;
  if (n.length < P.nickMin) return {ok:false, msg:`O nickname precisa de pelo menos ${P.nickMin} caracteres.`};
  if (n.length > P.nickMax) return {ok:false, msg:`Máximo de ${P.nickMax} caracteres.`};
  if (/[<>]/.test(n)) return {ok:false, msg:'Caracteres < e > não são permitidos.'};
  return {ok:true, nick:n}; }
function salvarNick(){ const r = typeof definirNomeConta === 'function' ? definirNomeConta($('nickIn').value) : validarNick($('nickIn').value); if (!r.ok){ toast(r.msg); return; } if (r.nick) S.nick = r.nick; save(); renderHud(); render_perfil(); toast('Nickname salvo'); }
function escolherAvatar(cid){ if (!S.owned[cid]) return false; S.perfil.avatar = cid; save(); renderHud(); renderHeroes(); render_perfil(); return true; }
function escolherMoldura(id){ if (!liberados('moldura').includes(id)) return false; S.perfil.moldura = id; save(); renderHud(); render_perfil(); return true; }
function escolherTitulo(id){ if (id && !liberados('titulo').includes(id)) return false; S.perfil.titulo = id; save(); renderHud(); renderHeroes(); render_perfil(); return true; }
