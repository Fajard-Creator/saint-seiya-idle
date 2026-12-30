/* =========================================================
   OPÇÕES RÁPIDAS DENTRO DAS LUTAS (v0.12) — pedido do usuário: mudar sem sair da batalha.
   Botão de engrenagem na batalha por turnos, na Escadaria e na Ascensão 3D.
   Pular a animação do especial, voz do especial, música e efeitos sonoros (as mesmas chaves das Configurações).
   ========================================================= */
const especialSemAnimacao = () => !!(typeof S === 'object' && S.settings && S.settings.pularEspecial);
const ENGRENAGEM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Zm8.2 4.6.1-1.2-.1-1.2 2-1.6-2-3.4-2.4 1a8 8 0 0 0-2-1.2L15.4 3h-3.8l-.4 2.6a8 8 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6-.1 1.2.1 1.2-2 1.6 2 3.4 2.4-1a8 8 0 0 0 2 1.2l.4 2.6h3.8l.4-2.6a8 8 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6Z"/></svg>';
function botaoOpcoesLuta(){ return `<button class="op-luta-bt" onclick="abrirOpcoesLuta(this)" title="Opções" aria-label="Opções da luta">${ENGRENAGEM_SVG}</button>`; }
/* Na Ascensão 3D o painel pausa a subida (o relógio do jogo para, como promete a travessia do chefe);
   fechar retoma só se foi este painel que pausou — a pausa do botão ❚❚ continua mandando. */
function fecharOpcoesLuta(){
  const p = $('opLuta'); if (p) p.remove();
  if (typeof A3 !== 'undefined' && A3 && A3._pausaOpcoes){ A3._pausaOpcoes = false; A3.pausado = false; A3.ult = performance.now(); }
}
function abrirOpcoesLuta(bt){
  const ja = $('opLuta'); if (ja){ fecharOpcoesLuta(); return; }
  if (typeof A3 !== 'undefined' && A3 && A3.vivo && !A3.acabou && !A3.pausado && bt.closest && bt.closest('#a3')){
    A3._pausaOpcoes = true; A3.pausado = true; A3.ult = performance.now();
    if (A3.onBlur) A3.onBlur();
    if (typeof SOM === 'object' && SOM.pararVoz) SOM.pararVoz();
  }
  const p = document.createElement('div'); p.id = 'opLuta'; p.className = 'op-luta';
  const linha = (rot, desc, on, acao, txtOn, txtOff) => `<div class="op-l"><div><b>${rot}</b><small>${desc}</small></div><button class="op-sw ${on ? 'on' : ''}" onclick="${acao}">${on ? txtOn : txtOff}</button></div>`;
  const desenhar = () => { const st = S.settings;
    const cons = typeof podeUsarConsumivel === 'function' && typeof BT !== 'undefined' && BT ? [['pocao', 'Poção de vida', 'Cura 30% da vida da equipe'], ['elixir', 'Elixir de energia', '+50 de energia para a equipe']]
      .filter(([k]) => (S.inv[k] || 0) > 0 && ['story', 'atividade'].includes(BT.mode)).map(([k, n, d]) => `<div class="op-l"><div><b>${n} (${S.inv[k]})</b><small>${d} · 1 por luta</small></div><button class="op-sw on" ${podeUsarConsumivel(BT, k) ? '' : 'disabled'} onclick="usarConsumivel(BT,'${k}');opLutaRedesenhar()">${(BT.usados || {})[k] ? 'Usado' : 'Usar'}</button></div>`).join('') : '';
    p.innerHTML = `<div class="op-topo"><b>Opções</b><button onclick="fecharOpcoesLuta()" aria-label="Fechar">✕</button></div>${cons}
      ${linha('Animação do especial', 'Tela cheia com a arte do herói', !st.pularEspecial, 'S.settings.pularEspecial=!S.settings.pularEspecial;save();opLutaRedesenhar()', 'Mostrar', 'Pular')}
      ${linha('Voz do especial', 'O herói grita o nome do golpe', st.vozes !== false, 'S.settings.vozes=S.settings.vozes===false;save();opLutaRedesenhar()', 'Ligada', 'Desligada')}
      ${linha('Música', '', st.musica !== false, 'definirMusica(S.settings.musica===false);opLutaRedesenhar()', 'Ligada', 'Desligada')}
      ${linha('Efeitos sonoros', '', st.som !== false, 'definirSom(S.settings.som===false);opLutaRedesenhar()', 'Ligados', 'Desligados')}`; };
  window.opLutaRedesenhar = desenhar; desenhar();
  document.body.appendChild(p);
  /* abre junto ao botão, sem sair da tela (celular em pé ou deitado) */
  const r = bt.getBoundingClientRect(), w = Math.min(300, innerWidth - 16);
  p.style.width = w + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
  /* deitado a tela é baixa: o painel inteiro cabe (sobe o quanto precisar; o CSS limita a altura e rola) */
  p.style.top = Math.max(8, Math.min(innerHeight - p.offsetHeight - 8, r.bottom + 6)) + 'px';
  const fora = e => { if (!p.isConnected){ removeEventListener('pointerdown', fora, true); return; } if (!p.contains(e.target) && !bt.contains(e.target)){ fecharOpcoesLuta(); removeEventListener('pointerdown', fora, true); } };
  setTimeout(() => addEventListener('pointerdown', fora, true), 0);
}
