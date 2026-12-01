/* =========================================================
   COMBATE — por rodadas, ordem por velocidade, energia,
   especiais como ação extra, efeitos elementais (provisório)
   ========================================================= */
const CLASS_MOD = {
  tanque:    {hp:1.55, atk:.7,  def:1.6,  spd:90,  crit:.05, kind:'melee'},
  guerreiro: {hp:1.1,  atk:1.1, def:1.05, spd:100, crit:.10, kind:'melee'},
  assassino: {hp:.8,   atk:1.35,def:.75,  spd:122, crit:.25, kind:'flyer'},
  arqueiro:  {hp:.85,  atk:1.2, def:.8,   spd:110, crit:.15, kind:'arrow'},
  mago:      {hp:.8,   atk:1.3, def:.75,  spd:105, crit:.10, kind:'orb'},
  curandeiro:{hp:.95,  atk:.85, def:.9,   spd:98,  crit:.05, kind:'heal'},
};
const SKILLS = {
  tanque:'Muralha de Bronze', guerreiro:'Investida do Hoplita', assassino:'Lâmina na Penumbra',
  arqueiro:'Chuva de Flechas', mago:'Tempestade Elemental', curandeiro:'Bênção de Asclépio',
  enemy:'Golpe Brutal', ranged:'Rajada Sombria', boss:'Terremoto Ciclópico'
};
const STATUS = {
  queimadura:{n:'Queimadura',el:'fogo',dot:true}, veneno:{n:'Veneno',el:'natureza',dot:true},
  congelado:{n:'Congelado',el:'gelo',ctrl:true}, petrificado:{n:'Petrificado',el:'terra',ctrl:true},
  encharcado:{n:'Encharcado',el:'agua'}, fratura:{n:'Fratura',el:'metal'},
  ofuscado:{n:'Ofuscado',el:'luz'}, maldicao:{n:'Maldição',el:'sombra'},
  provocar:{n:'Provocação',el:'terra',buff:true},
};
const EL_STATUS = {fogo:'queimadura',natureza:'veneno',gelo:'congelado',terra:'petrificado',agua:'encharcado',metal:'fratura',luz:'ofuscado',sombra:'maldicao'};
const ELEM_BONUS = {
  fogo:{atk:.06,t:'ataque'}, agua:{regen:.015,t:'regeneração/turno'}, gelo:{spd:.04,t:'velocidade'},
  natureza:{hp:.06,t:'vida'}, terra:{def:.08,t:'defesa'}, metal:{def:.05,t:'defesa'},
  luz:{atk:.035,t:'ataque'}, sombra:{crit:.04,t:'crítico'}
};

function heroStats(cid){
  const c = C(cid), o = S.owned[cid], m = CLASS_MOD[c.cls], rm = .7 + RAR[c.r].m * .15, L = o.lvl;
  let hp = (600 + L*120) * rm * m.hp, atk = (60 + L*12) * rm * m.atk, def = (30 + L*5) * rm * m.def;
  let spd = m.spd + RAR[c.r].m * 2, crit = m.crit;
  for (const sl in o.eq){
    const it = itemById(o.eq[sl]); if (!it) continue; const p = itemPower(it);
    if (sl === 'arma') atk += p * 1.2;
    if (sl === 'elmo') hp += p * 8;
    if (sl === 'peitoral'){ def += p * .6; hp += p * 5; }
    if (sl === 'grevas') spd += p * .06;
    if (sl === 'anel'){ crit += p * .0012; atk += p * .4; }
    if (sl === 'amuleto'){ atk += p * .5; hp += p * 4; }
  }
  return {hp:Math.round(hp), atk:Math.round(atk), def:Math.round(def), spd:Math.round(spd), crit:Math.min(.6, crit)};
}
function charPower(cid){ const s = heroStats(cid); return Math.round(s.hp/8 + s.atk*2.2 + s.def*1.5 + s.spd*3 + s.crit*800); }

function teamBonus(team){
  const n = {}; team.forEach(cid => { if (cid){ const e = C(cid).el; n[e] = (n[e] || 0) + 1; } });
  const out = {};
  for (const e in n){ if (n[e] >= 2){ const f = Math.min(4, n[e] - 1); const b = ELEM_BONUS[e]; out[e] = {count:n[e], f, b}; } }
  return out;
}
function bonusText(bon){
  return Object.entries(bon).map(([e,x]) => { const k = Object.keys(x.b).find(k => k !== 't'); const v = x.b[k] * x.f * 100;
    return `<span class="bon" style="--ec:${ELEM[e].c}">${emblemIcon(e,12)} ${ELEM[e].n} ×${x.count}: +${v.toFixed(v < 10 ? 1 : 0)}% ${x.b.t}</span>`; }).join('');
}

