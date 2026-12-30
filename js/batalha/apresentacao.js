/* =========================================================
   APRESENTAÇÃO DA BATALHA
   ========================================================= */
function openBattle(o){
  if (BT) closeBattle();
  const b = newBattle(o);
  BT = b; b.colosso = o.colosso || null;   /* v0.25: Caçada com titã de verdade (js/batalha/tita.js) */
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const scr = $('s-batalha'); scr.classList.add('on');
  scr.classList.toggle('afk', o.mode === 'afk'); scr.classList.toggle('retrato', telaRetrato());
  /* v0.11.1: arena pintada própria (chão contínuo onde as duas equipes ficam de pé): por modo da Central
     (arenas/<modo>) ou por capítulo da história (arenas/historia1|2). Sem ela: arte do modo ou o cenário em CSS. */
  const A = typeof ASSETS_IMG === 'object' ? ASSETS_IMG : {}, modo = o.fundo && o.fundo.startsWith('atividades/') ? o.fundo.slice(11) : null;
  const arena = modo ? A['arenas/' + modo] : !o.fundo ? A['arenas/historia' + Math.min(2, Math.max(1, o.chapter || 1))] : null;
  const bg = $('bfBg'), arte = arena || (o.fundo && A[o.fundo]);
  /* v0.11.1: uma trilha para cada modo; na história, chefe tem tema próprio */
  const TRILHA_MODO = {equipe:'provacao', forja:'forja', ascensao:'ascensao', torre:'torre', defesa:'defesa', ruinas:'ruinas', fendas:'fendas', infinito:'infinito', guardioes:'guardioes', titas:'titas'};
  scr.dataset.musica = modo ? (TRILHA_MODO[modo] || 'combate') : b.enemies.some(e => e.boss) ? 'chefe' : 'combate';
  bg.className = 'bf-bg ' + (arena ? 'arte arena' : arte ? 'arte' : 'ch' + Math.min(2, o.chapter || 1));
  bg.style.backgroundImage = arte ? `url(${arte})` : '';
  $('bTitle').innerHTML = o.title;
  $('bBonus').innerHTML = `<span class="bon">⛨ ${curForm().n}</span>` + (bonusText(teamBonus(o.equipe || S.team)) || '<span class="bon">Sem bônus elemental</span>')
    + (b.mods ? modsTexto(b.mods) : '');
  $('bResult').classList.remove('on');
  $('bAuto').classList.toggle('on', b.auto); $('bAuto').style.display = o.mode === 'afk' ? 'none' : '';
  $('bSpeed').textContent = b.speed + 'x';
  if ($('bResolver')) $('bResolver').style.display = podeResolverAgora(b) ? '' : 'none';   /* v1.31 */
  if (typeof colossoPreparar === 'function') colossoPreparar(b);   /* antes do campo: as posições dependem da pintura */
  buildField(b); buildCards(b); renderTurnbar(b);
  scr.classList.remove('palco', 'palco-hero', 'palco-enemy', 'golpe-final', 'vence', 'ira');   /* P7, P9, P10: nada preso da luta anterior */
  if (!b.fast && !b.colosso && !fxCalmo()){ [...b.heroes, ...b.enemies].forEach(u => u.dom && u.dom.classList.add('entrando')); setTimeout(() => entradaCampo(b), 3200); }   /* rede de segurança */
  if (typeof titaMontar === 'function') titaMontar(b);   /* v0.24: painel do titã (só na Caçada; fora dela remove o anterior) */
  SOM.prepararVozes(b.heroes.map(h => h.cid));
  if (o.mode === 'afk') renderAfkPanel();
  if (typeof Palco3D === 'object') Palco3D.abrir(b, o);   /* v1.50: o palco 3D entra quando estiver pronto; a luta não espera */
  intro(b, o.abertura).then(() => battleLoop(b));
  return b;
}
/* v0.23.1: na história, a abertura diz onde a luta acontece; na fase de chefe, anuncia o chefe com o marco da
   região (fica mais tempo na tela). Os outros modos seguem com o "Batalha!" de sempre. */
/* v0.24: espera a tela ficar fluida (dois quadros seguidos rápidos). A 1ª luta monta figuras e sons e prepara o
   desenho no 1º quadro, travando a página; a animação da abertura corria "durante" a trava e, quando a tela
   voltava, já tinha acabado (o jogador não via a abertura). Aba escondida (sem quadros): segue sem esperar. */
const QUADRO_LIVRE = {ms:150, max:2500};
const quadroLivre = () => new Promise(res => {
  let t0 = 0, ant = 0, bons = 0, feito = false; const r = () => { feito = true; res(); };
  const f = t => { if (feito) return; t0 = t0 || t;   /* a espera máxima conta a partir do 1º quadro desenhado */
    bons = ant && t - ant < QUADRO_LIVRE.ms ? bons + 1 : 0; ant = t; if (bons >= 2 || t - t0 > QUADRO_LIVRE.max) r(); else requestAnimationFrame(f); };
  requestAnimationFrame(f);
  const esc = () => { if (feito) return; if (document.hidden) r(); else setTimeout(esc, 400); }; setTimeout(esc, 400);
});
async function intro(b, ab){
  if (b.mode !== 'afk' && typeof titaIntro === 'function' && titaDe(b)) return titaIntro(b);   /* v0.24: Caçada Elemental */
  const el = $('bIntro'), chefe = ab && ab.marco && b.enemies.find(e => e.boss);
  el.className = ab ? 'hist' + (chefe ? ' chefe' : '') : '';
  el.innerHTML = b.mode === 'afk' ? '<b>Treino AFK</b><small>A equipe luta automaticamente</small>'
    : chefe ? `<small class="bi-k">Chefe da região · ${ab.k.split(' · ').pop()}</small><b>${chefe.name}</b><p class="bi-marco">${ab.marco}</p>`
    : ab ? `<small class="bi-k">${ab.k}</small><b>${ab.t}</b><i class="bi-orn"></i>`
    : `<b>Batalha!</b><small>${b.title.replace(/<[^>]+>/g,'')}</small>`;
  await quadroLivre(); if (b.cancel || BT !== b) return;
  b.chefeIntro = !!chefe;   /* r11: o chefe pousa quando a faixa com o nome dele fecha */
  entradaCampo(b);
  void el.offsetWidth; el.classList.add('on');
  try { await sleep(b, chefe ? 2300 : 1100); } catch(e){}
}
function closeBattle(){
  if (BT){
    BT.cancel = true; clearTimeout(BT.titaRecT);
    if (BT.colosso) colossoSoltar();
    if (BT.p3) BT.p3.fechar();
    if (BT.tok && !BT.over && S.atividades.lutas[BT.tok]){ delete S.atividades.lutas[BT.tok]; save(); }
    BT = null;
  }
  $('s-batalha').classList.remove('on');
}
/* v0.11.1: celular em pé muda o arranjo (inimigos em cima, heróis embaixo); girar o aparelho reorganiza na hora */
const telaRetrato = () => innerHeight > innerWidth * 1.08;
function zOf(u){ return Math.round(posTela(u, telaRetrato()).y); }
function arrumarCampo(){
  const scr = $('s-batalha'), r = telaRetrato();
  scr.classList.toggle('retrato', r);
  if (!BT) return;
  if (BT.colosso && typeof colossoLayout === 'function') colossoLayout(BT);
  [...BT.heroes, ...BT.enemies].forEach(u => { if (!u.dom) return; const p = posTela(u, r); u.dom.style.left = p.x + '%'; u.dom.style.top = p.y + '%'; u.dom.style.zIndex = zOf(u); u.dom.style.setProperty('--pz', p.pz || (r ? pzRetrato(p.y) : 1)); });
  if (BT.p3) BT.p3.arrumar();
}
addEventListener('resize', () => { if ($('s-batalha') && $('s-batalha').classList.contains('on')) arrumarCampo(); });
function unitHTML(u){
  if (u.colosso) return `<div class="u-body"></div><div class="u-bars"><div class="u-name">${u.name}</div><div class="u-hp"><b></b><i></i><s></s></div><div class="u-en"><i></i></div><div class="u-st"></div></div>`;   /* v0.25: o titã é a pintura; aqui só a área do alvo */
  const sp = typeof sprite2dChave === 'function' && sprite2dChave(u);
  return `<div class="u-plat"></div><div class="u-body">${sp ? `<canvas class="sp2d" data-sp="${sp}"></canvas>` : unitSVG(u)}</div>
    <div class="u-bars"><div class="u-name">${u.name}</div><div class="u-hp"><b></b><i></i><s></s></div><div class="u-en"><i></i></div><div class="u-st"></div></div>`;
}
function placeUnit(b, u){
  u.flancoAFK=b.mode==='afk';
  if (b.colosso && !u.cpos && typeof colossoLayout === 'function') colossoLayout(b);   /* crias que surgem no meio da Caçada */
  const p = posTela(u, telaRetrato());
  const d = document.createElement('div');
  d.className = `unit side-${u.side}${u.boss ? ' boss' : ''}${u.colosso ? ' colosso' : ''}`;
  d.style.left = p.x + '%'; d.style.top = p.y + '%'; d.style.zIndex = zOf(u); d.style.setProperty('--pz', p.pz || (telaRetrato() ? pzRetrato(p.y) : 1));
  if (u.ctam){ d.style.setProperty('--tw', u.ctam[0].toFixed(0) + 'px'); d.style.setProperty('--th', u.ctam[1].toFixed(0) + 'px'); }
  d.style.setProperty('--ec', ELEM[u.elem].c);
  d.innerHTML = unitHTML(u);
  u.dom = d; u.bd = d.querySelector('.u-body');
  $('field').appendChild(d);
  const cv = d.querySelector('canvas.sp2d');
  u.sp = null;
  if (cv){
    const def = SPRITES_2D[cv.dataset.sp];
    d.classList.add('u2d');
    if (u.side === 'enemy'){   /* inimigo pintado: tamanho pela altura da figura (herói ≈ 300) e caixa própria */
      const cx = sprite2dCaixa(def), W = cx[2] - cx[0], H = sprite2dAltura(def), alt = (def.alt || 280) * (u.boss ? (b.limite ? 1.25 : .85) : 1);   /* titã (Caçada) fica colossal */
      d.classList.add('u2d-ini'); d.style.width = `calc(var(--ini-base) * ${(1.185 * alt / 300 * W / H).toFixed(3)} * var(--tita-k, 1))`;   /* v0.24: --tita-k = titã maior no celular em pé */
      cv.style.aspectRatio = `${W} / ${cx[3] - cx[1]}`; cv.style.marginBottom = `${(-cx[3] / W * 100).toFixed(2)}%`;
    } else {   /* herói pintado: a largura da unidade vale 600 px de textura; caixa mais larga transborda centrada (a capa não é cortada) */
      const cx = sprite2dCaixa(def), W = cx[2] - cx[0];
      cv.style.width = `${(W / 6).toFixed(3)}%`; cv.style.marginLeft = `${((cx[0] + 300) / 6).toFixed(3)}%`;
      cv.style.aspectRatio = `${W} / ${cx[3] - cx[1]}`; cv.style.marginBottom = `${(-cx[3] / 6).toFixed(3)}%`;
    }
    u.sp = SP2D.montar(cv, cv.dataset.sp, {flip:u.side === 'enemy' && !def.olhaEsquerda, inimigo:u.side === 'enemy'});
    ['vfx/hades-corte', 'vfx/hades-impacto', 'vfx/hades-selo-julgamento'].forEach(vfxAlfa);   /* prepara os efeitos */
    if (u.side === 'hero'){ const e = u.elem, c = ELEM[e].c; [VFX_ELEM.corte(e), VFX_ELEM.impacto(e), ['vfx/neutro-flecha', c], ['vfx/neutro-explosao', c]].forEach(k => vfxSrc(k[0], k[1])); }
    if (u.side === 'hero' && C(u.cid).art === 'poseidon'){ vfxAlfa('vfx/agua-mare'); vfxSrc('vfx/neutro-escudo', ELEM.agua.c); }   /* r2: assinatura da maré */
    if (u.side === 'hero' && C(u.cid).art === 'thalassa') vfxAlfa('vfx/agua-redemoinho');   /* r3 */
  }
  if (palco(b)) b.p3.entrar(u);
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
  if (palco(b)) b.p3.limpar();
  b.enemies.forEach((u,i) => { const d = placeUnit(b, u); d.animate([{opacity:0, transform:'translate(-50%,-100%) translateX(120px)'},{opacity:1, transform:'translate(-50%,-100%)'}], {duration:500, delay:i*70, easing:'ease-out', fill:'backwards'}); });
  renderTurnbar(b);
}
function buildCards(b){
  const box = $('bCards'); box.innerHTML = '';
  const ro = {frente:0, meio:1, tras:2};
  [...b.heroes].sort((x,y) => ro[x.row] - ro[y.row] || x.pos - y.pos).forEach(u => {
    const c = document.createElement('button');
    c.className = 'bcard'; c.style.setProperty('--ec', ELEM[u.elem].c);
    /* v0.11.1: barra de habilidades (passivas acesas quando liberadas; a ativa mostra a recarga e pode ser "armada") */
    const barra = (u.habs || []).filter(h => !['basico', 'especial'].includes(h.id)).map(h =>
      `<i class="bh bh-${h.id} ${h.livre ? 'on' : 'off'}" title="${h.tipo} · ${h.n}${h.livre ? ' — ' + h.d : ' (libera em ' + h.req + ')'}"${h.id === 'ativa' && h.livre ? ' data-ativa="1"' : ''}>${habIcone(h, u.cid, 13)}${h.id === 'ativa' ? '<b></b>' : ''}</i>`).join('');
    c.innerHTML = `<div class="bc-face">${unitSVG(u, true)}</div><div class="bc-info"><b>${u.name}</b><div class="bc-hp"><i></i></div><div class="bc-en"><i></i></div><small>${heroSkill(u.cid)}</small>${barra ? `<div class="bc-habs">${barra}</div>` : ''}</div>`;
    /* no celular não há "passar o mouse": tocar numa passiva mostra o que ela faz */
    c.querySelectorAll('.bh:not([data-ativa])').forEach((el, i) => { el.onclick = ev => { ev.stopPropagation(); el.title && toast(el.title); }; });
    const ativaEl = c.querySelector('[data-ativa]');
    if (ativaEl) ativaEl.onclick = ev => { ev.stopPropagation(); if (b.over || !u.alive || u.cdAtiva > 0) return; u.ativaArmada = !u.ativaArmada; refresh(b, u); if (u.ativaArmada) toast(`${u.name}: ${u.ativa.n} no próximo turno`); };
    c.onclick = () => {
      if (!b.over && u.alive && u.energy >= 100 && !b.queue.includes(u)){ b.queue.push(u); c.classList.add('queued'); }
    };
    u.card = c; box.appendChild(c); refresh(b, u);
  });
}
const ST_CORPO = ['queimadura', 'veneno', 'maldicao', 'ofuscado', 'congelado', 'petrificado', 'agarrado'];
/* r13: um desenho por efeito (antes era o emblema do elemento) e paleta mitológica, sem verde nem azul de aplicativo */
const STATUS_COR = {queimadura:'#e8743a', veneno:'#a3b03c', congelado:'#d8eaf0', petrificado:'#b3a58e', encharcado:'#9fb3ad', fratura:'#c08a4a',
  ofuscado:'#f2d47a', maldicao:'#a874e0', provocar:'#d0603e', agarrado:'#8a9e88'};
