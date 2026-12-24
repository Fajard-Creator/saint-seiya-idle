/* =========================================================
   PERSONAGENS 2D PINTADOS — malha deformável (estilo "esqueleto 2D")
   Arte: GPT-6.2-Astra (assets/gerados/hades2d, origem em ORIGEM.md),
   recortada por tools/recortar-sprite.ps1 e embutida por tools/embutir-assets.ps1.
   - Parado: respiração, balanço do corpo, capa ondulando e asas batendo
     (a imagem é presa numa malha e cada região se deforma com o seu peso).
   - Ações: troca de pose-chave (preparo → impacto → volta) com esmagar/esticar,
     inclinação e brilhos aditivos, como num rig 2D de jogo mobile.
   Um único contexto WebGL desenha todos os personagens e copia o quadro para o
   <canvas> de cada unidade. Sem WebGL: desenho 2D simples (sem deformação).
   ========================================================= */

/* Coordenadas em pixels da IMAGEM GERADA (1024×1536); "recorte" = caixa que o
   recortar-sprite.ps1 informou; "ancora" = [quadril x, chão y]. */
const SPRITES_2D = {
  hades: {
    escala: .47,                         /* mesma escala de recorte em todas as poses */
    caixa: [-400, -740, 400, 90],        /* área desenhada em px de textura, relativa à âncora (larga: a capa ao vento na corrida e no golpe passava de ±300 e era cortada; embaixo, a ponta da lâmina no impacto) */
    rosto: [283, 70, 165],                /* centro x/y e lado do recorte do rosto, em px da textura idle */
    especial: 'hades2d/especial',
    poses: {
      idle: {k:'hades2d/idle', recorte:[0, 7, 1007, 1518], ancora:[520, 1518],
        capa:{topo:820, cx:540, meia:300},
        asas:[{piv:[330, 330], caixa:[0, 110, 350, 930], s:1}, {piv:[690, 330], caixa:[670, 130, 1010, 880], s:-1}],
        rigidos:[{a:[275, 712], b:[835, 1435], r:46}]},
      preparo: {k:'hades2d/golpe-preparo', recorte:[4, 89, 1014, 1487], ancora:[540, 1487],
        capa:{topo:900, cx:520, meia:420},
        asas:[{piv:[300, 520], caixa:[4, 220, 300, 920], s:1}, {piv:[700, 420], caixa:[700, 220, 1014, 840], s:-1}],
        rigidos:[{a:[290, 290], b:[880, 95], r:52}]},
      impacto: {k:'hades2d/golpe-impacto', recorte:[2, 150, 994, 1428], ancora:[560, 1315],
        capa:{topo:560, cx:600, meia:520, so:-1},
        asas:[{piv:[520, 360], caixa:[2, 150, 520, 640], s:1}],
        rigidos:[{a:[610, 820], b:[985, 1425], r:44}],
        brilho:{p:[820, 1150], cor:[1, .24, .22], tam:330}},
      habilidade: {k:'hades2d/habilidade', recorte:[0, 78, 1023, 1477], ancora:[500, 1477],
        capa:{topo:760, cx:520, meia:470},
        asas:[{piv:[390, 360], caixa:[0, 78, 410, 840], s:1}, {piv:[640, 360], caixa:[600, 78, 1023, 780], s:-1}],
        rigidos:[{a:[640, 420], b:[930, 300], r:70}, {a:[250, 720], b:[40, 1185], r:40}],
        brilho:{p:[905, 320], cor:[.4, .84, .76], tam:420}},
      /* corrida (Escadaria): recorte e chão vêm de SPRITES_META; quadril ajustado à mão */
      avanco: {k:'hades2d/avanco', ancoraX:640, capa:{topo:500, cx:600, meia:560, so:-1}},
      /* v0.18.1: fim de batalha pintado (recorte e chão de SPRITES_META) */
      vitoria: {k:'hades2d/vitoria'}, derrota: {k:'hades2d/derrota'}
    }
  },
  zeus: {
    escala:.47, caixa:[-400, -740, 400, 90], rosto:[272, 112, 165], especial:'zeus2d/especial',
    poses: {
      idle: {k:'zeus2d/idle', ancoraX:505, capa:{topo:560, cx:520, meia:430},
        rigidos:[{a:[205, 440], b:[232, 25], r:46}, {a:[205, 440], b:[185, 1425], r:46}]},
      preparo: {k:'zeus2d/golpe-preparo', ancoraX:560, capa:{topo:600, cx:560, meia:460}},
      impacto: {k:'zeus2d/golpe-impacto', ancoraX:505, capa:{topo:500, cx:480, meia:480, so:-1}, brilho:{p:[960, 760], cor:[.62, .9, 1], tam:360}},
      habilidade: {k:'zeus2d/habilidade', ancoraX:486, capa:{topo:560, cx:500, meia:460}, brilho:{p:[420, 90], cor:[.62, .9, 1], tam:460}},
      avanco: {k:'zeus2d/avanco', ancoraX:583, capa:{topo:400, cx:560, meia:560, so:-1}},
      vitoria: {k:'zeus2d/vitoria'}, derrota: {k:'zeus2d/derrota'}
    }
  },
  poseidon: {
    escala:.47, caixa:[-400, -740, 400, 90], rosto:[280, 108, 165], especial:'poseidon2d/especial',
    poses: {
      idle: {k:'poseidon2d/idle', ancoraX:560, capa:{topo:480, cx:560, meia:470},
        rigidos:[{a:[200, 440], b:[200, 20], r:58}, {a:[200, 440], b:[205, 1500], r:44}]},
      preparo: {k:'poseidon2d/golpe-preparo', ancoraX:490, capa:{topo:560, cx:480, meia:470, so:-1}},
      impacto: {k:'poseidon2d/golpe-impacto', ancoraX:450, capa:{topo:600, cx:420, meia:460, so:-1}, brilho:{p:[960, 740], cor:[.25, .88, .82], tam:380}},
      habilidade: {k:'poseidon2d/habilidade', ancoraX:555, capa:{topo:480, cx:540, meia:480}, brilho:{p:[880, 360], cor:[.25, .88, .82], tam:420}},
      avanco: {k:'poseidon2d/avanco', ancoraX:520, capa:{topo:400, cx:520, meia:560, so:-1}},
      vitoria: {k:'poseidon2d/vitoria'}, derrota: {k:'poseidon2d/derrota'}
    }
  }
};
/* v0.11: os demais heróis pintados (GPT-6.2-Astra; visual inspirado em mitologias de várias culturas,
   nomes/classes/elementos mantidos). Por enquanto só a pose parada, animada pela malha (respiração,
   reações); recorte/âncora automáticos (SPRITES_META); rosto = [x, y, lado] em px da textura recortada. */
