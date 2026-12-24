/* =========================================================
   PROGRESSÃO v0.9 — regras sem tela (testáveis): relógio de reset, estrelas e
   cópias, fragmentos, desbloqueio de sistemas e cartas.
   Todas as operações validam recursos antes de alterar o estado e não deixam
   saldo negativo; repetir uma operação já concluída não credita de novo.
   PENDÊNCIA DE LANÇAMENTO: invocações, compras, conversões e o relógio diário
   precisam de servidor autoritativo (aqui tudo roda no cliente, só para protótipo).
   ========================================================= */

/* ---------- relógio diário ----------
   Não confia cegamente no relógio do aparelho: o tempo nunca anda para trás
   (voltar o relógio não reabre benefícios). Adiantar o relógio só se resolve com servidor. */
function agoraConfiavel(){
  const n = window.__tempoSim != null ? window.__tempoSim : Date.now(); S.relogio = S.relogio || {ult:0}; /* __tempoSim: só a simulação econômica */
  const t = Math.max(n, S.relogio.ult || 0); S.relogio.ult = t; return t;
}
function diaChave(t){ const d = new Date((t != null ? t : agoraConfiavel()) - ECO.invocacao.resetHoraUTC * 3600e3); return d.toISOString().slice(0, 10); }

/* ---------- requisitos combináveis (nível + estrelas) ---------- */
const reqOk = (req, o) => !!o && (o.lvl || 0) >= (req.lvl || 0) && (o.stars || 1) >= (req.stars || 0);
const reqTexto = req => [req.lvl ? `Nv ${req.lvl}` : '', req.stars ? `${req.stars}★` : ''].filter(Boolean).join(' + ');
function sistema(id){ return ECO.desbloqueios.find(d => d.id === id); }
function sistemaLiberado(cid, id){ const d = sistema(id); return !!d && !d.emBreve && reqOk(d.req, S.owned[cid]); }

/* ---------- estrelas e cópias idênticas ---------- */
function garantirPersonagem(o){ if (!o) return o; if (!o.stars) o.stars = 1; if (o.copias == null) o.copias = 0; if (!Array.isArray(o.cartas)) o.cartas = [null, null, null, null, null]; return o; }
const copiasParaProxima = o => ECO.estrelas.copiasPorAvanco[(o.stars || 1) - 1];
/* v0.97: o personagem já não aproveita cópias? (na estrela máxima, ou com cópias guardadas que bastam para chegar nela) */
function copiaSemUso(cid){
  const o = S.owned[cid]; if (!o || o.teste) return false;
  const st = o.stars || 1, teto = ECO.estrelas.teto; if (st >= teto) return true;
  const falta = ECO.estrelas.copiasPorAvanco.slice(st - 1, teto - 1).reduce((a, b) => a + b, 0);
  return (o.copias || 0) >= falta;
}
/* recebe um personagem completo: novo (1★) ou cópia idêntica guardada para evoluir */
function ganharPersonagem(cid){
  if (!C(cid)) return null;
  if (!S.owned[cid]){ S.owned[cid] = garantirPersonagem({lvl:1, stars:1, eq:{}}); return 'novo'; }
  if (S.owned[cid].teste){ delete S.owned[cid].teste; return 'novo'; }   /* era só desbloqueio de teste: agora é dele de verdade */
  garantirPersonagem(S.owned[cid]).copias++; return 'copia';
}
/* ---------- desbloqueio de teste (CONFIG.dev.todosDesbloqueados) ---------- */
function aplicarDesbloqueioTeste(s){
  const reais = Object.values(s.owned).filter(o => !o.teste).map(o => o.lvl || 1);
  const lvl = Math.max(20, ...reais);
  let n = 0;
  ROSTER.forEach(c => { if (!s.owned[c.id]){ s.owned[c.id] = garantirPersonagem({lvl, stars:1, eq:{}, teste:true}); n++; } });
  return n;
}
function removerDesbloqueioTeste(s){
  let n = 0;
  Object.keys(s.owned).forEach(cid => { if (s.owned[cid].teste){ delete s.owned[cid]; n++; } });
  s.team = s.team.map(cid => cid && s.owned[cid] ? cid : null);
  if (s.escadaria) s.escadaria.equipe = s.escadaria.equipe.filter(cid => s.owned[cid] || ['zeus', 'poseidon'].includes(cid));
  return n;
}
function alternarDesbloqueioTeste(){
  const ligar = S.settings.todosTeste === false;
  S.settings.todosTeste = ligar;
  const n = ligar ? aplicarDesbloqueioTeste(S) : removerDesbloqueioTeste(S);
  save(); renderAll(); render_config();
  toast(ligar ? `${n} personagem(ns) desbloqueado(s) para teste` : `${n} personagem(ns) de teste removido(s)`);
}
/* ---------- modo teste: TODOS NO MÁXIMO (pedido do usuário para testar os heróis) ----------
   Guarda o progresso real de cada herói (nível, estrelas, XP e limite de nível) e coloca todos no nível
   máximo com estrelas máximas: todas as habilidades ativas e passivas liberadas. Desligar devolve exatamente
   o que era (o que for ganho em nível/estrela durante o teste não fica). Nada de ouro/diamante é gasto. */
