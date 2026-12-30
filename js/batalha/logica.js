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
const heroSkill = cid => C(cid).skill || SKILLS[C(cid).cls];
const STATUS = {
  queimadura:{n:'Queimadura',el:'fogo',dot:true}, veneno:{n:'Veneno',el:'natureza',dot:true},
  congelado:{n:'Congelado',el:'gelo',ctrl:true}, petrificado:{n:'Petrificado',el:'terra',ctrl:true},
  encharcado:{n:'Encharcado',el:'agua'}, fratura:{n:'Fratura',el:'metal'},
  ofuscado:{n:'Ofuscado',el:'luz'}, maldicao:{n:'Maldição',el:'sombra'},
  provocar:{n:'Provocação',el:'terra',buff:true},
  agarrado:{n:'Agarrado',el:'agua',ctrl:true},   /* v0.26: tentáculos do Kraken (só a mecânica do titã aplica) */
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
    for(const l of it.sub||[]){
      if(l.k==='hp')hp+=l.v;
      if(l.k==='def')def+=l.v;
      if(l.k==='atk')atk+=l.v;
      if(l.k==='spd')spd+=l.v;
      if(l.k==='crit')crit+=l.v;
    }
    if (sl === 'arma') atk += p * 1.2;
    if (sl === 'elmo') hp += p * 8;
    if (sl === 'peitoral'){ def += p * .6; hp += p * 5; }
    if (sl === 'grevas') spd += p * .06;
    if (sl === 'anel'){ crit += p * .0012; atk += p * .4; }
    if (sl === 'amuleto'){ atk += p * .5; hp += p * 4; }
  }
  let s = aplicarProgressao(cid, {hp, atk, def, spd, crit}); /* estrelas e cartas (cálculo central v0.9) */
  if (cid === PROT_ID && typeof bonusProtagonista === 'function') s = bonusProtagonista(s);   /* Adendo V3.1 etapa D: maestrias e árvore (provisório) */
  if (typeof bonusPanteao === 'function') s = bonusPanteao(s);   /* v1.31 PROVISÓRIO: Nível de Panteão (toda a conta) */
  return {hp:Math.round(s.hp), atk:Math.round(s.atk), def:Math.round(s.def), spd:Math.round(s.spd), crit:Math.min(.6, s.crit), roubo:s.roubo, hab:s.hab, cura:s.cura};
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
    return `<span class="bon" style="--ec:${ELEM[e].c}">${emblemIcon(e,12)} ${ELEM[e].n} ×${x.count}: +${v.toFixed(v < 10 ? 1 : 0).replace('.', ',')}% ${x.b.t}</span>`; }).join('');
}

/* ---------- geração de inimigos ---------- */
function enemyWave(chapter, stage, opt = {}){
  const rnd = seeded(chapter*1000 + stage*7 + (opt.wave||0)*131 + (opt.seed||0) + 1);
  const pool = ENEMY_POOLS[Math.min(2, chapter)];
  const L = (opt.level != null ? opt.level : 5 + stage * .7 + (chapter - 1) * 18 - (chapter === 1 && stage <= 3 ? (4 - stage) * .9 : 0)) + (opt.wave||0) * .25;   /* v1.38 PROVISÓRIO: fases 1–3 mais leves (a 1ª dava 3★ em 15%) */
  const boss = !opt.noBoss && stage % 10 === 0;
  const order = [4,5,2,3,0,1];
  const n = boss ? 3 + Math.floor(stage / 10) : Math.min(6, 3 + Math.ceil(stage / 8));
  const list = [];
  /* v0.15: o chefe varia por região do capítulo (mapa da História), com a força do Ciclope de antes */
  const chefe = boss ? (typeof chefeHistoria === 'function' ? chefeHistoria(chapter, stage) : 'ciclope') : null;
  if (boss) list.push({key:chefe, pos:4});
  for (const pos of order){
    if (list.length >= n) break;
    if (list.some(x => x.pos === pos)) continue;
    let key = pool[Math.floor(rnd() * pool.length)];
    /* v1.35 PROVISÓRIO: no começo da História, no máx. 1 voador por onda (voadores vão direto na retaguarda; 3 na fase 2 davam ~3% à equipe inicial) */
    if (chapter === 1 && stage <= 10 && ENEMIES[key].kind === 'flyer' && list.some(x => ENEMIES[x.key].kind === 'flyer')){ const chao = pool.filter(k => ENEMIES[k].kind !== 'flyer'); key = chao[Math.floor(rnd() * chao.length)]; }
    if (opt.elem){ const op = Object.keys(ENEMIES).filter(k => ENEMIES[k].el === opt.elem && !ENEMIES[k].boss); if (op.length) key = op[Math.floor(rnd() * op.length)]; }   /* v1.29: variedade no Desafio Elemental */
    list.push({key, pos});
  }
  return list.map(x => {
    const e = ENEMIES[x.key], mult = opt.mult || 1, f = boss && x.key === chefe ? ENEMIES.ciclope : e;   /* f: força (igual à de antes) */
    return { key:x.key, pos:x.pos, name:e.n, elem:opt.elem || e.el, kind:e.kind, boss:!!e.boss,
      hp:Math.round((800 + L*165) * f.hp * mult), atk:Math.round((85 + L*17) * f.atk * mult),
      def:Math.round((28 + L*4.5) * f.def), spd:Math.round(f.spd + rnd()*8), crit:.08 };
  });
}

