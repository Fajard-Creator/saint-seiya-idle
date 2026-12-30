// As duas esculturas do Blender compartilham a leitura. Cada cena é dona
// das cópias de geometria que entrega ao renderer.
let auroraCarga;
function auroraLer(T){
  if(!auroraCarga)auroraCarga=(async()=>{
    if(!T.GLTFLoader)await loadScript('js/vendor/GLTFLoader.js');
    await loadScript('js/data/aurora-glb.js');
    const bytes=Uint8Array.from(atob(window.KLEOS_GLTF),c=>c.charCodeAt(0));
    const gltf=await new Promise((ok,erro)=>new T.GLTFLoader().parse(bytes.buffer,'',ok,erro));
    return gltf.scene;
  })().catch(e=>{auroraCarga=null;console.warn('Ornamentos indisponíveis',e);return null;});
  return auroraCarga;
}
function auroraRelevo(T){
  const N=128,buf=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=(y*N+x)*4;
    const a=2*Math.PI*x/N,b=2*Math.PI*y/N;
    const grava=Math.sin(6*a+Math.sin(4*b)*2);
    buf[i]=128+Math.round(32*grava+10*Math.sin(39*b+3*a));
    buf[i+1]=128+Math.round(20*Math.cos(4*b)*grava+10*Math.sin(51*a+b));
    buf[i+2]=250;buf[i+3]=255;
  }
  const t=new T.DataTexture(buf,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
// O corredor segue o eixo real, incluindo as duas curvas das bifurcações.
// Uma superfície comum, sem recortes sob os patamares, fecha os dois vales.
function auroraTrama(T,folha){
  const tela=document.createElement('canvas');tela.width=tela.height=512;
  const c=tela.getContext('2d'),r=a3dRuido(folha?91:31).aleat;
  c.fillStyle=folha?'#8a7669':'#958485';c.fillRect(0,0,512,512);
  for(let i=0;i<26000;i++){
    const x=512*r(),y=512*r(),a=r()*6.28,k=folha?1+r()*6:1+28*(1-i/26000)**8;
    const v=Math.floor(32+223*r());c.fillStyle='rgba('+v+','+v+','+v+','+(folha?.68:.35)+')';
    c.beginPath();c.ellipse(x,y,k,k*(folha?.51:.28),folha?a:a*.18,0,Math.PI*2);c.fill();
  }
  const tx=new T.CanvasTexture(tela);tx.wrapS=tx.wrapT=T.RepeatWrapping;return tx;
}
function auroraVale(J,T){
  if(J.mundo)return;   /* v1.50: o terreno novo já é um só (mundo-obra3d.js) */
  const N=56,p=[],uv=[],cores=[],idx=[],rnd=a3dRuido(107+J.nivel),col=new T.Color();
  const amb=a3Ambiente(J),terra=amb?amb.terra:[0xa68770,0x796953,0x445650];   /* v0.74: chão no elemento do domínio */
  const n=Math.ceil(J.fimZ+64),altura=(x,z)=>{
    const s=a3dSeg(J,z),centro=a3Eixo(s,z),w=a3Largura(s,z);
    const d=(s.bif?Math.abs(Math.abs(x)-Math.abs(centro)):Math.abs(x-centro))-w;
    const y=a3dChao(J,z),onda=rnd.fbm(x*.088,z*.085);
    const dist=Math.max(0,d-1.25);
    const queda=Math.min(1,dist/6);
    const montanha=T.MathUtils.smoothstep(dist,6,39)*(1.1+12*onda);
    const h=y-(s.t==='escada'?.66:.31)-queda*(.84+1.9*onda)+montanha;
    return h;
  };
  for(let j=0;j<=n;j++){
    const z=j-25;
    for(let i=0;i<=N;i++){
      const x=(i-N/2)*2,y=altura(x,z);
      p.push(x,y,z);uv.push(x/6,z/6);
      const tom=rnd.fbm(x*.18,z*.15);
      col.setHex(tom>.64?terra[0]:tom>.37?terra[1]:terra[2]).convertSRGBToLinear();
      col.multiplyScalar(.65+tom*.62);cores.push(col.r,col.g,col.b);
      if(j&&i){const a=j*(N+1)+i,b=a-N-1;idx.push(b-1,a-1,b,b,a-1,a);}
    }
  }
  const g=new T.BufferGeometry();
  for(const [k,v,d] of [['position',p,3],['color',cores,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,d));
  g.setIndex(idx);g.computeVertexNormals();
  const solo=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:3,
    map:auroraTrama(T,false),bumpMap:J.pedraVia||null,bumpScale:.18}));
  solo.userData.faixas={zA:-25,passo:1,nz:n,linha:N*6};
  J.cena.add(solo);J.terreno.push(solo);J.vale=solo;
  const bosque=[];
  for(const s of J.seg){
    if(s.t==='arena')continue;   /* v0.70: sem o sol dourado sobre os arcos das arenas (tapava os inimigos) */
    for(let z=s.z0+2;z<s.z1-1;z+=5+3*rnd.aleat()){
      for(const lado of [-1,1]){
        const x=(s.bif?lado*Math.abs(a3Eixo(s,z)):a3Eixo(s,z))+lado*(a3Largura(s,z)+3.3+3*rnd.aleat());
        bosque.push([x,altura(x,z)-.2,z,.72+rnd.aleat()*.86,rnd.aleat()*6]);
      }
    }
  }
  J.bosque=bosque;J.selosVale=[];
  const dom=a3Dominio(J.nivel);
  if(dom&&dom.inicio>1){
    J.sol.color.setHex(dom.metal).lerp(new T.Color(0xfff3e5),.55);
    if(!amb)solo.material.color.setHex(dom.metal).lerp(new T.Color(0xffffff),.39);
    J.cena.fog.color.setHex(dom.nevoa);
  }
  if(J.nivel===1){
    J.cena.fog.color.setHex(0x988092);
    J.sol.color.setHex(0xffdbab);J.sol.intensity=1.35;
  }
}
function auroraInstalar(J,T,glb){
  if(!glb||!J.vivo||!J.bosque)return;
  const matriz=new T.Object3D();
  function lote(nome,lista,max,metal){
    const geo=glb.getObjectByName(nome).geometry.clone();
    const mat=metal?new T.MeshStandardMaterial({vertexColors:true,metalness:.47,roughness:.33,emissive:0x4e2308}):
      new T.MeshLambertMaterial({vertexColors:true,map:auroraTrama(T,true),side:T.DoubleSide});
    const amb=a3Ambiente(J);
    if(amb&&!metal&&geo.attributes.color){   /* v0.74: folhagem no tom do domínio, com a luz e a sombra originais */
      const c=geo.attributes.color,f=new T.Color(amb.folhas).convertSRGBToLinear(),a=c.array,n=c.itemSize;
      const esc=!c.normalized?1:a instanceof Uint8Array?255:a instanceof Uint16Array?65535:1,nova=new Float32Array(c.count*3);   /* r128 não desnormaliza */
      for(let k=0;k<c.count;k++){const l=Math.min(1.6,(a[k*n]*.3+a[k*n+1]*.55+a[k*n+2]*.15)/esc*3.2);nova.set([f.r*l,f.g*l,f.b*l],k*3);}
      geo.setAttribute('color',new T.BufferAttribute(nova,3));
    }
    if(!metal){
      const p=geo.attributes.position,uv=[];
      for(let k=0;k<p.count;k++)uv.push((p.getX(k)+p.getZ(k)*.37)/3,(p.getY(k)+p.getZ(k)*.57)/3);
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    const m=new T.InstancedMesh(geo,mat,max);m.count=0;m.frustumCulled=false;
    J.cena.add(m);if(J.mundoSolar)J.mundoSolar.push(m);
    return z=>{
      let i=0;
      for(const [x,y,p,s,a] of lista){
        if(p<z-12||p>z+72)continue;
        matriz.position.set(x,y,p);matriz.rotation.y=a??Math.PI;matriz.scale.setScalar(s);matriz.updateMatrix();
        m.setMatrixAt(i++,matriz.matrix);
        if(i>=(J.leve?Math.ceil(max/2):max))break;
      }
      m.count=i;m.instanceMatrix.needsUpdate=true;
    };
  }
  const folhas=lote('Loureiro',J.bosque,16,false);
  let ant;
  J.atualizaVale=z=>{const setor=Math.floor(z/3);if(setor===ant)return;ant=setor;folhas(z);};
  J.atualizaVale(0);
}
async function auroraTitulo(el){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  try{
    if(!window.THREE)await loadScript('js/vendor/three-r128.min.js');
    const T=THREE,glb=await auroraLer(T);
    if(!glb||!el.isConnected||el.classList.contains('saindo'))return;
    const r=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    const cena=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.1,45);
    const sol=new T.Mesh(glb.getObjectByName('Helios').geometry.clone(),
      new T.MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.34,emissive:0x512507}));
    const luz=new T.PointLight(0xffb85e,2,14),ar=new T.HemisphereLight(0xffedd1,0x8c5061,1.34);
    cena.add(sol,luz,ar);
    const pontos=[],cor=new T.PointsMaterial({color:0xffcb77,size:.031,transparent:true,opacity:.8});
    for(let i=0;i<165;i++)pontos.push(7*Math.sin(i*42),4*Math.cos(i*81),2*Math.sin(i*.9));
    const cinzas=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pontos,3)),cor);
    cena.add(cinzas);
    r.outputEncoding=T.sRGBEncoding;r.domElement.className='aurora-sol';
    el.querySelector('.ab-veu').after(r.domElement);el.classList.add('contem-sol');
    const tam=()=>{const a=el.clientWidth/Math.max(1,el.clientHeight*.39);cam.aspect=a;cam.updateProjectionMatrix();
      r.setSize(Math.round(Math.min(1100,el.clientWidth)),Math.round(Math.min(1100,el.clientWidth)/a),false);
      sol.scale.setScalar(Math.min(.75,a*.66));};
    tam();window.addEventListener('resize',tam);
    let ultimo=-100,id;
    const quadro=ms=>{
      if(!el.isConnected||el.classList.contains('saindo')){
        removeEventListener('resize',tam);
        for(const o of [sol,cinzas]){o.geometry.dispose();o.material.dispose();}
        r.dispose();r.forceContextLoss();return;
      }
      id=requestAnimationFrame(quadro);if(ms-ultimo<40||document.hidden)return;
      ultimo=ms;const t=ms*.001;
      luz.position.set(3.1*Math.sin(t*.68),2,2.4);luz.intensity=2.9+.32*Math.sin(t*4);
      sol.rotation.y=.16*Math.sin(t*.61);sol.position.y=.12*Math.sin(t*.83);
      cinzas.rotation.z=t*.042;cam.position.set(.58*Math.sin(t*.44),.29,5.7+.18*Math.cos(t*.53));
      cam.lookAt(0,0,0);r.render(cena,cam);
    };
    id=requestAnimationFrame(quadro);
  }catch(erro){console.warn('Abertura em modo leve',erro);}
}

