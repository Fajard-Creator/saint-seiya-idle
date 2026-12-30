/* =========================================================
   ASCENSÃO 3D · CORPO (v1.50) — as criaturas esculpidas e o jeito de cada uma se mexer.
   · Malha e pele próprias por criatura (tools/criaturas → js/data/bichos/<nome>.js), baixadas só para o templo que as usa.
     Se faltar alguma, a de antes (monstros3d.js) entra no lugar, sem erro.
   · Nada é filme pronto: poses-chave (guarda, armado, contato, sobra) ligadas por tempo de golpe, molas com massa por cima,
     braços e pernas resolvidos por dois ossos. A ponta da arma procura o ponto marcado no chão.
   · Pé plantado: na passada ele fica parado no mundo até a vez de sair. Cadência = distância percorrida.
   · Quem apanha reage no lado e na força do golpe: cabeça vira, tronco torce, joelho cede. Cada tipo morre de um jeito.
   Dano, alcance, aviso e tempo do golpe continuam em inimigos3d.js e modo3d.js.
   ========================================================= */
const A3_BICHO_DE = {esqueleto:'esqueleto', hoplita:'hoplita', satiro:'satiro', sacerdote:'sacerdote', automato:'automato', ciclope:'ciclope', gorgona:'gorgona', harpia:'harpia', lobo:'lobo', lepus:'lepus', lebre:'lepus', minotauro:'minotauro', quimera:'quimera', centauro:'centauro', karkinos:'karkinos', piton:'piton', ortro:'ortro'};
const A3_BICHOS = {pronto:{}, carga:{}};
function a3BichoCarregar(nome){
  if (A3_BICHOS.carga[nome]) return A3_BICHOS.carga[nome];
  if (typeof Image !== 'function') return Promise.resolve(false);
  return A3_BICHOS.carga[nome] = (window.BICHOS && BICHOS[nome] ? Promise.resolve() : a3CouroScript('js/data/bichos/' + nome + '.js')).then(() => { const D = BICHOS[nome], pr = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; }); return Promise.all([pr(D.cor), pr(D.nor)]).then(im => { D.cor = D.nor = ''; const n = a3CouroNumeros;
      const p16 = n(D.p, Int16Array), p = new Float32Array(p16.length), m8 = n(D.m, Int8Array), m = new Float32Array(m8.length), u16 = n(D.u, Uint16Array), u = new Float32Array(u16.length), l8 = n(D.l, Uint8Array), l = new Float32Array(l8.length); for (let i = 0; i < p.length; i++){ p[i] = p16[i] * D.s / 32767; m[i] = m8[i] / 127; } for (let i = 0; i < u.length; i += 2){ u[i] = u16[i] / 65535; u[i + 1] = 1 - u16[i + 1] / 65535; } for (let i = 0; i < l.length; i++) l[i] = l8[i] / 255;
      const w8 = n(D.w, Uint8Array), w = new Float32Array(w8.length); for (let i = 0; i < w.length; i++) w[i] = w8[i] / 255;
      A3_BICHOS.pronto[nome] = {nome, D, im, p, m, u, l, w, b:new Uint16Array(n(D.b, Uint8Array)), i:n(D.i, Uint16Array)}; if (typeof a3BxRacha === 'function') a3BxRacha(A3_BICHOS.pronto[nome]); D.p = D.m = D.u = D.l = D.w = D.b = D.i = ''; return true; }); })
    .catch(er => { delete A3_BICHOS.carga[nome]; console.warn('Criatura indisponível', nome, er && er.message); return false; });
}
/* antes da luta, junto com o resto: as espécies da rota deste templo (o que faltar desce depois, sem pressa) */
function a3BichosCarregar(n){
  const T = new Set(['minotauro']); try { const r = a3Jornada(n), v = x => { if (Array.isArray(x)) x.forEach(v); else if (typeof x === 'string'){ if (A3_BICHO_DE[x]) T.add(A3_BICHO_DE[x]); } else if (x && typeof x === 'object') for (const k in x) if (typeof x[k] === 'object') v(x[k]); }; v(r.seg || r);
    const g = a3Guardiao(n).tipo; if (A3_BICHO_DE[g]) T.add(A3_BICHO_DE[g]); if (g === 'hidra') T.add('harpia'); if (T.has('lepus') || g === 'quimera') T.add('lobo'); } catch (er){ ['lobo', 'esqueleto', 'satiro', 'harpia', 'hoplita', 'automato'].forEach(k => T.add(k)); }
  return Promise.all([...T].map(a3BichoCarregar));
}
if (typeof carregarMalhasAscensao === 'function'){ const antes = carregarMalhasAscensao; window.carregarMalhasAscensao = function(){ const n = typeof A3 === 'object' && A3 && A3.nivel || 1;
  /* primeiro o essencial; depois as esculturas, com espera curta: quem não chegar a tempo entra na luta seguinte */
  return antes().then(r => Promise.race([Promise.all([a3BichosCarregar(n), a3TipoGuardiao(n) === 'hidra' ? a3HidraCarregar() : 0]).catch(() => 0), new Promise(ok => setTimeout(ok, 15000))]).then(() => r)); }; }

/* ---------------------------------------------------------------- poses
   medidas em "corpos" (1 = homem de 1,80 m). D/E = mão direita/esquerda a partir do peito; w = para onde a arma aponta; s = para onde o escudo olha;
   q/Q = quadril (deslocamento/giro); t = tronco; c = cabeça; pD/pE = pé (lado, altura, frente); a2 = duas mãos na arma; b = boca */
