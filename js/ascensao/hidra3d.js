/* =========================================================
   ASCENSÃO 3D · HIDRA DE LERNA (v1.50) — um corpo pesado e sete vontades.
   · Malha e texturas próprias (tools/criaturas/hidra_*.py → js/data/modelo-hidra.js, carregado só quando ela é o chefe).
   · Um SkinnedMesh só: corpo, cauda, quatro patas, sete pescoços, sete cabeças com mandíbula, crista e língua.
   · Pescoço = curva contínua da espádua ao crânio, com comprimento fixo; o osso só acompanha a curva (não há dobra).
   · Patas plantadas no chão do mundo: o pé só sai do lugar quando dá um passo.
   · Cada cabeça tem temperamento, alvo, ritmo e estado próprios. Quem está mais perto morde; as que veem, cospem.
   · Dano, aviso no chão e tempo continuam em a3AtaqueGuardiao. Aqui só se decide QUEM faz e COMO chega ao alvo.
   ========================================================= */
const A3_HI = {
  nj:11, corte:5, L:4.7, anel:30, lados:14, estica:1.24, focinho:.86,
  /* cada uma é alguém: ritmo do balanço, ousadia (chance de provocar), medo (quanto recua da dor), porte, comprimento */
  gente:[
    {nome:'a surda',    ritmo:.72, ousadia:.25, medo:.5, porte:.84, comp:.98, casa:[-3.15,3.35,2.25], tom:[.92,1.0,.86], chifre:.8},
    {nome:'a afoita',   ritmo:1.45,ousadia:.95, medo:.7, porte:.90, comp:1.04,casa:[-2.2,4.85,1.35], tom:[1.12,.98,.78], chifre:1.15},
    {nome:'a vigia',    ritmo:.95, ousadia:.45, medo:.9, porte:.88, comp:.94, casa:[-1.3,3.75,3.0],   tom:[.84,1.0,1.08], chifre:.9},
    {nome:'a imortal',  ritmo:.6,  ousadia:.7,  medo:.2, porte:1.16,comp:1.1, casa:[.0,5.1,1.95],    tom:[1.0,1.0,1.0],  chifre:1.25},
    {nome:'a rancorosa',ritmo:1.1, ousadia:.8,  medo:.3, porte:.94, comp:.98, casa:[1.35,3.95,2.9],   tom:[1.1,.86,.86],  chifre:1.0},
    {nome:'a velha',    ritmo:.5,  ousadia:.3,  medo:.4, porte:.98, comp:1.02,casa:[2.25,4.65,1.2],     tom:[1.18,1.16,1.12],chifre:1.4},
    {nome:'a caçula',   ritmo:1.75,ousadia:.6,  medo:1.0,porte:.76, comp:.96, casa:[3.05,3.15,2.35],  tom:[.86,1.14,.92], chifre:.6}],
  base:{0:[[0,2.42,.62],[0,.86,.5]], 1:[[.5,2.02,1.06],[.24,.5,.83]], 2:[[.86,2.32,.3],[.5,.84,.2]], 3:[[1.14,1.72,.72],[.78,.42,.46]]},
  frente:[[1.0,1.55,.62],[1.62,1.18,.3],[1.6,.42,.72],[1.62,.13,1.0]], tras:[[.86,1.4,-1.5],[1.52,1.12,-1.02],[1.42,.42,-1.72],[1.5,.13,-1.4]],
  cauda:[[0,1.3,-2.2],[0,1.02,-3.0],[0,.74,-3.8],[0,.52,-4.6],[0,.36,-5.4],[0,.26,-6.15],[0,.2,-6.8]], caudaR:[.74,.58,.44,.32,.22,.13,.04],
  dedos:[[-26,-4,17,40],[-22,0,20,42]],
  cortes:[.84,.7,.55,.4,.26,.12],   /* fração da vida em que mais uma cabeça cai (só imagem) */
  rebrota:{espera:8, dur:1.9, ate:.5}, bote:.17, mordida:.13, passo:{dur:.34, dist:.62, alto:.36},
  morte:{ordem:[0,6,1,5,2,4,3], intervalo:.17, some:1.65, fim:2.7},
  veia:[.5,3.2,.3], olho:[3.2,1.35,.18]};