/* ---------- estado da batalha ---------- */
let BT = null;
/* Posições na arena: x por linha (trás 9 · meio 21 · frente 33, inimigos espelhados), y por vaga */
const BATTLE_X = {tras:9, meio:21, frente:33};
const BATTLE_Y = {1:[72], 2:[56,89], 3:[47,69,91]};
const ENEMY_SLOTS = ['tras','tras','meio','meio','frente','frente'];
function battlePos(slots, i){ const p = slotPlace(slots, i); return {row:p.r, x:BATTLE_X[p.r] + (p.n === 3 && p.k === 1 ? 2.5 : 0), y:BATTLE_Y[p.n][p.k], k:p.k, n:p.n}; }
/* v0.11.1 — celular EM PÉ: inimigos em cima, heróis embaixo (linhas viram faixas horizontais) */
const RETRATO_Y = {hero:{frente:61, meio:77, tras:94}, enemy:{frente:41, meio:27, tras:13}};
/* v0.12: fileiras em zigue-zague no celular em pé (antes uma ficava bem em cima da outra) */
const RETRATO_ZIG = {frente:-4, meio:5, tras:-4};
/* profundidade no celular em pé: quem está mais acima (longe) aparece um pouco menor */
const pzRetrato = y => (.8 + .26 * y / 100).toFixed(3);
const RETRATO_X = {1:[50], 2:[31, 69], 3:[16, 50, 84]};
function posTela(u, retrato){
  if (u.cpos) return u.cpos;   /* v0.25: arena colossal dos titãs (js/batalha/tita.js) */
  // AFK: as fileiras avançam lateralmente. Intercalar profundidades evita sobrepor barras.
  if(u.flancoAFK){
    const x={tras:10,meio:24,frente:38}[u.row], n=u.pn||1;
    const y=({1:[61],2:[40,81],3:[29,59,89]}[n]||[60])[u.pk||0]+({tras:-3,meio:8,frente:1}[u.row]||0);
    return {x:u.side==='hero'?x:100-x,y,pz:retrato?.79+y*.00175:1};
  }
  if (!retrato) return {x:u.side === 'hero' ? u.px : 100 - u.px, y:u.py};
  const n = u.pn || 1, k = Math.min(u.pk || 0, n - 1), x = RETRATO_X[n][k] + (n === 2 ? RETRATO_ZIG[u.row] || 0 : 0);
  return {x:u.side === 'enemy' ? 100 - x : x, y:RETRATO_Y[u.side][u.row] + (n === 3 && k === 1 ? 2 : 0)};
}
function applyFormBonus(s, row){
  curForm().bonus.forEach(b => {
    if (b.row !== 'all' && b.row !== row) return;
    if (b.hp) s.hp = Math.round(s.hp * (1 + b.hp)); if (b.atk) s.atk = Math.round(s.atk * (1 + b.atk));
    if (b.def) s.def = Math.round(s.def * (1 + b.def)); if (b.spd) s.spd = Math.round(s.spd * (1 + b.spd));
    if (b.crit) s.crit += b.crit;
  });
}

function mkUnit(side, pos, base, extra){
  return Object.assign({side, pos, maxHp:base.hp, hp:base.hp, atk:base.atk, def:base.def, spd:base.spd, crit:base.crit, roubo:base.roubo || 0, hab:base.hab || 1,
    energy:0, status:[], shield:0, alive:true, av:1000 / base.spd, regen:0}, extra);
}
/* o = {equipe, stats(cid), hp:{cid:fração}, excluir:[cid], mods} — Central de Atividades (v0.10);
   sem opções = equipe salva, como antes */
