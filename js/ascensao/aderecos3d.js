/* =========================================================
   ADEREÇOS 3D DA ESCADARIA (v0.18.1) — antes eram pinturas em "cartões" que giravam junto com a câmera.
   - COLUNAS de mármore dos dois lados da subida: fuste canelado sobre um pedestal que desce até a encosta; umas
     inteiras (equino e ábaco), outras quebradas com o topo lascado e uma lasca caída no pedestal; hera subindo em
     algumas. Uma malha por trecho de escada (o celular só desenha o trecho que a câmera vê).
   - BRASEIROS de bronze nos cantos das arenas: tripé com pés de garra, anel, bacia torneada com faixa, borda e
     alças, brasas acesas. O fogo é o da própria pintura do braseiro (recortada da arte do jogo) em duas camadas
     espelhadas que tremulam, com um halo somado.
   Desenho original, feito por código (cor por vértice, Lambert/Phong). Sem este arquivo o jogo usa os cartões.
   ========================================================= */
const A3D_ADERECO = {marmore:0xd8cbb1, pedestal:0xb7aa93, hera:0x3a5a2a, heraClara:0x5d7c38, bronze:0x6e4520, bronzeClaro:0xa4743a,
  inteira:.45, comHera:.4, fogoLarg:.92, fogoAlt:.66};   /* proporções visuais (provisórias) */

/* fuste canelado (20 caneluras); "quebra" > 0 lasca o topo (altura irregular em volta do anel) */
function a3dFuste(T, h, rb, rt, quebra, R){
  const g = new T.CylinderGeometry(rt, rb, h, 32, Math.max(2, Math.round(h / .7))), p = g.attributes.position;
  const f1 = R.aleat() * 6.3, f2 = R.aleat() * 6.3;
  for (let i = 0; i < p.count; i++){
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), rr = Math.hypot(x, z);
    if (rr > 1e-4){ const f = 1 - .06 * Math.pow(.5 + .5 * Math.cos(a * 20), 2); x *= f; z *= f; }
    if (quebra && y > h / 2 - 1e-4) y -= rr > 1e-4 ? quebra * (.5 + .5 * Math.sin(a * 3 + f1)) * (.55 + .45 * Math.sin(a * 7 + f2)) : quebra * .45;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}

