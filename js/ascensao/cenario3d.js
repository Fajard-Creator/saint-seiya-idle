/* =========================================================
   ASCENSÃO 3D — ENTORNO (v0.13). A escadaria deixa de flutuar no vazio: ela sobe a crista de uma
   montanha do Submundo ao entardecer.
   · Esquerda: encosta rochosa em terraços, com pedras, colunas quebradas e templos em ruína.
   · Direita: o abismo. Penhascos que somem em camadas de névoa, brilho de brasa lá embaixo,
     templos em patamares mais baixos ligados por escadarias, pináculos de rocha e um TITÃ de pedra
     acorrentado ao lado do Portão do Guardião.
   · Atmosfera: céu de crepúsculo, neblina longa (antes ela fechava a 58 m e escondia tudo) e brasas subindo.
   Tudo é geometria original do jogo, feita por código. Para caber no celular: poucas malhas mescladas,
   cor por vértice e luz por vértice (Lambert). O que está mais perto do caminho recebeu mais cuidado,
   porque a câmera do celular em pé vê uma faixa estreita.
   ========================================================= */
const a3dSuave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ruído de valor determinístico (mesmo cenário em toda partida) */
function a3dRuido(semente = 7){
  const p = new Uint8Array(512); let s = semente * 7919 + 13;
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--){ s = (s * 16807) % 2147483647; const j = s % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const h = (x, z) => p[(p[x & 255] + (z & 255)) & 511] / 255;
  const n = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = h(xi, zi), b = h(xi + 1, zi), c = h(xi, zi + 1), d = h(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, z, o = 4) => { let t = 0, a = .5, f = 1, m = 0; for (let i = 0; i < o; i++){ t += a * n(x * f + i * 17.3, z * f - i * 9.1); m += a; f *= 2.03; a *= .5; } return t / m; };
  const crista = (x, z, o = 4) => { let t = 0, a = .5, f = 1, m = 0; for (let i = 0; i < o; i++){ t += a * (1 - Math.abs(2 * n(x * f + i * 5.7, z * f + i * 3.3) - 1)); m += a; f *= 2.03; a *= .5; } return t / m; };
  let r = semente * 104729 + 7;
  const aleat = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  return {n, fbm, crista, aleat};
}

/* cores por vértice são escritas em sRGB (como as cores do jogo); a cena trabalha em linear */
function a3dLinear(a){ for (let i = 0; i < a.length; i++){ const c = a[i]; a[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); } }
/* junta várias peças (geometria + matriz + cor) numa malha só: uma chamada de desenho */
function a3dJuntar(T, pecas){
  let n = 0;
  /* plano: true → normais por face (pedra lascada); senão mantém as normais suaves da peça */
  const gs = pecas.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); g.applyMatrix4(p.m); if (p.plano || !g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  gs.forEach((g, i) => {
    const c = pecas[i].cor, k = g.attributes.position.count, P = g.attributes.position.array, esc = pecas[i].escurece;
    pos.set(P, o * 3); nor.set(g.attributes.normal.array, o * 3);
    for (let v = 0; v < k; v++){
      /* oclusão falsa: a parte de baixo de cada peça um pouco mais escura */
      const f = esc ? 1 - esc.forca * (1 - a3dSuave(esc.y0, esc.y1, P[v * 3 + 1])) : 1;
      col[(o + v) * 3] = c.r * f; col[(o + v) * 3 + 1] = c.g * f; col[(o + v) * 3 + 2] = c.b * f;
    }
    o += k; g.dispose();
  });
  a3dLinear(col);
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(col, 3));
  return out;
}

/* texturas pintadas por código (canvas): brilho redondo e névoa que emenda nas bordas */
function a3dTexBrilho(T, cores){
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); cores.forEach(([p, cor]) => g.addColorStop(p, cor));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t;
}
function a3dTexNevoa(T, R){
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  for (let i = 0; i < 70; i++){
    const px = R.aleat() * N, py = R.aleat() * N, r = 18 + R.aleat() * 60, a = .05 + R.aleat() * .12;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]){
      const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2);
    }
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