function buildHeroes(o = {}){
  const team = (o.equipe || S.team).map(c => c && !(o.excluir || []).includes(c) ? c : null);
  const bon = teamBonus(team), list = [], slots = formSlots(curForm()), mods = o.mods || {};
  team.forEach((cid, pos) => {
    if (!cid) return;
    const base = o.stats ? o.stats(cid) : (S.owned[cid] ? heroStats(cid) : null); if (!base) return;
    const c = C(cid), s = Object.assign({}, base), bp = battlePos(slots, pos);
    applyFormBonus(s, bp.row);
    for (const e in bon){ const b = bon[e].b, f = bon[e].f;
      if (b.atk) s.atk = Math.round(s.atk * (1 + b.atk*f)); if (b.def) s.def = Math.round(s.def * (1 + b.def*f));
      if (b.hp) s.hp = Math.round(s.hp * (1 + b.hp*f)); if (b.spd) s.spd = Math.round(s.spd * (1 + b.spd*f));
      if (b.crit) s.crit += b.crit*f; }
    if (mods.classe && c.cls === mods.classe){ s.atk = Math.round(s.atk * 1.25); s.hp = Math.round(s.hp * 1.25); }
    if (mods.atkHerois) s.atk = Math.round(s.atk * mods.atkHerois);
    const regen = bon.agua ? bon.agua.b.regen * bon.agua.f : 0;
    const u = mkUnit('hero', pos, s, {cid, name:c.n, elem:c.el, cls:c.cls, kind:CLASS_MOD[c.cls].kind, regen, energy:20, row:bp.row, px:bp.x, py:bp.y, pk:bp.k, pn:bp.n});
    if (typeof aplicarHabilidades === 'function') aplicarHabilidades(u, cid);   /* v0.11.1: passivas e ativa liberadas pelo nível/estrelas */
    if (o.hp && o.hp[cid] != null) u.hp = Math.max(1, Math.round(u.maxHp * o.hp[cid]));   /* vida que passa de uma luta para a outra */
    list.push(u);
  });
  return list;
}
function buildEnemies(w){ return w.map(e => { const bp = battlePos(ENEMY_SLOTS, e.pos); return mkUnit('enemy', e.pos, e, {key:e.key, name:e.name, elem:e.elem, kind:e.kind, boss:e.boss, energy:10, row:bp.row, px:bp.x, py:bp.y, pk:bp.k, pn:bp.n, nivel:e.nivel, mec:e.mec, pool:e.pool}); }); }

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
  for (const row of ['frente','meio','tras']){ const c = list.filter(x => x.row === row); if (c.length) return pick(c); }
  return list[0];
}
function backTarget(list){
  for (const row of ['tras','meio','frente']){ const c = list.filter(x => x.row === row); if (c.length) return c.sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp)[0]; }
  return list[0];
}
const lowest = list => { const t = list.find(x => has(x,'provocar')); return t || [...list].sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp)[0]; };
function gainE(b, u, n){ if (!u.alive) return; u.energy = Math.min(100, u.energy + n * (u.ganhoE || 1)); refresh(b, u); }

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
/* dano físico = corpo a corpo e flechas; mágico = magos e curandeiros (modificadores das Fendas) */
const ataqueFisico = u => u.side === 'hero' ? !['mago', 'curandeiro'].includes(u.cls) : u.kind !== 'ranged';
/* Égide: reservar uma carga antes da vez do titã. Não afeta crias nem efeitos periódicos. */
const EGIDE = {cargas:2, reducao:.4};
/* v1.30: consumíveis na luta — 1 de cada por luta, só História/Central. Efeitos PROVISÓRIOS. */
const CONSUMIVEIS_LUTA = {pocao:{cura:.3}, elixir:{energia:50}};
const podeUsarConsumivel = (b, k) => !!b && !b.over && !b.cancel && ['story', 'atividade'].includes(b.mode)
  && !(b.usados || {})[k] && (S.inv[k] || 0) > 0 && b.heroes.some(u => u.alive);
