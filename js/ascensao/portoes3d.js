/* =========================================================
   PORTÕES 3D (v0.18) — geometria de verdade nas arenas da Ascensão (desenho original):
   - ENTRADA de cada patamar: pórtico aberto — duas colunas caneladas, arquitrave, friso, cornija e frontão com um
     medalhão de bronze. Sem portas: a câmera fica atrás do Hades e passaria por elas fechadas.
   - SAÍDA: o mesmo pórtico com PORTAS DE BRONZE de duas folhas (molduras, almofadas, cravos e argola) e muros dos
     lados. Enquanto o patamar não é vencido, a fresta brilha com o selo de runas; vencida a onda, o selo se apaga e as
     folhas abrem para fora, pesadas, com poeira e tremor. O templo final não tem portão de saída.
   - O vão é mais alto que a câmera (a viga começa a 7,3 m), então ela passa por baixo sem atravessar nada.
   - Colunas e muros barram o Hades (círculos e limite simples, sem física).
   Pedra numa malha só (uma chamada de desenho para todos os portões); cada folha de bronze é uma malha que gira.
   ========================================================= */
const A3D_PORTAO = {vao:2.7, colX:3.2, altViga:7.3, abre:1.62, durAbre:1.9, corPedra:0xd6c9ae, corFriso:0xa89a80, bronze:0x4c3420, bronzeClaro:0x8a6434, ouro:0xc49a4a, runas:0x66d6c2,
  argamassa:0x7a6e5c, fiadas:5, junta:.05};   /* muros de cantaria: cor das juntas, número de fiadas e largura da junta (m) */
