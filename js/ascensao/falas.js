/* KLEOS · Frente D (C3PO, p/ revisão do JARVIS): falas originais dos heróis e guardiões.
   Texto original do KLEOS, curto, em pt-BR — nenhuma fala copiada de anime/filme, nenhuma voz clonada.
   v1.54 (Ultron): entrada, vitória, chefe, queda e fases têm voz gravada com ESTE texto (tools/falas-pt.py). Mudou a frase aqui? Grave de novo.
   Antes: legenda sem áudio novo. O especial continua falando o NOME gravado (VOZES, Qwen3-TTS local);
   as variantes `especialExtra` só entram em cena depois da gravação aprovada pelo Alessandro
   (amostra de voz primeiro), para a legenda nunca desencontrar do áudio.
   Estrutura pronta p/ gravação: cada frase vira uma chave `heroi:evento:indice` no pipeline local. */
const A3_FALAS = {
  leandros:{especialExtra:['A montanha não recua. Eu também não.','Segurem atrás de mim!'],
    entrada:'Formação fechada. Subimos juntos.', queda:'A muralha rachou... mas não caiu o grupo.',
    vitoria:'De pé, todos. O caminho é nosso.', chefe:'Pode vir, guardião. Eu sou a porta.'},
  kallias:{especialExtra:['Que o amanhecer corte por mim!','Um golpe, e o céu clareia!'],
    entrada:'O sol já nasceu. Não fiquem para trás.', queda:'A luz... tropeçou. Levantem por mim!',
    vitoria:'Viu? O dia sempre vence.', chefe:'Guardião, prepare-se para o amanhecer.'},
  ianthe:{especialExtra:['Águas vivas, levem a dor embora.','Respirem. A corrente sustenta vocês.'],
    entrada:'Com calma. A água acha o caminho.', queda:'A corrente me levou... sigam sem mim.',
    vitoria:'Todos respirando. É o que importa.', chefe:'Nem toda força precisa gritar, guardião.'},
  myron:{especialExtra:['O bosque inteiro atira comigo!','Folha, vento e ponta — vão!'],
    entrada:'Ouvi o bosque. Ele está do nosso lado.', queda:'Uma flecha a menos na aljava...',
    vitoria:'O bosque agradece. E eu também.', chefe:'Já mirei em coisas maiores que você.'},
  phaedra:{especialExtra:['O crepúsculo não pede licença.','Você nem viu a noite chegar.'],
    entrada:'Silêncio. A sombra sobe primeiro.', queda:'A noite me recolheu... por enquanto.',
    vitoria:'Acabou antes de escurecer.', chefe:'Guardião, você guarda a porta errada.'},
  theron:{especialExtra:['O inverno chegou para ficar!','Congelem onde estão!'],
    entrada:'O ar já está frio. Bom sinal.', queda:'O gelo quebrou sob meus pés...',
    vitoria:'Nem o inverno dura para sempre. Vocês duraram menos.', chefe:'Sua fúria vai congelar, guardião.'},
  damon:{especialExtra:['Pela legião, avançar!','Gládio curto, trabalho feito!'],
    entrada:'Sem discurso. Só subam.', queda:'Um soldado cai, a fileira fica.',
    vitoria:'Serviço feito. Próxima ordem?', chefe:'Já vi muralhas mais assustadoras.'},
  eudora:{especialExtra:['Chuva de brasas, sem guarda-chuva!','Queimem bonito, queridos!'],
    entrada:'Adoro escadaria. Ótima vista para incendiar.', queda:'Apagaram minha chama... temporariamente!',
    vitoria:'E ainda sobrou brasa para o próximo.', chefe:'Guardião, você é inflamável?'},
  nikias:{especialExtra:['Ferro não dobra. Quebra quem bate!','Venham todos. Eu aguento.'],
    entrada:'Atrás de mim. Sempre atrás de mim.', queda:'O bastião caiu... segurem a linha!',
    vitoria:'Nenhum arranhão que importe.', chefe:'Bata, guardião. Quero testar o escudo.'},
  chloris:{especialExtra:['Floresçam, mesmo no meio da guerra!','A primavera não pede permissão!'],
    entrada:'Sinto cheiro de flor e de problema.', queda:'Uma pétala caiu... o jardim continua.',
    vitoria:'Vencemos e ainda florescemos.', chefe:'Até pedra racha quando a raiz insiste.'},
  lykos:{especialExtra:['A alcateia caça junta!','Presas de gelo, garganta exposta!'],
    entrada:'Farejei medo lá em cima. Não é nosso.', queda:'O lobo caiu... a alcateia não.',
    vitoria:'Caçada encerrada. Comam bem hoje.', chefe:'Você é grande, guardião. Lento também.'},
  thalassa:{especialExtra:['A maré alta não negocia!','Uma flecha, uma onda inteira!'],
    entrada:'A maré está subindo. Nós também.', queda:'A onda me derrubou... ela volta.',
    vitoria:'O mar devolve o que é nosso.', chefe:'Guardião, aprenda a nadar.'},
  helion:{especialExtra:['Sol dourado, golpe certeiro!','Que a luz pese na minha lâmina!'],
    entrada:'O caminho está iluminado. Subam.', queda:'Até o sol se põe... mas volta.',
    vitoria:'Luz sobre o templo. Como deve ser.', chefe:'Sua sombra é grande, guardião. Não basta.'},
  erebos:{especialExtra:['O abismo olha de volta!','Escuridão, gire e devore!'],
    entrada:'A treva antiga caminha conosco.', queda:'Volto ao escuro de onde vim...',
    vitoria:'O silêncio depois é meu prêmio.', chefe:'Guardião, você teme o escuro?'},
  aurelios:{especialExtra:['O julgamento dourado começou!','Nenhuma culpa fica sem peso!'],
    entrada:'Subimos com a consciência limpa.', queda:'A balança pendeu... corrijam-na!',
    vitoria:'Justiça feita, templo aberto.', chefe:'Guardião, seu veredito chegou.'},
  nyxara:{especialExtra:['Eclipse total. Sem testemunhas!','As estrelas se apagam por mim!'],
    entrada:'A noite sobe a escadaria conosco.', queda:'A lua me escondeu... só por um instante.',
    vitoria:'A noite venceu de novo.', chefe:'Guardião, durma. Eu cuido do resto.'},
  hades:{especialExtra:['O submundo cobra o que é dele.','Almas do Estige, ouçam o rei!'],
    entrada:'Os mortos já abriram caminho. Subam.', queda:'Nem a morte me dispensa do dever...',
    vitoria:'Mais almas para o meu reino. E um templo.', chefe:'Guardião, seu nome já está na minha lista.'},
  zeus:{especialExtra:['O céu inteiro desaba sobre vocês!','Trovão não avisa duas vezes!'],
    entrada:'O Olimpo observa. Não me envergonhem.', queda:'O rei caiu... o céu, não!',
    vitoria:'Como deve ser: o céu acima de tudo.', chefe:'Guardião, ajoelhe-se ou arda.'},
  poseidon:{especialExtra:['O oceano inteiro numa só onda!','Marés, obedeçam ao seu senhor!'],
    entrada:'Sinto o mar mesmo aqui no alto.', queda:'A onda recuou... ela sempre volta maior.',
    vitoria:'A maré venceu. Como sempre.', chefe:'Guardião, você sabe o tamanho do mar?'},
  perseu:{especialExtra:['Olhe para o espelho, não para mim!','A Górgona ensinou: nunca de frente!'],
    entrada:'Escudo polido, olhos baixos. Vamos.', queda:'Tropecei... não olhem para trás!',
    vitoria:'Vencemos sem virar pedra. Ótimo dia.', chefe:'Guardião, já derrotei coisa pior olhando de lado.'},
  hercules:{especialExtra:['Doze trabalhos me fizeram isto!','Segurem o chão, que eu bato!'],
    entrada:'Escadaria? Já carreguei o céu uma vez.', queda:'Até Hércules senta um pouco...',
    vitoria:'Mais um trabalho para a lista!', chefe:'Guardião, você é o trabalho de hoje.'},
  panaceia:{especialExtra:['Nenhuma ferida fica sem resposta!','Bebam da cura, todos vocês!'],
    entrada:'Trouxe remédio para o grupo inteiro.', queda:'A curandeira caiu... cuidem uns dos outros!',
    vitoria:'Todos vivos. Meu trabalho favorito.', chefe:'Guardião, até você tem cura. Pena que não quer.'},
  odin:{especialExtra:['Um olho pelo saber, a lança pelo resto!','Os corvos já contaram seu fim!'],
    entrada:'Vi este caminho em sonho. Subam.', queda:'O Pai de Todos descansa... os filhos lutam.',
    vitoria:'O destino cumpriu o que prometeu.', chefe:'Guardião, seu fim já foi sussurrado.'},
  thor:{especialExtra:['Martelo, tempestade e barulho!','O norte inteiro bate comigo!'],
    entrada:'Trouxe a tempestade. De nada.', queda:'Thor caiu? Que vergonha... levantem-me!',
    vitoria:'Ha! E ainda nem choveu direito!', chefe:'Guardião, prepare-se para apanhar do clima.'},
  freyja:{especialExtra:['Falcões, mostrem o caminho da flecha!','O voo da falcoeira não erra!'],
    entrada:'Meus falcões já viram o topo.', queda:'Uma asa ferida... o bando continua.',
    vitoria:'O céu é nosso outra vez.', chefe:'Guardião, você é lento demais para o céu.'},
  ra:{especialExtra:['A barca do sol atravessa a guerra!','Ardam sob o meio-dia eterno!'],
    entrada:'O sol sobe. Nós, atrás dele.', queda:'O sol se pôs... ele sempre retorna.',
    vitoria:'A luz venceu a noite mais uma vez.', chefe:'Guardião, você encara o sol de frente?'},
  anubis:{especialExtra:['Seu coração será pesado agora!','A balança dos mortos não mente!'],
    entrada:'Os mortos daqui já me conhecem.', queda:'O guardião dos mortos... descansando.',
    vitoria:'Corações leves, caminho aberto.', chefe:'Guardião, seu coração é pesado demais.'},
  isis:{especialExtra:['Asas da vida, cubram meu grupo!','Magia antiga, coração novo!'],
    entrada:'As asas estão abertas. Subam sem medo.', queda:'Minhas asas falharam... protejam-se!',
    vitoria:'A vida venceu. Como eu prometi.', chefe:'Guardião, a vida sempre acha um jeito.'},
};
/* Guardiões e colossos: fala de entrada e de fase (legenda; grito gravado/procedural continua). */
const A3_FALAS_CHEFE = {
  quimera:{entrada:'Três bocas, um só recado: voltem!', fase2:'As três cabeças acordaram!', fase3:'Nem as cinzas de vocês vão subir!'},
  ciclope:{entrada:'Um olho basta para esmagar vocês!', fase2:'A pedra canta quando eu bato!', fase3:'Vou derrubar a montanha inteira!'},
  gorgona:{entrada:'Olhem para mim, heróis... só um instante.', fase2:'A pedra já mora nos seus pés!', fase3:'Virem estátuas do meu jardim!'},
  automato:{entrada:'BRONZE NÃO CANSA. BRONZE NÃO RECUA.', fase2:'DESCARGA LIBERADA. ALVOS MARCADOS.', fase3:'ÚLTIMO CICLO. DESTRUIR TUDO.'},
  hidra:{entrada:'Corte uma cabeça, ganhe duas!', fase2:'Sete bocas, sete sentenças!', fase3:'O veneno já está no ar!'},
  minotauro:{entrada:'O labirinto termina em mim!', fase2:'O chão treme comigo!', fase3:'Ninguém passa pelo touro!'},
  hiperion:{entrada:'A luz antiga não se apaga, mortais!', fase2:'O sol cobra o seu tributo!', fase3:'Ardam na coroa do mundo!'},
  cronos:{entrada:'Cada passo de vocês já envelheceu.', fase2:'O tempo devora quem hesita!', fase3:'Eu apago até a memória de vocês!'},
  tifao:{entrada:'Sou o pai de todos os monstros!', fase2:'A caldeira ferve com a minha ira!', fase3:'Queimem, filhos do Olimpo!'},
  kraken:{entrada:'O abismo subiu para buscar vocês!', fase2:'A maré viva arrasta tudo!', fase3:'Afoguem-se no alto da montanha!'},
  encelado:{entrada:'A montanha dorme sobre o meu peito!', fase2:'Lava viva, coração de fogo!', fase3:'O Etna inteiro ruge comigo!'},
  equidna:{entrada:'Meus filhos já cercaram vocês, queridos.', fase2:'O veneno da mãe é carinho!', fase3:'Ninguém sai do meu ninho!'},
  hecatonquiro:{entrada:'Cem braços, cem sentenças!', fase2:'A tempestade tem as minhas mãos!', fase3:'Segurem isto, se puderem!'},
};
/* Legenda de fala com trava própria (não empilha no AUTO ×2) e prioridade do chefe.
   Sem áudio novo: quando a gravação existir, ligar aqui via SOM.falar(cid, {evento}) — ver README. */