[['leandros', 221, 113], ['kallias', 252, 84], ['ianthe', 214, 71], ['myron', 171, 121], ['phaedra', 276, 95], ['theron', 205, 92], ['damon', 175, 92], ['eudora', 264, 96],
 ['nikias', 219, 61], ['chloris', 194, 59], ['lykos', 326, 142], ['thalassa', 178, 93], ['helion', 206, 112], ['erebos', 198, 82], ['aurelios', 256, 77], ['nyxara', 260, 122],
 /* v0.19: os míticos novos (Perseu, Hércules, Panaceia) */
 ['perseu', 280, 85], ['hercules', 275, 90], ['panaceia', 232, 78]].forEach(([k, rx, ry]) => {
  /* v0.11.1: pose de ATAQUE pintada (Astra); magos e curandeiros usam a mesma ao lançar habilidade.
     Sem a imagem, a pose parada com inclinação/avanço continua fazendo o papel dela. */
  const imp = {k:'herois2d/' + k + '-impacto'}, conjura = ['ianthe', 'theron', 'eudora', 'chloris', 'erebos', 'nyxara', 'panaceia'].includes(k);
  SPRITES_2D[k] = {escala:.47, caixa:[-360, -770, 400, 80], rosto:[rx, ry, 165], poses:Object.assign({idle:{k:'herois2d/' + k}, impacto:imp, vitoria:{k:'herois2d/' + k + '-vitoria'}, derrota:{k:'herois2d/' + k + '-derrota'}, avanco:{k:'herois2d/' + k + '-avanco'}}, conjura ? {habilidade:imp} : {})};   /* folga: inclinação/avanço do golpe */
});
/* v0.12: retratos (perfil, cartas, barra de turnos) mostram cabeça e ombros (lado 165, antes 84–100) e o centro do rosto
   foi corrigido em Hades, Lykos, Hélion, Kallias, Zeus e Poseidon (antes cortava ou mostrava só cabelo/capuz). */
/* v0.12: TAMANHO coerente em cena. Toda arte foi pintada ocupando o quadro inteiro, então quem está agachado
   (Phaedra) ou curvado (Lykos) saía da mesma altura de quem está de pé. Multiplicador a partir dos pés,
   só no desenho em batalha/Escadaria (recorte do rosto e retratos não mudam). */
Object.assign(SPRITES_2D.phaedra, {tam:.76}); Object.assign(SPRITES_2D.lykos, {tam:.93});
/* v0.18.1: a pose pode ter o próprio tamanho — de pé na vitória e de joelhos na derrota eles têm a altura dos outros */
['phaedra', 'lykos'].forEach(k => { SPRITES_2D[k].poses.vitoria.tam = 1; SPRITES_2D[k].poses.derrota.tam = 1; });
/* corrida pintada: quadril ajustado à mão onde a âncora automática cai num pé (passada larga) */
SPRITES_2D.damon.poses.avanco.ancoraX = 545; SPRITES_2D.erebos.poses.avanco.ancoraX = 570;
/* v0.18.2: as outras 11 corridas pintadas (px da imagem gerada, 1024 de largura) — conferidas numa folha com a âncora automática */
Object.entries({helion:600, ianthe:540, kallias:570, leandros:520, lykos:560, myron:580, nikias:540, nyxara:560, phaedra:600, thalassa:540, theron:560})
  .forEach(([k, x]) => { if (SPRITES_2D[k]) SPRITES_2D[k].poses.avanco.ancoraX = x; });
/* v0.19: míticos novos — corrida e ataque com o quadril marcado à mão (o automático caía no pé da frente ou na clava) */
Object.entries({perseu:[510, 480], hercules:[560, 440], panaceia:[560, 0]}).forEach(([k, [av, im]]) => {
  if (!SPRITES_2D[k]) return; SPRITES_2D[k].poses.avanco.ancoraX = av; if (im) SPRITES_2D[k].poses.impacto.ancoraX = im; });
/* v0.63: deuses de outras mitologias (pintura local, Wan 2.2): só a pose parada, animada pela malha como os heróis da v0.11.
   rosto = [x, y] em px da textura recortada (conferido numa grade sobre cada cabeça). */
const DEUSES_NOVOS_2D = {odin:[185, 205], thor:[245, 95], freyja:[175, 100], ra:[90, 160], anubis:[205, 105], isis:[240, 100]};
Object.entries(DEUSES_NOVOS_2D).forEach(([k, [rx, ry]]) => { SPRITES_2D[k] = {escala:.684, caixa:[-360, -770, 400, 80], rosto:[rx, ry, 165], poses:{idle:{k:'herois2d/' + k}}}; });
function tamPose(def, pose){ const P = def.poses[pose]; return (P && P.tam) || def.tam || 1; }
/* inimigos pintados (Escadaria): só "idle" e "impacto"; recorte/âncora automáticos */
[['espartoi', 265], ['harpia', 240], ['hoplita', 285], ['ciclope', 470], ['minotauro', 480], ['gorgona', 470], ['hidra', 430, true],
 /* v0.11.1: os três que ainda eram SVG + monstros novos (lobo e autômato) e o chefe Quimera */
 ['satiro', 260], ['sacerdote', 275], ['lamina', 255], ['lobo', 240], ['automato', 300], ['quimera', 470]].forEach(([k, alt, esq]) => {
  SPRITES_2D['inimigo-' + k] = {escala:.4, alt, olhaEsquerda:!!esq, poses:{idle:{k:'inimigos2d/' + k}, impacto:{k:'inimigos2d/' + k + '-ataque'}}};
});
/* v0.15: sem pernas para a passada — serpentes e voadores ondulam a parte de baixo do corpo */
['harpia', 'gorgona', 'hidra'].forEach(k => { SPRITES_2D['inimigo-' + k].semPernas = true; });
/* inimigos do combate por turnos que já têm arte pintada (sem a imagem, a reserva em SVG continua) */
const INIMIGO_PINTADO = {esqueleto:'espartoi', harpia:'harpia', hoplita:'hoplita', ciclope:'ciclope', minotauro:'minotauro', gorgona:'gorgona', hidra:'hidra',
  satiro:'satiro', sacerdote:'sacerdote', lamina:'lamina', lobo:'lobo', automato:'automato', quimera:'quimera'};
function sprite2dInimigo(key){ const k = INIMIGO_PINTADO[key]; return k && sprite2dDisponivel('inimigo-' + k) ? 'inimigo-' + k : null; }
/* figura inteira pequena (barra de turnos, prévia de fases) */
function sprite2dMiniHTML(chave){ const d = SPRITES_2D[chave]; return `<div class="sp2d-mini" style="background-image:url(${ASSETS_IMG[d.poses.idle.k]})${d.olhaEsquerda ? '' : ';transform:scaleX(-1)'}"></div>`; }
/* completa recorte/âncora a partir dos metadados gravados pelo recortar-sprite.ps1 */
function sprite2dPose(def, nome){
  const P = def.poses[nome]; if (!P) return null;
  if (!P.recorte && typeof SPRITES_META === 'object' && SPRITES_META[P.k]){
    const m = SPRITES_META[P.k]; P.recorte = m.recorte; P.ancora = [P.ancoraX || m.ancora[0], m.ancora[1]];
    if (m.escala) def.escala = m.escala;
  }
  return P.recorte ? P : null;
}
const sprite2dDisponivel = k => { const d = SPRITES_2D[k]; return !!(d && typeof ASSETS_IMG === 'object' && ASSETS_IMG[d.poses.idle.k] && sprite2dPose(d, 'idle')); };
/* caixa de desenho (px de textura, relativa à âncora) que cabe todas as poses */
function sprite2dCaixa(def){
  if (def.caixa) return def.caixa;
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  Object.keys(def.poses).forEach(n => { const P = sprite2dPose(def, n); if (!P) return;
    const E = def.escala, [a, b, c, d] = P.recorte;
    x0 = Math.min(x0, (a - P.ancora[0]) * E); x1 = Math.max(x1, (c - P.ancora[0]) * E);
    y0 = Math.min(y0, (b - P.ancora[1]) * E); y1 = Math.max(y1, (d - P.ancora[1]) * E); });
  const m = 12;
  return (def.caixa = [Math.floor(x0 - m), Math.floor(y0 - m), Math.ceil(x1 + m), Math.ceil(y1 + m)]);
}
/* altura da figura parada (px de textura): referência de tamanho e da respiração */
function sprite2dAltura(def){
  if (def.H) return def.H;
  const P = sprite2dPose(def, 'idle');
  return (def.H = P ? (P.ancora[1] - P.recorte[1]) * def.escala : 711);
}

