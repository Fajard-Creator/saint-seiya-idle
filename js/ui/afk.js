/* ---------------- AFK ---------------- */
function afkAmount(){
  const now = Date.now();
  /* proteção local: se o relógio voltou (ou o valor salvo é inválido), recomeça a contagem sem dar recompensa.
     Adiantar o relógio ainda não é detectável sem horário do servidor (pendência para lançamento). */
  if (!(S.lastAfk <= now)) S.lastAfk = now;
  const A = CONFIG.afk, mins = Math.min(A.capMin, (now - S.lastAfk) / 60000);
  const cc = S.chapter - 1, cp = A.capituloPleno != null ? A.capituloPleno : Infinity;   /* v1.30 PROVISÓRIO: renda por capítulo desacelera */
  const rate = A.ouroBasePorMin + S.stage * A.ouroPorFase * (cc >= cp && A.capituloDepois != null ? A.capituloDepois : 1) + (Math.min(cc, cp) + Math.max(0, cc - cp) * (A.capituloDepois != null ? A.capituloDepois : 1)) * A.ouroPorCapitulo;
  /* Guardar as frações evita perder o progresso para minério, XP e diamantes a cada coleta curta. */
  const resto = S.afkResto || {};
  const unidades = (k, valor) => valor + (resto[k] > 0 && resto[k] < 1 ? resto[k] : 0);
  const xp = unidades('xp', mins * A.xpPorMin), mat = unidades('mat', mins / A.minPorMaterial), gems = unidades('gems', mins / ECO.diamantes.afkMinPorDiamante);
  return {mins, resto:{xp:xp % 1, mat:mat % 1, gems:gems % 1}, gold:Math.floor(mins * rate), xp:Math.floor(xp), mat:Math.floor(mat), gems:Math.floor(gems)};
}
const hm = m => `${Math.floor(m / 60)}h${String(Math.floor(m % 60)).padStart(2, '0')}`;
function renderAfk(){
  if (document.hidden) return;   /* C3PO A8: tick escondido não escreve no DOM */
  const a = afkAmount(), info = $('afkInfo'), txt = `${hm(a.mins)} · ${fmt(a.gold)} dracmas`;
  if (info.textContent !== txt) info.textContent = txt;
  $('dotAfk').classList.toggle('on', a.mins >= 60);   /* v1.33: só com 1 h de saque */
}
function openAfk(){
  if (!teamReady()) return;
  BT_RETURN = 'lobby';
  openBattle({mode:'afk', chapter:S.chapter, stage:Math.max(1, S.stage), title:`Treino AFK · Capítulo ${S.chapter}`, opt:{noBoss:true}});
}
function renderAfkPanel(){
  if (!BT || BT.mode !== 'afk' || document.hidden) return;   /* C3PO A8 */
  const a = afkAmount(), painel = $('afkPanel');
  /* estrutura 1×; os ticks só atualizam texto/barra comparando antes de escrever */
  if (!painel.dataset.montado){ painel.dataset.montado = '1';
    painel.innerHTML = `<div class="ap-h">Recompensas acumuladas <small data-ap="teto"></small></div>
    <div class="ap-bar"><i data-ap="barra"></i></div>
    <div class="ap-row"><span data-ap="tempo"></span><span data-ap="ouro"></span><span data-ap="gemas"></span><span data-ap="xp"></span><span data-ap="mat"></span></div>
    <div class="ap-row"><span>Ondas vencidas: <b data-ap="ondas"></b></span></div>
    <button class="btn gold" onclick="collectAfk()">Coletar</button>`; }
  const poe = (k, v) => { const e = painel.querySelector(`[data-ap="${k}"]`); if (e && e.textContent !== v) e.textContent = v; };
  poe('teto', a.mins >= CONFIG.afk.capMin ? 'Cheio · colete agora' : 'máx. ' + hm(CONFIG.afk.capMin));
  poe('tempo', `⏳ ${hm(a.mins)}`); poe('ouro', `🪙 ${fmt(a.gold)}`); poe('gemas', `💎 ${a.gems}`);
  poe('xp', `✦ ${a.xp} XP`); poe('mat', `🪨 ${a.mat}`); poe('ondas', String(BT.wave));
  const barra = painel.querySelector('[data-ap="barra"]'), w = Math.round(a.mins / CONFIG.afk.capMin * 1000) / 10 + '%';
  if (barra && barra.style.width !== w) barra.style.width = w;
}
function collectAfk(){
  const a = afkAmount();
  if (a.gold < 10){ toast('Ainda não há recompensas acumuladas.'); return; }
  S.afkResto = a.resto; S.gold += a.gold; S.inv.minerio += a.mat; S.lastAfk = Date.now(); gainXp(a.xp); ganharDiamantes(a.gems, 'Treino AFK');
  const lv = [];
  const capped = [];
  S.team.forEach(cid => { if (!cid) return; const o = S.owned[cid];
    if (Math.random() < Math.min(CONFIG.afk.chanceNivelMax, a.mins * CONFIG.afk.chanceNivelPorMin)){ if (canLevel(o)){ o.lvl++; lv.push(C(cid).n); } else capped.push(C(cid).n); } });
  let drop = '';
  if (a.mins > 60){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, hfPesos())); S.storage.push(it); drop = `<br>+ ${it.name} <span style="color:${RAR[it.r].hex}">(${RAR[it.r].n})</span>`; }
  addDaily('afk'); save(); som('moeda');
  modal(`<h3>Recompensas AFK</h3><p>A equipe treinou por ${hm(a.mins)}.</p>
    <p>+${fmt(a.gold)} dracmas<br>${a.gems ? `+${a.gems} diamantes<br>` : ''}+${a.xp} XP de conta<br>+${a.mat} minério de bronze${drop}</p>
    ${lv.length ? `<p style="color:var(--gold-2)">Subiram de nível: ${lv.join(', ')}</p>` : ''}
    ${capped.length ? `<p style="color:var(--txt-dim)">No limite de nível (rompa o limite na tela do herói): ${capped.join(', ')}</p>` : ''}
    <div class="note">As frações de XP, minério e diamantes ficam guardadas para a próxima coleta.</div>
    <button class="btn gold" onclick="closeModal()">Ótimo!</button>`);
  renderAll(); renderAfkPanel();
}
