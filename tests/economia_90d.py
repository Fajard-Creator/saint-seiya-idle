"""Cenário de recompensas em navegador descartável. Não simula vitórias por poder."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--allow-file-access-from-files'])
    p=b.new_page()
    p.route('https://**/*',lambda r:r.abort())
    p.goto(Path('index.html').resolve().as_uri()+'?semAbertura=1')
    p.evaluate("""()=>{
      // Perfil descartável. Evitar apenas efeitos de interface e persistência.
      save=renderHud=modal=()=>{};
      window.simularForja=(semente,vitorias)=>{
        let seed=semente;
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        S=estadoInicial();
        const ids=S.team.filter(Boolean), linhas=[], drops={};
        if(ids.length!==6)throw Error('Equipe incompleta');
        let primeira=0,fusoes=0,reforjas=0,refinos=0;
        for(let dia=1;dia<=90;dia++){
          const antes=S.storage.length;
          for(let j=0;j<2;j++){
            S.lastAfk=Date.now()-720*60000;
            collectAfk();
          }
          for(let j=0;j<vitorias;j++)
            aplicarResultadoHistoria(S.stage+1,{win:true,stars:2},'story');
          for(const it of S.storage.slice(antes))drops[it.slot]=(drops[it.slot]||0)+1;
          for(const {id:slot} of SLOTS){
            const itens=S.storage.filter(x=>x.slot===slot).sort((a,b)=>itemPower(b)-itemPower(a));
            ids.forEach((k,i)=>{S.owned[k].eq[slot]=itens[i]?.id||null});
            const livres=itens.slice(6);
            for(let r=0;r<5;r++){
              const lote=livres.filter(x=>x.r===EQ_RAR[r]).slice(0,HEFESTO.quantidades[r]);
              if(lote.length===HEFESTO.quantidades[r]&&hfFundir(lote.map(x=>x.id)))fusoes++;
            }
          }
          const uso=ids.flatMap(k=>Object.values(S.owned[k].eq).filter(Boolean).map(itemById));
          const alvo=uso.filter(x=>x.lvl<15).sort((a,b)=>itemPower(b)-itemPower(a))[0];
          if(alvo&&S.gold>=enhCost(alvo)){
            const custo=enhCost(alvo);
            if(hfMelhorar(alvo)){S.gold-=custo;refinos++}
          }
          const livre=S.storage.find(x=>x.sub?.length&&hfLivre(x));
          if(livre&&hfSortear(livre.id,0)){
            hfAceitar(livre.id,livre.proposta.l.k===livre.sub[0].k&&livre.proposta.l.v>livre.sub[0].v);
            reforjas++;
          }
          const primevas=S.storage.filter(x=>x.r==='primevo').length;
          if(primevas&&!primeira)primeira=dia;
          if(dia%30===0)linhas.push({dia,primevas,uso:uso.length,poder:ids.reduce((s,k)=>s+charPower(k),0),
            ouro:S.gold,minerio:S.inv.minerio,fusoes,refinos,reforjas});
        }
        return {primeira,linhas,drops};
      }
    }""")
    total=int(os.getenv('CONTAS','100'))
    for v in [3,8]:
        results=[p.evaluate('a=>simularForja(...a)',[i+1000,v]) for i in range(total)]
        def q(values):
            vals=sorted(values)
            return [vals[int((len(vals)-1)*f)] for f in [.1,.5,.9]]
        print(v,total,'primeira (91 indica >90)',q([r['primeira'] or 91 for r in results]),flush=True)
        for i in range(3):
            print({k:q([r['linhas'][i][k] for r in results]) for k in results[0]['linhas'][i]},flush=True)
        print({k:sum(r['drops'].get(k,0) for r in results) for k in results[0]['drops']})
    b.close()
