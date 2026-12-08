/* =========================================================
   MONSTROS 3D (v0.18) — a forma vem de IA gratuita (Hunyuan3D-2mv, Space público do Hugging Face) gerada a partir
   da PRÓPRIA arte pintada de cada monstro (tools/gerar-monstros3d.ps1 → js/data/modelos-monstros.js); a pintura é
   projetada de frente, com a mesma imagem do cartão. Assim o monstro mantém o acabamento da arte do jogo e ganha
   volume, luz dos braseiros, sombra do sol e perfil de verdade.
   - A câmera fica atrás do Hades e os monstros encaram o Hades: quase sempre se vê o lado pintado. O corpo fica de
     frente para a câmera e, ao trocar de lado, VIRA (mostra o perfil no meio da virada) em vez de espelhar de estalo.
   - Pose parada e pose de ataque são duas formas (como as duas pinturas do cartão).
   - Tudo o que o cartão fazia continua: passo, respiração, preparação, bote, reação, atordoado, rugido, queda e cinzas.
   - Sem o modelo de um tipo (ou sem WebGL suficiente), o jogo usa o cartão pintado de antes.
   ========================================================= */
const A3D_M3 = {balanco:.07, vira:12};   /* balanço do corpo (rad) e rapidez da virada — ajuste visual */
const m3Modelo = nome => typeof MODELOS_MONSTROS === 'object' && MODELOS_MONSTROS[nome] || null;
const m3NomeDe = img => img ? String(img).split('/').pop() : '';
function m3Geometria(J, nome){
  J.geo3d = J.geo3d || {};
  if (!(nome in J.geo3d)){ const M = m3Modelo(nome), g = M && typeof decodificarModeloIA === 'function' ? decodificarModeloIA(THREE, M) : null;
    /* a caixa ORIGINAL (com as lascas que a junção tirou) é a que casa com a figura na pintura: projeção e âncora usam ela */
    if (g) g.userData.caixa = new THREE.Box3(new THREE.Vector3(...M.caixa[0]), new THREE.Vector3(...M.caixa[1]));
    J.geo3d[nome] = g; }
  return J.geo3d[nome];
}
function m3Caixa(J, img){ J.cx3d = J.cx3d || new Map(); let c = J.cx3d.get(img); if (!c){ c = caixaDaVista(img); J.cx3d.set(img, c); } return c; }
/* material: Phong (luz por pixel, mais leve que o Standard) com a cor vinda da arte projetada de frente.
   O que fica atrás recebe a mesma pintura, um pouco mais escura; onde a projeção cai fora da figura, bronze escuro. */
