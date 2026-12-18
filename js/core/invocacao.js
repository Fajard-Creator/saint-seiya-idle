/* =========================================================
   INVOCAÇÕES v0.9 — banners, rotação sazonal, garantias (pity), benefícios
   diários, pontos de invocação, lojas de pontos e Provação de Equipe.
   Regras sem tela (testáveis). Todas validam recursos antes de alterar o estado.
   PENDÊNCIA DE LANÇAMENTO: sorteio, saldos e relógio precisam de servidor autoritativo.
   ========================================================= */
const DIA_MS = 86400e3;
/* ---------- transações protegidas contra duplicação (mesmo id = mesma operação) ---------- */
function transacao(id, fn){
  S.transacoes = S.transacoes || {};
  if (id && S.transacoes[id]) return Object.assign({repetida:true}, S.transacoes[id]);
  const r = fn();
  if (id && r && r.ok){ S.transacoes[id] = {ok:true, resumo:r.resumo || null}; const ks = Object.keys(S.transacoes); if (ks.length > 300) delete S.transacoes[ks[0]]; save(); }
  return r;
}
const novaTx = () => 'tx' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- rotação sazonal [v0.9: 14 dias; a cada 2 banners os não superiores entram no permanente] ---------- */
function cicloSazonal(t){
  const ini = Date.parse(ECO.banners.inicio + 'T00:00:00Z'), dur = ECO.banners.duracaoSazonal * DIA_MS, now = t != null ? t : agoraConfiavel();
  const idx = Math.max(0, Math.floor((now - ini) / dur));
  return {idx, inicio:ini + idx * dur, fim:ini + (idx + 1) * dur};
}
const sazonalDoCiclo = j => ECO.banners.sazonais[j % ECO.banners.sazonais.length];
const RAR_SUPERIOR = () => ECO.pityPersonagem.raridadeSuperior;
/* estreias já transferidas: todos os banners dos ciclos anteriores ao último par completo (dia 29, 57, …) */
function estreiasTransferidas(t){
  const {idx} = cicloSazonal(t), lim = 2 * Math.floor(idx / 2), out = new Set();
  for (let j = 0; j < lim; j++) sazonalDoCiclo(j).estreias.forEach(cid => { if (C(cid).r !== RAR_SUPERIOR()) out.add(cid); }); /* exceção obrigatória: superiores não entram */
  return out;
}
function estreiasPendentes(t){ const tr = estreiasTransferidas(t), out = new Set(); ECO.banners.sazonais.forEach(b => b.estreias.forEach(cid => { if (!tr.has(cid)) out.add(cid); })); return out; }
/* catálogo permanente: sem a categoria superior e sem estreias ainda não transferidas */
function poolPermanente(elemento, t){
  const pend = estreiasPendentes(t);
  return ROSTER.filter(c => c.r !== RAR_SUPERIOR() && (ECO.taxasPersonagem[c.r] || 0) > 0 && !pend.has(c.id) && (!elemento || c.el === elemento)).map(c => c.id);
}
const personagensElegiveisLoja = t => poolPermanente(null, t); /* mesma elegibilidade do permanente (inclui transferidos) */

/* ---------- banners ---------- */
function bannersAtivos(t){
  const cs = cicloSazonal(t), saz = sazonalDoCiclo(cs.idx);
  const lista = ECO.banners.permanentes.map(b => Object.assign({permanente:true}, b));
  if ((t != null ? t : agoraConfiavel()) < Date.parse(ECO.banners.inicio + 'T00:00:00Z')) return lista; /* antes da estreia: só permanentes */
  lista.splice(1, 0, Object.assign({}, saz, {id:saz.id, tipo:'personagem', familia:'sazonal', sazonal:true, fim:cs.fim, ciclo:cs.idx}));
  return lista;
}
const bannerPorId = (id, t) => bannersAtivos(t).find(b => b.id === id);
function poolBanner(b, t){
  if (b.tipo === 'carta') return CARTAS.map(c => c.id);
  const base = poolPermanente(b.elemento, t);
  return b.destaque ? [...new Set([...base, ...b.destaque.filter(cid => C(cid).r !== RAR_SUPERIOR() || b.superior)])] : base;
}
const raridadeDe = (b, id) => b.tipo === 'carta' ? CARTA(id).r : C(id).r;
function taxasBanner(b, t){
  const rars = b.tipo === 'carta' ? ECO.cartas.raridades : CHAR_RAR, base = b.tipo === 'carta' ? ECO.taxasCarta : ECO.taxasPersonagem, pool = poolBanner(b, t);
  return rars.map(r => ({r, w:pool.some(id => raridadeDe(b, id) === r) ? (base[r] || 0) : 0}));
}
const pityCfg = b => b.tipo === 'carta' ? ECO.pityCarta : ECO.pityPersonagem;
/* um banner só abre se o catálogo dele consegue cumprir as garantias aprovadas; senão fica "em breve"
   (ex.: Chama Eterna sem Épico/Lendário de Fogo travava na múltipla e na garantia de 40). As regras não mudam. */
