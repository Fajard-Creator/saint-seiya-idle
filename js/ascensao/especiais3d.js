/* =========================================================
   ESPECIAIS 3D (v1.50) — kits por herói e o espetáculo de cada deus.
   Três tempos: invocação (o líder ergue a arma enquanto a fala toca), clímax (o dano sai aqui) e resíduo no chão.
   O aliado entra direto no clímax, em versão curta, sem câmera nem escuridão. O dano, os raios e as recargas são os do
   kit da classe; mudam os tempos e as poses (coreografia.js), com o dano por segundo mantido (tabela no fim deste arquivo).
   ========================================================= */

/* ---------- kits por herói (o que não está aqui vem da classe) ----------
   solta: enquanto o golpe ainda está sendo armado, a esquiva cancela. Assim a antecipação cresceu sem aumentar o tempo preso. */
const A3D_ESP_T = {imp:1.42, fim:1.95, pulo:1.18, cine:1.50};
function g3Kit(base, o){ const B = base === 'hades' ? A3D_KIT_HADES : base === 'poseidon' ? A3_TRIDENTE : A3D_KITS[base];
  return Object.assign({}, B, o, {golpes:o.golpes ? B.golpes.map((g, i) => Object.assign({}, g, o.golpes[i])) : B.golpes, hab:Object.assign({}, B.hab, o.hab), esp:Object.assign({}, B.esp, A3D_ESP_T, {salto:0, rastro:[1.24, 1.70]}, o.esp)}); }
const A3D_KITS_HEROI = {};
function g3MontarKits(){
  const K = A3D_KITS_HEROI, sobe = {gira:0};
  K.hades = g3Kit('hades', {toque:1.30, golpes:[
    {dur:.44, imp:.21, mult:1.18, solta:.07, rastro:[.30, .72], zune:.30}, {dur:.44, imp:.20, mult:1.33, solta:.06, rastro:[.14, .68], zune:.22, gira:-1}, {dur:.66, imp:.36, mult:2.39, solta:.10, salto:1.05, rastro:[.44, .70], zune:.40}], esp:{salto:1.5, curva:'paira'}});
  K.kallias = g3Kit('guerreiro', {toque:1.20, golpes:[
    {dur:.38, imp:.18, mult:1.06, solta:.04, rastro:[.29, .74], zune:.30}, {dur:.40, imp:.18, mult:1.23, solta:.04, rastro:[.26, .72], zune:.28}, {dur:.62, imp:.34, mult:2.28, solta:.08, salto:1.05, rastro:[.45, .72], zune:.40}],
    hab:{nome:'Giro Solar', curto:'Giro'}, esp:{salto:1.15, curva:'sobe'}});
  K.phaedra = g3Kit('assassino', {toque:.80, golpes:[
    {dur:.29, imp:.12, mult:.78, rastro:[.18, .72], zune:.24}, {dur:.31, imp:.13, mult:.87, rastro:[.15, .72], zune:.24, gira:-1}, {dur:.46, imp:.21, mult:1.76, salto:.12, rastro:[.34, .72], zune:.30}], esp:{salto:0}});
  K.leandros = g3Kit('tanque', {toque:1.65, rastroFino:true, golpes:[
    {dur:.60, imp:.30, mult:1.13, solta:.04, rastro:[.34, .62], zune:.38}, {dur:.58, imp:.28, mult:1.23, rastro:[.36, .60], zune:.34}, {dur:.82, imp:.45, mult:2.45, solta:.06, salto:.85, rastro:[.44, .64], zune:.42}],
    hab:{nome:'Muralha de Micenas', curto:'Muralha'}, esp:{salto:1.1, curva:'salta', curto:'Égide'}});
  K.theron = g3Kit('mago', {golpes:[{dur:.50, imp:.21, mult:1.10, solta:.03}, {dur:.50, imp:.21, mult:1.15, solta:.03}, {dur:.62, imp:.30, mult:1.93, solta:.08, avanco:0}], hab:{nome:'Trilha de Gelo', curto:'Gelo'}, esp:{curto:'Nevasca'}});
  K.zeus = g3Kit('mago', {golpes:[{dur:.50, imp:.22, mult:1.10, solta:.04}, {dur:.50, imp:.21, mult:1.15, solta:.03}, {dur:.64, imp:.32, mult:1.97, solta:.10}]});
  K.poseidon = g3Kit('poseidon', {toque:1.85, esp:{pulo:1.12}});
  K.perseu = g3Kit('guerreiro', {toque:1.15, golpes:[{}, {rastro:[.30, .62]}, {dur:.60, imp:.33, mult:2.20, solta:.07, salto:1.0, rastro:[.45, .72], zune:.40}]});
  K.erebos = g3Kit('mago', {hab:{nome:'Vórtice', curto:'Vórtice'}, esp:{curto:'Abismo', imp:1.0, fim:1.5, pulo:.76, cine:1.1}}); K.nyxara = g3Kit('mago', {hab:{nome:'Estilhaços da Noite', curto:'Noite'}, esp:{curto:'Eclipse', imp:1.0, fim:1.5, pulo:.76, cine:1.1}});
}

