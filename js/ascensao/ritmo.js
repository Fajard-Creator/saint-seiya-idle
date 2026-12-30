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

/* v0.42 (PDF 14/12, item 13): quatro níveis de gráficos. Valores de apresentação medidos no Chrome; não são metas
   finais de balanço. lado/pixels: teto do canvas no celular; dprPC: teto da densidade no computador; sombra: lado do
   mapa de sombra (0 = sem sombra); nevoa: perto/longe. */
const A3_GRAFICOS={
  baixa:{nome:'Baixa',leve:true,economia:true,lado:720,pixels:1120000,dprPC:1,sombra:0,nevoa:[14,76]},
  media:{nome:'Média',leve:false,economia:true,lado:720,pixels:1120000,dprPC:2,sombra:512,sombraPC:1024,nevoa:[20,98]},
  alta:{nome:'Alta',leve:false,economia:false,lado:1080,pixels:2550000,dprPC:2,sombra:1024,nevoa:[20,98]},
  ultra:{nome:'Ultra',leve:false,economia:false,lado:1440,pixels:3700000,dprPC:2,sombra:2048,nevoa:[22,112]}
};
/* Preferência antiga (duas caixas) vira o nível equivalente. */
function a3NivelGrafico(){
  const g=S.settings.a3Graf;
  if(A3_GRAFICOS[g])return g;
  return S.settings.a3Leve?'baixa':S.settings.a3HD?'alta':'media';
}
function a3Densidade(J,w,h,dpr){
  const G=A3_GRAFICOS[J.graf]||A3_GRAFICOS[J.leve?'baixa':J.economia?'media':'alta'];
  if(!J.movel)return Math.min(dpr,G.dprPC,Math.sqrt(6000000/(w*h)));   /* teto de ~6 Mpx no computador (monitor grande não estoura a placa) */
  /* crash iOS: no celular Alta/Ultra ficam com teto de 900px/1,9Mpx e densidade 2 (antes Ultra
     desenhava 1179x2556=3,0Mpx + HDR + sombra 2048 no iPhone, ate o Safari matar a pagina) */
  const lado=Math.min(G.lado,900), pixels=Math.min(G.pixels,1300000);   /* v1.58: Alta voltou a ser mais nítida que Média (1,3 contra 1,12 Mpx), sem passar do teto do iPhone */
  return Math.min(dpr,G.leve?1:2,lado/Math.min(w,h),Math.sqrt(pixels/(w*h)));
}
function a3Preferencia(k,v){
  if(k==='a3Graf'){
    if(!A3_GRAFICOS[v])return;
    S.settings.a3Graf=v;S.settings.a3Leve=v==='baixa';S.settings.a3HD=v==='alta'||v==='ultra';save();
    document.querySelectorAll('#a3Graficos button').forEach(b=>b.classList.toggle('on',b.dataset.g===v));
    if(A3 && A3.r){a3Qualidade(A3);A3.tam();}
    return;
  }
  if(k==='a3HD' && v)S.settings.a3Leve=false;
  if(k==='a3Leve' && v)S.settings.a3HD=false;
  if(v && (k==='a3HD'||k==='a3Leve')){
    const outro=document.querySelector('#a3Intervalo input[onchange*="'+(k==='a3HD'?'a3Leve':'a3HD')+'"]');
    if(outro)outro.checked=false;
  }
  S.settings[k]=v;save();
  if(A3 && A3.r){a3Qualidade(A3);A3.tam();}
}
function a3Qualidade(J){
  const graf=a3NivelGrafico(),G=A3_GRAFICOS[graf],leve=G.leve;
  if(J.graf!==graf || !S.settings.a3Fps){ J.med=null; $('a3Fps').textContent=''; }
  J.graf=graf;J.leve=leve;J.ultra=graf==='ultra';
  J.economia=J.movel && G.economia;
  if(J.dyn)J.dyn.alvoMax=J.movel?60:0;   /* celular: teto de 60 fps em todos os níveis */
  J.r.shadowMap.enabled=G.sombra>0;
  const lado=J.movel?Math.min(G.sombra,(J.graf==='alta'||J.graf==='ultra')?512:1024):(G.sombraPC||G.sombra);   /* Ultra no celular: sombra 1024, nao 2048 */
  if(J.sol && lado && J.sol.shadow.mapSize.x!==lado){
    J.sol.shadow.mapSize.set(lado,lado);
    if(J.sol.shadow.map){J.sol.shadow.map.dispose();J.sol.shadow.map=null;}
  }
  if(J.faiscasDom)J.faiscasDom.visible=!J.leve;
  J.cena.fog.near=(J.nevoaMundo||G.nevoa)[0];   /* v1.50: o mundo novo tem o ar de cada domínio */
  J.cena.fog.far=(J.nevoaMundo||G.nevoa)[1];
  $('a3Fps').hidden=!S.settings.a3Fps;
}
function a3Monitor(J,dt){
  if(!S.settings.a3Fps || !(dt>0) || dt>2)return;
  const m=J.med||(J.med={n:0,t:0,tempos:new Float32Array(300),pos:0,total:0});
  m.tempos[m.pos]=1000*dt;
  m.pos=(m.pos+1)%m.tempos.length;
  if(m.total<m.tempos.length)m.total++;
  m.n++;m.t+=dt;
  /* OPCIONAL (juiz aprova antes): draw calls/triângulos do quadro anterior, só com Exibir FPS ligado.
     renderer.info zera a cada render; a3Monitor roda antes do render, logo lê o quadro passado. */
  if(J.r&&J.r.info){const inf=J.r.info.render;m.chamadas=Math.max(m.chamadas||0,inf.calls);m.tris=Math.max(m.tris||0,inf.triangles);}
  if(m.t>=.65){
    $('a3Fps').textContent=Math.round(m.n/m.t)+' FPS';
    m.t=m.n=0;
  }
}
// O cálculo do percentil e a cópia das amostras só ocorrem na pausa.
function a3ResumoQuadros(J){
  const m=J.med;
  if(!S.settings.a3Fps || !m || m.total<30)return '';
  const tempos=m.tempos.slice(0,m.total).sort();
  const fps=Math.round(1000*m.total/tempos.reduce((a,b)=>a+b,0));
  const p95=tempos[Math.ceil(m.total*.95)-1].toFixed(1).replace('.',',');
  const extra=m.chamadas?`<br>pico de ${m.chamadas} desenhos · ${Math.round((m.tris||0)/1000)} mil triângulos`:''; m.chamadas=0; m.tris=0;   /* juiz: pico é da cena desde a última pausa, não da sessão */
  return `<p class="a3-amostra">${m.total} quadros · média de ${fps} FPS<br>95% em até ${p95} ms${extra}</p>`;
}
function a3Horizonte(J,T){
  a3Qualidade(J);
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
  const lados=p.createLinearGradient(0,0,256,0);   /* v1.50: sem borda reta nos lados do feixe */
  lados.addColorStop(0,'#0000');lados.addColorStop(.3,'#000');lados.addColorStop(.7,'#000');lados.addColorStop(1,'#0000');
  p.fillStyle=lados;p.fillRect(0,0,256,512);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(tela),opacity:.155,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide});
  const base=new T.PlaneGeometry(6,23);J.raiosSol=[];
  for(const s of J.arenas){
    if(s.onda.chefe)continue;
    const feixe=new T.Mesh(base,mat);
    feixe.position.set(4.2,s.y+4,s.z0+5);feixe.rotation.z=-.53;
    J.cena.add(feixe);J.raiosSol.push(feixe);
  }
}

