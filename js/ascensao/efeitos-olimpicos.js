/* KLEOS · efeitos em coordenadas da arena. Nenhum sorteio da simulação é usado aqui. */
const A3_CORES = {atena:0x52ffdb, ares:0xff693f, hermes:0xffd26c};
function a3Cor(J){ return A3_CORES[J.domId] || A3_CORES.atena; }
function a3Discreto(){ return S.settings.fxReduz || matchMedia('(prefers-reduced-motion: reduce)').matches; }

/* Selo gravado no plano dos pés. Cada bênção usa uma constelação diferente. */
function a3Selo(J,T){
  a3Passadeira(J,T); a3Mosaico(J,T);
  const tela = document.createElement('canvas'); tela.width = tela.height = 384;
  const p = tela.getContext('2d'), volta = Math.PI*2;
  p.translate(192,192); p.strokeStyle = p.fillStyle = '#fff'; p.shadowBlur = 5; p.shadowColor = '#fff';
  for (const r of [122,142,176]){
    p.beginPath(); p.arc(0,0,r,0,volta); p.lineWidth = r===142 ? 4 : 2; p.stroke();
  }
  for (let i=0;i<48;i++){
    p.rotate(volta/48);
    if (i%6) p.fillRect(-1,151,2,i%3 ? 9 : 18);
    else { p.beginPath(); p.moveTo(0,182); p.lineTo(8,159); p.lineTo(0,135); p.lineTo(-8,159); p.fill(); }
  }
  const pontas = {ares:5, atena:8, hermes:7}[J.domId] || 8;
  p.beginPath();
  for(let i=0;i<2*pontas;i++){ const r = i%2 ? 80 : 122; p.lineTo(0,r); p.rotate(Math.PI/pontas); }
  p.closePath(); p.stroke();
  const mat = new T.MeshBasicMaterial({map:new T.CanvasTexture(tela),color:a3Cor(J),depthWrite:false,transparent:true,blending:T.AdditiveBlending});
  const selo = J.seloDom = new T.Mesh(new T.PlaneGeometry(2.5,2.5),mat);
  selo.rotation.order='YXZ'; selo.rotation.x=-Math.PI/2; J.cena.add(selo);
  J.luzDom = new T.PointLight(a3Cor(J),.5,5,2); J.cena.add(J.luzDom);
  J.sutil = a3Discreto();
  if (J.sutil) return;
  const pos=[];
  for(let i=1;i<=96;i++) pos.push(Math.sin(i*73)*7, (i*.63)%6, (i*4.07)%17-5);
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  J.faiscasDom = new T.Points(g,new T.PointsMaterial({color:0xffcf88,size:.038,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending}));
  J.cena.add(J.faiscasDom);
}
function a3PassoSelo(J,dt){
  const h=J.h, selo=J.seloDom;
  if (!selo || !h) return;
  const seg=a3dSeg(J,h.z), carga=h.estado==='esp' ? Math.sin(Math.PI*Math.min(1,h.t/h.kit.esp.fim)) : 0;
  const pulso=J.sutil ? 0 : .08*Math.sin(J.tempo*3);
  selo.position.set(h.x,h.y+(seg.t==='arena' ? .04 : .16),h.z);
  selo.rotation.x= -Math.PI/2-(seg.t==='escada'?Math.atan2(seg.alto,seg.fundo):0);
  selo.rotation.z=J.sutil?0:J.tempo*.32;
  selo.scale.setScalar(1+carga*(J.g3?.25:.85)); selo.material.opacity=h.caido?0:J.sutil?.64:(.20+pulso*.4)*(1-carga*.8);   /* v1.50: marca discreta; quem brilha é o golpe */
  J.luzDom.position.set(h.x,h.y+1.6,h.z-.95);
  J.luzDom.intensity=J.sutil ? .45 : .58+carga*2.3+(J.pulsoDom||0);
  if(J.g3){J.luzDom.intensity*=.55;J.luzDom.color.setHex(a3CorElemento(h));J.seloDom.material.color.setHex(a3CorElemento(h));}   /* v1.50: a luz e a marca do líder vestem a cor dele */
  J.pulsoDom=(J.pulsoDom||0)*Math.exp(-dt*10);
  if(J.faiscasDom){
    const a=J.faiscasDom.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const y=a.getY(i)+dt*(.4+(i%7)*.11);
      a.setY(i,y>6?y-6:y);
    }
    a.needsUpdate=true;
    J.faiscasDom.position.set(Math.sin(J.tempo*.5)*.7,h.y,h.z);
  }
}
/* Fitas trianguladas. A lâmina abre o arco na direção do alvo e o tecido de luz
   afina nas pontas. Os feitiços sobem em hélice em torno do corpo. */
