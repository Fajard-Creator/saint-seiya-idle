/* =========================================================
   ECONOMIA v0.9 — progressão por estrelas, fragmentos, cartas, invocações e lojas.
   Convenção: [v0.9] = regra confirmada no prompt v0.9; tudo o mais é PROVISÓRIO
   (proposta de implementação, ajustável aqui, pendente de aprovação).
   ========================================================= */
const ECO = {
  /* ---------- estrelas (personagens e cartas) [v0.9] ---------- */
  estrelas:{
    teto:6,                       /* [v0.9] teto inicial; a tabela abaixo pode crescer */
    copiasPorAvanco:[1, 2, 3, 4, 5], /* [v0.9] índice 0 = 1★→2★ … 4 = 5★→6★ (16 obtenções no total) */
    /* provisório: bônus por estrela acima de 1★, conforme a vocação da classe (frações do atributo base) */
    bonusClasse:{
      tanque:    {hp:.09, def:.09, atk:.02},
      guerreiro: {atk:.06, hp:.05, def:.04},
      assassino: {atk:.08, crit:.015},
      arqueiro:  {atk:.075, spd:.015},
      mago:      {atk:.085, efeito:.03},
      curandeiro:{hp:.05, cura:.08},
    },
    habilidadePorEstrela:.05,     /* provisório: +5% de potência do especial por estrela acima de 1★ */
  },
  /* ---------- desbloqueio gradual de sistemas (provisório; ~20 níveis de intervalo como referência) ---------- */
  desbloqueios:[
    {id:'informacoes', n:'Informações e habilidades', req:{lvl:1}},
    {id:'evolucao', n:'Evolução', req:{lvl:1}},
    {id:'equipamentos', n:'Equipamentos convencionais', req:{lvl:1}},   /* mantido em 1 para não bloquear o que já funcionava */
    {id:'afinidade', n:'Afinidade', req:{lvl:20}, emBreve:true},
    {id:'cartas', n:'Cartas', req:{lvl:20}},
    /* v0.10: implementada para o personagem-piloto (Hades), alimentada pelos Templos da Forja.
       Antes: req Nv 40, "em breve" e oculto (desbloqueio narrativo). Provisório: Nv 30 para poder ser testada no protótipo. */
    {id:'armadura', n:'Armadura exclusiva', req:{lvl:30}},
  ],
  /* ---------- fragmentos ---------- */
  fragmentos:{
    paraFormar:{comum:10, incomum:15, raro:20, epico:30, lendario:50, mitico:80}, /* provisório (quantidade não definida no v0.9) */
    aleatorioQtd:5,               /* provisório: um "fragmento aleatório" rende 5 fragmentos de um personagem elegível */
    bauQtd:[3, 5],                /* provisório: baú de fragmentos = 3 sorteios de 5 */
    seletorQtd:10,                /* provisório: seletor rende 10 fragmentos do personagem escolhido */
    fontes:['Loja de pontos de personagens', 'Baús de fragmentos', 'Eventos e missões (futuro)'],
  },
  /* ---------- cartas ---------- */
  cartas:{
    raridades:['comum', 'incomum', 'raro', 'epico', 'lendario', 'primevo'], /* [v0.9] seis raridades */
    tetoNivel:{comum:10, incomum:30, raro:50, epico:70, lendario:90, primevo:110}, /* sugerido no v0.9, não confirmado */
    slots:[{lvl:20}, {lvl:70}, {lvl:90}, {lvl:100, stars:4}, {lvl:100, stars:6}]   /* v1.29 PROVISÓRIO: Nv 110 não existe (teto 100); 6★ = estrela máxima */, /* slot 1 provisório; 2–5 = referência do v0.9 */
    nivelPorAtributo:.05,         /* provisório: +5% dos atributos da carta por nível */
    estrelaPorAtributo:.15,       /* provisório: +15% por estrela acima de 1★ */
    custoNivel:(lvl, r) => Math.round(120 * (lvl + 1) * RAR[r].m), /* provisório, em dracmas */
  },
  provacao:{
    desafiosPorDia:3,             /* [v0.9] */
    estagios:[{n:'Covil das Harpias', stage:8}, {n:'Cripta dos Espartoi', stage:16}, {n:'Antro do Ciclope', stage:25}], /* provisório */
    cartasPorPacote:[2, 3, 4],    /* provisório, por desafio */
    pesosPacote:{comum:45, incomum:30, raro:16, epico:7, lendario:2, primevo:0}, /* [v0.9] Primevo NUNCA vem da Provação */
  },
  /* ---------- invocações ---------- */
  invocacao:{
    /* [v0.9] benefícios diários por banner: 1ª individual grátis; 1ª múltipla do dia por 9 bilhetes; depois 10 */
    custoIndividual:1, custoMultiplaDesconto:9, custoMultipla:10,
    pontosPorInvocacao:3,         /* v0.97 (pedido do proprietário: "aumenta a quantidade de pontos"): 1 → 3 por resultado, qualquer raridade. PROVISÓRIO */
    /* v0.97: cópia de personagem que já está na estrela máxima (ou já tem cópias guardadas para chegar nela) vira pontos
       de personagem, conforme a raridade, em vez de uma cópia sem uso. Só nas invocações (na loja viraria troca de pontos
       por pontos). PROVISÓRIO, calibrar com o ganho por dia */
    bonusCopiaMaxima:{comum:2, incomum:5, raro:10, epico:25, lendario:60, mitico:150, primevo:300},
    bilheteEmDiamantes:{personagem:300, carta:120}, /* provisório */
    resetHoraUTC:0,               /* provisório: virada do dia às 00:00 UTC (o ideal é horário do servidor) */
  },
  /* taxas do Gacha de personagens (provisório; ainda exigem simulação e aprovação) */
  taxasPersonagem:{comum:0, incomum:38, raro:34, epico:19, lendario:8, mitico:1},
  /* [v0.9] garantias de personagens; regras de reinício e coincidência configuráveis (pendentes) */
  pityPersonagem:{
    multiplaMinimo:'epico',       /* [v0.9] a múltipla garante ao menos um personagem completo Épico+ */
    lendario:40,                  /* [v0.9] */
    superior:120,                 /* [v0.9] categoria superior, só em banner que a oferece */
    raridadeSuperior:'mitico',    /* o v0.9 chama a categoria superior de "Primevo"; o projeto usa "Mítico" (divergência registrada, sem renomear) */
    reiniciarAoObterAntes:true,   /* proposta: obter a raridade antes do limite reinicia o contador correspondente */
    superiorReiniciaLendario:false, /* [v0.9] contadores independentes: Lendário não reinicia o superior (e vice-versa, provisório) */
    coincidencia:'superiorPrimeiro', /* proposta: se as duas vencem juntas, entrega o superior agora e a do Lendário na invocação seguinte */
    destaqueMitico:80,            /* v0.26 (pedido do usuário: "garante o hades dps de 80 sumons no banner dele", "os banners dos personagens miticos"):
                                     no banner com um Mítico em destaque, o próprio destaque vem até a 80ª invocação; contador por banner, zera quando ele sai */
  },
  /* Gacha de cartas: números próprios (não copiados do de personagens) — provisórios */
  taxasCarta:{comum:42, incomum:30, raro:17, epico:8, lendario:2.7, primevo:.3},
  pityCarta:{multiplaMinimo:'raro', lendario:60, superior:null, raridadeSuperior:'primevo', reiniciarAoObterAntes:true, superiorReiniciaLendario:false, coincidencia:'superiorPrimeiro'},
  /* ---------- banners ---------- */
  banners:{
    inicio:'2026-12-01',          /* provisório: data de referência da rotação (deveria vir do servidor) */
    duracaoSazonal:14,            /* [v0.9] */
    permanentes:[
      {id:'perm-geral', n:'Altar Eterno', tipo:'personagem', familia:'permanente'},
      // Conservar ID e família mantém a garantia do destaque e a compartilhada.
      {id:'saz-submundo', n:'Senhor do Submundo', tipo:'personagem',familia:'sazonal',destaque:['hades','phaedra'],superior:true},
      {id:'perm-fogo', n:'Chama Eterna', tipo:'personagem', familia:'permanente-fogo', elemento:'fogo'},
      {id:'cartas-geral', n:'Arcanos do Oráculo', tipo:'carta', familia:'cartas'},
    ],
    /* sazonais em rotação (exemplos para validar o sistema; personagens de estreia ficam fora do permanente até a transferência) */
    sazonais:[
      {id:'saz-olimpico', n:'Trono do Trovão', destaque:['zeus','perseu'], estreias:[], superior:true},
      {id:'saz-mares', n:'Marés de Poseidônia', destaque:['poseidon','thalassa','ianthe'], superior:true, estreias:['thalassa']},
      {id:'saz-aurora', n:'Aurora Dourada', destaque:['aurelios', 'helion'], estreias:['helion'], superior:true},
      {id:'saz-noite', n:'Noite Sem Fim', destaque:['nyxara', 'erebos'], estreias:['erebos'], superior:true},
      /* v0.63 (KLEOS_Work_Final p.4): panteões de outras mitologias; os Lendários estreiam no próprio banner */
      {id:'saz-norte', n:'Saga do Norte', destaque:['odin', 'thor', 'freyja'], estreias:['thor', 'freyja'], superior:true},
      {id:'saz-nilo', n:'Areias do Nilo', destaque:['ra', 'anubis', 'isis'], estreias:['anubis', 'isis'], superior:true},
    ],
    destaqueChance:.5,            /* provisório: ao sortear uma raridade com destaque, 50% de chance de vir o destaque */
  },
  /* ---------- lojas de pontos (preços provisórios; só a ORDEM foi aprovada) ---------- */
  lojaCartas:{ /* [v0.9] 12 modalidades em ordem estritamente crescente: aleatória < à escolha < próxima raridade */
    comum:[5, 8], incomum:[15, 22], raro:[40, 60], epico:[100, 150], lendario:[260, 380], primevo:[600, 900],
  },
  lojaPersonagens:{
    escolhaMitica:{preco:1200,ids:['hades','zeus','poseidon','panaceia','aurelios','nyxara','odin','ra']},
    fragAleatorio:12, fragEspecifico:18, bauFragmentos:30,   /* escolha > sorteio equivalente */
    personagem:{incomum:[40, 60], raro:[70, 105], epico:[140, 210], lendario:[320, 480]}, /* [aleatório, à escolha] */
  },
  /* pacote inicial para o protótipo (provisório) */
  inicial:{bilhetePers:5, bilheteCarta:10, cartas:['c-bronze-vigor', 'c-pena-harpia', 'c-olho-ciclope', 'c-chama-hestia'], fragAleat:2, bauFrag:1, seletorFrag:1},
};