/* ruído fixo em [0, 1) — mesmo resultado a cada partida (sem Math.random) */
const a3dHash2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
function a3dPortoes(J, T){
  const P = A3D_PORTAO, pecas = [], mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  const cor = c => new T.Color(c);
  const peca = (lista, g, x, y, z, c, o = {}) => { e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e);
    lista.push({g, m:new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), cor:cor(c), escurece:o.escurece, plano:o.plano}); };
  /* fuste canelado: 20 caneluras rasas (o raio varia com o ângulo), um pouco mais fino no alto */
  const fuste = (() => { const g = new T.CylinderGeometry(.4, .46, 1, 40, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 - .055 * Math.pow(.5 + .5 * Math.cos(a * 20), 2); p.setX(i, x * f); p.setZ(i, z * f); }
    g.computeVertexNormals(); return g; })();
  const caixa = new T.BoxGeometry(1, 1, 1), cil = new T.CylinderGeometry(1, 1, 1, 28), tri = (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.lineTo(-.5, 0);
    const g = new T.ExtrudeGeometry(s, {depth:1, bevelEnabled:false}); g.translate(0, 0, -.5); return g; })();
  const disco = new T.CylinderGeometry(1, 1, 1, 32), argola = new T.TorusGeometry(.3, .055, 8, 24), equino = new T.CylinderGeometry(.62, .44, .32, 28);
  J.portoes = []; J.colisores = J.colisores || [];
  /* pórtico (colunas + entablamento + frontão) em (0, y, z): malha própria, que some quando a câmera chega perto
     da altura da viga (ela sobe com a escada e passaria por dentro do entablamento) */
  J.porticos = [];
  const portico = (y0, z, colide) => {
    const pecas = [], y = 0;
    for (const lado of [-1, 1]){
      const x = lado * P.colX, esc = {y0:y, y1:y + 1.6, forca:.35};
      peca(pecas, caixa, x, y + .18, z, P.corPedra, {sx:1.2, sy:.36, sz:1.2, escurece:esc});                 /* plinto */
      peca(pecas, cil, x, y + .47, z, P.corPedra, {sx:.56, sy:.22, sz:.56, escurece:esc});                     /* toro da base */
      peca(pecas, fuste, x, y + .58 + 6.22 / 2, z, P.corPedra, {sy:6.22, escurece:esc});                       /* fuste */
      peca(pecas, equino, x, y + 6.96, z, P.corPedra);                                                         /* equino */
      peca(pecas, caixa, x, y + 7.2, z, P.corPedra, {sx:1.34, sy:.2, sz:1.34});                                /* ábaco */
      if (colide) J.colisores.push({x, z, r:.62});   /* na saída, muro e colunas viram uma linha só (a3dColidirPortoes) */
    }
    const larg = 2 * P.colX + 1.4;
    peca(pecas, caixa, 0, y + P.altViga + .38, z, P.corPedra, {sx:larg, sy:.76, sz:1.24});                     /* arquitrave */
    peca(pecas, caixa, 0, y + P.altViga + 1.03, z, P.corFriso, {sx:larg - .1, sy:.54, sz:1.16});               /* friso */
    for (let i = -5; i <= 5; i++) peca(pecas, caixa, i * (larg - .6) / 10, y + P.altViga + 1.03, z - .6, P.corPedra, {sx:.26, sy:.5, sz:.1});   /* tríglifos */
    peca(pecas, caixa, 0, y + P.altViga + 1.4, z, P.corPedra, {sx:larg + .4, sy:.2, sz:1.42});                 /* cornija */
    peca(pecas, tri, 0, y + P.altViga + 1.5, z, P.corPedra, {sx:larg + .3, sy:1.3, sz:1.2});                    /* frontão */
    peca(pecas, tri, 0, y + P.altViga + 1.62, z - .1, P.corFriso, {sx:larg - .9, sy:.98, sz:1.1});             /* tímpano (recuado) */
    peca(pecas, disco, 0, y + P.altViga + 2.0, z - .69, P.ouro, {rx:Math.PI / 2, sx:.34, sy:.08, sz:.34});    /* medalhão */
    const m = new T.Mesh(a3dJuntar(T, pecas), new T.MeshLambertMaterial({vertexColors:true}));
    m.position.y = y0; m.castShadow = true; m.receiveShadow = true; J.cena.add(m);
    J.porticos.push({m, y:y0, z});
  };
  /* v0.18.2: almofada da porta com BISEL (as bordas inclinadas pegam a luz como bronze trabalhado); uma forma por tamanho */
  const almofadas = {}, almofada = (w, h) => almofadas[w + 'x' + h] || (almofadas[w + 'x' + h] = (() => {
    const b = .07, s = new T.Shape(), x = w / 2 - b, y = h / 2 - b;
    s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
    const g = new T.ExtrudeGeometry(s, {depth:.16, bevelEnabled:true, bevelThickness:.06, bevelSize:b, bevelSegments:2, curveSegments:1});
    g.translate(0, 0, -.08); return g; })());
  /* folha de bronze: dobradiça em x = 0, a folha vai para -x (dir = 1) ou +x (dir = -1) */
  const folha = dir => {
    const fp = [], L = P.vao, A = 6.95, cx = -dir * L / 2, esc = {y0:0, y1:1.4, forca:.3};
    peca(fp, caixa, cx, A / 2, 0, P.bronze, {sx:L, sy:A, sz:.22, escurece:esc});
    peca(fp, caixa, cx, A - .12, 0, P.bronzeClaro, {sx:L, sy:.24, sz:.32}); peca(fp, caixa, cx, .12, 0, P.bronzeClaro, {sx:L, sy:.24, sz:.32});
    peca(fp, caixa, -dir * .12, A / 2, 0, P.bronzeClaro, {sx:.24, sy:A, sz:.32}); peca(fp, caixa, -dir * (L - .1), A / 2, 0, P.bronzeClaro, {sx:.2, sy:A, sz:.32});
    [2.35, 4.6].forEach(y => peca(fp, caixa, cx, y, 0, P.bronzeClaro, {sx:L, sy:.16, sz:.3}));
    [[1.2, 1.7], [3.48, 1.85], [5.76, 1.95]].forEach(([y, h]) => {
      peca(fp, almofada(L - .62, h - .5), cx, y, 0, 0x5e4226);                                                  /* almofada */
      peca(fp, disco, cx, y, 0, P.ouro, {rx:Math.PI / 2, sx:.26, sy:.36, sz:.26});                              /* cravo central */
      for (const k of [-1, 1]) for (const j of [-1, 1]) peca(fp, disco, cx + k * (L / 2 - .5), y + j * (h / 2 - .35), 0, P.ouro, {rx:Math.PI / 2, sx:.07, sy:.34, sz:.07});
    });
    for (const zf of [-.2, .2]) peca(fp, argola, -dir * (L - .42), 3.4, zf, P.ouro);                              /* argolas (dos dois lados) */
    const g = a3dJuntar(T, fp), m = new T.Mesh(g, new T.MeshPhongMaterial({vertexColors:true, shininess:40, specular:0x7a5a2c}));
    m.castShadow = true; m.receiveShadow = true; return m;
  };
  const selo = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, 'rgba(102,214,194,0)'); gr.addColorStop(.5, 'rgba(190,255,240,1)'); gr.addColorStop(1, 'rgba(102,214,194,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
    const t = new T.CanvasTexture(c); return t; })();
  for (const s of J.seg){
    if (s.t !== 'arena') continue;
    portico(s.y, s.z0, true);
    if (s.onda && s.onda.chefe) continue;
    const z = s.z1; portico(s.y, z, false);
    /* muros dos lados da saída (v0.18.2): CANTARIA — fiadas desencontradas de blocos com juntas de argamassa, cada
       bloco num tom e numa saliência um pouco diferentes (ruído fixo: igual em toda partida), sobre um rodapé e com
       cornija em degraus. Antes era um bloco liso. */
    for (const lado of [-1, 1]){
      const x0 = P.colX + .62, x1 = s.meia + .3, w = x1 - x0, xm = lado * (x0 + w / 2), esc = {y0:s.y, y1:s.y + 1.6, forca:.45};
      peca(pecas, caixa, xm, s.y + 1.7, z, P.argamassa, {sx:w - .04, sy:2.7, sz:.6});                                   /* miolo: aparece nas juntas */
      peca(pecas, caixa, xm, s.y + .19, z, P.corFriso, {sx:w + .08, sy:.38, sz:.9, escurece:esc});                      /* rodapé */
      const hf = (3.02 - .38) / P.fiadas;
      for (let f = 0; f < P.fiadas; f++){
        const yc = s.y + .38 + (f + .5) * hf;
        for (let xa = 0, b = 0; xa < w - .01; b++){
          let len = b === 0 && f % 2 ? .62 : 1.05 + .45 * a3dHash2(f + lado * 7, b + z);
          if (w - xa - len < .4) len = w - xa;                                                                         /* sem lasca no fim */
          const k = .88 + .16 * a3dHash2(b * 3.1 + z, f * 5.7 + lado), c = new T.Color(P.corPedra).multiplyScalar(k);
          peca(pecas, caixa, lado * (x0 + xa + len / 2), yc, z, c, {sx:len - P.junta, sy:hf - P.junta, sz:.7 + .05 * a3dHash2(b + lado, f * 2.3 + z), escurece:esc});
          xa += len;
        }
      }
      peca(pecas, caixa, xm, s.y + 3.07, z, P.corFriso, {sx:w + .04, sy:.1, sz:.8});                                    /* cornija: filete */
      peca(pecas, caixa, xm, s.y + 3.21, z, P.corPedra, {sx:w + .12, sy:.18, sz:.94});                                  /*          corona */
      peca(pecas, caixa, xm, s.y + 3.34, z, P.corFriso, {sx:w + .06, sy:.08, sz:.84});                                  /*          capa */
    }
    const grp = new T.Group(); grp.position.set(0, s.y, z);
    const fE = folha(1), fD = folha(-1); fE.position.x = P.vao; fD.position.x = -P.vao; grp.add(fE, fD);
    const brilho = new T.Mesh(new T.PlaneGeometry(.5, 6.6), new T.MeshBasicMaterial({map:selo, color:P.runas, transparent:true, opacity:.8, depthWrite:false, blending:T.AdditiveBlending}));
    brilho.position.set(0, 3.45, -.2); brilho.rotation.y = Math.PI; grp.add(brilho);
    const runa = new T.Mesh(new T.RingGeometry(.75, .9, 40), new T.MeshBasicMaterial({color:P.runas, transparent:true, opacity:.7, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide}));
    runa.position.set(0, 3.45, -.2); grp.add(runa);
    J.cena.add(grp);
    const pt = {s, grp, fE, fD, brilho, runa, k:0, abrindo:false};
    s.portao = pt; J.portoes.push(pt);
  }
  const malha = new T.Mesh(a3dJuntar(T, pecas), new T.MeshLambertMaterial({vertexColors:true}));   /* muros */
  malha.castShadow = true; malha.receiveShadow = true; J.cena.add(malha); J.malhaPortoes = malha;
  [fuste, caixa, cil, tri, disco, argola, equino, ...Object.values(almofadas)].forEach(g => g.dispose());
}
/* por quadro: selo pulsa (mais forte com a arena fechada); vencido o patamar, as folhas abrem */
function a3dPortoesPasso(J, dt){
  if (!J.portoes) return;
  const P = A3D_PORTAO, cam = J.cam && J.cam.position;
  /* pórtico perto da câmera: some aos poucos para não tapar a tela */
  if (cam) for (const o of J.porticos || []){
    const dz = o.z - cam.z, alto = cam.y > o.y + 4.4 || Math.abs(cam.x) > P.colX - .9;
    /* câmera alta (na altura da viga): some de 8 m a 1,5 m. Baixa (paisagem): as colunas ficam translúcidas (até 25%)
       de 9 m a 3 m, para não esconder monstros nas laterais da arena */
    const q = v => Math.max(0, Math.min(1, v));
    const op = dz < -1.5 || dz > (alto ? 8 : 9) ? 1 : alto ? q((dz - 1.5) / 6.5) : .25 + .75 * q((dz - 3) / 6), mt = o.m.material, tr = op < .99;
    o.m.visible = op > .02; mt.opacity = op;
    if (mt.transparent !== tr){ mt.transparent = tr; mt.depthWrite = !tr; mt.needsUpdate = true; }
  }
  for (const p of J.portoes){
    if (!p.abrindo && p.s.feita){ p.abrindo = true; p.t = 0;
      if (typeof som === 'function') som('pesado');
      if (Math.abs(J.h.z - p.s.z1) < 30){ a3dTremor(J, .22); if (typeof a3dPoeira === 'function') a3dPoeira(J, 0, p.s.z1 + .2, 10, .8, {cor:0x6b5a4a, sobe:1.2}); } }
    if (p.abrindo && p.k < 1){ p.t += dt; const u = Math.min(1, p.t / P.durAbre);
      /* folha pesada: começa devagar, embala e assenta com um pequeno repique */
      p.k = u < .85 ? .97 * (u / .85) * (u / .85) * (3 - 2 * (u / .85)) : .97 + .03 * Math.sin((u - .85) / .15 * Math.PI * .5);
      if (u >= 1) p.k = 1;
      p.fE.rotation.y = P.abre * p.k; p.fD.rotation.y = -P.abre * p.k; }
    const fechada = J.arenaFechada === p.s, base = p.abrindo ? Math.max(0, 1 - p.t * 2.5) : fechada ? .75 + .25 * Math.sin(J.tempo * 5) : .35 + .1 * Math.sin(J.tempo * 2);
    p.brilho.material.opacity = base; p.runa.material.opacity = base * .9; p.runa.rotation.z += dt * (fechada ? 1.2 : .3);
    p.brilho.visible = p.runa.visible = base > .01;
  }
}
/* colunas e muros barram o Hades. Entrada: cada coluna é um círculo (empurra para fora). Saída: fora do vão, uma
   linha 1 m à frente do portão (cobre colunas e muros) com FUNIL — empurrar contra ela desliza o Hades para o vão, então
   quem anda reto (e o AUTO) não trava; no vão, as folhas fechadas barram até abrirem. */
function a3dColidirPortoes(J, H){
  if (!J.colisores) return;
  for (const c of J.colisores){ const dx = H.x - c.x, dz = H.z - c.z, d = Math.hypot(dx, dz), m = c.r + .38;
    if (d < m && d > 1e-4){ H.x = c.x + dx / d * m; H.z = c.z + dz / d * m; } }
  for (const p of J.portoes || []){ const z = p.s.z1, lim = A3D_PORTAO.vao - .5;
    if (H.z > z + .4) continue;
    if (Math.abs(H.x) > lim && H.z > z - .7) H.x = Math.sign(H.x) * lim;   /* já dentro do vão: as colunas são as paredes */
    else if (Math.abs(H.x) > lim && H.z > z - 1){
      const em = H.z - (z - 1); H.z = z - 1;
      if (p.k >= .55) H.x -= Math.sign(H.x) * Math.min(Math.abs(H.x) - lim + .02, em * 1.6 + .03);
    } else if (p.k < .55 && H.z > z - .55) H.z = z - .55;
  }
}
