"""Browser smoke test. Run in the repo root, using a disposable save."""
import os
import base64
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
    for n in map(int,os.getenv('TEMPLOS','12 24 36 48 60 72 84').split()):
        print(n,p.evaluate("""async n=>{
          a3dEstado().max=84;
          await iniciarAscensao3D(n,a3dGrupoEscolhido());
          const J=A3;
          cancelAnimationFrame(J.raf);
          J.auto=true;
          J.arenas.slice(0,-1).forEach(a=>a.feita=true);
          a3dLevarAoTemplo(J,J.arenas.at(-1));
          a3dRoteiro(J,true);
          for(let i=0;i<100;i++)a3dPasso(J,1/30);
          const e=J.chefeAtual,S=J.solar;
          if(!S || e.tipo!==a3Dominio(n).id || !e.b.arte.endsWith(e.tipo+'.webp'))throw Error('identidade '+n);
          if(A3_FORMAS[e.tipo] && (!J.arteCacada || S.forma!==A3_FORMAS[e.tipo] || S.barba))throw Error('anatomia '+n);
          if(e.tipo==='kraken' && S.bracos.some(b=>!b.tubo))throw Error('tentáculos');
          if(e.tipo==='hecatonquiro' && S.apendices.length!==8)throw Error('braços e cabeças');
          a3dLonge(J);J.r.render(J.cena,J.cam);
          return [J.chefeAtual.tipo,J.r.info.render.calls,J.r.info.render.triangles];
        }""",n),flush=True)
        p.screenshot(path=os.getenv('OUT','tita-')+f'{n}.jpg',quality=91)
        p.evaluate("""()=>{
          const J=A3,e=J.chefeAtual,S=J.solar;
          e.sequencia=0;e.alvo=J.h;
          const ciclo=Array.from({length:8},()=>a3AtaqueGuardiao(J,e,J.h,0,-1));
          const g=ciclo.find(g=>g.crava);
          if(!g)throw Error('sem abertura de núcleo');
          e.golpe=g;e.estado='atq';e.t=.08;
          a3SolImpacto(J,e);S.janela.t-=.1;
          a3AnimarColosso(J,e);
          if(!(a3ColossoDanoMult(J,e)>1) || !Number.isFinite(S.nucleo.position.x))throw Error('núcleo');
          const chuva=ciclo.find(g=>g.padrao);
          if(!['cronos','hiperion'].includes(e.tipo)){
            if(!chuva)throw Error('ataque de domínio');
            a3dLimparPerigos(J);
            a3dChuvaBrasas(J,e,chuva);
            if(J.perigos.length!==chuva.n||!J.perigos.every(p=>Math.hypot(p.x,p.z-S.centro)<10.46))throw Error('marcas');
          }
          sairAscensao3D(true);
        }""")
    assert not errors,errors
    b.close()