function usarConsumivel(b, k){
  if (!podeUsarConsumivel(b, k)) return false;
  const c = CONSUMIVEIS_LUTA[k]; S.inv[k]--; (b.usados = b.usados || {})[k] = 1;
  b.heroes.filter(u => u.alive).forEach(u => { if (c.cura) healUnit(b, u, u.maxHp * c.cura); if (c.energia) gainE(b, u, c.energia); });
  save(); return true;
}
function armarEgide(b){
  if (!b || !b.egide || b.over || b.cancel || b.egide.ativa || !b.egide.cargas || b.chefeTurnos >= b.limite) return;
  b.egide.armada = !b.egide.armada;
  if (!b.fast) titaAtualizar(b);
}
/* v1.30 PROVISÓRIO: Roda dos Elementos (Água›Fogo›Gelo›Água · Natureza›Terra›Metal›Natureza · Luz⇄Sombra) */
const RODA_ELEM = {agua:'fogo', fogo:'gelo', gelo:'agua', natureza:'terra', terra:'metal', metal:'natureza', luz:'sombra', sombra:'luz'};
const RODA_MULT = {forte:1.15, fraco:.9};
function multElemento(src, tgt){
  if (!src || !tgt || !src.elem || !tgt.elem || tgt.resistEl) return 1;
  if (RODA_ELEM[src.elem] === tgt.elem) return RODA_MULT.forte;
  if (RODA_ELEM[tgt.elem] === src.elem) return RODA_MULT.fraco;
  return 1;
}
/* v1.34 PROVISÓRIO: Fúria dos deuses — depois de 120 ações o dano dos dois lados cresce 1,5% por ação (acaba com empates no fim de jogo; fora dos Titãs e do AFK) */
const FURIA = {desde:120, porAcao:.015};
const furiaAtiva = b => !!b && b.mode !== 'afk' && !b.limite && b.actions > FURIA.desde;
function calcDmg(src, tgt, mult, forceCrit, b){
  let d = eff(src,'atk') * mult * (src.emEspecial ? src.hab || 1 : 1) * (220 / (220 + eff(tgt,'def'))) * (.92 + Math.random() * .16);
  const crit = forceCrit || Math.random() < src.crit;
  if (crit) d *= 1.6;
  if (has(tgt,'maldicao')) d *= 1.25;
  d *= multElemento(src, tgt);   /* v1.30: Roda dos Elementos */
  const m = b && b.mods;
  if (m){
    if (src.side === 'hero'){ const fis = ataqueFisico(src);
      if (fis && m.resistFis) d *= 1 - m.resistFis; if (!fis && m.resistMag) d *= 1 - m.resistMag;
      if (m.elemental && src.elem === m.elemental) d *= 1.4; }
    else if (m.atkInimigo) d *= m.atkInimigo;
  }
  if (b && b.egide && b.egide.ativa && src.boss && src.side === 'enemy') d *= 1 - EGIDE.reducao;
  if (tgt.resistEl) d *= src.elem === tgt.resistEl ? .3 : 1.15;   /* titã que alterna resistência */
  if (tgt.mec === 'ninhada' && b && ninhadaViva(b)) d *= TITA_MEC.ninhada.reduz;   /* v0.26: Equidna protegida pelas crias */
  if (furiaAtiva(b)) d *= 1 + FURIA.porAcao * (b.actions - FURIA.desde);
  return {d:Math.max(1, Math.round(d)), crit};
}
function damage(b, tgt, amount, o = {}){
  if (!tgt.alive) return 0;
  let d = tgt.reduz ? Math.max(1, Math.round(amount * (1 - tgt.reduz))) : amount;   /* Pele de Bronze (passiva do tanque) */
  if (tgt.shield > 0){ const a = Math.min(tgt.shield, d); tgt.shield -= a; d -= a; if (a > 0 && !b.fast) fxNum(b, tgt, '-' + fmt(a), 'shieldn'); }
  const real = Math.max(0, Math.min(d, tgt.hp));   /* sem contar o excesso (pontuação dos Titãs) */
  tgt.hp -= d;
  b.stats[tgt.side === 'hero' ? 'taken' : 'dealt'] += real;
  if (b.limite && tgt.boss && o.cid){
    const porHeroi = b.stats.porHeroi || (b.stats.porHeroi = {});
    porHeroi[o.cid] = (porHeroi[o.cid] || 0) + real;
  }
  if (tgt.side === 'enemy' && tgt.boss) b.stats.danoChefe = (b.stats.danoChefe || 0) + real;
  if (!o.dot) gainE(b, tgt, 6 + d / tgt.maxHp * 40);
  if (!b.fast && d > 0) fxNum(b, tgt, fmt(d), o.crit ? 'crit' : o.dot ? 'dano-periodico ' + o.dot : 'dmg', null, d / tgt.maxHp);
  if (tgt.hp <= 0){ tgt.hp = 0; tgt.alive = false; tgt.status = []; tgt.shield = 0; if (tgt.side === 'enemy') b.stats.derrotados = (b.stats.derrotados || 0) + 1; if (!b.fast) fxDeath(b, tgt); }
  else if (!b.fast && !o.dot) fxFlash(b, tgt, d / tgt.maxHp, o.crit);
  else if (!b.fast && o.dot && STATUS[o.dot]) fxBurst(b, center(b, tgt), ELEM[STATUS[o.dot].el].c, 64);   /* r2: pulso do veneno/queimadura no corpo */
  refresh(b, tgt);
  return real;
}
function hit(b, src, tgt, mult, stChance, forceCrit){
  if (!tgt.alive) return;
  const r = calcDmg(src, tgt, mult, forceCrit, b);
  const d = damage(b, tgt, r.d, {crit:r.crit, cid:src.cid}); b.ultimoCrit = !!r.crit;   /* C3PO frente C: p/ o hit-stop do impacto somar o crítico */
  if (src.roubo > 0 && src.alive && d > 0) healUnit(b, src, Math.round(d * src.roubo)); /* roubo de vida (cartas) */
  if (tgt.alive && stChance) applyStatus(b, src, tgt, stChance);
}
function healUnit(b, tgt, amount){
  if (!tgt.alive) return;
  if (tgt.side === 'hero' && b.mods && b.mods.cura) amount *= b.mods.cura;   /* "Ferida aberta" (Fendas) */
  const a = Math.min(Math.round(amount), tgt.maxHp - tgt.hp);
  tgt.hp += a;
  if (!b.fast){ fxNum(b, tgt, '+' + fmt(Math.max(a,0)), 'heal'); fxHeal(b, tgt); }
  refresh(b, tgt);
}
function applyStatus(b, src, tgt, chance){
  const k = EL_STATUS[src.elem], st = STATUS[k];
  let ch = chance * (st.ctrl ? .45 : 1) * (src.statusMult || 1);
  if (st.ctrl && tgt.boss) ch *= .3;
  if (Math.random() > ch) return;
  const n = st.ctrl ? 1 : 2;
  const v = st.dot ? eff(src,'atk') * (k === 'veneno' ? .22 : .3) : 0;
  const ex = tgt.status.find(s => s.t === k);
  if (ex){ if (v >= (ex.v || 0)) ex.cid = src.cid; ex.n = Math.max(ex.n, n); ex.v = Math.max(ex.v || 0, v); }
  else tgt.status.push({t:k, n, v, cid:src.cid});
  if (!b.fast) fxNum(b, tgt, st.n, 'st', ELEM[st.el].c);
  refresh(b, tgt);
}