/* ---------- geração de inimigos ---------- */
function enemyWave(chapter, stage, opt = {}){
  const rnd = seeded(chapter*1000 + stage*7 + (opt.wave||0)*131 + (opt.seed||0) + 1);
  const pool = ENEMY_POOLS[Math.min(2, chapter)];
  const L = (opt.level != null ? opt.level : 5 + stage * .7 + (chapter - 1) * 18) + (opt.wave||0) * .25;
  const boss = !opt.noBoss && stage % 10 === 0;
  const order = [4,3,5,1,0,2];
  const n = boss ? 3 + Math.floor(stage / 10) : Math.min(6, 3 + Math.ceil(stage / 8));
  const list = [];
  if (boss) list.push({key:'ciclope', pos:4});
  for (const pos of order){
    if (list.length >= n) break;
    if (list.some(x => x.pos === pos)) continue;
    let key = pool[Math.floor(rnd() * pool.length)];
    if (opt.elem){ key = Object.keys(ENEMIES).find(k => ENEMIES[k].el === opt.elem && !ENEMIES[k].boss) || key; }
    list.push({key, pos});
  }
  return list.map(x => {
    const e = ENEMIES[x.key], mult = opt.mult || 1;
    return { key:x.key, pos:x.pos, name:e.n, elem:opt.elem || e.el, kind:e.kind, boss:!!e.boss,
      hp:Math.round((800 + L*165) * e.hp * mult), atk:Math.round((85 + L*17) * e.atk * mult),
      def:Math.round((28 + L*4.5) * e.def), spd:Math.round(e.spd + rnd()*8), crit:.08 };
  });
}

/* ---------- estado da batalha ---------- */
let BT = null;
const HERO_BPOS = {0:{x:9,y:50},2:{x:9,y:88},1:{x:20,y:69},3:{x:33,y:47},4:{x:35,y:68},5:{x:33,y:90}};

function mkUnit(side, pos, base, extra){
  return Object.assign({side, pos, maxHp:base.hp, hp:base.hp, atk:base.atk, def:base.def, spd:base.spd, crit:base.crit,
    energy:0, status:[], shield:0, alive:true, av:1000 / base.spd, regen:0}, extra);
}
function buildHeroes(){
  const bon = teamBonus(S.team), list = [];
  S.team.forEach((cid, pos) => {
    if (!cid || !S.owned[cid]) return;
    const c = C(cid), s = heroStats(cid);
    for (const e in bon){ const b = bon[e].b, f = bon[e].f;
      if (b.atk) s.atk = Math.round(s.atk * (1 + b.atk*f)); if (b.def) s.def = Math.round(s.def * (1 + b.def*f));
      if (b.hp) s.hp = Math.round(s.hp * (1 + b.hp*f)); if (b.spd) s.spd = Math.round(s.spd * (1 + b.spd*f));
      if (b.crit) s.crit += b.crit*f; }
    const regen = bon.agua ? bon.agua.b.regen * bon.agua.f : 0;
    list.push(mkUnit('hero', pos, s, {cid, name:c.n, elem:c.el, cls:c.cls, kind:CLASS_MOD[c.cls].kind, regen, energy:20}));
  });
  return list;
}
function buildEnemies(w){ return w.map(e => mkUnit('enemy', e.pos, e, {key:e.key, name:e.name, elem:e.elem, kind:e.kind, boss:e.boss, energy:10})); }

/* ---------- utilidades de combate ---------- */
const has = (u, k) => u.status.some(s => s.t === k);
function eff(u, k){
  let v = u[k];
  if (k === 'atk' && has(u,'ofuscado')) v *= .75;
  if (k === 'def' && has(u,'fratura')) v *= .7;
  if (k === 'def' && has(u,'petrificado')) v *= 1.5;
  if (k === 'spd' && has(u,'encharcado')) v *= .8;
  return v;
}
const foesOf = (b,u) => (u.side === 'hero' ? b.enemies : b.heroes).filter(x => x.alive);
const alliesOf = (b,u) => (u.side === 'hero' ? b.heroes : b.enemies).filter(x => x.alive);
function frontTarget(list){
  const t = list.find(x => has(x,'provocar')); if (t) return t;
  for (const row of [[3,4,5],[1],[0,2]]){ const c = list.filter(x => row.includes(x.pos)); if (c.length) return pick(c); }
  return list[0];
}
function backTarget(list){
  for (const row of [[0,2],[1],[3,4,5]]){ const c = list.filter(x => row.includes(x.pos)); if (c.length) return c.sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp)[0]; }
  return list[0];
}
const lowest = list => { const t = list.find(x => has(x,'provocar')); return t || [...list].sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp)[0]; };
function gainE(b, u, n){ if (!u.alive) return; u.energy = Math.min(100, u.energy + n); refresh(b, u); }