function materialMonstro(T, tex, caixa, bb){
  const m = new T.MeshPhongMaterial({shininess:16, specular:0x2c2620});
  const U = {tArte:{value:tex}, cArte:{value:new T.Vector4(...caixa)}, bMin:{value:bb.min.clone()}, bMax:{value:bb.max.clone()}, uPasso:{value:0}, uAnda:{value:0}, uVoo:{value:0}, uBate:{value:0}};
  m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    /* passo: a parte de baixo de cada lado da figura (pernas/patas) levanta e avança alternada, no ritmo do passo;
       a projeção usa a posição de repouso, então a pintura acompanha */
    /* voo (harpia): a parte de fora da figura, da cintura para cima (as asas abertas), bate em volta dos ombros */
    sh.vertexShader = 'uniform vec3 bMin, bMax; uniform float uPasso, uAnda, uVoo, uBate;\nvarying vec3 vP0;\nvarying vec3 vN0;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vP0 = position; vN0 = normal;
  vec3 sN = (position - bMin) / (bMax - bMin); float hT = bMax.y - bMin.y;
  float pe = 1.0 - smoothstep(0.0, 0.36, sN.y), lado = smoothstep(0.4, 0.6, sN.x);
  float f = mix(sin(uPasso), sin(uPasso + 3.14159), lado);
  transformed.y += max(0.0, f) * uAnda * 0.075 * hT * pe * pe;
  transformed.z += f * uAnda * 0.05 * hT * pe;
  float fora = max(0.0, abs(sN.x - 0.5) - 0.16), asa = smoothstep(0.3, 0.55, sN.y);
  transformed.y += sin(uBate) * uVoo * 0.55 * hT * fora * asa;
  transformed.z -= cos(uBate) * uVoo * 0.3 * hT * fora * asa;`);
    sh.fragmentShader = 'uniform sampler2D tArte; uniform vec4 cArte; uniform vec3 bMin, bMax; varying vec3 vP0; varying vec3 vN0;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
  vec3 s = clamp((vP0 - bMin) / (bMax - bMin), 0.0, 1.0);
  vec4 c = texture2D(tArte, vec2(mix(cArte.x, cArte.z, s.x), 1.0 - mix(cArte.y, cArte.w, 1.0 - s.y)));
  float costas = smoothstep(0.15, -0.55, normalize(vN0).z);
  vec3 cor = mix(vec3(0.1, 0.08, 0.07), c.rgb, smoothstep(0.12, 0.55, c.a));
  diffuseColor.rgb *= sRGBToLinear(vec4(cor * (1.0 - 0.4 * costas), 1.0)).rgb;`);
  };
  return m;
}
/* corpo 3D de um inimigo (parado + ataque); devolve null sem modelo — aí o cartão continua */
function a3dCorpo3D(J, e){
  if (J.sem3d) return null;
  const nome = m3NomeDe(e.b.img), g1 = m3Geometria(J, nome), im1 = J.imgs[e.b.img];
  if (!g1 || !im1 || !e.t1) return null;
  const grp = new THREE.Group(); grp.rotation.order = 'YXZ';
  const corpo = (g, tex, img) => { const bb = g.userData.caixa, m = new THREE.Mesh(g, materialMonstro(THREE, tex, m3Caixa(J, img), bb)); m.castShadow = true;
    m.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); grp.add(m); return m; };
  const m1 = corpo(g1, e.t1, im1);
  const g2 = m3Geometria(J, nome + '-ataque'), im2 = J.imgs[e.b.img + '-ataque'];
  const m2 = g2 && im2 && e.t2 ? corpo(g2, e.t2, im2) : null; if (m2) m2.visible = false;
  J.cena.add(grp);
  e.sp.visible = false;
  return {grp, m1, m2, alt:g1.userData.caixa.max.y - g1.userData.caixa.min.y, vira:e.rosto || 1, giro:null};
}
/* aplica no corpo 3D o que a3dVisualInimigo calculou para o cartão (posição, inclinação, escala, opacidade e cor) */
function a3dCorpo3DPasso(J, e, dt, rot, sx, sy, op, r, g, b){
  const M = e.m3, k = e.b.alt / M.alt, rosto = e.rosto || 1, cam = J.cam.position;
  M.grp.position.copy(e.sp.position);
  /* de frente para a câmera; a virada passa pelo perfil (a escala x atravessa o zero enquanto o corpo gira 90°) */
  M.vira += (rosto - M.vira) * Math.min(1, dt * A3D_M3.vira);
  const alvo = Math.atan2(cam.x - e.x, cam.z - e.z) + (1 - Math.abs(M.vira)) * 1.25 * rosto + Math.sin(J.tempo * 1.3 + e.x) * A3D_M3.balanco * (e.estado === 'morto' ? 0 : 1);
  if (M.giro == null) M.giro = alvo; else { let d = alvo - M.giro; d = Math.atan2(Math.sin(d), Math.cos(d)); M.giro += d * Math.min(1, dt * 10); }
  M.grp.rotation.set(0, M.giro, rot);
  const vx = Math.abs(M.vira) < .12 ? .12 * Math.sign(M.vira || 1) : M.vira;   /* nunca achata de todo */
  M.grp.scale.set(k * sx * vx, k * sy, k * sx);
  const atk = !!(e.poseAtk && M.m2); M.m1.visible = !atk; if (M.m2) M.m2.visible = atk;
  /* passo nas pernas: só andando no chão (a harpia voa) */
  const anda = !e.voa && e.estado === 'andar' && e.passo !== M.pp ? 1 : 0; M.pp = e.passo;
  M.anda = (M.anda || 0) + (anda - (M.anda || 0)) * Math.min(1, dt * 8);
  for (const m of [M.m1, M.m2]){ if (!m) continue; const mt = m.material, tr = op < .99;
    mt.color.setRGB(r, g, b); mt.opacity = op; const u = mt.userData.U; u.uPasso.value = e.passo || 0; u.uAnda.value = M.anda;
    u.uVoo.value = e.voa && e.estado !== 'morto' ? 1 : 0; u.uBate.value = J.tempo * 8.5 + e.x * 3;
    if (mt.transparent !== tr){ mt.transparent = tr; mt.depthWrite = !tr; mt.needsUpdate = true; } }
}
function a3dCorpo3DRemover(J, e){
  if (!e.m3) return;
  J.cena.remove(e.m3.grp); [e.m3.m1, e.m3.m2].forEach(m => { if (m) m.material.dispose(); });   /* a forma é compartilhada pelo tipo */
  e.m3 = null;
}
/* pré-aquecimento: decodifica as formas de todos os tipos e devolve um material para compilar o shader antes da luta */
function a3dAquecer3D(J){
  if (typeof MODELOS_MONSTROS !== 'object') return null;
  let mat = null;
  Object.values(A3D.mobs).concat([A3D.chefe, A3D.subchefe]).forEach(b => {
    const n = m3NomeDe(b.img), g = m3Geometria(J, n); m3Geometria(J, n + '-ataque');
    const img = J.imgs[b.img], t = img && a3dTexDe(J, img);
    if (!mat && g && t) mat = materialMonstro(THREE, t, m3Caixa(J, img), g.userData.caixa);
  });
  return mat;
}
