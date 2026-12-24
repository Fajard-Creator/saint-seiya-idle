/* =========================================================
   DADOS-BASE (protótipo — valores ilustrativos, não definitivos)
   ========================================================= */
const RAR = {
  comum:{n:'Comum',c:'var(--r-comum)',hex:'#d8d8d8',m:1},
  incomum:{n:'Incomum',c:'var(--r-incomum)',hex:'#4cbf5a',m:1.4},
  raro:{n:'Raro',c:'var(--r-raro)',hex:'#c0703a',m:2},   /* v1.27: cobre polido (era azul #3b82f6) */
  epico:{n:'Épico',c:'var(--r-epico)',hex:'#a855f7',m:3},
  lendario:{n:'Lendário',c:'var(--r-lendario)',hex:'#e3b23c',m:4.5},
  mitico:{n:'Mítico',c:'#fff',hex:'#ffffff',m:6},
  primevo:{n:'Primevo',c:'var(--r-primevo)',hex:'#dc2626',m:6.5},
};
const CHAR_RAR = ['comum','incomum','raro','epico','lendario','mitico'];
const EQ_RAR = ['comum','incomum','raro','epico','lendario','primevo'];
const ELEM = {
  fogo:{n:'Fogo',c:'#e2531d'}, agua:{n:'Água',c:'#2f8fd8'}, gelo:{n:'Gelo',c:'#7fd6ee'},
  natureza:{n:'Natureza',c:'#4c9b3c'}, terra:{n:'Terra',c:'#9a6b3c'}, metal:{n:'Metal',c:'#9aa3ad'},
  luz:{n:'Luz',c:'#f2d46a'}, sombra:{n:'Sombra',c:'#6a44a8'}
};
const CLASSES = {tanque:'Tanque',guerreiro:'Guerreiro',assassino:'Assassino',arqueiro:'Arqueiro',mago:'Mago',curandeiro:'Curandeiro'};
/* v0.11.1: cada herói tem o NOME do especial próprio (o efeito continua o da classe). Nomes provisórios. */
const ROSTER = [
  {id:'leandros', n:'Leandros', cls:'tanque', el:'terra', r:'epico', hair:'#3b2a1a', skin:'#d9a878', art:'leandros', skill:'Égide de Micenas'},
  {id:'kallias', n:'Kallias', cls:'guerreiro', el:'fogo', r:'raro', hair:'#1e140c', skin:'#c99568', art:'kallias', skill:'Corte do Sol Nascente'},
  {id:'ianthe', n:'Ianthe', cls:'curandeiro', el:'agua', r:'raro', hair:'#7a4a22', skin:'#f0c9a0', art:'ianthe', skill:'Bênção das Águas Vivas'},
  {id:'myron', n:'Myron', cls:'arqueiro', el:'natureza', r:'incomum', hair:'#4a3218', skin:'#d6a37a', art:'myron', skill:'Flechas do Bosque Sagrado'},
  {id:'phaedra', n:'Phaedra', cls:'assassino', el:'sombra', r:'lendario', hair:'#0e0b16', skin:'#e6bfa0', art:'phaedra', skill:'Lâmina do Crepúsculo'},
  {id:'theron', n:'Theron', cls:'mago', el:'gelo', r:'epico', hair:'#cfd8e0', skin:'#e8c4a2', art:'theron', skill:'Nevasca Eterna'},
  {id:'damon', n:'Damon', cls:'guerreiro', el:'metal', r:'comum', hair:'#2a2a2a', skin:'#c89060', art:'damon', skill:'Gládio da Legião'},
  {id:'eudora', n:'Eudora', cls:'mago', el:'fogo', r:'incomum', hair:'#a23a1a', skin:'#f2cfae', art:'eudora', skill:'Chuva de Brasas'},
  {id:'nikias', n:'Nikias', cls:'tanque', el:'metal', r:'raro', hair:'#5a4630', skin:'#b98258', art:'nikias', skill:'Bastião de Ferro'},
  {id:'chloris', n:'Chloris', cls:'curandeiro', el:'natureza', r:'epico', hair:'#d8b25a', skin:'#f3d4b4', art:'chloris', skill:'Lótus da Renovação'},
  {id:'lykos', n:'Lykos', cls:'assassino', el:'gelo', r:'raro', hair:'#e8eef2', skin:'#d8b090', art:'lykos', skill:'Presas da Nevasca'},
  {id:'thalassa', n:'Thalassa', cls:'arqueiro', el:'agua', r:'lendario', hair:'#1b3a5a', skin:'#e7c19c', art:'thalassa', skill:'Flecha da Maré Alta'},
  {id:'helion', n:'Hélion', cls:'guerreiro', el:'luz', r:'lendario', hair:'#f2d27a', skin:'#f2cfae', art:'helion', skill:'Golpe do Sol Dourado'},
  {id:'erebos', n:'Érebo', cls:'mago', el:'sombra', r:'epico', hair:'#120d1a', skin:'#c7a088', art:'erebos', skill:'Vórtice do Abismo'},
  {id:'aurelios', n:'Aurélios', cls:'guerreiro', el:'luz', r:'mitico', hair:'#fff2c0', skin:'#f4d6b8', cat:'lendaria', art:'aurelios', skill:'Julgamento Dourado'},
  {id:'nyxara', n:'Nyxara', cls:'mago', el:'sombra', r:'mitico', hair:'#1a0f2e', skin:'#e0b9a0', cat:'lendaria', art:'nyxara', skill:'Eclipse de Obsidiana'},
  {id:'hades', n:'Hades', cls:'guerreiro', el:'sombra', r:'mitico', hair:'#120d1c', skin:'#efe4ec', natureza:'divindade', cat:'lendaria', art:'hades',
   skill:'Julgamento do Submundo', title:'Senhor do Submundo',
   /* texto provisório: a identidade narrativa definitiva ainda não foi aprovada */
   lore:'Rei do mundo dos mortos. Veste a Regalia do Eclipse Eterno, empunha a Lâmina do Último Eclipse e comanda as almas que atravessam o Estige. Seu cão de três cabeças, Cérbero, guarda os portões.'},
  /* deuses da Escadaria do Olimpo (arte pintada pelo Astra). Ainda fora dos banners: jogáveis como
     "prévia" na Escadaria; a forma de obtenção é decisão pendente (textos provisórios) */
  {id:'zeus', n:'Zeus', cls:'mago', el:'luz', r:'mitico', hair:'#e8e8f0', skin:'#e2b48e', natureza:'divindade', cat:'lendaria', art:'zeus',
   skill:'Ira do Trovão', title:'Rei do Olimpo',
   lore:'Senhor do céu e do trovão. Empunha a Lança do Relâmpago, forjada no coração de uma tempestade, e julga do alto do Olimpo quem ousa subir a Escadaria.'},
  {id:'poseidon', n:'Poseidon', cls:'tanque', el:'agua', r:'mitico', hair:'#13324a', skin:'#c99568', natureza:'divindade', cat:'lendaria', art:'poseidon',
   skill:'Fúria das Marés', title:'Senhor dos Mares',
   lore:'Soberano dos oceanos. Seu tridente ergue ondas do tamanho de montanhas e acalma tempestades com um só gesto.'},
  /* v0.19: heróis míticos pedidos pelo usuário (arte pintada pelo Astra). Raridade, atributos e forma de obtenção
     são PROVISÓRIOS: ficam fora dos banners (como os deuses) e jogáveis como "prévia" até a aprovação */
  {id:'perseu', n:'Perseu', cls:'guerreiro', el:'metal', r:'lendario', hair:'#2a1a10', skin:'#c98f62', natureza:'semideus', art:'perseu',
   skill:'Espelho da Górgona', title:'O Matador da Górgona',
   lore:'Filho de Zeus criado longe do Olimpo. Com a harpe curva, o escudo polido como espelho e as sandálias aladas, venceu a Górgona sem nunca olhar para ela.'},
  {id:'hercules', n:'Hércules', cls:'tanque', el:'fogo', r:'lendario', hair:'#1e140c', skin:'#b97a4e', natureza:'semideus', art:'hercules',
   skill:'Ira dos Doze Trabalhos', title:'O Herói dos Doze Trabalhos',
   lore:'O mais forte dos mortais. Veste a pele do leão que nenhuma arma feria e carrega uma clava de oliveira; cumpriu doze trabalhos impossíveis para lavar uma culpa antiga.'},
  {id:'panaceia', n:'Panaceia', cls:'curandeiro', el:'luz', r:'mitico', hair:'#9a4a22', skin:'#f0caa4', natureza:'divindade', cat:'lendaria', art:'panaceia',
   skill:'Elixir de Todas as Curas', title:'A Cura de Todos os Males',
   lore:'Filha do deus da medicina. Carrega o cajado da serpente e a taça do remédio universal; dizem que nenhuma ferida resiste a uma gota dela.'},
  /* v0.63 (KLEOS_Work_Final p.4): deuses de outras mitologias. Soberano do panteão = Mítico; os demais deuses = Lendário.
     Arte original pintada no ComfyUI local (Wan 2.2). Raridade, atributos e textos PROVISÓRIOS até a aprovação. */
  {id:'odin', n:'Odin', cls:'mago', el:'gelo', r:'mitico', hair:'#d8d8dc', skin:'#e0b896', natureza:'divindade', mito:'nordica', cat:'lendaria', art:'odin',
   skill:'Lança do Pai de Todos', title:'O Pai de Todos'},
  {id:'thor', n:'Thor', cls:'guerreiro', el:'metal', r:'lendario', hair:'#b4471c', skin:'#e3b48c', natureza:'divindade', mito:'nordica', art:'thor',
   skill:'Martelo da Tempestade', title:'O Trovão do Norte'},
  {id:'freyja', n:'Freyja', cls:'arqueiro', el:'natureza', r:'lendario', hair:'#e8c66a', skin:'#f2d2b4', natureza:'divindade', mito:'nordica', art:'freyja',
   skill:'Voo da Falcoeira', title:'Senhora dos Falcões'},
  {id:'ra', n:'Rá', cls:'mago', el:'fogo', r:'mitico', hair:'#7a4a1e', skin:'#c88a52', natureza:'divindade', mito:'egipcia', cat:'lendaria', art:'ra',
   skill:'Barca do Sol Ardente', title:'O Rei do Sol'},
  {id:'anubis', n:'Anúbis', cls:'assassino', el:'sombra', r:'lendario', hair:'#111111', skin:'#3a302a', natureza:'divindade', mito:'egipcia', art:'anubis',
   skill:'Pesagem do Coração', title:'Guardião dos Mortos'},
  {id:'isis', n:'Ísis', cls:'curandeiro', el:'agua', r:'lendario', hair:'#14100c', skin:'#c99464', natureza:'divindade', mito:'egipcia', art:'isis',
   skill:'Asas da Vida', title:'Senhora da Magia'},
];
/* v0.63: panteão de origem dos deuses de outras mitologias (os gregos não marcam) */
const PANTEOES = {nordica:'Panteão nórdico', egipcia:'Panteão egípcio'};
const SLOTS = [
  {id:'arma',n:'Arma'},{id:'elmo',n:'Elmo'},{id:'peitoral',n:'Peitoral'},
  {id:'grevas',n:'Grevas'},{id:'anel',n:'Anel'},{id:'amuleto',n:'Amuleto'}
];
const EQ_NAMES = {
  arma:['Xiphos','Kopis','Dory','Lança de Hoplita','Machado Lábris'],
  elmo:['Elmo Coríntio','Elmo Ático','Elmo da Coruja','Elmo de Crina'],
  peitoral:['Linotórax','Couraça de Bronze','Couraça Muscular','Égide de Couro'],
  grevas:['Cnêmides','Grevas de Bronze','Grevas do Corredor'],
  anel:['Anel de Hélio','Anel do Oráculo','Anel de Ônix','Anel da Maré'],
  amuleto:['Amuleto da Coruja','Pingente de Louro','Olho de Argos','Medalhão do Labirinto']
};
const PRIMEVO_NAMES = {arma:'Lâmina do Primeiro Fogo',elmo:'Coroa do Abismo Ancestral',peitoral:'Couraça do Titã Caído',grevas:'Grevas do Tártaro',anel:'Anel do Juramento Rubro',amuleto:'Coração de Magma Primevo'};