var TITA_RET = {x:5, z:22, y:24};   /* titã com a tela em pé: metros além da borda do portão, depois do fim dele e acima do piso */
function a3dEntorno(J, T, imgs){
  if (J.mundo) return a3MundoEntorno(J, T);   /* v1.50: mundo-obra3d.js */
  const cena = J.cena, R = a3dRuido(11), fimZ = J.fimZ, yFim = J.seg[J.seg.length - 1].y;
  const chao = z => a3dChao(J, Math.max(0, Math.min(z, fimZ)));
  /* largura da obra (escada/patamar) em cada z: o terreno começa na borda dela */
  /* v0.23: no templo final (templo3d.js) o terreno começa fora das paredes e do alpendre, e só fecha depois do fundo */
  const sC = J.seg[J.seg.length - 1], tpl = typeof A3D_TEMPLO === 'object' && sC.onda && sC.onda.chefe ? A3D_TEMPLO.parede + 2.4 : 0, tFim = tpl ? A3D_TEMPLO.fundo + 3.5 : 0;
  const borda = z => { if (z < 0) return 3.05; if (z > fimZ) return z < fimZ + tFim ? tpl : Math.max(0, (tpl || 11.3) * (1 - (z - fimZ - tFim) / 5));
    if (tpl && z > sC.z0 - 4.6) return tpl; const s = a3dSeg(J, z); return s.t==='via'?a3Largura(s,z)+Math.abs(a3Eixo(s,z))+.55:s.t === 'arena' ? s.meia + .3 : 3.05; };
  const segPorNome = n => J.seg.filter(s => s.t === 'arena')[n];
  const A3a = J.arenas.find(s=>s.onda.sub)||segPorNome(2);   /* Portão do Guardião: onde fica o titã */

  /* ---------- atmosfera ---------- */
  cena.background = new T.Color(0x3a2638);
  /* v0.13.2: neblina e céu casados com o panorama pintado (névoa lilás, horizonte carmim, sol vermelho à direita) */
  cena.fog = new T.Fog(0x564260, 22, 145);
  const ceu = new T.Mesh(new T.SphereGeometry(175, 32, 16), new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{cTopo:{value:new T.Color(0x2a1c34)}, cHor:{value:new T.Color(0x8a3a46)}, cBaixo:{value:new T.Color(0x4a3a56)}, cSol:{value:new T.Color(0xff8a50)}, dSol:{value:new T.Vector3(-.29, .03, .96).normalize()}},
    vertexShader:'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader:`uniform vec3 cTopo, cHor, cBaixo, cSol, dSol; varying vec3 vP;
      void main(){ vec3 d = normalize(vP - cameraPosition); float h = d.y;
        vec3 c = mix(cHor, cTopo, smoothstep(0.0, 0.55, h)); c = mix(c, cBaixo, smoothstep(0.0, -0.3, h));
        float s = max(dot(d, dSol), 0.0); c += cSol * (pow(s, 5.0) * 0.5 + pow(s, 90.0) * 1.1) * smoothstep(-0.25, 0.1, h);
        gl_FragColor = vec4(c, 1.0); }`
  }));
  ceu.renderOrder = -10; cena.add(ceu); J.ceu = ceu;

  /* v0.13.2: PANORAMA pintado ao fundo (cordilheira com templos e escadarias, colosso deitado, sol vermelho no horizonte).
     Faixa de cilindro de 120° que acompanha a câmera (fica "no infinito", sem paralaxe); o horizonte da pintura (38% da
     altura) fica na altura dos olhos. Cores cruas da pintura (sem tom/neblina), bordas e topo se dissolvem no céu. */
  if (imgs && imgs['escadaria/panorama']){
    const img = imgs['escadaria/panorama'], tx = new T.Texture(img); tx.needsUpdate = true; tx.anisotropy = 4;
    tx.minFilter = T.LinearMipmapLinearFilter;
    const RP = 160, ARCO = 2.1, HP = RP * ARCO / (img.width / img.height), HOR = .38;
    const g = new T.CylinderGeometry(RP, RP, HP, 56, 1, true, -ARCO / 2, ARCO); g.translate(0, HP / 2 - HP * (1 - HOR), 0);
    const pano = new T.Mesh(g, new T.ShaderMaterial({
      side:T.BackSide, transparent:true, depthWrite:false, fog:false,
      uniforms:{mapa:{value:tx}, escuro:{value:.9}, tinta:{value:new T.Vector3(1,1,1)}},
      vertexShader:'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:`uniform sampler2D mapa; uniform float escuro; uniform vec3 tinta; varying vec2 vU;
        void main(){ vec2 u = vec2(1.0 - vU.x, vU.y);   /* visto por dentro: desespelha */
          vec3 c = texture2D(mapa, u).rgb * escuro; float lum = dot(c, vec3(.3,.55,.15)); c = mix(c, lum * tinta * 1.5, step(0.001, 3.0 - tinta.x - tinta.y - tinta.z) * .75);
          float a = smoothstep(0.0, 0.14, u.x) * smoothstep(1.0, 0.86, u.x) * smoothstep(1.0, 0.9, u.y);
          gl_FragColor = vec4(c, a); }`
    }));
    pano.renderOrder = -9; pano.frustumCulled = false; cena.add(pano); J.panorama = pano;
  }

  /* patamar de pedra antes do primeiro degrau (a câmera vê o chão atrás do Hades no começo) */
  const praca = new T.Mesh(new T.BoxGeometry(6.1, 1.2, 14), J.marm ? J.marm([1.2, 2.8]) : new T.MeshLambertMaterial({color:0x8a8276}));
  praca.position.set(0, -.6, -7); praca.receiveShadow = true; cena.add(praca);

  /* ---------- patamares onde ficam os templos (o terreno se aplaina neles) ---------- */
  const tB = [ /* abaixo do caminho, no abismo (dentro da faixa que o celular em pé enxerga) */
    {x:13.5, z:16, y:-3.2, r:7.5, rot:-.35, esc:1.05, ruina:.25},
    {x:14.5, z:36, y:-1.5, r:7, rot:.25, esc:.95, ruina:.45},
    {x:15.5, z:78, y:4.2, r:8, rot:-.2, esc:1.15, ruina:.15},
  ];
  const tC = [ /* acima do caminho, na encosta */
    {x:-14.5, z:25, y:6.4, r:6.5, rot:.4, esc:.9, ruina:.55},
    {x:-17, z:58, y:11.6, r:7, rot:-.3, esc:1, ruina:.35},
    {x:-16, z:86, y:15.8, r:7.5, rot:.2, esc:1.1, ruina:.2},
  ];
  const pontos=J.seg.filter(s=>s.t==='via');
  [...tB,...tC].forEach((t,i)=>{
    const s=pontos[i%pontos.length],lado=Math.sign(t.x);
    t.z=s.z0+s.comp*.5;t.x=lado*(borda(t.z)+13);t.y=s.y+(lado>0?-4:7);
  });
  const pads = [...tB, ...tC];
  // A pedra deve sustentar os quatro cantos da base de 7 × 9,8 m, inclusive
  // onde a malha da encosta tem amostras espaçadas. Preserve o caminho livre.
  for(const t of pads){
    t.apoio=Math.hypot(3.5,4.9)*t.esc+.7;
    t.r=t.apoio+3.4;
  }
  /* trilhas de degraus entre o caminho e os templos: o terreno ganha um leito de rocha por baixo delas */
  const naBorda = (z, lado = 1) => [lado * (borda(z) + .4), chao(z) - .05, z];
  const rotas=pads.map(t=>[naBorda(t.z-7,Math.sign(t.x)),[t.x,t.y,t.z-4]]);
  rotas.forEach(r => { for (let k = 0; k < r.length - 1; k++){ const a = r[k], b = r[k + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5);
    for (let i = 0; i <= n; i++){ const q = i / n; pads.push({x:a[0] + (b[0] - a[0]) * q, z:a[2] + (b[2] - a[2]) * q, y:a[1] + (b[1] - a[1]) * q - .1, r:2.4, apoio:1.2}); } } });

  /* ---------- terreno: duas encostas (esquerda sobe, direita cai no abismo) ---------- */
  const altura = (lado, d, x, z) => {
    const y0 = chao(z) - .05;
    let h;
    if (lado < 0){
      const sobe = 46 * Math.pow(a3dSuave(2.4, 72, d), 1.15);
      const rugas = (R.crista(x * .05, z * .05) - .55) * 13 * a3dSuave(5, 32, d);
      const miudo = (R.fbm(x * .32, z * .32) - .5) * 1.1 * a3dSuave(.5, 3, d);
      h = y0 - .2 * Math.min(d, 2.4) + sobe + rugas + miudo;
      if (d > 6){ const t = 3.4, q = (h - y0) / t, f = q - Math.floor(q), ter = y0 + (Math.floor(q) + a3dSuave(.62, 1, f)) * t; h += (ter - h) * .6 * a3dSuave(6, 13, d); }
    } else {
      const cai = 33 * a3dSuave(2.1, 12.5, d) * (1 - .3 * R.fbm(z * .05, 3.7));
      const longe = 52 * a3dSuave(50, 118, d) * (.4 + .85 * R.crista(x * .022, z * .022));
      const rugas = (R.fbm(x * .11, z * .11) - .5) * 11 * a3dSuave(2.4, 11, d);
      const miudo = (R.fbm(x * .32, z * .32) - .5) * 1.1 * a3dSuave(.5, 3, d);
      h = y0 - .3 * Math.min(d, 2.1) - cai + longe + rugas + miudo;
    }
    /* atrás do templo final a montanha sobe até o cume e fecha o abismo */
    const cume = a3dSuave(fimZ + 1, fimZ + 60, z);
    if (cume > 0) h += cume * (14 + 20 * a3dSuave(-12, 12, x)) * (.75 + .5 * R.crista(x * .035, z * .035));   /* contínuo em x = 0: os dois lados se encontram */
    for (const p of pads){ const dd = Math.hypot(x - p.x, z - p.z); if (dd < p.r){ const k = 1 - a3dSuave(p.apoio, p.r, dd); h += (p.y - .3 - h) * k; } }
    return h;
  };
  J.alturaEntorno = (x, z) => { const e = borda(z), lado = x < 0 ? -1 : 1, d = Math.abs(x) - e; return d < 0 ? chao(z) : altura(lado, d, x, z); };
  /* v0.13.1: rocha de verdade — cinzas frios e quentes, faces planas (pedra lascada), estratos e só um pouco de terra nos planos */
  const cores = {rochaC:new T.Color(0x857a74), rochaM:new T.Color(0x5e5458), rochaE:new T.Color(0x2c2630), po:new T.Color(0x6c5c4c), mato:new T.Color(0x4a4632), fundo:new T.Color(0x1a1520), brasa:new T.Color(0x6a2c22)};
  const tmp = new T.Color();
  /* v0.13.2: textura de rocha pintada (GPT-6.2-Astra, revisada) projetada nos três eixos (paredões não esticam).
     Só acrescenta detalhe: o brilho médio da textura é neutralizado e a cor continua vindo das cores por face. */
  const matRocha = (() => {
    const img = imgs && imgs['escadaria/rocha'];
    if (!img) return () => new T.MeshLambertMaterial({vertexColors:true});
    const tx = new T.Texture(img); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = 4; tx.needsUpdate = true;
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 16, 16);
    const px = cx.getImageData(0, 0, 16, 16).data, media = [0, 0, 0];
    for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) media[c] += Math.pow(px[i + c] / 255, 2.2) / 256;
    return () => {
      const m = new T.MeshLambertMaterial({vertexColors:true});
      m.onBeforeCompile = sh => {
        sh.uniforms.texRocha = {value:tx}; sh.uniforms.mediaRocha = {value:new T.Vector3(...media)};
        sh.vertexShader = 'varying vec3 vPm; varying vec3 vNm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPm = (modelMatrix * vec4(transformed, 1.0)).xyz; vNm = normalize(mat3(modelMatrix) * objectNormal);');
        sh.fragmentShader = 'uniform sampler2D texRocha; uniform vec3 mediaRocha; varying vec3 vPm; varying vec3 vNm;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 b = pow(abs(normalize(vNm)), vec3(4.0)); b /= (b.x + b.y + b.z);
    vec3 p = vPm * 0.16;
    vec3 tr = texture2D(texRocha, p.zy).rgb * b.x + texture2D(texRocha, p.xz + 0.37).rgb * b.y + texture2D(texRocha, p.xy + 0.71).rgb * b.z;
    vec3 d = pow(tr, vec3(2.2)) / mediaRocha; d = mix(vec3(dot(d, vec3(0.3333))), d, 0.45);
    diffuseColor.rgb *= mix(vec3(1.),clamp(d, 0.35, 1.8),.8-.52*smoothstep(12.,46.,distance(cameraPosition,vPm))); }`);
      };
      return m;
    };
  })();
  const terreno = lado => {
    const nx = 30, nz = Math.ceil(fimZ/2.8), zA = -24, zB = fimZ + 95, gi = new T.PlaneGeometry(1, 1, nx, nz), Pi = gi.attributes.position;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++){
      const v = j * (nx + 1) + i, z = zA + (zB - zA) * j / nz, u = i / nx, d = 125 * Math.pow(u, 1.6), x = lado * (borda(z) + d);
      Pi.setXYZ(v, x, altura(lado, d, x, z), z);
    }
    /* o PlaneGeometry nasce virado para +z; com os vértices reescritos, a face de cima depende do lado */
    if (lado < 0){ const I = gi.index.array; for (let k = 0; k < I.length; k += 3){ const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } }
    // Vértices partilhados mantêm a luz contínua entre os triângulos.
    // A ordem do índice por linha preserva o recorte por distância.
    const g = gi;
    g.computeVertexNormals();
    const P=g.attributes.position, N=g.attributes.normal, col=new Float32Array(P.count*3);
    for(let v=0;v<P.count;v++){
      const x=P.getX(v),y=P.getY(v),z=P.getZ(v);
      const ny = N.getY(v), rel = y - chao(z), k = R.fbm(x * .14 + 3, z * .14);
      tmp.copy(cores.rochaE).lerp(cores.rochaM, a3dSuave(.2, .55, k)).lerp(cores.rochaC, a3dSuave(.55, .85, k) * .8);
      const estrato = Math.sin(y * 2.1 + R.n(x * .2, z * .2) * 4);   /* camadas horizontais da rocha */
      tmp.multiplyScalar(1-.18*a3dSuave(.32,.9,estrato));
      tmp.multiplyScalar(.82 + .3 * a3dSuave(.2, .8, ny));            /* paredões mais escuros que os topos */
      const plano = a3dSuave(.86, .97, ny);
      if (plano > 0) tmp.lerp(R.fbm(x * .09, z * .09 + 7) > .58 && lado < 0 ? cores.mato : cores.po, plano * .55);
      tmp.lerp(cores.fundo, a3dSuave(-3, -22, rel) * .85);
      tmp.lerp(cores.brasa, a3dSuave(-20, -34, rel) * .55);
      tmp.toArray(col,v*3);
    }
    a3dLinear(col);
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = new T.Mesh(g, matRocha());
    // Preserva os estratos da montanha na distância, mesmo em modo leve.
    const rocha=m.material.onBeforeCompile;
    m.material.onBeforeCompile=sh=>{
      rocha.call(m.material,sh);
      sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',
        'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.74*smoothstep(14.,74.,fogDepth));');
    };
    m.userData.faixas={zA,passo:(zB-zA)/nz,nz,linha:nx*6};
    cena.add(m); return m;   /* sem receber sombra: a do Hades só cai no caminho (economiza em cada pixel do terreno) */
  };
  J.terreno = [terreno(-1), terreno(1)];

  /* ---------- peças mescladas: pedras, ruínas, templos, escadarias, pináculos, titã e correntes ---------- */
  const pecas = [], pecasRocha = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S3 = new T.Vector3();
  const cor = h => new T.Color(h);
  const marmore = () => new T.Color(0xcbbfab).multiplyScalar(.82 + R.aleat() * .2);
  const pedra = () => tmp.copy(cores.rochaE).lerp(cores.rochaC, .3 + R.aleat() * .6).clone();
  const peca = (g, x, y, z, c, o = {}) => {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0); Q.setFromEuler(E); S3.set(o.sx || 1, o.sy || 1, o.sz || 1);
    const m = new T.Matrix4().compose(V.set(x, y, z), Q, S3); if (o.pai) m.premultiply(o.pai);
    (o.rocha ? pecasRocha : pecas).push({g, m, cor:c, escurece:o.escurece, plano:o.plano});   /* rocha: malha própria com a textura pintada */
  };
  const caixa = new T.BoxGeometry(1, 1, 1), bola = new T.IcosahedronGeometry(1, 1), rocha = new T.DodecahedronGeometry(1, 0);
  const coluna = new T.CylinderGeometry(.32, .36, 1, 12), tambor = new T.CylinderGeometry(.36, .36, 1, 12);

  // Amostra só a faixa sob o objeto durante a construção. A altura analítica
  // entre duas linhas pode divergir vários metros da superfície triangulada.
  const assentar=(x,z)=>{
    const m=J.terreno[x<0?0:1],{zA,passo,linha,nz}=m.userData.faixas;
    const j=Math.floor((z-zA)/passo);
    if(j<0||j>=nz)return J.alturaEntorno(x,z);
    const p=m.geometry.attributes.position,idx=m.geometry.index.array;
    for(let i=j*linha;i<(j+1)*linha;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const dx=x-p.getX(a),dz=z-p.getZ(a);
      const bx=p.getX(b)-p.getX(a),bz=p.getZ(b)-p.getZ(a);
      const cx=p.getX(c)-p.getX(a),cz=p.getZ(c)-p.getZ(a);
      const det=bx*cz-cx*bz;
      if(Math.abs(det)<1e-7)continue;
      const u=(dx*cz-dz*cx)/det,v=(dz*bx-dx*bz)/det;
      if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)
        return (1-u-v)*p.getY(a)+u*p.getY(b)+v*p.getY(c);
    }
    return J.alturaEntorno(x,z);
  };

  /* pedras soltas e colunas quebradas nas bordas do caminho */
  for (let z = -2; z < fimZ + 2; z += 1.6){
    for (const lado of [-1, 1]){
      if (R.aleat() < .35) continue;
      const d = .6 + R.aleat() * (lado < 0 ? 5 : 2.2), x = lado * (borda(z) + d), y = assentar(x, z), s = .25 + R.aleat() * .75;
      peca(rocha, x, y + s * .2, z, pedra(), {sx:s * (1 + R.aleat() * .6), sy:s * .6, sz:s, ry:R.aleat() * 6, rx:R.aleat() * .4, plano:true, rocha:true});
    }
  }
  /* rochedos: na encosta (média distância) e na beira do penhasco (lascas sobre o abismo).
     v0.13.2: menores, mais longe do caminho e mais escuros (antes viravam "bolhas" cinza enormes na frente da câmera);
     três formas de rocha amassadas por ruído em vez de poliedros perfeitos */
  const rochas = [0, 1, 2].map(i => { const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position;
    for (let v = 0; v < P.count; v++){ const x = P.getX(v), y = P.getY(v), z = P.getZ(v), k = .78 + .5 * R.n(x * 1.6 + i * 7.1, y * 1.6 + z * 1.1 + i * 3.3) + (y > .55 ? -.18 : 0);
      P.setXYZ(v, x * k, y * k * (y < -.3 ? .55 : 1), z * k); }
    return g; });
  const pedraEsc = () => tmp.copy(cores.rochaE).lerp(cores.rochaM, .25 + R.aleat() * .6).clone();
  for (let z = -4; z < fimZ + 30; z += 3.4){
    for (const lado of [-1, 1]){
      if (R.aleat() < .42) continue;
      const d = lado < 0 ? 7 + R.aleat() * 34 : 2 + R.aleat() * 2.4, x = lado * (borda(z) + d), y = assentar(x, z), s = lado < 0 ? .9 + R.aleat() * 2.2 : .55 + R.aleat() * 1.1;
      peca(rochas[Math.floor(R.aleat() * 3)], x, y + s * .1, z, pedraEsc(), {sx:s * (.8 + R.aleat() * .6), sy:s * (.5 + R.aleat() * .45), sz:s * (.8 + R.aleat() * .5), ry:R.aleat() * 6, rx:(R.aleat() - .5) * .4, rz:(R.aleat() - .5) * .4, plano:true, rocha:true, escurece:{y0:y - s * .3, y1:y + s * .6, forca:.4}});
    }
  }
  for (let z = 3; z < fimZ - 2; z += 4.5 + R.aleat() * 4){
    const lado = R.aleat() < .6 ? -1 : 1, d = 1.6 + R.aleat() * (lado < 0 ? 4.5 : 1.2), x = lado * (borda(z) + d), y = assentar(x, z) - .1;
    if (R.aleat() < .35){ /* tambor caído, deitado no chão */
      const r = R.aleat() * 3; peca(tambor, x, y + .3, z, marmore(), {sy:1.3 + R.aleat(), rz:Math.PI / 2, ry:r, escurece:{y0:y, y1:y + .7, forca:.35}});
    } else {
      const h = .7 + R.aleat() * 2.6;
      peca(coluna, x, y + h / 2, z, marmore(), {sy:h, rz:(R.aleat() - .5) * .12, escurece:{y0:y, y1:y + 1.2, forca:.4}});
      if (h > 2.2 && R.aleat() < .5) peca(caixa, x, y + h + .1, z, marmore(), {sx:.85, sy:.2, sz:.85, ry:R.aleat()});
      peca(rocha, x + .5, y + .1, z + .3, marmore(), {sx:.35, sy:.22, sz:.3, ry:R.aleat() * 6});   /* lasca */
    }
  }

  /* templo grego simples (original): base em degraus, colunatas, arquitrave e frontão; "ruina" tira colunas e telhado */
  const templo = t => {
    const pai = new T.Matrix4().compose(new T.Vector3(t.x, t.y - .3, t.z), new T.Quaternion().setFromEuler(new T.Euler(0, t.rot, 0)), new T.Vector3(t.esc, t.esc, t.esc));
    const W = 5.6, L = 8.4, hc = 3.4, base = 1.05, mc = marmore();
    // Embasamento contínuo e contrafortes no mesmo lote da encosta.
    peca(caixa,0,-2.95,0,cor(0x62545a),{pai,sx:7.08,sy:6,sz:9.88,rocha:true});
    for(const lado of [-1,1])for(const z of [-4,0,4]){
      peca(rocha,lado*3.12,-3.86,z,cor(0x726360),
        {pai,sx:1.38,sy:4.54,sz:1.68,rz:lado*.13,rocha:true,plano:true});
    }
    for (let k = 0; k < 3; k++) peca(caixa, 0, .175 + k * .35, 0, mc.clone().multiplyScalar(.92 - k * .03), {sx:W + 1.4 - k * .45, sy:.35, sz:L + 1.4 - k * .45, pai, escurece:{y0:t.y - .4, y1:t.y + .6, forca:.4}});
    const pos = [];
    for (let i = 0; i < 5; i++){ const x = -W / 2 + .45 + i * (W - .9) / 4; pos.push([x, -L / 2 + .45], [x, L / 2 - .45]); }
    for (let i = 1; i < 5; i++){ const z = -L / 2 + .45 + i * (L - .9) / 5; pos.push([-W / 2 + .45, z], [W / 2 - .45, z]); }
    let caidas = 0;
    pos.forEach(([x, z]) => {
      const some = R.aleat() < t.ruina, h = some ? hc * (.2 + R.aleat() * .5) : hc;
      if (some) caidas++;
      peca(coluna, x, base + h / 2, z, marmore(), {sy:h, sx:1.05, sz:1.05, pai});
      for (const a of [.14,h-.13]) peca(tambor,x,base+a,z,cor(0x956038),{sx:1.17,sz:1.17,sy:.18,pai});
      if (!some) peca(caixa, x, base + hc + .1, z, mc, {sx:.8, sy:.2, sz:.8, pai});
    });
    const inteiro = caidas < pos.length * .3;
    peca(caixa, 0, base + hc + .45, inteiro ? 0 : -L * .22, mc, {sx:W + .2, sy:.5, sz:inteiro ? L + .2 : L * .55, pai});
    if (inteiro){ /* frontão: prisma triangular deitado */
      const r = (W + .5) / Math.sqrt(3);
      const teto = base+hc+.7;
      peca(caixa,0,teto,0,cor(0x864529),{sx:W+.75,sy:.155,sz:L+.75,pai});
      peca(caixa,0,teto-.29,0,cor(0x674136),{sx:W+.25,sy:.16,sz:L+.25,pai});
      for (const d of [-1,1]){
        peca(caixa,d*1.56,teto+.67,0,cor(0x642831),{sx:3.72,sy:.16,sz:L+.8,rz:-d*.395,pai});
        for (let i=-5;i<=5;i++) peca(caixa,d*1.56,teto+.78,i*(L+.7)/10,cor(0xb27940),{sx:3.72,sy:.09,sz:.075,rz:-d*.395,pai});
        peca(tambor,0,teto+.54,d*(L+.36)/2,cor(0xd28e43),{sx:1.12,sz:1.12,sy:.12,rx:Math.PI/2,pai});
      }
      peca(new T.CylinderGeometry(r, r, L + .3, 3, 1), 0, base + hc + .7 + r * .18, 0, mc.clone().multiplyScalar(.9), {rx:-Math.PI / 2, sy:1, sz:.36, pai});
    }
    /* braseiros na frente: brilho entra na lista de fogos distantes */
    for (const sx of [-1, 1]){ V.set(sx * (W / 2 + .3), base + .9, -L / 2 - .6).applyMatrix4(pai); fogosLonge.push(V.clone()); peca(tambor, 0, 0, 0, cor(0x4a3a2e), {sx:.5, sy:.8, sz:.5, pai:new T.Matrix4().makeTranslation(V.x, V.y - .45, V.z)}); }
  };
  const fogosLonge = [];
  [...tB, ...tC].forEach(templo);

  /* escadarias entre os patamares (degraus seguem a reta; um ponto do meio faz o zigue-zague) */
  const degraus = (pts, larg = 1.5) => {
    for (let k = 0; k < pts.length - 1; k++){
      const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], hz = Math.hypot(dx, dz);
      const n = Math.max(2, Math.ceil(Math.max(hz / .55, Math.abs(dy) / .26))), rot = Math.atan2(dx, dz);
      for (let i = 0; i < n; i++){ const q = (i + .5) / n; peca(caixa, a[0] + dx * q, a[1] + dy * q - .16, a[2] + dz * q, marmore(), {sx:larg, sy:.32, sz:Math.max(.55, hz / n * 1.15), ry:rot}); }
    }
  };
  rotas.forEach(r => degraus(r));

  /* pináculos de rocha subindo do abismo */
  const pinaculo = (x, z, topo, r) => {
    /* coluna de rocha irregular: raio varia com a altura e com o ângulo, desvio lateral (não fica "tronco liso") */
    const h = topo + 46, g = new T.CylinderGeometry(r * .3, r, h, 9, 14), P = g.attributes.position, dx = (R.aleat() - .5) * r * .8, dz = (R.aleat() - .5) * r * .8;
    for (let v = 0; v < P.count; v++){
      const yy = P.getY(v), px = P.getX(v), pz = P.getZ(v), ang = Math.atan2(pz, px), q = (yy + h / 2) / h;
      const k = .62 + .75 * R.n(Math.cos(ang) * 1.7 + x, yy * .18 + z) + .25 * R.n(ang * 2 + z, yy * .6 + x) - .15 * (Math.sin(yy * .9) > .7 ? 1 : 0);
      P.setX(v, px * k + dx * q * q); P.setZ(v, pz * k + dz * q * q);
    }
    peca(g, x, topo - h / 2, z, pedra(), {ry:R.aleat() * 6, plano:true, rocha:true, escurece:{y0:topo - 30, y1:topo - 2, forca:.6}});
    if (R.aleat() < .5) peca(coluna, x, topo + .9, z, marmore(), {sy:1.8, sx:1.4, sz:1.4});
  };
  const pinas = [[24, 6, -2, 3.2], [30, 24, 1, 4], [42, 34, -3, 5], [27, 44, 3, 3.5], [36, 70, 4, 4.5], [26, 92, 8, 3.8], [48, 58, 0, 6], [55, 20, -6, 6], [33, 108, 12, 5]]
    .map(([x, z, t, r]) => { const topo = chao(z) + t - 4; pinaculo(x, z, topo, r); return {x, z, topo}; });
  const topoPina = (x, z) => { const p = pinas.find(q => q.x === x && q.z === z); return new T.Vector3(x, p.topo + .6, z); };

  /* TITÃ de pedra acorrentado, de frente para quem sobe.
     v0.13.2: pintura (GPT-6.2-Astra, revisada) num cartão de 64 m que sai do abismo ao lado do Portão do Guardião —
     cabeça baixa bem acima do caminho, mãos no pomo da espada na altura do patamar, pernas sumindo na névoa.
     Sem a imagem, fica o titã montado com formas simples (versão anterior). */
  const titaImg = imgs && imgs['escadaria/tita'];
  const olhoMat = new T.SpriteMaterial({map:a3dTexBrilho(T, [[0, 'rgba(255,220,160,1)'], [.25, 'rgba(255,120,40,.9)'], [1, 'rgba(255,60,20,0)']]), transparent:true, depthWrite:false, blending:T.AdditiveBlending, fog:false});
  J.olhosTita = olhoMat;
  let pulsos = null;
  if (titaImg){
    const tx = new T.Texture(titaImg); tx.encoding = T.sRGBEncoding; tx.needsUpdate = true; tx.anisotropy = 4;
    /* de pé no abismo, 24 m além da borda do portão: a cabeça fica ~11 m acima de quem passa (cabe no quadro) */
    /* v0.14: com a tela em pé a visão lateral é estreita (~32°) e o titã ao lado do portão ficava fora do quadro;
       em pé ele fica mais longe e mais perto do eixo, atrás do portão, ainda no abismo à esquerda do caminho */
    const ret = J.ov ? J.ov.clientHeight > J.ov.clientWidth * 1.05 : innerHeight > innerWidth * 1.05;
    const HT = 66, WT = HT * titaImg.width / titaImg.height;
    const cx = (A3a ? A3a.meia : 8) + (ret ? TITA_RET.x : 24), cz = A3a ? (ret ? A3a.z1 + TITA_RET.z : A3a.z0 + 12) : 60, base = (A3a ? A3a.y : 9) + (ret ? TITA_RET.y : 15) - HT;
    const alvoZ = A3a ? A3a.z0 - (ret ? 22 : 10) : 38;   /* encara quem sobe em direção ao portão */
    const card = new T.Mesh(new T.PlaneGeometry(WT, HT), new T.MeshBasicMaterial({map:tx, transparent:true, alphaTest:.08, depthWrite:true, fog:true, toneMapped:false, color:0xd2c8d4}));
    card.position.set(cx, base + HT / 2, cz); card.rotation.y = Math.atan2(-cx, alvoZ - cz); card.renderOrder = 1;
    card.updateMatrixWorld(true); J.titaPerto = ret;   /* em pé ele fica perto do caminho: some quando o Hades chega */
    /* ponto da pintura (fração da largura/altura, a partir do canto de cima à esquerda) no mundo, um pouco à frente do cartão */
    const naPintura = (px, py, frente = .4) => new T.Vector3((px - .5) * WT, (.5 - py) * HT, frente).applyMatrix4(card.matrixWorld);
    /* v0.18.1: TITÃ 3D — forma gerada pela IA local a partir desta mesma pintura (tools/gerar-monstros3d.ps1 -Pasta escadaria),
       com a pintura projetada de frente: ganha volume, luz e perfil ao subir a escada. Mesmo lugar, tamanho e direção
       do cartão; correntes e olhos saem da superfície de verdade (raio da frente até o corpo). Sem a forma, o cartão. */
    const t3 = !J.sem3d && typeof a3dTita3D === 'function' ? a3dTita3D(J, T, tx, titaImg, card, WT, HT) : null;
    const naFrente = (px, py, frente) => { if (!t3) return naPintura(px, py, frente);
      const de = naPintura(px, py, 60), para = naPintura(px, py, -60), ray = new T.Raycaster(de, para.sub(de).normalize(), 0, 200), h = ray.intersectObject(t3, true)[0];
      return h ? h.point.add(ray.ray.direction.clone().multiplyScalar(-frente)) : naPintura(px, py, frente); };
    J.tita = t3 || card; cena.add(J.tita); if (t3){ card.geometry.dispose(); card.material.dispose(); }   /* a textura segue no titã 3D */
    pulsos = [naFrente(.27, .336, .4), naFrente(.67, .33, .4)];
    const brasaOlho = new T.SpriteMaterial({map:a3dTexBrilho(T, [[0, 'rgba(255,170,80,1)'], [.3, 'rgba(255,90,25,.7)'], [1, 'rgba(200,40,10,0)']]), transparent:true, depthWrite:false, blending:T.AdditiveBlending, fog:false});
    const o = new T.Sprite(brasaOlho); o.position.copy(naFrente(.465, .132, .8)); o.scale.set(1.9, 1.9, 1); o.renderOrder = 5; cena.add(o); J.olhosTita = brasaOlho;   /* brasa pequena sobre o visor pintado */
  } else {
    const tit = {x:A3a ? A3a.meia + 11.5 : 19.5, z:A3a ? A3a.z1 - 1 : 62, rot:-.32};
    tit.y = (A3a ? A3a.y : 9) + 2.2 - 48;
    const u = 6, paiT = new T.Matrix4().compose(new T.Vector3(tit.x, tit.y, tit.z), new T.Quaternion().setFromEuler(new T.Euler(0, tit.rot, 0)), new T.Vector3(1, 1, 1));
    const ped = () => new T.Color(0x56505a).multiplyScalar(.85 + R.aleat() * .25);
    const entre = (a, b, r1, r2, c) => { /* cilindro de a até b (coordenadas do titã) */
      const va = new T.Vector3(...a).multiplyScalar(u), vb = new T.Vector3(...b).multiplyScalar(u), meio = va.clone().add(vb).multiplyScalar(.5), dir = vb.clone().sub(va), L = dir.length();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()), m = new T.Matrix4().compose(meio, q, new T.Vector3(1, 1, 1)).premultiply(paiT);
      pecas.push({g:new T.CylinderGeometry(r2 * u, r1 * u, L, 10), m, cor:c || ped()});
    };
    const pT = (g, x, y, z, c, o = {}) => peca(g, x * u, y * u, z * u, c || ped(), Object.assign({pai:paiT}, o));
    for (const s of [-1, 1]){
      entre([s * .55, 0, 0], [s * .6, 3.6, 0], .3, .42);                                 /* pernas */
      pT(caixa, s * .55, .9, -.05, null, {sx:.78 * u, sy:1.5 * u, sz:.78 * u});           /* grevas */
      pT(caixa, s * .55, .17, -.25, null, {sx:.72 * u, sy:.34 * u, sz:1.1 * u});          /* pés */
      pT(bola, s * 1.32, 6.72, 0, null, {sx:.78 * u, sy:.46 * u, sz:.66 * u});            /* ombreiras */
      entre([s * 1.36, 6.5, 0], [s * 1.25, 5.2, -.55], .33, .38);                         /* braço */
      entre([s * 1.25, 5.2, -.55], [s * .3, 4.92, -1.02], .28, .32);                      /* antebraço */
      pT(bola, s * .28, 4.92, -1.05, null, {sx:.34 * u, sy:.34 * u, sz:.34 * u});         /* mãos no pomo */
    }
    pT(new T.CylinderGeometry(.95, 1.32, 1, 12), 0, 3.95, 0, null, {sx:u, sy:1.15 * u, sz:u});       /* saia de placas */
    pT(new T.CylinderGeometry(1, 1, 1, 12), 0, 4.55, 0, cor(0x3e3842), {sx:1.02 * u, sy:.3 * u, sz:.7 * u});   /* cinto */
    pT(new T.CylinderGeometry(1.22, .95, 1, 10), 0, 5.8, 0, null, {sx:u, sy:2.3 * u, sz:.64 * u});   /* tronco */
    pT(caixa, 0, 5.85, -.6, cor(0x4a444e), {sx:.24 * u, sy:1.5 * u, sz:.22 * u});                    /* quilha do peitoral */
    pT(new T.CylinderGeometry(.32, .36, 1, 10), 0, 7.08, 0, null, {sx:u, sy:.45 * u, sz:u});         /* pescoço */
    pT(bola, 0, 7.55, -.08, null, {sx:.47 * u, sy:.55 * u, sz:.52 * u, rx:.3});                       /* elmo (cabeça baixa) */
    pT(caixa, 0, 7.62, -.5, cor(0x2c262e), {sx:.5 * u, sy:.2 * u, sz:.1 * u, rx:.3});                 /* fenda do visor */
    pT(caixa, 0, 8.12, .12, null, {sx:.13 * u, sy:.5 * u, sz:1.25 * u, rx:.3});                       /* crista */
    /* espada: pomo, punho, guarda e lâmina cravada */
    const aco = cor(0x3a3640);
    pT(bola, 0, 5.42, -1.05, aco, {sx:.22 * u, sy:.22 * u, sz:.22 * u});
    pT(tambor, 0, 4.95, -1.05, aco, {sx:.32 * u, sy:.8 * u, sz:.32 * u});
    pT(caixa, 0, 4.48, -1.05, aco, {sx:1.75 * u, sy:.22 * u, sz:.3 * u});
    pT(caixa, 0, 2.15, -1.05, cor(0x4a4650), {sx:.42 * u, sy:4.5 * u, sz:.1 * u});
    /* olhos em brasa (fora da malha mesclada: não recebem luz) */
    const olhos = new T.Group(); olhos.applyMatrix4(paiT); cena.add(olhos);
    for (const s of [-1, 1]){ const o = new T.Sprite(olhoMat); o.position.set(s * .16 * u, 7.62 * u, -.56 * u); o.scale.set(1.3, 1.3, 1); olhos.add(o); }
    /* pontos das correntes no titã montado: pulsos e ombros */
    const ponto = (x, y, z) => new T.Vector3(x * u, y * u, z * u).applyMatrix4(paiT);
    pulsos = [ponto(-.45, 4.9, -1.0), ponto(-1.3, 6.8, .1), ponto(.45, 4.9, -1.0), ponto(1.3, 6.8, .1)];
  }

  /* correntes: elos alternados seguindo uma curva que cede no meio */
  const elo = new T.TorusGeometry(.5, .13, 5, 10);
  const corrente = (a, b, folga, tam = 1.1) => {
    const L = a.distanceTo(b), n = Math.ceil(L / (tam * .78)), ferro = cor(0x2e2a30);
    for (let i = 0; i <= n; i++){
      const q = i / n, p = a.clone().lerp(b, q); p.y -= folga * 4 * q * (1 - q);
      const tg = b.clone().sub(a); tg.y -= folga * 4 * (1 - 2 * q); tg.normalize();
      const qq = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), tg).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), i % 2 ? Math.PI / 2 : 0));
      pecas.push({g:elo, m:new T.Matrix4().compose(p, qq, new T.Vector3(tam * 1.45, tam, tam)), cor:ferro.clone().multiplyScalar(.85 + R.aleat() * .3)});
    }
  };
  if (A3a){
    const ancora = (z) => { const x = A3a.meia + 1.1, y = A3a.y - .1; peca(caixa, x, y + .3, z, cor(0x3a3438), {sx:1.3, sy:1.1, sz:1.3, escurece:{y0:y - .5, y1:y + .8, forca:.4}}); peca(elo, x + .2, y + 1.1, z, cor(0x2e2a30), {sx:1.6, sy:1.6, sz:1.6, ry:Math.PI / 2}); return new T.Vector3(x + .5, y + 1, z); };
    if (titaImg){   /* dos grilhões dos pulsos até o portão: o colosso está preso à escadaria */
      corrente(pulsos[0], ancora(A3a.z0 + 4), 4.5, 1.6);
      corrente(pulsos[1], ancora(A3a.z1 - 3), 3.5, 1.6);
    } else {
      corrente(pulsos[0], ancora(A3a.z0 + 4), 3.5);
      corrente(pulsos[1], ancora(A3a.z1 - 3), 2.2);
      corrente(pulsos[2], topoPina(48, 58), 5);
      corrente(pulsos[3], topoPina(42, 34), 6);
    }
  }

  // Pedras e ruínas distantes não devem manter o mapa inteiro na GPU por quadro.
  J.setores=[];
  function setores(lista,material){
    const partes=new Map();
    for(const item of lista){
      const zona=Math.floor(item.m.elements[14]/64);
      if(!partes.has(zona))partes.set(zona,[]);
      partes.get(zona).push(item);
    }
    let primeiro;
    for(const lote of partes.values()){
      const mesh=new T.Mesh(a3dJuntar(T,lote),material);
      cena.add(mesh);J.setores.push(mesh);primeiro ||= mesh;
    }
    return primeiro;
  }
  if(pecasRocha.length)J.rochasEntorno=setores(pecasRocha,matRocha());
  J.pecasEntorno=setores(pecas,new T.MeshLambertMaterial({vertexColors:true}));
  [caixa, bola, rocha, coluna, tambor, elo, ...rochas].forEach(g => g.dispose());

  /* fogos distantes dos templos: brilho sem luz (barato) */
  if (fogosLonge.length){
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(fogosLonge.flatMap(v => [v.x, v.y, v.z])), 3));
    const m = new T.PointsMaterial({size:1.6, map:a3dTexBrilho(T, [[0, 'rgba(255,230,170,1)'], [.3, 'rgba(255,140,50,.8)'], [1, 'rgba(255,80,20,0)']]), transparent:true, depthWrite:false, blending:T.AdditiveBlending, sizeAttenuation:true});
    J.fogosLonge = new T.Points(g, m); cena.add(J.fogosLonge);
  }

  /* ---------- abismo: brilho de brasa no fundo e camadas de névoa ---------- */
  const brilho = new T.Mesh(new T.PlaneGeometry(320, 320), new T.MeshBasicMaterial({map:a3dTexBrilho(T, [[0, 'rgba(255,110,40,.85)'], [.45, 'rgba(160,40,30,.35)'], [1, 'rgba(60,10,20,0)']]), transparent:true, depthWrite:false, blending:T.AdditiveBlending, fog:false}));
  brilho.rotation.x = -Math.PI / 2; brilho.position.set(55, -30, fimZ / 2); brilho.renderOrder = 1; cena.add(brilho); J.brilhoAbismo = brilho;
  const texN = a3dTexNevoa(T, R);
  J.nevoas = [[-6.5, 0xb08aa0, .5, 1], [-13, 0x8a5a70, .55, -.7], [-21, 0x7a3a40, .6, .5]].map(([y, c, op, vel], i) => {
    const t = texN.clone(); t.needsUpdate = true; t.repeat.set(3 + i, 3 + i);
    const m = new T.Mesh(new T.PlaneGeometry(340, 340), new T.MeshBasicMaterial({map:t, color:c, transparent:true, opacity:op, depthWrite:false}));
    m.rotation.x = -Math.PI / 2; m.position.set(40, y, fimZ / 2); m.renderOrder = 2 + i; cena.add(m); m.userData.vel = vel; return m;
  });

  /* ---------- brasas subindo do abismo ---------- */
  const NB = 240, pb = new Float32Array(NB * 3), cb = new Float32Array(NB * 3), vb = [];
  const nascer = (i, H, primeira) => {
    pb[i * 3] = -18 + R.aleat() * 52; pb[i * 3 + 2] = H.z - 6 + R.aleat() * 48;
    pb[i * 3 + 1] = primeira ? H.y - 22 + R.aleat() * 32 : H.y - 22 - R.aleat() * 6;
    vb[i] = {v:.7 + R.aleat() * 1.5, f:.6 + R.aleat() * 1.4, fase:R.aleat() * 6.3};
  };
  for (let i = 0; i < NB; i++){ nascer(i, {x:0, y:0, z:0}, true); const k = .6 + R.aleat() * .4; cb[i * 3] = 1; cb[i * 3 + 1] = .45 * k + .15; cb[i * 3 + 2] = .12 * k; }
  const gb = new T.BufferGeometry(); gb.setAttribute('position', new T.BufferAttribute(pb, 3)); gb.setAttribute('color', new T.BufferAttribute(cb, 3));
  const brasas = new T.Points(gb, new T.PointsMaterial({size:.2, map:a3dTexBrilho(T, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), vertexColors:true, transparent:true, depthWrite:false, blending:T.AdditiveBlending, sizeAttenuation:true}));
  brasas.frustumCulled = false; brasas.renderOrder = 6; cena.add(brasas); J.brasasAbismo = brasas;   /* C3PO B3: referência p/ tingir */

  let t = 0;
  return {
    atualizar(dt){
      t += dt; const H = J.h;
      if(J.ceu&&J.cam)J.ceu.position.copy(J.cam.position);
      if (J.panorama && J.cam) J.panorama.position.copy(J.cam.position);   /* fundo "no infinito": vai junto com a câmera */
      J.nevoas.forEach((m, i) => { m.material.map.offset.x += dt * .004 * m.userData.vel; m.material.map.offset.y += dt * .0025 * (i + 1); });
      J.brilhoAbismo.material.opacity = .85 + Math.sin(t * .9) * .1 + Math.sin(t * 2.3) * .05;
      /* em pé, o titã fica a poucos metros da escada: de perto vira um bloco chapado, então se desfaz na névoa */
      const tv = J.titaPerto && H ? a3dSuave(13, 30, J.tita.position.z - H.z) : 1;
      if (J.titaPerto && J.tita){ J.tita.material.opacity = tv; J.tita.visible = tv > .02; }
      /* v0.18.2: o titã 3D respira (mesmo shader dos monstros: o peito abre e fecha), lento como um gigante */
      const UT = J.tita && J.tita.material && J.tita.material.userData && J.tita.material.userData.U;
      if (UT && UT.uResp && typeof A3D_M3 === 'object'){ UT.uT.value = t * A3D_M3.titaRitmo; UT.uResp.value = A3D_M3.titaResp; }
      if (J.olhosTita) J.olhosTita.opacity = (.75 + Math.sin(t * 1.7) * .2) * tv;
      if (J.fogosLonge) J.fogosLonge.material.size = 1.5 + Math.sin(t * 8) * .12 + Math.random() * .1;
      if (!H) return;
      for (let i = 0; i < NB; i++){
        const b = vb[i]; pb[i * 3 + 1] += b.v * dt; pb[i * 3] += Math.sin(t * b.f + b.fase) * .35 * dt; pb[i * 3 + 2] += Math.cos(t * b.f * .7 + b.fase) * .2 * dt;
        if (pb[i * 3 + 1] > H.y + 9 || pb[i * 3 + 2] < H.z - 9 || pb[i * 3 + 2] > H.z + 46) nascer(i, H, false);
      }
      gb.attributes.position.needsUpdate = true;
    },
    /* fases do chefe: o céu e o abismo esquentam */
    fase(n){
      const u2 = ceu.material.uniforms, amb = typeof a3Ambiente === 'function' ? a3Ambiente(J) : null;
      if (amb){   /* C3PO B2: com domínio, a fase intensifica a paleta dele (céu + abismo) em vez de não fazer nada */
        const k = n === 3 ? .55 : .35;
        u2.cHor.value.copy(new T.Color(amb.hor)).lerp(new T.Color(0xff5a30), k * .6);
        u2.cSol.value.copy(new T.Color(amb.sol)).lerp(new T.Color(0xffffff), k * .35);
        if (n === 3) u2.cTopo.value.copy(new T.Color(amb.topo)).multiplyScalar(.75);
        J.brilhoAbismo.material.color.copy(new T.Color(amb.hor)).lerp(new T.Color(0xffffff), .3 + k * .4);
        return;
      }
      if (n === 2){ u2.cHor.value.setHex(0x7a3440); u2.cSol.value.setHex(0xff7a44); J.brilhoAbismo.material.color.setRGB(1.15, .9, .85); }
      if (n === 3){ u2.cHor.value.setHex(0x84262c); u2.cSol.value.setHex(0xff5a30); u2.cTopo.value.setHex(0x1c0e18); J.brilhoAbismo.material.color.setRGB(1.35, .8, .7); }
    }
  };
}
