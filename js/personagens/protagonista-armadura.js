/* =========================================================
   ARMADURA DO PROTAGONISTA (v0.52–v0.54 — Adendo V3.1, etapa E)
   Seis Estágios da Armadura (Comum → Mítico; NÃO é raridade) com troca REAL de forma, não só de cor:
   couro → couro reforçado → bronze → aço com ouro → ouro → celestial (runas na cor do elemento).
   As 8 peças são geradas sob medida para o corpo escolhido: cada anel é medido na própria malha (altura, porte, tipo
   de corpo), então a armadura serve em qualquer aparência. Cada peça é rígida no seu osso (pesos 1), com os mesmos
   ossos do Hades. Transmog: cada peça pode mostrar qualquer estágio já liberado, ou ficar oculta.
   v0.54: a ESTRUTURA muda por classe (PA_CLASSE: 6 × 6 estágios = 36 combinações) e cada ELEMENTO tem tecidos e um ornamento
   próprios (PA_ELEM: 8 tratamentos).
   Formas e cores são de ajuste visual; os bônus de atributo ficam em PROT_CFG.estagios (provisórios).
   ========================================================= */
const PA_EST = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
/* cores por estágio: couro, metal, friso (ouro/latão) */
const PA_COR = [
  {couro:0x4b3122, metal:0x6a4a30, friso:0x8a6a44},
  {couro:0x3d2a1c, metal:0x7c5836, friso:0xb08240},
  {couro:0x35241a, metal:0xb5793a, friso:0xe0b060},
  {couro:0x2e211a, metal:0x8c7a66, friso:0xd8b25a},   /* v1.06: aço envelhecido quente (era cinza-azulado) */
  {couro:0x4a1820, metal:0xd6a640, friso:0xfff0c0},
  {couro:0x2a1214, metal:0xe9e4d6, friso:0xffd978},   /* v1.06: couro vinho (era azul-violeta) */
];
/* filho de cada osso (para o eixo do segmento); mão, pé e cabeça usam uma ponta calculada */
const PA_FILHO = {raiz:'coluna', coluna:'peito', peito:'pescoco', pescoco:'cabeca', bracoE:'antebracoE', bracoD:'antebracoD',
  antebracoE:'maoE', antebracoD:'maoD', coxaE:'canelaE', coxaD:'canelaD', canelaE:'peE', canelaD:'peD', ombroE:'bracoE', ombroD:'bracoD'};

function paConstrutor(T){
  const B = {T, pos:[], cor:[], osso:[], capa:[], pesoCapa:null, g:{couro:[], metal:[], friso:[], brilho:[]}, c:new T.Color()};
  B.v = (p, o, cor) => { B.pos.push(p.x, p.y, p.z); B.osso.push(o); B.capa.push(B.pesoCapa ? B.pesoCapa(p) : 0); B.c.setHex(cor).convertSRGBToLinear(); B.cor.push(B.c.r, B.c.g, B.c.b); return B.pos.length / 3 - 1; };
  /* liga anéis consecutivos (listas de pontos do mesmo tamanho) em quadriláteros; fecha a volta se 'volta' */
  B.faixa = (aneis, o, cor, tipo, volta) => {
    const ids = aneis.map(a => a.map(p => B.v(p, o, cor))), G = B.g[tipo];
    for (let j = 0; j + 1 < ids.length; j++){ const A = ids[j], C = ids[j + 1], n = A.length;
      for (let i = 0; i < (volta ? n : n - 1); i++){ const i2 = (i + 1) % n; G.push(A[i], C[i], C[i2], A[i], C[i2], A[i2]); } }
  };
  return B;
}
/* ---------- medidas da malha (por forma) ---------- */
function paMedidor(T, P, Bp){
  const D = p3Dados(), X = PROT3D, c = D.partes.corpo, nome = X.ossos.map(o => o.n), bi = n => nome.indexOf(n);
  const prim = new Int16Array(c.n).fill(-1);
  for (let i = 0; i < c.n; i++){ const k = (c.ini + i) * 4; if (D.pes[k] >= 140) prim[i] = D.idx[k]; }
  const V = n => new T.Vector3(...Bp[bi(n)]);
  const ponta = n => {   /* ponta do osso (filho, ou estimada) */
    if (PA_FILHO[n]) return V(PA_FILHO[n]);
    const L = n.slice(-1);
    if (n.startsWith('mao')) return V(n).add(V(n).sub(V('antebraco' + L)).multiplyScalar(.42));
    if (n.startsWith('pe')) return V(n).add(new T.Vector3(0, -V(n).y + .02, .2));
    if (n === 'cabeca') return V(n).add(new T.Vector3(0, .34, 0));
    return V(n).add(new T.Vector3(0, .1, 0));
  };
  /* seção do corpo em volta de um eixo: centro e meios-eixos (e1 ≈ lado, e2 ≈ frente) na fração t do segmento */
  function secao(ossos, a, b, t, w = .07, ref2){
    const d = b.clone().sub(a), len = d.length() || 1; d.divideScalar(len);
    const X = new T.Vector3(1, 0, 0), e1 = X.clone().sub(d.clone().multiplyScalar(X.dot(d))); if (e1.lengthSq() < 1e-4) e1.set(0, 0, 1); e1.normalize();
    const R = ref2 || new T.Vector3(0, 0, 1), e2 = R.clone().sub(d.clone().multiplyScalar(R.dot(d))).sub(e1.clone().multiplyScalar(R.dot(e1)));
    if (e2.lengthSq() < 1e-4) e2.crossVectors(d, e1); e2.normalize();
    const ids = ossos.map(bi); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, n = 0; const q = new T.Vector3();
    for (let i = 0; i < c.n; i++){ if (!ids.includes(prim[i])) continue; const k = (c.ini + i) * 3; q.set(P[k], P[k + 1], P[k + 2]).sub(a);
      const tt = q.dot(d) / len; if (tt < t - w || tt > t + w) continue; const u = q.dot(e1), v = q.dot(e2);
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; n++; }
    if (n < 4){ u0 = v0 = -.05; u1 = v1 = .05; }
    const cen = a.clone().addScaledVector(d, t * len).addScaledVector(e1, (u0 + u1) / 2).addScaledVector(e2, (v0 + v1) / 2);
    return {c:cen, e1, e2, d, r1:(u1 - u0) / 2, r2:(v1 - v0) / 2, len};
  }
  const seg = (n, t, w, ref2) => secao(n === 'peE' || n === 'peD' ? [n] : [n], V(n), ponta(n), t, w, ref2);
  /* tronco: eixo vertical, medido em alturas absolutas */
  const TRONCO = ['raiz', 'coluna', 'peito'];
  const tronco = y => { const a = new T.Vector3(0, y - .5, 0), b = new T.Vector3(0, y + .5, 0); return secao(TRONCO, a, b, .5, .025); };
  const cab = y => { const a = new T.Vector3(0, y - .5, V('cabeca').z), b = new T.Vector3(0, y + .5, V('cabeca').z); return secao(['cabeca'], a, b, .5, .02); };
  let topo = 0; { const ib = bi('cabeca'); for (let i = 0; i < c.n; i++) if (prim[i] === ib && P[(c.ini + i) * 3 + 1] > topo) topo = P[(c.ini + i) * 3 + 1]; }
  return {V, ponta, seg, tronco, cab, topo, bi};
}
/* ponto de um anel elíptico (ângulo a: 0 = +e1 (lado esquerdo do herói), 90° = frente) com expoente de "quadratura" */
function paAnel(T, s, k, a0, a1, n, ex = 2){
  const out = [];
  for (let i = 0; i < n; i++){ const a = a0 + (a1 - a0) * i / (n - 1), ca = Math.cos(a), sa = Math.sin(a);
    const f = x => Math.sign(x) * Math.pow(Math.abs(x), 2 / ex);
    out.push(s.c.clone().addScaledVector(s.e1, f(ca) * s.r1 * k).addScaledVector(s.e2, f(sa) * s.r2 * k)); }
  return out;
}
const PA_V = Math.PI * 2;
/* anel com folga: k = escala relativa, mais espessura fixa (unidades do modelo) */
const paK = (s, folga, esp) => 1 + folga + esp / Math.max(.03, (s.r1 + s.r2) / 2);

