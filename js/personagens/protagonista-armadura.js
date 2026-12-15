/* =========================================================
   ARMADURA DO PROTAGONISTA (v0.52 — Adendo V3.1, etapa E)
   Seis Estágios da Armadura (Comum → Mítico; NÃO é raridade) com troca REAL de forma, não só de cor:
   couro → couro reforçado → bronze → aço com ouro → ouro → celestial (runas na cor do elemento).
   As 8 peças são geradas sob medida para o corpo escolhido: cada anel é medido na própria malha (altura, porte, tipo
   de corpo), então a armadura serve em qualquer aparência. Cada peça é rígida no seu osso (pesos 1), com os mesmos
   ossos do Hades. Transmog: cada peça pode mostrar qualquer estágio já liberado, ou ficar oculta.
   Formas e cores são de ajuste visual; os bônus de atributo ficam em PROT_CFG.estagios (provisórios).
   ========================================================= */
const PA_EST = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico'];
/* cores por estágio: couro, metal, friso (ouro/latão) */
const PA_COR = [
  {couro:0x4b3122, metal:0x6a4a30, friso:0x8a6a44},
  {couro:0x3d2a1c, metal:0x7c5836, friso:0xb08240},
  {couro:0x35241a, metal:0xb5793a, friso:0xe0b060},
  {couro:0x2b2129, metal:0x9aa3ae, friso:0xd8b25a},
  {couro:0x4a1820, metal:0xd6a640, friso:0xfff0c0},
  {couro:0x1d1a33, metal:0xe9e4d6, friso:0xffd978},
];
/* filho de cada osso (para o eixo do segmento); mão, pé e cabeça usam uma ponta calculada */
const PA_FILHO = {raiz:'coluna', coluna:'peito', peito:'pescoco', pescoco:'cabeca', bracoE:'antebracoE', bracoD:'antebracoD',
  antebracoE:'maoE', antebracoD:'maoD', coxaE:'canelaE', coxaD:'canelaD', canelaE:'peE', canelaD:'peD', ombroE:'bracoE', ombroD:'bracoD'};