/* ---------- turnos ---------- */
async function takeTurn(b, u){
  u.energy = Math.min(100, u.energy + 6);
  if (!b.fast){ u.dom.classList.add('acting'); }
  let skip = null;
  for (const s of u.status){
    if (STATUS[s.t].dot && u.alive){ damage(b, u, Math.round(s.v), {dot:s.t, cid:s.cid}); }
    if (STATUS[s.t].ctrl) skip = s.t;
  }
  u.status.forEach(s => s.n--); u.status = u.status.filter(s => s.n > 0);
  if (u.regen && u.alive) healUnit(b, u, u.maxHp * u.regen);
  const egide = u.side === 'enemy' && u.boss && b.egide;
  if (egide && egide.armada && u.alive && !skip){
    egide.cargas--; egide.armada = false; egide.ativa = true;
  }
  if (u.side === 'enemy' && u.boss){ b.chefeTurnos = (b.chefeTurnos || 0) + 1; if (u.mec && u.alive) mecanicaChefe(b, u); if (u.tita) titaVez(b); }   /* v0.24: painel e vez do titã */
  refresh(b, u);
  try {
    if (!u.alive){ await sleep(b, 300); return; }
    if (skip){ if (!b.fast) fxNum(b, u, STATUS[skip].n + '!', 'st', ELEM[STATUS[skip].el].c); await sleep(b, 500); return; }
    /* habilidade ativa (Nv 30): sozinha no AUTO; no manual, quando o jogador a deixou "armada" */
    if (u.ativa && u.cdAtiva > 0) u.cdAtiva--;
    if (u.ativa && u.cdAtiva <= 0 && (b.auto || b.fast || u.ativaArmada)){ u.ativaArmada = false; u.cdAtiva = u.ativa.ef.cd; refresh(b, u); await usarAtiva(b, u); }
    else await normalAction(b, u);
    if (u.alive && u.energy >= 100 && foesOf(b,u).length && (u.side === 'enemy' || b.auto)) await special(b, u);
  } finally {
    if (egide && egide.ativa){ egide.ativa = false; if (!b.fast && !b.cancel) titaAtualizar(b); }
    if (!b.fast && u.dom) u.dom.classList.remove('acting');
  }
}

