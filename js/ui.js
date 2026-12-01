/* =========================================================
   INTERFACE — lobby, missões, telas
   ========================================================= */
function toast(msg){ const d = document.createElement('div'); d.className = 'toast-msg'; d.innerHTML = msg; $('toast').appendChild(d); setTimeout(() => d.remove(), 2700); }
function modal(html){ $('mbox').innerHTML = html; $('modal').classList.add('on'); }
function closeModal(){ $('modal').classList.remove('on'); }
function rbadge(r){ return `<span class="rbadge ${r === 'mitico' ? 'mitico' : ''}" style="--rc:${RAR[r].c}">${RAR[r].n}</span>`; }
function elTag(el){ return `<span class="el">${emblemIcon(el, 12)}${ELEM[el].n}</span>`; }
function gainXp(n){ S.pxp += n; while (S.pxp >= S.plevel * 70){ S.pxp -= S.plevel * 70; S.plevel++; toast(`⬆ Nível de conta ${S.plevel}!`); } }

/* ---------------- LOBBY ---------------- */
function decorateScene(){
  const st = $('statue');
  st.innerHTML = heroSVG({cls:'tanque', el:'luz', hair:'#ddd', skin:'#e8e2d4', r:'comum'});
  const dust = $('dust');
  for (let i = 0; i < 28; i++){
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%'; s.style.top = 20 + Math.random() * 70 + '%';
    s.style.animationDuration = 8 + Math.random() * 10 + 's'; s.style.animationDelay = -Math.random() * 15 + 's';
    s.style.opacity = .3 + Math.random() * .5; s.style.transform = `scale(${.5 + Math.random()})`;
    dust.appendChild(s);
  }
}
function renderHeroes(){
  const box = $('heroes'); box.innerHTML = '';
  S.team.forEach((cid, i) => {
    if (!cid) return;
    const c = C(cid), p = POS[i];
    const el = document.createElement('div');
    el.className = 'hero' + (i < 3 ? ' back' : '');
    el.style.left = p.x + '%'; el.style.top = p.y + '%';
    el.style.zIndex = i < 3 ? 2 : 3;
    el.style.setProperty('--ec', ELEM[c.el].c);
    el.innerHTML = `<div class="plat"></div>${heroSVG(c, tier(cid))}<div class="tag" style="--rc:${c.r === 'mitico' ? '#fff' : RAR[c.r].hex}">${emblemIcon(c.el, 11)}<b>${c.n}</b><span>Nv${S.owned[cid].lvl}</span></div>`;
    el.querySelector('svg').style.animationDelay = (i * -.43) + 's';
    el.onclick = () => focusHero(cid, i, el);
    box.appendChild(el);
  });
  $('scene').classList.toggle('scene-2', S.chapter >= 2);
  $('sceneLabel').textContent = S.chapter >= 2 ? 'Acrópole ao Entardecer' : 'Sala de Treinamento';
}
function renderHud(){
  $('pname').textContent = S.nick;
  $('plvl').textContent = S.plevel;
  const need = S.plevel * 70;
  $('pxp').style.width = Math.min(100, S.pxp / need * 100) + '%';
  $('pxptxt').textContent = `Nível ${S.plevel} · ${S.pxp}/${need} XP`;
  if (!$('avatar').querySelector('svg')) $('avatar').insertAdjacentHTML('afterbegin', heroSVG(C('helion'), {head:true}));
  $('gold').textContent = fmt(S.gold); $('gems').textContent = fmt(S.gems);
  $('dotMail').classList.toggle('on', S.mail.some(m => !m.read));
  const invCount = S.inv.bau_eq + S.inv.bau_rec + S.inv.kit_evento;
  $('invInfo').textContent = `${invCount} baús/kits`;
  $('dotInv').classList.toggle('on', invCount > 0);
  $('dotNotif').classList.toggle('on', S.mail.some(m => !m.read) || afkAmount().gold > 500);
  $('powerTxt').textContent = fmt(S.team.reduce((a,c) => a + (c ? charPower(c) : 0), 0));
  renderAfk(); renderMissions();
}

let focusing = false;
function focusHero(cid, i, el){
  if (focusing) return; focusing = true;
  const p = POS[i], sc = $('scene');
  sc.style.transformOrigin = `${p.x}% ${p.y - 12}%`;
  sc.style.transform = 'scale(2.1)';
  document.querySelectorAll('.hud').forEach(h => h.style.opacity = '0');
  el.classList.add('jump');
  setTimeout(() => openDetail(cid), 800);
}
function resetCamera(){
  const sc = $('scene'); sc.style.transform = '';
  document.querySelectorAll('.hud').forEach(h => h.style.opacity = '');
  document.querySelectorAll('.hero.jump').forEach(h => h.classList.remove('jump'));
  focusing = false;
}

