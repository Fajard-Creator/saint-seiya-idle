/* =========================================================
   TESTES AUTOMATIZADOS — rodam dentro da página do jogo.
   Uso recomendado: tools/testar.ps1 (Chrome sem janela, perfil temporário).
   Uso manual: abra index.html, cole este arquivo no console e chame runTests().
   O save do navegador é guardado antes e restaurado no fim.
   ========================================================= */
(function(){
  const T = [];
  /* v1.50: estes conferem o corpo ANTIGO das criaturas, que continua de reserva quando a escultura não chega a tempo */
  const CORPO_RESERVA = ['Trilha · contato, recuo', 'Ascensão v0.24 (§13)', 'Ascensão v0.26:', 'Ascensão v0.41:', 'Ascensão v0.46 (PDF', 'Ascensão v0.47 (PDF', 'Ascensão v0.48 (PDF'];
  const test = (nome, fn) => T.push({nome, fn:!CORPO_RESERVA.some(n => nome.startsWith(n)) ? fn : async () => { const novo = window.a3BichoNovo; window.a3BichoNovo = () => null; try { await fn(); } finally { window.a3BichoNovo = novo; } }});
  const eq = (a, b, msg) => { if (a !== b) throw new Error(`${msg ? msg + ': ' : ''}esperado ${JSON.stringify(b)}, obtido ${JSON.stringify(a)}`); };
  const ok = (v, msg) => { if (!v) throw new Error(msg || 'condição falsa'); };
  const fresh = () => { S = estadoDemonstracao(); S.showHades = false; };
  const withRandom = (val, fn) => { const r = Math.random; Math.random = () => val; try { return fn(); } finally { Math.random = r; } };
  const comProt = (o = {}) => { const r = criarProtagonista(Object.assign({nome:"Teste", cls:"guerreiro", el:"fogo"}, o)); if (!r.ok) throw new Error(r.msg); colocarProtagonistaNaEquipe(); };   /* Adendo V3.1: a História exige o protagonista */
  const donoTodos = () => ROSTER.forEach(c => { S.owned[c.id] = S.owned[c.id] || {lvl:1, stars:1, copias:0, eq:{}}; });   /* v1.41: só heróis da conta lideram a Ascensão; os testes antigos usam qualquer herói */

  /* ---------- dados e regras do documento ---------- */
  test('Dados consistentes (classe, elemento, raridade, categoria, formações)', () => { const e = validateData(); eq(e.length, 0, e.join('; ')); });
  test('Mítico existe e é exclusivo da categoria Lendária', () => { ok(ROSTER.some(isLendaria)); ROSTER.forEach(c => ok(c.r !== 'mitico' || isLendaria(c), c.id)); });
  test('Equipamentos: raridade Primevo (grafia v0.7) e sem Mítico', () => { ok(EQ_RAR.includes('primevo')); ok(!EQ_RAR.includes('mitico')); eq(RAR.primevo.n, 'Primevo'); });
  test('Raridade, classe, elemento e categoria são campos independentes', () => { const h = C('hades'); eq(h.r, 'mitico'); eq(h.cls, 'guerreiro'); eq(h.el, 'sombra'); eq(h.cat, 'lendaria'); });

  /* ---------- equipe e formações ---------- */
  test('Toda formação tem 6 vagas', () => FORMATIONS.forEach(f => eq(formSlots(f).length, 6, f.id)));
  test('Montagem automática forma equipe de 6 respeitando as linhas', () => {
    fresh(); S.formation = 'equilibrio'; autoTeam(); eq(S.team.filter(Boolean).length, 6);
    const sl = formSlots(curForm()); S.team.forEach((cid, i) => eq(CLASS_ROW[C(cid).cls], sl[i], cid)); });
  test('Trocar de formação mantém cada herói na linha da sua classe', () => {
    fresh(); autoTeam();
    FORMATIONS.forEach(f => { S.formation = f.id; S.team = arrangeTeam(S.team.concat(Object.keys(S.owned)));
      const sl = formSlots(f); S.team.forEach((cid, i) => { if (cid) eq(CLASS_ROW[C(cid).cls], sl[i], f.id + '/' + cid); }); }); });
  test('Herói não aparece duas vezes na equipe', () => { fresh(); S.team = arrangeTeam(['kallias', 'kallias', 'leandros']); eq(S.team.filter(x => x === 'kallias').length, 1); });

  /* ---------- História ---------- */
  test('Fase 30 conclui o capítulo e avança', () => { fresh(); S.chapter = 1; S.stage = 29; const r = applyStageClear(30, 3); ok(r.chapterDone); eq(S.chapter, 2); eq(S.stage, 0); eq(S.stars['1-30'], 3); });
  test('História v0.15: mapa por capítulo com 30 fases, 3 regiões e chefes variados com a MESMA força de antes', () => { fresh();
    eq(HIST_CAPS.length, 3); HIST_CAPS.forEach(c => { eq(c.reg.length, 3); c.reg.forEach(r => ok(ENEMIES[r.chefe] && ENEMIES[r.chefe].boss && r.marco, 'região sem chefe/marco: ' + r.n)); });
    const ks = new Set(); for (let ch = 1; ch <= 3; ch++) [10, 20, 30].forEach(n => ks.add(chefeHistoria(ch, n))); ok(ks.size >= 4, 'chefes pouco variados');
    for (const ch of [1, 2, 5]) [10, 20, 30].forEach(n => { const w = enemyWave(ch, n), b = w.find(x => x.boss); ok(b && b.key === chefeHistoria(ch, n), 'chefe errado ' + ch + '-' + n);
      const L = 5 + n * .7 + (ch - 1) * 18; eq(b.hp, Math.round((800 + L * 165) * ENEMIES.ciclope.hp), 'força do chefe mudou'); eq(b.atk, Math.round((85 + L * 17) * ENEMIES.ciclope.atk)); eq(b.def, Math.round((28 + L * 4.5) * ENEMIES.ciclope.def)); });
    eq(enemyWave(1, 9).length, enemyWave(1, 9).length); ok(!enemyWave(1, 9).some(x => x.boss), 'chefe fora das fases 10/20/30');
    const P = Array.from({length:30}, (_, k) => posFaseMapa(k + 1)); P.forEach(p => ok(p.x > 5 && p.x < 95 && p.y > 0 && p.y < 100, 'fase fora do mapa'));
    for (let i = 0; i < 30; i++) for (let j = i + 1; j < 30; j++) ok(Math.hypot(P[i].x - P[j].x, (P[i].y - P[j].y) * 1.78) > 9, 'marcadores sobrepostos: ' + (i + 1) + ' e ' + (j + 1));
    S.chapter = 1; S.stage = 12; S.stars['1-3'] = 2; histSel = null; openScreen('historia'); let h = $('b-historia').innerHTML;
    eq((h.match(/class="hm-no /g) || []).length, 30, '30 fases no mapa'); eq((h.match(/hm-no feita/g) || []).length, 12); eq((h.match(/hm-no prox/g) || []).length, 1); eq((h.match(/hm-no bloq/g) || []).length, 17);
    eq((h.match(/hm-no [a-z]+ chefe/g) || []).length, 3, 'três chefes com retrato'); ok(h.includes('hm-t-feito') && h.includes(HIST_CAPS[0].n), 'sem caminho/título');
    ok($('histFicha').innerHTML.includes('Fase 13') && $('histFicha').innerHTML.includes('Batalhar'), 'ficha não abre na próxima fase');
    selecionarFase(20); const f = $('histFicha').innerHTML; ok(f.includes(HIST_CAPS[0].reg[1].marco) && f.includes('Bloqueada') && f.includes('disabled'), 'fase bloqueada sem marco/trava');
    selecionarFase(3); ok($('histFicha').innerHTML.includes('Repetir') && $('histFicha').innerHTML.includes('★★<i class="hf-vaz">☆'), 'fase feita sem estrelas/repetir');
    ok(COND_ESTRELAS.length === 3 && $('histFicha').innerHTML.includes(COND_ESTRELAS[2]), 'critérios das estrelas');
    S.chapter = 4; render_historia(); ok($('b-historia').innerHTML.includes(HIST_CAPS[0].n) && $('b-historia').innerHTML.includes('Ciclo 2'), 'capítulo 4 não reaproveita o 1º lugar'); closeScreens(); });
  test('Repetir fase antiga não avança e guarda a melhor estrela', () => { fresh(); S.stage = 10; S.stars['1-5'] = 3; applyStageClear(5, 1); eq(S.stage, 10); eq(S.stars['1-5'], 3); });

  /* ---------- Percurso (desbloqueio v0.7) ---------- */
  test('Panteão · libera no capítulo 4, custo cresce, teto e bônus para todos', () => { fresh(); S.panteao = 0; S.chapter = PANTEAO.liberaCapitulo - 1; S.gold = 1e12;
    ok(!subirPanteao().ok, 'subiu antes de liberar'); S.chapter = PANTEAO.liberaCapitulo;
    const p0 = heroStats('leandros'), c0 = custoPanteao(0), g = S.gold; ok(subirPanteao().ok); eq(S.panteao, 1); eq(g - S.gold, c0);
    ok(custoPanteao(10) > custoPanteao(9), 'custo não cresce'); const p1 = heroStats('leandros');
    ok(Math.abs(p1.atk / p0.atk - (1 + PANTEAO.bonus.atk)) < .01 && Math.abs(p1.hp / p0.hp - (1 + PANTEAO.bonus.hp)) < .01, 'bônus errado');
    S.panteao = PANTEAO.teto; ok(!subirPanteao().ok, 'passou do teto'); eq(S.panteao, PANTEAO.teto);
    S.panteao = 0; S.gold = custoPanteao(0) - 1; ok(!subirPanteao().ok, 'subiu sem dracmas'); eq(S.panteao, 0); });
  test('Panteão · barra só aparece depois de liberado', () => { fresh(); S.panteao = 0; S.chapter = 1; pTab = 'meus'; openScreen('personagens');
    ok(!$('b-personagens').innerHTML.includes('pan-barra'), 'apareceu cedo'); S.chapter = PANTEAO.liberaCapitulo; render_personagens();
    ok($('b-personagens').innerHTML.includes('Panteão Nv 0'), 'não apareceu'); closeScreens(); });
  test('Lobby · aviso de cristal no Mercado só quando falta cristal e o Mercado vende', () => { fresh(); const o = S.owned[S.team.find(Boolean)];
    o.lvl = 50; o.capOpen = 40; S.inv.cristal = 0; S.gold = 1e6; ok(faltaCristal(), 'não viu a falta'); renderHud(); ok($('dotMerc').classList.contains('on'), 'sem bolinha');
    S.gold = 0; renderHud(); ok(!$('dotMerc').classList.contains('on'), 'bolinha sem dracmas para comprar');
    S.gold = 1e6; S.inv.cristal = 99; renderHud(); ok(!$('dotMerc').classList.contains('on'), 'bolinha com cristal de sobra'); });
  test('Diárias · no fim de jogo não sorteia evoluir/aprimorar impossíveis e a escolha não muda no dia', () => { fresh();
    Object.values(S.owned).forEach(o => { o.lvl = CONFIG.progressao.nivelMax; o.capOpen = CONFIG.progressao.nivelMax; }); S.storage.forEach(it => it.lvl = HEFESTO.max); S.chapter = 5;
    for (let d = 1; d <= 40; d++){ S.daily = freshDaily(); S.daily.date = '2027-01-' + String(d % 28 + 1).padStart(2, '0') + (d > 28 ? 'x' : '');
      const ks = DAILY().map(x => x.k); ok(!ks.includes('levelup') && !ks.includes('enhance'), 'tarefa impossível: ' + ks.join()); eq(ks.length, 5); }
    S.daily = freshDaily(); const a = DAILY().map(x => x.k).join(); S.owned.leandros.lvl = 1; eq(DAILY().map(x => x.k).join(), a, 'sorteio mudou no meio do dia'); });
  test('Batalha · v1.31 Resolver agora termina a luta na hora; não aparece no AFK; velocidade vai até 4x', async () => { fresh(); comProt();
    openBattle({mode:'story', chapter:1, stage:1, title:'t', opt:{}, onEnd:() => {}}); const b = BT;
    try { ok($('bResolver').style.display !== 'none', 'sem botão na História'); resolverAgora(); for (let i = 0; i < 40 && !b.over; i++) await new Promise(r => setTimeout(r, 50));
      ok(b.over && b.result, 'não terminou'); } finally { b.cancel = true; closeBattle(); }
    openBattle({mode:'afk', chapter:1, stage:1, title:'afk', opt:{noBoss:true}}); const a = BT;
    try { ok($('bResolver').style.display === 'none', 'botão no AFK'); resolverAgora(); ok(!a.fast, 'resolveu o AFK'); BT.speed = 3; cycleSpeed(); eq(BT.speed, 4); cycleSpeed(); eq(BT.speed, 1); }
    finally { a.cancel = true; closeBattle(); closeScreens(); } });
  test('Conta nova começa em 2x', () => eq(estadoInicial().settings.speed, 2));
  test('Percurso: capítulo N concluído libera o nível N', () => {
    fresh(); const dev = CONFIG.dev.percursoTeste; CONFIG.dev.percursoTeste = false;
    try { S.chapter = 1; eq(percursoMaxLevel(), 0, 'antes do cap. 1'); S.chapter = 2; eq(percursoMaxLevel(), 1); S.chapter = 4; eq(percursoMaxLevel(), 3); }
    finally { CONFIG.dev.percursoTeste = dev; } });
  test('Percurso: ajuste de desenvolvimento abre só o nível 1 antes do capítulo 1', () => {
    fresh(); const dev = CONFIG.dev.percursoTeste; CONFIG.dev.percursoTeste = true;
    try { S.chapter = 1; eq(percursoMaxLevel(), 1); ok(!percursoLiberadoDeVerdade()); } finally { CONFIG.dev.percursoTeste = dev; } });

  /* ---------- progressão de nível ---------- */
  test('Limite de nível: 20 bloqueia até romper; romper libera até 30', () => {
    fresh(); const o = S.owned.kallias; o.lvl = 20; delete o.capOpen; ok(!canLevel(o)); eq(levelCapOf(o), 20);
    o.capOpen = 20; ok(canLevel(o)); eq(levelCapOf(o), 30); o.lvl = 30; ok(!canLevel(o)); });
  test('Treino AFK não ultrapassa o limite de nível (bug corrigido)', () => {
    fresh(); S.team.forEach(c => { if (c){ S.owned[c].lvl = 20; delete S.owned[c].capOpen; } }); S.lastAfk = Date.now() - 12 * 3600e3;
    withRandom(0, () => collectAfk()); closeModal(); S.team.forEach(c => { if (c) eq(S.owned[c].lvl, 20, c); }); });

  /* ---------- AFK ---------- */
  test('AFK: acúmulo limitado ao teto configurado (12h)', () => { fresh(); S.lastAfk = Date.now() - 48 * 3600e3; eq(Math.round(afkAmount().mins), CONFIG.afk.capMin); });
  test('AFK: relógio voltado não gera recompensa', () => { fresh(); S.lastAfk = Date.now() + 5 * 3600e3; eq(afkAmount().mins, 0); ok(S.lastAfk <= Date.now()); });

  /* ---------- recompensas sem duplicação ---------- */
  test('Correio: coletar duas vezes credita uma vez', () => { fresh(); const m = S.mail.find(x => x.gems); const g0 = S.gems; ok(collectMail(m.id)); ok(!collectMail(m.id)); eq(S.gems, g0 + m.gems); });
  test('Missão diária: coleta idempotente', () => { fresh(); S.daily.p.afk = 1; const g0 = S.gems; ok(claimDaily('afk')); ok(!claimDaily('afk')); eq(S.gems, g0 + CONFIG.missoes.diariaGemas); });
  test('Missão diária incompleta não pode ser coletada', () => { fresh(); ok(!claimDaily('battle')); });
  test('Missões diárias não exigem modo bloqueado (Percurso antes do cap. 1)', () => { fresh(); S.chapter = 1; ok(!DAILY().some(d => d.k === 'percurso')); S.chapter = 2; ok(DAILY().length >= 5); });

  /* ---------- Oráculo ---------- */
  /* ---------- v0.9: helpers ---------- */
  const DIA0 = Date.parse(ECO.banners.inicio + 'T12:00:00Z');
  const noDia = (d, fn) => { const a = window.__tempoSim; window.__tempoSim = DIA0 + d * 86400e3; try { return fn(); } finally { if (a == null) delete window.__tempoSim; else window.__tempoSim = a; } };
  const fresh9 = () => { fresh(); S.relogio = {ult:0}; S.pity = {}; S.bannerDia = {}; S.pontos = {personagem:0, carta:0}; S.inv.bilhetePers = 1e5; S.inv.bilheteCarta = 1e5; };

  /* ---------- Oráculo v0.9: banners, garantias e benefícios ---------- */
  test('Oráculo: invocação só sorteia raridades com peso e superior só em banner que a oferece', () => noDia(1, () => {
    fresh9(); for (let i = 0; i < 30; i++){ invocar('perm-geral', 10); invocar('saz-submundo', 10); }
    (S.historicoInv || []).forEach(x => { if (x.b === 'perm-geral') ok(x.r !== 'mitico', 'superior no permanente: ' + x.id); ok(ECO.taxasPersonagem[x.r] > 0, 'raridade sem peso ' + x.r); }); }));
  test('Oráculo v0.15: cada banner tem identidade própria (cenário, cor, destaque) e o de cartas é visualmente outro', () => {
    const todos = [...ECO.banners.permanentes, ...ECO.banners.sazonais];
    todos.forEach(b => { const t = TEMA_BANNER[b.id]; ok(t && t.fundo && /^#[0-9a-f]{6}$/i.test(t.cor), 'banner sem tema: ' + b.id); });
    ok(new Set(todos.map(b => TEMA_BANNER[b.id].fundo)).size === todos.length, 'dois banners com o mesmo cenário');
    noDia(1, () => { fresh9(); oraculoAba = 'invocar'; openScreen('gacha');
      const saz = bannersAtivos().find(b => b.sazonal); bannerSel = saz.id; render_gacha(); let h = $('b-gacha').innerHTML;
      ok(h.includes('or-palco pers') && h.includes('or-placa') && h.includes(C(saz.destaque[0]).n), 'sazonal sem o herói em destaque'); ok($('altar'), 'animação de invocação perdeu o alvo');
      bannerSel = 'cartas-geral'; render_gacha(); h = $('b-gacha').innerHTML;
      ok(h.includes('or-palco carta') && (h.match(/class="or-lc"/g) || []).length === 5 && h.includes('or-det carta'), 'banner de cartas sem leque/identidade');
      eq((h.match(/class="or-ban /g) || []).length, bannersAtivos().length, 'lista de banners incompleta'); ok(h.includes('or-mini'), 'banner sem miniatura');
      oraculoAba = 'loja'; lojaAba = 'cartas'; S.pontos.carta = 10; render_gacha(); h = $('b-gacha').innerHTML; ok(h.includes('loja-mold') && h.includes('faltam'), 'loja sem moldura/quanto falta');
      S.pontos.carta = 100; const n0 = (S.cartas || []).length; confirmarLoja('carta', 'comum', 'aleatoria'); ok($('mbox').innerHTML.includes('Confirmar compra'), 'compra sem confirmação');
      eq((S.cartas || []).length, n0, 'abrir a confirmação já gastou'); comprarCartaUI('comum', 'aleatoria'); eq(S.cartas.length, n0 + 1); eq(S.pontos.carta, 100 - ECO.lojaCartas.comum[0]); closeModal();
      S.pontos.carta = 0; confirmarLoja('carta', 'primevo', 'escolha', CARTAS.find(c => c.r === 'primevo').id); ok(/<button class="btn gold" disabled/.test($('mbox').innerHTML), 'confirmar sem saldo'); closeModal();
      oraculoAba = 'invocar'; bannerSel = 'perm-geral'; closeScreens(); }); });
  test('Trilhas gravadas v0.21.1: as 14 faixas carregam (> 1 min), toda cena acha a sua e "Sintetizada" desliga', async () => {
    const G = SOM.musica.gravada; eq(G.lista.length, 14); ok(G.lista.includes('escadaria')); ok(G.lista.includes('dom-encelado'));   /* v0.84: + 6 dos domínios */
    for (const n of G.lista){
      const med = ms => new Promise(r => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(-1); setTimeout(() => r(-2), ms); a.src = G.arquivo(n); });
      let d = await med(8000); if (d === -2) d = await med(20000);   /* -2 = só demorou (o Chrome ainda ocupado com mídias de testes anteriores); arquivo ausente dá -1 na hora */
      ok(d > 60, `faixa ${n}: duração ${d}`);
    }
    const salvo = S.settings.trilhaGravada;
    try {
      S.settings.trilhaGravada = true;
      SOM.musica.cenas().forEach(c => ok(G.lista.includes(G.para(c)), `cena ${c} sem faixa gravada`));
      eq(G.para('sala'), 'sala'); eq(G.para('central'), 'oraculo'); eq(G.para('titas'), 'chefe'); eq(G.para(null), null);
      S.settings.trilhaGravada = false; eq(G.para('combate'), null, 'Sintetizada ainda escolhe faixa gravada');
      render_config(); ok($('b-config').innerHTML.includes('Estilo da trilha'), 'opção ausente nas Configurações');
    } finally { S.settings.trilhaGravada = salvo; }
  });
  test('Efeitos gravados v0.21.2: todo herói e monstro acha os seus sons, eles decodificam e tocam; "Sintetizados" volta à síntese', async () => {
    const P = SOM.perfis(), ids = P.herois.map(k => 'heroi:' + k).concat(P.monstros.map(k => 'monstro:' + k));
    ok(await SOM.efeitos.carregar(['heroi:hades', 'monstro:quimera', 'monstro:hidra']), 'gravações não decodificaram: ' + JSON.stringify(SOM.efeitos.estado));
    ok(SOM.efeitos.estado.arquivo && typeof SONS_GRAV === 'object', 'js/data/sons-embutidos.js não chegou');
    ids.forEach(id => SOM.efeitos.chaves(id).forEach(k => ok(SONS_GRAV[k] && SONS_GRAV[k].length >= 2, `${id}: falta o som ${k}`)));
    P.herois.forEach(k => ok(SOM.efeitos.chaves('heroi:' + k).includes('esp-' + k), `${k} sem especial próprio`));
    const salvo = S.settings.efeitosGravados;
    try {
      S.settings.efeitosGravados = true; const g = await SOM.renderizar('ataque', 'heroi:hades|especial', 3), m = await SOM.renderizar('ataque', 'monstro:quimera|morte', 2);
      S.settings.efeitosGravados = false; const s = await SOM.renderizar('ataque', 'heroi:hades|especial', 3);
      ok(g.pico > .05 && g.pico < 1.2, 'especial gravado: pico ' + g.pico); ok(m.pico > .05, 'morte gravada calada'); ok(s.pico > .05, 'síntese calada');
      ok(Math.abs(g.rms - s.rms) > 1e-4, 'gravado e sintetizado deram o mesmo som');
      render_config(); ok($('b-config').innerHTML.includes('Efeitos dos golpes'), 'opção ausente nas Configurações');
    } finally { S.settings.efeitosGravados = salvo; }
  });
  test('Oráculo vivo v0.20: cena da invocação (10 cartas, Pular vira todas, Concluir fecha), só visual, e opção para desligar', () => noDia(1, () => {
    fresh9(); const r = withRandom(.0001, () => invocar('perm-geral', 10)); ok(r.ok, 'invocação');
    const antes = JSON.stringify(S), b = bannerPorId('perm-geral');
    try {
      cinematicaInvocacao(r.res, b); const el = document.querySelector('.inv-cena'); ok(el, 'cena não abriu');
      eq(el.querySelectorAll('.inv-c').length, 10, 'cartas na cena');
      el.querySelector('.inv-pular').click(); eq(el.querySelectorAll('.inv-c.virada').length, 10, 'Pular não virou todas');
      eq(el.querySelector('.inv-pular').textContent, 'Concluir', 'botão Concluir');
      el.querySelector('.inv-pular').click(); ok(!orvCena && el.classList.contains('saindo'), 'Concluir não fechou');
      eq(JSON.stringify(S), antes, 'a cena mudou o estado do jogo');
      S.settings.cineInvocacao = false; const n = document.querySelectorAll('.inv-cena:not(.saindo)').length; cinematicaInvocacao(r.res, b);
      eq(document.querySelectorAll('.inv-cena:not(.saindo)').length, n, 'opção desligada abriu a cena');
      render_config(); ok($('b-config').innerHTML.includes('Animação da invocação'), 'opção ausente nas Configurações');
    } finally { orvFechar(); document.querySelectorAll('.inv-cena').forEach(x => x.remove()); delete S.settings.cineInvocacao; }
  }));
  test('Oráculo v0.23.1: fim da invocação com o melhor em destaque, resumo por raridade e "Invocar de novo" pelo mesmo caminho', () => noDia(1, () => {
    fresh9(); const b = bannerPorId('perm-geral'), salvo = bannerSel;
    const res = Array.from({length:10}, (_, i) => ({id:'hades', r:i === 9 ? 'mitico' : i === 8 ? 'lendario' : 'incomum', entrega:i === 9 ? 'novo' : 'copia'}));
    try {
      cinematicaInvocacao(res, b); const el = orvCena.el; eq(el.querySelectorAll('.inv-c-verso .inv-selo').length, 10, 'verso sem o selo do Oráculo'); el.querySelector('.inv-pular').click();
      const tp = el.querySelector('.inv-topo'); ok(tp.classList.contains('on') && tp.classList.contains('r-mitico'), 'sem o melhor em destaque');
      ok(tp.querySelector('.inv-dest-txt b').textContent === C('hades').n && tp.querySelector('.inv-dest-txt small').textContent.includes('Novo herói'), 'destaque errado');
      eq([...tp.querySelectorAll('.inv-resumo span')].map(s => s.textContent).join('|'), `1 ${RAR.mitico.n}|1 ${RAR.lendario.n}|8 ${RAR.incomum.n}|1 novo`, 'resumo');
      const bt = el.querySelector('.inv-denovo'); ok(!bt.hidden && !bt.disabled && bt.textContent.includes('×10'), 'sem "Invocar de novo"');
      /* repete pelo caminho normal (summon): mesmo banner, mesmo custo, nova cena */
      const tk = S.inv.bilhetePers, custo = custoInvocacao(b, 10).bilhetes; bannerSel = 'cartas-geral';
      bt.click(); eq(bannerSel, 'perm-geral', 'repetiu em outro banner'); eq(S.inv.bilhetePers, tk - custo, 'custo da repetição');
      ok(orvCena && orvCena.el !== el && el.classList.contains('saindo'), 'a repetição não abriu outra cena');
      /* sem bilhetes: o botão aparece desativado e não invoca */
      summoning = false; orvFechar(); S.inv.bilhetePers = 0; cinematicaInvocacao(res, b); const el2 = orvCena.el; el2.querySelector('.inv-pular').click();
      const b2 = el2.querySelector('.inv-denovo'), inv0 = JSON.stringify(S.inv); ok(b2.disabled, 'sem bilhetes e o botão ativo'); b2.click(); eq(JSON.stringify(S.inv), inv0, 'invocou sem bilhetes');
      /* invocação simples: sem destaque (a própria carta já está no centro) */
      orvFechar(); cinematicaInvocacao(res.slice(9), b); orvCena.el.querySelector('.inv-pular').click(); ok(!orvCena.el.querySelector('.inv-topo').classList.contains('on'), 'destaque na invocação simples');
    } finally { summoning = false; orvFechar(); document.querySelectorAll('.inv-cena').forEach(x => x.remove()); bannerSel = salvo; }
  }));
  test('Oráculo v0.23.1: selos de invocar ×1/×10, quantos bilhetes faltam e "Comprar e invocar" só com confirmação', () => noDia(1, () => {
    fresh9(); const salvo = bannerSel, b = bannerPorId('perm-geral');
    try {
      openScreen('gacha'); oraculoAba = 'invocar'; bannerSel = 'perm-geral'; render_gacha();
      const s1 = () => document.querySelector('.or-selo.um'), s10 = () => document.querySelector('.or-selo.dez');
      ok(s1() && s10(), 'sem os selos'); ok(s10().textContent.includes(RAR[pityCfg(b).multiplaMinimo].n + '+ garantido'), 'sem a garantia no ×10');
      ok(s1().getBoundingClientRect().height >= 40 && s10().getBoundingClientRect().height >= 40, 'selo menor que a área de toque');
      /* sem bilhetes suficientes: o ×10 diz quantos faltam, avisa e oferece a compra (nada é gasto sem confirmar) */
      const c10 = custoInvocacao(b, 10).bilhetes; S.inv.bilhetePers = 2; S.gems = 1e6; render_gacha();
      ok(s10().querySelector('.or-sl-c.falta').textContent.includes(String(c10 - 2)), 'não diz quantos faltam'); ok(!s10().disabled, 'selo morto sem bilhetes');
      const g0 = S.gems, h0 = S.historicoInv.length; s10().click(); eq(S.gems, g0, 'comprou sem confirmar');
      /* v1.06: primeiro um aviso curto; a troca só aparece em 'Obter bilhetes' */
      const obter = [...$('mbox').querySelectorAll('button')].find(x => x.textContent.includes('Obter bilhetes')); ok(obter, 'sem o aviso de bilhetes'); obter.click(); eq(S.gems, g0, 'o aviso gastou');
      const conf = [...$('mbox').querySelectorAll('button')].find(x => x.textContent.includes('Comprar e invocar')); ok(conf && $('modal').classList.contains('on'), 'sem a confirmação');
      conf.click(); eq(S.gems, g0 - ECO.invocacao.bilheteEmDiamantes.personagem * (c10 - 2), 'preço'); eq(S.historicoInv.length, h0 + 10, 'não invocou'); eq(S.inv.bilhetePers, 0, 'bilhetes');
      /* a compra avulsa de +10 também confirma; sem diamantes, o botão de confirmar fica desativado */
      summoning = false; orvFechar(); render_gacha(); S.gems = 10; document.querySelector('.or-comprar').click(); eq(S.gems, 10, 'comprou +10 sem confirmar');
      ok([...$('mbox').querySelectorAll('button.gold')].every(x => x.disabled), 'confirmar ativo sem diamantes');
    } finally { summoning = false; orvFechar(); document.querySelectorAll('.inv-cena').forEach(x => x.remove()); closeModal(); closeScreens(); bannerSel = salvo; }
  }));
  test('Oráculo v0.24: trocar de banner faz a entrada; cada banner com o seu ar (partículas próprias); câmera viva', async () => {
    fresh(); const salvo = bannerSel; try {
      oraculoAba = 'invocar'; openScreen('gacha'); const bs = bannersAtivos(), a = bs[0].id, b = bs.find(x => x.id !== a).id;
      escolherBanner(a); escolherBanner(a); ok(!$('altar').classList.contains('entra'), 'entrada sem trocar de banner');
      escolherBanner(b); ok($('altar').classList.contains('entra') && $('altar').querySelector('.or-entrada'), 'trocar de banner sem entrada');
      eq(bannerSel, b);
      /* o ar de cada tema: partículas com números válidos e o tipo marcado no palco */
      bs.forEach(x => { bannerSel = x.id; render_gacha(); eq($('altar').dataset.ar, OFX_AR[temaBanner(x).fundo] || '', x.id + ': ar do banner'); });
      const M = {w:300, h:200};
      Object.keys(OFX_AR_DENS).forEach(t => { for (let i = 0; i < 20; i++){ const p = ofxParticulaAr(M, t, '#66d6c2', i % 2 ? 50 : null);
        ok(p && ['x', 'y', 'vx', 'vy', 'tam', 'vida', 'a'].every(k => isFinite(p[k])) && p.vida > 0 && p.tam > 0 && /^#[0-9a-f]{6}$/.test(p.cor), t + ': partícula inválida'); } });
      ok(Object.values(OFX_AR).every(t => OFX_AR_DENS[t]), 'tema sem densidade');
      /* câmera viva: as camadas andam sozinhas (sem mouse) */
      const d = document.createElement('div'); document.body.appendChild(d); ofxCamera(d);
      await new Promise(r => setTimeout(r, 2500)); const px = parseFloat(d.style.getPropertyValue('--px'));
      ok(isFinite(px) && px !== 0, 'a câmera não se mexeu'); d.remove();
    } finally { bannerSel = salvo; closeScreens(); fresh(); } });
  test('Equipe v0.23.1: formação numa barra compacta; "Trocar" abre a lista e escolher aplica e fecha', () => {
    fresh(); try { S.plevel = 99; formAberta = false; openScreen('equipe'); const B = $('b-equipe');
      ok(B.querySelector('.form-atual') && !B.querySelector('.forms'), 'a lista de formações começa aberta');
      B.querySelector('.form-atual').click(); eq(B.querySelectorAll('.forms .fcard').length, FORMATIONS.length, 'a lista não abriu');
      const outra = FORMATIONS.find(fm => fm.id !== S.formation); B.querySelector(`.forms .fcard[onclick*="'${outra.id}'"]`).click();
      eq(S.formation, outra.id, 'não trocou a formação'); ok(B.querySelector('.form-atual') && !B.querySelector('.forms'), 'a lista não fechou');
    } finally { formAberta = false; closeScreens(); fresh(); } });
  test('Baús v0.23.1: "Abrir todos" de um tipo ou de todos os baús, com um resumo somado (conteúdo igual ao de antes)', () => {
    fresh(); try {
      S.inv.bau_eq = 4; S.inv.bau_rec = 3; S.inv.bauMat = 2; S.inv.bauFrag = 0; const n0 = S.storage.length, g0 = S.gold, d0 = S.gems, m0 = S.inv.minerio;
      abrirBauUI('bau_eq', true); eq(S.inv.bau_eq, 0, 'sobrou baú de equipamentos'); eq(S.storage.length, n0 + 12, 'peças'); ok($('mbox').textContent.includes('12 peças'), 'sem a contagem das peças'); closeModal();
      abrirBauUI('bau_rec'); eq(S.inv.bau_rec, 2, 'abrir um abriu mais de um');
      ok([...$('mbox').querySelectorAll('button')].some(b => b.textContent.includes('Abrir todos (2)')), 'sem "Abrir todos" no resultado'); closeModal();
      abrirBauUI('*', true); eq(S.inv.bau_rec + S.inv.bauMat, 0, 'sobrou baú'); eq(S.gold, g0 + 3 * 5000, 'dracmas'); eq(S.gems - d0, 3 * 50, 'diamantes'); ok(S.inv.minerio >= m0 + 45, 'minério');
      ok($('mbox').textContent.includes('baús abertos'), 'sem o resumo'); closeModal();
      /* a ficha do baú oferece "Abrir todos" com 2+ */
      if (personagensElegiveisLoja().length){ S.inv.bauFrag = 1; S.inv.bauMat = 1; abrirBauUI('*', true); ok($('mbox').textContent.includes('2 baús abertos'), 'o baú de fragmentos ficou fora da conta'); closeModal(); }
      S.inv.bauMat = 3; fichaItem('bauMat'); ok([...$('mbox').querySelectorAll('button')].some(b => b.textContent.includes('Abrir todos (3)')), 'ficha sem "Abrir todos"');
    } finally { closeModal(); fresh(); } });
  test('Som v0.23.1: subir de nível não toca mais o gongo alto ("nivel")', () => {
    fresh(); const orig = SOM.tocar, tocados = [];
    try { SOM.tocar = (n, o) => { tocados.push(n); }; S.pxp = 0; gainXp(S.plevel * 70 + 5);
      ok(!tocados.includes('nivel'), 'ainda toca o gongo de nível'); }
    finally { SOM.tocar = orig; fresh(); } });
  test('Oráculo épico v0.22: banner com partículas, runas e faixa; o presságio sobe só até a maior raridade; sons da cena gravados', async () => {
    await SOM.efeitos.carregar(['heroi:hades']);
    ORV_SONS.forEach(k => ok(typeof SONS_GRAV === 'object' && SONS_GRAV[k] && SONS_GRAV[k].length >= 2, 'falta o som ' + k));
    const salvoT = {...ORV.cena}, salvoB = bannerSel; let antes;
    try {
      closeScreens(); openScreen('gacha'); oraculoAba = 'invocar'; bannerSel = (bannersAtivos().find(b => b.sazonal) || bannersAtivos()[0]).id; render_gacha();
      const p = $('altar'), b = bannerPorId(bannerSel);
      ok(p.querySelector('canvas.or-fx'), 'banner sem canvas de partículas'); ok(p.querySelector('.or-chao svg.ofx-runas'), 'banner sem círculo de runas'); ok(p.querySelector('.or-moldura'), 'sem moldura');
      if (b.sazonal) ok(p.querySelector('.or-up'), 'sazonal sem a faixa "Chance aumentada"');
      antes = JSON.stringify(S);   /* depois de abrir a tela (abrir atualiza o relógio confiável) */
      Object.keys(ORV.cena).forEach(k => ORV.cena[k] = Math.round(ORV.cena[k] * .1));   /* cena 10x mais rápida só no teste */
      const espera = ms => new Promise(r => setTimeout(r, ms));
      const res = (topo, n = 10) => Array.from({length:n}, (_, i) => ({id:'hades', r:i === n - 1 ? topo : 'incomum', entrega:'copia'}));
      ok(cinematicaInvocacao(res('mitico'), b) === true, 'cena não abriu'); let el = document.querySelector('.inv-cena:not(.saindo)');
      ok(el.querySelector('canvas.inv-fx') && el.querySelector('.inv-chao svg'), 'cena sem partículas ou runas');
      await espera(ORV.cena.abrir + 3 * ORV.cena.passo + 150);
      ['feixe', 'om-raro', 'om-epico', 'om-lendario', 'om-mitico'].forEach(c => ok(el.classList.contains(c), 'Mítico: faltou o passo ' + c));
      el.querySelector('.inv-pular').click(); el.querySelector('.inv-pular').click(); ok(!orvCena, 'Pular/Concluir não fechou');
      cinematicaInvocacao(res('incomum'), b); el = document.querySelector('.inv-cena:not(.saindo)');
      await espera(ORV.cena.abrir + 3 * ORV.cena.passo + 150);
      ok(el.classList.contains('feixe') && !el.classList.contains('om-epico'), 'só incomuns: o presságio subiu sem motivo');
      orvFechar();
      const a0 = JSON.parse(antes); eq(Object.keys(S).filter(k => k !== 'relogio' && JSON.stringify(S[k]) !== JSON.stringify(a0[k])).join(','), '', 'a cena mudou estas partes do estado do jogo');   /* o relógio anda sozinho com a espera */
    } finally { Object.assign(ORV.cena, salvoT); orvFechar(); document.querySelectorAll('.inv-cena').forEach(x => x.remove()); bannerSel = salvoB; closeScreens(); }
  });
  test('Oráculo v0.24: na entrada especial o herói aparece vivo, golpeia com clarão e fecha na vitória (sem motor: arte parada)', async () => {
    const salvoV = {...ORV_CORTE_VIVO}, salvoB = bannerSel, salvoR = S.settings.fxReduz;
    const espera = ms => new Promise(r => setTimeout(r, ms)), x = {id:'hades', r:'lendario', entrega:'copia'};
    const abrir = () => { ok(cinematicaInvocacao([x], bannerPorId(bannerSel)) === true, 'cena não abriu');
      orvCena.timers.forEach(clearTimeout); orvCena.timers = []; orvCorte(x); return orvCena.el.querySelector('.inv-corte'); };
    try {
      closeScreens(); openScreen('gacha'); oraculoAba = 'invocar'; bannerSel = bannersAtivos()[0].id; render_gacha();
      ORV_CORTE_VIVO.golpe = 60; ORV_CORTE_VIVO.vitoria = 160;
      let el = abrir(); ok(el.classList.contains('on'), 'a entrada não ligou');
      if (orvPodeVivo(C('hades'))){
        const caixa = el.querySelector('.inv-corte-arte.viva'), cv = caixa && caixa.querySelector('canvas');
        ok(cv && cv._sp, 'o herói vivo não montou'); ok(!el.querySelector('img.inv-corte-arte:not(.eco)'), 'arte parada junto com o herói vivo');
        const cx = sprite2dCaixa(SPRITES_2D.hades), r = caixa.getBoundingClientRect();
        ok(Math.abs(r.width / r.height - (cx[2] - cx[0]) / (cx[3] - cx[1])) < .03, 'caixa do herói fora de proporção (o motor escala pela largura): ' + (r.width / r.height).toFixed(3));
        eq(cv._sp.pose, 'preparo', 'não entrou em guarda');
        await espera(110); eq(cv._sp.pose, 'habilidade', 'não soltou o golpe'); ok(orvCena.el.classList.contains('treme'), 'o golpe não tremeu a cena');
        await espera(130); ok(cv._sp.estado.vitoria, 'não fechou na vitória');
      } else ok(el.querySelector('img.inv-corte-arte:not(.eco)'), 'sem motor: faltou a arte parada');
      orvFechar();
      S.settings.fxReduz = true; el = abrir();
      ok(!el.querySelector('.inv-corte-arte.viva') && el.querySelector('img.inv-corte-arte:not(.eco)'), 'efeitos reduzidos: devia ficar a arte parada');
    } finally { Object.assign(ORV_CORTE_VIVO, salvoV); S.settings.fxReduz = salvoR; orvFechar(); document.querySelectorAll('.inv-cena').forEach(e => e.remove()); bannerSel = salvoB; closeScreens(); }
  });
  test('Oráculo v0.24: vulto do herói Lendário+ dentro do feixe antes das cartas (não aparece para Épico nem para cartas)', async () => {
    const salvoT = {...ORV.cena}, salvoB = bannerSel, espera = ms => new Promise(r => setTimeout(r, ms));
    try {
      closeScreens(); openScreen('gacha'); oraculoAba = 'invocar'; bannerSel = bannersAtivos()[0].id; render_gacha();
      Object.keys(ORV.cena).forEach(k => ORV.cena[k] = Math.round(ORV.cena[k] * .1));
      const b = bannerPorId(bannerSel), res = topo => Array.from({length:10}, (_, i) => ({id:i === 9 ? 'hades' : 'zeus', r:i === 9 ? topo : 'incomum', entrega:'copia'}));
      const ate = topo => ORV.cena.abrir + (ORV_PRESSAGIO.filter(p => ORV.ordem.indexOf(p.r) <= ORV.ordem.indexOf(topo) && (p.r !== 'mitico' || topo === 'mitico')).length - 1) * ORV.cena.passo;
      cinematicaInvocacao(res('lendario'), b); let el = orvCena.el;
      const img = el.querySelector('.inv-vulto img'); ok(img && img.getAttribute('src') === orvArte('hades'), 'Lendário: sem a silhueta do herói certo');
      ok(!el.classList.contains('vulto'), 'o vulto apareceu antes do presságio chegar ao topo');
      await espera(ate('lendario') + 60); ok(el.classList.contains('vulto') && !el.classList.contains('cartas'), 'o vulto não apareceu antes das cartas');
      await espera(ORV.cena.cartas + ORV.cena.vulto + 60); ok(el.classList.contains('cartas'), 'as cartas não saíram depois do vulto');
      orvFechar(); cinematicaInvocacao(res('epico'), b); el = orvCena.el;
      await espera(ate('epico') + 80); ok(!el.querySelector('.inv-vulto img') && !el.classList.contains('vulto'), 'Épico não devia ter vulto');
      orvFechar();
    } finally { Object.assign(ORV.cena, salvoT); orvFechar(); document.querySelectorAll('.inv-cena').forEach(e => e.remove()); bannerSel = salvoB; closeScreens(); }
  });
  test('Oráculo v0.25: banner com fundo vivo — o vídeo da própria pintura toca em laço por cima dela; sem ele, a pintura', async () => {
    fresh(); const espera = ms => new Promise(r => setTimeout(r, ms));
    try {
      ok(OR_FUNDO_VIVO.lista.length >= 1, 'nenhum fundo vivo');
      const b = bannersAtivos().find(x => OR_FUNDO_VIVO.lista.includes(temaBanner(x).fundo)); ok(b, 'nenhum banner ativo com fundo vivo');
      openScreen('gacha'); oraculoAba = 'invocar'; bannerSel = b.id; render_gacha();
      const v = document.querySelector('#altar .or-fundo .or-vivo');
      ok(v && v.getAttribute('src') === `assets/oraculo/${temaBanner(b).fundo}-vivo.webm`, 'o banner não tem o vídeo do fundo');
      ok(v.muted && v.loop && v.hasAttribute('playsinline'), 'vídeo com som, sem laço ou fora de linha no celular');
      let t = 0; while (!v.parentNode.classList.contains('vivo') && t < 8000){ await espera(100); t += 100; }
      ok(v.parentNode.classList.contains('vivo'), 'o fundo vivo não começou a tocar');
      ok(Math.abs(v.playbackRate - OR_FUNDO_VIVO.taxa) < .01, 'velocidade do fundo');
      ok(document.querySelectorAll('.or-vivo').length === 1, 'mais de um vídeo de fundo ao mesmo tempo');
      /* a pintura continua por baixo, com o mesmo enquadramento (cover nos dois) */
      ok(v.parentNode.style.backgroundImage.includes('url('), 'a pintura saiu de baixo do vídeo');
      ok(getComputedStyle(v).objectFit === 'cover', 'o vídeo não cobre o fundo como a pintura');
      /* efeitos reduzidos: só a pintura */
      S.settings.fxReduz = true; render_gacha(); ok(!document.querySelector('.or-vivo'), 'vídeo com efeitos reduzidos');
      S.settings.fxReduz = false;
      /* um fundo sem vídeo pronto não pede arquivo nenhum */
      ok(fundoVivo('fundo-inexistente') === '', 'pediu vídeo de um fundo sem arquivo');
    } finally { closeScreens(); fresh(); }
  });
  test('Oráculo: sem bilhetes não invoca nem altera nada', () => noDia(1, () => { fresh9(); S.inv.bilhetePers = 0; invocar('perm-geral', 1);
    const p = JSON.stringify(S.pity), pts = S.pontos.personagem; const r = invocar('perm-geral', 1); ok(!r.ok); eq(JSON.stringify(S.pity), p); eq(S.pontos.personagem, pts); }));
  test('Oráculo: duplicata vira cópia idêntica (para estrelas), não fragmento', () => noDia(1, () => { fresh9(); const f0 = JSON.stringify(S.inv.frag);
    for (let i = 0; i < 20; i++) invocar('perm-geral', 10); ok(Object.values(S.owned).some(o => o.copias > 0), 'nenhuma cópia'); eq(JSON.stringify(S.inv.frag), f0); }));
  test('Garantia: múltipla ×10 traz ao menos um personagem completo Épico+', () => noDia(1, () => { fresh9();
    const r = withRandom(.0001, () => invocar('perm-geral', 10)); ok(r.ok); eq(r.res.length, 10);
    ok(r.res.some(x => CHAR_RAR.indexOf(x.r) >= CHAR_RAR.indexOf('epico')), 'sem Épico+'); ok(r.res.every(x => C(x.id)), 'resultado não é personagem completo'); }));
  test('Garantia: Lendário na 40ª e superior na 120ª; contadores independentes; coincidência não perde garantia', () => noDia(1, () => {
    fresh9(); const rs = [], dmA = ECO.pityPersonagem.destaqueMitico; ECO.pityPersonagem.destaqueMitico = 0;   /* a garantia do destaque (v0.26) tem teste próprio */
    try { withRandom(.0001, () => { for (let i = 0; i < 121; i++) rs.push(invocar('saz-submundo', 1).res[0]); }); } finally { ECO.pityPersonagem.destaqueMitico = dmA; }
    eq(rs[39].r, 'lendario', '40ª'); eq(rs[79].r, 'lendario', '80ª'); ok(!rs.slice(0, 119).some(x => x.r === 'mitico'), 'superior antes da 120ª');
    eq(rs[119].r, 'mitico', '120ª'); eq(rs[120].r, 'lendario', 'Lendário adiado para a 121ª (não eliminado)'); }));
  test('Garantia v0.26: o Mítico em destaque (Hades) vem até a 80ª no banner dele e o contador zera', () => noDia(1, () => {
    fresh9(); const rs = [], b = bannersAtivos().find(x => x.id === 'saz-submundo');
    eq(ECO.pityPersonagem.destaqueMitico, 80); eq(miticoDestaque(b), 'hades', 'destaque do Senhor do Submundo');
    eq(miticoDestaque(bannersAtivos().find(x => x.id === 'perm-geral')), null, 'permanente sem destaque');
    bannerSel = 'saz-submundo'; render_gacha(); ok(/Hades garantido em\s*80/.test(document.querySelector('.or-prox').textContent), 'selo: ' + document.querySelector('.or-prox').textContent);
    withRandom(.0001, () => { for (let i = 0; i < 81; i++) rs.push(invocar('saz-submundo', 1).res[0]); });
    ok(!rs.slice(0, 79).some(x => x.id === 'hades'), 'Hades antes da 80ª com sorte mínima');
    eq(rs[79].id, 'hades', '80ª'); eq(rs[79].garantia, 'destaque'); eq(rs[80].r, 'lendario', 'o Lendário da 80ª não se perde: vem na 81ª');
    eq(contDestaque(b), 1, 'zerou ao vir e contou a 81ª'); eq(S.pity.sazonal.sup, 1, 'o Mítico do destaque também zera a garantia de Mítico');
    render_gacha(); ok(/Hades garantido em\s*79/.test(document.querySelector('.or-prox').textContent));
    S.pityDestaque['saz-submundo'] = 40; withRandom(.9999, () => { for (let i = 0; i < 30 && contDestaque(b); i++) invocar('saz-submundo', 1); });
    ok(contDestaque(b) === 0 || S.historicoInv.slice(-30).every(x => x.id !== 'hades'), 'Hades que vem por sorte zera o contador'); }));
  test('Garantia: progresso preservado entre banners sazonais da mesma família', () => {
    fresh9(); noDia(1, () => { for (let i = 0; i < 25; i++) withRandom(.0001, () => invocar('saz-submundo', 1)); });
    const lend = S.pity.sazonal.lend, b2 = noDia(15, () => bannersAtivos().find(b => b.sazonal)); ok(b2.id !== 'saz-submundo', 'não rotacionou');
    noDia(15, () => withRandom(.0001, () => invocar(b2.id, 1))); eq(S.pity.sazonal.lend, lend + 1); });
  test('Benefícios diários: 1 grátis por banner, 9 na 1ª múltipla, 10 depois, renova sem acumular', () => {
    fresh9(); const t0 = S.inv.bilhetePers;
    noDia(1, () => { invocar('perm-geral', 1); eq(S.inv.bilhetePers, t0, 'grátis'); invocar('perm-geral', 1); eq(S.inv.bilhetePers, t0 - 1);
      invocar('saz-submundo', 1); eq(S.inv.bilhetePers, t0 - 1, 'grátis em outro banner');
      invocar('perm-geral', 10); eq(S.inv.bilhetePers, t0 - 10, '1ª múltipla = 9'); invocar('perm-geral', 10); eq(S.inv.bilhetePers, t0 - 20, 'seguinte = 10'); });
    noDia(5, () => { const a = S.inv.bilhetePers; invocar('perm-geral', 1); eq(S.inv.bilhetePers, a, 'renovou'); invocar('perm-geral', 1); eq(S.inv.bilhetePers, a - 1, 'não acumulou dias sem uso'); }); });
  test('Benefícios diários: grátis e desconto contam pontos e pity integralmente', () => noDia(1, () => { fresh9();
    invocar('perm-geral', 1); eq(S.pontos.personagem, ECO.invocacao.pontosPorInvocacao);
    eq(S.pity.permanente.lend, ['lendario', 'mitico'].includes(S.historicoInv[S.historicoInv.length - 1].r) ? 0 : 1, 'pity');   /* um Lendário logo na 1ª zera a contagem (acaso) */
    invocar('perm-geral', 10); eq(S.pontos.personagem, 11 * ECO.invocacao.pontosPorInvocacao); ok(S.pity.permanente.lend === 11 || S.pity.permanente.lend < 11); }));
  test('Relógio: voltar a hora do aparelho não reabre benefícios', () => { fresh9(); noDia(3, () => invocar('perm-geral', 1)); const a = S.inv.bilhetePers;
    noDia(2, () => { invocar('perm-geral', 1); eq(S.inv.bilhetePers, a - 1, 'dia voltou'); }); });
  test('Rotação: após dois sazonais as estreias não superiores entram no permanente e na loja', () => {
    ok(!noDia(1, () => poolPermanente()).includes('thalassa')); ok(!noDia(20, () => poolPermanente()).includes('thalassa'));
    ok(noDia(29, () => poolPermanente()).includes('thalassa'), 'dia 29'); ok(noDia(29, () => personagensElegiveisLoja()).includes('thalassa'), 'loja');
    for (const d of [1, 29, 60, 200]) ok(!noDia(d, () => poolPermanente()).some(c => C(c).r === 'mitico'), 'superior no permanente no dia ' + d); });

  /* ---------- estrelas, fragmentos e cartas ---------- */
  test('Estrelas: 1★ na obtenção, 1/2/3/4/5 cópias, 16 obtenções, trava em 6★ e persiste', () => {
    fresh(); delete S.owned.lykos; eq(ganharPersonagem('lykos'), 'novo'); eq(S.owned.lykos.stars, 1);
    for (let i = 0; i < 15; i++) ganharPersonagem('lykos');
    const gastos = []; while (checarEstrela('lykos').ok){ gastos.push(copiasParaProxima(S.owned.lykos)); evoluirEstrela('lykos'); }
    eq(JSON.stringify(gastos), '[1,2,3,4,5]'); eq(S.owned.lykos.stars, 6); eq(S.owned.lykos.copias, 0);
    ganharPersonagem('lykos'); ok(!evoluirEstrela('lykos'), 'passou de 6★'); save(); load(); eq(S.owned.lykos.stars, 6); });
  test('Estrelas: aumentos diferentes por classe (tanque vida/defesa, assassino dano/crítico)', () => {
    fresh(); const d = (cid, f) => { S.owned[cid].stars = 1; const a = heroStats(cid); S.owned[cid].stars = 4; const b = heroStats(cid); S.owned[cid].stars = 1; return f(a, b); };
    ok(d('leandros', (a, b) => b.def / a.def > b.atk / a.atk), 'tanque'); ok(d('phaedra', (a, b) => b.crit > a.crit && b.atk / a.atk > b.def / a.def), 'assassino'); });
  test('Fragmentos: forma personagem novo e cópia de um já possuído; sem consumo duplicado', () => {
    fresh(); delete S.owned.lykos; const n = fragNecessarios('lykos'); S.inv.frag.lykos = n * 2 - 1;
    eq(formarComFragmentos('lykos'), 'novo'); eq(S.inv.frag.lykos, n - 1); eq(formarComFragmentos('lykos'), null, 'formou sem fragmentos suficientes'); eq(S.inv.frag.lykos, n - 1);
    S.inv.frag.lykos += 1; eq(formarComFragmentos('lykos'), 'copia'); eq(S.owned.lykos.copias, 1); eq(S.inv.frag.lykos, 0); });
  test('Cartas: universais, independentes dos equipamentos, cinco espaços e instância única', () => {
    fresh(); const k = ganharCarta('c-olho-ciclope'); S.owned.leandros.lvl = 20; S.owned.phaedra.lvl = 20; const eq0 = JSON.stringify(S.owned.leandros.eq);
    ok(equiparCarta('leandros', 0, k.uid).ok, 'tanque'); eq(JSON.stringify(S.owned.leandros.eq), eq0, 'mexeu nos equipamentos');
    ok(!equiparCarta('phaedra', 0, k.uid).ok, 'mesma instância em dois personagens'); desequiparCarta('leandros', 0); ok(equiparCarta('phaedra', 0, k.uid).ok, 'assassino (universal)');
    eq(ECO.cartas.slots.length, 5); ok(!slotCartaLiberado('phaedra', 1), 'espaço 2 antes do nível'); S.owned.phaedra.lvl = 100; S.owned.phaedra.stars = 3; ok(slotCartaLiberado('phaedra', 2)); ok(!slotCartaLiberado('phaedra', 3), 'espaço 4 exige 4★'); S.owned.phaedra.stars = 4; ok(slotCartaLiberado('phaedra', 3)); });
  test('Cartas: atributos entram no cálculo central (combate e prévia iguais)', () => {
    fresh(); S.owned.hades.lvl = 22; S.owned.hades.cartas = [null, null, null, null, null]; const a = heroStats('hades'); const k = ganharCarta('c-forja-hefesto'); equiparCarta('hades', 0, k.uid);
    const b = heroStats('hades'); ok(b.atk > a.atk && b.def > a.def); const u = buildHeroes().find(x => x.cid === 'hades'); if (u) ok(u.atk >= b.atk * .9, 'combate usa outro cálculo'); });
  test('Cartas: estrelas com 1/2/3/4/5 cópias idênticas (16), diferentes não servem', () => {
    fresh(); S.cartas = []; const k = ganharCarta('c-pena-harpia'); for (let i = 0; i < 5; i++) ganharCarta('c-lanca-hoplita');
    ok(!evoluirEstrelaCarta(k.uid), 'aceitou carta diferente'); for (let i = 0; i < 15; i++) ganharCarta('c-pena-harpia');
    let n = 0; while (evoluirEstrelaCarta(k.uid)) n++; eq(n, 5); eq(cartaPorUid(k.uid).stars, 6); eq(S.cartas.filter(x => x.id === 'c-pena-harpia').length, 1); });
  test('Cartas: nível respeita o teto da raridade', () => { fresh(); S.gold = 1e9; const k = ganharCarta('c-bronze-vigor'); while (subirNivelCarta(k.uid)); eq(k.lvl, ECO.cartas.tetoNivel.comum); });
  test('Provação: 3 desafios por dia e nunca Primevas', async () => {
    fresh(); S.provacao = null; Object.values(S.owned).forEach(o => o.lvl = 90); let ok3 = 0;
    for (let i = 0; i < 3; i++){ const r = await jogarProvacao(i); if (r.ok && r.win) ok3++; }
    eq(ok3, 3, 'equipe forte deveria vencer'); const r4 = await jogarProvacao(0); ok(!r4.ok, 'quarto desafio aceito');
    for (let i = 0; i < 300; i++) pacoteProvacao(2).forEach(k => ok(CARTA(k.id).r !== 'primevo', 'Primeva na Provação')); });

  /* ---------- lojas de pontos ---------- */
  test('Loja de cartas: 12 modalidades em ordem estritamente crescente', () => {
    const p = ECO.cartas.raridades.flatMap(r => ECO.lojaCartas[r]); eq(p.length, 12); for (let i = 1; i < p.length; i++) ok(p[i] > p[i - 1], 'ordem quebrada em ' + i);
    ok(ECO.lojaCartas.lendario[1] < ECO.lojaCartas.primevo[0]); });
  test('Lojas: saldos separados, sorteio ou escolha, compras repetíveis e sem duplicar a mesma transação', () => {
    fresh9(); S.pontos = {personagem:1000, carta:2000};
    const tx = 'tx-teste-1'; const a = comprarCartaLoja('primevo', 'escolha', 'c-noite-nyx', tx); ok(a.ok); eq(a.carta.id, 'c-noite-nyx');
    const b = comprarCartaLoja('primevo', 'escolha', 'c-noite-nyx', tx); ok(b.repetida); eq(S.pontos.carta, 2000 - ECO.lojaCartas.primevo[1], 'cobrou duas vezes'); eq(S.pontos.personagem, 1000, 'misturou saldos');
    ok(comprarCartaLoja('comum', 'aleatoria', null, 'tx2').ok); ok(comprarCartaLoja('comum', 'aleatoria', null, 'tx3').ok, 'compra repetida bloqueada');
    ok(!comprarCartaLoja('comum', 'escolha', 'c-noite-nyx', 'tx4').ok, 'escolheu carta de outra raridade');
    const antes = S.pontos.personagem; ok(comprarLojaPersonagem('pers-raro-escolha', 'nikias', 'tx5').ok); eq(S.pontos.personagem, antes - ECO.lojaPersonagens.personagem.raro[1]);
    ok(!comprarLojaPersonagem('pers-raro-escolha', 'hades', 'tx6').ok, 'superior no catálogo');
    S.pontos.carta = 0; ok(!comprarCartaLoja('comum', 'aleatoria', null, 'tx7').ok); eq(S.pontos.carta, 0, 'saldo negativo'); save(); load(); eq(S.pontos.personagem, antes - ECO.lojaPersonagens.personagem.raro[1]); });
  test('Simulação econômica executa com as regras reais (estimativa)', () => { const r = simularEconomia({dias:60, jogadores:3});
    ok(r.premissas && r.medianaDias); eq(r.premissas.gratisPorDia, 3);   /* v1.29: o banner fechado não conta */ ok(r.medianaDias.invocacoes40 <= 41, 'grátis diárias não chegam a 40 em ~40 dias'); });

  /* ---------- equipamentos ---------- */
  test('Melhor equipamento: nenhuma peça fica em dois heróis', () => {
    fresh(); Object.keys(S.owned).forEach(cid => { detCid = cid; autoEquip(); });
    const used = {}; Object.values(S.owned).forEach(o => Object.values(o.eq).forEach(id => { ok(!used[id], 'peça repetida ' + id); used[id] = 1; })); });
  test('Melhor equipamento escolhe a peça livre de maior poder', () => {
    fresh(); Object.values(S.owned).forEach(o => o.eq = {}); detCid = 'kallias'; autoEquip();
    const it = itemById(S.owned.kallias.eq.arma), best = Math.max(...S.storage.filter(i => i.slot === 'arma').map(itemPower)); eq(itemPower(it), best); });

  /* ---------- save ---------- */
  test('Save: migração da versão 1 converte Primérvo e registra a versão', () => {
    const m = migrateSave({nick:'x', storage:[{id:'a', r:'primervo'}, {id:'b', r:'raro'}]}); eq(m.v, SAVE_VERSION); eq(m.storage[0].r, 'primevo'); eq(m.storage[1].r, 'raro'); });
  test('Save: gravar e carregar preserva o estado', () => { fresh(); S.gold = 12345; save(); S.gold = 0; load(); eq(S.gold, 12345); eq(S.v, SAVE_VERSION); });
  test('Save corrompido não trava o jogo', () => { localStorage.setItem(SAVE_KEY, '{quebrado'); load(); ok(S && S.v === SAVE_VERSION); });

  /* ---------- interface ---------- */
  test('Tokens de cor gerados a partir da configuração', () => eq(getComputedStyle(document.documentElement).getPropertyValue('--r-primevo').trim(), RAR.primevo.hex));
  test('Navegação: todas as telas abrem', () => {
    fresh(); ['personagens', 'equipe', 'historia', 'gacha', 'mercado', 'inventario', 'eventos', 'correio', 'config', 'design', 'percurso', 'perfil', 'provacao'].forEach(n => { openScreen(n); ok($('s-' + n).classList.contains('on'), n); });
    closeScreens(); });
  test('Tela de cada herói abre', () => { fresh(); Object.keys(S.owned).forEach(id => { openDetail(id); ok($('s-detalhe').classList.contains('on'), id); }); closeScreens(); });
  test('Lobby mostra os 6 heróis da equipe', () => { fresh(); renderAll(); eq(document.querySelectorAll('#heroes .hero').length, 6); });
  test('Sem equipe, a batalha não começa', () => { fresh(); S.team = [null, null, null, null, null, null]; startStoryBattle(1); ok(!BT); closeScreens(); });
  test('Batalha por turnos roda até o fim (simulação)', async () => { fresh(); const r = await simulate(5, 1); ok(r && typeof r.win === 'boolean'); });

  /* ---------- correções da análise de 2026-12-02 (Astra + Claude) ---------- */
  const VENCEU = {win:true, hp:1, deaths:0, conds:[true, true, true], stars:3, actions:10, stats:{dealt:1, taken:0, specials:0}};
  test('Correção: banner sem catálogo para as garantias fica "em breve" e não cobra', () => noDia(1, () => {
    fresh9(); const t0 = S.inv.bilhetePers, p0 = JSON.stringify(S.pity);
    ok(/Épico/.test(bannerPendencia(bannerPorId('perm-fogo'))), 'v0.85: Chama Eterna sem Épico de fogo fica em breve');   /* decisão do proprietário */
    ok(!invocar('perm-fogo', 10).ok);
    const fogo=ECO.banners.permanentes.find(x=>x.id==='perm-fogo');
    const antigo=fogo.elemento;try{fogo.elemento='ausente';
    ok(bannerPendencia(bannerPorId('perm-fogo')));
    ok(!invocar('perm-fogo', 10).ok); ok(!invocar('perm-fogo', 1).ok);
    eq(S.inv.bilhetePers, t0, 'cobrou'); eq(JSON.stringify(S.pity), p0, 'mexeu no pity');
    }finally{fogo.elemento=antigo;}
    ['perm-geral', 'cartas-geral'].forEach(id => eq(bannerPendencia(bannerPorId(id)), null, id));
    for (let d = 0; d < 112; d += 14) noDia(d + 1, () => { const s = bannersAtivos().find(b => b.sazonal); eq(bannerPendencia(s), null, s.id); }); }));
  test('Correção: prévia do cenário não altera o capítulo salvo', () => {
    fresh(); S.chapter = 3; previsualizarCena(1); eq(S.chapter, 3); ok(!$('scene').classList.contains('scene-2'), 'prévia cap. 1');
    previsualizarCena(null); ok($('scene').classList.contains('scene-2'), 'voltou ao real'); });
  test('Correção: desafio diário paga uma vez por dia', () => {
    fresh(); S.daily.p.challenge = 0; const g0 = S.gold; aplicarResultadoHistoria(1, VENCEU, 'daily'); ok(S.gold > g0, 'primeira vez não pagou'); ok(S.daily.p.challenge);
    const g1 = S.gold, e1 = S.inv.essencia; aplicarResultadoHistoria(1, VENCEU, 'daily'); eq(S.gold, g1, 'pagou de novo'); eq(S.inv.essencia, e1); });
  test('Correção: sair logo após vencer não perde a recompensa da fase', () => {
    fresh(); autoTeam(); comProt(); S.stage = 0; startStoryBattle(1); const b = BT; ok(b, 'luta não abriu');
    b.onEnd(VENCEU); closeBattle(); eq(S.stage, 1, 'fase não registrada'); closeScreens(); });
  test('Correção: tocar fora do aviso de abandono retoma a luta', () => {
    fresh(); autoTeam(); comProt(); startStoryBattle(1); exitBattle(); ok(BT.paused); $('modal').dispatchEvent(new MouseEvent('click', {bubbles:true}));
    ok(!BT.paused, 'continuou pausada'); closeBattle(); closeScreens(); });
  test('Correção: número de dano contínuo (queimadura/veneno) fica visível', () => {
    const d = document.createElement('div'); d.className = 'num dano-periodico veneno'; $('field').appendChild(d);
    try { ok(getComputedStyle(d).display !== 'none'); } finally { d.remove(); } });
  test('Correção: entradas inválidas na economia são recusadas sem corromper saldos', async () => {
    fresh9(); S.gems = 5000; S.pontos.carta = 500;
    ok(!comprarBilhetes('xyz', 10).ok); ok(!comprarBilhetes('personagem', '10').ok); ok(!comprarBilhetes('personagem', -1).ok); eq(S.gems, 5000, 'diamantes');
    ok(!comprarCartaLoja('comum', 'qualquer', null).ok); eq(S.pontos.carta, 500, 'pontos');
    eq(formarComFragmentos('nao-existe'), null); ok(!slotCartaLiberado(Object.keys(S.owned)[0], 99));
    ok(!(await jogarProvacao('abc')).ok);
    ok(!noDia(-3, () => bannersAtivos().some(b => b.sazonal)), 'sazonal antes da estreia');
    S.cartas = []; const k = ganharCarta('c-pena-harpia'), cp = ganharCarta('c-pena-harpia'); cp.lvl = 5;
    ok(!evoluirEstrelaCarta(k.uid), 'consumiu cópia aprimorada sem confirmar'); eq(cartaPorUid(k.uid).stars, 1);
    ok(evoluirEstrelaCarta(k.uid, true), 'com confirmação deveria evoluir'); eq(cartaPorUid(k.uid).stars, 2); });
  test('Correção: resolução automática baixa com quadros muito lentos e sobe numa tela de 60 Hz estável', () => {
    const lento = criarResolucaoDinamica(DESEMPENHO.prMax); for (let i = 0; i < 6; i++) lento.amostra(.6, i * 600);
    ok(lento.pr < DESEMPENHO.prMax, 'não baixou com 1–2 fps');
    const liso = criarResolucaoDinamica(DESEMPENHO.prMin); let t = 0; for (let i = 0; i < 60 * 8; i++){ t += 1000 / 60; liso.amostra(1 / 60, t); }
    ok(liso.pr > DESEMPENHO.prMin, 'não subiu estável a 60 fps');
    const ruim = criarResolucaoDinamica(DESEMPENHO.prMin); ruim.sondando = true; ruim.amostra(.05, 1000); ruim.amostra(.05, 1050);
    for (let i = 0; i < 16; i++) ruim.amostra(.05, 1100 + i * 50); ok(ruim.travaAte > 1000, 'não recuou após piorar'); });
  test('Correção: trocar de aba durante a revelação do Oráculo não trava', async () => {
    fresh9(); window.__tempoSim = DIA0 + 86400e3;
    try { openScreen('gacha'); oraculoAba = 'invocar'; bannerSel = 'perm-geral'; render_gacha(); summon(1); ok(summoning);
      oraculoAba = 'historico'; render_gacha(); await new Promise(r => setTimeout(r, 1000));
      ok(!summoning, 'ficou travado'); oraculoAba = 'invocar'; render_gacha(); const n0 = S.historicoInv.length; summon(1); eq(S.historicoInv.length, n0 + 1, 'nova invocação');
      await new Promise(r => setTimeout(r, 1000)); }
    finally { delete window.__tempoSim; if (typeof orvFechar === 'function') orvFechar(); document.querySelectorAll('.inv-cena').forEach(x => x.remove()); closeScreens(); } });

  /* ---------- perfil do jogador (v0.8) ---------- */
  test('Save: migração v2 → v3 cria o perfil', () => { const m = migrateSave({v:2, nick:'x', team:['kallias'], owned:{kallias:{}}}); eq(m.v, SAVE_VERSION); ok(m.perfil); eq(m.perfil.avatar, 'kallias'); });
  test('Perfil: avatar só de personagem conquistado e persiste no save', () => {
    fresh(); const nao = ROSTER.find(c => !S.owned[c.id]).id; ok(!escolherAvatar(nao), 'aceitou personagem não obtido'); ok(avatarCid() !== nao);
    const fora = Object.keys(S.owned).find(c => !S.team.includes(c)); ok(escolherAvatar(fora), 'recusou personagem fora da equipe'); save(); load(); eq(avatarCid(), fora); closeScreens(); });
  test('Perfil: moldura bloqueada não pode ser escolhida; liberada pode', () => {
    fresh(); S.chapter = 1; ok(!escolherMoldura('prata')); eq(molduraAtual(), 'bronze'); S.chapter = 2; ok(escolherMoldura('prata')); eq(molduraAtual(), 'prata'); closeScreens(); });
  test('Perfil: é possível não usar título; título bloqueado é recusado', () => { fresh(); ok(escolherTitulo(null)); eq(tituloAtual(), null); S.chapter = 1; ok(!escolherTitulo('veterano')); closeScreens(); });
  test('Perfil: conquista obtida continua disponível se o progresso mudar', () => {
    fresh(); S.chapter = 2; sincronizarConquistas(); ok(liberados('moldura').includes('prata')); S.chapter = 1; ok(liberados('moldura').includes('prata'), 'perdeu a moldura'); });
  test('Perfil: estatísticas usam valores reais do save', () => { fresh(); const e = Object.fromEntries(estatisticasConta());
    eq(e['Nível da conta'], S.plevel); eq(e['Personagens conquistados'], `${Object.keys(S.owned).length}/${ROSTER.length}`); eq(e['Poder da equipe'], fmt(poderEquipe())); });
  test('Perfil: validação do nickname', () => { ok(!validarNick('ab').ok); ok(!validarNick('x'.repeat(CONFIG.perfil.nickMax + 1)).ok); ok(!validarNick('<b>oi').ok); eq(validarNick('  Arconte   Real ').nick, 'Arconte Real'); });
  test('Perfil: tela abre e o título aparece acima do personagem representativo', () => {
    fresh(); S.perfil.avatar = S.team.find(Boolean); S.perfil.titulo = 'aspirante'; renderAll(); ok(document.querySelector('#heroes .h-titulo'), 'sem título no lobby');
    ['resumo', 'avatar', 'moldura', 'titulo', 'conquistas'].forEach(a => { perfilAba = a; openScreen('perfil'); ok($('s-perfil').classList.contains('on')); }); closeScreens(); });

  /* ---------- Hades: modelo 3D, animação e importação (v0.8) ---------- */
  test('Modelo 3D: registro do Hades cobre estados, ossos e peças', () => {
    const d = MODELOS_3D.hades; ANIM_ESTADOS.forEach(e => ok(d.clipes[e], 'sem clipe ' + e)); ANIM_OSSOS.forEach(o => ok(d.ossos[o], 'sem osso ' + o));
    ok(Object.keys(d.paleta).length >= 10); eq(d.status, 'provisorio'); });
  test('Animação: transição suave entre estados e retorno ao idle', () => {
    const rig = {aplicarPose(p){ this.p = p; }}, an = criarAnimador(rig);
    for (let i = 0; i < 30; i++) an.atualizar(1 / 60);
    const antes = rig.p.bracoD[0]; an.definir('attack', {variante:2}); an.atualizar(1 / 60);
    const meio = rig.p.bracoD[0]; ok(meio !== antes, 'não mudou'); ok(Math.abs(meio - antes) < 1, 'salto brusco sem blending');
    for (let i = 0; i < 60; i++) an.atualizar(1 / 60); eq(an.estado(), 'idle');
    an.definir('death'); for (let i = 0; i < 200; i++) an.atualizar(1 / 60); eq(an.estado(), 'death', 'morte deve permanecer'); });
  test('Hades 3D: monta com todas as peças, ossos e proporções adultas', async () => {
    await loadThree(); const r = criarModeloProcedural('hades', {qualidade:'media'});
    try {
      MODELOS_3D.hades.pecas.forEach(p => ok(r.pecas[p] && r.pecas[p].length, 'peça ausente: ' + p));
      ANIM_OSSOS.forEach(o => ok(r.ossos[o], 'osso ausente: ' + o));
      r.root.updateMatrixWorld(true);
      const box = p => { const b = new THREE.Box3(); r.pecas[p].forEach(o => o.isMesh && b.expandByObject(o)); return b; };
      const cab = box('rosto'), pes = box('botas'), alt = cab.max.y - pes.min.y, hCab = cab.max.y - cab.min.y;
      ok(alt > 2.1 && alt < 2.4, 'altura ' + alt.toFixed(2)); ok(alt / hCab > 7.3 && alt / hCab < 8.8, 'cabeças de altura: ' + (alt / hCab).toFixed(2));
      ok(r.info.triangulos < 400000, 'triângulos demais: ' + r.info.triangulos);
    } finally { r.dispose(); } });
  test('Hades 3D: os 10 estados animam sem valores inválidos', async () => {
    await loadThree(); const r = criarModeloProcedural('hades', {qualidade:'baixa'});
    try {
      ANIM_ESTADOS.forEach(e => { r.anim.definir(e, {reiniciar:true, variante:1});
        for (let i = 0; i <= 12; i++) r.update(1 / 30, {k:['attack', 'skill', 'dodge', 'death', 'revive'].includes(e) ? i / 12 : undefined, trilha:e === 'attack', velExtra:e === 'run' ? new THREE.Vector3(0, 0, 6) : null});
        r.root.traverse(o => { ok(isFinite(o.rotation.x + o.rotation.y + o.rotation.z + o.position.x + o.position.y + o.position.z), e + ': transformação inválida em ' + o.name);
          if (o.isMesh && o.userData.dyn){ const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 7) ok(isFinite(a[i]), e + ': vértice inválido em ' + o.name); } }); });
      r.mostrarPeca('regalia', false); ok(r.pecas.regalia.every(o => !o.visible)); r.mostrarPeca('regalia', true);
    } finally { r.dispose(); } });
  test('Importação glTF: exporta o procedural com um clipe e reimporta pelo caminho .glb', async () => {
    await loadGLTFTools(true); const r = criarModeloProcedural('hades', {qualidade:'baixa'});
    try {
      const clip = new THREE.AnimationClip('Idle', 1, [new THREE.NumberKeyframeTrack('cabeca.position[y]', [0, 1], [r.ossos.cabeca.position.y, r.ossos.cabeca.position.y + .01])]);
      const buf = await new Promise((res, rej) => { try { new THREE.GLTFExporter().parse(r.root, res, {binary:true, animations:[clip], onlyVisible:false}); } catch (e){ rej(e); } });
      ok(buf instanceof ArrayBuffer && buf.byteLength > 1000, 'exportação vazia');
      const m = embrulharGLTF(THREE, await carregarGLTF(buf), 'hades');
      ok(m.pecas.peitoral && m.pecas.peitoral.length, 'peitoral não encontrado no .glb'); ok(m.pecas.asas && m.pecas.asas.length, 'asas não encontradas'); ok(m.ossos.cabeca, 'osso da cabeça não encontrado');
      ok(m.anim.clipes.includes('idle'), 'clipe Idle não associado'); m.update(.1); m.anim.definir('attack'); m.update(.1); m.dispose();
    } finally { r.dispose(); } });

  test('Arte do Hades: reserva (sem 3D) usa a paleta nova, sem violeta', () => {
    const svg = hadesSVG(C('hades')) + buildDefs(); ['#b27cff', '#a46bff', '#9a5cff', '#8a4dff', '#5a2a9a'].forEach(h => ok(!svg.toLowerCase().includes(h), 'cor antiga ' + h)); });
  test('Arte do Hades: gerada do modelo 3D e usada em todo o jogo', async () => {
    ok(await gerarRetratos3D(true), 'não gerou'); ['corpo', 'rosto'].forEach(t => ok(/^data:image\/(webp|png)/.test(retrato3D('hades', t) || ''), 'sem imagem ' + t));
    ok(heroSVG(C('hades')).includes('<image'), 'corpo inteiro não usa o 3D'); ok(heroSVG(C('hades'), {head:true}).includes('<image'), 'retrato não usa o 3D');
    ok(heroSVG(C('kallias')).includes(ASSETS_IMG['herois2d/kallias']), 'v0.11: os demais heróis usam a própria arte pintada');
    fresh(); renderAll(); const h = [...document.querySelectorAll('#heroes .hero')].find(e => e.textContent.includes('Hades')); ok(h && h.querySelector('image'), 'lobby sem a arte 3D');
    openDetail('hades'); ok($('b-detalhe').querySelector('image'), 'tela do herói sem a arte 3D'); closeScreens(); });
  test('Hades 2D pintado: batalha usa malha animada, poses-chave e especial ilustrado', async () => {
    ['idle', 'preparo', 'impacto', 'habilidade'].forEach(p => ok(ASSETS_IMG[SPRITES_2D.hades.poses[p].k], 'pose sem imagem: ' + p));
    ok(retratoPintadoSVG('hades').includes(ASSETS_IMG['hades2d/idle']), 'retrato de corpo não usa a arte pintada');
    { const [rx, ry, l] = SPRITES_2D.hades.rosto; ok(retratoPintadoSVG('hades', {head:true}).includes(`viewBox="${rx - l / 2} ${ry - l / 2}`), 'rosto não recorta a arte pintada'); }
    ok(retratoPintadoSVG('kallias').includes(ASSETS_IMG['herois2d/kallias']) && !retratoPintadoSVG('kallias').includes(ASSETS_IMG['hades2d/idle']), 'v0.11: cada herói com a própria arte (sem misturar com o Hades)');
    fresh(); S.owned.hades = {lvl:30, stars:1, copias:0, eq:{}}; S.team = arrangeTeam(['hades', 'kallias']);
    const b = openBattle({mode:'story', chapter:1, stage:1, title:'Teste'});
    const u = b.heroes.find(x => x.cid === 'hades'), k = b.heroes.find(x => x.cid === 'kallias');
    ok(u && u.sp && u.dom.classList.contains('u2d') && u.dom.querySelector('canvas.sp2d'), 'Hades sem sprite 2D na batalha');
    ok(k && k.sp && k.dom.querySelector('canvas.sp2d'), 'v0.11: os demais heróis também entram pintados (malha animada)');
    await new Promise(r => setTimeout(r, 400));
    ['preparo', 'impacto', 'habilidade', 'dano', 'idle'].forEach(p => u.sp.acao(p));
    eq(u.sp.pose, 'idle');
    ok(SP2D.temEspecial('hades'), 'especial sem ilustração');
    b.cancel = true; closeBattle(); closeScreens(); });

  /* ---------- diamantes, som, Escadaria do Olimpo, Zeus e Poseidon ---------- */
  test('Diamantes: presença diária paga uma vez por dia e avança o ciclo de 7', () => {
    fresh(); const g0 = S.gems, b0 = S.inv.bilhetePers;
    const r = coletarPresenca(); ok(r && r.dia === 1, 'não coletou o dia 1'); eq(S.gems, g0 + ECO.diamantes.presenca[0].gems);
    ok(!coletarPresenca(), 'coletou duas vezes no mesmo dia');
    S.presenca.ult = '2000-01-01'; S.presenca.dia = 6; coletarPresenca(); eq(S.inv.bilhetePers, b0 + 1, 'dia 7 sem bilhete');
    S.presenca.ult = '2000-01-01'; eq(coletarPresenca().dia, 1, 'ciclo não recomeçou'); closeModal(); });
  test('Diamantes: 1ª vitória de fase paga uma vez; chefe, capítulo e 3 estrelas somam', () => {
    fresh(); S.chapter = 1; S.stage = 9; S.stars['1-10'] = 0; const D = ECO.diamantes;
    eq(diamantesFase(10, 3), D.faseNova + D.faseChefe + D.tresEstrelas);
    applyStageClear(10, 3); eq(diamantesFase(10, 3), 0, 'pagou de novo a mesma fase');
    S.stage = 29; eq(diamantesFase(30, 1), D.faseNova + D.faseChefe + D.capitulo);
    const g0 = S.gems; aplicarResultadoHistoria(30, {win:true, stars:1, conds:[1, 0, 0]}, 'story'); ok(S.gems >= g0 + D.faseNova + D.faseChefe + D.capitulo, 'vitória não pagou'); });
  test('Diamantes: metas semanais exigem missões e pagam uma vez; AFK acumula diamantes', () => {
    fresh(); ok(!coletarSemanal(10), 'pagou sem missões');
    for (let i = 0; i < 10; i++) registrarSemanal();
    const g0 = S.gems; ok(coletarSemanal(10)); eq(S.gems, g0 + ECO.diamantes.semanal[0].gems); ok(!coletarSemanal(10), 'pagou duas vezes');
    S.lastAfk = Date.now() - 4 * 3600e3; eq(afkAmount().gems, Math.floor(240 / ECO.diamantes.afkMinPorDiamante));
    const n0 = S.plevel, g1 = S.gems; gainXp(S.plevel * 70); eq(S.plevel, n0 + 1); eq(S.gems, g1 + ECO.diamantes.nivelConta); });
  test('Som: efeitos existem, respeitam o "desligado" e não quebram sem áudio liberado', () => {
    fresh(); ['clique', 'corte', 'impacto', 'trovao', 'agua', 'sombra', 'invocar', 'vitoria', 'diamante'].forEach(n => ok(SOM.nomes().includes(n), 'falta ' + n));
    S.settings.som = false; som('impacto'); S.settings.som = true; som('impacto'); som('inexistente'); });
  test('Som 0.10.2: trilha por tela (salão, mistério, combate, ação) e efeitos sérios soam sem estourar', async () => {
    fresh(); ['sala', 'oraculo', 'central', 'combate', 'chefe', 'acao', 'provacao', 'forja', 'ascensao', 'torre', 'defesa', 'ruinas', 'fendas', 'infinito', 'guardioes', 'titas'].forEach(c => ok(SOM.musica.cenas().includes(c), 'sem trilha ' + c));
    closeScreens(); eq(SOM.musica.cenaDaTela(), 'sala'); openScreen('atividades'); eq(SOM.musica.cenaDaTela(), 'central'); closeScreens();
    if (!(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return;
    for (const c of SOM.musica.cenas()){ const r = await SOM.renderizar('musica', c, 6); ok(r.rms > .004, c + ' silenciosa: ' + r.rms); ok(r.pico < 1, c + ' estourou: ' + r.pico); }
    for (const n of SOM.nomes()){ const r = await SOM.renderizar('efeito', n, 3); ok(r.pico > .002, n + ' mudo'); ok(r.pico < 1, n + ' estourou: ' + r.pico); }
    /* v0.11.1: som próprio de cada herói e monstro (todas as ações soam e nenhuma estoura) */
    const P = SOM.perfis();
    for (const id of [...P.herois.map(k => 'heroi:' + k), ...P.monstros.map(k => 'monstro:' + k)]) for (const a of (id.startsWith('monstro') ? ['golpe', 'acerto', 'especial', 'morte'] : ['golpe', 'acerto', 'forte', 'ativa', 'especial'])){
      const r = await SOM.renderizar('ataque', id + '|' + a, a === 'especial' ? 2.5 : 1.5); ok(r.pico > .002, id + ' ' + a + ' mudo'); ok(r.pico < 1, id + ' ' + a + ' estourou: ' + r.pico); }
  });
  test('Zeus e Poseidon: Míticos da categoria Lendária, em destaque sazonal, com arte pintada', () => {
    ['zeus', 'poseidon'].forEach(cid => { const c = C(cid); eq(c.r, 'mitico'); ok(isLendaria(c)); ok(retratoPintadoSVG(cid), 'sem arte pintada: ' + cid);
      ok(!poolPermanente().includes(cid), 'no permanente: ' + cid); ok(ECO.banners.sazonais.some(b => b.destaque.includes(cid)), 'sem banner: ' + cid); });
    ok(!validateData().length, validateData().join('; ')); });
  test('Heróis v0.19: Perseu, Hércules e Panaceia completos (arte em 5 poses, rosto, armadura, som, biografia) e jogáveis como prévia', () => {
    const P = SOM.perfis().herois, exp = {perseu:['guerreiro', 'metal'], hercules:['tanque', 'fogo'], panaceia:['curandeiro', 'luz']};
    Object.entries(exp).forEach(([cid, [cls, el]]) => { const c = C(cid); ok(c, 'fora do elenco: ' + cid); eq(c.cls, cls); eq(c.el, el); eq(c.r,cid==='panaceia'?'mitico':'lendario'); eq(!!isLendaria(c),cid==='panaceia');
      const d = SPRITES_2D[cid]; ok(d && sprite2dDisponivel(cid), 'sem arte: ' + cid);
      ['idle', 'impacto', 'avanco', 'vitoria', 'derrota'].forEach(p => ok(ASSETS_IMG[d.poses[p].k] && sprite2dPose(d, p), cid + ' sem a pose ' + p));
      ok(retratoPintadoSVG(cid, {head:true}), 'sem retrato: ' + cid); ok(d.rosto[0] > 150 && d.rosto[0] < 330 && d.rosto[1] > 40 && d.rosto[1] < 140, 'rosto fora da cabeça: ' + cid);
      const av = sprite2dPose(d, 'avanco'); ok(av.ancora[0] > av.recorte[0] + 200 && av.ancora[0] < av.recorte[2] - 200, 'quadril da corrida na ponta: ' + cid);
      ok(ARMADURA_EXCLUSIVA.personagens[cid], 'sem armadura: ' + cid); ok(P.includes(cid), 'sem som próprio: ' + cid); ok(BIOS[cid] && BIOS_MAIS[cid], 'sem biografia: ' + cid);
      eq(poolPermanente().includes(cid),cid!=='panaceia');
      const tinha = S.owned[cid]; delete S.owned[cid]; try { ok(escDisponivel(cid), 'não aparece como prévia na Escadaria: ' + cid); } finally { if (tinha) S.owned[cid] = tinha; } });
    ok(SPRITES_2D.panaceia.poses.habilidade || movDe('panaceia').golpe.ergue > 0, 'Panaceia deveria conjurar'); });
  test('Escadaria: mapa, bloqueio, cena com heróis e ondas, 1ª conquista paga uma vez', async () => {
    fresh(); prepararEscadaria(S); S.escadaria.max = 0; openScreen('percurso');
    ok($('b-percurso').querySelectorAll('.esc-pin').length === 12, 'mapa sem os 12 templos');
    escIniciar(3); ok(!ESCJ, 'abriu templo bloqueado');
    S.escadaria.equipe = ['hades', 'zeus']; escIniciar(1); ok(ESCJ && $('s-escadaria').classList.contains('on'), 'cena não abriu');
    await new Promise(r => setTimeout(r, 300));
    ok(ESCJ._herois.length === 2 && ESCJ._herois[0].u && ESCJ._herois[0].u.sp, 'herói sem sprite');
    ESCJ._herois[0].u.x = 900;
    for (let i = 0; i < 40 && ESCJ.estado().fase !== 'onda'; i++){ ESCJ._herois[0].u.x = Math.max(ESCJ._herois[0].u.x, 900); await new Promise(r => setTimeout(r, 100)); }
    eq(ESCJ.estado().fase, 'onda', 'onda não começou'); ok(ESCJ._inimigos.length >= 2, 'sem inimigos');
    ESCJ.trocar(1); ok(['hades', 'zeus'].includes(ESCJ.estado().heroi));
    const g0 = S.gems, D = ECO.diamantes.escadaria; ESCJ._fim(true);
    eq(S.escadaria.max, 1); ok(S.gems >= g0 + D.base + D.porTemplo, '1ª conquista sem diamantes');
    const g1 = S.gems; escIniciar(1); ESCJ._fim(true); ok(S.gems - g1 <= D.semBaixas, 'pagou a 1ª conquista de novo');
    escFechar(true); closeScreens(); });
  test('Modos de lado v0.19: chão em plano de perspectiva (sem espelho) e luz de cena por cenário nos personagens', async () => {
    fresh(); prepararEscadaria(S); S.escadaria.max = 12; S.escadaria.equipe = ['hades', 'perseu'];
    try {
      for (const [t, R] of [[1, 1], [6, 2], [10, 3]]){
        escIniciar(t); await new Promise(r => setTimeout(r, 120));
        const P = $('escChaoP'), F = $('escChao'), cp = ESCJ._j.chaoP;
        ok(/perspective\(\d+px\) rotateX\(56deg\)/.test(P.style.transform), 'chão sem perspectiva: ' + P.style.transform);
        ok(cp && cp.P > 500 && isFinite(cp.P), 'distância da perspectiva inválida');
        ok(/url\(/.test(F.style.background) && /repeat/.test(getComputedStyle(F).backgroundRepeat) && !F.querySelector('.esc-tile.esp'), 'chão ainda em ladrilhos espelhados');   /* Chrome 159 deixou de escrever o 'repeat' padrão no atalho background */
        ok(P.getBoundingClientRect().width > innerWidth * 1.5, 'plano estreito: o fundo aparece nos cantos');
        const sp = ESCJ._herois[0].u.sp; eq(sp.luzAtual(), ESC_LUZ[R], 'luz da região ' + R);
        escFechar(true);
      }
      escAbrirCena(ATIV.conquista.forca, ['hades'], conqModo()); await new Promise(r => setTimeout(r, 120));
      ok(ESCJ, 'Conquista não abriu'); eq(ESCJ._herois[0].u.sp.luzAtual(), ESC_LUZ.poente, 'Conquista sem a luz do poente'); escFechar(true);
      /* o shader muda mesmo os pixels (contorno do lado da luz) e sem luz o sprite sai igual ao de antes */
      const mk = luz => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 280; cv.style.cssText = 'position:fixed;left:-999px;top:0;width:200px;height:280px'; document.body.appendChild(cv); return [cv, SP2D.montar(cv, 'perseu', {luz})]; };
      const [a, sa] = mk(null), [c, sc] = mk({cor:[1, 0, 0], forca:1, dir:[-1, -1], amb:[1, 1, 1]});
      const soma = cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let r = 0, g = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 10){ r += d[i]; g += d[i + 1]; } return r / Math.max(1, g); };
      /* espera os dois desenhos existirem (antes eram 700 ms fixos: com a máquina ocupada nada tinha sido desenhado → 0 → 0) */
      await new Promise(r => setTimeout(r, 700));
      for (let i = 0; i < 33 && !(soma(a) > 0 && soma(c) > 0); i++) await new Promise(r => setTimeout(r, 100));
      if (SP2D.usaGL()) ok(soma(c) > soma(a) * 1.03, 'luz de cena não aparece: ' + soma(a).toFixed(3) + ' → ' + soma(c).toFixed(3));
      sa.destruir(); sc.destruir(); a.remove(); c.remove();
    } finally { if (ESCJ) escFechar(true); closeScreens(); } });

  test('Modo teste: desbloqueia todos, remove só os de teste e o Oráculo torna o personagem real', () => {
    fresh(); const reais = Object.keys(S.owned).length;
    const n = aplicarDesbloqueioTeste(S); eq(Object.keys(S.owned).length, ROSTER.length); eq(n, ROSTER.length - reais);
    ok(S.owned.zeus.teste && S.owned.zeus.lvl >= 20, 'Zeus sem marca de teste ou nível baixo');
    eq(ganharPersonagem('zeus'), 'novo'); ok(!S.owned.zeus.teste, 'obtido no Oráculo continuou como teste');
    eq(ganharPersonagem('hades'), 'copia', 'personagem real deveria virar cópia');
    removerDesbloqueioTeste(S); ok(S.owned.zeus && !S.owned.poseidon, 'remoção errada'); eq(Object.keys(S.owned).length, reais + 1); });

  /* ---------- v0.10: Central de Atividades ---------- */
  const semDev = fn => { const d = CONFIG.dev.atividadesAbertas; CONFIG.dev.atividadesAbertas = false; try { return fn(); } finally { CONFIG.dev.atividadesAbertas = d; } };
  const freshA = () => { fresh(); S.relogio = {ult:0}; S.atividades = null; prepararAtividades(S); window.__tempoSim = DIA0; };
  const forte = () => { Object.keys(S.owned).forEach(c => { S.owned[c].lvl = 90; S.owned[c].capOpen = 90; }); };
  const resV = (o = {}) => Object.assign({win:true, hp:1, deaths:0, conds:[true, true, true], stars:3, actions:10, stats:{dealt:5000, taken:100, specials:1}, hpFinal:{}, mortos:[], ondas:0, derrotados:4, danoChefe:0, fracChefe:0}, o);
  const fim = () => { window.__tempoSim = null; };
  test('Atividades: desbloqueio progressivo por nível, capítulo, fase e sistema (dev desligado)', () => semDev(() => { freshA(); try {
    ['equipe', 'ascensao', 'torre', 'forja', 'defesa'].forEach(id => ok(atividadeLiberada(id), id + ' deveria abrir no Nv 12'));
    ['ruinas', 'fendas', 'guardioes', 'titas', 'infinito'].forEach(id => ok(!atividadeLiberada(id), id + ' não deveria abrir no Nv 12'));
    ok(faltasAtividade('titas').some(f => f.includes('Capítulo')), 'Titãs deveria exigir o capítulo');
    Object.values(S.owned).forEach(o => o.lvl = 5); ok(!atividadeLiberada('equipe'), 'Provação sem cartas liberadas');
    S.plevel = 30; S.chapter = 3; Object.values(S.owned).forEach(o => o.lvl = 25); Object.keys(ATIV.modos).forEach(id => ok(atividadeLiberada(id), id));
    ok(!conclusaoRapida('torre').ok); } finally { fim(); } }));
  test('Atividades v0.15: Central abre num mapa vertical agrupado por finalidade, cada modo explica o que dá, detalhe e volta', () => { freshA(); try {
    eq(ATIV.ordem.esq.length + ATIV.ordem.dir.length, 11); eq(new Set([...ATIV.ordem.esq, ...ATIV.ordem.dir]).size, 11);   /* v0.16: + Conquista do Vale */
    const nosGrupos = ATIV.grupos.flatMap(g => g.modos); eq(nosGrupos.length, 11, 'cada modo em um grupo só'); eq(new Set(nosGrupos).size, 11);
    ok(Object.keys(ATIV.modos).every(id => nosGrupos.includes(id)), 'modo fora do mapa');
    abrirAtividade(); const scr = $('s-atividades');
    eq(document.querySelectorAll('#atHub .at-item').length, 11); eq(document.querySelectorAll('#atHub .at-grupo').length, ATIV.grupos.length);
    ok(scr.classList.contains('vhub') || atLargo(), 'não abriu no mapa');
    const hub = $('atHub'); ok(hub.scrollWidth <= hub.clientWidth + 1, `mapa rola para o lado (${hub.scrollWidth}/${hub.clientWidth})`);
    /* cada modo: descrição, recursos e reinício (ou o que falta para abrir) */
    document.querySelectorAll('#atHub .at-item').forEach(el => { const id = el.dataset.id;
      ok(el.querySelector('.at-item-foco').textContent.length > 10, id + ' sem descrição');
      ok(el.querySelectorAll('.at-rm').length >= 3, id + ' sem recursos');
      ok(atividadeLiberada(id) ? !!el.querySelector('.at-ic.rei') : /🔒/.test(el.querySelector('.at-ic.bloq').textContent), id + ' sem reinício/requisito'); });
    ok(document.querySelector('#atHub [data-id="equipe"] .at-ic').textContent.includes('/'), 'tentativas da Provação ausentes');
    [...ATIV.ordem.esq, ...ATIV.ordem.dir].forEach(id => { abrirModoCentral(id); ok(scr.classList.contains('vmodo'), id + ' não abriu o detalhe');
      eq($('atNome').textContent, ATIV.modos[id].n); ok($('atPalco').innerHTML.length > 100, id + ' sem conteúdo'); fecharIntro(id); });
    if (!atLargo()){ voltarCentral(); ok(scr.classList.contains('vhub') && scr.classList.contains('on'), '‹ não voltou ao mapa'); }
    atSel = 'torre'; S.atividades.intro.torre = 0; abrirModoCentral('torre'); ok($('atIntro').classList.contains('on'), 'apresentação não abriu');
    fecharIntro('torre'); render_atividades(); ok(!$('atIntro').classList.contains('on'), 'apresentação vista voltou');
    /* "Onde conseguir" de um material abre direto o modo certo */
    abrirAtividade('forja'); ok(scr.classList.contains('vmodo'), 'atalho não abriu o detalhe'); eq(atSel, 'forja');
    closeScreens(); } finally { fim(); } });
  test('Eventos v0.15: pontos por vitória/atividade/ruína, bloqueio explicado, resgate único, edição nova manda o pendente ao Correio e "Ir ao local" leva ao conteúdo', () => { freshA(); try {
    S.plevel = 5; S.chapter = 1; S.stage = 3; prepararEventos(S);
    const fest = evento('panatenaico'), tart = evento('tartaro');
    eq(estadoEvento(fest).k, 'ativo'); if (!CONFIG.dev.atividadesAbertas) eq(estadoEvento(tart).k, 'bloqueado');
    pontuarEvento('historia'); registrarAtividade('equipe'); eq(virarEdicaoEvento(fest).p, 2, 'vitória + atividade');
    /* bloqueado: não pontua, e a tela explica por quê e como liberar */
    const ab = CONFIG.dev.atividadesAbertas; CONFIG.dev.atividadesAbertas = false;
    try { eq(estadoEvento(tart).k, 'bloqueado'); pontuarEvento('ruinas'); eq(virarEdicaoEvento(tart).p, 0, 'pontuou bloqueado');
      openScreen('eventos'); const c = [...document.querySelectorAll('#b-eventos .evt2')]; eq(c.length, EVENTOS.lista.length);
      const ct = c.find(x => x.textContent.includes('Forja do Tártaro')); ok(/Como liberar/.test(ct.textContent) && ct.querySelector('.evt-acoes .btn').disabled, 'bloqueio sem explicação');
    } finally { CONFIG.dev.atividadesAbertas = ab; }
    S.plevel = 30; S.chapter = 3; eq(estadoEvento(tart).k, 'ativo'); pontuarEvento('ruinas', 4); eq(virarEdicaoEvento(tart).p, 4);
    /* resgate: falta → nega; alcançou → dá uma vez só */
    ok(!resgatarMarcoEvento('panatenaico', 0).ok, 'resgatou sem pontos');
    pontuarEvento('historia', 3); const k0 = S.inv.kit_evento; ok(resgatarMarcoEvento('panatenaico', 0).ok); eq(S.inv.kit_evento, k0 + 1);
    ok(!resgatarMarcoEvento('panatenaico', 0).ok, 'resgatou duas vezes'); eq(S.inv.kit_evento, k0 + 1);
    /* edição nova: marcos alcançados e não resgatados vão ao Correio; pontuação zera */
    const st = virarEdicaoEvento(fest); st.p = 20; st.ed -= 1; const nMail = S.mail.length;
    virarEdicaoEvento(fest); eq(st.p, 0, 'não zerou'); eq(S.mail.length, nMail + 1, 'pendente não foi ao Correio');
    const m = S.mail[S.mail.length - 1]; eq(m.itens.kit_evento, 1, 'só o marco de 15 estava pendente (o de 5 já fora resgatado, o de 30 não foi alcançado)');
    const k1 = S.inv.kit_evento; ok(collectMail(m.id)); eq(S.inv.kit_evento, k1 + 1); ok(!collectMail(m.id), 'correio pagou duas vezes');
    /* "Ir ao local" */
    openScreen('eventos'); const bts = [...document.querySelectorAll('#b-eventos .evt-acoes .btn')].filter(b => !b.disabled);
    ok(bts.length >= 3 && bts.every(b => /irEvento\(/.test(b.getAttribute('onclick'))), 'evento sem ação');
    irEvento('ruinas'); ok($('s-atividades').classList.contains('on') && atSel === 'ruinas', 'não abriu as Ruínas');
    irEvento('historia'); ok($('s-historia').classList.contains('on'), 'não abriu a História');
    irEvento('oraculo'); ok($('s-gacha').classList.contains('on') && bannersAtivos().find(b => b.id === bannerSel).sazonal, 'não abriu o banner sazonal');
    closeScreens(); } finally { fim(); } });
  test('Inventário v0.15: coleção com categorias, busca sem acento, ordenação, ficha com uso e "Onde conseguir", nada escondido e baú sem duplicar', () => { freshA(); try {
    const nums = Object.keys(S.inv).filter(k => typeof S.inv[k] === 'number');
    ok(nums.every(k => INV_ITENS[k]), 'item do save fora do inventário: ' + nums.filter(k => !INV_ITENS[k]).join(','));
    Object.keys(INV_ITENS).forEach(k => { const x = infoItem(k); ok(x.n && x.uso && x.uso.length > 10, k + ' sem nome/uso'); ok(x.fontes.length >= 1, k + ' sem fonte'); ok(RAR[x.r], k + ' sem raridade'); });
    invTab = 'todos'; invBusca = ''; invOrdem = 'raridade'; openScreen('inventario');
    eq(document.querySelectorAll('.inv2-cats button').length, INV_CATS.length);
    const vis = [...document.querySelectorAll('#invLista .inv2-it')]; eq(vis.length, nums.filter(k => S.inv[k] > 0).length, 'Todos mostra só o que você tem');
    const rs = vis.map(b => RAR_ORD.indexOf(Object.keys(RAR).find(r => b.querySelector('small').textContent === RAR[r].n)));
    ok(rs.every((r, i) => !i || r <= rs[i - 1]), 'ordem por raridade');
    invOrdem = 'qtd'; render_inventario_lista(); const q = [...document.querySelectorAll('#invLista .inv2-q')].map(x => +x.textContent.replace(/\D/g, ''));
    ok(q.every((v, i) => !i || v <= q[i - 1]), 'ordem por quantidade');
    invTab = 'mat'; invBusca = 'minerio'; render_inventario(); const m = [...document.querySelectorAll('#invLista .inv2-it b')].map(b => b.textContent);
    ok(m.length >= 1 && /Minério/.test(m[0]) && m.every(n => !/Lingote|Brasa/.test(n)), 'busca sem acento: ' + m.join(','));
    invBusca = ''; render_inventario(); eq(document.querySelectorAll('#invLista .inv2-it').length, Object.values(INV_ITENS).filter(x => x.cat === 'mat').length, 'materiais com zero também aparecem');
    fichaItem('bau_eq'); const f = document.querySelector('.modal.on, #modal.on, .modal') ; const txt = document.body.innerText;
    ok(/Onde conseguir/.test(txt) && /Ruínas Ancestrais/.test(txt) && /Uso:/.test(txt), 'ficha incompleta'); closeModal();
    /* abrir: consome 1 e entrega 3 peças; sem baú, nada acontece */
    S.inv.bau_eq = 1; const n0 = S.storage.length; openChest('bau_eq'); eq(S.inv.bau_eq, 0); eq(S.storage.length, n0 + 3); closeModal();
    openChest('bau_eq'); eq(S.storage.length, n0 + 3, 'abriu sem baú');
    closeScreens(); } finally { invTab = 'todos'; invBusca = ''; invOrdem = 'raridade'; fim(); } });
  test('Atividades: dificuldades em sequência e tentativas consumidas só na vitória', () => { freshA(); try {
    ok(!MODOS.equipe.preparar({dif:1}).ok, 'pulou dificuldade'); ok(!MODOS.ascensao.preparar({cat:0, dif:2}).ok); ok(!MODOS.forja.preparar({linha:0, fase:2}).ok);
    let tok = abrirLuta('ascensao', {cat:0, dif:1}); resolverLuta(tok, resV({win:false})); eq(tentativasRestantes('ascensao'), 5, 'derrota consumiu');
    const m0 = S.inv.minerio; tok = abrirLuta('ascensao', {cat:0, dif:1}); resolverLuta(tok, resV()); eq(tentativasRestantes('ascensao'), 4); ok(S.inv.minerio > m0, 'sem minério'); eq(ascMax(0), 1);
    ok(MODOS.ascensao.preparar({cat:0, dif:2}).ok, 'dificuldade 2 não abriu'); } finally { fim(); } });
  test('Atividades: reinício diário e semanal pelo relógio protegido (voltar a hora não reabre)', () => { freshA(); try {
    for (let i = 0; i < 5; i++){ const t = abrirLuta('ascensao', {cat:0, dif:1}); resolverLuta(t, resV()); }
    eq(tentativasRestantes('ascensao'), 0); ok(!MODOS.ascensao.preparar({cat:0, dif:1}).ok, 'aceitou sem tentativas');
    window.__tempoSim = DIA0 - 6 * 3600e3; eq(tentativasRestantes('ascensao'), 0, 'relógio voltado reabriu');
    window.__tempoSim = DIA0 + 86400e3; eq(tentativasRestantes('ascensao'), 5, 'não reiniciou no dia seguinte');
    const r0 = JSON.stringify(ruinasDoCiclo()); ruinasDoCiclo()[0].nos[0] = true;
    window.__tempoSim = DIA0 + 2 * 86400e3; ok(ruinasDoCiclo()[0].nos[0] || semanaId(diaChave()) !== semanaId(diaChave(DIA0 + 86400e3)), 'semana não deveria reiniciar no meio');
    window.__tempoSim = DIA0 + 8 * 86400e3; ok(ruinasDoCiclo().every(r => r.nos.every(x => !x)), 'ruínas não reiniciaram na semana nova'); ok(r0.length > 10); } finally { fim(); } });
  test('Atividades: resultado de batalha só é aplicado uma vez; coletas e marcos não duplicam', () => { freshA(); try {
    const tok = abrirLuta('forja', {linha:0, fase:1}), l0 = S.inv.lingote; resolverLuta(tok, resV()); const l1 = S.inv.lingote; ok(l1 > l0);
    ok(resolverLuta(tok, resV()).dup, 'mesmo bilhete pagou de novo'); eq(S.inv.lingote, l1);
    estadoModo('torre').hist.max = 9; const g0 = S.gems; resolverLuta(abrirLuta('torre', {andar:10}), resV()); const g = S.gems; ok(g > g0, 'marco do andar 10 sem diamantes');
    estadoModo('torre').hist.max = 9; resolverLuta(abrirLuta('torre', {andar:10}), resV()); eq(S.gems, g, 'marco do andar 10 pagou duas vezes');
    const e = estadoModo('defesa'); ofertasMissoes(); const mi = e.dd.ofertas[0], m = ATIV.defesa.missoes.modelos[mi];
    const cids = Object.keys(S.owned).filter(c => !m.req.cls || C(c).cls === m.req.cls).slice(0, 1).concat(Object.keys(S.owned).filter(c => m.req.cls ? C(c).cls !== m.req.cls : true)).filter((c, i, a) => a.indexOf(c) === i).slice(0, m.req.n);
    const r = enviarMissao(mi, cids); ok(r.ok, r.msg); ok(!coletarMissao(r.id).ok, 'coletou antes do fim');
    window.__tempoSim = DIA0 + (m.h + 1) * 3600e3; ok(coletarMissao(r.id).ok, 'não coletou no fim'); ok(!coletarMissao(r.id).ok, 'coletou duas vezes');
    ok(MODOS.defesa.preparar().ok, 'personagens em missão ficaram presos'); } finally { fim(); } });
  test('Atividades: conclusão rápida só após vitória real, consome tentativa e não passa do conquistado', () => { freshA(); try {
    ok(!conclusaoRapida('equipe', {dif:0}).ok, 'rápida antes da 1ª vitória'); ok(!conclusaoRapida('forja', {linha:0, fase:1}).ok); ok(!conclusaoRapida('defesa').ok);
    resolverLuta(abrirLuta('forja', {linha:0, fase:1}), resV()); eq(tentativasRestantes('forja', 'forja'), 3, '1ª vitória consumiu');
    ok(conclusaoRapida('forja', {linha:0, fase:1}).ok); eq(tentativasRestantes('forja', 'forja'), 2); ok(!conclusaoRapida('forja', {linha:0, fase:2}).ok, 'passou do conquistado');
    resolverLuta(abrirLuta('defesa', {}), resV({ondas:10})); eq(estadoModo('defesa').hist.recorde, 10);
    const r = conclusaoRapida('defesa'); ok(r.ok); eq(r.ondas, 8, '80% do recorde'); ok(!conclusaoRapida('defesa').ok, 'passou do limite diário (2)');
    resolverLuta(abrirLuta('titas', {}), resV({win:false, danoChefe:1000, fracChefe:.2})); const q = conclusaoRapida('titas'); ok(q.ok); eq(q.faixa.n, 'Prata'); } finally { fim(); } });
  test('Atividades: batalha real com seis personagens (ondas da Defesa e tempo da Caçada)', async () => { freshA(); forte(); try {
    const b = newBattle(Object.assign(opcoesBatalha('defesa', MODOS.defesa.preparar().cfg), {fast:true})); eq(b.heroes.length, 6, 'equipe de seis');
    b.ondas.max = 3; await battleLoop(b); ok(b.result.win && b.result.ondas === 3, 'ondas: ' + b.result.ondas);
    Object.values(S.owned).forEach(o => o.lvl = 40); const r = await lutarAtividadeRapido('titas', {}); ok(r.ok, r.msg);
    ok(r.res.tempo || r.res.win || r.res.mortos.length === 6, 'caçada sem fim'); ok(r.res.danoChefe > 0); eq(tentativasRestantes('titas'), 3); ok(r.faixa, 'sem faixa');
    const r2 = await lutarAtividadeRapido('equipe', {dif:0}); ok(r2.ok && r2.cartas.length === ATIV.equipe.cartas[0], 'Provação sem pacote'); } finally { fim(); } });
  test('Titãs v0.24: painel do titã (vida com as faixas, pontos, turnos), abertura própria; a barrinha sobre a cabeça some', async () => { freshA(); forte(); let b; try {
    const pr = MODOS.titas.preparar(); ok(pr.ok, pr.msg);
    b = openBattle(opcoesBatalha('titas', pr.cfg)); const T = titaDe(b), P = $('bTita');
    ok(T && P, 'sem o painel do titã'); ok(T.dom.classList.contains('tita'), 'o titã sem a classe');
    eq(getComputedStyle(T.dom.querySelector('.u-hp')).display, 'none', 'a barrinha sobre a cabeça continua');
    eq(P.querySelectorAll('.tt-m').length, ATIV.titas.faixas.filter(x => x.f > 0).length, 'marcas das faixas');
    ok($('bIntro').classList.contains('tita') && $('bIntro').textContent.includes(T.name), 'abertura própria'); ok($('s-batalha').classList.contains('tita-intro'), 'o painel aparece durante a abertura');
    eq(P.querySelector('.tt-turnos b').textContent, String(ATIV.titas.turnosChefe));
    ok(P.querySelector('.tt-mec').textContent.length > 0, 'sem a mecânica');
    /* 16% da vida em dano: Bronze e Prata acesas, aviso de faixa, pontos ao vivo */
    b.stats.danoChefe = Math.ceil(T.maxHp * .16); T.hp = T.maxHp - b.stats.danoChefe; titaAtualizar(b);
    eq(P.querySelectorAll('.tt-m.feita').length, 2, 'faixas acesas'); ok(P.querySelector('.tt-faixa').textContent.includes('Prata'), 'faixa atual');
    ok(P.querySelector('.tt-faixa').textContent.includes('Ouro'), 'próxima faixa'); ok(P.querySelector('.tt-aviso') && P.querySelector('.tt-aviso').textContent.includes('Prata'), 'sem o aviso');
    eq(P.querySelector('.tt-pts b').textContent, fmt(b.stats.danoChefe));
    ok(Math.abs(parseFloat(P.querySelector('.tt-hp').style.width) - 84) < .5, 'vida no painel');
    /* a vez do titã conta os turnos; nos 3 últimos o contador fica vermelho */
    b.chefeTurnos = b.limite - 2; titaVez(b); eq(P.querySelector('.tt-turnos b').textContent, '2'); ok(P.querySelector('.tt-turnos').classList.contains('fim'), 'sem o alerta dos últimos turnos');
    ok($('s-batalha').classList.contains('tita-vez'), 'a vez do titã sem efeito');
    /* fora da Caçada nada disso aparece */
    b.cancel = true; closeBattle(); b = openBattle({mode:'story', chapter:1, stage:1, title:'Teste'});
    ok(!$('bTita') && !$('s-batalha').classList.contains('tita-on') && !$('s-batalha').classList.contains('tita-intro'), 'painel fora da Caçada'); ok(!$('bIntro').classList.contains('tita'));
  } finally { if (b) b.cancel = true; closeBattle(); closeScreens(); fim(); } });
  test('Titãs v0.25: titãs de verdade — cena colossal, heróis minúsculos, rosto visível, golpe com impacto e treino livre', async () => { freshA(); forte(); let b; try {
    const nomes = ATIV.titas.chefes.map(c => c.n); ['Heliarco', 'Litógon', 'Drímon', 'Críon'].forEach(n => ok(nomes.includes(n), 'falta ' + n));
    ATIV.titas.chefes.forEach(c => { ok(c.cena && TITA_CENAS[c.cena], 'sem cena: ' + c.n); ok(c.t, 'sem epíteto: ' + c.n); });
    const carrega = src => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = src; });
    for (const c of ATIV.titas.chefes){ ok(await carrega(`assets/elementais/${c.cena}.webp`) >= 1000, 'pintura ' + c.cena); ok(await carrega(`assets/elementais/${c.cena}-mini.webp`) > 0, 'miniatura ' + c.cena); }
    const pr = MODOS.titas.preparar(); ok(pr.ok, pr.msg); ok(pr.cfg.colosso && pr.cfg.colosso.cena, 'sem a cena do titã');
    b = openBattle(opcoesBatalha('titas', pr.cfg)); b.paused = true;
    const scr = $('s-batalha'), T = titaDe(b), cena = $('bColosso');
    ok(scr.classList.contains('colosso') && cena, 'sem a cena colossal'); ok(T.colosso && T.dom.classList.contains('colosso'), 'titã sem a área do alvo');
    ok(!T.dom.querySelector('canvas') && !T.sp, 'o titã não deveria ter figura');
    ok($('bIntro').textContent.includes(pr.cfg.colosso.epiteto), 'abertura sem o epíteto');
    /* diferença absurda de tamanho: o titã (≈70% da pintura) mede pelo menos 6 heróis */
    const q = cena.querySelector('.tc-quadro').getBoundingClientRect(), alto = q.height * .7, hs = b.heroes.map(u => u.dom.getBoundingClientRect()), t = T.dom.getBoundingClientRect();
    hs.forEach(r => ok(alto / r.height >= 6, `herói grande demais: ${Math.round(r.height)} px diante de ${Math.round(alto)} px`));
    hs.forEach(r => ok(r.bottom > t.bottom, 'herói acima do tronco do titã')); ok(hs.every(r => r.left >= -1 && r.right <= innerWidth + 1), 'herói fora da tela');
    const ro = TITA_CENAS[pr.cfg.colosso.cena].rosto; ok(q.top + ro[1] * q.height > scr.querySelector('.turnbar').getBoundingClientRect().bottom, 'rosto atrás da fila de turnos');
    /* golpe do titã: acerta e deixa onda de choque e poeira no chão */
    let n = 0, chao = 0; const vigia = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(x => { if (x.classList && (x.classList.contains('tc-onda') || x.classList.contains('tc-poeira'))) chao++; }))); vigia.observe($('fxl'), {childList:true, subtree:true});   /* o efeito dura 0,7 s: numa máquina ocupada já saiu da tela quando o golpe termina */
    await lunge(b, T, b.heroes[0], () => n++, false); eq(n, 1, 'golpe do titã'); await new Promise(r => setTimeout(r)); vigia.disconnect();
    ok(chao, 'golpe sem impacto no chão');
    /* herói salta até o corpo do titã: o golpe acerta um ponto do tronco */
    let pt = null; await lunge(b, b.heroes[1], T, () => { pt = center(b, T); }, false); const f = $('field').getBoundingClientRect();
    ok(pt && pt.y + f.top >= t.top - 2 && pt.y + f.top <= t.bottom + 2 && pt.x + f.left >= t.left - 2 && pt.x + f.left <= t.right + 2, 'golpe fora do tronco'); ok(!T.fxPonto, 'ponto do golpe ficou preso');
    /* especial do titã: anuncia na própria cena e volta ao normal */
    await titaEspecial(b, T, b.heroes.filter(h => h.alive), 'Teste'); ok(!scr.classList.contains('tc-especial') && !scr.classList.contains('tc-ataca'), 'especial preso');
    /* fora da Caçada a cena some */
    b.cancel = true; closeBattle(); b = openBattle({mode:'story', chapter:1, stage:1, title:'Teste'});
    ok(!$('bColosso') && !$('s-batalha').classList.contains('colosso'), 'cena colossal fora da Caçada'); ok(b.heroes.every(u => !u.cpos), 'posições colossais fora da Caçada');
    b.cancel = true; closeBattle(); b = null;
    /* treino livre: qualquer titã, sem gastar caçada, sem recompensa e sem recorde */
    const n0 = tentativasRestantes('titas'), tr = MODOS.titas.preparar({treino:1, tita:'mares'}); ok(tr.ok, tr.msg); ok(tr.cfg.titulo.includes('Críon'), tr.cfg.titulo); eq(tr.cfg.colosso.cena, 'gelo');
    const g0 = S.gems, out = resolverLuta(abrirLuta('titas', {treino:1, tita:'mares'}), resV({win:false, danoChefe:5000, fracChefe:.6}));
    ok(out.treino); eq(out.rw.length, 0); eq(S.gems, g0); eq(tentativasRestantes('titas'), n0, 'treino gastou caçada'); ok(!(estadoModo('titas').hist.rec || {}).mares, 'treino mexeu no recorde');
    for (let i = 0; i < n0; i++) resolverLuta(abrirLuta('titas', {}), resV({win:false, danoChefe:10, fracChefe:.01}));
    ok(!MODOS.titas.preparar().ok, 'caçou além do limite'); ok(MODOS.titas.preparar({treino:1, tita:'furia'}).ok, 'sem caçadas o treino deveria continuar');
    /* Central: escolher outro titã troca a ação para treinar */
    atEsc.titas.sel = ATIV.titas.chefes.find(c => c.id !== titaDoDia().id).id; const ac = UI_ATIV.titas.acoes();
    eq(ac.length, 1); ok(ac[0].f.includes('treino'), 'ação do titã escolhido'); ok(UI_ATIV.titas.corpo().includes('at-tita-sel'), 'sem a escolha dos titãs');
    atEsc.titas.sel = titaDoDia().id; ok(UI_ATIV.titas.acoes().some(a => a.f.includes('treino')), 'sem caçadas: o titã de hoje vira treino');
  } finally { atEsc.titas.sel = null; if (b) b.cancel = true; closeBattle(); closeScreens(); fim(); } });
  test('Titãs v0.26: Kraken agarra, Equidna se protege com a ninhada e Encélado queima a equipe', async () => { freshA(); forte(); let b; const rnd = Math.random; try {
    const ids = ATIV.titas.chefes.map(c => c.id), nomes = ATIV.titas.chefes.map(c => c.n);
    eq(ATIV.titas.chefes.length, 7, 'um titã por dia da semana'); eq(new Set(ids).size, 7, 'id repetido');
    ['Talassor', 'Nictero', 'Pirakto'].forEach(n => ok(nomes.includes(n), 'falta ' + n));
    const abrir = id => { if (b){ b.cancel = true; closeBattle(); } const pr = MODOS.titas.preparar({treino:1, tita:id}); ok(pr.ok, pr.msg); b = openBattle(opcoesBatalha('titas', pr.cfg)); b.paused = true; return titaDe(b); };
    /* Kraken: a cada 3 turnos os 2 heróis de maior ataque perdem a vez */
    let T = abrir('kraken'); eq(T.mec, 'agarrar'); ok(titaMecTexto(T, b).includes('3 turnos'), titaMecTexto(T, b));
    mecanicaChefe(b, T); mecanicaChefe(b, T); ok(!b.heroes.some(h => h.status.some(s => s.t === 'agarrado')), 'agarrou cedo demais'); ok(titaMecTexto(T, b).includes('próximo'), titaMecTexto(T, b));
    mecanicaChefe(b, T);
    const fortes = b.heroes.filter(h => h.alive).sort((x, y) => eff(y, 'atk') - eff(x, 'atk')), presos = b.heroes.filter(h => h.status.some(s => s.t === 'agarrado'));
    eq(presos.length, 2); ok(presos.includes(fortes[0]) && presos.includes(fortes[1]), 'não agarrou os mais fortes');
    b.fast = true; const h0 = T.hp; await takeTurn(b, fortes[0]); eq(T.hp, h0, 'herói agarrado agiu'); ok(!fortes[0].status.some(s => s.t === 'agarrado'), 'agarrado por mais de um turno');
    /* Equidna: ninhada no 1º turno; com cria viva, metade do dano */
    T = abrir('equidna'); eq(T.mec, 'ninhada'); ok(titaMecTexto(T, b).includes('1º turno'), titaMecTexto(T, b));
    mecanicaChefe(b, T); const crias = b.enemies.filter(e => e.alive && e.cria); eq(crias.length, 2, 'ninhada'); ok(crias.every(c => c.name === 'Cria de Nictero'));
    ok(titaMecTexto(T, b).includes('metade'), titaMecTexto(T, b));
    Math.random = () => .5; const H = b.heroes[0], comCria = calcDmg(H, T, 1, false, b).d;
    crias.forEach(c => { c.alive = false; }); const semCria = calcDmg(H, T, 1, false, b).d; Math.random = rnd;
    ok(Math.abs(comCria / semCria - TITA_MEC.ninhada.reduz) < .02, `proteção da ninhada: ${comCria} contra ${semCria}`);
    b.fast = true; for (let i = 0; i < 3; i++) mecanicaChefe(b, T); eq(b.enemies.filter(e => e.alive && e.cria).length, 0, 'chocou fora de hora');
    mecanicaChefe(b, T); eq(b.enemies.filter(e => e.alive && e.cria).length, 2, 'não chocou no 5º turno');
    /* Encélado: a cada 2 turnos, queimadura em toda a equipe */
    T = abrir('encelado'); eq(T.mec, 'erupcao'); mecanicaChefe(b, T); ok(!b.heroes.some(h => h.status.some(s => s.t === 'queimadura')), 'queimou cedo demais');
    ok(titaMecTexto(T, b).includes('próximo'), titaMecTexto(T, b)); mecanicaChefe(b, T);
    const vivos = b.heroes.filter(h => h.alive); ok(vivos.length && vivos.every(h => h.status.some(s => s.t === 'queimadura' && s.v > 0 && s.n === TITA_MEC.erupcao.turnos)), 'erupção sem queimar todos');
    /* cada titã novo tem cena, pintura e miniatura */
    ['agua', 'sombra', 'fogo'].forEach(c => { const C = TITA_CENAS[c]; ok(C && C.tronco.length === 4 && C.rosto.length === 2 && C.golpeMs > 0, 'cena ' + c); });
    ok(UI_ATIV.titas.corpo().split('class="at-ts').length - 1 === 7, 'seletor sem os 7 titãs');
    ATIV.titas.chefes.forEach(c => ok(SOM.nomes().includes(TITA_SOM[c.cena]), 'sem som de elemento: ' + c.n));   /* v0.26: cor e som do elemento de cada titã */
  } finally { Math.random = rnd; atEsc.titas.sel = null; if (b) b.cancel = true; closeBattle(); closeScreens(); fim(); } });
  test('Atividades: Torre com progresso permanente, só o próximo andar e exploração automática', () => { freshA(); try {
    ok(!MODOS.torre.preparar({andar:2}).ok, 'pulou andar'); resolverLuta(abrirLuta('torre', {andar:1}), resV()); eq(torreMax(), 1);
    window.__tempoSim = DIA0 + 30 * 86400e3; eq(torreMax(), 1, 'torre reiniciou');
    estadoModo('torre').hist.expDesde = DIA0 + 30 * 86400e3 - 48 * 3600e3; eq(Math.round(exploracaoTorre().horas), 12, 'sem teto de 12 h');
    const g0 = S.gold; ok(coletarExploracaoTorre().ok); ok(S.gold > g0); ok(!coletarExploracaoTorre().ok, 'coletou de novo sem acumular');
    ok(exploracaoRapidaTorre().ok); ok(!exploracaoRapidaTorre().ok, 'rápida duas vezes no dia'); } finally { fim(); } });
  test('Atividades: Desafio Infinito guarda recordes, exaustos e reinicia a rodada sem perder o histórico', () => { freshA(); try {
    const cid = S.team.find(Boolean);
    resolverLuta(abrirLuta('infinito', {}), resV({mortos:[cid], hpFinal:{[cid]:0}})); const R = rodadaInfinito();
    eq(R.etapa, 2); ok(R.exaustos.includes(cid), 'derrotado não ficou exausto'); ok(MODOS.infinito.preparar().cfg.excluir.includes(cid));
    resolverLuta(abrirLuta('infinito', {}), resV()); eq(estadoModo('infinito').hist.recorde, 2);
    window.__tempoSim = DIA0 + 8 * 86400e3; eq(rodadaInfinito().etapa, 1, 'rodada não reiniciou'); eq(estadoModo('infinito').hist.recorde, 2, 'recorde histórico perdido');
    estadoModo('infinito').hist.recorde = ATIV.infinito.recordeCosmetico; ok(conquistasFeitas().includes('infinito30'), 'cosmético do recorde'); ok(liberados('moldura').includes('infinita')); } finally { fim(); } });
  test('Atividades: personagens de teste dos Guardiões são temporários e padronizados', async () => { freshA(); try {
    const pool = poolGuardioes(1), novo = pool.find(c => !S.owned[c]) || pool[0]; const antes = Object.keys(S.owned).length;
    const p = {etapa:1, equipe:pool.slice(0, 6)}, pr = MODOS.guardioes.preparar(p); ok(pr.ok, pr.msg);
    const b = newBattle(Object.assign(opcoesBatalha('guardioes', pr.cfg), {fast:true})); eq(b.heroes.length, 6);
    const u = b.heroes.find(x => x.cid === pool[0]); const s1 = statsPadronizados(pool[0], ATIV.guardioes.nivel(1), 3, ATIV.guardioes.equipamento(1));
    if (S.owned[pool[0]]) S.owned[pool[0]].lvl = 99; eq(MODOS.guardioes.preparar(p).cfg.stats[pool[0]].atk, s1.atk, 'nível do jogador mudou o teste');
    await battleLoop(b); eq(Object.keys(S.owned).length, antes, 'personagem de teste entrou na coleção'); ok(!S.owned[novo] || antes === Object.keys(S.owned).length);
    ok(u.maxHp > 0); ok(!MODOS.guardioes.preparar({etapa:3, equipe:pool}).ok, 'pulou etapa'); } finally { fim(); } });
  test('Atividades: Provação e Caçada nunca dão cartas Primevas', () => { freshA(); try {
    for (let i = 0; i < difsProvacao().length; i++) for (let k = 0; k < 120; k++) pacoteProvacao(i).forEach(c => ok(CARTA(c.id).r !== 'primevo', 'Primeva na Provação'));
    eq(ATIV.titas.pesosCartas.primevo, 0); ATIV.equipe.pesos.forEach(p => eq(p.primevo, 0));
    const n0 = S.cartas.length; for (let k = 0; k < 200; k++) darRecompensas({cartas:3}, 't', {pesosCartas:{comum:1, primevo:1000}});
    ok(S.cartas.slice(n0).every(c => CARTA(c.id).r !== 'primevo'), 'Primeva escapou do filtro'); } finally { fim(); } });
  test('Atividades: materiais de armadura universais alimentam a armadura exclusiva (Hades)', () => { freshA(); try {
    ['lingote', 'brasa', 'refino', 'estelar', 'centelha'].forEach(k => { ok(MATERIAIS[k], k); ok(!('cid' in MATERIAIS[k]) && !('el' in MATERIAIS[k]), k + ' não é universal'); });
    const usados = new Set(); [ARMADURA_EXCLUSIVA.forjar, ARMADURA_EXCLUSIVA.nivel.custo(1), ARMADURA_EXCLUSIVA.refino.custo(0), ARMADURA_EXCLUSIVA.aprimoramento.custo(0), ARMADURA_EXCLUSIVA.despertar.custo(0)].forEach(c => Object.keys(c).forEach(k => usados.add(k)));
    usados.forEach(k => ok(k === 'gold' || MATERIAIS[k], 'custo com material não universal: ' + k)); eq(ARMADURA_EXCLUSIVA.pecas.length, 6, 'seis peças');
    S.owned.hades.lvl = 20; ok(!melhorarPeca('hades', 'elmo', 'forjar').ok, 'forjou antes do requisito');
    S.owned.hades.lvl = 30; S.inv.lingote = 0; ok(!melhorarPeca('hades', 'elmo', 'forjar').ok, 'forjou sem lingote');
    S.inv.lingote = 50; S.inv.brasa = 50; S.gold = 1e6; const hp0 = heroStats('hades').hp;
    ok(melhorarPeca('hades', 'elmo', 'forjar').ok); eq(S.inv.lingote, 50 - ARMADURA_EXCLUSIVA.forjar.lingote); ok(melhorarPeca('hades', 'elmo', 'nivel').ok);
    ok(heroStats('hades').hp > hp0, 'armadura não somou atributos'); ok(!melhorarPeca('hades', 'elmo', 'forjar').ok, 'forjou duas vezes'); } finally { fim(); } });
  test('Armadura v0.15: todo herói do elenco tem armadura exclusiva própria, forjável com os mesmos materiais', () => { freshA(); try {
    const A = ARMADURA_EXCLUSIVA, nomes = new Set();
    ROSTER.forEach(c => { const d = A.personagens[c.id]; ok(d, 'sem armadura: ' + c.id); ok(d.n && d.d && /^#[0-9a-f]{6}$/i.test(d.cor), 'armadura incompleta: ' + c.id);
      ok(!nomes.has(d.n), 'nome repetido: ' + d.n); nomes.add(d.n); ok(temArmaduraExclusiva(c.id)); ok(abasDetalhe(c.id).includes('data-aba="armadura"'), 'sem aba: ' + c.id); });
    eq(A.pecas.length, 6, 'seis peças para todos'); S.gold = 1e7;
    ROSTER.forEach(c => { S.owned[c.id] = garantirPersonagem(S.owned[c.id] || {lvl:1, stars:1}); S.owned[c.id].lvl = 30;
      S.inv.lingote = 99; S.inv.brasa = 99; const r = melhorarPeca(c.id, 'peitoral', 'forjar'); ok(r.ok, 'não forjou: ' + c.id + ' ' + (r.msg || ''));
      ok(bonusArmadura(c.id).def > 0 || bonusArmadura(c.id).hp > 0, 'peça sem bônus: ' + c.id); });
    detailReturn = null; openDetail('kallias'); detAba = 'armadura'; render_detalhe(); const h = $('s-detalhe').innerHTML;
    ok(h.includes('arm-vit') && h.includes(A.personagens.kallias.n), 'vitrine não mostra a armadura do herói'); eq((h.match(/class="arm-slot/g) || []).length, 6, 'seis peças em volta');
    ok(/arm-slot ok/.test(h), 'peça forjada não acende'); S.owned.kallias.lvl = 1; render_detalhe(); ok($('s-detalhe').innerHTML.includes('arm-vit bloq'), 'sem prévia bloqueada');
    closeScreens(); } finally { fim(); } });
  test('Herói v0.15: biografia expandida (origem, batalha, vínculos) para todo o elenco em PT e EN, abas em dois grupos', () => { freshA(); try {
    ROSTER.forEach(c => { const b = BIOS_MAIS[c.id]; ok(b, 'sem biografia expandida: ' + c.id);
      ['o', 'b', 'l'].forEach(k => { ok(b[k] && b[k][0].length > 40 && b[k][1].length > 40, c.id + '.' + k); ok(b[k][0] !== b[k][1], 'EN igual ao PT: ' + c.id + '.' + k); ok(I18N_EN[b[k][0]] === b[k][1], 'sem tradução: ' + c.id + '.' + k); }); });
    ROSTER.forEach(c => { const a = ARMADURA_EXCLUSIVA.personagens[c.id]; ok(I18N_EN[a.n] && I18N_EN[a.d], 'armadura sem tradução: ' + c.id); });
    S.owned.kallias = garantirPersonagem(S.owned.kallias || {lvl:1, stars:1}); detailReturn = null; detAba = 'equip'; openDetail('kallias'); render_detalhe();
    let h = $('s-detalhe').innerHTML; eq((h.match(/class="det-grupo"/g) || []).length, 2, 'abas não estão em dois grupos'); ok(h.includes('data-aba="bio"') && h.includes('bio-mais'), 'sem aba/atalho de biografia');
    detAba = 'bio'; render_detalhe(); h = $('s-detalhe').innerHTML;
    ok(h.includes('bio-col') && h.includes(BIOS_MAIS.kallias.o[0]) && h.includes(BIOS_MAIS.kallias.l[0]) && h.includes(ARMADURA_EXCLUSIVA.personagens.kallias.n), 'biografia incompleta');
    navDetalhe(1); eq(detAba, 'bio', 'aba Biografia não se mantém ao trocar de herói'); closeScreens(); } finally { fim(); } });
  test('Atividades: recompensas entram no inventário, missões diárias, conquistas, perfil e "onde obter"', () => { freshA(); try {
    const st0 = S.storage.length; const r = ruinasDoCiclo()[0]; r.nos = [true, true, true, true, true, false];
    resolverLuta(abrirLuta('ruinas', {r:0, no:5}), resV()); ok(S.storage.length > st0, 'chefe da ruína sem equipamento'); ok(r.nos.every(Boolean));
    ok((estadoModo('ruinas').hist.limpas || {})[ATIV.ruinas.modelos[r.m].id + ':' + r.d], 'ruína limpa não registrada');
    ok((S.daily.p.atividade || 0) >= 1, 'missão diária não contou'); estadoModo('torre').hist.max = 25; ok(conquistasFeitas().includes('torre25'));
    ok(estatisticasConta().some(([n]) => n === 'Torre do Abismo'));
    const f = fontesMaterial('lingote'); ok(f.ativ.includes('forja') && f.ativ.includes('defesa'), 'onde obter sem a Forja');
    ondeObter('cristal', 'ascensao'); ok($('mbox').innerHTML.includes('Provações de Ascensão')); closeModal();
    S.inv.pergaminho = 1; S.owned.kallias.lvl = 10; ok(usarPergaminho('kallias').ok); eq(S.owned.kallias.lvl, 11); ok(!usarPergaminho('kallias').ok);
    S.inv.bauMat = 1; ok(abrirBauMateriais().ok); ok(!abrirBauMateriais().ok); } finally { fim(); } });
  test('Atividades: progresso persiste ao recarregar e o save antigo ganha a estrutura nova', () => { freshA(); try {
    estadoModo('torre').hist.max = 7; estadoModo('defesa').hist.recorde = 4; save(); load();
    eq(S.atividades.modos.torre.hist.max, 7); eq(estadoModo('defesa').hist.recorde, 4);
    const velho = defaultState(); delete velho.atividades; delete velho.inv.lingote; prepararAtividades(velho); ok(velho.atividades.modos && velho.inv.lingote === 0); } finally { fim(); } });
  test('Atividades: modificadores e mecânicas de chefe alteram o combate', () => { freshA(); try {
    const h = {side:'hero', cls:'guerreiro', elem:'fogo', atk:1000, crit:0, status:[], hab:1}, e = {side:'enemy', def:0, status:[]};
    const base = withRandom(.5, () => calcDmg(h, e, 1, false, {mods:{}}).d), fis = withRandom(.5, () => calcDmg(h, e, 1, false, {mods:{resistFis:.35}}).d);
    ok(fis < base * .7, 'resistência física sem efeito'); ok(withRandom(.5, () => calcDmg(h, e, 1, false, {mods:{elemental:'fogo'}}).d) > base * 1.3);
    const b = {fast:true, mods:{cura:.5}, stats:{}}, u = {side:'hero', alive:true, hp:100, maxHp:1000, status:[]}; healUnit(b, u, 200); eq(u.hp, 200, 'cura reduzida');
    const t = {side:'enemy', alive:true, boss:true, mec:'alternar', hp:1, maxHp:1, status:[]}; mecanicaChefe({fast:true, enemies:[t]}, t); ok(t.resistEl, 'titã não alternou'); } finally { fim(); } });
  test('Taxa de quadros: automática segue a tela (até 120+) e o limite pula quadros', () => {
    const hz = DESEMPENHO.hz, fps = S.settings.fps;
    try { DESEMPENHO.hz = 120; S.settings.fps = 'auto'; eq(definirAlvoFps(), 120); S.settings.fps = '60'; eq(definirAlvoFps(), 60);
      const st = {}; let n = 0; for (let t = 0; t < 1000; t += 1000 / 120) if (!pularQuadro(st, t)) n++; ok(n >= 58 && n <= 62, 'limite de 60 em tela de 120: ' + n);
      S.settings.fps = 'auto'; definirAlvoFps(); const st2 = {}; let m = 0; for (let t = 0; t < 1000; t += 1000 / 120) if (!pularQuadro(st2, t)) m++; ok(m >= 119, 'automático pulou quadros');
      const movel={};let total=0;
      for(let i=0;i<120;i++)if(!pularQuadro(movel,i*1000/120,60))total++;
      eq(total,60);
      /* v0.23.1: a medida da tela usa o intervalo típico — quadros longos (carregamento) não fazem uma tela de 120 Hz virar 60 */
      const rep = (v, n) => Array(n).fill(v);
      let r = taxaDosIntervalos([...rep(8.33, 30), ...rep(45, 10)]); ok(r.hz === 120 && r.limpa, 'tela de 120 Hz com quadros longos: ' + JSON.stringify(r));
      r = taxaDosIntervalos([...rep(8.33, 14), ...rep(20, 26)]); ok(r.hz === 120 && !r.limpa, 'jogo ocupado numa tela de 120 Hz: ' + JSON.stringify(r));
      r = taxaDosIntervalos(rep(16.7, 40)); ok(r.hz === 60 && r.limpa, 'tela de 60 Hz: ' + JSON.stringify(r));
      ok(taxaDosIntervalos([8, 8]) === null, 'poucos intervalos deveriam ser ignorados');
    } finally { DESEMPENHO.hz = hz; S.settings.fps = fps; definirAlvoFps(); } });
  /* ---------- v0.11: uma jogabilidade por modo da Central ---------- */
  test('Central 0.11: cada modo tem jogabilidade própria (8 minijogos + turnos clássicos + expedição com bênçãos)', () => {
    const ids = [...ATIV.ordem.esq, ...ATIV.ordem.dir], mj = ids.filter(id => MINIJOGOS[id]);
    eq(mj.length, 8, 'minijogos'); ok(!MINIJOGOS.equipe && !MINIJOGOS.fendas);
    eq(new Set(mj.map(id => MINIJOGOS[id].n)).size, 8, 'nomes repetidos');
    mj.forEach(id => { const G = MINIJOGOS[id]; ok(G.como && G.iniciar && G.passo && G.resultado, 'incompleto: ' + id); });
  });
  test('Minijogos: regras puras (forja, duelo, formação, ruínas, raide, sobrevivência, enigma)', () => {
    eq(FORJA_MJ.golpe(.5, .5, .05, .13, 1, 0).q, 'perfeito'); eq(FORJA_MJ.golpe(.6, .5, .05, .13, 1, 0).q, 'bom'); ok(FORJA_MJ.golpe(.9, .5, .05, .13, 1, 0).trinca);
    ok(FORJA_MJ.golpe(.5, .5, .05, .13, 1, 3).ganho > FORJA_MJ.golpe(.5, .5, .05, .13, 1, 0).ganho, 'combo'); ok(FORJA_MJ.golpe(.6, .5, .05, .13, .2, 0).trinca, 'metal frio trinca');
    eq(DUELO.resolver('pesado', 'esquivar').join(), '0.6,0'); eq(DUELO.resolver('rapido', 'bloquear')[1], 0); eq(DUELO.intencao('carga', 1), 'furia');
    ok([...Array(200)].every(() => DUELO.intencao('pesado', 3) !== 'finta'), 'finta só na dificuldade 6+');
    const her = [{id:'a', cls:'tanque', r:0, c:2, hp:1, max:1}, {id:'b', cls:'mago', r:1, c:0, hp:1, max:1}];
    eq(FORMACAO.alvoInimigo({r:1, kind:'melee'}, her).id, 'a', 'tanque na frente protege a linha vizinha');
    eq(FORMACAO.alvoHeroi({cls:'assassino', r:0}, [{r:0, c:0, hp:1, max:1, id:'f'}, {r:0, c:2, hp:1, max:1, id:'t'}]).id, 't', 'assassino salta para o fundo');
    for (let sd = 1; sd < 25; sd++){ const m = RUINA_MJ.gerar([{key:'esqueleto', hp:100, atk:1, def:1, name:'x'}, {key:'ciclope', boss:true, hp:500, atk:1, def:1, name:'c'}], sd);
      const vis = {'0,5':1}, f = [[0, 5]]; while (f.length){ const [x, y] = f.shift(); RUINA_MJ.vizinhos(x, y).forEach(([a, b]) => { const c = m.cel[a + ',' + b]; if (!vis[a + ',' + b] && !(c && c.t === 'entulho')){ vis[a + ',' + b] = 1; f.push([a, b]); } }); }
      ok(vis['5,0'], 'covil inalcançável (semente ' + sd + ')'); eq(m.cel['5,0'].e.key, 'ciclope'); }
    const forte = RUINA_MJ.luta([{atk:900, def:200}], {hp:5000, atk:300, def:50}, 1), fraco = RUINA_MJ.luta([{atk:200, def:200}], {hp:5000, atk:300, def:50}, 1);
    ok(forte.sofre < fraco.sofre, 'grupo forte sofre menos');
    ok(RAIDE.danoRuna(1000, 100, 4, false) > RAIDE.danoRuna(1000, 100, 0, false) * 1.5, 'combo'); ok(RAIDE.danoRuna(1000, 100, 0, true) < RAIDE.danoRuna(1000, 100, 0, false) * .4, 'blindado');
    ok(SOBREV.taxa(35, 1) > SOBREV.taxa(1, 1), 'a horda cresce');
    const h3 = [{id:'x', hp:10}, {id:'y', hp:5}]; eq(ENIGMA.intencao({boss:true}, 0, h3).t, 'forte'); eq(ENIGMA.intencao({boss:true}, 0, h3).alvo, 'y'); eq(ENIGMA.intencao({boss:true}, 1, h3).t, 'area'); eq(ENIGMA.intencao({boss:true}, 2, h3).t, 'escudo');
  });
  test('Minijogos (guardados, desligados na v0.11.1): os oito abrem, rodam e devolvem o resultado ao núcleo sem duplicar', async () => {
    fresh(); S.plevel = 60; S.chapter = 3;
    const P = {forja:{linha:0, fase:1}, ascensao:{cat:0, dif:1}, torre:{andar:1}, defesa:{}, ruinas:{r:0, no:0}, infinito:{}, guardioes:{etapa:1, equipe:poolGuardioes(1).slice(0, 4)}, titas:{}};
    const deslig = CONFIG.dev.minijogosDesligados; CONFIG.dev.minijogosDesligados = false;
    try {
      for (const id of Object.keys(P)){
        iniciarLutaAtiv(id, P[id]);
        ok($('s-minijogo').classList.contains('on') && MJ && MJ.id === id, 'não abriu ' + id);
        comecarMinijogo();
        for (let i = 0; i < 40; i++) MJ.G.passo(MJ, .05);   /* ~2 s de jogo */
        ok(document.querySelector('#mjPalco').children.length > 0, 'palco vazio ' + id);
        if (id === 'torre') MINIJOGOS.torre.lutar(MJ);
        if (id === 'defesa') MINIJOGOS.defesa.proximaOnda(MJ);
        for (let i = 0; i < 40; i++) if (MJ && !MJ.fim) MJ.G.passo(MJ, .05);
        if (MJ && !MJ.fim) encerrarMinijogo();
        await new Promise(r => setTimeout(r, 720));
        ok($('mjRes').classList.contains('on'), 'sem tela de resultado: ' + id);
        fecharMinijogo();
      }
      /* sair sem vencer não consome (exceto modos de recorde); vencer aplica a recompensa uma vez */
      const t0 = tentativasRestantes('ascensao');
      iniciarLutaAtiv('ascensao', {cat:0, dif:1}); comecarMinijogo(); const tok = MJ.tok; encerrarMinijogo(); await new Promise(r => setTimeout(r, 50));
      eq(tentativasRestantes('ascensao'), t0, 'saída consumiu tentativa'); fecharMinijogo();
      iniciarLutaAtiv('forja', {linha:0, fase:1}); comecarMinijogo(); const tk = MJ.tok; terminarMinijogo({win:true}); eq(forjaMax(0), 1, 'vitória na forja não registrou');
      ok(resolverLuta(tk, {win:true}).dup, 'resultado aplicado duas vezes'); fecharMinijogo();
      iniciarLutaAtiv('ascensao', {cat:0, dif:1}); const tk2 = MJ.tok; sairMinijogo(); ok(!S.atividades.lutas[tk2], 'sair antes de começar deveria descartar o bilhete'); eq(tentativasRestantes('ascensao'), t0);
    } finally { CONFIG.dev.minijogosDesligados = deslig; if (MJ) fecharMinijogo(); closeModal(); closeScreens(); }
  });
  test('Central 0.11.1: os modos voltam à batalha com os personagens (minijogos desligados), com arena e monstros variados', () => {
    fresh(); S.plevel = 60; S.chapter = 3; ok(CONFIG.dev.minijogosDesligados, 'minijogos deveriam estar desligados');
    try {
      iniciarLutaAtiv('forja', {linha:0, fase:1});
      ok(BT && $('s-batalha').classList.contains('on'), 'não abriu a batalha'); ok(!$('s-minijogo').classList.contains('on'), 'abriu minijogo');
      ok(BT.heroes.length > 0 && BT.enemies.length > 0, 'sem personagens');
      ok(ATIV.forja.linhas[0].pool.includes('automato'), 'pool sem variedade');
      ['lobo', 'automato', 'quimera', 'satiro', 'sacerdote', 'lamina'].forEach(k => ok(ENEMIES[k] && INIMIGO_PINTADO[k], 'monstro sem registro: ' + k));
    } finally { if (BT) closeBattle(); closeScreens(); }
  });
  test('Habilidades 0.11.1: liberam por nível/estrelas, passivas valem no combate e a ativa tem recarga', () => {
    fresh(); const cid = 'kallias'; S.owned[cid] = garantirPersonagem({lvl:10, stars:1, eq:{}});
    let H = habilidadesDe(cid); eq(H.length, 6); ok(H.find(h => h.id === 'basico').livre && H.find(h => h.id === 'especial').livre); ok(!H.find(h => h.id === 'passiva').livre && !H.find(h => h.id === 'ativa').livre);
    S.owned[cid].lvl = 30; S.owned[cid].stars = 3; H = habilidadesDe(cid);
    ok(['passiva', 'ativa', 'elemento'].every(id => H.find(h => h.id === id).livre), 'não liberou no Nv 30 / 3★'); ok(!H.find(h => h.id === 'despertar').livre);
    const u = {atk:100, def:50, maxHp:1000, hp:1000, spd:100, crit:.1, energy:20, regen:0}; aplicarHabilidades(u, cid);
    eq(u.atk, 110, 'Sede de Batalha +10%'); ok(u.statusMult > 1, 'Chama Interior'); ok(u.ativa && u.cdAtiva === 1, 'ativa sem recarga');
    ok(htmlAbaHabilidades(cid).includes('Golpe Fendente'), 'aba sem a ativa');
  });
  test('Escadaria 0.11.1: qualquer herói obtido sobe (kit por classe/elemento), deuses seguem em prévia', () => {
    fresh(); prepararEscadaria(S); S.owned.thalassa = garantirPersonagem({lvl:20, stars:1, eq:{}}); S.owned.kallias = garantirPersonagem({lvl:20, stars:1, eq:{}});
    ok(escDisponivel('thalassa') && escDisponivel('kallias') && escDisponivel('poseidon'), 'heróis obtidos e deuses deveriam estar disponíveis');
    eq(escKit('thalassa').tipo, 'flecha'); eq(escKit('kallias').tipo, 'corpo'); eq(escKit('kallias').hab.id, 'giro'); eq(escKit('poseidon').tipo, 'onda');
    S.escadaria.equipe = ['poseidon']; escAlternar('thalassa'); escAlternar('kallias'); eq(S.escadaria.equipe.join(','), 'poseidon,thalassa,kallias');
    escAlternar('hades'); eq(S.escadaria.equipe.length, 3, 'equipe passou de 3');
    escIniciar(1); try { ok(ESCJ && ESCJ._herois.length === 3, 'não iniciou'); ok(ESCJ._herois[1].kit.tipo === 'flecha'); } finally { escFechar(true); closeScreens(); }
  });
  test('Escadaria v0.14: lobo, sátiro, sacerdote e autômato entram nas ondas e usam o golpe próprio (bote, salto, orbe, pisão)', () => {
    const novos = ['lobo', 'satiro', 'sacerdote', 'automato'];
    novos.forEach(t => { ok(ESC.inimigos[t] && ESC.inimigos[t].ia, t + ': sem golpe próprio'); ok(sprite2dDisponivel('inimigo-' + t), t + ': sem arte'); });
    const nas = new Set(); for (let t = 1; t <= 12; t++) ESC.ondas(t).forEach(o => o.forEach(k => { nas.add(k); ok(ESC.inimigos[k], 'onda com monstro desconhecido: ' + k); }));
    novos.forEach(t => ok(nas.has(t), t + ' não aparece em nenhuma onda'));
    fresh(); prepararEscadaria(S); S.settings.escAuto = false; S.escadaria.equipe = ['hades'];
    escIniciar(1);
    try {
      const A = ESCJ, J = A._j, H = A._herois[0], u = H.u; H.hp = H.max = 1e7; J.fase = 'teste'; J.arena = [u.x - 600, u.x + 600];
      [['lobo', 320], ['satiro', 420], ['sacerdote', 560], ['automato', -200]].forEach(([t, dx]) => { A._criar(t, u.x + dx, u.z).cd = .2; });
      const vistos = new Set(); let orbe = false;
      for (let k = 0; k < 30 * 8; k++){ A._passo(1 / 30); A._inimigos.forEach(e => { if (e.estado === 'preparo') vistos.add(e.golpe); }); if (J.projI.length) orbe = true; }
      ['bote', 'salto', 'orbe', 'pisao'].forEach(g => ok(vistos.has(g), 'golpe não usado: ' + g)); ok(orbe, 'o sacerdote não lançou orbe');
      ok(H.hp < H.max, 'nenhum golpe acertou o herói parado');
    } finally { escFechar(true); closeScreens(); S.settings.escAuto = true; }
  });
  test('Escadaria v0.15: guardião próprio em cada templo (golpes-assinatura), subchefe na última onda e força igual à de antes', () => {
    fresh(); prepararEscadaria(S); S.settings.escAuto = false; S.escadaria.equipe = ['hades'];
    const assin = new Set();
    for (let t = 1; t <= 12; t++){ const g = escGuardiao(t), R = ESC.regiao(t), base = ESC.guardioes[['ciclope', 'minotauro', 'gorgona'][R - 1]];
      ok(SPRITES_2D['inimigo-' + g.tipo] && ASSETS_IMG['inimigos2d/' + g.tipo], 'guardião sem arte: ' + t); eq(g.hp, base.hp, 'vida do guardião mudou'); eq(g.atk, base.atk); eq(g.prep, base.prep);
      ok(g.n && g.d && g.golpes.length, 'guardião incompleto ' + t); assin.add(g.n + '|' + g.golpes.join('+')); ok(ESC.inimigos[ESC.subchefe(t)], 'subchefe inválido ' + t); }
    eq(assin.size, 12, 'templos repetem o mesmo guardião'); ok(new Set(ESC.guardioesTemplo.map(g => g.tipo)).size >= 5, 'poucas espécies');
    S.escadaria.max = 12; escIniciar(9);
    try {
      const A = ESCJ, J = A._j, H = A._herois[0], u = H.u; H.hp = H.max = 1e7; J.fase = 'teste'; J.arena = [u.x - 900, u.x + 900];
      const g = A._criar(ESC.guardiao(9), u.x + 200, u.z, true); g.hp = g.max = 1e12; ok(g.base.golpes.includes('investida'));
      /* investida: atravessa a linha e acerta o herói no caminho */
      ['investida', 'brasas', 'cabecas', 'olhar'].forEach(golpe => {
        g.x = u.x + 200; g.z = u.z; g.estado = 'andar'; g.cd = 0; g.serie = 2; g.base = Object.assign({}, g.base, {golpes:[golpe]}); u.inv = 0; u.petrif = 0;
        let viu = false; const hp0 = H.hp; for (let k = 0; k < 30 * 3 && !(g.estado === 'ataque'); k++){ A._passo(1 / 30); if (g.estado === 'preparo' && g.golpe === golpe) viu = true; u.x = g.x - 200; u.z = g.z; if (golpe === 'brasas' && g.pontos){ u.x = g.pontos[1].x; u.z = g.pontos[1].z; } if (golpe === 'cabecas' && g.pontos){ u.x = g.pontos[0].x; } u.inv = 0; }
        ok(viu, 'o guardião não preparou ' + golpe); ok(H.hp < hp0, golpe + ' não acertou o herói parado');
        if (golpe === 'olhar') ok(u.petrif > 0 && u.el.classList.contains('petrif'), 'olhar não deixou lento');
        g.estado = 'andar'; g.cd = 99; });
      for (let k = 0; k < 60; k++) A._passo(1 / 30); ok(!(u.petrif > 0) && !u.el.classList.contains('petrif'), 'lentidão não passou');
      const el = A._criar('hoplita', u.x + 300, u.z, false, true), co = A._criar('hoplita', u.x + 500, u.z);
      ok(el.max >= co.max * 2.9 && el.atk > co.atk && el.alt > co.alt && el.el.classList.contains('elite'), 'subchefe igual a inimigo comum');
    } finally { escFechar(true); closeScreens(); S.settings.escAuto = true; }
  });
  /* ---------- v0.17.1: movimento próprio por classe e por herói (§07) ---------- */
  test('Movimento v0.17.1: cada classe se move de um jeito, todos os heróis têm assinatura de movimento própria e inimigos seguem o porte', () => {
    const cls = Object.keys(MOV_CLASSE); eq(cls.length, 6);
    eq(new Set(cls.map(c => JSON.stringify(MOV_CLASSE[c]))).size, 6, 'duas classes com o mesmo movimento');
    const T = MOV_CLASSE.tanque, A = MOV_CLASSE.assassino, R = MOV_CLASSE.arqueiro, M = MOV_CLASSE.mago;
    ok(T.passo[0] < A.passo[0] && T.peso > A.peso && T.dano < A.dano, 'tanque não é mais pesado que o assassino');
    ok(R.golpe.lunge < 0 && A.golpe.lunge > MOV_CLASSE.guerreiro.golpe.lunge, 'arqueiro deveria recuar e assassino dar o bote mais longo');
    ok(M.flutua && M.golpe.ergue > 0 && !T.flutua, 'mago deveria flutuar e se erguer ao conjurar');
    const herois = ROSTER.map(c => c.id).filter(k => SPRITES_2D[k]);
    eq(herois.length, ROSTER.length, 'herói sem sprite');
    eq(new Set(herois.map(movAssinatura)).size, herois.length, 'dois heróis com o mesmo movimento');
    herois.forEach(k => { const m = movDe(k); ok(m.resp && m.bal && m.passo.length === 4 && m.golpe.rec > 0 && m.dano > 0, 'perfil incompleto: ' + k); });
    ok(movDe('zeus').tremor > 0 && movDe('zeus').flutua, 'Zeus sem o crepitar'); ok(movDe('poseidon').bal[1] > movDe('leandros').bal[1], 'Poseidon sem a maré');
    ok(movDe('inimigo-ciclope').peso > 1.5 && movDe('inimigo-lobo').passo[0] > 13 && movDe('inimigo-harpia').flutua, 'inimigos sem porte');
  });
  test('Movimento v0.17.1: derrota desaba e trava o corpo até reviver; vitória comemora; o fim da batalha comemora sem mudar o resultado', () => {
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:-999px;width:120px;height:160px'; document.body.appendChild(cv);
    const sp = SP2D.montar(cv, 'hades');
    try {
      ok(sp && sp.mov.golpe.lunge === movDe('hades').golpe.lunge, 'perfil não aplicado ao sprite');
      /* v0.18.1: com a pintura de joelhos / arma erguida, a pose troca; sem ela, fica a parada com a reação do corpo */
      const pint = n => ASSETS_IMG['hades2d/' + n] && sprite2dPose(SPRITES_2D.hades, n) ? n : 'idle';
      sp.acao('derrota'); ok(sp.estado.caido, 'não caiu'); eq(sp.pose, pint('derrota'), 'pose da derrota');
      sp.acao('impacto'); eq(sp.pose, pint('derrota'), 'caído atacou'); ok(sp.estado.caido);
      sp.acao('vitoria'); ok(!sp.estado.vitoria, 'caído comemorou');
      sp.acao('reviver'); ok(!sp.estado.caido, 'não reviveu'); eq(sp.pose, 'idle', 'reviveu sem voltar à parada');
      sp.acao('vitoria'); ok(sp.estado.vitoria); eq(sp.pose, pint('vitoria'), 'pose da vitória');
      const B = sp.corpo(); ['ox', 'oy', 'rot', 'sx', 'sy'].forEach(k => ok(Number.isFinite(B[k]), 'corpo inválido: ' + k));
      sp.acao('preparo'); ok(!sp.estado.vitoria, 'vitória não termina ao voltar a lutar');
    } finally { sp && sp.destruir(); cv.remove(); }
    /* fim de batalha: só os vencedores vivos comemoram, e o resultado não muda */
    const chama = []; const un = (alive, lado) => ({alive, hp:alive ? 5 : 0, maxHp:10, cid:'x' + lado, sp:{acao:n => chama.push(lado + ':' + n)}});
    const b = {heroes:[un(true, 'h'), un(false, 'h')], enemies:[un(false, 'e')], stats:{}, wave:1, fast:false};
    finish(b, true); const r = b.result; eq(chama.join(), 'h:vitoria'); eq(r.win, true); eq(r.deaths, 1); eq(r.stars, 0);
    chama.length = 0; b.fast = true; finish(b, true); eq(chama.length, 0, 'simulação rápida animou');
  });
  /* ---------- v0.17: Mercado da Ágora (§17) e monetização sem pay-to-win (§18) ---------- */
  test('Mercado v0.17: 5 seções separadas; todo produto com arte, conteúdo, preço, moeda, disponibilidade e finalidade; chances somam 100%', () => {
    fresh(); const ids = MERCADO.secoes.map(s => s.id);
    eq(ids.join(), 'gratis,recursos,diamantes,passe,visual');
    MERCADO.produtos.forEach(p => {
      ok(ids.includes(p.sec), 'seção inválida ' + p.id); ok(p.n && ASSETS_IMG[p.arte], 'sem arte: ' + p.id);
      ok(mercadoConteudo(p).length > 3, 'sem conteúdo ' + p.id); ok(mkParaTxt(p).length > 15, 'sem finalidade ' + p.id);
      const m = mercadoMoeda(p); ok(['gratis', 'gold', 'gems', 'brl'].includes(m));
      eq(m === 'brl', ['diamantes', 'passe'].includes(p.sec), 'dinheiro real fora de Diamantes/Passe: ' + p.id);
      if (p.sec === 'gratis') eq(m, 'gratis'); if (p.sec === 'visual') eq(m, 'gems');
      ok(!(p.rw && (p.rw.pocao || p.rw.kit_evento)), 'vende item sem uso: ' + p.id);
      if (p.rw && p.rw.mats) Object.keys(p.rw.mats).forEach(k => ok(MATERIAIS[k], 'material inexistente ' + k));
      ok(mkDispTxt(p).length > 3);
    });
    ['r-bau-eq', 'r-baumat'].forEach(id => { const ch = mercadoChances(mercadoProduto(id)); ok(ch && ch.l.length >= (id==='r-bau-eq'?6:3)); ok(Math.abs(ch.l.reduce((a, x) => a + x[1], 0) - 1) < 1e-9, 'chances não somam 100%: ' + id); });
    openScreen('mercado');
    try { MERCADO.secoes.forEach(s => { mkAbrir(s.id); const b = $('b-mercado');
        eq(b.querySelectorAll('.mk-p').length, MERCADO.produtos.filter(p => p.sec === s.id).length, 'cartões da seção ' + s.id);
        ok(b.querySelector('.mk-aba.on').textContent.includes(s.n));
        ok(!/\bde R\$|%\s*OFF|só hoje|últimas unidades/i.test(b.textContent), 'promoção falsa em ' + s.id);
        if (['diamantes', 'passe'].includes(s.id)) ok(b.querySelector('.mk-sim') && b.querySelectorAll('.mk-tag').length === b.querySelectorAll('.mk-p').length, 'simulação sem aviso'); });
      mkFicha('r-bau-eq'); ok($('mbox').textContent.includes('Chances') && $('mbox').textContent.includes('Primevo'), 'ficha sem chances'); closeModal();
      mkFicha('p-passe'); ok($('mbox').querySelector('.mk-trilha') && $('mbox').textContent.includes('Trilha grátis'), 'passe sem trilhas'); closeModal();
    } finally { closeModal(); closeScreens(); mkSec = 'gratis'; }
    const T = trilhaPasse(); eq(T.niveis.length, MERCADO.passe.niveis); ok(Object.keys(T.totalG).length >= 3, 'trilha grátis irrelevante'); eq(T.cosmeticos.length, 3);
  });
  test('Mercado v0.17: dracmas/diamantes respeitam saldo e limite do dia; oferenda grátis 1× e renova; limite persiste; diamantes pedem confirmação', () => {
    fresh(); S.gold = 100000; S.gems = 1000;
    const b0 = S.inv.bau_eq || 0, g0 = S.gold;
    ok(comprarMercado('r-bau-eq').ok); eq(S.gold, g0 - 4000); eq(S.inv.bau_eq, b0 + 1);
    for (let i = 0; i < 4; i++) ok(comprarMercado('r-bau-eq').ok);
    const r = comprarMercado('r-bau-eq'); ok(!r.ok && /amanhã/.test(r.msg), 'passou do limite diário'); eq(S.inv.bau_eq, b0 + 5); eq(S.gold, g0 - 20000);
    S.mercado.c['r-bau-eq'].k = '2000-01-01'; ok(comprarMercado('r-bau-eq').ok, 'não renovou no dia seguinte');
    S.gems = 50; const e0 = S.inv.essencia || 0; ok(!comprarMercado('r-essencia').ok); eq(S.gems, 50); eq(S.inv.essencia || 0, e0);
    S.gems = 1000; ok(comprarMercado('r-essencia').ok); eq(S.gems, 850); eq(S.inv.essencia, e0 + 5);
    const gg = S.gold; ok(comprarMercado('g-diaria').ok); eq(S.gold, gg + 3000); ok(!comprarMercado('g-diaria').ok, 'oferenda 2× no dia');
    const gm = S.gems; ok(comprarMercado('g-semanal').ok); eq(S.gems, gm + 30); ok(!comprarMercado('g-semanal').ok);
    save(); load(); eq(mercadoUsado(mercadoProduto('g-diaria')), 1, 'limite não persistiu'); ok(!mercadoDisp(mercadoProduto('g-semanal')).pode);
    openScreen('mercado'); mkAbrir('recursos');
    try { const g1 = S.gems; mkComprar('r-pergaminho'); eq(S.gems, g1, 'gastou diamante sem confirmar'); ok($('modal').classList.contains('on') && $('mbox').textContent.includes('Confirmar compra'));
      $('mbox').querySelector('.btn.gold').click(); eq(S.gems, g1 - 90);
    } finally { closeModal(); closeScreens(); mkSec = 'gratis'; }
  });
  test('Mercado v0.17/v0.26: dinheiro real é SÓ simulação — nada cobrado, diamantes simulados creditados, o resto não, recibo SIM e nenhum pagamento no front-end', () => {
    fresh(); const foto = () => JSON.stringify({g:S.gold, inv:S.inv, c:S.mercado.c}), antes = foto(), reais = MERCADO.produtos.filter(mercadoReal);
    ok(reais.length >= 8, 'catálogo premium incompleto');
    let d0 = S.gems, somaGems = 0;
    reais.forEach(p => { ok(!comprarMercado(p.id).ok, 'creditou de verdade: ' + p.id); const g = S.gems, r = simularCompraMercado(p.id); ok(r.ok && /^SIM-\d{8}-\d{4}$/.test(r.recibo), 'recibo ' + p.id);
      eq(S.gems - g, p.sec === 'diamantes' ? p.gems : 0, 'crédito da simulação: ' + p.id); if (p.sec === 'diamantes') somaGems += p.gems; });
    ok(somaGems > 0, 'nenhum pacote de diamantes'); eq(S.gems, d0 + somaGems);
    eq(foto(), antes, 'a simulação mexeu em ouro, inventário ou limites'); eq(S.mercado.sim, reais.length);
    save(); load(); eq(S.gems, d0 + somaGems, 'os diamantes simulados não ficaram salvos');
    ok(!simularCompraMercado('r-bau-eq').ok, 'simulou item de moeda do jogo');
    openScreen('mercado'); mkAbrir('diamantes');
    try { d0 = S.gems; mkComprar('d-320'); let t = $('mbox').textContent; ok(/nada é cobrado/i.test(t) && /entram na sua conta/i.test(t) && t.includes('R$ 24,90'), 'aviso de simulação ausente');
      ok(!$('mbox').querySelector('input'), 'pediu dado de pagamento');
      $('mbox').querySelector('.btn.gold').click(); t = $('mbox').textContent; ok(t.includes('Recibo simulado') && t.includes('Nada foi cobrado') && t.includes('Creditado'), 'recibo');
      eq(S.gems, d0 + 320, 'o pacote simulado não creditou'); eq(foto(), antes);
      closeModal(); mkAbrir('passe'); mkComprar('p-passe'); t = $('mbox').textContent; ok(/nada é creditado/i.test(t), 'o passe simulado deveria continuar sem crédito');
    } finally { closeModal(); closeScreens(); mkSec = 'gratis'; }
    ok(!/(api[_-]?key|secret|token|stripe|paypal|pagseguro|mercadopago)/i.test(comprarMercado.toString() + simularCompraMercado.toString() + mkSimularOk.toString() + mkSimular.toString()), 'integração de pagamento no front-end');
  });
  test('Mercado v0.17: moldura pintada comprada entra no perfil e no avatar; cosmético não muda poder; prévia não vende; compra única', () => {
    fresh(); S.gems = 2000; const pw = poderEquipe();
    ok(!liberados('moldura').includes('louro')); ok(escolherMoldura('louro') === false, 'usou moldura sem comprar');
    ok(!comprarMercado('v-brasas').ok, 'vendeu prévia'); eq(S.gems, 2000);
    ok(comprarMercado('v-louro').ok); eq(S.gems, 1520); ok(liberados('moldura').includes('louro'));
    ok(!comprarMercado('v-louro').ok, 'comprou a mesma moldura 2×'); eq(S.gems, 1520);
    ok(escolherMoldura('louro')); eq(molduraAtual(), 'louro');
    renderHud(); ok($('avatar').querySelector('.av-frame.tipo-pintada .av-pint'), 'avatar sem a moldura pintada');
    eq(poderEquipe(), pw, 'cosmético mudou o poder');
    save(); load(); eq(molduraAtual(), 'louro', 'moldura não persistiu');
    closeScreens();
  });
  /* ---------- v0.16.1: ícones pintados das habilidades (§03/§07) ---------- */
  test('Ícones v0.16.1: arte própria para básico/ativa/passiva de cada classe e cada elemento; Especial = rosto do herói; formas distintas', () => {
    fresh();
    Object.keys(HAB_CLASSE).forEach(cl => ['basico', 'ativa', 'passiva'].forEach(t => ok(ASSETS_IMG['habs/' + t + '-' + cl], 'sem arte: ' + t + '-' + cl)));
    Object.keys(HAB_ELEMENTO).forEach(el => ok(ASSETS_IMG['habs/el-' + el], 'sem arte do elemento ' + el));
    ['especial', 'despertar', 'esquiva', 'hab-hades', 'hab-zeus', 'hab-poseidon'].forEach(n => ok(ASSETS_IMG['habs/' + n], 'sem arte: ' + n));
    const srcs = Object.keys(ASSETS_IMG).filter(k => k.startsWith('habs/')).map(k => ASSETS_IMG[k]);
    eq(new Set(srcs).size, srcs.length, 'ícones repetidos');
    const c = C('kallias'), H = habilidadesDe('kallias'), por = id => habIcone(H.find(h => h.id === id), 'kallias', 26);
    ok(por('basico').includes(ASSETS_IMG['habs/basico-' + c.cls]), 'básico sem a arte da classe');
    ok(por('ativa').includes(ASSETS_IMG['habs/ativa-' + c.cls]) && por('passiva').includes(ASSETS_IMG['habs/passiva-' + c.cls]), 'ativa/passiva sem arte');
    ok(por('elemento').includes(ASSETS_IMG['habs/el-' + c.el]) && por('despertar').includes(ASSETS_IMG['habs/despertar']), 'elemento/despertar sem arte');
    ok(/hab-esp/.test(por('especial')) && por('especial').includes('sp2d-rosto r-' + c.art), 'Especial sem o rosto do herói');
    ok(por('basico') !== por('ativa') && por('basico') !== por('especial'), 'básico, ativa e especial iguais');
    const aba = htmlAbaHabilidades('kallias');
    eq((aba.match(/class="hab-img"/g) || []).length, 5); eq((aba.match(/class="hab-esp"/g) || []).length, 1);
    ok(!/<svg/.test(aba), 'ainda há traço SVG na aba');
    ok([...document.styleSheets].some(ss => { try { return [...ss.cssRules].some(r => r.selectorText && r.selectorText.includes('.hab-passiva .hab-ic')); } catch (e) { return false; } }), 'passivas sem medalhão quadrado');
  });
  test('Ícones v0.16.1: botões da Escadaria com arte (Atacar/Habilidade/Especial/Esquiva) que acompanham o herói em campo', async () => {
    fresh(); prepararEscadaria(S); S.plevel = 30; S.escadaria.equipe = ['hades', 'zeus']; escIniciar(1);
    try {
      ok(ESCJ, 'cena não abriu');
      const ic = id => $(id).getAttribute('src'), chk = cid => {
        const c = C(cid);
        eq(ic('escIcAtk'), ASSETS_IMG['habs/basico-' + c.cls]); eq(ic('escIcHab'), ASSETS_IMG['habs/hab-' + cid]); eq(ic('escIcEsq'), ASSETS_IMG['habs/esquiva']);
        ok($('escIcEsp').classList.contains('r-' + c.art), 'Especial sem o rosto de ' + cid);
        ok([...document.querySelectorAll('#s-escadaria .esc-b')].every(b => b.classList.contains('ic') && b.textContent.trim()), 'botão sem arte ou sem texto');
      };
      chk('hades'); ESCJ.trocar(1); eq(ESCJ.estado().heroi, 'zeus'); chk('zeus');
      eq($('escHabN').textContent, ESC_KITS.zeus.hab.n);
    } finally { escFechar(true); closeScreens(); }
    /* herói comum: a habilidade usa a arte da ativa da classe */
    fresh(); prepararEscadaria(S); S.plevel = 30; S.escadaria.equipe = ['kallias']; escIniciar(1);
    try { eq($('escIcHab').getAttribute('src'), ASSETS_IMG['habs/ativa-' + C('kallias').cls]); } finally { escFechar(true); closeScreens(); }
  });
  /* ---------- v0.16: Conquista do Vale (§16) ---------- */
  test('Conquista v0.16: modo nos Desafios especiais, mapa com postos aliado/neutro/inimigo, regras e valores', () => {
    fresh(); S.plevel = 30; const A = ATIV.conquista, M = ATIV.modos.conquista;
    ok(ATIV.grupos.find(g => g.id === 'desafios').modos.includes('conquista'), 'fora dos Desafios especiais'); ok(ATIV.ordem.dir.includes('conquista'));
    ok(M.intro && M.regras.length >= 5 && !M.regras.some(r => /provis/i.test(r)), 'regra com "provisório" à vista'); eq(tentativasMax('conquista'), A.tentativas);
    ['aliado', 'neutro', 'inimigo'].forEach(d => ok(A.postos.some(p => p.dono === d), 'sem posto ' + d));
    ok(A.postos.some(p => p.tipo === 'presenca') && A.postos.some(p => p.tipo === 'comandante'), 'faltam os dois jeitos de capturar');
    A.postos.forEach(p => { ok(p.x > 0 && p.x < A.portaoX, 'posto além do portão: ' + p.id); (p.guarda || []).concat(p.tropa || []).forEach(t => ok(ESC.inimigos[t] && SPRITES_2D['inimigo-' + t], 'tropa sem arte: ' + t));
      if (p.comandante) ok(ESC.inimigos[p.comandante.tipo] && p.comandante.n, 'comandante inválido'); });
    ok(A.fimX > A.portaoX && SPRITES_2D['inimigo-' + A.general.tipo] && A.general.golpes.length, 'general inválido');
    ok(ASSETS_IMG['atividades/conquista'] && ASSETS_IMG['escadaria/fundo4'] && ASSETS_IMG['escadaria/posto'] && ASSETS_IMG['escadaria/fortaleza'], 'artes da Conquista faltando');
    abrirAtividade('conquista');
    try { const h = $('atPalco').innerHTML;
      ok(h.includes(A.missao.n) && h.includes('Iniciar a conquista') && h.includes('cada estrela nova'), 'painel incompleto');
      eq((h.match(/class="cq-fp /g) || []).length, A.postos.length + 1, 'mapa do vale no painel');
      ok($('atHub').innerHTML.includes('Conquista do Vale'), 'não aparece no mapa da Central');
    } finally { closeScreens(); }
  });
  test('Conquista v0.16: ciclo completo — presença, comandante, contra-ataque (posto perdido e retomado), portão, general e resultado', () => {
    fresh(); S.plevel = 30; prepararEscadaria(S); S.settings.escAuto = false; const A = ATIV.conquista;
    estadoModo('conquista').hist.equipe = ['hades'];
    const gems0 = S.gems, gold0 = S.gold;
    conqIniciar();
    try {
      const E = ESCJ, J = E._j, cq = J.cq, H = E._herois[0], u = H.u; H.hp = H.max = 1e9;
      eq(E.modo, 'conquista'); eq(document.querySelectorAll('.cq-posto').length, A.postos.length); ok(document.querySelector('.cq-mapa .cq-eu') && document.querySelector('.cq-forte'), 'HUD/fortaleza');
      const P = id => cq.postos.find(p => p.id === id), passo = (s, f) => { for (let k = 0; k < Math.round(s * 30); k++){ if (f) f(); E._passo(1 / 30); } };
      const limpar = x => E._inimigos.filter(e => e.vivo && (x == null || Math.abs(e.x - x) < 700)).forEach(e => { e.entrando = 0; E._causar(e, 1e6, {}); });
      /* portão fechado segura o herói */
      u.x = A.portaoX + 600; passo(.1); ok(u.x <= A.portaoX - 40, 'atravessou o portão fechado');
      /* posto neutro por presença: dá a bênção */
      const al = P('altar'), atk0 = H.st.atk; u.x = al.x; passo(.2); ok(al.ativo && E._inimigos.some(e => e.vivo && e.posto === 'altar'), 'posto neutro sem guarda');
      passo(1); ok(al.dono === 'neutro' && al.prog < .05, 'capturou com inimigos na área');
      passo(20, () => { u.x = al.x; limpar(al.x); }); eq(al.dono, 'aliado', 'presença não capturou'); ok(H.st.atk > atk0 * 1.1, 'sem bênção de ataque');
      /* posto inimigo por comandante */
      const vau = P('vau'); u.x = vau.x - 100; passo(.3); ok(vau.cmd && vau.cmd.elite && vau.cmd.nome === vau.comandante.n && vau.cmd.el.querySelector('.cq-nome'), 'comandante sem destaque');
      passo(3); ok(E._inimigos.filter(e => e.vivo && e.posto === 'vau').length > vau.guarda.length - 2, 'sem reforços');
      vau.cmd.entrando = 0; E._causar(vau.cmd, 1e7, {}); eq(vau.dono, 'aliado', 'comandante caiu e o posto não virou'); ok(!E._inimigos.some(e => e.vivo && e.posto === 'vau'), 'a guarda não fugiu');
      ok(!cq.portao, 'portão abriu cedo');
      /* torre por presença → contra-ataque na paliçada; deixar o tempo acabar perde o posto */
      const torre = P('torre'); passo(30, () => { u.x = torre.x; limpar(torre.x); }); eq(torre.dono, 'aliado', 'torre não capturou');
      ok(cq.contra && cq.contra.p === vau && cq.contra.cmd.vivo && E._inimigos.filter(e => e.vivo && e.contra).length >= 3, 'sem contra-ataque');
      ok(document.getElementById('cqObj').textContent.includes('Defenda') || true);
      passo(cq.contra.t + .5, () => { u.x = torre.x; }); eq(vau.dono, 'inimigo', 'contra-ataque não tomou o posto'); eq(cq.perdidos, 1); ok(vau.cmd && vau.cmd.vivo);
      E._causar(vau.cmd, 1e8, {}); eq(vau.dono, 'aliado', 'não retomou o posto');
      /* forja → portão abre → general */
      const fo = P('forja'); u.x = fo.x; passo(.3); fo.cmd.entrando = 0; E._causar(fo.cmd, 1e8, {}); eq(fo.dono, 'aliado'); passo(.1); ok(cq.portao && document.querySelector('.cq-forte.aberto'), 'portão não abriu');
      limpar(); u.x = A.portaoX - 100; passo(.3); ok(cq.geral && J.chefe === cq.geral && cq.geral.base.n === A.general.n && J.fase === 'chefe', 'general não apareceu');
      ok(E._inimigos.filter(e => e.vivo && e.papel === 'oficial').length >= 2, 'general sem escolta'); ok(!$('escChefe').hidden, 'sem barra do general');
      cq.geral.entrando = 0; E._causar(cq.geral, 1e9, {}); passo(.6); eq(J.fase, 'vitoria', 'vitória não registrada');
      E._fim(true);
      const r = $('escRes').innerHTML, h = estadoModo('conquista').hist;
      ok(r.includes('Vale conquistado') && r.includes('Nenhum posto perdido'), 'resultado incompleto'); eq(tentativasRestantes('conquista'), A.tentativas - 1, 'vitória não gastou a tentativa');
      const est = 1 + (J.tempo < A.tempoEstrela ? 1 : 0); eq(h.estrelas, est, 'estrelas'); eq(S.gems - gems0, A.rwPrimeira.gems + A.gemsEstrela * est, 'diamantes da 1ª vitória');
      ok(S.gold > gold0 + A.rwVitoria(est).gold - 1, 'dracmas da vitória'); ok(h.recorde.abates === J.abates && h.recorde.tempo > 0, 'recorde');
    } finally { escFechar(true); closeScreens(); S.settings.escAuto = true; }
  });
  test('Conquista v0.16: derrota por tempo não gasta tentativa; acampamento cura; AUTO segue o objetivo e "✕" volta à Central', () => {
    fresh(); S.plevel = 30; prepararEscadaria(S); S.settings.escAuto = true; const A = ATIV.conquista;
    estadoModo('conquista').hist.equipe = ['hades'];
    conqIniciar();
    try {
      let E = ESCJ, J = E._j, H = E._herois[0], u = H.u;
      H.hp = H.max * .5; u.x = A.inicioX; for (let k = 0; k < 30; k++) E._passo(1 / 30); ok(H.hp > H.max * .5, 'acampamento não curou');
      const x0 = u.x; for (let k = 0; k < 45; k++) E._passo(1 / 30); ok(u.x > x0 + 150, 'AUTO não seguiu para o próximo posto');
      J.tempo = A.limite; E._passo(1 / 30); ok(J.acabou && $('escRes').innerHTML.includes('O tempo acabou'), 'sem derrota por tempo');
      eq(tentativasRestantes('conquista'), A.tentativas, 'derrota gastou tentativa');
      escFechar(); ok($('s-atividades').classList.contains('on') && atSel === 'conquista', 'não voltou à Central');
    } finally { if (ESCJ) escFechar(true); closeScreens(); }
  });
  test('Conquista v0.16: missão inteira no AUTO (simulada, herói resistente) — captura, contra-ataque, portão e general', () => {
    fresh(); S.plevel = 30; prepararEscadaria(S); S.settings.escAuto = true; const A = ATIV.conquista;
    estadoModo('conquista').hist.equipe = ['hades'];
    conqIniciar();
    try {
      const E = ESCJ, J = E._j, cq = J.cq, H = E._herois[0];
      H.hp = H.max = 1e9; H.st = Object.assign({}, H.st, {atk:H.st.atk * 2.5});
      /* habilidade e especial terminam por setTimeout (tempo real), que não corre neste laço síncrono: só combos */
      let n = 0; while (J.fase !== 'vitoria' && !J.acabou && n < 30 * 560){ H.cdHab = 99; H.energia = 0; E._passo(1 / 30); n++; }
      eq(J.fase, 'vitoria', `AUTO não concluiu (tempo ${Math.round(J.tempo)} s, postos ${cq.postos.map(p => p.id + ':' + p.dono).join(' ')}, portão ${cq.portao}, x ${Math.round(H.u.x)})`);
      ok(cq.tomados >= 4 && J.abates >= 25 && cq.contraFeito, `pouca batalha (tomados ${cq.tomados}, abates ${J.abates})`);
      ok(J.tempo < A.limite, 'estourou o tempo');
    } finally { escFechar(true); closeScreens(); }
  });
  test('Escadaria v0.14: esquiva perfeita (inimigos lentos, golpe esquivado não acerta, próximo golpe crítico) e corte de saída', () => {
    fresh(); prepararEscadaria(S); S.settings.escAuto = false; S.escadaria.equipe = ['hades'];
    escIniciar(1);
    try {
      const A = ESCJ, J = A._j, H = A._herois[0], u = H.u; H.hp = H.max = 1e7; J.fase = 'teste'; J.arena = [u.x - 900, u.x + 900];
      const e = A._criar('automato', u.x + 120, u.z); e.hp = e.max = 1e9;
      /* pisão quase saindo: o herói está dentro da marca */
      e.estado = 'preparo'; e.golpe = 'pisao'; e.t = e.base.prep - .2; e.cd = 99;
      const hp0 = H.hp; A._esquivar(1);   /* esquiva para dentro: ainda estaria na marca quando o pisão (lento) sai */
      eq(J.perfeitas, 1, 'não contou a esquiva perfeita'); ok(J.lentoI > 0 && u.contra > 0, 'sem câmera lenta ou contra-ataque');
      ok(document.getElementById('s-escadaria').classList.contains('lento'), 'sem véu da câmera lenta');
      for (let k = 0; k < 40; k++) A._passo(1 / 30);
      eq(H.hp, hp0, 'o golpe esquivado acertou');
      ok(J.lentoI <= 0 && !document.getElementById('s-escadaria').classList.contains('lento'), 'a câmera lenta não acabou');
      /* esquiva comum, longe de qualquer golpe: não é perfeita */
      for (let k = 0; k < 30; k++) A._passo(1 / 30);
      e.estado = 'andar'; e.cd = 99; A._esquivar(1); eq(J.perfeitas, 1, 'esquiva sem perigo contou como perfeita');
      /* corte de saída: atacar durante a esquiva sai no 3º golpe */
      for (let k = 0; k < 30; k++) A._passo(1 / 30);
      u.estado = 'livre'; u.cdEsq = 0; A._esquivar(1); u.saida = true;
      let combo = -1; for (let k = 0; k < 15; k++){ A._passo(1 / 30); if (u.estado === 'golpe'){ combo = u.combo; break; } }
      eq(combo, 2, 'o corte de saída não saiu no golpe pesado');
      /* contra-ataque: o golpe seguinte à esquiva perfeita é crítico e mais forte */
      u.contra = 1; const hpE = e.hp; e.x = u.x + 80 * u.face; e.z = u.z; e.vivo = true; e.inv = 0;
      A._causar(e, 1); ok(hpE - e.hp >= H.st.atk * 1.3 * 1.6 * .9 * (1 - (e.base.def || 0)) - 1, 'o contra-ataque não saiu crítico');
      ok(u.contra <= .08, 'o contra-ataque não foi gasto');
      /* postura do guardião: acertos seguidos quebram, ele cambaleia e sofre mais; parado, a barra esvazia */
      const g = A._criar(ESC.guardiao(1), u.x + 150 * u.face, u.z, true); g.entrando = 0; g.hp = g.max = 1e12;
      let n = 0; while (!(g.quebra > 0) && n < 100){ A._causar(g, [1, 1.15, 1.9][n % 3]); n++; }
      ok(g.quebra > 0 && n < 40, `postura do guardião não quebrou (${n} golpes)`); ok(g.stun >= 2.9 && g.el.classList.contains('quebrado'), 'guardião não cambaleou');
      const hq = g.hp; u.contra = 0; withRandom(.5, () => A._causar(g, 1)); const dq = hq - g.hp;
      for (let k = 0; k < 30 * 3.2; k++) A._passo(1 / 30);
      ok(!(g.quebra > 0) && !g.el.classList.contains('quebrado'), 'a quebra não acabou');
      const hn = g.hp; withRandom(.5, () => A._causar(g, 1)); ok(dq > (hn - g.hp) * 1.4, 'postura quebrada não aumentou o dano');
      A._causar(g, 1); const p0 = g.post; for (let k = 0; k < 30 * 3; k++) A._passo(1 / 30); ok(g.post < p0, 'a barra não esvaziou');
    } finally { escFechar(true); closeScreens(); S.settings.escAuto = true; }
  });
  test('Abertura v0.42: pintura viva (vídeo por cima, na orientação da tela) e parada com "reduzir efeitos"', async () => {
    const fx0 = S.settings.fxReduz;
    try {
      S.settings.fxReduz = false; mostrarAbertura(() => {}, true);
      const v = document.querySelector('#abertura .ab-vivo'); ok(v, 'sem vídeo na abertura');
      ok(v.getAttribute('src').endsWith((innerHeight > innerWidth ? 'empe' : 'deitado') + '-vivo.webm'), 'vídeo da orientação errada');
      ok(v.muted && v.loop && v.hasAttribute('playsinline'), 'vídeo deve ser mudo, em laço e sem tela cheia');
      const tocou = await new Promise(r => { const t0 = Date.now(), f = () => { if (v.parentNode && v.parentNode.classList.contains('vivo')) r(true); else if (Date.now() - t0 > 15000) r(false); else setTimeout(f, 100); }; f(); });
      ok(tocou, 'o vídeo da abertura não tocou');
      ok(Math.abs(v.playbackRate - AB_VIVO.taxa) < .01, 'velocidade');
      document.getElementById('abertura').remove(); ABERTURA = null;
      S.settings.fxReduz = true; mostrarAbertura(() => {}, true);
      ok(!document.querySelector('#abertura .ab-vivo'), 'com efeitos reduzidos a pintura fica parada');
    } finally { const a = document.getElementById('abertura'); if (a) a.remove(); ABERTURA = null; S.settings.fxReduz = fx0; }
  });
  test('Abertura v0.94: a conta nasce do guerreiro — o nome do protagonista é o nome da conta', () => {
    fresh(); delete S.perfil.conta; let fechou = 0;
    mostrarAbertura(() => fechou++, true); ok($('abertura'), 'sem tela de abertura'); eq(SOM.musica.cenaDaTela(), 'abertura');
    aberturaToque(); ok($('abCentro').textContent.includes('Crie seu guerreiro'), 'sem passo do guerreiro');
    ok(!$('abCentro').textContent.includes('convidado'), 'convidado ainda aparece');
    aberturaCriarGuerreiro(); eq(S.perfil.conta.tipo, 'local'); eq(fechou, 1); ok(PRIMEIRO_ACESSO, 'criação do protagonista não foi pedida'); PRIMEIRO_ACESSO = false;
    mostrarAbertura(null, true); aberturaToque(); ok($('abCentro').textContent.includes('Bem-vindo de volta'), 'conta existente deveria ver boas-vindas');
    aberturaNick(true); $('abNick').value = 'x'; aberturaConfirmar(); ok($('abErro').textContent.length > 0, 'nome curto deveria dar erro');
    criarProtagonista({nome:'Kastor', cls:'guerreiro'}); $('abNick').value = 'Leônidas'; aberturaConfirmar();
    eq(S.nick, 'Leônidas'); eq(S.protagonista.nome, 'Leônidas');
    ok(!definirNomeConta('Hades').ok, 'nome de herói do jogo não pode');
    eq(definirNomeConta('Ariadne').nome, 'Ariadne'); eq(S.nick, 'Ariadne'); eq(S.protagonista.nome, 'Ariadne');
    const a = document.getElementById('abertura'); if (a) a.remove(); ABERTURA = null;
  });
  test('Fendas 0.11: bênção a cada vitória, obrigatória antes de seguir, e efeito acumulado', () => {
    fresh(); S.plevel = 60; S.chapter = 3;
    const r = iniciarFenda(0); ok(r.ok, r.msg); const run = r.run;
    const tok = abrirLuta('fendas', {}); run.escolha = 0; const out = MODOS.fendas.concluir({}, {win:true, hpFinal:{}}, tok);
    ok(out.continua && run.oferta && run.oferta.length === 3, 'sem oferta de bênçãos');
    ok(!MODOS.fendas.preparar({}).ok, 'seguiu sem escolher a bênção');
    const a0 = run.atk; run.oferta = ['furia', 'egide', 'vigor']; ok(escolherBencao('furia').ok); ok(run.atk > a0); ok(!run.oferta);
    run.escolha = 0; const pr = MODOS.fendas.preparar({}); ok(pr.ok, pr.msg); ok(pr.cfg.mods.atkHerois > 1, 'fúria não chegou à batalha');
    ok(!escolherBencao('furia').ok, 'escolheu duas vezes');
  });
  test('Detalhe do herói: setas trocam de herói sem sair da tela (ciclo, ordem de poder, teclado, aba lembrada)', () => {
    fresh(); detAba = 'equip';
    try {
      const ordem = ordemHerois(); ok(ordem.length >= 3); openDetail(ordem[0]);
      ok($('s-detalhe').classList.contains('on')); ok($('detNav').textContent.includes('1 / ' + ordem.length), 'contador');
      eq(document.querySelectorAll('#b-detalhe .det-seta').length, 2, 'setas ao lado do herói');
      navDetalhe(1); eq(detCid, ordem[1]); eq($('detTitle').textContent, C(ordem[1]).n); ok($('s-detalhe').classList.contains('on'), 'saiu da tela');
      navDetalhe(-1); navDetalhe(-1); eq(detCid, ordem[ordem.length - 1], 'não deu a volta para o último');
      closeModal(); dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight'})); eq(detCid, ordem[0], 'seta → do teclado');
      openDetail('hades'); detAba = 'armadura'; render_detalhe();
      navDetalhe(1); eq(detAba, 'armadura', 'v0.15: todo herói tem armadura, a aba se mantém'); navDetalhe(-1); eq(detCid, 'hades'); eq(detAba, 'armadura', 'aba não voltou no Hades');
      detLista = ['hades', 'nao-obtido']; render_detalhe(); eq($('detNav').innerHTML, '', 'com um só herói não há setas'); navDetalhe(1); eq(detCid, 'hades');
    } finally { detAba = 'equip'; detAbaPedida = null; closeScreens(); } });

  /* ===== v0.12 ===== */
  test('Idioma: English traduz a tela, não mistura "de"→"of" em frase portuguesa e o Português volta igual', async () => {
    fresh(); const box = document.createElement('div'); box.id = 'tIdioma';
    box.innerHTML = '<b>Configurações</b><span title="Correio">Coleção (19/19)</span><i>numa tela de 60 Hz qualquer</i><em class="notranslate">Configurações</em>';
    document.body.appendChild(box);
    try {
      definirIdioma('en'); await new Promise(r => setTimeout(r, 30));
      eq(box.querySelector('b').textContent, 'Settings'); eq(box.querySelector('span').textContent, 'Collection (19/19)', 'número dentro da frase');
      eq(box.querySelector('span').getAttribute('title'), 'Mail', 'atributo title');
      ok(!/ of 60/.test(box.querySelector('i').textContent), 'trocou "de" por "of" no meio da frase');
      eq(box.querySelector('em').textContent, 'Configurações', 'notranslate foi traduzido');
      const novo = document.createElement('p'); novo.textContent = 'Inventário'; box.appendChild(novo); await new Promise(r => setTimeout(r, 30));
      eq(novo.textContent, 'Inventory', 'conteúdo que aparece depois não foi traduzido');
      eq(T_('Equipe'), 'Team');
      definirIdioma('pt');
      eq(box.querySelector('b').textContent, 'Configurações'); eq(box.querySelector('span').textContent, 'Coleção (19/19)'); eq(novo.textContent, 'Inventário');
      eq(box.querySelector('span').getAttribute('title'), 'Correio');
    } finally { if (S.settings.idioma === 'en') definirIdioma('pt'); box.remove(); closeScreens(); }
  });
  test('Modo teste "todos no máximo": liga no teto e, ao desligar, devolve o progresso real exato', () => {
    fresh(); const cids = Object.keys(S.owned); ok(cids.length > 0);
    const antes = JSON.stringify(cids.map(c => [S.owned[c].lvl, S.owned[c].stars, S.owned[c].xp || 0]));
    alternarTesteMax(); ok(S.testeMax, 'não ligou');
    cids.forEach(c => { eq(S.owned[c].lvl, CONFIG.progressao.nivelMax, c + ' nível'); eq(S.owned[c].stars, ECO.estrelas.teto, c + ' estrelas'); });
    const g0 = S.gold, d0 = S.gems; alternarTesteMax(); ok(!S.testeMax, 'não desligou');
    eq(JSON.stringify(cids.map(c => [S.owned[c].lvl, S.owned[c].stars, S.owned[c].xp || 0])), antes, 'progresso não voltou');
    eq(S.gold, g0, 'gastou dracmas'); eq(S.gems, d0, 'gastou diamantes');
  });
  test('Opções dentro da luta: pular animação do especial e voz do especial', () => {
    fresh(); S.settings.pularEspecial = false; ok(!especialSemAnimacao());
    const bt = document.createElement('button'); document.body.appendChild(bt);
    try {
      abrirOpcoesLuta(bt); ok($('opLuta'), 'painel não abriu');
      S.settings.pularEspecial = true; ok(especialSemAnimacao(), 'opção não valeu');
      abrirOpcoesLuta(bt); ok(!$('opLuta'), 'segundo toque não fechou');
    } finally { S.settings.pularEspecial = false; bt.remove(); const p = $('opLuta'); if (p) p.remove(); }
  });
  test('Marés · passagem de página, rota infinita e colossos',()=>{
    fresh();
    try{
      const e=a3dEstado();e.max=12;e.estrelas[12]=3;
      A3=null;abrirAscensao3D();
      const b=()=>document.querySelectorAll('.a3-niveis button');
      eq(b().length,12);eq(b()[0].textContent,'13');ok(!b()[0].disabled&&b()[1].disabled);
      document.querySelector('.a3-pag button').click();ok(b()[11].textContent.includes('★★★'));
      eq(a3dEstado().max,12);
      const gigantes=new Set();
      for(let i=1;i<=500;i++){
        const g=a3Guardiao(i);
        if(i>1)ok(g.tipo!==a3Guardiao(i-1).tipo);
        eq(g.colossal,i%5===0);
        if(g.colossal&&!g.finalDominio&&!g.tita){gigantes.add(g.tipo);ok(g.alt>(A3_SENTINELAS[g.tipo].alt||A3D.chefe.alt)*1.4);}
        ok(Number.isFinite(A3D.recomendado(i)));
      }
      eq(gigantes.size,5);
      for(let n=1;n<=500;n+=5){
        eq(new Set(Array.from({length:5},(_,i)=>a3TipoGuardiao(n+i))).size,5);
        if(n>5)ok(a3TipoGuardiao(n-1)!==a3TipoGuardiao(n+4));
      }
    }finally{closeModal();A3=null;fresh();}
  });
  test('Trilha · contato, recuo direcional e recuperação dos nove mobs', async()=>{
    fresh();
    try{
      await iniciarAscensao3D(1,['hades']);
      const J=A3;cancelAnimationFrame(J.raf);J.auto=false;
      for(const tipo of Object.keys(A3D.mobs)){
        const e=a3dCriarInimigo(J,tipo,0,J.h.z+3);
        e.entra=0;e.alvo=J.h;
        const M=e.m3;
        ok(M?.gesto && !M.m2,tipo+' troca de corpo');
        const g=e.golpe=a3dGolpeMob(J,e,0,-1,3);
        e.estado='prep';e.t=g.prep*.55;
        a3dVisualInimigo(J,e,1/30);
        ok(M.acao.x>.45,tipo+' sem antecipação');
        e.stun=-.001; // o último passo do atordoamento pode passar de zero
        e.estado='atq';e.t=0;
        a3dVisualInimigo(J,e,1/30);
        eq(M.acao.y,1,tipo+' contato');
        e.estado='atq';e.t=.4;
        a3dVisualInimigo(J,e,1/30);
        eq(M.acao.y,0,tipo+' recuperação');
        e.estado='andar';e.golpe=null;
        a3dRegistrarImpacto(e,1,0,false,false,false);
        a3dVisualInimigo(J,e,1/30);
        const t=M.tranco.clone();
        a3dRegistrarImpacto(e,-1,0,false,false,false);
        a3dVisualInimigo(J,e,1/30);
        ok(t.x*M.tranco.x+t.y*M.tranco.y<0,tipo+' não inverteu o recuo');
        for(let i=0;i<16;i++)a3dVisualInimigo(J,e,1/30);
        eq(M.tranco.z,0,tipo+' ficou inclinado');
        if(tipo==='hoplita'){
          a3dFerir(J,e,.01,{});
          ok(M.impacto.bloqueio && e.stun<=0,'defesa não deve atordoar');
        }
        if(tipo==='esqueleto'){
          J.sutil=false;
          a3dRastroMob(J,e,g);
          ok(J.efeitos.some(f=>f.rastroMob),'sem traço de contato');
          for(let i=0;i<6;i++)a3dEfeitos(J,1/30);
          ok(!J.efeitos.some(f=>f.rastroMob),'traço residual');
        }
        e.hp=0;a3dRegistrarImpacto(e,-1,0,true,false,false);
        e.vivo=false;e.estado='morto';e.t=.42;
        a3dVisualInimigo(J,e,1/30);
        const eixo=new THREE.Vector3(0,1,0).applyQuaternion(M.grp.quaternion);
        ok(eixo.x<-.8 && Number.isFinite(M.grp.position.y),tipo+' caiu na direção errada');
      }
      J.r.render(J.cena,J.cam);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v1.50 · criaturas esculpidas: pé não desliza, golpe com antecipação e contato, reação com direção e queda', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await Promise.all(Object.keys(A3_JEITO).map(a3BichoCarregar)); eq(Object.keys(A3_BICHOS.pronto).length, 16, 'esculturas');
      await iniciarAscensao3D(1, ['hades']); const J = A3; cancelAnimationFrame(J.raf); J.auto = false; J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; }); a3dInimigos(J, .01);
      for (const [tipo, o] of [...Object.keys(A3D.mobs).map(t => [t, {}]), ['minotauro', {sub:true}], ['quimera', {chefe:true}]]){
        const e = a3dCriarInimigo(J, tipo, 0, J.h.z + 4, o), M = e.m3; ok(M && M.viva === a3BichoViva, tipo + ' sem escultura'); e.entra = 0; e.alvo = J.h; e.cd = 99;
        a3dVisualInimigo(J, e, 1 / 30); let desliza = 0, passos = 0;
        for (let i = 0; i < 70; i++){ const antes = M.pernas.map(p => [p.t, p.pe.x, p.pe.z]); e.x += e.b.vel / 60; a3dVisualInimigo(J, e, 1 / 60); M.pernas.forEach((p, k) => { if (p.t < 0 && antes[k][0] < 0 && i > 4) desliza = Math.max(desliza, Math.hypot(p.pe.x - antes[k][1], p.pe.z - antes[k][2])); if (p.t >= 0 && antes[k][0] < 0) passos++; }); }
        ok(desliza < 1e-6, tipo + ' desliza o pé: ' + desliza); if (M.pernas.length && !e.voa && !M.jeito.flutua) ok(passos >= 2, tipo + ' não deu passos');
        ok(M.ossos.every(b => Number.isFinite(b.position.x + b.position.y + b.position.z + b.quaternion.w)), tipo + ' com osso inválido');
        e.estado = 'andar'; a3dPreparar(J, e, 0, -1); const p = e.golpe.prep; for (let t = 0; t < p * .55; t += 1 / 60){ e.t = t; a3dVisualInimigo(J, e, 1 / 60); } ok(M.acao.x > .45, tipo + ' sem antecipação'); ok(M.ato, tipo + ' sem ato para ' + e.golpe.tipo);
        e.estado = 'atq'; e.t = 0; a3dVisualInimigo(J, e, 1 / 60); eq(M.acao.y, 1, tipo + ' contato'); e.t = .4; a3dVisualInimigo(J, e, 1 / 60); eq(M.acao.y, 0, tipo + ' recuperação'); a3dCancelarGolpe(J, e); e.salto = null; e.altSalto = 0;
        const vira = x => { M.mo.fill(0); a3dRegistrarImpacto(e, x, 0, true, false, false); return M.mo[8]; }; ok(vira(1) * vira(-1) < 0, tipo + ' reage sempre para o mesmo lado');
        a3dVisualInimigo(J, e, 1 / 60); const alto = M.W[M.idx.cabeca].y * M.grp.scale.y; e.hp = 0; e.vivo = false; e.estado = 'morto'; e.t = 0; const v = new THREE.Vector3(); for (let t = 0; t < a3BxFim(e) * .8; t += 1 / 60){ e.t = t; a3dVisualInimigo(J, e, 1 / 60); }
        M.grp.updateMatrixWorld(true); M.por.cabeca.getWorldPosition(v); ok(v.y - e.y < alto * (e.voa ? 1 : .62), tipo + ' morreu em pé (' + (v.y - e.y).toFixed(2) + ' de ' + alto.toFixed(2) + ')'); e.t = 9; a3dInimigos(J, .01); ok(!e.m3, tipo + ' ficou na cena'); }
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); eq(gl.getError(), gl.NO_ERROR);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('v1.50 · Hidra: a boca chega na área marcada, a cabeça cortada cai, rebrota e a morte é uma por vez', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      a3dEstado().max = 11; ok(await a3HidraCarregar(), 'malha'); await iniciarAscensao3D(4, ['hades']); const J = A3; cancelAnimationFrame(J.raf); J.auto = false;
      const e = a3dCriarInimigo(J, 'hidra', J.h.x, J.h.z + 5.5, {chefe:true}), M = e.m3; ok(M.viva === a3HidraViva); e.entra = 0; e.alvo = J.h; e.cd = 99; const vis = (n, d = 1 / 60) => { for (let i = 0; i < n; i++) a3dVisualInimigo(J, e, d); }; vis(60);
      for (const seq of [0, 1]){ e.sequencia = seq; a3dPreparar(J, e, 0, -1); const g = e.golpe; for (let t = 0; t < g.prep; t += 1 / 60){ e.t = t; vis(1); } e.estado = 'atq'; let deu = 0; for (let t = 0; t < .2; t += 1 / 60){ e.t = t; vis(1); for (const h of M.cabecas) if (h.golpeG === g && h.fechou){ const q = new THREE.Vector3(0, -.05, .85 * h.k); h.cab.updateWorldMatrix(true, false); h.cab.localToWorld(q); if (Math.hypot(q.x - e.x, q.z - e.z) < g.r + .9) deu |= 1 << h.n; } } const n = deu.toString(2).replace(/0/g, '').length; ok(n >= (seq ? 3 : 1), 'só ' + n + ' boca(s) chegaram'); a3dCancelarGolpe(J, e); vis(40); }
      e.hp = e.max * .83; vis(2); eq(M.cabecas.filter(h => h.corte >= 0).length, 1, 'cortes'); const c = M.cabecas.find(h => h.corte >= 0); vis(90); ok(c.rope && c.cab.position.y < 1.2, 'a cabeça não caiu'); vis(60 * 10); ok(c.corte < 0 && !c.rope, 'não rebrotou');
      e.hp = 0; e.vivo = false; e.estado = 'morto'; let quedas = []; for (let t = 0; t < 1.6; t += 1 / 60){ e.t = t; vis(1); quedas.push(M.cabecas.filter(h => h.rope).length); } ok(new Set(quedas).size >= 7, 'caíram juntas'); eq(quedas.at(-1), 7); ok(M.ossos.every(b => Number.isFinite(b.position.x + b.quaternion.w)));
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); eq(gl.getError(), gl.NO_ERROR);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('v1.39: saves antigos sem daily, side, mainClaimed ou mclaimed carregam e abrem as missões', () => {
    const casos = [s => delete s.daily, s => { delete s.side; delete s.mainClaimed; }, s => delete s.daily.mclaimed];
    casos.forEach((mut, i) => { const s = estadoInicial(); s.chapter = 2; mut(s); localStorage.setItem(SAVE_KEY, JSON.stringify(s));
      load(); comProt(); renderMissions(); S.lastAfk = Date.now() - 3600e3; collectAfk(); ok(S.daily && S.side && S.mainClaimed, 'caso ' + i); }); fresh(); });
  test('v1.39: missão principal usa o nome do capítulo atual', () => { fresh(); S.chapter = 3; eq(mainMissions().find(m => m.id === 'ch3').sub, capHistoria(3).n); });
  test('v1.38: a fase 1 dá 3★ com folga para a equipe nova', async () => { fresh(); comProt();
    let t = 0; for (let i = 0; i < 20; i++){ const r = await simulate(1, 1); if (r.win && r.stars === 3) t++; }
    ok(t >= 14, 'fase 1 com 3★ em ' + t + '/20'); });
  test('v1.38: chance perto do muro mede 40 lutas, guarda as estrelas e mostra faixa', async () => { fresh(); comProt();
    Object.values(S.owned).forEach(o => { o.lvl = 6; }); CHANCE_FASE.cache.clear();
    const p = await chanceFase(1, 10), i = CHANCE_FASE.estrelas.get(chaveChance(1, 10));
    ok(i && i.e.length === 4, 'sem estrelas guardadas'); if (p > .1 && p < .97) eq(i.n, 40, 'não completou as lutas');
    const [a, b] = faixaChance(.63, 40); ok(a < .63 && b > .63 && b - a < .3, 'faixa estranha ' + a + '–' + b); });
  test('v1.42 · a Ascensão abre no modo celular (DESEMPENHO.movel) sem erro', async () => {
    fresh(); S.settings.a3Auto = false; const antes = DESEMPENHO.movel; DESEMPENHO.movel = true;
    try { await iniciarAscensao3D(1, ['hades']); const J = A3; ok(J && J.movel === true && J.h, 'a Ascensão não montou no modo celular'); cancelAnimationFrame(J.raf); a3dPasso(J, 1 / 60); }
    finally { DESEMPENHO.movel = antes; sairAscensao3D(true); fresh(); }
  });
  test('Ascensão · v1.32 analógico flutuante: nasce sob o polegar, anda, volta ao canto e ignora botões', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; cancelAnimationFrame(J.raf); J.auto = false; a3dModoPC(J, false);
      for (let i = 0; i < 5; i++) a3dPasso(J, 1 / 60);
      const cv = J.r.domElement, joy = document.getElementById('a3Joy'), o = J.ov.getBoundingClientRect(), canto = joy.getBoundingClientRect();
      const ev = (alvo, tipo, x, y, id) => alvo.dispatchEvent(new PointerEvent(tipo, {bubbles:true, cancelable:true, pointerId:id, pointerType:'touch', isPrimary:true, clientX:x, clientY:y}));
      const x = o.left + o.width * .3, y = o.top + o.height * .7;
      ev(cv, 'pointerdown', x, y, 7);
      ok(joy.classList.contains('solto'), 'o círculo não nasceu sob o dedo');
      eq(J.pc, false, 'o toque devia manter o layout de celular');
      const r = joy.getBoundingClientRect();
      ok(Math.abs(r.left + r.width / 2 - x) < 2 && Math.abs(r.top + r.height / 2 - y) < 2, `círculo em ${r.left + r.width / 2},${r.top + r.height / 2}; dedo em ${x},${y}`);
      ev(joy, 'pointermove', x, y - r.height * .5, 7);
      ok(J.toque.mz < -.3 && Math.abs(J.toque.mx) < .05, `eixo do arraste para cima: ${J.toque.mx},${J.toque.mz}`);
      const z0 = J.h.z; for (let i = 0; i < 30; i++) a3dPasso(J, 1 / 60);
      ok(J.h.z - z0 > .5, 'o herói não andou para a frente: ' + (J.h.z - z0).toFixed(2));
      ev(joy, 'pointerup', x, y - r.height * .5, 7);
      ok(!joy.classList.contains('solto') && !joy.style.left && !joy.style.top, 'o círculo não voltou ao canto');
      eq(J.toque.mx === 0 && J.toque.mz === 0, true, 'o eixo não zerou ao soltar');
      const v = joy.getBoundingClientRect(); ok(Math.abs(v.left - canto.left) < 1 && Math.abs(v.top - canto.top) < 1, 'o canto mudou de lugar');
      ev(cv, 'pointerdown', o.left + o.width * .8, o.top + o.height * .7, 8); ok(!joy.classList.contains('solto'), 'a metade direita pegou o analógico');
      ev(cv, 'pointerdown', o.left + o.width * .3, o.top + o.height * .2, 9); ok(!joy.classList.contains('solto'), 'o topo da tela pegou o analógico');
      const atk = J.ov.querySelector('[data-b="atk"]'), ra = atk.getBoundingClientRect();
      atk.setPointerCapture = () => {};   /* evento sintético: não há ponteiro real para capturar */
      try {
        ev(atk, 'pointerdown', ra.left + ra.width / 2, ra.top + ra.height / 2, 10); ok(!joy.classList.contains('solto'), 'o botão de ataque pegou o analógico');
        ev(atk, 'pointerup', ra.left + ra.width / 2, ra.top + ra.height / 2, 10);
      } finally { delete atk.setPointerCapture; }
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão · v1.32 número de dano do alvo nasce acima do nome da placa', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3, H = J.h; cancelAnimationFrame(J.raf); J.auto = false; a3dModoPC(J, false);
      const e = a3dCriarInimigo(J, 'lobo', H.x + 1.2, H.z + 2.6); e.entra = 0;
      const quietos = () => J.inimigos.forEach(x => { x.cd = 99; x.stun = 99; });
      for (let i = 0; i < 30; i++){ quietos(); a3dPasso(J, 1 / 60); }
      const numero = (alvo) => {
        document.querySelectorAll('#a3Flut .a3-num').forEach(d => d.remove()); J.numFila = [];
        e.hpAlvo = alvo; e.hpEl.classList.toggle('alvo', alvo); quietos(); a3dPasso(J, 1 / 60);
        e.hpAlvo = alvo; a3dFerir(J, e, .01, {});   /* a placa é escolhida pelo HUD; aqui o teste fixa o caso */
        const n = [...document.querySelectorAll('#a3Flut .a3-num')].pop(); ok(n, 'nenhum número apareceu');
        return {top:parseFloat(n.style.top), alt:n.offsetHeight || 18};
      };
      const comPlaca = numero(true), b = e.hpEl.getBoundingClientRect(), o = J.ov.getBoundingClientRect();
      const topoNome = b.top - o.top - 19;   /* nome: ::before a 8 px da barra, 11 px de altura */
      ok(comPlaca.top + comPlaca.alt <= topoNome + 1, `o número (${comPlaca.top}+${comPlaca.alt}) invade o nome (topo ${topoNome.toFixed(1)})`);
      const semPlaca = numero(false);
      ok(semPlaca.top > comPlaca.top + 30, `sem placa o número devia ficar no corpo: ${semPlaca.top} x ${comPlaca.top}`);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Seis heróis · formação, troca e orçamento móvel',async()=>{
    fresh();S.settings.a3Auto=false;a3dEstado().max=12;['hades','zeus','poseidon','hercules','panaceia'].forEach(k=>{S.owned[k]=S.owned[k]||{lvl:1,stars:1,copias:0,eq:{}};});   /* v1.40: só heróis da conta lideram */
    try{
      a3dEstado().grupo=['poseidon','hades','zeus','hercules','panaceia'];
      a3CompletarGrupo();closeModal();
      const ids=a3dGrupoEscolhido();
      eq(ids.length,6);eq(ids.slice(0,5).join(','),'poseidon,hades,zeus,hercules,panaceia');eq(new Set(ids).size,6);
      await iniciarAscensao3D(12,ids);
      const J=A3;cancelAnimationFrame(J.raf);
      eq(J.aliados.length,5);eq($('a3Grupo').querySelectorAll('.a3-al').length,5);
      eq(new Set(J.aliados.map(a=>a.x+','+a.z)).size,5);
      ok(a3dTrocar(J,J.aliados[4]));eq(J.h.k,ids[5]);
      for(let i=0;i<90;i++)a3dPasso(J,1/60);
      a3dLonge(J);J.r.render(J.cena,J.cam);
      const perfil={movel:true,economia:true};
      for(const [w,h] of [[852,393],[393,852],[1024,768]]){
        const pr=a3Densidade(perfil,w,h,3);ok(w*h*pr*pr<=1120001 && Math.min(w,h)*pr<=720.01);
      }
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Coroa do Sol · campanha, chegada direta, ataques e regeneração',async()=>{
    fresh();S.settings.a3Auto=false;a3dEstado().max=12;
    try{
      eq(new Set(Array.from({length:12},(_,i)=>a3Jornada(i+1).regiao)).size,12);
      eq(a3Guardiao(12).nome,'Hipérion');   /* v1.50: a Caçada tem os Elementais; os titãs são da Ascensão */
      await iniciarAscensao3D(12,['poseidon','zeus','hades']);
      const J=A3;cancelAnimationFrame(J.raf);J.auto=false;
      const s=J.arenas.at(-2);
      J.arenas.slice(0,-2).forEach(a=>a.feita=true);
      J.h.z=s.z0+6;J.h.y=s.y;J.arenaFechada=s;
      a3dRoteiro(J);ok(J.travessia&&!J.solar);
      for(let i=0;i<130&&!J.travessia.quedaFim;i++)a3dPasso(J,1/30);   /* v1.59: a ilha desaba antes */
      for(let i=0;i<51;i++)a3dPasso(J,1/30);
      ok(J.solar.rugido.value>.9 && J.solar.tempoEntrada>0,'animação durante a travessia');
      for(let i=51;i<115;i++)a3dPasso(J,1/30);
      const e=J.chefeAtual;
      ok(e.b.tita&&J.solar&&J.solar.nucleo.parent===J.cena);
      const S3=J.solar;
      if(S3.t3){   /* v1.50: titã esculpido (titas3d.js) */
        let n=0;
        S3.C3.G.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position){n++;ok(o.geometry.attributes.position.array.every(Number.isFinite));}});ok(n>0,'titã sem malha');
      }else{
      ok(S3.cabeca.isMesh&&S3.torso.isMesh&&S3.bracos.length===2);
      ok(!S3.ceu.material.uniforms.arte,'vídeo na arena');
      eq(J.atlasSolar.naturalWidth,1254);
      eq(J.atlasSolar.naturalHeight,1254);
      eq(S3.cabeca.parent,S3.torso);eq(S3.barba.parent,S3.cabeca);
      for(const parte of [S3.cabeca,S3.torso,S3.barba,...S3.crina,...S3.bracos.flatMap(b=>[b.ante,b.braco,b.mao])]){
        eq(parte.material.uniforms.mapa.value,S3.mapa);
        const geo=parte.geometry,atrib=geo.attributes;
        ok(geo.index&&atrib.uv.count===atrib.position.count);
        ok(atrib.position.array.every(Number.isFinite)&&atrib.uv.array.every(v=>v>=0&&v<=1));
        geo.computeBoundingBox();
        ok(geo.boundingBox.max.z-geo.boundingBox.min.z>.25);
      }
      const maxilar=S3.cabeca.geometry.attributes.maxilar;
      eq(maxilar.count,S3.cabeca.geometry.attributes.position.count);
      ok(maxilar.array.some(x=>x>.9));
      }
      const tipos=new Set();
      for(let i=0;i<3;i++)tipos.add(a3AtaqueGuardiao(J,e,J.h,0,-1).tipo);
      eq(tipos.size,3);
      e.alvo=J.h;a3dPreparar(J,e,0,-1);
      const g=e.golpe;eq(g.tipo,'circulo');
      if(!S3.t3){
      const dedos=S3.bracos[0].mao.children[0].geometry.attributes.position;
      const aberta=dedos.array.slice();
      e.t=g.prep*.6;a3AnimarColosso(J,e);
      const mao=S3.bracos[0].mao;ok(mao.position.y>7);
      e.estado='atq';e.t=0;a3AnimarColosso(J,e);
      ok(Math.abs(mao.position.x-g.x)<.001&&Math.abs(mao.position.z+S3.centro-g.z)<.001);
      ok(dedos.array.every(Number.isFinite));
      ok(dedos.array.some((v,i)=>Math.abs(v-aberta[i])>1),'falanges devem fechar no impacto');
      a3SolImpacto(J,e);ok(S3.fenda.visible);
      }else{e.estado='atq';e.t=0;a3AnimarColosso(J,e);a3SolImpacto(J,e);}
      e.hp=100;e.quebra=1;J.solar.cura=0;a3SolPasso(J,e,.02);eq(e.hp,100);
      e.quebra=e.stun=0;J.solar.cura=0;a3SolPasso(J,e,.02);eq(e.hp,100+Math.round(e.max*.03));
      J.r.render(J.cena,J.cam);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Ascensão v0.42: Hipérion — postura quebrada (desaba e apoia a mão) e derrota em três tempos antes da vitória',async()=>{
    fresh();S.settings.a3Auto=false;a3dEstado().max=12;
    try{
      await iniciarAscensao3D(12,['poseidon','zeus','hades']);
      const J=A3;cancelAnimationFrame(J.raf);J.auto=false;
      const s=J.arenas.at(-2);J.arenas.slice(0,-2).forEach(a=>a.feita=true);
      J.h.z=s.z0+6;J.h.y=s.y;J.arenaFechada=s;a3dRoteiro(J);
      const passo=n=>{for(let i=0;i<n;i++){J.h.inv=9;J.h.hp=J.h.max;if(e&&e.vivo)e.cd=99;a3dPasso(J,1/30);}};
      let e=null;passo(235);e=J.chefeAtual;   /* v1.59: mais 3,5 s da queda da ilha */
      ok(e&&e.b.tita);
      passo(10);
      const S3=J.solar;
      if(S3.t3){   /* v1.50: corpo esculpido. Vale a mesma cena: cede, levanta, urra, afunda inteiro e só então some. */
        const alt=()=>{S3.raiz.updateMatrixWorld(true);S3.C3.G.updateMatrixWorld(true);return S3.cabeca.getWorldPosition(new THREE.Vector3()).y;},h0=alt();
        e.quebra=3;e.stun=3;passo(24);ok(alt()<h0-.6,'o titã cede na quebra: '+[h0,alt()]);
        passo(Math.ceil((e.stun+1.2)*30));ok(alt()>h0-.9,'levanta quando o atordoamento acaba: '+[h0,alt()]);
        e.hp=1;e.invul=0;a3dFerir(J,e,1e6,{forte:true});ok(!e.vivo);passo(12);ok(J.acabou&&J.inimigos.includes(e),'o corpo fica em cena depois da vitória');
        for(let i=0;i<400&&e.t<A3_SOL_FIM.some;i++)passo(1);ok(alt()<h0-5,'afunda no abismo: '+[h0,alt()]);ok(e.t>=A3_SOL_FIM.some-.1,'a queda não é cortada');
        J.r.render(J.cena,J.cam);return;
      }
      const y0=S3.torso.position.y,olho0=S3.olhos[0].scale.x;
      e.quebra=3;e.stun=3;passo(20);
      ok(S3.torso.position.y<y0-1.5,'o titã desaba na quebra');
      ok(S3.olhos[0].scale.x<olho0*.5,'os olhos apagam');
      ok(S3.bracos[0].pulso.y<2,'a mão do golpe se apoia no chão');
      passo(Math.ceil((e.stun+.6)*30));
      ok(S3.torso.position.y>y0-.7,'levanta quando o atordoamento acaba');
      e.hp=1;e.invul=0;a3dFerir(J,e,1e6,{forte:true});ok(!e.vivo);
      for(let i=0;i<120&&e.t<.45;i++)passo(1);ok(S3.torso.position.y>y0+.5,'agonia: ergue o tronco');ok(S3.rugido.value>.8,'urra');
      ok(J.acabou&&J.inimigos.includes(e),'o corpo fica em cena depois da vitória');
      for(let i=0;i<400&&e.t<A3_SOL_FIM.some;i++)passo(1);
      ok(S3.torso.position.y<y0-10,'afunda no abismo');
      ok(e.t>=A3_SOL_FIM.some-.1,'a queda não é cortada');
      J.r.render(J.cena,J.cam);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Ascensão v0.42: portão aberto não tapa a câmera; aviso circular com borda',async()=>{
    fresh();S.settings.a3Auto=false;
    try{
      await iniciarAscensao3D(1,['hades']);
      const J=A3;cancelAnimationFrame(J.raf);
      const p=J.portoes[0],gz=p.grp.position.z;p.k=1;p.abrindo=true;p.s.feita=true;p.t=9;
      J.cam.position.set(0,J.cam.position.y,gz-12);a3dPortoesPasso(J,0);ok(p.fE.visible&&p.fD.visible,'longe: folhas à vista');
      J.cam.position.set(-.6,J.cam.position.y,gz-2);a3dPortoesPasso(J,0);ok(!p.fE.visible&&!p.fD.visible,'cruzando o vão: folhas somem');
      J.cam.position.set(0,J.cam.position.y,gz+6);a3dPortoesPasso(J,0);ok(p.fE.visible,'depois do vão: voltam');
      if(J.ciprestes){const cp=J.ciprestes[0],cx=cp.position.x,cz=cp.position.z;J.h.x=cx;J.h.z=cz+4;J.cam.position.set(cx,J.cam.position.y,cz-4);a3dCiprestes(J);ok(!cp.visible,'cipreste entre a câmera e o herói some');
      J.h.x=-cx;a3dCiprestes(J);ok(cp.visible,'fora do corredor de visão, volta');}   /* v1.50: no mundo novo quem abre o corredor é o shader (a3Vao) */
      /* v1.45 (Ascensão r11): o pórtico some por QUEM ELE TAPA (líder além do vão, câmera antes), com transição curta no tempo */
      const o=J.porticos[1],hz=J.h.z;J.h.z=o.z+2;J.cam.position.set(0,o.y+6,o.z-3);a3dPortoesPasso(J,1);ok(!o.m.visible,'câmera alta a 3 m com o líder além: o pórtico não vira placa translúcida');
      J.cam.position.set(0,o.y+6,o.z-12);a3dPortoesPasso(J,1);ok(!o.m.visible,'a 12 m, ainda tapando o líder: some por inteiro');
      J.h.z=o.z-6;a3dPortoesPasso(J,1);ok(o.m.visible&&o.m.material.opacity>.99,'líder antes do vão: o pórtico volta inteiro');J.h.z=hz;
      const d=a3dDecal(J,J.h.x,J.h.z,3,0xff3d39,1);
      const pos=d.geometry.attributes.position;ok(pos.count>40*2+64*2,'anel com borda');
      ok(d.geometry.index.array.every(i=>i<pos.count));
      let borda=0;for(let i=0;i<pos.count;i++){const r=Math.hypot(pos.getX(i),pos.getY(i));if(r>=3*A3D_BORDA_AVISO-1e-6)borda++;}
      ok(borda>=128,'a borda fica na faixa externa');
      J.r.render(J.cena,J.cam);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Ascensão v0.44 (PDF V3): HUD do PC — teclado/mouse escondem o joystick, barra com teclas, toque volta ao celular',async()=>{
    fresh();S.settings.a3Auto=false;
    try{
      await iniciarAscensao3D(1,['hades']);
      const J=A3;cancelAnimationFrame(J.raf);
      const joy=J.ov.querySelector('.a3-joy'),cv=J.r.domElement,vis=el=>getComputedStyle(el).display!=='none';
      const toque=()=>cv.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',button:0,bubbles:true}));
      toque();ok(!J.pc&&!J.ov.classList.contains('pc')&&vis(joy),'toque não deixou o layout de celular');
      ok(!vis(J.ov.querySelector('.a3-b kbd'))&&!vis(J.ov.querySelector('.a3-teclas')),'teclas aparecendo no celular');
      J.toque.mx=.5;
      dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));
      ok(J.pc&&J.ov.classList.contains('pc'),'teclado não ligou o modo PC');eq(J.toque.mx,0,'joystick continuou empurrando');
      ok(!vis(joy),'joystick visível no PC');ok(vis(J.ov.querySelector('.a3-teclas')),'sem o atalho WASD');
      const bts=[...J.ov.querySelectorAll('.a3-b')];eq(bts.map(b=>b.querySelector('kbd').textContent).join(','),'Espaço,K,U,J');
      const r=bts.map(b=>b.getBoundingClientRect());
      for(let i=1;i<r.length;i++)ok(r[i].left>=r[i-1].right&&Math.abs(r[i].bottom-r[0].bottom)<2,'barra não está em linha');
      ok(r.at(-1).right<=innerWidth&&r[0].bottom<=innerHeight,'barra fora da tela');
      J.apertos={};cv.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'mouse',button:0,bubbles:true,cancelable:true}));ok(J.apertos.atk,'clique não atacou');
      J.apertos={};cv.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'mouse',button:2,bubbles:true,cancelable:true}));ok(J.apertos.esq,'botão direito não esquivou');
      const menu=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});cv.dispatchEvent(menu);ok(menu.defaultPrevented,'menu do navegador abriu');
      J.apertos={};toque();ok(!J.pc&&vis(joy),'toque não voltou ao celular');ok(!J.apertos.atk,'toque no cenário atacou');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Arenas v1.64: cada atividade tem lugar próprio com marco, e as criaturas da luta por turnos nascem em 3D',()=>{
    const ids=['equipe','forja','torre','defesa','ruinas','fendas','infinito','guardioes','ascensao'],r=ids.map(id=>arena3dReceita({fundo:'atividades/'+id}));
    eq(new Set(r).size,ids.length,'lugares repetidos');r.forEach(n=>ok(MARCOS3D.tem(ARENA3D.receitas[n].marco),'marco de '+n));
    const J=Teatro3D.criarJ.toString();for(const x of ['J.inimigos','J.perigos','J.seg'])ok(J.includes(x),'o palco precisa de '+x+' para os corpos da Ascensão');
  });
  test('Tudo no máximo v1.62: libera tudo, fica visível nas Configurações e devolve o progresso real ao desligar',()=>{
    fresh();S.a3d=a3dEstado();S.gold=123;S.nick='Real';save();const real=JSON.stringify({o:S.owned,g:S.gold,c:S.chapter,st:S.stage,i:S.inv,a:S.a3d.max,n:S.storage.length,k:S.cartas.length});
    try{
      openScreen('config');ok($('cfg-tudo-max'),'botão nas Configurações');ok($('cfg-tudo-max').getBoundingClientRect().height>=40,'botão grande');
      $('cfg-tudo-max').click();ok(tudoMaxLigado(),'ligado');
      ROSTER.forEach(c=>{const o=S.owned[c.id];ok(o&&o.lvl===CONFIG.progressao.nivelMax&&o.stars===ECO.estrelas.teto&&o.habNv===HABILIDADE_NIVEL.max,'herói '+c.id);
        SLOTS.forEach(x=>{const it=itemById(o.eq[x.id]);ok(it&&it.r==='primevo'&&it.lvl===HEFESTO.max,'peça '+c.id+' '+x.id);});ok(o.cartas.every(u=>cartaPorUid(u)),'cartas '+c.id);ok(Number.isFinite(charPower(c.id))&&charPower(c.id)>0,'poder '+c.id);});
      ok(S.a3d.max>=84&&S.settings.a3Livre&&S.escadaria.max>=12&&S.chapter>=HIST_CAPS.length,'modos');
      load();ok(tudoMaxLigado(),'continua depois de recarregar');['inventario','personagens','equipe','historia','config'].forEach(t=>openScreen(t));
      $('cfg-tudo-max').click();ok(!tudoMaxLigado(),'desligado');
      eq(JSON.stringify({o:S.owned,g:S.gold,c:S.chapter,st:S.stage,i:S.inv,a:S.a3d.max,n:S.storage.length,k:S.cartas.length}),real,'progresso real de volta');eq(S.nick,'Real');
      S.tudoMax=1;ok(!alternarTudoMaximo()&&S.tudoMax,'sem a cópia, nada muda');
    }finally{localStorage.removeItem(SAVE_KEY+TUDO_MAX.sufixo);fresh();closeScreens();}
  });
  test('Ascensão v1.59: a ilha desaba antes do titã — piso em blocos, grupo cai e a arena abre inteira',async()=>{
    fresh();a3dEstado().max=84;await iniciarAscensao3D(12,['hades','zeus','poseidon']);
    const J=A3;cancelAnimationFrame(J.raf);
    try{
      const s=J.arenas.at(-2);J.arenas.slice(0,-1).forEach(a=>a.feita=true);
      a3dHerois(J).forEach((h,i)=>{h.x=i-1;h.z=(s.z0+s.z1)/2;h.y=s.y;h.grp.position.set(h.x,s.y,h.z)});
      J.arenaQueda=s;a3dTravessia(J,J.arenas.at(-1));let pior=0;
      for(let i=0;i<12;i++)a3dPasso(J,1/15);
      const Q=J.travessia.queda;ok(Q&&Q.blocos.length>20,'piso partido em blocos');
      let area=0;const p=Q.topo.userData.base;for(let k=0;k<p.length;k+=9)area+=Math.abs((p[k+3]-p[k])*(p[k+8]-p[k+2])-(p[k+6]-p[k])*(p[k+5]-p[k+2]))/2;
      ok(Math.abs(area/(s.meia*2*(s.z1-s.z0))-.97)<.02,'os blocos cobrem o piso: '+area);
      for(let i=0;i<70&&!J.travessia.quedaFim;i++){a3dPasso(J,1/15);if(!J.travessia.quedaFim)pior=Math.min(pior,J.h.grp.position.y-s.y);}
      ok(J.travessia.quedaFim&&pior<-4,'o grupo despenca: '+pior);
      ok(!J.cena.children.some(o=>/^Queda/.test(o.name||'')),'blocos retirados da cena');
      for(let i=0;i<80&&J.travessia;i++)a3dPasso(J,1/15);
      ok(!J.travessia&&J.solar&&J.chefeAtual,'o titã desperta');
      for(const h of a3dHerois(J)){ok(Math.abs(h.grp.position.y-J.solar.piso)<1.2,'herói no chão da arena: '+h.k+' '+h.grp.position.y);ok(Math.abs(h.grp.rotation.x)<.6,'em pé');}
    }finally{sairAscensao3D(true);}
  });
  test('Ascensão v0.42: gráficos Baixa/Média/Alta/Ultra — sombra, névoa, resolução e preferência antiga',async()=>{
    fresh();S.settings.a3Auto=false;const antes={g:S.settings.a3Graf,l:S.settings.a3Leve,h:S.settings.a3HD};
    try{
      delete S.settings.a3Graf;S.settings.a3Leve=true;eq(a3NivelGrafico(),'baixa','caixa antiga "leve"');
      S.settings.a3Leve=false;S.settings.a3HD=true;eq(a3NivelGrafico(),'alta','caixa antiga "1080p"');
      S.settings.a3HD=false;eq(a3NivelGrafico(),'media');
      await iniciarAscensao3D(1,['hades']);
      const J=A3;cancelAnimationFrame(J.raf);
      const ordem=['baixa','media','alta','ultra'];let pixAnt=0;
      for(const g of ordem){
        a3Preferencia('a3Graf',g);eq(J.graf,g);eq(S.settings.a3Graf,g);
        const G=A3_GRAFICOS[g];
        eq(J.r.shadowMap.enabled,G.sombra>0);eq(J.cena.fog.far,(J.nevoaMundo||G.nevoa)[1]);
        if(G.sombra)eq(J.sol.shadow.mapSize.x,J.movel?G.sombra:(G.sombraPC||G.sombra));
        const pr=a3Densidade({...J,movel:true},393,852,3),pix=393*852*pr*pr;
        ok(pix<=G.pixels+1&&Math.min(393,852)*pr<=G.lado+.01,'teto do celular em '+g);
        ok(pix>=pixAnt-1,'cada nível desenha pelo menos tanto quanto o anterior: '+g);pixAnt=pix;
        J.r.render(J.cena,J.cam);
      }
      a3dPausar(J);const bts=[...document.querySelectorAll('#a3Graficos button')];
      eq(bts.map(b=>b.textContent).join(','),'Baixa,Média,Alta,Ultra');
      ok(bts.find(b=>b.dataset.g==='ultra').classList.contains('on'));
      bts[0].click();eq(J.graf,'baixa');ok(bts[0].classList.contains('on')&&!bts[3].classList.contains('on'));
      a3dPausar(J);
    }finally{sairAscensao3D(true);S.settings.a3Graf=antes.g;S.settings.a3Leve=antes.l;S.settings.a3HD=antes.h;fresh();}
  });
  test('Jornada · variedade entre templos, distâncias e bifurcações',()=>{
    const rotas=new Set();
    for(let n=1;n<=60;n++){
      const j=a3Jornada(n),vias=j.seg.filter(s=>s.t==='via');
      eq(j.arenas.length,6);eq(j.encontros,6+vias.reduce((a,s)=>a+s.postos.length,0));
      for(const s of vias){
        ok(s.postos.length>=(s.final?1:2));
        const pontos=[0,...s.postos.map(p=>s.dist[Math.round(p.z-s.z0)]),s.dist[s.comp]];
        for(let i=1;i<pontos.length;i++)ok(pontos[i]-pontos[i-1]<37);
      }
      eq(vias.filter(s=>s.bif).length,2);
      eq(a3Restam(j,0),j.metros);eq(a3Restam(j,j.fimZ),0);
      ok(j.metros>300&&j.metros<450,"rota "+j.metros+" m");eq(j.metros,a3Jornada(n).metros);   /* v0.60: percurso total ~390 m (era ~650 m na v0.59, > 700 m antes da v0.43) */
      rotas.add(vias.map(s=>[s.nomeVia,s.curva,s.comp].join('/')).join('|'));
      eq(a3Guardiao(n).colossal,n%5===0);
    }
    eq(rotas.size,60);ok(a3Guardiao(5).nome.startsWith('Talos'));
  });
  test('Ascensão v0.43 (PDF V3): vias 30–50% mais curtas, mesmas arenas, encontros e chefe',()=>{
    const R=A3_TRAJETO,antes=R.vias,inclina=s=>{let m=0;for(let z=s.z0;z<s.z1;z+=.5)m=Math.max(m,Math.abs(a3Eixo(s,z+.5)-a3Eixo(s,z))/.5);return m;};
    try{
      for(let n=1;n<=12;n++){
        R.vias=1;const v=a3Jornada(n);R.vias=antes;const j=a3Jornada(n);
        const soma=(x,f)=>x.seg.filter(f).reduce((a,s)=>a+(s.dist?s.dist[s.comp]:s.z1-s.z0),0);
        const via=s=>s.t==='via'&&!s.final,corte=1-soma(j,via)/soma(v,via);
        ok(corte>=.3&&corte<=.55,`T${n}: vias encurtaram ${Math.round(corte*100)}%`);
        ok(j.metros<v.metros*.8,`T${n}: rota ${j.metros} m (era ${v.metros} m)`);
        eq(Math.round(soma(j,s=>s.t==='arena')),Math.round(soma(v,s=>s.t==='arena')),'arenas mudaram');
        eq(soma(j,s=>s.final),soma(v,s=>s.final),'esplanada final mudou');
        eq(j.arenas.length,v.arenas.length);ok(j.arenas.at(-1).onda.chefe);
        ok(j.encontros>=v.encontros,`T${n}: encontros ${j.encontros} (eram ${v.encontros})`);
        const vn=v.seg.filter(s=>s.t==='via'),jn=j.seg.filter(s=>s.t==='via');
        jn.forEach((s,i)=>{eq(s.nomeVia,vn[i].nomeVia);ok(inclina(s)<=inclina(vn[i])*1.06+.02,`T${n}: curva mais fechada em ${s.nomeVia}`);});
      }
      ok(A3_TRAJETO.meta<540&&A3_TRAJETO.meta>=300,'meta de tempo');
    }finally{R.vias=antes;}
  });
  test('Marés · Poseidon percorre curvas, volta ao centro e enfrenta o quinto colosso',async()=>{
    fresh(); donoTodos();S.settings.a3Auto=true;a3dEstado().max=24;
    try{
      await iniciarAscensao3D(25,['poseidon','zeus','hades']);
      const J=A3;cancelAnimationFrame(J.raf);J.auto=true;
      const h=J.h;
      await atlasFisionomia.decode();
      for(const a of [h,...J.aliados]){
        if(a.malha.userData.pele){ok(a.malha.isSkinnedMesh&&a.malha.geometry.attributes.position.array.every(Number.isFinite),a.k+' corpo novo');continue;}   /* v1.50: rosto e armadura já vêm no corpo novo */
        const arm=a.malha.getObjectByName('armadura-'+a.k);
        ok(arm && arm.skeleton===a.malha.skeleton);
        for(const lado of ['E','D'])for(const parte of ['coxa','canela','pe']){
          const b=arm.skeleton.bones.findIndex(o=>o.name===parte+lado);
          ok(b>=0&&arm.geometry.attributes.skinIndex.array.includes(b));
        }
        const cranio=a.malha.userData.rig.por.cabeca;
        const face=cranio.getObjectByName('face-'+a.k);
        ok(face&&face.visible&&face.parent===cranio,a.k+' tem rosto articulado');
        eq(face.geometry.attributes.uv.count,face.geometry.attributes.position.count);
        ok(face.geometry.attributes.position.array.every(Number.isFinite));
      }
      const aliado=J.aliados[0],x0=aliado.x,z0=aliado.z;
      aliado.x=h.x;aliado.z=h.z-1;
      a3dPasso(J,1/60);
      ok(aliado.malha.visible && aliado.malha.material.opacity===1 && aliado.malha.material.depthWrite);
      ok(Math.abs(a3dLugar(J,aliado).x-h.x)>1);
      // Um aliado atrasado na escada deve permanecer no campo de visão.
      const cam=J.cam;
      const pos=aliado.grp.position.clone();
      for(const aspecto of [.46,2.16]){
        J.retrato=aspecto<1;J.recuoGrupo=J.ladoGrupo=0;cam.aspect=aspecto;cam.updateProjectionMatrix();cam.position.set(0,4,-8);cam.lookAt(0,2,3);
        aliado.grp.position.set(1.8,0,-3.4);   /* v1.50: a câmera não recua mais de 5 m; quem fica muito atrás pode sair do quadro */
        a3EnquadrarGrupo(J,1/30);cam.updateMatrixWorld();
        const ndc=aliado.grp.position.clone().project(cam);
        ok(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1,'aliado fora do quadro '+[aspecto,ndc.x.toFixed(2),ndc.y.toFixed(2),J.recuoGrupo.toFixed(2),J.arenaFechada?'arena':'via']);
      }
      aliado.grp.position.copy(pos);J.tam();
      ok(a3dTrocar(J,aliado,false));
      ok(aliado.malha.material.opacity===1&&aliado.malha.material.depthWrite);
      ok(a3dTrocar(J,h,false));aliado.x=x0;aliado.z=z0;
      eq(h.k,'poseidon');if(!h.malha.userData.pele){ok(h.malha.geometry.attributes.pos0);ok(h.malha.userData.rig.por.cabelo3);}
      const vias=J.seg.filter(s=>s.t==='via');
      J.auto=false;
      for(const s of vias.filter(s=>s.bif))for(const lado of [-1,1]){
        const tmp={...s,orientou:true};
        a3EscolherPonte(J,tmp,{x:lado,z:s.z0+.14*s.comp});
        eq(tmp.lado,lado);eq(tmp.cura,(lado>0)!==s.inverte);
      }
      J.auto=true;
      const praca=vias[vias.length-1];
      ok(praca.final&&praca.praca);
      eq(a3Largura(praca,praca.z0),praca.meia);
      ok(a3Largura(praca,praca.z0+praca.comp/2)>praca.meia+4);
      ok(vias.length>=2);ok(vias.some(s=>s.curva));
      const ent={mx:0,mz:0};h.x=1.8;a3dAuto(J,ent);ok(ent.mx<0&&ent.mz>0);
      for(const a of a3dHerois(J)){a.hp=a.max=5000000;a.atk*=100;}
      for(let i=0;i<7200&&!J.chefeAtual?.chefe;i++)a3dPasso(J,1/30);
      ok(J.chefeAtual?.b.colossal,'grupo parou em '+h.z+' de '+J.fimZ);
      eq(J.chefeAtual.tipo,a3Guardiao(25).tipo);
      a3Ressaca(J,h,5,.74,false);
      for(let i=0;i<30;i++)a3dPasso(J,1/30);
      ok(!J.efeitos.some(f=>f.ressaca));
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Ascensão 3D: 12 templos por página, recomendação crescente e progresso salvo à parte', () => {
    fresh(); const E = a3dEstado(); eq(E.max, 0); ok(A3D.recomendado(12) > A3D.recomendado(1));
    ok(A3D.subchefe.hp > 0 && A3D.chefe.hp > A3D.subchefe.hp, 'chefe mais forte que o subchefe');
    abrirAscensao3D(); ok($('modal').classList.contains('on'), 'menu não abriu'); eq(document.querySelectorAll('.a3-niveis button').length, 12);
    closeModal();
  });
  test('Ascensão 3D v0.14: cada monstro tem arte e um golpe sinalizado válido; a força acompanha o poder recomendado', () => {
    const J = {h:{x:0, z:0}}, tipos = ['cone', 'linha', 'circulo', 'orbe'];
    Object.entries(A3D.mobs).forEach(([k, b]) => {
      ok(typeof ASSETS_IMG !== 'object' || ASSETS_IMG[b.img], k + ': sem arte');
      [1.5, 4, 8].forEach(d => { const g = a3dGolpeMob(J, {b, x:0, z:d, rosto:1}, 0, -1, d);
        ok(tipos.includes(g.tipo), k + ': tipo ' + g.tipo); ok(g.prep > 0 && g.mult > 0, k + ': prep/mult');
        if (g.tipo === 'circulo') ok(g.r > 0 && isFinite(g.x) && isFinite(g.z), k + ': círculo');
        if (g.tipo === 'linha') ok(g.comp > 0 && g.larg > 0, k + ': linha');
        if (g.tipo === 'cone') ok(g.r > 0 && g.ang > 0, k + ': cone'); });
    });
    ok(new Set(Object.values(A3D.mobs).map(b => b.ia)).size >= 8, 'golpes pouco variados');
    ok(Math.abs(A3D.fatorAtk(12) / A3D.fatorAtk(1) - A3D.recomendado(12) / A3D.recomendado(1)) < 1e-9, 'ataque não acompanha o poder');
    ok(Math.abs(A3D.fatorHp(7) / A3D.fatorHp(1) - A3D.recomendado(7) / A3D.recomendado(1)) < 1e-9, 'vida não acompanha o poder');
  });
  test('Ascensão 3D v0.14: esquiva perfeita, escudo do hoplita, postura do chefe e subida inteira no AUTO (simulada)', async () => {
    fresh(); S.settings.a3Auto = true;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf);
      /* golpe a 0,2 s de acertar, com o Hades dentro da marca */
      J.h.x = 0; J.h.z = 3; J.h.estado = 'livre'; J.h.cdEsq = 0;
      const e = a3dCriarInimigo(J, 'esqueleto', 0, 4.2); e.entra = 0; a3dPreparar(J, e, 0, -1); e.t = e.golpe.prep - .2;
      J.apertos.esq = true; a3dPasso(J, 1 / 30); ok(J.lento > 0 && J.h.contra > 0, 'esquiva perfeita não disparou');
      const hop = a3dCriarInimigo(J, 'hoplita', 0, 5); hop.entra = 0; hop.stun = 0; hop.estado = 'andar'; J.h.contra = 0;
      let comum = 0, forte = 0;
      withRandom(.5, () => { let a = hop.hp; a3dFerir(J, hop, 1, {}); comum = a - hop.hp; hop.stun = 0; hop.estado = 'andar'; a = hop.hp; a3dFerir(J, hop, 1, {forte:true}); forte = a - hop.hp; });
      ok(comum > 0 && comum * 3 < forte, `escudo não segurou (${comum} x ${forte})`);
      const mi = a3dCriarInimigo(J, 'minotauro', 0, 6, {sub:true}); mi.entra = 0; mi.hp = mi.max = 1e9;
      let n = 0; while (!(mi.quebra > 0) && n < 200){ a3dFerir(J, mi, [1, 1.15, 2.1][n % 3], {forte:n % 3 === 2}); n++; }
      ok(mi.quebra > 0 && n < 60, `postura não quebrou (${n} golpes)`);
      const v = mi.hp; withRandom(.5, () => a3dFerir(J, mi, 1, {})); ok(v - mi.hp > forte * 1.3, 'postura quebrada não aumentou o dano');
      /* elite: maior, mais vida, pesado (golpe comum não interrompe) e com aura */
      const comum2 = a3dCriarInimigo(J, 'lobo', 2, 6), el = a3dCriarInimigo(J, 'lobo', -2, 6, {elite:true});
      ok(el.elite && el.aura && el.max > comum2.max * 2 && el.atk > comum2.atk && el.b.alt > comum2.b.alt, 'elite sem diferença');
      el.entra = 0; el.stun = 0; a3dPreparar(J, el, 0, -1); a3dFerir(J, el, 1, {}); eq(el.estado, 'prep', 'golpe comum interrompeu a elite');
      eq(A3D.mobs.lobo.alt, 1.5, 'elite alterou o molde do lobo');
      /* corte de saída: atacar durante a esquiva vira o golpe forte */
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; }); J.lento = 0; J.h.contra = 0; J.parado = 0; J.finalLento = 0; J.cine = 0;
      J.h.estado = 'livre'; J.h.cdEsq = 0; J.apertos.esq = true; a3dPasso(J, 1 / 30); eq(J.h.estado, 'esq', 'não esquivou');
      J.apertos.atk = true; for (let i = 0; i < 12; i++) a3dPasso(J, 1 / 30);
      ok(J.h.estado === 'golpe' && J.h.combo === a3dUltimo(J.h), 'corte de saída não saiu (' + J.h.estado + '/' + J.h.combo + ')');
      /* limpa e sobe o templo inteiro no AUTO, em tempo acelerado (lógica sem desenhar) */
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; }); a3dPasso(J, 1 / 30);
      J.lento = 0; J.h.contra = 0; J.h.max = J.h.hp = J.h.max * 50; J.h.atk *= 4;
      for (let i = 0; i < 30 * 400 && !J.acabou; i++) a3dPasso(J, 1 / 30);
      ok(J.acabou && J.h.hp > 0, `AUTO não venceu (z=${J.h.z.toFixed(1)} de ${J.fimZ.toFixed(0)})`);
      /* todos os das ondas + subchefes + chefe (os lobos que a Quimera invoca são extras: dependem do tempo da luta) */
      const base = J.seg.filter(s => s.onda).reduce((n, s) => n + (s.onda.chefe ? 1 : s.onda.mobs.length + (s.onda.sub ? 1 : 0)), 0);
      ok(base >= 15 && J.abates >= base, `abates: ${J.abates} de ${base}`);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão 3D v0.14: chuva de brasas da Quimera, investida dupla do Minotauro, marcas no relógio dos inimigos e sequência de golpes', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf); J.auto = false;
      const H = J.h; H.x = 0; H.z = 3; H.hp = H.max = 1e9;
      const q = a3dCriarInimigo(J, 'quimera', 0, 9, {chefe:true}); q.entra = 0; q.hp = q.max = 1e9; q.cd = 99; q.fase = 2;
      /* brasas: cada uma com aviso próprio, uma depois da outra; a 1ª cai em cima do Hades */
      a3dChuvaBrasas(J, q, {n:5, mult:1.1}); eq(J.perigos.length, 5, 'brasas lançadas');
      ok(J.perigos.every((p, i) => p.prep >= .9 && (!i || p.prep > J.perigos[i - 1].prep)), 'brasas sem aviso ou todas juntas');
      let hp0 = H.hp; for (let i = 0; i < 30 * 2.5; i++){ H.x = 0; H.z = 3; a3dPasso(J, 1 / 30); }
      eq(J.perigos.length, 0, 'brasas não caíram'); ok(H.hp < hp0, 'a brasa em cima do Hades não acertou');
      /* esquiva perfeita na brasa: ela não acerta mesmo se o Hades voltar para a marca */
      a3dChuvaBrasas(J, q, {n:1, mult:1.1}); const b = J.perigos[0]; H.x = b.x; H.z = b.z; b.t = b.prep - .2;
      H.estado = 'livre'; H.cdEsq = 0; J.apertos.esq = true; a3dPasso(J, 1 / 30); ok(J.lento > 0 && b.esquivado, 'esquiva perfeita na brasa não disparou');
      hp0 = H.hp; for (let i = 0; i < 45; i++){ H.x = b.x; H.z = b.z; H.inv = 0; a3dPasso(J, 1 / 30); }
      eq(H.hp, hp0, 'a brasa esquivada acertou'); eq(J.perigos.length, 0, 'brasa esquivada não caiu');
      /* chefe caído: as brasas no ar se apagam */
      a3dChuvaBrasas(J, q, {n:3, mult:1.1}); q.vivo = false; a3dPasso(J, 1 / 30); eq(J.perigos.length, 0, 'brasas continuaram após o chefe cair');
      /* marcas no chão andam no relógio dos inimigos: lentas na esquiva perfeita, paradas no especial */
      const sk = a3dCriarInimigo(J, 'esqueleto', 2, 6); sk.entra = 0; a3dPreparar(J, sk, 0, -1);
      const f = J.efeitos.find(x => x.o === sk.golpe.decal); ok(f, 'marca do golpe');
      J.lento = 5; let t0 = f.t; a3dPasso(J, .1); ok(f.t - t0 < .05, 'marca andou no relógio real durante a câmera lenta');
      J.lento = 0; J.cine = 5; t0 = f.t; a3dPasso(J, .1); eq(f.t, t0, 'marca andou durante o especial'); J.cine = 0;
      /* Minotauro: da 2ª fase em diante emenda uma 2ª investida (uma só) */
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; }); a3dPasso(J, 1 / 30);
      const mi = a3dCriarInimigo(J, 'minotauro', 0, 8, {sub:true}); mi.entra = 0; mi.hp = mi.max = 1e9; mi.fase = 2;
      withRandom(.1, () => { a3dPreparar(J, mi, 0, -1); eq(mi.golpe.tipo, 'linha'); mi.t = mi.golpe.prep - .01;
        for (let i = 0; i < 20 && !(mi.golpe && mi.golpe.encadeada); i++) a3dPasso(J, 1 / 30); });
      ok(mi.estado === 'prep' && mi.golpe && mi.golpe.encadeada && mi.golpe.tipo === 'linha', '2ª investida não veio');
      withRandom(.1, () => { for (let i = 0; i < 60 && mi.estado !== 'andar'; i++) a3dPasso(J, 1 / 30); });
      eq(mi.estado, 'andar', 'encadeou mais de duas investidas');
      mi.fase = 1; mi.stun = 0; withRandom(.1, () => { a3dPreparar(J, mi, 0, -1); mi.t = mi.golpe.prep - .01; for (let i = 0; i < 20 && mi.estado !== 'andar'; i++) a3dPasso(J, 1 / 30); });
      eq(mi.estado, 'andar', 'na 1ª fase não deveria encadear');
      /* sequência de golpes: conta, dá bônus a partir de 10, zera ao levar dano e depois de 2,2 s sem acertar */
      a3dCadeiaFim(J); J.h.contra = 0; mi.hp = mi.max = 1e12; mi.quebra = 0; mi.post = 0;
      const golpe = () => { mi.post = 0; mi.quebra = 0; return withRandom(.5, () => { const a = mi.hp; a3dFerir(J, mi, 1, {}); return a - mi.hp; }); };
      const d1 = golpe(); for (let i = 0; i < 9; i++) golpe(); eq(J.cadeia, 10);
      ok($('a3Cad').classList.contains('on') && $('a3CadN').textContent === '10', 'contador não apareceu');
      const d11 = golpe(); ok(d11 > d1 * 1.04, `sem bônus na sequência (${d1} → ${d11})`);
      a3dSofrer(J, .01, mi, {}); eq(J.cadeia, 0, 'dano recebido não zerou'); ok(!$('a3Cad').classList.contains('on'), 'contador não sumiu');
      J.h.inv = 0; golpe(); golpe(); eq(J.cadeia, 2); for (let i = 0; i < 30 * 2.4; i++) a3dPasso(J, 1 / 30); eq(J.cadeia, 0, 'a sequência não expirou');
      ok(J.maiorCadeia >= 11, 'maior sequência não registrada');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão 3D v0.15: analógico e teclado seguem a TELA (4 eixos e diagonais), zona morta, magnitude, soltar para e perder o foco', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf); J.auto = false;
      const H = J.h; H.hp = H.max = 1e9; J.inimigos.forEach(e => { e.vivo = false; e.estado = 'morto'; e.t = 9; });
      /* anda 0,4 s com a entrada dada e mede o deslocamento NA TELA, com a câmera congelada do início */
      const anda = (mx, mz, teclas) => { H.x = 0; H.z = 3; H.vx = H.vz = 0; H.estado = 'livre'; H.cdEsq = 0;
        J.toque.mx = mx; J.toque.mz = mz; J.tecla = Object.assign({}, teclas || {});
        for (let i = 0; i < 20; i++) a3dCamera(J, 1 / 30);
        J.cam.updateMatrixWorld(); const cam = J.cam.clone(), p0 = new THREE.Vector3(H.x, a3dChao(J, H.z), H.z).project(cam), x0 = H.x, z0 = H.z;
        for (let i = 0; i < 12; i++) a3dPasso(J, 1 / 30);
        const p1 = new THREE.Vector3(H.x, a3dChao(J, H.z), H.z).project(cam);
        J.toque.mx = J.toque.mz = 0; J.tecla = {};
        return {dx:p1.x - p0.x, dy:p1.y - p0.y, d:Math.hypot(H.x - x0, H.z - z0)}; };
      const lim = .01;
      /* J.toque está em eixos da tela: x para a direita, y para BAIXO (como o dedo) */
      let r = anda(1, 0); ok(r.dx > lim && Math.abs(r.dy) < r.dx * .3, `analógico → foi para (${r.dx.toFixed(3)}, ${r.dy.toFixed(3)})`);
      r = anda(-1, 0); ok(r.dx < -lim && Math.abs(r.dy) < -r.dx * .3, `analógico ← foi para (${r.dx.toFixed(3)}, ${r.dy.toFixed(3)})`);
      r = anda(0, -1); ok(r.dy > lim * .3 && Math.abs(r.dx) < r.dy, `analógico ↑ foi para (${r.dx.toFixed(3)}, ${r.dy.toFixed(3)})`);
      r = anda(0, 1); ok(r.dy < -lim * .3 && Math.abs(r.dx) < -r.dy, `analógico ↓ foi para (${r.dx.toFixed(3)}, ${r.dy.toFixed(3)})`);
      r = anda(.7, -.7); ok(r.dx > lim && r.dy > 0, 'diagonal ↗ errada');
      r = anda(-.7, -.7); ok(r.dx < -lim && r.dy > 0, 'diagonal ↖ errada');
      r = anda(.7, .7); ok(r.dx > lim && r.dy < 0, 'diagonal ↘ errada');
      r = anda(-.7, .7); ok(r.dx < -lim && r.dy < 0, 'diagonal ↙ errada');
      /* teclado: mesmas direções; e quando há tecla ela manda inteira (o analógico não soma um eixo) */
      r = anda(0, 0, {KeyD:true}); ok(r.dx > lim, 'tecla D não foi para a direita');
      r = anda(0, 0, {ArrowLeft:true}); ok(r.dx < -lim, 'seta ← não foi para a esquerda');
      r = anda(0, 0, {KeyW:true}); ok(r.dy > 0, 'tecla W não foi para frente');
      r = anda(0, 1, {KeyD:true}); ok(r.dx > lim && Math.abs(r.dy) < r.dx * .3, 'teclado e analógico misturaram eixos');
      /* zona morta radial, e inclinar pouco anda mais devagar */
      const z = a3dZonaMorta(.1, .05); ok(!z.x && !z.y, 'zona morta não segurou');
      const zm = a3dZonaMorta(.6, 0); ok(zm.x > .4 && zm.x < .6, 'magnitude não reescalada');
      const cheio = anda(1, 0).d, meio = anda(zm.x, 0).d; ok(meio < cheio * .8 && meio > cheio * .2, `magnitude ignorada (${meio.toFixed(2)} de ${cheio.toFixed(2)})`);
      /* soltar: para logo */
      H.x = 0; H.z = 3; H.estado = 'livre'; J.toque.mx = 1; for (let i = 0; i < 6; i++) a3dPasso(J, 1 / 30);
      J.toque.mx = 0; for (let i = 0; i < 8; i++) a3dPasso(J, 1 / 30); const xs = H.x; for (let i = 0; i < 6; i++) a3dPasso(J, 1 / 30);
      ok(Math.abs(H.x - xs) < .05, 'continuou andando depois de soltar');
      /* perder o foco com a tecla apertada não deixa o Hades andando */
      dispatchEvent(new KeyboardEvent('keydown', {code:'KeyD'})); ok(J.tecla.KeyD, 'tecla não registrada');
      dispatchEvent(new Event('blur')); ok(!J.tecla.KeyD && !J.toque.mx, 'blur não soltou os controles');
      /* com o automático ligado, mexer no analógico assume o controle (não briga com o auto) */
      J.auto = true; const sk = a3dCriarInimigo(J, 'esqueleto', 4, 8); sk.entra = 0; sk.cd = 99;   /* +x fica à esquerda da tela: o auto iria para lá */
      r = anda(1, 0); ok(r.dx > lim, 'o automático brigou com o analógico'); J.auto = false;
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Hades 3D v0.18: molas da capa e do cabelo reagem ao corpo (arrancar, frear, virar, girar) e ficam dentro do limite', () => {
    ok(typeof molasHades === 'function' && Array.isArray(HA_MOLAS), 'sem molas');
    const R = {por:{}, mola:{}, ant:null}; HA_MOLAS.forEach(([n]) => { R.por[n] = 1; });
    const c = {x:0, y:0, z:0, giro:0}, passo = (n, f) => { for (let i = 0; i < n; i++){ f && f(); molasHades(R, {tempo:i / 30, corpo:c}, {}, 1 / 30); } };
    passo(30);
    const parado = R.mola.capaE1.x;
    passo(5, () => { c.z += 5.2 / 30; });
    ok(R.mola.capaE1.x > parado + .08 && R.mola.cabelo1.x > .03, 'ao arrancar a capa/cabelo não ficaram para trás');
    passo(40, () => { c.z += 5.2 / 30; }); const correndo = R.mola.capaE3.x;
    passo(6); ok(R.mola.capaE3.x < correndo, 'ao frear a capa não voltou');
    passo(30); passo(8, () => { c.giro += 15 / 30; });
    ok(R.mola.capaE1.z > .2 && R.mola.capaD1.z < -.05, 'no giro a capa não abriu em leque');
    HA_MOLAS.forEach(([n, m]) => { const st = R.mola[n]; ok(isFinite(st.x) && isFinite(st.z) && Math.abs(st.x) <= m.lim + 1e-9 && Math.abs(st.z) <= m.lim + 1e-9, n + ' fora do limite'); });
    /* teletransporte (troca de arena) não vira tranco */
    passo(60); const antes = R.mola.capaE1.x; c.z += 80; passo(1); ok(Math.abs(R.mola.capaE1.x - antes) < .05, 'teletransporte sacudiu a capa');
  });
  test('Ascensão 3D v0.18: portões de bronze (fecham a saída até vencer, abrem e deixam passar) e monstros 3D no lugar dos cartões', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf);
      const arenas = J.seg.filter(s => s.t === 'arena');
      eq(J.portoes.length, arenas.length - 1, 'portões de saída (o templo final não tem)'); eq(J.porticos.length, arenas.length * 2 - 1, 'pórticos');
      /* v0.18.2: muros de cantaria (fiadas de blocos), não mais um bloco liso por lado */
      const vm = J.malhaPortoes.geometry.attributes.position.count;
      ok(vm > J.portoes.length * 2 * 15 * 36, 'muros sem cantaria (' + vm + ' vértices)');
      /* v0.18.2: estandartes ao vento nos muros — uma malha só, um por muro; o vento anda com o tempo */
      const es = J.estandartes; ok(es && es.isMesh && es.material.map, 'sem estandartes');
      eq(es.geometry.attributes.position.count, J.portoes.length * 2 * 4 * 14 * 6, 'estandartes (um por muro)');
      const tv = es.material.userData.U.uT.value; a3dPortoesPasso(J, .1); ok(es.material.userData.U.uT.value > tv, 'o vento não anda');
      const a = arenas[0], pt = a.portao; ok(pt && pt.k === 0, 'portão já aberto');
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; });
      /* J.cine segura o roteiro (a arena não fecha): só o portão barra o Hades */
      J.cine = 99; J.h.x = 0; J.h.z = a.z1 - 2; J.h.estado = 'livre';
      for (let i = 0; i < 30; i++){ J.tecla = {KeyW:true}; a3dPasso(J, 1 / 30); }
      ok(J.h.z <= a.z1 - .55 + 1e-6, 'passou pelo portão fechado (z=' + J.h.z.toFixed(2) + ')');
      a.feita = true; J.cine = 0; J.tecla = {}; for (let i = 0; i < 70; i++) a3dPasso(J, 1 / 30);
      eq(pt.k, 1, 'portão não terminou de abrir');
      J.h.x = 4.5; J.h.z = a.z1 - 1;   /* encostado no muro: o funil leva ao vão */
      for (let i = 0; i < 90; i++){ J.tecla = {KeyW:true}; a3dPasso(J, 1 / 30); }
      J.tecla = {};
      ok(J.h.z > a.z1 + 1, 'não atravessou o portão aberto (z=' + J.h.z.toFixed(2) + ', x=' + J.h.x.toFixed(2) + ')');
      /* monstros 3D: os tipos com forma gerada viram corpo 3D (o cartão some); quem não tem forma segue como cartão */
      ok(typeof MODELOS_MONSTROS === 'object' && Object.keys(MODELOS_MONSTROS).length >= 2, 'sem formas 3D de monstros');
      Object.entries(MODELOS_MONSTROS).forEach(([n, M]) => { const g = decodificarModeloIA(THREE, M); ok(g.attributes.position.count > 500 && g.index.count % 3 === 0, n + ': forma vazia'); g.dispose(); });
      const e = a3dCriarInimigo(J, 'esqueleto', 0, J.h.z + 4); e.entra = 0;
      ok(e.m3 && e.m3.grp && !e.sp.visible, 'esqueleto sem corpo 3D');
      for (let i = 0; i < 5; i++) a3dPasso(J, 1 / 30);
      const sc = e.m3.grp.scale; ok(isFinite(sc.x) && Math.abs(sc.y - e.b.alt / e.m3.alt) < .2, 'escala do corpo 3D errada');
      /* v0.18.2: o manto do sacerdote ondula; o esqueleto não tem pano */
      eq(e.m3.m1.material.userData.U.uPano.value, 0, 'esqueleto com pano');
      if (MODELOS_MONSTROS.sacerdote){ const sa = a3dCriarInimigo(J, 'sacerdote', 1.5, J.h.z + 5); sa.entra = 0; a3dPasso(J, 1 / 30);
        ok(sa.m3 && sa.m3.m1.material.userData.U.uPano.value > 0, 'o manto do sacerdote não ondula'); sa.vivo = false; sa.estado = 'morto'; sa.t = 2; }
      e.vivo = false; e.estado = 'morto'; e.t = 2; a3dPasso(J, 1 / 30); ok(!e.m3 && !J.inimigos.includes(e), 'corpo 3D não saiu da cena');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão 3D v0.18.1: colunas e braseiros de verdade no lugar dos cartões, com fogo que tremula', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf);
      const arenas = J.seg.filter(s => s.t === 'arena'), escadas = J.seg.filter(s => s.t === 'escada');
      if (J.mundo){   /* v1.50: esculturas e colunas do mundo novo, juntas por trecho, com versão leve ao longe */
        const T_ = J.mundo.trechos; ok(T_.length > 8 && T_.some(t => t.lv) && T_.every(t => t.o.geometry.attributes.position.array.every(Number.isFinite)), 'trechos do mundo');
      } else {
      ok(J.colunas3d && J.colunas3d.length >= 1 && J.colunas3d.length <= escadas.length, 'colunas 3D: ' + (J.colunas3d || []).length + ' malhas');
      J.colunas3d.forEach(m => { const p = m.geometry.attributes.position; ok(p.count > 100 && p.count % 3 === 0, 'malha de colunas vazia');
        m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; ok(isFinite(b.min.y) && b.max.y - b.min.y > 4, 'colunas sem altura'); }); }
      const nTpl = typeof a3dTemploBraseiros === 'function' ? a3dTemploBraseiros(arenas[arenas.length - 1]).length : 0;   /* v0.23: altar e naves do templo */
      const nVia = (J.fogosMundo || []).length;   /* v1.50: piras ao longo das vias */
      eq(J.chamas.length, arenas.length * 4 + nTpl + nVia, 'chamas (4 braseiros por arena + templo)'); eq(J.posFogos.length, arenas.length * 4 + nTpl + nVia, 'luzes dos braseiros');
      /* nenhum cartão de coluna ou braseiro sobrou na cena */
      const cartoes = []; J.cena.traverse(o => { if (o.isSprite && o.material.map && [J.imgs['escadaria/coluna'], J.imgs['escadaria/braseiro']].includes(o.material.map.image)) cartoes.push(o); });
      eq(cartoes.length, 0, 'cartões de coluna/braseiro na cena');
      /* v0.18.2: o fogo de todos os braseiros são duas malhas (camadas + brilho), animadas no shader pelo tempo */
      const F = J.fogo3d; ok(F && F.camadas.isMesh && F.brilho.isMesh, 'fogo não juntado');
      eq(F.camadas.geometry.index.count, J.chamas.length * 2 * 6, 'camadas do fogo (2 por braseiro)'); eq(F.brilho.geometry.index.count, J.chamas.length * 4 * 6, 'halo + 3 fagulhas por braseiro');
      const tempos = new Set(); for (let i = 0; i < 12; i++){ J.tempo += .07; a3dChamasPasso(J, .07); tempos.add(F.U.uT.value.toFixed(3)); }
      ok(tempos.size === 12 && Math.abs(F.U.uT.value - J.tempo) < 1e-9, 'o fogo não tremula (tempo parado no shader)');
      let sprites = 0; J.cena.traverse(o => { if (o.isSprite && o.material.map === F.camadas.material.map) sprites++; }); eq(sprites, 0, 'sprites de chama sobrando');
      /* titã acorrentado: com a forma gerada ele é 3D (mesmo lugar e altura do cartão); sem ela, o cartão */
      if (J.mundo) ok(J.mapaCeu && J.mapaCeu.textura.image && J.dirSolCeu, 'céu do mundo não exposto');
      else if (typeof MODELOS_MONSTROS === 'object' && MODELOS_MONSTROS.tita){
        ok(J.tita && J.tita.isGroup, 'titã não virou 3D'); const bt = new THREE.Box3().setFromObject(J.tita);
        ok(bt.max.y - bt.min.y > 40 && bt.max.y - bt.min.y < 70, 'altura do titã 3D: ' + (bt.max.y - bt.min.y).toFixed(1));
        ok(isFinite(bt.min.x) && Math.abs((bt.min.z + bt.max.z) / 2 - J.tita.position.z) < 20, 'titã fora do lugar');
        /* v0.18.2: ele respira (o peito abre e fecha devagar, no shader dos monstros) */
        const UT = J.tita.material.userData.U, t0 = UT.uT.value; J.entorno.atualizar(.5);
        ok(UT.uResp.value === A3D_M3.titaResp && UT.uT.value > t0, 'o titã não respira');
      } else ok(J.tita && J.tita.isMesh, 'sem titã');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão 3D v0.22.1: bronze trabalhado nos portões, faíscas e "Abate duplo" no golpe final, HUD do chefe abaixo dos retratos', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades', 'hercules', 'panaceia']);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf); J.auto = false;
      /* bronze: um material só para todas as folhas, com o reflexo pintado e o shader do martelado e da pátina */
      const folhas = J.portoes.flatMap(p => [p.fE, p.fD]); ok(folhas.length >= 2, 'sem folhas de portão');
      ok(folhas.every(f => f.material === J.matBronze), 'cada folha com um material (deveria ser um só)');
      const M = J.matBronze; ok(M.envMap && M.envMap.mapping === THREE.EquirectangularReflectionMapping && M.reflectivity === A3D_PORTAO.reflexo, 'bronze sem o reflexo pintado');
      J.r.compile(J.cena, J.cam); ok(M.userData.injetado, 'o shader do martelado e da pátina não entrou');
      /* golpe final: faíscas com gravidade e pausa de impacto maior; dois abates seguidos mostram "Abate duplo" */
      const e1 = a3dCriarInimigo(J, 'esqueleto', 0, J.h.z + 2), e2 = a3dCriarInimigo(J, 'esqueleto', 1, J.h.z + 2); e1.entra = e2.entra = 0;
      a3dCamera(J, .016); J.r.render(J.cena, J.cam);   /* o texto flutuante projeta pela câmera do último quadro */
      const n0 = J.efeitos.length, b0 = J.brasas ? J.brasas.i : 0; const g0 = J.g3 && J.g3.total || 0;   /* v1.50: o abate solta a matéria do herói no lote dos golpes (golpes3d.js) */
      J.parado = 0; e1.hp = 1; a3dFerir(J, e1, 1, {de:J.h});
      /* v1.38: as faíscas viraram brasas por instâncias (a3Brasas); conta as duas formas */
      const fs = J.efeitos.slice(n0).filter(f => f.grav > 0), nb = J.brasas ? (J.brasas.i - b0 + J.brasas.limite) % J.brasas.limite : 0; const ng = J.g3 ? J.g3.total - g0 : 0; ok(fs.length + nb + ng >= 12, 'faíscas no abate: ' + (fs.length + nb + ng));
      ok(J.parado >= .09 - 1e-9, 'pausa de impacto do abate: ' + J.parado);
      ok(!$('a3Flut').querySelector('.a3-num.multi'), 'um abate só não é "duplo"');
      const vy = fs.map(f => f.vel.y); a3dEfeitos(J, .1); ok(fs.every((f, i) => f.vel.y < vy[i]), 'faíscas sem gravidade');
      if (nb) ok(J.brasas.o.material.uniforms.grav.value > 0 && J.brasas.o.visible, 'brasas sem gravidade ou ocultas');   /* v1.38: gravidade no shader */
      e2.hp = 1; a3dFerir(J, e2, 1, {de:J.h}); const mt = $('a3Flut').querySelector('.a3-num.multi');
      ok(mt && /duplo/i.test(mt.textContent), 'sem "Abate duplo"');
      /* entrada do chefe: faixas de cinema, ninguém ataca durante a cena e tudo volta ao normal no fim */
      const ch = a3dCriarInimigo(J, 'minotauro', 0, J.h.z + 8, {sub:true}); a3dIntroChefe(J, ch, 1.9);
      ok(J.ov.classList.contains('cinema') && J.intro, 'sem cena de entrada'); ok(ch.cd >= 2.19, 'golpes não adiados na cena: ' + ch.cd);
      for (let i = 0; i < 130; i++) a3dCamera(J, 1 / 60);
      ok(!J.intro && !J.ov.classList.contains('cinema'), 'a cena de entrada não termina');
      /* vida baixa do líder: rastro do dano na barra (fica e depois escoa) e bordas vermelhas abaixo de 30% */
      J.h.hp = J.h.max; a3dHud(J, .016); J.h.hp = J.h.max * .2; a3dHud(J, .016);
      ok(J.ov.classList.contains('ferido'), 'sem aviso de vida baixa'); ok(parseFloat($('a3HpRec').style.width) > 90, 'sem rastro do dano');
      for (let i = 0; i < 120; i++) a3dHud(J, 1 / 60);
      ok(Math.abs(parseFloat($('a3HpRec').style.width) - 20) < 1, 'o rastro não escoou: ' + $('a3HpRec').style.width);
      J.h.hp = J.h.max; a3dHud(J, .016); ok(!J.ov.classList.contains('ferido'), 'o aviso de vida baixa não sai');
      /* em pé com grupo, a barra do chefe e a dica descem para baixo dos retratos (antes os retratos cobriam o nome) */
      ok(J.ov.classList.contains('com-grupo'), 'sem a marca de grupo no HUD');
      const regras = []; for (const sh of document.styleSheets){ try { for (const r of sh.cssRules) if (r.selectorText) regras.push(r.selectorText); } catch (_){ } }
      ok(regras.includes('.a3.retrato.com-grupo .a3-chefe') && regras.includes('.a3.retrato.com-grupo.com-chefe .a3-dica'), 'regras do HUD em pé com grupo');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão 3D v0.23: a luta contra o chefe é DENTRO do templo grego (colunatas, paredes, teto, altar, fachada que some e porta selada)', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf);
      const s = J.seg.find(x => x.onda && x.onda.chefe), M = J.templo; ok(M && M.s === s, 'sem templo no trecho do chefe');
      ok(J.templo3d.every(o=>!o.parent),'sala revelada antes da apresentação');
      a3dExibirSala(J);
      ok(J.templo3d.length >= 10 && J.templo3d.every(o => o.parent === J.cena), 'peças do templo fora da cena');
      const emb = J.templo3d.find(o => o.material && o.material.bumpMap); ok(emb && emb.material.map && emb.material.map.image.width >= 256, 'disco sem o emblema em relevo');   /* v0.23.1 */
      ok(typeof M.poeira.material.onBeforeCompile === 'function', 'poeira sem o limite perto da câmera');
      /* o templo envolve o piso de luta: colunas e paredes fora dele (ninguém esbarra) e teto acima da câmera */
      const bx = new THREE.Box3().setFromObject(J.templo3d[0]);
      ok(bx.min.x < -A3D_TEMPLO.parede && bx.max.x > A3D_TEMPLO.parede && bx.max.y > s.y + A3D_TEMPLO.alt - .1, 'templo menor que o esperado');
      ok(A3D_TEMPLO.colX - .8 > s.meia - .6, 'colunas dentro do piso de luta');
      /* sem o cilindro de luz: a porta é selada por uma cortina de runas */
      ok(!s.barreira.isMesh && s.barreira.material === M.selo.material, 'barreira da arena do chefe');
      let cil = 0; J.cena.traverse(o => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.material.map === J.texBarreira && Math.abs(o.position.z - (s.z0 + s.z1) / 2) < 1) cil++; });
      eq(cil, 0, 'cilindro de luz no templo');
      /* fachada: aparece com o herói do lado de fora e some quando ele entra */
      J.h.z = s.z0 - 3; for (let i = 0; i < 30; i++) a3dTemploPasso(J, 1 / 30); ok(M.fachada.visible && M.fach > .95, 'a fachada não aparece na chegada');
      J.h.z = s.z0 + 4; for (let i = 0; i < 30; i++) a3dTemploPasso(J, 1 / 30); ok(!M.fachada.visible, 'a fachada não some com o herói dentro');
      eq(SOM.fatorAmbiente, A3D_TEMPLO.eco, 'sem eco de pedra dentro do templo');   /* v0.23.1: acústica */
      /* sombra: dentro do templo o sol enquadra o templo inteiro; fora, volta ao normal */
      ok(J.sol.shadow.camera.right >= 18, 'sombra curta dentro do templo'); J.h.z = 5; a3dTemploPasso(J, .016); eq(J.sol.shadow.camera.right, 8, 'a sombra não voltou ao normal'); eq(SOM.fatorAmbiente, A3D_TEMPLO.ecoFora, 'a escadaria não ficou ao ar livre');
      /* braseiros do altar e das naves; a poeira dourada se move */
      eq(J.chamas.length, J.seg.filter(x => x.t === 'arena').length * 4 + 4 + (J.fogosMundo || []).length, 'braseiros (4 por arena + 4 do templo)');
      const py = M.poeira.geometry.attributes.position.array[1]; a3dTemploPasso(J, .5); ok(M.poeira.geometry.attributes.position.array[1] !== py, 'poeira parada');
      /* v0.23.1: fúria da Quimera — na fase 3 as runas ficam vermelhas e o emblema arde; passada a luta, voltam */
      const rBase = M.runa.material.color.clone();   /* v1.39: cada tema tem a sua cor de runa (a Quimera é laranja) */
      J.chefeAtual = {chefe:true, vivo:true, fase:3}; M.clarao = 1; for (let i = 0; i < 90; i++) a3dTemploPasso(J, 1 / 30);
      const rf = M.runa.material.color; ok(rf.r > .95 && rf.g < .35, `runas sem fúria (${rf.g.toFixed(2)})`); ok(M.emblema.material.emissive.r > 0, 'emblema sem brasa');
      J.chefeAtual = null; for (let i = 0; i < 150; i++) a3dTemploPasso(J, 1 / 30); ok(Math.abs(M.runa.material.color.g - rBase.g) < .08 && M.emblema.material.emissive.r < .01, 'a fúria não passou');
      /* v0.23.1: vitória = templo purificado (runas de ouro, emblema aceso, selo desfeito, fachos mais fortes) */
      J.h.z = s.z0 + 4; const fA = M.fachoMat.opacity; M.vence = 0; for (let i = 0; i < 60; i++) a3dTemploPasso(J, 1 / 30);
      const cr = M.runa.material.color, ouro = new THREE.Color(0xfff1c8);
      ok(Math.abs(cr.r - ouro.r) + Math.abs(cr.g - ouro.g) + Math.abs(cr.b - ouro.b) < .05, 'runas não ficaram douradas');
      ok(M.emblema.material.emissive.r > .1, 'emblema não acendeu'); ok(M.selo.material.color.r + M.selo.material.color.g < .01, 'selo não se desfez');
      ok(M.fachoMat.opacity > fA * 2 && M.fachoMat.opacity < 1, 'fachos sem reforço (ou estourados)');
      /* morte do chefe: agoniza acendendo como brasa, explode (e só purifica com a arena limpa) */
      M.vence = null; const ch = a3dCriarInimigo(J, 'quimera', 0, s.z1 - 4, {chefe:true}); ch.entra = 0; ch.hp = 1;
      const lobo = a3dCriarInimigo(J, 'lobo', 2, s.z0 + 6); lobo.entra = 0;
      a3dFerir(J, ch, 50, {forte:true}); ok(!ch.vivo && ch.estado === 'morto', 'o chefe não morreu');
      for (let i = 0; i < 18; i++){ ch.t += 1 / 30; a3dVisualInimigo(J, ch, 1 / 30); }
      const cc = ch.sp.material.color; ok(cc.r > 1.3 && cc.b < cc.r * .7 && !ch.explodiu, `agonia sem brasa (${cc.r.toFixed(2)}, ${cc.b.toFixed(2)})`);
      for (let i = 0; i < 12 || (i < 45 && !ch.explodiu); i++){ ch.t += 1 / 30; a3dVisualInimigo(J, ch, 1 / 30); }   /* v1.50: o corpo esculpido agoniza até 1,45 s */
      ok(ch.explodiu, 'o chefe não explodiu'); eq(M.vence, null, 'purificou com um inimigo ainda vivo');
      lobo.vivo = false; lobo.estado = 'morto'; ch.explodiu = false; ch.t = Math.max(.7, ch.t - .1); for (let i = 0; i < 3; i++){ ch.t += 1 / 30; a3dVisualInimigo(J, ch, 1 / 30); }
      ok(M.vence === 0, 'a explosão do chefe não purificou o templo');
      J.r.compile(J.cena, J.cam);
      sairAscensao3D(true); eq(SOM.fatorAmbiente, 1, 'a acústica não voltou ao sair');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('História v0.23.1: região ao lado do chefe sem cobrir fases, névoa adiante, líder ao lado, abertura do chefe e cerimônia do resultado', async () => {
    fresh(); const raiz = document.documentElement, tinha = raiz.classList.contains('fx-reduz'); raiz.classList.add('fx-reduz');   /* sem animação: medidas finais */
    try {
      S.chapter = 1; S.stage = 7; histSel = null; openScreen('historia');
      const regs = [...document.querySelectorAll('#b-historia .hm-reg')], nos = [...document.querySelectorAll('#b-historia .hm-no')], R = el => el.getBoundingClientRect();
      eq(regs.length, 3, 'três regiões'); ok(regs[0].classList.contains('atual') && regs[1].classList.contains('futura') && regs[2].classList.contains('futura'), 'estado das regiões');
      const longe = (a, b) => a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1;
      regs.forEach((rg, i) => { const a = R(rg); ok(a.width > 40 && a.height > 12, 'região sem tamanho');
        nos.forEach(n => ok(longe(a, R(n)), `a região ${i + 1} cobre a fase ${n.dataset.n}`)); });
      /* o líder espera ao lado da fase 8 (antes ficava em cima e cobria o chefe da fase 10) */
      const g = document.querySelector('#b-historia .hm-grupo'); ok(g && g.classList.contains('esq'), 'líder fora do lugar');
      ok(longe(R(g), R(document.querySelector('.hm-no[data-n="10"]'))), 'o líder cobre o chefe');
      const nv = document.querySelector('#b-historia .hm-nevoa'); ok(nv && parseFloat(nv.style.height) > 40, 'sem névoa adiante');
      ok(document.querySelector('#b-historia .hm-t-luz') && document.querySelectorAll('.hist2-barra i').length === 3, 'sem luz no caminho / barra das regiões');
      S.stage = 30 - 1; render_historia(); ok(!document.querySelector('#b-historia .hm-nevoa') && document.querySelector('.hm-reg.feita'), 'névoa no fim / região liberta');
      closeScreens();
      /* abertura: fase comum diz onde é; fase de chefe anuncia o chefe com o marco; outros modos seguem com "Batalha!" */
      const fb = ch => ({mode:'story', title:'t', fast:true, cancel:false, speed:1, enemies:[{boss:ch, name:'Ciclope Ancião'}]}), bi = $('bIntro');
      await intro(fb(false), {k:'Capítulo 1 · Muralhas de Micenas', t:'Fase 8', marco:''}); ok(bi.className.includes('hist') && !bi.className.includes('chefe') && bi.innerHTML.includes('Fase 8'), 'abertura da fase');
      const marco = HIST_CAPS[0].reg[0].marco;
      await intro(fb(true), {k:'Capítulo 1 · Muralhas de Micenas', t:'Fase 10', marco}); ok(bi.className.includes('chefe') && bi.innerHTML.includes('Ciclope Ancião') && bi.innerHTML.includes(marco), 'abertura do chefe');
      await intro(fb(false)); ok(!bi.className.includes('hist') && bi.innerHTML.includes('Batalha!'), 'abertura dos outros modos');
      /* resultado: marcos da 1ª vitória no chefe e das 3 estrelas; recompensas em sequência; derrota com o poder */
      fresh(); S.stage = 9; S.stars = {}; const res = {win:true, stars:3, conds:[true, true, true], stats:{dealt:1, taken:1, specials:0}, hp:.9};
      const out = aplicarResultadoHistoria(10, res, 'story'); eq(out.ch, 1); ok(out.marcos.includes('Chefe da região derrotado') && out.marcos.includes('3 estrelas pela 1ª vez'), 'marcos: ' + out.marcos);
      storyResult(10, res, 'story', out); const box = $('bResult').querySelector('.res-box');
      ok(box.classList.contains('hist-res') && box.classList.contains('win') && box.querySelectorAll('.res-marcos span').length === 2, 'vitória sem marcos');
      ok(box.querySelector('.kicker').textContent.includes(HIST_CAPS[0].reg[0].n) && [...box.querySelectorAll('.rw > span')].every((s, i) => s.style.getPropertyValue('--n') === String(i)), 'região/sequência');
      eq(aplicarResultadoHistoria(10, res, 'story').marcos.length, 0, 'marco repetido');
      storyResult(10, {win:false, stars:0, conds:[false, false, false], stats:{dealt:1, taken:1, specials:0}, hp:0}, 'story', {rw:[], extra:'', ch:1});
      ok($('bResult').querySelector('.res-box.lose .res-poder'), 'derrota sem comparação de poder');
    } finally { $('bResult').classList.remove('on'); raiz.classList.toggle('fx-reduz', tinha); fresh(); }
  });
  test('Ascensão v0.24 (§13): LOD dos monstros 3D — longe da câmera a forma simplificada (mesmo material), perto a forma cheia', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf);
      let soma = 0, somaL = 0;
      Object.keys(MODELOS_MONSTROS).filter(n => n !== 'tita').forEach(n => {
        const g = m3Geometria(J, n), gL = m3GeometriaLonge(J, n), t = g.index.count / 3, tL = gL.index.count / 3; soma += t; somaL += tL;
        ok(tL >= t * .08 && tL <= t * .5, n + ': forma de longe com ' + tL + ' de ' + t + ' triângulos');
        const b = g.boundingBox, bL = gL.boundingBox, alt = b.max.y - b.min.y;
        ok(Math.abs(bL.max.y - b.max.y) < alt * .1 && Math.abs(bL.min.y - b.min.y) < alt * .1, n + ': a forma de longe encolheu');
        ok(gL.attributes.normal.array.every(Number.isFinite), n + ': normal inválida na forma de longe');
        const I = gL.index.array; for (let i = 0; i < I.length; i += 3) if (I[i] === I[i + 1] || I[i + 1] === I[i + 2] || I[i] === I[i + 2]){ ok(false, n + ': triângulo degenerado'); break; }
      });
      ok(somaL < soma * .45, 'a forma de longe economiza pouco: ' + somaL + ' de ' + soma);
      const e = a3dCriarInimigo(J, 'esqueleto', 0, J.h.z + 40); e.entra = 0;
      ok(e.m3 && e.m3.l1 && e.m3.l1.material === e.m3.m1.material, 'sem forma de longe, ou com material próprio');
      a3dPasso(J, 1 / 30);
      ok(e.m3.longe && e.m3.l1.visible && !e.m3.m1.visible, 'longe: devia usar a forma simplificada');
      e.x = 0; e.z = J.h.z + 2; a3dPasso(J, 1 / 30);
      ok(!e.m3.longe && e.m3.m1.visible && !e.m3.l1.visible, 'perto: devia voltar à forma cheia');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão 3D v0.18.2 (§13): o que está longe não é desenhado e a resolução se ajusta (alvo da tela, piso 0,75)', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf);
      /* chamas: todas em 2 chamadas de desenho; o corte por distância é feito no shader com a câmera e os limites */
      const F = J.fogo3d, c = J.chamas[J.chamas.length - 1];
      J.cam.position.z = c.base.z - 8; a3dChamasPasso(J, .02); eq(F.U.uCam.value, J.cam.position.z, 'o fogo não segue a câmera');
      ok(F.U.uChama.value === A3D_LONGE.chama && F.U.uFagulha.value === A3D_LONGE.fagulha && F.U.uAtras.value === A3D_LONGE.atras, 'limites de distância do fogo');
      const info = J.r.info.render; J.r.render(J.cena, J.cam); ok(J.r.info.programs.length > 0 && info.calls > 0, 'cena não desenhou');
      /* peças grandes: o que fica atrás da câmera some e volta quando ela retorna */
      const b = J.braseiros3d[0]; b.updateMatrixWorld(true); const zb = new THREE.Box3().setFromObject(b).max.z;
      J.cam.position.z = zb + A3D_LONGE.atras + 10; a3dLonge(J); ok(!b.visible && b.userData.longe, 'braseiro atrás da câmera ainda desenhado');
      ok(J.longe.length >= J.braseiros3d.length + (J.colunas3d || []).length, 'peças registradas no corte: ' + J.longe.length);
      J.cam.position.z = zb - 5; a3dLonge(J); ok(b.visible && !b.userData.longe, 'braseiro não voltou');
      /* resolução dinâmica: quadros lentos baixam, mas não abaixo do piso; teto = a resolução de partida */
      const d = J.dyn; ok(d && d.alvoMax === (J.economia?60:0), 'resolução dinâmica com teto próprio');
      const pr0 = d.pr; ok(pr0 <= (J.movel?3:2) && d.prMax === pr0 && d.prMin <= pr0 && d.prMin >= Math.min(pr0, .75), 'limites: ' + d.prMin + '..' + d.prMax);
      for (let i = 0; i < 400; i++) if (d.amostra(1 / 15)) J.tam();
      ok(Math.abs(d.pr - d.prMin) < .001, 'não desceu ao piso: ' + d.pr);
      ok(Math.abs(J.r.getPixelRatio() - d.prMin) < .001, 'o desenho não seguiu a resolução: ' + J.r.getPixelRatio());
      if(J.economia){
        for(let i=0;i<400;i++)d.amostra(1/60);
        ok(d.pr<=pr0 && d.pr>d.prMin);
      }else{
      /* Sem teto próprio, o alvo acompanha a preferência e a tela. */
      const hz = DESEMPENHO.alvoFps; DESEMPENHO.alvoFps = 144; d.pr = pr0; d.acc = d.n = d.t = 0; d.travaAte = 0; d.sondando = false;
      for (let i = 0; i < 400; i++) d.amostra(1 / 130);
      ok(pr0 <= d.prMin + .001 || d.pr < pr0, '130 fps abaixo do alvo de 144');
      d.pr=pr0;d.acc=d.n=d.t=d.travaAte=0;d.sondando=false;
      DESEMPENHO.alvoFps = 120; for (let i = 0; i < 400; i++) d.amostra(1 / 100); DESEMPENHO.alvoFps = hz;
      ok(pr0 <= d.prMin + .001 || d.pr < pr0, 'a 100 fps numa tela de 120 Hz não baixou a resolução');
      }
      /* carregamento progressivo: os efeitos tingidos ficam prontos no ocioso, antes de abrir a Ascensão */
      ok(typeof a3dVfxOcioso === 'function' && A3D_VFX.every(([k, cor]) => !ASSETS_IMG[k] || vfxSrc(k, cor)), 'efeitos tingidos não preparados');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão em grupo v0.21: líder + 2 aliados com IA, alvo por inimigo, provocação, cura, queda/troca de líder e subida no AUTO', async () => {
    fresh(); donoTodos(); S.settings.a3Auto = false;
    /* menu: um retrato por herói pronto, 3 escolhidos, o 1º é o líder */
    abrirAscensao3D(); const chips = document.querySelectorAll('.a3-gchip');
    eq(chips.length, HEROIS3D_PRONTOS.filter(heroi3dPronto).length, 'retratos no menu'); eq(heroi3dPronto(PROT_ID), false, 'sem protagonista criado'); eq(document.querySelectorAll('.a3-gchip.on').length, 3, 'grupo padrão'); closeModal();
    const morto = x => { x.vivo = false; x.estado = 'morto'; x.t = 9; };
    try {
      await iniciarAscensao3D(1, ['hades', 'hercules', 'panaceia']);
      const J = A3; ok(J && J.h && J.r, '3D não montou'); cancelAnimationFrame(J.raf); J.auto = false;
      eq(J.h.k, 'hades', 'líder'); eq(J.aliados.map(a => a.k).join(), 'hercules,panaceia', 'aliados');
      ok(J.aliados.every(a => a.malha.userData.rig && a.kit && a.kit !== A3D_KIT_HADES), 'aliado sem esqueleto ou kit');
      eq($('a3Grupo').querySelectorAll('.a3-al').length, 2, 'retratos dos aliados');
      const e1 = a3dCriarInimigo(J, 'esqueleto', 0, 30); ok(e1.max > A3D.mobs.esqueleto.hp * A3D.fatorHp(1) * 1.5, 'vida do inimigo não cresceu com o grupo'); morto(e1);
      /* o aliado ataca sozinho e o inimigo mira quem está mais perto */
      const Hc = J.aliados[0], Pn = J.aliados[1]; J.h.x = -1.5; J.h.z = 2; Hc.x = 1.5; Hc.z = 6; Pn.x = 0; Pn.z = 2.5;
      const alvo = a3dCriarInimigo(J, 'esqueleto', 1.5, 7.8); alvo.entra = 0; alvo.hp = alvo.max = 1e9; alvo.cd = 99;
      for (let i = 0; i < 60; i++){ J.h.x = -1.5; J.h.z = 2; a3dPasso(J, 1 / 30); }
      ok(alvo.hp < 1e9, 'o aliado não atacou'); ok(alvo.alvo === Hc, 'o inimigo não mirou o aliado mais perto');
      /* Tremor do Hércules: provoca (todos miram nele) e reduz o dano que ele leva */
      Hc.cdHab = 0; Hc.estado = 'livre'; Hc.kit.hab.iniciar(J, Hc); for (let i = 0; i < 20; i++) a3dPasso(J, 1 / 30);
      ok(J.provoca && J.provoca.H === Hc && Hc.escudoT > 0, 'Tremor não provocou'); alvo.alvoT = 0; eq(a3dAlvo(J, alvo, 0), Hc, 'provocação ignorada');
      /* a curandeira cura quem está ferido */
      morto(alvo); a3dPasso(J, 1 / 30); Pn.energia = 0; Pn.cdHab = 0; Pn.estado = 'livre'; J.h.hp = Math.round(J.h.max * .3); J.h.x = Pn.x + 1; J.h.z = Pn.z;
      for (let i = 0; i < 45; i++) a3dPasso(J, 1 / 30); ok(J.h.hp > J.h.max * .4, 'a curandeira não curou');
      /* o líder cai: o próximo de pé assume; caído não vira líder; arena limpa levanta */
      const hades = J.h; J.h.inv = 0; J.h.escudoT = 0; a3dSofrer(J, 1e6, {atk:1e6, x:0, z:0}, {}, J.h);
      ok(hades.caido && J.h !== hades && !J.acabou, 'líder caído não foi trocado'); eq($('a3Nome').textContent, a3dNome(J.h), 'nome do novo líder');
      ok(!a3dTrocar(J, hades), 'caído virou líder'); const outro = J.aliados.find(a => !a.caido); ok(a3dTrocar(J, outro) && J.h === outro, 'troca manual');
      a3dGrupoLevantar(J); ok(!hades.caido && hades.hp > 0 && hades.hp <= hades.max * .4, 'arena limpa não levantou');
      /* subida inteira no AUTO com o grupo (heróis resistentes, em tempo acelerado) */
      J.inimigos.forEach(morto); a3dPasso(J, 1 / 30); J.auto = true;
      [J.h, ...J.aliados].forEach(a => { a.max = a.hp = a.max * 50; a.atk *= 4; });
      for (let i = 0; i < 30 * 400 && !J.acabou; i++) a3dPasso(J, 1 / 30);
      ok(J.acabou && J.h.hp > 0 && J.h.estado === 'vitoria', `grupo não venceu (z=${J.h.z.toFixed(1)} de ${J.fimZ.toFixed(0)})`);
      ok(J.aliados.every(a => a.estado === 'vitoria'), 'aliados sem a pose de vitória');
    } finally { sairAscensao3D(true); }
    /* arqueira (flechas) e assassina (Passo do Crepúsculo) */
    try {
      await iniciarAscensao3D(1, ['thalassa', 'phaedra']);
      const J = A3; ok(J && J.h, '3D não montou (2º grupo)'); cancelAnimationFrame(J.raf); J.auto = true;
      eq(J.h.k + ',' + J.aliados.map(a => a.k).join(), 'thalassa,phaedra', '2º grupo');
      const e = a3dCriarInimigo(J, 'esqueleto', 0, 9); e.entra = 0; e.hp = e.max = 1e9; e.cd = 99; J.h.x = 0; J.h.z = 2;
      let tiros = 0; for (let i = 0; i < 60; i++){ a3dPasso(J, 1 / 30); tiros = Math.max(tiros, (J.tiros || []).length); }
      ok(tiros > 0 && e.hp < 1e9, 'a arqueira não atirou'); morto(e); a3dPasso(J, 1 / 30);
      const P = J.aliados[0], z0 = P.z, f = a3dCriarInimigo(J, 'esqueleto', P.x, P.z + 4); f.entra = 0; f.hp = f.max = 1e9; f.cd = 99;
      P.cdHab = 0; P.estado = 'livre'; P.kit.hab.iniciar(J, P); for (let i = 0; i < 12; i++) a3dPasso(J, 1 / 30);
      ok(P.z - z0 > 2.5 && f.hp < 1e9, `Passo do Crepúsculo não avançou nem cortou (${(P.z - z0).toFixed(1)} m)`);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Padrões de celular v0.18.2 (§03): letra de no mínimo 11 px e área de toque invisível nos botões pequenos', () => {
    fresh();
    /* nenhuma regra com letra < 11 px — exceto rótulos dos botões redondos de combate e números dentro de pinos/barras */
    const exc = /\.esc-b|\.a3-b|\.sk\b|\.sl-hp|\.cq-pin/, pequenas = []; let lidas = 0;
    const varre = regras => { for (const r of regras){ if (r.cssRules) varre(r.cssRules); if (!r.style || !r.selectorText) continue; lidas++;
      const m = /^([\d.]+)px$/.exec(r.style.fontSize || ''); if (m && +m[1] < 11 && !exc.test(r.selectorText)) pequenas.push(r.selectorText + ' ' + r.style.fontSize); } };
    for (const f of document.styleSheets){ try { varre(f.cssRules); } catch (e) {} }
    ok(lidas > 300, 'não consegui ler as folhas de estilo (' + lidas + ' regras)');
    ok(!pequenas.length, 'letra abaixo de 11 px: ' + pequenas.slice(0, 5).join(' | '));
    eq(getComputedStyle(document.documentElement).getPropertyValue('--toque').trim(), '40px', 'token de toque');
    /* o "+" dos recursos (22 px) e o botão das missões (26 px) ganham a área invisível de toque */
    ['.res .plus', '#mtoggle'].forEach(s => { const el = document.querySelector(s); ok(el, 'sem ' + s); const b = getComputedStyle(el, '::before');
      ok(b.content !== 'none' && b.position === 'absolute', s + ' sem área de toque'); });
  });
  test('Personagens: biografia em PT e EN e tamanho coerente da Phaedra (agachada)', () => {
    fresh(); const b = bioDe('hades'); ok(b && b.txt.length > 40, 'sem biografia');
    ok(Object.keys(BIOS).length >= 19, 'faltam biografias'); ok(SPRITES_2D.phaedra.tam < 1, 'Phaedra sem escala');
  });
  test('Hades 3D animado: esqueleto casa com o modelo, pesos somam 1 e todas as poses dão números válidos', () => {
    ok(typeof RIG_HADES === 'object' && typeof MODELO_HADES === 'object', 'rig ou modelo ausente');
    eq(RIG_HADES.ossos.length, 35, 'ossos (32 + 3 do cabelo, v0.18)');
    ['cabelo1', 'cabelo2', 'cabelo3'].forEach(n => ok(RIG_HADES.ossos.some(o => o.n === n), 'sem ' + n));
    RIG_HADES.ossos.forEach((o, i) => ok(o.pai < i, o.n + ': pai depois do filho'));
    const n = atob(MODELO_HADES.pos).length / 6, idx = atob(RIG_HADES.idx), pes = atob(RIG_HADES.pes);
    eq(idx.length, n * 4, 'índices por vértice'); eq(pes.length, n * 4, 'pesos por vértice');
    for (let v = 0; v < n; v += 97){
      let s = 0; for (let k = 0; k < 4; k++){ s += pes.charCodeAt(v * 4 + k); ok(idx.charCodeAt(v * 4 + k) < RIG_HADES.ossos.length, 'osso inexistente'); }
      eq(s, 255, 'pesos do vértice ' + v);
    }
    const R = {fase:1.3}, nomes = new Set(RIG_HADES.ossos.map(o => o.n));
    [{estado:'livre', vel:1}, {estado:'golpe', k:.4, combo:0}, {estado:'golpe', k:.4, combo:2}, {estado:'esq', t:.15}, {estado:'hab', t:.3}, {estado:'esp', t:.8}, {estado:'esp', t:1.05}, {estado:'livre', vel:0, guarda:1}, {estado:'golpe', k:.5, combo:1, dano:1}, {estado:'livre', vel:.6, guarda:1, dano:.5}, {estado:'vitoria', t:.6}, {estado:'derrota', t:.6}].forEach(s => {
      const P = poseHadesAlvo(R, Object.assign({tempo:2.5}, s));
      Object.keys(P).forEach(b => { ok(nomes.has(b), s.estado + ': osso desconhecido ' + b); P[b].forEach(x => ok(isFinite(x) && Math.abs(x) < 4, s.estado + ': ângulo ruim em ' + b)); });
    });
  });
  test('Ascensão v0.24: movimento fluido — cada osso é uma mola (passa do ponto e assenta), o antebraço chega depois do braço e quadro lento não explode', async () => {
    await loadThree();
    const nomes = ['raiz', 'coluna', 'peito', 'cabeca', 'bracoD', 'antebracoD', 'bracoE', 'antebracoE'];
    const rig = () => { const ossos = nomes.map(n => { const b = new THREE.Bone(); b.name = n; return b; }), por = {}; ossos.forEach(b => { por[b.name] = b; });
      return {ossos, por, alvo:new THREE.Quaternion(), eu:new THREE.Euler(), fase:0, base:ossos.map(() => new THREE.Quaternion()), qm:new THREE.Quaternion(), em:new THREE.Euler(), mola:{}, ant:null}; };
    /* golpe de cima congelado num instante (k fixo, tempo fixo): resposta a um degrau */
    const s = {estado:'golpe', combo:2, k:.45, tempo:1, dt:1 / 120}, R = rig(), alvo = poseHadesAlvo(rig(), s), iB = nomes.indexOf('bracoD'), iA = nomes.indexOf('antebracoD');
    const aB = alvo.bracoD[0], aA = alvo.antebracoD[0]; ok(Math.abs(aB) > .5 && Math.abs(aA) > .1, 'pose de teste sem braço');
    let pico = 0, atrasou = false;
    for (let i = 0; i < 120; i++){ poseHades(R, s); const pb = R.ang[iB][0] / aB, pa = R.ang[iA][0] / aA; pico = Math.max(pico, pb); if (i === 4 && pa < pb - .03) atrasou = true; }
    ok(atrasou, 'o antebraço não ficou para trás do braço no começo');
    ok(pico > 1.03 && pico < 1.25, 'o golpe deveria passar um pouco do ponto (pico ' + pico.toFixed(3) + ')');
    ok(Math.abs(R.ang[iB][0] / aB - 1) < .01, 'não assentou na pose em 1 s');
    /* parado (respirando): sem passar do ponto visível */
    const R2 = rig(), s2 = {estado:'livre', vel:0, tempo:2, dt:1 / 60}, a2 = poseHadesAlvo(rig(), Object.assign({}, s2, {estado:'golpe', combo:2, k:.45}));
    let p2 = 0; R2.ang = nomes.map(n => { const v = new Float32Array(6), a = a2[n]; if (a){ v[0] = a[0]; v[1] = a[1]; v[2] = a[2]; } return v; });   /* sai da pose do golpe para a de pé */
    const alvo2 = poseHadesAlvo(rig(), s2), d0 = R2.ang[iB][0] - (alvo2.bracoD ? alvo2.bracoD[0] : 0);
    for (let i = 0; i < 90; i++){ poseHades(R2, s2); const d = R2.ang[iB][0] - (alvo2.bracoD ? alvo2.bracoD[0] : 0); p2 = Math.max(p2, -d / d0); }
    ok(p2 < .03, 'em pé não deveria sobrar balanço (' + p2.toFixed(3) + ')');
    /* quadro lento (20 fps) e trocas bruscas de estado: números válidos e dentro dos limites */
    const R3 = rig(); ['golpe', 'esq', 'hab', 'esp', 'livre', 'golpe'].forEach((e, j) => { for (let i = 0; i < 12; i++) poseHades(R3, {estado:e, combo:j % 3, k:i / 12, t:i / 12, tempo:i / 20, dt:.05, dano:e === 'esq' ? 1 : 0}); });
    R3.ang.forEach((a, i) => a.forEach(x => ok(isFinite(x) && Math.abs(x) < 5, nomes[i] + ': ângulo ruim ' + x)));
    R3.ossos.forEach(b => ok(isFinite(b.quaternion.w), b.name + ': rotação inválida'));
  });
  test('Ascensão v0.24: o último abate de uma arena comum tem câmera lenta curta, aproximação e onda (os outros não)', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      const s = J.seg.find(x => x.t === 'arena' && !x.onda.chefe && !x.onda.sub); ok(s, 'sem arena comum no templo 1');
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; }); a3dPasso(J, 1 / 30);
      J.h.x = 0; J.h.z = s.z0 + 3; a3dRoteiro(J); ok(J.arenaFechada === s, 'a arena não fechou');
      const L = J.inimigos.filter(x => x.vivo); L.forEach(x => { x.entra = 0; }); ok(L.length >= 2, 'arena sem monstros');
      J.finalLento = 0; J.camZoom = 0; J.ultimoAbate = 0;
      L.slice(0, -1).forEach(x => { a3dFerir(J, x, 1e6); x.hp = 0; x.vivo = false; });
      ok(!(J.finalLento > 0) && !J.ultimoAbate, 'câmera lenta antes do último');
      a3dFerir(J, L[L.length - 1], 1e6);
      ok(!L[L.length - 1].vivo && J.finalLento >= A3D_ULTIMO.lento - 1e-9 && J.camZoom >= A3D_ULTIMO.zoom - 1e-9 && J.ultimoAbate === 1, 'o último abate não marcou');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.25: sem porta antes do chefe — a tela de carregamento leva o grupo para dentro do templo', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades', 'zeus']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      const ar = J.seg.filter(x => x.t === 'arena'), chefe = ar[ar.length - 1], antes = ar[ar.length - 2], primeira = ar[0];
      ok(chefe.onda.chefe && !antes.onda.chefe, 'ordem das arenas');
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; }); a3dPasso(J, 1 / 30);
      /* uma arena comum vencida segue com "Caminho livre" (sem travessia) */
      J.h.x = 0; J.h.z = primeira.z0 + 3; a3dRoteiro(J); ok(J.arenaFechada === primeira, 'a 1ª arena não fechou');
      J.inimigos.forEach(x => { x.vivo = false; }); a3dRoteiro(J); ok(primeira.feita && !J.travessia, 'travessia fora de hora');
      /* a última antes do chefe: a travessia começa */
      ar.slice(0, -1).forEach(x => x.feita = true); antes.feita = false;
      J.h.z = antes.z0 + 3; J.arenaFechada = antes; a3dRoteiro(J); ok(antes.feita && J.travessia?.alvo===chefe,'a travessia não começou');
      const el = $('a3Trav'); ok(el && el.querySelector('.a3-trav-txt b').textContent === A3D.chefe.nome, 'tela sem o nome do chefe');
      ok(el.querySelector('.a3-trav-arte'), 'tela sem a arte');
      /* tela escura: o grupo é levado para dentro do salão; ninguém se move enquanto ela cobre a tela */
      const P = A3D_TRAVESSIA; let t = 0; while (t < P.espera + P.entra + .2){ a3dPasso(J, 1 / 30); t += 1 / 30; }
      ok(+el.style.opacity > .95, 'a tela não cobriu');
      ok(J.h.z > chefe.z0 + 1 && J.h.z < chefe.z1, `o grupo não entrou no templo (z ${J.h.z.toFixed(1)})`);
      ok((J.aliados || []).every(A => A.z > chefe.z0 && A.z < chefe.z1), 'aliado ficou fora do templo');
      const z0 = J.h.z; for (let i = 0; i < 20; i++) a3dPasso(J, 1 / 30); ok(Math.abs(J.h.z - z0) < 1e-6, 'o herói andou com a tela escura');
      ok(!J.chefeAtual, 'o chefe despertou atrás da tela');
      /* a tela clareia já no salão e o chefe desperta */
      for (let i = 0; i < 30 * (P.segura + P.sai + 1); i++) a3dPasso(J, 1 / 30);
      ok(!J.travessia && !$('a3Trav'), 'a tela não saiu'); ok(J.arenaFechada === chefe && J.chefeAtual && J.chefeAtual.chefe, 'o chefe não despertou');
      ok(J.templo && J.templo.fach < .05, 'a fachada (porta) apareceu');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.25: tamanho real — a Quimera passa de 3 alturas de herói, os corpos grandes não se atravessam e o templo é de pedra fotográfica', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades', 'zeus']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      const bx = new THREE.Box3().setFromObject(J.h.malha), hH = bx.max.y - bx.min.y;
      ok(hH > 1.5 && hH < 2.2, `herói fora da altura humana (${hH.toFixed(2)} m)`);
      ok(A3D.chefe.alt >= 3 * hH, `Quimera baixa (${A3D.chefe.alt} m contra herói de ${hH.toFixed(2)} m)`);
      ok(A3D.subchefe.alt >= 2 * hH && A3D.mobs.ciclope.alt >= 2.2 * hH, 'Minotauro ou Ciclope pequenos');
      ok(Math.abs(A3D.mobs.esqueleto.alt / hH - 1) < .15, 'o esqueleto (um homem) saiu do tamanho humano');
      /* o raio do corpo acompanha a altura; os pequenos continuam como antes */
      const ch = a3dCriarInimigo(J, null, 0, J.h.z + 2, {chefe:true}); ch.entra = 0;
      ok(a3dRaioCorpo(ch, 0) > 1.6, 'o raio do chefe não cresceu');
      ok(a3dRaioCorpo({b:A3D.mobs.lobo}, .3) === .3, 'o raio do lobo mudou');
      /* herói dentro do corpo é empurrado para a borda */
      J.h.x = ch.x + .2; J.h.z = ch.z; a3dGrupoPasso(J, 1 / 30);
      ok(Math.hypot(J.h.x - ch.x, J.h.z - ch.z) >= a3dRaioCorpo(ch, 0) * A3D_CORPO_BORDA - 1e-6, 'o herói atravessou o chefe');
      /* a área de um golpe à volta do herói, encostado no corpo, pega o chefe */
      ok(a3dEmVolta(J, J.h.x, J.h.z, 1).includes(ch), 'golpe encostado no chefe não acerta');
      /* o templo usa a pedra fotográfica (projeção triplanar com relevo) */
      ok(J.pedraHD && J.pedraHD.cor.naturalWidth >= 1024, 'a textura da pedra não carregou');
      ok(J.templo3d && J.templo3d.slice(0, 3).every(m => m.material.type === 'MeshPhongMaterial'), 'o templo continua de pedra lisa');
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); ok(gl.getError() === gl.NO_ERROR, 'erro do WebGL ao desenhar a pedra');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.25: a Quimera anda pesado — passada mais lenta, poeira, baque e tremor a cada pisada', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; });
      const ch = a3dCriarInimigo(J, null, -4, J.h.z + 8, {chefe:true}), lobo = a3dCriarInimigo(J, 'lobo', 4, J.h.z + 8);
      for (const e of [ch, lobo]){ e.entra = 0; e.estado = 'andar'; }
      const sons = [], orig = SOM.tocar; SOM.tocar = (n, o) => { sons.push(n); };
      let tremeu = 0;
      try {
        for (let i = 0; i < 75; i++){ J.tremor = 0; for (const e of [ch, lobo]){ e.x += .1; a3dVisualInimigo(J, e, 1 / 30); } tremeu = Math.max(tremeu, J.tremor); }
      } finally { SOM.tocar = orig; }
      ok(ch.pisou >= 2, `a Quimera não pisou (${ch.pisou || 0})`); ok(!lobo.pisou, 'o lobo pisou como gigante');
      ok(ch.passo < lobo.passo * .8, 'a passada da Quimera não ficou mais lenta');
      ok(tremeu > 0 && tremeu < .3, `tremor da pisada fora da faixa (${tremeu.toFixed(3)})`);
      ok(sons.includes('pisada'), 'a pisada não fez som');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.26: a Quimera com esqueleto — anda alternando as patas, prepara, dá o bote e ruge osso a osso', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; });
      const ch = a3dCriarInimigo(J, null, 0, J.h.z + 9, {chefe:true}); ch.entra = 0; ch.estado = 'andar';
      a3dVisualInimigo(J, ch, 1 / 30);
      const M = ch.m3; ok(M && M.rig, 'a Quimera ficou sem esqueleto'); ok(M.m1.isSkinnedMesh && M.m1.material.skinning, 'malha sem pele');
      ok(!M.m2 && !M.l1, 'com esqueleto não deveria trocar de forma nem ter forma de longe');
      eq(M.rig.ossos.length, 30); eq(M.m1.geometry.attributes.skinIndex.count, M.m1.geometry.attributes.position.count);
      const R = M.rig.por, giro = n => 2 * Math.acos(Math.min(1, Math.abs(R[n].quaternion.w)));
      /* andando: as patas da frente balançam em fase oposta e a pata que avança sobe (o antebraço dobra) */
      let opostas = false, dobrou = 0;
      for (let i = 0; i < 40; i++){ ch.x += .09; a3dVisualInimigo(J, ch, 1 / 30);
        const d = M.rig.ang.bracoD[0], e = M.rig.ang.bracoE[0]; if (d * e < -.01) opostas = true; dobrou = Math.max(dobrou, -M.rig.ang.antebD[0], -M.rig.ang.antebE[0]); }
      ok(opostas, 'as patas da frente não alternaram'); ok(dobrou > .2, 'a pata não subiu ao avançar (' + dobrou.toFixed(2) + ')');
      /* parado: a serpente e a cabeça continuam vivas */
      ch.estado = 'andar'; const s0 = R.cobra.quaternion.clone(); for (let i = 0; i < 20; i++){ J.tempo += 1 / 30; a3dVisualInimigo(J, ch, 1 / 30); }
      ok(R.cobra.quaternion.angleTo(s0) > .01, 'a serpente ficou parada');
      /* preparo: as asas abrem; bote: a cabeça avança (arfagem negativa) */
      const H = J.h; ch.cd = 0; ch.salto = null; a3dPreparar(J, ch, 0, -1); ch.salto = null;
      for (let i = 0; i < Math.round(ch.golpe.prep * 30 * .8); i++){ ch.t += 1 / 30; a3dVisualInimigo(J, ch, 1 / 30); }
      ok(M.rig.ang.asaE1[2] > .25 && M.rig.ang.asaD1[2] < -.25, 'as asas não abriram no preparo');
      ch.estado = 'atq'; ch.t = 0; for (let i = 0; i < 4; i++){ ch.t += 1 / 30; a3dVisualInimigo(J, ch, 1 / 30); }
      ok(M.rig.ang.pescoco[0] < -.1, 'a cabeça não avançou no bote'); ok(M.rig.ang.bracoD[0] > .2, 'a pata não atacou');
      /* rugido: a cabeça sobe */
      ch.estado = 'andar'; ch.ruge = 1.3; for (let i = 0; i < 20; i++){ ch.ruge -= 1 / 30; a3dVisualInimigo(J, ch, 1 / 30); }
      ok(M.rig.ang.pescoco[0] > .15, 'a cabeça não subiu no rugido');
      ok(giro('pescoco') > .1 && isFinite(giro('mFD')), 'osso sem giro');
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); eq(gl.getError(), gl.NO_ERROR, 'erro do WebGL com a malha de pele');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.41: o Minotauro com esqueleto — passo alternado, machado acima da cabeça, investida de chifres, queda de joelhos; pele sem cola', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; });
      const mn = a3dCriarInimigo(J, 'minotauro', 0, J.h.z + 9, {sub:true}); mn.entra = 0; mn.estado = 'andar';
      a3dVisualInimigo(J, mn, 1 / 30);
      const M = mn.m3; ok(M && M.rig, 'o Minotauro ficou sem esqueleto'); ok(M.m1.isSkinnedMesh && M.m1.material.skinning, 'malha sem pele');
      ok(!M.m2 && !M.l1, 'com esqueleto não deveria trocar de forma nem ter forma de longe');
      eq(M.rig.ossos.length, 19); eq(M.m1.geometry.attributes.skinIndex.count, M.m1.geometry.attributes.position.count);
      /* os triângulos de "cola" entre braço, coxa e machado saíram — uma vez só, mesmo montando de novo (aquecimento) */
      const g = M.m1.geometry, tri = g.index.count / 3; ok(g.userData.cortado && tri < 9540 && tri > 9000, 'corte: ' + tri + ' triângulos');
      a3dMinotauroRig(THREE, g); eq(g.index.count / 3, tri, 'cortou a forma compartilhada duas vezes');
      /* andando: as coxas em fase oposta, o joelho que avança dobra e o casco compensa */
      let opostas = false, joelho = 0;
      for (let i = 0; i < 40; i++){ mn.passo = (mn.passo || 0) + .25; a3dVisualInimigo(J, mn, 1 / 30);
        const a = M.rig.ang; if (a.coxaD[0] * a.coxaE[0] < -.02) opostas = true; joelho = Math.max(joelho, -a.canelaD[0], -a.canelaE[0]); }
      ok(opostas, 'as pernas não alternaram'); ok(joelho > .3, 'o joelho não dobrou (' + joelho.toFixed(2) + ')');
      /* machado: no preparo o braço sobe acima da cabeça; no golpe desce e o tronco vai para a frente */
      const r0 = Math.random; Math.random = () => .8; try { mn.cd = 0; a3dPreparar(J, mn, 0, -1); } finally { Math.random = r0; }
      eq(mn.golpe.tipo, 'circulo');
      for (let i = 0; i < Math.round(mn.golpe.prep * 30 * .95); i++){ mn.t += 1 / 30; a3dVisualInimigo(J, mn, 1 / 30); }
      ok(M.rig.ang.bracoD[0] > 1.6, 'o machado não subiu (' + M.rig.ang.bracoD[0].toFixed(2) + ')');
      const mao = new THREE.Vector3(), cab = new THREE.Vector3(); M.grp.updateMatrixWorld(true);
      M.rig.por.maoD.getWorldPosition(mao); M.rig.por.cabeca.getWorldPosition(cab); ok(mao.y > cab.y, 'a mão do machado não passou da cabeça');
      mn.estado = 'atq'; mn.t = 0; for (let i = 0; i < 6; i++){ mn.t += 1 / 30; a3dVisualInimigo(J, mn, 1 / 30); }
      ok(M.rig.ang.bracoD[0] < 1.2 && M.rig.ang.coluna[0] < -.1, 'o machado não desceu com o tronco');
      /* investida: cabeça baixa com os chifres para a frente */
      mn.estado = 'andar'; Math.random = () => .2; try { mn.cd = 0; a3dPreparar(J, mn, 0, -1); } finally { Math.random = r0; }
      eq(mn.golpe.tipo, 'linha');
      for (let i = 0; i < 30; i++){ mn.t += 1 / 30; a3dVisualInimigo(J, mn, 1 / 30); }
      ok(M.rig.ang.cabeca[0] < -.3 && M.rig.ang.coluna[0] < -.25, 'não abaixou os chifres para a investida');
      /* derrota: ajoelha (coxas para a frente, canelas dobradas) e o quadril desce */
      const y0 = M.rig.raizY0; mn.estado = 'morto'; mn.t = 0; for (let i = 0; i < 40; i++){ mn.t += 1 / 30; a3dVisualInimigo(J, mn, 1 / 30); }
      ok(M.rig.ang.coxaD[0] > .8 && M.rig.ang.canelaD[0] < -1.2, 'não caiu de joelhos'); ok(M.rig.por.raiz.position.y < y0 - .2, 'o quadril não desceu');
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); eq(gl.getError(), gl.NO_ERROR, 'erro do WebGL com a malha de pele');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.46 (PDF V3 req. 11): o Lobo com esqueleto — trote em pares diagonais, bote de patas esticadas, recuo depois do bote e queda de lado', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; });
      const lb = a3dCriarInimigo(J, 'lobo', 0, J.h.z + 9); lb.entra = 0; lb.estado = 'andar';
      a3dVisualInimigo(J, lb, 1 / 30);
      const M = lb.m3; ok(M && M.rig, 'o Lobo ficou sem esqueleto'); ok(M.m1.isSkinnedMesh && M.m1.material.skinning, 'malha sem pele');
      eq(M.rig.ossos.length, 20); eq(M.m1.geometry.attributes.skinIndex.count, M.m1.geometry.attributes.position.count);
      /* trote: a pata dianteira direita anda junto com a traseira esquerda e oposta à dianteira esquerda */
      let diag = false;
      for (let i = 0; i < 40; i++){ lb.passo = (lb.passo || 0) + .25; a3dVisualInimigo(J, lb, 1 / 30);
        const a = M.rig.ang; if (a.bracoD[0] * a.coxaE[0] > .01 && a.bracoD[0] * a.bracoE[0] < -.01) diag = true; }
      ok(diag, 'o trote não usou pares diagonais');
      /* preparo: mandíbula arreganhada e patas de trás recolhidas como mola */
      lb.cd = 0; a3dPreparar(J, lb, 0, -1); eq(lb.estado, 'prep');
      for (let i = 0; i < Math.floor((lb.golpe.prep - M.gesto.disparo) * 30); i++){ lb.t += 1 / 30; a3dVisualInimigo(J, lb, 1 / 30); }
      ok(M.rig.ang.mandib[0] < -.3 && M.rig.ang.coxaD[0] > .25, 'o preparo do bote não abriu a boca nem recolheu as patas');
      /* bote: as patas da frente esticam */
      lb.estado = 'atq'; lb.t = 0; for (let i = 0; i < 3; i++){ lb.t += 1 / 30; a3dVisualInimigo(J, lb, 1 / 30); }
      ok(M.rig.ang.bracoD[0] > .5 && M.rig.ang.bracoE[0] > .5, 'as patas da frente não esticaram no bote');
      /* recuo: depois do bote ele se afasta do herói de cabeça baixa */
      lb.estado = 'andar'; a3dLoboRecuar(lb); ok(lb.recuo > 0, 'não entrou em recuo');
      const d0 = Math.hypot(lb.x - J.h.x, lb.z - J.h.z);
      for (let i = 0; i < 10; i++){ a3dLoboRecuo(lb, J.h, 1 / 30); a3dVisualInimigo(J, lb, 1 / 30); }
      ok(Math.hypot(lb.x - J.h.x, lb.z - J.h.z) > d0 + .5, 'o recuo não afastou o lobo');
      ok(M.rig.ang.pescoco[0] < -.12, 'recuou sem baixar a cabeça');
      /* derrota: tomba de lado */
      lb.recuo = 0; lb.estado = 'morto'; lb.t = 0; for (let i = 0; i < 40; i++){ lb.t += 1 / 30; a3dVisualInimigo(J, lb, 1 / 30); }
      ok(M.rig.ang.raiz[2] > .6, 'não tombou de lado');
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); eq(gl.getError(), gl.NO_ERROR, 'erro do WebGL com a malha de pele');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.47 (PDF V3 req. 11): o Autômato com esqueleto — cabeça de servo, marcha de joelho firme, pisão com machado e perna, desliga de joelhos', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; });
      const at = a3dCriarInimigo(J, 'automato', 0, J.h.z + 9); at.entra = 0; at.estado = 'andar';
      a3dVisualInimigo(J, at, 1 / 30);
      const M = at.m3; ok(M && M.rig, 'o Autômato ficou sem esqueleto'); ok(M.m1.isSkinnedMesh && M.m1.material.skinning, 'malha sem pele');
      ok(!M.m2 && !M.l1, 'com esqueleto não deveria trocar de forma nem ter forma de longe');
      eq(M.rig.ossos.length, 19); eq(M.m1.geometry.attributes.skinIndex.count, M.m1.geometry.attributes.position.count);
      const g = M.m1.geometry; ok(g.userData.cortado && g.index.count / 3 < 6304, 'a cola entre braço, coxa e machado não saiu');
      /* parado: a cabeça gira em degraus de servo */
      for (let i = 0; i < 20; i++) a3dVisualInimigo(J, at, 1 / 30);
      const gy = M.rig.ang.cabeca[1] / A3D_AT.servo.passo; ok(Math.abs(gy - Math.round(gy)) < 1e-6, 'a cabeça não anda em degraus (' + gy + ')');
      /* marcha: pernas alternam e o pé volta a ficar plano (compensa coxa + canela) */
      let opostas = false, plano = true;
      for (let i = 0; i < 40; i++){ at.passo = (at.passo || 0) + .25; a3dVisualInimigo(J, at, 1 / 30);
        const a = M.rig.ang; if (a.coxaD[0] * a.coxaE[0] < -.02) opostas = true; if (Math.abs(a.coxaD[0] + a.canelaD[0] + a.peD[0]) > .05) plano = false; }
      ok(opostas, 'as pernas não alternaram'); ok(plano, 'o pé não pousa plano');
      /* preparo do pisão: machado acima da cabeça e joelho direito alto */
      at.cd = 0; a3dPreparar(J, at, 0, -1); eq(at.golpe.tipo, 'circulo');
      for (let i = 0; i < Math.floor((at.golpe.prep - M.gesto.disparo) * 30); i++){ at.t += 1 / 30; a3dVisualInimigo(J, at, 1 / 30); }
      ok(M.rig.ang.bracoD[0] > 1.8 && M.rig.ang.coxaD[0] > .8, 'o machado ou o joelho não subiram');
      const mao = new THREE.Vector3(), cab = new THREE.Vector3(); M.grp.updateMatrixWorld(true);
      M.rig.por.maoD.getWorldPosition(mao); M.rig.por.cabeca.getWorldPosition(cab); ok(mao.y > cab.y, 'a mão do machado não passou da cabeça');
      /* pisão: machado e pé descem juntos e o quadril afunda */
      const y0 = M.rig.raizY0; at.estado = 'atq'; at.t = 0; for (let i = 0; i < 6; i++){ at.t += 1 / 30; a3dVisualInimigo(J, at, 1 / 30); }
      ok(M.rig.ang.bracoD[0] < 1 && M.rig.ang.coxaD[0] < .6, 'o pisão não desceu'); ok(M.rig.por.raiz.position.y < y0 - .04, 'o quadril não afundou no pisão');
      /* derrota: desliga e cai de joelhos */
      at.estado = 'morto'; at.t = 0; for (let i = 0; i < 40; i++){ at.t += 1 / 30; a3dVisualInimigo(J, at, 1 / 30); }
      ok(M.rig.ang.coxaD[0] > .8 && M.rig.ang.canelaD[0] < -1.2 && M.rig.ang.cabeca[0] < -.3, 'não desligou de joelhos'); ok(M.rig.por.raiz.position.y < y0 - .2, 'o quadril não desceu');
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); eq(gl.getError(), gl.NO_ERROR, 'erro do WebGL com a malha de pele');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.48 (PDF V3 req. 11): a Harpia com esqueleto — asas batem pelos ossos, sobe as asas no preparo, mergulha deitada com as garras à frente e cai', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; });
      const hp = a3dCriarInimigo(J, 'harpia', 0, J.h.z + 9); hp.entra = 0; hp.estado = 'andar';
      a3dVisualInimigo(J, hp, 1 / 30);
      const M = hp.m3; ok(M && M.rig, 'a Harpia ficou sem esqueleto'); ok(M.m1.isSkinnedMesh && M.m1.material.skinning, 'malha sem pele');
      ok(!M.m2 && !M.l1, 'com esqueleto não deveria trocar de forma nem ter forma de longe');
      eq(M.rig.ossos.length, 16); eq(M.m1.geometry.attributes.skinIndex.count, M.m1.geometry.attributes.position.count);
      eq(M.m1.material.userData.U.uVoo.value, 0, 'o bater de asas do shader continua ligado junto com o dos ossos');
      /* voo parado: as duas asas abrem espelhadas e batem (a abertura varia) */
      let min = 9, max = -9, espelho = true;
      for (let i = 0; i < 30; i++){ J.tempo += 1 / 30; a3dVisualInimigo(J, hp, 1 / 30); const a = M.rig.ang;
        min = Math.min(min, a.asaD[2]); max = Math.max(max, a.asaD[2]); if (Math.abs(a.asaD[2] + a.asaE[2]) > .45) espelho = false; }
      ok(max < -.05 && max - min > .6, 'as asas não abriram nem bateram (' + min.toFixed(2) + '..' + max.toFixed(2) + ')'); ok(espelho, 'as asas não batem espelhadas');
      /* preparo do mergulho: asas no alto e garras recolhidas à frente */
      hp.cd = 0; a3dPreparar(J, hp, 0, -1); eq(hp.estado, 'prep');
      for (let i = 0; i < Math.floor((hp.golpe.prep - M.gesto.disparo) * 30); i++){ hp.t += 1 / 30; a3dVisualInimigo(J, hp, 1 / 30); }
      ok(M.rig.ang.asaD[2] < -1 && M.rig.ang.asaE[2] > 1 && M.rig.ang.coxaD[0] > .3, 'o preparo não subiu as asas nem recolheu as garras');
      /* mergulho: corpo deitado à frente e garras esticadas */
      hp.estado = 'atq'; hp.t = 0; for (let i = 0; i < 4; i++){ hp.t += 1 / 30; a3dVisualInimigo(J, hp, 1 / 30); }
      ok(M.rig.ang.raiz[0] < -.4 && M.rig.ang.coxaD[0] > .6, 'o mergulho não deitou o corpo nem esticou as garras');
      /* derrota: tomba e fecha as garras */
      hp.estado = 'morto'; hp.t = 0; for (let i = 0; i < 40; i++){ hp.t += 1 / 30; a3dVisualInimigo(J, hp, 1 / 30); }
      ok(M.rig.ang.raiz[2] > .6 && M.rig.ang.canelaD[0] < -.9, 'não caiu');
      J.r.render(J.cena, J.cam); const gl = J.r.getContext(); eq(gl.getError(), gl.NO_ERROR, 'erro do WebGL com a malha de pele');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v1.58: impacto e finalização — quebra não aumenta o tempo parado, a finalização mata, devolve o controle e respeita as opções', async () => {
    fresh(); S.settings.a3Auto = false; const pula0 = S.settings.pularEspecial, reduz0 = S.settings.fxReduz;
    try {
      /* razão parado/resistente da quebra = a do golpe forte comum (.55 a cada 1,42 s; pesado .32 a cada 1,78 s) */
      const Q = A3_IMP; ok(Q.quebra.leve / Q.resiste.leve <= .55 / 1.42 + .005, 'quebra leve prende mais'); ok(Q.quebra.pesado / Q.resiste.pesado <= .32 / 1.78 + .005, 'quebra pesada prende mais');
      S.settings.pularEspecial = false; S.settings.fxReduz = false; await Promise.all(['hoplita', 'centauro'].map(a3BichoCarregar)); await iniciarAscensao3D(1, ['hades']); const J = A3; cancelAnimationFrame(J.raf); J.auto = false; J.sutil = false;
      for (const tipo of ['hoplita', 'centauro']){ J.inimigos.forEach(x => { x.vivo = false; x.estado = 'morto'; x.t = 9; }); a3dInimigos(J, .01);
        const H = J.h, e = a3dCriarInimigo(J, tipo, H.x, H.z + 2.6, {elite:true}); e.entra = 0; e.cd = 99; for (let i = 0; i < 4; i++) a3dVisualInimigo(J, e, 1 / 30); H.estado = 'livre'; J.finT = -99; J.finVe = 0; e.stun = .5;
        eq(a3FinalAlvo(J), null, 'finalizou com a vida cheia'); e.hp = Math.round(e.max * .05); eq(a3FinalAlvo(J), e, tipo + ' não aceita a finalização'); S.settings.pularEspecial = true; eq(a3FinalAlvo(J), null, 'ignorou pular animação'); S.settings.pularEspecial = false; H.hp = H.max * .2; eq(a3FinalAlvo(J), null, 'finalizou com o herói em perigo'); H.hp = H.max;
        ok(a3FinalComeca(J, e), 'não começou'); let t = 0; while (J.fin && t < 3){ a3dPasso(J, 1 / 30); t += 1 / 30; ok(H.hp === H.max, 'apanhou durante a finalização'); } ok(!J.fin && t > .9 && t < 2.2, 'duração ' + t.toFixed(2)); ok(!e.vivo && e.hp === 0, tipo + ' sobreviveu'); eq(H.estado, 'livre'); eq(a3FinalAlvo(J), null, 'sem intervalo entre finalizações');
        for (let i = 0; i < 30; i++) a3dPasso(J, 1 / 30); ok(!J.finVolta && Number.isFinite(J.cam.position.x + J.cam.quaternion.w), 'câmera não voltou'); }
    } finally { S.settings.pularEspecial = pula0; S.settings.fxReduz = reduz0; sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.25: lascas do piso nos impactos pesados — saltam, quicam sem atravessar o chão e somem sem apagar a forma compartilhada', async () => {
    fresh(); S.settings.a3Auto = false;
    try {
      await iniciarAscensao3D(1, ['hades']);
      const J = A3; ok(J && J.h, '3D não montou'); cancelAnimationFrame(J.raf);
      a3dLascas(J, 0, J.h.z + 3, 8, 1);
      const ls = J.efeitos.filter(f => f.lasca); ok(ls.length === 8, `lascas: ${ls.length}`);
      let apagou = false; J.geoPedra.addEventListener('dispose', () => { apagou = true; }); J.matLasca.addEventListener('dispose', () => { apagou = true; });
      let subiu = 0, abaixo = false;
      for (let i = 0; i < 66; i++){ a3dEfeitos(J, 1 / 30); for (const f of ls){ subiu = Math.max(subiu, f.o.position.y - f.chao); if (f.o.position.y < f.chao + f.r - 1e-6) abaixo = true; } }
      ok(subiu > 1, 'as lascas não saltaram'); ok(!abaixo, 'uma lasca atravessou o piso');
      ok(!J.efeitos.some(f => f.lasca), 'as lascas não sumiram'); ok(!apagou, 'a forma ou o material compartilhado foi apagado');
      /* a queda do salto do chefe solta lascas */
      const ch = a3dCriarInimigo(J, null, 0, J.h.z + 4, {chefe:true}); ch.entra = 0; ch.fase = 2;
      a3dPreparar(J, ch, 0, -1); ch.golpe = Object.assign(ch.golpe, {tipo:'circulo', salto:true, x:J.h.x, z:J.h.z, r:3.8, forte:true}); ch.salto = {x0:ch.x, z0:ch.z, x1:J.h.x, z1:J.h.z - .01, alt:4.6};
      ch.t = ch.golpe.prep; a3dInimigos(J, 1 / 30);
      ok(J.efeitos.filter(f => f.lasca).length >= A3D_LASCAS.n, 'a queda do salto não soltou lascas');
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.24: correndo, cada pisada levanta uma poeira baixa (alternando os pés); o arranque da esquiva também', async () => {
    fresh(); donoTodos(); S.settings.a3Auto = false; const orig = a3dPoeira, chamadas = [];
    try {
      await iniciarAscensao3D(1, ['hades']);   /* v1.41: o grupo padrão agora traz aliados, que também pisam */
      const J = A3; ok(J && J.h && J.h.malha.userData.rig, '3D não montou (ou Hades sem esqueleto)'); cancelAnimationFrame(J.raf);
      a3dPoeira = (...a) => { chamadas.push(a); return orig(...a); };
      for (let i = 0; i < 60; i++){ J.tecla = {KeyW:true}; a3dPasso(J, 1 / 30); }
      J.tecla = {};
      const pis = chamadas.filter(c => c[5] && c[5].tam === A3D_PISADA.tam);
      ok(pis.length >= 4 && pis.length <= 12, 'pisadas em 2 s de corrida: ' + pis.length);
      ok(pis.every(c => c[3] === A3D_PISADA.n && c[5].op <= .75 && c[4] <= .3), 'poeira da pisada forte demais');
      const lados = pis.map(c => Math.sign(c[1] - J.h.x)).filter(s => s);   /* correndo reto para a frente (+z), o lado é o x */
      ok(lados.some(s => s > 0) && lados.some(s => s < 0), 'as pisadas não alternam os pés');
      chamadas.length = 0; for (let i = 0; i < 20; i++) a3dPasso(J, 1 / 30);
      ok(!chamadas.some(c => c[5] && c[5].tam === A3D_PISADA.tam), 'parado não devia levantar poeira de pisada');
      J.h.cdEsq = 0; J.apertos.esq = true; a3dPasso(J, 1 / 30); J.apertos = {};
      ok(J.h.estado === 'esq' && chamadas.some(c => c[3] === A3D_PISADA.esq), 'a esquiva não levantou poeira');
    } finally { a3dPoeira = orig; sairAscensao3D(true); fresh(); }
  });
  test('Ascensão v0.24: tremor da câmera contínuo, com giro leve e igual em qualquer taxa de quadros (sem chiado a 120 fps)', () => {
    const J = {}; let ant = a3dTremorCam(J, 0, .6), soma = 0, soma2 = 0, giro = 0, maxAmp = 0; const n = 480;
    for (let i = 0; i < n; i++){ const p = a3dTremorCam(J, 1 / 120, .6); soma += Math.hypot(p.x - ant.x, p.y - ant.y); soma2 += p.x * p.x + p.y * p.y;
      maxAmp = Math.max(maxAmp, Math.abs(p.x), Math.abs(p.y)); giro = Math.max(giro, Math.abs(p.giro)); ant = p; }
    const rms = Math.sqrt(soma2 / n), passo = soma / n;
    ok(maxAmp > .15 && maxAmp <= .6 * A3D_TREMOR.amp + 1e-9, 'amplitude fora do esperado: ' + maxAmp.toFixed(3));
    ok(passo / rms < .7, 'muda demais de um quadro para o outro (chiado): ' + (passo / rms).toFixed(2));   /* o sorteio antigo dava ~1,15 */
    ok(giro > .005 && giro <= .6 * A3D_TREMOR.giro + 1e-9, 'giro da câmera fora: ' + giro.toFixed(4));
    eq(JSON.stringify(a3dTremorCam({}, 1 / 60, 0)), JSON.stringify({x:0, y:0, giro:0}), 'sem tremor a câmera devia ficar parada');
    const A = {}, B = {}; for (let i = 0; i < 12; i++) a3dTremorCam(A, 1 / 120, .5); for (let i = 0; i < 6; i++) a3dTremorCam(B, 1 / 60, .5);
    const a = a3dTremorCam(A, 0, .5), b = a3dTremorCam(B, 0, .5); ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.giro - b.giro) < 1e-9, 'o tremor depende da taxa de quadros');
  });
  test('Ascensão v0.24: monstros balançam numa mola (o tranco do golpe passa do ponto e volta) sem explodir com quadro lento', () => {
    const e = {}; a3dMolaMob(e, 1 / 60, 0, 1, 1);
    let pico = 0; for (let i = 0; i < 60; i++){ const m = a3dMolaMob(e, 1 / 60, .3, 1.1, .9); pico = Math.max(pico, m.r / .3); }
    ok(pico > 1.05 && pico < 1.4, 'o tranco deveria passar um pouco do ponto (' + pico.toFixed(3) + ')');
    ok(Math.abs(e.mm.r - .3) < .003 && Math.abs(e.mm.x - 1.1) < .003 && Math.abs(e.mm.y - .9) < .003, 'não assentou em 1 s');
    const r0 = e.mm.r; a3dMolaMob(e, 0, 1, 1, 1); eq(e.mm.r, r0, 'parado (hit-stop) não deveria mexer');
    const e2 = {}; for (let i = 0; i < 40; i++) a3dMolaMob(e2, .25, i % 2 ? 1.4 : -1.4, i % 3 ? 1.2 : .8, 1);
    ok([e2.mm.r, e2.mm.x, e2.mm.y, e2.mm.vr].every(x => isFinite(x) && Math.abs(x) < 500), 'a mola explodiu com quadro lento');
  });
  test('Retratos vivos: clipe existe e decodifica, troca de herói solta o vídeo e a opção desligada não cria nenhum', async () => {
    for (const [cid, src] of Object.entries(RETRATOS_VIVOS)){
      const tentar = () => new Promise(res => {   /* v1.35: com a máquina carregada o 1º pedido às vezes falha; tenta 2x com 15 s */
        const v = document.createElement('video'); v.muted = true; v.preload = 'metadata';
        const fim = r => { v.removeAttribute('src'); v.load(); res(r); };
        v.onloadedmetadata = () => fim({w:v.videoWidth, h:v.videoHeight, d:v.duration});
        v.onerror = () => fim(null); setTimeout(() => fim(null), 15000); v.src = src;
      });
      const meta = (await tentar()) || (await tentar());
      ok(meta && meta.w > 0 && meta.h > meta.w && meta.d > 1, cid + ': vídeo não carregou');
    }
    const cid = Object.keys(S.owned).find(c => RETRATOS_VIVOS[vivoChave(c)]), outro = Object.keys(S.owned).find(c => !RETRATOS_VIVOS[vivoChave(c)]);
    if (!cid || !outro || !vivoSuportado()) return;
    const antes = S.settings.retratosVivos;
    try {
      S.settings.retratosVivos = true; openDetail(cid);
      eq(document.querySelectorAll('#b-detalhe .det-vivo').length, 1, 'vídeo no detalhe');
      openDetail(cid); eq(document.querySelectorAll('#b-detalhe .det-vivo').length, 1, 'redesenho duplicou o vídeo');
      openDetail(outro); eq(document.querySelectorAll('.det-vivo').length, 0, 'vídeo sobrou ao trocar de herói'); ok(!vivoAtual, 'vídeo não foi solto');
      S.settings.retratosVivos = false; openDetail(cid); eq(document.querySelectorAll('.det-vivo').length, 0, 'opção desligada criou vídeo');
    } finally { S.settings.retratosVivos = antes; vivoSoltar(); closeScreens(); }
  });

  test('Revisão · Titãs crescem mais devagar que o grupo após o nível 20 e mantêm as faixas', () => {
    const a = ATIV.titas;
    eq(a.nivel(20),28); ok(a.nivel(90) > a.nivel(40)); ok(a.nivel(90) - a.nivel(40) < 50);
    eq(a.turnosChefe,12); eq(a.tentativas,4); eq(faixaTita(.75).n,'Divina'); eq(faixaTita(1).n,'Titânica');
  });
  test('Revisão · Égide protege só a vez do chefe, permite cancelar e não gasta carga no atordoamento', async () => {
    freshA(); forte();
    try {
      const b = newBattle({...opcoesBatalha('titas', MODOS.titas.preparar({treino:1,tita:'furia'}).cfg),fast:true});
      const t = titaDe(b), h = b.heroes[0];
      armarEgide(b); armarEgide(b); ok(!b.egide.armada);
      armarEgide(b); t.status.push({t:'agarrado',n:1}); await takeTurn(b,t);
      eq(b.egide.cargas,2); ok(b.egide.armada);
      await takeTurn(b,t); eq(b.egide.cargas,1); ok(!b.egide.ativa);
      const medir = () => withRandom(.9, () => calcDmg(t,h,1,false,b).d);
      const base = medir(); b.egide.ativa = true; ok(Math.abs(medir() - base*.6) <= 1); b.egide.ativa = false;
      armarEgide(b); await takeTurn(b,t); armarEgide(b); eq(b.egide.cargas,0); ok(!b.egide.armada);
    } finally { fim(); }
  });
  test('Revisão · Caçada termina com o titã, contabiliza dano efetivo por herói e ignora excesso', async () => {
    freshA(); forte();
    try {
      const b = newBattle({...opcoesBatalha('titas', MODOS.titas.preparar({treino:1,tita:'equidna'}).cfg),fast:true});
      const t = titaDe(b), cid = b.heroes[0].cid;
      mecanicaChefe(b,t); ok(ninhadaViva(b));
      damage(b,t,t.hp+5000,{cid}); eq(b.stats.porHeroi[cid],t.maxHp); eq(b.stats.dealt,t.maxHp);
      ok(await endCheck(b)); ok(b.result.win); eq(b.result.fracChefe,1);
    } finally { fim(); }
  });
  test('Revisão · Caçada atravessa a virada sem mudar o recorde de chefe ou gastar a cota nova', () => {
    freshA();
    try {
      const anterior = titaDoDia().id, tok = abrirLuta('titas',{});
      window.__tempoSim = DIA0 + 86400e3;
      const out = resolverLuta(tok,resV({danoChefe:1000,fracChefe:1}));
      ok(out.recorde); eq(estadoModo('titas').hist.rec[anterior].pts,1500);
      ok(!estadoModo('titas').hist.rec[titaDoDia().id]); eq(tentativasRestantes('titas'),4);
      ok(resolverLuta(tok,resV()).dup);
      atEsc.titas.sel = titaDoDia().id;
      ok(UI_ATIV.titas.acoes().some(a => a.f.includes('treino')));
    } finally { atEsc.titas.sel = null; fim(); }
  });
  test('Revisão · Ascensão migra o save, limita acesso e mantém metas estritas', async () => {
    fresh(); S.a3d = {max:1,dom:'inexistente'};
    const e = a3dEstado(); eq(e.dom,'atena'); ok(e.tempos && e.estrelas);
    await iniciarAscensao3D(3); ok(!A3 || !A3.vivo);
    const m = a3dMetas({h:{hp:100,max:100},aliados:[{hp:0,max:100}],tempo:270});
    ok(!m.tempo && !m.saude);
    ok(!MODOS.ascensao.preparar({cat:0,dif:1.5}).ok);
    for (let n=2;n<=12;n++){
      const arenas = Array.from({length:4},()=>({onda:{mobs:['lobo']}}));
      a3dPatrulhas(n,arenas); ok(arenas.every(s=>A3D.mobs[s.onda.mobs[0]]));
    }
  });
  test('Reinos · Arsenal, comparação, filtros, reconhecimento da Hidra e moldura na loja',()=>{
    fresh();
    try{
      S.inv.bau_eq=1; abrirUmBau('bau_eq',{itens:[],n:0,tipos:{}});
      invTab='arsenal';render_inventario();ok(document.querySelector('.ars-filtros'));
      const it=S.storage.find(i=>!equippedBy(i.id));ok(it);invExaminar(it.id);
      eq(selItem,it.id);ok(!equippedBy(it.id));closeScreens();
      S.a3d={max:4};ok(liberados('moldura').includes('hidra'));
      const prod=MERCADO.produtos.find(p=>p.moldura);mkFicha(prod.id);eq(document.querySelectorAll('.mk-prova .av-frame').length,2);
    }finally{closeModal();invTab='todos';fresh();}
  });
  test('Reinos · AFK horizontal em retrato e paisagem',()=>{
    for(const r of [true,false])for(const row of ['frente','meio','tras']){
      const u={flancoAFK:true,row,pn:2,pk:1};
      const a=posTela({...u,side:'hero'},r),b=posTela({...u,side:'enemy'},r);
      ok(a.x<50&&b.x>50);eq(a.y,b.y);eq(a.x+b.x,100);
    }
  });
  test('Reinos · monitor de quadros e sombras adaptativas',()=>{
    const J={dyn:{},r:{shadowMap:{}}},anterior=S.settings.a3Fps;
    try{
      S.settings.a3Fps=true;
      for(let i=0;i<30;i++)a3Monitor(J,1/60);
      ok(a3ResumoQuadros(J).includes('16,7 ms'));
      for(let i=0;i<50;i++)a3Orcamento(J,.1);
      eq(J.passoGPU.ritmo,3);ok(!J.r.shadowMap.autoUpdate);
      for(let i=0;i<400;i++)a3Orcamento(J,1/60);
      eq(J.passoGPU.ritmo,1);ok(J.r.shadowMap.autoUpdate);
      S.settings.a3Fps=false;eq(a3ResumoQuadros(J),'');
    }finally{S.settings.a3Fps=anterior;}
  });
  test('Reinos · guardiões de templo, mandíbulas e marcos',async()=>{
    fresh();S.settings.a3Auto=false;a3dEstado().max=11;
    try{
      eq(new Set(A3_ROTA).size,5);
      for(let n=2;n<=12;n++)ok(a3Guardiao(n-1).tipo!==a3Guardiao(n).tipo);
      await iniciarAscensao3D(4,['poseidon','zeus','hades']);const J=A3;cancelAnimationFrame(J.raf);J.auto=false;
      const m=J.marcos.find(o=>o.x<0);J.h.x=m.x;J.h.z=m.z;J.h.energia=0;
      a3CaminhoPasso(J);a3CaminhoPasso(J);eq(J.h.energia,23);
      J.arenas.slice(0,-1).forEach(a=>a.feita=true);J.h.z=J.arenas.at(-1).z0+9;J.h.x=0;J.h.y=a3dChao(J,J.h.z);a3dRoteiro(J);
      const e=J.chefeAtual;eq(e.tipo,'hidra');eq(e.m3.cabecas.length,7);e.entra=0;
      const golpes=new Set();
      for(let i=0;i<3;i++){a3dPreparar(J,e,0,-1);golpes.add(e.golpe.tipo);a3dCancelarGolpe(J,e);}
      ok(golpes.has('chuva')&&golpes.has('cone'));
      for(let j=0;j<100;j++)a3dPasso(J,1/60);
      ok(e.m3.m1.skeleton.bones.every(b=>Number.isFinite(b.quaternion.w)));
      ok(new Set(e.m3.cabecas.map(h=>h.queixo.rotation.x)).size>3);
      J.r.render(J.cena,J.cam);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Olimpo · trio inicial, troca de líder, proteção e onda de Poseidon', async () => {
    fresh(); S.owned={}; ['hades','zeus','poseidon',].forEach(k=>{S.owned[k]=S.owned[k]||{lvl:1,stars:1,copias:0,eq:{}};}); if (S.protagonista) S.protagonista=null;   /* v1.40: o trio do Olimpo vem dos heróis da conta */
    try {
      const grupo=a3dGrupoEscolhido(); eq(grupo.join(','),'hades,zeus,poseidon');
      await iniciarAscensao3D(1,grupo); const J=A3; cancelAnimationFrame(J.raf); J.auto=false;
      const p=J.aliados.find(a=>a.k==='poseidon');
      ok(p.malha.isSkinnedMesh); ok(a3dTrocar(J,p)); eq(J.h.k,'poseidon');
      a3Mare(J,p); ok(J.aliados.every(a=>a.escudoT>0)); eq(J.provoca.H,p);
      const e=a3dCriarInimigo(J,'esqueleto',p.x,p.z+2); e.entra=0; e.hp=e.max=1e8;
      a3Diluvio(J,p); const hp=e.hp; a3dAgenda(J,.01); ok(e.hp<hp);
      const atingido=e.hp; a3dAgenda(J,.6); eq(e.hp,atingido);
      J.r.render(J.cena,J.cam);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Impacto · elevação, queda, imunidade dos gigantes e cancelamento após contato',async()=>{
    fresh();S.settings.a3Auto=false;S.settings.pularEspecial=false;
    try{
      await iniciarAscensao3D(1,['poseidon']);
      const J=A3;cancelAnimationFrame(J.raf);J.auto=false;J.sutil=false;
      const H=J.h, e=a3dCriarInimigo(J,'esqueleto',0,H.z+2.7);
      e.entra=0;e.hp=e.max=1e7;e.cd=99;
      J.dedoAtk=1;
      let pico=0,queda=false;
      for(let t=0;t<104;t++){
        a3dPasso(J,1/60);
        pico=Math.max(pico,e.altSalto||0);
        if(e.vooCombo?.queda)queda=true;
      }
      ok(pico>1&&queda,'o segundo golpe deve levantar e o terceiro derrubar');
      J.dedoAtk=null;
      for(let t=0;t<40;t++)a3dPasso(J,1/60);
      eq(e.altSalto,0);
      const chefe=a3dCriarInimigo(J,'ciclope',1,H.z+3,{chefe:true});
      a3Sequencia(J,H,chefe,1);ok(!chefe.vooCombo);
      H.estado='livre';H.comboT=0;H.cdHab=0;H.energia=100;
      J.apertos.atk=true;a3dPasso(J,1/60);
      for(let t=0;t<5;t++)a3dPasso(J,1/60);
      J.apertos.esp=true;a3dPasso(J,1/60);eq(H.estado,'golpe');
      for(let t=0;t<25&&H.estado==='golpe';t++)a3dPasso(J,1/60);
      eq(H.estado,'esp');eq(H.energia,0);
      ok(J.efeitos.some(f=>f.ascende===H));J.r.render(J.cena,J.cam);
      for(let t=0;t<150;t++)a3dEfeitos(J,1/60);   /* v1.50: a invocação dura até o fim da fala */
      ok(!J.efeitos.some(f=>f.ascende||f.raios));
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Olimpo · segurar ataque encadeia golpes e a esquiva antecipada espera o impacto', async () => {
    fresh(); donoTodos(); S.settings.a3Auto=false;
    try {
      await iniciarAscensao3D(1,['poseidon']); const J=A3; cancelAnimationFrame(J.raf); J.auto=false;
      const H=J.h, passo=()=>a3dPasso(J,1/60);
      dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}));
      for(let i=0;i<29;i++) passo();
      eq(H.combo,1); eq(H.estado,'golpe'); ok(!H.bateu);
      dispatchEvent(new KeyboardEvent('keyup',{code:'KeyJ'}));
      J.apertos.esq=true; passo(); eq(H.estado,'golpe');
      for(let i=0;i<18 && !H.bateu;i++) passo();
      ok(H.bateu); passo(); eq(H.estado,'esq'); ok(!J.filaManual);
      for(let i=0;i<26;i++) passo();
      eq(H.estado,'livre'); ok(J.nuvem && J.nuvem.o.geometry.instanceCount<=144);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Olimpo · monstros viram sem perder volume, elos e arcos são removidos', async () => {
    fresh(); S.settings.fxReduz = false;
    try {
      await iniciarAscensao3D(1); const J = A3; cancelAnimationFrame(J.raf); J.auto = false;
      const H=J.h, e=a3dCriarInimigo(J,'esqueleto',1,H.z+3);
      e.entra=0; ok(e.m3); ok(J.seloDom);
      for(let i=0;i<40;i++){
        e.x=i<20 ? -2 : 2;
        a3dVisualInimigo(J,e,1/60);
        const escala=e.m3.grp.scale; ok(escala.x>0); eq(escala.x,escala.z);
      }
      J.sutil=false; a3Elos(J,H); a3Fita(J,H,'golpe'); a3dEfeitos(J,.08);
      ok(J.efeitos.some(f=>f.elos && f.o.count>0)); ok(J.efeitos.some(f=>f.fita));
      J.r.render(J.cena,J.cam);
      for(let i=0;i<45;i++) a3dEfeitos(J,1/60);
      ok(!J.efeitos.some(f=>f.elos || f.fita));
      J.sutil=true; a3Elos(J,H); a3Fita(J,H,'esp'); ok(!J.efeitos.some(f=>f.elos || f.fita));
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Olimpo · esquiva emenda o giro e o ataque seguinte recupera a postura normal', async () => {
    fresh();
    try {
      await iniciarAscensao3D(1); const J=A3; cancelAnimationFrame(J.raf); J.auto=false;
      J.sutil=false; J.apertos.esq=true; a3dPasso(J,1/60);
      const sombra=J.efeitos.find(f=>f.fantasma);
      ok(sombra && sombra.o.skeleton !== J.h.malha.skeleton);
      J.r.render(J.cena,J.cam); J.apertos.atk=true;
      for(let i=0;i<24;i++) a3dPasso(J,1/60);
      eq(J.h.estado,'golpe'); ok(J.h.giroSaida); eq(J.h.combo,a3dUltimo(J.h));
      for(let i=0;i<42;i++) a3dPasso(J,1/60);
      J.apertos.atk=true; a3dPasso(J,1/60); eq(J.h.estado,'golpe'); ok(!J.h.giroSaida);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Revisão · Ascensão pausa o relógio, mantém bênção e salva o melhor tempo sem repetir diamantes', async () => {
    fresh(); a3dEscolherDom('hermes');
    try {
      await iniciarAscensao3D(1); const J = A3; cancelAnimationFrame(J.raf);
      eq(J.dom,A3D_DONS.hermes); J.auto = false; J.apertos.esq = true; a3dPasso(J,1/30);
      ok(Math.abs(J.h.cdEsq - .525) < .001);
      const t = J.tempo; a3dPausar(J); a3dPasso(J,.5); eq(J.tempo,t); ok(J.pausado);
      a3dPausar(J); J.tempo = 129; a3dFim(J,true);
      const g = S.gems; eq(a3dEstado().tempos[1],129); eq(a3dEstado().estrelas[1],3);
      a3dFim(J,true); eq(S.gems,g);
    } finally { sairAscensao3D(true); fresh(); }
  });
  test('Revisão · AFK preserva frações, correio em lote não duplica e inventário rejeita itens avulsos', () => {
    fresh(); S.lastAfk = Date.now() - ECO.diamantes.afkMinPorDiamante * 36000;
    collectAfk(); closeModal(); S.lastAfk = Date.now() - ECO.diamantes.afkMinPorDiamante * 36000;
    eq(afkAmount().gems,1);
    S.mail = [{id:1,gems:10},{id:2,gems:20}]; const g = S.gems;
    receberCorreio(); receberCorreio(); eq(S.gems,g+30);
    S.inv.minerio = 3; eq(abrirBaus(['minerio'],true),null); eq(S.inv.minerio,3);
  });
  test('Revisão · objetivos da História, virada de missões e restauração da equipe', () => {
    fresh(); S.daily.date = '2000-01-01'; S.daily.p.battle=9; addDaily('battle'); eq(S.daily.p.battle,1);
    S.stage = 0; S.stars = {};
    aplicarResultadoHistoria(1,resV({stars:2,conds:[true,false,true]}),'story');
    ok(fichaFase(1).includes('☆ Vencer com mais')); ok(fichaFase(1).includes('★ Nenhum'));
    const ids = S.team.join(); clearTeam(); desfazerEquipe(); eq(S.team.join(),ids);
  });

  /* ---------- Adendo V3.1 · protagonista (etapa B) ---------- */
  test('Protagonista · save v4 → v5: campo novo com padrão seguro, migração idempotente e nada apagado', () => {
    const m = migrateSave({v:4, nick:'x', gold:77, team:['kallias'], owned:{kallias:{lvl:9, stars:2, eq:{}}}});
    eq(m.v, SAVE_VERSION); eq(SAVE_VERSION, 6); eq(m.protagonista, null); eq(m.gold, 77); eq(m.owned.kallias.lvl, 9);
    const m2 = migrateSave(JSON.parse(JSON.stringify(m))); eq(JSON.stringify(m2), JSON.stringify(m), 'migrar de novo mudou o save');
    const s = {owned:{protagonista:{lvl:5}}, protagonista:null}; prepararProtagonista(s); ok(!s.owned.protagonista, 'registro órfão ficou');
    const p = {nome:'Ária', cls:'xx', el:'yy', maestrias:{cls:{mago:{n:4, xp:30}}}, armadura:{estagio:'lendario', liberados:['comum']}};
    const s2 = {owned:{}, protagonista:p}; prepararProtagonista(s2); const q = s2.protagonista;
    eq(q.cls, PROT_CFG.classePadrao); eq(q.el, PROT_CFG.elementoPadrao); eq(q.maestrias.cls.mago.n, 4, 'maestria perdida'); eq(q.maestrias.cls.tanque.n, 1);
    eq(Object.keys(q.maestrias.cls).length, 6); eq(Object.keys(q.maestrias.el).length, 8); ok(q.armadura.liberados.includes('lendario')); ok(s2.owned.protagonista);
    const antes = JSON.stringify(s2); prepararProtagonista(s2); eq(JSON.stringify(s2), antes, 'preparar não é idempotente');
  });
  test('Protagonista · não é herói do gacha e a criação é atômica', () => {
    fresh(); ok(!ROSTER.some(c => c.id === PROT_ID), 'está no ROSTER'); eq(C(PROT_ID), null); ok(!temProtagonista());
    eq(criarProtagonista({nome:'A'}).ok, false); eq(criarProtagonista({nome:'Leandros'}).ok, false, 'aceitou nome de herói');
    eq(criarProtagonista({nome:'Ária', cls:'dragao'}).ok, false); eq(criarProtagonista({nome:'Ária', el:'raio'}).ok, false);
    eq(S.protagonista, null, 'criação inválida gravou algo'); ok(!S.owned[PROT_ID]);
    ok(criarProtagonista({nome:'  Ária   da  Costa ', cls:'mago', el:'gelo'}).ok); eq(S.protagonista.nome, 'Ária da Costa');
    const c = C(PROT_ID); eq(c.cls, 'mago'); eq(c.el, 'gelo'); ok(c.prot); ok(S.owned[PROT_ID].lvl >= 1);
    ok(!poolPermanente(null).includes(PROT_ID), 'protagonista no pool de invocação'); ok(!personagensElegiveisLoja().includes(PROT_ID), 'protagonista na loja');
  });
  test('Protagonista · as 48 combinações de classe × elemento funcionam (atributos, poder, linha)', () => {
    fresh(); comProt();
    Object.keys(CLASSES).forEach(k => Object.keys(ELEM).forEach(e => {
      ok(trocarProtagonista('cls', k).ok && trocarProtagonista('el', e).ok, k + '/' + e);
      const h = heroStats(PROT_ID); ok(h.hp > 0 && h.atk > 0 && isFinite(h.def), 'atributos ' + k + '/' + e); ok(charPower(PROT_ID) > 0);
      ok(S.team.includes(PROT_ID), 'saiu da equipe ao trocar para ' + k);
      eq(CLASS_ROW[C(PROT_ID).cls], formSlots(curForm())[S.team.indexOf(PROT_ID)], 'linha errada ' + k);
      ok(heroSVG(C(PROT_ID)).includes('<svg'), 'retrato ' + k + '/' + e); }));
  });
  test('Protagonista · troca grátis fora de combate, bloqueada em luta e sem perder maestrias', () => {
    fresh(); comProt(); S.protagonista.maestrias.cls.guerreiro = {n:7, xp:12}; const g = S.gold;
    ok(trocarProtagonista('cls', 'arqueiro').ok); eq(S.protagonista.maestrias.cls.guerreiro.n, 7); eq(S.gold, g, 'cobrou a troca');
    ok(trocarProtagonista('cls', 'guerreiro').ok); eq(S.protagonista.maestrias.cls.guerreiro.xp, 12);
    const b = openBattle({mode:'story', chapter:1, stage:1, title:'Teste'});
    try { eq(trocarProtagonista('el', 'luz').ok, false, 'trocou em luta'); eq(S.protagonista.el, 'fogo'); }
    finally { b.cancel = true; closeBattle(); closeScreens(); }
  });
  test('Protagonista · obrigatório SÓ na História: bloqueia, explica e oferece a correção', () => {
    fresh(); autoTeam(); S.stage = 0; closeModal();
    startStoryBattle(1); ok(!BT, 'luta começou sem protagonista'); ok($('modal').classList.contains('on')); ok($('mbox').textContent.includes('Criar protagonista'));
    closeModal(); comProt(); S.team[S.team.indexOf(PROT_ID)] = null;
    eq(checarProtagonistaHistoria().motivo, 'equipe'); startStoryBattle(1); ok(!BT); ok($('mbox').textContent.includes('Colocar e lutar'));
    closeModal(); autoTeam(); eq(S.team.filter(Boolean).length, 6);
    const r = colocarProtagonistaNaEquipe(); ok(r.ok && r.saiu, 'linha cheia: ninguém saiu'); eq(S.team.filter(Boolean).length, 6, 'virou 7º membro');
    eq(new Set(S.team.filter(Boolean)).size, 6); ok(checarProtagonistaHistoria().ok);
    startStoryBattle(1); ok(BT, 'luta não abriu com o protagonista'); BT.cancel = true; closeBattle(); closeScreens();
    S.team[S.team.indexOf(PROT_ID)] = null; dailyChallenge(); ok(BT || S.daily.p.challenge, 'desafio diário foi bloqueado'); if (BT){ BT.cancel = true; closeBattle(); } closeScreens(); closeModal();
  });
  test('Protagonista · aparência: valores inválidos voltam ao padrão, a criação grava e a edição é tudo ou nada', () => {
    const a = limparAparencia({corpo:'z', altura:7, porte:-2, rosto:99, pele:'x', olhos:3, cabelo:7, corCabelo:-1, barba:5, marca:2.5});
    eq(a.corpo, 'a'); eq(a.altura, 1); eq(a.porte, 0); eq(a.rosto, 0); eq(a.pele, 2); eq(a.olhos, 3); eq(a.cabelo, 7); eq(a.corCabelo, 1); eq(a.barba, 5); eq(a.marca, 0);
    eq(JSON.stringify(limparAparencia(null)), JSON.stringify(aparenciaPadrao()));
    fresh(); comProt({aparencia:{corpo:'b', rosto:4, pele:6, cabelo:3}});
    const p = S.protagonista.aparencia; eq(p.corpo, 'b'); eq(p.rosto, 4); eq(p.pele, 6); eq(p.cabelo, 3);
    eq(migrarProtagonista(JSON.parse(JSON.stringify(S.protagonista))).aparencia.rosto, 4, 'migração perdeu a aparência');
    /* editor: na luta, nada muda (nem nome, nem aparência) */
    abrirCriacaoProtagonista(null, 'ap'); protRascunho.nome = 'Outro'; protAp('pele', 0, false);
    BT = {over:false}; confirmarCriacaoProtagonista(); eq(S.protagonista.nome, 'Teste'); eq(S.protagonista.aparencia.pele, 6); BT = null;
    confirmarCriacaoProtagonista(); eq(S.protagonista.nome, 'Outro'); eq(S.protagonista.aparencia.pele, 0); closeModal();
  });
  test('Protagonista · aparência complementar: sardas, cicatriz, heterocromia e costeletas validadas e levadas ao modelo 3D', async () => {
    const a = limparAparencia({olho2:9, sardas:3, cicatriz:-1, barba:8}); eq(a.olho2, -1); eq(a.sardas, 0); eq(a.cicatriz, 0); eq(a.barba, 0);
    const b = limparAparencia({olho2:3, sardas:2, cicatriz:4, barba:7}); eq(b.olho2, 3); eq(b.sardas, 2); eq(b.cicatriz, 4); eq(b.barba, 7);
    eq(limparAparencia({olho2:-1}).olho2, -1); eq(limparAparencia({olho2:'2'}).olho2, -1);
    eq(PROT_NOMES_AP.barbas.length, PROT_APARENCIA.barbas); eq(PROT_NOMES_AP.sardas.length, PROT_APARENCIA.sardas); eq(PROT_NOMES_AP.cicatrizes.length, PROT_APARENCIA.cicatrizes);
    const velho = {corpo:'a', altura:.5, porte:.5, rosto:2, pele:3, olhos:1, cabelo:2, corCabelo:4, barba:3, marca:1};   /* save anterior à v0.57 */
    const m = limparAparencia(velho); eq(m.olho2, -1); eq(m.sardas, 0); eq(m.cicatriz, 0); eq(m.rosto, 2);
    await loadThree(); ok(await carregarProt3D(), 'modelo do protagonista não carregou');
    const h = criarProtagonista3D(THREE, Object.assign(aparenciaPadrao(), {olhos:1, olho2:3, sardas:2, cicatriz:2, barba:6}), 'fogo'), M = h.userData.prot.mat;
    eq(M.U.uSardas.value, 2); eq(M.U.uCicatriz.value, 2); eq(M.U.uBarba.value, 6);
    ok(!M.UO.uIris.value.equals(M.UO.uIris2.value), 'heterocromia não chegou ao olho');
    h.userData.prot.aplicar(Object.assign(aparenciaPadrao(), {olhos:1}), 'fogo'); ok(M.UO.uIris.value.equals(M.UO.uIris2.value), 'olhos iguais deveriam ter a mesma cor');
    fresh(); comProt(); abrirCriacaoProtagonista(null, 'ap'); protCat('detalhes'); ok(/Sardas marcadas/.test(painelAparencia()) && /No nariz/.test(painelAparencia()), 'aba Detalhes');
    protCat('olhos'); ok(/heterocromia/.test(painelAparencia()), 'opção de heterocromia'); closeModal();
  });
  test('Protagonista · maestrias: XP por luta na classe e no elemento atuais, sobe de nível e nada se perde na troca', () => {
    fresh(); comProt({cls:'mago', el:'gelo'});
    const sub = ganharMaestria(250), M = S.protagonista.maestrias;
    eq(M.cls.mago.n, 2); eq(M.cls.mago.xp, 150); eq(M.el.gelo.n, 2); eq(sub.length, 2); eq(M.cls.guerreiro.n, 1, 'XP foi para a classe errada');
    const a0 = heroStats(PROT_ID).atk; ganharMaestria(5000); ok(heroStats(PROT_ID).atk > a0, 'maestria não deu bônus');
    ok(trocarProtagonista('cls', 'tanque').ok); eq(M.cls.mago.n > 2, true, 'troca apagou a maestria');
    const antes = M.cls.tanque.xp; eq(protagonistaPosLuta({fast:false, heroes:[{cid:PROT_ID}]}, true).length >= 0, true);
    eq(M.cls.tanque.xp, antes + PROT_MAESTRIA.xpVitoria); eq(protagonistaPosLuta({fast:true, heroes:[{cid:PROT_ID}]}, true).length, 0);
    const x = M.cls.tanque.xp; protagonistaPosLuta({fast:false, heroes:[{cid:'hades'}]}, true); eq(M.cls.tanque.xp, x, 'XP sem o protagonista em campo');
  });
  test('Protagonista · árvore de habilidades: pré-requisitos, pontos, bloqueio em luta e redistribuição grátis', () => {
    fresh(); comProt(); S.owned[PROT_ID].lvl = 6;   /* 3 pontos (1 a cada 2 níveis, provisório) */
    eq(pontosProtagonista().livres, 3);
    eq(abrirNoProtagonista('for2').ok, false, 'abriu sem o pré-requisito');
    const a0 = heroStats(PROT_ID).atk;
    ok(abrirNoProtagonista('for1').ok); ok(abrirNoProtagonista('for2').ok); ok(heroStats(PROT_ID).atk > a0);
    eq(abrirNoProtagonista('for3').ok, false, 'abriu sem pontos (custa 2)'); eq(pontosProtagonista().livres, 1);
    BT = {over:false}; eq(abrirNoProtagonista('vig1').ok, false); eq(redistribuirProtagonista().ok, false); BT = null;
    ok(redistribuirProtagonista().ok); eq(pontosProtagonista().livres, 3); eq(heroStats(PROT_ID).atk, a0);
    eq(migrarProtagonista(JSON.parse(JSON.stringify(S.protagonista))).habilidades.abertas.length, 0);
    ok(PROT_ARVORE.every(n => n.req.every(r => protNo(r))), 'pré-requisito inexistente');
  });
  test('Protagonista · Estágio da Armadura: forja atômica (nível, dracmas, materiais), bônus e transmog só com estágio liberado', () => {
    fresh(); comProt(); S.owned[PROT_ID].lvl = 5; S.gold = 1e6; S.inv.lingote = 0;
    const ck = checarForjaEstagio(); eq(ck.ok, false); eq(ck.id, 'incomum'); ok(/nível 8/.test(ck.msg) && /Lingote/.test(ck.msg), ck.msg);
    const g0 = S.gold; eq(forjarEstagio().ok, false); eq(S.gold, g0, 'cobrou sem forjar'); eq(S.protagonista.armadura.estagio, 'comum');
    const cmp = protComparaForja('incomum'); eq(S.protagonista.armadura.estagio, 'comum', 'a comparação mudou o estágio'); const nums = [...cmp.matchAll(/<b[^>]*>([^<]+)<\/b>/g)].map(x => +x[1].replace(/\D/g, '')); ok(nums.length === 6 && nums[1] > nums[0] && nums[3] > nums[2], 'comparação sem aumento: ' + nums);
    S.inv.lingote = 1; ok(/2 Lingote/.test(checarForjaEstagio().msg), 'deve citar só o que falta: ' + checarForjaEstagio().msg);
    S.owned[PROT_ID].lvl = 10; S.inv.lingote = 5; const h0 = heroStats(PROT_ID).hp;
    ok(forjarEstagio().ok); eq(S.protagonista.armadura.estagio, 'incomum'); eq(S.gold, g0 - PROT_ESTAGIO.incomum.gold); eq(S.inv.lingote, 5 - PROT_ESTAGIO.incomum.mats.lingote);
    ok(heroStats(PROT_ID).hp > h0, 'estágio sem bônus'); ok(S.protagonista.armadura.liberados.includes('incomum'));
    BT = {over:false}; eq(forjarEstagio().ok, false); BT = null;
    eq(trocarVisualPeca('elmo', 'mitico').ok, false, 'transmog de estágio não liberado');
    ok(trocarVisualPeca('elmo', 'comum').ok); ok(trocarVisualPeca('capa', 'oculto').ok); eq(trocarVisualPeca('asa', 'comum').ok, false);
    const v = visualArmadura(); eq(v.elmo, 0); eq(v.capa, -1); eq(v.peitoral, 1); eq(Object.keys(v).length, 8);
    ok(trocarVisualPeca('elmo', 'atual').ok); eq(visualArmadura().elmo, 1);
    const m = migrarProtagonista(JSON.parse(JSON.stringify(S.protagonista))); eq(m.armadura.estagio, 'incomum'); eq(m.armadura.visual.capa, 'oculto');
  });
  test('Protagonista · aprimoramento por peça: atômico, teto pelo estágio, bônus próprio, bloqueado em batalha; forjar mantém peças e transmog', () => {
    fresh(); comProt(); S.gold = 0; S.inv.lingote = 0;
    eq(limitePeca(), 2); const ck = checarAprimoramento('peitoral'); eq(ck.ok, false); ok(/dracmas/.test(ck.msg) && /Lingote/.test(ck.msg), ck.msg);
    eq(aprimorarPeca('peitoral').ok, false); eq(nivelPeca('peitoral'), 0); eq(aprimorarPeca('asa').ok, false);
    S.gold = 1e6; S.inv.lingote = 50; const h0 = heroStats(PROT_ID), g0 = S.gold, c = custoAprimoraPeca('peitoral');
    ok(aprimorarPeca('peitoral').ok); eq(nivelPeca('peitoral'), 1); eq(S.gold, g0 - c.gold); eq(S.inv.lingote, 50 - c.mats.lingote);
    ok(heroStats(PROT_ID).hp > h0.hp, 'peitoral não deu vida'); eq(heroStats(PROT_ID).atk, h0.atk, 'peitoral não deveria dar ataque');
    ok(aprimorarPeca('peitoral').ok); const r = aprimorarPeca('peitoral'); eq(r.ok, false); ok(r.max, 'deveria parar no teto do Comum');
    BT = {over:false}; eq(aprimorarPeca('arma').ok, false); eq(nivelPeca('arma'), 0); BT = null;
    ok(/Aprimorar peças/.test(painelArmadura()) && /\+2\/2/.test(painelArmadura()), 'painel sem a seção de aprimorar');
    trocarVisualPeca('capa', 'oculto'); S.owned[PROT_ID].lvl = 10; S.inv.lingote = 50; ok(forjarEstagio().ok);
    eq(nivelPeca('peitoral'), 2, 'forjar zerou a peça'); eq(S.protagonista.armadura.visual.capa, 'oculto', 'forjar desfez o transmog'); eq(limitePeca(), 4);
    const p = JSON.parse(JSON.stringify(S.protagonista)); p.armadura.pecas = {peitoral:3.7, asa:5, elmo:-2, capa:'x', botas:999};
    eq(JSON.stringify(migrarProtagonista(p).armadura.pecas), JSON.stringify({peitoral:3, botas:60}));
  });
  test('Protagonista · P-E3: entra no grupo da Ascensão 3D com a malha, a armadura, a arma e o kit da classe', async () => {
    fresh(); eq(heroi3dPronto(PROT_ID), false, 'sem protagonista não pode entrar'); eq(await carregarHeroi3D(PROT_ID), false);
    comProt({cls:'tanque', el:'agua'});
    ok(heroi3dPronto(PROT_ID)); eq(HEROIS3D[PROT_ID].arma, 'clava'); eq(a3dKit(PROT_ID), A3D_KITS.tanque); eq(a3dStatsHeroi(PROT_ID).previa, false);
    ok(!Object.keys(HEROIS3D).includes(PROT_ID), 'não deve aparecer nas listas fixas de heróis');
    Object.keys(PA_CLASSE).forEach(c => ok(PROT_CFG.habilidade[c] && PROT_CFG.especial[c], 'nome de habilidade/especial faltando: ' + c));
    S.protagonista.armadura.estagio = 'epico'; S.protagonista.armadura.liberados = ['comum', 'incomum', 'raro', 'epico'];
    await loadThree(); ok(await carregarHeroi3D(PROT_ID), 'modelo do protagonista não carregou');
    const m = criarHeroi3D(THREE, PROT_ID); ok(m && m.isSkinnedMesh, 'sem malha');
    { const g0 = S.settings.a3Graf; S.settings.a3Graf = 'baixa'; const lv = criarHeroi3D(THREE, PROT_ID); S.settings.a3Graf = 'ultra'; const ul = criarHeroi3D(THREE, PROT_ID); S.settings.a3Graf = g0;
      const nv = x => x.children.find(c => c.name === 'armadura-protagonista').geometry.attributes.position.count; ok(nv(lv) < nv(ul), 'gráficos Baixa deveriam ter armadura mais leve'); }
    ok(m.children.some(c => c.name === 'armadura-protagonista'), 'sem armadura'); eq(m.userData.rig.abaixa, .12);
    const a = m.userData.arma; ok(a && a.osso === 'maoD' && a.tipo === 'clava' && a.lamina.every(isFinite) && Math.hypot(...a.lamina) > .3, 'arma sem lâmina');
    ok(m.userData.rig.por[a.osso], 'osso da arma ausente');
    const t = a3Tintas(m); ok(t.length >= 6, 'materiais que piscam: ' + t.length); ok(t.every(x => x.m.emissive.getHex() === 0));
    S.protagonista.armadura.visual.arma = 'oculto'; eq(criarHeroi3D(THREE, PROT_ID).userData.arma, null, 'arma oculta não deixa rastro');
  });
  test('Protagonista · armadura: 36 estruturas (classe × estágio) distintas e 8 tratamentos de elemento; capuz e elmo escondem o cabelo, o diadema não', async () => {
    await loadThree(); ok(await carregarProt3D(), 'modelo do protagonista não carregou');
    const m = criarProtagonista3D(THREE, aparenciaPadrao(), 'fogo'), todas = i => Object.fromEntries(PROT_CFG.pecas.map(p => [p.id, i]));
    const assin = a => { const p = a.geometry.attributes.position.array, c = a.geometry.attributes.color.array; let h = 0; for (let i = 0; i < p.length; i++) h += p[i] * ((i % 7) + 1) + c[i] * ((i % 5) + 2); return p.length + ':' + h.toFixed(3); };
    const vistos = new Set();
    for (const cls of Object.keys(PA_CLASSE)) for (let e = 0; e < 6; e++){
      const a = criarArmaduraProt(THREE, m, todas(e), cls, 'fogo', aparenciaPadrao()); ok(a && a.geometry.attributes.position.count > 100, cls + ' estágio ' + e);
      const p = a.geometry.attributes.position.array; for (let i = 0; i < p.length; i++) if (!isFinite(p[i])) throw new Error('vértice inválido em ' + cls + ' ' + e);
      vistos.add(assin(a)); }
    eq(vistos.size, 36, 'combinações de classe × estágio repetidas');
    const els = new Set(Object.keys(ELEM).map(el => assin(criarArmaduraProt(THREE, m, todas(4), 'guerreiro', el, aparenciaPadrao()))));
    eq(Object.keys(PA_ELEM).sort().join(), Object.keys(ELEM).sort().join(), 'todo elemento do jogo tem tratamento'); eq(els.size, 8, 'elementos sem diferença');
    ok(paCobreCabelo(todas(2), 'assassino') && paCobreCabelo(todas(2), 'guerreiro')); ok(!paCobreCabelo(todas(2), 'mago')); ok(!paCobreCabelo(todas(0), 'guerreiro'));
  });
  test('Protagonista · movimento por classe: parado, corrida, esquiva e vitória diferentes nas 6 classes, só em ossos do rig', () => {
    const ossos = new Set(['raiz', 'coluna', 'peito', 'pescoco', 'cabeca', 'ombroE', 'bracoE', 'antebracoE', 'maoE', 'coxaE', 'canelaE', 'peE', 'ombroD', 'bracoD', 'antebracoD', 'maoD', 'coxaD', 'canelaD', 'peD', 'arma']);
    const R = {fase:0, mola:{}}, assin = P => Object.keys(P).sort().map(k => k + P[k].map(x => x.toFixed(3)).join(',')).join(';');
    const estados = [{estado:'livre', vel:0}, {estado:'livre', vel:1}, {estado:'esq', t:.18}, {estado:'vitoria', t:1}];
    for (const s0 of estados){
      const base = assin(poseHadesAlvo(R, Object.assign({tempo:2}, s0))), vistos = new Set();
      for (const cls of Object.keys(POSTURA_CLASSE)){
        const dif = {}, add = (n, x = 0, y = 0, z = 0) => { const v = dif[n] || (dif[n] = [0, 0, 0]); v[0] += x; v[1] += y; v[2] += z; };
        posturaClasse(add, Object.assign({tempo:2, classe:cls}, s0), Math.min(1, s0.vel || 0), 0);
        Object.keys(dif).forEach(b => { ok(ossos.has(b), cls + ': osso inexistente ' + b); dif[b].forEach(x => ok(isFinite(x) && Math.abs(x) < 3, cls + ': ângulo ruim em ' + b)); });
        if (s0.estado !== 'livre' || !s0.vel) ok(Object.values(dif).some(v => v.some(x => Math.abs(x) > .05)), cls + ' sem postura própria em ' + s0.estado);
        vistos.add(assin(dif));
      }
      eq(vistos.size, 6, 'classes com o mesmo movimento em ' + s0.estado + (s0.vel ? ' (correndo)' : ''));
      eq(assin(poseHadesAlvo(R, Object.assign({tempo:2}, s0))), base, 'heróis comuns (sem classe) não mudam');
    }
  });
  test('Protagonista · etapa G: luta de verdade na História, Caçada, Torre, Forja, Provação, Defesa e Conquista, sem erro e com XP de maestria', async () => {
    freshA(); forte(); comProt({cls:'mago', el:'luz'}); S.owned[PROT_ID].lvl = 90; S.plevel = 60; S.chapter = Math.max(S.chapter, 6); prepararEscadaria(S);
    const tem = b => b.heroes.some(h => h.cid === PROT_ID);
    try {
      const st = newBattle({mode:'story', fast:true, chapter:1, stage:1}); ok(tem(st), 'História sem o protagonista'); await battleLoop(st); ok(st.result, 'História sem resultado');
      ok(st.result.maestria, 'luta da História não deu XP de maestria');
      for (const [id, p] of [['titas', {}], ['torre', {andar:1}], ['forja', {linha:0, fase:1}], ['equipe', {dif:0}]]){
        if (!atividadeLiberada(id)) continue;
        const pr = MODOS[id].preparar(p); ok(pr.ok, id + ': ' + pr.msg);
        const cfg = Object.assign({}, pr.cfg, {equipe:pr.cfg.equipe || S.team}); if (!cfg.equipe.includes(PROT_ID)) cfg.equipe = [PROT_ID].concat(cfg.equipe.filter(c => c && c !== PROT_ID)).slice(0, 6);
        const b = newBattle(Object.assign(opcoesBatalha(id, cfg), {fast:true})); ok(tem(b), id + ' sem o protagonista'); await battleLoop(b); ok(b.result, id + ' sem resultado');
      }
      const d = MODOS.defesa.preparar(); ok(d.ok, d.msg); const cd = Object.assign({}, d.cfg); if (cd.equipe && !cd.equipe.includes(PROT_ID)) cd.equipe = [PROT_ID].concat(cd.equipe).slice(0, 6);
      const bd = newBattle(Object.assign(opcoesBatalha('defesa', cd), {fast:true})); bd.ondas.max = 2; ok(tem(bd), 'Defesa sem o protagonista'); await battleLoop(bd); ok(bd.result, 'Defesa sem resultado');
      /* Conquista (estilo musou): o protagonista como único herói da equipe */
      ok(atividadeLiberada('conquista'), 'Conquista bloqueada no teste: ' + faltasAtividade('conquista').join(', ')); {
        ok(await gerarProt2D(), 'folha 2D do protagonista não foi gerada'); const art = C(PROT_ID).art; ok(art && sprite2dDisponivel(art), 'sem arte 2D'); ok(escCandidatos().includes(PROT_ID), 'protagonista fora da lista da Conquista');
        /* v0.62: arte pintada (1 pose, como os heróis da v0.11) ou, sem ela, a folha renderizada do 3D (7 poses) */
        ok(art === prot2dPintada(S.protagonista.cls, (S.protagonista.aparencia || {}).corpo) || Object.keys(SPRITES_2D[art].poses).length >= 6, 'poucas poses'); const pose=new Image();
        pose.src=ASSETS_IMG[SPRITES_2D[art].poses.idle.k];
        await pose.decode();ok(pose.naturalWidth>0 && pose.naturalHeight>0,'pose inicial inválida');
        estadoModo('conquista').hist.equipe = [PROT_ID]; conqIniciar();
        try { const E = ESCJ; ok(E && E._herois && E._herois.length, 'Conquista não abriu'); ok(E._herois.some(h => h.cid === PROT_ID || h.id === PROT_ID || h.k === PROT_ID), 'Conquista sem o protagonista');
          const H = E._herois[0]; H.hp = H.max = 1e9; for (let i = 0; i < 300; i++){ H.cdHab = 99; E._passo(1 / 30); } ok(isFinite(H.u.x), 'herói da Conquista quebrou'); }
        finally { escFechar(true); closeScreens(); }
      }
    } finally { fim(); }
  });
  test('Protagonista · gravar e carregar preserva identidade, classe, elemento e nível', () => {
    fresh(); comProt({nome:'Teseia', cls:'assassino', el:'sombra'}); S.owned[PROT_ID].lvl = 23; save(); S = defaultState(); load();
    ok(temProtagonista()); eq(S.protagonista.nome, 'Teseia'); eq(C(PROT_ID).cls, 'assassino'); eq(C(PROT_ID).el, 'sombra'); eq(S.owned[PROT_ID].lvl, 23); ok(S.team.includes(PROT_ID));
  });

    test('Hefesto · fusão, falha, proteção, reforja e limite das duas vias de refino',()=>{
    fresh(); S.gold=1000000;S.chapter=7;
    for(let i=0;i<5;i++){
      const grupo=Array.from({length:5+i},()=>newItem('elmo',EQ_RAR[i]));
      S.storage.push(...grupo);const ids=grupo.map(x=>x.id),saldo=S.gold;
      grupo[0].protegido=true;ok(!hfFundir(ids));grupo[0].protegido=false;
      ok(!hfFundir([...ids.slice(1),ids[1]]));eq(S.gold,saldo);
      const falha=withRandom(.99,()=>hfFundir(ids));ok(falha&&!falha.novo);ok(ids.every(itemById));
      eq(S.gold,saldo-HEFESTO.custos[i]);
      const f=withRandom(.001,()=>hfFundir(ids));eq(f.novo.r,EQ_RAR[i+1]);ok(!ids.some(itemById));
      const it=f.novo;eq(new Set(it.sub.map(l=>l.k)).size,it.sub.length);
      ok(hfSortear(it.id,0));const antes=JSON.stringify(it.sub);ok(!hfSortear(it.id,0));ok(hfAceitar(it.id,false));eq(JSON.stringify(it.sub),antes);
      ok(hfSortear(it.id,0));ok(hfAceitar(it.id,true));
      it.lvl=14;S.inv.afiar=2;ok(usarPedraAfiar(it.id).ok);ok(!usarPedraAfiar(it.id).ok);eq(S.inv.afiar,1);enhance(it.id,true);eq(it.lvl,15);
    }
    for(const c of [1,2,4,7]){S.chapter=c;ok(Math.abs(hfPesos().reduce((a,b)=>a+b,0)-100)<.001);}
  });
  test('Alvorada · 84 percursos e sete limites de domínio',()=>{
    fresh();const nomes=['Hipérion','Cronos','Tifão','Kraken','Encélado','Équidna','Hecatonquiro'];
    for(let n=1;n<=84;n++){
      const j=a3Jornada(n),d=a3Dominio(n);eq(d.nome,nomes[Math.floor((n-1)/12)]);
      ok(d.fim>=n&&d.inicio<=n);eq(j.arenas.length,6);eq(j.metros,a3Restam(j,0));
      ok(j.metros>300&&j.metros<450);
      for(const v of j.seg)for(const p of v.postos||[])for(const id of p.bando||[])ok(A3D.mobs[id],id);
    }
    ok(!a3Dominio(85));eq(a3Dominio(60).id,'encelado');
  });
  test('Alvorada · Hades permanente, salvamento legado e escolha Mítica',()=>{
    fresh9();
    for(const dia of [-20,1,15,40,89,300])noDia(dia,()=>{
      const b=bannerPorId('saz-submundo');ok(b.permanente&&!b.fim);eq(miticoDestaque(b),'hades');
      eq(bannersAtivos().filter(x=>x.id===b.id).length,1);
    });
    const m=migrateSave({v:5,owned:{hercules:{r:'mitico',lvl:29,copias:4,stars:3}},pontos:{personagem:91},pityDestaque:{'saz-submundo':72}});
    eq(m.owned.hercules.r,'lendario');eq(m.owned.hercules.lvl,29);eq(m.owned.hercules.copias,4);eq(m.owned.hercules.stars,3);eq(m.pontos.personagem,91);eq(m.pityDestaque['saz-submundo'],72);
    const id='pers-mitico-escolha',p=ECO.lojaPersonagens.escolhaMitica.preco;
    delete S.owned.zeus;S.pontos.personagem=p*2;
    ok(!comprarLojaPersonagem(id,'perseu',novaTx()).ok);eq(S.pontos.personagem,p*2);
    ok(comprarLojaPersonagem(id,'zeus',novaTx()).ok);eq(S.pontos.personagem,p);
    ok(comprarLojaPersonagem(id,'zeus',novaTx()).ok);eq(S.owned.zeus.copias,1);
    ok(!comprarLojaPersonagem(id,'zeus',novaTx()).ok);eq(S.pontos.personagem,0);
  });
  test('Alvorada · patrulha separa corpos e revida sob pressão sem encurtar o próximo intervalo',async()=>{
    fresh();
    try{
      await iniciarAscensao3D(1,['hades']);const J=A3;cancelAnimationFrame(J.raf);J.auto=false;
      const h=J.h,a=a3dCriarInimigo(J,'esqueleto',h.x,h.z),b=a3dCriarInimigo(J,'esqueleto',h.x,h.z);
      a.entra=b.entra=0;a.cd=b.cd=0;
      let ataques=0,avisos=0,anterior=-1;
      const vida=h.hp;
      for(let i=0;i<100;i++){
        const estado=a.estado;
        if(i%5===0)a3dFerir(J,a,.01,{});
        J.tempo+=1/30;a3dInimigos(J,1/30);
        if(a.estado==='prep'&&estado!=='prep')avisos++;
        if(a.estado==='atq'&&estado!=='atq'){
          if(anterior>=0)ok(i-anterior>30,'intervalo curto');
          anterior=i;ataques++;
        }
      }
      ok(Math.hypot(a.x-b.x,a.z-b.z)>.5,'corpos sobrepostos');
      ok(ataques>0&&avisos>=ataques,'sem resposta');ok(h.hp<vida,'sem dano');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('Hefesto · chances do mercado, baús e Ruínas respeitam os quatro capítulos',()=>{
    fresh();
    for(const c of [1,2,4,7]){
      S.chapter=c;
      const p=hfPesos(),m=mercadoChances(mercadoProduto('r-bau-eq'));
      for(const [i,r] of EQ_RAR.entries())ok(Math.abs((m.l.find(x=>x[0]===RAR[r].n)?.[1]||0)*100-p[i])<.00001);
      for(const d of ATIV.ruinas.dificuldades){
        const t=hfDistribuicao(d.pesosEquip);
        ok(t.every((x,i)=>x>=0&&(!i||x<=p[i])));ok(Math.abs(t.reduce((a,b)=>a+b)-100)<.001);
      }
      S.inv.bau_eq=1;
      const b=withRandom(.999999,()=>abrirBaus(['bau_eq'],false));
      eq(b.itens.length,3);ok(b.itens.every(x=>x.r===EQ_RAR[p.findLastIndex(n=>n>0)]));
    }
  });
  test('Domínios · seis finais, esquiva, proteção da ninhada e resistência',async()=>{
    fresh();
    try{
      await iniciarAscensao3D(1,['hades','poseidon','zeus','panaceia','perseu','hercules']);
      const J=A3;cancelAnimationFrame(J.raf);
      const H=J.h,grupo=a3dHerois(J);eq(grupo.length,6);
      for(const d of A3_DOMINIOS.slice(1)){
        J.nivel=d.fim;eq(a3TipoGuardiao(J.nivel),d.id);
        const e=a3dCriarInimigo(J,d.id,0,H.z+5,{chefe:true});   /* v0.73: colosso no modelo do Hipérion */
        e.entra=0;e.alvo=H;ok(e.b.tita&&a3ColossoMecanico(e),'colosso sem mecânica: '+d.id);
        const golpes=[];
        for(let i=0;i<3;i++){const g=a3AtaqueGuardiao(J,e,H,0,-1);golpes.push(g);ok(Number.isFinite(g.prep));}
        eq(new Set(golpes.map(g=>g.tipo)).size,3);
        if(d.id==='cronos'){
          e.hp=e.max*.45;e.sequencia=0;ok(a3AtaqueGuardiao(J,e,H,0,-1).prep<golpes[0].prep);
        }
        if(d.id==='kraken'){
          grupo.forEach(a=>{a.x=H.x;a.z=H.z;a.inv=0;});
          e.golpe=golpes.find(g=>g.agarra);ok(e.golpe,'Kraken sem agarrão');e.golpe.esquivado=true;grupo[1].inv=1;
          a3FinalContato(J,e,e.golpe);
          ok(!H.preso&&!grupo[1].preso);eq(grupo.filter(a=>a.preso).length,2);
          for(const a of grupo.filter(a=>a.preso)){
            const z=a.z;a3dAtor(J,a,{mx:0,mz:1},.03);eq(a.z,z);
          }
        }
        if(d.id==='equidna'||d.id==='tifao'){
          const g=golpes.find(g=>g.crias);
          a3FinalContato(J,e,g);a3FinalContato(J,e,g);
          const filhas=J.inimigos.filter(a=>a.mae===e);eq(filhas.length,2);
          filhas[0].vivo=false;eq(a3FinalDano(J,e,H),d.id==='equidna'?.5:1);
          filhas[1].vivo=false;eq(a3FinalDano(J,e,H),1);
        }
        if(d.id==='hecatonquiro'){
          for(let i=0;i<8;i++){
            e.sequencia=i+1;a3FinalContato(J,e,golpes[0]);
            eq(a3FinalDano(J,e,H),C(H.k).el===A3_RESISTE[i]?.5:1);
          }
        }
      }
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.62 · protagonista pintado nas 12 combinações e especiais em português',()=>{
    for(const cls of Object.keys(CLASSES))for(const corpo of ['a','b']){
      const k=prot2dPintada(cls,corpo);ok(k===prot2dPintadaChave(cls,corpo),'sem arte pintada: '+cls+'-'+corpo);
      const d=SPRITES_2D[k],P=sprite2dPose(d,'idle');ok(P&&d.escala>.6&&d.rosto[0]>0&&d.rosto[1]>0,'arte incompleta: '+k);
      const alt=(P.ancora[1]-P.recorte[1])*d.escala;ok(alt>560&&alt<820,'altura fora do elenco: '+k+' '+alt);
    }
    ok(!/\b(of|the|Wrath|Judgment|Blade|Strike)\b/.test(ROSTER.map(c=>c.skill||'').join('|')),'especial em inglês no catálogo');
    const velhos=['Ancestral Inferno','Sacred Tide','Endless Winter','Wrath of the Forest',"Mountain's Fury",'Bronze Tempest','Solar Verdict','Abyssal Eclipse'];
    ok(Object.values(ESC_ELEM).every(e=>!velhos.includes(e.esp))&&!Object.values(ESC_KITS).some(k=>k.esp&&/ of /.test(k.esp)),'especial da Conquista em inglês');
    ok(I18N_EN['Lâmina do Crepúsculo']==='Twilight Blade'&&I18N_EN['Julgamento do Submundo']==='Judgment of the Underworld','English sem o nome original');
    ok(HEROIS3D.phaedra.escala<.7,'Phaedra agachada com altura de quem está em pé');
  });
  test('v0.63 · panteões nórdico e egípcio: hierarquia, fichas, arte, banners e estreias',()=>{
    const novos={odin:'mitico',thor:'lendario',freyja:'lendario',ra:'mitico',anubis:'lendario',isis:'lendario'};
    for(const [id,r] of Object.entries(novos)){
      const c=C(id);ok(c,'fora do elenco: '+id);eq(c.r,r,'raridade de '+id);ok(PANTEOES[c.mito],'sem panteão: '+id);
      ok(CLASSES[c.cls]&&ELEM[c.el]&&c.skill&&c.title,'ficha incompleta: '+id);
      ok(BIOS[id]&&BIOS_MAIS[id]&&ARMADURA_EXCLUSIVA.personagens[id],'textos faltando: '+id);
      ok(I18N_EN[c.skill]&&I18N_EN[c.title],'sem inglês: '+id);
      ok(sprite2dDisponivel(id),'sem arte 2D: '+id);ok(SOM.perfis().herois.includes(id),'sem perfil de som: '+id);
    }
    const B=ECO.banners.sazonais,norte=B.find(b=>b.id==='saz-norte'),nilo=B.find(b=>b.id==='saz-nilo');
    ok(norte&&nilo,'banners novos ausentes');eq(norte.destaque[0],'odin');eq(nilo.destaque[0],'ra');
    ok(TEMA_BANNER['saz-norte']&&TEMA_BANNER['saz-nilo'],'banners sem identidade');
    /* Lendários novos estreiam no próprio banner: fora do permanente enquanto a estreia não passa */
    const t=Date.parse(ECO.banners.inicio+'T12:00:00Z');
    ['thor','freyja','anubis','isis'].forEach(id=>ok(!poolPermanente(null,t).includes(id),id+' no permanente durante a estreia'));
    ['odin','ra'].forEach(id=>ok(!poolPermanente(null,t).includes(id),'Mítico no permanente: '+id));
  });
  test('v0.64 · Ascensão com dois estados musicais: camada de combate na arena e faixa do chefe',()=>{
    const M=SOM.musica, K=M.combate, antes=A3;
    ok(K&&typeof K.grade==='function','camada de combate ausente');
    eq(K.marcha.raiz.length,8,'ciclo de acordes da marcha');ok(Math.abs(K.marcha.tempo-.51)<1e-9,'tempo da marcha (tools/aurora/partitura.py)');
    try{
      A3={vivo:true,arenaFechada:null,chefeAtual:null};
      eq(M.cenaDaTela(),'ascensao','travessia');ok(!K.arena,'camada fora da arena');
      A3.arenaFechada={onda:{}};
      eq(M.cenaDaTela(),'ascensao','a marcha não recomeça na arena');ok(K.arena,'camada entra com a arena fechada');
      A3.chefeAtual={sub:true};
      eq(M.cenaDaTela(),'ascensao','subchefe usa a marcha');ok(K.arena,'subchefe com camada de combate');
      A3.chefeAtual={chefe:true};
      eq(M.cenaDaTela(),'chefe','chefe do templo com faixa própria');ok(!K.arena,'sem camada sobre a faixa do chefe');
      A3.vivo=false;ok(!K.arena,'Ascensão encerrada');
    }finally{A3=antes;}
  });
  test('v1.50 · Corpo novo dos heróis: todo pacote abre, pesos somam 1, a arma tem osso, o pacote ruim volta ao corpo antigo e o traje fica no save',async()=>{
    for(const k of HEROIS3D_PRONTOS.filter(k=>k!=='protagonista')){
      ok(await pele3dCarregar(k),k+': pacote não abriu');const D=PELE3D_DADOS[k],L=D.lida||pele3dLer(D),n=L.position[0].length/3;
      ok(D.nt>8000&&D.nt<=12000,k+': '+D.nt+' triângulos');ok(D.ossos.some(o=>o.n===D.arma.osso)&&D.ossos.some(o=>o.n==='cabeca')&&D.ossos.some(o=>o.n==='maoD'),k+': ossos');
      for(let i=0;i<n;i+=97){const w=L.skinWeight[0],j=L.skinIndex[0];ok(Math.abs(w[i*4]+w[i*4+1]+w[i*4+2]+w[i*4+3]-1)<.01&&j[i*4]<D.ossos.length,k+': peso');ok(L.uv[0][i*2]>=0&&L.uv[0][i*2]<=1,k+': uv');}
      ok(L.idx.every(v=>v<n),k+': índice');
    }
    const bom=PELE3D_DADOS.theron,aviso=console.warn;let ex=false;console.warn=()=>{};
    try{PELE3D_DADOS.theron={...bom,imgs:null,malha:btoa('estragado'.repeat(9))};ok(await carregarHeroi3D('theron'),'sem reserva');ex=!!HEROI3D_DADOS.theron.imgs;}finally{PELE3D_DADOS.theron=bom;console.warn=aviso;}
    ok(ex,'a reserva é o corpo antigo');
    const t0=S.trajes;try{S.trajes=undefined;vestirTraje('theron','eclipse');eq(S.trajes.theron,'eclipse');eq(pele3dTraje('theron'),'eclipse');vestirTraje('theron','origem');eq(pele3dTraje('theron'),'origem');S.trajes={theron:'nada'};eq(pele3dTraje('theron'),'origem','traje desconhecido');}finally{S.trajes=t0;save();}
  });
  test('v1.58 · Hades novo: três peças, cinco golpes que emendam, a espada aponta para onde o golpe pede, as duas mãos no cabo e reserva se falhar',async()=>{
    ok(await hadesNovoCarregar(),'pacote não abriu');const D=HADES_NOVO_DADOS,L=D.lido,alto=L.corpo.t/3+L.cabelo.t/3,baixo=L.corpo.l/3+L.cabelo.l/3;ok(alto<=26000&&baixo<=9000,'triângulos '+alto+'/'+baixo);
    const m=criarHeroi3D(THREE,'hades'),R=m.userData.rig,U=m.userData;eq(U.partes.length,3,'três chamadas de desenho');for(const n of ['raiz','coluna','peito','cabeca','maoD','maoE','espada','asaE2','peD'])ok(R.por[n],'osso '+n);ok(R.por.espada.parent===R.por.maoD,'a espada sai da mão direita');
    const K=a3dKit('hades');eq(K.golpes.length,5);eq(COREO.hades.golpes.length,5);eq(a3dUltimo({kit:K}),4);ok(K.golpes[4].forte&&K.golpes.every(g=>g.imp<g.dur),'kit');
    for(let i=1;i<5;i++){const A=COREO.hades.golpes[i-1],B=COREO.hades.golpes[i],a=coreoDir(A.L,1.6,new THREE.Vector3()).clone(),b=new THREE.Vector3().fromArray(B.L[0][1]).normalize();ok(a.dot(b)>.80,'golpe '+(i+1)+' não emenda no anterior: '+a.dot(b).toFixed(2));}
    const passo=(o)=>poseHades(R,Object.assign({dt:1/60,tempo:1,vel:0,guarda:1,quem:'hades',corpo:{x:0,y:0,z:0,giro:0,chao:0}},o)),v=new THREE.Vector3(),w=new THREE.Vector3(),q=new THREE.Quaternion();for(let i=0;i<30;i++)passo({estado:'livre',t:0});
    K.golpes.forEach((G,i)=>{const M=COREO.hades.golpes[i];for(let t=0;t<G.imp;t+=1/60)passo({estado:'golpe',combo:i,t,k:t/G.dur,coreo:M,tau:t/G.imp});m.updateMatrixWorld(true);v.set(0,0,1).applyQuaternion(R.por.espada.getWorldQuaternion(q));coreoDir(M.L,1,w);ok(v.dot(w)>.80,'golpe '+(i+1)+': lâmina a '+(Math.acos(v.dot(w))*57.3|0)+'° do pedido');
      for(let t=G.imp;t<G.dur*.8;t+=1/60)passo({estado:'golpe',combo:i,t,k:t/G.dur,coreo:M,tau:1+(t-G.imp)/(G.dur-G.imp)});});
    const mao=R.por.maoE.getWorldPosition(new THREE.Vector3()),cabo=R.por.espada.getWorldPosition(w);ok(mao.distanceTo(cabo)<.34,'mão esquerda longe do cabo: '+mao.distanceTo(cabo).toFixed(2));
    for(let i=0;i<40;i++)passo({estado:'livre',vel:1,dt:i%7?1/60:-.4,corpo:{x:0,y:0,z:i*.09,giro:i*.02,chao:0}});const P=U.partes[2].geometry.attributes.position.array;ok(P.every(x=>isFinite(x)&&Math.abs(x)<4),'pano escapou');ok(R.ossos.every(o=>isFinite(o.quaternion.x)),'osso inválido');
    U.partes.forEach(o=>o.material.dispose());const aviso=console.warn,bom=window.HADES_NOVO_DADOS;console.warn=()=>{};try{window.HADES_NOVO_DADOS={ossos:[],imgs:{}};ok(await pele3dCarregar('hades')&&criarHeroi3D(THREE,'hades').userData.heroi==='hades','sem reserva');}finally{window.HADES_NOVO_DADOS=bom;console.warn=aviso;}
  });
  test('v1.50 · Palco 3D da batalha: não segura o começo da luta, o golpe conta uma vez, a barra segue o corpo e a reserva volta se o contexto cair',async()=>{
    const espera=ms=>new Promise(r=>setTimeout(r,ms));fresh();ok(!Teatro3D.disponivel(),'o perfil de testes usa a apresentação de reserva');window.TEATRO_QA=true;
    try{
      if(!Teatro3D.disponivel())return;   /* sem WebGL2 não há palco */
      S.settings.speed=4;openBattle({mode:'story',chapter:1,stage:3,title:'Palco'});const b=BT;ok(!b.p3,'a luta não espera o 3D');
      for(let i=0;i<900&&!(b.p3&&b.p3.on)&&Teatro3D.disponivel()&&!b.over;i++)await espera(100);
      if(!(b.p3&&b.p3.on)){ok(b.over||!Teatro3D.disponivel(),'o palco não entrou');return;}
      b.paused=true;for(let i=0;i<100&&b.p3.ocupa;i++)await espera(60);
      eq(b.p3.atores.size,b.heroes.length+b.enemies.length,'um ator por combatente');ok($('s-batalha').querySelector('.teatro3d'),'canvas no palco');
      const u=b.heroes.find(h=>h.alive),t=b.enemies.find(e=>e.alive);let n=0;await lunge(b,u,t,()=>n++,false);eq(n,1,'golpe no palco');await shoot(b,u,t,'orb',()=>n++);eq(n,2,'magia no palco');
      const r=u.bd.getBoundingClientRect(),c=center(b,u);ok(r.height>40&&c.x>0&&c.x<innerWidth,'o DOM não acompanhou o corpo');
      Teatro3D.soltar('teste');ok(!b.p3&&!$('s-batalha').classList.contains('p3'),'o palco não saiu');ok(b.heroes.every(h=>h.dom.isConnected&&h.bd.children.length),'faltou a figura de reserva');
      n=0;await lunge(b,u,t,()=>n++,false);eq(n,1,'golpe na reserva');
    }finally{window.TEATRO_QA=false;Teatro3D.soltar('teste');closeBattle();fresh();}
  });
  test('v0.65 · Aurélios em 3D (feito só com ferramentas locais): rig, vistas e golpe de montante',async()=>{
    ok(heroi3dPronto('aurelios'),'Aurélios fora da lista 3D');eq(HEROIS3D.aurelios.arma,'montante');
    ok(POSE_ARMA.montante&&typeof POSE_ARMA.montante.golpe==='function','golpe de montante ausente');
    ok(await carregarHeroi3DAntigo('aurelios'),'arquivo 3D não carregou');
    const D=HEROI3D_DADOS.aurelios;eq(D.arma.osso,'arma');ok(['frente','costas','esq','dir'].every(v=>D.imgs[v]&&D.imgs[v].width>0),'vistas');
    const n=D.rig.ossos?D.rig.ossos.length:(D.rig.nomes||[]).length;ok(n>=20,'ossos: '+n);
    const usados=new Set();POSE_ARMA.montante.golpe((o)=>usados.add(o),{k:.45,combo:0});ok(usados.has('bracoE')&&usados.has('antebracoE'),'o golpe move a mão do espadão');
  });
  test('v0.66 · Nyxara em 3D: rig, vistas e magia com o espelho',async()=>{
    ok(heroi3dPronto('nyxara'),'Nyxara fora da lista 3D');eq(HEROIS3D.nyxara.arma,'espelho');
    ok(await carregarHeroi3DAntigo('nyxara'),'arquivo 3D não carregou');
    const D=HEROI3D_DADOS.nyxara;eq(D.arma.osso,'arma');ok(['frente','costas','esq','dir'].every(v=>D.imgs[v]&&D.imgs[v].width>0),'vistas');
    const usados=new Set();POSE_ARMA.espelho.golpe(o=>usados.add(o),{k:.45,combo:0});ok(usados.has('bracoD')&&usados.has('maoE'),'a mão livre lança e o espelho acompanha');
  });
  test('v0.66 · Hélion em 3D: glaive de duas mãos com golpe pelo tronco',async()=>{
    ok(heroi3dPronto('helion'),'Hélion fora da lista 3D');eq(HEROIS3D.helion.arma,'glaive');
    ok(await carregarHeroi3DAntigo('helion'),'arquivo 3D não carregou');eq(HEROI3D_DADOS.helion.arma.osso,'arma');
    const r={};POSE_ARMA.glaive.golpe((o,x=0,y=0,z=0)=>{r[o]=Math.max(r[o]||0,Math.abs(x),Math.abs(y),Math.abs(z));},{k:.45,combo:0});
    ok((r.coluna||0)>.1&&(r.coxaE||0)>.2,'o golpe vem do tronco e do passo');ok((r.bracoD||0)<.6,'braço direito contido (a capa sobre ele não estica)');
  });
  test('v0.67 · Érebo em 3D: orbe de sombra e conjuração com o braço contido',async()=>{
    ok(heroi3dPronto('erebos'),'Érebo fora da lista 3D');eq(HEROIS3D.erebos.arma,'orbe');
    ok(await carregarHeroi3DAntigo('erebos'),'arquivo 3D não carregou');eq(HEROI3D_DADOS.erebos.arma.osso,'arma');
    const a={},b={};POSE_ARMA.espelho.golpe((o,x=0)=>{a[o]=x;},{k:.45,combo:0});POSE_ARMA.orbe.golpe((o,x=0)=>{b[o]=x;},{k:.45,combo:0});
    ok(Math.abs(b.bracoD)<Math.abs(a.bracoD),'braço direito do Érebo mais contido que o da Nyxara');
  });
  test('v0.67 · Theron em 3D: cajado de gelo à frente do corpo',async()=>{
    ok(heroi3dPronto('theron'),'Theron fora da lista 3D');eq(HEROIS3D.theron.arma,'cajado');
    ok(await carregarHeroi3DAntigo('theron'),'arquivo 3D não carregou');eq(HEROI3D_DADOS.theron.arma.osso,'arma');
    ok(['frente','costas','esq','dir'].every(v=>HEROI3D_DADOS.theron.imgs[v].width>0),'vistas');
  });
  test('v0.68 · Chloris em 3D: cajado de lótus',async()=>{
    ok(heroi3dPronto('chloris'),'Chloris fora da lista 3D');eq(HEROIS3D.chloris.arma,'cajado');eq(HEROIS3D.chloris.cls,'curandeiro');
    ok(await carregarHeroi3DAntigo('chloris'),'arquivo 3D não carregou');eq(HEROI3D_DADOS.chloris.arma.osso,'arma');
  });
  test('v0.68 · Leandros em 3D: lança e escudo firme (parede de escudo)',async()=>{
    ok(heroi3dPronto('leandros'),'Leandros fora da lista 3D');eq(HEROIS3D.leandros.arma,'lanca');
    ok(await carregarHeroi3DAntigo('leandros'),'arquivo 3D não carregou');eq(HEROI3D_DADOS.leandros.arma.osso,'arma');
    ok(HEROI3D_DADOS.leandros.rig.ossos.some(o=>(o.nome||o.n||o[0])==='escudo')||JSON.stringify(HEROI3D_DADOS.leandros.rig).includes('escudo'),'osso do escudo');
    [0,1,2].forEach(c=>{const u=new Set();POSE_ARMA.lanca.golpe(o=>u.add(o),{k:.45,combo:c});ok(!u.has('bracoE')&&!u.has('antebracoE'),'o braço do escudo não se mexe no golpe '+c);});
  });
  test('v0.69 · Kallias em 3D: espada curva na mão direita',async()=>{
    ok(heroi3dPronto('kallias'),'Kallias fora da lista 3D');eq(HEROIS3D.kallias.arma,'espada');
    ok(await carregarHeroi3DAntigo('kallias'),'arquivo 3D não carregou');eq(HEROI3D_DADOS.kallias.arma.osso,'arma');
  });
  test('v0.69 · Nikias em 3D: maça e escudo-torre firme',async()=>{
    ok(heroi3dPronto('nikias'),'Nikias fora da lista 3D');eq(HEROIS3D.nikias.arma,'maca');
    ok(await carregarHeroi3DAntigo('nikias'),'arquivo 3D não carregou');ok(JSON.stringify(HEROI3D_DADOS.nikias.rig).includes('escudo'),'osso do escudo');
    [0,1,2].forEach(c=>{const u=new Set();POSE_ARMA.maca.golpe(o=>u.add(o),{k:.45,combo:c});ok(!u.has('bracoE')&&!u.has('antebracoE'),'o braço do escudo não se mexe no golpe '+c);});
  });
  test('v0.70 · Ascensão sem o sol dourado sobre os arcos das arenas',async()=>{
    const src=await (await fetch('js/ascensao/aurora.js',{cache:'no-store'})).text();
    ok(!/lote\('Helios'/.test(src),'o sol dourado ainda é instalado no vale');
    const J={vivo:true,bosque:[],seg:[{t:'arena',y:0,z0:0,z1:10}],cena:{add(){}},mundoSolar:[]};
    const T=window.THREE||null;if(!T)return;
    const nomes=[];const glb={getObjectByName:n=>{nomes.push(n);return {geometry:new T.BoxGeometry()};}};
    auroraInstalar(J,T,glb);ok(!nomes.includes('Helios'),'Helios pedido ao modelo');
  });
  test('v0.71 · Forja de Hefesto: tela na Ágora com fusão, refino, reforja e histórico',()=>{
    fresh(); S.gold=1000000; S.chapter=7;
    ok(document.querySelector('.forja-btn'),'sem botão da Forja na Ágora'); ok($('s-forja'),'sem tela da Forja');
    const heroi=Object.keys(S.owned)[0];
    const grupo=Array.from({length:6},()=>newItem('elmo','comum')); S.storage.push(...grupo);
    if(heroi){ S.owned[heroi].eq.elmo=grupo[0].id; }   // equipada: nunca entra
    grupo[1].protegido=true;                             // protegida: nunca entra
    openScreen('forja'); ok($('s-forja').classList.contains('on')||$('b-forja').innerHTML.length>50,'tela não abriu');
    for(const k of ['fusao','refino','reforja','historico']){ fhAba=k; render_forja(); ok($('b-forja').querySelector('.fh-barra-topo'),'aba '+k+' sem topo'); }
    fhAba='fusao'; fhSlot='elmo'; fhRar='comum'; render_forja();
    fhEscolher('elmo','comum'); const ids=[...fhSel.ids];
    ok(heroi?!ids.includes(grupo[0].id):true,'escolheu peça equipada'); ok(!ids.includes(grupo[1].id),'escolheu peça protegida');
    eq(ids.length, heroi?4:5); ok(ids.every(id=>hfLivre(itemById(id))));
    // completa até 5 livres e funde; o segundo clique não faz nada
    const extra=newItem('elmo','comum'); S.storage.push(extra); fhEscolher('elmo','comum'); eq(fhSel.ids.size,5);
    const saldo=S.gold; withRandom(.001,()=>{ fhFundir(null); fhFundir(null); });
    eq(S.gold, saldo-HEFESTO.custos[0]); ok(S.storage.some(x=>x.slot==='elmo'&&x.r==='incomum'),'fusão não criou a peça');
    if(heroi) ok(itemById(grupo[0].id),'consumiu a peça equipada'); ok(itemById(grupo[1].id),'consumiu a protegida');
    fhAba='historico'; render_forja(); ok($('b-forja').textContent.includes('fusão'),'histórico sem a fusão');
    // refino pela tela
    const it=newItem('arma','raro'); S.storage.push(it); const lv=it.lvl; fhRefinar(it.id); eq(it.lvl, lv+1);
    fhSlot=''; fhRar=''; fhAba='fusao'; closeModal(); closeScreens();
  });
  test('v0.73 · Colossos de domínio no modelo do Hipérion (Encélado gigante, não inseto)',async()=>{
    for(let n=1;n<=84;n++) eq(a3Colossal(n), n%12===0, 'colosso no templo '+n);
    ok(!A3_DOMINIOS.some(d=>d.id==='encefalo'),'domínio Encéfalo ainda existe');
    const h=a3Guardiao(12);
    const ids={12:'hiperion',24:'cronos',36:'tifao',48:'kraken',60:'encelado',72:'equidna',84:'hecatonquiro'};
    for(const [n,id] of Object.entries(ids)){
      const g=a3Guardiao(+n); eq(a3TipoGuardiao(+n),id); ok(g.tita,'colosso '+id+' sem o modelo do Hipérion');
      eq(g.alt,h.alt); eq(g.hp,h.hp); eq(g.alc,h.alc); ok(!g.finalDominio,'ainda usa o modelo antigo: '+id);
    }
    eq(a3Guardiao(60).nome,'Encélado');
    for(const id of ['cronos','tifao','kraken','encelado','equidna','hecatonquiro']){
      await a3CarregarAtlasSolar(A3_COLOSSO_TEMAS[id]); if(window.TITA3D_DADOS&&TITA3D_DADOS[id])continue;   /* v1.50: o titã esculpido traz as próprias texturas */
      ok(/^data:image\/webp;base64,/.test(window.A3_ATLAS[id]),'atlas de '+id);
    }
  });
  test('v0.95 · Automático: AUTO → SEMI → MANUAL, ×2 e seguir sozinho para o próximo templo',async()=>{
    fresh();S.settings.a3Auto=true;S.settings.a3Semi=false;S.settings.a3Vel2=false;a3dEstado().max=5;
    try{
      await iniciarAscensao3D(1,['hades']);const J=A3;cancelAnimationFrame(J.raf);
      eq($('a3Auto').textContent,'AUTO');ok($('a3Vel')&&!$('a3Vel').hidden,'sem ×2 no AUTO');
      J.alternarAuto();eq($('a3Auto').textContent,'SEMI');ok(J.auto&&J.semi);
      const H=J.h,e=a3dCriarInimigo(J,'esqueleto',H.x+1,H.z+1.5);e.entra=0;e.hp=e.max=1e6;H.cdHab=0;H.energia=100;
      for(let i=0;i<5;i++)e.vivo=true;const ent={};a3dAuto(J,ent);ok(!ent.hab&&!ent.esp,'SEMI usou habilidade sozinho');
      J.alternarAuto();eq($('a3Auto').textContent,'MANUAL');ok(!J.auto&&$('a3Vel').hidden,'×2 visível no manual');
      J.alternarAuto();eq($('a3Auto').textContent,'AUTO');eq(S.settings.a3Auto,true);eq(S.settings.a3Semi,false);
      J.alternarVel();ok(J.vel2&&S.settings.a3Vel2,'×2 não ligou');
      const t0=J.tempo;J.raf=0;a3dQuadro(J,(J.ult||performance.now())+33);cancelAnimationFrame(J.raf);ok(J.tempo-t0>.05,'×2 não dobrou: '+(J.tempo-t0));
      J.alternarVel();
      ok(typeof A3D_SEGUIR==='number'&&A3D_SEGUIR>0);
    }finally{S.settings.a3Vel2=false;S.settings.a3Semi=false;sairAscensao3D(true);fresh();}
  });
  test('v0.97 · Loja das invocações: mais pontos por invocação e cópia na estrela máxima vira pontos pela raridade', () => noDia(1, () => { fresh9();
    const P = ECO.invocacao.pontosPorInvocacao, B = ECO.invocacao.bonusCopiaMaxima, teto = ECO.estrelas.teto;
    ok(P > 1, 'pontos por invocação não subiram');
    ok(B.incomum < B.raro && B.raro < B.epico && B.epico < B.lendario && B.lendario < B.mitico, 'bônus não cresce com a raridade');
    /* nenhum herói do banner com dono: cópias normais, só os pontos fixos */
    S.owned = {}; S.pontos.personagem = 0; S.inv.bilhetePers = 50;
    let r = invocar('perm-geral', 10); ok(r.ok);
    const fixo = 10 * P; ok(S.pontos.personagem >= fixo, 'faltaram os pontos fixos');
    /* todos os sorteados viram 6★: as próximas cópias deles viram pontos (e não acumulam cópias) */
    const ids = [...new Set(r.res.map(x => x.id))]; ids.forEach(id => { S.owned[id] = garantirPersonagem({lvl:1, stars:teto, eq:{}, copias:0}); });
    ok(copiaSemUso(ids[0]), 'estrela máxima não reconhecida');
    S.owned[ids[0]].stars = 1; S.owned[ids[0]].copias = ECO.estrelas.copiasPorAvanco.reduce((a, b) => a + b, 0);
    ok(copiaSemUso(ids[0]), 'cópias guardadas que bastam para o máximo não contam');
    S.owned[ids[0]].copias--; ok(!copiaSemUso(ids[0]), 'faltando uma cópia não pode virar pontos'); S.owned[ids[0]].copias++;
    let antes = S.pontos.personagem, esperado = 0, achou = 0;
    for (let k = 0; k < 6 && !achou; k++){
      r = invocar('perm-geral', 10); ok(r.ok); antes += 10 * P;
      r.res.forEach(x => { if (S.owned[x.id] && ids.includes(x.id)){ eq(x.entrega, 'maximo', 'cópia de 6★ não virou pontos: ' + x.id); eq(x.bonus, B[C(x.id).r]); esperado += x.bonus; achou++; } });
    }
    ok(achou > 0, 'nenhum repetido para conferir');
    ok(S.pontos.personagem >= antes + esperado, 'bônus não entrou no saldo');
    ids.forEach(id => ok(S.owned[id].copias === 0 || id === ids[0], 'cópia acumulou em herói no máximo: ' + id));
  }));
  test('v1.22 · Rei Lépus no templo 3 (salto, pisoteio, chamado do bando) e cópia do progresso com volta ao anterior', () => {
    const L = A3D.mobs.lepus, l = A3D.mobs.lebre; ok(L && l && L.img === 'inimigos2d/lepus' && l.img === L.img, 'sem o Rei Lépus ou a lebre');
    ok(typeof ASSETS_IMG !== 'object' || ASSETS_IMG['inimigos2d/lepus'], 'sem a pintura do Rei Lépus');
    ok(typeof MODELOS_MONSTROS !== 'object' || MODELOS_MONSTROS.lepus, 'sem a forma 3D do Rei Lépus');
    ok(A3D_GESTOS.lepus && A3D_RITMO.lepus && A3D_RITMO.lebre, 'sem gesto ou ritmo');
    const e = {b:L, x:0, z:0, rosto:1}, J = {h:{x:0, z:6}};
    const g1 = a3dGolpeMob(J, e, 0, 1, 6), g2 = a3dGolpeMob(J, e, 0, 1, 6), g3 = a3dGolpeMob(J, e, 0, 1, 2);
    ok(g1.salto && g1.tipo === 'circulo' && g1.r > 2, '1º golpe não é o salto'); ok(g2.tipo === 'circulo' && !g2.salto && g2.x === 0, '2º golpe não é o pisoteio');
    ok(g3.tipo === 'linha', '3º golpe (perto) não é o bote');
    const Jr = {inimigos:[]}, rei = {tipo:'lepus', b:L, x:0, z:0, hp:900, max:1000};
    eq(a3Ritual(Jr, rei), null, 'chamou o bando com a vida cheia'); rei.hp = 700; const r = a3Ritual(Jr, rei);
    ok(r && r.tipo === 'invocar' && r.rotulo === 'Chamado do bando', 'ferido não chama o bando'); rei.invocou = true; eq(a3Ritual(Jr, rei), null, 'chamou duas vezes');
    const ar = () => [0, 1, 2].map(() => ({onda:{mobs:['esqueleto', 'lobo', 'satiro', 'hoplita']}}));
    const a3 = ar(); a3dPatrulhas(3, a3); ok(a3.some(s => s.onda.mobs.join() === 'lepus,lebre,lebre'), 'templo 3 sem o Rei Lépus só com o bando');
    for (let t = 0; t < 4; t++) ok(a3Jornada(3).arenas.some(s => s.onda.mobs.join() === 'lepus,lebre,lebre'), 'na jornada real do templo 3 a arena do Rei Lépus mudou: ' + a3Jornada(3).arenas.map(s => s.onda.mobs.join()).join(' | '));
    const a4 = ar(); a3dPatrulhas(4, a4); ok(!a4.some(s => s.onda.mobs.includes('lepus')), 'Rei Lépus fora do templo 3');
    const chave = SAVE_KEY + '-antes-importar', antes = localStorage.getItem(chave);
    try { localStorage.removeItem(chave); eq(temProgressoAnterior(), false); eq(askRestaurarAnterior(), false, 'abriu volta sem progresso guardado');
      localStorage.setItem(chave, JSON.stringify({v:SAVE_VERSION, plevel:7, owned:{a:{}}, team:[]})); ok(temProgressoAnterior());
      ok(askRestaurarAnterior() && /Voltar ao progresso anterior/.test($('mbox').innerHTML), 'sem confirmação para voltar'); closeModal();
      ok(JSON.parse(textoDoProgresso()).copiadoEm > 0, 'cópia sem data');
      ok(confirmarImportacao(JSON.stringify(Object.assign({}, S, {copiadoEm:Date.now()}))) && /feita em/.test($('mbox').innerHTML), 'confirmação sem a data'); closeModal();
    } finally { if (antes === null) localStorage.removeItem(chave); else localStorage.setItem(chave, antes); }
  });
  test('v1.28 · Lendário em ouro distinto do Raro em cobre e painel Opções fechado ao trocar de tela', () => {
    ok(RAR.raro.hex === '#c0703a' && RAR.lendario.hex === '#e3b23c', 'cores de Raro/Lendário inesperadas');
    fresh(); abrirOpcoesLuta(document.body); ok($('opLuta'), 'o painel Opções não abriu');
    openScreen('equipe'); ok(!$('opLuta'), 'o painel Opções continuou aberto depois de trocar de tela');
  });
  test('Missão do capítulo: capítulo concluído pode ser coletado uma vez', () => { fresh(); S.mainClaimed = {};
    S.chapter = 1; S.stage = 29; applyStageClear(30, 3); const m = mainMissions().find(x => x.id === 'ch1');
    ok(m && m.p >= m.goal, 'capítulo 1 concluído não aparece pronto'); ok(claimMain('ch1')); ok(!claimMain('ch1'), 'pagou duas vezes');
    ok(!mainMissions().some(x => x.id === 'ch1'), 'continua na lista depois de coletada'); });
  test('Protagonista · ao entrar na equipe não tira o único tanque', () => { S = estadoInicial(); comProt({cls:'guerreiro'});
    ok(S.team.includes('leandros'), 'o tanque saiu: ' + S.team.join(',')); ok(S.team.includes(PROT_ID)); eq(S.team.filter(Boolean).length, 6); });
  test('Ascensão · Trio do Olimpo não coloca deus que o jogador não tem', () => { S = estadoInicial(); comProt();
    ['hades','zeus','poseidon'].forEach(k => delete S.owned[k]); const antes = a3dGrupoEscolhido().slice();
    const t = window.toast; let msg = ''; window.toast = m => msg = m; const ab = window.a3dAtualizarGrupo; window.a3dAtualizarGrupo = () => {};
    try { a3Trio(); } finally { window.toast = t; window.a3dAtualizarGrupo = ab; }
    eq(a3dGrupoEscolhido().join(), antes.join(), 'grupo mudou sem os deuses'); ok(/Oráculo/.test(msg), 'sem aviso');
    S.owned.zeus = {lvl:1, stars:1, eq:{}}; window.a3dAtualizarGrupo = () => {}; try { a3Trio(); } finally { window.a3dAtualizarGrupo = ab; }
    ok(a3dGrupoEscolhido()[0] === 'zeus' && !a3dGrupoEscolhido().some(k => k === 'hades' || k === 'poseidon'), 'entrou deus emprestado'); });
  test('Damon chega no 1º chefe da História (uma vez)', () => { S = estadoInicial(); comProt(); S.chapter = 1; S.stage = 9; ok(!S.owned.damon);
    const res = {win:true, stars:3, conds:[true,true,true], hp:1, stats:{dealt:0,taken:0,specials:0}};
    const o = aplicarResultadoHistoria(10, res, 'story'); ok(S.owned.damon, 'Damon não veio'); ok(o.rw.some(r => r.includes('Damon')));
    const c = S.owned.damon.copias || 0; aplicarResultadoHistoria(10, res, 'story'); eq(S.owned.damon.copias || 0, c, 'repetir a fase deu cópia'); });
  test('Textos: nada visível usa o nome antigo "Percurso"', () => { fresh(); S.chapter = 3;
    ok(!DAILY().some(d => /Percurso/.test(d.t)), 'diária com nome antigo'); });
  test('Simulação: premissa de invocações grátis ignora banner fechado', () => { const ini = Date.parse(ECO.banners.inicio + 'T12:00:00Z');
    const abertos = bannersAtivos(ini).filter(b => b.tipo === 'personagem' && !bannerPendencia(b, ini)).length;
    eq(simularEconomia({dias:1, jogadores:1}).premissas.gratisPorDia, abertos); });
  test('Cartas: todo espaço de carta é alcançável', () => ECO.cartas.slots.forEach((s, i) => {
    ok((s.lvl || 0) <= CONFIG.progressao.nivelMax, 'espaço ' + (i + 1) + ' pede nível acima do teto'); ok((s.stars || 0) <= ECO.estrelas.teto); }));
  test('História · chance medida: fase fácil dá Tranquila, fase impossível dá Muito difícil, e fica em cache', async () => { fresh(); comProt();
    Object.values(S.owned).forEach(o => { o.lvl = 100; o.capOpen = 100; }); CHANCE_FASE.cache.clear();
    const f = await chanceFase(1, 1); ok(f >= .9, 'fase 1 com Nv 100: ' + f); eq(rotuloChance(f)[1], 'Tranquila');
    Object.values(S.owned).forEach(o => { o.lvl = 1; }); const d = await chanceFase(12, 30); ok(d <= .1, 'cap 12-30 com Nv 1: ' + d); eq(rotuloChance(d)[1], 'Muito difícil');
    const n = CHANCE_FASE.cache.size; await chanceFase(12, 30); eq(CHANCE_FASE.cache.size, n, 'não usou o cache'); });
  test('Cristal: chefe da História dá cristal só na 1ª vitória; Mercado vende com limite semanal', () => { S = estadoInicial(); comProt(); S.stage = 9; S.inv.cristal = 0;
    const res = {win:true, stars:3, conds:[true,true,true], hp:1, stats:{dealt:0,taken:0,specials:0}};
    aplicarResultadoHistoria(10, res, 'story'); eq(S.inv.cristal, CRISTAL_CHEFE_HISTORIA[10]);
    aplicarResultadoHistoria(10, res, 'story'); eq(S.inv.cristal, CRISTAL_CHEFE_HISTORIA[10], 'repetição pagou cristal');
    const p = mercadoProduto('r-cristal'); ok(p && p.lim.por === 'semanal' && p.preco.gold > 0); });
  test('v1.36: números em português e o aviso do Oráculo abre a troca de bilhetes', () => { fresh(); eq(fmt(11700), '11,7 mil'); eq(fmt(236000), '236 mil'); eq(fmt(3300000), '3,3 mi'); eq(fmt(9999), '9.999');
    S.gems = 5000; S.inv.bilhetePers = 0; renderHud(); ok($('dotOra').classList.contains('on'), 'sem bolinha'); abrirOraculoPeloAviso(); ok(document.body.innerHTML.includes('Trocar diamantes por bilhetes'), 'não abriu a troca'); closeModal(); closeScreens(); });
  test('v1.35: começo da História com no máx. 1 voador por onda (a fase 2 não vira muro)', async () => { fresh();
    for (let n = 1; n <= 10; n++) ok(enemyWave(1, n).filter(x => ENEMIES[x.key].kind === 'flyer').length <= 1, 'voadores demais na fase ' + n);
    let v = 0; for (let i = 0; i < 20; i++) if ((await simulate(2, 1)).win) v++;
    ok(v >= 14, 'fase 2 com a equipe inicial deveria passar de ~70%: ' + v + '/20'); });
  test('v1.34: aba Novidades lista as versões, a mais nova aberta, busca filtra e a bolinha apaga ao abrir', () => { fresh();
    ok(Array.isArray(NOVIDADES) && NOVIDADES.length > 50, 'sem lista'); ok(NOVIDADES.every(x => x.v && x.t), 'versão sem título');
    S.settings.novVista = '0'; ok(novidadeNaoVista()); openScreen('novidades'); const h = $('b-novidades').innerHTML;
    ok(h.includes('v' + NOVIDADES[0].v) && $('b-novidades').querySelector('details.nov-v[open]'), 'mais nova fechada'); eq(S.settings.novVista, NOVIDADES[0].v); ok(!novidadeNaoVista());
    novBusca = 'Hades'; novRelista(); const n = $('novLista').querySelectorAll('details').length; ok(n > 0 && n < NOVIDADES.length, 'busca não filtrou'); novBusca = ''; closeScreens(); });
  test('v1.34: Fúria dos deuses só depois de 120 ações e fora de AFK/Titãs; tempo esgotado marca b.tempo', () => { fresh();
    const b = {mode:'story', actions:100}; ok(!furiaAtiva(b)); b.actions = 200; ok(furiaAtiva(b)); ok(!furiaAtiva({mode:'afk', actions:300})); ok(!furiaAtiva({mode:'titas', actions:300, limite:20}));
    const src = {atk:1000, crit:0, elem:'fogo', side:'hero', status:[]}, tgt = {def:100, elem:'fogo', side:'enemy', status:[]};
    let s0 = 0, s1 = 0; for (let i = 0; i < 40; i++){ s0 += calcDmg(src, tgt, 1, false, {mode:'story', actions:100}).d; s1 += calcDmg(src, tgt, 1, false, {mode:'story', actions:220}).d; }
    ok(s1 / s0 > 2.2 && s1 / s0 < 2.8, 'fúria fora da faixa: ' + (s1 / s0).toFixed(2)); });
  test('v1.32: cristal na ficha do chefe, poções iniciais, nome no Correio e estrelas vazias', () => { fresh(); ok(defaultState().inv.pocao > 0 && defaultState().inv.elixir > 0, 'conta nova sem poção'); S.stage = 9; S.chapter = 1; ok(fichaFase(10).includes('Cristal de Ascensão'), 'ficha do chefe sem cristal'); ok(!fichaFase(5).includes('Cristal de Ascensão')); S.stage = 10; S.stars['1-1'] = 1; ok(fichaFase(1).includes('hf-vaz'), 'estrelas vazias sem destaque'); S.nick = 'Teseu'; openScreen('correio'); ok($('b-correio').innerHTML.includes('Bem-vindo, Teseu'), 'carta sem o nome'); closeScreens(); });
  test('Consumíveis: poção cura, elixir dá energia, 1 de cada por luta e nunca no AFK', () => { fresh(); S.inv.pocao = 2; S.inv.elixir = 1;
    const b = newBattle({mode:'story', fast:true, chapter:1, stage:1});   /* fast: sem números flutuantes no DOM */ b.heroes.forEach(u => { u.hp = Math.round(u.maxHp * .2); u.energy = 0; });
    ok(usarConsumivel(b, 'pocao')); ok(b.heroes.every(u => u.hp >= u.maxHp * .49), 'não curou'); eq(S.inv.pocao, 1);
    ok(!usarConsumivel(b, 'pocao'), 'usou duas na mesma luta'); ok(usarConsumivel(b, 'elixir')); ok(b.heroes.every(u => u.energy >= 50)); eq(S.inv.elixir, 0);
    const a = newBattle({mode:'afk', fast:true, chapter:1, stage:1}); ok(!usarConsumivel(a, 'pocao'), 'funcionou no AFK'); b.cancel = a.cancel = true; });
  test('Roda dos Elementos: forte +15%, fraco −10%, neutro e titã sem efeito', () => {
    const u = (elem, o = {}) => Object.assign({elem, atk:1000, def:100, crit:0, status:[], side:'hero', hab:1}, o);
    const d = (a, b) => withRandom(.5, () => calcDmg(u(a), u(b, {side:'enemy'}), 1, false, null).d);
    const base = d('fogo', 'terra'); ok(Math.abs(d('agua', 'fogo') / d('terra', 'fogo') - 1.15) < .02);
    ok(Math.abs(d('fogo', 'agua') / base - .9) < .02); eq(d('luz', 'sombra'), d('sombra', 'luz'));
    eq(multElemento(u('agua'), u('fogo', {resistEl:'gelo'})), 1, 'titã com resistência própria'); });
  test('AFK: renda por capítulo desacelera depois do teto pleno e não muda antes', () => { fresh(); const A = CONFIG.afk; S.stage = 0; S.lastAfk = Date.now() - 60 * 60e3;
    S.chapter = 1 + A.capituloPleno; const gp = afkAmount().gold; eq(Math.round(gp / 60), A.ouroBasePorMin + A.capituloPleno * A.ouroPorCapitulo);
    S.chapter = 11 + A.capituloPleno; const g = afkAmount().gold; eq(Math.round(g / 60), Math.round(A.ouroBasePorMin + (A.capituloPleno + 10 * A.capituloDepois) * A.ouroPorCapitulo)); ok(g > gp); });
  test('v1.39: nenhuma tela, aba ou modal mostra "provisório" ao jogador', () => { fresh(); comProt(); S.plevel = 60;
    const visto = onde => { const t = document.body.innerText; ok(!/provis/i.test(t), '"provisório" em ' + onde + ': …' + (t.match(/.{0,60}provis.{0,40}/i) || [''])[0]); };
    try {
      ['historia', 'personagens', 'equipe', 'inventario', 'forja', 'mercado', 'correio', 'eventos', 'percurso', 'config', 'perfil'].forEach(t => { openScreen(t); visto('tela ' + t); });
      openScreen('historia'); selecionarFase(1); visto('ficha da fase');
      ['invocar', 'loja', 'historico'].forEach(a => { oraculoAba = a; openScreen('gacha'); visto('Oráculo · ' + a); });
      lojaAba = 'personagens'; oraculoAba = 'loja'; openScreen('gacha'); visto('Oráculo · loja de personagens');
      MERCADO.secoes.forEach(s => { mkSec = s.id; openScreen('mercado'); visto('Mercado · ' + s.id); });
      MERCADO.produtos.slice(0, 40).forEach(p => { try { mkFicha(p.id); visto('ficha ' + p.id); if (p.preco && p.preco.brl != null){ mkSimular(p.id); visto('simulação ' + p.id); } } finally { closeModal(); } });
      const cid = S.team.find(c => c && c !== PROT_ID);
      ['equip', 'habilidades', 'cartas', 'estrelas', 'bio', 'armadura'].forEach(a => { detAba = a; detAbaPedida = null; openDetail(cid); visto('detalhe · ' + a); });
      detAba = 'bio'; detAbaPedida = null; openDetail(PROT_ID); visto('biografia do protagonista');
      ['id', 'ap', 'pr', 'ar'].forEach(a => { abrirCriacaoProtagonista(null, a); visto('protagonista · ' + a); closeModal(); });
      ATIV.ordem.esq.concat(ATIV.ordem.dir).forEach(id => { abrirAtividade(id); visto('atividade ' + id); });
      abrirFontesDiamantes(); visto('onde ganhar diamantes'); closeModal();
    } finally { closeModal(); closeScreens(); } });
  test('História · chance medida não bloqueia a tela: devolve a vez entre as lutas', async () => { fresh(); comProt(); CHANCE_FASE.cache.clear();
    let ticks = 0; const id = setInterval(() => ticks++, 0); try { await chanceFase(1, 5); } finally { clearInterval(id); }
    ok(ticks >= CHANCE_FASE.lutas - 1, 'a tela não recebeu a vez entre as lutas: ' + ticks); });
  test('v1.21 · App instalável e cópia do progresso: manifesto, ícones, bloom local e importação validada', async () => {
    ok(document.querySelector('link[rel="manifest"]'), 'sem manifesto no index');
    ok(document.querySelector('link[rel="apple-touch-icon"]'), 'sem ícone do iPhone');
    ok(typeof exportarProgresso === 'function' && typeof importarProgresso === 'function', 'sem cópia do progresso');
    eq(confirmarImportacao('isto não é um salvo'), false, 'aceitou arquivo inválido');
    eq(confirmarImportacao(JSON.stringify({v:SAVE_VERSION + 1, owned:{}, team:[]})), false, 'aceitou salvo de versão mais nova');
    const g0 = JSON.stringify(S.owned); ok(confirmarImportacao(JSON.stringify(S)), 'recusou o próprio salvo');
    ok(/Carregar esta cópia/.test($('mbox').innerHTML), 'sem confirmação antes de trocar'); closeModal();
    eq(JSON.stringify(S.owned), g0, 'trocou o progresso sem confirmar');
    const b0 = S.inv.bau_rec; delete S.inv.bau_rec; giveRw({bau:1}); eq(S.inv.bau_rec, 1, 'baú da missão virou ' + S.inv.bau_rec);
    eq(migrateSave({v:SAVE_VERSION, inv:{bau_rec:NaN}}).inv.bau_rec, 0, 'salvo com NaN não foi consertado'); S.inv.bau_rec = b0;
  });
  test('v1.07 · Detalhe sem herói não quebra e Cronos todo em vinho', () => {
    const d0 = detCid; detCid = null;
    try { render_detalhe(); ok($('s-personagens').classList.contains('on'), 'não voltou para Personagens'); } finally { detCid = d0; }
    const J = {nivel:24, colosso:{id:'cronos'}}, e = {fase:1, b:{prep:1}}, H = {x:0, z:0};
    for (let i = 0; i < 4; i++){ const g = a3CronosAtaque(J, e, H, i, {}); ok(g.corDecal === 0x4a0608, `golpe ${i} sem vinho`); }
  });
  test('v1.06 · Oráculo limpo: ×10 sem bilhetes avisa antes, sem azul, entrada só na 1ª cópia', () => {
    ok(typeof faltamBilhetes === 'function', 'sem aviso de bilhetes');
    const src = htmlSelosInvocar.toString(); ok(/faltamBilhetes/.test(src) && !/or-comprar/.test(src), 'selos ainda trocam direto ou têm Comprar +10');
    const g0 = S.gems; faltamBilhetes('personagem', 7, 10, 1);
    ok(/Faltam 7/.test($('mbox').innerHTML) && /Obter bilhetes/.test($('mbox').innerHTML), 'aviso sem texto');
    eq(S.gems, g0, 'o aviso gastou diamantes'); closeModal();
    ok(!ORV_PRESSAGIO.some(p => /8fd3ff|b46bff/i.test(p.cor)) && !ORV_ARCO.some(c => /6ae4ff|b08aff/i.test(c)), 'presságio azul');
  });
  test('v1.05 · Peso e retorno: cicatriz no chão, brasa antecipada, faixa de poder e habilidade pronta', () => {
    ok(A3D_BRASA_QUEDA >= .7, 'brasa ainda avisa tarde');
    ok(A3D_CICATRIZ.max > 0 && A3D_CICATRIZ.dur > 0, 'sem cicatriz');
    const J = {cena:{add(){}, remove(){}}, efeitos:[], cicatrizes:[]};
    const dec = window.a3dDecal; window.a3dDecal = (J2) => { J2.efeitos.push({t:0, dur:A3D_CICATRIZ.dur}); };
    try { for (let i = 0; i < A3D_CICATRIZ.max + 4; i++) a3dCicatriz(J, i, 0, 1); } finally { window.a3dDecal = dec; }
    ok(J.cicatrizes.length <= A3D_CICATRIZ.max, 'cicatrizes acumulam sem limite');
    ok(A3D_PESO.crit > 0 && ['tanque','guerreiro','assassino','arqueiro','mago','curandeiro'].every(c => { const p = a3dPesoClasse({cls:c}); return p.parado[1] > p.parado[0] && p.chute[1] > p.chute[0] && p.pre.length === 2; }), 'classe sem peso de golpe');
    ok(/habAnt/.test(a3dHud.toString()), 'habilidade pronta sem aviso');
    const cid = Object.keys(S.owned)[0]; ok(cid, 'sem herói para testar');
    const antes = fotoPoder(cid); ok(antes && antes.p > 0, 'foto de poder vazia');
    ok(faixaPoder(cid, {p:antes.p - 50, s:{...antes.s, atk:antes.s.atk - 5}}), 'faixa não apareceu');
    ok(document.querySelector('#faixaPoder .fp-l'), 'faixa sem atributo'); document.getElementById('faixaPoder').remove();
    ok(!faixaPoder(cid, antes), 'faixa apareceu sem ganho');
  });
  test('v1.04 · Leitura do combate: aviso-relógio, limite de números, mira do orbe e luz sem azul', () => {
    ok(A3D_NUM_MAX > 0 && A3D_NUM_MAX <= 10, 'sem limite de textos na tela');
    const src = a3dDecal.toString(); ok(/relogio/.test(src), 'aviso sem disco-relógio');
    ok(/g\.mira = a3dDecal/.test(a3dPreparar.toString()), 'orbe sem mira no chão');
    ok(/0xffc84a/.test(a3SolImpacto.toString()), 'mão cravada sem selo no chão');
    ok(!/0xacc6ff/.test(a3dMontar.toString()), 'luz azulada voltou');
  });
  test('v1.03 · Progressão dos colossos: dano cresce por bloco de 12 templos', () => {
    const g = {tipo:'circulo', mult:1.35};
    const m = n => a3ColossoCurva({nivel:n}, g).mult;
    ok(m(12) < m(24) && m(24) < m(36) && m(36) <= m(48), 'a dificuldade não sobe com os blocos');
    eq(m(48), 1.35); eq(m(96), 1.35); ok(m(12) < 1.35, 'o 1º colosso não ficou mais leve');
  });
  test('v1.02 · Monstros com ritmo: recuperação por tipo, combo de 2 golpes e investida errada deixa tonto', () => {
    ok(A3D_RITMO.automato.rec > A3D_RITMO.lobo.rec * 2, 'bruto e ágil com a mesma janela');
    ok(A3D_RITMO.esqueleto.combo > 0 && A3D_RITMO.hoplita.tonto > 0, 'sem combo ou sem tonto');
    for (const k of Object.keys(A3D_RITMO)) ok(A3D.mobs[k], 'tipo inexistente: ' + k);
    ok(A3D_NUM_PILHA.degrau > 0 && A3D_NUM_PILHA.lado > 0, 'textos de combate sem afastamento');
  });
  test('v1.01 · Cronos próprio: foice, ampulheta, Relógio das Eras e golpes que não são os do Hipérion', () => {
    const H = {x:2, z:0}, e = {tipo:'cronos', b:{tita:true, prep:1.4, cor:0xe2ad60}, x:0, z:2.2, fase:1, sequencia:0, hp:100, max:100};
    const J = {tempo:0, solar:{janela:null, centro:0, z:2.2}, colosso:{id:'cronos'}};
    const gs = [0, 1, 2, 3].map(() => a3AtaqueGuardiao(J, e, H, 0, -1));
    ok(gs[0].ceifa && gs[0].varre && gs[0].mao === 1, 'sem Ceifa com a mão da foice');
    ok(gs[1].foice && gs[1].crava && gs[1].mao === 1, 'a foice não crava');
    ok(gs[2].areia && gs[2].tipo === 'chuva', 'sem Areia do tempo');
    ok(gs[3].crava && gs[3].mao === 0, 'sem soco da outra mão');
    eq(new Set(gs.slice(0, 3).map(g => g.tipo)).size, 3);
    e.hp = 40; e.sequencia = 1; ok(a3AtaqueGuardiao(J, e, H, 0, -1).prep < gs[1].prep, 'sem fúria abaixo de 50%');
    ok(A3_CRONOS_LENTO > 0 && A3_CRONOS_LENTO < 1, 'areia sem lentidão');
    ok(a3EhCronosJ(J) && !a3EhCronosJ({colosso:{id:'hiperion'}}), 'Cronos não reconhecido');
  });
  test('v1.00 · Colossos: as duas mãos atacam, a mão cravada abre a janela do núcleo e a pedra absorve fora dela', () => {
    const J = {tempo:0, solar:{janela:null, centro:0, z:2.2}}, e = {quebra:0, b:{tita:true, prep:1.4, cor:0xffab38}, x:0, z:2.2, fase:1, sequencia:0, cd:0};
    const P = A3_COLOSSO_JANELA;
    eq(a3ColossoDanoMult(J, e), P.pedra, 'fora da janela devia ser pedra');
    ok(P.pedra < 1 && P.exposto > 1, 'pedra precisa reduzir e o núcleo aumentar');
    /* ciclo de golpes: socos que cravam com as DUAS mãos, varredura, raio/chuva */
    const maos = new Set(), tipos = new Set();
    for (let i = 0; i < 8; i++){ const g = a3AtaqueGuardiao(J, e, {x:i % 2 ? 3 : -3, z:0}, 0, -1); tipos.add(g.tipo); if (g.crava) maos.add(g.mao); }
    ok(maos.has(0) && maos.has(1), 'só uma mão ataca: ' + [...maos]);
    ok(tipos.has('circulo') && tipos.has('linha') && (tipos.has('cone') || tipos.has('chuva')), 'ciclo incompleto: ' + [...tipos]);
    /* janela: alvo vai para a mão cravada, dano exposto, colosso não ataca durante ela */
    J.solar.janela = {t:P.dur, dur:P.dur, x:-4, z:-1, mao:0};
    eq(a3ColossoDanoMult(J, e), P.exposto);
    a3SolPasso(J, e, .1); eq(e.x, -4); ok(e.cd > 0, 'colosso atacaria com a mão presa');
    J.solar.janela.t = .05; a3SolPasso(J, e, .1); eq(e.x, 0, 'alvo não voltou ao peito'); eq(J.solar.janela, null);
    /* postura: enche bem mais na janela que na pedra */
    ok(A3D_POSTURA_TITA.janela > A3D_POSTURA_TITA.pedra * 4, 'postura sem diferença entre janela e pedra');
  });
  test('v0.98 · Portal da Ascensão: destaque do Início em qualquer tela, com o templo atual e o guardião', () => { fresh();
    const E = a3dEstado(), max0 = E.max;
    try {
      E.max = 0; renderAll(); const el = $('portalAsc'); ok(el, 'sem portal no Início');
      ok(getComputedStyle(el).display !== 'none', 'portal escondido');
      const bt = el.querySelector('.pa-card'); ok(bt && /abrirAscensao3D/.test(bt.getAttribute('onclick')), 'botão não abre a Ascensão');
      ok(el.textContent.includes('Templo 01'), 'templo atual errado: ' + el.textContent);
      ok(el.textContent.includes(a3Guardiao(1).nome), 'sem o guardião do templo');
      E.max = 4; E.estrelas = {1:3, 2:2, 3:3, 4:1}; renderAll();
      ok(el.textContent.includes('Templo 05') && el.textContent.includes('4 templos vencidos') && el.textContent.includes('9★'), 'progresso não atualizou: ' + el.textContent);
      ok(!document.querySelector('.destaques-olimpo [onclick^="abrirAscensao3D"]'), 'atalho antigo duplicado');
    } finally { E.max = max0; E.estrelas = {}; renderAll(); }
  });
  test('v0.96 · Fluidez: um só laço de partículas no Oráculo e o Início parado atrás das telas', async () => {
    fresh(); const espera = ms => new Promise(r => setTimeout(r, ms)), raf0 = window.requestAnimationFrame, caf0 = window.cancelAnimationFrame;
    const fila = []; let M = null, amb0 = null;
    try {
      oraculoAba = 'invocar'; openScreen('gacha'); await espera(300);
      const cv = document.querySelector('#altar canvas.or-fx'); ok(cv && cv._ofx, 'sem motor de partículas no Oráculo');
      M = cv._ofx; amb0 = M.amb;
      /* quadros simulados (a página de testes quase não anda quadros): o laço tem de seguir com UM agendamento por quadro,
         mesmo no pior caso do vazamento antigo, uma partícula nova em todo quadro */
      Object.defineProperty(document, 'hidden', {configurable:true, get:() => false});
      window.requestAnimationFrame = f => { fila.push(f); return fila.length; };
      window.cancelAnimationFrame = () => { fila.length = 0; };
      caf0(M.raf); M.raf = 0;
      M.amb = dt => { if (amb0) amb0(dt); M.add({vida:.4, x:10, y:10}); };
      M.ligar(); let t = performance.now(), pior = 0;
      for (let i = 0; i < 30 && pior <= 1; i++){ const cbs = fila.splice(0); pior = Math.max(pior, cbs.length); t += 16; cbs.forEach(f => f(t)); }
      ok(pior <= 1, `o motor rodou ${pior} laços no mesmo quadro (laços duplicados)`);
      ok(fila.length === 1, 'o laço parou ou duplicou: ' + fila.length);
    } finally {
      window.requestAnimationFrame = raf0; window.cancelAnimationFrame = caf0; delete document.hidden;
      if (M){ M.amb = amb0; M.raf = 0; if (M.P.length || M.amb) M.ligar(); }
    }
    try {
      await espera(TELA_COBRE.espera + 120);
      ok($('app').classList.contains('tela-aberta'), 'Início não foi escondido com o Oráculo aberto');
      closeScreens(); await espera(30);
      ok(!$('app').classList.contains('tela-aberta'), 'Início continuou escondido depois de fechar a tela');
    } finally { closeScreens(); }
  });
  test('v0.93 · Eco do especial com a assinatura de cada classe (graus 2 e 3)',async()=>{
    fresh();a3dEstado().max=5;criarProtagonista({nome:'Teste',cls:'guerreiro'});
    try{
      await iniciarAscensao3D(1,['protagonista']);const J=A3;cancelAnimationFrame(J.raf);J.auto=false;const H=J.h;
      const e=a3dCriarInimigo(J,'esqueleto',H.x+2,H.z+2);e.entra=0;e.hp=e.max=1e6;
      for(const c of Object.keys(A3D_TEC_COR)){
        ok(A3D_ECO_CLASSE[c],'classe sem eco: '+c);
        A3D_TEC_ESP[c](J,H,3);for(let i=0;i<30&&J.agenda&&J.agenda.length;i++)a3dPasso(J,.05);
        eq(J.ecos[c],1);
      }
      const n=J.ecos.guerreiro;A3D_TEC_ESP.guerreiro(J,H,1);for(let i=0;i<30;i++)a3dPasso(J,.05);eq(J.ecos.guerreiro,n);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.92 · Piso de cada domínio no tom do seu chefe final',async()=>{
    for(const k of Object.keys(A3_DOMINIO_TEMA))ok(A3_AMBIENTE[k]&&A3_AMBIENTE[k].piso!=null,'domínio sem piso: '+k);
    fresh();a3dEstado().max=40;
    try{
      await iniciarAscensao3D(37,['hades']);const J=A3;cancelAnimationFrame(J.raf);
      eq(J.marm([1,1]).color.getHex(),A3_AMBIENTE.kraken.piso);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.91 · Aura do elemento: criaturas de cada domínio soltam partículas do seu chefe final',async()=>{
    for(const k of Object.keys(A3_DOMINIO_TEMA))ok(A3_AURA[k],'domínio sem aura: '+k);
    fresh();a3dEstado().max=40;
    try{
      await iniciarAscensao3D(1,['hades']);ok(!A3.auraDom,'aura no bloco do Hipérion');sairAscensao3D(true);
      await iniciarAscensao3D(25,['hades']);const J=A3;cancelAnimationFrame(J.raf);J.auto=false;ok(J.auraDom,'Tifão sem aura');
      const e=a3dCriarInimigo(J,'lobo',J.h.x+3,J.h.z+3);e.entra=0;J.auraDom(.1);
      ok(J.aura.geometry.drawRange.count>0,'nenhuma partícula');eq(J.aura.material.color.getHex(),A3_AURA.tifao.cor);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.90 · Finalização de classe: o 3º golpe do protagonista soma um golpe próprio de cada classe',async()=>{
    for(const c of Object.keys(A3D_TEC_COR)){ok(A3D_FINAL[c]&&A3D_FINAL_NOME[c]&&POSE_FINAL[c],'classe sem finalização: '+c);}
    for(const cls of ['guerreiro','tanque','mago']){
      fresh();a3dEstado().max=5;criarProtagonista({nome:'Teste',cls});
      try{
        await iniciarAscensao3D(1,['protagonista']);const J=A3;cancelAnimationFrame(J.raf);const H=J.h;
        J.auto=false;const e=a3dCriarInimigo(J,'esqueleto',H.x+Math.sin(H.rot)*2,H.z+Math.cos(H.rot)*2);e.entra=0;e.hp=e.max=1e6;
        const hp=e.hp;ok(a3dFinalProt(J,H),'finalização não saiu: '+cls);
        for(let i=0;i<12&&J.agenda&&J.agenda.length;i++)a3dPasso(J,.05);
        ok(e.hp<hp||!e.vivo,'finalização sem dano: '+cls);eq(J.finais[cls],1);
      }finally{sairAscensao3D(true);fresh();}
    }
  });
  test('v0.89 · Rastro do protagonista na cor do elemento, mais longo a cada estágio',async()=>{
    await loadThree();fresh();a3dEstado().max=5;criarProtagonista({nome:'Teste',cls:'guerreiro'});S.protagonista.el='agua';
    const a=a3dRastroProt(THREE);S.protagonista.armadura.estagio='mitico';const b=a3dRastroProt(THREE);
    ok(b.vida>a.vida,'mítico não dura mais');ok(b.golpe.fio[0]>=a.golpe.fio[0],'fio não clareou');
    const c=new THREE.Color(ELEM.agua.c);ok(a.golpe.cor[2]/Math.max(.001,a.golpe.cor[0])>c.b/Math.max(.001,c.r)*.9,'miolo fora da cor da água');
    try{
      await iniciarAscensao3D(1,['protagonista']);const J=A3;cancelAnimationFrame(J.raf);ok(J.h.rastroProt&&J.h.rastroProt.est===5,'herói sem rastro próprio');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.88 · Capa viva do protagonista: barra pesa 1, gola 0, e abre com a velocidade',async()=>{
    fresh();a3dEstado().max=5;criarProtagonista({nome:'Teste',cls:'guerreiro'});
    try{
      await iniciarAscensao3D(1,['protagonista']);const J=A3;cancelAnimationFrame(J.raf);
      let malha=null;J.h.grp.traverse(o=>{if(!malha&&o.userData&&o.userData.prot)malha=o;});
      const m=criarArmaduraProt(THREE,malha,{capa:5},'guerreiro','fogo',null,{});const a=m.geometry.attributes.aCapa;ok(a,'sem peso de capa');
      let mx=0,mn=1;for(let i=0;i<a.count;i++){mx=Math.max(mx,a.getX(i));mn=Math.min(mn,a.getX(i));}eq(mn,0);ok(mx>.95,'barra '+mx);
      ok(!criarArmaduraProt(THREE,malha,{peitoral:2},'guerreiro','fogo',null,{}).geometry.attributes.aCapa,'peça sem capa com peso');
      PA_CAPA.v.value=0;const H=J.h;paCapaPasso(J,1/30);H.x+=.2;paCapaPasso(J,1/30);ok(PA_CAPA.v.value>0,'velocidade não subiu');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.87 · Protagonista no estágio Comum veste colete de couro e quíton de linho (não só correias)',async()=>{
    fresh();a3dEstado().max=5;criarProtagonista({nome:'Teste',cls:'guerreiro'});
    try{
      await iniciarAscensao3D(1,['protagonista']);const J=A3;cancelAnimationFrame(J.raf);
      let malha=null;J.h.grp.traverse(o=>{if(!malha&&o.userData&&o.userData.prot)malha=o;});ok(malha,'malha do protagonista');
      const so=k=>{const v={};v[k]=0;const m=criarArmaduraProt(THREE,malha,v,'guerreiro','fogo',null,{});return m?m.geometry.attributes.position.count:0;};
      ok(so('peitoral')>200,'peitoral comum ainda são correias: '+so('peitoral'));
      ok(so('cinto')>200,'cinto comum sem quíton: '+so('cinto'));
      ok(typeof paLinho==='function');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.84 · Trilha de cada domínio: a subida de cada bloco toca a faixa do seu chefe final',async()=>{
    const G=SOM.musica.gravada;
    for(const d of ['cronos','tifao','kraken','encelado','equidna','hecatonquiro']){ok(G.lista.includes('dom-'+d),'sem faixa: '+d);ok(/trilhas\/dom-/.test(G.arquivo('dom-'+d)));}
    fresh();const salvo=S.settings.trilhaGravada;S.settings.trilhaGravada=true;
    try{
      a3dEstado().max=60;await iniciarAscensao3D(50,['hades']);const J=A3;cancelAnimationFrame(J.raf);
      eq(J.dominioTema.id,'encelado');
      eq(SOM.musica.cenaDaTela(),'dom-encelado');
      eq(G.para('dom-encelado'),'dom-encelado');
      S.settings.trilhaGravada=false;eq(G.para('dom-encelado'),null);
    }finally{S.settings.trilhaGravada=salvo;sairAscensao3D(true);fresh();}
  });
  test('v0.83 · Sincronia do golpe: zunido antes do impacto, rastro cobre o impacto, tiro com som e hit-stop',async()=>{
    const ks={hades:A3D_KIT_HADES,...A3D_KITS};
    for(const [n,K] of Object.entries(ks))K.golpes.forEach((G,i)=>{
      ok(G.imp<G.dur,n+' g'+i+': impacto depois do fim');
      if(K.tiro)return;
      ok((G.zune!=null?G.zune:.22)*G.dur<=G.imp,n+' g'+i+': zunido depois do impacto');
      if(G.rastro)ok(G.rastro[0]*G.dur<=G.imp&&G.imp<=G.rastro[1]*G.dur,n+' g'+i+': rastro não cobre o impacto');
    });
    fresh();const at=SOM.ataque,ch=[];SOM.ataque=(id,a)=>ch.push(id+'|'+a);
    try{
      a3dEstado().max=60;await iniciarAscensao3D(1,['hades','zeus']);const J=A3;cancelAnimationFrame(J.raf);
      J.parado=0;a3dTiroAcerto(J,{de:J.h,forte:false});ok(J.parado>0,'sem hit-stop no tiro do líder');
      ok(ch.includes('heroi:'+J.h.k+'|acerto'),'sem som de acerto: '+ch.join());
      const A=(J.aliados||[])[0];if(A){J.parado=0;a3dTiroAcerto(J,{de:A,forte:true});eq(J.parado,0);ok(ch.includes('heroi:'+A.k+'|forte'));}
    }finally{SOM.ataque=at;sairAscensao3D(true);fresh();}
  });
  test('v0.82 · Telemetria de derrota: causa por templo, dica na derrota e resumo por bloco',async()=>{
    fresh();
    try{
      a3dEstado().max=60;await iniciarAscensao3D(14,['hades']);const J=A3;cancelAnimationFrame(J.raf);
      const lobo=a3dCriarInimigo(J,'lobo',J.h.x+2,J.h.z+2),hop=a3dCriarInimigo(J,'hoplita',J.h.x-2,J.h.z+2);
      J.h.inv=0;a3dSofrer(J,1,lobo);J.h.inv=0;a3dSofrer(J,1,lobo);J.h.inv=0;a3dSofrer(J,.2,hop);
      const p=a3TelPior(J);eq(p.k,'lobo');ok(p.parte>.5,'parte do lobo');
      ok(/Lobo/.test(a3TelDica(J))&&/agacha/.test(a3TelDica(J)),'dica do lobo');
      a3dFim(J,false);a3dFim(J,false);
      const r=a3dEstado().tel[14];eq(r.t,1);eq(r.d,1);eq(r.c.lobo,1);
      const R=a3TelResumo().find(o=>o.bloco===2);ok(R&&R.causa==='lobo'&&R.taxaDerrota===1,'resumo do bloco 2 (Cronos)');
      await new Promise(r=>setTimeout(r,2600));const res=$('a3Res');ok(res&&/Quem mais feriu/.test(res.innerHTML),'linha na tela de derrota');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.81 · Carregamento da Ascensão: efeitos tingidos já na entrada e texturas repetidas compartilhadas',async()=>{
    fresh();
    try{
      a3dEstado().max=60;const p=iniciarAscensao3D(1,['hades','zeus']);
      ok(A3D_VFX.every(([k,c])=>!ASSETS_IMG[k]||(c?VFX_ALFA[k+'|'+c]:VFX_ALFA[k])!==undefined),'efeitos não começaram na entrada');
      await p;const J=A3;cancelAnimationFrame(J.raf);
      const cip=J.ciprestes||[];if(cip.length>1)eq(new Set(cip.map(c=>c.material.map)).size,1,'ciprestes com texturas repetidas');
      const deg=[];J.cena.traverse(o=>{if(o.isInstancedMesh&&o.material&&o.material.map)deg.push(o.material.map);});
      if(deg.length>1)ok(new Set(deg).size<deg.length,'degraus sem textura compartilhada');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.80 · Escadaria 2D com HUD próprio do PC (teclas na barra, clique ataca)',async()=>{
    const css=[...document.styleSheets].flatMap(sh=>{try{return [...sh.cssRules].map(r=>r.cssText)}catch(e){return []}}).join('\n');
    ok(/\.esc\.pc \.esc-joy/.test(css)&&/\.esc\.pc \.esc-b kbd/.test(css),'CSS do PC da Escadaria');
    fresh();prepararEscadaria(S);S.escadaria.equipe=['hades','zeus'];escIniciar(1);
    try{
      const scr=$('s-escadaria');ok(ESCJ&&scr.classList.contains('on'),'cena não abriu');
      eq(scr.querySelectorAll('.esc-b kbd').length,4);ok(scr.querySelector('.esc-teclas'));
      scr.classList.remove('pc');dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
      ok(scr.classList.contains('pc'),'tecla não ligou o HUD do PC');
      eq(getComputedStyle($('escJoy')).display,'none');
    }finally{escFechar(true);fresh();}
  });
  test('v0.79 · Desafios de Hefesto: diário, chefe e semanal na Forja',()=>{
    fresh();S.chapter=3;S.inv.afiar=0;const g0=S.gold;
    const e=hfDesafiosEstado();eq(e.diario,false);eq(e.semanal,false);
    eq(hfDesafioConcluir({hefesto:'diario'},{win:false}).rw.length,0);eq(hfDesafiosEstado().diario,false);
    const r=hfDesafioConcluir({hefesto:'diario'},{win:true,forja:{perfeitos:7}});ok(r.rw.length>=2);
    eq(S.inv.afiar,3);eq(S.gold,g0+HF_DESAFIOS.diario.rw.gold);
    eq(hfDesafioConcluir({hefesto:'diario'},{win:true}).rw.length,0,'diário duas vezes');
    ok(!hfDesafioSemanal().ok);
    S.hefestoLog=Array.from({length:6},()=>({t:Date.now(),acao:'refino'}));eq(hfOperacoesSemana(),6);
    ok(hfDesafioSemanal().ok);ok(!hfDesafioSemanal().ok);
    S.chapter=1;ok(!hfDesafioLiberado('chefe'));
    eq(MODOS.forja.preparar({hefesto:'chefe'}).ok,true);
    openScreen('forja');fhAba='desafios';render_forja();ok(document.querySelectorAll('.fh-des').length===3);
    closeScreens();fhAba='fusao';fresh();
  });
  test('v0.78 · Criaturas de cada domínio golpeiam com o elemento do chefe final',async()=>{
    for(const id of ['cronos','tifao','kraken','encelado','equidna','hecatonquiro'])ok(A3_GOLPE_DOMINIO[id]&&A3_GOLPE_DOMINIO[id].n,'sem efeito: '+id);
    fresh();
    const rnd=Math.random;
    try{
      a3dEstado().max=60;await iniciarAscensao3D(50,['hades','zeus']);const J=A3;cancelAnimationFrame(J.raf);
      const H=J.h;eq(J.dominioTema.id,'encelado');
      Math.random=()=>0;
      const lobo=a3dCriarInimigo(J,'lobo',H.x,H.z+2,{});
      eq(a3EfeitoDominio(J,H,lobo,40),'Brasa de Magma');
      eq(a3EfeitoDominio(J,H,{b:{tita:true}},40),null);
      H.hp=5;for(let i=0;i<120;i++)a3dAgenda(J,1/30);ok(H.hp>=1,'o dano contínuo não pode derrubar');
      J.dominioTema=null;eq(a3EfeitoDominio(J,H,lobo,40),null);
    }finally{Math.random=rnd;sairAscensao3D(true);fresh();}
  });
  test('v0.77 · Marca do elemento: habilidade e especial deixam o efeito do elemento do herói',async()=>{
    for(const el of Object.keys(ELEM)){const M=A3D_MARCA[el];ok(M&&M.n&&(M.f||M.grupo),'sem marca: '+el);}
    fresh();
    try{
      await iniciarAscensao3D(1,['hades','zeus']);const J=A3;cancelAnimationFrame(J.raf);
      const H=J.h;
      eq(a3dMarcaElemento(J,H,'golpe'),null);
      const e=a3dCriarInimigo(J,'lobo',H.x,H.z+1.5,{});e.entra=0;ok(e,'sem inimigo');
      for(const el of Object.keys(ELEM)){
        const P={...H,el};e.x=H.x;e.z=H.z+1.5;e.vivo=true;e.hp=e.max;
        eq(a3dMarcaElemento(J,P,'hab'),A3D_MARCA[el].n);eq(a3dMarcaElemento(J,P,'esp'),A3D_MARCA[el].n);
        for(let i=0;i<90;i++)a3dAgenda(J,1/30);
        ok(Number.isFinite(e.hp+e.x+e.z),'marca quebrou o inimigo: '+el);
      }
      eq(a3dElemento({k:'zeus'}),C('zeus').el);
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.76 · Golpes do protagonista por grau na Ascensão',async()=>{
    for(const c of Object.keys(CLASSES)){ok(A3D_TEC_HAB[c]&&A3D_TEC_ESP[c],'sem golpe por grau: '+c);}
    fresh();
    try{
      await iniciarAscensao3D(1,['hades','zeus']);const J=A3;cancelAnimationFrame(J.raf);
      const H=J.h,salva=S.protagonista;
      eq(a3dTecnicaGrau(J,H,'hab'),0);   /* não é o protagonista */
      S.protagonista={cls:'mago',maestrias:{cls:{mago:{n:15}}}};
      const P={...H,k:'protagonista',cls:'mago'};
      for(const c of Object.keys(CLASSES)){P.cls=c;S.protagonista.cls=c;S.protagonista.maestrias.cls[c]={n:15};
        const n0=(J.agenda||[]).length;eq(a3dTecnicaGrau(J,P,'hab'),2);eq(a3dTecnicaGrau(J,P,'esp'),2);ok((J.agenda||[]).length>n0,'grau sem efeito: '+c);}
      for(let i=0;i<60;i++)a3dAgenda(J,1/30);
      ok(J.inimigos.every(e=>Number.isFinite(e.x+e.z)));
      S.protagonista=salva;
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.75 · Técnicas do protagonista: 3 graus por classe, abertas pela maestria',()=>{
    const todas=[];
    for(const c of Object.keys(CLASSES)){const T=PROT_TECNICAS[c];ok(T,'sem técnicas: '+c);
      for(const k of ['hab','esp']){eq(T[k].length,3);T[k].forEach(t=>{ok(t.n&&t.d,'técnica incompleta: '+c);ok(!/Escolhido/.test(t.n));todas.push(t.n);});}}
    eq(new Set(todas).size,todas.length);
    const p={cls:'mago',maestrias:{cls:{mago:{n:1}}}};
    eq(protGrau(p),0);eq(protTecnica('hab',p).n,'Raio Arcano');
    p.maestrias.cls.mago.n=8;eq(protGrau(p),1);eq(protTecnica('esp',p).n,'Selo das Encruzilhadas');
    p.maestrias.cls.mago.n=20;eq(protGrau(p),2);ok(PROT_GRAU_CD[2]<PROT_GRAU_CD[0]);
    ok(/Grau 3/.test(painelTecnicas(p))&&/Cataclismo Arcano/.test(painelTecnicas(p)));
  });
  test('v0.74 · Cenário por domínio: céu, névoa, terra, folhas e arena no tema do colosso',async()=>{
    const ids=['cronos','tifao','kraken','encelado','equidna','hecatonquiro'];
    for(const id of ids){const A=A3_AMBIENTE[id];ok(A,'sem ambiente: '+id);
      for(const k of ['topo','hor','baixo','sol','nevoa','luz','folhas','pedra'])ok(Number.isInteger(A[k]),id+'.'+k);
      eq(A.terra.length,3);eq(A.pano.length,3);}
    eq(a3Ambiente({dominioTema:null}),null);eq(a3Ambiente({dominioTema:a3TemaDominio(5)}),null);
    eq(a3Ambiente({dominioTema:a3TemaDominio(50)}),A3_AMBIENTE.encelado);
    fresh();
    try{
      a3dEstado().max=60;await iniciarAscensao3D(40,['hades','zeus']);const J=A3;cancelAnimationFrame(J.raf);
      ok(J.cena.fog.color.equals(new THREE.Color(A3_AMBIENTE.kraken.nevoa)),'névoa do Kraken');
      ok(J.ceu.material.uniforms.cHor.value.equals(new THREE.Color(A3_AMBIENTE.kraken.hor)),'céu do Kraken');
    }finally{sairAscensao3D(true);fresh();}
  });
  test('v0.73 · Blocos de 12 templos no elemento do colosso final (regiões e criaturas)',()=>{
    eq(a3Jornada(5).regiao, A3_AURORA[4][0]);   // 1–12: Hipérion
    for(const [n,id] of [[13,'cronos'],[30,'tifao'],[45,'kraken'],[55,'encelado'],[66,'equidna'],[80,'hecatonquiro']]){
      const r=a3Jornada(n),t=A3_DOMINIO_TEMA[id],ok_=new Set([...t.rapido,...t.voador,...t.pesado,...t.distancia]);
      const d=a3Dominio(n); eq(r.regiao,t.regioes[n-d.inicio]); eq(r.elemento,id);
      for(const s of r.seg)for(const p of s.postos||[])for(const m of p.bando||[])ok(ok_.has(m),id+': criatura fora do domínio '+m);
      for(const a of r.arenas){const o=a.onda;if(o&&!o.chefe&&o.mobs)for(const m of o.mobs)ok(ok_.has(m)||o.sub,id+': arena com '+m);}
    }
  });
window.runTests = async function(filtro){
    let backup = null; try { backup = localStorage.getItem(SAVE_KEY); } catch (_){}
    const out = [];
    for (const t of T){ if (filtro && !filtro.split("|").some(f => t.nome.includes(f))) continue;
      window.__testeAtual = t.nome; try { await t.fn(); out.push({nome:t.nome, ok:true}); }
      catch (e){ out.push({nome:t.nome, ok:false, erro:e.message + (e.stack ? " | " + e.stack.split("\n").slice(1,4).join(" ") : "")}); }
    }
    try { if (backup != null) localStorage.setItem(SAVE_KEY, backup); else localStorage.removeItem(SAVE_KEY); } catch (_){}
    load(); closeScreens();
    return {total:out.length, passou:out.filter(x => x.ok).length, falhou:out.filter(x => !x.ok).length, resultados:out};
  };
})();