/* colunas: lista de {x, y, z, s} (s = índice do trecho) */
function a3dColunas(J, T, lista){
  if (!lista.length) return;
  const A = A3D_ADERECO, R = a3dRuido(31), caixa = new T.BoxGeometry(1, 1, 1), cil = new T.CylinderGeometry(1, 1, 1, 28),
    toro = new T.TorusGeometry(.36, .05, 8, 28), folha = new T.OctahedronGeometry(1, 0), equino = new T.CylinderGeometry(.42, .3, .2, 28);
  const mC = new T.Matrix4(), mP = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3();
  const porTrecho = new Map(), soltas = [];
  for (const c of lista){
    const pecas = porTrecho.get(c.s) || []; porTrecho.set(c.s, pecas);
    mC.compose(v.set(c.x, c.y, c.z), q.setFromEuler(e.set(0, R.aleat() * 6.3, 0)), sc.set(1, 1, 1));
    const tom = .92 + R.aleat() * .12, marm = new T.Color(A.marmore).multiplyScalar(tom), ped = new T.Color(A.pedestal).multiplyScalar(tom);
    const peca = (g, x, y, z, cor, o = {}) => { e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e);
      mP.compose(v.set(x, y, z), q, sc.set(o.sx || 1, o.sy || 1, o.sz || 1));
      pecas.push({g, m:mC.clone().multiply(mP), cor, escurece:o.escurece, plano:o.plano}); };
    peca(caixa, 0, -.85, 0, ped, {sx:1.02, sy:2.3, sz:1.02, escurece:{y0:-2, y1:.3, forca:.45}});              /* pedestal até a encosta */
    peca(caixa, 0, .36, 0, marm, {sx:.88, sy:.12, sz:.88});                                                   /* plinto */
    peca(cil, 0, .48, 0, marm, {sx:.44, sy:.14, sz:.44});                                                     /* base */
    peca(toro, 0, .58, 0, marm, {rx:Math.PI / 2});                                                            /* toro */
    const inteira = R.aleat() < A.inteira, h = inteira ? 3.1 : 1.3 + R.aleat() * 1.8;
    const fu = a3dFuste(T, h, .33, .33 - .04 * h / 3.1, inteira ? 0 : .25 + R.aleat() * .3, R); soltas.push(fu);
    peca(fu, 0, .6 + h / 2, 0, marm, {escurece:{y0:.6, y1:1.8, forca:.28}});
    if (inteira){ peca(equino, 0, .6 + h + .1, 0, marm); peca(caixa, 0, .6 + h + .27, 0, marm, {sx:.9, sy:.14, sz:.9}); }
    else { const a = R.aleat() * 6.3; peca(caixa, Math.cos(a) * .38, .37, Math.sin(a) * .38, marm, {sx:.2, sy:.12, sz:.17, rx:R.aleat(), ry:R.aleat() * 3, rz:R.aleat(), plano:true}); }   /* lasca caída */
    /* hera: folhas em espiral subindo pelo fuste */
    if (R.aleat() < A.comHera){ const n = 9 + Math.floor(R.aleat() * 8), a0 = R.aleat() * 6.3, topo = .6 + h * .85;
      for (let i = 0; i < n; i++){ const t = i / (n - 1), a = a0 + t * 2.6 * Math.PI + (R.aleat() - .5) * .5, y = .7 + t * (topo - .7), r = .36;
        peca(folha, Math.cos(a) * r, y, Math.sin(a) * r, new T.Color(i % 3 ? A.hera : A.heraClara),
          {ry:Math.PI / 2 - a, rx:(R.aleat() - .5) * .8, rz:(R.aleat() - .5) * .8, sx:.11 + R.aleat() * .05, sy:.09 + R.aleat() * .04, sz:.03, plano:true}); } }
  }
  const mat = (typeof a3dMatPedraHD === 'function' && a3dMatPedraHD(J, T)) || new T.MeshLambertMaterial({vertexColors:true});   /* v0.25: pedra fotográfica */
  J.colunas3d = [];
  porTrecho.forEach(pecas => { const m = new T.Mesh(a3dJuntar(T, pecas), mat); m.castShadow = true; J.cena.add(m); J.colunas3d.push(m); });
  soltas.concat([caixa, cil, toro, folha, equino]).forEach(g => g.dispose());
}

/* fogo recortado da pintura do braseiro (a parte acima da bacia), com a base apagando aos poucos */
function a3dTexFogo(T, img){
  if (!img || !img.width) return null;
  const W = img.width, H = Math.round(img.height * .335), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H, 0, 0, W, H);
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.72, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}

