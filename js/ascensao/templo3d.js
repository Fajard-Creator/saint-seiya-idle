/* =========================================================
   TEMPLO DA QUIMERA 3D (v0.23) — a luta contra o chefe acontece DENTRO de um templo grego (desenho original):
   - pódio em três degraus (crepidoma) com alicerce que desce para o abismo;
   - FACHADA: quatro colunas, arquitrave, friso e frontão com medalhão; a porta é o pórtico de pedra que já existe.
     Ela aparece na subida e some quando o herói entra (a câmera fica atrás dele e a fachada taparia a luta);
   - duas COLUNATAS dóricas (6 colunas por lado) logo fora do piso de luta, com arquitrave, tríglifos e cornija;
   - naves laterais com piso de mármore e PAREDES DE CANTARIA (fiadas desencontradas), com um friso de meandro;
   - parede do FUNDO com nicho: altar em degraus, dois braseiros de bronze e um disco de bronze com anéis de runas
     acesos (cor de brasa: é o templo da Quimera);
   - TETO de vigas cruzadas: naves cobertas e nave central aberta em caixotões — o céu e o titã aparecem entre as
     vigas, e fachos de luz descem pelos vãos com poeira dourada flutuando;
   - MOSAICO no centro do piso (meandro, anel de letras gregas e estrela de 16 raios), desenhado em canvas;
   - a porta é SELADA por uma cortina de runas (no lugar do cilindro de luz das outras arenas).
   Perto do templo, a sombra do sol cobre o templo inteiro: vigas, colunas e paredes projetam sombra no piso.
   Pedra numa malha só, teto em outra, fachada numa terceira (é a que some). Valores visuais, não de jogo.
   ========================================================= */
const A3D_TEMPLO = {colX:11.7, nCol:6, parede:15.2, fundo:2.6, alt:12.4, nicho:3.2, corPedra:0xd8ccb2, corFriso:0xa89a80, corEscura:0x7e7466,
  argamassa:0x6a5f50, runas:0xffa04a, runasFuria:0xff3a1e, furia:[0, 0, .55, 1], fachos:.12, poeira:180, mosaico:7.2,
  eco:2.3, ecoFora:.65};   /* v0.23.1: acústica (SOM.ambiente) — dentro do templo os golpes ecoam na pedra; na escadaria, ar livre */
/* v1.30: cada guardião tem o seu templo (mesma planta e mesmas malhas): pedra, runas, brilho do nicho, poeira, fachos,
   tom do mosaico e objetos junto às paredes, que entram na malha única da pedra */