function bannerPendencia(b, t){
  if (!b) return 'banner inexistente';
  const P = pityCfg(b), pool = poolBanner(b, t);
  if (!pool.length) return 'ainda não há conteúdo neste banner';
  if (!pool.some(id => ordemRar(b, raridadeDe(b, id)) >= ordemRar(b, P.multiplaMinimo))) return `ainda não há ${b.tipo === 'carta' ? 'carta' : 'personagem'} ${RAR[P.multiplaMinimo].n} ou superior para a garantia da múltipla`;
  /* v0.85 (decisão do proprietário, 17/12): falta a raridade exata da garantia da múltipla → a garantia "Épico+" sempre
     virava Lendário (Chama Eterna sem Épico de fogo: cada ×10 dava um Hércules). Fecha até existir. */
  if (!pool.some(id => raridadeDe(b, id) === P.multiplaMinimo)) return `ainda não há ${b.tipo === 'carta' ? 'carta' : 'personagem'} ${RAR[P.multiplaMinimo].n}${b.elemento ? ' de ' + ELEM[b.elemento].n : ''}: sem ele, a garantia da múltipla daria sempre uma raridade acima`;
  if (P.lendario && !pool.some(id => raridadeDe(b, id) === 'lendario')) return `ainda não há ${b.tipo === 'carta' ? 'carta' : 'personagem'} Lendário para a garantia de ${P.lendario} invocações`;
  return null;
}
const ofereceSuperior = (b, t) => { const P = pityCfg(b); return !!P.superior && poolBanner(b, t).some(id => raridadeDe(b, id) === P.raridadeSuperior); };
/* v0.26: o Mítico em destaque do banner (Hades no Senhor do Submundo...) e o contador da garantia dele, por banner */
const miticoDestaque = (b, t) => { const P = pityCfg(b); if (!b || !P.destaqueMitico || !b.destaque) return null; const pool = poolBanner(b, t); return b.destaque.find(id => C(id).r === P.raridadeSuperior && pool.includes(id)) || null; };
const contDestaque = b => ((S.pityDestaque || {})[b.id] || 0);
function estadoPity(fam){ S.pity = S.pity || {}; return S.pity[fam] = S.pity[fam] || {lend:0, sup:0}; }
function estadoDiaBanner(id){ S.bannerDia = S.bannerDia || {}; const d = diaChave(); let e = S.bannerDia[id]; if (!e || e.dia !== d) e = S.bannerDia[id] = {dia:d, gratis:false, multi:false}; return e; }
/* [v0.9] custo: 1ª individual do dia grátis; individual 1; 1ª múltipla do dia 9; múltiplas seguintes 10 (por banner, sem acumular) */
function custoInvocacao(b, n){
  const e = estadoDiaBanner(b.id), I = ECO.invocacao;
  if (n === 1) return e.gratis ? {bilhetes:I.custoIndividual} : {bilhetes:0, gratis:true};
  return e.multi ? {bilhetes:I.custoMultipla} : {bilhetes:I.custoMultiplaDesconto, desconto:true};
}
const bilheteDe = b => b.tipo === 'carta' ? 'bilheteCarta' : 'bilhetePers';
const ordemRar = (b, r) => (b.tipo === 'carta' ? ECO.cartas.raridades : CHAR_RAR).indexOf(r);
function escolherDaRaridade(b, r, t){
  const pool = poolBanner(b, t).filter(id => raridadeDe(b, id) === r);
  if (b.destaque){ const dest = pool.filter(id => b.destaque.includes(id)); if (dest.length && Math.random() < ECO.banners.destaqueChance) return pick(dest); }
  return pool.length ? pick(pool) : null;
}
/* sorteia um resultado aplicando as garantias. forcarMin = raridade mínima (última da múltipla sem Épico+) */
function sortearUm(b, forcarMin, t){
  const P = pityCfg(b), st = estadoPity(b.familia), sup = ofereceSuperior(b, t), rs = taxasBanner(b, t);
  const dm = miticoDestaque(b, t), pd = S.pityDestaque = S.pityDestaque || {};
  st.lend++; if (sup) st.sup++; if (dm) pd[b.id] = (pd[b.id] || 0) + 1;
  const destVence = !!dm && pd[b.id] >= P.destaqueMitico;
  const supVence = sup && st.sup >= P.superior, lendVence = P.lendario && st.lend >= P.lendario;
  let forc = null;
  if (destVence) forc = P.raridadeSuperior;   /* v0.26: a garantia do destaque vem antes das outras (as outras não se perdem) */
  else if (supVence && (P.coincidencia === 'superiorPrimeiro' || !lendVence)) forc = P.raridadeSuperior; /* coincidência: o Lendário fica para a próxima, sem se perder */
  else if (lendVence) forc = 'lendario';
  let r = forc;
  if (!r){ const elig = forcarMin ? rs.filter(x => ordemRar(b, x.r) >= ordemRar(b, forcarMin)) : rs; r = pickRarity(elig.map(x => x.r), elig.map(x => x.w)); }
  const id = destVence ? dm : escolherDaRaridade(b, r, t); if (!id) return null;
  if (dm && id === dm) pd[b.id] = 0;
  if (r === P.raridadeSuperior){ if (forc === r || P.reiniciarAoObterAntes) st.sup = 0; if (P.superiorReiniciaLendario) st.lend = 0; }
  if (r === 'lendario' && (forc === 'lendario' || P.reiniciarAoObterAntes)) st.lend = 0;
  return {id, r, garantia:destVence ? 'destaque' : forc};
}
/* invocação completa (n = 1 ou 10). Atômica: valida bilhetes antes; entrega, pontos, pity e histórico juntos */
function invocar(bannerId, n, txId){
  return transacao(txId, () => {
    const t = agoraConfiavel(), b = bannerPorId(bannerId, t);
    if (!b || (n !== 1 && n !== 10)) return {ok:false, msg:'Banner ou quantidade inválida'};
    const pend = bannerPendencia(b, t); if (pend) return {ok:false, msg:'Em breve: ' + pend};
    const custo = custoInvocacao(b, n), tk = bilheteDe(b);
    if ((S.inv[tk] || 0) < custo.bilhetes) return {ok:false, msg:'Bilhetes insuficientes'};
    const P = pityCfg(b), res = [], pityAntes = JSON.stringify(estadoPity(b.familia)), destAntes = contDestaque(b);
    for (let i = 0; i < n; i++){
      const precisaMin = n === 10 && i === 9 && !res.some(x => ordemRar(b, x.r) >= ordemRar(b, P.multiplaMinimo));
      const x = sortearUm(b, precisaMin ? P.multiplaMinimo : null, t);
      if (!x){ S.pity[b.familia] = JSON.parse(pityAntes); if (S.pityDestaque) S.pityDestaque[b.id] = destAntes; return {ok:false, msg:'Banner sem conteúdo'}; } /* nada é aplicado pela metade */
      res.push(x);
    }
    S.inv[tk] -= custo.bilhetes;
    const e = estadoDiaBanner(b.id); if (custo.gratis) e.gratis = true; if (custo.desconto) e.multi = true;
    const tipoPts = b.tipo === 'carta' ? 'carta' : 'personagem';
    S.pontos = S.pontos || {personagem:0, carta:0}; S.pontos[tipoPts] += n * ECO.invocacao.pontosPorInvocacao; /* [v0.9] igual para qualquer raridade */
    res.forEach(x => {
      if (b.tipo === 'carta'){ ganharCarta(x.id); x.entrega = 'carta'; return; }
      /* v0.97: cópia de quem já está no máximo vira pontos de personagem pela raridade */
      const bonus = copiaSemUso(x.id) && ECO.invocacao.bonusCopiaMaxima[C(x.id).r];
      if (bonus){ S.pontos.personagem += bonus; x.entrega = 'maximo'; x.bonus = bonus; return; }
      x.entrega = ganharPersonagem(x.id);
    });
    S.historicoInv = (S.historicoInv || []).concat(res.map(x => ({b:b.id, id:x.id, r:x.r, g:x.garantia || null, t}))).slice(-300);
    if (b.tipo !== 'carta') S.gachaLog = (S.gachaLog || []).concat(res.map(x => ({id:x.id, r:x.r, t}))).slice(-100);
    save(); return {ok:true, res, custo, resumo:res.map(x => x.id).join(',')};
  });
}
function comprarBilhetes(tipo, qtd, txId){
  return transacao(txId, () => {
    /* tipo e quantidade validados: tipo desconhecido gerava preço NaN e corrompia os diamantes */
    if (!['personagem', 'carta'].includes(tipo) || !Number.isInteger(qtd) || qtd <= 0 || qtd > 1000) return {ok:false, msg:'Compra inválida'};
    const preco = ECO.invocacao.bilheteEmDiamantes[tipo] * qtd, k = tipo === 'carta' ? 'bilheteCarta' : 'bilhetePers';
    if (!Number.isFinite(preco) || S.gems < preco) return {ok:false, msg:'Diamantes insuficientes'};
    S.gems -= preco; S.inv[k] = (S.inv[k] || 0) + qtd; save(); return {ok:true}; });
}

