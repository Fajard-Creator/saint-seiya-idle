/* =========================================================
   ESPECIAIS 3D (v1.50) — kits por herói e o espetáculo de cada deus.
   Três tempos: invocação (o líder ergue a arma enquanto a fala toca), clímax (o dano sai aqui) e resíduo no chão.
   O aliado entra direto no clímax, em versão curta, sem câmera nem escuridão. O dano, os raios e as recargas são os do
   kit da classe; mudam os tempos e as poses (coreografia.js), com o dano por segundo mantido (tabela abaixo).
   ========================================================= */

/* ---------- kits por herói (o que não está aqui vem da classe) ----------
   solta: enquanto o golpe ainda está sendo armado, a esquiva cancela. Assim a antecipação cresceu sem aumentar o tempo preso. */
/* o clímax cai no fim da fala do especial (as gravações duram de 1,5 a 2,4 s) */
const g3EspT = imp => ({imp, fim:imp + .50, pulo:imp - .24, cine:imp + .08, rastro:[imp - .18, imp + .28]});
const A3D_FALA_ESP = {kallias:1.55, phaedra:1.52, theron:1.52, leandros:1.62, hades:1.80, zeus:1.62, poseidon:1.70, aurelios:1.70, helion:1.62, erebos:1.80, nyxara:1.78, hercules:1.80, nikias:1.65, damon:1.55, lykos:1.52, myron:1.65, perseu:1.42};
const A3D_ESP_T = g3EspT(1.50);
/* tempo que o líder leva nos três golpes (emenda a 84% do 1º e do 2º; .30 s de antecipação lenta e paradas) */
const g3Tempo = L => .84 * (L[0].dur + L[1].dur) + L[2].dur + .30;
/* o dano por golpe acompanha a duração nova: o dano por segundo da classe não muda. O tempo preso antes do acerto também não:
   o que a antecipação ganhou (solta) aceita esquiva. */
function g3Kit(base, o = {}){
  const B = base === 'hades' ? A3D_KIT_HADES : base === 'poseidon' ? A3_TRIDENTE : A3D_KITS[base], L = B.golpes.map((g, i) => Object.assign({}, g, (o.golpes || [])[i]));
  const k = (g3Tempo(L) / g3Tempo(B.golpes) + (L[0].dur + L[1].dur + L[2].dur) / (B.golpes[0].dur + B.golpes[1].dur + B.golpes[2].dur)) / 2;
  L.forEach((g, i) => { g.mult = Math.round(B.golpes[i].mult * k * 1000) / 1000; g.solta = Math.max(0, Math.round((g.imp - B.golpes[i].imp) * 1000) / 1000); });
  return Object.assign({}, B, o, {golpes:L, hab:Object.assign({}, B.hab, o.hab), esp:Object.assign({}, B.esp, o.voz ? g3EspT(A3D_FALA_ESP[o.voz]) : A3D_ESP_T, {salto:0, curva:null}, o.esp)});
}
const A3D_KITS_HEROI = {};
/* Conferido em 30/12 (líder: soma dos golpes ÷ tempo da sequência; preso = parte do tempo em que a esquiva não sai):
   herói      duração antes → depois           dano/s      preso       herói      duração antes → depois           dano/s      preso
   hades      cinco golpes, conta à parte ↓                            aurelios   .36/.36/.55 → .52/.50/.84        +3,4%    37% → 27%
   kallias    .36/.36/.55 → .38/.40/.62        +0,9%    37% → 34%      helion     .36/.36/.55 → .42/.46/.64        +1,9%    37% → 32%
   phaedra    .30/.30/.44 → .29/.31/.46        +0,2%    35% → 35%      perseu     .36/.36/.55 → .33/.34/.62        −0,2%    37% → 36%
   leandros   .62/.56/.80 → .60/.58/.82         0,0%    48% → 47%      hercules   .62/.56/.80 → .64/.64/.88        +0,6%    48% → 45%
   theron     .50/.50/.60 → .50/.50/.62        +0,1%    33% → 33%      nikias     .62/.56/.80 → .52/.58/.80        −0,4%    48% → 47%
   zeus       .50/.50/.60 → .50/.50/.64        +0,1%    33% → 33%      erebos     .50/.50/.60 → .56/.54/.72        +0,9%    33% → 30%
   poseidon   igual                             0,0%    43% → 43%      nyxara     .50/.50/.60 → .44/.46/.62        −0,7%    33% → 35%
   hades, 5 golpes .36/.36/.44/.54/.74 (mult 1,08/1,18/1,44/1,60/2,32): sequência do líder 2,47 s, 3,09 por s (3 golpes: 2,98); aliado 3,12 (3,29); preso 31% (32%).
   curandeiras e arqueiros: dano/s ±0,1%, preso 36% e 52% (antes 37% e 53%). Aliados: entre −3,1% e +0,7%. */
