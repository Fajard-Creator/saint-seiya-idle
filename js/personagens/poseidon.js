/* Poseidon · escamas, madrepérola, coroa de coral e manto de maré.
   Uma malha indexada, um material, uma chamada de desenho. Eixos do rig dos heróis. */
function criarPoseidon(T){
  const pos=[],cores=[],indices=[],ids=[],pesos=[],ossos=[],osso={},tau=Math.PI*2;
  function junta(n,pai,x,y,z){
    osso[n]=ossos.length; ossos.push({n,pai:pai?osso[pai]:-1,p:[x,y,z]});
  }
  junta('raiz',null,0,1.04,0); junta('coluna','raiz',0,1.22,0);
  junta('peito','coluna',0,1.47,0); junta('pescoco','peito',0,1.81,0);
  junta('cabeca','pescoco',0,1.91,0);
  for(const d of [-1,1]){
    const l=d<0?'D':'E';
    junta('ombro'+l,'peito',d*.17,1.76,0); junta('braco'+l,'ombro'+l,d*.339,1.727,0);
    junta('antebraco'+l,'braco'+l,d*.429,1.405,.005);
    junta('mao'+l,'antebraco'+l,d*.503,1.113,.12);
    junta('coxa'+l,'raiz',d*.151,1.075,0); junta('canela'+l,'coxa'+l,d*.17,.6,.045);
    junta('pe'+l,'canela'+l,d*.185,.133,0);
    for(let j=1;j<=3;j++) junta('capa'+l+j,j===1?'peito':'capa'+l+(j-1),.18*d,1.765-(j-1)*.46,-.18-.09*j);
  }
  for(let j=1;j<=3;j++) junta('cabelo'+j,j===1?'cabeca':'cabelo'+(j-1),0,2.13-.16*(j-1),-.11*j);
  junta('saia1','raiz',0,1.12,.164); junta('saia2','saia1',0,.84,.2);
  junta('arma','maoD',-.52,1.064,.152);
  const aco=0x6290a5,mar=0x0b415a,perola=0xbdd5d6,ouro=0xe7b16a,pele=0xbc7856,azul=0x132d41,agua=0x28bac9;
  const paleta=new Map();
  function v(x,y,z,c,b,s=1){
    if(!paleta.has(c)) paleta.set(c,new T.Color(c).convertSRGBToLinear());
    const col=paleta.get(c), k=pos.length/3;
    pos.push(x,y,z); cores.push(col.r*s,col.g*s,col.b*s);
    if(typeof b==='string'){ids.push(osso[b],0,0,0);pesos.push(255,0,0,0);}
    else {
      const w=Math.round(255*b[2]);
      ids.push(osso[b[0]],osso[b[1]],0,0);pesos.push(255-w,w,0,0);
    }
    return k;
  }
  function unir(a,b,c,d){indices.push(a,b,c,b,d,c);}
  /* Anéis elípticos orientados de baixo para cima, com variação do metal nas arestas. */
  function perfil(b,c,rows,n=12){
    const base=pos.length/3;
    rows.forEach(([y,x,z,w,h=w,tom=1,mat=c],j)=>{
      for(let i=0;i<n;i++){
        const a=i*tau/n, k=v(x+w*Math.sin(a),y,z+h*Math.cos(a),mat,b,tom*(.86+.14*Math.cos(3*a)));
        if(j){const q=base+j*n+(i+1)%n;unir(k-n,q-n,k,q);}
      }
    });
  }
  function ovo(b,c,x,y,z,w,h,r,n=12){
    perfil(b,c,Array.from({length:8},(_,i)=>{
      const a=(i/7-.5)*Math.PI;
      return [y+Math.sin(a)*h,x,z,w*Math.cos(a),r*Math.cos(a),.64+.07*i];
    }),n);
  }
  function aro(b,c,x,y,z,w,r,h=.015){
    perfil(b,c,[[y-h,x,z,w*.93,r*.93,.45],[y,x,z,w,r,1.28],[y+h,x,z,w*.94,r*.94,.8]],16);
  }
  /* Tronco e escamas sobrepostas, com nervura central e borda clara. */
  perfil('coluna',mar,[[1,0,0,.235,.15],[1.28,0,0,.205,.15],[1.52,0,0,.278,.189],[1.63,0,0,.25,.15]]);
  perfil('peito',mar,[[1.41,0,0,.237,.17],[1.64,0,0,.318,.196],[1.76,0,0,.305,.16],[1.84,0,0,.109,.11]],20);
  for(let j=0;j<9;j++){
    const y=1.245+j*.06,w=.22+.099*Math.sin((y-1.27)*3.96),r=.16+.042*Math.sin((y-1.27)*4.32);
    for(let i=0;i<18;i++){
      const a=tau*(i+(j%2)*.5)/18, b=j<4?'coluna':'peito';
      const vert=(da,dy,f,col,s)=>v(w*f*Math.sin(a+da),y+dy,r*f*Math.cos(a+da),col,b,s);
      const l=vert(-.174,0,1,0x10526a,.8),m=vert(0,-.078,1.024,aco,1),d=vert(.174,0,1,0x10526a,.8);
      const t=vert(0,.05,.985,azul,.6),cx=vert(0,-.017,1.125,0x25a9ad,1.1);
      indices.push(l,m,cx,m,d,cx,cx,d,t,cx,t,l);
    }
  }
  for(let i=0;i<3;i++)aro('raiz',i===1?mar:ouro,0,1.115+.048*i,0,.245,.18,.032);
  for(const y of [1.45,1.74,1.8])aro('peito',aco,0,y,0,y>1.78 ? .225 : .301,y>1.78 ? .145 : .2,.024);
  ovo('pescoco',pele,0,1.867,0,.107,.149,.098);
  for(let j=0;j<6;j++){
    const y=1.13-.088*j, b=j<3?'saia1':'saia2';
    perfil(b,0x128387,[[y-.14,0,.21,.025,.02,1.1,aco],[y-.045,0,.205,.158-j*.013,.043],[y,0,.19,.147-j*.011,.05,.5]],10);
  }
  for(const d of [-1,1]){
    const l=d<0?'D':'E', u='braco'+l,a='antebraco'+l,mao='mao'+l, perna='coxa'+l,can='canela'+l;
    ovo(perna,azul,.148*d,.851,0,.135,.322,.14);
    ovo(can,mar,.17*d,.565,.045,.12,.13,.133);
    perfil(can,mar,[[.102,.185*d,0,.084,.091],[.33,.18*d,0,.11,.107],[.455,.17*d,.02,.133,.135],[.583,.17*d,.04,.11,.102]]);
    for(let i=0;i<3;i++){
      const y=.19+i*.113,w=.103+i*.016;
      aro(can,aco,.177*d,y,0,w,w,.026);
      perfil(can,aco,[[y-.12,.18*d,.095,.002],[y,.18*d,w,.054,.027],[y+.073,.18*d,w,.01,.02]]);
    }
    ovo(can,aco,.17*d,.586,.149,.104,.139,.059);
    ovo(can,mar,.17*d,.586,.186,.078,.104,.03);
    ovo('pe'+l,mar,.185*d,.092,.06,.102,.097,.2);
    aro('pe'+l,ouro,.185*d,.041,.065,.11,.203);
    ovo('pe'+l,aco,.185*d,.08,.19,.095,.068,.104);
    for(let j=0;j<4;j++){
      const y=.72+.13*j,x=(.347-j*.04)*d;
      perfil(perna,j%2?0x427b95:aco,[[y-.12,x+d*.08,-.08,.006],[y-.04,x,0,.099,.176,.9,ouro],[y,x,0,.102,.179],[y+.142,x-.064*d,0,.069,.125,.55]]);
    }
    ovo(u,pele,.39*d,1.558,0,.109,.23,.113);
    for(let j=0;j<3;j++){
      const y=1.581+j*.087,x=(.422-.038*j)*d;
      perfil(u,j===2?aco:mar,[[y-.024,x,0,.178,.186,.75,ouro],[y,x,0,.191,.198,1.12,perola],[y+.086,x-d*.035,0,.144,.149],[y+.122,x-d*.05,0,.032,.025]]);
    }
    for(let j=0;j<5;j++){
      const x=(.32+j*.043)*d, z=(j-2)*.068;
      perfil(u,aco,[[1.786,x,z,.073],[1.86,x+d*.01,z,.042,.047,1.3],[1.96-.025*Math.abs(j-2),x+.083*d,z-.046,.002,.002,1.8,perola]],7);
    }
    ovo(a,pele,.437*d,1.388,.024,.099,.125,.098);
    perfil(a,mar,[[1.097,.505*d,.124,.068],[1.29,.45*d,.057,.104],[1.39,.438*d,.021,.097],[1.455,.463*d,-.055,.019]]);
    for(let j=0;j<4;j++)aro(a,j===0?ouro:aco,(.501-.018*j)*d,1.12+.078*j,.12-.03*j,.08+j*.01,.086+j*.01,.022);
    ovo(mao,pele,.52*d,1.059,.14,.072,.093,.076);
    for(let j=0;j<4;j++)ovo(mao,pele,.52*d,1.012+j*.032,.189,.061,.019,.04,7);
  }
  /* Visor, maçãs do rosto e barba. */
  const h='cabeca';
  ovo(h,azul,0,2.063,-.036,.165,.185,.161,20);
  perfil(h,pele,[[1.884,0,.052,.064,.062],[1.934,0,.057,.102,.103],[2.035,0,.036,.131,.126],[2.14,0,.025,.135,.128],[2.197,0,.018,.064,.079]],18);
  perfil(h,pele,[[1.981,0,.16,.013,.017,.61],[1.995,0,.174,.023,.025,.94],[2.016,0,.162,.016,.024,1.13],[2.059,0,.15,.011,.014]]);
  ovo(h,0x6e3731,0,1.951,.166,.04,.006,.013);
  // Barba em camadas, mechas prateadas e maçãs do rosto mais angulosas.
  for(let j=-7;j<=7;j++){
    const f=j/7,x=.084*f,z=.162-.046*f*f;
    perfil(h,j%3?0x103149:0x365468,[[1.799+.087*Math.abs(f)+.011*Math.sin(j*4),x*.75,z+.035,.001],
      [1.899,x,z+.012,.014,.013],[1.94+.053*f*f,x,z,.016,.015]],6);
  }
  ovo(h,azul,0,1.921,.1,.097,.072,.069);
  for(const d of [-1,1]){
    ovo(h,pele,d*.071,1.993,.132,.046,.022,.019);
    ovo(h,pele,d*.129,2.008,.011,.021,.047,.026);
    perfil(h,azul,[[2.029,.036*d,.163,.021,.008],[2.041,.059*d,.156,.041,.013],[2.053,.101*d,.132,.01,.004]],8);
    ovo(h,0x061928,.054*d,2.021,.154,.028,.011,.01);
    ovo(h,ouro,.134*d,1.966,.026,.009,.022,.009);
    for(let i=0;i<4;i++){
      const x=(.109+i*.012)*d,z=.114-.043*i;
      perfil(h,i%2?azul:0x21516c,[[1.826+i*.029,x*1.48,z-.116,.001],[1.962,x*1.2,z,.024],[2.075,x,z,.021],[2.123,x*.67,z,.009]],7);
    }
    ovo(h,agua,d*.056,2.02,.16,.018,.005,.007);
    ovo(h,azul,d*.09,1.958,.103,.026,.066,.03);
    ovo(h,azul,d*.037,1.959,.151,.044,.012,.021);
  }
  aro(h,ouro,0,2.115,0,.17,.178,.008);
  aro(h,aco,0,2.137,0,.167,.178,.021);
  for(let i=0;i<13;i++){
    const a=i*tau/13,x=Math.sin(a),z=Math.cos(a);
    perfil(h,aco,[[2.112,.15*x,.16*z,.026],[2.164,.161*x,.174*z,.039,.039,1.4,perola],[2.223+.056*Math.cos(a*5),.19*x,.201*z,.001]],6);
  }
  ovo(h,agua,0,2.144,.184,.027,.049,.02);
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const x=(.345+i*.036)*d;
      perfil('peito',i%2?aco:ouro,[[1.668,x,.043,.044,.089],[1.754,x,.026,.061,.125],[1.836+.046*i,x+d*.052,-.047,.011,.026],[1.87+.048*i,x+d*.064,-.083,.001]],9);
    }
    ovo('peito',ouro,.235*d,1.727,-.15,.066,.066,.051);
    ovo('peito',agua,.235*d,1.727,-.186,.043,.043,.029);
  }
  // Mechas: pesos interpolados na cadeia da nuca, com pontas livres.
  for(let i=-10;i<=10;i++){
    const f=i/10;
    for(let j=0;j<=12;j++){
      const t=j/12,q=t*2,l=Math.min(1,Math.floor(q)),r=(.045+.012*Math.sin(i*13))*(1-t**3);
      const b=['cabelo'+(l+1),'cabelo'+(l+2),q-l];
      const x=f*(.134+t*.099)+.024*Math.sin(t*8+i*.27),z=-.11-.35*t+.141*f*f+.036*Math.cos(i*2.6+t*6);
      const y=2.153-t*(.634-.18*Math.abs(f)+.068*Math.sin(i*13));
      for(let k=0;k<7;k++){
        const a=tau*k/7, ix=v(x+r*Math.sin(a),y,z+r*Math.cos(a),k===3?(i%3?0x0f5f75:0x578991):0x071b30,b,.66+t);
        if(j){const next=k===6?ix-6:ix+1;unir(ix,next,ix-7,next-7);}
      }
    }
  }
  // Manto plissado. Mescla os dois lados na costura para não rasgar nas curvas.
  const inicioCapa=pos.length/3;
  for(let j=0;j<=28;j++)for(let i=0;i<=48;i++){
    const f=(i-24)/24,t=j/28,q=t*2,l=Math.min(1,Math.floor(q)),lado=f<0?'D':'E';
    const onda=Math.cos(5*Math.PI*f+t*1.2),onda2=Math.cos(9*Math.PI*f-t);
    const w=.327+.288*t, y=1.765-1.52*t+.15*t*f*f+.055*t**5*onda2;
    const b=['capa'+lado+(1+l),'capa'+lado+(2+l),q-l];
    const col=(i===1||i===47||j===26)?ouro:(j>=27||i===0||i===48)?perola:0xffffff;
    const k=v(f*w,y,-.213-.243*t+f*f*.093+.04*onda+.021*onda2,col,b,.81+.4*t-.39*onda-.14*onda2);
    const mix=Math.min(1,Math.abs(f)*3)*Math.sign(f)*.5+.5, a=1-q+l;
    ids.splice(-4,4,osso['capaD'+(l+1)],osso['capaD'+(l+2)],osso['capaE'+(l+1)],osso['capaE'+(l+2)]);
    const m=Math.round(mix*255),me=Math.round(m*a),md=Math.round((255-m)*a);
    pesos.splice(-4,4,md,255-m-md,me,m-me);
    if(j&&i)unir(k-50,k-49,k-1,k);
  }
  /* Tridente de maré. A articulação independente conserva o encaixe na mão. */
  const x=-.52,z=.152;
  perfil('arma',aco,[[.07,x,z,.003],[.229,x,z,.046],[.29,x,z,.021],[1.92,x,z,.023],[2.04,x,z,.068],[2.15,x,z,.026]]);
  for(let i=0;i<12;i++)aro('arma',ouro,x,.34+i*.145,z,.029,.029,.018);
  for(const d of [-1,0,1]){
    const u=x+d*.157;
    perfil('arma',aco,[[1.95,x,z,.021],[2.065,u,z,.049],[2.132,u,z,.023,.024,1.4,perola],
      [2.31,u,z,.034,.036,1.6,agua],[2.34,u,z,.063,.034,2,agua],[2.57-.098*Math.abs(d),u-.038*d,z,.001,.001,3,agua]],8);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();
  const rig=montarRig(T,g,{ossos,idx:new Uint8Array(ids),pes:new Uint8Array(pesos)});
  // O desenho segue as dobras pelos UVs. O resto da malha amostra a margem branca.
  const tecido=document.createElement('canvas'); tecido.width=tecido.height=1024;
  const c=tecido.getContext('2d');
  c.fillStyle='white'; c.fillRect(0,0,1024,1024); c.translate(256,0);
  const gradienteMar=c.createLinearGradient(0,0,0,1024);
  gradienteMar.addColorStop(0,'#054558');gradienteMar.addColorStop(.58,'#064c66');gradienteMar.addColorStop(1,'#21bcb7');
  c.fillStyle=gradienteMar;c.fillRect(-12,0,536,1024);
  c.strokeStyle=c.fillStyle='#efc479';c.lineWidth=5;
  for(const r of [152,168]){
    c.beginPath();c.ellipse(256,511,r,r*1.12,0,0,tau);c.stroke();
  }
  for(let i=0;i<24;i++){
    c.save(); c.translate(256,511);c.scale(1,1.12);c.rotate(i*tau/24);
    c.fillRect(-3,156,6,7);c.restore();
  }
  c.fill(new Path2D('M256 275 L280 390 L263 369 L263 550 Q323 538 330 449 L311 460 L347 385 L367 465 L352 449 Q347 549 267 577 L267 691 L281 705 L256 769 L231 705 L245 691 L245 577 Q165 549 160 449 L145 465 L165 385 L201 460 L182 449 Q189 538 249 550 L249 369 L232 390Z'));
  for(const d of [1,-1]){
    c.save(); if(d<0){c.translate(512,0);c.scale(-1,1);}
    c.stroke(new Path2D('M28 0 V835 L211 775 L239 805 L205 839 L177 816 L198 802 M44 0 V807 L134 777'));
    for(let j=0;j<8;j++){c.beginPath();c.ellipse(56+j*19,625+j*19,8,26,-.73,0,tau);c.fill();}
    c.restore();
  }
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,886+15*j);
    for(let i=0;i<8;i++)c.bezierCurveTo(64*i+24,840+15*j,64*i+40,932+15*j,64*i+64,886+15*j);
    c.stroke();
  }
  const uv=new Float32Array(pos.length/3*2);uv.fill(.06);
  for(let j=0;j<=28;j++)for(let i=0;i<=48;i++){
    const n=2*(inicioCapa+49*j+i);uv[n]=.25+.5*i/48;uv[n+1]=1-j/28;
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  const map=new T.CanvasTexture(tecido);map.encoding=T.sRGBEncoding;
  const mat=new T.MeshPhongMaterial({map,vertexColors:true,skinning:true,side:T.DoubleSide,shininess:42,specular:0x101924});
  const mesh=new T.SkinnedMesh(g,mat);
  mesh.add(rig.ossos[0]);mesh.bind(rig.esq);mesh.castShadow=true;mesh.frustumCulled=false;
  mesh.userData={rig,heroi:'poseidon',arma:{osso:'arma',lamina:[0,1.5,0]}};
  return mesh;
}