function paConstrutor(T){
  const B = {T, pos:[], cor:[], osso:[], g:{couro:[], metal:[], friso:[], brilho:[]}, c:new T.Color()};
  B.v = (p, o, cor) => { B.pos.push(p.x, p.y, p.z); B.osso.push(o); B.c.setHex(cor).convertSRGBToLinear(); B.cor.push(B.c.r, B.c.g, B.c.b); return B.pos.length / 3 - 1; };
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

/* ---------- peças ---------- */
function paBotas(B, M, L, e){
  const cor = PA_COR[e], ob = M.bi('canela' + L), op = M.bi('pe' + L);
  const tubo = (ts, tipo, c, a0 = 0, a1 = PA_V, folga = .07, esp = .012) => B.faixa(ts.map(t => { const s = M.seg('canela' + L, t, .06); return paAnel(B.T, s, paK(s, folga, esp), a0, a1, 18); }), ob, c, tipo, a1 - a0 >= PA_V - .01);
  if (e === 0){ [.93, .84, .75].forEach(t => tubo([t - .018, t + .018], 'couro', cor.couro)); }
  else if (e === 1) tubo([.98, .8, .55, .42], 'couro', cor.couro);
  else { const fr = e >= 3 ? [-.35, Math.PI + .35] : [-.15, Math.PI + .15];
    tubo([.98, .1], 'couro', cor.couro, 0, PA_V, .05, .006);   /* forro */
    tubo([.97, .8, .6, .4, .2, .06], 'metal', cor.metal, fr[0], fr[1], .1, .018);
    if (e >= 3){ tubo([.95, .985], 'friso', cor.friso, fr[0], fr[1], .14, .02); tubo([.05, .09], 'friso', cor.friso, fr[0], fr[1], .14, .02); }
    if (e >= 4) [.35, .55].forEach(t => tubo([t, t + .025], 'friso', cor.friso, fr[0], fr[1], .15, .02));
    if (e >= 5) tubo([.7, .73], 'brilho', 0xffffff, fr[0], fr[1], .16, .02);
    /* joelheira */
    const jo = [-.06, -.02, .03, .08].map((t, j) => { const s = M.seg('canela' + L, t, .05); return paAnel(B.T, s, paK(s, .12 + .05 * Math.sin(j / 3 * Math.PI), .02), .35, Math.PI - .35, 9); });
    B.faixa(jo, ob, e >= 4 ? cor.friso : cor.metal, e >= 4 ? 'friso' : 'metal', false);
  }
  /* pé: tira (comum) ou sapato/sabaton (do incomum em diante) — eixo do pé, segunda referência = para cima */
  const up = new B.T.Vector3(0, 1, 0);
  const pe = (ts, tipo, c, folga, esp) => B.faixa(ts.map(t => { const s = M.seg('pe' + L, t, .1, up); return paAnel(B.T, s, paK(s, folga, esp), -.25, Math.PI + .25, 12); }), op, c, tipo, false);
  if (e === 0) pe([.35, .45], 'couro', cor.couro, .08, .008);
  else pe([.05, .3, .55, .8], e >= 2 ? 'metal' : 'couro', e >= 2 ? cor.metal : cor.couro, .08, .012);
}
function paManoplas(B, M, L, e){
  const cor = PA_COR[e], o = M.bi('antebraco' + L), sx = L === 'E' ? 0 : Math.PI;
  const tubo = (ts, tipo, c, a0 = 0, a1 = PA_V, folga = .08, esp = .012) => B.faixa(ts.map(t => { const s = M.seg('antebraco' + L, t, .06); return paAnel(B.T, s, paK(s, folga, esp), a0, a1, 16); }), o, c, tipo, a1 - a0 >= PA_V - .01);
  if (e === 0){ [.9, .8].forEach(t => tubo([t - .02, t + .02], 'couro', cor.couro)); return; }
  if (e === 1){ tubo([.97, .8, .55], 'couro', cor.couro); return; }
  tubo([.98, .75, .5, .3], 'metal', cor.metal, 0, PA_V, .1, .016);
  if (e >= 3){ tubo([.96, .99], 'friso', cor.friso, 0, PA_V, .14, .018);
    /* placa nas costas da mão */
    const om = M.bi('mao' + L), mao = [.05, .3, .55].map(t => { const s = M.seg('mao' + L, t, .12); return paAnel(B.T, s, paK(s, .12, .01), sx - 1.1, sx + 1.1, 7); });
    B.faixa(mao, om, cor.metal, 'metal', false); }
  if (e >= 4) B.faixa([.22, .12, .04].map((t, j) => { const s = M.seg('antebraco' + L, t, .05); return paAnel(B.T, s, paK(s, .12 + j * .12, .02), sx - 1.3, sx + 1.3, 9); }), o, cor.friso, 'friso', false);
  if (e >= 5) tubo([.6, .63], 'brilho', 0xffffff, 0, PA_V, .16, .02);
}
function paCinto(B, M, e){
  const cor = PA_COR[e], o = M.bi('raiz'), y0 = M.V('coluna').y + .02, alto = [.035, .045, .05, .06, .075, .075][e];
  const anel = (y, folga, esp) => { const s = M.tronco(y); return paAnel(B.T, s, paK(s, folga, esp), 0, PA_V, 22, 2.4); };
  B.faixa([anel(y0 - alto, .05, .012), anel(y0, .05, .012)], o, e >= 2 ? cor.metal : cor.couro, e >= 2 ? 'metal' : 'couro', true);
  if (e >= 3){ B.faixa([anel(y0 - alto - .006, .08, .016), anel(y0 - alto + .008, .08, .016)], o, cor.friso, 'friso', true);
    B.faixa([anel(y0 - .008, .08, .016), anel(y0 + .006, .08, .016)], o, cor.friso, 'friso', true); }
  /* abas (pteruges): pendem do cinto e abrem para fora */
  const nAbas = [0, 4, 8, 10, 12, 12][e], comp = [0, .16, .2, .24, .3, .32][e];
  if (nAbas){ const s = M.tronco(y0 - alto), k = paK(s, .07, .014), W = PA_V / nAbas * .42;
    for (let i = 0; i < nAbas; i++){ const a = Math.PI / 2 + PA_V * i / nAbas;
      const topo = paAnel(B.T, s, k, a - W, a + W, 3), out = s.e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(s.e2, Math.sin(a)).normalize();
      const linhas = [0, .5, 1].map(f => topo.map(p => p.clone().add(new B.T.Vector3(0, -comp * f, 0)).addScaledVector(out, .06 * f * f)));
      B.faixa(linhas, o, e >= 4 ? cor.metal : cor.couro, e >= 4 ? 'metal' : 'couro', false);
      if (e >= 3) B.faixa([linhas[2], linhas[2].map(p => p.clone().add(new B.T.Vector3(0, -.015, 0)))], o, cor.friso, 'friso', false); } }
  if (e >= 5){ const s = M.tronco(y0 - alto / 2); const f = s.c.clone().addScaledVector(s.e2, s.r2 * paK(s, .1, .02));
    B.faixa([0, .5, 1].map(r => paAnel(B.T, {c:f, e1:s.e1, e2:new B.T.Vector3(0, 1, 0), r1:.035 * r, r2:.035 * r}, 1, 0, PA_V, 12)), o, 0xffffff, 'brilho', true); }
}
function paPeitoral(B, M, e){
  const cor = PA_COR[e], yb = M.V('coluna').y + .03, yt = M.V('pescoco').y - .075, op = M.bi('peito'), oc = M.bi('coluna');
  const anel = (y, folga, esp, a0 = 0, a1 = PA_V) => { const s = M.tronco(y); return paAnel(B.T, s, paK(s, folga, esp), a0, a1, 26, e >= 2 ? 2.6 : 2.2); };
  const osso = y => y > M.V('peito').y ? op : oc;
  if (e === 0){   /* correias de couro: faixa no peito e na cintura */
    const yp = M.V('peito').y + .12; B.faixa([anel(yp - .025, .05, .01), anel(yp + .025, .05, .01)], op, cor.couro, 'couro', true);
    B.faixa([anel(yb + .02, .05, .01), anel(yb + .07, .05, .01)], oc, cor.couro, 'couro', true); return; }
  const N = 9, ys = Array.from({length:N}, (_, i) => yb + (yt - yb) * i / (N - 1));
  /* duas metades (coluna embaixo, peito em cima) para dobrar no tronco */
  const meio = Math.floor(N / 2);
  const tipo = e >= 2 ? 'metal' : 'couro', c = e >= 2 ? cor.metal : cor.couro;
  B.faixa(ys.slice(0, meio + 1).map(y => anel(y, .07, .016)), oc, c, tipo, true);
  B.faixa(ys.slice(meio).map(y => anel(y, .07, .016)), op, c, tipo, true);
  if (e >= 3){ B.faixa([anel(yt - .012, .1, .02), anel(yt + .004, .1, .02)], op, cor.friso, 'friso', true);
    B.faixa([anel(yb - .004, .1, .02), anel(yb + .012, .1, .02)], oc, cor.friso, 'friso', true);
    /* quilha central na frente */
    const q = ys.map(y => { const s = M.tronco(y), k = paK(s, .07, .016); return [-.035, 0, .035].map(da => { const p = paAnel(B.T, s, k, Math.PI / 2 + da, Math.PI / 2 + da, 2, 2.6)[0];
      return da === 0 ? p.addScaledVector(s.e2, .012) : p; }); });
    B.faixa(q.slice(0, meio + 1), oc, cor.friso, 'friso', false); B.faixa(q.slice(meio), op, cor.friso, 'friso', false); }
  if (e >= 4) [.18, .32].forEach(f => { const y = yb + (yt - yb) * f; B.faixa([anel(y - .008, .09, .02), anel(y + .008, .09, .02)], osso(y), cor.friso, 'friso', true); });
  if (e >= 5){ const y = M.V('peito').y + .1, s = M.tronco(y), f = s.c.clone().addScaledVector(s.e2, s.r2 * paK(s, .09, .02));
    const z = new B.T.Vector3(0, 1, 0);
    B.faixa([.6, .8, 1].map(r => paAnel(B.T, {c:f, e1:s.e1, e2:z, r1:.06 * r, r2:.06 * r}, 1, 0, PA_V, 16)), op, 0xffffff, 'brilho', true); }
}
function paOmbreiras(B, M, L, e){
  const cor = PA_COR[e], o = M.bi('braco' + L), sx = L === 'E' ? 0 : Math.PI, camadas = [1, 1, 1, 2, 3, 3][e];
  const tipo = e >= 2 ? 'metal' : 'couro', c = e >= 2 ? cor.metal : cor.couro;
  for (let k = 0; k < camadas; k++){
    const ts = [-.4, -.26, -.1, .05, .2].map(t => t + k * .11);
    const an = ts.map((t, j) => { const s = M.seg('braco' + L, Math.max(0, t), .08); const f = .55 + .55 * Math.sin(Math.min(1, (j + .6) / 4) * Math.PI / 2) + k * .06;
      const s2 = Object.assign({}, s, {c:s.c.clone().addScaledVector(s.d, Math.min(0, t) * s.len)}); return paAnel(B.T, s2, paK(s2, f * .85, .022), sx - 1.85, sx + 1.85, 13); });
    B.faixa(an, o, c, tipo, false);
    if (e >= 3) B.faixa([an[an.length - 1], an[an.length - 1].map(p => p.clone().add(new B.T.Vector3(0, -.014, 0)))], o, cor.friso, 'friso', false);
  }
  if (e >= 4){   /* barbatana de ouro no alto da ombreira */
    const s = M.seg('braco' + L, 0, .08), fora = s.e1.clone().multiplyScalar(L === 'E' ? 1 : -1), base = s.c.clone().addScaledVector(fora, s.r1 * 1.6).add(new B.T.Vector3(0, .05, 0));
    const p = [-.07, 0, .07].map(dz => [base.clone().add(new B.T.Vector3(0, 0, dz)), base.clone().add(new B.T.Vector3(0, .09 - Math.abs(dz) * .8, dz * .7)).addScaledVector(fora, .03)]);
    B.faixa([p.map(x => x[0]), p.map(x => x[1])], o, cor.friso, 'friso', false); }
  if (e >= 5){ const s = M.seg('braco' + L, .18, .08); B.faixa([.25, .27].map(t => paAnel(B.T, M.seg('braco' + L, t, .08), paK(s, 1.05, .02), sx - 1.6, sx + 1.6, 13)), o, 0xffffff, 'brilho', false); }
}
function paElmo(B, M, e, ap){
  const cor = PA_COR[e], o = M.bi('cabeca'), mk = p3Marcos(M.P), yo = (mk.oE[1] + mk.oD[1]) / 2, topo = M.topo;
  const anel = (y, folga, esp, a0 = 0, a1 = PA_V, n = 22) => { const s = M.cab(Math.min(y, topo - .012)); return paAnel(B.T, s, paK(s, folga, esp), a0, a1, n, 2.2); };
  if (e === 0){ B.faixa([anel(yo + .055, .07, .01), anel(yo + .08, .07, .01)], o, cor.couro, 'couro', true); return; }
  const yb = yo + .045, N = 7, ys = Array.from({length:N}, (_, i) => yb + (topo - yb) * (1 - Math.pow(1 - i / (N - 1), 1.6)));
  const tipo = e >= 2 ? 'metal' : 'couro', c = e >= 2 ? cor.metal : cor.couro, folga = ap && ap.cabelo < 7 ? .16 : .08;
  const an = ys.map((y, i) => i === N - 1 ? (() => { const s = M.cab(topo - .012); return paAnel(B.T, Object.assign({}, s, {c:s.c.clone().add(new B.T.Vector3(0, .02, 0))}), .12, 0, PA_V, 22); })() : anel(y, folga, .014));
  B.faixa(an, o, c, tipo, true);
  if (e >= 2){   /* protetor de nuca e (épico+) faces: anéis abaixo, abertos na frente */
    const abre = e >= 4 ? .62 : e >= 3 ? 1.0 : 1.9, baixo = e >= 4 ? mk.lab[1] - .045 : e >= 3 ? yo - .07 : yo - .02;
    const nb = 4, yy = Array.from({length:nb}, (_, i) => yb - (yb - baixo) * i / (nb - 1));
    B.faixa(yy.map((y, i) => anel(y, folga + .02 * i, .014, Math.PI / 2 + abre, Math.PI / 2 + PA_V - abre, 16)), o, c, tipo, false);
    if (e >= 3) B.faixa([anel(yb + .006, folga + .03, .02), anel(yb + .022, folga + .03, .02)], o, cor.friso, 'friso', true); }
  if (e >= 3){   /* crista: de couro tingido no épico, crina alta do lendário em diante */
    const alt = e >= 4 ? .16 : .07, s0 = M.cab(topo - .03), zs = [-1, -.6, -.2, .2, .6, 1];
    const base = zs.map(f => new B.T.Vector3(0, topo - .02 + .03 * (1 - f * f), s0.c.z + f * s0.r2 * 1.05));
    const cima = base.map((p, i) => p.clone().add(new B.T.Vector3(0, alt * (1 - Math.pow(zs[i], 4) * .6), -.02)));
    const crina = e >= 4 ? 0x7a1418 : cor.couro;
    B.faixa([base.map(p => p.clone().add(new B.T.Vector3(-.012, 0, 0))), cima, base.map(p => p.clone().add(new B.T.Vector3(.012, 0, 0)))], o, crina, 'couro', false); }
  if (e >= 5){ const c0 = new B.T.Vector3(0, topo + .13, M.cab(topo - .05).c.z - .04);
    B.faixa([.15, .17].map(r => paAnel(B.T, {c:c0, e1:new B.T.Vector3(1, 0, 0), e2:new B.T.Vector3(0, .15, .99).normalize(), r1:r, r2:r}, 1, 0, PA_V, 28)), o, 0xffffff, 'brilho', true); }
}
function paCapa(B, M, e){
  if (e === 0) return;
  const cor = PA_COR[e], op = M.bi('peito'), yt = M.V('pescoco').y - .06;
  const yb = [0, M.V('coluna').y - .05, M.V('canelaE').y + .05, M.V('canelaE').y - .05, .32, .26][e];
  const rows = 8, cols = 11, s0 = M.tronco(M.V('peito').y + .1), ombro = Math.abs(M.V('bracoE').x) + .03;
  const pano = e >= 4 ? 0x5a121a : e >= 3 ? 0x3a1a1e : 0x3a2a20;
  const linhas = [];
  for (let j = 0; j < rows; j++){ const f = j / (rows - 1), y = yt + (yb - yt) * f, larg = ombro * (1 + .45 * f), atras = s0.c.z - s0.r2 * (1.12 + .35 * f) - .03;
    const l = [];
    for (let i = 0; i < cols; i++){ const u = i / (cols - 1) * 2 - 1; l.push(new B.T.Vector3(u * larg, y, atras + .1 * (1 - u * u) * (j ? -.3 : .4) + .08 * u * u)); }
    linhas.push(l); }
  B.faixa(linhas, op, pano, 'couro', false);
  if (e >= 3) B.faixa([linhas[rows - 1], linhas[rows - 1].map(p => p.clone().add(new B.T.Vector3(0, .025, .004)))], op, cor.friso, 'friso', false);
  if (e >= 5) B.faixa([linhas[rows - 1].map(p => p.clone().add(new B.T.Vector3(0, .03, .006))), linhas[rows - 1].map(p => p.clone().add(new B.T.Vector3(0, .045, .008)))], op, 0xffffff, 'brilho', false);
  if (e >= 4) [1, -1].forEach(sg => { const c = new B.T.Vector3(sg * ombro * .78, yt - .02, s0.c.z + s0.r2 * .2);
    B.faixa([0, .6, 1].map(r => paAnel(B.T, {c, e1:new B.T.Vector3(1, 0, 0), e2:new B.T.Vector3(0, 1, 0), r1:.04 * r, r2:.04 * r}, 1, 0, PA_V, 12)), op, cor.friso, 'friso', true); });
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
function paMateriais(T){
  const base = {vertexColors:true, side:T.DoubleSide, skinning:true};
  return {couro:new T.MeshStandardMaterial(Object.assign({roughness:.82, metalness:.04}, base)),
    metal:new T.MeshStandardMaterial(Object.assign({roughness:.36, metalness:.78}, base)),
    friso:new T.MeshStandardMaterial(Object.assign({roughness:.24, metalness:.95}, base)),
    brilho:new T.MeshStandardMaterial(Object.assign({roughness:.4, metalness:0, emissive:0xffffff, emissiveIntensity:1.6}, base))};
}
/* vis = {peca: índice do estágio (0..5) ou -1 = oculta}; cls/el para a arma e a cor das runas */
function criarArmaduraProt(T, mesh, vis, cls, el, ap){
  const F = mesh.userData.prot.forma(), M = Object.assign(paMedidor(T, F.P, F.B), {P:F.P}), B = paConstrutor(T);
  const e = k => (vis[k] ?? -1);
  if (e('botas') >= 0){ paBotas(B, M, 'E', e('botas')); paBotas(B, M, 'D', e('botas')); }
  if (e('manoplas') >= 0){ paManoplas(B, M, 'E', e('manoplas')); paManoplas(B, M, 'D', e('manoplas')); }
  if (e('cinto') >= 0) paCinto(B, M, e('cinto'));
  if (e('peitoral') >= 0) paPeitoral(B, M, e('peitoral'));
  if (e('ombreiras') >= 0){ paOmbreiras(B, M, 'E', e('ombreiras')); paOmbreiras(B, M, 'D', e('ombreiras')); }
  if (e('elmo') >= 0) paElmo(B, M, e('elmo'), ap);
  if (e('capa') >= 0) paCapa(B, M, e('capa'));
  const arma = e('arma') >= 0 ? paArma(B, M, cls, e('arma')) : null;
  if (!B.pos.length) return null;
  const g = new T.BufferGeometry(), n = B.pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++){ si[i * 4] = B.osso[i]; sw[i * 4] = 1; }
  g.setAttribute('position', new T.Float32BufferAttribute(B.pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(B.cor, 3));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  const ordem = ['couro', 'metal', 'friso', 'brilho'], idx = []; let ini = 0;
  ordem.forEach((k, m) => { const L = B.g[k]; if (L.length){ g.addGroup(ini, L.length, m); idx.push(...L); ini += L.length; } });
  g.setIndex(idx); g.computeVertexNormals();
  const Mt = paMateriais(T), cEl = new T.Color(el && ELEM[el] ? ELEM[el].c : '#e6b84f').convertSRGBToLinear();
  Mt.brilho.emissive.copy(cEl); Mt.brilho.color.copy(cEl);
  const a = new T.SkinnedMesh(g, ordem.map(k => Mt[k])); a.name = 'armadura-protagonista';
  a.bind(mesh.userData.rig.esq, mesh.bindMatrix); a.frustumCulled = false; a.castShadow = true;
  a.userData.arma = arma;
  return a;
}
