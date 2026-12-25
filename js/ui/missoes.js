/* ---------------- MISSÕES ---------------- */
let mtab = 'diaria';
const DAILY = () => {
  renovarDiarias();
  const fixed = [
    {k:'afk', t:'Coletar recompensas AFK', goal:1, go:() => openAfk(), fixed:1},
    {k:'battle', t:'Participar de 2 batalhas', goal:2, go:() => openScreen('historia'), fixed:1},
    {k:'challenge', t:'Concluir o desafio diário', goal:1, go:() => openScreen('historia'), fixed:1},
  ];
  const todas = [
    {k:'levelup', t:'Evoluir um personagem', goal:1, go:() => openScreen('personagens'), pode:() => Object.values(S.owned).some(o => canLevel(o))}   /* v1.34: também no teto sem romper */,
    {k:'enhance', t:'Aprimorar um equipamento', goal:1, go:() => openDetail(S.team.find(Boolean)), pode:() => (S.storage || []).some(it => it.lvl < HEFESTO.max)},
    {k:'atividade', t:'Concluir 2 atividades da Central', goal:2, go:() => abrirAtividade()},   /* v0.10 */
    {k:'percurso', t:'Subir a Escadaria do Olimpo', goal:1, go:() => openScreen('percurso'), pode:() => S.chapter >= 2},
    /* v1.31: substitutas para o fim de jogo (só entram quando levelup/enhance ficam impossíveis) */
    {k:'elemental', t:'Vencer um desafio elemental', goal:1, go:() => openScreen('historia'), reserva:true},
    {k:'panteao', t:'Fortalecer o Panteão', goal:1, go:() => openScreen('personagens'), reserva:true, pode:() => typeof panteaoLiberado === 'function' && panteaoLiberado()},
  ];
  /* v1.31: a escolha do dia fica guardada (o sorteio não muda no meio do dia) e só usa tarefas possíveis */
  if (!Array.isArray(S.daily.vars)){
    const ok = d => !d.pode || d.pode(), base = todas.filter(d => !d.reserva && ok(d)), pool = base.length >= 3 ? base : base.concat(todas.filter(d => d.reserva && ok(d)));
    const seed = [...S.daily.date].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    S.daily.vars = (pool.length > 2 ? [pool[seed % pool.length], pool[(seed + 1) % pool.length]] : pool).map(d => d.k);
  }
  return [...fixed, ...S.daily.vars.map(k => todas.find(d => d.k === k)).filter(Boolean)];
};
const MILESTONES = CONFIG.missoes.marcos;
/* coletas idempotentes: um segundo clique (ou recarga) não duplica a recompensa */
function claimDaily(k){
  const d = DAILY().find(x => x.k === k); if (!d || S.daily.claimed[k] || (S.daily.p[k] || 0) < d.goal) return false;
  S.daily.claimed[k] = 1; ganharDiamantes(CONFIG.missoes.diariaGemas, 'Missão diária'); gainXp(CONFIG.missoes.diariaXp); registrarSemanal(); save(); return true;
}
function claimMain(id){ const m = mainMissions().find(x => x.id === id); if (!m || S.mainClaimed[id] || m.p < m.goal) return false; S.mainClaimed[id] = 1; giveRw(m.rw); save(); return true; }
function claimSide(id){ const m = sideMissions().find(x => x.id === id); if (!m || S.side.claimed[id] || m.p < m.goal) return false; S.side.claimed[id] = 1; giveRw(m.rw); save(); return true; }
function mainMissions(){
  const list = [];
  /* v1.29: o capítulo concluído vira S.chapter+1 / S.stage 0 na hora, então p nunca chegava a 30. Mostra primeiro o
     capítulo já concluído e ainda não coletado (um por vez); depois o capítulo atual. */
  for (let c = 1; c < S.chapter; c++) if (!S.mainClaimed['ch' + c]){
    list.push({id:'ch' + c, t:`Capítulo ${c} concluído`, sub:'Recompensa da campanha', p:30, goal:30, go:() => openScreen('historia'), rw:{gems:200}}); break; }
  list.push({id:'ch' + S.chapter, t:`Capítulo ${S.chapter} · Fase ${S.stage + 1}`, sub:S.chapter === 1 ? 'Avance na campanha' : capHistoria(S.chapter).n, p:S.stage, goal:30, go:() => openScreen('historia'), rw:{gems:200}});
  list.push({id:'lvl20', t:'Elevar um herói ao Nv 20', sub:'Herói mais forte da conta', p:Math.max(...Object.values(S.owned).map(o => o.lvl)), goal:20, go:() => openScreen('personagens'), rw:{gold:5000}});
  return list;
}
function sideMissions(){
  return [
    {id:'elem', t:'Vencer 3 desafios elementais', sub:'Atividade complementar', p:S.side.elemental, goal:3, go:() => openScreen('historia'), rw:{gold:4000}},
    {id:'epic', t:'Obter um equipamento Épico+', sub:'Abra baús ou vença fases', p:S.side.epicGot, goal:1, go:() => openScreen('inventario'), rw:{gems:80}},
    {id:'team', t:'Montar equipe com 2 do mesmo elemento', sub:'Bônus elemental', p:Math.max(...Object.values(elemCount())), goal:2, go:() => openScreen('equipe'), rw:{gold:2500}},
  ];
}
function elemCount(){ const m = {}; S.team.forEach(c => { if (c){ const e = C(c).el; m[e] = (m[e] || 0) + 1; } }); return m; }
function rwTxt(rw){ const a = []; if (rw.gold) a.push(fmt(rw.gold) + ' dracmas'); if (rw.gems) a.push(rw.gems + ' diamantes'); if (rw.bau) a.push('Baú especial'); return a.join(' + '); }
function rwFicha(rw){ const a = []; if (rw.gems) a.push('💎 ' + fmt(rw.gems)); if (rw.gold) a.push('🪙 ' + fmt(rw.gold)); if (rw.bau) a.push('Baú especial'); return a.join(' · '); }
function giveRw(rw){ if (rw.gold) S.gold += rw.gold; if (rw.gems) ganharDiamantes(rw.gems, 'Missões'); if (rw.bau) S.inv.bau_rec = (S.inv.bau_rec || 0) + rw.bau; }   /* v1.21: conta nova nasce sem o contador (antes virava NaN e o baú nunca abria) */
function setMTab(t){ mtab = t; renderMissions(); }
function toggleMissions(){ const m = $('missions'); m.classList.toggle('collapsed'); $('mtoggle').textContent = m.classList.contains('collapsed') ? '›' : '‹'; }
function renderMissions(){
  document.querySelectorAll('.mtabs button').forEach(b => b.classList.toggle('on', b.dataset.t === mtab));
  const L = $('mlist'); L.innerHTML = '';
  const daily = DAILY();
  const claimedCount = Object.keys(S.daily.claimed).length;
  const dClaim = daily.some(d => (S.daily.p[d.k] || 0) >= d.goal && !S.daily.claimed[d.k]) || MILESTONES.some(m => claimedCount >= m.n && !S.daily.mclaimed[m.n]);
  $('dotMD').classList.toggle('on', dClaim);
  const mains = mainMissions(), sides = sideMissions();
  $('dotMP').classList.toggle('on', mains.some(m => m.p >= m.goal && !S.mainClaimed[m.id]));
  $('dotMS').classList.toggle('on', sides.some(m => m.p >= m.goal && !S.side.claimed[m.id]));
  const mk = (o, done, claimed, onClaim) => {
    const b = document.createElement('div'); b.className = 'mitem' + (claimed ? ' done' : '');
    b.innerHTML = `<div class="t">${o.t}<small>${o.sub}</small>${o.rwh ? `<span class="m-rw">${o.rwh}</span>` : ''}<div class="mprog"><i style="width:${Math.min(1, o.p / o.goal) * 100}%"></i></div></div><span class="prog">${Math.min(o.p, o.goal)}/${o.goal}</span>`;
    const btn = document.createElement('button');
    if (claimed){ btn.className = 'go'; btn.textContent = '✓'; btn.disabled = true; }
    else if (done){ btn.className = 'go claim'; btn.textContent = 'Coletar'; btn.onclick = e => { e.stopPropagation(); onClaim(); }; }
    else { btn.className = 'go'; btn.textContent = 'Ir'; btn.onclick = e => { e.stopPropagation(); o.go(); }; }
    b.appendChild(btn);
    b.onclick = () => { if (!done) o.go(); };
    L.appendChild(b);
  };
  if (mtab === 'diaria'){
    const dg = CONFIG.missoes.diariaGemas;
    daily.forEach(d => { const p = S.daily.p[d.k] || 0; mk({...d, p, sub:d.fixed ? 'Fixa' : 'Variável', rwh:`💎 ${dg}`}, p >= d.goal, S.daily.claimed[d.k], () => { if (claimDaily(d.k)){ toast(`+${dg} diamantes`); renderAll(); } }); });
  } else if (mtab === 'principal'){
    mains.forEach(m => mk({...m, rwh:rwFicha(m.rw)}, m.p >= m.goal, S.mainClaimed[m.id], () => { if (claimMain(m.id)){ toast('Recompensa: ' + rwTxt(m.rw)); renderAll(); } }));
  } else {
    sides.forEach(m => mk({...m, rwh:rwFicha(m.rw)}, m.p >= m.goal, S.side.claimed[m.id], () => { if (claimSide(m.id)){ toast('Recompensa: ' + rwTxt(m.rw)); renderAll(); } }));
  }
  const M = $('milestones');
  if (mtab !== 'diaria'){ M.style.display = 'none'; return; }
  M.style.display = '';
  const total = daily.length;
  M.innerHTML = `<div class="ms-h">Coletadas hoje: <b>${claimedCount}/${total}</b></div>
    <div class="mbar"><i style="width:${claimedCount / total * 100}%"></i>${MILESTONES.map(m => {
      const ready = claimedCount >= m.n && !S.daily.mclaimed[m.n], got = S.daily.mclaimed[m.n];
      return `<button class="chest ${ready ? 'ready' : ''} ${got ? 'got' : ''}" style="left:${m.n / total * 100}%" title="${rwTxt(m.rw)}" onclick="claimMile(${m.n})">
        ${iconeItem(m.n === 5 ? 'bau_rec' : 'bau_eq', `<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="11" rx="2" fill="${m.n === 5 ? '#b51f2a' : '#a8702f'}" stroke="#2a1608"/><path d="M3 9a9 5 0 0 1 18 0" fill="${m.n === 5 ? '#e0505a' : '#d69a52'}" stroke="#2a1608"/><rect x="10" y="11" width="4" height="4" fill="#f7dd8a"/></svg>`, 'm-bau-ic')}<em>${m.n}</em></button>`; }).join('')}</div>`;   /* v0.11.1: baús pintados */
}
function claimMile(n){
  renovarDiarias();
  const claimedCount = Object.keys(S.daily.claimed).length, m = MILESTONES.find(x => x.n === n);
  if (!m) return;
  if (S.daily.mclaimed[n]){ toast('Já coletado.'); return; }
  if (claimedCount < n){ toast(`Colete ${n} missões diárias para abrir. Recompensa: ${rwTxt(m.rw)}`); return; }
  S.daily.mclaimed[n] = 1; giveRw(m.rw); toast((n === 5 ? '🏆 Baú especial! ' : '') + rwTxt(m.rw)); save(); renderAll();
}
