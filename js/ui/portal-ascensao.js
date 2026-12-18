/* =========================================================
   PORTAL DA ASCENSÃO (v0.98) — pedido do proprietário: "o modo ascensao ta mt escondido, quero um destaque melhor pra
   ele, ja que em tese é o modo que temos mais capricho e até então é o nosso divisor de aguas".
   Antes, o atalho do Início só aparecia em telas largas (≥ 971 px); no celular a Ascensão ficava dentro da Escadaria.
   Agora é o destaque principal do Início em qualquer tela: guardião do próximo templo, progresso e "Entrar".
   ========================================================= */
function portalAscArte(g){
  return g.arte || (g.tita ? 'assets/titas/hiperion.webp' : g.tipo === 'quimera' ? 'assets/ascensao/carga-quimera.webp' : (g.img && ASSETS_IMG[g.img]) || 'assets/ascensao/carga-quimera.webp');
}
function renderPortalAsc(){
  const el = document.getElementById('portalAsc'); if (!el || typeof a3dEstado !== 'function') return;
  const E = a3dEstado(), n = E.max + 1;
  let g = null; try { g = typeof a3Guardiao === 'function' ? a3Guardiao(n) : null; } catch (e){ g = null; }
  const estrelas = Object.values(E.estrelas || {}).reduce((s, v) => s + Math.max(0, Math.min(3, v | 0)), 0);
  const chave = [n, estrelas, g && g.nome].join('|'); if (el.dataset.k === chave) return; el.dataset.k = chave;
  const nome = g ? g.nome : 'Guardião', cor = (g && g.cor) || '#e6b84f';
  el.innerHTML = `<button type="button" class="pa-card" onclick="abrirAscensao3D()" style="--pa-cor:${typeof cor === 'number' ? '#' + cor.toString(16).padStart(6, '0') : cor}" aria-label="Ascensão: entrar no templo ${n}">
    <span class="pa-arte" style="background-image:url(${portalAscArte(g || {})})"></span><span class="pa-brilho"></span>
    <span class="pa-txt"><small>Modo principal · 3D</small><b class="serif">Ascensão</b>
      <i>Templo ${String(n).padStart(2, '0')} · ${nome}</i>${E.max ? `<em>${E.max} ${E.max > 1 ? 'templos vencidos' : 'templo vencido'} · ${estrelas}★</em>` : '<em>Comece a subida</em>'}</span>
    <span class="pa-ir">Entrar<span aria-hidden="true">›</span></span></button>`;
}
