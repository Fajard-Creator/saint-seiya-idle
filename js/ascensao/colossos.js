/* v0.73: cada domínio de 12 templos termina num colosso no modelo do Hipérion (mesma escultura,
   escala, arena e golpes). O tema troca a pele (atlas pintado), as cores do brilho e os textos.
   Cores em RGB linear 0–1, como nos shaders. Hipérion usa os valores originais (q/f/b nulos). */
const A3_COLOSSO_TEMAS={
  hiperion:{nome:'Hipérion',titulo:'O Senhor da Luz',lugar:'Coroa do Sol',atlas:'hiperion',cura:'Luz eterna',cor:0xffab38,
    dica:'Acerte o selo na mão de Hipérion. Quebre a postura para impedir a regeneração.'},
  cronos:{nome:'Cronos',titulo:'O Devorador das Eras',lugar:'Salão das Eras',atlas:'cronos',cura:'O tempo volta',cor:0xe2ad60,
    q:[.95,.72,.3],f:[1,.42,.12],b:[1,.9,.62],n:[.06,.05,.04],ouro:0xf0d08a,cobre:0x9c7a3e,brasa:0xffd98a,
    dica:'Pule a Ceifa, fuja da areia que atrasa e bata na mão quando a foice cravar.'},
  tifao:{nome:'Tifão',titulo:'O Pai dos Monstros',lugar:'Caldeira de Tifão',atlas:'tifao',cura:'Chama renovada',cor:0xff5820,
    q:[1,.32,.06],f:[.95,.07,.02],b:[1,.62,.22],n:[.07,.02,.02],ouro:0xff9a3a,cobre:0x8a2a12,brasa:0xff7a2a,
    dica:'Acerte o selo na mão de Tifão. Quebre a postura antes que o fogo o reacenda.'},
  kraken:{nome:'Kraken',titulo:'O Destruidor dos Abismos',lugar:'Fossa das Marés',atlas:'kraken',cura:'Maré viva',cor:0x38dfef,
    q:[.12,.78,.92],f:[.06,.38,1],b:[.62,1,.96],n:[.01,.05,.07],ouro:0x8ff6ff,cobre:0x1f6f80,brasa:0x7ff6ec,
    dica:'Acerte o selo na mão do Kraken. Quebre a postura antes que a maré o cure.'},
  encelado:{nome:'Encélado',titulo:'O Gigante do Etna',lugar:'Coração do Etna',atlas:'encelado',cura:'Lava viva',cor:0xff6a2a,
    q:[1,.4,.08],f:[1,.1,.02],b:[1,.66,.3],n:[.06,.025,.02],ouro:0xff8a3a,cobre:0x5a2a1a,brasa:0xff6a1a,
    dica:'Acerte o selo na mão de Encélado. Quebre a postura antes que a lava feche as feridas.'},
  equidna:{nome:'Équidna',titulo:'A Mãe dos Monstros',lugar:'Ninho de Équidna',atlas:'equidna',cura:'Sangue de víbora',cor:0xba7de0,
    q:[.86,.32,.95],f:[.5,.95,.18],b:[1,.68,1],n:[.05,.02,.06],ouro:0xe0a0ff,cobre:0x5a2a6a,brasa:0xd989ff,
    dica:'Acerte o selo na mão de Équidna. Quebre a postura antes que o veneno a regenere.'},
  hecatonquiro:{nome:'Hecatonquiro',titulo:'O de Cem Braços',lugar:'Pórtico dos Cem Braços',atlas:'hecatonquiro',cura:'Tempestade',cor:0x95aff8,
    q:[.45,.68,1],f:[.86,.92,1],b:[.82,.92,1],n:[.02,.03,.07],ouro:0xc8dcff,cobre:0x3a4a6a,brasa:0xb8d0ff,
    dica:'Acerte o selo na mão do Hecatonquiro. Quebre a postura antes que a tempestade o restaure.'}
};
/* O colosso do domínio guarda o último templo de cada bloco de 12 (12, 24, 36…). */
function a3TemaColosso(n){
  const d=typeof a3Dominio==='function'?a3Dominio(n):null;
  return d&&n===d.fim&&A3_COLOSSO_TEMAS[d.id]?{id:d.id,...A3_COLOSSO_TEMAS[d.id]}:null;
}
function a3Colossal(n){return !!a3TemaColosso(n);}
/* Literal GLSL de uma cor do tema, ou o padrão original do Hipérion. */
function a3TemaVec(tema,k,padrao){
  const c=tema&&tema[k];
  return c?`vec3(${c.map(x=>(+x).toFixed(3)).join(',')})`:padrao;
}
function a3TemaHex(tema,k,padrao){return tema&&tema[k]!=null?tema[k]:padrao;}
/* v0.73: as mecânicas dos finais de domínio (Work v0.61) continuam nos colossos, sobre os golpes do Hipérion:
   Cronos acelera abaixo de metade da vida; o círculo do Kraken prende até dois; a chuva de Tifão e de Équidna
   chama crias (Équidna fica protegida enquanto vivem); o Hecatonquiro troca a resistência a cada golpe (dominios.js). */
function a3ColossoMecanico(e){return !!(e&&e.b&&e.b.tita&&e.tipo!=='hiperion'&&A3_COLOSSO_TEMAS[e.tipo]);}
function a3MecanicaColosso(e,g,i){
  switch(e.tipo){
    case 'cronos':{const furia=e.hp<=e.max*.5;return furia?{...g,prep:g.prep*.67,mult:g.mult*1.22,furia}:g;}
    case 'kraken':return g.tipo==='circulo'?{...g,agarra:true,prep:Math.max(g.prep,1.5)}:g;
    case 'tifao':case 'equidna':return g.tipo==='chuva'?{...g,crias:true}:g;
  }
  return g;
}
/* v1.03 (avaliação: "templo 12 difícil demais"; pedido: "a dificuldade sobe de acordo com as fases mais altas"): o dano dos
   golpes do colosso cresce por bloco de 12 templos. No poder recomendado, o 1º colosso (Hipérion) passou a ser vencível no
   automático; os blocos seguintes apertam até o valor cheio. Fatores PROVISÓRIOS, calibrados por simulação (v103/sim.ps1). */
const A3_COLOSSO_CURVA = [.82, .9, .96, 1];
function a3ColossoCurva(J, g){
  const bloco = Math.max(1, Math.ceil(((J && J.nivel) || 12) / 12)), k = A3_COLOSSO_CURVA[Math.min(bloco, A3_COLOSSO_CURVA.length) - 1];
  return k === 1 ? g : {...g, mult:(g.mult || 1) * k};
}
