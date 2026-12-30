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
const A3D_PORTAO = {folhaAntes:4.6, folhaDepois:.6, vao:2.7, colX:3.2, altViga:7.3, abre:1.62, durAbre:1.9, corPedra:0xd6c9ae, corFriso:0xa89a80, bronze:0x4c3420, bronzeClaro:0x8a6434, ouro:0xc49a4a, runas:0xc8405a,
  argamassa:0x7a6e5c, fiadas:5, junta:.05,   /* muros de cantaria: cor das juntas, número de fiadas e largura da junta (m) */
  reflexo:.55};   /* v0.22.1: quanto o bronze das folhas reflete o ambiente pintado */
/* ruído fixo em [0, 1) — mesmo resultado a cada partida (sem Math.random) */
const a3dHash2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
function a3dPortoes(J, T){
  const P = A3D_PORTAO, pecas = [], mt = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  const cor = c => new T.Color(c);
  const peca = (lista, g, x, y, z, c, o = {}) => { e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e);
    lista.push({g, m:new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)), cor:cor(c), escurece:o.escurece, plano:o.plano}); };
  /* fuste canelado: 20 caneluras rasas (o raio varia com o ângulo), um pouco mais fino no alto */
  const fuste = (() => { const g = new T.CylinderGeometry(.4, .46, 1, 40, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), f = 1 - .055 * Math.pow(.5 + .5 * Math.cos(a * 20), 2); p.setX(i, x * f); p.setZ(i, z * f); }
    g.computeVertexNormals(); return g; })();
  const caixa = new T.BoxGeometry(1, 1, 1), cil = new T.CylinderGeometry(1, 1, 1, 18), tri = (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.lineTo(-.5, 0);
    const g = new T.ExtrudeGeometry(s, {depth:1, bevelEnabled:false}); g.translate(0, 0, -.5); return g; })();
  const disco = new T.CylinderGeometry(1, 1, 1, 20), argola = new T.TorusGeometry(.3, .055, 6, 18), equino = new T.CylinderGeometry(.62, .44, .32, 18);
  J.portoes = []; J.colisores = J.colisores || [];
  /* pórtico (colunas + entablamento + frontão) em (0, y, z): malha própria, que some quando a câmera chega perto
     da altura da viga (ela sobe com a escada e passaria por dentro do entablamento) */
  // A gola e os filetes usam o mesmo lote dos fustes, sem novos materiais.
  const gola = new T.CylinderGeometry(1,1,1,16,1,true);
  J.porticos = []; const estandartes = [];
  const portico = (y0, z, colide) => {
    const pecas = [], y = 0;
    for (const lado of [-1, 1]){
      const x = lado * P.colX, esc = {y0:y, y1:y + 1.6, forca:.35};
      peca(pecas, caixa, x, y + .18, z, P.corPedra, {sx:1.2, sy:.36, sz:1.2, escurece:esc});                 /* plinto */
      peca(pecas, cil, x, y + .47, z, P.corPedra, {sx:.56, sy:.22, sz:.56, escurece:esc});                     /* toro da base */
      peca(pecas, fuste, x, y + .58 + 6.22 / 2, z, P.corPedra, {sy:6.22, escurece:esc});                       /* fuste */
      peca(pecas, equino, x, y + 6.96, z, P.corPedra);                                                         /* equino */
      peca(pecas, caixa, x, y + 7.2, z, P.corPedra, {sx:1.34, sy:.2, sz:1.34});                                /* ábaco */
      for(const [altura,raio] of [[1.18,.465],[6.41,.418]]){
        peca(pecas,gola,x,altura,z,0x5a2130,{sx:raio,sz:raio,sy:.48});
        for(const dy of [-.24,.24])
          peca(pecas,gola,x,altura+dy,z,0xe5ac50,{sx:raio+.015,sz:raio+.015,sy:.085});
        for(let i=-2;i<=2;i++){
          const a=i*Math.PI/5;
          peca(pecas,caixa,x+raio*Math.sin(a),altura,z-raio*Math.cos(a),0xf4c675,
            {sx:.126,sy:.126,sz:.036,ry:-a,rz:Math.PI/4});
        }
      }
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
    const m = new T.Mesh(a3dJuntar(T, pecas), (typeof a3dMatPedraHD === 'function' && a3dMatPedraHD(J, T)) || new T.MeshLambertMaterial({vertexColors:true}));   /* v0.25: pedra fotográfica */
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
    const g = a3dJuntar(T, fp), m = new T.Mesh(g, matBronze);
    m.castShadow = true; m.receiveShadow = true; return m;
  };
  const matBronze = a3dMatBronze(T, J);
  const selo = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, 'rgba(200,64,90,0)'); gr.addColorStop(.5, 'rgba(255,200,210,1)'); gr.addColorStop(1, 'rgba(200,64,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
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
      /* v0.18.2: estandarte no meio do muro — haste de bronze sob a cornija, presa por dois suportes (na malha de pedra) */
      const E = A3D_ESTANDARTE;
      if (w > E.larg + .6){ const ze = z - E.recuo;
        peca(pecas, cil, xm, s.y + E.alto, ze, P.bronzeClaro, {rz:Math.PI / 2, sx:.035, sy:E.larg + .25, sz:.035});
        for (const dx of [-.5, .5]) peca(pecas, caixa, xm + dx * E.larg, s.y + E.alto, z - .36 - (E.recuo - .36) / 2, P.bronze, {sx:.06, sy:.07, sz:E.recuo - .36});
        estandartes.push({x:xm, y:s.y + E.alto - .04, z:ze}); }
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
  const malha = new T.Mesh(a3dJuntar(T, pecas), (typeof a3dMatPedraHD === 'function' && a3dMatPedraHD(J, T)) || new T.MeshLambertMaterial({vertexColors:true}));   /* muros (v0.25: pedra fotográfica) */
  malha.castShadow = true; malha.receiveShadow = true; J.cena.add(malha); J.malhaPortoes = malha;
  if (estandartes.length) a3dEstandartes(J, T, estandartes);
  if (typeof a3AbreMontar === 'function' && !J.sutil) a3AbreMontar(J, T);   /* v1.50: selo do domínio, trancas e abertura com peso (portao-abre.js) */
  [gola, fuste, caixa, cil, tri, disco, argola, equino, ...Object.values(almofadas)].forEach(g => g.dispose());
}
/* v0.22.1: BRONZE TRABALHADO nas folhas (antes pareciam madeira lisa). Sem textura nem luz extra:
   - metal martelado (manchas finas, sem direção) e pátina verde, mais forte embaixo, feitos no shader pela posição
     da peça (gira junto com a folha ao abrir);
   - reflexo de um ambiente pintado em canvas (luz quente no alto, horizonte escuro, chão mais escuro ainda): de frente
     a folha fica escura, e os chanfros das almofadas, as molduras e os cravos pegam brilhos diferentes, como metal;
   - a pátina é fosca (menos brilho e reflexo).
   Um material só para todas as folhas. */
