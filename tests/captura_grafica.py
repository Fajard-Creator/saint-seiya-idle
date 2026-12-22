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
    p.evaluate("""async nivel=>{
      a3dEstado().max=60;
      let seed=153;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      await iniciarAscensao3D(Number(nivel),a3dGrupoEscolhido());
      cancelAnimationFrame(A3.raf);A3.auto=true;
    }""",int(os.getenv("TEMPLO","1")))
    for i,n in enumerate([20,65,35,40,55,60] if os.getenv("TEMPLO")=="37" else [20,125,80,70]):
        print(p.evaluate("""n=>{
          const J=A3;
          for(let i=0;i<n;i++)a3dPasso(J,1/30);
          a3dLonge(J);J.r.render(J.cena,J.cam);
          return [J.h.z,J.inimigos.length,J.r.info.render.calls,J.r.info.render.triangles,J.r.getPixelRatio()];
        }""",n),flush=True)
        p.screenshot(path=os.getenv('OUT','ascensao-')+str(i)+'.png')
    assert not errors,errors
    b.close()