const A3D_TEMPLO_VAR = {
  ciclope:{corPedra:0xb9ab95, corFriso:0x8a7a64, corEscura:0x5c5248, runas:0xffa030, poeiraCor:0xff9a50, poeira:240, fachos:.08, mosaicoCor:0xc8b090,
    halo:[[0, 'rgba(255,140,50,.95)'], [.45, 'rgba(230,80,20,.32)'], [1, 'rgba(90,20,5,0)']], extras:'bigornas'},      /* forja: basalto e brasa */
  gorgona:{corPedra:0xcfcabd, corFriso:0x9a9384, corEscura:0x6c675e, runas:0xe0c070, poeiraCor:0xe6ddc8, poeira:140, fachos:.1, mosaicoCor:0xd8d4c8,
    halo:[[0, 'rgba(235,215,160,.85)'], [.45, 'rgba(180,150,90,.25)'], [1, 'rgba(60,50,30,0)']], extras:'estatuas'},   /* pedra cinza, guerreiros petrificados */
  hidra:{corPedra:0xbfae8c, corFriso:0x8c7c5e, corEscura:0x5a5040, runas:0xd8c850, poeiraCor:0xd8d090, poeira:260, fachos:.07, mosaicoCor:0xbcb08a,
    halo:[[0, 'rgba(225,205,90,.85)'], [.45, 'rgba(160,130,40,.26)'], [1, 'rgba(50,40,10,0)']], extras:'ruinas'},      /* Lerna: ocre úmido, ar pesado */
  automato:{corPedra:0xe4d6b4, corFriso:0x9c7c4e, corEscura:0x7a6648, runas:0xffd070, poeiraCor:0xffe0a0, poeira:200, fachos:.16, mosaicoCor:0xffe6b8,
    halo:[[0, 'rgba(255,215,120,.95)'], [.45, 'rgba(230,160,60,.3)'], [1, 'rgba(110,60,10,0)']], extras:'pedestais'},   /* Talos: mármore claro e bronze */
  quimera:{corPedra:0xc9a486, corFriso:0x8e5f44, corEscura:0x5e3c2c, runas:0xff6a2a, poeiraCor:0xff8a4a, poeira:220, fachos:.09, mosaicoCor:0xd0a080,
    halo:[[0, 'rgba(255,120,50,.95)'], [.45, 'rgba(200,60,25,.32)'], [1, 'rgba(80,15,5,0)']], extras:'quimera'}   /* v1.39: Lícia: pedra ocre avermelhada, runas de fogo */
};
/* v1.39: o mosaico do chão e o emblema do altar escrevem o nome do guardião do templo (antes era ΧΙΜΑΙΡΑ em todos) */
const A3D_TEMPLO_NOME = {quimera:'ΧΙΜΑΙΡΑ', ciclope:'ΚΥΚΛΩΨ', gorgona:'ΓΟΡΓΩ', hidra:'ΥΔΡΑ', automato:'ΤΑΛΩΣ'};
function a3dTemploTema(J){
  const tipo = typeof a3Guardiao === 'function' && J && J.nivel ? (a3Guardiao(J.nivel) || {}).tipo : null;
  return Object.assign({}, A3D_TEMPLO, A3D_TEMPLO_VAR[tipo] || {}, {tipo});
}
/* Peças compartilhadas, montadas uma vez no carregamento e fundidas por acabamento. */
function a3dForja(P, peca, lista, g, x, y, z, l, k){
  const base = g.caixa, ferro = g.metal || lista;
  peca(lista, base, x, y + .30*k, z, P.corEscura, {sx:1.24*k, sy:.60*k, sz:.94*k});
  peca(ferro, base, x, y + .65*k, z, 0x655449, {sx:1.32*k, sy:.13*k, sz:1.01*k});
  peca(ferro, g.bigorna || base, x, y + .70*k, z, 0x73665d, {sx:k, sy:k, sz:k});
  peca(ferro, base, x, y + 1.38*k, z, 0xb6a18a, {sx:1.38*k, sy:.07*k, sz:.64*k});
  peca(ferro, g.ponta || g.cil, x - l*.98*k, y + 1.23*k, z, 0x98816d,
    {sx:.20*k, sy:.78*k, sz:.26*k, rz:l*Math.PI/2});
}
function a3dSentinela(P, peca, lista, g, x, y, z, l, k, bronze, guarda){
  /* A ponta da lança e a borda do escudo rompem a simetria da fileira. */
  const alvo = bronze && g.metal || lista, claro = bronze ? 0xbb854d : P.corPedra,
    meio = bronze ? 0x8a5931 : P.corFriso, sombra = bronze ? 0x49635a : P.corEscura;
  const talhar = (geo, dx, dy, dz, sx, sy, sz, cor, rz=0, rx=0) =>
    peca(alvo, geo, x + l*dx*k, y + dy*k, z + dz*k, cor, {sx:sx*k,sy:sy*k,sz:sz*k,rz:l*rz,rx});
  const haste = g.haste || g.cil, disco = g.disco || g.cil;
  peca(lista, g.caixa, x, y + .33*k, z, P.corFriso, {sx:1.34*k, sy:.66*k, sz:1.12*k});
  peca(lista, g.caixa, x, y + .705*k, z, P.corPedra, {sx:1.46*k, sy:.09*k, sz:1.21*k});
  for (const b of [-1,1]){
    talhar(haste,b*.23,1.22,b*.1,.145,1,.165,meio,b*.15);
    talhar(g.caixa,b*.30,.82,b*.1-.085,.27,.14,.43,claro);
    talhar(haste,b*.40,2.19,-.08,.115,.52,.13,claro,b*.32);
  }
  talhar(g.couraca || g.equino,0,1.78,0,.40,1.1,.38,meio,Math.PI);
  talhar(g.couraca || g.equino,0,2.22,0,.52,1.45,.39,claro);
  talhar(haste,0,2.65,0,.16,.32,.16,meio);
  talhar(haste,0,2.86,-.045,.235,.43,.26,claro);
  talhar(g.caixa,0,2.88,-.282,.34,.07,.045,sombra);
  talhar(g.caixa,0,3.15,0,.095,.18,.57,meio,.08);
  const h = guarda ? 2.41 : 2.11;
  talhar(disco,-.41,h,-.35,.57,.15,.57,meio,0,Math.PI/2);
  talhar(disco,-.41,h,-.435,.49,.08,.49,claro,0,Math.PI/2);
  talhar(haste,-.41,h,-.498,.14,.1,.14,meio,0,Math.PI/2);
  const ang = guarda ? -.22 : -.08;
  talhar(haste,.59,2.19,-.17,.04,2.92,.04,meio,ang);
  talhar(g.ponta || haste,.59-1.6*Math.sin(ang),2.19+1.6*Math.cos(ang),-.17,.10,.34,.10,claro,ang);
}
function a3dTemploExtras(P, peca, lista, g, y, z0, z1, zc){
  if (!P.extras) return;
  for (const l of [-1, 1]) for (let i = 0; i < 4; i++){
    const z = z0 + 4 + i * (z1 - z0 - 7) / 3; if (Math.abs(z - zc) < 2.5) continue;   /* os braseiros do meio ficam livres */
    const x = l * (13.3 + .5 * ((i + (l > 0 ? 1 : 0)) % 2)), c = new THREE.Color(P.corEscura);
    if (P.extras === 'bigornas') a3dForja(P, peca, lista, g, x, y, z, l, .9);
    else if (P.extras === 'estatuas') a3dSentinela(P, peca, lista, g, x, y, z, l, .92, false, (i + l + 1) % 3 === 0);
    else if (P.extras === 'ruinas'){ peca(lista, g.fuste, x, y + .9, z, P.corPedra, {sy:1.8, rz:l * .08}); peca(lista, g.fuste, x - l * .9, y + .55, z + 1, P.corPedra, {sy:2.2, rx:Math.PI / 2, ry:.6 * l}); }
    else if (P.extras === 'pedestais'){ peca(lista, g.caixa, x, y + .6, z, P.corFriso, {sx:1, sy:1.2, sz:1}); peca(lista, g.equino, x, y + 1.4, z, P.corFriso, {sx:1.1, sy:1, sz:1.1}); }
    else if (P.extras === 'quimera'){ peca(lista, g.caixa, x, y + .5, z, P.corFriso, {sx:1, sy:1, sz:1}); peca(lista, g.cil, x, y + 1.6, z, c, {sx:.22, sy:1.2, sz:.22}); peca(lista, g.equino, x, y + 2.3, z, P.corFriso, {sx:1.2, sy:1, sz:1.2}); }   /* v1.39: trípodes de fogo */
  }
  a3dTemploFundo(P, peca, lista, g, y, z1);
}
/* v1.39: dois objetos do tema ao lado do nicho, na parede do fundo — é para lá que a câmera olha na luta */
const A3D_TEMPLO_FUNDO = {x:5.4, recuo:1.5};
function a3dTemploFundo(P, peca, lista, g, y, z1){
  const z = z1 + P.fundo + .45 - A3D_TEMPLO_FUNDO.recuo, cE = new THREE.Color(P.corEscura);
  for (const l of [-1, 1]){ const x = l * A3D_TEMPLO_FUNDO.x;
    if (P.extras === 'bigornas'){   /* bigorna de forja com o martelo encostado: a cabeça fica na ponta do cabo, de través */
      a3dForja(P, peca, lista, g, x, y, z, l, 1.47);
      peca(lista, g.cil, x + l * .5, y + 2.9, z - .3, cE, {sx:.12, sy:1.8, sz:.12, rz:-l * .55}); peca(lista, g.caixa, x + l * 1.07, y + 3.84, z - .3, cE, {sx:.85, sy:.48, sz:.5, rz:-l * .55}); }
    else if (P.extras === 'estatuas') a3dSentinela(P, peca, lista, g, x, y, z, l, 1.36, false, l > 0);
    else if (P.extras === 'ruinas'){   /* coluna partida e tambor caído, úmidos */
      peca(lista, g.fuste, x, y + 1.6, z, P.corPedra, {sy:3.2, rz:l * .1}); peca(lista, g.fuste, x - l * 1.3, y + .5, z - 1.2, P.corPedra, {sy:2.4, rx:Math.PI / 2, ry:.5 * l}); peca(lista, g.caixa, x + l * .6, y + .25, z - .9, cE, {sx:.9, sy:.5, sz:.7, ry:.4}); }
    else if (P.extras === 'pedestais') a3dSentinela(P, peca, lista, g, x, y, z, l, 1.4, true, true);
    else if (P.extras === 'quimera'){   /* estela da Quimera: cabeça de leão saliente (rosto claro, olhos em brasa) numa juba de mechas, chifres de cabra e cauda de serpente */
      const yh = y + 2.95, zf = z - .35;
      peca(lista, g.caixa, x, y + .9, z, P.corFriso, {sx:1.5, sy:1.8, sz:1.2}); peca(lista, g.caixa, x, y + 1.89, z, P.corPedra, {sx:1.7, sy:.18, sz:1.35});   /* pedestal e cornija */
      peca(lista, g.cil, x, yh, z + .05, P.corFriso, {sx:.95, sy:.3, sz:.95, rx:Math.PI / 2});   /* fundo da juba */
      for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; peca(lista, g.caixa, x + Math.cos(a) * .98, yh + Math.sin(a) * .98, z - .1, P.corFriso, {sx:.34, sy:.6, sz:.42, rz:a - Math.PI / 2}); }   /* mechas: o contorno recortado não deixa virar mó */
      peca(lista, g.caixa, x, yh + .02, zf - .1, P.corPedra, {sx:.82, sy:.92, sz:.5});   /* rosto claro, à frente da juba */
      peca(lista, g.caixa, x, yh + .2, zf - .4, P.corFriso, {sx:.86, sy:.14, sz:.2});   /* sobrancelha */
      for (const b of [-1, 1]) peca(lista, g.caixa, x + b * .2, yh + .08, zf - .38, P.runas, {sx:.15, sy:.09, sz:.06});   /* olhos em brasa */
      peca(lista, g.caixa, x, yh - .2, zf - .45, P.corPedra, {sx:.48, sy:.42, sz:.42});   /* focinho */
      peca(lista, g.caixa, x, yh - .07, zf - .68, cE, {sx:.22, sy:.13, sz:.08});   /* nariz */
      peca(lista, g.caixa, x, yh - .36, zf - .69, cE, {sx:.36, sy:.07, sz:.06});   /* boca */
      for (const b of [-1, 1]){ peca(lista, g.cil, x + b * .42, yh + .88, z - .45, cE, {sx:.1, sy:.75, sz:.1, rz:-b * .45}); peca(lista, g.cil, x + b * .78, yh + 1.32, z - .3, cE, {sx:.07, sy:.45, sz:.07, rz:-b * 1.1}); }   /* chifres de cabra, curvos para fora */
      const cobra = [[.85, .08], [1.08, .55], [1.12, 1.02], [.95, 1.48], [.92, 1.9], [1.1, 2.25]];   /* cauda de serpente do lado de fora: afina e serpenteia */
      for (let k = 0; k < cobra.length - 1; k++){ const [a0, b0] = cobra[k], [a1, b1] = cobra[k + 1], dx = l * (a1 - a0), dy = b1 - b0, r = .17 - k * .022;
        peca(lista, g.cil, x + l * (a0 + a1) / 2, y + (b0 + b1) / 2, z - .2, cE, {sx:r, sy:Math.hypot(dx, dy) + .06, sz:r, rz:Math.atan2(-dx, dy)}); }
      peca(lista, g.caixa, x + l * 1.14, y + 2.36, z - .36, cE, {sx:.2, sy:.16, sz:.36, rx:.25}); }   /* cabeça da serpente, virada para a sala */
  }
}
/* ---------- v0.25: PEDRA FOTOGRÁFICA (HD) ----------
   Textura "Marble Rock 02" do Poly Haven (CC0, domínio público; 2 m × 2 m reais): mármore bege gasto, com veios e lascas.
   Vai por PROJEÇÃO TRIPLANAR no espaço do mundo (sem UV): blocos, colunas, vigas e fachada recebem a mesma pedra na
   escala certa, com RELEVO (mapa de normais, mistura "whiteout") e luz por pixel (Phong). O tom de cada bloco (cor por
   vértice, pé escurecido) continua: a foto entra como detalhe, dividida pela própria média (linear).
   Sem as imagens (página aberta do disco sem permissão, rede lenta), fica a pedra lisa de antes. Valores visuais. */