function a3dMatBronze(T, J){
  if (J.matBronze) return J.matBronze;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 128);
  v.addColorStop(0, '#ffe6b8'); v.addColorStop(.22, '#d89a5c'); v.addColorStop(.4, '#6a4528'); v.addColorStop(.5, '#3a2616');
  v.addColorStop(.62, '#1c130c'); v.addColorStop(1, '#070504');
  g.fillStyle = v; g.fillRect(0, 0, 256, 128);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++){ const x = (i * 97 + 31) % 256, y = 58 + (i * 13) % 12, r = 6 + (i * 7) % 10, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,214,150,.55)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const env = new T.CanvasTexture(c); env.mapping = T.EquirectangularReflectionMapping; env.encoding = T.sRGBEncoding;
  const m = J.matBronze = new T.MeshPhongMaterial({vertexColors:true, shininess:80, specular:0xc09050, envMap:env, combine:T.AddOperation, reflectivity:A3D_PORTAO.reflexo});
  m.onBeforeCompile = sh => { m.userData.injetado = true;
    sh.vertexShader = `varying vec3 vBz;
${sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vBz = position;`)}`;
    sh.fragmentShader = `varying vec3 vBz;
float bzH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bzN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(bzH(i), bzH(i + vec2(1., 0.)), f.x), mix(bzH(i + vec2(0., 1.)), bzH(i + vec2(1., 1.)), f.x), f.y); }
${sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float bzE = bzN(vBz.xy * 9. + vBz.zz * 9.) * .5 + bzN(vBz.xy * 23. + vBz.zz * 23.) * .5;   /* martelado, sem direção */
  float bzM = bzN(vBz.xy * 1.4 + vec2(7.3, 2.1)) * .65 + bzN(vBz.xy * 4.3) * .35;
  float bzPat = smoothstep(.5, .78, bzM) * (1. - smoothstep(.6, 3.4, vBz.y) * .7);
  diffuseColor.rgb *= .84 + .26 * bzE;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .16, .13) * (.75 + .4 * bzE), bzPat * .8);`).replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
  specularStrength *= (1. - bzPat * .85) * (.65 + .55 * bzE);`)}`;
  };
  return m;
}
/* ---------- ESTANDARTES (v0.18.2) — desenho original: pano vinho com grega dourada e o bidente do Submundo num
   medalhão, ponta em rabo de andorinha. Todos numa malha só (uma chamada de desenho); o vento é feito no shader:
   preso no alto, mais solto embaixo, com rajadas, e uma luz que corre pelas dobras. ---------- */
const A3D_ESTANDARTE = {larg:1.0, comp:2.2, alto:3.0, recuo:.62, onda:.16, lado:.05, freq:2.1, rajada:.45};
function a3dTexEstandarte(T){
  const W = 128, H = 320, c = document.createElement('canvas'); c.width = W; c.height = 256; const x = c.getContext('2d');
  x.scale(1, 256 / H);   /* desenha em 128×320 numa tela 128×256 (potência de 2: sem redimensionar na placa) */
  const pano = new Path2D(); pano.moveTo(0, 0); pano.lineTo(W, 0); pano.lineTo(W, H); pano.lineTo(W / 2, H - 46); pano.lineTo(0, H); pano.closePath();
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5a171c'); gr.addColorStop(1, '#2c0b0f');
  x.save(); x.clip(pano); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W; i++){ const d = .5 + .5 * Math.sin(i / W * Math.PI * 5.0 + .6); x.fillStyle = `rgba(0,0,0,${(.28 * d).toFixed(3)})`; x.fillRect(i, 0, 1, H); }   /* dobras verticais */
  const ouro = '#b48a3c', ouroEsc = '#7a5a26';
  x.strokeStyle = ouro; x.lineWidth = 3; x.strokeRect(7, 7, W - 14, H + 20);                                     /* filete (sai pelo rabo) */
  x.lineWidth = 2.4; x.beginPath();                                                                               /* grega no alto */
  for (let k = 0, u = 12; k < 8; k++, u += 13){ const y0 = 18, y1 = 34;
    x.moveTo(u, y1); x.lineTo(u, y0); x.lineTo(u + 10, y0); x.lineTo(u + 10, y1 - 6); x.lineTo(u + 4, y1 - 6); x.lineTo(u + 4, y1 - 11); }
  x.stroke(); x.beginPath(); x.moveTo(12, 39); x.lineTo(W - 12, 39); x.stroke();
  const cx = W / 2, cy = 142;                                                                                     /* medalhão com o bidente */
  x.fillStyle = 'rgba(20,4,6,.55)'; x.beginPath(); x.arc(cx, cy, 34, 0, Math.PI * 2); x.fill();
  x.strokeStyle = ouro; x.lineWidth = 3.2; x.beginPath(); x.arc(cx, cy, 34, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = ouroEsc; x.lineWidth = 1.4; x.beginPath(); x.arc(cx, cy, 29, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = ouro; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath();
  x.moveTo(cx, cy + 25); x.lineTo(cx, cy - 6);                                                                    /* haste */
  x.moveTo(cx - 13, cy - 24); x.lineTo(cx - 13, cy - 8); x.quadraticCurveTo(cx - 13, cy - 2, cx, cy - 2);          /* dente esquerdo */
  x.quadraticCurveTo(cx + 13, cy - 2, cx + 13, cy - 8); x.lineTo(cx + 13, cy - 24); x.stroke();                     /* dente direito */
  x.fillStyle = ouro; for (const dx of [-13, 13]){ x.beginPath(); x.moveTo(cx + dx - 4, cy - 22); x.lineTo(cx + dx, cy - 31); x.lineTo(cx + dx + 4, cy - 22); x.fill(); }
  x.lineWidth = 2.4; x.beginPath(); x.moveTo(20, 196); x.lineTo(W - 20, 196); x.stroke();                           /* faixa sob o medalhão */
  for (let k = 0; k < 5; k++){ x.beginPath(); x.arc(30 + k * 17, 206, 2.2, 0, Math.PI * 2); x.fill(); }
  x.restore();
  /* trama: ruído fixo de pintura (igual em toda partida) */
  const d = x.getImageData(0, 0, W, H), p = d.data;
  for (let i = 0; i < p.length; i += 4){ if (!p[i + 3]) continue; const n = (a3dHash2(i * .013, i * .0071) - .5) * 18; p[i] = Math.max(0, p[i] + n); p[i + 1] = Math.max(0, p[i + 1] + n * .8); p[i + 2] = Math.max(0, p[i + 2] + n * .7); }
  x.putImageData(d, 0, 0);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
function a3dEstandartes(J, T, pontos){
  const E = A3D_ESTANDARTE, base = new T.PlaneGeometry(E.larg, E.comp, 4, 14).toNonIndexed();
  base.rotateY(Math.PI); base.translate(0, -E.comp / 2, 0);   /* frente para a câmera; o alto fica em y = 0 (preso na haste) */
  const n = base.attributes.position.count, pos = new Float32Array(n * 3 * pontos.length), nor = new Float32Array(n * 3 * pontos.length), uv = new Float32Array(n * 2 * pontos.length);
  pontos.forEach((pt, k) => { const bp = base.attributes.position.array;
    for (let i = 0; i < n; i++){ pos[(k * n + i) * 3] = bp[i * 3] + pt.x; pos[(k * n + i) * 3 + 1] = bp[i * 3 + 1] + pt.y; pos[(k * n + i) * 3 + 2] = bp[i * 3 + 2] + pt.z; }
    nor.set(base.attributes.normal.array, k * n * 3); uv.set(base.attributes.uv.array, k * n * 2); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  base.dispose();
  const mat = new T.MeshLambertMaterial({map:a3dTexEstandarte(T), side:T.DoubleSide, alphaTest:.5});
  const ambE = typeof a3Ambiente === 'function' && a3Ambiente(J); if (ambE) mat.color.setRGB(...ambE.pano);   /* v0.92: pano na cor do domínio */
  const U = {uT:{value:0}}; mat.userData.U = U;
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uT;\nvarying float vOnda;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float solto = 1.0 - uv.y, f = solto * solto, fase = position.x * .35 + position.z * .9;
      float rajada = ${(1 - E.rajada).toFixed(2)} + ${E.rajada.toFixed(2)} * (.5 + .5 * sin(uT * .45 + fase));
      float a = uT * ${E.freq.toFixed(2)} - solto * 3.2 + fase;
      transformed.z += sin(a) * ${E.onda.toFixed(3)} * f * rajada;
      transformed.x += sin(uT * 1.3 + fase * 1.7) * ${E.lado.toFixed(3)} * f * rajada;
      vOnda = cos(a) * f * rajada;`);
    sh.fragmentShader = 'varying float vOnda;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n      diffuseColor.rgb *= .86 + .22 * vOnda;'); };
  const m = new T.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; J.cena.add(m); J.estandartes = m;
}
/* v1.43 (rodada 11): o pórtico some por QUEM ELE TAPA, e não pela distância da câmera. Com o líder já além do pórtico e a
   câmera ainda antes dele, a menos de "dist" m (cobre a câmera mais afastada, a do grupo de 6), ele some em ~0,2 s ("vel"); "antes": o líder a menos disso do vão já conta.
   Antes a opacidade seguia a distância: com o grupo de 6 a câmera ficava parada entre 5,5 e 7,5 m e o frontão
   ficava semitransparente cobrindo metade da tela durante a luta (crítica 1.41). */