function maximizarHeroi(s, cid){
  const o = garantirPersonagem(s.owned[cid]); if (!o || s.testeMax[cid]) return;
  s.testeMax[cid] = {lvl:o.lvl || 1, stars:o.stars || 1, xp:o.xp || 0, capOpen:o.capOpen || 0};
  Object.assign(o, {lvl:CONFIG.progressao.nivelMax, stars:ECO.estrelas.teto, xp:0, capOpen:CONFIG.progressao.nivelMax});
}
function manterTesteMax(s){ Object.keys(s.owned).forEach(cid => maximizarHeroi(s, cid)); }   /* heróis que chegarem durante o teste */
function alternarTesteMax(){
  const ligar = !S.testeMax;
  if (ligar){
    if (CONFIG.dev.todosDesbloqueados && S.settings.todosTeste === false){ S.settings.todosTeste = true; aplicarDesbloqueioTeste(S); }
    S.testeMax = {}; manterTesteMax(S);
  } else {
    Object.keys(S.testeMax).forEach(cid => { const o = S.owned[cid]; if (o) Object.assign(o, S.testeMax[cid]); });
    delete S.testeMax;
  }
  save(); renderAll(); if (typeof render_config === 'function' && $('s-config').classList.contains('on')) render_config();
  toast(ligar ? `Teste: ${Object.keys(S.owned).length} heróis no nível ${CONFIG.progressao.nivelMax}, ${ECO.estrelas.teto}★ e todas as habilidades` : 'Teste desligado: progresso real dos heróis restaurado');
}
function checarEstrela(cid){
  const o = S.owned[cid]; if (!o) return {ok:false, msg:'Personagem não obtido'};
  garantirPersonagem(o);
  if (o.stars >= ECO.estrelas.teto) return {ok:false, msg:'Estrela máxima', max:true};
  const need = copiasParaProxima(o);
  if (o.copias < need) return {ok:false, msg:`Faltam ${need - o.copias} cópia(s) idêntica(s)`, need};
  return {ok:true, need};
}
function evoluirEstrela(cid){ const v = checarEstrela(cid); if (!v.ok) return false; const o = S.owned[cid]; o.copias -= v.need; o.stars++; save(); return true; }

/* ---------- fragmentos ---------- */
const fragNecessarios = cid => ECO.fragmentos.paraFormar[C(cid).r] || 50;
const fragDisponiveis = cid => (S.inv.frag || {})[cid] || 0;
/* forma o personagem (se não tiver) ou uma cópia (se já tiver). Consumo validado: sem fragmentos suficientes, nada acontece */
function formarComFragmentos(cid){
  if (!C(cid)) return null; /* id inexistente quebrava ao ler a raridade */
  const need = fragNecessarios(cid), q = fragDisponiveis(cid);
  if (q < need) return null;
  S.inv.frag[cid] = q - need;
  const r = ganharPersonagem(cid); save(); return r;
}
function darFragmentos(cid, n){ S.inv.frag = S.inv.frag || {}; S.inv.frag[cid] = (S.inv.frag[cid] || 0) + n; }
function abrirFragAleatorio(){
  if (!(S.inv.fragAleat > 0)) return null; const pool = personagensElegiveisLoja(); if (!pool.length) return null;
  S.inv.fragAleat--; const cid = pick(pool), n = ECO.fragmentos.aleatorioQtd; darFragmentos(cid, n); save(); return [{cid, n}];
}
function abrirBauFragmentos(){
  if (!(S.inv.bauFrag > 0)) return null; const pool = personagensElegiveisLoja(); if (!pool.length) return null;
  S.inv.bauFrag--; const [vezes, n] = ECO.fragmentos.bauQtd, out = [];
  for (let i = 0; i < vezes; i++){ const cid = pick(pool); darFragmentos(cid, n); out.push({cid, n}); }
  save(); return out;
}
function usarSeletorFragmentos(cid){
  if (!(S.inv.seletorFrag > 0) || !personagensElegiveisLoja().includes(cid)) return null;
  S.inv.seletorFrag--; const n = ECO.fragmentos.seletorQtd; darFragmentos(cid, n); save(); return [{cid, n}];
}

