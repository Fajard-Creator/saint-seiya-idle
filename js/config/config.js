/* =========================================================
   CONFIGURAÇÃO CENTRAL
   Regra: valores marcados [v0.7] são decisões aprovadas no documento;
   todo o resto é PROVISÓRIO, para teste e balanceamento.
   ========================================================= */
const CONFIG = {
  dev:{
    percursoTeste:true,      /* DESENVOLVIMENTO: abre o Percurso nível 1 antes do Capítulo 1 só para teste.
                                Contraria o [v0.7] enquanto true; desligar antes de qualquer versão para jogadores. */
    todosDesbloqueados:true, /* DESENVOLVIMENTO (pedido do usuário para avaliar a arte): ao carregar, todo personagem ainda
                                não obtido entra na coleção marcado como "teste" (no nível da equipe). Pode ser desligado
                                em Configurações; obter de verdade pelo Oráculo remove a marca. Desligar antes de lançar. */
    atividadesAbertas:true,  /* DESENVOLVIMENTO (v0.10): abre as 10 atividades da Central para teste mesmo sem cumprir os
                                requisitos (a tela mostra "aberta para teste" e o que falta). Desligar antes de lançar. */
    minijogosDesligados:true,/* v0.11.1 (pedido do usuário, 2026-12-03): os modos da Central VOLTAM à batalha com os personagens.
                                Os minijogos da v0.11 (js/minijogos) ficam guardados, sem uso; false os reativa. */
  },
  progressao:{ capInicial:20, passoCap:10, nivelMax:100, materialRomper:10, custoNivelPorNivel:120 },  /* [v0.5] cap 20 e etapas de 10; custos provisórios */
  afk:{ capMin:12 * 60, ouroBasePorMin:8, ouroPorFase:.6, ouroPorCapitulo:20, xpPorMin:1.5, minPorMaterial:20, chanceNivelPorMin:1 / 200, chanceNivelMax:.9 },
  /* LEGADO (pré-v0.9): o Oráculo agora usa ECO (js/config/economia.js); mantido só para compatibilidade */
  gacha:{ pesos:{comum:0, incomum:38, raro:34, epico:19, lendario:8, mitico:1}, custo1:300, custo10:2700, fragmentosPorDuplicata:10, fragmentosParaHeroi:30 },
  missoes:{ diariaGemas:30, diariaXp:40, marcos:[{n:2, rw:{gold:3000}}, {n:3, rw:{gems:50}}, {n:5, rw:{bau:1, gems:100}}] },  /* [v0.6] marcos 2/3/5 são exemplos */
  mercado:[['Baú de equipamentos','bau_eq',4000,'gold'],['Poção de vida ×5','pocao',1200,'gold'],['Minério de bronze ×20','minerio',2500,'gold'],['Essência elemental ×5','essencia',150,'gems'],['Pergaminho de XP ×3','pergaminho',90,'gems'],['Kit do Festival','kit_evento',300,'gems']],
  percurso:{ xpOutros:.3, xpBase:60, xpPorNivel:30 },  /* [v0.7] ativo recebe a XP principal; a fração dos demais ainda será definida */
  lobby:{ melhoriaACadaCapitulos:2 },                   /* [v0.7] pequenas melhorias a cada 2 capítulos (implementação na Etapa 7) */
  revive:{ comumVida:.5, superiorVida:1, limiteDiarioComum:50 },  /* [v0.7] 50% e 100% aprovados; limite 50/dia é hipótese de teste (Etapa 6) */
  perfil:{ capitulosPorArco:5, nickMin:3, nickMax:16 },          /* provisório: o tamanho de um arco narrativo ainda não foi definido */
};
/* categorias especiais (independentes de raridade, classe e elemento) */
const CATEGORIAS = { lendaria:{n:'Lendária', coringaElemental:true} };  /* regra do coringa ainda em aberto [v0.6] */
const isLendaria = c => !!c && c.cat === 'lendaria';