const A3D_PORTICO_SOME = {dist:24, antes:1, vel:14};
/* por quadro: selo pulsa (mais forte com a arena fechada); vencido o patamar, as folhas abrem */
function a3dPortoesPasso(J, dt){
  if (!J.portoes) return;
  const P = A3D_PORTAO, cam = J.cam && J.cam.position;
  if (J.estandartes) J.estandartes.material.userData.U.uT.value += dt;   /* vento nos estandartes (segue no especial) */
  /* pórtico perto da câmera: some aos poucos para não tapar a tela */
  if (cam) for (const o of J.porticos || []){
    const dz = o.z - cam.z, PS = A3D_PORTICO_SOME;
    /* v0.22/v0.42: a transição por distância deixava o pórtico semitransparente enquanto a câmera parava na faixa.
       v1.43: some por inteiro quando tapa o líder (ele além do vão, a câmera antes), com uma transição curta no tempo. */
    const tapa = dz > -1.5 && dz < PS.dist && J.h.z > o.z - PS.antes;
    o.op = o.op == null ? (tapa ? 0 : 1) : o.op + ((tapa ? 0 : 1) - o.op) * (1 - Math.exp(-dt * PS.vel));
    if (o.op < .02) o.op = 0; else if (o.op > .98) o.op = 1;
    const op = o.op, mt = o.m.material, tr = op < .99;
    o.m.visible = op > .02; mt.opacity = op;
    if (mt.transparent !== tr){ mt.transparent = tr; mt.depthWrite = !tr; mt.needsUpdate = true; }
  }
  for (const p of J.portoes){
    if (!(typeof a3AbrePasso === 'function' && a3AbrePasso(J, p, dt))){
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
    /* v0.42: aberta, cada folha fica ao lado do vão, apontando para a frente. Quando a câmera cruza o vão,
       a folha do lado dela tapava um quarto da tela no celular. As folhas somem só nesse trecho. */
    if (cam && p.k > .5){ const dz = p.grp.position.z - cam.z, perto = dz < P.folhaAntes && dz > -(P.vao + P.folhaDepois) && Math.abs(cam.x) < P.vao + 1.2;
      p.fE.visible = p.fD.visible = !perto; }
  }
}
/* colunas e muros barram o Hades. Entrada: cada coluna é um círculo (empurra para fora). Saída: fora do vão, uma
   linha 1 m à frente do portão (cobre colunas e muros) com FUNIL — empurrar contra ela desliza o Hades para o vão, então
   quem anda reto (e o AUTO) não trava; no vão, as folhas fechadas barram até abrirem. */
/* juiz 1.50: inimigo comum tambem respeita colunas e muros do portao (antes so herois:
   satiro/harpia pelo flanco, separacao e knockback entravam no muro e pareciam escalar a parede).
   Sem o funil do heroi: fora do vao, para 1 m antes da linha do portao, sem teleporte lateral. */
function a3dColidirInimigo(J, e){
  if (!J.colisores || e.chefe || e.sub || e.voa || e.b.tita) return;
  for (const c of J.colisores){ const dx = e.x - c.x, dz = e.z - c.z, d = Math.hypot(dx, dz), m = c.r + .38;
    if (d < m && d > 1e-4){ e.x = c.x + dx / d * m; e.z = c.z + dz / d * m; } }
  for (const p of J.portoes || []){ const z = p.s.z1, lim = A3D_PORTAO.vao - .5;
    if (e.z <= z + .4 && Math.abs(e.x) > lim && e.z > z - 1) e.z = z - 1; }
}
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
