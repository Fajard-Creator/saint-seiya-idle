"""Run from repository root in a disposable Chromium profile."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.getenv('KLEOS_ENTRY',Path('index.html').resolve().as_uri())+'?semAbertura=1'
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--allow-file-access-from-files','--enable-unsafe-swiftshader'])
    p = b.new_page(viewport={'width':844,'height':390},has_touch=True)
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',lambda r:r.abort())
    def visit(suffix=''):
        p.goto(url+suffix,wait_until='domcontentloaded')
        p.wait_for_function('typeof S==="object" && S && S.owned')
    p.goto(url.split('?')[0],wait_until='domcontentloaded')
    p.wait_for_selector('.ab-rodape')
    assert p.evaluate("""()=>{
      const fontes=[...document.scripts].filter(s=>s.src.includes('/js/ascensao/'));
      return ABERTURA_VERSAO && fontes.length>0 &&
        fontes.every(s=>new URL(s.src).searchParams.get('v')===ABERTURA_VERSAO) &&
        document.querySelector('.ab-rodape').textContent.startsWith('v'+ABERTURA_VERSAO+' · ');
    }""")
    print(p.locator('.ab-rodape').inner_text(),flush=True)
    visit()
    assert p.evaluate("""()=>{
      render_config();
      const versao='v'+ABERTURA_VERSAO;
      return document.querySelector('#b-config #cfg-versao')?.textContent===versao;
    }""")
    assert p.evaluate("""()=>{
      const ordem=['hiperion','cronos','tifao','kraken','encelado','equidna','hecatonquiro'];
      for(let n=1;n<=84;n++){
        const id=ordem[Math.floor((n-1)/12)],d=a3Dominio(n),g=a3Guardiao(n);
        if(d.id!==id||!!g.tita!==(n%12===0))throw Error('ordem '+n);
        if(n>12 && a3Jornada(n).elemento!==id)throw Error('domínio '+n);
        if(g.tita && (g.arte!=='assets/titas/'+id+'.webp'||g.tipo!==id))throw Error('arte '+n);
      }
      const h={poder:450,x:0,z:2,cdEsq:0,inv:0},a={poder:450};
      const J={nivel:1,h,aliados:[a],projeteis:[],perigos:[]};
      if(Math.abs(a3ChanceEsquiva(J)-.66)>.001)return false;
      a.caido=true;
      if(a3ChanceEsquiva(J)!==.5)return false;
      const golpe={tipo:'linha',prep:1,x:0,z:0,fx:0,fz:1,larg:1,comp:5};
      const e={estado:'prep',t:.1,golpe},ent={};
      if(a3DesvioAuto(J,h,ent,[e])||golpe.esquivas)return false;
      if(!a3DecideEsquiva(golpe,h,1)||a3DecideEsquiva(golpe,a,0))return false;
      e.t=.8;
      if(!a3DesvioAuto(J,h,ent,[e])||Math.abs(ent.mx)!==1||ent.mz!==0)return false;
      Object.assign(a,{x:0,z:1,hp:100,inv:.2,caido:false});
      Object.assign(h,{hp:100,inv:.2});
      a3ResolverArea(J,e,golpe);
      if(golpe.acertou||h.hp!==100||a.hp!==100)return false;
      golpe.esquivado=true;
      h.inv=a.inv=0;
      const sofrer=a3dSofrer;
      try{
        a3dSofrer=(j,m,f,o,alvo)=>{alvo.hp-=10};
        a3ResolverArea(J,e,golpe);
        if(!golpe.acertou||h.hp!==100||a.hp!==90)return false;
      }finally{a3dSofrer=sofrer}
      for(const lado of [-1,1]){
        const alvos=[9,5,0,-5,-9,0].map((x,i)=>({x:x*lado,z:i===5?3:0,hp:100}));
        const grupo={h:alvos[0],aliados:alvos.slice(1)};
        const g={tipo:'linha',varre:lado,x:11*lado,z:0,fx:-lado,fz:0,comp:22,larg:1.5};
        const chefe={golpe:g};
        try{
          a3dSofrer=(j,m,f,o,alvo)=>{alvo.hp-=10};
          const passo=t=>{chefe.t=t;a3ResolverArea(grupo,chefe,g);return alvos.map(a=>a.hp).join(',')};
          if(passo(0)!=='100,100,100,100,100,100')return false;
          if(passo(.14)!=='90,90,90,100,100,100')return false;
          if(passo(.16)!=='90,90,90,100,100,100')return false;
          if(passo(.31)!=='90,90,90,90,90,100')return false;
        }finally{a3dSofrer=sofrer}
      }
      golpe.varre=1;
      if(a3DesvioAuto(J,h,ent,[e]))return false;
      e.t=.94;
      if(!a3DesvioAuto(J,h,ent,[e]))return false;
      h.cdEsq=.1;
      return !a3DesvioAuto(J,h,ent,[e]);
    }""")
    print(p.evaluate("""()=>{
      const check=(c,m)=>{if(!c)throw Error(m)};
      const figura=document.createElement('div');
      figura.innerHTML=retratoPintadoSVG('phaedra');
      const img=figura.querySelector('image'), h=+img.getAttribute('height'), y=+img.getAttribute('y');
      check(h>125&&h<133&&Math.abs(y+h-169)<1,'Phaedra agachada e apoiada');
      check(!PERFIL_QA && !CONFIG.dev.todosDesbloqueados && !CONFIG.dev.atividadesAbertas && !CONFIG.dev.percursoTeste,'atalhos');
      check(S.stage===0 && S.plevel===1 && !S.gold && !S.gems && !Object.keys(S.stars).length,'início');
      check(!S.owned.hades && S.team.filter(Boolean).length===6 && Object.values(S.owned).every(o=>o.lvl===1),'heróis');
      check(S.storage.length===1 && S.storage[0].r==='comum','equipamentos');
      check(a3dGrupoEscolhido().length===6 && a3dGrupoEscolhido().every(k=>S.owned[k]),'Ascensão');
      check(estadoFase(1)==='prox' && estadoFase(2)==='bloq','história');
      S.lastAfk-=3600000;collectAfk();check(Number.isFinite(S.inv.minerio)&&S.inv.minerio>0,'AFK');
      check(criarProtagonista({nome:'Atenor',cls:'guerreiro',el:'fogo'}).ok,'protagonista');
      colocarProtagonistaNaEquipe();S.gold=1234;save();return 'Perfil inicial, AFK e protagonista OK';
    }"""))
    assert p.evaluate("""async()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      const salvo=localStorage.getItem(SAVE_KEY);
      HTMLCanvasElement.prototype.getContext=function(k,...a){return k.includes('webgl')?null:get.call(this,k,...a)};
      try{
        await iniciarAscensao3D(1,a3dGrupoEscolhido());
        return !A3 && !!document.querySelector('.a3-erro-gpu button') &&
          typeof MODELOS_MONSTROS==='undefined' && localStorage.getItem(SAVE_KEY)===salvo;
      }finally{HTMLCanvasElement.prototype.getContext=get;}
    }""")
    visit('&qa=1')
    assert p.evaluate("PERFIL_QA && S.stage===26 && S.owned.hades.lvl===22 && SAVE_KEY==='kleos-qa-v1'")
    p.evaluate('S.gold=4567;save()')
    visit()
    assert p.evaluate("S.gold===1234 && S.stage===0 && !S.owned.hades && S.protagonista.nome==='Atenor'")
    p.evaluate('S=estadoDemonstracao();S.gold=9988;save()')
    visit()
    assert p.evaluate("S.gold===9988 && S.stage===26 && S.owned.hades.lvl===22 && S.storage.some(o=>o.r==='lendario')")
    visit('&qa=1')
    assert p.evaluate('S.gold===4567')
    print('Isolamento e save legado OK')
    p.set_viewport_size({'width':1366,'height':768})
    p.add_script_tag(path='tests/testes.js')
    result=p.evaluate("""async()=>await runTests('Save|Hefesto|Combate|História|Perfil:|Oráculo|Onboarding')""")
    print(result['passou'], '/',result['total'],[r for r in result['resultados'] if not r['ok']])
    assert result['total']>=36 and not result['falhou']
    assert not errors,errors
    b.close()
