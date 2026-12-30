/* =========================================================
   MENU DO SALÃO (v1.55) — pedido do dono: "um redesenho da tela inicial, quando clica em entrar no reino".
   Os heróis são a cena; a interface encosta nas bordas. Uma só ação grande (Ascensão), a missão da vez sempre à vista,
   os modos em lista com nome, e a navegação ao alcance do polegar. Estilo em css/99zc-menu-salao.css (#app.mn).
   Só muda a apresentação: botões, ids e funções são os de sempre. Para voltar ao anterior: S.settings.menuAntigo = true.
   ========================================================= */
(function(){
  const app = document.getElementById('app'); if (!app) return;
  const novo = () => !(typeof S === 'object' && S && S.settings && S.settings.menuAntigo);
  /* a missão da vez: a primeira pronta para coletar; senão a principal que falta */
  function missaoDaVez(){
    try { const L = [...mainMissions(), ...sideMissions()], m = L.find(x => x.p >= x.goal && !(S.mainClaimed[x.id] || (S.side && S.side.claimed[x.id]))) || L.find(x => x.p < x.goal); return m || null; } catch (e){ return null; }
  }
  let el = null;
  function trilha(){
    app.classList.toggle('mn', novo()); if (!novo()) { if (el) el.hidden = true; return; }
    if (!el){ el = document.createElement('button'); el.id = 'trilhaMissao'; el.className = 'hud trilha'; el.type = 'button'; el.onclick = () => { const m = $('missions'); if (m){ app.classList.toggle('missoes-abertas'); m.classList.toggle('collapsed', !app.classList.contains('missoes-abertas')); } }; app.appendChild(el); }
    const m = missaoDaVez(); el.hidden = !m; if (!m) return;
    const pronta = m.p >= m.goal, chave = [m.id, m.t, m.p, m.goal].join('|'); if (el.dataset.k === chave) return; el.dataset.k = chave;
    el.classList.toggle('pronta', pronta); el.setAttribute('aria-label', 'Missão: ' + m.t + (pronta ? ', recompensa pronta' : '') + '. Abrir missões');
    el.innerHTML = `<i aria-hidden="true"></i><span><small>${pronta ? 'Recompensa pronta' : 'Missão'}</small><b>${m.t}</b><u style="--p:${Math.min(1, m.p / Math.max(1, m.goal))}"></u></span>`;
  }
  /* computador: três objetivos com prêmio e a caçada do dia ocupam a lateral esquerda (v1.60) */
  let mesa = null;
  function premio(r){ return !r ? '' : r.gems ? `<em class="g">${fmt(r.gems)} diamantes</em>` : r.gold ? `<em>${fmt(r.gold)} dracmas</em>` : ''; }
  function painel(){
    if (!novo() || !matchMedia('(min-width:1100px) and (min-height:600px)').matches){ if (mesa) mesa.hidden = true; return; }
    if (!mesa){ mesa = document.createElement('div'); mesa.id = 'painelMesa'; mesa.className = 'hud painel-mesa'; app.appendChild(mesa); }
    mesa.hidden = false; let L = [], T = null; const pr = x => x.p >= x.goal, col = x => S.mainClaimed[x.id] || (S.side && S.side.claimed[x.id]);
    try { L = [...mainMissions(), ...sideMissions()].filter(x => !col(x)).sort((a, b) => pr(b) - pr(a)).slice(0, 3); T = titaDoDia(); } catch (e){}
    const k = L.map(x => [x.id, x.p, x.goal].join()).join('|') + (T && T.id); if (mesa.dataset.k === k) return; mesa.dataset.k = k;
    mesa.innerHTML = `<header><b>Objetivos</b><button type="button" data-t="1">Ver todos</button></header>` + L.map((x, i) => `<button type="button" class="pm-i${pr(x) ? ' ok' : ''}" data-i="${i}"><span><b>${x.t}</b><small>${pr(x) ? 'Coletar recompensa' : fmt(x.p) + ' de ' + fmt(x.goal)}</small></span>${premio(x.rw)}<u style="--p:${Math.min(1, x.p / Math.max(1, x.goal))}"></u></button>`).join('')
      + (T ? `<button type="button" class="pm-caca" data-c="1" style="background-image:linear-gradient(90deg,#140b10 4%,#140b10b8 46%,#140b1000),url(assets/elementais/${T.cena}.webp)"><small>Caçada Elemental de hoje</small><b>${T.n}</b><i>${T.t || ''}</i></button>` : '');
    mesa.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) return abrirAtividade('titas'); const x = L[b.dataset.i]; if (x && !pr(x) && x.go) return x.go(); e.stopPropagation(); if (!app.classList.contains('missoes-abertas')) el.click(); };
  }
  addEventListener('resize', () => painel());
  /* tocar fora fecha o painel de missões */
  app.addEventListener('click', e => { if (app.classList.contains('missoes-abertas') && !e.target.closest('#missions,#trilhaMissao,#painelMesa')){ app.classList.remove('missoes-abertas'); $('missions').classList.add('collapsed'); } });
  const base = window.renderMissions; if (typeof base === 'function') window.renderMissions = function(){ const r = base.apply(this, arguments); trilha(); painel(); return r; };
  trilha(); painel();
})();
