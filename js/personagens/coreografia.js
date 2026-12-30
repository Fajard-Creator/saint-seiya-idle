/* =========================================================
   COREOGRAFIA (v1.50) — os golpes desenhados herói a herói.
   Cada golpe tem poses-chave num relógio próprio: 0 = começo, 1 = CONTATO, 2 = fim. Assim a lâmina chega no corpo do
   inimigo no instante do acerto, qualquer que seja a duração do kit.
   · q  poses do corpo: [instante, {osso:[x,y,z]…, y:altura do quadril}, ritmo]. Osso que falta numa chave = parado (0).
   · L  para onde a lâmina aponta (frente = +z, esquerda do herói = +x): o punho resolve sozinho, com mola própria.
        É isso que deixa o arco do corte igual em heróis cuja arma nasceu em ângulos diferentes.
   · ritmo: s suave, a acelera (o golpe que cai), d desacelera, r recuo lento e seco.
   Convenção dos ossos: hades-anim.js e POSE_ARMA (herois3d.js).
   ========================================================= */
const CO_NOME = {r:'raiz', c:'coluna', p:'peito', k:'cabeca', bd:'bracoD', ad:'antebracoD', md:'maoD', be:'bracoE', ae:'antebracoE', me:'maoE', cd:'coxaD', pd:'canelaD', fd:'peD', ce:'coxaE', pe:'canelaE', fe:'peE', w:'asa', m:'manto'};
const CO_RITMO = {s:t => t * t * (3 - 2 * t), a:t => t * t * (1.6 * t - .6 + (1 - t) * .6), d:t => 1 - (1 - t) ** 3, r:t => 1 - (1 - t) ** 2, l:t => t};
/* bases: perna que avança e perna que empurra */
const CO_PE = {
  arma:{ce:[-.48], pe:[.62], cd:[.34, 0, -.08], pd:[.42], y:-.10},                        /* peso atrás, pé esquerdo à frente */
  fundo:{ce:[-.72], pe:[.98], cd:[.30, 0, -.10], pd:[.86], y:-.26},                       /* agachado, pronto para saltar */
  passoD:{cd:[-.86], pd:[.70], ce:[.58, 0, .06], pe:[.18], fe:[.35], y:-.17},             /* passo largo com a direita */
  passoE:{ce:[-.86], pe:[.70], cd:[.58, 0, -.06], pd:[.18], fd:[.35], y:-.17},            /* passo largo com a esquerda */
  ar:{ce:[-.95], pe:[1.35], cd:[-.25], pd:[1.05], y:0},                                   /* no salto, joelhos recolhidos */
  cravado:{cd:[-1.02], pd:[1.12], ce:[.42], pe:[1.0], fe:[.5], y:-.36},                   /* aterrissou num joelho */
};
const coP = (base, o) => Object.assign({}, CO_PE[base] || {}, o);
const COREO = {
  /* Kallias — o sol sobe, cruza o céu e cai: corte rasante para o alto, revés largo, salto com a espada nas duas mãos */
  kallias:{
    golpes:[
      {q:[[0, {}], [.56, coP('fundo', {r:[0, -.50, 0], c:[.34, -.42, 0], k:[-.30, .72, 0], bd:[.42, 0, -.62], ad:[-.30], be:[-.70, 0, .10], ae:[-1.0]}), 'd'], [.98, coP('passoD', {r:[0, .22, 0], c:[.05, .20, 0], k:[0, -.25, 0], bd:[-1.35, 0, -.05], ad:[-.12], be:[.35, 0, .55], ae:[-.5]}), 'a'], [1.22, coP('passoD', {r:[0, .50, 0], c:[-.16, .42, 0], k:[.05, -.45, 0], bd:[-2.35, 0, .50], ad:[-.15], be:[.55, 0, .65], ae:[-.4], y:-.08}), 'd'], [1.5, coP('passoD', {r:[0, .46, 0], c:[-.10, .36, 0], k:[0, -.4, 0], bd:[-2.1, 0, .48], ad:[-.25], be:[.4, 0, .5], ae:[-.4], y:-.08})], [2, {}]],
       L:[[0, null], [.56, [-.62, -.42, -.66]], [.80, [-.92, -.36, .16]], [1, [-.10, .06, 1]], [1.22, [.62, .78, .10]], [1.5, [.55, .80, -.15]], [1.9, null]]},
      {q:[[0, {r:[0, .40, 0], c:[0, .30, 0]}], [.55, coP('arma', {r:[0, .55, 0], c:[.12, .62, 0], k:[0, -.80, 0], bd:[-1.35, 0, .85], ad:[-1.05], be:[.25, 0, .15], ae:[-.8]}), 'd'], [.98, coP('passoD', {r:[0, -.20, 0], c:[.12, -.20, 0], k:[0, .30, 0], bd:[-1.50, 0, -.10], ad:[-.10], be:[.10, 0, .85], ae:[-.35]}), 'a'], [1.25, coP('passoD', {r:[0, -.55, 0], c:[.08, -.55, 0], k:[0, .75, 0], bd:[-1.42, 0, -1.25], ad:[-.10], be:[.45, 0, .95], ae:[-.3]}), 'd'], [2, {}]],
       L:[[0, [.55, .8, 0]], [.55, [.94, .28, -.30]], [.82, [.80, .10, .60]], [1, [.02, .02, 1]], [1.25, [-.98, -.05, .15]], [1.5, [-.90, -.20, -.35]], [1.9, null]]},
      {q:[[0, {}], [.30, coP('fundo', {c:[.35, 0, 0], k:[-.35], bd:[.35, 0, -.25], ad:[-.5], be:[.2, 0, .2], ae:[-.7]}), 'd'], [.70, coP('ar', {c:[-.42, 0, 0], p:[-.15], k:[.12], bd:[-2.85, 0, .22], ad:[-.55], be:[-2.65, 0, -.35], ae:[-.55]}), 's'], [1, coP('cravado', {r:[.10, 0, 0], c:[.62, 0, 0], k:[-.42], bd:[-1.05, 0, .20], ad:[-.12], be:[-.95, 0, -.42], ae:[-.30]}), 'a'], [1.35, coP('cravado', {r:[.10, 0, 0], c:[.68, 0, 0], k:[-.48], bd:[-.85, 0, .20], ad:[-.12], be:[-.8, 0, -.42], ae:[-.30]})], [2, {}]],
       L:[[0, null], [.30, [-.35, .30, -.85]], [.70, [0, .35, -.94]], [.86, [0, .97, .25]], [1, [0, -.18, .98]], [1.35, [0, -.42, .90]], [1.9, null]]},
    ],
    hab:{q:[[0, {}], [.45, coP('arma', {c:[.2, -.6, 0], bd:[-.9, 0, -1.0], ad:[-.3], be:[-.6, 0, .4]}), 'd'], [1, coP('arma', {c:[.18, .1, 0], bd:[-1.45, 0, -.9], ad:[-.05], be:[-.2, 0, 1.2]}), 's'], [1.7, coP('arma', {c:[.12, .3, 0], bd:[-1.4, 0, -.6], be:[0, 0, 1.0]})], [2, {}]], L:[[0, null], [.4, [-.95, .1, -.3]], [1, [-1, .05, .1]], [1.7, [-.8, .1, .6]], [2, null]]},
    esp:{q:[[0, {}], [.22, coP('arma', {c:[.10, -.2, 0], k:[-.1], bd:[-1.45, 0, .1], ad:[-.9], be:[-1.2, 0, -.25], ae:[-1.0]}), 's'], [.50, coP('fundo', {r:[0, -.62, 0], c:[.42, -.48, 0], k:[-.42, .85, 0], bd:[.62, 0, -.72], ad:[-.2], be:[-.95, 0, .25], ae:[-.8], y:-.34}), 's'], [.84, coP('fundo', {r:[0, -.74, 0], c:[.46, -.58, 0], k:[-.42, .95, 0], bd:[.72, 0, -.80], ad:[-.2], be:[-1.0, 0, .3], ae:[-.8], y:-.38})], [1, coP('ar', {r:[0, .30, 0], c:[-.25, .30, 0], k:[-.15], bd:[-2.55, 0, .30], ad:[-.05], be:[.5, 0, .8], ae:[-.3]}), 'a'], [1.45, coP('ar', {r:[0, .62, 0], c:[-.32, .45, 0], bd:[-2.8, 0, .55], be:[.55, 0, .9], cd:[-.1], ce:[-.6]}), 'd'], [2, coP('passoD', {c:[.1], bd:[-.4, 0, -.3]})]],
      L:[[0, null], [.22, [0, .98, .2]], [.50, [-.55, -.45, -.70]], [.86, [-.45, -.50, -.74]], [.93, [-.55, -.60, .55]], [1, [0, .55, .83]], [1.2, [.20, .97, -.10]], [1.6, [.30, .85, -.4]], [2, null]]},
  },
  /* Phaedra — três cortes sem descanso: adaga direita rasga para baixo, giro com a esquerda, X que atravessa */
  phaedra:{
    golpes:[
      {q:[[0, {}], [.50, coP('fundo', {r:[0, -.45, 0], c:[.30, -.45, 0], k:[-.30, .7, 0], bd:[-2.1, 0, -.55], ad:[-.9], be:[-.5, 0, .25], ae:[-1.2], y:-.18}), 'd'], [.98, coP('passoD', {r:[0, .35, 0], c:[.42, .35, 0], k:[-.3, -.4, 0], bd:[-1.05, 0, .35], ad:[-.05], be:[.75, 0, .55], ae:[-.35], y:-.24}), 'a'], [1.3, coP('passoD', {r:[0, .5, 0], c:[.48, .5, 0], k:[-.3, -.6, 0], bd:[-.45, 0, .75], ad:[-.2], be:[.95, 0, .6], ae:[-.3], y:-.26}), 'd'], [2, coP('arma', {c:[.2]})]],
       L:[[0, null], [.5, [-.35, .85, -.40]], [1, [.05, -.15, 1]], [1.3, [.70, -.65, .25]], [1.9, null]], L2:[[0, null], [.5, [.3, .1, .95]], [1.3, [.3, -.2, -.9]], [1.9, null]]},
      {q:[[0, {r:[0, .3, 0]}], [.45, coP('arma', {r:[0, .40, 0], c:[.35, .45, 0], bd:[-.5, 0, -.3], ad:[-1.0], be:[-1.2, 0, .95], ae:[-.7], y:-.16}), 'd'], [.98, coP('passoE', {r:[0, -.35, 0], c:[.30, -.35, 0], k:[-.2, .5, 0], bd:[.7, 0, -.7], ad:[-.3], be:[-1.50, 0, .05], ae:[-.05], y:-.22}), 'a'], [1.3, coP('passoE', {r:[0, -.6, 0], c:[.25, -.55, 0], k:[-.2, .85, 0], bd:[.85, 0, -.9], ad:[-.2], be:[-1.4, 0, -.85], ae:[-.15], y:-.2}), 'd'], [2, {}]],
       L2:[[0, null], [.45, [.95, .2, -.25]], [1, [.05, 0, 1]], [1.3, [-.95, .05, .2]], [1.9, null]], L:[[0, null], [.45, [-.3, .1, .95]], [1.3, [-.5, -.1, -.85]], [1.9, null]]},
      {q:[[0, {}], [.46, coP('fundo', {c:[.55, 0, 0], k:[-.55], bd:[-1.35, 0, .95], ad:[-1.1], be:[-1.35, 0, -.95], ae:[-1.1], y:-.30}), 'd'], [.98, coP('passoD', {c:[.35, 0, 0], k:[-.35], bd:[-1.35, 0, -.45], ad:[-.05], be:[-1.35, 0, .45], ae:[-.05], y:-.26}), 'a'], [1.35, coP('passoD', {c:[.55, 0, 0], k:[-.5], bd:[-.35, 0, -1.25], ad:[-.05], be:[-.35, 0, 1.25], ae:[-.05], y:-.32}), 'd'], [2, coP('arma', {c:[.2]})]],
       L:[[0, null], [.46, [.80, .55, .1]], [1, [-.25, -.05, 1]], [1.35, [-.90, -.40, -.1]], [1.9, null]], L2:[[0, null], [.46, [-.80, .55, .1]], [1, [.25, -.05, 1]], [1.35, [.90, -.40, -.1]], [1.9, null]]},
    ],
    esp:{q:[[0, {}], [.30, coP('arma', {c:[.05], bd:[-1.35, 0, .55], ad:[-1.1], be:[-1.35, 0, -.55], ae:[-1.1], k:[.05]}), 's'], [.60, coP('fundo', {c:[.75, 0, 0], k:[-.65], bd:[.75, 0, -.5], ad:[-.1], be:[.75, 0, .5], ae:[-.1], y:-.42}), 's'], [.88, coP('fundo', {c:[.82, 0, 0], k:[-.72], bd:[.90, 0, -.55], ad:[-.1], be:[.90, 0, .55], ae:[-.1], y:-.46})], [1, coP('passoD', {c:[.25, .5, 0], bd:[-1.4, 0, -.9], ad:[0], be:[-1.4, 0, .9], y:-.25}), 'a'], [1.4, coP('cravado', {c:[.35, 0, 0], k:[.1], bd:[.35, 0, -1.0], be:[.35, 0, 1.0]}), 'd'], [2, coP('arma', {})]],
      L:[[0, null], [.3, [.5, .8, .3]], [.6, [-.2, -.2, -.95]], [.9, [-.2, -.2, -.95]], [1, [-.85, 0, .5]], [1.4, [-.75, -.5, -.4]], [2, null]], L2:[[0, null], [.3, [-.5, .8, .3]], [.6, [.2, -.2, -.95]], [.9, [.2, -.2, -.95]], [1, [.85, 0, .5]], [1.4, [.75, -.5, -.4]], [2, null]]},
  },
  /* Theron — cajado: estocada que cospe a lança de gelo, varrida que abre um leque, pancada no chão que ergue os cristais */
  theron:{
    golpes:[
      {q:[[0, {}], [.55, coP('arma', {r:[0, -.35, 0], c:[-.05, -.35, 0], k:[0, .55, 0], bd:[.45, 0, -.25], ad:[-.55], be:[-.35, 0, 0], ae:[-.2]}), 'd'], [.98, coP('passoD', {r:[0, .30, 0], c:[.26, .20, 0], k:[-.15, -.3, 0], bd:[-.85, 0, .05], ad:[.10], be:[.6, 0, .4], y:-.15}), 'a'], [1.4, coP('passoD', {r:[0, .30, 0], c:[.22, .18, 0], k:[-.12, -.3, 0], bd:[-.75, 0, .05], be:[.5, 0, .35], y:-.13})], [2, {}]],
       L:[[0, null], [.55, [-.15, .55, .60]], [1, [.05, .22, .97]], [1.4, [.05, .30, .95]], [2, null]]},
      {q:[[0, {}], [.55, coP('arma', {r:[0, .45, 0], c:[.05, .50, 0], k:[0, -.6, 0], bd:[-.65, 0, .75], ad:[-.5], be:[.2, 0, .25]}), 'd'], [.98, coP('passoE', {r:[0, -.20, 0], c:[.12, -.25, 0], k:[0, .35, 0], bd:[-.80, 0, -.30], ad:[.05], be:[-.3, 0, .5], y:-.12}), 'a'], [1.35, coP('passoE', {r:[0, -.45, 0], c:[.08, -.50, 0], k:[0, .7, 0], bd:[-.65, 0, -.95], be:[-.2, 0, .6], y:-.10}), 'd'], [2, {}]],
       L:[[0, null], [.55, [.80, .60, .05]], [1, [.02, .25, .97]], [1.35, [-.90, .40, .20]], [2, null]]},
      {q:[[0, {}], [.62, {c:[-.28, 0, 0], k:[-.25], bd:[-1.55, 0, .05], ad:[-.1], be:[-1.7, 0, .35], ae:[-.2], ce:[-.12], pe:[.2], cd:[.1], pd:[.1], y:.02}, 's'], [1, coP('arma', {c:[.42, 0, 0], k:[-.3], bd:[-.35, 0, .1], ad:[-.35], be:[-.7, 0, .75], ae:[0], y:-.24}), 'a'], [1.5, coP('arma', {c:[.36, 0, 0], k:[-.25], bd:[-.35, 0, .1], ad:[-.35], be:[-.6, 0, .75], y:-.22})], [2, {}]],
       L:[[0, null], [.62, [0, .99, .10]], [1, [.02, .97, .24]], [1.5, [.02, .97, .24]], [2, null]]},
    ],
    esp:{q:[[0, {}], [.35, {c:[-.22], k:[-.35], bd:[-1.6, 0, -.05], ad:[-.05], be:[-1.6, 0, .75], ae:[.1], y:.03}, 's'], [.85, {c:[-.36], k:[-.45], bd:[-1.95, 0, -.1], ad:[0], be:[-1.95, 0, .85], y:.05}], [1, coP('cravado', {c:[.5, 0, 0], k:[-.35], bd:[-.4, 0, .1], ad:[-.4], be:[-.5, 0, 1.0]}), 'a'], [1.6, coP('cravado', {c:[.42, 0, 0], k:[-.3], bd:[-.4, 0, .1], ad:[-.4], be:[-.4, 0, .95]})], [2, coP('arma', {})]],
      L:[[0, null], [.35, [-.05, .99, .1]], [.85, [-.05, .99, -.05]], [1, [.02, .97, .24]], [1.6, [.02, .97, .24]], [2, null]]},
  },
  /* Leandros — falange: estocada longa por cima do escudo, encontrão de bronze, salto que crava a lança no chão */
  leandros:{
    golpes:[
      {q:[[0, {}], [.56, coP('arma', {r:[0, -.42, 0], c:[.08, -.30, 0], k:[0, .55, 0], bd:[.85, 0, -.15], ad:[-1.15]}), 'd'], [.98, coP('passoD', {r:[0, .42, 0], c:[.30, .22, 0], k:[-.2, -.5, 0], bd:[-1.05, 0, .10], ad:[.25], y:-.22}), 'a'], [1.25, coP('passoD', {r:[0, .45, 0], c:[.32, .25, 0], k:[-.2, -.5, 0], bd:[-1.05, 0, .10], ad:[.25], y:-.24})], [2, {}]],
       L:[[0, null], [.56, [.05, .12, 1]], [1, [0, .02, 1]], [1.25, [0, .02, 1]], [1.9, null]]},
      {q:[[0, {}], [.55, coP('fundo', {r:[0, .55, 0], c:[.22, .25, 0], k:[-.1, -.6, 0], bd:[.5, 0, -.35], ad:[-.6], y:-.22}), 'd'], [.98, coP('passoE', {r:[0, -.62, 0], c:[.22, -.22, 0], k:[-.05, .75, 0], bd:[.95, 0, -.45], ad:[-.4], be:[-.35, 0, 0], y:-.20}), 'a'], [1.35, coP('passoE', {r:[0, -.70, 0], c:[.28, -.25, 0], k:[-.05, .8, 0], bd:[1.0, 0, -.45], ad:[-.4], be:[-.3, 0, 0], y:-.22})], [2, {}]],
       L:[[0, null], [.55, [-.15, .55, .80]], [1, [-.35, .30, -.85]], [1.35, [-.35, .30, -.85]], [1.9, null]]},
      {q:[[0, {}], [.28, coP('fundo', {c:[.3, 0, 0], k:[-.3], bd:[.2, 0, -.2], ad:[-.4]}), 'd'], [.70, coP('ar', {r:[0, -.25, 0], c:[-.38, -.15, 0], k:[.15, .3, 0], bd:[-2.75, 0, -.12], ad:[-.55]}), 's'], [1, coP('cravado', {c:[.62, .1, 0], k:[-.42], bd:[-1.0, 0, .18], ad:[-.2]}), 'a'], [1.45, coP('cravado', {c:[.66, .1, 0], k:[-.45], bd:[-.9, 0, .18], ad:[-.2]})], [2, {}]],
       L:[[0, null], [.28, [0, .3, .95]], [.70, [0, -.30, .95]], [1, [0, -.93, .36]], [1.45, [0, -.93, .36]], [1.9, null]]},
    ],
    hab:{q:[[0, {}], [.55, coP('fundo', {r:[0, .35, 0], c:[-.12, .2, 0], k:[0, -.4, 0], bd:[-.3, 0, -.5], ad:[-.6], be:[-.35, 0, 0]}), 's'], [1, coP('passoE', {r:[0, -.45, 0], c:[.42, -.15, 0], k:[-.3, .5, 0], bd:[.8, 0, -.5], ad:[-.3], be:[-.25, 0, 0], y:-.26}), 'a'], [1.6, coP('passoE', {r:[0, -.42, 0], c:[.38, -.12, 0], k:[-.3, .45, 0], bd:[.75, 0, -.5], ad:[-.3], y:-.24})], [2, {}]], L:[[0, null], [.55, [-.3, .8, .5]], [1, [-.4, .5, -.7]], [1.6, [-.4, .5, -.7]], [2, null]]},
    esp:{q:[[0, {}], [.32, {c:[-.18], k:[-.25], bd:[-2.7, 0, -.35], ad:[-.1], ce:[-.1], pe:[.15], y:.02}, 's'], [.60, coP('fundo', {c:[.42, 0, 0], k:[-.4], bd:[-1.6, 0, -.5], ad:[-1.0], y:-.34}), 's'], [.82, coP('ar', {c:[-.40, 0, 0], k:[.1], bd:[-2.9, 0, -.1], ad:[-.4]}), 'd'], [1, coP('cravado', {c:[.72, 0, 0], k:[-.5], bd:[-1.0, 0, .2], ad:[-.1], y:-.42}), 'a'], [1.6, coP('cravado', {c:[.70, 0, 0], k:[-.4], bd:[-.95, 0, .2], ad:[-.1], y:-.40})], [2, coP('arma', {})]],
      L:[[0, null], [.32, [-.1, .97, .2]], [.6, [0, .3, .95]], [.82, [0, -.2, .97]], [1, [0, -.95, .3]], [1.6, [0, -.95, .3]], [2, null]]},
  },
  /* Hades — o ceifador: lâmina larga da direita para a esquerda, giro baixo de costas, queda com a espada nas duas mãos */
  hades:{
    golpes:[
      {q:[[0, {}], [.58, coP('arma', {r:[0, -.55, 0], c:[.10, -.62, 0], k:[-.05, .95, 0], bd:[-1.35, 0, -1.35], ad:[-.35], be:[-.75, 0, .30], ae:[-.7], w:[.5]}), 'd'], [.98, coP('passoD', {r:[0, .20, 0], c:[.20, .22, 0], k:[-.05, -.3, 0], bd:[-1.50, 0, -.05], ad:[-.05], be:[.45, 0, .5], w:[-.2]}), 'a'], [1.28, coP('passoD', {r:[0, .55, 0], c:[.22, .62, 0], k:[-.05, -.8, 0], bd:[-1.35, 0, .95], ad:[-.25], be:[.65, 0, .6], w:[-.3]}), 'd'], [2, {}]],
       L:[[0, null], [.58, [-.72, .30, -.62]], [.80, [-.98, .10, .15]], [1, [-.08, .02, 1]], [1.28, [.94, -.08, .30]], [1.55, [.80, -.10, -.55]], [1.9, null]]},
      {q:[[0, {r:[0, .3, 0]}], [.35, coP('fundo', {r:[0, .35, 0], c:[.30, .55, 0], k:[-.1, -.5, 0], bd:[-.95, 0, .95], ad:[-.8], be:[.3, 0, .4], w:[.6]}), 'd'], [1, coP('passoE', {r:[0, 0, .10], c:[.32, -.25, 0], k:[-.2, .3, 0], bd:[-1.05, 0, -.70], ad:[0], be:[-.2, 0, 1.0], y:-.28, w:[-.5]}), 's'], [1.3, coP('passoE', {c:[.28, -.55, 0], k:[-.2, .6, 0], bd:[-.95, 0, -1.25], be:[-.1, 0, 1.1], y:-.24, w:[-.4]}), 'd'], [2, {}]],
       L:[[0, [.9, -.1, -.3]], [.35, [.95, -.15, -.30]], [.75, [-.95, -.15, .25]], [1, [-.60, -.12, .80]], [1.3, [-.98, -.05, -.2]], [1.9, null]]},
      {q:[[0, {}], [.30, coP('fundo', {c:[.40, 0, 0], k:[-.4], bd:[.4, 0, -.3], ad:[-.3], be:[.3, 0, .3], w:[-.3]}), 'd'], [.72, coP('ar', {c:[-.45, 0, 0], p:[-.18], k:[.18], bd:[-2.95, 0, .18], ad:[-.45], be:[-2.75, 0, -.30], ae:[-.45], w:[.9]}), 's'], [1, coP('cravado', {c:[.66, 0, 0], k:[-.45], bd:[-1.0, 0, .22], ad:[-.1], be:[-.9, 0, -.45], ae:[-.25], w:[-.6]}), 'a'], [1.45, coP('cravado', {c:[.72, 0, 0], k:[-.5], bd:[-.8, 0, .22], ad:[-.1], be:[-.75, 0, -.45], ae:[-.25], w:[-.4]})], [2, {}]],
       L:[[0, null], [.30, [-.3, -.3, -.9]], [.72, [0, .25, -.97]], [.87, [0, .98, .15]], [1, [0, -.30, .95]], [1.45, [0, -.55, .83]], [1.9, null]]},
    ],
    esp:{q:[[0, {}], [.28, {c:[.14], k:[.25], bd:[-.75, 0, -.55], ad:[-.4], be:[-.75, 0, .55], ae:[-.4], w:[.4], y:-.04}, 's'], [.62, {c:[-.34], k:[-.4], bd:[-2.95, 0, .12], ad:[-.25], be:[-2.8, 0, -.25], ae:[-.25], w:[1.3], ce:[-.25], pe:[.5], cd:[.05], pd:[.35]}, 's'], [.88, {c:[-.42], k:[-.42], bd:[-3.05, 0, .12], ad:[-.2], be:[-2.9, 0, -.25], ae:[-.2], w:[1.5], ce:[-.35], pe:[.7], cd:[.05], pd:[.45]}], [1, coP('cravado', {c:[.75, 0, 0], k:[-.5], bd:[-1.0, 0, .22], ad:[-.1], be:[-.9, 0, -.45], ae:[-.2], w:[-.8], y:-.42}), 'a'], [1.6, coP('cravado', {c:[.68, 0, 0], k:[-.3], bd:[-.9, 0, .22], ad:[-.1], be:[-.8, 0, -.45], ae:[-.2], w:[.3], y:-.40})], [2, coP('arma', {})]],
      L:[[0, null], [.28, [-.4, -.7, .4]], [.62, [0, .97, -.2]], [.88, [0, .90, -.42]], [1, [0, -.80, .60]], [1.6, [0, -.85, .52]], [2, null]]},
  },
  /* Zeus — a mão esquerda arremessa o raio, o cetro varre, e no terceiro o braço baixa e o céu cai junto */
  zeus:{
    golpes:[
      {q:[[0, {}], [.58, coP('arma', {r:[0, .42, 0], c:[-.12, .52, 0], k:[0, -.8, 0], be:[-1.55, 0, 1.25], ae:[-1.35], bd:[-.55, 0, .15], ad:[-.3], cd:[-.30], pd:[.45], ce:[.35], pe:[.35]}), 'd'], [.98, coP('passoE', {r:[0, -.35, 0], c:[.22, -.35, 0], k:[-.1, .6, 0], be:[-1.62, 0, -.05], ae:[0], bd:[.45, 0, -.25], ad:[-.2], y:-.13}), 'a'], [1.4, coP('passoE', {r:[0, -.38, 0], c:[.20, -.35, 0], k:[-.1, .6, 0], be:[-1.5, 0, -.10], bd:[.4, 0, -.25], y:-.12})], [2, {}]],
       L:[[0, null], [.58, [-.10, .96, .25]], [1, [-.30, .92, -.20]], [2, null]]},
      {q:[[0, {}], [.55, coP('arma', {r:[0, .40, 0], c:[.05, .45, 0], k:[0, -.6, 0], bd:[-1.05, 0, .85], ad:[-.7], be:[.2, 0, .35]}), 'd'], [.98, coP('passoD', {r:[0, -.15, 0], c:[.10, -.20, 0], k:[0, .3, 0], bd:[-1.35, 0, -.15], ad:[0], be:[.3, 0, .8], y:-.12}), 'a'], [1.35, coP('passoD', {r:[0, -.45, 0], c:[.05, -.50, 0], k:[0, .7, 0], bd:[-1.25, 0, -1.05], be:[.4, 0, .9], y:-.10}), 'd'], [2, {}]],
       L:[[0, null], [.55, [.85, .50, .10]], [1, [.02, .22, .97]], [1.35, [-.92, .35, .15]], [2, null]]},
      {q:[[0, {}], [.62, {c:[-.32, 0, 0], k:[-.4], bd:[-2.75, 0, .05], ad:[-.1], be:[-2.3, 0, .75], ae:[-.2], ce:[-.35], pe:[.6], cd:[.12], pd:[.15], y:.04}, 's'], [1, coP('passoE', {c:[.40, 0, 0], k:[-.25], bd:[-1.25, 0, .05], ad:[-.05], be:[.35, 0, .85], ae:[-.2], y:-.18}), 'a'], [1.5, coP('passoE', {c:[.34, 0, 0], k:[-.2], bd:[-1.15, 0, .05], be:[.35, 0, .85], y:-.16})], [2, {}]],
       L:[[0, null], [.62, [0, .99, -.10]], [1, [.02, .15, .98]], [1.5, [.02, .15, .98]], [2, null]]},
    ],
    esp:{q:[[0, {}], [.30, {c:[-.15], k:[-.45], bd:[-1.4, 0, -.4], ad:[-.4], be:[-1.4, 0, .5], ae:[-.4], y:0}, 's'], [.62, {c:[-.36], k:[-.5], bd:[-3.0, 0, -.05], ad:[0], be:[-2.4, 0, 1.0], ae:[0], ce:[-.2], pe:[.3], y:.05}, 's'], [.90, {c:[-.42], k:[-.55], bd:[-3.05, 0, -.05], ad:[0], be:[-2.5, 0, 1.1], ae:[0], ce:[-.25], pe:[.35], y:.06}], [1, coP('passoE', {c:[.42, 0, 0], k:[-.2], bd:[-1.35, 0, .05], ad:[0], be:[-.6, 0, 1.2], y:-.20}), 'a'], [1.7, coP('passoE', {c:[.30, 0, 0], k:[-.15], bd:[-1.3, 0, .05], be:[-.5, 0, 1.1], y:-.16})], [2, coP('arma', {})]],
      L:[[0, null], [.3, [-.1, .97, .15]], [.62, [0, 1, 0]], [.9, [0, 1, -.05]], [1, [0, .2, .98]], [1.7, [0, .25, .97]], [2, null]]},
  },
  /* Poseidon — estocada de caça, varrida de maré com o tridente inteiro, giro sobre a cabeça que desaba com a água */
  poseidon:{
    golpes:[
      {q:[[0, {}], [.55, coP('arma', {r:[0, -.50, 0], c:[.05, -.35, 0], k:[0, .7, 0], bd:[.75, 0, -.25], ad:[-1.25], be:[-1.05, 0, -.30], ae:[-.45]}), 'd'], [.98, coP('passoD', {r:[0, .45, 0], c:[.30, .25, 0], k:[-.2, -.55, 0], bd:[-1.25, 0, .12], ad:[.05], be:[.25, 0, .35], ae:[-.6], y:-.24}), 'a'], [1.3, coP('passoD', {r:[0, .45, 0], c:[.32, .28, 0], k:[-.2, -.55, 0], bd:[-1.22, 0, .12], be:[.35, 0, .4], ae:[-.5], y:-.25})], [2, {}]],
       L:[[0, null], [.55, [.05, .10, 1]], [1, [0, .02, 1]], [1.3, [0, .02, 1]], [1.9, null]]},
      {q:[[0, {}], [.50, coP('arma', {r:[0, .55, 0], c:[.10, .60, 0], k:[0, -.9, 0], bd:[-1.15, 0, .95], ad:[-.75], be:[.15, 0, .75], ae:[-.7]}), 'd'], [.98, coP('passoD', {r:[0, -.25, 0], c:[.20, -.20, 0], k:[0, .35, 0], bd:[-1.35, 0, -.35], ad:[0], be:[-.35, 0, .9], y:-.22}), 'a'], [1.28, coP('passoD', {r:[0, -.60, 0], c:[.15, -.60, 0], k:[0, .9, 0], bd:[-1.25, 0, -1.25], be:[-.15, 0, 1.05], y:-.18}), 'd'], [2, {}]],
       L:[[0, null], [.50, [.92, .30, -.25]], [.80, [.75, .05, .65]], [1, [-.02, -.05, 1]], [1.28, [-.98, .05, .15]], [1.55, [-.75, .25, -.60]], [1.9, null]]},
      {q:[[0, {}], [.25, coP('arma', {c:[-.10, -.2, 0], k:[-.2], bd:[-2.45, 0, -.15], ad:[-.45], be:[-2.2, 0, .1], ae:[-.6]}), 'd'], [.72, coP('ar', {c:[-.32, 0, 0], k:[.05], bd:[-2.85, 0, .10], ad:[-.35], be:[-2.65, 0, -.25], ae:[-.5]}), 's'], [1, coP('cravado', {c:[.60, 0, 0], k:[-.42], bd:[-1.15, 0, .22], ad:[-.05], be:[-1.05, 0, -.45], ae:[-.2]}), 'a'], [1.4, coP('cravado', {c:[.64, 0, 0], k:[-.45], bd:[-1.0, 0, .22], be:[-.9, 0, -.45], ae:[-.2]})], [2, {}]],
       L:[[0, null], [.15, [-.85, .5, 0]], [.28, [0, .35, .93]], [.41, [.93, .35, 0]], [.54, [0, .40, -.92]], [.68, [-.55, .55, -.62]], [.84, [0, .98, .20]], [1, [0, -.28, .96]], [1.4, [0, -.45, .89]], [1.9, null]]},
    ],
    esp:{q:[[0, {}], [.30, coP('arma', {c:[.05], k:[-.1], bd:[-.9, 0, -.6], ad:[-.4], be:[-.9, 0, .7], ae:[-.4]}), 's'], [.65, {c:[-.34], k:[-.45], bd:[-2.9, 0, -.05], ad:[-.05], be:[-2.3, 0, .9], ae:[-.1], ce:[-.25], pe:[.4], y:.05}, 's'], [.88, {c:[-.42], k:[-.5], bd:[-3.0, 0, -.05], ad:[0], be:[-2.4, 0, 1.0], ce:[-.3], pe:[.45], y:.06}], [1, coP('passoD', {c:[.48, 0, 0], k:[-.3], bd:[-1.35, 0, .1], ad:[0], be:[.4, 0, .9], y:-.28}), 'a'], [1.7, coP('passoD', {c:[.36, 0, 0], k:[-.25], bd:[-1.3, 0, .1], be:[.35, 0, .85], y:-.24})], [2, coP('arma', {})]],
      L:[[0, null], [.3, [-.2, .95, .2]], [.65, [0, 1, 0]], [.88, [0, 1, -.1]], [1, [0, .02, 1]], [1.7, [0, .05, 1]], [2, null]]},
  },
};
/* ---------- os outros heróis: gestos soltos, combinados por arma e classe ----------
   Um herói usa os seus; trocar de mão é espelhar. Os do protagonista vêm da classe (COREO_CLASSE). */