const A3D_PEDRA_HD = {cor:'assets/ascensao/pedra-cor.webp', relevo:'assets/ascensao/pedra-relevo.webp', metros:2.2, forca:.9, relevoK:1.15,
  media:[.566, .453, .330], brilho:14, espera:6000};
function a3dPedraHDCarregar(J){
  const P = A3D_PEDRA_HD;
  const um = url => new Promise(ok => { const im = new Image();
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); ok(im); } catch (e){ ok(null); } };   /* imagem "suja" (file://) não pode virar textura */
    im.onerror = () => ok(null); im.src = url; });
  const tudo = Promise.all([um(P.cor), um(P.relevo)]).then(([cor, relevo]) => { J.pedraHD = cor && relevo ? {cor, relevo} : null; });
  return Promise.race([tudo, new Promise(ok => setTimeout(ok, P.espera))]);
}
const A3D_ACABAMENTOS = {
  ciclope:{metros:1.55, brilho:7, reflexo:0x171412, relevoK:1.36},
  hidra:{metros:2.8, brilho:42, reflexo:0x474c43, relevoK:.78},
  automato:{metros:3.1, brilho:27, reflexo:0x393129, relevoK:.64}
};
function a3dMatPedraHD(J, T, tipo){
  const P = Object.assign({}, A3D_PEDRA_HD, A3D_ACABAMENTOS[tipo]), H = J.pedraHD; if (!H || !J.r) return null;
  if (!H.tex){ const tx = im => { const t = new T.Texture(im); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, J.r.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
    H.tex = {cor:tx(H.cor), relevo:tx(H.relevo)}; }
  const m = new T.MeshPhongMaterial({vertexColors:true, shininess:P.brilho, specular:P.reflexo || 0x2a2620});
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, {pCor:{value:H.tex.cor}, pRel:{value:H.tex.relevo}, pEsc:{value:1 / P.metros}, pForca:{value:P.forca}, pRelK:{value:P.relevoK}, pMedia:{value:new T.Vector3(...P.media)}});
    sh.vertexShader = 'varying vec3 pPos;\nvarying vec3 pNor;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npPos = (modelMatrix * vec4(transformed, 1.0)).xyz; pNor = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform sampler2D pCor;\nuniform sampler2D pRel;\nuniform float pEsc;\nuniform float pForca;\nuniform float pRelK;\nuniform vec3 pMedia;\nvarying vec3 pPos;\nvarying vec3 pNor;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `vec3 pN = normalize(pNor); vec3 pB = pow(abs(pN), vec3(4.0)); pB /= (pB.x + pB.y + pB.z);
        vec3 pS = vec3(pN.x < 0.0 ? -1.0 : 1.0, pN.y < 0.0 ? -1.0 : 1.0, pN.z < 0.0 ? -1.0 : 1.0);
        vec2 pUx = pPos.zy * pEsc; vec2 pUy = pPos.xz * pEsc; vec2 pUz = pPos.xy * pEsc; pUx.x *= pS.x; pUy.x *= pS.y; pUz.x *= -pS.z;
        vec3 pC = texture2D(pCor, pUx).rgb * pB.x + texture2D(pCor, pUy).rgb * pB.y + texture2D(pCor, pUz).rgb * pB.z;
        diffuseColor.rgb *= mix(vec3(1.0), pow(pC, vec3(2.2)) / pMedia, pForca);`)
      .replace('#include <normal_fragment_maps>', `{ vec3 tx = texture2D(pRel, pUx).xyz * 2.0 - 1.0; vec3 ty = texture2D(pRel, pUy).xyz * 2.0 - 1.0; vec3 tz = texture2D(pRel, pUz).xyz * 2.0 - 1.0;
        tx.xy *= pRelK; ty.xy *= pRelK; tz.xy *= pRelK; tx.x *= pS.x; ty.x *= pS.y; tz.x *= -pS.z;
        tx = vec3(tx.xy + pN.zy, abs(tx.z) * pN.x); ty = vec3(ty.xy + pN.xz, abs(ty.z) * pN.y); tz = vec3(tz.xy + pN.xy, abs(tz.z) * pN.z);
        vec3 pW = normalize(tx.zyx * pB.x + ty.xzy * pB.y + tz.xyz * pB.z);
        normal = normalize((viewMatrix * vec4(pW, 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => 'pedraHD';
  return m;
}
/* braseiros do templo (além dos 4 da arena): dois no altar e um em cada nave lateral */
function a3dTemploBraseiros(s){
  const P = A3D_TEMPLO, zc = (s.z0 + s.z1) / 2;
  return [{x:-2.6, y:s.y + .6, z:s.z1 + 1.4}, {x:2.6, y:s.y + .6, z:s.z1 + 1.4}, {x:-(P.colX + P.parede) / 2 - .3, y:s.y, z:zc}, {x:(P.colX + P.parede) / 2 + .3, y:s.y, z:zc}];
}
function a3dTemplo(J, T, s){
  const P = a3dTemploTema(J), y = s.y, z0 = s.z0, z1 = s.z1, zc = (z0 + z1) / 2;
  const W = P.parede + .9, zW = z1 + P.fundo + .45, zB = zW + .45, zF = z0 - .6, zCol = z0 - 2.2, JT = .05;
  const pedra = [], teto = [], fach = [], mt = new T.Quaternion(), e = new T.Euler();
  const peca = (lista, g, x, yy, z, c, o = {}) => { e.set(o.rx || 0, o.ry || 0, o.rz || 0); mt.setFromEuler(e);
    lista.push({g, m:new T.Matrix4().compose(new T.Vector3(x, yy, z), mt, new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), cor:c instanceof T.Color ? c : new T.Color(c), escurece:o.escurece}); };
  const caixa = new T.BoxGeometry(1, 1, 1), cil = new T.CylinderGeometry(1, 1, 1, 28), equino = new T.CylinderGeometry(.8, .58, .4, 28);
  const tri = (() => { const sh = new T.Shape(); sh.moveTo(-.5, 0); sh.lineTo(.5, 0); sh.lineTo(0, 1); sh.lineTo(-.5, 0);
    const g = new T.ExtrudeGeometry(sh, {depth:1, bevelEnabled:false}); g.translate(0, 0, -.5); return g; })();
  /* fuste canelado: 20 caneluras, um pouco mais fino no alto */
  const fuste = (() => { const g = new T.CylinderGeometry(.53, .62, 1, 40, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 - .05 * Math.pow(.5 + .5 * Math.cos(a * 20), 2); p.setX(i, x * f); p.setZ(i, z * f); }
    g.computeVertexNormals(); return g; })();
  const coluna = (lista, x, z) => { const esc = {y0:y, y1:y + 2, forca:.35};
    peca(lista, caixa, x, y + .15, z, P.corPedra, {sx:1.55, sy:.3, sz:1.55, escurece:esc});
    peca(lista, cil, x, y + .4, z, P.corPedra, {sx:.72, sy:.2, sz:.72, escurece:esc});
    peca(lista, fuste, x, y + .5 + 4.45, z, P.corPedra, {sy:8.9, escurece:esc});
    peca(lista, equino, x, y + 9.6, z, P.corPedra); peca(lista, caixa, x, y + 9.9, z, P.corPedra, {sx:1.75, sy:.2, sz:1.75}); };
  /* parede de cantaria ao longo de um eixo ('z': x fixo; 'x': z fixo); buraco(a, yc, l) pula blocos (porta, nicho) */
  const muro = (lista, eixo, f, a0, a1, alt, esp, fiadas, buraco, miolos) => {
    const len = a1 - a0, hf = alt / fiadas, esc = {y0:y, y1:y + 2.4, forca:.42};
    for (let fi = 0; fi < fiadas; fi++){ const yc = y + (fi + .5) * hf;
      for (let a = 0, b = 0; a < len - .01; b++){
        let l = b === 0 && fi % 2 ? .75 : 1.25 + .6 * a3dHash2(fi * 3.3 + f * .7, b + a0 * .3);
        if (len - a - l < .45) l = len - a;
        const ac = a0 + a + l / 2;
        if (!buraco || !buraco(ac, yc, l)){
          const k = .86 + .18 * a3dHash2(b * 3.1 + f, fi * 5.7 + a0), c = new T.Color(P.corPedra).multiplyScalar(k), es = esp * (.94 + .1 * a3dHash2(b + f, fi * 2.3));
          if (eixo === 'z') peca(lista, caixa, f, yc, ac, c, {sx:es, sy:hf - JT, sz:l - JT, escurece:esc});
          else peca(lista, caixa, ac, yc, f, c, {sx:l - JT, sy:hf - JT, sz:es, escurece:esc});
        }
        a += l;
      }
    }
    /* miolo de argamassa: aparece nas juntas (sem ele, as frestas entre blocos deixariam ver o céu) */
    for (const [m0, m1, h0, h1] of miolos || [[a0, a1, 0, alt]]){
      if (eixo === 'z') peca(lista, caixa, f, y + (h0 + h1) / 2, (m0 + m1) / 2, P.argamassa, {sx:esp * .86, sy:h1 - h0, sz:m1 - m0});
      else peca(lista, caixa, (m0 + m1) / 2, y + (h0 + h1) / 2, f, P.argamassa, {sx:m1 - m0, sy:h1 - h0, sz:esp * .86});
    }
  };
  /* ---------- pódio: plataforma, alpendre da fachada (dos lados da escada), três degraus e alicerce ---------- */
  peca(pedra, caixa, 0, y - 2.02, (z0 + zB) / 2, P.corEscura, {sx:W * 2, sy:4, sz:zB - z0});
  for (const l of [-1, 1]) peca(pedra, caixa, l * (3 + W) / 2, y - 2, (z0 - 3 + z0) / 2, P.corFriso, {sx:W - 3, sy:4, sz:3});
  for (let i = 1; i <= 3; i++){ const yt = y - i * .4, c = new T.Color(P.corFriso).multiplyScalar(1 - i * .06);
    peca(pedra, caixa, 0, yt - .2, (z0 - .1 + zB + i * .5) / 2, c, {sx:(W + i * .5) * 2, sy:.4, sz:zB + i * .5 - z0 + .1});
    for (const l of [-1, 1]) peca(pedra, caixa, l * (3 + W + i * .5) / 2, yt - .2, (z0 - 3 - i * .5 + z0 - .1) / 2, c, {sx:W + i * .5 - 3, sy:.4, sz:3 + i * .5 - .1}); }
  peca(pedra, caixa, 0, y - 5.4, (z0 + zB) / 2 + .7, 0x4e4650, {sx:(W + 2.2) * 2, sy:5, sz:zB - z0 + 4});   /* alicerce */
  /* ---------- colunatas laterais + entablamento (arquitrave, friso com tríglifos voltados para a nave, cornija) ---------- */
  const len = z1 - z0, passo = (len - 4.4) / (P.nCol - 1);
  for (const l of [-1, 1]){ const x = l * P.colX;
    for (let k = 0; k < P.nCol; k++) coluna(pedra, x, z0 + 2.2 + k * passo);
    peca(pedra, caixa, x, y + 10.4, (zF + zW) / 2, P.corPedra, {sx:1.5, sy:.8, sz:zW - zF});
    peca(pedra, caixa, x, y + 11.15, (zF + zW) / 2, P.corFriso, {sx:1.38, sy:.7, sz:zW - zF});
    for (let zt = zF + .8; zt < zW - .4; zt += 1.25) peca(pedra, caixa, x - l * .72, y + 11.15, zt, P.corPedra, {sx:.12, sy:.6, sz:.34});
    peca(pedra, caixa, x, y + 11.65, (zF + zW) / 2, P.corPedra, {sx:1.85, sy:.3, sz:zW - zF});
  }
  /* ---------- paredes laterais e do fundo (com o nicho do altar) ---------- */
  const fiadas = 9, hf = P.alt / fiadas, altNicho = hf * 6;
  for (const l of [-1, 1]) muro(pedra, 'z', l * P.parede, zF - .45, zB, P.alt, .9, fiadas);
  const nicho = (a, yc, lb) => Math.abs(a) - lb / 2 < P.nicho && yc < y + altNicho;
  muro(pedra, 'x', zW, -P.parede - .45, P.parede + .45, P.alt, .9, fiadas, nicho,
    [[-P.parede - .45, -P.nicho, 0, P.alt], [P.nicho, P.parede + .45, 0, P.alt], [-P.nicho, P.nicho, altNicho, P.alt]]);
  /* o corte do nicho segue os blocos: alarga até a junta mais próxima de cada fiada (fica com borda de cantaria) */
  const zN = zW + 1.7;
  peca(pedra, caixa, 0, y + altNicho / 2, zN, new T.Color(P.corEscura).multiplyScalar(.8), {sx:P.nicho * 2 + 2.4, sy:altNicho, sz:.9});
  for (const l of [-1, 1]) peca(pedra, caixa, l * (P.nicho + .45), y + altNicho / 2, (zW + zN) / 2, new T.Color(P.corEscura).multiplyScalar(.85), {sx:.9, sy:altNicho, sz:zN - zW + .9});
  peca(pedra, caixa, 0, y + altNicho + .2, zW - .5, P.corFriso, {sx:P.nicho * 2 + 1.6, sy:.4, sz:.6});   /* cornija sobre o nicho */
  peca(pedra, caixa, 0, y + altNicho - .05, zW - .2, P.corPedra, {sx:P.nicho * 2 + 1.2, sy:.12, sz:.25});
  /* altar: dois degraus e a mesa de pedra com cornija */
  peca(pedra, caixa, 0, y + .15, (z1 + .2 + zW - .45) / 2, P.corFriso, {sx:8, sy:.3, sz:zW - .45 - z1 - .2});
  peca(pedra, caixa, 0, y + .45, (z1 + .6 + zW - .45) / 2, P.corPedra, {sx:6.8, sy:.3, sz:zW - .45 - z1 - .6});
  peca(pedra, caixa, 0, y + 1.05, z1 + 1.7, P.corPedra, {sx:2.6, sy:.9, sz:1.1});
  peca(pedra, caixa, 0, y + 1.56, z1 + 1.7, P.corFriso, {sx:2.9, sy:.14, sz:1.35});
  /* ---------- teto: vigas cruzadas (nave central aberta em caixotões) e naves laterais cobertas ---------- */
  const yv = y + 11.8 + .275, vigaC = P.corFriso;
  for (let zz = zF; zz <= zW + .01; zz += 2.6) peca(teto, caixa, 0, yv, zz, vigaC, {sx:(P.parede + .45) * 2, sy:.55, sz:.45});
  for (const x of [-5.8, 0, 5.8]) peca(teto, caixa, x, yv, (zF + zW) / 2, vigaC, {sx:.45, sy:.55, sz:zW - zF});
  for (const l of [-1, 1]) peca(teto, caixa, l * (P.colX - .7 + P.parede + .45) / 2, y + 12.48, (zF - .45 + zB) / 2, new T.Color(P.corFriso).multiplyScalar(.82), {sx:P.parede + .45 - P.colX + .7, sy:.26, sz:zB - zF + .45});
  /* ---------- fachada (some quando o herói entra): colunas, paredes dos lados da porta, entablamento e frontão ---------- */
  for (const x of [-10.2, -6.6, 6.6, 10.2]) coluna(fach, x, zCol);
  muro(fach, 'x', zF, -P.parede - .45, P.parede + .45, P.alt, .9, fiadas, (a, yc, lb) => Math.abs(a) - lb / 2 < 3.95 && yc < y + 10.2,
    [[-P.parede - .45, -3.95, 0, P.alt], [3.95, P.parede + .45, 0, P.alt], [-3.95, 3.95, 10.2, P.alt]]);
  const larg = (P.parede + .45) * 2;
  peca(fach, caixa, 0, y + 10.4, zCol, P.corPedra, {sx:larg, sy:.8, sz:1.5});
  peca(fach, caixa, 0, y + 11.15, zCol, P.corFriso, {sx:larg - .1, sy:.7, sz:1.4});
  for (let i = -12; i <= 12; i++) peca(fach, caixa, i * (larg - .8) / 24, y + 11.15, zCol - .72, P.corPedra, {sx:.34, sy:.6, sz:.12});
  peca(fach, caixa, 0, y + 11.65, zCol, P.corPedra, {sx:larg + .5, sy:.3, sz:1.8});
  peca(fach, tri, 0, y + 11.8, zCol + .1, P.corPedra, {sx:larg + .4, sy:3.4, sz:1.6});
  peca(fach, tri, 0, y + 12.05, zCol - .05, P.corFriso, {sx:larg - 2.2, sy:2.6, sz:1.4});
  peca(fach, cil, 0, y + 13.05, zCol - .92, 0xc49a4a, {rx:Math.PI / 2, sx:.85, sy:.1, sz:.85});   /* medalhão */
  /* ---------- malhas ---------- */
  const matP = () => a3dMatPedraHD(J, T, P.tipo) || new T.MeshLambertMaterial({vertexColors:true});   /* v0.25: pedra fotográfica; sem ela, a lisa */
  const g = {caixa, cil, fuste, equino, metal:[]};
  if (P.extras === 'bigornas'){
    const contorno = new T.Shape();
    contorno.moveTo(-.55,0);
    for (const [x,h] of [[.55,0],[.48,.10],[.26,.18],[.29,.35],[.49,.44],[.68,.44],[.68,.66],[-.68,.66],[-.68,.44],[-.49,.44],[-.29,.35],[-.26,.18],[-.48,.10]]) contorno.lineTo(x,h);
    contorno.closePath();
    g.bigorna = new T.ExtrudeGeometry(contorno,{depth:.55,bevelThickness:.023,bevelSize:.022,bevelSegments:1});
    g.bigorna.translate(0,0,-.275);
  }
  if (P.extras === 'estatuas' || P.extras === 'pedestais'){
    g.couraca = new T.CylinderGeometry(.8,.58,.4,10);
    g.haste = new T.CylinderGeometry(1,1,1,8);
    g.disco = new T.CylinderGeometry(1,1,1,16);
  }
  if (g.bigorna || g.haste) g.ponta = new T.CylinderGeometry(.04,1,1,8);
  a3dTemploExtras(P, peca, pedra, g, y, z0, z1, zc);
  const metais = [];
  if (g.metal.length){
    const metal = new T.Mesh(a3dJuntar(T, g.metal), new T.MeshPhongMaterial({
      vertexColors:true, shininess:48, specular:P.tipo === 'automato' ? 0xaa7b40 : 0x78675e
    }));
    metal.castShadow = true; metal.receiveShadow = true; J.cena.add(metal); metais.push(metal);
  }
  for (const geo of [g.bigorna,g.haste,g.disco,g.ponta,g.couraca]) if (geo) geo.dispose();
  const mPedra = new T.Mesh(a3dJuntar(T, pedra), matP()); mPedra.castShadow = true; mPedra.receiveShadow = true; J.cena.add(mPedra);
  const mTeto = new T.Mesh(a3dJuntar(T, teto), matP()); mTeto.castShadow = true; J.cena.add(mTeto);
  const mFach = new T.Mesh(a3dJuntar(T, fach), matP()); mFach.castShadow = true; mFach.receiveShadow = true; J.cena.add(mFach);
  [caixa, cil, equino, tri, fuste].forEach(g => g.dispose());
  /* pisos de mármore das naves e do fundo */
  const pisos = [];
  for (const l of [-1, 1]){ const w = P.parede - .45 - s.meia, p = new T.Mesh(new T.BoxGeometry(w, .5, zW - .45 - z0), J.marm([w / 2.5, (zW - z0) / 5]));
    p.position.set(l * (s.meia + w / 2), y - .25, (z0 + zW - .45) / 2); p.receiveShadow = true; J.cena.add(p); pisos.push(p); }
  { const p = new T.Mesh(new T.BoxGeometry(s.meia * 2, .5, zW - .45 - z1), J.marm([s.meia / 2.5, 1])); p.position.set(0, y - .25, (z1 + zW - .45) / 2); p.receiveShadow = true; J.cena.add(p); pisos.push(p); }
  /* friso de meandro nas paredes laterais (por dentro) */
  const tm = a3dTexMeandro(T), fr = [];
  for (const l of [-1, 1]){ const L = zB - zF, t = tm.clone(); t.needsUpdate = true; t.repeat.set(L / 7.2, 1);
    const m = new T.Mesh(new T.PlaneGeometry(L, .9), new T.MeshLambertMaterial({map:t})); m.rotation.y = -l * Math.PI / 2;
    m.position.set(l * (P.parede - .47), y + 8.7, (zF + zB) / 2); m.receiveShadow = true; J.cena.add(m); fr.push(m); }
  /* mosaico no centro do piso */
  /* opaco com recorte: transparente, ele era desenhado por cima das marcas vermelhas de ataque */
  const mos = new T.Mesh(new T.CircleGeometry(P.mosaico, 64), new T.MeshLambertMaterial({map:a3dTexMosaico(T, A3D_TEMPLO_NOME[P.tipo]), alphaTest:.5, color:P.mosaicoCor || 0xffffff}));
  mos.rotation.x = -Math.PI / 2; mos.position.set(0, y + .012, zc); mos.receiveShadow = true; J.cena.add(mos);
  /* disco de bronze no nicho, anéis de runas e o brilho */
  const disco = new T.Mesh(a3dJuntar(T, [{g:new T.CylinderGeometry(2.3, 2.3, .22, 48), m:new T.Matrix4(), cor:new T.Color(0x5e4226)}]), typeof a3dMatBronze === 'function' ? a3dMatBronze(T, J) : new T.MeshPhongMaterial({color:0x6a4826}));
  disco.rotation.x = Math.PI / 2; disco.position.set(0, y + 4.4, zN - .56); disco.castShadow = false; J.cena.add(disco);
  /* v0.23.1: a face do disco ganha o emblema em relevo (o aro do cilindro continua visível em volta) */
  const em = a3dTexEmblema(T, A3D_TEMPLO_NOME[P.tipo]), mEm = J.matBronze;
  const emblema = new T.Mesh(new T.CircleGeometry(2.24, 72), new T.MeshPhongMaterial({map:em.mapa, bumpMap:em.relevo, bumpScale:.025, shininess:55, specular:0x6a5030,
    envMap:mEm && mEm.envMap || null, combine:T.AddOperation, reflectivity:.12}));
  emblema.rotation.y = Math.PI; emblema.position.set(0, y + 4.4, zN - .68); J.cena.add(emblema);
  const anel = (r0, r1) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 64), new T.MeshBasicMaterial({color:P.runas, transparent:true, opacity:.7, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide}));
    m.position.set(0, y + 4.4, zN - .69); J.cena.add(m); return m; };
  const runa = anel(1.85, 2.08), runa2 = anel(1.05, 1.16);
  const halo = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial({map:a3dTexBrilho(T, P.halo || [[0, 'rgba(255,170,80,.9)'], [.45, 'rgba(255,110,40,.28)'], [1, 'rgba(120,30,10,0)']]), transparent:true, opacity:.6, depthWrite:false, blending:T.AdditiveBlending}));
  halo.position.set(0, y + 4.4, zN - .75); J.cena.add(halo);
  /* fachos de luz pelos vãos do teto, inclinados na direção do sol (dois planos cruzados cada) */
  const d = new T.Vector3(-6, -12, 4).normalize(), cima = d.clone().negate(), Lf = 11.8 / -d.y;
  const fMat = new T.MeshBasicMaterial({map:a3dTexFacho(T), color:0xffd9a0, transparent:true, opacity:P.fachos, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide});
  const gF = new T.PlaneGeometry(2.8, Lf), fachos = new T.Group(), qd = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), cima);
  for (const [x, zz] of [[2.9, z0 + 4], [-2.9, z0 + 9.2], [8.7, z0 + 9.2], [2.9, z0 + 14.4], [-2.9, z0 + 19.6]]){
    const topo = new T.Vector3(x, y + 11.8, zz), centro = topo.clone().addScaledVector(d, Lf / 2);
    for (let k = 0; k < 3; k++){ const m = new T.Mesh(gF, fMat); m.position.copy(centro); m.quaternion.copy(qd); m.rotateY(k * Math.PI / 3 + .4); m.renderOrder = 2; fachos.add(m); } }   /* 3 planos a 60°: de lado não viram riscos finos */
  J.cena.add(fachos);
  /* poeira dourada flutuando na nave */
  const nP = P.poeira, pp = new Float32Array(nP * 3), pv = new Float32Array(nP);
  for (let i = 0; i < nP; i++){ pp[i * 3] = (Math.random() - .5) * 18; pp[i * 3 + 1] = y + .3 + Math.random() * 10; pp[i * 3 + 2] = z0 + 1 + Math.random() * (len - 1); pv[i] = .06 + Math.random() * .16; }
  const gP = new T.BufferGeometry(); gP.setAttribute('position', new T.BufferAttribute(pp, 3));
  const poeira = new T.Points(gP, new T.PointsMaterial({map:a3dTexBrilho(T, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]), color:P.poeiraCor || 0xffc878, size:.11, transparent:true, opacity:.6, depthWrite:false, blending:T.AdditiveBlending}));
  /* v0.23.1: grão perto da câmera virava uma bola branca enorme no celular em pé — agora some antes de 3,5 m e o
     tamanho na tela tem teto (2% da meia altura da tela) */
  poeira.material.onBeforeCompile = sh => {
    sh.vertexShader = 'varying float vPerto;\n' + sh.vertexShader.replace('#include <logdepthbuf_vertex>', 'vPerto = smoothstep(1.4, 3.5, -mvPosition.z); gl_PointSize = min(gl_PointSize, scale * .02);\n#include <logdepthbuf_vertex>');
    sh.fragmentShader = 'varying float vPerto;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a *= vPerto;\n#include <alphatest_fragment>');
  };
  poeira.frustumCulled = false; J.cena.add(poeira);
  /* porta selada: cortina de runas entre as colunas do pórtico (substitui o cilindro de luz desta arena) */
  if (s.barreira && s.barreira.isMesh){ J.cena.remove(s.barreira); s.barreira.geometry.dispose(); s.barreira.material.dispose(); }
  const tS = new T.CanvasTexture(a3dTexBarreira(T, J).image); tS.wrapS = T.RepeatWrapping; tS.repeat.set(1.4, 1);
  const selo = new T.Mesh(new T.PlaneGeometry(5.4, 7.2), new T.MeshBasicMaterial({color:P.runas, map:tS, transparent:true, opacity:0, side:T.DoubleSide, depthWrite:false, blending:T.AdditiveBlending}));
  selo.position.set(0, y + 3.6, z0 + .05); J.cena.add(selo);
  s.barreira = {material:selo.material, rotation:{y:0}};   /* o roteiro e os efeitos só mexem na opacidade (e giram o cilindro) */
  J.templo = {s, P, t:0, fach:1, fachada:mFach, fachoMat:fMat, poeira, pv, runa, runa2, halo, selo, seloTex:tS, seloK:.55, cz:zc + 1, sombraLarga:false, emblema, vence:null};
  J.templo3d = [mPedra, mTeto, mFach, ...metais, ...pisos, ...fr, mos, disco, emblema, halo, runa, runa2, fachos, selo];
}
/* a cada quadro: fachada some/volta, fachos respiram na cor do sol, poeira sobe, runas giram e a sombra cobre o templo */
function a3dTemploPasso(J, dt){
  const M = J.templo; if (!M || !J.h) return;
  const s = M.s, H = J.h; M.t += dt;
  if(J.salaOculta?.length && H.z<s.z0-95 && M.vence==null && !J.chefeAtual && !M.clarao)return;
  const alvo = H.z < s.z0 + .2 ? 1 : 0; M.fach += (alvo - M.fach) * Math.min(1, dt * 5);
  const mt = M.fachada.material, op = M.fach < .01 ? 0 : M.fach > .99 ? 1 : M.fach, tr = op < 1;
  M.fachada.visible = op > 0 && !M.fachada.userData.longe; mt.opacity = op;
  if (mt.transparent !== tr){ mt.transparent = tr; mt.depthWrite = !tr; mt.needsUpdate = true; }
  if (J.sol){ const c = J.sol.color; M.fachoMat.color.setRGB(c.r * .95, c.g * .82, c.b * .66); }
  M.fachoMat.opacity = (M.P || A3D_TEMPLO).fachos * (.82 + .18 * Math.sin(M.t * .7));
  const p = M.poeira.geometry.attributes.position, a = p.array, topo = s.y + 10.6, sobe = M.vence != null ? 1 + 2.5 * Math.min(1, M.vence / 1.6) : 1;
  for (let i = 0; i < p.count; i++){ a[i * 3 + 1] += M.pv[i] * dt * sobe; a[i * 3] += Math.sin(M.t * .5 + i) * dt * .05; if (a[i * 3 + 1] > topo) a[i * 3 + 1] = s.y + .3; }
  p.needsUpdate = true;
  const ch = J.chefeAtual && J.chefeAtual.vivo && J.chefeAtual.chefe ? J.chefeAtual : null, brasa = ch ? 1 : 0;   /* com a Quimera viva, o selo arde mais */
  /* v0.23.1: o templo sente a fúria da Quimera — na fase 2 as runas giram mais rápido e esquentam para o vermelho; no
     "Último fôlego" (fase 3) também o emblema do altar pulsa em brasa. Cada virada de fase dá um clarão (M.clarao). */
  const fAlvo = ch ? A3D_TEMPLO.furia[Math.min(3, ch.fase || 1)] : 0; M.furia = (M.furia || 0) + (fAlvo - (M.furia || 0)) * Math.min(1, dt * 1.5);
  const fu = M.furia, cl = M.clarao = Math.max(0, (M.clarao || 0) - dt * 1.4);
  M.runa.rotation.z += dt * (.25 + .9 * fu + 2 * cl); M.runa2.rotation.z -= dt * (.45 + 1.2 * fu + 2 * cl);
  const pulso = Math.min(1, .5 + .2 * Math.sin(M.t * (2.1 + 4 * fu)) + .25 * brasa + .6 * cl); M.runa.material.opacity = pulso; M.runa2.material.opacity = pulso * .85; M.halo.material.opacity = .35 + .3 * pulso;
  if (M.vence == null){
    const c0 = M.cR0 || (M.cR0 = new THREE.Color((M.P || A3D_TEMPLO).runas)), cF = M.cRF || (M.cRF = new THREE.Color(A3D_TEMPLO.runasFuria));
    for (const r of [M.runa, M.runa2]) r.material.color.copy(c0).lerp(cF, Math.min(1, fu));
    if (M.emblema){ const k = Math.max(0, fu - .6) / .4 * (.55 + .45 * Math.sin(M.t * 5)) + cl * .8; M.emblema.material.emissive.setRGB(.55, .1, .04).multiplyScalar(Math.max(0, k)); }
  }
  M.seloTex.offset.x = (M.t * .04) % 1;
  /* selo da porta: com a câmera ainda do lado de fora (herói na metade da frente), ele fica entre ela e a luta —
     quase apagado; com a câmera dentro do templo, aceso */
  const kS = J.cam && J.cam.position.z < s.z0 + .3 ? .05 : .55; M.seloK += (kS - M.seloK) * Math.min(1, dt * 4); M.selo.material.color.setHex((M.P || A3D_TEMPLO).runas).multiplyScalar(M.seloK);
  if (M.vence != null) a3dTemploPurifica(J, M, dt);
  /* sombra: perto do templo, o sol enquadra o templo inteiro (antes: só 16 m em volta do herói) */
  const dentro = H.z > s.z0 - 6;
  if (J.sol && dentro !== M.sombraLarga){ M.sombraLarga = dentro; const c = J.sol.shadow.camera, L = dentro ? 19 : 8;
    Object.assign(c, {left:-L, right:L, top:L, bottom:-L, far:dentro ? 75 : 40}); c.updateProjectionMatrix(); }
  if (J.sol && dentro){ J.sol.position.set(12, s.y + 24, M.cz - 8); J.sol.target.position.set(0, s.y, M.cz); }
  /* v0.23.1: acústica — ao cruzar a porta, o eco cresce (cauda longa de salão de pedra); fora, a escadaria é ar livre */
  const amb = H.z >= s.z0 + .2 && H.z <= s.z1 + A3D_TEMPLO.fundo + 1 ? A3D_TEMPLO.eco : A3D_TEMPLO.ecoFora;
  if (M.amb !== amb){ M.amb = amb; if (typeof SOM === 'object' && SOM.ambiente) SOM.ambiente(amb, amb > 1 ? 1.2 : .8); }
}
/* v0.23.1: TEMPLO PURIFICADO — com a Quimera vencida (a3dFim), nos 2,4 s antes do resultado:
   - os anéis de runas dão um pulso e passam de brasa a ouro claro;
   - o emblema de bronze acende;
   - o selo da porta se desfaz;
   - o sol entra com força pelos vãos e a poeira dourada sobe mais depressa. */
