/* A jornada é calculada da mesma forma na seleção e na partida. O eixo Z mede
   o avanço, enquanto a distância de corrida também inclui as curvas e aclives. */
/* v0.43 (PDF V3, etapa B): as vias repetitivas ficaram 40% mais curtas. A curva
   encolhe na mesma proporção, então a inclinação das curvas não muda. Arenas,
   escadas, a esplanada final e o chefe mantêm o tamanho. O número de emboscadas
   de cada via é calculado pelo comprimento antigo (um posto a cada 34 m), então
   o grupo enfrenta os mesmos encontros em menos caminho vazio.
   meta: tempo da 3ª estrela, provisório até o playtest (era 540 s). */
const A3_TRAJETO={vias:.5,posto:34,meta:420};   /* v0.60: pedido do proprietário — percurso menor no geral: 4 travessias e 4 arenas (eram 7 e 7), vias 50% mais curtas */
function a3Jornada(n){
  const seg=[], ar=[],vias=[];
  let y=0,z=0,metros=0;
  const escada=(num)=>{
    const alto=.28,fundo=.62;
    seg.push({t:'escada',z0:z,z1:z+num*fundo,y0:y,y1:y+num*alto,meia:2.7,n:num,alto,fundo});
    metros+=num*Math.hypot(alto,fundo);y+=num*alto;z+=num*fundo;
  };
  const arena=(nome,tam,mobs,flags={})=>{
    const s={t:'arena',z0:z,z1:z+tam,y,meia:tam/2,onda:{mobs,...flags},nome};
    seg.push(s);ar.push(s);z+=tam;metros+=tam;
  };
  const via=(nomeVia,comp,curva,meia,opts={})=>{
    if(!opts.final){comp=Math.round(comp*A3_TRAJETO.vias);curva*=A3_TRAJETO.vias;}
    const s={t:'via',nomeVia,comp,curva,meia,z0:z,z1:z+comp,y,y0:y,y1:y,...opts};
    s.dist=new Float32Array(comp+1);
    for(let i=0;i<comp;i++)s.dist[i+1]=s.dist[i]+Math.hypot(1,a3Eixo(s,z+i+1)-a3Eixo(s,z+i));
    metros+=s.dist[comp];
    seg.push(s);vias.push(s);z+=comp;
  };
  let seed=Math.imul(n,0x9e3779b1)>>>0;
  const sorte=m=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*m);};
  const misturar=v=>{for(let j=v.length-1;j>0;j--){const i=sorte(j+1);[v[j],v[i]]=[v[i],v[j]];}return v;};
  const temas=[
    ['Penhascos do Poente',0x734348,0xc16739],['Vale da Geada',0x405768,0x88cada],
    ['Jardins de Névoa',0x334e47,0x78bab1],['Passo das Cinzas',0x492f39,0xe35931],
    ['Ilhas do Trovão',0x363553,0xa08dd2],['Ruínas do Alvorecer',0x815a50,0xeeae5a]
  ];
  let [regiao,nevoa,metal]=A3_AURORA[n-1]||temas[(n-1)%temas.length];
  const provas=misturar([
    ['Ruínas da Vigília',['automato','esqueleto','harpia','lobo','satiro','gorgona']],
    ['Terraço do Colosso',['ciclope','satiro','lobo','harpia','esqueleto']],
    ['Jardim das Górgonas',['gorgona','satiro','automato','harpia','lobo','gorgona','esqueleto']],
    ['Praça das Feras',['lobo','lobo','ciclope','satiro','harpia','satiro']],
    ['Bastião dos Sinos',['automato','gorgona','satiro','ciclope','lobo','esqueleto','harpia']],
    ['Última Vigília',['ciclope','gorgona','automato','esqueleto','harpia','lobo']]
  ]);
  provas.length=3;   /* v0.60: 3 provas + o Portão do Guardião */
  provas.splice(1+sorte(2),0,['Portão do Guardião',['esqueleto','harpia'],{sub:true}]);
  // A ordem, os lados, os comprimentos, o relevo e os adversários ficam
  // estáveis numa revanche. As duas pontes nunca são consecutivas.
  const comuns=misturar(['vale','ecos','trilha','arcos','planicie']).slice(0,2), pontes=sorte(2)?['fonte','raio']:['raio','fonte'];
  /* v0.60: 4 travessias — duas comuns e as duas pontes, alternadas (as pontes nunca ficam seguidas) */
  const pistas=sorte(2)?[comuns[0],pontes[0],comuns[1],pontes[1]]:[pontes[0],comuns[0],pontes[1],comuns[1]];
  escada(10+(n-1)%3*2);
  arena(a3Sol(n)?'Pátio da Aurora':'Pátio das Sombras',14,['esqueleto','lobo','satiro','harpia']);
  for(const [i,tipo] of pistas.entries()){
    const lado=sorte(2)?1:-1,ext=2*sorte(9),d=lado*(17+sorte(7));
    const degraus=sorte(3),altura=9+sorte(13);
    if(degraus===1)escada(altura);
    switch(tipo){
      case 'vale':via('Garganta das Cinzas',72+ext,d,4.6,{muralha:true,bando:['lobo','lobo','satiro','lobo']});break;
      case 'ecos':via('Galeria dos Ecos',74+ext,d,4.9,{arcos:true,muralha:true,bando:['satiro','lobo','esqueleto','automato']});break;
      case 'trilha':via('Estrada dos Exilados',68+ext,d,5.5,{praca:true,bando:['harpia','esqueleto','automato','harpia']});break;
      case 'arcos':via('Aqueduto Partido',86+ext,d,4.8,{arcos:true,dupla:true});break;
      case 'planicie':via('Planície dos Ossos',66+ext,0,6.8,{praca:true,bando:['satiro','esqueleto','lobo','harpia','satiro']});break;
      default:via(tipo==='fonte'?'Pontes do Eclipse':'Abismo das Duas Luas',78+ext,14+sorte(5),3.65,{bif:true,inverte:tipo==='raio'});
    }
    if(degraus===2)escada(altura);
    if(i===pistas.length-1)via(a3Sol(n)?'Portões do Zênite':'Esplanada do Templo',40+sorte(10),0,4.6,{praca:true,final:true});
    const [nome,mobs,flags]=provas[i];arena(nome,16+2*sorte(4),mobs,flags);
  }
  escada(14+sorte(7));
  arena(a3Guardiao(n).lugar,22,[],{chefe:true});
  a3dPatrulhas(n,ar.slice(0,-1));
  // Mede o trajeto real das curvas. Só cria as fichas, sem carregar modelos.
  let encontros=ar.length;
  for(const s of vias){
    const d=s.dist[s.comp], total=s.final?1:Math.ceil(d/A3_TRAJETO.vias/A3_TRAJETO.posto);
    s.postos=[];s.proximo=0;
    for(let i=0;i<total;i++){
      const alvo=d*(i+.5)/total;
      const z=s.z0+s.dist.findIndex(x=>x>=alvo);
      const dupla=[['lobo','satiro'],['esqueleto','harpia'],['automato','lobo'],['satiro','esqueleto']][sorte(4)];
      const principal=s.final?(a3Sol(n)?['automato','harpia','automato']:['satiro','automato','esqueleto']):
        s.bif?null:s.bando||['harpia','satiro','lobo'];
      s.postos.push({z,bando:i===Math.floor(total/2)?principal:dupla});
    }
    encontros+=total;
  }
  if(A3_AURORA[n-1])a3SolDominio(n,vias,ar);
  const d=a3Dominio(n);
  if(d&&d.inicio>1){
    nevoa=d.nevoa;metal=d.metal;
    for(const [i,v] of vias.entries()){
      for(const [j,p] of v.postos.entries()){
        if(p.bando?.length)p.bando[0]=d.tropa[(i+j+n)%3];
      }
    }
    for(const [i,a] of ar.entries()){
      const mobs=a.onda.mobs;
      if(mobs?.length>1&&!a.onda.chefe&&!a.onda.sub)mobs[0]=d.tropa[(i+n)%3];
    }
  }
  let resta=0;
  for(let i=seg.length-1;i>=0;i--){
    const s=seg[i];s.depois=resta;
    resta+=s.dist?s.dist[s.comp]:Math.hypot(s.z1-s.z0,(s.y1||0)-(s.y0||0));
  }
  /* v0.73: regiões e criaturas do domínio do colosso final (js/ascensao/dominios-tema.js) */
  return a3AplicarDominio(n,{regiao,nevoa,metal,seg,arenas:ar,fimZ:z,metros:Math.round(metros),encontros,meta:A3_TRAJETO.meta});
}