function sleep(b, ms){
  if (b.cancel) throw 'cancel';
  if (b.fast) return null;
  return new Promise(r => setTimeout(r, ms / b.speed)).then(() => { if (b.cancel) throw 'cancel'; });
}
async function pauseGate(b){ while (b.paused && !b.cancel) await new Promise(r => setTimeout(r, 120)); if (b.cancel) throw 'cancel'; }

function nextActor(b){
  const all = [...b.heroes, ...b.enemies].filter(u => u.alive);
  const m = Math.min(...all.map(u => u.av));
  all.forEach(u => u.av -= m);
  const u = all.reduce((a,c) => a.av <= c.av ? a : c);
  u.av = 1000 / eff(u,'spd');
  return u;
}
function previewOrder(b, n = 8){
  const all = [...b.heroes, ...b.enemies].filter(u => u.alive).map(u => ({u, av:u.av}));
  const out = [];
  for (let i = 0; i < n && all.length; i++){
    const m = Math.min(...all.map(x => x.av)); all.forEach(x => x.av -= m);
    const x = all.reduce((a,c) => a.av <= c.av ? a : c); out.push(x.u); x.av = 1000 / eff(x.u,'spd');
  }
  return out;
}

/* ---------- dano / cura / status ---------- */
function calcDmg(src, tgt, mult, forceCrit){
  let d = eff(src,'atk') * mult * (220 / (220 + eff(tgt,'def'))) * (.92 + Math.random() * .16);
  const crit = forceCrit || Math.random() < src.crit;
  if (crit) d *= 1.6;
  if (has(tgt,'maldicao')) d *= 1.25;
  return {d:Math.max(1, Math.round(d)), crit};
}
function damage(b, tgt, amount, o = {}){
  if (!tgt.alive) return 0;
  let d = amount;
  if (tgt.shield > 0){ const a = Math.min(tgt.shield, d); tgt.shield -= a; d -= a; if (a > 0 && !b.fast) fxNum(b, tgt, '-' + fmt(a), 'shieldn'); }
  tgt.hp -= d;
  b.stats[tgt.side === 'hero' ? 'taken' : 'dealt'] += d;
  if (!o.dot) gainE(b, tgt, 6 + d / tgt.maxHp * 40);
  if (!b.fast && d > 0) fxNum(b, tgt, fmt(d), o.crit ? 'crit' : o.dot ? 'dot ' + o.dot : 'dmg');
  if (tgt.hp <= 0){ tgt.hp = 0; tgt.alive = false; tgt.status = []; tgt.shield = 0; if (!b.fast) fxDeath(b, tgt); }
  else if (!b.fast && !o.dot) fxFlash(b, tgt);
  refresh(b, tgt);
  return d;
}
function hit(b, src, tgt, mult, stChance, forceCrit){
  if (!tgt.alive) return;
  const r = calcDmg(src, tgt, mult, forceCrit);
  damage(b, tgt, r.d, {crit:r.crit});
  if (tgt.alive && stChance) applyStatus(b, src, tgt, stChance);
}
function healUnit(b, tgt, amount){
  if (!tgt.alive) return;
  const a = Math.min(Math.round(amount), tgt.maxHp - tgt.hp);
  tgt.hp += a;
  if (!b.fast){ fxNum(b, tgt, '+' + fmt(Math.max(a,0)), 'heal'); fxHeal(b, tgt); }
  refresh(b, tgt);
}
function applyStatus(b, src, tgt, chance){
  const k = EL_STATUS[src.elem], st = STATUS[k];
  let ch = chance * (st.ctrl ? .45 : 1);
  if (st.ctrl && tgt.boss) ch *= .3;
  if (Math.random() > ch) return;
  const n = st.ctrl ? 1 : 2;
  const v = st.dot ? eff(src,'atk') * (k === 'veneno' ? .22 : .3) : 0;
  const ex = tgt.status.find(s => s.t === k);
  if (ex){ ex.n = Math.max(ex.n, n); ex.v = Math.max(ex.v || 0, v); } else tgt.status.push({t:k, n, v});
  if (!b.fast) fxNum(b, tgt, st.n, 'st', ELEM[st.el].c);
  refresh(b, tgt);
}