const g3G = (dur, imp, o) => Object.assign({dur, imp}, o), g3R = (dur, imp, tau, fim = .72) => [Math.round(tau * imp / dur * 100) / 100, fim];
/* golpe de lâmina: o rastro acende em `tau` (fração da antecipação) */
const g3Lam = (dur, imp, tau, o) => g3G(dur, imp, Object.assign({rastro:g3R(dur, imp, tau), zune:Math.round(imp / dur * 82) / 100}, o));
function g3MontarKits(){
  const K = A3D_KITS_HEROI, SALTA = {salto:1.1, curva:'salta'};
  /* os sete com espetáculo próprio */
  /* Hades: cinco golpes (rápido, rápido, giro, salto, execução). mult de cada um e fração solta já calculados para o mesmo dano por segundo: ver a tabela */
  K.hades = Object.assign(g3Kit('hades', {voz:'hades', toque:1.30, golpes:[g3Lam(.44, .21, .62), g3Lam(.44, .20, .30), g3Lam(.66, .36, .80)], hab:{gira:0}, esp:{salto:1.5, curva:'paira'}}), {golpes:[
    g3Lam(.36, .16, .55, {mult:1.08, alc:2.6, ang:1.25, solta:.03, avanco:3.4}), g3Lam(.36, .15, .50, {mult:1.18, alc:2.6, ang:1.25, solta:.03, avanco:3}), g3Lam(.44, .21, .30, {mult:1.44, alc:2.8, ang:2.4, solta:.08, gira:1, avanco:3.4}),
    g3Lam(.54, .30, .72, {mult:1.60, alc:2.9, ang:1.4, solta:.16, salto:.85, avanco:4}), g3Lam(.74, .42, .84, {mult:2.32, alc:3.4, ang:2.4, forte:true, solta:.17, salto:.55, avanco:4})]});
  K.kallias = g3Kit('guerreiro', {voz:'kallias', toque:1.20, golpes:[g3Lam(.38, .18, .62), g3Lam(.40, .18, .60), g3Lam(.62, .34, .80, {salto:1.05})], hab:{nome:'Giro Solar', curto:'Giro'}, esp:{salto:1.15, curva:'sobe'}});
  K.phaedra = g3Kit('assassino', {voz:'phaedra', toque:.80, golpes:[g3Lam(.29, .12, .60), g3Lam(.31, .13, .40, {gira:-1}), g3Lam(.46, .21, .75, {salto:.12})]});
  K.leandros = g3Kit('tanque', {voz:'leandros', toque:1.65, rastroFino:true, golpes:[g3Lam(.60, .30, .70), g3Lam(.58, .28, .74, {rastro:null}), g3Lam(.82, .45, .80, {salto:.85})], hab:{nome:'Muralha de Micenas', curto:'Muralha'}, esp:Object.assign({curto:'Égide'}, SALTA)});
  K.theron = g3Kit('mago', {voz:'theron', golpes:[g3G(.50, .21), g3G(.50, .21), g3G(.62, .30, {avanco:0})], hab:{nome:'Trilha de Gelo', curto:'Gelo'}, esp:{curto:'Nevasca'}});
  K.zeus = g3Kit('mago', {voz:'zeus', golpes:[g3G(.50, .22), g3G(.50, .21), g3G(.64, .32)]});
  K.poseidon = g3Kit('poseidon', {voz:'poseidon', toque:1.85});
  /* luz: Aurélios pesa (pêndulo do montante), Hélion gira (glaive). metal: Perseu é rápido e mergulha, Nikias empurra, Damon é seco */
  K.aurelios = g3Kit('guerreiro', {voz:'aurelios', toque:1.45, golpes:[g3Lam(.52, .26, .66), g3Lam(.50, .25, .62), g3Lam(.84, .48, .82)], hab:{nome:'Círculo da Aurora', curto:'Aurora'}, esp:{salto:.7, curva:'paira', curto:'Juízo'}});
  K.helion = g3Kit('guerreiro', {voz:'helion', toque:1.55, golpes:[g3Lam(.42, .20, .28), g3Lam(.46, .22, .36, {gira:1}), g3Lam(.64, .36, .78, {salto:1.25})], hab:{nome:'Roda do Zênite', curto:'Zênite'}, esp:{salto:1.9, curva:'paira', curto:'Sol'}});
  K.perseu = g3Kit('guerreiro', {voz:'perseu', toque:1.15, golpes:[g3Lam(.33, .15, .62), g3Lam(.34, .15, .62), g3Lam(.62, .35, .78, {salto:1.7})], hab:{nome:'Passo Alado', curto:'Alado'}, esp:{salto:1.6, curva:'paira', curto:'Górgona'}});
  K.damon = g3Kit('guerreiro', {voz:'damon', toque:1.10, golpes:[g3Lam(.34, .15, .60), g3Lam(.40, .19, .62), g3Lam(.52, .26, .62)]});
  K.hercules = g3Kit('tanque', {voz:'hercules', toque:1.25, golpes:[g3Lam(.64, .33, .72), g3Lam(.64, .32, .36, {gira:-1}), g3Lam(.88, .49, .80, {salto:.95})], esp:Object.assign({curto:'Trabalhos'}, SALTA)});
  K.nikias = g3Kit('tanque', {voz:'nikias', toque:1.25, golpes:[g3Lam(.52, .26, .66), g3Lam(.58, .28, .62), g3Lam(.80, .43, .60, {rastro:null})], hab:{nome:'Parede de Ferro', curto:'Parede'}, esp:Object.assign({curto:'Bastião'}, SALTA)});
  K.lykos = g3Kit('assassino', {voz:'lykos', toque:.80, golpes:[g3Lam(.29, .12, .40, {gira:-1}), g3Lam(.29, .12, .60), g3Lam(.48, .22, .75, {salto:.3})], hab:{nome:'Bote da Nevasca', curto:'Bote'}});
  /* sombra: Érebo puxa e esmaga devagar, Nyxara corta com estilhaços e gira. fogo: Eudora semeia brasas */
  K.erebos = g3Kit('mago', {voz:'erebos', golpes:[g3G(.56, .25), g3G(.54, .24), g3G(.72, .37)], hab:{nome:'Poço do Abismo', curto:'Abismo'}, esp:{curto:'Vórtice'}});
  K.nyxara = g3Kit('mago', {voz:'nyxara', golpes:[g3G(.44, .19), g3G(.46, .20, {gira:1}), g3G(.62, .31)], hab:{nome:'Estilhaços da Noite', curto:'Noite'}, esp:{curto:'Eclipse'}});
  K.eudora = g3Kit('mago', {golpes:[g3G(.48, .20), g3G(.48, .20), g3G(.64, .31)], hab:{nome:'Trilha de Brasas', curto:'Brasas'}});
  /* cura: a invocação é mais curta, quem caiu não espera */
  const cura = Object.assign(g3EspT(.95), {pulo:.63}); K.panaceia = g3Kit('curandeiro', {golpes:[g3G(.50, .21), g3G(.50, .21), g3G(.62, .29)], esp:cura});
  K.chloris = g3Kit('curandeiro', {golpes:[g3G(.48, .20), g3G(.52, .22), g3G(.64, .30)], hab:{nome:'Jardim da Renovação', curto:'Jardim'}, esp:Object.assign({}, cura, {curto:'Lótus'})}); K.ianthe = g3Kit('curandeiro', {golpes:[g3G(.52, .22), g3G(.48, .20), g3G(.62, .29)], hab:{nome:'Fonte Viva', curto:'Fonte'}, esp:Object.assign({}, cura, {curto:'Águas'})});
  /* arco: Thalassa atira de pé e salta, Myron atira ajoelhado */
  K.thalassa = g3Kit('arqueiro', {golpes:[g3G(.50, .29), g3G(.50, .29), g3G(.66, .38, {salto:.95})]}); K.myron = g3Kit('arqueiro', {voz:'myron', golpes:[g3G(.54, .31), g3G(.46, .27), g3G(.64, .37, {salto:.7})], hab:{nome:'Chuva do Bosque', curto:'Bosque'}});
  /* o protagonista usa o kit da classe: só o especial ganha os três tempos novos */
  for (const c in A3D_KITS){ const s = A3D_KITS[c].esp; Object.assign(s, c === 'curandeiro' ? cura : A3D_ESP_T, c === 'guerreiro' ? {salto:1.15, curva:'sobe'} : c === 'tanque' ? SALTA : {salto:0, curva:null}); }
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
  const G = typeof g3 === 'function' && g3(J); if (!G) return; n = Math.max(1, Math.round(n * G.k)); for (let i = 0; i < n; i++){ const a = (o.giro0 || 0) + i / n * 6.283 + Math.random() * .6, r = (o.r0 || 0) + ((o.r1 ?? o.r0 ?? .5) - (o.r0 || 0)) * Math.sqrt(Math.random()), s = Math.sin(a), c = Math.cos(a), fo = (o.fora || 0) * (.6 + .8 * Math.random()), ro = o.roda || 0;
    g3P(G, tipo, id, x + s * r, y + (o.alto || 0) * Math.random(), z + c * r, {v:[s * fo + c * ro, (o.sobe || 0) * (.6 + .8 * Math.random()), c * fo - s * ro], tam:(o.tam || .2) * (.7 + .6 * Math.random()), dur:(o.dur || .6) * (.75 + .5 * Math.random()), grav:o.grav || 0, freio:o.freio || 0, ang:Math.random() * 6.28, giro:(Math.random() - .5) * (o.gira ?? 8), alonga:o.alonga || 1, piso:o.piso, atraso:(o.atraso || 0) + (o.espalha || 0) * Math.random()}); }
}
/* relâmpago que cai do céu: tronco grosso, ramos, clarão no ponto e o piso queimado */
function g3Coluna(J, x, z, forca = 1, dur = .3){
  const G = typeof g3 === 'function' && g3(J); if (!G) return false; const y = a3dChao(J, z), t = (Math.random() - .5) * 2.4; g3Raio(J, [x + t, y + 11, z + 1.2], [x, y + .05, z], {larg:1.45 * forca, dur, ramos:J.leve ? 2 : 4, n:15, caos:.07, brilho:1.2}); g3Risco(J, [x + t, y + 11, z + 1.2], [x, y, z], {idioma:'raio', larg:2.2 * forca, dur:.16, varre:0, brilho:.32, ponta:1}); g3Raio(J, [x + t * .4, y + 11, z + 1.2], [x, y + .05, z], {larg:.55 * forca, dur:dur * .8, ramos:1, n:13, caos:.10});
  g3Chao(J, 'queimado', 'raio', x, z, 1.9 * forca, 1.5); g3Jato(J, 'faisca', 'raio', x, y + .15, z, 14 * forca, {r0:.1, r1:.4, sobe:6.5, fora:5, tam:.10, dur:.4, grav:15, freio:1.2, alonga:5, piso:y + .03}); return true;
}
/* ramalhete de cristais (gelo, bronze ou pedra) que irrompe do chão */
function g3Cristais(J, id, x, z, n, alt, o = {}){
  if (typeof g3 !== 'function' || !g3(J)) return; const y = a3dChao(J, z) - .06; for (let i = 0; i < n; i++){ const a = i * 2.4 + (o.ang || 0), r = i ? (o.r || .34) * (.6 + Math.random() * .7) : 0, h = alt * (i ? .45 + Math.random() * .4 : 1), t = i ? .38 : .08; g3Solido(J, 'cristal', id, x + Math.sin(a) * r, y, z + Math.cos(a) * r, {eixo:g3n(Math.sin(a) * t + (o.dx || 0), 1, Math.cos(a) * t + (o.dz || 0)), alt:h, larg:h * (o.gordo || .17), dur:(o.dur || .9) * (.85 + Math.random() * .3), ang:Math.random() * 6, atraso:(o.atraso || 0) + i * .012}); }
}
function g3Ondear(J, id, x, z, raio, dur, atraso){ if (typeof g3Chao === 'function') g3Chao(J, 'onda', id, x, z, raio, dur, {atraso}); }
function g3Camera(J, H, forca, ponto, y = 1){ if (H !== J.h) return; if (J.cine3) cineImpacto(J, forca, (J.cineP || (J.cineP = new THREE.Vector3())).set(ponto.x, a3dChao(J, ponto.z) + y, ponto.z), a3CorElemento(H)); if (J.chute && !J.sutil) J.chute.set(0, -.34 * forca, .12 * forca); }

