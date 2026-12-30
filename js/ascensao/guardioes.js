/* Guardiões dos doze templos. O perfil é local à partida, inclusive na revanche. */
const A3_SENTINELAS={
  quimera:{nome:'Quimera do Templo',lugar:'Santuário da Quimera',dica:'Saia do cone e role para fora da chuva de brasas.',cor:0xff9c66},
  ciclope:{nome:'Ciclope das Ruínas',lugar:'Pedreira dos Gigantes',dica:'Saia da marca quando a clava subir. Ataque após a queda.',alt:6.35,alc:5.2,vel:2.1,prep:1.18,ia:'clava',cor:0xffb552},
  gorgona:{nome:'Medusa',lugar:'Jardim de Pedra',dica:'Flanqueie o olhar verde. Na curta distância, desvie da cauda.',alt:4.85,alc:7,distancia:4,vel:2.5,ia:'olhar',cor:0x5bffbd},
  automato:{nome:'Talos, o Gigante de Bronze',lugar:'Bastião de Creta',dica:'Não fique na linha da investida. Recue antes da descarga circular.',alt:5.9,alc:6,vel:2.35,cor:0xff6524},
  hidra:{nome:'Hidra de Lerna',lugar:'Abismo das Sete Bocas',dica:'Observe as cabeças erguidas. Cruze as mordidas de lado e evite o veneno verde.',alt:7.9,alc:7.2,vel:2.3,cor:0x43ede6}
};
// Cada bloco traz as cinco espécies, em ordem própria. A última é colossal.
// A derivação pelo número permite revisitar qualquer templo sem guardar a rota.
const A3_ROTA=['quimera','ciclope','gorgona','hidra','automato'];
const A3_TITA_ORDEM={hiperion:'SRVSCR',tifao:'CSVRS',kraken:'VSCVSR',encelado:'SCVSSR',equidna:'VCSVRS',hecatonquiro:'SCVSSS'};   /* v1.61: ritmo próprio de cada titã */
const A3_COLOSSOS=['automato','ciclope','gorgona','quimera','hidra'];
function a3TipoGuardiao(n){
  const col=a3TemaColosso(n);if(col)return col.id;   /* v0.73: todo fim de domínio é um colosso */
  const bloco=Math.floor((n-1)/5),i=(n-1)%5;
  if(!bloco)return A3_ROTA[i];
  const fim=A3_COLOSSOS[bloco%5];
  if(i===4)return fim;
  const fila=A3_ROTA.filter(t=>t!==fim);
  let seed=Math.imul(bloco,2654435761)>>>0;
  for(let j=3;j>0;j--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const k=Math.floor(seed/4294967296*(j+1));
    [fila[k],fila[j]]=[fila[j],fila[k]];
  }
  if(fila[0]===A3_COLOSSOS[(bloco-1)%5])[fila[0],fila[1]]=[fila[1],fila[0]];
  return fila[i];
}
function a3Guardiao(n,forcar){
  const tipo=forcar||a3TipoGuardiao(n), p=A3_SENTINELAS[tipo];
  if(tipo==='hidra'&&typeof a3HidraCarregar==='function')a3HidraCarregar();   /* malha e pele só descem quando ela é a guardiã */
  const tema=A3_COLOSSO_TEMAS[tipo];
  if(tema){   /* O alcance e a janela de núcleo são comuns aos colossos. */
    const t=ATIV.titas.chefes.find(x=>x.cena===tipo);
    return {...A3D.chefe,tipo,nome:tema.nome,lugar:tema.lugar,tita:true,colossal:n%5===0,dica:tema.dica,
      arte:'assets/titas/'+tipo+'.webp',img:t?'inimigos2d/'+t.key:null,cor:tema.cor,alt:3.5,hp:34400,atk:164,vel:0,alc:32,prep:1.16,cd:2.25};
  }
  if(A3_FINAIS[tipo])return a3FinalPerfil(n,tipo);
  const b={...A3D.chefe,...p,tipo,img:'inimigos2d/'+tipo,colossal:n%5===0};
  if(b.colossal){
    b.nome+=' · Colossal';b.alt*=1.46;b.hp*=1.26;b.atk*=1.1;b.prep*=1.15;
  }
  return b;
}
function a3AtaqueGuardiao(J,e,H,fx,fz){
  const b=e.b,t=e.tipo;
  const i=e.sequencia||0;e.sequencia=i+1;
  const base={x:e.x,z:e.z,fx,fz,prep:b.prep,forte:true,mult:1.4,cor:'#'+b.cor.toString(16)};
  if(b.finalDominio)return a3FinalAtaque(e,H,i,base);
  if(b.tita){
    /* v1.00 (pedido do proprietário: "essa mecanica de ficar 1 braço parado ali apanhando é meio nada a ver"): as duas mãos
       atacam e se revezam; nenhuma fica apoiada esperando apanhar. Ciclo: soco que crava (abre a janela no ponto fraco),
       varredura de um lado ao outro, soco da outra mão, e raio ou chuva. Valores de ritmo PROVISÓRIOS. */
    const S=J.solar,c=S?S.centro:e.z,mao=H.x<0?0:1,fase=e.fase||1;
    if(t==='cronos'&&typeof a3CronosAtaque==='function')return a3ColossoCurva(J,a3MecanicaColosso(e,a3CronosAtaque(J,e,H,i,base),i));   /* v1.01: Cronos com golpes próprios */
    /* v1.61: cada titã tem a sua ordem (S soco que crava, V varredura, C chuva, R raio). Sem ordem própria, vale a antiga. */
    const ordem=A3_TITA_ORDEM[t],letra=ordem?ordem[i%ordem.length]:'SVXS'[i%4],ciclo=letra==='S'?(ordem?(e.maoUlt==null?0:3):i%4):letra==='V'?1:2,chove=letra==='C'||letra==='X'&&(i>>2)%2===0;
    let g;
    if(ciclo===0||ciclo===3)g={...base,tipo:'circulo',x:H.x,z:H.z,r:3.1+fase*.32,mult:1.35,prep:b.prep*1.12,mao:ordem?(e.maoUlt=e.maoUlt==null?mao:1-e.maoUlt):ciclo===0?(e.maoUlt=mao):1-(e.maoUlt ?? mao),crava:true};   /* v1.00: soco, varredura, raio ou chuva, soco da outra mão */
    else if(ciclo===1){const lado=ordem?(e.ladoUlt=-(e.ladoUlt||(H.x<0?1:-1))):Math.random()<.5?-1:1,zb=Math.max(c-8.5,Math.min((S?S.z:c)-.6,H.z));
      g={...base,tipo:'linha',x:lado*11,z:zb,fx:-lado,fz:0,comp:22,larg:1.35+.12*fase,mult:1.3,dash:.001,prep:b.prep*1.1,varre:lado,mao:lado<0?0:1,corDecal:b.cor||0xff621a};}
    else g=chove?{...base,tipo:'chuva',n:3+fase,mult:1,forte:false}:{...base,tipo:'cone',r:13,ang:.74+.1*fase,corDecal:b.cor||0xff621a};
    const gc=a3ColossoCurva(J,a3MecanicaColosso(e,g,i));
    return typeof a3TitaForma==='function'?a3TitaForma(J,e,gc,i):gc;   /* v1.44: assinatura do titã nos golpes */
  }
  if(t==='hidra'){
    const ciclo=i%4;
    if(ciclo===2)return {...base,tipo:'chuva',veneno:true,n:Math.min(7,3+e.fase*2),mult:1,forte:false};
    if(ciclo===3)return {...base,tipo:'circulo',cauda:true,r:4.3,prep:1.06,corDecal:0xe7a235};
    const flanco=ciclo===1; e.coroa=i%8<4?1:-1;
    return {...base,tipo:'cone',mordida:flanco?'trio':'centro',ang:flanco?1.48:.68,r:flanco?5.7:6.3,prep:flanco?1.25:.84,corDecal:0x27e0c5};
  }
  if(t==='automato'){
    if(i%2===0)return {...base,tipo:'linha',comp:10,larg:1.55,dash:21};
    return {...base,tipo:'circulo',r:5.6+e.fase*.5,prep:1.3};
  }
  if(t==='gorgona' && i%3===1)return {...base,tipo:'orbe',forte:false};
  const g=a3dGolpeMob(J,e,fx,fz,Math.hypot(H.x-e.x,H.z-e.z));
  if(g.cauda){g.r=4.3;g.ang=2.35;}
  return g;
}

