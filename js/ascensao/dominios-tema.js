/* v0.73: cada bloco de 12 templos é temático do seu colosso final (pedido do usuário):
   regiões, bestiário, cor e brilho das criaturas e clima seguem o elemento do chefe.
   O bloco 1–12 é o do Hipérion (sol), com as regiões e tropas de sol.js.
   Papéis do bestiário: rapido (lobo, sátiro, esqueleto), voador (harpia), pesado (autômato, ciclope, hoplita),
   distancia (górgona, sacerdote). Cada espécie genérica vira uma do domínio no mesmo papel. */
const A3_DOMINIO_TEMA={
  cronos:{elemento:'tempo',
    regioes:['Portal das Areias','Escadaria das Ampulhetas','Jardim do Relógio de Sol','Galeria das Eras','Ruínas da Idade de Ouro','Campo da Colheita Eterna',
      'Arcos do Crepúsculo','Biblioteca do Tempo','Planície da Foice','Claustro dos Ponteiros','Ponte das Horas','Salão das Eras'],
    rapido:['esqueleto','satiro'],voador:['harpia'],pesado:['automato','hoplita'],distancia:['sacerdote'],
    tinta:[1,.92,.72],brilho:0xffd07a,clima:{tipo:'poeira',cor:0xf3d38a,n:260,vel:-.25,tam:.07}},
  tifao:{elemento:'fogo',
    regioes:['Fendas Fumegantes','Garganta das Serpentes','Campos de Cinza','Rio de Brasas','Torres da Tempestade','Covil das Cem Cabeças',
      'Ponte do Enxofre','Caldeiras Gêmeas','Montanha Uivante','Muralhas Calcinadas','Trono de Fumaça','Caldeira de Tifão'],
    rapido:['lobo','satiro'],voador:['harpia'],pesado:['ciclope','automato'],distancia:['gorgona'],
    tinta:[1,.62,.5],brilho:0xff4a12,clima:{tipo:'brasas',cor:0xff7a2a,n:320,vel:1.1,tam:.09}},
  kraken:{elemento:'água',
    regioes:['Praia dos Naufrágios','Recifes Partidos','Grutas das Marés','Cemitério de Navios','Escadaria Submersa','Jardins de Coral',
      'Templo Afogado','Ponte das Ondas','Abismo Azul','Correntes Negras','Portal das Profundezas','Fossa das Marés'],
    rapido:['esqueleto','lobo'],voador:['harpia'],pesado:['hoplita'],distancia:['gorgona','sacerdote'],
    tinta:[.62,.86,.92],brilho:0x2fd8ef,clima:{tipo:'chuva',cor:0x9fdff0,n:420,vel:-9,tam:.05}},
  encelado:{elemento:'terra',
    regioes:['Encosta do Etna','Campos de Basalto','Rios de Lava','Pedreiras dos Gigantes','Cratera Fendida','Forjas Subterrâneas',
      'Pilares de Obsidiana','Vale do Enxofre','Garganta Ardente','Muralhas de Magma','Câmara do Gigante','Coração do Etna'],
    rapido:['lobo','satiro'],voador:['harpia'],pesado:['ciclope','automato'],distancia:['sacerdote'],
    tinta:[.74,.6,.54],brilho:0xff5a1a,clima:{tipo:'cinzas',cor:0xffa050,n:300,vel:.7,tam:.08}},
  equidna:{elemento:'veneno',
    regioes:['Pântano das Víboras','Caverna dos Ovos','Bosque Peçonhento','Ruínas da Ninhada','Covil das Quimeras','Escamas de Pedra',
      'Fonte Venenosa','Galeria das Serpentes','Jardim de Espinhos','Toca da Esfinge','Câmara das Crias','Ninho de Équidna'],
    rapido:['lobo','satiro'],voador:['harpia'],pesado:['hoplita'],distancia:['gorgona'],
    tinta:[.8,.72,.95],brilho:0x9cff4a,clima:{tipo:'esporos',cor:0xb8ff7a,n:240,vel:.18,tam:.08}},
  hecatonquiro:{elemento:'tempestade',
    regioes:['Portões do Tártaro','Correntes de Bronze','Escadaria dos Cem','Campo dos Raios','Muralhas Rachadas','Cárcere dos Titãs',
      'Ponte das Tempestades','Torres de Granito','Arena dos Punhos','Fosso Trovejante','Bigorna do Céu','Pórtico dos Cem Braços'],
    rapido:['esqueleto','satiro'],voador:['harpia'],pesado:['ciclope','automato','hoplita'],distancia:['sacerdote'],
    tinta:[.72,.8,1],brilho:0x9cc4ff,clima:{tipo:'chuva',cor:0xc8d8ff,n:480,vel:-12,tam:.05,raios:true}}
};
const A3_PAPEL={lobo:'rapido',satiro:'rapido',esqueleto:'rapido',harpia:'voador',automato:'pesado',ciclope:'pesado',hoplita:'pesado',gorgona:'distancia',sacerdote:'distancia'};
function a3TemaDominio(n){
  const d=typeof a3Dominio==='function'?a3Dominio(n):null;
  return d&&A3_DOMINIO_TEMA[d.id]?{id:d.id,inicio:d.inicio,...A3_DOMINIO_TEMA[d.id]}:null;
}
/* Troca uma espécie genérica pela do domínio no mesmo papel; k alterna entre as opções do papel. */
function a3MobDominio(tema,tipo,k){
  const lista=tema&&tema[A3_PAPEL[tipo]];
  return lista&&lista.length?lista[Math.abs(k)%lista.length]:tipo;
}
/* Aplica o domínio a uma rota inteira: nome da região e todas as criaturas (menos guardião e subchefe). */
function a3AplicarDominio(n,rota){
  const tema=a3TemaDominio(n);if(!tema)return rota;
  rota.regiao=tema.regioes[n-tema.inicio]||rota.regiao;
  let k=n;
  for(const s of rota.seg)for(const p of s.postos||[])if(p.bando)p.bando=p.bando.map(t=>a3MobDominio(tema,t,k++));
  for(const a of rota.arenas){
    const o=a.onda;if(!o||o.chefe||!o.mobs)continue;
    o.mobs=o.mobs.map(t=>a3MobDominio(tema,t,k++));
  }
  rota.elemento=tema.id;
  return rota;
}
/* Clima do domínio: partículas que seguem a câmera (brasas, chuva, poeira, esporos) e relâmpagos. */
function a3ClimaDominio(J,T){
  const tema=a3TemaDominio(J.nivel);if(!tema||!tema.clima)return null;
  const c=tema.clima,n=Math.round(c.n*(J.leve?.4:J.movel?.65:1)),pos=new Float32Array(n*3),R=a3dRuido(J.nivel*71);
  const W=26,H=14,D=34;
  for(let i=0;i<n;i++){pos[i*3]=(R.aleat()-.5)*W;pos[i*3+1]=R.aleat()*H;pos[i*3+2]=(R.aleat()-.5)*D;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
  const chuva=c.tipo==='chuva';
  const mat=new T.PointsMaterial({color:c.cor,size:chuva?c.tam*1.4:c.tam,transparent:true,opacity:chuva?.55:.85,depthWrite:false,
    blending:chuva?T.NormalBlending:T.AdditiveBlending,sizeAttenuation:true});
  const pts=new T.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=5;J.cena.add(pts);
  let t=0,raio=0,prox=4+R.aleat()*5;const base=J.sol.intensity;
  return dt=>{
    t+=dt;const cam=J.cam.position,a=g.attributes.position.array;
    pts.position.set(cam.x,cam.y-4,cam.z);
    for(let i=0;i<n;i++){
      const j=i*3;
      a[j+1]+=c.vel*dt*(chuva?1:.6+.4*Math.sin(i));
      if(!chuva){a[j]+=Math.sin(t*.7+i)*dt*.25;a[j+2]+=Math.cos(t*.5+i*1.3)*dt*.2;}
      if(a[j+1]>H)a[j+1]-=H;if(a[j+1]<0)a[j+1]+=H;
    }
    g.attributes.position.needsUpdate=true;
    if(c.raios&&!J.solar){
      prox-=dt;
      if(prox<=0){raio=.22;prox=5+Math.random()*7;if(typeof som==='function')try{som('trovao',{intervalo:3000});}catch(e){}}
      if(raio>0){raio-=dt;J.sol.intensity=base*(1+3.2*Math.max(0,raio)/.22);}else J.sol.intensity=base;
    }
  };
}