/* evento da legenda → momento gravado em js/data/vozes/<id>.js */
const A3_FALA_VOZ = {entrada:'entra', vitoria:'vence', chefe:'chefe', queda:'queda', fase2:'fase', fase3:'fase3'};
const A3_FALA_TRAVA = {ultima:0, contadores:{}};
function a3FalaTexto(cid, evento){
  const F = A3_FALAS[cid]; if (!F || !F[evento]) return null;
  const lista = Array.isArray(F[evento]) ? F[evento] : [F[evento]];
  const chave = cid + ':' + evento, n = A3_FALA_TRAVA.contadores[chave] || 0;
  A3_FALA_TRAVA.contadores[chave] = n + 1;
  return lista[n % lista.length];
}
function a3Fala(J, H, evento, o = {}){
  if (!J || !H || typeof a3dAviso !== 'function') return false;
  const ms = performance.now();
  if (!o.prioridade && ms - A3_FALA_TRAVA.ultima < 2500) return false;
  A3_FALA_TRAVA.ultima = ms;
  if (typeof a3Voz === 'function' && A3_FALA_VOZ[evento]) a3Voz(H.k, A3_FALA_VOZ[evento]);   /* v1.54: a mesma frase, agora gravada em português */
  if (typeof cfg === 'function' && cfg('legendas', true) === false) return false;
  const txt = a3FalaTexto(H.k, evento); if (!txt) return false;
  const nome = typeof a3dNome === 'function' ? a3dNome(H) : H.k;
  a3dAviso(`<small>${nome}</small>“${txt}”`, o.ms || 1800, o.cls || 'hab');
  return true;
}
function a3FalaChefe(tipo, evento){
  const F = A3_FALAS_CHEFE[tipo]; if (!F || !F[evento]) return null;
  if (typeof a3Voz === 'function' && A3_FALA_VOZ[evento]) a3Voz(tipo, A3_FALA_VOZ[evento]);
  return F[evento];
}
