// A segunda confirmação ergue inimigos leves. O terceiro golpe os devolve ao piso.
// O alcance continua sendo verificado pela arma ou pelo projétil, mesmo na perseguição.
function a3Sequencia(J,H,e,etapa){
  if(H!==J.h)return;
  /* C3PO (juiz): a estrela de impacto é de todo líder (visual); erguer/cravar (mecânica) segue só da trindade. */
  const trindade=['hades','poseidon','zeus'].includes(H.k);
  const pesado=e.chefe||e.sub||e.b.pesado||e.voa||e.elite;
  if(trindade && etapa===1 && !pesado && e.hp>0 && e.vivo && !(e.golpe?.revide || e.tenaz>0)){
    e.vooCombo={t:0,dur:.76,h:H.k==='zeus'?1.25:1.56};
    e.vx*=.24;e.vz*=.24;e.stun=Math.max(e.stun,.69);
    if(e.estado==='prep')a3dCancelarGolpe(J,e);
  }
  if(trindade && etapa===2 && e.vooCombo){
    e.vooCombo={t:0,dur:.125,h:e.altSalto||0,queda:true};
  }
  if(J.sutil || (J.proxClarao||0)>J.tempo)return;
  J.proxClarao=J.tempo+.085;
  J.batida=etapa===2?1:.45;J.ladoBatida=etapa===1?-1:1;
  if(typeof g3==='function'&&g3(J))return;   /* v1.50: a marca do contato (golpes3d.js) substitui a estrela branca */
  const T=THREE,cor=new T.Color(H.k==='hades'?0xff2856:H.k==='zeus'?0xffc742:H.k==='poseidon'?0x19cdfd:({tanque:0xffb04a,assassino:0xb48cff,arqueiro:0x7fd6ee,mago:0x9cc4ff,curandeiro:0xf2d46a}[H.cls]||0xffd27a));
  // Estrela assimétrica de pontas afiladas em uma única chamada de desenho.
  const pos=[],rgb=[],n=etapa===2?15:9;
  for(let i=0;i<n;i++){
    const ang=2*Math.PI*i/n+.32*etapa, x=Math.cos(ang),y=Math.sin(ang);
    const r=(i%3===0?1.65:.57+.39*Math.sin(7*i)**2),w=i%3===0?.096:.061;
    pos.push(-y*w,x*w,0, y*w,-x*w,0,r*x,r*y,0);
    rgb.push(1.8,1.7,1.45,1.5,1.5,1.5,cor.r,cor.g,cor.b);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
  o.position.set(e.x,e.y+e.b.alt*.51+(e.altSalto||0),e.z);
  o.position.lerp(J.cam.position,.064);o.quaternion.copy(J.cam.quaternion);J.cena.add(o);
  J.efeitos.push({o,t:0,dur:etapa===2?.24:.158,raios:etapa===2?1.35:.85});
}
function a3Suspensao(J,e,dt){
  const v=e.vooCombo;
  if(!v)return;
  v.t+=dt;
  const t=Math.min(1,v.t/v.dur);
  e.altSalto=v.h*(v.queda?1-t*t:4*t*(1-t));
  if(t===1){
    e.vooCombo=null;
    if(!J.sutil && v.queda)a3dPoeira(J,e.x,e.z,5,.84);
  }
}
function a3PassoCombo(J,H,G,dt){
  /* v1.50: todo herói de corpo a corpo fecha a distância durante a antecipação, até o alcance real da arma (kit: toque) */
  if(H.kit.tiro || H.giroSaida || H.bateu || H.t>G.imp)return;
  const e=a3dMaisPerto(J,G.alc+(H===J.h?1.65:1.2),H);
  if(!e)return;
  const dx=e.x-H.x,dz=e.z-H.z,d=Math.hypot(dx,dz);
  if(d<.01 || dx*Math.sin(H.rot)+dz*Math.cos(H.rot)<d*.52)return;
  const folga=d-a3dRaioCorpo(e,.3)-(H.kit.toque||(H.k==='poseidon'?1.9:1.32));
  if(folga<=0)return;
  const k=H.t/G.imp, falta=Math.max(dt,G.imp-H.t);
  /* recolhe quase parado, dispara no fim: chega junto com a lâmina */
  const avanco=Math.min(folga,dt*Math.min(H.combo===a3dUltimo(H)?15:13,folga/falta*(k<.35?.35:1.25)));
  H.x+=avanco*dx/d;H.z+=avanco*dz/d;
}

// Energia desenhada em torno do líder. Cada fita afina até a ponta.
// A corrente sobe em espiral, o relâmpago quebra em ângulos e as sombras abrem em leque.
function a3AscenderAura(J,H){
  if(typeof g3==='function'&&g3(J)){const dur=Math.max(.24,H.kit.esp.imp-H.t+.14);if(typeof G3_INVOCA!=='object'||!G3_INVOCA[H.k])g3Aura(J,H,dur);J.efeitos.push({o:new THREE.Object3D(),t:0,dur,ascende:H,g3(){}});return;}
  const T=THREE,mar=H.k==='poseidon',ceu=H.k==='zeus';
  /* C3PO: aura de todo líder, cor pela classe (trindade mantém a sua) */
  const cor=new T.Color(mar?0x008ddd:ceu?0xffb12a:H.k==='hades'?0xbf083f:({tanque:0xd97a1e,assassino:0x7a3fd1,arqueiro:0x1e8fc9,mago:0x4a7fd9,curandeiro:0xd9a41e}[H.cls]||0xb07a3a));
  const vertices=[],cores=[],idx=[],n=J.leve?7:13;
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n, altura=2.25+.86*Math.sin(i*8.3)+.52*(i%2);
    for(let j=0;j<=8;j++){
      const t=j/8,angulo=a+(mar?1.45*t:ceu?.155*(j%2):-.5*t);
      const r=.78+(mar?.27*Math.sin(t*6):ceu?.16*Math.cos(j*2):H.k==='hades'?.78*t*t:.3*t);
      const x=Math.sin(angulo),z=Math.cos(angulo),base=vertices.length/3;
      const l=(.02+.12*Math.sin(Math.PI*t))*(1-t*t);
      for(let k=0;k<3;k++){
        const lado=k===0?-l:k===1?l*.4:l;
        vertices.push(x*r+lado*z,t*altura,z*r-lado*x);
        const g=(1-t*t)*(k===0?.06:1);
        if(k===1)cores.push(g*(.18+.82*cor.r),g*(.26+.74*cor.g),g*(.28+.72*cor.b));
        else cores.push(cor.r*g,cor.g*g,cor.b*g);
      }
      if(j)for(let k=base;k<base+2;k++)idx.push(k-3,k-2,k,k,k-2,k+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3));g.setIndex(idx);
  const o=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  o.position.set(H.x,H.y+.05,H.z);J.cena.add(o);
  J.efeitos.push({o,t:0,dur:Math.max(.24,H.kit.esp.imp-H.t+.14),ascende:H,rot:mar?2.65:ceu?.31:-1.25});
}