/* ---------- cartas ---------- */
let _cartaSeq = 0;
function novaCarta(id){ return {uid:'k' + Date.now().toString(36) + (++_cartaSeq).toString(36) + Math.floor(Math.random() * 1296).toString(36), id, lvl:1, stars:1}; }
function ganharCarta(id){ if (!CARTA(id)) return null; S.cartas = S.cartas || []; const k = novaCarta(id); S.cartas.push(k); return k; }
const cartaPorUid = uid => (S.cartas || []).find(k => k.uid === uid);
function cartaEquipadaEm(uid){ for (const cid in S.owned){ const c = S.owned[cid].cartas; if (c && c.includes(uid)) return cid; } return null; }
const slotCartaLiberado = (cid, i) => Number.isInteger(i) && i >= 0 && i < ECO.cartas.slots.length && sistemaLiberado(cid, 'cartas') && reqOk(ECO.cartas.slots[i], S.owned[cid]);
function equiparCarta(cid, i, uid){
  const o = garantirPersonagem(S.owned[cid]), k = cartaPorUid(uid);
  if (!o || !k || !slotCartaLiberado(cid, i)) return {ok:false, msg:'Espaço bloqueado ou carta inexistente'};
  const em = cartaEquipadaEm(uid);
  if (em && em !== cid) return {ok:false, msg:`Esta carta está equipada em ${C(em).n}. Desequipe antes.`};
  o.cartas = o.cartas.map(x => x === uid ? null : x); /* trocar de espaço no mesmo personagem */
  o.cartas[i] = uid; save(); return {ok:true};
}
function desequiparCarta(cid, i){ const o = S.owned[cid]; if (!o || !o.cartas || !o.cartas[i]) return false; o.cartas[i] = null; save(); return true; }
function atributosCarta(k){
  const d = CARTA(k.id), C9 = ECO.cartas, f = (1 + (k.lvl - 1) * C9.nivelPorAtributo) * (1 + (k.stars - 1) * C9.estrelaPorAtributo), out = {};
  for (const a in d.at) out[a] = d.at[a] * f; return out;
}
const tetoNivelCarta = k => ECO.cartas.tetoNivel[CARTA(k.id).r];
function subirNivelCarta(uid){
  const k = cartaPorUid(uid); if (!k) return false;
  if (k.lvl >= tetoNivelCarta(k)) return false;
  const custo = ECO.cartas.custoNivel(k.lvl, CARTA(k.id).r); if (S.gold < custo) return false;
  S.gold -= custo; k.lvl++; save(); return true;
}
/* cópias idênticas livres (mesma carta, não equipadas) — cartas diferentes nunca servem */
function copiasLivresCarta(k){ return (S.cartas || []).filter(x => x.id === k.id && x.uid !== k.uid && !cartaEquipadaEm(x.uid)).sort((a, b) => a.stars - b.stars || a.lvl - b.lvl); }
function checarEstrelaCarta(uid){
  const k = cartaPorUid(uid); if (!k) return {ok:false, msg:'Carta inexistente'};
  if (k.stars >= ECO.estrelas.teto) return {ok:false, msg:'Estrela máxima', max:true};
  const need = ECO.estrelas.copiasPorAvanco[k.stars - 1], livres = copiasLivresCarta(k);
  if (livres.length < need) return {ok:false, msg:`Faltam ${need - livres.length} cópia(s) idêntica(s) livre(s)`, need};
  const cons = livres.slice(0, need);
  return {ok:true, need, consumir:cons.map(x => x.uid), investidas:cons.filter(x => x.lvl > 1 || x.stars > 1).length};
}
/* cópias já aprimoradas (nível/estrela) só são consumidas com confirmação explícita: antes o investimento sumia sem aviso */
function evoluirEstrelaCarta(uid, aceitarInvestidas = false){
  const v = checarEstrelaCarta(uid); if (!v.ok || (v.investidas && !aceitarInvestidas)) return false;
  S.cartas = S.cartas.filter(x => !v.consumir.includes(x.uid)); cartaPorUid(uid).stars++; save(); return true;
}
function somaCartas(cid){
  const o = S.owned[cid], tot = {hp:0, atk:0, def:0, spd:0, crit:0, roubo:0};
  ((o && o.cartas) || []).forEach((uid, i) => { if (!uid || !slotCartaLiberado(cid, i)) return; const k = cartaPorUid(uid); if (!k) return;
    const a = atributosCarta(k); for (const x in a) tot[x] = (tot[x] || 0) + a[x]; });
  return tot;
}

