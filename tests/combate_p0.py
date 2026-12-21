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
    for escala in map(float,os.getenv('ESCALAS','1,.45,3,.12').split(',')):
        print(p.evaluate("""async escala=>{
          S=estadoInicial();
          const original=Math.random;
          let seed=178;
          Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
          const preparar=a3dPreparar, impacto=a3dAtaqueIA, sofrer=a3dSofrer;
          let iniciados=0,concluidos=0,dano=0;
          a3dPreparar=(...a)=>{iniciados++;return preparar(...a)};
          a3dAtaqueIA=(...a)=>{concluidos++;return impacto(...a)};
          a3dSofrer=(...a)=>{const h=a[4]||a[0].h,hp=h.hp;sofrer(...a);dano+=Math.max(0,hp-h.hp)};
          try{
            await iniciarAscensao3D(1,a3dGrupoEscolhido());
            const J=A3;cancelAnimationFrame(J.raf);J.auto=true;
            for(const a of a3dHerois(J)){a.atk*=escala;a.hp=a.max=Math.round(a.max*escala)}
            const amostras=[];
            for(let i=0;i<7200&&!J.acabou;i++){
              const t=performance.now();a3dPasso(J,1/30);amostras.push(performance.now()-t);
              if(!Number.isFinite(J.h.z+J.h.hp))throw Error('estado inválido');
            }
            amostras.sort((a,b)=>a-b);
            return {escala,iniciados,concluidos,dano,abates:J.abates,tempo:J.tempo,
              resultado:J.acabou?(J.venceu?'vitória':'derrota'):'limite',
              passoCPUms:[.5,.95].map(q=>amostras[Math.floor(q*amostras.length)]),max:a3dEstado().max};
          }finally{
            Math.random=original;a3dPreparar=preparar;a3dAtaqueIA=impacto;a3dSofrer=sofrer;
            sairAscensao3D(true);
          }
        }""",escala),flush=True)
    assert not errors,errors
    b.close()