/* ---------------- AFK ---------------- */
function afkAmount(){
  const mins = Math.min(12 * 60, (Date.now() - S.lastAfk) / 60000);
  const rate = 8 + S.stage * .6 + (S.chapter - 1) * 20;
  return {mins, gold:Math.floor(mins * rate), xp:Math.floor(mins * 1.5), mat:Math.floor(mins / 20)};
}
const hm = m => `${Math.floor(m / 60)}h${String(Math.floor(m % 60)).padStart(2, '0')}`;
function renderAfk(){
  const a = afkAmount();
  $('afkInfo').textContent = `${hm(a.mins)} · ${fmt(a.gold)} dracmas`;
  $('dotAfk').classList.toggle('on', a.gold > 200);
}
function openAfk(){
  BT_RETURN = 'lobby';
  openBattle({mode:'afk', chapter:S.chapter, stage:Math.max(1, S.stage), title:`Treino AFK · Capítulo ${S.chapter}`, opt:{noBoss:true}});
}
function renderAfkPanel(){
  if (!BT || BT.mode !== 'afk') return;
  const a = afkAmount();
  $('afkPanel').innerHTML = `<div class="ap-h">Recompensas acumuladas <small>máx. 12h</small></div>
    <div class="ap-bar"><i style="width:${a.mins / 720 * 100}%"></i></div>
    <div class="ap-row"><span>⏳ ${hm(a.mins)}</span><span>🪙 ${fmt(a.gold)}</span><span>✦ ${a.xp} XP</span><span>🪨 ${a.mat}</span></div>
    <div class="ap-row"><span>Ondas vencidas: <b>${BT.wave}</b></span></div>
    <button class="btn gold" onclick="collectAfk()">Coletar</button>`;
}
function collectAfk(){
  const a = afkAmount();
  if (a.gold < 10){ toast('Ainda não há recompensas acumuladas.'); return; }
  S.gold += a.gold; S.inv.minerio += a.mat; S.lastAfk = Date.now(); gainXp(a.xp);
  const lv = [];
  S.team.forEach(cid => { if (cid && Math.random() < Math.min(.9, a.mins / 200)){ S.owned[cid].lvl++; lv.push(C(cid).n); } });
  let drop = '';
  if (a.mins > 60){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [40,30,18,8,3.5,.5])); S.storage.push(it); drop = `<br>+ ${it.name} <span style="color:${RAR[it.r].hex}">(${RAR[it.r].n})</span>`; }
  addDaily('afk'); save();
  modal(`<h3>Recompensas AFK</h3><p>A equipe treinou por ${hm(a.mins)}.</p>
    <p>+${fmt(a.gold)} dracmas<br>+${a.xp} XP de conta<br>+${a.mat} minério de bronze${drop}</p>
    ${lv.length ? `<p style="color:var(--gold-2)">Subiram de nível: ${lv.join(', ')}</p>` : ''}
    <div class="note">Os seis integrantes da equipe recebem experiência juntos (evolução coletiva).</div>
    <button class="btn gold" onclick="closeModal()">Ótimo!</button>`);
  renderAll(); renderAfkPanel();
}

/* ---------------- MISSÕES ---------------- */
let mtab = 'diaria';
const DAILY = () => {
  const fixed = [
    {k:'afk', t:'Coletar recompensas AFK', goal:1, go:() => openAfk(), fixed:1},
    {k:'battle', t:'Participar de 2 batalhas', goal:2, go:() => openScreen('historia'), fixed:1},
    {k:'challenge', t:'Concluir o desafio diário', goal:1, go:() => openScreen('historia'), fixed:1},
  ];
  const pool = [
    {k:'levelup', t:'Evoluir um personagem', goal:1, go:() => openScreen('personagens')},
    {k:'enhance', t:'Aprimorar um equipamento', goal:1, go:() => openDetail(S.team[0])},
  ];
  if (S.chapter >= 2) pool.push({k:'percurso', t:'Participar do Percurso', goal:1, go:() => openScreen('percurso')});
  const seed = [...S.daily.date].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const vars = pool.length > 2 ? [pool[seed % 3], pool[(seed + 1) % 3]] : pool;
  return [...fixed, ...vars];
};
const MILESTONES = [{n:2, rw:{gold:3000}}, {n:3, rw:{gems:50}}, {n:5, rw:{bau:1, gems:100}}];
function mainMissions(){
  const list = [];
  list.push({id:'ch' + S.chapter, t:`Capítulo ${S.chapter} · Fase ${S.stage + 1}`, sub:S.chapter === 1 ? 'Avance na campanha' : 'Os ventos da Acrópole', p:S.stage, goal:30, go:() => openScreen('historia'), rw:{gems:200}});
  list.push({id:'lvl20', t:'Elevar um herói ao Nv 20', sub:'Desbloqueia nova aparência', p:Math.max(...Object.values(S.owned).map(o => o.lvl)), goal:20, go:() => openScreen('personagens'), rw:{gold:5000}});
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
function giveRw(rw){ if (rw.gold) S.gold += rw.gold; if (rw.gems) S.gems += rw.gems; if (rw.bau) S.inv.bau_rec += rw.bau; }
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
    b.innerHTML = `<div class="t">${o.t}<small>${o.sub}</small><div class="mprog"><i style="width:${Math.min(1, o.p / o.goal) * 100}%"></i></div></div><span class="prog">${Math.min(o.p, o.goal)}/${o.goal}</span>`;
    const btn = document.createElement('button');
    if (claimed){ btn.className = 'go'; btn.textContent = '✓'; btn.disabled = true; }
    else if (done){ btn.className = 'go claim'; btn.textContent = 'Coletar'; btn.onclick = e => { e.stopPropagation(); onClaim(); }; }
    else { btn.className = 'go'; btn.textContent = 'Ir'; btn.onclick = e => { e.stopPropagation(); o.go(); }; }
    b.appendChild(btn);
    b.onclick = () => { if (!done) o.go(); };
    L.appendChild(b);
  };
  if (mtab === 'diaria'){
    daily.forEach(d => { const p = S.daily.p[d.k] || 0; mk({...d, p, sub:(d.fixed ? 'Fixa' : 'Variável') + ' · 30 💎'}, p >= d.goal, S.daily.claimed[d.k], () => { S.daily.claimed[d.k] = 1; S.gems += 30; gainXp(40); toast('+30 diamantes'); save(); renderAll(); }); });
  } else if (mtab === 'principal'){
    mains.forEach(m => mk({...m, sub:m.sub + ' · ' + rwTxt(m.rw)}, m.p >= m.goal, S.mainClaimed[m.id], () => { S.mainClaimed[m.id] = 1; giveRw(m.rw); toast('Recompensa: ' + rwTxt(m.rw)); save(); renderAll(); }));
  } else {
    sides.forEach(m => mk({...m, sub:m.sub + ' · ' + rwTxt(m.rw)}, m.p >= m.goal, S.side.claimed[m.id], () => { S.side.claimed[m.id] = 1; giveRw(m.rw); toast('Recompensa: ' + rwTxt(m.rw)); save(); renderAll(); }));
  }
  const M = $('milestones');
  if (mtab !== 'diaria'){ M.style.display = 'none'; return; }
  M.style.display = '';
  const total = daily.length;
  M.innerHTML = `<div class="ms-h">Coletadas hoje: <b>${claimedCount}/${total}</b></div>
    <div class="mbar"><i style="width:${claimedCount / total * 100}%"></i>${MILESTONES.map(m => {
      const ready = claimedCount >= m.n && !S.daily.mclaimed[m.n], got = S.daily.mclaimed[m.n];
      return `<button class="chest ${ready ? 'ready' : ''} ${got ? 'got' : ''}" style="left:${m.n / total * 100}%" title="${rwTxt(m.rw)}" onclick="claimMile(${m.n})">
        <svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="11" rx="2" fill="${m.n === 5 ? '#b51f2a' : '#a8702f'}" stroke="#2a1608"/><path d="M3 9a9 5 0 0 1 18 0" fill="${m.n === 5 ? '#e0505a' : '#d69a52'}" stroke="#2a1608"/><rect x="10" y="11" width="4" height="4" fill="#f7dd8a"/></svg><em>${m.n}</em></button>`; }).join('')}</div>`;
}
function claimMile(n){
  const claimedCount = Object.keys(S.daily.claimed).length, m = MILESTONES.find(x => x.n === n);
  if (S.daily.mclaimed[n]){ toast('Já coletado.'); return; }
  if (claimedCount < n){ toast(`Colete ${n} missões diárias para abrir. Recompensa: ${rwTxt(m.rw)}`); return; }
  S.daily.mclaimed[n] = 1; giveRw(m.rw); toast((n === 5 ? '🏆 Baú especial! ' : '') + rwTxt(m.rw)); save(); renderAll();
}