/* ---------- ajudantes ---------- */
const g3Frente = H => [Math.sin(H.rot), Math.cos(H.rot)];
/* onde o especial acontece: no meio dos inimigos próximos, nunca longe do herói */
function g3Centro(J, H, r = 9, dist = 3.2){
  const [fx, fz] = g3Frente(H), L = J.inimigos.filter(e => e.vivo && e.entra <= 0 && Math.hypot(e.x - H.x, e.z - H.z) < r); if (!L.length) return {x:H.x + fx * dist, z:H.z + fz * dist, L};
  let x = 0, z = 0, s = 0; for (const e of L){ const p = 1 / (1 + Math.hypot(e.x - H.x, e.z - H.z) * .4); x += e.x * p; z += e.z * p; s += p; } x /= s; z /= s; const d = Math.hypot(x - H.x, z - H.z); if (d > 6){ x = H.x + (x - H.x) / d * 6; z = H.z + (z - H.z) / d * 6; } else if (d < 1.6){ x = H.x + fx * 2; z = H.z + fz * 2; } return {x, z, L};
}
/* ponta da arma (ou a mão) no mundo */
function g3Ponta(H, mao){
  const R = H.malha.userData.rig, v = new THREE.Vector3(H.x, H.y + 1.6, H.z); if (!R) return v; if (mao && R.por[mao]) return R.por[mao].getWorldPosition(v); if (H.rastro && H.rastro.ler){ H.grp.updateMatrixWorld(true); return v.copy(H.rastro.ler().ponta); } return v;
}
/* jato de partículas do mesmo tipo em volta de um ponto. o: {n, r0, r1, sobe, fora, roda, ...g3P} */
function g3Jato(J, tipo, id, x, y, z, n, o = {}){
  const G = g3(J); if (!G) return; n = Math.max(1, Math.round(n * G.k)); for (let i = 0; i < n; i++){ const a = (o.giro0 || 0) + i / n * 6.283 + Math.random() * .6, r = (o.r0 || 0) + ((o.r1 ?? o.r0 ?? .5) - (o.r0 || 0)) * Math.sqrt(Math.random()), s = Math.sin(a), c = Math.cos(a), fo = (o.fora || 0) * (.6 + .8 * Math.random()), ro = o.roda || 0;
    g3P(G, tipo, id, x + s * r, y + (o.alto || 0) * Math.random(), z + c * r, {v:[s * fo + c * ro, (o.sobe || 0) * (.6 + .8 * Math.random()), c * fo - s * ro], tam:(o.tam || .2) * (.7 + .6 * Math.random()), dur:(o.dur || .6) * (.75 + .5 * Math.random()), grav:o.grav || 0, freio:o.freio || 0, ang:Math.random() * 6.28, giro:(Math.random() - .5) * (o.gira ?? 8), alonga:o.alonga || 1, piso:o.piso, atraso:(o.atraso || 0) + (o.espalha || 0) * Math.random()}); }
}
/* relâmpago que cai do céu: tronco grosso, ramos, clarão no ponto e o piso queimado */
function g3Coluna(J, x, z, forca = 1, dur = .3){
  const G = g3(J); if (!G) return false; const y = a3dChao(J, z), t = (Math.random() - .5) * 2.4; g3Raio(J, [x + t, y + 11, z + 1.2], [x, y + .05, z], {larg:1.45 * forca, dur, ramos:J.leve ? 2 : 4, n:15, caos:.07, brilho:1.2}); g3Risco(J, [x + t, y + 11, z + 1.2], [x, y, z], {idioma:'raio', larg:2.2 * forca, dur:.16, varre:0, brilho:.32, ponta:1}); g3Raio(J, [x + t * .4, y + 11, z + 1.2], [x, y + .05, z], {larg:.55 * forca, dur:dur * .8, ramos:1, n:13, caos:.10});
  g3Chao(J, 'queimado', 'raio', x, z, 1.9 * forca, 1.5); g3Jato(J, 'faisca', 'raio', x, y + .15, z, 14 * forca, {r0:.1, r1:.4, sobe:6.5, fora:5, tam:.10, dur:.4, grav:15, freio:1.2, alonga:5, piso:y + .03}); return true;
}
/* ramalhete de cristais (gelo, bronze ou pedra) que irrompe do chão */
function g3Cristais(J, id, x, z, n, alt, o = {}){
  if (!g3(J)) return; const y = a3dChao(J, z) - .06; for (let i = 0; i < n; i++){ const a = i * 2.4 + (o.ang || 0), r = i ? (o.r || .34) * (.6 + Math.random() * .7) : 0, h = alt * (i ? .45 + Math.random() * .4 : 1), t = i ? .38 : .08; g3Solido(J, 'cristal', id, x + Math.sin(a) * r, y, z + Math.cos(a) * r, {eixo:g3n(Math.sin(a) * t + (o.dx || 0), 1, Math.cos(a) * t + (o.dz || 0)), alt:h, larg:h * (o.gordo || .17), dur:(o.dur || .9) * (.85 + Math.random() * .3), ang:Math.random() * 6, atraso:(o.atraso || 0) + i * .012}); }
}
function g3Ondear(J, id, x, z, raio, dur, atraso){ g3Chao(J, 'onda', id, x, z, raio, dur, {atraso}); }
function g3Camera(J, H, forca, ponto, y = 1){ if (H !== J.h) return; if (J.cine3) cineImpacto(J, forca, (J.cineP || (J.cineP = new THREE.Vector3())).set(ponto.x, a3dChao(J, ponto.z) + y, ponto.z), a3CorElemento(H)); if (J.chute && !J.sutil) J.chute.set(0, -.34 * forca, .12 * forca); }

