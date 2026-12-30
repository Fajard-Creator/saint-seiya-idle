// Anatomia dos colossos. Coordenadas da pintura da Caçada normalizadas para 480 × 320.
// Cada seção descreve altura, largura, profundidade, centro Z e linha da textura.
const A3_FORMAS={
  kraken:{
    face:[244,96,[[2.8,.02,.1,0,9],[2.05,2.9,1.8,0,39],[.7,4.4,2.55,0,78],
      [-.6,3.25,2.6,-.6,119],[-2.1,2,1.8,-1.2,150],[-4.6,.02,.04,-1.7,222]]],
    tronco:[242,96,[[2.6,.1,.1,0,19],[1.2,6,2.3,0,43],[-.9,6.5,2.55,0,59],[-3,5,2,0,76],[-6,3,1,0,90]]],
    olhos:[[1.12,-1.48,-3.32],[2.23,-1.01,-2.93],[2.42,-.22,-2.51]]
  },
  tifao:{
    face:[248,36,[[1.57,.05,.1,0,12],[1.12,1.46,1.1,0,20],[.3,1.68,1.53,0,31],
      [-.8,1.49,1.57,0,51],[-2.25,1.19,1.25,.1,72],[-2.85,.15,.3,.2,78]]],
    tronco:[248,92,[[2.6,1.2,1,0,55],[1.7,5.6,2.5,0,73],[.5,7.25,3,0,95],
      [-1.3,6,3.1,0,121],[-3,4.65,2.56,0,158],[-6,4.9,2.86,0,205]]],
    olhos:[[.46,.28,-1.58]]
  },
  equidna:{
    face:[258,34,[[1.88,.1,.1,0,16],[1.27,1.54,1.33,0,42],[.35,1.39,1.6,0,66],
      [-.43,1.25,1.55,0,84],[-1.36,.7,1.08,-.33,105],[-1.57,.15,.27,-.7,110]]],
    tronco:[254,83,[[2.9,1.3,1,0,99],[1.82,2,1.58,0,111],[.96,5.8,2.21,0,121],
      [-.42,5.45,2.89,0,149],[-2.45,3.32,2.25,0,183],[-5.9,5.7,3,0,214]]],
    olhos:[[.51,.19,-1.56]]
  },
  hecatonquiro:{
    face:[249,34,[[1.89,.1,.1,0,16],[1.11,1.35,1.2,0,26],[.15,1.61,1.61,0,44],
      [-1,1.44,1.6,0,69],[-2.33,.9,1,.1,93],[-2.65,.1,.2,.2,98]]],
    tronco:[247,101,[[2.7,1.3,1,0,71],[1.75,4.3,2,0,94],[.27,7.2,2.81,0,116],
      [-1.45,6.2,3,0,145],[-3.32,4.4,2.3,0,178],[-6,4.15,2.6,0,224]]],
    olhos:[[.58,.28,-1.56]]
  },
  /* moldes r6: esqueleto para o corpo de IA (o torno fica invisível; ver A3_CORPO_IA) */
  encelado:{
    face:[249,34,[[1.89,.1,.1,0,16],[1.11,1.35,1.2,0,26],[.15,1.61,1.61,0,44],
      [-1,1.44,1.6,0,69],[-2.33,.9,1,.1,93],[-2.65,.1,.2,.2,98]]],
    tronco:[247,101,[[2.7,1.3,1,0,71],[1.75,4.3,2,0,94],[.27,7.2,2.81,0,116],
      [-1.45,6.2,3,0,145],[-3.32,4.4,2.3,0,178],[-6,4.15,2.6,0,224]]],
    olhos:[]
  },
  cronos:{
    face:[249,34,[[1.89,.1,.1,0,16],[1.11,1.35,1.2,0,26],[.15,1.61,1.61,0,44],
      [-1,1.44,1.6,0,69],[-2.33,.9,1,.1,93],[-2.65,.1,.2,.2,98]]],
    tronco:[247,101,[[2.7,1.3,1,0,71],[1.75,4.3,2,0,94],[.27,7.2,2.81,0,116],
      [-1.45,6.2,3,0,145],[-3.32,4.4,2.3,0,178],[-6,4.15,2.6,0,224]]],
    olhos:[]
  }
};
async function a3ArteCacada(tema){
  if(tema&&typeof t3Carregar==='function'){const t3=await t3Carregar(tema.id);if(t3)return {t3};}   /* v1.50: corpo inteiro esculpido (titas3d.js); sem ele, os corpos antigos */
  if(!tema||!A3_FORMAS[tema.id])return null;
  const img=new Image();
  img.src='assets/titas/'+tema.id+'.webp';
  try{await img.decode();}catch{ return null; }
  const IA=A3_CORPO_IA[tema.id];
  if(IA)try{   /* moldes r3/r4: corpo de IA (pintura recortada + forma); se faltar, fica o torno */
    const c=new Image();c.src='assets/titas/'+tema.id+'-corpo.webp';
    await Promise.all([c.decode(),IA.modelo()||typeof loadScript!=='function'?0:loadScript('js/data/modelo-'+tema.id+'.js')]);
    if(IA.modelo())img.corpo=c;
  }catch{}
  return img;
}
/* moldes r3/r4: corpos de IA dos titãs da Caçada (forma do Hunyuan local + pintura recortada do Wan local). esc/pos =
   tamanho e encaixe no torno (ajuste visual); modelo() lê a constante do js/data/modelo-<id>.js quando já carregou */