function a3Restam(J,z){
  const s=a3dSeg(J,z);
  if(s.depois==null)return Math.max(0,Math.round(J.fimZ-z));
  const d=Math.max(0,Math.min(z-s.z0,s.z1-s.z0)),i=Math.floor(d);
  const trecho=s.dist?s.dist[s.comp]-s.dist[i]-(d-i)*((s.dist[i+1]??s.dist[i])-s.dist[i]):
    (s.z1-s.z0-d)*(s.t==='escada'?Math.hypot(s.alto,s.fundo)/s.fundo:1);
  return Math.round(s.depois+trecho);
}

// A bifurcação usa duas pistas independentes. O jogador escolhe no patamar
// inicial. O grupo permanece na pista escolhida até as duas se encontrarem.
function a3Lado(s){return s.bif?(s.lado||1):1;}
function a3Rumo(s,z){return a3Lado(s)*a3Eixo(s,z);}
function a3EscolherPonte(J,s,H){
  const t=(H.z-s.z0)/s.comp;
  if(!s.orientou){
    s.orientou=true;
    /* ponte legível: o aviso diz o prêmio de cada lado (os mesmos +22%/+44 do bônus) e fica tempo de ler e escolher */
    a3dAviso('<small>Escolha a ponte pelo lado</small>' + (s.inverte?'← Energia +44　|　Vida +22% →':'← Vida +22%　|　Energia +44 →'),3400,'ponte');
  }
  if(t<.055&&!s.bonus&&!s.proximo){s.lado=0;return;}
  if(!s.lado&&t>=.10){
    const ferido=a3dHerois(J).some(a=>a.hp<a.max*.72);
    s.lado=J.auto?((ferido?1:-1)*(s.inverte?-1:1)):(H.x<0?-1:1);
    s.cura=(s.lado>0)!==s.inverte;
    s.nomeVia=s.cura?'Ponte das Fontes':'Ponte da Tempestade';
    a3dAviso(s.nomeVia + (s.cura?' · +22% de vida à frente':' · +44 de energia à frente'),1700,'ok');
  }
  if(!s.bonus&&t>=.52&&s.lado){
    s.bonus=true;
    const cura=s.cura;
    for(const a of a3dHerois(J)){
      if(cura)a3dCurar(J,a,.22);else a.energia=Math.min(100,a.energia+44);
    }
    a3dOnda(J,H.x,H.z,cura?0x38fcb5:0xffcc58,4,.6);
    a3dAviso(cura?'Fonte · +22% de vida':'Tempestade · +44 de energia',1400,'ok');
  }
}
function a3LimitarVia(s,ator,folga){
  let eixo=a3Rumo(s,ator.z),larg=a3Largura(s,ator.z);
  if(s.bif&&(!s.lado||ator.z>s.z0+s.comp*.5&&Math.abs(eixo)<s.meia-folga)){
    larg+=Math.abs(eixo);eixo=0;
  }
  ator.x=Math.max(eixo-larg+folga,Math.min(eixo+larg-folga,ator.x));
}
// Um grupo ativo por vez. Os batedores têm menos vida e não interrompem
// o caminho com anúncios. Cada ponto é consumido mesmo se o líder recuar.
function a3Matilha(J){
  const H=J.h,s=a3dSeg(J,H.z);
  if(J.matilha){
    if(J.inimigos.some(e=>e.vivo))return;
    const cura=J.matilha.cura;
    J.matilha=null;
    for(const a of a3dHerois(J))a3dCurar(J,a,cura);
  }
  if(s.t!=='via'||(s.bif&&!s.lado))return;
  const posto=s.postos[s.proximo];
  if(!posto||H.z<posto.z-12)return;
  s.proximo++;
  const bando=posto.bando||(s.cura?['lobo','satiro','lobo']:['harpia','automato','harpia','esqueleto']);
  const leve=bando.length===2;
  J.matilha={z0:Math.max(s.z0+.4,posto.z-13),z1:Math.min(s.z1-.4,posto.z+10),cura:leve?.015:.055};
  bando.forEach((tipo,i)=>{
    const z=posto.z+Math.floor(i/2)*1.9;
    const x=a3Rumo(s,z)+(i%2?1:-1)*(i===4?0:leve?1.4:2.35);
    const e=a3dCriarInimigo(J,i===0&&posto.guarda||tipo,x,z);
    if(leve)e.hp=e.max=Math.ceil(e.max*.55);
    e.entra=.18+i*.065;
  });
  if(!leve)a3dAviso('<small>'+s.nomeVia+'</small>'+ (s.bif?'Guardiões da ponte':'Emboscada'),1050,'chefe');
}
