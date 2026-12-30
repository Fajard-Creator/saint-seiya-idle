/* ---------------- MERCADO / EVENTOS / CORREIO / CONFIG ---------------- */
/* v0.11.1: dracma e diamante pintados também na barra de recursos do topo */
(function trocarIconesHud(){
  const r = document.querySelectorAll('.resources .res');
  [['gold', 0], ['gems', 1]].forEach(([k, i]) => { const ic = r[i] && r[i].querySelector('svg.ico'); const h = iconeItem(k, ''); if (ic && h.startsWith('<img')) ic.outerHTML = h.replace('class="mat-ic"', 'class="ico ico-pint"'); });
})();
/* v0.17: o Mercado da Ágora mudou para js/ui/mercado.js (regras em js/core/mercado.js, dados em js/config/mercado.js) */
/* v0.15: eventos de verdade (js/core/eventos.js): estado, duração, progresso, marcos e "Ir ao local" */
const ROT_ITEM_EVT = {kit_evento:['🎁', 'Kit do Festival'], bau_eq:['🎁', 'Baú de equipamentos'], bau_rec:['🧧', 'Baú raro']};
const rwEvtTxt = rw => Object.keys(rw).map(k => `${iconeItem(k, (ROT_ITEM_EVT[k] || ['•'])[0])} ${rw[k]}× ${(ROT_ITEM_EVT[k] || ['', k])[1]}`).join(' · ');
function irEvento(dest){
  som('abrir');
  if (dest === 'historia'){ closeScreens(); openScreen('historia'); }
  else if (dest === 'central') abrirAtividade();
  else if (dest === 'ruinas') abrirAtividade('ruinas');
  else if (dest === 'oraculo'){ const b = bannersAtivos().find(x => x.sazonal); if (b) bannerSel = b.id; oraculoAba = 'invocar'; openScreen('gacha'); }
  else if (dest === 'ascensao3d' && typeof abrirAscensao3D === 'function') abrirAscensao3D();
}
function resgatarEventoUI(id, i){ const r = resgatarMarcoEvento(id, i); if (!r.ok){ toast(r.msg); return; } save(); som('moeda'); toast(`Resgatado: ${rwEvtTxt(r.rw)}`); renderHud(); render_eventos(); }
function cartaoEvento(e){
  const st = estadoEvento(e), ed = edicaoEventos(), b = e.tipo === 'destaque' ? bannersAtivos().find(x => x.sazonal) : null;
  const cid = b && b.destaque && b.destaque[0], heroi = cid ? C(cid) : null;
  const tit = heroi ? `Destaque: ${heroi.n}${heroi.title ? `, ${heroi.title}` : ''}` : e.n;
  const fim = b ? b.fim : ed.fim;
  const estado = st.k === 'ativo' ? `<span class="evt-st on">Ativo · termina em ${tempoRestante(fim)}</span>`
    : st.k === 'bloqueado' ? '<span class="evt-st bloq">🔒 Bloqueado</span>' : '<span class="evt-st fim">Encerrado</span>';
  const arte = heroi ? `<div class="evt-art">${heroSVG(heroi)}</div>` : e.arte && typeof ASSETS_IMG === 'object' && ASSETS_IMG[e.arte] ? `<div class="evt-pint" style="background-image:url(${ASSETS_IMG[e.arte]})"></div>` : '';
  let corpo = '';
  if (st.k === 'bloqueado') corpo = `<div class="evt-bloq"><b>Por que está bloqueado:</b> ${st.motivo.join(' · ')}<br><b>Como liberar:</b> ${st.como}</div>`;
  else if (st.k === 'encerrado') corpo = `<div class="evt-bloq">${(st.motivo || []).join(' · ')}</div>`;
  else if (e.marcos){
    const s = virarEdicaoEvento(e), max = e.marcos[e.marcos.length - 1].p;
    corpo = `<div class="evt-prog"><div class="evt-barra"><i style="width:${Math.min(100, s.p / max * 100)}%"></i>${e.marcos.map(m => `<em class="${s.p >= m.p ? 'ok' : ''}" style="left:${m.p / max * 100}%"></em>`).join('')}</div>
      <small><b>${s.p}</b> ${plural(s.p, e.ponto1 || e.ponto, e.ponto)} nesta edição</small></div>
      <div class="evt-marcos">${e.marcos.map((m, i) => { const ok = s.p >= m.p, feito = s.res[i];
        return `<div class="evt-marco ${feito ? 'feito' : ok ? 'pronto' : ''}"><span><b>${m.p}</b> ${plural(m.p, e.ponto1 || e.ponto, e.ponto)}</span><span class="evt-rw">${rwEvtTxt(m.rw)}</span>
          ${feito ? '<span class="evt-ok">✔ Resgatado</span>' : ok ? `<button class="btn gold sm" onclick="resgatarEventoUI('${e.id}',${i})">Resgatar</button>` : `<span class="evt-falta">${plural(m.p - s.p, 'falta', 'faltam')} ${m.p - s.p}</span>`}</div>`; }).join('')}</div>`;
  }
  const locais = e.tipo === 'destaque' ? [{t:'Ir ao Oráculo', f:"irEvento('oraculo')"}, ...(cid === 'hades' && typeof MODELO_HADES === 'object' ? [{t:'Jogar a Ascensão', f:"irEvento('ascensao3d')"}] : [])] : (e.locais || []);
  const acoes = locais.map((l, i) => `<button class="btn ${i ? '' : 'gold'}" ${st.k !== 'ativo' ? 'disabled' : ''} onclick="${l.f}">${l.t}</button>`).join('');
  return `<article class="evt evt2 ${st.k}" style="--ec:${e.cor}">${arte}<div class="evt-txt">${estado}<h4>${tit}</h4><p>${heroi ? `${heroi.n} tem chance aumentada no banner sazonal enquanto ele durar.` : e.d}</p>
    ${corpo}<div class="evt-acoes">${acoes}</div></div></article>`;
}
function render_eventos(){ $('b-eventos').innerHTML = EVENTOS.lista.map(cartaoEvento).join(''); }
/* v0.15: opção de menos efeitos decorativos (o PDF pede; respeita também o "reduzir movimento" do sistema) */
function aplicarFxReduz(){ document.documentElement.classList.toggle('fx-reduz', !!(S && S.settings && S.settings.fxReduz)); }
function receberCorreio(){
  const pendentes = S.mail.filter(m => !m.read);
  if (!pendentes.length) return;
  pendentes.forEach(m => collectMail(m.id, true));
  save(); som('moeda'); renderHud(); render_correio(); toast('Mensagens coletadas · ' + pendentes.length);
}
function render_correio(){
  const n = S.mail.filter(m => !m.read).length;
  $('b-correio').innerHTML = (n > 1 ? `<button class="btn gold" onclick="receberCorreio()">Coletar tudo (${n})</button>` : '') + S.mail.map(m => `<div class="mail"><i class="mail-selo ${m.read ? 'lido' : ''}" aria-hidden="true"></i>
  <div><small class="mail-de">${m.from}</small><b>${m.id === 1 && S.nick && m.t ? m.t.replace('Arconte', S.nick) : m.t}</b><small>${m.body}</small>${m.gems ? `<small class="mail-rw">${iconeItem('gems', '💎', 'preco-ic')} ${m.gems} diamantes</small>` : ''}${m.gold ? `<small class="mail-rw">${iconeItem('gold', '🪙', 'preco-ic')} ${fmt(m.gold)} dracmas</small>` : ''}${m.itens ? `<small class="mail-rw">${rwEvtTxt(m.itens)}</small>` : ''}</div>
  ${m.read ? '<span style="color:var(--txt-dim);font-size:12px">Coletado</span>' : `<button class="btn gold" onclick="readMail(${m.id})">Coletar</button>`}</div>`).join(''); }
