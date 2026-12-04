/* ---------------- MERCADO / EVENTOS / CORREIO / CONFIG ---------------- */
/* v0.11.1: dracma e diamante pintados também na barra de recursos do topo */
(function trocarIconesHud(){
  const r = document.querySelectorAll('.resources .res');
  [['gold', 0], ['gems', 1]].forEach(([k, i]) => { const ic = r[i] && r[i].querySelector('svg.ico'); const h = iconeItem(k, ''); if (ic && h.startsWith('<img')) ic.outerHTML = h.replace('class="mat-ic"', 'class="ico ico-pint"'); });
})();
const SHOP = CONFIG.mercado;
function render_mercado(){
  /* v0.11.1: a arte mostra o PRODUTO (não a moeda); a moeda fica junto do preço */
  const moeda = cur => iconeItem(cur === 'gold' ? 'gold' : 'gems', cur === 'gold' ? '🪙' : '💎', 'preco-ic');
  $('b-mercado').innerHTML = `<div class="note">Valores ilustrativos. Monetização (VIP, passe, pacotes) ainda em estudo.</div><div class="shop">${SHOP.map(([n,k,p,cur], i) => `<div class="inv"><div class="ic">${MATERIAIS[k] ? iconeMaterial(k).replace('mat-ic', 'inv-ic') : iconeItem(k, cur === 'gold' ? '🏺' : '💎', 'inv-ic')}</div><b>${n}</b><br><button class="btn ${cur === 'gold' ? 'gold' : ''}" onclick="buy(${i})">${moeda(cur)} ${fmt(p)}</button></div>`).join('')}</div>`;
}
function buy(i){ const [n,k,p,cur] = SHOP[i]; if (S[cur] < p){ toast('Recursos insuficientes'); return; } S[cur] -= p; const q = {pocao:5, minerio:20, essencia:5, pergaminho:3}[k] || 1; S.inv[k] += q; save(); renderHud(); toast('Comprado: ' + n); }
function render_eventos(){ $('b-eventos').innerHTML = `
  <div class="evt"><h4>Festival Panatenaico</h4><p>Vença batalhas para acumular ramos de oliveira e troque por kits exclusivos. (protótipo)</p></div>
  <div class="evt" style="background:linear-gradient(120deg,#13294b,#3b145a)"><div class="evt-art">${heroSVG(C('hades'))}</div><h4>Destaque: Hades, Senhor do Submundo</h4><p>Personagem Mítico da categoria Lendária. Experimente o Judgment of the Underworld na Ascensão 3D.</p><br><button class="btn gold" onclick="openScreen('gacha')">Ir ao Oráculo</button></div>
  <div class="evt" style="background:linear-gradient(120deg,#5a1010,#1a0606)"><h4>Forja do Tártaro</h4><p>Masmorra temporária com chance de equipamentos <b style="color:#f87171">Primevos</b>.</p></div>`; }
function render_correio(){ $('b-correio').innerHTML = S.mail.map(m => `<div class="mail"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="${m.read ? '#777' : '#e6b84f'}" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
  <div><b>${m.t}</b><small>${m.from} — ${m.body}</small>${m.gems ? `<small class="mail-rw">${iconeItem('gems', '💎', 'preco-ic')} ${m.gems} diamantes</small>` : ''}${m.gold ? `<small class="mail-rw">${iconeItem('gold', '🪙', 'preco-ic')} ${fmt(m.gold)} dracmas</small>` : ''}</div>
  ${m.read ? '<span style="color:var(--txt-dim);font-size:12px">Coletado</span>' : `<button class="btn gold" onclick="readMail(${m.id})">Coletar</button>`}</div>`).join(''); }