/* retrato (corpo inteiro 120×170 ou rosto 100×100) com a arte pintada, para lobby,
   tela do herói, Oráculo, equipe, avatar etc. (usado por retratoSVG) */
function retratoPintadoSVG(cid, o = {}){
  if (typeof ASSETS_IMG !== 'object') return null;
  const c = C(cid), d = c && SPRITES_2D[c.art];
  if (!d || !d.rosto || !sprite2dDisponivel(c.art)) return null;
  const P = sprite2dPose(d, 'idle'), E = d.escala, href = ASSETS_IMG[P.k];
  const tw = Math.round((P.recorte[2] - P.recorte[0] + 1) * E), th = Math.round((P.recorte[3] - P.recorte[1] + 1) * E);
  const st = o.style ? ` style="${o.style}"` : '';
  if (o.head){
    const [rx, ry, l] = d.rosto;
    return `<svg viewBox="0 0 100 100"${st}><svg viewBox="${rx - l / 2} ${ry - l / 2} ${l} ${l}" width="100" height="100"><image href="${href}" width="${tw}" height="${th}"/></svg></svg>`;
  }
  // O recorte da pose agachada é largo. Apoie a figura no chão da carta,
  // com a mesma proporção vertical usada em combate e sem cortar as adagas.
  if (c.art === 'phaedra' && P.ancora){
    const pe = (P.ancora[1] - P.recorte[1]) * E;
    const escala = Math.min(120/tw, 169*tamPose(d,'idle')/pe);
    const w = tw*escala, h = th*escala;
    return `<svg viewBox="0 0 120 170"${st}><image href="${href}" x="${(120-w)/2}" y="${169-pe*escala}" width="${w}" height="${h}"/></svg>`;
  }
  return `<svg viewBox="0 0 120 170"${st}><image href="${href}" x="-6" y="0" width="132" height="170" preserveAspectRatio="xMidYMax meet"/></svg>`;
}

/* =========================================================
   v0.17.1 (PDF §07): PERFIS DE MOVIMENTO. O motor de malha é o mesmo para todos, mas o RITMO, o PESO e a
   INTENÇÃO mudam: o tanque pisa pesado e golpeia com o corpo todo; o assassino anda agachado, rápido, e dá
   o bote longo; o arqueiro puxa o arco para trás e recua ao disparar; magos e curandeiros flutuam e se
   erguem ao conjurar. Cada herói tem ainda um toque próprio (Zeus crepita, Poseidon balança como a maré).
   Só aparência: nada aqui muda dano, tempo de turno ou resultado.
   resp [veloc., amplitude] · bal [veloc., amplitude] · flutua [veloc., px] · passo [cadência, passada,
   quique, inclinação] · peso (pisada) · agacha · tremor · golpe {prep (antecipação), lunge (bote; <0 recua),
   squash (impacto), ergue (sobe ao conjurar), rec (recuperação)} · dano (quanto cede ao apanhar)
   ========================================================= */
const MOV_CLASSE = {
  tanque:    {resp:[1.55, 1.3], bal:[.7, .75], passo:[7.6, .07, 1.5, .06], peso:1.6, golpe:{prep:-.17, lunge:.75, squash:1.4, rec:.65}, dano:.55},
  guerreiro: {resp:[2.1, 1], bal:[1.05, 1], passo:[10.5, .085, 1, .1], peso:1, golpe:{prep:-.12, lunge:1, squash:1, rec:1}, dano:1},
  assassino: {resp:[2.9, .7], bal:[1.7, .6], passo:[13.8, .1, .7, .2], peso:.7, agacha:.035, golpe:{prep:-.22, lunge:1.65, squash:.8, rec:1.6}, dano:1.3},
  arqueiro:  {resp:[2.25, .9], bal:[1.2, .9], passo:[11.5, .08, .9, .12], peso:.85, golpe:{prep:-.07, lunge:-.55, squash:.7, rec:1.25}, dano:1.1},
  mago:      {resp:[1.5, 1.1], bal:[.8, 1.25], flutua:[1.3, 7], passo:[8, .03, .4, .05], peso:.6, golpe:{prep:.08, lunge:.3, squash:.6, ergue:1, rec:.8}, dano:1.05},
  curandeiro:{resp:[1.7, 1.05], bal:[.95, 1.1], flutua:[1.1, 4], passo:[9, .05, .6, .06], peso:.75, golpe:{prep:.05, lunge:.25, squash:.6, ergue:.6, rec:.85}, dano:1},
};
const MOV_HEROI = {
  hades:{resp:[1.6, 1.1], bal:[.7, .8], passo:[9.2, .08, .8, .08], golpe:{lunge:1.2, squash:1.15}},   /* majestoso, sem pressa */
  zeus:{flutua:[1.5, 5], tremor:.5, golpe:{prep:.12, ergue:1.2}},                                        /* paira e crepita */
  poseidon:{resp:[1.3, 1.35], bal:[.55, 1.75]},                                                           /* balança como a maré */
  kallias:{passo:[11.6, .09, 1.1, .12], golpe:{lunge:1.25, rec:1.2}},                                     /* impetuoso */
  damon:{bal:[.8, .5], golpe:{squash:1.25, rec:.85}},                                                     /* rígido como metal */
  helion:{resp:[1.8, 1.15], golpe:{prep:-.15}},                                                           /* postura nobre */
  aurelios:{bal:[.9, .85], golpe:{lunge:.9, squash:1.1}},
  leandros:{},                                                                                            /* a muralha (perfil do tanque) */
  nikias:{peso:1.8, bal:[.6, .6], golpe:{prep:-.2, squash:1.5}},   /* r4: a maça pesa: recua mais e o impacto afunda */
  phaedra:{agacha:.05, bal:[1.9, .5]},                                                                    /* felina, rente ao chão */
  lykos:{passo:[15, .11, .65, .24], golpe:{lunge:1.8}},                                                   /* corre como lobo */
  myron:{golpe:{prep:-.14}},   /* r4: puxa o arco de verdade antes de soltar */
  thalassa:{bal:[1, 1.35]},
  theron:{flutua:[1, 3], resp:[1.3, .9]},                                                                 /* frio e contido */
  eudora:{tremor:.25, bal:[1.1, 1.2]},                                                                    /* inquieta como chama */
  erebos:{flutua:[.9, 8]},
  nyxara:{flutua:[1.2, 6], bal:[.7, 1.4]},
  ianthe:{},
  chloris:{bal:[1, 1.3]},
  perseu:{passo:[11.8, .1, 1.25, .11], flutua:[1.8, 2], golpe:{prep:-.16, lunge:1.35}},                  /* leve: as sandálias aladas quase o tiram do chão */
  hercules:{resp:[1.3, 1.5], peso:2.1, golpe:{prep:-.24, lunge:.85, squash:1.6}},                         /* a força bruta: pisa e golpeia com o corpo todo */
  panaceia:{resp:[1.4, 1.2], bal:[.75, .9], flutua:[.9, 3]},                                             /* serena, sem pressa */
  /* v0.63: panteões nórdico e egípcio */
  odin:{resp:[1.5, 1.1], bal:[.7, .8]}, thor:{peso:1.9, golpe:{prep:-.2, lunge:.95, squash:1.5}}, freyja:{bal:[1, 1.2], flutua:[1.2, 2]},
  ra:{flutua:[1, 4], resp:[1.6, 1.2]}, anubis:{agacha:.03, passo:[13, .1, .8, .2], golpe:{lunge:1.6}}, isis:{flutua:[1.1, 5], bal:[.8, 1]},
};
/* inimigos: pelo porte (pesados, ágeis, conjuradores e voadores) */
const MOV_INIMIGO = {ciclope:['tanque', {peso:2}], minotauro:['tanque', {passo:[8.4, .08, 1.6, .12]}], automato:['tanque', {tremor:.15}], hoplita:['tanque'], quimera:['tanque', {peso:1.9}],
  hidra:['tanque', {bal:[.6, 1.8]}], lobo:['assassino', {passo:[15, .11, .65, .24]}], harpia:['assassino', {flutua:[2.2, 9]}], lamina:['assassino'], satiro:['assassino', {agacha:0}],
  espartoi:['guerreiro', {tremor:.12}], sacerdote:['mago', {flutua:0}], gorgona:['mago', {flutua:0, bal:[.7, 1.6]}]};