async function normalAction(b, u){
  const foes = foesOf(b, u); if (!foes.length) return;
  if (u.kind === 'heal'){
    const hurt = alliesOf(b, u).filter(a => a.hp / a.maxHp < .75).sort((x,y) => x.hp/x.maxHp - y.hp/y.maxHp);
    if (hurt.length){
      await shoot(b, u, hurt[0], 'heal', () => healUnit(b, hurt[0], eff(u,'atk') * 1.6 * (u.curaMult || 1)));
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

/* habilidade ativa da classe (js/core/habilidades.js) */
async function usarAtiva(b, u){
  const foes = foesOf(b, u), allies = alliesOf(b, u); if (!foes.length) return;
  const ec = ELEM[u.elem].c;
  if (!b.fast){ fxNum(b, u, u.ativa.n, 'st hab-nome', ec); somUnidade(u, 'ativa'); }
  switch (u.cls){
    case 'tanque': {
      const ex = u.status.find(s => s.t === 'provocar'); if (ex) ex.n = Math.max(ex.n, 2); else u.status.push({t:'provocar', n:2});
      u.shield += Math.round(u.maxHp * .15);
      if (!b.fast){ if (u.sp) u.sp.acao('habilidade'); fxBurst(b, center(b, u), '#7fd3ff', 130); som('escudo'); }
      refresh(b, u); await sleep(b, 550); if (u.sp) u.sp.acao('idle'); break; }
    case 'guerreiro': { const t = frontTarget(foes); await lunge(b, u, t, () => hit(b, u, t, 1.8, .6), true); break; }
    case 'assassino': { const t = [...foes].sort((x, y) => x.hp - y.hp)[0]; await lunge(b, u, t, () => hit(b, u, t, 1.6, .4, true), true, true); break; }
    case 'arqueiro': { const ts = [...foes].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp).slice(0, 2); await volley(b, u, ts, 'arrow', t => hit(b, u, t, 1.3, .3)); break; }
    case 'mago': {
      if (!b.fast){ if (u.sp) u.sp.acao('habilidade'); fxWave(b, 'enemy', ec); som('magia'); }
      await sleep(b, 320); foes.forEach(t => { if (!b.fast) fxBurst(b, center(b, t), ec, 110); hit(b, u, t, .7, .45); }); await sleep(b, 380); if (u.sp) u.sp.acao('idle'); break; }
    case 'curandeiro': {
      if (!b.fast){ if (u.sp) u.sp.acao('habilidade'); fxWave(b, 'hero', '#9cf0a8'); }
      await sleep(b, 260); allies.forEach(a => healUnit(b, a, eff(u, 'atk') * .9 * (u.curaMult || 1))); await sleep(b, 380); if (u.sp) u.sp.acao('idle'); break; }
  }
  gainE(b, u, 15);
}
/* a potência do especial cresce com as estrelas (u.hab) */
async function special(b, u){
  u.emEspecial = u.side === 'hero';
  /* luz de palco (só visual): o fundo escurece e os aliados de quem lança esmaecem; os alvos continuam legíveis */
  const palco = !b.fast && !u.colosso && u.dom && typeof $ === 'function' ? $('s-batalha') : null;
  if (palco){ palco.classList.add('palco', 'palco-' + u.side); u.dom.classList.add('lanca'); }
  try { await specialCore(b, u); }
  finally { u.emEspecial = false; if (palco){ palco.classList.remove('palco', 'palco-hero', 'palco-enemy'); if (u.dom) u.dom.classList.remove('lanca'); } }
}
async function specialCore(b, u){
  u.energy = 0; refresh(b, u);
  const skill = u.side === 'hero' ? heroSkill(u.cid) : u.boss ? SKILLS.boss : u.kind === 'ranged' ? SKILLS.ranged : SKILLS.enemy;
  b.stats.specials++;
  await cutIn(b, u, skill);
  const foes = foesOf(b, u), allies = alliesOf(b, u);
  if (!foes.length) return;
  const ec = ELEM[u.elem].c;
  if (u.side === 'enemy'){
    if (u.boss){
      if (u.colosso) await titaEspecial(b, u, foes, skill);   /* v0.25: o golpe do titã em câmera lenta; dano igual */
      else { if (!b.fast){ fxQuake(b); fxWave(b, 'hero', ec); } await sleep(b, 350); }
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
  { const ms = typeof assinaturaEspecial === 'function' ? assinaturaEspecial(b, u, foes, allies) : 0; if (ms) await sleep(b, ms); }   /* r2: assinatura do mítico (só visual) */
  if (C(u.cid).art === 'hades'){ /* Julgamento do Submundo: atinge todos os inimigos */
    if (u.sp) u.sp.acao('habilidade');
    if (!b.fast){ fxQuake(b); fxWave(b, 'enemy', '#C51F36'); fxSelo(b); som('sombra'); }
    await sleep(b, 420);
    if (u.sp) u.sp.acao('impacto');
    foes.forEach(t => { if (!b.fast){ fxBurst(b, center(b, t), '#c8405a', 150); if (u.sp) fxCorteArte(b, t, true); } hit(b, u, t, 1.75, .7); });
    if (!b.fast) fxWave(b, 'enemy', '#FF3D39');
    await sleep(b, 450);
    if (u.sp) u.sp.acao('idle');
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
      allies.forEach(a => { a.status = a.status.filter(s => STATUS[s.t].buff); healUnit(b, a, eff(u,'atk') * 1.9 * (u.curaMult || 1)); });
      await sleep(b, 450); break;
  }
}

/* ---------- mecânicas de chefe (Caçada aos Titãs; reaproveitáveis) ---------- */
const CICLO_RESIST = ['fogo', 'agua', 'terra', 'sombra', 'luz', 'gelo', 'natureza', 'metal'];
/* v0.26: mecânicas dos titãs novos (valores PROVISÓRIOS, aguardam aprovação do usuário)
   agarrar (Kraken): a cada `cada` turnos do titã, os `n` heróis de maior ataque perdem a próxima vez.
   ninhada (Equidna): choca `n` crias no 1º turno e a cada `cada`; com cria viva, o dano nela é × `reduz`.
   erupcao (Encélado): a cada `cada` turnos, queimadura em toda a equipe (`queima` × ataque por turno, `turnos` turnos). */
const TITA_MEC = {
  agarrar:{cada:3, n:2},
  ninhada:{cada:4, n:2, reduz:.5, pool:['lobo', 'harpia']},
  erupcao:{cada:2, queima:.15, turnos:2},
};
const ninhadaViva = b => b.enemies.some(e => e.alive && e.cria);
/* crias do titã nas posições livres (Tifão e Equidna) */
function chocarCrias(b, u, o){
  const livres = [0, 1, 2, 3, 5].filter(p => !b.enemies.some(e => e.alive && e.pos === p)).slice(0, o.n || 2);
  if (!livres.length) return [];
  const novos = buildEnemies(livres.map((pos, i) => { const g = gerarInimigos({nivel:Math.max(1, (u.nivel || 20) - 6), n:1, pool:o.pool, seed:u.mecN * 13 + i})[0]; g.pos = pos; g.name = o.nome; return g; }));
  if (o.cria) novos.forEach(n => { n.cria = true; });
  b.enemies = b.enemies.filter(e => e.alive).concat(novos);
  if (!b.fast){ fxNum(b, u, o.aviso, 'st', o.cor); novos.forEach(n => { const d = placeUnit(b, n); d.animate([{opacity:0, transform:'translate(-50%,-100%) scale(.4)'}, {opacity:1, transform:'translate(-50%,-100%)'}], {duration:450, easing:'ease-out'}); }); renderTurnbar(b); }
  return novos;
}
function mecanicaChefe(b, u){
  u.mecN = (u.mecN || 0) + 1;
  if (u.mec === 'regen'){ healUnit(b, u, u.maxHp * .03); }
  else if (u.mec === 'furia' && !u.furia && u.hp < u.maxHp * .5){ u.furia = true; u.atk = Math.round(u.atk * 1.35); if (!b.fast){ fxNum(b, u, 'Fúria!', 'st', '#ff5a4a'); fxWave(b, 'enemy', '#ff3a2a'); } }
  else if (u.mec === 'invocar' && u.mecN % 3 === 0) chocarCrias(b, u, {n:2, pool:['harpia', 'lamina'], nome:'Cria das Serpentes', aviso:'Invocação!', cor:'#9cf0a8'});
  else if (u.mec === 'alternar'){ u.resistEl = CICLO_RESIST[u.mecN % CICLO_RESIST.length]; if (!b.fast) fxNum(b, u, 'Resiste: ' + ELEM[u.resistEl].n, 'st', ELEM[u.resistEl].c); }
  else if (u.mec === 'agarrar' && u.mecN % TITA_MEC.agarrar.cada === 0){
    const alvos = b.heroes.filter(h => h.alive).sort((x, y) => eff(y, 'atk') - eff(x, 'atk')).slice(0, TITA_MEC.agarrar.n);
    alvos.forEach(h => { const ex = h.status.find(s => s.t === 'agarrado'); if (ex) ex.n = 1; else h.status.push({t:'agarrado', n:1}); if (!b.fast) fxNum(b, h, 'Agarrado!', 'st', ELEM.agua.c); refresh(b, h); });
    if (!b.fast && alvos.length){ fxNum(b, u, 'Tentáculos!', 'st', '#5fd0e0'); fxWave(b, 'hero', '#2f8fb8'); }
  }
  else if (u.mec === 'ninhada' && (u.mecN - 1) % TITA_MEC.ninhada.cada === 0) chocarCrias(b, u, {n:TITA_MEC.ninhada.n, pool:TITA_MEC.ninhada.pool, nome:'Cria de Equidna', aviso:'Ninhada!', cor:'#c79bff', cria:true});
  else if (u.mec === 'erupcao' && u.mecN % TITA_MEC.erupcao.cada === 0){
    const E = TITA_MEC.erupcao, v = eff(u, 'atk') * E.queima;
    b.heroes.filter(h => h.alive).forEach(h => { const ex = h.status.find(s => s.t === 'queimadura'); if (ex){ ex.n = Math.max(ex.n, E.turnos); ex.v = Math.max(ex.v || 0, v); } else h.status.push({t:'queimadura', n:E.turnos, v}); if (!b.fast) fxNum(b, h, 'Queimadura', 'st', ELEM.fogo.c); refresh(b, h); });
    if (!b.fast){ fxNum(b, u, 'Erupção!', 'st', '#ff7a2a'); fxWave(b, 'hero', '#ff5a1a'); }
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
      if (b.actions === FURIA.desde + 1 && furiaAtiva(b) && !b.fast && typeof toast === 'function') (typeof fxIra === 'function' ? fxIra(b) : toast('Ira do Olimpo: o dano cresce a cada ação'));
      if (await endCheck(b)) return;
      if (b.limite && (b.chefeTurnos || 0) >= b.limite){ b.tempo = true; finish(b, false); return; }   /* Titãs: luta com tempo */
      if (b.actions > 500){   /* trava contra empate infinito; no AFK conta por onda e só reinicia a onda (antes encerrava o treino) */
        if (b.mode !== 'afk'){ b.tempo = true; finish(b, false); return; }   /* v1.34: o resultado diz Tempo esgotado */
        b.heroes.forEach(u => { u.alive = false; }); await endCheck(b); continue;
      }
      await sleep(b, 120);
    }
  } catch (e){ if (e !== 'cancel'){ console.error(e); if (!b.fast && typeof toast === 'function') toast('A luta encontrou um erro e foi encerrada.'); finish(b, false); } }
}
async function endCheck(b){
  const hAlive = b.heroes.some(u => u.alive), eAlive = b.enemies.some(u => u.alive);
  /* As crias não prolongam a caçada após a queda do titã. */
  if (b.ativ === 'titas' && b.enemies.some(u => u.boss && !u.alive)){ finish(b, hAlive); return true; }
  if (hAlive && eAlive) return false;
  if (b.mode === 'afk'){
    b.actions = 0;
    await sleep(b, 700);
    if (!hAlive){ b.heroes.forEach(u => { u.alive = true; u.hp = u.maxHp; u.status = []; u.energy = 20; if (!b.fast) u.dom.classList.remove('dead'); if (u.sp) u.sp.acao('reviver'); refresh(b, u); }); b.afkFails++; }
    else { b.wave++; b.heroes.forEach(u => { if (u.alive) healUnit(b, u, u.maxHp * .35); }); }
    b.enemies = buildEnemies(enemyWave(S.chapter, Math.max(1, S.stage), {wave:b.wave, noBoss:true, seed:b.wave * 17}));
    if (!b.fast){ spawnEnemies(b); renderAfkPanel(); }
    await sleep(b, 500);
    return false;
  }
  if (b.ondas && hAlive){   /* Defesa do Reino: próxima onda; a vida continua (cura leve) */
    b.wave++; b.actions = 0;
    if (b.wave >= b.ondas.max){ finish(b, true); return true; }
    await sleep(b, 600);
    b.heroes.forEach(u => { if (u.alive) healUnit(b, u, u.maxHp * b.ondas.cura); });
    b.enemies = buildEnemies(b.ondas.gerar(b.wave));
    if (!b.fast){ spawnEnemies(b); const t = $('bTitle'); if (t) t.innerHTML = `${b.ondas.rotulo} ${b.wave + 1}`; som('especial'); }
    await sleep(b, 400);
    return false;
  }
  finish(b, hAlive);
  return true;
}
function finish(b, win){
  if (b.over) return;   /* resultado já fechado: onEnd/recompensas uma única vez */
  b.over = true;
  const hp = b.heroes.reduce((a,u) => a + u.hp, 0) / b.heroes.reduce((a,u) => a + u.maxHp, 0);
  const deaths = b.heroes.filter(u => !u.alive).length;
  const conds = [win && hp >= .3, win && hp > .6, win && deaths === 0];
  const chefe = b.enemies.find(u => u.boss);
  const res = {win, hp, deaths, conds, stars:conds.filter(Boolean).length, actions:b.actions, stats:b.stats,
    /* v0.10 (atividades): vida final por personagem, baixas, ondas, inimigos derrotados e dano no chefe */
    hpFinal:Object.fromEntries(b.heroes.map(u => [u.cid, u.alive ? u.hp / u.maxHp : 0])), mortos:b.heroes.filter(u => !u.alive).map(u => u.cid),
    turnosChefe:b.chefeTurnos, vidaChefe:chefe && chefe.maxHp, ondas:b.wave, derrotados:b.stats.derrotados || 0, danoChefe:b.stats.danoChefe || 0, fracChefe:chefe ? (b.stats.danoChefe || 0) / chefe.maxHp : 0, tempo:!!b.tempo};
  b.result = res;
  /* v0.17.1 (§07): quem venceu comemora no corpo (só visual, depois do resultado já calculado) */
  if (!b.fast) (win ? b.heroes : b.enemies).forEach(u => { if (u.alive && u.sp) u.sp.acao('vitoria'); });
  if (!b.fast && win && typeof $ === 'function' && $('s-batalha')) $('s-batalha').classList.add('vence');   /* sai no próximo openBattle (P8) */
  if (typeof protagonistaPosLuta === 'function') res.maestria = protagonistaPosLuta(b, win);   /* XP das maestrias (etapa D) */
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
    heroes:buildHeroes({equipe:o.equipe, stats:o.stats, hp:o.hp, excluir:o.excluir, mods:o.mods}),
    enemies:buildEnemies(o.inimigos || enemyWave(o.chapter, o.stage, o.opt || {})), queue:[], actions:0, wave:0, afkFails:0,
    stats:{dealt:0, taken:0, specials:0}, onEnd:o.onEnd, title:o.title, paused:false, cancel:false, over:false,
    mods:o.mods || null, ondas:o.ondas || null, limite:o.limite || 0, chefeTurnos:0, ativ:o.ativ || null, onAbandon:o.onAbandon || null};
  if (b.ativ === 'titas') b.egide = {cargas:EGIDE.cargas, armada:false, ativa:false};
  return b;
}