function collectMail(id, lote = false){ const m = S.mail.find(x => x.id === id); if (!m || m.read) return false; m.read = true; if (m.gems) ganharDiamantes(m.gems, 'Correio'); if (m.gold) S.gold += m.gold;
  for (const k in m.itens || {}) S.inv[k] = (S.inv[k] || 0) + m.itens[k]; if (!lote){ save(); if (!m.gems) som('moeda'); } return true; }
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
/* v0.12.3: Configurações em grupos curtos (Geral · Som · Desempenho · Conta); explicações longas viraram dica
   (title) e os modos de teste/desenvolvimento ficam recolhidos — a tela não parece um manual */
function render_config(){
  const lig = (on, a, b) => on ? a : b, vol = (v, d) => v != null ? v : d;
  const linha = (rot, dica, ctrl) => `<div class="cfg-l" ${dica ? `title="${dica}"` : ''}><span class="cfg-rot">${rot}</span><div class="cfg-c">${ctrl}</div></div>`;
  const som = S.settings.som !== false, mus = S.settings.musica !== false, voz = S.settings.vozes !== false;
  $('b-config').innerHTML = `<div class="cfg">
  ${typeof tudoMaxHTML === 'function' ? tudoMaxHTML() : ''}
  <section class="cfg-g"><h4 class="kicker">Geral</h4>
    ${typeof ABERTURA_VERSAO==='string' && /^\d+(?:\.\d+)+$/.test(ABERTURA_VERSAO)
      ? linha('Versão do jogo', '', '<strong class="notranslate" id="cfg-versao">v'+ABERTURA_VERSAO+'</strong>') : ''}
    ${linha('<span class="notranslate">Idioma / Language</span>', 'Textos do jogo em português ou inglês. Os gritos dos especiais são sempre em inglês.', seletorIdiomaHTML())}
  </section>
  <section class="cfg-g"><h4 class="kicker">Ascensão</h4>
    ${linha('Desbloquear tudo', '',
      `<button id="cfg-ascensao-livre" class="btn sm ${S.settings.a3Livre ? 'gold' : ''}" aria-pressed="${!!S.settings.a3Livre}" onclick="S.settings.a3Livre=!S.settings.a3Livre;save();render_config()">${lig(S.settings.a3Livre,'Ligado','Desligado')}</button>`)}
    <p class="note">Jogue qualquer templo. Fases adiantadas são treinos sem recompensas e não alteram a campanha.</p>
    ${S.settings.a3Livre ? '<button class="btn sm" onclick="abrirAscensao3D()">Escolher templo</button>' : ''}
  </section>
  <section class="cfg-g"><h4 class="kicker">Som</h4>
    ${linha('Efeitos', 'Sons originais gerados pelo próprio jogo (golpes, magias, recompensas, interface).',
      `<button class="btn sm ${som ? 'gold' : ''}" onclick="definirSom(${!som});render_config()">${lig(som, 'Ligado', 'Desligado')}</button><input type="range" aria-label="Volume dos efeitos" min="0" max="1" step=".05" value="${vol(S.settings.vol, .45)}" onchange="definirSom(null, this.value)">`)}
    ${linha('Música', 'Trilha original gerada pelo jogo; muda com a tela: salão, mistério (Central e Oráculo), combate e ação.',
      `<button class="btn sm ${mus ? 'gold' : ''}" onclick="definirMusica(${!mus});render_config()">${lig(mus, 'Ligada', 'Desligada')}</button><input type="range" aria-label="Volume da música" min="0" max="1" step=".05" value="${vol(S.settings.volMus, .35)}" oninput="definirMusica(null, this.value)">`)}
    ${linha('Estilo da trilha', 'Orquestra: faixas instrumentais originais gravadas para o jogo (geradas no computador por um modelo aberto de música). Sintetizada: a trilha leve criada na hora pelo jogo, sem baixar nada.',
      `<button class="btn sm ${S.settings.trilhaGravada !== false ? 'gold' : ''}" onclick="S.settings.trilhaGravada=true;definirMusica();render_config()">Orquestra</button><button class="btn sm ${S.settings.trilhaGravada === false ? 'gold' : ''}" onclick="S.settings.trilhaGravada=false;definirMusica();render_config()">Sintetizada</button>`)}
    ${linha('Efeitos dos golpes', 'Gravados: cada herói e monstro com sons próprios de arma, elemento e especial. Sintetizados: os sons leves criados na hora. Tocar um botão dá uma amostra.',
      `<button class="btn sm ${S.settings.efeitosGravados !== false ? 'gold' : ''}" onclick="S.settings.efeitosGravados=true;save();render_config();SOM.efeitos.demo()">Gravados</button><button class="btn sm ${S.settings.efeitosGravados === false ? 'gold' : ''}" onclick="S.settings.efeitosGravados=false;save();render_config();SOM.efeitos.demo()">Sintetizados</button>`)}
    ${linha('Vozes dos heróis', 'Cada herói grita o nome do especial.',
      `<button class="btn sm ${voz ? 'gold' : ''}" onclick="S.settings.vozes=${!voz};save();render_config();if(S.settings.vozes!==false){SOM.prepararVozes(['hades']);setTimeout(()=>SOM.falar('hades'),400)}">${lig(voz, 'Ligadas', 'Desligadas')}</button>`)}
  </section>
  <section class="cfg-g"><h4 class="kicker">Desempenho</h4>
    ${linha(`Quadros por segundo <small>· tela de ${DESEMPENHO.hz} Hz</small>`, '"Automática" segue a tela. Acima da taxa da tela não há ganho; limitar economiza bateria.',
      `${[['auto', `Auto (${Math.min(240, DESEMPENHO.hz)})`], ['120', '120'], ['60', '60'], ['30', '30']].map(([v, n]) => `<button class="btn sm ${(S.settings.fps || 'auto') === v ? 'gold' : ''}" onclick="S.settings.fps='${v}';definirAlvoFps();save();render_config()">${n}</button>`).join('')}`)}
    ${linha('Efeitos visuais', 'Reduzidos desliga brilhos, partículas e movimentos decorativos (cartas, fundos dos menus). Não muda nada no combate nem nos atributos.',
      `<button class="btn sm ${S.settings.fxReduz ? '' : 'gold'}" onclick="S.settings.fxReduz=false;aplicarFxReduz();save();render_config()">Completos</button><button class="btn sm ${S.settings.fxReduz ? 'gold' : ''}" onclick="S.settings.fxReduz=true;aplicarFxReduz();save();render_config()">Reduzidos</button>`)}
    ${linha('Mostrar FPS', '', `<button class="btn sm ${S.settings.mostrarFps ? 'gold' : ''}" onclick="S.settings.mostrarFps=!S.settings.mostrarFps;alternarMedidorFps(S.settings.mostrarFps);save();render_config()">${lig(S.settings.mostrarFps, 'Visível', 'Oculto')}</button>`)}
    ${linha('Retratos animados', 'Alguns heróis ganham um retrato em movimento na tela de detalhe (vídeo curto). Desligar economiza dados e bateria.',
      `<button class="btn sm ${S.settings.retratosVivos !== false ? 'gold' : ''}" onclick="alternarRetratosVivos();render_config()">${lig(S.settings.retratosVivos !== false, 'Ligados', 'Desligados')}</button>`)}
    ${linha('Animação da invocação', 'Cena do Oráculo: portal, cartas viradas uma a uma e entrada especial dos raros. Desligada, o resultado aparece direto (as chances não mudam).',
      `<button class="btn sm ${S.settings.cineInvocacao !== false ? 'gold' : ''}" onclick="S.settings.cineInvocacao=${S.settings.cineInvocacao === false};save();render_config()">${lig(S.settings.cineInvocacao !== false, 'Ligada', 'Desligada')}</button>`)}
  </section>
  <section class="cfg-g"><h4 class="kicker">Conta</h4>
    ${linha('Perfil', 'Nickname, avatar, moldura, título e estatísticas.', `<button class="btn sm" onclick="openProfile()">Abrir</button>`)}
    ${linha(`${PERFIL_QA ? 'Cópia da demonstração QA' : 'Cópia do progresso'} <small>· arquivo para não perder nada ou levar a outro aparelho</small>`, '',
      `<button class="btn sm" onclick="exportarProgresso()">Salvar cópia</button><button class="btn sm" onclick="importarProgresso()">Carregar cópia</button>${temProgressoAnterior() ? `<button class="btn sm" onclick="askRestaurarAnterior()">Voltar ao anterior</button>` : ''}`)}
    ${linha('Reiniciar progresso <small>· apaga tudo neste aparelho</small>', '', `<button class="btn sm red" onclick="askReset()">Reiniciar</button>`)}
  </section>
  ${PERFIL_QA || S.testeMax ? `<details class="cfg-g cfg-dev" ${S.testeMax ? 'open' : ''}><summary class="kicker">Testes e desenvolvimento</summary>
    ${CONFIG.dev.todosDesbloqueados ? `${linha('Todos os personagens (teste)', 'Desbloqueia quem você ainda não tem (marcado como teste, no nível da sua equipe) para ver a arte e jogar. Obter pelo Oráculo torna o personagem seu de verdade.',
      `<button class="btn sm ${S.settings.todosTeste !== false ? 'gold' : ''}" onclick="alternarDesbloqueioTeste()">${S.settings.todosTeste !== false ? 'Desbloqueados' : 'Bloqueados'}</button>`)}
    ${linha('Todos no máximo (teste)', `Todos os heróis no nível ${CONFIG.progressao.nivelMax}, ${ECO.estrelas.teto}★, com todas as habilidades liberadas. Ao desligar, o progresso real volta exatamente como era. Nada é gasto.`,
      `<button class="btn sm ${S.testeMax ? 'gold' : ''}" onclick="alternarTesteMax()">${S.testeMax ? 'Ligado' : 'Desligado'}</button>`)}` : ''}
    ${linha('Prévia do cenário', 'O cenário evolui com a História. A prévia não altera o seu progresso.',
      `<button class="btn sm" onclick="previsualizarCena(1)">Cap. 1</button><button class="btn sm" onclick="previsualizarCena(2)">Cap. 2+</button>${cenaPreview ? '<button class="btn sm" onclick="previsualizarCena(null)">Atual</button>' : ''}`)}
    ${linha('Sistema visual', 'Guia de tokens e componentes reutilizáveis da interface.', `<button class="btn sm" onclick="openScreen('design')">Abrir</button>`)}
  </details>` : ''}<p class="cfg-cred">Ícones: Lorc, Delapouite, Faithtoken e outros — game-icons.net — CC BY 3.0 · Fontes: Cinzel e Alegreya Sans — SIL OFL 1.1</p></div>`; }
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
function askReset(){ modal(`<h3>Reiniciar progresso?</h3><p>Apenas o progresso ${PERFIL_QA?'da demonstração QA':'desta conta'} neste navegador será apagado.</p><div class="row"><button class="btn red" onclick="doReset()">Reiniciar</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`); }
function doReset(){ try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + '-antes-do-maximo'); } catch(e){} S = defaultState(); save(); closeModal(); closeScreens(); }
function openNotif(){ const n = []; const nv = novidadesPerfil().length; if (nv) n.push(`🏅 ${nv} ${plural(nv, 'conquista nova', 'conquistas novas')} no perfil.`); if (S.mail.some(m => !m.read)) n.push('📬 Você tem correspondência não coletada.'); const a = afkAmount(); if (a.gold > 500) n.push(`⏳ ${fmt(a.gold)} dracmas acumuladas no AFK.`); const d = DAILY().filter(x => (S.daily.p[x.k] || 0) < x.goal).length; if (d) n.push(`📜 ${d} ${plural(d, 'missão diária pendente', 'missões diárias pendentes')}.`); modal(`<h3>Notificações</h3><p>${n.join('<br>') || 'Nada novo por aqui.'}</p><button class="btn" onclick="closeModal()">Fechar</button>`); }