/* Linhas: cada classe luta na sua linha */
const ROW_NAME = {tras:'Trás', meio:'Meio', frente:'Frente'};
const ROW_ORDER = ['tras','meio','frente'];
const CLASS_ROW = {tanque:'frente', guerreiro:'frente', arqueiro:'meio', mago:'meio', assassino:'tras', curandeiro:'tras'};
/* Formações: mudam quantas vagas cada linha tem e dão bônus (valores provisórios) */
const FORMATIONS = [
  {id:'equilibrio', n:'Equilíbrio de Atena', tipo:'Equilibrada', rows:{tras:2, meio:2, frente:2}, lvl:1,
   bonus:[{row:'all', hp:.05, atk:.05}], desc:'+5% vida e +5% ataque para todos'},
  {id:'falange', n:'Falange Hoplita', tipo:'Defensiva', rows:{tras:1, meio:2, frente:3}, lvl:5,
   bonus:[{row:'frente', def:.20}, {row:'all', hp:.06}], desc:'+20% defesa na frente · +6% vida para todos'},
  {id:'arco', n:'Arco de Ártemis', tipo:'Ofensiva', rows:{tras:1, meio:3, frente:2}, lvl:10,
   bonus:[{row:'meio', atk:.15, spd:.06}], desc:'+15% ataque e +6% velocidade no meio'},
  {id:'nix', n:'Lâminas de Nix', tipo:'Ofensiva', rows:{tras:3, meio:1, frente:2}, lvl:15,
   bonus:[{row:'tras', crit:.12, spd:.10}], desc:'+12% crítico e +10% velocidade atrás'},
  {id:'tebas', n:'Muralha de Tebas', tipo:'Defensiva', rows:{tras:2, meio:1, frente:3}, lvl:20,
   bonus:[{row:'all', def:.12}, {row:'tras', hp:.15}], desc:'+12% defesa para todos · +15% vida atrás'},
];
const formById = id => FORMATIONS.find(f => f.id === id) || FORMATIONS[0];
const curForm = () => formById(S.formation);
function formSlots(f){ const out = []; ROW_ORDER.forEach(r => { for (let i = 0; i < f.rows[r]; i++) out.push(r); }); return out; }
const slotRow = i => formSlots(curForm())[i];
function slotPlace(slots, i){ const r = slots[i], same = []; slots.forEach((x, j) => { if (x === r) same.push(j); }); return {r, k:same.indexOf(i), n:same.length}; }
/* Posições fixas no lobby, derivadas da formação */
const LOBBY_X = {tras:{1:[56], 2:[49,64], 3:[43,56,69]}, meio:{1:[56], 2:[30,82], 3:[27,49,85]}, frente:{1:[56], 2:[38,74], 3:[34,58,79]}};
const LOBBY_Y = {tras:58, meio:72, frente:88};
const LOBBY_ENCAIXE = {base:6, k:.78};   /* deitado: x' = base + k·x (ajuste visual) */
/* v0.12: celular em pé — fileiras mais abertas (antes as plaquinhas de nome se encostavam) */
const LOBBY_X_RET = {tras:{1:[46], 2:[28,64], 3:[17,45,72]}, meio:{1:[46], 2:[19,72], 3:[15,45,73]}, frente:{1:[46], 2:[28,64], 3:[17,45,72]}};   /* v1.30: o herói mais à direita para em 73% (a plaquinha passava por baixo dos botões) */
const LOBBY_Y_RET = {tras:57, meio:72, frente:88};
function lobbyPos(i){
  const f = curForm(), p = slotPlace(formSlots(f), i);
  if (innerHeight > innerWidth * 1.08) return {r:p.r, x:LOBBY_X_RET[p.r][p.n][p.k], y:LOBBY_Y_RET[p.r] + (p.n === 3 && p.k === 1 ? 2 : 0)};
  const x = p.r === 'meio' && p.n === 1 && f.rows.tras === 3 ? 26 : LOBBY_X[p.r][p.n][p.k];
  /* v0.18.2: deitado, o menu lateral ocupa a direita (começa perto de 79% num celular): a formação encolhe para a
     esquerda e o herói mais à direita para em 72% — antes a plaquinha dele (85%) sumia atrás do Treino AFK */
  return {r:p.r, x:LOBBY_ENCAIXE.base + LOBBY_ENCAIXE.k * x, y:LOBBY_Y[p.r] + (p.n === 3 && p.k === 1 ? 2 : 0)};
}

