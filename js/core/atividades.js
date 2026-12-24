/* =========================================================
   CENTRAL DE ATIVIDADES — regras sem tela (testáveis)
   Um motor só para as dez atividades: estado, ciclos (diário/semanal/permanente),
   tentativas, desbloqueio, recompensas, recordes, conclusão rápida e a preparação
   das batalhas (o combate por turnos é o mesmo da História, com configurações).
   Proteções:
   - relógio: agoraConfiavel() nunca anda para trás (voltar a hora não reabre nada);
   - tentativas e coletas: cada operação tem uma chave de transação (S.atividades.tx);
   - batalhas: cada luta recebe um bilhete; o resultado só é aplicado uma vez.
   PENDÊNCIA DE LANÇAMENTO (servidor autoritativo): reinícios, tentativas, sorteios,
   recompensas, recordes/ranking e tempos das missões/exploração rodam no cliente.
   ========================================================= */

/* ---------- estado ---------- */
function prepararAtividades(s){
  const A = s.atividades = s.atividades || {};
  A.modos = A.modos || {}; A.tx = A.tx || {}; A.intro = A.intro || {}; A.lutas = A.lutas || {};
  ['minerio', 'cristal', 'pergaminho', 'essencia', 'lingote', 'brasa', 'refino', 'estelar', 'centelha', 'afiar', 'selo', 'bauMat'].forEach(k => { if (s.inv && s.inv[k] == null) s.inv[k] = 0; });
  return s;
}
const cicloDe = (tipo, t) => { const d = diaChave(t); return tipo === 'diario' ? d : tipo === 'semanal' ? semanaId(d) : 'permanente'; };
const numDia = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5);
/* estado de um modo: hist = permanente; c = ciclo (diário/semanal); dd = dados do dia */
function estadoModo(id){
  const A = S.atividades || prepararAtividades(S).atividades, M = ATIV.modos[id];
  const e = A.modos[id] = A.modos[id] || {hist:{}, ciclo:null, c:{}, dia:null, dd:{}};
  const ck = cicloDe(M.reset), dk = diaChave();
  if (e.ciclo !== ck){ if (e.ciclo && FIM_CICLO[id]) FIM_CICLO[id](e); e.ciclo = ck; e.c = {}; }
  if (e.dia !== dk){ e.dia = dk; e.dd = {usadas:{}}; }
  if (!e.dd.usadas) e.dd.usadas = {};
  return e;
}
const FIM_CICLO = {
  infinito: e => { const h = e.hist; h.ultimoCiclo = {etapas:(e.c.met || {}).etapas || 0, pontos:pontosInfinito(e)}; },
};

/* ---------- transações (nada é pago duas vezes) ---------- */
function txFeita(k){ return !!(S.atividades.tx[k]); }
function marcarTx(k){
  const T = S.atividades.tx; T[k] = diaChave();
  const ks = Object.keys(T); if (ks.length > 400){ const corte = numDia(diaChave()) - 10; ks.forEach(x => { if (numDia(T[x]) < corte) delete T[x]; }); }
}

/* ---------- desbloqueio progressivo ---------- */
function faltasAtividade(id){
  const r = ATIV.modos[id].req || {}, f = [];
  if (r.nivel && S.plevel < r.nivel) f.push(`Conta Nv ${r.nivel}`);
  if (r.fase && S.chapter === 1 && S.stage < r.fase) f.push(`História: fase 1-${r.fase}`);
  if (r.capitulo && S.chapter - 1 < r.capitulo) f.push(`Concluir o Capítulo ${r.capitulo}`);
  if (r.sistema){ const d = sistema(r.sistema); if (!Object.keys(S.owned).some(cid => !S.owned[cid].teste && sistemaLiberado(cid, r.sistema))) f.push(`${d.n} liberadas (personagem ${reqTexto(d.req)})`); }
  return f;
}
const atividadeLiberadaDeVerdade = id => !faltasAtividade(id).length;
const atividadeLiberada = id => atividadeLiberadaDeVerdade(id) || !!CONFIG.dev.atividadesAbertas;

/* ---------- tentativas ---------- */
function tentativasMax(id){
  return {equipe:ECO.provacao.desafiosPorDia, ascensao:ATIV.ascensao.tentativas, defesa:ATIV.defesa.tentativas, fendas:ATIV.fendas.tentativas, titas:ATIV.titas.tentativas, forja:ATIV.forja.tentativasPorLinha, conquista:ATIV.conquista.tentativas}[id] || 0;
}
function tentativasUsadas(id, sub = '_'){
  if (id === 'equipe') return estadoProvacao().feitos.length;   /* mesmo contador da v0.9 */
  return estadoModo(id).dd.usadas[sub] || 0;
}
const tentativasRestantes = (id, sub) => Math.max(0, tentativasMax(id) - tentativasUsadas(id, sub));
/* consome 1 tentativa; com chave de transação, repetir a mesma operação não consome de novo */
function consumirTentativa(id, sub = '_', tx = null, valor = 0){
  if (tx && txFeita(tx)) return false;
  if (tentativasRestantes(id, sub) <= 0) return false;
  if (id === 'equipe') estadoProvacao().feitos.push(valor);
  else { const u = estadoModo(id).dd.usadas; u[sub] = (u[sub] || 0) + 1; }
  if (tx) marcarTx(tx);
  return true;
}

/* ---------- recompensas ---------- */
const iconeMaterial = k => { const m = MATERIAIS[k]; return m && m.img && typeof ASSETS_IMG === 'object' && ASSETS_IMG[m.img] ? `<img class="mat-ic" src="${ASSETS_IMG[m.img]}" alt="">` : `<span class="mat-ic e">${m ? m.ic : '•'}</span>`; };
/* v0.11.1: ícones pintados de itens/moedas (Astra); sem a imagem, o símbolo antigo continua */
const ICONE_ITEM = {gold:'dracma', gems:'diamante', bau_eq:'bau-eq', bau_rec:'bau-rec', bauMat:'baumat', pocao:'pocao', elixir:'elixir', pergaminho:'pergaminho', essencia:'essencia', minerio:'minerio',
  kit_evento:'kit', bilhetePers:'bilhete-pers', bilheteCarta:'bilhete-carta', fragAleat:'fragmento', cartas:'carta', equip:'equip', bauFrag:'bau-frag', seletorFrag:'seletor-frag'};
const GEMA = '<i class="ico-gema" aria-hidden="true"></i>';   /* v1.33: diamante em mármore e ouro, sem azul */
const iconeItem = (k, reserva = '•', cls = 'mat-ic') => { if (k === 'gems') return `<i class="${cls} ico-gema" aria-hidden="true"></i>`; const im = ICONE_ITEM[k] && typeof ASSETS_IMG === 'object' && ASSETS_IMG['icones/' + ICONE_ITEM[k]]; return im ? `<img class="${cls}" src="${im}" alt="">` : `<span class="${cls} e">${reserva}</span>`; };
const ROTULO_RW = {gold:['🪙', 'dracmas'], gems:['💎', 'diamantes'], xp:['✦', 'XP de conta'], bau_eq:['🎁', 'baú de equipamentos'], bau_rec:['🧧', 'baú de recompensas'], bauMat:['🧰', 'baú de materiais'],
  pocao:['🧪', 'poções de vida'], fragAleat:['🧩', 'fragmento aleatório'], bilhetePers:['🎟', 'bilhete de personagem'], bilheteCarta:['🃏', 'bilhete de carta']};
/* valor fracionário vira inteiro com chance proporcional (média correta, sem "vazar" decimal) */
const arred = (v, rnd = Math.random) => { const n = Math.floor(v); return n + (rnd() < v - n ? 1 : 0); };
function somarRw(a, b, f = 1){
  const o = JSON.parse(JSON.stringify(a || {}));
  for (const k in b || {}){
    if (k === 'mats'){ o.mats = o.mats || {}; for (const m in b.mats) o.mats[m] = (o.mats[m] || 0) + b.mats[m] * f; }
    else if (typeof b[k] === 'number') o[k] = (o[k] || 0) + b[k] * f;
  }
  return o;
}
/* aplica uma tabela de recompensa ao save; devolve as linhas para mostrar.
   o.pesosCartas / o.pesosEquip: probabilidades; Primevo de cartas é zerado quando o.semPrimevo. */