let a3HiMalha = null, a3HiCarga = null;
function a3HidraCarregar(){
  if (a3HiCarga) return a3HiCarga;
  if (typeof Image !== 'function') return Promise.resolve(false);
  return a3HiCarga = (typeof MODELO_HIDRA === 'object' ? Promise.resolve() : a3CouroScript('js/data/modelo-hidra.js')).then(() => { const D = MODELO_HIDRA, pr = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; }); return Promise.all([pr(D.cor), pr(D.nor)]); })
    .then(i => { a3HidraCarregar.imagens = i; return true; }).catch(er => { a3HiCarga = null; console.warn('Hidra nova indisponível', er && er.message); return false; });
}
/* ---------------------------------------------------------------- malha */
function a3HidraMontar(T){
  if (a3HiMalha) return a3HiMalha;
  const D = MODELO_HIDRA, C = A3_HI, pos = [], uv = [], si = [], sw = [], cab = [], idx = [], fino = [], partes = [], inv = [], W = 1024;
  const nomes = {raiz:0, quadril:1, peito:2, cauda:3, pata:10, pesc:22, por:17};   /* por pescoço: nj + toco + cabeça, queixo, crista, língua ×2 */
  const p2 = (x, y) => [x / W, 1 - y / W];
  const V = (x, y, z, u, v, bs, ws, c, t) => { pos.push(x, y, z); uv.push(u, v); for (let i = 0; i < 4; i++){ si.push(bs[i] || 0); sw.push(ws[i] || 0); } cab.push(c, t); return pos.length / 3 - 1; };
  const le = q => ({p:a3CouroNumeros(q.p, Int16Array), u:a3CouroNumeros(q.u, Uint16Array), i:a3CouroNumeros(q.i, Uint16Array)});
  const K = le(D.cranio), Q = le(D.queixo), B = le(D.corpo), e16 = 8 / 32767;
  /* metade esculpida + espelho; a costura do meio usa os mesmos vértices */
  const meia = (M, faz) => { const n = M.p.length / 3, a = new Int32Array(n), b = new Int32Array(n);
    for (let i = 0; i < n; i++){ const x = M.p[i * 3] * e16, y = M.p[i * 3 + 1] * e16, z = M.p[i * 3 + 2] * e16, u = M.u[i * 2] / 65535, v = 1 - M.u[i * 2 + 1] / 65535; a[i] = faz(x, y, z, u, v); b[i] = Math.abs(x) < 1e-3 ? a[i] : faz(-x, y, z, u, v); }
    for (let i = 0; i < M.i.length; i += 3) idx.push(a[M.i[i]], a[M.i[i + 1]], a[M.i[i + 2]], b[M.i[i]], b[M.i[i + 2]], b[M.i[i + 1]]); };
  const dist = (x, y, z, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t); };
  /* peso do corpo: inverso da distância a cada osso, medida em raios */
  const espelha = (p, s) => [p[0] * s, p[1], p[2]];
  const ossosCorpo = [[1, [0, 1.35, -2.2], [0, 1.35, -.95], 1.0], [2, [0, 1.6, -.45], [0, 1.75, .8], 1.12]];
  for (let i = 0; i < 7; i++) ossosCorpo.push([3 + i, C.cauda[i], C.cauda[i + 1] || [0, .18, -7.1], Math.max(.16, C.caudaR[i])]);
  [C.frente, C.tras].forEach((P, f) => [1, -1].forEach((s, l) => { const o = nomes.pata + (f * 2 + l) * 3, r = f ? [.5, .3, .3] : [.4, .26, .3]; for (let k = 0; k < 3; k++) ossosCorpo.push([o + k, espelha(P[k], s), espelha(P[k + 1], s), r[k]]); }));
  const pesaCorpo = (x, y, z) => { const L = []; for (const [b, a, c, r] of ossosCorpo){ if (b >= nomes.pata && (((b - nomes.pata) / 3 | 0) % 2 ? x > .1 : x < -.1)) continue; L.push([Math.pow(Math.max(.12, dist(x, y, z, a, c) / r), -7), b]); }
    L.sort((a, b) => b[0] - a[0]); L.length = 4; const s = L[0][0] + L[1][0] + L[2][0] + L[3][0]; return [L.map(q => q[1]), L.map(q => q[0] / s)]; };
  let ini = 0; const parte = (f, solda) => { const a = pos.length / 3; f(); partes.push([a, pos.length / 3, solda]); };
  /* espinho torto: 3 ou 4 lados, base larga e ponta curva. dir = para onde aponta, dobra = desvio da ponta */
  const chifre = (b, w, c, x, y, z, dx, dy, dz, r, ex, ey, ez, lados, lar, tom) => { const v0 = p2(938, 536)[1], v1 = p2(938, 424)[1], u0 = 940 / W, u1 = 1014 / W; const n = Math.hypot(dx, dy, dz), ax = dx / n, ay = dy / n, az = dz / n; let px = Math.abs(ay) < .9 ? 0 : 1, py = px ? 0 : 1, pz = 0;
    let ux = ay * pz - az * py, uy = az * px - ax * pz, uz = ax * py - ay * px, m = Math.hypot(ux, uy, uz); ux /= m; uy /= m; uz /= m; const wx = ay * uz - az * uy, wy = az * ux - ax * uz, wz = ax * uy - ay * ux, s0 = pos.length / 3;
    for (let k = 0; k < 2; k++){ const t = k * .55, rr = r * (k ? .66 : 1); for (let i = 0; i < lados; i++){ const a = i / lados * 6.2832 + .6, cs = Math.cos(a) * rr * (lar || 1), sn = Math.sin(a) * rr; V(x + dx * t + ex * t * t + ux * cs + wx * sn, y + dy * t + ey * t * t + uy * cs + wy * sn, z + dz * t + ez * t * t + uz * cs + wz * sn, u0 + (u1 - u0) * i / lados, v0 + (v1 - v0) * t * (tom || 1), b, w, c, 3); } }
    const p = V(x + dx + ex, y + dy + ey, z + dz + ez, (u0 + u1) / 2, v0 + (v1 - v0) * (tom || 1), b, w, c, 3);
    for (let i = 0; i < lados; i++){ const j = (i + 1) % lados; fino.push(s0 + i, s0 + j, s0 + lados + i, s0 + j, s0 + lados + j, s0 + lados + i, s0 + lados + i, s0 + lados + j, p); } };
  /* corpo */
  parte(() => meia(B, (x, y, z, u, v) => { const [b, w] = pesaCorpo(x, y, z); return V(x, y, z, u, v, b, w, 7, 0); }), true);
  const topo = []; for (let i = 0; i < pos.length; i += 3) if (Math.abs(pos[i]) < 1e-3 && pos[i + 1] > .14) topo.push([pos[i + 2], pos[i + 1]]);
  const altura = z => { let m = 0; for (const [a, b] of topo) if (Math.abs(a - z) < .16) m = Math.max(m, b); return m; };
  parte(() => {
    for (let i = 0; i < 25; i++){ const z = -.35 - i * .262, y = altura(z), k = i / 24, h = (.5 * Math.sin(Math.min(1, k * 3.2 + .25) * 1.5) * (1 - .72 * k)) * (i % 2 ? .72 : 1); if (y > .1){ const [b, w] = pesaCorpo(0, y - .08, z); chifre(b, w, 7, 0, y - .07, z, 0, h, -h * .55, .055 + .1 * (1 - k), 0, -h * .1, -h * .4, 4, .55); } }
    for (const s of [1, -1]) for (let i = 0; i < 9; i++){ const z = .1 - i * .3, y = 1.95 - .1 * i * i * .18; const x = s * (.72 + .1 * Math.sin(i * .5)); const [b, w] = pesaCorpo(x, y, z); chifre(b, w, 7, x, y - .02, z, s * .13, .19, -.14, .075, 0, -.02, -.07, 4, .7); }
    [C.frente, C.tras].forEach((P, f) => [1, -1].forEach((s, l) => { const o = nomes.pata + (f * 2 + l) * 3 + 2; C.dedos[f].forEach(g => { const a = g * Math.PI / 180, L = (Math.abs(g) < 21 ? .33 : .27) * 1.35, x = P[3][0] + Math.sin(a) * L, z = P[3][2] + Math.cos(a) * L; chifre([o], [1], 7, s * x, .13, z - .02, s * Math.sin(a) * .2, .02, Math.cos(a) * .2, .06, 0, -.13, 0, 5, .8); }); }));
  });
  /* pescoços e cabeças */
  const tCorte = C.corte / (C.nj - 1);
  C.gente.forEach((G, n) => {
    const b0 = nomes.pesc + n * nomes.por, bt = b0 + C.nj, bc = bt + 1, L = C.L * G.comp, g = Math.sqrt(G.porte), raio = t => (t < .16 ? .47 - .7 * t : .36 - .145 * (t - .16) / .84) * g * (1 + .06 * Math.sin(t * 9));
    const osso = (t, cima) => { const q = t * (C.nj - 1), j = Math.min(C.nj - 2, Math.floor(q + 1e-6)), f = q - j, k = i => cima && i === C.corte ? bt : b0 + i; return [[k(j), k(j + 1)], [1 - f, f]]; };
    parte(() => { let ant = -1;
      for (let r = 0; r <= C.anel; r++){ const t = r / C.anel, rep = r === C.anel / 3 || r === C.anel * 2 / 3, seam = r === C.anel / 2;
        const fila = (vv, cima) => { const s = pos.length / 3, [b, w] = osso(t, cima); for (let i = 0; i <= C.lados; i++){ const a = i / C.lados * 6.28318, x = -Math.sin(a) , z = -Math.cos(a), rr = raio(t) * (z > .5 ? .93 : z < -.6 ? 1.05 : 1); V(x * rr, t * L, z * rr, i / C.lados * 448 / W, 1 - (1024 - vv * 320) / W, b, w, n, 0); } return s; };
        const liga = (a, b) => { for (let i = 0; i < C.lados; i++) idx.push(a + i, a + i + 1, b + i, b + i, a + i + 1, b + i + 1); };
        const seg = Math.min(2, Math.floor(r / C.anel * 3 - 1e-6)), v = (t * 3 - seg);
        const la = t > tCorte + 1e-6, at = fila(v, la); if (ant >= 0) liga(ant, at); ant = at; if (rep) ant = fila(0, la); if (seam) ant = fila(v, true); } }, true);
    parte(() => { const [b, w] = osso(1, false), c = V(0, L + .06, 0, 300 / W, 1 - 860 / W, b, w, n, 0), s = pos.length / 3; for (let i = 0; i <= 10; i++){ const a = i / 10 * 6.28318, rr = raio(1); V(-Math.sin(a) * rr, L, -Math.cos(a) * rr, (300 + 30 * Math.sin(a)) / W, 1 - (860 + 30 * Math.cos(a)) / W, b, w, n, 0); } for (let i = 0; i < 10; i++) idx.push(c, s + i, s + i + 1); });
    parte(() => { for (const cima of [false, true]){ const [b, w] = osso(tCorte, cima), c = V(0, tCorte * L + (cima ? -.03 : .03), 0, ...p2(528, 784), b, w, n, 2), s = pos.length / 3; for (let i = 0; i <= 10; i++){ const a = i / 10 * 6.28318, rr = raio(tCorte) * .97; V(-Math.sin(a) * rr, tCorte * L, -Math.cos(a) * rr, ...p2(528 + Math.sin(a) * 74, 784 + Math.cos(a) * 74), b, w, n, 2); } for (let i = 0; i < 10; i++) cima ? idx.push(c, s + i + 1, s + i) : idx.push(c, s + i, s + i + 1); } });
    parte(() => { for (let i = 0; i < 13; i++){ const t = .05 + i * .072, [b, w] = osso(t, t > tCorte), h = (.2 + .14 * Math.sin(t * 3.1)) * (i % 2 ? .7 : 1) * g * (.7 + .3 * G.chifre); chifre(b, w, n, 0, t * L, -raio(t) * .97, 0, -h * .55, -h, .1 * g, 0, -h * .3, h * .1, 4, .5); } });
    /* cabeça: ajustes por indivíduo saem da mesma escultura */
    const k = G.porte, foc = .94 + .12 * Math.sin(n * 2.4), alt = 1 + .1 * Math.cos(n * 1.7), lar = 1 + .1 * Math.sin(n * 3.1 + 1);
    const forma = (x, y, z) => { const f = Math.max(0, Math.min(1, (z - .25) / .9)), cf = z < -.12 && (y > .16 || Math.abs(x) > .27) ? Math.min(1, (-.12 - z) / .15) : 0, q = 1 + (G.chifre - 1) * cf; return [(x * lar * (1 - .12 * f * (lar - 1) * 5) * (cf ? 1 + (q - 1) * .25 : 1)) * k, (cf ? .28 + (y * alt - .28) * q : y * alt) * k, (z < 0 ? z * q : z * (1 + (foc - 1) * f * 1.6)) * k]; };
    parte(() => meia(K, (x, y, z, u, v) => { const p = forma(x, y, z); return V(p[0], p[1], p[2], u, v, [bc], [1], n, 0); }), true);
    parte(() => meia(Q, (x, y, z, u, v) => { const p = forma(x, y, z); return V(p[0], p[1], p[2], u, v, [bc + 1], [1], n, 0); }), true);
    parte(() => { for (const s of [1, -1]){ const c = forma(s * .19, .168, .355), r = .068 * k, a0 = pos.length / 3; if (n === 5 && s > 0) continue;   /* a velha é cega de um olho */
        for (let i = 0; i <= 5; i++) for (let j = 0; j <= 8; j++){ const a = i / 5 * 2.2, b = j / 8 * 6.28318, ex = Math.cos(a), ey = Math.sin(a) * Math.sin(b), ez = Math.sin(a) * Math.cos(b); const fx = ex * .94 - ez * .34, fz = ex * .34 + ez * .94; V(c[0] + s * fx * r, c[1] + ey * r * .95, c[2] + fz * r, (976 + ez * 47 * 1.02) / W, 1 - (368 - ey * 47 * 1.02) / W, [bc], [1], n, 1); }
        for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++){ const q = a0 + i * 9 + j; s > 0 ? idx.push(q, q + 9, q + 1, q + 1, q + 9, q + 10) : idx.push(q, q + 1, q + 9, q + 1, q + 10, q + 9); } } }, true);
    parte(() => { const cim = [[.232, .08], [.218, .25], [.182, .44], [.158, .6], [.142, .78], [.118, .95], [.09, 1.1], [.03, 1.175]], bai = [[.2, .1], [.182, .3], [.15, .5], [.126, .68], [.1, .88], [.05, 1.04]];
      const naLinha = (P, t) => { const q = t * (P.length - 1), i = Math.min(P.length - 2, q | 0), f = q - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; };
      for (const s of [1, -1]){ for (let i = 0; i < 11; i++){ const [x, z] = naLinha(cim, .12 + i * .084), pre = i === 8 || i === 9 ? 1.9 : i === 4 ? 1.45 : 1, h = (.075 + .03 * Math.sin(i * 5.3 + n)) * pre; if ((i * 7 + n * 3) % 13 === 5) continue; const p = forma(s * (x - .018), -.03, z); chifre([bc], [1], n, p[0], p[1] - .03 * k, p[2], -s * .012 * k, -h * k, .012 * k, (.017 + .009 * pre) * k, 0, 0, -.03 * h * 10 * k, 3, 1, .82); }
        for (let i = 0; i < 9; i++){ const [x, z] = naLinha(bai, .1 + i * .108), pre = i === 8 ? 1.8 : i === 5 ? 1.35 : 1, h = (.066 + .026 * Math.sin(i * 4.1 + n)) * pre; if ((i * 5 + n) % 11 === 3) continue; const p = forma(s * (x - .012), -.075, z); chifre([bc + 1], [1], n, p[0], p[1] + .006 * k, p[2], -s * .01 * k, h * k, .01 * k, (.016 + .008 * pre) * k, 0, 0, -.25 * h * k, 3, 1, .82); } } });
    parte(() => { const Lg = [[0, 0], [.2, 0], [.42, 0], [.62, 1], [.86, 1]], fila = []; for (const [z, b] of Lg){ const w = .062 * (1 - z * .45), s = pos.length / 3; for (const x of [-1, 0, 1]) V(x * w * k, (-.055 + (x ? .012 : 0)) * k, (.16 + z) * k, (452 + (x + 1) * 36) / W, 1 - (870 + z * 110) / W, [bc + 3 + b], [1], n, 3); fila.push(s); }
      for (let i = 1; i < 5; i++) for (let j = 0; j < 2; j++) idx.push(fila[i - 1] + j, fila[i] + j, fila[i - 1] + j + 1, fila[i - 1] + j + 1, fila[i] + j, fila[i] + j + 1);
      for (const s of [-1, 1]){ const q = V(s * .075 * k, -.05 * k, 1.2 * k, 488 / W, 1 - 1014 / W, [bc + 4], [1], n, 3); s < 0 ? idx.push(fila[4], q, fila[4] + 1) : idx.push(fila[4] + 1, q, fila[4] + 2); } });
    parte(() => { for (const s of [1, -1]){ const R = [[.15, .27, -.06], [.21, .15, -.1], [.22, .01, -.1], [.17, -.12, -.06]], P = [[.42, .6, -.5], [.72, .32, -.42], [.74, -.06, -.36], [.44, -.38, -.22]], w = [bc + 2];
        for (let i = 0; i < 4; i++) chifre(w, [1], n, s * R[i][0] * k, R[i][1] * k, R[i][2] * k, s * (P[i][0] - R[i][0]) * k * .98, (P[i][1] - R[i][1]) * k * .98, (P[i][2] - R[i][2]) * k * .98, .026 * k, 0, .02 * k, -.05 * k, 3, 1, .7);
        for (let i = 0; i < 3; i++){ const a0 = pos.length / 3; for (let a = 0; a <= 2; a++) for (let b = 0; b <= 3; b++){ const u = a / 2, t = b / 3, c = t * (1 - .2 * Math.sin(u * Math.PI)), f = (q, j) => R[i][j] + (P[i][j] - R[i][j]) * q, h = (q, j) => R[i + 1][j] + (P[i + 1][j] - R[i + 1][j]) * q; V(s * (f(c, 0) * (1 - u) + h(c, 0) * u) * k, (f(c, 1) * (1 - u) + h(c, 1) * u) * k, (f(c, 2) * (1 - u) + h(c, 2) * u + .03 * Math.sin(u * Math.PI) * t) * k, (708 + (i + u) * 104) / W, 1 - (548 + t * 150) / W, w, [1], n, 0); }
          for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++){ const q = a0 + a * 4 + b; fino.push(q, q + 1, q + 4, q + 4, q + 1, q + 5); } } } });
  });
  /* normais: soma por posição dentro de cada parte lisa (a costura de uv não aparece) */
  const N = new Float32Array(pos.length), todos = idx.concat(fino);
  for (let i = 0; i < todos.length; i += 3){ const a = todos[i] * 3, b = todos[i + 1] * 3, c = todos[i + 2] * 3, x1 = pos[b] - pos[a], y1 = pos[b + 1] - pos[a + 1], z1 = pos[b + 2] - pos[a + 2], x2 = pos[c] - pos[a], y2 = pos[c + 1] - pos[a + 1], z2 = pos[c + 2] - pos[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const q of [a, b, c]){ N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } }
  for (const [a, b, solda] of partes){ if (!solda) continue; const mapa = new Map(); for (let i = a; i < b; i++){ const h = Math.round(pos[i * 3] * 2000) + ',' + Math.round(pos[i * 3 + 1] * 2000) + ',' + Math.round(pos[i * 3 + 2] * 2000), l = mapa.get(h); if (l) l.push(i); else mapa.set(h, [i]); }
    for (const l of mapa.values()) if (l.length > 1){ let x = 0, y = 0, z = 0; for (const i of l){ x += N[i * 3]; y += N[i * 3 + 1]; z += N[i * 3 + 2]; } for (const i of l){ N[i * 3] = x; N[i * 3 + 1] = y; N[i * 3 + 2] = z; } } }
  for (let i = 0; i < N.length; i += 3){ const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  const cores = new Float32Array(pos.length); for (let i = 0; i < cab.length / 2; i++){ const t = cab[i * 2] < 7 ? C.gente[cab[i * 2]].tom : [1, 1, 1], q = cab[i * 2 + 1] === 0; for (let j = 0; j < 3; j++) cores[i * 3 + j] = q ? t[j] : 1; }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new T.BufferAttribute(cores, 3));
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); geo.setAttribute('aCab', new T.Float32BufferAttribute(cab, 2)); geo.setIndex(todos); geo.userData = {grosso:idx.length};
  return a3HiMalha = {geo, nomes};
}
/* ---------------------------------------------------------------- criatura */
function a3HidraNova(J, e){
  const T = THREE, C = A3_HI, {geo, nomes:N} = a3HidraMontar(T), im = a3HidraCarregar.imagens, tx = J.hiTex || (J.hiTex = im.map((i, k) => { const t = new T.Texture(i); if (!k) t.encoding = T.sRGBEncoding; t.anisotropy = J.leve ? 1 : 4; t.needsUpdate = true; return t; }));
  const grp = new T.Group(), ossos = [], inv = [], id = new T.Matrix4();
  const osso = (pai, x, y, z) => { const b = new T.Bone(); ossos.push(b); if (pai) pai.add(b); b.position.set(x, y, z); inv.push(new T.Matrix4().makeTranslation(-x, -y, -z)); return b; };
  const raiz = osso(null, 0, 0, 0), quadril = osso(raiz, 0, 1.35, -1.4), peito = osso(raiz, 0, 1.6, .1), cauda = C.cauda.map(p => osso(raiz, ...p)), patas = [];
  [C.frente, C.tras].forEach((P, f) => [1, -1].forEach(s => { const o = [0, 1, 2].map(k => osso(raiz, P[k][0] * s, P[k][1], P[k][2])); patas.push({f, s, o, A:new T.Vector3(P[0][0] * s, P[0][1], P[0][2]), l1:Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]), l2:Math.hypot(P[2][0] - P[1][0], P[2][1] - P[1][1], P[2][2] - P[1][2]),
    b1:a3HiBase(T, P[0], P[1], P[2], s), b2:a3HiBase(T, P[1], P[2], [P[1][0], P[1][1] - .5, P[1][2] - (f ? -1 : 1)], s), casa:new T.Vector3(P[2][0] * s, P[2][1], P[2][2]), pe:new T.Vector3(), de:new T.Vector3(), para:new T.Vector3(), giro:null, t:-1}); }));
  const cabecas = C.gente.map((G, n) => { const L = C.L * G.comp, cadeia = [], i = n - 3; for (let j = 0; j < C.nj; j++) cadeia.push(osso(raiz, 0, L * j / (C.nj - 1), 0)); const toco = osso(raiz, 0, L * C.corte / (C.nj - 1), 0);
    const cab = osso(raiz, 0, 0, 0), queixo = osso(cab, 0, -.05 * G.porte, -.02 * G.porte), crista = osso(cab, 0, .05 * G.porte, -.08 * G.porte), li1 = osso(cab, 0, -.05 * G.porte, .1 * G.porte), li2 = osso(li1, 0, 0, .66 * G.porte);
    inv[inv.length - 1].makeTranslation(0, .05 * G.porte, -.76 * G.porte);
    const [b, d] = C.base[Math.abs(i)], s = i < 0 ? -1 : 1, v = () => new T.Vector3();
    return {i, n, G, L, k:G.porte, ossos:cadeia, toco, cab, queixo, crista, li1, li2, cadeia:{6:cab, length:7},
      base:new T.Vector3(b[0] * s, b[1], b[2]), dir:new T.Vector3(d[0] * s, d[1], d[2]).normalize(), casa:new T.Vector3(...G.casa),
      P:v(), Vel:v(), D:new T.Vector3(0, 0, 1), alvoP:v(), olha:v(), h1:v(), h2:v(), v1:v(), v2:v(), B:[v(), v(), v(), v()], q:new T.Quaternion(), meio:v(), empurra:v(), golpeDe:v(), contato:v(), rolo:0, giroR:0,
      boca:.05, cristaK:.4, lingua:0, olho:1, veia:0, ferida:0, palidez:0, bolo:-1, tosse:0,
      estado:'vigia', t:0, dur:1 + n * .37, alvo:null, alvoT:0, fase:n * 2.13, choque:0, disparo:-1, tiros:[], corte:-1, cresce:1, rope:null, frame:v()}; });
  const mat = a3Couro(T, {furo:a3Furo(J), cor:tx[0], relevo:tx[1], partes:true, lados:true, brilho:46, especular:0x4a544a, molha:.7, forca:1.05, brasa:0xffffff, olho:0xffffff, borda:0x2a4a44, fim:0x9ef04a});
  mat.vertexColors = true; mat.userData.U.uBrasa.value.setRGB(...C.veia); mat.userData.U.uOlhoCor.value.setRGB(...C.olho);
  const geom = J.hiGeo || (J.hiGeo = new T.BufferGeometry()); if (!geom.index){ for (const n in geo.attributes) geom.setAttribute(n, new T.BufferAttribute(geo.attributes[n].array, geo.attributes[n].itemSize)); geom.setIndex(new T.BufferAttribute(geo.index.array, 1)); if (J.leve) geom.setDrawRange(0, geo.userData.grosso); }
  const m = new T.SkinnedMesh(geom, mat); m.add(raiz); m.bind(new T.Skeleton(ossos, inv), id); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; grp.add(m); J.cena.add(grp); e.sp.visible = false;
  const rabo = new T.Object3D();   /* leitura do arco da cauda (quem consulta de fora) */
  const M = {grp, m1:m, cabecas, cauda:rabo, alt:5.5, giro:null, acao:new T.Vector3(), propria:false, ossos, raiz, quadril, peito, elos:cauda, patas, U:mat.userData.U, viva:a3HidraViva,
    c:{y:0, vy:0, pit:0, vpit:0, rol:0, vrol:0, ava:0, vava:0, yaw:0, vyaw:0, imp:new T.Vector3(), abre:0}, raboYaw:new Float32Array(7), raboV:new Float32Array(7), cortes:0, sorteio:7717 + J.inimigos.length * 31, briga:2.5, rugir:0, qC:new T.Quaternion(), pC:new T.Vector3(), px:null, vx:0, vz:0, pousos:0};
  M.sorte = () => ((M.sorteio = Math.imul(M.sorteio, 1664525) + 1013904223 >>> 0) / 4294967296);
  M.cuspir = (i, atraso) => { const L = M.fila && M.fila.length ? M.fila : a3HiOrdem(M, null), h = L[i % L.length]; h.tiros.push(atraso); return h; };
  return M;
}
function a3HiBase(T, a, b, pol, s){   /* base (direção, lado) de repouso de um osso da pata */
  const y = new T.Vector3((b[0] - a[0]) * s, b[1] - a[1], b[2] - a[2]).normalize(), p = new T.Vector3((pol[0] - a[0]) * s, pol[1] - a[1], pol[2] - a[2]), x = new T.Vector3().crossVectors(y, p).normalize(), z = new T.Vector3().crossVectors(x, y);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)).invert();
}
const a3HiX = {pronto:false};
function a3HiAux(T){ if (!a3HiX.pronto){ for (const k of ['a','b','c','d','f','g','x','y','z','u','w','t0','n0']) a3HiX[k] = new T.Vector3(); for (const k of ['q','q2','q3']) a3HiX[k] = new T.Quaternion(); a3HiX.m = new T.Matrix4(); a3HiX.e = new T.Euler(0, 0, 0, 'YXZ'); a3HiX.pts = Array.from({length:22}, () => new T.Vector3()); a3HiX.ac = new Float32Array(22); a3HiX.pronto = true; } return a3HiX; }
/* corpo ↔ mundo: usam o quadro atual guardado em a3HiX (sem criar função por quadro) */
function a3HiLocal(v, x, y, z){ const X = a3HiX, a = (x - X.gx) / X.k, b = (z - X.gz) / X.k; return v.set(a * X.co - b * X.si, (y - X.gy) / X.k, a * X.si + b * X.co); }
function a3HiMundo(v, x, y, z){ const X = a3HiX; return v.set(X.gx + (x * X.co + z * X.si) * X.k, X.gy + y * X.k, X.gz + (-x * X.si + z * X.co) * X.k); }
function a3HiChao(x, z){ return a3dChao(a3HiX.J, z); }
function a3HiCorpo(v, x, y, z){ const M = a3HiX.M; return v.set(x, y - 1.15, z + .55).applyQuaternion(M.qC).add(M.pC); }
function a3HiVira(o, de, para, pol, base){ const X = a3HiX; X.y.copy(para).sub(de).normalize(); X.w.copy(pol).sub(de); X.x.crossVectors(X.y, X.w).normalize(); X.z.crossVectors(X.x, X.y); o.position.copy(de); o.quaternion.setFromRotationMatrix(X.m.makeBasis(X.x, X.y, X.z)).multiply(base); }
const a3HiSuave = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const a3HiMola = (o, p, v, alvo, w, z, dt) => { const n = Math.max(1, Math.ceil(dt * w / .5)), h = dt / n; for (let i = 0; i < n; i++){ o[v] += (w * w * (alvo - o[p]) - 2 * z * w * o[v]) * h; o[p] += o[v] * h; } };
function a3HiMolaV(p, v, alvo, w, z, dt){ const n = Math.max(1, Math.ceil(dt * w / .5)), h = dt / n, k = w * w, c = 2 * z * w; for (let i = 0; i < n; i++){ v.x += (k * (alvo.x - p.x) - c * v.x) * h; v.y += (k * (alvo.y - p.y) - c * v.y) * h; v.z += (k * (alvo.z - p.z) - c * v.z) * h; p.x += v.x * h; p.y += v.y * h; p.z += v.z * h; } }
/* cabeças vivas, da mais bem colocada para o ponto dado à pior (cansaço evita repetir sempre a mesma) */
function a3HiOrdem(M, alvo){
  const L = M.cabecas.filter(h => h.corte < 0); for (const h of L){ h.nota = alvo ? Math.hypot(h.P.x - alvo.x, (h.P.y - 3.2) * .35, h.P.z - alvo.z) + (h.cansaco || 0) * .5 - (h.i ? 0 : 1.2) : [0, 2, -1, 3, -2, 1, 4][h.n]; }
  return L.sort((a, b) => a.nota - b.nota);
}
const a3HiEstado = (h, s, dur) => { h.estado = s; h.t = 0; h.dur = dur; };

