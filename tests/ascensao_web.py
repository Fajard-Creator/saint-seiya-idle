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
    for n in [1,37,12,60]:
        result=p.evaluate("""async n=>{
          const t=performance.now();
          a3dEstado().max=60;
          await iniciarAscensao3D(n,a3dGrupoEscolhido());
          const J=A3;
          if(!J||!J.r)throw Error(document.querySelector('.a3-erro-gpu')?.textContent||'3D indisponível');
          cancelAnimationFrame(J.raf);
          const carga=performance.now()-t;
          if(J.grupoIds.length!==6||!J.terreno.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)))throw Error('grupo/terreno');
          if(n===37)J.auto=true;
          if(n===12||n===60){
            J.arenas.slice(0,-1).forEach(a=>a.feita=true);
            a3dLevarAoTemplo(J,J.arenas.at(-1));a3dRoteiro(J,true);
            if(J.chefeAtual.tipo!==(n===12?'hiperion':'encelado')||J.solar.torso.material!==J.solar.forjado)throw Error('colosso');
          }
          for(let i=0;i<100;i++)a3dPasso(J,1/30);
          if(n===60&&(J.solar.tema?.atlas!=='encelado'||J.solar.correntes?.count!==16||!J.solar.bracos.every(b=>b.grilhao&&b.dedos)))throw Error('Gigante do Etna');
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
              A3.r.domElement.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
              const ok=!A3&&!!document.querySelector('.a3-erro-gpu')&&localStorage.getItem(SAVE_KEY)===antes;
              closeModal();return ok;
            }""")
        elif n==37:
            assert p.evaluate("""()=>{
              const J=A3,v=new THREE.Vector3();
              if(!J.emLuta || J.vista<.8 || J.cam.getWorldDirection(v).y>-.45)
                throw Error('ângulo de combate');
              for(const h of a3dHerois(J)){
                v.copy(h.grp.position);v.y+=.9;v.project(J.cam);
                if(!(Math.abs(v.x)<1 && Math.abs(v.y)<1 && Math.abs(v.z)<1))
                  throw Error('fora do quadro '+h.k);
              }
              sairAscensao3D(true);return true;
            }""")
        else:
            assert p.evaluate("""()=>{
              const J=A3,e=J.chefeAtual,S=J.solar;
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
              return true;
            }""")
            p.evaluate('sairAscensao3D(true)')
    assert not errors,errors
    b.close()
