/* =========================================================
   ESTADO
   ========================================================= */
const SAVE_KEY = PERFIL_QA ? 'kleos-qa-v1' : 'agora-herois-v07';   /* chave mantida para não perder saves existentes */
const SAVE_VERSION = 6;
/* v0.9: estruturas de estrelas/cópias, cartas, bilhetes, pontos, pity, benefícios diários e Provação.
   Só acrescenta o que falta; nada existente é apagado (fragmentos antigos continuam valendo). */
function prepararV09(s){
  const I = ECO.inicial;
  Object.values(s.owned || {}).forEach(o => { if (!o.stars) o.stars = 1; if (o.copias == null) o.copias = 0; if (!Array.isArray(o.cartas)) o.cartas = [null, null, null, null, null]; });
  s.inv = s.inv || {}; s.inv.frag = s.inv.frag || {};
  [['bilhetePers', I.bilhetePers], ['bilheteCarta', I.bilheteCarta], ['fragAleat', I.fragAleat], ['bauFrag', I.bauFrag], ['seletorFrag', I.seletorFrag]].forEach(([k, v]) => { if (s.inv[k] == null) s.inv[k] = v; });
  if (!Array.isArray(s.cartas)) s.cartas = I.cartas.map(id => novaCarta(id));
  s.pontos = s.pontos || {personagem:0, carta:0}; s.pity = s.pity || {}; s.bannerDia = s.bannerDia || {};
  s.historicoInv = s.historicoInv || []; s.relogio = s.relogio || {ult:0}; s.transacoes = s.transacoes || {};
  return s;
}
/* migrações: MIGRATIONS[n] leva um save da versão n para n+1 */
const MIGRATIONS = {
  5: s => {
    // Raridade vem do catálogo. Somente normalizar caches das fichas,
    // nunca o histórico, os contadores, as cópias ou o equipamento.
    for(const id of ['hercules','perseu']){
      const ficha=s.owned?.[id];
      if(ficha?.r==='mitico')ficha.r='lendario';
      if(ficha?.cat==='lendaria')delete ficha.cat;
    }
    return s;
  },
  1: s => { /* v1 → v2: grafia Primevo [v0.7] e versão registrada */
    (s.storage || []).forEach(it => { if (it.r === 'primervo') it.r = 'primevo'; });
    return s; },
  2: s => { /* v2 → v3: perfil do jogador (avatar, moldura, título, conquistas) */
    if (!s.perfil) s.perfil = perfilPadrao(s);
    return s; },
  3: s => prepararV09(s), /* v3 → v4: sistemas da v0.9 */
  4: s => { /* v4 → v5 (Adendo V3.1): campo do protagonista; null = ainda não criado (a criação é oferecida antes da próxima luta da História) */
    if (s.protagonista === undefined) s.protagonista = null;
    return s; },
};
function migrateSave(s){
  if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Error('save inválido: esperado um objeto');   /* load() guarda cópia e recomeça */
  let v = s.v || 1;
  while (v < SAVE_VERSION){ const m = MIGRATIONS[v]; if (m) s = m(s) || s; v++; }
  if (s.inv) Object.keys(s.inv).forEach(k => { if (typeof s.inv[k] === "number" && !isFinite(s.inv[k])) s.inv[k] = 0; });
  ['gold', 'gems'].forEach(k => { if (k in s){ s[k] = Number(s[k]); if (!isFinite(s[k]) || s[k] < 0) s[k] = 0; } });   /* v1.38: dracmas salvas como texto viravam concatenação */   /* v1.21: conserta contadores que viraram NaN */
  s.v = v > SAVE_VERSION ? v : SAVE_VERSION; return s;   /* save de versão futura não é rebaixado */
}
/* validação de consistência dos dados (usada pelos testes e no boot em modo dev) */
function validateData(){
  const err = [];
  ROSTER.forEach(c => {
    if (!CLASSES[c.cls]) err.push(`${c.id}: classe inválida`);
    if (!ELEM[c.el]) err.push(`${c.id}: elemento inválido`);
    if (!CHAR_RAR.includes(c.r)) err.push(`${c.id}: raridade inválida`);
    if(c.natureza==='semideus' && (c.r!=='lendario'||isLendaria(c)))err.push(c.id+' deve ser Lendário sem coringa');
    if(['zeus','poseidon','hades'].includes(c.id)&&c.r!=='mitico')err.push(c.id+' deve ser Mítico');
    if (c.cat && !CATEGORIAS[c.cat]) err.push(`${c.id}: categoria desconhecida`);
  });
  if (EQ_RAR.includes('mitico')) err.push('equipamento não pode ser Mítico [v0.6]');
  if (!EQ_RAR.includes('primevo')) err.push('falta a raridade Primevo [v0.7]');
  FORMATIONS.forEach(f => { const n = f.rows.tras + f.rows.meio + f.rows.frente; if (n !== 6) err.push(`formação ${f.id} tem ${n} vagas`); });
  if (new Set(ROSTER.map(c => c.id)).size !== ROSTER.length) err.push('ids de personagem duplicados');
  return err;
}
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };   /* data local: o dia vira à meia-noite do jogador, não em UTC */
let uid = 1;
function newItem(slot, rarity, lvl = 0){
  const name = rarity === 'primevo' ? PRIMEVO_NAMES[slot] : pick(EQ_NAMES[slot]);
  return hfCriar({id:'i' + Date.now().toString(36) + (uid++), slot, r:rarity, name, lvl, base:Math.round((20 + Math.random() * 10) * RAR[rarity].m)});
}
function freshDaily(){ return {date:today(), p:{afk:0,battle:0,challenge:0,levelup:0,enhance:0}, claimed:{}, mclaimed:{}}; }
function defaultState(){
  return PERFIL_QA ? estadoDemonstracao() : estadoInicial();
}
function estadoInicial(){
  const team=['phaedra','chloris','erebos','theron','leandros','kallias'];
  const s={
    v:SAVE_VERSION, nick:'Arconte', plevel:1, pxp:0, gold:0, gems:0,
    owned:{}, team, a3d:{grupo:['kallias','leandros','theron','erebos','phaedra','chloris']}, formation:'equilibrio', showHades:false, protagonista:null,
    stage:0, chapter:1, stars:{}, storage:[], inv:{frag:{},minerio:0,essencia:0,pergaminho:0,pocao:3,elixir:1}, cartas:[],
    lastAfk:Date.now(), daily:freshDaily(), side:{elemental:0,epicGot:0,claimed:{}},
    mainClaimed:{}, settings:{auto:true,speed:2},   /* v1.31 PROVISÓRIO: conta nova começa em 2x (fase 1 levava ~1 min a 1x) */
    mail:[{id:1,from:'Conselho da Ágora',t:'Bem-vindo, Arconte!',body:'Uma oferenda para começar sua jornada.',gems:300,read:false}]
  };
  for(const id of team)s.owned[id]={lvl:1,stars:1,eq:{}};
  const arma=newItem('arma','comum',0);
  s.storage.push(arma);s.owned.kallias.eq.arma=arma.id;
  s.perfil=perfilPadrao(s);
  prepararV09(s);prepararDiamantes(s);prepararAtividades(s);
  if(typeof prepararMercado==='function')prepararMercado(s);
  return s;
}
function estadoDemonstracao(){
  const s = {
    v:SAVE_VERSION, nick:'Arconte', plevel:12, pxp:340,
    gold:18500, gems:3200,
    owned:{}, team:['phaedra','ianthe','myron','theron','leandros','hades'], formation:'equilibrio', showHades:true, protagonista:null,
    stage:26, chapter:1, stars:{},
    storage:[], inv:{bau_eq:2,bau_rec:1,frag:{},kit_evento:1,pocao:5,elixir:2,minerio:40,essencia:12,pergaminho:3},
    lastAfk:Date.now() - 2.5 * 3600e3,
    daily:freshDaily(),
    side:{elemental:0,epicGot:0,claimed:{}},
    mainClaimed:{},
    settings:{auto:true, speed:1},
    mail:[{id:1,from:'Conselho da Ágora',t:'Bem-vindo, Arconte!',body:'Uma oferenda para começar sua jornada.',gems:300,read:false},
          {id:2,from:'Oráculo',t:'Manutenção concluída',body:'Agradecemos a paciência.',gold:2000,read:false}],
  };
  ['leandros','kallias','ianthe','myron','phaedra','theron','damon','eudora','nikias'].forEach((id,i)=>{
    s.owned[id] = {lvl:[18,15,14,11,19,16,6,8,9][i], stars:1, eq:{}};
  });
  s.owned.hades = {lvl:22, stars:1, eq:{}, capOpen:20};
  for (let i = 1; i <= 26; i++) s.stars['1-' + i] = i % 7 === 0 ? 2 : 3;
  s.perfil = perfilPadrao(s);
  prepararV09(s); prepararDiamantes(s); prepararAtividades(s); if (typeof prepararMercado === 'function') prepararMercado(s);
  const give =(cid,slot,r)=>{ const it = newItem(slot, r, Math.floor(Math.random()*3)); s.storage.push(it); s.owned[cid].eq[slot] = it.id; };
  give('leandros','peitoral','epico'); give('leandros','elmo','raro');
  give('kallias','arma','raro'); give('phaedra','arma','lendario'); give('theron','amuleto','epico');
  [['arma','comum'],['arma','epico'],['elmo','incomum'],['elmo','lendario'],['peitoral','raro'],['grevas','incomum'],['grevas','raro'],
   ['anel','comum'],['anel','epico'],['amuleto','raro'],['arma','raro'],['peitoral','incomum']].forEach(([sl,r])=>s.storage.push(newItem(sl,r)));
  return s;
}
let S, PRIMEIRO_ACESSO = false;
function load(){
  PRIMEIRO_ACESSO = false;
  S = null;
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch(e){}
  if (raw){
    try { S = migrateSave(JSON.parse(raw)); }
    catch(e){ /* save corrompido: guarda uma cópia e começa de novo, sem apagar o original silenciosamente */
      try { localStorage.setItem(SAVE_KEY + '-corrompido-' + Date.now(), raw); } catch(_){}
      console.warn('save inválido, iniciando novo progresso:', e.message); S = null; }
  }
  if (!S){ S = defaultState(); PRIMEIRO_ACESSO = true; }   /* Adendo V3.1: no 1º acesso a criação do protagonista vem antes de tudo */
  if (!S.settings) S.settings = {auto:true, speed:1};
  if (!S.daily || S.daily.date !== today()) S.daily = freshDaily();
  if (!S.formation || !FORMATIONS.some(f => f.id === S.formation)) S.formation = 'equilibrio';
  if (PERFIL_QA && !S.owned.hades){ /* saves antigos: Hades chega e entra na linha da frente */
    S.owned.hades = {lvl:22, stars:1, eq:{}, capOpen:20}; S.showHades = true;
    S.mail.push({id:99, from:'Oráculo', t:'Hades atendeu ao chamado', body:'O Senhor do Submundo agora luta ao seu lado.', gems:500, read:false});
    const slots = formSlots(curForm()), fr = slots.map((r, i) => r === 'frente' ? i : -1).filter(i => i >= 0);
    const empty = fr.find(i => !S.team[i]);
    const at = empty != null ? empty : fr.sort((a, b) => charPower(S.team[a]) - charPower(S.team[b]))[0];
    if (at != null) S.team[at] = 'hades';
  }
  if (typeof prepararProtagonista === 'function') prepararProtagonista(S);   /* Adendo V3.1: idempotente */
  S.team = arrangeTeam(S.team);
  if (!S.perfil) S.perfil = perfilPadrao(S);
  S.side = S.side || {elemental:0, epicGot:0, claimed:{}}; S.mainClaimed = S.mainClaimed || {};   /* v1.38: saves muito antigos */
  prepararV09(S); prepararDiamantes(S); prepararAtividades(S); if (typeof prepararEventos === 'function') prepararEventos(S); if (typeof prepararMercado === 'function') prepararMercado(S);   /* v0.10: só acrescenta (nada é apagado) */
  if (typeof prepararEscadaria === 'function') prepararEscadaria(S);
  if (typeof aplicarFxReduz === 'function') aplicarFxReduz();
  if (CONFIG.dev.todosDesbloqueados && S.settings.todosTeste !== false) aplicarDesbloqueioTeste(S);
  if (S.testeMax) manterTesteMax(S);
  if (!S.settings.mix12){   /* v0.12: nova mixagem — volumes salvos antes ficam ~35% mais baixos uma única vez */
    if (S.settings.vol != null) S.settings.vol = Math.round(S.settings.vol * .65 * 100) / 100;
    if (S.settings.volMus != null) S.settings.volMus = Math.round(S.settings.volMus * .7 * 100) / 100;
    S.settings.mix12 = true;
  }
  ['vistos', 'obtidas'].forEach(k => { if (!Array.isArray(S.perfil[k])) S.perfil[k] = []; });
}
/* Coloca cada herói na linha da sua classe, conforme a formação (saves antigos são reorganizados) */
function arrangeTeam(list){
  const slots = formSlots(curForm()), t = [null, null, null, null, null, null];
  list.forEach(cid => {
    if (!cid || !S.owned[cid] || t.includes(cid)) return;
    const free = slots.findIndex((r, i) => r === CLASS_ROW[C(cid).cls] && !t[i]);
    if (free >= 0) t[free] = cid;
  });
  return t;
}
let falhaAoSalvar = false;
function save(){
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    if (falhaAoSalvar) toast('Progresso salvo novamente.');
    falhaAoSalvar = false; return true;
  } catch(e){
    if (!falhaAoSalvar && typeof toast === 'function') toast('Não foi possível salvar. Verifique o espaço e as permissões do navegador antes de fechar.');
    falhaAoSalvar = true; return false;
  }
}
