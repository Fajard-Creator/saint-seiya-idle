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
  /* tocar fora fecha o painel de missões */
  app.addEventListener('click', e => { if (app.classList.contains('missoes-abertas') && !e.target.closest('#missions,#trilhaMissao')){ app.classList.remove('missoes-abertas'); $('missions').classList.add('collapsed'); } });
  const base = window.renderMissions; if (typeof base === 'function') window.renderMissions = function(){ const r = base.apply(this, arguments); trilha(); return r; };
  trilha();
})();
