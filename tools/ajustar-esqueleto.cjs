/* Corrige as juntas e os pesos das PERNAS num pacote de herói (js/data/herois3d/<k>-pele.js) sem assar de novo.
   Uso: node tools/ajustar-esqueleto.cjs leandros
   cortes: [altura, centro x, centro z, raio x, raio z] de cada perna, medidos nas secções da malha. */
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const AJUSTE = {
  leandros:{
    juntas:{coxaE:[.10,.95,-.13], canelaE:[.325,.52,-.30], peE:[.405,.10,-.35], coxaD:[-.14,.95,.02], canelaD:[-.425,.52,.115], peD:[-.50,.10,.07]},
    cortes:{
      E:[[-.02,.465,-.31,.20,.20],[.07,.45,-.32,.17,.17],[.14,.40,-.34,.11,.12],[.24,.385,-.345,.10,.10],[.31,.36,-.335,.115,.12],[.45,.34,-.32,.135,.145],[.52,.33,-.31,.135,.14],[.59,.305,-.265,.13,.15],[.66,.285,-.235,.16,.14],[.73,.245,-.21,.185,.165],[.80,.205,-.215,.185,.165],[.88,.17,-.19,.18,.17],[.98,.12,-.14,.15,.15]],
      D:[[-.02,-.54,.18,.13,.22],[.07,-.53,.15,.12,.19],[.14,-.52,.07,.10,.12],[.24,-.48,.105,.10,.10],[.31,-.47,.095,.115,.10],[.45,-.44,.09,.145,.135],[.52,-.425,.105,.14,.14],[.59,-.375,.13,.14,.135],[.66,-.31,.12,.155,.155],[.73,-.28,.095,.155,.16],[.80,-.26,.06,.165,.175],[.88,-.23,.03,.17,.18],[.98,-.17,.02,.15,.15]],
    },
    chao:.20, joelho:.07, tornozelo:.045, quadril:[.99,.80],
  },
};
const auto = path.join(__dirname, 'ajuste-pernas.json'); if (fs.existsSync(auto)) for (const [n, a] of Object.entries(JSON.parse(fs.readFileSync(auto)))) AJUSTE[n] = Object.assign({joelho:.07, tornozelo:.045, quadril:[.99, .80]}, a);   /* medidos por secção */
const k = process.argv[2], A = AJUSTE[k]; if (!A) throw Error('sem ajuste para ' + k);
const arq = path.join(__dirname, '..', 'js/data/herois3d', k + '-pele.js'), txt = fs.readFileSync(arq, 'utf8');
const janela = {}; new Function('window', txt)(janela); const D = janela.PELE3D_DADOS[k], nv = D.nv;
const u = zlib.inflateRawSync(Buffer.from(D.malha, 'base64')), zig = v => (v >>> 1) ^ -(v & 1), col16 = p => { const r = new Uint16Array(nv); let a = 0; for (let i = 0; i < nv; i++) r[i] = a = (a + zig(u[p + i] | u[p + nv + i] << 8)) & 65535; return r; };
const P = [0, 1, 2].map(c => col16(c * 2 * nv)), [mn, mx] = D.caixa, pos = i => P.map((q, c) => mn[c] + q[i] / 65535 * (mx[c] - mn[c]));
const O = 8 * nv, W = 12 * nv, S = 15 * nv, osso = n => D.ossos.findIndex(o => o.n === n), suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sw = new Uint8Array(nv); { let a = 0; for (let i = 0; i < nv; i++) sw[i] = a = (a + u[S + i]) & 255; }
const corte = (C, y) => { let i = 0; while (i < C.length - 2 && C[i + 1][0] < y) i++; const a = C[i], b = C[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a.map((v, j) => v + (b[j] - v) * t); };
const intocavel = new Set(['arma', 'escudo', 'maoE', 'maoD', 'antebracoE', 'antebracoD', 'arma2'].map(osso)); let mexidos = 0;
/* quem é perna: dentro do tubo da perna; abaixo do tornozelo, tudo o que está daquele lado; e as ilhas cercadas por perna */
const nr = D.nr, nt = D.nt, de = (() => { const p = 16 * nv, r = new Uint16Array(nr); let a = 0; for (let i = 0; i < nr; i++) r[i] = a = (a + zig(u[p + i] | u[p + nr + i] << 8)) & 65535; return r; })();
const viz = Array.from({length:nv}, () => new Set()); { const p = 16 * nv + 6 * nr; let alto = 0; const t = []; for (let i = 0; i < nt * 3; i++){ const d = u[p + i] | u[p + nt * 3 + i] << 8; t.push(de[alto - d]); if (!d) alto++; }
  for (let i = 0; i < t.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]){ viz[t[i + a]].add(t[i + b]); viz[t[i + b]].add(t[i + a]); } }