function darRecompensas(rw, origem, o = {}){
  const out = []; if (!rw) return out;
  if (rw.gold){ const g = Math.round(rw.gold); if (g > 0){ S.gold += g; out.push(`${iconeItem('gold', '🪙')} ${fmt(g)} dracmas`); } }
  if (rw.gems){ const g = ganharDiamantes(Math.round(rw.gems), origem); if (g) out.push(`${iconeItem('gems', '💎')} ${g} diamantes`); }
  if (rw.xp){ const x = Math.round(rw.xp); if (x > 0){ gainXp(x); out.push(`✦ ${x} XP de conta`); } }
  for (const k in rw.mats || {}){ const n = arred(rw.mats[k]); if (n > 0){ S.inv[k] = (S.inv[k] || 0) + n; out.push(`${iconeMaterial(k)} ${n} ${MATERIAIS[k].n}`); } }
  ['bau_eq', 'bau_rec', 'bauMat', 'pocao', 'fragAleat', 'bilhetePers', 'bilheteCarta'].forEach(k => { const n = arred(rw[k] || 0); if (n > 0){ S.inv[k] = (S.inv[k] || 0) + n; out.push(`${iconeItem(k, ROTULO_RW[k][0])} ${n} ${ROTULO_RW[k][1]}`); } });
  if (rw.cartas){
    const rars = ECO.cartas.raridades, P = o.pesosCartas || ATIV.titas.pesosCartas;
    const pesos = rars.map(r => (o.semPrimevo !== false && r === 'primevo') ? 0 : P[r] || 0);
    for (let i = 0; i < arred(rw.cartas); i++){ const r = pickRarity(rars, pesos); const k = ganharCarta(pick(CARTAS.filter(c => c.r === r)).id); if (k) out.push(`<span style="color:${RAR[r].hex}">🃏 ${CARTA(k.id).n}</span>`); }
  }
  if (rw.equip){
    const P = hfDistribuicao(o.pesosEquip);
    for (let i = 0; i < arred(rw.equip); i++){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, P)); S.storage.push(it);
      if (['epico', 'lendario', 'primevo'].includes(it.r)) S.side.epicGot = 1;
      out.push(`<span style="color:${RAR[it.r].hex}">${itemSVG(it.slot, it.r)} ${it.name}</span>`); }
  }
  return out;
}
/* prévia legível de uma tabela (sem sortear) */
function textoRw(rw){
  const a = [];
  if (rw.gold) a.push(`${iconeItem('gold', '🪙')} ${fmt(Math.round(rw.gold))}`); if (rw.gems) a.push(`${iconeItem('gems', '💎')} ${Math.round(rw.gems)}`); if (rw.xp) a.push(`✦ ${Math.round(rw.xp)} XP`);
  for (const k in rw.mats || {}) if (rw.mats[k] > 0) a.push(`${iconeMaterial(k)} ${rw.mats[k] < 1 ? '~' + rw.mats[k].toFixed(1) : Math.round(rw.mats[k] * 10) / 10}`);
  ['bau_eq', 'bau_rec', 'bauMat', 'pocao', 'fragAleat', 'bilhetePers', 'bilheteCarta'].forEach(k => { if (rw[k] > 0) a.push(`${iconeItem(k, ROTULO_RW[k][0])} ${rw[k] < 1 ? '~' + rw[k].toFixed(1) : rw[k]}`); });
  if (rw.cartas) a.push(`🃏 ${rw.cartas} carta${rw.cartas > 1 ? 's' : ''}`); if (rw.equip) a.push(`🛡 ${rw.equip} equip.`);
  return a.join(' · ');
}
function registrarAtividade(id){
  addDaily('atividade'); if (typeof pontuarEvento === 'function') pontuarEvento('atividade');   /* v0.15: eventos */
  const A = S.atividades; A.feitas = A.feitas || {}; A.feitas[id] = (A.feitas[id] || 0) + 1;
}

/* ---------- inimigos ---------- */
function gerarInimigos(o){
  const rnd = seeded(o.seed || 1), ordem = [4, 5, 2, 3, 0, 1], lista = [], n = Math.min(6, o.n || 4);
  if (o.chefe) lista.push({key:o.chefe, pos:4, chefe:true});
  for (const pos of ordem){ if (lista.length >= n) break; if (lista.some(x => x.pos === pos)) continue; lista.push({key:o.pool[Math.floor(rnd() * o.pool.length)], pos}); }
  return lista.map(x => {
    const e = ENEMIES[x.key], L = o.nivel + (x.chefe ? 2 : 0), m = (o.mult || 1) * (x.chefe ? (o.chefeMult || 1) : o.elite ? 1.5 : 1);
    return {key:x.key, pos:x.pos, name:(o.elite && !x.chefe ? 'Elite · ' : '') + (x.chefe && o.nomeChefe ? o.nomeChefe : e.n), elem:(!x.chefe && o.elem) || e.el, kind:e.kind, boss:!!x.chefe,
      hp:Math.round((800 + L * 165) * e.hp * m), atk:Math.round((85 + L * 17) * e.atk * (o.elite && !x.chefe ? 1.25 : 1) * (o.atkMult || 1)),
      def:Math.round((28 + L * 4.5) * e.def), spd:Math.round(e.spd + rnd() * 8), crit:.08, nivel:L, mec:x.chefe ? o.mec : null, pool:o.pool};
  });
}
/* atributos padronizados (personagens de teste do Caminho dos Guardiões): o investimento do jogador não entra */
function statsPadronizados(cid, lvl, stars, eq){
  const c = C(cid), m = CLASS_MOD[c.cls], rm = .7 + RAR[c.r].m * .15, L = lvl, st = stars - 1, bc = ECO.estrelas.bonusClasse[c.cls] || {};
  let hp = ((600 + L * 120) * rm * m.hp + eq.hp) * (1 + st * (bc.hp || 0)), atk = ((60 + L * 12) * rm * m.atk + eq.atk) * (1 + st * (bc.atk || 0));
  let def = ((30 + L * 5) * rm * m.def + eq.def) * (1 + st * (bc.def || 0)), spd = (m.spd + RAR[c.r].m * 2) * (1 + st * (bc.spd || 0));
  return {hp:Math.round(hp), atk:Math.round(atk), def:Math.round(def), spd:Math.round(spd), crit:Math.min(.6, m.crit + st * (bc.crit || 0)), roubo:0,
    hab:1 + st * ECO.estrelas.habilidadePorEstrela + st * (bc.efeito || 0), cura:1 + st * (bc.cura || 0)};
}
/* coloca uma lista de personagens nas vagas da formação atual (linha da classe; se cheia, qualquer vaga) */
function montarEquipeLivre(cids){
  const slots = formSlots(curForm()), t = [null, null, null, null, null, null];
  cids.slice(0, 6).forEach(cid => { let i = slots.findIndex((r, k) => r === CLASS_ROW[C(cid).cls] && !t[k]); if (i < 0) i = t.findIndex(x => !x); if (i >= 0) t[i] = cid; });
  return t;
}
const nivelMedioEquipe = () => { const l = S.team.filter(Boolean).map(c => S.owned[c] ? S.owned[c].lvl : 1); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 1; };

/* =========================================================
   MODOS — cada um define: prepararLuta (validação + batalha),
   concluirLuta (aplica o resultado) e, quando houver, rapida.
   ========================================================= */
const MODOS = {};
const erro = msg => ({ok:false, msg});
const equipeOk = () => S.team.some(c => c && S.owned[c]);

