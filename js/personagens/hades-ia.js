/* =========================================================
   HADES 3D (v0.11.2, em produção) — forma gerada por IA gratuita (Hunyuan3D-2mv) a partir de quatro
   vistas pintadas pelo Astra; PINTURA projetada das próprias vistas (frente, costas e perfis), misturada
   pela direção da superfície. Assim o modelo tem exatamente o acabamento da arte pintada do jogo.
   As coordenadas de projeção usam a POSE DE REPOUSO (atributos pos0/nor0), então a pintura acompanha
   o modelo quando ele for animado por esqueleto.
   ========================================================= */
function decodificarModeloIA(T, M){
  const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const q = new Int16Array(bin(M.pos)), [mn, mx] = M.caixa, pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++){ const k = i % 3; pos[i] = mn[k] + (q[i] + 32768) / 65535 * (mx[k] - mn[k]); }
  const idx = M.idx32 ? new Uint32Array(bin(M.idx)) : new Uint16Array(bin(M.idx));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setIndex(new T.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g.setAttribute('pos0', new T.BufferAttribute(pos.slice(), 3));
  g.setAttribute('nor0', new T.BufferAttribute(g.attributes.normal.array.slice(), 3));
  g.computeBoundingBox();
  return g;
}
/* caixa da figura (pixels não brancos/não transparentes) numa imagem de vista, em fração 0–1;
   soAlfa (v0.21.1): o fundo é transparente, então branco é figura (a barra branca de um vestido conta) */
function caixaDaVista(img, soAlfa){
  const W = 160, H = Math.round(W * img.height / img.width), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++){ const p = (y * W + i) * 4; const fundo = d[p + 3] < 20 || (!soAlfa && d[p] > 235 && d[p + 1] > 235 && d[p + 2] > 235);
    if (!fundo){ if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  return [x0 / W, y0 / H, (x1 + 1) / W, (y1 + 1) / H];
}
/* material: MeshStandard com a cor vinda das 4 projeções (onBeforeCompile); alfa = vistas com fundo transparente */
function materialProjetado(T, vistas, caixas, bb, alfa){
  const m = new T.MeshStandardMaterial({roughness:.62, metalness:.18});
  const U = {
    tFrente:{value:vistas.frente}, tCostas:{value:vistas.costas}, tEsq:{value:vistas.esq}, tDir:{value:vistas.dir},
    cFrente:{value:new T.Vector4(...caixas.frente)}, cCostas:{value:new T.Vector4(...caixas.costas)}, cEsq:{value:new T.Vector4(...caixas.esq)}, cDir:{value:new T.Vector4(...caixas.dir)},
    bMin:{value:bb.min.clone()}, bMax:{value:bb.max.clone()}, uAlfa:{value:alfa ? 1 : 0},
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec3 pos0;\nattribute vec3 nor0;\nvarying vec3 vP0;\nvarying vec3 vN0;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP0 = pos0; vN0 = nor0;');
    sh.fragmentShader = `uniform sampler2D tFrente, tCostas, tEsq, tDir; uniform vec4 cFrente, cCostas, cEsq, cDir; uniform vec3 bMin, bMax; uniform float uAlfa;
varying vec3 vP0; varying vec3 vN0;
vec4 amostra(sampler2D t, vec4 c, float u, float v){ return texture2D(t, vec2(mix(c.x, c.z, u), 1.0 - mix(c.y, c.w, 1.0 - v))); }
/* o fundo das vistas não é pintura: perde peso e a vista vizinha assume. Vistas antigas: fundo BRANCO (todo pixel quase
   branco sai, até tecido claro); v0.21.1: fundo TRANSPARENTE (a roupa branca fica) */
float vale(vec4 c){ return uAlfa > 0.5 ? smoothstep(0.3, 0.9, c.a) : 1.0 - smoothstep(0.84, 0.96, min(c.r, min(c.g, c.b))); }
` + sh.fragmentShader.replace('#include <map_fragment>', `
  vec3 s = (vP0 - bMin) / (bMax - bMin); vec3 n = normalize(vN0);
  vec4 cF = amostra(tFrente, cFrente, s.x, s.y), cC = amostra(tCostas, cCostas, 1.0 - s.x, s.y), cE = amostra(tEsq, cEsq, 1.0 - s.z, s.y), cD = amostra(tDir, cDir, s.z, s.y);
  vec4 wq = (pow(max(vec4(n.z, -n.z, n.x, -n.x), 0.0), vec4(7.0)) + 0.002) * vec4(vale(cF), vale(cC), vale(cE), vale(cD)) + 1e-5;   /* transição curta entre vistas: evita "rosto duplo" */
  /* cabeça: a vista de FRENTE manda nas laterais do rosto (o perfil pintado não casa bem e deixava o lado do rosto estranho) */
  float cab = smoothstep(0.83, 0.87, s.y) * (1.0 - smoothstep(0.97, 1.0, s.y));
  wq.x += cab * max(0.0, n.z + 0.45) * 3.0 * vale(cF); wq.zw *= 1.0 - cab * 0.85;
  float soma = wq.x + wq.y + wq.z + wq.w; wq /= soma;
  vec4 cor = cF * wq.x + cC * wq.y + cE * wq.z + cD * wq.w;
  /* sem nenhuma vista válida: armadura escura; com fundo transparente (v0.21.1) a cor da figura está espalhada por baixo
     do fundo, então a dobra que nenhuma vista vê pega a cor pintada mais próxima em vez de virar mancha preta */
  vec4 wn = pow(max(vec4(n.z, -n.z, n.x, -n.x), 0.0), vec4(3.0)) + 0.01;
  vec3 perto = (cF.rgb * wn.x + cC.rgb * wn.y + cE.rgb * wn.z + cD.rgb * wn.w) / (wn.x + wn.y + wn.z + wn.w);
  cor.rgb = mix(uAlfa > 0.5 ? perto : vec3(0.05, 0.045, 0.06), cor.rgb, smoothstep(0.0005, 0.05, soma));
  diffuseColor.rgb *= sRGBToLinear(vec4(cor.rgb, 1.0)).rgb;   /* as vistas estão em sRGB */`);
  };
  return m;
}
/* cria o Hades 3D pintado; vistas = {frente, costas, esq, dir} (HTMLImageElement já carregadas) */
function criarHadesIA(T, imgs){
  if (typeof MODELO_HADES !== 'object') return null;
  const g = decodificarModeloIA(T, MODELO_HADES);
  const tex = {}, cx = {};
  for (const k of ['frente', 'costas', 'esq', 'dir']){
    const t = new T.Texture(imgs[k]); t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; tex[k] = t; cx[k] = caixaDaVista(imgs[k]);
  }
  const mat = materialProjetado(T, tex, cx, g.boundingBox);
  /* v0.12: com o esqueleto (js/data/rig-hades.js) vira malha animada; sem ele, estátua como antes */
  const rig = typeof montarRigHades === 'function' ? montarRigHades(T, g) : null;
  let mesh;
  if (rig){
    mat.skinning = true;   /* three r128: o material precisa saber que há esqueleto */
    mesh = new T.SkinnedMesh(g, mat);
    mesh.add(rig.ossos[0]); mesh.bind(rig.esq);
    mesh.frustumCulled = false;   /* a caixa é a da pose de repouso; com braços erguidos ele sairia da caixa */
    mesh.userData.rig = rig;
    fisionomia(T,mesh,'hades');
  } else mesh = new T.Mesh(g, mat);
  mesh.castShadow = true;
  return mesh;
}
