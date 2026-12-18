/* ---------------- PROTAGONISTA — criação, editor de aparência e regra da História (Adendo V3.1, etapas B e C) ----------------
   Identidade: nome, classe e elemento. Aparência (etapa C): corpo real em 3D (js/personagens/protagonista3d.js) com tipo de
   corpo, altura, porte, 10 rostos, pele, olhos, penteado e cor, barba e marca mística; gira e aproxima; restaurar/confirmar/
   cancelar. Editável depois, de graça, pela Ágora. Textos narrativos ficam de fora (o adendo proíbe inventar origem/linhagem/
   destino); o que for provisório aparece marcado como tal. */
let protRascunho = null, protDepois = null;
const PROT_NOMES_AP = {
  cats:[['corpo', 'Corpo'], ['rosto', 'Rosto'], ['pele', 'Pele'], ['olhos', 'Olhos'], ['cabelo', 'Cabelo'], ['barba', 'Barba'], ['detalhes', 'Detalhes'], ['marca', 'Marca']],
  penteados:['Curto', 'Repartido', 'Rente', 'Rabo de cavalo', 'Longo', 'Tranças', 'Volumoso', 'Raspado'],
  barbas:['Nenhuma', 'Rala', 'Cavanhaque', 'Bigode', 'Curta', 'Cheia', 'Costeletas', 'Bigode e costeletas'],
  sardas:['Sem sardas', 'Sardas leves', 'Sardas marcadas'],
  cicatrizes:['Nenhuma', 'Na sobrancelha', 'Na bochecha', 'No lábio', 'No nariz'],
  marcas:['Nenhuma', 'Risco no olho', 'Selo na testa', 'Riscos nas faces', 'Faixas nos braços', 'Linha do queixo'],
};
function abrirCriacaoProtagonista(depois, aba){
  protDepois = typeof depois === 'function' ? depois : null;
  const p = S.protagonista, ap = limparAparencia(p ? p.aparencia : aparenciaPadrao());
  protRascunho = {nome:p ? p.nome : '', cls:p ? p.cls : PROT_CFG.classePadrao, el:p ? p.el : PROT_CFG.elementoPadrao,
    ap, ap0:Object.assign({}, ap), aba:['ap', 'pr', 'ar'].includes(aba) && (aba === 'ap' || p) ? aba : 'id', cat:'corpo', estado3d:'carregando'};
  desenharCriacaoProtagonista();
  carregarProt3D().then(ok => { if (!protRascunho) return; protRascunho.estado3d = ok && visorProtagonista() ? 'ok' : 'erro'; montarPrevia3D(); });
}
/* v0.62: arte pintada da classe e do corpo escolhidos (Identidade, Armadura e Progresso); a aba Aparência mostra o modelo 3D */
const pcPintada = r => r.aba !== 'ap' && typeof prot2dPintada === 'function' ? prot2dPintada(r.cls, r.ap.corpo) : null;
/* o canvas 3D é sempre o mesmo: a cada redesenho do modal ele volta para a moldura nova */
function montarPrevia3D(){
  const r = protRascunho, el = $('pcPrev'); if (!r || !el) return;
  if (pcPintada(r)) return;   /* v0.62: a arte pintada ocupa a prévia (o 3D fica para a aba Aparência) */
  if (r.estado3d === 'ok'){ const V = visorProtagonista(); el.classList.add('com3d'); el.querySelectorAll('svg,.pc-carrega').forEach(x => x.remove());
    if (V.cv.parentElement !== el) V.montar(el); V.atualizar(r.ap, r.el, r.cls, visualArmadura(S.protagonista)); }
  else if (r.estado3d === 'erro'){ const c = el.querySelector('.pc-carrega'); if (c) c.textContent = 'Prévia 3D indisponível neste aparelho'; }
}
function protAp(campo, valor, redesenha){
  const r = protRascunho; if (!r) return;
  r.ap[campo] = valor; r.ap = limparAparencia(r.ap);
  if (protVisor && r.estado3d === 'ok') protVisor.atualizar(r.ap, r.el, r.cls, visualArmadura(S.protagonista));
  if (redesenha !== false) desenharCriacaoProtagonista();
}
function protAba(a){ protRascunho.aba = a; desenharCriacaoProtagonista(); if (protVisor) protVisor.foco(0); }
function protCat(c){ protRascunho.cat = c; desenharCriacaoProtagonista(); if (protVisor) protVisor.foco(['rosto', 'olhos', 'barba', 'detalhes', 'marca'].includes(c) ? .85 : ['cabelo', 'pele'].includes(c) ? .45 : 0); }
function protRestaurar(){ protRascunho.ap = Object.assign({}, protRascunho.ap0); protAp('corpo', protRascunho.ap.corpo); if (protVisor) protVisor.restaurar(); }
const pcSw = (cor, on, js, rot) => `<button class="pc-sw ${on ? 'on' : ''}" style="--sw:${cor}" onclick="${js}" aria-label="${rot}" title="${rot}"></button>`;
const pcBt = (txt, on, js) => `<button class="pc-op ${on ? 'on' : ''}" onclick="${js}">${txt}</button>`;
function painelAparencia(){
  const r = protRascunho, a = r.ap, A = PROT_APARENCIA, N = PROT_NOMES_AP;
  const cats = `<div class="pc-cats" role="tablist">${N.cats.map(([k, n]) => `<button class="pc-cat ${r.cat === k ? 'on' : ''}" onclick="protCat('${k}')">${n}</button>`).join('')}</div>`;
  let c = '';
  if (r.cat === 'corpo') c = `<div class="pc-grade pc-2">${pcBt('Tipo 1', a.corpo === 'a', "protAp('corpo','a')")}${pcBt('Tipo 2', a.corpo === 'b', "protAp('corpo','b')")}</div>
    <label class="pc-faixa">Altura <input type="range" min="0" max="1" step=".01" value="${a.altura}" oninput="protAp('altura',+this.value,false)"></label>
    <label class="pc-faixa">Porte <input type="range" min="0" max="1" step=".01" value="${a.porte}" oninput="protAp('porte',+this.value,false)"></label>`;
  else if (r.cat === 'rosto') c = `<div class="pc-grade pc-5">${Array.from({length:A.rostos}, (_, i) => pcBt(i + 1, a.rosto === i, `protAp('rosto',${i})`)).join('')}</div>`;
  else if (r.cat === 'pele') c = `<div class="pc-sws">${A.peles.map((x, i) => pcSw(x, a.pele === i, `protAp('pele',${i})`, 'Tom ' + (i + 1))).join('')}</div>`;
  else if (r.cat === 'olhos') c = `<div class="pc-sws">${A.olhos.map((x, i) => pcSw(x, a.olhos === i, `protAp('olhos',${i})`, 'Cor ' + (i + 1))).join('')}</div>
    <small class="pc-l">Olho esquerdo (heterocromia)</small>
    <div class="pc-sws">${pcBt('Igual', a.olho2 < 0, "protAp('olho2',-1)")}${A.olhos.map((x, i) => pcSw(x, a.olho2 === i, `protAp('olho2',${i})`, 'Cor ' + (i + 1) + ' no olho esquerdo')).join('')}</div>`;
  else if (r.cat === 'detalhes') c = `<div class="pc-grade pc-3">${N.sardas.map((n, i) => pcBt(n, a.sardas === i, `protAp('sardas',${i})`)).join('')}</div>
    <small class="pc-l">Cicatriz</small>
    <div class="pc-grade pc-3">${N.cicatrizes.map((n, i) => pcBt(n, a.cicatriz === i, `protAp('cicatriz',${i})`)).join('')}</div>`;
  else if (r.cat === 'cabelo') c = `<div class="pc-grade pc-4">${N.penteados.map((n, i) => pcBt(n, a.cabelo === i, `protAp('cabelo',${i})`)).join('')}</div>
    <div class="pc-sws">${A.cabelos.map((x, i) => pcSw(x, a.corCabelo === i, `protAp('corCabelo',${i})`, 'Cor ' + (i + 1))).join('')}</div>`;
  else if (r.cat === 'barba') c = `<div class="pc-grade pc-3">${N.barbas.map((n, i) => pcBt(n, a.barba === i, `protAp('barba',${i})`)).join('')}</div>
    <div class="pc-sws">${A.cabelos.map((x, i) => pcSw(x, a.corCabelo === i, `protAp('corCabelo',${i})`, 'Cor ' + (i + 1))).join('')}</div>`;
  else if (r.cat === 'marca') c = `<div class="pc-grade pc-3">${N.marcas.map((n, i) => pcBt(n, a.marca === i, `protAp('marca',${i})`)).join('')}</div>
    <small class="pc-dica">A marca brilha na cor do elemento (${ELEM[r.el].n}).</small>`;
  return cats + `<div class="pc-painel">${c}</div><button class="pc-rest" onclick="protRestaurar()">↺ Restaurar aparência</button>`;
}
function desenharCriacaoProtagonista(msg){
  const r = protRascunho, c = {id:'', n:r.nome || 'Protagonista', cls:r.cls, el:r.el, r:PROT_CFG.raridadeCalculo,
    hair:PROT_APARENCIA.cabelos[r.ap.corCabelo], skin:PROT_APARENCIA.peles[r.ap.pele], art:null};
  const editando = !!S.protagonista;
  const pint = pcPintada(r);
  const prev = pint ? `<img class="pc-pint" src="${ASSETS_IMG[SPRITES_2D[pint].poses.idle.k]}" alt="">` : r.estado3d === 'ok' ? '' : `${heroSVG(c)}<span class="pc-carrega">${r.estado3d === 'erro' ? 'Prévia 3D indisponível neste aparelho' : 'Carregando o modelo 3D…'}</span>`;
  const ident = `<div class="pc-l">Corpo</div>
    <div class="pc-grade pc-2">${pcBt('Tipo 1', r.ap.corpo === 'a', "protAp('corpo','a')")}${pcBt('Tipo 2', r.ap.corpo === 'b', "protAp('corpo','b')")}</div>
    <div class="pc-l">Classe</div>
    <div class="pc-grade pc-cls">${Object.keys(CLASSES).map(k => `<button class="pc-op ${k === r.cls ? 'on' : ''}" onclick="protRascunho.cls='${k}';desenharCriacaoProtagonista()">${CLASSES[k]}</button>`).join('')}</div>
    <div class="pc-l">Elemento</div>
    <div class="pc-grade pc-el">${Object.keys(ELEM).map(k => `<button class="pc-op ${k === r.el ? 'on' : ''}" style="--oc:${ELEM[k].c}" onclick="protRascunho.el='${k}';desenharCriacaoProtagonista()">${emblemIcon(k, 14)} ${ELEM[k].n}</button>`).join('')}</div>
    <details class="pc-info"><summary>Como funciona</summary>
      <p>Seu protagonista não sai em invocações e não ocupa um 7º lugar: na <b>História</b> ele é obrigatório e luta com mais 5 aliados.
      Nos outros modos é opcional. Classe, elemento e aparência podem ser trocados depois, de graça e fora de combate (pela Ágora), sem perder progresso.</p>
      <p class="pc-prov">Provisório: o Estágio da Armadura, as peças e os golpes próprios de cada classe chegam na próxima etapa. Os números de maestria e habilidades ainda serão balanceados.</p></details>`;
  modal(`<div class="pc-cria aba-${r.aba}" style="--ec:${ELEM[r.el].c}">
    <small class="kicker">${editando ? 'Seu protagonista' : 'Crie seu protagonista'}</small>
    <div class="pc-topo"><div class="pc-prev${pint ? ' pint' : ''}" id="pcPrev">${prev}</div>
      <div class="pc-id"><label class="pc-l" for="pcNome">Nome <small class="pc-conta">· é o nome da sua conta</small></label>
        <input id="pcNome" class="pc-nome" maxlength="${PROT_CFG.nomeMax}" value="${r.nome.replace(/"/g, '')}" placeholder="Seu nome" autocomplete="off"
          oninput="protRascunho.nome=this.value">
        <div class="pc-res"><b>${CLASSES[r.cls]}</b> · ${elTag(r.el)}<br><small>Linha ${ROW_NAME[CLASS_ROW[r.cls]]}</small></div>
        ${pint ? '' : '<small class="pc-dica pc-gesto">Arraste para girar · pinça ou roda para aproximar</small>'}</div></div>
    <div class="pc-abas ${editando ? 'quatro' : ''}"><button class="${r.aba === 'id' ? 'on' : ''}" onclick="protAba('id')">Identidade</button><button class="${r.aba === 'ap' ? 'on' : ''}" onclick="protAba('ap')">Aparência</button>${editando ? `<button class="${r.aba === 'ar' ? 'on' : ''}" onclick="protAba('ar')">Armadura</button><button class="${r.aba === 'pr' ? 'on' : ''}" onclick="protAba('pr')">Progresso</button>` : ''}</div>
    <div class="pc-corpo">${r.aba === 'ap' ? painelAparencia() : r.aba === 'pr' ? painelProgresso() : r.aba === 'ar' ? painelArmadura() : ident}</div>
    ${msg ? `<div class="pc-erro">${msg}</div>` : ''}
    <div class="row pc-acoes"><button class="btn" onclick="cancelarCriacaoProtagonista()">${editando ? 'Cancelar' : 'Agora não'}</button>
      <button class="btn gold" onclick="confirmarCriacaoProtagonista()">${editando ? 'Salvar' : 'Confirmar'}</button></div></div>`);
  montarPrevia3D();
  const i = $('pcNome'); if (i && !editando && !r.nome && r.aba === 'id' && innerWidth > 700) i.focus();
}
function confirmarCriacaoProtagonista(){
  const r = protRascunho; if (!r) return;
  let res;
  if (S.protagonista){   /* edição: troca atômica (nome, classe, elemento, aparência) */
    const v = validarNomeProtagonista(r.nome); if (!v.ok){ desenharCriacaoProtagonista(v.msg); return; }
    if (typeof BT !== 'undefined' && BT && !BT.over){ desenharCriacaoProtagonista('Não é possível trocar durante uma batalha.'); return; }
    const el0 = S.protagonista.el;
    res = trocarProtagonista('el', r.el); if (res.ok) res = trocarProtagonista('cls', r.cls);
    if (res.ok){ S.protagonista.nome = v.nome; S.protagonista.aparencia = limparAparencia(r.ap); }   /* tudo ou nada */
    else if (S.protagonista.el !== el0) trocarProtagonista('el', el0);
  } else {
    res = criarProtagonista({nome:r.nome, cls:r.cls, el:r.el, aparencia:r.ap});
    if (res.ok){ const e = colocarProtagonistaNaEquipe(); if (e.saiu) setTimeout(() => toast(`${C(e.saiu).n} saiu da equipe para abrir vaga`), 400); }
  }
  if (!res.ok){ desenharCriacaoProtagonista(res.msg); return; }
  S.nick = S.protagonista.nome; S.perfil = S.perfil || {}; S.perfil.conta = S.perfil.conta || {tipo:'local', criada:Date.now()};   /* v0.94: o nome do protagonista é o nome da conta */
  save(); closeModal(); if (typeof renderAll === 'function') renderAll(); if (typeof prot2dAtualizar === 'function') prot2dAtualizar();
  toast(`✦ ${C(PROT_ID).n} pronto para a batalha`);
  const f = protDepois; protDepois = null; protRascunho = null; if (f) f();
}
function cancelarCriacaoProtagonista(){   /* "Agora não" no 1º acesso segue para os avisos de sempre; vindo da História, não inicia a luta */
  const f = typeof depoisDaAbertura === 'function' && protDepois === depoisDaAbertura ? protDepois : null;
  protDepois = null; protRascunho = null; closeModal(); if (f) f();
}
/* a regra da História: sem o protagonista a luta não começa; explica o motivo e oferece a correção */
function avisoProtagonistaHistoria(motivo, continuar){
  if (motivo === 'criar'){
    modal(`<div class="pc-aviso"><small class="kicker">História</small><h3>Falta o seu protagonista</h3>
      <p>As lutas da História exigem o seu protagonista na equipe (ele + 5 aliados). Crie-o agora: leva menos de um minuto e nada do seu progresso muda.</p>
      <div class="row pc-acoes"><button class="btn" onclick="closeModal()">Voltar</button>
        <button class="btn gold" onclick="abrirCriacaoProtagonista(${continuar ? 'protContinuar' : 'null'})">✦ Criar protagonista</button></div></div>`);
  } else {
    const linha = ROW_NAME[CLASS_ROW[C(PROT_ID).cls]];
    modal(`<div class="pc-aviso"><small class="kicker">História</small><h3>${C(PROT_ID).n} precisa estar na equipe</h3>
      <p>Nas lutas da História o protagonista é obrigatório. Ele entra na linha <b>${linha}</b>; se ela estiver cheia, sai o aliado mais fraco dessa linha.</p>
      <div class="row pc-acoes"><button class="btn" onclick="closeModal();BT_RETURN='historia';openScreen('equipe')">Ajustar equipe</button>
        <button class="btn gold" onclick="colocarProtagonistaUI()">Colocar e lutar</button></div></div>`);
  }
  protContinuar = continuar || null;
}
let protContinuar = null;
function colocarProtagonistaUI(){
  const r = colocarProtagonistaNaEquipe(); if (!r.ok){ toast('Não foi possível colocar o protagonista nesta formação.'); return; }
  save(); closeModal(); if (r.saiu) toast(`${C(r.saiu).n} saiu da equipe para abrir vaga`);
  const f = protContinuar; protContinuar = null; if (f) f();
}

