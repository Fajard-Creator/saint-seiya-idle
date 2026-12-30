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
    rapido:['ortro','satiro','lobo'],voador:['harpia'],pesado:['ciclope','automato'],distancia:['gorgona'],
    tinta:[1,.62,.5],brilho:0xff4a12,clima:{tipo:'brasas',cor:0xff7a2a,n:320,vel:1.1,tam:.09}},
  kraken:{elemento:'água',
    regioes:['Praia dos Naufrágios','Recifes Partidos','Grutas das Marés','Cemitério de Navios','Escadaria Submersa','Jardins de Coral',
      'Templo Afogado','Ponte das Ondas','Abismo Azul','Correntes Negras','Portal das Profundezas','Fossa das Marés'],
    rapido:['esqueleto','lobo'],voador:['harpia'],pesado:['karkinos','hoplita'],distancia:['gorgona','sacerdote'],
    tinta:[.62,.86,.92],brilho:0x2fd8ef,clima:{tipo:'chuva',cor:0x9fdff0,n:420,vel:-9,tam:.05}},
  encelado:{elemento:'terra',
    regioes:['Encosta do Etna','Campos de Basalto','Rios de Lava','Pedreiras dos Gigantes','Cratera Fendida','Forjas Subterrâneas',
      'Pilares de Obsidiana','Vale do Enxofre','Garganta Ardente','Muralhas de Magma','Câmara do Gigante','Coração do Etna'],
    rapido:['lobo','satiro'],voador:['harpia'],pesado:['ciclope','automato'],distancia:['sacerdote'],
    tinta:[.74,.6,.54],brilho:0xff5a1a,clima:{tipo:'cinzas',cor:0xffa050,n:300,vel:.7,tam:.08}},
  equidna:{elemento:'veneno',
    regioes:['Pântano das Víboras','Caverna dos Ovos','Bosque Peçonhento','Ruínas da Ninhada','Covil das Quimeras','Escamas de Pedra',
      'Fonte Venenosa','Galeria das Serpentes','Jardim de Espinhos','Toca da Esfinge','Câmara das Crias','Ninho de Équidna'],
    rapido:['lobo','satiro'],voador:['harpia'],pesado:['piton','hoplita','piton'],distancia:['gorgona'],
    tinta:[.8,.72,.95],brilho:0x9cff4a,clima:{tipo:'esporos',cor:0xb8ff7a,n:240,vel:.18,tam:.08}},
  hecatonquiro:{elemento:'tempestade',
    regioes:['Portões do Tártaro','Correntes de Bronze','Escadaria dos Cem','Campo dos Raios','Muralhas Rachadas','Cárcere dos Titãs',
      'Ponte das Tempestades','Torres de Granito','Arena dos Punhos','Fosso Trovejante','Bigorna do Céu','Pórtico dos Cem Braços'],
    rapido:['esqueleto','satiro'],voador:['harpia'],pesado:['ciclope','automato','hoplita'],distancia:['sacerdote'],
    tinta:[.72,.8,1],brilho:0x9cc4ff,clima:{tipo:'chuva',cor:0xc8d8ff,n:480,vel:-12,tam:.05,raios:true}}
};
const A3_PAPEL={lobo:'rapido',satiro:'rapido',esqueleto:'rapido',harpia:'voador',automato:'pesado',ciclope:'pesado',hoplita:'pesado',gorgona:'distancia',sacerdote:'distancia',centauro:'pesado',karkinos:'pesado',piton:'pesado',ortro:'rapido'};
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
  const tema=a3TemaDominio(n);if(!tema)return typeof a3BestasHiperion==='function'?a3BestasHiperion(n,rota):rota;
  rota.regiao=tema.regioes[n-tema.inicio]||rota.regiao;
  /* v1.58: onde há espécie nova, cada papel tem a sua vez (com uma conta só, a paridade podia nunca chamar a nova) */
  let k=n;const vez={},nova=/karkinos|piton|ortro/.test([...tema.rapido,...tema.pesado].join()),conta=t=>{if(!nova)return k++;const p=A3_PAPEL[t];return n+(vez[p]=(vez[p]||0)+1);};
  for(const s of rota.seg)for(const p of s.postos||[])if(p.bando)p.bando=p.bando.map(t=>a3MobDominio(tema,t,conta(t)));
  for(const a of rota.arenas){
    const o=a.onda;if(!o||o.chefe||!o.mobs)continue;
    o.mobs=o.mobs.map(t=>a3MobDominio(tema,t,conta(t)));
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
  const g=new T.BufferGeometry();const atrPos=new T.BufferAttribute(pos,3);atrPos.setUsage(T.DynamicDrawUsage);g.setAttribute('position',atrPos);   /* C3PO frente A: buffer reescrito por quadro */
  const chuva=c.tipo==='chuva';
  if(!J.texPoeira&&typeof a3dPoeira==='function')a3dPoeira(J,0,0,0,0);   /* partícula redonda, sem quadradinho */
  const mat=new T.PointsMaterial({color:c.cor,size:chuva?c.tam*1.4:c.tam,map:J.texPoeira||null,transparent:true,opacity:chuva?.55:.85,depthWrite:false,
    blending:chuva?T.NormalBlending:T.AdditiveBlending,sizeAttenuation:true});
  const pts=new T.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=5;J.cena.add(pts);
  let t=0,raio=0,prox=4+R.aleat()*5,base=null;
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
      if(base==null)base=J.sol.intensity;   /* v1.50: depois dos ajustes da luz final */
      prox-=dt;
      if(prox<=0){raio=.22;prox=5+Math.random()*7;if(typeof som==='function')try{som('trovao',{intervalo:3000});}catch(e){}}
      if(raio>0){raio-=dt;J.sol.intensity=base*(1+3.2*Math.max(0,raio)/.22);}else J.sol.intensity=base;
    }
  };
}

