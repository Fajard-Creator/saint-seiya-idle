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
    p.evaluate("""async()=>{
      let seed=106;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      a3dEstado().max=60;
      await iniciarAscensao3D(37,a3dGrupoEscolhido());
      const J=A3;cancelAnimationFrame(J.raf);
      J.auto=true;
      for(let i=0;i<100;i++)a3dPasso(J,1/30);
      a3dLonge(J);
    }""")
    data=p.evaluate("""()=>{
      const J=A3;
      J.r.render(J.cena,J.cam);
      return J.r.domElement.toDataURL().split(',')[1];
    }""")
    assert not errors,errors
    Path(os.getenv('OUT','templo37.png')).write_bytes(base64.b64decode(data))
    b.close()