const A3_CANAIS = {q:[0, 3], Q:[3, 3], t:[6, 3], c:[9, 3], D:[12, 3], w:[15, 3], E:[18, 3], s:[21, 3], pD:[24, 3], pE:[27, 3], a2:[30, 1], b:[31, 1], g:[32, 3]}, A3_NCAN = 35;
function a3Pose(o, base){ const v = base ? base.slice() : new Float32Array(A3_NCAN); for (const k in o){ const [i, n] = A3_CANAIS[k]; if (n === 1) v[i] = o[k]; else for (let j = 0; j < n; j++) v[i + j] = o[k][j]; } return v; }
const a3Es = v => [-v[0], v[1], v[2]];
function a3Golpes(G, L){ const o = {g:a3Pose(G)}; for (const k in L){ const [a, c, s, d] = L[k], A = a3Pose(a, o.g); o[k] = {a:A, c:a3Pose(c, o.g), s:a3Pose(s || c, a3Pose(c, o.g)), d:d || .15}; } return o; }
let a3Atos = null;
function a3AtosDe(nome){
  if (!a3Atos){ const R = {}, e = a3Es;
    R.esqueleto = a3Golpes({q:[0, -.05, 0], t:[.16, .28, 0], D:[-.3, -.14, .2], w:[-.12, .72, .68], E:[.2, -.03, .27], s:[.3, .05, 1], pD:[-.03, 0, -.14], pE:[.03, 0, .14], c:[-.05, -.15, .04]}, {
      corte:[{q:[-.03, -.1, -.12], t:[-.12, -.85, .1], D:[-.34, .34, -.14], w:[-.35, .75, -.55], E:[.2, .04, .3], c:[.05, .5, .1], b:.6}, {q:[.02, -.16, .2], t:[.42, .6, -.12], D:[.02, -.04, .47], w:[.3, -.05, .95], pD:[-.02, 0, .28], pE:[.04, 0, -.18], c:[-.2, -.35, 0]}, {q:[.02, -.17, .2], t:[.45, .95, -.1], D:[.3, -.24, .26], w:[.93, -.35, .1], pD:[-.02, 0, .28]}, .15],
      volta:[{q:[.02, -.12, 0], t:[.2, .95, -.1], D:[.3, .1, .2], w:[.85, .5, -.1], c:[-.1, -.6, 0]}, {q:[-.02, -.14, .22], t:[.3, -.35, .1], D:[-.12, .02, .48], w:[-.3, .1, .95], pE:[.03, 0, .3], c:[-.1, .3, 0]}, {t:[.25, -.8, .12], D:[-.45, .05, .1], w:[-.95, .2, .1]}, .12]});
    R.hoplita = a3Golpes({q:[0, -.07, 0], t:[.14, .45, 0], D:[-.25, .04, .04], w:[.1, .06, 1], E:[.13, .0, .32], s:[.12, .02, 1], pD:[-.04, 0, -.2], pE:[.02, 0, .2], c:[-.04, -.4, 0]}, {
      lanca:[{q:[-.02, -.12, -.16], t:[.05, -.35, .06], D:[-.32, .14, -.26], w:[.12, -.02, 1], E:[.16, .06, .36], c:[0, .3, 0]}, {q:[.0, -.18, .26], t:[.36, .75, -.04], D:[-.02, .08, .5], w:[-.02, -.06, 1], E:[.3, -.06, .04], s:[.9, 0, .4], pE:[.02, 0, .42], c:[-.25, -.65, 0]}, {q:[0, -.14, .18], t:[.26, .6, 0], D:[-.1, .04, .38]}, .13],
      volta:[{q:[0, -.12, -.08], t:[.0, -.6, .05], D:[-.34, .2, -.2], w:[.3, .1, .95]}, {q:[0, -.16, .28], t:[.34, .8, 0], D:[-.02, .1, .5], w:[0, -.1, 1], pE:[.02, 0, .44], c:[-.2, -.65, 0]}, null, .11]});
    R.satiro = a3Golpes({q:[0, -.08, 0], t:[.34, .12, 0], D:[-.36, -.16, .24], E:[.36, -.2, .2], pD:[-.05, 0, -.1], pE:[.05, 0, .1], c:[-.25, 0, .1]}, {
      pulo:[{q:[0, -.3, -.04], t:[.75, 0, 0], D:[-.38, -.1, -.3], E:[.38, -.1, -.3], c:[-.55, 0, 0]}, {q:[0, -.34, .04], t:[.85, 0, 0], D:[-.34, -.34, .34], E:[.34, -.34, .34], pD:[-.1, 0, .02], pE:[.1, 0, .02], c:[-.5, 0, 0]}, {q:[0, -.2, .02], t:[.6, 0, 0], D:[-.42, -.2, .2], E:[.42, -.2, .2]}, .1],
      ar:[{}, {q:[0, .02, 0], t:[-.12, 0, 0], D:[-.42, .4, .06], E:[.42, .4, .06], pD:[-.06, .3, .1], pE:[.06, .22, -.1], c:[-.1, 0, 0], b:1}, null, .1]});
    R.sacerdote = a3Golpes({q:[0, .06, 0], t:[.1, 0, 0], D:[-.3, .0, .3], w:[-.04, 1, .06], E:[.24, -.06, .3], c:[.06, 0, 0]}, {
      orbe:[{q:[0, .1, -.06], t:[-.24, -.35, 0], D:[-.28, .36, .02], w:[-.1, .95, -.3], E:[.2, .2, .36], c:[.1, .3, 0]}, {q:[0, .04, .12], t:[.3, .4, 0], D:[-.12, .12, .5], w:[.02, .55, .85], E:[.22, .1, .46], c:[-.2, -.3, 0]}, {t:[.2, .2, 0], D:[-.18, .06, .44], w:[0, .75, .65]}, .15],
      rito:[{q:[0, .16, -.02], t:[-.3, 0, 0], D:[-.34, .46, .12], w:[-.12, 1, 0], E:[.36, .48, .12], c:[-.4, 0, 0]}, {q:[0, .0, .06], t:[.35, 0, 0], D:[-.26, .0, .44], w:[0, .95, .3], E:[.3, -.1, .42], c:[.1, 0, 0]}, null, .16]});
    R.automato = a3Golpes({q:[0, -.02, 0], t:[.08, .15, 0], D:[-.36, -.16, .16], w:[-.2, .96, .1], E:[.38, -.22, .1], pD:[-.04, 0, -.06], pE:[.04, 0, .06]}, {
      pisao:[{q:[-.06, .02, -.06], t:[-.3, 0, -.06], D:[-.1, .5, .02], w:[0, .62, -.78], E:[.08, .46, .04], a2:1, pE:[.04, .34, .16], c:[.2, 0, 0]}, {q:[0, -.2, .1], t:[.62, 0, 0], D:[-.08, -.2, .5], w:[.02, -.5, .86], a2:1, pE:[.06, 0, .22], c:[-.3, 0, 0]}, {q:[0, -.22, .1], t:[.66, 0, 0], D:[-.08, -.24, .48], w:[.02, -.5, .86], a2:1, pE:[.06, 0, .22]}, .2],
      carga:[{q:[0, -.16, -.16], t:[.25, -.7, 0], D:[-.42, .0, -.22], w:[-.3, .55, -.78], E:[.2, .1, .4], c:[-.1, .6, 0]}, {q:[0, -.16, .2], t:[.5, .6, 0], D:[-.04, .0, .52], w:[.1, .1, 1], pD:[-.02, 0, .3], c:[-.3, -.5, 0]}, {t:[.45, .9, 0], D:[.24, -.06, .4], w:[.7, 0, .7]}, .16],
      descarga:[{q:[0, -.1, 0], t:[.3, 0, 0], D:[-.2, .0, .3], w:[0, .98, .2], E:[.24, .0, .3], c:[.35, 0, 0]}, {q:[0, .03, 0], t:[-.28, 0, 0], D:[-.46, .16, .02], w:[-.6, .8, 0], E:[.46, .16, .02], c:[-.4, 0, 0]}, null, .1]});
    R.ciclope = a3Golpes({q:[0, -.05, 0], t:[.2, .1, 0], D:[-.46, -.26, .14], w:[-.16, .95, .22], E:[.46, -.3, .12], pD:[-.05, 0, -.08], pE:[.05, 0, .08], c:[-.1, 0, 0]}, {
      clava:[{q:[-.02, .0, -.14], t:[-.34, -.12, 0], D:[-.16, .62, .02], w:[0, .9, -.43], E:[.04, .5, -.02], a2:1, c:[.25, .1, 0], b:.7, pE:[.05, 0, .16]}, {q:[0, -.2, .2], t:[.72, .1, 0], D:[-.06, -.2, .58], w:[0, -.5, .86], a2:1, pD:[-.04, 0, .1], pE:[.06, 0, .3], c:[-.35, 0, 0], g:[1, 0, 0]}, {q:[0, -.22, .2], t:[.76, .1, 0], D:[-.06, -.24, .56], w:[0, -.52, .85], a2:1, pE:[.06, 0, .3], c:[-.3, 0, 0], g:[.7, 0, 0]}, .29],
      varre:[{q:[-.04, -.1, -.08], t:[.12, -1.0, .06], D:[-.52, .08, -.16], w:[-.82, .16, -.55], E:[.24, .0, .4], c:[-.05, .8, 0]}, {q:[0, -.16, .14], t:[.36, .35, 0], D:[.0, -.12, .6], w:[.1, -.2, 1], E:[.5, -.1, .0], pD:[-.02, 0, .2], c:[-.2, -.25, 0]}, {q:[.04, -.14, .12], t:[.34, 1.1, -.08], D:[.42, -.06, .3], w:[.96, .1, -.2], E:[.56, -.1, -.2]}, .24]});
    R.minotauro = a3Golpes({q:[0, -.06, 0], t:[.26, .15, 0], D:[-.44, -.2, .2], w:[.12, .9, .42], E:[.46, -.28, .14], pD:[-.06, 0, -.1], pE:[.06, 0, .1], c:[-.12, -.1, 0]}, {
      alto:[{q:[-.02, .02, -.12], t:[-.38, -.15, 0], D:[-.16, .62, .0], w:[0, .88, -.47], E:[.06, .5, -.02], a2:1, c:[.3, .1, 0], b:.6, pE:[.06, 0, .16]}, {q:[0, -.22, .2], t:[.76, .1, 0], D:[-.05, -.2, .56], w:[0, -.55, .84], a2:1, pE:[.07, 0, .32], c:[-.4, 0, 0], g:[1, 0, 0]}, {q:[0, -.23, .2], t:[.8, .1, 0], D:[-.05, -.22, .55], w:[0, -.56, .83], a2:1, pE:[.07, 0, .32], g:[.8, 0, 0]}, .22],
      lateral:[{q:[-.04, -.12, -.1], t:[.18, -1.1, .06], D:[-.5, .1, -.2], w:[-.7, .4, -.6], E:[.2, .02, .42], c:[-.05, .9, 0]}, {q:[0, -.18, .16], t:[.4, .5, 0], D:[.02, -.1, .56], w:[.2, -.1, 1], a2:0, pD:[-.02, 0, .26], c:[-.2, -.35, 0]}, {q:[.04, -.16, .12], t:[.36, 1.2, -.1], D:[.44, -.04, .24], w:[.95, .1, -.3]}, .2],
      pisao:[{q:[-.1, .05, -.06], t:[-.3, .1, .14], D:[-.52, .1, .1], w:[-.4, .85, .2], E:[.52, .12, .1], pE:[.02, .52, .22], c:[-.35, 0, 0], b:.9}, {q:[.03, -.13, .1], t:[.62, 0, -.06], D:[-.5, -.2, .1], E:[.5, -.24, .1], w:[-.5, .7, .4], pE:[.05, 0, .26], c:[-.35, 0, 0]}, null, .2],
      chifres:[{q:[0, -.24, -.2], t:[.95, 0, 0], D:[-.46, -.16, -.28], w:[-.5, .2, -.85], E:[.46, -.16, -.28], c:[.05, 0, 0]}, {q:[0, -.26, .16], t:[1.05, 0, 0], D:[-.5, .0, -.34], w:[-.6, .3, -.75], E:[.5, .0, -.34], c:[.15, 0, 0]}, {q:[0, -.1, .1], t:[.2, .0, 0], c:[-.5, 0, 0], D:[-.5, .1, .1], E:[.5, .1, .1]}, .16]});
    R.gorgona = a3Golpes({q:[0, 0, 0], t:[.06, 0, 0], D:[-.3, -.12, .2], E:[.32, -.06, .16], c:[0, 0, 0]}, {
      olhar:[{q:[0, .1, -.14], t:[-.3, 0, 0], D:[-.42, .22, -.02], E:[.42, .22, -.02], c:[.35, 0, 0], g:[1, 0, 0]}, {q:[0, -.08, .24], t:[.5, 0, 0], D:[-.4, .0, -.12], E:[.4, .0, -.12], c:[-.4, 0, 0], b:1, g:[1, 0, 0]}, null, .16],
      cauda:[{q:[0, .06, -.06], t:[-.1, .7, 0], D:[-.2, .1, .3], E:[.4, .16, .0], c:[0, -.6, 0]}, {q:[0, -.1, .06], t:[.3, -.7, .1], D:[-.46, .1, -.06], E:[.1, .0, .42], c:[-.1, .6, 0]}, null, .16],
      orbe:[{q:[0, .06, -.08], t:[-.2, -.4, 0], D:[-.38, .3, -.1], E:[.2, .16, .34], c:[.1, .3, 0]}, {q:[0, 0, .14], t:[.3, .5, 0], D:[-.06, .12, .5], E:[.36, .0, .0], c:[-.2, -.4, 0]}, null, .15]});
    R.harpia = a3Golpes({q:[0, 0, 0], Q:[.25, 0, 0], t:[.05, 0, 0], D:[-.24, -.16, .2], E:[.24, -.16, .2], pD:[-.02, .3, -.05], pE:[.02, .24, -.12], c:[-.2, 0, 0], g:[0, 0, 0]}, {
      mergulho:[{Q:[-.45, 0, 0], t:[-.1, 0, 0], D:[-.4, .1, .1], E:[.4, .1, .1], pD:[-.05, .5, .28], pE:[.05, .5, .28], c:[.3, 0, 0], g:[1, 0, 0], b:.8}, {Q:[-1.0, 0, 0], t:[-.1, 0, 0], D:[-.34, -.1, .3], E:[.34, -.1, .3], pD:[-.07, .22, .66], pE:[.07, .22, .66], c:[.75, 0, 0], g:[-.7, 1, 0], b:.6}, {Q:[-.2, 0, 0], pD:[-.05, .34, .3], pE:[.05, .34, .3], g:[.3, .3, 0]}, .17]});
    /* quatro patas: q = garupa (lado, alto, frente); D/E = pata da frente (lado, alto, frente) fora do chão; g[0..1] = peito (alto, frente) */
    const Q4 = o => Object.assign({}, o);
    R.lobo = a3Golpes(Q4({q:[0, -.03, 0], g:[-.05, 0, 0], t:[.1, 0, 0], c:[.05, 0, 0]}), {
      bote:[{q:[0, -.28, -.02], g:[-.24, -.2, 0], t:[.25, 0, 0], c:[-.35, 0, 0], D:[-.04, 0, .1], E:[.04, 0, .1], b:.85}, {q:[0, .12, .1], g:[.24, .3, 0], t:[-.25, 0, 0], c:[-.1, 0, 0], D:[-.02, .42, .4], E:[.02, .34, .36], pD:[0, .12, -.3], pE:[0, .14, -.34], b:1.1}, {q:[0, .04, .04], g:[-.16, .12, 0], t:[.2, 0, 0], c:[.15, 0, .35], b:.05}, .13]});
    R.lepus = a3Golpes(Q4({q:[0, 0, 0], g:[.04, 0, 0], t:[-.1, 0, 0], c:[.1, 0, 0]}), {
      bote:[{q:[0, -.2, -.05], g:[-.08, -.1, 0], c:[.1, 0, 0]}, {q:[0, .1, .06], g:[.1, .16, 0], D:[0, .26, .3], E:[0, .26, .3], pD:[0, .16, -.26], pE:[0, .16, -.26], c:[.2, 0, 0], b:.5}, null, .13],
      salto:[{q:[0, -.3, -.04], g:[-.12, -.05, 0], c:[-.2, 0, 0]}, {q:[0, -.18, .02], g:[-.26, .06, 0], t:[.2, 0, 0], c:[.3, 0, 0], D:[-.05, 0, .1], E:[.05, 0, .1]}, null, .1],
      ar:[{}, {q:[0, .0, -.04], g:[.12, .1, 0], D:[0, .4, .3], E:[0, .4, .3], pD:[0, .2, -.34], pE:[0, .2, -.34], c:[-.1, 0, 0], b:.6}, null, .1],
      pisao:[{q:[0, -.22, .12], g:[.62, -.32, 0], t:[-.5, 0, 0], D:[-.04, .85, .18], E:[.04, .7, .22], c:[.5, 0, 0], b:.5}, {q:[0, .06, .0], g:[-.24, .04, 0], t:[.2, 0, 0], D:[-.05, 0, .12], E:[.05, 0, .12], c:[.2, 0, 0]}, null, .2]});
    R.quimera = a3Golpes(Q4({q:[0, 0, 0], g:[0, 0, 0], t:[0, 0, 0], c:[.05, 0, 0]}), {
      garras:[{q:[0, -.12, .04], g:[.26, -.14, 0], t:[-.25, -.3, 0], D:[-.1, .72, .24], c:[.2, .2, 0], b:.7}, {q:[0, -.02, .12], g:[-.1, .24, 0], t:[.1, .35, 0], D:[.16, .04, .52], c:[-.05, -.2, 0], b:1}, {g:[-.12, .22, 0], t:[.1, .6, 0], D:[.34, .02, .36], b:.5}, .18],
      sopro:[{q:[0, -.06, -.06], g:[.1, -.16, 0], t:[-.45, 0, 0], c:[.1, 0, 0], b:.3}, {q:[0, -.02, .06], g:[-.12, .14, 0], t:[.3, 0, 0], c:[-.3, 0, 0], b:1.15}, {g:[-.1, .12, 0], t:[.28, 0, 0], c:[-.28, 0, 0], b:1.1}, .16],
      salto:[{q:[0, -.28, -.04], g:[-.16, -.08, 0], t:[.1, 0, 0], c:[-.2, 0, 0], b:.6}, {q:[0, -.2, 0], g:[-.28, .06, 0], t:[.2, 0, 0], c:[-.1, 0, 0], b:1}, null, .1],
      ar:[{}, {q:[0, 0, -.05], g:[.16, .12, 0], D:[-.05, .45, .36], E:[.05, .4, .34], pD:[0, .2, -.34], pE:[0, .2, -.34], c:[-.1, 0, 0], b:1}, null, .1],
      aneis:[{q:[0, -.24, .14], g:[.6, -.34, 0], t:[-.4, 0, 0], D:[-.08, .8, .2], E:[.08, .76, .2], c:[.3, 0, 0], b:1}, {q:[0, .04, 0], g:[-.26, .06, 0], t:[.25, 0, 0], D:[-.05, 0, .12], E:[.05, 0, .12], c:[-.2, 0, 0], b:1.1}, null, .2],
      brasas:[{q:[0, -.04, 0], g:[-.06, 0, 0], t:[.15, 0, 0], c:[.1, 0, 0], b:.2}, {q:[0, -.02, 0], g:[.04, 0, 0], t:[-.1, 0, 0], c:[-.1, 0, 0], b:.6}, null, .2]});
    if (typeof a3AtosNovos === 'function') a3AtosNovos(R, a3Golpes, Q4);   /* v1.58: espécies de bestas3d.js */
    a3Atos = R; }
  return a3Atos[nome];
}
/* qual ato corresponde ao golpe que a lógica escolheu */
function a3AtoDe(nome, e, g){
  if (g.ato) return g.ato;   /* v1.58: as espécies novas já dizem qual ato usar */
  switch (nome){
    case 'esqueleto': case 'hoplita': return g.encadeada ? 'volta' : nome === 'hoplita' ? 'lanca' : 'corte';
    case 'satiro': return 'pulo'; case 'sacerdote': return g.tipo === 'orbe' ? 'orbe' : 'rito';
    case 'automato': return g.tipo === 'linha' ? 'carga' : e.chefe ? 'descarga' : 'pisao';
    case 'ciclope': return g.lateral ? 'varre' : 'clava';
    case 'minotauro': return g.tipo === 'linha' ? 'chifres' : g.pisao ? 'pisao' : g.machado === 'lateral' ? 'lateral' : 'alto';
    case 'gorgona': return g.cauda ? 'cauda' : g.tipo === 'orbe' ? 'orbe' : 'olhar';
    case 'harpia': return 'mergulho'; case 'lobo': return 'bote';
    case 'lepus': return g.salto ? 'salto' : g.tipo === 'circulo' ? 'pisao' : 'bote';
    case 'quimera': return g.salto ? 'salto' : g.tipo === 'chuva' ? 'brasas' : g.tipo === 'circulo' ? 'aneis' : g.forte ? 'sopro' : 'garras';
  }
  return null;
}
/* jeito de andar e de sentir: passada (corpos), altura do pé, duração no chão, balanço, massa (mola do tronco), giro (rad/s) */
const A3_JEITO = {
  esqueleto:{pas:.9, alto:.13, chao:.58, bal:.8, mola:15, amor:.42, giro:9, treme:.02}, hoplita:{pas:.86, alto:.11, chao:.64, bal:.7, mola:14, amor:.6, giro:7}, satiro:{pas:1.05, alto:.2, chao:.5, bal:1.2, mola:15, amor:.45, giro:11, saltita:.06},
  sacerdote:{pas:.8, alto:0, chao:.6, bal:.5, mola:8, amor:.6, giro:6, flutua:.1}, automato:{pas:.82, alto:.12, chao:.68, bal:.45, mola:17, amor:.8, giro:3.6, servo:.09, pesado:1}, ciclope:{pas:.92, alto:.13, chao:.66, bal:1.35, mola:8.5, amor:.55, giro:3.2, pesado:1}, minotauro:{pas:.95, alto:.16, chao:.6, bal:1.1, mola:10, amor:.5, giro:4.4, pesado:1},
  gorgona:{mola:9, amor:.5, giro:5}, harpia:{mola:11, amor:.45, giro:8}, lobo:{pas:1.15, alto:.13, chao:.5, bal:1, mola:14, amor:.45, giro:9}, lepus:{pas:1.3, alto:.16, chao:.42, bal:1.2, mola:12, amor:.45, giro:6, pesado:1, lebre:1}, quimera:{pas:1.1, alto:.13, chao:.6, bal:.9, mola:9, amor:.5, giro:3.6, pesado:1}};