const lado = new Array(nv).fill('');
for (let i = 0; i < nv; i++){
  const [x, y, z] = pos(i); if (y > A.quadril[0]) continue;
  const w = [u[W + i], u[W + nv + i], u[W + 2 * nv + i]]; w.push(255 - w[0] - w[1] - w[2]); const ids = [0, 1, 2, 3].map(c => u[O + c * nv + i]); if (intocavel.has(ids[w.indexOf(Math.max(...w))])){ lado[i] = 'x'; continue; }
  if (y < A.chao){ lado[i] = x > 0 ? 'E' : 'D'; continue; }
  for (const l of ['E', 'D']){ const c = corte(A.cortes[l], y); if (y < (A.solta ? A.solta[l] : 9) && Math.hypot((x - c[1]) / c[3], (z - c[2]) / c[4]) < 1.16){ lado[i] = l; break; } }
}
for (let v = 0; v < 6; v++) for (let i = 0; i < nv; i++) if (!lado[i] && pos(i)[1] < (A.solta ? Math.min(A.solta.E, A.solta.D) : A.quadril[0]) && viz[i].size) for (const l of ['E', 'D']){ let q = 0; viz[i].forEach(j => { if (lado[j] === l) q++; }); if (q / viz[i].size >= .5) lado[i] = l; }
const poe = (i, v) => { const t = v.reduce((s, q) => s + q[1], 0); v = v.map(([o, q]) => [o, Math.round(q / t * 255)]).sort((a, b) => b[1] - a[1]).slice(0, 4); while (v.length < 4) v.push([v[0][0], 0]); v[0][1] += 255 - v.reduce((s, q) => s + q[1], 0); v.forEach(([o, q], c) => { u[O + c * nv + i] = o; if (c < 3) u[W + c * nv + i] = q; }); };
const daPerna = (l, y) => { const yj = A.juntas['canela' + l][1], yt = A.juntas['pe' + l][1], ca = 1 - suave(yj - A.joelho, yj + A.joelho, y), pe = 1 - suave(yt - A.tornozelo, yt + A.tornozelo, y), qd = suave(A.quadril[1], A.quadril[0], y);
  return [['pe' + l, pe], ['canela' + l, ca * (1 - pe)], ['coxa' + l, (1 - ca) * (1 - qd)], ['raiz', (1 - ca) * qd]].map(([n, q]) => [osso(n), q]); };
for (let i = 0; i < nv; i++){ const l = lado[i]; if (l !== 'E' && l !== 'D') continue; const y = pos(i)[1], novo = daPerna(l, y), so = A.solta && A.solta[l] < .9 ? suave(A.solta[l] - .10, A.solta[l], y) : 0;
  if (so > 0){ const w = [u[W + i], u[W + nv + i], u[W + 2 * nv + i]]; w.push(255 - w[0] - w[1] - w[2]); novo.forEach(q => { q[1] *= 1 - so; }); w.forEach((q, c) => { const o = u[O + c * nv + i], ja = novo.find(n => n[0] === o); if (ja) ja[1] += q / 255 * so; else novo.push([o, q / 255 * so]); }); novo.sort((a, b) => b[1] - a[1]).splice(4); }
  poe(i, novo); if (so < .5) sw[i] = 0; mexidos++; }
/* pano que encosta na perna (borda da capa e da saia): sai da capa e fica no quadril, para não virar teia */
let borda = 0; if (!A.solta) for (let i = 0; i < nv; i++) if (!lado[i] && pos(i)[1] < A.quadril[0]){ let q = 0, l = ''; viz[i].forEach(j => { if (lado[j] === 'E' || lado[j] === 'D'){ q++; l = lado[j]; } }); if (q){ poe(i, [[osso('raiz'), .45], [osso('coxa' + l), .55]]); borda++; } }
/* triângulos que colavam a capa na perna: ficam sem área (a ordem do índice precisa continuar igual) */
let soltos = 0; { const p = 16 * nv + 6 * nr, capa = new Set(D.ossos.map((o, i) => /^capa/.test(o.n) ? i : -1).filter(i => i >= 0)), t = [], cod = []; let alto = 0;
  for (let i = 0; i < nt * 3; i++){ const d = u[p + i] | u[p + nt * 3 + i] << 8; t.push(alto - d); if (!d) alto++; }
  const ehCapa = v => !lado[v] && capa.has(u[O + v]), ehPerna = v => lado[v] === 'E' || lado[v] === 'D' || u[O + v] === osso('coxaE') || u[O + v] === osso('coxaD'); alto = 0;
  for (let i = 0; i < t.length; i += 3){ let q = t.slice(i, i + 3); const v = q.map(x => de[x]); if (v.some(ehCapa) && v.some(ehPerna)){ const nov = q.filter(x => x >= alto); if (nov.length < 2){ const a = nov.length ? nov[0] : q[0]; const b = q.find(x => x < alto) ?? a; q = nov.length ? [b, b, a] : [a, a, a]; soltos++; } }
    for (const x of q){ const d = alto - x; cod.push(d); if (!d) alto++; if (d < 0) throw Error('índice fora de ordem'); } }
  cod.forEach((d, i) => { u[p + i] = d & 255; u[p + nt * 3 + i] = d >> 8; }); }
{ let a = 0; for (let i = 0; i < nv; i++){ u[S + i] = (sw[i] - a) & 255; a = sw[i]; } }
for (const n in A.juntas) D.ossos[osso(n)].p = A.juntas[n];
const nova = zlib.deflateRawSync(u, {level:9, memLevel:9}).toString('base64');
let s = txt.replace(/"malha":"[^"]*"/, () => '"malha":"' + nova + '"').replace(/"ossos":\[\{.*?\}\]/s, () => '"ossos":' + JSON.stringify(D.ossos));
const j2 = {}; new Function('window', s)(j2); if (j2.PELE3D_DADOS[k].ossos.length !== D.ossos.length) throw Error('gravação falhou');
fs.writeFileSync(arq, s); console.log(k, mexidos, 'pontos de perna,', borda, 'de borda,', soltos, 'triângulos soltos da capa; pacote', (s.length / 1024 | 0) + ' KB');