function a3dTemploPurifica(J, M, dt){
  M.vence += dt; const k = Math.min(1, M.vence / 1.6), sm = k * k * (3 - 2 * k), fl = Math.max(0, 1 - M.vence / .5);
  const c0 = M.cR0 || (M.cR0 = new THREE.Color((M.P || A3D_TEMPLO).runas)), c1 = M.cR1 || (M.cR1 = new THREE.Color(0xfff1c8));
  for (const r of [M.runa, M.runa2]){ r.material.color.copy(c0).lerp(c1, sm); r.material.opacity = Math.min(1, .75 + .25 * sm + fl); r.rotation.z += dt * 2.4 * fl * (r === M.runa ? 1 : -1); }
  const pulso = 1 + .2 * Math.sin(Math.min(1, M.vence / .8) * Math.PI); M.runa.scale.setScalar(pulso); M.runa2.scale.setScalar(1 - (pulso - 1) * .6);   /* um abre, o outro fecha */
  M.halo.material.opacity = Math.min(1, .65 + .35 * sm + .4 * fl);
  if (M.emblema) M.emblema.material.emissive.setRGB(.6, .45, .2).multiplyScalar(.55 * sm + .35 * fl);
  M.fachoMat.opacity *= 1 + 2.2 * sm;
  M.selo.material.color.multiplyScalar(1 - sm);
}
/* ---------- texturas desenhadas por código ---------- */
/* meandro (grega) em faixa: fundo vinho, traço dourado contínuo */
function a3dTexMeandro(T){
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#4e221c'; g.fillRect(0, 0, 512, 64);
  g.strokeStyle = '#c9a256'; g.lineWidth = 5; g.lineJoin = 'miter'; g.lineCap = 'square';
  g.fillStyle = '#c9a256'; g.fillRect(0, 3, 512, 3); g.fillRect(0, 58, 512, 3);
  const U = [[0, .1], [0, .9], [.75, .9], [.75, .35], [.35, .35], [.35, .62]];
  for (let k = 0; k < 8; k++){ g.beginPath(); U.forEach(([u, v], i) => { const x = (k + u) * 64 + 6, yy = 54 - v * 44; i ? g.lineTo(x, yy) : g.moveTo(x, yy); }); g.stroke();
    g.beginPath(); g.moveTo(k * 64 + 6, 54 - .1 * 44); g.lineTo(k * 64 + 70, 54 - .1 * 44); g.stroke(); }
  const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
/* mosaico redondo: borda escura, faixa de meandro, anel de letras gregas e estrela de 16 raios, com tesselas */
function a3dTexMosaico(T, nome = 'ΧΙΜΑΙΡΑ'){
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = N / 2;
  g.translate(R, R);
  const disco = (r, cor) => { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = cor; g.fill(); };
  disco(500, '#2a1a16'); disco(490, '#6e3426'); disco(410, '#c9a256'); disco(402, '#1e1518'); disco(312, '#c9a256'); disco(304, '#cbbd9e');
  /* meandro em volta (48 módulos), em coordenadas polares */
  g.strokeStyle = '#d8b46a'; g.lineWidth = 9; g.lineJoin = 'miter';
  const pol = (u, v) => { const a = u / 48 * Math.PI * 2, r = 420 + v * 62; return [Math.cos(a) * r, Math.sin(a) * r]; };
  g.beginPath(); for (let i = 0; i <= 96; i++){ const [x, yy] = pol(i / 2, .1); i ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke();
  const U = [[0, .1], [0, .9], [.75, .9], [.75, .35], [.35, .35], [.35, .62]];
  for (let k = 0; k < 48; k++){ g.beginPath(); U.forEach(([u, v], i) => { const [x, yy] = pol(k + u, v); i ? g.lineTo(x, yy) : g.moveTo(x, yy); }); g.stroke(); }
  /* letras gregas em anel */
  g.fillStyle = '#d8b46a'; g.font = '700 46px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = `ΚΛΕΟΣ · ${nome} · ΑΘΑΝΑΤΟΙ · ΜΟΙΡΑ · ${nome} · `, n = txt.length;   /* v1.39: o nome do guardião duas vezes; uma letra por posição, sem palavra cortada na emenda */
  for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; g.save(); g.rotate(a); g.translate(0, -356); g.fillText(txt[i % txt.length], 0, 0); g.restore(); }
  /* estrela de 16 raios alternados */
  for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2, L = i % 2 ? 210 : 292, w = i % 2 ? .1 : .13;
    g.beginPath(); g.moveTo(Math.cos(a - w) * 70, Math.sin(a - w) * 70); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + w) * 70, Math.sin(a + w) * 70); g.closePath();
    g.fillStyle = i % 2 ? '#b8893f' : '#7a3a2a'; g.fill(); }
  disco(84, '#2a1a16'); disco(70, '#c9a256'); disco(56, '#6e3426'); disco(22, '#d8b46a');
  /* tesselas: cada quadradinho num tom um pouco diferente, com rejunte escuro */
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  for (let yy = 0; yy < N; yy += 8) for (let x = 0; x < N; x += 8){ const v = a3dHash2(x * .37, yy * .71);
    g.fillStyle = v > .5 ? `rgba(255,240,220,${(v - .5) * .16})` : `rgba(0,0,0,${(.5 - v) * .22})`; g.fillRect(x, yy, 8, 8);
    g.fillStyle = 'rgba(20,12,10,.22)'; g.fillRect(x, yy, 8, 1); g.fillRect(x, yy, 1, 8); }
  g.globalCompositeOperation = 'source-over';
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
/* facho de luz: forte em cima, some embaixo e nas bordas */
function a3dTexFacho(T){
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), im = g.createImageData(64, 256);
  for (let yy = 0; yy < 256; yy++) for (let x = 0; x < 64; x++){ const h = Math.pow(Math.sin(Math.PI * (x + .5) / 64), 2), q = 1 - yy / 255, v = Math.pow(q, 1.3) * .85 + .15 * q, o = (yy * 64 + x) * 4;   /* topo do canvas = topo do facho (no teto) */
    im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = Math.round(255 * h * v); }
  g.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c); return t;
}
/* v0.23.1: emblema em relevo para o disco de bronze do altar (antes era um disco liso que ocupava meia tela no
   celular em pé). Desenho original:
   - borda com letras gregas;
   - 24 gomos abaulados, como num escudo de bronze;
   - chama de três línguas no medalhão central (é o templo da Quimera).
   Primeiro se desenha a ALTURA em cinza e se suaviza à mão (o filtro de canvas não existe em todo navegador).
   Depois a luz é calculada pixel a pixel, vinda de cima e da esquerda, com pátina verde nos fundos e brilho nas quinas.
   A altura também serve de mapa de relevo, para a luz dos braseiros. */
