/* =========================================================
   MERCADO DA ÁGORA — regras (v0.17, PDF §17/§18). Dados em js/config/mercado.js.
   - Grátis e Recursos: funcionam de verdade (moedas do jogo), com limite por dia/semana.
   - Diamantes e Passe (dinheiro real): SÓ SIMULAÇÃO. Nada é cobrado, nada é creditado, nenhum dado de
     pagamento é pedido. Fica só um contador local de simulações.
   - Visual: as 3 molduras pintadas compram com diamantes do jogo e entram no perfil; o resto é prévia.
   Nada é gasto sozinho: toda compra parte de um toque do jogador (e diamantes pedem confirmação na tela).
   ========================================================= */
function prepararMercado(s){
  if (!s.mercado || typeof s.mercado !== 'object') s.mercado = {};
  const M = s.mercado;
  if (!M.c || typeof M.c !== 'object') M.c = {};          /* compras por produto: {id:{k:ciclo, n}} */
  if (!Array.isArray(M.cos)) M.cos = [];                    /* cosméticos comprados (ids de produto) */
  if (typeof M.sim !== 'number') M.sim = 0;                 /* simulações de compra com dinheiro real */
  return s;
}
const mkM = () => prepararMercado(S).mercado;   /* estado sempre pronto, mesmo em save antigo */
const mercadoProduto = id => MERCADO.produtos.find(p => p.id === id);
/* chave do ciclo de limite (o reinício diário segue o mesmo horário do resto do jogo) */
function mercadoCiclo(por){
  const d = diaChave();
  return por === 'diario' ? d : por === 'semanal' ? semanaId(d) : por === 'mensal' ? d.slice(0, 7) : por === 'temporada' ? 'T' + Math.floor(Date.parse(d) / (MERCADO.passe.dias * 864e5)) : 'conta';
}
function mercadoUsado(p){
  if (!p.lim) return 0;
  const r = mkM().c[p.id];
  return r && r.k === mercadoCiclo(p.lim.por) ? r.n : 0;
}
/* estado de compra: {pode, motivo, resta} */
function mercadoDisp(p){
  if (p.previa) return {pode:false, motivo:'Em breve', resta:0};
  if (p.moldura && mkM().cos.includes(p.id)) return {pode:false, motivo:'Já é seu', resta:0, tem:true};
  const resta = p.lim ? p.lim.n - mercadoUsado(p) : Infinity;
  if (resta <= 0) return {pode:false, motivo:{diario:'Volta amanhã', semanal:'Volta na segunda', mensal:'Volta no próximo mês', temporada:'Na próxima temporada', conta:'Já resgatado'}[p.lim.por], resta:0};
  return {pode:true, resta};
}
const mercadoMoeda = p => p.preco.gold != null ? 'gold' : p.preco.gems != null ? 'gems' : p.preco.brl != null ? 'brl' : 'gratis';
const mercadoReal = p => mercadoMoeda(p) === 'brl';
const fmtBRL = v => 'R$ ' + v.toFixed(2).replace('.', ',');
function mercadoMarcar(p){ if (!p.lim) return; const k = mercadoCiclo(p.lim.por), r = mkM().c[p.id]; mkM().c[p.id] = {k, n:(r && r.k === k ? r.n : 0) + 1}; }

/* compra com moedas do JOGO (ou resgate grátis). Devolve {ok, msg, linhas}. */
function comprarMercado(id){
  const p = mercadoProduto(id); if (!p) return {ok:false, msg:'Produto inexistente'};
  if (mercadoReal(p)) return {ok:false, msg:'Compra com dinheiro real só em simulação'};
  const d = mercadoDisp(p); if (!d.pode) return {ok:false, msg:d.motivo};
  const m = mercadoMoeda(p), preco = m === 'gratis' ? 0 : p.preco[m];
  if (preco > 0 && (S[m] || 0) < preco) return {ok:false, msg:m === 'gold' ? 'Dracmas insuficientes' : 'Diamantes insuficientes'};
  if (preco > 0) S[m] -= preco;
  mercadoMarcar(p);
  let linhas = [];
  if (p.moldura){ mkM().cos.push(p.id); linhas = [`Moldura ${MOLDURAS_LOJA[p.moldura].n}`]; }
  else linhas = darRecompensas(p.rw, 'Mercado: ' + p.n);
  save();
  return {ok:true, linhas, moeda:m, preco};
}
/* compra com dinheiro REAL: só simulação. Não muda moedas, inventário nem limites. */
/* v0.26 (pedido do usuário: "quando eu simular compra de diamantes é pra creditar eles na minha conta"): o pacote de
   diamantes simulado entra no saldo. Nada é cobrado e nenhum dado de pagamento é pedido; os outros itens pagos (passe,
   assinatura, pacotes) continuam só simulação. */
const mercadoCreditaSimulado = p => !!(p && p.gems && p.sec === 'diamantes');
function simularCompraMercado(id){
  const p = mercadoProduto(id); if (!p || !mercadoReal(p)) return {ok:false, msg:'Produto sem preço em dinheiro real'};
  const cred = mercadoCreditaSimulado(p) ? p.gems : 0;
  mkM().sim++; if (cred) S.gems += cred; save();
  return {ok:true, recibo:'SIM-' + diaChave().replace(/-/g, '') + '-' + String(mkM().sim).padStart(4, '0'), preco:p.preco.brl, gems:cred};
}
/* molduras compradas: o perfil as trata como liberadas */
const molduraComprada = id => !!(S && S.mercado && MERCADO.produtos.some(p => p.moldura === id && mkM().cos.includes(p.id)));
/* conteúdo legível (sem sortear) */
function mercadoConteudo(p){
  if (p.gems) return `${iconeItem('gems', '💎')} ${fmt(p.gems)} diamantes`;
  if (p.cont) return p.cont;
  if (p.moldura) return 'Moldura de perfil (cosmético)';
  if (p.previa) return 'Cosmético (prévia)';
  return textoRw(p.rw);
}
const mercadoPara = p => p.para && p.para.startsWith('mat:') ? MATERIAIS[p.para.slice(4)].uso : p.para || '';
/* chances do que é sorteado (PDF §18: mostrar probabilidades) */
function mercadoChances(p){
  if (p.sorte === 'bau_eq'){ const t = PESOS_BAU_EQ.reduce((a, b) => a + b, 0); return {t:'Raridade de cada uma das 3 peças', l:EQ_RAR.map((r, i) => [RAR[r].n, PESOS_BAU_EQ[i] / t, 0]).filter(x => x[1] > 0)}; }
  if (p.sorte === 'bauMat'){ const T = BAU_MATERIAIS.tabela, t = T.reduce((a, x) => a + x[2], 0); return {t:`Cada um dos ${BAU_MATERIAIS.sorteios} sorteios`, l:T.map(([k, q, w]) => [MATERIAIS[k].n, w / t, q])}; }
  return null;
}
/* trilhas do passe (proposta) e seus totais */
function trilhaPasse(){
  const P = MERCADO.passe, niveis = [];
  for (let n = 1; n <= P.niveis; n++) niveis.push({n, g:P.gratis(n), p:P.premium(n)});
  const soma = k => niveis.reduce((a, x) => x[k].cosmetico ? a : somarRw(a, x[k]), {});
  return {niveis, totalG:soma('g'), totalP:soma('p'), cosmeticos:niveis.filter(x => x.p.cosmetico).map(x => [x.n, x.p.cosmetico])};
}