/* braseiros: lista de {x, y, z, s} */
function a3dBraseiros(J, T, lista, imgFogo){
  if (!lista.length) return;
  const A = A3D_ADERECO;
  /* um braseiro (centro no chão), montado uma vez */
  const pecas = [], mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), cor = c => new T.Color(c);
  const peca = (g, x, y, z, c, o = {}) => { e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e); pecas.push({g, m:new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), cor:cor(c), escurece:o.escurece}); };
  const perna = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.08, .76, 0), new T.Vector3(.2, .6, 0), new T.Vector3(.15, .36, 0), new T.Vector3(.21, .15, 0), new T.Vector3(.31, .05, 0)]), 6, .028, 4);
  const pe = new T.SphereGeometry(.055, 5, 3);
  for (let k = 0; k < 3; k++){ const a = k * 2 * Math.PI / 3 + Math.PI / 6;
    peca(perna, 0, 0, 0, A.bronze, {ry:a});
    peca(pe, Math.cos(a) * .33, .035, -Math.sin(a) * .33, A.bronzeClaro, {ry:a, sx:1.5, sy:.7, sz:1}); }   /* pés de garra */
  peca(new T.TorusGeometry(.16, .02, 4, 10), 0, .36, 0, A.bronzeClaro, {rx:Math.PI / 2});                    /* anel que prende as pernas */
  peca(new T.CylinderGeometry(.06, .1, .1, 12), 0, .73, 0, A.bronzeClaro);                                    /* encaixe da bacia */
  const perfil = [[.01, .74], [.12, .75], [.22, .79], [.3, .85], [.355, .93], [.385, 1], [.395, 1.06]].map(([r, y]) => new T.Vector2(r, y));
  peca(new T.LatheGeometry(perfil, 14), 0, 0, 0, A.bronze, {escurece:{y0:.74, y1:1.02, forca:.35}});        /* bacia */
  peca(new T.CylinderGeometry(.394, .376, .07, 14, 1, true), 0, .965, 0, A.bronzeClaro);                      /* faixa de meandro */
  peca(new T.TorusGeometry(.395, .022, 4, 14), 0, 1.06, 0, A.bronzeClaro, {rx:Math.PI / 2});                  /* borda */
  const alca = new T.TorusGeometry(.085, .017, 4, 6, Math.PI * 1.3);
  peca(alca, .45, .99, 0, A.bronzeClaro, {rz:-.65 * Math.PI}); peca(alca, -.45, .99, 0, A.bronzeClaro, {rz:.35 * Math.PI});   /* alças */
  const um = a3dJuntar(T, pecas);
  /* brasas: disco com o centro claro e a borda escura */
  const disco = new T.CircleGeometry(.38, 20); disco.rotateX(-Math.PI / 2); disco.translate(0, 1.035, 0);
  const dP = disco.attributes.position, dI = disco.index.array, quente = new T.Color(0xffc060), frio = new T.Color(0x8a1e08);
  /* junta um braseiro por posição, por trecho */
  const matB = new T.MeshPhongMaterial({vertexColors:true, shininess:48, specular:0x8a6236, side:T.DoubleSide}), matC = new T.MeshBasicMaterial({vertexColors:true});
  const tex = a3dTexFogo(T, imgFogo), brilho = a3dTexBrilho(T, [[0, 'rgba(255,170,70,1)'], [.4, 'rgba(255,90,30,.45)'], [1, 'rgba(120,20,10,0)']]);
  J.chamas = []; J.braseiros3d = []; J.brasas3d = [];
  const porTrecho = new Map(); lista.forEach(b => { const l = porTrecho.get(b.s) || []; l.push(b); porTrecho.set(b.s, l); });
  porTrecho.forEach(todos => {
    /* v1.50: `so` = só a chama (a taça de bronze já veio esculpida do mundo novo) */
    if (tex) todos.forEach((b, k) => { if (b.so) J.chamas.push({base:new T.Vector3(b.x, b.y, b.z), fase:k * 1.9 + b.z * .37}); });
    const bs = todos.filter(b => !b.so); if (!bs.length) return;
    const n = um.attributes.position.count, pos = new Float32Array(n * 3 * bs.length), nor = new Float32Array(n * 3 * bs.length), col = new Float32Array(n * 3 * bs.length);
    const cp = new Float32Array(dI.length * 3 * bs.length), cc = new Float32Array(dI.length * 3 * bs.length);
    bs.forEach((b, k) => {
      /* alças para os lados e duas pernas para a frente (como na pintura) */
      const P = um.attributes.position.array;
      for (let i = 0; i < n; i++){ const o = (k * n + i) * 3; pos[o] = b.x + P[i * 3]; pos[o + 1] = b.y + P[i * 3 + 1]; pos[o + 2] = b.z + P[i * 3 + 2]; }
      nor.set(um.attributes.normal.array, k * n * 3); col.set(um.attributes.color.array, k * n * 3);
      for (let i = 0; i < dI.length; i++){ const vi = dI[i], o = (k * dI.length + i) * 3, c = vi === 0 ? quente : frio;
        cp[o] = b.x + dP.getX(vi); cp[o + 1] = b.y + dP.getY(vi); cp[o + 2] = b.z + dP.getZ(vi); cc[o] = c.r; cc[o + 1] = c.g; cc[o + 2] = c.b; }
      /* fogo: duas camadas da pintura (uma espelhada) que se revezam, o halo e três fagulhas — desenhados juntos (a3dFogoJunto) */
      if (tex) J.chamas.push({base:new T.Vector3(b.x, b.y, b.z), fase:k * 1.9 + b.z * .37});
    });
    a3dLinear(cc);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.Mesh(g, matB); m.castShadow = true; J.cena.add(m); J.braseiros3d.push(m);
    const gc = new T.BufferGeometry(); gc.setAttribute('position', new T.BufferAttribute(cp, 3)); gc.setAttribute('color', new T.BufferAttribute(cc, 3));
    const mc = new T.Mesh(gc, matC); J.cena.add(mc); J.brasas3d.push(mc);
  });
  um.dispose(); disco.dispose();
  if (tex && J.chamas.length) a3dFogoJunto(J, T, tex, brilho);
  a3dChamasPasso(J, 0);
}
/* v0.18.2 (PDF §13): antes, cada chama eram 6 sprites (2 camadas, halo e 3 fagulhas) e cada sprite uma chamada de
   desenho. Agora o fogo de TODOS os braseiros são duas malhas — camadas (mistura normal) e brilho (halo + fagulhas,
   aditiva) — com quadros que viram para a câmera no shader. A tremulação, a subida das fagulhas e o corte por distância
   (A3D_LONGE) são as mesmas contas de antes, feitas na placa a partir do tempo. */
