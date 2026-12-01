/* =========================================================
   DADOS-BASE (protótipo — valores ilustrativos, não definitivos)
   ========================================================= */
const RAR = {
  comum:{n:'Comum',c:'var(--r-comum)',hex:'#d8d8d8',m:1},
  incomum:{n:'Incomum',c:'var(--r-incomum)',hex:'#4cbf5a',m:1.4},
  raro:{n:'Raro',c:'var(--r-raro)',hex:'#3b82f6',m:2},
  epico:{n:'Épico',c:'var(--r-epico)',hex:'#a855f7',m:3},
  lendario:{n:'Lendário',c:'var(--r-lendario)',hex:'#f59e0b',m:4.5},
  mitico:{n:'Mítico',c:'#fff',hex:'#ffffff',m:6},
  primervo:{n:'Primérvo',c:'var(--r-primervo)',hex:'#dc2626',m:6.5},
};
const CHAR_RAR = ['comum','incomum','raro','epico','lendario','mitico'];
const EQ_RAR = ['comum','incomum','raro','epico','lendario','primervo'];
const ELEM = {
  fogo:{n:'Fogo',c:'#e2531d'}, agua:{n:'Água',c:'#2f8fd8'}, gelo:{n:'Gelo',c:'#7fd6ee'},
  natureza:{n:'Natureza',c:'#4c9b3c'}, terra:{n:'Terra',c:'#9a6b3c'}, metal:{n:'Metal',c:'#9aa3ad'},
  luz:{n:'Luz',c:'#f2d46a'}, sombra:{n:'Sombra',c:'#6a44a8'}
};
const CLASSES = {tanque:'Tanque',guerreiro:'Guerreiro',assassino:'Assassino',arqueiro:'Arqueiro',mago:'Mago',curandeiro:'Curandeiro'};
const ROSTER = [
  {id:'leandros', n:'Leandros', cls:'tanque', el:'terra', r:'epico', hair:'#3b2a1a', skin:'#d9a878'},
  {id:'kallias', n:'Kallias', cls:'guerreiro', el:'fogo', r:'raro', hair:'#1e140c', skin:'#c99568'},
  {id:'ianthe', n:'Ianthe', cls:'curandeiro', el:'agua', r:'raro', hair:'#7a4a22', skin:'#f0c9a0'},
  {id:'myron', n:'Myron', cls:'arqueiro', el:'natureza', r:'incomum', hair:'#4a3218', skin:'#d6a37a'},
  {id:'phaedra', n:'Phaedra', cls:'assassino', el:'sombra', r:'lendario', hair:'#0e0b16', skin:'#e6bfa0'},
  {id:'theron', n:'Theron', cls:'mago', el:'gelo', r:'epico', hair:'#cfd8e0', skin:'#e8c4a2'},
  {id:'damon', n:'Damon', cls:'guerreiro', el:'metal', r:'comum', hair:'#2a2a2a', skin:'#c89060'},
  {id:'eudora', n:'Eudora', cls:'mago', el:'fogo', r:'incomum', hair:'#a23a1a', skin:'#f2cfae'},
  {id:'nikias', n:'Nikias', cls:'tanque', el:'metal', r:'raro', hair:'#5a4630', skin:'#b98258'},
  {id:'chloris', n:'Chloris', cls:'curandeiro', el:'natureza', r:'epico', hair:'#d8b25a', skin:'#f3d4b4'},
  {id:'lykos', n:'Lykos', cls:'assassino', el:'gelo', r:'raro', hair:'#e8eef2', skin:'#d8b090'},
  {id:'thalassa', n:'Thalassa', cls:'arqueiro', el:'agua', r:'lendario', hair:'#1b3a5a', skin:'#e7c19c'},
  {id:'helion', n:'Hélion', cls:'guerreiro', el:'luz', r:'lendario', hair:'#f2d27a', skin:'#f2cfae'},
  {id:'erebos', n:'Érebo', cls:'mago', el:'sombra', r:'epico', hair:'#120d1a', skin:'#c7a088'},
  {id:'aurelios', n:'Aurélios', cls:'guerreiro', el:'luz', r:'mitico', hair:'#fff2c0', skin:'#f4d6b8', special:true},
  {id:'nyxara', n:'Nyxara', cls:'mago', el:'sombra', r:'mitico', hair:'#1a0f2e', skin:'#e0b9a0', special:true},
];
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
const PRIMERVO_NAMES = {arma:'Lâmina do Primeiro Fogo',elmo:'Coroa do Abismo Ancestral',peitoral:'Couraça do Titã Caído',grevas:'Grevas do Tártaro',anel:'Anel do Juramento Rubro',amuleto:'Coração de Magma Primevo'};

