/* ---------------- AFK ---------------- */
function afkAmount(){
  const now = Date.now();
  /* proteção local: se o relógio voltou (ou o valor salvo é inválido), recomeça a contagem sem dar recompensa.
     Adiantar o relógio ainda não é detectável sem horário do servidor (pendência para lançamento). */
  if (!(S.lastAfk <= now)) S.lastAfk = now;
  const A = CONFIG.afk, mins = Math.min(A.capMin, (now - S.lastAfk) / 60000);
  const rate = A.ouroBasePorMin + S.stage * A.ouroPorFase + (S.chapter - 1) * A.ouroPorCapitulo;
  return {mins, gold:Math.floor(mins * rate), xp:Math.floor(mins * A.xpPorMin), mat:Math.floor(mins / A.minPorMaterial), gems:Math.floor(mins / ECO.diamantes.afkMinPorDiamante)};
}
const hm = m => `${Math.floor(m / 60)}h${String(Math.floor(m % 60)).padStart(2, '0')}`;
function renderAfk(){
  const a = afkAmount();
  $('afkInfo').textContent = `${hm(a.mins)} · ${fmt(a.gold)} dracmas`;
  $('dotAfk').classList.toggle('on', a.gold > 200);
}
function openAfk(){
  if (!teamReady()) return;
  BT_RETURN = 'lobby';
  openBattle({mode:'afk', chapter:S.chapter, stage:Math.max(1, S.stage), title:`Treino AFK · Capítulo ${S.chapter}`, opt:{noBoss:true}});
}
function renderAfkPanel(){
  if (!BT || BT.mode !== 'afk') return;
  const a = afkAmount();
  $('afkPanel').innerHTML = `<div class="ap-h">Recompensas acumuladas <small>máx. 12h</small></div>
    <div class="ap-bar"><i style="width:${a.mins / 720 * 100}%"></i></div>
    <div class="ap-row"><span>⏳ ${hm(a.mins)}</span><span>🪙 ${fmt(a.gold)}</span><span>💎 ${a.gems}</span><span>✦ ${a.xp} XP</span><span>🪨 ${a.mat}</span></div>
    <div class="ap-row"><span>Ondas vencidas: <b>${BT.wave}</b></span></div>
    <button class="btn gold" onclick="collectAfk()">Coletar</button>`;
}
function collectAfk(){
  const a = afkAmount();
  if (a.gold < 10){ toast('Ainda não há recompensas acumuladas.'); return; }
  S.gold += a.gold; S.inv.minerio += a.mat; S.lastAfk = Date.now(); gainXp(a.xp); ganharDiamantes(a.gems, 'Treino AFK');
  const lv = [];
  const capped = [];
  S.team.forEach(cid => { if (!cid) return; const o = S.owned[cid];
    if (Math.random() < Math.min(CONFIG.afk.chanceNivelMax, a.mins * CONFIG.afk.chanceNivelPorMin)){ if (canLevel(o)){ o.lvl++; lv.push(C(cid).n); } else capped.push(C(cid).n); } });
  let drop = '';
  if (a.mins > 60){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [40,30,18,8,3.5,.5])); S.storage.push(it); drop = `<br>+ ${it.name} <span style="color:${RAR[it.r].hex}">(${RAR[it.r].n})</span>`; }
  addDaily('afk'); save(); som('moeda');
  modal(`<h3>Recompensas AFK</h3><p>A equipe treinou por ${hm(a.mins)}.</p>
    <p>+${fmt(a.gold)} dracmas<br>${a.gems ? `+${a.gems} diamantes<br>` : ''}+${a.xp} XP de conta<br>+${a.mat} minério de bronze${drop}</p>
    ${lv.length ? `<p style="color:var(--gold-2)">Subiram de nível: ${lv.join(', ')}</p>` : ''}
    ${capped.length ? `<p style="color:var(--txt-dim)">No limite de nível (rompa o limite na tela do herói): ${capped.join(', ')}</p>` : ''}
    <div class="note">Os seis integrantes da equipe recebem experiência juntos (evolução coletiva).</div>
    <button class="btn gold" onclick="closeModal()">Ótimo!</button>`);
  renderAll(); renderAfkPanel();
}
