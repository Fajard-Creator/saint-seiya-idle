/* =========================================================
   ARENAS DOS TITÃS (v1.50) — um lugar por titã: piso pintado, borda de pedra, céu vivo e o que se move em volta.
   As peças de cena vêm no arquivo do titã (js/data/titas) e usam a matéria dele; o céu é um plano com até 4 leituras de ruído.
   A arena muda nas trocas de fase (70% e 35%): A.fase corre macia de 0 a 2.
   ========================================================= */
const T3_RUIDO=`float hs(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
  float rd(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  float nv(vec2 p){return rd(p)*.55+rd(p*2.1+7.)*.28+rd(p*4.6-3.)*.17;}
  float raioz(vec2 p,float t,float s){float k=floor(t*1.3+s*7.),l=fract(t*1.3+s*7.),v=step(.62,hs(vec2(k,s)))*exp(-l*7.)*(.6+.4*step(.5,fract(l*9.)));float x=(hs(vec2(k,s+3.))-.5)*90.,d=abs(p.x-x+(rd(vec2(p.y*.35,k))-.5)*13.+(rd(vec2(p.y*1.3,k+4.))-.5)*4.);return v*(1.6/(.35+d)*smoothstep(-8.,14.,p.y)*.55+.12*exp(-d*.05));}`;