/* ---------- catálogo de cartas (identidades e números PROVISÓRIOS; efeitos ainda não definidos) ----------
   atributos-base por carta: atk/hp/def em % do atributo do personagem; crit e roubo em pontos percentuais. */
const CARTAS = [
  {id:'c-bronze-vigor', n:'Vigor de Bronze', r:'comum', at:{hp:.03}},
  {id:'c-lanca-hoplita', n:'Lança do Hoplita', r:'comum', at:{atk:.025}},
  {id:'c-escudo-polis', n:'Escudo da Pólis', r:'comum', at:{def:.03}},
  {id:'c-pena-harpia', n:'Pena da Harpia', r:'incomum', at:{spd:.02, atk:.02}},
  {id:'c-raiz-oliveira', n:'Raiz da Oliveira', r:'incomum', at:{hp:.05}},
  {id:'c-dente-espartoi', n:'Dente do Espartoi', r:'incomum', at:{crit:.02}},
  {id:'c-olho-ciclope', n:'Olho do Ciclope', r:'raro', at:{atk:.05, crit:.01}},
  {id:'c-sangue-hidra', n:'Sangue da Hidra', r:'raro', at:{hp:.06, roubo:.02}},
  {id:'c-bronze-talos', n:'Couraça de Talos', r:'raro', at:{def:.07, hp:.02}},
  {id:'c-chama-hestia', n:'Chama de Héstia', r:'epico', at:{atk:.07, hp:.03}, efeito:'Efeito passivo a definir (aprimora a vocação ofensiva)'},
  {id:'c-sopro-boreas', n:'Sopro de Bóreas', r:'epico', at:{spd:.04, crit:.03}, efeito:'Efeito passivo a definir'},
  {id:'c-teia-aracne', n:'Teia de Aracne', r:'epico', at:{def:.06, roubo:.03}, efeito:'Efeito passivo a definir'},
  {id:'c-lira-orfeu', n:'Lira de Orfeu', r:'lendario', at:{hp:.08, atk:.05}, efeito:'Efeito passivo a definir (suporte)'},
  {id:'c-elmo-hermes', n:'Asas de Hermes', r:'lendario', at:{spd:.06, crit:.04}, efeito:'Efeito passivo a definir'},
  {id:'c-forja-hefesto', n:'Forja de Hefesto', r:'lendario', at:{atk:.09, def:.05}, efeito:'Efeito passivo a definir'},
  {id:'c-ovo-cosmico', n:'Ovo Cósmico', r:'primevo', at:{hp:.1, atk:.08, def:.06}, efeito:'Efeito primordial a definir'},
  {id:'c-caos-primordial', n:'Fenda do Caos', r:'primevo', at:{atk:.12, crit:.05}, efeito:'Efeito primordial a definir'},
  {id:'c-noite-nyx', n:'Manto de Nix', r:'primevo', at:{hp:.08, roubo:.05, def:.05}, efeito:'Efeito primordial a definir'},
];
const CARTA = id => CARTAS.find(c => c.id === id);
const ATRIB_NOMES = {hp:'Vida', atk:'Ataque', def:'Defesa', spd:'Velocidade', crit:'Crítico', roubo:'Roubo de vida', cura:'Cura', efeito:'Efeitos mágicos'};
/* v1.31 PROVISÓRIO: Nível de Panteão — destino de dracmas em escala (sim.: 18 mi parados no dia 90 com a 1.30).
   Bônus da conta toda (todos os personagens); custo cresce 7% por nível; teto 60. Libera no capítulo 4. */
const PANTEAO = {liberaCapitulo:4, teto:60, base:120000, cresce:1.07, bonus:{hp:.004, atk:.004, def:.004}};
