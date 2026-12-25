/* ---------------- INVENTÁRIO ---------------- */
let invTab = 'todos', invOrdem = 'raridade', invBusca = '';
/* =========================================================
   v0.15: inventário como COLEÇÃO — cada item tem categoria, raridade, descrição, uso, saldo, ação e
   "Onde conseguir" com atalho direto (ou o requisito, se o local ainda está bloqueado).
   Ids e quantidades antigos são os mesmos (S.inv.*): nada foi convertido.
   Raridade de itens e materiais é só apresentação (ordenar e emoldurar); não muda regra nenhuma.
   ========================================================= */
const INV_CATS = [['todos', 'Todos'], ['arsenal','Equipamentos'], ['baus', 'Baús'], ['frag', 'Fragmentos'], ['cartas', 'Cartas'], ['kits', 'Kits de eventos'], ['cons', 'Consumíveis'], ['mat', 'Materiais de evolução']];
const INV_ORDENS = [['raridade', 'Raridade'], ['qtd', 'Quantidade'], ['fim', 'Finalidade']];
const RAR_ORD = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'primevo'];
/* fontes: {ativ:'id'} (Central), {tela:'mercado'|'oraculo'|'loja'|'personagens'|'historia'}, {evento:'id'}, {t:'texto'} */
const INV_ITENS = {
  bau_eq:{cat:'baus', r:'raro', ic:'🎁', n:'Baú de equipamentos', d:'Baú de bronze reforçado com peças de equipamento convencionais.',
    uso:hfChancesBau, acao:['Abrir', "openChest('bau_eq')"],
    fontes:[{ativ:'ruinas'}, {tela:'mercado'}, {evento:'tartaro'}]},
  bau_rec:{cat:'baus', r:'epico', ic:'🧧', n:'Baú de recompensas', d:'Cofre lacrado com moedas, diamantes e minério.',
    uso:'Abra para receber 5.000 dracmas, 50 diamantes e 15 minérios de bronze.', acao:['Abrir', "openChest('bau_rec')"],
    fontes:[{ativ:'titas'}, {ativ:'guardioes'}, {evento:'tartaro'}, {t:'Missões principais'}]},
  bauMat:{cat:'baus', r:'raro', mat:true, acao:['Abrir', "abrirBauUI('bauMat')"]},
  fragAleat:{cat:'frag', r:'incomum', ic:'🧩', n:'Fragmento aleatório', d:'Lasca de um selo de invocação.',
    uso:() => `Rende ${ECO.fragmentos.aleatorioQtd} fragmentos de um personagem elegível (sorteado).`, acao:['Usar', 'abrirFragUI()'],
    fontes:[{ativ:'fendas'}, {ativ:'titas'}, {tela:'loja'}]},
  bauFrag:{cat:'frag', r:'raro', ic:'🧩', n:'Baú de fragmentos', d:'Baú com vários fragmentos de personagens.',
    uso:() => `${ECO.fragmentos.bauQtd[0]} sorteios de ${ECO.fragmentos.bauQtd[1]} fragmentos de personagens elegíveis.`, acao:['Abrir', "abrirBauUI('bauFrag')"],
    fontes:[{tela:'loja'}]},
  seletorFrag:{cat:'frag', r:'epico', ic:'🧩', n:'Seletor de fragmentos', d:'Selo que se molda ao herói escolhido.',
    uso:() => `${ECO.fragmentos.seletorQtd} fragmentos do personagem que você escolher (entre os elegíveis).`, acao:['Usar', 'seletorUI()'],
    fontes:[{t:'Pacote inicial'}]},
  kit_evento:{cat:'kits', r:'epico', ic:'🎁', n:'Kit do Festival Panatenaico', d:'Presente dos jogos da Acrópole.',
    uso:'Abra para receber 150 diamantes, 2 pergaminhos de XP e 1 amuleto Épico.', acao:['Abrir', "openChest('kit_evento')"],
    fontes:[{evento:'panatenaico'}]},
  pergaminho:{cat:'cons', r:'incomum', mat:true, acao:['Usar em um herói', "closeModal();openScreen('personagens')"]},
  bilhetePers:{cat:'cons', r:'raro', ic:'🎟', n:'Bilhete de personagem', d:'Bilhete selado do Oráculo.',
    uso:'Invoca personagens no Oráculo (banners de personagem).', acao:['Ir ao Oráculo', "closeModal();oraculoAba='invocar';openScreen('gacha')"],
    fontes:[{ativ:'torre'}, {ativ:'guardioes'}, {t:'Missões e eventos'}]},
  bilheteCarta:{cat:'cons', r:'raro', ic:'🃏', n:'Bilhete de carta', d:'Bilhete do Oráculo das cartas.',
    uso:'Invoca cartas no Oráculo (banner Arcanos do Oráculo).', acao:['Ir ao Oráculo', "closeModal();oraculoAba='invocar';openScreen('gacha')"],
    fontes:[{ativ:'guardioes'}, {t:'Missões e eventos'}]},
  pocao:{cat:'cons', r:'comum', ic:'🧪', n:'Poção de vida', d:'Frasco de bálsamo curativo.',
    uso:'Na luta (História e Central), abra ⚙ Opções e toque em Usar: cura 30% da vida da equipe. 1 por luta.', fontes:[{ativ:'ruinas'}]},
  elixir:{cat:'cons', r:'incomum', ic:'⚗️', n:'Elixir de energia', d:'Elixir azul que pulsa como cosmo.',
    uso:'Na luta (História e Central), abra ⚙ Opções e toque em Usar: +50 de energia para a equipe. 1 por luta.', fontes:[{t:'Pacote inicial'}]},
  minerio:{cat:'mat', r:'comum', mat:true}, essencia:{cat:'mat', r:'incomum', mat:true}, estelar:{cat:'mat', r:'incomum', mat:true}, selo:{cat:'mat', r:'incomum', mat:true},
  afiar:{cat:'mat', r:'comum', mat:true}, cristal:{cat:'mat', r:'raro', mat:true}, brasa:{cat:'mat', r:'raro', mat:true}, refino:{cat:'mat', r:'raro', mat:true},
  lingote:{cat:'mat', r:'epico', mat:true}, centelha:{cat:'mat', r:'lendario', mat:true},
};
/* onde cada material de evolução é usado (atalho "Ir usar") */
const USO_MAT = {minerio:'personagens', cristal:'personagens', essencia:'estrelas', lingote:'armadura', brasa:'armadura', refino:'armadura', estelar:'armadura', centelha:'armadura', afiar:'equip', selo:'cartas'};
function infoItem(k){
  const it = INV_ITENS[k], m = it.mat && MATERIAIS[k];
  const uso = typeof it.uso === 'function' ? it.uso() : it.uso || (m ? m.uso : '');
  let acao = it.acao;
  if (!acao && USO_MAT[k]) acao = USO_MAT[k] === 'personagens' ? ['Ir usar', "closeModal();openScreen('personagens')"]
    : ['Ir usar', `closeModal();detailReturn='inventario';detAba='${USO_MAT[k]}';openDetail(${USO_MAT[k] === 'armadura' ? "Object.keys(S.owned).find(temArmaduraExclusiva)||S.team.find(Boolean)" : 'S.team.find(Boolean)'})`];
  const fontes = it.fontes || (m ? [...fontesMaterial(k).ativ.map(a => ({ativ:a})), ...fontesMaterial(k).outras.map(t => ({t}))] : []);
  return {k, cat:it.cat, r:it.r, n:it.n || (m ? m.n : k), d:it.d || '', uso, acao, fontes, qtd:S.inv[k] || 0,
    ic:m ? iconeMaterial(k) : iconeItem(k, it.ic, 'mat-ic')};
}
function fonteHTML(f){
  if (f.ativ){ const lib = atividadeLiberada(f.ativ), M = ATIV.modos[f.ativ];
    return `<li><b>${M.n}</b><span>${lib ? `<button class="btn sm gold" onclick="closeModal();abrirAtividade('${f.ativ}')">Ir</button>` : '🔒 ' + faltasAtividade(f.ativ).join(', ')}</span><small>${M.foco}</small></li>`; }
  if (f.evento){ const e = evento(f.evento), st = estadoEvento(e);
    return `<li><b>${e.n} <small>(evento)</small></b><span>${st.k === 'ativo' ? `<button class="btn sm" onclick="closeModal();openScreen('eventos')">Ver evento</button>` : '🔒 ' + (st.motivo || ['Fora de época']).join(', ')}</span></li>`; }
  if (f.tela){ const T = {mercado:['Mercado da Ágora', "openScreen('mercado')"], oraculo:['Oráculo de Invocação', "oraculoAba='invocar';openScreen('gacha')"], loja:['Loja de pontos do Oráculo', "oraculoAba='loja';openScreen('gacha')"]}[f.tela];
    return `<li><b>${T[0]}</b><span><button class="btn sm" onclick="closeModal();${T[1]}">Ir</button></span></li>`; }
  return `<li><b>${f.t}</b><span></span></li>`;
}
function fichaItem(k){
  const x = infoItem(k);
  modal(`<div class="ond inv2-ficha r-${x.r}"><div class="ond-ic inv2-ficha-ic" style="--rc:${RAR[x.r].hex}">${x.ic}</div><div><h3>${x.n}</h3>${rbadge(x.r)}<small>Você tem <b>${fmt(x.qtd)}</b></small></div></div>
    ${x.d ? `<p class="inv2-desc">${x.d}</p>` : ''}<p><b>Uso:</b> ${x.uso}</p>
    ${x.acao ? `<div class="row" style="margin:6px 0 10px"><button class="btn gold" ${x.qtd > 0 || /Ir/.test(x.acao[0]) ? '' : 'disabled'} onclick="${x.acao[1].replace(/"/g, '&quot;')}">${x.acao[0]}</button>${BAU_NOMES[k] && x.qtd > 1 ? `<button class="btn" onclick="abrirBauUI('${k}', true)">Abrir todos (${fmt(x.qtd)})</button>` : ''}</div>` : ''}
    <b class="serif">Onde conseguir</b><ul class="fontes-d">${x.fontes.map(fonteHTML).join('') || '<li><b>Sem fonte no momento</b><span></span></li>'}</ul>
    <button class="btn" onclick="closeModal()">Fechar</button>`);
}
const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listaInventario(cat){
  let L = Object.keys(INV_ITENS).map(infoItem).filter(x => cat === 'todos' ? x.qtd > 0 : x.cat === cat);
  if (invBusca) { const q = semAcento(invBusca); L = L.filter(x => semAcento(x.n + ' ' + x.d + ' ' + x.uso).includes(q)); }
  const ordCat = INV_CATS.map(c => c[0]);
  L.sort(invOrdem === 'qtd' ? (a, b) => b.qtd - a.qtd || a.n.localeCompare(b.n)
    : invOrdem === 'fim' ? (a, b) => ordCat.indexOf(a.cat) - ordCat.indexOf(b.cat) || a.n.localeCompare(b.n)
    : (a, b) => RAR_ORD.indexOf(b.r) - RAR_ORD.indexOf(a.r) || (b.qtd > 0) - (a.qtd > 0) || a.n.localeCompare(b.n));
  /* buscando: quem tem a palavra no NOME vem antes de quem só a cita na descrição/uso */
  if (invBusca){ const q = semAcento(invBusca), noNome = x => semAcento(x.n).includes(q) ? 1 : 0; L.sort((a, b) => noNome(b) - noNome(a)); }
  return L;
}
function tileItem(x){
  return `<button class="inv2-it ${x.qtd ? '' : 'zero'}" style="--rc:${RAR[x.r].hex}" onclick="fichaItem('${x.k}')" aria-label="${x.n}: ${x.qtd}">
    <span class="inv2-ic">${x.ic}</span><span class="inv2-q">×${fmt(x.qtd)}</span><b>${x.n}</b><small>${RAR[x.r].n}</small></button>`;
}
function render_inventario(){
  S.invVisto = totalBaus() + (S.inv.kit_evento || 0);
  const B = $('b-inventario');
  const cats = `<div class="inv2-cats" role="tablist">${INV_CATS.map(([k, n]) => `<button role="tab" aria-selected="${invTab===k}" class="${invTab === k ? 'on' : ''}" onclick="invTab='${k}';invBusca='';render_inventario()">${n}</button>`).join('')}</div>`;
  const ferr = ['todos', 'mat', 'cons', 'baus'].includes(invTab) ? `<div class="inv2-ferr"><input type="search" id="invBusca" placeholder="Buscar item" value="${invBusca.replace(/"/g, '')}" oninput="invBusca=this.value;render_inventario_lista()" aria-label="Buscar item">
    <label>Ordenar <select onchange="invOrdem=this.value;render_inventario_lista()">${INV_ORDENS.map(([k, n]) => `<option value="${k}" ${invOrdem === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>` : '';
  let corpo;
  if(invTab==='arsenal') corpo=invArsenal();
  else if (invTab === 'cartas') corpo = htmlInvCartas();
  else if (invTab === 'frag') corpo = `<div class="inv2-grade">${listaInventario('frag').map(tileItem).join('')}</div>` + htmlInvFragmentos(true);
  else corpo = `<div class="inv2-grade" id="invLista"></div>`;
  /* v0.23.1: com 2+ baús, um atalho para abrir todos de uma vez (resumo único) */
  const nb = ['todos', 'baus'].includes(invTab) ? totalBaus() : 0;
  const todosBaus = nb > 1 ? `<div class="bau-todos"><span>🧰 Você tem <b>${fmt(nb)} baús</b></span><button class="btn gold" onclick="abrirBauUI('*', true)">Abrir todos os baús</button></div>` : '';
  B.innerHTML = cats + ferr + todosBaus + corpo;
  if ($('invLista')) render_inventario_lista();
}
function render_inventario_lista(){
  const el = $('invLista'); if (!el) return;
  const L = listaInventario(invTab);
  const titulo=(x,i)=>{
    if(i && L[i-1].r===x.r)return '';
    return `<h4 class="inv-faixa" style="--rc:${RAR[x.r].hex}">${RAR[x.r].n} <small>${L.filter(v=>v.r===x.r).length}</small></h4>`;
  };
  el.innerHTML = L.map((x,i)=>(invOrdem==='raridade'&&!invBusca?titulo(x,i):'')+tileItem(x)).join('') || `<div class="note">${invBusca ? 'Nenhum item com esse nome.' : 'Nada nesta categoria ainda.'}</div>`;
}
/* chances de raridade de CADA uma das 3 peças do Baú de equipamentos (o Mercado mostra as mesmas) */

/* =========================================================
   v0.23.1: "Abrir todos". Abrir um baú virou lógica (abrirUmBau: tira do inventário e SOMA o conteúdo em T) + tela
   (abrirBauUI), para abrir um, todos de um tipo, ou todos os baús de uma vez com UM resumo somado.
   O conteúdo de cada baú é o mesmo de antes (nada de valor mudou).
   ========================================================= */
const BAU_NOMES = {bau_eq:'Baú de equipamentos', bau_rec:'Baú de recompensas', bauMat:'Baú de materiais', bauFrag:'Baú de fragmentos', kit_evento:'Kit do Festival'};
const BAUS_TODOS = ['bau_eq', 'bau_rec', 'bauMat', 'bauFrag'];   /* "Abrir todos os baús" (o kit de evento fica de fora: é presente) */
const RAR_ALTA = ['epico', 'lendario', 'primevo'];
function abrirUmBau(k, T){
  if (!Object.hasOwn(BAU_NOMES, k) || !(S.inv[k] > 0)) return false;
  if (k === 'bauFrag'){ const r = abrirBauFragmentos(); if (!r) return false; r.forEach(x => { T.frag[x.cid] = (T.frag[x.cid] || 0) + x.n; }); T.n++; T.tipos[k] = (T.tipos[k] || 0) + 1; return true; }
  S.inv[k]--;
  if (k === 'bauMat') T.rw = somarRw(T.rw, {mats:sorteioBauMat()});
  else if (k === 'bau_eq'){ for (let i = 0; i < 3; i++){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, hfPesos())); S.storage.push(it); T.itens.push(it); if (RAR_ALTA.includes(it.r)) S.side.epicGot = 1; } }
  else if (k === 'bau_rec') T.rw = somarRw(T.rw, {gold:5000, gems:50, mats:{minerio:15}});
  else { T.rw = somarRw(T.rw, {gems:150, mats:{pergaminho:2}}); const it = newItem('amuleto', 'epico'); S.storage.push(it); S.side.epicGot = 1; T.itens.push(it); }
  T.n++; T.tipos[k] = (T.tipos[k] || 0) + 1; return true;
}
/* abre 1 (ou todos, se todos) dos tipos em ks; devolve o resumo ou null se nada abriu */
function abrirBaus(ks, todos){
  const T = {n:0, rw:{}, itens:[], frag:{}, tipos:{}};
  for (const k of ks){ let i = 0; while (i < (todos ? 999 : 1) && abrirUmBau(k, T)) i++; if (!todos && T.n) break; }
  if (!T.n) return null;
  T.linhas = darRecompensas(T.rw, T.n > 1 ? 'Baús' : BAU_NOMES[Object.keys(T.tipos)[0]]); save(); return T;
}
const totalBaus = () => BAUS_TODOS.reduce((a, k) => a + (S.inv[k] || 0), 0);
function abrirBauUI(k, todos){
  const ks = k === '*' ? BAUS_TODOS : [k], T = abrirBaus(ks, todos);
  if (!T){ toast(k === 'bauFrag' ? 'Nenhum personagem elegível para fragmentos.' : 'Sem baús.'); return; }
  som(T.itens.some(it => RAR_ALTA.includes(it.r)) ? 'confirmar' : 'moeda'); renderHud();
  const ordR = r => EQ_RAR.indexOf(r), porR = {};
  T.itens.forEach(it => { porR[it.r] = (porR[it.r] || 0) + 1; });
  /* peças: até 6 aparecem uma a uma; mais que isso, a contagem por raridade e só as melhores pelo nome */
  const peca = it => `<span><b style="color:${RAR[it.r].hex}">${it.name}</b> <small>${RAR[it.r].n}</small></span>`;
  const melhores = T.itens.filter(it => RAR_ALTA.includes(it.r)).sort((a, b) => ordR(b.r) - ordR(a.r)).slice(0, 8);
  const pecas = !T.itens.length ? '' : T.itens.length <= 6 ? `<div class="rw bau-pecas">${T.itens.map(peca).join('')}</div>`
    : `<p class="bau-cont"><b>${T.itens.length} peças de equipamento:</b> ${EQ_RAR.filter(r => porR[r]).map(r => `<span style="color:${RAR[r].hex}">${porR[r]} ${RAR[r].n}</span>`).join(' · ')}</p>${melhores.length ? `<div class="rw bau-pecas">${melhores.map(peca).join('')}</div>` : ''}`;
  const frags = Object.keys(T.frag).sort((a, b) => T.frag[b] - T.frag[a]).map(cid => `<span>🧩 ${T.frag[cid]} de <b>${C(cid).n}</b></span>`).join('');
  const tit = T.n === 1 ? BAU_NOMES[Object.keys(T.tipos)[0]] : `${T.n} baús abertos`;
  const sub = T.n > 1 && Object.keys(T.tipos).length > 1 ? `<small class="bau-tipos">${Object.keys(T.tipos).map(x => `${T.tipos[x]}× ${BAU_NOMES[x]}`).join(' · ')}</small>` : '';
  const resta = k === '*' ? totalBaus() : S.inv[k] || 0, novo = k === '*' ? "'*'" : `'${k}'`;
  const mais = resta > 1 ? `<button class="btn" onclick="abrirBauUI(${novo}, true)">Abrir todos (${resta})</button>` : resta === 1 ? `<button class="btn" onclick="abrirBauUI(${novo})">Abrir o último</button>` : '';
  modal(`<h3>${tit}</h3>${sub}${T.linhas.length ? `<div class="rw">${T.linhas.map(x => `<span>${x}</span>`).join('')}</div>` : ''}${pecas}${frags ? `<div class="rw">${frags}</div>` : ''}
    ${T.itens.length ? '<small class="note">As peças vão para o armazenamento de equipamentos.</small>' : ''}
    <div class="row" style="justify-content:center;margin-top:8px">${mais}<button class="btn gold" onclick="closeModal();render_inventario()">Ok</button></div>`);
  if ($('b-inventario') && $('b-inventario').innerHTML) render_inventario();
}
function openChest(k){ abrirBauUI(k); }