const A3D_FOGO_VS = `attribute vec2 aCanto;
attribute vec3 aInfo;
uniform float uT, uCam, uAtras, uChama, uFagulha;
uniform vec2 uFogo;
varying float vOp;
varying vec3 vTinta;
`;
const A3D_FOGO_PROJ = `
  float f = aInfo.x, tipo = aInfo.y, idx = aInfo.z, d = position.z - uCam;
  float perto = step(-uAtras, d) * step(d, uChama);
  vec3 c = position; vec2 tam = vec2(0.0), ancora = vec2(.5); vOp = 1.0; vTinta = vec3(1.0);
  if (tipo < 1.5){                                   /* camadas do fogo: altura e largura pulsam, as duas trocam de peso */
    float alto = 1.0 + .1 * sin(uT * 8.3 + f) + .06 * sin(uT * 13.1 + f * 2.3);
    float larg = 1.0 - .05 * sin(uT * 8.3 + f) + .03 * sin(uT * 5.2 + f);
    float p = .5 + .5 * sin(uT * 2.7 + f);
    if (tipo < .5){ tam = vec2(uFogo.x * larg, uFogo.y * alto); vOp = .45 + .55 * p; }
    else { tam = vec2(uFogo.x * (2.0 - larg) * .96, uFogo.y * (2.0 - alto) * .98); vOp = .45 + .55 * (1.0 - p); }
    c.y += 1.0; ancora = vec2(.5, .06); tam *= perto;
  } else if (tipo < 2.5){                            /* halo */
    c.y += 1.25; tam = vec2(1.7) * perto; vOp = .3 + .1 * sin(uT * 7.0 + f) + .05 * sin(uT * 17.0 + f);
  } else {                                           /* fagulha: sobe, balança e some encolhendo */
    float u = fract(uT * .55 + f * .13 + idx / 3.0);
    c += vec3(sin(uT * 2.3 + idx * 2.1 + f) * .16 * u, 1.15 + u * 1.5, cos(uT * 1.7 + idx + f) * .1 * u);
    float k = .085 * (1.0 - u) * (u < .08 ? u / .08 : 1.0);
    tam = vec2(k) * step(-6.0, d) * step(d, uFagulha); vTinta = vec3(1.0, .69, .376);
  }
  vec4 mvPosition = modelViewMatrix * vec4(c, 1.0);
  mvPosition.xy += (aCanto - ancora) * tam;
  gl_Position = projectionMatrix * mvPosition;
`;
function a3dFogoJunto(J, T, tex, brilho){
  const A = A3D_ADERECO, L = A3D_LONGE;
  const U = {uT:{value:0}, uCam:{value:0}, uFogo:{value:new T.Vector2(A.fogoLarg, A.fogoAlt)}, uAtras:{value:L.atras}, uChama:{value:L.chama}, uFagulha:{value:L.fagulha}};
  const malha = (quads, mat) => {   /* quads: [chama, tipo (0/1 camadas, 2 halo, 3 fagulha), índice, espelhada] */
    const q = quads.length, pos = new Float32Array(q * 12), canto = new Float32Array(q * 8), uv = new Float32Array(q * 8), info = new Float32Array(q * 12), ind = [];
    quads.forEach(([c, tipo, i, esp], k) => {
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([cx, cy], v) => { const o = k * 4 + v;
        pos.set([c.base.x, c.base.y, c.base.z], o * 3); canto.set([cx, cy], o * 2); uv.set([esp ? 1 - cx : cx, cy], o * 2); info.set([c.fase, tipo, i], o * 3); });
      ind.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('aCanto', new T.BufferAttribute(canto, 2)); g.setAttribute('aInfo', new T.BufferAttribute(info, 3)); g.setIndex(ind);
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = A3D_FOGO_VS + sh.vertexShader.replace('#include <project_vertex>', A3D_FOGO_PROJ);
      sh.fragmentShader = `varying float vOp;
varying vec3 vTinta;
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  diffuseColor.rgb *= vTinta; diffuseColor.a *= vOp;`); };
    const m = new T.Mesh(g, mat); m.frustumCulled = false; J.cena.add(m); return m; };
  const camadas = [], luz = [];
  J.chamas.forEach(c => { camadas.push([c, 0, 0, false], [c, 1, 0, true]); luz.push([c, 2, 0, false], [c, 3, 0, false], [c, 3, 1, false], [c, 3, 2, false]); });
  J.fogo3d = {U,
    camadas:malha(camadas, new T.MeshBasicMaterial({map:tex, transparent:true, depthWrite:false, side:T.DoubleSide})),
    brilho:malha(luz, new T.MeshBasicMaterial({map:brilho, transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending}))};
}
/* chamas tremulando (as contas estão no shader, A3D_FOGO_PROJ): aqui só o tempo e a câmera */
function a3dChamasPasso(J, dt){
  const F = J.fogo3d; if (!F) return;
  F.U.uT.value = J.tempo || 0; if (J.cam) F.U.uCam.value = J.cam.position.z;
}

