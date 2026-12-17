/* =========================================================
   MINIJOGOS da Central de Atividades (v0.11) — uma jogabilidade por modo.
   O núcleo (js/core/atividades.js) continua decidindo requisitos, tentativas,
   recompensas e anti-duplicação: cada minijogo só produz o "resultado da luta"
   ({win, ondas, danoChefe, hpFinal, ...}) que MODOS[id].concluir já entende,
   e usa os mesmos inimigos/atributos (dificuldade = a do modo).
   Provação de Equipe (batalha por turnos clássica) e Fendas (expedição com
   bênçãos + batalhas por turnos) continuam no motor de combate.
   Cada minijogo: {n, como (texto), musica, iniciar(J), passo(J, dt), tecla(J, e, desce), resultado(J, motivo), preparo(J)?}
   ========================================================= */
const MINIJOGOS = {};
let MJ = null;

/* ---------- utilidades comuns ---------- */
const mjRnd = (a, b) => a + Math.random() * (b - a);
const mjDano = (atk, def, mult = 1, fixo) => Math.max(1, Math.round(atk * mult * (220 / (220 + Math.max(0, def))) * (fixo ? 1 : mjRnd(.92, 1.08))));
const mjCabeca = cid => heroSVG(C(cid), {head:true});
const mjCorpo = cid => heroSVG(C(cid), {tier:S.owned[cid] ? tier(cid) : 0});
const mjMonstro = (key, head) => unitSVG({side:'enemy', key}, head);
/* imagem inteira do monstro pintado (titãs), ou o desenho vetorial */
function mjMonstroGrande(key, pose){
  const k = typeof sprite2dInimigo === 'function' && sprite2dInimigo(key), d = k && SPRITES_2D[k];
  if (d){ const P = d.poses[pose] && ASSETS_IMG[d.poses[pose].k] ? d.poses[pose] : d.poses.idle; return `<img src="${ASSETS_IMG[P.k]}" alt="" draggable="false" class="${d.olhaEsquerda ? '' : 'vira'}">`; }
  return mjMonstro(key, false);
}
/* heróis que entram no minijogo (respeita stats padronizados, vida carregada e excluídos) */
function mjEquipe(cfg){
  const ids = (cfg.equipe || S.team).filter(c => c && (cfg.stats ? cfg.stats[c] : S.owned[c]) && !(cfg.excluir || []).includes(c));
  return ids.map(cid => { const st = cfg.stats ? cfg.stats[cid] : heroStats(cid), c = C(cid), f = cfg.hp && cfg.hp[cid] != null ? cfg.hp[cid] : 1;
    return {cid, c, cls:c.cls, el:c.el, st, max:st.hp, hp:Math.max(0, Math.round(st.hp * f))}; }).filter(h => h.hp > 0);
}
const mjNivelEquipe = eq => eq.length ? eq.reduce((a, h) => a + (S.owned[h.cid] ? S.owned[h.cid].lvl : 1), 0) / eq.length : 1;
/* número flutuante no palco (x/y em %) */
function mjFlut(x, y, txt, cls = ''){
  const p = $('mjPalco'); if (!p) return;
  const d = document.createElement('div'); d.className = 'mj-flut ' + cls; d.textContent = txt;
  d.style.left = x + '%'; d.style.top = y + '%'; p.appendChild(d); setTimeout(() => d.remove(), 950);
}
const mjHud = html => { const h = $('mjHud'); if (h) h.innerHTML = html; };
const mjBarra = (v, cls = '') => `<span class="mj-barra ${cls}"><i style="width:${Math.max(0, Math.min(1, v)) * 100}%"></i></span>`;

