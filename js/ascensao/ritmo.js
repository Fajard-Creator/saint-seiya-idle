/* Poeira por instâncias. Uma chamada de desenho, memória delimitada e sem
   alocar objetos na passada. A velocidade decai exponencialmente no shader. */
function a3Nuvem(J){
  const T=THREE,limite=144,quad=new T.PlaneGeometry(1,1), g=new T.InstancedBufferGeometry();
  g.index=quad.index;g.setAttribute('position',quad.attributes.position);g.setAttribute('uv',quad.attributes.uv);
  const atributo=(nome,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(limite*n),n);
    a.setUsage(T.DynamicDrawUsage);g.setAttribute(nome,a);return a;
  };
  const nuvem={limite,i:0,t:0,fim:0,cor:new T.Color(),origem:atributo('origem',4),vel:atributo('velocidade',4),rgba:atributo('tinta',4)};
  const m=new T.ShaderMaterial({
    uniforms:{tempo:{value:0},textura:{value:J.texPoeira}},
    transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 origem, velocidade, tinta;
    uniform float tempo;
    varying vec4 cor; varying vec2 st;
    void main(){
      float idade=tempo-origem.w;
      if(velocidade.w<=0.0 || idade>=velocidade.w){gl_Position=vec4(2.,2.,2.,1.);return;}
      float t=idade/velocidade.w;
      vec3 p=origem.xyz+velocidade.xyz*(1.-exp(-3.22*idade))/3.22;
      vec4 local=modelViewMatrix*vec4(p,1.);
      local.xy+=position.xy*tinta.a*(1.+1.2*sqrt(t));
      cor=vec4(tinta.rgb,.56*min(t/.24,(1.-t)/.76));
      st=uv;gl_Position=projectionMatrix*local;
    }`,
    fragmentShader:`uniform sampler2D textura;varying vec2 st;varying vec4 cor;
    void main(){ gl_FragColor=vec4(cor.rgb,cor.a*texture2D(textura,st).a);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`
  });
  const o=nuvem.o=new T.Mesh(g,m); g.instanceCount=0;o.frustumCulled=false;o.visible=false;J.cena.add(o);
  return nuvem;
}
function a3Sopro(J,x,y,z,a,v,ta,op){
  const n=J.nuvem||(J.nuvem=a3Nuvem(J)),i=n.i,dur=(.7+Math.random()*.3)*(op.dur||1);
  n.i=(i+1)%n.limite;
  const s=Math.sin(a),c=Math.cos(a);
  n.origem.setXYZW(i,x+s*.5*ta,y+(.4+Math.random()*.25)*ta,z+c*.5*ta,n.t);
  n.vel.setXYZW(i,s*v,(.5+Math.random()*.6)*(op.sobe||1),c*v,dur);
  n.cor.setHex(op.cor??0x7d684e);
  n.rgba.setXYZW(i,n.cor.r,n.cor.g,n.cor.b,(1.1+Math.random()*.7)*ta*Math.sqrt(op.op||1));
  n.fim=Math.max(n.fim,n.t+dur); n.o.geometry.instanceCount=Math.max(n.o.geometry.instanceCount,i+1);
  n.sujo=true;
}
function a3NuvemPasso(J,dt){
  const n=J.nuvem;if(!n)return;
  n.t+=dt;n.o.visible=n.t<n.fim;
  if(!n.o.visible){n.o.geometry.instanceCount=0;n.i=0;return;}
  if(n.sujo){n.origem.needsUpdate=n.vel.needsUpdate=n.rgba.needsUpdate=true;n.sujo=false;}
  n.o.material.uniforms.tempo.value=n.t;
}

function a3Preferencia(k,v){
  S.settings[k]=v;save();
  if(A3 && A3.r){a3Qualidade(A3);A3.tam();}
}
function a3Qualidade(J){
  J.leve=!!S.settings.a3Leve;
  J.r.shadowMap.enabled=!J.leve;
  if(J.faiscasDom)J.faiscasDom.visible=!J.leve;
  J.cena.fog.far=J.leve?60:89;
  J.cena.fog.near=J.leve?15:21;
  $('a3Fps').hidden=!S.settings.a3Fps;
}
function a3Monitor(J,dt){
  if(!S.settings.a3Fps || dt<=0 || dt>1)return;
  const m=J.med||(J.med={n:0,t:0});
  m.n++;m.t+=dt;
  if(m.t>=.65){
    $('a3Fps').textContent=Math.round(m.n/m.t)+' FPS';
    m.t=m.n=0;
  }
}
function a3Horizonte(J,T){
  a3Qualidade(J);
  J.cena.fog.color.setHex(0x75566e);
  // Feixes de contraluz no mármore, partículas douradas no lado da montanha.
  const tela=document.createElement('canvas');tela.width=256;tela.height=512;
  const p=tela.getContext('2d');
  for(let i=0;i<54;i++){
    const x=128+119*Math.sin(i*93),larg=6+26*(i%7)/7;
    const grad=p.createLinearGradient(x-larg,0,x+larg,0);
    grad.addColorStop(0,'#ffc07100');grad.addColorStop(.5,'#ffe1a533');grad.addColorStop(1,'#ffc07100');
    p.fillStyle=grad;p.fillRect(x-larg,0,2*larg,512);
  }
  p.globalCompositeOperation='destination-in';
  const mascara=p.createLinearGradient(0,0,0,512);
  mascara.addColorStop(0,'#0000');mascara.addColorStop(.52,'#000');mascara.addColorStop(1,'#0000');
  p.fillStyle=mascara;p.fillRect(0,0,256,512);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(tela),opacity:.155,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide});
  const base=new T.PlaneGeometry(6,23);J.raiosSol=[];
  for(const s of J.arenas){
    if(s.onda.chefe)continue;
    const feixe=new T.Mesh(base,mat);
    feixe.position.set(4.2,s.y+4,s.z0+5);feixe.rotation.z=-.53;
    J.cena.add(feixe);J.raiosSol.push(feixe);
  }
}