/* ---------- turnos ---------- */
async function takeTurn(b, u){
  u.energy = Math.min(100, u.energy + 6);
  if (!b.fast){ u.dom.classList.add('acting'); }
  let skip = null;
  for (const s of u.status){
    if (STATUS[s.t].dot && u.alive){ damage(b, u, Math.round(s.v), {dot:s.t}); }
    if (STATUS[s.t].ctrl) skip = s.t;
  }
  u.status.forEach(s => s.n--); u.status = u.status.filter(s => s.n > 0);
  if (u.regen && u.alive) healUnit(b, u, u.maxHp * u.regen);
  refresh(b, u);
  try {
    if (!u.alive){ await sleep(b, 300); return; }
    if (skip){ if (!b.fast) fxNum(b, u, STATUS[skip].n + '!', 'st', ELEM[STATUS[skip].el].c); await sleep(b, 500); return; }
    await normalAction(b, u);
    if (u.alive && u.energy >= 100 && foesOf(b,u).length && (u.side === 'enemy' || b.auto)) await special(b, u);
  } finally { if (!b.fast && u.dom) u.dom.classList.remove('acting'); }
}

async function normalAction(b, u){
  const foes = foesOf(b, u); if (!foes.length) return;
  if (u.kind === 'heal'){
    const hurt = alliesOf(b, u).filter(a => a.hp / a.maxHp < .75).sort((x,y) => x.hp/x.maxHp - y.hp/y.maxHp);
    if (hurt.length){
      await shoot(b, u, hurt[0], 'heal', () => healUnit(b, hurt[0], eff(u,'atk') * 1.6));
      gainE(b, u, 22); return;
    }
  }
  let t;
  if (u.kind === 'flyer') t = backTarget(foes);
  else if (u.kind === 'arrow') t = lowest(foes);
  else if (u.kind === 'melee') t = frontTarget(foes);
  else { const tt = foes.find(x => has(x,'provocar')); t = tt || pick(foes); }
  if (u.kind === 'melee' || u.kind === 'flyer') await lunge(b, u, t, () => hit(b, u, t, 1, .22));
  else await shoot(b, u, t, u.kind === 'arrow' ? 'arrow' : 'orb', () => hit(b, u, t, u.kind === 'heal' ? .8 : 1, .22));
  gainE(b, u, 22);
}

async function special(b, u){
  u.energy = 0; refresh(b, u);
  const skill = u.side === 'hero' ? SKILLS[u.cls] : u.boss ? SKILLS.boss : u.kind === 'ranged' ? SKILLS.ranged : SKILLS.enemy;
  b.stats.specials++;
  await cutIn(b, u, skill);
  const foes = foesOf(b, u), allies = alliesOf(b, u);
  if (!foes.length) return;
  const ec = ELEM[u.elem].c;
  if (u.side === 'enemy'){
    if (u.boss){
      if (!b.fast){ fxQuake(b); fxWave(b, 'hero', ec); }
      await sleep(b, 350);
      foes.forEach(t => hit(b, u, t, 1.15, .6));
    } else if (u.kind === 'ranged'){
      await volley(b, u, foes, 'orb', t => hit(b, u, t, .85, .35));
    } else {
      const t = u.kind === 'flyer' ? backTarget(foes) : frontTarget(foes);
      await lunge(b, u, t, () => hit(b, u, t, 2.2, .6), true);
    }
    await sleep(b, 350);
    return;
  }
  switch (u.cls){
    case 'tanque':
      allies.forEach(a => { a.shield += Math.round(eff(u,'def') * 2.4 + u.maxHp * .08); refresh(b, a); if (!b.fast) fxBurst(b, center(b, a), '#7fd3ff', 110); });
      { const ex = u.status.find(s => s.t === 'provocar'); if (ex) ex.n = 3; else u.status.push({t:'provocar', n:3}); }
      refresh(b, u); await sleep(b, 650); break;
    case 'guerreiro': {
      const t = frontTarget(foes);
      await lunge(b, u, t, () => hit(b, u, t, 3.1, .75), true); break; }
    case 'assassino': {
      const ts = [...foes].sort((x,y) => x.hp - y.hp).slice(0, 2);
      for (const t of ts){ if (t.alive) await lunge(b, u, t, () => hit(b, u, t, 2.2, .5, true), true, true); }
      break; }
    case 'arqueiro':
      await volley(b, u, foes, 'arrow', t => hit(b, u, t, 1.05, .3)); break;
    case 'mago':
      if (!b.fast) fxWave(b, 'enemy', ec);
      await sleep(b, 380);
      foes.forEach(t => { if (!b.fast) fxBurst(b, center(b, t), ec, 130); hit(b, u, t, 1.3, .5); });
      await sleep(b, 400); break;
    case 'curandeiro':
      if (!b.fast) fxWave(b, 'hero', '#9cf0a8');
      await sleep(b, 300);
      allies.forEach(a => { a.status = a.status.filter(s => STATUS[s.t].buff); healUnit(b, a, eff(u,'atk') * 1.9); });
      await sleep(b, 450); break;
  }
}