/* Hidra: malha única. Cada pescoço se articula da base até a mandíbula.
   As escamas espalhadas nas costas compartilham a pele e o movimento do anel. */
function a3CriarHidra(J,e){
  const T=THREE,grupo=new T.Group(),ossos=[],pos=[],cor=[],ind=[],ids=[],pesos=[],cabecas=[];
  const verde=0x063942, claro=0x176963,placa=0x040e20,ouro=0x99602f,osso=0xffe3ac;
  const v=new T.Vector3(),c=new T.Color(),quat=new T.Quaternion(),y=new T.Vector3(0,1,0);
  const bola=new T.SphereGeometry(1,12,8), ovo=new T.SphereGeometry(1,8,5), ponta=new T.ConeGeometry(1,1,7);
  function junta(pai,x,a,z){
    const b=new T.Bone();b.position.set(x,a,z);b.userData.i=ossos.length;ossos.push(b);if(pai)pai.add(b);return b;
  }
  function vert(b,x,a,z,tinta,k=1,b2=b,w=0){
    pos.push(x,a,z);c.setHex(tinta);k*=.9+.07*Math.sin(x*7+a*3+z*4)+.03*Math.cos(z*8+x*5);cor.push(c.r*k,c.g*k,c.b*k);
    ids.push(b.userData.i,b2.userData.i,0,0);pesos.push(1-w,w,0,0);
  }
  function peca(b,g,tinta,x,a,z,l,h,d,q){
    const start=pos.length/3;
    for(let j=0;j<g.attributes.position.count;j++){
      v.fromBufferAttribute(g.attributes.position,j); const luz=.82+.18*v.y;
      v.set(v.x*l,v.y*h,v.z*d);if(q)v.applyQuaternion(q);
      vert(b,x+v.x,a+v.y,z+v.z,tinta,luz);
    }
    for(const i of g.index.array)ind.push(i+start);
  }
  function espinho(b,tinta,x,a,z,dx,dy,dz,r){
    v.set(dx,dy,dz);const h=v.length();quat.setFromUnitVectors(y,v.normalize());
    peca(b,ponta,tinta,x+dx*.5,a+dy*.5,z+dz*.5,r,h,r,quat);
  }
  const raiz=junta(null,0,0,0);
  peca(raiz,bola,verde,0,.84,-.44,2.03,1.12,1.53);
  // A cauda sai da garupa, contorna os flancos e afina na ponta.
  const baseCauda=pos.length/3;
  const cauda=junta(raiz,2.41,.44,-.56),chicote=junta(cauda,.57,0,1.76);
  for(let j=0;j<=56;j++){
    const u=j/56,a=2.96-u*2.39,r=.73*(1-u**2.6)+.028;
    for(let k=0;k<12;k++){
      const b=k*Math.PI/6,d=1.23+u*2.99+r*Math.cos(b);
      const i=baseCauda+j*12+k,n=baseCauda+j*12+(k+1)%12;
      const ponta=u>.77;
      vert(ponta?cauda:raiz,Math.sin(a)*d,r*(.96+.9*Math.sin(b))+.11+u**9*.77+.08*Math.sin(a*2),
        Math.cos(a)*d*.95-.52,k<2?verde:k<5?placa:verde,.8+.2*Math.sin(b),
        ponta?chicote:cauda,T.MathUtils.smoothstep(u,ponta?.77:.54,ponta?.92:.77));
      if(j)ind.push(i-12,i,n-12,n-12,i,n);
    }
  }
  // Couraça peitoral e garras que dão apoio ao conjunto.
  for(const lado of [-1,1]){
    peca(raiz,bola,verde,lado*1.44,.62,.73,.56,.59,.82);
    for(let p=0;p<3;p++){
      const x=lado*(1.13+p*.34),z=1.43-.12*p;
      peca(raiz,ovo,placa,x,.31,z-.25,.19,.26,.52);
      espinho(raiz,ouro,x,.29,z,.07*lado,-.23,.49,.162);
    }
    for(let j=0;j<4;j++){
      espinho(raiz,placa,1.3*lado,.61+j*.15,.13,lado*(1.04-j*.15),.48+j*.13,-.2,.28);
    }
  }
  for(let i=-6;i<=6;i++){
    const u=i/6,a=u*1.34;
    const x=Math.sin(a)*1.42,z=Math.cos(a)*1.12-.31;
    peca(raiz,ovo,verde,x,1.13-.31*u*u,z,.39,.53,.37);
    espinho(raiz,placa,x,1.22-.35*u*u,z,.44*u,.26+.14*Math.cos(i*2),.39,.18);
  }
  for(let j=0;j<7;j++){
    const y0=.32+.18*j;
    for(let k=-7;k<=7;k++){
      const a=k*.18+.08*(j%2), r=Math.sqrt(1-((y0-.84)/.95)**2);
      espinho(raiz,(k+j)%3?placa:verde,1.86*r*Math.sin(a),y0+.085*Math.abs(k)/7,1.5*r*Math.cos(a)-.4,.14*Math.sin(a),-.32,.13,.195);
    }
  }
  for(let i=-3;i<=3;i++){
    const f=i/3, l=i===0?1.44:1.16-Math.abs(f)*.16, x=f*1.34, z=[.57,-.54,.32,-.3,.72,-.14,.29][i+3];
    const cadeia=[],altura=[2.87,4.04,3.26,4.84,2.92,3.83,3.42][i+3];
    for(let j=0;j<=6;j++)cadeia.push(junta(j?cadeia[j-1]:raiz,j?0:x,j?altura/6:1,j?0:z));
    const cab=cadeia[6],Y=1+altura,queixo=junta(cab,0,-.075,.12);
    cabecas.push({i,cadeia,queixo});
    const ini=pos.length/3;
    for(let j=0;j<=24;j++){
      const t=j/24,r=(.52-.322*t+.143*t**8)*l*(j%2?.972:1),b=Math.min(5,j>>2);
      for(let k=0;k<16;k++){
        const a=k*Math.PI/8,s=Math.cos(a),u=ini+j*16+k,w=ini+j*16+(k+1)%16;
        vert(cadeia[b],x+r*Math.sin(a),1+t*altura-.09*Math.max(0,s)**8,z+r*s,s>.72?(j%2?0x725139:0x997349):s>.26?verde:placa,(j%2?.78:1)*(s>.99?.86:1),cadeia[b+1],j/4-b);
        if(j)ind.push(u-16,w-16,u,u,w-16,w);
      }
    }
    // Os espinhos ficam depois da superfície contínua para não quebrar a indexação dos anéis.
    for(let j=0;j<=24;j+=3){
      const t=j/24,r=(.52-.322*t+.143*t**8)*l;
      espinho(cadeia[Math.round(j/4)],placa,x,1+t*altura,z-r*.89,0,.22,-.26,.114*l);
      for(const d of [-1,1])espinho(cadeia[Math.round(j/4)],j%2?placa:verde,x+r*d*.88,1+t*altura,z,.17*d,.19,-.13,.094*l);
    }
    function parte(b,t,dx,dy,dz,w,h,d,g=ovo){peca(b,g,t,x+dx*l,Y+dy*l,z+dz*l,w*l,h*l,d*l);}
    // Crânio e mandíbula em cortes transversais. Quinas e sobrancelhas
    // projetadas mantêm o olhar legível mesmo com a câmera de frente.
    function perfil(b,secoes){
      const inicio=pos.length/3;
      for(let i=0;i<secoes.length;i++){
        const [dz,larg,cy,h,tinta]=secoes[i];
        for(let k=0;k<10;k++){
          const ang=k*Math.PI/5,hz=Math.cos(ang),u=inicio+i*10+k,w=inicio+i*10+(k+1)%10;
          vert(b,x+Math.sin(ang)*larg*l,Y+(cy+h*hz)*l,z+dz*l,tinta,hz<0?.48:1);
          if(i)ind.push(u-10,u,w-10,w-10,u,w);
        }
      }
    }
    // Crânio alongado, focinho achatado e mandíbula articulada.
    perfil(cab,[[-.59,.05,.26,.03,placa],[-.36,.41,.21,.38,verde],[-.03,.51,.19,.39,placa],[.29,.455,.15,.26,verde],[.51,.37,.096,.158,claro],[.78,.29,.063,.145,verde],[1.01,.26,.077,.137,placa],[1.13,.18,.047,.105,verde],[1.17,.024,.023,.056,placa]]);
    perfil(queixo,[[-.27,.15,-.13,.08,placa],[.14,.387,-.187,.127,verde],[.55,.289,-.198,.091,placa],[.91,.246,-.176,.086,verde],[1.11,.164,-.148,.062,placa],[1.14,.03,-.113,.024,placa]]);
    parte(queixo,0x350913,0,-.106,.55,.266,.049,.522);
    parte(cab,0x240c12,0,-.059,.51,.294,.041,.53);
    for(const d of [-1,1]){
      // Olhos fundos e narinas, com uma crista inclinada sobre a órbita.
      parte(cab,0x030407,.337*d,.154,.419,.108,.063,.108);
      parte(cab,0xff4202,.35*d,.162,.49,.107,.061,.084);
      parte(cab,0xffe650,.35*d,.16,.56,.067,.033,.025);
      parte(cab,0x030407,.35*d,.16,.588,.011,.032,.007);
      parte(cab,0x020305,.17*d,.165,1.023,.037,.024,.078);
      espinho(cab,claro,x+.231*d*l,Y+.213*l,z+.544*l,.34*d*l,.144*l,-.415*l,.118*l);
      espinho(cab,placa,x+.343*d*l,Y-.018*l,z+.36*l,.225*d*l,-.176*l,-.503*l,.149*l);
      // Barbatana com membrana pregueada e nervuras de bronze.
      const m=pos.length/3;
      for(let k=0;k<=10;k++){
        const u=k/10, a=.36-.58*u, ponta=k%2?.72:1;
        const ext=(.26+.24*Math.sin(Math.PI*u))*ponta;
        vert(cab,x+d*.29*l,Y+a*l,z-.01*l,placa);
        vert(cab,x+d*(.33+ext)*l,Y+(a+.46-.91*u)*l,z-(.38+.41*ponta)*l,k%2?verde:claro);
        if(k){const n=m+2*k;ind.push(n-2,n-1,n,n,n-1,n+1);}
      }
      for(let k=0;k<=4;k+=2){
        const u=k/4;
        espinho(cab,k?placa:ouro,x+d*.295*l,Y+(.36-.58*u)*l,z,
          d*(.31+.24*Math.sin(Math.PI*u))*l,(.46-.91*u)*l,-.85*l,.083*l);
      }
      // Chifres recurvados da cabeça central.
      if(!i){
        espinho(cab,ouro,x+d*.28*l,Y+.37*l,z-.14*l,d*.29*l,.54*l,-.37*l,.16*l);
        espinho(cab,osso,x+d*.51*l,Y+.79*l,z-.43*l,d*.09*l,.36*l,-.34*l,.064*l);
      }
      // Dentes com comprimentos desiguais e presas principais recurvadas.
      for(let k=0;k<9;k++){
        const u=k/8,larg=(.326-.137*u)*l;
        const dx=x+d*larg,dz=z+(.291+.766*u)*l;
        espinho(cab,osso,dx,Y-.025*l,dz,-.026*d*l,-(.107+.059*Math.sin(k*7.7)**2)*l,-.055*l,.034*l);
        if(k%2)espinho(queixo,osso,dx,Y-.154*l,dz+.037*l,-.028*d*l,.131*l,-.022*l,.036*l);
        if(k===6){
          espinho(cab,osso,dx,Y-.01*l,dz,-.018*d*l,-.274*l,.024*l,.069*l);
          espinho(cab,osso,dx-.013*d*l,Y-.204*l,dz+.016*l,-.024*d*l,-.13*l,-.061*l,.029*l);
        }
      }
    }
    for(let k=0;k<5;k++)espinho(cab,verde,x,Y+(.451-.056*k)*l,z+(.12*k-.18)*l,0,(.33-.052*k)*l,-.45*l,(.134-.017*k)*l);
  }
  const g=new T.BufferGeometry();
  for(const [key,arr,size] of [['position',pos,3],['color',cor,3],['skinWeight',pesos,4]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setIndex(ind);g.computeVertexNormals();
  const mat=new T.MeshPhongMaterial({skinning:true,vertexColors:true,specular:0x081c20,shininess:38,side:T.DoubleSide});
  // Escamas em espaço de repouso acompanham cada osso sem deslizar.
  mat.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vPele;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPele=position;');
    sh.fragmentShader='varying vec3 vPele;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vec2(vPele.x+vPele.z*.67,vPele.y+vPele.z*.27)*vec2(5.,9.);
      p.x+=.5*mod(floor(p.y),2.);
      vec2 f=fract(p)-.5;
      float k=length(vec2(f.x,f.y+.42*f.x*f.x));
      float crista=smoothstep(.27,.44,k)*(1.-smoothstep(.44,.54,k));
      float tom=fract(sin(dot(floor(p),vec2(12.41,43.57)))*2523.);
      float detalhe=1.-smoothstep(.15,.86,1./gl_FragCoord.w*.023);
      diffuseColor.rgb*=.72*mix(1.,(.78+tom*.28+crista*.28-.35*smoothstep(.44,.52,k)),detalhe);
    `);
    sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`
      float rim=1.-abs(dot(normalize(vViewPosition),normal));
      float iris=smoothstep(.66,.77,vColor.r)*(1.-smoothstep(.1,.22,vColor.b));
      gl_FragColor.rgb+=vec3(.016,.136,.128)*rim*rim+iris*vec3(1.,.31,.015);
      #include <tonemapping_fragment>`);
  };
  const m=new T.SkinnedMesh(g,mat);m.add(raiz);m.bind(new T.Skeleton(ossos));m.frustumCulled=false;m.castShadow=true;
  grupo.add(m);grupo.rotation.order='YXZ';J.cena.add(grupo);e.sp.visible=false;
  return {grp:grupo,m1:m,cabecas,cauda,chicote,alt:6.25,giro:null,acao:new T.Vector3(),preparo:0,bote:0};
}
function a3HidraPose(J,e,M,dt,prepara,bote,recuo){
  const t=J.tempo,g=e.golpe,ss=THREE.MathUtils.smoothstep;
  const ativo=e.vivo && e.estado==='atq' && !(e.stun>0);
  const fim=ativo?1-ss(e.t,.04,.39):0;
  const contato=ativo?fim:prepara?ss(e.t,g.prep-.23,g.prep):0;
  const arma=ss(prepara,0,.68)*(1-contato);
  const balanco=g?.cauda?contato:0;
  M.cauda.rotation.y=.08*Math.sin(t*1.7)+(g?.cauda ? .47*arma : 0)-.71*balanco;
  M.chicote.rotation.y=.25*Math.sin(t*2-.8)-.23*balanco;
  M.chicote.rotation.x=.14*Math.cos(t*2)+.31*balanco;
  for(const h of M.cabecas){
    const f=h.i/3,fase=t*(1.02+.07*Math.abs(h.i))+h.i*1.37;
    const morde=g?.mordida && (!h.i || (g.mordida==='trio' && Math.sign(f)===e.coroa && Math.abs(h.i)<=2));
    const a=arma*(morde||g?.veneno?1:.12),b=morde?contato:0;
    const atraso=.09*(h.i+3);
    const queda=e.vivo?0:ss(e.t,atraso,atraso+.82);
    const choque=h.choque||0;
    h.choque=choque*Math.exp(-dt*10);
    h.disparo=(h.disparo ?? -1)-dt;
    const cospe=e.vivo?Math.max(0,1-Math.abs(h.disparo)*5):0;
    for(let j=0;j<=6;j++){
      const onda=Math.sin(fase-j*.58);
      const curva=.03+.052*onda-.088*a-.055*choque+(j<2?-.32:j<4?.29:.12);
      const dobra=j<2?.56:j<4?.29:-.047;
      const abre=-f*(j<2?.72:j<4?-.37:-.18)+.057*Math.cos(fase-j*.82);
      h.cadeia[j].rotation.set(
        j===6?.16+.065*onda-.36*b-.28*choque-.29*cospe:
          curva+(dobra-curva)*b+queda*(j<3?.48:.024),
        j===6?-f*.48+Math.sin(fase)*.111+.21*choque:0,
        j===6?f*.31:abre*(1-.55*b)+.09*choque*(f<0?-1:1)+.1*queda*f);
    }
    h.queixo.rotation.x=((f===0?.38:.21)+.11*Math.sin(fase*1.4)+a*.64+.54*cospe+.28*choque+(e.ruge>0?.46:0))*(1-.89*b)*(1-.75*queda);
  }
}

/* Passagens entre os pátios. A bênção da esquerda cura, a da direita
   acelera o especial. No centro, dá para passar sem recolher nenhuma. */
function a3Caminho(J,T){
  J.marcos=[];
  J.cena.fog.color.lerp(new T.Color(J.nevoa),.68);
  const guardiao=a3Guardiao(a3Dominio(J.nivel)?.fim||J.nivel);
  if(J.nivel>1){
    J.cena.fog.color.lerp(new T.Color(guardiao.cor),.22);
    J.sol.color.lerp(new T.Color(guardiao.cor),.23);
  }
  if(A3_AURORA[J.nivel-1])J.cena.fog.color.lerp(new T.Color(0x3d263b),.63);
  const modelos=[new T.OctahedronGeometry(.31),new T.TorusGeometry(.47,.025,6,32)];
  const lados=[{x:1.5,cor:0x4bffc0},{x:-1.5,cor:0xffb63d}];
  for(const lado of lados){
    const material=new T.MeshBasicMaterial({color:lado.cor});
    for(const i of [1,3,5,7].filter(i=>J.arenas[i])){   /* v0.60: com o percurso menor há menos arenas */
      const s=J.arenas[i],z=s.z0-3.25,y=a3dChao(J,z)+1.07;
      const grupo=new T.Group(),gema=new T.Mesh(modelos[0],material),aro=new T.Mesh(modelos[1],material);
      gema.scale.set(.63,1.28,.7);grupo.add(gema,aro);grupo.position.set(lado.x,y,z);
      J.cena.add(grupo);J.marcos.push({s,grupo,gema,y,z,...lado});
    }
  }
}
function a3CaminhoPasso(J){
  if(!J.marcos)return;
  for(const s of J.seg)if(s.lote){
    const ver=s.z1>J.h.z-21 && s.z0<J.h.z+95;
    s.lote.visible=s.piso.visible=ver;
    if(s.outra)s.outra.lote.visible=s.outra.piso.visible=ver;
  }
  const h=J.h;
  for(const m of J.marcos){
    const dz=m.z-h.z;
    m.grupo.visible=!m.s.bencao && dz<25 && dz>-2;
    if(!m.grupo.visible)continue;
    m.grupo.position.y=m.y+.13*Math.sin(J.tempo*2.6);
    m.gema.rotation.y=J.tempo*2;
    if(!J.arenaFechada && dz<4.7 && dz>1 && !m.s.instrucao){
      a3dAviso('<small>Escolha uma bênção</small>Verde · vida　 Dourado · energia',1350,'hab');m.s.instrucao=true;
    }
    if(Math.abs(dz)>.82||J.arenaFechada)continue;
    const cura=m.x>0;
    if(J.auto && Math.abs(h.x)<.68){
      if(cura!==a3dHerois(J).some(a=>a.hp<a.max*.78))continue;
    }else if(Math.abs(h.x-m.x)>1.02)continue;
    m.s.bencao=true;
    for(const a of a3dHerois(J)){
      if(cura)a3dCurar(J,a,.14);
      else a.energia=Math.min(100,a.energia+23);
    }
    a3dOnda(J,h.x,h.z,m.cor,3.5,.58);a3dAviso(cura?'Vida do grupo +14%':'Energia do grupo +23',1100,'ok ganho');
  }
}

// Cada via une dois patamares no mesmo nível. A curva começa e termina
// com tangente paralela à escada para não empurrar o grupo contra o portão.
function a3Eixo(s,z){
  if(!s.curva)return 0;
  const u=Math.PI*Math.max(0,Math.min(1,(z-s.z0)/s.comp));
  return s.curva*Math.sin(u)**2*(s.dupla?Math.sin(2*u):1);
}
// Largura contínua da praça. Piso, cenário e limites usam a mesma curva.
function a3Largura(s,z){
  if(!s.praca)return s.meia;
  const t=Math.max(0,Math.min(1,(z-s.z0)/s.comp));
  return s.meia+4.15*Math.pow(Math.sin(t*Math.PI),2);
}
function a3ConstruirVia(J,s,T){
  if(J.mundo)return a3MundoVia(J,s,T);   /* v1.50: mundo-obra3d.js */
  const solar=!!A3_AURORA[J.nivel-1];
  const geo=new T.PlaneGeometry(s.meia*2,s.comp,4,s.comp);
  geo.rotateX(-Math.PI/2);
  const a=geo.attributes.position;
  for(let i=0;i<a.count;i++){
    const z=s.z0+s.comp/2+a.getZ(i),x=a.getX(i)/s.meia*a3Largura(s,z);
    a.setX(i,x+a3Eixo(s,z));
    if(solar)geo.attributes.uv.setXY(i,.5+x/(2*a3Largura(s,z)),(z-s.z0)/8);
    else geo.attributes.uv.setX(i,.5+x/(s.meia*2));
  }
  geo.computeBoundingSphere();
  const piso=new T.Mesh(geo,solar?a3SolEstrada(J,T):J.marm([3,s.comp/4]));
  piso.position.set(0,s.y,s.z0+s.comp/2);s.piso=piso;piso.receiveShadow=true;J.cena.add(piso);
  // Todos os blocos, frisos, obeliscos e parapeitos compartilham um lote.
  const blocos=[],m=new T.Matrix4(),rot=new T.Quaternion(),up=new T.Vector3(0,1,0);
  function bloco(x,y,z,w,h,d,ang,cor){
    blocos.push([m.compose(new T.Vector3(x,s.y+y,z),rot.setFromAxisAngle(up,ang),new T.Vector3(w,h,d)).clone(),cor]);
  }
  const rocha=solar?0x524453:0x877b72,bronze=s.bif?((s.curva>0)!==s.inverte?0x58dfbc:0xffbc49):J.metal,pedra=solar?0x857175:0xc2b899;
  for(let i=0;i<s.comp;i++){
    const z=s.z0+i+.5,x=a3Eixo(s,z),meia=a3Largura(s,z);
    if(s.bif&&s.curva<0&&Math.abs(x)<.05)continue;
    bloco(x,-.45,z,meia*2,.84,1.08,0,rocha);
    if(s.arcos&&i%16===8){
      const altura=8+(i%3);
      bloco(x,altura,z,2*meia+3.2,1.18,1.5,0,pedra);
      bloco(x,altura+.64,z,2*meia+3.6,.2,1.8,0,bronze);
      for(const d of [-1,1]){
        bloco(x+d*(meia+.7),altura/2,z,1.35,altura,1.42,0,rocha);
        for(let j=0;j<6;j++){
          const a=(j+.5)*Math.PI/12;
          const raio=meia+.34;
          const mt=new T.Matrix4().makeRotationZ(-d*a).scale(new T.Vector3(1.46,raio*.27,1.3));
          mt.setPosition(x+d*raio*Math.cos(a),s.y+altura-raio+raio*Math.sin(a),z);
          blocos.push([mt,j===5?bronze:pedra]);
        }
      }
    }
    for(const lado of [-1,1]){
      const X=x+lado*(meia-.1);
      const dx=a3Eixo(s,z+.5)-a3Eixo(s,z-.5)+lado*(a3Largura(s,z+.5)-a3Largura(s,z-.5));
      const ang=Math.atan(dx),l=Math.hypot(dx,1);
      if(s.bif&&lado*x<0&&Math.abs(x)<meia+.3)continue;
      // Muro escalonado de um lado da garganta. As brechas revelam a paisagem.
      if(s.muralha && i<s.comp-3 && (lado===(J.nivel%2?1:-1)||i<5)){
        const altura=3+((i>>2)+J.nivel)%3;
        for(let j=0;j<altura;j++)bloco(X+lado*.55,.54+j*.97,z,.94,.954,l+.12,ang,solar?(j%2?0x605464:0x544355):j%2?0x82766a:0x978b79);
        bloco(X+lado*.55,altura*.97+.1,z,1.2,.22,l+.16,ang,pedra);
      }
      if(s.praca&&i%4===1){
        const altura=3.6+(s.final?2:0);
        const cx=X+lado*1.1;
        bloco(cx,-1,z,2.4,2.4,2.3,ang,rocha);
        bloco(cx,altura/2,z,.94,altura,.94,ang,pedra);
        for(const y of [.35,altura-.24,altura])bloco(cx,y,z,1.34,.23,1.34,ang,y===altura?bronze:pedra);
        if(s.final){
          bloco(cx,altura-1.74,z-.55,.78,2.85,.07,0,solar?0x8d1d27:J.nivel%2?0x882339:0x11605e);
          bloco(cx,altura-2.96,z-.60,.78,.08,.06,0,bronze);
        }
      }
      bloco(X,.15,z,.32,.32,l+.14,ang,pedra);
      bloco(X,.077,z,.38,.092,l+.12,ang,rocha);
      bloco(X,.33,z,.36,.055,l+.12,ang,bronze);
      bloco(x+lado*(meia-.48),.009,z,.09,.014,l+.03,ang,bronze);
      if(i%4===1){
        const h=s.praca?.78:s.curva?1.05:3.2;
        bloco(X,h/2,z,.52,h,.5,ang,rocha);
        bloco(X,.48,z,.67,.23,.64,ang,pedra);
        bloco(X,h-.19,z,.58,.08,.54,ang,bronze);
        bloco(X,h,z,.66,.15,.62,ang,bronze);
        bloco(X,h+.17,z,.46,.18,.46,ang,pedra);
        // Mísulas sob a cornija e pilares até o vale, inclusive na ponte oposta.
        bloco(X,-.74,z,.83,1.39,.85,ang,rocha);
        if(i%12===5){
          const centro=X-lado*.6;
          bloco(centro,-18.5,z,1.56,35.5,1.87,ang,0x645858);
          bloco(centro,-1.12,z,2.28,1.12,2.55,ang,pedra);
          bloco(centro,-1.72,z,2.01,.19,2.16,ang,bronze);
          bloco(centro,-2.14,z,1.82,.71,2.05,ang,rocha);
        }
      }
    }
  }
  if(!J.pedraVia&&J.pedraHD){
    const t=J.pedraVia=new T.Texture(J.pedraHD.cor);t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;
  }
  const lote=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({map:J.pedraVia||piso.material.map}),blocos.length);
  a3Passagem(J,lote.material);
  blocos.forEach(([m,c],i)=>{lote.setMatrixAt(i,m);lote.setColorAt(i,new T.Color(c).convertSRGBToLinear());});
  lote.frustumCulled=false;J.cena.add(lote);s.lote=lote;
  if(solar)a3SolArquitetura(J,T,s);
  if(s.bif&&s.curva>0){
    const outra={...s,curva:-s.curva};s.outra=outra;
    a3ConstruirVia(J,outra,T);
    outra.piso.position.y-=.004;
  }
}

