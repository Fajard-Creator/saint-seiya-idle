/* =========================================================
   ATUAÇÃO DOS TITÃS (v1.50) — quem bate é o membro que faz sentido naquele corpo.
   Regras de combate não mudam: tempos de preparo, áreas, janelas e danos vêm de guardioes.js, cronos.js e titas-cena.js.
   Aqui o preparo (e.golpe.prep) vira antecipação, suspensão e queda; o contato cai no mesmo instante e lugar do dano.
   Medidas em metros da arena (origem no centro do chão, titã olhando para -Z; o lado direito dele é +X).
   ========================================================= */
const t3ss=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);},t3mix=(a,b,k)=>a+(b-a)*k,t3lim=(x,a,b)=>Math.max(a,Math.min(b,x));
/* memória do golpe: preparo (k 0..1), instante do contato e idade depois dele */
function t3Ato(J,e,S){
  const g=e.golpe;let a=S.ato;
  if(g&&(!a||a.g!==g)&&(e.estado==='prep'||e.estado==='atq'))a=S.ato={g,tipo:g.tipo,mao:g.mao??0,x:g.x,z:g.z,r:g.r||0,prep:g.prep||1,varre:g.varre||0,crava:!!g.crava,foice:!!g.foice,ceifa:!!g.ceifa,areia:!!g.areia,fx:g.fx||0,fz:g.fz||-1,k:0,c:null,idade:-1,n:(S.nAto=(S.nAto||0)+1)};
  if(!a)return null;
  if(g===a.g&&e.estado==='prep'){a.k=Math.min(1,e.t/a.prep);a.idade=(a.k-1)*a.prep;a.c=null;}
  else if(g===a.g&&e.estado==='atq'){a.k=1;if(a.c==null)a.toque=true;a.c=J.tempo-e.t;a.idade=e.t;}
  else if(a.c==null){S.ato=null;return null;}   /* interrompido antes do contato */
  else a.idade=J.tempo-a.c;
  if(a.idade>3.2&&!(S.janela&&S.janela.t>0)){S.ato=null;return null;}
  return a;
}
/* curvas comuns: ergue, segura no alto (treme) e desce acelerando; depois do contato, afunda, vibra e solta devagar */
function t3Sinais(S,a){
  const o=S.sinal||(S.sinal={}),k=a?a.k:0,id=a?a.idade:9,J=S.janela,pre=J&&J.t>0?t3ss(J.dur-J.t,-.01,.02)*t3ss(J.t,0,.5):0;
  o.lev=a&&id<0?t3ss(k,0,.52):0;o.seg=a&&id<0?t3ss(k,.45,.75)*(1-t3ss(k,.8,.9)):0;o.bat=a?(id<0?Math.pow(t3lim((k-.78)/.22,0,1),2.6):1):0;
  o.pos=a&&id>=0?id:9;o.preso=pre;o.solta=a&&id>=0?(a.crava?1-pre:t3ss(id,.22,1.15)):1;if(a&&id>=0&&a.crava&&!J)o.solta=t3ss(id,.3,1.1);
  o.firme=a?(id<0?o.bat:1-o.solta):0;o.choque=a&&id>=0?Math.exp(-id*6.5)*Math.cos(id*24):0;o.pancada=a&&id>=0?Math.exp(-id*3.2):0;return o;
}
/* estado comum: vida, fase, dor, quebra, entrada e morte */
function t3Vida(J,e,S,C){
  const v=S.vida||(S.vida={lado:0,tras:0,vl:0,vt:0,fase:1,furia:0,cansa:0,olho:[0,0],pisca:3,rugir:0}),dt=C.dt,R=A3_SOL_REACAO,F=A3_SOL_FIM;
  const morto=!e.vivo;if(e.quebra>0&&e.vivo){if(S.quebrou==null)S.quebrou=J.tempo;}else S.quebrou=null;
  v.quebra=S.quebrou==null?0:t3ss(J.tempo-S.quebrou,0,.45)*t3ss(e.stun,0,.7);v.morto=morto;v.tm=morto?e.t:0;
  if(e.vivo&&v.hp!=null&&e.hp<v.hp&&!(J.tempo-(v.dorT??-9)<.09)){v.dorT=J.tempo;const f=Math.min(1,(v.hp-e.hp)/(e.max*.012));v.vl+=-(e.impX||(Math.random()-.5))*(.25+.9*f);v.vt+=.3+1.1*f;t3Dor(J,e,S,C,f);}
  v.hp=e.hp;
  const n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;for(let i=0;i<n;i++){v.vl+=(-v.lado*46-v.vl*7.5)*h;v.vt+=(-v.tras*40-v.vt*7)*h;v.lado+=v.vl*h;v.tras+=v.vt*h;}
  const vida=e.hp/e.max;v.ferida=t3Mola(v.ferida??0,morto?1:t3lim((1-vida)*1.05-.05,0,1)*.9,1.5,dt);
  /* piscar e rugir */
  v.pisca-=dt;if(v.pisca<-.16)v.pisca=2.2+Math.random()*3.5;v.palp=v.pisca<0?Math.sin(-v.pisca/.16*Math.PI):0;
  const V=J.travessia,ent=V?t3ss(V.t,1.08,1.62)*(1-t3ss(V.t,1.95,2.6)):0;v.entra=V?V.t:J.intro&&J.intro.e===e?J.intro.t+A3_TITA_ENTRADA.semTravessia:9;
  v.ruge=Math.max(ent,t3ss(e.ruge||0,.06,.64));return v;
}
/* onde o golpe do herói bate: no membro preso, no núcleo ou no peito, com espalhamento */
function t3Dor(J,e,S,C,f){
  const p=S.dorP||(S.dorP=new THREE.Vector3()),r=Math.random;p.copy(S.nucleo.position);p.x+=(r()-.5)*2.6;p.y+=(r()-.3)*1.8;p.z+=(r()-.2)*1.2;C.ferir(p,.8+1.6*f);
}
/* olhar: a cabeça persegue quem ataca, devagar; os olhos chegam antes */
function t3Olhar(J,e,S,C,alto,lim=.72){
  const v=S.vida,H=e.alvo&&!e.alvo.caido?e.alvo:J.h,cab=C.ponto(S._cab||(S._cab=new THREE.Vector3()),'cabeca'),dx=H.x-cab.x,dy=1.2-cab.y,dz=(H.z-S.centro)-cab.z;
  const yaw=t3lim(Math.atan2(-dx,-dz),-lim,lim),pit=t3lim(Math.atan2(-dy,Math.hypot(dx,dz)),-.3,.62);
  v.olho[0]=t3Mola(v.olho[0],yaw,2.1,C.dt);v.olho[1]=t3Mola(v.olho[1],pit,2.1,C.dt);return v.olho;
}
/* rachaduras que ficam no chão até o fim da luta */
function t3Rachar(J,S,x,z,r,quente){
  const T=THREE,L=S.rachas||(S.rachas=[]);
  if(!S.rachaTex){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);let s=7;const al=()=>(s=(s*16807)%2147483647)/2147483647;
    g.lineCap='round';const ramo=(x,y,a,l,w)=>{let n=0;while(l>4&&n++<30){const d=6+al()*9;a+=(al()-.5)*.75;const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;l-=d;w*=.88;if(al()<.32&&w>1.2)ramo(x,y,a+(al()<.5?-1:1)*(.5+al()*.6),l*.55,w*.7);}};
    g.strokeStyle='#fff';for(let i=0;i<11;i++)ramo(Math.cos(i*.571)*8,Math.sin(i*.571)*8,i*.571+al()*.3,62+al()*56,5.5);g.beginPath();g.arc(0,0,13,0,7);g.fillStyle='#fff';g.fill();
    S.rachaTex=new T.CanvasTexture(c);S.rachaGeo=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);}
  const m=new T.Mesh(S.rachaGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,uniforms:{m:{value:S.rachaTex},q:{value:1},cor:{value:new T.Color(...(quente||[3,1.2,.3]))}},
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D m;uniform float q;uniform vec3 cor;varying vec2 u;void main(){float a=texture2D(m,u).a,d=length(u-.5)*2.,b=texture2D(m,u*.985+.0075).a;float som=smoothstep(1.,.1,d)*.38;gl_FragColor=vec4(mix(vec3(.008,.006,.005),cor*(.35+q),smoothstep(.55,1.,a)*clamp(q*1.6-d*.7,0.,1.)),max(a*.92,som*(.4+.6*b)));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`}));
  m.position.set(x,.022+.0012*(S.nRacha=(S.nRacha||0)+1),z);m.rotation.y=Math.random()*6.28;m.scale.setScalar(.1);m.renderOrder=2;S.raiz.add(m);L.push({m,t:0,r:r*1.25});if(L.length>(J.leve?6:10)){const v=L.shift();S.raiz.remove(v.m);v.m.material.dispose();}
}
function t3RachaPasso(S,dt){for(const r of S.rachas||[]){r.t+=dt;r.m.scale.setScalar(r.r*(.35+.65*t3ss(r.t,0,.12)));r.m.material.uniforms.q.value=1.5*Math.exp(-r.t*.55);}}
/* contato: poeira por inércia, lascas, onda, tremor e fenda permanente. x,z em metros da arena */
function t3Impacto(J,S,x,z,r,o={}){
  const X=x,Z=z+S.centro,c=S.C3.cfg;t3Rachar(J,S,x,z,r,c.racha);a3dLascas(J,X,Z,J.leve?8:18,o.forca||1.9);a3dPoeira(J,X,Z,J.leve?14:26,1.9,{cor:c.po,sobe:2.2});a3dOnda(J,X,Z,c.onda,r*1.6,.6);a3dTremor(J,J.sutil?.15:o.tremor||1);
  S.C3.mat.uniforms.bate.value.set(X,S.piso+1,Z,o.luz??1.2);if(typeof cineImpacto==='function')cineImpacto(J,o.cine??.45,(S._ci||(S._ci=new THREE.Vector3())).set(X,S.piso+1,Z),c.onda);if(typeof som==='function')som('fraturaSolar',{intervalo:250});
}
/* ---------- montagem ---------- */
function t3Criar(J,S,T){
  const B=S.t3,cfg=T3_ATOS[B.id],n=()=>new T.Object3D();
  const C=S.C3=t3Corpo(J,S,T,B,cfg);C.mat.uniforms.pisoY.value=S.piso;S.corpo3d=C.malha;
  S.torso=n();S.cabeca=n();S.raiz.add(S.torso);S.torso.add(S.cabeca);S.halo=n();S.raio=n();S.raio.visible=false;S.fenda=n();S.olhos=[];S.apendices=[];S.forma={titas3d:B.id};S.aux=new T.Vector3();S.dir=new T.Vector3();S.eixo=new T.Vector3(0,1,0);
  for(const k of ['pulso','rugido','carga'])S[k]=S[k]||{value:0};S.liga=S.forjado={uniforms:{calor:{value:0},golpe:{value:0}}};
  S.bracos=[-1,1].map((d,i)=>({d,ombro:new T.Vector3(),cotovelo:new T.Vector3(),pulso:new T.Vector3(),mao:C.R.o[i?'maoR':'maoL']||n(),dedos:(k)=>C.maos[i?'R':'L']&&C.dedos(i?'R':'L',k)}));
  cfg.monta&&cfg.monta(J,S,T,C);
}
function t3Animar(J,e){
  const S=J.solar,C=S.C3,cfg=C.cfg,T=THREE,agora=J.tempo+(S.tempoEntrada||0);C.dt=C.tAnt==null?0:t3lim(agora-C.tAnt,0,.06);C.tAnt=agora;C.t=agora;
  const v=t3Vida(J,e,S,C),a=t3Ato(J,e,S),s=t3Sinais(S,a);
  C.G.position.set(...cfg.pos);C.G.rotation.set(0,Math.PI,0);
  S.rugido.value=v.ruge;S.carga.value=s.lev*(.4+.6*(a?a.k:0));S.liga.uniforms.calor.value=Math.max(S.carga.value,(e.fase-1)*.3);S.liga.uniforms.golpe.value=e.flash||0;
  if(a&&a.toque){a.toque=false;cfg.toque&&cfg.toque(J,e,S,C,a);}
  cfg.anima(J,e,S,C,v,a,s);
  const U=C.mat.uniforms;U.ferida.value=v.ferida;U.carga.value=t3Mola(U.carga.value,Math.max(S.carga.value,v.ruge*.8),6,C.dt);C.passaLuz(C.dt);t3RachaPasso(S,C.dt);
  if(cfg.K&&C.R.o.cabeca){C.ponto(S.torso.position,'peito');C.ponto(S.aux,'cabeca');S.cabeca.position.subVectors(S.aux,S.torso.position);}
  S.torso.rotation.set(0,0,0);
  /* núcleo: no membro cravado durante a janela; senão no peito */
  const Jn=S.janela,b=S.bracos[Jn?Jn.mao:0];
  if(Jn&&Jn.t>0&&s.preso>0)S.nucleo.position.set(Jn.x,S.piso+(Jn.foice?1.15:b.pulso.y+(cfg.nucleoMao??2.2)),Jn.z);
  else{const p=cfg.nucleo?cfg.nucleo(S,C,S.aux):C.ponto(S.aux,'peito');S.nucleo.position.set(p.x*.8,S.piso+t3lim(p.y,1.6,6.5),Math.min(S.z+.9,p.z+S.centro));}
  if(S.passaArena)S.passaArena(J,e,S,C,v,a,s);
  if(typeof a3TitaCenaPasso==='function')a3TitaCenaPasso(J,e,S);
}
/* coluna e cabeça de um humanoide: pitch e yaw repartidos, respiração, dor e olhar */
function t3Tronco(C,S,v,o){
  const R=C.R,t=C.t,r=Math.sin(t*(o.ritmo||1.25)),p=o.pitch+(v.tras*-.10)+.62*v.quebra,y=o.yaw,z=(o.roll||0)+v.lado*.09;
  R.gira('raiz',p*.5+.012*r,y*.35,z*.4);R.fk('raiz');R.gira('lombar',p*.24+.016*r,y*.25,z*.3);R.fk('lombar');R.gira('torax',p*.2-.03*r,y*.25,z*.3);R.fk('torax');R.gira('peito',p*.1-.022*r+(o.peito||0),y*.15,0);R.fk('peito');
  C.paraCorpoPronto=true;
}
function t3Cabeca(J,e,S,C,v,o={}){
  const R=C.R,L=t3Olhar(J,e,S,C),pg=o.pitch||0,q=v.quebra;let yaw=L[0]*(1-q)-(o.yaw||0),pit=(L[1]-(o.tronco||0))*(1-q)+.55*q+pg-.10*v.tras-.5*v.ruge;
  R.gira('pescoco',pit*.4,yaw*.4,v.lado*.10);R.fk('pescoco');R.gira('cabeca',pit*.6,yaw*.6,v.lado*.12+(o.roll||0)+.025*Math.sin(C.t*.9));R.fk('cabeca');
  const boca=Math.max(v.ruge,o.boca||0,q*.35);R.gira('mandibula',.46*boca+.015*Math.sin(C.t*1.25),0,0);R.fk('mandibula');
  for(const l of ['L','R']){const s=R.o['sobr'+l],f=(o.raiva??.35)+.5*boca;s.position.copy(s.userData.r);s.position.y-=.035*f-.05*v.palp*0-.06*q;s.quaternion.setFromAxisAngle(S.eixoZ||(S.eixoZ=new THREE.Vector3(0,0,1)),(l==='L'?1:-1)*.22*f);R.fk('sobr'+l);
    R.gira('palp'+l,.55*Math.max(v.palp,q*.7,o.fecha||0)-.12*boca,0,0);R.fk('palp'+l);R.gira('olho'+l,0,0,0);R.fk('olho'+l);}
}
/* mão apoiada na beira da arena: o peso do titã descansa ali */
function t3Apoio(S,C,l,x,z,o={}){
  const t=C.t,b=S.bracos[l==='R'?1:0],p=b.livre||(b.livre=new THREE.Vector3(x,1,z)),r=Math.sin(t*1.25+(l==='R'?1:0));p.x=x;p.y=(o.y??1.25)+.05*r;p.z=z;b.f=(b.f||new THREE.Vector3()).set((l==='R'?-.18:.18)+(o.fx||0),-.22,-1).normalize();b.n=(b.n||new THREE.Vector3()).set(l==='R'?-.12:.12,-1,.2).normalize();b.c=o.c??.34+.03*r;b.leque=.6;return b;
}
const T3_ATOS={};

/* =====================  CRONOS  =====================
   A foice manda: a mão segue o cabo, o cabo segue a lâmina e a ponta cai na marca. */
const T3_FO={esc:.62};
function t3Foice(S,C,pose,peso){  /* pose: {x: direção da ponta, y: cabo acima da mão, ponta ou pega (m), desliza (dm)} */
  const T=THREE,F=S.fo,h=C.maos.R,K=C.K,P=S.pontaHarpe;
  F.x.copy(pose.x).normalize();F.y.copy(pose.y).addScaledVector(F.x,-F.x.dot(pose.y)).normalize();F.z.crossVectors(F.x,F.y);
  F.m.makeBasis(F.x,F.y,F.z);F.qa.setFromRotationMatrix(F.m);
  if(pose.ponta)F.pa.copy(pose.ponta).addScaledVector(F.x,-P.x*T3_FO.esc*K).addScaledVector(F.y,-(P.y*T3_FO.esc+pose.desliza)*K);else F.pa.copy(pose.pega);
  return F;
}
T3_ATOS.cronos={K:2.6,pos:[0,-11.9,13],po:0xc8a060,onda:0xf0c878,racha:[3.2,1.7,.45],
  luz:{solC:[2.0,1.5,1.0],ceu:[.09,.12,.21],chao:[.07,.045,.03],contraC:[1.5,.95,.4],contraD:[.45,.3,1],emi:[3.6,2.1,.6],emi2:[1.6,.7,.12],nevoa:[.115,.10,.10],golpeC:[2.6,1.7,.7]},def:{FIM_AREIA:1},
  monta(J,S,T,C){
    const h=S.harpe=new T.Group(),R=C.R,B=C.maos.R;S.pontaHarpe=new T.Vector3(...C.B.D.ponta);
    const m=C.solta('foice',h);m.position.set(0,0,0);S.foiceMalha=m;m.frustumCulled=false;h.scale.setScalar(T3_FO.esc);
    const q=new T.Matrix4().makeBasis(B.f,B.eixo,new T.Vector3().crossVectors(B.f,B.eixo));h.quaternion.setFromRotationMatrix(q);S.harpePalma=B.palma.clone();h.position.copy(S.harpePalma);R.o.maoR.add(h);
    S.fo={x:new T.Vector3(),y:new T.Vector3(),z:new T.Vector3(),m:new T.Matrix4(),qa:new T.Quaternion(),pa:new T.Vector3(),q:null,p:new T.Vector3(),d:.9,pu:new T.Vector3(),nn:new T.Vector3(),a:new T.Vector3(),b:new T.Vector3(),c:new T.Vector3()};S.harpeQ={peso:0};
    C.cadeia(['barba1','barba2','barba3'],{rig:34,am:4.6,peso:9});for(const l of 'LR'){C.cadeia(['cab'+l,'cab'+l+'2'],{rig:46,am:5,peso:8,f:l==='L'?0:2});C.cadeia(['capa'+l,'capa'+l+'2'],{rig:14,am:2.6,peso:7,vento:2.6,f:l==='L'?1:3});}
    J.areias=[];
  },
  toque(J,e,S,C,a){
    if(a.crava){t3Impacto(J,S,a.x,a.z-S.centro,a.r,{forca:a.foice?2.3:2,cine:.6});if(a.foice)a3dFaiscas(J,S.aux.set(a.x,S.piso+.4,a.z),J.leve?14:30,0xffdf9a,2.4);}
    else if(a.ceifa){a3dTremor(J,.55);if(typeof som==='function')som('fraturaSolar',{intervalo:250});}
    else if(a.areia){a3dPoeira(J,0,S.centro+4,J.leve?18:34,2.2,{cor:0xe0b56a,sobe:2.6});a3dTremor(J,.4);}
  },
  anima(J,e,S,C,v,a,s){
    const T=THREE,t=C.t,F=S.fo,ce=a&&a.ceifa,fo=a&&a.foice,mu=a&&a.crava&&!a.foice,ar=a&&a.areia,id=a?a.idade:9,z=a?a.z-S.centro:0,furia=e.hp<=e.max*.5?1:0;
    v.furia=t3Mola(v.furia,furia,1.2,C.dt);
    /* ---- corpo: recua, torce e se joga com o golpe ---- */
    const alc=a?t3lim((13-z-9)/12,0,1):0,m=ce?-a.varre:0,g=ce?(id<0?-t3ss(a.k,.05,.62):t3mix(-1,1,t3ss(id,0,A3_VARREDURA))*(1-t3ss(id,.5,1.6))):0;
    let pitch=.05,yaw=0,roll=0;
    if(ce){pitch+=.10*s.lev+(.13+.2*alc)*s.firme+.10*(id<0?t3ss(a.k,.3,.7):1-t3ss(id,.4,1.4));yaw=-m*g*.62*-1;roll=g*m*.05;}
    if(fo){pitch+=-.20*s.lev*(1-s.bat)+(.20+.36*alc)*s.firme+.05*s.choque;yaw=.30*s.lev*(1-s.bat)-(.24+a.x*.02)*s.firme;}
    if(mu){pitch+=-.17*s.lev*(1-s.bat)+(.22+.36*alc)*s.firme+.05*s.choque;yaw=-.42*s.lev*(1-s.bat)+(.26-a.x*.02)*s.firme;}
    if(ar){pitch+=-.08*s.lev+.16*s.firme;yaw=-.22*s.lev*(1-s.bat)+.2*s.firme;}
    v.pitch=t3Mola(v.pitch??pitch,pitch,s.firme>.05?30:5,C.dt);v.yaw=t3Mola(v.yaw??0,yaw,s.firme>.05||ce&&id>=0?26:4.5,C.dt);
    const M=t3Morte(S,C,v);C.G.position.y+=M.y;C.G.position.z+=M.z;if(v.entra<2.6)C.G.position.y-=9*(1-t3ss(v.entra,.6,2.2));
    C.prepara();t3Tronco(C,S,v,{pitch:v.pitch+M.pitch,yaw:v.yaw,roll:roll+M.roll});
    t3Cabeca(J,e,S,C,v,{tronco:v.pitch,yaw:v.yaw,boca:Math.max(.7*s.seg,s.pancada*.6,M.boca),raiva:.35+.4*v.furia+.3*s.lev,pitch:M.cab});
    /* ---- foice ---- */
    const at=Math.atan2,bal=.03*Math.sin(t*1.25);
    F.a.set(-.42+bal,.06+.05*Math.sin(t*.8),-.9);F.b.set(-.12,.97,-.26+bal);F.c.set(8.3+.15*Math.sin(t*.7),4.6+.25*Math.sin(t*1.25),8.6);let des=.7,lock=0;
    if(a&&(ce||fo)){
      if(fo){ /* ergue acima da cabeça e crava de cima para baixo */
        const u=s.lev;F.a.lerp(S.aux.set(-.12,.72,-.68),u*(1-s.bat));F.b.lerp(S.aux.set(-.10,.55,.83),u*(1-s.bat));F.c.lerp(S.aux.set(5.6,14.2+.5*Math.sin(t*31)*s.seg,13.5),u*(1-s.bat));des=.7+.9*u;lock=s.firme;
      }else{ /* arrasta para o lado de onde vem o corte */
        const u=s.lev,lado=a.varre;F.a.lerp(S.aux.set(.30*m,-.30,-.9),u);F.b.lerp(S.aux.set(-.72*m,-.25,-.42),u);F.c.lerp(S.aux.set(lado>0?12.5:-7.5,6.2,8),u);des=.7+1.7*u;lock=id<0?t3ss(a.k,.42,.86):1-t3ss(id,A3_VARREDURA+.05,1.0);}
    }
    if(!F.q){F.q=new T.Quaternion();F.primeiro=true;}
    const liv=t3Foice(S,C,{x:F.a,y:F.b,pega:F.c,desliza:des}),w=1-Math.exp(-(a&&a.idade<0?7:3.2)*C.dt);
    if(F.primeiro){F.q.copy(liv.qa);F.p.copy(liv.pa);F.primeiro=false;}F.q.slerp(liv.qa,w);F.p.lerp(liv.pa,w);F.d=t3Mola(F.d,des,5,C.dt);
    let qf=F.qf||(F.qf=new T.Quaternion()),pf=F.pf||(F.pf=new T.Vector3()),d=F.d;qf.copy(F.q);pf.copy(F.p);
    if(lock>0){
      const alvo=S.aux2||(S.aux2=new T.Vector3());
      if(fo){alvo.set(a.x,.06,z);F.a.set(-.04,-.80,-.6);F.b.set(-.05,.6,-.8);d=t3mix(F.d,1.5+1.6*alc,lock);}
      else{const x=a3PunhoX(a,Math.max(0,id)),ap=id<0?1-t3ss(a.k,.8,1):t3ss(id,A3_VARREDURA,.9);alvo.set(x-m*-3.2*(id>A3_VARREDURA?t3ss(id,A3_VARREDURA,.9):0),.55+2.6*ap,z);F.a.set(.30*m,-.42-.1*ap,-.86);F.b.set(-.74*m,-.42,-.46);d=t3mix(F.d,2.3+.8*alc,lock);}
      const L=t3Foice(S,C,{x:F.a,y:F.b,ponta:alvo,desliza:d});
      if(lock>.999){qf.copy(L.qa);pf.copy(L.pa);}
      else if(fo&&id<0){ /* a ponta desce em arco */
        qf.slerp(L.qa,Math.min(1,lock*1.25));const P=S.pontaHarpe;S.aux.set(P.x*T3_FO.esc*C.K,(P.y*T3_FO.esc+d)*C.K,0).applyQuaternion(qf);F.a.copy(pf).add(S.aux);F.a.lerp(alvo,lock);F.a.z-=4*Math.sin(Math.PI*lock);pf.copy(F.a).sub(S.aux);
      }else{qf.slerp(L.qa,lock);pf.lerp(L.pa,lock);}
      if(lock>.9||id>=0){F.q.copy(qf);F.p.copy(pf);F.d=d;}
    }
    S.harpeQ.peso=lock;
    if(M.solta>0){pf.y-=14*M.solta*M.solta;pf.x+=5*M.solta;}
    const h=C.maos.R;F.x.set(1,0,0).applyQuaternion(qf);F.y.set(0,1,0).applyQuaternion(qf);F.nn.set(0,0,-1).applyQuaternion(qf);
    F.pu.copy(pf).addScaledVector(F.x,-h.palma.dot(h.f)*C.K).addScaledVector(F.nn,-h.palma.dot(h.n)*C.K).addScaledVector(F.y,-h.palma.dot(h.eixo)*C.K);
    S.harpe.position.copy(h.palma).addScaledVector(h.eixo,d);
    C.braco('R',F.pu,F.x,F.nn,S.aux.set(.75,-.62+.8*s.lev*(fo?1:0),.35),.1*s.lev);C.dedos('R',[.62,.92,.95,.98,1],0,.8);
    /* ---- mão esquerda: apoiada na beira, punho das eras ou areia ---- */
    const b=t3Apoio(S,C,'L',-7.4,7.9);let P=b.p||(b.p=b.livre.clone()),alv=S.aux.copy(b.livre),f=F.a.copy(b.f),n=F.b.copy(b.n),c=b.c,lq=b.leque;
    if(mu){const u=s.lev*(1-s.solta*0);if(id<0){alv.lerp(F.c.set(-6.6,14.5+.35*Math.sin(t*33)*s.seg,11.5),u);f.lerp(F.c.set(.1,.75,-.5),u);n.lerp(F.c.set(.35,-.35,-.9),u);}c=t3mix(c,1,t3ss(a.k,.05,.4)*(1-s.solta));lq*=1-u;}
    if(ar){const u=id<0?s.lev:1-t3ss(id,.5,1.5);alv.lerp(id<0?F.c.set(-7.5+1.5*Math.sin(t*3),10.5,6):F.c.set(t3mix(-7,5,t3ss(id,0,.7)),5.2,2.5),u);f.lerp(id<0?F.c.set(-.2,.8,-.55):F.c.set(.6,-.05,-.8),u);n.lerp(id<0?F.c.set(.1,.5,-.85):F.c.set(0,-.9,-.4),u);c=t3mix(c,id<0?.55:.02,u);lq=t3mix(lq,1,u);}
    P.lerp(alv,1-Math.exp(-(a&&id>=0&&ar?9:4.2)*C.dt));b.fq=(b.fq||f.clone()).lerp(f,1-Math.exp(-6*C.dt));b.nq=(b.nq||n.clone()).lerp(n,1-Math.exp(-6*C.dt));b.cq=t3Mola(b.cq??c,c,7,C.dt);
    const hl=C.maos.L,pm=F.c.copy(P);let lk=0;
    if(mu){lk=s.firme;if(lk>0){const pu=S.aux.set(a.x,1.25,z);b.fq.lerp(f.set(.10,-.62,-.78),lk).normalize();b.nq.lerp(n.set(.1,-.62,.6),lk);pm.lerp(pu,lk);if(id<0){pm.y+=2.5*Math.sin(Math.PI*lk);pm.z-=2.2*Math.sin(Math.PI*lk);}if(lk>.9)P.copy(pm);}}
    S.bracos[0].pulso.copy(pm);const pulso=F.pu.copy(pm);if(mu||lk>0){const kk=Math.max(lk,mu&&id<0?s.lev:0);F.x.copy(b.fq).normalize();pulso.addScaledVector(F.x,-hl.palma.dot(hl.f)*C.K*kk);}
    if(M.solta>0)pulso.y-=10*M.solta;
    C.braco('L',pulso,F.x.copy(b.fq).normalize(),F.nn.copy(b.nq).normalize(),S.aux.set(-.8,-.45+.6*(mu?s.lev:0),.4),.12*(mu?s.lev:0));C.dedos('L',b.cq,lq);
    /* ---- tempo: pano, barba e a areia que o desfaz ---- */
    C.balanca(C.dt,ce&&id>=0?-m*40*Math.exp(-id*3):0);C.mat.uniforms.fim.value=M.fim;S.foiceMalha.visible=M.fim<.85;
  }
};
/* queda comum: agonia, desaba e some; cada titã usa do seu jeito */
function t3Morte(S,C,v){
  const o=S._morte||(S._morte={y:0,z:0,pitch:0,roll:0,cab:0,boca:0,solta:0,fim:0});if(!v.morto){o.y=o.z=o.pitch=o.roll=o.cab=o.boca=o.solta=o.fim=0;return o;}
  const t=v.tm;o.boca=t3ss(t,0,.3)*(1-t3ss(t,1.8,2.6));o.cab=-.55*t3ss(t,0,.5)*(1-t3ss(t,1,1.7))+.5*t3ss(t,1.2,2);o.pitch=-.12*t3ss(t,0,.5)*(1-t3ss(t,.9,1.6))+.34*t3ss(t,1.1,2.0);o.roll=.10*t3ss(t,1.1,2.4);o.y=-2.2*t3ss(t,1.1,1.9)-3*t3ss(t,2.4,4.4);o.solta=t3ss(t,1.1,2.1);o.fim=t3ss(t,1.5,4.2);return o;
}
