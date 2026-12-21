"""Entrada real do Chromium e fechamento de partida com save descartável."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',lambda r:r.abort())
    p.goto(os.getenv('KLEOS_ENTRY','http://127.0.0.1:8215/')+'?semAbertura=1')
    p.evaluate("""async()=>{
      await iniciarAscensao3D(1,a3dGrupoEscolhido());
      cancelAnimationFrame(A3.raf); A3.auto=false;
    }""")
    p.wait_for_selector('#a3Carr',state='detached')
    p.locator('[data-b="atk"]').tap()
    assert p.evaluate('A3.apertos.atk && A3.dedoAtk==null')
    p.locator('[data-b="esq"]').tap()
    assert p.evaluate('A3.apertos.esq')
    p.keyboard.down('w')
    assert p.evaluate("""()=>{
      const j=A3;
      if(!j.tecla.KeyW)return false;
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      return !j.tecla.KeyW&&!j.apertos.atk&&!j.apertos.esq;
    }""")
    p.keyboard.up('w')
    p.locator('#a3Pausa').tap()
    p.locator('#a3Intervalo .btn.gold').tap()
    assert p.evaluate('!A3.pausado')
    print('Toque, teclado, suspensão e pausa OK',flush=True)
    assert p.evaluate("""()=>{
      const J=A3, saldo=S.gold;
      a3dFim(J,true);
      const ouro=S.gold;
      a3dFim(J,true);
      return ouro>saldo && S.gold===ouro && a3dEstado().max===1;
    }""")
    p.locator('#a3Res button',has_text='Sair').tap()
    assert p.evaluate('!A3')
    p.reload()
    assert p.evaluate('a3dEstado().max===1 && S.gold>0')
    assert not errors, errors
    print('Resultado forçado, recompensa única e recarga OK')
    b.close()