/* ---------- estrutura por CLASSE (6 classes × 6 estágios = 36 combinações) ----------
   metal: estágio em que peito, botas e braçadeiras viram metal (9 = nunca: túnica); grosso: espessura das placas;
   ombro: escala da ombreira [esquerda, direita] (0 = sem); cabeca: elmo, elmoLeve, capuz ou diadema;
   saia: abas, curta ou tunica; capa: comprimento relativo; extra: peça própria da classe. Tudo de ajuste visual. */
const PA_CLASSE = {
  guerreiro: {metal:2, grosso:1,   ombro:[1, 1],       camadas:0, cabeca:'elmo',     saia:'abas',   capa:1,   extra:null},
  tanque:    {metal:1, grosso:1.4, ombro:[1.22, 1.22], camadas:1, cabeca:'elmo',     saia:'abas',   capa:1.05, extra:'escudo', fechado:true},
  assassino: {metal:4, grosso:.75, ombro:[0, .8],      camadas:0, cabeca:'capuz',    saia:'curta',  capa:.42, extra:'mascara'},
  arqueiro:  {metal:4, grosso:.85, ombro:[1.1, 0],     camadas:0, cabeca:'elmoLeve', saia:'curta',  capa:.6,  extra:'aljava'},
  mago:      {metal:9, grosso:.9,  ombro:[.62, .62],   camadas:0, cabeca:'diadema',  saia:'tunica', capa:1.15, extra:'gola'},
  curandeiro:{metal:9, grosso:.9,  ombro:[.55, .55],   camadas:0, cabeca:'capuz',    saia:'tunica', capa:1,   extra:'faixa', claro:true},
};
/* ---------- tratamento por ELEMENTO (8): cor dos tecidos e da crina, e um ornamento próprio do Raro em diante ---------- */
const PA_ELEM = {
  fogo:    {pano:0x6e1a10, crina:0xd8401a, orn:0xff7a2a, motivo:'chamas'},
  agua:    {pano:0x163a58, crina:0x2f8fd8, orn:0x58b8f0, motivo:'ondas'},
  gelo:    {pano:0x2a4660, crina:0xbfe6ff, orn:0xd8f4ff, motivo:'cristais'},
  natureza:{pano:0x2a4418, crina:0x5e9a34, orn:0x6aa83a, motivo:'folhas'},
  terra:   {pano:0x4a3a2a, crina:0x9a6b3c, orn:0x8a7660, motivo:'blocos'},
  metal:   {pano:0x34363e, crina:0x9aa0aa, orn:0xc8ccd4, motivo:'cravos'},
  luz:     {pano:0xcbb88a, crina:0xfff0b0, orn:0xfff0b0, motivo:'raios'},
  sombra:  {pano:0x1a1424, crina:0x4a2a5a, orn:0x6a44a8, motivo:'farrapos'},
};
const paPerfil = (cls, el) => ({C:PA_CLASSE[cls] || PA_CLASSE.guerreiro, E:PA_ELEM[el] || PA_ELEM.fogo, el});
const paTecido = P => P.C.claro ? 0xe4dac2 : P.E.pano;
/* o elmo, o elmo leve e o capuz escondem o cabelo; o diadema não */
const paCobreCabelo = (vis, cls) => !!(vis && vis.elmo >= 1) && (PA_CLASSE[cls] || PA_CLASSE.guerreiro).cabeca !== 'diadema';

/* ---------- peças ---------- */
function paBotas(B, M, L, e, P){
  const cor = PA_COR[e], ob = M.bi('canela' + L), op = M.bi('pe' + L), g = P.C.grosso;
  const tubo = (ts, tipo, c, a0 = 0, a1 = PA_V, folga = .07, esp = .012) => B.faixa(ts.map(t => { const s = M.seg('canela' + L, t, .06); return paAnel(B.T, s, paK(s, folga * g, esp * g), a0, a1, 18); }), ob, c, tipo, a1 - a0 >= PA_V - .01);
  if (e === 0){ [.93, .84, .75].forEach(t => tubo([t - .018, t + .018], 'couro', cor.couro)); }
  else if (e < P.C.metal){   /* botas de couro (classes leves e túnicas): mais altas a cada estágio, com frisos do épico em diante */
    tubo([.98, .8, .55, .42, .3].slice(0, 3 + Math.min(2, e - 1)), 'couro', cor.couro);
    if (e >= 3) tubo([.42, .45], 'friso', cor.friso, 0, PA_V, .1, .016);
    if (e >= 5) tubo([.6, .62], 'brilho', 0xffffff, 0, PA_V, .11, .016);
  }
  else { const fr = e >= 3 ? [-.35, Math.PI + .35] : [-.15, Math.PI + .15];
    tubo([.98, .1], 'couro', cor.couro, 0, PA_V, .05, .006);   /* forro */
    tubo([.97, .8, .6, .4, .2, .06], 'metal', cor.metal, fr[0], fr[1], .1, .018);
    if (e >= 3){ tubo([.95, .985], 'friso', cor.friso, fr[0], fr[1], .14, .02); tubo([.05, .09], 'friso', cor.friso, fr[0], fr[1], .14, .02); }
    if (e >= 4) [.35, .55].forEach(t => tubo([t, t + .025], 'friso', cor.friso, fr[0], fr[1], .15, .02));
    if (e >= 5) tubo([.7, .73], 'brilho', 0xffffff, fr[0], fr[1], .16, .02);
    /* joelheira */
    const jo = [-.06, -.02, .03, .08].map((t, j) => { const s = M.seg('canela' + L, t, .05); return paAnel(B.T, s, paK(s, (.12 + .05 * Math.sin(j / 3 * Math.PI)) * g, .02 * g), .35, Math.PI - .35, 9); });
    B.faixa(jo, ob, e >= 4 ? cor.friso : cor.metal, e >= 4 ? 'friso' : 'metal', false);
  }
  /* pé: tira (comum) ou sapato/sabaton (do incomum em diante) — eixo do pé, segunda referência = para cima */
  const up = new B.T.Vector3(0, 1, 0), metal = e >= P.C.metal;
  const pe = (ts, tipo, c, folga, esp) => B.faixa(ts.map(t => { const s = M.seg('pe' + L, t, .1, up); return paAnel(B.T, s, paK(s, folga, esp), -.25, Math.PI + .25, 12); }), op, c, tipo, false);
  if (e === 0) pe([.35, .45], 'couro', cor.couro, .08, .008);
  else pe([.05, .3, .55, .8], metal ? 'metal' : 'couro', metal ? cor.metal : cor.couro, .08, .012);
}
function paManoplas(B, M, L, e, P){
  const cor = PA_COR[e], o = M.bi('antebraco' + L), sx = L === 'E' ? 0 : Math.PI, g = P.C.grosso;
  const tubo = (ts, tipo, c, a0 = 0, a1 = PA_V, folga = .08, esp = .012) => B.faixa(ts.map(t => { const s = M.seg('antebraco' + L, t, .06); return paAnel(B.T, s, paK(s, folga * g, esp * g), a0, a1, 16); }), o, c, tipo, a1 - a0 >= PA_V - .01);
  if (e === 0){ [.9, .8].forEach(t => tubo([t - .02, t + .02], 'couro', cor.couro)); return; }
  if (e < P.C.metal){   /* braçadeira de couro; nas túnicas, punho de tecido largo */
    if (P.C.saia === 'tunica') tubo([.98, .85, .7], 'couro', paTecido(P), 0, PA_V, .16, .014);
    else tubo([.97, .8, .55], 'couro', cor.couro);
    if (e >= 3) tubo([.96, .99], 'friso', cor.friso, 0, PA_V, P.C.saia === 'tunica' ? .2 : .14, .018);
    if (e >= 5) tubo([.75, .78], 'brilho', 0xffffff, 0, PA_V, .2, .018);
    return; }
  tubo([.98, .75, .5, .3], 'metal', cor.metal, 0, PA_V, .1, .016);
  if (e >= 3){ tubo([.96, .99], 'friso', cor.friso, 0, PA_V, .14, .018);
    /* placa nas costas da mão */
    const om = M.bi('mao' + L), mao = [.05, .3, .55].map(t => { const s = M.seg('mao' + L, t, .12); return paAnel(B.T, s, paK(s, .12, .01), sx - 1.1, sx + 1.1, 7); });
    B.faixa(mao, om, cor.metal, 'metal', false); }
  if (e >= 4) B.faixa([.22, .12, .04].map((t, j) => { const s = M.seg('antebraco' + L, t, .05); return paAnel(B.T, s, paK(s, .12 + j * .12, .02), sx - 1.3, sx + 1.3, 9); }), o, cor.friso, 'friso', false);
  if (e >= 5) tubo([.6, .63], 'brilho', 0xffffff, 0, PA_V, .16, .02);
}
/* túnica (mago, curandeiro): quadril no osso da raiz e uma saia aberta dos lados do corpo — a metade esquerda vai com a
   coxa esquerda e a direita com a direita, então ao correr a saia abre em fenda (frente e costas) em vez de atravessar a perna */
