/* =========================================================
   v0.24: CAÇADA AOS TITÃS — apresentação caprichada (pedido do usuário: é o modo de que ele mais gosta).
   Só apresentação: regras, vida, dano e recompensas continuam os de ATIV.titas.
   - Painel do titã: nome, o que a mecânica está fazendo agora, vida grande com as marcas das faixas de
     recompensa (Bronze … Titânica), energia do especial, pontos ao vivo, faixa atual/próxima e os turnos que restam.
   - A barrinha sobre a cabeça do titã some (o painel mostra tudo; ela ficava atrás da fila de turnos).
   - Faixa alcançada: aviso dourado + sino suave. Últimos turnos: o contador pulsa em vermelho.
   - Abertura própria ("o titã desperta"): tremor do campo, poeira aos pés e um rugido moderado.
   - Vez do titã: as bordas da arena escurecem um instante. Celular em pé: o titã fica maior (CSS --tita-k).
   ========================================================= */
const TITA_VISUAL = {ultimos:3, rastroMs:450, avisoMs:2200, introMs:2400};
const titaDe = b => b && b.limite ? b.enemies.find(e => e.boss) : null;
const titaFaixas = () => typeof ATIV === 'object' && ATIV.titas ? ATIV.titas.faixas : [];
/* o que a mecânica do titã está fazendo agora (sem números: os valores ficam só na lógica) */
function titaMecTexto(T){
  if (T.mec === 'regen') return 'Regenera a cada turno';
  if (T.mec === 'furia') return T.furia ? 'Em fúria: golpes mais fortes' : 'Entra em fúria abaixo da metade';
  if (T.mec === 'invocar'){ const n = 3 - ((T.mecN || 0) % 3); return n === 1 ? 'Invoca crias no próximo turno' : `Invoca crias em ${n} turnos`; }
  if (T.mec === 'alternar') return T.resistEl && ELEM[T.resistEl] ? 'Resiste a ' + ELEM[T.resistEl].n : 'Muda a resistência a cada turno';
  return '';
}
function titaMontar(b){
  const scr = $('s-batalha'), velho = $('bTita'); if (velho) velho.remove();
  scr.classList.remove('tita-vez', 'tita-intro');
  const T = titaDe(b); scr.classList.toggle('tita-on', !!T); if (!T) return;
  T.tita = true; if (T.dom) T.dom.classList.add('tita');
  const marcas = titaFaixas().filter(x => x.f > 0).map(x => `<i class="tt-m" data-f="${x.f}" style="--f:${x.f}" title="${x.n}"></i>`).join('');
  const el = document.createElement('div'); el.id = 'bTita'; el.className = 'tita-hud';
  el.innerHTML = `<div class="tt-topo"><span class="tt-id"><b class="serif tt-n">${T.name}</b><small class="tt-mec"></small></span>
      <span class="tt-turnos"><small>Turnos</small><b>${b.limite}</b></span></div>
    <div class="tt-vida"><i class="tt-rec"></i><i class="tt-hp"></i>${marcas}</div><div class="tt-ener"><i></i></div>
    <div class="tt-base"><span class="tt-pts">⚔ <b>0</b> pts</span><span class="tt-faixa"></span></div>`;
  scr.appendChild(el); b.titaFaixa = 0; titaAtualizar(b);
}
function titaAtualizar(b){
  const el = $('bTita'), T = titaDe(b); if (!el || !T || b.fast) return;
  const pc = x => (Math.max(0, Math.min(1, x)) * 100).toFixed(2) + '%';
  const hp = T.hp / T.maxHp, dano = b.stats && b.stats.danoChefe || 0, f = dano / T.maxHp;
  el.querySelector('.tt-hp').style.width = pc(hp);
  /* rastro do dano: a faixa clara fica um instante onde a vida estava e depois alcança */
  const rec = el.querySelector('.tt-rec'), antes = parseFloat(rec.style.width || '100') / 100;
  if (hp >= antes) rec.style.width = pc(hp);
  else { clearTimeout(b.titaRecT); b.titaRecT = setTimeout(() => { rec.style.width = pc(T.hp / T.maxHp); }, TITA_VISUAL.rastroMs); }
  const en = el.querySelector('.tt-ener'); en.firstChild.style.width = pc(T.energy / 100); en.classList.toggle('cheia', T.energy >= 100);
  el.querySelector('.tt-mec').textContent = titaMecTexto(T);
  el.classList.toggle('furia', !!T.furia);
  el.querySelector('.tt-pts b').textContent = fmt(Math.round(dano));
  const fx = titaFaixas(); let i = 0; fx.forEach((x, k) => { if (f >= x.f) i = k; });
  el.querySelectorAll('.tt-m').forEach(m => m.classList.toggle('feita', f >= +m.dataset.f));
  const prox = fx[i + 1];
  el.querySelector('.tt-faixa').innerHTML = (fx[i] ? `<b>${fx[i].n}</b>` : '') + (prox ? ` · ${prox.n} em ${fmt(Math.max(0, Math.ceil(prox.f * T.maxHp - dano)))}` : '');
  const resta = Math.max(0, b.limite - (b.chefeTurnos || 0)), tt = el.querySelector('.tt-turnos'), tb = tt.querySelector('b');
  if (tb.textContent !== String(resta)){ tb.textContent = resta; tt.classList.toggle('fim', resta <= TITA_VISUAL.ultimos); tt.classList.remove('tic'); void tt.offsetWidth; tt.classList.add('tic'); }
  if (i > (b.titaFaixa || 0)){ b.titaFaixa = i; titaFaixaAviso(fx[i]); }
}
function titaFaixaAviso(x){
  const el = $('bTita'); if (!el || !x) return;
  el.querySelectorAll('.tt-aviso').forEach(a => a.remove());
  const a = document.createElement('div'); a.className = 'tt-aviso'; a.innerHTML = `<small>Faixa alcançada</small><b class="serif">${x.n}</b>`;
  el.appendChild(a); setTimeout(() => a.remove(), TITA_VISUAL.avisoMs);
  if (typeof som === 'function') som('estrela', {intervalo:0});
}
/* começo da vez do titã (logica.js, depois de contar o turno) */
function titaVez(b){
  if (b.fast || !titaDe(b)) return;
  titaAtualizar(b);
  const scr = $('s-batalha'); scr.classList.remove('tita-vez'); void scr.offsetWidth; scr.classList.add('tita-vez');
}
/* abertura da Caçada: o titã desperta */
async function titaIntro(b){
  const T = titaDe(b), el = $('bIntro');
  el.className = 'tita';
  el.innerHTML = `<small class="bi-k">Caçada aos Titãs</small><b>${T ? T.name : ''}</b><p class="bi-marco">${T && titaMecTexto(T) ? titaMecTexto(T) + ' · ' : ''}${b.limite} turnos</p>`;
  const scr = $('s-batalha'); scr.classList.add('tita-intro');   /* o painel espera a abertura acabar */
  await quadroLivre(); if (b.cancel || BT !== b){ scr.classList.remove('tita-intro'); return; }   /* a abertura só começa com a tela livre (apresentacao.js) */
  void el.offsetWidth; el.classList.add('on');
  const campo = $('field');
  if (campo && campo.animate) campo.animate([{translate:'0 0'}, {translate:'-6px 3px'}, {translate:'5px -3px'}, {translate:'-3px 2px'}, {translate:'0 0'}], {duration:620, delay:420, easing:'ease-out'});
  if (T && T.dom){
    T.dom.classList.add('desperta'); setTimeout(() => T.dom && T.dom.classList.remove('desperta'), TITA_VISUAL.introMs + 200);
    if (typeof somUnidade === 'function') setTimeout(() => { if (!b.cancel) somUnidade(T, 'desperta', {intervalo:0}); }, 420);
  }
  try { await sleep(b, TITA_VISUAL.introMs); } catch (e){}
  scr.classList.remove('tita-intro');
}
