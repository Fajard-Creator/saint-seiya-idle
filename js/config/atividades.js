/* =========================================================
   ATUALIZAÇÃO 0.10 — CENTRAL DE ATIVIDADES (configuração central)
   Tudo o que define as dez atividades fica aqui: identificadores, requisitos,
   tentativas, reinícios, dificuldades, inimigos, modificadores, tabelas de
   recompensa e probabilidades. TODOS os números são PROVISÓRIOS (parâmetros de
   teste para balanceamento), exceto o que vem marcado [v0.9]/[v0.10].
   Regras fixas preservadas:
   - [v0.9] Provação de Equipe: 3 desafios por dia e NUNCA cartas Primevas.
   - [v0.10] Materiais de armadura são universais (nenhum por personagem/elemento).
   - [v0.7] Equipamento vai até Primevo; Primevo nunca é garantido.
   ========================================================= */

/* ---------- materiais universais ----------
   Reaproveita o que já existia (minério, pergaminho, essência, baús, bilhetes,
   fragmentos) e cria só o necessário para a armadura exclusiva e os atalhos de
   evolução. "img" = ícone pintado (assets/gerados/icones); "ic" = reserva em emoji. */
const MATERIAIS = {
  minerio:   {n:'Minério de bronze', ic:'🪨', img:'icones/minerio', uso:'Romper o limite de nível dos personagens.'},
  cristal:   {n:'Cristal de Ascensão', ic:'🔷', img:'icones/cristal', uso:'Romper o limite de nível a partir do Nv 50 (junto com o minério).'},
  pergaminho:{n:'Pergaminho de XP', ic:'📜', img:'icones/pergaminho', uso:'Sobe 1 nível de um personagem sem gastar dracmas (respeita o limite).'},
  essencia:  {n:'Essência elemental', ic:'✨', img:'icones/essencia', uso:'Evolui o nível da habilidade especial (aba Estrelas e evolução).'},
  lingote:   {n:'Lingote Divino', ic:'🟨', img:'icones/lingote', uso:'Forjar as peças da armadura exclusiva e despertá-las.'},
  brasa:     {n:'Brasa Eterna', ic:'🔥', img:'icones/brasa', uso:'Subir o nível das peças da armadura exclusiva.'},
  refino:    {n:'Pedra de Refino', ic:'💠', img:'icones/refino', uso:'Refinar as peças da armadura exclusiva.'},
  estelar:   {n:'Pó Estelar', ic:'🌟', img:'icones/estelar', uso:'Aprimorar as peças da armadura exclusiva.'},
  centelha:  {n:'Centelha do Despertar', ic:'💫', img:'icones/centelha', uso:'Despertar as peças da armadura exclusiva (sobe o nível máximo).'},
  afiar:     {n:'Pedra de Afiar', ic:'🪓', img:'icones/afiar', uso:'Aprimora +1 um equipamento convencional sem gastar dracmas.'},
  selo:      {n:'Selo Arcano', ic:'🔯', img:'icones/selo', uso:'Sobe 1 nível de uma carta sem gastar dracmas.'},
  bauMat:    {n:'Baú de Materiais', ic:'🧰', img:'icones/baumat', uso:'Abra no inventário: materiais variados de evolução.'},
};
/* conteúdo do Baú de Materiais (3 sorteios) */
const BAU_MATERIAIS = {sorteios:3, tabela:[['estelar', 4, 30], ['refino', 3, 22], ['brasa', 4, 22], ['cristal', 1, 10], ['centelha', 1, 8], ['essencia', 3, 8]]};

/* ---------- armadura exclusiva (sistema de seis peças) ----------
   Materiais universais [v0.10]. Nenhuma placa nova: são as seis peças já previstas.
   v0.15: TODO o elenco tem armadura exclusiva própria (o Hades foi o piloto e é a referência gráfica, não exceção).
   Mesmas seis peças, mesmos custos e materiais universais para todos; o que muda é a identidade:
   nome, descrição e cor. A aparência de cada armadura é a que o herói veste no retrato aprovado. Nomes provisórios. */