/* v0.74: o cenário de cada bloco de 12 templos no elemento do colosso final — céu, horizonte, névoa, terra,
   árvores, pedra e a arena do colosso. Paletas de apresentação (cores sRGB), não de balanço.
   v1.50: `nevoa` é luz linear e acompanha A3M_DOM (mundo3d.js), que manda no resto quando o mundo novo carrega. */
const A3_AMBIENTE={
  cronos:{topo:0x1e1a2a,hor:0x9c7a4a,baixo:0x3a3040,sol:0xffd28a,nevoa:0x7c6440,luz:0xffe2b0,
    piso:0x9a8050,pisoBrilho:4,pisoEspec:0x141210,terra:[0xb8a27a,0x8a7a5a,0x5a5446],folhas:0xd8b860,pedra:0xc9bb98,pano:[1,.9,.7],hemi:0xffe8c8,hemiI:.42,contra:0xd9906a,contraI:.45,exp:.86},
  tifao:{topo:0x1a0808,hor:0x9a2a10,baixo:0x2a1010,sol:0xff5a20,nevoa:0x260a08,luz:0xff9a6a,
    piso:0x6a3a2c,pisoBrilho:10,pisoEspec:0x2a140c,terra:[0x4a3430,0x2e2220,0x1a1414],folhas:0x3a221a,pedra:0x6a5a56,pano:[1,.45,.32],hemi:0xffb088,hemiI:.34,contra:0xff7a4a,contraI:.38,exp:.82},
  kraken:{topo:0x061a24,hor:0x1f5a66,baixo:0x0c2a36,sol:0x7ff6ec,nevoa:0x153c46,luz:0x9fe8f0,
    piso:0x3e6670,pisoBrilho:42,pisoEspec:0x2a4a52,terra:[0x5a6e66,0x3a4e4c,0x23363a],folhas:0x2f6f62,pedra:0x8aa8a6,pano:[.45,.8,.85],hemi:0xbfe8e2,hemiI:.40,contra:0x6ab8c8,contraI:.42,exp:.88},
  encelado:{topo:0x140a08,hor:0x7a2410,baixo:0x200e0a,sol:0xff6a2a,nevoa:0x3e2416,luz:0xffa070,
    piso:0x4a3a34,pisoBrilho:14,pisoEspec:0x241612,terra:[0x3a3432,0x262220,0x151312],folhas:0x2a201c,pedra:0x55504c,pano:[.8,.42,.3],hemi:0xffc8a8,hemiI:.36,contra:0xff8a5a,contraI:.40,exp:.84},
  equidna:{topo:0x140a1c,hor:0x5a2a6a,baixo:0x1e1028,sol:0xc070ff,nevoa:0x1c2a24,luz:0xd8b0ff,
    piso:0x5a4a66,pisoBrilho:12,pisoEspec:0x1e1626,terra:[0x4a4a3a,0x343a2c,0x22281e],folhas:0x4a2a5a,pedra:0x7a6a82,pano:[.7,.5,.85],hemi:0xd8c8f0,hemiI:.38,contra:0x9a7ac8,contraI:.40,exp:.85},
  hecatonquiro:{topo:0x0a0e1a,hor:0x3a4a6a,baixo:0x141a2a,sol:0x9cc4ff,nevoa:0x111a32,luz:0xc8d8ff,
    piso:0x4e5a70,pisoBrilho:20,pisoEspec:0x1c2432,terra:[0x5a5e66,0x3e424a,0x26282e],folhas:0x3a3e46,pedra:0x8a909a,pano:[.55,.62,.85],hemi:0xc8d8f0,hemiI:.40,contra:0x8aa8d8,contraI:.44,exp:.87}
};
function a3Ambiente(J){
  const t=J&&J.dominioTema;return t&&A3_AMBIENTE[t.id]||null;
}
/* Céu, horizonte pintado, névoa e luz. Chamado depois de a3dEntorno. */
function a3AmbienteCeu(J,T){
  const A=a3Ambiente(J);if(!A){if(J.mundo)a3MundoLuz(J,T);return;}
  if(J.ceu){const u=J.ceu.material.uniforms;u.cTopo.value.setHex(A.topo);u.cHor.value.setHex(A.hor);u.cBaixo.value.setHex(A.baixo);u.cSol.value.setHex(A.sol);}
  if(J.panorama){const u=J.panorama.material.uniforms;if(u.tinta)u.tinta.value.set(...A.pano);u.escuro.value=.72;}
  J.cena.background=new T.Color(A.baixo);
  if(J.cena.fog)J.cena.fog.color.setHex(A.nevoa);
  if(J.sol)J.sol.color.setHex(A.luz);
  if(J.hemi&&A.hemi!=null){J.hemi.color.setHex(A.hemi);J.hemi.intensity=A.hemiI;}
  if(J.contra&&A.contra!=null){J.contra.color.setHex(A.contra);J.contra.intensity=A.contraI;}
  if(J.r&&A.exp!=null)J.r.toneMappingExposure=A.exp;
  /* C3PO B3: camadas esquecidas entram no domínio (abismo, névoas baixas, brasas) */
  if(J.brilhoAbismo)J.brilhoAbismo.material.color.copy(new T.Color(A.hor)).lerp(new T.Color(0xffffff),.3);
  if(J.nevoas)J.nevoas.forEach((m,i)=>{m.material.color.copy(new T.Color(A.nevoa)).lerp(new T.Color(A.hor),.25+.15*i);});
  if(J.brasasAbismo)J.brasasAbismo.material.color.copy(new T.Color(A.sol)).lerp(new T.Color(0xffffff),.45);
  if(J.mundo)a3MundoLuz(J,T);   /* v1.50: luz, ar e exposição do mundo novo, nos 7 domínios */
}

