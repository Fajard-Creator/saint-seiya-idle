/* =========================================================
   PROTAGONISTA (Adendo V3.1 — etapa B: dados, save e formação da História)
   O guerreiro criado pelo jogador. NÃO é herói do gacha: não está no ROSTER, não pode ser
   invocado, não gera cópias nem fragmentos. Tem ID permanente ('protagonista') e entra no
   save em S.protagonista (estrutura versionada) + S.owned.protagonista (nível, equipamento).
   Narrativa: NADA de origem, linhagem, destino, nome canônico ou falas finais — só infraestrutura.
   Todo número aqui é PROVISÓRIO e configurável (o adendo proíbe inventar valores definitivos).
   ========================================================= */
const PROT_ID = 'protagonista';
const PROT_VERSAO = 1;   /* versão da estrutura S.protagonista (migração própria em migrarProtagonista) */
const PROT_CFG = {
  provisorio:true,
  nomeMin:2, nomeMax:16,
  /* o cálculo de atributos do jogo usa a raridade; o protagonista NÃO tem raridade (o adendo usa
     "Estágio da Armadura"), então usa uma referência interna fixa até a etapa E ligar os estágios. */
  raridadeCalculo:'epico',
  classePadrao:'guerreiro', elementoPadrao:'fogo',
  /* nível inicial: o da média da equipe atual (quem já joga não recebe um herói nível 1 obrigatório) */
  nivelMinimo:1,
  maestria:{nivelMax:20, xpBase:100},   /* provisório: a curva definitiva virá com a etapa D */
  /* seis estágios da armadura — NÃO são raridade; cada um terá modelo 3D próprio (etapa E) */
  estagios:[
    {id:'comum', n:'Comum'}, {id:'incomum', n:'Incomum'}, {id:'raro', n:'Raro'},
    {id:'epico', n:'Épico'}, {id:'lendario', n:'Lendário'}, {id:'mitico', n:'Mítico'},
  ],
  /* peças da armadura do protagonista (separadas dos 6 espaços de equipamento comuns) */
  pecas:[
    {id:'arma', n:'Arma'}, {id:'elmo', n:'Elmo'}, {id:'peitoral', n:'Peitoral'}, {id:'ombreiras', n:'Ombreiras'},
    {id:'manoplas', n:'Manoplas'}, {id:'cinto', n:'Cinto'}, {id:'botas', n:'Botas'}, {id:'capa', n:'Capa'},
  ],
  /* v0.75: nomes de reserva; os nomes de verdade vêm de PROT_TECNICAS (3 graus por classe, no fim do arquivo) */
  especial:{tanque:'Muralha do Escolhido', guerreiro:'Golpe do Escolhido', assassino:'Lâmina do Escolhido',
            arqueiro:'Flecha do Escolhido', mago:'Arcano do Escolhido', curandeiro:'Prece do Escolhido'},
  /* nome da habilidade na Ascensão 3D (o efeito é o do kit da classe); provisório, como o especial */
  habilidade:{tanque:'Tremor do Escolhido', guerreiro:'Giro do Escolhido', assassino:'Passo do Escolhido',
            arqueiro:'Chuva do Escolhido', mago:'Raio do Escolhido', curandeiro:'Bênção do Escolhido'},
};
/* aparência: parâmetros do editor (etapa C). Os valores são índices/escalas, não arte. */
const PROT_APARENCIA = {
  corpo:['a', 'b'],
  peles:['#f3d3b4', '#e8bf98', '#d9a878', '#c99568', '#a87048', '#7d4f2e', '#5a3820', '#3e2614'],
  cabelos:['#151010', '#2a1a10', '#4a2c16', '#7a4a22', '#a8743a', '#d9b46a', '#c9c2b8', '#8a2a1a'],
  olhos:['#3a2414', '#5a3a1a', '#2f5a3a', '#2f4a6a', '#6a6a72', '#8a6a1a'],
  rostos:10, penteados:8, barbas:8, marcas:6, sardas:3, cicatrizes:5,   /* penteado 7 = raspado; os outros vêm do modelo 3D (js/data/protagonista3d.js) */
};
function aparenciaPadrao(){ return {corpo:'a', altura:.5, porte:.5, rosto:0, pele:2, olhos:0, cabelo:0, corCabelo:1, barba:0, marca:0, olho2:-1, sardas:0, cicatriz:0}; }
/* aparência sempre dentro das opções (save antigo, valor estranho ou editado à mão não quebra o modelo 3D) */
function limparAparencia(a){
  const A = PROT_APARENCIA, o = Object.assign(aparenciaPadrao(), a && typeof a === 'object' ? a : {}), d = aparenciaPadrao();
  const int = (v, n, p) => Number.isInteger(v) && v >= 0 && v < n ? v : p;
  const fr = (v, p) => typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, v)) : p;
  return {corpo:A.corpo.includes(o.corpo) ? o.corpo : d.corpo, altura:fr(o.altura, d.altura), porte:fr(o.porte, d.porte),
    rosto:int(o.rosto, A.rostos, d.rosto), pele:int(o.pele, A.peles.length, d.pele), olhos:int(o.olhos, A.olhos.length, d.olhos),
    cabelo:int(o.cabelo, A.penteados, d.cabelo), corCabelo:int(o.corCabelo, A.cabelos.length, d.corCabelo),
    barba:int(o.barba, A.barbas, d.barba), marca:int(o.marca, A.marcas, d.marca),
    olho2:o.olho2 === -1 ? -1 : int(o.olho2, A.olhos.length, d.olho2), sardas:int(o.sardas, A.sardas, d.sardas), cicatriz:int(o.cicatriz, A.cicatrizes, d.cicatriz)};   /* etapa F: heterocromia (-1 = olhos iguais), sardas, cicatriz */
}
function maestriasPadrao(){
  const m = {cls:{}, el:{}};
  Object.keys(CLASSES).forEach(k => m.cls[k] = {n:1, xp:0});
  Object.keys(ELEM).forEach(k => m.el[k] = {n:1, xp:0});
  return m;
}
/* estrutura completa com valores seguros (usada na criação e para completar saves antigos/parciais) */
function protagonistaPadrao(){
  return {v:PROT_VERSAO, id:PROT_ID, nome:'', criado:0, cls:PROT_CFG.classePadrao, el:PROT_CFG.elementoPadrao,
    aparencia:aparenciaPadrao(), maestrias:maestriasPadrao(), habilidades:{pontos:0, abertas:[]},
    armadura:{estagio:'comum', liberados:['comum'], pecas:{}, visual:{}}};
}
/* idempotente: completa o que faltar e corrige valores inválidos, sem apagar nada que exista */
function migrarProtagonista(p){
  if (!p || typeof p !== 'object') return null;
  const d = protagonistaPadrao();
  if (typeof p.nome !== 'string') p.nome = '';
  if (!CLASSES[p.cls]) p.cls = d.cls;
  if (!ELEM[p.el]) p.el = d.el;
  p.aparencia = limparAparencia(p.aparencia);
  const m = p.maestrias = p.maestrias || {};
  ['cls', 'el'].forEach(t => { m[t] = m[t] || {}; Object.keys(d.maestrias[t]).forEach(k => { const x = m[t][k];
    m[t][k] = x && typeof x === 'object' ? {n:Math.max(1, +x.n || 1), xp:Math.max(0, +x.xp || 0)} : {n:1, xp:0}; }); });
  p.habilidades = p.habilidades || {}; if (!Array.isArray(p.habilidades.abertas)) p.habilidades.abertas = []; if (!(p.habilidades.pontos >= 0)) p.habilidades.pontos = 0;
  const a = p.armadura = p.armadura || {}, ids = PROT_CFG.estagios.map(e => e.id);
  if (!ids.includes(a.estagio)) a.estagio = 'comum';
  a.liberados = Array.isArray(a.liberados) ? a.liberados.filter(x => ids.includes(x)) : [];
  if (!a.liberados.includes('comum')) a.liberados.unshift('comum');
  if (!a.liberados.includes(a.estagio)) a.liberados.push(a.estagio);
  a.pecas = a.pecas && typeof a.pecas === 'object' ? a.pecas : {}; a.visual = a.visual || {};
  for (const k of Object.keys(a.pecas)){ const n = Math.floor(+a.pecas[k]); if (!PROT_CFG.pecas.some(x => x.id === k) || !(n > 0)) delete a.pecas[k]; else a.pecas[k] = Math.min(60, n); }   /* aprimoramento por peça (etapa F) */
  if (!p.criado) p.criado = 0;
  p.id = PROT_ID; p.v = PROT_VERSAO;
  return p;
}
/* chamado em todo carregamento (estado.js): S.protagonista = null significa "ainda não criado" */
function prepararProtagonista(s){
  if (s.protagonista === undefined) s.protagonista = null;
  if (s.protagonista){
    s.protagonista = migrarProtagonista(s.protagonista);
    if (!s.owned[PROT_ID]) s.owned[PROT_ID] = {lvl:PROT_CFG.nivelMinimo, stars:1, eq:{}};
  } else if (s.owned && s.owned[PROT_ID]) delete s.owned[PROT_ID];   /* registro órfão: sem identidade não há protagonista */
  return s;
}
const temProtagonista = () => !!(S && S.protagonista && S.owned[PROT_ID]);
function nivelInicialProtagonista(){
  const l = (S.team || []).filter(c => c && c !== PROT_ID && S.owned[c]).map(c => S.owned[c].lvl);
  return Math.max(PROT_CFG.nivelMinimo, l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : PROT_CFG.nivelMinimo);
}
function validarNomeProtagonista(nome){
  const n = String(nome || '').replace(/\s+/g, ' ').trim();
  if (n.length < PROT_CFG.nomeMin) return {ok:false, msg:`O nome precisa de pelo menos ${PROT_CFG.nomeMin} letras.`};
  if (n.length > PROT_CFG.nomeMax) return {ok:false, msg:`O nome pode ter até ${PROT_CFG.nomeMax} letras.`};
  if (/[<>"'`&]/.test(n)) return {ok:false, msg:'Use só letras, números e espaços.'};
  if (ROSTER.some(c => c.n.toLowerCase() === n.toLowerCase())) return {ok:false, msg:'Esse nome já pertence a um herói do jogo.'};
  return {ok:true, nome:n};
}
/* criação ATÔMICA: valida tudo antes; só então grava identidade + registro de nível */
function criarProtagonista(dados = {}){
  const v = validarNomeProtagonista(dados.nome); if (!v.ok) return v;
  const cls = dados.cls || PROT_CFG.classePadrao, el = dados.el || PROT_CFG.elementoPadrao;
  if (!CLASSES[cls]) return {ok:false, msg:'Classe inválida.'};
  if (!ELEM[el]) return {ok:false, msg:'Elemento inválido.'};
  const p = protagonistaPadrao();
  p.nome = v.nome; p.cls = cls; p.el = el; p.criado = Date.now();
  if (dados.aparencia) p.aparencia = limparAparencia(dados.aparencia);
  const lvl = S.owned[PROT_ID] ? S.owned[PROT_ID].lvl : nivelInicialProtagonista();
  S.protagonista = migrarProtagonista(p);
  S.owned[PROT_ID] = S.owned[PROT_ID] || {lvl, stars:1, eq:{}, copias:0, cartas:[null, null, null, null, null]};
  return {ok:true};
}
/* troca de classe/elemento: grátis fora de combate, bloqueada em luta, atômica e sem perder progresso
   (as maestrias de cada classe/elemento ficam guardadas). A tela vem na etapa D. */
function trocarProtagonista(campo, valor){
  if (!temProtagonista()) return {ok:false, msg:'Crie o protagonista primeiro.'};
  if (typeof BT !== 'undefined' && BT && !BT.over) return {ok:false, msg:'Não é possível trocar durante uma batalha.'};
  if (campo === 'cls' ? !CLASSES[valor] : campo === 'el' ? !ELEM[valor] : true) return {ok:false, msg:'Opção inválida.'};
  const antes = S.team.slice();
  S.protagonista[campo] = valor;
  if (campo === 'cls'){   /* mudou de linha: reposiciona sem tirar ninguém que caiba */
    S.team = arrangeTeam(antes);
    if (antes.includes(PROT_ID) && !S.team.includes(PROT_ID)) colocarProtagonistaNaEquipe();
  }
  return {ok:true};
}
/* o "personagem" que o resto do jogo lê via C('protagonista') */
let _protC = null, _protChave = '';
function protagonistaC(){
  const p = S && S.protagonista; if (!p) return null;
  const ap = p.aparencia || aparenciaPadrao(), art = typeof prot2dArte === 'function' ? prot2dArte() : null, chave = [p.nome, p.cls, p.el, ap.pele, ap.corCabelo, art].join('|');
  if (_protC && _protChave === chave) return _protC;
  _protChave = chave;
  return _protC = {id:PROT_ID, n:p.nome || 'Protagonista', cls:p.cls, el:p.el, r:PROT_CFG.raridadeCalculo, prot:true,
    hair:PROT_APARENCIA.cabelos[ap.corCabelo] || PROT_APARENCIA.cabelos[1], skin:PROT_APARENCIA.peles[ap.pele] || PROT_APARENCIA.peles[2],
    art, skill:protTecnica('esp', p).n, lore:'Sem linhagem divina nem profecia, ergueu-se das cinzas de Micenas quando os deuses se calaram. Cada vitória escreve a lenda que nenhum oráculo previu.'};
}
/* ---------- formação: obrigatório SOMENTE na História ---------- */
const protagonistaNaEquipe = () => S.team.includes(PROT_ID);
/* coloca na linha da classe dele; se a linha estiver cheia, sai o aliado mais fraco DAQUELA linha */
function colocarProtagonistaNaEquipe(){
  if (!temProtagonista()) return {ok:false};
  if (protagonistaNaEquipe()) return {ok:true, saiu:null};
  const slots = formSlots(curForm()), linha = CLASS_ROW[C(PROT_ID).cls];
  let i = slots.findIndex((r, k) => r === linha && !S.team[k]), saiu = null;
  if (i < 0){
    /* v1.29: nunca tira o ÚNICO tanque da equipe se houver outra opção na linha (a 1ª luta perdia o Leandros) */
    const tanques = S.team.filter(c => c && C(c).cls === 'tanque').length;
    const protege = k => (C(S.team[k]).cls === 'tanque' && tanques <= 1) ? 1 : 0;
    const ocup = slots.map((r, k) => r === linha ? k : -1).filter(k => k >= 0).sort((a, b) => protege(a) - protege(b) || charPower(S.team[a]) - charPower(S.team[b]));
    i = ocup[0]; saiu = S.team[i];
  }
  if (i == null || i < 0) return {ok:false};
  S.team[i] = PROT_ID;
  return {ok:true, saiu};
}
/* verificação antes de uma luta da História: {ok} ou {ok:false, motivo:'criar'|'equipe'} */
function checarProtagonistaHistoria(){
  if (!temProtagonista()) return {ok:false, motivo:'criar'};
  if (!protagonistaNaEquipe()) return {ok:false, motivo:'equipe'};
  return {ok:true};
}

/* ---------- etapa D: maestrias com XP e árvore de habilidades (TODOS os números são provisórios) ---------- */
/* XP por luta para a maestria da classe E do elemento atuais; a curva é xpBase × nível. */
const PROT_MAESTRIA = {xpVitoria:20, xpDerrota:6, porNivel:{cls:{atk:.005, hp:.005}, el:{atk:.004, def:.004}}};
/* árvore: 4 ramos de 3 nós + 2 nós de cruzamento; custo em pontos; req = nós que precisam estar abertos.
   Os pontos vêm do nível do protagonista (1 a cada 2 níveis — provisório). Nomes são de interface, não de história. */
const PROT_ARVORE = [
  {id:'vig1', ramo:'Vigor', n:'Vigor I', ef:{hp:.03}, req:[]},
  {id:'vig2', ramo:'Vigor', n:'Vigor II', ef:{hp:.04}, req:['vig1']},
  {id:'vig3', ramo:'Vigor', n:'Vigor III', ef:{hp:.05}, req:['vig2'], custo:2},
  {id:'for1', ramo:'Força', n:'Força I', ef:{atk:.03}, req:[]},
  {id:'for2', ramo:'Força', n:'Força II', ef:{atk:.04}, req:['for1']},
  {id:'for3', ramo:'Força', n:'Força III', ef:{atk:.05}, req:['for2'], custo:2},
  {id:'gua1', ramo:'Guarda', n:'Guarda I', ef:{def:.03}, req:[]},
  {id:'gua2', ramo:'Guarda', n:'Guarda II', ef:{def:.04}, req:['gua1']},
  {id:'gua3', ramo:'Guarda', n:'Guarda III', ef:{def:.05}, req:['gua2'], custo:2},
  {id:'pre1', ramo:'Precisão', n:'Precisão I', ef:{crit:.01}, req:[]},
  {id:'pre2', ramo:'Precisão', n:'Precisão II', ef:{crit:.015}, req:['pre1']},
  {id:'pre3', ramo:'Precisão', n:'Precisão III', ef:{spd:3}, req:['pre2'], custo:2},
  {id:'mes1', ramo:'Domínio', n:'Domínio da Luta', ef:{atk:.04, hp:.04}, req:['for2', 'vig2'], custo:2},
  {id:'mes2', ramo:'Domínio', n:'Domínio da Defesa', ef:{def:.05, crit:.01}, req:['gua2', 'pre2'], custo:2},
];
const protNo = id => PROT_ARVORE.find(n => n.id === id);
const custoNo = n => n.custo || 1;
function pontosProtagonista(){
  if (!temProtagonista()) return {total:0, gastos:0, livres:0};
  const lvl = S.owned[PROT_ID] ? S.owned[PROT_ID].lvl : 1, total = Math.floor(lvl / 2);
  const gastos = S.protagonista.habilidades.abertas.reduce((a, id) => a + (protNo(id) ? custoNo(protNo(id)) : 0), 0);
  return {total, gastos, livres:Math.max(0, total - gastos)};
}
/* abre um nó: pré-requisitos, pontos e fora de luta; tudo ou nada */
function abrirNoProtagonista(id){
  if (!temProtagonista()) return {ok:false, msg:'Crie o protagonista primeiro.'};
  if (typeof BT !== 'undefined' && BT && !BT.over) return {ok:false, msg:'Não é possível mudar durante uma batalha.'};
  const n = protNo(id), h = S.protagonista.habilidades; if (!n) return {ok:false, msg:'Habilidade desconhecida.'};
  if (h.abertas.includes(id)) return {ok:false, msg:'Já aberta.'};
  const falta = n.req.filter(r => !h.abertas.includes(r)); if (falta.length) return {ok:false, msg:'Abra antes: ' + falta.map(r => protNo(r).n).join(', ') + '.'};
  if (pontosProtagonista().livres < custoNo(n)) return {ok:false, msg:'Pontos insuficientes.'};
  h.abertas.push(id); return {ok:true};
}
/* devolve todos os pontos (grátis, fora de luta) */
function redistribuirProtagonista(){
  if (!temProtagonista()) return {ok:false};
  if (typeof BT !== 'undefined' && BT && !BT.over) return {ok:false, msg:'Não é possível mudar durante uma batalha.'};
  S.protagonista.habilidades.abertas = []; return {ok:true};
}
const xpMaestria = n => PROT_CFG.maestria.xpBase * n;
/* XP para as maestrias da classe e do elemento ATUAIS; devolve as que subiram */
function ganharMaestria(xp){
  if (!temProtagonista() || !(xp > 0)) return [];
  const p = S.protagonista, sub = [];
  [['cls', p.cls], ['el', p.el]].forEach(([t, k]) => {
    const m = p.maestrias[t][k];
    if (m.n >= PROT_CFG.maestria.nivelMax) return;
    m.xp += xp;
    while (m.n < PROT_CFG.maestria.nivelMax && m.xp >= xpMaestria(m.n)){ m.xp -= xpMaestria(m.n); m.n++; sub.push({t, k, n:m.n}); }
    if (m.n >= PROT_CFG.maestria.nivelMax) m.xp = 0;
  });
  return sub;
}
/* depois de cada luta com o protagonista em campo (não conta simulação) */
function protagonistaPosLuta(b, win){
  if (!temProtagonista() || !b || (b.fast && !b.resolvida) || !b.heroes.some(u => u.cid === PROT_ID)) return [];
  const sub = ganharMaestria(win ? PROT_MAESTRIA.xpVitoria : PROT_MAESTRIA.xpDerrota);
  if (sub.length && typeof toast === 'function') setTimeout(() => sub.forEach(s => toast(`✦ Maestria de ${s.t === 'cls' ? CLASSES[s.k] : ELEM[s.k].n}: nível ${s.n}`)), 900);
  return sub;
}
/* bônus nos atributos: maestria da classe e do elemento atuais + nós abertos */
function bonusProtagonista(s){
  if (!temProtagonista()) return s;
  const p = S.protagonista, mc = p.maestrias.cls[p.cls].n - 1, me = p.maestrias.el[p.el].n - 1, M = PROT_MAESTRIA.porNivel;
  const f = {hp:mc * M.cls.hp, atk:mc * M.cls.atk + me * M.el.atk, def:me * M.el.def, crit:0, spd:0};
  const eb = (PROT_ESTAGIO[p.armadura.estagio] || {}).bonus || 0; f.hp += eb; f.atk += eb; f.def += eb;   /* Estágio da Armadura (etapa E, provisório) */
  p.habilidades.abertas.forEach(id => { const n = protNo(id); if (n) for (const k in n.ef) f[k] += n.ef[k]; });
  if (typeof PROT_APRIMORA === 'object') for (const id in PROT_APRIMORA.efeito){ const n = p.armadura.pecas[id] | 0; for (const k in PROT_APRIMORA.efeito[id]) f[k] += n * PROT_APRIMORA.efeito[id][k]; }   /* aprimoramento das peças */
  return Object.assign({}, s, {hp:s.hp * (1 + f.hp), atk:s.atk * (1 + f.atk), def:s.def * (1 + f.def), crit:s.crit + f.crit, spd:s.spd + f.spd});
}

/* ---------- etapa E: Estágio da Armadura (NÃO é raridade), forja e transmog — TODOS os números são provisórios ---------- */
/* bônus sobre vida, ataque e defesa do protagonista; requisito de nível e custo de forja de cada estágio */
const PROT_ESTAGIO = {
  comum:   {bonus:0},
  incomum: {bonus:.04, nivel:8,  gold:6000,   mats:{lingote:3}},
  raro:    {bonus:.09, nivel:18, gold:15000,  mats:{lingote:6, brasa:6}},
  epico:   {bonus:.15, nivel:30, gold:35000,  mats:{lingote:10, brasa:10, refino:6}},
  lendario:{bonus:.22, nivel:45, gold:80000,  mats:{refino:12, estelar:10, centelha:3}},
  mitico:  {bonus:.30, nivel:60, gold:160000, mats:{estelar:20, centelha:8}},
};
const PROT_EST_IDS = () => PROT_CFG.estagios.map(e => e.id);
const estagioN = id => PROT_CFG.estagios.find(e => e.id === id)?.n || id;
function proximoEstagio(){
  if (!temProtagonista()) return null;
  const ids = PROT_EST_IDS(), i = ids.indexOf(S.protagonista.armadura.estagio);
  return i >= 0 && i < ids.length - 1 ? ids[i + 1] : null;
}
/* pode forjar o próximo estágio? devolve o que falta (nível, dracmas, materiais) */
function checarForjaEstagio(){
  const id = proximoEstagio(); if (!id) return {ok:false, fim:true, msg:'A armadura já está no último estágio.'};
  const R = PROT_ESTAGIO[id], lvl = S.owned[PROT_ID] ? S.owned[PROT_ID].lvl : 1, falta = [];
  if (lvl < R.nivel) falta.push(`nível ${R.nivel}`);
  if ((S.gold || 0) < R.gold) falta.push(`${fmt(R.gold - (S.gold || 0))} dracmas`);   /* só o que falta, não o total */
  for (const m in R.mats) if ((S.inv[m] || 0) < R.mats[m]) falta.push(`${R.mats[m] - (S.inv[m] || 0)} ${MATERIAIS[m].n}`);
  return {ok:!falta.length, id, R, falta, msg:falta.length ? 'Falta: ' + falta.join(', ') + '.' : ''};
}
/* forja atômica: confere tudo, desconta tudo e libera o estágio; o visual das peças passa para o novo estágio */
function forjarEstagio(){
  if (!temProtagonista()) return {ok:false, msg:'Crie o protagonista primeiro.'};
  if (typeof BT !== 'undefined' && BT && !BT.over) return {ok:false, msg:'Não é possível forjar durante uma batalha.'};
  const ck = checarForjaEstagio(); if (!ck.ok) return ck;
  S.gold -= ck.R.gold; for (const m in ck.R.mats) S.inv[m] -= ck.R.mats[m];
  const a = S.protagonista.armadura; a.estagio = ck.id; if (!a.liberados.includes(ck.id)) a.liberados.push(ck.id);
  /* o transmog escolhido fica: peças em "atual" já passam a mostrar o estágio novo; as outras mantêm a preferência */
  return {ok:true, id:ck.id};
}
/* transmog: cada peça mostra um estágio LIBERADO ou fica oculta ('oculto'); sem valor = estágio atual */
function trocarVisualPeca(peca, valor){
  if (!temProtagonista() || !PROT_CFG.pecas.some(p => p.id === peca)) return {ok:false, msg:'Peça inválida.'};
  const a = S.protagonista.armadura;
  if (valor !== 'oculto' && valor !== 'atual' && !a.liberados.includes(valor)) return {ok:false, msg:'Estágio ainda não liberado.'};
  if (valor === 'atual') delete a.visual[peca]; else a.visual[peca] = valor;
  return {ok:true};
}
/* o que o modelo 3D mostra: {peca: índice do estágio 0..5, ou -1 oculta} */
function visualArmadura(p){
  p = p || S.protagonista; const ids = PROT_EST_IDS(), vis = {};
  const a = p ? p.armadura : {estagio:'comum', liberados:['comum'], visual:{}};
  PROT_CFG.pecas.forEach(({id}) => { const v = a.visual && a.visual[id];
    vis[id] = v === 'oculto' ? -1 : ids.indexOf(v && a.liberados.includes(v) ? v : a.estagio); });
  return vis;
}

/* ---------- etapa F: aprimoramento individual de cada peça — separado do estágio e da aparência; números PROVISÓRIOS ----------
   Nível máximo da peça = porEstagio × (estágio + 1): Comum +2 … Mítico +12. Forjar o estágio não zera as peças. */
const PROT_APRIMORA = {
  porEstagio:2,
  efeito:{arma:{atk:.008}, elmo:{def:.006}, peitoral:{hp:.008}, ombreiras:{def:.006}, manoplas:{atk:.005}, cinto:{hp:.005}, botas:{def:.004, hp:.002}, capa:{hp:.004}},
  gold:900, mats:['lingote', 'brasa', 'refino', 'estelar', 'centelha'],   /* o material muda a cada 3 níveis */
};
const nivelPeca = id => temProtagonista() ? (S.protagonista.armadura.pecas[id] | 0) : 0;
const limitePeca = () => PROT_APRIMORA.porEstagio * (PROT_EST_IDS().indexOf(S.protagonista.armadura.estagio) + 1);
function custoAprimoraPeca(id){
  const n = nivelPeca(id) + 1, m = PROT_APRIMORA.mats[Math.min(PROT_APRIMORA.mats.length - 1, Math.floor((n - 1) / 3))];
  return {n, gold:PROT_APRIMORA.gold * n, mats:{[m]:1 + Math.floor(n / 2)}};
}
function checarAprimoramento(id){
  if (!temProtagonista() || !PROT_APRIMORA.efeito[id]) return {ok:false, msg:'Peça inválida.'};
  const lim = limitePeca(); if (nivelPeca(id) >= lim) return {ok:false, max:true, msg:`Limite do estágio atual (+${lim}). Forje o próximo estágio para continuar.`};
  const c = custoAprimoraPeca(id), falta = [];
  if ((S.gold || 0) < c.gold) falta.push(`${fmt(c.gold - (S.gold || 0))} dracmas`);
  for (const m in c.mats) if ((S.inv[m] || 0) < c.mats[m]) falta.push(`${c.mats[m] - (S.inv[m] || 0)} ${MATERIAIS[m].n}`);
  return {ok:!falta.length, c, msg:falta.length ? 'Falta: ' + falta.join(', ') + '.' : ''};
}
/* atômico: confere tudo antes de cobrar; bloqueado em batalha */
function aprimorarPeca(id){
  if (typeof BT !== 'undefined' && BT && !BT.over) return {ok:false, msg:'Não é possível aprimorar durante uma batalha.'};
  const ck = checarAprimoramento(id); if (!ck.ok) return ck;
  S.gold -= ck.c.gold; for (const m in ck.c.mats) S.inv[m] -= ck.c.mats[m];
  S.protagonista.armadura.pecas[id] = ck.c.n;
  return {ok:true, n:ck.c.n};
}

/* ---------- v0.75: técnicas próprias de cada classe, em 3 graus (inspiração: progressão por classe dos MMORPGs clássicos) ----------
   O grau sobe com a maestria da CLASSE atual (1, 8 e 15). Cada grau troca o nome e o golpe que se vê na luta.
   Recarga e alcance abaixo são de apresentação e ainda provisórios: o balanço definitivo vem depois. */
const PROT_GRAUS = [1, 8, 15];
const PROT_TECNICAS = {
  tanque:{
    hab:[{n:'Tremor do Escudo', d:'Bate no chão: atordoa em volta, atrai os inimigos e reduz o dano que leva.'},
         {n:'Égide Rochosa', d:'Depois do tremor, fendas empurram longe quem está perto.'},
         {n:'Muralha de Bronze', d:'Um segundo tremor; o grupo fica protegido por um instante.'}],
    esp:[{n:'Salto de Bronze', d:'Salta e abre o chão; o grupo fica protegido.'},
         {n:'Falange Inabalável', d:'O impacto ecoa numa segunda onda em volta.'},
         {n:'Égide dos Imortais', d:'Um último eco cobre a arena inteira.'}]},
  guerreiro:{
    hab:[{n:'Giro de Bronze', d:'Um giro largo que acerta e empurra todos em volta.'},
         {n:'Redemoinho de Lâminas', d:'O giro puxa os inimigos para perto e corta de novo.'},
         {n:'Ciclone de Ares', d:'Um segundo giro, com rastro de fogo.'}],
    esp:[{n:'Corte Partidor', d:'Salta e crava a lâmina no chão.'},
         {n:'Talho do Leão', d:'O impacto ecoa numa segunda onda em volta.'},
         {n:'Sentença de Ares', d:'Um último eco cobre a arena inteira.'}]},
  assassino:{
    hab:[{n:'Passo Sombrio', d:'Dispara para a frente e corta quem estiver na linha.'},
         {n:'Passo de Hermes', d:'Um segundo salto rumo ao inimigo mais próximo.'},
         {n:'Véu da Noite', d:'Três saltos seguidos.'}],
    esp:[{n:'Lâmina Oculta', d:'Duas ondas de cortes em volta; a primeira é sempre crítica.'},
         {n:'Dança das Adagas', d:'Uma terceira onda de cortes.'},
         {n:'Corte do Eclipse', d:'Um último corte cobre a arena inteira.'}]},
  arqueiro:{
    hab:[{n:'Chuva de Flechas', d:'Flechas caem sobre até cinco inimigos.'},
         {n:'Saraivada de Delos', d:'A chuva cai uma segunda vez.'},
         {n:'Tempestade de Prata', d:'Uma terceira chuva.'}],
    esp:[{n:'Flecha Perfurante', d:'Uma flecha enorme que atravessa a fila inteira.'},
         {n:'Flecha do Caçador', d:'Onde ela passa, uma onda fere em volta.'},
         {n:'Disparo Celeste', d:'Um último estouro cobre a arena inteira.'}]},
  mago:{
    hab:[{n:'Raio Arcano', d:'Um raio que salta entre até cinco inimigos.'},
         {n:'Corrente de Éter', d:'Um segundo raio logo em seguida.'},
         {n:'Ira do Éter', d:'Três raios seguidos.'}],
    esp:[{n:'Chuva de Raios', d:'Sete raios caem do céu sobre os inimigos.'},
         {n:'Selo das Encruzilhadas', d:'Um círculo arcano fere em volta depois dos raios.'},
         {n:'Cataclismo Arcano', d:'Um último estouro cobre a arena inteira.'}]},
  curandeiro:{
    hab:[{n:'Bênção Serena', d:'Cura o grupo que está perto.'},
         {n:'Luz do Santuário', d:'A cura é maior.'},
         {n:'Hino da Aurora', d:'Protege também o aliado mais ferido.'}],
    esp:[{n:'Prece Curativa', d:'Levanta quem caiu, cura muito e protege; a luz queima quem está perto.'},
         {n:'Coro de Delfos', d:'Uma segunda onda cura de novo e fere em volta.'},
         {n:'Milagre do Olimpo', d:'Uma última onda cobre a arena inteira.'}]}
};
/* recarga da habilidade em cada grau (fração da base) — provisório */
const PROT_GRAU_CD = [1, .9, .8];
function protGrau(p){
  p = p || (typeof S === 'object' && S && S.protagonista);
  if (!p || !p.maestrias || !p.maestrias.cls || !p.maestrias.cls[p.cls]) return 0;
  const n = p.maestrias.cls[p.cls].n; return n >= PROT_GRAUS[2] ? 2 : n >= PROT_GRAUS[1] ? 1 : 0;
}
function protTecnica(tipo, p){
  p = p || (typeof S === 'object' && S && S.protagonista);
  const cls = p && p.cls || 'guerreiro', T = PROT_TECNICAS[cls] || PROT_TECNICAS.guerreiro;
  return T[tipo][protGrau(p)];
}