/* passo do quadro: mente → corpo → pescoços → pele */
function a3HidraViva(J, e, dt, op){
  const M = e.m3, C = A3_HI, X = a3HiAux(THREE), g = e.golpe, tp = J.tempo, k = e.b.alt / M.alt, vivo = e.vivo && e.estado !== 'morto', H = a3dHerois(J); dt = Math.min(dt, .05);
  const chao = a3HiChao; X.J = J;
  /* ---- corpo: vira antes de andar, com inércia */
  const alvo = e.alvo && !e.alvo.caido ? e.alvo : J.h, emGolpe = (e.estado === 'prep' || e.estado === 'atq') && g, rumo = emGolpe && g.fx != null && (g.fx || g.fz) ? Math.atan2(g.fx, g.fz) : Math.atan2(alvo.x - e.x, alvo.z - e.z), solta = e.stun > 0 || e.quebra > 0;
  if (M.giro == null){ M.giro = rumo; M.vgiro = 0; }
  const d0 = Math.atan2(Math.sin(rumo - M.giro), Math.cos(rumo - M.giro)); if (vivo && !solta){ const q = Math.max(-2.1, Math.min(2.1, d0 * 4.2)); M.vgiro += (q - M.vgiro) * (1 - Math.exp(-dt * 7)); } else M.vgiro *= Math.exp(-dt * 6);
  M.giro += M.vgiro * dt;
  const mvx = M.px == null || dt <= 0 ? 0 : (e.x - M.px) / dt, mvz = M.px == null || dt <= 0 ? 0 : (e.z - M.pz) / dt; if (Math.hypot(mvx, mvz) < 14){ M.vx += (mvx - M.vx) * (1 - Math.exp(-dt * 8)); M.vz += (mvz - M.vz) * (1 - Math.exp(-dt * 8)); } M.px = e.x; M.pz = e.z;
  /* linha do tempo do golpe: tc = 0 é o contato */
  const tc = emGolpe ? e.estado === 'prep' ? e.t - g.prep : e.t : 9; M.tc = emGolpe ? tc : (M.tc ?? 9) + dt; if (emGolpe) M.gAnt = g;
  const c = M.c, resp = Math.sin(tp * 1.35), cauda = M.gAnt && M.gAnt.cauda ? M.gAnt : null, veneno = emGolpe && g.veneno, dirC = e.coroa || 1;
  let py = .035 * resp, ppit = .012 * resp, pava = 0, prol = .02 * Math.sin(tp * .7), pyaw = 0, chicote = 0; const tz = M.tc;
  if (cauda && tz < 1){ const p = cauda.prep, arma = a3HiSuave(tz, -p, -p * .35) * (1 - a3HiSuave(tz, -.2, 0)), bate = a3HiSuave(tz, -.2, .02) * (1 - a3HiSuave(tz, .22, .85)); ppit -= .34 * arma - .13 * bate; py += .22 * arma - .2 * bate; pyaw = dirC * (.42 * arma - .5 * bate); chicote = dirC * (1.0 * arma - 1.5 * bate); }
  else if (emGolpe && g.mordida){ const arma = a3HiSuave(tc, -g.prep, -.25) * (1 - a3HiSuave(tc, -C.bote, 0)), vai = a3HiSuave(tc, -C.bote, 0) * (1 - a3HiSuave(tc, .12, .4)); pava = -.32 * arma + .62 * vai; py += -.14 * arma + .02 * vai; ppit += -.07 * arma + .12 * vai; prol += .06 * dirC * (g.mordida === 'trio' ? arma - vai : 0); }
  else if (veneno){ const a = a3HiSuave(tc, -g.prep, -.1); ppit -= .1 * a; py += .1 * a; }
  if (e.ruge > 0){ ppit -= .14 * Math.sin(Math.min(1, e.ruge) * 3.1); py += .08; }
  if (e.quebra > 0){ py -= .26; ppit += .1; prol += .05 * Math.sin(tp * 2.2); } else if (e.stun > 0) py -= .12;
  const and = Math.min(1, Math.hypot(M.vx, M.vz) / 1.6); M.anda = (M.anda || 0) + (and - (M.anda || 0)) * (1 - Math.exp(-dt * 6));
  let morre = 0; if (!vivo){ morre = a3HiSuave(e.t, .3, 1.35); py = -.72 * morre; ppit = .16 * morre; prol = .2 * morre; pyaw = 0; pava = 0; }
  if (dt > 0){ a3HiMola(c, 'y', 'vy', py, vivo ? 9 : 5, .62, dt); a3HiMola(c, 'pit', 'vpit', ppit, 10, .6, dt); a3HiMola(c, 'rol', 'vrol', prol - M.vgiro * .05, 8, .6, dt); a3HiMola(c, 'ava', 'vava', pava, 14, .75, dt); a3HiMola(c, 'yaw', 'vyaw', pyaw, cauda ? 20 : 9, .8, dt); }
  /* entrada: emerge do chão já de pescoços erguidos */
  const ent = e.entra > 0 ? Math.min(1, e.entra / .8) : 0, afunda = ent * ent * 5.4;
  const yawT = M.giro + c.yaw, sY = Math.sin(yawT), cY = Math.cos(yawT), gx = e.x, gy = e.y - afunda + (e.altSalto || 0), gz = e.z;
  M.grp.position.set(gx, gy, gz); M.grp.rotation.set(0, yawT, 0); M.grp.scale.setScalar(k);
  X.gx = gx; X.gy = gy; X.gz = gz; X.si = sY; X.co = cY; X.k = k; X.M = M; const local = a3HiLocal, mundo = a3HiMundo;
  /* tronco: gira em volta do ventre */
  X.e.set(c.pit, 0, c.rol); M.qC.setFromEuler(X.e); M.pC.set(0, 1.15 + c.y, -.55 + c.ava);
  const corpo = a3HiCorpo;
  corpo(M.peito.position, 0, 1.6, .1); M.peito.quaternion.copy(M.qC); const rs = 1 + .012 * resp; M.peito.scale.set(rs, 1, rs);
  X.e.set(c.pit * .45, 0, c.rol * .8 + .03 * Math.sin(tp * 2.6) * M.anda); X.q.setFromEuler(X.e); X.a.set(0, 1.35 - 1.15, -1.4 + .55).applyQuaternion(X.q); M.quadril.position.copy(X.a).add(M.pC); M.quadril.position.z -= c.ava * .45; M.quadril.quaternion.copy(X.q);
  /* cauda: cada elo segue o anterior com atraso; arrasta quando o corpo vira */
  { let p = X.b.copy(C.cauda ? X.a.set(0, C.cauda[0][1] - 1.35, C.cauda[0][2] + 1.4) : X.a).applyQuaternion(X.q).add(M.quadril.position), ac = 0;
    for (let j = 0; j < 7; j++){ const on = .06 + .035 * j, al = on * Math.sin(tp * (vivo ? 1.25 : 0) - j * .7) * (1 + M.anda * .8) + chicote * (.30 + .05 * j) - (M.vgiro + c.vyaw * .5) * .06 * (j + 1);
      if (dt > 0){ const w = 11 - j * .9, n = 2, h = dt / n; for (let q = 0; q < n; q++){ M.raboV[j] += (w * w * (al - M.raboYaw[j]) - 1.1 * w * M.raboV[j]) * h; M.raboYaw[j] += M.raboV[j] * h; } }
      ac += M.raboYaw[j]; const o = M.elos[j], a = C.cauda[j], b = C.cauda[j + 1] || [0, .16, -7.4], L = Math.hypot(b[1] - a[1], b[2] - a[2]); o.position.copy(p); const y1 = Math.max(C.caudaR[Math.min(6, j + 1)] * .8, b[1] + (c.y + .1 * Math.sin(tp * 1.1 - j)) * Math.max(0, 1 - j * .3) + (cauda && tz < .4 ? .25 * Math.abs(chicote) * Math.sin(j / 6 * 3.1) : 0)), dy = Math.max(-L * .9, Math.min(L * .9, y1 - p.y)), hz = Math.sqrt(L * L - dy * dy);
      X.c.set(-Math.sin(ac) * hz, dy, -Math.cos(ac) * hz); X.e.set(0, ac, 0); X.q.setFromEuler(X.e); X.d.set(0, b[1] - a[1], b[2] - a[2]).normalize().applyQuaternion(X.q); X.a.copy(X.c).normalize(); X.q2.setFromUnitVectors(X.d, X.a); o.quaternion.copy(X.q2).multiply(X.q); p.add(X.c); }
    M.cauda.rotation.y = cauda ? chicote * (tz <= .3 ? 1 : .4) : M.raboYaw[0]; }
  /* patas: plantadas no mundo; passo em pares diagonais */
  for (let q = 0; q < 4; q++){ const P = M.patas[q], o1 = M.patas[q ^ 1], o2 = M.patas[(q + 2) % 4];
    mundo(X.a, P.casa.x, 0, P.casa.z); X.a.x += M.vx * .2; X.a.z += M.vz * .2; const yG = chao(X.a.x, X.a.z);
    if (P.giro == null || ent > 0){ P.pe.set(X.a.x, yG, X.a.z); P.giro = yawT; P.t = -1; }
    const longe = Math.hypot(P.pe.x - X.a.x, P.pe.z - X.a.z) / k, dg = Math.atan2(Math.sin(yawT - P.giro), Math.cos(yawT - P.giro));
    const bate = cauda && P.f === 0 && tz > -cauda.prep * .8 && tz < .02;
    if (P.t < 0 && vivo && !bate && dt > 0 && (longe > C.passo.dist || Math.abs(dg) > .42 || longe > .2 && and < .05 && !emGolpe) && (o1.t < 0 && o2.t < 0 || longe > 1.5)){ P.t = 0; P.de.copy(P.pe); P.giroDe = P.giro; P.dur = C.passo.dur * (longe > 1.2 ? .7 : 1); }
    let ergue = 0;
    if (P.t >= 0){ P.t += dt; const f = Math.min(1, P.t / P.dur), s = f * f * (3 - 2 * f); P.pe.set(P.de.x + (X.a.x - P.de.x) * s, 0, P.de.z + (X.a.z - P.de.z) * s); P.pe.y = P.de.y + (yG - P.de.y) * s; ergue = Math.sin(f * Math.PI) * C.passo.alto * (.6 + .4 * Math.min(1, longe + .3)); P.giro = P.giroDe + Math.atan2(Math.sin(yawT - P.giroDe), Math.cos(yawT - P.giroDe)) * s;
      if (f >= 1){ P.t = -1; if (vivo) a3HiPisada(J, e, M, P, .5); } }
    if (bate){ const s = a3HiSuave(tz, -cauda.prep * .8, -.3) * (1 - a3HiSuave(tz, -.14, .0)); ergue = .95 * s; P.bateu = false; }
    else if (cauda && P.f === 0 && tz >= .0 && tz < .2 && !P.bateu){ P.bateu = true; a3HiPisada(J, e, M, P, 1.25); }
    corpo(X.t0, P.A.x, P.A.y, P.A.z); if (P.f) X.t0.copy(P.A).sub(X.f.set(0, 1.35, -1.4)).applyQuaternion(M.quadril.quaternion).add(M.quadril.position);
    local(X.b, P.pe.x, P.pe.y, P.pe.z); X.b.y += P.casa.y + ergue; if (!vivo){ X.b.x += P.s * .35 * morre; }
    /* dois ossos */
    X.c.copy(X.b).sub(X.t0); let D = X.c.length(); const mx = (P.l1 + P.l2) * .995; if (D > mx){ X.c.multiplyScalar(mx / D); X.b.copy(X.t0).add(X.c); D = mx; } X.c.normalize();
    X.d.set(P.s * .85, .25, P.f ? .8 : -.75); X.d.addScaledVector(X.c, -X.d.dot(X.c)).normalize();
    const ca = Math.max(-1, Math.min(1, (P.l1 * P.l1 + D * D - P.l2 * P.l2) / (2 * P.l1 * D))), sa = Math.sqrt(1 - ca * ca); X.f.copy(X.t0).addScaledVector(X.c, P.l1 * ca).addScaledVector(X.d, P.l1 * sa);
    a3HiVira(P.o[0], X.t0, X.f, X.b, P.b1); X.g.set(X.f.x, X.f.y - .5, X.f.z + (P.f ? 1 : -1)); a3HiVira(P.o[1], X.f, X.b, X.g, P.b2);
    P.o[2].position.copy(X.b); X.e.set(ergue * (P.f ? .9 : .75) + (cauda && P.f === 0 ? .3 * ergue : 0), Math.atan2(Math.sin(P.giro - yawT), Math.cos(P.giro - yawT)), 0); P.o[2].quaternion.setFromEuler(X.e); }
  /* ---- mentes */
  a3HidraMentes(J, e, M, dt, H, vivo, emGolpe ? g : null, tc, mundo);
  /* ---- pescoços: afasta os que se cruzam, depois resolve a curva de cada um */
  for (const h of M.cabecas) h.empurra.multiplyScalar(Math.exp(-dt * 6));
  for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++){ const A = M.cabecas[a], B = M.cabecas[b]; if (A.corte >= 0 || B.corte >= 0 || A.rope || B.rope) continue;
    let r = .84 * (A.k + B.k) * k * .5 * 1.25; X.a.copy(A.P).sub(B.P); let d = X.a.length() || .01; const la = A.golpeG && A.tcg > -C.bote && A.tcg < .15, lb = B.golpeG && B.tcg > -C.bote && B.tcg < .15;
    if (d < r && dt > 0){ const f = (r - d) / d * Math.min(1, dt * 14); if (!la) A.P.addScaledVector(X.a, f * (lb ? 1 : .5)); if (!lb) B.P.addScaledVector(X.a, -f * (la ? 1 : .5)); }
    X.a.copy(A.meio).sub(B.meio); d = X.a.length() || .01; r = .74; if (d < r){ const f = (r - d) / d * Math.min(1, dt * 9 + (dt ? 0 : 0)); A.empurra.addScaledVector(X.a, f); B.empurra.addScaledVector(X.a, -f); } }
  for (const h of M.cabecas) a3HidraPescoco(J, e, M, h, dt, X, k, local, mundo, corpo, chao, vivo);
  /* ---- pele */
  const U = M.U, V = U.uCab.value; for (const h of M.cabecas){ const v = V[h.n]; v.x = h.olho * (vivo && h.corte < 0 ? 1 : 0); v.y = h.veia; v.z = Math.min(1, h.ferida); v.w = h.palidez; }
  V[7].set(0, veneno ? .8 * a3HiSuave(tc, -g.prep, -.1) : .06, Math.max(0, .55 - e.hp / e.max), 0);
  a3Furo(J); U.uOp.value = 1 - Math.min(1, (1 - op) * 1.6) * .88; U.uFlash.value.w = 0; for (const h of M.cabecas) U.uDor.value[h.n] = Math.min(.42, (h.dor || 0) * (h.dor || 0) * .42); U.uDor.value[7] = Math.min(.12, (e.flash || 0) * (e.flash || 0) * .1);   /* o clarão é só de quem apanhou */ const sm = vivo ? 0 : a3HiSuave(e.t, C.morte.some, C.morte.fim - .1); U.uCinza.value = sm; M.m1.castShadow = sm < .5;
}
function a3HiPisada(J, e, M, P, forca){
  const d = Math.hypot(J.h.x - e.x, J.h.z - e.z), q = Math.max(0, 1 - d / 16); M.pousos++;
  a3dPoeira(J, P.pe.x, P.pe.z, forca > 1 ? 9 : 4, .3 + .25 * forca, {tam:.7 + .4 * forca, op:.7, sobe:.4, dur:1.1, cor:0x806c58});
  if (forca > 1){ a3dLascas(J, P.pe.x, P.pe.z, 5, .8); }
  if (q > .03){ a3dTremor(J, (forca > 1 ? .3 : .1) * q); if (typeof som === 'function') som('pisada', {intervalo:110, vol:.3 + .6 * q * Math.min(1, forca)}); }
}
/* ---------------------------------------------------------------- o que cada cabeça quer */
function a3HidraMentes(J, e, M, dt, H, vivo, g, tc, mundo){
  const C = A3_HI, X = a3HiX, tp = J.tempo, k = e.b.alt / M.alt, R = M.sorte, vida = e.hp / e.max;
  /* escolhe quem ataca quando o golpe nasce */
  if (g && g !== M.gVisto){ M.gVisto = g; M.fila = null; for (const h of M.cabecas) h.cansaco = Math.max(0, (h.cansaco || 0) - 1);
    if (g.mordida){ const n = g.mordida === 'trio' ? 3 : 1, vit = H.filter(A => a3dNaArea(e, A.x, A.z)), ref = e.alvo && !e.alvo.caido ? e.alvo : J.h, L = a3HiOrdem(M, X.a.set(ref.x, 1, ref.z)).slice(0, n);
      L.forEach((h, q) => { h.golpeG = g; h.atraso = q * .075; h.vitima = vit[q % Math.max(1, vit.length)] || ref; h.lado = q ? (q === 1 ? 1 : -1) * (h.i < 0 ? -1 : 1) : 0; h.cansaco = 3; a3HiEstado(h, 'bote', 9); }); }
    else if (g.veneno){ M.fila = a3HiOrdem(M, null); M.fila.slice(0, g.n).forEach((h, q) => { h.ordemV = q; if (h.estado !== 'dor') a3HiEstado(h, 'cospe', 9); }); }
    else if (g.cauda) for (const h of M.cabecas) if (h.corte < 0) a3HiEstado(h, 'firma', g.prep + .35); }
  if (!g) M.gVisto = null;
  /* cortes pela vida */
  if (vivo && M.cortes < C.cortes.length && vida <= C.cortes[M.cortes] && !(e.entra > 0)){ M.cortes++; const L = M.cabecas.filter(h => h.corte < 0 && h.i !== 0 && !h.golpeG), esq = M.cabecas.filter(h => h.corte < 0 && h.i < 0).length, dir = M.cabecas.filter(h => h.corte < 0 && h.i > 0).length;
    const D = L.filter(h => h.i < 0 ? esq > 1 : dir > 1).sort((a, b) => b.ferida - a.ferida || Math.abs(b.i) - Math.abs(a.i)); if (D[0]) a3HiCortar(J, e, M, D[0]); else M.cortes--; }
  /* briga entre vizinhas */
  M.briga -= dt; if (vivo && M.briga < 0 && !g && !(e.stun > 0)){ M.briga = 3.5 + R() * 4; const L = M.cabecas.filter(h => h.corte < 0 && (h.estado === 'vigia' || h.estado === 'estranha')); for (const h of L){ const o = M.cabecas[h.n + (h.i < 0 ? 1 : -1)]; if (o && o !== h && L.includes(o) && R() < h.G.ousadia * .6){ a3HiEstado(h, 'briga', 1.15); h.rival = o; a3HiEstado(o, 'encolhe', 1.3); o.rival = h; break; } } }
  if (e.ruge > 0 && !(M.rugiu > 0)){ M.rugiu = 1.6; for (const h of M.cabecas) if (h.corte < 0) a3HiEstado(h, 'ruge', 1.1 + .1 * Math.abs(h.i)); } M.rugiu = Math.max(0, (M.rugiu || 0) - dt);
  const caido = e.quebra > 0 || e.stun > .5;
  for (const h of M.cabecas){
    h.t += dt; h.fase += dt * h.G.ritmo; const G = h.G, s = h.i < 0 ? -1 : 1, f = h.fase;
    if (h.corte >= 0){ h.corte += dt; h.olho *= Math.exp(-dt * 3); h.veia += ((h.corte % 3.4 < .5 ? 1 : .25) - h.veia) * Math.min(1, dt * 5); continue; }
    if (!vivo){ h.golpeG = null; continue; }
    /* dor: a pancada chega no lado certo (a3dFerir marca .choque) */
    if (h.choque > 0){ const q = h.choque; h.choque = 0; h.ferida = Math.min(1, h.ferida + .05 * q); h.dor = Math.max(h.dor || 0, q); h.Vel.x += (e.impX || 0) * 5.5 * q; h.Vel.z += (e.impZ || 0) * 5.5 * q; h.Vel.y += (q > .9 ? 2.6 : -1.2); h.giroR += s * q * .5; if (q > .9 && !h.golpeG && h.estado !== 'cospe'){ a3HiEstado(h, 'dor', .45 + .4 * G.medo); } }
    h.dor = Math.max(0, (h.dor || 0) - dt * 3); h.ferida = Math.max(vida < .6 ? .25 : 0, h.ferida - dt * .02); h.palidez = Math.max(0, h.palidez - dt * .06);
    /* golpe interrompido solta a cabeça */
    if (h.golpeG){ h.tcg = (h.golpeG === g ? tc : (h.tcg ?? 9) + dt) - (h.golpeG === g ? h.atraso : 0); if (h.golpeG !== g && h.tcg < 0 || h.tcg > .42){ h.golpeG = null; a3HiEstado(h, 'recua', .55); } }
    if (h.estado === 'cospe' && !(g && g.veneno) && !h.tiros.length && h.t > .3){ if (h.disparo < -.35) a3HiEstado(h, 'recua', .6); }
    if (caido && h.estado !== 'tonta' && !h.golpeG) a3HiEstado(h, 'tonta', 9); if (h.estado === 'tonta' && !caido) a3HiEstado(h, 'recua', .7);
    if (h.t > h.dur){   /* escolhe o que fazer sozinha */
      const r = R(); if (h.estado === 'vigia' && r < .55 * G.ousadia) a3HiEstado(h, 'ameaca', .8 + R() * .8); else if (h.estado === 'vigia' && r < .8) a3HiEstado(h, 'estranha', 1 + R() * 1.4); else a3HiEstado(h, 'vigia', (1.6 + R() * 3) / G.ritmo); h.quer = R() * 2 - 1; }
    /* para quem olha: um herói diferente por cabeça, trocado no tempo dela */
    h.alvoT -= dt; if (h.alvoT <= 0 || !h.alvo || h.alvo.caido){ h.alvoT = 1.5 + R() * 3 / G.ritmo; h.alvo = H[(h.n + Math.floor(R() * H.length)) % H.length] || J.h; }
    const A = h.golpeG ? h.vitima : h.alvo; mundo(h.alvoP, h.casa.x, h.casa.y, h.casa.z);
    let w = 4.4, z = .82, boca = .05, crista = .35, olho = .9, veia = .06, lingua = 0, rolo = .1 * Math.sin(f * .9), giraV = 5; h.olha.set(A.x, (A.y || 0) + 1.15, A.z);
    const bal = .32 * k; h.alvoP.x += bal * (Math.sin(f * 1.1) + .5 * Math.sin(f * 2.3 + h.n)); h.alvoP.y += bal * (.7 * Math.sin(f * .83 + 1.3) + .3 * Math.sin(f * 1.9)); h.alvoP.z += bal * .8 * Math.sin(f * .71 + h.n);
    /* parte da frente se inclina para o alvo dela */
    { const dx = A.x - e.x, dz = A.z - e.z, d = Math.hypot(dx, dz) || 1, p = Math.min(.8, d * .1) * k; h.alvoP.x += dx / d * p; h.alvoP.z += dz / d * p; }
    switch (h.estado){
      case 'vigia': { const l = (f * .37 + h.n * .29) % 1; lingua = l < .16 ? Math.sin(l / .16 * Math.PI) : 0; boca = .05 + .08 * lingua; if (Math.sin(f * .31 + h.n) > .72){ h.olha.x += 5 * (h.quer || .5); h.olha.y += 1.2; } break; }
      case 'estranha': rolo = .5 * (h.quer > 0 ? 1 : -1); h.alvoP.y -= .55 * k; w = 5; { const dx = A.x - h.alvoP.x, dz = A.z - h.alvoP.z, d = Math.hypot(dx, dz) || 1; h.alvoP.x += dx / d * .9 * k; h.alvoP.z += dz / d * .9 * k; } lingua = Math.max(0, Math.sin(f * 7)) * .9; boca = .1; crista = .55; break;
      case 'ameaca': { const q = a3HiSuave(h.t, 0, .3); h.alvoP.y += .5 * k * q; h.alvoP.z -= 0; boca = .75 * q + .04 * Math.sin(tp * 31 + h.n); crista = 1.05; olho = 1.5; w = 6; h.alvoP.x += .05 * Math.sin(tp * 26 + h.n); lingua = .5; break; }
      case 'ruge': { const q = Math.sin(Math.min(1, h.t / h.dur) * Math.PI); h.alvoP.y += .75 * k * q; h.olha.y += 5 * q; boca = 1.0 * q + .05 * Math.sin(tp * 37 + h.n); crista = 1.15; olho = 2; veia = .5 * q; w = 7; lingua = .4; break; }
      case 'briga': { const o = h.rival, q = Math.sin(Math.min(1, h.t / .5) * Math.PI); h.olha.copy(o.P); h.alvoP.lerp(o.P, .42 * Math.max(0, q)); boca = h.t < .36 ? .8 : .08; crista = 1; w = 10; olho = 1.4; giraV = 12; break; }
      case 'encolhe': { const o = h.rival; h.olha.copy(o.P); X.a.copy(h.P).sub(o.P).setY(0).normalize(); h.alvoP.addScaledVector(X.a, .8 * k * (1 - h.t / h.dur)); h.alvoP.y -= .3 * k; boca = h.t > .4 && h.t < 1 ? .7 : .1; crista = h.t > .4 ? 1 : .1; w = 9; giraV = 10; break; }
      case 'dor': { const q = 1 - h.t / h.dur; h.alvoP.x += (e.impX || 0) * 1.3 * q * k; h.alvoP.z += (e.impZ || 0) * 1.3 * q * k; h.alvoP.y -= .4 * q; h.olha.x -= (e.impX || 0) * 9; h.olha.z -= (e.impZ || 0) * 9; h.olha.x += s * 6 * q; h.olha.y += 3 * q; boca = .85 * q; crista = .05; olho = .5; rolo += s * .5 * q; w = 9; giraV = 11; break; }
      case 'recua': crista = .5; boca = .22 * (1 - h.t / h.dur); w = 5.5; break;
      case 'firma': h.alvoP.y += .5 * k; crista = .9; boca = .35; w = 7; break;
      case 'tonta': h.alvoP.y = e.y + ((h.i ? h.n % 2 ? 1.5 : 2.9 : 3.5) + .4 * Math.sin(f * 1.4 + h.n)) * k; h.alvoP.x += .5 * Math.sin(f * 1.7) * k; h.olha.y = e.y; boca = .45 + .06 * Math.sin(f * 2); crista = 0; olho = .3; lingua = .8; rolo = .5 * Math.sin(f * 1.1); w = 3.4; giraV = 3; break;
      case 'cospe': { const q = h.ordemV || 0, a = g && g.veneno ? a3HiSuave(tc, -g.prep, -.12) : 1; h.alvoP.y += (.55 + .1 * (q % 2)) * k * a; h.olha.y += 3.2 * a; veia = .3 + 1.1 * a; crista = .6 + .5 * a; olho = 1 + a; h.bolo = Math.max(-.2, a * .9 - .05); w = 7; boca = .12 + .1 * a; break; }
      case 'bote': { const p = (h.golpeG || g || {prep:.8}).prep, q = a3HiSuave(h.tcg, -p, -p * .45), gx = Math.sin(M.giro), gz = Math.cos(M.giro); h.alvoP.x -= gx * 1.25 * q * k; h.alvoP.z -= gz * 1.25 * q * k; h.alvoP.y += .25 * q * k; h.alvoP.x += .04 * Math.sin(tp * 43) * q; boca = .16 + .78 * q; crista = .4 + .75 * q; olho = 1 + 1.3 * q; w = 8; giraV = 12; rolo = .22 * (h.lado || 0) * q; break; }
    }
    /* cuspe: a garganta empurra e a cabeça dá o coice */
    for (let i = h.tiros.length - 1; i >= 0; i--){ h.tiros[i] -= dt; if (h.tiros[i] <= 0){ h.tiros.splice(i, 1); h.disparo = 0; const D = h.D; h.Vel.addScaledVector(D, -7); h.bolo = -1; h.tosse = 1; } }
    h.disparo -= dt; h.tosse = Math.max(0, h.tosse - dt * 3.2); if (h.tiros.length && h.tiros[0] < .16) boca = 1; if (h.tosse > 0){ boca = Math.max(boca, Math.min(1.05, h.tosse * 1.5)); veia += 1.4 * h.tosse; olho += h.tosse; }
    /* bote: caminho direto e exato da espreita ao alvo */
    h.exato = false;
    if (h.golpeG && h.tcg > -C.bote && h.tcg < C.mordida){ const G2 = h.golpeG;
      if (!h.voando){ h.voando = true; h.golpeDe.copy(h.P); const V = h.vitima; let dx = V.x - G2.x, dz = V.z - G2.z, d = Math.hypot(dx, dz) || .01; if (G2.r){ const base = Math.atan2(G2.fx, G2.fz); let a = Math.atan2(Math.sin(Math.atan2(dx, dz) - base), Math.cos(Math.atan2(dx, dz) - base)); const lim = G2.ang * .42; a = Math.max(-lim, Math.min(lim, a)) + (h.lado || 0) * .16; d = Math.max(3.3 * k, Math.min(G2.r * .93, d)); dx = Math.sin(base + a) * d; dz = Math.cos(base + a) * d; }
        h.contato.set(G2.x + dx, a3dChao(J, G2.z + dz) + 1.05, G2.z + dz); X.a.copy(h.contato).sub(h.golpeDe).normalize(); X.a.y = Math.max(-.62, X.a.y); X.a.normalize(); h.contato.addScaledVector(X.a, -C.focinho * h.k * k); }
      const q = Math.max(0, Math.min(1, (h.tcg + C.bote) / C.bote)), s2 = Math.pow(q, 2.1); h.P.copy(h.golpeDe).lerp(h.contato, s2); h.P.y += Math.sin(q * Math.PI) * .28 * k; h.Vel.set(0, 0, 0); h.exato = true;
      boca = h.tcg < -.035 ? 1.02 : .04; crista = h.tcg < 0 ? .25 : .7; olho = 2.4; giraV = 40; if (h.tcg >= 0){ h.P.x += Math.sin(tp * 47) * .07 * k; rolo = .35 * Math.sin(h.tcg * 46); if (!h.fechou){ h.fechou = true; a3dPoeira(J, h.contato.x, h.contato.z, 3, .35, {tam:.6, op:.6, dur:.6, cor:0x7a6a52}); } }
      h.olha.copy(h.contato).addScaledVector(X.a.copy(h.contato).sub(h.golpeDe).normalize(), 3); }
    else { h.voando = false; h.fechou = false; }
    if (!h.exato && dt > 0) a3HiMolaV(h.P, h.Vel, h.alvoP, w, z, dt);
    if (h.P.lengthSq() === 0 || M.nova == null) h.P.copy(h.alvoP);
    { const y = a3dChao(J, h.P.z) + .34 * k; if (h.P.y < y){ h.P.y = y; if (h.Vel.y < 0) h.Vel.y *= -.2; } }
    const sv = 1 - Math.exp(-dt * 11), golpe = h.golpeG ? 1 : sv; h.boca = golpe === 1 ? boca : h.boca + (boca - h.boca) * sv; h.cristaK += (crista - h.cristaK) * (1 - Math.exp(-dt * 9)); h.olho += (olho - h.olho) * (1 - Math.exp(-dt * 8)); h.veia += (veia + (h.i ? 0 : .04) * Math.sin(tp * 2) - h.veia) * (1 - Math.exp(-dt * 8)); h.lingua += (lingua - h.lingua) * (1 - Math.exp(-dt * 20)); h.rolo += (rolo - h.rolo) * (1 - Math.exp(-dt * 6)); h.giroR *= Math.exp(-dt * 7);
    /* direção do olhar com inércia */
    X.a.copy(h.olha).sub(h.P).normalize(); const qd = 1 - Math.exp(-dt * giraV); h.D.lerp(X.a, h.exato || dt === 0 ? .85 : qd).normalize();
  }
  M.nova = false;
}
/* ---------------------------------------------------------------- a curva */
function a3HidraPescoco(J, e, M, h, dt, X, k, local, mundo, corpo, chao, vivo){
  const C = A3_HI, nj = C.nj, B = h.B, G = h.G;
  corpo(B[0], h.base.x, h.base.y, h.base.z); X.n0.copy(h.dir).applyQuaternion(M.qC);
  if (!vivo && !h.rope && e.t > .1 + C.morte.intervalo * C.morte.ordem.indexOf(h.n)){ a3HiSoltar(J, M, h, 0, mundo); if (h.n % 2 === 0 || !h.i) a3dTremor(J, .12); }
  let L = h.L, cr = 1; const cortada = h.corte >= 0;
  if (cortada){ const R = C.rebrota, vida = e.hp / e.max;
    if (vivo && vida > R.ate && h.corte > R.espera){ cr = Math.min(1, (h.corte - R.espera) / R.dur); if (cr >= 1){ h.corte = -1; h.rope = null; h.cresce = 1; h.palidez = 1; h.ferida = 0; a3HiEstado(h, 'ruge', .9); } }
    else { const t = h.corte % 4.2; cr = h.corte > 2.6 && vivo ? .22 * Math.sin(Math.min(1, Math.max(0, t - 1) / 1.8) * Math.PI) : 0; }
    h.fumo = (h.fumo || 0) - dt; if (vivo && h.fumo <= 0 && h.corte > .1){ h.fumo = J.leve ? .5 : .24; const b = h.ossos[C.corte]; mundo(X.a, b.position.x, b.position.y, b.position.z); if (typeof a3Sopro === 'function'){ if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0); a3Sopro(J, X.a.x, X.a.y, X.a.z, M.sorte() * 6.28, .5, .8, {tam:.8, op:.5, sobe:1.5, dur:1.3, cor:h.corte < 1 ? 0x3d5a22 : 0x4c5a40}); } }
    /* o toco se contorce sozinho */
    if (!(h.corte < 0)){ const f = h.fase * 1.9, d = Math.exp(-h.corte * .5); mundo(X.a, h.casa.x * (.75 + .2 * Math.sin(f)), 3.1 + .5 * Math.sin(f * .8 + 1) + (cr > .3 ? cr * 1.6 : 0), h.casa.z * .7 + 1 + (.4 + d) * Math.sin(f * 1.3 + 2)); if (dt > 0 && vivo) a3HiMolaV(h.P, h.Vel, X.a, 6, .5, dt); const lib = X.b.copy(h.P); X.a.set(Math.sin(f) * .5, .8, .6); h.D.lerp(X.a, .1).normalize(); L = h.L * (C.corte / (nj - 1) + (cr > .3 ? cr * (1 - C.corte / (nj - 1)) : 0) + .02); } }
  const solto = h.rope && h.rope.de === 0;
  if (!solto){
    local(B[3], h.P.x, h.P.y, h.P.z);
    X.a.copy(B[3]).sub(B[0]); const cd = X.a.length(), mx = L * (h.exato ? C.estica : 1.02); if (cd > mx){ B[3].copy(B[0]).addScaledVector(X.a, mx / cd); if (!h.exato){ mundo(h.P, B[3].x, B[3].y, B[3].z); } }
    /* fim da curva: entra por trás do crânio; olhar em coordenadas do corpo */
    const s = Math.sin(M.grp.rotation.y), c = Math.cos(M.grp.rotation.y); X.f.set(h.D.x * c - h.D.z * s, h.D.y, h.D.x * s + h.D.z * c).normalize();
    X.g.copy(X.f).multiplyScalar(h.exato ? 1 : .8); if (!h.exato){ X.g.y += .34; } X.g.normalize();
    /* comprimento: afina as alças até a curva medir L */
    if (!cortada && !h.exato) L = Math.max(.66 * L, Math.min(L, X.a.copy(B[3]).sub(B[0]).length() * 1.2));   /* o pescoço recolhe músculo em vez de dobrar em quina */
    let lo = .05, hi = 1.7; for (let q = 0; q < 7; q++){ const m = (lo + hi) / 2; a3HiAlcas(B, X, m * L, h); if (a3HiMede(B, 7) > L) hi = m; else lo = m; } a3HiAlcas(B, X, (lo + hi) / 2 * L, h);
    /* onda viva + atraso das alças (chicote) */
    const on = (h.exato ? 0 : 1) * .24, f = h.fase; B[1].x += on * Math.sin(f * 1.3) + h.empurra.x; B[1].z += h.empurra.z; B[2].x += on * Math.sin(f * 1.3 - 1.4) + h.empurra.x * 1.3; B[2].y += on * .6 * Math.sin(f * 1.7 + 2) + h.empurra.y; B[2].z += on * .5 * Math.sin(f - 1) + h.empurra.z * 1.3;
    if (dt > 0 && M.nova === false && h.h1.lengthSq() > 0 && !h.exato){ a3HiMolaV(h.h1, h.v1, B[1], 13, .7, dt); a3HiMolaV(h.h2, h.v2, B[2], 9.5, .62, dt); B[1].copy(h.h1); B[2].copy(h.h2); } else { h.h1.copy(B[1]); h.h2.copy(B[2]); h.v1.set(0, 0, 0); h.v2.set(0, 0, 0); }
    /* amostra e reparte por comprimento */
    const n = 21, P = X.pts, ac = X.ac; ac[0] = 0; for (let i = 0; i < n; i++){ a3HiBez(P[i], B, i / (n - 1)); if (i) ac[i] = ac[i - 1] + P[i].distanceTo(P[i - 1]); } const tot = ac[n - 1]; h.meio.copy(P[11]);
    X.t0.copy(P[1]).sub(P[0]).normalize(); X.w.set(0, .15, 1).applyQuaternion(M.qC); X.w.addScaledVector(X.t0, -X.w.dot(X.t0)).normalize();   /* ventre para a frente */
    const lim = cortada ? (cr > .3 ? nj : C.corte + 1) : nj; let q = 1;
    for (let j = 0; j < nj; j++){ const fr = cortada && cr <= .3 ? Math.min(1, j / C.corte) : j / (nj - 1), alvo = fr * tot; while (q < n - 1 && ac[q] < alvo) q++; const u = (alvo - ac[q - 1]) / Math.max(1e-5, ac[q] - ac[q - 1]); X.a.copy(P[q - 1]).lerp(P[q], u); X.y.copy(P[q]).sub(P[q - 1]).normalize();
      if (q < n - 1){ X.b.copy(P[q + 1]).sub(P[q]).normalize(); X.y.lerp(X.b, u * .5 + .0).normalize(); } if (q > 1){ X.b.copy(P[q - 1]).sub(P[q - 2]).normalize(); X.y.lerp(X.b, (1 - u) * .5).normalize(); }
      /* transporte paralelo do ventre */
      X.q.setFromUnitVectors(X.t0, X.y); X.w.applyQuaternion(X.q); X.w.addScaledVector(X.y, -X.w.dot(X.y)).normalize(); X.t0.copy(X.y);
      if (j === nj - 1 || j === nj - 2) {} const o = h.ossos[j];
      if (!(cortada && h.rope && j >= C.corte + 1)){ if (h.rope && j === C.corte){} o.position.copy(X.a); o.userData.t = o.userData.t || new THREE.Vector3(); o.userData.w = o.userData.w || new THREE.Vector3(); o.userData.t.copy(X.y); o.userData.w.copy(X.w); } }
    /* torção: o ventre do fim da curva casa com o queixo, repartida ao longo do pescoço */
    X.d.set(0, 1, 0); X.x.crossVectors(X.d, X.f).normalize(); X.d.crossVectors(X.f, X.x); const roll = h.rolo + h.giroR; X.q.setFromAxisAngle(X.f, roll); X.d.applyQuaternion(X.q);   /* alto da cabeça */
    const ult = h.ossos[cortada && cr <= .3 ? C.corte : nj - 1].userData; X.b.copy(X.d).multiplyScalar(-1); X.b.addScaledVector(ult.t, -X.b.dot(ult.t)).normalize(); X.c.crossVectors(ult.w, X.b); let tor = Math.atan2(X.c.dot(ult.t), ult.w.dot(X.b)); if (cortada && cr <= .3) tor = 0;
    if (h.torAnt != null){ while (tor - h.torAnt > Math.PI) tor -= 6.28318; while (tor - h.torAnt < -Math.PI) tor += 6.28318; if (Math.abs(tor) > 4) tor = Math.atan2(Math.sin(tor), Math.cos(tor)); } h.torAnt = tor;
    for (let j = 0; j < nj; j++){ if (cortada && cr <= .3 && j > C.corte) break; const o = h.ossos[j], r = j / (nj - 1); if (h.rope && j > C.corte) break; X.q.setFromAxisAngle(o.userData.t, tor * r * r); X.w.copy(o.userData.w).applyQuaternion(X.q); X.x.crossVectors(o.userData.t, X.w); o.quaternion.setFromRotationMatrix(X.m.makeBasis(X.x, o.userData.t, X.w));
      let g = 1 + .02 * Math.sin(J.tempo * 1.35 - j * .3); if (h.bolo > -.5){ const d = (r - h.bolo) / .13; g += .34 * Math.exp(-d * d); } if (h.exato) g *= .94; if (cortada) g *= j > C.corte ? .35 + .65 * cr : 1 + (j === C.corte ? .3 * cr + .03 * Math.sin(J.tempo * 6) : 0); o.scale.set(g, 1, g); }
    if (!h.rope || cr > .3){ const b = h.ossos[C.corte]; h.toco.position.copy(b.position); h.toco.quaternion.copy(b.quaternion); h.toco.scale.copy(b.scale); if (cr > .3 && cortada) h.rope = null;
      X.x.crossVectors(X.d, X.f); h.cab.quaternion.setFromRotationMatrix(X.m.makeBasis(X.x, X.d, X.f)); const u = h.ossos[nj - 1].position; h.cab.position.copy(u).addScaledVector(X.f, -.05 * h.k); const es = cortada ? .15 + .85 * cr : 1; h.cab.scale.setScalar(es); }
  }
  if (h.rope) a3HiCorda(J, M, h, dt, X, k, local, chao, vivo, e);
  h.queixo.rotation.x = .72 * h.boca; const cz = h.cristaK; h.crista.scale.set(.42 + .62 * cz, .5 + .5 * cz, 1.25 - .3 * cz); h.crista.rotation.x = -.35 * (1 - cz);
  const li = h.lingua; h.li1.rotation.x = .72 * h.boca * .55 + .08; h.li1.scale.set(1, 1, .62 + .45 * li); h.li2.rotation.x = .5 * li * Math.sin(J.tempo * 21 + h.n) + .25 * h.boca; h.li2.scale.setScalar(.8 + .3 * li);
}
function a3HiAlcas(B, X, s, h){ B[1].copy(B[0]).addScaledVector(X.n0, s * .78); B[2].copy(B[3]).addScaledVector(X.g, -s * .5); }
function a3HiBez(o, B, t){ const a = 1 - t, b0 = a * a * a, b1 = 3 * a * a * t, b2 = 3 * a * t * t, b3 = t * t * t; return o.set(B[0].x * b0 + B[1].x * b1 + B[2].x * b2 + B[3].x * b3, B[0].y * b0 + B[1].y * b1 + B[2].y * b2 + B[3].y * b3, B[0].z * b0 + B[1].z * b1 + B[2].z * b2 + B[3].z * b3); }
function a3HiMede(B, n){ let L = 0, x = B[0].x, y = B[0].y, z = B[0].z; for (let i = 1; i <= n; i++){ const o = a3HiBez(a3HiX.u, B, i / n); L += Math.hypot(o.x - x, o.y - y, o.z - z); x = o.x; y = o.y; z = o.z; } return L; }
/* ---------------------------------------------------------------- queda: corda com peso, cabeça na ponta, chão */
function a3HiSoltar(J, M, h, de, mundo){
  const n = A3_HI.nj, P = [], V = [], g = M.grp, k = g.scale.x; for (let j = de; j < n; j++){ const b = j === de && de ? h.toco : h.ossos[j]; P.push(mundo(new THREE.Vector3(), b.position.x, b.position.y, b.position.z)); V.push(P[P.length - 1].clone()); }
  P.push(mundo(new THREE.Vector3(), h.cab.position.x, h.cab.position.y, h.cab.position.z).addScaledVector(h.D, .75 * h.k * k)); V.push(P[P.length - 1].clone());
  const R = []; for (let i = 1; i < P.length; i++) R.push(i === P.length - 1 ? .8 * h.k * k : h.L * k / (n - 1)); h.rope = {de, P, V, R, t:0, w:null, bateu:false}; h.boca = .9;
}
function a3HiCorda(J, M, h, dt, X, k, local, chao, vivo, e){
  const r = h.rope, P = r.P, V = r.V, n = P.length, de = r.de, C = A3_HI; r.t += dt; const passos = dt > 0 ? 2 : 0, s = dt / 2;
  for (let q = 0; q < passos; q++){
    for (let i = de ? 0 : 1; i < n; i++){ const p = P[i], a = V[i], x = p.x, y = p.y, z = p.z, am = i > n - 3 ? .994 : .985; p.x += (p.x - a.x) * am; p.z += (p.z - a.z) * am; p.y += (p.y - a.y) * am - 19 * s * s; a.set(x, y, z); }
    if (!de){ const b = h.ossos[0].position; X.a.copy(h.base).setY(h.base.y - 1.15); X.a.z += .55; X.a.applyQuaternion(M.qC).add(M.pC); const g = M.grp.rotation.y, sY = Math.sin(g), cY = Math.cos(g); P[0].set(M.grp.position.x + (X.a.x * cY + X.a.z * sY) * k, M.grp.position.y + X.a.y * k, M.grp.position.z + (-X.a.x * sY + X.a.z * cY) * k); }
    for (let it = 0; it < 5; it++) for (let i = 1; i < n; i++){ X.b.copy(P[i]).sub(P[i - 1]); const d = X.b.length() || .01, f = (d - r.R[i - 1]) / d, pa = i === 1 && !de ? 0 : i >= n - 2 ? .65 : .5; P[i - 1].addScaledVector(X.b, f * pa); P[i].addScaledVector(X.b, -f * (1 - pa)); }
    /* rigidez: evita que o pescoço dobre em quina */
    for (let i = 2; i < n; i++){ X.b.copy(P[i]).sub(P[i - 2]); const d = X.b.length() || .01, mn = (r.R[i - 1] + r.R[i - 2]) * .9; if (d < mn){ const f = (d - mn) / d * .5; if (i > 2 || de) P[i - 2].addScaledVector(X.b, f); P[i].addScaledVector(X.b, -f); } }
    for (let i = de ? 0 : 1; i < n; i++){ const y = chao(P[i].x, P[i].z) + (i > n - 3 ? .24 * h.k : .3 - .012 * i) * k; if (P[i].y < y){ if (i === n - 2 && !r.bateu && V[i].y - P[i].y > .02){ r.bateu = true; a3dPoeira(J, P[i].x, P[i].z, 6, .5, {tam:.9, op:.7, dur:1, cor:0x7a6a52}); a3dTremor(J, .16); if (typeof som === 'function') som('pesado', {intervalo:120, vol:.5}); } P[i].y = y; V[i].x += (P[i].x - V[i].x) * .45; V[i].z += (P[i].z - V[i].z) * .45; V[i].y = y; } } }
  /* ossos pela corda */
  const nj = C.nj, some = de ? 1 - a3HiSuave(r.t, 1.9, 2.7) : 1; let prim = true;
  for (let j = 0; j < n - 1; j++){ const A = local(X.a, P[j].x, P[j].y, P[j].z); if (!r.L) r.L = P.map(() => new THREE.Vector3()); r.L[j].copy(A); } local(r.L[n - 1], P[n - 1].x, P[n - 1].y, P[n - 1].z);
  if (!r.w) r.w = new THREE.Vector3(0, .1, 1);
  X.t0.set(0, 0, 0); X.w.copy(r.w);
  for (let i = 0; i < n - 1; i++){ X.y.copy(r.L[i + 1]).sub(r.L[Math.max(0, i - 1)]).normalize(); if (prim){ X.w.addScaledVector(X.y, -X.w.dot(X.y)); if (X.w.lengthSq() < .01) X.w.set(1, 0, 0).addScaledVector(X.y, -X.y.x); X.w.normalize(); prim = false; } else { X.q.setFromUnitVectors(X.t0, X.y); X.w.applyQuaternion(X.q); X.w.addScaledVector(X.y, -X.w.dot(X.y)).normalize(); } X.t0.copy(X.y); X.x.crossVectors(X.y, X.w); X.q.setFromRotationMatrix(X.m.makeBasis(X.x, X.y, X.w));
    const j = de + i; if (j < nj){ const o = i === 0 && de ? h.toco : h.ossos[j]; o.position.copy(r.L[i]); o.quaternion.copy(X.q); o.scale.setScalar(some); if (!de && j === C.corte){ h.toco.position.copy(o.position); h.toco.quaternion.copy(o.quaternion); h.toco.scale.copy(o.scale); } } }
  X.f.copy(r.L[n - 1]).sub(r.L[n - 2]).normalize(); X.d.copy(X.w).multiplyScalar(-1); X.d.y += .4 * Math.min(1, r.t); X.d.addScaledVector(X.f, -X.d.dot(X.f)).normalize(); X.x.crossVectors(X.d, X.f); h.cab.quaternion.setFromRotationMatrix(X.m.makeBasis(X.x, X.d, X.f)); h.cab.position.copy(r.L[n - 2]).addScaledVector(X.f, .03 * h.k); h.cab.scale.setScalar(Math.max(.001, some));
  h.boca += (.5 - h.boca) * Math.min(1, dt * 3); h.cristaK *= Math.exp(-dt * 3); h.lingua = .9; h.olho *= Math.exp(-dt * 2.5); if (!de) h.veia *= Math.exp(-dt * 2);
}
function a3HiCortar(J, e, M, h){
  const C = A3_HI, k = M.grp.scale.x, sY = Math.sin(M.grp.rotation.y), cY = Math.cos(M.grp.rotation.y), mundo = (v, x, y, z) => v.set(M.grp.position.x + (x * cY + z * sY) * k, M.grp.position.y + y * k, M.grp.position.z + (-x * sY + z * cY) * k);
  a3HiSoltar(J, M, h, C.corte, mundo); h.corte = 0; h.cresce = 0; h.golpeG = null; h.tiros.length = 0; h.bolo = -1; const s = h.i < 0 ? -1 : 1, n = h.rope.P.length;
  h.rope.V.forEach((v, i) => { v.x -= (s * cY * .026 + (e.impX || 0) * .02) * (i / n + .4); v.z -= (-s * sY * .026 + (e.impZ || 0) * .02) * (i / n + .4); v.y -= .035; });
  const p = h.rope.P[0]; a3dFaiscas(J, p, J.leve ? 8 : 18, 0x9ef04a, 1.1); a3dPoeira(J, p.x, p.z, 5, .5, {tam:.9, op:.7, dur:1, cor:0x4c6a2c}); a3dTremor(J, .3); if (typeof som === 'function') som('pesado', {intervalo:60});
  for (const o of M.cabecas) if (o !== h && o.corte < 0 && !o.golpeG){ a3HiEstado(o, o.G.medo > .6 ? 'dor' : 'ruge', .8); }
}
