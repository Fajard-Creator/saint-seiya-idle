/* Execute em um perfil de teste, com o jogo na Ágora, depois de carregar este arquivo.
   console.table(await simularTitas()) */
async function simularTitas(){
  const anterior = S, rnd = Math.random, contador = uid, linhas = [];
  try {
    let seed = 321;
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    S = defaultState();
    for (const [nivel, estrelas] of [[0,1], [40,1], [90,1], [90,6]]){
      if (nivel) Object.values(S.owned).forEach(o => { o.lvl = nivel; o.capOpen = nivel; o.stars = estrelas; });
      for (const t of ATIV.titas.chefes){
        const pr = MODOS.titas.preparar({treino:1,tita:t.id});
        let dano = 0, vitorias = 0;
        for (let i = 1; i <= 50; i++){
          seed = i;
          const b = newBattle({...opcoesBatalha('titas', pr.cfg),fast:true});
          await battleLoop(b);
          dano += Math.min(1, b.result.fracChefe);
          if (b.result.win) vitorias++;
        }
        linhas.push({nivel:nivel || 'inicial', estrelas, chefe:t.n, danoPct:Math.round(dano * 100 / 50), vitorias});
      }
    }
    return linhas;
  } finally { S = anterior; Math.random = rnd; uid = contador; }
}