/* ---------- cálculo central de atributos: estrelas + cartas (sobre nível e equipamentos) ----------
   Usado pelo combate e pelas prévias (mesma lógica). Afinidade não dá poder de combate [v0.9]. */
function aplicarProgressao(cid, s){
  const c = C(cid), o = garantirPersonagem(S.owned[cid]), st = (o.stars || 1) - 1, bc = ECO.estrelas.bonusClasse[c.cls] || {};
  s.hp *= 1 + st * (bc.hp || 0); s.atk *= 1 + st * (bc.atk || 0); s.def *= 1 + st * (bc.def || 0); s.spd *= 1 + st * (bc.spd || 0); s.crit += st * (bc.crit || 0);
  const k = somaCartas(cid);
  s.hp *= 1 + k.hp; s.atk *= 1 + k.atk; s.def *= 1 + k.def; s.spd *= 1 + k.spd; s.crit += k.crit;
  s.roubo = k.roubo; s.hab = 1 + st * ECO.estrelas.habilidadePorEstrela + st * (bc.efeito || 0); s.cura = 1 + st * (bc.cura || 0);
  /* v0.10: armadura exclusiva (seis peças, materiais universais) e nível da habilidade especial (essência) */
  if (typeof bonusArmadura === 'function'){ const a = bonusArmadura(cid); s.hp *= 1 + a.hp; s.atk *= 1 + a.atk; s.def *= 1 + a.def; s.spd *= 1 + a.spd; s.crit += a.crit; }
  if (o.habNv > 1 && typeof HABILIDADE_NIVEL === 'object') s.hab += (o.habNv - 1) * HABILIDADE_NIVEL.porNivel;
  return s;
}
/* ---------- v1.31: Nível de Panteão (dracmas → bônus da conta). Números PROVISÓRIOS em PANTEAO (economia.js) ---------- */
const nivelPanteao = () => (S && S.panteao) || 0;
const panteaoLiberado = () => !!S && S.chapter >= PANTEAO.liberaCapitulo;
const custoPanteao = n => Math.round(PANTEAO.base * Math.pow(PANTEAO.cresce, n) / 1000) * 1000;
function subirPanteao(){
  const n = nivelPanteao();
  if (!panteaoLiberado()) return {ok:false, msg:`Libera no Capítulo ${PANTEAO.liberaCapitulo}`};
  if (n >= PANTEAO.teto) return {ok:false, msg:'Panteão no nível máximo'};
  const c = custoPanteao(n); if (!(S.gold >= c)) return {ok:false, msg:'Dracmas insuficientes'};
  S.gold -= c; S.panteao = n + 1; addDaily('panteao'); save(); return {ok:true, nivel:n + 1, custo:c};
}
function bonusPanteao(s){
  const n = nivelPanteao(); if (!n) return s;
  const B = PANTEAO.bonus; return Object.assign({}, s, {hp:s.hp * (1 + B.hp * n), atk:s.atk * (1 + B.atk * n), def:s.def * (1 + B.def * n)});
}