/* ---------- lojas de pontos [v0.9: sem limites; o saldo é o limitador; preços provisórios] ---------- */
function comprarCartaLoja(r, modo, cartaId, txId){
  return transacao(txId, () => {
    const precos = ECO.lojaCartas[r]; if (!precos) return {ok:false, msg:'Raridade inválida'};
    if (modo !== 'aleatoria' && modo !== 'escolha') return {ok:false, msg:'Modalidade inválida'}; /* antes, qualquer outro valor virava compra aleatória */
    const preco = precos[modo === 'escolha' ? 1 : 0], pool = CARTAS.filter(c => c.r === r);
    if (modo === 'escolha' && !(cartaId && CARTA(cartaId) && CARTA(cartaId).r === r)) return {ok:false, msg:'Escolha uma carta desta raridade'};
    S.pontos = S.pontos || {personagem:0, carta:0};
    if (S.pontos.carta < preco) return {ok:false, msg:'Pontos de cartas insuficientes'};
    const id = modo === 'escolha' ? cartaId : pick(pool).id;
    S.pontos.carta -= preco; const k = ganharCarta(id); save(); return {ok:true, carta:k, resumo:id};
  });
}
function itensLojaPersonagens(){
  const L = ECO.lojaPersonagens, it = [
    {id:'fragAleatorio', n:`Fragmentos aleatórios ×${ECO.fragmentos.aleatorioQtd}`, preco:L.fragAleatorio},
    {id:'fragEspecifico', n:`Fragmentos à escolha ×${ECO.fragmentos.aleatorioQtd}`, preco:L.fragEspecifico, escolha:true},
    {id:'bauFragmentos', n:'Baú de fragmentos', preco:L.bauFragmentos}];
  for (const r in L.personagem){ it.push({id:'pers-' + r + '-aleatorio', n:`Personagem ${RAR[r].n} aleatório`, preco:L.personagem[r][0], r});
    it.push({id:'pers-' + r + '-escolha', n:`Personagem ${RAR[r].n} à escolha`, preco:L.personagem[r][1], r, escolha:true}); }
  const preco=L.escolhaMitica.preco;
  if(Number.isSafeInteger(preco)&&preco>0)it.push({id:'pers-mitico-escolha',n:'Personagem Mítico à escolha',preco,r:'mitico',escolha:true});
  return it;
}
function catalogoItemLoja(it){
  if(it.r==='mitico')return [...new Set(ECO.lojaPersonagens.escolhaMitica.ids)].filter(id=>ROSTER.some(c=>c.id===id&&c.r==='mitico'));
  return personagensElegiveisLoja().filter(id=>!it.r||C(id).r===it.r);
}
function comprarLojaPersonagem(itemId, cid, txId){
  return transacao(txId, () => {
    const it = itensLojaPersonagens().find(x => x.id === itemId); if (!it) return {ok:false, msg:'Item inválido'};
    const eleg = catalogoItemLoja(it); S.pontos = S.pontos || {personagem:0, carta:0};
    if (it.escolha && !eleg.includes(cid)) return {ok:false, msg:'Personagem fora do catálogo autorizado'};
    if (it.r && it.escolha && C(cid).r !== it.r) return {ok:false, msg:'Raridade não corresponde'};
    const poolR = it.r ? eleg.filter(x => C(x).r === it.r) : eleg; if (!poolR.length) return {ok:false, msg:'Sem personagens elegíveis'};
    if (S.pontos.personagem < it.preco) return {ok:false, msg:'Pontos de personagens insuficientes'};
    S.pontos.personagem -= it.preco; let out;
    if (itemId === 'fragAleatorio'){ const c = pick(eleg); darFragmentos(c, ECO.fragmentos.aleatorioQtd); out = {cid:c, frag:ECO.fragmentos.aleatorioQtd}; }
    else if (itemId === 'fragEspecifico'){ darFragmentos(cid, ECO.fragmentos.aleatorioQtd); out = {cid, frag:ECO.fragmentos.aleatorioQtd}; }
    else if (itemId === 'bauFragmentos'){ S.inv.bauFrag = (S.inv.bauFrag || 0) + 1; out = {bau:1}; }
    else { const c = it.escolha ? cid : pick(poolR); out = {cid:c, entrega:ganharPersonagem(c)}; }
    save(); return Object.assign({ok:true, resumo:itemId}, out);
  });
}

/* ---------- Provação de Equipe [v0.9: 3 desafios por dia; pacotes de cartas; nunca Primevas] ---------- */
function estadoProvacao(){ const d = diaChave(); if (!S.provacao || S.provacao.dia !== d) S.provacao = {dia:d, feitos:[]}; return S.provacao; }
/* v0.10: a Provação virou uma atividade da Central (js/core/atividades.js): pacoteProvacao e
   jogarProvacao continuam lá, com o mesmo contador diário (S.provacao) e a mesma regra sem Primevas. */
