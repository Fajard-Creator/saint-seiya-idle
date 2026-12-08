/* ---------------- HISTÓRIA ---------------- */
function render_historia(){
  const B = $('b-historia');
  const next = S.stage + 1, isBoss = next % 10 === 0;
  const preview = enemyWave(S.chapter, next);
  B.innerHTML = `<div class="hist-head">
     <div><small class="kicker">Capítulo ${S.chapter}</small><h3 class="serif">${S.chapter === 1 ? 'O Juramento do Hoplita' : 'Os Ventos da Acrópole'}</h3></div>
     <div class="row hist-atalhos"><button class="btn" onclick="dailyChallenge()">☀ Desafio diário ${S.daily.p.challenge ? '✓' : ''}</button><button class="btn" onclick="elemChallenge()">✦ Desafio elemental</button>
     <button class="btn" onclick="abrirAtividade('equipe')">🃏 Provação de Equipe (${ECO.provacao.desafiosPorDia - estadoProvacao().feitos.length}/${ECO.provacao.desafiosPorDia})</button>
     <button class="btn" onclick="abrirAtividade()">✦ Atividades</button>
     ${percursoMaxLevel() ? `<button class="btn" onclick="openScreen('percurso')">🏛 Escadaria do Olimpo</button>` : `<button class="btn" disabled title="Liberado ao concluir o Capítulo 1">Percurso 🔒</button>`}</div></div>
   <div class="next-stage">
     <div class="ns-info"><small class="kicker">Próxima fase</small><h3 class="serif">Fase ${next}${isBoss ? ' · <span style="color:#f87171">Chefe</span>' : ''}</h3>
       <div class="ns-foes">${preview.map(e => `<div class="ns-foe" title="${e.name}" style="--ec:${ELEM[e.elem].c}">${unitSVG({side:'enemy', key:e.key}, true)}</div>`).join('')}</div>
       <small style="color:var(--txt-dim)">Estrelas: ★ vencer com ≥30% de vida · ★ com mais de 60% · ★ sem baixas</small></div>
     <button class="btn gold big" onclick="startStoryBattle(${next})">⚔ Batalhar</button>
   </div>
   <div class="stages">${Array.from({length:30}, (_, i) => { const n = i + 1, cl = n <= S.stage, nx = n === next; const st = S.stars[S.chapter + '-' + n] || 0;
     return `<button class="stage ${cl ? 'clear' : nx ? 'next' : 'lock'} ${n % 10 === 0 ? 'bossst' : ''}" ${nx || cl ? `onclick="startStoryBattle(${n})"` : ''}>${n}<small>${cl ? '★'.repeat(st) + '☆'.repeat(3 - st) : n % 10 === 0 ? '☠' : ''}</small></button>`; }).join('')}</div>`;
}
function startStoryBattle(n, kind = 'story'){
  if (!teamReady()) return;
  BT_RETURN = 'historia';
  const opt = kind === 'daily' ? {level:6 + S.stage * .75 + (S.chapter - 1) * 18, mult:1.1, noBoss:true, seed:777}
            : kind === 'elem' ? {elem:pick(Object.keys(ELEM).filter(e => Object.values(ENEMIES).some(x => x.el === e && !x.boss))), noBoss:true, seed:S.side.elemental * 31 + 5} : {};
  const title = kind === 'daily' ? 'Desafio Diário' : kind === 'elem' ? 'Desafio Elemental' : `Capítulo ${S.chapter} · Fase ${n}`;
  /* a recompensa é registrada NO FIM da luta; só a tela de resultado espera 0,7 s.
     (antes, sair nesse intervalo descartava a vitória, e o callback podia cair em outra luta) */
  openBattle({mode:'story', chapter:S.chapter, stage:n, title, opt, onEnd:res => {
    const luta = BT, out = aplicarResultadoHistoria(n, res, kind);
    setTimeout(() => { if (BT && BT === luta) storyResult(n, res, kind, out); }, 700); }});
}
function dailyChallenge(){ if (S.daily.p.challenge){ toast('Desafio diário já concluído hoje.'); return; } startStoryBattle(Math.max(1, S.stage), 'daily'); }
function elemChallenge(){ startStoryBattle(Math.max(1, S.stage), 'elem'); }
function aplicarResultadoHistoria(n, res, kind){
  addDaily('battle');
  let rw = [], extra = '';
  if (res.win && kind === 'daily' && S.daily.p.challenge){   /* o diário só paga uma vez por dia */
    save(); renderHud(); return {rw, extra:'<div class="note">Desafio diário já concluído hoje: sem nova recompensa.</div>'};
  }
  if (res.win){
    if (typeof pontuarEvento === 'function') pontuarEvento('historia');   /* v0.15: eventos */
    const gold = kind === 'story' ? 400 + n * 40 : 1500; S.gold += gold; gainXp(30); rw.push(`🪙 ${fmt(gold)} dracmas`, '✦ 30 XP');
    if (kind === 'story'){
      const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [35,30,20,10,4.6,.4])); S.storage.push(it);
      if (['epico','lendario','primevo'].includes(it.r)) S.side.epicGot = 1;
      rw.push(`<span style="color:${RAR[it.r].hex}">${itemSVG(it.slot, it.r)} ${it.name}</span>`);
      const gd = diamantesFase(n, res.stars);   /* 1ª vitória / chefe / capítulo / 1ª vez com 3 estrelas */
      if (applyStageClear(n, res.stars).chapterDone) extra = `<div class="note" style="color:var(--gold-2)">Capítulo concluído! Percurso nível ${S.chapter - 1} liberado.</div>`;
      if (ganharDiamantes(gd, `História: fase ${n}`)) rw.push(`💎 ${gd} diamantes`);
    }
    if (kind === 'daily'){ addDaily('challenge'); S.inv.essencia += 3; rw.push('✨ 3 essências'); }
    if (kind === 'elem'){ S.side.elemental++; S.inv.essencia += 1; rw.push('✨ 1 essência'); }
  }
  save(); renderHud();
  return {rw, extra};
}
function storyResult(n, res, kind, out){
  const {rw, extra} = out;
  const condTxt = ['Vencer com ≥30% de vida', 'Vencer com mais de 60% de vida', 'Nenhum herói derrotado'];
  const nextBtn = res.win && kind === 'story' && S.stage + 1 <= 30 ? `<button class="btn gold" onclick="startStoryBattle(${S.stage + 1})">Próxima fase ›</button>` : '';
  const R = $('bResult');
  som(res.win ? 'vitoria' : 'derrota');
  R.innerHTML = `<div class="res-box ${res.win ? 'win' : 'lose'}">
    <h2>${res.win ? 'Vitória' : 'Derrota'}</h2>
    ${kind === 'story' ? `<div class="stars">${[0,1,2].map(i => `<span class="${res.conds[i] ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</span>`).join('')}</div>
    <ul class="conds">${condTxt.map((t,i) => `<li class="${res.conds[i] ? 'ok' : ''}">${res.conds[i] ? '✔' : '✖'} ${t}</li>`).join('')}</ul>` : ''}
    ${res.win ? `<div class="rw">${rw.map(r => `<span>${r}</span>`).join('')}</div>` : `<p>A equipe recuou. Evolua heróis, melhore equipamentos ou ajuste a formação.</p>`}
    <div class="bstats"><span>Dano causado <b>${fmt(res.stats.dealt)}</b></span><span>Dano recebido <b>${fmt(res.stats.taken)}</b></span><span>Especiais <b>${res.stats.specials}</b></span><span>Vida restante <b>${Math.round(res.hp * 100)}%</b></span></div>
    ${extra}
    <div class="row" style="justify-content:center;margin-top:12px">
      ${res.win ? '' : `<button class="btn" onclick="closeBattle();openScreen('equipe')">Ajustar equipe</button>`}
      ${kind === 'daily' ? '' : `<button class="btn" onclick="startStoryBattle(${n},'${kind}')">↻ Repetir</button>`}${nextBtn}
      <button class="btn" onclick="closeBattle();${extra ? 'closeScreens()' : "openScreen('historia')"}">Voltar</button>
    </div></div>`;
  R.classList.add('on');
}