// O quinto domínio segue o Gigante do Etna da Caçada.
const A3_DOMINIOS=[
  ['Hipérion','hiperion',0x80485d,0xe39a74,['lobo','harpia','satiro']],
  ['Cronos','cronos',0x48405c,0xcdad79,['automato','sacerdote','hoplita']],
  ['Tifão','tifao',0x823837,0xff8945,['ciclope','harpia','automato']],
  ['Kraken','kraken',0x275663,0x7ff6ec,['gorgona','hoplita','sacerdote']],
  ['Encélado','encelado',0x572719,0xff893e,['lobo','harpia','gorgona']],
  ['Équidna','equidna',0x472942,0xd989b1,['gorgona','satiro','esqueleto']],
  ['Hecatonquiro','hecatonquiro',0x303041,0x95aff8,['ciclope','automato','hoplita']]
].map(([nome,id,nevoa,metal,tropa],i)=>({nome,id,nevoa,metal,tropa,inicio:i*12+1,fim:i*12+12}));
function a3Dominio(n){
  return Number.isInteger(n)?A3_DOMINIOS[Math.floor((n-1)/12)]:undefined;
}
function a3MapaDominios(E,n){
  const dom=a3Dominio(n), limite=a3LimiteTemplos(E);
  if(!dom)return '';
  return `<details class="a3-arcos"><summary>Domínio de ${dom.nome} · ${a3TemaDominio(n)?.elemento||"luz"} · ${n-dom.inicio+1}/12</summary>
    ${A3_DOMINIOS.map(d=>{
      let estrelas=0;
      for(let k=d.inicio;k<=d.fim;k++)estrelas+=E.estrelas[k]||0;
      return `<button ${d.inicio>limite?'disabled':''} onclick="A3=A3||{};A3.nivelSel=${Math.min(d.fim,limite)};closeModal();abrirAscensao3D()">
        <b>${d.inicio}–${d.fim}　${d.nome}</b><span>${d.inicio>limite?'Bloqueado':estrelas+' / 36 ★'}</span></button>`;
    }).join('')}</details>`;
}
