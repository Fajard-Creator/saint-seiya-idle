"""Regressão visual do templo 72. OUT é o prefixo das capturas. Use BASELINE=1 na versão antiga."""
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
    print(p.evaluate("""async()=>{
      a3dEstado().max=72;
      await iniciarAscensao3D(72,a3dGrupoEscolhido());
      const J=A3;cancelAnimationFrame(J.raf);
      return J.seg.map(s=>[s.t,s.z0,s.z1,s.n]);
    }"""),flush=True)
    for pos,(w,h) in enumerate([(844,390),(390,844)]):
        p.set_viewport_size({'width':w,'height':h})
        resultado=p.evaluate("""pos=>{
          const J=A3,T=THREE;J.tam();
          const esc=J.seg.filter(s=>s.t==='escada');
          const s=pos?esc[3]:esc[1];
          const z=s.z0+(pos?1:-3);
          J.seg.forEach(r=>r.feita=r.z1<=z);
          const grupo=[J.h,...J.aliados];
          grupo.forEach((a,i)=>{
            const o=i?a3FormacaoSeis(i-1):{x:0,z:0};
            a.z=z+o.z;a.x=o.x;a.y=a3dChao(J,a.z);
            a.grp.position.set(a.x,a.y,a.z);
          });
          for(let i=0;i<100;i++)a3dCamera(J,1/30);
          a3dLonge(J);a3dHud(J,.01);J.r.render(J.cena,J.cam);
          const ray=new T.Raycaster(),bases=esc.map(r=>r.base);
          let max=-Infinity,pior;
          for(let zz=0;zz<J.fimZ;zz+=.1){
            ray.set(new T.Vector3(0,100,zz),new T.Vector3(0,-1,0));
            const hit=ray.intersectObjects(bases,false)[0];
            if(!hit)continue;
            const delta=hit.point.y-a3dChao(J,zz);
            if(delta>max){max=delta;pior=zz;}
          }
          return [z,max,pior,grupo.length];
        }""",pos)
        print(resultado,flush=True)
        p.screenshot(path=os.getenv('OUT','/tmp/test')+str(pos)+'.jpg',quality=92)
        if not os.getenv("BASELINE"):
            assert resultado[3]==6 and -.041 < resultado[1] < -.039, resultado
    assert not errors,errors
    b.close()