/* v0.78: o golpe das criaturas carrega o elemento do domínio (pedido: "criaturas voltadas para o elemento").
   Só criaturas comuns (não o colosso nem o guardião). Chance e valores PROVISÓRIOS.
   Dano contínuo nunca derruba: deixa no mínimo 1 de vida. */
const A3_GOLPE_DOMINIO={
  cronos:{n:'Areias do Tempo',cor:'#f3d38a',chance:.35,f(J,H){H.energia=Math.max(0,(H.energia||0)-10);}},
  tifao:{n:'Queimadura',cor:'#ff7a2a',chance:.35,dot:[.12,3,.7]},
  kraken:{n:'Maré',cor:'#9fdff0',chance:.4,f(J,H,fonte){const dx=H.x-fonte.x,dz=H.z-fonte.z,d=Math.hypot(dx,dz)||1;H.vx+=dx/d*6;H.vz+=dz/d*6;}},
  encelado:{n:'Brasa de Magma',cor:'#ff5a1a',chance:.3,dot:[.2,2,.9]},
  equidna:{n:'Veneno',cor:'#9cff4a',chance:.35,dot:[.08,5,.8]},
  hecatonquiro:{n:'Choque',cor:'#c8d8ff',chance:.2,f(J,H){H.petra=Math.max(H.petra||0,.35);}}
};
function a3EfeitoDominio(J,H,fonte,v){
  const tema=J&&J.dominioTema,G=tema&&A3_GOLPE_DOMINIO[tema.id];
  if(!G||!fonte||!fonte.b||fonte.b.tita||fonte.chefe||fonte.sub)return null;
  if(Math.random()>=G.chance)return null;
  if(G.f)G.f(J,H,fonte);
  if(G.dot){const [k,n,passo]=G.dot;
    for(let i=1;i<=n;i++)a3dDepois(J,i*passo,()=>{if(H.caido||J.acabou)return;const d=Math.max(1,Math.round(v*k));
      H.hp=Math.max(1,H.hp-d);a3dNum(J,new THREE.Vector3(H.x,H.y+2,H.z),fmt(d),H===J.h?'heroi':'heroi aliado');});}
  if(H===J.h)a3dNum(J,new THREE.Vector3(H.x,H.y+2.7,H.z),G.n,'petra');
  return G.n;
}