/* ----- 1. Provação de Equipe (cartas; nunca Primevas) ----- */
const difsProvacao = () => ECO.provacao.estagios.concat(ATIV.equipe.extras);
function pacoteProvacao(i){
  const n = ATIV.equipe.cartas[i] || ECO.provacao.cartasPorPacote[i] || 2, rars = ECO.cartas.raridades, P = ATIV.equipe.pesos[i] || ECO.provacao.pesosPacote, out = [];
  const pesos = rars.map(r => r === 'primevo' ? 0 : P[r] || 0);   /* [v0.9] Primevo NUNCA vem da Provação */
  for (let j = 0; j < n; j++){ const r = pickRarity(rars, pesos); out.push(ganharCarta(pick(CARTAS.filter(c => c.r === r)).id)); }
  return out;
}
MODOS.equipe = {
  preparar(p){
    const i = Number(p.dif), E = difsProvacao()[i], h = estadoModo('equipe').hist;
    if (!Number.isInteger(i) || !E) return erro('Desafio inválido');
    if (i > (h.max != null ? h.max : -1) + 1) return erro('Vença a dificuldade anterior primeiro');
    if (tentativasRestantes('equipe') <= 0) return erro('Limite diário atingido');
    if (!equipeOk()) return erro('Monte uma equipe primeiro');
    return {ok:true, cfg:{titulo:`Provação de Equipe · ${E.n}`, inimigos:enemyWave(E.cap || Math.max(1, S.chapter), E.stage, {seed:i * 97 + 3})}};
  },
  concluir(p, res, tok){
    if (!res.win) return {rw:[], msg:'O desafio não foi consumido: fortaleça a equipe e tente de novo.'};
    const i = Number(p.dif);
    if (!consumirTentativa('equipe', '_', 'luta:' + tok, i)) return {rw:[], msg:'Limite diário atingido (o dia pode ter virado durante a luta).'};
    const h = estadoModo('equipe').hist; h.max = Math.max(h.max != null ? h.max : -1, i);
    const cartas = pacoteProvacao(i), rw = cartas.map(k => `<span style="color:${RAR[CARTA(k.id).r].hex}">🃏 ${CARTA(k.id).n}</span>`);
    rw.push(...darRecompensas({mats:{selo:ATIV.equipe.extra(i).selo}, gold:ATIV.equipe.extra(i).gold}, 'Provação de Equipe'));
    registrarAtividade('equipe');
    return {rw, cartas};
  },
  rapida(p){
    const i = Number(p.dif), h = estadoModo('equipe').hist;
    if (!(i <= (h.max != null ? h.max : -1))) return erro('Conclusão rápida só em dificuldade já vencida');
    if (!consumirTentativa('equipe', '_', null, i)) return erro('Sem tentativas hoje');
    const cartas = pacoteProvacao(i), rw = cartas.map(k => `<span style="color:${RAR[CARTA(k.id).r].hex}">🃏 ${CARTA(k.id).n}</span>`);
    rw.push(...darRecompensas({mats:{selo:ATIV.equipe.extra(i).selo}, gold:ATIV.equipe.extra(i).gold}, 'Provação de Equipe'));
    registrarAtividade('equipe');
    return {ok:true, rw, cartas};
  },
};

/* ----- 2. Templos da Forja (materiais universais da armadura exclusiva) ----- */
const forjaMax = li => { const h = estadoModo('forja').hist; h.max = h.max || {}; return h.max[ATIV.forja.linhas[li].id] || 0; };
function rwForja(li, f, primeira){
  const L = ATIV.forja.linhas[li], q = ATIV.forja.qtd(f), rw = {gold:ATIV.forja.gold(f), mats:{}};
  for (const k in L.mats) rw.mats[k] = L.mats[k] * q;
  const out = primeira ? somarRw({}, rw, 2) : rw;
  if (primeira && f % ATIV.forja.chefeACada === 0) out.gems = 20 + f;
  return out;
}
MODOS.forja = {
  preparar(p){
    const li = Number(p.linha), f = Number(p.fase), L = ATIV.forja.linhas[li], F = ATIV.forja;
    if (!L || !(f >= 1 && f <= F.fases)) return erro('Fase inválida');
    const max = forjaMax(li);
    if (f > max + 1) return erro('Vença a fase anterior primeiro');
    if (f <= max && tentativasRestantes('forja', L.id) <= 0) return erro('Sem tentativas de repetição hoje nesta linha');
    if (!equipeOk()) return erro('Monte uma equipe primeiro');
    const chefe = f % F.chefeACada === 0 ? ['ciclope', 'minotauro', 'gorgona'][li] : null;
    return {ok:true, cfg:{titulo:`${L.n} · Fase ${f}`, inimigos:gerarInimigos({nivel:F.nivel(f, li), n:Math.min(6, 3 + Math.floor(f / 8)), pool:L.pool, chefe, chefeMult:.45, elem:L.el, seed:li * 1000 + f * 7})}};
  },
  concluir(p, res, tok){
    if (!res.win) return {rw:[], msg:'Nenhuma tentativa foi consumida.'};
    const li = Number(p.linha), f = Number(p.fase), L = ATIV.forja.linhas[li], h = estadoModo('forja').hist, primeira = f > forjaMax(li);
    if (!primeira && !consumirTentativa('forja', L.id, 'luta:' + tok)) return {rw:[], msg:'Sem tentativas de repetição hoje.'};
    if (primeira){ if (txFeita('forja:' + L.id + ':' + f)) return {rw:[], msg:'Já concluída.'}; marcarTx('forja:' + L.id + ':' + f); h.max[L.id] = f; }
    registrarAtividade('forja');
    return {rw:darRecompensas(rwForja(li, f, primeira), 'Templos da Forja'), primeira};
  },
  rapida(p){
    const li = Number(p.linha), f = Number(p.fase), L = ATIV.forja.linhas[li];
    if (!L || !(f >= 1 && f <= forjaMax(li))) return erro('Conclusão rápida só em fase já vencida');
    if (!consumirTentativa('forja', L.id)) return erro('Sem tentativas hoje nesta linha');
    registrarAtividade('forja');
    return {ok:true, rw:darRecompensas(rwForja(li, f, false), 'Templos da Forja')};
  },
};

/* ----- 3. Provações de Ascensão (evolução dos personagens) ----- */
const ascMax = ci => { const h = estadoModo('ascensao').hist; h.max = h.max || {}; return h.max[ATIV.ascensao.categorias[ci].id] || 0; };
function previaAscensao(ci, d){
  const K = ATIV.ascensao.categorias[ci], q = K.base + K.inc * (d - 1), rw = {gold:800 * d, xp:10 + d * 3};
  if (K.mat === 'gold') rw.gold += q; else rw.mats = {[K.mat]:Math.round(q * 10) / 10};
  return rw;
}
MODOS.ascensao = {
  preparar(p){
    const ci = Number(p.cat), d = Number(p.dif), K = ATIV.ascensao.categorias[ci];
    if (!Number.isInteger(ci) || !Number.isInteger(d) || !K || !(d >= 1 && d <= ATIV.ascensao.dificuldades)) return erro('Dificuldade inválida');
    if (d > ascMax(ci) + 1) return erro('Vença a dificuldade anterior primeiro');
    if (tentativasRestantes('ascensao') <= 0) return erro('As 5 tentativas de hoje já foram usadas');
    if (!equipeOk()) return erro('Monte uma equipe primeiro');
    const chefe = d % 5 === 0 ? K.chefe : null;
    return {ok:true, cfg:{titulo:`${K.n} · Dificuldade ${d}`, inimigos:gerarInimigos({nivel:ATIV.ascensao.nivel(d), n:Math.min(6, 3 + Math.floor(d / 3)), pool:K.pool, chefe, chefeMult:.5, elem:K.el, seed:ci * 500 + d * 13})}};
  },
  concluir(p, res, tok){
    if (!res.win) return {rw:[], msg:'A tentativa não foi consumida.'};
    const ci = Number(p.cat), d = Number(p.dif), K = ATIV.ascensao.categorias[ci], h = estadoModo('ascensao').hist;
    if (!consumirTentativa('ascensao', '_', 'luta:' + tok)) return {rw:[], msg:'Sem tentativas hoje.'};
    const novoMax = Math.max(ascMax(ci), d); h.max[K.id] = novoMax;   /* ascMax cria h.max antes de gravar */
    registrarAtividade('ascensao');
    return {rw:darRecompensas(previaAscensao(ci, d), 'Provações de Ascensão')};
  },
  rapida(p){
    const ci = Number(p.cat), d = Number(p.dif);
    if (!Number.isInteger(ci) || !Number.isInteger(d) || !ATIV.ascensao.categorias[ci] || !(d >= 1 && d <= ascMax(ci))) return erro('Conclusão rápida só em dificuldade já vencida');
    if (!consumirTentativa('ascensao')) return erro('Sem tentativas hoje');
    registrarAtividade('ascensao');
    return {ok:true, rw:darRecompensas(previaAscensao(ci, d), 'Provações de Ascensão')};
  },
};

