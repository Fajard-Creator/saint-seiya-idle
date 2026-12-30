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
  // Filtrar a direção da pintura sem deslocar a superfície ou os ossos.
  // Normais opostas (ex. interior da capa) não atravessam a dobra.
  const norm=g.attributes.normal.array, guia=norm.slice(), soma=new Float32Array(norm.length);
  for(let passo=0;passo<3;passo++){
    soma.set(guia);
    for(let i=0;i<idx.length;i+=3){
      for(let j=0;j<3;j++){
        const a=3*idx[i+j],b=3*idx[i+(j+1)%3];
        const f=Math.max(0,guia[a]*guia[b]+guia[a+1]*guia[b+1]+guia[a+2]*guia[b+2]);
        for(let c=0;c<3;c++){
          soma[a+c]+=f*guia[b+c];
          soma[b+c]+=f*guia[a+c];
        }
      }
    }
    for(let i=0;i<norm.length;i+=3){
      const k=1/(Math.hypot(soma[i],soma[i+1],soma[i+2])||1);
      for(let c=0;c<3;c++)guia[i+c]=soma[i+c]*k;
    }
  }
  for(let i=0;i<norm.length;i++)norm[i]=norm[i]*.36+guia[i]*.64;
  g.normalizeNormals();
  g.setAttribute('nor0', new T.BufferAttribute(guia,3));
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
  const m = new T.MeshStandardMaterial({roughness:.62, metalness:.18, side:T.DoubleSide, shadowSide:T.BackSide});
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
vec4 amostra(sampler2D t, vec4 c, float u, float v){ vec2 uvArte=vec2(mix(c.x,c.z,u),1.-mix(c.y,c.w,1.-v));
#ifdef TRINDADE
 return texture2D(t,uvArte,.82);
#else
 return texture2D(t,uvArte,1.05);
#endif
}
/* o fundo das vistas não é pintura: perde peso e a vista vizinha assume. Vistas antigas: fundo BRANCO (todo pixel quase
   branco sai, até tecido claro); v0.21.1: fundo TRANSPARENTE (a roupa branca fica) */
float vale(vec4 c){ return uAlfa > 0.5 ? smoothstep(0.3, 0.9, c.a) : 1.0 - smoothstep(0.84, 0.96, min(c.r, min(c.g, c.b))); }
` + sh.fragmentShader.replace('#include <map_fragment>', `
  vec3 s = (vP0 - bMin) / (bMax - bMin); vec3 n = normalize(vN0);
  // Nas figuras pequenas, estabilizar a escolha da vista na área do torso.
  #ifndef TRINDADE
    float longe=smoothstep(3.,8.,length(vViewPosition));
    vec3 eixo=vec3((s.x-.5)*1.2,.04,(s.z-.5)*2.);
    n=normalize(n*(1.-.52*longe)+eixo*longe*1.65);
  #endif
  vec4 cF = amostra(tFrente, cFrente, s.x, s.y), cC = amostra(tCostas, cCostas, 1.0 - s.x, s.y), cE = amostra(tEsq, cEsq, 1.0 - s.z, s.y), cD = amostra(tDir, cDir, s.z, s.y);
  vec4 wq = (pow(max(vec4(n.z, -n.z, n.x, -n.x), 0.0), vec4(4.2)) + 0.002) * vec4(vale(cF), vale(cC), vale(cE), vale(cD)) + 1e-5;   /* transição curta entre vistas: evita "rosto duplo" */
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
  #ifdef TRINDADE
    // Pintura em faixas no espaço da textura. A rampa preserva os frisos finos.
    float zona=1.-smoothstep(.79,.87,s.y);
    float valor=max(max(cor.r,cor.g),cor.b);
    float base=.046+.38*valor+.16*smoothstep(.16,.23,valor)+.21*smoothstep(.38,.48,valor)+.22*smoothstep(.64,.74,valor);
    vec3 pigmento=mix(vec3(valor),cor.rgb,1.18);
    cor.rgb=mix(cor.rgb,clamp(pigmento*base/max(.07,valor),0.,1.),zona*.84);
  #endif
  diffuseColor.rgb *= sRGBToLinear(vec4(cor.rgb, 1.0)).rgb;   /* as vistas estão em sRGB */`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
    #ifndef TRINDADE
      // Contraluz de entardecer e preenchimento das sombras da pintura.
      vec3 olhar=normalize(vViewPosition);
      float borda=1.-clamp(abs(dot(normal,olhar)),0.,1.);
      float recorte=smoothstep(.24,.92,borda)*smoothstep(-.52,.72,dot(normal,vec3(-.61,.73,.29)));
      float brilho=max(cor.r,max(cor.g,cor.b));
      vec3 tinta=diffuseColor.rgb*(.74+.31*smoothstep(-.45,.65,normal.y));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,tinta+totalEmissiveRadiance,.38+.31*longe);
      gl_FragColor.rgb+=vec3(1.,.58,.27)*recorte*(.085+.24*brilho)*(1.-.7*smoothstep(4.,9.,length(vViewPosition)));
    #endif
    #ifdef TRINDADE
      // Luz de recorte em espaço de câmera e tinta na silhueta, sem outro passe.
      // Suaviza as faixas de luz quando cada pixel cobre várias dobras.
      float longe=smoothstep(4.,9.,length(vViewPosition));
      float sol=dot(normal,vec3(-.46,.74,.49));
      float perfil=abs(dot(normal,normalize(vViewPosition)));
      float faixa=.24*longe;
      float luz=.52+.53*smoothstep(-.12-faixa,-.045+faixa,sol)+.24*smoothstep(.48-faixa,.54+faixa,sol);
      vec3 pintura=diffuseColor.rgb*luz+min(totalEmissiveRadiance,vec3(.23));
      vec3 lit=mix(gl_FragColor.rgb,pintura,.72*zona);
      lit/=1.+.45*max(0.,max(lit.r,max(lit.g,lit.b))-.74);
      float metal=smoothstep(.19,.48,valor)*zona;
      float reflexo=smoothstep(.72,.78,sol)*(1.-smoothstep(.8,.87,sol));
      lit+=(1.-.78*longe)*vec3(.68,.82,1.)*(.32*reflexo*metal+.19*(1.-smoothstep(.15,.34,perfil))*zona);
      gl_FragColor.rgb=mix(vec3(.004,.004,.015),lit,mix(smoothstep(.038,.135,perfil),1.,.85*longe));
    #endif
    #include <tonemapping_fragment>`);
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
    a3Armadura(T,mesh,'hades');
  } else mesh = new T.Mesh(g, mat);
  mesh.castShadow = true;
  return mesh;
}

