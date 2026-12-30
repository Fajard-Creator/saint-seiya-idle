// Hipérion emerge do abismo. Coordenadas locais em metros, olhando para -Z.
// Cada segmento móvel usa uma única malha, inclusive as filigranas e as juntas.
// O mesmo carregador local dos heróis funciona tanto no HTML avulso como no site.
// Guarde apenas o carregamento do script. A imagem decodificada pertence à partida.
// v0.73: um atlas por colosso de domínio (tema.atlas); o do Hipérion continua em hiperion.js.
const a3AtlasCarga={};
async function a3CarregarAtlasSolar(tema){
  const id=(tema&&tema.atlas)||'hiperion';
  if(typeof t3Carregar==='function'&&await t3Carregar(id))return null;   /* v1.50: o titã esculpido traz as próprias texturas */
  if(!a3AtlasCarga[id]){
    a3AtlasCarga[id]=loadScript('js/data/herois3d/'+(id==='hiperion'?'hiperion':'tita-'+id)+'.js').catch(erro=>{
      a3AtlasCarga[id]=null;
      throw erro;
    });
  }
  await a3AtlasCarga[id];
  const imagem=new Image();
  imagem.src=id==='hiperion'?A3_SOL_ATLAS:window.A3_ATLAS[id];
  await imagem.decode();
  return imagem;
}
function a3Forja(T){
  const pecas=[],I=new T.Matrix4();
  const por=(g,c,x=0,y=0,z=0,rz=0,rx=0,ry=0)=>{
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
    pecas.push({g,m,cor:new T.Color(c)});
  };
  function oval(c,x,y,z,w,h,d,ang=0,n=12){
    por(new T.SphereGeometry(1,n,Math.ceil(n*.63)).scale(w,h,d),c,x,y,z,ang);
  }
  function aro(c,x,y,z,r,d,rx=0,n=36){
    por(new T.TorusGeometry(r,d,5,n),c,x,y,z,0,rx);
  }
  // Nervura de seção losangular variável com aresta central para reflexo.
  function fita(c,pontos,prof=.55){
    const p=[],idx=[];
    for(let i=0;i<pontos.length;i++){
      const [x,y,z,r]=pontos[i],a=pontos[Math.max(0,i-1)],b=pontos[Math.min(pontos.length-1,i+1)];
      const theta=Math.atan2(b[1]-a[1],b[0]-a[0]),dx=Math.sin(theta)*r,dy=-Math.cos(theta)*r;
      p.push(x+dx,y+dy,z,x,y,z-r*prof,x-dx,y-dy,z,x,y,z+r*prof);
      if(i)for(let j=0;j<4;j++){
        const m=4*i+j,k=4*i+(j+1)%4;
        idx.push(m-4,k-4,m,k-4,k,m);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
    pecas.push({g,cor:new T.Color(c),m:I,plano:true});
  }
  function lote(mat,pai){
    const o=new T.Mesh(a3dJuntar(T,pecas),mat);
    pecas.length=0;pai.add(o);return o;
  }
  return {por,oval,aro,fita,lote};
}
function a3Liga(T,S){
  // Luz rasante, reflexos de lava e abrasão em coordenadas da peça.
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{calor:{value:0},golpe:{value:0}},
    vertexShader:`attribute vec3 color;
      varying vec3 co,N,P,L;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;P=p.xyz;L=position;co=color;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 co,N,P,L;uniform float calor,golpe;
    void main(){
      vec3 v=normalize(-P),n=normalize(N);
      if(dot(n,v)<0.)n=-n;
      vec3 l=normalize(vec3(-.63,.77,.29)),h=normalize(v+l);
      float luz=max(0.,dot(l,n)),f=1.-max(0.,dot(n,v));
      float metal=smoothstep(.045,.46,co.r);
      float a=fract(52.982*fract(dot(floor(L.xy*123.+L.z*51.),vec2(.06711,.00584))));
      float r=dot(n,normalize(vec3(.83,.1,.53)));
      vec3 base=sqrt(co)*(.17+.76*luz+.083*a+.118*n.y);
      vec3 fogo=mix(${a3TemaVec(S.tema,'q','vec3(1.,.38,.068)')},${a3TemaVec(S.tema,'f','vec3(1.,.105,.015)')},calor);
      float brilho=pow(max(0.,dot(n,h)),31.)+pow(max(0.,r),32.)*.5;
      base+=mix(vec3(.22,.20,.26),vec3(1.,.83,.49),metal)*brilho*(.62+.45*a);
      base+=fogo*(pow(f,2.6)*(.72+metal*.85)+max(0.,-n.y)*.18+.16*golpe);
      base+=vec3(.16,.14,.21)*max(0.,n.x)*max(0.,n.y);
      if(co.r>.99&&co.g>.46)base+=fogo*(.95+calor)+vec3(.25,.18,.06);
      gl_FragColor=vec4(base,1.);
    }`
  });
  S.liga=mat;return mat;
}
// Malhas indexadas. Os pontos de referência são medidos no atlas de 1254 px.
// O relevo é construído uma vez, sem amostrar imagens na CPU durante a luta.
function a3Escultura(T,S){
  const pos=[],uv=[],idx=[];
  function faixa(nx,ny,amostra){
    const inicio=pos.length/3;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const [x,y,z,u,v]=amostra(i/nx,j/ny);
      pos.push(x,y,z);uv.push(u/1254,1-v/1254);
      if(i&&j){
        const a=inicio+j*(nx+1)+i,b=a-nx-1;
        idx.push(b-1,a-1,b,b,a-1,a);
      }
    }
  }
  function montar(pai,recorte){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx.slice());g.computeVertexNormals();
    const o=new T.Mesh(g,recorte?S.fios:S.forjado);
    pai.add(o);pos.length=uv.length=idx.length=0;return o;
  }
  return {faixa,montar,posicao:()=>pos.length/3};
}
function a3MetalSolar(J,S,T){
  const mapa=S.mapa=new T.Texture(J.atlasSolar);
  mapa.needsUpdate=true;
  S.pulso={value:0};
  S.carga={value:0};
  S.rugido={value:0};
  function acabamento(fios){
    return new T.ShaderMaterial({
      side:T.DoubleSide,extensions:{derivatives:true},
      uniforms:{rugido:S.rugido,carga:S.carga,tempoSolar:S.pulso,mapa:{value:mapa},calor:S.liga.uniforms.calor,golpe:S.liga.uniforms.golpe},
      vertexShader:`uniform float tempoSolar,rugido;
        attribute vec2 maxilar;
        varying float garganta; varying vec2 st; varying vec3 n,v;
        void main(){
          st=uv; n=normalMatrix*normal;
          vec3 local=position;
          garganta=maxilar.y*rugido;
          local.y-=maxilar.x*rugido*.38;
          local.z+=rugido*(maxilar.x*.14+maxilar.y*.39);
          // Só as extremidades da juba. As raízes ficam fixas no crânio.
          ${fios?`if(uv.y>.51){
            float onda=tempoSolar*2.54-local.y*3.+local.x*1.48;
            float ponta=smoothstep(1.7,4.2,abs(local.x));
            local.y+=ponta*.18*sin(onda);
            local.z+=ponta*.29*cos(onda);
          }`:''}
          vec4 p=modelViewMatrix*vec4(local,1.);
          v=-p.xyz;gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`varying float garganta;uniform sampler2D mapa;uniform float calor,golpe,carga,tempoSolar;
        varying vec2 st; varying vec3 n,v;
        void main(){
          vec3 c=texture2D(mapa,st).rgb;
          ${fios?'if(max(c.r,max(c.g,c.b))<.106)discard;':''}
          vec3 N=normalize(n),V=normalize(v);
          // Gradiente da pedra no espaço de tela para relevo sob luz rasante.
          float altura=dot(c,vec3(.42,.46,.12));
          vec2 relevo=vec2(dFdx(altura),dFdy(altura));
          N=normalize(N+sign(dot(N,V))*vec3(clamp(relevo,-.16,.16)*.89,0.));
          if(dot(N,V)<0.)N=-N;
          vec3 luz=normalize(vec3(-.65,.73,.48));
          float k=dot(N,luz),r=1.-max(0.,dot(V,N));
          float metal=smoothstep(.32,.86,c.r);
          float reflexo=pow(max(0.,dot(N,normalize(luz+V))),26.);
          vec3 sol=mix(${a3TemaVec(S.tema,'q','vec3(1.,.55,.18)')},${a3TemaVec(S.tema,'f','vec3(1.,.23,.064)')},calor);
          vec3 cor=c*(.68+.5*k)+vec3(.065,.082,.12)*max(0.,N.x);
          cor+=sol*(.29*r*r*r+.1*max(0.,-N.y)+.12*golpe);
          cor+=metal*(reflexo*.34*vec3(1.,.91,.76)+calor*.18*sol);
          float fenda=${S.tema&&S.tema.q?'smoothstep(.87,1.,max(c.r,max(c.g,c.b)))*smoothstep(.35,.7,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))':'smoothstep(.87,1.,c.r)*(1.-smoothstep(.39,.89,c.b))'};
          // Pulso de luz nos veios de pedra e reflexo frio no contorno.
          float onda=.5+.5*sin(tempoSolar*5.-st.y*29.+st.x*8.);
          float veio=${S.tema&&S.tema.q?'smoothstep(.22,.55,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))*smoothstep(.5,.88,max(c.r,max(c.g,c.b)))':'smoothstep(.2,.55,c.r-c.b)*smoothstep(.57,.89,c.r)'};
          cor+=sol*(fenda*(.24+.76*calor)+veio*(.08*onda+carga*(.26+.53*onda)));
          cor+=vec3(.19,.24,.32)*r*r*max(0.,N.y-N.x*.5);
          cor+=${a3TemaVec(S.tema,'b','vec3(1.,.68,.28)')}*(.38+carga*.46)*r*r;
          cor+=${a3TemaVec(S.tema,'b','vec3(1.,.82,.43)')}*veio*veio*(.16+.22*onda+.44*carga);
          cor+=sol*max(0.,-N.y)*.13*metal;
          ${S.tema?.atlas==='encelado'&&!fios?`
          // Veios fixos na pele. Só o calor pulsa ao antecipar o golpe.
          vec2 p=st*vec2(31.,21.);
          p+=.26*sin(p.yx*3.1)+.09*sin(p.yx*8.7);
          float veios=abs(sin(p.x+sin(p.y*1.6))+.48*sin(p.y*2.3));
          float crosta=(1.-smoothstep(.025,.155,veios))*smoothstep(.04,.25,st.y);
          float magma=max(crosta*.84,smoothstep(.12,.48,c.r-c.b));
          cor+=vec3(1.,.21,.025)*magma*(.48+.31*onda+.55*carga+.25*calor);
          `:''}
          if(garganta>.001){
            // Arcadas esculpidas na superfície interna, ancoradas nas UV da boca.
            vec2 boca=(st*vec2(1254.,-1254.)+vec2(-634.,937.5))/vec2(81.,5.1);
            float x=abs(boca.x),y=boca.y;
            vec3 fundo=vec3(.089,.029,.018)+vec3(.48,.106,.013)
              *exp(-4.*x*x-7.*(y-.18)*(y-.18))*(.65+.16*sin(tempoSolar*6.));
            float dente=abs(fract(x*5.6+.13)-.5)*2.;
            float borda=abs(y)+.065*sin(22.*x)-.23*dente*dente;
            float esmalte=smoothstep(.38,.48,borda)*(1.-smoothstep(.76,.91,x));
            vec3 marfim=vec3(.95,.77,.54)*(.24+.67*(1.-dente)*(.65+.35*cos(x*23.)));
            fundo=mix(fundo,marfim,esmalte);
            cor=mix(cor,fundo,smoothstep(.01,.47,garganta));
          }
          gl_FragColor=vec4(cor,1.);
        }`
    });
  }
  S.forjado=acabamento(false);S.fios=acabamento(true);
  for(const mat of [S.fios,S.forjado])mat.defaultAttributeValues.maxilar=[0,0];
}
// Volume contínuo do crânio. A posição do maxilar, das arcadas e das presas
// é independente da câmera. Os valores x e y são marcos no mapa de superfície.
function a3FaceSolar(T,S){
  const {faixa,montar}=a3Escultura(T,S);
  const g=(a,b)=>Math.exp(-a*a-b*b);
  function perfil(x,y){
    const a=Math.abs(x);
    const testa=.32*g((a-88)/94,(y-179+.12*(a-80))/23);
    const orbita=.21*g((a-85)/41,(y-205)/15);
    const focinho=.49*g(x/51,(y-227)/27)+.39*g(x/84,(y-276)/41);
    const zigoma=.2*g((a-132)/41,(y-244)/29);
    const queixo=.51*g(x/105,(y-345)/40)+.45*g(x/158,(y-434)/92);
    return orbita-testa-focinho-zigoma-queixo;
  }
  const pi=Math.PI;
  // Anéis de latitude com maior densidade nas feições.
  const pesos=[];
  const suave=T.MathUtils.smoothstep;
  faixa(96,82,(i,j)=>{
    const a=(i-.5)*2*pi;
    // Cinco anéis na linha da boca separam lábio, garganta e queixo.
    const linha=j*82;
    const b=linha<41?(linha/41-1)*pi/2+.066*linha/41:
      linha<=45 ? .066+.009*(linha-41):.102+(pi/2-.102)*(linha-45)/37;
    const y=292+292*Math.sin(b),r=Math.pow(Math.max(0,Math.cos(b)),.58);
    const x=212*r*Math.sin(a),f=Math.cos(a);
    const z=-1.75*r*f+Math.max(0,f)*perfil(x,y)+.17;
    const centro=suave(f,.85,.993);
    pesos.push(Math.max(centro,suave(y,324,357)*suave(f,.5,.88))*suave(y,312,321),centro*(1-suave(Math.abs(y-316.5),2.8,5.15)));
    // As presas têm geometria própria. Retira a cópia pintada do lábio superior.
    const labio=suave(y,264,284)*(1-suave(y,310,318));
    const u=x*(1-.41*labio*(1-suave(Math.abs(x),88,140)));
    return [-x*.0082,(224-y)*.00825,z,634+u,y];
  });
  for(const d of [-1,1]){
    // Presas de pedra curvadas para dentro e quebradas no topo.
    faixa(12,7,(i,j)=>{
      const a=i*2*pi,r=.118*(.09+.91*j),x=d*(.654-.10*j*j);
      pesos.push(.85,0);
      return [x+r*Math.sin(a),-.524-.42*j,-2.05+.152*j*j+r*Math.cos(a),634-d*(79-10*j)+11*j*Math.sin(a),289+46*j];
    });
  }
  // Volume do cabelo une a calota às raízes laterais.
  faixa(42,22,(i,j)=>{
    const a=(i-.5)*2*pi,b=(j-.5)*pi,X=Math.sin(a)*Math.cos(b),Y=Math.sin(b);
    pesos.push(0,0);
    return [1.93*X,1.18+1.34*Y+.063*Math.sin(12*X)+.034*Math.cos(21*X),
      .35-1.62*Math.cos(a)*Math.cos(b),630-166*X,73-54*Y];
  });
  S.cabeca=montar(S.torso,false);
  S.cabeca.geometry.setAttribute('maxilar',new T.Float32BufferAttribute(pesos,2));
  S.cabeca.scale.setScalar(1.13);
  // Mechas sobre a mandíbula, leves ondulações na seção transversal.
  faixa(30,14,(i,j)=>{
    const x=2*i-1,y=346+261*j+44*x*x*(1-j);
    return [x*(1.49+.51*Math.sin(j*2.85)),(224-y)*.00825,
      -2.016+.99*x*x-.28*Math.sin(j*pi)+.088*Math.sin(28*x+j*4)+.31*j*j,634-249*x,y];
  });
  S.barba=montar(S.cabeca,true);
  S.crina=[-1,1].map(d=>{
    for(let k=0;k<2;k++)faixa(20,17,(i,j)=>{
      const u=114+i*(493-87*k),y=3+601*j;
      const x=1.12+3.59*i-.51*k+.23*Math.sin(8*j+4*i)*i;
      const z=-1.61+.69*i+.67*k+.59*Math.sin(11*j+5*i+k)*i;
      const raiz=Math.max(0,1-3*j);
      return [d*(x-.89*raiz),2.03-4.54*j-.58*k+.27*Math.sin(9*i+6*j)-.19*i*i,z+.78*raiz+.32*(1-i),628-d*u,y];
    });
    return montar(S.cabeca,true);
  });
}
function a3Couraca(T,S){
  const {faixa,montar}=a3Escultura(T,S),pi=Math.PI;
  // Costas, caixa torácica e peitorais. A fenda central permanece recuada.
  faixa(60,27,(i,j)=>{
    const a=(i-.5)*2*pi,x=Math.sin(a),f=Math.cos(a);
    const u=x*(405-85*j),y=675+542*j;
    const peito=Math.exp(-(((Math.abs(u)-145)/157)**2+((y-854)/100)**2));
    const costela=.17*Math.sin(j*24)*Math.max(0,j-.4);
    const r=2.24+.54*peito+costela+.22*Math.sin(pi*j)-.26*Math.exp(-((u/44)**2));
    return [-(5.97-1.45*j)*x,(820-y)*.0137,-r*f,627+u,y];
  });
  for(const d of [-1,1]){
    // Deltoide sob as lâminas.
    faixa(24,12,(i,j)=>{
      const a=i*pi*2,b=(j-.5)*pi,x=Math.sin(a)*Math.cos(b),y=Math.sin(b);
      return [d*(5.76+2.03*x),.09+1.92*y,-2.23*Math.cos(a)*Math.cos(b),470+123*x,1042-139*y];
    });
    // A placa envolve o deltoide. A curvatura do recorte segue o braço.
    for(let k=0;k<3;k++)faixa(36,10,(i,j)=>{
      const a=3.28*i-.63,v=k+j*1.12;
      const raio=3.21-.13*k+.09*Math.sin(j*pi);
      const y=2.83-1.04*v-.96*Math.sin(a)**2+.38*Math.cos(a)-.2*Math.sin(2*a);
      return [d*(4.98+(3.03+.16*k)*Math.sin(a)),y,
        -raio*Math.cos(a)+.45*(1-j)**2,628-d*(252+332*Math.sin(1.52*i)),636+78*v+56*i];
    });
  }
  // O pescoço prolonga o torso mesmo na extensão do golpe.
  faixa(28,7,(i,j)=>{
    const a=2*pi*i,x=Math.sin(a),r=2.11-.45*j;
    return [r*x,1+2.64*j,-.4-r*Math.cos(a),442+x*85,1103-126*j];
  });
  // A rocha escura é sólida. Só barba e juba devem recortar o fundo do atlas.
  S.torso=montar(S.raiz,false);
  const {aro,oval,fita,lote}=a3Forja(T);
  for(const d of S.tema?[]:[-1,1]){   /* v0.73: os sóis dos ombros são só do Hipérion */
    const x=d*4.26,y=1.39,z=-3.33;
    oval(0x482317,x,y,z,1.02,1.02,.21,0,32);
    for(let i=0;i<16;i++){
      const a=i*pi/8;
      const p=(r,w,h)=>[x+r*Math.cos(a),y+r*Math.sin(a),z-h,w];
      fita(i%2?0xa05b27:0xd28b40,[p(.51,.11,.22),p(.77,.146,.24),p(i%2?1:1.45,0,.055)],.91);
      oval(0xffbf57,x+.855*Math.cos(a),y+.855*Math.sin(a),z-.17,.042,.042,.042,0,6);
    }
    aro(0x9c5121,x,y,z-.084,.98,.047);
    aro(0xf1ad54,x,y,z-.245,.599,.05);
    oval(0xb57230,x,y,z-.22,.556,.556,.296,0,24);
    aro(0xfccc77,x,y,z-.449,.344,.015);
  }
  if(!S.tema)lote(S.liga,S.torso);
}
// Os punhos usam falanges individuais. Cada braço reaproveita os veios de
// rocha do atlas e conserva o pivô e o alcance dos ataques existentes.
function a3MembroSolar(T,S,d){
  const {faixa,montar,posicao}=a3Escultura(T,S),pi=Math.PI;
  function bloco(x,y,z,w,h,p,ang,tx,ty,du,dv,n=14){
    faixa(n,9,(i,j)=>{
      const a=i*pi*2,b=(j-.5)*pi,r=Math.max(0,Math.cos(b))**.66;
      const q=Math.sin(a)*r,t=Math.sin(b),u=w*q,v=h*t;
      return [x+u*Math.cos(ang)-v*Math.sin(ang),y+v*Math.cos(ang)+u*Math.sin(ang),
        z-p*r*Math.cos(a),tx+q*du,ty-t*dv+19*r*Math.cos(a)];
    });
  }
  bloco(0,.48,0,1.59,.63,1.53,0,465,1024,124,155,20);
  bloco(0,.54,-.78,1.17,.49,1.03,0,511,1042,99,134);
  const braco=montar(S.raiz,false);
  // Antebraço de rocha irregular, largo junto ao cotovelo.
  faixa(32,22,(i,j)=>{
    const a=i*2*pi,tendao=Math.cos(5*a+2.1*j)+.53*Math.sin(9*a+4*j);
    const r=1.03+.72*Math.sin(.41+2.73*j)+.086*tendao*Math.sin(pi*j);
    return [r*Math.sin(a),j,-r*Math.cos(a)*(1+.12*Math.sin(2*pi*j)),454+117*(1-4*Math.abs(i-.5)),970+227*j];
  });
  for(const y of [.76,.86])faixa(28,4,(i,j)=>{
    const a=i*2*pi,r=1.08+.72*Math.sin(.41+2.73*(y+(j-.5)*.062))+.071*Math.sin(j*pi);
    return [r*Math.sin(a),y+(j-.5)*.062,-r*Math.cos(a),117+39*Math.sin(4*a),788+j*31];
  });
  bloco(0,.012,0,1.46,.16,1.48,0,467,1082,100,108);
  const ante=montar(S.raiz,false);
  // Palma, eminência tenar e base do polegar.
  bloco(0,.24,.14,1.53,.82,1.22,0,497,1022,135,156,20);
  bloco(-1.05*d,-.04,.01,.64,.82,.93,-d*.45,505,1073,68,119);
  const mao=montar(S.raiz,false);
  const serpente=S.tema?.atlas==='equidna',fera=S.tema?.atlas==='tifao';
  if(serpente){
    braco.scale.x=braco.scale.z=.81;
    ante.scale.x=ante.scale.z=.76;
    mao.scale.set(.81,.72,.91);
  }
  let dedos=null;
  /* v1.00: as duas mãos com falanges (antes só a esquerda; a direita era o punho fixo da "mão de apoio"); s espelha */
  const s=-d;
  {
    // Uma malha para todas as falanges. Cada anel guarda o referencial
    // de repouso, evitando acúmulo de erro entre duas poses.
    const juntas=[],curvatura=[1.12,1.44,1.12];
    for(let i=0;i<5;i++){
      const escala=[.96,1,.94,.76,1.08][i];
      for(let j=0;j<(i===4?2:3);j++){
        const l=[.94,.73,.61][j]*escala,r=(.39-.035*j)*Math.sqrt(escala);
        const inicio=posicao();
        faixa(10,8,(u,v)=>{
          const a=u*2*pi,b=(v-.5)*pi,q=Math.max(0,Math.cos(b))**.62;
          const w=r*q*(1+.09*Math.cos(b*4)-.06*Math.sin(b));
          return [w*Math.sin(a),w*Math.cos(a),-l*.5-(l*.5+.22)*Math.sin(b),
            365+48*i+44*(1-4*Math.abs(u-.5)),974+62*j+84*v];
        });
        // A garra herda a última falange inclusive quando o punho fecha.
        if((serpente||fera)&&j===(i===4?1:2))faixa(10,7,(u,v)=>{
          const a=u*2*pi,r=.32*(1-v**1.34),ext=serpente?1.17:.77;
          return [r*Math.sin(a),r*Math.cos(a)-.48*v*v,-l+.09-ext*v,
            424+28*Math.cos(a),1000+95*v];
        });
        juntas.push({inicio,fim:posicao(),i,j,l});
      }
    }
    const malha=montar(mao,false),geo=malha.geometry;
    malha.frustumCulled=false;
    const p=geo.attributes.position,n=geo.attributes.normal;
    const origem=p.clone(),normais=n.clone(),v=new T.Vector3(),m=new T.Matrix4(),rot=new T.Matrix4();
    dedos=(abertura,t)=>{
      for(const {inicio,fim,i,j,l} of juntas){
        const f=Math.min(1,Math.max(0,abertura*1.24-i*.058));
        if(!j){
          if(i===4){
            m.makeTranslation(1.08*s,-.28,.02);
            m.multiply(rot.makeRotationY((.22-1.32*f)*s));
            m.multiply(rot.makeRotationZ(.74*s));
          }else{
            m.makeTranslation((1.5-i)*.737*s,.48,-.61+Math.abs(i-1)*.09);
            m.multiply(rot.makeRotationY((i-1.35)*(.045+.214*f)*s));
          }
        }
        const dobra=i===4?(.85-.48*f):curvatura[j]*(1-f)+f*(.11*j+.062*Math.sin(3*t+i));
        m.multiply(rot.makeRotationX(-dobra));
        for(let k=inicio;k<fim;k++){
          v.fromBufferAttribute(origem,k).applyMatrix4(m);p.setXYZ(k,v.x,v.y,v.z);
          v.fromBufferAttribute(normais,k).transformDirection(m);n.setXYZ(k,v.x,v.y,v.z);
        }
        m.multiply(rot.makeTranslation(0,0,-l));
      }
      p.needsUpdate=n.needsUpdate=true;
    };
  }
  return {d,braco,ante,mao,dedos,ombro:new T.Vector3(),cotovelo:new T.Vector3(),pulso:new T.Vector3()};
}
// Elos em espaço local do gigante, sem herdar o alongamento do antebraço.
function a3GrilhoesEtna(T,S){
  const ferro=new T.MeshStandardMaterial({color:0x604037,metalness:.55,roughness:.48,emissive:0x240b04});
  const elos=new T.InstancedMesh(new T.TorusGeometry(.36,.115,7,16),ferro,16);
  elos.name='Encélado · correntes do Etna';
  elos.frustumCulled=false;
  S.raiz.add(elos);
  const matriz=new T.Object3D(),direcao=new T.Vector3();
  for(const b of S.bracos){
    const aro=new T.Mesh(new T.CylinderGeometry(1.44,1.79,.88,24,1,true),ferro);
    S.raiz.add(aro);
    b.grilhao=aro;
  }
  S.correntes=elos;
  S.atualizarElos=(b,t,impulso,idade)=>{
    const aro=b.grilhao;
    aro.position.lerpVectors(b.cotovelo,b.pulso,.89);
    aro.quaternion.copy(b.ante.quaternion);
    direcao.set(b.d*1.56,0,0).applyQuaternion(aro.quaternion);
    matriz.position.copy(aro.position).add(direcao);
    for(let i=0;i<8;i++){
      // A onda passa do grilhão à ponta depois do contato, sem integrar por quadro.
      const atraso=idade-i*.036;
      const onda=atraso>0&&atraso<1.5 ? Math.sin(atraso*14)*Math.exp(-3.9*atraso) : 0;
      const ang=b.d*(.17+.22*Math.sin(t*2.1-i*.34)+impulso*(1-i/10)+.86*onda);
      matriz.rotation.set(0,(i%2)*1.47+.33,ang,'ZXY');
      matriz.scale.set(1,1.56,1);
      matriz.updateMatrix();
      elos.setMatrixAt((b.d<0?0:8)+i,matriz.matrix);
      matriz.position.x+=.81*Math.sin(ang);
      matriz.position.y-=.81*Math.cos(ang);
    }
    elos.instanceMatrix.needsUpdate=true;
  };
}
function a3Colosso(J,S,T){
  S.tema=J.colosso&&J.colosso.q?J.colosso:null;   /* v0.73: o Hipérion usa as cores originais */
  const raiz=S.raiz=new T.Group();raiz.position.set(0,S.piso,S.centro);J.cena.add(raiz);
  S.t3=J.arteCacada&&J.arteCacada.t3;if(S.t3){t3Criar(J,S,T);return;}
  a3Liga(T,S);a3MetalSolar(J,S,T);
  if(S.tema&&A3_FORMAS[S.tema.atlas])a3CorpoCacada(J,S,T);
  else{a3Couraca(T,S);a3FaceSolar(T,S);}
  const lados=[-1,1];
  S.bracos=lados.map(d=>S.tema?.atlas==='kraken'?a3Tentaculo(T,S,d):a3MembroSolar(T,S,d));
  if(S.tema?.atlas==='encelado')a3GrilhoesEtna(T,S);
  if(S.tema?.atlas==='hecatonquiro'){
    // Braços da fileira posterior compartilham as falanges das mãos da frente.
    for(const b of S.bracos)for(let i=0;i<2;i++){
      const grupo=new T.Group(),d=b.d;
      const alto=i?2.9:4.3;
      const montar=(origem,x,y,z,comp,ang)=>{
        const m=origem.clone();m.position.set(d*x,y,z);m.rotation.z=-d*ang;
        m.scale.set(.76,comp,.76);grupo.add(m);
      };
      montar(b.braco,0,0,0,4.55,i?1.43:.88);
      montar(b.ante,i?4.46:3.46,i?.64:2.84,0,alto,i?.84:.22);
      const punho=b.mao.clone();
      punho.position.set(d*(i?6.62:4.4),i?2.58:7.04,0);punho.scale.setScalar(.74);
      punho.rotation.set(1.13,0,-d*.45);grupo.add(punho);
      grupo.position.set(d*(i?4.98:2.31),i?.08:.6,1.66+i*.48);
      S.torso.add(grupo);S.apendices.push(grupo);
    }
  }
  // O calor dos olhos e das juntas se espalha nas bordas sem pós-processamento.
  const luz=a3dTexBrilho(T,[[0,'#ffffff'],[.13,'#ffb34aaf'],[.42,'#fe4b0b44'],[1,'#ff300000']]);
  const halo=new T.SpriteMaterial({map:luz,color:a3TemaHex(S.tema,'brasa',0xff853d),blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  S.olhos=(S.forma?.olhos||[[.694,.18,-1.575]]).flatMap(([x,y,z])=>lados.map(d=>{
    const olho=new T.Sprite(halo);olho.position.set(d*x,y,z);
    S.cabeca.add(olho);return olho;
  }));
  // Núcleo do tórax. A luz só se expande durante a carga do ataque.
  S.coracao=new T.Sprite(halo);
  S.torso.add(S.coracao);S.coracao.position.set(-.27,-1.58,-3.01);
  S.chama=new T.Sprite(halo);S.bracos[0].mao.add(S.chama);S.chama.position.set(0,-.84,-1.25);
  S.eixo=new T.Vector3(0,1,0);S.dir=new T.Vector3();S.aux=new T.Vector3();
  if(a3EhCronosJ(J)&&typeof a3CronosVisual==='function')a3CronosVisual(J,S,T);   /* v1.01: capuz, harpe, ampulheta e Relógio das Eras */
}
function a3Eclipse(J,S,T){
  const {por,aro,fita,lote}=a3Forja(T);
  // Abismo atmosférico. O eclipse está atrás do gigante, no espaço da arena.
  const ceu=new T.Mesh(new T.PlaneGeometry(172,104),new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,uniforms:{t:{value:0},furia:S.liga.uniforms.calor},
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float t,furia;
    float hash(vec2 a){return fract(52.982*fract(dot(a,vec2(.06711,.00584))));}
    float nuvem(vec2 x){
      vec2 i=floor(x),q=fract(x);q=q*q*(3.-2.*q);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),q.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),q.x),q.y);
    }
    void main(){
      float d=length(p),a=atan(p.y,p.x);
      vec2 q=p*vec2(.117,.23)+t*vec2(.036,.015);
      float n=nuvem(q)*.56+nuvem(q*2.3)*.27+nuvem(q*6.7)*.14+nuvem(q*17.)*.08;
      float borda=d-8.6;
      float raio=abs(borda);
      float plasma=nuvem(q*5.+vec2(0.,-.65*t)+3.*n);
      float chama=abs(plasma-.49);
      float filamento=exp(-15.*chama);
      float v=.6+.25*sin(27.*a+t+n*3.)+.14*cos(71.*a-t);
      vec3 sol=mix(${a3TemaVec(S.tema,'q','vec3(1.,.43,.105)')},${a3TemaVec(S.tema,'f','vec3(1.,.161,.025)')},furia);
      vec3 c=mix(${a3TemaVec(S.tema,'n','vec3(.045,.025,.068)')},${S.tema&&S.tema.n?'vec3(.2,.2,.22)*'+a3TemaVec(S.tema,'q','')+'+'+a3TemaVec(S.tema,'n',''):'vec3(.28,.115,.15)'},n);
      c+=sol*(.19+1.4*n*n)*exp(-.059*abs(p.y+6.));
      ${S.tema?.atlas==='encelado'?'#define ETNA':''}
      ${S.forma?'#define CACADA':''}
      #ifdef CACADA
      float faixa=sin(2.4*q.x+n*6.+t*.15);
      c+=sol*(.035+.37*n*n)*(.6+.38*faixa)+sol*filamento*.16;
      c+=sol*exp(-.22*abs(p.y+4.))*(.16+.36*n);
      #elif defined(ETNA)
      float altura=p.y+10.+5.*(n-.5);
      float brasa=exp(-.085*abs(altura));
      c=c*.48+sol*brasa*(.38+1.9*n*n+.43*filamento);
      c=mix(c,vec3(.087,.052,.061),smoothstep(.47,.86,n)*.69);
      #else
      c+=sol*(1.4*v+n)*exp(-.21*raio);
      c*=.48+.52*smoothstep(8.25,8.65,d);
      c+=sol*exp(-.46*raio)*(.46+1.65*filamento)*(.6+v);
      c+=${a3TemaVec(S.tema,'b','vec3(1.,.75,.38)')}*exp(-1.85*raio)*(.41+filamento);
      c=mix(c,vec3(.049,.065,.105)+vec3(.31,.28,.31)*n*n,
            .82*smoothstep(11.,35.,d+7.*n));
      c+=${a3TemaVec(S.tema,'b','vec3(1.,.86,.51)')}*exp(-4.*raio);
      #endif
      gl_FragColor=vec4(c,1.);
    }`
  }));
  S.ceu=ceu;ceu.renderOrder=-100;ceu.position.set(0,9.4,34);S.raiz.add(ceu);
  const tau=Math.PI*2;
  const ouro=a3TemaHex(S.tema,'ouro',0xffc674),cobre=a3TemaHex(S.tema,'cobre',0xad6221);
  for(const r of [5.45,5.7,6.08])aro(r===5.7?ouro:cobre,0,0,0,r,.055,0,84);
  for(let i=0;i<80;i++){
    const a=i*tau/80,r=i%5===0?9.5:i%2?6.61:7.34;
    const p=(l,w)=>[Math.cos(a)*l,Math.sin(a)*l,0,w];
    fita(i%5?cobre:a3TemaHex(S.tema,'ouro',0xffd489),[p(5.46,0),p(6.11,.137),p(r,0)]);
  }
  S.halo=lote(S.liga,S.raiz);S.halo.position.set(0,6.68,16);
  if(S.tema)S.halo.visible=false;   /* v0.73: a coroa de raios é do Hipérion */
  // Fragmentos de basalto com superfície fraturada.
  for(let i=0;i<56;i++){
    const x=(i%2?1:-1)*(14+((i*37)%24)),y=-7+(i*53%23),z=6+i*31%22;
    const w=.19+i%8*.152;
    const g=new T.IcosahedronGeometry(w,i%3===0?1:0);
    const v=g.attributes.position;
    for(let j=0;j<v.count;j++){
      const a=v.getX(j),b=v.getY(j),c=v.getZ(j),r=1+.23*Math.sin(21*a+34*b+13*c);
      v.setXYZ(j,a*r*.77,b*r*1.53,c*r);
    }
    g.computeVertexNormals();
    por(g,i%2?0x312329:0x3a2c2a,x,y-7,z,i*.47,i*1.7);
  }
  S.rochas=lote(S.forjado,S.raiz);
  const p=S.rochas.geometry.attributes.position,uv=[];
  for(let i=0;i<p.count;i++)uv.push(.347+.079*Math.sin(1.18*p.getX(i)+p.getZ(i)),.173+.066*Math.sin(p.getY(i)*1.4));
  S.rochas.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const pts=new Float32Array(3*(J.leve?90:370));
  for(let i=0;i<pts.length;i+=3){pts[i]=Math.sin(i*19.91)*21;pts[i+1]=(i*13.629)%20-5;pts[i+2]=Math.cos(i*17.9)*9+11;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pts,3));
  S.cinzas=new T.Points(g,new T.PointsMaterial({color:a3TemaHex(S.tema,'brasa',0xffad47),size:.079,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  S.raiz.add(S.cinzas);
  const raio=new T.Group();S.raiz.add(raio);S.raio=raio;
  for(let i=0;i<3;i++){
    const m=new T.Mesh(new T.CylinderGeometry(.09+i*.21,.18+i*.2,1,9),
      new T.MeshBasicMaterial({color:i?a3TemaHex(S.tema,'brasa',0xff5710):a3TemaHex(S.tema,'ouro',0xffedaa),blending:T.AdditiveBlending,transparent:true,opacity:i?.32/i:1,depthWrite:false}));
    raio.add(m);
  }
  // Marca de fratura reutilizada a cada impacto.
  for(let i=0;i<19;i++){
    const a=i*2.4,r=1.8+i%6*.38;
    const p=(l,u,w)=>[Math.cos(a+u)*l,Math.sin(a+u)*l,0,w];
    fita(a3TemaHex(S.tema,'ouro',0xffbe4c),[p(.15,0,.012),p(r*.42,.13,.07),p(r*.62,-.04,.028),p(r*.83,.05,.039),p(r,0,0)]);
  }
  S.fenda=lote(new T.MeshBasicMaterial({color:a3TemaHex(S.tema,'brasa',0xff8228),transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),S.raiz);
  S.fenda.rotation.x=-Math.PI/2;S.fenda.visible=false;
}
function a3Segmento(S,m,a,b){
  m.position.copy(a);
  const dir=S.dir.subVectors(b,a);
  m.scale.y=dir.length();m.quaternion.setFromUnitVectors(S.eixo,dir.normalize());
}
function a3SolImpacto(J,e){
  const S=J.solar,g=e.golpe;
  if(g.tipo!=='circulo')return;
  S.impacto=J.tempo;
  S.bracos[g.mao??0].ultimoImpacto=J.tempo;
  const novo=!!S.t3;
  /* v1.00: a mão que cravou fica presa por um instante: é a janela para bater no ponto fraco (núcleo na mão) */
  if(g.crava){const A=A3_COLOSSO_JANELA;S.janela={t:A.dur,dur:A.dur,x:g.x,z:g.z,mao:g.mao||0,foice:!!g.foice};a3dAviso(g.foice?'Foice presa! Ataque o núcleo':e.tipo==='kraken'?'Tentáculo preso! Ataque o núcleo':A.aviso,1400,"ok");a3dDecal(J,g.x,g.z,2.4,0xffc84a,A.dur,{enche:false});}   /* v1.04: selo dourado no chão sob a mão presa */
  if(novo)return;   /* poeira, fenda e tremor do titã novo saem em t3Impacto, no contato do membro */
  if(typeof som==='function')som('fraturaSolar',{intervalo:350});
  S.fenda.visible=true;S.fenda.position.set(g.x,.033,g.z-S.centro);
  a3dLascas(J,g.x,g.z,J.leve?7:15,1.6);
  a3dPoeira(J,g.x,g.z,15,1.4);
  a3dOnda(J,g.x,g.z,a3TemaHex(S.tema,'brasa',0xff7925),g.r*1.45,.56);
  a3dTremor(J,J.sutil?.12:.84);
}
// Reações do titã (metros e radianos locais; segundos do jogo). Valores de apresentação, não de balanço.
const A3_SOL_REACAO={queda:2.3,inclina:.15,costas:.55,cabeca:.2,olhos:.8,calor:.65,apoio:[-6.2,.9,5.9],cotApoio:[-9.6,5.4,8.4]};
const A3_SOL_FIM={agonia:.95,tomba:1.75,some:4.4,fundo:15};
function a3AnimarColosso(J,e){
  if(J.solar.t3)return t3Animar(J,e);
  const S=J.solar,t=J.tempo+(S.tempoEntrada||0),g=e.golpe,prep=e.estado==='prep',atq=e.estado==='atq';
  const suave=THREE.MathUtils.smoothstep;
  const k=prep?e.t/g.prep:atq?1:0,ret=atq?suave(e.t,.095,.4):0;
  const golpe=g?.tipo==='circulo',raio=g?.tipo==='cone',chuva=g?.tipo==='chuva';
  const levanta=suave(k,0,.58)*(1-ret),bate=golpe?suave(k,.69,1)*(1-ret):0;
  // Compressão, tração do ombro e recuperação após o contato.
  const tracao=golpe?Math.sin(Math.PI*suave(k,0,.74))*(1-ret):0;
  const arco=golpe?Math.sin(Math.PI*bate):0;
  const choque=atq&&golpe?Math.sin(Math.PI*suave(e.t,0,.31)):0;
  const braco=levanta-bate;
  const etna=e.tipo==='encelado', solar=e.tipo==='hiperion';
  const maoGolpe=g?.mao??0, lado=golpe&&maoGolpe===1?-1:1;
  // O mesmo sprite acompanha o punho que vai atingir a marca.
  const emissor=S.bracos[golpe||g?.varre?maoGolpe:0].mao;
  if(S.chama.parent!==emissor)emissor.add(S.chama);
  // Derrota em três tempos: agonia (urra com o braço erguido e as fendas em brasa), tomba para trás de rosto
  // para o eclipse apagando os olhos e, por fim, afunda devagar no abismo.
  const F=A3_SOL_FIM,R=A3_SOL_REACAO,morto=!e.vivo;
  const agonia=morto?Math.sin(Math.PI*Math.min(1,e.t/F.agonia)):0;
  const tomba=morto?suave(e.t,F.agonia*.6,F.tomba):0;
  const quedas=morto?suave(e.t,F.tomba*.8,F.some):0;
  // A postura só volta a contar depois do atordoamento: o desabar entra no golpe que quebrou e sai
  // quando o atordoamento acaba, junto com a volta dos ataques.
  if(e.quebra>0&&e.vivo){if(S.quebrou==null)S.quebrou=J.tempo;}else S.quebrou=null;
  const quebra=S.quebrou==null?0:suave(J.tempo-S.quebrou,0,.32)*suave(e.stun,0,.45);
  // Postura quebrada e queda usam o mesmo desabar: tronco e cabeça pendem, a mão do golpe se apoia no chão.
  const caido=Math.max(quebra,tomba),apaga=Math.max(R.olhos*quebra,morto?suave(e.t,F.agonia,F.tomba):0);
  const intro=J.intro&&!J.travessia?1-suave(J.intro.t,0,1.35):0;
  const respiro=Math.sin(t*1.72)*(1-.6*caido),poder=raio?levanta:0;
  const recuo=Math.sin(Math.PI*Math.min(1,e.flash||0))*(1-caido);
  const cede=suave(quedas,0,.48),cai=suave(quedas,.24,1);
  const x=.18*recuo+J.h.x*.092+.24*Math.sin(t*.75)+lado*(-bate*.8+.36*tracao);
  const y=4.15+.17*respiro-R.queda*caido+1.1*agonia-1.5*bate+braco*.76-intro*3-.42*tracao-.31*choque;
  const z=11.65-2.4*bate-1.27*poder+e.flash*.24-1.1*caido;
  S.torso.visible=quedas<1;
  for(const b of S.bracos){
    b.mao.visible=quedas<1;
    if(b.tubo)b.tubo.visible=quedas<1;
    else b.ante.visible=b.braco.visible=quedas<1;
  }
  S.torso.position.set(x,y-F.fundo*quedas,z);
  S.torso.rotation.set(.08*levanta-.26*bate+.082*recuo-R.inclina*quebra+.2*agonia+R.costas*tomba,lado*(.19*braco-.13*bate+.13*tracao),lado*(.093*braco+.059*arco)+.05*caido*Math.sin(t*2.1));
  S.cabeca.position.set(0,3.27+.115*respiro,-1.78-.59*poder);
  S.cabeca.rotation.set(-.22-R.cabeca*quebra+.38*agonia+.3*tomba+.14*braco-.13*tracao+.115*choque+e.flash*.074+.3*quedas+.145*recuo,-.043*J.h.x*(1-caido)-.18*braco*lado,.043*Math.sin(t*1.5)+.12*caido);
  S.liga.uniforms.calor.value=Math.max(agonia,Math.min(1,(e.fase-1)*.29+levanta*.52)*(1-R.calor*caido));
  S.liga.uniforms.golpe.value=Math.max(e.flash,.55*agonia*(.5+.5*Math.sin(t*31)));
  S.pulso.value=t;
  const entrada=J.travessia?suave(J.travessia.t,1.08,1.62)*(1-suave(J.travessia.t,1.95,2.52)):0;
  const rugido=S.rugido.value=Math.max(entrada,suave(e.ruge||0,.06,.64),poder,(chuva ? .64 : 0)*levanta,agonia);
  S.cabeca.rotation.x+=.17*rugido+.038*Math.sin(t*1.72-.7);
  if(S.barba)S.barba.position.set(0,-.29*rugido,.14*rugido);
  S.torso.scale.set(1+.016*respiro,1+.021*respiro,1+.032*respiro);
  S.torso.rotation.y+=.034*Math.sin(t*1.33)+.075*choque*lado;
  if(S.apendices)for(const [i,o] of S.apendices.entries()){
    const d=o.position.x<0?-1:1;
    o.rotation.z=.13*Math.sin(t*1.34+i*2.4)+d*(.28*levanta-.46*caido);
    o.rotation.x=.13*Math.cos(t*1.53+i*1.7)-.34*levanta;
  }
  S.carga.value=levanta*(.38+.62*suave(k,.35,.96));
  const intensidade=(.95+levanta*.8+e.fase*.12+1.1*agonia)*(1-apaga);
  for(const o of S.olhos)o.scale.set(intensidade*.84,intensidade*.43,1);
  if(S.barba)S.barba.rotation.x=.033*respiro+.086*levanta-.16*bate+.17*choque;
  if(S.barba)S.barba.rotation.z=.028*Math.sin(t*1.72-.7)-.09*arco;
  // Na postura quebrada o núcleo do peito falha como brasa; na agonia incha e depois se apaga.
  const falha=quebra*(.55+.45*Math.sin(t*17)*Math.sin(t*5.3));
  S.coracao.scale.setScalar((1.75+.19*respiro+.46*Math.pow(Math.max(0,Math.sin(t*4.3)),6)+2.5*levanta+3*agonia)*(1-.7*falha)*(1-apaga*(morto?1:.4)));
  S.chama.scale.setScalar(levanta*((chuva?7:4)+Math.sin(t*12)*.39));
  S.ceu.material.uniforms.t.value=t;
  S.halo.rotation.z=t*.032;S.rochas.position.y=.32*Math.sin(t*.8)-2.4;
  S.cinzas.position.y=1.7*Math.sin(t*.45);S.cinzas.rotation.y=t*.081;
  S.fenda.material.opacity=Math.max(0,1-(J.tempo-(S.impacto??-8))*.43);
  S.fenda.visible=S.fenda.material.opacity>0;
  if(S.fenda.visible){
    const idade=J.tempo-S.impacto;
    S.fenda.scale.setScalar(.24+.76*suave(idade,0,.18));
    S.fenda.material.color.setRGB(1,.24+.61*Math.exp(-9*idade),.055+.32*Math.exp(-12*idade));
  }
  /* v1.00: as duas mãos atacam (g.mao) e nenhuma fica apoiada; a que cravou fica presa durante a janela (S.janela);
     na varredura a mão cruza a plataforma; com a postura quebrada as duas se apoiam no chão. sx espelha a esquerda. */
  const Jn=S.janela,varre=g&&g.tipo==='linha'&&g.varre;
  const preso=Jn&&Jn.t>0?suave(Jn.dur-Jn.t,0,.06)*suave(Jn.t,0,.45):0;
  for(let i=0;i<2;i++){
    if(S.crina)S.crina[i].rotation.z=(i?1:-1)*(.045*Math.sin(t*2.3+i)+.12*levanta+.11*choque-.075*tracao);
    const b=S.bracos[i],d=b.d,sx=i?-1:1;
    b.ombro.set(5.78*d,.06,0).multiply(S.torso.scale).applyQuaternion(S.torso.quaternion).add(S.torso.position);
    const p=b.pulso;
    const ativa=!!g&&(g.mao??0)===i&&(golpe||varre),plantada=Jn&&Jn.t>0&&Jn.mao===i?preso:0;
    const lev=ativa?levanta:i===0&&(chuva||raio)?levanta:0;
    const bat=ativa&&golpe?bate:0,trac=ativa&&golpe?tracao:0,arc=ativa&&golpe?arco:0,br=lev-bat;
    const repouso=(-6.38+.47*Math.sin(t*.82+i*1.9))*sx;
    const gesto=i===0?(chuva?levanta:.68*poder):0;
    // Guarda baixa e mãos semicerradas do Etna. O Sol abre as palmas para reunir luz.
    const livre=(1-Math.max(lev,plantada,caido,agonia))*(1-intro);
    const guarda=etna?livre:0;
    const abrir=(.87-.50*guarda+.059*Math.sin(t*1.72-.42+i)+.19*gesto)*(1-suave(k,.12,.68)*(ativa&&golpe?1-ret:0))*(1-.8*plantada);
    b.dedos(i===1 && S.harpe ? .12 : abrir*(1-cede)+.24*cede+.05*recuo,t);
    p.set(repouso+.75*br*sx,3.37+.34*respiro+.3*Math.sin(t*1.1+i*2.4)+br*(chuva?4.1:5.87),3.4+1.04*br-.85*abrir);
    // Preparações diferentes convergem no mesmo ponto de impacto, sem alterar a área de dano.
    const apoio=golpe&&!ativa?levanta*livre:0;
    const carga=ativa&&golpe?br:0;
    if(etna){
      p.x+=sx*(.66*guarda-1.14*trac);
      p.y-=1.06*guarda+.83*trac+.74*apoio;
      p.z+=.68*guarda+1.28*trac-1.36*apoio;
    }else if(solar){
      p.x+=sx*(-.32*carga+.84*apoio);
      p.y+=-.32*carga+1.16*apoio;
      p.z-=1.16*carga+.75*apoio;
    }
    if(ativa&&golpe)p.lerp(S.aux.set(g.x,1.17,g.z-S.centro),bat);
    p.y+=arc*(prep?2.5:1.16);p.x-=1.22*trac*sx;p.z+=1.45*trac;
    let curva=Math.max(bat,plantada);
    if(ativa&&varre){   /* ergue do lado de partida e varre a plataforma rente ao chão */
      const volta=atq?suave(e.t,A3_VARREDURA,.4):0,alvo=S.aux.set(a3PunhoX(g,atq?e.t:0),prep?1.6+2.2*(1-k):1.35,g.z-S.centro);
      p.lerp(alvo,prep?suave(k,.1,.65):1-volta);curva=Math.max(curva,.85*(prep?suave(k,.1,.65):1-volta));
    }
    if(plantada)p.lerp(S.aux.set(Jn.x,1.12,Jn.z-S.centro),plantada);
    b.mao.rotation.set(.22*br+.29*arc+2.03*abrir+.6*plantada,(.28*(1-bat)-.21*trac-.53*abrir)*sx,(-.49*br+.18*arc-.22*abrir)*sx,'ZYX');
    b.cotovelo.set((-11.28+.34*br)*sx,1.88+br*3.1+1.25*trac,9.75+1.48*trac);
    if(etna){
      b.cotovelo.y-=.72*guarda+.64*apoio;
      b.cotovelo.z+=1.32*trac;
      b.mao.rotation.z+=sx*(.39*guarda-.31*trac);
    }else if(solar){
      b.cotovelo.y+=1.33*carga+.68*apoio;
      b.mao.rotation.y+=sx*(.64*apoio-.32*carga);
    }
    if(curva>0)b.cotovelo.lerp(S.aux.set((p.x+b.ombro.x)*.5-3.7*sx,3.82,(p.z+b.ombro.z)*.5+1.43),curva);
    p.lerp(S.aux.set(R.apoio[0]*sx,R.apoio[1],R.apoio[2]),quebra);b.cotovelo.lerp(S.aux.set(R.cotApoio[0]*sx,R.cotApoio[1],R.cotApoio[2]),quebra);
    const ergue=i===0?Math.max(agonia,.7*tomba):.45*tomba;
    p.y+=5.2*ergue;p.x-=(1.6*ergue+2*tomba)*sx;b.cotovelo.y+=3*ergue;
    if(quebra>.01||ergue>.01){b.dedos(Math.max(abrir,quebra,ergue),t);b.mao.rotation.x+=-.9*quebra;}
    b.mao.position.set(0,.81,-.78).multiplyScalar((1-curva)*.94);
    p.y-=F.fundo*quedas;b.cotovelo.y-=F.fundo*quedas;
    b.mao.position.add(p);
    if(i===1 && S.harpe)a3CronosHarpe(S,e,b,plantada,caido);
    if(b.mover){b.mover(t,1-Math.max(curva,caido,ativa?levanta:0));continue;}
    a3Segmento(S,b.braco,b.ombro,b.cotovelo);a3Segmento(S,b.ante,b.cotovelo,p);
    if(S.atualizarElos)S.atualizarElos(b,t,.42*trac-.61*arc,J.tempo-(b.ultimoImpacto??-10));
  }
  /* o núcleo: preso na mão cravada durante a janela; senão, no peito (desce com o corpo quando a postura quebra) */
  if(preso>0 && Jn.foice)S.nucleo.position.set(Jn.x,S.piso+1.05,Jn.z);
  else if(preso>0){const mp=S.bracos[Jn.mao].pulso;S.nucleo.position.set(mp.x,S.piso+mp.y+1.05,mp.z+S.centro);}
  else S.nucleo.position.set(x*.6,S.piso+y-.55-1.2*quebra,S.z-.12+.9*(1-quebra));
  if(typeof a3TitaCenaPasso==='function')a3TitaCenaPasso(J,e,S);   /* v1.44: entrada, reação e morte do titã (titas-cena.js) */
  S.raio.visible=raio&&(prep&&k>.5||atq);
  if(S.raio.visible){
    const a=S.aux.set(x,y+2.9,z-2.45),r=atq?9:1.5;
    const alvo=S.aux2||(S.aux2=new THREE.Vector3());alvo.set(0,0,S.z-S.centro+1.46);   /* v1.00: sem a mão de apoio, o raio parte da frente da plataforma */
    const fim=S.fimRaio||(S.fimRaio=new THREE.Vector3());
    fim.set(alvo.x+g.fx*r,.24,alvo.z-1.46+g.fz*r);
    a3Segmento(S,S.raio,a,fim);S.raio.position.lerp(fim,.5);
    S.raio.scale.x=S.raio.scale.z=atq?1.75*(1-ret):.19+.53*k;
  }
}