/* ---------- onda do Poseidon: parede de água que atravessa a arena ---------- */
function g3Onda(J, H, larg, alt, dist, dur, atras){
  const G = g3(J); if (!G) return; const T = THREE; let o = J.g3onda;
  if (!o){ const nx = J.leve ? 26 : 44, ny = 12, g = new T.BufferGeometry(), p = [], uv = [], ix = [];
    /* perfil: costas longas, crista que dobra para a frente e fios que caem */
    const pf = [[-3.2, 0], [-2.2, .10], [-1.35, .34], [-.72, .66], [-.26, .90], [.14, 1.0], [.50, .97], [.74, .82], [.70, .64], [.40, .46], [.22, .22], [.42, 0]];
    for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++){ p.push(i / nx * 2 - 1, pf[j][1], pf[j][0]); uv.push(i / nx, j / (ny - 1)); if (i && j){ const k = i * ny + j; ix.push(k - ny - 1, k - ny, k - 1, k - 1, k - ny, k); } }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const U = {ruido:G.U.ruido, tempo:G.U.tempo, k:{value:0}, dim:{value:new T.Vector2(7, 2.4)}, sol:G.U.sol};
    const m = new T.ShaderMaterial({uniforms:U, transparent:true, depthWrite:false, side:T.DoubleSide, vertexShader:`uniform sampler2D ruido; uniform float tempo, k; uniform vec2 dim; varying vec2 st; varying vec3 vP; varying float vH;
      void main(){ st = uv; vec3 p = position; float n = texture2D(ruido, vec2(uv.x * .55, tempo * .16)).r - .5, m = texture2D(ruido, vec2(uv.x * 1.7 + .3, tempo * .3)).r - .5, ponta = pow(max(0., 1. - p.x * p.x), .42), h = dim.y * ponta * (1. + n * .42 + m * .16); vH = ponta;
        p.x *= dim.x; p.z = p.z * (.75 + .25 * ponta) * h * .55 - (1. - ponta) * 2.2 + n * 1.1; p.y = position.y * h; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader:`uniform sampler2D ruido; uniform float tempo, k; uniform vec3 sol; varying vec2 st; varying vec3 vP; varying float vH;
      void main(){ vec3 N = normalize(cross(dFdx(vP), dFdy(vP))), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; vec2 q = vec2(st.x * 9., st.y * 1.3 - tempo * 1.15); vec4 a = texture2D(ruido, q * .33), b = texture2D(ruido, q * .9 + a.r * .25);
        float fio = a.g * .5 + b.g * .5, cr = smoothstep(.30, .47, st.y) * (1. - smoothstep(.70, .98, st.y) * .45), es = smoothstep(.62, .80, fio * .62 + b.r * .25 + cr * .30) ; N = normalize(N + vec3(b.r - .5, .3 * (a.r - .5), b.g - .5) * .8);
        float rim = pow(1. - max(dot(N, V), 0.), 2.5), tras = pow(max(0., dot(V, -sol)), 3.) * .7 + .3; vec3 c = mix(vec3(.002, .035, .075), vec3(.008, .17, .25), smoothstep(.1, .75, st.y * .9 + b.r * .4)) * (.7 + tras) + vec3(.02, .38, .46) * cr * .55 * (.4 + fio);
        c += vec3(1., .86, .62) * pow(max(dot(reflect(-V, N), sol), 0.), 24.) * 1.6 + vec3(.05, .36, .52) * rim * .6; c = mix(c, vec3(.80, .98, 1.04), es * .85); float pe = smoothstep(0., .10, vH) * smoothstep(0., .07, st.y) * (1. - smoothstep(.90, 1., st.y)); float al = (.72 + .28 * es) * pe * (1. - smoothstep(.72, 1., k)) * smoothstep(0., .08, k); if (al < .01) discard; gl_FragColor = vec4(c, al);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`, extensions:{derivatives:true}});
    o = J.g3onda = {o:new T.Mesh(g, m), t:9, dur:1}; o.o.name = 'Onda do Poseidon'; o.o.frustumCulled = false; o.o.renderOrder = 28; J.cena.add(o.o); }
  Object.assign(o, {t:0, dur, dist, atras, x:H.x, z:H.z, rot:H.rot, larg, alt}); g3OndaPasso(J, 0);
}
function g3OndaPasso(J, dt){
  const o = J.g3onda; if (!(o.t < o.dur)){ o.o.visible = false; return; } o.t += dt; const k = Math.min(1, o.t / o.dur), d = -o.atras + (o.dist + o.atras) * (1 - (1 - k) ** 1.35), fx = Math.sin(o.rot), fz = Math.cos(o.rot), x = o.x + fx * d, z = o.z + fz * d, alt = o.alt * Math.min(1, k * 3.4) * (1 - .55 * Math.max(0, (k - .6) / .4)), u = o.o.material.uniforms;
  o.o.visible = true; o.o.position.set(x, a3dChao(J, Math.max(.4, Math.min(J.fimZ - .5, z))) - .05, z); o.o.rotation.y = o.rot; u.k.value = k; u.dim.value.set(o.larg * .5, alt);
  const G = J.g3; if (dt > 0 && k < .85 && G){ o.gota = (o.gota || 0) + dt * 90 * G.k; while (o.gota > 1){ o.gota--; const s = (Math.random() * 2 - 1) * o.larg * .42, f = Math.random(); g3P(G, f < .7 ? 'gota' : 'fumaca', 'agua', x + fz * s + fx * .8, o.o.position.y + alt * (.55 + .45 * Math.random()), z - fx * s + fz * .8, {v:[fx * (6 + 5 * f), 1.5 + 3 * Math.random(), fz * (6 + 5 * f)], tam:f < .7 ? .17 : .9, dur:.55, grav:f < .7 ? 13 : 1, freio:1, alonga:f < .7 ? 1.7 : 1, piso:o.o.position.y + .05, ang:Math.random() * 6}); } }
}

/* ---------- INVOCAÇÕES (só o líder, versão cheia) ---------- */
const G3_INVOCA = {
  hades(J, H, imp){
    const C = g3Centro(J, H), y = a3dChao(J, C.z); H.espC = C; g3Escurece(J, .46, imp + .25); g3Chao(J, 'fenda', 'almas', C.x, C.z, 5.2, imp + 1.5, {atraso:.12, ang:.2, prop:.86});
    g3Jato(J, 'alma', 'almas', C.x, y + .1, C.z, 15, {r0:.6, r1:3, sobe:2.4, roda:.6, tam:1.0, dur:1.15, espalha:1.0, atraso:.25, gira:0}); g3Jato(J, 'fumaca', 'almas', C.x, y + .2, C.z, 14, {r0:.5, r1:3.4, sobe:1.1, fora:.5, tam:1.5, dur:1.1, espalha:.9, atraso:.15}); g3Jato(J, 'brasa', 'almas', C.x, y, C.z, 26, {r0:.4, r1:3.4, sobe:3, tam:.14, dur:1.1, grav:-1, espalha:1.1, atraso:.2});
    const n = J.leve ? 6 : 9; for (let i = 0; i < n; i++){ const a = i / n * 6.283 + .35, r = 2.0 + (i % 3) * .55; g3Solido(J, 'mao', 'almas', C.x + Math.sin(a) * r, y - .05, C.z + Math.cos(a) * r * .8, {modo:'surge', alt:1.75 + (i % 2) * .55, larg:1.5 + (i % 2) * .3, dur:imp - .35 + .75 - i * .03, atraso:.35 + i * .055, eixo:g3n(-Math.sin(a) * .28, 1, -Math.cos(a) * .28), ang:a + 3.14 + (Math.random() - .5)}); }
    g3Solido(J, 'espada', 'almas', C.x, y - .55, C.z, {modo:'cai', alt:7.4, larg:7.4, dur:1.55, atraso:imp - .20, tempo:.20, dist:10, ang:.18});
  },
  zeus(J, H, imp){
    const C = g3Centro(J, H, 12); g3Escurece(J, .60, imp + 1.0); for (const e of C.L.slice(0, 7)) g3Chao(J, 'queimado', 'raio', e.x, e.z, 1.0, imp + .2, {atraso:.3});
    for (let i = 0; i < 7; i++) a3dDepois(J, .34 + i * .15, () => { if (H.estado !== 'esp') return; const p = g3Ponta(H), a = i * 2.2; g3Raio(J, [p.x + Math.sin(a) * 2.6, p.y + 6.5, p.z + 1 + Math.cos(a) * 1.6], [p.x, p.y, p.z], {larg:.20 + i * .035, dur:.17, ramos:2, n:10, caos:.12}); g3Raio(J, [p.x, p.y, p.z], [H.x + Math.sin(a * 1.7) * 1.7, H.y + .05, H.z + Math.cos(a * 1.7) * 1.7], {larg:.13, dur:.14, ramos:1, n:8, caos:.16}); });
    g3Jato(J, 'faisca', 'raio', H.x, H.y + .1, H.z, 26, {r0:1, r1:2.6, sobe:5.5, tam:.08, dur:.55, alonga:5, freio:.6, espalha:imp - .3, atraso:.2}); g3Jato(J, 'fumaca', 'raio', C.x, a3dChao(J, C.z) + 4.6, C.z + 1, 12, {r0:.6, r1:6, tam:3.6, dur:1.7, roda:.5, espalha:.5});
  },
  poseidon(J, H, imp){
    g3Escurece(J, .26, imp + .4); g3Chao(J, 'espuma', 'agua', H.x, H.z, 3.4, imp + .9, {atraso:.08}); for (let i = 0; i < 4; i++) g3Arco(J, {idioma:'agua', x:H.x, y:H.y + .25 + i * .45, z:H.z, rot:i * 1.7, raio:1.55 + (i % 2) * .5, vert:.62 - i * .06, de:0, ate:4.6, sobe:.9, dur:1.15, varre:.55, atraso:.12 + i * .16, forma:2, n:30, roda:3.2, segue:f => { f.rot += .055; f.x = H.x; f.z = H.z; }});
    g3Jato(J, 'gota', 'agua', H.x, H.y + .1, H.z, 34, {r0:1.1, r1:2.1, sobe:5, roda:3, tam:.15, dur:.85, grav:5, alonga:1.6, espalha:imp - .4, atraso:.15}); a3dDepois(J, imp - .22, () => { const [fx, fz] = g3Frente(H); g3Onda(J, H, J.retrato ? 11 : 16, 2.5, 15, 1.25, .2); });
  },
  kallias(J, H, imp){
    g3Escurece(J, .20, imp - .05); g3Chao(J, 'sol', 'sol', H.x, H.z, 3.3, imp + .9, {atraso:.05}); g3Jato(J, 'brasa', 'sol', H.x, H.y + .3, H.z, 34, {r0:2.4, r1:3.4, fora:-2.6, sobe:.8, roda:1.4, alto:1.6, tam:.17, dur:.85, espalha:imp - .6, atraso:.1});
    for (let i = 0; i < 6; i++) g3Risco(J, [H.x + Math.sin(i * 1.05) * 1.1, H.y, H.z + Math.cos(i * 1.05) * 1.1], [H.x + Math.sin(i * 1.05 + .5) * 1.5, H.y + 2.3 + (i % 2) * .7, H.z + Math.cos(i * 1.05 + .5) * 1.5], {idioma:'sol', larg:.55, dur:.62, varre:.25, atraso:.35 + i * .13, sobe:.7, brilho:.8});
  },
  phaedra(J, H, imp){
    g3Escurece(J, .60, imp + .3); g3Jato(J, 'fumaca', 'crepusculo', H.x, H.y + .2, H.z, 22, {r0:.4, r1:2.2, sobe:.5, fora:.7, tam:1.5, dur:1.2, espalha:.8}); g3Jato(J, 'brasa', 'crepusculo', H.x, H.y + .2, H.z, 20, {r0:.5, r1:2.4, sobe:1.7, tam:.11, dur:1, espalha:1});
    for (let i = 0; i < 3; i++) a3dDepois(J, .25 + i * .3, () => { if (H.estado === 'esp') a3dFantasma(J, H); }); const C = g3Centro(J, H); for (let i = 0; i < 3; i++) g3Risco(J, [C.x - 5, H.y + .9 + i * .3, C.z + (i - 1) * 1.2], [C.x + 5, H.y + 1.1 + i * .25, C.z - (i - 1) * 1.4], {idioma:'crepusculo', larg:.045, dur:.9, varre:.5, atraso:.45 + i * .16, afia:.3, brilho:.8});
  },
  theron(J, H, imp){
    g3Escurece(J, .22, imp + .4); g3Chao(J, 'geada', 'gelo', H.x, H.z, 6.2, imp + 1.9, {atraso:.1}); for (let i = 0; i < 3; i++) g3Arco(J, {idioma:'gelo', x:H.x, y:H.y + .5 + i * .55, z:H.z, rot:i * 2.1, raio:2.3 - i * .35, vert:.5, de:0, ate:4.4, sobe:.7, dur:1.2, varre:.6, atraso:.1 + i * .18, forma:2, n:30, brilho:.75, segue:f => { f.rot -= .07; }});
    g3Jato(J, 'floco', 'gelo', H.x, H.y + .2, H.z, 44, {r0:1.2, r1:4.4, sobe:.9, roda:-4.6, alto:2.6, tam:.17, dur:1.05, espalha:imp - .3}); g3Jato(J, 'fumaca', 'gelo', H.x, H.y + .2, H.z, 16, {r0:1.4, r1:4.2, sobe:.2, roda:-3.4, alto:1, tam:1.6, dur:1, espalha:imp - .4});
  },
  leandros(J, H, imp){
    g3Escurece(J, .14, imp); g3Chao(J, 'rachadura', 'bronze', H.x, H.z, 2.4, imp + .5, {atraso:.2}); g3Jato(J, 'fumaca', 'bronze', H.x, H.y + .1, H.z, 14, {r0:1, r1:2.6, fora:-.6, sobe:.7, tam:1.3, dur:1, espalha:.8}); g3Jato(J, 'brasa', 'bronze', H.x, H.y, H.z, 18, {r0:.6, r1:2.4, sobe:2.2, tam:.12, dur:.9, espalha:1});
    for (let i = 0; i < 3; i++) g3Ondear(J, 'bronze', H.x, H.z, 2.6, .5, .15 + i * .32);
  },
};

/* ---------- CLÍMAX ---------- cheia = líder com animação; false = aliado (ou líder com "pular animação") */
const G3_CLIMAX = {
  hades(J, H, cheia){
    const C = cheia && H.espC || g3Centro(J, H), y = a3dChao(J, C.z), k = cheia ? 1 : .62; if (!cheia){ g3Chao(J, 'fenda', 'almas', C.x, C.z, 3.3, 1.3, {ang:.2, prop:.86}); g3Solido(J, 'espada', 'almas', C.x, y - .4, C.z, {modo:'cai', alt:4.8, larg:4.8, dur:.95, tempo:.10, dist:6, ang:.18});
      for (let i = 0; i < 4; i++){ const a = i * 1.57 + .5; g3Solido(J, 'mao', 'almas', C.x + Math.sin(a) * 1.7, y - .05, C.z + Math.cos(a) * 1.3, {modo:'surge', alt:1.35, larg:1.2, dur:.85, atraso:i * .04, ang:a + 3.14}); } }
    g3Ondear(J, 'almas', C.x, C.z, 9.5 * k, .85); g3Chao(J, 'rachadura', 'almas', C.x, C.z, 6.4 * k, 2.0); g3Jato(J, 'alma', 'almas', C.x, y + .4, C.z, 13 * k, {r0:.2, r1:.8, fora:4.6, sobe:3, freio:1.2, tam:1.05, dur:1.0, gira:0}); g3Jato(J, 'fumaca', 'almas', C.x, y + .2, C.z, 16 * k, {r0:.5, r1:1.6, fora:4.2, sobe:1.2, freio:2, tam:1.7, dur:.95}); g3Jato(J, 'faisca', 'almas', C.x, y + .3, C.z, 34 * k, {r0:.1, r1:.6, fora:7.5, sobe:7, freio:1.4, grav:12, tam:.12, dur:.6, alonga:4, piso:y + .04});
    for (let i = 0; i < 6 * k; i++){ const a = i * 1.05 + .2; g3Risco(J, [C.x + Math.sin(a) * .5, y, C.z + Math.cos(a) * .4], [C.x + Math.sin(a) * 1.7, y + 2.6 + (i % 3) * .7, C.z + Math.cos(a) * 1.3], {idioma:'almas', larg:.75, dur:.5, varre:.10, atraso:i * .02, sobe:1.2, ponta:1}); }
    g3Camera(J, H, .8, C);
  },
  kallias(J, H, cheia){
    const [fx, fz] = g3Frente(H), k = cheia ? 1 : .66, y = H.y, C = {x:H.x + fx * 3, z:H.z + fz * 3};
    /* o sol sobe: dois crescentes de pé, e um terceiro que corre arena adentro */
    g3Arco(J, {idioma:'sol', x:H.x + fx * .6, y:y + 1.3, z:H.z + fz * .6, rot:H.rot, tombo:1.42, raio:3.7 * k, larg:2.2 * k, de:-1.25, ate:2.35, dur:.62, varre:.12, n:34, brilho:1.15}); g3Arco(J, {idioma:'sol', x:H.x + fx * .9, y:y + 1.2, z:H.z + fz * .9, rot:H.rot, tombo:1.85, raio:3.0 * k, larg:1.3 * k, de:-1.1, ate:2.1, dur:.5, varre:.12, atraso:.05, n:30});
    g3Arco(J, {idioma:'sol', x:H.x + fx * 1.4, y:y + 1.2, z:H.z + fz * 1.4, rot:H.rot, tombo:1.571, raio:2.1 * k, larg:1.5 * k, de:-.55, ate:2.0, dur:.62, varre:.04, atraso:.06, anda:13, n:24, brilho:1.1});
    const n = cheia ? 6 : 4; for (let i = 1; i <= n; i++){ const d = 1.1 + i * 1.35, x = H.x + fx * d, z = H.z + fz * d, yy = a3dChao(J, z); for (const s of [-.35, .3]) g3Risco(J, [x + fz * s, yy - .1, z - fx * s], [x + fz * s * 2.6 + fx * .5, yy + (2.5 - i * .14) * k * (s > 0 ? .75 : 1), z - fx * s * 2.6 + fz * .5], {idioma:'sol', larg:1.15 * k, dur:.52, varre:.10, atraso:.05 + i * .055, sobe:1.1, ponta:1, fecha:.4}); g3Jato(J, 'brasa', 'sol', x, yy + .2, z, 5, {r0:.1, r1:.5, fora:1.6, sobe:4, grav:3, tam:.18, dur:.8, atraso:.05 + i * .055}); }
    g3Chao(J, 'corte', 'sol', H.x + fx * 5 * k, H.z + fz * 5 * k, 5.4 * k, 1.9, {ang:H.rot + 1.571, prop:.13}); g3Chao(J, 'brasas', 'sol', C.x, C.z, 3.4 * k, 1.9); g3Ondear(J, 'sol', H.x, H.z, 8 * k, .7); g3Jato(J, 'faisca', 'sol', H.x + fx, y + .6, H.z + fz, 26 * k, {r0:.1, r1:.5, fora:6.5, sobe:7, freio:1.4, grav:11, tam:.12, dur:.6, alonga:3.6});
    g3Camera(J, H, .72, C, 1.6);
  },
  phaedra(J, H, cheia){
    const C = g3Centro(J, H, 8), y = H.y, n = cheia ? 11 : 5, R = cheia ? 5.6 : 3.6; for (let i = 0; i < n; i++){ const a = i * 1.13 + .3, h = y + .45 + (i % 4) * .42, d = (i % 3 - 1) * .9, dx = Math.sin(a), dz = Math.cos(a), v = (i % 2 ? 1 : -1) * (.25 + (i % 3) * .32); g3Risco(J, [C.x - dx * R + dz * d, h - v, C.z - dz * R - dx * d], [C.x + dx * R + dz * d, h + v, C.z + dz * R - dx * d], {idioma:'crepusculo', larg:.36 + (i % 3) * .12, dur:.50, varre:.045, atraso:i * .022, afia:.35, brilho:1.1, n:14}); if (i < 6) g3Chao(J, 'corte', 'crepusculo', C.x + dz * d, C.z - dx * d, R * .82, 1.5, {ang:a + 1.571, prop:.07, atraso:i * .03}); }
    a3dFantasma(J, H); g3Jato(J, 'fumaca', 'crepusculo', C.x, y + .4, C.z, 10, {r0:.4, r1:2.4, fora:1.4, tam:1.5, dur:.8}); g3Camera(J, H, .55, C);
    a3dDepois(J, .24, () => { g3Jato(J, 'estilhaco', 'crepusculo', C.x, y + 1.1, C.z, cheia ? 40 : 18, {r0:.4, r1:2.6, alto:1.2, fora:5, sobe:3.4, grav:12, tam:.24, dur:.8, alonga:1.6, gira:20, piso:y + .05}); g3Ondear(J, 'crepusculo', C.x, C.z, 6.5, .6); g3Camera(J, H, .5, C); });
  },
  theron(J, H, cheia){
    const y = H.y, A = cheia ? [[2.1, 6, 1.5], [3.9, 9, 1.9], [5.7, 11, 2.3]] : [[2.2, 6, 1.3], [3.8, 8, 1.6]]; A.forEach(([r, n, alt], j) => { n = Math.round(n * (J.leve ? .6 : 1)); for (let i = 0; i < n; i++){ const a = (i + j * .5) / n * 6.283, s = Math.sin(a), c = Math.cos(a), z = H.z + c * r, x = H.x + s * r; g3Solido(J, 'cristal', 'gelo', x, a3dChao(J, z) - .08, z, {eixo:g3n(s * .42, 1, c * .42), alt:alt * (.75 + Math.random() * .5), larg:.26 + Math.random() * .14, dur:1.25, ang:Math.random() * 6, atraso:j * .085 + Math.random() * .03}); } });
    if (!cheia) g3Chao(J, 'geada', 'gelo', H.x, H.z, 4.4, 1.6); g3Ondear(J, 'gelo', H.x, H.z, cheia ? 9 : 6, .7); g3Jato(J, 'estilhaco', 'gelo', H.x, y + .5, H.z, cheia ? 34 : 16, {r0:1.4, r1:4, fora:4.6, sobe:5.5, grav:13, tam:.24, dur:.85, alonga:1.7, gira:18, piso:y + .05}); g3Jato(J, 'fumaca', 'gelo', H.x, y + .3, H.z, cheia ? 18 : 8, {r0:1, r1:4, fora:2.6, sobe:.6, freio:1.6, tam:1.9, dur:1}); g3Camera(J, H, .6, H);
  },
  leandros(J, H, cheia){
    const n = cheia ? (J.leve ? 8 : 12) : 6, dist = cheia ? 4.6 : 3, y = H.y; for (let i = 0; i < n; i++){ const a = (i + .5) / n * 6.283 + H.rot, s = Math.sin(a), c = Math.cos(a); g3Solido(J, 'escudo', 'bronze', H.x + s * 1.3, y + .92, H.z + c * 1.3, {modo:'anda', eixo:[s, 0, c], alt:.86, larg:.86, dur:1.2, tempo:.55, dist}); g3Risco(J, [H.x + s * 2, y + 1.3, H.z + c * 2], [H.x + s * (dist + 3), y + 1.05, H.z + c * (dist + 3)], {idioma:'bronze', larg:.20, dur:.42, varre:.16, atraso:.12 + (i % 2) * .05, afia:.5}); }
    g3Chao(J, 'rachadura', 'bronze', H.x, H.z, cheia ? 6.6 : 4, 2.1); g3Ondear(J, 'bronze', H.x, H.z, cheia ? 9.5 : 6, .8); g3Ondear(J, 'bronze', H.x, H.z, cheia ? 6 : 4, .6, .12); g3Jato(J, 'fumaca', 'bronze', H.x, y + .1, H.z, cheia ? 24 : 12, {r0:.6, r1:1.4, fora:6.4, sobe:1.5, freio:2.2, tam:1.6, dur:1.05}); g3Jato(J, 'estilhaco', 'bronze', H.x, y + .1, H.z, cheia ? 26 : 12, {r0:.4, r1:1.4, fora:5.5, sobe:7, grav:16, tam:.24, dur:.95, alonga:1.2, gira:18, piso:y + .05}); g3Camera(J, H, .8, H);
  },
};

/* ---------- assinaturas dos golpes fortes e das habilidades ---------- */
/* chamada no instante do contato, acerte ou não: o que o golpe deixa no ar e no chão */
function g3Assina(J, H, combo){
  const G = g3(J); if (!G) return; const id = g3Nome(H), [fx, fz] = g3Frente(H), lider = H === J.h, k = lider ? 1 : .7, y = H.y, x = H.x + fx * 1.7, z = H.z + fz * 1.7;
  if (H.kit.tiro) return; if (combo < 2){
    if (H.k === 'leandros' && combo === 1){ g3P(G, 'aro', id, H.x + fx * 1.1, y + 1.05, H.z + fz * 1.1, {tam:2.1 * k, dur:.24}); for (const s of [-.5, 0, .5]) g3Risco(J, [H.x + fx, y + 1.05, H.z + fz], [H.x + Math.sin(H.rot + s) * 3.1, y + .95, H.z + Math.cos(H.rot + s) * 3.1], {idioma:id, larg:.42 * k, dur:.24, varre:.05}); g3Jato(J, 'fumaca', id, H.x + fx * 1.1, y + .3, H.z + fz * 1.1, 6 * k, {r0:.1, r1:.5, fora:2.4, sobe:.6, tam:1, dur:.6}); }
    if ((H.k === 'leandros' || H.k === 'poseidon') && combo === 0){ const L = H.k === 'poseidon' ? 3.9 : 3.6, dx = -fz * .42, dz = fx * .42; g3Risco(J, [H.x + fx * .2 + dx, y + 1.35, H.z + fz * .2 + dz], [H.x + fx * L, y + 1.12, H.z + fz * L], {idioma:id, larg:.80 * k, dur:.28, varre:.05, ponta:0, afia:.5, corre:1}); g3P(G, 'aro', id, H.x + fx * 1.5 + dx * .6, y + 1.25, H.z + fz * 1.5 + dz * .6, {tam:.95 * k, dur:.2}); if (H.k === 'poseidon') for (const s of [-.16, .16]) g3Risco(J, [H.x + fx * 1.1 + dx, y + 1.3, H.z + fz * 1.1 + dz], [H.x + Math.sin(H.rot + s) * L, y + 1.05, H.z + Math.cos(H.rot + s) * L], {idioma:id, larg:.20 * k, dur:.22, varre:.05}); }
    if (H.k === 'perseu' && combo === 1) g3Risco(J, [H.x + fx * .7, y + 1.15, H.z + fz * .7], [H.x + fx * 3, y + 1.12, H.z + fz * 3], {idioma:id, larg:.36 * k, dur:.22, varre:.05});
    return; }
  switch (H.k){
    case 'kallias': case 'perseu': g3Arco(J, {idioma:id, x:H.x + fx * .9, y:y + 1.15, z:H.z + fz * .9, rot:H.rot, tombo:1.571, raio:1.75 * k, larg:1.05 * k, de:-.7, ate:1.7, dur:.34, varre:.04, anda:9, n:20}); g3Chao(J, 'corte', id, H.x + fx * 2.7, H.z + fz * 2.7, 2.1 * k, 1.1, {ang:H.rot + 1.571, prop:.16}); g3Jato(J, id === 'sol' ? 'brasa' : 'faisca', id, x, y + .15, z, 14 * k, {r0:.1, r1:.5, fora:3, sobe:3.6, grav:6, tam:.15, dur:.6, alonga:id === 'sol' ? 1 : 3}); break;
    case 'phaedra': for (const s of [-1, 1]) g3Risco(J, [H.x + fx * .5 + fz * s * 1.6, y + 1.9, H.z + fz * .5 - fx * s * 1.6], [H.x + fx * 2.9 - fz * s * 1.6, y + .25, H.z + fz * 2.9 + fx * s * 1.6], {idioma:id, larg:.24 * k, dur:.30, varre:.04, atraso:s > 0 ? .03 : 0, afia:.4, n:14}); break;
    case 'hades': g3Chao(J, 'fenda', id, x, z, 1.9 * k, .95, {ang:H.rot + 1.571, prop:.6}); g3Jato(J, 'alma', id, x, y + .1, z, 4 * k, {r0:.2, r1:.8, fora:1.2, sobe:2.7, tam:.8, dur:.8, gira:0}); g3Jato(J, 'fumaca', id, x, y + .2, z, 7 * k, {r0:.2, r1:.7, fora:2.4, sobe:.8, tam:1.2, dur:.65}); break;
    case 'poseidon': g3Chao(J, 'espuma', id, x, z, 3.1 * k, 1.1); for (let i = 0; i < 7; i++){ const a = H.rot + (i - 3) * .36, x0 = H.x + Math.sin(a) * 1.5, z0 = H.z + Math.cos(a) * 1.5; g3Risco(J, [x0, y, z0], [x0 + Math.sin(a) * 1.5, y + (1.9 - Math.abs(i - 3) * .28) * k, z0 + Math.cos(a) * 1.5], {idioma:id, larg:.85 * k, dur:.46, varre:.08, atraso:Math.abs(i - 3) * .025, sobe:1, ponta:1, corre:1}); } g3Jato(J, 'gota', id, x, y + .1, z, 20 * k, {r0:.2, r1:.8, fora:3.4, sobe:6, grav:15, tam:.17, dur:.7, alonga:1.7, piso:y + .04}); break;
    default: if (H.cls === 'tanque'){ g3Chao(J, 'rachadura', id, x, z, 2.7 * k, 1.4); g3Ondear(J, id, x, z, 3.6 * k, .5); g3Cristais(J, id, H.x + fx * 2.3, H.z + fz * 2.3, lider ? 5 : 3, .75, {r:.75, gordo:.28, dur:.7, dx:fx * .25, dz:fz * .25}); g3Jato(J, 'fumaca', id, x, y + .1, z, 9 * k, {r0:.2, r1:.6, fora:3.4, sobe:1, freio:2, tam:1.2, dur:.75}); }
      else { g3Chao(J, G3_CHAO[id], id, x, z, 1.9 * k, 1); g3Jato(J, 'faisca', id, x, y + .2, z, 10 * k, {r0:.1, r1:.5, fora:4, sobe:4, grav:10, tam:.1, dur:.5, alonga:3}); }
  }
}
/* disparo: o que sai da mão ou da arma no instante em que o tiro nasce */
function g3Disparo(J, H, combo){
  const G = g3(J); if (!G) return; const id = g3Nome(H), [fx, fz] = g3Frente(H), k = H === J.h ? 1 : .7, p = H.k === 'zeus' && combo === 0 ? g3Ponta(H, 'maoE') : H.kit.tiro === 'flecha' || H.k === 'erebos' || H.k === 'nyxara' ? new THREE.Vector3(H.x + fx * .7, H.y + 1.35, H.z + fz * .7) : g3Ponta(H);
  H.saiDe = p; g3Solta(G, id, p, [fx * .8, .1, fz * .8], 6 * k, .7, .5, H.y + .04);
  if (id === 'raio') g3Raio(J, [p.x, p.y, p.z], [H.x + fx * 2.4, H.y + 1.25, H.z + fz * 2.4], {larg:.34 * k, dur:.16, ramos:2, n:8, caos:.16});
  else if (combo === 1) g3Arco(J, {idioma:id, x:H.x, y:H.y + 1.2, z:H.z, rot:H.rot, raio:1.9, larg:.7 * k, de:1.2, ate:-1.2, dur:.26, varre:.06, tombo:.12});
}
/* habilidade por idioma, no instante em que ela acerta */
function g3Habilidade(J, H, pts){
  const G = g3(J); if (!G) return false; const id = g3Nome(H), [fx, fz] = g3Frente(H), y = H.y, k = H === J.h ? 1 : .72;
  if (H.kit.tiro === 'raio' && pts){   /* corrente de alvo em alvo */
    for (let i = 1; i < pts.length; i++){ const a = pts[i - 1], b = pts[i];
      if (id === 'raio'){ g3Raio(J, [a.x, a.y, a.z], [b.x, b.y, b.z], {larg:.52 * k, dur:.34, ramos:3, n:12, caos:.11}); g3Chao(J, 'queimado', id, b.x, b.z, 1.2, .9); }
      else if (id === 'gelo'){ const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.min(6, Math.max(2, Math.round(d / 1.1))); for (let j = 1; j <= n; j++) g3Cristais(J, id, a.x + (b.x - a.x) * j / n, a.z + (b.z - a.z) * j / n, j === n ? 3 : 1, j === n ? 1.7 : .8, {atraso:(i - 1) * .06 + j * .02, dur:.85, r:.4}); g3Chao(J, 'geada', id, b.x, b.z, 1.6, 1.3); }
      else { g3Risco(J, [a.x, a.y, a.z], [b.x, b.y, b.z], {idioma:id, larg:.42 * k, dur:.38, varre:.08, atraso:(i - 1) * .04}); g3P(G, 'orbe', id, b.x, b.y, b.z, {tam:1.5 * k, dur:.34}); g3Chao(J, 'corte', id, b.x, b.z, 1.2, .9, {ang:i, prop:.2}); } }
    return true; }
  if (H.cls === 'guerreiro'){ for (let i = 0; i < 2; i++) g3Arco(J, {idioma:id, x:H.x, y:y + .75 + i * .5, z:H.z, rot:H.rot + i * 3.14, raio:3.1 - i * .35, larg:1.25 * k, de:-.3, ate:-5.6, dur:.46, varre:.16, tombo:i ? -.12 : .12, n:36}); g3Chao(J, G3_CHAO[id], id, H.x, H.z, 3.4 * k, 1.1); g3Jato(J, id === 'sol' ? 'brasa' : 'faisca', id, H.x, y + .5, H.z, 22 * k, {r0:1.6, r1:2.8, fora:2.4, roda:-6, sobe:2.2, tam:.15, dur:.65, alonga:id === 'sol' ? 1 : 3}); return true; }
  if (H.cls === 'tanque'){ g3Chao(J, 'rachadura', id, H.x + fx * .6, H.z + fz * .6, 4.6 * k, 1.6); g3Ondear(J, id, H.x, H.z, 5.4, .6); if (H.k === 'leandros'){ for (const s of [-.75, -.25, .25, .75]) g3Solido(J, 'escudo', id, H.x + Math.sin(H.rot + s) * 1.0, y + .92, H.z + Math.cos(H.rot + s) * 1.0, {modo:'anda', eixo:[Math.sin(H.rot + s), 0, Math.cos(H.rot + s)], alt:.86, larg:.86, dur:.95, tempo:.4, dist:2.1}); }
    else for (let i = 0; i < 7; i++){ const a = i * .9 + H.rot; g3Cristais(J, id, H.x + Math.sin(a) * 2.9, H.z + Math.cos(a) * 2.9, 2, 1.05, {gordo:.3, r:.4, dur:.85, dx:Math.sin(a) * .4, dz:Math.cos(a) * .4}); } g3Jato(J, 'fumaca', id, H.x, y + .1, H.z, 14 * k, {r0:.6, r1:1.4, fora:4.6, sobe:1, freio:2, tam:1.4, dur:.9}); return true; }
  return false;
}
/* cura: pétalas ou fagulhas de luz que sobem do chão de cada aliado */
function g3Cura(J, H, A, forte){ const G = g3(J); if (!G) return false; const id = g3Nome(H); g3Jato(J, id === 'natureza' ? 'folha' : 'brasa', id, A.x, A.y + .1, A.z, forte ? 16 : 9, {r0:.4, r1:.95, sobe:2.4, roda:1.6, tam:id === 'natureza' ? .22 : .15, dur:1.1, espalha:.25}); g3Arco(J, {idioma:id, x:A.x, y:A.y + .5, z:A.z, rot:A.rot, raio:.85, vert:.30, de:0, ate:6, sobe:1.7, dur:.75, varre:.35, forma:2, n:26, brilho:.7}); g3Chao(J, 'onda', id, A.x, A.z, 1.7, .6); return true; }
/* os sete golpes do céu dos magos: cada um no idioma de quem chama */
function g3Celeste(J, H, id, x, y, z, i){
  const cheia = !!H.espCheia, k = cheia ? 1 : .72, G = J.g3;
  if (id === 'raio'){ g3Coluna(J, x, z, (i === 6 ? 1.35 : .95) * k, i === 6 ? .42 : .30); if (cheia && (i === 0 || i === 3 || i === 6)) g3Camera(J, H, i === 6 ? .7 : .4, {x, z}); }
  else if (id === 'gelo'){ g3Solido(J, 'cristal', id, x, y + 2.5 * k, z, {modo:'cai', eixo:g3n(.10, -1, .05), alt:2.8 * k, larg:.36 * k, dur:.75, tempo:.11, dist:9, ang:i}); g3Risco(J, [x + .9, y + 8, z - .6], [x, y + 1.4, z], {idioma:id, larg:.42 * k, dur:.22, varre:.08, afia:.4, brilho:.7}); g3Cristais(J, id, x, z, 4, 2.1 * k, {r:.55, dur:1}); g3Jato(J, 'estilhaco', id, x, y + .4, z, 9 * k, {r0:.1, r1:.4, fora:3.6, sobe:5, grav:13, tam:.2, dur:.6, alonga:1.7, gira:18, piso:y + .03}); }
  else { g3P(G, 'orbe', id, x, y + 1, z, {tam:2.6 * k, dur:.42}); for (let j = 0; j < 3; j++){ const a = j * 2.1 + i; g3Risco(J, [x - Math.sin(a) * 1.8, y + .2 + j * .4, z - Math.cos(a) * 1.8], [x + Math.sin(a) * 1.8, y + 2 - j * .3, z + Math.cos(a) * 1.8], {idioma:id, larg:.3 * k, dur:.34, varre:.05, afia:.4}); } g3Chao(J, id === 'sombra' ? 'fenda' : 'onda', id, x, z, 1.9 * k, .9); g3Jato(J, 'fumaca', id, x, y + .4, z, 6 * k, {r0:.2, r1:.8, fora:1.6, sobe:1, tam:1.2, dur:.7}); }
}
G3_CLIMAX.zeus = (J, H, cheia) => { const p = g3Ponta(H); g3Raio(J, [p.x + .6, p.y + 9, p.z + 1], [p.x, p.y, p.z], {larg:cheia ? .9 : .5, dur:.34, ramos:4, n:14, caos:.07}); g3Ondear(J, 'raio', H.x, H.z, cheia ? 7 : 4, .6); if (cheia) g3Escurece(J, .60, .75); };
/* guerreiros e tanques sem espetáculo próprio */
G3_CLIMAX.comum = (J, H, cheia) => {
  const id = g3Nome(H), k = cheia ? 1 : .68, y = H.y; for (let i = 0; i < 3; i++) g3Arco(J, {idioma:id, x:H.x, y:y + .7 + i * .4, z:H.z, rot:H.rot + i * 2.1, raio:(3.4 + i * .7) * k, larg:1.6 * k, de:-1.7, ate:1.7, dur:.46, varre:.10, atraso:i * .05, tombo:(i - 1) * .3, cresce:.35});
  for (let i = 0; i < 8 * k; i++){ const a = i / (8 * k) * 6.283 + H.rot, r = 2.6 * k, x = H.x + Math.sin(a) * r, z = H.z + Math.cos(a) * r; g3Risco(J, [x, y, z], [x + Math.sin(a) * 1.4, y + 2.4 * k, z + Math.cos(a) * 1.4], {idioma:id, larg:.8 * k, dur:.5, varre:.1, atraso:.04 + (i % 2) * .05, sobe:1, ponta:1}); if (H.cls === 'tanque') g3Cristais(J, id, x + Math.sin(a), z + Math.cos(a), 1, 1.5 * k, {gordo:.3, dur:1, dx:Math.sin(a) * .4, dz:Math.cos(a) * .4}); }
  g3Chao(J, 'rachadura', id, H.x, H.z, 5.6 * k, 1.9); g3Ondear(J, id, H.x, H.z, 8.5 * k, .75); g3Jato(J, 'fumaca', id, H.x, y + .1, H.z, 14 * k, {r0:.5, r1:1.3, fora:5, sobe:1.2, freio:2, tam:1.5, dur:.95}); g3Jato(J, 'faisca', id, H.x, y + .4, H.z, 24 * k, {r0:.2, r1:.8, fora:6, sobe:6, grav:12, freio:1.2, tam:.11, dur:.6, alonga:3.6, piso:y + .04}); g3Camera(J, H, .7, H);
};
/* Poseidon: a frente da onda passa e fere na ordem em que alcança cada inimigo (mesmo alcance de 10 m e mesmo dano) */
function g3Diluvio(J, H){
  const G = g3(J), cheia = !!H.espCheia, [fx, fz] = g3Frente(H), atrasOnda = 4.4; if (!cheia) g3Onda(J, H, 8, 1.8, 10, .85, 3); g3Chao(J, 'espuma', 'agua', H.x + fx * 2, H.z + fz * 2, cheia ? 6.4 : 4, 2.1); g3Jato(J, 'gota', 'agua', H.x, H.y + .3, H.z, cheia ? 34 : 14, {r0:.4, r1:1.2, fora:5, sobe:6, grav:14, tam:.19, dur:.8, alonga:1.7, piso:H.y + .04});
  const alvos = a3dEmVolta(J, H.x, H.z, 10).map(e => ({e, f:(e.x - H.x) * fx + (e.z - H.z) * fz})).sort((a, b) => a.f - b.f); let n = 0;
  for (const {e, f} of alvos) a3dDepois(J, Math.max(0, Math.min(.58, (f + 1) * .055)), () => { if (!e.vivo) return; a3dFerir(J, e, 5.7, {de:H, stun:1.1, forte:true, empurra:2.6, postura:32, energia:0, dir:[fx, 0, fz]}); g3Acerta(J, H, e, [fx * .95, .3, fz * .95]); if (n++ < (cheia ? 5 : 2)) g3Tridente(J, e.x, e.z, cheia ? 1 : .7); });
  if (!alvos.length) a3dDepois(J, .3, () => g3Tridente(J, H.x + fx * 4, H.z + fz * 4, cheia ? 1 : .7));
  if (cheia){ a3dDepois(J, .34, () => { const C = g3Centro(J, H, 10, 5); g3Tridente(J, C.x + fx * .8, C.z + fz * .8, 1.75); g3Camera(J, H, .7, C, 1.6); }); }
  a3dDesfazerProjeteis(J, 10, null, H); a3dTremor(J, H === J.h ? .46 : .18); if (typeof som === 'function') som('agua', {vol:1.25});
}
function g3Tridente(J, x, z, k){
  const y = a3dChao(J, z), G = g3(J); if (!G) return; g3Solido(J, 'tridente', 'agua', x, y - .15, z, {modo:'surge', alt:3.5 * k, larg:3.5 * k, dur:1.05, ang:Math.random() * .8 - .4, eixo:g3n((Math.random() - .5) * .2, 1, .05)});
  for (let i = 0; i < 3; i++){ const a = i * 2.1; g3Risco(J, [x + Math.sin(a) * .3, y, z + Math.cos(a) * .3], [x + Math.sin(a) * .9 * k, y + 2.7 * k, z + Math.cos(a) * .9 * k], {idioma:'agua', larg:1.1 * k, dur:.55, varre:.10, atraso:i * .03, sobe:1.2, ponta:1, corre:1}); } g3Chao(J, 'espuma', 'agua', x, z, 1.9 * k, 1.3); g3Jato(J, 'gota', 'agua', x, y + .2, z, 12 * k, {r0:.1, r1:.5, fora:2.6, sobe:7, grav:15, tam:.18, dur:.8, alonga:1.7, piso:y + .04});
}
