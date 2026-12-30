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
    if(!s.onda.sub&&!s.onda.mobs.includes('lepus'))s.onda.mobs[s.onda.mobs.length-1]=tropa[(n+i)%3];   // v1.24: a arena do Rei Lépus fica só com o bando
  });
}
// Pavimento em um único disco. As juntas, os raios e as incrustações
// são gravados na textura uma vez, sem objetos individuais por ladrilho.
function a3SolDisco(T,J){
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
  const nR=a3ArenaColosso(J).raios;   /* v1.32 */
  for(let i=0;i<nR;i++){
    g.rotate(tau/nR);
    const ponta=i%2?224:374;
    g.beginPath();g.moveTo(-9,145);g.lineTo(0,ponta);g.lineTo(9,145);g.lineTo(0,180);g.closePath();
    g.fillStyle=i%2?'#a46941':'#edbd74';g.fill();
    g.strokeStyle='#ffc771';g.lineWidth=3;g.strokeRect(-8,426,16,16);
    g.fillRect(-2,473,4,20);
  }
  if(J.pedraHD){
    g.resetTransform();g.globalCompositeOperation='overlay';g.globalAlpha=.69;g.drawImage(J.pedraHD.cor,0,0,1024,1024);
  }
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=2;
  const m=new T.Mesh(new T.CircleGeometry(11,96),new T.MeshPhongMaterial({map:tex,shininess:26,specular:0x47222a}));
  const amb=J.colosso&&J.colosso.q&&a3Ambiente(J);if(amb)m.material.color.setRGB(...amb.pano);   /* v0.74: piso no tema do colosso */
  m.rotation.x=-Math.PI/2;m.receiveShadow=true;return m;
}
/* v1.32: cada colosso tem a sua silhueta de pilar e de coroa e o seu número de raios no disco (mesma malha fundida:
   zero chamadas de desenho a mais). O Hipérion fica como antes. */