// Traçado em planta da subida ativa. Desenha uma vez, move apenas o marcador.
function a3MapaVia(J){
  const y=z=>Math.round(150-z*142/J.fimZ);
  if(!J.guia){
    const pontos=[];
    for(const s of J.seg){
      for(let z=s.z0;z<s.z1;z+=1)pontos.push((26-.89*a3Eixo(s,z)).toFixed(1)+','+y(z));
    }
    const guia=document.createElement('div');guia.className='a3-guia';
    guia.setAttribute('aria-hidden','true');
    guia.innerHTML=`<svg viewBox="0 0 52 160"><polyline points="${pontos.join(' ')}" stroke="#dbae6f" fill="none" stroke-width="2.5"/>
      ${J.seg.filter(s=>s.bif).map(s=>`<polyline stroke="#c9a27a" fill="none" stroke-width="2.2" points="${Array.from({length:25},(_,i)=>{const z=s.z0+s.comp*i/24;return (26+.89*a3Eixo(s,z)).toFixed(1)+','+y(z)}).join(' ')}"/>`).join('')}
      ${J.arenas.map(s=>`<circle cx="26" cy="${y((s.z0+s.z1)/2)}" r="${s.onda.chefe?5:2.9}" fill="${s.onda.chefe?'#b33638':'#251723'}" stroke="#efcb88"/>`).join('')}
      <path fill="#e0506a" stroke="#3d0f18" d="M0 -6L5 5L0 3L-5 5Z"/></svg>`;
    J.ov.appendChild(guia);J.guia={el:guia,p:guia.querySelector('path'),ultimo:-1};
  }
  const g=J.guia;
  if(g.ultimo===Math.floor(J.tempo*15))return;
  g.ultimo=Math.floor(J.tempo*15);g.el.hidden=!!(J.arenaFechada||J.acabou||J.travessia);
  if(!g.el.hidden)g.p.setAttribute('transform',`translate(${Math.max(5,Math.min(47,26-J.h.x*.89))} ${y(J.h.z)})`);
}
