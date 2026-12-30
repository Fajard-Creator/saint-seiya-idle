/* =========================================================
   TITÃS DE CORPO INTEIRO (v1.50) — malha esculpida, esqueleto e matéria próprios para cada colosso da Ascensão.
   js/data/titas/<id>.js traz a malha (meshopt), os ossos e as texturas; aqui ficam o leitor, a matéria (luz, fendas que
   acendem com os ferimentos, brilho HDR), o esqueleto com cinemática inversa e as cadeias (barba, capa, serpentes, tentáculos).
   A atuação de cada um está em titas-atos.js e a arena em titas-arena.js. Se algo faltar, a Ascensão usa o corpo antigo.
   ========================================================= */
const T3_CARGA={};
/* o arquivo de um titã é grande: espera mais que o carregador comum antes de desistir */
function t3Script(src){return new Promise((ok,er)=>{const s=document.createElement('script'),v=typeof KLEOS_V==='string'&&KLEOS_V?'?v='+KLEOS_V:'',l=setTimeout(()=>{s.remove();er(new Error('tempo esgotado: '+src));},60000);s.src=src+v;s.onload=()=>{clearTimeout(l);ok();};s.onerror=()=>{clearTimeout(l);er(new Error(src));};document.head.appendChild(s);});}
async function t3Carregar(id){
  if(typeof T3_ATOS==='undefined'||!T3_ATOS[id])return null;
  for(const k in T3_CARGA)if(k!==id)delete T3_CARGA[k];   /* um titã por vez na memória */
  if(!T3_CARGA[id])T3_CARGA[id]=(async()=>{
    if((window.TITA3D_DADOS||{})[id]?.lido)delete window.TITA3D_DADOS[id];
    if(typeof MeshoptDecoder==='undefined')await t3Script('js/vendor/meshopt_decoder.js');
    if(!(window.TITA3D_DADOS||{})[id])await t3Script('js/data/titas/'+id+'.js');
    await MeshoptDecoder.ready;
    const D=window.TITA3D_DADOS[id],malhas={};
    const bytes=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);return a;};
    for(const [k,g] of Object.entries(D.malhas)){
      const v=new Uint8Array(g.n*24),ix=new Uint8Array(g.nf*3*g.ib);
      MeshoptDecoder.decodeVertexBuffer(v,g.n,24,bytes(g.v));MeshoptDecoder.decodeIndexBuffer(ix,g.nf*3,g.ib,bytes(g.i));
      const u16=new Uint16Array(v.buffer),i8=new Int8Array(v.buffer),n=g.n,p=new Float32Array(n*3),no=new Int8Array(n*4),uv=new Uint16Array(n*2),si=new Uint16Array(n*4),sw=new Uint8Array(n*4),e=g.esc/8191;
      for(let i=0;i<n;i++){const a=i*12,b=i*24;
        for(let j=0;j<3;j++){p[i*3+j]=u16[a+j]*e+g.min[j];no[i*4+j]=i8[b+8+j]*3;}
        no[i*4+3]=v[b+11]*8;uv[i*2]=u16[a+6]*16;uv[i*2+1]=u16[a+7]*16;
        for(let j=0;j<4;j++){si[i*4+j]=v[b+16+j];sw[i*4+j]=v[b+20+j]*17;}}
      malhas[k]={p,no,uv,si,sw,ix:g.ib===4?new Uint32Array(ix.buffer):new Uint16Array(ix.buffer)};
    }
    const tex={};
    await Promise.all(Object.entries(D.tex).map(async([k,u])=>{const i=new Image();i.src=u;await i.decode();tex[k]=i;}));
    window.TITA3D_DADOS[id]={lido:1};   /* o texto da malha não fica na memória */
    return {id,ossos:D.ossos,malhas,tex,D:{...D,malhas:null,tex:null}};
  })().catch(e=>{console.warn('Titã 3D indisponível',id,e);T3_CARGA[id]=null;return null;});
  return T3_CARGA[id];
}
/* ---------- geometria: uma malha, ou várias cópias juntas com ossos próprios (serpentes, tentáculos, braços) ---------- */
function t3Geo(T,m,copias){
  const g=new T.BufferGeometry(),n=m.p.length/3,k=copias||1,rep=(a,C,q)=>{if(k===1)return a;const o=new C(a.length*k);for(let i=0;i<k;i++)o.set(a,i*a.length);return o;};
  g.setAttribute('position',new T.BufferAttribute(rep(m.p,Float32Array),3));
  g.setAttribute('normal4',new T.BufferAttribute(rep(m.no,Int8Array),4,true));   /* xyz + quanto o vento mexe */
  g.setAttribute('uv',new T.BufferAttribute(rep(m.uv,Uint16Array),2,true));
  const si=rep(m.si,Uint16Array);if(k>1)for(let c=1;c<k;c++)for(let i=0;i<n*4;i++)si[c*n*4+i]+=c*m.nOssos;
  g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(rep(m.sw,Uint8Array),4,true));
  if(k===1)g.setIndex(new T.BufferAttribute(m.ix,1));
  else{const I=n*k>65535?Uint32Array:Uint16Array,o=new I(m.ix.length*k);for(let c=0;c<k;c++)for(let i=0;i<m.ix.length;i++)o[c*m.ix.length+i]=m.ix[i]+c*n;g.setIndex(new T.BufferAttribute(o,1));}
  return g;
}
/* ---------- matéria ---------- */
const T3_LUZ_PADRAO={solD:[-.62,.62,-.5],solC:[3.1,2.35,1.6],ceu:[.16,.20,.30],chao:[.10,.065,.05],contraD:[.35,.35,1],contraC:[1.5,.9,.45],emi:[3.2,1.5,.35],emi2:[1.2,.35,.05],nevoa:[.10,.075,.06],nevoaY:[1.2,-5.5],vento:.5};
function t3Materia(T,tex,L,o={}){
  L={...T3_LUZ_PADRAO,...L};
  const tx=(i,s)=>{if(!i)return null;let img=i;try{const pesado=(typeof DESEMPENHO==='object'&&DESEMPENHO.movel)&&typeof a3NivelGrafico==='function'&&['alta','ultra'].includes(a3NivelGrafico());if(pesado&&Math.max(i.width,i.height)>512){const c=document.createElement('canvas'),e=512/Math.max(i.width,i.height);c.width=Math.round(i.width*e);c.height=Math.round(i.height*e);c.getContext('2d').drawImage(i,0,0,c.width,c.height);img=c;}}catch(e){}const t=new T.Texture(img);t.anisotropy=4;t.needsUpdate=true;return t;};
  const v3=a=>({value:new T.Vector3(...a)});
  const U={mCor:{value:tx(tex.cor)},mNor:{value:tx(tex.nor)},mMas:{value:tx(tex.mas)},solD:{value:new T.Vector3(...L.solD).normalize()},solC:v3(L.solC),ceu:v3(L.ceu),chao:v3(L.chao),
    contraD:{value:new T.Vector3(...L.contraD).normalize()},contraC:v3(L.contraC),emi:v3(L.emi),emi2:v3(L.emi2),nevoa:v3(L.nevoa),nevoaY:{value:new T.Vector2(...L.nevoaY)},
    t:{value:0},carga:{value:0},ferida:{value:0},emiK:{value:1},vento:{value:L.vento},fim:{value:0},pedra:{value:0},golpe:{value:[0,1,2].map(()=>new T.Vector4(0,-99,0,0))},golpeC:v3(L.golpeC||L.emi),bate:{value:new T.Vector4(0,-99,0,0)}};
  const m=new T.ShaderMaterial({skinning:true,uniforms:U,side:o.duplo?T.DoubleSide:T.FrontSide,extensions:{derivatives:true},defines:{...(o.def||{})},
    vertexShader:`#include <common>
    #include <skinning_pars_vertex>
    uniform float t,vento;attribute vec4 normal4;varying vec3 vW,vN,vR;varying vec2 vU;
    void main(){
      vU=uv;vR=position;vec3 transformed=position,objectNormal=normal4.xyz;float f=clamp(normal4.w*2.,0.,1.)*vento;
      transformed+=f*vec3(sin(t*1.3+position.y*2.1+position.x)*.16+.10*sin(t*2.9+position.y*4.),.05*sin(t*2.1+position.x*3.),.14*sin(t*1.1+position.y*1.7+position.x*1.3));
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <skinning_vertex>
      #ifdef USE_INSTANCING
        mat4 im=modelMatrix*instanceMatrix;
      #else
        mat4 im=modelMatrix;
      #endif
      vec4 w=im*vec4(transformed,1.);vW=w.xyz;vN=mat3(im)*objectNormal;gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader:`uniform sampler2D mCor,mNor,mMas;uniform vec3 solD,solC,ceu,chao,contraD,contraC,emi,emi2,nevoa,golpeC;uniform vec2 nevoaY;uniform vec4 golpe[3];uniform vec4 bate;
    uniform float t,carga,ferida,emiK,fim,pedra,pisoY;varying vec3 vW,vN,vR;varying vec2 vU;
    float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float ru(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){
      vec3 c=texture2D(mCor,vU).rgb,m=texture2D(mNor,vU).rgb,k=texture2D(mMas,vU).rgb;c=pow(c,vec3(2.2));float ao=m.b*m.b*(3.-2.*m.b);ao=mix(ao,m.b,.5);
      #ifdef FIM_AREIA
        float gr=ru(vR*vec3(3.,2.2,3.))*.6+ru(vR*11.)*.4,corte=fim*1.5-.25-(vR.y-3.)*.045;if(fim>0.&&gr<corte)discard;float beira=fim>0.?1.-smoothstep(0.,.10,gr-corte):0.;
      #else
        float beira=0.;
      #endif
      vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(!gl_FrontFacing)N=-N;
      vec3 p1=dFdx(vW),p2=dFdy(vW);vec2 u1=dFdx(vU),u2=dFdy(vU);vec3 q2=cross(p2,N),q1=cross(N,p1),T_=q2*u1.x+q1*u2.x,B_=q2*u1.y+q1*u2.y;float iv=inversesqrt(max(max(dot(T_,T_),dot(B_,B_)),1e-20));
      vec2 nx=m.rg*2.-1.;N=normalize(N*sqrt(max(.05,1.-dot(nx,nx)))+(T_*nx.x+B_*nx.y)*iv*(gl_FrontFacing?1.:-1.));
      c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.62,.62,.66)+.02,pedra);
      float rug=clamp(k.g+.25*pedra,.12,1.),met=k.b*(1.-pedra),nl=dot(N,solD),nv=max(dot(N,V),.02),luz=clamp((nl+.12)/1.12,0.,1.)*smoothstep(.02,.62,ao+.12*nl);
      vec3 amb=mix(chao,ceu,N.y*.5+.5)*ao,dif=c*(1.-met*.92),F0=mix(vec3(.04),c,met);
      vec3 H=normalize(solD+V);float nh=max(dot(N,H),0.),a=rug*rug,d=nh*nh*(a*a-1.)+1.,D=a*a/(3.14159*d*d),vis=.25/mix(nv,1.,a*.5+.1),fr=pow(1.-nv,5.);
      vec3 R=reflect(-V,N);vec3 ref=mix(chao*1.2,ceu*2.6,smoothstep(-.35,.7,R.y))+contraC*.35*pow(max(dot(R,contraD),0.),mix(18.,3.,rug))+solC*.10*pow(max(dot(R,solD),0.),4.);
      vec3 cor=dif*(solC*luz+amb*2.)+F0*solC*min(D*vis,9.)*luz+(F0+(1.-F0)*fr*(1.-rug)*.7)*ref*ao*(1.-.45*rug);
      cor+=contraC*(c*.75+.045)*pow(1.-nv,2.6)*clamp(dot(N,contraD)*.7+.55,0.,1.)*ao;
      /* fendas: as que já vivem acesas e as que abrem com a carga do golpe e os ferimentos */
      float fl=.72+.34*sin(vR.y*2.6-t*1.9+2.2*sin(vR.x*1.7+t*.5)),lim=mix(.66,.26,clamp(ferida,0.,1.)),e=smoothstep(lim,lim+.22,k.r)*(fl+carga*.40)+k.r*k.r*carga*.35;
      cor+=mix(mix(emi2,emi,smoothstep(.25,1.,e)),c*4.2,step(.97,k.b))*e*emiK*(1.-pedra);   /* metal pleno marca olho: brilha na própria cor */
      for(int i=0;i<3;i++){float r=distance(vW,golpe[i].xyz),g=golpe[i].w*exp(-r*r*.42);cor+=golpeC*g*(.10+.5*c+.9*smoothstep(.10,.5,k.r))*(.6+.6*max(dot(N,V),0.));}
      {float r=distance(vW,bate.xyz);cor+=golpeC*bate.w*exp(-r*r*.05)*(c+.03);}
      cor+=emi*beira*1.6;
      float ny=smoothstep(nevoaY.x,nevoaY.y,vW.y-pisoY);cor=mix(cor,nevoa*(1.+.5*carga),ny*.94);
      gl_FragColor=vec4(cor,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`});
  U.pisoY={value:0};m.userData.U=U;return m;
}
/* ---------- esqueleto: todos os ossos nascem sem giro; o descanso é a pose da malha ---------- */
function t3Esqueleto(T,ossos,prefixo){
  const B=ossos.map(([n,p,x])=>{const b=new T.Bone();b.name=n;b.userData={p,d:new T.Vector3(...x)};return b;}),R={B,o:{},d:{},i:{},n:B.length,gq:B.map(()=>new T.Quaternion()),gp:B.map(()=>new T.Vector3())};
  B.forEach((b,i)=>{const p=b.userData.p;b.position.copy(b.userData.d);if(p>=0){b.position.sub(B[p].userData.d);B[p].add(b);}b.userData.r=b.position.clone();R.o[b.name]=b;R.d[b.name]=b.userData.d;R.i[b.name]=i;});
  const q=new T.Quaternion(),e=new T.Euler();
  R.raizes=B.filter(b=>b.userData.p<0);
  /* cinemática direta no espaço do corpo, sem mexer nas matrizes */
  R.fk=(i)=>{if(typeof i==='string')i=R.i[i];const b=B[i],p=b.userData.p;if(p<0){R.gq[i].copy(b.quaternion);R.gp[i].copy(b.position);}else{R.gq[i].copy(R.gq[p]).multiply(b.quaternion);R.gp[i].copy(b.position).applyQuaternion(R.gq[p]).add(R.gp[p]);}};
  R.tudo=()=>{for(let i=0;i<B.length;i++)R.fk(i);};
  R.gira=(n,x,y,z)=>{const b=R.o[n];if(b)b.quaternion.setFromEuler(e.set(x,y,z,'YXZ'));};
  R.global=(n,Q)=>{const i=R.i[n],p=B[i].userData.p;B[i].quaternion.copy(p<0?Q:q.copy(R.gq[p]).invert().multiply(Q));R.fk(i);};
  return R;
}
/* gira de (a,b) para (A,B): a e A são a direção principal; b e B, a direção de apoio */
function t3Base(T){
  const m1=new T.Matrix4(),m2=new T.Matrix4(),q1=new T.Quaternion(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3();
  const base=(m,a,b)=>{x.copy(a).normalize();z.crossVectors(x,b);if(z.lengthSq()<1e-8)z.set(x.y,-x.x,.3).cross(x);z.normalize();y.crossVectors(z,x);return m.makeBasis(x,y,z);};
  return (out,a,b,A,B)=>{base(m1,a,b);q1.setFromRotationMatrix(m1).invert();base(m2,A,B);return out.setFromRotationMatrix(m2).multiply(q1);};
}

/* ---------- corpo em cena: braços com cinemática inversa, mãos de cinco dedos, cadeias com peso ----------
   As medidas de comando são metros da arena (origem no centro do chão, titã olhando para -Z). */
function t3Corpo(J,S,T,B,cfg){
  /* o osso da torção fica exatamente na linha cotovelo-pulso: girar o antebraço não desloca a mão */
  const oss=B.ossos.map(o=>[o[0],o[1],[...o[2]]]),de=n=>oss.find(o=>o[0]===n);for(const l of ['L','R']){const a=de('ante'+l),t=de('torc'+l),m=de('mao'+l);if(a&&t&&m){const d=m[2].map((x,i)=>x-a[2][i]),q=d.reduce((s,x,i)=>s+x*(t[2][i]-a[2][i]),0)/d.reduce((s,x)=>s+x*x,0);t[2]=a[2].map((x,i)=>x+d[i]*q);}}
  const C={B,cfg,K:cfg.K,t:0,dt:0},R=C.R=t3Esqueleto(T,oss),mat=C.mat=t3Materia(T,B.tex,cfg.luz,cfg);
  const G=C.G=new T.Group();G.rotation.order='YXZ';G.rotation.y=Math.PI;G.scale.setScalar(cfg.K);G.position.set(...cfg.pos);S.raiz.add(G);
  const m=B.malhas.corpo;m.nOssos=R.n;const corpo=C.malha=new T.SkinnedMesh(t3Geo(T,m),mat);corpo.name='Titã · '+B.id;corpo.frustumCulled=false;corpo.add(...R.raizes);G.add(corpo);G.updateMatrixWorld(true);
  C.esq=new T.Skeleton(R.B);corpo.bind(C.esq,corpo.matrixWorld);corpo.castShadow=false;
  C.solta=(nome,pai)=>{if(!C.matS){C.matS=mat.clone();C.matS.uniforms={...mat.uniforms,fim:{value:0}};C.matS.skinning=false;}const x=new T.Mesh(t3Geo(T,B.malhas[nome]),C.matS);x.name=nome;x.frustumCulled=false;(pai||G).add(x);return x;};   /* peça sem ossos, com a mesma matéria (no r128 o material com ossos não serve às duas) */
  const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),v1=V(),v2=V(),v3=V(),v4=V(),v5=V(),v6=V(),q1=Q(),q2=Q(),q3=Q(),um=new T.Vector3(1,1,1),base=t3Base(T);
  const inv=Q();C.paraCorpo=(o,p)=>o.copy(p).sub(G.position).applyQuaternion(inv).divideScalar(C.K);C.dirCorpo=(o,d)=>o.copy(d).applyQuaternion(inv);
  C.paraArena=(o,p)=>o.copy(p).multiplyScalar(C.K).applyQuaternion(G.quaternion).add(G.position);C.ponto=(o,n)=>C.paraArena(o,R.gp[R.i[n]]);
  /* mãos */
  C.maos={};
  for(const l of ['L','R'])if(R.o['mao'+l]){
    const d=R.d,mao=d['mao'+l],h={l,s:l==='L'?1:-1,f:V().subVectors(d['d31'+l],mao).normalize(),n:V(),L1:V().subVectors(d['ante'+l],d['braco'+l]).length(),L2:V().subVectors(mao,d['ante'+l]).length(),d1:V().subVectors(d['ante'+l],d['braco'+l]).normalize(),d2:V().subVectors(mao,d['ante'+l]).normalize(),polo:V(),curl:[.3,.3,.3,.3,.3],eixo:V(),palma:V()};
    h.n.crossVectors(h.f,v1.subVectors(d['d51'+l],d['d21'+l])).normalize();if(h.n.dot(v1.subVectors(d['d13'+l],mao))<0)h.n.negate();h.eixo.crossVectors(h.f,h.n).normalize();
    v1.subVectors(mao,d['braco'+l]).normalize();h.polo.subVectors(d['ante'+l],d['braco'+l]);h.polo.addScaledVector(v1,-h.polo.dot(v1)).normalize();
    h.palma.subVectors(d['d31'+l],mao).multiplyScalar(.72).addScaledVector(h.n,.18);
    h.dp=V().subVectors(d['d13'+l],d['d11'+l]).normalize();h.ep=V().crossVectors(h.dp,v1.copy(h.n).multiplyScalar(.6).addScaledVector(v2.subVectors(d['d51'+l],d['d21'+l]).normalize(),.8)).normalize();
    C.maos[l]=h;
  }
  /* braço até o pulso p (arena), dedos apontando para f e palma virada para n (arena); polo: para onde o cotovelo abre */
  C.braco=(l,p,f,n,polo,ombro=0)=>{
    const h=C.maos[l],R_=R,cb='braco'+l,ca='ante'+l,ct='torc'+l,cm='mao'+l;
    C.paraCorpo(v1,p);
    R.fk('clav'+l);R.fk(cb);
    /* a clavícula acompanha o braço que sobe ou avança */
    v2.subVectors(v1,R.gp[R.i[cb]]).normalize();const sobe=Math.max(-.12,Math.min(.55,v2.y*.42+ombro)),av=Math.max(-.2,Math.min(.42,v2.z*.3));
    R.o['clav'+l].quaternion.setFromAxisAngle(v3.set(0,0,1),h.s*sobe).multiply(q1.setFromAxisAngle(v3.set(0,1,0),-h.s*av));R.fk('clav'+l);R.fk(cb);
    const a=R.gp[R.i[cb]],w=v2.subVectors(v1,a),L1=h.L1,L2=h.L2;let D=w.length();const e=Math.max(1,D/((L1+L2)*.988)),l1=L1*e,l2=L2*e;D=Math.max(D,Math.abs(l1-l2)*1.05+.01);w.normalize();
    C.dirCorpo(v3,polo);v3.addScaledVector(w,-v3.dot(w));if(v3.lengthSq()<1e-6)v3.set(0,-1,0).addScaledVector(w,w.y);v3.normalize();
    const c=Math.max(-1,Math.min(1,(l1*l1+D*D-l2*l2)/(2*l1*D))),sn=Math.sqrt(1-c*c);
    v4.copy(w).multiplyScalar(c).addScaledVector(v3,sn);   /* direção do braço */
    const cot=v5.copy(a).addScaledVector(v4,l1),d2=v6.copy(w).multiplyScalar(D).add(a).sub(cot).normalize();
    R.o[ca].position.copy(R.o[ca].userData.r).multiplyScalar(e);R.o[ct].position.copy(R.o[ct].userData.r).multiplyScalar(e);R.o[cm].position.copy(R.o[cm].userData.r).multiplyScalar(e);
    base(q1,h.d1,h.polo,v4,v3);R.global(cb,q1);base(q2,h.d2,h.polo,d2,v3);
    /* mão: a torção se divide pelo antebraço */
    if(f){base(q3,h.f,h.n,C.dirCorpo(C._f||(C._f=V()),f),C.dirCorpo(C._n||(C._n=V()),n));}else q3.copy(q2);
    R.global(ca,q2);const tw=C._q||(C._q=Q());tw.copy(q2).invert().multiply(q3);const pr=tw.x*h.d2.x+tw.y*h.d2.y+tw.z*h.d2.z,ang=2*Math.atan2(pr,tw.w);let an=ang>Math.PI?ang-2*Math.PI:ang<-Math.PI?ang+2*Math.PI:ang;
    R.o[ct].quaternion.setFromAxisAngle(h.d2,an*.6);R.fk(ct);R.global(cm,q3);
  };
  /* dedos: 0 aberto, 1 punho; abre: leque */
  C.dedos=(l,c,abre=0,pol)=>{const h=C.maos[l];for(let i=1;i<=5;i++){const k=Array.isArray(c)?c[i-1]:c,P=i===1;h.curl[i-1]=k;for(let j=1;j<=3;j++){const o=R.o['d'+i+j+l];
    if(P)o.quaternion.setFromAxisAngle(h.ep,(pol??k)*(j===1?.55:.75)-(j===1?.18*abre:0));
    else{o.quaternion.setFromAxisAngle(h.eixo,k*(j===1?1.25:j===2?1.55:1.1)-(j===1?.10*abre:0));if(j===1&&abre)o.quaternion.multiply(q1.setFromAxisAngle(h.n,(i-3.5)*.11*abre));}}}};
  /* cadeias com inércia (barba, cabelo, capa): cada osso persegue o descanso com atraso e peso */
  C.cadeias=[];
  C.cadeia=(nomes,o={})=>{const L=nomes.map((n,i)=>{const j=R.i[n],prox=nomes[i+1],r=V();if(prox)r.subVectors(R.d[prox],R.d[n]);else if(i)r.subVectors(R.d[n],R.d[nomes[i-1]]);else r.set(0,-1,0);return {n,j,r:r.clone().normalize(),L:Math.max(.2,r.length()),p:null,v:V()};});C.cadeias.push({L,rig:o.rig??38,am:o.am??5.5,peso:o.peso??6,vento:o.vento??.8,f:o.f||0});};
  C.balanca=(dt,sopro)=>{const K=C.K;for(const c of C.cadeias)for(let i=0;i<c.L.length;i++){const x=c.L[i],b=R.B[x.j],p=b.userData.p;R.gp[x.j].copy(b.position).applyQuaternion(R.gq[p]).add(R.gp[p]);
    const ca=C.paraArena(v1,R.gp[x.j]),al=v2.copy(x.r).applyQuaternion(R.gq[p]).applyQuaternion(G.quaternion).multiplyScalar(x.L*K).add(ca);
    if(!x.p||x.p.distanceToSquared(al)>400){x.p=al.clone();x.v.set(0,0,0);}
    const n=Math.min(4,Math.ceil(dt/.017)),h=n?dt/n:0;for(let s=0;s<n;s++){v3.subVectors(al,x.p).multiplyScalar(c.rig);v3.y-=c.peso;v3.x+=c.vento*Math.sin(C.t*1.4+i*.9+c.f)*3+(sopro||0);v3.z+=c.vento*Math.cos(C.t*1.1+i*1.3+c.f)*2;x.v.addScaledVector(v3,h).multiplyScalar(Math.exp(-c.am*h));x.p.addScaledVector(x.v,h);
      v4.subVectors(x.p,ca);const d=v4.length()||1;x.p.copy(ca).addScaledVector(v4,x.L*K/d);}
    v4.subVectors(x.p,ca).applyQuaternion(inv).normalize();v5.copy(x.r).applyQuaternion(R.gq[p]);q1.setFromUnitVectors(v5,v4);R.gq[x.j].copy(q1).multiply(R.gq[p]);b.quaternion.copy(q2.copy(R.gq[p]).invert()).multiply(R.gq[x.j]);}};
  C.prepara=()=>{G.updateMatrix();inv.copy(G.quaternion).invert();};
  C.golpes=0;C.ferir=(p,f)=>{const g=mat.uniforms.golpe.value[C.golpes++%3];g.set(p.x,p.y,p.z,f);};
  C.passaLuz=dt=>{const U=mat.uniforms;for(const g of U.golpe.value)g.w*=Math.exp(-dt*7);U.bate.value.w*=Math.exp(-dt*5);U.t.value=C.t;};
  return C;
}
/* membros moles (tentáculo, serpente, cauda): n cópias numa malha só; cada cópia segue uma curva por pontos (metros da arena) */
function t3Moles(J,S,T,C,nome,n,nb,comp,o={}){
  const m=C.B.malhas[nome],ex=o.extra||0,tot=nb+ex,ossos=[],V=()=>new T.Vector3();m.nOssos=tot;for(let i=0;i<m.si.length;i++)if(m.si[i]>=tot)m.si[i]=tot-1;   /* v1.60: a ponta das caudas apontava para um osso que não existe e virava uma vara atravessando a tela */
  for(let c=0;c<n;c++)for(let i=0;i<tot;i++){const b=new T.Bone();b.position.set(...(o.repouso?o.repouso[i]:i<nb?[0,(i+.5)/nb*comp,0]:o.pos[i-nb]));ossos.push(b);}
  const sk=new T.SkinnedMesh(t3Geo(T,m,n),C.mat);sk.name=nome;sk.frustumCulled=false;sk.add(...ossos);S.raiz.add(sk);S.raiz.updateMatrixWorld(true);
  const rel=new T.Matrix4().copy(S.raiz.matrixWorld).invert();const inv=ossos.map(b=>new T.Matrix4().multiplyMatrices(rel,b.matrixWorld).invert());sk.bind(new T.Skeleton(ossos,inv),new T.Matrix4());
  const N=30,am=Array.from({length:N+1},V),ac=new Float32Array(N+1),t=V(),b=V(),x=V(),p=V(),q=V(),M=new T.Matrix4();
  /* P: pontos de controle; barriga: direção para onde o lado de dentro olha; esp: grossura; fim: fração visível (nasce/some) */
  const curva=(c,P,barriga,esp=1,torce=0)=>{const k=P.length-1;let L=0;
    for(let i=0;i<=N;i++){const u=i/N*k,j=Math.min(k-1,u|0),f=u-j,A=P[Math.max(0,j-1)],B=P[j],D=P[j+1],E=P[Math.min(k,j+2)],o=am[i];for(const e of ['x','y','z']){const a=A[e],b_=B[e],c_=D[e],d=E[e];o[e]=b_+.5*f*(c_-a+f*(2*a-5*b_+4*c_-d+f*(3*(b_-c_)+d-a)));}ac[i]=i?(L+=o.distanceTo(am[i-1])):0;}
    let j=0;const em=(s,out)=>{while(j<N-1&&ac[j+1]<s)j++;while(j>0&&ac[j]>s)j--;const f=(s-ac[j])/Math.max(1e-5,ac[j+1]-ac[j]);return out.lerpVectors(am[j],am[j+1],Math.max(-.2,Math.min(1.2,f)));};
    b.copy(barriga);for(let i=0;i<nb;i++){const s=(i+.5)/nb*L;em(s,p);em(Math.min(L,s+L*.022),q);em(Math.max(0,s-L*.022),t);t.subVectors(q,t).normalize();b.addScaledVector(t,-b.dot(t));if(b.lengthSq()<1e-6)b.set(0,1,.01).addScaledVector(t,-t.y);b.normalize();if(torce){b.applyAxisAngle(t,torce);}
      x.crossVectors(t,b);const h=ossos[c*tot+i];M.makeBasis(x,t,b);h.quaternion.setFromRotationMatrix(M);h.position.copy(p);h.scale.setScalar(C.K*esp);}
    fimP.copy(am[N]);fimT.subVectors(am[N],am[N-1]).normalize();fimB.copy(b);fimE=esp;return L;};
  const fimP=V(),fimT=V(),fimB=V();let fimE=1;
  /* cabeça da serpente: segue o fim da curva, vira para o alvo e abre a boca */
  const cabeca=(c,olhar,quanto,boca)=>{const h=ossos[c*tot+nb],j=ossos[c*tot+nb+1];if(!h)return;q.subVectors(olhar,fimP).normalize();t.copy(fimT).lerp(q,quanto).normalize();b.copy(fimB).addScaledVector(t,-fimB.dot(t));if(b.lengthSq()<1e-5)b.set(0,-1,0);b.normalize();x.crossVectors(t,b);M.makeBasis(x,t,b);h.quaternion.setFromRotationMatrix(M);h.position.copy(fimP);h.scale.setScalar(C.K*fimE);
    if(j){j.quaternion.setFromAxisAngle(p.set(1,0,0),.95*boca).premultiply(h.quaternion);p.fromArray(o.pos[1]).sub(q.fromArray(o.pos[0])).applyQuaternion(h.quaternion).multiplyScalar(C.K*fimE);j.position.copy(h.position).add(p);j.scale.copy(h.scale);}return h;};
  return {sk,ossos,curva,cabeca,nb,tot,fimP,osso:(c,i)=>ossos[c*tot+i]};
}
/* corrente com peso: elos instanciados presos a um ponto que se move; o chão da arena a segura */
function t3Corrente(J,S,T,C,nome,n,passo,o={}){
  const g=t3Geo(T,C.B.malhas[nome]);S.raiz.remove(C.solta(nome,S.raiz));const m=new T.InstancedMesh(g,C.matS,n);m.frustumCulled=false;m.name='Corrente';S.raiz.add(m);
  const P=Array.from({length:n+1},(_,i)=>new T.Vector3((o.x||0),4-i*passo,8)),A=P.map(p=>p.clone()),q=new T.Quaternion(),q2=new T.Quaternion(),y=new T.Vector3(0,1,0),d=new T.Vector3(),M=new T.Matrix4(),sc=new T.Vector3(),c=new T.Vector3();let ini=true;
  return {m,P,passa(dt,ancora,puxa){if(ini){ini=false;P.forEach((p,i)=>{p.copy(ancora);p.y-=i*passo;A[i].copy(p);});}
    const k=Math.max(1,Math.min(4,Math.ceil(dt/.017))),h=dt/k;for(let s=0;s<k&&dt>0;s++){for(let i=1;i<=n;i++){const p=P[i],a=A[i];d.subVectors(p,a).multiplyScalar(.985);a.copy(p);p.add(d);p.y-=(o.g||26)*h*h;if(puxa)p.addScaledVector(puxa,h*h*i/n);}
      P[0].copy(ancora);for(let r=0;r<5;r++){for(let i=0;i<n;i++){d.subVectors(P[i+1],P[i]);const L=d.length()||1e-4,e=(L-passo)/L;if(i===0)P[1].addScaledVector(d,-e);else{P[i].addScaledVector(d,e*.5);P[i+1].addScaledVector(d,-e*.5);}}
        for(let i=1;i<=n;i++){const p=P[i];if(p.y<.28&&p.y>-1.6&&Math.hypot(p.x,p.z)<11){p.y=.28;A[i].x+=(p.x-A[i].x)*.25;A[i].z+=(p.z-A[i].z)*.25;}}}}
    for(let i=0;i<n;i++){d.subVectors(P[i+1],P[i]);q.setFromUnitVectors(y,d.normalize());q2.setFromAxisAngle(y,i%2*Math.PI/2+.2);q.multiply(q2);c.lerpVectors(P[i],P[i+1],.5);m.setMatrixAt(i,M.compose(c,q,sc.setScalar(o.esc||1)));}m.instanceMatrix.needsUpdate=true;}};
}
/* mola pesada para números e vetores */
function t3Mola(x,alvo,w,dt){const k=1-Math.exp(-w*dt);return x+(alvo-x)*k;}