/* Inimigos (mitologia grega — domínio público) */
const ENEMIES = {
  esqueleto:{n:'Espartoi',el:'sombra',kind:'melee',art:'esqueleto',hp:.85,atk:1,def:1,spd:96},
  harpia:{n:'Harpia',el:'natureza',kind:'flyer',art:'harpia',hp:.7,atk:1.05,def:.8,spd:118},
  satiro:{n:'Sátiro Selvagem',el:'fogo',kind:'melee',art:'satiro',hp:1.05,atk:.95,def:.9,spd:102},
  hoplita:{n:'Hoplita Corrompido',el:'metal',kind:'melee',art:'humano',hp:1.25,atk:.8,def:1.4,spd:88,
    look:{cls:'tanque',el:'metal',hair:'#222',skin:'#8d93a0',corrupted:true,r:'comum'}},
  sacerdote:{n:'Sacerdote do Abismo',el:'gelo',kind:'ranged',art:'humano',hp:.75,atk:1.15,def:.8,spd:106,
    look:{cls:'mago',el:'gelo',hair:'#1a1a2a',skin:'#9aa3b5',corrupted:true,r:'comum'}},
  lamina:{n:'Lâmina do Erebo',el:'sombra',kind:'flyer',art:'humano',hp:.75,atk:1.2,def:.8,spd:122,
    look:{cls:'assassino',el:'sombra',hair:'#111',skin:'#9a8f9e',corrupted:true,r:'comum'}},
  ciclope:{n:'Ciclope Ancião',el:'terra',kind:'melee',art:'ciclope',hp:4.5,atk:1.5,def:1.3,spd:84,boss:true},
  /* v0.10: chefes das atividades (arte pintada; sem ela, reserva humanoide em SVG) */
  minotauro:{n:'Minotauro',el:'fogo',kind:'melee',hp:4.8,atk:1.65,def:1.2,spd:92,boss:true,
    look:{cls:'guerreiro',el:'fogo',hair:'#2a1a12',skin:'#7a4a32',corrupted:true,r:'comum'}},
  gorgona:{n:'Górgona Rainha',el:'natureza',kind:'ranged',hp:4.2,atk:1.55,def:1.1,spd:98,boss:true,
    look:{cls:'mago',el:'natureza',hair:'#2e5a2a',skin:'#7f9a7a',corrupted:true,r:'comum'}},
  hidra:{n:'Hidra de Lerna',el:'agua',kind:'melee',hp:5.2,atk:1.45,def:1.25,spd:86,boss:true,
    look:{cls:'tanque',el:'agua',hair:'#1a2a4a',skin:'#4a5a8a',corrupted:true,r:'comum'}},
  /* v0.11.1: mais variedade (arte pintada pelo Astra; valores provisórios) */
  lobo:{n:'Lobo do Érebo',el:'sombra',kind:'flyer',hp:.9,atk:1.15,def:.85,spd:120,
    look:{cls:'assassino',el:'sombra',hair:'#111',skin:'#3a3440',corrupted:true,r:'comum'}},
  automato:{n:'Autômato de Bronze',el:'metal',kind:'melee',hp:1.4,atk:.9,def:1.5,spd:80,
    look:{cls:'tanque',el:'metal',hair:'#4a3a22',skin:'#a07a40',corrupted:true,r:'comum'}},
  quimera:{n:'Quimera',el:'fogo',kind:'melee',hp:4.6,atk:1.7,def:1.15,spd:96,boss:true,
    look:{cls:'guerreiro',el:'fogo',hair:'#5a3a12',skin:'#9a6a32',corrupted:true,r:'comum'}},
};
const ENEMY_POOLS = {
  1:['esqueleto','satiro','harpia','hoplita','lobo'],
  2:['harpia','sacerdote','lamina','hoplita','satiro','automato','lobo'],
};
