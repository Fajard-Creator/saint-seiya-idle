/* =========================================================
   ASCENSÃO 3D · MUNDO (v1.50) — o cenário de fora do templo.
   Caminho de mármore sobre uma crista grega: falésia de um lado, precipício do outro, nuvens (ou mar, ou lava)
   lá embaixo e, no horizonte, montanhas com templos, aquedutos e colossos.
   · PISO, MURO, ROCHA e SOLO escaneados (CC0), com relevo e brilho, tingidos pelo domínio.
   · CÉU e HORIZONTE próprios de cada um dos 7 domínios, num desenho só.
   · VEGETAÇÃO em cartões de folhagem, instanciada, com vento, contraluz e versão leve ao longe.
   · Esculturas e formações de cada domínio (js/ascensao/mundo-obra3d.js e assets/ascensao/mundo/mundo.bin).
   Sem os arquivos (página aberta do disco, rede ruim) a Ascensão usa o cenário anterior, sem erro.
   Cores destas tabelas são de luz linear na névoa (`nevoa`) e de tinta comum (sRGB) no resto. Só apresentação.
   ========================================================= */
const A3M_DIR = 'assets/ascensao/mundo/';
/* az do sol do céu: graus para a direita da tela (−x); el: altura. A sombra vem do mesmo lado (A3D_SOL). */
const A3M_SOL = {az:24, el:7};
const A3M_DOM = {
  hiperion:{faixa:'egeu', ganho:1.12, solCeu:0xffc070, sol:0xffcf98, solF:1.12, hemi:0xb4a8ea, hemiB:0x6a4a50, hemiF:.54, contra:0xb08cff, contraF:.34, exp:.86, nevoa:0x74464a, ar:118,
    fx:[0x5d3a5c, 0xffcf96, 0xd08a72], piso:0xf0e8da, pisoE:0x8c3a34, pisoC:0xf4e3c0, bronze:0xd99a48, junta:0x4e5a2c, muro:0xe6dcc8, rocha:0xe8dccb, solo:0xc4ab84, relva:0x86a03c, folha:[1, 1, 1], pedra:0xf0e8dc, acento:0xffb648, pano:0x86102c,
    baixo:'nuvem', baixoC:[0x7a4a62, 0xffc09a], arvores:[['oliva0', 3], ['oliva1', 3], ['cipreste', 4], ['pinheiro', 3]], arbustos:[['louro', 2], ['oleandro', 3]], tufos:[8, 8, 9, 10, 11, 11], denso:1, formas:['coluna_quebrada', 'capitel', 'tambor', 'anfora']},
  cronos:{faixa:'egeu', vira:1, ganho:1.05, solCeu:0xffd890, sol:0xffdca4, solF:1.1, hemi:0x9ab2d6, hemiB:0x5a4834, hemiF:.44, contra:0xffb070, contraF:.32, exp:.90, nevoa:0x7c6440, ar:100,
    fx:[0x6a4a32, 0xffdc9c, 0xd6b076], piso:0xe8dabc, pisoE:0x5a4030, pisoC:0xf2dcae, bronze:0xd8a040, junta:0xb08a52, muro:0xe2d0aa, rocha:0xd2b48c, solo:0xd8bc8a, relva:0xb8a458, folha:[1.0, .86, .5], pedra:0xecdcb8, acento:0xffc04a, pano:0x8a5a1c,
    baixo:'nuvem', baixoC:[0x8a6236, 0xf6cf8e], arvores:[['morta', 4], ['oliva1', 2], ['cipreste', 1]], arbustos:[['louro', 1]], tufos:[9, 9, 9, 13], denso:.5, formas:['relogio', 'ampulheta', 'relogio', 'coluna_quebrada', 'ampulheta', 'tambor']},
  tifao:{faixa:'vulcao', ganho:.74, solCeu:0xff7026, sol:0xffb084, solF:1.0, hemi:0x7a6a98, hemiB:0x3a1814, hemiF:.40, contra:0xff4a20, contraF:.42, exp:.92, nevoa:0x260a08, ar:92, lava:0xff4a10,
    fx:[0x120809, 0xb8542c, 0x5e2a1e], piso:0x8e8486, pisoE:0x2a1a1e, pisoC:0xb8a094, bronze:0xd06a30, junta:0x2a1210, muro:0x726a6c, rocha:0x4c4648, solo:0x3a3436, relva:0x4a3028, folha:[.5, .22, .15], pedra:0x8a8284, acento:0xff5a18, pano:0x8c1a0c,
    baixo:'lava', baixoC:[0x1c0806, 0xff4a0c], arvores:[['morta', 1]], arbustos:[], tufos:[13], denso:.35, carvao:1, formas:['cristal0', 'basalto', 'cristal1', 'coluna_quebrada']},
  kraken:{faixa:'mar', ganho:1.0, solCeu:0xa8fff0, sol:0xfff0d6, solF:1.0, hemi:0x7accd6, hemiB:0x1a3a44, hemiF:.52, contra:0x4ac8e0, contraF:.46, exp:.94, nevoa:0x153c46, ar:104,
    fx:[0x0c2c34, 0x96e6da, 0x4f949a], piso:0xc2cec8, pisoE:0x1c4a5a, pisoC:0xd8efe4, bronze:0x5ab89a, junta:0x2e6a58, muro:0xa8b4ac, rocha:0x8c9896, solo:0x9a9e8a, relva:0x4e8a5e, folha:[.45, 1, .95], pedra:0xc4d0c8, acento:0x38e0e8, pano:0x145a74, molhado:1,
    baixo:'mar', baixoC:[0x06303a, 0x8af0e0], arvores:[['coral', 3], ['leque', 4]], arbustos:[['leque', 2]], tufos:[8, 14, 14, 8], denso:.8, formas:['navio', 'coral', 'coral', 'corrente', 'anfora', 'coluna_quebrada']},
  encelado:{faixa:'vulcao', vira:1, ganho:1.02, solCeu:0xffa040, sol:0xffc68c, solF:1.05, hemi:0x8e94b4, hemiB:0x3a2a20, hemiF:.40, contra:0xff8a40, contraF:.36, exp:.92, nevoa:0x3e2416, ar:98, lava:0xff7a18, lavaK:.55,
    fx:[0x221812, 0xf0a05c, 0xa0683c], piso:0xb2aaa2, pisoE:0x3a2a24, pisoC:0xd8b890, bronze:0xe09040, junta:0x6a4a2a, muro:0x968e88, rocha:0x706a68, solo:0x605852, relva:0x74723a, folha:[.85, .62, .3], pedra:0xaaa29a, acento:0xffa028, pano:0x6a3414,
    baixo:'lava', baixoC:[0x241208, 0xff8a1c], arvores:[['morta', 3], ['cipreste', 1]], arbustos:[['louro', 1]], tufos:[9, 13, 9], denso:.4, formas:['basalto', 'cristal0', 'basalto', 'mao', 'cristal1', 'basalto']},
  equidna:{faixa:'vulcao', ganho:1.0, solCeu:0xc8ff80, sol:0xf0ffd2, solF:.92, hemi:0xa694da, hemiB:0x2a1c3a, hemiF:.52, contra:0xa060ff, contraF:.56, exp:.94, nevoa:0x1c2a24, ar:88,
    fx:[0x1a0e2c, 0x9cd070, 0x606a68], piso:0xb6b2ba, pisoE:0x3a1c4e, pisoC:0xd8d0c0, bronze:0x9ab04a, junta:0x5a9a34, muro:0x9c96a2, rocha:0x7c7684, solo:0x5a5848, relva:0x5c8c34, folha:[.95, .62, 1.35], pedra:0xb6b0bc, acento:0x9cff4a, pano:0x4a1c66,
    baixo:'nuvem', baixoC:[0x2a1c3a, 0x8ec860], arvores:[['morta', 3], ['oliva1', 3]], arbustos:[['oleandro', 1], ['louro', 2]], tufos:[12, 12, 8, 11], denso:1, formas:['cogumelo', 'ninho', 'cogumelo', 'cogumelo', 'coluna_quebrada']},
  hecatonquiro:{faixa:'tartaro', ganho:1.0, solCeu:0xc8dcff, sol:0xeaf0ff, solF:.95, hemi:0x5e7ad4, hemiB:0x1a2038, hemiF:.52, contra:0x5a80ff, contraF:.55, exp:.94, nevoa:0x111a32, ar:104,
    fx:[0x0a1024, 0xa0b8ee, 0x46598c], piso:0xaab0ba, pisoE:0x20284a, pisoC:0xd8e0ec, bronze:0x9aa4c0, junta:0x3a4460, muro:0x8c929e, rocha:0x727781, solo:0x565a62, relva:0x5e6e6a, folha:[.55, .75, 1.05], pedra:0xaab0bc, acento:0x7ab0ff, pano:0x20306e,
    baixo:'nuvem', baixoC:[0x141c38, 0x8aa0e0], arvores:[['pinheiro', 2], ['morta', 3], ['cipreste', 1]], arbustos:[['louro', 1]], tufos:[8, 9, 13], denso:.5, formas:['mao', 'corrente', 'cristal0', 'corrente', 'mao', 'coluna_quebrada', 'cristal1']},
};
const a3mCor = (T, h) => new T.Color(h).convertSRGBToLinear();
const a3mS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- carga: imagens e peças ficam guardadas entre partidas ---------- */
let a3mCache = null;
function a3MundoSoltarCache(){ if(a3mCache) for(const n in a3mCache.img) delete a3mCache.img[n]; }
function a3MundoCarregar(J){
  if (typeof WebGL2RenderingContext !== 'function' || !(J.contexto instanceof WebGL2RenderingContext)){ J.mundo = null; return Promise.resolve(null); }
  const d = a3Dominio(J.nivel), id = d ? d.id : 'hiperion', D = A3M_DOM[id] || A3M_DOM.hiperion;
  const K = a3mCache || (a3mCache = {img:{}, pecas:null});
  /* crash iOS: ceu (2048x640) e faixa (3072x384) de dominio antigo saem do cache decodificado;
     sem a poda, atravessar dominios guardava ~10MB por dominio ate o fim da sessao */
  for (const n in K.img) if ((n.startsWith('ceu-') && !n.startsWith('ceu-' + id)) || (n.startsWith('faixa-') && !n.startsWith('faixa-' + D.faixa))) delete K.img[n];
  const pesado=(typeof DESEMPENHO==='object'&&DESEMPENHO.movel)&&typeof a3NivelGrafico==='function'&&['alta','ultra'].includes(a3NivelGrafico());
  const um = n => { const chave=n+(pesado?'@512':''); return K.img[chave] || (K.img[chave] = new Promise(ok => { const im = new Image();
    im.onload = () => { try { const teto=(n.startsWith('ceu')||n.startsWith('faixa'))?1024:512, esc=pesado?Math.min(1,teto/Math.max(im.width,im.height)):1;
        if(esc<1){ const c=document.createElement('canvas'); c.width=Math.round(im.width*esc); c.height=Math.round(im.height*esc); c.getContext('2d').drawImage(im,0,0,c.width,c.height); ok(c); return; }
        const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); ok(im); } catch (e){ ok(null); } };
    im.onerror = () => { delete K.img[chave]; ok(null); }; im.src = A3M_DIR + n + '.webp'; })); };
  const bin = K.pecas || (K.pecas = new Promise(ok => { try { const x = new XMLHttpRequest(); x.open('GET', A3M_DIR + 'mundo.bin'); x.responseType = 'arraybuffer';
    x.onload = () => { try { ok(x.response && x.response.byteLength > 1000 ? a3mAbrir(x.response) : null); } catch (e){ ok(null); } }; x.onerror = () => ok(null); x.send(); } catch (e){ ok(null); } })
    .then(r => { if (!r) K.pecas = null; return r; }));
  const nomes = ['piso-cor', 'piso-rel', 'muro-cor', 'muro-rel', 'rocha-cor', 'rocha-rel', 'solo-cor', 'solo-rel', 'emblema', 'friso', 'folhas', 'ruido', 'ceu-' + id, 'faixa-' + D.faixa];
  const tudo = Promise.all([bin, ...nomes.map(um)]).then(r => { if (r.some(x => !x)) return null;
    const img = {}; nomes.forEach((n, i) => { img[n.startsWith('ceu') ? 'ceu' : n.startsWith('faixa') ? 'faixa' : n] = r[i + 1]; }); return {id, D, img, pecas:r[0], tex:{}}; });
  return Promise.race([tudo, new Promise(ok => setTimeout(() => ok(null), 15000))]).then(M => { J.mundo = M; return M; }).catch(() => { J.mundo = null; return null; });
}
/* [u32 tamanho][json][dados]: posição u16, normal i8, cor u8 e (matéria u8 | uv u16), índice u16 */
function a3mAbrir(buf){
  const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), b = 4 + n, P = {celulas:H.celulas};
  for (const k in H.m){ const h = H.m[k], v = h.v; let o = b + h.o;
    const p = new Uint16Array(buf, o, v * 4); o += v * 8; const nor = new Int8Array(buf, o, v * 4); o += v * 4; const cor = new Uint8Array(buf, o, v * 4); o += v * 4;
    const ex = h.uv ? new Uint16Array(buf, o, v * 2) : new Uint8Array(buf, o, v * 4); o += v * 4;
    const pos = new Float32Array(v * 3); for (let i = 0; i < v; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = h.lo[c] + p[i * 4 + c] / 65535 * h.e[c];
    P[k] = {v, pos, nor, cor, uv:h.uv ? ex : null, mat:h.uv ? null : ex, idx:new Uint16Array(buf, o, h.i), lo:h.lo, hi:h.lo.map((x, c) => x + h.e[c])}; }
  return P;
}
function a3mTex(J, T, n, cor, rep = true, aniso){
  const M = J.mundo; if (M.tex[n]) return M.tex[n];
  const t = M.tex[n] = new T.Texture(M.img[n]); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; if (cor) t.encoding = T.sRGBEncoding;
  t.anisotropy = Math.min(aniso || (J.movel ? 4 : 8), J.r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
/* valores comuns a todos os materiais do mundo: ar, sol, vento e o corredor câmera–herói */
function a3mU(J, T){
  const M = J.mundo; if (M.U) return M.U; const D = M.D, a = A3M_SOL.az * Math.PI / 180, e = A3M_SOL.el * Math.PI / 180;
  J.dirSolCeu = new T.Vector3(-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  return M.U = {cAr:{value:new T.Color(D.nevoa)}, cArSol:{value:a3mCor(T, D.solCeu).multiplyScalar(.9)}, arK:{value:D.ar}, dSolC:{value:J.dirSolCeu}, uT:{value:0}, uH:{value:new T.Vector3(0, -99, 0)}, uCamP:{value:new T.Vector3()}, cContra:{value:a3mCor(T, D.solCeu)},
    tCeu:{value:a3mCeuTex(J, T)}};
}
function a3mCeuTex(J, T){ const M = J.mundo; if (M.tex.ceu) return M.tex.ceu; const t = a3mTex(J, T, 'ceu', false, false, 2); t.wrapS = T.MirroredRepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; return t; }
/* perspectiva aérea: a distância leva a cor do ar, mais quente na direção do sol */
const A3M_AR = `
  vec3 a3Ar(vec3 c, vec3 pm){ vec3 v = pm - cameraPosition; float d = length(v); float f = 1.0 - exp(-pow(max(d - 15.0, 0.0) / arK, 1.35));
    f *= 1.0 - .42 * smoothstep(-2.0, 20.0, v.y);
    float s = pow(max(dot(v / max(d, .01), dSolC), 0.0), 6.0); return mix(c, mix(cAr, cArSol, s * .42), f * .95); }`;
const A3M_AR_U = 'uniform vec3 cAr, cArSol, dSolC; uniform float arK;';
/* some só o que fica entre a câmera e o herói (pontilhado, sem ordenar transparência) */
const A3M_VAO = `
  float a3Vao(vec3 p){ vec3 d = uH - cameraPosition; float t = clamp(dot(p - cameraPosition, d) / max(dot(d, d), .01), 0.0, 1.0);
    float r = distance(p, cameraPosition + d * t); return mix(smoothstep(1.0, 2.1, r), 1.0, smoothstep(.86, 1.0, t)); }`;
const A3M_PONTO = 'float a3Pt = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));';
/* ---------- material de pedra: piso, muro, rocha+solo e peças ---------- */
function a3mMat(J, T, tipo, o = {}){
  const M = J.mundo, D = M.D, chave = tipo + (o.arte || ''); M.mat = M.mat || {}; if (M.mat[chave]) return M.mat[chave];
  const U = a3mU(J, T), piso = tipo === 'piso', rocha = tipo === 'rocha', muro = tipo === 'muro', peca = tipo === 'peca', lava = rocha && D.lava;
  const m = M.mat[chave] = new T.MeshPhongMaterial({vertexColors:!piso, color:0xffffff, specular:0xffffff, shininess:piso ? 70 : 18, side:o.dupla ? T.DoubleSide : T.FrontSide});
  const L = {};
  if (piso){ Object.assign(L, {tC:{value:a3mTex(J, T, 'piso-cor', false)}, tR:{value:a3mTex(J, T, 'piso-rel', false)}, tN:{value:a3mTex(J, T, 'ruido', false)}, cP:{value:a3mCor(T, D.piso)}, cE:{value:a3mCor(T, D.pisoE)}, cC:{value:a3mCor(T, D.pisoC)}, cB:{value:a3mCor(T, D.bronze)}, cJ:{value:a3mCor(T, D.junta)}, molha:{value:D.molhado ? 1 : 0}});
    if (o.arte) L.tA = {value:a3mTex(J, T, o.arte, false, o.arte === 'friso', 8)}; }
  if (muro) Object.assign(L, {tC:{value:a3mTex(J, T, 'muro-cor', false)}, tR:{value:a3mTex(J, T, 'muro-rel', false)}, cP:{value:a3mCor(T, D.muro)}, cJ:{value:a3mCor(T, D.junta)}, cB:{value:a3mCor(T, D.bronze)}});
  if (rocha) Object.assign(L, {tC:{value:a3mTex(J, T, 'rocha-cor', false)}, tR:{value:a3mTex(J, T, 'rocha-rel', false)}, tS:{value:a3mTex(J, T, 'solo-cor', false)}, tV:{value:a3mTex(J, T, 'solo-rel', false)}, cP:{value:a3mCor(T, D.rocha)}, cS:{value:a3mCor(T, D.solo)}, cR:{value:a3mCor(T, D.relva)}, molha:{value:D.molhado ? 1 : 0}});
  if (lava) Object.assign(L, {tN:{value:a3mTex(J, T, 'ruido', false)}, cL:{value:a3mCor(T, D.lava).multiplyScalar(3.2 * (D.lavaK || 1))}});
  if (peca){ const H = J.pedraHD, tx = im => { const t = new T.Texture(im); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
    if (H && !H.tex) H.tex = {cor:tx(H.cor), relevo:tx(H.relevo)};
    Object.assign(L, {tC:{value:H ? H.tex.cor : a3mTex(J, T, 'rocha-cor', false)}, tR:{value:H ? H.tex.relevo : a3mTex(J, T, 'rocha-rel', false)}, cAc:{value:a3mCor(T, D.acento)}}); }
  m.userData.U = L;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, L);
    sh.vertexShader = `varying vec3 vPm; varying vec3 vNm; ${piso || muro ? 'varying vec2 vUm;' : ''} ${piso && o.arte ? 'attribute vec2 aArte; varying vec2 vArte;' : ''} ${rocha ? 'attribute vec2 aMix; varying vec2 vMix;' : ''} ${peca || muro ? 'attribute vec3 aMat; varying vec3 vMat;' : ''}
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 a3M = modelMatrix;
      #ifdef USE_INSTANCING
        a3M = modelMatrix * instanceMatrix;
      #endif
      vPm = (a3M * vec4(transformed, 1.0)).xyz; vNm = normalize(mat3(a3M) * objectNormal);
      ${piso || muro ? 'vUm = uv;' : ''} ${o.degrau ? 'vUm.y += a3M[3].z * .97; vUm.x += fract(a3M[3].z * 3.71);' : ''} ${piso && o.arte ? 'vArte = aArte;' : ''} ${rocha ? 'vMix = aMix;' : ''} ${peca || muro ? 'vMat = aMat;' : ''}`);
    let f = sh.fragmentShader.replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = a3Ar(gl_FragColor.rgb, vPm);\n#include <tonemapping_fragment>');
    let cab = `${A3M_AR_U} uniform sampler2D tC, tR; uniform vec3 cP; varying vec3 vPm; varying vec3 vNm; float a3Liso, a3Emi; ${A3M_AR}\n`, cor = '', nor = '';
    if (!piso && !rocha){ cab += `uniform vec3 uH; ${A3M_VAO}\n`; cor += `{ ${A3M_PONTO} if (a3Vao(vPm) < a3Pt) discard; }\n`; }
    if (piso){
      /* lajes de 4 m por imagem; a mancha larga e a tinta por laje quebram a repetição */
      cab += `uniform sampler2D tN, tCeu; uniform vec3 cE, cC, cB, cJ; uniform float molha; varying vec2 vUm; ${o.arte ? 'uniform sampler2D tA; varying vec2 vArte;' : ''} vec3 a3Rel; float a3Bronze;\n`;
      cor += `vec2 u = vUm * .215; a3Rel = texture2D(tR, u).xyz; vec3 pc = texture2D(tC, u).rgb; pc *= pc; vec3 mn = texture2D(tN, vPm.xz * .021).rgb; float mancha = mn.r * .6 + mn.g * .4;
        float junta = 1.0 - smoothstep(.16, .52, a3Rel.b); vec3 c = pc * cP * .92 * (.52 + .66 * mancha); a3Bronze = 0.0;
        ${o.arte ? `vec3 e = texture2D(tA, vArte).rgb; ${o.arte === 'emblema' ? 'e *= step(abs(vArte.x - .5), .5) * step(abs(vArte.y - .5), .5);' : 'e *= step(vArte.y, 1.0) * step(0.0, vArte.y);'}
        float gasto = .80 + .20 * smoothstep(.30, .62, mn.b); e *= gasto * (1.0 - junta * .7); float vv = .55 + pc.g * .95; c = mix(c, cE * vv, e.r * .93); c = mix(c, cC * vv, e.b * .86); a3Bronze = e.g; c = mix(c, cB * (.55 + .5 * mancha), a3Bronze * .92);` : ''}
        float mus = smoothstep(.46, .72, mn.g + junta * .16 - .06); c = mix(c, cJ * (.45 + pc.g), junta * (.12 + .62 * mus)); c *= 1.0 - junta * .22; c = mix(c, c * mix(vec3(1.0), cJ * 2.4, .5), mus * .26);
        float poca = molha * smoothstep(.44, .66, mancha); c *= 1.0 - poca * .38; diffuseColor.rgb = c; a3Liso = clamp(a3Rel.b * (.62 + .5 * mancha) + poca * .5 + a3Bronze * .4, 0.0, 1.3) * (1.0 - junta); a3Emi = 0.0;`;
      nor = `{ vec3 t = vec3(a3Rel.xy * 2.0 - 1.0, 0.0); vec3 up = normalize(vNm); vec3 eixo = vec3(1.0, 0.0, 0.0); vec3 b = normalize(cross(eixo, up)); vec3 w = normalize(up + eixo * t.x * .95 + b * t.y * .95); normal = normalize((viewMatrix * vec4(w, 0.0)).xyz); }`;
    } else if (muro){
      cab += 'uniform vec3 cJ, cB; varying vec2 vUm; varying vec3 vMat; vec3 a3Rel;\n';
      cor += `vec2 u = vUm * .40; a3Rel = texture2D(tR, u).xyz; vec3 pc = texture2D(tC, u).rgb; pc *= pc; float g = texture2D(tC, vUm * .061 + .3).g; float liso = 1.0 - vMat.x;
        vec3 c = mix(pc * pc * 1.5 + pc * .42, vec3(.32 + .25 * g), liso * .55) * cP * 1.72 * (.58 + .80 * g); c = mix(c, c * mix(vec3(1.0), cJ * 2.2, .6), smoothstep(.55, .95, vNm.y) * .35 * vMat.x); c = mix(c, cB * (.5 + .7 * g), vMat.y); diffuseColor.rgb = c * vColor; a3Liso = mix(a3Rel.b * .25, .9, vMat.y); a3Emi = 0.0;`;
      nor = '{ vec3 n0 = normalize(vNm); vec3 dp1 = dFdx(vPm), dp2 = dFdy(vPm); vec2 d1 = dFdx(vUm), d2 = dFdy(vUm); vec3 q2 = cross(dp2, n0), q1 = cross(n0, dp1); vec3 tg = q2 * d1.x + q1 * d2.x, bt = q2 * d1.y + q1 * d2.y; float k = inversesqrt(max(max(dot(tg, tg), dot(bt, bt)), 1e-12)); vec2 t = (a3Rel.xy * 2.0 - 1.0) * (1.0 - .8 * vMat.y) * mix(.45, 1.15, vMat.x); vec3 w = normalize(n0 + (tg * t.x + bt * t.y) * k); normal = normalize((viewMatrix * vec4(w, 0.0)).xyz); }';
    } else if (rocha){
      cab += `uniform sampler2D tS, tV; uniform vec3 cS, cR; uniform float molha; varying vec2 vMix; vec3 a3Nw; vec2 a3Eixo(int e, vec3 p){ return e == 0 ? p.zy : e == 1 ? p.xz : p.xy; } vec3 a3Tg(int e, vec2 t){ return e == 0 ? vec3(0.0, t.y, t.x) : e == 1 ? vec3(t.x, 0.0, t.y) : vec3(t.x, t.y, 0.0); } ${lava ? 'uniform sampler2D tN; uniform vec3 cL; uniform float uT; vec3 a3Lava;' : ''}\n`;
      cor += `vec3 n0 = normalize(vNm), an = abs(normalize(n0 * .55 + normalize(cross(dFdx(vPm), dFdy(vPm))))); vec3 pp = vPm * .092, dx = dFdx(pp), dy = dFdy(pp);
        /* dois eixos dominantes em vez de três: a rocha não estica em nenhuma direção */
        int e1 = an.x > an.y ? (an.x > an.z ? 0 : 2) : (an.y > an.z ? 1 : 2), e3 = an.x <= an.y ? (an.x <= an.z ? 0 : 2) : (an.y <= an.z ? 1 : 2), e2 = 3 - e1 - e3; if (e1 == e3){ e1 = 2; e2 = 0; }
        vec2 lado = vec2(e1 == 0 ? an.x : e1 == 1 ? an.y : an.z, e2 == 0 ? an.x : e2 == 1 ? an.y : an.z); lado = sqrt(clamp((lado - .5773) / .4227, 0.0, 1.0)) + vec2(1e-3, 0.0); lado /= lado.x + lado.y;
        vec2 ux = a3Eixo(e1, pp), uz = a3Eixo(e2, pp) + .37, gx1 = a3Eixo(e1, dx), gy1 = a3Eixo(e1, dy), gx2 = a3Eixo(e2, dx), gy2 = a3Eixo(e2, dy);
        vec3 rx = texture2DGradEXT(tR, ux, gx1, gy1).xyz, rz = texture2DGradEXT(tR, uz, gx2, gy2).xyz; vec3 rc = texture2DGradEXT(tC, ux, gx1, gy1).rgb * lado.x + texture2DGradEXT(tC, uz, gx2, gy2).rgb * lado.y; rc *= rc; vec3 rr = rx * lado.x + rz * lado.y;
        vec2 ut = vPm.xz * .165; vec3 sr = texture2D(tV, ut).xyz; vec3 sc = texture2D(tS, ut).rgb; sc *= sc; float sl = dot(sc, vec3(.35, .5, .15));
        float topo = smoothstep(.46, .70, n0.y + (rr.z - .5) * .36 + (sr.z - .5) * .12); float verde = clamp(vMix.x * 1.5 * (.25 + sr.z), 0.0, 1.0);
        float faixa = .86 + .26 * sin(vPm.y * 1.35 + 2.2 * sin(vPm.x * .11) + 1.7 * sin(vPm.z * .083)); vec3 cr = rc * cP * 2.0 * faixa; cr = mix(cr, cr * cR * 2.6, clamp(vMix.x * .75 - rr.z * .30, 0.0, .55)); vec3 cs = mix(cS, cR, verde) * (.30 + sl * 2.5);
        diffuseColor.rgb = mix(cr, cs, topo) * vColor; a3Liso = (1.0 - topo) * (.10 + rr.z * .22) + molha * .55 * (1.0 - .6 * topo); a3Emi = 0.0;
        vec2 px = (rx.xy * 2.0 - 1.0), pz = (rz.xy * 2.0 - 1.0), pt = (sr.xy * 2.0 - 1.0); 
        a3Nw = normalize(n0 + (a3Tg(e1, px) * lado.x + a3Tg(e2, pz) * lado.y) * 1.15 * (1.0 - topo) + vec3(pt.x, 0.0, -pt.y) * 1.0 * topo);
        ${lava ? `{ float r = texture2D(tN, vPm.xz * .052 + .1 * rr.xy).b, r2 = texture2D(tN, vPm.zy * .043).b; float q = mix(r2, r, clamp(topo + .25, 0.0, 1.0)); float v = smoothstep(.905, .985, q) * vMix.y; a3Lava = cL * v * (.75 + .25 * sin(uT * 1.3 + vPm.x + vPm.z * .7)) + cL * .10 * smoothstep(.72, .94, q) * vMix.y; diffuseColor.rgb *= 1.0 - .8 * smoothstep(.80, .93, q) * vMix.y; }` : ''}`;
      nor = 'normal = normalize((viewMatrix * vec4(a3Nw, 0.0)).xyz);';
      if (lava) f = f.replace('gl_FragColor.rgb = a3Ar(', 'gl_FragColor.rgb += a3Lava; gl_FragColor.rgb = a3Ar(');
    } else {
      cab += 'uniform vec3 cAc; varying vec3 vMat; vec3 a3Nw;\n';
      cor += `vec3 n0 = normalize(vNm); vec3 b = abs(n0); b = b * b * b; b /= b.x + b.y + b.z; vec2 ux = vPm.zy * .42, uy = vPm.xz * .42, uz = vPm.xy * .42;
        vec3 pc = texture2D(tC, ux).rgb * b.x + texture2D(tC, uy).rgb * b.y + texture2D(tC, uz).rgb * b.z; pc *= pc; vec3 tx = texture2D(tR, ux).xyz * 2.0 - 1.0, tz = texture2D(tR, uz).xyz * 2.0 - 1.0;
        diffuseColor.rgb = vColor * mix(vec3(1.0), pc * 2.15, vMat.x * .85); a3Nw = normalize(n0 + (vec3(0.0, tx.y, tx.x) * b.x + vec3(tz.x, tz.y, 0.0) * b.z) * .75 * vMat.x); a3Liso = .16 * vMat.x + vMat.y; a3Emi = vMat.z;`;
      nor = 'normal = normalize((viewMatrix * vec4(a3Nw, 0.0)).xyz);';
      f = f.replace('gl_FragColor.rgb = a3Ar(', 'gl_FragColor.rgb += vColor * a3Emi * 2.6; gl_FragColor.rgb = a3Ar(');
    }
    f = f.replace('#include <map_fragment>', cor).replace('#include <color_fragment>', '').replace('#include <normal_fragment_maps>', nor)
      .replace('#include <specularmap_fragment>', `float specularStrength = a3Liso * ${piso ? '.42' : '.30'};`);
    if (piso) f = f.replace('gl_FragColor.rgb = a3Ar(', `{ vec3 v = normalize(vPm - cameraPosition); vec3 nw = normalize((vec4(normal, 0.0) * viewMatrix).xyz); vec3 r = reflect(v, normalize(mix(normalize(vNm), nw, .35))); float fr = .035 + .60 * pow(1.0 - clamp(dot(-v, normalize(vNm)), 0.0, 1.0), 4.0);
      vec3 ceu = texture2D(tCeu, vec2(.5 - atan(r.x, r.z) / 3.14159265, (degrees(asin(clamp(r.y, -1.0, 1.0))) + 5.0) / 56.25), 4.5).rgb; ceu *= ceu; gl_FragColor.rgb += ceu * mix(vec3(1.0), cB * 1.6, a3Bronze) * (fr + a3Bronze * .30) * a3Liso * .85; }
      gl_FragColor.rgb = a3Ar(`);
    sh.fragmentShader = cab + f;
  };
  m.customProgramCacheKey = () => 'a3m|' + chave + (o.degrau ? 'd' : '') + (lava ? 'L' : '') + (piso ? '' : D.molhado || '');
  m.fog = false; return m;
}
/* ---------- folhagem ---------- */
function a3mMatFolha(J, T, tufo){
  const M = J.mundo, D = M.D, k = tufo ? 'tufo' : 'folha'; M.mat = M.mat || {}; if (M.mat[k]) return M.mat[k];
  const U = a3mU(J, T), tx = a3mTex(J, T, 'folhas', false, false, 2);
  const L = {tF:{value:tx}, cV:{value:a3mCor(T, D.relva)}, brasa:{value:D.carvao ? 1 : 0}, cAc:{value:a3mCor(T, D.acento)}};
  const m = M.mat[k] = new T.MeshLambertMaterial({color:0xffffff, side:T.DoubleSide}); m.fog = false;
  const vento = `
      vec4 a3O = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec4 a3P = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
      float a3F = uT * 1.5 + a3O.x * .31 + a3O.z * .23; vec2 a3S = vec2(sin(a3F) + .45 * sin(a3F * 2.7 + a3P.y * 1.9 + a3P.x), cos(a3F * .83) * .7 + .4 * sin(a3F * 3.1 + a3P.z * 2.1)) * aCor.y * ${tufo ? '.075' : '.055'};`;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, L);
    sh.vertexShader = `attribute vec4 aCor; attribute vec4 iCor; ${tufo ? 'attribute vec4 iCel;' : ''} uniform float uT; uniform vec3 dSolC; varying vec4 vFo; varying vec3 vTi; varying vec2 vUf; varying vec3 vPm; varying float vTr;
` + sh.vertexShader.replace('#include <project_vertex>', `${vento}
      a3P.xz += a3S; vPm = a3P.xyz; vec4 mvPosition = viewMatrix * a3P; gl_Position = projectionMatrix * mvPosition;
      vFo = vec4(aCor.x, aCor.z, iCor.w, aCor.y); vTi = iCor.rgb; vUf = ${tufo ? 'mix(iCel.xy, iCel.zw, uv)' : 'uv'};
      vec3 a3V = normalize(vPm - cameraPosition); vTr = pow(max(dot(a3V, dSolC), 0.0), 3.0);`)
      .replace('#include <worldpos_vertex>', '#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n vec4 worldPosition = a3P;\n #endif');
    sh.fragmentShader = `${A3M_AR_U} uniform sampler2D tF; uniform vec3 cContra, uH, cAc; uniform float brasa, uT; varying vec4 vFo; varying vec3 vTi; varying vec2 vUf; varying vec3 vPm; varying float vTr; ${A3M_AR} ${A3M_VAO}
` + sh.fragmentShader.replace(/gl_FrontFacing/g, 'true').replace('#include <map_fragment>', `vec4 fo = texture2D(tF, vUf); { vec2 q = fwidth(vUf) * 1024.0; float nivel = max(0.0, log2(max(q.x, q.y))); if (fo.a * (1.0 + nivel * .30) * a3Fol(vFo.y) < .46) discard; ${A3M_PONTO} if (a3Vao(vPm) < a3Pt) discard; }
        fo.rgb *= fo.rgb; float eF = step(.5, vFo.y); diffuseColor.rgb = fo.rgb * mix(vec3(1.35), vTi, max(eF, brasa)) * vFo.x * vFo.x * 1.55;`)
      .replace('void main() {', 'float a3Fol(float k){ return k < .5 ? 9.0 : 1.0; }\nvoid main() {')
      .replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', `gl_FragColor.rgb += fo.rgb * vTi * cContra * vTr * eF * vFo.x * .42;
        if (brasa > .5 && vFo.y < .5){ float b = smoothstep(.52, .20, fo.g * 2.2) * smoothstep(3.2, .0, vPm.y - vFo.z); gl_FragColor.rgb += cAc * b * b * (2.0 + .7 * sin(uT * 2.0 + vPm.y * 4.0)); }
        gl_FragColor.rgb = a3Ar(gl_FragColor.rgb, vPm);\n#include <tonemapping_fragment>`);
    /* o r128 não manda `cameraPosition` para o material Lambert: vai por conta própria */
    for (const k of ['vertexShader', 'fragmentShader']) sh[k] = 'uniform vec3 uCamP;\n' + sh[k].replace(/cameraPosition/g, 'uCamP');
  };
  m.customProgramCacheKey = () => 'a3m|' + k;
  if (!tufo){   /* sombra recortada das folhas no caminho */
    const s = M.mat.sombra = new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking, map:tx, alphaTest:.45, side:T.DoubleSide}); s.customProgramCacheKey = () => 'a3m|sombra'; }
  return m;
}
/* ---------- céu, horizonte e o que há lá embaixo ---------- */
function a3mCeu(J, T){
  const M = J.mundo, D = M.D, U = a3mU(J, T), A = a3Ambiente(J), hx = h => new T.Color(h);
  const fx = D.fx.map(c => a3mCor(T, c)), fa = a3mTex(J, T, 'faixa', false, false, 2); fa.wrapS = T.MirroredRepeatWrapping; fa.wrapT = T.ClampToEdgeWrapping;
  const mat = new T.ShaderMaterial({side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{...U, tFx:{value:fa}, vira:{value:D.vira ? -1 : 1}, ganho:{value:D.ganho}, f0:{value:fx[0]}, f1:{value:fx[1]}, f2:{value:fx[2]}, raio:{value:0}, calor:{value:0},
      cTopo:{value:hx(A ? A.topo : 0x4a4680)}, cHor:{value:hx(A ? A.hor : 0xd0886a)}, cBaixo:{value:hx(A ? A.baixo : 0x4a3a56)}, cSol:{value:hx(D.solCeu)}},
    vertexShader:'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * .99999; }',
    fragmentShader:`uniform sampler2D tCeu, tFx; uniform vec3 cTopo, cHor, cBaixo, cSol, dSolC, f0, f1, f2, cAr, cArSol; uniform float vira, ganho, uT, raio, calor; varying vec3 vP;
      void main(){ vec3 d = normalize(vP); float el = degrees(asin(clamp(d.y, -1.0, 1.0))), az = atan(d.x, d.z) / 3.14159265;
        float v = (el + 5.0) / 56.25; vec3 c = texture2D(tCeu, vec2(.5 - az + uT * .00022, min(v, .995))).rgb; c *= c; c = mix(c, c * .35 + cTopo * cTopo * .55, smoothstep(.80, 1.45, v));
        float s = max(dot(d, dSolC), 0.0); vec3 cs = cSol * cSol; c = c * ganho + cs * (pow(s, 7.0) * .16 + pow(s, 60.0) * .55 + pow(s, 1600.0) * 6.0);
        c += (cHor * cHor) * calor * smoothstep(38.0, 0.0, el); c += vec3(.55, .68, 1.0) * raio * (.25 + c * 3.0);
        vec4 f = texture2D(tFx, vec2(.5 - az * vira, (el + 4.0) / 22.5));
        vec3 r = mix(f0, f1, f.r * f.r); float k = 1.0 - exp(-(f.g * 2.4 + .05)); r = mix(r, mix(f2, cs * .8, pow(s, 8.0) * .4), k); r = mix(r, mix(cAr, cArSol, pow(s, 5.0) * .55), smoothstep(4.5, -1.5, el) * .75); r += cs * pow(s, 14.0) * .16;
        c = mix(c, r, f.a * step(el, 18.4)); c = mix(c, mix(cAr, cArSol, pow(s, 5.0) * .55), smoothstep(-1.0, -4.5, el));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
  const ceu = J.ceu = new T.Mesh(new T.SphereGeometry(175, 32, 20), mat); ceu.renderOrder = 900; ceu.frustumCulled = false; ceu.name = 'Céu do mundo'; J.cena.add(ceu);
  J.mapaCeu = {textura:a3mCeuTex(J, T), sol:J.dirSolCeu, cor:a3mCor(T, D.solCeu), ganho:D.ganho,
    /* direção (mundo) → uv: u = .5 − atan(x,z)/π (espelhado atrás), v = (elevação em graus + 5) / 56,25; cor = rgb² · ganho */
    glsl:'vec2 ceuUv(vec3 d){ return vec2(.5 - atan(d.x, d.z) / 3.14159265, (degrees(asin(clamp(d.y, -1.0, 1.0))) + 5.0) / 56.25); }'};
  /* o fundo: mar de nuvens, mar, ou crosta de lava, até o horizonte */
  const cB = D.baixoC.map(c => a3mCor(T, c));
  const fundo = new T.ShaderMaterial({fog:false, defines:{[D.baixo.toUpperCase()]:1}, uniforms:{...U, tN:{value:a3mTex(J, T, 'ruido', false)}, b0:{value:cB[0]}, b1:{value:cB[1]}},
    vertexShader:'varying vec3 vPm; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vPm = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader:`uniform sampler2D tN, tCeu; uniform vec3 b0, b1; uniform float uT; ${A3M_AR_U} varying vec3 vPm; ${A3M_AR}
      void main(){ vec3 v = normalize(vPm - cameraPosition), c;
        #ifdef NUVEM
          vec3 a = texture2D(tN, vPm.xz * .0125 + uT * vec2(.0016, .0009)).rgb, b = texture2D(tN, vPm.xz * .0041 - uT * vec2(.0007, .0012)).rgb; float n = a.r * .55 + b.g * .65 - .12;
          vec3 a2 = texture2D(tN, vPm.xz * .0125 + uT * vec2(.0016, .0009) + dSolC.xz * .030).rgb; float luz = clamp(.45 + (a.r - a2.r) * 3.2 + (n - .45) * .9, 0.0, 1.0); c = mix(b0, b1, luz);
        #endif
        #ifdef MAR
          vec2 p = vPm.xz * .045; vec3 a = texture2D(tN, p + uT * vec2(.010, .006)).rgb, b = texture2D(tN, p * 2.7 - uT * vec2(.013, .017)).rgb; vec3 n = normalize(vec3((a.r - .5) * .9 + (b.g - .5) * .6, 1.0, (a.g - .5) * .9 + (b.r - .5) * .6));
          vec3 r = reflect(v, n); r.y = abs(r.y); vec3 ce = texture2D(tCeu, vec2(.5 - atan(r.x, r.z) / 3.14159265, (degrees(asin(clamp(r.y, 0.0, 1.0))) + 5.0) / 56.25), 2.0).rgb; float fr = .06 + .8 * pow(1.0 - max(dot(-v, n), 0.0), 4.0);
          c = mix(b0 * (.7 + a.b * .6), ce * ce, fr) + b1 * smoothstep(.80, .97, a.b * .55 + b.b * .5) * .5 + cArSol * pow(max(dot(r, dSolC), 0.0), 60.0) * 1.6;
        #endif
        #ifdef LAVA
          vec3 a = texture2D(tN, vPm.xz * .017 + uT * vec2(.0011, .0006)).rgb, b = texture2D(tN, vPm.xz * .047 - uT * .0009).rgb; float q = a.b * .72 + b.b * .34; float f = smoothstep(.70, .99, q); c = b0 * (.4 + b.r) + b1 * (f * f * 3.4 + smoothstep(.5, .9, a.r) * .16);
        #endif
        gl_FragColor = vec4(a3Ar(c, vPm), 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
  const g = new T.PlaneGeometry(420, 420); g.rotateX(-Math.PI / 2); const m = M.fundo = new T.Mesh(g, fundo); m.frustumCulled = false; m.renderOrder = 899; m.name = 'Fundo do mundo'; J.cena.add(m);
}