const STATUS_ICO = {
  queimadura:'<path fill="currentColor" stroke="none" d="M0-7c2 3 5 4 5 8a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 1 2 1 3 1-1 2-3 2-5z"/>',
  veneno:'<path fill="currentColor" stroke="none" d="M0-7C3-3 5-1 5 2a5 5 0 0 1-10 0c0-3 2-5 5-9z"/><path stroke="#160c0c" d="M-1.6 1v2.4M1.6 1v2.4"/>',
  congelado:'<path d="M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5M-1.8-5.4L0-3.6 1.8-5.4M-1.8 5.4L0 3.6 1.8 5.4"/>',
  petrificado:'<path fill="currentColor" stroke="none" d="M-5-3L0-7 5-3 4 5-4 5z"/><path stroke="#160c0c" d="M0-5L-1-1 1.5 1.5-.5 4.5"/>',
  encharcado:'<path d="M-6-2q1.5-2 3 0t3 0 3 0 3 0M-6 3q1.5-2 3 0t3 0 3 0 3 0"/>',
  fratura:'<path d="M0-7L6-4V1C6 4 3 6 0 7-3 6-6 4-6 1V-4z"/><path d="M0-7L-1-2 2 1-1 7"/>',
  ofuscado:'<circle r="2.8" fill="currentColor" stroke="none"/><path d="M0-7v2M0 5v2M-7 0h2M5 0h2M-5-5l1.4 1.4M3.6 3.6L5 5M-5 5l1.4-1.4M3.6-3.6L5-5"/>',
  maldicao:'<path d="M-7 0Q0-7 7 0Q0 7-7 0z"/><circle r="2.2" fill="currentColor" stroke="none"/>',
  provocar:'<path d="M-6-6L6 6M6-6L-6 6M-6-6h2.5M-6-6v2.5M6-6h-2.5M6-6v2.5"/>',
  agarrado:'<path d="M-5 6C-5 0 5 2 4-3C3-7-3-6-2-2"/>',
  escudo:'<path fill="currentColor" stroke="none" d="M0-7L6-4.5V0C6 4 3 6 0 7-3 6-6 4-6 0V-4.5z"/>',
};
const statusIcone = t => STATUS_ICO[t] ? `<svg viewBox="-8 -8 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${STATUS_ICO[t]}</svg>` : '';
function refresh(b, u){
  if (b.fast || !u.dom) return;
  const pct = Math.max(0, u.hp / u.maxHp * 100);
  if (u.sp && u.sp.ferido) u.sp.ferido(u.alive && pct < 30);   /* r2: postura de ferido abaixo de 30% */
  u.dom.querySelector('.u-hp i').style.width = pct + '%';
  { const rb = u.dom.querySelector('.u-hp b'); if (rb) rb.style.width = pct + '%'; }   /* rastro: escorre depois (CSS) */
  u.dom.querySelector('.u-hp s').style.width = Math.min(100, u.shield / u.maxHp * 100) + '%';
  u.dom.querySelector('.u-en i').style.width = u.energy + '%';
  u.dom.classList.toggle('full', u.energy >= 100);
  u.dom.classList.toggle('shielded', u.shield > 0);
  u.dom.classList.toggle('taunt', has(u,'provocar'));
  u.dom.querySelector('.u-st').innerHTML = (u.shield > 0 ? `<span class="esc" title="Escudo" style="--sc:#e8d6a0">${statusIcone('escudo')}</span>` : '')   /* r13: o escudo também aparece entre os estados */
    + u.status.map(s => `<span class="${STATUS[s.t].ctrl ? 'ctrl' : ''}" title="${STATUS[s.t].n}" style="--sc:${STATUS_COR[s.t] || ELEM[STATUS[s.t].el].c}">${statusIcone(s.t) || emblemIcon(STATUS[s.t].el, 11)}<i${s.n === 1 ? ' class="ult"' : ''}>${s.n}</i></span>`).join('');
  /* r2: status no corpo (tinta e brilho por efeito, no CSS). Nos de controle a figura PARA (gelo, pedra, tentáculos) e volta ao soltar ou cair */
  ST_CORPO.forEach(k => u.dom.classList.toggle('st-' + k, u.status.some(s => s.t === k)));
  { const preso = u.alive && u.status.some(s => STATUS[s.t] && STATUS[s.t].ctrl); if (u.sp && u.sp.degelar && preso !== !!u.stPreso){ u.stPreso = preso; if (preso) u.sp.congelar(36e5); else u.sp.degelar(); } }
  if (palco(b)) b.p3.status(u);
  if (u.tita) titaAtualizar(b);
  if (u.card){
    u.card.querySelector('.bc-hp i').style.width = pct + '%';
    u.card.querySelector('.bc-en i').style.width = u.energy + '%';
    u.card.classList.toggle('ready', u.alive && u.energy >= 100);
    u.card.classList.toggle('dead', !u.alive);
    if (u.energy < 100) u.card.classList.remove('queued');
    const at = u.ativa && u.card.querySelector('.bh-ativa');
    if (at){ const cd = Math.max(0, u.cdAtiva || 0); at.classList.toggle('pronta', cd <= 0 && u.alive); at.classList.toggle('armada', !!u.ativaArmada); at.querySelector('b').textContent = cd > 0 ? cd : ''; }
  }
}
function renderTurnbar(b){
  const tb = $('turnbar'); if (!tb) return;
  tb.innerHTML = previewOrder(b, 8).map((u,i) => `<div class="tb-i tb-${u.side}${i === 0 ? ' now' : i === 1 ? ' prox' : ''}" style="--i:${i}">${u.colosso && b.colosso ? `<img src="assets/elementais/${b.colosso.cena}-mini.webp" alt="">` : unitSVG(u, true)}</div>`).join('');   /* r13: atual, próximo e a fila esmaecendo */
}

/* ---------- efeitos ---------- */
function anim(b, el, kf, ms, easing = 'ease', extra = {}){ return el.animate(kf, Object.assign({duration:ms / b.speed, easing, fill:'forwards'}, extra)); }
function center(b, u){
  if (u.fxPonto) return u.fxPonto;   /* v0.25: golpe num ponto do corpo do titã */
  const r = u.bd.getBoundingClientRect(), f = $('field').getBoundingClientRect();
  return {x:r.left - f.left + r.width / 2, y:r.top - f.top + r.height * .5, w:r.width, h:r.height};
}
function fxEl(cls, x, y, html = ''){
  const d = document.createElement('div'); d.className = 'fx-i ' + cls; d.style.left = x + 'px'; d.style.top = y + 'px'; d.innerHTML = html;
  $('fxl').appendChild(d); return d;
}
/* v0.11.1: rastro (cópia esmaecida do herói pintado) e tremor curto da arena */
const RASTRO_POOL = [];   /* no máximo 4 canvases guardados: antes eram 3 novos (até ~900×1200 px) a cada avanço */
function fxRastro(b, u){
  if (b.fast || !u.bd || fxCalmo()) return;
  const cv = u.bd.querySelector('canvas'); if (!cv || !cv.width) return;
  const f = $('field').getBoundingClientRect(), r = cv.getBoundingClientRect();
  const g = RASTRO_POOL.pop() || document.createElement('canvas'), gx = g.getContext('2d');
  /* C3PO B9: fantasma em meia resolução (mesmo tamanho na tela, metade do fill-rate) */
  const gw = Math.max(1, Math.round(cv.width / 2)), gh = Math.max(1, Math.round(cv.height / 2));
  if (g.width !== gw || g.height !== gh){ g.width = gw; g.height = gh; } else gx.clearRect(0, 0, g.width, g.height);
  try { gx.drawImage(cv, 0, 0, gw, gh); } catch (e){ return; }
  g.className = 'fx-i rastro'; g.style.cssText = `left:${r.left - f.left}px;top:${r.top - f.top}px;width:${r.width}px;height:${r.height}px;--ec:${ELEM[u.elem].c}`;
  $('fxl').appendChild(g);
  anim(b, g, [{opacity:.55}, {opacity:0}], 260, 'ease-out').finished.then(a => { a.cancel(); g.remove(); if (RASTRO_POOL.length < 4) RASTRO_POOL.push(g); });   /* cancel: o "fill" não fica preso no reuso */
}
/* efeitos reduzidos (opção do jogo) ou "reduzir movimento" do aparelho: o WAAPI não obedece à regra de CSS do 00-tokens-base */
const fxCalmo = () => !!(typeof S === 'object' && S.settings && S.settings.fxReduz) || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
/* tremor com decaimento (força ao quadrado) e empurrão no sentido do golpe (vx, vy = direção unitária); no celular em pé é vertical */
function fxTremor(b, v, vx = 0, vy = 0){
  if (palco(b)){ b.p3.tremer(v / 9); return; }
  if (b.fast || fxCalmo()) return; const f = $('field'), n = 6, kf = [];
  for (let i = 0; i < n; i++){ const k = (1 - i / n) ** 2, s = i % 2 ? -1 : 1;
    kf.push({transform:`translate(${(vx * .8 + s * .55) * v * k}px,${(vy * .8 + (i % 3 ? .35 : -.35)) * v * k}px)`}); }
  anim(b, f, kf.concat([{transform:'none'}]), 150 + v * 10, 'linear').finished.then(a => a.cancel && a.cancel());
}
/* hit-stop: segura o quadro do impacto (corpo pintado e animações em curso de quem bate e de quem apanha). Devolve os ms
   para quem chamou somar à espera. Só pausa animações "running": dar play numa terminada a faria recomeçar do início. */
