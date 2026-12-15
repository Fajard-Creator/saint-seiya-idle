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
  /* nome do especial enquanto não houver os definitivos (marcado como provisório na interface) */
  especial:{tanque:'Muralha do Escolhido', guerreiro:'Golpe do Escolhido', assassino:'Lâmina do Escolhido',
            arqueiro:'Flecha do Escolhido', mago:'Arcano do Escolhido', curandeiro:'Prece do Escolhido'},
};
/* aparência: parâmetros do editor (etapa C). Os valores são índices/escalas, não arte. */
const PROT_APARENCIA = {
  corpo:['a', 'b'],
  peles:['#f3d3b4', '#e8bf98', '#d9a878', '#c99568', '#a87048', '#7d4f2e', '#5a3820', '#3e2614'],
  cabelos:['#151010', '#2a1a10', '#4a2c16', '#7a4a22', '#a8743a', '#d9b46a', '#c9c2b8', '#8a2a1a'],
  olhos:['#3a2414', '#5a3a1a', '#2f5a3a', '#2f4a6a', '#6a6a72', '#8a6a1a'],
  rostos:10, penteados:8, barbas:6, marcas:6,   /* penteado 7 = raspado; os outros vêm do modelo 3D (js/data/protagonista3d.js) */
};
function aparenciaPadrao(){ return {corpo:'a', altura:.5, porte:.5, rosto:0, pele:2, olhos:0, cabelo:0, corCabelo:1, barba:0, marca:0}; }
/* aparência sempre dentro das opções (save antigo, valor estranho ou editado à mão não quebra o modelo 3D) */
function limparAparencia(a){
  const A = PROT_APARENCIA, o = Object.assign(aparenciaPadrao(), a && typeof a === 'object' ? a : {}), d = aparenciaPadrao();
  const int = (v, n, p) => Number.isInteger(v) && v >= 0 && v < n ? v : p;
  const fr = (v, p) => typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, v)) : p;
  return {corpo:A.corpo.includes(o.corpo) ? o.corpo : d.corpo, altura:fr(o.altura, d.altura), porte:fr(o.porte, d.porte),
    rosto:int(o.rosto, A.rostos, d.rosto), pele:int(o.pele, A.peles.length, d.pele), olhos:int(o.olhos, A.olhos.length, d.olhos),
    cabelo:int(o.cabelo, A.penteados, d.cabelo), corCabelo:int(o.corCabelo, A.cabelos.length, d.corCabelo),
    barba:int(o.barba, A.barbas, d.barba), marca:int(o.marca, A.marcas, d.marca)};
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
  a.pecas = a.pecas || {}; a.visual = a.visual || {};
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
  const ap = p.aparencia || aparenciaPadrao(), chave = [p.nome, p.cls, p.el, ap.pele, ap.corCabelo].join('|');
  if (_protC && _protChave === chave) return _protC;
  _protChave = chave;
  return _protC = {id:PROT_ID, n:p.nome || 'Protagonista', cls:p.cls, el:p.el, r:PROT_CFG.raridadeCalculo, prot:true,
    hair:PROT_APARENCIA.cabelos[ap.corCabelo] || PROT_APARENCIA.cabelos[1], skin:PROT_APARENCIA.peles[ap.pele] || PROT_APARENCIA.peles[2],
    art:null, skill:PROT_CFG.especial[p.cls], lore:'(Texto provisório) O guerreiro criado por você.'};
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
    const ocup = slots.map((r, k) => r === linha ? k : -1).filter(k => k >= 0).sort((a, b) => charPower(S.team[a]) - charPower(S.team[b]));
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
