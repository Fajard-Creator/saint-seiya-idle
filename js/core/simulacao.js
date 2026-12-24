/* =========================================================
   SIMULAÇÃO ECONÔMICA (v0.9) — roda as regras reais do jogo num save temporário,
   avançando dias virtuais, para estimar o ritmo de um jogador gratuito.
   Resultados são ESTIMATIVAS sob as premissas informadas, não valores definitivos.
   ========================================================= */
function simularEconomia(o = {}){
  const P = Object.assign({dias:240, jogadores:30, bilhetesPorDia:0, alvo:null}, o);
  const salvo = S, saveOrig = window.save, ini = Date.parse(ECO.banners.inicio + 'T12:00:00Z');
  const alvo = P.alvo || poolPermanente(null, ini).filter(c => C(c).r === 'lendario').sort()[0];
  const precoAlvo = ECO.lojaPersonagens.personagem.lendario[1], marcos = {3:4, 4:7, 6:16};
  const dias = {d40:[], d120:[], est3:[], est4:[], est6:[]}, compras = [];
  window.save = () => {};
  try {
    for (let j = 0; j < P.jogadores; j++){
      S = defaultState(); S.owned = {}; S.pity = {}; S.pontos = {personagem:0, carta:0}; S.inv.bilhetePers = 0; S.relogio = {ult:0};
      let invSaz = 0, obt = 0, comprou = 0; const feito = {};
      for (let d = 0; d < P.dias; d++){
        window.__tempoSim = ini + d * DIA_MS;
        S.inv.bilhetePers += P.bilhetesPorDia;
        for (const b of bannersAtivos().filter(x => x.tipo === 'personagem')){
          const r = invocar(b.id, 1); if (r.ok){ if (b.familia === 'sazonal') invSaz++; r.res.forEach(x => { if (x.id === alvo) obt++; }); }
        }
        while (S.inv.bilhetePers >= 9){ const sz = bannersAtivos().find(b => b.sazonal), c = custoInvocacao(sz, 10).bilhetes; if (S.inv.bilhetePers < c) break;
          const r = invocar(sz.id, 10); if (!r.ok) break; invSaz += 10; r.res.forEach(x => { if (x.id === alvo) obt++; }); }
        while (S.pontos.personagem >= precoAlvo && obt < 16){ S.pontos.personagem -= precoAlvo; obt++; comprou++; }
        if (invSaz >= 40 && feito.d40 == null) feito.d40 = d + 1;
        if (invSaz >= 120 && feito.d120 == null) feito.d120 = d + 1;
        for (const e in marcos) if (obt >= marcos[e] && feito['e' + e] == null) feito['e' + e] = d + 1;
      }
      dias.d40.push(feito.d40); dias.d120.push(feito.d120); dias.est3.push(feito.e3); dias.est4.push(feito.e4); dias.est6.push(feito.e6); compras.push(comprou);
    }
  } finally { S = salvo; window.save = saveOrig; delete window.__tempoSim; }
  const med = a => { const v = a.filter(x => x != null).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const pct = a => Math.round(a.filter(x => x != null).length / a.length * 100);
  return {premissas:{dias:P.dias, jogadores:P.jogadores, bilhetesPorDia:P.bilhetesPorDia, alvo, precoAlvoPontos:precoAlvo, gratisPorDia:bannersAtivos(ini).filter(b => b.tipo === 'personagem' && !bannerPendencia(b, ini)).length},
    medianaDias:{invocacoes40:med(dias.d40), invocacoes120:med(dias.d120), estrela3:med(dias.est3), estrela4:med(dias.est4), estrela6:med(dias.est6)},
    alcancaram:{estrela3:pct(dias.est3), estrela4:pct(dias.est4), estrela6:pct(dias.est6)},
    comprasNaLojaMedia:Math.round(compras.reduce((a, b) => a + b, 0) / compras.length * 10) / 10};
}