/* ---------- ciclo de vida ---------- */
function abrirMinijogo(id, p, cfg, tok){
  const G = MINIJOGOS[id], M = ATIV.modos[id], scr = $('s-minijogo');
  if (MJ) fecharMinijogo();
  closeModal();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const arte = typeof arteAtiv === 'function' ? arteAtiv(id) : null;
  scr.className = 'screen mj mj-' + id; scr.dataset.musica = G.musica || 'combate';
  scr.innerHTML = `<div class="mj-bg" ${arte ? `style="background-image:url(${arte})"` : ''}></div><div class="mj-vin"></div>
    <header class="mj-top"><button class="back orn" onclick="sairMinijogo()" aria-label="Sair">✕</button>
      <div class="mj-tit"><small class="kicker">${p && p.hefesto ? 'Forja de Hefesto' : M.n} · ${G.n}</small><b>${cfg.titulo}</b></div>
      <div class="mj-hud" id="mjHud"></div>
      <button class="btn sm" onclick="pausarMinijogo()" title="Pausar (P)">❚❚</button></header>
    <main class="mj-palco" id="mjPalco"></main><footer class="mj-base" id="mjBase"></footer>
    <div class="mj-como" id="mjComo"></div><div class="mj-res" id="mjRes"></div>`;
  scr.classList.add('on');
  MJ = {id, p, cfg, tok, G, t:0, pausado:true, fim:false, raf:0, ult:0, stats:{dealt:0, taken:0}, derrotados:0, vel:1};
  G.iniciar(MJ);
  mostrarComoJogar();
  MJ.raf = requestAnimationFrame(passoMinijogo);
}
function mostrarComoJogar(){
  const J = MJ, G = J.G, box = $('mjComo');
  box.innerHTML = `<div class="mj-como-box orn"><small class="kicker">Como jogar</small><h3>${G.n}</h3><div class="mj-como-txt">${G.como}</div>
    ${G.preparo ? `<div class="mj-prep" id="mjPrep">${G.preparo(J)}</div>` : ''}
    <div class="row" style="justify-content:center"><button class="btn gold" onclick="comecarMinijogo()">Começar ›</button></div></div>`;
  box.classList.add('on');
}
function comecarMinijogo(){
  if (!MJ) return;
  $('mjComo').classList.remove('on');
  if (!MJ.comecou){ MJ.comecou = true; if (MJ.G.comecar) MJ.G.comecar(MJ); }
  MJ.pausado = false; MJ.ult = 0; som('abrir');
}
function pausarMinijogo(){
  if (!MJ || MJ.fim || !MJ.comecou) return;
  MJ.pausado = true;
  modal(`<h3>Pausa</h3><p>${MJ.G.n}</p><div class="row"><button class="btn gold" onclick="closeModal();if(MJ){MJ.pausado=false;MJ.ult=0;}">Continuar</button><button class="btn" onclick="closeModal();mostrarComoJogar()">Como jogar</button><button class="btn red" onclick="closeModal();sairMinijogo()">Sair</button></div>`);
}
function passoMinijogo(agora){
  if (!MJ || MJ.fim) return;
  MJ.raf = requestAnimationFrame(passoMinijogo);
  if (!$('s-minijogo').classList.contains('on')){ fecharMinijogo(); return; }   /* saiu da tela por outro caminho */
  const dt = MJ.ult ? Math.min(.05, (agora - MJ.ult) / 1000) : 0; MJ.ult = agora;
  if (MJ.pausado || document.hidden || !dt) return;
  const d = dt * MJ.vel; MJ.t += d;
  try { MJ.G.passo(MJ, d); } catch (e){ console.error(e); }
}
function terminarMinijogo(res){
  if (!MJ || MJ.fim) return;
  const J = MJ; J.fim = true; cancelAnimationFrame(J.raf);
  const R = Object.assign({win:false, stats:J.stats, derrotados:J.derrotados, hp:0, hpFinal:{}, mortos:[], tempo:J.t}, res);
  R.stats = Object.assign({dealt:0, taken:0}, R.stats);
  const out = resolverLuta(J.tok, R);
  setTimeout(() => { if (MJ === J) resultadoAtiv(J.id, J.p, R, out, $('mjRes'), 'fecharMinijogo()'); }, 650);
}
function sairMinijogo(){
  if (!MJ) return;
  const volta = MJ.p && MJ.p.hefesto ? 'forja' : 'atividades';   /* v0.79: desafio de Hefesto volta à Forja */
  if (MJ.fim){ fecharMinijogo(); openScreen(volta); return; }
  if (!MJ.comecou){ const J = MJ; fecharMinijogo(); delete S.atividades.lutas[J.tok]; save(); openScreen(volta); return; }   /* nem começou: nada é consumido */
  const antes = MJ.pausado; MJ.pausado = true;
  const conta = RECORDE.includes(MJ.id);
  modal(`<h3>Sair da partida?</h3><p>${conta ? 'A partida termina agora e conta o que você já conquistou.' : 'Nada é consumido: a tentativa só conta na vitória.'}</p>
    <div class="row"><button class="btn red" onclick="closeModal();encerrarMinijogo()">Sair</button><button class="btn" onclick="closeModal();if(MJ){MJ.pausado=${antes};MJ.ult=0;}">Continuar</button></div>`);
}
function encerrarMinijogo(){ if (!MJ || MJ.fim) return; const r = MJ.G.resultado ? MJ.G.resultado(MJ, 'saida') : {}; r.win = false; terminarMinijogo(r); }
function fecharMinijogo(){
  const J = MJ; MJ = null; if (!J) return;
  J.fim = true; cancelAnimationFrame(J.raf);
  try { if (J.G.fechar) J.G.fechar(J); } catch (_){}
  const scr = $('s-minijogo'); scr.classList.remove('on'); scr.innerHTML = '';
}
/* teclado: repassa ao minijogo ativo (P pausa) */
addEventListener('keydown', e => {
  if (!MJ || MJ.fim || !$('s-minijogo').classList.contains('on') || $('modal').classList.contains('on')) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
  if (e.code === 'KeyP' || e.code === 'Escape'){ if (MJ.comecou && !MJ.pausado) pausarMinijogo(); return; }
  if (!MJ.pausado && MJ.G.tecla && MJ.G.tecla(MJ, e, true) !== false) e.preventDefault();
});
addEventListener('keyup', e => { if (MJ && !MJ.fim && MJ.G.tecla && $('s-minijogo').classList.contains('on')) MJ.G.tecla(MJ, e, false); });