/* ----- 4. Torre do Abismo (progressão permanente + exploração automática) ----- */
const torreMax = () => estadoModo('torre').hist.max || 0;
MODOS.torre = {
  preparar(p){
    const a = Number(p.andar), T = ATIV.torre;
    if (a !== torreMax() + 1 || a > T.andares) return erro('Só o próximo andar pode ser desafiado');
    if (!equipeOk()) return erro('Monte uma equipe primeiro');
    const pool = a <= 20 ? ['esqueleto', 'harpia', 'satiro'] : a <= 50 ? ['esqueleto', 'harpia', 'satiro', 'sacerdote', 'lamina'] : ['sacerdote', 'lamina', 'hoplita', 'harpia', 'esqueleto'];
    const chefe = a % T.chefeACada === 0 ? ['ciclope', 'minotauro', 'gorgona', 'hidra'][(a / T.chefeACada - 1) % 4] : null;
    return {ok:true, cfg:{titulo:`Torre do Abismo · Andar ${a}`, inimigos:gerarInimigos({nivel:T.nivel(a), n:Math.min(6, 3 + Math.floor(a / 12)), pool, chefe, chefeMult:.5, seed:a * 31 + 7})}};
  },
  concluir(p, res){
    const a = Number(p.andar), e = estadoModo('torre'), h = e.hist;
    if (!res.win) return {rw:[], msg:'O andar continua à sua espera.'};
    if (a !== (h.max || 0) + 1) return {rw:[], msg:'Andar já conquistado.'};
    h.max = a; if (!h.expDesde) h.expDesde = agoraConfiavel();
    let rw = {gold:600 + a * 60, xp:8 + Math.floor(a / 2)};
    if (a % ATIV.torre.marcoACada === 0 && !txFeita('torre:marco:' + a)){ marcarTx('torre:marco:' + a); rw = somarRw(rw, ATIV.torre.marco(a)); }
    registrarAtividade('torre');
    return {rw:darRecompensas(rw, `Torre do Abismo: andar ${a}`), marco:a % ATIV.torre.marcoACada === 0};
  },
};
function exploracaoTorre(){
  const h = estadoModo('torre').hist, X = ATIV.torre.explorar, m = h.max || 0;
  if (!m || !h.expDesde) return {horas:0, rw:{}, m};
  const horas = Math.max(0, Math.min(X.capHoras, (agoraConfiavel() - h.expDesde) / 3600e3));
  const ph = X.porHora(m), rw = {gold:ph.gold * horas, xp:ph.xp * horas, mats:{pergaminho:ph.pergaminho * horas, essencia:ph.essencia * horas, brasa:ph.brasa * horas}};
  return {horas, rw, m};
}
/* coleta inteira: a parte fracionária dos materiais fica guardada (h.resto) para a próxima coleta */
function coletarExploracaoTorre(){
  const h = estadoModo('torre').hist, x = exploracaoTorre();
  if (x.horas < 1 / 60) return {ok:false, msg:'Nada acumulado ainda'};
  h.resto = h.resto || {}; const rw = {gold:Math.floor(x.rw.gold), xp:Math.floor(x.rw.xp), mats:{}};
  for (const k in x.rw.mats){ const v = x.rw.mats[k] + (h.resto[k] || 0); rw.mats[k] = Math.floor(v); h.resto[k] = v - Math.floor(v); }
  h.expDesde = agoraConfiavel();
  return {ok:true, horas:x.horas, rw:darRecompensas(rw, 'Exploração da Torre')};
}
function exploracaoRapidaTorre(){
  const e = estadoModo('torre'), m = e.hist.max || 0;
  if (!m) return erro('Conquiste o 1º andar primeiro');
  if (e.dd.rapida) return erro('Exploração rápida gratuita já usada hoje');
  e.dd.rapida = 1;
  const ph = ATIV.torre.explorar.porHora(m), H = ATIV.torre.explorar.rapidaHoras;
  return {ok:true, rw:darRecompensas({gold:ph.gold * H, xp:ph.xp * H, mats:{pergaminho:ph.pergaminho * H, essencia:ph.essencia * H, brasa:ph.brasa * H}}, 'Exploração rápida da Torre')};
}

/* ----- 5. Defesa do Reino (ondas + missões de defesa) ----- */
const POOL_DEFESA = ['esqueleto', 'hoplita', 'satiro', 'harpia', 'lamina'];
function ondaDefesa(o){ /* o = índice da onda (0 = primeira) */
  const D = ATIV.defesa, n = o + 1;
  return gerarInimigos({nivel:D.nivel(n), n:Math.min(6, 3 + Math.floor(n / 4)), pool:POOL_DEFESA, chefe:n % D.chefeACada === 0 ? ['ciclope', 'minotauro', 'gorgona'][(n / D.chefeACada - 1) % 3] : null,
    chefeMult:.4, elite:n % D.eliteACada === 0, seed:n * 53 + 11});
}
const rwOndas = n => { let rw = {}; for (let o = 1; o <= n; o++) rw = somarRw(rw, ATIV.defesa.porOnda(o)); return rw; };
MODOS.defesa = {
  preparar(){
    if (tentativasRestantes('defesa') <= 0) return erro('As defesas de hoje já foram feitas');
    if (!equipeOk()) return erro('Monte uma equipe primeiro');
    return {ok:true, cfg:{titulo:'Defesa do Reino · Onda 1', inimigos:ondaDefesa(0), ondas:{max:ATIV.defesa.maxOndas, cura:ATIV.defesa.cura, gerar:ondaDefesa, rotulo:'Defesa do Reino · Onda'}}};
  },
  concluir(p, res, tok){
    if (!consumirTentativa('defesa', '_', 'luta:' + tok)) return {rw:[], msg:'Sem defesas restantes hoje.'};
    const n = Math.max(0, res.ondas || 0), h = estadoModo('defesa').hist, antes = h.recorde || 0;
    h.recorde = Math.max(antes, n); h.reais = (h.reais || 0) + 1;
    let rw = rwOndas(n);
    ATIV.defesa.marcos.forEach(m => { if (n >= m.o && !txFeita('defesa:marco:' + m.o)){ marcarTx('defesa:marco:' + m.o); rw = somarRw(rw, m.rw); } });
    registrarAtividade('defesa');
    return {rw:darRecompensas(rw, 'Defesa do Reino'), ondas:n, recorde:n > antes};
  },
  rapida(){
    const h = estadoModo('defesa').hist;
    if (!h.reais || !h.recorde) return erro('Faça uma defesa real primeiro');
    if (!consumirTentativa('defesa')) return erro('Sem defesas restantes hoje');
    const n = Math.floor(h.recorde * ATIV.defesa.rapida);
    registrarAtividade('defesa');
    return {ok:true, rw:darRecompensas(rwOndas(n), 'Defesa rápida'), ondas:n};
  },
};
/* missões de defesa: personagens continuam livres nos outros modos (só não fazem duas missões ao mesmo tempo) */
function ofertasMissoes(){
  const e = estadoModo('defesa'), M = ATIV.defesa.missoes;
  if (!e.dd.ofertas){ const rnd = seeded(numDia(e.dia) * 7 + 3), idx = M.modelos.map((_, i) => i).sort(() => rnd() - .5); e.dd.ofertas = idx.slice(0, M.ofertas); e.dd.enviadas = []; }
  return e.dd.ofertas;
}
const missoesAtivas = () => { const h = estadoModo('defesa').hist; h.missoes = h.missoes || []; return h.missoes; };
function validarMissao(mi, cids){
  const m = ATIV.defesa.missoes.modelos[mi]; if (!m) return 'Missão inválida';
  const ocupados = missoesAtivas().flatMap(x => x.cids);
  if (!Array.isArray(cids) || cids.length !== m.req.n || new Set(cids).size !== cids.length) return `Escolha ${m.req.n} personagens`;
  if (cids.some(c => !S.owned[c])) return 'Personagem inválido';
  if (cids.some(c => ocupados.includes(c))) return 'Um dos personagens já está em outra missão';
  if (m.req.cls && !cids.some(c => C(c).cls === m.req.cls)) return `Precisa de ao menos 1 ${CLASSES[m.req.cls]}`;
  return null;
}
function enviarMissao(mi, cids){
  const e = estadoModo('defesa'), M = ATIV.defesa.missoes;
  if (!ofertasMissoes().includes(mi) || (e.dd.enviadas || []).includes(mi)) return erro('Missão indisponível hoje');
  if (missoesAtivas().length >= M.slots) return erro(`Máximo de ${M.slots} missões ao mesmo tempo`);
  const v = validarMissao(mi, cids); if (v) return erro(v);
  const ini = agoraConfiavel(), id = 'm' + ini.toString(36) + mi;
  missoesAtivas().push({id, mi, cids:cids.slice(), ini, fim:ini + M.modelos[mi].h * 3600e3});
  e.dd.enviadas.push(mi);
  return {ok:true, id};
}
function coletarMissao(id){
  const L = missoesAtivas(), x = L.find(m => m.id === id);
  if (!x) return erro('Missão inexistente');
  if (agoraConfiavel() < x.fim) return erro('A missão ainda não terminou');
  if (txFeita('missao:' + id)) return erro('Já coletada');
  marcarTx('missao:' + id); L.splice(L.indexOf(x), 1);
  registrarAtividade('defesa');
  return {ok:true, rw:darRecompensas(ATIV.defesa.missoes.modelos[x.mi].rw, 'Missão de defesa')};
}