/* ---------- laço principal ---------- */
async function battleLoop(b){
  try {
    while (true){
      await pauseGate(b);
      if (b.queue.length){
        const u = b.queue.shift();
        if (u.alive && u.energy >= 100 && foesOf(b,u).length){ await special(b, u); if (await endCheck(b)) return; }
        continue;
      }
      const u = nextActor(b);
      if (!b.fast) renderTurnbar(b);
      await takeTurn(b, u);
      b.actions++;
      if (await endCheck(b)) return;
      if (b.actions > 500){ finish(b, false); return; }
      await sleep(b, 120);
    }
  } catch (e){ if (e !== 'cancel') console.error(e); }
}
async function endCheck(b){
  const hAlive = b.heroes.some(u => u.alive), eAlive = b.enemies.some(u => u.alive);
  if (hAlive && eAlive) return false;
  if (b.mode === 'afk'){
    await sleep(b, 700);
    if (!hAlive){ b.heroes.forEach(u => { u.alive = true; u.hp = u.maxHp; u.status = []; u.energy = 20; if (!b.fast) u.dom.classList.remove('dead'); refresh(b, u); }); b.afkFails++; }
    else { b.wave++; b.heroes.forEach(u => { if (u.alive) healUnit(b, u, u.maxHp * .35); }); }
    b.enemies = buildEnemies(enemyWave(S.chapter, Math.max(1, S.stage), {wave:b.wave, noBoss:true, seed:b.wave * 17}));
    if (!b.fast){ spawnEnemies(b); renderAfkPanel(); }
    await sleep(b, 500);
    return false;
  }
  finish(b, hAlive);
  return true;
}
function finish(b, win){
  b.over = true;
  const hp = b.heroes.reduce((a,u) => a + u.hp, 0) / b.heroes.reduce((a,u) => a + u.maxHp, 0);
  const deaths = b.heroes.filter(u => !u.alive).length;
  const conds = [win && hp >= .3, win && hp > .6, win && deaths === 0];
  const res = {win, hp, deaths, conds, stars:conds.filter(Boolean).length, actions:b.actions, stats:b.stats};
  b.result = res;
  if (b.onEnd) b.onEnd(res);
}

/* Simulação sem animação (balanceamento) */
async function simulate(stage, chapter = S.chapter, opt = {}){
  const b = newBattle({mode:'story', fast:true, chapter, stage, opt});
  await battleLoop(b);
  return b.result;
}
function newBattle(o){
  const b = {mode:o.mode, fast:!!o.fast, speed:S.settings.speed || 1, auto:o.mode === 'afk' ? true : S.settings.auto,
    heroes:buildHeroes(), enemies:buildEnemies(enemyWave(o.chapter, o.stage, o.opt || {})), queue:[], actions:0, wave:0, afkFails:0,
    stats:{dealt:0, taken:0, specials:0}, onEnd:o.onEnd, title:o.title, paused:false, cancel:false, over:false};
  return b;
}

/* =========================================================
   APRESENTAÇÃO DA BATALHA
   ========================================================= */