const ARMADURA_EXCLUSIVA = {
  personagens:{
    hades:{n:'Regalia do Eclipse Eterno', cor:'#c8405a', d:'Placas negras de bordas prateadas, forjadas na noite em que o sol se apagou; o fogo das almas arde no peito.'},
    zeus:{n:'Égide do Trovão Soberano', cor:'#f2d46a', d:'Ouro branco e mármore celeste; cada placa guarda um relâmpago adormecido que desperta no golpe.'},
    poseidon:{n:'Couraça do Abismo Coralino', cor:'#2f8fd8', d:'Escamas de bronze azulado incrustadas de coral e pérolas negras do fundo do mar.'},
    aurelios:{n:'Regalia da Aurora Dourada', cor:'#ffd27a', d:'Ouro polido que reflete o primeiro raio do dia; o elmo coroa o portador com um halo de luz.'},
    nyxara:{n:'Manto das Estrelas Caídas', cor:'#8f7bff', d:'Tecido de noite viva costurado com estrelas mortas; as placas violetas sussurram feitiços antigos.'},
    helion:{n:'Armadura do Carro Solar', cor:'#f5b84a', d:'Bronze incandescente em raios, inspirada nos cavalos de fogo que puxam o sol.'},
    thalassa:{n:'Escamas da Maré Profunda', cor:'#3fb6c8', d:'Placas leves como escamas de peixe, que nunca enferrujam e cantam com o vento do mar.'},
    phaedra:{n:'Mortalha da Lua Nova', cor:'#a070e0', d:'Couro tingido de sombra e placas silenciosas; não reflete luz nenhuma.'},
    leandros:{n:'Couraça das Muralhas de Micenas', cor:'#b0844a', d:'Bronze sobre couro de touro, reforçado com lascas da pedra das muralhas; pesada como um portão que não cai.'},
    theron:{n:'Manto do Inverno Hiperbóreo', cor:'#9fe4f4', d:'Gelo que não derrete, trançado com prata do norte distante.'},
    chloris:{n:'Grinalda da Primavera Eterna', cor:'#6fc25a', d:'Folhas de bronze verde e flores que desabrocham a cada cura.'},
    erebos:{n:'Véu do Crepúsculo Primordial', cor:'#7a5ab8', d:'Sombras sólidas do mundo antes da luz, presas por anéis de obsidiana.'},
    kallias:{n:'Armadura da Alvorada Rubra', cor:'#e2531d', d:'Bronze avermelhado aquecido no fogo da forja; as placas brilham como brasas ao amanhecer.'},
    ianthe:{n:'Vestes da Nascente Sagrada', cor:'#5fb0e8', d:'Linho sagrado e placas de nácar banhadas na nascente de um templo esquecido.'},
    nikias:{n:'Bastião de Escamas do Oriente', cor:'#a9b2bc', d:'Escamas de ferro sobrepostas em camadas grossas, trazidas das terras do leste; nenhuma lâmina as atravessou.'},
    lykos:{n:'Pele do Lobo Boreal', cor:'#8fd0e8', d:'Couro de lobo branco sobre placas de ferro gelado; leve para a caçada.'},
    eudora:{n:'Túnica da Chama de Delfos', cor:'#ff7a3a', d:'Túnica de oráculo com placas de bronze rubro que guardam o fogo da profecia.'},
    myron:{n:'Couraça do Bosque Sagrado', cor:'#6aa84c', d:'Couro curtido com casca de carvalho e placas de bronze em forma de folha.'},
    damon:{n:'Couraça do Ferreiro de Lemnos', cor:'#b8c0c8', d:'Ferro escuro marcado pelos martelos da ilha das forjas; simples e firme.'},
    perseu:{n:'Panóplia do Escudo Espelhado', cor:'#d9a34a', d:'Bronze polido como espelho, manto azul do céu e sandálias com asas; feita para lutar sem olhar o inimigo nos olhos.'},
    hercules:{n:'Pele do Leão de Nemeia', cor:'#e0902e', d:'A juba dourada do leão que nenhuma lâmina feria, presa por um cinto de bronze com a cabeça da fera.'},
    panaceia:{n:'Vestes do Remédio Universal', cor:'#f3e2a8', d:'Linho claro bordado com ervas de cura e fios de ouro; a bolsa de couro guarda raízes de todos os cantos do mundo.'},
    /* v0.63: panteões nórdico e egípcio */
    odin:{n:'Manto das Runas do Inverno', cor:'#9fb8d8', d:'Lã escura bordada com runas de prata e uma pele de lobo nos ombros; o frio obedece a quem a veste.'},
    thor:{n:'Cota do Trovão de Ferro', cor:'#c0c6ce', d:'Ferro rebitado sobre couro e pele de urso; os rebites estalam como faíscas antes de cada golpe.'},
    freyja:{n:'Manto de Penas de Falcão', cor:'#d9b46a', d:'Penas de falcão costuradas em couro dourado, com âmbar do mar do norte; leve como o voo.'},
    ra:{n:'Colar do Disco Solar', cor:'#f2a83a', d:'Ouro, turquesa e cornalina em largas fileiras, com o disco do sol cercado pela serpente sagrada.'},
    anubis:{n:'Vestes do Embalsamador', cor:'#c9a24a', d:'Linho negro, ouro e lápis-lazúli; cheira a mirra e à areia fria das tumbas.'},
    isis:{n:'Asas da Senhora do Nilo', cor:'#4fb6c8', d:'Penas de turquesa e ouro presas aos braços, sobre um vestido de linho branco abençoado nas cheias do rio.'},
  },
  pecas:[
    {id:'elmo', n:'Coroa', at:{hp:.03}},
    {id:'peitoral', n:'Peitoral', at:{def:.04, hp:.015}},
    {id:'ombreiras', n:'Ombreiras', at:{def:.03, atk:.01}},
    {id:'manoplas', n:'Manoplas', at:{atk:.035}},
    {id:'cinturao', n:'Cinturão', at:{hp:.02, crit:.01}},
    {id:'grevas', n:'Grevas', at:{spd:.02, def:.015}},
  ],
  forjar:{lingote:8, gold:5000},
  nivel:{base:10, porDespertar:10, custo:nv => ({brasa:1 + Math.ceil(nv / 2), gold:600 * nv})},
  refino:{max:5, custo:r => ({refino:2 * (r + 1), gold:1500 * (r + 1)})},
  aprimoramento:{max:10, custo:a => ({estelar:a + 2, gold:800 * (a + 1)})},
  despertar:{max:3, custo:d => ({centelha:3 * (d + 1), lingote:4 + 2 * d})},
  /* bônus de cada peça = atributo-base × (1 + 0,12/nível) × (1 + 0,08/refino) × (1 + 0,03/aprimoramento) × (1 + 0,15/despertar) */
  porNivel:.12, porRefino:.08, porAprimoramento:.03, porDespertar:.15,
};
/* evolução da habilidade especial (consome essência elemental) */
const HABILIDADE_NIVEL = {max:10, porNivel:.03, custo:nv => ({essencia:2 + nv * 2, gold:1000 * nv})};
/* romper limite a partir do teto 50 exige também cristais */
const CRISTAL_ROMPER = cap => cap >= 50 ? Math.floor((cap - 40) / 10) : 0;
/* v1.30 PROVISÓRIO: cristal na 1ª vitória dos chefes da História (só AFK + História travava no Nv 50) */
const CRISTAL_CHEFE_HISTORIA = {10:1, 20:1, 30:2};