/* ----- 6. Ruínas Ancestrais (equipamentos; 3 ruínas por semana) ----- */
function ruinasDoCiclo(){
  const e = estadoModo('ruinas');
  if (!e.c.ruinas){ const rnd = seeded(numDia(diaChave()) * 3 + e.ciclo.length * 101 + 17), R = ATIV.ruinas;
    const idx = R.modelos.map((_, i) => i).sort(() => rnd() - .5).slice(0, R.porCiclo);
    e.c.ruinas = idx.map((m, i) => ({m, d:Math.min(R.dificuldades.length - 1, i), nos:R.nos.map(() => false)})); }
  return e.c.ruinas;
}
const proxNoRuina = r => r.nos.findIndex(x => !x);
function rwNoRuina(r, k){ const R = ATIV.ruinas, t = R.nos[k]; return R[t](r.d); }
MODOS.ruinas = {
  preparar(p){
    const r = ruinasDoCiclo()[Number(p.r)], k = Number(p.no); if (!r) return erro('Ruína inválida');
    if (k !== proxNoRuina(r)) return erro('Avance em ordem');
    if (ATIV.ruinas.nos[k] === 'bau') return erro('Baú: basta abrir');
    if (!equipeOk()) return erro('Monte uma equipe primeiro');
    const R = ATIV.ruinas, M = R.modelos[r.m], D = R.dificuldades[r.d], chefe = R.nos[k] === 'chefe';
    return {ok:true, cfg:{titulo:`${M.n} · ${chefe ? 'Guardião' : 'Grupo ' + (R.nos.slice(0, k + 1).filter(x => x === 'grupo').length)}`,
      inimigos:gerarInimigos({nivel:D.nivel + k * 2, n:chefe ? 4 : 4 + (k > 2 ? 1 : 0), pool:M.pool, chefe:chefe ? M.chefe : null, chefeMult:.55, mult:D.mult, elem:M.el, seed:r.m * 211 + k * 17 + r.d})}};
  },
  concluir(p, res, tok){
    if (!res.win) return {rw:[], msg:'Os monstros continuam na ruína; tente de novo.'};
    const r = ruinasDoCiclo()[Number(p.r)], k = Number(p.no);
    if (!r || k !== proxNoRuina(r) || txFeita('luta:' + tok)) return {rw:[], msg:'Já concluído.'};
    marcarTx('luta:' + tok);
    return MODOS.ruinas._marcar(r, k);
  },
  _marcar(r, k){
    r.nos[k] = true; if (typeof pontuarEvento === 'function') pontuarEvento('ruinas');   /* v0.15: Forja do Tártaro */
    const D = ATIV.ruinas.dificuldades[r.d], out = darRecompensas(rwNoRuina(r, k), 'Ruínas Ancestrais', {pesosEquip:D.pesosEquip});
    if (r.nos.every(Boolean)){ const h = estadoModo('ruinas').hist; h.limpas = h.limpas || {}; h.limpas[ATIV.ruinas.modelos[r.m].id + ':' + r.d] = 1; registrarAtividade('ruinas'); }
    return {rw:out};
  },
  abrirBau(p){
    const r = ruinasDoCiclo()[Number(p.r)], k = Number(p.no);
    if (!r || k !== proxNoRuina(r) || ATIV.ruinas.nos[k] !== 'bau') return erro('Baú indisponível');
    return Object.assign({ok:true}, MODOS.ruinas._marcar(r, k));
  },
  rapida(p){
    const r = ruinasDoCiclo()[Number(p.r)]; if (!r) return erro('Ruína inválida');
    const h = estadoModo('ruinas').hist;
    if (!(h.limpas || {})[ATIV.ruinas.modelos[r.m].id + ':' + r.d]) return erro('Exploração rápida exige ter limpado esta ruína por completo antes');
    if (r.nos.every(Boolean)) return erro('Ruína já explorada neste ciclo');
    const rw = [];
    while (proxNoRuina(r) >= 0) rw.push(...MODOS.ruinas._marcar(r, proxNoRuina(r)).rw);
    return {ok:true, rw};
  },
};

/* ----- 7. Fendas Dimensionais (expedição com caminhos e modificadores) ----- */
function modsFendas(){
  const e = estadoModo('fendas');
  if (!e.c.mods){ const rnd = seeded(numDia(diaChave()) * 13 + e.ciclo.length * 7 + 5), ks = Object.keys(MODIFICADORES).sort(() => rnd() - .5).slice(0, ATIV.fendas.modsPorCiclo);
    e.c.mods = ks.map(k => ({k, el:MODIFICADORES[k].elemental ? pick(Object.keys(ELEM)) : null, cls:MODIFICADORES[k].classe ? pick(Object.keys(CLASSES)) : null})); }
  return e.c.mods;
}
function modsBatalha(lista){
  const m = {};
  lista.forEach(x => { const d = MODIFICADORES[x.k]; Object.assign(m, d.mod || {}); if (x.el) m.elemental = x.el; if (x.cls) m.classe = x.cls; });
  return m;
}
const descMod = x => { const d = MODIFICADORES[x.k]; return typeof d.d === 'function' ? d.d(x.el || x.cls) : d.d; };
function iniciarFenda(dif){
  const e = estadoModo('fendas'), d = Number(dif), F = ATIV.fendas, h = e.hist;
  if (!F.dificuldades[d]) return erro('Dificuldade inválida');
  if (d > (h.max != null ? h.max : -1) + 1) return erro('Conclua a dificuldade anterior primeiro');
  if (e.c.run && !e.c.run.fim) return erro('Já existe uma expedição em andamento');
  if (!equipeOk()) return erro('Monte uma equipe primeiro');
  if (!consumirTentativa('fendas')) return erro('As expedições de hoje já foram usadas');
  const rnd = Math.random, tipo = () => { const x = rnd(); return x < .5 ? 'batalha' : x < .72 ? 'elite' : 'evento'; };
  const mapa = Array.from({length:F.camadas}, () => [tipo(), tipo()].map(t => ({t, ev:t === 'evento' ? pick(F.eventos).id : null})));
  e.c.run = {dif:d, camada:0, mapa, hp:{}, atk:0, tesouros:0, chefe:pick(F.chefes), fim:null};
  return {ok:true, run:e.c.run};
}
function escolherCaminhoFenda(lado){
  const run = estadoModo('fendas').c.run;
  if (!run || run.fim || run.camada >= ATIV.fendas.camadas) return erro('Nada a escolher');
  const no = run.mapa[run.camada][Number(lado)]; if (!no) return erro('Caminho inválido');
  run.escolha = Number(lado);
  if (no.t !== 'evento') return {ok:true, batalha:true};
  if (no.ev === 'fonte') Object.keys(run.hp).forEach(c => { if (run.hp[c] > 0) run.hp[c] = Math.min(1, run.hp[c] + .35); });
  if (no.ev === 'altar') run.atk += .12;
  if (no.ev === 'tesouro') run.tesouros++;
  run.camada++; run.escolha = null;
  return {ok:true, evento:ATIV.fendas.eventos.find(x => x.id === no.ev)};
}
/* v0.11: bênçãos da expedição — após cada vitória, escolha 1 de 3; acumulam até o guardião (valores provisórios) */
const BENCAOS_FENDA = [
  {id:'furia', n:'Fúria dimensional', d:'+15% de ataque dos heróis até o fim da expedição', ap:r => { r.atk += .15; }},
  {id:'egide', n:'Égide estelar', d:'Inimigos causam 12% menos dano', ap:r => { r.defesa = (r.defesa || 0) + .12; }},
  {id:'fonte', n:'Fonte do vazio', d:'Cura 40% da vida de todos agora', ap:r => { Object.keys(r.hp).forEach(c => { if (r.hp[c] > 0) r.hp[c] = Math.min(1, r.hp[c] + .4); }); }},
  {id:'vigor', n:'Vigor ancestral', d:'+30% em todas as curas recebidas', ap:r => { r.cura = (r.cura || 0) + .3; }},
  {id:'relicario', n:'Relicário extra', d:'+1 baú de materiais ao derrotar o guardião', ap:r => { r.tesouros++; }},
  {id:'fenix', n:'Chama da fênix', d:'Heróis caídos voltam com 30% de vida', ap:r => { Object.keys(r.hp).forEach(c => { if (r.hp[c] === 0) r.hp[c] = .3; }); }},
];
function ofertaBencaos(run){
  const caidos = Object.values(run.hp).some(v => v === 0), L = BENCAOS_FENDA.filter(b => b.id !== 'fenix' || caidos).map(b => b.id);
  return L.sort(() => Math.random() - .5).slice(0, 3);
}
function escolherBencao(id){
  const run = estadoModo('fendas').c.run;
  if (!run || run.fim || !run.oferta || !run.oferta.includes(id)) return erro('Bênção indisponível');
  const B = BENCAOS_FENDA.find(b => b.id === id); B.ap(run);
  run.bencaos = (run.bencaos || []).concat(id); run.oferta = null;
  return {ok:true, bencao:B};
}
MODOS.fendas = {
  preparar(){
    const run = estadoModo('fendas').c.run;
    if (!run || run.fim) return erro('Inicie uma expedição');
    if (run.oferta) return erro('Escolha uma bênção da fenda antes de seguir');
    const F = ATIV.fendas, D = F.dificuldades[run.dif], chefe = run.camada >= F.camadas;
    if (!chefe && run.escolha == null) return erro('Escolha um caminho');
    const no = chefe ? {t:'chefe'} : run.mapa[run.camada][run.escolha];
    const vivos = S.team.filter(c => c && S.owned[c] && run.hp[c] !== 0);
    if (!vivos.length) return erro('Toda a equipe caiu nesta expedição');
    const mods = modsBatalha(modsFendas()); if (run.atk) mods.atkHerois = 1 + run.atk;
    if (run.defesa) mods.atkInimigo = (mods.atkInimigo || 1) * Math.max(.4, 1 - run.defesa);
    if (run.cura) mods.cura = (mods.cura || 1) * (1 + run.cura);
    return {ok:true, cfg:{titulo:`Fenda ${D.n} · ${chefe ? 'Guardião dimensional' : no.t === 'elite' ? 'Elite' : 'Passo ' + (run.camada + 1)}`, mods, hp:run.hp, excluir:S.team.filter(c => run.hp[c] === 0),
      inimigos:gerarInimigos({nivel:D.nivel + run.camada * 3, n:chefe ? 4 : no.t === 'elite' ? 4 : 5, pool:F.pool, chefe:chefe ? run.chefe : null, chefeMult:.6, elite:no.t === 'elite', seed:run.dif * 77 + run.camada * 19 + (run.escolha || 0)})}};
  },
  concluir(p, res, tok){
    const e = estadoModo('fendas'), run = e.c.run;
    if (!run || run.fim || txFeita('luta:' + tok)) return {rw:[], msg:'Expedição encerrada.'};
    marcarTx('luta:' + tok);
    Object.assign(run.hp, res.hpFinal || {});
    if (!res.win){ run.fim = 'derrota'; registrarAtividade('fendas'); return {rw:darRecompensas({gold:1500 + run.camada * 1000}, 'Fendas Dimensionais'), msg:'A expedição terminou. Você leva o que juntou até aqui.'}; }
    if (run.camada < ATIV.fendas.camadas){ run.camada++; run.escolha = null; run.oferta = ofertaBencaos(run); return {rw:[], continua:true, msg:'Uma bênção da fenda espera a sua escolha.'}; }
    run.fim = 'vitoria';
    const h = e.hist; h.max = Math.max(h.max != null ? h.max : -1, run.dif); h.concluidas = h.concluidas || {}; h.concluidas[run.dif] = 1;
    registrarAtividade('fendas');
    return {rw:darRecompensas(somarRw(ATIV.fendas.conclusao(run.dif), {bauMat:run.tesouros}), 'Fendas Dimensionais'), concluiu:true};
  },
  rapida(p){
    const d = Number(p.dif), h = estadoModo('fendas').hist;
    if (!(h.concluidas || {})[d]) return erro('Conclusão rápida só em dificuldade já concluída');
    if (!consumirTentativa('fendas')) return erro('As expedições de hoje já foram usadas');
    registrarAtividade('fendas');
    return {ok:true, rw:darRecompensas(ATIV.fendas.conclusao(d), 'Fendas Dimensionais (rápida)')};
  },
};