function fxPausaImpacto(b, us, ms){
  if (b.fast || !ms) return 0;
  if (fxCalmo()) ms = Math.min(45, ms * .4);   /* C3PO: reduzido encurta o congelamento, não só o tremor */
  const d = ms / b.speed;
  requestAnimationFrame(() => us.forEach(x => {   /* depois do quadro em que a pose de impacto e o clarão já foram desenhados */
    if (!x || !x.bd) return;
    if (x.sp && x.sp.congelar) x.sp.congelar(d);
    const an = (x.bd.getAnimations ? x.bd.getAnimations() : []).filter(a => a.playState === 'running');
    an.forEach(a => a.pause()); setTimeout(() => an.forEach(a => { try { if (a.playState === 'paused') a.play(); } catch (e){} }), d);
  }));
  return ms;
}
/* r4: peso do ataque básico dos heróis: antecipação (recua e baixa o corpo) e pausa no impacto por classe. Só aparência. */
const PESO_BASICO = {
  tanque:{prep:230, recua:10, baixa:3, hs:70, avanco:300, volta:280},
  guerreiro:{prep:190, recua:8, baixa:2, hs:55, avanco:240, volta:230},
  assassino:{prep:120, recua:5, baixa:4, hs:40, avanco:165, volta:150},
  arqueiro:{prep:160, recua:9, baixa:2, hs:35, avanco:220, volta:210},
  mago:{prep:150, recua:7, baixa:1, hs:45, avanco:250, volta:240},
  curandeiro:{prep:140, recua:6, baixa:1, hs:40, avanco:250, volta:240},
};   /* C3PO (juiz): avanço/volta por classe e peso também à distância */
/* v1.50: com o palco 3D no ar, quem encena é js/batalha/palco3d.js; `movendo` diz quando ele pode entrar sem cortar um golpe no meio */
const palco = b => typeof palco3d === 'function' ? palco3d(b) : null;
const encena = async (b, f) => { b.movendo = (b.movendo || 0) + 1; try { return await f(); } finally { b.movendo--; } };
const lunge = (b, u, t, onHit, big, blink) => palco(b) ? b.p3.lunge(b, u, t, onHit, big, blink) : encena(b, () => lungeDom(b, u, t, onHit, big, blink));
async function lungeDom(b, u, t, onHit, big, blink){
  if (u.colosso) return titaGolpe(b, u, t, onHit, big);   /* v0.25: o titã golpeia o chão (vídeo + impacto) */
  if (b.fast){ onHit(); return; }
  const alvo = t.colosso && typeof colossoAlvo === 'function' ? colossoAlvo(b, u, t) : null;   /* herói salta até o corpo do titã */
  const a = center(b, u), z = alvo || center(b, t), dir = u.side === 'hero' ? 1 : -1;
  const dx = alvo ? z.x - a.x : z.x - a.x - dir * z.w * .55, dy = z.y - a.y;
  if (alvo) t.fxPonto = alvo;
  u.dom.style.zIndex = 500;
  const sp = u.sp;
  let a1;
  const pb = sp && u.side === 'hero' && !big && !blink && !fxCalmo() ? PESO_BASICO[u.cls] : null;   /* r4 */
  const r0 = pb ? `translate(${-dir * pb.recua}px,${pb.baixa}px)` : 'translate(0,0)';
  let pa = null;
  if (sp && !blink){   /* antecipação: a pose de preparo segura um instante antes do avanço */
    sp.acao('preparo', pb ? 2 : 1);   /* r4: 2 = segura a inclinação até o golpe */
    if (pb) pa = anim(b, u.bd, [{transform:'translate(0,0)'}, {transform:r0}], pb.prep * .8, 'cubic-bezier(.3,0,.2,1)');
    await sleep(b, big ? 260 : pb ? pb.prep : 150);
  }
  if (blink) som('esquiva'); else somUnidade(u, 'golpe');   /* v0.11.1: som da arma/criatura de cada personagem */
  if (blink){
    u.bd.style.opacity = 0; fxBurst(b, a, ELEM[u.elem].c, 70);
    a1 = anim(b, u.bd, [{transform:`translate(${dx}px,${dy}px)`}, {transform:`translate(${dx}px,${dy}px)`}], 60);
    await a1.finished; u.bd.style.opacity = 1; fxBurst(b, {x:a.x + dx, y:a.y + dy}, ELEM[u.elem].c, 70);
  } else {
    if(b.mode==='afk' && !S.settings.fxReduz){
      if(sp)sp.acao('avanco');
      const h=Math.min(38,Math.hypot(dx,dy)*.15);
      a1=anim(b,u.bd,[
        {transform:r0},
        {transform:`translate(${-dir*6}px,3px) rotate(${-dir*4}deg)`,offset:.16},
        {transform:`translate(${dx*.5}px,${dy*.5-h}px) rotate(${dir*7}deg)`,offset:.58},
        {transform:`translate(${dx}px,${dy}px)`}
      ],big?300:(pb?pb.avanco:240),'cubic-bezier(.4,0,.18,1)');
    }else a1 = anim(b, u.bd, [{transform:r0}, {transform:`translate(${dx * .15}px,${dy * .15 - 14}px) scale(1.04)`, offset:.35}, {transform:`translate(${dx}px,${dy}px)`}], big ? 300 : (pb ? pb.avanco : 240), 'cubic-bezier(.45,0,.75,.6)');
    if (sp) [.3, .55, .8].forEach(f => setTimeout(() => fxRastro(b, u), (big ? 300 : (pb ? pb.avanco : 240)) * f / b.speed));   /* v0.11.1: rastro no avanço (como no Hades/Poseidon) */
    await a1.finished;
  }
  if (sp) sp.acao('impacto');
  somUnidade(u, big ? 'forte' : 'acerto'); if (big) som('pesado', {intervalo:90});
  b.ultimoCrit = false; onHit();
  const hs = fxPausaImpacto(b, [u, t], (u.side === 'hero' ? (big ? 110 : pb ? pb.hs : 50) : (u.boss ? (big ? 70 : 45) : (big ? 55 : 25))) + (b.ultimoCrit ? 25 : 0));   /* C3PO frente C: crítico segura o quadro um pouco mais */   /* C3PO: massa do chefe também pesa */
  const ladoCorte = dir * (u.comboVis ? -1 : 1); u.comboVis = !u.comboVis;   /* C3PO: arco com direção, alternando 1-2 */
  if (!(sp && fxCorteArte(b, t, big, u.elem, ladoCorte))) fxSlash(b, t, ELEM[u.elem].c, big, ladoCorte);
  { const nd = Math.hypot(dx, dy) || 1; if (big) fxTremor(b, 7, dx / nd, dy / nd); else if (sp) fxTremor(b, 3, dx / nd, dy / nd); }
  if (big && u.side === 'hero' && !fxCalmo()){   /* r11: "soco" de câmera no golpe forte (scale, sem brigar com o tremor no transform) */
    const fc = $('field'); fc.style.transformOrigin = `${z.x.toFixed(0)}px ${z.y.toFixed(0)}px`;
    anim(b, fc, [{scale:'1'}, {scale:'1.035', offset:.25}, {scale:'1'}], 340, 'ease-out').finished.then(a => a.cancel());
  }
  t.fxPonto = null;
  await sleep(b, (big ? 320 : 200) + hs);
  if (sp) sp.acao('idle');
  const a2 = anim(b, u.bd, [{transform:`translate(${dx}px,${dy}px)`},
    ...(b.mode==='afk'&&!S.settings.fxReduz?[{transform:`translate(${dx*.55}px,${dy*.55-12}px)`, offset:.48}]:[]),
    {transform:'translate(0,0)'}], pb ? pb.volta : 230, 'ease-out');
  await a2.finished; a1.cancel(); a2.cancel(); if (pa) pa.cancel();
  u.dom.style.zIndex = zOf(u);
}
const shoot = (b, u, t, type, onHit) => palco(b) ? b.p3.shoot(b, u, t, type, onHit) : encena(b, () => shootDom(b, u, t, type, onHit));
async function shootDom(b, u, t, type, onHit){
  if (u.colosso) return titaGolpe(b, u, t, onHit);
  if (b.fast){ onHit(); return; }
  if (t.colosso && typeof colossoAlvo === 'function') t.fxPonto = colossoAlvo(b, u, t);
  const a = center(b, u), z = center(b, t);
  /* r4: antecipação do básico à distância (herói): o arqueiro puxa o arco e o conjurador junta a luz na mão */
  const pbTiro = PESO_BASICO[u.cls] || null;
  if (u.side === 'hero' && u.sp && type !== 'heal' && !fxCalmo()){
    if (type === 'arrow') u.sp.acao('preparo', 2);
    else { u.sp.acao('habilidade'); fxImpactoMagico(b, {x:a.x + a.w * .28, y:a.y - a.h * .12}, ELEM[u.elem].c, 30); }
    await sleep(b, pbTiro ? pbTiro.prep : (type === 'arrow' ? 140 : 120));   /* C3PO: antecipação por classe */
  }
  if (u.sp) u.sp.acao(type === 'arrow' ? 'impacto' : 'habilidade');   /* arqueiro: pose de disparo; mago/curandeiro: pose de conjurar */
  if (u.side === 'hero' && type !== 'heal') fxImpactoMagico(b, {x:a.x + a.w * .28, y:a.y - a.h * .12}, ELEM[u.elem].c, 46);   /* brilho na mão ao lançar */
  const recPx = pbTiro ? pbTiro.recua : 8;
  const rec = anim(b, u.bd, [{transform:'none'}, {transform:`translateX(${u.side === 'hero' ? -recPx : recPx}px)`}, {transform:'none'}], 220);
  await projectile(b, u, a, z, type);
  b.ultimoCrit = false; onHit();
  if (type !== 'heal') somUnidade(u, 'acerto', {intervalo:60});
  if (type !== 'arrow') fxImpactoMagico(b, z, type === 'heal' ? '#d6e08c' : ELEM[u.elem].c, 90);
  else { fxBurst(b, z, '#f3e3c0', 46); fxPausaImpacto(b, [t], (pbTiro ? pbTiro.hs : 30) + (b.ultimoCrit ? 20 : 0)); }   /* C3PO frente C: flecha crítica crava mais */   /* r2: a flecha crava; C3PO: pausa por classe */
  t.fxPonto = null;
  await sleep(b, 160); rec.cancel();
  if (u.sp) u.sp.acao('idle');
}
async function projectile(b, u, a, z, type){
  const ec = type === 'heal' ? '#d6e08c' : ELEM[u.elem].c;
  const ang = Math.atan2(z.y - a.y, z.x - a.x) * 180 / Math.PI;
  if (type === 'heal') som('cura', {intervalo:60}); else somUnidade(u, 'disparo', {intervalo:60});
  const p = fxEl('proj ' + type + (type === 'orb' ? ' el-' + u.elem : ''), a.x, a.y - (type === 'arrow' ? 10 : 30));
  p.style.setProperty('--ec', ec); p.style.setProperty('--ang', ang.toFixed(1) + 'deg');
  /* v0.11.1: flecha e esfera pintadas (efeitos brancos do Astra tingidos pela cor do elemento) */
  const pint = type === 'arrow' ? vfxSrc('vfx/neutro-flecha', ec) : type === 'orb' ? vfxSrc('vfx/neutro-explosao', ec) : null;
  if (pint){ p.classList.add('pint'); p.innerHTML = `<img src="${pint}" alt="">`; }
  if (type !== 'arrow' && !fxCalmo()) p.insertAdjacentHTML('beforeend', '<i class="cauda"></i>');   /* r2: rastro da magia */
  if (type === 'arrow') p.style.transform = `rotate(${ang}deg)`;
  const dx = z.x - a.x, dy = z.y - a.y + (type === 'arrow' ? 10 : 30);
  const distTiro = Math.hypot(dx, dy), arcoTiro = type === 'arrow' ? Math.max(18, Math.min(64, distTiro * .12)) : Math.max(14, Math.min(40, distTiro * .08));   /* C3PO: arco pela distância */
  const tr = type === 'arrow' ? r => `translate(${r * dx}px,${r * dy - Math.sin(r * Math.PI) * arcoTiro}px) rotate(${ang - 18 + r * 36}deg)` : r => `translate(${r * dx}px,${r * dy - Math.sin(r * Math.PI) * arcoTiro}px)`;
  const an = anim(b, p, [0, .25, .5, .75, 1].map(r => ({transform:tr(r)})), type === 'arrow' ? 300 : 380, type === 'arrow' ? 'linear' : 'cubic-bezier(.4,0,.9,.7)');
  await an.finished; p.remove();
}
const volley = (b, u, foes, type, onHit) => palco(b) ? b.p3.volley(b, u, foes, type, onHit) : encena(b, () => volleyDom(b, u, foes, type, onHit));
async function volleyDom(b, u, foes, type, onHit){
  if (b.fast){ foes.forEach(onHit); return; }
  const a = center(b, u);
  if (u.sp) u.sp.acao('habilidade');
  await Promise.all(foes.map((t,i) => new Promise(r => setTimeout(r, i * 70 / b.speed)).then(() => projectile(b, u, a, center(b, t), type)).then(() => { onHit(t); somUnidade(u, 'acerto', {intervalo:50}); if (type !== 'arrow') fxImpactoMagico(b, center(b, t), ELEM[u.elem].c, 100); else fxBurst(b, center(b, t), '#f3e3c0', 46); })));
  await sleep(b, 250);
  if (u.sp) u.sp.acao('idle');
}
/* números com peso: entram com estalo (passam do tamanho e assentam), seguram um instante e saem em arco para fora do campo.
   peso = fração da vida tirada (cresce até +45%); números seguidos no mesmo alvo se empilham; dano sofrido pelo herói em tom de sangue.
   Todos os quadros com a mesma lista de funções (translate % + translate px + scale + rotate), senão o WAAPI não interpola. */
