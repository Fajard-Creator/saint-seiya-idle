/* =========================================================
   GOLPES 3D (v1.50) — o que se vê quando alguém bate na Ascensão.
   Cada herói tem um IDIOMA (sol, crepúsculo, gelo, bronze, almas, raio, água…): cor, fundo escuro, miolo e o que se solta
   no contato. Tudo sai de quatro lotes de memória fixa, nenhum material novo por golpe:
   · fitas      o rastro da lâmina no espaço, arcos, estocadas, relâmpagos (1 chamada de desenho)
   · partículas faísca, brasa, estilhaço, gota, poeira, alma, marca do corte (1 chamada)
   · chão       onda, rachadura, geada, queimado, espuma, fenda, sol, corte (1 chamada)
   · sólidos    cristal, mão, espada gigante, tridente, escudo (1 chamada cada, só enquanto aparecem)
   Mistura pré-multiplicada: o mesmo lote escurece o fundo (alfa) e acende (cor acima de 1, para o brilho do render HDR).
   Com efeitos reduzidos (J.sutil) nada disso existe e a versão discreta de sempre continua valendo.
   ========================================================= */
const G3_IDIOMAS = {
  /* cor, miolo e fundo em luz linear; opac = quanto cobre o que está atrás; ganho = brilho HDR; r = [escala do ruído, chama, metal, corpo aceso, espuma] */
  sol:       {cor:[1, .17, .012], miolo:[1, .55, .13], fundo:[.16, .014, .002], opac:.72, ganho:2.5, r:[2.2, .60, 0, .46, 0]},
  crepusculo:{cor:[.42, .09, 1],  miolo:[.86, .55, 1], fundo:[.022, .003, .07], opac:.88, ganho:2.4, r:[3.2, .22, .3, .26, 0]},
  gelo:      {cor:[.20, .62, 1],  miolo:[.80, .96, 1], fundo:[.045, .20, .36],  opac:.62, ganho:1.7, r:[4.2, .10, .2, .55, .35]},
  bronze:    {cor:[1, .33, .055], miolo:[1, .72, .36], fundo:[.17, .095, .042], opac:.82, ganho:1.7, r:[2.2, .28, 1, .34, 0]},
  almas:     {cor:[1, .035, .05], miolo:[1, .24, .13], fundo:[.006, .002, .010], opac:.97, ganho:2.5, r:[1.9, .75, .2, .09, 0]},
  raio:      {cor:[.22, .42, 1],  miolo:[.84, .93, 1], fundo:[.010, .025, .10], opac:.50, ganho:3.4, r:[4.0, .12, 0, .30, 0]},
  agua:      {cor:[.012, .23, .42], miolo:[.80, .97, 1], fundo:[.003, .045, .085], opac:.93, ganho:1.15, r:[2.0, .45, .1, .80, 1]},
  fogo:      {cor:[1, .12, .012], miolo:[1, .46, .10], fundo:[.13, .009, .002], opac:.74, ganho:2.5, r:[2.2, .65, 0, .44, 0]},
  terra:     {cor:[1, .30, .06],  miolo:[1, .68, .34], fundo:[.13, .082, .046], opac:.86, ganho:1.6, r:[2.2, .32, .3, .30, 0]},
  metal:     {cor:[.55, .70, .95], miolo:[1, .95, .86], fundo:[.08, .10, .14],  opac:.66, ganho:1.8, r:[3.4, .10, 1, .36, 0]},
  sombra:    {cor:[.36, .07, .95], miolo:[.76, .48, 1], fundo:[.010, .002, .03], opac:.96, ganho:2.4, r:[2.0, .60, .2, .10, 0]},
  natureza:  {cor:[.13, .42, .045], miolo:[.80, .92, .38], fundo:[.012, .060, .012], opac:.80, ganho:1.45, r:[2.4, .34, 0, .40, 0]},
  luz:       {cor:[1, .37, .045], miolo:[1, .80, .42], fundo:[.20, .085, .012], opac:.56, ganho:2.2, r:[2.4, .28, .4, .42, 0]},
  /* segundos idiomas: dois heróis do mesmo elemento não usam a mesma tinta */
  aurora:    {cor:[1, .30, .16],  miolo:[1, .82, .66], fundo:[.20, .055, .06],  opac:.50, ganho:2.1, r:[4.6, .08, .5, .38, 0]},
  serpente:  {cor:[.70, .52, .07], miolo:[1, .92, .58], fundo:[.045, .070, .012], opac:.62, ganho:1.55, r:[1.6, .34, 0, .44, 0]},
  magma:     {cor:[1, .10, .006], miolo:[1, .38, .06], fundo:[.045, .022, .014], opac:.96, ganho:2.8, r:[1.5, .75, .1, .14, 0]},
  prata:     {cor:[.42, .80, .86], miolo:[.95, 1, 1],  fundo:[.05, .10, .12],   opac:.50, ganho:2.1, r:[6.0, .06, 1, .30, .25]},
  abismo:    {cor:[.07, .13, 1],  miolo:[.42, .62, 1], fundo:[.001, .001, .012], opac:.98, ganho:2.8, r:[1.2, .80, .2, .07, 0]},
  obsidiana: {cor:[1, .07, .42],  miolo:[1, .66, .62], fundo:[.007, .003, .010], opac:.97, ganho:2.3, r:[4.6, .06, .9, .12, 0]},
  mare:      {cor:[.008, .30, .33], miolo:[.74, 1, .95], fundo:[.002, .060, .070], opac:.88, ganho:1.2, r:[3.2, .30, .1, .75, .7]},
};
const G3_NOMES = Object.keys(G3_IDIOMAS), G3_LIVRES = 6;
/* a matéria de cada idioma: o que ela deixa no lugar do golpe */
const G3_MAT = {sol:'fogo', magma:'fogo', mare:'agua', bronze:'terra', prata:'metal', almas:'sombra', crepusculo:'sombra', abismo:'sombra', obsidiana:'sombra', aurora:'luz', serpente:'luz'};
const g3Mat = id => G3_MAT[id] || id;
const G3_HEROI = {kallias:'sol', phaedra:'crepusculo', theron:'gelo', leandros:'bronze', hades:'almas', zeus:'raio', poseidon:'agua', erebos:'abismo', nyxara:'obsidiana', aurelios:'aurora', helion:'luz', hercules:'magma', perseu:'prata', thalassa:'mare', panaceia:'serpente'};
/* tipos de partícula e de marca no chão */
const G3P = {faisca:0, brasa:1, estilhaco:2, gota:3, fumaca:4, alma:5, corte:6, floco:7, folha:8, orbe:9, aro:10};
const G3C = {onda:0, rachadura:1, geada:2, queimado:3, espuma:4, fenda:5, sol:6, corte:7, brasas:8, flor:9};
/* o que se solta do corpo atingido: [tipo, peso, tamanho, velocidade, duração, gravidade, freio, alongamento] */
const G3_SOLTA = {
  sol:[['faisca', 5, .10, 8, .34, 9, 2, 3.4], ['brasa', 5, .15, 3.4, .75, -1.2, 2.4, 1], ['fumaca', 1, .75, 1.1, .55, -.6, 2, 1]],
  crepusculo:[['faisca', 5, .085, 9, .28, 3, 2.4, 4.6], ['estilhaco', 4, .17, 5.5, .5, 9, 1.4, 1.5], ['fumaca', 1, .8, .9, .5, -.3, 2, 1]],
  gelo:[['estilhaco', 7, .21, 6, .62, 13, 1, 1.7], ['floco', 4, .15, 2.6, .8, 1.4, 2.6, 1], ['fumaca', 2, .8, 1, .55, -.2, 2, 1]],
  bronze:[['faisca', 5, .095, 7.5, .36, 12, 1.4, 3], ['estilhaco', 3, .14, 5, .6, 15, .8, 1.2], ['fumaca', 4, .85, 1.7, .7, -.35, 2.6, 1]],
  almas:[['brasa', 5, .14, 3.2, .8, -1.5, 2.2, 1], ['faisca', 3, .09, 7, .3, 5, 2, 3.2], ['fumaca', 4, .8, 1.3, .6, -.9, 2, 1]],
  raio:[['faisca', 9, .085, 11, .26, 5, 3, 5.5], ['brasa', 2, .11, 3, .45, 2, 2, 1]],
  agua:[['gota', 9, .15, 5.6, .6, 14, .8, 1.7], ['fumaca', 2, .7, 1.2, .45, .4, 2.4, 1]],
  natureza:[['folha', 6, .19, 3.6, .95, 2.2, 2.4, 1], ['brasa', 4, .11, 2.6, .8, -.7, 2, 1]],
  luz:[['faisca', 4, .09, 7, .32, 2, 2.4, 3.4], ['brasa', 5, .12, 2.8, .8, -1.1, 2.2, 1]],
};
G3_SOLTA.fogo = G3_SOLTA.sol; G3_SOLTA.terra = G3_SOLTA.bronze; G3_SOLTA.metal = [['faisca', 8, .09, 8.5, .36, 12, 1.5, 3.8], ['estilhaco', 2, .12, 5, .55, 14, 1, 1.4]]; G3_SOLTA.sombra = G3_SOLTA.crepusculo;
for (const [a, b] of Object.entries({aurora:'luz', serpente:'luz', magma:'sol', prata:'metal', abismo:'almas', obsidiana:'crepusculo', mare:'agua'})) G3_SOLTA[a] = G3_SOLTA[b];
const G3_CHAO = {aurora:'corte', serpente:'onda', magma:'rachadura', prata:'corte', abismo:'fenda', obsidiana:'corte', mare:'espuma', sol:'brasas', fogo:'brasas', crepusculo:'corte', sombra:'corte', gelo:'geada', bronze:'rachadura', terra:'rachadura', metal:'corte', almas:'brasas', raio:'queimado', agua:'espuma', natureza:'flor', luz:'sol'};

/* idioma de um herói: o do nome, senão o do elemento */
function g3Nome(H){
  if (H.g3n) return H.g3n;
  if (H.k !== 'protagonista' && G3_HEROI[H.k]) return H.g3n = G3_HEROI[H.k];
  const el = H.k === 'protagonista' ? S.protagonista && S.protagonista.el : typeof a3dElemento === 'function' && a3dElemento(H);
  const n = G3_IDIOMAS[el] ? el : 'luz'; if (H.k !== 'protagonista') H.g3n = n; return n;
}
/* cor do idioma em hexadecimal (luz do líder, clarão do impacto) */
function g3Hex(H){ const n = g3Nome(H); return g3Hex[n] ?? (g3Hex[n] = (() => { const e = G3_IDIOMAS[n].cor, m = Math.max(...e), f = v => Math.round(255 * Math.pow(Math.min(1, v / m), 1 / 2.2)); return f(e[0]) << 16 | f(e[1]) << 8 | f(e[2]); })()); }
const g3Idx = n => typeof n === 'number' ? n : Math.max(0, G3_NOMES.indexOf(n));
/* idioma avulso para uma cor solta (ondas e impactos de quem não tem idioma): 8 vagas que se revezam */
function g3Cor(G, cor){
  const T = THREE, c = (G.auxCor || (G.auxCor = new T.Color())).set(cor == null ? 0xffc070 : cor), hex = c.getHex();
  const ja = G.livres.get(hex); if (ja != null) return ja;
  const i = G3_NOMES.length + G.prox; G.prox = (G.prox + 1) % G3_LIVRES; for (const [h, v] of G.livres) if (v === i) G.livres.delete(h); G.livres.set(hex, i);
  c.convertSRGBToLinear(); const m = Math.max(c.r, c.g, c.b, .02), r = c.r / m, g = c.g / m, b = c.b / m, cinza = Math.min(r, g, b) > .72;
  G.U.E1.value[i].set(r, g, b, cinza ? .35 : .55); G.U.E2.value[i].set(r * .09, g * .09, b * .09, 1.7); G.U.E3.value[i].set(r * .5 + .5, g * .5 + .45, b * .5 + .4, cinza ? 1.1 : 2); G.U.E4.value[i].set(.3, .1, .42, 0);
  return i;
}

