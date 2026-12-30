// Reutiliza os atributos do modelo. Em plano aberto a GPU só precisa do
// índice reduzido. Não junta vértices de ossos diferentes nem muda a textura.
function a3IndiceDistante(T,g,passo){
  const p=g.attributes.position,idx=g.userData.cheio?{array:g.index.array.subarray(0,g.userData.cheio),count:g.userData.cheio}:g.index;
  // Um índice global não preserva os intervalos de materiais ou de desenho.
  if(!p||!idx||g.groups?.length||g.drawRange?.start||g.drawRange?.count<idx.count)return null;
  const proteger=Object.keys(g.attributes)
    .filter(nome=>/^(uv[0-9]*|skinIndex|skinWeight)$/.test(nome))
    .map(nome=>g.attributes[nome]);
  if(proteger.some(a=>a.count!==p.count||a.itemSize>4))return null;
  function compativel(i,j){
    for(const a of proteger){
      if(a.getX(i)!==a.getX(j) || (a.itemSize>1 && a.getY(i)!==a.getY(j)) ||
         (a.itemSize>2 && a.getZ(i)!==a.getZ(j)) || (a.itemSize>3 && a.getW(i)!==a.getW(j)))return false;
    }
    return true;
  }
  // Cada célula pode ter vários representantes em costuras e articulações.
  const mapa=new Map(),vert=new Uint32Array(p.count),anterior=new Int32Array(p.count),faces=[];
  for(let i=0;i<p.count;i++){
    const x=Math.round(p.getX(i)*passo),y=Math.round(p.getY(i)*passo),z=Math.round(p.getZ(i)*passo);
    const chave=x+','+y+','+z;
    const primeiro=mapa.get(chave)??-1;
    let j=primeiro;
    while(j>=0&&!compativel(i,j))j=anterior[j];
    if(j<0){anterior[i]=primeiro;mapa.set(chave,i);j=i;}
    vert[i]=j;
  }
  for(let i=0;i<idx.count;i+=3){
    const a=vert[idx.array[i]],b=vert[idx.array[i+1]],c=vert[idx.array[i+2]];
    if(a!==b&&a!==c&&b!==c)faces.push(a,b,c);
  }
  if(!faces.length||faces.length>idx.count*.94)return null;
  const forma=new T.BufferGeometry();
  for(const nome in g.attributes)forma.setAttribute(nome,g.attributes[nome]);
  forma.setIndex(faces);
  return forma;
}
// v1.50: a sombra não mostra pintura nem costura, então ela é desenhada com uma malha bem menor. O índice reduzido
// vai no fim do mesmo índice; a cena liga o trecho da sombra e cada corpo volta ao trecho cheio na hora de aparecer.
function a3SombraLeve(T,m,passo){
  const g=m?.geometry,p=g?.attributes.position,idx=g?.index,osso=g?.attributes.skinIndex,peso=g?.attributes.skinWeight;
  if(!p||!idx||g.userData.sombra||g.groups?.length||g.drawRange.start||g.drawRange.count<idx.count)return !!g?.userData.sombra;
  const dono=i=>{ if(!osso)return 0; let q=0,mx=-1; for(const [k,f] of [[0,'getX'],[1,'getY'],[2,'getZ'],[3,'getW']]){ const w=peso[f](i); if(w>mx){mx=w;q=osso[f](i);} } return q; };
  const mapa=new Map(),vert=new Uint32Array(p.count),faces=[];
  for(let i=0;i<p.count;i++){
    const k=Math.round(p.getX(i)*passo)+','+Math.round(p.getY(i)*passo)+','+Math.round(p.getZ(i)*passo)+','+dono(i);
    let j=mapa.get(k); if(j===undefined){j=i;mapa.set(k,i);} vert[i]=j;
  }
  const visto=new Set();
  for(let i=0;i<idx.count;i+=3){
    const a=vert[idx.getX(i)],b=vert[idx.getX(i+1)],c=vert[idx.getX(i+2)];
    if(a===b||a===c||b===c)continue;
    const [x,y,z]=[a,b,c].sort((q,w)=>q-w),k=x+','+y+','+z; if(visto.has(k))continue; visto.add(k); faces.push(a,b,c);
  }
  if(!faces.length||faces.length>idx.count*.7)return false;
  const n=new T.BufferGeometry(); for(const k in g.attributes)n.setAttribute(k,g.attributes[k]);
  n.boundingSphere=g.boundingSphere; n.boundingBox=g.boundingBox; Object.assign(n.userData,g.userData);
  const tudo=new (p.count>65535?Uint32Array:Uint16Array)(idx.count+faces.length); tudo.set(idx.array.subarray(0,idx.count)); tudo.set(faces,idx.count);
  n.setIndex(new T.BufferAttribute(tudo,1)); n.setDrawRange(0,idx.count); n.userData.sombra=[idx.count,faces.length]; n.userData.cheio=idx.count; m.geometry=n;
  const antes=m.onBeforeRender; m.onBeforeRender=function(...a){ const s=this.geometry.userData.sombra; if(s)this.geometry.setDrawRange(0,s[0]); return antes.apply(this,a); };
  return true;
}
function a3SombrasLeves(J,ms){
  if(!J.sombrasLeves){ J.sombrasLeves=[]; const c=J.cena,antes=c.onBeforeRender;
    c.onBeforeRender=function(r,...a){ if(r.shadowMap.enabled&&(r.shadowMap.autoUpdate||r.shadowMap.needsUpdate))
      for(const m of J.sombrasLeves){ const s=m.geometry.userData.sombra; if(s)m.geometry.setDrawRange(s[0],s[1]); } return antes.call(this,r,...a); }; }
  for(const m of ms)if(m?.isMesh&&m.castShadow&&!J.sombrasLeves.includes(m)&&a3SombraLeve(THREE,m,20))J.sombrasLeves.push(m);
}
// Altura aproximada em pixels do alvo de renderização. A banda evita trocas
// sucessivas com o balanço da câmera. O líder mantém a malha cheia por mais tempo.
function a3LodDistante(cam,pos,altura,distante,lider,leve){
  const m=cam.matrixWorldInverse.elements;
  const prof=-(m[2]*pos.x+m[6]*(pos.y+.9)+m[10]*pos.z+m[14]);
  const pixels=.9*altura*cam.projectionMatrix.elements[5]/Math.max(.1,prof);
  const limite=(lider?66:94)+(leve?20:0);
  return pixels<limite+(distante?9:-9);
}
function a3Detalhe(J,H){
  if(!H.sombraLeve&&H.malha?.isSkinnedMesh){ H.sombraLeve=true; const ms=[]; H.grp.traverse(o=>{if(o.isMesh&&(o.geometry?.index?.count||0)>6000)ms.push(o);}); a3SombrasLeves(J,ms); }
  if(!J.movel||!H.malha?.isSkinnedMesh||H.malha.userData.partes)return;   /* o Hades novo troca de malha sozinho (hades-novo.js) */
  if(!H.detalhe){
    H.detalhe=[];
    const registrar=(m,res)=>{
      if(!m)return;
      const longe=a3IndiceDistante(THREE,m.geometry,res);
      if(longe)H.detalhe.push({m,perto:m.geometry,longe});
    };
    const grande=J.grupoIds.length>3;
    registrar(H.malha,grande?31:H.k==='hades'?40:43);
    registrar(H.malha.getObjectByName('face-'+H.k),grande?65:88);
  }
  const longe=a3LodDistante(J.cam,H.grp.position,J.r.domElement.height,H.distante,H===J.h,J.leve);
  if(longe===H.distante)return;
  H.distante=longe;
  for(const item of H.detalhe)item.m.geometry=H.distante?item.longe:item.perto;
}
function a3LuzesPerto(J,H){
  // Seleção parcial sem cópias, ordenação ou vetores temporários a cada atualização.
  const lista=J.luzesPerto||(J.luzesPerto=[]),max=J.fogos.length;
  lista.length=0;
  if(!max)return lista;
  for(const p of J.posFogos){
    const d=(p.x-H.x)**2+(p.z-H.z)**2;
    p.dist2=d;
    if(lista.length===max&&d>=lista[max-1].dist2)continue;
    let i=Math.min(lista.length,max-1);
    while(i>0&&lista[i-1].dist2>d){if(i<max)lista[i]=lista[i-1];i--;}
    lista[i]=p;
  }
  return lista;
}