function collectMail(id){ const m = S.mail.find(x => x.id === id); if (!m || m.read) return false; m.read = true; if (m.gems) S.gems += m.gems; if (m.gold) S.gold += m.gold; save(); som(m.gems ? 'diamante' : 'moeda'); return true; }
function readMail(id){ if (collectMail(id)){ renderHud(); render_correio(); } }
function definirSom(liga, vol){
  if (liga != null) S.settings.som = liga;
  if (vol != null){ S.settings.vol = Math.max(0, Math.min(1, +vol)); SOM.volume(S.settings.vol); }
  save(); if (S.settings.som !== false) som('moeda', {intervalo:0});
}
function definirMusica(liga, vol){
  if (liga != null) S.settings.musica = liga;
  if (vol != null) S.settings.volMus = Math.max(0, Math.min(1, +vol));
  save(); SOM.destravar(); SOM.musica.ligar();
}
function render_config(){ $('b-config').innerHTML = `
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Idioma / Language</b><br><small style="color:var(--txt-dim)">Textos do jogo em português ou inglês. Os gritos dos especiais são sempre em inglês.</small><br>${seletorIdiomaHTML()}</div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Efeitos sonoros</b><br><small style="color:var(--txt-dim)">Sons originais gerados pelo próprio jogo (golpes, magias, recompensas, interface).</small><br>
    <button class="btn ${S.settings.som !== false ? 'gold' : ''}" onclick="definirSom(${S.settings.som === false});render_config()">${S.settings.som !== false ? '🔊 Ligado' : '🔇 Desligado'}</button>
    <label style="margin-left:10px">Volume <input type="range" min="0" max="1" step=".05" value="${S.settings.vol != null ? S.settings.vol : .45}" onchange="definirSom(null, this.value)"></label></div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Música ambiente</b><br><small style="color:var(--txt-dim)">Trilha original gerada pelo jogo (coro grave, tambores de guerra, metais e sopro antigo). Muda com a tela: salão, mistério (Central e Oráculo), combate e ação.</small><br>
    <button class="btn ${S.settings.musica !== false ? 'gold' : ''}" onclick="definirMusica(${S.settings.musica === false});render_config()">${S.settings.musica !== false ? '🎵 Ligada' : '🔇 Desligada'}</button>
    <label style="margin-left:10px">Volume <input type="range" min="0" max="1" step=".05" value="${S.settings.volMus != null ? S.settings.volMus : .35}" oninput="definirMusica(null, this.value)"></label></div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Vozes dos heróis</b><br><small style="color:var(--txt-dim)">Cada herói tem voz própria e grita o nome do especial. Vozes criadas por um modelo aberto de voz a partir de uma descrição de cada personagem (provisórias).</small><br>
    <button class="btn ${S.settings.vozes !== false ? 'gold' : ''}" onclick="S.settings.vozes=${S.settings.vozes === false};save();render_config();if(S.settings.vozes!==false){SOM.prepararVozes(['hades']);setTimeout(()=>SOM.falar('hades'),400)}">${S.settings.vozes !== false ? 'Vozes ligadas' : 'Vozes desligadas'}</button></div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Taxa de quadros</b><br><small style="color:var(--txt-dim)">Sua tela: <b>${DESEMPENHO.hz} Hz</b>. "Automática" segue a tela (até 120 fps numa tela de 120 Hz, 144 numa de 144 Hz). Acima da taxa da tela não há ganho; numa tela de 60 Hz o máximo é 60. Limitar economiza bateria.</small><br>
    ${[['auto', `Automática (${Math.min(240, DESEMPENHO.hz)})`], ['120', '120 fps'], ['60', '60 fps'], ['30', '30 fps']].map(([v, n]) => `<button class="btn ${(S.settings.fps || 'auto') === v ? 'gold' : ''}" onclick="S.settings.fps='${v}';definirAlvoFps();save();render_config()">${n}</button>`).join(' ')}
    <button class="btn ${S.settings.mostrarFps ? 'gold' : ''}" style="margin-left:6px" onclick="S.settings.mostrarFps=!S.settings.mostrarFps;alternarMedidorFps(S.settings.mostrarFps);save();render_config()">${S.settings.mostrarFps ? '📈 FPS visível' : '📈 Mostrar FPS'}</button></div>
  ${CONFIG.dev.todosDesbloqueados ? `<div class="inv" style="text-align:left;margin-bottom:10px"><b>Modo teste: todos os personagens</b><br><small style="color:var(--txt-dim)">Desbloqueia quem você ainda não tem (marcado como teste, no nível da sua equipe) para ver a arte e jogar. Obter pelo Oráculo torna o personagem seu de verdade.</small><br>
    <button class="btn ${S.settings.todosTeste !== false ? 'gold' : ''}" onclick="alternarDesbloqueioTeste()">${S.settings.todosTeste !== false ? '🔓 Desbloqueados' : '🔒 Bloqueados'}</button></div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Modo teste: todos no máximo</b><br><small style="color:var(--txt-dim)">Todos os heróis no nível ${CONFIG.progressao.nivelMax}, ${ECO.estrelas.teto}★, com todas as habilidades ativas e passivas liberadas. Ao desligar, o progresso real de cada herói volta exatamente como era. Nada é gasto.</small><br>
    <button class="btn ${S.testeMax ? 'gold' : ''}" onclick="alternarTesteMax()">${S.testeMax ? 'Ligado (heróis no máximo)' : 'Desligado'}</button></div>` : ''}
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Perfil</b><br><small style="color:var(--txt-dim)">Nickname, avatar, moldura, título e estatísticas.</small><br><button class="btn" onclick="openProfile()">Abrir perfil</button></div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>Pré-visualizar evolução do cenário</b><br><small style="color:var(--txt-dim)">O cenário evolui com a História (independente dos personagens). Posições dos seis permanecem fixas. A prévia não altera o seu progresso.</small><br>
    <button class="btn" onclick="previsualizarCena(1)">Sala de Treinamento (Cap. 1)</button> <button class="btn" onclick="previsualizarCena(2)">Acrópole (Cap. 2+)</button>${cenaPreview ? ' <button class="btn" onclick="previsualizarCena(null)">Voltar ao cenário atual</button>' : ''}</div>
  <div class="inv" style="text-align:left;margin-bottom:10px"><b>KLEOS — Glória dos Heróis</b> <small style="color:var(--txt-dim)">· dados do protótipo</small><br><small style="color:var(--txt-dim)">Salvo apenas neste navegador (versão de save ${S.v}).</small><br><button class="btn red" onclick="askReset()">Reiniciar progresso</button></div>
  <div class="inv" style="text-align:left"><b>Desenvolvimento</b><br><small style="color:var(--txt-dim)">Guia de tokens e componentes reutilizáveis da interface.</small><br><button class="btn" onclick="openScreen('design')">Abrir sistema visual</button></div>`; }