/* ---------- modificadores (Fendas Dimensionais e eventos futuros) ---------- */
const MODIFICADORES = {
  resistFisica:{n:'Pele de pedra', d:'Inimigos recebem 35% menos dano físico (corpo a corpo e flechas).', mod:{resistFis:.35}},
  resistMagica:{n:'Véu arcano', d:'Inimigos recebem 35% menos dano mágico (magos e curandeiros).', mod:{resistMag:.35}},
  curaReduzida:{n:'Ferida aberta', d:'Toda cura recebida pelos heróis cai 50%.', mod:{cura:.5}},
  furiaInimiga:{n:'Fúria do abismo', d:'Inimigos causam 15% mais dano.', mod:{atkInimigo:1.15}},
  danoElemental:{n:'Maré elemental', d:el => `Heróis de ${ELEM[el].n} causam 40% mais dano.`, elemental:true},
  bencaoClasse:{n:'Bênção da vocação', d:cls => `Heróis ${CLASSES[cls]} recebem +25% de ataque e vida.`, classe:true},
};

/* ---------- a Central ---------- */
const ATIV = {
  ordem:{esq:['equipe', 'forja', 'ascensao', 'torre', 'defesa'], dir:['ruinas', 'fendas', 'infinito', 'guardioes', 'titas', 'conquista']},
  /* v0.15: o mapa da Central agrupa os modos pela finalidade (cada modo em um grupo só) */
  grupos:[
    {id:'cartas', n:'Cartas', d:'Pacotes para os cinco espaços de carta de cada herói', modos:['equipe']},
    {id:'equip', n:'Equipamentos', d:'Peças comuns e o seu aprimoramento', modos:['ruinas']},
    {id:'armadura', n:'Armadura exclusiva', d:'Metais e centelhas das seis peças exclusivas', modos:['forja', 'defesa']},
    {id:'evolucao', n:'Evolução', d:'Experiência, limites, ascensão e habilidades', modos:['ascensao', 'torre', 'fendas']},
    {id:'desafios', n:'Desafios especiais', d:'Chefes colossais, conquista de territórios, recordes e heróis de teste', modos:['titas', 'conquista', 'infinito', 'guardioes']},
  ],
  /* requisitos: nivel = nível da conta; fase = fase do capítulo 1; capitulo = capítulos concluídos;
     sistema = algum personagem com o sistema liberado (ex.: cartas). Todos provisórios. */
  modos:{
    equipe:{n:'Provação de Equipe', sub:'Cartas', cor:'#e8a64a', arte:'atividades/equipe', reset:'diario', req:{nivel:5, sistema:'cartas'},
      foco:'Principal fonte gratuita de cartas (nunca Primevas).', recursos:['cartas', 'selo', 'gold'],
      intro:'Na arena da montanha, a equipe enfrenta monstros elementais. Cada vitória rende um pacote de cartas — quanto maior a dificuldade conquistada, melhores as chances.',
      regras:['Equipe de seis personagens, batalha por turnos.', '3 desafios gratuitos por dia [v0.9]; a tentativa só é consumida na vitória.', 'Dificuldades liberadas em sequência; conclusão rápida nas já vencidas.', 'Cartas Primevas nunca saem neste modo [v0.9] — só no Gacha de Cartas e na loja de pontos.']},
    forja:{n:'Templos da Forja', sub:'Armadura exclusiva', cor:'#ff8a3a', arte:'atividades/forja', reset:'diario', req:{nivel:10},
      foco:'Materiais universais da armadura exclusiva.', recursos:['lingote', 'brasa', 'refino', 'estelar', 'centelha'],
      intro:'Sob a montanha, três templos guardam a forja dos deuses. Cada fase vencida rende os metais e as centelhas que alimentam as seis peças da armadura exclusiva.',
      regras:['Três linhas: Forja, Refinamento e Despertar.', 'A 1ª vitória de cada fase não consome tentativa e dá recompensa dobrada.', 'Repetir fases já vencidas (batalha ou conclusão rápida) consome 1 das 3 tentativas diárias da linha.', 'Materiais universais [v0.10]: servem para qualquer personagem com armadura exclusiva.']},
    ascensao:{n:'Provações de Ascensão', sub:'Evolução', cor:'#7fd3ff', arte:'atividades/ascensao', reset:'diario', req:{nivel:5},
      foco:'Materiais de limite, ascensão, experiência e habilidade.', recursos:['minerio', 'cristal', 'pergaminho', 'essencia', 'gold'],
      intro:'Os guardiões elementais testam quem deseja romper seus limites. Escolha o santuário do material que precisa: as recompensas são mostradas antes da luta.',
      regras:['Escolha a categoria e a dificuldade; a recompensa aparece antes.', '5 tentativas gratuitas por dia, compartilhadas; consumidas só na vitória.', 'Dificuldades liberadas em sequência em cada categoria.', 'Nunca exige recurso premium.']},
    torre:{n:'Torre do Abismo', sub:'Progressão permanente', cor:'#c8405a', arte:'atividades/torre', reset:'nenhum', req:{nivel:8},
      foco:'Dracmas, experiência e progressão permanente.', recursos:['gold', 'pergaminho', 'essencia', 'gems', 'bilhetePers'],
      intro:'Uma torre sem fim ergue-se do abismo. O andar conquistado nunca se perde, e os espectros dos andares vencidos trabalham para você enquanto estiver fora.',
      regras:['Cada andar é uma batalha; vencer libera o próximo (sem limite diário).', 'Chefe a cada 10 andares; marcos a cada 5 andares (diamantes e bilhetes nos maiores).', 'Exploração automática acumula recompensas conforme o maior andar (até 12 h).', 'Exploração rápida gratuita 1×/dia: 2 h de exploração na hora.', 'O progresso nunca reinicia.']},
    defesa:{n:'Defesa do Reino', sub:'Ondas', cor:'#f0c060', arte:'atividades/defesa', reset:'diario', req:{nivel:12},
      foco:'Armaduras e desenvolvimento contínuo.', recursos:['lingote', 'refino', 'estelar', 'centelha', 'minerio', 'gold'],
      intro:'A cidadela da Ágora está sob cerco. Segure as muralhas onda após onda: comuns, elites e chefes. Quanto mais longe, maior o espólio.',
      regras:['Equipe de seis contra ondas crescentes; a vida passa de uma onda para a outra (cura leve entre ondas).', 'Elite a cada 3 ondas, chefe a cada 5.', '2 defesas por dia; o recorde fica registrado e cada marco paga uma vez.', 'Defesa rápida: depois de uma defesa real, recebe o equivalente a 80% do recorde.', 'Missões de defesa: envie personagens para tarefas com tempo; eles continuam livres nos outros modos.']},
    ruinas:{n:'Ruínas Ancestrais', sub:'Equipamentos', cor:'#d8b070', arte:'atividades/ruinas', reset:'semanal', req:{nivel:14, fase:20},
      foco:'Equipamentos convencionais e seu aprimoramento.', recursos:['equip', 'bau_eq', 'afiar', 'pocao', 'gold'],
      intro:'Civilizações esquecidas deixaram tesouros sob a areia e as raízes. Três ruínas abrem a cada semana: limpe os grupos de monstros, abra os baús e derrote o guardião.',
      regras:['3 ruínas por ciclo semanal, cada uma com dificuldade própria.', 'Cada ruína: 3 grupos de monstros, 2 baús e um chefe final.', 'Raridades aprovadas: Comum → Primevo; Primevo é raríssimo e nunca garantido.', 'Exploração rápida: ruína já limpa por completo antes (mesma dificuldade) pode ser coletada de uma vez.']},
    fendas:{n:'Fendas Dimensionais', sub:'Expedições', cor:'#c48cff', arte:'atividades/fendas', reset:'semanal', req:{nivel:18},
      foco:'Materiais variados, baús e fragmentos.', recursos:['bauMat', 'cristal', 'centelha', 'fragAleat', 'estelar'],
      intro:'O tecido do mundo se rasgou. Atravesse as fendas escolhendo caminhos — batalhas, elites, fontes e altares — até o guardião dimensional. Cada ciclo traz novas leis.',
      regras:['Escolha a dificuldade e, a cada passo, um entre dois caminhos.', 'A vida da equipe passa de uma batalha para a outra.', 'Modificadores do ciclo (semanal) mudam a estratégia.', '2 expedições por dia (consumidas ao entrar).', 'Conclusão rápida nas dificuldades já concluídas.']},
    infinito:{n:'Desafio Infinito', sub:'Recordes', cor:'#8fb6ff', arte:'atividades/infinito', reset:'semanal', req:{nivel:22, capitulo:1},
      foco:'Desenvolvimento avançado e recordes.', recursos:['cristal', 'centelha', 'bauMat', 'essencia', 'cosmetico'],
      intro:'Arenas flutuantes se repetem até o fim do céu. Quem cai fica exausto até o próximo ciclo — use a coleção inteira para ir mais longe.',
      regras:['Rodada semanal: etapas crescentes; vida e baixas passam de uma etapa para a outra.', 'Personagem derrotado fica exausto até o fim da rodada (troque por outros).', '1 restauração gratuita por dia (recupera a vida, não revive).', 'Condição do ciclo define a pontuação (etapas, sobrevivência, dano ou derrotados).', 'Recorde da rodada e recorde histórico; molduras e títulos por recordes.', 'Ranking: depende de servidor (preparado, não ativo).']},
    guardioes:{n:'Caminho dos Guardiões', sub:'Personagens de teste', cor:'#ffd27a', arte:'atividades/guardioes', reset:'nenhum', req:{nivel:15},
      foco:'Diamantes, bilhetes e experimentação.', recursos:['gems', 'bilhetePers', 'bilheteCarta', 'bau_rec', 'gold'],
      intro:'Catorze santuários sobem a montanha. Cada guardião oferece heróis de teste — inclusive os que você ainda não tem — com nível, estrelas e equipamento iguais para todos.',
      regras:['14 etapas em sequência (quantidade configurável).', 'Só personagens de teste, com nível/estrelas/equipamento fixos da etapa: investimento não decide sozinho.', 'Personagens de teste nunca entram na coleção.', 'Recompensa na 1ª conclusão de cada etapa; tentativas livres.']},
    titas:{n:'Caçada Elemental', sub:'Chefes colossais', cor:'#ff6a5a', arte:'atividades/titas', reset:'diario', req:{nivel:20, capitulo:1},
      foco:'Recompensas especiais de chefes.', recursos:['gems', 'cartas', 'centelha', 'fragAleat', 'bau_rec'],
      intro:'Sete elementais, um a cada dia: o ápice de cada elemento. Não é preciso derrubá-los: cada golpe vale pontos, e cada elemental exige uma estratégia diferente.',
      regras:['Chefe rotativo por dia, com mecânica própria.', '4 tentativas por dia; a luta dura 12 turnos do elemental.', 'Pontuação = dano causado (×1,5 se derrubar o elemental); recompensa por faixa.', 'Caçada rápida usa o seu recorde contra esse elemental (nunca acima dele).', 'Pacotes de cartas sem Primevas.']},
    /* v0.16 (§16): conquista territorial — gênero de batalhas de multidão com bases; conteúdo 100% original */
    conquista:{n:'Conquista do Vale', sub:'Conquista territorial', cor:'#e0703a', arte:'atividades/conquista', reset:'diario', req:{nivel:12},
      foco:'Batalha de multidão: tome postos, defenda-os e derrube o general.', recursos:['gold', 'gems', 'lingote', 'refino', 'centelha'],
      intro:'O exército das sombras tomou o Vale de Argos. Parta do acampamento aliado com até três heróis, tome os postos inimigos, segure o contra-ataque e abra o portão da fortaleza para enfrentar o Polemarco.',
      regras:['Ação em tempo real com até 3 heróis (os mesmos controles da Escadaria do Olimpo; AUTO disponível).', 'Postos aliados, neutros e inimigos: captura por presença (ficar na área sem inimigos) ou derrotando o comandante do posto.', 'Tomar a Torre de Vigia provoca um contra-ataque: derrote o oficial a tempo ou o posto volta para o inimigo.', 'O portão da fortaleza só abre com os três postos inimigos tomados; vencer o general conclui a missão.', 'Limite de 10 minutos. 3 vitórias com recompensa por dia; a tentativa só é gasta na vitória.', 'Por enquanto há uma arena e uma missão; novas frentes de batalha chegam nas próximas atualizações.']},
  },

  /* ---------- parâmetros por modo (provisórios) ---------- */
  equipe:{
    /* dificuldades: as 3 primeiras são as estágios da v0.9 (ECO.provacao.estagios); seguem as novas.
       pesos melhoram com a dificuldade; Primevo é sempre 0 [v0.9]. */
    extras:[{n:'Ninho da Quimera', stage:6, cap:2}, {n:'Bastião dos Gigantes', stage:16, cap:2}, {n:'Trono das Tempestades', stage:26, cap:2}],
    cartas:[2, 3, 4, 4, 5, 5],
    pesos:[
      {comum:45, incomum:30, raro:16, epico:7, lendario:2, primevo:0},
      {comum:38, incomum:31, raro:19, epico:9, lendario:3, primevo:0},
      {comum:30, incomum:31, raro:23, epico:12, lendario:4, primevo:0},
      {comum:24, incomum:30, raro:25, epico:15, lendario:6, primevo:0},
      {comum:18, incomum:28, raro:28, epico:18, lendario:8, primevo:0},
      {comum:12, incomum:26, raro:30, epico:21, lendario:11, primevo:0},
    ],
    extra:i => ({selo:1 + i, gold:1500 + 900 * i}),
  },
  forja:{
    linhas:[
      {id:'forja', n:'Templo da Forja', mats:{lingote:3, brasa:3}, pool:['automato', 'hoplita', 'satiro'], el:'fogo'},
      {id:'refino', n:'Templo do Refinamento', mats:{refino:3, estelar:3}, pool:['sacerdote', 'automato', 'harpia'], el:'gelo'},
      {id:'despertar', n:'Templo do Despertar', mats:{centelha:1, lingote:2}, pool:['lamina', 'sacerdote', 'lobo'], el:'luz'},
    ],
    fases:30, chefeACada:5, tentativasPorLinha:3,
    nivel:(f, li) => 8 + f * 2.6 + li * 3,
    qtd:f => 1 + Math.floor(f / 6),          /* multiplicador dos materiais por fase */
    gold:f => 1200 + f * 180,
  },
  ascensao:{
    categorias:[
      {id:'limite', n:'Santuário do Limite', mat:'minerio', base:8, inc:4, el:'terra', pool:['hoplita', 'satiro', 'automato'], chefe:'ciclope'},
      {id:'ascensao', n:'Cripta dos Cristais', mat:'cristal', base:1, inc:.5, el:'gelo', pool:['sacerdote', 'lamina', 'lobo'], chefe:'gorgona'},
      {id:'experiencia', n:'Biblioteca da Memória', mat:'pergaminho', base:2, inc:1, el:'luz', pool:['sacerdote', 'harpia'], chefe:'minotauro'},
      {id:'habilidade', n:'Círculo Arcano', mat:'essencia', base:3, inc:1.5, el:'sombra', pool:['lamina', 'esqueleto', 'lobo'], chefe:'gorgona'},
      {id:'tesouro', n:'Cofre das Profundezas', mat:'gold', base:6000, inc:3500, el:'metal', pool:['hoplita', 'automato', 'esqueleto'], chefe:'quimera'},
    ],
    dificuldades:10, tentativas:5,
    nivel:d => 6 + d * 7,
  },
  torre:{
    andares:120, chefeACada:10, marcoACada:5,
    nivel:a => 4 + a * 1.55,
    marco:a => { const rw = {gold:2000 + a * 300, mats:{essencia:1 + Math.floor(a / 10)}};
      if (a % 10 === 0) rw.gems = 40 + a;                 /* diamantes em marcos especiais */
      if (a % 25 === 0) rw.bilhetePers = 1;               /* bilhetes em marcos importantes */
      if (a % 20 === 0) rw.bilheteCarta = 1;
      return rw; },
    explorar:{capHoras:12, rapidaHoras:2,
      porHora:m => ({gold:250 + m * 45, xp:6 + Math.floor(m / 3), pergaminho:.08 + m * .004, essencia:.1 + m * .004, brasa:m >= 10 ? .05 + m * .002 : 0})},
  },
  defesa:{
    tentativas:2, maxOndas:30, cura:.15, eliteACada:3, chefeACada:5,
    nivel:o => 8 + o * 2.4,
    porOnda:o => ({gold:500 + o * 120, mats:{lingote:o >= 2 ? .6 + o * .08 : 0, refino:.5 + o * .07, estelar:.6 + o * .08, centelha:o >= 8 ? .12 + o * .02 : 0, minerio:.8}}),
    marcos:[{o:5, rw:{gems:30, mats:{lingote:4}}}, {o:10, rw:{gems:50, mats:{centelha:2}}}, {o:15, rw:{gems:80, mats:{refino:8}}}, {o:20, rw:{gems:120, bau_rec:1}}, {o:25, rw:{gems:150, mats:{centelha:4}}}, {o:30, rw:{gems:200, bilhetePers:1}}],
    rapida:.8,
    missoes:{slots:3, ofertas:4, modelos:[
      {n:'Patrulhar a muralha norte', h:1, req:{n:2}, rw:{gold:2500, mats:{refino:2}}},
      {n:'Escoltar a caravana de bronze', h:2, req:{n:3, cls:'tanque'}, rw:{gold:4000, mats:{lingote:3}}},
      {n:'Reconhecer as trilhas da serra', h:2, req:{n:2, cls:'arqueiro'}, rw:{gold:3500, mats:{estelar:4}}},
      {n:'Vigiar o farol do porto', h:4, req:{n:3}, rw:{gold:6000, mats:{brasa:4, estelar:3}}},
      {n:'Expulsar saqueadores do vale', h:4, req:{n:4, cls:'guerreiro'}, rw:{gold:7000, mats:{lingote:4, refino:3}}},
      {n:'Selar a fenda do templo', h:8, req:{n:4, cls:'mago'}, rw:{gold:10000, mats:{centelha:2, estelar:5}}},
      {n:'Socorrer a vila sitiada', h:8, req:{n:5, cls:'curandeiro'}, rw:{gold:12000, mats:{lingote:5, refino:5}}},
    ]},
  },
  ruinas:{
    porCiclo:3,
    modelos:[
      {id:'dunas', n:'Cidade Soterrada das Dunas', pool:['satiro', 'esqueleto', 'automato'], chefe:'ciclope', el:'terra'},
      {id:'bosque', n:'Templo Engolido pelo Bosque', pool:['harpia', 'satiro', 'lobo'], chefe:'gorgona', el:'natureza'},
      {id:'cripta', n:'Necrópole dos Reis Antigos', pool:['esqueleto', 'sacerdote', 'lobo'], chefe:'minotauro', el:'sombra'},
      {id:'porto', n:'Porto Afundado de Atlântida', pool:['sacerdote', 'harpia', 'hoplita'], chefe:'hidra', el:'agua'},
      {id:'forte', n:'Fortaleza dos Titãs Caídos', pool:['hoplita', 'automato', 'satiro'], chefe:'quimera', el:'metal'},
      {id:'observatorio', n:'Observatório das Estrelas Mortas', pool:['sacerdote', 'lamina', 'harpia'], chefe:'gorgona', el:'luz'},
    ],
    dificuldades:[
      {n:'Normal', nivel:14, mult:1, pesosEquip:[30, 34, 24, 10, 2, 0]},
      {n:'Difícil', nivel:30, mult:1.15, pesosEquip:[12, 28, 33, 20, 6.8, .2]},
      {n:'Lendária', nivel:48, mult:1.3, pesosEquip:[0, 14, 34, 34, 17.5, .5]},
    ],
    /* nós de cada ruína, em ordem: grupo → baú → grupo → grupo → baú → chefe */
    nos:['grupo', 'bau', 'grupo', 'grupo', 'bau', 'chefe'],
    bau:d => ({gold:3000 + d * 3000, mats:{afiar:2 + d * 2}, pocao:2, bau_eq:d >= 1 ? 1 : 0}),
    grupo:d => ({gold:2000 + d * 2000, mats:{afiar:1 + d}, equip:1}),
    chefe:d => ({gold:6000 + d * 5000, mats:{afiar:3 + d * 2}, equip:2 + d, bau_eq:1}),
  },
  fendas:{
    tentativas:2, camadas:4, modsPorCiclo:2,
    dificuldades:[{n:'I', nivel:18}, {n:'II', nivel:30}, {n:'III', nivel:42}, {n:'IV', nivel:56}, {n:'V', nivel:72}],
    pool:['sacerdote', 'lamina', 'harpia', 'esqueleto', 'hoplita', 'lobo', 'automato'], chefes:['gorgona', 'hidra', 'minotauro', 'quimera'],
    eventos:[
      {id:'fonte', n:'Fonte da Restauração', d:'A equipe recupera 35% da vida.'},
      {id:'altar', n:'Altar Esquecido', d:'+12% de ataque até o fim da expedição.'},
      {id:'tesouro', n:'Relicário Flutuante', d:'Um baú de materiais extra no final.'},
    ],
    conclusao:d => ({bauMat:1 + d, mats:{cristal:1 + d, centelha:d >= 2 ? d - 1 : 0, estelar:4 + d * 2}, fragAleat:d >= 1 ? 1 : 0, xp:40 + d * 20, gold:5000 + d * 4000}),
  },
  infinito:{
    condicoes:[
      {id:'etapas', n:'Etapas concluídas', d:'Pontua cada etapa vencida.'},
      {id:'sobrevivencia', n:'Sobrevivência', d:'Pontua etapas vencidas sem baixas (vale 2) e com baixas (vale 1).'},
      {id:'dano', n:'Dano causado', d:'Pontua o dano total causado na rodada (1 ponto a cada 10 mil).'},
      {id:'derrotados', n:'Inimigos derrotados', d:'Pontua cada inimigo derrotado.'},
    ],
    nivel:e => 16 + e * 2.2,
    porEtapa:e => ({gold:800 + e * 150, mats:{estelar:e % 2 ? 1 : 0, cristal:e % 5 === 0 ? 1 : 0, centelha:e % 10 === 0 ? 1 : 0}}),
    marcos:[{p:5, rw:{mats:{cristal:2, estelar:5}}}, {p:10, rw:{bauMat:1, mats:{centelha:1}}}, {p:20, rw:{bauMat:2, mats:{cristal:3}}}, {p:30, rw:{bauMat:2, mats:{centelha:3}, gems:100}}, {p:45, rw:{bauMat:3, bau_rec:1, gems:150}}],
    recordeCosmetico:30,   /* recorde histórico de etapas que libera moldura e título */
  },
  guardioes:{
    etapas:14, poolTamanho:8, estrelas:3,
    nivel:e => 18 + e * 5,
    /* equipamento temporário padrão (igual para todos): bônus fixos por etapa */
    equipamento:e => ({atk:40 + e * 8, hp:400 + e * 70, def:15 + e * 3}),
    guardiao:['ciclope', 'minotauro', 'gorgona', 'hidra', 'quimera'],
    recompensa:e => { const rw = {gems:40 + e * 10, gold:3000 + e * 1500, xp:30 + e * 5};
      if (e % 7 === 0) rw.bilhetePers = 1; if (e % 4 === 0) rw.bilheteCarta = 1; if (e % 3 === 0) rw.bau_rec = 1; return rw; },
  },
  /* v0.16: Conquista do Vale — mapa da missão e números PROVISÓRIOS (aguardam aprovação: força, tempo, tentativas,
     recompensas). Os inimigos usam a força do Templo 4 da Escadaria; soldados são fracos e numerosos. */
  conquista:{
    missao:{n:'Vale de Argos', kicker:'Missão 1 · Conquista territorial',
      d:'O exército das sombras tomou o vale e ergueu postos até a fortaleza do Polemarco. Parta do acampamento, tome os postos e abra caminho até o general.'},
    forca:4, limite:600, tempoEstrela:240, tentativas:3,
    fimX:8400, inicioX:300, portaoX:7350, raio:260,
    soldado:{hp:.3, atk:.6, alt:.84, cd:1.5, ouro:8},
    oficial:{hp:2.4, atk:1, ouro:120},
    maxVivos:{pc:13, movel:9}, reforco:1.6, porReforco:{comandante:3, presenca:2},
    /* pelotões que avançam pelo campo entre os postos (lutas no caminho; não seguram nada) */
    pelotoes:[
      {x:1100, tropa:['espartoi', 'espartoi', 'lobo', 'espartoi']},
      {x:2500, tropa:['espartoi', 'harpia', 'espartoi', 'lobo', 'espartoi']},
      {x:4050, tropa:['espartoi', 'satiro', 'espartoi', 'sacerdote', 'espartoi']},
      {x:5500, tropa:['hoplita', 'espartoi', 'harpia', 'espartoi', 'espartoi']},
      {x:6850, tropa:['espartoi', 'satiro', 'espartoi', 'lobo', 'espartoi', 'espartoi']},
    ],
    postos:[
      {id:'acamp', n:'Acampamento Aliado', x:300, dono:'aliado', tipo:'base', d:'Ponto de partida. Dentro dele, o herói em campo recupera vida.'},
      {id:'altar', n:'Santuário de Ares', x:1750, dono:'neutro', tipo:'presenca', tempo:5, guarda:['espartoi', 'lobo', 'espartoi', 'espartoi'], reforcos:6, bonus:{atk:.15},
        d:'Neutro (opcional). Fique na área sem inimigos por 5 s: a equipe ganha +15% de ataque até o fim.'},
      {id:'vau', n:'Paliçada do Vau', x:3250, dono:'inimigo', tipo:'comandante', guarda:['espartoi', 'espartoi', 'lobo', 'espartoi', 'harpia'], tropa:['espartoi', 'lobo', 'harpia'],
        comandante:{tipo:'hoplita', n:'Comandante Hoplita'}, d:'Derrote o comandante para tomar o posto; enquanto ele vive, chegam reforços.'},
      {id:'torre', n:'Torre de Vigia', x:4800, dono:'inimigo', tipo:'presenca', tempo:7, guarda:['espartoi', 'sacerdote', 'espartoi', 'harpia', 'satiro'], tropa:['espartoi', 'sacerdote', 'harpia'], reforcos:18,
        d:'Fique na área sem inimigos por 7 s para tomar a torre; os reforços tentam impedir.'},
      {id:'forja', n:'Forja de Bronze', x:6250, dono:'inimigo', tipo:'comandante', guarda:['espartoi', 'satiro', 'espartoi', 'sacerdote', 'espartoi'], tropa:['espartoi', 'satiro', 'hoplita'],
        comandante:{tipo:'automato', n:'Capataz de Bronze'}, d:'O Capataz de Bronze comanda a forja: derrote-o para tomar o posto.'},
    ],
    contra:{apos:'torre', alvo:'vau', tempo:40, atraso:2.5, comandante:{tipo:'satiro', n:'Oficial Sátiro'}, tropa:['espartoi', 'lobo', 'espartoi', 'lobo'],
      d:'Ao perder a Torre de Vigia, o inimigo contra-ataca a Paliçada do Vau: derrote o oficial em 40 s ou o posto volta para o inimigo.'},
    general:{tipo:'minotauro', n:'Polemarco das Sombras', golpes:['investida', 'esmagar', 'investida'], hp:2.4, ouro:600,
      d:'Senhor da fortaleza: investe em linha reta e esmaga a área marcada. Dois guardas e reforços o protegem.',
      escolta:[{tipo:'hoplita', n:'Guarda do Polemarco'}, {tipo:'satiro', n:'Guarda do Polemarco'}], tropa:['espartoi', 'espartoi', 'hoplita'], reforco:2.5, maxTropa:7},
    /* a 1ª vitória e cada estrela nova pagam diamantes uma vez; cada vitória (até 3 por dia) paga dracmas e metais */
    rwPrimeira:{gems:100}, gemsEstrela:30,
    rwVitoria:e => ({gold:6000 + 2000 * e, xp:40 + 10 * e, mats:{lingote:2 + e, refino:1 + e, centelha:e >= 3 ? 1 : 0}}),
  },
  titas:{
    tentativas:4, turnosChefe:12,
    chefes:[
      /* v1.50 (pedido do usuário): cada chefe é o ápice de um elemento, vivo em 3D (js/cacada). Os ids antigos ficam: recordes
         salvos, mecânicas e números são os mesmos de antes. cena = estilo em js/cacada/estilo-<cena>.js + quadro em assets/elementais. */
      {id:'colosso', key:'ciclope', n:'Heliarco', t:'A Coroa do Meio-Dia', cena:'luz', mec:'regen', d:'Placas de ouro giram em volta de um sol vivo, que se refaz em luz e regenera 3% por turno: exige dano contínuo (queimadura, veneno, ataques em área).'},
      {id:'furia', key:'minotauro', n:'Litógon', t:'A Montanha Desperta', cena:'terra', mec:'furia', d:'Uma montanha de blocos com punhos-rochedo; entra em fúria abaixo de 50%: exige tanques e curandeiros.'},
      {id:'serpentes', key:'gorgona', n:'Drímon', t:'A Floresta que Anda', cena:'natureza', mec:'invocar', d:'Raízes, galhada e uma flor por coração; faz brotar crias a cada 3 turnos: exige dano em área.'},
      {id:'mares', key:'hidra', n:'Críon', t:'A Presa do Inverno', cena:'gelo', mec:'alternar', d:'Fera de cristal que muda a cor do gelo, e com ela o elemento resistido, a cada turno: exige uma equipe variada.'},
      {id:'kraken', key:'hidra', n:'Talassor', t:'A Maré Faminta', cena:'agua', mec:'agarrar', d:'Um oceano de pé sob uma carapaça de coral: a cada 3 turnos suas ondas agarram os 2 heróis mais fortes, que perdem a vez. Exige dano bem distribuído na equipe.'},
      {id:'equidna', key:'gorgona', n:'Nictero', t:'O Vazio de Mil Olhos', cena:'sombra', mec:'ninhada', d:'Solta uma ninhada de sombras no 1º turno e a cada 4 turnos; enquanto alguma viver, recebe só metade do dano. Exige dano em área.'},
      {id:'encelado', key:'quimera', n:'Pirakto', t:'O Coração da Fornalha', cena:'fogo', mec:'erupcao', d:'Obsidiana sobre magma, com um vulcão em cada ombro: a cada 2 turnos uma chuva de lava queima toda a equipe. Exige curandeiros e vida alta.'},
    ],
    /* Após o nível 20, o nível do titã cresce mais devagar que o grupo.
       Os invocadores dividem a atenção da equipe entre o chefe e as crias. */
    nivel:media => Math.round(8 + Math.min(20, media) + Math.max(0, media - 20) * .28),
    hpMult:25, vidaPorMecanica:{regen:.78, invocar:.86, ninhada:.76, agarrar:.91},
    faixas:[ /* fração da vida do titã em dano */
      {f:0, n:'Participação', rw:{gold:3000, mats:{centelha:1}}},
      {f:.05, n:'Bronze', rw:{gems:20, gold:5000, mats:{centelha:1}}},
      {f:.15, n:'Prata', rw:{gems:35, cartas:2, mats:{centelha:2}}},
      {f:.3, n:'Ouro', rw:{gems:50, cartas:3, mats:{centelha:2, cristal:1}}},
      {f:.5, n:'Platina', rw:{gems:70, cartas:3, fragAleat:1, mats:{centelha:3, cristal:1}}},
      {f:.75, n:'Divina', rw:{gems:90, cartas:4, fragAleat:1, bau_rec:1, mats:{centelha:3, cristal:2}}},
      {f:1, n:'Titânica', rw:{gems:120, cartas:5, fragAleat:2, bau_rec:1, mats:{centelha:4, cristal:2}}},
    ],
    pesosCartas:{comum:22, incomum:30, raro:28, epico:14, lendario:6, primevo:0},  /* nunca Primevas */
  },
};
