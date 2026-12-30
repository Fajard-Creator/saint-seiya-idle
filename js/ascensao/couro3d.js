/* =========================================================
   ASCENSÃO 3D · COURO (v1.50) — o material das criaturas esculpidas.
   Uma textura de cor (já com a oclusão assada) e uma de relevo: RG = normal, B = brasa (olhos, veias, runas).
   · Molhado: reflexo do céu e do chão pela direção do olhar, sem mapa de ambiente.
   · Some por pontilhado (tapar o herói) e por cinza (morte), sem trocar para transparente: nada pisca nem perde a sombra.
   · Com partes (Hidra): cada cabeça tem olho, veia, ferida e palidez próprios, num vetor só.
   ========================================================= */
const A3_COURO_CEU = {ceu:[.42,.46,.62], chao:[.20,.13,.10], sol:[1.0,.72,.45]};
function a3Couro(T, o){
  const m = new T.MeshPhongMaterial({map:o.cor, shininess:o.brilho || 42, specular:o.especular == null ? 0x4a4e48 : o.especular, side:o.lados ? T.DoubleSide : T.FrontSide});
  m.skinning = o.skinning !== false;
  const U = {tRel:{value:o.relevo}, uRel:{value:o.forca || 1}, uMolha:{value:o.molha == null ? .5 : o.molha}, uOp:{value:1}, uFuro:{value:o.furo || new T.Vector4(0, 0, 1, 1e6)}, uCinza:{value:0},
    uBrasa:{value:new T.Color(o.brasa == null ? 0xffffff : o.brasa)}, uBrasaK:{value:0}, uOlhoCor:{value:new T.Color(o.olho == null ? 0xffffff : o.olho)}, uFlash:{value:new T.Vector4(1, .8, .6, 0)}, uBorda:{value:new T.Color(o.borda == null ? 0x2c3a52 : o.borda)},
    uTinta:{value:new T.Color(1, 1, 1)}, uDom:{value:new T.Vector4(0, 0, 0, 0)}, uAlt:{value:1 / (o.alt || 2)}, uCeu:{value:new T.Color(...A3_COURO_CEU.ceu)}, uChao:{value:new T.Color(...A3_COURO_CEU.chao)}, uFimCor:{value:new T.Color(o.fim == null ? 0xff8a30 : o.fim)}};
  if (o.lustro) m.defines = {A3_LUSTRO:1};
  if (o.partes){ U.uCab = {value:Array.from({length:8}, () => new T.Vector4())}; U.uDor = {value:new Float32Array(8)}; }
  m.userData.U = U; m.userData.couro = true;
  m.customProgramCacheKey = () => 'a3couro' + (o.partes ? 1 : 0) + (o.lustro ? 'L' : '');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = (o.partes ? 'attribute vec2 aCab; uniform vec4 uCab[8]; uniform float uDor[8]; varying vec4 vCab; varying float vTipo,vDor;\n' : '') + 'varying vec3 vCouro;\n#ifdef A3_LUSTRO\nattribute float aLustro; varying float vLustro;\n#endif\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCouro=position;\n#ifdef A3_LUSTRO\n vLustro=aLustro;\n#endif' +
      (o.partes ? '\n vCab=uCab[int(aCab.x+.5)]; vTipo=aCab.y; vDor=uDor[int(aCab.x+.5)];' : ''));
    sh.fragmentShader = (o.partes ? 'varying vec4 vCab; varying float vTipo,vDor;\n' : '#define vDor 0.\n') + `varying vec3 vCouro;
#ifdef A3_LUSTRO
varying float vLustro;
#else
#define vLustro 0.
#endif
uniform sampler2D tRel; uniform float uRel,uMolha,uOp,uCinza,uBrasaK; uniform vec3 uBrasa,uOlhoCor,uBorda,uTinta,uCeu,uChao,uFimCor; uniform vec4 uFlash,uDom,uFuro; uniform float uAlt;
float a3Grade(vec2 p){ p=floor(mod(p,4.)); float a=mod(p.x+p.y*2.,4.), b=mod(floor(p.x*.5)+floor(p.y*.5)*2.,4.); return (a*4.+b+.5)/16.; }
` + sh.fragmentShader
      .replace('#include <uv_pars_fragment>', `#include <uv_pars_fragment>
vec3 a3Relevo(vec3 P,vec3 N,vec3 m,float fd){
  vec3 q0=dFdx(P),q1=dFdy(P); vec2 s0=dFdx(vUv),s1=dFdy(vUv); vec3 a=cross(q1,N),b=cross(N,q0),t=a*s0.x+b*s1.x,c=a*s0.y+b*s1.y;
  float d=max(dot(t,t),dot(c,c)),e=d==0.?0.:fd*inversesqrt(d); return normalize(t*(m.x*e)+c*(m.y*e)+N*m.z); }
`)
      .replace('#include <map_fragment>', `
  float corte=0.;
  /* só abre um furo suave em volta do líder, e só no que está à frente dele: o resto do bicho continua inteiro */
  if(uOp<.995 && vViewPosition.z<uFuro.w){ float furo=smoothstep(.45,1.2,distance(gl_FragCoord.xy,uFuro.xy)/uFuro.z); if(mix(uOp,1.,furo)<a3Grade(gl_FragCoord.xy)) discard; }
  if(uCinza>.001){ vec3 q=vCouro*5.; float n=.5+.22*sin(q.x*1.7+sin(q.y*2.3)*1.4)+.22*sin(q.y*2.9+sin(q.z*1.9)*1.3)+.12*sin(q.z*6.1+q.x*4.7); corte=uCinza*1.16-n; if(corte>0.) discard; corte=smoothstep(-.13,0.,corte); }
  vec4 rel=texture2D(tRel,vUv); vec4 cor=mapTexelToLinear(texture2D(map,vUv));
  float sulco=clamp(dot(cor.rgb,vec3(.33))*9.,0.,1.);
  vec3 couroDom=vec3(0.);
  if(uDom.w>.01){ vec3 q=vCouro*uAlt*9.; float n=.5+.25*sin(q.x*2.1+sin(q.y*1.7+q.z)*1.6)+.25*sin(q.z*2.7-q.y*1.9+sin(q.x*2.3)), t=uDom.w*smoothstep(.62,.02,vCouro.y*uAlt+n*.34-.12);   /* o elemento do domínio sobe pelas pernas */
    cor.rgb=mix(cor.rgb,(dot(cor.rgb,vec3(.33))*1.5+.03)*uDom.rgb,t*.8); couroDom=uDom.rgb*smoothstep(.055,.0,abs(n-.5))*t*t*1.7; }
  diffuseColor.rgb*=cor.rgb*uTinta;` + (o.partes ? `
  float pele=1.-step(.5,vTipo);
  { float q=vUv.x*61.+vUv.y*37., r=vUv.x*23.-vUv.y*58., g=abs(fract(q*.31+.13*sin(r*.9))-.5), t=smoothstep(.17*vCab.z,.0,g-.02)*smoothstep(.15,.8,sin(r*.42+1.)*.5+.5)*pele*step(.02,vCab.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.006,.012),t*min(1.,vCab.z*1.6)); sulco=mix(sulco,1.,t); }
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.16,.2,.13),vCab.w*pele);` : ''))
      .replace('#include <specularmap_fragment>', 'float specularStrength=sulco;')
      .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
  material.specularColor=mix(specular,cor.rgb*1.5,vLustro); material.diffuseColor*=1.-.58*vLustro;`)
      .replace('#include <normal_fragment_maps>', `
  { vec3 mn=vec3((rel.xy*2.-1.)*uRel,0.); mn.z=sqrt(max(.04,1.-dot(mn.xy,mn.xy))); normal=a3Relevo(-vViewPosition,normal,mn,gl_FrontFacing?1.:-1.); }`)
      .replace('#include <emissivemap_fragment>', o.partes ? `
  totalEmissiveRadiance+=rel.b*rel.b*mix(uBrasa*vCab.y,uOlhoCor*vCab.x,step(.5,vTipo)*step(vTipo,1.5));` : `
  totalEmissiveRadiance+=rel.b*rel.b*uBrasa*uBrasaK+couroDom;`)
      .replace('#include <tonemapping_fragment>', `
  { vec3 V=normalize(vViewPosition),up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),R=reflect(-V,normal); float nv=clamp(dot(normal,V),0.,1.),f=1.-nv; f*=f; f=.05+.95*f*f*(1.-nv);
    float h=dot(R,up)*.5+.5; vec3 amb=mix(uChao,uCeu,smoothstep(.3,.72,h)); amb+=uCeu*1.6*smoothstep(.86,.98,h);
    gl_FragColor.rgb+=amb*mix(vec3(f*uMolha),cor.rgb*(.72+3.*f),vLustro)*sulco;
    gl_FragColor.rgb+=uBorda*pow(1.-nv,3.)*(.35+.65*smoothstep(-.2,.7,dot(normal,up)))*sulco;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,uFlash.rgb*(.35+.9*pow(1.-nv,1.5)),max(uFlash.a,vDor));
    gl_FragColor.rgb+=uFimCor*corte*corte*3.; }
  #include <tonemapping_fragment>`);
  };
  return m;
}
/* onde o líder está na tela (pixels do quadro), que tamanho tem e a que distância da câmera: uma conta por quadro para todos */
function a3Furo(J){
  const F = J.furo || (J.furo = new THREE.Vector4(0, 0, 1, 1e6)); if (J.furoT === J.tempo || !J.h || !J.cam) return F; J.furoT = J.tempo;
  const v = J.furoV || (J.furoV = new THREE.Vector3()), s = J.furoS || (J.furoS = new THREE.Vector2()), H = J.h; J.r.getDrawingBufferSize(s); v.set(H.x, (H.y || 0) + 1.05, H.z); const d = Math.max(.6, v.distanceTo(J.cam.position)); v.project(J.cam);
  return F.set((v.x * .5 + .5) * s.x, (v.y * .5 + .5) * s.y, 1.55 * s.y / (2 * Math.tan(J.cam.fov * Math.PI / 360) * d), d - .25);
}
/* baixa um arquivo de criatura sem disputar o tempo-limite dos arquivos essenciais (45 s; se passar, fica o corpo antigo) */
function a3CouroScript(src){
  if (typeof KLEOS_V !== 'undefined' && KLEOS_V && !/\?/.test(src)) src += '?v=' + KLEOS_V;
  return new Promise((ok, no) => { const s = document.createElement('script'), fim = setTimeout(() => { s.remove(); no(new Error('tempo esgotado: ' + src)); }, 45000); s.src = src; s.async = true; s.onload = () => { clearTimeout(fim); ok(); }; s.onerror = () => { clearTimeout(fim); no(new Error(src)); }; document.head.appendChild(s); });
}
/* textura embutida (data:) decodificada antes de aparecer na luta; vale também por file:// */
function a3CouroTex(T, src, srgb){
  return new Promise((ok, erro) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; i.onerror = () => erro(new Error('textura')); i.src = src; });
}
function a3CouroNumeros(b, Tipo){ const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Tipo(u.buffer); }