function a3Fita(J,H,tipo){
  // A água já indica o alcance de Maré e Dilúvio. Reserve a fita para o corte físico.
  if(H.k==='poseidon' && tipo!=='golpe')return;
  if(J.sutil || !J.seloDom) return;
  if(typeof g3==='function'&&g3(J)){J.efeitos.push({o:new THREE.Object3D(),t:0,dur:.3,fita:true,g3(){}});if(H===J.h)J.pulsoDom=tipo==='esp'?2.6:H.combo===a3dUltimo(H)?1.5:.65;return;}   /* v1.50: o rastro da lâmina e as assinaturas tomaram o lugar do arco no chão */
  const T=THREE, esp=tipo==='esp', hab=tipo==='hab', tiro=H.kit.tiro && tipo==='golpe';
  const pesado=tipo==='golpe' && H.combo===a3dUltimo(H) && !tiro, corte=!esp && !hab && !tiro;
  const cores={poseidon:0x498997,hades:0x4bffdd,hercules:0xff9947,phaedra:0xe071ff,perseu:0xffe493,panaceia:0x68ffa5,zeus:0x9cd5ff,thalassa:0x30dff9};
  const cor=new T.Color(cores[H.k] || a3Cor(J));
  const v=[], c=[], ix=[], n=40, sentido=H.combo===1?-1:1;
  for(let j=0;j<(esp?3:hab?2:1);j++){
    const base=v.length/3;
    for(let i=0;i<=n;i++){
      const t=i/n, f=Math.sin(Math.PI*t), a=esp?t*5.4+j*2*Math.PI/3:hab?t*4.4+j*Math.PI:tiro?t*6.28:(t-.5)*2.75*sentido;
      const r=esp?1.8-t*.87:hab?2.3:tiro ? .67 : pesado?2.65:2.18;
      for(let borda=0;borda<3;borda++){
        const b=(borda-1)*f, l=r+b*(borda===2?.047:pesado?.39:.23);
        if(esp || hab) v.push(l*Math.sin(a),.12+t*(esp?3.5:1.4)+b*.14,l*Math.cos(a));
        else if(tiro) v.push(l*Math.sin(a),1.35+l*Math.cos(a),.85+t*.6);
        else if(H.giroSaida) v.push(l*Math.sin(a*2),.87+.24*Math.sin(2*a)+b*.22,l*Math.cos(a*2));
        else if(pesado) v.push(.32*Math.sin(a),1.25-l*Math.sin(a)*.63,l*Math.cos(a));
        else v.push(l*Math.sin(a),1.12+.54*Math.sin(a)*sentido,l*Math.cos(a));
        // Filete de luz no gume, borda pigmentada e cauda que se dissipa.
        const nucleo=borda===1, fim=Math.min(1,f*4);
        const w=(nucleo?1.32:borda===2?.35:0)*fim;
        if(nucleo){const luz=(H.k==='poseidon'?.52:.33)*fim;c.push(cor.r*w+luz,cor.g*w+luz,cor.b*w+luz);continue;}
        c.push(cor.r*w,cor.g*w,cor.b*w);
      }
      const k=base+i*3;
      if(i) ix.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  m.position.set(H.x,H.y,H.z);m.rotation.y=H.rot;J.cena.add(m);
  J.efeitos.push({o:m, t:0, dur:esp ? .91 : hab ? .59 : pesado ? .38 : .26, fita:true, sentido, corte, esp, lider:H===J.h});
  if(H===J.h) J.pulsoDom=esp?2.6:pesado?1.5:.65;
}
function a3MoverFita(f,k,dt){
  const o=f.o, t=Math.min(1,k), curva=1-(1-t)**3;
  o.material.opacity=(f.lider?.86:.34)*(1-t*t);
  o.scale.setScalar(f.corte?.68+curva*.46:.54+curva*(f.esp?1.8:.93));
  if(f.corte) o.geometry.setDrawRange(0,12*Math.ceil(40*Math.min(1,t*3)));
  else o.rotation.y+=dt*5*f.sentido;
}

/* Os elos alternam o plano de rotação. Um lote cobre todos os alvos da habilidade. */
function a3Elos(J,H){
  if (J.sutil || !J.seloDom) return;
  const alvos=J.inimigos.filter(e=>e.vivo && Math.hypot(e.x-H.x,e.z-H.z)<=7.5);
  if(!alvos.length) return;
  const T=THREE, geo=new T.TorusGeometry(.078,.021,5,10);
  geo.scale(1.55,1,1);
  const mat=new T.MeshPhongMaterial({color:0xbaffed,emissive:0x138979,shininess:80,transparent:true});
  const o=new T.InstancedMesh(geo,mat,alvos.length*48);
  o.frustumCulled=false;
  const f={o,elos:true,t:0,dur:.54,H,alvos,elo:new T.Object3D()};
  J.cena.add(o); J.efeitos.push(f); a3MoverElos(f,0);
}
function a3MoverElos({o,H,alvos,elo},k){
  let n=0;
  const avanco=Math.min(1,k*4.5), solta=Math.max(0,(k-.58)/.42);
  for(const e of alvos){
    const dx=e.x-H.x, dz=e.z-H.z, dy=e.y+e.b.alt*.5-H.y-1.1;
    const d=Math.hypot(dx,dz), elos=Math.min(48,Math.ceil(Math.hypot(d,dy)/.17));
    const arco=Math.min(1,d*.18)*(.32+Math.abs(k-.31)*2);
    for(let i=0;i<elos*avanco;i++){
      const u=(i+.5)/elos;
      elo.position.set(H.x+dx*u,H.y+1.1+dy*u+4*arco*u*(1-u),H.z+dz*u);
      elo.rotation.set(i%2 ? 1.57 : 0,-Math.atan2(dz,dx),Math.atan2(dy+4*arco*(1-2*u),d),'YZX');
      elo.scale.setScalar(1-solta*.6); elo.updateMatrix(); o.setMatrixAt(n++,elo.matrix);
    }
  }
  o.count=n; o.instanceMatrix.needsUpdate=true; o.material.opacity=1-solta;
}

/* Passadeira contínua sobre cada piso e espelho. As dobras têm normais próprias. */
function a3Passadeira(J,T){
  const tela=document.createElement('canvas'); tela.width=512; tela.height=512;
  const p=tela.getContext('2d'), veludo=p.createLinearGradient(0,0,512,0);
  for (const [t,c] of [[0,'#331020'],[.14,'#71122e'],[.5,'#92203c'],[.86,'#71122e'],[1,'#331020']]) veludo.addColorStop(t,c);
  p.fillStyle=veludo; p.fillRect(0,0,512,512);
  for(let i=0;i<512;i+=2){
    p.fillStyle='rgba(255,190,120,.072)'; p.fillRect(i,0,1,512);
    p.fillStyle='rgba(28,0,12,.12)'; p.fillRect(0,i,512,1);
  }
  for(const lado of [1,-1]){
    p.save(); if(lado<0){p.translate(512,0);p.scale(-1,1);}
    p.fillStyle=p.strokeStyle='#ecb361'; p.lineWidth=4;
    for(const x of [4,13,65,74]) p.fillRect(x,0,x===4?6:2,512);
    for(let i=0;i<512;i+=64){
      p.beginPath(); for(const [x,y] of [[20,0],[20,52],[47,52],[47,24],[33,24],[33,39],[33,12],[58,12],[58,64],[20,64]]) p.lineTo(x,y+i); p.stroke();
    }
    p.restore();
  }
  p.translate(256,256); p.strokeStyle='#c97943';p.lineWidth=2.5;
  for(const r of [81,90,127]){p.beginPath();p.arc(0,0,r,0,2*Math.PI);p.stroke();}
  for(let i=0;i<16;i++){
    p.rotate(Math.PI/8); p.beginPath();p.moveTo(0,14);p.lineTo(-10,58);
    p.lineTo(0,i%2?78:118);p.lineTo(10,58);p.closePath();p.stroke();
  }
  const tex=new T.CanvasTexture(tela); tex.encoding=T.sRGBEncoding; tex.anisotropy=4; tex.wrapT=T.RepeatWrapping;
  const pos=[], uv=[], ix=[];
  function faixa(y,z,yy,zz,v,vv){
    const i=pos.length/3;
    pos.push(-1.82,y,z,1.82,y,z,-1.82,yy,zz,1.82,yy,zz);
    uv.push(0,v,1,v,0,vv,1,vv); ix.push(i,i+2,i+1,i+1,i+2,i+3);
  }
  for(const s of J.seg){
    if(s.t!=='escada') continue;
    for(let i=0;i<s.n;i++){
      const y=s.y0+i*s.alto+.012,z=s.z0+i*s.fundo-.012,v=i/4;
      faixa(y,z,y+s.alto,z,v,v+.078);
      faixa(y+s.alto,z,y+s.alto,z+s.fundo,v+.078,v+.25);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshPhongMaterial({map:tex,shininess:6,specular:0x23100d}));
  m.receiveShadow=true; J.cena.add(m);
}

/* Rosácea de bronze no mármore. Fica abaixo das marcas de perigo. */
function a3Mosaico(J,T){
  if(J.mundo)return;   /* v1.50: a estrela agora é embutida no mármore (mundo3d.js) */
  const tela=document.createElement('canvas'); tela.width=tela.height=1024;
  const p=tela.getContext('2d');
  p.translate(512,512); p.strokeStyle='#482d33';p.fillStyle='#603039';
  for(const r of [144,154,190,412,419,423,478,489]){
    p.lineWidth=r===489 ? 8 : 3; p.beginPath();p.arc(0,0,r,0,Math.PI*2);p.stroke();
  }
  for(let i=0;i<48;i++){
    p.rotate(Math.PI/24);
    p.lineWidth=6; p.beginPath();
    for(const [x,y] of [[-29,470],[-29,432],[15,432],[15,456],[-12,456],[-12,444],[0,444]]) p.lineTo(x,y);
    p.stroke();
    if(i%3) continue;
    p.beginPath();p.moveTo(-36,177);p.lineTo(0,i%6?274:396);p.lineTo(36,177);p.lineTo(0,100);p.closePath();
    p.fill(); p.strokeStyle='#d5a65a'; p.lineWidth=3; p.stroke(); p.strokeStyle='#482d33';
  }
  const map=new T.CanvasTexture(tela);map.encoding=T.sRGBEncoding; map.anisotropy=4;
  const m=new T.MeshBasicMaterial({map,transparent:true,opacity:.56,depthWrite:false});
  const ambM=typeof a3Ambiente==='function'&&a3Ambiente(J);if(ambM)m.color.set(ambM.sol).lerp(new T.Color(1,1,1),.35);   /* v0.92: mosaico na cor do chefe do bloco */
  for(const s of J.arenas){
    if(s.onda.chefe) continue;
    const piso=new T.Mesh(new T.PlaneGeometry(s.meia*1.9,s.meia*1.9),m);
    piso.position.set(0,s.y+.009,(s.z0+s.z1)/2);piso.rotation.x=-Math.PI/2;piso.renderOrder=-1;J.cena.add(piso);
  }
}

/* Estilhaços radiais em um único lote por contato crítico, bloqueio ou golpe pesado. */
function a3Centelhas(J,e,bloq){
  if(J.sutil || !J.seloDom) return;
  if(typeof g3==='function'&&g3(J)){if(bloq){const G=J.g3,dx=J.h.x-e.x,dz=J.h.z-e.z,d=Math.hypot(dx,dz)||1,p={x:e.x+dx/d*.5,y:e.y+e.b.alt*.55,z:e.z+dz/d*.5};g3Solta(G,'metal',p,[dx/d,.4,dz/d],10,.9,.6);g3P(G,'aro','metal',p.x,p.y,p.z,{tam:1.3,dur:.2});}return;}
  const T=THREE,pos=[];
  for(let i=0;i<16;i++){
    const a=i*2.39996, h=i/8-1, r=Math.sqrt(1-h*h);
    for(const t of [.31,.6+(i%5)*.16]) pos.push(t*r*Math.cos(a),t*h,t*r*Math.sin(a));
  }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const o=new T.LineSegments(g,new T.LineBasicMaterial({color:bloq?0x80efff:0xffb244,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  o.position.set(e.x,e.y+e.b.alt*.55,e.z);J.cena.add(o);
  J.efeitos.push({o,t:0,dur:.27,centelhas:true});
}
