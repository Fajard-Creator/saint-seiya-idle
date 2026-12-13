/* Os três irmãos · habilidades de arena e efeitos volumétricos */
const A3_TRIDENTE = {
  vel:5.05,alc:2.62,corCorte:'#68fbff',corImpacto:'#68e4ff',tremeForte:true,
  rastroCor:{cor:[.01,.24,.58],fio:[.54,1,1]},
  golpes:[
    {dur:.41,imp:.185,mult:1.12,alc:3.65,ang:1.02,avanco:3.9,rastro:[.18,.64]},
    {dur:.48,imp:.21,mult:1.22,alc:3.3,ang:2.14,avanco:2,rastro:[.18,.7]},
    {dur:.7,imp:.365,mult:2.15,alc:3.85,ang:2.7,avanco:3,forte:true,rastro:[.31,.7]}
  ],
  hab:{nome:'Maré de Guarda',curto:'Maré',cd:9,imp:.39,fim:.85,rastro:[.16,.5],iniciar:a3dGHab,fazer:a3Mare},
  esp:{nome:'Fúria das Marés',curto:'Dilúvio',imp:.84,fim:1.54,pulo:.54,cine:.92,rastro:[.58,.99],iniciar:a3dGEsp,fazer:a3Diluvio}
};

function a3Mare(J,H){
  H.escudoT=4.5; J.provoca={H,t:4.5,r:12};
  for(const a of a3dHerois(J)){
    if(a!==H && Math.hypot(a.x-H.x,a.z-H.z)<=6) a.escudoT=Math.max(a.escudoT||0,2.5);
  }
  for(const e of a3dEmVolta(J,H.x,H.z,5)){
    a3dFerir(J,e,1.52,{de:H,empurra:1.8,stun:.65,forte:true});
  }
  a3dDesfazerProjeteis(J,5,null,H);
  a3Ressaca(J,H,5,.74,false);
  a3dNum(J,a3dV(H.x,H.y+2.3,H.z),'Maré de Guarda','buff');
  if(typeof som==='function') som('agua');
}
function a3Diluvio(J,H){
  const x=H.x,z=H.z, atingidos=new Set();
  a3Ressaca(J,H,10,1.04,true);
  for(let i=1;i<=8;i++){
    a3dDepois(J,(i-1)*.073,()=>{
      const r=10*(1-(1-i/8)**2);
      for(const e of a3dEmVolta(J,x,z,r)){
        if(atingidos.has(e)) continue;
        atingidos.add(e);
        a3dFerir(J,e,5.7,{de:H,stun:1.1,forte:true,empurra:2.6,postura:32,energia:0});
        a3dFx(J,'vfx/neutro-explosao','#83edff',a3dV(e.x,e.y+.92,e.z),2.65,.42);
      }
    });
  }
  a3dDesfazerProjeteis(J,10,null,H); a3dTremor(J,H===J.h ? .46 : .18);
  if(typeof som==='function') som('agua',{vol:1.25});
}
/* Frente de onda em anéis. A crista quebra para fora e deixa espuma na base. */
function a3Ressaca(J,H,r,dur,grande){
  a3dOnda(J,H.x,H.z,0x63ecff,r,dur);
  if(J.sutil)return;
  const T=THREE, n=96, pos=[],col=[],ix=[];
  const perfil=[[-1.5,.02,0x073967],[-.7,.22,0x0a698b],[-.34,.69,0x0899bd],[.05,1,0xb1ffff],[.38,.94,0xeaffff],[.31,.73,0x1fa1bb],[.6,.01,0x174c71]];
  for(let i=0;i<=n;i++){
    const a=i*2*Math.PI/n, h=.78+.22*Math.sin(a*7)+.14*Math.sin(a*11)+.08*Math.cos(a*29);
    for(let j=0;j<perfil.length;j++){
      const [x,y,c]=perfil[j], l=r+x+(j===4?.13*Math.cos(27*a):0);
      const k=pos.length/3;
      pos.push(l*Math.sin(a),y*h*(grande?2.32:1.23),l*Math.cos(a));
      col.push(...new T.Color(c).convertSRGBToLinear().multiplyScalar(h+.17).toArray());
      if(i&&j){const p=k-perfil.length;ix.push(p-1,p,k-1,k-1,p,k);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);
  const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}));
  o.position.set(H.x,H.y+.04,H.z);J.cena.add(o);J.efeitos.push({o,dur,t:0,ressaca:true});
}
function a3QuebrarOnda(f,k){
  const t=Math.min(1,k),r=Math.min(1,t*1.72);
  const s=.09+.91*(1-(1-r)**2);
  f.o.scale.set(s,Math.sin(Math.PI*t)**.65,s); f.o.rotation.y=.35*t;
  f.o.material.opacity=.81*(1-t**3);
}

/* Descarga bifurcada: fita com núcleo branco e halo azul no mesmo lote. */
function a3Relampago(J,pts,dur){
  const T=THREE,v=[],co=[],ix=[];
  function ramo(a,b,raio,n,filho){
    const d=b.clone().sub(a), lado=d.clone().cross(J.cam.position.clone().sub(a)).normalize();
    let ant;
    for(let i=0;i<=n;i++){
      const t=i/n,p=a.clone().addScaledVector(d,t);
      if(i&&i<n){
        p.addScaledVector(lado,Math.sin(i*73+a.z)*raio*1.33);
        p.z+=Math.sin(i*16.42)*raio*.61;
      }
      if(!filho && i%4===2 && i<n-1){
        const ponta=p.clone().addScaledVector(d,.21).addScaledVector(lado,Math.sin(12.31*i)*1.12);
        ramo(p,ponta,raio*.38,4,true);
      }
      const base=v.length/3;
      for(const w of [-1,-.18,0,.18,1]){
        v.push(p.x+lado.x*w*raio,p.y+lado.y*w*raio,p.z+lado.z*w*raio);
        if(w===0)co.push(3,3,3);else if(Math.abs(w)<.5)co.push(.11,.48,1.5);else co.push(0,0,0);
      }
      if(i)for(let j=0;j<4;j++) ix.push(ant+j,ant+j+1,base+j,base+j,ant+j+1,base+j+1);
      ant=base;
    }
  }
  for(let i=1;i<pts.length;i++) ramo(pts[i-1],pts[i],pts.length>2 ? .155 : .24,12,false);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.setIndex(ix);
  const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
  J.cena.add(o);(J.gfx=J.gfx||[]).push({o,dur,t:0});
}
function a3Trio(){
  a3dEstado().grupo=['hades','zeus','poseidon'];save();a3dAtualizarGrupo();
}
function a3IconeDivino(H){
  const d={
    poseidon:'M12 22V2m-3 4 3-4 3 4M4 5v5q0 5 8 5t8-5V5m-18 3 2-4 3 4m10 0 3-4 2 4',
    zeus:'M14 2 4 14h7l-2 8L20 9h-7Z',
    hades:'M8 13 5 16a3 3 0 0 0 4 4l5-5a3 3 0 0 0 0-4M16 11l3-3a3 3 0 0 0-4-4l-5 5a3 3 0 0 0 0 4M8 16l8-8'
  };
  const path=document.querySelector('.a3-b.hab svg path');
  if(path)path.setAttribute('d',d[H.k]||'M12 2 3 11l9 11 9-11ZM8 11l4 4 4-4-4-4Z');
}
