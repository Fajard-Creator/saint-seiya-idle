// Finais de domínio. Os IDs da Caçada são independentes dos IDs da Ascensão.
const A3_FINAIS={
  cronos:['Salão das Eras','Desvie da foice. Abaixo de metade da vida, Cronos acelera.',0xe2ad60,7.5,5.6,1.9],
  tifao:['Caldeira de Tifão','Saia da área em chamas. A cada terceira ação chegam serpentes.',0xff5820,7.9,7,1.6],
  kraken:['Fossa das Marés','Cruze os tentáculos. O terceiro golpe imobiliza até dois alvos na área.',0x38dfef,6.6,7.8,1.4],
  encefalo:['Galeria da Colmeia','Desvie das pinças e saia do trajeto da investida.',0xb4ed54,5.8,6.5,2.7],
  equidna:['Ninho de Équidna','Derrube a ninhada para remover a proteção da mãe.',0xba7de0,6.9,6.4,2.2],
  hecatonquiro:['Pórtico dos Cem Braços','Observe a resistência na barra e alterne o elemento do líder.',0xe5bd93,8.1,6.2,1.8]
};
function a3FinalPerfil(n,tipo){
  const [lugar,dica,cor,alt,alc,vel]=A3_FINAIS[tipo],d=A3_DOMINIOS.find(a=>a.id===tipo);
  return {...A3D.chefe,tipo,lugar,dica,cor,alt,alc,vel,nome:d.nome,finalDominio:true,
    img:null,arte:tipo==='encefalo'?null:'assets/titas/'+tipo+'.webp',
    colossal:n%5===0,hp:35400,prep:1.15,cd:2.25};
}
const A3_RESISTE=['fogo','agua','gelo','natureza','terra','metal','luz','sombra'];
function a3FinalAtaque(e,H,i,base){
  const area=(r,x=e.x,z=e.z)=>({...base,tipo:'circulo',x,z,r});
  const arco=(ang,r)=>({...base,tipo:'cone',ang,r,corDecal:e.b.cor});
  const linha=(comp,larg,dash)=>({...base,tipo:'linha',comp,larg,dash});
  switch(e.tipo){
    case 'cronos':{
      const furia=e.hp<=e.max*.5;
      const g=i%3===2?area(5.8):i%3===1?linha(8,1.25,10):arco(2.5,6.6);
      return {...g,prep:furia?.83:1.24,mult:furia?1.74:1.42,furia};
    }
    case 'tifao':
      return i%3===2?{...base,tipo:'chuva',n:3+e.fase,crias:true,mult:1}:i%3===1?area(3.4,H.x,H.z):arco(1.32,8.4);
    case 'kraken':
      return i%3===2?{...area(3.9,H.x,H.z),agarra:true,prep:1.5}:i%3===1?arco(2.1,8.3):linha(10,1.6,1);
    case 'encefalo':
      return i%3===2?{...linha(11,1.3,21),prep:1.24}:i%3===1?{...arco(1.08,7),prep:.76}:area(3,H.x,H.z);
    case 'equidna':
      return i%4===0?{...area(4.4),crias:true}:i%2?{...base,tipo:'orbe',forte:false}:arco(2.35,7.6);
    case 'hecatonquiro':
      return i%3===2?{...area(4.5,H.x,H.z),salto:true,altSalto:3.2,prep:1.42}:i%3===1?arco(2.7,7):linha(9,1.95,12);
  }
}
function a3FinalContato(J,e,g){
  if(g.agarra){
    const alvos=a3dHerois(J).filter(a=>!(a.inv>0)&&!(a===J.h&&g.esquivado)&&a3dNaArea(e,a.x,a.z));
    for(const a of alvos.sort((a,b)=>b.atk-a.atk).slice(0,2)){
      a.preso=.9;
      a3dNum(J,new THREE.Vector3(a.x,a.y+2,a.z),'Preso','bloq');
    }
  }
  if(g.crias){
    const vagas=2-J.inimigos.filter(a=>a.vivo&&a.mae===e).length;
    for(let j=0;j<vagas;j++){
      const a=a3dCriarInimigo(J,'gorgona',e.x+(j?2.1:-2.1),e.z-1);
      a.mae=e;a.cd=.72+j*.52;
    }
  }
  if(e.tipo==='hecatonquiro'){
    e.resiste=A3_RESISTE[((e.sequencia||1)-1)%A3_RESISTE.length];
    const bar=$('a3ChefeN');if(bar)bar.textContent=e.b.nome+' · '+ELEM[e.resiste].n;
  }
}
function a3FinalDano(J,e,H){
  if(e.tipo==='equidna'&&J.inimigos.some(a=>a.vivo&&a.mae===e))return .5;
  if(e.resiste&&C(H.k)?.el===e.resiste)return .5;
  return 1;
}
// Perfil de seção variável, com anéis orientados pela tangente. Cada anel
// interpola dois ossos. Uma malha por criatura, inclusive os apêndices.
function a3FinalModelo(J,e){
  const T=THREE,tipo=e.tipo,grp=new T.Group(),ossos=[],pos=[],rgb=[],uv=[],indices=[],ids=[],pesos=[],motores=[];
  const V=(...p)=>new T.Vector3(...p),pi=Math.PI;
  function osso(pai,x,y,z,nome){
    const b=new T.Bone();b.name=nome;b.userData.id=ossos.length;ossos.push(b);
    const pivot=V(x,y,z);b.position.copy(pivot);b.userData.p=pivot;
    if(pai){b.position.sub(pai.userData.p);pai.add(b);}
    return b;
  }
  const raiz=osso(null,0,0,0,'base'),peito=osso(raiz,0,2.25,0,'tórax'),cab=osso(peito,0,4.8,.42,'crânio');
  const mar=tipo==='kraken',inseto=tipo==='encefalo',fogo=tipo==='tifao',serp=tipo==='equidna',tempo=tipo==='cronos';
  const pele=mar?0x24414c:inseto?0x3b4821:fogo?0x412933:serp?0x545065:tempo?0x906958:0x59506d;
  const casca=mar?0x102635:inseto?0x182726:serp?0x103435:tempo?0x422d22:0x221e2a;
  const metal=tempo?0xbc8143:mar?0x578496:inseto?0x788c44:fogo?0x943928:0x83614d;
  const luz=e.b.cor,dente=0xddc69c;
  function fita(b,pontos,cor,N=10,ranhura=0){
    const caminho=new T.CatmullRomCurve3(pontos.map(p=>V(...p.slice(0,3))),false,'catmullrom',.4);
    const n=(pontos.length-1)*2,fr=caminho.computeFrenetFrames(n,false);
    const tom=new T.Color(cor).multiplyScalar(cor===luz?1.7:.74),v=V();
    for(let j=0;j<=n;j++){
      const t=j/n,o=caminho.getPointAt(t),a=pontos[Math.floor(j/2)],d=pontos[Math.ceil(j/2)];
      const r=(a[3]+d[3])*.5,h=((a[4]??a[3])+(d[4]??d[3]))*.5;
      const f=Array.isArray(b)?t*(b.length-1):0;
      const b1=Array.isArray(b)?b[Math.floor(f)]:b,b2=Array.isArray(b)?b[Math.ceil(f)]:b;
      const off=pos.length/3;
      for(let i=0;i<N;i++){
        const u=2*pi*i/N,rel=1+ranhura*Math.cos(5*u+t*3),k=(.88+.1*Math.sin(9*u+t*34)+.16*Math.cos(u*5))*rel;
        v.copy(o).addScaledVector(fr.normals[j],Math.cos(u)*r*rel).addScaledVector(fr.binormals[j],Math.sin(u)*h*rel);
        pos.push(v.x,v.y,v.z);rgb.push(tom.r*k,tom.g*k,tom.b*k);uv.push(v.x*.61+v.z*.42,v.y*.7);
        ids.push(b1.userData.id,b2.userData.id,0,0);pesos.push(1-f%1,f%1,0,0);
        if(j){const x=off+i,y=off+(i+1)%N;indices.push(x-N,y-N,x,y-N,y,x);}
      }
    }
  }
  function anel(b,y,r,cor,z=0,larg=.05){
    const p=[];
    for(let k=0;k<=20;k++){const u=k*pi/10;p.push([r*Math.cos(u),y+.1*Math.sin(3*u),z+r*.68*Math.sin(u),larg]);}
    fita(b,p,cor,6);
  }
  function galho(pai,p,cor,nome,fase,acao,N=10){
    let b=pai;const cadeia=[];
    for(let j=0;j<p.length;j++){
      b=osso(b,...p[j].slice(0,3),nome+j);cadeia.push(b);
      motores.push({b,acao,fase,j});
    }
    fita(cadeia,p,cor,N,.085);return b;
  }
  function face(b,x,y,z,r,barba){
    const curva=(p,c,n=9)=>fita(b,p.map(([a,h,d,w])=>[x+a*r,y+h*r,z+d*r,w*r]),c,n,.055);
    curva([[0,-.86,.1,.04],[0,-.53,.17,.44],[0,.02,0,.7],[0,.54,-.06,.63],[0,.82,-.12,.02]],pele,16);
    curva([[0,.33,.52,.05],[0,-.1,.72,.14],[0,-.22,.78,.055]],pele);
    for(const l of [-1,1]){
      curva([[l*.046,.09,.69,.02],[l*.31,.21,.65,.145],[l*.62,.23,.4,.02]],casca);
      curva([[l*.11,.012,.75,.01],[l*.29,.066,.756,.082],[l*.5,.13,.56,.004]],luz);
      curva([[l*.48,.18,.35,.16],[l*.86,.83,-.17,.18],[l*.7,1.43,.12,.005]],metal);
      for(let i=0;i<6;i++){
        const a=.18+i*.085;
        curva([[l*a,.54,.28-i*.08,.09],[l*(a+.32),-.37,.28-i*.12,.18],[l*(a+.45),-1,.05-i*.12,.13],[l*(a+.8),-1.35,-.3,.004]],barba?0x54453e:casca,6);
      }
    }
    curva([[-.36,-.36,.55,.01],[0,-.37,.72,.05],[.36,-.36,.55,.01]],0x140e13);
    if(barba)for(let i=-6;i<=6;i++){
      const a=i*.075;
      curva([[a,-.4,.62,.06],[a*1.3,-.7,.65,.15],[a*1.4,-1,.81,.11],[a*.9,-1.7+Math.abs(a),.93,.002]],i%2?0x99867a:0x76645a,7);
    }
  }
  if(mar||inseto){
    const y=mar?2.7:2;
    fita([raiz,peito],[[0,.1,-.4,.1],[0,1,-.3,1.52],[0,y,.1,1.93],[0,y+1.25,-.34,1.25],[0,y+2,-.43,.08]],pele,24,.1);
    for(let i=0;i<6;i++){
      const r=mar?1.96-.22*i:2.08-i*.28,Y=y+(mar?.42:.23)*i;
      fita(peito,[[0,Y-.46,.28,.15],[0,Y,.13,r],[0,Y+.56,-.08,r*.8],[0,Y+.73,-.12,.04]],i%2?casca:pele,20,.09);
      anel(peito,Y,r,metal,.4);
    }
    for(const l of [-1,1]){
      if(mar){
        for(let k=0;k<4;k++){
          const x=l*(.16+k*.23);
          galho(peito,[[x,y+.2,1.9,.23],[x*1.12,y-.37,2.35,.18],[x*1.51,y-1.36,2.56,.11],[x*1.9,y-1.81+.2*k,2.99,.055],[x*2,y-1.55+.21*k,3.21,.004]],k%2?pele:metal,'barbilhão'+l+k,l+k,'onda',8);
        }
      }else{
        for(let k=0;k<4;k++){
          const x=l*(.44+.43*k);
          fita(peito,[[x,y+.71,.38,.31],[x*1.28,y+1.15,.16,.34],[x*1.66,y+1.89-.18*k,-.84,.008]],metal,9,.11);
        }
      }
      for(let i=0;i<(mar?1:3);i++){
        const d=i*.39;
        fita(peito,[[l*(.21+d),y+.38+d*.36,2.32-d*.4,.02],[l*(.5+d),y+.52+d*.36,2.26-d*.4,mar?.21:.147],[l*(.9+d),y+.68+d*.36,2.05-d*.4,.01]],luz);
      }
      const mandibula=osso(peito,l*.76,y+.22,1.32,'mandíbula'+l);
      motores.push({b:mandibula,acao:'morder',fase:0,j:l});
      fita(mandibula,mar?[[l*1.04,y+.22,1.44,.27],[l*1.6,y+.03,1.84,.22],[l*1.95,y+.67,2.26,.01]]:[[l*.76,y+.22,1.32,.54],[l*.97,y-.55,1.88,.38],[l*.62,y-1,2.2,.24],[l*.1,y-1.16,2.38,.005]],metal,12,.09);
      for(let i=0;i<4;i++){
        const z=1.3-i*.94,s=1+i*.28;
        const p=mar?[[l,1,z,.58],[l*2.2,.58,z,.46],[l*(3+s*.45),.31,z+.35,.34],[l*(4.3+.18*i),1.3+i*.47,z+.52,.23],[l*4.1,2.1+i*.59,z+.8,.15],[l*3.46,1.84+i*.65,z+.84,.005]]:
          [[l,1.43,z,.32],[l*2.28,1.9,z*1.5,.32],[l*(2.9+s*.3),2.44,z*1.83,.19],[l*3.6,.73,z*2.1,.13],[l*3.48,.04,z*2.2,.005]];
        const fin=galho(raiz,p,i%2?pele:casca,'membro'+l+i,i*1.5+l,mar?'onda':'pata');
        if(mar)for(let j=0;j<5;j++){
          const h=p[4][1]-.12*j;
          fita(fin,[[l*4.14,h,z+.8,.12],[l*4.05,h,z+.99,.087],[l*4.02,h,z+1,.04]],metal,6);
        }
      }
      if(inseto)galho(peito,[[l*.4,y+1.2,.9,.13],[l*1.15,y+2.56,1.15,.09],[l*1.75,y+2.92,2,.06],[l*1.82,y+2.66,2.41,.002]],luz,'antena'+l,l,'onda');
    }
  }else{
    fita([raiz,peito],[[0,1.36,0,.62],[0,2.31,0,1.08],[0,3.16,0,1.17],[0,4.14,0,1.63],[0,4.6,0,1.34],[0,5,0,.49]],pele,24,.035);
    for(let j=0;j<6;j++){
      const y=2.34+j*.34,r=1.13+j*.104;
      fita(peito,[[0,y-.33,.04,r*.74],[0,y,.06,r],[0,y+.25,.03,r*.92]],j%2?casca:pele,24,.045);
      anel(peito,y,r,fogo?luz:metal,.48,.057);
    }
    face(cab,0,5.35,.65,.92,tempo);
    if(serp||fogo){
      for(let i=0;i<3;i++){
        const p=[];for(let j=0;j<=24;j++){
          const a=j*.35+i*2.1,r=1+j*.09;p.push([r*Math.cos(a),2.3*Math.exp(-.19*j)+.31,r*Math.sin(a),.62*(1-j/25)]);
        }
        fita(raiz,p,casca,10,.1);
      }
    }
    for(const l of [-1,1]){
      if(!fogo&&!serp){
        const perna=galho(raiz,[[l*.61,2.4,0,.61],[l*.83,1.41,.23,.52],[l*.89,.44,.02,.4],[l*.9,.21,.69,.26],[l*.9,.18,.96,.01]],casca,'perna'+l,l,'perna');
        fita(perna,[[l*.88,.3,.08,.41],[l*.84,1.24,.17,.51],[l*.82,1.62,.28,.05]],metal,10,.09);
      }
      for(let i=0;i<(fogo?4:serp?3:0);i++){
        const z=-.6-i*.23,h=4.16+.77*i;
        const fim=galho(peito,[[l,3.8,z,.44],[l*2.12,h-.53,z,.31],[l*(3.6-.41*i),h,z,.25],[l*(3.82-.54*i),h+.25,z+.59,.29]],casca,'serpente'+i+l,i+l,'onda');
        const x=l*(3.82-.54*i);
        fita(fim,[[x,h+.25,z+.45,.26],[x,h+.19,z+.99,.24],[x,h+.09,z+1.21,.02]],pele);
        fita(fim,[[x,h+.24,z+.98,.08],[x,h+.36,z+1,.05]],luz);
      }
      if(!tempo&&!fogo&&!serp)for(let j=1;j<4;j++)face(peito,l*(.6+j*.42),5.33-j*.16,.04,.55,false);
      for(let i=0;i<(tempo||fogo||serp?1:6);i++){
        const z=-i*.47,Y=4.16-i*.16;
        const ombro=osso(peito,l*1.4,Y,z,'ombro'+l+i),cot=osso(ombro,l*2.1,Y-1.35,z+.38,'cotovelo'+l+i);
        const mao=osso(cot,l*2.24,Y-1.73,z+1.69,'punho'+l+i);
        motores.push({b:ombro,acao:'ombro',fase:i,j:l},{b:cot,acao:'cotovelo',fase:i,j:l});
        fita([ombro,cot,mao],[[l*1.35,Y,z,.51],[l*1.87,Y-.51,z+.18,.55],[l*2.1,Y-1.35,z+.38,.41],[l*2.22,Y-1.58,z+1.12,.46],[l*2.24,Y-1.73,z+1.69,.32]],pele,14,.06);
        fita(ombro,[[l*1.58,Y-.45,z,.54],[l*1.6,Y+.05,z,.76],[l*1.51,Y+.59,z,.05]],metal,16,.1);
        fita(cot,[[l*2.11,Y-1.41,z+.61,.51],[l*2.23,Y-1.71,z+1.5,.36]],casca,12,.12);
        for(let j=-2;j<=2;j++){
          const x=l*(2.24+.14*j);
          fita(mao,[[x,Y-1.74,z+1.51,.17],[x,Y-1.62,z+1.96,.124],[x,Y-1.88,z+2.19,.092],[x,Y-2.1,z+2,.006]],pele,7);
        }
        if(tempo&&l===1){
          fita(mao,[[2.12,1.02,1.88,.09],[2.24,2.43,1.88,.12],[2.53,5.82,1.88,.08]],metal);
          for(let j=0;j<2;j++){
            const p=[];for(let k=0;k<=14;k++){
              const u=k/14;p.push([2.53-u*3.33,5.64+Math.sin(u*pi)*.91-u*.35+j*.19*(1-u),1.88,.032+.26*(1-u),.05]);
            }
            fita(mao,p,j?metal:casca,9);
          }
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,a,n] of [['position',pos,3],['color',rgb,3],['skinWeight',pesos,4],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setIndex(indices);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,skinning:true,metalness:.19,roughness:.53,normalMap:auroraRelevo(T)});
  const m1=new T.SkinnedMesh(g,mat);m1.add(raiz);m1.bind(new T.Skeleton(ossos));m1.frustumCulled=false;m1.castShadow=true;
  grp.add(m1);J.cena.add(grp);e.sp.visible=false;
  function pose(t,k,impacto,recuo){
    const queda=e.estado==='morto'?T.MathUtils.smoothstep(e.t,.08,1.48):0;
    const carga=Math.sin(k*pi*.8),golpe=impacto,passo=e.estado==='andar'?Math.sin(e.passo||0):0;
    peito.rotation.set(.041*Math.sin(t*1.8)-.16*carga+.24*golpe+.8*queda-.12*recuo,.08*passo+(tempo?.62:.24)*(carga-golpe),.05*recuo);
    cab.rotation.x=.09*Math.sin(2*t)-.13*recuo+.33*queda;
    raiz.position.y=-queda*(mar?2.5:1.72);
    for(const {b,acao,fase,j} of motores){
      const onda=Math.sin(t*2.23+fase-.64*j);
      if(acao==='perna')b.rotation.x=j===0?fase*passo*.38:j===1?Math.max(0,-fase*passo)*.42:0;
      if(acao==='onda')b.rotation.set(.088*onda+.12*golpe-.13*carga,.073*onda,.08*Math.cos(t+fase)+.12*queda);
      if(acao==='morder')b.rotation.z=j*(.07*onda+.48*carga-.24*golpe);
      if(acao==='pata')b.rotation.x=.16*passo*Math.sign(fase)*Math.cos(fase*2+j)-.13*queda;
      if(acao==='ombro')b.rotation.set(-.12*onda-.63*carga+.66*golpe-.18*fase+queda,j*(.26*golpe-.19*carga),j*(.18+.3*fase+.16*carga));
      if(acao==='cotovelo')b.rotation.x=.14*onda+.28*carga-.36*golpe;
    }
  }
  return {grp,m1,pose,alt:mar?5.1:inseto?5:6.8,giro:null};
}