function paTunica(B, M, e, P, quiton){
  const cor = PA_COR[e], o = M.bi('raiz'), y0 = M.V('coluna').y + .02, yq = M.V('coxaE').y, pano = quiton ? paLinho(B.T, P) : paTecido(P), V = B.T.Vector3;
  const anel = (y, folga) => { const s = M.tronco(y); return paAnel(B.T, s, paK(s, folga, .012), 0, PA_V, 22, 2.2); };
  B.faixa([y0, (y0 + yq) / 2, yq].map((y, i) => anel(y, .06 + .05 * i)), o, pano, 'couro', true);
  const coxa = M.seg('coxaE', .15, .08), sq0 = M.tronco(yq), kq = 1.12, joelho = M.V('canelaE').y, pe = M.V('peE').y;
  /* do joelho (comum) ao meio da canela (mítico); o quíton (v0.87) acaba no meio da coxa, por baixo das abas */
  const fundo = quiton ? yq + (joelho - yq) * .55 : joelho + .04 + ((joelho + pe) / 2 - joelho - .04) * e / 5;
  const ya = (y0 + yq) / 2, ys = [0, .25, .5, .75, 1].map(f => ya + (fundo - ya) * f);
  /* largura medida pelas coxas (o tronco sozinho deixaria a saia por dentro das pernas) */
  const sq = Object.assign({}, sq0, {r1:Math.abs(M.V('coxaE').x - sq0.c.x) + coxa.r1 + .02, r2:Math.max(sq0.r2, coxa.r2 * 1.25) + .02});
  const meia = (a0, a1) => ys.map((y, j) => paAnel(B.T, Object.assign({}, sq, {c:new V(sq.c.x, y, sq.c.z)}), (quiton ? .98 : kq) * (1 + (quiton ? .14 : .3) * j / 4), a0, a1, 12, 2.2));
  [['E', -Math.PI / 2, Math.PI / 2], ['D', Math.PI / 2, Math.PI * 1.5]].forEach(([L, a0, a1]) => { const oc = M.bi('coxa' + L), an = meia(a0, a1);
    B.faixa(an, oc, pano, 'couro', false);
    if (e >= 3){ const u = an[an.length - 1]; B.faixa([u, u.map(p => p.clone().add(new V(0, .025, 0)))], oc, cor.friso, 'friso', false); }
    if (e >= 5){ const u = an[an.length - 2]; B.faixa([u.map(p => p.clone().add(new V(0, -.006, 0))), u.map(p => p.clone().add(new V(0, .01, 0)))], oc, 0xffffff, 'brilho', false); } });
}
/* v0.87 (capricho do protagonista): linho do quíton, claro e levemente tingido pelo elemento — antes o estágio Comum
   das classes de armadura era só correias sobre o corpo (parecia sem roupa ao lado dos heróis) */