let A3D_EMBLEMA = null;   /* os dois canvas ficam guardados: só a 1ª subida da sessão paga o desenho */
function a3dTexEmblema(T, nome = 'ΧΙΜΑΙΡΑ'){
  if (!A3D_EMBLEMA || A3D_EMBLEMA.nome !== nome) A3D_EMBLEMA = a3dDesenharEmblema(nome);   /* v1.39: só redesenha quando o guardião muda */
  const mapa = new T.CanvasTexture(A3D_EMBLEMA.cor); mapa.encoding = T.sRGBEncoding; mapa.anisotropy = 4;
  return {mapa, relevo:new T.CanvasTexture(A3D_EMBLEMA.alt)};
}
function a3dDesenharEmblema(nome = 'ΧΙΜΑΙΡΑ'){
  /* desenhado em coordenadas de 512 e rasterizado em 320 (o disco ocupa ~150 px no celular) */
  const N = 320, R = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', {willReadFrequently:true}); g.scale(N / 512, N / 512);   /* leitura na CPU: sem esperar a GPU */
  const cinza = v => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; };
  const disco = (r, v) => { g.beginPath(); g.arc(R, R, r, 0, Math.PI * 2); g.fillStyle = cinza(v); g.fill(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  disco(256, .62); disco(250, .9); disco(240, .55); disco(236, .38);   /* aro com chanfro e faixa das letras */
  g.fillStyle = cinza(.86); g.font = '700 25px Cinzel, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = `ΚΛΕΟΣ · ${nome} · ΑΘΑΝΑΤΟΣ · ${nome} · `, nL = txt.length;   /* v1.39: nome do guardião */
  for (let i = 0; i < nL; i++){ g.save(); g.translate(R, R); g.rotate(i / nL * Math.PI * 2); g.translate(0, -216); g.fillText(txt[i % txt.length], 0, 0); g.restore(); }
  disco(198, .92); disco(191, .42);
  /* gomos: cada um com o perfil abaulado (escuro nas bordas, claro no meio), do anel interno até perto da borda */
  for (let i = 0; i < 24; i++){
    g.save(); g.translate(R, R); g.rotate(i / 24 * Math.PI * 2);
    const r0 = 84, r1 = 186, w = Math.PI * 2 * r1 / 24 * .44;
    const gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, cinza(.36)); gr.addColorStop(.5, cinza(.88)); gr.addColorStop(1, cinza(.36));
    g.beginPath(); g.moveTo(r0, 0); g.quadraticCurveTo(r0 + 10, -w * .55, (r0 + r1) / 2, -w * .85); g.quadraticCurveTo(r1 - 4, -w, r1, 0);
    g.quadraticCurveTo(r1 - 4, w, (r0 + r1) / 2, w * .85); g.quadraticCurveTo(r0 + 10, w * .55, r0, 0); g.fillStyle = gr; g.fill(); g.restore();
  }
  disco(84, .9); disco(77, .5);
  /* chama de três línguas, em relevo alto */
  const chama = (dx, esc, inc) => { g.save(); g.translate(R + dx, R + 40); g.scale(esc, esc); g.rotate(inc);
    const gr = g.createLinearGradient(-26, 0, 26, 0); gr.addColorStop(0, cinza(.6)); gr.addColorStop(.45, cinza(.97)); gr.addColorStop(1, cinza(.62));
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, -6, -26, -40, -8, -62); g.bezierCurveTo(-12, -40, 4, -36, 2, -96);
    g.bezierCurveTo(26, -66, 30, -30, 22, -14); g.bezierCurveTo(18, -4, 10, 0, 0, 0); g.fillStyle = gr; g.fill(); g.restore(); };
  chama(-22, .62, -.38); chama(22, .62, .38); chama(0, .86, 0);
  /* suaviza a altura (dois borrões de caixa separáveis): vira chanfro */
  const im = g.getImageData(0, 0, N, N), h = new Float32Array(N * N), tmp = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) h[i] = im.data[i * 4] / 255;
  for (let p = 0; p < 2; p++){
    for (let y = 0; y < N; y++) for (let x = 1; x < N - 1; x++){ const i = y * N + x; tmp[i] = (h[i - 1] + h[i] + h[i + 1]) / 3; }
    for (let y = 1; y < N - 1; y++) for (let x = 0; x < N; x++){ const i = y * N + x; h[i] = (tmp[i - N] + tmp[i] + tmp[i + N]) / 3; }
  }
  /* luz: normal pelo gradiente da altura; luz de cima/esquerda; pátina nos fundos; martelado de leve */
  const L = [-.42, -.62, .66], lL = Math.hypot(...L); L.forEach((v, i) => { L[i] = v / lL; });
  const cor = g.createImageData(N, N), alt = g.createImageData(N, N), F = 7 * N / 512, M = N / 2;   /* mesma inclinação do desenho em 512 */
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++){
    const i = y * N + x, o = i * 4, dx = (x - M) / M, dy = (y - M) / M;
    if (dx * dx + dy * dy > 1.02){ cor.data[o + 3] = 0; alt.data[o + 3] = 255; continue; }
    const gx = (h[i + 1] - h[i - 1]) * F, gy = (h[i + N] - h[i - N]) * F, nl = Math.sqrt(gx * gx + gy * gy + 1);
    const d = Math.max(0, (-gx * L[0] - gy * L[1] + L[2]) / nl), mart = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1024 / 1024 * .08 - .04;
    const pat = Math.min(.75, Math.max(0, (.56 - h[i]) * 2.4)) * (.85 + .3 * Math.sin(x * .07 + Math.sin(y * .05) * 2));
    const lu = .3 + .95 * d + mart, br = Math.pow(d, 14) * .7 * (1 - pat);
    const base = [176 + (58 - 176) * pat, 116 + (100 - 116) * pat, 60 + (84 - 60) * pat];
    cor.data[o] = Math.min(255, base[0] * lu + 255 * br); cor.data[o + 1] = Math.min(255, base[1] * lu + 226 * br); cor.data[o + 2] = Math.min(255, base[2] * lu + 170 * br); cor.data[o + 3] = 255;
    const k = Math.round(h[i] * 255); alt.data[o] = alt.data[o + 1] = alt.data[o + 2] = k; alt.data[o + 3] = 255;
  }
  g.putImageData(cor, 0, 0);
  const c2 = document.createElement('canvas'); c2.width = c2.height = N; c2.getContext('2d').putImageData(alt, 0, 0);
  return {cor:c, alt:c2, nome};
}