/* ---------- etapa D: aba Progresso (maestrias e árvore de habilidades) ---------- */
const PROT_EF_TXT = {hp:v => `+${(v * 100).toFixed(0)}% vida`, atk:v => `+${(v * 100).toFixed(0)}% ataque`, def:v => `+${(v * 100).toFixed(0)}% defesa`,
  crit:v => `+${(v * 100).toFixed(1).replace('.0', '')}% crítico`, spd:v => `+${v} velocidade`};
const efTxt = ef => Object.entries(ef).map(([k, v]) => PROT_EF_TXT[k](v)).join(' · ');
function barraMaestria(rot, m){
  const max = m.n >= PROT_CFG.maestria.nivelMax, need = xpMaestria(m.n), pc = max ? 100 : Math.round(m.xp / need * 100);
  return `<div class="pm-m"><div class="pm-mt"><b>${rot}</b><span>Nível ${m.n}${max ? ' (máx.)' : ''}</span></div>
    <div class="pm-bar"><i style="width:${pc}%"></i></div><small>${max ? 'Maestria completa' : `${m.xp} / ${need} XP`}</small></div>`;
}
function painelProgresso(){
  const p = S.protagonista; if (!p) return '<p class="pc-dica">Crie o protagonista para ganhar maestrias e abrir habilidades.</p>';
  const M = p.maestrias, pt = pontosProtagonista(), ab = p.habilidades.abertas;
  const ramos = [...new Set(PROT_ARVORE.map(n => n.ramo))];
  const no = n => { const aberto = ab.includes(n.id), pode = !aberto && n.req.every(r => ab.includes(r)) && pt.livres >= custoNo(n);
    const bloq = !aberto && !n.req.every(r => ab.includes(r));
    return `<button class="pm-no ${aberto ? 'on' : pode ? 'pode' : bloq ? 'bloq' : ''}" ${aberto ? 'disabled' : ''} onclick="protAbrirNo('${n.id}')"
      title="${n.req.length ? 'Requer: ' + n.req.map(r => protNo(r).n).join(', ') : ''}"><b>${n.n}</b><small>${efTxt(n.ef)}</small><em>${aberto ? 'aberta' : custoNo(n) + ' pt'}</em></button>`; };
  return `<div class="pm-ms">${barraMaestria('Classe · ' + CLASSES[p.cls], M.cls[p.cls])}${barraMaestria('Elemento · ' + ELEM[p.el].n, M.el[p.el])}</div>
    <details class="pc-info"><summary>Todas as maestrias</summary><div class="pm-todas">
      ${Object.keys(CLASSES).map(k => `<span>${CLASSES[k]} <b>${M.cls[k].n}</b></span>`).join('')}${Object.keys(ELEM).map(k => `<span>${ELEM[k].n} <b>${M.el[k].n}</b></span>`).join('')}</div>
      <p class="pc-prov">Provisório: cada luta com o protagonista dá XP à classe e ao elemento que ele usa; cada nível dá um pequeno bônus. Trocar de classe ou elemento não apaga nada.</p></details>
    ${painelTecnicas(p)}
    <div class="pm-pts"><span>Habilidades · <b>${pt.livres}</b> ponto${pt.livres === 1 ? '' : 's'} livre${pt.livres === 1 ? '' : 's'}</span>
      <button class="pc-rest" onclick="protRedistribuir()" ${ab.length ? '' : 'disabled'}>↺ Redistribuir (grátis)</button></div>
    <div class="pm-arv">${ramos.map(r => `<div class="pm-ramo"><small>${r}</small>${PROT_ARVORE.filter(n => n.ramo === r).map(no).join('')}</div>`).join('')}</div>
    <small class="pc-dica">Pontos: 1 a cada 2 níveis do protagonista (provisório). Valem na hora, fora de luta.</small>`;
}
/* v0.75: técnicas da classe em 3 graus, abertas pela maestria da classe */
function painelTecnicas(p){
  const T = PROT_TECNICAS[p.cls], g = protGrau(p);
  if (!T) return '';
  return `<div class="pm-tec"><small>Técnicas · ${CLASSES[p.cls]}</small>${PROT_GRAUS.map((nv, i) => `<div class="pm-grau ${i <= g ? 'on' : ''}">
    <em>${i <= g ? 'Grau ' + (i + 1) : 'Maestria ' + nv}</em>
    <span title="${T.hab[i].d}"><b>${T.hab[i].n}</b><small>${T.hab[i].d}</small></span>
    <span title="${T.esp[i].d}"><b>${T.esp[i].n}</b><small>${T.esp[i].d}</small></span></div>`).join('')}
    <p class="pc-prov">Cada grau soma o seu golpe ao anterior e encurta a recarga da habilidade. Dano, alcance e recarga ainda são provisórios.</p></div>`;
}
function protAbrirNo(id){ const r = abrirNoProtagonista(id); if (!r.ok){ toast(r.msg); return; } save(); desenharCriacaoProtagonista(); }
function protRedistribuir(){ const r = redistribuirProtagonista(); if (!r.ok){ if (r.msg) toast(r.msg); return; } save(); desenharCriacaoProtagonista(); }