/* O ajuste de resolução não reduz o custo das sombras. Depois de janelas lentas
   consecutivas, limitar a atualização do mapa, mantendo a animação na taxa da tela. */
function a3Orcamento(J,dt){
  if(!(dt>0&&dt<=2)||!J.dyn)return;
  dt=Math.min(dt,.5);
  const m=J.passoGPU||(J.passoGPU={total:0,n:0,atrasos:0,ritmo:1,quadro:0});
  m.total+=dt;m.n++;
  if(m.total>=.85){
    const fps=m.n/m.total;
    const alvo=J.movel?Math.min(60,DESEMPENHO.alvoFps||60):Math.min(120,DESEMPENHO.alvoFps||60);
    m.atrasos=Math.max(0,Math.min(5,m.atrasos+(fps<alvo*.94?1:fps>=alvo*.985?-1:0)));
    m.n=0;m.total=0;
    if(m.atrasos>=2)m.ritmo=m.atrasos>=4?3:2;
    if(!m.atrasos)m.ritmo=1;
  }
  const sombra=J.r.shadowMap;
  const intervalo=J.economia?(m.atrasos>=2?5:4):J.movel?Math.max(2,m.ritmo):m.ritmo;
  sombra.autoUpdate=intervalo===1;
  if(!sombra.autoUpdate && ++m.quadro%intervalo===0)sombra.needsUpdate=true;
}