/* ---------------------------------------------------------------- montagem */
const a3Bx = {pronto:false};   /* rascunho de contas: um só para todas as criaturas, nada é criado por quadro */
function a3BxAux(){ if (!a3Bx.pronto){ const T = THREE; for (const k of 'abcdfghuvwxyznpr') a3Bx[k] = new T.Vector3(); for (const k of ['q1', 'q2', 'q3', 'q4']) a3Bx[k] = new T.Quaternion(); a3Bx.m = new T.Matrix4(); a3Bx.e = new T.Euler(0, 0, 0, 'YXZ'); a3Bx.pose = new Float32Array(A3_NCAN); Object.assign(a3Bx, {gx:0, gy:0, gz:0, si:0, co:1, k:1, pronto:true}); } return a3Bx; }
function a3BxLocal(v, x, y, z){ const X = a3Bx, a = (x - X.gx) / X.k, b = (z - X.gz) / X.k; return v.set(a * X.co - b * X.si, (y - X.gy) / X.k, a * X.si + b * X.co); }
function a3BxMundo(v, x, y, z){ const X = a3Bx; return v.set(X.gx + (x * X.co + z * X.si) * X.k, X.gy + y * X.k, X.gz + (-x * X.si + z * X.co) * X.k); }
function a3BxMola(o, i, alvo, w, z, dt){ const n = Math.max(1, Math.ceil(dt * w / .4)), h = dt / n; for (let j = 0; j < n; j++){ o[i + 1] += (w * w * (alvo - o[i]) - 2 * z * w * o[i + 1]) * h; o[i] += o[i + 1] * h; } return o[i]; }
const a3BxS = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, a3BxC = (x, a, b) => Math.max(a, Math.min(b, x));
function a3BichoNome(e){ if (e.sub) return 'minotauro'; const i = m3NomeDe(e.b.img); return A3_BICHO_DE[e.tipo] || (i === 'espartoi' ? 'esqueleto' : A3_BICHO_DE[i]) || null; }
/* base (direção, joelho/cotovelo) de repouso: o osso gira do repouso para o ponto pedido sem torcer a pele */
function a3BxBase(a, b, pol){ const T = THREE, y = b.clone().sub(a).normalize(), x = new T.Vector3().crossVectors(y, pol).normalize(), z = new T.Vector3().crossVectors(x, y); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)).invert(); }
function a3BichoNovo(J, e){
  const nome = a3BichoNome(e), B = nome && A3_BICHOS.pronto[nome]; if (!J.r.capabilities.floatVertexTextures) return null; if (!B){ if (nome) a3BichoCarregar(nome); return null; }   /* rede lenta: esta vem no corpo antigo e a próxima já vem no novo */
  const T = THREE, D = B.D, cheio = e.elite || e.chefe || e.sub || e.tipo === 'lepus', ch = nome + (cheio ? '+' : ''); a3BxAux(); J.bxGeo = J.bxGeo || {}; J.bxTex = J.bxTex || {};
  if (!J.bxGeo[ch]){ const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.BufferAttribute(B.m, 3)); g.setAttribute('uv', new T.BufferAttribute(B.u, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(B.b, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(B.w, 4)); g.setAttribute('aLustro', new T.BufferAttribute(B.l, 1)); g.setIndex(new T.BufferAttribute(B.i, 1)); if (!cheio) g.setDrawRange(0, D.t * 3); J.bxGeo[ch] = g; }
  if (!J.bxTex[nome]) J.bxTex[nome] = B.im.map((i, k) => { const t = new T.Texture(i); if (!k) t.encoding = T.sRGBEncoding; t.anisotropy = J.leve ? 1 : 4; t.needsUpdate = true; return t; });
  const tx = J.bxTex[nome], mat = a3Couro(T, {furo:a3Furo(J), cor:tx[0], relevo:tx[1], lustro:true, brilho:nome === 'gorgona' ? 46 : 26, especular:nome === 'gorgona' ? 0x4a544a : 0x26241f, molha:nome === 'gorgona' ? .6 : .32, forca:1.05, brasa:D.brasa, borda:e.elite ? 0xa8842e : e.chefe || e.sub ? 0x33405e : 0x5a74a8, fim:D.brasa, alt:D.alt});
  mat.userData.U.uPano = {value:nome === 'sacerdote' ? 1 : 0};
  const grp = new T.Group(), ossos = [], inv = [], por = {}, idx = {}, P0 = [], pai = [], off = [], W = [], Q = [], raizObj = new T.Bone();
  D.j.forEach(([n, p, x, y, z], i) => { const b = new T.Bone(); b.position.set(x, y, z); ossos.push(b); raizObj.add(b); inv.push(new T.Matrix4().makeTranslation(-x, -y, -z)); por[n] = b; idx[n] = i; P0.push(new T.Vector3(x, y, z)); pai.push(p); off.push(p < 0 ? new T.Vector3() : new T.Vector3(x, y, z).sub(P0[p])); W.push(b.position); Q.push(b.quaternion); });
  if (idx.cabeca == null) for (const a of ['cabecaE', 'olhoE']) if (idx[a] != null && idx.cabeca == null){ idx.cabeca = idx[a]; por.cabeca = por[a]; }   /* duas cabeças ou nenhuma: alguém responde por ela */
  const m = new T.SkinnedMesh(J.bxGeo[ch], mat); m.add(raizObj); m.bind(new T.Skeleton(ossos, inv), new T.Matrix4()); m.frustumCulled = false; m.castShadow = !(J.leve && !e.chefe && !e.sub); m.receiveShadow = !J.leve; grp.add(m); J.cena.add(grp); e.sp.visible = false;
  const E = D.e, z3 = () => new T.Vector3(), membro = (a, b, c, pol, s, ex) => ({a:idx[a], b:idx[b], c:idx[c], d:idx[ex], l1:P0[idx[a]].distanceTo(P0[idx[b]]), l2:P0[idx[b]].distanceTo(P0[idx[c]]), pol, b1:a3BxBase(P0[idx[a]], P0[idx[b]], pol), b2:a3BxBase(P0[idx[b]], P0[idx[c]], pol), s, casa:P0[idx[c]].clone(), pe:z3(), de:z3(), para:z3(), t:-1, giro:0, giroDe:0, alto:0, pit:0, fase:0, ar:true, desde:0}), pernas = [], bracos = [];
  if (D.tipo === 'caranguejo'){ for (const [s, l] of [[1, 'E'], [-1, 'D']]) for (let q = 1; q < 4; q++) pernas.push(membro('perna' + q + l, 'canela' + q + l, 'ponta' + q + l, new T.Vector3(s * .5, 1, 0), s)); }
  else if (D.tipo === 'quadrupede' || D.tipo === 'centauro'){ for (const [s, l] of [[1, 'E'], [-1, 'D']]){ pernas.push(membro('braco' + l, 'anteb' + l, 'mF' + l, new T.Vector3(s * .12, 0, -1), s, 'dF' + l)); pernas.push(membro('coxa' + l, 'canela' + l, 'mT' + l, new T.Vector3(s * .12, 0, 1), s, 'dT' + l)); } }
  else if (idx.coxaE != null) for (const [s, l] of [[1, 'E'], [-1, 'D']]) pernas.push(membro('coxa' + l, 'canela' + l, 'pe' + l, new T.Vector3(s * .18, 0, 1), s, 'dedo' + l));
  const ip = idx.torso ?? idx.peito ?? 0, cen = D.tipo === 'centauro'; if (cen || idx.antebE != null && D.tipo !== 'quadrupede') for (const [s, l] of [[-1, 'D'], [1, 'E']]) bracos.push(Object.assign(membro((cen ? 'ombro' : 'braco') + l, (cen ? 'cotov' : 'anteb') + l, 'mao' + l, D.tipo === 'caranguejo' ? new T.Vector3(s, .35, -.2) : new T.Vector3(s * .5, -.3, -.8), s), {mao:P0[idx['mao' + l]].clone().sub(P0[ip]), v:z3(), vel:z3()}));
  const ponta = new T.Object3D(); if (por.arma){ let y = 0; for (let i = 0; i < B.b.length; i += 4) if ((B.b[i] === idx.arma || B.b[i] === idx.arma2) && B.w[i] > .9) y = Math.max(y, B.p[i / 4 * 3 + 1] - P0[idx.arma].y); ponta.position.set(0, y * (nome === 'ciclope' ? .86 : nome === 'minotauro' ? .7 : nome === 'automato' ? .84 : 1), 0); por.arma.add(ponta); }
  const ang = {}; for (const n of ['raiz', 'coluna', 'peito', 'pescoco', 'cabeca', 'mandib', 'bracoD', 'bracoE', 'antebD', 'antebE', 'coxaD', 'coxaE', 'canelaD', 'canelaE', 'peD', 'peE', 'asaD1', 'asaE1', 'asaD', 'asaE']) ang[n] = [0, 0, 0];
  const v = z3, M = {nome, D, grp, m1:m, m2:null, l1:null, l2:null, alt:D.alt * (e.chefe || e.sub || D.alt > 3 ? 1 : .91), gesto:A3D_GESTOS[e.b.ia] || A3D_GESTOS.clava, perfil:0, giro:null, vgiro:0, pano:0, longe:false, E, ossos, por, idx, ip, P0, pai, off, W, Q, pernas, bracos, ponta, atos:a3AtosDe(nome), jeito:A3_JEITO[nome],
    rig:{ossos, por, ang, ponta, pose(){}}, U:mat.userData.U, viva:a3BichoViva, bracosV:0, tranco:new T.Vector4(), bracosU:0, rumoPasso:new T.Vector2(0, 1), marcha:new T.Vector4(), acao:v(), impacto:{x:0, z:0, t:1, dur:1, forca:0, bloqueio:false}, eixo:v(), tombo:new T.Quaternion(),
    pose:a3AtosDe(nome).g.slice(), tc:9, ato:null, mo:new Float32Array(24), vx:0, vz:0, px:null, pz:0, fase:e.x * 1.7 + e.z, ph:0, anda:0, olhoY:0, olhoP:0, brasaK:1, sorteio:((J.inimigos ? J.inimigos.length : (e.x * 31 + e.z * 17 + 500) | 0) * 7919 + 13) >>> 0   /* v1.64: na luta por turnos não há J.inimigos; sem isto o bicho caía na figura pintada */, vivoT:0, quedaA:0, quedaV:0, cai:null, alturaQ:0, deitado:0, propria:false, servo:[0, 0, 0], rabo:new Float32Array(12), raboV:new Float32Array(12), pisouT:0};
  M.impacto.dur = 1; M.sorte = () => ((M.sorteio = Math.imul(M.sorteio, 1664525) + 1013904223 >>> 0) / 4294967296);
  if (D.tipo === 'caranguejo') pernas.forEach((p, i) => { p.fase = (i % 2 ^ (i > 2 ? 1 : 0)) * .5 + (i % 3) * .06; });
  else if (D.tipo === 'quadrupede' || cen){ const F = nome === 'lepus' ? [0, .46, .1, .52] : [0, .5, .5, 0]; pernas.forEach((p, i) => { p.fase = F[i]; p.frente = i % 2 === 0; }); } else pernas.forEach((p, i) => { p.fase = i * .5; });
  if (e.tipo === 'lebre') M.pequena = true;
  return M;
}
/* antes da luta: uma cópia minúscula de cada espécie pronta (e da Hidra) passa pela placa de vídeo */
function a3BichosAquecer(J){
  if (!J.matLasca) J.matLasca = new THREE.MeshPhongMaterial({color:0x857863, specular:0x000000, flatShading:true});   /* a lasca clara estourava na luz nova */
  const L = []; try { for (const nome in A3_BICHOS.pronto){ const M = a3BichoNovo(J, {tipo:nome, x:0, z:0, sub:nome === 'minotauro', b:{img:nome, alt:1, ia:'corte'}, sp:{visible:true}}); if (!M) continue; J.cena.remove(M.grp); M.grp.remove(M.m1); M.m1.scale.setScalar(.004); M.m1.castShadow = true; L.push(M.m1); }
    if (a3HidraCarregar.imagens && J.r.capabilities.floatVertexTextures && a3TipoGuardiao(J.nivel) === 'hidra'){ const M = a3HidraNova(J, {tipo:'hidra', x:0, z:0, b:{alt:1}, sp:{visible:true}}); J.cena.remove(M.grp); M.grp.remove(M.m1); M.m1.scale.setScalar(.004); L.push(M.m1); } } catch (er){ console.warn('Aquecimento das criaturas', er); }
  return L;
}
/* pancada: lado e força no referencial do corpo; o deslocamento de verdade continua com a lógica */
function a3BichoApanha(e, dx, dz, forte, crit, bloq){
  const M = e.m3, s = Math.sin(M.giro || 0), c = Math.cos(M.giro || 0), d = Math.hypot(dx, dz) || 1, lx = (dx * c - dz * s) / d, lz = (dx * s + dz * c) / d, J2 = M.jeito, o = M.mo, f = (bloq ? .45 : forte ? 2.3 : crit ? 1.8 : 1.05) * (J2.pesado ? .55 : 1) * (e.chefe || e.sub ? .55 : 1), al = M.sorte(); M.X_co = c; M.X_si = s;
  /* mo: 0 tronco arfa, 2 tronco rola, 4 tronco torce, 6 cabeça arfa, 8 cabeça vira, 10 quadril x, 12 y, 14 z, 16 braços voam, 18 cabeça rola */
  if (typeof a3ApanhaRegiao === 'function') a3ApanhaRegiao(e, M, lx, lz, f, forte, e.impReg || 'tronco'); else {
  o[0] += lz * .15 * f; o[1] += lz * 6.4 * f; o[3] -= lx * 5.6 * f; o[2] -= lx * .1 * f; const tor = (al - .5) * 2 || .5; o[5] += (lx * 3.6 + tor * 3.6) * f; o[4] += (lx * .16 + tor * .1) * f;
  o[6] -= lz * .1 * f; o[7] -= lz * 8 * f * (al > .4 ? 1 : .4); o[8] += lx * .24 * f; o[9] += lx * 6 * f; o[11] += lx * .9 * f * M.E; o[13] -= (forte || crit ? 1.5 : .5) * f * M.E; o[15] += lz * .9 * f * M.E; o[17] += (forte ? 5 : 2) * f; }
  M.dor = Math.max(M.dor || 0, forte ? 1 : crit ? .8 : .45); if (bloq){ M.escudoT = .22; }
}
/* ---------------------------------------------------------------- membros */
function a3BxGira(M, i, de, para, pol, base){ const X = a3Bx; X.y.copy(para).sub(de).normalize(); X.x.crossVectors(X.y, pol); if (X.x.lengthSq() < 1e-6) X.x.set(1, 0, 0); X.x.normalize(); X.z.crossVectors(X.x, X.y); M.Q[i].setFromRotationMatrix(X.m.makeBasis(X.x, X.y, X.z)).multiply(base); }
function a3BxDois(M, L, alvo, pol){   /* ombro/quadril em W[L.a] → cotovelo/joelho → alvo; pol = para onde dobra */
  const X = a3Bx, A = M.W[L.a]; X.c.copy(alvo).sub(A); let D = X.c.length() || .001; const mx = (L.l1 + L.l2) * .998, mn = Math.abs(L.l1 - L.l2) * 1.05; if (D > mx){ X.c.multiplyScalar(mx / D); D = mx; } else if (D < mn){ X.c.multiplyScalar(mn / D); D = mn; } X.p.copy(A).add(X.c); X.c.multiplyScalar(1 / D);
  X.d.copy(pol).addScaledVector(X.c, -pol.dot(X.c)); if (X.d.lengthSq() < 1e-5) X.d.set(0, 0, 1).addScaledVector(X.c, -X.c.z); X.d.normalize(); const ca = a3BxC((L.l1 * L.l1 + D * D - L.l2 * L.l2) / (2 * L.l1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
  M.W[L.b].copy(A).addScaledVector(X.c, L.l1 * ca).addScaledVector(X.d, L.l1 * sa); M.W[L.c].copy(X.p); a3BxGira(M, L.a, A, M.W[L.b], X.d, L.b1); a3BxGira(M, L.b, M.W[L.b], X.p, X.d, L.b2);
}
function a3BxFilho(M, i, px, py, pz){ const p = M.pai[i], X = a3Bx; M.W[i].copy(M.off[i]).applyQuaternion(M.Q[p]).add(M.W[p]); X.e.set(px || 0, py || 0, pz || 0); X.q4.setFromEuler(X.e); M.Q[i].copy(M.Q[p]).multiply(X.q4); }
/* ---------------------------------------------------------------- passada: pé parado no mundo, fase = distância */
function a3BxPassos(J, e, M, dt, solto, amp){
  const X = a3Bx, G = M.jeito, E = M.E * X.k, v = Math.hypot(M.vx, M.vz), vn = v / Math.sqrt(E), quad = M.D.tipo === 'quadrupede' || M.D.tipo === 'centauro', gal = quad && vn > 2.9, ch = gal ? .4 : a3BxC(G.chao - .05 * vn, .42, .7), perna = M.pernas[0] ? (M.pernas[0].l1 + M.pernas[0].l2) * X.k : E, pas = Math.min(E * (G.pas * .82 + (quad ? .4 : .34) * vn), perna * (gal ? 1.7 : quad ? 1.25 : .92) * (G.curto || 1) / ch), anda = v > .12 * E && !solto; M.gal = gal;
  M.anda += ((anda ? Math.min(1, v / (1.1 * E)) : 0) - M.anda) * (1 - Math.exp(-dt * 9)); if (anda) M.ph = (M.ph + v * dt / pas) % 1;
  const dx = v > .01 ? M.vx / v : 0, dz = v > .01 ? M.vz / v : 0; let outra = false; for (const p of M.pernas) if (p.t >= 0) outra = true;
  for (const p of M.pernas){ const sv = amp ? 1 : 1 - .75 * M.anda, cx = p.casa.x + p.px * sv, cz = p.casa.z + p.pz * sv; a3BxMundo(X.a, cx, 0, cz); const yg = a3dChao(J, X.a.z);
    if (solto){ p.ar = true; p.t = -1; p.ph0 = null; p.pe.set(X.a.x, X.gy, X.a.z); p.giro = M.yaw; continue; }
    if (p.ar || !(dt > 0) && p.pe.lengthSq() === 0){ p.ar = false; p.pe.set(X.a.x, yg, X.a.z); p.giro = M.yaw; p.t = -1; if (M.voou){ a3BxPisou(J, e, M, p, 1); } }
    p.alto = 0; p.pit = 0; const er = Math.hypot(p.pe.x - X.a.x, p.pe.z - X.a.z);
    if (er > 2.4 * E){ p.pe.set(X.a.x, yg, X.a.z); p.giro = M.yaw; p.t = -1; }
    if (anda){ const f = gal ? (p.frente ? (p.s > 0 ? 0 : .13) : (p.s > 0 ? .5 : .62)) : p.fase, ph = (M.ph + f) % 1, sw = 1 - ch;
      if (ph < sw){ if (p.t < 0){ p.t = 0; p.de.copy(p.pe); p.giroDe = p.giro; } p.t = .001; const u = ph / sw, s = u * u * (3 - 2 * u), av = pas * ch * .5; p.pe.x = p.de.x + (X.a.x + dx * av - p.de.x) * s; p.pe.z = p.de.z + (X.a.z + dz * av - p.de.z) * s; p.pe.y = p.de.y + (a3dChao(J, p.pe.z) - p.de.y) * s; p.alto = Math.sin(Math.PI * Math.pow(u, .85)) * G.alto * E * (.7 + .3 * vn) * (gal ? 1.3 : 1) / X.k; p.pit = (u < .5 ? Math.sin(u * 6.28) * .75 : -Math.sin((u - .5) * 6.28) * .3); p.giro = p.giroDe + Math.atan2(Math.sin(M.yaw - p.giroDe), Math.cos(M.yaw - p.giroDe)) * s; }
      else if (p.t >= 0){ p.t = -1; a3BxPisou(J, e, M, p, .5); } }
    else { const dg = Math.abs(Math.atan2(Math.sin(M.yaw - p.giro), Math.cos(M.yaw - p.giro)));
      if (p.t < 0 && dt > 0 && (er > (amp ? .1 : .19) * E || dg > .5) && (!outra || er > .45 * E || amp)){ p.t = 0; outra = true; p.de.copy(p.pe); p.giroDe = p.giro; p.dur = amp ? .13 : .26 + .08 * Math.sqrt(E); }
      if (p.t >= 0){ p.t += dt; const u = Math.min(1, p.t / (p.dur || .25)), s = u * u * (3 - 2 * u); p.pe.set(p.de.x + (X.a.x - p.de.x) * s, p.de.y + (yg - p.de.y) * s, p.de.z + (X.a.z - p.de.z) * s); p.alto = Math.sin(u * Math.PI) * G.alto * .8 * E * Math.min(1, .35 + er / (.4 * E)) / X.k; p.pit = Math.sin(u * 6.28) * .35; p.giro = p.giroDe + Math.atan2(Math.sin(M.yaw - p.giroDe), Math.cos(M.yaw - p.giroDe)) * s; if (u >= 1){ p.t = -1; a3BxPisou(J, e, M, p, amp ? .9 : .3); } } } }
  M.voou = solto;
}
function a3BxPisou(J, e, M, p, forca){
  if (!M.jeito.pesado || !e.vivo || M.pequena || J.sutil && forca < .8) return; const A = e.b.alt; if (A < 2.4) return; const d = Math.hypot(J.h.x - e.x, J.h.z - e.z), q = Math.max(0, 1 - d / 15) * Math.min(1, A / 6);
  a3dPoeira(J, p.pe.x, p.pe.z, forca > .8 ? 5 : 3, .22 + .04 * A, {tam:.35 + .1 * A, op:.7, sobe:.4, dur:1, cor:0x806c58}); if (q > .03){ a3dTremor(J, .15 * q * (.5 + forca)); if (typeof som === 'function') som('pisada', {intervalo:110, vol:.3 + .6 * q}); } e.pisou = (e.pisou || 0) + 1;
}
/* resolve pernas já com o quadril no lugar */
function a3BxPernas(M, solto){
  const X = a3Bx, dg0 = M.yaw; for (const p of M.pernas){
    if (solto) X.a.set(p.casa.x + p.px, p.casa.y * .9 + p.py, p.casa.z + p.pz).applyQuaternion(M.Q[0]).add(X.r); else { a3BxLocal(X.a, p.pe.x, p.pe.y, p.pe.z); X.a.y += p.casa.y + p.alto + p.py; X.a.y = Math.max(X.a.y, p.casa.y * .8); }
    const g = solto ? 0 : Math.atan2(Math.sin(p.giro - dg0), Math.cos(p.giro - dg0)); X.n.copy(p.pol); X.n.x += p.s * .12; if (Math.abs(g) > .01){ const s = Math.sin(g), c = Math.cos(g), x = X.n.x; X.n.x = x * c + X.n.z * s; X.n.z = -x * s + X.n.z * c; }
    a3BxDois(M, p, X.a, X.n); X.e.set((p.pit || 0) + (p.py > 0 ? .7 * Math.min(1, p.py / (.3 * M.E)) : 0) + (solto ? .6 : 0), g, 0); M.Q[p.c].setFromEuler(X.e); if (solto) M.Q[p.c].premultiply(M.Q[0]); if (p.d != null) a3BxFilho(M, p.d, -Math.max(0, p.pit || 0) * .5, 0, 0); }
}
/* braços: mão em medida do peito, cotovelo para fora e para trás */
function a3BxBracos(M, V, dt, tremor){
  const X = a3Bx, E = M.E, ip = M.ip, car = M.D.tipo === 'caranguejo', qp = M.Q[ip], wp = M.W[ip], solta = M.mo[16];
  for (const b of M.bracos){ const d = b.s < 0, i = d ? 12 : 18; a3BxFilho(M, b.a); X.a.set(V[i], V[i + 1], V[i + 2]).multiplyScalar(E); X.a.x += b.s * solta * .1 * E; X.a.y += solta * .12 * E;
    if (d && M.alvoPonta > .01 && M.idx.arma != null){ X.b.set(V[15], V[16], V[17]).normalize(); X.g.copy(X.a).applyQuaternion(qp).add(wp); X.f.copy(M.alvoP).sub(X.g); const L = M.ponta.position.y, n = X.f.length() || 1; X.f.multiplyScalar(1 / n); X.g.addScaledVector(X.f, (n - L) * M.alvoPonta); X.a.copy(X.g).sub(wp).applyQuaternion(X.q3.copy(qp).invert()); M.dirArma.copy(X.f); }
    if (!d && V[30] > .01 && M.idx.arma != null){ X.g.copy(M.W[M.idx.arma]).addScaledVector(M.dirA, .3 * E).sub(wp).applyQuaternion(X.q3.copy(qp).invert()); X.a.lerp(X.g, V[30]); }
    if (dt > 0 && !M.exato){ const n = 2, h = dt / n, w = d ? 24 : 20; for (let q = 0; q < n; q++){ b.vel.x += (w * w * (X.a.x - b.v.x) - 1.5 * w * b.vel.x) * h; b.vel.y += (w * w * (X.a.y - b.v.y) - 1.5 * w * b.vel.y) * h; b.vel.z += (w * w * (X.a.z - b.v.z) - 1.5 * w * b.vel.z) * h; b.v.addScaledVector(b.vel, h); } } else { if (dt > 0) b.vel.copy(X.a).sub(b.v).multiplyScalar(.35 / dt); b.v.copy(X.a); }
    X.a.copy(b.v); X.a.x += tremor * (M.sorte() - .5); X.a.applyQuaternion(qp).add(wp); X.n.set(b.s * .75, car ? .3 : -.55, car ? -.3 : -.6).applyQuaternion(qp); a3BxDois(M, b, X.a, X.n); M.Q[b.c].copy(M.Q[b.b]);
    if (d && M.idx.arma != null){ const ia = M.idx.arma; X.b.set(V[15], V[16], V[17]).normalize().applyQuaternion(qp); if (M.alvoPonta > .01) X.b.lerp(M.dirArma, M.alvoPonta).normalize(); if (!M.exato && dt > 0) M.dirA.lerp(X.b, 1 - Math.exp(-dt * 20)).normalize(); else M.dirA.copy(X.b); X.y.copy(M.dirA); X.n.set(0, -.55, 1).applyQuaternion(qp); X.x.crossVectors(X.y, X.n); if (X.x.lengthSq() < 1e-4) X.x.set(1, 0, 0); X.x.normalize(); X.z.crossVectors(X.x, X.y); M.Q[ia].setFromRotationMatrix(X.m.makeBasis(X.x, X.y, X.z)); X.a.copy(M.W[b.c]).sub(M.W[b.b]).normalize(); M.W[ia].copy(M.W[b.c]).addScaledVector(X.a, .045 * E); if (M.idx.arma2 != null) a3BxFilho(M, M.idx.arma2); }
    if (!d && M.idx.escudo != null){ const is = M.idx.escudo; X.x.set(V[21], V[22], V[23]).normalize().applyQuaternion(qp); X.y.set(0, 1, 0); X.z.crossVectors(X.x, X.y).normalize(); X.y.crossVectors(X.z, X.x); M.Q[is].setFromRotationMatrix(X.m.makeBasis(X.x, X.y, X.z)); M.W[is].copy(M.W[b.b]).lerp(M.W[b.c], .78).addScaledVector(X.x, .1 * E); if (M.idx.escudo2 != null) a3BxFilho(M, M.idx.escudo2); } }
}
/* ---------------------------------------------------------------- quadro */
function a3BichoViva(J, e, dt, op){
  const M = e.m3, X = a3BxAux(), N = M.jeito, g = e.golpe, tp = J.tempo, vivo = e.estado !== 'morto', o = M.mo, E = M.E; dt = Math.min(dt, .05); M.vivoT += dt;
  /* v1.50: arremessado ou caído, quem manda é o corpo solto (impacto-corpo.js) */
  if (M.solta && dt > 0){ const o = M.solta; M.solta = null; const R = a3TrapoNovo(J, e, M, o); if (o.causa){ const K = o.causa; if (K.grav) R.grav *= K.grav; if (K.atrito) R.atrito *= K.atrito; if (K.curva) R.curva = K.curva; if (K.treme) R.treme = K.treme; } }
  if (M.trapo && a3TrapoPasso(J, e, M, dt, op)) return;
  if (!vivo && M.parou){ a3BichoPele(J, e, M, op, 0, 0, false, false); if (M.cai && !M.cai.quebrou && e.t >= M.cai.pre){ M.cai.quebrou = true; a3Estilhaca(J, e, M.cai); } return; }
  if (!M.alvoP){ M.alvoP = new THREE.Vector3(); M.dirArma = new THREE.Vector3(0, 1, 0); M.dirA = new THREE.Vector3(0, 1, 0); }
  const k = e.b.alt / M.alt, emG = vivo && (e.estado === 'prep' || e.estado === 'atq') && g && !(e.stun > 0);
  /* --- linha do tempo: tc 0 = contato */
  if (emG){ if (M.gAto !== g){ M.gAto = g; const n = a3AtoDe(M.nome, e, g); M.ato = M.atos[n] || null; M.prep = g.prep; M.salto = !!g.salto; } M.tc = e.estado === 'prep' ? e.t - g.prep : e.t; }
  else { if (M.tc < 0){ M.ato = null; M.tc = 9; } else M.tc += dt; if (!g) M.gAto = null; if (M.tc > .75) M.ato = null; }
  const A = M.ato, G = M.atos.g, V = X.pose, tz = M.tc; let arma = 0, bate = 0, exato = false, taxa = 13;
  if (A && vivo){ const d = Math.min(A.d, M.prep * .45); let P, R, t;
    if (tz < 0 && M.salto && M.atos.ar){ const kk = 1 + tz / M.prep, ar = M.atos.ar.c; if (kk < .3){ P = G; R = A.a; t = 1 - Math.pow(1 - kk / .3, 2); arma = t; } else if (kk < .45){ P = A.a; R = ar; t = a3BxS(kk, .3, .42); arma = 1; } else { P = ar; R = A.c; t = Math.pow(a3BxS(kk, .84, 1), 1.4); arma = 1 - t; bate = t; } exato = kk > .86; taxa = 24; }
    else if (tz < -d){ P = G; R = A.a; t = 1 - Math.pow(1 - a3BxC((tz + M.prep) / (M.prep - d), 0, 1), 2.4); arma = t; taxa = 20; }
    else if (tz < 0){ const u = 1 + tz / d; P = A.a; R = A.c; t = u * u * (1.6 * u - .6 * u * u); t = Math.max(-.06, t); arma = 1 - u; bate = u * u; exato = true; }
    else if (tz < .11){ P = A.c; R = A.s; t = 1 - Math.pow(1 - tz / .11, 2); bate = 1; exato = true; } else { const pe = N.pesado ? .22 : .16; P = A.s; R = G; t = a3BxS(tz, pe, pe + (N.pesado ? .5 : .32)); bate = 1 - t; taxa = 16; }
    for (let i = 0; i < A3_NCAN; i++) V[i] = P[i] + (R[i] - P[i]) * t; }
  else V.set(G);
  const w = M.gesto.volta; M.acao.set(emG && tz < 0 ? arma : 0, emG ? tz < 0 ? bate : 1 - a3BxS(tz, .048, Math.min(.4, w)) : 0, 0); if (emG && e.estado === 'atq' && e.t === 0) M.acao.set(0, 1, 0);
  a3BxTranco(M, dt);
  /* --- giro do corpo */
  const alvo = e.alvo && !e.alvo.caido ? e.alvo : J.h, mira = Math.atan2(alvo.x - e.x, alvo.z - e.z), rumo = ((e.estado === 'prep' || e.estado === 'atq') && g && g.fx != null && (g.fx || g.fz) ? Math.atan2(g.fx, g.fz) + (g.coice ? Math.PI : 0) : mira) + (N.lateral && e.estado === 'andar' && !(e.stun > 0) ? N.lateral * a3BxS(Math.hypot(M.vx, M.vz), .5, 1.4) * (M.fase % 2 < 1 ? 1 : -1) : 0);
  if (M.giro == null){ M.giro = rumo; for (const b of M.bracos){ b.v.set(G[b.s < 0 ? 12 : 18], G[b.s < 0 ? 13 : 19], G[b.s < 0 ? 14 : 20]).multiplyScalar(E); } }
  if (vivo && !(e.stun > .06) && !(e.quebra > 0) && dt > 0){ const d = Math.atan2(Math.sin(rumo - M.giro), Math.cos(rumo - M.giro)), mx = N.giro * (e.estado === 'prep' ? .8 : 1), q = a3BxC(d * 7, -mx, mx); M.vgiro += (q - M.vgiro) * (1 - Math.exp(-dt * (N.pesado ? 9 : 16))); M.giro += Math.abs(M.vgiro * dt) > Math.abs(d) && d * M.vgiro > 0 ? d : M.vgiro * dt; } else M.vgiro *= Math.exp(-dt * 8);
  /* --- velocidade real do corpo no chão (teletransporte não conta) */
  if (dt > 0){ if (M.px != null){ const vx = (e.x - M.px) / dt, vz = (e.z - M.pz) / dt; if (Math.hypot(vx, vz) < 30){ const q = 1 - Math.exp(-dt * 14); M.vx += (vx - M.vx) * q; M.vz += (vz - M.vz) * q; } else { M.vx = M.vz = 0; for (const p of M.pernas) p.ar = true; } } M.px = e.x; M.pz = e.z; }
  const ent = e.entra > 0 ? Math.min(1, e.entra / .5) : 0, voa = !!e.voa, solto = !vivo || voa || (e.altSalto || 0) > .06 || ent > 0;
  X.k = k; X.gx = e.x; X.gz = e.z; X.gy = voa ? e.sp.position.y : e.y + (e.altSalto || 0) - ent * ent * e.b.alt * 1.05; M.yaw = M.giro; X.si = Math.sin(M.giro); X.co = Math.cos(M.giro);
  M.grp.position.set(X.gx, X.gy, X.gz); M.grp.scale.setScalar(k); M.grp.rotation.set(0, M.giro, 0);
  /* --- estados que mandam na pose inteira */
  const quebra = vivo && e.quebra > 0, tonto = vivo && e.stun > 0; M.tonto = (M.tonto || 0) + ((quebra ? 1 : tonto ? .45 : 0) - (M.tonto || 0)) * (1 - Math.exp(-dt * 9)); const tt = M.tonto;
  if (tt > .01){ const s1 = Math.sin(tp * 3.1 + M.fase), s2 = Math.sin(tp * 2.3 + M.fase * 2); V[1] -= (M.pernas.length > 2 ? .1 : .17) * tt; V[6] += (.42 + .1 * s1) * tt; V[8] += .16 * s2 * tt; V[9] += .35 * tt; V[11] += .3 * s1 * tt; V[13] -= .16 * tt; V[19] -= .18 * tt; V[14] *= 1 - .3 * tt; V[20] *= 1 - .3 * tt; V[31] = Math.max(V[31], .4 * tt); taxa = Math.min(taxa, 9); }
  if (e.ruge > 0){ const q = Math.sin(Math.min(1, e.ruge / 1.3) * Math.PI), tr = .04 * Math.sin(tp * 41); V[6] += (-.42 + tr) * q; V[9] += (-.5 + tr) * q; V[13] += .22 * q; V[19] += .22 * q; V[12] -= .14 * q; V[18] += .14 * q; V[31] = Math.max(V[31], 1.1 * q); V[32] += M.pernas.length > 2 ? .16 * q : 0; }
  if (!vivo) a3Morre(J, e, M, V, dt, X); a3ImpPose(J, e, M, V, dt);
  const voo = vivo && e.vooCombo ? Math.min(1, (e.altSalto || 0) / 1.1) : 0; if (voo > 0){ V[6] -= .75 * voo; V[9] -= .5 * voo; V[13] += .3 * voo; V[19] += .3 * voo; V[14] += .16 * voo; V[20] += .16 * voo; V[26] += .3 * voo; V[29] += .12 * voo; V[25] += .12 * voo; M.deitado = 1; } else if (M.deitado > 0 && !solto){ M.deitado = Math.max(0, M.deitado - dt * 2.6); const q = a3BxS(M.deitado, 0, 1); V[1] -= .42 * q; V[6] += .8 * q; V[13] -= .2 * q; V[14] += .16 * q; V[19] -= .2 * q; }
  /* a pose atual persegue a pedida (no golpe ela é exata) */
  { const salto = emG && Math.abs(M.tc - (M.gAnt === g ? M.tcAnt : -M.prep)) > dt * 2.5 + .02; M.tcAnt = M.tc; M.gAnt = g; if (salto) exato = true; }   /* tempo que pulou (volta de aba, conferência): pose direta */
  M.exato = exato || dt === 0; const q = exato ? 1 : dt > 0 ? 1 - Math.exp(-dt * taxa) : emG ? 1 : 0; for (let i = 0; i < A3_NCAN; i++) M.pose[i] += (V[i] - M.pose[i]) * q; const Y = M.pose;
  /* --- molas: massa do tronco, da cabeça e do quadril (é aqui que a pancada aparece) */
  if (dt > 0){ const m = N.mola, z = N.amor; for (const [i, f, zz] of A3_MOLAS) a3BxMola(o, i, 0, m * f, z * zz, dt); }
  const anda = M.anda, ph = M.ph * 6.2832, resp = Math.sin(tp * (N.pesado ? 1.5 : 2.1) + M.fase); M.alvoPonta = 0;
  if (Y[32] > .01 && !solto && M.idx.arma != null && M.gAto && M.gAto.x != null && (M.gAto.clava || M.gAto.machado === 'alto')){ M.alvoPonta = Y[32]; a3BxLocal(M.alvoP, M.gAto.x, a3dChao(J, M.gAto.z) + .06 * k, M.gAto.z); }
  /* olhar: cada criatura vigia o alvo dela, com pequenos desvios */
  { const des = Math.sin(tp * .53 + M.fase * 3) > .82 && !emG ? .5 * Math.sin(M.fase * 7) : 0; let oy = Math.atan2(Math.sin(mira + des - M.giro), Math.cos(mira + des - M.giro)) - Y[7] * .8; oy = a3BxC(oy, -1.05, 1.05); const ds = Math.hypot(alvo.x - e.x, alvo.z - e.z), alt = (X.gy + M.P0[M.idx.cabeca ?? M.idx.cabecaE ?? 0].y * k) - ((alvo.y || 0) + 1.3), pt = a3BxC(Math.atan2(alt, Math.max(1, ds)), -.4, M.D.tipo === 'quadrupede' ? .34 : .75); if (vivo && !(tt > .3)){ const r = 1 - Math.exp(-dt * 7); M.olhoY += (oy - M.olhoY) * r; M.olhoP += (pt - M.olhoP) * r; } else { M.olhoY *= Math.exp(-dt * 4); M.olhoP *= Math.exp(-dt * 4); } }
  if (M.D.tipo === 'caranguejo') a3CorpoCaranguejo(J, e, M, Y, dt, X, solto, anda, ph, resp, exato, vivo);
  else if (M.D.tipo === 'quadrupede' || M.D.tipo === 'centauro') a3CorpoQuatro(J, e, M, Y, dt, X, solto, anda, ph, resp, exato, vivo);
  else a3CorpoEreto(J, e, M, Y, dt, X, solto, anda, ph, resp, exato, vivo, voa);
  if (M.volta) a3TrapoVolta(M, dt);
  if (vivo && dt > 0 && A && (M.nome === 'quimera' || M.gAto && M.gAto.sopra)) a3BxFogo(J, e, M, dt, tz);
  a3BichoPele(J, e, M, op, arma, bate, vivo, emG);
  a3BxLeitura(M);
}
const A3_MOLAS = [[0, 1, 1], [2, 1, 1], [4, 1.1, .9], [6, 1.5, .8], [8, 1.5, .8], [10, .8, 1.1], [12, .9, 1.1], [14, .8, 1.1], [16, .7, 1], [18, 1.3, .8]];
function a3BxTranco(M, dt){ const i = M.impacto, f = Math.min(1, i.t / i.dur), ch = f >= 1 ? 0 : i.forca * (.6 + .4 * a3BxS(f, 0, .16)) * (1 - a3BxS(f, .24, 1)), g = M.giro || 0, c = Math.cos(g), s = Math.sin(g); M.tranco.set((i.x * c - i.z * s) * ch, (i.x * s + i.z * c) * ch, ch, i.bloqueio ? ch : 0); M.acao.z = ch; i.t += dt; }
/* ângulos legíveis de fora (conferência e outros sistemas) */
function a3BxLeitura(M){
  const a = M.rig.ang, X = a3Bx, eu = X.e, i = M.idx, le = (n, k) => { if (k == null) return; X.q1.copy(M.Q[M.pai[k] < 0 ? k : M.pai[k]]); if (M.pai[k] >= 0) X.q1.invert().multiply(M.Q[k]); eu.setFromQuaternion(X.q1); const o = a[n]; o[0] = eu.x; o[1] = eu.y; o[2] = eu.z; };
  le('peito', i.peito); le('cabeca', i.cabeca); le('coluna', i.coluna); a.peito[1] += a.coluna[1]; for (const L of M.bracos){ X.a.copy(M.W[L.b]).sub(M.W[L.a]).normalize(); a[L.s < 0 ? 'bracoD' : 'bracoE'][0] = Math.acos(a3BxC(-X.a.y, -1, 1)); }
  for (const L of M.pernas){ X.a.copy(M.W[L.b]).sub(M.W[L.a]).normalize(); const n = L.frente ? 'braco' : 'coxa'; X.b.copy(M.P0[L.b]).sub(M.P0[L.a]); a[n + (L.s < 0 ? 'D' : 'E')][0] = Math.atan2(X.a.z, -X.a.y) - Math.atan2(X.b.z, -X.b.y); }
}
/* ---------------------------------------------------------------- em pé: gente, bicho de duas patas, serpente e ave */
function a3CorpoEreto(J, e, M, Y, dt, X, solto, anda, ph, resp, exato, vivo, voa){
  const N = M.jeito, E = M.E, o = M.mo, I = M.idx, tp = J.tempo, flut = N.flutua && vivo ? N.flutua * E * (.6 + .4 * Math.sin(tp * 1.7 + M.fase)) : 0, bal = N.bal || 0; let st = 0;
  if (N.servo){ for (let i = 0; i < 3; i++){ const a = [Y[7], M.olhoY, Y[6]][i], s = Math.round(a / N.servo) * N.servo; M.servo[i] += (s - M.servo[i]) * (exato ? 1 : 1 - Math.exp(-dt * 26)); } }
  const l = Math.sin(ph), l2 = Math.cos(ph * 2), saut = N.saltita && vivo && !exato ? N.saltita * E * Math.abs(Math.sin(tp * 4.2 + M.fase)) * (1 - anda) : 0;
  /* quadril */
  const W0 = M.W[0], fr = Math.min(.24, anda * .1 + .012 * Math.hypot(M.vx, M.vz));
  W0.copy(M.P0[0]); W0.x += (Y[0] + .035 * bal * l * anda + (1 - anda) * .016 * Math.sin(tp * .9 + M.fase)) * E + o[10]; W0.y += (Y[1] - .022 * bal * (l2 + 1) * anda + .006 * resp) * E + o[12] + flut + saut; W0.z += Y[2] * E + o[14];
  X.e.set(Y[3] + o[0] * .25 + fr * .35, Y[4] + .13 * bal * l * anda + o[4] * .3, Y[5] + .05 * bal * l * anda + o[2] * .3 - M.vgiro * .02); if (solto && !voa && vivo) X.e.x -= .25 * Math.min(1, (e.altSalto || 0)); M.Q[0].setFromEuler(X.e);
  for (const p of M.pernas){ const i = p.s < 0 ? 24 : 27; p.px = Y[i] * E; p.py = Math.max(0, Y[i + 1]) * E; p.pz = Y[i + 2] * E; }
  if (M.pernas.length && !voa && !N.flutua){ a3BxPassos(J, e, M, dt, solto, exato);
    if (!solto){ let baixa = 0; for (const p of M.pernas){ if (p.t >= 0) continue; a3BxLocal(X.a, p.pe.x, p.pe.y, p.pe.z); X.b.copy(M.off[p.a]).applyQuaternion(M.Q[0]).add(W0); const d = Math.hypot(X.a.x - X.b.x, X.a.z - X.b.z), mx = (p.l1 + p.l2) * .985, h = X.a.y + p.casa.y + p.alto + p.py + Math.sqrt(Math.max(.01, mx * mx - d * d)); baixa = Math.max(baixa, X.b.y - h); } W0.y -= Math.min(baixa, (exato ? .3 : .17) * E); } }
  else { M.anda += (Math.min(1, Math.hypot(M.vx, M.vz) / 1.5) - M.anda) * (1 - Math.exp(-dt * 6)); if (N.flutua) M.ph = (M.ph + dt * .8) % 1; for (const p of M.pernas) p.pit = 0; }
  /* tronco e cabeça */
  const yT = N.servo ? M.servo[0] : Y[7], pT = N.servo ? M.servo[2] : Y[6], tq = N.treme && vivo ? N.treme * Math.sin(tp * 23 + M.fase) * (Math.sin(tp * 1.3 + M.fase) > .6 ? 1 : 0) : 0;
  a3BxFilho(M, I.coluna, pT * .45 + o[0] * .5 + fr + .012 * resp, (yT - .1 * bal * l * anda + o[4]) * .45, Y[8] * .45 + o[2] * .5 - .045 * bal * l * anda + tq); a3BxFilho(M, I.peito, pT * .55 + o[0] * .5 + .02 * resp, (yT - .12 * bal * l * anda + o[4]) * .55, Y[8] * .55 + o[2] * .5 - .03 * bal * l * anda);
  const oy = N.servo ? M.servo[1] : M.olhoY, pb = -(pT + fr * 1.35 + Y[3]) * .62; a3BxFilho(M, I.pescoco, Y[9] * .4 + pb * .5 + M.olhoP * .35 + o[6] * .4, (Y[10] * (exato || M.ato ? 1 : 0) + oy) * .4 + o[8] * .4, Y[11] * .4); a3BxFilho(M, I.cabeca, Y[9] * .6 + pb * .5 + M.olhoP * .4 + o[6] * .7 - .02 * resp, (Y[10] * (exato || M.ato ? 1 : 0) + oy) * .6 + o[8] * .8, Y[11] * .6 + o[18] + tq * 2);
  if (I.mandib != null) a3BxFilho(M, I.mandib, .7 * Math.min(1.4, Y[31] + (M.dor > 0 ? .5 * M.dor : 0)) + .03 * (1 + resp), 0, 0); M.dor = Math.max(0, (M.dor || 0) - dt * 3.2);
  a3BxBracos(M, Y, dt, M.exato ? 0 : (M.gAto && M.tc < 0 && M.tc > -.45 ? .012 * E : 0));
  /* pernas */
  if (M.pernas.length){ X.r.copy(W0).sub(X.h.copy(M.P0[0]).applyQuaternion(M.Q[0])); for (const p of M.pernas) a3BxFilho(M, p.a);
    if (voa || solto || N.flutua) a3BxPernas(M, true); else a3BxPernas(M, false); }
  if (I.cauda1 != null){ const f = tp * 1.6 + M.fase; a3BxFilho(M, I.cauda1, -.25 + .12 * Math.sin(f), .35 * Math.sin(f * .7) - M.vgiro * .1, 0); a3BxFilho(M, I.cauda2, .1 * Math.sin(f - .8), .45 * Math.sin(f * .7 - .7), 0); a3BxFilho(M, I.cauda3, .15 * Math.sin(f - 1.6), .55 * Math.sin(f * .7 - 1.4), 0); }
  if (M.nome === 'harpia') a3BxAsas(J, e, M, Y, dt, X, vivo); else if (I.c1 != null) a3BxSerpente(J, e, M, Y, dt, X, vivo, anda);
}
/* asas: ombro puxa, punho e penas vêm atrasados; no bote elas fecham para trás */
function a3BxAsas(J, e, M, Y, dt, X, vivo){
  const I = M.idx, sobe = Y[32], fecha = Math.max(0, Y[33]) + (vivo ? 0 : a3BxS(e.t, .05, .4)); M.asa = (M.asa || 0) + dt * (vivo ? 8.2 + 3.5 * M.anda + 5 * Math.max(0, sobe) : 0); const f = M.asa, a = .62 * Math.sin(f) * (1 - Math.min(1, fecha)) * (1 - .55 * Math.abs(sobe)), b = .55 * Math.sin(f - .9) * (1 - Math.min(1, fecha)), c = .5 * Math.sin(f - 1.7) * (1 - Math.min(1, fecha));
  for (const s of [1, -1]){ const l = s > 0 ? 'E' : 'D'; a3BxFilho(M, I['asa' + l], 0, s * (.35 * fecha + .22 * Math.cos(f)), s * (a + .5 * sobe - .25 * fecha)); a3BxFilho(M, I['ponta' + l], 0, s * 1.0 * fecha, s * (b + .25 * sobe)); a3BxFilho(M, I['pena' + l], 0, s * .5 * fecha, s * (c + .3 * sobe)); M.rig.ang['asa' + l][2] = s * (a + .5 * sobe); }
  if (I.cauda != null) a3BxFilho(M, I.cauda, .3 * Math.sin(f - 1.2) * .5 - .3 * sobe, 0, .15 * Math.sin(f * .5)); for (const p of M.pernas){ const i = I['garra' + (p.s > 0 ? 'E' : 'D')]; if (i != null) a3BxFilho(M, i, .4 * Math.max(0, Y[33]), 0, 0); }
}
/* górgona: a cauda serpenteia no chão e varre no golpe; cada serpente da cabeleira tem sua vontade */
function a3BxSerpente(J, e, M, Y, dt, X, vivo, anda){
  const I = M.idx, tp = J.tempo, A = M.ato, tz = M.tc, cauda = A && M.gAto && M.gAto.cauda; let ch = 0; if (cauda){ ch = a3BxS(tz, -M.prep, -.2) * (1 - a3BxS(tz, -.16, .02)) * -.42 + a3BxS(tz, -.16, .02) * (1 - a3BxS(tz, .2, .7)) * .62; }
  let ac = 0; X.a.copy(M.off[I.c1]).applyQuaternion(X.q1.setFromEuler(X.e.set(Y[3] * .3, 0, 0))).add(M.W[0]); const n = 10; M.sfase = (M.sfase || 0) + dt * (1.1 + 5 * anda);
  for (let j = 0; j < n; j++){ const on = anda * .42 * Math.sin(M.sfase - j * .95) + (1 - anda) * (.05 * Math.sin(tp * .9 - j * .6) + (j > 2 ? .56 : 0) * (cauda ? .25 : 1)), al = (j < 2 ? on * .3 : on) + (j > 1 ? ch : 0); if (dt > 0){ const w = 9.5 - j * .45, h = dt / 2; for (let q = 0; q < 2; q++){ M.raboV[j] += (w * w * (al - M.rabo[j]) - 1.2 * w * M.raboV[j]) * h; M.rabo[j] += M.raboV[j] * h; } } else M.rabo[j] = al;
    ac += M.rabo[j]; const i = I['c' + (j + 1)], p = M.P0[i], nx = j < n - 1 ? M.P0[I['c' + (j + 2)]] : null; M.W[i].copy(X.a); const L = nx ? nx.distanceTo(p) : .4 * M.E, y1 = nx ? nx.y + (j < 1 ? (M.W[0].y - M.P0[0].y) * .5 : 0) + (cauda && j > 3 ? .16 * Math.abs(M.rabo[j]) : 0) + (j > 7 ? .05 * (1 + Math.sin(tp * 5 + j)) : 0) : .03; X.b.copy(nx || X.b.set(p.x, p.y, p.z - L)).sub(p).normalize(); const dy = a3BxC(y1 - X.a.y, -L * .97, L * .97), hz = Math.sqrt(L * L - dy * dy); X.c.set(-Math.sin(ac) * hz, dy, -Math.cos(ac) * hz).multiplyScalar(1 / L); X.e.set(0, ac, 0); X.q1.setFromEuler(X.e); X.b.applyQuaternion(X.q1); X.q2.setFromUnitVectors(X.b, X.c); M.Q[i].copy(X.q2).multiply(X.q1); X.a.addScaledVector(X.c, L); }
  const abre = Math.max(0, Y[32]); if (I.h0E != null) for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++){ const l = s ? 'D' : 'E', f = tp * (2.1 + i * .37) + i * 1.9 + s * 2.6 + M.fase, q = vivo ? 1 : .15; a3BxFilho(M, I['h' + i + l], (.24 * Math.sin(f) - .45 * abre - M.mo[6] * .8 + .16) * q + (vivo ? 0 : .8), (.3 * Math.sin(f * .8 + 1) - M.mo[8]) * q, (.2 * Math.sin(f * .6) + (s ? 1 : -1) * (.34 * (1 - abre) - .2 * abre)) * q); a3BxFilho(M, I['k' + i + l], (.65 * Math.sin(f - 1.1) + .75 * abre + .35) * q, .7 * Math.sin(f * .8 - .2) * q, (s ? 1 : -1) * (.75 - 1.1 * abre) * q); }
}
/* ---------------------------------------------------------------- quatro patas: garupa e peito independentes, espinha entre eles */
function a3CorpoQuatro(J, e, M, Y, dt, X, solto, anda, ph, resp, exato, vivo){
  const N = M.jeito, E = M.E, o = M.mo, I = M.idx, tp = J.tempo, H = M.W[I.raiz], F = M.W[I.peito], salto = N.lebre ? 1.9 : 1, gal = M.gal ? 1 : 0, b1 = Math.sin(ph * (gal || N.lebre ? 1 : 2)), b2 = Math.sin(ph * (gal || N.lebre ? 1 : 2) - 1.9), bal = (N.bal || 1) * anda * (gal ? 2.6 : 1) * salto;
  H.copy(M.P0[I.raiz]); F.copy(M.P0[I.peito]); H.x += Y[0] * E + o[10] * .8; F.x += o[10] * 1.1; H.y += (Y[1] + .022 * bal * b1 + .004 * resp) * E + o[12] * .6; F.y += (Y[32] + .022 * bal * b2 + .009 * resp) * E + o[12]; H.z += (Y[2] + .02 * gal * b1) * E + o[14] * .6; F.z += (Y[33] - .02 * gal * b2) * E + o[14]; if (!vivo){ F.y += M.quedaF || 0; }
  const cen = M.D.tipo === 'centauro'; for (const p of M.pernas){ const i = p.frente ? (p.s < 0 ? 12 : 18) : (p.s < 0 ? 24 : 27); if (p.frente && cen){ p.px = 0; p.py = Math.max(0, Y[p.s < 0 ? 3 : 4]) * E; p.pz = Y[5] * E; } else if (p.frente){ const q = Math.hypot(Y[i + 1], Y[i + 2]); p.px = Y[i] * E * (q > .02 ? 1 : 0); p.py = Math.max(0, Y[i + 1]) * E; p.pz = Y[i + 2] * E; } else { p.px = Y[i] * E; p.py = Math.max(0, Y[i + 1]) * E; p.pz = Y[i + 2] * E; } }
  a3BxPassos(J, e, M, dt, solto, exato);
  /* corpo não estica a perna além do osso */
  if (!solto) for (const p of M.pernas){ if (p.py > .05 * E) continue; const B = p.frente ? F : H; a3BxLocal(X.a, p.pe.x, p.pe.y, p.pe.z); const hx = M.P0[p.a].x, hz = M.P0[p.a].z - M.P0[p.frente ? I.peito : I.raiz].z, d = Math.hypot(X.a.x - hx, X.a.z - B.z - hz), mx = (p.l1 + p.l2) * .985, h = X.a.y + p.casa.y + p.alto + Math.sqrt(Math.max(.01, mx * mx - d * d)), q = B.y + M.P0[p.a].y - M.P0[p.frente ? I.peito : I.raiz].y; if (q > h) B.y -= Math.min(q - h, .4 * E); }
  X.a.copy(F).sub(H); X.b.copy(M.P0[I.peito]).sub(M.P0[I.raiz]); const pit = Math.atan2(X.b.y, X.b.z) - Math.atan2(X.a.y, X.a.z), yB = a3BxC(-M.vgiro * .07, -.3, .3), rol = Y[8] * .3 + o[2] * .8 - M.vgiro * .03;
  X.e.set(pit + .1 * gal * b1 + (vivo ? 0 : M.quedaP || 0), yB + o[4] * -.3, rol * .7); M.Q[I.raiz].setFromEuler(X.e); X.e.set(pit - .12 * gal * b1 + o[0] * .4, -yB + Y[7] * .5 + o[4] * .6, rol); M.Q[I.peito].setFromEuler(X.e);
  const ic = I.coluna, u = .5; M.W[ic].copy(H).lerp(F, u); M.W[ic].y += M.P0[ic].y - (M.P0[I.raiz].y + M.P0[I.peito].y) / 2 + .04 * E * gal * b1; M.Q[ic].copy(M.Q[I.raiz]).slerp(M.Q[I.peito], .5);
  const cir = vivo && !M.ato && M.nome === 'lobo' ? .22 * a3BxS(M.vivoT % 7, 3, 4) * (1 - a3BxS(M.vivoT % 7, 5.4, 6.2)) : 0;
  if (cen) a3BxCavaleiro(J, e, M, Y, dt, X, pit, yB, rol, anda, resp, exato, vivo); else if (I.pescocoE != null) a3BxDuasCabecas(J, e, M, Y, dt, X, pit, yB, bal, b2, resp, vivo); else {
  a3BxFilho(M, I.pescoco, -pit * .6 + Y[6] + M.olhoP * .45 + o[6] * .6 + cir * 1.5 + .05 * bal * b2, M.olhoY * .45 + Y[7] * .5 + o[8] * .5 + yB, 0); a3BxFilho(M, I.cabeca, Y[9] + M.olhoP * .3 + o[6] * .7 - cir * 1.2 - .04 * bal * b2, M.olhoY * .5 + Y[10] + o[8] * .8, Y[11] + o[18] + (vivo && !M.ato ? .12 * Math.sin(tp * .7 + M.fase) : 0));
  const fala = Y[31] + (vivo && e.dor ? .2 : 0) + (M.dor > 0 ? .7 * M.dor : 0); M.dor = Math.max(0, (M.dor || 0) - dt * 3.2); if (I.mandib != null) a3BxFilho(M, I.mandib, .72 * Math.min(1.2, fala) + .03 * (1 + resp), 0, 0); }
  X.r.copy(H).sub(X.h.copy(M.P0[I.raiz]).applyQuaternion(M.Q[I.raiz])); X.q3.copy(M.Q[0]); for (const p of M.pernas) a3BxFilho(M, p.a); a3BxPernas(M, solto);
  /* cauda e cabeças extras */
  for (let j = 1; j < 8 && I['cauda' + j] != null; j++){ const f = tp * (M.nome === 'quimera' ? 1.5 : 2.4) + M.fase - j * .6, am = M.nome === 'lepus' ? .05 : .1 + .03 * j; a3BxFilho(M, I['cauda' + j], .08 * Math.sin(f * 1.3) + (M.nome === 'lobo' ? -.25 * Y[31] * (j < 3 ? 1 : 0) : 0), am * Math.sin(f) * (1 + anda) - M.vgiro * .05 + (M.nome === 'quimera' && j > 4 ? M.olhoY * .3 : 0), 0); }
  if (I.bodeP != null){ const alv = M.gAto && M.gAto.tipo === 'chuva', q = alv ? a3BxS(M.tc, -M.prep, -.2) * (1 - a3BxS(M.tc, .8, 1.3)) : 0, tos = alv && M.tc > -.05 ? Math.max(0, Math.sin(M.tc * 15)) * .25 * q : 0, f = tp * 1.1 + M.fase * 2; a3BxFilho(M, I.bodeP, .1 * Math.sin(f) - .15 * q - pit * .4 + o[6] * .4, .22 * Math.sin(f * .6 + 1), .06 * Math.sin(f * .8)); a3BxFilho(M, I.bodeN, .12 * Math.sin(f - .7) - .45 * q + tos, .3 * Math.sin(f * .6 + .4) + M.olhoY * .3, 0); a3BxFilho(M, I.bodeC, .1 * Math.sin(f - 1.3) - .35 * q - tos + .2, .35 * Math.sin(f * .6 - .3) + M.olhoY * .4, .15 * Math.sin(f * .9)); }
}
/* ---------------------------------------------------------------- morte: cada tipo cai do seu jeito */
const A3_FIM = {esqueleto:'monte', sacerdote:'esvai', automato:'trava', ciclope:'tora', minotauro:'tora', harpia:'despenca', gorgona:'pedra', lobo:'lado', lepus:'lado', quimera:'lado', hoplita:'tomba', satiro:'tomba'};
function a3BxMorrendo(J, e, M, V, dt, X){
  const E = M.E, t = e.t, modo = A3_FIM[M.nome] || 'tomba'; let C = M.cai;
  if (!C){ const ix = e.impX || -Math.sin(M.giro), iz = e.impZ || -Math.cos(M.giro), s = Math.sin(M.giro), c = Math.cos(M.giro); C = M.cai = {modo, lx:ix * c - iz * s, lz:ix * s + iz * c, forte:!!e.impForte, monte:modo === 'monte', bateu:false}; const f = C.forte ? 1.7 : 1; M.mo[1] += C.lz * 5 * f; M.mo[3] -= C.lx * 5 * f; M.mo[7] -= C.lz * 7; M.mo[17] += 5 * f; M.quedaV = .9 * f; if (modo === 'tora' || modo === 'trava' || modo === 'pedra'){ C.lx *= .25; C.lz = Math.abs(C.lz) > .3 && modo !== 'tora' ? Math.sign(C.lz) : 1; const n = Math.hypot(C.lx, C.lz); C.lx /= n; C.lz /= n; } }
  const pes = modo === 'tora' ? .62 : modo === 'trava' ? .55 : modo === 'pedra' ? .3 : .04, k = a3BxS(t, 0, pes);
  if (modo === 'esvai'){ const q = a3BxS(t, .05, .75); V[1] -= .74 * q; V[6] += .9 * q; V[9] += .6 * q; V[13] -= .3 * q; V[19] -= .3 * q; V[16] = 1 - .4 * q; V[17] += 1.2 * q; return; }
  if (modo === 'monte'){ V[1] -= .3 * k; return; }
  if (modo === 'lado'){ const q = a3BxS(t, .02, .5); V[31] = .6; V[1] -= .3 * q; V[32] -= .34 * q; V[9] += .3 * q; }
  else { V[1] -= (modo === 'tomba' ? .2 : .42) * k; V[6] += (modo === 'tomba' ? -.25 * C.lz : .4) * k; V[9] += modo === 'trava' ? .7 * k : .35 * k; V[13] -= .1 * k; V[19] -= .1 * k; V[12] -= .1 * k; V[18] += .1 * k; V[26] += modo === 'tomba' ? .15 : -.2 * k; V[29] += modo === 'tomba' ? -.12 : -.25 * k; }
  /* tombo como pêndulo: acelera, bate, quica pouco */
  if (t > pes && dt > 0){ const h = M.alt * .55, mx = modo === 'lado' ? 1.35 : 1.45; M.quedaV += 9.8 / h * Math.sin(Math.min(1.5, M.quedaA + .12)) * 2.3 * dt; M.quedaA += M.quedaV * dt; if (M.quedaA > mx){ M.quedaA = mx; if (!C.bateu){ C.bateu = true; const A = e.b.alt, qx = C.lx * X.co + C.lz * X.si, qz = -C.lx * X.si + C.lz * X.co, L = A * .55; a3dPoeira(J, e.x + qx * L, e.z + qz * L, A > 3 ? 12 : 5, .3 + .1 * A, {tam:.5 + .14 * A, op:.75, sobe:.5, dur:1.1, cor:0x7a6a52}); if (A > 3){ a3dTremor(J, .5); a3dLascas(J, e.x + qx * L, e.z + qz * L, 7, 1); } if (typeof som === 'function') som('pesado', {intervalo:80, vol:Math.min(1, .25 + A * .16)}); } M.quedaV = -M.quedaV * .22; } }
  if (modo === 'lado'){ X.f.set(0, 0, (C.lx >= 0 ? -1 : 1)); M.grp.quaternion.multiply(X.q1.setFromAxisAngle(X.f, M.quedaA)); M.grp.position.y += Math.sin(M.quedaA) * .16 * M.alt * X.k * .6; }
  else { X.f.set(C.lz, 0, -C.lx).normalize(); M.grp.quaternion.multiply(X.q1.setFromAxisAngle(X.f, M.quedaA)); M.grp.position.y += Math.sin(M.quedaA) * .085 * M.alt * X.k; if (modo === 'despenca') M.grp.position.y = Math.max(e.y + .1, X.gy - 1.4 * t * t * 6); }
}
/* quimera: o leão sopra fogo pela boca; o bode cospe brasa para o alto. A área é a mesma do aviso no chão */
function a3BxFogo(J, e, M, dt, tz){
  const g = M.gAto, X = a3Bx; if (!g || tz < -.16 || tz > .42) return; const bode = g.tipo === 'chuva', b = bode ? M.por.bodeC : M.por.mandib; if (!(bode || g.sopra || g.tipo === 'cone' && g.forte)) return; if (g.sopra) return a3BxSopro(J, e, M, dt, g);
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0); M.fogo = (M.fogo || 0) + dt; const passo = J.leve ? .05 : .022; X.a.set(0, bode ? .1 : .05, bode ? .4 : .5); M.grp.updateMatrixWorld(true); b.localToWorld(X.a);
  const base = Math.atan2(g.fx ?? Math.sin(M.giro), g.fz ?? Math.cos(M.giro)); while (M.fogo > passo){ M.fogo -= passo; const al = M.sorte() - .5, q = M.sorte(); a3Sopro(J, X.a.x, X.a.y - .6, X.a.z, base + al * (bode ? 6 : g.ang * .8), bode ? .8 : (g.r || 6) * (1.1 + .7 * q), .9, {tam:.9, op:.95, sobe:bode ? 6 : .35, dur:bode ? .7 : .55, cor:q > .62 ? 0xffc05a : q > .25 ? 0xff6a1c : 0x8a2408}); }
}
/* esqueleto: os ossos se soltam e viram um monte */
function a3BxMonte(J, e, M, dt, X){
  const C = M.cai, n = M.ossos.length; if (!C.p){ C.p = []; C.v = []; C.w = []; C.q = []; for (let i = 0; i < n; i++){ C.p.push(M.W[i].clone()); C.q.push(M.Q[i].clone()); C.v.push(new THREE.Vector3((C.lx * (.6 + M.sorte()) + M.sorte() - .5) * 1.4, .6 + 1.6 * M.sorte(), (C.lz * (.6 + M.sorte()) + M.sorte() - .5) * 1.4)); C.w.push(new THREE.Vector3(M.sorte() - .5, M.sorte() - .5, M.sorte() - .5).multiplyScalar(8)); } }
  for (let i = 0; i < n; i++){ const p = C.p[i], v = C.v[i], at = e.t - (n - i) * .006; if (at > 0){ v.y -= 13 * dt; p.addScaledVector(v, dt); const c = .06 + .015 * (i % 4); if (p.y < c){ p.y = c; if (v.y < -1 && !C.som){ C.som = true; if (typeof som === 'function') som('bronze', {intervalo:60, vol:.6}); } v.y *= -.32; v.x *= .55; v.z *= .55; C.w[i].multiplyScalar(.45); } X.a.copy(C.w[i]); const a = X.a.length() * dt; if (a > 1e-4){ X.q1.setFromAxisAngle(X.a.normalize(), a); C.q[i].premultiply(X.q1); } } M.W[i].copy(p); M.Q[i].copy(C.q[i]); }
}
/* ---------------------------------------------------------------- pele: elemento do domínio, brasa, clarão, cinza */
function a3BichoPele(J, e, M, op, arma, bate, vivo, emG){
  const U = M.U, dom = J.dominioTema, X = a3Bx; if (M.dom !== dom){ M.dom = dom; const c = U.uBrasa.value, cl = e.chefe || e.sub ? 1.08 : 1.24; c.set(M.D.brasa).convertSRGBToLinear(); U.uTinta.value.setRGB(cl, cl, cl); if (dom){ const t = dom.tinta, f = e.chefe || e.sub ? .3 : .62; U.uTinta.value.setRGB(cl * (1 + (t[0] - 1) * f), cl * (1 + (t[1] - 1) * f), cl * (1 + (t[2] - 1) * f)); M.corD = new THREE.Color(dom.brilho).convertSRGBToLinear(); if (!e.chefe && !e.sub) c.copy(M.corD); { const q = Math.max(M.corD.r, M.corD.g, M.corD.b) || 1; U.uDom.value.set(M.corD.r / q, M.corD.g / q, M.corD.b / q, e.chefe || e.sub ? .45 : 1); } U.uBorda.value.copy(M.corD).multiplyScalar(e.elite ? .34 : .2); } const m = Math.max(c.r, c.g, c.b) || 1; c.multiplyScalar(1 / m); U.uFimCor.value.copy(c); }
  const alvo = vivo ? (e.elite ? 2.1 : 1.5) + 2.2 * arma + 1.4 * bate + (e.ruge > 0 ? 1.6 : 0) + .15 * Math.sin(J.tempo * 3 + M.fase) - (M.tonto || 0) * .6 : 0; M.brasaK += (Math.max(0, alvo) - M.brasaK) * .25; U.uBrasaK.value = M.brasaK;
  a3Furo(J); U.uOp.value = 1 - Math.min(1, (1 - op) * 1.6) * .88; const luz = e.flash * e.flash; U.uFlash.value.set(1, .82, .6, vivo ? Math.min(.6, luz * (e.chefe || e.sub ? .13 : .34) + (e.arm || 0) * (e.arm || 0) * .5) : 0);
  const F = a3BxFim(e); U.uCinza.value = vivo ? 0 : a3BxS(e.t, e.cinzaT || F * .56, e.cinzaT ? Math.max(e.cinzaT + .1, F - .04) : F * .97); if (!vivo) a3CausaPele(J, e, M, .016); if (!vivo && M.nome === 'gorgona'){ const q = a3BxS(e.t, 0, .5); U.uTinta.value.lerp(X.cinza || (X.cinza = new THREE.Color(1.5, 1.45, 1.35)), q * .1); U.uMolha.value = .6 * (1 - q); } if (M.sombra0 == null) M.sombra0 = M.m1.castShadow;
  /* v1.58: sombra só de quem importa: caído não projeta depois de assentar e, no celular, nem o comum que está longe do líder */
  M.m1.castShadow = M.sombra0 && U.uCinza.value < .5 && !(M.trapo && !vivo && M.trapo.t > .7) && !(J.movel && !e.chefe && !e.sub && Math.abs(e.x - J.h.x) + Math.abs(e.z - J.h.z) > 9);
}
function a3BxFim(e){ return e.fimT ? e.fimT : e.chefe ? 2.8 : e.sub ? 2.6 : e.b.alt > 3 ? 2.2 : e.b.alt > 2.4 ? 1.9 : 1.5; }