const A3_ARENA_COLOSSO={
  hiperion:{n:5,lados:5,alt:[1.8,3.4],fuste:[.32,.75],coroa:'raios',raios:48},
  cronos:{n:4,lados:4,alt:[2.6],fuste:[.42,.62],coroa:'ampulheta',raios:24},
  tifao:{n:6,lados:6,alt:[1.4,2.6,3.8],fuste:[.28,.8],coroa:'chamas',raios:36},
  kraken:{n:5,lados:7,alt:[2.2,3],fuste:[.36,.7],coroa:'concha',raios:32},
  encelado:{n:5,lados:5,alt:[1.2,3.6,2],fuste:[.5,.85],coroa:'partido',raios:40},
  equidna:{n:6,lados:8,alt:[2,2.8],fuste:[.3,.6],coroa:'serpente',raios:30},
  hecatonquiro:{n:6,lados:6,alt:[3.2,2.4],fuste:[.34,.7],coroa:'mao',raios:50}
};
function a3ArenaColosso(J){return A3_ARENA_COLOSSO[J&&J.colosso&&J.colosso.id]||A3_ARENA_COLOSSO.hiperion;}
function a3ArenaCoroa(T,tipo,por,h,cOuro,cPonta,i){
  const pe=(geo,y,cor)=>por(geo,h+y,cor);
  if(tipo==='ampulheta'){pe(new T.CylinderGeometry(.5,.06,.7,8),.35,cOuro);pe(new T.CylinderGeometry(.06,.5,.7,8),1.05,cOuro);pe(new T.TorusGeometry(.55,.05,5,16).rotateX(Math.PI/2),.7,cPonta);return;}
  if(tipo==='chamas'){for(let j=0;j<3;j++){const g=new T.OctahedronGeometry(.3).scale(.5,j?3:4.4,.6).rotateZ((j-1)*.35).rotateY(j*2.1);pe(g,.9,j?cPonta:cOuro);}return;}
  if(tipo==='concha'){pe(new T.TorusGeometry(.5,.09,5,14,Math.PI),.25,cOuro);for(let j=0;j<4;j++){const g=new T.ConeGeometry(.09,.9,5).rotateZ((j-1.5)*.5);pe(g,.75,cPonta);}return;}
  if(tipo==='partido'){pe(new T.BoxGeometry(.8,.55,.7).rotateZ(.5).rotateY(i),.1,cPonta);pe(new T.OctahedronGeometry(.28).scale(1,1.6,1),.5,cOuro);return;}
  if(tipo==='serpente'){for(let j=0;j<3;j++)pe(new T.TorusGeometry(.5-j*.12,.08,5,18).rotateX(Math.PI/2),.12+j*.22,j%2?cPonta:cOuro);pe(new T.ConeGeometry(.12,.5,6),.9,cOuro);return;}
  if(tipo==='mao'){for(let j=0;j<3;j++){const g=new T.BoxGeometry(.16,1.1,.16).translate(0,.55,0).rotateZ((j-1)*.42);pe(g,.1,j===1?cOuro:cPonta);}return;}
  for(let j=0;j<5;j++){   /* raios do sol (Hipérion, como antes) */
    const geo=new T.OctahedronGeometry(.37).scale(.6,j===0?3.6:2.2,.8);
    const a=j*Math.PI/2;
    geo.translate(j?.39*Math.sin(a):0,0,j?.39*Math.cos(a):0);
    por(geo,h+.48,j?cPonta:cOuro);
  }
}
function a3SolAbrir(J,s,e){
  const T=THREE,centro=(s.z0+s.z1)/2;
  const S=J.solar={ativo:true,centro,z:centro+2.2,cura:10};
  J.ov.classList.add('solar');
  for(const o of J.mundoSolar)J.cena.remove(o);
  if(typeof a3dSoltarObjetos==='function')a3dSoltarObjetos([...(J.mundoSolar||[]),...(J.salaOculta||[])],J.mundo&&J.mundo.tex?Object.values(J.mundo.tex):[]); J.mundoSolar=[]; J.salaOculta=[]; /* crash iOS: mundo nao fica residente no chefe */
  e.sp.visible=e.sombra.visible=false;e.z=S.z;
  S.piso=s.y; S.chefe=e; a3Colosso(J,S,T);
  if(S.t3){t3Arena(J,S,T,e);a3SolNucleo(J,S,T);a3SolVisual(J,e,1);return;}
  a3Eclipse(J,S,T);
  if(S.relogio&&S.halo)S.halo.visible=false;   /* v1.01: no Cronos o Relógio das Eras toma o lugar do sol */
  const disco=a3SolDisco(T,J);disco.position.set(0,s.y-.01,centro);J.cena.add(disco);
  const pecas=[],tm=S.tema,amb=tm&&a3Ambiente(J);
  const cPedra=amb?amb.terra[2]:0x382436,cAro=a3TemaHex(tm,'cobre',0xffad4b),cPonta=a3TemaHex(tm,'brasa',0xaa6328),cOuro=a3TemaHex(tm,'ouro',0xffc665);
  const AR=a3ArenaColosso(J);   /* v1.32 */
  for(const lado of [-1,1])for(let i=0;i<AR.n;i++){
    const a=.89+i*1.16/(AR.n-1),x=lado*Math.sin(a)*11.4,z=centro+Math.cos(a)*11.4,h=AR.alt[i%AR.alt.length];
    const por=(g,y,cor)=>pecas.push({g,m:new T.Matrix4().makeTranslation(x,s.y+y,z),cor:new T.Color(cor)});
    por(new T.CylinderGeometry(AR.fuste[0],AR.fuste[1],h,AR.lados),h/2,cPedra);
    for(const k of [.15,.76,.93])por(new T.CylinderGeometry(.58,.62,.14,AR.lados),h*k,cAro);
    a3ArenaCoroa(T,AR.coroa,por,h,cOuro,cPonta,i);
    for(let j=0;j<5;j++)por(new T.CylinderGeometry(.575,.59,.054,AR.lados),h*.72+j*.083,cOuro);
  }
  J.cena.add(new T.Mesh(a3dJuntar(T,pecas),new T.MeshPhongMaterial({vertexColors:true})));
  a3SolNucleo(J,S,T);
  if(typeof a3TitaCenario==='function')a3TitaCenario(J,S,e);   /* v1.44: cenário próprio do titã (titas-cena.js) */
  a3SolVisual(J,e,1);
}
function a3SolNucleo(J,S,T){
  const tm=S.tema||(J.colosso&&J.colosso.q?J.colosso:null),amb=tm&&a3Ambiente(J);
  const nucleo=S.nucleo=new T.Group();J.cena.add(nucleo);
  const ouro=new T.MeshBasicMaterial({color:a3TemaHex(tm,'ouro',0xffb02c)});
  const estrela=S.estrela=new T.Mesh(new T.IcosahedronGeometry(.54,1),new T.MeshBasicMaterial({color:amb?new T.Color(amb.sol).lerp(new T.Color(0xffffff),.5):0xfff7b9}));
  nucleo.add(estrela);
  S.aneis=[.72,.92,1.14].map((r,i)=>{
    const m=new T.Mesh(new T.TorusGeometry(r,.039,5,48),ouro);
    if(i===2){
      const pontas=[];
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8;
        pontas.push({g:new T.OctahedronGeometry(.105).scale(1,j%2?2:4,1),cor:new T.Color(a3TemaHex(tm,'ouro',0xffdd70)),
          m:new T.Matrix4().makeRotationZ(a).setPosition(-1.24*Math.sin(a),1.24*Math.cos(a),0)});
      }
      m.add(new T.Mesh(a3dJuntar(T,pontas),ouro));
    }
    nucleo.add(m);return m;
  });
}
function a3SolLimitar(S,H){
  H.z=Math.min(H.z,S.z+1.05);
  const dz=H.z-S.centro,d=Math.hypot(H.x,dz);
  if(d>10.45){H.x*=10.45/d;H.z=S.centro+dz*10.45/d;}
}
/* v1.00: ritmo do colosso (PROVISÓRIO). Fora da janela a pele de pedra absorve quase todo o dano; na mão cravada o
   núcleo fica exposto; com a postura quebrada o peito desce até a plataforma (o bônus da quebra já vale em a3dFerir). */