function t3Ceu(J,S,T,corpo,o={}){
  const U={t:{value:0},fase:{value:0},carga:{value:0},morte:{value:0}};
  const m=new T.Mesh(new T.PlaneGeometry(210,130),new T.ShaderMaterial({depthWrite:false,fog:false,uniforms:U,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float t,fase,carga,morte;${T3_RUIDO}
    void main(){vec3 c;${corpo}
      gl_FragColor=vec4(max(c,0.),1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`}));m.position.set(0,o.y??9,o.z??62);m.rotation.y=Math.PI;m.renderOrder=-100;m.frustumCulled=false;S.raiz.add(m);return U;
}
/* véus de névoa baixa que passam na frente do corpo e atrás da borda */
function t3Veu(J,S,T,cor,o={}){
  if(!t3Veu.tex){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');let s=11;const al=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<70;i++){const x=40+al()*176,y=44+al()*44,r=14+al()*30,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);}t3Veu.tex=c;}
  const tx=new T.CanvasTexture(t3Veu.tex),L=[],n=J.leve?3:(o.n||6);for(let i=0;i<n;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tx,color:new T.Color(...cor),transparent:true,opacity:o.op??.8,depthWrite:false,fog:false}));m.rotation.y=Math.PI;m.userData={x:(i/(n-1)-.5)*(o.larg||46),v:.35+.3*(i%3),f:i*1.7,z:(o.z??15.5)+(i%3)*2.4,y:(o.y??-3)+(i%2)*1.1,s:(o.tam||19)*(1+.35*(i%2))};m.scale.set(m.userData.s,m.userData.s*.46,1);m.renderOrder=3;S.raiz.add(m);L.push(m);}
  return t=>{for(const m of L){const u=m.userData;m.position.set(u.x+3.5*Math.sin(t*.09*u.v*3+u.f),u.y+.6*Math.sin(t*.23+u.f),u.z);}};
}
/* piso: cor e relevo assados, fendas que acendem, sombra dos heróis */
function t3Piso(J,S,T,tex,o={}){
  const tx=(i,c)=>{const t=new T.Texture(i);t.anisotropy=J.leve?2:4;if(c)t.encoding=T.sRGBEncoding;t.needsUpdate=true;return t;},U={k:{value:.35},corB:{value:new T.Color(...(o.brilho||[2,1,.3]))}};
  const m=new T.MeshStandardMaterial({map:tx(tex.piso,true),normalMap:tx(tex.pisoN),roughness:o.rug??.78,metalness:0,color:new T.Color(...(o.tom||[1,1,1]))});m.normalScale.set(o.relevo??1,o.relevo??1);
  m.onBeforeCompile=sh=>{sh.uniforms.kPiso=U.k;sh.uniforms.corPiso=U.corB;sh.fragmentShader='uniform float kPiso;uniform vec3 corPiso;\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = texture2D\( normalMap, vUv \)\.xyz \* 2\.0 - 1\.0;/g,'vec3 mapN = texture2D( normalMap, vUv ).xyz * 2.0 - 1.0; float bPiso=mapN.z*.5+.5; mapN.z=sqrt(max(.1,1.-dot(mapN.xy,mapN.xy)));')).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=corPiso*bPiso*kPiso;');};
  const d=new T.Mesh(new T.CircleGeometry(o.raio||11.1,72),m);d.rotation.x=-Math.PI/2;d.receiveShadow=true;d.name='Piso do titã';S.raiz.add(d);return U;
}
/* pó, areia, brasa ou espuma no ar */
function t3Poeira(J,S,T,cor,o={}){
  const n=J.leve?(o.n||240)/3|0:(o.n||240),p=new Float32Array(n*3),q=new Float32Array(n);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*(o.larg||46);p[i*3+1]=Math.random();p[i*3+2]=(o.z0??-6)+Math.random()*(o.fundo||34);q[i]=Math.random();}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('q',new T.BufferAttribute(q,1));const U={t:{value:0},cor:{value:new T.Color(...cor)},k:{value:1},alt:{value:o.alt||24},vel:{value:o.vel??.05},tam:{value:o.tam||26}};
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,vertexShader:`attribute float q;uniform float t,alt,vel,tam;varying float a;void main(){float h=fract(position.y+t*vel*(.5+q));vec3 p=vec3(position.x+sin(t*(.3+q*.5)+q*40.)*1.6,-4.+h*alt,position.z+cos(t*.4+q*30.)*1.2);vec4 v=modelViewMatrix*vec4(p,1.);a=smoothstep(0.,.12,h)*smoothstep(1.,.6,h)*(.35+.65*q);gl_PointSize=min(9.,tam*(.4+q)/-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform vec3 cor;uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(cor*k*a*smoothstep(1.,.1,d),1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`}));m.frustumCulled=false;S.raiz.add(m);return U;
}
const T3_ARENAS={};
function t3Arena(J,S,T,e){
  const C=S.C3,A=S.arena={fase:0},F=T3_ARENAS[S.t3.id],K=C.K;if(!F)return;
  J.cena.background=new T.Color(...F.fundo);if(J.cena.fog)J.cena.fog.color.setRGB(...F.nevoa);
  A.piso=t3Piso(J,S,T,S.t3.tex,F.piso);A.ceu=t3Ceu(J,S,T,F.ceu,F.ceuO);A.peca=(n,x=0,y=0,z=0)=>{const m=C.solta(n,S.raiz);m.scale.setScalar(K);m.position.set(x,y,z);return m;};
  if(S.t3.malhas.borda)A.borda=A.peca('borda');
  F.monta(J,S,T,C,A);
  S.passaArena=(J,e,S,C,v,a,s)=>{const alvo=!e.vivo?2.4:(e.fase||1)-1;
    if(alvo>(A.alvo??0)&&e.vivo&&A.alvo!=null)A.troca={t:0,n:alvo};A.alvo=alvo;A.fase=t3Mola(A.fase,alvo,1.1,C.dt);if(A.troca){A.troca.t+=C.dt;if(A.troca.t>3)A.troca=null;}
    const u=A.ceu;u.t.value=C.t;u.fase.value=A.fase;u.carga.value=C.mat.uniforms.carga.value;u.morte.value=v.morto?t3ss(v.tm,1,3.6):0;A.piso.k.value=.18+.55*A.fase+.8*C.mat.uniforms.carga.value*(.3+.35*A.fase);F.passa(J,e,S,C,A,v,a,s,C.dt,C.t);};
}
/* ---------- CRONOS: salão das eras, à deriva na noite do tempo ---------- */
T3_ARENAS.cronos={fundo:[.008,.012,.03],nevoa:[.035,.035,.06],piso:{brilho:[2.6,1.45,.4],tom:[.92,.9,.9]},
  ceu:`vec2 q=p*.022;float v=nv(q*vec2(1.,1.5)+vec2(t*.004,0.)),faixa=exp(-pow((p.y-p.x*.35-6.-14.*(v-.5))*.045,2.)),n2=nv(q*2.6+v*1.4-t*.006);
    c=mix(vec3(.006,.010,.030),vec3(.020,.040,.105),smoothstep(-40.,40.,p.y+20.*v));c+=vec3(.12,.10,.20)*faixa*n2*n2*1.5+vec3(.05,.10,.20)*pow(v,3.)*.9;
    vec2 g=p*.55,i=floor(g),f=fract(g)-.5;float h=hs(i),e=step(.90,h)*smoothstep(.16*(.4+h*h),0.,length(f-(vec2(hs(i+3.),hs(i+5.))-.5)*.6))*(.6+.4*sin(t*(1.+h*3.)+h*40.));c+=vec3(.95,.92,1.1)*e*(.5+2.2*step(.985,h));
    float po=nv(normalize(p-vec2(0.,4.))*2.2+vec2(t*.03*(1.+fase),length(p-vec2(0.,4.))*.05-t*.02)),d=length(p-vec2(0.,6.));c+=vec3(1.,.60,.20)*(.04+.05*fase+.08*carga)*pow(po,2.2)*exp(-abs(d-34.)*.06)*4.;
    float nu=smoothstep(-6.,-28.,p.y+13.*(n2-.5));c=mix(c,mix(vec3(.05,.042,.055),vec3(.20,.115,.05)*(1.+.6*fase),pow(n2,1.7)*1.5),nu*.92);c+=vec3(.8,.42,.12)*exp(-pow((p.y+18.)*.08,2.))*.07*(.5+n2);`,
  monta(J,S,T,C,A){
    A.a=A.peca('anelA',9,7,31);A.a.rotation.set(.12,Math.PI+.28,0);A.b=A.peca('anelB',-15.5,15,37);A.b.rotation.set(-.1,Math.PI-.3,0);
    A.am=A.peca('ampulheta',-16.5,7.5,23);A.am.rotation.set(.05,.4,-.13);
    const P=[];for(let i=0;i<=20;i++){const y=-5.2+i*.52,k=Math.abs(y)/5.2;P.push(new T.Vector2(.28+3.7*Math.sqrt(Math.max(0,Math.sin(Math.PI*Math.min(1,Math.pow(k,.72)))))*(k>.02?1:0),y));}
    const U=A.vidro={t:{value:0},nivel:{value:.6},para:{value:1}};
    const g=new T.Mesh(new T.LatheGeometry(P,28),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:U,vertexShader:'varying vec3 n,v,o;void main(){vec4 w=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;v=cameraPosition-w.xyz;o=position;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 n,v,o;uniform float t,nivel;${T3_RUIDO}
      void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2),r=length(o.xz);float cima=step(0.,o.y)*smoothstep(nivel*4.6+.3,nivel*4.6-.5,o.y),baixo=step(o.y,0.)*smoothstep(-1.2-3.2*nivel,-1.9-3.2*nivel,o.y);float gr=.7+.5*rd(o.xz*5.+vec2(o.y*7.,t*2.));
        vec3 c=vec3(.22,.28,.36)*f*.7+vec3(1.2,.62,.18)*(cima+baixo)*gr*.16+vec3(1.,.6,.2)*f*(cima+baixo)*.22;gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`}));A.am.add(g);g.scale.setScalar(1/C.K);
    A.fio=t3Fio(J,S,T,[2.4,1.35,.42]);A.fio.o.position.set(0,-2.3/C.K,0);A.fio.o.scale.set(.32/C.K,4.8/C.K,.32/C.K);A.am.add(A.fio.o);
    A.cac=[A.peca('cacos',-13,1,13),A.peca('cacos',14,-3,17)];A.cac[1].rotation.y=2.2;
    A.veu=t3Veu(J,S,T,[.10,.075,.065],{y:-3.4,op:.85});A.po=t3Poeira(J,S,T,[1.9,1.05,.34],{n:300,vel:.035});A.gira=0;A.giraV=.05;
  },
  passa(J,e,S,C,A,v,a,s,dt,t){
    /* o relógio trava quando ele ergue a arma e desanda na troca de fase */
    const q=A.troca,alvo=v.morto?0:q?(q.t<.7?0:-2.6):(.05+.10*A.fase)*(a&&a.idade<0&&a.k>.55?.05:1);A.giraV=t3Mola(A.giraV,alvo,q?6:3,dt);A.gira+=A.giraV*dt;
    A.a.rotation.z=A.gira;A.b.rotation.z=-A.gira*1.9+.4;A.b.position.y=15+.7*Math.sin(t*.31);A.am.rotation.z=-.13-.16*A.fase*.5+.02*Math.sin(t*.4);A.am.position.y=7.5+.5*Math.sin(t*.27);
    A.vidro.t.value=t;A.vidro.nivel.value=.25+.65*Math.max(0,e.hp/e.max);A.fio.U.t.value+=dt*(a&&a.idade<0&&a.k>.55?.1:1)*(q&&q.t>.7?-2:1);
    A.cac.forEach((c,i)=>{c.position.y=(i?-3:1)+4.5*Math.min(1,A.fase)+.8*Math.sin(t*.4+i*2);c.rotation.x+=dt*.03*(1+A.fase)*Math.sign(A.giraV||1);c.rotation.z+=dt*.045*Math.sign(A.giraV||1);});
    A.veu(t);A.po.t.value=(A.poT=(A.poT||0)+dt*(q&&q.t<.7?.02:q?-3:1));A.po.k.value=.8+.5*A.fase+C.mat.uniforms.carga.value;
    if(q&&!q.feito&&q.t>.7){q.feito=true;a3dTremor(J,1);for(let i=0;i<4;i++){const an=i*1.57+.6+q.n,r=6.2;t3Rachar(J,S,Math.sin(an)*r,Math.cos(an)*r,3.2,C.cfg.racha);a3dPoeira(J,Math.sin(an)*r,S.centro+Math.cos(an)*r,10,1.5,{cor:0xe0b56a,sobe:2});}a3dOnda(J,0,S.centro+6,0xffd98a,16,1.2);}
  }
};
/* fio que escorre: areia, água, lava ou veneno (cilindro com textura que corre) */
function t3Fio(J,S,T,cor,o={}){
  const U={t:{value:0},cor:{value:new T.Color(...cor)},k:{value:1},vel:{value:o.vel||2.2}},m=new T.Mesh(new T.CylinderGeometry(1,o.boca||1.25,1,10,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:o.normal?T.NormalBlending:T.AdditiveBlending,uniforms:U,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;uniform float t,k,vel;uniform vec3 cor;${T3_RUIDO}
    void main(){float n=rd(vec2(u.x*14.,u.y*5.+t*vel))*.6+rd(vec2(u.x*30.,u.y*11.+t*vel*1.5))*.4,b=smoothstep(0.,.1,u.y)*smoothstep(1.,.9,u.y);gl_FragColor=vec4(cor*k*(.25+1.1*n*n),b*smoothstep(.12,.6,n+.12));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`}));return {o:m,U};
}

/* mar revolto em volta da arena: ondas na malha, espuma nas cristas, na borda e num redemoinho que gira */
function t3Mar(J,S,T,o={}){
  const U={t:{value:0},alt:{value:1},fundo:{value:new T.Color(...(o.fundo||[.006,.030,.036]))},clara:{value:new T.Color(...(o.clara||[.05,.19,.19]))},esp:{value:new T.Color(...(o.esp||[.50,.68,.66]))},luz:{value:0}};
  const nr=J.leve?16:26,na=J.leve?64:100,p=[],ix=[];for(let i=0;i<=nr;i++){const r=9.6+Math.pow(i/nr,1.9)*88;for(let j=0;j<=na;j++){const a=j/na*Math.PI*2;p.push(Math.sin(a)*r,0,Math.cos(a)*r);if(i<nr&&j<na){const k=i*(na+1)+j;ix.push(k,k+na+1,k+1,k+1,k+na+1,k+na+2);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:`uniform float t,alt;varying vec3 w;varying float h;
    float on(vec2 p){float r=length(p),k=smoothstep(9.,17.,r);return (sin(p.x*.23+t*1.05+sin(p.y*.17+t*.4)*1.6)*.62+sin(p.y*.31-t*1.35+p.x*.11)*.48+sin((p.x+p.y)*.52+t*1.9)*.22)*k+sin(atan(p.x,p.y)*3.+r*.45-t*1.2)*.42*(1.-smoothstep(14.,30.,r));}
    void main(){vec3 p=position;h=on(p.xz);p.y+=h*alt;w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float t,alt,luz;uniform vec3 fundo,clara,esp;varying vec3 w;varying float h;${T3_RUIDO}
    void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(n.y<0.)n=-n;float r=length(w.xz),a=atan(w.x,w.z);vec2 q=vec2(a*7.,r*.34-t*.35+a*1.1);float e1=rd(vec2(w.x*.55+t*.5,w.z*.55-t*.3)),e2=rd(q*vec2(1.,1.6)),e3=rd(w.xz*1.9+vec2(-t*.9,t*.7));
      float cr=smoothstep(.25,1.15,h+e1*.7-.25),be=smoothstep(14.2,10.6,r+e2*1.6),f=clamp(cr*smoothstep(.42,.8,e2*.55+e3*.55)+be*smoothstep(.30,.75,e3*.6+e2*.5),0.,1.);
      vec3 c=mix(fundo,clara,clamp(.32+h*.42+.35*(1.-n.y),0.,1.));c+=clara*pow(1.-clamp(dot(n,normalize(cameraPosition-w)),0.,1.),3.)*.9;c=mix(c,esp*(.45+.55*e3),f*.9);c+=esp*luz*(.12+.3*f);c=mix(c,fundo*2.2+clara*.22,smoothstep(24.,88.,r));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`,extensions:{derivatives:true}}));m.frustumCulled=false;m.position.y=o.y??-2.3;S.raiz.add(m);return {m,U};
}
/* chuva em riscos: um punhado de linhas presas à arena */
function t3Chuva(J,S,T,cor,o={}){
  const n=J.leve?90:(o.n||260),p=new Float32Array(n*6),q=new Float32Array(n*4);for(let i=0;i<n;i++){const x=(Math.random()-.5)*44,y=Math.random(),z=-14+Math.random()*40,v=.8+Math.random()*.5;for(let k=0;k<2;k++){p.set([x,y,z],i*6+k*3);q.set([k,v],i*4+k*2);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('q',new T.BufferAttribute(q,2));const U={t:{value:0},cor:{value:new T.Color(...cor)},k:{value:1},vento:{value:o.vento??-3}};
  const m=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,vertexShader:'attribute vec2 q;uniform float t,vento;varying float a;void main(){float h=fract(position.y-t*q.y*1.25);vec3 p=vec3(position.x+(1.-h)*vento,h*26.-2.+q.x*1.5,position.z);p.x-=q.x*vento*.06;a=q.x*.8+.1;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader:`uniform vec3 cor;uniform float k;varying float a;void main(){gl_FragColor=vec4(cor*k*a,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`}));m.frustumCulled=false;S.raiz.add(m);return U;
}
/* ---------- KRAKEN: rochedo no meio da tempestade ---------- */
T3_ARENAS.kraken={fundo:[.008,.022,.026],nevoa:[.016,.052,.058],piso:{brilho:[.18,1.5,1.35],tom:[1,1.05,1.05],rug:.42},
  ceu:`vec2 q=p*vec2(.020,.034);float v=nv(q+vec2(t*.012,0.)),n2=nv(q*2.3+vec2(t*.03,v*2.)),r1=raioz(p,t,1.),r2=raioz(p+vec2(23.,0.),t*.8,5.),rel=r1+r2;
    float nu=smoothstep(.25,.85,v*.6+n2*.5);c=mix(vec3(.004,.016,.020),vec3(.045,.105,.108),nu*nu);c+=vec3(.05,.13,.12)*pow(max(0.,n2-.45),1.5)*2.4;c*=.75+.5*smoothstep(-10.,30.,p.y);
    c+=vec3(.55,1.6,1.25)*(rel*(.9+.8*nu))*(.8+.5*fase);c+=vec3(.05,.14,.13)*exp(-pow((p.y+12.)*.085,2.))*(.7+.5*n2);float ch=rd(vec2(p.x*.9+p.y*.16,p.y*.05+t*3.));c+=vec3(.03,.07,.07)*smoothstep(.72,1.,ch)*smoothstep(-14.,6.,p.y);`,
  monta(J,S,T,C,A){A.mar=t3Mar(J,S,T,{});A.nau=A.peca('navio',-18.5,-.5,24);A.nau.rotation.set(.25,.9,-.35);A.farol=A.peca('farol',18.5,-1,24);A.farol.scale.setScalar(C.K*1.15);A.farol.rotation.z=.12;A.chu=t3Chuva(J,S,T,[.16,.30,.30]);A.veu=t3Veu(J,S,T,[.085,.17,.17],{y:-1.6,op:.6,n:5,z:19});A.nivel=-2.3;},
  passa(J,e,S,C,A,v,a,s,dt,t){
    const q=A.troca;A.nivel=t3Mola(A.nivel,v.morto?-2.8:-2.3+.62*A.fase,.8,dt);const m=A.mar;m.m.position.y=A.nivel+(q?1.1*Math.sin(Math.min(1,q.t/2.4)*Math.PI):0);m.U.t.value=t*(1+.2*A.fase);m.U.alt.value=.85+.28*A.fase+(q?.8*Math.exp(-q.t):0);m.U.luz.value=.12*C.mat.uniforms.carga.value;
    A.nau.position.y=A.nivel+1.6+.6*Math.sin(t*.9)-2.6*Math.max(0,A.fase-1);A.nau.rotation.z=-.35+.10*Math.sin(t*.7)-.5*Math.max(0,A.fase-1);A.nau.rotation.x=.25+.07*Math.sin(t*.53);
    A.farol.rotation.z=.12+.03*Math.sin(t*.6)+.85*Math.min(1,A.fase);A.farol.position.y=-1-3.2*Math.min(1,A.fase);A.chu.t.value=t;A.chu.k.value=.8+.5*A.fase;A.veu(t);
    if(q&&!q.feito&&q.t>.5){q.feito=true;a3dTremor(J,1);a3dOnda(J,0,S.centro+8,0xc8fff6,18,1.4);for(let i=0;i<6;i++){const an=-1.3+i*.52;a3dPoeira(J,Math.sin(an)*10,S.centro+Math.cos(an)*10,J.leve?8:16,2.6,{cor:0xc8fff6,sobe:5});}}
  }
};

/* ---------- HIPÉRION: coroa do sol, planalto de arenito com o céu rasgado de luz ---------- */
T3_ARENAS.hiperion={fundo:[.02,.014,.014],nevoa:[.075,.045,.035],piso:{brilho:[3,1.5,.35],tom:[.95,.9,.86]},
  ceu:`vec2 q=p*vec2(.022,.036);float v=nv(q+vec2(t*.008,0.)),n2=nv(q*2.4+vec2(-t*.012,v*1.6)),d=length(p-vec2(0.,3.)),a=atan(p.y-3.,p.x);
    float nu=smoothstep(.30,.80,v*.55+n2*.5),raio=pow(rd(vec2(cos(a),sin(a))*3.4+t*.03),2.2)*exp(-d*.024)*(.55+.45*fase);c=mix(vec3(.42,.17,.05),vec3(.040,.034,.050),smoothstep(6.,40.,d+12.*n2));
    c=mix(c,vec3(.014,.014,.024)+vec3(.55,.24,.07)*exp(-d*.075)*(1.-nu)*1.6,nu*.92);c+=vec3(1.25,.60,.16)*raio*(1.-.55*nu)*(.55+.8*carga);c+=vec3(.40,.17,.045)*exp(-pow((p.y+15.)*.075,2.))*(.35+.6*n2);c*=1.-.75*morte;`,
  monta(J,S,T,C,A){A.c=A.peca('coroa',0,9,25);A.c.rotation.y=Math.PI;A.p1=A.peca('penhaA',-24,-2,29);A.p2=A.peca('penhaB',23,-3,33);
    A.cac=[A.peca('cacos',-14,3,16),A.peca('cacos',14.5,1,15)];A.cac[1].rotation.y=2;A.veu=t3Veu(J,S,T,[.34,.18,.075],{y:-3.2,op:.7});A.po=t3Poeira(J,S,T,[2.6,1.3,.35],{n:300,vel:.05});},
  passa(J,e,S,C,A,v,a,s,dt,t){const q=A.troca;A.c.position.set(S.solP.x*.8,S.solM.position.y,24.5);A.g=(A.g||0)+dt*(.05+.06*A.fase+(q?1.2*Math.exp(-q.t):0));A.c.rotation.z=A.g;A.c.scale.setScalar(C.K*(.98+.03*Math.sin(t))*S.solM.scale.x);
    A.cac.forEach((c,i)=>{c.position.y=(i?1:3)+3.5*Math.min(1,A.fase)+.8*Math.sin(t*.5+i*2);c.rotation.x+=dt*.05;c.rotation.z+=dt*.06;});A.veu(t);A.po.t.value=t;A.po.k.value=.7+.6*A.fase+C.mat.uniforms.carga.value;
    if(q&&!q.feito&&q.t>.6){q.feito=true;a3dTremor(J,1);a3dOnda(J,0,S.centro+6,0xffc35a,18,1.3);for(let i=0;i<4;i++){const an=i*1.57+.4+q.n,r=6;t3Rachar(J,S,Math.sin(an)*r,Math.cos(an)*r,3.4,C.cfg.racha);a3dFaiscas(J,S.aux.set(Math.sin(an)*r,S.piso+.5,S.centro+Math.cos(an)*r),J.leve?6:14,0xffd98a,2.6);}}}
};
