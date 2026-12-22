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
    for n in (2,4):
        p.evaluate("""async n=>{
          a3dEstado().max=60;
          await iniciarAscensao3D(n,a3dGrupoEscolhido());
          const J=A3;
          cancelAnimationFrame(J.raf);
          J.auto=true;
          J.arenas.slice(0,-1).forEach(a=>a.feita=true);
          a3dLevarAoTemplo(J,J.arenas.at(-1));
          a3dRoteiro(J,true);
        }""",n)
        if os.getenv('QUADROS'):
            pasta=Path(os.environ['QUADROS'])
            pasta.mkdir(parents=True,exist_ok=True)
            print(n,p.evaluate("""()=>{
              const J=A3,e=J.chefeAtual;
              for(let i=0;i<600;i++){
                a3dPasso(J,1/30);
                if(e.estado==='prep')break;
              }
              return [e.tipo,e.estado,e.t];
            }"""),flush=True)
            for k in range(48):
                data=p.evaluate("""()=>{
                  const J=A3;
                  a3dPasso(J,1/30);a3dPasso(J,1/30);
                  a3dLonge(J);J.r.render(J.cena,J.cam);
                  return J.r.domElement.toDataURL('image/jpeg',.94).split(',')[1];
                }""")
                (pasta / f'{k+(48 if n==4 else 0):03d}.jpg').write_bytes(base64.b64decode(data))
        else:
            for frame in range(3):
                print(n,frame,p.evaluate("""frame=>{
                  const J=A3,e=J.chefeAtual;
                  for(let i=0;i<450;i++){
                    a3dPasso(J,1/30);
                    if(!frame && i>30 || frame===1 && e.estado==='prep' && e.t>=e.golpe.prep*.64 ||
                      frame===2 && e.estado==='atq')break;
                  }
                  a3dLonge(J);J.r.render(J.cena,J.cam);
                  return [e.tipo,e.estado,e.t,J.r.info.render.calls,J.r.info.render.triangles];
                }""",frame),flush=True)
                p.screenshot(path=os.getenv('OUT','guardiao-')+f'{n}-{frame}.png')
        p.evaluate('sairAscensao3D(true)')
    assert not errors,errors
    b.close()