/* ---------- etapa E: aba Armadura (Estágio da Armadura, forja e transmog) ---------- */
function painelArmadura(){
  const p = S.protagonista; if (!p) return '<p class="pc-dica">Crie o protagonista para forjar a armadura.</p>';
  const a = p.armadura, ids = PROT_EST_IDS(), i = ids.indexOf(a.estagio), bon = PROT_ESTAGIO[a.estagio].bonus, ck = checarForjaEstagio();
  const trilha = PROT_CFG.estagios.map((e, k) => `<span class="pa-est ${k === i ? 'on' : a.liberados.includes(e.id) ? 'lib' : ''}">${e.n}</span>`).join('');
  const tem = (ok, txt) => `<span class="${ok ? '' : 'falta'}">${txt}</span>`, lvl = (S.owned[PROT_ID] || {}).lvl || 1;
  /* custo item a item (tem / precisa) e comparação dos atributos antes → depois da forja */
  const custo = ck.fim ? '' : `<div class="pa-custo">${tem(lvl >= ck.R.nivel, `Nível ${lvl}/${ck.R.nivel}`)}${tem(S.gold >= ck.R.gold, `${fmt(ck.R.gold)} dracmas`)}${Object.entries(ck.R.mats).map(([m, q]) => tem((S.inv[m] || 0) >= q, `${MATERIAIS[m].n} ${fmt(S.inv[m] || 0)}/${q}`)).join('')}</div>
    <div class="pa-comp">${protComparaForja(ck.id)}</div>`;
  const vis = a.visual || {};
  const linha = pc => { const v = vis[pc.id] || 'atual';
    return `<label class="pa-peca"><span>${pc.n}</span><select onchange="protVisual('${pc.id}',this.value)">
      <option value="atual" ${v === 'atual' ? 'selected' : ''}>Atual (${estagioN(a.estagio)})</option>
      ${a.liberados.filter(x => x !== a.estagio).map(x => `<option value="${x}" ${v === x ? 'selected' : ''}>${estagioN(x)}</option>`).join('')}
      <option value="oculto" ${v === 'oculto' ? 'selected' : ''}>Oculta</option></select></label>`; };
  return `<div class="pa-topo"><small class="pc-l">Estágio da Armadura</small><b>${estagioN(a.estagio)}</b>
      <small>${bon ? `+${Math.round(bon * 100)}% vida, ataque e defesa` : 'Sem bônus'} <i class="pc-prov">(provisório)</i></small></div>
    <div class="pa-trilha">${trilha}</div>
    ${ck.fim ? '<p class="pc-dica">A armadura chegou ao último estágio.</p>' : `<button class="btn gold pa-forjar" ${ck.ok ? '' : 'disabled'} onclick="protForjar()">⚒ Forjar ${estagioN(ck.id)}</button>${custo}
      ${ck.ok ? '' : `<small class="pc-dica">${ck.msg}</small>`}`}
    <details class="pc-info"><summary>Visual das peças (transmog)</summary>
      <div class="pa-pecas">${PROT_CFG.pecas.map(linha).join('')}</div>
      <p class="pc-prov">Cada peça pode mostrar qualquer estágio já liberado, ou ficar oculta. O bônus é sempre o do estágio atual.</p></details>
    ${painelAprimorar()}`;
}
/* etapa F: aprimoramento individual — cada peça tem nível próprio, separado do estágio e da aparência */
function painelAprimorar(){
  const lim = limitePeca(), nomes = {hp:'vida', atk:'ataque', def:'defesa'};
  const linha = pc => { const n = nivelPeca(pc.id), ef = PROT_APRIMORA.efeito[pc.id], ck = checarAprimoramento(pc.id);
    const efx = Object.entries(ef).map(([k, v]) => `+${(v * 100).toFixed(1).replace('.0', '')}% ${nomes[k]}`).join(', ');
    const custo = ck.max ? '<small>Limite do estágio</small>' : `<small class="pa-custo">${(S.gold || 0) >= ck.c.gold ? '' : '<span class="falta">'}${fmt(ck.c.gold)} dracmas${(S.gold || 0) >= ck.c.gold ? '' : '</span>'} · ${Object.entries(ck.c.mats).map(([m, q]) => `<span class="${(S.inv[m] || 0) >= q ? '' : 'falta'}">${MATERIAIS[m].n} ${fmt(S.inv[m] || 0)}/${q}</span>`).join('')}</small>`;
    return `<div class="pa-apr"><span class="pa-apr-n"><b>${pc.n}</b> <small>+${n}/${lim}</small><small class="pa-apr-ef">${efx} por nível</small></span>
      ${custo}<button class="btn sm" ${ck.ok ? '' : 'disabled'} title="${ck.msg || 'Aprimorar'}" onclick="protAprimorar('${pc.id}')">+</button></div>`; };
  return `<details class="pc-info"><summary>Aprimorar peças</summary>
    <div class="pa-aprs">${PROT_CFG.pecas.map(linha).join('')}</div>
    <p class="pc-prov">Cada peça sobe de nível sozinha, até +${lim} neste estágio (o teto sobe ao forjar). Valores provisórios.</p></details>`;
}
function protAprimorar(id){ const fp = fotoPoder('protagonista'); const r = aprimorarPeca(id); if (!r.ok){ toast(r.msg); return; } save(); if (!faixaPoder('protagonista', fp)) toast(`⬆ Peça aprimorada: +${r.n}`); desenharCriacaoProtagonista(); }
function protForjar(){ const fp = fotoPoder('protagonista'); const r = forjarEstagio(); if (!r.ok){ toast(r.msg); return; } save(); prot2dAtualizar(); toast(`⚒ Armadura forjada: ${estagioN(r.id)}`); faixaPoder('protagonista', fp); desenharCriacaoProtagonista(); }
function protVisual(peca, v){ const r = trocarVisualPeca(peca, v); if (!r.ok){ toast(r.msg); return; } save(); prot2dAtualizar(); desenharCriacaoProtagonista(); }
/* atributos do protagonista agora e com o estágio seguinte (simulado sem gravar nada) */
function protComparaForja(id){
  const a = S.protagonista.armadura, ant = a.estagio, h0 = heroStats(PROT_ID); let h1;
  try { a.estagio = id; h1 = heroStats(PROT_ID); } finally { a.estagio = ant; }
  return [['Vida', 'hp'], ['Ataque', 'atk'], ['Defesa', 'def']].map(([n, k]) => `<span>${n} <b>${fmt(h0[k])}</b> → <b class="pa-mais">${fmt(h1[k])}</b></span>`).join('');
}