function paLinho(T, P){ const c = new T.Color(0xb3a586), t = new T.Color(paTecido(P)); return c.lerp(t, .18).getHex(); }
function paCinto(B, M, e, P){
  if (P.C.saia === 'tunica') paTunica(B, M, e, P);
  else paTunica(B, M, e, P, true);   /* v0.87: quíton de linho por baixo das abas, em todo estágio */
  const cor = PA_COR[e], o = M.bi('raiz'), y0 = M.V('coluna').y + .02, alto = [.035, .045, .05, .06, .075, .075][e], metal = e >= P.C.metal;
  const anel = (y, folga, esp) => { const s = M.tronco(y); return paAnel(B.T, s, paK(s, folga, esp), 0, PA_V, 22, 2.4); };
  const fc = P.C.saia === 'tunica' ? .14 : .05;
  B.faixa([anel(y0 - alto, fc, .012), anel(y0, fc, .012)], o, metal ? cor.metal : cor.couro, metal ? 'metal' : 'couro', true);
  if (e >= 3){ B.faixa([anel(y0 - alto - .006, fc + .03, .016), anel(y0 - alto + .008, fc + .03, .016)], o, cor.friso, 'friso', true);
    B.faixa([anel(y0 - .008, fc + .03, .016), anel(y0 + .006, fc + .03, .016)], o, cor.friso, 'friso', true); }
  /* abas (pteruges): pendem do cinto e abrem para fora; curtas nas classes leves, nenhuma na túnica */
  const curta = P.C.saia === 'curta', nAbas = P.C.saia === 'tunica' ? 0 : [4, 4, 8, 10, 12, 12][e] - (curta ? 2 : 0), comp = [.12, .16, .2, .24, .3, .32][e] * (curta ? .6 : P.C.grosso > 1 ? 1.12 : 1);
  if (nAbas > 0){ const s = M.tronco(y0 - alto), k = paK(s, .07 * P.C.grosso, .014), W = PA_V / nAbas * .42;
    for (let i = 0; i < nAbas; i++){ const a = Math.PI / 2 + PA_V * i / nAbas;
      const topo = paAnel(B.T, s, k, a - W, a + W, 3), out = s.e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(s.e2, Math.sin(a)).normalize();
      const linhas = [0, .5, 1].map(f => topo.map(p => p.clone().add(new B.T.Vector3(0, -comp * f, 0)).addScaledVector(out, .06 * f * f)));
      B.faixa(linhas, o, e >= 4 ? cor.metal : cor.couro, e >= 4 ? 'metal' : 'couro', false);
      if (e >= 3) B.faixa([linhas[2], linhas[2].map(p => p.clone().add(new B.T.Vector3(0, -.015, 0)))], o, cor.friso, 'friso', false); } }
  if (e >= 5){ const s = M.tronco(y0 - alto / 2); const f = s.c.clone().addScaledVector(s.e2, s.r2 * paK(s, fc + .05, .02));
    B.faixa([0, .5, 1].map(r => paAnel(B.T, {c:f, e1:s.e1, e2:new B.T.Vector3(0, 1, 0), r1:.035 * r, r2:.035 * r}, 1, 0, PA_V, 12)), o, 0xffffff, 'brilho', true); }
}
function paPeitoral(B, M, e, P){
  const cor = PA_COR[e], yb = M.V('coluna').y + .03, yt = M.V('pescoco').y - .075, op = M.bi('peito'), oc = M.bi('coluna'), g = P.C.grosso, tunica = P.C.saia === 'tunica';
  const metal = e >= P.C.metal;
  const anel = (y, folga, esp, a0 = 0, a1 = PA_V) => { const s = M.tronco(y); return paAnel(B.T, s, paK(s, folga * g, esp * g), a0, a1, 26, metal ? 2.6 : 2.2); };
  const osso = y => y > M.V('peito').y ? op : oc;
  /* v0.87: o estágio Comum também tem colete de couro (antes eram só duas correias) */
  const N = 9, ys = Array.from({length:N}, (_, i) => yb + (yt - yb) * i / (N - 1));
  /* duas metades (coluna embaixo, peito em cima) para dobrar no tronco */
  const meio = Math.floor(N / 2);
  const tipo = metal ? 'metal' : 'couro', c = metal ? cor.metal : tunica ? paTecido(P) : cor.couro, fo = tunica ? .05 : .07;
  B.faixa(ys.slice(0, meio + 1).map(y => anel(y, fo, .016)), oc, c, tipo, true);
  B.faixa(ys.slice(meio).map(y => anel(y, fo, .016)), op, c, tipo, true);
  if (e >= 3){ B.faixa([anel(yt - .012, fo + .03, .02), anel(yt + .004, fo + .03, .02)], op, cor.friso, 'friso', true);
    B.faixa([anel(yb - .004, fo + .03, .02), anel(yb + .012, fo + .03, .02)], oc, cor.friso, 'friso', true);
    /* quilha central na frente (placas) ou faixa bordada (túnica) */
    const q = ys.map(y => { const s = M.tronco(y), k = paK(s, fo * g, .016 * g); return [-.035, 0, .035].map(da => { const p = paAnel(B.T, s, k, Math.PI / 2 + da, Math.PI / 2 + da, 2, 2.6)[0];
      return da === 0 && !tunica ? p.addScaledVector(s.e2, .012) : p.addScaledVector(s.e2, .003); }); });
    B.faixa(q.slice(0, meio + 1), oc, cor.friso, 'friso', false); B.faixa(q.slice(meio), op, cor.friso, 'friso', false); }
  if (e >= 4 && metal) [.18, .32].forEach(f => { const y = yb + (yt - yb) * f; B.faixa([anel(y - .008, .09, .02), anel(y + .008, .09, .02)], osso(y), cor.friso, 'friso', true); });
  if (e >= 5){ const y = M.V('peito').y + .1, s = M.tronco(y), f = s.c.clone().addScaledVector(s.e2, s.r2 * paK(s, (fo + .02) * g, .02 * g));
    const z = new B.T.Vector3(0, 1, 0);
    B.faixa([.6, .8, 1].map(r => paAnel(B.T, {c:f, e1:s.e1, e2:z, r1:.06 * r, r2:.06 * r}, 1, 0, PA_V, 16)), op, 0xffffff, 'brilho', true); }
}
function paOmbreiras(B, M, L, e, P){
  const esc = P.C.ombro[L === 'E' ? 0 : 1]; if (!esc) return;
  const cor = PA_COR[e], o = M.bi('braco' + L), sx = L === 'E' ? 0 : Math.PI, camadas = Math.min(4, [1, 1, 1, 2, 3, 3][e] + (e >= 2 ? P.C.camadas : 0));
  const metal = e >= P.C.metal, tipo = metal ? 'metal' : 'couro', c = metal ? cor.metal : P.C.saia === 'tunica' ? paTecido(P) : cor.couro;
  for (let k = 0; k < camadas; k++){
    const ts = [-.4, -.26, -.1, .05, .2].map(t => t + k * .11);
    const an = ts.map((t, j) => { const s = M.seg('braco' + L, Math.max(0, t), .08); const f = .55 + .55 * Math.sin(Math.min(1, (j + .6) / 4) * Math.PI / 2) + k * .06;
      const s2 = Object.assign({}, s, {c:s.c.clone().addScaledVector(s.d, Math.min(0, t) * s.len)}); return paAnel(B.T, s2, paK(s2, f * .85 * esc, .022 * P.C.grosso), sx - 1.85, sx + 1.85, 13); });
    B.faixa(an, o, c, tipo, false);
    if (e >= 3) B.faixa([an[an.length - 1], an[an.length - 1].map(p => p.clone().add(new B.T.Vector3(0, -.014, 0)))], o, cor.friso, 'friso', false);
  }
  if (e >= 4 && esc >= 1){   /* barbatana de ouro no alto da ombreira */
    const s = M.seg('braco' + L, 0, .08), fora = s.e1.clone().multiplyScalar(L === 'E' ? 1 : -1), base = s.c.clone().addScaledVector(fora, s.r1 * 1.6 * esc).add(new B.T.Vector3(0, .05, 0));
    const p = [-.07, 0, .07].map(dz => [base.clone().add(new B.T.Vector3(0, 0, dz)), base.clone().add(new B.T.Vector3(0, .09 - Math.abs(dz) * .8, dz * .7)).addScaledVector(fora, .03)]);
    B.faixa([p.map(x => x[0]), p.map(x => x[1])], o, cor.friso, 'friso', false); }
  if (e >= 5){ const s = M.seg('braco' + L, .18, .08); B.faixa([.25, .27].map(t => paAnel(B.T, M.seg('braco' + L, t, .08), paK(s, 1.05 * esc, .02), sx - 1.6, sx + 1.6, 13)), o, 0xffffff, 'brilho', false); }
}
function paElmo(B, M, e, ap, P){
  const cor = PA_COR[e], o = M.bi('cabeca'), mk = p3Marcos(M.P), yo = (mk.oE[1] + mk.oD[1]) / 2, topo = M.topo, tipoC = P.C.cabeca;
  const anel = (y, folga, esp, a0 = 0, a1 = PA_V, n = 22) => { const s = M.cab(Math.min(y, topo - .012)); return paAnel(B.T, s, paK(s, folga, esp), a0, a1, n, 2.2); };
  if (e >= 5){ const c0 = new B.T.Vector3(0, topo + .13, M.cab(topo - .05).c.z - .04);   /* halo do mítico, em toda cabeça */
    B.faixa([.15, .17].map(r => paAnel(B.T, {c:c0, e1:new B.T.Vector3(1, 0, 0), e2:new B.T.Vector3(0, .15, .99).normalize(), r1:r, r2:r}, 1, 0, PA_V, 28)), o, 0xffffff, 'brilho', true); }
  if (e === 0){ B.faixa([anel(yo + .055, .07, .01), anel(yo + .08, .07, .01)], o, cor.couro, 'couro', true); return; }
  const folga = ap && ap.cabelo < 7 ? .16 : .08;
  if (tipoC === 'diadema') return paDiadema(B, M, e, P, anel, yo, o);
  if (tipoC === 'capuz') return paCapuz(B, M, e, P, anel, yo, o, folga, mk);
  const yb = yo + .045, N = 7, ys = Array.from({length:N}, (_, i) => yb + (topo - yb) * (1 - Math.pow(1 - i / (N - 1), 1.6)));
  const metal = e >= P.C.metal, tipo = metal ? 'metal' : 'couro', c = metal ? cor.metal : cor.couro;
  const an = ys.map((y, i) => i === N - 1 ? (() => { const s = M.cab(topo - .012); return paAnel(B.T, Object.assign({}, s, {c:s.c.clone().add(new B.T.Vector3(0, .02, 0))}), .12, 0, PA_V, 22); })() : anel(y, folga, .014 * P.C.grosso));
  B.faixa(an, o, c, tipo, true);
  const eg = tipoC === 'elmoLeve' ? Math.min(e, 2) : e;   /* o elmo leve (arqueiro) não fecha o rosto: a mira fica livre */
  if (eg >= 2){   /* protetor de nuca e (épico+) faces: anéis abaixo, abertos na frente; o tanque fecha o rosto mais cedo */
    const f = P.C.fechado && eg >= 2 ? Math.max(eg, 4) : eg;
    const abre = f >= 4 ? (P.C.fechado ? .45 : .62) : f >= 3 ? 1.0 : 1.9, baixo = f >= 4 ? mk.lab[1] - (P.C.fechado ? .07 : .045) : f >= 3 ? yo - .07 : yo - .02;
    const nb = 4, yy = Array.from({length:nb}, (_, i) => yb - (yb - baixo) * i / (nb - 1));
    B.faixa(yy.map((y, i) => anel(y, folga + .02 * i, .014 * P.C.grosso, Math.PI / 2 + abre, Math.PI / 2 + PA_V - abre, 16)), o, c, tipo, false);
    if (e >= 3) B.faixa([anel(yb + .006, folga + .03, .02), anel(yb + .022, folga + .03, .02)], o, cor.friso, 'friso', true); }
  if (e >= (tipoC === 'elmoLeve' ? 4 : 3)){   /* crista: de couro tingido no épico, crina alta (na cor do elemento) do lendário em diante */
    const alt = e >= 4 ? (tipoC === 'elmoLeve' ? .08 : .16) : .07, s0 = M.cab(topo - .03), zs = [-1, -.6, -.2, .2, .6, 1];
    const base = zs.map(f => new B.T.Vector3(0, topo - .02 + .03 * (1 - f * f), s0.c.z + f * s0.r2 * 1.05));
    const cima = base.map((p, i) => p.clone().add(new B.T.Vector3(0, alt * (1 - Math.pow(zs[i], 4) * .6), -.02)));
    const crina = e >= 4 ? P.E.crina : cor.couro;
    B.faixa([base.map(p => p.clone().add(new B.T.Vector3(-.012, 0, 0))), cima, base.map(p => p.clone().add(new B.T.Vector3(.012, 0, 0)))], o, crina, 'couro', false); }
}
/* diadema (mago): aro na testa; joia do épico; pontas de coroa do lendário */
function paDiadema(B, M, e, P, anel, yo, o){
  const cor = PA_COR[e], y = yo + .07, metal = e >= 2;
  B.faixa([anel(y - .012, .07, .008), anel(y + .012, .07, .008)], o, metal ? cor.friso : cor.couro, metal ? 'friso' : 'couro', true);
  const s = M.cab(y), frente = s.c.clone().addScaledVector(s.e2, s.r2 * paK(s, .09, .012)), V = B.T.Vector3;
  if (e >= 3) B.faixa([-1, -.5, 0, .5, 1].map(f => paAnel(B.T, {c:frente.clone().add(new V(0, f * .022, .008)), e1:new V(1, 0, 0), e2:new V(0, 0, 1), r1:.022 * Math.sqrt(1 - f * f) + .001, r2:.012 * Math.sqrt(1 - f * f) + .001}, 1, 0, PA_V, 10)), o, P.E.orn, 'brilho', true);
  if (e >= 4){ const n = e >= 5 ? 9 : 7, k = paK(s, .08, .012);
    for (let i = 0; i < n; i++){ const a = Math.PI / 2 + (i - (n - 1) / 2) * .32, p = paAnel(B.T, Object.assign({}, s, {c:s.c.clone().add(new V(0, .012, 0))}), k, a, a, 2, 2.2)[0];
      const out = s.e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(s.e2, Math.sin(a)).normalize(), lado = out.clone().cross(new V(0, 1, 0)).normalize();
      paLamina(B, p, new V(0, 1, 0).addScaledVector(out, .25).normalize(), lado, .05 + .03 * (1 - Math.abs(i - (n - 1) / 2) / n), .014, .004, o, cor.friso, 'friso'); } }
}
/* capuz (assassino, curandeiro): cobre a cabeça e cai sobre os ombros, aberto no rosto */
function paCapuz(B, M, e, P, anel, yo, o, folga, mk){
  const cor = PA_COR[e], topo = M.topo, pano = P.C.claro ? paTecido(P) : P.E.pano, V = B.T.Vector3;
  const y0 = mk.lab[1] - .08, N = 8, ys = Array.from({length:N}, (_, i) => y0 + (topo - y0) * (1 - Math.pow(1 - i / (N - 1), 1.4)));
  const rosto = y => y > yo + .1 ? .05 : 1.05;   /* abertura do rosto (rad, para cada lado da frente) */
  const an = ys.map((y, i) => { const ab = rosto(y), s = M.cab(Math.min(y, topo - .012)), k = paK(s, folga + .06 + (i === N - 1 ? -.05 : 0), .016);
    const ring = paAnel(B.T, s, k, Math.PI / 2 + ab, Math.PI / 2 + PA_V - ab, 20, 2.2);
    return i === N - 1 ? ring.map(p => p.add(new V(0, .03, -.03))) : ring; });
  B.faixa(an, o, pano, 'couro', false);
  /* gola: do queixo até os ombros, no osso do peito */
  const op = M.bi('peito'), yp = M.V('pescoco').y, tro = [yp - .06, yp - .02, yp + .03].map((y, j) => { const s = M.tronco(y); return paAnel(B.T, s, paK(s, .12 + .1 * (2 - j), .016), Math.PI / 2 + .55, Math.PI / 2 + PA_V - .55, 20, 2.2); });
  B.faixa(tro, op, pano, 'couro', false);
  if (e >= 3){ const borda = ys.filter(y => y <= yo + .1).map(y => { const s = M.cab(y), k = paK(s, folga + .07, .018);
      return [Math.PI / 2 + 1.05, Math.PI / 2 + 1.12].map(a => paAnel(B.T, s, k, a, a, 2, 2.2)[0]); });
    const borda2 = ys.filter(y => y <= yo + .1).map(y => { const s = M.cab(y), k = paK(s, folga + .07, .018);
      return [Math.PI / 2 - 1.12 + PA_V, Math.PI / 2 - 1.05 + PA_V].map(a => paAnel(B.T, s, k, a, a, 2, 2.2)[0]); });
    B.faixa(borda, o, cor.friso, 'friso', false); B.faixa(borda2, o, cor.friso, 'friso', false); }
  if (P.C.extra === 'mascara'){   /* máscara do assassino: cobre boca e nariz */
    const ym = [mk.lab[1] - .05, mk.lab[1], yo - .035];
    B.faixa(ym.map(y => anel(y, .05, .01, Math.PI / 2 - 1.25, Math.PI / 2 + 1.25, 14)), o, e >= 4 ? 0x1a1a1e : 0x2a2420, 'couro', false);
    if (e >= 5) B.faixa([anel(yo - .04, .07, .012, Math.PI / 2 - 1.2, Math.PI / 2 + 1.2, 14), anel(yo - .03, .07, .012, Math.PI / 2 - 1.2, Math.PI / 2 + 1.2, 14)], o, 0xffffff, 'brilho', false); }
}
function paCapa(B, M, e, P){
  if (e === 0) return;
  const cor = PA_COR[e], op = M.bi('peito'), yt = M.V('pescoco').y - .06;
  const yb0 = [0, M.V('coluna').y - .05, M.V('canelaE').y + .05, M.V('canelaE').y - .05, .32, .26][e], yb = Math.max(.2, yt + (yb0 - yt) * P.C.capa);
  const rows = 10, cols = 17, s0 = M.tronco(M.V('peito').y + .1), ombro = Math.abs(M.V('bracoE').x) + .03;
  const pano = P.E.pano;
  /* v0.88: peso de pano (0 na gola, 1 na barra) — o shader (paCapaShader) abre a capa ao correr e a faz ondular */
  B.pesoCapa = p => Math.max(0, Math.min(1, (yt - p.y) / Math.max(.05, yt - yb)));
  const linhas = [];
  for (let j = 0; j < rows; j++){ const f = j / (rows - 1), y = yt + (yb - yt) * f, larg = ombro * (1 + .45 * f * Math.min(1, P.C.capa)), atras = s0.c.z - s0.r2 * (1.12 + .35 * f) - .03 - (P.C.extra === 'aljava' ? .05 : 0);
    const l = [];
    for (let i = 0; i < cols; i++){ const u = i / (cols - 1) * 2 - 1, dobra = .028 * f * Math.cos(u * Math.PI * 2.5) * (1 - .4 * u * u);   /* dobras que se abrem para baixo e barra arredondada (as pontas sobem) */
      l.push(new B.T.Vector3(u * larg * (1 - .05 * f * Math.sin(u * Math.PI * 5) ** 2), y + .07 * f * f * u * u * Math.min(1, P.C.capa), atras + .1 * (1 - u * u) * (j ? -.3 : .4) + .08 * u * u - dobra)); }
    linhas.push(l); }
  B.faixa(linhas, op, pano, 'couro', false);
  const fim = linhas[rows - 1];
  if (P.E.motivo === 'farrapos' && e >= 2){   /* sombra: barra em farrapos */
    for (let i = 0; i + 1 < cols; i++){ const m = fim[i].clone().lerp(fim[i + 1], .5).add(new B.T.Vector3(0, -(.06 + .02 * e) * (.6 + .4 * Math.abs(Math.sin(i * 2.7))), .01));
      B.faixa([[fim[i], fim[i + 1]], [m, m.clone()]], op, pano, 'couro', false); } }
  else if (e >= 3) B.faixa([fim, fim.map(p => p.clone().add(new B.T.Vector3(0, .025, .004)))], op, cor.friso, 'friso', false);
  if (e >= 5) B.faixa([fim.map(p => p.clone().add(new B.T.Vector3(0, .03, .006))), fim.map(p => p.clone().add(new B.T.Vector3(0, .045, .008)))], op, 0xffffff, 'brilho', false);
  B.pesoCapa = null;   /* os broches do ombro (abaixo) ficam rígidos */
  if (e >= 4) [1, -1].forEach(sg => { const c = new B.T.Vector3(sg * ombro * .78, yt - .02, s0.c.z + s0.r2 * .2);
    B.faixa([0, .6, 1].map(r => paAnel(B.T, {c, e1:new B.T.Vector3(1, 0, 0), e2:new B.T.Vector3(0, 1, 0), r1:.04 * r, r2:.04 * r}, 1, 0, PA_V, 12)), op, cor.friso, 'friso', true); });
}
/* ---------- peça própria da classe (vai com o peitoral) ---------- */
function paExtra(B, M, e, P){
  const cor = PA_COR[e], V = B.T.Vector3, x = P.C.extra;
  if (x === 'escudo' && e >= 1){   /* tanque: escudo redondo no antebraço esquerdo */
    const o = M.bi('antebracoE'), s = M.seg('antebracoE', .5, .08), n = new V(1, 0, .45).normalize(), up = new V(0, 1, 0), lado = up.clone().cross(n).normalize();
    const c = s.c.clone().addScaledVector(n, s.r1 * 1.4 + .05), r = .2 + .02 * e, metal = e >= 2;
    const disco = [0, .35, .7, .92, 1].map(f => paAnel(B.T, {c:c.clone().addScaledVector(n, .05 * (1 - f * f)), e1:up, e2:lado, r1:r * f + .001, r2:r * f + .001}, 1, 0, PA_V, 24));
    B.faixa(disco, o, metal ? cor.metal : 0x6a4a30, metal ? 'metal' : 'couro', true);
    B.faixa([disco[3], disco[4], disco[4].map(p => p.clone().addScaledVector(n, -.03))], o, e >= 3 ? cor.friso : cor.couro, e >= 3 ? 'friso' : 'couro', true);
    B.faixa([0, .6, 1].map(f => paAnel(B.T, {c:c.clone().addScaledVector(n, .05 + .035 * (1 - f * f)), e1:up, e2:lado, r1:.05 * f + .001, r2:.05 * f + .001}, 1, 0, PA_V, 14)), o, e >= 5 ? 0xffffff : cor.friso, e >= 5 ? 'brilho' : 'friso', true);
  } else if (x === 'aljava'){   /* arqueiro: aljava nas costas, flechas saindo sobre o ombro direito */
    const op = M.bi('peito'), s = M.tronco(M.V('peito').y), costas = s.c.clone().addScaledVector(s.e2, -s.r2 * 1.25 - .04);
    const a = costas.clone().add(new V(.1, -.22, 0)), b = costas.clone().add(new V(-.1, .2, 0)), d = b.clone().sub(a).normalize();
    paCilindro(B, a, b, .05, .058, op, e >= 2 ? 0x5a3a22 : cor.couro, 'couro', 12);
    if (e >= 3){ paCilindro(B, b.clone().addScaledVector(d, -.03), b, .062, .062, op, cor.friso, 'friso', 12); paCilindro(B, a, a.clone().addScaledVector(d, .03), .055, .055, op, cor.friso, 'friso', 12); }
    for (let i = 0; i < 4 + Math.min(3, e); i++){ const off = new V(((i % 3) - 1) * .022, 0, ((i % 2) - .5) * .03), p0 = b.clone().add(off), p1 = p0.clone().addScaledVector(d, .12 + .01 * (i % 3));
      paCilindro(B, p0, p1, .005, .005, op, 0x8a6a44, 'couro', 4);
      paLamina(B, p1.clone().addScaledVector(d, -.05), d, new V(1, 0, 0), .05, .014, .002, op, e >= 5 ? 0xffffff : P.E.crina, e >= 5 ? 'brilho' : 'couro'); }
  } else if (x === 'gola' && e >= 1){   /* mago: gola alta, aberta na frente */
    const op = M.bi('peito'), yp = M.V('pescoco').y, alt = .06 + .025 * e;
    const an = [yp - .05, yp - .01, yp + alt * .5, yp + alt].map((y, j) => { const s = M.tronco(Math.min(y, yp - .01)), c = s.c.clone(); c.y = y;
      return paAnel(B.T, Object.assign({}, s, {c}), paK(s, .1 + .1 * j, .014), Math.PI / 2 + .8, Math.PI / 2 + PA_V - .8, 18, 2.2); });
    B.faixa(an, op, paTecido(P), 'couro', false);
    if (e >= 3) B.faixa([an[3], an[3].map(p => p.clone().add(new V(0, .014, 0)))], op, cor.friso, 'friso', false);
  } else if (x === 'faixa' && e >= 1){   /* curandeiro: faixa cruzando o peito, do ombro esquerdo ao quadril direito */
    const yb = M.V('coluna').y + .04, yt = M.V('pescoco').y - .09, op = M.bi('peito'), oc = M.bi('coluna'), N = 9;
    const pts = Array.from({length:N}, (_, i) => { const f = i / (N - 1), y = yt + (yb - yt) * f, a = Math.PI / 2 - 1.0 + 2.0 * f;
      return [y + .035, y - .035].map(yy => { const s = M.tronco(yy); return paAnel(B.T, s, paK(s, .1, .02), a, a, 2, 2.2)[0]; }); });
    const meio = Math.floor(N / 2), cf = e >= 4 ? cor.friso : P.E.crina, tf = e >= 4 ? 'friso' : 'couro';
    B.faixa(pts.slice(0, meio + 1), op, cf, tf, false); B.faixa(pts.slice(meio), oc, cf, tf, false);
  }
}
/* ---------- ornamento do elemento (do Raro em diante; cresce com o estágio) ---------- */
function paMotivo(B, M, e, P){
  if (e < 2) return;
  const n = e - 1, V = B.T.Vector3, mt = P.E.motivo, cor = PA_COR[e], tipo = e >= 4 ? 'brilho' : 'friso', c = P.E.orn;
  const ombro = L => { const s = M.seg('braco' + L, 0, .08), fora = s.e1.clone().multiplyScalar(L === 'E' ? 1 : -1), esc = P.C.ombro[L === 'E' ? 0 : 1];
    return {o:M.bi('braco' + L), s, fora, base:s.c.clone().addScaledVector(fora, s.r1 * (esc ? 1.5 * esc : 1.05)).add(new V(0, esc ? .05 : .02, 0))}; };
  if (mt === 'chamas' || mt === 'cristais' || mt === 'cravos' || mt === 'farrapos') ['E', 'D'].forEach(L => { const O = ombro(L), k = 2 + Math.min(3, n);
    for (let i = 0; i < k; i++){ const dz = (i - (k - 1) / 2) * .045, p = O.base.clone().add(new V(0, 0, dz));
      if (mt === 'cravos') paCilindro(B, p, p.clone().add(new V(0, (.045 + .012 * n) * 1.5, 0)).addScaledVector(O.fora, .02), .024, .002, O.o, c, 'friso', 6);
      else if (mt === 'farrapos') paLamina(B, p, new V(0, 1, 0).addScaledVector(O.fora, .7).normalize(), new V(0, 0, 1), (.05 + .015 * n) * 1.5, .018, .003, O.o, 0x2a1a3a, 'metal');
      else { const ax = new V(0, 1, 0).addScaledVector(O.fora, mt === 'cristais' ? .45 : .2).add(new V(0, 0, dz * 3)).normalize(), alt = ((mt === 'cristais' ? .07 : .06) + .02 * n * (1 - Math.abs(dz) * 6)) * 1.6;
        paLamina(B, p, ax, new V(0, 0, 1), alt, mt === 'cristais' ? .024 : .03, .008, O.o, c, i === (k - 1) >> 1 || mt === 'chamas' ? tipo : 'friso'); } } });
  else if (mt === 'ondas') ['E', 'D'].forEach(L => { const O = ombro(L);   /* cristas de onda curvadas para trás */
    for (let i = 0; i < 1 + Math.min(2, n); i++){ const p = O.base.clone().add(new V(0, 0, .04 - i * .05)), a1 = new V(0, 1, -.35).normalize(), p2 = p.clone().addScaledVector(a1, (.05 + .01 * n) * 1.5);
      paLamina(B, p, a1, O.fora.clone(), (.05 + .01 * n) * 1.5, .03, .006, O.o, c, 'friso');
      paLamina(B, p2, new V(0, .3, -1).normalize(), O.fora.clone(), (.04 + .01 * n) * 1.5, .024, .004, O.o, c, tipo); } });
  else if (mt === 'folhas'){   /* coroa de louros sobre a cabeça (por cima do elmo ou do capuz) */
    const o = M.bi('cabeca'), mk = p3Marcos(M.P), y = (mk.oE[1] + mk.oD[1]) / 2 + .09, s = M.cab(y), k = paK(s, .3, .02), m = 6 + 2 * Math.min(3, n);
    for (const lado of [1, -1]) for (let i = 0; i < m; i++){ const a = Math.PI / 2 + lado * (.55 + 2.2 * i / m), p = paAnel(B.T, s, k, a, a, 2, 2.2)[0];
      const tg = s.e1.clone().multiplyScalar(-Math.sin(a)).addScaledVector(s.e2, Math.cos(a)).multiplyScalar(-lado).add(new V(0, .5, 0)).normalize(), out = s.e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(s.e2, Math.sin(a));
      paLamina(B, p, tg, out, .07, .024, .004, o, e >= 4 ? cor.friso : c, e >= 4 ? 'friso' : 'couro'); } }
  else if (mt === 'blocos') ['E', 'D'].forEach(L => { const O = ombro(L), sx = L === 'E' ? 0 : Math.PI;   /* placas de pedra quadradas no ombro e no antebraço */
    B.faixa([0, .09, .18].map(t => { const s = M.seg('braco' + L, t, .08); return paAnel(B.T, s, paK(s, .7 + .12 * n, .03), sx - .9, sx + .9, 6, 8); }), O.o, c, 'couro', false);
    const oa = M.bi('antebraco' + L); B.faixa([.35, .5, .65].map(t => { const s = M.seg('antebraco' + L, t, .06); return paAnel(B.T, s, paK(s, .3 + .08 * n, .025), sx - .8, sx + .8, 5, 8); }), oa, c, 'couro', false);
    if (e >= 4) paCilindro(B, O.base, O.base.clone().add(new V(0, .04, 0)), .03, .02, O.o, P.E.crina, 'brilho', 5); });
  else if (mt === 'raios'){   /* raios de sol atrás dos ombros */
    const op = M.bi('peito'), s = M.tronco(M.V('peito').y + .12), c0 = new V(0, s.c.y + .06, s.c.z - s.r2 * 1.55 - .07), m = 5 + 2 * Math.min(3, n);
    for (let i = 0; i < m; i++){ const a = Math.PI * (.08 + .84 * i / (m - 1)), d = new V(Math.cos(a), Math.sin(a), 0);
      paLamina(B, c0.clone().addScaledVector(d, .16), d, new V(0, 0, 1), .1 + .03 * n * (i % 2 ? .6 : 1), .022, .004, op, c, i % 2 ? 'friso' : tipo); }
    B.faixa([.14, .16].map(r => paAnel(B.T, {c:c0, e1:new V(1, 0, 0), e2:new V(0, 1, 0), r1:r, r2:r}, 1, 0, Math.PI, 16)), op, cor.friso, 'friso', false);
  }
}
/* ---------- armas por classe (rígidas na mão; o arco fica na esquerda) ---------- */
const PA_ARMA = {guerreiro:'espada', tanque:'clava', assassino:'adagas', arqueiro:'arco', mago:'cetro', curandeiro:'cajado'};
function paCilindro(B, a, b, r0, r1, o, cor, tipo, n = 10){
  const d = b.clone().sub(a).normalize(), up = Math.abs(d.y) > .9 ? new B.T.Vector3(1, 0, 0) : new B.T.Vector3(0, 1, 0);
  const e1 = up.clone().cross(d).normalize(), e2 = d.clone().cross(e1).normalize();
  B.faixa([[a, r0], [b, r1]].map(([c, r]) => paAnel(B.T, {c, e1, e2, r1:r, r2:r}, 1, 0, PA_V, n)), o, cor, tipo, true);
}
function paLamina(B, base, eixo, lado, comp, larg, esp, o, cor, tipo){
  const fr = lado.clone().cross(eixo).normalize(), P = (t, w, z) => base.clone().addScaledVector(eixo, comp * t).addScaledVector(lado, w).addScaledVector(fr, z);
  const ts = [0, .5, .85, 1], ww = [larg, larg * .92, larg * .6, 0];
  const linhas = ts.map((t, i) => [P(t, -ww[i], 0), P(t, 0, esp * (1 - t * .7)), P(t, ww[i], 0), P(t, 0, -esp * (1 - t * .7))]);
  B.faixa(linhas, o, cor, tipo, true);
}
function paArma(B, M, cls, e){
  const cor = PA_COR[e], tipo = PA_ARMA[cls] || 'espada', V = B.T.Vector3;
  const mao = L => { const a = M.V('mao' + L), b = M.ponta('mao' + L); return {o:M.bi('mao' + L), g:a.clone().lerp(b, .55), d:b.clone().sub(a).normalize()}; };
  const metal = e >= 2 ? 'metal' : 'couro', cm = e >= 2 ? cor.metal : 0x8a8a8e;
  /* devolve o osso da mão e o vetor empunhadura → ponta (no espaço do osso, que em repouso não gira) para o rastro do golpe */
  let info = null; const ponta = (L, p) => { if (!info) info = {osso:'mao' + L, tipo, lamina:p.clone().sub(M.V('mao' + L)).toArray()}; };
  if (tipo === 'espada' || tipo === 'adagas'){
    const lados = tipo === 'adagas' ? ['D', 'E'] : ['D'];
    lados.forEach(L => { const m = mao(L), eixo = m.d.clone().multiplyScalar(.75).add(new V(0, 0, .65)).normalize(), lado = new V(1, 0, 0);
      const comp = tipo === 'adagas' ? .26 + e * .02 : .58 + e * .05, larg = tipo === 'adagas' ? .022 : .028 + e * .003;
      paCilindro(B, m.g.clone().addScaledVector(eixo, -.08), m.g.clone().addScaledVector(eixo, .04), .016, .016, m.o, cor.couro, 'couro', 8);
      paCilindro(B, m.g.clone().addScaledVector(eixo, .04), m.g.clone().addScaledVector(eixo, .055), .02 + e * .006, .02 + e * .006, m.o, e >= 3 ? cor.friso : cm, e >= 3 ? 'friso' : metal, 8);
      paLamina(B, m.g.clone().addScaledVector(eixo, .05), eixo, lado.clone().multiplyScalar(1), comp, larg, .008, m.o, e >= 5 ? 0xf4f0ff : cm, e >= 2 ? 'metal' : 'friso');
      ponta(L, m.g.clone().addScaledVector(eixo, .05 + comp));
      if (e >= 5) paLamina(B, m.g.clone().addScaledVector(eixo, .1), eixo, lado, comp * .7, larg * .25, .01, m.o, 0xffffff, 'brilho');
      paCilindro(B, m.g.clone().addScaledVector(eixo, -.1), m.g.clone().addScaledVector(eixo, -.08), .02, .012, m.o, cor.friso, 'friso', 8); });
  } else if (tipo === 'clava'){
    const m = mao('D'), eixo = m.d.clone().multiplyScalar(.8).add(new V(0, 0, .5)).normalize();
    paCilindro(B, m.g.clone().addScaledVector(eixo, -.1), m.g.clone().addScaledVector(eixo, .45), .02, .028, m.o, cor.couro, 'couro', 8);
    const cab = m.g.clone().addScaledVector(eixo, .5), r = .06 + e * .008;
    ponta('D', cab.clone().addScaledVector(eixo, .1));
    paCilindro(B, cab.clone().addScaledVector(eixo, -.08), cab.clone().addScaledVector(eixo, .1), r * .7, r, m.o, cm, metal, 10);
    if (e >= 2) for (let i = 0; i < 4 + e; i++){ const a = PA_V * i / (4 + e), out = new V(Math.cos(a), 0, Math.sin(a)); const lado = out.clone().cross(eixo).normalize();
      paLamina(B, cab.clone().addScaledVector(out, r * .8), out, lado, .05 + e * .008, .04, .006, m.o, e >= 4 ? cor.friso : cm, e >= 4 ? 'friso' : 'metal'); }
    if (e >= 5) paCilindro(B, cab.clone().addScaledVector(eixo, .1), cab.clone().addScaledVector(eixo, .13), r * .6, .01, m.o, 0xffffff, 'brilho', 10);
  } else if (tipo === 'arco'){
    const m = mao('E'), up = new V(0, 1, 0), fr = new V(0, 0, 1), alto = .55 + e * .03, curva = .1 + e * .012;
    const pts = []; for (let i = 0; i <= 10; i++){ const t = i / 10 * 2 - 1; pts.push(m.g.clone().addScaledVector(up, t * alto).addScaledVector(fr, curva * (1 - t * t) - curva * .3)); }
    for (let i = 0; i < 10; i++) paCilindro(B, pts[i], pts[i + 1], .014 + .008 * (1 - Math.abs(i - 4.5) / 5), .014 + .008 * (1 - Math.abs(i - 5.5) / 5), m.o, i === 4 || i === 5 ? cor.couro : (e >= 2 ? cor.metal : 0x6a4a2c), i === 4 || i === 5 ? 'couro' : (e >= 2 ? 'metal' : 'couro'), 7);
    ponta('E', pts[10]);
    paCilindro(B, pts[0], pts[10], .003, .003, m.o, e >= 5 ? 0xffffff : 0xd8d0b8, e >= 5 ? 'brilho' : 'friso', 4);
  } else {   /* cetro (mago) e cajado (curandeiro): em pé na mão direita */
    const m = mao('D'), up = new V(0, 1, 0), longo = tipo === 'cajado', cima = longo ? .95 : .42, baixo = longo ? m.g.y - .03 : .3;
    paCilindro(B, m.g.clone().addScaledVector(up, -baixo), m.g.clone().addScaledVector(up, cima), .018, .022, m.o, e >= 3 ? cor.metal : 0x5a3a22, e >= 3 ? 'metal' : 'couro', 8);
    const topo = m.g.clone().addScaledVector(up, cima);
    [[.0, .045], [.03, .06], [.07, .045]].forEach(([dy, r], i) => paCilindro(B, topo.clone().addScaledVector(up, dy), topo.clone().addScaledVector(up, dy + .03), r * (1 + e * .08), r * (1 + e * .08) * .8, m.o, cor.friso, 'friso', 10));
    const orbe = topo.clone().addScaledVector(up, .13 + e * .01), r = .035 + e * .006;
    ponta('D', orbe);
    B.faixa([-1, -.6, 0, .6, 1].map(f => paAnel(B.T, {c:orbe.clone().addScaledVector(up, f * r), e1:new V(1, 0, 0), e2:new V(0, 0, 1), r1:r * Math.sqrt(1 - f * f) + .001, r2:r * Math.sqrt(1 - f * f) + .001}, 1, 0, PA_V, 12)), m.o, 0xffffff, e >= 1 ? 'brilho' : 'friso', true);
  }
  return info;
}
/* ---------- montagem: devolve um SkinnedMesh (ou null) preso ao esqueleto do protagonista ---------- */
/* v0.88 (capricho do protagonista): capa viva. Antes do esqueleto, a barra (aCapa → 1) recua e sobe com a velocidade
   do herói e ondula devagar parado; a gola (0) não se move, então a capa segue presa aos ombros. Valores de ajuste visual. */