function fxNum(b, u, txt, cls, color, peso = 0){
  const z = center(b, u), pilha = u.numPilha = (u.numPilha || 0) + 1;
  const lado = u.side === 'hero' ? -1 : 1, crit = cls.startsWith('crit'), dano = crit || cls === 'dmg';
  /* r5: no alto do campo o crítico nasce ao lado do corpo e desce um pouco: subindo, cobria a barra, o nome e os rótulos */
  const campo = $('field'), alto = !!campo && ((crit && (z.y - z.h * .5) < campo.clientHeight * .42) || (dano && (u.assAte || 0) > performance.now()));   /* r8: também durante a assinatura no alvo */
  const x0 = alto ? Math.max(48, Math.min(campo.clientWidth - 48, z.x + lado * z.w * .62)) : z.x + lado * (4 + Math.random() * 12);
  const y0 = alto ? z.y - z.h * .05 + Math.min(3, pilha - 1) * 18 : z.y - z.h * .25 - Math.min(3, pilha - 1) * 18, vy = alto ? -.3 : 1;
  const d = fxEl('num ' + cls + (dano && u.side === 'hero' ? ' sofre' : ''), x0, y0, txt);
  if (color) d.style.color = color;
  const e = dano ? 1 + Math.min(.3, (peso || 0) * .9) : 1, r = crit ? -6 * lado : 0;   /* r2: +45% cobria a barra do alvo e a do vizinho */
  const T = (x, y, s, a) => `translate(-50%,0) translate(${x}px,${y * vy}px) scale(${s}) rotate(${a}deg)`;
  const kf = fxCalmo() ? [{transform:T(0, 0, e, 0), opacity:0}, {transform:T(0, 0, e, 0), opacity:1, offset:.1}, {transform:T(0, -12, e, 0), opacity:1, offset:.75}, {transform:T(0, -18, e, 0), opacity:0}]
    : [{transform:T(0, 6, .5 * e, r), opacity:0}, {transform:T(0, -10, 1.2 * e, r), opacity:1, offset:.08}, {transform:T(0, -14, e, r * .5), opacity:1, offset:.2},
       {transform:T(lado * 10, -26, e, 0), opacity:1, offset:.62}, {transform:T(lado * 22, -46, .9 * e, 0), opacity:0}];
  if (cls === 'heal' && !fxCalmo()) kf.splice(0, kf.length, {transform:T(0, 8, .85, 0), opacity:0}, {transform:T(0, 0, 1.08, 0), opacity:1, offset:.18}, {transform:T(0, -22, 1, 0), opacity:1, offset:.7}, {transform:T(0, -40, .96, 0), opacity:0});   /* r15: a cura sobe reta e devagar, sem o estalo nem o arco do dano */
  /* r14: tempo mínimo de leitura (a 4x o dano durava 240 ms) */
  d.animate(kf, {duration:Math.max((crit ? 1150 : 950) / b.speed, crit ? 650 : 520), easing:'cubic-bezier(.2,.7,.3,1)', fill:'forwards'}).finished.then(() => { d.remove(); u.numPilha = Math.max(0, (u.numPilha || 1) - 1); });
}
/* r2: reação pelo peso (fração da vida tirada; crítico pesa mais): arranhão quase não move, golpe pesado empurra e dobra o corpo.
   Em pé o empurrão é vertical (inimigos em cima, heróis embaixo). */
/* r3: material do alvo para o baque: armadura (tanques, autômato, hoplita), pedra (ciclope, górgona) ou carne */
const MAT_INIMIGO = {automato:'metal', hoplita:'metal', espartoi:'metal', lamina:'metal', ciclope:'pedra', gorgona:'pedra'};
function somImpacto(u, k){
  const mat = u.side === 'enemy' ? (MAT_INIMIGO[u.key] || 'carne') : (u.cls === 'tanque' ? 'metal' : 'carne');
  som('dano-' + mat, {intervalo:70, vol:Math.min(1.3, .55 + .35 * k)});
  if (k > 1.6) som('pesado', {intervalo:220, vol:.4});   /* golpe que tira muita vida: o chão também sente */
}
function fxFlash(b, u, peso = 0, crit = false){
  if (palco(b)){ const k = Math.min(2.2, .7 + (peso || 0) * 5 + (crit ? .4 : 0)); somImpacto(u, k); b.p3.apanhar(u, k, crit); return; }
  if (u.colosso){ som('dano', {intervalo:90}); if (typeof colossoFerido === 'function') colossoFerido(b, u); return; }
  const k = Math.min(2.2, .7 + (peso || 0) * 5 + (crit ? .4 : 0));
  if (u.sp) u.sp.acao('dano', k);
  somImpacto(u, k);
  if (k > 1.4) fxPoeira(b, u, k);   /* r11: golpe pesado levanta poeira nos pés do alvo */   /* r3: baque pelo material do alvo e pelo peso do golpe (o acerto característico vem do atacante) */
  const r = telaRetrato(), m = fxCalmo() ? 2 : 4 + 6 * k, heroi = u.side === 'hero';
  const dx = r ? 0 : (heroi ? -m : m), dy = r ? (heroi ? m : -m) * .7 : (k > 1.4 ? 3 : 0);
  anim(b, u.bd, [{filter:'brightness(2.6) saturate(.3)', transform:'translate(0px,0px)'}, {transform:`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`, offset:.25}, {filter:'none', transform:'translate(0px,0px)'}], 220 + 60 * k).finished.then(a => a.cancel && a.cancel());
}
function fxSlash(b, t, color, big, lado = 1){
  const z = center(b, t);
  const s = fxEl('slash', z.x, z.y, `<svg viewBox="-50 -50 100 100"><path d="M-42 26 Q-6 -40 44 -26" stroke="${color}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/><path d="M-42 26 Q-6 -40 44 -26" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`);
  const r = lado * (18 + Math.random() * 12), sc = big ? 1.8 : 1.1;   /* C3PO: ângulo pela direção do golpe, ruído pequeno */
  anim(b, s, [{transform:`translate(-50%,-50%) rotate(${r}deg) scale(${sc * .4})`, opacity:1}, {transform:`translate(-50%,-50%) rotate(${r + 25}deg) scale(${sc})`, opacity:0}], 320, 'ease-out').finished.then(() => s.remove());
  if (big) fxBurst(b, z, color, 160);
}
/* efeitos pintados pelo Astra: vêm em JPEG sobre preto (mistura aditiva no 3D).
   A camada .fx isola a mistura "screen", então aqui o preto vira transparência
   (alfa = brilho), uma vez por imagem, e o efeito é desenhado como PNG comum. */
const VFX_ALFA = {};
/* v0.81 (req. 17, carregamento): guarda o efeito pronto como blob (codificação do PNG fora da thread principal) em
   vez de toDataURL, que travava ~100 ms por efeito; sem toBlob, volta ao toDataURL. */
function vfxGuardar(id, c){
  if (c.toBlob && window.URL && URL.createObjectURL){
    try { c.toBlob(b => { VFX_ALFA[id] = b ? URL.createObjectURL(b) : c.toDataURL('image/png'); }, 'image/png'); return; } catch (e){}
  }
  VFX_ALFA[id] = c.toDataURL('image/png');
}
/* r5: decisão do dono: a chama do selo do Hades em vinho luminoso (a pintura veio verde-água). Só os pixels em que
   verde e azul passam do vermelho mudam; o anel vermelho e os traços brancos ficam. Devolve o novo brilho (alfa). */
const VINHO = {'vfx/hades-selo-julgamento':1};
function vinhoPx(p, i){
  const s = Math.min(1, Math.max(0, ((p[i + 1] + p[i + 2]) / 2 - p[i]) / 28));
  if (s > 0){ const v = Math.max(p[i], p[i + 1], p[i + 2]) / 255, w = v < .86 ? 0 : ((v - .86) / .14) ** 2, f = v * 1.25 * (1 - w);
    p[i] += (178 * f + 255 * w - p[i]) * s; p[i + 1] += (22 * f + 120 * w - p[i + 1]) * s; p[i + 2] += (78 * f + 165 * w - p[i + 2]) * s; }
  return Math.max(p[i], p[i + 1], p[i + 2]) || 1;
}
function vfxAlfa(k){
  if (VFX_ALFA[k] !== undefined || typeof ASSETS_IMG !== 'object' || !ASSETS_IMG[k]) return VFX_ALFA[k] || null;
  VFX_ALFA[k] = null;
  const im = new Image();
  im.onload = () => {
    try {
      const esc = Math.min(1, 1024 / Math.max(im.width, im.height));   /* r2: teto de 1024 px (a conversão travava ~170 ms no meio da luta) */
      const c = document.createElement('canvas'); c.width = Math.round(im.width * esc); c.height = Math.round(im.height * esc);
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4){
        const a = Math.max(p[i], p[i + 1], p[i + 2]);
        if (a < 8){ p[i + 3] = 0; continue; }
        const m = VINHO[k] ? vinhoPx(p, i) : a;   /* r5: chama do selo do Hades em vinho luminoso */
        p[i] = p[i] * 255 / m; p[i + 1] = p[i + 1] * 255 / m; p[i + 2] = p[i + 2] * 255 / m; p[i + 3] = m;
      }
      g.putImageData(d, 0, 0);
      vfxGuardar(k, c);
    } catch (e){ VFX_ALFA[k] = undefined; }
  };
  im.src = ASSETS_IMG[k];
  return null;
}
/* versão colorida de um efeito pintado (v0.11.1): o núcleo claro fica branco e o resto assume a cor do
   elemento. Os efeitos "neutro-*" foram pintados em branco/prata justamente para isso. */
