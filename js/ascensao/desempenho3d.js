// Reutiliza os atributos do modelo. Em plano aberto a GPU só precisa do
// índice reduzido. Não junta vértices de ossos diferentes nem muda a textura.
function a3IndiceDistante(T,g,passo){
  const p=g.attributes.position,idx=g.index;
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
  if(!J.movel||!H.malha?.isSkinnedMesh)return;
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