/* v0.91: AURA DO ELEMENTO nas criaturas de cada domínio (pedido: "criaturas voltadas para o elemento"). Um só
   conjunto de partículas para a cena inteira: algumas partículas sobem em volta de cada criatura comum viva
   (brasas no fogo, bolhas na água, areia no tempo, esporos no veneno, faíscas na tempestade, cinzas no magma).
   Valores visuais; no modo leve e no celular, menos partículas. */
const A3_AURA={
  cronos:{cor:0xe0a018,sobe:.9,tam:.09,raio:.55},
  tifao:{cor:0xff4a08,sobe:1.8,tam:.12,raio:.5},
  kraken:{cor:0x14a0e8,sobe:1.1,tam:.1,raio:.55},
  encelado:{cor:0xe8400c,sobe:1.4,tam:.11,raio:.6},
  equidna:{cor:0x4cd014,sobe:.6,tam:.1,raio:.6},
  hecatonquiro:{cor:0x4a74ff,sobe:2.2,tam:.115,raio:.45}
};
function a3AuraDominio(J,T){
  const tema=J.dominioTema,A=tema&&A3_AURA[tema.id];if(!A)return null;
  const porMob=J.leve?5:J.movel?8:14,max=28*porMob,pos=new Float32Array(max*3);
  const g=new T.BufferGeometry();const atrPos=new T.BufferAttribute(pos,3);atrPos.setUsage(T.DynamicDrawUsage);g.setAttribute('position',atrPos);g.setDrawRange(0,0);   /* C3PO frente A */
  if(!J.texPoeira&&typeof a3dPoeira==='function')a3dPoeira(J,0,0,0,0);   /* textura redonda e macia */
  const mat=new T.PointsMaterial({color:A.cor,size:A.tam*3.6,map:J.texPoeira||null,transparent:true,opacity:.45,depthWrite:false,fog:true,blending:T.NormalBlending,sizeAttenuation:true});   /* C3PO B8 */
  const pts=new T.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=6;J.cena.add(pts);J.aura=pts;
  let t=0;
  return dt=>{
    t+=dt;let n=0;
    for(const e of J.inimigos){
      if(n+porMob>max)break;
      if(!e.vivo||e.entra>0||e.chefe||e.sub||!e.b||e.b.tita)continue;
      const alt=e.b.alt||2,r=A.raio+.35+alt*.28;
      for(let i=0;i<porMob;i++){
        const f=((t*A.sobe/alt+i/porMob+e.x*.37)%1+1)%1,ang=i*2.399+t*.8+e.z,j=n*3;
        pos[j]=e.x+Math.sin(ang)*r*(1-.4*f);pos[j+1]=(e.y||0)+.2+f*alt*1.1;pos[j+2]=e.z+Math.cos(ang)*r*(1-.4*f);n++;
      }
    }
    g.setDrawRange(0,n);g.attributes.position.needsUpdate=true;
    mat.opacity=.42+.03*Math.sin(t*5);
  };
}