/* Arsenal: a comparação não altera a equipe nem equipa nada sem confirmação. */
let arsenalHeroi='',arsenalSlot='',arsenalMelhora=false;
function invArsenal(){
  const ids=ordemHerois().filter(id=>S.owned[id]);
  if(!ids.includes(arsenalHeroi))arsenalHeroi=S.team.find(id=>ids.includes(id))||ids[0];
  if(!arsenalHeroi)return '<p>Obtenha um herói para comparar equipamentos.</p>';
  const heroi=S.owned[arsenalHeroi], livres=S.storage.filter(it=>!equippedBy(it.id));
  const lista=livres.filter(it=>!arsenalSlot||it.slot===arsenalSlot).map(it=>{
    const atual=itemById(heroi.eq[it.slot]),p=itemPower(it);
    return {it,p,delta:p-(atual?itemPower(atual):0)};
  }).filter(v=>!arsenalMelhora||v.delta>0).sort((a,b)=>b.delta-a.delta||b.p-a.p);
  const menu=(nome,opts,valor,acao)=>`<label>${nome}<select onchange="${acao}=this.value;render_inventario()">${opts.map(([id,n])=>`<option value="${id}" ${id===valor?'selected':''}>${n}</option>`).join('')}</select></label>`;
  return `<div class="ars-filtros">${menu('Comparar com',ids.map(id=>[id,C(id).n]),arsenalHeroi,'arsenalHeroi')}
    ${menu('Tipo',[['','Todos'],...SLOTS.map(s=>[s.id,s.n])],arsenalSlot,'arsenalSlot')}</div>
    <label class="ars-melhora"><input type="checkbox" ${arsenalMelhora?'checked':''} onchange="arsenalMelhora=this.checked;render_inventario()"> Só melhorias <small>${lista.length} de ${livres.length} ${plural(livres.length, 'peça livre', 'peças livres')}</small></label>
    <button class="btn fh-atalho" onclick="openScreen('forja')">Abrir a Forja de Hefesto ›</button>
    <details class="hf-taxas"><summary>Forja de Hefesto · chances e custos</summary>
    <p>Capítulo ${S.chapter} · distribuição dos drops comuns de equipamento</p>
    ${EQ_RAR.map((r,i)=>`<div>${RAR[r].n} · ${hfPesos()[i]}% ${i<5?` · Fusão ×${HEFESTO.quantidades[i]} · ${HEFESTO.chances[i]}% · ${HEFESTO.custos[i]} dracmas · cap. ${HEFESTO.capitulos[i]}`:''}</div>`).join('')}
    <p>As chances de fusão são independentes. Proteja peças para evitar consumo. Os bônus têm o mesmo peso entre os atributos disponíveis, sem repetir o principal.</p></details>
    <div class="inv2-grade">${lista.map(({it,p,delta})=>`<div class="hf-item"><button class="inv2-it" style="--rc:${RAR[it.r].hex}" onclick="invExaminar('${it.id}')">
    <span class="inv2-ic">${itemSVG(it.slot,it.r)}</span><b>${it.name}</b><small>${RAR[it.r].n}</small>
    <span class="ars-dif">Poder ${fmt(p)} <strong class="${delta>0?'sobe':'desce'}">${delta>0?'+':''}${delta}</strong></span></button>
    <button class="hf-abrir" onclick="hfOficina('${it.id}')">${it.proposta?'Decidir reforja':it.protegido?'Protegida':'Forja'} · +${it.lvl}</button></div>`).join('')||'<p class="ars-vazio">Nenhuma peça livre com esse filtro.</p>'}</div>`;
}
function invExaminar(id){
  if(!itemById(id)||equippedBy(id)||!S.owned[arsenalHeroi])return;
  detailReturn='inventario';detAba='equip';openDetail(arsenalHeroi);selectItem(id);
}