const A3_COLOSSO_JANELA={dur:2.6,exposto:1.5,pedra:.55,aviso:'A mão cravou! Ataque o núcleo',avisoPedra:'Pele de pedra · espere a mão cravar'};
function a3ColossoDanoMult(J,e){
  const S=J.solar;if(!S)return 1;
  if(S.janela&&S.janela.t>0)return A3_COLOSSO_JANELA.exposto;
  if(e.quebra>0)return 1;
  if(!(S.avisoPedra>J.tempo)){S.avisoPedra=J.tempo+6;a3dAviso(e.tipo==="kraken"?"Espere o tentáculo cravar":A3_COLOSSO_JANELA.avisoPedra,1300);}
  return A3_COLOSSO_JANELA.pedra;
}
function a3SolPasso(J,e,dt){
  const S=J.solar;e.vx=e.vz=0;
  /* v1.00: o alvo da equipe acompanha o ponto fraco: na mão cravada durante a janela, senão no peito (frente da plataforma) */
  const Jn=S.janela;
  if(Jn)Jn.t-=dt;
  if(Jn&&Jn.t>0){e.x=Jn.x;e.z=Math.min(Jn.z,S.z);e.cd=Math.max(e.cd||0,Jn.t+.35);}
  else{if(Jn)S.janela=null;e.x=0;e.z=S.z;}
  if(e.tipo==='cronos')a3CronosPasso(J,e,dt);
  S.cura-=dt;
  if(S.cura<=0){
    S.cura+=10;
    if(e.quebra<=0&&e.stun<=0&&e.hp<e.max){
      e.hp=Math.min(e.max,e.hp+Math.round(.03*e.max));
      a3dOnda(J,0,e.z,a3TemaHex(S.tema,'ouro',0xffcf46),5,.65);
      a3dAviso((J.colosso?J.colosso.cura:'Luz eterna')+' · +3%',850,'ok');
    }
  }
}
function a3SolVisual(J,e,op){
  const S=J.solar,t=J.tempo;
  a3AnimarColosso(J,e);
  if(S.relogio&&!S.t3)a3CronosAnimar(J,S,e);
  S.nucleo.scale.setScalar(e.vivo?.51+e.flash*.059:Math.max(0,op)*.51);
  S.aneis[0].rotation.y=t*2;S.aneis[1].rotation.x=t*1.6;S.aneis[2].rotation.z=t*.45;
  S.estrela.material.color.setHex(e.estado==='prep'?0xff500b:e.quebra>0?0xffd36a:0xfff6c3);
}