const A3_CORPO_IA={
  kraken:{esc:5.6,pos:[0,-5.2,-.4],modelo:()=>typeof MODELO_KRAKEN==='object'?MODELO_KRAKEN:null},
  tifao:{esc:5.4,pos:[0,-4.6,-.4],modelo:()=>typeof MODELO_TIFAO==='object'?MODELO_TIFAO:null},
  equidna:{esc:5.4,pos:[0,-4.6,-.4],modelo:()=>typeof MODELO_EQUIDNA==='object'?MODELO_EQUIDNA:null},   /* moldes r5 */
  hecatonquiro:{esc:6.4,pos:[0,-6.4,-.4],modelo:()=>typeof MODELO_HECATONQUIRO==='object'?MODELO_HECATONQUIRO:null},   /* moldes r5: as cabeças extras do torno somem com o material */
  encelado:{esc:5.8,pos:[0,-7.2,-.4],modelo:()=>typeof MODELO_ENCELADO==='object'?MODELO_ENCELADO:null},
  cronos:{esc:6.4,pos:[0,-7.6,-.4],modelo:()=>typeof MODELO_CRONOS==='object'?MODELO_CRONOS:null}   /* moldes r6 */
};
function a3CorpoCacada(J,S,T){
  const id=S.tema.atlas,forma=A3_FORMAS[id],mar=id==='kraken';
  const mapa=new T.Texture(J.arteCacada||J.atlasSolar);
  mapa.needsUpdate=true;
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{mapa:{value:mapa},ferida:S.liga.uniforms.golpe,poder:S.carga,
      luz:{value:new T.Color(S.tema.cor)}},
    vertexShader:`varying vec3 N,V,Po,No;varying vec2 st;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;V=-p.xyz;st=uv;Po=position;No=normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`uniform sampler2D mapa;uniform float ferida,poder;uniform vec3 luz;
      varying vec3 N,V,Po,No;varying vec2 st;
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        if(dot(n,v)<0.)n=-n;
        vec3 l=normalize(vec3(-.43,.66,.61));
        float aro=pow(1.-max(0.,dot(n,v)),3.);
        vec3 n0=normalize(No);
        // A frente do torno olha para +z (espaço do objeto). De lado a pintura estica; atrás ela repetia o rosto.
        float lat=smoothstep(.35,.9,abs(n0.x))*(1.-smoothstep(.55,.95,abs(n0.y)));
        float atras=smoothstep(.05,.6,-n0.z);
        vec3 c=texture2D(mapa,st,3.6*max(lat,atras)).rgb;
        vec2 stL=vec2(st.x+Po.z*.026*sign(n0.x)+.23*atras,st.y+.04*atras);   // atrás: o grão vem de outra parte da pintura (nunca o rosto)
        float grao=dot(texture2D(mapa,stL).rgb,vec3(.3,.59,.11))/max(.04,dot(texture2D(mapa,stL,4.).rgb,vec3(.3,.59,.11)));
        c*=mix(1.,clamp(grao,.55,1.6),.8*max(lat,atras));
        c=mix(c,c*.62+luz*.03,atras*.6);
        c*=.92+.47*max(0.,dot(l,n));
        c+=luz*(aro*.34+.14*poder)+ferida*vec3(.135,.072,.042);
        gl_FragColor=vec4(c,1.);
      }`
  });
  function corpo(pai,[cx,larg,perfil],face){
    const {faixa,montar}=a3Escultura(T,S);
    const raio=Math.max(...perfil.map(p=>p[1]));
    faixa(64,48,(u,v)=>{
      const t=v*(perfil.length-1),i=Math.min(perfil.length-2,Math.floor(t));
      const [y,w,h,z,py]=perfil[i].map((b,j)=>{
        const a=perfil[Math.max(0,i-1)][j],c=perfil[i+1][j],d=perfil[Math.min(perfil.length-1,i+2)][j];
        const k=t-i;
        return b+.5*k*(c-a+k*(2*a-5*b+4*c-d+k*(3*(b-c)+d-a)));
      });
      const a=(u-.5)*Math.PI*2,x=Math.sin(a)*w,c=Math.cos(a),f=Math.max(0,c);
      const nariz=face?(mar?.84:.38)*Math.exp(-x*x*(mar?1:9)-y*y*.9):0;
      const nervo=mar?.14*Math.cos(12*a+v*4):face?0:.23*Math.sin(v*20)*Math.cos(3*a);
      return [x,y,z-h*c-(nariz+nervo)*f,(cx-larg*x/raio)*1254/480,py*1254/320];
    });
    const mesh=montar(pai,false);
    mesh.material=material;mesh.name=id+(face?' · crânio':' · tórax');
    return mesh;
  }
  S.torso=corpo(S.raiz,forma.tronco,false);
  S.cabeca=corpo(S.torso,forma.face,true);
  S.forma=forma;
  if(mar)S.cabeca.scale.set(1.33,1.4,1.23);
  else if(id==='hecatonquiro')S.cabeca.scale.setScalar(1.24);
  else S.cabeca.scale.setScalar(1.14);
  /* moldes r3: Kraken com corpo de IA (forma do Hunyuan local + pintura recortada do Wan local, projetada pelo
     materialMonstro com as vistas do giro). O torno fica invisível como esqueleto: olhos, selo, tentáculos e
     ferida continuam presos a ele. Sem o modelo (ou sem monstros3d), fica o torno de antes. */
  const IA=A3_CORPO_IA[id],ck=IA&&J.arteCacada&&J.arteCacada.corpo&&typeof materialMonstro==='function'&&typeof decodificarModeloIA==='function'?J.arteCacada.corpo:null;
  if(ck){
    const M=IA.modelo(),g=decodificarModeloIA(T,M);
    g.userData.caixa=new T.Box3(new T.Vector3(...M.caixa[0]),new T.Vector3(...M.caixa[1]));
    const tx=new T.Texture(typeof m3EspalharCor==='function'?m3EspalharCor(ck):ck);tx.encoding=T.sRGBEncoding;tx.needsUpdate=true;
    const V=J.tex&&typeof m3Vistas==='function'?m3Vistas(J,id,g):null;
    const k=new T.Mesh(g,materialMonstro(T,tx,caixaDaVista(ck,true),g.userData.caixa,V));
    k.name=id+' · corpo IA';k.castShadow=true;k.rotation.y=Math.PI;
    k.scale.setScalar(IA.esc);k.position.set(...IA.pos);
    S.torso.add(k);S.corpoIA=k;material.visible=false;   /* tronco, crânio e ombros do torno somem; os filhos ficam */
    S.forma={...forma,olhos:[]};   /* os olhos já vêm acesos na pintura; os halos do torno boiavam em volta do bico */
  }
  // Arcos dos ombros cobrem a inserção dos apêndices no peito.
  for(const lado of [-1,1]){
    const ombro=new T.Mesh(new T.SphereGeometry(1,24,16),material);
    const uv=ombro.geometry.attributes.uv,p=ombro.geometry.attributes.position;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(forma.tronco[0]-lado*63-19*p.getX(i))/480,
      1-((mar?67:id==='equidna'?131:102)-17*p.getY(i))/320);
    ombro.position.set(lado*5.5,.12,0);ombro.scale.set(2.16,1.83,2.42);
    S.torso.add(ombro);
  }
  S.apendices=[];
  const {oval,fita,por,lote}=a3Forja(T);
  const tubo=(c,p,r)=>{
    const curva=new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v)));
    const g=new T.TubeGeometry(curva,24,1,10,false),pos=g.attributes.position;
    for(let j=0;j<=24;j++){
      const ponto=curva.getPointAt(j/24),k=r*(1-.98*Math.pow(j/24,1.65))*(1+.055*Math.cos(j*2.5));
      for(let i=0;i<=10;i++){
        const n=j*11+i;
        pos.setXYZ(n,ponto.x+(pos.getX(n)-ponto.x)*k,ponto.y+(pos.getY(n)-ponto.y)*k,ponto.z+(pos.getZ(n)-ponto.z)*k);
      }
    }
    g.computeVertexNormals();por(g,c);
  };
  for(const d of [-1,1]){
    if(mar){
      for(let k=0;k<3;k++)fita(0x273342,[[0,-.2+k*.48,-3.23+.18*k,.035],[d*1.9,.32+k*.45,-2.36+.1*k,.12],[d*(4.95-.38*k),.99+k*.42,-.16,.01]]);
      for(let k=0;k<11;k++){
        const x=.22+.153*k,y=-3.94+.172*k;
        fita(0xd2a672,[[d*x,y,-2.33-.054*k,.095],[d*(x-.23),y-.38,-2.55-.06*k,0]]);
      }
    }else if(id==='tifao'||id==='equidna'){
      const cor=id==='tifao'?0x361317:0x936738;
      tubo(cor,[[d*1.1,.81,0],[d*2.1,1.24,.2],[d*2.18,2.12,0],[d*1.65,2.87,-.24]],.41);
      tubo(cor,[[d*.44,1.05,-.73],[d*.83,1.81,-.66],[d*.61,2.53,-.32]],.26);
      if(id==='equidna')for(let i=0;i<5;i++)
        tubo(0x221625,[[d*1.1,.86,.4],[d*(1.6+.25*i),.24,.45],[d*(2.6+i*.38),-1.46+i*.42,.62],[d*(3.4+i*.5),-3+i*.73,.15]],.32);
    }
  }
  if(id!=='hecatonquiro'){const lc=lote(S.liga,S.cabeca);if(ck)lc.visible=false;}   /* moldes r3: faixas e dentes do torno saem com o corpo de IA */
  for(const d of [-1,1]){
    if(id==='hecatonquiro'){
      for(let i=0;i<2;i++){
        const rosto=new T.Mesh(S.cabeca.geometry,material);
        rosto.position.set(d*(2.59+i*2.02),2.85-i*.72,-1.16+i*.4);
        rosto.scale.setScalar(.89-i*.12);rosto.rotation.y=-d*(.36+i*.26);
        S.torso.add(rosto);S.apendices.push(rosto);
      }
      continue;
    }
    if(id==='encelado'||id==='cronos')continue;   /* moldes r6: sem tubos de serpente nos ombros */
    for(let k=0;k<(mar?4:3);k++){
      const fogo=id==='tifao',x=d*(3.55+1.65*k),h=5.2-1.5*k+(d>0?.3:0);
      const cor=mar?(ck?0x2b1d2e:0x0b313c):fogo?(ck?0x3a1a12:0x521611):0x17202b;
      tubo(cor,[[0,0,0],[d*.8,2,.4],[d*1.9,h,.1],[d*3.6,h+.6,-.7],[d*4,h-.5,-1.2],[d*3.2,h-1.1,-1.6]],mar?.84:.58);
      if(fogo){
        // As mandíbulas das serpentes cercam os chifres centrais.
        oval(cor,d*3.99,h+.27,-.92,1.03,.44,.52,-d*.26);
        oval(cor,d*3.96,h-.32,-.92,.85,.2,.37,-d*.46);
        oval(0xffbf30,d*4.16,h+.29,-1.41,.115,.065,.09);
        fita(0xffdb97,[[d*4.65,h+.05,-1.23,.11],[d*4.59,h-.39,-1.24,0]]);
      }
      const o=lote(S.liga,S.torso);
      o.position.set(x*.83,-.4-k*.38,1.6);
      o.scale.set(1+.12*k,1.12+(k%2)*.23,1);
      S.apendices.push(o);
    }
  }
}
// O tentáculo termina no mesmo ponto que o selo de vulnerabilidade.
// O braço inteiro se curva entre a raiz, o cotovelo e o alvo da marca.
function a3Tentaculo(T,S,d){
  const g=new T.BufferGeometry(),idx=[],cores=[],an=16,N=36;
  const pos=new T.BufferAttribute(new Float32Array((N+1)*an*3),3);
  const nor=new T.BufferAttribute(new Float32Array(pos.array.length),3);
  for(let j=0;j<=N;j++)for(let i=0;i<an;i++){
    const a=j*an+i,b=j*an+(i+1)%an;
    if(j)idx.push(a-an,a,b,b,b-an,a-an);
    const c=new T.Color(i===3||i===5?j%2?0xa27064:0x38282e:i===4?0x492b31:0x09202a);
    cores.push(c.r,c.g,c.b);
  }
  g.setIndex(idx);g.setAttribute('position',pos);g.setAttribute('normal',nor);
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  const pele=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:29,specular:0x356575});
  const tubo=new T.Mesh(g,pele);
  tubo.frustumCulled=false;S.raiz.add(tubo);
  const mao=new T.Group();S.raiz.add(mao);
  const ombro=new T.Vector3(),cotovelo=ombro.clone(),pulso=ombro.clone();
  const curva=new T.QuadraticBezierCurve3(ombro,cotovelo,pulso);
  const p=ombro.clone(),u=p.clone(),v=p.clone(),w=p.clone(),eixo=p.clone();
  function mover(t,livre){
    eixo.set(0,1,0);
    const gancho=livre*(3.8+.56*Math.sin(t*1.64+d));
    for(let j=0;j<=N;j++){
      const k=j/N;
      curva.getPoint(k,p);
      w.subVectors(cotovelo,ombro).multiplyScalar(1-k).addScaledVector(u.subVectors(pulso,cotovelo),k).normalize();
      // A ponta curva para dentro quando o tentáculo está livre.
      const arco=Math.max(0,(k-.57)/.43);
      p.y+=gancho*arco*arco;
      p.x-=d*gancho*.57*arco**4;
      w.y+=gancho*arco*.26;w.x-=d*gancho*.27*arco**3;w.normalize();
      if(Math.abs(w.dot(eixo))>.99)eixo.set(1,0,0);
      u.crossVectors(eixo,w).normalize();v.crossVectors(w,u).normalize();eixo.copy(v);
      p.y+=.41*Math.sin(k*7+t*2+d)*Math.sin(k*Math.PI);
      const raio=(1.69-1.29*k+.09*Math.sin(18*k+t))*Math.min(1,(1-k)*9);
      for(let i=0;i<an;i++){
        const ang=i*Math.PI/8,a=Math.cos(ang),b=Math.sin(ang);
        const r=raio*((i===3||i===5)&&j%2?1.24:1);
        const x=u.x*a+v.x*b,y=u.y*a+v.y*b,z=u.z*a+v.z*b;
        pos.setXYZ(j*an+i,p.x+r*x,p.y+r*y,p.z+r*z);
        nor.setXYZ(j*an+i,x,y,z);
      }
    }
    pos.needsUpdate=nor.needsUpdate=true;
  }
  return {d,ombro,cotovelo,pulso,mao,tubo,mover,dedos(){}};
}
