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
  a3Ressaca(J,H,5,.74,false); if(typeof g3==='function'&&g3(J)){g3Chao(J,'espuma','agua',H.x,H.z,5.2,1.5);if(typeof g3Jato==='function')g3Jato(J,'gota','agua',H.x,H.y+.2,H.z,26,{r0:1,r1:2,fora:4.4,sobe:5,grav:13,tam:.17,dur:.75,alonga:1.7,piso:H.y+.04});}
  a3dNum(J,a3dV(H.x,H.y+2.3,H.z),'Maré de Guarda','buff');
  if(typeof som==='function') som('agua');
}
function a3Diluvio(J,H){
  if(typeof g3==='function'&&typeof g3Diluvio==='function'&&g3(J))return g3Diluvio(J,H);   /* v1.50: a onda atravessa a arena e o tridente irrompe (especiais3d.js) */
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
// Frente de água em movimento. A espuma quebra sobre a crista e as gotas
// continuam em arcos balísticos depois da passagem da onda.
function a3Ressaca(J,H,r,dur,grande){
  if(J.sutil){a3dOnda(J,H.x,H.z,0x558799,r,dur);return;}
  const T=THREE,n=J.movel?96:144,pos=[],uv=[],ix=[];
  const perfil=[[-2,0],[-1,.12],[-.48,.47],[-.27,.79],[.02,.95],[.31,1],[.49,.82],[.26,.49],[.53,.14],[1.15,0]];
  for(let i=0;i<=n;i++){
    const a=i*2*Math.PI/n,h=.74+.18*Math.sin(a*7)+.13*Math.sin(a*16)+.12*Math.cos(a*29);
    for(let j=0;j<perfil.length;j++){
      const [x,y]=perfil[j], l=r+x+.14*Math.sin(a*9)+.09*Math.cos(a*31+y*4),k=pos.length/3;
      pos.push(l*Math.sin(a),y*h*(grande?2.36:1.08),l*Math.cos(a));
      uv.push(i/n,j/(perfil.length-1));
      if(i&&j){const p=k-perfil.length;ix.push(p-1,p,k-1,k-1,p,k);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{tempo:{value:0}},
    vertexShader:`varying vec2 st;varying vec3 N,V;
    void main(){st=uv;N=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);V=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 st;varying vec3 N,V;uniform float tempo;
    float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float noise(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);}
    void main(){
      vec2 p=st*vec2(88.,6.)-vec2(.8,3.8)*tempo;
      float ripple=noise(p),detail=noise(3.7*p+2.*ripple)+.42*noise(p*9.);
      float foam=smoothstep(.74,1.13,detail+.35*ripple-2.55*abs(st.y-.58));
      vec3 n=normalize(N+vec3(.22*(detail-.68),.3*(ripple-.5),.04));
      float rim=pow(1.-abs(dot(n,normalize(V))),3.);
      vec3 c=mix(vec3(.025,.14,.19),vec3(.14,.46,.5),ripple*.55+rim*.45);
      c+=vec3(.54,.55,.53)*pow(max(dot(reflect(-normalize(V),n),normalize(vec3(.28,.8,.46))),0.),18.);
      float alpha=(.23+.41*rim+.2*ripple+.48*foam)*smoothstep(0.,.29,st.y)*(1.-smoothstep(.78,1.,st.y));
      gl_FragColor=vec4(mix(c,vec3(.81,.9,.9),foam),alpha*(1.-smoothstep(.58,1.,tempo)));
    }`});
  const o=new T.Mesh(g,m);o.position.set(H.x,H.y+.04,H.z);J.cena.add(o);
  J.efeitos.push({o,dur,t:0,ressaca:true});
  const gotas=[],passos=J.movel?144:300;
  for(let i=0;i<passos;i++){
    const a=i*2.4;
    gotas.push(Math.cos(a),Math.sin(a),Math.random(),Math.random());
  }
  const spray=new T.BufferGeometry();
  spray.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(passos*3),3));
  const espuma=new T.Points(spray,new T.PointsMaterial({color:0xd9f4f3,size:.061,opacity:.8,transparent:true,depthWrite:false}));
  espuma.frustumCulled=false;espuma.position.copy(o.position);J.cena.add(espuma);
  J.efeitos.push({o:espuma,dur,t:0,ressaca:true,gotas,r,grande});
}
function a3QuebrarOnda(f,k){
  const t=Math.min(1,k),r=Math.min(1,t*1.72),s=.09+.91*(1-(1-r)**2);
  if(f.gotas){
    const a=f.o.geometry.attributes.position,g=f.gotas;
    for(let i=0;i<a.count;i++){
      const j=i*4,h=g[j+2],u=t-.29*g[j+3],raio=f.r*s+(h-.32)*t*2;
      a.setXYZ(i,g[j]*raio,u*(5+h*7-16*u)*(f.grande?1.5:.75),g[j+1]*raio);
    }
    a.needsUpdate=true;f.o.material.opacity=.74*(1-t*t);return;
  }
  f.o.scale.set(s,Math.max(.001,Math.sin(Math.PI*t)**.65),s);
  f.o.material.uniforms.tempo.value=t;
}
/* Descarga bifurcada: fita com núcleo branco e halo azul no mesmo lote. */
function a3Relampago(J,pts,dur){
  if(typeof g3==='function'&&g3(J)){for(let i=1;i<pts.length;i++)g3Raio(J,pts[i-1].toArray(),pts[i].toArray(),{larg:pts.length>2?.42:.62,dur,ramos:3,n:12});return;}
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
/* v1.29: só os irmãos que o jogador TEM; as vagas restantes ficam com o grupo atual (heróis dele) */
function a3Trio(){
  const trio=['hades','zeus','poseidon'], meus=trio.filter(k=>S.owned[k]&&heroi3dPronto(k)), faltam=trio.filter(k=>!meus.includes(k));
  if(!meus.length){toast('Hades, Zeus e Poseidon ainda não estão na sua coleção. Invoque-os no Oráculo.');return;}
  a3dEstado().grupo=meus.concat(a3dGrupoEscolhido().filter(k=>!trio.includes(k)&&S.owned[k])).slice(0,A3D_GRUPO.limite);
  save();a3dAtualizarGrupo();
  if(faltam.length)toast(`Ainda não estão na sua coleção: ${faltam.map(k=>C(k).n).join(', ')}`);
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
