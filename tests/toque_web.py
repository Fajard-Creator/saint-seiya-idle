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
      cancelAnimationFrame(A3.raf);
      if(A3.auto)A3.alternarAuto();
      if(A3.auto)A3.alternarAuto();
      for(let i=0;i<45;i++)a3dPasso(A3,1/60);
      a3dLonge(A3);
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
    p.touchscreen.tap(375,225)
    # Mantém o grupo real e posiciona uma área de teste aos pés do líder.
    assert p.evaluate("""()=>{
      const J=A3,H=J.h;
      if(J.auto||J.grupoIds.length!==6)return false;
      const g={tipo:'linha',x:0,z:0,larg:1,comp:8,fx:0,fz:1,prep:1};
      const teste={h:{x:0,z:3},inimigos:[{vivo:true,estado:'prep',t:.8,golpe:g}],
        projeteis:[{x:0,z:4},{x:9,z:3}]};
      if(!a3JanelaPerfeita(teste)||g.esquivado)return false;
      if(!a3JanelaPerfeita(teste,true)||!g.esquivado||!teste.projeteis[0].esquivado||
        teste.projeteis[1].esquivado||a3JanelaPerfeita(teste))return false;
      H.estado='livre';H.cdEsq=0;
      const p={x:H.x,z:H.z,prep:1,t:.4,r:1};
      J.perigos.push(p);
      a3dHud(J);
      if(J.avisoEsq)return false;
      p.t=.8;H.cdEsq=.1;a3dHud(J);
      if(J.avisoEsq)return false;
      H.cdEsq=0;a3dHud(J);
      J.r.render(J.cena,J.cam);
      return J.avisoEsq && !p.esquivado;
    }""")
    if os.getenv('CAPTURAS'):
        p.screenshot(path=os.environ['CAPTURAS']+'/esquiva.jpg')
    p.locator('[data-b="esq"]').tap()
    assert p.evaluate("""()=>{
      const J=A3,H=J.h;
      a3dAtor(J,H,a3dEntrada(J),1/60);
      a3dHud(J);
      const p=J.perigos.pop();
      return p.esquivado && !J.avisoEsq && H.contra===3 && J.contraHUD===30;
    }""")
    if os.getenv('CAPTURAS'):
        p.screenshot(path=os.environ['CAPTURAS']+'/contra.jpg')
    assert p.evaluate("""()=>{
      const J=A3;
      J.h.contra=0;a3dHud(J);
      return J.ov.querySelector('.atk span').textContent==='Atacar';
    }""")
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
    p.evaluate("openScreen('config')")
    livre=p.locator('#cfg-ascensao-livre')
    assert livre.get_attribute('aria-pressed')=='false'
    livre.tap()
    p.reload()
    p.evaluate("openScreen('config')")
    assert livre.get_attribute('aria-pressed')=='true'
    p.locator('#b-config button',has_text='Escolher templo').tap()
    assert p.locator('.a3-arcos button:enabled').count()==7
    p.locator('.a3-arcos summary').tap()
    p.locator('.a3-arcos button',has_text='Hecatonquiro').tap()
    assert p.evaluate('A3.nivelSel===84')
    p.locator('.a3-pag button',has_text='›').tap()
    assert p.evaluate('A3.nivelSel===85')
    p.locator('.a3-pag button',has_text='Atual').tap()
    p.locator('.a3-arcos summary').tap()
    p.locator('.a3-arcos button',has_text='Encélado').tap()
    assert p.evaluate('A3.nivelSel===60')
    assert p.locator('.a3-niveis button:enabled').count()==12
    estado='JSON.stringify([S.gold,S.gems,S.owned,S.a3d.max,S.a3d.tempos,S.a3d.estrelas,S.a3d.dicas,S.a3d.tel])'
    antes=p.evaluate(estado)
    p.locator('.a3-menu button',has_text='Treinar no templo').tap()
    p.wait_for_function('A3?.nivel===60 && A3.treino && A3.h && A3.raf')
    p.evaluate('a3dFim(A3,true)')
    p.locator('#a3Res button',has_text='Sair').tap()
    assert p.evaluate(estado)==antes
    # Mesmo no templo atual, o atalho nunca pode conceder a primeira vitória.
    p.evaluate('abrirAscensao3D()')
    p.locator('#a3TreinarChefe').tap()
    pronto='A3?.nivel===2 && A3.treino && A3.soChefe && A3.chefeAtual && A3.raf && !A3.acabou'
    p.wait_for_function(pronto,timeout=90000)
    assert p.evaluate('A3.aliados.length===5 && !A3.abates')
    p.evaluate('a3dFim(A3,true)')
    p.locator('#a3Res.on').wait_for()
    assert not p.locator('#a3Res .stars, #a3Res button.gold').count()
    p.locator('#a3Res button',has_text='Repetir').tap()
    p.wait_for_function(pronto,timeout=90000)
    p.evaluate('sairAscensao3D(true)')
    assert p.evaluate(estado)==antes
    print('Treino direto no templo atual, repetição e campanha preservada OK')
    p.evaluate("openScreen('config')")
    livre.tap()
    p.reload()
    p.evaluate('abrirAscensao3D()')
    assert p.locator('.a3-niveis button:enabled').count()==2
    assert not p.locator('#a3TreinarChefe').count()
    p.evaluate('closeModal();iniciarAscensao3D(2,a3dGrupoEscolhido(),true)')
    assert p.evaluate('!A3?.vivo')
    p.evaluate('iniciarAscensao3D(60)')
    assert p.evaluate('!A3?.vivo && !S.settings.a3Livre && S.a3d.max===1')
    assert p.evaluate("""async()=>{
      const carregando=iniciarAscensao3D(1,a3dGrupoEscolhido());
      const gl=A3.contexto;
      sairAscensao3D(true);
      await carregando;
      return gl.isContextLost() && !A3 && !document.querySelector('#a3');
    }""")
    assert not errors, errors
    print('Acesso livre, treino 60, persistência e bloqueio restaurado OK')
    b.close()