/* v1.21: cópia de segurança do progresso em arquivo .json (área de transferência como reserva).
   Não muda o formato do salvo: o arquivo é o mesmo texto do localStorage. Também é o caminho para levar o progresso do site para o app. */
/* v1.22: a cópia leva a data em que foi feita (mostrada antes de carregar) */
function textoDoProgresso(){ save(); let txt; try { txt = localStorage.getItem(SAVE_KEY) || JSON.stringify(S); } catch(e){ txt = JSON.stringify(S); }
  try { const o = JSON.parse(txt); o.copiadoEm = Date.now(); return JSON.stringify(o); } catch(e){ return txt; } }
function exportarProgresso(){
  const txt = textoDoProgresso(), nome = 'kleos-progresso-' + new Date().toISOString().slice(0, 10) + '.json';
  /* v1.22: no celular (sobretudo no iPhone com o app instalado) o download costuma falhar calado; a folha de
     compartilhar do sistema deixa "Salvar em Arquivos" */
  try {
    const arq = typeof File === 'function' ? new File([txt], nome, {type:'application/json'}) : null;
    if (arq && navigator.canShare && navigator.share && navigator.canShare({files:[arq]}) && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)){
      navigator.share({files:[arq], title:'Cópia do progresso — KLEOS'}).then(() => toast('Cópia pronta: ' + nome), e => { if (!e || e.name !== 'AbortError') copiarProgresso(txt); });
      return;
    }
  } catch(e){}
  try {
    const url = URL.createObjectURL(new Blob([txt], {type:'application/json'}));
    const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Cópia salva: ' + nome);
  } catch(e){ copiarProgresso(txt); }
}
function copiarProgresso(txt){
  txt = txt || textoDoProgresso();
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('Progresso copiado. Cole num lugar seguro.'), () => toast('Não foi possível copiar.'));
  else toast('Este navegador não deixa salvar a cópia.');
}
function importarProgresso(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => confirmarImportacao(String(rd.result || '')); rd.onerror = () => toast('Não foi possível ler o arquivo.'); rd.readAsText(f); };
  inp.click();
}
let progressoParaCarregar = null;
function confirmarImportacao(txt){
  let s = null; try { s = JSON.parse(txt); } catch(e){}
  if (!s || typeof s !== 'object' || typeof s.v !== 'number' || !s.owned || !Array.isArray(s.team)){ toast('Arquivo inválido: não é um progresso do KLEOS.'); return false; }
  if (s.v > SAVE_VERSION){ toast('Esta cópia é de uma versão mais nova do jogo. Atualize a página e tente de novo.'); return false; }
  progressoParaCarregar = txt;
  const quando = s.copiadoEm ? ', feita em ' + new Date(s.copiadoEm).toLocaleString('pt-BR', {dateStyle:'short', timeStyle:'short'}) : '';
  modal(`<h3>Carregar esta cópia?</h3><p>O progresso atual deste aparelho será trocado pelo da cópia (nível ${s.plevel || 1}, ${Object.keys(s.owned).length} heróis${quando}). O atual fica guardado aqui: dá para voltar a ele em Configurações → Conta.</p>
    <div class="row"><button class="btn gold" onclick="aplicarImportacao()">Carregar</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`);
  return true;
}
function aplicarImportacao(){
  const txt = progressoParaCarregar; if (!txt) return;
  try {
    const atual = localStorage.getItem(SAVE_KEY);
    if (atual) localStorage.setItem(SAVE_KEY + '-antes-importar', atual);
    localStorage.setItem(SAVE_KEY, txt);
  } catch(e){ toast('Sem espaço no navegador para carregar a cópia.'); return; }
  S = migrateSave(JSON.parse(txt));   /* se algum temporizador salvar antes de recarregar, já grava a cópia nova */
  location.reload();
}
/* v1.22: o progresso guardado ao carregar uma cópia agora pode voltar (a crítica da 1.21 viu que ele ficava preso) */
function temProgressoAnterior(){ try { return !!localStorage.getItem(SAVE_KEY + '-antes-importar'); } catch(e){ return false; } }
function askRestaurarAnterior(){
  let s = null; try { s = JSON.parse(localStorage.getItem(SAVE_KEY + '-antes-importar')); } catch(e){}
  if (!s || !s.owned){ toast('Não há progresso anterior guardado.'); return false; }
  modal(`<h3>Voltar ao progresso anterior?</h3><p>Volta o progresso que estava neste aparelho antes de carregar a cópia (nível ${s.plevel || 1}, ${Object.keys(s.owned).length} heróis). O progresso de agora fica guardado no lugar dele.</p>
    <div class="row"><button class="btn gold" onclick="restaurarAnterior()">Voltar</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`);
  return true;
}
function restaurarAnterior(){
  try {
    const ant = localStorage.getItem(SAVE_KEY + '-antes-importar'); if (!ant) return;
    save(); const atual = localStorage.getItem(SAVE_KEY);
    localStorage.setItem(SAVE_KEY, ant); if (atual) localStorage.setItem(SAVE_KEY + '-antes-importar', atual);
    S = migrateSave(JSON.parse(ant));
  } catch(e){ toast('Não foi possível voltar ao progresso anterior.'); return; }
  location.reload();
}
