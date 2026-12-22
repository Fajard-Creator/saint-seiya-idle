"""Mede recursos locais em cache frio. Execute com servidor HTTP na raiz."""
import os
from playwright.sync_api import sync_playwright

base = os.getenv("KLEOS_ENTRY", "http://127.0.0.1:8215/")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                 args=["--enable-unsafe-swiftshader"])
    for path in os.getenv("PAGINAS", "index.html").split(","):
        page = browser.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
        page.route("https://**/*",lambda r:r.abort())
        page.goto(base+path,wait_until="load")
        page.wait_for_selector(".ab-rodape")
        page.wait_for_timeout(1500)
        stats=page.evaluate("""()=>{
          const r=performance.getEntriesByType('resource');
          const soma=l=>l.reduce((v,a)=>v+a.encodedBodySize,0);
          return {versao:ABERTURA_VERSAO,recursos:r.length,bytes:soma(r),
            js:soma(r.filter(a=>a.initiatorType==='script')),
            imagens:r.filter(a=>a.name.includes('/assets/img/')).length};
        }""")
        print(stats,flush=True)
        if path=='index.html':
            assert stats['js']<8000000
            assert 0<stats['imagens']<len(page.evaluate('Object.keys(ASSETS_IMG)'))
            print(page.evaluate("""async()=>{
              const urls=[...new Set(Object.values(ASSETS_IMG))];
              for(let i=0;i<urls.length;i+=6){
                await Promise.all(urls.slice(i,i+6).map(async src=>{
                  const im=new Image(); im.src=src; await im.decode();
                }));
              }
              return urls.length;
            }"""),"imagens decodificadas",flush=True)
        assert not errors,errors
        page.close()
    browser.close()
