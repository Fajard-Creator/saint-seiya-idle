/* =========================================================
   HISTÓRIA EM MAPA (v0.15, §10 do Prompt Mestre)
   Cada capítulo é um lugar, dividido em três regiões de 10 fases; cada região termina num chefe.
   A lógica e a quantidade de fases NÃO mudaram: 30 fases por capítulo, chefe nas fases 10, 20 e 30, as mesmas
   três estrelas com os mesmos critérios, as mesmas recompensas.
   Os chefes variam por região, mas lutam com a MESMA força do Ciclope Ancião de antes (vida, ataque, defesa e
   velocidade iguais): muda quem é, o elemento e o tipo de ataque. Nomes e textos são originais e PROVISÓRIOS.
   Do capítulo 4 em diante os três lugares se repetem (com inimigos mais fortes, como antes).
   ========================================================= */
const HIST_CAPS = [
  {n:'O Juramento do Hoplita', local:'Planícies de Micenas', mapa:'cap1', cor:'#d8b070',
    d:'As sombras do Submundo chegaram às muralhas de Micenas. Os heróis juram defender a cidade e seguem o rastro da corrupção até um labirinto esquecido.',
    reg:[
      {n:'Muralhas de Micenas', chefe:'ciclope', marco:'O Ciclope Ancião, que ergueu as pedras das muralhas, foi corrompido pelas sombras e agora as derruba.'},
      {n:'Bosque dos Petrificados', chefe:'gorgona', marco:'Entre estátuas de guerreiros que nunca voltaram, a Górgona Rainha vigia a única trilha.'},
      {n:'Labirinto Esquecido', chefe:'minotauro', marco:'No centro do labirinto, o Minotauro desperta com uma fúria que não é dele.'}]},
  {n:'Os Ventos da Acrópole', local:'Cidade Alta', mapa:'cap2', cor:'#9fc4e8',
    d:'A corrupção subiu com o vento até a cidade alta. A ágora está vazia, o pântano transbordou e uma tempestade não sai de cima da acrópole.',
    reg:[
      {n:'Ágora em Ruínas', chefe:'quimera', marco:'Uma Quimera fez ninho entre as colunas caídas e queima quem tenta voltar ao mercado.'},
      {n:'Pântano de Lerna', chefe:'hidra', marco:'A Hidra de Lerna voltou a respirar sob a água negra; cada cabeça cortada é um aviso.'},
      {n:'Escadarias da Acrópole', chefe:'ciclope', marco:'Um colosso de pedra bloqueia o último lance da escadaria, sob raios que não param.'}]},
  {n:'As Portas do Submundo', local:'Margens do Estige', mapa:'cap3', cor:'#c8405a',
    d:'O rastro das sombras termina onde começa o mundo dos mortos. Para fechar a ferida, os heróis precisam descer até os portões do Tártaro.',
    reg:[
      {n:'Campos de Asfódelos', chefe:'gorgona', marco:'Nos campos pálidos, uma Górgona transforma em pedra até as almas que passam.'},
      {n:'Margens do Estige', chefe:'minotauro', marco:'Um Minotauro acorrentado rompeu os grilhões e guarda o cais do barqueiro.'},
      {n:'Portões do Tártaro', chefe:'quimera', marco:'Diante dos portões de bronze, a Quimera do abismo é o último guardião.'}]},
];
const capHistoria = ch => HIST_CAPS[(Math.max(1, ch) - 1) % HIST_CAPS.length];
const regiaoFase = n => Math.min(2, Math.floor((n - 1) / 10));
/* chefe da fase (só fases 10, 20 e 30); fora da História, o padrão de antes */
function chefeHistoria(ch, n){ const r = capHistoria(ch).reg[regiaoFase(n)]; return r && ENEMIES[r.chefe] ? r.chefe : 'ciclope'; }

/* posição de cada fase no mapa (% da largura e da altura; y = 0 no topo). Em cada região: três fileiras de três
   fases em zigue-zague e o chefe no alto, ao centro. Fixo (não depende da arte), então os marcadores nunca se cruzam. */
function posFaseMapa(n){
  const r = regiaoFase(n), i = (n - 1) % 10, faixa = 100 / 3, base = 100 - r * faixa;
  if (i === 9) return {x:50, y:base - faixa * .9};
  const lin = Math.floor(i / 3), col = i % 3, xs = [20, 50, 80], x = lin % 2 ? xs[2 - col] : xs[col];
  return {x:x + Math.sin(n * 2.3) * 4, y:base - faixa * (.12 + lin * .26) + Math.cos(n * 1.7) * 1.2};
}
/* poder estimado (mesma fórmula do poder dos heróis) e dificuldade relativa à equipe atual — só informativo */
function poderOnda(onda){ return Math.round(onda.reduce((a, e) => a + e.hp / 8 + e.atk * 2.2 + e.def * 1.5 + e.spd * 3 + (e.crit || 0) * 800, 0)); }
function poderEquipeAtual(){ return (S.team || []).filter(c => c && S.owned[c]).reduce((a, c) => a + charPower(c), 0); }
function dificuldadeFase(ch, n){
  const pe = poderOnda(enemyWave(ch, n)), pt = poderEquipeAtual(), q = pt / Math.max(1, pe);
  const k = q >= 1.3 ? ['facil', 'Tranquila'] : q >= .95 ? ['media', 'Equilibrada'] : q >= .7 ? ['dificil', 'Difícil'] : ['extrema', 'Muito difícil'];
  return {inimigo:pe, equipe:pt, k:k[0], n:k[1]};
}
/* v1.30: chance medida com lutas rápidas (simulate). Cortes PROVISÓRIOS. */
const CHANCE_FASE = {lutas:12, extra:28, cache:new Map(), estrelas:new Map()};   /* v1.38 PROVISÓRIO: +28 lutas só quando o resultado está em dúvida */
const chaveChance = (ch, n) => [ch, n, S.formation, ...(S.team || []).map(c => c && S.owned[c] ? c + ':' + charPower(c) : '-')].join('|');
async function chanceFase(ch, n){
  const k = chaveChance(ch, n); if (CHANCE_FASE.cache.has(k)) return CHANCE_FASE.cache.get(k);
  let v = 0, t = 0; const e = [0, 0, 0, 0];
  const lote = async q => { for (let i = 0; i < q; i++){ const r = await simulate(n, ch); t++; if (r.win){ v++; e[r.stars]++; } await new Promise(r => setTimeout(r, 0)); } };   /* devolve a vez à tela entre as lutas (celular fraco travava até 1,8 s) */
  await lote(CHANCE_FASE.lutas);
  if (v / t > .1 && v / t < .97) await lote(CHANCE_FASE.extra);   /* v1.38: com 12 lutas, "92%" podia ser 60%; perto do muro completa até 40 */
  const p = v / t; if (CHANCE_FASE.cache.size > 200){ CHANCE_FASE.cache.clear(); CHANCE_FASE.estrelas.clear(); }
  CHANCE_FASE.cache.set(k, p); CHANCE_FASE.estrelas.set(k, {n:t, e}); return p;
}
/* faixa de Wilson (80%) da chance medida em n lutas */
const faixaChance = (p, n, z = 1.28) => { const d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - m), Math.min(1, c + m)]; };
const rotuloChance = p => p >= .9 ? ['facil', 'Tranquila'] : p >= .6 ? ['media', 'Equilibrada'] : p >= .25 ? ['dificil', 'Difícil'] : ['extrema', 'Muito difícil'];