/* ----- 8. Desafio Infinito (rodada semanal, recordes, exaustão) ----- */
function condicaoInfinito(){ const e = estadoModo('infinito'), L = ATIV.infinito.condicoes; return L[numDia(diaChave()) >= 0 ? (parseInt(e.ciclo.slice(-2), 10) || 0) % L.length : 0]; }
function rodadaInfinito(){ const e = estadoModo('infinito'); if (!e.c.met){ e.c.etapa = 1; e.c.hp = {}; e.c.exaustos = []; e.c.met = {etapas:0, semBaixa:0, dano:0, derrotados:0}; e.c.marcos = {}; } return e.c; }
function pontosInfinito(e){
  const m = (e.c && e.c.met) || {etapas:0, semBaixa:0, dano:0, derrotados:0}, L = ATIV.infinito.condicoes, cond = L[(parseInt((e.ciclo || '').slice(-2), 10) || 0) % L.length].id;
  return cond === 'etapas' ? m.etapas : cond === 'sobrevivencia' ? m.etapas + m.semBaixa : cond === 'dano' ? Math.floor(m.dano / 10000) : m.derrotados;
}
MODOS.infinito = {
  preparar(){
    const R = rodadaInfinito(), time = S.team.filter(c => c && S.owned[c] && !R.exaustos.includes(c));
    if (!time.length) return erro('Toda a equipe está exausta: troque por personagens descansados na tela Equipe');
    const et = R.etapa, X = ATIV.infinito;
    return {ok:true, cfg:{titulo:`Desafio Infinito · Etapa ${et}`, hp:R.hp, excluir:R.exaustos,
      inimigos:gerarInimigos({nivel:X.nivel(et), n:Math.min(6, 3 + Math.floor(et / 5)), pool:['esqueleto', 'harpia', 'satiro', 'hoplita', 'sacerdote', 'lamina'], chefe:et % 10 === 0 ? ['minotauro', 'gorgona', 'hidra', 'ciclope'][(et / 10 - 1) % 4] : null, chefeMult:.5, elite:et % 5 === 0, seed:et * 41 + 9})}};
  },
  concluir(p, res, tok){
    const e = estadoModo('infinito'), R = rodadaInfinito();
    if (txFeita('luta:' + tok)) return {rw:[], msg:'Já registrado.'};
    marcarTx('luta:' + tok);
    Object.assign(R.hp, res.hpFinal || {});
    (res.mortos || []).forEach(c => { if (!R.exaustos.includes(c)) R.exaustos.push(c); });
    R.met.dano += res.stats ? res.stats.dealt : 0; R.met.derrotados += res.derrotados || 0;
    registrarAtividade('infinito');
    if (!res.win) return {rw:[], msg:'Personagens derrotados ficam exaustos até o fim da rodada.'};
    const et = R.etapa; R.etapa++; R.met.etapas++; if (!(res.mortos || []).length) R.met.semBaixa++;
    const h = e.hist; h.recorde = Math.max(h.recorde || 0, R.met.etapas); h.melhorPontos = Math.max(h.melhorPontos || 0, pontosInfinito(e));
    return {rw:darRecompensas(ATIV.infinito.porEtapa(et), 'Desafio Infinito'), etapa:et};
  },
};
function restaurarInfinito(){
  const e = estadoModo('infinito'); if (e.dd.restaurou) return erro('Restauração gratuita já usada hoje');
  e.dd.restaurou = 1; const R = rodadaInfinito(); Object.keys(R.hp).forEach(c => { if (R.hp[c] > 0) R.hp[c] = 1; });
  return {ok:true};
}
function coletarMarcoInfinito(p){
  const e = estadoModo('infinito'), R = rodadaInfinito(), m = ATIV.infinito.marcos.find(x => x.p === Number(p));
  if (!m) return erro('Marco inválido'); if (pontosInfinito(e) < m.p) return erro('Pontuação insuficiente');
  if (R.marcos[m.p] || txFeita('infinito:' + e.ciclo + ':' + m.p)) return erro('Já coletado nesta rodada');
  R.marcos[m.p] = 1; marcarTx('infinito:' + e.ciclo + ':' + m.p);
  return {ok:true, rw:darRecompensas(m.rw, 'Desafio Infinito: marco')};
}

