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
  const o=S.sinal||(S.sinal={}),k=a?a.k:0,id=a?a.idade:9,J=S.janela,pre=J&&J.t>0?t3ss(J.t,0,.5):0;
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
  const yaw=t3lim(Math.atan2(-dx,-dz),-lim,lim),pit=t3lim(Math.atan2(-dy,Math.hypot(dx,dz)),-.3,.30);   /* v1.63: com .62 o rosto virava para o chão e só a testa aparecia em pé */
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
  if(cfg.K&&C.R.o.cabeca){C.ponto(S.torso.position,C.R.o.peito?'peito':'cabeca');C.ponto(S.aux,'cabeca');S.cabeca.position.subVectors(S.aux,S.torso.position);}
  S.torso.rotation.set(0,0,0);
  /* núcleo: no membro cravado durante a janela; senão no peito */
  const Jn=S.janela,b=S.bracos[Jn?Jn.mao:0];
  if(Jn&&Jn.t>0&&s.preso>0)S.nucleo.position.set(Jn.x,S.piso+(Jn.foice?1.15:b.pulso.y+(cfg.nucleoMao??2.2)),Jn.z);
  else{const p=cfg.nucleo?cfg.nucleo(S,C,S.aux):C.ponto(S.aux,C.R.o.peito?'peito':'cabeca');S.nucleo.position.set(p.x*.8,S.piso+t3lim(p.y,1.6,6.5),Math.min(S.z+.9,p.z+S.centro));}
  S.nucleo.visible=!J.travessia&&!(J.intro&&J.intro.t<J.intro.dur*.8);
  /* som de presença: o relógio de Cronos, o fôlego dos dragões, o mar, a montanha */
  const vz=cfg.voz;if(vz&&e.vivo&&!J.acabou&&typeof som==='function'&&C.dt>0){S.vozT=(S.vozT??vz[1])-C.dt;if(S.vozT<=0){S.vozT=vz[1]*(vz[3]?1:.8+.5*Math.random());if(!(vz[3]&&a&&a.idade<0&&a.k>.5))som(vz[0],{vol:vz[2],intervalo:300});}}
  if(S.passaArena)S.passaArena(J,e,S,C,v,a,s);
  if(typeof a3TitaCenaPasso==='function')a3TitaCenaPasso(J,e,S);
}
/* v1.50: postura quebrada. O titã cede, mas o rosto continua no quadro: é ele que o jogador quer ver sofrer. */
const A3T_CANSADO={tronco:.34,cabeca:-.24};
/* coluna e cabeça de um humanoide: pitch e yaw repartidos, respiração, dor e olhar */
function t3Tronco(C,S,v,o){
  const R=C.R,t=C.t,r=Math.sin(t*(o.ritmo||1.25)),p=o.pitch+(v.tras*-.10)+A3T_CANSADO.tronco*v.quebra,y=o.yaw,z=(o.roll||0)+v.lado*.09;
  R.gira('raiz',p*.5+.012*r,y*.35,z*.4);R.fk('raiz');R.gira('lombar',p*.24+.016*r,y*.25,z*.3);R.fk('lombar');R.gira('torax',p*.2-.03*r,y*.25,z*.3);R.fk('torax');R.gira('peito',p*.1-.022*r+(o.peito||0),y*.15,0);R.fk('peito');
  C.paraCorpoPronto=true;
}
function t3Cabeca(J,e,S,C,v,o={}){
  const R=C.R,L=t3Olhar(J,e,S,C),pg=o.pitch||0,q=v.quebra;let yaw=L[0]*(1-q)-(o.yaw||0),pit=(L[1]-(o.tronco||0))*(1-q)+A3T_CANSADO.cabeca*q+pg-.10*v.tras-.5*v.ruge;
  R.gira('pescoco',pit*.4,yaw*.4,v.lado*.10);R.fk('pescoco');R.gira('cabeca',pit*.6,yaw*.6,v.lado*.12+(o.roll||0)+.025*Math.sin(C.t*.9));R.fk('cabeca');
  const boca=Math.max(v.ruge,o.boca||0,q*.35);R.gira('mandibula',.46*boca+.015*Math.sin(C.t*1.25),0,0);R.fk('mandibula');
  for(const l of ['L','R']){const s=R.o['sobr'+l],f=(o.raiva??.35)+.5*boca;s.position.copy(s.userData.r);s.position.y-=.035*f-.05*v.palp*0-.06*q;s.quaternion.setFromAxisAngle(S.eixoZ||(S.eixoZ=new THREE.Vector3(0,0,1)),(l==='L'?1:-1)*.22*f);R.fk('sobr'+l);
    R.gira('palp'+l,.55*Math.max(v.palp,q*.7,o.fecha||0)-.12*boca,0,0);R.fk('palp'+l);R.gira('olho'+l,0,0,0);R.fk('olho'+l);}
}
/* mão apoiada na beira da arena: o peso do titã descansa ali */
function t3Apoio(S,C,l,x,z,o={}){
  const t=C.t,b=S.bracos[l==='R'?1:0],p=b.livre||(b.livre=new THREE.Vector3(x,1,z)),r=Math.sin(t*1.25+(l==='R'?1:0));p.x=x;p.y=(o.y??1.25)+.05*r;p.z=z;b.f=(b.f||new THREE.Vector3()).set((l==='R'?-.18:.18)+(o.fx||0),-.22,-1).normalize();b.n=(b.n||new THREE.Vector3()).set(l==='R'?-.12:.12,-1,.2).normalize();b.c=o.c??.34+.03*r;b.leque=.6;return b;
}
/* jato de energia ou água do titã até o chão: miolo claro e casca que corre */
function t3Raio(J,S,T,cor,o={}){
  const L=[t3Fio(J,S,T,cor.map(x=>x*1.6),{vel:o.vel||5}),t3Fio(J,S,T,cor.map(x=>x*.55),{vel:(o.vel||5)*.6})];for(const l of L){l.o.visible=false;l.o.frustumCulled=false;S.raiz.add(l.o);}const d=new T.Vector3(),y=new T.Vector3(0,-1,0);
  return (dt,de,para,r)=>{const v=r>.02;for(const [i,l] of L.entries()){l.o.visible=v;if(!v)continue;l.U.t.value+=dt;d.subVectors(para,de);const c=d.length();l.o.position.lerpVectors(de,para,.5);l.o.quaternion.setFromUnitVectors(y,d.normalize());const g=r*(i?1.9:.8);l.o.scale.set(g,c,g);}};
}
/* direção e força do cone: aponta no preparo, dispara no contato e morre logo depois */
function t3Cone(J,S,C,a,s,de,o={}){
  if(!a||a.tipo!=='cone'){S.fogo&&S.fogo(C.dt,de,de,0);return 0;}
  const id=a.idade,f=id<0?.10*t3ss(a.k,.55,1):1-t3ss(id,.34,.62),r=id<0?t3mix(5,8,a.k):t3mix(8,13.5,t3ss(id,0,.22)),p=S._cone||(S._cone=new THREE.Vector3());p.set(a.x+a.fx*r,.15,a.z-S.centro+a.fz*r);if(id>=0)p.x+=Math.sin(id*24)*.35;S.fogo&&S.fogo(C.dt,de,p,f*(o.r||1.5));return f;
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
T3_ATOS.cronos={voz:['bronze',1.15,.13,1],alto:18.5,K:2.6,pos:[0,-11.9,13],po:0xc8a060,onda:0xf0c878,racha:[3.2,1.7,.45],
  luz:{solC:[2.0,1.5,1.0],ceu:[.09,.12,.21],chao:[.07,.045,.03],contraC:[1.5,.95,.4],contraD:[.45,.3,1],emi:[3.6,2.1,.6],emi2:[1.6,.7,.12],nevoa:[.115,.10,.10],golpeC:[2.6,1.7,.7]},def:{FIM_AREIA:1},duplo:1, /* capa/barba folhas: verso visivel */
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
/* v1.60: cada titã cai do seu jeito e o rosto fica para a câmera até o fim. cab: cabeça; tom: tronco; lado: tomba; desce: [metros, início, fim] */
const T3_MORTE={hiperion:{cab:-.42,tom:-.16,lado:.05,desce:[6,2.0,4.4],arfa:.5},tifao:{cab:-.46,tom:-.14,lado:.24,desce:[9,1.5,4.0],arfa:.9},encelado:{cab:-.34,tom:-.30,lado:-.10,desce:[7.5,1.4,3.6],arfa:.7},
  equidna:{cab:-.24,tom:.06,lado:-.42,desce:[4.5,1.6,4.2],arfa:1.1},hecatonquiro:{cab:-.30,tom:.10,lado:.26,desce:[10,1.7,4.0],arfa:.6},cronos:{cab:-.20,tom:-.10,lado:.08,desce:[3,2.2,4.4],arfa:.4}};
function t3Morte(S,C,v){
  const o=S._morte||(S._morte={y:0,z:0,pitch:0,roll:0,cab:0,boca:0,solta:0,fim:0});if(!v.morto){o.y=o.z=o.pitch=o.roll=o.cab=o.boca=o.solta=o.fim=0;return o;}
  const t=v.tm,M=T3_MORTE[C.B.id]||T3_MORTE.hiperion,golpe=t3ss(t,0,.35)*(1-t3ss(t,.8,1.4)),cai=t3ss(t,1.0,2.2),ar=M.arfa*.05*Math.sin(t*5.2)*t3ss(t,.6,1)*(1-t3ss(t,2.2,3));
  o.boca=t3ss(t,0,.3)*(1-t3ss(t,2.2,3.2));o.cab=-.5*golpe+M.cab*cai+ar;o.pitch=-.16*golpe+M.tom*cai+ar*.6;o.roll=M.lado*t3ss(t,.9,2.6);
  o.y=-1.4*t3ss(t,.9,1.6)-M.desce[0]*Math.pow(t3lim((t-M.desce[1])/(M.desce[2]-M.desce[1]),0,1),1.7);o.solta=t3ss(t,1.1,2.1);o.fim=t3ss(t,1.9,4.2);return o;
}

/* =====================  KRAKEN  =====================
   Não tem mãos: a cabeça-casco vigia por trás da borda e nove tentáculos agem. 0 e 1 são os que batem. */
function t3Pontos(S,k,n,f){const L=S.pts||(S.pts={}),P=L[k]||(L[k]=Array.from({length:n},()=>new THREE.Vector3()));f(P);return P;}
T3_ATOS.kraken={voz:['agua',5.5,.32],alto:27,K:2.1,pos:[0,1.6,18.6],po:0x6fb6ae,onda:0x7ff6ec,racha:[.35,2.1,1.9],nucleoMao:1.4,
  luz:{solC:[1.25,1.5,1.5],solD:[-.5,.75,-.45],ceu:[.055,.115,.125],chao:[.02,.05,.055],contraC:[.55,1.7,1.5],contraD:[.3,.5,.9],emi:[3.6,1.9,.35],emi2:[.15,1.1,.95],nevoa:[.030,.075,.080],nevoaY:[-.6,-4.5],golpeC:[.7,2.2,2.0],vento:.6},
  nucleo:(S,C,o)=>o.set(0,4.4,13.2),
  monta(J,S,T,C){
    const D=C.B.D;S.nT=J.leve?7:9;S.te=t3Moles(J,S,T,C,'tentaculo',S.nT,D.nb,D.comp);S.tq=[0,1].map(()=>null);S.fogo=t3Raio(J,S,T,[.16,.62,.66],{vel:6});
    S.pinga=[[-4.1,4.35,-1.2],[-3.0,4.15,.2],[-1.3,4.35,1.1],[1.05,4.4,1.2],[2.8,4.1,.3],[4.0,4.4,-1.1]].map((p,i)=>{const f=t3Fio(J,S,T,[.10,.22,.23],{vel:1.7+i*.13});f.o.scale.set(.10+.07*(i%3),9,.10);f.p=p;S.raiz.add(f.o);return f;});
  },
  toque(J,e,S,C,a){
    const z=a.z-S.centro;if(a.crava){t3Impacto(J,S,a.x,z,a.r,{forca:1.8,cine:.6});a3dPoeira(J,a.x,a.z,J.leve?10:20,2.6,{cor:0x7fcfc6,sobe:4});}
    else if(a.varre){a3dTremor(J,.6);a3dPoeira(J,a3PunhoX(a,0),a.z,14,1.8,{cor:0xc8fff6,sobe:3});if(typeof som==='function')som('fraturaSolar',{intervalo:250});}
    else{a3dTremor(J,.5);for(const x of [-9,9])a3dPoeira(J,x,S.centro+9,J.leve?12:22,2.6,{cor:0x9fe6dc,sobe:5});}
  },
  anima(J,e,S,C,v,a,s){
    const T=THREE,t=C.t,dt=C.dt,R=C.R,cone=a&&a.tipo==='cone',chu=a&&a.tipo==='chuva',id=a?a.idade:9,mt=v.morto?v.tm:0,q=v.quebra,mo=v.morto?t3ss(mt,.9,4):0;
    /* cabeça: boia, espreita, recua e dá o bote junto com o tentáculo */
    const L=v.olho,H=e.alvo||J.h,yaw=t3lim(H.x*.045,-.4,.4)*-1;L[0]=t3Mola(L[0],yaw,1.8,dt);const ent=t3ss(v.entra,.7,2.2),av=(a&&(a.crava||a.varre)?-1.2*s.lev*(1-s.bat)+1.5*s.firme:0)+(cone?-1.4*s.lev*(id<0?1:0)+1.1*(1-t3ss(id,.3,1)):0);
    v.av=t3Mola(v.av||0,av,s.firme>.05?14:4,dt);
    C.G.position.set(.7*Math.sin(t*.37)+v.lado*1.1,1.6+.42*Math.sin(t*.83)-25*(1-ent)-3.4*q-30*mo+(v.morto?2.2*t3ss(mt,0,.5)*(1-t3ss(mt,.8,1.4)):0),18.6-v.av*.45+v.tras*.7);C.G.rotation.y=Math.PI+L[0]*.35;C.prepara();
    const ruge=Math.max(v.ruge,v.morto?t3ss(mt,0,.3)*(1-t3ss(mt,1.6,2.6)):0),boca=Math.max(ruge,.42*s.seg+.25*s.pancada,cone?(id<0?.35+.6*a.k:1-t3ss(id,.4,.9)):0,chu?s.lev*.8:0,.10+.06*Math.sin(t*1.1),q*.5);v.boca=t3Mola(v.boca||0,boca,9,dt);
    const pit=.05*Math.sin(t*.7)-.34*ruge+(cone?-.22*s.lev*(id<0?1:0)+.16*(id>=0?1-t3ss(id,.3,.9):0):0)-(chu?.30*s.lev:0)+.02*q+.10*s.firme-v.tras*.10-(v.morto?.5*t3ss(mt,1,2.6):0);v.pit=t3Mola(v.pit||0,pit,7,dt);
    /* corpo: respira, inclina no bote e as costas acompanham atrasadas; a cabeça vira mais que o tronco */
    if(R.o.tronco){const res=Math.sin(t*1.15);v.inc=t3Mola(v.inc||0,.045*v.av-.05*ruge+.10*q,5,dt);R.gira('tronco',v.inc+.012*res,0,v.lado*.05+.018*Math.sin(t*.41));R.fk('tronco');R.gira('manto',-.6*v.inc-.02*res-.07*ruge,0,-.02*Math.sin(t*.41+.7));R.fk('manto');
      R.o.tronco.scale.set(1+.012*res,1,1+.022*res);}
    R.gira('cabeca',v.pit,L[0]*.65,.05*Math.sin(t*.53)+v.lado*.12+(v.morto?.35*t3ss(mt,1,3):0));R.fk('cabeca');R.gira('mandibula',.10+.62*v.boca,0,0);R.fk('mandibula');C.mat.uniforms.emiK.value=v.morto?1-t3ss(mt,.8,2):(1-.75*v.palp)*(1+.9*s.lev);
    const de=S.boca||(S.boca=new T.Vector3());C.paraArena(de,S.aux.set(0,1.35,1.5));t3Cone(J,S,C,a,s,de,{r:1.05});
    /* tentáculos que batem */
    const alvoP=(i,P)=>{const d=i?1:-1,w=t*.9+i*2.1,meu=a&&a.mao===i,lim=v.morto?t3ss(mt,1,2.6):0;
      const B=(k,x,y,z)=>P[k].set(x,y,z);
      B(0,d*8.6,-1.8,22);B(1,d*(12.0+.4*Math.sin(w)),.6,16.6);B(2,d*(12.6+.6*Math.sin(w+.6)),4.6,11);B(3,d*(11.4+.9*Math.sin(w+1.2)),8.2+.4*Math.sin(w*.8),9.4);B(4,d*(8.8+1.1*Math.sin(w+1.8)),9.9+.6*Math.sin(w*.8+1),8);B(5,d*(6.6+1.2*Math.sin(w+2.4)),8.9+.9*Math.sin(w*.8+2),7.2);B(6,d*(6.0+1.0*Math.sin(w+3)),7.3+1*Math.sin(w*.8+3),6.6);B(7,d*(6.9+.7*Math.sin(w+3.6)),6.6+.8*Math.sin(w+4),6.2);
      const mist=(k,x,y,z,u)=>{P[k].x+=(x-P[k].x)*u;P[k].y+=(y-P[k].y)*u;P[k].z+=(z-P[k].z)*u;};
      if(v.ruge>0&&!a){const u=v.ruge;mist(3,d*12.5,11,11,u);mist(4,d*11,15,10,u);mist(5,d*8.5,17.5,9,u);mist(6,d*6.5,17,8,u);mist(7,d*6,15,7.4,u);}
      if(chu){const u=id<0?s.lev:1-t3ss(id,.4,1.4),tr=.4*Math.sin(t*30)*s.seg,b=id>=0?1:0;mist(2,d*12.4,5,11.4,u);mist(3,d*11.6,b?6:11,10.6,u);mist(4,d*(b?11:10),b?4:15.4,b?8:10,u);mist(5,d*(b?10.6:8.8),b?.6:18.4+tr,b?6:9.6,u);mist(6,d*(b?10.6:7.4),b?-.6:20+tr,b?3.6:9,u);mist(7,d*(b?10.8:6.6),b?-1.6:20.4,b?1.5:8.4,u);}
      if(meu&&a.crava){const x=a.x,z=a.z-S.centro,u=s.lev*(1-s.bat),tr=.35*Math.sin(t*32)*s.seg;
        if(id<0){mist(1,d*11.4,2,13.4,u);mist(2,d*10,7.4,14,u);mist(3,d*8.4,12.4,13.4,u);mist(4,d*6.6,16.2,11.4+tr,u);mist(5,d*4.8,17.8,8.4+tr,u);mist(6,d*3.4,16.6,5.8,u);mist(7,d*3,14.4,4.8,u);}
        const f=s.firme;if(f>0){const dx=d*10.5,dz=12.5,lx=x-dx,lz=z-dz,ll=Math.hypot(lx,lz)||1,ux=lx/ll,uz=lz/ll,ap=id<0?0:t3ss(id,.04,.42),arco=id<0?(1-f)*7:0,pulsa=.12*Math.sin(t*9)*ap*s.preso,r=1.75-pulsa;
          mist(1,dx+ux*1,2.2,dz+uz*1,f);mist(2,dx+lx*.26,5.2-1*ap+arco*.3,dz+lz*.26,f);mist(3,dx+lx*.52,4.4-.9*ap+arco*.7,dz+lz*.52,f);mist(4,dx+lx*.76,1.9-.5*ap+arco,dz+lz*.76,f);
          /* no chão a ponta se fecha em laço sobre a marca */
          const G=(k,an,rr,y)=>{const c=Math.cos(an),n=Math.sin(an)*d,X=x+(-ux*c-uz*n)*rr,Z=z+(-uz*c+ux*n)*rr,Xr=x+ux*(k-5)*1.5,Zr=z+uz*(k-5)*1.5;mist(k,t3mix(Xr,X,ap),t3mix(.55,y,ap)+arco*(k-4)*.35,t3mix(Zr,Z,ap),f);};G(5,.2,r,.62);G(6,2.2,r,.7);G(7,4.3,r*.8,1.15);}}
      if(meu&&a.varre){const z=a.z-S.centro,l=a.varre,u=id<0?t3ss(a.k,.05,.7):1-t3ss(id,A3_VARREDURA+.06,1.15),x=a3PunhoX(a,Math.max(0,id))-(id>A3_VARREDURA?l*2.6*t3ss(id,A3_VARREDURA,.7):0),ap=id<0?1-t3ss(a.k,.8,1):t3ss(id,A3_VARREDURA+.05,.9),y=.72+4.5*ap;
        mist(1,l*12.4,1.6,12,u);mist(2,t3mix(l*12.4,x,.14),4.6+ap*2,t3mix(11.5,z,.2),u);mist(3,t3mix(l*12.4,x,.42),4.9+ap*2,t3mix(11.5,z,.48),u);mist(4,t3mix(l*12.4,x,.72),2.9+ap*2.5,t3mix(11.5,z,.80),u);{const rt=id<0&&J.retrato?1-t3ss(a.k,.70,.96):0,X=t3mix(x,l*2.7,rt),Y=t3mix(y,7.0,rt);mist(5,X,Y,z,u);mist(6,X+l*2.0*(id>=0&&id<.4?1:.3)*(1-rt),Y-.05+1.6*rt,z-1.5,u);mist(7,X+l*3.6*(id>=0&&id<.4?1:.35)*(1-rt),Y+.2+ap*(1-rt)+2*rt,z-1.9,u);}}
      if(q>0){mist(3,d*10.6,3,8.6,q);mist(4,d*9.4,.8,6.6,q);mist(5,d*8.6,.5,4.4,q);mist(6,d*7.6,.5,2.8,q);mist(7,d*6.2,.45,2,q);}
      if(lim>0)for(let k=0;k<8;k++)P[k].y-=lim*(k?6+k*2.4:18);
      if(v.morto&&lim<1)for(let k=3;k<8;k++){P[k].x+=Math.sin(t*9+k)*1.6*(1-lim);P[k].y+=Math.cos(t*8+k*1.7)*1.6*(1-lim);}
      if(ent<1)for(let k=0;k<8;k++)P[k].y-=(1-ent)*(k?14:20);};
    for(let i=0;i<2;i++){const A=t3Pontos(S,'a'+i,8,P=>alvoP(i,P)),fil=S.tq[i]||(S.tq[i]=A.map(x=>x.clone())),meu=a&&a.mao===i&&(a.crava||a.varre),duro=meu&&(id>=0&&(s.solta<.02||a.varre&&id<A3_VARREDURA+.03)||id<0&&a.k>.80);
      for(let k=0;k<8;k++){const w=duro?1:1-Math.exp(-dt*(meu?8:4.5)*(1.25-k*.085));fil[k].lerp(A[k],k?w:1);}
      const b=S.bracos[i];b.pulso.copy(fil[5]);if(meu&&a.crava&&id>=0)b.pulso.set(a.x,1,a.z-S.centro);
      S.te.curva(i,fil,S.aux.set(i?-1:1,-.25,-.35),1.18+(meu?.12*s.lev:0));}
    /* os demais: agarrados à borda, à nau, ao farol, e o fundo que ondula */
    const G=S.arena||{},f1=G.fase||0,on=(k,w,x,y)=>Math.sin(t*w+x)*y;
    for(let i=2;i<S.nT;i++){const d=i%2?1:-1,w=t*.7+i*1.3,somem=(1-ent)*14+mo*16;const P=t3Pontos(S,'b'+i,7,P=>{const B=(k,x,y,z)=>P[k].set(x,y-somem,z);
      if(i<4){const pr=.25*Math.sin(w*1.4);B(0,d*4.2,-6,15.5);B(1,d*5.6,-1,15);B(2,d*6.8,3.6+pr,13);B(3,d*8,3.4+pr,10.2);B(4,d*8.6,1.0+.3*pr,7.6);B(5,d*7.8,.55,5.8+.4*Math.sin(w));B(6,d*(6.6+.5*Math.sin(w*1.7)),.7+.5*Math.max(0,Math.sin(w*1.7)),5.2);}
      else if(i<6){const nau=i===4,cx=nau?-18.5:18.5,cy=nau?2.5:4,cz=24,ap=1+.05*Math.sin(w*2),r=(nau?2.6:3)*ap;B(0,cx+d*-3,-7,cz-2);for(let k=1;k<7;k++){const an=k*1.35+(nau?1:0),y=cy-4.4+k*1.35;B(k,cx+Math.cos(an)*r*(k===6?1.25:1),y+(nau?-3*Math.max(0,f1-1):0),cz+Math.sin(an)*r*(k===6?1.25:1));}}
      else{const x=[-12.5,13,3.5][i-6]||0,z=[21,23,28][i-6]||22,al=[15,17,19][i-6]||15;B(0,x,-7,z);for(let k=1;k<7;k++){const u=k/6;B(k,x+Math.sin(w+u*3.2)*2.6*u+d*u*u*3.4,-3+al*Math.sin(u*1.75)*1.02,z-2.5*u+Math.cos(w*.8+u*3)*1.6*u);}}});
      S.te.curva(i,P,S.aux.set(i<4?0:-d,i<4?-1:-.2,i<4?-.3:-1),i<4?.92:i<6?.9:1.05);}
    for(const f of S.pinga){f.U.t.value+=dt;f.U.k.value=.55+.35*Math.sin(t*1.7+f.p[0]);S.aux.set(...f.p).sub(R.B[0].userData.d).applyQuaternion(R.gq[0]).add(R.gp[0]);C.paraArena(f.o.position,S.aux);f.o.position.y-=4.5;}
  }
};
/* ---------- titãs de duas mãos: postura, soco ou palmada que crava, varredura rente ao chão, chuva e sopro ----------
   o: {alto:[x,y,z] ápice da mão, punho: fecha a mão, apoio:[x,z], chuva(i,F,u,id), pitch0, raiva, solo: altura do contato} */
function t3Dupla(J,e,S,C,v,a,s,o){
  const T=THREE,t=C.t,dt=C.dt,id=a?a.idade:9,z=a?a.z-S.centro:0,cr=a&&a.crava,va=a&&a.varre,chu=a&&a.tipo==='chuva',cone=a&&a.tipo==='cone',al=a?t3lim((C.cfg.pos[2]-z-8.5)/12,0,1):0,F=S.dp||(S.dp={a:new T.Vector3(),b:new T.Vector3(),c:new T.Vector3(),d:new T.Vector3()});
  const ladoM=a?(a.mao?1:-1):0;let pitch=o.pitch0??.05,yaw=0,roll=0;
  if(cr){pitch+=-.19*s.lev*(1-s.bat)+(.20+.38*al)*s.firme+.05*s.choque;yaw=ladoM*(.36*s.lev*(1-s.bat)-(.24+.02*a.x*ladoM)*s.firme);roll=ladoM*(.05*s.lev*(1-s.bat)-.07*s.firme);}
  if(va){const g=id<0?t3ss(a.k,.05,.62):t3mix(1,-1,t3ss(id,0,A3_VARREDURA))*(1-t3ss(id,.5,1.6));pitch+=.08*s.lev+(.16+.24*al)*(id<0?t3ss(a.k,.3,.8):1-t3ss(id,.4,1.4));yaw=-va*.58*g*-1*-1;roll=-va*.06*g;}
  if(chu){pitch+=-.16*s.lev*(1-s.bat)+.15*s.firme;}
  if(cone){pitch+=id<0?-.20*s.lev:.18*(1-t3ss(id,.35,1));yaw=id<0?0:-a.fx*.25;}
  const duro=s.firme>.05||va&&id>=0&&id<.5;v.pitch=t3Mola(v.pitch??pitch,pitch,duro?28:4.6,dt);v.yaw=t3Mola(v.yaw??0,yaw,duro?24:4.2,dt);v.roll=t3Mola(v.roll??0,roll,duro?20:4,dt);
  const M=o.morte?o.morte(S,C,v):t3Morte(S,C,v);C.G.position.y+=M.y;C.G.position.z+=M.z;if(v.entra<2.6)C.G.position.y-=(o.sobe??9)*(1-t3ss(v.entra,.6,2.2));if(o.corpo)o.corpo(C.G);
  C.prepara();t3Tronco(C,S,v,{pitch:v.pitch+M.pitch,yaw:v.yaw,roll:v.roll+M.roll,ritmo:o.ritmo});
  t3Cabeca(J,e,S,C,v,{tronco:v.pitch,yaw:v.yaw,boca:Math.max(.75*s.seg,s.pancada*.6,cone?(id<0?.25+.6*a.k:1-t3ss(id,.4,.9)):0,M.boca),raiva:o.raiva??.4,pitch:M.cab+(cone?(id<0?-.25*s.lev:.12):chu&&id<0?-.35*s.lev:0)});
  for(let i=0;i<2;i++){
    const l=i?'R':'L',sx=i?1:-1,h=C.maos[l],b=S.bracos[i],meu=a&&a.mao===i&&(cr||va&&!o.cauda),ap=o.apoio||[7.4,7.9];t3Apoio(S,C,l,sx*ap[0],ap[1],o.apoioO);
    const p=F.a.copy(b.livre),f=F.b.copy(b.f),n=F.c.copy(b.n);let c=b.c,lq=b.leque,vel=4.2,polo=0;
    if(o.livre)o.livre(i,sx,t,p,f,n,x=>c=x);
    if(v.ruge>0&&!a){const u=v.ruge;p.lerp(F.d.set(sx*11.5,8.5,8.5),u);f.lerp(F.d.set(sx*.45,.75,-.5),u);n.lerp(F.d.set(-sx*.3,.1,-1),u);c=t3mix(c,.42,u);}
    if(meu&&cr&&id<0){const u=s.lev,A=o.alto||[6.6,14.5,11.5];p.lerp(F.d.set(sx*A[0],A[1]+.35*Math.sin(t*33)*s.seg,A[2]+.8*s.seg),u);if(o.punho){f.lerp(F.d.set(sx*-.1,.75,-.5),u);n.lerp(F.d.set(sx*-.35,-.35,-.9),u);}else{f.lerp(F.d.set(sx*-.1,.92,-.25),u);n.lerp(F.d.set(sx*-.1,-.15,-1),u);}c=t3mix(c,o.punho?1:.16,t3ss(a.k,.05,.4));lq=o.punho?.2:1;vel=6;polo=u;}
    if(meu&&va&&id<0){const u=s.lev;const rt=J.retrato?1-t3ss(a.k,.70,.96):0;p.lerp(F.d.set(va*t3mix(12,3.1,rt),t3mix(2.6-1.2*t3ss(a.k,.75,1),7.4,rt),t3mix(6,z,.55)),u);   /* v1.64: em pé, a mão arma dentro da tela antes de varrer */f.lerp(F.d.set(va*.35,-.10,-1),u);n.lerp(F.d.set(-va,-.12,-.1),u);c=t3mix(c,.18,u);lq=.7;vel=6;}
    if(!meu&&(cr||va)&&id<1.2){const u=id<0?s.lev:1-t3ss(id,.4,1.2);p.y-=.12*u;c=t3mix(c,.62,u);}   /* a outra mão agarra a borda e segura o peso */
    if(chu&&o.chuva)c=o.chuva(i,sx,F,p,f,n,c,id<0?s.lev:1-t3ss(id,.5,1.5),id,s,t);
    if(cone){const u=id<0?s.lev:1-t3ss(id,.45,1.2);if(o.cone)c=o.cone(i,sx,F,p,f,n,c,u,id,a,t);else{p.lerp(F.d.set(sx*8.6,2.2+.8*u,6.4),u);c=t3mix(c,.75,u);}}
    if(v.quebra>0){const u=v.quebra;p.lerp(F.d.set(sx*5.6,1.15,4.6),u);f.lerp(F.d.set(-sx*.15,-.05,-1),u);n.lerp(F.d.set(0,-1,0),u);c=t3mix(c,.12,u);}
    const P=b.p||(b.p=p.clone());P.lerp(p,1-Math.exp(-vel*dt));const w=1-Math.exp(-vel*1.4*dt);b.fq=(b.fq||f.clone()).lerp(f,w);b.nq=(b.nq||n.clone()).lerp(n,w);b.cq=t3Mola(b.cq??c,c,7,dt);b.lq=t3Mola(b.lq??lq,lq,6,dt);
    const pm=F.d.copy(P);let lk=0;
    if(meu){lk=va?(id<0?t3ss(a.k,.55,.97):1-t3ss(id,A3_VARREDURA+.04,.95)):s.firme;
      if(lk>0){const Q=S.aux;
        if(va){const ap2=id<0?0:t3ss(id,A3_VARREDURA,.95);Q.set(a3PunhoX(a,Math.max(0,id))-(id>A3_VARREDURA?va*2.4*ap2:0),(o.solo??1.15)+3*ap2,z);b.fq.lerp(f.set(va*.12,-.16,-1),lk).normalize();b.nq.lerp(n.set(-va,-.10,-.05),lk);}
        else{Q.set(a.x,(o.punho?1.3:.62)-.12*s.pancada,z);if(o.punho){b.fq.lerp(f.set(sx*-.10,-.62,-.78),lk).normalize();b.nq.lerp(n.set(sx*-.1,-.62,.6),lk);}else{b.fq.lerp(f.set(sx*-.08,-.12,-1),lk).normalize();b.nq.lerp(n.set(0,-1,.12),lk);b.cq=t3mix(b.cq,id<0?-.02:.10+.16*t3ss(id,.15,.6),lk);}}
        pm.lerp(Q,lk);if(id<0&&cr){pm.y+=2.6*Math.sin(Math.PI*lk);pm.z-=2.4*Math.sin(Math.PI*lk);}if(lk>.92)P.copy(pm);}}
    b.pulso.copy(pm);b.lk=lk;
    /* o ponto que toca é a palma: o pulso recua o comprimento da mão */
    const kk=meu?Math.max(lk,id<0?s.lev*.6:0):0,pu=F.a.copy(pm);F.b.copy(b.fq).normalize();F.c.copy(b.nq).normalize();pu.addScaledVector(F.b,-h.palma.dot(h.f)*C.K*kk);if(kk>0)pu.addScaledVector(F.c,-h.palma.dot(h.n)*C.K*kk);
    if(M.solta>0){pu.y-=9*M.solta;pu.x+=sx*3*M.solta;}
    C.braco(l,pu,F.b,F.c,S.aux.set(sx*.8,-.45+.7*polo-(va&&meu?.1:0),.4),.12*polo);C.dedos(l,b.cq,b.lq);b.ombro.copy(C.ponto(S.aux,'braco'+l));b.cotovelo.copy(C.ponto(S.aux,'ante'+l));
  }
  C.balanca(dt,va&&id>=0?va*34*Math.exp(-id*3):0);return M;
}
/* contato comum das mãos */
function t3Toque(J,S,C,a,o={}){
  const z=a.z-S.centro;if(a.crava)t3Impacto(J,S,a.x,z,a.r,{forca:2.1,cine:.6});
  else if(a.varre){a3dTremor(J,.6);for(let k=0;k<3;k++)a3dPoeira(J,a.varre*(9-k*5),a.z,8,1.6,{cor:C.cfg.po,sobe:2});if(typeof som==='function')som('fraturaSolar',{intervalo:250});}
  else a3dTremor(J,.5);
}

/* =====================  HIPÉRION  =====================
   A mão direita é luz. O sol atrás da cabeça obedece ao braço: sobe com ele e desce no golpe. */
T3_ATOS.hiperion={voz:['luz',7,.28],alto:18,K:2.6,pos:[0,-11.9,13],po:0xe8b878,onda:0xffc35a,racha:[4,2.1,.5],
  luz:{solC:[1.75,1.35,.95],ceu:[.075,.085,.13],chao:[.10,.055,.03],contraC:[3.2,1.7,.5],contraD:[.1,.35,1],emi:[4.4,2.5,.75],emi2:[2.1,.75,.12],nevoa:[.16,.085,.035],golpeC:[3,1.9,.7],vento:.9},
  monta(J,S,T,C){
    C.cadeia(['barba1','barba2','barba3'],{rig:44,am:5,peso:6});for(const l of 'LR')C.cadeia(['cab'+l,'cab'+l+'2'],{rig:58,am:5,peso:4,vento:2.6,f:l==='L'?0:2});
    S.fogo=t3Raio(J,S,T,[2.6,1.3,.35],{vel:7});
    const U=S.solU={t:{value:0},k:{value:1},apaga:{value:0}},m=S.solM=new T.Mesh(new T.PlaneGeometry(56,56),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:U,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 p;uniform float t,k,apaga;${T3_RUIDO}
      void main(){float d=length(p),a=atan(p.y,p.x),R=10.2;vec2 q=p*.42;float g=rd(q*1.1+vec2(t*.10,-t*.06))*.55+rd(q*2.7-vec2(t*.16,t*.05))*.3+rd(q*6.1+t*.2)*.15,bor=smoothstep(R,R-.35,d);
        float ch=rd(vec2(a*5.1+sin(t*.2),d*.55-t*1.1))*.6+rd(vec2(a*11.,d*.9-t*1.7))*.4,cor=exp(-max(0.,d-R)*.62)*(.35+1.1*ch*ch)+exp(-max(0.,d-R)*.20)*.10,raio=pow(.5+.5*sin(a*12.+t*.12),9.)*exp(-max(0.,d-R)*.17)*.30;
        vec3 c=mix(vec3(1.1,.24,.03),vec3(2.3,1.05,.22),smoothstep(.30,.72,g))*(.50+.65*pow(d/R,3.))*bor;c+=vec3(3.2,1.9,.7)*exp(-abs(d-R)*3.2)*.8;c+=vec3(2.5,1.0,.24)*(cor+raio)*(1.-bor);
        c*=k*(1.-apaga);c=mix(c,vec3(.02,.012,.01)*bor,apaga*.6);gl_FragColor=vec4(c,bor*.96);gl_FragColor*=1.-smoothstep(17.,27.,length(p));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`}));m.rotation.y=Math.PI;m.renderOrder=-50;m.frustumCulled=false;S.raiz.add(m);S.solP=new T.Vector3(0,9,22);S.solE=1;
  },
  toque(J,e,S,C,a){t3Toque(J,S,C,a);if(a.tipo==='chuva'){a3dOnda(J,0,S.centro+6,0xffc35a,18,1);a3dFaiscas(J,S.aux.set(0,S.piso+9,S.centro+6),J.leve?14:34,0xffe0a0,3);if(typeof cineImpacto==='function')cineImpacto(J,.6,S.aux,0xffb040);}},
  anima(J,e,S,C,v,a,s){
    const t=C.t,dt=C.dt,id=a?a.idade:9,chu=a&&a.tipo==='chuva';
    const M=t3Dupla(J,e,S,C,v,a,s,{alto:[6.4,15,11.5],pitch0:.03,ritmo:1.1,raiva:.4,
      livre(i,sx,t,p,f,n,c){if(i){p.set(9.2+.3*Math.sin(t*.8),7.6+.5*Math.sin(t*1.1),7.4);f.set(-.12,.93,-.35);n.set(-.25,.15,-1);c(.24+.06*Math.sin(t*1.4));}},   /* a mão de luz fica no ar, aberta */
      chuva(i,sx,F,p,f,n,c,u,id,s,t){if(i){p.lerp(id<0?F.d.set(6.8,17.5+.3*Math.sin(t*30)*s.seg,10):F.d.set(4.5,4.2,1.5),u);f.lerp(id<0?F.d.set(-.1,1,-.1):F.d.set(-.1,-.15,-1),u);n.lerp(id<0?F.d.set(-.2,.1,-1):F.d.set(0,-1,.1),u);return t3mix(c,id<0?.12:.05,u);}return c;},
      cone(i,sx,F,p,f,n,c,u,id,a,t){if(i){p.lerp(id<0?F.d.set(5.6,9.5,8.5):F.d.set(3.4+a.fx*3,6.2,4.8),u);f.lerp(id<0?F.d.set(-.1,.9,-.4):F.d.set(a.fx*.6-.1,.25,-.9),u);n.lerp(F.d.set(a.fx,-.35,-1),u);return t3mix(c,.06,u);}return c;}});
    /* o feixe sai da palma de luz */
    const hR=C.maos.R,de=S.boca||(S.boca=new THREE.Vector3());C.ponto(de,'maoR');de.y+=.4;   /* v1.60: lia um dedo parado sob o chão e o raio saía invisível */
    const fogo=t3Cone(J,S,C,a,s,de,{r:1.35});
    /* o sol: atrás da cabeça; sobe com o braço na chuva e desce no contato */
    const cab=C.ponto(S.aux,'cabeca'),P=S.solP;let x=cab.x*.7,y=cab.y+2.2,z=22,E=1+.04*Math.sin(t*1.3),k=1+.5*s.lev;
    if(chu){const u=id<0?s.lev:1-t3ss(id,.5,2.2);if(id<0){y+=5.5*u;E+=.12*u;k+=.6*u;}else{y=t3mix(y,2.2,t3ss(id,0,.25)*u+0);z=t3mix(z,17,u);E+=.55*u;k+=1.1*u;}}
    if(v.ruge>0){E+=.14*v.ruge;k+=.6*v.ruge;}if(v.quebra){k*=1-.55*v.quebra*(.7+.3*Math.sin(t*19));E-=.10*v.quebra;}
    const w=1-Math.exp(-dt*(chu&&id>=0&&id<.5?12:3));P.x+=(x-P.x)*w;P.y+=(y-P.y)*w;P.z+=(z-P.z)*w;S.solE+=(E-S.solE)*w;S.solK=t3Mola(S.solK??1,k,5,dt);
    const f=v.morto?v.tm:0,ec=v.morto?t3ss(f,.9,2.6):0;S.solM.position.copy(P);S.solM.position.y-=v.morto?9*t3ss(f,1.4,4.2):0;S.solM.scale.setScalar(S.solE*(v.morto?1+.5*t3ss(f,0,.8)*(1-t3ss(f,.8,1.6))-.25*ec:t3ss(v.entra,.5,1.8)));
    const U=S.solU;U.t.value=t;U.k.value=S.solK*(J.retrato&&!v.morto?.72:1)*(v.morto?1+1.6*Math.exp(-Math.pow((f-.7)*4,2)):1);U.apaga.value=ec;const Mt=C.mat.uniforms;Mt.emiK.value=v.morto?Math.max(.0,1+1.2*Math.exp(-Math.pow((f-.7)*4,2))-ec):1;Mt.pedra.value=v.morto?t3ss(f,1.2,3)*.9:0;
  }
};

/* cauda que varre: nasce atrás da borda, do lado de onde vem o golpe, e corre rente ao chão sobre a faixa marcada */
function t3Varre(S,C,mole,c,a,o){ /* o.repouso(P): 8 pontos em descanso */
  const T=THREE,dt=C.dt,id=a?a.idade:9,va=a&&a.varre,alvo=S['cv'+c]||(S['cv'+c]=Array.from({length:8},()=>new T.Vector3())),fil=S['cf'+c]||(S['cf'+c]=Array.from({length:8},()=>new T.Vector3(0,-8,14)));
  /* a cauda descansa de um lado; para varrer do outro, mergulha e reaparece lá */
  const L=S['cl'+c]||(S['cl'+c]={l:o.lado||1});let some=0;if(va&&id<0&&L.l!==a.varre){if(a.k<.16)some=1;else{L.l=a.varre;for(const p of fil){p.x*=-1;p.y=Math.min(p.y,-7);}}}
  o.repouso(alvo,L.l);if(some)for(const p of alvo)p.y-=12;const m=(k,x,y,z,u)=>{const p=alvo[k];p.x+=(x-p.x)*u;p.y+=(y-p.y)*u;p.z+=(z-p.z)*u;};let duro=false;
  if(va){const z=a.z-S.centro,l=va,V=A3_VARREDURA,u=id<0?t3ss(a.k,.04,.62):1-t3ss(id,V+.10,1.35),x=a3PunhoX(a,Math.max(0,id))-(id>V?l*3*t3ss(id,V,.75):0),ap=id<0?1-t3ss(a.k,.78,1):t3ss(id,V+.05,1),y=(o.solo||.95)+5*ap,ch=id>=0&&id<.45?1:.2;
    const rt=id<0&&typeof A3==='object'&&A3&&A3.retrato?1-t3ss(a.k,.70,.96):0,xp=t3mix(x,l*2.9,rt),yp=t3mix(y,6.6,rt);
    m(0,l*10,-7,15,u);m(1,l*13.6,1.4,13.4,u);m(2,t3mix(l*13.6,x,.16),2.3+ap*1.4,t3mix(12.5,z,.34),u);m(3,t3mix(l*13.6,x,.44),2.0+ap*1.8,t3mix(12.5,z,.66),u);m(4,t3mix(l*13.6,x,.74),1.5+ap*2.4,t3mix(12.5,z,.90),u);m(5,xp,yp,z,u);m(6,xp+l*2.4*ch*(1-rt),yp-.1+1.3*rt,z-1.7,u);m(7,xp+l*4.6*ch*(1-rt),yp+.25+ap*(1-rt)+1.6*rt,z-2.2,u);
    duro=id>=0&&id<V+.03||id<0&&a.k>.80;const b=S.bracos[a.mao];b.pulso.set(x,y,z);}
  const w=duro?1:1-Math.exp(-dt*(some?16:va?7.5:3.2));for(const [k,p] of fil.entries())p.lerp(alvo[k],w);
  mole.curva(c,fil,S.aux.set(0,-1,.05),o.esp||1);return fil;
}
/* =====================  TIFÃO  =====================
   Sete dragões nas costas, cada um com humor próprio; a cauda faz a varredura; as garras cravam. */
T3_ATOS.tifao={voz:['fogo',4.5,.30],alto:19,K:2.6,pos:[0,-11.9,13.2],po:0x5a4238,onda:0xff6a2a,racha:[3.0,.62,.05],
  luz:{solC:[2.1,1.75,1.65],solD:[-.55,.7,-.45],ceu:[.10,.11,.17],chao:[.17,.05,.02],contraC:[3.4,1.05,.22],contraD:[.25,.35,.9],emi:[3.3,.72,.08],emi2:[1.5,.17,.012],nevoa:[.14,.035,.012],nevoaY:[.6,-5],golpeC:[2.2,.6,.12],vento:.8},
  monta(J,S,T,C){
    const D=C.B.D;S.nD=J.leve?5:7;const y=D.compS;S.dr=t3Moles(J,S,T,C,'serpente',S.nD,D.nbS,D.compS,{extra:2,pos:[[0,y,0],[0,y+.15,.12]]});S.ca=t3Moles(J,S,T,C,'cauda',1,D.nbC,D.compC);
    S.drg=Array.from({length:S.nD},(_,i)=>({f:i*1.93,bote:2+i*.9,b:0,boca:0,P:Array.from({length:6},()=>new T.Vector3()),F:null,olho:new T.Vector3(0,1,0)}));S.fogo=t3Raio(J,S,T,[1.25,.27,.03],{vel:8});
    C.cadeia(['barba1','barba2','barba3'],{rig:50,am:5,peso:6});for(const l of 'LR')C.cadeia(['cab'+l,'cab'+l+'2'],{rig:150,am:12,peso:2,vento:1.6,f:l==='L'?0:2});
  },
  toque(J,e,S,C,a){t3Toque(J,S,C,a);if(a.tipo==='chuva')for(const d of S.drg){a3dFaiscas(J,S.aux.copy(d.cab||S.nucleo.position),J.leve?3:7,0xff8a3a,2.2);}},
  anima(J,e,S,C,v,a,s){
    const T=THREE,t=C.t,dt=C.dt,R=C.R,id=a?a.idade:9,cr=a&&a.crava,chu=a&&a.tipo==='chuva',cone=a&&a.tipo==='cone',mt=v.morto?v.tm:0,ent=t3ss(v.entra,1.0,2.5);
    t3Dupla(J,e,S,C,v,a,s,{alto:[6.8,14.6,11.6],raiva:.6,ritmo:1.5,cauda:true,apoio:[7.8,7.6],
      chuva(i,sx,F,p,f,n,c,u,id,s,t){p.lerp(F.d.set(sx*10.5,id<0?9.5:3.2,id<0?9:6),u);f.lerp(F.d.set(sx*.35,id<0?.8:-.1,-.6),u);n.lerp(F.d.set(-sx*.4,id<0?.2:-1,-.8),u);return t3mix(c,.42,u);}});
    const de=S.boca||(S.boca=new T.Vector3());C.ponto(de,'mandibula');de.z-=2.6;de.y-=.2;t3Cone(J,S,C,a,s,de,{r:1.7});
    /* dragões: nascem das costas, vigiam heróis diferentes, armam o bote sozinhos e obedecem quando ele ataca */
    const hs=a3dHerois(J),ps=C.ponto(S.aux2||(S.aux2=new T.Vector3()),'peito');
    for(let i=0;i<S.nD;i++){
      const g=S.drg[i],d=i%2?1:-1,q=(i>>1),w=t*(.75+.13*(i%3))+g.f,topo=i===6,P=g.P,H=hs[(i+Math.floor(t*.23+i*.37))%hs.length]||J.h;
      g.bote-=dt;if(g.bote<-1.1)g.bote=3.5+Math.random()*4.5;const bt=g.bote<0&&!a?Math.sin(Math.min(1,-g.bote/1.1)*Math.PI):0,arma=g.bote>0&&g.bote<.9&&!a?1-g.bote/.9:0;
      const bx=ps.x+(topo?0:d*(2.2+1.5*q)),by=ps.y-.6+.5*q,bz=ps.z+2.2,L=topo?[2.2,11.2,2.2]:[[d*9.4,9.6,.4],[d*13.4,5.6,-.4],[d*14.6,1.4,-1.6]][q];
      let x=bx+(topo?L[0]*Math.sin(w*.6):L[0]-d*2.2)+1.0*Math.sin(w),y=by+L[1]+.8*Math.sin(w*1.3+1),z=bz+L[2]-3.2+.8*Math.cos(w*.9);
      if(v.ruge>0){y+=2.2*v.ruge;z-=1.2*v.ruge;}
      if(cr){const u=id<0?s.lev:1-t3ss(id,.35,1.5);if(id<0){y+=1.6*u;z+=2.2*u;x+=d*.8*u;}else{const an=i/S.nD*Math.PI*2,r=(a.r||3.4)+1.9;x=t3mix(x,(a.x+Math.sin(an)*r)*.72+bx*.28,u*.85);y=t3mix(y,5.2+.5*q,u*.85);z=t3mix(z,t3mix(bz,a.z-S.centro+Math.cos(an)*r,.62),u*.85);}}
      if(chu){const u=id<0?s.lev:1-t3ss(id,.4,1.3);y+=(id<0?3.4:-1.5)*u;x+=d*1.2*u*(topo?0:1);z+=(id<0?1.5:-3.5)*u;}
      if(cone){const u=id<0?s.lev:1-t3ss(id,.45,1.2);x=t3mix(x,x*.72+a.fx*3,u);z-=(id<0?-1:2.4)*u;y-=1.2*u*(id<0?0:1);}
      if(a&&a.varre){const u=id<0?s.lev:1-t3ss(id,.4,1.2);y+=1.2*u;x-=a.varre*(id<0?-1:1)*1.8*u;}
      x+=(H.x-x)*(.34*bt-.05*arma);y+=(3.6-y)*.45*bt+.9*arma;z+=((H.z-S.centro)-z)*.42*bt+1.3*arma;
      if(v.quebra>0){y=t3mix(y,by+.6+.5*q,v.quebra);z-=1.6*v.quebra;}
      if(v.morto){const k=t3ss(mt,.3+.18*i,1.6+.18*i);x+=Math.sin(t*11+i)*1.3*(1-k);y=t3mix(y+1.5*Math.sin(t*9+i*2)*(1-k),by-4-q*2,k);z-=2*k;}
      x=t3mix(bx+d*.5,x,ent);y=t3mix(by-5,y,ent);z=t3mix(bz+1,z,ent);
      const S1=Math.sin(w*1.1+.8)*1.1,S2=Math.sin(w*1.1+2.1)*1.3;P[0].set(bx,by-1.4,bz);P[1].set(bx+(topo?.4:d*1.6),by+1.4+.4*q,bz+1.4);P[2].set(t3mix(bx,x,.45)+(topo?S1:d*2.0+S1*.6),t3mix(by,y,.62)+1.6,t3mix(bz,z,.25)+1.5);P[3].set(t3mix(bx,x,.78)+(topo?-S2:d*1.0-S2*.5),y+1.5,t3mix(bz,z,.55)+.6);P[4].set(x,y+.6,z+.9);P[5].set(x+(H.x-x)*.06,y-.35,z-.8);
      if(!g.F)g.F=P.map(p=>p.clone());const k=1-Math.exp(-dt*(a&&id>=0?6.5:bt>0?9:3.6));g.F.forEach((p,j)=>p.lerp(P[j],j?k:1));S.dr.curva(i,g.F,S.aux.set(0,-.55,-1),topo?1.12:1.12-.08*q);
      g.olho.lerp(S.aux.set(H.x,1.2,H.z-S.centro),1-Math.exp(-3*dt));const boca=Math.max(.10+.10*Math.sin(w*2.1),v.ruge,chu||cone?(id<0?.3+.5*a.k:1-t3ss(id,.3,.9)):0,cr&&id>=0?1-t3ss(id,.5,1.2):0,bt*1.1,arma*.5,v.morto?1-t3ss(mt,1,2):0);g.boca=t3Mola(g.boca,Math.min(1,boca),11,dt);const h=S.dr.cabeca(i,g.olho,.62,g.boca);(g.cab||(g.cab=new T.Vector3())).copy(h.position);g.cab.y+=S.piso;g.cab.z+=S.centro;
    }
    /* cauda: espirais meio afundadas na lava, até a hora do corte */
    t3Varre(S,C,S.ca,0,a,{esp:1,repouso:(P,l)=>{const o=Math.sin(t*.5),af=v.morto?6*t3ss(mt,1,3):0;P[0].set(l*3,-8,17);P[1].set(l*11,-2.4+.5*o,19);P[2].set(l*17.5,2.2+.5*o-af,20.5);P[3].set(l*16.5,2.6-.4*o-af,14.6);P[4].set(l*15,.2-af,10.5);P[5].set(l*16,-1.4+.6*o-af,6.6);P[6].set(l*15,.6+.8*Math.sin(t*.9)-af,4.4);P[7].set(l*(16+Math.sin(t*1.1)),3+.9*Math.sin(t*.9+1)-af,3.4);}});
  }
};

/* =====================  ÉQUIDNA  =====================
   Nunca fica parada: desliza de lado sobre o próprio corpo, que dá a volta na arena. A cauda varre, as garras cravam. */
T3_ATOS.equidna={voz:['sombra',6,.30],alto:18,K:2.6,pos:[0,-11.7,13],po:0x6a5a78,onda:0xb87aff,racha:[.75,2.0,.45],nucleoMao:1.6,
  luz:{solC:[1.5,1.45,1.75],solD:[-.5,.75,-.45],ceu:[.10,.075,.16],chao:[.03,.05,.035],contraC:[1.5,.75,2.6],contraD:[.35,.3,.9],emi:[1.0,2.5,.42],emi2:[.45,.12,.95],nevoa:[.055,.032,.085],nevoaY:[.4,-4.6],golpeC:[1.4,.6,2.4],vento:.7},
  monta(J,S,T,C){
    const D=C.B.D;S.ca=t3Moles(J,S,T,C,'cauda',2,D.nbC,D.compC);S.fogo=t3Raio(J,S,T,[.42,1.35,.16],{vel:4.5});
    for(const l of 'LR')C.cadeia(['cab'+l,'cab'+l+'2'],{rig:40,am:4.4,peso:7,vento:2.2,f:l==='L'?0:2});
  },
  toque(J,e,S,C,a){t3Toque(J,S,C,a);if(a.tipo==='chuva')for(const x of [-8,8])a3dPoeira(J,x,S.centro+7,J.leve?10:18,2,{cor:0x7ad05a,sobe:4});},
  anima(J,e,S,C,v,a,s){
    const T=THREE,t=C.t,dt=C.dt,id=a?a.idade:9,mt=v.morto?v.tm:0,H=e.alvo||J.h;v.des=t3Mola(v.des||0,t3lim(H.x*.35,-3,3),.9,dt);const on=Math.sin(t*.9),x=(v.des+1.7*Math.sin(t*.55))*(1-.75*s.firme)*(1-v.quebra);
    const M=t3Dupla(J,e,S,C,v,a,s,{alto:[6.2,14.8,10.8],raiva:.3,ritmo:1.35,cauda:true,apoio:[7.2,7.4],sobe:14,
      corpo(G){G.position.x+=x;G.position.y+=.55*Math.sin(t*1.1)+.9*s.seg;G.position.z+=.7*Math.cos(t*.55)-(a&&a.crava?1.2*s.firme:0);G.rotation.z=.055*on*(1-v.quebra);G.rotation.y+=-.05*Math.cos(t*.55);},
      livre(i,sx,t,p,f,n,c){const w=t*1.1+i*2.4;p.set(x*.8+sx*(7.6+.8*Math.sin(w)),4.6+1.1*Math.sin(w*.9+1),5.2+.8*Math.cos(w));f.set(-sx*.22,-.18+.25*Math.sin(w),-1);n.set(-sx*.35,-1,-.25);c(.30+.22*Math.sin(w*1.3));},
      chuva(i,sx,F,p,f,n,c,u,id,s,t){p.lerp(F.d.set(x+sx*8.2,id<0?14.5+.3*Math.sin(t*28)*s.seg:5,id<0?9.5:3.5),u);f.lerp(F.d.set(sx*.25,id<0?.95:.1,-.5),u);n.lerp(F.d.set(-sx*.5,id<0?.3:-1,-.6),u);return t3mix(c,id<0?.5:.02,u);}});
    const de=S.boca||(S.boca=new T.Vector3());C.ponto(de,'mandibula');de.z-=2.4;t3Cone(J,S,C,a,s,de,{r:1.5});
    if(!v.morto)C.mat.uniforms.pedra.value=0;else C.mat.uniforms.pedra.value=t3ss(mt,1.4,3.2);
    /* corpo de serpente: um laço fecha a arena por fora, outro se amontoa sob ela */
    const de2=t3ss(v.entra,.4,2.2),af=(1-de2)*9+(v.morto?5*t3ss(mt,1.8,4):0),cv=v.morto?Math.sin(t*10)*1.3*(1-t3ss(mt,.6,2.2)):0,esp=1+.03*on;
    t3Varre(S,C,S.ca,0,a,{esp,lado:1,solo:1.05,repouso:(P,l)=>{const w=t*.6,o=k=>.9*Math.sin(w+k*1.1);P[0].set(x*.5,-7,14.5);P[1].set(l*9,-1.6-af+.3*o(1),17.5);P[2].set(l*16+o(2),1.0-af+.4*o(2),14);P[3].set(l*18+o(3),.8-af,7.5);P[4].set(l*15.6+o(4),.4-af+cv,2.2);P[5].set(l*18.2+o(5),-.2-af+cv,-1.6);P[6].set(l*21+o(6),.6-af+.6*o(1)+cv,1.5);P[7].set(l*22+o(7),2.6-af+.9*Math.sin(w*2.2),5);}});
    const Q=t3Pontos(S,'laco',9,P=>{for(let k=0;k<9;k++){const an=k*.92+.18*Math.sin(t*.45+k*.5)+t*.03,r=5.6+.55*k*.5+.5*Math.sin(t*.6+k);P[k].set(x*.7+Math.sin(an)*r*1.25,-1.6+.52*k*.55-af+.35*Math.sin(t*.8+k*1.3)+(k===8?1.4:0),15.6+Math.cos(an)*r*.62);}});
    S.ca.curva(1,Q,S.aux.set(0,-1,.02),.92);
  }
};
/* =====================  ENCÉLADO  =====================
   A montanha que acorda: lento, punhos fechados, grilhões partidos que arrastam e chicoteiam. */
T3_ATOS.encelado={voz:['pesado',6.5,.20],alto:18,K:2.75,pos:[0,-12.9,13.4],po:0x4a3832,onda:0xff7a2a,racha:[3.2,.66,.05],
  luz:{solC:[2.0,1.75,1.65],solD:[-.6,.62,-.5],ceu:[.12,.14,.21],chao:[.10,.045,.03],contraC:[3.2,1.0,.22],contraD:[.3,.4,.9],emi:[3.2,.62,.05],emi2:[1.5,.14,.01],nevoa:[.13,.022,.012],nevoaY:[1.4,-4],golpeC:[2.4,.75,.16],vento:.6},
  monta(J,S,T,C){
    S.fogo=t3Raio(J,S,T,[1.3,.32,.04],{vel:5});S.elos=['L','R'].map((l,i)=>t3Corrente(J,S,T,C,'elo',J.leve?8:11,1.12,{x:i?7:-7,esc:C.K}));
    C.cadeia(['barba1','barba2','barba3'],{rig:60,am:6,peso:7});for(const l of 'LR')C.cadeia(['cab'+l,'cab'+l+'2'],{rig:170,am:13,peso:1,vento:1.6,f:l==='L'?0:2});
    S.quedas=[[-.42,4.95,1.52,.16,3.6],[.36,4.7,1.55,.22,4.6],[.05,4.1,1.5,.12,3],[-1.3,5.7,1.05,.10,3.2],[1.45,5.6,1.0,.12,3.4]].map((p,i)=>{const f=t3Fio(J,S,T,[1.9,.42,.05],{vel:.8+i*.1});f.o.scale.set(p[3],p[4],p[3]);f.p=p;S.raiz.add(f.o);return f;});
  },
  toque(J,e,S,C,a){t3Toque(J,S,C,a);if(a.tipo==='chuva'){a3dTremor(J,1);a3dLascas(J,0,S.centro+9,J.leve?8:18,2.6);}},
  anima(J,e,S,C,v,a,s){
    const T=THREE,t=C.t,dt=C.dt,id=a?a.idade:9,mt=v.morto?v.tm:0;
    const M=t3Dupla(J,e,S,C,v,a,s,{alto:[6.0,15.6,12.4],punho:true,raiva:.8,ritmo:.8,pitch0:.08,apoio:[8.2,7.7],apoioO:{y:1.5,c:.86},
      chuva(i,sx,F,p,f,n,c,u,id,s,t){p.lerp(F.d.set(sx*9.6,id<0?13.5+.35*Math.sin(t*31)*s.seg:1.8,id<0?11:7.2),u);f.lerp(F.d.set(sx*.1,id<0?.9:-.5,-.5),u);n.lerp(F.d.set(-sx*.3,id<0?-.1:-.7,-.8),u);return t3mix(c,1,u);}});
    const de=S.boca||(S.boca=new T.Vector3());C.ponto(de,'mandibula');de.z-=2.6;t3Cone(J,S,C,a,s,de,{r:1.7});
    /* correntes: penduradas no pulso; no corte lateral chicoteiam atrás do punho */
    const px=S._px||(S._px=new T.Vector3());for(let i=0;i<2;i++){const l=i?'R':'L',an=C.ponto(S.aux,'mao'+l);an.y-=.9;px.set(a&&a.varre&&a.mao===i&&id>=0&&id<.5?-a.varre*260:0,a&&a.mao===i&&a.crava&&id>=0&&id<.12?160:0,0);S.elos[i].passa(dt,an,px);}
    /* lava que escorre das fendas do peito */
    for(const f of S.quedas){f.U.t.value+=dt;f.U.k.value=(.55+.35*v.ferida+.5*s.lev)*(v.morto?1-t3ss(mt,1.2,2.6):1);C.R.gp[C.R.i.peito]&&S.aux.set(f.p[0],f.p[1],f.p[2]).sub(C.R.d.peito).applyQuaternion(C.R.gq[C.R.i.peito]).add(C.R.gp[C.R.i.peito]);C.paraArena(f.o.position,S.aux);f.o.position.y-=f.p[4]*.5;f.o.visible=!v.morto||mt<2.6;}
    const U=C.mat.uniforms;U.pedra.value=v.morto?t3ss(mt,1.3,3):0;U.emiK.value=v.morto?1+1.4*Math.exp(-Math.pow((mt-.6)*4,2))-t3ss(mt,1.1,2.8):1;
  }
};
/* =====================  HECATONQUIRO  =====================
   Coro de braços: os dois da frente mandam, os de trás repetem em onda; rochas e correntes nas mãos. */
T3_ATOS.hecatonquiro={voz:['trovao',8,.22],alto:20,K:2.6,pos:[0,-12.1,13.2],po:0x8a86a0,onda:0xa8c0ff,racha:[.9,1.4,3.4],
  luz:{solC:[2.45,2.3,2.25],solD:[-.6,.66,-.45],ceu:[.085,.095,.16],chao:[.045,.04,.065],contraC:[.95,1.0,2.1],contraD:[.3,.45,.85],emi:[1.4,1.9,3.8],emi2:[.35,.32,1.2],nevoa:[.060,.055,.095],nevoaY:[.6,-4.8],golpeC:[1.2,1.5,3],vento:.4},
  monta(J,S,T,C){
    const D=C.B.D,n=S.nB=J.leve?10:16;S.bx=t3Moles(J,S,T,C,'bracox',n,3,1,{repouso:D.bracoR});S.cx=t3Moles(J,S,T,C,'cabx',2,2,1 /* tres irmaos: central + 2 */,{repouso:D.cabR});S.fogo=t3Raio(J,S,T,[.55,.75,1.9],{vel:9});
    S.elos=[t3Corrente(J,S,T,C,'elo',J.leve?7:10,1.0,{x:7,esc:C.K*.9})];S.pedras=t3Pedras(J,S,T,C,'pedra',J.leve?4:7);
    S.bq=Array.from({length:n},(_,i)=>({q:[new T.Quaternion(),new T.Quaternion()],m:new T.Vector3(0,6,14),f:i*2.37,ini:true}));for(const l of 'LR')C.cadeia(['cab'+l,'cab'+l+'2'],{rig:70,am:6,peso:6});C.cadeia(['barba1','barba2','barba3'],{rig:60,am:6,peso:7});
  },
  toque(J,e,S,C,a){t3Toque(J,S,C,a);if(a.tipo==='chuva')a3dTremor(J,.8);},
  anima(J,e,S,C,v,a,s){
    const T=THREE,t=C.t,dt=C.dt,R=C.R,id=a?a.idade:9,cr=a&&a.crava,chu=a&&a.tipo==='chuva',cone=a&&a.tipo==='cone',mt=v.morto?v.tm:0,ent=t3ss(v.entra,1.0,2.6);
    t3Dupla(J,e,S,C,v,a,s,{alto:[6.6,15,11.8],punho:true,raiva:.45,ritmo:.95,apoio:[7.8,7.6],apoioO:{c:.6}});
    const de=S.boca||(S.boca=new T.Vector3());C.ponto(de,'mandibula');de.z-=2.4;t3Cone(J,S,C,a,s,de,{r:1.3});
    /* braços de trás: raiz nas costas, dois ossos resolvidos por alvo da mão */
    const F=S.hx||(S.hx={o:new T.Vector3(),m:new T.Vector3(),w:new T.Vector3(),p:new T.Vector3(),c:new T.Vector3(),q:new T.Quaternion(),y:new T.Vector3(0,1,0),M:new T.Matrix4(),x:new T.Vector3(),z:new T.Vector3(),b:new T.Vector3()}),pi=R.i.peito,D=C.B.D,K=C.K,L1=D.L1*K,L2=D.L2*K;
    /* bracos de tras: muralha em pose unica, um balanco global so (decisao do Alessandro) */
    const marcas=(J.perigos||[]).filter(p=>p.fonte===e),bal=Math.sin(t*.55)*.30,balY=Math.sin(t*.42+1.3)*.22;
    const sobe=(v.ruge>0?1.6*Math.sin(Math.min(1,v.ruge)*1.57):0)-5.0*v.quebra-(v.morto?7*t3ss(mt,.4,1.9):0)
      +(a&&id<0&&(cr||chu)?(chu?1.2:1.6)*t3ss(a.k,.05,.55):0);
    for(let i=0;i<S.nB;i++){
      const g=S.bq[i],d=i%2?1:-1,l=i>>1,n=Math.ceil(S.nB/2),u=l/(n-1),an=t3mix(-.34,1.48,u),esc=(1.16-.24*Math.abs(u-.4))*(.88+.1*((i*7)%3)/2),w=g.f;
      F.o.set(-d*(.55+1.45*Math.cos(an)),4.75+1.55*Math.sin(an),-.95-.30*(i%3)).sub(R.d.peito).applyQuaternion(R.gq[pi]).add(R.gp[pi]);C.paraArena(F.o,F.o);
      const ax=d*Math.cos(an),ay=Math.sin(an),r=(L1+L2)*esc;F.m.set(F.o.x+ax*r*(.88+.05*Math.sin(w))+bal*(.4+.6*u),F.o.y+ay*r*.86+2.2+.7*Math.sin(w*1.2+1)+balY+sobe,F.o.z+1.5-1.6*Math.cos(w*.8)-1.9*(i%3));
      /* v1.60: na parede de braços, cada marca no chão é batida por um punho de verdade: ergue, desce no instante do dano e volta */
      let duro=0;if(l<3&&marcas.length&&i<marcas.length*2){const p=marcas[(d>0?0:1)%marcas.length];if(p&&p.x!=null){const falta=p.falta??((p.prep??p.dur??1)-(p.t||0)),arma=t3ss(falta,1.1,.45),k=t3ss(falta,.30,0);F.m.y+=3.2*arma*(1-k);F.m.z-=1.5*arma*(1-k);if(falta<.30&&falta>-.05){duro=k;g.solta=.55;g.a=(g.a||new T.Vector3()).set(p.x+(l-1)*.5,.9,p.z-S.centro);}}}
      if(g.solta>0){g.solta-=dt;F.m.lerp(g.a,Math.max(duro,Math.min(1,Math.max(0,g.solta)/.3)));}
      if(v.morto){const k=t3ss(mt,.5+l*.16,1.3+l*.16);F.m.y=t3mix(F.m.y+Math.sin(t*12+i)*1.1*(1-k),F.o.y-9,k);}   /* soltam a borda em sequência */
      F.m.y=t3mix(F.o.y-7,F.m.y,ent);g.m.lerp(F.m,g.ini?1:duro>.9?1:1-Math.exp(-dt*9));g.ini=false;
      F.w.subVectors(g.m,F.o);const l1=L1*esc,l2=L2*esc;let D_=F.w.length();const est=Math.max(1,D_/((l1+l2)*.985));F.w.normalize();F.p.set(d*.55,-.75,.35).addScaledVector(F.w,-F.w.x*d*.55+F.w.y*.75-F.w.z*.35).normalize();const a1=l1*est,a2=l2*est,c=t3lim((a1*a1+D_*D_-a2*a2)/(2*a1*D_),-1,1);F.c.copy(F.w).multiplyScalar(c).addScaledVector(F.p,Math.sqrt(1-c*c));
      const posta=(k,pos,dir,sy)=>{const o=S.bx.osso(i,k);F.b.copy(F.p);F.z.copy(F.b).addScaledVector(dir,-F.b.dot(dir)).normalize();F.x.crossVectors(dir,F.z);F.M.makeBasis(F.x,dir,F.z);o.quaternion.setFromRotationMatrix(F.M);o.position.copy(pos);o.scale.set(K*esc,K*esc*sy,K*esc);};
      posta(0,F.o,F.c,est);const co=F.y.copy(F.o).addScaledVector(F.c,a1);F.w.copy(F.o).add(S.aux.subVectors(g.m,F.o));const d2=S.aux.subVectors(F.w,co).normalize();posta(1,co,d2,est);posta(2,F.w,S.aux2?S.aux2.copy(d2):(S.aux2=d2.clone()),1);
      if(i>3&&i-4<S.pedras.n)S.pedras.poe(i-4,F.w,d2,g,a,id,chu,l,dt,t);if(i===S.nB-3)g.punho=(g.punho||new T.Vector3()).copy(F.w);
    }
    if(S.elos[0])S.elos[0].passa(dt,S.bq[S.nB-3].punho||S.aux.set(8,8,14));
    /* os dois irmaos: simetricos, mesmo alvo da central, boca em coro com atraso */
    const H=e.alvo&&!e.alvo.caido?e.alvo:J.h,nc=S.cx.ossos.length/2;for(let i=0;i<nc;i++){const d=i%2?1:-1,e_=.76*K;F.o.set(d*1.85,6.60+.04*Math.sin(t*1.1+d),-.80).sub(R.d.peito).applyQuaternion(R.gq[pi]).add(R.gp[pi]);C.paraArena(F.o,F.o);
      F.w.set(H.x-F.o.x,1.4-F.o.y,H.z-S.centro-F.o.z).normalize();const g=S.cx['g'+i]||(S.cx['g'+i]={o:F.w.clone(),b:0});g.o.lerp(F.w,1-Math.exp(-dt*2.2)).normalize();const boca=Math.max(v.ruge,cone||chu?(id<0?t3ss(a.k-(d>0?.07:0),.2,.7):1-t3ss(id-(d>0?.06:0),.3,.9)):0,.10+.08*Math.sin(t*1.4+d*1.2),v.morto?1-t3ss(mt,1,2):0,v.quebra*.6);g.b=t3Mola(g.b,boca,9,dt);
      F.z.copy(g.o);F.z.y+=.25*g.b-.5*v.quebra;F.z.normalize();F.x.crossVectors(F.y.set(d*.08*Math.sin(t+i),1,0),F.z).normalize();F.y.crossVectors(F.z,F.x);F.M.makeBasis(F.x,F.y,F.z);const o=S.cx.osso(i,0),j=S.cx.osso(i,1);o.quaternion.setFromRotationMatrix(F.M);o.position.copy(F.o);o.scale.setScalar(e_);j.quaternion.setFromAxisAngle(F.b.set(1,0,0),.42*g.b).premultiply(o.quaternion);j.position.fromArray(D.cabR[1]).applyQuaternion(o.quaternion).multiplyScalar(e_).add(o.position);j.scale.copy(o.scale);}
    const U=C.mat.uniforms;U.pedra.value=v.morto?t3ss(mt,1.3,3):0;U.emiK.value=v.morto?1+1.4*Math.exp(-Math.pow((mt-.6)*4,2))-t3ss(mt,1.1,2.8):1;
  }
};
/* rochas nas mãos de trás: na chuva voam em arco e voltam a nascer na palma */
function t3Pedras(J,S,T,C,nome,n){
  S.raiz.remove(C.solta(nome,S.raiz));const m=new T.InstancedMesh(t3Geo(T,C.B.malhas[nome]),C.matS,n);m.frustumCulled=false;S.raiz.add(m);const M=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),ei=new T.Vector3(.4,1,.2).normalize(),st=Array.from({length:n},()=>({k:1,v:null,p:new T.Vector3(),r:0}));
  return {n,m,poe(i,mao,dir,g,a,id,chu,l,dt,t){const x=st[i];if(chu&&id>=.02+l*.07&&id<1&&!x.v&&x.k>.9){x.p.copy(mao);x.v=new T.Vector3((Math.random()-.5)*9-mao.x*.8,7,-13-Math.random()*7);}
    if(x.v){x.v.y-=22*dt;x.p.addScaledVector(x.v,dt);x.r+=dt*6;if(x.p.y<.4){a3dPoeira(J,x.p.x,x.p.z+S.centro,6,1.1);a3dLascas(J,x.p.x,x.p.z+S.centro,J.leve?2:5,1);x.v=null;x.k=0;}else p.copy(x.p);}
    if(!x.v){x.k=Math.min(1,x.k+dt*.45);p.copy(mao).addScaledVector(dir,2.0);x.r+=dt*.1;}q.setFromAxisAngle(ei,x.r+i);m.setMatrixAt(i,M.compose(p,q,s.setScalar(C.K*(.46+.09*(i%3))*t3ss(x.k,.2,1)+.001)));m.instanceMatrix.needsUpdate=true;}};
}
