/* =========================================================
   ARENA 3D (v1.50) — o lugar da batalha por turnos: um terreiro de mármore no alto de uma crista, com o céu, a rocha, as
   esculturas e a vegetação do mundo da Ascensão (js/ascensao/mundo3d.js e mundo-obra3d.js), arrumados por região.
   +z é o fundo da cena; +x fica à esquerda da tela (lado dos heróis). Tudo entra em poucas malhas.
   ========================================================= */
const ARENA3D = {
  raio:9.4,
  /* uma receita por região da História e por atividade. colunas:[quantas, chance de quebrada] */
  receitas:{
    muralhas:{dom:'hiperion', colunas:[8, .3], muro:.5, guardas:['leao', 'hoplita'], piras:2, estandartes:2, templo:1, arvores:[['oliva0', 4], ['cipreste', 6]], densa:1},
    bosque:{dom:'equidna', colunas:[4, .9], guardas:['cavalo', 'deus'], pedras:['hoplita_s', 'cavalo_s', 'hoplita_s', 'deus_s'], arvores:[['cipreste', 5], ['oliva1', 6], ['morta', 4]], densa:1.5},
    labirinto:{dom:'cronos', colunas:[6, .5], muro:3.4, guardas:['hoplita', 'cavalo'], piras:4, arvores:[['cipreste', 4], ['oliva1', 3]], densa:.8},
    agora:{dom:'hiperion', colunas:[13, .6], guardas:['deus', 'hoplita'], piras:2, estandartes:2, templo:1, arvores:[['oliva1', 5], ['cipreste', 4]], densa:.9},
    pantano:{dom:'kraken', colunas:[7, .85], guardas:['deus', 'cavalo'], pedras:['navio_s'], arvores:[['oliva1', 6], ['morta', 4]], densa:1.5},
    escadarias:{dom:'hecatonquiro', colunas:[10, .3], muro:.5, guardas:['deus', 'hoplita'], piras:4, estandartes:2, templo:1, arvores:[['cipreste', 6], ['pinheiro', 3]], densa:.8},
    asfodelos:{dom:'hecatonquiro', colunas:[5, .9], guardas:['cavalo', 'deus'], pedras:['hoplita_s', 'mao_s', 'deus_s'], arvores:[['morta', 7], ['cipreste', 3]], densa:1.7},
    estige:{dom:'kraken', colunas:[6, .7], guardas:['deus', 'hoplita'], pedras:['navio_s', 'corrente_s', 'mao_s'], piras:4, arvores:[['morta', 6]], densa:.8},
    tartaro:{dom:'encelado', colunas:[8, .55], muro:2.6, guardas:['leao', 'hoplita'], pedras:['basalto_s', 'basalto_s', 'corrente_s', 'mao_s'], piras:4, arvores:[['morta', 5]], densa:.3},
    tempestade:{dom:'tifao', colunas:[8, .6], guardas:['deus', 'leao'], pedras:['basalto_s', 'basalto_s'], piras:4, estandartes:2, arvores:[['morta', 5]], densa:.3},
    /* v1.64: um lugar próprio por atividade; `marco` vem de marcos3d.js e `ilha` solta o terreiro no vazio */
    m_equipe:{dom:'hiperion', marco:'anfiteatro', colunas:[0, 0], guardas:[], piras:2, estandartes:2, arvores:[], densa:.3},
    m_forja:{dom:'encelado', marco:'forja', colunas:[0, 0], guardas:[], pedras:['corrente_s', 'corrente_s'], piras:4, arvores:[], densa:.1},
    m_torre:{dom:'hecatonquiro', marco:'torre', ilha:1, colunas:[0, 0], guardas:[], piras:4, arvores:[], densa:0},
    m_defesa:{dom:'hiperion', marco:'muralha', colunas:[0, 0], guardas:['hoplita', 'leao'], estandartes:0, piras:2, arvores:[['cipreste', 5]], densa:.7},
    m_ruinas:{dom:'cronos', marco:'ruina', colunas:[7, .9], guardas:[], pedras:['deus_s', 'cavalo_s'], piras:2, arvores:[['oliva1', 3], ['morta', 3]], densa:.8},
    m_fendas:{dom:'equidna', marco:'portal', ilha:1, colunas:[6, .95], guardas:[], piras:0, arvores:[['morta', 4]], densa:.8},
    m_infinito:{dom:'tifao', marco:'aros', ilha:1, colunas:[8, .4], guardas:[], piras:2, arvores:[], densa:.15},
    m_guardioes:{dom:'hecatonquiro', marco:'casa', colunas:[0, 0], guardas:['leao', 'leao'], piras:4, estandartes:0, arvores:[['cipreste', 6]], densa:.6},
    m_ascensao:{dom:'kraken', marco:'cristais', colunas:[8, .5], guardas:[], piras:0, arvores:[['cipreste', 3]], densa:.9, cor:0x6fe0ff},
    reliquias:{dom:'cronos', colunas:[11, .7], guardas:['deus', 'leao'], pedras:['ampulheta_s', 'relogio_s'], piras:2, templo:1, arvores:[['oliva1', 3], ['cipreste', 3]], densa:.7},
  },
  /* cor de cada lugar no passe final (js/ascensao/cinema3d.js): sombra fria, luz quente, contraste de verdade */
  cor:{
    hiperion:{sombra:[.80, .88, 1.18], luz:[1.07, 1.0, .88], sat:1.02, contraste:1.24, brilho:1.05},
    cronos:{sombra:[.84, .90, 1.14], luz:[1.05, 1.01, .92], sat:.76, contraste:1.22, brilho:.95},
    equidna:{sombra:[.86, .88, 1.16], luz:[1.05, 1.0, .98], sat:.74, contraste:1.22, brilho:1.0},
    kraken:{sombra:[.80, .94, 1.14], luz:[1.0, 1.02, 1.0], sat:.86, contraste:1.16, brilho:1.0},
    hecatonquiro:{sombra:[.84, .90, 1.18], luz:[1.04, 1.02, 1.04], sat:.92, contraste:1.20, brilho:1.05},
    encelado:{sombra:[.92, .88, 1.02], luz:[1.10, .98, .84], sat:.98, contraste:1.20, brilho:1.1},
    tifao:{sombra:[.90, .90, 1.10], luz:[1.08, 1.0, .90], sat:.70, contraste:1.20, brilho:1.1},
  },
  historia:[['muralhas', 'bosque', 'labirinto'], ['agora', 'pantano', 'escadarias'], ['asfodelos', 'estige', 'tartaro']],
  modo:{equipe:'m_equipe', forja:'m_forja', torre:'m_torre', defesa:'m_defesa', ruinas:'m_ruinas', fendas:'m_fendas', infinito:'m_infinito', guardioes:'m_guardioes', ascensao:'m_ascensao'},
};
const arena3dNivel = dom => { const L = typeof A3_DOMINIOS === 'object' ? A3_DOMINIOS : [], d = L.find(x => x.id === dom); return d ? d.inicio : 1; };
function arena3dReceita(o){
  const modo = o.fundo && String(o.fundo).startsWith('atividades/') ? o.fundo.slice(11) : null; if (modo) return ARENA3D.modo[modo] || 'agora';
  const cap = Math.max(1, o.chapter || (typeof S === 'object' && S.chapter) || 1), fase = o.stage || (typeof S === 'object' && S.stage) || 1; return ARENA3D.historia[(cap - 1) % 3][typeof regiaoFase === 'function' ? regiaoFase(fase) : 0];
}
/* monta a arena em J (que já tem J.mundo); devolve {atualizar, luzes, dispor} */
async function arena3dMontar(J, T, nome, livre, folga = () => null){
  const Q = ARENA3D.receitas[nome] || ARENA3D.receitas.agora, M = J.mundo, D = M.D, U = a3mU(J, T), sem = [...nome].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) & 1023, Z = a3dRuido(sem), al = () => Z.aleat(), RP = ARENA3D.raio, leve = J.leve;
  livre = livre || (() => false);   /* (ângulo, raio) que precisa ficar vazio por causa da câmera */
  { const id = J.nivel > 12 && typeof a3TemaDominio === 'function' ? a3TemaDominio(J.nivel) : null; for (const k in ARENA3D.cor) CINE.cor['arena-' + k] = ARENA3D.cor[k];
    J.dominioTema = ARENA3D.cor[Q.dom] ? {id:'arena-' + Q.dom} : id || null; }
  a3mCeu(J, T); { const c = J.ceu.material.uniforms; c.ganho.value *= .82; c.f0.value.multiplyScalar(.45); c.f1.value.multiplyScalar(.72); U.cAr.value.multiplyScalar(.72); U.arK.value = D.ar * 1.5; } J.ceu.position.set(0, 0, 0); M.fundo.position.set(0, -13, 0);
  /* ---------- terreiro ---------- */
  const seg = 72, g = new T.CircleGeometry(RP + .02, seg); g.rotateX(-Math.PI / 2); { const P = g.attributes.position, u = [], a = [], E = 12.4; for (let i = 0; i < P.count; i++){ u.push(P.getX(i), P.getZ(i)); a.push(.5 + P.getX(i) / E, .5 + P.getZ(i) / E); } g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('aArte', new T.Float32BufferAttribute(a, 2)); }
  const piso = a3mPiso(J, T, g, 'emblema'); piso.name = 'Terreiro'; piso.material.userData.U.cP.value.multiplyScalar(.62); piso.material.userData.U.cC.value.multiplyScalar(.7); piso.material.specular.setScalar(.3);
  const F = a3mFaixa(), volta = r => Array.from({length:seg + 1}, (_, i) => { const a = i / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return {x:s * r, y:0, z:c * r, ox:s, oz:c, s:a * r}; });
  a3mVarre(F, volta(RP), [[0, .0, 1.1, .4], [.10, .0, 1.1, .4], [.10, -.24, .8, .5], [.62, -.24, 1.05, .5], [.62, -.48, .75, .6], [1.2, -.48, 1, .6], [1.2, -1.7, .35, .8]]);
  /* muro de fundo: guarda baixa (1) ou paredão com arco (mais de 2 m) */
  const mz = Q.muro || 0, rm = RP + 1.9; if (mz){ const n = 26, de = -1.9, ate = 1.9; for (let i = 0; i < n; i++){ const a = de + (ate - de) * (i + .5) / n, L = rm * (ate - de) / n + .05; if (livre(a, rm) || mz > 2 && Math.abs(a - .12) < .19) continue; const cai = mz > 2 ? (al() < .2 ? .55 : 1) : (al() < .12 ? .4 : 1), h = mz * cai * (mz > 2 ? .92 + .16 * al() : 1); a3mBloco(F, Math.sin(a) * rm, -.6, Math.cos(a) * rm, L, h + .6, mz > 2 ? .9 : .5, a, .95); if (cai === 1) a3mBloco(F, Math.sin(a) * rm, h, Math.cos(a) * rm, L, .16, mz > 2 ? 1.15 : .7, a, 1.12, 0); }
    if (mz > 2) a3mArco(F, Math.sin(.12) * rm, -.3, Math.cos(.12) * rm, .12, 3.1, 2.6, 1.3); }
  const lote = (k, n, x, y, z, ry, e, o = {}) => { if (!M.pecas[n]) return; const L = M.lotes || (M.lotes = {}); (L[k] || (L[k] = [])).push({nome:n, x, y, z, ry, e, ...o}); };
  const pol = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
  /* ---------- a crista: morro à esquerda e atrás, precipício à direita ---------- */
  const aneis = [RP + .9, RP + 1.5, RP + 2.3, RP + 3.3, RP + 4.6, RP + 6.4, RP + 8.8, 21.5, 26, 32, 40, 52, 70], nA = leve ? 48 : 76, nR = aneis.length;
  const altura = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), d = Math.max(0, r - RP - .9), morro = Math.pow(Math.max(0, Math.cos((a - 1.15) * .72)), 2.2), vao = Math.pow(Math.max(0, Math.cos((a + 1.05) * .62)), 1.6), frente = Math.pow(Math.max(0, -Math.cos(a)), 2);
    let h = -.62 - .05 * Math.min(d, 4) + (Z.fbm(x * .23 + 4, z * .23) - .5) * .9 * a3mS(.6, 4, d);
    h += morro * (1 - frente) * (3.2 * a3mS(3, 9, d) + 13 * a3mS(8, 34, d)) * (.6 + .8 * Z.crista(x * .045 + 3, z * .045)); h -= (vao * 15 + frente * 7) * a3mS(3.2, 17, d); h += (Z.fbm(x * .1, z * .1 + 9) - .5) * 3 * a3mS(4, 16, d); if (Q.ilha) h = -.62 - .3 * d - 34 * a3mS(1.6, 7, d) - (Z.fbm(x * .23, z * .23) - .5) * 2 * a3mS(.8, 4, d); else if (Q.marco && z > RP) h = Math.min(h, -.4 + 6 * a3mS(20, 40, d)); return h; };
  { const nv = (nA + 1) * nR, pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), mix = new Float32Array(nv * 2), idx = [];
    for (let j = 0; j < nR; j++) for (let i = 0; i <= nA; i++){ const a = i % nA / nA * Math.PI * 2, r = aneis[j] * (j > 3 ? 1 + (Z.fbm(Math.sin(a) * 3 + j, Math.cos(a) * 3) - .5) * .12 : 1), x = Math.sin(a) * r, z = Math.cos(a) * r, o = j * (nA + 1) + i, y = altura(x, z); pos.set([x, y, z], o * 3);
        const t = Z.fbm(x * .07 + 8, z * .07), ao = (j < 2 ? .5 + .2 * j : 1) * (.72 + .5 * t); col.set([ao * 1.03, ao, ao * .97], o * 3); mix[o * 2] = lim01((Z.fbm(x * .1 + 40, z * .1) - (D.denso > .8 ? .2 : .34)) * 2.4) * Math.min(1, .3 + D.denso * .8) * (.5 + .5 * a3mS(0, 2, r - RP - 1)); mix[o * 2 + 1] = D.lava ? a3mS(1.5, 6, r - RP) : 0;
        if (j && i){ const p = o, q = o - 1, s = o - nA - 1, t2 = s - 1; idx.push(p, q, s, q, t2, s); } }
    const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals(); const N = tg.attributes.normal; if (N.getY(5) < 0){ for (let i = 0; i < idx.length; i += 3){ const q = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = q; } tg.setIndex(idx); tg.computeVertexNormals(); }
    for (let j = 0; j < nR; j++) for (let c = 0; c < 3; c++){ const A = tg.attributes.normal.array, a = j * (nA + 1) * 3 + c, b = a + nA * 3, m = (A[a] + A[b]) / 2; A[a] = A[b] = m; }
    tg.setAttribute('color', new T.BufferAttribute(col, 3)); tg.setAttribute('aMix', new T.BufferAttribute(mix, 2)); const m = new T.Mesh(tg, a3mMat(J, T, 'rocha')); m.name = 'Crista'; m.receiveShadow = !leve; J.cena.add(m); }
  function lim01(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  await folga();
  /* ---------- obras ---------- */
  const [nc, qb] = Q.colunas; for (let i = 0; i < nc; i++){ const a = -1.95 + 3.9 * (i + .5) / nc + (al() - .5) * .06, r = RP + .62 + (i % 2) * .0; if (livre(a, r)) continue; const [x, z] = pol(a, r), q = al() < qb; lote('peca|0', 'pedestal', x, -.62, z, a, 1.12, {ey:.8}); lote('peca|0', q ? 'coluna_quebrada' : 'coluna', x, .1, z, al() * 6, 1.06); if (q && al() < .7){ const [tx, tz] = pol(a + .12, r + 1.7); lote('peca|0', 'tambor', tx, altura(tx, tz) + .2, tz, al() * 6, 1.1, {rx:1.3}); } }
  Q.guardas.forEach((n, i) => { const a = i ? -.62 : .74, r = RP + 2.5, [x, z] = pol(a, r); a3mBloco(F, x, -1.6, z, 2.3, 3.0, 2.3, a, .95); a3mBloco(F, x, 1.4, z, 2.6, .2, 2.6, a, 1.12, 0); lote('peca|1', n, x, 1.58, z, a + Math.PI + (i ? -.3 : .3), n === 'leao' ? 2.1 : n === 'cavalo' ? 1.7 : 1.55); });
  (Q.pedras || []).forEach((n, i) => { const a = [1.35, -1.25, .28, -.16, 1.7][i % 5] + (al() - .5) * .1, r = RP + 5 + al() * 4, [x, z] = pol(a, r), grande = /mao|navio|basalto|corrente|relogio/.test(n); lote('peca|1', n, x, altura(x, z) - (grande ? .5 : .15), z, a + Math.PI + (al() - .5), grande ? 1.5 : 1.25, {rx:(al() - .5) * .2, rz:(al() - .5) * .25}); });
  for (let i = 0; i < (Q.estandartes || 0); i++){ const a = -1.05 + 2.1 * (i + .5) / Q.estandartes, [x, z] = pol(a, RP + 1.25); if (!livre(a, RP + 1.2)) lote('peca|0', 'estandarte', x, -.5, z, a + Math.PI, 1.15, {brilho:.05, cor:[.5, .4, .38]}); }
  const fogo = []; for (let i = 0; i < (Q.piras || 0); i++){ const a = [.98, -.98, 1.75, -1.75][i], [x, z] = pol(a, RP - .15); if (livre(a, RP)) continue; lote('peca|0', 'pira', x, 0, z, al() * 6, 1); fogo.push([x, 1.5, z, 1]); }
  const marco = Q.marco && typeof MARCOS3D === 'object' && MARCOS3D.tem(Q.marco) ? MARCOS3D.montar(J, T, Q.marco, {RP, al, D, cor:Q.cor}) : null;
  if (Q.templo){ const a = 1.02, [x, z] = pol(a, 33), y = altura(x, z) + .6; lote('peca|1', 'templo_s', x, y, z, a + Math.PI * .5 - .5, 1.25); }
  for (let i = 0; i < 3; i++){ const a = -.25 - i * .42, r = 34 + i * 9, [x, z] = pol(a, r); if (i === 1) a3mPinaculos(J); if (M.pecas.pina0) lote('rocha|1', 'pina' + i % 3, x, -26, z, i * 2, 5.5 + i, {ey:1.55 + .25 * al(), cor:[1, 1, 1], mix:[.7, D.lava ? .8 : 0]}); }
  for (let i = 0; i < (leve ? 22 : 40); i++){ const a = al() * 6.283, g2 = al() < .22, r = RP + (g2 ? 4 + al() * 8 : 1.7 + al() * al() * 7), [x, z] = pol(a, r), e = g2 ? 1.5 + al() * 2.2 : .35 + al() * .9; if (livre(a, r) && g2 || Q.ilha && g2 || Q.marco && Math.cos(a) > .4 && g2) continue; lote('rocha|0', 'pedra' + Math.floor(al() * (g2 ? 5 : 3)), x, altura(x, z) - e * .12, z, al() * 6.3, e, {rx:(al() - .5) * .5, rz:(al() - .5) * .5, cor:[1, 1, 1].map(() => .82 + al() * .3), mix:[g2 ? .7 : .3, D.lava ? .4 : 0]}); }
  if (!Q.ilha && !Q.marco) for (let i = 0; i < 3; i++){ const a = .55 + i * .55, [x, z] = pol(a, 24 + i * 3); lote('rocha|1', 'falesia' + i + '_s', x, altura(x, z) - 1.2, z, a + Math.PI, 1.25, {cor:[1, 1, 1], mix:[.8, D.lava ? .7 : 0]}); }
  const muro = a3mMalha(J, T, F, a3mMat(J, T, 'muro'), 'Degraus e muros'); muro.receiveShadow = !leve; J.cena.add(muro);
  await folga(); a3mFecharLotes(J, T); M.trechos.forEach(t => { t.o.visible = !t.lv; const longe = / [a-z]+\|1/.test(t.o.name); if (t.caster){ t.caster.visible = !longe; if (longe) t.caster.castShadow = false; } });
  { const some = M.trechos.filter(t => t.lv || t.caster && !t.caster.visible); some.forEach(t => { if (t.lv){ J.cena.remove(t.o); if (!t.caster || !t.caster.visible) t.o.geometry.dispose(); } if (t.caster && !t.caster.visible) J.cena.remove(t.caster); }); }
  await folga();
  /* ---------- vegetação ---------- */
  const veg = {}, por = (k, x, z, e, cel, cor) => (veg[k] || (veg[k] = [])).push({x, y:altura(x, z) - .08, z, e, ry:al() * 6.3, cel, cor}), C = M.pecas.celulas, nomes = Object.keys(C);
  const tinta = k => { const v = 1 + (al() - .5) * 2 * k, h = (al() - .5) * k; return [D.folha[0] * v * (1 + h), D.folha[1] * v, D.folha[2] * v * (1 - h)]; };
  for (const [k, n] of Q.arvores) for (let i = 0; i < Math.ceil(n * (leve ? .6 : 1)); i++){ let a = 0, r = 0, x = 0, z = 0, ok = false; for (let q = 0; q < 12 && !ok; q++){ a = (al() - .5) * 4.4 + .1; r = RP + 4 + al() * 13; [x, z] = pol(a, r); ok = !livre(a, r) && altura(x, z) > -4.5; } if (ok) por(M.pecas[k + '_1'] && r > RP + 8.5 ? k + '|1' : k, x, z, (k === 'cipreste' ? .7 : .85) + al() * .4, null, k === 'morta' && D.carvao ? [.2, .16, .15] : tinta(.14)); }
  for (let i = 0; i < Math.round(14 * D.denso * Q.densa); i++){ const a = (al() - .5) * 5, r = RP + 2.4 + al() * 6, [x, z] = pol(a, r); if (!livre(a, r) && altura(x, z) > -5) por(D.arbustos && D.arbustos.length ? (al() < .5 ? 'louro' : 'oleandro') : 'louro', x, z, .7 + al() * .5, null, tinta(.14)); }
  for (let i = 0; i < Math.round((leve ? 90 : 210) * Q.densa); i++){ const a = al() * 6.283, r = RP + 1.35 + al() * al() * 8, [x, z] = pol(a, r); if (altura(x, z) < -5) continue; const c = nomes[D.tufos[Math.floor(al() * D.tufos.length)]]; if (!C[c]) continue; por('tufo', x, z, (c === 'samambaia' ? .75 : .55) * (.75 + al() * .7), c, /gazania|asfodelo/.test(c) ? [1, 1, 1] : tinta(.2)); }
  const O = new T.Object3D(); for (const k in veg){ const tufo = k === 'tufo', [kb, lg] = k.split('|'), P = M.pecas[tufo ? 'tufo' : M.pecas[kb + '_0'] ? kb + (leve || lg ? '_1' : '_0') : kb]; if (!P || !P.uv) continue; const L = veg[k], n = L.length, gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(P.pos, 3)); const no = new Float32Array(P.v * 3); for (let i = 0; i < P.v; i++) for (let c = 0; c < 3; c++) no[i * 3 + c] = P.nor[i * 4 + c] / 127;
    gg.setAttribute('normal', new T.BufferAttribute(no, 3)); gg.setAttribute('uv', new T.BufferAttribute(P.uv, 2, true)); gg.setAttribute('aCor', new T.BufferAttribute(P.cor, 4, true)); gg.setIndex(new T.BufferAttribute(P.idx, 1)); const ic = new Float32Array(n * 4), ce = tufo ? new Float32Array(n * 4) : null, m = new T.InstancedMesh(gg, a3mMatFolha(J, T, tufo), n);
    L.forEach((t, i) => { const as = t.cel ? C[t.cel][4] || 1 : 1; O.position.set(t.x, t.y, t.z); O.rotation.set(0, t.ry, 0); O.scale.set(t.e * as, t.e, t.e * as); O.updateMatrix(); m.setMatrixAt(i, O.matrix); ic.set([...t.cor, t.y], i * 4); if (ce) ce.set(C[t.cel].slice(0, 4), i * 4); }); gg.setAttribute('iCor', new T.InstancedBufferAttribute(ic, 4)); if (ce) gg.setAttribute('iCel', new T.InstancedBufferAttribute(ce, 4)); m.frustumCulled = false; m.name = 'Flora ' + k; J.cena.add(m); }
  /* ---------- fogo das piras: um desenho só ---------- */
  let chama = null; if (fogo.length){ const b = new T.PlaneGeometry(1, 1.7); b.translate(0, .6, 0); const gi = new T.InstancedBufferGeometry(); gi.index = b.index; gi.attributes.position = b.attributes.position; gi.attributes.uv = b.attributes.uv; gi.setAttribute('aO', new T.InstancedBufferAttribute(new Float32Array(fogo.flat()), 4)); gi.instanceCount = fogo.length; const ac = a3mCor(T, D.acento), mx = Math.max(ac.r, ac.g, ac.b);
    chama = new T.Mesh(gi, new T.ShaderMaterial({transparent:true, depthWrite:false, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor, uniforms:{uT:U.uT, c:{value:new T.Vector3(ac.r / mx, ac.g / mx, ac.b / mx)}, tN:{value:a3mTex(J, T, 'ruido', false)}},
      vertexShader:'attribute vec4 aO; varying vec2 u; varying float s; void main(){ u = uv; s = aO.x * 3.1 + aO.z; vec4 m = viewMatrix * vec4(aO.xyz, 1.0); m.xy += position.xy * aO.w * vec2(1.15, 1.0); gl_Position = projectionMatrix * m; }',
      fragmentShader:`uniform sampler2D tN; uniform float uT; uniform vec3 c; varying vec2 u; varying float s; void main(){ vec2 p = u; float n = texture2D(tN, vec2(p.x * .5 + s, p.y * .42 - uT * .62)).r * .6 + texture2D(tN, vec2(p.x * .9 - s, p.y * .8 - uT * 1.1)).g * .4; p.x += (n - .5) * .55 * p.y; float l = .30 * (1.0 - p.y) * smoothstep(-.05, .22, p.y) + .02, f = smoothstep(l, l * .15, abs(p.x - .5)) * smoothstep(1.0, .35, p.y + (n - .5) * .7); float q = f * f;
        vec3 k = mix(c * vec3(1.0, .42, .16), c + vec3(.12), q) * (.5 + 3.1 * q); gl_FragColor = vec4(k * f, f * .35); #include <tonemapping_fragment>
        #include <encodings_fragment>
        }`.replace('; #include', ';\n #include')})); chama.frustumCulled = false; chama.renderOrder = 5; J.cena.add(chama); }
  /* ---------- luz e ar ---------- */
  a3MundoLuz(J, T); J.sol.intensity *= 2.0; J.hemi.intensity *= 1.0; J.contra.intensity *= 1.1; J.hemi.color.lerp(new T.Color(0xa9b8ea), .35); J.exposicao0 = J.r.toneMappingExposure; J.r.toneMappingExposure = .9;
  const L0 = {sol:J.sol.intensity, hemi:J.hemi.intensity, contra:J.contra.intensity, corContra:J.contra.color.clone()}; let t = 0;
  return {receita:Q, nome, luz:L0, altura,
    atualizar(dt, cam){ t += dt; if (marco) marco(t); U.uT.value = t; U.uCamP.value.copy(cam.position); U.uH.value.set(cam.position.x, -60, cam.position.z); J.ceu.position.copy(cam.position); },
    sol(x, z){ J.sol.position.set(x - 6.6, 9.6, z - 7.6); J.sol.target.position.set(x, 0, z); J.contra.position.set(x + 5, 6, z + 11); J.contra.target.position.set(x, 1, z); },
    dispor(){ for (const k in M.tex) M.tex[k].dispose(); for (const k in M.mat) M.mat[k].dispose(); J.mundo = null; }};
}