/* ---------------- NAVEGAÇÃO ---------------- */
function openScreen(n){
  closeModal();
  if (n !== 'batalha' && BT){ BT.cancel = true; BT = null; }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const f = window['render_' + n]; if (f) f();
  $('s-' + n).classList.add('on');
}
function closeScreens(){ if (BT){ BT.cancel = true; BT = null; } document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); resetCamera(); renderAll(); }
let detailReturn = null;
function closeDetail(){
  $('s-detalhe').classList.remove('on');
  if (detailReturn){ const r = detailReturn; detailReturn = null; openScreen(r); } else closeScreens();
}

/* ---------------- PERSONAGENS / COLEÇÃO ---------------- */
let pTab = 'meus';
function render_personagens(){
  const B = $('b-personagens');
  const owned = Object.keys(S.owned).sort((a,b) => charPower(b) - charPower(a));
  const tabs = `<div class="tabs"><button class="${pTab === 'meus' ? 'on' : ''}" onclick="pTab='meus';render_personagens()">Meus personagens (${owned.length})</button><button class="${pTab === 'colecao' ? 'on' : ''}" onclick="pTab='colecao';render_personagens()">Coleção (${owned.length}/${ROSTER.length})</button></div>`;
  let html = '';
  if (pTab === 'meus'){
    html = `<div class="grid">${owned.map(id => { const c = C(id), o = S.owned[id]; return `<button class="card ${c.r === 'mitico' ? 'mitico' : ''}" style="--rc:${RAR[c.r].hex};--ec:${ELEM[c.el].c}" onclick="detailReturn='personagens';openDetail('${id}')">
      <div class="portrait">${heroSVG(c, tier(id))}</div><div class="nm">${c.n}</div>
      <div class="meta">${rbadge(c.r)} ${elTag(c.el)}</div><div class="meta">${CLASSES[c.cls]} · Nv ${o.lvl}</div><div class="pw">⚔ ${fmt(charPower(id))}</div>
      ${S.team.includes(id) ? '<div class="inteam">Equipe</div>' : ''}</button>`; }).join('')}</div>`;
  } else {
    html = `<div class="note">Catálogo de todos os personagens do jogo. Não obtidos aparecem em preto e branco com cadeado.</div>
      <div class="grid">${ROSTER.map(c => { const has = !!S.owned[c.id]; const fr = S.inv.frag[c.id] || 0; return `<div class="card ${has ? '' : 'locked'} ${c.r === 'mitico' ? 'mitico' : ''}" style="--rc:${has ? RAR[c.r].hex : '#444'};--ec:${ELEM[c.el].c}">
      <div class="portrait">${heroSVG(c, 0)}</div><div class="nm">${c.n}</div><div class="meta">${rbadge(c.r)} ${elTag(c.el)}</div>
      <div class="meta">${CLASSES[c.cls]}${c.special ? ' · <b style="color:var(--gold-2)">Categoria Lendária</b>' : ''}</div>
      ${!has && fr ? `<div class="meta">Fragmentos: ${fr}/30</div>` : ''}</div>`; }).join('')}</div>`;
  }
  B.innerHTML = tabs + html;
}

