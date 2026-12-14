// Hipérion emerge do abismo. Coordenadas locais em metros, olhando para -Z.
// Cada segmento móvel usa uma única malha, inclusive as filigranas e as juntas.
function a3Forja(T){
  const pecas=[],I=new T.Matrix4();
  const por=(g,c,x=0,y=0,z=0,rz=0,rx=0,ry=0)=>{
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
    pecas.push({g,m,cor:new T.Color(c)});
  };
  function oval(c,x,y,z,w,h,d,ang=0,n=12){
    por(new T.SphereGeometry(1,n,Math.ceil(n*.63)).scale(w,h,d),c,x,y,z,ang);
  }
  function aro(c,x,y,z,r,d,rx=0,n=36){
    por(new T.TorusGeometry(r,d,5,n),c,x,y,z,0,rx);
  }
  // Nervura de seção losangular variável com aresta central para reflexo.
  function fita(c,pontos,prof=.55){
    const p=[],idx=[];
    for(let i=0;i<pontos.length;i++){
      const [x,y,z,r]=pontos[i],a=pontos[Math.max(0,i-1)],b=pontos[Math.min(pontos.length-1,i+1)];
      const theta=Math.atan2(b[1]-a[1],b[0]-a[0]),dx=Math.sin(theta)*r,dy=-Math.cos(theta)*r;
      p.push(x+dx,y+dy,z,x,y,z-r*prof,x-dx,y-dy,z,x,y,z+r*prof);
      if(i)for(let j=0;j<4;j++){
        const m=4*i+j,k=4*i+(j+1)%4;
        idx.push(m-4,k-4,m,k-4,k,m);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
    pecas.push({g,cor:new T.Color(c),m:I,plano:true});
  }
  function lote(mat,pai){
    const o=new T.Mesh(a3dJuntar(T,pecas),mat);
    pecas.length=0;pai.add(o);return o;
  }
  return {por,oval,aro,fita,lote};
}
function a3Liga(T,S){
  // Luz rasante, reflexos de lava e abrasão em coordenadas da peça.
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{calor:{value:0},golpe:{value:0}},
    vertexShader:`attribute vec3 color;
      varying vec3 co,N,P,L;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;P=p.xyz;L=position;co=color;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 co,N,P,L;uniform float calor,golpe;
    void main(){
      vec3 v=normalize(-P),n=normalize(N);
      if(dot(n,v)<0.)n=-n;
      vec3 l=normalize(vec3(-.63,.77,.29)),h=normalize(v+l);
      float luz=max(0.,dot(l,n)),f=1.-max(0.,dot(n,v));
      float metal=smoothstep(.045,.46,co.r);
      float a=fract(52.982*fract(dot(floor(L.xy*123.+L.z*51.),vec2(.06711,.00584))));
      float r=dot(n,normalize(vec3(.83,.1,.53)));
      vec3 base=sqrt(co)*(.17+.76*luz+.083*a+.118*n.y);
      vec3 fogo=mix(vec3(1.,.38,.068),vec3(1.,.105,.015),calor);
      float brilho=pow(max(0.,dot(n,h)),31.)+pow(max(0.,r),32.)*.5;
      base+=mix(vec3(.22,.20,.26),vec3(1.,.83,.49),metal)*brilho*(.62+.45*a);
      base+=fogo*(pow(f,2.6)*(.72+metal*.85)+max(0.,-n.y)*.18+.16*golpe);
      base+=vec3(.16,.14,.21)*max(0.,n.x)*max(0.,n.y);
      if(co.r>.99&&co.g>.46)base+=fogo*(.95+calor)+vec3(.25,.18,.06);
      gl_FragColor=vec4(base,1.);
    }`
  });
  S.liga=mat;return mat;
}
function a3Colosso(J,S,T){
  const raiz=S.raiz=new T.Group();raiz.position.set(0,S.piso,S.centro);J.cena.add(raiz);
  const {por,oval,aro,fita,lote}=a3Forja(T),mat=a3Liga(T,S);
  const ferro=0x342832,basalto=0x211923,pele=0x704439,ouro=0xb6793a,borda=0xfbc66c,brasa=0xffcf64,
    cobre=0x905027,preto=0x100c14,barba=0x4f2a20;
  const lados=[-1,1],pi=Math.PI;
  // Peitoral de lâminas sobrepostas, gola alta e insígnia da aurora.
  oval(ferro,0,-1.85,.34,5.78,5.4,2.55,0,20);
  oval(pele,0,1,.1,2.24,2.9,1.98);
  for(const d of lados){
    oval(pele,d*2.55,.4,0,3.72,1.79,2.21,-d*.2);
    for(let i=0;i<4;i++){
      const y=-2.7+i*.95,z=-1.67-i*.14;
      oval(i===3?cobre:ferro,d*2.5,y,z,2.84,1.25,.83,d*.26);
      fita(ouro,[[0,y-.87,z-.36,.01],[d*1.5,y-.68,z-.86,.19],[d*3.6,y-.09,z-.84,.19],[d*5.4,y+.85,z-.25,.01]]);
      fita(borda,[[0,y-.8,z-.37,.01],[d*1.5,y-.57,z-.89,.04],[d*3.6,y+.03,z-.88,.05],[d*5.4,y+.85,z-.29,.01]]);
    }
    for(let i=0;i<3;i++){
      const x=d*(5.36+.46*i),y=.73-.62*i;
      oval(ferro,x,y,.15,2.73,1.45,2.68,0,14);
      aro(i?ouro:borda,x,y+.04,.15,2.67,.125,pi/2,24);
      aro(cobre,x,y+.28,.15,2.63,.075,pi/2,24);
    }
    for(let i=0;i<6;i++){
      const x=d*(4.23+i*.59),z=-.74+.09*i;
      fita(i%2?ouro:cobre,[[x,.48,z,.26],[x+d*.26,1.63,z,.49],[x+d*.94,2.54,z+.22,.29],[x+d*1.64,3.48-.19*i,z+.63,0]],1.35);
      fita(borda,[[x,1.26,z-.72,.03],[x+d*.74,2.35,z-.26,.072],[x+d*1.64,3.48-.19*i,z+.63,0]]);
    }
    for(let i=0;i<9;i++){
      const a=.26+i*.21;
      oval(ouro,5.41*d+2.55*d*Math.cos(a),1.12,-2.58*Math.sin(a),.119,.119,.119,0,6);
    }
    for(let i=0;i<10;i++){
      const u=i/9;
      aro(ouro,d*(1.35+3.98*u),-1.24+2.1*u*u,-3.06+.32*u,.21,.062,i%2*.95,10);
    }
  }
  for(const r of [1.07,.84,.47])aro(r===.84?brasa:ouro,0,-.69,-3.1,r,.085);
  por(new T.OctahedronGeometry(.65).scale(.76,1.35,.86),brasa,0,-.69,-3.1);
  S.torso=lote(mat,raiz);
  // Crânio, sobrancelhas, maçãs do rosto e barba esculpida em mechas.
  oval(pele,0,0,0,1.64,2,1.63,0,22);
  oval(pele,0,-.84,-.26,1.35,1.22,1.42);
  oval(barba,0,-1.35,-.87,1.43,1.04,1.02);
  for(const d of lados){
    oval(pele,d*.96,-.35,-1.05,.58,.57,.5,d*.39);
    oval(preto,d*.64,.13,-1.52,.61,.33,.13,d*.22);
    oval(brasa,d*.636,.124,-1.674,.415,.088,.079,d*.24);
    fita(ouro,[[d*.06,.12,-1.64,.03],[d*.42,.34,-1.71,.22],[d*1.03,.54,-1.51,.23],[d*1.55,.64,-.66,.03]]);
    fita(pele,[[d*.24,-.16,-1.58,.01],[d*.82,-.18,-1.58,.11],[d*1.42,.12,-1.05,.02]]);
    fita(cobre,[[d*1.65,.37,-.74,0],[d*1.36,-.21,-1.34,.26],[d*1.14,-1.06,-1.38,.11],[d*1.29,-1.78,-1.25,0]]);
    oval(pele,d*.237,-.48,-1.65,.23,.17,.29);
    oval(preto,d*.21,-.55,-1.92,.081,.048,.035);
    for(let j=0;j<8;j++){
      const x=d*(.09+j*.167),z=-1.98+j*j*.016;
      const ondula=.082*Math.sin(j*4.48);
      for(let i=0;i<3;i++){
        const u=x+(i-1)*.066;
        fita([0xa7612c,0x45251e,0xd98938][(j+i)%3],[[u,-1.08,z-.086,.025],[u*1.1,-1.43,z-.286,.045],
          [u*1.13+ondula,-1.93,z-.336,.054],[u*.9-ondula,-2.32+j*.051,z-.136,.037],
          [u*.87,-3.18+j*.165+ondula,z+.01,0]]);
      }
      fita([barba,0x844321,0x67331e,0xb26e36][j%4],[[x,-.84,z+.18,.05],[x*1.06,-1.36,z,.26],
        [x*1.07+ondula,-1.88,z-.08,.23],[x*.86-ondula,-2.47+j*.05,z+.15,.19],[x*.94,-3.32+j*.171+ondula,z+.02,0]],1.1);
    }
    for(let j=0;j<4;j++)fita(j%2?barba:cobre,[[d*.08,-.58,-1.96,.036],[d*.52,-.69-j*.056,-1.98,.13],
      [d*1.04,-1.01-j*.064,-1.75,.15],[d*1.56,-1.14-j*.12,-1.44,0]]);
    for(let j=0;j<5;j++){
      const x=.44+j*.31;
      fita(j%2?cobre:ouro,[[d*x,.59,-1.38+x*x*.28,.32],[d*(x+.34),1.5,-1.18+x*x*.24,.4],
      [d*(x+.9),2.27,-.56,.21],[d*(x+1.63),3.48-.35*j,.18,0]]);
    }
  }
  fita(pele,[[0,.49,-1.53,.1],[0,-.26,-1.78,.246],[0,-.48,-1.85,.285],[0,-.65,-1.88,.04]],1.24);
  oval(preto,0,-.985,-1.97,.51,.14,.054);
  for(let i=-3;i<=3;i++)oval(0xe2ba86,i*.122,-.945+i*i*-.006,-2.01,.06,.055,.036,0,6);
  for(const y of [.78,1.05,1.35])aro(y===1.05?ferro:ouro,0,y,0,1.65-y*.19,.16,pi/2);
  fita(ouro,[[0,.25,-1.81,0],[0,1.14,-1.62,.56],[0,2.26,-.92,.36],[0,3.46,-.19,0]]);
  por(new T.OctahedronGeometry(.285).scale(.85,1.75,1),brasa,0,1.22,-1.99);
  for(const d of lados)for(let j=0;j<3;j++){
    const x=d*(.48+j*.25);
    fita(j===1?0xffcf69:ouro,[[x,.62,-1.62,.012],[x*1.4,1.17,-1.47,.07],[x*1.83,2.15,-.94,.015]]);
    fita(0xc1702b,[[d*(.42+j*.15),-.11,-1.66,.026],[d*(.71+j*.2),-.3,-1.59,.028],[d*(.85+j*.15),-.57,-1.56,0]]);
  }
  S.cabeca=lote(mat,S.torso);S.cabeca.scale.setScalar(1.16);
  // Crina de metal incandescente em duas camadas móveis.
  S.crina=lados.map(d=>{
    for(let j=0;j<28;j++){
      const y=1.71-j%9*.317,z=-.53+(j%5)*.38,len=1.27+1.25*Math.sin(j*5.2)*.56+(j%3)*.27;
      const pontos=[];
      for(let k=0;k<=12;k++){
        const t=k/12;
        const x=1.14+len*t+.29*Math.sin(t*6.7+j*.13);
        pontos.push([d*x,y+Math.sin(t*5.76+j*.17)*.47-t*t*1.72,z+.62*t+.2*Math.sin(7*t),(.26+j%3*.06)*(1-t*t)]);
      }
      fita([barba,cobre,ouro,0x9a5329,0x69341c][j%5],pontos,1.1);
    }
    return lote(mat,S.cabeca);
  });
  // O eixo local Y de cada segmento vai da articulação proximal à distal.
  S.bracos=lados.map(d=>{
    oval(pele,0,.5,0,1.45,.62,1.48,0,16);
    oval(pele,0,.56,-.73,1.07,.47,1.13);
    for(const y of [.25,.29,.76])por(new T.CylinderGeometry(1.48,1.52,.03,16),ouro,0,y,0);
    const braco=lote(mat,raiz);
    oval(ferro,0,.5,0,1.71,.63,1.71,0,16);
    for(let i=0;i<5;i++){
      const y=.14+i*.18,r=1.92-i*.126;
      por(new T.CylinderGeometry(r-.16,r,.19,12),i%2?cobre:ferro,0,y,0);
      por(new T.CylinderGeometry(r,r+.08,.026,12),ouro,0,y-.08,0);
    }
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      por(new T.OctahedronGeometry(1).scale(.19,.118,.19),i%3?ouro:brasa,1.63*Math.cos(a),.56,1.63*Math.sin(a));
    }
    const ante=lote(mat,raiz);
    oval(ferro,0,.04,.27,1.78,1.22,1.34);
    for(let i=0;i<4;i++){
      const x=d*(i-1.5)*.81,k=i===3?.86:1;
      oval(cobre,x,.17,-.68,.49,.96*k,.8);
      oval(ferro,x,-.62,-.56,.47,.61*k,.78);
      oval(ouro,x,.58,-1.02,.444,.49*k,.47);
      fita(borda,[[x,-.71,-1.33,0],[x,-.02,-1.53,.105],[x,.68,-1.52,0]]);
      oval(ouro,x,-.46,-1.24,.42,.105,.18);
    }
    oval(cobre,-d*1.52,.04,-.59,.55,.96,.63,d*.6);
    oval(ouro,-d*1.75,.32,-.84,.46,.47,.48);
    return {d,braco,ante,mao:lote(mat,raiz),ombro:new T.Vector3(),cotovelo:new T.Vector3(),pulso:new T.Vector3()};
  });
  // O calor dos olhos e das juntas se espalha nas bordas sem pós-processamento.
  const luz=a3dTexBrilho(T,[[0,'#ffffff'],[.13,'#ffb34aaf'],[.42,'#fe4b0b44'],[1,'#ff300000']]);
  const halo=new T.SpriteMaterial({map:luz,color:0xff853d,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
  S.olhos=lados.map(d=>{
    const olho=new T.Sprite(halo);olho.position.set(d*.63,.115,-1.79);
    S.cabeca.add(olho);return olho;
  });
  S.chama=new T.Sprite(halo);S.bracos[0].mao.add(S.chama);S.chama.position.set(0,0,-1.51);
  S.eixo=new T.Vector3(0,1,0);S.dir=new T.Vector3();S.aux=new T.Vector3();
}
function a3Eclipse(J,S,T){
  const {por,aro,fita,lote}=a3Forja(T);
  // Abismo atmosférico. O eclipse está atrás do gigante, no espaço da arena.
  const ceu=new T.Mesh(new T.PlaneGeometry(172,104),new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,uniforms:{t:{value:0},furia:S.liga.uniforms.calor},
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float t,furia;
    float hash(vec2 a){return fract(52.982*fract(dot(a,vec2(.06711,.00584))));}
    float nuvem(vec2 x){
      vec2 i=floor(x),q=fract(x);q=q*q*(3.-2.*q);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),q.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),q.x),q.y);
    }
    void main(){
      float d=length(p),a=atan(p.y,p.x);
      vec2 q=p*vec2(.117,.23)+t*vec2(.036,.015);
      float n=nuvem(q)*.56+nuvem(q*2.3)*.27+nuvem(q*6.7)*.14+nuvem(q*17.)*.08;
      float raio=abs(d-8.6);
      float v=.6+.25*sin(27.*a+t+n*3.)+.14*cos(71.*a-t);
      vec3 sol=mix(vec3(1.,.43,.105),vec3(1.,.161,.025),furia);
      vec3 c=mix(vec3(.045,.025,.068),vec3(.28,.115,.15),n);
      c+=sol*(.19+1.4*n*n)*exp(-.059*abs(p.y+6.));
      c+=sol*(1.4*v+n)*exp(-.21*raio);
      c*=.12+.88*smoothstep(8.25,8.65,d);
      c+=vec3(1.,.86,.51)*exp(-4.*raio);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  S.ceu=ceu;ceu.renderOrder=-100;ceu.position.set(0,9.4,34);S.raiz.add(ceu);
  const tau=Math.PI*2;
  for(const r of [5.45,5.7,6.08])aro(r===5.7?0xffc674:0xad6221,0,0,0,r,.055,0,84);
  for(let i=0;i<80;i++){
    const a=i*tau/80,r=i%5===0?9.5:i%2?6.61:7.34;
    const p=(l,w)=>[Math.cos(a)*l,Math.sin(a)*l,0,w];
    fita(i%5?0xa8521c:0xffd489,[p(5.46,0),p(6.11,.137),p(r,0)]);
  }
  S.halo=lote(S.liga,S.raiz);S.halo.position.set(0,6.23,16);
  for(let i=0;i<56;i++){
    const x=(i%2?1:-1)*(10+((i*37)%24)),y=-7+(i*53%23),z=6+i*31%22;
    const w=.19+i%8*.152;
    por(new T.DodecahedronGeometry(w).scale(.73,1.8,.85),i%2?0x271929:0x35202a,x,y-7,z,i*.47,i*1.7);
  }
  S.rochas=lote(S.liga,S.raiz);
  const pts=new Float32Array(3*(J.leve?90:370));
  for(let i=0;i<pts.length;i+=3){pts[i]=Math.sin(i*19.91)*21;pts[i+1]=(i*13.629)%20-5;pts[i+2]=Math.cos(i*17.9)*9+11;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pts,3));
  S.cinzas=new T.Points(g,new T.PointsMaterial({color:0xffad47,size:.079,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  S.raiz.add(S.cinzas);
  const raio=new T.Group();S.raiz.add(raio);S.raio=raio;
  for(let i=0;i<3;i++){
    const m=new T.Mesh(new T.CylinderGeometry(.09+i*.21,.18+i*.2,1,9),
      new T.MeshBasicMaterial({color:i?0xff5710:0xffedaa,blending:T.AdditiveBlending,transparent:true,opacity:i?.32/i:1,depthWrite:false}));
    raio.add(m);
  }
  // Marca de fratura reutilizada a cada impacto.
  for(let i=0;i<19;i++){
    const a=i*2.4,r=1.8+i%6*.38;
    const p=(l,u,w)=>[Math.cos(a+u)*l,Math.sin(a+u)*l,0,w];
    fita(0xffbe4c,[p(.15,0,.012),p(r*.42,.13,.07),p(r*.62,-.04,.028),p(r*.83,.05,.039),p(r,0,0)]);
  }
  S.fenda=lote(new T.MeshBasicMaterial({color:0xff8228,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),S.raiz);
  S.fenda.rotation.x=-Math.PI/2;S.fenda.visible=false;
}
function a3Segmento(S,m,a,b){
  m.position.copy(a);
  const dir=S.dir.subVectors(b,a);
  m.scale.y=dir.length();m.quaternion.setFromUnitVectors(S.eixo,dir.normalize());
}
function a3SolImpacto(J,e){
  const S=J.solar,g=e.golpe;
  if(g.tipo!=='circulo')return;
  S.impacto=J.tempo;
  S.fenda.visible=true;S.fenda.position.set(g.x,.033,g.z-S.centro);
  a3dLascas(J,g.x,g.z,J.leve?7:15,1.6);
  a3dPoeira(J,g.x,g.z,15,1.4);
  a3dOnda(J,g.x,g.z,0xff7925,g.r*1.45,.56);
  a3dTremor(J,J.sutil?.12:.84);
}
function a3AnimarColosso(J,e){
  const S=J.solar,t=J.tempo,g=e.golpe,prep=e.estado==='prep',atq=e.estado==='atq';
  const suave=THREE.MathUtils.smoothstep;
  const k=prep?e.t/g.prep:atq?1:0,ret=atq?suave(e.t,.095,.4):0;
  const golpe=g?.tipo==='circulo',raio=g?.tipo==='cone',chuva=g?.tipo==='chuva';
  const levanta=suave(k,0,.58)*(1-ret),bate=golpe?suave(k,.69,1)*(1-ret):0;
  const braco=levanta-bate;
  const quedas=e.vivo?0:suave(e.t,.04,.73);
  const quebra=suave(e.quebra,0,.38)*suave(3-e.quebra,0,.27);
  const intro=J.intro&&!J.travessia?1-suave(J.intro.t,0,1.35):0;
  const respiro=Math.sin(t*1.72),poder=raio?levanta:0;
  const x=J.h.x*.092+.24*Math.sin(t*.75)-bate*.8;
  const y=4.15+.17*respiro-1.7*quebra-1.5*bate+braco*.76-intro*3;
  const z=11.65-2.4*bate-1.27*poder+e.flash*.24;
  S.torso.visible=quedas<1;
  for(const b of S.bracos)b.mao.visible=b.ante.visible=b.braco.visible=quedas<1;
  S.torso.position.set(x,y-15*quedas,z);S.torso.rotation.set(.08*levanta-.26*bate,.19*braco-.13*bate,.093*braco);
  S.cabeca.position.set(0,2.94+.09*respiro,-1.58-.59*poder);
  S.cabeca.rotation.set(-.22-.17*quebra+.14*braco+e.flash*.074+.51*quedas,-.043*J.h.x-.18*braco,.043*Math.sin(t*1.5));
  S.liga.uniforms.calor.value=Math.min(1,(e.fase-1)*.29+levanta*.52);
  S.liga.uniforms.golpe.value=e.flash;
  const intensidade=.95+levanta*.8+e.fase*.12;
  for(const o of S.olhos)o.scale.set(intensidade*1.6,intensidade*.82,1);
  S.chama.scale.setScalar(levanta*(5+Math.sin(t*12)*.39));
  S.ceu.material.uniforms.t.value=t;
  S.halo.rotation.z=t*.032;S.rochas.position.y=.32*Math.sin(t*.8)-2.4;
  S.cinzas.position.y=1.7*Math.sin(t*.45);S.cinzas.rotation.y=t*.081;
  S.fenda.material.opacity=Math.max(0,1-(t-(S.impacto??-8))*.43);
  S.fenda.visible=S.fenda.material.opacity>0;
  for(let i=0;i<2;i++){
    S.crina[i].rotation.z=(i?1:-1)*(.076*Math.sin(t*2.3+i)+.19*levanta);
    const b=S.bracos[i],d=b.d;
    b.ombro.set(5.78*d,.06,0).applyQuaternion(S.torso.quaternion).add(S.torso.position);
    const p=b.pulso;
    if(i){
      // A mão de apoio sustenta o núcleo. O alvo fica junto aos nós dos dedos.
      p.set(0,1.18+.055*respiro+e.flash*.09,S.z-S.centro+1.46);
      b.cotovelo.set(9.9,1.07+.26*respiro,6.78);
      b.mao.rotation.z=.035*respiro;
      S.nucleo.position.set(0,S.piso+p.y+.38,S.z-.12);
    }else{
      const repouso=-6.92+.36*Math.sin(t);
      p.set(repouso+.75*braco,2.77+.21*respiro+braco*(chuva?7.9:5.87),3.4+1.04*braco);
      if(golpe)p.lerp(S.aux.set(g.x,1.17,g.z-S.centro),bate);
      b.mao.rotation.set(.22*braco,.28*(1-bate),-.49*braco);
      b.cotovelo.set(-11.28+.34*braco,1.88+braco*3.1,9.75);
      if(golpe)b.cotovelo.lerp(S.aux.set((p.x+b.ombro.x)*.5-3.7,3.82,(p.z+b.ombro.z)*.5+1.43),bate);
    }
    p.y-=15*quedas;b.cotovelo.y-=15*quedas;
    b.mao.position.copy(p);
    a3Segmento(S,b.braco,b.ombro,b.cotovelo);a3Segmento(S,b.ante,b.cotovelo,p);
  }
  S.raio.visible=raio&&(prep&&k>.5||atq);
  if(S.raio.visible){
    const a=S.aux.set(x,y+2.9,z-2.45),r=atq?9:1.5;
    const alvo=S.bracos[1].pulso;
    const fim=S.fimRaio||(S.fimRaio=new THREE.Vector3());
    fim.set(alvo.x+g.fx*r,.24,alvo.z-1.46+g.fz*r);
    a3Segmento(S,S.raio,a,fim);S.raio.position.lerp(fim,.5);
    S.raio.scale.x=S.raio.scale.z=atq?1.75*(1-ret):.19+.53*k;
  }
}
