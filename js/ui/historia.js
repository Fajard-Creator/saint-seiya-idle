/* ---------------- HISTÓRIA ---------------- */
/* v0.15 (§10): a campanha virou um MAPA ilustrado por capítulo — caminho, três regiões, chefes com retrato,
   marcos narrativos e a ficha da fase (inimigos, objetivos, recompensas, dificuldade e estado). A lógica, a
   quantidade de fases e as três estrelas (mesmos critérios) não mudaram. */
let histSel = null, histVisto = null;
const COND_ESTRELAS = ['Vencer com ≥30% de vida', 'Vencer com mais de 60% de vida', 'Nenhum herói derrotado'];
function estadoFase(n){ return n <= S.stage ? 'feita' : n === S.stage + 1 ? 'prox' : 'bloq'; }
function caminhoMapa(pts){
  if (pts.length < 2) return '';
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++){ const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`; }
  return d;
}
function render_historia(){
  const B = $('b-historia'), ch = S.chapter, cap = capHistoria(ch), next = Math.min(30, S.stage + 1);
  if (histSel == null || histSel > next) histSel = next;
  const recem = histVisto && histVisto.ch === ch && S.stage > histVisto.st ? S.stage : 0; histVisto = {ch, st:S.stage};
  const pts = Array.from({length:30}, (_, k) => posFaseMapa(k + 1)), arte = typeof ASSETS_IMG === 'object' && ASSETS_IMG['historia/' + cap.mapa];
  const estrelas = Array.from({length:30}, (_, k) => S.stars[ch + '-' + (k + 1)] || 0).reduce((a, b) => a + b, 0);
  const lider = (S.team || []).find(c => c && S.owned[c]);
  const nos = pts.map((p, k) => { const n = k + 1, e = estadoFase(n), boss = n % 10 === 0, st = S.stars[ch + '-' + n] || 0;
    /* o líder espera ao lado da fase, do lado de onde o caminho chega (em cima, ele cobria o chefe logo acima);
       no chefe continua em cima, porque o nome da região fica à direita */
    const ant = pts[k - 1], lado = boss ? '' : ant && Math.abs(ant.x - p.x) > 8 ? (ant.x < p.x ? 'esq' : 'dir') : p.x < 50 ? 'esq' : 'dir';
    const ini = boss ? `<span class="hm-rosto">${unitSVG({side:'enemy', key:chefeHistoria(ch, n)}, true)}</span>` : `<b>${n}</b>`;
    return `<button class="hm-no ${e} ${boss ? 'chefe' : ''} ${n === histSel ? 'sel' : ''} ${n === recem ? 'recem' : ''}" data-n="${n}" style="left:${p.x}%;top:${p.y}%;--d:${k * .02}s"
      onclick="selecionarFase(${n})" aria-label="Fase ${n}">${ini}${e === 'feita' ? `<i class="hm-est">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</i>` : ''}
      ${e === 'prox' && lider ? `<span class="hm-grupo ${lado}">${heroSVG(C(lider), {head:true})}</span>` : ''}</button>`; }).join('');
  /* v0.23.1: o nome da região fica ao lado do seu chefe (à direita: o caminho chega por baixo e sai pela esquerda),
     com o numeral num medalhão; antes ficava à esquerda e as fases da última fileira o cobriam */
  const regs = cap.reg.map((r, i) => { const pb = pts[i * 10 + 9], est = S.stage >= i * 10 + 10 ? 'feita' : S.stage >= i * 10 ? 'atual' : 'futura';
    return `<div class="hm-reg ${est}" style="top:${pb.y}%;left:calc(${pb.x}% + 30px)"><i>${['I', 'II', 'III'][i]}</i><span><small>${est === 'feita' ? 'Região liberta' : 'Região ' + (i + 1)}</small><b>${r.n}</b></span></div>`; }).join('');
  const feitoAte = S.stage > 0 ? caminhoMapa(pts.slice(0, Math.min(30, S.stage + 1))) : '';
  /* névoa sobre o que ainda não foi explorado (acima da próxima fase), com a borda esfumada */
  const nevoa = S.stage < 29 ? `<div class="hm-nevoa" style="height:${Math.max(0, pts[next - 1].y - 4).toFixed(1)}%"></div>` : '';
  B.innerHTML = `<div class="hist2" style="--cc:${cap.cor}">
    <div class="hist2-cab"><div><small class="kicker">Capítulo ${ch} · ${cap.local}</small><h3 class="serif">${cap.n}</h3>
        <p class="hist2-sin">${cap.d}</p>
        <div class="hist2-prog"><span><b>${S.stage}</b>/30 fases</span><span>★ <b>${estrelas}</b>/90</span>${ch > HIST_CAPS.length ? `<span>Ciclo ${Math.ceil(ch / HIST_CAPS.length)}: inimigos mais fortes</span>` : ''}</div>
        <div class="hist2-barra" aria-hidden="true">${cap.reg.map((r, i) => `<i style="--p:${Math.max(0, Math.min(1, (S.stage - i * 10) / 10))}" title="${r.n}"></i>`).join('')}</div></div>
      <details class="hist2-atalhos"><summary>Desafios e atalhos</summary><div class="row hist-atalhos">
        <button class="btn sm" onclick="dailyChallenge()">☀ Desafio diário ${S.daily.p.challenge ? '✓' : ''}</button><button class="btn sm" onclick="elemChallenge()">✦ Desafio elemental</button>
        <button class="btn sm" onclick="abrirAtividade('equipe')">🃏 Provação de Equipe (${ECO.provacao.desafiosPorDia - estadoProvacao().feitos.length}/${ECO.provacao.desafiosPorDia})</button>
        <button class="btn sm" onclick="abrirAtividade()">✦ Atividades</button>
        ${percursoMaxLevel() ? `<button class="btn sm" onclick="openScreen('percurso')">🏛 Escadaria do Olimpo</button>` : `<button class="btn sm" disabled title="Liberado ao concluir o Capítulo 1">Escadaria 🔒</button>`}</div></details></div>
    <div class="hist2-corpo">
      <div class="hist2-mapa-wrap" id="histMapaWrap"><div class="hist2-mapa ${arte ? '' : 'sem-arte'}" ${arte ? `style="background-image:url(${arte})"` : ''}>
        <svg class="hm-trilha" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path class="hm-t-todo" d="${caminhoMapa(pts)}" vector-effect="non-scaling-stroke"/>
          ${feitoAte ? `<path class="hm-t-feito" d="${feitoAte}" vector-effect="non-scaling-stroke"/><path class="hm-t-luz" d="${feitoAte}" vector-effect="non-scaling-stroke"/>` : ''}</svg>
        ${nevoa}${regs}${nos}</div></div>
      <aside class="hist2-ficha" id="histFicha">${fichaFase(histSel)}</aside>
    </div></div>`;
  requestAnimationFrame(() => { centralizarFase(); atualizarChanceFase(histSel); });
}
function rolador(el){ for (let p = el && el.parentElement; p; p = p.parentElement){ const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 4) return p; } return null; }
function centralizarFase(){
  const no = document.querySelector('#histMapaWrap .hm-no.sel'), sc = rolador(no); if (!no || !sc) return;
  const r = no.getBoundingClientRect(), rs = sc.getBoundingClientRect(), f = $('histFicha'), fixa = f && getComputedStyle(f).position === 'sticky' && f.getBoundingClientRect().top > rs.top + rs.height / 2;
  const util = fixa ? f.getBoundingClientRect().top - rs.top : rs.height;
  sc.scrollTop += r.top + r.height / 2 - rs.top - util * .45;
}
function selecionarFase(n){
  histSel = n;
  document.querySelectorAll('.hm-no.sel').forEach(x => x.classList.remove('sel'));
  const b = document.querySelector(`.hm-no[data-n="${n}"]`); if (b) b.classList.add('sel');
  const f = $('histFicha'); if (f) f.innerHTML = fichaFase(n);
  atualizarChanceFase(n);
}
/* v1.29: troca a estimativa pelo resultado medido (lutas rápidas), sem travar a tela */
async function atualizarChanceFase(n){
  if (typeof chanceFase !== 'function' || estadoFase(n) === 'bloq') return;
  const ch = S.chapter, kc = chaveChance(ch, n), p = await chanceFase(ch, n), el = document.querySelector('#histFicha .hf-dif');
  if (!el || histSel !== n || S.chapter !== ch) return;
  const k = rotuloChance(p); el.className = 'hf-dif ' + k[0];
  /* v1.38 PROVISÓRIO: perto do muro mostra a faixa; e as estrelas mais comuns nas vitórias medidas */
  const info = CHANCE_FASE.estrelas.get(kc), faixa = info && p > .1 && p < .97 ? faixaChance(p, info.n) : null;
  const txt = faixa ? `${Math.round(faixa[0] * 20) * 5}–${Math.round(faixa[1] * 20) * 5}% de vitória` : `~${Math.round(p * 100)}% de vitória`;
  const tip = info && info.e.some(x => x) ? info.e.indexOf(Math.max(...info.e)) : 0;
  el.querySelector('span').innerHTML = `Dificuldade: <b>${k[1]}</b> · ${txt}${tip ? ` · geralmente ${'★'.repeat(tip)}` : ''}`;
}
function fichaFase(n){
  const ch = S.chapter, cap = capHistoria(ch), r = cap.reg[regiaoFase(n)], e = estadoFase(n), boss = n % 10 === 0, st = S.stars[ch + '-' + n] || 0;
  const onda = enemyWave(ch, n), dif = dificuldadeFase(ch, n), D = ECO.diamantes;
  const objetivos = (S.objetivosFase || {})[ch + '-' + n] || (st === 3 ? [true,true,true] : []);
  const diam = [];
  if (e !== 'feita'){ diam.push(`${D.faseNova} pela 1ª vitória`); if (boss) diam.push(`${D.faseChefe} pelo chefe`); if (n === 30) diam.push(`${D.capitulo} pelo capítulo`); }
  if (st < 3) diam.push(`${D.tresEstrelas} com 3 estrelas pela 1ª vez`);
  const estado = e === 'feita' ? `<span class="hf-est feita">Conquistada <b>${'★'.repeat(st)}<i class="hf-vaz">${'☆'.repeat(3 - st)}</i></b></span>`
    : e === 'prox' ? '<span class="hf-est prox">Disponível</span>' : `<span class="hf-est bloq">🔒 Vença a fase ${S.stage + 1} primeiro</span>`;
  return `<div class="hf-topo"><div><small>${r.n}${boss ? ' · Chefe da região' : ''}</small><h4 class="serif">Fase ${n}</h4></div>${estado}</div>
    ${boss ? `<p class="hf-marco">${r.marco}</p>` : ''}
    <div class="hf-ini">${onda.map(x => `<div class="hf-i ${x.boss ? 'boss' : ''}" title="${x.name}" style="--ec:${ELEM[x.elem].c}"><span class="hf-rt">${unitSVG({side:'enemy', key:x.key}, true)}</span><small>${x.boss ? x.name : ''}</small></div>`).join('')}</div>
    <div class="hf-dif ${dif.k}"><span>Dificuldade estimada: <b>${dif.n}</b></span><small>Inimigos ~${fmt(dif.inimigo)} · sua equipe ${fmt(dif.equipe)}</small></div>
    <div class="hf-base"><details class="hf-mais"><summary>Objetivos e recompensas</summary>
      <ul class="hf-obj">${COND_ESTRELAS.map((t, i) => `<li class="${objetivos[i] ? 'ok' : ''}">${objetivos[i] ? '★' : '☆'} ${t}</li>`).join('')}</ul>
      <div class="hf-rw"><span>🪙 ${fmt(400 + n * 40)} dracmas</span><span>✦ 30 XP</span><span>⚔ 1 equipamento aleatório</span>${diam.length ? `<span>💎 ${diam.join(' · ')}</span>` : ''}${e !== 'feita' && ch === 1 && n === 10 && !S.owned.damon ? '<span>⚔ Novo aliado: Damon</span>' : ''}${e !== 'feita' && CRISTAL_CHEFE_HISTORIA[n] ? `<span>${iconeMaterial('cristal')} ${CRISTAL_CHEFE_HISTORIA[n]} Cristal de Ascensão</span>` : ''}</div>
      <small class="note">A dificuldade é medida em lutas simuladas com a sua equipe atual (provisória). Recompensas e critérios das estrelas não mudaram.</small></details>
    <button class="btn gold big hf-bt" ${e === 'bloq' ? 'disabled' : ''} onclick="startStoryBattle(${n})">${e === 'bloq' ? '🔒 Bloqueada' : e === 'feita' ? '↻ Repetir' : '⚔ Batalhar'}</button></div>`;
}
function startStoryBattle(n, kind = 'story'){
  /* Adendo V3.1: o protagonista é obrigatório SÓ nas fases da História (desafios e outros modos seguem livres) */
  if (kind === 'story' && typeof checarProtagonistaHistoria === 'function'){
    const ck = checarProtagonistaHistoria(); if (!ck.ok){ avisoProtagonistaHistoria(ck.motivo, () => startStoryBattle(n, kind)); return; } }
  if (!teamReady()) return;
  BT_RETURN = 'historia';
  const opt = kind === 'daily' ? {level:6 + S.stage * .75 + (S.chapter - 1) * 18, mult:1.1, noBoss:true, seed:777}
            : kind === 'elem' ? {elem:pick(Object.keys(ELEM).filter(e => Object.values(ENEMIES).some(x => x.el === e && !x.boss))), noBoss:true, seed:S.side.elemental * 31 + 5} : {};
  const title = kind === 'daily' ? 'Desafio Diário' : kind === 'elem' ? 'Desafio Elemental' : `Capítulo ${S.chapter} · Fase ${n}`;
  /* v0.23.1: abertura da luta com o nome da região; na fase de chefe, o chefe é anunciado com o marco da região */
  const reg = capHistoria(S.chapter).reg[regiaoFase(n)];
  const abertura = kind === 'story' ? {k:`Capítulo ${S.chapter} · ${reg.n}`, t:`Fase ${n}`, marco:n % 10 === 0 ? reg.marco : ''} : null;
  /* a recompensa é registrada NO FIM da luta; só a tela de resultado espera 0,7 s.
     (antes, sair nesse intervalo descartava a vitória, e o callback podia cair em outra luta) */
  openBattle({mode:'story', chapter:S.chapter, stage:n, title, opt, abertura, onEnd:res => {
    const luta = BT, out = aplicarResultadoHistoria(n, res, kind);
    setTimeout(() => { if (BT && BT === luta) storyResult(n, res, kind, out); }, 700); }});
}
function dailyChallenge(){ renovarDiarias(); if (S.daily.p.challenge){ toast('Desafio diário já concluído hoje.'); return; } startStoryBattle(Math.max(1, S.stage), 'daily'); }
function elemChallenge(){ startStoryBattle(Math.max(1, S.stage), 'elem'); }
function aplicarResultadoHistoria(n, res, kind){
  addDaily('battle');
  let rw = [], extra = '';
  const ch = S.chapter, marcos = [];   /* o capítulo pode avançar aqui: a tela de resultado usa o da luta */
  if (res.win && kind === 'daily' && S.daily.p.challenge){   /* o diário só paga uma vez por dia */
    save(); renderHud(); return {rw, extra:'<div class="note">Desafio diário já concluído hoje: sem nova recompensa.</div>', ch, marcos};
  }
  if (res.win && kind === 'story'){
    if (n === S.stage + 1 && n % 10 === 0) marcos.push(n === 30 ? 'Capítulo concluído' : 'Chefe da região derrotado');
    else if (n === S.stage + 1) marcos.push('Fase conquistada');
    if (res.stars >= 3 && (S.stars[ch + '-' + n] || 0) < 3) marcos.push('3 estrelas pela 1ª vez');
  }
  if (res.win){
    if (typeof pontuarEvento === 'function') pontuarEvento('historia');   /* v0.15: eventos */
    const gold = kind === 'story' ? 400 + n * 40 : 1500; S.gold += gold; gainXp(30); rw.push(`🪙 ${fmt(gold)} dracmas`, '✦ 30 XP');
    if (kind === 'story'){
      const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, hfPesos())); S.storage.push(it);
      if (['epico','lendario','primevo'].includes(it.r)) S.side.epicGot = 1;
      rw.push(`<span style="color:${RAR[it.r].hex}">${itemSVG(it.slot, it.r)} ${it.name}</span>`);
      /* Duas estrelas não identificam quais condições foram cumpridas. Guarde o conjunto da melhor vitória. */
      if (Array.isArray(res.conds) && res.stars >= (S.stars[ch + '-' + n] || 0)){
        S.objetivosFase = S.objetivosFase || {};
        S.objetivosFase[ch + '-' + n] = res.conds.slice(0, 3);
      }
      const gd = diamantesFase(n, res.stars);   /* 1ª vitória / chefe / capítulo / 1ª vez com 3 estrelas */
      const primeira = n === S.stage + 1;   /* antes de applyStageClear avançar a fase */
      /* v1.29: Damon (Comum, taxa 0 no Oráculo) entra pela campanha: 1º chefe do Capítulo 1 */
      if (primeira && ch === 1 && n === 10 && !S.owned.damon && ganharPersonagem('damon')) rw.push(`⚔ ${C('damon').n} se junta à sua companhia`);
      /* v1.30 PROVISÓRIO: cristal na 1ª vitória contra os chefes da História */
      const cr = primeira ? (CRISTAL_CHEFE_HISTORIA[n] || 0) : 0;
      if (cr){ S.inv.cristal = (S.inv.cristal || 0) + cr; rw.push(`${iconeMaterial('cristal')} ${cr} Cristal de Ascensão`); }
      if (applyStageClear(n, res.stars).chapterDone) extra = `<div class="note" style="color:var(--gold-2)">Capítulo concluído! Escadaria do Olimpo nível ${S.chapter - 1} liberada.</div>`;
      if (ganharDiamantes(gd, `História: fase ${n}`)) rw.push(`💎 ${gd} diamantes`);
    }
    if (kind === 'daily'){ addDaily('challenge'); S.inv.essencia += 3; rw.push('✨ 3 essências'); }
    if (kind === 'elem'){ S.side.elemental++; addDaily('elemental'); S.inv.essencia += 1; rw.push('✨ 1 essência'); }
  }
  save(); renderHud();
  return {rw, extra, ch, marcos};
}
/* r4: derrota com UMA dica do que mais pesou. Só lê o estado; sem causa clara, o conselho geral de antes. */
function dicaDerrota(ch, n){
  const time = (S.team || []).filter(c => c && S.owned[c]); if (!time.length) return '';
  const nome = c => C(c).n, cls = time.map(c => C(c).cls);
  try {
    const livres = (S.storage || []).filter(it => !equippedBy(it.id));
    /* r7: com o poder bem abaixo (< 80%), o motivo é o poder: a dica aponta o caminho (nível, peças guardadas, Panteão) */
    const dp = ch && typeof dificuldadeFase === 'function' ? dificuldadeFase(ch, n) : null, q = dp ? dp.equipe / Math.max(1, dp.inimigo) : 1;
    if (q < .8){
      const vias = ['suba o nível dos heróis'];
      if (livres.length) vias.push(`equipe ${livres.length === 1 ? 'a peça guardada' : `as ${livres.length} peças guardadas`}`);
      if (typeof panteaoLiberado === 'function' && panteaoLiberado()) vias.push('fortaleça o Panteão');
      return `Sua equipe tem <b>${Math.round(q * 100)}%</b> do poder dos inimigos. Para virar: ${vias.join(vias.length > 2 ? ', ' : ' e ').replace(/, ([^,]*)$/, ' e $1')}.`;
    }
    const semPeca = time.find(c => livres.some(it => !(S.owned[c].eq || {})[it.slot]));
    if (semPeca) return `<b>${nome(semPeca)}</b> está com espaço de equipamento vazio e há peças guardadas. Equipe-as antes de tentar de novo.`;
    if (ch){
      const conta = {}; enemyWave(ch, n).forEach(e => { conta[e.elem] = (conta[e.elem] || 0) + 1; });
      const el = Object.keys(conta).sort((a, b) => conta[b] - conta[a])[0], fracos = time.filter(c => RODA_ELEM[el] === C(c).el), forte = Object.keys(RODA_ELEM).find(k => RODA_ELEM[k] === el);
      if (el && fracos.length >= 2) return `Os inimigos são de <b>${ELEM[el].n}</b>, que leva vantagem sobre ${fracos.slice(0, 2).map(nome).join(' e ')}.${forte ? ` Heróis de <b>${ELEM[forte].n}</b> viram o jogo.` : ''}`;
    }
    if (!cls.includes('tanque')) return 'Sem tanque, os golpes caem nos heróis frágeis. Ponha um <b>Tanque</b> na linha da frente.';
    if (!cls.includes('curandeiro')) return 'Ninguém recupera a vida da equipe. Um <b>Curandeiro</b> na linha de trás aguenta lutas longas.';
    const lv = time.map(c => S.owned[c].lvl || 1), med = lv.reduce((a, v) => a + v, 0) / lv.length, i = lv.indexOf(Math.min(...lv));
    if (lv[i] < med * .7) return `<b>${nome(time[i])}</b> está bem abaixo do resto da equipe (Nv ${lv[i]}, média ${Math.round(med)}). Vale subir o nível ou trocar.`;
  } catch (e){ console.error(e); }
  return 'Evolua heróis, melhore equipamentos ou ajuste a formação.';
}
function storyResult(n, res, kind, out){
  const {rw, extra} = out, ch = out.ch || S.chapter, marcos = out.marcos || [], story = kind === 'story';
  const condTxt = COND_ESTRELAS;
  const nextBtn = res.win && story && S.stage + 1 <= 30 ? `<button class="btn gold" onclick="startStoryBattle(${S.stage + 1})">Próxima fase ›</button>` : '';
  const R = $('bResult');
  som(res.win ? 'vitoria' : 'derrota');
  /* v0.23.1: cerimônia como na Ascensão — região no alto, raios girando, estrelas uma a uma (com sino), recompensas em
     sequência e o marco conquistado. Na derrota, a comparação de poder diz o que falta. */
  const reg = story ? capHistoria(ch).reg[regiaoFase(n)] : null;
  const kick = story ? `Capítulo ${ch} · Fase ${n} · ${reg.n}` : kind === 'daily' ? 'Desafio diário' : 'Desafio elemental';
  const dif = !res.win && story && typeof dificuldadeFase === 'function' ? dificuldadeFase(ch, n) : null;
  R.innerHTML = `<div class="res-box hist-res ${res.win ? 'win' : 'lose'}">
    <small class="kicker">${kick}</small>
    <h2>${res.win ? 'Vitória' : res.tempo ? 'Tempo esgotado' : 'Derrota'}</h2>${!res.win && res.tempo ? '<p class="note">Os heróis resistiram, mas não venceram a tempo.</p>' : ''}
    ${res.win && marcos.length ? `<div class="res-marcos">${marcos.map(m => `<span>${m}</span>`).join('')}</div>` : ''}
    ${story ? `<div class="stars">${[0,1,2].map(i => `<span class="${res.conds[i] ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</span>`).join('')}</div>
    <ul class="conds">${condTxt.map((t,i) => `<li class="${res.conds[i] ? 'ok' : ''}">${res.conds[i] ? '✔' : '✖'} ${t}</li>`).join('')}</ul>` : ''}
    ${res.win ? `<div class="rw">${rw.map((r, i) => `<span style="--n:${i}">${r}</span>`).join('')}</div>`
      : `${res.tempo ? '' : '<p>A equipe recuou.</p>'}<p class="res-dica"><span>O que melhorar</span>${dicaDerrota(story ? ch : 0, n)}</p>${dif ? `<div class="res-poder ${dif.k}"><span>Sua equipe <b>${fmt(dif.equipe)}</b></span><i></i><span>Inimigos <b>${fmt(dif.inimigo)}</b></span></div>` : ''}`}
    <div class="bstats"><span>Dano causado <b>${fmt(res.stats.dealt)}</b></span><span>Dano recebido <b>${fmt(res.stats.taken)}</b></span><span>Especiais <b>${res.stats.specials}</b></span><span>Vida restante <b>${Math.round(res.hp * 100)}%</b></span></div>
    ${extra}
    <div class="row" style="justify-content:center;margin-top:12px">
      ${res.win ? '' : `<button class="btn" onclick="closeBattle();openScreen('equipe')">Ajustar equipe</button>`}
      ${kind === 'daily' ? '' : `<button class="btn" onclick="startStoryBattle(${n},'${kind}')">↻ Repetir</button>`}${nextBtn}
      <button class="btn" onclick="closeBattle();${extra ? 'closeScreens()' : "openScreen('historia')"}">Voltar</button>
    </div></div>`;
  R.classList.add('on');
  /* um sino por estrela, quando ela pousa (a animação dura .5 s a partir do atraso de cada uma) */
  const caixa = R.firstElementChild;
  if (res.win && story) res.conds.forEach((c, i) => c && setTimeout(() => { if (R.firstElementChild === caixa && R.classList.contains('on')){ som('estrela', {intervalo:0}); if (!(typeof fxCalmo === 'function' && fxCalmo()) && caixa.animate) caixa.animate([{transform:'translateY(0)'}, {transform:'translateY(2px)'}, {transform:'translateY(0)'}], {duration:160, easing:'ease-out'}); } }, 640 + i * 250));
}