function movDe(chave){
  const juntar = (a, b) => { const o = {...a, ...b}; o.golpe = {...(a.golpe || {}), ...((b && b.golpe) || {})}; return o; };
  if (chave && chave.startsWith('inimigo-')){ const [cl, x] = MOV_INIMIGO[chave.slice(8)] || ['guerreiro']; return juntar(MOV_CLASSE[cl], x || {}); }
  const c = typeof C === 'function' ? C(chave) : null;
  return juntar(MOV_CLASSE[(c && c.cls) || 'guerreiro'] || MOV_CLASSE.guerreiro, MOV_HEROI[chave] || {});
}
/* "assinatura" do movimento (teste: dois heróis nunca se movem igual) */
const movAssinatura = chave => JSON.stringify(movDe(chave));

function sprite2dChave(u){
  if (!u || typeof ASSETS_IMG !== 'object') return null;
  if (u.side === 'enemy') return sprite2dInimigo(u.key);
  if (u.side !== 'hero') return null;
  const c = C(u.cid), k = c && c.art;
  return k && SPRITES_2D[k] && SPRITES_2D[k].rosto && sprite2dDisponivel(k) ? k : null;
}

/* v0.19: espessura padrão (px de textura) do contorno da luz de cena; cada modo passa a luz em SP2D.montar(cv, chave, {luz}) */
const SP2D_LUZ = {esp:13, banho:.16};   /* banho: quanto da cor da luz cobre o alto do corpo (luz que vem do céu) */
const SP2D = (() => {
  const NX = 14, NY = 22;
  const insts = new Set();
  let gl = null, glCv = null, prog = null, vbo = null, ibo = null, nIdx = 0, glow = null, raf = 0, tentou = false, css = false;
  const texs = {}, imgs = {}, malhas = {};

  const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  function iniciarGL(){
    if (tentou) return !!gl;
    tentou = true;
    try {
      glCv = document.createElement('canvas'); glCv.width = 256; glCv.height = 256;
      gl = glCv.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:true, preserveDrawingBuffer:false});
      if (!gl) return false;
      const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 aP;attribute vec2 aUV;uniform vec2 uRes;varying vec2 vUV;void main(){vUV=aUV;gl_Position=vec4(aP.x/uRes.x*2.-1.,1.-aP.y/uRes.y*2.,0.,1.);}'));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D uT;uniform float uA;uniform float uFlash;uniform vec3 uCor;uniform vec3 uAmb;uniform vec4 uLuz;uniform vec2 uOff;uniform float uBanho;varying vec2 vUV;'
        + 'void main(){vec4 c=texture2D(uT,vUV);float b=c.a*(1.-texture2D(uT,vUV+uOff).a)*.6+c.a*(1.-texture2D(uT,vUV+uOff*.45).a)*.4;'
        + 'c.rgb=c.rgb*uAmb+uLuz.rgb*(b*uLuz.a)+uLuz.rgb*(uBanho*uLuz.a*c.a*(1.-vUV.y));c.rgb=mix(c.rgb,uCor*c.a,uFlash);gl_FragColor=c*uA;}'));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      prog.aP = gl.getAttribLocation(prog, 'aP'); prog.aUV = gl.getAttribLocation(prog, 'aUV');
      ['uRes', 'uT', 'uA', 'uFlash', 'uCor', 'uAmb', 'uLuz', 'uOff', 'uBanho'].forEach(n => prog[n] = gl.getUniformLocation(prog, n));
      vbo = gl.createBuffer(); ibo = gl.createBuffer();
      const idx = [];
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){
        const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      nIdx = idx.length;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, (NX + 1) * (NY + 1) * 16, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(prog.aP); gl.enableVertexAttribArray(prog.aUV);
      gl.vertexAttribPointer(prog.aP, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(prog.aUV, 2, gl.FLOAT, false, 16, 8);
      gl.uniform1i(prog.uT, 0);
      gl.enable(gl.BLEND);
      /* brilho radial (textura gerada) para mãos e lâmina */
      const g = document.createElement('canvas'); g.width = g.height = 128;
      const x = g.getContext('2d'), rg = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.18, 'rgba(255,255,255,.75)'); rg.addColorStop(.5, 'rgba(255,255,255,.22)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = rg; x.fillRect(0, 0, 128, 128);
      glow = criarTex(g);
      glCv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; });
      return true;
    } catch (e){
      console.warn('Sprite 2D sem WebGL, usando desenho simples:', e && e.message);
      gl = null; return false;
    }
  }
  const potLado = n => { let p = 1; while (p < n) p *= 2; return Math.min(p, 2048); };
  /* v0.19 (modos de lado): luz de cena. Contorno claro no lado de onde vem a luz (testa o alfa do vizinho na direção
     da luz) e tom ambiente multiplicado; sem luz definida o sprite sai igual ao de antes (amb 1, contorno 0) */
  function luzGL(I, M){
    const L = I && I.luz;
    if (!L){ gl.uniform3f(prog.uAmb, 1, 1, 1); gl.uniform4f(prog.uLuz, 0, 0, 0, 0); gl.uniform2f(prog.uOff, 0, 0); gl.uniform1f(prog.uBanho, 0); return; }
    const px = L.esp || SP2D_LUZ.esp, dx = L.dir[0] * (I.flip ? -1 : 1), dy = L.dir[1], n = Math.hypot(dx, dy) || 1;
    gl.uniform3f(prog.uAmb, ...L.amb); gl.uniform4f(prog.uLuz, ...L.cor, L.forca); gl.uniform1f(prog.uBanho, L.banho != null ? L.banho : SP2D_LUZ.banho);
    gl.uniform2f(prog.uOff, dx / n * px / (M.texW || 1024), dy / n * px / (M.texH || 1024));
  }
  function criarTex(fonte){
    const pot = potLado;
    const w = pot(fonte.width), h = pot(fonte.height);
    let src = fonte;
    if (w !== fonte.width || h !== fonte.height){
      src = document.createElement('canvas'); src.width = w; src.height = h;
      const x = src.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(fonte, 0, 0, w, h);
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function imagem(k){
    if (!imgs[k]){
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { im.ok = true; };
      im.src = ASSETS_IMG[k];
      imgs[k] = im;
    }
    return imgs[k].ok ? imgs[k] : null;
  }
  /* malha da pose: posições relativas à âncora (px de textura) + pesos de cada região */
  function malha(def, nome){
    const id = def.id + '/' + nome;
    if (malhas[id]) return malhas[id];
    const P = sprite2dPose(def, nome), im = P && imagem(P.k);
    if (!im) return null;
    const E = def.escala, [x0, y0] = P.recorte, tw = im.width, th = im.height;
    const ax = (P.ancora[0] - x0) * E, ay = (P.ancora[1] - y0) * E;
    const L = v => [(v[0] - P.ancora[0]) * E, (v[1] - P.ancora[1]) * E];   /* origem → relativo à âncora */
    const n = (NX + 1) * (NY + 1), M = {nome, P, tw, th, n, x:new Float32Array(n), y:new Float32Array(n), u:new Float32Array(n), v:new Float32Array(n),
      wc:new Float32Array(n), ws:[], wr:[], asas:(P.asas || []).map(a => ({piv:L(a.piv), s:a.s})), rig:(P.rigidos || []).map(r => ({a:L(r.a)})),
      brilho:P.brilho ? {p:L(P.brilho.p), cor:P.brilho.cor, tam:P.brilho.tam * E} : null};
    M.asas.forEach(() => M.ws.push(new Float32Array(n))); M.rig.forEach(() => M.wr.push(new Float32Array(n)));
    const cap = P.capa, f = 60 * E;
    for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++){
      const tx = i / NX * tw, ty = j / NY * th, x = tx - ax, y = ty - ay;
      M.x[k] = x; M.y[k] = y; M.u[k] = i / NX; M.v[k] = j / NY;
      const sx = tx / E + x0, sy = ty / E + y0;   /* de volta às coordenadas da imagem gerada */
      if (cap){
        const lado = sx < cap.cx ? -1 : 1;
        const dist = Math.min(1, Math.abs(sx - cap.cx) / cap.meia);
        M.wc[k] = sm(cap.topo, cap.topo + 260, sy) * Math.pow(dist, 1.1) * (cap.so && cap.so !== lado ? .25 : 1);
      }
      (P.asas || []).forEach((a, q) => {
        const c = a.caixa, F = 70;
        M.ws[q][k] = sm(c[0] - F, c[0] + F, sx) * (1 - sm(c[2] - F, c[2] + F, sx)) * sm(c[1] - F, c[1] + F, sy) * (1 - sm(c[3] - F, c[3] + F, sy));
      });
      (P.rigidos || []).forEach((r, q) => {
        const [ax2, ay2] = r.a, [bx, by] = r.b, dx = bx - ax2, dy = by - ay2;
        const t = Math.max(0, Math.min(1, ((sx - ax2) * dx + (sy - ay2) * dy) / (dx * dx + dy * dy)));
        const d = Math.hypot(sx - ax2 - dx * t, sy - ay2 - dy * t);
        M.wr[q][k] = 1 - sm(r.r, r.r + 40, d);
      });
    }
    M.buf = new Float32Array(n * 4);
    malhas[id] = M;
    return M;
  }

  /* deformação "parada" + reações (px de textura, relativo à âncora) */
  function deform(I, M, x, y, k, t, out){
    const H = I.H, h = Math.max(0, -y / H), u = H / 711, mv = I.mov;   /* amplitudes proporcionais ao tamanho da figura */
    let dx = 0, dy = 0;
    const vivo = 1 - I.qv, br = Math.sin(t * mv.resp[0] + I.seed) * mv.resp[1] * (1 + .35 * I.vitoria + .4 * (I.feridoV || 0)) * vivo;
    const kb = sm(.36, .62, h);
    dy -= br * 7 * u * kb * h;
    dx += x * .012 * br * kb * (1 - sm(.85, 1, h));
    dx += Math.sin(t * mv.bal[0] + I.seed * 2) * 6 * mv.bal[1] * u * h * h * vivo;
    if (mv.tremor) dx += Math.sin(t * 43 + y * .07 + I.seed) * mv.tremor * 2.4 * u * h * vivo;   /* crepitar (raio, chama, engrenagem) */
    dx += -I.recuo * 26 * u * h * h;                   /* reação a dano: o tronco cede para trás */
    dx += -I.qv * 34 * u * h * h;                   /* derrota: o tronco tomba */
    /* v0.15 (§07/§09): locomoção NO CORPO — ao andar, as pernas alternam (a da frente avança, a de trás recua
       e o pé que passa sobe); quem não tem pernas (serpentes, voadores) ondula a parte de baixo do corpo */
    if (I.corre > .01 && h < .52){
      const p = t * mv.passo[0] + I.seed;
      if (I.def.semPernas){ const w = 1 - h / .52; dx += Math.sin(p * .6 - h * 9) * .045 * H * w * I.corre; }
      else {
        const wl = sm(0, 1, 1 - h / .47), c = .035 * H, lado = sm(-c, c, x) * 2 - 1, sw = Math.sin(p) * lado;
        dx += sw * mv.passo[1] * H * wl * I.corre;
        dy -= Math.max(0, Math.cos(p) * lado) * .05 * H * wl * wl * I.corre;
      }
    }
    if (M.wc[k]){
      const w = M.wc[k] * (1 + I.vento);
      dx += w * 13 * Math.sin(t * 1.7 + y * .018 + (x < 0 ? 0 : 1.3));
      dx += w * -I.vento * 20;                         /* no golpe a capa é jogada para trás */
      dy += w * 4 * Math.sin(t * 1.3 + x * .02);
    }
    for (let q = 0; q < M.asas.length; q++){
      const w = M.ws[q][k]; if (!w) continue;
      const a = M.asas[q], ang = a.s * (.05 * Math.sin(t * 1.55 + I.seed) + .09 * I.asas) * w;
      const px = x - a.piv[0], py = y - a.piv[1], c = Math.cos(ang), s = Math.sin(ang);
      dx += px * c - py * s - px; dy += px * s + py * c - py;
    }
    // A bacia acompanha o pé de apoio. Os ombros giram em oposição, a mão conduz o golpe.
    if(I.movimento){
      const quadril=sm(.18,.48,h)*(1-sm(.49,.7,h));
      const peito=sm(.35,.68,h)*(1-sm(.76,.98,h));
      const braco=peito*sm(.07,.26,Math.abs(x)/H);
      dx+=H*(I.passoCorpo*(.018*quadril-.024*peito-.045*braco)+I.torque*(.034*peito+.07*braco));
      dy+=H*(I.pesoCorpo*sm(.02,.39,h)-I.torque*braco*.027);
      if(I.fera==='harpia')dy+=H*.061*sm(.16,.52,Math.abs(x)/H)*peito*Math.sin(t*8.4-3*Math.abs(x)/H);
      if(I.fera==='gorgona')dx+=H*.034*Math.sin(t*3.4+6*h)*(1-kb)*sm(0,.17,h);
      if(I.fera==='lobo')dy-=H*.04*sm(.06,.24,x/H)*I.torque;
    }
    out[0] = dx; out[1] = dy;
  }
  const tmp = [0, 0], tmpA = [0, 0], quad = new Float32Array([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1]);

  /* heróis só com a pose parada (v0.11.1): corrida e golpe "de mentira" — inclina para a frente,
     balança a cada passada e avança o corpo no impacto, em vez de deslizar parado */
  const corridaOy = (I, t) => -Math.abs(Math.sin(t * I.mov.passo[0])) * 16 * I.mov.passo[2] * I.corre;
  /* posição/rotação do corpo inteiro: bote do golpe, flutuar, erguer ao conjurar, salto da vitória e queda */
  function corpo(I, t){
    const mv = I.mov, uu = I.H / 711, g = mv.golpe;
    const flut = mv.flutua ? (Math.sin(t * mv.flutua[0] + I.seed) - 1) * mv.flutua[1] * uu * (1 - I.qv) : 0;
    const k = t - I.vitT, salto = I.vitT && k < .55 ? Math.sin(k / .55 * Math.PI) * 30 * uu : 0;
    const ox = I.ox + I.estoque * 46 * g.lunge;
    const oy = I.oy + corridaOy(I, t) + flut - I.ergue * 22 * uu - salto + I.qv * 14 * uu;
    const rot = I.incl + (mv.agacha || 0) * 1.5 * (1 - I.qv) + I.corre * (mv.passo[3] + .025 * Math.sin(t * mv.passo[0] * 2))
      + I.estoque * .16 * Math.sign(g.lunge) - I.qv * .42 - I.vitoria * .05 - .05 * (I.feridoV || 0);   /* r2: ferido curva o tronco */
    let sy = (1 - (mv.agacha || 0)) * (1 - .2 * I.qv) * (1 + .03 * I.vitoria) * (1 - .02 * (I.feridoV || 0));
    if (I.corre > .01 && mv.peso > 1) sy *= 1 - (1 - Math.abs(Math.sin(t * mv.passo[0]))) * .035 * (mv.peso - 1) * I.corre;   /* pisada pesada */
    return {ox, oy, rot, sx:1 + .06 * I.qv, sy};
  }
  function preencher(I, M, t, cw, ch){
    const def = I.def, [bx0, by0, bx1] = def.caixa, esc = cw / (bx1 - bx0), tam = tamPose(def, I.pose), B = corpo(I, t);
    const sx = I.sx * tam * B.sx, sy = I.sy * tam * B.sy, rot = B.rot, cr = Math.cos(rot), srt = Math.sin(rot);
    const ox = B.ox, oy = B.oy;
    const rigD = M.rig.map(r => { const k0 = vizinho(M, r.a); deformSemRig(I, M, r.a[0], r.a[1], k0, t, tmpA); return [tmpA[0], tmpA[1]]; });
    for (let k = 0; k < M.n; k++){
      let x = M.x[k], y = M.y[k];
      deform(I, M, x, y, k, t, tmp);
      let dx = tmp[0], dy = tmp[1];
      for (let q = 0; q < M.rig.length; q++){ const w = M.wr[q][k]; if (w){ dx += (rigD[q][0] - dx) * w; dy += (rigD[q][1] - dy) * w; } }
      x += dx; y += dy;
      x *= sx; y *= sy;
      const rx = x * cr - y * srt, ry = x * srt + y * cr;
      let px = (rx + ox - bx0) * esc, py = (ry + oy - by0) * esc;
      if (I.flip) px = cw - px;
      M.buf[k * 4] = px; M.buf[k * 4 + 1] = py; M.buf[k * 4 + 2] = M.u[k]; M.buf[k * 4 + 3] = M.v[k];
    }
  }
  function vizinho(M, p){
    const i = Math.max(0, Math.min(NX, Math.round((p[0] - M.x[0]) / (M.x[1] - M.x[0])))), j = Math.max(0, Math.min(NY, Math.round((p[1] - M.y[0]) / (M.y[NX + 1] - M.y[0]))));
    return j * (NX + 1) + i;
  }
  function deformSemRig(I, M, x, y, k, t, out){ deform(I, M, x, y, k, t, out); }

  function desenharGL(I, t){
    const cw = I.cv.width, ch = I.cv.height;
    if (glCv.width < cw || glCv.height < ch){ glCv.width = Math.max(glCv.width, cw); glCv.height = Math.max(glCv.height, ch); }
    gl.viewport(0, glCv.height - ch, cw, ch);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(prog.uRes, cw, ch);
    const camadas = [];
    const fade = Math.min(1, (t - I.trocaT) / I.trocaMs);
    if (I.anterior && fade < 1) camadas.push([I.anterior, 1 - fade]);
    camadas.push([I.pose, I.anterior && fade < 1 ? fade : 1]);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    let algum = false;
    for (const [nome, a] of camadas){
      const M = malha(I.def, nome); if (!M) continue;
      if (!M.tex){ M.tex = criarTex(imgs[M.P.k]); M.texW = potLado(imgs[M.P.k].width); M.texH = potLado(imgs[M.P.k].height); }
      preencher(I, M, t, cw, ch);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, M.buf);
      gl.bindTexture(gl.TEXTURE_2D, M.tex);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(prog.uA, a); gl.uniform1f(prog.uFlash, I.flash); gl.uniform3f(prog.uCor, 1, .93, .9);
      luzGL(I, M);
      gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
      algum = true;
      if (M.brilho && a > .5) brilho(I, M, t, cw, a);
    }
    if (!algum) return;
    I.ctx.clearRect(0, 0, cw, ch);
    I.ctx.drawImage(glCv, 0, 0, cw, ch, 0, 0, cw, ch);
  }
  /* brilho aditivo (mão que conjura, lâmina no impacto) */
  function brilho(I, M, t, cw, a){
    const def = I.def, [bx0, by0, bx1] = def.caixa, esc = cw / (bx1 - bx0);
    const idade = t - I.trocaT, pulso = .75 + .25 * Math.sin(t * 9);
    const forca = Math.min(1, idade / .08) * (M.nome === 'impacto' ? Math.max(0, 1 - idade / .45) : 1) * pulso * a;
    if (forca <= .01) return;
    const B = corpo(I, t);
    let cx = (M.brilho.p[0] * I.sx + B.ox - bx0) * esc, cy = (M.brilho.p[1] * I.sy + B.oy - by0) * esc;
    if (I.flip) cx = cw - cx;
    const r = M.brilho.tam * esc * (.8 + .2 * forca) / 2;
    quad[0] = cx - r; quad[1] = cy - r; quad[4] = cx + r; quad[5] = cy - r; quad[8] = cx - r; quad[9] = cy + r; quad[12] = cx + r; quad[13] = cy + r;
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, quad);      /* reaproveita o VBO: só os 4 primeiros vértices */
    gl.bindTexture(gl.TEXTURE_2D, glow);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1f(prog.uA, forca); gl.uniform1f(prog.uFlash, 1); gl.uniform3f(prog.uCor, ...M.brilho.cor); luzGL(null);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /* sem WebGL: desenha a pose inteira com as transformações globais */
  function desenhar2D(I, t){
    const cw = I.cv.width, ch = I.cv.height, def = I.def, P = sprite2dPose(def, I.pose), im = P && imagem(P.k);
    if (!im) return;
    const [bx0, by0, bx1] = def.caixa, esc = cw / (bx1 - bx0), E = def.escala;
    const ax = (P.ancora[0] - P.recorte[0]) * E, ay = (P.ancora[1] - P.recorte[1]) * E;
    const x = I.ctx;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cw, ch);
    if (I.flip){ x.translate(cw, 0); x.scale(-1, 1); }
    const B = corpo(I, t);
    x.translate((B.ox - bx0) * esc, (B.oy - by0 + Math.sin(t * I.mov.resp[0] + I.seed) * -3 * I.mov.resp[1]) * esc);
    x.rotate(B.rot); x.scale(I.sx * esc * tamPose(def, I.pose) * B.sx, I.sy * esc * tamPose(def, I.pose) * B.sy);
    x.drawImage(im, -ax, -ay);
    x.setTransform(1, 0, 0, 1, 0, 0);
  }

  const lim = {};
  function passo(agora){
    raf = 0;
    // A Ascensão cobre o painel 2D. O próximo quadro retoma ao sair.
    if(insts.size && (document.hidden || (typeof A3==='object' && A3?.vivo))){
      raf=requestAnimationFrame(passo); return;
    }
    if (insts.size && pularQuadro(lim, agora, tetoMovel())){ raf = requestAnimationFrame(passo); return; }   /* limite de fps escolhido */
    const t = agora / 1000;
    for (const I of insts){
      if (!I.cv.isConnected){ insts.delete(I); if (I.ro) I.ro.disconnect(); continue; }
      if (I.congela > agora){ I.ult = t; continue; }   /* hit-stop: o canvas mantém o último quadro (o do impacto) */
      const dt = Math.min(.05, Math.max(0, t - (I.ult || t))); I.ult = t;
      /* retorno suave das reações */
      const vol = 1 - Math.exp(-dt * 9);
      I.sx += (I.alvoSx - I.sx) * vol; I.sy += (I.alvoSy - I.sy) * vol;
      const segura = I.segura && I.pedido === 'preparo';   /* r4: preparo do básico: a postura fica até o golpe */
      if (!segura){ I.alvoSx += (1 - I.alvoSx) * (1 - Math.exp(-dt * 6)); I.alvoSy += (1 - I.alvoSy) * (1 - Math.exp(-dt * 6)); }
      I.recuo *= Math.exp(-dt * 7); I.flash *= Math.exp(-dt * 14);
      const rec = I.mov.golpe.rec || 1;
      I.incl += (I.alvoIncl - I.incl) * vol; if (!segura) I.alvoIncl *= Math.exp(-dt * 5 * rec);
      I.queda += (I.morto - I.queda) * (1 - Math.exp(-dt * 4.5));
      I.qv = I.queda * (I.pose === 'derrota' ? .12 : 1);   /* v0.18.1: com a pose pintada de joelhos, o corpo quase não tomba mais */
      I.vitoria += (I.vitAlvo - I.vitoria) * (1 - Math.exp(-dt * 4));
      I.ergue += (((I.pose === 'habilidade' || I.pedido === 'habilidade') ? I.mov.golpe.ergue || 0 : I.pedido === 'impacto' ? (I.mov.golpe.ergue || 0) * .45 : 0) - I.ergue) * (1 - Math.exp(-dt * 6));
      I.asas += ((I.pose === 'habilidade' ? 1 : 0) - I.asas) * (1 - Math.exp(-dt * 4));
      I.vento += ((I.pose === 'avanco' || I.pedido === 'avanco' ? 1 : I.pose === 'impacto' || I.pose === 'preparo' ? .8 : 0) - I.vento) * (1 - Math.exp(-dt * 5));
      I.corre += ((I.pedido === 'avanco' ? (I.pose==='idle'?1:.58) : 0) - I.corre) * (1 - Math.exp(-dt * 10));
      I.estoque *= Math.exp(-dt * 6 * rec);
      I.movimento=!S.settings.fxReduz&&!I.morto;
      I.feridoV = (I.feridoV || 0) + ((I.ferido ? 1 : 0) - (I.feridoV || 0)) * (1 - Math.exp(-dt * 3));
      if (I.movimento && I.pedido === 'idle' && t > (I.fidT || 0)){   /* r2: gesto ocioso a cada 4–9 s (muda o peso, a capa se mexe) */
        if (I.fidT){ I.alvoIncl += (Math.random() < .5 ? -1 : 1) * .03; I.vento = Math.max(I.vento, .45); }
        I.fidT = t + 4 + Math.random() * 5;
      }
      if(I.movimento){
        const passo=t*I.mov.passo[0]+I.seed;
        I.passoCorpo=Math.sin(passo)*I.corre;
        I.torque+=((I.pedido==='preparo'?-.77:I.pedido==='impacto'?1:0)-I.torque)*(1-Math.exp(-dt*19));
        I.pesoCorpo=.023*Math.cos(passo*2)*I.corre+.023*Math.max(0,-I.torque)+.027*I.recuo;
      }
      /* tamanho do canvas acompanha o CSS (densidade até 2x) */
      const r = Math.min(DESEMPENHO.movel ? ((I.inimigo || I.flip) ? DESEMPENHO.resInimigo || 1.25 : 1.5) : 2, window.devicePixelRatio || 1) * (I.res ? I.res() : 1), cw = Math.round((I.cssW != null ? I.cssW : I.cv.clientWidth) * r), ch = Math.round((I.cssH != null ? I.cssH : I.cv.clientHeight) * r);
      if (!cw || !ch) continue;
      if (I.cv.width !== cw || I.cv.height !== ch){ I.cv.width = cw; I.cv.height = ch; }
      if (document.hidden) continue;
      /* r3: figura em repouso desenha em meia cadência (pares/ímpares alternados); agindo, a cada quadro. Chave: DESEMPENHO.meiaOcioso */
      I.quadro = (I.quadro || 0) + 1; if (I.par == null) I.par = Math.random() < .5 ? 0 : 1;
      if (DESEMPENHO.meiaOcioso && I.pedido === 'idle' && I.corre < .02 && I.flash < .03 && Math.abs(I.recuo) < .02 && t - I.trocaT > .4 && !I.morto && (I.quadro + I.par) % 2) continue;
      if (gl) desenharGL(I, t); else desenhar2D(I, t);
    }
    if (insts.size && !raf) raf = requestAnimationFrame(passo);   /* v0.96: nunca dois laços (ver oraculo-fx) */
  }
  function estiloRosto(){
    if (css) return; css = true;
    const st = document.createElement('style');
    st.textContent = Object.keys(SPRITES_2D).filter(k => SPRITES_2D[k].rosto && sprite2dDisponivel(k)).map(k => {
      const d = SPRITES_2D[k], [rx, ry, lado] = d.rosto, P = sprite2dPose(d, 'idle'), E = d.escala;
      const tw = Math.round((P.recorte[2] - P.recorte[0] + 1) * E), th = Math.round((P.recorte[3] - P.recorte[1] + 1) * E);
      return `.sp2d-rosto.r-${k}{background-image:url(${ASSETS_IMG[P.k]});background-size:${(tw / lado * 100).toFixed(1)}% auto;background-position:${((rx - lado / 2) / (tw - lado) * 100).toFixed(1)}% ${((ry - lado / 2) / (th - lado) * 100).toFixed(1)}%}`
        + (d.especial && ASSETS_IMG[d.especial] ? `.ci-splash.r-${k}{background-image:url(${ASSETS_IMG[d.especial]})}` : '');
    }).join('\n');
    document.head.appendChild(st);
  }

  return {
    /* liga um <canvas> a um personagem 2D; devolve o controlador de animação */
    montar(cv, chave, o = {}){
      const def = SPRITES_2D[chave]; if (!def) return null;
      def.id = chave; sprite2dCaixa(def);
      iniciarGL(); estiloRosto();
      const I = {cv, torque:0, fera:chave.replace('inimigo-',''), ctx:cv.getContext('2d'), def, flip:!!o.flip, inimigo:!!o.inimigo, pose:'idle', anterior:null, trocaT:0, trocaMs:.09,
        seed:Math.random() * 6.28, H:sprite2dAltura(def), res:o.res || null, ox:0, oy:0, sx:1, sy:1, alvoSx:1, alvoSy:1, incl:0, alvoIncl:0, recuo:0, flash:0, asas:0, vento:0,
        pedido:'idle', corre:0, estoque:0, mov:movDe(chave), morto:0, queda:0, qv:0, vitAlvo:0, vitoria:0, vitT:0, ergue:0, luz:o.luz || null};
      Object.keys(def.poses).forEach(p => { if (ASSETS_IMG[def.poses[p].k]) imagem(def.poses[p].k); });   /* pose ainda sem imagem: não tenta carregar */
      const ctl = {
        acao(nome, k = 1){
          const t = performance.now() / 1000;
          const mv = I.mov, g = mv.golpe;
          if (nome === 'dano'){ const q = mv.dano * k; I.recuo = q; I.flash = Math.min(.8, .4 + .15 * k); I.alvoSx = 1 - .03 * q; I.alvoSy = 1 + .02 * q; if (k > 1.3) I.alvoIncl = -.05 * Math.min(1.5, k - 1); return ctl; }   /* r2: k = peso do golpe */
          /* v0.17.1: derrota (o corpo desaba e fica caído) e vitória (salto e postura altiva) */
          /* v0.18.1: com a pose pintada (de joelhos / arma erguida) ela entra no lugar da parada; sem ela, só o corpo reage */
          if (nome === 'derrota'){ I.morto = 1; I.vitAlvo = 0; I.vitT = 0; }
          else if (nome === 'vitoria'){ if (I.morto) return ctl; I.vitAlvo = 1; I.vitT = t; I.alvoSy = 1.06; }
          else if (nome === 'reviver'){ I.morto = 0; I.vitAlvo = 0; I.vitT = 0; nome = 'idle'; }
          else if (I.morto) return ctl;   /* caído não ataca nem conjura até reviver */
          else { I.vitAlvo = 0; I.vitT = 0; }
          const pedido = nome; I.pedido = pedido;
          if (!def.poses[nome] || !ASSETS_IMG[def.poses[nome].k] || !sprite2dPose(def, nome)) nome = 'idle';   /* pose sem imagem: fica na parada */
          if (nome !== I.pose){ I.anterior = I.pose; I.pose = nome; I.trocaT = t; I.trocaMs = nome === 'impacto' ? .05 : .1; }
          const falsa = nome !== pedido;   /* sem a pose pintada: a reação do corpo faz o papel dela */
          /* antecipação → execução → impacto → recuperação, no ritmo de cada perfil */
          if (pedido === 'preparo'){ I.alvoSx = 1 + .05 * g.squash; I.alvoSy = 1 - .05 * g.squash; I.alvoIncl = g.prep * (falsa ? 1 : .45); I.segura = k === 2; }   /* r4: k = 2 segura a antecipação */
          else if (pedido === 'impacto'){ I.alvoSx = 1 + .1 * g.squash; I.alvoSy = 1 - .07 * g.squash; I.alvoIncl = .07 * Math.sign(g.lunge || 1); I.flash = .25; if (falsa) I.estoque = 1; }
          else if (pedido === 'habilidade'){ I.alvoSx = .96; I.alvoSy = 1.05; if (falsa){ I.alvoIncl = -.08; I.flash = Math.max(I.flash, .35); } }
          return ctl;
        },
        get pose(){ return I.pose; },
        get mov(){ return I.mov; },
        get estado(){ return {caido:I.morto === 1, queda:I.queda, vitoria:I.vitAlvo === 1, ergue:I.ergue}; },
        corpo(t){ return corpo(I, t == null ? performance.now() / 1000 : t); },
        virar(v){ I.flip = !!v; return ctl; },
        clarao(v){ I.flash = Math.max(I.flash, v); return ctl; },
        congelar(ms){ I.congela = Math.max(I.congela || 0, performance.now() + ms); return ctl; },
        degelar(){ I.congela = 0; return ctl; },
        ferido(v){ I.ferido = !!v; return ctl; },
        luz(L){ I.luz = L || null; return ctl; },
        luzAtual(){ return I.luz; },
        destruir(){ insts.delete(I); if (I.ro) I.ro.disconnect(); }
      };
      /* v0.96: tamanho em CSS guardado pelo ResizeObserver; ler clientWidth em todo quadro forçava recalcular o estilo
         da página inteira (no Oráculo, com ~70 animações de CSS, era o maior custo no celular) */
      if (typeof ResizeObserver === "function"){ I.ro = new ResizeObserver(() => { I.cssW = I.cv.clientWidth; I.cssH = I.cv.clientHeight; }); I.ro.observe(I.cv); }
      insts.add(I);
      if (!raf) raf = requestAnimationFrame(passo);
      return ctl;
    },
    rostoHTML(chave){ estiloRosto(); return `<div class="sp2d-rosto r-${chave}"></div>`; },
    temEspecial(chave){ const d = SPRITES_2D[chave]; return !!(d && d.especial && ASSETS_IMG[d.especial]); },
    usaGL(){ iniciarGL(); return !!gl; },
    ativos(){ return insts.size; }
  };
})();
