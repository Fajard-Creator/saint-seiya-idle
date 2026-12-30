/* =========================================================
   ASCENSÃO 3D · CINEMA (v1.50) — a imagem final da Ascensão.
   A cena é desenhada com luz de verdade (alvo HDR, sem limite em 1) e um passe só monta o quadro:
   brilho em cascata, exposição, curva de cor que mantém a saturação, sombras e luzes tingidas pelo domínio,
   nitidez, borda suave, vinheta e o tranco de impacto (cor que separa e zoom borrado por um instante).
   · Feito para celular: alvo de 4 bytes por pixel quando a placa aceita, brilho a partir de 1/4 da tela,
     uma leitura extra por pixel no caminho comum. A resolução dinâmica continua mandando no custo.
   · Sem HDR na placa (ou com `S.settings.a3Cinema === false`) a Ascensão desenha direto na tela, como antes.
   · Shader novo da cena deve terminar com `#include <tonemapping_fragment>` e `#include <encodings_fragment>`:
     assim ele escreve cor linear aqui e cor pronta no caminho antigo. Quem não tem isso é adaptado por cineAdotar.
   ========================================================= */
const CINE = {
  niveis:{baixa:{brilho:3, msaa:0, suave:0}, media:{brilho:4, msaa:0, suave:1}, alta:{brilho:5, msaa:0, suave:1}, ultra:{brilho:5, msaa:4, suave:0}},
  limiar:1.0, joelho:.55, forca:.62, espalha:.72, nitidez:.34, vinheta:.30, grao:.012,
  /* cor por domínio: sombra e luz são multiplicadores suaves; o contraste gira em torno do cinza médio */
  cor:{
    padrao:{sombra:[.92, .95, 1.10], luz:[1.06, 1.0, .93], sat:1.10, contraste:1.07, brilho:1},
    cronos:{sombra:[.96, .94, 1.06], luz:[1.09, 1.02, .86], sat:1.06, contraste:1.09, brilho:.95},
    tifao:{sombra:[.98, .88, .98], luz:[1.10, .97, .86], sat:1.14, contraste:1.12, brilho:1.15},
    kraken:{sombra:[.80, .98, 1.12], luz:[.94, 1.05, 1.05], sat:1.10, contraste:1.10, brilho:1.05},
    encelado:{sombra:[.96, .88, .96], luz:[1.12, .97, .84], sat:1.14, contraste:1.13, brilho:1.2},
    equidna:{sombra:[.90, .90, 1.14], luz:[1.03, 1.0, 1.04], sat:1.12, contraste:1.10, brilho:1.1},
    hecatonquiro:{sombra:[.86, .92, 1.16], luz:[1.0, 1.02, 1.08], sat:1.04, contraste:1.12, brilho:1.05},
  },
};
/* curva de Uchimura (Gran Turismo): preto firme, meio-tom fiel, luz que satura sem virar branco chapado */
const CINE_CURVA = `
  vec3 curva(vec3 x){
    const float P=1.0, a=1.0, m=0.20, l=0.38, c=1.28;
    float l0=((P-m)*l)/a, S0=m+l0, S1=m+a*l0, C2=(a*P)/(P-S1), CP=-C2/P;
    vec3 w0=1.0-smoothstep(0.0,m,x), w2=step(m+l0,x), w1=1.0-w0-w2;
    return m*pow(max(x,0.0)/m,vec3(c))*w0+(m+a*(x-m))*w1+(P-(P-S1)*exp(CP*(x-S0)))*w2;
  }`;
/* o caminho de volta, para pinturas que já vêm com a cor final (céu, panorama, cartões) */
const CINE_VOLTA = `
  vec3 cineVolta(vec3 c){
    vec3 y=pow(clamp(c,0.0,4.0),vec3(2.2)), x=y;
    x=mix(x,0.20*pow(max(y,1e-5)/0.20,vec3(1.0/1.28)),1.0-smoothstep(0.02,0.20,y));
    vec3 alto=0.504-0.496*log(max(1.0-(min(y,vec3(0.985))-0.504)/0.496,0.02));
    x=mix(x,alto,step(0.504,y));
    return x*step(y,vec3(1.0))+(alto+(y-1.0)*1.6)*(1.0-step(y,vec3(1.0)));
  }`;

