"""Browser smoke test. Run in the repo root, using a disposable save."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=os.getenv('KLEOS_ENTRY',Path('index.html').resolve().as_uri())+'?semAbertura=1'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files'])
    p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:500]) if 'Shader Error' in m.text else None)
    p.route('https://**/*',lambda r:r.abort())
    p.goto(url,wait_until='domcontentloaded')
    assert p.evaluate("typeof MODELOS_MONSTROS==='undefined'")
    for n in [int(x) for x in os.getenv('TEMPLOS','1,37,12,24,36,48,60,72,84').split(',')]:
        result=p.evaluate("""async n=>{
          const t=performance.now();
          a3dEstado().max=84;
          await iniciarAscensao3D(n,a3dGrupoEscolhido());
          const J=A3;
          if(!J||!J.r)throw Error(document.querySelector('.a3-erro-gpu')?.textContent||'3D indisponível');
          cancelAnimationFrame(J.raf);
          const carga=performance.now()-t;
          if(J.grupoIds.length!==6||!J.terreno.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)))throw Error('grupo/terreno');
          // Uma base não pode invadir a via anterior nem atravessar o piso dos heróis.
          // O piso é linear por lance, então basta conferir todos os vértices.
          const v=new THREE.Vector3();
          for(const s of J.seg.filter(s=>s.t==='escada')){
            const b=s.base,P=b.geometry.attributes.position;
            b.updateWorldMatrix(true,false);
            let inicio=Infinity,fim=-Infinity;
            for(let i=0;i<P.count;i++){
              v.fromBufferAttribute(P,i).applyMatrix4(b.matrixWorld);
              if(!(v.z>=s.z0-.001 && v.z<=s.z1+.001 && v.y<a3dChao(J,v.z)-.01))
                throw Error('base exposta no templo '+n+' em '+v.toArray());
              if(Math.abs(v.z-s.z0)<.001)inicio=Math.max(inicio,v.y);
              if(Math.abs(v.z-s.z1)<.001)fim=Math.max(fim,v.y);
            }
            if(inicio<s.y0-.1 || fim<s.y1-.1)throw Error('base afastada da escada '+s.z0);
          }
          if(n===37)J.auto=true;
          if(n%12===0){
            J.arenas.slice(0,-1).forEach(a=>a.feita=true);
            a3dLevarAoTemplo(J,J.arenas.at(-1));a3dRoteiro(J,true);
            const id=a3Dominio(n).id,S=J.solar;
            if(J.chefeAtual.tipo!==id)throw Error('identidade '+id);
            // v1.50: corpo inteiro esculpido (titas3d.js); sem o arquivo dele, valem os corpos antigos
            if(S.t3){
              const m=S.corpo3d;
              if(S.t3.id!==id||(id!=='kraken'&&(!m.isSkinnedMesh||!m.visible||m.skeleton.bones.length<50))||!S.arena)throw Error('corpo esculpido '+[id,m&&m.type,m&&m.visible,m&&m.skeleton&&m.skeleton.bones.length,!!S.arena]);
              if(!T3_ATOS[id]||!T3_ARENAS[id])throw Error('atuação '+id);
            }else if(n===12){
              if(S.torso.material!==S.forjado)throw Error('material solar');
            }else{
              if(S.forma?.tronco!==A3_FORMAS[id].tronco || !S.torso.material.isShaderMaterial)throw Error('tronco '+id);
              if(J.arteCacada?.corpo && (S.corpoIA?.parent!==S.torso || !S.corpoIA.visible || S.torso.material.visible))throw Error('escultura '+id);
            }
          }
          for(let i=0;i<100;i++)a3dPasso(J,1/30);
          if(n===60&&(J.solar.t3?J.solar.elos?.length!==2||!J.solar.elos.every(c=>c.m.isInstancedMesh&&c.m.instanceMatrix.array.every(Number.isFinite))||!J.solar.bracos.every(b=>b.dedos)
            :J.solar.tema?.atlas!=='encelado'||J.solar.correntes?.count!==16||!J.solar.bracos.every(b=>b.grilhao&&b.dedos)))throw Error('Gigante do Etna');
          const contato=J.cena.getObjectByName('Contato dos heróis');
          if(!contato || contato.count!==6 || !contato.instanceMatrix.array.every(Number.isFinite))throw Error('sombras');
          for(const m of J.terreno){
            const g=m.geometry;
            if(!g.index || !g.attributes.normal.array.every(Number.isFinite))throw Error('normais da encosta');
          }
          for(const h of a3dHerois(J)){
            const g=h.malha.geometry;
            if(g?.attributes.nor0 && !g.attributes.nor0.array.every(Number.isFinite))throw Error('normal da pintura');
          }
          a3dLonge(J);J.r.render(J.cena,J.cam);
          return {carga,chefe:J.chefeAtual?.tipo,drawCalls:J.r.info.render.calls,triangulos:J.r.info.render.triangles};
        }""",n)
        print(n,result,flush=True)
        if os.getenv('CAPTURAS'):
            p.screenshot(path=str(Path(os.environ['CAPTURAS'])/f'templo{n}.jpg'))
        if n==1:
            assert p.evaluate("""()=>{
              const J=A3,h=J.h;
              const e=a3dCriarInimigo(J,'sacerdote',0,h.z+3);
              e.entra=0;e.alvo=h;e.tenaz=5;
              a3dPreparar(J,e,0,-1);
              const g=e.golpe;
              h.x+=.6;a3dPrepIA(J,e);
              if(g.mira.position.x!==h.x)throw Error('mira imóvel');
              e.hp=1;a3dFerir(J,e,100);
              if(e.vivo||g.mira.visible||g.carga.visible||e.golpe)throw Error('aviso após abate');
              const s=a3dCriarInimigo(J,'sacerdote',0,h.z+2);
              const a=a3dCriarInimigo(J,'lobo',1,h.z+2);
              a.entra=s.entra=0;a.hp=1;s.orbePronto=true;
              a3dPreparar(J,s,0,-1);
              if(s.golpe.alvo!==a)throw Error('seleção da cura');
              a3dCancelarGolpe(J,s);
              if(a.hp!==1)throw Error('cura interrompida');
              a3dPreparar(J,s,0,-1);a3dAtaqueIA(J,s);
              if(a.hp!==1+Math.round(.16*a.max)||s.orbePronto)throw Error('cura');
              const nivel=J.nivel;J.nivel=3;
              const elenco=J.inimigos;J.inimigos=[s,a];s.elite=s.orbePronto=true;
              a3dPreparar(J,s,0,-1);a3dCancelarGolpe(J,s);
              if(s.invocou||J.inimigos.length!==2)throw Error('invocação interrompida');
              a3dPreparar(J,s,0,-1);a3dAtaqueIA(J,s);
              if(!s.invocou||!J.inimigos[2]?.invocado)throw Error('invocação');
              s.orbePronto=true;
              if(a3Ritual(J,s)?.tipo==='invocar')throw Error('repetição');
              J.inimigos.push({vivo:true,invocado:true});
              if(a3CabeInvocacao(J))throw Error('limite de crias');
              J.inimigos=elenco;J.nivel=nivel;
              const antes=localStorage.getItem(SAVE_KEY);
              const geo=A3.geoSprite;
              if (!geo?.hasAttribute('position') || !geo._listeners?.dispose?.length) throw Error('sprite sem renderer');
              A3.r.domElement.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
              const ok=!A3&&!geo._listeners.dispose.length&&!!document.querySelector('.a3-erro-gpu')&&localStorage.getItem(SAVE_KEY)===antes;
              closeModal();return ok;
            }""")
        elif n==37:
            assert p.evaluate("a3HidraCarregar()"), 'malha nova da Hidra'
            assert p.evaluate("""()=>{
              const J=A3,v=new THREE.Vector3();
              // v1.50: câmera deitada mais baixa, com horizonte. O líder e o inimigo mais perto nunca saem do quadro.
              const olha=J.cam.getWorldDirection(v).y;
              if(!J.emLuta || J.vista<.8 || olha>-.1 || olha<-.62)throw Error('ângulo de combate '+olha);
              const noQuadro=(x,y,z,m=1)=>{v.set(x,y,z).project(J.cam);return Math.abs(v.x)<m && Math.abs(v.y)<m && Math.abs(v.z)<1;};
              if(!noQuadro(J.h.grp.position.x,J.h.grp.position.y+.9,J.h.grp.position.z,.8))throw Error('líder fora do quadro');
              const perto=a3dMaisPerto(J,6);
              if(perto && !noQuadro(perto.x,perto.y+.6,perto.z))throw Error('inimigo perto fora do quadro');
              const vistos=a3dHerois(J).filter(h=>noQuadro(h.grp.position.x,h.grp.position.y+.9,h.grp.position.z)).length;
              if(vistos<Math.ceil(a3dHerois(J).length*.6))throw Error('grupo fora do quadro: '+vistos);
              const grupo=a3dHerois(J);
              for(const h of grupo){
                const mat=h.malha.material;
                if(mat.transparent || mat.opacity!==1 || !mat.depthWrite)throw Error('corpo translúcido '+h.k);
              }
              // Sobreposição total, com os seis na mesma coordenada. Não deslocar o líder.
              const foco=J.h;
              const copia=grupo.map(()=>({
                x:foco.x,z:foco.z,y:foco.y,
                grp:{position:new THREE.Vector3(foco.x,foco.y+.4,foco.z)},
                aura:{position:new THREE.Vector3()}
              }));
              a3SepararEquipe({...J,h:copia[0]},copia);
              if(copia[0].x!==foco.x||copia[0].z!==foco.z)throw Error('líder deslocado');
              for(let i=1;i<copia.length;i++){
                const h=copia[i],p=h.grp.position;
                if(p.x!==h.x||p.z!==h.z||Math.abs(p.y-h.y-.4)>1e-5 ||
                   h.aura.position.x!==p.x || h.aura.position.z!==p.z)throw Error('pose atrasada');
                for(let j=0;j<i;j++)if(Math.hypot(h.x-copia[j].x,h.z-copia[j].z)<.42)
                  throw Error('formação sobreposta');
              }
              const camera=new THREE.PerspectiveCamera(60,2,.1,100);
              const lod=(altura,antes=false)=>a3LodDistante(camera,new THREE.Vector3(0,0,-10),altura,antes,false,false);
              if(!lod(390)||lod(800)||lod(600)||!lod(600,true))throw Error('LOD e histerese');
              camera.fov=25;camera.updateProjectionMatrix();
              if(lod(390,true))throw Error('LOD durante zoom');
              // A mesma distância em velocidades diferentes mantém a fase dos pés.
              const mob=a3dCriarInimigo(J,'esqueleto',J.h.x,J.h.z+3);
              mob.entra=0;mob.estado='andar';mob.alvo=J.h;
              const passo=(n,dt)=>{
                mob.x=mob.px=J.h.x;mob.pz=mob.z;mob.passo=0;
                for(let i=0;i<n;i++){mob.x+=.6/n;a3dVisualInimigo(J,mob,dt);}
                return mob.passo;
              };
              const fase=passo(9,1/30);
              if(!(fase>0 && Math.abs(fase-passo(36,1/60))<1e-5))throw Error('cadência');
              mob.stun=.3;mob.x+=.08;a3dVisualInimigo(J,mob,1/30);
              if(Math.abs(mob.passo-fase)>1e-5)throw Error('passo durante o recuo');
              for(const tipo of ['lobo','automato','harpia']){
                const e=a3dCriarInimigo(J,tipo,J.h.x,J.h.z+3);
                e.entra=0;e.estado='andar';e.alvo=J.h;
                const M=e.m3;
                if(!M?.rig)throw Error('esqueleto ausente '+tipo);
                M.giro=Math.PI;
                const reagir=x=>{
                  a3dRegistrarImpacto(e,x,0,true,false,false);
                  a3dVisualInimigo(J,e,0);
                  return M.rig.ang.cabeca[1];
                };
                const a=reagir(1),b=reagir(-1);
                if(!(Math.abs(a-b)>.1))throw Error('direção do impacto '+tipo);
                for(let i=0;i<14;i++)a3dVisualInimigo(J,e,1/30);
                if(M.tranco.z!==0)throw Error('recuperação '+tipo);
              }
              for(const chefe of [false,true]){
                const e=a3dCriarInimigo(J,'ciclope',J.h.x,J.h.z+3,{chefe});
                e.entra=0;e.alvo=J.h;e.altSalto=0;
                a3dPreparar(J,e,0,-1);
                const g=e.golpe,M=e.m3;
                if(!g.clava||g.pedra||!M.rig.ponta||!M.m1.isSkinnedMesh)throw Error('clava');
                e.t=g.prep*.65;
                for(let i=0;i<20;i++)a3dVisualInimigo(J,e,1/30);
                M.rig.ponta.getWorldPosition(v);
                if(!(v.y>e.y+e.b.alt))throw Error('clava baixa');
                e.estado='atq';e.t=0;
                a3dVisualInimigo(J,e,1/30);
                M.rig.ponta.getWorldPosition(v);
                if(!(Math.hypot(v.x-g.x,v.z-g.z)<.15*e.b.alt&&Math.abs(v.y-e.y)<.18*e.b.alt))
                  throw Error('clava fora da marca '+[v.x-g.x,v.z-g.z,v.y-e.y]);
                a3dCancelarGolpe(J,e);
                a3dPreparar(J,e,0,-1);
                if(!e.golpe.lateral || !a3dNaArea(e,e.x+1,e.z-2) || a3dNaArea(e,e.x,e.z+1))
                  throw Error('varredura da clava');
                a3dCancelarGolpe(J,e);
              }
              const mn=a3dCriarInimigo(J,'minotauro',J.h.x,J.h.z+7,{sub:true});
              mn.entra=mn.altSalto=0;mn.alvo=J.h;
              const sorte=Math.random;
              try{
                Math.random=()=>.8;
                for(const tipo of ['alto','lateral','pisao']){
                  a3dPreparar(J,mn,0,-1);
                  if(!(mn.golpe.machado===tipo || mn.golpe[tipo]))throw Error('Minotauro '+tipo);
                  mn.t=mn.golpe.prep*.74;
                  a3dVisualInimigo(J,mn,1/30);
                  const a=mn.m3.rig.ang;
                  if(tipo==='alto'&&a.bracoD[0]<1.6 || tipo==='lateral'&&a.peito[1]>-.25 ||
                     tipo==='pisao'&&a.coxaE[0]<.75)throw Error('preparo '+tipo);
                  mn.estado='atq';mn.t=.08;
                  a3dVisualInimigo(J,mn,1/30);
                  if(tipo==='alto'&&a.bracoD[0]>1.2 || tipo==='lateral'&&a.peito[1]<.15 ||
                     tipo==='pisao'&&a.coxaE[0]>.65)throw Error('contato '+tipo);
                  a3dCancelarGolpe(J,mn);
                }
              }finally{Math.random=sorte;}
              a3dPreparar(J,mn,0,-1,true);
              const gChifre=mn.golpe;
              J.h.inv=0;J.h.hp=1e8;mn.atk=10;
              const hp=J.h.hp;
              a3ResolverArea(J,mn,gChifre);
              if(J.h.hp!==hp)throw Error('dano antecipado');
              mn.t=.21;
              const arena=J.arenaFechada;
              J.arenaFechada=null;
              a3PassoChifres(J,mn,gChifre);
              J.arenaFechada=arena;
              const depois=J.h.hp;
              a3ResolverArea(J,mn,gChifre);
              if(!(depois<hp && J.h.hp===depois))throw Error('contato dos chifres '+[hp,depois,J.h.hp,gChifre.ate,gChifre.contatos.size,J.acabou,J.h.caido]);
              a3dCancelarGolpe(J,mn);
              const hidra=a3dCriarInimigo(J,'hidra',J.h.x,J.h.z+5,{chefe:true});
              if(!hidra.m3.viva)throw Error('Hidra antiga no lugar da nova');
              hidra.altSalto=0;hidra.entra=0;
              a3dVisualInimigo(J,hidra,1/30);
              if(hidra.m3.cabecas.length!==7 || !hidra.m3.m1.geometry.attributes.position.array.every(Number.isFinite))
                throw Error('Hidra');
              hidra.alvo=J.h;
              hidra.fase=3;
              for(const tipo of ['centro','trio','veneno','cauda']){
                a3dPreparar(J,hidra,0,-1);
                const g=hidra.golpe,M=hidra.m3;
                if(!(g.mordida===tipo||g[tipo]))throw Error('ciclo '+tipo);
                hidra.t=g.prep*.68;
                a3dVisualInimigo(J,hidra,1/30);
                const abriu=M.cabecas[3].queixo.rotation.x;
                hidra.estado='atq';hidra.t=0;
                a3dVisualInimigo(J,hidra,1/30);
                if(g.mordida && !(M.cabecas[3].queixo.rotation.x<abriu*.4))throw Error('mordida '+tipo);
                if(g.veneno){
                  if(g.n>7)throw Error('duplo disparo');
                  a3dAtaqueIA(J,hidra);
                  a3dPerigos(J,.15);
                  const p=J.perigos.find(p=>p.boca);
                  if(!p?.lancado||!Number.isFinite(p.m.position.y))throw Error('veneno');
                  const origem=p.origem.clone();
                  a3dPerigos(J,.2);
                  if(!origem.equals(p.origem)||p.m.position.distanceTo(origem)<.1)throw Error('trajetória');
                  a3dLimparPerigos(J);
                }
                if(g.cauda && Math.abs(M.cauda.rotation.y)<.5)throw Error('cauda');
                a3dCancelarGolpe(J,hidra);
              }
              J.r.render(J.cena,J.cam);
              sairAscensao3D(true);return true;
            }""")
        elif n==24:
            assert p.evaluate("""()=>{
              const J=A3,e=J.chefeAtual,S=J.solar;
              if(!S.t3||!S.harpe||S.harpe.parent!==S.bracos[1].mao||S.bracos[1].mao!==S.C3.R.o.maoR)throw Error('empunhadura');
              J.intro=J.travessia=null;
              S.janela=null;
              const verificar=(x,y,z)=>{
                a3SolVisual(J,e,1);
                S.harpe.updateWorldMatrix(true,false);
                const p=S.harpe.localToWorld(S.pontaHarpe.clone());
                if(!(Math.hypot(p.x-x,p.y-S.piso-y,p.z-z)<.01))throw Error('ponta fora da marca '+p.toArray());
              };
              for(const lado of [-1,1]){
                e.estado='atq';
                e.golpe={tipo:'linha',varre:lado,mao:1,ceifa:true,z:J.h.z};
                for(const t of [0,.07,.14,.21,.28]){
                  e.t=t;
                  verificar(a3PunhoX(e.golpe,t),.55,J.h.z);
                }
              }
              const g=e.golpe=a3CronosAtaque(J,e,J.h,1,{});
              e.t=0;
              a3SolImpacto(J,e);
              verificar(g.x,.06,g.z);
              e.golpe=null;e.estado='andar';S.janela.t-=.6;
              verificar(g.x,.06,g.z);
              if(!(Math.hypot(S.nucleo.position.x-g.x,S.nucleo.position.z-g.z)<.01))throw Error('núcleo da foice');
              S.janela=null;a3SolVisual(J,e,1);
              // solta devagar: passado o recuo, a foice volta à guarda
              for(let i=0;i<90;i++){J.tempo+=1/30;a3SolVisual(J,e,1);}
              return S.harpeQ.peso===0;
            }""")
            p.evaluate('sairAscensao3D(true)')
        elif n in (12,60):   # titãs de duas mãos
            assert p.evaluate("""()=>{
              const J=A3,e=J.chefeAtual,S=J.solar;
              J.intro=J.travessia=null;S.janela=null;e.quebra=e.stun=e.ruge=0;
              e.estado='atq';
              for(const lado of [-1,1]){
                const mao=lado<0?0:1;
                e.golpe={tipo:'linha',varre:lado,mao,z:J.h.z};
                for(const t of [0,.07,.14,.21,.28]){
                  e.t=t;
                  a3AnimarColosso(J,e);
                  const p=S.bracos[mao].pulso;
                  if(!(Math.abs(p.x-a3PunhoX(e.golpe,t))<.01 && Math.abs(p.z+S.centro-J.h.z)<.01))return false;
                }
              }
              // Conferir os dois punhos no mesmo instante da respiração.
              for(const mao of [0,1]){
                const b=S.bracos[mao],sinal=mao?-1:1;
                S.janela=null;
                e.golpe={tipo:'circulo',mao,x:-2*sinal,z:J.h.z,r:3.4,prep:1,crava:true};
                e.estado='prep';e.t=.57;
                a3AnimarColosso(J,e);
                // antecipação legível: a mão que vai bater sobe acima da cabeça, bem mais alto que a outra
                if(S.t3){for(let i=0;i<20;i++){J.tempo+=1/30;a3AnimarColosso(J,e);}
                  if(!(S.bracos[mao].pulso.y>9&&S.bracos[mao].pulso.y-S.bracos[1-mao].pulso.y>4))throw Error('antecipação '+mao+' '+S.bracos.map(b=>b.pulso.y.toFixed(1)));
                }else if(S.chama.parent!==b.mao || sinal*S.torso.rotation.y<.1)throw Error('antecipação '+mao);
                e.estado='atq';e.t=0;
                a3SolImpacto(J,e);
                a3AnimarColosso(J,e);
                if(!(Math.hypot(b.pulso.x-e.golpe.x,b.pulso.z+S.centro-e.golpe.z)<.001))throw Error('contato '+mao);
                e.t=.18;S.janela.t-=e.t;
                a3AnimarColosso(J,e);
                if(!(Math.hypot(S.nucleo.position.x-e.golpe.x,S.nucleo.position.z-e.golpe.z)<.001))throw Error('núcleo '+mao);
                if(S.elos){   // o grilhão partido balança com o pulso
                  const m=S.elos[mao].m.instanceMatrix.array,antes=m.slice();
                  for(let i=0;i<6;i++){J.tempo+=1/30;a3AnimarColosso(J,e);}
                  if(!m.every(Number.isFinite)||m.slice(0,16).every((v,i)=>v===antes[i]))throw Error('elos');
                }else if(S.correntes){
                  const m=S.correntes.instanceMatrix.array,antes=m.slice();
                  S.atualizarElos(b,J.tempo,0,.12);
                  const ini=mao*128;
                  if(!m.every(Number.isFinite)||m.slice(ini,ini+16).every((v,i)=>v===antes[ini+i]))throw Error('elos');
                }
              }
              return true;
            }""")
            p.evaluate('sairAscensao3D(true)')
        else:   # Tifão, Kraken, Équidna e Hecatonquiro: entram, atacam e morrem sem erro
            assert p.evaluate("""()=>{
              const J=A3,e=J.chefeAtual;for(const h of a3dHerois(J))h.hp=h.max=1e9;
              for(let i=0;i<150;i++)a3dPasso(J,1/30);e.hp=e.max*.5;for(let i=0;i<60;i++)a3dPasso(J,1/30);
              e.invul=0;e.hp=1;for(let i=0;i<300&&!J.acabou;i++){if(e.vivo){e.invul=0;e.hp=1;a3dFerir(J,e,1e6,{forte:true});}a3dPasso(J,1/30);}
              if(e.vivo||!J.venceu)throw Error('fim '+[e.vivo,J.acabou,J.venceu,e.hp,e.invul,J.h.hp]);return true;
            }"""), 'luta inteira'
            p.evaluate('sairAscensao3D(true)')
    assert not errors,errors
    b.close()