/* ----- 9. Caminho dos Guardiões (personagens de teste padronizados) ----- */
function poolGuardioes(et){
  const rnd = seeded(et * 9973 + 5), ids = ROSTER.map(c => c.id).sort(() => rnd() - .5), G = ATIV.guardioes, pool = [];
  const quer = ['tanque', 'curandeiro'];
  quer.forEach(cls => { const c = ids.find(x => C(x).cls === cls && !pool.includes(x)); if (c) pool.push(c); });
  ids.forEach(x => { if (pool.length < G.poolTamanho && !pool.includes(x)) pool.push(x); });
  return pool;
}
const guardMax = () => estadoModo('guardioes').hist.max || 0;
MODOS.guardioes = {
  preparar(p){
    const et = Number(p.etapa), G = ATIV.guardioes;
    if (!(et >= 1 && et <= G.etapas)) return erro('Etapa inválida');
    if (et > guardMax() + 1) return erro('Conclua a etapa anterior primeiro');
    const pool = poolGuardioes(et), esc = (p.equipe || []).filter(c => pool.includes(c)).slice(0, 6);
    if (!esc.length) return erro('Escolha ao menos 1 personagem de teste');
    const lvl = G.nivel(et), eq = G.equipamento(et), stats = {};
    esc.forEach(c => { stats[c] = statsPadronizados(c, lvl, G.estrelas, eq); });
    return {ok:true, cfg:{titulo:`Caminho dos Guardiões · Etapa ${et}`, equipe:montarEquipeLivre(esc), stats,
      inimigos:gerarInimigos({nivel:lvl + 2, n:4, pool:['hoplita', 'sacerdote', 'lamina', 'harpia'], chefe:G.guardiao[(et - 1) % G.guardiao.length], chefeMult:.7, seed:et * 59})}};
  },
  concluir(p, res){
    const et = Number(p.etapa), h = estadoModo('guardioes').hist;
    if (!res.win) return {rw:[], msg:'Ajuste a combinação de personagens e tente de novo (tentativas livres).'};
    if (et !== (h.max || 0) + 1 || txFeita('guardioes:' + et)) return {rw:[], msg:'Etapa já concluída: sem nova recompensa (treino livre).'};
    marcarTx('guardioes:' + et); h.max = et;
    registrarAtividade('guardioes');
    return {rw:darRecompensas(ATIV.guardioes.recompensa(et), `Caminho dos Guardiões: etapa ${et}`)};
  },
};

/* ----- 10. Caçada aos Titãs (chefe rotativo, pontuação) ----- */
const titaDoDia = () => ATIV.titas.chefes[((numDia(diaChave()) % ATIV.titas.chefes.length) + ATIV.titas.chefes.length) % ATIV.titas.chefes.length];
/* v0.25: treino livre (pedido do usuário: lutar contra o titã que quiser, até para ver como ficou) — qualquer titã,
   sem gastar caçada, sem recompensa e sem mexer no recorde */
const titaPorId = id => ATIV.titas.chefes.find(c => c.id === id) || null;
function faixaTita(f){ let r = ATIV.titas.faixas[0]; ATIV.titas.faixas.forEach(x => { if (f >= x.f) r = x; }); return r; }
MODOS.titas = {
  preparar(p){
    const treino = !!(p && p.treino);
    if (!treino && tentativasRestantes('titas') <= 0) return erro('As 4 caçadas de hoje já foram feitas');
    if (!equipeOk()) return erro('Monte uma equipe primeiro');
    const T = treino && titaPorId(p.tita) || titaDoDia(), L = ATIV.titas.nivel(nivelMedioEquipe());
    const ini = gerarInimigos({nivel:L, n:1, pool:['esqueleto'], chefe:T.key, chefeMult:ATIV.titas.hpMult * (ATIV.titas.vidaPorMecanica[T.mec] || 1) / ENEMIES[T.key].hp, mec:T.mec, nomeChefe:T.n, seed:7});
    return {ok:true, cfg:{titulo:`${treino ? 'Treino' : 'Caçada aos Titãs'} · ${T.n}`, inimigos:ini, limite:ATIV.titas.turnosChefe, colosso:T.cena ? {cena:T.cena, epiteto:T.t} : null}, tita:T};
  },
  concluir(p, res, tok, virouDia = false){
    if (p && p.treino) return {rw:[], treino:true, pontos:Math.round(res.danoChefe || 0), faixa:faixaTita(Math.min(1, res.fracChefe || 0))};
    if (!virouDia && !consumirTentativa('titas', '_', 'luta:' + tok)) return {rw:[], msg:'Sem caçadas restantes hoje.'};
    const T = titaPorId(p && p.tita) || titaDoDia(), f = Math.min(1, res.fracChefe || 0), pts = Math.round((res.danoChefe || 0) * (res.win ? 1.5 : 1)), h = estadoModo('titas').hist;
    h.rec = h.rec || {}; const r = h.rec[T.id] || {f:0, pts:0}, novo = pts > r.pts;
    h.rec[T.id] = {f:Math.max(r.f, f), pts:Math.max(r.pts, pts)};
    const fx = faixaTita(f);
    if (!virouDia) registrarAtividade('titas');
    return {rw:darRecompensas(fx.rw, 'Caçada aos Titãs', {pesosCartas:ATIV.titas.pesosCartas}), faixa:fx, pontos:pts, recorde:novo};
  },
  rapida(){
    const T = titaDoDia(), r = (estadoModo('titas').hist.rec || {})[T.id];
    if (!r) return erro('Enfrente este titã uma vez antes da caçada rápida');
    if (!consumirTentativa('titas')) return erro('Sem caçadas restantes hoje');
    const fx = faixaTita(r.f);
    registrarAtividade('titas');
    return {ok:true, rw:darRecompensas(fx.rw, 'Caçada rápida', {pesosCartas:ATIV.titas.pesosCartas}), faixa:fx};
  },
};

/* =========================================================
   LUTAS — bilhete único por batalha (o resultado só é aplicado uma vez)
   ========================================================= */
function abrirLuta(id, p){
  const tok = id + '.' + Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 7);
  /* A rotação pode mudar antes da tela de resultado. Vincule o chefe ao bilhete. */
  if (id === 'titas' && !(p && p.treino)) p = {tita:titaDoDia().id};
  S.atividades.lutas[tok] = {id, p, dia:diaChave()};
  const ks = Object.keys(S.atividades.lutas); if (ks.length > 20) ks.slice(0, ks.length - 20).forEach(k => delete S.atividades.lutas[k]);
  return tok;
}
function resolverLuta(tok, res){
  const L = S.atividades.lutas[tok]; if (!L) return {dup:true, rw:[], msg:'Resultado já registrado.'};
  delete S.atividades.lutas[tok];
  /* A caçada iniciada ontem não desconta uma das quatro de hoje. */
  const virouDia = L.id === 'titas' && L.dia !== diaChave() && !(L.p && L.p.treino);
  const out = MODOS[L.id].concluir(L.p, res, tok, virouDia) || {rw:[]};
  save(); if (typeof renderHud === 'function') renderHud();
  return out;
}
/* configuração da batalha → objeto do motor de combate */
function opcoesBatalha(id, cfg){
  const M = ATIV.modos[id];
  return {mode:'atividade', ativ:id, title:cfg.titulo, inimigos:cfg.inimigos, mods:cfg.mods, ondas:cfg.ondas, limite:cfg.limite,
    equipe:cfg.equipe, stats:cfg.stats ? (c => cfg.stats[c]) : null, hp:cfg.hp, excluir:cfg.excluir, fundo:M.arte, chapter:1, stage:1, colosso:cfg.colosso};
}
/* luta rápida (sem animação): usada pelos testes e pela antiga Provação */
async function lutarAtividadeRapido(id, p){
  if (!atividadeLiberada(id)) return erro('Atividade bloqueada');
  const pr = MODOS[id].preparar(p); if (!pr.ok) return pr;
  const tok = abrirLuta(id, p), b = newBattle(Object.assign(opcoesBatalha(id, pr.cfg), {fast:true}));
  await battleLoop(b);
  const out = resolverLuta(tok, b.result);
  return Object.assign({ok:true, win:b.result.win, res:b.result}, out);
}
function conclusaoRapida(id, p = {}){
  if (!atividadeLiberada(id)) return erro('Atividade bloqueada');
  if (!MODOS[id].rapida) return erro('Esta atividade não tem conclusão rápida');
  const r = MODOS[id].rapida(p); if (r.ok){ save(); if (typeof renderHud === 'function') renderHud(); }
  return r;
}

/* ---------- compatibilidade v0.9: Provação de Equipe pela função antiga ---------- */
let provacaoEmCurso = false;
async function jogarProvacao(i){
  i = Number(i); if (!Number.isInteger(i)) return {ok:false, msg:'Desafio inválido'};
  if (provacaoEmCurso) return {ok:false, msg:'Indisponível'};
  provacaoEmCurso = true;
  try { const r = await lutarAtividadeRapido('equipe', {dif:i}); if (!r.ok) return r; return {ok:true, win:r.win, cartas:r.cartas || []}; }
  finally { provacaoEmCurso = false; }
}

/* =========================================================
   MATERIAIS: onde obter + usos (pergaminho, essência, pedra de afiar, selo, baú)
   ========================================================= */