/* ---------------- DETALHES + EQUIPAMENTOS ---------------- */
let detCid = null, selItem = null, selSlot = null, eqFilter = 'todos';
function openDetail(cid){
  if (!S.owned[cid]) return;
  detCid = cid; selItem = null; selSlot = null; eqFilter = 'todos';
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  render_detalhe(); $('s-detalhe').classList.add('on');
}
function bestFor(slot, cid){
  return S.storage.filter(i => i.slot === slot && (!equippedBy(i.id) || equippedBy(i.id) === cid)).sort((a,b) => itemPower(b) - itemPower(a))[0];
}
const enhCost = it => Math.round(300 * (it.lvl + 1) * RAR[it.r].m);
function render_detalhe(){
  const cid = detCid, c = C(cid), o = S.owned[cid], st = heroStats(cid);
  $('detTitle').textContent = c.n;
  const cost = o.lvl * 120, cap = o.lvl >= 20 && o.lvl % 10 === 0 && (o.capOpen || 0) < o.lvl;
  const avail = S.storage.filter(i => !equippedBy(i.id) && (eqFilter === 'todos' || i.slot === eqFilter)).sort((a,b) => EQ_RAR.indexOf(b.r) - EQ_RAR.indexOf(a.r) || itemPower(b) - itemPower(a));
  const sel = selItem ? itemById(selItem) : (selSlot && o.eq[selSlot] ? itemById(o.eq[selSlot]) : null);
  const cur = sel ? (o.eq[sel.slot] ? itemById(o.eq[sel.slot]) : null) : null;
  const isEquipped = sel && o.eq[sel.slot] === sel.id;
  const nextT = o.lvl < 20 ? 'Nv 20: capa e crina na cor da raridade' : o.lvl < 30 ? 'Nv 30: aura elemental' : 'Aparência máxima do protótipo';
  $('b-detalhe').innerHTML = `<div class="detail" style="--ec:${ELEM[c.el].c}">
   <div class="d-col d-hero">
     <div class="big"><div class="d-glow"></div>${heroSVG(c, tier(cid))}</div><div class="pedestal"></div>
     <div style="margin-top:8px">${rbadge(c.r)} ${elTag(c.el)} · ${CLASSES[c.cls]}</div>
     <div class="stats">
       <div>Nível<b>${o.lvl}</b></div><div>Poder<b>${fmt(charPower(cid))}</b></div>
       <div>Vida<b>${fmt(st.hp)}</b></div><div>Ataque<b>${fmt(st.atk)}</b></div>
       <div>Defesa<b>${fmt(st.def)}</b></div><div>Velocidade<b>${st.spd}</b></div>
       <div>Crítico<b>${Math.round(st.crit * 100)}%</b></div><div>Especial<b style="font-size:11px">${SKILLS[c.cls]}</b></div>
     </div>
     <div class="note" style="text-align:left;width:100%">Evolução visual — ${nextT}. O modelo no lobby atualiza automaticamente, mantendo a posição fixa.</div>
     ${cap ? `<button class="btn red" onclick="breakCap()">Romper limite Nv ${o.lvl} (10 minério)</button>` :
     `<button class="btn gold" ${S.gold < cost ? 'disabled' : ''} onclick="levelUp()">Evoluir · ${fmt(cost)} dracmas</button>`}
   </div>
   <div class="d-col">
     <div class="row" style="justify-content:space-between;margin-bottom:10px"><b class="serif">Equipamentos</b>
       <div class="row"><button class="btn" onclick="autoEquip()">⚡ Melhor equipamento</button><button class="btn" onclick="unequipAll()">Remover tudo</button></div></div>
     <div class="slots">${SLOTS.map(sl => { const it = o.eq[sl.id] ? itemById(o.eq[sl.id]) : null;
       return it ? `<button class="slot filled ${it.r === 'primervo' ? 'primervo' : ''} ${selSlot === sl.id ? 'sel' : ''}" style="--rc:${RAR[it.r].hex}" onclick="selectSlot('${sl.id}')">${itemSVG(sl.id, it.r)}<span class="lv">+${it.lvl}</span><span>${it.name}</span></button>`
       : `<button class="slot ${selSlot === sl.id ? 'sel' : ''}" onclick="selectSlot('${sl.id}')"><span style="font-size:24px;opacity:.4">+</span>${sl.n}<br><small>vazio</small></button>`; }).join('')}</div>
     <div class="sel-info">${sel ? `<h4 style="color:${RAR[sel.r].hex}">${sel.name} +${sel.lvl}</h4>
        <div>${rbadge(sel.r)} · ${SLOTS.find(s => s.id === sel.slot).n} · Poder <b>${itemPower(sel)}</b>
        ${!isEquipped && cur ? ` <span style="color:${itemPower(sel) >= itemPower(cur) ? 'var(--ok)' : 'var(--alert)'}">(${itemPower(sel) >= itemPower(cur) ? '+' : ''}${itemPower(sel) - itemPower(cur)} vs. equipado)</span>` : ''}</div>
        ${sel.r === 'primervo' ? '<div style="color:#f87171;font-size:12px;margin-top:4px">Relíquia Primérva — forjada antes dos deuses.</div>' : ''}
        <div class="row" style="margin-top:8px">
          ${isEquipped ? `<button class="btn" onclick="unequip('${sel.slot}')">Remover</button>` : `<button class="btn gold" onclick="equip('${sel.id}')">Equipar</button>`}
          <button class="btn" ${S.gold < enhCost(sel) ? 'disabled' : ''} onclick="enhance('${sel.id}')">Aprimorar · ${fmt(enhCost(sel))}</button>
        </div>`
       : selSlot ? `<h4>${SLOTS.find(s => s.id === selSlot).n}</h4><div style="color:var(--txt-dim)">Escolha uma peça disponível ao lado para equipar.</div>`
       : `<div style="color:var(--txt-dim)">Toque em um espaço ou em uma peça para ver detalhes. Use “Melhor equipamento” para equipar automaticamente.</div>`}</div>
     <div class="legend">${EQ_RAR.map(r => `<span style="background:${RAR[r].hex}">${RAR[r].n}</span>`).join('')}</div>
     <div class="note">Raridade do equipamento é independente da do personagem. Equipamentos não funcionam como coringa elemental. Atributos, slots e custos são provisórios.</div>
   </div>
   <div class="d-col">
     <div class="row" style="justify-content:space-between"><b class="serif">Armazenamento</b><small style="color:var(--txt-dim)">${avail.length} peças livres</small></div>
     <div class="tabs" style="margin:8px 0">${['todos', ...SLOTS.map(s => s.id)].map(f => `<button class="${eqFilter === f ? 'on' : ''}" style="padding:4px 8px;font-size:11px" onclick="eqFilter='${f}';render_detalhe()">${f === 'todos' ? 'Todos' : SLOTS.find(s => s.id === f).n}</button>`).join('')}</div>
     <div class="items">${avail.map(it => { const cur = o.eq[it.slot] ? itemById(o.eq[it.slot]) : null; const up = !cur || itemPower(it) > itemPower(cur);
       return `<button class="item ${it.r === 'primervo' ? 'primervo' : ''}" style="--rc:${RAR[it.r].hex};${selItem === it.id ? 'outline:2px solid var(--gold-2)' : ''}" onclick="selectItem('${it.id}')">${up ? '<span class="up">▲</span>' : ''}${itemSVG(it.slot, it.r)}<span>${it.name}</span><span class="pw">${itemPower(it)}</span></button>`; }).join('') || '<div style="color:var(--txt-dim)">Nada disponível. Obtenha peças no farm, baús ou AFK.</div>'}</div>
   </div></div>`;
}
function selectSlot(s){ selSlot = s; selItem = null; eqFilter = s; render_detalhe(); }
function selectItem(id){ selItem = id; selSlot = itemById(id).slot; render_detalhe(); }
function equip(id){ const it = itemById(id); S.owned[detCid].eq[it.slot] = id; selItem = null; save(); render_detalhe(); toast(`${it.name} equipado`); }
function unequip(slot){ delete S.owned[detCid].eq[slot]; selItem = null; save(); render_detalhe(); }
function unequipAll(){ S.owned[detCid].eq = {}; save(); render_detalhe(); }
function autoEquip(){ let n = 0; SLOTS.forEach(sl => { const b = bestFor(sl.id, detCid); if (b && S.owned[detCid].eq[sl.id] !== b.id){ S.owned[detCid].eq[sl.id] = b.id; n++; } }); save(); render_detalhe(); toast(n ? `${n} peça(s) trocada(s) pelo melhor equipamento` : 'Já está com o melhor equipamento disponível'); }
function enhance(id){ const it = itemById(id), c = enhCost(it); if (S.gold < c) return; S.gold -= c; it.lvl++; addDaily('enhance'); save(); renderHud(); render_detalhe(); toast(`${it.name} +${it.lvl}`); }
function levelUp(){
  const o = S.owned[detCid], cost = o.lvl * 120; if (S.gold < cost) return;
  if (o.lvl >= 20 && o.lvl % 10 === 0 && (o.capOpen || 0) < o.lvl) return;
  const before = tier(detCid); S.gold -= cost; o.lvl++; addDaily('levelup'); gainXp(10); save(); renderHud(); render_detalhe();
  if (tier(detCid) > before) toast('✨ Nova aparência desbloqueada!');
}
function breakCap(){ const o = S.owned[detCid]; if (S.inv.minerio < 10){ toast('Minério insuficiente — farme em fases da História.'); return; } S.inv.minerio -= 10; o.capOpen = o.lvl; save(); render_detalhe(); toast(`Limite rompido! Agora até Nv ${o.lvl + 10}`); }