/* ---------- criação dos lotes ---------- */
function g3(J){ if (!J || !J.cena || J.sutil || J.sutil == null || typeof THREE === 'undefined') return null; return J.g3 || (J.g3 = g3Criar(J)); }
function g3Ruido(T){
  const N = 128, d = new Uint8Array(N * N * 4), h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const val = (x, y, px, py, s) => { const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = (i, j) => h((X + i) % px, (Y + j) % py, s); return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
    const x = i / N, y = j / N, k = (j * N + i) * 4;
    const f = val(x * 4, y * 4, 4, 4, 1) * .5 + val(x * 8, y * 8, 8, 8, 2) * .3 + val(x * 16, y * 16, 16, 16, 3) * .2;           /* nuvem */
    const l = val(x * 3, y * 20, 3, 20, 4) * .6 + val(x * 6, y * 40, 6, 40, 5) * .4;                                             /* fiapos ao longo da fita */
    const q = val(x * 5, y * 5, 5, 5, 6) * .65 + val(x * 11, y * 11, 11, 11, 7) * .35, rr = 1 - Math.min(1, Math.abs(q - .5) * 7); /* veios finos */
    d[k] = Math.min(255, Math.max(0, (f - .5) * 1.7 + .5) * 255); d[k + 1] = Math.min(255, Math.max(0, (l - .5) * 1.8 + .5) * 255); d[k + 2] = rr * rr * 255; d[k + 3] = val(x * 32, y * 32, 32, 32, 8) * 255;
  }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const G3_TOPO = n => `uniform vec4 E1[${n}], E2[${n}], E3[${n}], E4[${n}]; varying vec4 vCor, vFundo, vMiolo, vEst;
  void idioma(float e){ int i = int(e + .5); vCor = E1[i]; vFundo = E2[i]; vMiolo = E3[i]; vEst = E4[i]; }\n`;
const G3_FIM = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
const G3_FUNDO = `uniform sampler2D ruido; uniform float tempo; varying vec4 vCor, vFundo, vMiolo, vEst;\n`;
function g3Criar(J){
  const T = THREE, n = G3_NOMES.length + G3_LIVRES, leve = !!J.leve, v4 = () => Array.from({length:n}, () => new T.Vector4());
  const U = {ruido:{value:g3Ruido(T)}, tempo:{value:0}, E1:{value:v4()}, E2:{value:v4()}, E3:{value:v4()}, E4:{value:v4()}, sol:{value:new T.Vector3(-.7, .65, .28).normalize()}, solCor:{value:new T.Color(1.5, 1.2, .86)}};
  G3_NOMES.forEach((k, i) => { const e = G3_IDIOMAS[k]; U.E1.value[i].set(...e.cor, e.opac); U.E2.value[i].set(...e.fundo, e.r[0]); U.E3.value[i].set(...e.miolo, e.ganho); U.E4.value[i].set(e.r[1], e.r[2], e.r[3], e.r[4]); });
  const G = {J, U, n, t:0, k:leve ? .5 : J.movel ? .8 : 1, livres:new Map(), prox:0, rastros:[], fitas:[], solidos:{}, escuro:0, escuroAlvo:0, v:[0, 1, 2, 3].map(() => new T.Vector3())};
  const mistura = {transparent:true, depthWrite:false, blending:T.CustomBlending, blendEquation:T.AddEquation, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor, blendSrcAlpha:T.OneFactor, blendDstAlpha:T.OneMinusSrcAlphaFactor, side:T.DoubleSide};
  /* --- fitas --- */
  { const M = G.maxV = leve ? 2048 : 3584, g = new T.BufferGeometry(), at = (nm, c) => { const a = new T.BufferAttribute(new Float32Array(M * c), c); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nm, a); return a; };
    G.fp = at('position', 3); G.fa = at('a', 4); G.fb = at('b', 3); const ix = new Uint16Array((M / 2 - 1) * 6); for (let i = 0; i < M / 2 - 1; i++){ const b = i * 2, k = i * 6; ix[k] = b; ix[k + 1] = b + 1; ix[k + 2] = b + 2; ix[k + 3] = b + 1; ix[k + 4] = b + 3; ix[k + 5] = b + 2; }
    g.setIndex(new T.BufferAttribute(ix, 1));
    const m = new T.ShaderMaterial(Object.assign({uniforms:U,
      vertexShader:G3_TOPO(n) + `attribute vec4 a; attribute vec3 b; varying vec4 vA; varying vec3 vB;
      void main(){ vA = a; vB = b; idioma(b.x); vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
        vec4 p = projectionMatrix * (mv + vec4(0., 0., 1.6, 0.)); if (p.w > .1) gl_Position.z = p.z / p.w * gl_Position.w; }`,   /* a fita ganha de até 1,6 m de corpo na frente dela */
      fragmentShader:G3_FUNDO + `varying vec4 vA; varying vec3 vB;
      void main(){
        float u = vA.x, id = clamp(vA.z, 0., 1.), f = vB.y;
        vec2 q = vec2(vA.y * vFundo.w + vA.w, u * .62 + vA.w * 1.7);
        vec4 n1 = texture2D(ruido, q - vec2(tempo * .55, 0.)); float n2 = texture2D(ruido, q * 2.7 + vec2(-tempo * .8, tempo * .3)).r;
        float n = n1.r * .5 + n1.g * .28 + n2 * .22, chama = vEst.x, corpo, fio;
        if (f < .5){ u -= (n - .42) * chama * (.12 + .55 * id); corpo = smoothstep(.0, .62, u) * (1. - smoothstep(.985, 1.03, u)); fio = smoothstep(.72, .92, u) * (1. - smoothstep(.955, 1.01, u)); }
        else if (f < 1.5){ float d = abs(u * 2. - 1.); fio = smoothstep(.20, .05, d); corpo = exp(-d * d * 9.) * (1. - smoothstep(.75, 1., d)) * .55; id *= .7; }
        else { float d = abs(u * 2. - 1.) + (n - .45) * (.35 + chama); fio = smoothstep(.42, .0, d); corpo = 1. - smoothstep(.35, .95, d); }
        if (f < .5 || f > 2.5) corpo *= smoothstep(-.10, .40, u - (1. - n) * .60 * (.30 + .85 * id));   /* a borda de dentro se rasga */
        float corta = id * 1.28 - .14, vis = smoothstep(corta - .10, corta + .16, n * .72 + corpo * .28) * vB.z;
        float quente = pow(1. - id, 1.6);
        vec3 c = mix(vFundo.rgb, vCor.rgb * vMiolo.a * vEst.z * 1.5, corpo * smoothstep(.28, .82, n + .20 * quente)) * corpo;
        c += vCor.rgb * vMiolo.a * fio * (.45 + .6 * quente) + vMiolo.rgb * vMiolo.a * fio * fio * quente * .62;
        c = mix(c, vMiolo.rgb * 1.02, vEst.w * smoothstep(.52, .66, n1.g * .42 + n2 * .40 + fio * .26 + n1.r * .10) * smoothstep(.05, .4, corpo + fio) * .92);
        float cobre = clamp(vCor.a * (corpo * 1.15 + fio * .6), 0., 1.);
        if (vis * (cobre + fio) < .004) discard;
        gl_FragColor = vec4(c, 1.);${G3_FIM}
        gl_FragColor = vec4(gl_FragColor.rgb * vis, cobre * vis);
      }`}, mistura));
    const o = G.fita = new T.Mesh(g, m); o.name = 'Rastros dos golpes'; o.frustumCulled = false; o.visible = false; o.renderOrder = 30; J.cena.add(o); }
  /* --- partículas e chão: placas por instância --- */
  const lote = (L, nomes, vs, fs, ordem, extra) => {
    const quad = new T.PlaneGeometry(2, 2), g = new T.InstancedBufferGeometry(), A = {}; g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    for (const k of nomes){ const a = A[k] = new T.InstancedBufferAttribute(new Float32Array(L * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); }
    g.instanceCount = 0; const o = new T.Mesh(g, new T.ShaderMaterial(Object.assign({uniforms:U, vertexShader:vs, fragmentShader:fs}, mistura, extra || {})));
    o.frustumCulled = false; o.visible = false; o.renderOrder = ordem; J.cena.add(o); return {o, A, L, i:0, fim:0, sujo:false};
  };
  G.reserva = 20;   /* primeiras vagas: cabeças dos projéteis, regravadas a cada quadro */
  G.p = lote(leve ? 288 : J.movel ? 512 : 720, ['origem', 'vel', 'cfg', 'ext'], G3_TOPO(n) + `attribute vec4 origem, vel, cfg, ext; uniform float tempo; varying vec2 st; varying vec4 vP;
    void main(){
      float idade = tempo - origem.w; if (vel.w <= 0. || idade < 0. || idade >= vel.w){ gl_Position = vec4(2., 2., 2., 1.); return; }
      float t = idade / vel.w, tipo = floor(cfg.y / 32.), fr = max(cfg.w, .001), fre = (1. - exp(-fr * idade)) / fr; idioma(cfg.y - tipo * 32.);
      vec3 p = origem.xyz + vel.xyz * fre, v = vel.xyz * exp(-fr * idade); p.y -= .5 * cfg.z * idade * idade; v.y -= cfg.z * idade;
      if (tipo > 4.5 && tipo < 5.5) p.xz += vec2(sin(idade * 5. + ext.x), cos(idade * 4.3 + ext.x * 2.)) * .22 * t;
      if (p.y < ext.z){ p.y = ext.z; v *= .2; }
      float tam = cfg.x; vec4 mv = modelViewMatrix * vec4(p, 1.); vec2 q = position.xy;
      if (tipo < .5) tam *= 1. - .6 * t; else if (tipo < 1.5) tam *= 1. - .75 * t * t; else if (tipo < 3.5) tam *= 1. - .5 * t * t; else if (tipo < 4.5) tam *= .45 + 1.15 * sqrt(t);
      else if (tipo > 9.5) tam *= .25 + .95 * sqrt(t);
      vec2 d = vec2(0., 1.); float a = ext.x + ext.y * idade;
      if (ext.w > 1.01){ vec3 vv = (modelViewMatrix * vec4(v, 0.)).xyz; float l = length(vv.xy); if (l > 1e-4) d = vv.xy / l; if (tipo > 1.5 && tipo < 2.5) { float s = sin(ext.y * idade * .35), c = cos(ext.y * idade * .35); d = mat2(c, s, -s, c) * d; } }
      else d = vec2(sin(a), cos(a));
      vec2 w = vec2(d.y, -d.x); float comp = ext.w; if (tipo < .5) comp = 1. + (ext.w - 1.) * (1. - .5 * t);
      mv.xy += w * q.x * tam * .5 + d * q.y * tam * .5 * comp; st = q; vP = vec4(tipo, t, ext.x, ext.w); gl_Position = projectionMatrix * mv;
      vec4 z = projectionMatrix * (mv + vec4(0., 0., tipo < .5 || abs(tipo - 6.) < .5 ? 1.5 : .8, 0.)); if (z.w > .1) gl_Position.z = z.z / z.w * gl_Position.w;
    }`, G3_FUNDO + `varying vec2 st; varying vec4 vP;
    void main(){
      float tp = vP.x, t = vP.y, r = length(st), g = vMiolo.a, a = 0., cob = vCor.a; vec3 c = vec3(0.);
      if (tp < .5){ float w = 1. - st.y * st.y; a = smoothstep(0., .55, w - abs(st.x) * 1.05) * (1. - t * t); c = mix(vCor.rgb, vMiolo.rgb, smoothstep(.45, 1., a)) * g * 1.15; cob = .25; }
      else if (tp < 1.5){ a = smoothstep(1., .1, r); a *= a * (1. - t) * (.75 + .25 * sin(tempo * 31. + vP.z * 9.)); c = mix(vCor.rgb, vMiolo.rgb, smoothstep(.35, .9, a)) * g * 1.25; cob = .1; }
      else if (tp < 2.5){ float d = abs(st.x) * (st.y > 0. ? 1.35 : 1.9) + (st.y > 0. ? st.y : -st.y * 1.3); if (d > 1.) discard; float lado = step(0., st.x + st.y * .18); a = 1. - smoothstep(.75, 1., t);
        vec3 b = vFundo.rgb * 1.3 + vCor.rgb * .34; c = b * (.55 + .8 * lado) + (vCor.rgb * .4 + vMiolo.rgb * .5) * g * (smoothstep(.72, .96, d) * .75 + (1. - smoothstep(0., .07, abs(st.x + st.y * .18))) * .5); cob = .95; }
      else if (tp < 3.5){ float w = 1. - smoothstep(-1., .55, st.y) * 0. - abs(st.x) / max(.05, sqrt(max(0., 1. - st.y * st.y)) * (.55 - .4 * st.y)); a = smoothstep(0., .35, w) * (1. - t * t * t); float br = smoothstep(.35, .05, length(st - vec2(-.16, -.38)));
        c = vCor.rgb * .85 + vFundo.rgb + vMiolo.rgb * (br * 1.5 + smoothstep(.25, .0, w) * .55); cob = .85; }
      else if (tp < 4.5){ vec2 q = st * .34 + vec2(vP.z * .37, vP.z * .61 - t * .16); float n = texture2D(ruido, q).r * .65 + texture2D(ruido, q * 2.6).r * .35; a = smoothstep(.95, .15, r + (n - .5) * 1.1) * (1. - t) * smoothstep(0., .12, t + .05) * .72;
        c = vFundo.rgb * (1.05 + .9 * st.y * .5 + n * .7) + vCor.rgb * g * .10 * (1. - t) * n; cob = 1.; }
      else if (tp < 5.5){ float y = st.y, x = st.x + sin(y * 3.6 + tempo * 7. + vP.z) * .2 * (1. - y) * .5, w = mix(.05, .44, smoothstep(-1., .45, y)) * sqrt(max(0., 1. - smoothstep(.40, 1., y))); float d = abs(x) / max(w, .01);
        float n = texture2D(ruido, vec2(x * .5, y * .35 - tempo * .5) + vP.z).r; a = smoothstep(1., .72, d) * smoothstep(-1., -.3, y + n * .5) * (1. - smoothstep(.7, 1., t)) * smoothstep(0., .1, t);
        float olho = min(length((vec2(abs(x), y) - vec2(.15, .44)) * vec2(1., .55)), length((vec2(x, y) - vec2(0., .10)) * vec2(1.4, .45)));
        c = mix(vFundo.rgb * 2., vCor.rgb * g * .55, smoothstep(.45, 1., d) * (.5 + n)) + vCor.rgb * g * .8 * smoothstep(.085, .05, olho) ; cob = .92; }
      else if (tp < 6.5){ float w = pow(max(0., 1. - st.y * st.y), 1.6) * (1. - .75 * t); float n = texture2D(ruido, st * vec2(.4, .7) + vP.z).r; float d = abs(st.x) * 1.9 / max(w, .003) * (.75 + .5 * n); a = 1. - smoothstep(.75, 1., t);
        float nu = smoothstep(.42, .12, d), h = smoothstep(1., .35, d), es = smoothstep(1.9, .8, d); c = vFundo.rgb * es + vCor.rgb * g * 1.2 * h + vMiolo.rgb * g * 1.1 * nu; cob = es * .8; a *= step(.002, es); }
      else if (tp < 7.5){ float an = atan(st.x, st.y); float ra = abs(cos(an * 3.)); a = smoothstep(.16, .0, (1. - ra) * r + max(0., r - .85)) * (1. - t) * step(r, 1.); a = max(a, smoothstep(.28, .1, r) * (1. - t)); c = mix(vCor.rgb, vMiolo.rgb, .7) * g; cob = .4; }
      else if (tp < 8.5){ float w = pow(max(0., 1. - st.y * st.y), .8) * .55; float d = abs(st.x) / max(w, .01); if (d > 1.) discard; a = 1. - smoothstep(.7, 1., t); c = vCor.rgb * (.35 + .5 * step(0., st.x)) + vMiolo.rgb * (1. - smoothstep(0., .1, abs(st.x))) * 1.4 + vCor.rgb * g * .25; cob = .95; }
      else if (tp < 9.5){ float an = atan(st.y, st.x), n = texture2D(ruido, vec2(an * .32 + tempo * .7, r * .5 - tempo * .9)).r; a = smoothstep(1., .55, r + (n - .5) * .7); float nu = smoothstep(.55, .1, r);
        c = mix(vFundo.rgb, vCor.rgb * g * .8, smoothstep(mix(.30, .62, vCor.a), .95, r + (n - .5) * .5)) + vMiolo.rgb * g * (nu * (1. - vCor.a) * 1.8 + smoothstep(.09, .0, abs(r - .74 + (n - .5) * .3)) * .55); cob = .3 + .65 * vCor.a; }
      else { float n = texture2D(ruido, vec2(atan(st.y, st.x) * .48, t * .4) + vP.z).r, d = abs(r - .82) / (.13 * (1. - t) + .012); a = smoothstep(1., .2, d + (n - .5) * 1.5) * (1. - t); c = mix(vCor.rgb, vMiolo.rgb, .35) * g * .42; cob = .3; }
      if (a < .004) discard;
      gl_FragColor = vec4(c, 1.);${G3_FIM}
      gl_FragColor = vec4(gl_FragColor.rgb * a, clamp(cob, 0., 1.) * a);
    }`, 31); G.p.i = G.reserva;
  G.c = lote(leve ? 24 : 40, ['origem', 'cfg', 'ext'], G3_TOPO(n) + `attribute vec4 origem, cfg, ext; uniform float tempo; varying vec2 st; varying vec4 vP; varying vec2 vQ;
    void main(){
      float idade = tempo - origem.w; if (cfg.y <= 0. || idade < 0. || idade >= cfg.y){ gl_Position = vec4(2., 2., 2., 1.); return; }
      float tipo = floor(cfg.z / 32.); idioma(cfg.z - tipo * 32.); st = position.xy; float s = sin(ext.x), c = cos(ext.x);
      vec2 q = st * vec2(cfg.x, cfg.x * ext.y); vec2 xz = vec2(q.x * c + q.y * s, -q.x * s + q.y * c); vec3 p = origem.xyz + vec3(xz.x, 0., xz.y); p.y += xz.y * ext.z;
      vP = vec4(tipo, idade / cfg.y, ext.w, idade); vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      vec4 z = projectionMatrix * (modelViewMatrix * vec4(p, 1.) + vec4(0., 0., .10, 0.)); if (z.w > .1) gl_Position.z = z.z / z.w * gl_Position.w;
    }`, G3_FUNDO + `varying vec2 st; varying vec4 vP; varying vec2 vQ;
    void main(){
      float tp = vP.x, t = vP.y, r = length(st), g = vMiolo.a, an = atan(st.y, st.x); if (r > 1. && tp < 6.5) discard;
      vec4 n4 = texture2D(ruido, vQ * .155 + vP.z), m4 = texture2D(ruido, vQ * .42 + vP.z * 1.7); float n = n4.r * .6 + m4.r * .4, a = 0., cob = 0., sai = 1. - smoothstep(.55, 1., t); vec3 c = vec3(0.);
      float nasce = smoothstep(0., .16, t);
      if (tp < .5){   /* onda: crista de ar e pó que corre para fora */
        float R = 1. - pow(1. - t, 2.6), d = (R * .93 - r + (n - .5) * .16), cr = smoothstep(.0, .035, d) * smoothstep(.20 * (1. - t) + .03, .0, d), po = smoothstep(.0, .06, d) * smoothstep(.55, .05, d) * n;
        float ini = smoothstep(.10, .34, R); c = (vCor.rgb * g * .50 * cr + vMiolo.rgb * g * .30 * cr * cr * (1. - t)) * ini + vFundo.rgb * po; a = (1. - t) * (.3 + .7 * ini); cob = clamp(cr * .5 + po * vCor.a * .75, 0., 1.); }
      else if (tp < 1.5){   /* rachadura: gretas que se abrem e esfriam */
        float raio = abs(fract(an * 1.114 + n4.r * 1.1 + vP.z * 7.) - .5) * 2., ab = nasce * (1.05 - r); float g1 = smoothstep(.17 * ab + .015, .0, raio * (.18 + r)) * step(r, .25 + .8 * nasce), g2 = smoothstep(.35, .85, m4.b) * smoothstep(1., .25, r / (.35 + .6 * nasce));
        float gr = max(g1, g2 * .8) * smoothstep(1., .72, r); float q = exp(-t * 5.); c = vFundo.rgb * .25 * gr + (vCor.rgb * q + vMiolo.rgb * q * q) * g * .85 * gr; float pe = smoothstep(.9, .1, r) * n * .35; c += vFundo.rgb * pe * .6; a = sai; cob = clamp(gr * .92 + pe, 0., 1.); }
      else if (tp < 2.5){   /* geada: braços de cristal que correm pelo chão */
        float br = abs(cos(an * 3. + vP.z)); float cres = smoothstep(0., .25, t) * (.72 + .28 * br) - (n - .5) * .35; float d = cres - r; float dentro = smoothstep(0., .12, d); float veio = smoothstep(.3, .9, m4.b) + smoothstep(.02, .0, (1. - br) * r) * .5;
        c = (vFundo.rgb * .9 + vec3(.34, .46, .54) * (.35 + .7 * n)) * dentro + vMiolo.rgb * (veio * .26 + smoothstep(.07, .0, abs(d - .03)) * .8 * (1. - t)) * dentro + vMiolo.rgb * step(.93, m4.a) * dentro * 1.6 * (.5 + .5 * sin(tempo * 9. + n * 40.)); a = sai; cob = dentro * .72; }
      else if (tp < 3.5){   /* queimado do raio: ramos que correm do ponto do golpe */
        float w = an + (n4.r - .5) * 2.1 * r + (m4.r - .5) * .9, ra = abs(fract(w * 1.432 + vP.z * 5.) - .5) * 2., l = smoothstep(.13 * (1.15 - r), .0, ra * (.25 + r)) * smoothstep(1., .55, r + .25 * n); float ce = smoothstep(.34, .0, r); float q = exp(-t * 7.) * (.7 + .3 * sin(tempo * 70. + n * 20.));
        c = vec3(.012, .012, .02) * (l + ce) + (vCor.rgb * 1.1 + vMiolo.rgb * q) * g * q * (l + ce * .35); a = sai; cob = clamp(l * .75 + ce * .6 * (1. - t * .5), 0., 1.); }
      else if (tp < 4.5){   /* água espalhada: lâmina escura com espuma na borda */
        float R = (1. - pow(1. - t, 3.)) * .92, d = R - r + (n - .5) * .22, dentro = smoothstep(.0, .05, d), bo = smoothstep(.17, .0, abs(d - .07) * (.6 + m4.r)) , es = smoothstep(.56, .74, m4.r * .6 + n4.g * .4 + bo * .28) ; float onda = .5 + .5 * sin(r * 26. - vP.w * 11. + n * 16.);
        c = mix(vFundo.rgb * 1.4, vCor.rgb * .55, onda * .45 + n * .2) + vMiolo.rgb * (es * bo * .62 + pow(onda, 6.) * .10); a = dentro * sai; cob = .50 + .40 * es * bo; }
      else if (tp < 5.5){   /* fenda: o chão se abre num buraco sem fundo com a borda em brasa */
        float ab = smoothstep(0., .22, t) * (1. - smoothstep(.80, 1., t)); vec2 q = st; q.y /= .62 + .3 * n; float d = length(q) * (1. + .5 * (abs(sin(an * 3.5 + n * 6.)) - .4)), b = ab * .74 + (n - .5) * .24; float dentro = smoothstep(b, b - .05, d), bo = smoothstep(.11, .0, abs(d - b + .01)) * ab, fu = smoothstep(b, b - .5, d);
        float br = texture2D(ruido, vec2(an * .4, d * .5 - tempo * .5)).r; c = vec3(.003, .001, .005) * dentro + vCor.rgb * g * (bo * (.7 + br) + dentro * (1. - fu) * smoothstep(.45, .9, br) * .45) + vMiolo.rgb * g * bo * bo * .8;
        float ra = smoothstep(.13, .0, abs(fract(an * 1.27 + n4.r) - .5) * 2. * r) * smoothstep(1., .5, r) * step(b, d) * ab; c += vCor.rgb * g * ra * .55; a = 1.; cob = clamp(dentro + bo * .6 + ra * .7, 0., 1.); }
      else if (tp < 6.5){   /* sol nascente gravado no chão */
        float R = smoothstep(0., .3, t); float ra = pow(abs(cos(an * 8. + vP.z)), 5.), dis = smoothstep(.36, .33, r) - smoothstep(.29, .26, r) * .75, rai = ra * smoothstep(.42, .46, r) * smoothstep(.50 + .48 * R, .40 + .48 * R, r + (n - .5) * .12), ar = smoothstep(.03, .0, abs(r - .93 * R)) ; float f = dis + rai + ar * .7;
        c = vCor.rgb * g * .55 * f * (.6 + .7 * n) + vMiolo.rgb * g * .5 * f * f * (1. - t) + vFundo.rgb * .3 * smoothstep(1., .2, r); a = sai * smoothstep(0., .1, t); cob = clamp(f * .6 + .12, 0., 1.) * step(r, 1.); }
      else if (tp < 7.5){   /* corte reto no piso */
        float w = pow(max(0., 1. - st.x * st.x), .8), d = abs(st.y + (n - .5) * .5) / max(.02, w * .55), nu = smoothstep(.55, .0, d), q = exp(-t * 5.); c = vFundo.rgb * .3 * nu + (vCor.rgb * q + vMiolo.rgb * q * q * nu) * g * (nu + smoothstep(1.2, .2, d) * .35 * q); a = sai * step(abs(st.x), nasce * 1.2); cob = nu * .9; }
      else if (tp > 8.5){   /* flor: pétalas que abrem do meio, com nervura acesa */
        if (r > 1.) discard; float ab = smoothstep(0., .30, t), p5 = abs(cos(an * 3.5 + vP.z * 6. + r * .7)), p2 = abs(cos(an * 5. + vP.z * 3. - r)); float f1 = smoothstep(.0, .06, p5 * .92 * ab - r), f2 = smoothstep(.0, .06, (p2 * .30 + .22) * ab - r), ne = smoothstep(.90, 1., p5) * smoothstep(.85, .2, r), bo = smoothstep(.12, .0, abs(p5 * .92 * ab - r - .03));
        c = mix(vFundo.rgb * 1.6, vCor.rgb * .5, r + n * .3) * f1 + vMiolo.rgb * g * (bo * .5 + ne * .22) * f1 * (1. - t * .6) + mix(vCor.rgb, vMiolo.rgb, .7) * g * .35 * f2; a = sai; cob = f1 * .74; }
      else {   /* brasas: o piso chamuscado que ainda arde */
        if (r > 1.) discard; float d = smoothstep(1., .25, r + (n - .5) * .7), q = exp(-t * 3.2), v = smoothstep(.35, .85, m4.b) + smoothstep(.66, .8, n4.r) * .6; c = vFundo.rgb * .22 * d + (vCor.rgb * v + vMiolo.rgb * v * v * .5) * g * .8 * q * d; a = sai; cob = d * .55; }
      if (a * (cob + max(c.r, max(c.g, c.b))) < .004) discard;
      gl_FragColor = vec4(c, 1.);${G3_FIM}
      gl_FragColor = vec4(gl_FragColor.rgb * a, clamp(cob, 0., 1.) * a);
    }`, 2);
  G.matSolido = new T.ShaderMaterial({uniforms:U, side:T.DoubleSide,
    vertexShader:G3_TOPO(n) + `attribute vec4 origem, eixo, cfg, ext; uniform float tempo; varying vec3 vN, vV, vL; varying vec4 vP;
    void main(){
      float idade = tempo - origem.w; if (cfg.y <= 0. || idade < 0. || idade >= cfg.y){ gl_Position = vec4(2., 2., 2., 1.); return; }
      float t = idade / cfg.y, modo = ext.x, s = sin(ext.y), c = cos(ext.y); idioma(cfg.z); vec3 up = normalize(eixo.xyz), a = abs(up.y) > .95 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), x = normalize(cross(a, up)), z = cross(up, x);
      vec3 q = position, m = normal; q.xz = vec2(q.x * c + q.z * s, -q.x * s + q.z * c); m.xz = vec2(m.x * c + m.z * s, -m.x * s + m.z * c);
      float nasce = clamp(idade / .16, 0., 1.), ir = 1. - pow(1. - nasce, 3.); ir *= 1. + .22 * sin(nasce * 3.14159) ; vec3 l = q * vec3(cfg.x, eixo.w, cfg.x); vec3 o = origem.xyz;
      if (modo < .5){ l.y *= ir * (1. - smoothstep(.86, 1., t) * .8); l.xz *= .5 + .5 * ir; }
      else if (modo < 1.5){ float k = clamp(idade / ext.z, 0., 1.); o.y += (1. - k * k) * ext.w; }
      else if (modo < 2.5){ o -= up * eixo.w * (1. - ir) * 1.05; o -= up * eixo.w * smoothstep(.8, 1., t); }
      else { float k = 1. - pow(1. - min(1., idade / ext.z), 2.2); o += vec3(up.x, 0., up.z) * ext.w * k; o.y -= (1. - ir) * 2.2; }
      vec3 p = o + x * l.x + up * l.y + z * l.z; vN = normalize(x * m.x / cfg.x + up * m.y / eixo.w + z * m.z / cfg.x); vL = position; vec4 mv = viewMatrix * vec4(p, 1.); vV = cameraPosition - p; vP = vec4(t, idade, ext.y, cfg.w); gl_Position = projectionMatrix * mv;
    }`,
    fragmentShader:G3_FUNDO + `uniform vec3 sol, solCor; varying vec3 vN, vV, vL; varying vec4 vP;
    void main(){
      vec3 N = normalize(vN), V = normalize(vV); if (dot(N, V) < 0.) N = -N; float g = vMiolo.a; vec4 n4 = texture2D(ruido, vec2(vL.x + vL.z * .7, vL.y * vP.w) * .9 + vP.z); float fim = smoothstep(.70, 1., vP.x); if (n4.r * .8 + .1 < fim) discard;
      float l = max(dot(N, sol), 0.), rim = pow(1. - max(dot(N, V), 0.), 2.4), metal = vEst.y; vec3 h = normalize(sol + V); float esp = pow(max(dot(N, h), 0.), 28.);
      vec3 b = mix(vFundo.rgb * 1.5, vCor.rgb * .55, (.22 + .35 * n4.r + metal * .15) * min(1., vEst.z * 2.)) + vMiolo.rgb * .10 * (1. - vCor.a * .8); b *= 1. - .45 * metal; float ceu = smoothstep(-.1, .9, reflect(-V, N).y);
      vec3 c = b * (.30 + l * solCor) + vMiolo.rgb * esp * (.6 + metal) + b * ceu * metal * 1.1; c += vCor.rgb * g * (rim * (.18 + vEst.z) + pow(rim, 3.) * .55) + vMiolo.rgb * g * pow(rim, 4.) * .45;
      float v = smoothstep(.55, .95, n4.b) * (1. - metal * .7); c += vCor.rgb * g * v * .55 * exp(-vP.y * 1.2); c += (vCor.rgb + vMiolo.rgb * .5) * g * smoothstep(.10, .0, n4.r * .8 + .1 - fim) * step(.001, fim);
      gl_FragColor = vec4(c, 1.);${G3_FIM}
    }`});
  return G;
}

/* ---------- emissão ---------- */
/* o: {v:[x,y,z], dur, tam, grav, freio, ang, giro, piso, alonga, atraso, vaga} */
function g3P(G, tipo, idioma, x, y, z, o){
  const P = G.p; let i = o.vaga; if (i == null){ G.total = (G.total || 0) + 1; i = P.i; P.i = i + 1 >= P.L ? G.reserva : i + 1; }
  const v = o.v || [0, 0, 0], t0 = G.t + (o.atraso || 0), dur = o.dur || .4;
  P.A.origem.setXYZW(i, x, y, z, t0); P.A.vel.setXYZW(i, v[0], v[1], v[2], dur); P.A.cfg.setXYZW(i, o.tam || .2, (G3P[tipo] ?? tipo) * 32 + g3Idx(idioma), o.grav || 0, o.freio || 0);
  P.A.ext.setXYZW(i, o.ang || 0, o.giro || 0, o.piso ?? -1e3, o.alonga || 1); P.fim = Math.max(P.fim, t0 + dur); P.sujo = true; if (P.o.geometry.instanceCount <= i) P.o.geometry.instanceCount = i + 1;
}
/* marca no chão; acompanha a rampa da escada. o: {ang, prop (largura/comprimento), atraso} */
function g3Chao(J, tipo, idioma, x, z, raio, dur, o = {}){
  const G = g3(J); if (!G) return; const C = G.c, i = C.i; C.i = (i + 1) % C.L; const sg = a3dSeg(J, z), esc = sg && sg.t === 'escada' && !J.solar, t0 = G.t + (o.atraso || 0);
  C.A.origem.setXYZW(i, x, a3dChao(J, z) + .055 + (esc ? sg.alto || .1 : 0), z, t0); C.A.cfg.setXYZW(i, raio, dur, (G3C[tipo] ?? tipo) * 32 + g3Idx(idioma), 0); C.A.ext.setXYZW(i, o.ang || 0, o.prop || 1, esc ? (sg.y1 - sg.y0) / (sg.z1 - sg.z0) : 0, o.semente ?? Math.random());
  C.fim = Math.max(C.fim, t0 + dur); C.sujo = true; if (C.o.geometry.instanceCount <= i) C.o.geometry.instanceCount = i + 1;
}
/* punhado do idioma, jogado em leque na direção da força */
function g3Solta(G, idioma, p, dir, n, forca = 1, abre = .75, piso = -1e3){
  const L = G3_SOLTA[idioma] || G3_SOLTA.luz, soma = L.reduce((a, q) => a + q[1], 0); n = Math.max(2, Math.round(n * G.k));
  for (let i = 0; i < n; i++){
    let s = (i + .5) / n * soma, q = L[0]; for (const w of L){ q = w; s -= w[1]; if (s <= 0) break; }
    const a = Math.random() * 6.283, h = Math.random() * 2 - 1, r = Math.sqrt(1 - h * h) * abre, v = q[3] * forca * (.45 + Math.random() * .75), dx = dir[0] + Math.cos(a) * r, dy = dir[1] + h * abre + (q[5] > 4 ? .28 : 0), dz = dir[2] + Math.sin(a) * r;
    g3P(G, q[0], idioma, p.x + dx * .12, p.y + dy * .12, p.z + dz * .12, {v:[dx * v, dy * v, dz * v], tam:q[2] * (.65 + Math.random() * .75) * (.8 + .2 * forca), dur:q[4] * (.7 + Math.random() * .6), grav:q[5], freio:q[6], alonga:q[7], ang:Math.random() * 6.28, giro:(Math.random() - .5) * 16, piso});
  }
}

/* ---------- fitas desenhadas por fórmula ---------- */
const g3n = (a, b, c) => { const l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
/* arco de lâmina: gira de `de` a `ate` (rad, 0 = frente do herói, + = esquerda) num plano tombado */
function g3Arco(J, o){ const G = g3(J); if (!G) return null; if (G.fitas.length > 40) G.fitas.shift();
  const f = Object.assign({tipo:'arco', t:-(o.atraso || 0), dur:.34, varre:.09, x:0, y:0, z:0, rot:0, raio:2, larg:.7, de:-1.3, ate:1.3, tombo:0, sobe:0, n:26, idioma:'luz', forma:0, brilho:1, cresce:0, semente:Math.random()}, o); G.fitas.push(f); return f; }
/* estocada, feixe ou corte reto entre dois pontos, sempre de frente para a câmera */
function g3Risco(J, a, b, o = {}){ const G = g3(J); if (!G) return null; if (G.fitas.length > 40) G.fitas.shift();
  const f = Object.assign({tipo:'risco', t:-(o.atraso || 0), dur:.24, varre:.05, a, b, larg:.16, n:10, idioma:'luz', forma:2, brilho:1, semente:Math.random()}, o); G.fitas.push(f); return f; }
/* relâmpago com ramos; os pontos tremem enquanto ele vive */
function g3Raio(J, a, b, o = {}){ const G = g3(J); if (!G) return null; if (G.fitas.length > 40) G.fitas.shift();
  const f = Object.assign({tipo:'raio', t:-(o.atraso || 0), dur:.28, a, b, larg:.34, ramos:3, caos:.16, n:12, idioma:'raio', brilho:1, troca:0, semente:Math.random()}, o); G.fitas.push(f); return f; }
function g3RaioPontos(f){
  const a = f.a, b = f.b, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = f.n, caos = Math.min(1.1, L * f.caos), linha = (p, q, m, c) => { const r = []; let ox = 0, oy = 0, oz = 0; for (let i = 0; i <= m; i++){ const t = i / m, k = Math.min(1, Math.sin(Math.PI * t) * 1.6); ox = ox * .55 + (Math.random() - .5) * c; oy = oy * .55 + (Math.random() - .5) * c * .6; oz = oz * .55 + (Math.random() - .5) * c; r.push([p[0] + (q[0] - p[0]) * t + ox * k, p[1] + (q[1] - p[1]) * t + oy * k, p[2] + (q[2] - p[2]) * t + oz * k]); } return r; };
  f.L = [linha(a, b, n, caos)]; for (let i = 0; i < f.ramos; i++){ const j = 1 + Math.floor(Math.random() * (n - 3)), p = f.L[0][j], l = L * (.16 + Math.random() * .2), d = g3n(b[0] - a[0], b[1] - a[1], b[2] - a[2]); f.L.push(linha(p, [p[0] + d[0] * l + (Math.random() - .5) * l * 1.3, p[1] + d[1] * l + (Math.random() - .5) * l * .4, p[2] + d[2] * l + (Math.random() - .5) * l * 1.3], 5, caos * .7)); }
}

/* ---------- escrita da malha das fitas (uma vez por quadro) ---------- */
function g3Ponto(G, ax, ay, az, bx, by, bz, v, idade, semente, idioma, forma, brilho){
  const i = G.nv; if (i + 2 > G.maxV) return; const P = G.fp.array, A = G.fa.array, B = G.fb.array; let p = i * 3, a = i * 4;
  P[p] = ax; P[p + 1] = ay; P[p + 2] = az; P[p + 3] = bx; P[p + 4] = by; P[p + 5] = bz; A[a] = 0; A[a + 1] = v; A[a + 2] = idade; A[a + 3] = semente; A[a + 4] = 1; A[a + 5] = v; A[a + 6] = idade; A[a + 7] = semente;
  B[p] = B[p + 3] = idioma; B[p + 1] = B[p + 4] = forma; B[p + 2] = B[p + 5] = brilho; G.nv = i + 2;
}
/* emenda invisível entre uma fita e a próxima (triângulos sem área) */
function g3Abre(G, ax, ay, az){ if (!G.nv) return; const P = G.fp.array, k = (G.nv - 1) * 3, x = P[k], y = P[k + 1], z = P[k + 2]; g3Ponto(G, x, y, z, x, y, z, 0, 1, 0, 0, 0, 0); g3Ponto(G, ax, ay, az, ax, ay, az, 0, 1, 0, 0, 0, 0); }
function g3Polilinha(G, L, larg, idade, idioma, forma, brilho, semente, cam, afina = .5){
  const n = L.length; for (let i = 0; i < n; i++){ const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], p = L[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ex = cam.x - p[0], ey = cam.y - p[1], ez = cam.z - p[2];
    const s = g3n(dy * ez - dz * ey, dz * ex - dx * ez, dx * ey - dy * ex), w = larg * .5 * (1 - afina * i / (n - 1)); if (!i) g3Abre(G, p[0] - s[0] * w, p[1] - s[1] * w, p[2] - s[2] * w);
    g3Ponto(G, p[0] - s[0] * w, p[1] - s[1] * w, p[2] - s[2] * w, p[0] + s[0] * w, p[1] + s[1] * w, p[2] + s[2] * w, i / (n - 1), idade, semente, idioma, forma, brilho); }
}
function g3EscreveFita(G, f, cam){
  const id = g3Idx(f.idioma);
  if (f.tipo === 'raio'){ if (!f.L || f.t > f.troca){ g3RaioPontos(f); f.troca = f.t + .045 + Math.random() * .03; } const k = Math.max(0, f.t) / f.dur, br = f.brilho * (k < .4 ? 1 : .75 + .25 * Math.sin(f.t * 160)); f.L.forEach((l, i) => g3Polilinha(G, l, f.larg * (i ? .5 : 1) * (1 - k * .55), Math.max(0, k * 1.15 - .15), id, 1, br * (i ? .8 : 1), f.semente + i, cam, i ? .9 : .25)); return; }
  if (f.tipo === 'risco'){ const a = f.a, b = f.b, n = f.n, vai = f.varre > 0 ? Math.min(1, f.t / f.varre) : 1, vi = Math.max(0, (f.t - f.varre * .5) / (f.dur - f.varre * .5)); let ini = true;
    for (let i = 0; i <= n; i++){ const q = i / n * vai, x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q + (f.sobe || 0) * f.t, z = a[2] + (b[2] - a[2]) * q, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ex = cam.x - x, ey = cam.y - y, ez = cam.z - z, s = g3n(dy * ez - dz * ey, dz * ex - dx * ez, dx * ey - dy * ex);
      const w = f.larg * .5 * Math.pow(Math.sin(Math.PI * (f.ponta ? .12 + .88 * i / n : i / n)), f.afia || .7) * (1 - vi * (f.fecha ?? .65)); if (ini){ ini = false; g3Abre(G, x, y, z); }
      g3Ponto(G, x - s[0] * w, y - s[1] * w, z - s[2] * w, x + s[0] * w, y + s[1] * w, z + s[2] * w, q * (f.rep || 1), Math.min(1, vi * (f.corre ? .55 + .9 * (1 - i / n) : 1)), f.semente, id, f.forma, f.brilho); }
    return; }
  /* arco */
  const n = f.n, cr = Math.cos(f.rot), sr = Math.sin(f.rot), ct = Math.cos(f.tombo), st = Math.sin(f.tombo), anda = f.anda ? f.anda * Math.max(0, f.t) : 0, ox = f.x + sr * anda, oz = f.z + cr * anda, vida = f.dur - f.varre, R = f.raio * (1 + f.cresce * Math.max(0, f.t) / f.dur); let ini = true;
  for (let i = 0; i <= n; i++){ const q = i / n, tl = f.t - q * f.varre; if (tl < 0) break; const id0 = Math.min(1, tl / vida), a = f.de + (f.ate - f.de) * q, w = Math.pow(Math.sin(Math.PI * (.03 + .94 * q)), .6), sx = Math.sin(a), cz = Math.cos(a), cam2 = [];
    if (f.vert){ const X = sx * R, Z = cz * R, Y = f.sobe * q; for (const h of [-f.vert * w, f.vert * w]) cam2.push(ox + X * cr + Z * sr, f.y + Y + h, oz - X * sr + Z * cr); }
    else for (const r of [R - f.larg * w, R + (f.fora || 0) * w]){ const lx = sx * r, lz = cz * r * (f.prof || 1), X = lx * ct, Y = lx * st + f.sobe * (q - .5) + (f.inclina || 0) * lz; cam2.push(ox + X * cr + lz * sr, f.y + Y, oz - X * sr + lz * cr); }
    if (ini){ ini = false; g3Abre(G, cam2[0], cam2[1], cam2[2]); } g3Ponto(G, cam2[0], cam2[1], cam2[2], cam2[3], cam2[4], cam2[5], q * (f.rep || 1.2), id0, f.semente, id, f.forma, f.brilho); }
}

/* ---------- rastro preso à arma ----------
   Guarda os lugares da lâmina (cabo e ponta) durante o corte; a fita passa por eles com curva suave e ganha uma espessura
   mínima virada para a câmera, para não sumir quando a lâmina está de perfil. `estica` prolonga a ponta (o "ar cortado"). */
function g3Rastro(J, H, osso, cabo, ponta){
  const V = () => new THREE.Vector3(), a = V(), b = V(), R = {am:[], vida:.2, H, estica:1.25, brilho:1, semente:Math.random(), dir:[0, 0, 0], ponta:V(), cabo:V()};
  const lote = () => { const G = g3(J); if (G && !G.rastros.includes(R)) G.rastros.push(R); return G; };
  return {g3:R,
    ler(){ a.copy(cabo).applyMatrix4(osso.matrixWorld); b.copy(ponta).applyMatrix4(osso.matrixWorld); R.cabo.copy(a); R.ponta.copy(b); return R; },
    atualizar(ativo, dt, tipo, vida){ R.solto = 0;
      for (const s of R.am) s.idade += dt; while (R.am.length && R.am[0].idade > R.vida) R.am.shift(); if (!ativo){ R.liga = false; return; }
      if (!lote()) return; if (!R.liga){ R.liga = true; R.am.length = 0; R.semente = Math.random(); }
      R.vida = vida || .2; this.ler(); const d = b.clone().sub(a), u = R.am[R.am.length - 1]; b.addScaledVector(d, R.estica - 1); if (u && dt > 0){ const v = [b.x - u.p[0], b.y - u.p[1], b.z - u.p[2]], l = Math.hypot(...v); if (l > .02) R.dir = [v[0] / l, v[1] / l, v[2] / l]; }
      R.am.push({b:[a.x, a.y, a.z], p:[b.x, b.y, b.z], idade:0}); if (R.am.length > 22) R.am.shift();
    },
    limpar(){ R.am.length = 0; R.liga = false; }};
}
function g3EscreveRastro(G, R, cam){
  const am = R.am, M = am.length; if (M < 2) return; const N = Math.min(36, 6 + M * 3), id = g3Idx(g3Nome(R.H)), cr = (a, b, c, d, f, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f), A = [0, 0, 0], B = [0, 0, 0], A0 = [0, 0, 0], B0 = [0, 0, 0];
  for (let i = 0; i < N; i++){ const s = i / (N - 1) * (M - 1), j = Math.min(M - 2, Math.floor(s)), f = s - j, a = am[Math.max(0, j - 1)], b = am[j], c = am[j + 1], d = am[Math.min(M - 1, j + 2)];
    for (let k = 0; k < 3; k++){ A[k] = cr(a.b, b.b, c.b, d.b, f, k); B[k] = cr(a.p, b.p, c.p, d.p, f, k); }
    const q = i / (N - 1), idade = Math.min(1, (b.idade + (c.idade - b.idade) * f) / R.vida), t = i ? [B[0] - B0[0], B[1] - B0[1], B[2] - B0[2]] : [c.p[0] - b.p[0], c.p[1] - b.p[1], c.p[2] - b.p[2]], e = [cam.x - B[0], cam.y - B[1], cam.z - B[2]];
    let l = g3n(t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]); const dt = (B[0] - A[0]) * l[0] + (B[1] - A[1]) * l[1] + (B[2] - A[2]) * l[2], esp = Math.max(.03, ((R.largo || .4) - Math.abs(dt)) * .5) * (dt < 0 ? -1 : 1) * (1 - idade * .55) * Math.min(1, q * 3.2) * Math.min(1, .12 + (1 - q) * 5);   /* afina nas duas pontas */
    for (let k = 0; k < 3; k++){ A0[k] = A[k]; B0[k] = B[k]; } if (!i) g3Abre(G, A[0], A[1], A[2]);
    g3Ponto(G, A[0] - l[0] * esp, A[1] - l[1] * esp, A[2] - l[2] * esp, B[0] + l[0] * esp, B[1] + l[1] * esp, B[2] + l[2] * esp, s * .13, idade, R.semente, id, 0, R.brilho * Math.min(1, i / (N * .22))); }
}

/* ---------- sólidos: forma + lote de instâncias, criados no primeiro uso ---------- */
const G3_SOLIDO = {cristal:40, mao:12, espada:2, tridente:6, escudo:14};
function g3Forma(T, tipo){
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const tubo = (a, b, r0, r1, l = 5) => { const d = g3n(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = g3n(u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]), y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]];
    const p = (c, r, i) => { const t = i / l * 6.2832, s = Math.sin(t) * r, k = Math.cos(t) * r; return [c[0] + x[0] * k + y[0] * s, c[1] + x[1] * k + y[1] * s, c[2] + x[2] * k + y[2] * s]; }; for (let i = 0; i < l; i++) quad(p(a, r0, i), p(a, r0, i + 1), p(b, r1, i + 1), p(b, r1, i)); };
  const aneis = (L, lados) => { for (let i = 1; i < L.length; i++) for (let j = 0; j < lados; j++){ const p = (A, k) => { const t = (k % lados) / lados * 6.2832; return [(A[3] || 0) + Math.cos(t) * A[1], A[0], Math.sin(t) * (A[2] ?? A[1])]; }; quad(p(L[i - 1], j), p(L[i - 1], j + 1), p(L[i], j + 1), p(L[i], j)); } };
  if (tipo === 'cristal') aneis([[0, .9, .9], [.10, 1, 1], [.58, .74, .74, .06], [1, 0, 0, .16]], 6);
  else if (tipo === 'escudo') aneis([[.16, 0, 0], [.13, .22, .22], [.11, .24, .24], [.09, .55, .55], [.105, .58, .58], [.085, .61, .61], [.03, .88, .88], [.05, .92, .92], [.03, 1, 1], [-.03, .98, .98], [.0, .85, .85], [.08, .3, .3], [.09, 0, 0]], 22);
  else if (tipo === 'espada'){ aneis([[0, 0, 0], [.07, .032, .008], [.30, .046, .012], [.62, .054, .015], [.70, .070, .016], [.715, .02, .012]], 4); tubo([-.17, .735, 0], [0, .705, 0], .008, .026, 5); tubo([0, .705, 0], [.17, .735, 0], .026, .008, 5); tubo([-.17, .735, 0], [-.21, .69, 0], .010, .001, 5); tubo([.17, .735, 0], [.21, .69, 0], .010, .001, 5); tubo([0, .70, 0], [0, .93, 0], .013, .011, 6); aneis([[.93, .012, .012], [.955, .032, .032], [.985, .02, .02], [1, 0, 0]], 6); }
  else if (tipo === 'tridente'){ tubo([0, 0, 0], [0, .60, 0], .016, .018, 6); aneis([[.56, .02, .02], [.59, .036, .036], [.63, .022, .022]], 6); for (const s of [-1, 0, 1]){ const x = s * .135; if (s){ tubo([0, .61, 0], [x * .75, .625, 0], .020, .018, 5); tubo([x * .75, .625, 0], [x, .69, 0], .018, .016, 5); } const b = s ? .69 : .62, t = s ? .90 : .93; tubo([x, b, 0], [x, t, 0], .016, .012, 5); aneis([[t - .01, .0, .0, x], [t - .005, .040, .010, x], [1 - (s ? .05 : 0), 0, 0, x]], 4); } }
  else {   /* mão que sai da terra: antebraço, palma e dedos em garra (voltados para +z) */
    tubo([0, 0, -.05], [.01, .34, 0], .075, .058, 6); tubo([.01, .34, 0], [0, .46, .02], .056, .075, 6); aneis([[.44, .070, .045], [.52, .105, .050], [.64, .118, .044], [.70, .10, .034], [.71, 0, 0]], 7);
    [[-.085, .66, .17], [-.03, .69, .22], [.03, .69, .21], [.085, .66, .16]].forEach(([x, y, l], i) => { const e = x * 1.7; tubo([x, y, .0], [e, y + l * .75, .035], .028, .022, 5); tubo([e, y + l * .75, .035], [e * 1.05, y + l * 1.15, .15], .022, .016, 5); tubo([e * 1.05, y + l * 1.15, .15], [e, y + l * 1.02, .27], .016, .002, 5); });
    tubo([.09, .53, .0], [.20, .62, .06], .032, .024, 5); tubo([.20, .62, .06], [.21, .72, .15], .024, .003, 5); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
/* o: {eixo:[x,y,z], alt, larg, dur, modo:'nasce'|'cai'|'surge'|'anda', ang, tempo (queda/ida, s), dist (m), atraso} */
function g3Solido(J, tipo, idioma, x, y, z, o){
  const G = g3(J); if (!G) return; const T = THREE; let S0 = G.solidos[tipo];
  if (!S0){ const f = g3Forma(T, tipo), g = new T.InstancedBufferGeometry(), L = Math.max(2, Math.round(G3_SOLIDO[tipo] * (J.leve ? .6 : 1))), A = {}; g.setAttribute('position', f.attributes.position); g.setAttribute('normal', f.attributes.normal);
    for (const k of ['origem', 'eixo', 'cfg', 'ext']){ const a = A[k] = new T.InstancedBufferAttribute(new Float32Array(L * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0;
    const m = new T.Mesh(g, G.matSolido); m.name = 'Golpe ' + tipo; m.frustumCulled = false; m.visible = false; J.cena.add(m); S0 = G.solidos[tipo] = {o:m, A, L, i:0, fim:0, sujo:false}; }
  if (tipo === 'cristal' && z < J.h.z - 1.2) o = Object.assign({}, o, {alt:(o.alt || 1) * .55, larg:(o.larg || .3) * .7});   /* perto da câmera fica baixo: nada tapa a luta */
  if (tipo === 'escudo' && (o.eixo && o.eixo[2] < -.15 || z < J.h.z - .8)) o = Object.assign({}, o, {alt:o.alt * .62, larg:o.larg * .62, dur:o.dur * .6});
  const i = S0.i, e = o.eixo || [0, 1, 0], t0 = G.t + (o.atraso || 0), md = {nasce:0, cai:1, surge:2, anda:3}[o.modo || 'nasce']; S0.i = (i + 1) % S0.L;
  S0.A.origem.setXYZW(i, x, y, z, t0); S0.A.eixo.setXYZW(i, e[0], e[1], e[2], o.alt || 1); S0.A.cfg.setXYZW(i, o.larg || .3, o.dur || 1, g3Idx(idioma), o.veio || 1); S0.A.ext.setXYZW(i, md, o.ang || 0, o.tempo || .16, o.dist || 0);
  S0.fim = Math.max(S0.fim, t0 + (o.dur || 1)); S0.sujo = true; if (S0.o.geometry.instanceCount <= i) S0.o.geometry.instanceCount = i + 1;
}

/* ---------- passo ---------- */
function g3Passo(J, dt){
  const G = J.g3; if (!G) return; if (J.sutil){ g3Zera(G); return; }
  G.t += dt; if (G.t > 900 && G.t > G.p.fim && G.t > G.c.fim) G.t = 0, G.p.fim = G.c.fim = 0;
  G.U.tempo.value = G.t;
  for (const L of [G.p, G.c, ...Object.values(G.solidos)]){ L.o.visible = G.t < L.fim; if (!L.o.visible){ L.o.geometry.instanceCount = 0; L.i = L === G.p ? G.reserva : 0; L.fim = 0; continue; } if (L.sujo){ for (const k in L.A) L.A[k].needsUpdate = true; L.sujo = false; } }
  G.nv = 0; const cam = J.cam.position; for (const R of G.rastros){ if ((R.solto = (R.solto || 0) + dt) > .5) R.am.length = 0; if (R.am.length > 1) g3EscreveRastro(G, R, cam); }   /* arma que parou de ser lida (fim da luta) não deixa rastro preso */
  for (let i = G.fitas.length - 1; i >= 0; i--){ const f = G.fitas[i]; f.t += dt; if (f.t >= f.dur){ G.fitas.splice(i, 1); continue; } if (f.segue) f.segue(f); if (f.t >= 0) g3EscreveFita(G, f, cam); }
  G.fita.visible = G.nv > 3; if (G.fita.visible){ G.fita.geometry.setDrawRange(0, (G.nv / 2 - 1) * 6); for (const a of [G.fp, G.fa, G.fb]){ a.updateRange.count = G.nv * a.itemSize; a.needsUpdate = true; } }
  if (G.escuro || G.escuroAlvo){ G.escuroT = (G.escuroT || 0) - dt; if (G.escuroT <= 0) G.escuroAlvo = 0; G.escuro += (G.escuroAlvo - G.escuro) * Math.min(1, dt * (G.escuroAlvo ? 5 : 3.2)); if (!G.escuroAlvo && G.escuro < .01) G.escuro = 0; J.exposicaoK = 1 - G.escuro; }
  if (J.g3onda && typeof g3OndaPasso === 'function') g3OndaPasso(J, dt);
}
function g3Zera(G){ G.rastros.forEach(R => { R.am.length = 0; }); G.fitas.length = 0; G.fita.visible = G.p.o.visible = G.c.o.visible = false; for (const k in G.solidos) G.solidos[k].o.visible = false; if (G.escuro){ G.escuro = G.escuroAlvo = 0; G.J.exposicaoK = 1; } if (G.J.g3onda) G.J.g3onda.o.visible = false; }
/* a cena escurece um instante para o especial do líder */
function g3Escurece(J, k, dur){ const G = g3(J); if (!G) return; G.escuroAlvo = k; G.escuroT = dur; }

/* ---------- contato no corpo atingido ----------
   ponto = superfície do corpo onde a lâmina passou; dir = para onde a força vai (rastro da arma + empurrão) */
function g3Contato(J, H, e, ponto, dir, o = {}){
  const G = g3(J); if (!G) return false; const id = g3Nome(H), lider = H === J.h, forte = !!o.forte, A = Math.min(4, e.b.alt), piso = (e.y || 0) + .05, m = (forte ? 1 : .68) * (lider ? 1 : .72) * (.75 + A * .13);
  const corte = (d, atraso, esc = 1) => g3P(G, 'corte', id, ponto.x, ponto.y, ponto.z, {v:[d[0] * .02, d[1] * .02, d[2] * .02], tam:.62 * m * esc, dur:forte ? .2 : .14, alonga:3.6, atraso});
  if (id === 'raio'){ corte([dir[0], dir[1] + .8, dir[2]], 0, .8); g3Raio(J, [ponto.x, ponto.y, ponto.z], [e.x + dir[0] * .6, piso, e.z + dir[2] * .6], {larg:.16 * m, dur:.16, ramos:1, n:6, caos:.3}); }
  else if (id === 'crepusculo' || id === 'sombra'){ corte(dir, 0); corte([-dir[0] * .8, dir[1] + .7, -dir[2] * .8], .03, .85); }
  else corte(dir, 0);
  g3Solta(G, id, ponto, [dir[0] * .8, dir[1] * .5 + .15, dir[2] * .8], (forte ? 20 : 11) * (lider ? 1 : .5), forte ? 1.15 : .9, .55, piso);
  if (forte || lider && Math.random() < .5) g3Chao(J, G3_CHAO[id], id, e.x + dir[0] * .35, e.z + dir[2] * .35, (forte ? 1.15 : .62) * (.7 + A * .16), forte ? 1 : .55, {ang:Math.atan2(dir[0], dir[2]) + Math.PI / 2, prop:G3_CHAO[id] === 'corte' ? .16 : 1});
  return true;
}
/* estouro sem herói (inimigos, titãs, marcas de elemento): mesma família, na cor pedida */
function g3Estouro(J, pos, cor, tam, dur){
  const G = g3(J); if (!G) return false; const id = g3Cor(G, cor), n = Math.round(Math.min(14, 4 + tam * 2.6) * G.k);
  g3P(G, 'corte', id, pos.x, pos.y, pos.z, {v:[(Math.random() - .5) * .02, .012, 0], tam:Math.min(1.1, tam * .26), dur:.15, alonga:3.4});
  for (let i = 0; i < n; i++){ const a = Math.random() * 6.283, v = 2.5 + Math.random() * 2.5 + tam; g3P(G, i % 3 ? 'faisca' : 'brasa', id, pos.x, pos.y, pos.z, {v:[Math.cos(a) * v, 1 + Math.random() * v * .8, Math.sin(a) * v], tam:.09 + Math.random() * .05, dur:.28 + Math.random() * .25, grav:9, freio:2, alonga:i % 3 ? 3 : 1}); }
  return true;
}

/* ---------- ligações com o combate ---------- */
/* troca o rastro antigo (uma malha por herói) pelo do lote; cajado e cetro têm o osso da arma no topo da haste */
function g3RastrosDe(J, H, ar, rig){
  if (!rig || typeof a3Discreto === 'function' && a3Discreto()) return; const osso = rig.por.arma || rig.por.espada; if (!osso || /arco|espelho|orbe/.test(H.arma || '')) return;
  if (H.rastro && H.rastro.malha){ J.cena.remove(H.rastro.malha); H.rastro.malha.geometry.dispose(); H.rastro.malha.material.dispose(); }
  const V = a => new THREE.Vector3().fromArray(a), haste = osso.position.length() > .45, L = haste ? osso.position.clone().normalize() : V(ar && ar.lamina || HA_LAMINA), cabo = L.clone().multiplyScalar(haste ? -.75 : H.arma === 'lanca' || H.arma === 'tridente' ? .5 : .16), ponta = L.clone().multiplyScalar(haste ? .14 : 1.03);
  H.rastro = g3Rastro(J, H, osso, cabo, ponta); H.rastro2 = rig.por.arma2 ? g3Rastro(J, H, rig.por.arma2, cabo.clone(), ponta.clone()) : null;
}
function g3RastroPasso(J, H, G, ativo, tipo, dt){
  const K = H.kit, lider = H === J.h, forte = tipo === 'forte', t = H.t / G.imp; if (K.tiro && H.estado === 'golpe') ativo = t > .5 && t < 1.35; if (ativo) H.grp.updateMatrixWorld(true);
  const est = tipo === 'esp' ? (lider ? 1.55 : 1.4) : tipo === 'hab' ? (lider ? 1.75 : 1.4) : forte ? (lider ? 1.6 : 1.35) : lider ? 1.36 : 1.2, vida = (tipo === 'esp' ? .36 : tipo === 'hab' ? .28 : forte ? .27 : .18) * ({assassino:.85, tanque:1.15}[H.cls] || 1) * (H.rastroProt ? H.rastroProt.vida : 1);
  const A = H.rastro, B = H.rastro2; for (const r of [A, B]) if (r){ r.g3.estica = K.tiro ? 1 + (est - 1) * .5 : est; r.g3.brilho = lider ? 1 : .78; r.g3.largo = (tipo === 'esp' ? 1.25 : forte || tipo === 'hab' ? .95 : .62) * (lider ? 1 : .68) * (H.kit.rastroFino ? .55 : H.rastro2 ? .72 : 1); }
  if (ativo && dt > 0 && J.g3){ H.solta3 = (H.solta3 || 0) + dt; const id = g3Nome(H), m = g3Mat(id), p = A.g3.ponta, d = A.g3.dir; while (H.solta3 > .022 / J.g3.k){ H.solta3 -= .022 / J.g3.k; if (!lider && Math.random() < .5) continue; const tp = {fogo:'brasa', gelo:'floco', agua:'gota', natureza:'folha', raio:'faisca', metal:'faisca', terra:'faisca', luz:'brasa', sombra:Math.random() < .5 ? 'fumaca' : 'brasa'}[m];
    g3P(J.g3, tp, id, p.x, p.y, p.z, {v:[d[0] * 2.4 + (Math.random() - .5) * 1.6, d[1] * 2 + (Math.random() - .3) * 1.6, d[2] * 2.4 + (Math.random() - .5) * 1.6], tam:{brasa:.14, floco:.13, gota:.13, folha:.17, faisca:.08, fumaca:.6}[tp], dur:.5, grav:{gota:10, faisca:7, brasa:-1, fumaca:-.4}[tp] || 1.2, freio:2, alonga:tp === 'faisca' ? 3.4 : tp === 'gota' ? 1.7 : 1, ang:Math.random() * 6, giro:5}); } }
  const sai = H.giroSaida || H.estado !== 'golpe'; A.atualizar(ativo && (!B || sai || H.combo !== 1), dt, tipo, vida); if (B) B.atualizar(ativo && (sai || H.combo > 0), dt, tipo, vida);
}
/* a3dFx dos efeitos antigos: vira marca e fagulha na cor pedida */
function g3Troca(J, chave, cor, pos, tam, dur, o){
  const G = g3(J); if (!G) return false; if (chave === 'vfx/hades-impacto' || chave === 'vfx/neutro-explosao') return g3Estouro(J, pos, cor || 0xff9a5a, tam, dur);
  if (chave !== 'vfx/hades-corte') return false; const a = o && o.rot || 0, id = g3Cor(G, cor || 0xff6a5a); g3P(G, 'corte', id, pos.x, pos.y, pos.z, {tam:Math.min(1.5, tam * .30), dur:(dur || .25) * .8, alonga:1, ang:a + 1.571}); g3Risco(J, [pos.x - Math.cos(a) * tam * .5, pos.y - Math.sin(a) * tam * .4, pos.z], [pos.x + Math.cos(a) * tam * .5, pos.y + Math.sin(a) * tam * .4, pos.z], {idioma:id, larg:Math.min(.4, tam * .09), dur:dur || .25, varre:.04, afia:.5}); return true;
}
/* acerto de habilidade, tiro ou especial: contato no tronco, vindo do herói (ou da direção dada) */
function g3Acerta(J, H, e, dir, forte = true){
  if (!g3(J)) return false; const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) || 1, D = dir || g3n(dx / d, .22, dz / d), r = a3dRaioCorpo(e, .3) * .8; return g3Contato(J, H, e, {x:e.x - D[0] * r, y:e.y + (e.altSalto || 0) + (e.voa ? 1.2 : 0) + Math.min(e.b.alt * .55, 2.4), z:e.z - D[2] * r}, D, {forte, lider:H === J.h});
}
/* abate: o corpo solta um punhado do elemento de quem deu o golpe, na direção da força */
function g3Abate(J, H, e, dir){
  const G = g3(J); if (!G) return false; const id = g3Nome(H), a = Math.min(4.5, e.b.alt), p = {x:e.x, y:e.y + a * .5, z:e.z}, g = e.chefe || e.sub; g3Solta(G, id, p, dir, (g ? 34 : e.elite ? 24 : 17) * (H === J.h ? 1 : .7), g ? 1.4 : 1.1, .9, e.y + .04); g3Chao(J, G3_CHAO[id], id, e.x, e.z, .6 + a * .35, 1.2, {ang:Math.random() * 3, prop:G3_CHAO[id] === 'corte' ? .2 : 1}); return true;
}
/* voz: falas por momento (som.js) quando existem; senão a chamada de sempre. O aliado fala mais baixo e nunca corta o líder */
function a3dVoz(J, H, momento, antigo){
  if (typeof SOM !== 'object') return false; const lider = H === J.h; if (!SOM.falaDe) return antigo ? antigo() : false;
  if (momento === 'hab'){ if (!lider || J.tempo - (H.vozHab ?? -99) < 13) return false; H.vozHab = J.tempo; }
  return SOM.falaDe(H.k, momento, lider ? {atraso:momento === 'esp' ? .08 : 0} : {vol:.5, prioridade:false});
}

/* ---------- projéteis: fita presa ao tiro + cabeça em vaga reservada ---------- */
function g3TiroNasce(J, p){
  const G = g3(J); if (!G) return false; const id = p.g3id = g3Nome(p.de), mt = p.mat = g3Mat(p.g3id), v = G.vagas || (G.vagas = new Set()); p.vaga = -1; for (let i = 0; i < G.reserva; i++) if (!v.has(i)){ v.add(i); p.vaga = i; break; }
  p.y0 = p.de.saiDe ? p.de.saiDe.y : null; if (p.de.saiDe){ p.x += (p.de.saiDe.x - p.x) * .7; p.z += (p.de.saiDe.z - p.z) * .7; } const a = [p.x, p.y0 || 0, p.z];
  p.fita = mt === 'raio' ? g3Raio(J, a, a.slice(), {larg:.40 * p.escala, dur:.16, ramos:2, n:9, caos:.13}) : g3Risco(J, a, a.slice(), {idioma:id, larg:(p.P.flecha ? .30 : .42) * p.escala, dur:.24, varre:0, ponta:0, afia:.55, corre:1, brilho:p.de === J.h ? 1 : .8}); p.gemea = id === 'serpente' ? g3Risco(J, a, a.slice(), {idioma:id, larg:.24 * p.escala, dur:.24, varre:0, ponta:0, afia:.55, corre:1, brilho:.9}) : null; return true;
}
function g3TiroPasso(J, p, y, dt){
  const G = J.g3; if (!G || !p.fita) return y; if (p.y0 != null) y = p.y0 + (y - p.y0) * Math.min(1, p.dist / 3); const L = Math.min(p.dist, p.P.flecha ? 2.6 : 2.0) * Math.min(1.5, p.escala) + .15, id = p.g3id, e = p.escala, f = p.fita; f.a = [p.x - p.fx * L, y + (p.y0 != null ? 0 : 0), p.z - p.fz * L]; f.b = [p.x + p.fx * .25, y, p.z + p.fz * .25]; f.t = Math.min(f.t, .02); if (f.L && (p.treme = (p.treme || 0) + dt) > .035){ p.treme = 0; f.L = null; f.troca = 1; }
  if (p.vaga >= 0){ const d = {v:[p.fx * .4, 0, p.fz * .4], dur:.12, vaga:p.vaga, ang:p.t * 7}; if (id === 'gelo' || id === 'obsidiana') g3P(G, 'estilhaco', id, p.x, y, p.z, Object.assign(d, {tam:(id === 'gelo' ? .40 : .34) * e, alonga:id === 'gelo' ? 2.7 : 1.9, giro:id === 'gelo' ? 0 : 1})); else if (p.mat === 'raio') g3P(G, 'faisca', id, p.x, y, p.z, Object.assign(d, {tam:.26 * e, alonga:3.4})); else if (p.P.flecha) g3P(G, 'faisca', id, p.x, y, p.z, Object.assign(d, {tam:.16 * e, alonga:7})); else g3P(G, p.mat === 'natureza' ? 'folha' : 'orbe', id, p.x, y, p.z, Object.assign(d, {tam:(id === 'abismo' ? .88 : p.mat === 'natureza' ? .44 : .60) * e, ang:p.t * 13})); }
  if (p.gemea){ const w = p.t * 15, r = .34, sx = Math.sin(w) * r, sy = Math.cos(w) * r, q = p.gemea; f.a[0] += p.fz * -sx; f.a[1] -= sy; f.a[2] += p.fx * sx; q.a = [p.x - p.fx * L + p.fz * sx, y + sy, p.z - p.fz * L - p.fx * sx]; q.b = f.b; q.t = Math.min(q.t, .02); }
  p.solta = (p.solta || 0) + dt; if (p.solta > .03){ p.solta = 0; const tp = {gelo:'floco', agua:'gota', natureza:'folha', raio:'faisca'}[p.mat] || (p.mat === 'sombra' ? 'fumaca' : 'brasa'); g3P(G, tp, id, p.x, y, p.z, {v:[(Math.random() - .5) * 1.6 - p.fx, Math.random() * 1.2, (Math.random() - .5) * 1.6 - p.fz], tam:({fumaca:.5, folha:.17, gota:.12, floco:.15, faisca:.07}[tp] || .12) * Math.min(1.6, e), dur:.4, grav:tp === 'gota' ? 9 : .5, freio:1.5, alonga:tp === 'faisca' ? 4 : 1, ang:Math.random() * 6, giro:4}); }
  return y;
}
function g3TiroSome(J, p){ for (const f of [p.fita, p.gemea]) if (f) f.t = Math.max(f.t, .05); p.fita = p.gemea = null; if (p.vaga >= 0 && J.g3 && J.g3.vagas) J.g3.vagas.delete(p.vaga); }
/* o golpe forte dos atiradores explode no idioma de cada um */
function g3Explode(J, p, y, r){
  const G = g3(J); if (!G) return false; const id = g3Nome(p.de), k = p.de === J.h ? 1 : .75, x = p.x, z = p.z, piso = a3dChao(J, z);
  if (id === 'raio' && typeof g3Coluna === 'function') g3Coluna(J, x, z, k); else if (id === 'gelo'){ if (typeof g3Cristais === 'function') g3Cristais(J, id, x, z, Math.round(7 * G.k) + 1, 1.9 * k, {r:r * .42, dur:1}); g3Chao(J, 'geada', id, x, z, r * 1.25, 1.5); if (typeof g3Jato === 'function'){ g3Jato(J, 'fumaca', id, x, piso + .2, z, 7, {r0:.3, r1:1, fora:2, sobe:.7, freio:2, tam:1.3, dur:.7}); g3Jato(J, 'estilhaco', id, x, piso + .5, z, 14 * k, {r0:.1, r1:.5, fora:4, sobe:5, grav:13, tam:.2, dur:.65, alonga:1.7, gira:18, piso:piso + .03}); } }
  else if (typeof g3Materia === 'function' && g3Mat(id) !== 'luz') g3Materia(J, id, x, z, k * r / 2.3);
  else { g3P(G, 'orbe', id, x, y, z, {tam:r * 1.1, dur:.3}); for (let i = 0; i < 5; i++){ const a = i * 1.257 + Math.random(); g3Risco(J, [x, piso + .1, z], [x + Math.sin(a) * r * .7, piso + 1.4 + (i % 2) * .8, z + Math.cos(a) * r * .7], {idioma:id, larg:.5 * k, dur:.38, varre:.07, sobe:.8, ponta:1}); } g3Chao(J, G3_CHAO[id] === 'corte' ? 'brasas' : 'onda', id, x, z, r * 1.2, .9); if (typeof g3Jato === 'function') g3Jato(J, id === 'natureza' ? 'folha' : 'brasa', id, x, y, z, 14 * k, {r0:.1, r1:.5, fora:2.6, sobe:2.4, grav:.5, freio:1, tam:id === 'natureza' ? .22 : .15, dur:.9}); }
  return true;
}
/* aura de quem não tem invocação própria: línguas do idioma que sobem em volta do corpo */
function g3Aura(J, H, dur){ const G = g3(J); if (!G) return false; const id = g3Nome(H), n = J.leve ? 5 : 8; for (let i = 0; i < n; i++){ const a = i / n * 6.283; g3Risco(J, [H.x + Math.sin(a) * .95, H.y, H.z + Math.cos(a) * .95], [H.x + Math.sin(a + .5) * 1.35, H.y + 2.2 + (i % 3) * .5, H.z + Math.cos(a + .5) * 1.35], {idioma:id, larg:.5, dur:Math.max(.35, dur * .6), varre:.2, atraso:i % 4 * .09, sobe:.8, brilho:H === J.h ? .9 : .5}); } const m = g3Mat(id);
  if (H === J.h){ g3Chao(J, {gelo:'geada', agua:'espuma', natureza:'flor', luz:'sol', fogo:'sol', sombra:'fenda', raio:'queimado'}[m] || 'rachadura', id, H.x, H.z, 3.2, dur + .7, {atraso:.05}); if (typeof g3Jato === 'function') g3Jato(J, {gelo:'floco', agua:'gota', natureza:'folha', metal:'faisca', raio:'faisca'}[m] || 'brasa', id, H.x, H.y + .1, H.z, 34, {r0:.9, r1:3, sobe:2.6, roda:2.4, tam:m === 'natureza' ? .2 : .14, dur:.95, espalha:Math.max(.1, dur - .5), grav:m === 'agua' ? 3 : -.4}); g3Escurece(J, m === 'luz' || m === 'fogo' ? .16 : m === 'sombra' ? .5 : .28, dur + .2); }
  else g3Chao(J, 'onda', id, H.x, H.z, 2.6, .6); return true; }