/* tokens de cor gerados a partir da configuração (fonte única: RAR e ELEM) */
function applyThemeTokens(){
  const st = document.documentElement.style;
  Object.keys(RAR).forEach(k => { if (k !== 'mitico') st.setProperty('--r-' + k, RAR[k].hex); });
  Object.keys(ELEM).forEach(k => st.setProperty('--e-' + k, ELEM[k].c));
}
function render_design(){
  const sw = (v, n) => `<div class="ds-sw"><i style="background:var(${v})"></i><b>${n}</b>${v}</div>`;
  const tokens = ['--sp-1..6: 4 8 12 16 24 32px', '--rad-sm/md/lg/xl/pill: 6 10 14 18 999px', '--fs-xs..xxl: 11 12.5 15 18 22 30px',
    '--sh-1, --sh-2, --sh-glow (sombras)', '--dur-fast/med/slow: .15s .3s .6s · --ease-out, --ease-io', '--z-hud 10 · --z-screen 30 · --z-modal 90 · --z-toast 95'].join('\n');
  $('b-design').innerHTML = `<div class="note dev-note">Referência para quem desenvolve: todas as telas devem usar estes tokens e componentes. Cores de raridade e elemento vêm de <code>RAR</code>/<code>ELEM</code>; espaçamentos, raios, tipografia, sombras e tempos de animação vêm do <code>:root</code>.</div>
   <div class="ds-sec"><h3>Superfícies e acentos</h3><div class="ds-row">${[['--aegean','Fundo'],['--aegean-2','Painel'],['--aegean-3','Destaque frio'],['--wine','Vinho'],['--bronze','Bronze'],['--gold','Ouro'],['--gold-2','Ouro claro'],['--txt','Texto'],['--txt-dim','Texto suave'],['--ok','Sucesso'],['--alert','Alerta']].map(([v, n]) => sw(v, n)).join('')}</div></div>
   <div class="ds-sec"><h3>Raridades de personagem</h3><div class="ds-row">${CHAR_RAR.map(r => rbadge(r)).join(' ')}</div><small style="color:var(--txt-dim)">Mítico é exclusivo da categoria Lendária [v0.6/v0.7].</small></div>
   <div class="ds-sec"><h3>Raridades de equipamento</h3><div class="ds-row">${EQ_RAR.map(r => `<button class="item ${r === 'primevo' ? 'primevo' : ''}" style="--rc:${RAR[r].hex};width:76px">${itemSVG('arma', r)}<span>${RAR[r].n}</span></button>`).join('')}</div></div>
   <div class="ds-sec"><h3>Elementos</h3><div class="ds-row">${Object.keys(ELEM).map(e => `<span class="bon" style="--ec:${ELEM[e].c}">${elTag(e)}</span>`).join('')}</div></div>
   <div class="ds-sec ds-type"><h3>Tipografia</h3>
     <div class="serif" style="font-size:var(--fs-xxl)">Título · Cinzel 30</div><div class="serif" style="font-size:var(--fs-xl)">Seção · Cinzel 22</div>
     <div style="font-size:var(--fs-lg)">Destaque · Alegreya Sans 18</div><div style="font-size:var(--fs-md)">Texto padrão · Alegreya Sans 15</div>
     <div style="font-size:var(--fs-sm);color:var(--txt-dim)">Apoio · 12.5</div><div class="kicker">Rótulo em caixa alta</div></div>
   <div class="ds-sec"><h3>Botões e estados</h3><div class="ds-row"><button class="btn">Padrão</button><button class="btn gold">Principal</button><button class="btn red">Perigo</button><button class="btn" disabled>Desativado</button><button class="btn gold big">Chamada grande</button></div></div>
   <div class="ds-sec"><h3>Painéis, avisos e chips</h3><div class="ds-row" style="align-items:stretch">
     <div class="orn" style="padding:var(--sp-3);border-radius:var(--rad-lg);width:220px">Painel ornamentado (.orn)</div>
     <div class="note" style="width:240px;margin:0">Aviso informativo (.note)</div>
     <div class="lore" style="width:240px;margin:0"><b>Lore</b>Texto de história (.lore)</div>
     <div class="tabs" style="margin:0"><button class="on">Aba ativa</button><button>Aba</button></div></div></div>
   <div class="ds-sec"><h3>Tokens</h3><div class="ds-tok">${tokens}</div></div>`;
}
function askReset(){ modal(`<h3>Reiniciar progresso?</h3><p>Todo o progresso salvo neste navegador será apagado.</p><div class="row"><button class="btn red" onclick="doReset()">Reiniciar</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`); }
function doReset(){ try { localStorage.removeItem(SAVE_KEY); } catch(e){} S = defaultState(); save(); closeModal(); closeScreens(); }
function openNotif(){ const n = []; const nv = novidadesPerfil().length; if (nv) n.push(`🏅 ${nv} conquista(s) nova(s) no perfil.`); if (S.mail.some(m => !m.read)) n.push('📬 Você tem correspondência não coletada.'); const a = afkAmount(); if (a.gold > 500) n.push(`⏳ ${fmt(a.gold)} dracmas acumuladas no AFK.`); const d = DAILY().filter(x => (S.daily.p[x.k] || 0) < x.goal).length; if (d) n.push(`📜 ${d} missão(ões) diária(s) pendente(s).`); modal(`<h3>Notificações</h3><p>${n.join('<br>') || 'Nada novo por aqui.'}</p><button class="btn" onclick="closeModal()">Fechar</button>`); }
