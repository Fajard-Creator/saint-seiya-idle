function a3Sol(n){return n===12;}
const A3_AURORA=[
  ['Vale da Alvorada',0x614456,0xe39a74],['Passo das Harpias',0x735066,0xffaf75],
  ['Terraços de Âmbar',0x8b5244,0xfca55a],['Penhascos de Cobre',0x895542,0xe18e51],
  ['Forjas do Oriente',0x763739,0xe5733a],['Jardim dos Reflexos',0x676048,0xfad783],
  ['Aquedutos de Ouro',0x836349,0xfbc75b],['Muralhas de Bronze',0x824c36,0xe88136],
  ['Altares da Luz',0x896756,0xffdf87],['Passagem do Eclipse',0x492e48,0xfb8544],
  ['Cidadela Incandescente',0x9a432a,0xff9237],['Estrada do Sol',0x884837,0xffbc54]
];
function a3SolDominio(n,vias,arenas){
  const regimentos=[['lobo','harpia','satiro'],['hoplita','harpia','automato'],['automato','sacerdote','hoplita']];
  const tropa=regimentos[Math.floor((n-1)/4)];
  for(const [i,s] of vias.entries()){
    s.nomeVia=['Trilha do Alvorecer','Via dos Espelhos','Passo das Centelhas','Pontes de Âmbar',
      'Galeria do Fogo','Caminho das Cinzas','Ponte do Eclipse','Alameda do Zênite'][i];
    for(const [k,p] of s.postos.entries()){
      if(p.bando)p.bando[0]=tropa[(n+i+k)%3];
      else p.guarda=tropa[(n+i)%3];
    }
  }
  arenas.slice(0,-1).forEach((s,i)=>{
    if(!s.onda.sub)s.onda.mobs[s.onda.mobs.length-1]=tropa[(n+i)%3];
  });
}
// Um lote de pedra e ouro por via, descartado junto com o piso distante.
function a3SolPortico(T,s,n){
  const pecas=[],z=s.z0+s.comp*.5,y=s.y,x=a3Eixo(s,z),r=a3Largura(s,z)+.55;
  const ouro=A3_AURORA[n-1][2];
  const parte=(g,cor,x,y,z,ang=0)=>pecas.push({g,cor:new T.Color(cor),m:new T.Matrix4().makeRotationZ(ang).setPosition(x,y,z)});
  for(const lado of [-1,1]){
    const a=x+lado*r;
    parte(new T.CylinderGeometry(.35,.74,6,6),0x332637,a,y+3,z);
    for(const h of [.45,4.9,5.25,5.9])parte(new T.CylinderGeometry(.77,.8,.18,6),ouro,a,y+h,z);
    parte(new T.OctahedronGeometry(.77).scale(.8,2,.8),ouro,a,y+6.8,z);
  }
  const cy=y+r+1;
  parte(new T.TorusGeometry(r,.14,5,44,Math.PI),ouro,x,y,z);
  parte(new T.TorusGeometry(1.25,.095,5,36),ouro,x,cy,z);
  parte(new T.TorusGeometry(.96,.045,4,36),0xffdc87,x,cy,z);
  parte(new T.IcosahedronGeometry(.69),0xffb43b,x,cy,z);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    parte(new T.OctahedronGeometry(.16).scale(1,i%2?2:4,1),ouro,x-Math.sin(a)*1.55,cy+Math.cos(a)*1.55,z,a);
  }
  s.lote.add(new T.Mesh(a3dJuntar(T,pecas),new T.MeshPhongMaterial({vertexColors:true,shininess:38,emissive:0x200d04})));
}