function vfxTinto(k, cor){
  const id = k + '|' + cor;
  if (VFX_ALFA[id] !== undefined || typeof ASSETS_IMG !== 'object' || !ASSETS_IMG[k]) return VFX_ALFA[id] || null;
  VFX_ALFA[id] = null;
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(cor || '');
  const [cr, cg, cb] = m ? [1, 2, 3].map(i => { const v = parseInt(m[i], 16); return v + (255 - v) * .2; }) : [255, 255, 255];   /* um pouco mais claro: cores escuras (sombra, terra) somem no fundo */
  const im = new Image();
  im.onload = () => {
    try {
      const c = document.createElement('canvas'), esc = Math.min(1, 768 / Math.max(im.width, im.height));
      c.width = Math.round(im.width * esc); c.height = Math.round(im.height * esc);
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4){
        const a = Math.max(p[i], p[i + 1], p[i + 2]);
        if (a < 8){ p[i + 3] = 0; continue; }
        const v = a / 255, w = v < .82 ? 0 : Math.min(1, (v - .82) / .18) ** 2;   /* só o miolo mais claro clareia até o branco */
        p[i] = cr + (255 - cr) * w; p[i + 1] = cg + (255 - cg) * w; p[i + 2] = cb + (255 - cb) * w; p[i + 3] = Math.min(255, a * 1.15);
      }
      g.putImageData(d, 0, 0);
      vfxGuardar(id, c);
    } catch (e){ VFX_ALFA[id] = undefined; }
  };
  im.src = ASSETS_IMG[k];
  return null;
}
/* efeitos pintados por elemento: água tem arte própria; os demais usam o corte/impacto tingidos */
const VFX_ELEM = {
  corte:el => el === 'agua' && ASSETS_IMG['vfx/agua-corte'] ? ['vfx/agua-corte'] : ['vfx/hades-corte', el === 'sombra' ? null : ELEM[el] && ELEM[el].c],
  impacto:el => el === 'agua' && ASSETS_IMG['vfx/agua-impacto'] ? ['vfx/agua-impacto'] : ['vfx/hades-impacto', el === 'sombra' ? null : ELEM[el] && ELEM[el].c],
};
const vfxSrc = (k, cor) => cor ? vfxTinto(k, cor) : vfxAlfa(k);
function fxArte(b, k, z, w, h, kf, ms){
  const src = Array.isArray(k) ? vfxSrc(k[0], k[1]) : vfxAlfa(k);
  if (!src) return null;   /* ainda convertendo (só na primeira vez): o efeito antigo cobre */
  const s = fxEl('arte', z.x, z.y, `<img src="${src}" alt="">`);
  s.style.width = w + 'px'; s.style.height = h + 'px';
  anim(b, s, kf, ms, 'ease-out').finished.then(() => s.remove());
  return s;
}
/* proporção (altura/largura) de cada efeito embutido, já recortado pelo embutir-assets.ps1 */
const VFX_PROP = {'vfx/hades-corte':.25, 'vfx/agua-corte':.667, 'vfx/agua-onda':.533, 'vfx/agua-mare':.667, 'vfx/neutro-flecha':.133};
const vfxProp = k => VFX_PROP[Array.isArray(k) ? k[0] : k] || 1;
function fxCorteArte(b, t, big, el = 'sombra', lado = 1){
  if (palco(b)) return b.p3.estouro(center(b, t), ELEM[el].c, 150);
  const z = center(b, t), kc = VFX_ELEM.corte(el), ki = VFX_ELEM.impacto(el), agua = kc[0] === 'vfx/agua-corte';
  const w = z.w * (big ? 3.2 : 2.3) * (agua ? .85 : 1), r = lado * ((agua ? 8 : 14) + Math.random() * 8);   /* C3PO: corte espelhado pela direção */
  const ok = !!fxArte(b, kc, z, w, w * vfxProp(kc),
    [{transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(${.25 * lado})`, opacity:1}, {transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(${1.05 * lado})`, opacity:1, offset:.35}, {transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(${1.2 * lado})`, opacity:0}], agua ? 420 : 360);
  fxArte(b, ki, z, z.w * (big ? 1.9 : 1.3), z.w * (big ? 1.9 : 1.3),
    [{transform:`translate(-50%,-50%) rotate(${agua ? Math.random() * 30 - 15 : Math.random() * 360}deg) scale(.4)`, opacity:1}, {transform:'translate(-50%,-50%) scale(1.15)', opacity:0}], agua ? 420 : 300);
  return ok;
}
function fxSelo(b){
  if (palco(b)){ b.p3.onda('enemy', '#c8405a'); return; }
  const f = $('field').getBoundingClientRect(), d = Math.min(f.width * .5, f.height * 1.1);
  /* selo deitado no chão: gira no plano (rotate) antes de achatar (scaleY) */
  const T = (s, a) => `translate(-50%,-50%) scale(${s}) scaleY(.4) rotate(${a}deg)`;
  return fxArte(b, 'vfx/hades-selo-julgamento', telaRetrato() ? {x:f.width * .5, y:f.height * .36} : {x:f.width * .76, y:f.height * .72}, telaRetrato() ? f.width * .9 : d, telaRetrato() ? f.width * .9 : d,
    [{transform:T(.2, 0), opacity:0}, {transform:T(1, 25), opacity:1, offset:.3}, {transform:T(1.05, 60), opacity:.9, offset:.75}, {transform:T(1.2, 80), opacity:0}], 1300);
}
/* impacto mágico pintado (explosão branca do Astra tingida); sem a arte, o círculo antigo */
function fxImpactoMagico(b, z, color, size){
  if (palco(b) && b.p3.estouro(z, color, size)) return;
  const w = size * 2.1;
  if (!fxArte(b, ['vfx/neutro-explosao', color], z, w, w, [{transform:`translate(-50%,-50%) rotate(${Math.random() * 90}deg) scale(.25)`, opacity:1}, {transform:'translate(-50%,-50%) scale(1)', opacity:.95, offset:.35}, {transform:'translate(-50%,-50%) scale(1.1)', opacity:0}], 460)) fxBurst(b, z, color, size);
}
function fxBurst(b, z, color, size){
  if (palco(b) && b.p3.estouro(z, color, size)) return;
  const s = fxEl('burst', z.x, z.y); s.style.setProperty('--ec', color); s.style.width = s.style.height = size + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.2)', opacity:1}, {transform:'translate(-50%,-50%) scale(1.2)', opacity:0}], 420, 'ease-out').finished.then(() => s.remove());
}
function fxHeal(b, u){
  som('cura', {intervalo:120});
  if (palco(b)){ b.p3.cura(u); return; }
  { const z0 = center(b, u), wa = Math.max(70, z0.w * 1.2); if (!fxCalmo() && u.bd){ const a = fxEl('cura-anel', z0.x, z0.y + z0.h * .46); a.style.width = wa.toFixed(0) + 'px'; a.style.height = (wa * .32).toFixed(0) + 'px';
    anim(b, a, [{transform:'translate(-50%,-50%) scale(.3)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:1, offset:.35}, {transform:'translate(-50%,-50%) scale(1.15)', opacity:0}], 800, 'ease-out').finished.then(() => a.remove()); } }   /* r15: anel de louro aos pés */
  const z = center(b, u);
  for (let i = 0; i < 6; i++){
    const s = fxEl('spark', z.x + (Math.random() * 50 - 25), z.y + Math.random() * 30, '+');
    anim(b, s, [{transform:'translateY(0)', opacity:1}, {transform:'translateY(-50px)', opacity:0}], 700 + i * 60, 'ease-out', {delay:i * 40}).finished.then(() => s.remove());
  }
}
function fxDeath(b, u){
  if (u.colosso && typeof colossoQueda === 'function') colossoQueda(b);
  if (u.side === 'enemy') somUnidade(u, 'morte'); else som('morte');
  if (palco(b)){ b.p3.morrer(u); u.dom.classList.add('dead'); if (u.side === 'enemy' && !b.ondas && b.mode !== 'afk' && !b.enemies.some(e => e.alive)) fxGolpeFinal(b, center(b, u)); return; }
  u.dom.classList.add('dead'); if (u.sp) u.sp.acao('derrota');   /* v0.17.1: o corpo desaba (perfil de cada um) */
  const z = center(b, u);
  fxBurst(b, z, ELEM[u.elem].c, 90);   /* r2: '#222' com mistura "screen" era invisível */
  /* inimigo: clarão, desfaz em brasas da cor do elemento e sai do campo (antes ficava como fantasma a 28%); herói segue caído */
  if (u.side === 'enemy' && !u.colosso){ u.dom.classList.add('desfaz'); if (u.sp) u.sp.clarao(.9); fxCinzas(b, z, ELEM[u.elem].c); }
  if (u.side === 'enemy' && !u.colosso && !b.ondas && b.mode !== 'afk' && !b.enemies.some(e => e.alive)) fxGolpeFinal(b, z);   /* P7 */
}
/* r11: poeira baixa nos pés (golpe pesado, pouso do chefe): um elemento só, abre para os lados e some */
function fxPoeira(b, u, k = 1){
  if (palco(b)) return;
  if (b.fast || fxCalmo() || !u.bd || b.speed > 2 || b.mode === 'afk') return;   /* r14: em velocidade alta e no AFK a poeira só somava elementos */
  const z = center(b, u), w = z.w * (1 + .35 * Math.min(2, k));
  const s = fxEl('poeira', z.x, z.y + z.h * .5); s.style.width = w.toFixed(0) + 'px'; s.style.height = (w * .28).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.4,.6)', opacity:.8}, {transform:'translate(-50%,-50%) scale(1,1)', opacity:.5, offset:.45}, {transform:'translate(-50%,-62%) scale(1.15,1.2)', opacity:0}], 520, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
}
function fxCinzas(b, z, cor){
  if (fxCalmo()) return;
  const n = typeof DESEMPENHO === 'object' && DESEMPENHO.movel ? 7 : 12;
  for (let i = 0; i < n; i++){
    const s = fxEl('cinza', z.x + (Math.random() - .5) * z.w * .7, z.y + (Math.random() - .2) * z.h * .4); s.style.setProperty('--ec', cor);
    const dx = (Math.random() - .5) * 50, dy = -50 - Math.random() * 70;
    anim(b, s, [{transform:'translate(-50%,-50%) translate(0px,0px) scale(1)', opacity:0}, {transform:'translate(-50%,-50%) translate(0px,-6px) scale(1)', opacity:1, offset:.15},
      {transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.3)`, opacity:0}], 900 + Math.random() * 500, 'ease-out', {delay:(200 + i * 30) / b.speed, fill:'both'}).finished.then(() => s.remove());
  }
}
function fxWave(b, side, color){
  if (palco(b)){ b.p3.onda(side, color); return; }
  const f = $('field').getBoundingClientRect();
  const r = telaRetrato(), w = fxEl('wave', r ? f.width * .5 : side === 'enemy' ? f.width * .78 : f.width * .22, r ? f.height * (side === 'enemy' ? .32 : .8) : f.height * .62); w.style.setProperty('--ec', color);
  if (r){ w.style.width = '90%'; w.style.height = '34%'; }
  anim(b, w, [{transform:'translate(-50%,-50%) scale(.2)', opacity:.9}, {transform:'translate(-50%,-50%) scale(1)', opacity:.8, offset:.5}, {transform:'translate(-50%,-50%) scale(1.1)', opacity:0}], 800, 'ease-out').finished.then(() => w.remove());
}
function fxQuake(b){
  som('pesado'); if (b.fast || fxCalmo()) return;
  if (palco(b)){ b.p3.tremer(1.3); return; }
  const kf = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const k = (1 - i / 9) ** 1.5; return {transform:`translate(${(i % 2 ? 9 : -9) * k}px,${(i % 3 ? 5 : -5) * k}px)`}; });
  anim(b, $('field'), kf.concat([{transform:'none'}]), 520, 'linear').finished.then(a => a.cancel && a.cancel());
}
async function cutIn(b, u, skill){
  if (b.fast || u.colosso) return;   /* o titã anuncia o especial na própria cena (titaEspecial) */
  if (palco(b)) return b.p3.cutIn(b, u, skill);
  const el = $('cutin');
  el.className = 'cutin ci-' + u.side;
  el.style.setProperty('--ec', ELEM[u.elem].c);
  const sp = typeof sprite2dChave === 'function' && sprite2dChave(u);
  if (u.sp) u.sp.acao('habilidade');
  if (SOM.silencio && u.side === 'hero' && !especialSemAnimacao() && !(b.cutVisto && b.cutVisto[u.cid || u.key || u.name])){ SOM.silencio(.18); await sleep(b, 180); }   /* r3: um fôlego antes do especial */
  som('especial'); somUnidade(u, 'especial'); if (u.side === 'hero') SOM.falar(u.cid, {atraso:.15});   /* v0.11.1: o herói grita o nome do especial */
  /* v1.30: a faixa em tela cheia sai só no 1º especial de cada herói por luta; nos seguintes, só o nome do golpe sobre ele */
  const vk = u.cid || u.key || u.name; b.cutVisto = b.cutVisto || {}; const repetido = !!b.cutVisto[vk]; b.cutVisto[vk] = 1;
  if (especialSemAnimacao() || repetido || (u.side !== 'hero' && !u.boss)){   /* v1.32: faixa em tela cheia só para heróis e chefes */ fxNum(b, u, skill, 'st hab-nome', ELEM[u.elem].c); await sleep(b, 260); return; }   /* v0.12: opção "pular animação do especial" */
  if (sp && SP2D.temEspecial(sp)){   /* ilustração pintada do especial */
    el.classList.add('ci-ilustrada');
    el.innerHTML = `<div class="ci-splash r-${sp}"></div><div class="ci-txt"><small>${u.name}</small><b>${skill}</b></div>`;
  } else {
    el.innerHTML = `<div class="ci-band"></div><div class="ci-art">${unitSVG(u)}</div><div class="ci-txt"><small>${u.name}</small><b>${skill}</b></div>`;
  }
  void el.offsetWidth; el.classList.add('on');
  await sleep(b, sp ? 1150 : 900);
  el.classList.remove('on');
}

/* ---------- controles ---------- */
function toggleAuto(){ if (!BT) return; BT.auto = !BT.auto; S.settings.auto = BT.auto; save(); $('bAuto').classList.toggle('on', BT.auto); }
function cycleSpeed(){ if (!BT) return; BT.speed = BT.speed >= 4 ? 1 : BT.speed + 1;   /* v1.31 PROVISÓRIO: 4x */ S.settings.speed = BT.speed; save(); $('bSpeed').textContent = BT.speed + 'x'; }
function exitBattle(){
  if (!BT) return;
  if ((BT.mode === 'story' || BT.mode === 'atividade') && !BT.over){
    BT.paused = true;
    const aviso = BT.onAbandon ? 'A luta termina agora e conta como encerrada (vale o que já foi feito).' : 'O progresso desta luta será perdido.';
    modal(`<h3>Abandonar batalha?</h3><p>${aviso}</p><div class="row"><button class="btn red" onclick="closeModal();abandonarBatalha()">Abandonar</button><button class="btn" onclick="closeModal();BT.paused=false">Continuar lutando</button></div>`);
    return;
  }
  closeBattle(); BT_RETURN === 'lobby' ? closeScreens() : openScreen(BT_RETURN || 'historia');
}
let BT_RETURN = 'historia';
/* abandonar: lutas de recorde (Defesa, Titãs, Fendas, Infinito) registram o que já foi feito; as outras só fecham */
function abandonarBatalha(){
  const b = BT; if (b && b.onAbandon && !b.over){ b.cancel = true; b.over = true; try { b.onAbandon(b); } catch (e){ console.error(e); } }
  closeBattle(); BT_RETURN === 'lobby' ? closeScreens() : openScreen(BT_RETURN || 'historia');
}
function modsTexto(m){
  const t = [];
  if (m.resistFis) t.push('Pele de pedra'); if (m.resistMag) t.push('Véu arcano'); if (m.cura) t.push('Ferida aberta'); if (m.atkInimigo) t.push('Fúria do abismo');
  if (m.elemental) t.push(`Maré: ${ELEM[m.elemental].n}`); if (m.classe) t.push(`Bênção: ${CLASSES[m.classe]}`); if (m.atkHerois) t.push(`Altar +${Math.round((m.atkHerois - 1) * 100)}% ataque`);
  return t.map(x => `<span class="bon mod">✶ ${x}</span>`).join('');
}
/* golpe final: o campo aproxima 7% do ponto da queda e o fundo escurece por ~0,9 s; usa a propriedade "scale"
   (e não transform) para não brigar com o tremor que o lunge dispara logo depois */
