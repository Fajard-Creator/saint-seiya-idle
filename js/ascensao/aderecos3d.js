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
  const mat = new T.MeshLambertMaterial({vertexColors:true});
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
  const perna = new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.08, .76, 0), new T.Vector3(.2, .6, 0), new T.Vector3(.15, .36, 0), new T.Vector3(.21, .15, 0), new T.Vector3(.31, .05, 0)]), 10, .028, 5);
  const pe = new T.SphereGeometry(.055, 7, 5);
  for (let k = 0; k < 3; k++){ const a = k * 2 * Math.PI / 3 + Math.PI / 6;
    peca(perna, 0, 0, 0, A.bronze, {ry:a});
    peca(pe, Math.cos(a) * .33, .035, -Math.sin(a) * .33, A.bronzeClaro, {ry:a, sx:1.5, sy:.7, sz:1}); }   /* pés de garra */
  peca(new T.TorusGeometry(.16, .02, 5, 18), 0, .36, 0, A.bronzeClaro, {rx:Math.PI / 2});                    /* anel que prende as pernas */
  peca(new T.CylinderGeometry(.06, .1, .1, 12), 0, .73, 0, A.bronzeClaro);                                    /* encaixe da bacia */
  const perfil = [[.01, .74], [.12, .75], [.22, .79], [.3, .85], [.355, .93], [.385, 1], [.395, 1.06]].map(([r, y]) => new T.Vector2(r, y));
  peca(new T.LatheGeometry(perfil, 22), 0, 0, 0, A.bronze, {escurece:{y0:.74, y1:1.02, forca:.35}});        /* bacia */
  peca(new T.CylinderGeometry(.394, .376, .07, 22, 1, true), 0, .965, 0, A.bronzeClaro);                      /* faixa de meandro */
  peca(new T.TorusGeometry(.395, .022, 5, 24), 0, 1.06, 0, A.bronzeClaro, {rx:Math.PI / 2});                  /* borda */
  const alca = new T.TorusGeometry(.085, .017, 5, 10, Math.PI * 1.3);
  peca(alca, .45, .99, 0, A.bronzeClaro, {rz:-.65 * Math.PI}); peca(alca, -.45, .99, 0, A.bronzeClaro, {rz:.35 * Math.PI});   /* alças */
  const um = a3dJuntar(T, pecas);
  /* brasas: disco com o centro claro e a borda escura */
  const disco = new T.CircleGeometry(.38, 20); disco.rotateX(-Math.PI / 2); disco.translate(0, 1.035, 0);
  const dP = disco.attributes.position, dI = disco.index.array, quente = new T.Color(0xffc060), frio = new T.Color(0x8a1e08);
  /* junta um braseiro por posição, por trecho */
  const matB = new T.MeshPhongMaterial({vertexColors:true, shininess:48, specular:0x8a6236, side:T.DoubleSide}), matC = new T.MeshBasicMaterial({vertexColors:true});
  const tex = a3dTexFogo(T, imgFogo), brilho = a3dTexBrilho(T, [[0, 'rgba(255,170,70,1)'], [.4, 'rgba(255,90,30,.45)'], [1, 'rgba(120,20,10,0)']]);
  const matFag = new T.SpriteMaterial({map:brilho, color:0xffb060, transparent:true, depthWrite:false, blending:T.AdditiveBlending});
  J.chamas = []; J.braseiros3d = []; J.brasas3d = [];
  const porTrecho = new Map(); lista.forEach(b => { const l = porTrecho.get(b.s) || []; l.push(b); porTrecho.set(b.s, l); });
  porTrecho.forEach(bs => {
    const n = um.attributes.position.count, pos = new Float32Array(n * 3 * bs.length), nor = new Float32Array(n * 3 * bs.length), col = new Float32Array(n * 3 * bs.length);
    const cp = new Float32Array(dI.length * 3 * bs.length), cc = new Float32Array(dI.length * 3 * bs.length);
    bs.forEach((b, k) => {
      /* alças para os lados e duas pernas para a frente (como na pintura) */
      const P = um.attributes.position.array;
      for (let i = 0; i < n; i++){ const o = (k * n + i) * 3; pos[o] = b.x + P[i * 3]; pos[o + 1] = b.y + P[i * 3 + 1]; pos[o + 2] = b.z + P[i * 3 + 2]; }
      nor.set(um.attributes.normal.array, k * n * 3); col.set(um.attributes.color.array, k * n * 3);
      for (let i = 0; i < dI.length; i++){ const vi = dI[i], o = (k * dI.length + i) * 3, c = vi === 0 ? quente : frio;
        cp[o] = b.x + dP.getX(vi); cp[o + 1] = b.y + dP.getY(vi); cp[o + 2] = b.z + dP.getZ(vi); cc[o] = c.r; cc[o + 1] = c.g; cc[o + 2] = c.b; }
      /* fogo: duas camadas da pintura (uma espelhada) que se revezam, e o halo */
      if (tex){ const mk = () => { const s = new T.Sprite(new T.SpriteMaterial({map:tex, transparent:true, depthWrite:false, side:T.DoubleSide})); s.center.set(.5, .06); s.position.set(b.x, b.y + 1.0, b.z); J.cena.add(s); return s; };
        const ch = {a:mk(), b:mk(), fase:k * 1.9 + b.z * .37}; ch.b.material.opacity = .5;
        const h = new T.Sprite(new T.SpriteMaterial({map:brilho, transparent:true, depthWrite:false, blending:T.AdditiveBlending, opacity:.4})); h.position.set(b.x, b.y + 1.25, b.z); h.scale.set(1.7, 1.7, 1); J.cena.add(h); ch.halo = h;
        /* fagulhas: sobem do fogo, balançam e somem encolhendo (um material só para todas) */
        ch.fag = [0, 1, 2].map(i => { const f = new T.Sprite(matFag); f.position.set(b.x, b.y + 1.1, b.z); f.scale.set(.001, .001, 1); J.cena.add(f); return f; });
        ch.base = new T.Vector3(b.x, b.y, b.z);
        J.chamas.push(ch); }
    });
    a3dLinear(cc);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.Mesh(g, matB); m.castShadow = true; J.cena.add(m); J.braseiros3d.push(m);
    const gc = new T.BufferGeometry(); gc.setAttribute('position', new T.BufferAttribute(cp, 3)); gc.setAttribute('color', new T.BufferAttribute(cc, 3));
    const mc = new T.Mesh(gc, matC); J.cena.add(mc); J.brasas3d.push(mc);
  });
  um.dispose(); disco.dispose();
  a3dChamasPasso(J, 0);
}
/* chamas tremulando: altura e largura pulsam, as duas camadas trocam de peso (o fogo "muda de forma") */
function a3dChamasPasso(J, dt){
  if (!J.chamas || !J.chamas.length) return;
  const t = J.tempo || 0, A = A3D_ADERECO, cam = J.cam && J.cam.position;
  for (const c of J.chamas){
    /* v0.18.2: cada sprite é uma chamada de desenho — longe (a névoa já apagou) eles não são desenhados */
    if (cam){ const d = c.a.position.z - cam.z, perto = d > -A3D_LONGE.atras && d < A3D_LONGE.chama, fag = d > -6 && d < A3D_LONGE.fagulha;
      c.a.visible = c.b.visible = c.halo.visible = perto; if (c.fag) c.fag.forEach(f => { f.visible = fag; }); }
    if (cam && Math.abs(c.a.position.z - cam.z) > 60) continue;
    const f = c.fase, alto = 1 + .1 * Math.sin(t * 8.3 + f) + .06 * Math.sin(t * 13.1 + f * 2.3), larg = 1 - .05 * Math.sin(t * 8.3 + f) + .03 * Math.sin(t * 5.2 + f);
    const p = .5 + .5 * Math.sin(t * 2.7 + f);
    c.a.scale.set(A.fogoLarg * larg, A.fogoAlt * alto, 1); c.b.scale.set(-A.fogoLarg * (2 - larg) * .96, A.fogoAlt * (2 - alto) * .98, 1);
    c.a.material.opacity = .45 + .55 * p; c.b.material.opacity = .45 + .55 * (1 - p);
    c.halo.material.opacity = .3 + .1 * Math.sin(t * 7 + f) + .05 * Math.sin(t * 17 + f);
    if (c.fag) c.fag.forEach((s, i) => { const u = (t * .55 + f * .13 + i / 3) % 1;
      s.position.set(c.base.x + Math.sin(t * 2.3 + i * 2.1 + f) * .16 * u, c.base.y + 1.15 + u * 1.5, c.base.z + Math.cos(t * 1.7 + i + f) * .1 * u);
      const k = .085 * (1 - u) * (u < .08 ? u / .08 : 1); s.scale.set(k, k, 1); });
  }
}

