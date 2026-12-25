/* KLEOS — v0.79: Desafios de Hefesto (PDF da Forja, pág. 8: diário, avançado/chefe e semanal).
   Usam a bigorna rítmica que já existe (minijogo dos Templos da Forja) e materiais que já existem:
   Pedra de Afiar (refino de peças convencionais) e dracmas (custo comum da fusão, do refino e da reforja).
   Nenhuma moeda nova. Quantidades PROVISÓRIAS, a calibrar com o ganho real por dia. */
const HF_DESAFIOS = {
  diario:{n:'Bigorna do Dia', d:'Forje uma peça na bigorna rítmica.', fase:6, rw:{gold:3000, mats:{afiar:2}}, extra:{perfeitos:6, mats:{afiar:1}}},
  chefe:{n:'Prova do Mestre Ferreiro', d:'Bigorna de chefe: a zona dourada se move.', fase:10, capitulo:2, rw:{gold:6000, mats:{afiar:4}}},
  semanal:{n:'Encomenda de Hefesto', d:'Faça operações na forja durante a semana.', meta:6, rw:{gold:20000, mats:{afiar:3}}}
};
function hfDesafiosEstado(){
  const e = S.hefestoDesafios || (S.hefestoDesafios = {});
  const dia = diaChave(), sem = cicloDe('semanal');
  if (e.dia !== dia){ e.dia = dia; e.diario = false; e.chefe = false; }
  if (e.sem !== sem){ e.sem = sem; e.semanal = false; }
  return e;
}
/* operações da forja (fusão, refino, reforja) nesta semana, pelo histórico */
function hfOperacoesSemana(){
  const sem = cicloDe('semanal');
  return (S.hefestoLog || []).filter(l => l && l.t && cicloDe('semanal', l.t) === sem).length;
}
function hfDesafioLiberado(tipo){
  const D = HF_DESAFIOS[tipo]; return !!D && !(D.capitulo && !(S.chapter >= D.capitulo));
}
function hfDesafioJogar(tipo){
  const D = HF_DESAFIOS[tipo], e = hfDesafiosEstado();
  if (!D || tipo === 'semanal') return {ok:false, msg:'Desafio inválido.'};
  if (!hfDesafioLiberado(tipo)) return {ok:false, msg:`Libera no capítulo ${D.capitulo}.`};
  if (e[tipo]) return {ok:false, msg:'Já concluído hoje.'};
  if (!(S.team || []).some(Boolean)) return {ok:false, msg:'Monte uma equipe primeiro.'};
  const p = {hefesto:tipo, linha:0, fase:D.fase};
  const tok = abrirLuta('forja', p); save();
  if (typeof abrirMinijogo === 'function') abrirMinijogo('forja', p, {titulo:D.n, inimigos:[{nivel:6 + D.fase * 2}]}, tok);
  return {ok:true, tok};
}
/* chamado por MODOS.forja.concluir quando a luta é um desafio de Hefesto */
function hfDesafioConcluir(p, res){
  const D = HF_DESAFIOS[p.hefesto], e = hfDesafiosEstado();
  if (!D) return {rw:[]};
  if (!res.win) return {rw:[], msg:'A peça se perdeu. Tente de novo hoje: nada foi consumido.'};
  if (e[p.hefesto]) return {rw:[], msg:'Já concluído hoje.'};
  e[p.hefesto] = true;
  const rw = {gold:D.rw.gold, mats:Object.assign({}, D.rw.mats)};
  const perf = res.forja && res.forja.perfeitos || 0;
  if (D.extra && perf >= D.extra.perfeitos) for (const k in D.extra.mats) rw.mats[k] = (rw.mats[k] || 0) + D.extra.mats[k];
  registrarAtividade('forja');
  return {rw:darRecompensas(rw, 'Forja de Hefesto')};
}
function hfDesafioSemanal(){
  const D = HF_DESAFIOS.semanal, e = hfDesafiosEstado();
  if (e.semanal) return {ok:false, msg:'Encomenda já entregue nesta semana.'};
  if (hfOperacoesSemana() < D.meta) return {ok:false, msg:`${plural(D.meta - hfOperacoesSemana(), 'Falta 1 operação', `Faltam ${D.meta - hfOperacoesSemana()} operações`)}.`};
  e.semanal = true; const rw = darRecompensas(D.rw, 'Forja de Hefesto'); save();
  return {ok:true, rw};
}
/* liga os desafios ao modo dos Templos da Forja sem mexer nas fases dele */
(function(){
  if (typeof MODOS !== 'object' || !MODOS.forja || MODOS.forja.hefestoLigado) return;
  const prep = MODOS.forja.preparar, conc = MODOS.forja.concluir;
  MODOS.forja.preparar = function(p){ return p && p.hefesto ? {ok:true, cfg:{titulo:HF_DESAFIOS[p.hefesto].n, inimigos:[{nivel:6 + HF_DESAFIOS[p.hefesto].fase * 2}]}} : prep.apply(this, arguments); };
  MODOS.forja.concluir = function(p, res){ return p && p.hefesto ? hfDesafioConcluir(p, res) : conc.apply(this, arguments); };
  MODOS.forja.hefestoLigado = true;
})();
