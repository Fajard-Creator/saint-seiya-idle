/* =========================================================
   HADES 3D — personagem-piloto (modelo PROCEDURAL PROVISÓRIO)
   Design original: Regalia do Eclipse Eterno + Lâmina do Último Eclipse.
   Construção: placas curvas com espessura ajustadas ao corpo, lâminas
   extrudadas com borda de prata, mechas de cabelo em fitas, materiais PBR
   com mapas de relevo/rugosidade gerados em código.
   Limite honesto: geometria gerada em código não alcança um modelo esculpido
   profissionalmente; este modelo serve de base jogável e de referência de
   proporções até a chegada do .glb (ver docs/ASSETS-HADES.md).
   ========================================================= */
function criarHades3D(T, opt = {}){
  const D = MODELOS_3D.hades, PAL = D.paleta;
  const Q = opt.qualidade === 'baixa' ? 0 : opt.qualidade === 'alta' ? 2 : 1;
  const LC = h => new T.Color(h).convertSRGBToLinear();
  const MATS = [], GEOS = [], TEXS = [];
  let seed = 7331; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- texturas geradas ---------------- */
  function canvasTex(w, h, draw, srgb){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; TEXS.push(t); return t; }
  function ruido(cel){ const g = Array.from({length:cel * cel}, rnd);
    const v = (i, j) => g[((j % cel + cel) % cel) * cel + ((i % cel + cel) % cel)];
    return (x, y) => { const fx = x * cel, fy = y * cel, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      return (v(x0, y0) * (1 - sx) + v(x0 + 1, y0) * sx) * (1 - sy) + (v(x0, y0 + 1) * (1 - sx) + v(x0 + 1, y0 + 1) * sx) * sy; }; }
  function texNormal(n, altura, forca){
    const H = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = altura(i / n, j / n);
    return canvasTex(n, n, x => { const im = x.createImageData(n, n), d = im.data;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){
        let nx = (H[j * n + (i + n - 1) % n] - H[j * n + (i + 1) % n]) * forca, ny = (H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i]) * forca, nz = 1;
        const l = Math.hypot(nx, ny, nz), o = (j * n + i) * 4; d[o] = (nx / l * .5 + .5) * 255; d[o + 1] = (ny / l * .5 + .5) * 255; d[o + 2] = (nz / l * .5 + .5) * 255; d[o + 3] = 255; }
      x.putImageData(im, 0, 0); }); }
  function texCinza(n, f){ return canvasTex(n, n, x => { const im = x.createImageData(n, n), d = im.data;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const v = clamp(f(i / n, j / n), 0, 1) * 255, o = (j * n + i) * 4; d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255; } x.putImageData(im, 0, 0); }); }
  const N = Q > 1 ? 256 : 128;
  const nz1 = ruido(6), nz2 = ruido(24), nz3 = ruido(64);
  const nMetal = texNormal(N, (x, y) => nz1(x, y) * .55 + nz2(x, y) * .3 + nz3(x, y) * .15 + Math.sin(y * N * 1.9) * .012, 2.4);
  const rMetal = texCinza(N, (x, y) => .62 + (nz1(x, y) - .5) * .5 + (nz3(x, y) - .5) * .25);
  const nFili = texNormal(N, (x, y) => { const a = Math.sin((x * 4 + Math.sin(y * Math.PI * 4) * .18) * Math.PI * 2), b = Math.abs(((x * 2 + y * 2) % 1) - .5);
    return Math.max(0, a) * .45 + (b < .05 ? .45 : 0) + nz3(x, y) * .1; }, 3.2);
  const nTecido = texNormal(N, (x, y) => (Math.sin(x * Math.PI * 2 * 40) * Math.sin(y * Math.PI * 2 * 40) * .5 + .5) * .6 + nz3(x, y) * .4, 1.6);
  const texCabelo = canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#08090d'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++){ const xx = rnd() * w, y0 = rnd() * h * .6, l = 60 + rnd() * h, c = rnd();
      x.strokeStyle = c < .22 ? `rgba(78,98,140,${.22 + rnd() * .25})` : c < .4 ? `rgba(130,140,160,${.1 + rnd() * .12})` : `rgba(0,0,0,${.35 + rnd() * .3})`;
      x.lineWidth = .5 + rnd() * 1.6; x.beginPath(); x.moveTo(xx, y0); x.quadraticCurveTo(xx + (rnd() - .5) * 6, y0 + l * .5, xx + (rnd() - .5) * 8, y0 + l); x.stroke(); }
    for (const u of [0, w]) for (let i = 0; i < 40; i++){ x.strokeStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.moveTo(u + (rnd() - .5) * 20, 0); x.lineTo(u + (rnd() - .5) * 20, h); x.stroke(); } }, true);
  const nCabelo = texNormal(N, (x, y) => Math.sin(x * Math.PI * 2 * 18 + nz2(x, y) * 4) * .5 + .5, 2.2);
  const texCapaFora = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#0d0e14'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(80,90,110,.09)'; x.lineWidth = 2;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++){ const cx = (c + (r % 2) * .5) * w / 3.5, cy = 40 + r * 72; x.beginPath(); x.arc(cx, cy, 20, 0, 7); x.stroke(); x.beginPath(); x.arc(cx + 7, cy - 4, 17, 0, 7); x.stroke(); }
    x.fillStyle = '#3a4350'; x.fillRect(0, 0, 7, h); x.fillRect(w - 7, 0, 7, h); x.fillRect(0, h - 10, w, 10); x.fillStyle = '#6A1020'; x.fillRect(9, 0, 3, h); x.fillRect(w - 12, 0, 3, h); }, true);
  const texCapaDentro = canvasTex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a0a16'); g.addColorStop(.5, '#6A1020'); g.addColorStop(1, '#3a0711');
    x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++){ x.strokeStyle = `rgba(0,0,0,${.08 + rnd() * .1})`; x.lineWidth = 2 + rnd() * 4; const u = rnd() * w; x.beginPath(); x.moveTo(u, 0); x.lineTo(u + (rnd() - .5) * 10, h); x.stroke(); } }, true);
  const texRunas = canvasTex(64, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineCap = 'square';
    x.lineWidth = 1.5; x.globalAlpha = .35; x.beginPath(); x.moveTo(w / 2, 14); x.lineTo(w / 2, h - 30); x.stroke(); x.globalAlpha = 1; x.lineWidth = 3;
    for (let i = 0; i < 13; i++){ const cy = 34 + i * 35, cx = w / 2; x.beginPath(); const k = Math.floor(rnd() * 4);
      x.moveTo(cx - 8, cy - 10); x.lineTo(cx + (k & 1 ? 8 : -2), cy); x.lineTo(cx - 8, cy + 10); if (k & 2){ x.moveTo(cx + 8, cy - 10); x.lineTo(cx + 8, cy + 10); } else { x.moveTo(cx + 2, cy - 12); x.lineTo(cx + 9, cy - 4); }
      x.stroke(); } }, false);
  const texIris = canvasTex(192, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8c93a3'); g.addColorStop(.45, '#e4e7ee'); g.addColorStop(1, '#c9ced8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * .53, R = 27, gi = x.createRadialGradient(cx, cy, 2, cx, cy, R);
    gi.addColorStop(0, '#0f3d39'); gi.addColorStop(.35, '#2f8f80'); gi.addColorStop(.7, '#66D6C2'); gi.addColorStop(.92, '#1f5a55'); gi.addColorStop(1, '#0a1a1c');
    x.save(); x.translate(cx, cy); x.scale(1.06, 1); x.fillStyle = gi; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
    x.strokeStyle = 'rgba(200,255,240,.18)'; x.lineWidth = 1; for (let i = 0; i < 40; i++){ const a = i / 40 * 6.283; x.beginPath(); x.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); x.lineTo(Math.cos(a + .1) * (R - 3), Math.sin(a + .1) * (R - 3)); x.stroke(); }
    x.fillStyle = '#020405'; x.beginPath(); x.arc(0, 0, 8.5, 0, 7); x.fill(); x.restore();
    x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(cx - 9, cy - 9, 4, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(cx + 8, cy + 6, 2, 0, 7); x.fill();
    const s = x.createLinearGradient(0, 0, 0, h * .5); s.addColorStop(0, 'rgba(10,10,16,.75)'); s.addColorStop(1, 'rgba(10,10,16,0)'); x.fillStyle = s; x.fillRect(0, 0, w, h * .5); }, true);
  const texBrilho = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  const texFumaca = canvasTex(64, 64, (x, w) => { for (let i = 0; i < 14; i++){ const cx = 16 + rnd() * 32, cy = 16 + rnd() * 32, r = 8 + rnd() * 14, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); } });

  /* ---------------- materiais PBR ---------------- */
  const reg = m => (MATS.push(m), m);
  const V2 = v => new T.Vector2(v, v);
  const metal = (hex, rough, nscale = .35, o = {}) => reg(new T.MeshPhysicalMaterial(Object.assign({color:LC(hex), metalness:.88, roughness:rough, roughnessMap:rMetal, normalMap:nMetal, normalScale:V2(nscale), clearcoat:.3, clearcoatRoughness:.3, envMapIntensity:1.3}, o)));
  /* contraste entre metal polido (obsidiana) e fosco (negro-azulado, grafite) */
  const mObs = metal(PAL.obsidiana, .3), mAzul = metal(PAL.negroAzul, .58, .45, {clearcoat:.12}), mGraf = metal(PAL.grafite, .72, .55, {clearcoat:0}), mAco = metal(PAL.aco, .4);
  const mPrata = reg(new T.MeshPhysicalMaterial({color:LC(PAL.prata), metalness:1, roughness:.26, normalMap:nFili, normalScale:V2(.45), envMapIntensity:1.25, clearcoat:.2}));
  const mPrataL = reg(new T.MeshPhysicalMaterial({color:LC(PAL.prataLum), metalness:1, roughness:.15, envMapIntensity:1.35}));
  const mTecido = reg(new T.MeshStandardMaterial({color:LC('#0c0d12'), roughness:.88, normalMap:nTecido, normalScale:V2(.7)}));
  const mTecidoD = reg(new T.MeshStandardMaterial({color:LC('#0b0c11'), roughness:.9, normalMap:nTecido, normalScale:V2(.7), side:T.DoubleSide}));
  const mCouro = reg(new T.MeshStandardMaterial({color:LC('#140f12'), roughness:.7, normalMap:nTecido, normalScale:V2(1)}));
  /* pele: sombreamento facial pintado no mapa UV da esfera do crânio (frente em u = 0,25) */
  const texPele = canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#cdc7d2'; x.fillRect(0, 0, w, h);
    const mancha = (cx, cy, rx, ry, cor, a) => { x.save(); x.translate(cx, cy); x.scale(rx / ry, 1); const g = x.createRadialGradient(0, 0, 0, 0, 0, ry);
      g.addColorStop(0, cor.replace('A', a)); g.addColorStop(1, cor.replace('A', 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, ry, 0, 7); x.fill(); x.restore(); };
    const F = 128;
    [-1, 1].forEach(s => {
      mancha(F + s * 31, 121, 24, 12, 'rgba(70,58,82,A)', .55);   /* órbitas */
      mancha(F + s * 33, 112, 16, 4, 'rgba(60,48,70,A)', .5);     /* vinco da pálpebra */
      mancha(F + s * 30, 101, 26, 6, 'rgba(240,236,244,A)', .35); /* arco da sobrancelha */
      mancha(F + s * 40, 158, 12, 22, 'rgba(90,76,100,A)', .35);  /* sob as maçãs */
      mancha(F + s * 38, 140, 14, 8, 'rgba(236,230,240,A)', .25); /* maçãs discretas */
      mancha(F + s * 7, 140, 3, 14, 'rgba(90,78,100,A)', .4);     /* laterais do nariz */
      mancha(F + s * 62, 125, 18, 40, 'rgba(110,98,120,A)', .3);  /* têmporas */
    });
    mancha(F, 128, 4, 16, 'rgba(244,240,248,A)', .35);            /* dorso do nariz */
    mancha(F, 171, 14, 4, 'rgba(150,96,112,A)', .5);              /* lábios */
    mancha(F, 186, 10, 5, 'rgba(236,230,240,A)', .3);             /* queixo */
    const g = x.createLinearGradient(0, h * .72, 0, h); g.addColorStop(0, 'rgba(60,50,70,0)'); g.addColorStop(1, 'rgba(60,50,70,.55)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, true);
  const mPele = reg(new T.MeshStandardMaterial({color:LC('#ffffff'), map:texPele, roughness:.55, emissive:LC('#141218'), emissiveIntensity:.05}));
  const mPeleLisa = reg(new T.MeshStandardMaterial({color:LC('#c9c3cf'), roughness:.55}));
  const mCabelo = reg(new T.MeshStandardMaterial({color:LC('#ffffff'), map:texCabelo, roughness:.46, metalness:0, normalMap:nCabelo, normalScale:V2(.6), side:T.DoubleSide, envMapIntensity:.7}));
  const mTraco = reg(new T.MeshStandardMaterial({color:LC('#07070b'), roughness:.6}));
  const mLabio = reg(new T.MeshStandardMaterial({color:LC('#8a6a74'), roughness:.5}));
  const mOlho = reg(new T.MeshStandardMaterial({map:texIris, roughness:.12, emissive:LC('#66D6C2'), emissiveIntensity:.12}));
  const mOlhoBrilho = reg(new T.MeshBasicMaterial({color:LC(PAL.verde).multiplyScalar(2.2), transparent:true, opacity:0, blending:T.AdditiveBlending, depthWrite:false}));
  const mVerde = reg(new T.MeshStandardMaterial({color:LC('#0c3a34'), emissive:LC(PAL.verde), emissiveIntensity:1.8, roughness:.18, metalness:.3}));
  const mVerdeLinha = reg(new T.MeshStandardMaterial({color:LC('#081c1a'), emissive:LC(PAL.verde), emissiveIntensity:.8, roughness:.3}));
  const mRubi = reg(new T.MeshStandardMaterial({color:LC('#3a050b'), emissive:LC(PAL.rubro), emissiveIntensity:2.2, roughness:.15, metalness:.2}));
  const mNucleoEspada = reg(new T.MeshPhysicalMaterial({color:LC(PAL.obsidiana), metalness:1, roughness:.16, clearcoat:.6, envMapIntensity:1.4, emissive:LC(PAL.rubro), emissiveMap:texRunas, emissiveIntensity:.8}));
  const mCapaFora = reg(new T.MeshStandardMaterial({color:LC('#ffffff'), map:texCapaFora, roughness:.82, normalMap:nTecido, normalScale:V2(.5), side:T.BackSide}));
  const mCapaDentro = reg(new T.MeshStandardMaterial({color:LC('#ffffff'), map:texCapaDentro, roughness:.62, side:T.FrontSide}));
  const mAuraRubra = reg(new T.MeshBasicMaterial({color:LC(PAL.rubro).multiplyScalar(1.6), transparent:true, opacity:.1, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide}));

  /* ---------------- geometria ---------------- */
  let PECA = 'corpo';
  const PECAS = {};
  function malha(g, m, pai, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0){
    GEOS.push(g); const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
    o.castShadow = o.receiveShadow = true; o.userData.peca = PECA; o.name = PECA; pai.add(o); return o; }
  /* perfis por interpolação linear: [[r, y], ...] (y crescente) e [[t, v], ...] */
  const perfil = pts => y => { if (y <= pts[0][1]) return pts[0][0]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][1]){ const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return pts[pts.length - 1][0]; };
  const lin = pts => t => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]){ const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); } return pts[pts.length - 1][1]; };
  const cte = v => () => v;
  function torno(pts, seg, sx = 1, sz = 1){ const c = new T.SplineCurve(pts.map(([r, y]) => new T.Vector2(r, y)));
    const g = new T.LatheGeometry(c.getPoints(Q > 1 ? 22 : 12), seg || (Q > 1 ? 28 : 16)); g.scale(sx, 1, sz); return g; }
  /* placa curva com espessura em volta do eixo Y local (ajustada ao corpo).
     o: {y0, y1 (y1>y0), raio(y), esq(t), dir(t) (ângulos, 0 = frente), esp, sx, sz} */
  function placa(o){
    const nu = o.nu || (Q > 1 ? 14 : 8), nv = o.nv || (Q > 1 ? 10 : 6), esp = o.esp != null ? o.esp : .012, sx = o.sx || 1, sz = o.sz || 1;
    const pos = [], uv = [], idx = [];
    for (let L = 0; L < 2; L++) for (let j = 0; j <= nv; j++){ const t = j / nv, y = o.y0 + (o.y1 - o.y0) * t, a0 = o.esq(t), a1 = o.dir(t);
      for (let i = 0; i <= nu; i++){ const s = i / nu, a = a0 + (a1 - a0) * s, r = o.raio(y) + (L ? 0 : esp); pos.push(Math.sin(a) * r * sx, y, Math.cos(a) * r * sz); uv.push(s * (a1 - a0) * 1.5, y * 3); } }
    const W = nu + 1, LY = (nv + 1) * W;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c, a + LY, c + LY, b + LY, b + LY, c + LY, d + LY); }
    for (let j = 0; j < nv; j++){ let o0 = j * W, o1 = o0 + W; idx.push(o0, o1, o0 + LY, o1, o1 + LY, o0 + LY); o0 = j * W + nu; o1 = o0 + W; idx.push(o0, o0 + LY, o1, o1, o0 + LY, o1 + LY); }
    for (let i = 0; i < nu; i++){ let o0 = i, o1 = i + 1; idx.push(o0, o0 + LY, o1, o1, o0 + LY, o1 + LY); o0 = nv * W + i; o1 = o0 + 1; idx.push(o0, o1, o0 + LY, o1, o1 + LY, o0 + LY); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* placa + borda de prata (cópia maior por baixo) */
  function placaB(pai, o, m, borda = mPrata, folga = .045, extY = .008){
    const p = malha(placa(o), m, pai);
    malha(placa(Object.assign({}, o, {esp:(o.esp != null ? o.esp : .012) * .7, raio:y => o.raio(y) - .002, y0:o.y0 - extY, y1:o.y1 + extY, esq:t => o.esq(t) - folga, dir:t => o.dir(t) + folga})), borda, pai);
    return p; }
  const espelhar = o => Object.assign({}, o, {esq:t => -o.dir(t), dir:t => -o.esq(t)});
  function ext(pts, prof, bisel = .003){ const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(s, {depth:prof, bevelEnabled:bisel > 0, bevelThickness:bisel, bevelSize:bisel, bevelSegments:1, curveSegments:4, steps:1});
    g.translate(0, 0, -prof / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3); return g; }
  /* contorno de lâmina apontando para +x: base em 0, ponta em L, curvatura cv */
  function contornoLamina(L, w, cv = .1, entalhe = true){
    const pts = [], n = Q > 1 ? 12 : 8;
    for (let i = 0; i <= n; i++){ const t = i / n; pts.push([L * t, w * .5 * Math.pow(1 - t, .8) + cv * L * t * t]); }
    for (let i = n - 1; i >= 0; i--){ const t = i / n; let y = -w * .5 * Math.pow(1 - t, 1.15) + cv * L * t * t * .92; if (entalhe && t > .1 && t < .2) y += w * .22; pts.push([L * t, y]); }
    return pts; }
  const mx = (pts, s) => s < 0 ? pts.map(p => [-p[0], p[1]]) : pts;
  function lamina(pai, L, w, s, m, pos, rot, o = {}){
    const prof = o.prof || .02, c = mx(contornoLamina(L, w, o.cv != null ? o.cv : .1, o.entalhe !== false), s);
    const g = new T.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.set(rot[0], rot[1], rot[2]); pai.add(g);
    malha(ext(c, prof), m, g);
    malha(ext(mx(contornoLamina(L * 1.03, w * (L > .5 ? 1.2 : 1.32), o.cv != null ? o.cv : .1, o.entalhe !== false), s), prof * .5, .002), o.borda || mPrata, g);
    if (o.linha) [1, -1].forEach(f => malha(ext(mx(contornoLamina(L * .72, w * .13, o.cv != null ? o.cv : .1, false), s).map(p => [p[0] + s * L * .08, p[1]]), .002, 0), mVerdeLinha, g, 0, 0, f * (prof / 2 + .0035)));
    return g; }
  function barra(pai, p0, p1, w, prof, m){ const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy);
    const pts = [[0, -w * .5], [L * .15, -w * .7], [L, -w * .25], [L + w * .5, 0], [L, w * .25], [L * .15, w * .7], [0, w * .5]];
    const g = malha(ext(pts, prof), m, pai, p0[0], p0[1], (p0[2] + p1[2]) / 2, 0, 0, Math.atan2(dy, dx));
    malha(ext(pts.map(([x, y]) => [x, y * 1.45]), prof * .5, .002), mPrata, g); return g; }
  /* emblema original do eclipse: disco, anel, crescente espectral e raios */
  function emblema(pai, r, x, y, z, rot = [0, 0, 0]){
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rot[0], rot[1], rot[2]); pai.add(g);
    malha(new T.CylinderGeometry(r, r, r * .3, 32), mObs, g, 0, 0, 0, Math.PI / 2);
    malha(new T.TorusGeometry(r, r * .14, 8, 40), mPrataL, g, 0, 0, r * .12);
    const sh = new T.Shape(); sh.absarc(0, 0, r * .72, 0, Math.PI * 2, false); const h = new T.Path(); h.absarc(r * .26, r * .16, r * .64, 0, Math.PI * 2, true); sh.holes.push(h);
    malha(new T.ShapeGeometry(sh, 24), mVerde, g, 0, 0, r * .17);
    [[0, -1, 1.9], [0, 1, 1.15], [-1, 0, 1.15], [1, 0, 1.15]].forEach(([ax, ay, k]) => {
      const a = Math.atan2(ay, ax), pts = [[0, -r * .1], [r * .55 * k, 0], [0, r * .1]];
      malha(ext(pts, r * .12, .001), mPrata, g, Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, 0, 0, 0, a); });
    return g; }

  /* ---------------- esqueleto (metros; ~2,25 m, ~8 cabeças) ---------------- */
  const root = new T.Group(); root.name = 'Hades';
  const fxRoot = new T.Group(); fxRoot.name = 'HadesFx';
  const B = {};
  const osso = (nome, pai, x, y, z) => { const g = new T.Group(); g.name = nome; g.position.set(x, y, z); pai.add(g); B[nome] = g; return g; };
  osso('quadril', root, 0, 1.1, 0); osso('coluna', B.quadril, 0, .1, 0); osso('peito', B.coluna, 0, .26, 0);
  osso('pescoco', B.peito, 0, .4, 0); osso('cabeca', B.pescoco, 0, .1, .01);
  const LADOS = [[-1, 'D'], [1, 'E']]; /* D = direita (x negativo; o personagem olha para +z) */
  LADOS.forEach(([s, L]) => {
    osso('braco' + L, B.peito, s * .2, .33, -.01); osso('antebraco' + L, B['braco' + L], 0, -.31, 0); osso('mao' + L, B['antebraco' + L], 0, -.27, 0);
    osso('ombreira' + L, B.peito, s * .2, .33, -.01);
    osso('coxa' + L, B.quadril, s * .095, -.05, 0); osso('canela' + L, B['coxa' + L], 0, -.5, 0); osso('pe' + L, B['canela' + L], 0, -.47, 0);
    osso('faldra' + L, B.quadril, s * .095, -.05, 0);
  });
  osso('faldraF', B.quadril, 0, .06, 0); osso('faldraT', B.quadril, 0, .06, 0);
  B.pescoco.position.y = .4;
  const BASE_QUADRIL_Y = B.quadril.position.y;

  /* ---------------- corpo (traje escuro sob a armadura) ---------------- */
  const rQ = perfil([[.1, -.17], [.135, -.12], [.152, -.05], [.148, .03], [.13, .1], [.128, .16]]);
  const rAbd = perfil([[.128, -.05], [.12, .05], [.125, .15], [.14, .27]]);
  const rPeito = perfil([[.14, -.03], [.163, .06], [.178, .16], [.18, .25], [.165, .32], [.12, .37], [.05, .405]]);
  malha(torno([[.1, -.17], [.135, -.12], [.152, -.05], [.148, .03], [.13, .12]], 0, 1, .74), mTecido, B.quadril);
  malha(torno([[.128, -.06], [.12, .05], [.125, .15], [.14, .28]], 0, 1, .72), mTecido, B.coluna);
  malha(torno([[.14, -.03], [.163, .06], [.178, .16], [.18, .25], [.165, .32], [.12, .37], [.05, .405]], 0, 1, .64), mTecido, B.peito);
  malha(torno([[.054, -.03], [.049, .04], [.05, .075]], 0), mTecido, B.pescoco); /* gola alta do traje */
  malha(torno([[.046, .06], [.045, .1], [.048, .13]], 0), mPeleLisa, B.pescoco);
  LADOS.forEach(([s, L]) => {
    malha(new T.SphereGeometry(.062, 14, 10), mTecido, B['braco' + L], 0, -.02, 0);
    malha(torno([[.036, -.31], [.042, -.26], [.05, -.14], [.054, -.04], [.05, .02]], 0, 1, .95), mTecido, B['braco' + L]);
    malha(torno([[.028, -.27], [.033, -.22], [.042, -.1], [.044, -.03], [.04, .01]], 0, 1, .95), mTecido, B['antebraco' + L]);
    malha(torno([[.055, -.5], [.068, -.36], [.08, -.18], [.086, -.04], [.08, .02]], 0, 1, .95), mTecido, B['coxa' + L]);
    malha(torno([[.034, -.46], [.042, -.36], [.056, -.16], [.055, -.06], [.05, .02]], 0), mTecido, B['canela' + L]);
  });

  /* ---------------- peitoral (Regalia do Eclipse Eterno) ---------------- */
  PECA = 'peitoral';
  const PEITO = {sz:.64};
  const peitoE = {y0:.1, y1:.33, raio:y => rPeito(y) + .012, esq:lin([[0, .07], [.72, .07], [1, .5]]), dir:lin([[0, 1.05], [.5, 1.36], [1, 1.2]]), sz:.64};
  placaB(B.peito, peitoE, mObs); placaB(B.peito, espelhar(peitoE), mObs);
  placaB(B.peito, {y0:-.02, y1:.105, raio:y => rPeito(y) + .01, esq:lin([[0, -.9], [1, -1.18]]), dir:lin([[0, .9], [1, 1.18]]), sz:.64}, mAzul);
  malha(placa({y0:-.04, y1:.34, raio:y => rPeito(y) + .03, esp:.014, esq:lin([[0, 0], [.12, -.075], [.85, -.06], [1, -.1]]), dir:lin([[0, 0], [.12, .075], [.85, .06], [1, .1]]), sz:.64}), mPrataL, B.peito);
  placaB(B.peito, {y0:-.02, y1:.34, raio:y => rPeito(y) + .012, esq:cte(Math.PI - 1.15), dir:cte(Math.PI + 1.15), sz:.64}, mAzul);
  const colE = {y0:.33, y1:.53, raio:perfil([[.118, .33], [.094, .43], [.104, .53]]), esq:lin([[0, .75], [1, 1.6]]), dir:lin([[0, 3.0], [.55, 2.6], [1, 2.05]]), sz:.86, esp:.01};
  placaB(B.peito, colE, mObs, mPrata, .05); placaB(B.peito, espelhar(colE), mObs, mPrata, .05);
  placaB(B.peito, {y0:.33, y1:.48, raio:perfil([[.118, .33], [.1, .48]]), esq:lin([[0, Math.PI - .32], [1, Math.PI - .04]]), dir:lin([[0, Math.PI + .32], [1, Math.PI + .04]]), sz:.86, esp:.01}, mAzul);
  emblema(B.peito, .042, 0, .205, rPeito(.205) * .64 + .055);
  /* lâminas abdominais segmentadas (sobrepostas de cima para baixo) */
  PECA = 'peitoral';
  [[.16, .25], [.07, .165], [-.02, .075]].forEach(([y0, y1], j) => {
    const off = .016 - j * .003;
    malha(placa({y0, y1, raio:y => rAbd(y) + off, esq:lin([[0, -.7 - .05 * j], [1, -.95 + .05 * j]]), dir:lin([[0, .7 + .05 * j], [1, .95 - .05 * j]]), sz:.72}), j % 2 ? mAzul : mObs, B.coluna);
    malha(placa({y0:y0 - .004, y1:y0 + .011, esp:.004, raio:y => rAbd(y) + off + .011, esq:cte(-.78 - .05 * j), dir:cte(.78 + .05 * j), sz:.72}), mPrata, B.coluna);
  });

  /* ---------------- cintura ---------------- */
  PECA = 'cintura';
  malha(placa({y0:.055, y1:.108, raio:y => rQ(y) + .016, esq:cte(-Math.PI), dir:cte(Math.PI), esp:.014, nu:Q > 1 ? 40 : 24}), mObs, B.quadril);
  [.05, .108].forEach(y => malha(placa({y0:y, y1:y + .008, raio:() => rQ(y) + .028, esq:cte(-Math.PI), dir:cte(Math.PI), esp:.005, nu:Q > 1 ? 40 : 24, nv:1}), mPrata, B.quadril));
  emblema(B.quadril, .03, 0, .08, rQ(.08) * .74 + .04);
  /* faldra frontal longa + tecido (acompanham as coxas) */
  const fF = new T.Group(); fF.position.y = -.06; B.faldraF.add(fF);
  placaB(fF, {y0:-.46, y1:.04, raio:perfil([[.2, -.46], [.165, -.1], [.158, .04]]), esq:lin([[0, 0], [.12, -.3], [.75, -.34], [1, -.3]]), dir:lin([[0, 0], [.12, .3], [.75, .34], [1, .3]]), sz:.74}, mObs);
  malha(placa({y0:-.36, y1:-.04, esp:.004, raio:perfil([[.2, -.46], [.165, -.1], [.158, .04]]).bind(null), esq:cte(-.035), dir:cte(.035), sz:.74, nu:2}), mVerdeLinha, fF).position.z = .016;
  malha(placa({y0:-.52, y1:.03, raio:perfil([[.19, -.52], [.15, -.1], [.145, .03]]), esq:lin([[0, -.62], [1, -.5]]), dir:lin([[0, .62], [1, .5]]), sz:.74, esp:.004}), mTecidoD, fF);
  const fT = new T.Group(); fT.position.y = -.06; B.faldraT.add(fT);
  malha(placa({y0:-.5, y1:.03, raio:perfil([[.19, -.5], [.155, -.1], [.15, .03]]), esq:cte(Math.PI - .7), dir:cte(Math.PI + .7), sz:.74, esp:.004}), mTecidoD, fT);
  [-1, 1].forEach(s => placaB(fT, {y0:-.3, y1:.02, raio:perfil([[.2, -.3], [.16, .02]]), esq:lin([[0, Math.PI + s * .1 - .32], [1, Math.PI + s * .1 - .28]]), dir:lin([[0, Math.PI + s * .1 + .32], [1, Math.PI + s * .1 + .28]]), sz:.74}, mAzul));
  /* faldras laterais em camadas (pivô na articulação do quadril) */
  LADOS.forEach(([s, L]) => { const g = new T.Group(); g.position.set(-s * .095, .05, 0); B['faldra' + L].add(g);
    for (let k = 2; k >= 0; k--){ const y0 = -.21 - .075 * k, y1 = .06 - .08 * k, c = s * 1.3;
      placaB(g, {y0, y1, raio:y => rQ(Math.max(y, -.17)) + .028 + .012 * (2 - k) + (y1 - y) * .14, esq:lin([[0, c - .5 + s * .08], [1, c - .58]]), dir:lin([[0, c + .5 + s * .08], [1, c + .58]]), sz:.78}, k % 2 ? mObs : mAzul); } });

  /* ---------------- ombreiras ---------------- */
  PECA = 'ombreiras';
  LADOS.forEach(([s, L]) => { const g = new T.Group(); g.scale.setScalar(1.32); g.position.set(s * .015, .01, 0); B['ombreira' + L].add(g);
    const lado = s * Math.PI / 2;
    /* tampa angular (sem domo arredondado) + lâminas sobrepostas que se abrem para fora */
    placaB(g, {y0:.015, y1:.088, nv:3, raio:perfil([[.104, .015], [.078, .06], [.03, .088]]), esq:cte(lado - 1.75), dir:cte(lado + 1.75), esp:.012}, mAzul);
    for (let k = 2; k >= 0; k--){ const y0 = -.07 - .048 * k, y1 = .03 - .048 * k;
      placaB(g, {y0, y1, nv:4, raio:y => .1 + .013 * k + (y1 - y) * .32, esq:lin([[0, lado - 1.5 + .1 * k], [1, lado - 1.7]]), dir:lin([[0, lado + 1.5 - .1 * k], [1, lado + 1.7]]), esp:.012}, k % 2 ? mAzul : mObs); }
    [[.38, .13, .7, .08, -.03, -.4], [.33, .115, .48, .05, -.01, -.3], [.27, .1, .26, .02, .01, -.2]].forEach(([l, w, ang, y, z, rx], i) =>
      lamina(g, l, w, s, i % 2 ? mAzul : mObs, [s * .04, y, z], [rx, -s * .12, s * ang], {cv:.12, prof:.016}));
    malha(new T.SphereGeometry(.007, 10, 8), mVerde, g, s * .07, .0, .085);
  });

  /* ---------------- braçadeiras e manoplas ---------------- */
  const dedos = {D:[], E:[]}, polegar = {};
  LADOS.forEach(([s, L]) => {
    PECA = 'bracadeiras';
    const br = B['braco' + L], an = B['antebraco' + L], mao = B['mao' + L];
    placaB(br, {y0:-.25, y1:-.07, raio:y => perfil([[.036, -.31], [.042, -.26], [.05, -.14], [.054, -.04]])(y) + .012, esq:lin([[0, s * Math.PI / 2 - 1.2], [1, s * Math.PI / 2 - 1.5]]), dir:lin([[0, s * Math.PI / 2 + 1.2], [1, s * Math.PI / 2 + 1.5]]), sz:.95}, mAzul);
    lamina(br, .085, .055, 1, mObs, [0, -.29, -.035], [0, Math.PI / 2, -.4], {cv:.05, prof:.014});
    const rA = perfil([[.028, -.27], [.033, -.22], [.042, -.1], [.044, -.03]]);
    placaB(an, {y0:-.235, y1:-.03, raio:y => rA(y) + .012, esq:lin([[0, s * Math.PI / 2 - 2.2], [1, s * Math.PI / 2 - 2.5]]), dir:lin([[0, s * Math.PI / 2 + 2.2], [1, s * Math.PI / 2 + 2.5]]), sz:.95}, mObs);
    lamina(an, .13, .032, s, mAzul, [s * .056, -.17, 0], [0, 0, s * Math.PI / 2], {cv:.04, prof:.012, entalhe:false});
    lamina(an, .09, .026, s, mObs, [s * .052, -.08, -.016], [0, -s * .3, s * Math.PI / 2], {cv:.04, prof:.012, entalhe:false});
    malha(placa({y0:-.255, y1:-.232, raio:() => .037, esq:cte(-Math.PI), dir:cte(Math.PI), esp:.005, nu:24, nv:1}), mPrata, an);
    PECA = 'manoplas';
    malha(ext([[-.03, 0], [.03, 0], [.036, -.03], [.034, -.08], [-.034, -.083], [-.036, -.03]], .026, .004), mObs, mao, 0, 0, 0, 0, Math.PI / 2);
    const dors = malha(ext([[-.028, -.004], [.028, -.004], [.032, -.06], [0, -.08], [-.032, -.06]], .008, .002), mAzul, mao, s * .017, 0, 0, 0, Math.PI / 2);
    malha(ext([[-.033, 0], [.033, 0], [.037, -.064], [0, -.088], [-.037, -.064]], .004, .001), mPrata, mao, s * .0145, 0, 0, 0, Math.PI / 2);
    [[.026, [.04, .027, .022], .0088], [.009, [.044, .029, .023], .009], [-.008, [.041, .027, .022], .0086], [-.025, [.033, .022, .018], .0076]].forEach(([z, lens, r], f) => {
      const cadeia = []; let pai = mao, y = -.083;
      lens.forEach((len, k) => { const j = new T.Group(); j.position.set(0, k ? -lens[k - 1] : y, k ? 0 : z); pai.add(j); cadeia.push(j);
        malha(new T.CylinderGeometry(r * (1 - .12 * k) * .88, r * (1 - .12 * k), len, 7).translate(0, -len / 2, 0), k === 2 ? mPrata : mObs, j);
        pai = j; });
      cadeia[0].rotation.x = (f - 1.5) * .05; dedos[L].push(cadeia); });
    const p1 = new T.Group(); p1.position.set(-s * .008, -.025, .036); mao.add(p1); const p2 = new T.Group(); p2.position.y = -.032; p1.add(p2);
    malha(new T.CylinderGeometry(.0085, .0098, .032, 7).translate(0, -.016, 0), mObs, p1); malha(new T.CylinderGeometry(.0072, .0085, .026, 7).translate(0, -.013, 0), mPrata, p2);
    polegar[L] = [p1, p2];
  });

  /* ---------------- grevas e botas ---------------- */
  LADOS.forEach(([s, L]) => {
    PECA = 'grevas';
    const cx = B['coxa' + L], ca = B['canela' + L], pe = B['pe' + L];
    const rC = perfil([[.055, -.5], [.068, -.36], [.08, -.18], [.086, -.04]]), rCa = perfil([[.034, -.46], [.042, -.36], [.056, -.16], [.055, -.06]]);
    placaB(cx, {y0:-.43, y1:-.1, raio:y => rC(y) + .013, esq:lin([[0, -.9], [1, -1.25]]), dir:lin([[0, .9], [1, 1.25]]), sz:.95}, mAzul);
    placaB(cx, {y0:-.3, y1:-.06, raio:y => rC(y) + .011, esq:cte(s * 1.57 - .55), dir:cte(s * 1.57 + .55), sz:.95}, mObs);
    malha(ext([[0, .075], [.05, 0], [0, -.07], [-.05, 0]], .028, .004), mObs, ca, 0, 0, .064, -.1);
    malha(ext([[0, .094], [.063, 0], [0, -.088], [-.063, 0]], .014, .002), mPrata, ca, 0, 0, .06, -.1);
    malha(new T.SphereGeometry(.009, 8, 6), mVerde, ca, 0, 0, .084);
    lamina(ca, .13, .035, s, mObs, [s * .055, 0, .015], [0, -s * .35, s * (Math.PI / 2 - .3)], {cv:.08, prof:.012});
    placaB(ca, {y0:-.4, y1:-.05, raio:y => rCa(y) + .012, esq:lin([[0, -1.4], [1, -1.75]]), dir:lin([[0, 1.4], [1, 1.75]])}, mObs);
    malha(placa({y0:-.38, y1:-.07, raio:y => rCa(y) + .024, esq:lin([[0, -.03], [1, -.06]]), dir:lin([[0, .03], [1, .06]]), esp:.008}), mPrataL, ca);
    lamina(ca, .15, .035, s, mAzul, [s * .06, -.17, -.01], [0, -s * .25, s * (Math.PI / 2 - .2)], {cv:.06, prof:.012});
    malha(placa({y0:-.475, y1:-.41, raio:() => .046, esq:cte(-Math.PI), dir:cte(Math.PI), esp:.008, nu:24, nv:2}), mPrata, ca);
    PECA = 'botas';
    malha(ext([[-.06, -.08], [.16, -.08], [.168, -.066], [.12, -.045], [.04, -.012], [.035, .04], [-.05, .04], [-.066, -.03]], .085, .006), mObs, pe, 0, 0, 0, 0, -Math.PI / 2);
    malha(ext([[.085, -.081], [.168, -.076], [.174, -.062], [.122, -.042], [.088, -.05]], .091, .003), mPrata, pe, 0, 0, 0, 0, -Math.PI / 2);
    malha(new T.BoxGeometry(.084, .012, .235), mGraf, pe, 0, -.085, .05);
  });

  /* ---------------- cabeça e rosto ---------------- */
  PECA = 'rosto';
  const HC = [0, .125, .008]; /* centro do crânio no espaço do osso da cabeça */
  const cranioG = new T.SphereGeometry(1, Q > 1 ? 44 : 28, Q > 1 ? 32 : 20);
  { const p = cranioG.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let X = x * .089, Y = y * .132, Z = z * .112;
      if (y < 0){ const k = Math.pow(-y, 1.35); X *= 1 - .5 * k; Z *= z > 0 ? 1 - .1 * k : 1 - .38 * k; }
      if (y > .15 && z < 0) Z *= 1.05;
      X *= 1 - .07 * Math.max(0, z);
      if (z > .4) for (const s of [-1, 1]){ const dx = X - s * .034, dy = Y - .01; Z -= .0065 * Math.exp(-(dx * dx + dy * dy) / (.017 * .017)); }
      if (z > .6 && Math.abs(X) < .014 && Y < .03 && Y > -.045) Z += .005 * (1 - Math.abs(X) / .014);
      if (z > .3 && y < -.2 && y > -.75) for (const s of [-1, 1]){ const dx = X - s * .052; Z += .004 * Math.exp(-(dx * dx) / (.012 * .012)) * (y > -.5 ? 1 : .5); }
      p.setXYZ(i, X + HC[0], Y + HC[1], Z + HC[2]); }
    cranioG.computeVertexNormals(); }
  const cab = B.cabeca;
  malha(cranioG, mPele, cab);
  malha(ext([[0, .042], [.021, .0], [.017, -.007], [0, -.01]], .015, .002), mPeleLisa, cab, 0, HC[1] - .03, .114, 0, -Math.PI / 2);
  const amendoa = (w, h, n = 12) => { const pts = []; for (let i = 0; i <= n; i++){ const t = i / n; pts.push([-w / 2 + w * t, h * .5 * Math.pow(Math.sin(Math.PI * t), .75) + (t - .5) * h * .4]); }
    for (let i = n - 1; i > 0; i--){ const t = i / n; pts.push([-w / 2 + w * t, -h * .4 * Math.pow(Math.sin(Math.PI * t), 1.1) + (t - .5) * h * .25]); } return pts; };
  function formaPlana(pts){ const g = new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))));
    const p = g.attributes.position, uv = g.attributes.uv; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < p.count; i++){ x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), (p.getY(i) - y0) / (y1 - y0)); return g; }
  const olhosBrilho = [];
  LADOS.forEach(([s]) => {
    const ey = HC[1] + .01, ez = .107, ex = s * .034, ry = s * .32;
    const olho = mx(amendoa(.034, .0112), s);
    malha(formaPlana(olho), mOlho, cab, ex, ey, ez, 0, ry);
    const ob = malha(formaPlana(olho), mOlhoBrilho, cab, ex, ey, ez + .0012, 0, ry); ob.userData.dyn = true; ob.castShadow = false; olhosBrilho.push(ob);
    const lid = []; for (let i = 0; i <= 12; i++){ const t = i / 12; lid.push([-.017 + .034 * t, .0056 * Math.pow(Math.sin(Math.PI * t), .75) + (t - .5) * .0045]); }
    lid.push([.0205, .0052]); for (let i = 12; i >= 0; i--){ const t = i / 12; lid.push([-.017 + .034 * t, .0056 * Math.pow(Math.sin(Math.PI * t), .75) + (t - .5) * .0045 + .0016 + .001 * t]); }
    malha(formaPlana(mx(lid, s)), mTraco, cab, ex, ey, ez + .0015, 0, ry);
    malha(formaPlana(mx([[-.021, -.0022], [.023, .0042], [.025, .0074], [-.02, .0024]], s)), mTraco, cab, s * .036, HC[1] + .031, .1125, -.12, ry * .9);
  });
  malha(formaPlana([[-.016, 0], [0, .0018], [.016, 0], [0, -.0012]]), mLabio, cab, 0, HC[1] - .066, .1035, -.15, 0);
  malha(formaPlana([[-.013, 0], [0, -.0032], [.013, 0], [0, -.0008]]), mLabio, cab, 0, HC[1] - .0672, .1035, -.2, 0);
  malha(formaPlana([[-.017, .0004], [0, -.0006], [.017, .0004], [0, .0004]]), mTraco, cab, 0, HC[1] - .0662, .1045, -.15, 0);

  /* ---------------- cabelo (mechas individuais em fitas) ---------------- */
  PECA = 'cabelo';
  const couro = (az, el, k = 1) => new T.Vector3(Math.sin(az) * Math.cos(el) * .094 * k + HC[0], Math.sin(el) * .132 * k + HC[1], Math.cos(az) * Math.cos(el) * .112 * k + HC[2]);
  { /* calota: o próprio crânio ampliado, recortado pela linha do cabelo */
    const g = cranioG.clone(), p = g.attributes.position, idx = g.index.array, keep = [];
    for (let i = 0; i < p.count; i++){ const x = p.getX(i) - HC[0], y = p.getY(i) - HC[1], z = p.getZ(i) - HC[2]; p.setXYZ(i, x * 1.06 + HC[0], y * 1.05 + HC[1] + .003, z * 1.07 + HC[2] - .002); }
    for (let i = 0; i < idx.length; i += 3){ let cy = 0, cz = 0, cx = 0; for (let k = 0; k < 3; k++){ cx += p.getX(idx[i + k]); cy += p.getY(idx[i + k]) - HC[1]; cz += p.getZ(idx[i + k]) - HC[2]; }
      cx /= 3; cy /= 3 * .132; cz /= 3 * .112; const hl = -.06 + .5 * cz - .1 * Math.abs(cx / .094); if (cy > hl || (cz < -.2 && cy > -.62)) keep.push(idx[i], idx[i + 1], idx[i + 2]); }
    g.setIndex(keep); g.computeVertexNormals(); malha(g, mCabelo, cab); }
  const FIOS = {pos:[], uv:[], idx:[], w:[], fase:[], grupo:[]};
  function fio(pontos, w0, w1, grupo, segs){
    const cur = new T.CatmullRomCurve3(pontos), n = segs || (Q > 1 ? 16 : 10), base = FIOS.pos.length / 3, fase = rnd() * 6.28;
    const t3 = new T.Vector3(), out = new T.Vector3(), side = new T.Vector3(), hc = new T.Vector3(HC[0], HC[1] - .05, HC[2] - .02);
    for (let i = 0; i <= n; i++){ const t = i / n, p = cur.getPointAt(t); cur.getTangentAt(t, t3);
      out.copy(p).sub(hc); out.addScaledVector(t3, -out.dot(t3)).normalize(); side.crossVectors(t3, out).normalize();
      const w = lerp(w0, w1, Math.pow(t, .9)) * (t > .85 ? (1 - t) / .15 * .7 + .3 : 1);
      [[-1, 0], [0, .22], [1, 0]].forEach(([a, b], k) => { FIOS.pos.push(p.x + side.x * w * .5 * a + out.x * w * b, p.y + side.y * w * .5 * a + out.y * w * b, p.z + side.z * w * .5 * a + out.z * w * b);
        FIOS.uv.push(k / 2, 1 - t); FIOS.w.push(Math.pow(t, 1.45)); FIOS.fase.push(fase); FIOS.grupo.push(grupo); });
      if (i < n){ const a = base + i * 3; FIOS.idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } }
  }
  const nCostas = Q > 1 ? 18 : 12;
  for (let i = 0; i < nCostas; i++){ const f = i / (nCostas - 1) - .5, az = Math.PI + f * 2.6, el = .12 + rnd() * .3, r0 = couro(az, el, 1.04), x = r0.x;
    const comp = .72 + rnd() * .12 - Math.abs(f) * .12;
    fio([r0, couro(az, el - .55, 1.17), new T.Vector3(x * 1.12, HC[1] - .25, -.18 - rnd() * .02), new T.Vector3(x * 1.25, -.42, -.235 - (i % 3) * .008), new T.Vector3(x * 1.32 + (rnd() - .5) * .03, -comp, -.225 + (rnd() - .5) * .02)],
      .034 + rnd() * .01, .004, 0); }
  for (let i = 0; i < 10; i++){ const f = i / 9 - .5, az = f * 2.4, r0 = couro(az, 1.05, 1.03), x = Math.sin(az) * .09;
    fio([r0, couro(az * .8, 1.42, 1.16), couro(Math.PI - az * .55, .95, 1.27), new T.Vector3(x * 1.25, HC[1] + .035 - Math.abs(f) * .04, -.2 - rnd() * .03), new T.Vector3(x * 1.4, HC[1] - .1 - rnd() * .06, -.27 - rnd() * .04)],
      .05, .004, 1); }
  [[-.78, -.16, .03], [-.52, .2, .028], [-.26, .31, .03], [0, .34, .032], [.23, .29, .03], [.49, .19, .028], [.78, -.13, .03]].forEach(([az, elF, w]) =>
    fio([couro(az * .9, .64, 1.04), couro(az * 1.08, .46, 1.12), couro(az * 1.16 + (rnd() - .5) * .05, elF, Math.abs(az) > .6 ? 1.1 : 1.13)], w, .001, 2, Q > 1 ? 8 : 5));
  [-1, 1].forEach(s => {
    fio([couro(s * 1.22, .38, 1.05), couro(s * 1.45, 0, 1.15), new T.Vector3(s * .102, HC[1] - .17, .065), new T.Vector3(s * .112, -.2, .135), new T.Vector3(s * .112, -.42, .132), new T.Vector3(s * .1, -.6, .115)], .036, .006, 3);
    fio([couro(s * 1.5, .3, 1.05), couro(s * 1.7, -.1, 1.15), new T.Vector3(s * .13, HC[1] - .2, .0), new T.Vector3(s * .145, -.22, .06), new T.Vector3(s * .14, -.45, .1)], .03, .005, 3);
    fio([couro(s * 1.85, .25, 1.05), new T.Vector3(s * .118, HC[1] - .12, -.07), new T.Vector3(s * .13, -.16, -.12), new T.Vector3(s * .15, -.42, -.15)], .03, .005, 0);
  });
  const cabeloG = new T.BufferGeometry();
  cabeloG.setAttribute('position', new T.Float32BufferAttribute(FIOS.pos, 3)); cabeloG.setAttribute('uv', new T.Float32BufferAttribute(FIOS.uv, 2)); cabeloG.setIndex(FIOS.idx); cabeloG.computeVertexNormals();
  const cabeloM = malha(cabeloG, mCabelo, cab); cabeloM.userData.dyn = true;
  const cabeloBase = Float32Array.from(FIOS.pos), cabeloW = Float32Array.from(FIOS.w), cabeloFase = Float32Array.from(FIOS.fase), cabeloGrupo = Uint8Array.from(FIOS.grupo);

  /* ---------------- regalia (diadema do eclipse; peça de cabeça opcional) ---------------- */
  PECA = 'regalia';
  { const g = new T.Group(); g.position.set(HC[0], HC[1], HC[2]); cab.add(g);
    const el = .46, r0 = Math.cos(el) * .112 * 1.13;
    malha(placa({y0:Math.sin(el) * .132 * 1.05 - .006, y1:Math.sin(el) * .132 * 1.05 + .004, raio:() => r0, esq:cte(-1.75), dir:cte(1.75), sx:.84, esp:.004, nu:28, nv:1}), mPrata, g);
    const fy = Math.sin(el) * .132 * 1.05, fz = r0 + .004;
    malha(ext([[0, .044], [.016, .009], [.009, -.006], [0, -.012], [-.009, -.006], [-.016, .009]], .007, .0015), mObs, g, 0, fy + .002, fz, -.25);
    malha(ext([[0, .054], [.021, .009], [.012, -.009], [0, -.016], [-.012, -.009], [-.021, .009]], .004, .001), mPrata, g, 0, fy + .002, fz - .003, -.25);
    malha(new T.SphereGeometry(.0065, 12, 8), mVerde, g, 0, fy + .006, fz + .008);
    malha(new T.TorusGeometry(.0105, .0018, 6, 20, Math.PI * 1.35), mPrataL, g, 0, fy + .006, fz + .007, 0, 0, -Math.PI * .17);
    [-1, 1].forEach(s => { const a = s * 1.5, px = Math.sin(a) * r0 * .84, pz = Math.cos(a) * r0;
      lamina(g, .095, .022, s, mObs, [px, fy, pz], [0, -s * .55, s * .62], {cv:.12, prof:.008});
      lamina(g, .07, .018, s, mAzul, [px, fy - .012, pz - .01], [0, -s * .7, s * .35], {cv:.12, prof:.007}); });
  }

  /* ---------------- asas metálicas (três grupos por lado) ---------------- */
  PECA = 'asas';
  const escAsas = opt.escalaAsas != null ? opt.escalaAsas : 1;
  { const zc = -(rPeito(.22) * .64 + .03);
    const pts = [[0, .14], [.07, .03], [.05, -.12], [0, -.17], [-.05, -.12], [-.07, .03]];
    malha(ext(pts, .035, .004), mObs, B.peito, 0, .22, zc); malha(ext(pts.map(([x, y]) => [x * 1.22, y * 1.12]), .02, .002), mPrata, B.peito, 0, .22, zc + .006);
    malha(new T.SphereGeometry(.016, 12, 8), mVerde, B.peito, 0, .24, zc - .022); }
  const ASAS = [];
  LADOS.forEach(([s, L]) => {
    const raiz = osso('asa' + L, B.peito, s * .07, .26, -.165); raiz.scale.setScalar(escAsas);
    malha(ext([[.02, 0], [.01, .017], [-.01, .017], [-.02, 0], [-.01, -.017], [.01, -.017]], .03, .003), mPrata, raiz);
    barra(raiz, [0, 0, 0], [s * .34, .16, -.06], .05, .03, mAzul); barra(raiz, [s * .34, .16, -.06], [s * .56, .38, -.1], .042, .028, mObs);
    const piv = (nome, p) => { const g = new T.Group(); g.name = nome + L; g.position.set(p[0], p[1], p[2]); raiz.add(g); return g; };
    const inf = piv('asaInf', [s * .12, .04, -.03]), mid = piv('asaMed', [s * .34, .16, -.06]), sup = piv('asaSup', [s * .56, .38, -.1]);
    [mid, sup].forEach(p => malha(new T.SphereGeometry(.022, 12, 8), mPrata, p));
    const laminas = [];
    const add = (pai, lista, linha) => lista.forEach(([l, w, th, leque, dz], i) => { const g = lamina(pai, l, w, s, i % 2 ? mAzul : mObs, [0, 0, dz], [0, 0, s * th], {cv:.06, prof:.022, linha:linha && i !== 1});
      laminas.push({g, th, leque, s}); });
    add(sup, [[1.05, .11, 1.35, .25, 0], [1.25, .12, 1.12, .2, -.012], [1.1, .115, .9, .15, -.024]], true);
    add(mid, [[1.15, .12, .62, .22, 0], [1.05, .115, .38, .18, -.012], [.92, .11, .15, .14, -.024], [.78, .1, -.08, .1, -.036]], false);
    add(inf, [[.8, .1, -.45, .12, .01], [.7, .095, -.72, .1, -.002], [.6, .09, -1.0, .08, -.014]], false);
    ASAS.push({s, raiz, sup, mid, inf, laminas});
  });

  /* ---------------- capa ---------------- */
  PECA = 'capa';
  const capaG = new T.PlaneGeometry(1, 1, Q > 1 ? 12 : 8, Q > 1 ? 22 : 14);
  const capaV = new Float32Array(capaG.attributes.position.count);
  { const p = capaG.attributes.position; for (let i = 0; i < p.count; i++){ const u = p.getX(i) + .5, v = .5 - p.getY(i), w = .46 + .4 * Math.pow(v, .8), X = (u - .5) * w, R = .26 + .26 * v;
      p.setXYZ(i, X, -v * 1.34, (R - Math.sqrt(Math.max(0, R * R - X * X))) * .95); capaV[i] = v; } capaG.computeVertexNormals(); }
  const capaBase = Float32Array.from(capaG.attributes.position.array);
  const capaGrp = new T.Group(); capaGrp.position.set(0, .355, -.128); B.peito.add(capaGrp);
  const capaF = malha(capaG, mCapaFora, capaGrp), capaD = malha(capaG, mCapaDentro, capaGrp); capaF.userData.dyn = capaD.userData.dyn = true;

  /* ---------------- espada: Lâmina do Último Eclipse ---------------- */
  PECA = 'espada';
  const espada = new T.Group(); espada.name = 'Espada'; espada.position.set(.018, -.078, 0); espada.rotation.x = Math.PI / 2 + .55; B.maoD.add(espada);
  malha(torno([[.015, -.12], [.019, -.105], [.016, -.07], [.019, -.035], [.016, 0], [.018, .06], [.021, .095]], 14), mCouro, espada);
  [-.105, -.035, .045].forEach(y => malha(new T.TorusGeometry(.019, .0035, 6, 18), mPrata, espada, 0, y, 0, Math.PI / 2));
  malha(new T.CylinderGeometry(.03, .03, .022, 24), mObs, espada, 0, -.14, 0, 0, 0, Math.PI / 2);
  malha(new T.TorusGeometry(.03, .004, 6, 26), mPrataL, espada, 0, -.14, 0, 0, Math.PI / 2);
  [-1, 1].forEach(f => malha(new T.SphereGeometry(.009, 10, 8), mRubi, espada, f * .012, -.14, 0));
  const guarda = [[-.06, .03], [.06, .03], [.1, .016], [.138, -.04], [.124, -.056], [.088, -.016], [.04, -.01], [0, -.022], [-.04, -.01], [-.088, -.016], [-.124, -.056], [-.138, -.04], [-.1, .016]];
  malha(ext(guarda, .036, .004), mObs, espada, 0, .11, 0); malha(ext(guarda.map(([x, y]) => [x * 1.06, y * 1.25 - .002]), .02, .002), mPrata, espada, 0, .11, 0);
  [-1, 1].forEach(f => { malha(ext([[0, .022], [.016, 0], [0, -.022], [-.016, 0]], .004, .001), mPrataL, espada, 0, .112, f * .021); malha(new T.SphereGeometry(.0075, 10, 8), mRubi, espada, 0, .112, f * .025); });
  const contornoEspada = [[-.0375, .13], [.0375, .13], [.034, .9], [.025, 1.12], [0, 1.25], [-.025, 1.12], [-.034, .9]];
  malha(ext(contornoEspada, .01, .002), mPrataL, espada);
  { const core = [[-.021, .145], [.021, .145], [.019, .9], [.012, 1.08], [0, 1.15], [-.012, 1.08], [-.019, .9]]; const g = ext(core, .016, .002);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + .021) / .042, (p.getY(i) - .145) / 1.005);
    malha(g, mNucleoEspada, espada); }
  const casca = malha(formaPlana(contornoEspada.map(([x, y]) => [x * 2.1, y < .5 ? y : .13 + (y - .13) * 1.04])), mAuraRubra, espada); casca.userData.dyn = true; casca.castShadow = false;
  const brilhosEspada = []; for (let i = 0; i < 6; i++){ const sp = new T.Sprite(reg(new T.SpriteMaterial({map:texBrilho, color:LC(PAL.rubro).multiplyScalar(1.5), blending:T.AdditiveBlending, transparent:true, depthWrite:false, opacity:.2})));
    sp.position.set(0, .2 + i * .19, 0); sp.scale.setScalar(.16); sp.userData.peca = 'espada'; espada.add(sp); brilhosEspada.push(sp); }
  const marcBase = new T.Object3D(), marcPonta = new T.Object3D(); marcBase.position.set(0, .2, 0); marcPonta.position.set(0, 1.25, 0); espada.add(marcBase, marcPonta);
  const NB = 18, brasasPos = new Float32Array(NB * 3), brasasVel = new Float32Array(NB);
  for (let i = 0; i < NB; i++){ brasasPos[i * 3] = (rnd() - .5) * .06; brasasPos[i * 3 + 1] = .2 + rnd(); brasasPos[i * 3 + 2] = (rnd() - .5) * .06; brasasVel[i] = .1 + rnd() * .25; }
  const brasasG = new T.BufferGeometry(); brasasG.setAttribute('position', new T.BufferAttribute(brasasPos, 3)); GEOS.push(brasasG);
  const brasas = new T.Points(brasasG, reg(new T.PointsMaterial({map:texBrilho, color:LC(PAL.rubro).multiplyScalar(1.8), size:.035, transparent:true, opacity:.3, blending:T.AdditiveBlending, depthWrite:false})));
  brasas.frustumCulled = false; brasas.userData.peca = 'espada'; espada.add(brasas);

  /* ---------------- aura (poder contido) ---------------- */
  PECA = 'aura';
  const nevoas = []; for (let i = 0; i < 7; i++){ const sp = new T.Sprite(reg(new T.SpriteMaterial({map:texFumaca, color:LC('#05070b'), transparent:true, opacity:.5, depthWrite:false})));
    const a = i / 7 * 6.28; sp.userData = {a, r:.28 + rnd() * .3, peca:'aura', f:rnd() * 6}; sp.scale.setScalar(.8); root.add(sp); nevoas.push(sp); }
  const NE = Q > 1 ? 34 : 20, espPos = new Float32Array(NE * 3), espDados = [];
  for (let i = 0; i < NE; i++){ espDados.push({a:rnd() * 6.28, r:.3 + rnd() * .5, y:rnd() * 2.2, v:.12 + rnd() * .2}); }
  const espG = new T.BufferGeometry(); espG.setAttribute('position', new T.BufferAttribute(espPos, 3)); GEOS.push(espG);
  const espectros = new T.Points(espG, reg(new T.PointsMaterial({map:texBrilho, color:LC(PAL.verde).multiplyScalar(1.3), size:.03, transparent:true, opacity:.5, blending:T.AdditiveBlending, depthWrite:false})));
  espectros.frustumCulled = false; espectros.userData.peca = 'aura'; root.add(espectros);
  const disco = new T.Mesh(new T.CircleGeometry(.75, 40), reg(new T.MeshBasicMaterial({map:texBrilho, color:LC(PAL.verde), transparent:true, opacity:.1, blending:T.AdditiveBlending, depthWrite:false})));
  GEOS.push(disco.geometry); disco.rotation.x = -Math.PI / 2; disco.position.y = .01; disco.userData = {peca:'aura', dyn:true}; root.add(disco);

  /* ---------------- rastro da espada (espaço do mundo) ---------------- */
  const TRN = 22, trPos = new Float32Array(TRN * 2 * 3), trCor = new Float32Array(TRN * 2 * 3), trIdx = [];
  for (let i = 0; i < TRN - 1; i++){ const a = i * 2; trIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const trG = new T.BufferGeometry(); trG.setAttribute('position', new T.BufferAttribute(trPos, 3)); trG.setAttribute('color', new T.BufferAttribute(trCor, 3)); trG.setIndex(trIdx); GEOS.push(trG);
  const trilha = new T.Mesh(trG, reg(new T.MeshBasicMaterial({vertexColors:true, transparent:true, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide})));
  trilha.frustumCulled = false; trilha.userData.peca = 'espada'; fxRoot.add(trilha);
  const amostras = [], corTr = LC(PAL.rubro), corTr2 = LC('#ffd0c0');

  /* ---------------- otimização: funde malhas estáticas por osso/material/peça ---------------- */
  function fundir(grupo){
    const baldes = new Map();
    grupo.children.slice().forEach(o => { if (!o.isMesh || o.userData.dyn || o.children.length) return; const k = o.material.uuid + '|' + o.userData.peca; if (!baldes.has(k)) baldes.set(k, []); baldes.get(k).push(o); });
    baldes.forEach(lista => { if (lista.length < 2) return;
      const geos = lista.map(o => { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrix); return g; });
      let n = 0; geos.forEach(g => n += g.attributes.position.count);
      const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2); let off = 0;
      geos.forEach(g => { P.set(g.attributes.position.array, off * 3); Nn.set(g.attributes.normal.array, off * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, off * 2); off += g.attributes.position.count; g.dispose(); });
      const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(P, 3)); mg.setAttribute('normal', new T.BufferAttribute(Nn, 3)); mg.setAttribute('uv', new T.BufferAttribute(U, 2)); GEOS.push(mg);
      const m = new T.Mesh(mg, lista[0].material); m.castShadow = m.receiveShadow = true; m.userData.peca = lista[0].userData.peca; m.name = m.userData.peca; grupo.add(m);
      lista.forEach(o => { grupo.remove(o); o.geometry.dispose(); }); });
    grupo.children.slice().forEach(c => { if (!c.isMesh && !c.isSprite && !c.isPoints) fundir(c); });
  }
  fundir(root);
  root.traverse(o => { if (o.userData.peca) (PECAS[o.userData.peca] = PECAS[o.userData.peca] || []).push(o); });
  PECAS.espada = (PECAS.espada || []).concat([trilha]);
  let nTri = 0, nMalhas = 0; root.traverse(o => { if (o.isMesh){ nMalhas++; const g = o.geometry; nTri += (g.index ? g.index.count : g.attributes.position.count) / 3; } });

  /* ---------------- pose e animação secundária ---------------- */
  const P = Object.assign({}, ANIM_PARAMS);
  function curvar(L, c){ const sgn = L === 'D' ? 1 : -1;
    dedos[L].forEach((cad, f) => cad.forEach((j, k) => { j.rotation.z = sgn * c * [1, 1.15, .85][k] * (1 + f * .04); }));
    polegar[L][0].rotation.set(-.35 - Math.max(0, c) * .35, 0, sgn * (.25 + Math.max(0, c) * .45)); polegar[L][1].rotation.z = sgn * Math.max(0, c) * .6; }
  function aplicarPose(p){
    for (const k of ANIM_OSSOS){ const v = p[k]; if (v && B[k]) B[k].rotation.set(v[0], v[1], v[2]); }
    for (const k in ANIM_PARAMS) if (p[k] != null) P[k] = p[k];
  }
  const vW = new T.Vector3(), vUlt = new T.Vector3(), vel = new T.Vector3(), velS = new T.Vector3(), qI = new T.Quaternion(), vL = new T.Vector3(), tmpA = new T.Vector3(), tmpB = new T.Vector3();
  let primeiro = true, tempo = 0;
  function atualizarSecundaria(dt, ctx){
    tempo += dt; const t = tempo;
    B.quadril.position.y = BASE_QUADRIL_Y + P.quadrilY; B.quadril.position.z = P.quadrilZ;
    LADOS.forEach(([s, L]) => { const b = B['braco' + L], o = B['ombreira' + L];
      o.rotation.set(clamp(b.rotation.x, -1.6, .8) * .32, 0, clamp(b.rotation.z * .45, -.35, .35) + (s * b.rotation.x < 0 ? 0 : 0));
      B['faldra' + L].rotation.x = clamp(B['coxa' + L].rotation.x, -1.6, 1) * .55; });
    B.faldraF.rotation.x = clamp(Math.min(B.coxaD.rotation.x, B.coxaE.rotation.x), -1.6, 0) * .75;
    B.faldraT.rotation.x = clamp(Math.max(B.coxaD.rotation.x, B.coxaE.rotation.x), 0, 1.2) * .6;
    curvar('D', P.dedosD); curvar('E', P.dedosE);
    /* asas: abrir 0 = recolhidas para trás, 1 = abertas, >1 = expansão máxima */
    const ab = clamp(P.asaAbre, -.1, 1.45), er = clamp(P.asaErgue, -.6, .6), resp = Math.sin(t * 1.4) * .02;
    ASAS.forEach(w => { const s = w.s;
      w.raiz.rotation.set(-er * .15, s * lerp(1.2, -.06, clamp(ab, 0, 1.2) / 1.2), s * (er * .55 + (ab - .5) * .14 + resp));
      w.sup.rotation.z = s * (.22 * (ab - .5) + er * .3); w.mid.rotation.z = s * (.1 * (ab - .5)); w.inf.rotation.z = -s * (.18 * (ab - .5));
      w.laminas.forEach((l, i) => { l.g.rotation.z = s * (l.th + l.leque * (ab - .5) * 1.2 + Math.sin(t * 1.4 + i) * .008); }); });
    /* velocidade no mundo (para cabelo e capa) */
    root.updateMatrixWorld(true); B.cabeca.getWorldPosition(vW);
    if (primeiro){ vUlt.copy(vW); primeiro = false; }
    vel.copy(vW).sub(vUlt).divideScalar(Math.max(dt, 1e-3)); vUlt.copy(vW); if (vel.lengthSq() > 900) vel.set(0, 0, 0);
    if (ctx.velExtra) vel.add(ctx.velExtra); /* movimento simulado (visualizador: caminhar/correr no lugar) */
    velS.lerp(vel, Math.min(1, dt * 7));
    /* cabelo: atraso proporcional ao comprimento + balanço */
    B.cabeca.getWorldQuaternion(qI); qI.invert(); vL.copy(velS).applyQuaternion(qI);
    const cp = cabeloG.attributes.position.array, intens = ctx.vento != null ? ctx.vento : 1;
    const dx = clamp(-vL.x * .05, -.25, .25), dz = clamp(-vL.z * .05, -.3, .25), dy = clamp(-vL.y * .03, -.1, .1);
    for (let i = 0, n = cabeloW.length; i < n; i++){ const w = cabeloW[i]; if (w < .001) continue; const f = cabeloFase[i], gr = cabeloGrupo[i], sw = gr === 2 ? .2 : 1;
      cp[i * 3] = cabeloBase[i * 3] + w * sw * (dx + Math.sin(t * 1.7 + f) * .012 * intens);
      cp[i * 3 + 1] = cabeloBase[i * 3 + 1] + w * sw * (dy + Math.abs(dz) * .25);
      let z = cabeloBase[i * 3 + 2] + w * sw * (dz + Math.sin(t * 1.3 + f * 1.7) * .01 * intens); if (gr === 0) z = Math.min(z, cabeloBase[i * 3 + 2] + .02); cp[i * 3 + 2] = z; }
    cabeloG.attributes.position.needsUpdate = true;
    /* capa: arrasto, ondulação e afastamento das pernas */
    B.peito.getWorldQuaternion(qI); qI.invert(); vL.copy(velS).applyQuaternion(qI);
    const arr = clamp(vL.z * .07, -.1, .5) + P.capa * .38, lat = clamp(-vL.x * .04, -.2, .2), ond = .25 + P.capa;
    const tb = Math.max(0, B.coxaD.rotation.x, B.coxaE.rotation.x) - B.coluna.rotation.x * .5;
    const p = capaG.attributes.position.array;
    for (let i = 0, n = capaV.length; i < n; i++){ const v = capaV[i], w = Math.pow(v, 1.3), bx = capaBase[i * 3], by = capaBase[i * 3 + 1], bz = capaBase[i * 3 + 2];
      p[i * 3] = bx * (1 + w * (.12 + P.capa * .2)) + lat * w + Math.sin(t * 2.1 + v * 5 + bx * 3) * .012 * w * ond;
      p[i * 3 + 1] = by + w * arr * .3;
      let z = bz - w * (arr + .03) * (1 + .22 * Math.sin(t * (4 + P.capa * 4) + v * 6 + bx * 4) * Math.min(1, ond));
      const d = Math.max(0, -(.72 + by)); if (d > 0 && Math.abs(bx) < .26) z = Math.min(z, -.03 - Math.sin(Math.max(0, tb)) * d * 1.1 - .05 * Math.min(1, d * 3));
      p[i * 3 + 2] = z; }
    capaG.attributes.position.needsUpdate = true; capaG.computeVertexNormals();
    /* olhos, espada e aura */
    const olhos = ctx.olhos != null ? ctx.olhos : P.olhos; mOlhoBrilho.opacity = clamp(olhos, 0, 1) * .8; mOlho.emissiveIntensity = .12 + olhos * .9;
    const e = clamp(ctx.espada != null ? ctx.espada : P.espada, 0, 1), pul = .5 + .5 * Math.sin(t * 5.3);
    /* em repouso a lâmina mostra o metal; a energia carmesim cresce nos ataques e habilidades */
    const e2 = e * e;
    mNucleoEspada.emissiveIntensity = .15 + e2 * 2.6 + pul * .3 * e2; mAuraRubra.opacity = e2 * .22 + pul * .04 * e2;
    brilhosEspada.forEach((sp, i) => { sp.material.opacity = .03 + e2 * .55 * (.7 + .3 * Math.sin(t * 7 + i)); sp.scale.setScalar(.1 + e * .16); });
    brasas.material.opacity = .08 + e2 * .8;
    for (let i = 0; i < NB; i++){ brasasPos[i * 3 + 1] += brasasVel[i] * dt * (.4 + e); brasasPos[i * 3] += Math.sin(t * 3 + i) * dt * .02; if (brasasPos[i * 3 + 1] > 1.25){ brasasPos[i * 3 + 1] = .2; brasasPos[i * 3] = (rnd() - .5) * .06; } }
    brasasG.attributes.position.needsUpdate = true;
    nevoas.forEach((sp, i) => { const u = sp.userData; u.a += dt * .15; sp.position.set(Math.cos(u.a) * u.r, .12 + Math.sin(t * .7 + u.f) * .03, Math.sin(u.a) * u.r); sp.material.rotation += dt * .1; sp.material.opacity = .32 + Math.sin(t * .9 + u.f) * .1; sp.scale.setScalar(.75 + Math.sin(t * .6 + u.f) * .1); });
    espDados.forEach((d, i) => { d.y += d.v * dt * (1 + olhos); d.a += dt * .2; if (d.y > 2.3) d.y = 0; espPos[i * 3] = Math.cos(d.a) * d.r; espPos[i * 3 + 1] = d.y; espPos[i * 3 + 2] = Math.sin(d.a) * d.r; });
    espG.attributes.position.needsUpdate = true; espectros.material.opacity = .35 + olhos * .4;
    disco.material.opacity = .06 + olhos * .14 + Math.sin(t * 1.3) * .02;
    /* rastro */
    const ativo = ctx.trilha != null ? ctx.trilha : false;
    if (ativo && PECAS.espada[0] && PECAS.espada[0].visible){ marcBase.getWorldPosition(tmpA); marcPonta.getWorldPosition(tmpB); amostras.push([tmpA.x, tmpA.y, tmpA.z, tmpB.x, tmpB.y, tmpB.z]); if (amostras.length > TRN) amostras.shift(); }
    else if (amostras.length) amostras.splice(0, Math.min(3, amostras.length));
    const n = amostras.length;
    for (let i = 0; i < TRN; i++){ const a = amostras[Math.min(i, n - 1)] || [0, 0, 0, 0, 0, 0], k = n > 1 ? Math.pow(Math.min(i, n - 1) / (n - 1), 1.6) : 0;
      trPos.set(a, i * 6); for (let c = 0; c < 2; c++){ const col = c ? corTr2 : corTr, f = (c ? 1.6 : .35) * k; trCor[i * 6 + c * 3] = col.r * f; trCor[i * 6 + c * 3 + 1] = col.g * f; trCor[i * 6 + c * 3 + 2] = col.b * f; } }
    trG.attributes.position.needsUpdate = true; trG.attributes.color.needsUpdate = true; trG.setDrawRange(0, Math.max(0, n - 1) * 6);
  }

  const api = {root, fxRoot, ossos:B, pecas:PECAS, mats:MATS, origem:'procedural', aplicarPose,
    info:{malhas:nMalhas, triangulos:Math.round(nTri), texturas:TEXS.length},
    marcadores:{base:marcBase, ponta:marcPonta},
    /* ctx: {k (progresso externo), vel (ritmo do ciclo), trilha, olhos, espada, vento} */
    update(dt, ctx = {}){ dt = Math.min(dt, .05); api.anim.atualizar(dt, ctx); atualizarSecundaria(dt, ctx); },
    mostrarPeca(id, on){ (PECAS[id] || []).forEach(o => o.visible = on); if (id === 'espada' && !on) amostras.length = 0; },
    dispose(){ GEOS.forEach(g => g.dispose()); MATS.forEach(m => m.dispose()); TEXS.forEach(t => t.dispose()); },
  };
  api.anim = criarAnimador(api);
  api.anim.atualizar(0);
  atualizarSecundaria(0, {});
  return api;
}