/* ---------------- EQUIPE ---------------- */
let pickSlot = null;
function render_equipe(){
  const B = $('b-equipe');
  const labels = ['Trás-E','Meio','Trás-D','Frente-E','Frente','Frente-D'];
  const slot = i => { const cid = S.team[i]; return `<button class="fslot ${pickSlot === i ? 'pick' : ''}" ${cid ? `style="--ec:${ELEM[C(cid).el].c}"` : ''} onclick="pickSlot=${pickSlot === i ? 'null' : i};render_equipe()">${cid ? heroSVG(C(cid), tier(cid)) + `<b class="serif">${C(cid).n}</b>` : '<span style="opacity:.5">Vazio</span>'}<small>${labels[i]}</small></button>`; };
  B.innerHTML = `<div class="note">Formação provisória com seis posições fixas (as mesmas do lobby e da batalha). Toque em uma posição e depois em um personagem para trocar.</div>
   <div class="bonus">${bonusText(teamBonus(S.team)) || '<span class="bon">Sem bônus elemental — junte 2+ do mesmo elemento</span>'}</div>
   <div class="formation">
     <div class="fcol"><h4>TRÁS</h4>${slot(0)}${slot(2)}</div>
     <div class="fcol"><h4>MEIO</h4>${slot(1)}<div class="tpow">Poder total<br><b>${fmt(S.team.reduce((a,c) => a + (c ? charPower(c) : 0), 0))}</b></div></div>
     <div class="fcol"><h4>FRENTE</h4>${slot(3)}${slot(4)}${slot(5)}</div>
   </div>
   ${pickSlot !== null ? `<h3 class="serif" style="margin-top:16px">Escolha para ${labels[pickSlot]}</h3><div class="grid">${Object.keys(S.owned).map(id => { const c = C(id); return `<button class="card" style="--rc:${RAR[c.r].hex};--ec:${ELEM[c.el].c};${S.team.includes(id) ? 'opacity:.55' : ''}" onclick="setTeam('${id}')"><div class="portrait" style="height:90px">${heroSVG(c, tier(id))}</div><div class="nm">${c.n}</div><div class="meta">${elTag(c.el)} · ${CLASSES[c.cls]}</div></button>`; }).join('')}</div>` : ''}`;
}
function setTeam(id){ const j = S.team.indexOf(id); if (j >= 0) S.team[j] = S.team[pickSlot]; S.team[pickSlot] = id; pickSlot = null; save(); render_equipe(); }