/* ---- v0.18.2 (PDF §13: LOD e controle de efeitos) ----
   As peças fundidas por trecho (colunas, braseiros, brasas, pórticos, portões) não saem da vista sozinhas: cada malha
   cobre um trecho comprido e o recorte da câmera nunca a descarta. Aqui, a cada quadro desenhado, o que está a mais de
   A3D_LONGE.frente metros à frente da câmera (a névoa apaga tudo antes de 145 m) ou mais de A3D_LONGE.atras metros
   atrás dela (a câmera sempre olha escada acima) não é desenhado. Medido na linha de base: ~250 chamadas de desenho e
   ~210 mil triângulos por quadro, todos desenhados mesmo longe (tools/medir-desempenho.ps1). */
const A3D_LONGE = {frente:150, atras:20, chama:100, fagulha:35};   /* metros; a névoa vai de 22 a 145 m */
function a3dLonge(J){
  const cam = J.cam && J.cam.position; if (!cam) return;
  if (!J.longe){
    J.longe = [];
    const reg = o => { if (!o) return; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) J.longe.push({o, z0:b.min.z, z1:b.max.z}); };
    (J.colunas3d || []).forEach(reg); (J.braseiros3d || []).forEach(reg); (J.brasas3d || []).forEach(reg);
    (J.porticos || []).forEach(p => reg(p.m)); (J.portoes || []).forEach(p => reg(p.grp));
  }
  for (const L of J.longe){
    const fora = L.z1 < cam.z - A3D_LONGE.atras || L.z0 > cam.z + A3D_LONGE.frente;
    if (fora){ if (L.o.visible){ L.o.visible = false; L.o.userData.longe = true; } }
    else if (L.o.userData.longe){ L.o.visible = true; L.o.userData.longe = false; }
  }
}