/* Posições fixas no lobby (índices da equipe: 0,2 trás · 1 meio · 3,4,5 frente) */
const POS = [
  {x:38,y:61},{x:56,y:58},{x:74,y:61},
  {x:34,y:85},{x:56,y:88},{x:78,y:85}
];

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
};
const ENEMY_POOLS = {
  1:['esqueleto','satiro','harpia','hoplita','esqueleto'],
  2:['harpia','sacerdote','lamina','hoplita','satiro'],
};

/* =========================================================
   ESTADO
   ========================================================= */
const SAVE_KEY = 'agora-herois-v07';
const today = () => new Date().toISOString().slice(0,10);
let uid = 1;
function newItem(slot, rarity, lvl = 0){
  const name = rarity === 'primervo' ? PRIMERVO_NAMES[slot] : pick(EQ_NAMES[slot]);
  return {id:'i' + Date.now().toString(36) + (uid++), slot, r:rarity, name, lvl, base:Math.round((20 + Math.random() * 10) * RAR[rarity].m)};
}
function freshDaily(){ return {date:today(), p:{afk:0,battle:0,challenge:0,levelup:0,enhance:0}, claimed:{}, mclaimed:{}}; }
function defaultState(){
  const s = {
    nick:'Arconte', plevel:12, pxp:340,
    gold:18500, gems:3200,
    owned:{}, team:['theron','myron','ianthe','leandros','kallias','phaedra'],
    stage:26, chapter:1, stars:{},
    storage:[], inv:{bau_eq:2,bau_rec:1,frag:{},kit_evento:1,pocao:5,elixir:2,minerio:40,essencia:12,pergaminho:3},
    lastAfk:Date.now() - 2.5 * 3600e3,
    daily:freshDaily(),
    side:{elemental:0,epicGot:0,claimed:{}},
    mainClaimed:{},
    settings:{auto:true, speed:1},
    mail:[{id:1,from:'Conselho da Ágora',t:'Bem-vindo, Arconte!',body:'Uma oferenda para começar sua jornada.',gems:300,read:false},
          {id:2,from:'Oráculo',t:'Manutenção concluída',body:'Agradecemos a paciência.',gold:2000,read:false}],
  };
  ['leandros','kallias','ianthe','myron','phaedra','theron','damon','eudora','nikias'].forEach((id,i)=>{
    s.owned[id] = {lvl:[18,15,14,11,19,16,6,8,9][i], stars:1, eq:{}};
  });
  for (let i = 1; i <= 26; i++) s.stars['1-' + i] = i % 7 === 0 ? 2 : 3;
  const give = (cid,slot,r)=>{ const it = newItem(slot, r, Math.floor(Math.random()*3)); s.storage.push(it); s.owned[cid].eq[slot] = it.id; };
  give('leandros','peitoral','epico'); give('leandros','elmo','raro');
  give('kallias','arma','raro'); give('phaedra','arma','lendario'); give('theron','amuleto','epico');
  [['arma','comum'],['arma','epico'],['elmo','incomum'],['elmo','lendario'],['peitoral','raro'],['grevas','incomum'],['grevas','raro'],
   ['anel','comum'],['anel','epico'],['amuleto','raro'],['arma','primervo'],['peitoral','incomum']].forEach(([sl,r])=>s.storage.push(newItem(sl,r)));
  return s;
}
let S;
function load(){
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) S = JSON.parse(raw); } catch(e){}
  if (!S) S = defaultState();
  if (!S.settings) S.settings = {auto:true, speed:1};
  if (S.daily.date !== today()) S.daily = freshDaily();
}
function save(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch(e){} }

/* =========================================================
   UTILIDADES
   ========================================================= */
const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = n => n >= 1e6 ? (n/1e6).toFixed(1) + 'M' : n >= 1e4 ? (n/1e3).toFixed(1) + 'K' : Math.floor(n).toLocaleString('pt-BR');
const C = id => ROSTER.find(c => c.id === id);
function itemById(id){ return S.storage.find(i => i.id === id); }
function itemPower(it){ return Math.round(it.base * (1 + it.lvl * 0.12)); }
function equippedBy(itemId){ for (const cid in S.owned){ for (const sl in S.owned[cid].eq){ if (S.owned[cid].eq[sl] === itemId) return cid; } } return null; }
function tier(cid){ const l = S.owned[cid]?.lvl || 0; return l >= 30 ? 2 : l >= 20 ? 1 : 0; }
function addDaily(k, n = 1){ S.daily.p[k] = (S.daily.p[k] || 0) + n; }
function pickRarity(list, weights){ let t = weights.reduce((a,b)=>a+b), x = Math.random()*t; for (let i=0;i<list.length;i++){ x -= weights[i]; if (x <= 0) return list[i]; } return list[0]; }
function seeded(seed){ let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