/* ---------------- HISTÓRIA ---------------- */
function render_historia(){
  const B = $('b-historia');
  const next = S.stage + 1, isBoss = next % 10 === 0;
  const preview = enemyWave(S.chapter, next);
  B.innerHTML = `<div class="hist-head">
     <div><small class="kicker">Capítulo ${S.chapter}</small><h3 class="serif">${S.chapter === 1 ? 'O Juramento do Hoplita' : 'Os Ventos da Acrópole'}</h3></div>
     <div class="row"><button class="btn" onclick="dailyChallenge()">☀ Desafio diário ${S.daily.p.challenge ? '✓' : ''}</button><button class="btn" onclick="elemChallenge()">✦ Desafio elemental</button>
     ${S.chapter >= 2 ? `<button class="btn" onclick="openScreen('percurso')">Percurso</button>` : `<button class="btn" disabled title="Liberado após o Capítulo 1">Percurso 🔒</button>`}</div></div>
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
  BT_RETURN = 'historia';
  const opt = kind === 'daily' ? {level:6 + S.stage * .75 + (S.chapter - 1) * 18, mult:1.1, noBoss:true, seed:777}
            : kind === 'elem' ? {elem:pick(Object.keys(ELEM).filter(e => Object.values(ENEMIES).some(x => x.el === e && !x.boss))), noBoss:true, seed:S.side.elemental * 31 + 5} : {};
  const title = kind === 'daily' ? 'Desafio Diário' : kind === 'elem' ? 'Desafio Elemental' : `Capítulo ${S.chapter} · Fase ${n}`;
  openBattle({mode:'story', chapter:S.chapter, stage:n, title, opt, onEnd:res => setTimeout(() => storyResult(n, res, kind), 700)});
}
function dailyChallenge(){ if (S.daily.p.challenge){ toast('Desafio diário já concluído hoje.'); return; } startStoryBattle(Math.max(1, S.stage), 'daily'); }
function elemChallenge(){ startStoryBattle(Math.max(1, S.stage), 'elem'); }
function storyResult(n, res, kind){
  if (!BT) return;
  addDaily('battle');
  let rw = [], extra = '';
  if (res.win){
    const gold = kind === 'story' ? 400 + n * 40 : 1500; S.gold += gold; gainXp(30); rw.push(`🪙 ${fmt(gold)} dracmas`, '✦ 30 XP');
    if (kind === 'story'){
      const key = S.chapter + '-' + n; S.stars[key] = Math.max(S.stars[key] || 0, res.stars);
      const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [35,30,20,10,4.6,.4])); S.storage.push(it);
      if (['epico','lendario','primervo'].includes(it.r)) S.side.epicGot = 1;
      rw.push(`<span style="color:${RAR[it.r].hex}">${itemSVG(it.slot, it.r)} ${it.name}</span>`);
      if (n === S.stage + 1){ S.stage++; if (S.stage >= 30){ S.chapter++; S.stage = 0; extra = `<div class="note" style="color:var(--gold-2)">Capítulo concluído! O cenário do lobby evoluiu e o <b>Percurso</b> foi liberado.</div>`; } }
    }
    if (kind === 'daily'){ addDaily('challenge'); S.inv.essencia += 3; rw.push('✨ 3 essências'); }
    if (kind === 'elem'){ S.side.elemental++; S.inv.essencia += 1; rw.push('✨ 1 essência'); }
  }
  save(); renderHud();
  const condTxt = ['Vencer com ≥30% de vida', 'Vencer com mais de 60% de vida', 'Nenhum herói derrotado'];
  const nextBtn = res.win && kind === 'story' && S.stage + 1 <= 30 ? `<button class="btn gold" onclick="startStoryBattle(${S.stage + 1})">Próxima fase ›</button>` : '';
  const R = $('bResult');
  R.innerHTML = `<div class="res-box ${res.win ? 'win' : 'lose'}">
    <h2>${res.win ? 'Vitória' : 'Derrota'}</h2>
    ${kind === 'story' ? `<div class="stars">${[0,1,2].map(i => `<span class="${res.conds[i] ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</span>`).join('')}</div>
    <ul class="conds">${condTxt.map((t,i) => `<li class="${res.conds[i] ? 'ok' : ''}">${res.conds[i] ? '✔' : '✖'} ${t}</li>`).join('')}</ul>` : ''}
    ${res.win ? `<div class="rw">${rw.map(r => `<span>${r}</span>`).join('')}</div>` : `<p>A equipe recuou. Evolua heróis, melhore equipamentos ou ajuste a formação.</p>`}
    <div class="bstats"><span>Dano causado <b>${fmt(res.stats.dealt)}</b></span><span>Dano recebido <b>${fmt(res.stats.taken)}</b></span><span>Especiais <b>${res.stats.specials}</b></span><span>Vida restante <b>${Math.round(res.hp * 100)}%</b></span></div>
    ${extra}
    <div class="row" style="justify-content:center;margin-top:12px">
      ${res.win ? '' : `<button class="btn" onclick="closeBattle();openScreen('equipe')">Ajustar equipe</button>`}
      <button class="btn" onclick="startStoryBattle(${n},'${kind}')">↻ Repetir</button>${nextBtn}
      <button class="btn" onclick="closeBattle();${extra ? 'closeScreens()' : "openScreen('historia')"}">Voltar</button>
    </div></div>`;
  R.classList.add('on');
}

/* ---------------- PERCURSO ---------------- */
function render_percurso(){
  $('b-percurso').innerHTML = S.chapter < 2 ? `<div class="note">Liberado após concluir o Capítulo 1 da História.</div>` :
  `<div class="note">Um herói avança por um caminho enfrentando inimigos. O ativo recebe a XP principal; os demais recebem uma porcentagem (a definir).</div>
   <p>Níveis de percurso liberados: ${Array.from({length:S.chapter - 1}, (_, i) => `<b>${i + 1}</b>`).join(', ')}</p>
   <button class="btn gold" onclick="addDaily('percurso');save();toast('Expedição iniciada (protótipo)');renderHud()">Iniciar expedição</button>`;
}

/* ---------------- INVENTÁRIO ---------------- */
let invTab = 'baus';
function render_inventario(){
  const I = S.inv, B = $('b-inventario');
  const tabs = [['baus','Baús'],['frag','Fragmentos'],['kits','Kits de eventos'],['cons','Consumíveis'],['mat','Materiais de evolução']];
  const box = (ic, n, q, act = '') => `<div class="inv"><span class="qty">×${q}</span><div class="ic">${ic}</div>${n}${act}</div>`;
  const chest = c => `<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="11" rx="2" fill="${c}" stroke="#2a1608"/><path d="M3 9a9 5 0 0 1 18 0" fill="${c}" stroke="#2a1608"/><path d="M3 12h18" stroke="#f7dd8a" stroke-width=".8"/><rect x="10" y="11" width="4" height="4" fill="#f7dd8a"/></svg>`;
  let c = '';
  if (invTab === 'baus') c = box(chest('#a8702f'), 'Baú de equipamentos', I.bau_eq, I.bau_eq ? `<br><button class="btn gold" onclick="openChest('bau_eq')">Abrir</button>` : '') + box(chest('#7a1f2b'), 'Baú de recompensas', I.bau_rec, I.bau_rec ? `<br><button class="btn gold" onclick="openChest('bau_rec')">Abrir</button>` : '');
  if (invTab === 'frag'){ const f = Object.entries(I.frag); c = f.length ? f.map(([id, q]) => box(`<div style="height:44px;width:44px">${heroSVG(C(id), {head:true})}</div>`, 'Fragmento: ' + C(id).n, q)).join('') : '<div class="note">Nenhum fragmento. Duplicatas do Oráculo viram fragmentos.</div>'; }
  if (invTab === 'kits') c = box('🎁', 'Kit do Festival Panatenaico', I.kit_evento, I.kit_evento ? `<br><button class="btn gold" onclick="openChest('kit_evento')">Abrir</button>` : '');
  if (invTab === 'cons') c = box('🧪', 'Poção de vida', I.pocao) + box('⚗️', 'Elixir de energia', I.elixir) + box('📜', 'Pergaminho de XP', I.pergaminho);
  if (invTab === 'mat') c = box('🪨', 'Minério de bronze', I.minerio) + box('✨', 'Essência elemental', I.essencia);
  B.innerHTML = `<div class="tabs">${tabs.map(([k, n]) => `<button class="${invTab === k ? 'on' : ''}" onclick="invTab='${k}';render_inventario()">${n}</button>`).join('')}</div>
   <div class="invgrid">${c}</div>
   <div class="note">Peças de equipamento obtidas e ainda não equipadas ficam no <b>armazenamento de equipamentos</b>, acessível pela tela de cada personagem.</div>
   <button class="btn" onclick="detailReturn='inventario';openDetail(S.team[0])">Ir ao armazenamento (${S.storage.filter(i => !equippedBy(i.id)).length} peças)</button>`;
}
function openChest(k){
  if (!S.inv[k]) return; S.inv[k]--;
  let got = [];
  if (k === 'bau_eq'){ for (let i = 0; i < 3; i++){ const it = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [25,30,25,13,6,1])); S.storage.push(it); got.push(`<b style="color:${RAR[it.r].hex}">${it.name}</b> (${RAR[it.r].n})`); if (['epico','lendario','primervo'].includes(it.r)) S.side.epicGot = 1; } }
  else if (k === 'bau_rec'){ S.gold += 5000; S.gems += 50; S.inv.minerio += 15; got = ['5.000 dracmas', '50 diamantes', '15 minério de bronze']; }
  else { S.gems += 150; S.inv.pergaminho += 2; const it = newItem('amuleto', 'epico'); S.storage.push(it); S.side.epicGot = 1; got = ['150 diamantes', '2 pergaminhos de XP', `<b style="color:${RAR.epico.hex}">${it.name}</b>`]; }
  save(); modal(`<h3>Conteúdo</h3><p>${got.join('<br>')}</p><button class="btn gold" onclick="closeModal();render_inventario()">Ok</button>`); renderHud();
}