// Pavimento em um único disco. As juntas, os raios e as incrustações
// são gravados na textura uma vez, sem objetos individuais por ladrilho.
function a3SolDisco(T){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d'),tau=Math.PI*2;
  g.translate(512,512);
  for(let j=0;j<8;j++){
    const n=12+6*j,a=tau/n;
    g.rotate(.13);
    for(let i=0;i<n;i++){
      g.beginPath();g.arc(0,0,64*j,0,a);g.arc(0,0,64*(j+1),a,0,true);g.closePath();
      g.fillStyle=['#262436','#303043','#3f3542','#393343','#332e40'][(j*3+i*7)%5];g.fill();
      g.strokeStyle='#110d19';g.lineWidth=2;g.stroke();g.rotate(a);
    }
  }
  const brillo=g.createRadialGradient(0,0,25,0,0,512);
  brillo.addColorStop(0,'#ff8a3155');brillo.addColorStop(.62,'#311c2300');brillo.addColorStop(1,'#f67a2f91');
  g.fillStyle=brillo;g.fillRect(-512,-512,1024,1024);
  for(const r of [67,76,130,143,288,296,390,415,456,465,497,508]){
    g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=r%2?5:2;g.strokeStyle=r>460?'#ffdc82':'#c69256';g.stroke();
  }
  for(let i=0;i<48;i++){
    g.rotate(tau/48);
    const ponta=i%2?224:374;
    g.beginPath();g.moveTo(-9,145);g.lineTo(0,ponta);g.lineTo(9,145);g.lineTo(0,180);g.closePath();
    g.fillStyle=i%2?'#a46941':'#edbd74';g.fill();
    g.strokeStyle='#ffc771';g.lineWidth=3;g.strokeRect(-8,426,16,16);
    g.fillRect(-2,473,4,20);
  }
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=2;
  const m=new T.Mesh(new T.CircleGeometry(11,96),new T.MeshBasicMaterial({map:tex}));
  m.rotation.x=-Math.PI/2;m.receiveShadow=true;return m;
}
function a3SolCeu(J,S,T){
  const arte=J.arteSolar||new T.TextureLoader().load('assets/titas/hiperion.webp');
  const u=S.u={arte:{value:arte},aspecto:{value:J.cam.aspect},impacto:{value:0},vida:{value:1}};
  const fundo=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader:`varying vec2 st;
    uniform sampler2D arte;
    uniform float aspecto,impacto,vida;
    void main(){
      float h=min(aspecto<1.? .61 : .76,1.5/aspecto);
      vec2 uv=vec2(.52+(st.x-.5)*h*aspecto/1.5,1.-(1.-st.y)*h);
      vec3 cor=texture2D(arte,clamp(uv,.001,.999)).rgb;
      cor*=mix(.18,.94,smoothstep(.23,.78,st.y));
      gl_FragColor=vec4(cor*vida+vec3(.22,.12,.04)*impacto,1.);
    }`
  }));
  fundo.frustumCulled=false;fundo.renderOrder=-10000;J.cena.add(fundo);
  if(J.leve||J.sutil)return;
  const clipes=['idle','golpe'].map((nome,i)=>{
    const v=document.createElement('video');
    v.muted=true;v.playsInline=true;v.loop=!i;v.preload='auto';
    v.src='assets/titas/hiperion-'+nome+'.webm';
    const tex=new T.VideoTexture(v);
    v.onplaying=()=>{if(S.indice===i)u.arte.value=tex;};
    return {v,tex};
  });
  S.indice=0;
  S.sincronizar=()=>{
    if(!S.ativo)return;
    const i=S.indice;
    clipes[1-i].v.pause();
    const v=clipes[i].v;
    if(document.hidden||J.pausado){v.pause();return;}
    v.play().catch(()=>{
      if(S.ativo&&i===S.indice&&!document.hidden&&!J.pausado){
        u.arte.value=arte;
        if(i){S.indice=0;S.sincronizar();}
      }
    });
  };
  S.golpe=()=>{
    if(!S.ativo||clipes[1].v.readyState<2)return;
    S.indice=1;clipes[1].v.currentTime=0;S.sincronizar();
  };
  S.interromper=clipes[1].v.onended=()=>{S.indice=0;S.sincronizar();};
  document.addEventListener('visibilitychange',S.sincronizar);
  S.fechar=()=>{
    if(!S.ativo)return;
    S.ativo=false;u.arte.value=arte;
    document.removeEventListener('visibilitychange',S.sincronizar);
    for(const {v,tex} of clipes){
      v.onplaying=v.onended=null;v.pause();v.removeAttribute('src');v.load();tex.dispose();
    }
  };
  S.sincronizar();
}
function a3SolAbrir(J,s,e){
  const T=THREE,centro=(s.z0+s.z1)/2;
  const S=J.solar={ativo:true,centro,z:centro+2.2,cura:10};
  J.ov.classList.add('solar');
  for(const o of J.mundoSolar)J.cena.remove(o);
  e.sp.visible=e.sombra.visible=false;e.z=S.z;
  a3SolCeu(J,S,T);
  const disco=a3SolDisco(T);disco.position.set(0,s.y-.01,centro);J.cena.add(disco);
  const pecas=[];
  for(const lado of [-1,1])for(let i=0;i<5;i++){
    const a=.46+i*.31,x=lado*Math.sin(a)*11.4,z=centro+Math.cos(a)*11.4,h=i%2?5.3:3;
    const por=(g,y,cor)=>pecas.push({g,m:new T.Matrix4().makeTranslation(x,s.y+y,z),cor:new T.Color(cor)});
    por(new T.CylinderGeometry(.32,.75,h,5),h/2,0x382436);
    for(const k of [.15,.76,.93])por(new T.CylinderGeometry(.58,.62,.14,5),h*k,0xffad4b);
    por(new T.OctahedronGeometry(.47).scale(1,2.6,1),h+.55,0xffb02f);
  }
  J.cena.add(new T.Mesh(a3dJuntar(T,pecas),new T.MeshPhongMaterial({vertexColors:true})));
  const nucleo=S.nucleo=new T.Group();J.cena.add(nucleo);
  const ouro=new T.MeshBasicMaterial({color:0xffb02c});
  const estrela=S.estrela=new T.Mesh(new T.IcosahedronGeometry(.54,1),new T.MeshBasicMaterial({color:0xfff7b9}));
  nucleo.add(estrela);
  S.aneis=[.72,.92,1.14].map((r,i)=>{
    const m=new T.Mesh(new T.TorusGeometry(r,.039,5,48),ouro);
    if(i===2){
      const pontas=[];
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8;
        pontas.push({g:new T.OctahedronGeometry(.105).scale(1,j%2?2:4,1),cor:new T.Color(0xffdd70),
          m:new T.Matrix4().makeRotationZ(a).setPosition(-1.24*Math.sin(a),1.24*Math.cos(a),0)});
      }
      m.add(new T.Mesh(a3dJuntar(T,pontas),ouro));
    }
    nucleo.add(m);return m;
  });
  a3SolVisual(J,e,1);
}
function a3SolLimitar(S,H){
  const dz=H.z-S.centro,d=Math.hypot(H.x,dz);
  if(d>10.45){H.x*=10.45/d;H.z=S.centro+dz*10.45/d;}
}
function a3SolPunho(J,e){
  const g=e.golpe;
  if(!g.animado&&e.t>=g.prep-TITA_CENAS.hiperion.golpeMs/1000){
    g.animado=true;J.solar.golpe?.();
  }
}
function a3SolPasso(J,e,dt){
  const S=J.solar;e.x=e.vx=e.vz=0;e.z=S.z;
  S.cura-=dt;
  if(S.cura<=0){
    S.cura+=10;
    if(e.quebra<=0&&e.stun<=0&&e.hp<e.max){
      e.hp=Math.min(e.max,e.hp+Math.round(.03*e.max));
      a3dOnda(J,0,e.z,0xffcf46,5,.65);
      a3dAviso('Luz eterna · +3%',850,'ok');
    }
  }
}
function a3SolVisual(J,e,op){
  const S=J.solar,t=J.tempo;
  S.u.aspecto.value=J.cam.aspect;
  S.u.impacto.value=e.flash||0;
  S.u.vida.value=e.vivo?1:Math.max(.1,1-e.t*.8);
  S.nucleo.position.set(0,e.y+1.65+.14*Math.sin(t*3),S.z);
  S.nucleo.scale.setScalar(e.vivo?1+e.flash*.13:Math.max(0,op));
  S.aneis[0].rotation.y=t*2;S.aneis[1].rotation.x=t*1.6;S.aneis[2].rotation.z=t*.45;
  S.estrela.material.color.setHex(e.estado==='prep'?0xff500b:e.quebra>0?0x74fff4:0xfff6c3);
}