const CO_GESTO = {
  descida:{q:[[0, {}], [.52, coP('arma', {r:[0, -.35, 0], c:[.10, -.35, 0], k:[0, .55, 0], bd:[-1.9, 0, -.85], ad:[-.9], be:[-.6, 0, .2], ae:[-.9]}), 'd'], [.98, coP('passoD', {r:[0, .25, 0], c:[.30, .30, 0], k:[-.15, -.4, 0], bd:[-1.15, 0, .20], ad:[-.05], be:[.4, 0, .5]}), 'a'], [1.3, coP('passoD', {r:[0, .4, 0], c:[.36, .5, 0], k:[-.15, -.6, 0], bd:[-.55, 0, .75], ad:[-.1], be:[.5, 0, .6]}), 'd'], [2, {}]], L:[[0, null], [.52, [-.45, .82, -.35]], [1, [.02, .05, 1]], [1.3, [.72, -.62, .25]], [1.9, null]]},
  estocada:{q:[[0, {}], [.50, coP('arma', {r:[0, -.4, 0], c:[.05, -.3, 0], k:[0, .5, 0], bd:[.7, 0, -.2], ad:[-1.2], be:[-1.1, 0, 0], ae:[-.5]}), 'd'], [.98, coP('passoD', {r:[0, .4, 0], c:[.26, .2, 0], k:[-.15, -.5, 0], bd:[-1.35, 0, .1], ad:[.05], be:[.3, 0, .6], y:-.22}), 'a'], [1.3, coP('passoD', {r:[0, .4, 0], c:[.26, .2, 0], k:[-.15, -.5, 0], bd:[-1.35, 0, .1], be:[.3, 0, .6], y:-.22})], [2, {}]], L:[[0, null], [.5, [.05, .1, 1]], [1, [0, .02, 1]], [1.3, [0, .02, 1]], [1.9, null]]},
  /* salta alto e cai de ponta */
  mergulho:{q:[[0, {}], [.28, coP('fundo', {c:[.35, 0, 0], k:[-.35], bd:[-.4, 0, -.3], ad:[-.8]}), 'd'], [.72, coP('ar', {r:[.25, 0, 0], c:[.10, 0, 0], k:[-.2], bd:[-2.6, 0, .25], ad:[-1.1], be:[-2.4, 0, -.3], ae:[-1.1]}), 's'], [1, coP('cravado', {c:[.55, 0, 0], k:[-.3], bd:[-1.25, 0, .25], ad:[-.2], be:[-1.15, 0, -.4], ae:[-.3]}), 'a'], [1.45, coP('cravado', {c:[.5, 0, 0], k:[-.25], bd:[-1.15, 0, .25], ad:[-.2], be:[.4, 0, .8]})], [2, {}]], L:[[0, null], [.28, [-.2, .5, .8]], [.72, [0, -.75, .65]], [1, [0, -.90, .42]], [1.45, [0, -.90, .42]], [1.9, null]]},
  /* a clava nas costas desaba do ombro */
  ombro:{q:[[0, {}], [.58, coP('arma', {r:[0, -.45, 0], c:[-.10, -.50, 0], k:[0, .75, 0], bd:[-2.5, 0, -.65], ad:[-1.1], be:[-.9, 0, .2], ae:[-.8]}), 'd'], [1, coP('passoD', {r:[0, .3, 0], c:[.45, .30, 0], k:[-.25, -.4, 0], bd:[-1.05, 0, .25], ad:[-.05], be:[.4, 0, .5], y:-.24}), 'a'], [1.35, coP('passoD', {r:[0, .4, 0], c:[.55, .45, 0], k:[-.3, -.5, 0], bd:[-.55, 0, .55], be:[.5, 0, .6], y:-.28}), 'd'], [2, {}]], L:[[0, null], [.58, [-.35, .55, -.75]], [.82, [-.55, .75, .35]], [1, [.02, -.10, 1]], [1.35, [.45, -.85, .30]], [1.9, null]]},
  /* gancho pesado, de baixo para cima */
  gancho:{q:[[0, {}], [.55, coP('fundo', {r:[0, -.40, 0], c:[.40, -.35, 0], k:[-.35, .6, 0], bd:[.55, 0, -.35], ad:[-.15], be:[-.5, 0, .1], ae:[-.8]}), 'd'], [1, coP('passoD', {r:[0, .20, 0], c:[-.10, .20, 0], k:[0, -.25, 0], bd:[-1.55, 0, .05], ad:[-.45], be:[.3, 0, .4], y:-.08}), 'a'], [1.35, coP('passoD', {r:[0, .3, 0], c:[-.28, .25, 0], bd:[-2.4, 0, .1], ad:[-.4], be:[.45, 0, .5], y:.02}), 'd'], [2, {}]], L:[[0, null], [.55, [-.10, -.60, -.80]], [.80, [-.05, -.85, .55]], [1, [0, .15, 1]], [1.35, [.05, .98, -.15]], [1.9, null]]},
  /* gira a haste na frente do corpo como um moinho */
  moinho:{q:[[0, {}], [.40, coP('arma', {c:[.05, -.2, 0], bd:[-1.35, 0, -.25], ad:[-.55], be:[-1.2, 0, .15], ae:[-.6]}), 'd'], [1, coP('passoD', {c:[.15, .2, 0], bd:[-1.45, 0, 0], ad:[-.15], be:[-1.15, 0, -.1], ae:[-.4]}), 's'], [1.35, coP('passoD', {c:[.10, .3, 0], bd:[-1.35, 0, .2], ad:[-.2], be:[-.9, 0, 0]})], [2, {}]], L:[[0, null], [.20, [-.85, .5, .15]], [.35, [0, 1, .15]], [.50, [.95, .1, .25]], [.65, [0, -.95, .3]], [.80, [-.95, .05, .3]], [.92, [-.3, .85, .5]], [1, [.05, .25, .97]], [1.35, [.7, -.55, .45]], [1.9, null]]},
  /* varrida de corpo inteiro com a haste estendida (o corpo gira pelo kit) */
  roda:{q:[[0, {}], [.32, coP('fundo', {r:[0, .3, 0], c:[.22, .35, 0], bd:[-1.2, 0, -.5], ad:[-.3], be:[-.8, 0, .5], y:-.2}), 'd'], [1, coP('passoE', {c:[.18, -.1, 0], bd:[-1.45, 0, -.6], ad:[0], be:[-.6, 0, .9], y:-.2}), 's'], [1.35, coP('passoE', {c:[.1, -.3, 0], bd:[-1.35, 0, -1.0], be:[-.3, 0, 1.1], y:-.16}), 'd'], [2, {}]], L:[[0, null], [.32, [-.95, .1, .1]], [1, [-.35, .02, .94]], [1.35, [-.98, .1, .1]], [1.9, null]]},
  /* execução: ergue devagar e deixa o peso cair, sem salto */
  execucao:{q:[[0, {}], [.66, {c:[-.36, 0, 0], k:[-.15], bd:[-2.95, 0, .15], ad:[-.4], be:[-2.75, 0, -.25], ae:[-.45], ce:[-.30], pe:[.35], cd:[.25], pd:[.1], y:.02}, 's'], [1, coP('passoD', {c:[.58, 0, 0], k:[-.4], bd:[-1.0, 0, .2], ad:[-.05], be:[-.9, 0, -.42], ae:[-.2], y:-.28}), 'a'], [1.5, coP('passoD', {c:[.64, 0, 0], k:[-.45], bd:[-.85, 0, .2], ad:[-.05], be:[-.75, 0, -.42], ae:[-.2], y:-.30})], [2, {}]], L:[[0, null], [.66, [0, .55, -.84]], [.86, [0, .98, .2]], [1, [0, -.12, .99]], [1.5, [0, -.35, .93]], [1.9, null]]},
  /* encontrão de escudo com dois passos */
  investida:{q:[[0, {}], [.45, coP('fundo', {r:[0, .5, 0], c:[.38, .2, 0], k:[-.3, -.5, 0], bd:[.3, 0, -.3], ad:[-.6], y:-.26}), 'd'], [.75, coP('passoD', {r:[0, .1, 0], c:[.45, 0, 0], k:[-.4], bd:[.4, 0, -.4], ad:[-.5], y:-.24}), 's'], [1, coP('passoE', {r:[0, -.60, 0], c:[.42, -.2, 0], k:[-.3, .6, 0], bd:[.7, 0, -.5], ad:[-.4], be:[-.3, 0, 0], y:-.28}), 'a'], [1.45, coP('passoE', {r:[0, -.62, 0], c:[.46, -.2, 0], k:[-.3, .6, 0], bd:[.7, 0, -.5], ad:[-.4], be:[-.25, 0, 0], y:-.30})], [2, {}]], L:[[0, null], [.45, [-.2, .7, .5]], [1, [-.4, .5, -.7]], [1.45, [-.4, .5, -.7]], [1.9, null]]},
  /* magia: palma que empurra, braço que puxa de volta, mãos que esmagam, giro que lança, semeadura, prece */
  palma:{q:[[0, {}], [.55, coP('arma', {r:[0, -.4, 0], c:[-.05, -.35, 0], k:[0, .55, 0], bd:[-.2, 0, -.35], ad:[-1.7], be:[-.5, 0, .1]}), 'd'], [1, coP('passoD', {r:[0, .35, 0], c:[.22, .25, 0], k:[-.1, -.45, 0], bd:[-1.5, 0, .05], ad:[0], md:[-.6], be:[.1, 0, .3]}), 'a'], [1.45, coP('passoD', {r:[0, .35, 0], c:[.2, .25, 0], k:[-.1, -.45, 0], bd:[-1.45, 0, .05], md:[-.5], be:[.1, 0, .3]})], [2, {}]]},
  arranca:{q:[[0, {}], [.50, coP('passoD', {r:[0, .3, 0], c:[.25, .3, 0], bd:[-1.55, 0, .25], ad:[0], be:[-.4, 0, .2], y:-.1}), 'd'], [1, coP('arma', {r:[0, -.45, 0], c:[-.22, -.5, 0], k:[0, .75, 0], bd:[-.65, 0, -1.0], ad:[-1.6], be:[-.9, 0, .1], ae:[-.4], y:-.16}), 'a'], [1.45, coP('arma', {r:[0, -.45, 0], c:[-.24, -.5, 0], k:[0, .75, 0], bd:[-.5, 0, -1.1], ad:[-1.5], be:[-.8, 0, .1], y:-.16})], [2, {}]]},
  esmaga:{q:[[0, {}], [.60, {c:[-.28, 0, 0], k:[-.2], bd:[-2.5, 0, -.65], ad:[-.25], be:[-1.9, 0, .7], ae:[-.2], ce:[-.2], pe:[.3], y:.05}, 's'], [1, coP('arma', {c:[.45, 0, 0], k:[-.3], bd:[-1.05, 0, .25], ad:[-.2], be:[-.9, 0, -.15], ae:[-.2], y:-.24}), 'a'], [1.5, coP('arma', {c:[.42, 0, 0], k:[-.25], bd:[-.95, 0, .25], ad:[-.2], be:[-.8, 0, -.1], y:-.22})], [2, {}]]},
  leque:{q:[[0, {}], [.45, coP('arma', {r:[0, .4, 0], c:[.08, .45, 0], k:[0, -.6, 0], bd:[-1.0, 0, .95], ad:[-.9], be:[-.7, 0, .1]}), 'd'], [1, coP('passoE', {r:[0, -.3, 0], c:[.05, -.35, 0], k:[0, .5, 0], bd:[-1.4, 0, -.85], ad:[0], be:[-.6, 0, .35], y:-.12}), 'a'], [1.4, coP('passoE', {r:[0, -.45, 0], c:[0, -.5, 0], k:[0, .7, 0], bd:[-1.3, 0, -1.25], be:[-.5, 0, .4], y:-.10}), 'd'], [2, {}]]},
  semeia:{q:[[0, {}], [.55, coP('arma', {r:[0, .4, 0], c:[-.10, .5, 0], k:[0, -.7, 0], be:[.6, 0, 1.1], ae:[-.6], bd:[-.4, 0, .1]}), 'd'], [1, coP('passoE', {r:[0, -.25, 0], c:[.20, -.25, 0], k:[-.1, .4, 0], be:[-1.7, 0, .15], ae:[-.05], bd:[.2, 0, -.15], y:-.12}), 'a'], [1.4, coP('passoE', {r:[0, -.35, 0], c:[.18, -.35, 0], k:[-.1, .5, 0], be:[-2.1, 0, -.35], ae:[-.1], y:-.10}), 'd'], [2, {}]]},
  prece:{q:[[0, {}], [.60, {c:[-.25], k:[-.35], bd:[-2.2, 0, -.2], ad:[-.2], be:[-2.2, 0, .5], ae:[-.2], y:.04}, 's'], [1, coP('arma', {c:[.10], k:[.10], bd:[-1.0, 0, .1], ad:[-.5], be:[-1.3, 0, .9], ae:[0], y:-.10}), 'a'], [1.5, coP('arma', {c:[.05], k:[0], bd:[-.95, 0, .1], ad:[-.5], be:[-1.2, 0, 1.0], y:-.08})], [2, {}]], L:[[0, null], [.6, [-.05, .99, 0]], [1, [0, .85, .53]], [1.5, [0, .85, .53]], [2, null]]},
  /* arco: o braço esquerdo sustenta, a direita puxa e solta no contato */
  tiroBaixo:{q:[[0, {}], [.40, coP('fundo', {r:[0, -.35, 0], c:[.12, -.40, 0], k:[0, .7, 0], be:[-1.45, 0, .25], me:[1.35], bd:[-1.3, 0, -.35], ad:[-.9], y:-.36}), 'd'], [.92, coP('fundo', {r:[0, -.38, 0], c:[.08, -.48, 0], k:[0, .75, 0], be:[-1.5, 0, .25], me:[1.45], bd:[-1.35, 0, -.6], ad:[-2.3], y:-.38})], [1.02, coP('fundo', {r:[0, -.38, 0], c:[.08, -.52, 0], k:[0, .8, 0], be:[-1.5, 0, .25], me:[1.45], bd:[-1.1, 0, -1.0], ad:[-1.0], y:-.36}), 'a'], [1.5, coP('fundo', {r:[0, -.35, 0], c:[.08, -.45, 0], k:[0, .7, 0], be:[-1.45, 0, .25], me:[1.4], bd:[-.9, 0, -1.0], ad:[-.7], y:-.34})], [2, {}]]},
  tiroPe:{q:[[0, {}], [.40, coP('arma', {r:[0, -.35, 0], c:[-.05, -.45, 0], k:[0, .8, 0], be:[-1.55, 0, .2], me:[1.45], bd:[-1.35, 0, -.35], ad:[-.9]}), 'd'], [.92, coP('arma', {r:[0, -.4, 0], c:[-.10, -.5, 0], k:[0, .85, 0], be:[-1.6, 0, .2], me:[1.5], bd:[-1.4, 0, -.65], ad:[-2.35]})], [1.02, coP('arma', {r:[0, -.4, 0], c:[-.12, -.55, 0], k:[0, .9, 0], be:[-1.6, 0, .2], me:[1.5], bd:[-1.2, 0, -1.15], ad:[-.9]}), 'a'], [1.5, coP('arma', {r:[0, -.35, 0], c:[-.08, -.5, 0], k:[0, .85, 0], be:[-1.5, 0, .2], me:[1.4], bd:[-.9, 0, -1.1], ad:[-.6]})], [2, {}]]},
  tiroAlto:{q:[[0, {}], [.30, coP('fundo', {c:[.3], be:[-.6, 0, .2], bd:[-.5, 0, -.2], ad:[-.8]}), 'd'], [.90, coP('ar', {r:[0, -.4, 0], c:[-.25, -.45, 0], k:[.1, .8, 0], be:[-1.35, 0, .2], me:[1.25], bd:[-1.3, 0, -.65], ad:[-2.35]}), 's'], [1.02, coP('ar', {r:[0, -.4, 0], c:[-.30, -.5, 0], k:[.1, .85, 0], be:[-1.35, 0, .2], me:[1.25], bd:[-1.0, 0, -1.25], ad:[-.7]}), 'a'], [1.6, coP('cravado', {c:[.2, -.3, 0], be:[-1.0, 0, .2], me:[.9], bd:[-.4, 0, -.7]}), 's'], [2, {}]]},
};
/* espelha o gesto para a arma da mão esquerda */
function coEspelha(M){
  const troca = {bd:'be', be:'bd', ad:'ae', ae:'ad', md:'me', me:'md', cd:'ce', ce:'cd', pd:'pe', pe:'pd', fd:'fe', fe:'fd'}, P = p => { const o = {}; for (const n in p) o[troca[n] || n] = n === 'y' || n === 'w' ? p[n] : [p[n][0], -(p[n][1] || 0), -(p[n][2] || 0)]; return o; };
  return {q:M.q.map(([t, p, r]) => r ? [t, P(p), r] : [t, P(p)]), L:M.L && M.L.map(([t, d]) => [t, d && [-d[0], d[1], d[2]]])};
}
{ const g = CO_GESTO, K = COREO, de = (k, i) => K[k].golpes[i], E = coEspelha, por = (k, golpes, mais) => { K[k] = Object.assign({golpes}, mais); };
  const Z = K.zeus.esp, TH = K.theron.esp, LE = K.leandros.esp, KA = K.kallias.esp, PH = K.phaedra.esp;
  por('perseu', [g.descida, g.estocada, g.mergulho], {esp:g.mergulho});                                    /* gládio alado: rápido, reto, mergulha */
  por('aurelios', [E(de('hades', 0)), E(g.gancho), E(g.execucao)], {esp:E(K.hades.esp)});   /* montante na esquerda: pêndulo lento */
  por('helion', [g.moinho, g.roda, g.mergulho], {esp:g.mergulho});                                         /* glaive: roda na frente, roda em volta, crava do alto */
  por('damon', [g.estocada, g.gancho, g.descida], {esp:KA});
  por('hercules', [g.ombro, g.roda, de('hades', 2)], {esp:LE});                                    /* clava: desaba, rodopia, salta com tudo */
  por('nikias', [g.descida, g.gancho, g.investida], {esp:LE, hab:K.leandros.hab});                                     /* maça curta e escudo-torre */
  por('lykos', [de('phaedra', 1), de('phaedra', 0), de('phaedra', 2)], {esp:PH});
  por('erebos', [g.palma, g.arranca, g.esmaga], {esp:g.esmaga, hab:g.arranca}); por('nyxara', [g.leque, g.palma, g.esmaga], {esp:g.esmaga, hab:g.leque}); por('eudora', [g.semeia, g.leque, g.prece], {esp:Z});
  por('panaceia', [g.prece, de('theron', 1), de('theron', 2)], {esp:TH}); por('chloris', [g.semeia, de('zeus', 1), de('theron', 2)], {esp:TH}); por('ianthe', [de('theron', 1), g.semeia, g.prece], {esp:TH});
  por('thalassa', [g.tiroPe, g.tiroBaixo, g.tiroAlto], {esp:g.tiroPe}); por('myron', [g.tiroBaixo, g.tiroPe, g.tiroAlto], {esp:g.tiroBaixo}); }
