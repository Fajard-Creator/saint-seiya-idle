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

// Metais em relevo. Pivô no punho, independente da animação da capa.
function a3OrnamentosMar(T,rig){
  function metal(osso,desenhar){
    const pos=[],cores=[],indices=[];
    function haste(aneis){
      const lados=10;
      aneis.forEach(([y,x,z,r,cor],j)=>{
        const base=pos.length/3;
        for(let k=0;k<lados;k++){
          const a=k*Math.PI*2/lados;
          pos.push(x+Math.cos(a)*r,y,z+.72*Math.sin(a)*r);
          cores.push(...new T.Color(cor).convertSRGBToLinear().toArray());
          const u=base+k,v=base+(k+1)%lados;
          if(j)indices.push(u-lados,u,v,v,v-lados,u-lados);
        }
      });
    }
    desenhar(haste);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(cores,3));
    g.setIndex(indices);g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({metalness:.38,roughness:.32,vertexColors:true,side:T.DoubleSide}));
    m.castShadow=true;osso.add(m);
  }
  const prata=0xd1e3e6,aco=0x446075,ouro=0xc79b5e;
  metal(rig.por.arma,h=>{
    h([[-1.32,0,0,.001,prata],[-1.16,0,0,.04,aco],[-1.13,0,0,.025,ouro],
       [-1.07,0,0,.017,prata],[.49,0,0,.019,aco],[.55,0,0,.043,ouro],[.61,0,0,.029,prata]]);
    for(const l of [-1,0,1]){
      const a=l?.94:1.08;
      h([[.54,0,0,.026,aco],[.61,l*.082,0,.027,prata],[.65,l*.122,0,.021,prata],[.7,l*.14,0,.013,aco],
         [a-.17,l*.14,0,.033,prata],[a-.132,l*.145,0,.022,0x2098a6],[a,l*.12,0,.001,0xdcffff]]);
    }
    for(let i=0;i<10;i++){
      const y=-1.09+i*.178;
      h([[y,0,0,.017,aco],[y+.01,0,0,.023,ouro],[y+.025,0,0,.018,prata]]);
    }
  });
  metal(rig.por.cabeca,h=>{
    for(let i=-4;i<=4;i++){
      const k=i/4,z=.028-.11*k*k;
      h([[.174,.019+k*.12,z,.018,aco],[.22,.019+k*.133,z,.022,prata],[.28+.047*Math.cos(i*2),.019+k*.158,z-.015,.002,ouro]]);
    }
  });
}