/* Os ângulos da mão compensam o ombro. O tridente aponta para frente na estocada,
   cruza o peito no segundo golpe e volta por cima no último. */
POSE_ARMA.tridente={
  guarda(add,g){
    add('raiz',0,-.29*g);add('coluna',.16*g,.19*g);
    add('bracoD',-.36*g,0,-.21*g);add('antebracoD',-.53*g);add('arma',1.44*g,0,.27*g);
    add('bracoE',-.55*g);add('antebracoE',-.68*g);
    add('coxaE',-.33*g);add('canelaE',.56*g);
  },
  golpe(add,s){
    const k=s.k,prep=PA_S(0,.21,k),estende=PA_S(.18,.41,k),solta=1-PA_S(.61,.96,k);
    const carrega=prep*(1-estende), f=estende*solta;
    const alto=s.combo===2, corte=s.combo===1;
    add('raiz',.1*f,-.48*carrega+(corte ? .84 : .33)*f);
    add('coluna',-.2*carrega+(alto ? .48 : .24)*f,-.28*carrega+.24*f);
    add('bracoD',(alto?-2.38:.29)*carrega-1.27*f,0,corte?-.73*prep*solta:-.1*f);
    add('antebracoD',-.61*carrega-.17*f);
    add('arma',(alto?2.27:.78)*carrega+(alto?2.82:2.68)*f,corte?.42*f:0,corte?.65*f:0);
    add('bracoE',-1.02*carrega+.66*f,0,.48*f);add('antebracoE',-.5*solta);
    add('coxaE',-.43*f);add('canelaE',.78*f);add('coxaD',.29*f);
    add('cabeca',-.2*f,.32*carrega-.39*f);
  },
  hab(add,s){
    const u=PA_S(0,.26,s.t)*(1-PA_S(.42,.85,s.t));
    add('bracoE',-1.31*u);add('antebracoE',-.25*u);add('bracoD',-.56*u,0,-.65*u);
    add('arma',.64*u,0,1.13*u);add('coxaD',-.35*u);add('canelaD',.62*u);
  },
  esp(add,s){
    const a=PA_S(0,.41,s.t)*(1-PA_S(.62,.84,s.t)),b=PA_S(.64,.84,s.t)*(1-PA_S(1.01,1.54,s.t));
    add('bracoD',-2.7*a-.46*b,0,-.19*a);add('arma',2.78*a+.62*b);
    add('bracoE',-.77*a+.49*b,0,1.31*a);add('coluna',-.29*a+.51*b);
    add('coxaE',-.72*b);add('canelaE',1.06*b);add('cabeca',-.35*a);
  }
};
