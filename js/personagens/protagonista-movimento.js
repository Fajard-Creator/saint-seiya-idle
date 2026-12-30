/* =========================================================
   MOVIMENTO POR CLASSE DO PROTAGONISTA (v0.55 — Adendo V3.1, etapa F)
   Os golpes e as habilidades já vêm da arma (POSE_ARMA) e do kit da classe. Aqui fica o que faltava para que as seis
   classes não se movam igual: postura parada, corrida, esquiva, reação ao golpe e vitória. É uma camada SOMADA à
   animação comum (hades-anim.js), aplicada só ao protagonista (s.classe). Ângulos em radianos, de ajuste visual.
   Convenção (hades-anim.js): braço/perna x < 0 leva a ponta para a frente; z > 0 para o lado esquerdo do herói;
   coluna/cabeça x > 0 inclina para a frente, y > 0 gira para a esquerda.
   ========================================================= */
const PM_S = (a, b, k) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
/* c = {parado (0–1), v (corrida 0–1), esq (0–1 no meio da esquiva), vit (0–1), dn (0–1 golpe recebido), t (tempo)} */
const POSTURA_CLASSE = {
  /* firme e marcial: peito aberto, espada baixa à frente; esquiva em guarda; vitória com a espada ao alto e o punho no peito */
  guerreiro(add, c){
    const p = c.parado;
    add('coluna', -.04 * p); add('cabeca', -.03 * p); add('coxaE', -.06 * p, 0, .05 * p); add('coxaD', .04 * p, 0, -.05 * p);
    add('bracoD', -.22 * p, 0, .06 * p); add('antebracoD', -.32 * p);
    add('bracoD', -.25 * c.v); add('antebracoD', -.2 * c.v); add('coluna', .04 * c.v);
    add('coluna', .3 * c.esq); add('bracoD', -.6 * c.esq); add('antebracoD', -.7 * c.esq); add('coxaE', -.4 * c.esq); add('canelaE', .5 * c.esq);   /* esquiva em guarda */
    add('bracoE', -1.05 * c.vit, 0, -.45 * c.vit); add('antebracoE', -1.65 * c.vit);   /* punho no peito, saudação */
  },
  /* peso e proteção: base larga, joelhos dobrados, escudo à frente; corre curvado atrás do escudo; esquiva = bloqueio */
  tanque(add, c){
    const p = c.parado, r = .02 * Math.sin(c.t * 1.1);
    add('coxaE', -.1 * p, 0, .14 * p); add('coxaD', -.06 * p, 0, -.14 * p); add('canelaE', .2 * p); add('canelaD', .16 * p);
    add('coluna', (.1 + r) * p); add('cabeca', -.08 * p); add('raiz', 0, -.12 * p);
    add('bracoE', -.5 * p, 0, -.05 * p); add('antebracoE', -.95 * p); add('bracoD', -.1 * p, 0, -.08 * p);
    add('coluna', .1 * c.v); add('bracoE', -.45 * c.v); add('antebracoE', -.85 * c.v);
    add('bracoE', -1.15 * c.esq, 0, -.2 * c.esq); add('antebracoE', -1.2 * c.esq); add('coluna', .25 * c.esq); add('coxaE', -.35 * c.esq); add('canelaE', .5 * c.esq);
    add('coluna', .2 * c.dn); add('cabeca', .12 * c.dn);   /* cede menos ao apanhar */
    add('bracoE', -1.5 * c.vit, 0, .45 * c.vit); add('antebracoE', -.4 * c.vit);
  },
  /* leve e ágil: agachado, balanço curto, lâminas à frente; corre inclinado com os braços para trás; esquiva encolhida */
  assassino(add, c){
    const p = c.parado, b = Math.sin(c.t * 4.2);
    add('coxaE', -.28 * p); add('coxaD', -.18 * p); add('canelaE', .5 * p + .04 * b * p); add('canelaD', .4 * p + .04 * b * p); add('peE', -.18 * p); add('peD', -.16 * p);
    add('coluna', .24 * p); add('cabeca', -.18 * p); add('raiz', 0, .2 * p);
    add('bracoE', -.45 * p, 0, -.1 * p); add('antebracoE', -.95 * p); add('bracoD', -.5 * p, 0, .1 * p); add('antebracoD', -.9 * p);
    add('coluna', .24 * c.v); add('cabeca', -.2 * c.v); add('bracoE', .75 * c.v); add('bracoD', .75 * c.v); add('antebracoE', .25 * c.v); add('antebracoD', .25 * c.v);
    add('coluna', .55 * c.esq); add('coxaE', -.8 * c.esq); add('coxaD', -.7 * c.esq); add('canelaE', 1.1 * c.esq); add('canelaD', 1.05 * c.esq); add('cabeca', .3 * c.esq);
    add('coxaE', -.9 * c.vit); add('canelaE', 1.2 * c.vit); add('canelaD', .4 * c.vit); add('coluna', .25 * c.vit);
    add('bracoE', -1.15 * c.vit, 0, -.55 * c.vit); add('bracoD', -1.15 * c.vit, 0, .55 * c.vit); add('antebracoE', -.9 * c.vit); add('antebracoD', -.9 * c.vit);
  },
  /* tiro: corpo de lado, arco baixo e pronto, olhar à frente; corre com o arco firme; vitória com o arco ao alto */
  arqueiro(add, c){
    const p = c.parado;
    add('raiz', 0, .32 * p); add('coluna', .02 * p, -.14 * p); add('cabeca', 0, -.2 * p);
    add('coxaE', -.12 * p, 0, .06 * p); add('coxaD', .1 * p, 0, -.04 * p); add('canelaE', .12 * p);
    add('bracoE', -.35 * p, 0, .18 * p); add('antebracoE', -.2 * p); add('bracoD', -.15 * p, 0, -.06 * p); add('antebracoD', -.55 * p);
    add('bracoE', -.25 * c.v); add('coluna', .1 * c.v);
    add('raiz', 0, .5 * c.esq); add('coluna', .3 * c.esq); add('coxaE', -.5 * c.esq); add('canelaE', .7 * c.esq);
    add('bracoE', -2.55 * c.vit, 0, .25 * c.vit); add('antebracoE', -.1 * c.vit); add('cabeca', -.25 * c.vit);
  },
  /* conjuração: mão esquerda em gesto arcano diante do peito (gira devagar), postura ereta; esquiva com os braços abertos */
  mago(add, c){
    const p = c.parado, g = Math.sin(c.t * 1.7);
    add('coluna', -.05 * p); add('cabeca', -.06 * p);
    add('bracoE', (-.85 + .05 * g) * p, 0, -.25 * p); add('antebracoE', -1.15 * p); add('maoE', .3 * p, .4 * g * p);
    add('bracoE', -.35 * c.v, 0, .25 * c.v); add('antebracoE', -.6 * c.v); add('coluna', -.04 * c.v);
    add('bracoE', 0, 0, .95 * c.esq); add('bracoD', 0, 0, -.95 * c.esq); add('coluna', -.2 * c.esq); add('cabeca', -.2 * c.esq);
    add('bracoE', -2.4 * c.vit, 0, .4 * c.vit); add('antebracoE', -.2 * c.vit); add('cabeca', -.3 * c.vit); add('coluna', -.15 * c.vit);
  },
  /* suporte: calma, cabeça um pouco baixa, mão esquerda junto ao peito; corre com a mão no peito; vitória com a mão aberta */
  curandeiro(add, c){
    const p = c.parado, r = .03 * Math.sin(c.t * .9);
    add('cabeca', (.12 + r) * p); add('coluna', .03 * p);
    add('bracoE', -.55 * p, 0, -.32 * p); add('antebracoE', -1.45 * p); add('maoE', .2 * p);
    add('bracoE', -.4 * c.v, 0, -.25 * c.v); add('antebracoE', -1.2 * c.v);
    add('coluna', .15 * c.esq); add('bracoE', -.6 * c.esq, 0, -.3 * c.esq); add('antebracoE', -1.1 * c.esq);
    add('bracoE', -1.6 * c.vit, 0, .9 * c.vit); add('antebracoE', -.15 * c.vit);
  },
};
/* chamada no fim de poseHadesAlvo: s = estado da animação, v = corrida, gd = guarda */
function posturaClasse(add, s, v, gd){
  const f = s.classe && POSTURA_CLASSE[s.classe]; if (!f) return;
  const livre = s.estado === 'livre', t = s.t || 0;
  const c = {t:s.tempo || 0, v:livre ? v : 0, parado:livre ? (1 - Math.min(1, v * 3)) * (1 - .6 * (gd || 0)) : 0,
    esq:s.estado === 'esq' ? Math.sin(Math.PI * Math.min(1, t / .36)) : 0, vit:s.estado === 'vitoria' ? PM_S(0, .5, t) : 0, dn:Math.min(1, s.dano || 0)};
  f(add, c);
  /* v0.90: a finalização (3º golpe) exagera a pose da classe — investida funda, golpe no chão, salto para trás no tiro */
  const fin = s.estado === 'golpe' && s.combo === 2 && !s.coreo && POSE_FINAL[s.classe];
  if (fin) fin(add, Math.sin(Math.PI * Math.max(0, Math.min(1, s.k || 0))));
}
/* e = envelope 0→1→0 ao longo do golpe. Ângulos de ajuste visual. */
const POSE_FINAL = {
  guerreiro(add, e){ add('coxaE', -.38 * e); add('canelaE', .32 * e); add('coxaD', .22 * e); add('coluna', .22 * e); add('raiz', 0, -.15 * e); },
  tanque(add, e){ add('coluna', .38 * e); add('coxaE', -.32 * e, 0, .1 * e); add('coxaD', -.3 * e, 0, -.1 * e); add('canelaE', .5 * e); add('canelaD', .5 * e); add('cabeca', -.2 * e); },
  assassino(add, e){ add('coluna', .42 * e); add('coxaE', -.45 * e); add('coxaD', -.2 * e); add('canelaE', .65 * e); add('canelaD', .45 * e); add('raiz', 0, .35 * e); },
  arqueiro(add, e){ add('coluna', -.16 * e); add('cabeca', -.08 * e); add('raiz', 0, .3 * e); add('coxaD', .18 * e); add('canelaE', .15 * e); },
  mago(add, e){ add('coluna', -.14 * e); add('cabeca', -.18 * e); add('bracoE', -.9 * e, 0, .35 * e); add('antebracoE', .4 * e); },
  curandeiro(add, e){ add('coluna', -.1 * e); add('cabeca', -.2 * e); add('bracoE', -1.3 * e, 0, .2 * e); add('antebracoE', .3 * e); },
};