const PA_CAPA = {t:{value:0}, v:{value:0}};
function paCapaShader(m){
  m.customProgramCacheKey = () => 'capa-viva';
  m.onBeforeCompile = sh => {
    sh.uniforms.uCapaT = PA_CAPA.t; sh.uniforms.uCapaV = PA_CAPA.v;
    sh.vertexShader = 'attribute float aCapa;\nuniform float uCapaT;\nuniform float uCapaV;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float pc = aCapa * aCapa;
      float onda = sin(uCapaT * (1.6 + 2.6 * uCapaV) + transformed.x * 7.0 + aCapa * 3.0);
      transformed.z -= pc * (0.05 + 0.32 * uCapaV) + pc * onda * (0.018 + 0.03 * uCapaV);
      transformed.y += pc * 0.14 * uCapaV;`);
  };
}
/* a cada quadro da Ascensão: tempo e velocidade (0–1) do protagonista, suavizada */
function paCapaPasso(J, dt){
  const H = J && (J.h && J.h.k === 'protagonista' ? J.h : (J.aliados || []).find(A => A.k === 'protagonista')); if (!H) return;
  PA_CAPA.t.value += dt;
  const px = H.capaX ?? H.x, pz = H.capaZ ?? H.z, vel = dt > 0 ? Math.hypot(H.x - px, H.z - pz) / dt : 0; H.capaX = H.x; H.capaZ = H.z;
  const alvo = Math.min(1, vel / 6); PA_CAPA.v.value += (alvo - PA_CAPA.v.value) * Math.min(1, dt * 4);
}
function paMateriais(T){
  const base = {vertexColors:true, side:T.DoubleSide, skinning:true};
  return {couro:new T.MeshStandardMaterial(Object.assign({roughness:.82, metalness:.04}, base)),
    metal:new T.MeshStandardMaterial(Object.assign({roughness:.36, metalness:.78}, base)),
    friso:new T.MeshStandardMaterial(Object.assign({roughness:.24, metalness:.95}, base)),
    brilho:new T.MeshStandardMaterial(Object.assign({roughness:.4, metalness:0, emissive:0xffffff, emissiveIntensity:1.6}, base))};
}
/* vis = {peca: índice do estágio (0..5) ou -1 = oculta}; cls dá a estrutura e a arma; el dá os tecidos, o ornamento e a cor das runas */
function criarArmaduraProt(T, mesh, vis, cls, el, ap, op){
  const F = mesh.userData.prot.forma(), M = Object.assign(paMedidor(T, F.P, F.B), {P:F.P}), B = paConstrutor(T), P = paPerfil(cls, el);
  const e = k => (vis[k] ?? -1);
  if (e('botas') >= 0){ paBotas(B, M, 'E', e('botas'), P); paBotas(B, M, 'D', e('botas'), P); }
  if (e('manoplas') >= 0){ paManoplas(B, M, 'E', e('manoplas'), P); paManoplas(B, M, 'D', e('manoplas'), P); }
  if (e('cinto') >= 0) paCinto(B, M, e('cinto'), P);
  if (e('peitoral') >= 0) paPeitoral(B, M, e('peitoral'), P);
  if (e('ombreiras') >= 0){ paOmbreiras(B, M, 'E', e('ombreiras'), P); paOmbreiras(B, M, 'D', e('ombreiras'), P); }
  if (e('elmo') >= 0) paElmo(B, M, e('elmo'), ap, P);
  if (e('capa') >= 0) paCapa(B, M, e('capa'), P);
  /* peça da classe: escudo e aljava acompanham a arma; gola e faixa acompanham o peitoral (a máscara vem com o capuz) */
  const eX = P.C.extra === 'escudo' || P.C.extra === 'aljava' ? e('arma') : e('peitoral'); if (eX >= 0) paExtra(B, M, eX, P);
  /* ornamento do elemento: louros com o elmo, raios com o peitoral, o resto com as ombreiras (os farrapos vêm na capa) */
  const eM = {folhas:e('elmo'), raios:e('peitoral')}[P.E.motivo] ?? e('ombreiras'); if (eM >= 0 && !(op && op.leve)) paMotivo(B, M, eM, P);   /* op.leve: gráficos Baixa */
  const arma = e('arma') >= 0 ? paArma(B, M, cls, e('arma')) : null;
  if (!B.pos.length) return null;
  const g = new T.BufferGeometry(), n = B.pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++){ si[i * 4] = B.osso[i]; sw[i * 4] = 1; }
  g.setAttribute('position', new T.Float32BufferAttribute(B.pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(B.cor, 3));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  const temCapa = B.capa.some(x => x > 0); if (temCapa) g.setAttribute('aCapa', new T.Float32BufferAttribute(B.capa, 1));
  const ordem = ['couro', 'metal', 'friso', 'brilho'], idx = []; let ini = 0;
  ordem.forEach((k, m) => { const L = B.g[k]; if (L.length){ g.addGroup(ini, L.length, m); idx.push(...L); ini += L.length; } });
  g.setIndex(idx); g.computeVertexNormals();
  const Mt = paMateriais(T), cEl = new T.Color(el && ELEM[el] ? ELEM[el].c : '#e6b84f').convertSRGBToLinear();
  Mt.brilho.emissive.copy(cEl); Mt.brilho.color.copy(cEl);
  if (temCapa) ['couro', 'friso', 'brilho'].forEach(k => paCapaShader(Mt[k]));
  const a = new T.SkinnedMesh(g, ordem.map(k => Mt[k])); a.name = 'armadura-protagonista';
  a.bind(mesh.userData.rig.esq, mesh.bindMatrix); a.frustumCulled = false; a.castShadow = true;
  a.userData.arma = arma;
  return a;
}
