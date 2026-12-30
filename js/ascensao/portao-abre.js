/* =========================================================
   PORTÃO QUE ABRE (v1.50) — pedido do dono: "os portões que tem abrindo".
   Antes: uma faixa rosa, um anel e duas folhas girando sozinhas. Agora a abertura é uma cena curta em quatro tempos,
   sem atrasar quem passa (o vão libera no mesmo instante de antes):
     1. o selo do domínio acende, gira e racha; as três trancas de bronze correm para os lados, uma a uma;
     2. as folhas cedem para dentro, cai poeira da viga e a luz do outro lado vaza pela fresta;
     3. as folhas abrem com peso de verdade (partem devagar, embalam, batem no batente e assentam);
     4. baque: tremor, poeira rente ao chão e a luz deitada no piso, que some aos poucos.
   Só imagem e som. Um desenho por meia-lua do selo; trancas de todos os portões numa instância só.
   ========================================================= */
const A3_ABRE = {
  trancas:[.05, .15, .25], corre:.22, cede:[.26, .46], abre:[.36, 1.40], batente:1.40, luz:2.6,
  raio:1.18, alturaSelo:3.45, cor:{hiperion:0xffb03a, cronos:0xffd277, tifao:0xff5a1e, kraken:0x35e6d2, encelado:0xff7a22, equidna:0xb06cff, hecatonquiro:0x8fb4ff},
};
function a3AbreCor(J){ const id = (typeof a3Dominio === 'function' && a3Dominio(J.nivel) || {}).id; return A3_ABRE.cor[id] || 0xffb03a; }
/* emblema: grega em volta, raios, olho no centro. Um canvas só; a cor do domínio entra no shader */
function a3AbreTextura(T){
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.translate(N / 2, N / 2); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round';
  const anel = (r, l) => { x.lineWidth = l; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
  anel(246, 5); anel(204, 3); anel(140, 4); anel(66, 5);
  for (let i = 0; i < 24; i++){ x.save(); x.rotate(i / 24 * Math.PI * 2); x.lineWidth = 6; x.beginPath(); x.moveTo(-22, -212); x.lineTo(-22, -238); x.lineTo(14, -238); x.lineTo(14, -220); x.lineTo(-4, -220); x.lineTo(-4, -228); x.stroke(); x.restore(); }
  for (let i = 0; i < 16; i++){ x.save(); x.rotate(i / 16 * Math.PI * 2); x.beginPath(); const g = i % 2 ? 172 : 196; x.moveTo(-9, -146); x.lineTo(0, -g); x.lineTo(9, -146); x.fill(); x.restore(); }
  for (let i = 0; i < 8; i++){ x.save(); x.rotate((i + .5) / 8 * Math.PI * 2); x.lineWidth = 4; x.beginPath(); x.moveTo(0, -74); x.lineTo(0, -132); x.moveTo(-12, -112); x.lineTo(12, -92); x.moveTo(12, -112); x.lineTo(-12, -92); x.stroke(); x.restore(); }
  x.lineWidth = 6; x.beginPath(); x.moveTo(-52, 0); x.quadraticCurveTo(0, -46, 52, 0); x.quadraticCurveTo(0, 46, -52, 0); x.stroke(); x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill();
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
/* meia-lua do selo presa à folha: quando a porta abre, o emblema se parte ao meio */
function a3AbreMeia(T, s){
  const n = 28, R = A3_ABRE.raio, p = [0, 0, 0], u = [.5, .5], ix = [];
  for (let i = 0; i <= n; i++){ const a = -Math.PI / 2 + i / n * Math.PI, X = Math.cos(a) * s, Y = Math.sin(a); p.push(X * R, Y * R, 0); u.push(.5 - X * .5, .5 + Y * .5); if (i) ix.push(0, i, i + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
function a3AbreMaterial(J, T, tex){
  return new T.ShaderMaterial({transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending,
    uniforms:{m:{value:tex}, cor:{value:new T.Color(a3AbreCor(J))}, t:{value:0}, gira:{value:0}, forca:{value:.5}, racha:{value:0}},
    vertexShader:'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:`varying vec2 vU; uniform sampler2D m; uniform vec3 cor; uniform float t, gira, forca, racha;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      void main(){
        vec2 p = vU - .5; float r = length(p) * 2., a = gira * (r > .55 ? 1. : -1.6); mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
        float d = texture2D(m, R * p + .5).a * texture2D(m, R * p + .5).r;
        float v = n(p * 9. + 3.), fio = 1. - smoothstep(0., .035 + .05 * racha, abs(v - .5));       /* rachaduras acesas */
        float some = smoothstep(racha * 1.5 - .5, racha * 1.5 - .1, 1. - r + .5 * (n(p * 14.) - .5));   /* desfaz de fora para dentro */
        float halo = pow(max(0., 1. - r), 2.) * .32, onda = .5 + .5 * sin(r * 16. - t * 3.);
        float I = (d * (1.05 + .35 * onda) + halo + fio * racha * 2.2 * step(r, .98)) * some * forca;
        gl_FragColor = vec4(cor * I + vec3(1., .93, .82) * d * some * forca * (.18 + racha * .9), clamp(I, 0., 1.));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
}
/* chamado uma vez, depois de montar os portões */
function a3AbreMontar(J, T){
  if (!J.portoes || !J.portoes.length) return;
  const tex = a3AbreTextura(T), gE = a3AbreMeia(T, 1), gD = a3AbreMeia(T, -1), V = A3D_PORTAO.vao;
  for (const p of J.portoes){
    p.grp.remove(p.runa); p.runa.geometry.dispose(); p.runa.material.dispose(); p.selo = a3AbreMaterial(J, T, tex);
    /* fE tem a dobradiça em +vao e cobre o lado x > 0 do grupo; fD, o x < 0 */
    const mE = new T.Mesh(gE, p.selo), mD = new T.Mesh(gD, p.selo); mE.position.set(-V, A3_ABRE.alturaSelo, -.26); mD.position.set(V, A3_ABRE.alturaSelo, -.26); mE.renderOrder = mD.renderOrder = 3; p.fE.add(mE); p.fD.add(mD); p.meias = [mE, mD];
    p.brilho.material.color.setHex(a3AbreCor(J)); p.brilho.scale.x = .55;
  }
  /* trancas: barra de bronze com ponta em lança, três por portão, numa instância só */
  const c = new T.CylinderGeometry(.085, .085, 2.3, 8, 1), k = new T.ConeGeometry(.17, .34, 8), a = new T.CylinderGeometry(.14, .14, .12, 10); c.rotateZ(Math.PI / 2); k.rotateZ(-Math.PI / 2); k.translate(1.3, 0, 0); a.rotateZ(Math.PI / 2); a.translate(-1.15, 0, 0);
  const pos = [], nor = [], ix = []; for (const g of [c, k, a]){ const b = pos.length / 3; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); ix.push(...Array.from(g.index.array, i => i + b)); g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
  const M = J.trancas = new T.InstancedMesh(g, new T.MeshPhongMaterial({color:0x9a6a2c, specular:0xffdca0, shininess:46, emissive:0x1c0f04}), J.portoes.length * 3); M.frustumCulled = false; M.castShadow = false; M.name = 'Trancas dos portões';
  J.trancaObj = new T.Object3D(); J.portoes.forEach((p, i) => { p.i = i; a3AbreTrancas(J, p, 0); }); J.cena.add(M);
  /* luz do outro lado: deitada no piso (cunha) e em pé no vão */
  const lm = new T.ShaderMaterial({transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending, uniforms:{cor:{value:new T.Color(a3AbreCor(J)).lerp(new T.Color(0xfff0d8), .45)}, f:{value:0}, w:{value:0}},
    vertexShader:'varying vec2 v; uniform float w; void main(){ v = uv; vec3 p = position; p.x *= mix(1., 2.3, uv.y) * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader:'varying vec2 v; uniform vec3 cor; uniform float f; void main(){ float b = smoothstep(0., .22, v.x) * smoothstep(1., .78, v.x), q = pow(1. - v.y, 1.7) * b * f; gl_FragColor = vec4(cor * q, q);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'});
  const pl = new T.PlaneGeometry(2 * V - .3, 9, 1, 8); pl.rotateX(-Math.PI / 2); pl.translate(0, 0, -4.5); { const U = pl.attributes.uv, P = pl.attributes.position; for (let i = 0; i < U.count; i++) U.setY(i, -P.getZ(i) / 9); }
  J.luzPortao = new T.Mesh(pl, lm); J.luzPortao.visible = false; J.luzPortao.renderOrder = 2; J.luzPortao.name = 'Luz do portão'; J.cena.add(J.luzPortao);
}
function a3AbreTrancas(J, p, t){
  const M = J.trancas, O = J.trancaObj; if (!M) return;
  A3_ABRE.trancas.forEach((ini, j) => {
    const s = j % 2 ? -1 : 1, u = t ? Math.max(0, Math.min(1, (t - ini) / A3_ABRE.corre)) : 0, k = u * u * (3 - 2 * u), y = [1.95, 3.45, 4.95][j];
    O.position.set(s * k * 3.4, p.s.y + y, p.s.z1 - .33); O.rotation.y = s > 0 ? 0 : Math.PI; O.scale.setScalar(k > .995 ? .0001 : 1); O.updateMatrix(); M.setMatrixAt(p.i * 3 + j, O.matrix); });
  M.instanceMatrix.needsUpdate = true;
}
/* um passo da abertura; devolve true quando este arquivo cuidou do portão */
function a3AbrePasso(J, p, dt){
  if (!p.selo) return false; const A = A3_ABRE, P = A3D_PORTAO, U = p.selo.uniforms, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const perto = Math.abs(J.h.z - p.s.z1) < 34, fechada = J.arenaFechada === p.s; U.t.value = J.tempo;
  if (!p.abrindo && p.s.feita){ p.abrindo = true; p.t = 0; p.giro = 0; p.vg = 0; p.fez = 0; if (typeof som === 'function') som(perto ? 'portao' : 'pesado', {vol:perto ? 1 : .4}); }
  if (!p.abrindo){
    U.forca.value += ((fechada ? 1.25 + .3 * Math.sin(J.tempo * 4) : .62 + .12 * Math.sin(J.tempo * 1.6)) - U.forca.value) * Math.min(1, dt * 5); U.gira.value += dt * (fechada ? .55 : .12);
    p.brilho.material.opacity = fechada ? .5 : .28; return true;
  }
  if (p.fim) return true;
  p.t += dt; const t = p.t;
  if (t < .8) a3AbreTrancas(J, p, t);
  U.gira.value += dt * (1 + 9 * ss(0, .3, t)); U.racha.value = ss(.08, .95, t); U.forca.value = 1.4 + 2.2 * ss(0, .22, t) * (1 - ss(.45, 1, t)); p.meias[0].visible = p.meias[1].visible = t < 1.05;
  /* folhas: cedem para dentro, depois um motor fraco empurra um peso grande; o batente devolve um pouco */
  const cede = -.055 * ss(A.cede[0], A.cede[1] - .08, t) * (1 - ss(A.cede[1] - .04, A.cede[1] + .12, t));
  if (t > A.abre[0] && !p.assentou){ const u = Math.min(1, (t - A.abre[0]) / (A.abre[1] - A.abre[0])); p.k = u < 1 ? u * u * (1.9 - .9 * u) : 1; if (u >= 1){ p.assentou = t; p.k = 1; } }
  const volta = p.assentou ? -.05 * Math.exp(-(t - p.assentou) * 5) * Math.abs(Math.sin((t - p.assentou) * 9)) : 0, ang = P.abre * p.k + cede + volta;
  p.fE.rotation.y = ang; p.fD.rotation.y = -ang;
  p.brilho.visible = t < 1.3; p.brilho.material.opacity = 1.1 * ss(.2, .5, t) * (1 - ss(.8, 1.3, t)); p.brilho.scale.x = .55 + 3 * p.k;
  if (perto){
    const z = p.s.z1; if (!(p.fez & 1) && t > A.cede[0]){ p.fez |= 1; a3dTremor(J, .16); a3dPoeira(J, 0, z - .4, 7, .5, {cor:0x8a7a66, sobe:.5}); }
    if (!(p.fez & 2) && t > A.batente){ p.fez |= 2; a3dTremor(J, .34); if (J.chute) J.chute.y = Math.min(J.chute.y, -.12); for (const l of [-1, 1]) a3dPoeira(J, l * (P.vao + .3), z + 1.5, 8, 1, {cor:0x9a8a74, sobe:.9}); if (typeof a3dVibrar === 'function' && typeof A3D_VIBRA === 'object') a3dVibrar(J, A3D_VIBRA.forte); }
    const L = J.luzPortao; if (L){ L.visible = t < A.luz; L.position.set(0, p.s.y + .05, z + .1); L.material.uniforms.w.value = .12 + .88 * p.k; L.material.uniforms.f.value = .95 * ss(.3, .9, t) * (1 - ss(1.4, A.luz, t)); }
  }
  if (t > A.luz){ p.fim = true; if (J.luzPortao) J.luzPortao.visible = false; p.brilho.visible = false; p.fE.rotation.y = P.abre; p.fD.rotation.y = -P.abre; }
  return true;
}