const COREO_CLASSE = {guerreiro:{golpes:[CO_GESTO.descida, COREO.kallias.golpes[1], CO_GESTO.execucao], esp:COREO.kallias.esp}, tanque:{golpes:[CO_GESTO.ombro, CO_GESTO.gancho, COREO.hades.golpes[2]], esp:COREO.leandros.esp}, assassino:{golpes:[COREO.phaedra.golpes[1], COREO.phaedra.golpes[0], COREO.phaedra.golpes[2]], esp:COREO.phaedra.esp},
  arqueiro:{golpes:[CO_GESTO.tiroPe, CO_GESTO.tiroBaixo, CO_GESTO.tiroAlto], esp:CO_GESTO.tiroPe}, mago:{golpes:[COREO.theron.golpes[0], COREO.zeus.golpes[1], COREO.zeus.golpes[2]], esp:COREO.zeus.esp}, curandeiro:{golpes:[COREO.theron.golpes[1], CO_GESTO.semeia, CO_GESTO.prece], esp:COREO.theron.esp}};
const coreoDe = (k, estado, i, cls) => { const C = COREO[k] || k === 'protagonista' && COREO_CLASSE[cls]; return C ? (estado === 'golpe' ? C.golpes && C.golpes[i] : C[estado]) || null : null; };