// Lajes com veios, cantos chanfrados e duas faixas de marchetaria. O mapa
// inteiro reutiliza a mesma textura e o mesmo material, variando o UV da via.
function a3SolEstrada(J,T){
  if(J.lajes)return J.lajes;
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d'),R=a3dRuido(J.nivel*46);
  g.fillStyle='#140f1c';g.fillRect(0,0,1024,1024);
  for(let j=0;j<8;j++)for(let i=-1;i<5;i++){
    const x=i*192+128+(j%2)*96,y=j*128;
    g.fillStyle=['#574857','#544958','#594f5d','#4f4152'][Math.floor(R.aleat()*4)];
    g.fillRect(x+1,y+1,190,126);
    g.fillStyle='#a38e74';g.fillRect(x+2,y+2,187,2);g.fillRect(x+2,y+3,2,121);
    g.fillStyle='#2b222e';g.fillRect(x+3,y+124,186,3);g.fillRect(x+188,y+3,3,120);
  }
  for(const x of [64,960]){
    g.fillStyle='#211e2c';g.fillRect(x-64,0,128,1024);
    for(const dx of [-60,-47,47,60]){
      g.fillStyle='#c6944b';g.fillRect(x+dx-3,0,6,1024);
      g.fillStyle='#f4ca85';g.fillRect(x+dx,0,2,1024);
    }
    for(let j=0;j<8;j++){
      g.save();g.translate(x,64+128*j);g.scale(.7,1);g.rotate(Math.PI/4);
      g.lineWidth=6;g.strokeStyle='#d19b4c';g.strokeRect(-36,-36,72,72);
      g.fillStyle='#d1a05c';g.fillRect(-14,-14,28,28);g.restore();
    }
  }
  for(let i=0;i<42;i++){
    let x=R.aleat()*1024,y=R.aleat()*1024;
    g.beginPath();g.moveTo(x,y);
    for(let j=0;j<11;j++){x+=R.aleat()*19-5;y+=R.aleat()*24-7;g.lineTo(x,y);}
    g.lineWidth=R.aleat()*2;g.strokeStyle='#1a131fa0';g.stroke();
  }
  if(J.pedraHD){
    g.globalCompositeOperation='overlay';g.globalAlpha=.78;g.drawImage(J.pedraHD.cor,0,0,1024,1024);
  }
  const mapa=new T.CanvasTexture(c);mapa.wrapT=T.RepeatWrapping;mapa.encoding=T.sRGBEncoding;
  mapa.anisotropy=Math.min(J.movel?A3D_ANISO_CEL:8,J.r.capabilities.getMaxAnisotropy());
  const m=J.lajes=new T.MeshPhongMaterial({map:mapa,specular:0x433449,shininess:23});
  if(!J.leve&&J.pedraHD){
    const n=new T.Texture(J.pedraHD.relevo);n.wrapT=T.RepeatWrapping;n.needsUpdate=true;
    m.normalMap=n;m.normalScale.set(.58,.58);
  }
  return m;
}
// Recorta apenas as peças de cenário entre a câmera e o grupo.
// O piso permanece inteiro e o recorte usa o mesmo plano em todos os lotes.
function a3Passagem(J,m){
  const plano=J.planoVia||(J.planoVia={value:new THREE.Vector2()});
  m.onBeforeCompile=sh=>{
    sh.uniforms.limiteVia=plano;
    sh.vertexShader='varying vec2 faixaVia;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 localVia=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        localVia=instanceMatrix*localVia;
      #endif
      faixaVia=(modelMatrix*localVia).yz;`);
    sh.fragmentShader='varying vec2 faixaVia;uniform vec2 limiteVia;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      if(faixaVia.y<limiteVia.y && faixaVia.x>limiteVia.x)discard;`);
  };
}
function a3SolArquitetura(J,T,s){
  const {por,aro,fita,lote}=a3Forja(T);
  const cobre=0xc78a42,ouro=0xffcd75,obsidiana=0x352635;
  const z=s.z0+s.comp*.5,r=a3Largura(s,z)+.55,y=s.y,x=a3Eixo(s,z);
  if(!s.bif){
    for(const k of [0,.37,.58]){
      por(new T.TorusGeometry(r+k,k===.37?.176:.064,5,46,Math.PI),k===.37?obsidiana:cobre,x,y,z);
    }
    for(let i=1;i<32;i++){
      const a=i*Math.PI/32,w=i%4===0?.95:.43;
      por(new T.OctahedronGeometry(.18).scale(1,w/.18,1.45),i%4===0?ouro:cobre,x+Math.cos(a)*(r+.32),y+Math.sin(a)*(r+.32),z-.15,a-Math.PI/2);
    }
    for(const d of [-1,1]){
      for(const h of [.45,1,4.9,5.25,5.9]){
        por(new T.CylinderGeometry(.76,.93,.26,8),cobre,x+d*r,y+h,z);
      }
      por(new T.CylinderGeometry(.39,.85,6,8),obsidiana,x+d*r,y+3,z);
    }
    const cy=y+r+.44;
    for(const k of [.81,1.06,1.34])aro(cobre,x,cy,z,k,.061);
    por(new T.IcosahedronGeometry(.72,1),0x451824,x,cy,z);
    por(new T.OctahedronGeometry(.37).scale(.64,1.8,.4),ouro,x,cy,z-.72);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      por(new T.OctahedronGeometry(.113).scale(1,i%2?2:5,1),ouro,x-Math.sin(a)*1.48,cy+Math.cos(a)*1.48,z,a);
    }
  }
  // Balizas laterais de fogo e estandartes da guarda.
  const focos=[];
  for(let i=5;i<s.comp-3;i+=12){
    const Z=s.z0+i+.5,X=a3Eixo(s,Z);
    for(const lado of [-1,1]){
      if(s.bif&&lado*X<0&&Math.abs(X)<s.meia+.3)continue;
      const bx=X+lado*(a3Largura(s,Z)-.5),h=s.praca?1.21:s.curva?1.52:3.55;
      por(new T.CylinderGeometry(.51,.25,.42,9),obsidiana,bx,y+h,Z);
      aro(cobre,bx,y+h+.2,Z,.51,.054,Math.PI/2,12);
      for(let j=0;j<5;j++){
        const dx=Math.cos(j*2.7)*.22;
        fita(j%2?0xffb222:0xff6923,[[bx+dx,y+h+.12,Z,.139],[bx+dx*.88,y+h+.54,Z,.168],[bx+dx*.32,y+h+1+j*.09,Z,0]],1.24);
      }
      focos.push(bx,y+h+.64,Z);
      if(s.praca){
        const Xb=bx+lado*1.6,Yb=y+(s.final?3.79:1.79);
        aro(ouro,Xb,Yb,Z-.61,.294,.036,0,12);
        por(new T.OctahedronGeometry(.115).scale(1,3.6,.5),ouro,Xb,Yb,Z-.65);
        for(const d of [-1,1])por(new T.BoxGeometry(.046,2.62,.026),cobre,Xb+d*.34,Yb,Z-.617);
      }
    }
  }
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x8d6547,emissive:0x140702});
  a3Passagem(J,mat);lote(mat,s.lote);
  const pontos=new T.BufferGeometry();pontos.setAttribute('position',new T.Float32BufferAttribute(focos,3));
  if(!J.luzVia)J.luzVia=new T.PointsMaterial({map:a3dTexBrilho(T,[[0,'#fffadc'],[.11,'#ffbe58ef'],[.35,'#ff631376'],[1,'#ff411000']]),
    size:3.8,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  s.lote.add(new T.Points(pontos,J.luzVia));
}