/* ---------------- ORÁCULO (GACHA) ---------------- */
const GACHA_W = [0, 38, 34, 19, 8, 1];
function render_gacha(){
  $('b-gacha').innerHTML = `<div class="gacha-stage">
   <div class="altar" id="altar"><div class="ray"></div><div class="orb"></div><div class="tripod"></div></div>
   <div class="row"><button class="btn gold" onclick="summon(1)" ${S.gems < 300 ? 'disabled' : ''}>Invocar ×1 · 300 💎</button><button class="btn gold" onclick="summon(10)" ${S.gems < 2700 ? 'disabled' : ''}>Invocar ×10 · 2.700 💎</button></div>
   <div class="rates">Taxas ilustrativas: Incomum 38% · Raro 34% · Épico 19% · Lendário 8% · Mítico 1%<br>Duplicatas viram fragmentos. Probabilidades e garantias finais em aberto.</div>
   <div class="results" id="gres"></div></div>`;
}
function summon(n){
  const cost = n === 1 ? 300 : 2700; if (S.gems < cost) return; S.gems -= cost;
  const res = [];
  for (let i = 0; i < n; i++){ const r = pickRarity(CHAR_RAR, GACHA_W); const c = pick(ROSTER.filter(x => x.r === r)); const isNew = !S.owned[c.id];
    if (isNew) S.owned[c.id] = {lvl:1, stars:1, eq:{}}; else S.inv.frag[c.id] = (S.inv.frag[c.id] || 0) + 10; res.push({c, isNew}); }
  save(); renderHud();
  const a = $('altar'); a.classList.remove('spin'); void a.offsetWidth; a.classList.add('spin');
  $('gres').innerHTML = '';
  setTimeout(() => { a.classList.remove('spin');
    $('gres').innerHTML = res.map((x, i) => `<div class="card ${x.c.r === 'mitico' ? 'mitico' : ''}" style="--rc:${RAR[x.c.r].hex};--ec:${ELEM[x.c.el].c};animation-delay:${i * .08}s;${['lendario','mitico'].includes(x.c.r) ? 'box-shadow:0 0 24px ' + RAR[x.c.r].hex : ''}">
      <div class="portrait">${heroSVG(x.c)}</div><div class="nm">${x.c.n}</div><div class="meta">${rbadge(x.c.r)}</div><div class="meta">${x.isNew ? '<b style="color:var(--ok)">NOVO!</b>' : '+10 fragmentos'}</div></div>`).join('');
    document.querySelectorAll('#b-gacha .btn').forEach(b => { b.disabled = S.gems < (b.textContent.includes('×10') ? 2700 : 300); });
  }, 900);
}