/* ---- v0.18.2 (PDF §13: LOD e controle de efeitos) ----
   As peças fundidas por trecho (colunas, braseiros, brasas, pórticos, portões) não saem da vista sozinhas: cada malha
   cobre um trecho comprido e o recorte da câmera nunca a descarta. Aqui, a cada quadro desenhado, o que está a mais de
   A3D_LONGE.frente metros à frente da câmera (a névoa chega ao máximo a 89 m) ou mais de A3D_LONGE.atras metros
   atrás dela (a câmera sempre olha escada acima) não é desenhado. Medido na linha de base: ~250 chamadas de desenho e
   ~210 mil triângulos por quadro, todos desenhados mesmo longe (tools/medir-desempenho.ps1). */
const A3D_LONGE = {frente:89, atras:12, chama:65, fagulha:35};   /* metros; no modo leve o limite é 60 m */
function a3dLonge(J){
  const cam = J.cam && J.cam.position; if (!cam) return;
  const alcance = J.mundo ? (J.leve ? 82 : 128) : J.leve || J.movel ? 60 : A3D_LONGE.frente;   /* v1.50: com horizonte à vista, nada surge do nada */
  if(J.movel && J.h){
    J.cam.updateMatrixWorld();
    a3Detalhe(J,J.h);
    for(const h of J.aliados||[])a3Detalhe(J,h);
  }
  if(J.solar?.ativo)return;
  for(const s of J.seg||[]){
    const ver=s.z1>cam.z-12 && s.z0<cam.z+alcance;
    if(s.degraus)s.degraus.visible=s.base.visible=ver;
    if(s.patamar)s.patamar.visible=s.borda.visible=ver;
  }
  J.atualizaVale?.(cam.z);
  if(J.terreno)for(const m of J.terreno){
    const {zA,passo,nz,linha}=m.userData.faixas;
    const ini=Math.max(0,Math.floor((cam.z-zA-36)/passo));
    const fim=Math.min(nz,Math.ceil((cam.z-zA+(J.leve?94:155))/passo));
    m.geometry.setDrawRange(ini*linha,Math.max(0,fim-ini)*linha);
  }
  if (!J.longe){
    J.longe = [];
    const reg = o => { if (!o) return; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) J.longe.push({o, z0:b.min.z, z1:b.max.z}); };
    (J.setores || []).forEach(reg);
    (J.colunas3d || []).forEach(reg); (J.braseiros3d || []).forEach(reg); (J.brasas3d || []).forEach(reg);
    (J.mundo && J.mundo.blocos || []).forEach(b => J.longe.push(b)); (J.porticos || []).forEach(p => reg(p.m)); (J.portoes || []).forEach(p => reg(p.grp)); (J.templo3d || []).forEach(reg); (J.raiosSol || []).forEach(reg);
  }
  for (const L of J.longe){
    const fora = L.z1 < cam.z - A3D_LONGE.atras || L.z0 > cam.z + alcance;
    if (fora){ if (L.o.visible){ L.o.visible = false; L.o.userData.longe = true; } }
    else if (L.o.userData.longe){ L.o.visible = true; L.o.userData.longe = false; }
  }
}