const FONTES_EXTRAS = {minerio:['História e Treino AFK', 'Mercado'], pergaminho:['Mercado', 'Kits de eventos'], essencia:['Desafios da História', 'Mercado'], gold:['História', 'Treino AFK'], afiar:['Mercado'], selo:['Mercado'], bau_eq:['Mercado', 'Missões']};
function fontesMaterial(k){
  const ativ = Object.keys(ATIV.modos).filter(id => ATIV.modos[id].recursos.includes(k) || (k === 'cartas' && ATIV.modos[id].recursos.includes('cartas')));
  return {ativ, outras:FONTES_EXTRAS[k] || []};
}
function usarPergaminho(cid){
  const o = S.owned[cid]; if (!o) return erro('Personagem inválido');
  if (!(S.inv.pergaminho > 0)) return erro('Sem pergaminhos');
  if (!canLevel(o)) return erro('Limite de nível atingido: rompa o limite primeiro');
  S.inv.pergaminho--; o.lvl++; addDaily('levelup'); save(); return {ok:true};
}
function usarPedraAfiar(itemId){
  const it = itemById(itemId); if (!it) return erro('Peça inválida');
  if (!(S.inv.afiar > 0)) return erro('Sem pedras de afiar');
  if(!hfMelhorar(it))return erro('Esta peça atingiu o limite de refino');
  S.inv.afiar--; addDaily('enhance'); save(); return {ok:true};
}
function usarSeloArcano(uid){
  const k = cartaPorUid(uid); if (!k) return erro('Carta inválida');
  if (!(S.inv.selo > 0)) return erro('Sem selos arcanos');
  if (k.lvl >= tetoNivelCarta(k)) return erro('Nível máximo da carta');
  S.inv.selo--; k.lvl++; save(); return {ok:true};
}
/* os sorteios de UM baú de materiais (sem aplicar): usado ao abrir um e ao abrir todos (v0.23.1) */
function sorteioBauMat(){
  const B = BAU_MATERIAIS, m = {};
  for (let i = 0; i < B.sorteios; i++){ const t = B.tabela[pickRarity(B.tabela.map((_, j) => j), B.tabela.map(x => x[2]))]; m[t[0]] = (m[t[0]] || 0) + t[1]; }
  return m;
}
function abrirBauMateriais(){
  if (!(S.inv.bauMat > 0)) return erro('Sem baús');
  S.inv.bauMat--;
  const out = darRecompensas({mats:sorteioBauMat()}, 'Baú de materiais'); save(); return {ok:true, rw:out};
}
/* custo genérico em materiais/dracmas */
const custoOk = c => Object.keys(c).every(k => (k === 'gold' ? S.gold : (S.inv[k] || 0)) >= c[k]);
const faltaCusto = c => Object.keys(c).find(k => (k === 'gold' ? S.gold : (S.inv[k] || 0)) < c[k]);
function pagarCusto(c){ if (!custoOk(c)) return false; Object.keys(c).forEach(k => { if (k === 'gold') S.gold -= c[k]; else S.inv[k] -= c[k]; }); return true; }
const textoCusto = c => Object.keys(c).filter(k => c[k] > 0).map(k => k === 'gold' ? `🪙 ${fmt(c[k])}` : `${iconeMaterial(k)} ${c[k]}`).join(' + ');

/* ---------- habilidade especial (essência) ---------- */
const nivelHabilidade = cid => (S.owned[cid] && S.owned[cid].habNv) || 1;
function evoluirHabilidade(cid){
  const o = S.owned[cid]; if (!o) return erro('Personagem inválido');
  const nv = nivelHabilidade(cid); if (nv >= HABILIDADE_NIVEL.max) return erro('Habilidade no nível máximo');
  const c = HABILIDADE_NIVEL.custo(nv); if (!pagarCusto(c)) return erro('Recursos insuficientes', faltaCusto(c));
  o.habNv = nv + 1; save(); return {ok:true};
}

/* ---------- armadura exclusiva (seis peças; materiais universais) ---------- */
const temArmaduraExclusiva = cid => !!ARMADURA_EXCLUSIVA.personagens[cid];
const armaduraLiberada = cid => temArmaduraExclusiva(cid) && sistemaLiberado(cid, 'armadura');
function pecasArmadura(cid){ const o = S.owned[cid]; if (!o) return {}; o.armadura = o.armadura || {}; return o.armadura; }
const nivelMaxPeca = p => ARMADURA_EXCLUSIVA.nivel.base + (p.desp || 0) * ARMADURA_EXCLUSIVA.nivel.porDespertar;
function custoPeca(cid, pid, acao){
  const A = ARMADURA_EXCLUSIVA, p = pecasArmadura(cid)[pid];
  if (acao === 'forjar') return p ? null : A.forjar;
  if (!p) return null;
  if (acao === 'nivel') return p.nv >= nivelMaxPeca(p) ? null : A.nivel.custo(p.nv);
  if (acao === 'refino') return p.ref >= A.refino.max ? null : A.refino.custo(p.ref);
  if (acao === 'aprim') return p.apr >= A.aprimoramento.max ? null : A.aprimoramento.custo(p.apr);
  if (acao === 'desp') return p.desp >= A.despertar.max || p.nv < nivelMaxPeca(p) ? null : A.despertar.custo(p.desp);
  return null;
}
function melhorarPeca(cid, pid, acao){
  if (!armaduraLiberada(cid)) return erro('Armadura exclusiva bloqueada');
  if (!ARMADURA_EXCLUSIVA.pecas.some(x => x.id === pid)) return erro('Peça inválida');
  const c = custoPeca(cid, pid, acao); if (!c) return erro('Indisponível (máximo atingido ou requisito pendente)');
  if (!pagarCusto(c)) { const f = faltaCusto(c); return Object.assign(erro('Recursos insuficientes'), {falta:f}); }
  const P = pecasArmadura(cid);
  if (acao === 'forjar') P[pid] = {nv:1, ref:0, apr:0, desp:0};
  else if (acao === 'nivel') P[pid].nv++;
  else if (acao === 'refino') P[pid].ref++;
  else if (acao === 'aprim') P[pid].apr++;
  else if (acao === 'desp') P[pid].desp++;
  save(); return {ok:true};
}
function bonusArmadura(cid){
  const out = {hp:0, atk:0, def:0, spd:0, crit:0}, A = ARMADURA_EXCLUSIVA;
  if (!temArmaduraExclusiva(cid) || !S.owned[cid] || !sistemaLiberado(cid, 'armadura')) return out;
  const P = pecasArmadura(cid);
  A.pecas.forEach(d => { const p = P[d.id]; if (!p) return;
    const f = (1 + (p.nv - 1) * A.porNivel) * (1 + p.ref * A.porRefino) * (1 + p.apr * A.porAprimoramento) * (1 + p.desp * A.porDespertar);
    for (const k in d.at) out[k] += d.at[k] * f; });
  return out;
}

/* ---------- indicadores (pontos vermelhos) ---------- */
/* v1.33: bolinha = só o que dá para COLETAR agora (a lista detalhada continua em avisosAtividade) */
function avisoColetavel(id){
  if (!atividadeLiberada(id)) return false;
  if (id === 'torre') return exploracaoTorre().horas >= 1;
  if (id === 'defesa') return missoesAtivas().some(m => agoraConfiavel() >= m.fim);
  if (id === 'infinito') return avisosAtividade('infinito');
  return false;
}
function avisosAtividade(id){
  if (!atividadeLiberada(id)) return false;
  const e = estadoModo(id);
  if (id === 'torre') return exploracaoTorre().horas >= 1 || (!e.dd.rapida && (e.hist.max || 0) > 0);
  if (id === 'defesa') return tentativasRestantes('defesa') > 0 || missoesAtivas().some(m => agoraConfiavel() >= m.fim);
  if (id === 'infinito') return ATIV.infinito.marcos.some(m => pontosInfinito(e) >= m.p && !(rodadaInfinito().marcos || {})[m.p]);
  if (id === 'ruinas') return ruinasDoCiclo().some(r => r.nos.some(x => !x));
  if (id === 'guardioes') return guardMax() < ATIV.guardioes.etapas;
  if (['equipe', 'ascensao', 'titas', 'fendas', 'conquista'].includes(id)) return tentativasRestantes(id) > 0;
  if (id === 'forja') return ATIV.forja.linhas.some(l => tentativasRestantes('forja', l.id) > 0 && forjaMax(ATIV.forja.linhas.indexOf(l)) > 0) || ATIV.forja.linhas.some((l, i) => forjaMax(i) < ATIV.forja.fases);
  return false;
}