function fxGolpeFinal(b, z){
  if (b.fast) return;
  const scr = $('s-batalha'), f = $('field');
  scr.classList.add('golpe-final'); setTimeout(() => scr.classList.remove('golpe-final'), 900 / b.speed);
  if (palco(b)){ b.p3.final(); return; }
  if (fxCalmo() || b.colosso) return;
  const r = f.getBoundingClientRect();
  f.style.transformOrigin = `${(50 + (z.x / r.width * 100 - 50) * .5).toFixed(1)}% ${(50 + (z.y / r.height * 100 - 50) * .5).toFixed(1)}%`;
  anim(b, f, [{scale:'1'}, {scale:'1.045', offset:.3}, {scale:'1.045', offset:.7}, {scale:'1'}], 900, 'cubic-bezier(.3,.7,.3,1)').finished.then(a => { a.cancel(); f.style.transformOrigin = ''; });
}
/* r2: assinatura visual de cada mítico no especial. Devolve a espera (ms) antes do golpe; 0 = sem assinatura */
const ESP_ASSINATURA = {
  hades:(b, u, foes) => { foes.forEach((t, i) => setTimeout(() => t.bd && fxColuna(b, center(b, t), '#c51f36', true), i * 60 / b.speed)); return 180; },
  zeus:(b, u, foes) => { fxClarao(b, '#fff4d0', .2); foes.forEach((t, i) => setTimeout(() => { if (!t.bd) return; fxRaio(b, center(b, t), '#ffe9a0'); fxTremor(b, 4, 0, 1); }, (60 + i * 90) / b.speed)); return 140 + foes.length * 90; },
  poseidon:(b, u, foes, allies) => { fxMare(b, allies); return 260; },
  nyxara:(b, u, foes) => { fxEclipse(b, foes); return 420; },
  aurelios:(b, u, foes) => { const t = frontTarget(foes); if (t && t.bd) fxColuna(b, center(b, t), '#f3d27a', false); return 200; },
  /* r3: lendários e épicos mais usados (formas que os míticos não usam) */
  /* r4: Crepúsculo: o campo escurece, a sombra dela surge atrás de cada alvo e o X corta */
  phaedra:(b, u, foes) => { const ts = [...foes].sort((x, y) => x.hp - y.hp).slice(0, 2); fxCrepusculo(b);
    ts.forEach((t, i) => setTimeout(() => { if (!t.bd) return; fxSombraPasso(b, u, t); fxCorteX(b, center(b, t), '#b46cff'); }, (180 + i * 140) / b.speed)); return 380; },
  anubis:(b, u, foes) => { const t = [...foes].sort((x, y) => x.hp - y.hp)[0]; if (t && t.bd) fxBalanca(b, center(b, t)); return 380; },
  thalassa:(b, u) => { fxRedemoinho(b, u); return 260; },
  helion:(b, u) => { fxHalo(b, u, '#ffd36a'); return 280; },
  perseu:(b, u, foes) => { fxGorgona(b, u, frontTarget(foes)); return 340; },   /* r16 */
  hercules:(b, u, foes) => { fxTrabalhos(b, u, foes); fxTremor(b, 6, 0, 1); return 260; },   /* r16 */
  theron:(b, u, foes) => { fxNevasca(b, foes); return 360; },
  leandros:(b, u, foes, allies) => { fxEgide(b, allies); return 260; },
  /* r13: equipe inicial: Kallias, Chloris e Érebo (formas que ninguém mais usa) */
  kallias:(b, u, foes) => { const t = frontTarget(foes); if (t && t.bd){ fxSolNascente(b, center(b, t)); fxTremor(b, 4, 0, 1); } return 300; },
  chloris:(b, u, foes, allies) => { fxLotus(b, allies); return 320; },
  erebos:(b, u, foes) => { fxVortice(b, foes); return 380; },
  /* r14: os três míticos que ainda usavam o especial genérico */
  odin:(b, u, foes) => { fxRunas(b, foes); const t = frontTarget(foes); if (t && t.bd) setTimeout(() => t.bd && fxLanca(b, center(b, t), '#d8eaf0'), 260 / b.speed); return 400; },
  ra:(b, u, foes) => { fxBarca(b, foes); return 420; },
  panaceia:(b, u, foes, allies) => { fxTaca(b, allies); return 380; },
  /* C3PO frente C: os 9 que caíam na forma genérica da classe ganham forma própria
     (primitivas já provadas acima; o efeito mecânico continua o da classe) */
  ianthe:(b, u, foes, allies) => { fxHalo(b, u, ELEM.agua.c); fxEgide(b, allies); return 300; },          /* sino das águas: halo + égide */
  myron:(b, u, foes) => { fxHalo(b, u, ELEM.natureza.c); foes.forEach((t, i) => setTimeout(() => t.bd && fxRaio(b, center(b, t), ELEM.natureza.c), (80 + i * 70) / b.speed)); return 260; },
  damon:(b, u, foes) => { const t = frontTarget(foes); fxAnelChao(b, u, ELEM.metal.c); if (t && t.bd) setTimeout(() => t.bd && fxCorteX(b, center(b, t), ELEM.metal.c), 120 / b.speed); return 280; },
  eudora:(b, u, foes) => { fxClarao(b, '#ffb27a', .14); foes.forEach((t, i) => setTimeout(() => t.bd && fxColuna(b, center(b, t), ELEM.fogo.c, false), i * 80 / b.speed)); return 300; },
  nikias:(b, u, foes, allies) => { fxAnelChao(b, u, ELEM.metal.c); fxEgide(b, allies); fxTremor(b, 4, 0, 1); return 300; },   /* bastião: anel de ferro + égide */
  lykos:(b, u, foes) => { fxNevasca(b, foes); [...foes].sort((x, y) => x.hp - y.hp).slice(0, 2).forEach((t, i) => setTimeout(() => t.bd && fxCorteX(b, center(b, t), ELEM.gelo.c), (140 + i * 130) / b.speed)); return 360; },
  thor:(b, u, foes) => { fxClarao(b, '#e8f2ff', .16); foes.forEach((t, i) => setTimeout(() => { if (!t.bd) return; fxRaio(b, center(b, t), '#cfe4ff'); fxTremor(b, 4, 0, 1); }, (50 + i * 80) / b.speed)); return 320; },
  freyja:(b, u, foes) => { fxHalo(b, u, ELEM.natureza.c); foes.forEach((t, i) => setTimeout(() => t.bd && fxRaio(b, center(b, t), '#bfe8a8'), (90 + i * 70) / b.speed)); return 300; },
  isis:(b, u, foes, allies) => { fxMare(b, allies); fxHalo(b, u, ELEM.luz.c); return 340; },              /* asas de luz sobre a maré */
};
/* r3: X de cortes (traço que se desenha; o CSS anima o stroke) */
/* r4: crepúsculo da Phaedra: véu escuro de cima para baixo com a faixa do poente no horizonte (não pisca) */
function fxCrepusculo(b){
  const s = fxEl('crepusculo', 0, 0);
  anim(b, s, [{opacity:0}, {opacity:1, offset:.25}, {opacity:1, offset:.7}, {opacity:0}], 1000, 'ease-in-out').finished.then(() => s.remove());
}
/* r4: a sombra dela aparece ATRÁS do alvo, virada para ele, e some (cópia escura do corpo pintado) */
function fxSombraPasso(b, u, t){
  if (fxCalmo() || !u.bd || !t.bd) return;
  const cv = u.bd.querySelector('canvas'); if (!cv || !cv.width) return;
  const f = $('field').getBoundingClientRect(), r = cv.getBoundingClientRect(), ub = u.bd.getBoundingClientRect(), tb = t.bd.getBoundingClientRect();
  const z = center(b, t), lado = u.side === 'hero' ? 1 : -1, g = document.createElement('canvas'); g.width = cv.width; g.height = cv.height;
  try { g.getContext('2d').drawImage(cv, 0, 0); } catch (e){ return; }
  g.className = 'fx-i sombra-passo';
  g.style.cssText = `left:${(z.x + lado * z.w * .45 - r.width / 2).toFixed(0)}px;top:${(tb.bottom - f.top + (r.bottom - ub.bottom) - r.height).toFixed(0)}px;width:${r.width}px;height:${r.height}px`;
  $('fxl').appendChild(g);
  anim(b, g, [{opacity:0, transform:'scaleX(-1) translateX(-10px)'}, {opacity:.85, transform:'scaleX(-1) translateX(0px)', offset:.3}, {opacity:0, transform:'scaleX(-1) translateX(4px)'}], 480, 'ease-out').finished.then(() => g.remove());
}
/* r13: sol nascente de Kallias: meio disco de brasa e ouro que nasce no chão atrás do alvo, sobe e se apaga */
function fxSolNascente(b, z){   /* r15: maior e mais longo para ler no celular */
  const W = $('field').clientWidth, w = Math.min(W * .62, Math.max(190, z.w * 3)), s = fxEl('sol-nasc', z.x, z.y + z.h * .45);
  s.style.width = w.toFixed(0) + 'px'; s.style.height = (w / 2).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-100%) translateY(40%)', opacity:0}, {transform:'translate(-50%,-100%) translateY(0%)', opacity:1, offset:.3}, {transform:'translate(-50%,-100%) translateY(-6%)', opacity:1, offset:.8}, {transform:'translate(-50%,-100%) translateY(-10%)', opacity:0}], 1300, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
}
/* r13: lótus de Chloris: um lótus abre aos pés de cada aliado, em sequência */
function fxLotus(b, allies){
  const p = '<path d="M0 0C-6-8-4-18 0-24C4-18 6-8 0 0Z"/>';
  allies.filter(a => a.alive && a.bd).forEach((a, i) => setTimeout(() => { if (!a.bd) return;
    const z = center(b, a), w = Math.min(124, Math.max(84, z.w * 1.15));   /* r15: maior, com teto (em 390×844 cobria os heróis) */
    const s = fxEl('lotus', z.x, z.y + z.h * .46, `<svg viewBox="-30 -28 60 32">${[-60, -30, 0, 30, 60].map(r => `<g transform="rotate(${r})">${p}</g>`).join('')}<circle r="4.5" cy="-2"/></svg>`);
    s.style.width = w.toFixed(0) + 'px'; s.style.height = (w * 32 / 60).toFixed(0) + 'px';
    anim(b, s, [{transform:'translate(-50%,-80%) scale(.2)', opacity:0}, {transform:'translate(-50%,-80%) scale(1)', opacity:1, offset:.3}, {transform:'translate(-50%,-80%) scale(1.05)', opacity:1, offset:.8}, {transform:'translate(-50%,-95%) scale(1.1)', opacity:0}], 1400, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
  }, i * 90 / b.speed));
}
/* r13: vórtice de Érebo: redemoinho escuro no chão, no centro do grupo inimigo; puxa cada inimigo alguns px para dentro (sem giro com movimento reduzido) */
function fxVortice(b, foes){
  const vivos = foes.filter(t => t.alive && t.bd); if (!vivos.length) return;
  const cs = vivos.map(t => center(b, t)), x = cs.reduce((s, c) => s + c.x, 0) / cs.length, y = cs.reduce((s, c) => s + c.y + c.h * .45, 0) / cs.length;
  const W = $('field').clientWidth, w = Math.min(W * .8, Math.max(220, (Math.max(...cs.map(c => c.x)) - Math.min(...cs.map(c => c.x))) + 170)), g = fxCalmo() ? 0 : 1;
  /* r15: forma clara: três braços claros em volta de um poço negro com aro (o borrão escuro sumia no chão escuro) */
  const bracos = [0, 120, 240].map(r => `<path transform="rotate(${r})" d="M0-9C14-11 26-3 30 13C33 25 27 37 15 44"/>`).join('');
  const s = fxEl('vortice', x, y, `<svg viewBox="-50 -50 100 100"><circle class="aura" r="47"/>${bracos}<circle class="nucleo" r="10"/></svg>`); s.style.width = s.style.height = w.toFixed(0) + 'px';
  const T = (a, k) => `translate(-50%,-50%) scaleY(.5) rotate(${a * g}deg) scale(${k})`;
  anim(b, s, [{transform:T(0, .3), opacity:0}, {transform:T(-140, 1), opacity:1, offset:.3}, {transform:T(-320, .92), opacity:1, offset:.8}, {transform:T(-400, .4), opacity:0}], 1500, 'cubic-bezier(.3,.6,.4,1)').finished.then(() => s.remove());
  if (g) vivos.forEach((t, i) => { const dx = (x - cs[i].x) * .1;
    anim(b, t.bd, [{translate:'0px 0px'}, {translate:`${dx.toFixed(1)}px 0px`, offset:.5}, {translate:'0px 0px'}], 1200, 'ease-in-out').finished.then(a => a.cancel()); });
}
/* r14: Odin: círculo de runas deitado no chão sob os inimigos (sem giro com movimento reduzido) */
function fxRunas(b, foes){
  const vivos = foes.filter(t => t.alive && t.bd); if (!vivos.length) return;
  const cs = vivos.map(t => center(b, t)), x = cs.reduce((s, c) => s + c.x, 0) / cs.length, y = cs.reduce((s, c) => s + c.y + c.h * .45, 0) / cs.length;
  const w = Math.max(170, (Math.max(...cs.map(c => c.x)) - Math.min(...cs.map(c => c.x))) + 130);
  const runas = Array.from({length:12}, (_, i) => `<g transform="rotate(${i * 30}) translate(0,-40)"><path d="M0-5V5${i % 3 === 0 ? 'M0-5L3-2' : i % 3 === 1 ? 'M0-1L3-4M0 1L3 4' : 'M-2-3L2 3'}"/></g>`).join('');
  const s = fxEl('runas', x, y, `<svg viewBox="-50 -50 100 100"><circle r="46"/><circle r="33"/>${runas}</svg>`); s.style.width = s.style.height = w.toFixed(0) + 'px';
  const g = fxCalmo() ? 0 : 1, T = (a, k) => `translate(-50%,-50%) scaleY(.4) rotate(${a * g}deg) scale(${k})`;
  anim(b, s, [{transform:T(0, .6), opacity:0}, {transform:T(30, 1), opacity:1, offset:.3}, {transform:T(60, 1), opacity:1, offset:.8}, {transform:T(75, 1.05), opacity:0}], 1100, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
}
/* r14: Odin: lança de luz fria que risca do alto, do lado dos heróis, até o alvo (reta: o raio de Zeus é que ziguezagueia) */
function fxLanca(b, z, cor){
  const W = $('field').clientWidth, x0 = z.x - Math.min(W * .35, 260), y0 = -20, dx = z.x - x0, dy = z.y - y0;
  const s = fxEl('lanca', x0, y0); s.style.width = Math.hypot(dx, dy).toFixed(0) + 'px'; s.style.rotate = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + 'deg'; s.style.setProperty('--ec', cor);
  anim(b, s, [{clipPath:'inset(0 100% 0 0)', opacity:1}, {clipPath:'inset(0 0% 0 0)', opacity:1, offset:.3}, {clipPath:'inset(0 0 0 70%)', opacity:.9, offset:.7}, {clipPath:'inset(0 0 0 100%)', opacity:0}], 520, 'cubic-bezier(.6,0,.4,1)').finished.then(() => s.remove());
  setTimeout(() => fxImpactoMagico(b, z, cor, 90), 160 / b.speed);
}
/* r14: Rá: a barca solar atravessa o céu sobre os inimigos e deixa brasas em cada um quando passa */
/* r16: a barca atravessa o campo inteiro, maior, à altura do meio do grupo inimigo, com rastro e facho de sol */
function fxBarca(b, foes){
  const vivos = foes.filter(t => t.alive && t.bd); if (!vivos.length) return;
  const F = $('field'), W = F.clientWidth, cs = vivos.map(t => center(b, t)), med = k => cs.reduce((s, c) => s + k(c), 0) / cs.length;
  const w = Math.min(260, Math.max(160, W * .4)), y = Math.max(w * .3, Math.min(F.clientHeight * .45, med(c => c.y - c.h * .6)));
  const x0 = -w * .6, L = W + w * 1.2, D = 1500;
  const s = fxEl('barca', x0, y, '<svg viewBox="-40 -34 80 44"><circle class="halo" cy="-14" r="19"/><circle class="disco" cy="-14" r="12"/><path class="casco" d="M-38 0Q0 14 38 0L32-4Q0 6-32-4Z"/><path class="proa" d="M-38 0Q-40-10-32-14M38 0Q40-10 32-14"/></svg>');
  s.style.width = w.toFixed(0) + 'px'; s.style.height = (w * 44 / 80).toFixed(0) + 'px';
  const X = (q, dy) => `translate(-50%,-50%) translate(${(L * q).toFixed(0)}px,${dy}px)`;
  anim(b, s, [{transform:X(0, 0), opacity:0}, {transform:X(.1, 0), opacity:1, offset:.1}, {transform:X(.35, -4), opacity:1, offset:.35}, {transform:X(.65, 3), opacity:1, offset:.65}, {transform:X(.9, 0), opacity:1, offset:.9}, {transform:X(1, 0), opacity:0}], D, 'linear').finished.then(() => s.remove());
  vivos.forEach((t, i) => { const c = cs[i], q = Math.max(0, Math.min(1, (c.x - x0) / L));
    setTimeout(() => { if (t.bd) fxCinzas(b, {x:c.x, y:c.y - c.h * .2, w:c.w, h:c.h * .5}, ELEM.fogo.c); }, D * q / b.speed); });
}
/* r14: Panaceia: a taça de ouro inclina sobre a equipe e verte uma gota de luz para cada aliado */
function fxTaca(b, allies){
  const vivos = allies.filter(a => a.alive && a.bd); if (!vivos.length) return;
  const cs = vivos.map(a => center(b, a)), x = cs.reduce((s, c) => s + c.x, 0) / cs.length, y = Math.max(44, Math.min(...cs.map(c => c.y - c.h * .8)));
  const s = fxEl('taca', x, y, '<svg viewBox="-30 -20 60 40"><path d="M-24-12H24Q20 6 0 8Q-20 6-24-12Z"/><path class="pe" d="M0 8V16M-10 18H10"/></svg>');
  s.style.width = '64px'; s.style.height = '43px';
  const g = fxCalmo() ? 0 : 1, R = a => `translate(-50%,-50%) rotate(${a * g}deg)`;
  anim(b, s, [{transform:R(0), opacity:0}, {transform:R(0), opacity:1, offset:.2}, {transform:R(-28), opacity:1, offset:.5}, {transform:R(-28), opacity:0}], 1200, 'ease-in-out').finished.then(() => s.remove());
  vivos.forEach((a, i) => setTimeout(() => { if (!a.bd) return; const z = center(b, a), d = fxEl('gota-luz', x, y), P = `${(z.x - x).toFixed(0)}px,${(z.y - y).toFixed(0)}px`;
    anim(b, d, [{transform:'translate(-50%,-50%) scale(.6)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:1, offset:.15}, {transform:`translate(-50%,-50%) translate(${P}) scale(.8)`, opacity:1, offset:.85}, {transform:`translate(-50%,-50%) translate(${P}) scale(1.6)`, opacity:0}], 520, 'cubic-bezier(.5,0,.8,.5)').finished.then(() => d.remove()); }, (480 + i * 70) / b.speed));
}
function fxCorteX(b, z, cor){
  const s = fxEl('cortex', z.x, z.y, '<svg viewBox="-50 -50 100 100"><path d="M-38 -34 L38 34"/><path d="M38 -34 L-38 34"/></svg>'); s.style.setProperty('--ec', cor);
  s.style.width = s.style.height = (z.w * 1.7).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.6)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:1, offset:.2}, {transform:'translate(-50%,-50%) scale(1.06)', opacity:0}], 480, 'ease-out').finished.then(() => s.remove());
}
/* r3: balança de Anúbis: desce sobre o alvo e o prato do coração pesa */
function fxBalanca(b, z){
  const w = Math.max(110, z.w * 1.5);   /* r6: legível no celular */
  const s = fxEl('balanca', z.x, z.y - z.h * .75, '<svg viewBox="-60 -40 120 80"><path d="M0 -34 V28 M-22 28 H22"/><g class="trave"><path d="M-46 -20 H46"/><path class="prato" d="M-46 -20 L-56 2 H-36 Z M46 -20 L36 2 H56 Z"/><path class="pena" d="M-46 -8 q6 -10 0 -20 q-4 10 0 20"/></g></svg>');
  s.style.width = w.toFixed(0) + 'px'; s.style.height = (w * .66).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) translate(0px,-14px)', opacity:0}, {transform:'translate(-50%,-50%) translate(0px,0px)', opacity:1, offset:.3}, {transform:'translate(-50%,-50%) translate(0px,0px)', opacity:1, offset:.8}, {transform:'translate(-50%,-50%) translate(0px,4px)', opacity:0}], 900, 'ease-out').finished.then(() => s.remove());
}
/* r3: redemoinho pintado aos pés (arte de água, sem tingir) */
function fxRedemoinho(b, u){
  if (!u.bd) return; const z = center(b, u), w = z.w * 2.6;
  fxArte(b, 'vfx/agua-redemoinho', {x:z.x, y:z.y + z.h * .45}, w, w,
    [{transform:'translate(-50%,-50%) scaleY(.42) rotate(0deg) scale(.4)', opacity:0}, {transform:'translate(-50%,-50%) scaleY(.42) rotate(80deg) scale(1)', opacity:.95, offset:.4}, {transform:'translate(-50%,-50%) scaleY(.42) rotate(160deg) scale(1.1)', opacity:0}], 720);
}
/* r3: halo solar atrás de quem lança (miolo vazado: a figura continua visível) */
function fxHalo(b, u, cor){
  if (!u.bd) return; const z = center(b, u), s = fxEl('halo', z.x, z.y - z.h * .1); s.style.setProperty('--ec', cor);
  s.style.width = s.style.height = (z.w * 2.8).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.6) rotate(0deg)', opacity:0}, {transform:'translate(-50%,-50%) scale(1) rotate(20deg)', opacity:1, offset:.35}, {transform:'translate(-50%,-50%) scale(1.1) rotate(40deg)', opacity:0}], 900, 'ease-out').finished.then(() => s.remove());
}
/* r3: escudo-espelho do Perseu e o feixe que petrifica o alvo por um instante */
function fxEspelho(b, u, t){
  if (!u.bd) return; const a = center(b, u), lado = u.side === 'hero' ? 1 : -1;
  const s = fxEl('espelho', a.x + lado * a.w * .3, a.y); s.style.width = (a.w * .7).toFixed(0) + 'px'; s.style.height = (a.w * .95).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.6)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:1, offset:.3}, {transform:'translate(-50%,-50%) scale(1)', opacity:0}], 700, 'ease-out').finished.then(() => s.remove());
  if (!t || !t.bd) return; const z = center(b, t), dx = z.x - a.x, dy = z.y - a.y;
  const f = fxEl('feixe', a.x, a.y); f.style.width = Math.hypot(dx, dy).toFixed(0) + 'px'; f.style.rotate = (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1) + 'deg';
  anim(b, f, [{opacity:0}, {opacity:.9, offset:.3}, {opacity:0}], 420, 'ease-out', {delay:180 / b.speed, fill:'both'}).finished.then(() => f.remove());
  anim(b, t.bd, [{filter:'none'}, {filter:'grayscale(1) brightness(1.3)', offset:.3}, {filter:'none'}], 520, 'ease-out', {delay:260 / b.speed}).finished.then(x => x.cancel());
}
/* r3: anel de choque no chão + brasas (Hércules) */
function fxAnelChao(b, u, cor){
  if (!u.bd) return; const z = center(b, u), s = fxEl('anel', z.x, z.y + z.h * .48); s.style.setProperty('--ec', cor);
  s.style.width = (z.w * 3).toFixed(0) + 'px'; s.style.height = (z.w * .8).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.2)', opacity:1}, {transform:'translate(-50%,-50%) scale(1)', opacity:.8, offset:.5}, {transform:'translate(-50%,-50%) scale(1.2)', opacity:0}], 650, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
  fxCinzas(b, {x:z.x, y:z.y + z.h * .35, w:z.w, h:z.h * .5}, cor);
}
/* r3: nevasca: lascas de gelo caindo na diagonal sobre os inimigos (some com movimento reduzido) */
function fxNevasca(b, foes){
  if (fxCalmo()) return;
  const vivos = foes.filter(t => t.alive && t.bd); if (!vivos.length) return;
  const cs = vivos.map(t => center(b, t)), x0 = Math.min(...cs.map(c => c.x - c.w * .6)), x1 = Math.max(...cs.map(c => c.x + c.w * .6)), y1 = Math.max(...cs.map(c => c.y + c.h * .4));
  const n = typeof DESEMPENHO === 'object' && DESEMPENHO.movel ? 10 : 16;
  for (let i = 0; i < n; i++){
    const s = fxEl('gelo', x0 + Math.random() * (x1 - x0), y1 - 170 - Math.random() * 60), q = 50 + Math.random() * 60;
    anim(b, s, [{transform:'translate(0px,0px) rotate(45deg) scale(.6)', opacity:0}, {transform:`translate(${(-q * .25).toFixed(0)}px,${q.toFixed(0)}px) rotate(45deg) scale(1)`, opacity:1, offset:.4}, {transform:`translate(${(-q * .5).toFixed(0)}px,170px) rotate(45deg) scale(.8)`, opacity:0}],
      600 + Math.random() * 300, 'ease-in', {delay:i * 25 / b.speed, fill:'both'}).finished.then(() => s.remove());
  }
}
/* r3: égide de bronze sobre a equipe */
function fxEgide(b, allies){
  const vivos = allies.filter(a => a.alive && a.bd); if (!vivos.length) return;
  const cs = vivos.map(a => center(b, a)), x0 = Math.min(...cs.map(c => c.x - c.w * .7)), x1 = Math.max(...cs.map(c => c.x + c.w * .7)), y = Math.max(...cs.map(c => c.y + c.h * .5));
  const s = fxEl('egide', (x0 + x1) / 2, y), w = x1 - x0; s.style.width = w.toFixed(0) + 'px'; s.style.height = (Math.min(w * .5, y)).toFixed(0) + 'px';
  anim(b, s, [{transform:'translate(-50%,-100%) scaleY(.15)', opacity:0}, {transform:'translate(-50%,-100%) scaleY(1)', opacity:1, offset:.35}, {transform:'translate(-50%,-100%) scaleY(1)', opacity:.85, offset:.75}, {transform:'translate(-50%,-100%) scaleY(1.03)', opacity:0}], 950, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
}
const ASS_LEGIVEL = new Set(['phaedra', 'anubis', 'thalassa', 'helion', 'perseu', 'hercules', 'theron', 'leandros', 'kallias', 'chloris', 'erebos', 'odin', 'ra', 'panaceia', 'thor', 'freyja', 'isis']);   /* C3PO frente C: lendários novos no ritmo legível */   /* r6, r13, r14 */
/* r7: Ira do Olimpo (depois de 120 ações o dano cresce): faixa curta no meio da arena, uma vez por luta, e véu vinho nas bordas */
function fxIra(b){
  if (b.fast || b.iraVista) return; b.iraVista = true;
  const f = $('field'), scr = $('s-batalha'); if (!f) return;
  const s = fxEl('ira', f.clientWidth / 2, f.clientHeight * .42, '<b>Ira do Olimpo</b><small>O dano cresce a cada ação</small>');
  som('pesado', {intervalo:0, vol:.6});
  const kf = fxCalmo() ? [{opacity:0, transform:'translate(-50%,-50%)'}, {opacity:1, transform:'translate(-50%,-50%)', offset:.15}, {opacity:1, transform:'translate(-50%,-50%)', offset:.8}, {opacity:0, transform:'translate(-50%,-50%)'}]
    : [{opacity:0, transform:'translate(-50%,-50%) scaleX(.2)'}, {opacity:1, transform:'translate(-50%,-50%) scaleX(1)', offset:.18}, {opacity:1, transform:'translate(-50%,-50%) scaleX(1)', offset:.82}, {opacity:0, transform:'translate(-50%,-50%) scaleX(1.04)'}];
  s.animate(kf, {duration:2000, easing:'cubic-bezier(.2,.7,.3,1)', fill:'forwards'}).finished.then(() => s.remove());   /* tempo próprio: legível em qualquer velocidade */
  if (scr) scr.classList.add('ira');
}
/* C3PO (juiz): quem ainda não tem assinatura própria ganha forma por classe na cor do elemento
   (primitivas já provadas; assinatura sob medida por herói continua bem-vinda depois). */
function assinaturaGenerica(b, u, foes, allies){
  const cor = ELEM[u.elem].c, alvo = frontTarget(foes);
  if (u.cls === 'curandeiro'){ fxEgide(b, allies); return 260; }
  if (u.cls === 'tanque'){ if (alvo && alvo.bd) fxColuna(b, center(b, alvo), cor, false); fxTremor(b, 5, 0, 1); return 260; }
  if (u.cls === 'assassino'){ foes.slice(0, 2).forEach((t, i) => setTimeout(() => { if (t.bd) fxCorteX(b, center(b, t), cor); }, i * 120 / b.speed)); return 300; }
  if (u.cls === 'arqueiro'){ foes.forEach((t, i) => setTimeout(() => { if (t.bd) fxRaio(b, center(b, t), cor); }, i * 70 / b.speed)); return 240; }
  if (u.cls === 'mago'){ fxHalo(b, u, cor); if (alvo && alvo.bd) setTimeout(() => alvo.bd && fxColuna(b, center(b, alvo), cor, false), 140 / b.speed); return 300; }
  fxAnelChao(b, u, cor); if (alvo && alvo.bd) fxCorteX(b, center(b, alvo), cor); return 280;   /* guerreiro */
}
function assinaturaEspecial(b, u, foes, allies){
  if (b.fast || u.side !== 'hero' || u.colosso || especialSemAnimacao()) return 0;
  const f = ESP_ASSINATURA[C(u.cid).art] || assinaturaGenerica;
  /* r6: as assinaturas dos lendários e épicos correm num ritmo próprio (~1,2 s em qualquer velocidade); a espera devolvida
     continua na velocidade da luta, então a luta não fica mais lenta: o efeito só fica na tela durante o golpe */
  const fxl = $('fxl'); if (fxl && fxl.childElementCount > 36) return 0;   /* r14: tela já cheia (4x, AFK): pula só o enfeite; a luta segue igual */
  const rit = b.mode === 'afk' ? Math.max(1, b.speed) : b.speed <= 2 ? .75 : 1.5;   /* r14: legível até 2x; mais curto a 3x/4x; o AFK no ritmo da luta */
  const bA = ASS_LEGIVEL.has(C(u.cid).art) ? Object.create(b, {speed:{value:rit}}) : b;
  /* r8: enquanto o efeito dura, os números de dano desviam da zona dele (ao lado do corpo, descendo), em vez de atravessar o desenho */
  const ate = performance.now() + (bA !== b ? 1050 / bA.speed + 100 : 1300 / Math.max(1, b.speed) + 100);   /* r14: segue o ritmo escolhido */
  [...foes, ...(allies || [])].forEach(x => { if (x) x.assAte = ate; });
  try { return f(bA, u, foes, allies || []) || 0; } catch (e){ console.error(e); return 0; }
}
/* coluna que sobe do chão no alvo (sombra = rubra e escura, senão luz) */
function fxColuna(b, z, cor, sombra){
  const s = fxEl('coluna' + (sombra ? ' sombra' : ''), z.x, z.y + z.h * .5); s.style.setProperty('--ec', cor);
  s.style.width = (z.w * .7).toFixed(0) + 'px'; s.style.height = (z.h * 1.9).toFixed(0) + 'px';
  anim(b, s, [{transform:'scaleY(.05)', opacity:0}, {transform:'scaleY(1)', opacity:1, offset:.35}, {transform:'scaleY(1.05)', opacity:0}], 560, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
}
/* raio do céu até o alvo: zigue-zague que converge no ponto, núcleo branco e halo; pisca uma vez */
function fxRaio(b, z, cor){
  const f = $('field').getBoundingClientRect(), W = Math.round(f.width), H = Math.round(f.height), n = 7;
  let x = z.x + (Math.random() - .5) * 80, y = -10, d = `M${x.toFixed(0)} ${y}`;
  for (let i = 1; i <= n; i++){ x += (z.x - x) / (n - i + 1) + (i < n ? (Math.random() - .5) * 36 : 0); y = -10 + (z.y + 10) * i / n; d += ` L${x.toFixed(0)} ${y.toFixed(0)}`; }
  const s = fxEl('raio', 0, 0, `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${d}" stroke="${cor}" stroke-width="9" fill="none" opacity=".55" stroke-linejoin="bevel"/><path d="${d}" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="bevel"/></svg>`);
  anim(b, s, [{opacity:1}, {opacity:.2, offset:.25}, {opacity:1, offset:.45}, {opacity:0}], 300, 'linear').finished.then(() => s.remove());
  fxImpactoMagico(b, z, cor, 80);
}
/* clarão no campo inteiro (só um, curto e fraco: fotossensibilidade); some com movimento reduzido */
function fxClarao(b, cor, a){
  if (fxCalmo()) return;
  const s = fxEl('clarao', 0, 0); s.style.setProperty('--ec', cor);
  anim(b, s, [{opacity:a}, {opacity:0}], 160, 'ease-out').finished.then(() => s.remove());
}
/* maré de Poseidon: a onda pintada passa pela equipe e cada aliado ganha uma bolha d'água */
function fxMare(b, allies){
  const vivos = allies.filter(a => a.alive && a.bd); if (!vivos.length) return;
  const cs = vivos.map(a => center(b, a)), x0 = Math.min(...cs.map(c => c.x - c.w)), x1 = Math.max(...cs.map(c => c.x + c.w)), y = Math.max(...cs.map(c => c.y + c.h * .35));
  const w = (x1 - x0) * 1.25, cor = ELEM.agua.c;
  fxArte(b, 'vfx/agua-mare', {x:(x0 + x1) / 2, y}, w, w * vfxProp('vfx/agua-mare'),
    [{transform:'translate(-50%,-70%) translateX(-18%) scaleY(.4)', opacity:0}, {transform:'translate(-50%,-70%) translateX(0%) scaleY(1)', opacity:.95, offset:.4}, {transform:'translate(-50%,-70%) translateX(8%) scaleY(1.05)', opacity:0}], 760);
  vivos.forEach((a, i) => setTimeout(() => { if (!a.bd) return; const z = center(b, a);
    fxArte(b, ['vfx/neutro-escudo', cor], z, z.w * 1.15, z.w * 1.15, [{transform:'translate(-50%,-50%) scale(.3)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:.9, offset:.4}, {transform:'translate(-50%,-50%) scale(1.08)', opacity:0}], 640); }, (220 + i * 50) / b.speed));
}
/* eclipse de Nyxara: disco negro com coroa violeta sobre o grupo inimigo */
function fxEclipse(b, foes){
  const vivos = foes.filter(t => t.alive && t.bd); if (!vivos.length) return;
  const cs = vivos.map(t => center(b, t)), x = cs.reduce((s, c) => s + c.x, 0) / cs.length, y = Math.max(40, Math.min(...cs.map(c => c.y - c.h * .6)));
  const d = Math.max(90, Math.min(220, (Math.max(...cs.map(c => c.x)) - Math.min(...cs.map(c => c.x))) * .8 + 90));
  const s = fxEl('eclipse', x, y); s.style.width = s.style.height = d + 'px';
  anim(b, s, [{transform:'translate(-50%,-50%) scale(.2)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:1, offset:.35}, {transform:'translate(-50%,-50%) scale(1.04)', opacity:1, offset:.75}, {transform:'translate(-50%,-50%) scale(1.3)', opacity:0}], 900, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => s.remove());
}
/* entrada (só uma vez por unidade): herói chega correndo (pose de avanço, pernas da malha), inimigo surge do escuro.
   Deitado: pelos lados; em pé: de baixo (heróis) e de cima (inimigos). A linha da frente chega primeiro. */
function entradaCampo(b){
  const us = [...b.heroes, ...b.enemies].filter(u => u.dom && u.dom.classList.contains('entrando'));
  if (!us.length) return;
  if (palco(b)){ b.p3.entrada(); return; }
  const r = telaRetrato();
  us.forEach(u => {
    u.dom.classList.remove('entrando');
    const heroi = u.side === 'hero', atraso = ({frente:0, meio:1, tras:2}[u.row] || 0) * 90 + (u.pk || 0) * 40;
    const de = r ? `translate(-50%,-100%) translate(0px,${heroi ? 60 : -40}px)` : `translate(-50%,-100%) translate(${heroi ? -90 : 90}px,0px)`;
    if (heroi && u.sp){ u.sp.acao('avanco'); setTimeout(() => { if (u.alive && u.sp && u.sp.pose !== 'impacto') u.sp.acao('idle'); }, 520 + atraso); }
    if (u.boss && !heroi && !fxCalmo()){   /* r11: o chefe chega por último, cai do alto com peso e o chão sente */
      const dl = atraso + (b.chefeIntro ? 1500 : 380), base = 'translate(-50%,-100%)';
      u.dom.animate([{opacity:0, transform:`${base} translate(0px,-70px) scale(1.08)`, filter:'brightness(0)', easing:'cubic-bezier(.55,0,.9,.5)'},
        {opacity:1, transform:`${base} translate(0px,6px) scale(1.02,.97)`, filter:'brightness(.7)', offset:.62, easing:'ease-out'},
        {opacity:1, transform:`${base} translate(0px,0px)`, filter:'brightness(1)'}], {duration:820, delay:dl, fill:'backwards'});
      setTimeout(() => { if (b.cancel || BT !== b || !u.alive) return; fxTremor(b, 9, 0, 1); som('pesado', {intervalo:0, vol:.8}); fxPoeira(b, u, 2.2); }, dl + 820 * .62);
      return;
    }
    u.dom.animate([{opacity:0, transform:de, filter:heroi ? 'brightness(1)' : 'brightness(0)'}, {opacity:1, offset:.45},
      {opacity:1, transform:'translate(-50%,-100%) translate(0px,0px)', filter:'brightness(1)'}], {duration:heroi ? 520 : 700, delay:atraso, easing:'cubic-bezier(.2,.7,.3,1)', fill:'backwards'});
  });
}
/* v1.31: "Resolver agora" — o resto da luta roda no modo rápido (as mesmas regras de simulate). Só História e Central,
   nunca no AFK nem na Caçada Elemental (que tem tática própria). Com o AUTO desligado, os especiais passam a ser automáticos. */
const podeResolverAgora = b => !!b && !b.over && !b.cancel && ['story', 'atividade'].includes(b.mode) && !b.colosso && !b.limite;
function resolverAgora(){ const b = BT; if (!podeResolverAgora(b)) return; b.auto = true; b.fast = true; b.resolvida = true; b.paused = false; }