function openBattle(o){
  if (BT) BT.cancel = true;
  const b = newBattle(o);
  BT = b;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const scr = $('s-batalha'); scr.classList.add('on');
  scr.classList.toggle('afk', o.mode === 'afk');
  $('bfBg').className = 'bf-bg ch' + Math.min(2, o.chapter);
  $('bTitle').innerHTML = o.title;
  $('bBonus').innerHTML = bonusText(teamBonus(S.team)) || '<span class="bon">Sem bônus elemental</span>';
  $('bResult').classList.remove('on');
  $('bAuto').classList.toggle('on', b.auto); $('bAuto').style.display = o.mode === 'afk' ? 'none' : '';
  $('bSpeed').textContent = b.speed + 'x';
  buildField(b); buildCards(b); renderTurnbar(b);
  if (o.mode === 'afk') renderAfkPanel();
  intro(b).then(() => battleLoop(b));
  return b;
}
async function intro(b){
  const el = $('bIntro');
  el.innerHTML = b.mode === 'afk' ? '<b>Treino AFK</b><small>A equipe luta automaticamente</small>' : `<b>Batalha!</b><small>${b.title.replace(/<[^>]+>/g,'')}</small>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  try { await sleep(b, 1100); } catch(e){}
}
function closeBattle(){
  if (BT){ BT.cancel = true; BT = null; }
  $('s-batalha').classList.remove('on');
}
function zOf(u){ const p = u.side === 'hero' ? HERO_BPOS[u.pos] : HERO_BPOS[u.pos]; return Math.round(p.y); }
function unitHTML(u){
  return `<div class="u-plat"></div><div class="u-body">${unitSVG(u)}</div>
    <div class="u-bars"><div class="u-name">${u.name}</div><div class="u-hp"><i></i><s></s></div><div class="u-en"><i></i></div><div class="u-st"></div></div>`;
}
function placeUnit(b, u){
  const p = HERO_BPOS[u.pos], x = u.side === 'hero' ? p.x : 100 - p.x;
  const d = document.createElement('div');
  d.className = `unit side-${u.side}${u.boss ? ' boss' : ''}`;
  d.style.left = x + '%'; d.style.top = p.y + '%'; d.style.zIndex = zOf(u);
  d.style.setProperty('--ec', ELEM[u.elem].c);
  d.innerHTML = unitHTML(u);
  u.dom = d; u.bd = d.querySelector('.u-body');
  $('field').appendChild(d);
  refresh(b, u);
  return d;
}
function buildField(b){
  const f = $('field'); f.querySelectorAll('.unit').forEach(n => n.remove()); $('fxl').innerHTML = '';
  b.heroes.forEach(u => placeUnit(b, u));
  b.enemies.forEach(u => placeUnit(b, u));
}
function spawnEnemies(b){
  $('field').querySelectorAll('.unit.side-enemy').forEach(n => n.remove());
  b.enemies.forEach((u,i) => { const d = placeUnit(b, u); d.animate([{opacity:0, transform:'translate(-50%,-100%) translateX(120px)'},{opacity:1, transform:'translate(-50%,-100%)'}], {duration:500, delay:i*70, easing:'ease-out', fill:'backwards'}); });
  renderTurnbar(b);
}
function buildCards(b){
  const box = $('bCards'); box.innerHTML = '';
  [...b.heroes].sort((x,y) => [3,4,5,1,0,2].indexOf(x.pos) - [3,4,5,1,0,2].indexOf(y.pos)).forEach(u => {
    const c = document.createElement('button');
    c.className = 'bcard'; c.style.setProperty('--ec', ELEM[u.elem].c);
    c.innerHTML = `<div class="bc-face">${unitSVG(u, true)}</div><div class="bc-info"><b>${u.name}</b><div class="bc-hp"><i></i></div><div class="bc-en"><i></i></div><small>${SKILLS[u.cls]}</small></div>`;
    c.onclick = () => {
      if (!b.over && u.alive && u.energy >= 100 && !b.queue.includes(u)){ b.queue.push(u); c.classList.add('queued'); }
    };
    u.card = c; box.appendChild(c); refresh(b, u);
  });
}
function refresh(b, u){
  if (b.fast || !u.dom) return;
  const pct = Math.max(0, u.hp / u.maxHp * 100);
  u.dom.querySelector('.u-hp i').style.width = pct + '%';
  u.dom.querySelector('.u-hp s').style.width = Math.min(100, u.shield / u.maxHp * 100) + '%';
  u.dom.querySelector('.u-en i').style.width = u.energy + '%';
  u.dom.classList.toggle('full', u.energy >= 100);
  u.dom.classList.toggle('shielded', u.shield > 0);
  u.dom.classList.toggle('taunt', has(u,'provocar'));
  u.dom.querySelector('.u-st').innerHTML = u.status.map(s => `<span title="${STATUS[s.t].n}" style="--sc:${ELEM[STATUS[s.t].el].c}">${emblemIcon(STATUS[s.t].el, 11)}</span>`).join('');
  if (u.card){
    u.card.querySelector('.bc-hp i').style.width = pct + '%';
    u.card.querySelector('.bc-en i').style.width = u.energy + '%';
    u.card.classList.toggle('ready', u.alive && u.energy >= 100);
    u.card.classList.toggle('dead', !u.alive);
    if (u.energy < 100) u.card.classList.remove('queued');
  }
}
function renderTurnbar(b){
  const tb = $('turnbar'); if (!tb) return;
  tb.innerHTML = previewOrder(b, 8).map((u,i) => `<div class="tb-i tb-${u.side}${i === 0 ? ' now' : ''}">${unitSVG(u, true)}</div>`).join('');
}

/* ---------- efeitos ---------- */
function anim(b, el, kf, ms, easing = 'ease', extra = {}){ return el.animate(kf, Object.assign({duration:ms / b.speed, easing, fill:'forwards'}, extra)); }
function center(b, u){
  const r = u.bd.getBoundingClientRect(), f = $('field').getBoundingClientRect();
  return {x:r.left - f.left + r.width / 2, y:r.top - f.top + r.height * .5, w:r.width, h:r.height};
}
function fxEl(cls, x, y, html = ''){
  const d = document.createElement('div'); d.className = 'fx-i ' + cls; d.style.left = x + 'px'; d.style.top = y + 'px'; d.innerHTML = html;
  $('fxl').appendChild(d); return d;
}
async function lunge(b, u, t, onHit, big, blink){
  if (b.fast){ onHit(); return; }
  const a = center(b, u), z = center(b, t), dir = u.side === 'hero' ? 1 : -1;
  const dx = z.x - a.x - dir * z.w * .55, dy = z.y - a.y;
  u.dom.style.zIndex = 500;
  let a1;
  if (blink){
    u.bd.style.opacity = 0; fxBurst(b, a, ELEM[u.elem].c, 70);
    a1 = anim(b, u.bd, [{transform:`translate(${dx}px,${dy}px)`}, {transform:`translate(${dx}px,${dy}px)`}], 60);
    await a1.finished; u.bd.style.opacity = 1; fxBurst(b, {x:a.x + dx, y:a.y + dy}, ELEM[u.elem].c, 70);
  } else {
    a1 = anim(b, u.bd, [{transform:'translate(0,0)'}, {transform:`translate(${dx * .15}px,${dy * .15 - 14}px) scale(1.04)`, offset:.35}, {transform:`translate(${dx}px,${dy}px)`}], big ? 300 : 240, 'cubic-bezier(.45,0,.75,.6)');
    await a1.finished;
  }
  onHit(); fxSlash(b, t, ELEM[u.elem].c, big);
  await sleep(b, big ? 300 : 180);
  const a2 = anim(b, u.bd, [{transform:`translate(${dx}px,${dy}px)`}, {transform:'translate(0,0)'}], 230, 'ease-out');
  await a2.finished; a1.cancel(); a2.cancel();
  u.dom.style.zIndex = zOf(u);
}
async function shoot(b, u, t, type, onHit){
  if (b.fast){ onHit(); return; }
  const a = center(b, u), z = center(b, t);
  const rec = anim(b, u.bd, [{transform:'none'}, {transform:`translateX(${u.side === 'hero' ? -8 : 8}px)`}, {transform:'none'}], 220);
  await projectile(b, u, a, z, type);
  onHit();
  if (type !== 'arrow') fxBurst(b, z, type === 'heal' ? '#8ff0a0' : ELEM[u.elem].c, 90);
  await sleep(b, 160); rec.cancel();
}
async function projectile(b, u, a, z, type){
  const ec = type === 'heal' ? '#8ff0a0' : ELEM[u.elem].c;
  const ang = Math.atan2(z.y - a.y, z.x - a.x) * 180 / Math.PI;
  const p = fxEl('proj ' + type, a.x, a.y - (type === 'arrow' ? 10 : 30));
  p.style.setProperty('--ec', ec);
  if (type === 'arrow') p.style.transform = `rotate(${ang}deg)`;
  const dx = z.x - a.x, dy = z.y - a.y + (type === 'arrow' ? 10 : 30);
  const tr = type === 'arrow' ? r => `translate(${r * dx}px,${r * dy - Math.sin(r * Math.PI) * 40}px) rotate(${ang - 18 + r * 36}deg)` : r => `translate(${r * dx}px,${r * dy - Math.sin(r * Math.PI) * 25}px)`;
  const an = anim(b, p, [0, .25, .5, .75, 1].map(r => ({transform:tr(r)})), type === 'arrow' ? 300 : 380, 'linear');
  await an.finished; p.remove();
}
async function volley(b, u, foes, type, onHit){
  if (b.fast){ foes.forEach(onHit); return; }
  const a = center(b, u);
  await Promise.all(foes.map((t,i) => new Promise(r => setTimeout(r, i * 70 / b.speed)).then(() => projectile(b, u, a, center(b, t), type)).then(() => { onHit(t); if (type !== 'arrow') fxBurst(b, center(b, t), ELEM[u.elem].c, 100); })));
  await sleep(b, 250);
}
function fxNum(b, u, txt, cls, color){
  const z = center(b, u);
  const d = fxEl('num ' + cls, z.x + (Math.random() * 30 - 15), z.y - z.h * .25, txt);
  if (color) d.style.color = color;
  anim(b, d, [{transform:'translate(-50%,0) scale(.6)', opacity:0}, {transform:'translate(-50%,-22px) scale(1.15)', opacity:1, offset:.18}, {transform:'translate(-50%,-60px) scale(1)', opacity:0}], cls.startsWith('crit') ? 1200 : 1000, 'ease-out').finished.then(() => d.remove());
}
function fxFlash(b, u){
  anim(b, u.bd, [{filter:'brightness(2.6) saturate(.3)', transform:'translateX(0)'}, {transform:`translateX(${u.side === 'hero' ? -7 : 7}px)`, offset:.3}, {filter:'none', transform:'translateX(0)'}], 260).finished.then(a => a.cancel && a.cancel());
}
function fxSlash(b, t, color, big){
  const z = center(b, t);
  const s = fxEl('slash', z.x, z.y, `<svg viewBox="-50 -50 100 100"><path d="M-42 26 Q-6 -40 44 -26" stroke="${color}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/><path d="M-42 26 Q-6 -40 44 -26" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`);
  const r = Math.random() * 60 - 30, sc = big ? 1.8 : 1.1;
  anim(b, s, [{transform:`translate(-50%,-50%) rotate(${r}deg) scale(${sc * .4})`, opacity:1}, {transform:`translate(-50%,-50%) rotate(${r + 25}deg) scale(${sc})`, opacity:0}], 320, 'ease-out').finished.then(() => s.remove());
  if (big) fxBurst(b, z, color, 160);
}
function fxBurst(b, z, color, size){
  const s = fxEl('burst', z.x, z.y); s.style.setProperty('--ec', color); s.style.width = s.style.height = size + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.2)', opacity:1}, {transform:'translate(-50%,-50%) scale(1.2)', opacity:0}], 420, 'ease-out').finished.then(() => s.remove());
}
function fxHeal(b, u){
  const z = center(b, u);
  for (let i = 0; i < 6; i++){
    const s = fxEl('spark', z.x + (Math.random() * 50 - 25), z.y + Math.random() * 30, '+');
    anim(b, s, [{transform:'translateY(0)', opacity:1}, {transform:'translateY(-50px)', opacity:0}], 700 + i * 60, 'ease-out', {delay:i * 40}).finished.then(() => s.remove());
  }
}
function fxDeath(b, u){
  u.dom.classList.add('dead');
  fxBurst(b, center(b, u), '#222', 120);
}
function fxWave(b, side, color){
  const f = $('field').getBoundingClientRect();
  const w = fxEl('wave', side === 'enemy' ? f.width * .78 : f.width * .22, f.height * .62); w.style.setProperty('--ec', color);
  anim(b, w, [{transform:'translate(-50%,-50%) scale(.2)', opacity:.9}, {transform:'translate(-50%,-50%) scale(1)', opacity:.8, offset:.5}, {transform:'translate(-50%,-50%) scale(1.1)', opacity:0}], 800, 'ease-out').finished.then(() => w.remove());
}
function fxQuake(b){ anim(b, $('field'), [0,1,2,3,4,5,6].map(i => ({transform:`translate(${i % 2 ? 8 : -8}px,${i % 3 ? 4 : -4}px)`})).concat([{transform:'none'}]), 500).finished.then(a => a.cancel && a.cancel()); }
async function cutIn(b, u, skill){
  if (b.fast) return;
  const el = $('cutin');
  el.className = 'cutin ' + u.side;
  el.style.setProperty('--ec', ELEM[u.elem].c);
  el.innerHTML = `<div class="ci-band"></div><div class="ci-art">${unitSVG(u)}</div><div class="ci-txt"><small>${u.name}</small><b>${skill}</b></div>`;
  void el.offsetWidth; el.classList.add('on');
  await sleep(b, 900);
  el.classList.remove('on');
}

/* ---------- controles ---------- */
function toggleAuto(){ if (!BT) return; BT.auto = !BT.auto; S.settings.auto = BT.auto; save(); $('bAuto').classList.toggle('on', BT.auto); }
function cycleSpeed(){ if (!BT) return; BT.speed = BT.speed >= 3 ? 1 : BT.speed + 1; S.settings.speed = BT.speed; save(); $('bSpeed').textContent = BT.speed + 'x'; }
function exitBattle(){
  if (!BT) return;
  if (BT.mode === 'story' && !BT.over){
    BT.paused = true;
    modal(`<h3>Abandonar batalha?</h3><p>O progresso desta luta será perdido.</p><div class="row"><button class="btn red" onclick="closeModal();closeBattle();openScreen(BT_RETURN||'historia')">Abandonar</button><button class="btn" onclick="closeModal();BT.paused=false">Continuar lutando</button></div>`);
    return;
  }
  closeBattle(); BT_RETURN === 'lobby' ? closeScreens() : openScreen(BT_RETURN || 'historia');
}
let BT_RETURN = 'historia';