// Uma malha adicional por herói, ligada ao mesmo esqueleto. A roupa original
// cobre o forro inclusive quando as placas se afastam na corrida e na esquiva.
function a3Armadura(T,mesh,k){
  const {ossos,por,esq}=mesh.userData.rig;
  const [base,metal,friso,joia]={
    poseidon:[0x091825,0x126277,0xb4ced2,0x20dad3],
    zeus:[0x231a30,0xa56c29,0xffda88,0xdcefff],
    perseu:[0x211623,0x794333,0xf7bf76,0xc33938],
    panaceia:[0x1a3440,0x518579,0xead99e,0x62edbd],
    hercules:[0x251509,0x864824,0xd3944f,0xffb636],
    hades:[0x0c0715,0x37213e,0xa99aaf,0xb41d47]
  }[k];
  const pos=[],cores=[],ids=[],pesos=[],idx=[],v=new T.Vector3(),c=new T.Color();
  const N=20;
  const perfil={hades:[1,3],zeus:[1,3],poseidon:[1,3],panaceia:[.63,0],perseu:[.87,2],hercules:[1.12,0]}[k];
  function placa(osso,aneis){
    const b=ossos.indexOf(osso),ini=pos.length/3;
    aneis.forEach(([x,y,z,rx,rz,cor,pico=0],j)=>{
      for(let i=0;i<N;i++){
        const a=2*Math.PI*i/N,f=Math.cos(a),l=Math.sin(a);
        const ombro=osso.name.startsWith('braco'),h=k==='hades';
        const centro=h?0:ombro?-.095:osso.name.startsWith('coxa')?-.09+y*(-.08):-.059;
        const r=ombro ? .87*perfil[0] : .77*perfil[0];
        v.set(x+r*rx*l,y+pico*Math.max(0,f)**5+(ombro&&j>0?.042*Math.pow(Math.abs(l),5):0),z+centro+r*rz*f).applyMatrix4(osso.matrixWorld);
        pos.push(v.x,v.y,v.z);ids.push(b,0,0,0);pesos.push(1,0,0,0);
        c.setHex(cor).convertSRGBToLinear().multiplyScalar(.76+.24*f);
        cores.push(c.r,c.g,c.b);
        const u=ini+j*N+i,w=ini+j*N+(i+1)%N;
        if(j)idx.push(u-N,u,w,w,w-N,u-N);
      }
    });
  }
  for(const [lado,d] of [['E',1],['D',-1]]){
    const coxa=por['coxa'+lado],canela=por['canela'+lado],pe=por['pe'+lado];
    const segmento=(b,prox,perfil)=>placa(b,perfil.map(([t,r,cor,p=0])=>{
      const a=prox.position;return [a.x*t,a.y*t,a.z*t,r,r*1.13,cor,p];
    }));
    segmento(coxa,canela,[[-.04,.065,base],[.24,.087,base],[.74,.074,base],[1.09,.06,base],[1.13,.001,base]]);
    segmento(canela,pe,[[-.19,.002,base],[-.095,.077,friso,.065],[-.055,.085,metal,.055],
      [.08,.089,metal,.012],[.12,.092,friso,-.064],[.15,.089,metal,-.065],
      [.28,.085,metal,-.058],[.30,.086,friso,-.059],[.32,.083,metal,-.059],[.36,.083,metal,-.034],[.71,.057,base],[.8,.062,friso,-.024],[.83,.064,metal,-.024],
      [1.04,.053,base],[1.11,.001,base]]);
    placa(pe,[[0,.058,0,.048,.055,base],[0,.01,.026,.059,.096,metal],[0,-.036,.05,.064,.121,base],[0,-.044,.05,.001,.001,base]]);
    // Ombreiras sobrepostas com borda de luz e remate no lado externo.
    for(let j=0;j<2;j++){
      const h=.071-.052*j;
      placa(por['braco'+lado],[[.045*d,h+.051,0,.015,.018,base],
        [.065*d,h,.007,.131,.138,metal],[.085*d,h-.035,.007,.15,.154,metal,-.036],
        [.092*d,h-.042,.007,.155,.159,friso,-.039],[.096*d,h-.055,.007,.155,.157,friso,-.04],
        [.09*d,h-.06,.007,.139,.143,base,-.04]]);
    }
    // Nervuras da concha, penas do céu e lâminas das asas acompanham o ombro.
    const mar=k==='poseidon',ceu=k==='zeus';
    for(let j=0;j<perfil[1];j++){
      const z=(j-1)*.065;
      const ponta=mar?.19+.034*j:ceu?.26-.027*j:.23+.02*j;
      const topo=mar?.146-.035*j:ceu?.078-.044*j:.205-.043*j;
      placa(por['braco'+lado],[
        [ponta*d,topo,z-.05,.002,.002,friso],
        [(ponta-.035)*d,topo-.037,z-.025,.026,.023,friso],
        [.158*d,.025-.035*j,z,.046,.044,metal],
        [.134*d,-.035-.027*j,z,.043,.041,base]]);
    }
    placa(por['braco'+lado],[[.146*d,.117,0,.001,.001,friso],[.141*d,.015,0,.035,.054,joia],
      [.151*d,-.029,0,.05,.081,metal],[.142*d,-.057,0,.054,.093,base]]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(pesos,4));
  g.setIndex(idx);g.computeVertexNormals();
  const uv=[];
  for(let i=0;i<pos.length;i+=3)uv.push(pos[i]*1.8+pos[i+2]*1.2,pos[i+1]*1.6);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=new T.MeshStandardMaterial({skinning:true,vertexColors:true,side:T.DoubleSide,roughness:.34,metalness:.47,
    normalMap:auroraRelevo(T),normalScale:new T.Vector2(.42,.42)});
  // Sombras frias e brilho em lâmina nas ombreiras e grevas.
  m.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
      float l=dot(normal,vec3(-.46,.74,.49));
      float borda=abs(dot(normal,normalize(vViewPosition)));
      vec3 esmalte=diffuseColor.rgb*(.48+.62*smoothstep(-.09,.01,l)+.32*smoothstep(.45,.49,l));
      float faixa=smoothstep(.61,.67,l)*(1.-smoothstep(.71,.76,l));
      gl_FragColor.rgb=mix(vec3(.005,.003,.011),mix(gl_FragColor.rgb,esmalte,.71)+vec3(.55,.61,.71)*faixa,smoothstep(.04,.16,borda));
      #include <tonemapping_fragment>`);
  };
  const a=new T.SkinnedMesh(g,m);a.name='armadura-'+k;a.bind(esq,mesh.bindMatrix);a.frustumCulled=false;mesh.add(a);
  mesh.material.side=T.DoubleSide;
  mesh.material.defines={...mesh.material.defines,TRINDADE:1};
}