/* ---------- onda do Poseidon: parede de água que atravessa a arena ---------- */
function g3Onda(J, H, larg, alt, dist, dur, atras){
  const G = typeof g3 === 'function' && g3(J); if (!G) return; const T = THREE; let o = J.g3onda;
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
    g3Solido(J, 'espada', 'almas', C.x, y - .55, C.z, {modo:'cai', alt:5.9, larg:8.2, dur:1.55, atraso:imp - .20, tempo:.20, dist:10, ang:.18});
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
    const id = g3Nome(H);
    g3Escurece(J, .60, imp + .3); g3Jato(J, 'fumaca', id, H.x, H.y + .2, H.z, 22, {r0:.4, r1:2.2, sobe:.5, fora:.7, tam:1.5, dur:1.2, espalha:.8}); g3Jato(J, 'brasa', id, H.x, H.y + .2, H.z, 20, {r0:.5, r1:2.4, sobe:1.7, tam:.11, dur:1, espalha:1});
    for (let i = 0; i < 3; i++) a3dDepois(J, .25 + i * .3, () => { if (H.estado === 'esp') a3dFantasma(J, H); }); const C = g3Centro(J, H); for (let i = 0; i < 3; i++) g3Risco(J, [C.x - 5, H.y + .9 + i * .3, C.z + (i - 1) * 1.2], [C.x + 5, H.y + 1.1 + i * .25, C.z - (i - 1) * 1.4], {idioma:id, larg:.045, dur:.9, varre:.5, atraso:.45 + i * .16, afia:.3, brilho:.8});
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
/* a matéria de cada elemento quando o golpe chega ao chão: fogo arde, gelo ergue cristal, água jorra, raiz brota,
   pedra racha, metal risca, luz desce em feixe, sombra engole */
function g3Materia(J, id, x, z, k = 1){
  const G = typeof g3 === 'function' && g3(J); if (!G) return false; const y = a3dChao(J, z), m = g3Mat(id), lingua = (n, r, alt, larg, o) => { for (let i = 0; i < n; i++){ const a = i / n * 6.283 + Math.random() * .6; g3Risco(J, [x + Math.sin(a) * r * .25, y - .05, z + Math.cos(a) * r * .25], [x + Math.sin(a) * r, y + alt * (i % 2 ? .72 : 1), z + Math.cos(a) * r], Object.assign({idioma:id, larg, dur:.48, varre:.09, atraso:i * .018, sobe:1, ponta:1}, o)); } };
  if (m === 'fogo'){ lingua(5, .8 * k, 1.9 * k, .85 * k, {fecha:.4}); g3Chao(J, 'brasas', id, x, z, 1.7 * k, 1.3); g3Jato(J, 'brasa', id, x, y + .2, z, 12 * k, {r0:.1, r1:.6, fora:2.2, sobe:3.6, grav:2, tam:.16, dur:.8}); if (id === 'magma') g3Cristais(J, id, x, z, 3, .9 * k, {r:.7, gordo:.32, dur:.9}); }
  else if (m === 'gelo'){ g3Cristais(J, id, x, z, 5, 1.6 * k, {r:.55, dur:1}); g3Chao(J, 'geada', id, x, z, 1.8 * k, 1.3); g3Jato(J, 'estilhaco', id, x, y + .4, z, 10 * k, {r0:.1, r1:.4, fora:3.6, sobe:4.6, grav:13, tam:.2, dur:.6, alonga:1.7, gira:18, piso:y + .03}); }
  else if (m === 'agua'){ lingua(5, .9 * k, 2.0 * k, .85 * k, {corre:1}); g3Chao(J, 'espuma', id, x, z, 2.1 * k, 1.1); g3Jato(J, 'gota', id, x, y + .2, z, 16 * k, {r0:.1, r1:.5, fora:3.2, sobe:5.6, grav:15, tam:.17, dur:.7, alonga:1.7, piso:y + .04}); }
  else if (m === 'natureza'){ for (let i = 0; i < 6; i++){ const a = i * 1.047 + Math.random() * .4; g3Solido(J, 'cristal', id, x + Math.sin(a) * .35 * k, y - .08, z + Math.cos(a) * .35 * k, {eixo:g3n(Math.sin(a) * (i % 2 ? 1.1 : .5), 1, Math.cos(a) * (i % 2 ? 1.1 : .5)), alt:(1.1 + (i % 3) * .35) * k, larg:.075, dur:.95, atraso:i * .02}); } g3Chao(J, 'flor', id, x, z, 1.7 * k, 1.5); g3Jato(J, 'folha', id, x, y + .3, z, 13 * k, {r0:.1, r1:.5, fora:2.4, sobe:3.2, grav:3, freio:1.4, tam:.2, dur:1}); }
  else if (m === 'terra'){ g3Cristais(J, id, x, z, 5, 1.05 * k, {r:.75, gordo:.32, dur:.85}); g3Chao(J, 'rachadura', id, x, z, 2.4 * k, 1.5); g3Jato(J, 'fumaca', id, x, y + .1, z, 8 * k, {r0:.2, r1:.6, fora:3, sobe:.9, freio:2, tam:1.2, dur:.75}); }
  else if (m === 'metal'){ const n = id === 'prata' ? 4 : 5; for (let i = 0; i < n; i++){ const a = i / n * 6.283 + .4; if (id === 'prata') g3Risco(J, [x - Math.sin(a) * 1.3 * k, y + .3, z - Math.cos(a) * 1.3 * k], [x + Math.sin(a) * 1.3 * k, y + 1.7 * k, z + Math.cos(a) * 1.3 * k], {idioma:id, larg:.16, dur:.3, varre:.04, atraso:i * .02, afia:.4}); else g3Solido(J, 'cristal', id, x + Math.sin(a) * .5 * k, y - .06, z + Math.cos(a) * .5 * k, {eixo:g3n(Math.sin(a) * .55, 1, Math.cos(a) * .55), alt:1.25 * k, larg:.10, dur:.8, atraso:i * .012}); } g3Chao(J, 'rachadura', id, x, z, 1.8 * k, 1.2); g3Jato(J, 'faisca', id, x, y + .3, z, 18 * k, {r0:.1, r1:.4, fora:5, sobe:5, grav:12, freio:1.2, tam:.09, dur:.5, alonga:3.8, piso:y + .03}); }
  else if (m === 'sombra'){ g3Chao(J, 'fenda', id, x, z, 1.7 * k, 1.05, {prop:.9}); if (id === 'obsidiana') g3Cristais(J, id, x, z, 6, 1.5 * k, {r:.6, gordo:.13, dur:.9}); else { g3P(G, 'orbe', id, x, y + .9, z, {tam:2 * k, dur:.42}); g3Jato(J, 'fumaca', id, x, y + .3, z, 8 * k, {r0:1.2, r1:2, fora:-2.6, sobe:1, tam:1.1, dur:.6}); } g3Jato(J, 'brasa', id, x, y + .2, z, 10 * k, {r0:.2, r1:.9, fora:.6, sobe:3, grav:-1, tam:.13, dur:.7}); }
  else if (m === 'raio') g3Coluna(J, x, z, k);
  else if (id === 'aurora' || z < J.h.z - .6){   /* leque de penas de luz; perto da câmera nenhum feixe sobe */
    for (let i = 0; i < 7; i++){ const a = (i - 3) * .36, s = Math.sin(a), c = Math.cos(a), h = (2.3 - Math.abs(i - 3) * .22) * k * (z < J.h.z - .6 ? .5 : 1); g3Risco(J, [x + s * .25 * k, y + .05, z], [x + s * h, y + c * h, z + .1], {idioma:id, larg:.42 * k, dur:.52, varre:.10, atraso:Math.abs(i - 3) * .02, afia:.55, ponta:1, fecha:.35}); } g3Chao(J, k > .7 ? 'sol' : 'brasas', id, x, z, 1.5 * k, k > .7 ? 1.1 : .7); g3Jato(J, 'brasa', id, x, y + .1, z, 10 * k, {r0:.2, r1:.9, sobe:2.4, grav:-.5, tam:.13, dur:.9}); }
  else { g3Risco(J, [x, y + 7, z], [x, y, z], {idioma:id, larg:1.15 * k, dur:.42, varre:.06, fecha:.9, afia:.3, ponta:1}); g3Risco(J, [x, y + 7, z], [x, y, z], {idioma:id, larg:.34 * k, dur:.34, varre:.04, afia:.3, ponta:1, brilho:1.2}); g3Chao(J, k > .7 ? 'sol' : 'brasas', id, x, z, 1.7 * k, k > .7 ? 1.1 : .7); g3Jato(J, 'brasa', id, x, y + .1, z, 12 * k, {r0:.2, r1:.9, sobe:2.8, grav:-.5, tam:.13, dur:.9}); }
  return true;
}
const G3_CLIMAX = {
  hades(J, H, cheia){
    const C = cheia && H.espC || g3Centro(J, H), y = a3dChao(J, C.z), k = cheia ? 1 : .62; if (!cheia){ g3Chao(J, 'fenda', 'almas', C.x, C.z, 3.3, 1.3, {ang:.2, prop:.86}); g3Solido(J, 'espada', 'almas', C.x, y - .4, C.z, {modo:'cai', alt:4.2, larg:5.6, dur:.95, tempo:.10, dist:6, ang:.18});
      for (let i = 0; i < 4; i++){ const a = i * 1.57 + .5; g3Solido(J, 'mao', 'almas', C.x + Math.sin(a) * 1.7, y - .05, C.z + Math.cos(a) * 1.3, {modo:'surge', alt:1.35, larg:1.2, dur:.85, atraso:i * .04, ang:a + 3.14}); } }
    g3Ondear(J, 'almas', C.x, C.z, 9.5 * k, .85); g3Chao(J, 'rachadura', 'almas', C.x, C.z, 6.4 * k, 2.0); g3Jato(J, 'alma', 'almas', C.x, y + .4, C.z, 13 * k, {r0:.2, r1:.8, fora:4.6, sobe:3, freio:1.2, tam:1.05, dur:1.0, gira:0}); g3Jato(J, 'fumaca', 'almas', C.x, y + .2, C.z, 16 * k, {r0:.5, r1:1.6, fora:4.2, sobe:1.2, freio:2, tam:1.7, dur:.95}); g3Jato(J, 'faisca', 'almas', C.x, y + .3, C.z, 34 * k, {r0:.1, r1:.6, fora:7.5, sobe:7, freio:1.4, grav:12, tam:.12, dur:.6, alonga:4, piso:y + .04});
    for (let i = 0; i < 6 * k; i++){ const a = i * 1.05 + .2; g3Risco(J, [C.x + Math.sin(a) * .5, y, C.z + Math.cos(a) * .4], [C.x + Math.sin(a) * 1.7, y + 2.6 + (i % 3) * .7, C.z + Math.cos(a) * 1.3], {idioma:'almas', larg:.75, dur:.5, varre:.10, atraso:i * .02, sobe:1.2, ponta:1}); }
    g3Camera(J, H, .8, C);
  },
  kallias(J, H, cheia){
    const [fx, fz] = g3Frente(H), k = cheia ? 1 : .66, y = H.y, C = {x:H.x + fx * 3, z:H.z + fz * 3};
    /* o sol nasce atrás deles: meio disco de pé, de frente para a câmera, com os raios saindo do horizonte */
    const O = {x:H.x + fx * 5.2, z:H.z + fz * 5.2}, oy = a3dChao(J, O.z) - .2, rx = fz, rz = -fx; for (const [r, l, t] of cheia ? [[3.5, 1.5, 0], [2.2, 1.0, .06]] : [[2.3, 1.0, 0]]) g3Arco(J, {idioma:'sol', x:O.x, y:oy, z:O.z, rot:H.rot, raio:r, larg:l, de:-1.52, ate:1.52, prof:.05, inclina:20, dur:.80, varre:.14, atraso:t, cresce:.22, n:32, brilho:1});
    for (let i = 0; i < (cheia ? 9 : 5); i++){ const a = (i / ((cheia ? 9 : 5) - 1) - .5) * 2.7, s0 = Math.sin(a), c0 = Math.cos(a), q = cheia ? 1 : .65; g3Risco(J, [O.x + rx * s0 * 3.3 * q, oy + c0 * 3.3 * q, O.z + rz * s0 * 3.3 * q], [O.x + rx * s0 * (5.6 + i % 2) * q, oy + c0 * (5.2 + i % 2) * q, O.z + rz * s0 * (5.6 + i % 2) * q], {idioma:'sol', larg:.62 * q, dur:.55, varre:.12, atraso:.10 + Math.abs(i - 4) * .012, ponta:1, afia:.5, fecha:.5}); }
    g3Arco(J, {idioma:'sol', x:H.x + fx * .6, y:y + 1.3, z:H.z + fz * .6, rot:H.rot, tombo:.95, raio:3.7 * k, larg:2.0 * k, de:-1.25, ate:2.35, dur:.62, varre:.12, n:34, brilho:1.15}); g3Arco(J, {idioma:'sol', x:H.x + fx * .9, y:y + 1.2, z:H.z + fz * .9, rot:H.rot, tombo:2.15, raio:3.0 * k, larg:1.3 * k, de:-1.1, ate:2.1, dur:.5, varre:.12, atraso:.05, n:30});
    g3Arco(J, {idioma:'sol', x:H.x + fx * 1.4, y:y + 1.2, z:H.z + fz * 1.4, rot:H.rot, tombo:1.05, raio:2.1 * k, larg:1.5 * k, de:-.55, ate:2.0, dur:.62, varre:.04, atraso:.06, anda:13, n:24, brilho:1.1});
    const n = cheia ? 6 : 4; for (let i = 1; i <= n; i++){ const d = 1.1 + i * 1.35, x = H.x + fx * d, z = H.z + fz * d, yy = a3dChao(J, z); for (const s of [-.35, .3]) g3Risco(J, [x + fz * s, yy - .1, z - fx * s], [x + fz * s * 2.6 + fx * .5, yy + (2.5 - i * .14) * k * (s > 0 ? .75 : 1), z - fx * s * 2.6 + fz * .5], {idioma:'sol', larg:1.15 * k, dur:.52, varre:.10, atraso:.05 + i * .055, sobe:1.1, ponta:1, fecha:.4}); g3Jato(J, 'brasa', 'sol', x, yy + .2, z, 5, {r0:.1, r1:.5, fora:1.6, sobe:4, grav:3, tam:.18, dur:.8, atraso:.05 + i * .055}); }
    g3Chao(J, 'corte', 'sol', H.x + fx * 5 * k, H.z + fz * 5 * k, 5.4 * k, 1.9, {ang:H.rot + 1.571, prop:.13}); g3Chao(J, 'brasas', 'sol', C.x, C.z, 3.4 * k, 1.9); g3Ondear(J, 'sol', H.x, H.z, 8 * k, .7); g3Jato(J, 'faisca', 'sol', H.x + fx, y + .6, H.z + fz, 26 * k, {r0:.1, r1:.5, fora:6.5, sobe:7, freio:1.4, grav:11, tam:.12, dur:.6, alonga:3.6});
    g3Camera(J, H, .72, C, 1.6);
  },
  phaedra(J, H, cheia){
    const id = g3Nome(H);
    const C = g3Centro(J, H, 8), y = H.y, n = cheia ? 11 : 5, R = cheia ? 5.6 : 3.6; for (let i = 0; i < n; i++){ const a = i * 1.13 + .3, h = y + .45 + (i % 4) * .42, d = (i % 3 - 1) * .9, dx = Math.sin(a), dz = Math.cos(a), v = (i % 2 ? 1 : -1) * (.25 + (i % 3) * .32); g3Risco(J, [C.x - dx * R + dz * d, h - v, C.z - dz * R - dx * d], [C.x + dx * R + dz * d, h + v, C.z + dz * R - dx * d], {idioma:id, larg:.36 + (i % 3) * .12, dur:.50, varre:.045, atraso:i * .022, afia:.35, brilho:1.1, n:14}); if (i < 6) g3Chao(J, 'corte', id, C.x + dz * d, C.z - dx * d, R * .82, 1.5, {ang:a + 1.571, prop:.07, atraso:i * .03}); }
    a3dFantasma(J, H); g3Jato(J, 'fumaca', id, C.x, y + .4, C.z, 10, {r0:.4, r1:2.4, fora:1.4, tam:1.5, dur:.8}); g3Camera(J, H, .55, C);
    a3dDepois(J, .24, () => { g3Jato(J, 'estilhaco', id, C.x, y + 1.1, C.z, cheia ? 40 : 18, {r0:.4, r1:2.6, alto:1.2, fora:5, sobe:3.4, grav:12, tam:.24, dur:.8, alonga:1.6, gira:20, piso:y + .05}); g3Ondear(J, id, C.x, C.z, 6.5, .6); g3Camera(J, H, .5, C); });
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
  const G = typeof g3 === 'function' && g3(J); if (!G) return; const id = g3Nome(H), [fx, fz] = g3Frente(H), lider = H === J.h, k = lider ? 1 : .7, y = H.y, x = H.x + fx * 1.7, z = H.z + fz * 1.7;
  if (H.kit.tiro) return; if (combo < 2){
    if (H.k === 'leandros' && combo === 1) g3Escudada(J, H, id, k, fx, fz);
    if ((H.k === 'leandros' || H.k === 'poseidon') && combo === 0){ const L = H.k === 'poseidon' ? 3.9 : 3.6, dx = -fz * .42, dz = fx * .42; g3Risco(J, [H.x + fx * .2 + dx, y + 1.35, H.z + fz * .2 + dz], [H.x + fx * L, y + 1.12, H.z + fz * L], {idioma:id, larg:.80 * k, dur:.28, varre:.05, ponta:0, afia:.5, corre:1}); g3P(G, 'aro', id, H.x + fx * 1.5 + dx * .6, y + 1.25, H.z + fz * 1.5 + dz * .6, {tam:.95 * k, dur:.2}); if (H.k === 'poseidon') for (const s of [-.16, .16]) g3Risco(J, [H.x + fx * 1.1 + dx, y + 1.3, H.z + fz * 1.1 + dz], [H.x + Math.sin(H.rot + s) * L, y + 1.05, H.z + Math.cos(H.rot + s) * L], {idioma:id, larg:.20 * k, dur:.22, varre:.05}); }
    if ((H.k === 'perseu' || H.k === 'damon') && combo === (H.k === 'damon' ? 0 : 1)) g3Risco(J, [H.x + fx * .7, y + 1.15, H.z + fz * .7], [H.x + fx * 3, y + 1.12, H.z + fz * 3], {idioma:id, larg:.36 * k, dur:.22, varre:.05});
    if (H.k === 'nikias' && combo === 1 || H.k === 'hercules' && combo === 0) g3Jato(J, 'estilhaco', id, x, y + .1, z, 7 * k, {r0:.1, r1:.5, fora:2.4, sobe:4.4, grav:15, tam:.18, dur:.6, alonga:1.2, gira:16, piso:y + .03}), g3Chao(J, G3_CHAO[id], id, x, z, 1.4 * k, .8);
    if (H.k === 'helion' && combo === 1) for (let i = 0; i < 5; i++){ const a = H.rot + (i - 2) * .55; g3Risco(J, [H.x + Math.sin(a) * 1.1, y + .2, H.z + Math.cos(a) * 1.1], [H.x + Math.sin(a) * 4.2, y + .12, H.z + Math.cos(a) * 4.2], {idioma:id, larg:.40 * k, dur:.32, varre:.08, atraso:Math.abs(i - 2) * .02, afia:.5}); }   /* os raios correm pelo chão */
    if (H.k === 'hades' && H.combo === 2) g3Jato(J, 'alma', id, H.x, y + .2, H.z, 3 * k, {r0:.6, r1:1.4, fora:1.6, sobe:1.4, tam:.55, dur:.55, gira:0});   /* o giro solta almas em volta */
    if (H.k === 'hades' && H.combo === 3) g3Chao(J, 'corte', id, x + fx * .3, z + fz * .3, 2 * k, .9, {ang:H.rot + 1, prop:.16}), g3Jato(J, 'fumaca', id, x, y + .15, z, 4 * k, {r0:.2, r1:.5, fora:1.8, sobe:.6, tam:.9, dur:.5});   /* o salto rasga o chão */
    if (H.k === 'aurelios') g3Chao(J, 'corte', id, x + fx * .8, z + fz * .8, 1.8 * k, .8, {ang:H.rot + (combo ? 1.2 : -.3), prop:.16});
    return; }
  switch (H.k){
    case 'kallias': g3Arco(J, {idioma:id, x:H.x + fx * .9, y:y + 1.15, z:H.z + fz * .9, rot:H.rot, tombo:1.0, raio:1.75 * k, larg:1.05 * k, de:-.7, ate:1.7, dur:.34, varre:.04, anda:9, n:20}); g3Chao(J, 'corte', id, H.x + fx * 2.7, H.z + fz * 2.7, 2.1 * k, 1.1, {ang:H.rot + 1.571, prop:.16}); g3Jato(J, id === 'sol' ? 'brasa' : 'faisca', id, x, y + .15, z, 14 * k, {r0:.1, r1:.5, fora:3, sobe:3.6, grav:6, tam:.15, dur:.6, alonga:id === 'sol' ? 1 : 3}); break;
    case 'phaedra': for (const s of [-1, 1]) g3Risco(J, [H.x + fx * .5 + fz * s * 1.6, y + 1.9, H.z + fz * .5 - fx * s * 1.6], [H.x + fx * 2.9 - fz * s * 1.6, y + .25, H.z + fz * 2.9 + fx * s * 1.6], {idioma:id, larg:.24 * k, dur:.30, varre:.04, atraso:s > 0 ? .03 : 0, afia:.4, n:14}); break;
    case 'hades': g3Chao(J, 'fenda', id, x, z, 1.9 * k, .95, {ang:H.rot + 1.571, prop:.6}); g3Jato(J, 'alma', id, x, y + .1, z, 4 * k, {r0:.2, r1:.8, fora:1.2, sobe:2.7, tam:.8, dur:.8, gira:0}); g3Jato(J, 'fumaca', id, x, y + .2, z, 7 * k, {r0:.2, r1:.7, fora:2.4, sobe:.8, tam:1.2, dur:.65}); break;
    case 'poseidon': g3Chao(J, 'espuma', id, x, z, 3.1 * k, 1.1); for (let i = 0; i < 7; i++){ const a = H.rot + (i - 3) * .36, x0 = H.x + Math.sin(a) * 1.5, z0 = H.z + Math.cos(a) * 1.5; g3Risco(J, [x0, y, z0], [x0 + Math.sin(a) * 1.5, y + (1.9 - Math.abs(i - 3) * .28) * k, z0 + Math.cos(a) * 1.5], {idioma:id, larg:.85 * k, dur:.46, varre:.08, atraso:Math.abs(i - 3) * .025, sobe:1, ponta:1, corre:1}); } g3Jato(J, 'gota', id, x, y + .1, z, 20 * k, {r0:.2, r1:.8, fora:3.4, sobe:6, grav:15, tam:.17, dur:.7, alonga:1.7, piso:y + .04}); break;
    default: if (H.k === 'nikias') g3Escudada(J, H, id, k * 1.2, fx, fz); if (H.cls === 'tanque'){ for (let i = 0; i < 3; i++){ const d = 1.7 + i * 1.15; a3dDepois(J, i * .06, () => g3Materia(J, id, H.x + fx * d, H.z + fz * d, (.62 + i * .2) * k)); } g3Ondear(J, id, x, z, 3.8 * k, .5); }   /* o peso corre pelo chão */
      else if (H.cls === 'assassino') for (const s of [-1, 1]) g3Risco(J, [H.x + fx * .5 + fz * s * 1.6, y + 1.9, H.z + fz * .5 - fx * s * 1.6], [H.x + fx * 2.9 - fz * s * 1.6, y + .25, H.z + fz * 2.9 + fx * s * 1.6], {idioma:id, larg:.24 * k, dur:.30, varre:.04, atraso:s > 0 ? .03 : 0, afia:.4, n:14});
      else { g3Arco(J, {idioma:id, x:H.x + fx * .9, y:y + 1.15, z:H.z + fz * .9, rot:H.rot, tombo:H.k === 'aurelios' ? -.35 : 1.0, raio:1.8 * k, larg:1.0 * k, de:-1.2, ate:1.2, dur:.34, varre:.05, anda:9, n:20}); g3Materia(J, id, H.x + fx * 2.5, H.z + fz * 2.5, .9 * k); }
  }
}
/* encontrão de escudo: o ar se comprime na frente dele e sai em leque */
function g3Escudada(J, H, id, k, fx, fz){
  const G = typeof g3 === 'function' && g3(J), y = H.y; if (!G) return; g3P(G, 'aro', id, H.x + fx * 1.1, y + 1.05, H.z + fz * 1.1, {tam:2.3 * k, dur:.24}); for (const s of [-.6, -.3, 0, .3, .6]) g3Risco(J, [H.x + fx, y + 1.05 + Math.abs(s) * .5, H.z + fz], [H.x + Math.sin(H.rot + s) * 3.3, y + .95 + Math.abs(s), H.z + Math.cos(H.rot + s) * 3.3], {idioma:id, larg:.44 * k, dur:.26, varre:.05, atraso:Math.abs(s) * .04}); g3Jato(J, 'fumaca', id, H.x + fx * 1.1, y + .3, H.z + fz * 1.1, 8 * k, {r0:.1, r1:.5, fora:3, sobe:.8, tam:1.1, dur:.6});
}
/* disparo: o que sai da mão ou da arma no instante em que o tiro nasce */
function g3Disparo(J, H, combo){
  const G = typeof g3 === 'function' && g3(J); if (!G) return; const id = g3Nome(H), [fx, fz] = g3Frente(H), k = H === J.h ? 1 : .7, p = H.k === 'zeus' && combo === 0 ? g3Ponta(H, 'maoE') : H.kit.tiro === 'flecha' || H.k === 'erebos' || H.k === 'nyxara' ? new THREE.Vector3(H.x + fx * .7, H.y + 1.35, H.z + fz * .7) : g3Ponta(H);
  H.saiDe = p; g3Solta(G, id, p, [fx * .8, .1, fz * .8], 6 * k, .7, .5, H.y + .04);
  if (id === 'raio') g3Raio(J, [p.x, p.y, p.z], [H.x + fx * 2.4, H.y + 1.25, H.z + fz * 2.4], {larg:.34 * k, dur:.16, ramos:2, n:8, caos:.16});
  else if (combo === 1) g3Arco(J, {idioma:id, x:H.x, y:H.y + 1.2, z:H.z, rot:H.rot, raio:1.9, larg:.7 * k, de:1.2, ate:-1.2, dur:.26, varre:.06, tombo:.12});
}
/* habilidade por idioma, no instante em que ela acerta */
function g3Habilidade(J, H, pts){
  const G = typeof g3 === 'function' && g3(J); if (!G) return false; const id = g3Nome(H), [fx, fz] = g3Frente(H), y = H.y, k = H === J.h ? 1 : .72;
  if (H.kit.tiro === 'raio' && pts){   /* corrente de alvo em alvo */
    const mt = g3Mat(id);
    for (let i = 1; i < pts.length; i++){ const a = pts[i - 1], b = pts[i];
      if (id === 'raio'){ g3Raio(J, [a.x, a.y, a.z], [b.x, b.y, b.z], {larg:.52 * k, dur:.34, ramos:3, n:12, caos:.11}); g3Chao(J, 'queimado', id, b.x, b.z, 1.2, .9); }
      else if (id === 'gelo'){ const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.min(6, Math.max(2, Math.round(d / 1.1))); for (let j = 1; j <= n; j++) g3Cristais(J, id, a.x + (b.x - a.x) * j / n, a.z + (b.z - a.z) * j / n, j === n ? 3 : 1, j === n ? 1.7 : .8, {atraso:(i - 1) * .06 + j * .02, dur:.85, r:.4}); g3Chao(J, 'geada', id, b.x, b.z, 1.6, 1.3); }
      else { const n = id === 'obsidiana' ? 3 : 1; for (let j = 0; j < n; j++){ const o = (j - (n - 1) / 2) * .5; g3Risco(J, [a.x + o, a.y + o * .4, a.z], [b.x - o, b.y - o * .4, b.z], {idioma:id, larg:(n > 1 ? .20 : .46) * k, dur:.40, varre:.08, atraso:(i - 1) * .04 + j * .02, afia:.4}); }
        a3dDepois(J, .03 + (i - 1) * .05, () => g3Materia(J, id, b.x, b.z, .75 * k)); if (mt === 'sombra' && id !== 'obsidiana') g3Jato(J, 'fumaca', id, b.x, b.y, b.z, 6, {r0:1, r1:1.8, fora:-3, tam:1, dur:.5}); } }
    return true; }
  if (H.cls === 'guerreiro' && H.k !== 'kallias'){ const n = {perseu:3, aurelios:1}[H.k] || 2, L = {perseu:.6, aurelios:1.7}[H.k] || 1.1; for (let i = 0; i < n; i++) g3Arco(J, {idioma:id, x:H.x, y:y + .6 + i * .4, z:H.z, rot:H.rot + i * 2.1, raio:3.2 - i * .3, larg:L * k, de:-.3, ate:-5.6, dur:.48, varre:.17, atraso:i * .03, tombo:n > 2 ? (i - 1) * .35 : i ? -.12 : .10, n:36});
    const q = H.k === 'perseu' ? 0 : 5; for (let i = 0; i < q; i++){ const a = H.rot - i * 6.283 / q; a3dDepois(J, i * .035, () => g3Materia(J, id, H.x + Math.sin(a) * 2.7, H.z + Math.cos(a) * 2.7, .55 * k)); } if (H.k === 'perseu') g3Jato(J, 'fumaca', id, H.x, y + .2, H.z, 10, {r0:1, r1:2.6, roda:-7, sobe:1.4, tam:.9, dur:.55}); g3Ondear(J, id, H.x, H.z, 3.9, .45); return true; }
  if (H.cls === 'guerreiro'){ for (let i = 0; i < 2; i++) g3Arco(J, {idioma:id, x:H.x, y:y + .75 + i * .5, z:H.z, rot:H.rot + i * 3.14, raio:3.1 - i * .35, larg:1.25 * k, de:-.3, ate:-5.6, dur:.46, varre:.16, tombo:i ? -.12 : .12, n:36}); g3Chao(J, G3_CHAO[id], id, H.x, H.z, 3.4 * k, 1.1); g3Jato(J, id === 'sol' ? 'brasa' : 'faisca', id, H.x, y + .5, H.z, 22 * k, {r0:1.6, r1:2.8, fora:2.4, roda:-6, sobe:2.2, tam:.15, dur:.65, alonga:id === 'sol' ? 1 : 3}); return true; }
  if (H.cls === 'tanque'){ g3Chao(J, 'rachadura', id, H.x + fx * .6, H.z + fz * .6, 4.6 * k, 1.6); g3Ondear(J, id, H.x, H.z, 5.4, .6); if (H.k === 'leandros' || H.k === 'nikias'){ for (const s of [-.75, -.25, .25, .75]) g3Solido(J, 'escudo', id, H.x + Math.sin(H.rot + s) * 1.0, y + .92, H.z + Math.cos(H.rot + s) * 1.0, {modo:'anda', eixo:[Math.sin(H.rot + s), 0, Math.cos(H.rot + s)], alt:.80, larg:.80, dur:.72, tempo:.34, dist:2.1}); }
    else for (let i = 0; i < 7; i++){ const a = i * .9 + H.rot; g3Cristais(J, id, H.x + Math.sin(a) * 2.9, H.z + Math.cos(a) * 2.9, 2, 1.05, {gordo:.3, r:.4, dur:.85, dx:Math.sin(a) * .4, dz:Math.cos(a) * .4}); } g3Jato(J, 'fumaca', id, H.x, y + .1, H.z, 14 * k, {r0:.6, r1:1.4, fora:4.6, sobe:1, freio:2, tam:1.4, dur:.9}); return true; }
  return false;
}
/* cura: pétalas ou fagulhas de luz que sobem do chão de cada aliado */
function g3Cura(J, H, A, forte){
  const G = typeof g3 === 'function' && g3(J); if (!G) return false; const id = g3Nome(H), m = g3Mat(id), sobe = {natureza:'folha', agua:'gota', gelo:'floco'}[m] || 'brasa'; g3Jato(J, sobe, id, A.x, A.y + .1, A.z, forte ? 16 : 9, {r0:.4, r1:.95, sobe:2.4, roda:1.6, tam:sobe === 'folha' ? .22 : .15, dur:1.1, espalha:.25});
  const voltas = id === 'serpente' ? 2 : 1; for (let i = 0; i < voltas; i++) g3Arco(J, {idioma:id, x:A.x, y:A.y + .3, z:A.z, rot:A.rot + i * 3.14, raio:.80, vert:.26, de:0, ate:id === 'serpente' ? 9 : 6, sobe:1.8, dur:.8, varre:.40, forma:2, n:34, brilho:.8}); g3Chao(J, m === 'natureza' ? 'flor' : m === 'agua' ? 'espuma' : 'onda', id, A.x, A.z, m === 'natureza' ? 1.3 : 1.7, m === 'natureza' ? 1.3 : .7); return true;
}
/* os sete golpes do céu dos magos: cada um no idioma de quem chama */
function g3Celeste(J, H, id, x, y, z, i){
  if (typeof g3 !== 'function') return;   /* sem golpes3d.js, o chamador usa o raio antigo */
  const cheia = !!H.espCheia, k = cheia ? 1 : .72, G = J.g3;
  if (id === 'raio'){ g3Coluna(J, x, z, (i === 6 ? 1.35 : .95) * k, i === 6 ? .42 : .30); if (cheia && (i === 0 || i === 3 || i === 6)) g3Camera(J, H, i === 6 ? .7 : .4, {x, z}); }
  else if (id === 'gelo'){ g3Solido(J, 'cristal', id, x, y + 2.5 * k, z, {modo:'cai', eixo:g3n(.10, -1, .05), alt:2.8 * k, larg:.36 * k, dur:.75, tempo:.11, dist:9, ang:i}); g3Risco(J, [x + .9, y + 8, z - .6], [x, y + 1.4, z], {idioma:id, larg:.42 * k, dur:.22, varre:.08, afia:.4, brilho:.7}); g3Cristais(J, id, x, z, 4, 2.1 * k, {r:.55, dur:1}); g3Jato(J, 'estilhaco', id, x, y + .4, z, 9 * k, {r0:.1, r1:.4, fora:3.6, sobe:5, grav:13, tam:.2, dur:.6, alonga:1.7, gira:18, piso:y + .03}); }
  else if (id === 'abismo'){ g3P(G, 'orbe', id, x, y + 1.1, z, {tam:1.9 * k, dur:.4}); for (let j = 0; j < 2; j++) g3Arco(J, {idioma:id, x, y:y + .4 + j * .7, z, rot:i + j * 3, raio:2.3 * k, larg:.8 * k, de:0, ate:4.4, dur:.46, varre:.12, cresce:-.75, n:24}); g3Chao(J, 'fenda', id, x, z, 1.9 * k, .95, {prop:.92}); g3Jato(J, 'fumaca', id, x, y + .5, z, 8 * k, {r0:1.6, r1:2.6, fora:-4.4, sobe:.6, tam:1.2, dur:.5}); }
  else if (id === 'obsidiana'){ for (let j = 0; j < 3; j++) g3Solido(J, 'cristal', id, x + (j - 1) * .7, y + 1.7 * k, z + (j % 2) * .6, {modo:'cai', eixo:g3n((j - 1) * .25, -1, .1), alt:2 * k, larg:.26 * k, dur:.8, tempo:.10 + j * .03, dist:8, ang:j}); g3Risco(J, [x + 1, y + 7, z - .5], [x, y + .6, z], {idioma:id, larg:.24, dur:.24, varre:.07, afia:.4}); g3Chao(J, 'rachadura', id, x, z, 2 * k, 1.1); g3Jato(J, 'estilhaco', id, x, y + .4, z, 10 * k, {r0:.1, r1:.4, fora:4, sobe:4.4, grav:13, tam:.2, dur:.6, alonga:1.5, gira:20, piso:y + .03}); }
  else { g3Risco(J, [x + 1.6, y + 9, z - 1], [x, y + .1, z], {idioma:id, larg:.7 * k, dur:.30, varre:.07, afia:.4, ponta:1}); g3Materia(J, id, x, z, k); }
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
  if (typeof g3 !== 'function' || !g3(J)) return false;   /* sem golpes3d.js, a trindade usa o dilúvio antigo */
  const G = g3(J), cheia = !!H.espCheia, [fx, fz] = g3Frente(H), atrasOnda = 4.4; if (!cheia) g3Onda(J, H, 8, 1.8, 10, .85, 3); g3Chao(J, 'espuma', 'agua', H.x + fx * 2, H.z + fz * 2, cheia ? 6.4 : 4, 2.1); g3Jato(J, 'gota', 'agua', H.x, H.y + .3, H.z, cheia ? 34 : 14, {r0:.4, r1:1.2, fora:5, sobe:6, grav:14, tam:.19, dur:.8, alonga:1.7, piso:H.y + .04});
  const alvos = a3dEmVolta(J, H.x, H.z, 10).map(e => ({e, f:(e.x - H.x) * fx + (e.z - H.z) * fz})).sort((a, b) => a.f - b.f); let n = 0;
  for (const {e, f} of alvos) a3dDepois(J, Math.max(0, Math.min(.58, (f - 3.3) * .08)), () => {   /* no contato a crista já está a 3,3 m */ if (!e.vivo) return; a3dFerir(J, e, 5.7, {de:H, stun:1.1, forte:true, empurra:2.6, postura:32, energia:0, dir:[fx, 0, fz]}); if (typeof g3Acerta === 'function') g3Acerta(J, H, e, [fx * .95, .3, fz * .95]); if (n++ < (cheia ? 5 : 2)) g3Tridente(J, e.x, e.z, cheia ? 1 : .7); });
  if (!alvos.length) a3dDepois(J, .3, () => g3Tridente(J, H.x + fx * 4, H.z + fz * 4, cheia ? 1 : .7));
  if (cheia){ a3dDepois(J, .34, () => { const C = g3Centro(J, H, 10, 5); g3Tridente(J, C.x + fx * .8, C.z + fz * .8, 1.75); g3Camera(J, H, .7, C, 1.6); }); }
  a3dDesfazerProjeteis(J, 10, null, H); a3dTremor(J, H === J.h ? .46 : .18); if (typeof som === 'function') som('agua', {vol:1.25});
}
function g3Tridente(J, x, z, k){
  const y = a3dChao(J, z), G = typeof g3 === 'function' && g3(J); if (!G) return; g3Solido(J, 'tridente', 'agua', x, y - .15, z, {modo:'surge', alt:3.5 * k, larg:3.5 * k, dur:1.05, ang:Math.random() * .8 - .4, eixo:g3n((Math.random() - .5) * .2, 1, .05)});
  for (let i = 0; i < 3; i++){ const a = i * 2.1; g3Risco(J, [x + Math.sin(a) * .3, y, z + Math.cos(a) * .3], [x + Math.sin(a) * .9 * k, y + 2.7 * k, z + Math.cos(a) * .9 * k], {idioma:'agua', larg:1.1 * k, dur:.55, varre:.10, atraso:i * .03, sobe:1.2, ponta:1, corre:1}); } g3Chao(J, 'espuma', 'agua', x, z, 1.9 * k, 1.3); g3Jato(J, 'gota', 'agua', x, y + .2, z, 12 * k, {r0:.1, r1:.5, fora:2.6, sobe:7, grav:15, tam:.18, dur:.8, alonga:1.7, piso:y + .04});
}

/* Aurélios — Julgamento Dourado: sete espadas de luz caem em círculo, a maior no meio */
G3_CLIMAX.aurelios = (J, H, cheia) => {
  const C = g3Centro(J, H), id = 'aurora', y = a3dChao(J, C.z), n = cheia ? 6 : 3; g3Solido(J, 'espada', id, C.x, y - .4, C.z, {modo:'cai', alt:cheia ? 5.2 : 3.6, larg:cheia ? 7 : 4.8, dur:1.25, tempo:.09, dist:9, ang:.1}); for (let i = 0; i < n; i++){ const a = i / n * 6.283 + .5, x = C.x + Math.sin(a) * 2.9, z = C.z + Math.cos(a) * 2.2; g3Risco(J, [x, y + 8, z], [x, y + .1, z], {idioma:id, larg:.55, dur:.4, varre:.06, atraso:.08 + i * .055, afia:.3, ponta:1}); g3Chao(J, 'corte', id, x, z, 1.1, 1.3, {ang:a, prop:.2, atraso:.10 + i * .055}); if (i < 1) g3Solido(J, 'espada', id, x, y - .3, z, {modo:'cai', alt:2.8, larg:3.8, dur:1.1, tempo:.09, dist:7, ang:a, atraso:.06}); }
  g3Chao(J, 'sol', id, C.x, C.z, cheia ? 5 : 3.2, 2); g3Ondear(J, id, C.x, C.z, cheia ? 9 : 6, .8); g3Jato(J, 'brasa', id, C.x, y + .2, C.z, cheia ? 36 : 16, {r0:.4, r1:3.4, sobe:3.6, grav:-.6, tam:.14, dur:1.1}); g3Camera(J, H, .7, C, 1.5);
};
/* Hélion — o sol a pino: a coluna de meio-dia desce sobre ele e os raios correm pelo chão */
G3_CLIMAX.helion = (J, H, cheia) => {
  const id = 'luz', k = cheia ? 1 : .66, y = H.y, [fx, fz] = g3Frente(H), C = {x:H.x + fx * 2.2, z:H.z + fz * 2.2}; for (const [l, b, d] of [[3.4, .35, .7], [1.5, .8, .6], [.5, 1.2, .5]]) g3Risco(J, [C.x, y + 11, C.z], [C.x, y - .1, C.z], {idioma:id, larg:l * k, dur:d, varre:.07, afia:.22, ponta:1, brilho:b, fecha:.85});
  const n = cheia ? 10 : 6; for (let i = 0; i < n; i++){ const a = i / n * 6.283 + H.rot, s = Math.sin(a), c = Math.cos(a); g3Risco(J, [C.x + s * .8, y + .25, C.z + c * .8], [C.x + s * 7 * k, y + .15, C.z + c * 7 * k], {idioma:id, larg:.55 * k, dur:.5, varre:.16, atraso:.05 + (i % 2) * .05, afia:.5}); } g3Chao(J, 'sol', id, C.x, C.z, 6.2 * k, 2.1); g3Jato(J, 'brasa', id, C.x, y + .2, C.z, 34 * k, {r0:.6, r1:4, sobe:4, grav:-.5, tam:.15, dur:1.1}); g3Ondear(J, id, C.x, C.z, 8.5 * k, .75); g3Camera(J, H, .72, C, 1.5);
};
/* Perseu — Espelho da Górgona: o escudo polido sobe na frente dele e a luz prateada petrifica em leque */
G3_CLIMAX.perseu = (J, H, cheia) => {
  const id = 'prata', k = cheia ? 1 : .7, y = H.y, [fx, fz] = g3Frente(H); g3Solido(J, 'escudo', id, H.x + fx * 1.1, y + 1.15 * k + .1, H.z + fz * 1.1, {modo:'anda', eixo:[fx, .06, fz], alt:1.05 * k, larg:1.05 * k, dur:.8, tempo:.3, dist:.7});
  for (let i = 0; i < (cheia ? 9 : 5); i++){ const a = H.rot + (i / ((cheia ? 9 : 5) - 1) - .5) * 1.9; g3Risco(J, [H.x + fx * 1.9, y + 1.6 * k, H.z + fz * 1.9], [H.x + Math.sin(a) * 9 * k, y + .3, H.z + Math.cos(a) * 9 * k], {idioma:id, larg:.75 * k, dur:.6, varre:.12, atraso:.05 + Math.abs(i - 4) * .015, afia:.45, fecha:.4}); } for (const e of a3dEmVolta(J, H.x, H.z, 8).slice(0, 6)) g3Cristais(J, 'terra', e.x, e.z, 4, .9, {r:.7, gordo:.3, dur:1.2, atraso:.12});
  g3Chao(J, 'rachadura', id, H.x + fx * 3, H.z + fz * 3, 5.2 * k, 1.9); g3Ondear(J, id, H.x, H.z, 8 * k, .7); g3Jato(J, 'faisca', id, H.x + fx * 1.8, y + 1.5, H.z + fz * 1.8, 26 * k, {r0:.1, r1:.8, fora:6, sobe:4, grav:9, tam:.10, dur:.6, alonga:4}); g3Camera(J, H, .7, H, 1.5);
};
/* Hércules — Ira dos Doze Trabalhos: doze colunas de rocha em brasa, uma por trabalho */
G3_CLIMAX.hercules = (J, H, cheia) => {
  const id = 'magma', k = cheia ? 1 : .68, y = H.y, n = cheia ? 12 : 6; for (let i = 0; i < n; i++){ const a = i / n * 6.283 + H.rot, r = (i % 2 ? 3.1 : 4.9) * k, x = H.x + Math.sin(a) * r, z = H.z + Math.cos(a) * r; g3Solido(J, 'cristal', id, x, a3dChao(J, z) - .1, z, {eixo:g3n(Math.sin(a) * .3, 1, Math.cos(a) * .3), alt:(i % 2 ? 1.7 : 2.4) * k, larg:.62 * k, dur:1.35, ang:i, atraso:i * .022}); g3Risco(J, [x, y, z], [x + Math.sin(a) * .7, y + 2.7 * k, z + Math.cos(a) * .7], {idioma:id, larg:.95 * k, dur:.55, varre:.1, atraso:.05 + i * .022, sobe:1.1, ponta:1}); }
  g3Chao(J, 'rachadura', id, H.x, H.z, 7 * k, 2.2); g3Ondear(J, id, H.x, H.z, 9 * k, .8); g3Jato(J, 'fumaca', id, H.x, y + .1, H.z, 18 * k, {r0:.6, r1:1.4, fora:5.6, sobe:1.3, freio:2, tam:1.6, dur:1}); g3Jato(J, 'brasa', id, H.x, y + .4, H.z, 34 * k, {r0:.4, r1:1.6, fora:4.6, sobe:6, grav:7, tam:.18, dur:.95}); g3Camera(J, H, .85, H);
};
/* Nikias — Bastião de Ferro: quatro escudos-torre fecham o quadrado e as pontas brotam por fora */
G3_CLIMAX.nikias = (J, H, cheia) => {
  const id = 'metal', k = cheia ? 1 : .72, y = H.y; for (let i = 0; i < 3; i++){ const a = H.rot + (i - 1) * 1.25, s = Math.sin(a), c = Math.cos(a); g3Solido(J, 'escudo', id, H.x + s * .8, y + 1.2 * k, H.z + c * .8, {modo:'anda', eixo:[s, 0, c], alt:1.2 * k, larg:1.2 * k, dur:1.2, tempo:.22, dist:2}); }
  const n = cheia ? 18 : 9; for (let i = 0; i < n; i++){ const a = i / n * 6.283, r = (i % 2 ? 4.1 : 5.3) * k, x = H.x + Math.sin(a) * r, z = H.z + Math.cos(a) * r; g3Solido(J, 'cristal', id, x, a3dChao(J, z) - .06, z, {eixo:g3n(Math.sin(a) * .7, 1, Math.cos(a) * .7), alt:1.7 * k, larg:.13, dur:1.2, atraso:.10 + (i % 2) * .07}); } g3Chao(J, 'rachadura', id, H.x, H.z, 6 * k, 2); g3Ondear(J, id, H.x, H.z, 8.5 * k, .7); g3Jato(J, 'faisca', id, H.x, y + .5, H.z, 34 * k, {r0:1.4, r1:2.4, fora:6, sobe:5, grav:13, freio:1.2, tam:.10, dur:.6, alonga:4, piso:y + .04}); g3Camera(J, H, .8, H);
};
/* Érebo — Vórtice do Abismo: um poço sem luz puxa a arena para dentro */
G3_CLIMAX.erebos = (J, H, cheia) => { const C = g3Centro(J, H, 12), id = 'abismo', y = a3dChao(J, C.z), k = cheia ? 1 : .62; g3Chao(J, 'fenda', id, C.x, C.z, 5 * k, 1.9, {prop:.92}); g3P(g3(J), 'orbe', id, C.x, y + 2.3, C.z, {tam:3.6 * k, dur:1.2}); for (let i = 0; i < 5; i++) g3Arco(J, {idioma:id, x:C.x, y:y + .35 + i * .5, z:C.z, rot:i * 1.3, raio:(5.4 - i * .5) * k, larg:1.1 * k, de:0, ate:5, dur:.95, varre:.3, atraso:i * .05, cresce:-.8, n:34}); g3Jato(J, 'fumaca', id, C.x, y + .4, C.z, 20 * k, {r0:3.6, r1:5.6, fora:-5, roda:3, sobe:.8, tam:1.7, dur:.95}); if (cheia) g3Escurece(J, .56, .9); g3Camera(J, H, .6, C); };
/* Nyxara — Eclipse de Obsidiana: o disco negro cobre a luz e a chuva de lascas cai dele */
G3_CLIMAX.nyxara = (J, H, cheia) => { const C = g3Centro(J, H, 12), id = 'obsidiana', y = a3dChao(J, C.z), k = cheia ? 1 : .62; g3P(g3(J), 'orbe', id, C.x, y + 4.4 * k, C.z + 1, {tam:4.6 * k, dur:1.25}); g3Arco(J, {idioma:id, x:C.x, y:y + 4.4 * k, z:C.z + .9, rot:H.rot, raio:2.5 * k, larg:.5 * k, de:-3.1, ate:3.1, prof:.05, inclina:20, dur:1.1, varre:.35, n:40}); for (let i = 0; i < 8 * k; i++){ const a = i * 2.4, r = 1 + i * .5, x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r; g3Solido(J, 'cristal', id, x, y + 1.9, z, {modo:'cai', eixo:g3n(.12, -1, .1), alt:2.1, larg:.24, dur:1, tempo:.12, dist:6, atraso:i * .05, ang:i}); } g3Chao(J, 'rachadura', id, C.x, C.z, 5 * k, 1.8); if (cheia) g3Escurece(J, .62, .9); g3Camera(J, H, .6, C); };
/* curandeiras: Chloris abre o lótus, Panaceia solta as duas serpentes do cajado, Ianthe faz a fonte jorrar */
function g3CuraCheia(J, H){
  const G = typeof g3 === 'function' && g3(J); if (!G) return false; const id = g3Nome(H), m = g3Mat(id), k = H.espCheia ? 1 : .68, y = H.y;
  if (m === 'natureza'){ g3Chao(J, 'flor', id, H.x, H.z, 6.6 * k, 2.6); for (let i = 0; i < 14; i++){ const f = i < 6, n = f ? 6 : 8, a = (f ? i : i - 6) / n * 6.283 + (f ? .3 : 0), s = Math.sin(a), c = Math.cos(a), r0 = f ? .8 : 1.5, r1 = (f ? 1.9 : 3.6) * k; g3Risco(J, [H.x + s * r0, y, H.z + c * r0], [H.x + s * r1, y + (f ? 2.4 : 1.7) * k, H.z + c * r1], {idioma:id, larg:1.25 * k, dur:1.15, varre:.28, atraso:(f ? .12 : 0) + i * .01, afia:.6, fecha:.25, brilho:.8}); } g3Jato(J, 'folha', id, H.x, y + .4, H.z, 44 * k, {r0:.6, r1:4.5, sobe:2.6, roda:2.6, grav:.6, tam:.24, dur:1.5, espalha:.3}); }
  else if (m === 'agua'){ g3Chao(J, 'espuma', id, H.x, H.z, 6 * k, 2.2); for (let i = 0; i < 7; i++){ const a = i / 7 * 6.283; g3Risco(J, [H.x + Math.sin(a) * .5, y, H.z + Math.cos(a) * .5], [H.x + Math.sin(a) * 2.2 * k, y + 3.2 * k, H.z + Math.cos(a) * 2.2 * k], {idioma:id, larg:1.1 * k, dur:.9, varre:.2, atraso:i * .02, sobe:.6, corre:1, ponta:1}); } g3Jato(J, 'gota', id, H.x, y + 2.2, H.z, 44 * k, {r0:.2, r1:1, fora:3.4, sobe:4, grav:9, tam:.17, dur:1.1, alonga:1.6, piso:y + .04}); }
  else { for (let i = 0; i < 2; i++) g3Arco(J, {idioma:id, x:H.x, y:y + .2, z:H.z, rot:H.rot + i * 3.14, raio:1.5 * k, vert:.42, de:0, ate:12, sobe:3.6 * k, dur:1.25, varre:.6, forma:2, n:60, brilho:1}); g3Chao(J, 'sol', id, H.x, H.z, 5.6 * k, 2.2); g3Risco(J, [H.x, y + 9, H.z], [H.x, y, H.z], {idioma:id, larg:2.2 * k, dur:.7, varre:.1, afia:.25, ponta:1, brilho:.5}); g3Jato(J, 'brasa', id, H.x, y + .2, H.z, 40 * k, {r0:.5, r1:4.5, sobe:3, grav:-.4, tam:.15, dur:1.4, espalha:.3}); }
  g3Ondear(J, id, H.x, H.z, 10 * k, 1); g3Camera(J, H, .45, H, 1.4); return true;
}
/* arqueiros: a flecha abre a arena; paredes da matéria dela sobem dos dois lados do caminho */
function g3FlechaCheia(J, H){
  const G = typeof g3 === 'function' && g3(J); if (!G) return false; const id = g3Nome(H), [fx, fz] = g3Frente(H), k = H.espCheia ? 1 : .65, n = H.espCheia ? 6 : 3; g3Materia(J, id, H.x, H.z, 1.1 * k); g3Arco(J, {idioma:id, x:H.x + fx * 1.2, y:H.y + 1.3, z:H.z + fz * 1.2, rot:H.rot, raio:1.5 * k, larg:.5, de:-3.1, ate:3.1, prof:.05, inclina:20, dur:.45, varre:.1, cresce:.9, n:32});
  for (let i = 1; i <= n; i++) a3dDepois(J, i * .075, () => { for (const s of [-1, 1]){ const d = i * 2.1, x = H.x + fx * d + fz * s * 1.5, z = H.z + fz * d - fx * s * 1.5, y = a3dChao(J, z); g3Risco(J, [x, y, z], [x + fz * s * .9 + fx * .6, y + (2.6 - i * .15) * k, z - fx * s * .9 + fz * .6], {idioma:id, larg:1.25 * k, dur:.6, varre:.1, sobe:.9, ponta:1, corre:1}); if (i % 2) g3Chao(J, G3_CHAO[id], id, x, z, 1.5 * k, 1.4); g3Jato(J, {agua:'gota', natureza:'folha', gelo:'floco'}[g3Mat(id)] || 'brasa', id, x, y + .2, z, 5, {r0:.1, r1:.5, fora:1.6, sobe:4.4, grav:8, tam:.17, dur:.7}); } }); g3Camera(J, H, .5, {x:H.x + fx * 4, z:H.z + fz * 4}, 1.3); return true;
}