function cineCriar(J, T){
  const r = J.r, gl = r.getContext();
  if (S.settings && S.settings.a3Cinema === false) return null;
  if (typeof WebGL2RenderingContext !== 'function' || !(gl instanceof WebGL2RenderingContext)) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  gl.getExtension('OES_texture_float_linear');
  /* 4 bytes por pixel (R11F_G11F_B10F) quando a placa aceita como alvo; senão 8 (RGBA16F) */
  const testa = (interno, formato) => {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, interno, 4, 4, 0, formato, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteFramebuffer(f); gl.deleteTexture(t);
    return ok;
  };
  const leve = testa(gl.R11F_G11F_B10F, gl.RGB);
  if (!leve && !testa(gl.RGBA16F, gl.RGBA)) return null;
  const alvo = (w, h, fundo, amostras) => {
    const o = {minFilter:T.LinearFilter, magFilter:T.LinearFilter, type:T.HalfFloatType, format:T.RGBAFormat, depthBuffer:!!fundo, stencilBuffer:false, generateMipmaps:false};
    if (amostras){ const a = new T.WebGLMultisampleRenderTarget(w, h, o); a.samples = amostras; return a; }
    const a = new T.WebGLRenderTarget(w, h, o);
    if (leve){   /* o r128 só cria alvos RGBA; a mesma textura é refeita aqui no formato de 4 bytes */
      r.setRenderTarget(a); const tx = r.properties.get(a.texture).__webglTexture;
      r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, w, h, 0, gl.RGB, gl.HALF_FLOAT, null);
      r.state.bindTexture(gl.TEXTURE_2D, null); r.setRenderTarget(null);
    }
    return a;
  };
  const cena = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const tela = new T.Mesh(g, null); tela.frustumCulled = false; cena.add(tela);
  const VS = 'varying vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const passe = (fs, uniforms, defines = {}) => new T.ShaderMaterial({vertexShader:VS, fragmentShader:'varying vec2 vU;\n' + fs, uniforms, defines, depthTest:false, depthWrite:false, toneMapped:false});
  /* separa o que passa do limiar (com média que segura pontos solitários, senão o brilho cintila) */
  const separa = passe(`uniform sampler2D t; uniform vec2 px; uniform vec2 lim;
    vec3 pega(vec2 o){ vec3 c = min(texture2D(t, vU + o * px).rgb, vec3(24.0)); float b = max(c.r, max(c.g, c.b));
      float s = clamp(b - lim.x + lim.y, 0.0, 2.0 * lim.y); s = s * s / (4.0 * lim.y + 1e-4);
      c *= max(s, b - lim.x) / max(b, 1e-4); return c / (1.0 + max(c.r, max(c.g, c.b))); }
    void main(){ vec3 c = (pega(vec2(-1.0,-1.0)) + pega(vec2(1.0,-1.0)) + pega(vec2(-1.0,1.0)) + pega(vec2(1.0,1.0))) * .25;
      gl_FragColor = vec4(c / max(1.0 - max(c.r, max(c.g, c.b)), .04), 1.0); }`, {t:{value:null}, px:{value:new T.Vector2()}, lim:{value:new T.Vector2(CINE.limiar, CINE.joelho)}});
  const desce = passe(`uniform sampler2D t; uniform vec2 px;
    void main(){ vec3 c = texture2D(t, vU).rgb * 4.0; c += texture2D(t, vU + px * vec2(-1.0,-1.0)).rgb + texture2D(t, vU + px * vec2(1.0,-1.0)).rgb + texture2D(t, vU + px * vec2(-1.0,1.0)).rgb + texture2D(t, vU + px * vec2(1.0,1.0)).rgb;
      gl_FragColor = vec4(c / 8.0, 1.0); }`, {t:{value:null}, px:{value:new T.Vector2()}});
  const sobe = passe(`uniform sampler2D t; uniform sampler2D base; uniform vec2 px; uniform float k;
    void main(){ vec3 c = texture2D(t, vU + px * vec2(-1.0,0.0)).rgb + texture2D(t, vU + px * vec2(1.0,0.0)).rgb + texture2D(t, vU + px * vec2(0.0,-1.0)).rgb + texture2D(t, vU + px * vec2(0.0,1.0)).rgb;
      c = c * .15 + (texture2D(t, vU + px * vec2(-.7,-.7)).rgb + texture2D(t, vU + px * vec2(.7,-.7)).rgb + texture2D(t, vU + px * vec2(-.7,.7)).rgb + texture2D(t, vU + px * vec2(.7,.7)).rgb) * .10;
      gl_FragColor = vec4(texture2D(base, vU).rgb + c * k, 1.0); }`, {t:{value:null}, base:{value:null}, px:{value:new T.Vector2()}, k:{value:CINE.espalha}});
  const U = {t:{value:null}, b:{value:null}, px:{value:new T.Vector2()}, exposicao:{value:1}, forca:{value:CINE.forca}, nitidez:{value:CINE.nitidez},
    sombra:{value:new T.Vector3(1, 1, 1)}, luz:{value:new T.Vector3(1, 1, 1)}, sat:{value:1}, contraste:{value:1}, vinheta:{value:CINE.vinheta}, tempo:{value:0},
    golpe:{value:0}, foco:{value:new T.Vector2(.5, .5)}, clarao:{value:new T.Vector3()}, dessat:{value:0}};
  const final = passe(`uniform sampler2D t; uniform sampler2D b; uniform vec2 px, foco; uniform float exposicao, forca, nitidez, sat, contraste, vinheta, tempo, golpe, dessat; uniform vec3 sombra, luz, clarao;
    ${CINE_CURVA}
    float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
    vec3 ve(vec2 u){ return texture2D(t, u).rgb; }
    void main(){
      vec3 c;
      vec2 u = vU, para = foco - vU;
      if (golpe > .004){   /* impacto: a imagem corre para o ponto do golpe e as cores se separam um instante */
        vec2 d = para * golpe * .062; float r2 = min(1.0, dot(para, para) * 3.0);
        c = vec3(0.0); float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * .25;
        for (int i = 0; i < 5; i++){ float q = float(i) * .2 + jit; vec3 s = ve(u + d * q * r2); c += s; }
        c *= .2; vec2 x = para * golpe * .006 * r2; c.r = mix(c.r, ve(u - x).r, .6); c.b = mix(c.b, ve(u + x).b, .6);
      } else {
        c = ve(u);
        #ifdef SUAVE
          /* borda suave (FXAA curto) e nitidez no mesmo conjunto de quatro vizinhos */
          vec3 n = ve(u + vec2(0.0, px.y)), s = ve(u - vec2(0.0, px.y)), e = ve(u + vec2(px.x, 0.0)), o = ve(u - vec2(px.x, 0.0));
          float lc = sqrt(lum(c)), ln = sqrt(lum(n)), ls = sqrt(lum(s)), le = sqrt(lum(e)), lo = sqrt(lum(o));
          float mn = min(lc, min(min(ln, ls), min(le, lo))), mx = max(lc, max(max(ln, ls), max(le, lo))), faixa = mx - mn;
          float borda = smoothstep(.06, .22, faixa / (mx + .05));
          vec2 dir = vec2(abs(ln - ls) >= abs(le - lo) ? 1.0 : 0.0, abs(ln - ls) >= abs(le - lo) ? 0.0 : 1.0) * px;
          vec3 liso = (ve(u + dir * .75) + ve(u - dir * .75)) * .5;
          vec3 media = (n + s + e + o) * .25;
          c = mix(max(c + (c - media) * nitidez * (1.0 - borda), min(c, media) * .6), liso, borda * .55);
        #endif
      }
      c += texture2D(b, vU).rgb * forca;
      c = c * exposicao + clarao;
      float l = lum(c);
      c *= mix(sombra, luz, smoothstep(.02, .75, l));
      c = max(mix(vec3(l), c, sat * (1.0 - dessat)), 0.0);
      c = pow(c / .18, vec3(contraste)) * .18;
      vec2 v = (vU - .5) * vec2(1.05, .95); c *= 1.0 - vinheta * smoothstep(.10, .62, dot(v, v) * 1.7);
      c = curva(c);
      c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - .055, step(.0031308, c));
      float gr = fract(sin(dot(gl_FragCoord.xy + tempo * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - .5;
      gl_FragColor = vec4(c + gr * ${CINE.grao.toFixed(4)}, 1.0);
    }`, U);
  const K = {T, r, alvo, cena, cam, tela, separa, desce, sobe, final, U, leve, rt:null, cadeia:[], W:0, H:0, nivel:'', golpe:0, clarao:new T.Vector3(), corDom:null};
  r.toneMapping = T.NoToneMapping;
  J.cine3 = K;
  J.desenhar = dt => cineDesenhar(J, K, dt);
  return K;
}
function cineTamanho(J, K){
  const cv = K.r.domElement, W = Math.max(8, cv.width), H = Math.max(8, cv.height), nivel = CINE.niveis[J.graf] ? J.graf : J.leve ? 'baixa' : 'media';
  if (W === K.W && H === K.H && nivel === K.nivel && K.rt) return;
  const N = (typeof J!=='undefined'&&J.movel&&(nivel==='alta'||nivel==='ultra'))?{...CINE.niveis[nivel],brilho:3}:CINE.niveis[nivel];
  if (K.rt) K.rt.dispose(); K.cadeia.forEach(c => { c.a.dispose(); c.b.dispose(); });
  K.W = W; K.H = H; K.nivel = nivel;
  K.rt = K.alvo(W, H, true, J.movel ? 0 : N.msaa || (nivel === 'alta' ? 4 : 0));
  K.cadeia = []; let w = W >> 2, h = H >> 2;
  for (let i = 0; i < N.brilho && w > 7 && h > 7; i++){ K.cadeia.push({a:K.alvo(w, h), b:K.alvo(w, h), w, h}); w >>= 1; h >>= 1; }
  const suave = N.suave && !K.rt.isWebGLMultisampleRenderTarget;
  if (!!K.final.defines.SUAVE !== !!suave){ if (suave) K.final.defines.SUAVE = 1; else delete K.final.defines.SUAVE; K.final.needsUpdate = true; }
}
function cinePasse(K, mat, destino){ K.tela.material = mat; K.r.setRenderTarget(destino); K.r.render(K.cena, K.cam); }
/* impacto do golpe: v = 0..1; ponto do mundo (opcional) para onde a imagem corre; cor do clarão (opcional) */
function cineImpacto(J, v, ponto, cor){
  const K = J.cine3; if (!K || J.sutil) return;
  K.golpe = Math.max(K.golpe, Math.min(1, v));
  if (ponto){ const p = (K.aux || (K.aux = new K.T.Vector3())).copy(ponto).project(J.cam); if (p.z < 1) K.U.foco.value.set(Math.max(0, Math.min(1, p.x * .5 + .5)), Math.max(0, Math.min(1, p.y * .5 + .5))); }
  else K.U.foco.value.set(.5, .5);
  if (cor != null){ const c = (K.corAux || (K.corAux = new K.T.Color())).setHex(cor).convertSRGBToLinear(); K.clarao.set(c.r, c.g, c.b).multiplyScalar(.22 * v); }
}
function cineDesenhar(J, K, dt = 0){
  const r = K.r, U = K.U;
  cineTamanho(J, K);
  if (!(J.adotar > 0)){ cineAdotar(J); J.adotar = 24; } else J.adotar--;
  r.info.autoReset = false; r.info.reset();   /* a contagem do quadro soma a cena e os passes */
  const sombraAuto = r.shadowMap.autoUpdate;
  r.setRenderTarget(K.rt); r.render(J.cena, J.cam);
  r.shadowMap.autoUpdate = false;   /* os passes da tela não refazem a sombra */
  let fonte = K.rt.texture;
  const C = K.cadeia;
  if (C.length){
    K.separa.uniforms.t.value = fonte; K.separa.uniforms.px.value.set(1 / K.W, 1 / K.H); cinePasse(K, K.separa, C[0].a);
    for (let i = 1; i < C.length; i++){ K.desce.uniforms.t.value = C[i - 1].a.texture; K.desce.uniforms.px.value.set(1 / C[i - 1].w, 1 / C[i - 1].h); cinePasse(K, K.desce, C[i].a); }
    let topo = C[C.length - 1].a;
    for (let i = C.length - 2; i >= 0; i--){ const u = K.sobe.uniforms; u.t.value = topo.texture; u.base.value = C[i].a.texture; u.px.value.set(1.6 / C[i + 1].w, 1.6 / C[i + 1].h); cinePasse(K, K.sobe, C[i].b); topo = C[i].b; }
    U.b.value = topo.texture;
  }
  const id = J.dominioTema && J.dominioTema.id || J.colosso && J.colosso.id, G = CINE.cor[id] || CINE.cor.padrao;
  if (K.corDom !== G){ K.corDom = G; U.sombra.value.set(...G.sombra); U.luz.value.set(...G.luz); U.sat.value = G.sat; U.contraste.value = G.contraste; }
  K.golpe *= Math.exp(-dt * 13); if (K.golpe < .004) K.golpe = 0;
  K.clarao.multiplyScalar(Math.exp(-dt * 12));
  const lento = J.lento > 0 && !J.sutil ? 1 : 0; K.lento = (K.lento || 0) + (lento - (K.lento || 0)) * Math.min(1, dt * 9);
  U.t.value = fonte; U.px.value.set(1 / K.W, 1 / K.H); U.golpe.value = K.golpe; U.clarao.value.copy(K.clarao);
  U.exposicao.value = r.toneMappingExposure * (J.exposicaoK || 1); U.forca.value = CINE.forca * G.brilho; U.dessat.value = K.lento * .45;
  U.vinheta.value = CINE.vinheta + K.lento * .25; U.tempo.value = (U.tempo.value + dt) % 7;
  cinePasse(K, K.final, null);
  r.shadowMap.autoUpdate = sombraAuto; r.info.autoReset = true;
}
/* pinturas e shaders que escrevem a cor pronta da tela passam a escrever a luz equivalente */
function cineAdotar(J){
  if (!J.cine3) return;
  J.cena.traverse(o => { const l = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of l){
      if (m.userData.cine) continue; m.userData.cine = 1;
      if (m.isRawShaderMaterial || !m.isShaderMaterial || /tonemapping_fragment|cineVolta/.test(m.fragmentShader)) continue;
      const f = m.fragmentShader, i = f.lastIndexOf('}');
      m.fragmentShader = CINE_VOLTA + '\n' + f.slice(0, i) + '\n  gl_FragColor.rgb = cineVolta(gl_FragColor.rgb);\n}' + f.slice(i + 1); m.needsUpdate = true;
    } });
}
function cineSoltar(J){
  const K = J.cine3; if (!K) return;
  if (K.rt) K.rt.dispose(); K.cadeia.forEach(c => { c.a.dispose(); c.b.dispose(); });
  [K.separa, K.desce, K.sobe, K.final].forEach(m => m.dispose()); K.tela.geometry.dispose(); J.cine3 = null;
}
