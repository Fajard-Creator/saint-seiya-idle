/* =========================================================
   EVENTOS (v0.15) — os cartazes viraram eventos de verdade.
   Cada evento tem: estado (ativo / bloqueado / encerrado), duração, descrição, requisitos explicados,
   progresso, marcos com resgate único e o botão "Ir ao local", que leva direto ao conteúdo certo.

   Tudo aqui é PROVISÓRIO e aguarda aprovação do criador: pontos por ação, marcos, recompensas e duração.
   Não há moeda nova. Os "ramos de oliveira" e as "brasas do Tártaro" são só a pontuação do evento e zeram a
   cada edição. As recompensas são itens que já existem (Kit do Festival, baús).
   Edição = ciclo sazonal de 14 dias, o mesmo dos banners. Marcos alcançados e não resgatados numa edição
   que acabou vão para o Correio (nada se perde nem se duplica).
   ========================================================= */
const EVENTOS = {
  lista:[
    {id:'panatenaico', n:'Festival Panatenaico', tipo:'pontos', ponto:'ramos de oliveira', ponto1:'ramo de oliveira', arte:'lobby/acropole', cor:'#d8b070',
      d:'A Acrópole celebra os heróis. Cada vitória na História e cada atividade concluída na Central rendem ramos de oliveira; os marcos dão Kits do Festival.',
      fontes:{historia:1, atividade:1},
      marcos:[{p:5, rw:{kit_evento:1}}, {p:15, rw:{kit_evento:1}}, {p:30, rw:{kit_evento:2}}],
      locais:[{t:'Ir à História', f:"irEvento('historia')"}, {t:'Central de Atividades', f:"irEvento('central')"}]},
    {id:'destaque', n:'Destaque do Oráculo', tipo:'destaque', cor:'#c48cff',
      d:'O herói em destaque no banner sazonal tem chance aumentada no Oráculo enquanto o banner durar.'},
    {id:'tartaro', n:'Forja do Tártaro', tipo:'pontos', ponto:'brasas do Tártaro', ponto1:'brasa do Tártaro', arte:'atividades/forja', cor:'#ff6a3a',
      d:'Sob as Ruínas Ancestrais arde a forja do Tártaro. Cada grupo, baú ou guardião vencido nas ruínas rende brasas; os marcos dão baús. Equipamentos Primevos podem cair nas ruínas (raríssimo, nunca garantido).',
      fontes:{ruinas:1}, req:{atividade:'ruinas'},
      marcos:[{p:3, rw:{bau_eq:1}}, {p:8, rw:{bau_eq:2}}, {p:18, rw:{bau_rec:1}}],
      locais:[{t:'Ir às Ruínas', f:"irEvento('ruinas')"}]},
  ],
};
const evento = id => EVENTOS.lista.find(e => e.id === id);
function edicaoEventos(t){ const c = cicloSazonal(t); return {idx:c.idx, fim:c.fim}; }

/* save: só acrescenta (S.eventos[id] = {ed, p, res:{índice do marco:1}}) */
function prepararEventos(s){
  s.eventos = s.eventos || {};
  EVENTOS.lista.forEach(e => { if (!s.eventos[e.id]) s.eventos[e.id] = {ed:null, p:0, res:{}}; });
  return s;
}
/* troca de edição: o que foi alcançado e não resgatado vai para o Correio; a pontuação zera */
function virarEdicaoEvento(e){
  if (!S.eventos || !S.eventos[e.id]) prepararEventos(S);
  const st = S.eventos[e.id], ed = edicaoEventos().idx;
  if (st.ed === ed) return st;
  if (st.ed != null && e.marcos){
    const itens = {};
    e.marcos.forEach((m, i) => { if (st.p >= m.p && !st.res[i]) for (const k in m.rw) itens[k] = (itens[k] || 0) + m.rw[k]; });
    if (Object.keys(itens).length){
      const id = Math.max(100, ...S.mail.map(m => m.id || 0)) + 1;
      S.mail.push({id, from:e.n, t:'Recompensas do evento', body:'Marcos alcançados e não resgatados na edição que terminou.', itens, read:false});
    }
  }
  st.ed = ed; st.p = 0; st.res = {};
  return st;
}
function estadoEvento(e){
  if (e.req && e.req.atividade && !atividadeLiberada(e.req.atividade))
    return {k:'bloqueado', motivo:faltasAtividade(e.req.atividade), como:`Desbloqueie ${ATIV.modos[e.req.atividade].n} na Central de Atividades.`};
  if (e.tipo === 'destaque' && !bannersAtivos().some(b => b.sazonal)) return {k:'encerrado', motivo:['Sem banner sazonal no momento']};
  return {k:'ativo'};
}
/* soma pontos dos eventos que contam esta fonte (chamado pelas vitórias e conclusões) */
function pontuarEvento(fonte, n = 1){
  if (!S) return;
  EVENTOS.lista.forEach(e => { if (!e.fontes || !e.fontes[fonte]) return; if (estadoEvento(e).k !== 'ativo') return;
    const st = virarEdicaoEvento(e); st.p += e.fontes[fonte] * n; });
}
/* resgate único por marco e por edição: um segundo clique (ou recarga) não duplica */
function resgatarMarcoEvento(id, i){
  const e = evento(id); if (!e || !e.marcos || !e.marcos[i]) return {ok:false, msg:'Marco inexistente'};
  const st = virarEdicaoEvento(e), m = e.marcos[i];
  if (st.res[i]) return {ok:false, msg:'Já resgatado'};
  if (st.p < m.p){ const f = m.p - st.p; return {ok:false, msg:`${plural(f, 'Falta', 'Faltam')} ${f} ${plural(f, e.ponto1 || e.ponto, e.ponto)}`}; }
  st.res[i] = 1;
  for (const k in m.rw) S.inv[k] = (S.inv[k] || 0) + m.rw[k];
  return {ok:true, rw:m.rw};
}
function avisosEventos(){
  if (!S) return false;
  return EVENTOS.lista.some(e => e.marcos && estadoEvento(e).k === 'ativo' && (() => { const st = virarEdicaoEvento(e); return e.marcos.some((m, i) => st.p >= m.p && !st.res[i]); })());
}