/* ---------------- MERCADO / EVENTOS / CORREIO / CONFIG ---------------- */
const SHOP = [['Baú de equipamentos','bau_eq',4000,'gold'],['Poção de vida ×5','pocao',1200,'gold'],['Minério de bronze ×20','minerio',2500,'gold'],['Essência elemental ×5','essencia',150,'gems'],['Pergaminho de XP ×3','pergaminho',90,'gems'],['Kit do Festival','kit_evento',300,'gems']];
function render_mercado(){
  $('b-mercado').innerHTML = `<div class="note">Valores ilustrativos. Monetização (VIP, passe, pacotes) ainda em estudo.</div><div class="shop">${SHOP.map(([n,k,p,cur], i) => `<div class="inv"><div class="ic">${cur === 'gold' ? '🏺' : '💎'}</div><b>${n}</b><br><button class="btn ${cur === 'gold' ? 'gold' : ''}" onclick="buy(${i})">${fmt(p)} ${cur === 'gold' ? 'dracmas' : '💎'}</button></div>`).join('')}</div>`;
}
function buy(i){ const [n,k,p,cur] = SHOP[i]; if (S[cur] < p){ toast('Recursos insuficientes'); return; } S[cur] -= p; const q = {pocao:5, minerio:20, essencia:5, pergaminho:3}[k] || 1; S.inv[k] += q; save(); renderHud(); toast('Comprado: ' + n); }
function render_eventos(){ $('b-eventos').innerHTML = `
  <div class="evt"><h4>Festival Panatenaico</h4><p>Vença batalhas para acumular ramos de oliveira e troque por kits exclusivos. (protótipo)</p></div>
  <div class="evt" style="background:linear-gradient(120deg,#13294b,#3b145a)"><div class="evt-art">${heroSVG(C('aurelios'))}</div><h4>Invocação em Destaque: Aurélios</h4><p>Personagem Mítico da categoria Lendária com chance aumentada no Oráculo.</p><br><button class="btn gold" onclick="openScreen('gacha')">Ir ao Oráculo</button></div>
  <div class="evt" style="background:linear-gradient(120deg,#5a1010,#1a0606)"><h4>Forja do Tártaro</h4><p>Masmorra temporária com chance de equipamentos <b style="color:#f87171">Primérvos</b>.</p></div>`; }
function render_correio(){ $('b-correio').innerHTML = S.mail.map(m => `<div class="mail"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${m.read ? '#777' : '#e6b84f'}" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
  <div><b>${m.t}</b><small>${m.from} — ${m.body}</small>${m.gems ? `<small>🎁 ${m.gems} diamantes</small>` : ''}${m.gold ? `<small>🎁 ${fmt(m.gold)} dracmas</small>` : ''}</div>
  ${m.read ? '<span style="color:var(--txt-dim);font-size:12px">Coletado</span>' : `<button class="btn gold" onclick="readMail(${m.id})">Coletar</button>`}</div>`).join(''); }
function readMail(id){ const m = S.mail.find(x => x.id === id); m.read = true; if (m.gems) S.gems += m.gems; if (m.gold) S.gold += m.gold; save(); renderHud(); render_correio(); }
function render_config(){ $('b-config').innerHTML = `
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Nick</b><br><input id="nickIn" value="${S.nick}" maxlength="16" class="inp"> <button class="btn" onclick="S.nick=$('nickIn').value.trim()||'Arconte';save();renderHud();toast('Nick salvo')">Salvar</button></div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Pré-visualizar evolução do cenário</b><br><small style="color:var(--txt-dim)">O cenário evolui com a História (independente dos personagens). Posições dos seis permanecem fixas.</small><br>
    <button class="btn" onclick="S.chapter=1;save();closeScreens()">Sala de Treinamento (Cap. 1)</button> <button class="btn" onclick="S.chapter=Math.max(2,S.chapter);save();closeScreens()">Acrópole (Cap. 2+)</button></div>
  <div class="inv" style="text-align:left"><b>Dados do protótipo</b><br><small style="color:var(--txt-dim)">Salvo apenas neste navegador.</small><br><button class="btn red" onclick="askReset()">Reiniciar progresso</button></div>`; }
function askReset(){ modal(`<h3>Reiniciar progresso?</h3><p>Todo o progresso salvo neste navegador será apagado.</p><div class="row"><button class="btn red" onclick="doReset()">Reiniciar</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`); }
function doReset(){ try { localStorage.removeItem(SAVE_KEY); } catch(e){} S = defaultState(); save(); closeModal(); closeScreens(); }
function openProfile(){ modal(`<h3>${S.nick}</h3><p>Nível de conta ${S.plevel}<br>Personagens: ${Object.keys(S.owned).length}/${ROSTER.length}<br>Capítulo atual: ${S.chapter} · Fase ${S.stage}/30<br>Poder da equipe: ${fmt(S.team.reduce((a,c) => a + (c ? charPower(c) : 0), 0))}</p><button class="btn" onclick="closeModal();openScreen('config')">Editar nick</button> <button class="btn" onclick="closeModal()">Fechar</button>`); }
function openNotif(){ const n = []; if (S.mail.some(m => !m.read)) n.push('📬 Você tem correspondência não coletada.'); const a = afkAmount(); if (a.gold > 500) n.push(`⏳ ${fmt(a.gold)} dracmas acumuladas no AFK.`); const d = DAILY().filter(x => (S.daily.p[x.k] || 0) < x.goal).length; if (d) n.push(`📜 ${d} missão(ões) diária(s) pendente(s).`); modal(`<h3>Notificações</h3><p>${n.join('<br>') || 'Nada novo por aqui.'}</p><button class="btn" onclick="closeModal()">Fechar</button>`); }

/* ---------------- INICIALIZAÇÃO ---------------- */
function renderAll(){ renderHeroes(); renderHud(); }
document.body.insertAdjacentHTML('afterbegin', buildDefs());
load(); decorateScene(); renderAll();
$('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
if (innerWidth < 640) toggleMissions();
setInterval(() => { renderAfk(); renderAfkPanel(); }, 5000);