/* soma a pose do instante `tau` (0 começo, 1 contato, 2 fim) */
function coreoPose(add, M, tau){
  const Q = M.q; let i = 1; while (i < Q.length - 1 && Q[i][0] < tau) i++;
  const A = Q[i - 1], B = Q[i], k = Math.max(0, Math.min(1, (tau - A[0]) / (B[0] - A[0]))), f = (CO_RITMO[B[2]] || CO_RITMO.s)(k);
  const junta = (P, peso) => { if (peso > .0005 || peso < -.0005) for (const n in P){ if (n === 'y') continue; const v = P[n];
    if (n === 'w'){ const q = v[0] * peso; add('asaE1', 0, 0, -.35 * q); add('asaD1', 0, 0, .35 * q); add('asaE2', 0, 0, -.2 * q); add('asaD2', 0, 0, .2 * q); continue; } add(CO_NOME[n], v[0] * peso, (v[1] || 0) * peso, (v[2] || 0) * peso); } };
  junta(A[1], 1 - f); junta(B[1], f);
}
function coreoAltura(M, tau){ if (!M) return 0; const Q = M.q; let i = 1; while (i < Q.length - 1 && Q[i][0] < tau) i++; const A = Q[i - 1], B = Q[i], k = Math.max(0, Math.min(1, (tau - A[0]) / (B[0] - A[0]))), f = (CO_RITMO[B[2]] || CO_RITMO.s)(k); return (A[1].y || 0) * (1 - f) + (B[1].y || 0) * f; }
/* direção da lâmina no instante; null = solta (volta ao repouso da arma) */
function coreoDir(T, tau, out){
  let i = 1; while (i < T.length - 1 && T[i][0] < tau) i++; const A = T[i - 1], B = T[i]; if (tau >= T[T.length - 1][0]) return null; if (!A[1] && !B[1]) return null;
  const k = Math.max(0, Math.min(1, (tau - A[0]) / (B[0] - A[0]))), f = k * k * (3 - 2 * k); if (!B[1]) return k > .15 ? null : out.fromArray(A[1]).normalize(); if (!A[1]) return out.fromArray(B[1]).normalize();
  const a = coreoDir.a || (coreoDir.a = new THREE.Vector3()), b = coreoDir.b || (coreoDir.b = new THREE.Vector3()); a.fromArray(A[1]).normalize(); b.fromArray(B[1]).normalize();
  const c = Math.max(-1, Math.min(1, a.dot(b))), w = Math.acos(c), s = Math.sin(w); if (s < .02) return out.copy(a).lerp(b, f).normalize(); return out.set(0, 0, 0).addScaledVector(a, Math.sin((1 - f) * w) / s).addScaledVector(b, Math.sin(f * w) / s).normalize();
}
/* o punho leva a lâmina até a direção pedida: uma mola no espaço do corpo, resolvida depois de todos os ossos */
function coreoLamina(R, s, dt){
  const T = THREE, M = s.coreo; if (!R.punhos){ if (!M) return; R.punhos = []; const arma = R.por[R.armaOsso] || R.por.arma || R.por.espada; if (arma && !R.semPunho){
      const longe = /^arma/.test(arma.name) && arma.position.length() > .45; R.punhos.push({osso:longe ? arma.parent : arma, u:longe ? arma.position.clone().normalize() : new T.Vector3().fromArray(R.lamina || (R.por.espada ? HA_LAMINA : [0, -1, 0])).normalize(), t:'L', d:new T.Vector3(), v:new T.Vector3(), on:0}); }
    if (R.por.arma2 && R.por.arma2.parent === R.por.maoE) R.punhos.push({osso:R.por.arma2, u:new T.Vector3().fromArray(R.lamina || [0, -1, 0]).normalize(), t:'L2', d:new T.Vector3(), v:new T.Vector3(), on:0}); }
  const A = R.coAux || (R.coAux = {q:new T.Quaternion(), qi:new T.Quaternion(), n:new T.Vector3(), a:new T.Vector3(), d:new T.Vector3()});
  for (const p of R.punhos){
    const alvo = M && M[p.t] ? coreoDir(M[p.t], s.tau, A.a) : null; if (!alvo && p.on < .01){ p.on = 0; continue; }
    A.q.identity(); for (let b = p.osso.parent; b && b.isBone; b = b.parent) A.q.premultiply(b.quaternion);
    A.n.copy(p.u).applyQuaternion(A.d.isVector3 ? A.qi.copy(A.q).multiply(p.osso.quaternion) : A.q).normalize();   /* para onde ela aponta sozinha */
    if (p.on <= 0){ p.d.copy(A.n); p.v.set(0, 0, 0); } p.on = Math.max(0, Math.min(1, p.on + (alvo ? 14 : -7) * dt));
    const h = dt / 4, k = 2300, c = 74; for (let i = 0; i < 4; i++){ A.d.copy(alvo || A.n).sub(p.d); p.v.addScaledVector(A.d, k * h).multiplyScalar(Math.max(0, 1 - c * h)); p.d.addScaledVector(p.v, h); } p.d.normalize();
    A.a.copy(A.n).lerp(p.d, alvo ? 1 : p.on).normalize(); A.q.invert(); A.a.applyQuaternion(A.q); p.osso.quaternion.setFromUnitVectors(p.u, A.a);
  }
}
