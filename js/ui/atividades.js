/* =========================================================
   CENTRAL DE ATIVIDADES — interface (v0.10; mapa vertical na v0.15)
   v0.15: a Central abre num MAPA vertical agrupado por finalidade (cartas, equipamentos, armadura, evolução e
   desafios). Cada modo mostra o que dá, tentativas, progresso, reinício e o que falta para abrir. Tocar abre o
   detalhe; "‹" volta ao mapa. Em telas largas o mapa vira coluna à esquerda e o detalhe fica ao lado.
   (Antes: 5 + 5 botões nas laterais que, no celular, viravam faixas roladas para o lado sem descrição.)
   Componentes reutilizáveis: botão lateral, chips de informação, seletor de
   dificuldade, prévia de recompensa, barra de ações e resultado da batalha.
   ========================================================= */
let atSel = null, atUltimaArte = null, atRelogio = 0, atVista = 'hub';
const atLargo = () => matchMedia('(min-width:1100px) and (min-height:640px)').matches;
const atEsc = {equipe:{dif:null}, forja:{linha:0, fase:null}, ascensao:{cat:0, dif:null}, fendas:{dif:null}, guardioes:{etapa:null, equipe:null}, titas:{}};
const ROTULO_REC = {cartas:['🃏', 'Cartas'], gold:['🪙', 'Dracmas'], gems:['💎', 'Diamantes'], equip:['🛡', 'Equipamentos'], bau_eq:['🎁', 'Baús de equip.'], bau_rec:['🧧', 'Baús raros'], pocao:['🧪', 'Consumíveis'],
  fragAleat:['🧩', 'Fragmentos'], bilhetePers:['🎟', 'Bilhetes'], bilheteCarta:['🃏', 'Bilhetes de carta'], cosmetico:['🏅', 'Molduras e títulos']};
const recIcone = k => MATERIAIS[k] ? `<span class="at-rec" title="${MATERIAIS[k].n}" onclick="ondeObter('${k}')">${iconeMaterial(k)}</span>` : `<span class="at-rec" title="${(ROTULO_REC[k] || ['', k])[1]}">${iconeItem(k, (ROTULO_REC[k] || ['•'])[0])}</span>`;
const recMini = k => `<span class="at-rm" title="${MATERIAIS[k] ? MATERIAIS[k].n : (ROTULO_REC[k] || ['', k])[1]}">${MATERIAIS[k] ? iconeMaterial(k) : iconeItem(k, (ROTULO_REC[k] || ['•'])[0])}</span>`;
const arteAtiv = id => { const k = ATIV.modos[id].arte; return typeof ASSETS_IMG === 'object' && ASSETS_IMG[k] ? ASSETS_IMG[k] : null; };

/* ---------- abrir ---------- */
function abrirAtividade(id, o = {}){
  if (id && ATIV.modos[id]){ atSel = id; atVista = 'modo'; } else atVista = 'hub';
  if (o.material && id === 'ascensao'){ const i = ATIV.ascensao.categorias.findIndex(k => k.mat === o.material); if (i >= 0){ atEsc.ascensao.cat = i; atEsc.ascensao.dif = null; } }
  if (o.material && id === 'forja'){ const i = ATIV.forja.linhas.findIndex(l => l.mats[o.material]); if (i >= 0){ atEsc.forja.linha = i; atEsc.forja.fase = null; } }
  if (BT){ closeBattle(); }
  openScreen('atividades');
}
function render_atividades(){
  const scr = $('s-atividades');
  if (!atSel || !ATIV.modos[atSel]) atSel = [...ATIV.ordem.esq, ...ATIV.ordem.dir].find(atividadeLiberadaDeVerdade) || 'equipe';
  if (!scr.dataset.pronto){
    scr.dataset.pronto = 1;
    scr.innerHTML = `<div class="at-bg"><div class="at-bgi" id="atBgA"></div><div class="at-bgi" id="atBgB"></div></div><div class="at-vin"></div><div class="at-poeira"></div>
      <header class="at-top"><button class="back orn" onclick="voltarCentral()" aria-label="Voltar">‹</button>
        <div class="at-tit"><small class="kicker">Central de Atividades</small><h2 id="atNome"></h2><span id="atSub"></span></div>
        <div class="at-res" id="atRes"></div></header>
      <nav class="at-hub" id="atHub" aria-label="Atividades"></nav>
      <main class="at-palco" id="atPalco"></main><div class="at-intro" id="atIntro"></div>`;
  }
  /* arte central: troca com dissolução e um leve avanço de câmera */
  const url = atVista === 'hub' && !atLargo() ? 'assets/arte150/atividades.webp' : arteAtiv(atSel);
  if (url !== atUltimaArte){
    const a = $('atBgA'), b = $('atBgB'), ativa = a.classList.contains('on') ? a : b, nova = ativa === a ? b : a;
    nova.style.backgroundImage = url ? `url(${url})` : ''; nova.style.setProperty('--cor', ATIV.modos[atSel].cor);
    nova.classList.remove('on'); void nova.offsetWidth; nova.classList.add('on'); ativa.classList.remove('on');
    atUltimaArte = url;
  }
  scr.style.setProperty('--at', ATIV.modos[atSel].cor);
  const M = ATIV.modos[atSel], noModo = atVista === 'modo' || atLargo();
  scr.classList.toggle('vhub', !noModo); scr.classList.toggle('vmodo', noModo);
  $('atNome').textContent = noModo ? M.n : 'Atividades'; $('atSub').textContent = noModo ? M.sub : 'Escolha pela finalidade';
  $('atRes').innerHTML = `<span>🪙 ${fmt(S.gold)}</span><span>💎 ${fmt(S.gems)}</span>`;
  const hub = $('atHub'), rol = hub.scrollTop; hub.innerHTML = hubAtividades(); hub.scrollTop = rol;
  $('atPalco').innerHTML = noModo ? palcoAtividade(atSel) : '';
  if (noModo && !S.atividades.intro[atSel] && atividadeLiberada(atSel)) mostrarIntro(atSel); else $('atIntro').classList.remove('on');
  clearInterval(atRelogio);
  atRelogio = setInterval(() => { if (!$('s-atividades').classList.contains('on')){ clearInterval(atRelogio); return; } const r = document.getElementById('atReinicio'); if (r) r.textContent = textoReinicio(ATIV.modos[atSel].reset); document.querySelectorAll('#atHub .at-ic.rei').forEach(x => { const v = reinicioCurto(x.dataset.r); if (x.textContent !== v) x.textContent = v; }); const x = document.getElementById('atExp'); if (x && atSel === 'torre') x.innerHTML = htmlExploracao(); }, 1000);
}
/* ---------- mapa da Central (v0.15) ---------- */
function hubAtividades(){
  return ATIV.grupos.map(g => `<section class="at-grupo"><header><h3>${g.n}</h3><small>${g.d}</small></header>
    <div class="at-grade">${g.modos.map(id => itemAtividade(id, g)).join('')}</div></section>`).join('');
}
function reinicioCurto(tipo){
  if (tipo === 'nenhum') return 'Permanente';
  return `${tipo === 'semanal' ? 'Semanal' : 'Diária'} · ↻ ${textoReinicio(tipo).replace('Reinicia em ', '').replace(/ \d+s$/, '')}`;
}
function itemAtividade(id, g){
  const M = ATIV.modos[id], lib = atividadeLiberada(id), deVerdade = atividadeLiberadaDeVerdade(id), url = arteAtiv(id), t = tentativasMax(id), st = statusCurto(id), ch = [];
  if (!lib) ch.push(`<span class="at-ic bloq">🔒 ${faltasAtividade(id).join(' · ')}</span>`);
  else {
    if (t && id !== 'forja'){ const r = tentativasRestantes(id); ch.push(`<span class="at-ic ${r ? 'ok' : 'zero'}">⚔ ${r}/${t} hoje</span>`); }
    if (st) ch.push(`<span class="at-ic">${st}</span>`);
    ch.push(`<span class="at-ic rei" data-r="${M.reset}">${reinicioCurto(M.reset)}</span>`);
    if (!deVerdade) ch.push('<span class="at-ic teste">aberta para teste</span>');
  }
  return `<div class="at-item ${atSel === id ? 'on' : ''} ${lib ? '' : 'bloq'}" role="button" tabindex="0" data-id="${id}" style="--c:${M.cor}"
      onclick="abrirModoCentral('${id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();abrirModoCentral('${id}')}">
    <span class="at-item-arte" style="${url ? `background-image:url(${url})` : ''}"></span>
    <span class="at-item-txt"><span class="at-item-nome"><b>${M.n}</b>${g && g.n === M.sub ? '' : `<small>${M.sub}</small>`}</span><span class="at-item-foco">${M.foco}</span>
      <span class="at-item-recs">${M.recursos.slice(0, 6).map(recMini).join('')}</span><span class="at-item-st">${ch.join('')}</span></span>
    ${avisoColetavel(id) ? '<i class="dot on"></i>' : ''}</div>`;
}
function abrirModoCentral(id){ atSel = id; atVista = 'modo'; som('abrir'); render_atividades(); const p = $('atPalco'); if (p) p.scrollTop = 0; }
/* "‹": do detalhe volta ao mapa (no celular); do mapa (ou em tela larga) sai da Central */
function voltarCentral(){ if (atVista === 'modo' && !atLargo()){ atVista = 'hub'; render_atividades(); } else closeScreens(); }
function statusCurto(id){
  const h = estadoModo(id).hist;
  if (id === 'torre') return `Andar ${h.max || 0}`;
  if (id === 'guardioes') return `${h.max || 0}/${ATIV.guardioes.etapas} etapas`;
  if (id === 'ruinas') return `${ruinasDoCiclo().filter(r => r.nos.every(Boolean)).length}/3 ruínas`;
  if (id === 'infinito') return `Etapa ${rodadaInfinito().etapa}`;
  if (id === 'forja') return `Fases ${ATIV.forja.linhas.map((l, i) => forjaMax(i)).join(' · ')}`;
  return '';
}
function textoReinicio(tipo){
  if (tipo === 'nenhum') return 'Progresso permanente';
  const t = agoraConfiavel(), off = ECO.invocacao.resetHoraUTC * 3600e3, dia = 864e5;
  let prox = Math.floor((t - off) / dia + 1) * dia + off;
  if (tipo === 'semanal'){ const d = new Date(prox - off), w = (d.getUTCDay() + 6) % 7; prox += ((7 - w) % 7) * dia; }
  const ms = Math.max(0, prox - t), h = Math.floor(ms / 3600e3), m = Math.floor(ms % 3600e3 / 60e3), s = Math.floor(ms % 60e3 / 1e3);
  return `Reinicia em ${h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : h + 'h ' + String(m).padStart(2, '0') + 'min ' + String(s).padStart(2, '0') + 's'}`;
}

/* ---------- palco (componente reutilizável) ---------- */
function palcoAtividade(id){
  const M = ATIV.modos[id], lib = atividadeLiberada(id), faltas = faltasAtividade(id);
  if (!lib) return `<div class="at-card bloqueado"><h3>🔒 Atividade bloqueada</h3><p>${M.foco}</p>
    <ul class="at-req">${requisitosLista(id)}</ul><p class="note">Cada atividade abre quando os recursos que ela dá passam a ser úteis.</p>
    <div class="at-acoes"><button class="btn" onclick="regrasAtividade('${id}')">📜 Regras e recompensas</button></div></div>`;
  const U = UI_ATIV[id], t = tentativasMax(id);
  const corpo = U.corpo();   /* primeiro o corpo: ele fixa a dificuldade/etapa escolhida que as ações usam */
  const jogo = typeof MINIJOGOS === 'object' && MINIJOGOS[id] && !CONFIG.dev.minijogosDesligados ? MINIJOGOS[id].n : id === 'fendas' ? 'Expedição com bênçãos' : '';
  const chips = [jogo ? `<span class="at-chip jogo" title="Jogabilidade deste modo">◈ <b>${jogo}</b></span>` : '', t && id !== 'forja' ?`<span class="at-chip">⚔ Tentativas <b>${tentativasRestantes(id)}/${t}</b></span>` : '',
    `<span class="at-chip" id="atReinicio">${textoReinicio(M.reset)}</span>`, ...(U.chips ? U.chips() : [])].filter(Boolean).join('');
  const ac = U.acoes ? U.acoes() : [];
  return `<div class="at-card">
    <div class="at-info"><p class="at-foco">${M.foco}${faltas.length ? ` <span class="at-teste">aberta para teste · requer ${faltas.join(', ')}</span>` : ''}</p>
      <div class="at-chips">${chips}</div><div class="at-recs"><small>Recursos</small>${M.recursos.map(recIcone).join('')}</div></div>
    <div class="at-corpo">${corpo}</div>
    <div class="at-acoes"><button class="btn" onclick="regrasAtividade('${id}')">📜 Regras e recompensas</button>
      ${ac.map(a => `<button class="btn ${a.cls || ''}" ${a.dis ? 'disabled' : ''} ${a.tit ? `title="${a.tit}"` : ''} onclick="${a.f}">${a.t}</button>`).join('')}</div></div>`;
}
function requisitosLista(id){
  const r = ATIV.modos[id].req || {}, L = [];
  if (r.nivel) L.push([S.plevel >= r.nivel, `Nível da conta ${r.nivel} (atual ${S.plevel})`]);
  if (r.fase) L.push([S.chapter > 1 || S.stage >= r.fase, `História: fase 1-${r.fase}`]);
  if (r.capitulo) L.push([S.chapter - 1 >= r.capitulo, `Concluir o Capítulo ${r.capitulo}`]);
  if (r.sistema) L.push([!faltasAtividade(id).some(f => f.includes(sistema(r.sistema).n)), `${sistema(r.sistema).n} liberadas em um personagem (${reqTexto(sistema(r.sistema).req)})`]);
  return L.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✔' : '✖'} ${t}</li>`).join('');
}
const chipsDif = (n, sel, max, f, rot = i => i) => `<div class="at-difs">${Array.from({length:n}, (_, k) => { const i = k + 1, ok = i <= max + 1;
  return `<button class="at-dif ${i <= max ? 'feita' : ''} ${i === sel ? 'sel' : ''}" ${ok ? `onclick="${f}(${i})"` : 'disabled'}>${ok ? rot(i) : '🔒'}</button>`; }).join('')}</div>`;
const previa = (tit, rw) => `<div class="at-previa"><small>${tit}</small><div>${textoRw(rw)}</div></div>`;

/* ---------- conteúdo por modo ---------- */
const UI_ATIV = {
  equipe:{
    corpo(){
      const D = difsProvacao(), h = estadoModo('equipe').hist, max = h.max != null ? h.max : -1;
      const sel = atEsc.equipe.dif != null ? atEsc.equipe.dif : Math.min(D.length - 1, max + 1);
      atEsc.equipe.dif = sel;
      const P = ATIV.equipe.pesos[sel], tot = Object.values(P).reduce((a, b) => a + b, 0);
      return `<div class="at-lista-dif">${D.map((E, i) => { const ok = i <= max + 1;
        return `<button class="at-dif-lg ${i === sel ? 'sel' : ''} ${i <= max ? 'feita' : ''}" ${ok ? `onclick="atEsc.equipe.dif=${i};render_atividades()"` : 'disabled'}><b>${ok ? E.n : '🔒 ' + E.n}</b><small>Nv ${i + 1} · ${ATIV.equipe.cartas[i]} cartas${i <= max ? ' · ✔' : ''}</small></button>`; }).join('')}</div>
        <div class="at-probs"><small>Chances por carta nesta dificuldade</small><div class="at-barra">${ECO.cartas.raridades.filter(r => P[r] > 0).map(r => `<i style="flex:${P[r]};background:${RAR[r].hex}" title="${RAR[r].n} ${(P[r] / tot * 100).toFixed(1)}%"></i>`).join('')}</div>
          <div class="at-leg">${ECO.cartas.raridades.map(r => `<span style="color:${RAR[r].hex}">${RAR[r].n} ${(P[r] / tot * 100).toFixed(0)}%</span>`).join('')}</div></div>
        ${previa('Recompensa da vitória', {cartas:ATIV.equipe.cartas[sel], mats:{selo:ATIV.equipe.extra(sel).selo}, gold:ATIV.equipe.extra(sel).gold})}`;
    },
    acoes(){ const i = atEsc.equipe.dif, h = estadoModo('equipe').hist, max = h.max != null ? h.max : -1, r = tentativasRestantes('equipe');
      return [{t:'⚡ Conclusão rápida', f:`rapidaUI('equipe',{dif:${i}})`, dis:!(i <= max) || !r, tit:'Só em dificuldade já vencida'}, {t:'⚔ Desafiar', cls:'gold', f:`iniciarLutaAtiv('equipe',{dif:${i}})`, dis:!r}]; },
  },
  forja:{
    chips(){ const L = ATIV.forja.linhas[atEsc.forja.linha]; return [`<span class="at-chip">↻ Repetições <b>${tentativasRestantes('forja', L.id)}/${ATIV.forja.tentativasPorLinha}</b> nesta linha</span>`]; },
    corpo(){
      const F = ATIV.forja, li = atEsc.forja.linha, L = F.linhas[li], max = forjaMax(li);
      const f = atEsc.forja.fase && atEsc.forja.fase <= max + 1 ? atEsc.forja.fase : Math.min(F.fases, max + 1); atEsc.forja.fase = f;
      return `<div class="tabs at-tabs">${F.linhas.map((x, i) => `<button class="${i === li ? 'on' : ''}" onclick="atEsc.forja.linha=${i};atEsc.forja.fase=null;render_atividades()">${x.n}<small>${forjaMax(i)}/${F.fases}</small></button>`).join('')}</div>
        ${chipsDif(F.fases, f, max, 'selForja', i => i % F.chefeACada === 0 ? '☠' + i : i)}
        ${previa(f > max ? `1ª vitória da fase ${f} (recompensa dobrada, não consome tentativa)` : `Repetir a fase ${f}`, rwForja(li, f, f > max))}
        <div class="at-nota">Alimenta a armadura exclusiva (piloto: Hades) · <a href="#" onclick="detAba='armadura';detailReturn='atividades';openDetail('hades');return false">ver armadura</a></div>`;
    },
    acoes(){ const li = atEsc.forja.linha, f = atEsc.forja.fase, max = forjaMax(li), r = tentativasRestantes('forja', ATIV.forja.linhas[li].id);
      return [{t:'⚡ Conclusão rápida', f:`rapidaUI('forja',{linha:${li},fase:${f}})`, dis:!(f <= max) || !r}, {t:f > max ? '⚔ Conquistar fase' : '⚔ Repetir fase', cls:'gold', f:`iniciarLutaAtiv('forja',{linha:${li},fase:${f}})`, dis:f <= max && !r}]; },
  },
  ascensao:{
    corpo(){
      const A = ATIV.ascensao, ci = atEsc.ascensao.cat, K = A.categorias[ci], max = ascMax(ci);
      const d = atEsc.ascensao.dif && atEsc.ascensao.dif <= max + 1 ? atEsc.ascensao.dif : Math.min(A.dificuldades, max + 1); atEsc.ascensao.dif = d;
      const tem = K.mat === 'gold' ? S.gold : S.inv[K.mat] || 0;
      return `<div class="tabs at-tabs">${A.categorias.map((x, i) => `<button class="${i === ci ? 'on' : ''}" onclick="atEsc.ascensao.cat=${i};atEsc.ascensao.dif=null;render_atividades()">${x.mat === 'gold' ? '🪙' : iconeMaterial(x.mat)} ${x.n}<small>${ascMax(i)}/${A.dificuldades}</small></button>`).join('')}</div>
        <div class="at-nota">Você tem <b>${fmt(tem)}</b> ${K.mat === 'gold' ? 'dracmas' : MATERIAIS[K.mat].n} · uso: ${K.mat === 'gold' ? 'evolução em geral' : MATERIAIS[K.mat].uso}</div>
        ${chipsDif(A.dificuldades, d, max, 'selAsc')}
        ${previa(`Nv. inimigo ${ATIV.ascensao.nivel(d)} · dificuldade ${d}${d % 5 === 0 ? ' (guardião)' : ''}`, previaAscensao(ci, d))}`;
    },
    acoes(){ const ci = atEsc.ascensao.cat, d = atEsc.ascensao.dif, r = tentativasRestantes('ascensao');
      return [{t:'⚡ Conclusão rápida', f:`rapidaUI('ascensao',{cat:${ci},dif:${d}})`, dis:!(d <= ascMax(ci)) || !r}, {t:'⚔ Desafiar', cls:'gold', f:`iniciarLutaAtiv('ascensao',{cat:${ci},dif:${d}})`, dis:!r}]; },
  },
  torre:{
    chips(){ return [`<span class="at-chip">🏆 Maior andar <b>${torreMax()}</b></span>`]; },
    corpo(){
      const m = torreMax(), a = m + 1, T = ATIV.torre, prox = Math.ceil(a / T.marcoACada) * T.marcoACada;
      const andares = [a + 2, a + 1, a, m, m - 1].filter(x => x >= 1 && x <= T.andares);
      return `<div class="at-torre"><div class="at-andares">${andares.map(x => `<div class="at-andar ${x === a ? 'prox' : x <= m ? 'feito' : ''} ${x % T.chefeACada === 0 ? 'chefe' : ''}"><b>${x}</b><small>${x === a ? 'próximo' : x <= m ? '✔' : x % T.chefeACada === 0 ? 'chefe' : ''}</small></div>`).join('')}</div>
        <div class="at-torre-info">${previa(`Marco do andar ${prox}`, T.marco(prox))}<div id="atExp">${htmlExploracao()}</div></div></div>`;
    },
    acoes(){ const a = torreMax() + 1; return [{t:`⚔ Desafiar andar ${a}`, cls:'gold', f:`iniciarLutaAtiv('torre',{andar:${a}})`, dis:a > ATIV.torre.andares}]; },
  },
  defesa:{
    chips(){ const h = estadoModo('defesa').hist; return [`<span class="at-chip">🏆 Recorde <b>${h.recorde || 0}</b> ${plural(h.recorde || 0, 'onda', 'ondas')}</span>`]; },
    corpo(){
      const h = estadoModo('defesa').hist, D = ATIV.defesa, ofs = ofertasMissoes(), ativas = missoesAtivas(), agora = agoraConfiavel(), env = estadoModo('defesa').dd.enviadas || [];
      return `<div class="at-marcos">${D.marcos.map(m => `<span class="at-marco ${txFeita('defesa:marco:' + m.o) ? 'feito' : ''}" title="${textoRw(m.rw).replace(/<[^>]+>/g, '')}"><b>${m.o}</b><small>ondas</small></span>`).join('')}</div>
        ${previa('Por onda defendida (cresce a cada onda)', D.porOnda(Math.max(1, h.recorde || 5)))}
        <div class="at-missoes"><b class="serif">Missões de defesa</b> <small>${ativas.length}/${D.missoes.slots} em andamento · os personagens continuam livres nos outros modos</small>
          ${ativas.map(x => { const m = D.missoes.modelos[x.mi], pr = Math.min(1, (agora - x.ini) / (x.fim - x.ini)), fim = agora >= x.fim;
            return `<div class="at-missao ativa"><div><b>${m.n}</b><small>${x.cids.map(c => C(c).n).join(', ')}</small><div class="at-mbar"><i style="width:${pr * 100}%"></i></div></div>
              ${fim ? `<button class="btn gold sm" onclick="coletarMissaoUI('${x.id}')">Coletar</button>` : `<small>${Math.ceil((x.fim - agora) / 60e3)} min</small>`}</div>`; }).join('')}
          ${ofs.filter(i => !env.includes(i)).map(i => { const m = D.missoes.modelos[i];
            return `<div class="at-missao"><div><b>${m.n}</b><small>${m.h} h · ${m.req.n} personagens${m.req.cls ? ' (1 ' + CLASSES[m.req.cls] + ')' : ''} · ${textoRw(m.rw)}</small></div>
              <button class="btn sm" ${ativas.length >= D.missoes.slots ? 'disabled' : ''} onclick="escolherMissaoUI(${i})">Enviar</button></div>`; }).join('')}</div>`;
    },
    acoes(){ const h = estadoModo('defesa').hist, r = tentativasRestantes('defesa');
      return [{t:'⚡ Defesa rápida', f:`rapidaUI('defesa',{})`, dis:!h.reais || !r, tit:`Recompensa de ${Math.floor((h.recorde || 0) * ATIV.defesa.rapida)} ondas (80% do recorde)`}, {t:'🛡 Defender a cidadela', cls:'gold', f:`iniciarLutaAtiv('defesa',{})`, dis:!r}]; },
  },
  ruinas:{
    corpo(){
      const R = ATIV.ruinas, L = ruinasDoCiclo(), h = estadoModo('ruinas').hist, ic = {grupo:'⚔', bau:'🎁', chefe:'☠'};
      return `<div class="at-ruinas">${L.map((r, ri) => { const M = R.modelos[r.m], D = R.dificuldades[r.d], k = proxNoRuina(r), limpa = (h.limpas || {})[M.id + ':' + r.d];
        return `<div class="at-ruina ${k < 0 ? 'feita' : ''}"><b>${M.n}</b><small>${D.n} · Nv ${D.nivel}${limpa ? ' · exploração rápida liberada' : ''}</small>
          <div class="at-nos">${R.nos.map((t, i) => `<span class="at-no ${r.nos[i] ? 'feito' : i === k ? 'prox' : ''}" title="${t}">${ic[t]}</span>`).join('<i></i>')}</div>
          <div class="row">${k < 0 ? '<span class="note">Explorada neste ciclo ✔</span>' : `<button class="btn gold sm" onclick="explorarRuinaUI(${ri})">${R.nos[k] === 'bau' ? '🎁 Abrir baú' : R.nos[k] === 'chefe' ? '☠ Enfrentar o guardião' : '⚔ Limpar grupo'}</button>
            ${limpa ? `<button class="btn sm" onclick="rapidaUI('ruinas',{r:${ri}})">⚡ Rápida</button>` : ''}`}</div></div>`; }).join('')}</div>
        <div class="at-nota">Chances de raridade (Comum→Primevo) por dificuldade: ${R.dificuldades.map(D => `${D.n}: ${hfDistribuicao(D.pesosEquip).map(x => x + '%').join('/')}`).join(' · ')}</div>`;
    },
  },
  fendas:{
    chips(){ return modsFendas().map(x => `<span class="at-chip mod" title="${descMod(x)}">✶ ${MODIFICADORES[x.k].n}</span>`); },
    corpo(){
      const e = estadoModo('fendas'), run = e.c.run, F = ATIV.fendas, h = e.hist, max = h.max != null ? h.max : -1;
      if (run && !run.fim){
        const ic = {batalha:'⚔', elite:'☠', evento:'✦'};
        const tem = (run.bencaos || []).map(id => BENCAOS_FENDA.find(b => b.id === id)).filter(Boolean);
        if (run.oferta) return `<div class="at-bencaos"><b class="serif">Bênção da fenda</b><small>Vitória! Escolha uma bênção — elas se acumulam até o guardião.</small>
          <div class="at-bencao-lista">${run.oferta.map(id => { const B = BENCAOS_FENDA.find(b => b.id === id); return `<button class="at-bencao" onclick="escolherBencaoUI('${id}')"><b>✶ ${B.n}</b><small>${B.d}</small></button>`; }).join('')}</div>
          ${tem.length ? `<div class="at-nota">Já tem: ${tem.map(b => b.n).join(' · ')}</div>` : ''}</div>`;
        const vivos = S.team.filter(c => c && S.owned[c]).map(c => `<span class="at-hp" title="${C(c).n}"><i style="width:${(run.hp[c] != null ? run.hp[c] : 1) * 100}%"></i></span>`).join('');
        return `<div class="at-mapa">${run.mapa.map((cam, ci) => `<div class="at-camada ${ci < run.camada ? 'feita' : ci === run.camada ? 'atual' : ''}">${cam.map((no, lado) => {
            const ev = no.ev && F.eventos.find(x => x.id === no.ev), esc = ci === run.camada && run.escolha === lado;
            return `<button class="at-fno ${esc ? 'sel' : ''}" ${ci === run.camada ? `onclick="escolherFendaUI(${lado})"` : 'disabled'} title="${ev ? ev.d : no.t}">${ic[no.t]}<small>${ev ? ev.n : no.t === 'elite' ? 'Elite' : 'Batalha'}</small></button>`; }).join('')}</div>`).join('<i class="at-seta">›</i>')}
          <i class="at-seta">›</i><div class="at-camada ${run.camada >= F.camadas ? 'atual' : ''}"><span class="at-fno chefe">☠<small>Guardião</small></span></div></div>
          <div class="at-nota">Fenda ${F.dificuldades[run.dif].n} · vida da equipe: ${vivos} ${run.atk ? `· +${Math.round(run.atk * 100)}% ataque` : ''} ${run.tesouros ? `· ${run.tesouros} relicário(s)` : ''}${tem.length ? ` · bênçãos: ${tem.map(b => b.n).join(', ')}` : ''}</div>`;
      }
      const d = atEsc.fendas.dif != null && atEsc.fendas.dif <= max + 1 ? atEsc.fendas.dif : Math.min(F.dificuldades.length - 1, max + 1); atEsc.fendas.dif = d;
      return `${run && run.fim ? `<div class="at-nota">Última expedição: ${run.fim === 'vitoria' ? 'concluída ✔' : 'interrompida'}.</div>` : ''}
        <div class="at-lista-dif">${F.dificuldades.map((D, i) => `<button class="at-dif-lg ${i === d ? 'sel' : ''} ${(h.concluidas || {})[i] ? 'feita' : ''}" ${i <= max + 1 ? `onclick="atEsc.fendas.dif=${i};render_atividades()"` : 'disabled'}><b>${i <= max + 1 ? 'Fenda ' + D.n : '🔒'}</b><small>Nv ${D.nivel}${(h.concluidas || {})[i] ? ' · ✔' : ''}</small></button>`).join('')}</div>
        <div class="at-mods">${modsFendas().map(x => `<div><b>✶ ${MODIFICADORES[x.k].n}</b><small>${descMod(x)}</small></div>`).join('')}</div>
        ${previa('Recompensa ao derrotar o guardião dimensional', F.conclusao(d))}`;
    },
    acoes(){
      const e = estadoModo('fendas'), run = e.c.run, r = tentativasRestantes('fendas');
      if (run && !run.fim){ const chefe = run.camada >= ATIV.fendas.camadas;
        return [{t:'✖ Abandonar expedição', f:`abandonarFendaUI()`}, {t:chefe ? '☠ Enfrentar o guardião' : '› Seguir pelo caminho', cls:'gold', f:`seguirFendaUI()`, dis:!!run.oferta || (!chefe && run.escolha == null)}]; }
      const d = atEsc.fendas.dif;
      return [{t:'⚡ Conclusão rápida', f:`rapidaUI('fendas',{dif:${d}})`, dis:!(e.hist.concluidas || {})[d] || !r}, {t:'🌀 Entrar na fenda', cls:'gold', f:`iniciarFendaUI(${d})`, dis:!r}];
    },
  },
  infinito:{
    chips(){ const e = estadoModo('infinito'); return [`<span class="at-chip">🏆 Recorde histórico <b>${e.hist.recorde || 0}</b> ${plural(e.hist.recorde || 0, 'etapa', 'etapas')}</span>`, `<span class="at-chip">Pontos da rodada <b>${pontosInfinito(e)}</b></span>`]; },
    corpo(){
      const e = estadoModo('infinito'), R = rodadaInfinito(), cond = condicaoInfinito(), pts = pontosInfinito(e);
      return `<div class="at-cond"><b>Condição do ciclo: ${cond.n}</b><small>${cond.d}</small></div>
        <div class="at-nota">Etapa atual <b>${R.etapa}</b> · etapas ${R.met.etapas} · sem baixas ${R.met.semBaixa} · dano ${fmt(R.met.dano)} · derrotados ${R.met.derrotados}</div>
        <div class="at-exaustos"><small>Exaustos até o fim da rodada:</small> ${R.exaustos.length ? R.exaustos.map(c => `<span class="at-mini">${heroSVG(C(c), {head:true})}</span>`).join('') : '<span class="note">nenhum</span>'}</div>
        <div class="at-marcos">${ATIV.infinito.marcos.map(m => { const feito = R.marcos[m.p], pode = pts >= m.p && !feito;
          return `<button class="at-marco ${feito ? 'feito' : pode ? 'pronto' : ''}" ${pode ? `onclick="marcoInfinitoUI(${m.p})"` : 'disabled'} title="${textoRw(m.rw).replace(/<[^>]+>/g, '')}"><b>${m.p}</b><small>${feito ? '✔' : 'pts'}</small></button>`; }).join('')}</div>
        <div class="at-nota">Recorde de ${ATIV.infinito.recordeCosmetico} etapas libera a moldura e o título "Sem Fim". Ranking: depende de servidor (preparado).</div>`;
    },
    acoes(){ const e = estadoModo('infinito'); return [{t:'💧 Restaurar vida (1/dia)', f:`restaurarInfinitoUI()`, dis:!!e.dd.restaurou}, {t:'👥 Trocar equipe', f:`BT_RETURN='atividades';openScreen('equipe')`}, {t:`⚔ Etapa ${rodadaInfinito().etapa}`, cls:'gold', f:`iniciarLutaAtiv('infinito',{})`}]; },
  },
  guardioes:{
    corpo(){
      const G = ATIV.guardioes, max = guardMax(), et = atEsc.guardioes.etapa && atEsc.guardioes.etapa <= max + 1 ? atEsc.guardioes.etapa : Math.min(G.etapas, max + 1);
      if (atEsc.guardioes.etapa !== et) atEsc.guardioes.equipe = null;
      atEsc.guardioes.etapa = et;
      const pool = poolGuardioes(et);
      if (!atEsc.guardioes.equipe) atEsc.guardioes.equipe = montarEquipeLivre(pool.slice().sort((a, b) => CHAR_RAR.indexOf(C(b).r) - CHAR_RAR.indexOf(C(a).r))).filter(Boolean);
      const esc = atEsc.guardioes.equipe, chefe = ENEMIES[G.guardiao[(et - 1) % G.guardiao.length]];
      return `${chipsDif(G.etapas, et, max, 'selGuard')}
        <div class="at-nota">Guardião: <b>${chefe.n}</b> · personagens de teste com <b>Nv ${G.nivel(et)}</b>, <b>${G.estrelas}★</b> e equipamento padrão (iguais para todos; não entram na coleção)</div>
        <div class="at-pool">${pool.map(c => { const on = esc.includes(c), meu = S.owned[c] && !S.owned[c].teste;
          return `<button class="at-pp ${on ? 'on' : ''}" onclick="togGuard('${c}')" title="${C(c).n} · ${CLASSES[C(c).cls]}">${heroSVG(C(c), {head:true})}<small>${C(c).n}</small><em>${meu ? 'seu' : 'teste'}</em></button>`; }).join('')}</div>
        ${previa(et <= max ? 'Etapa concluída: treino livre (sem nova recompensa)' : '1ª conclusão', G.recompensa(et))}`;
    },
    acoes(){ const et = atEsc.guardioes.etapa; return [{t:`⚔ Desafiar etapa ${et} (${(atEsc.guardioes.equipe || []).length}/6)`, cls:'gold', f:`iniciarLutaAtiv('guardioes',{etapa:${et},equipe:atEsc.guardioes.equipe})`, dis:!(atEsc.guardioes.equipe || []).length}]; },
  },
  titas:{
    chips(){ const T = titaPorId(atEsc.titas.sel) || titaDoDia(), r = (estadoModo('titas').hist.rec || {})[T.id]; return [`<span class="at-chip">🏆 ${T.n} · <b>${r ? fmt(r.pts) : 0}</b> pts${r ? " · " + faixaTita(r.f).n : ""}</span>`]; },
    corpo(){
      /* v0.25/v0.26: os 7 titãs (um por dia da semana) para escolher; o de hoje vale a caçada (recompensa), os outros são treino livre */
      const H = titaDoDia(), T = titaPorId(atEsc.titas.sel) || H, hoje = T.id === H.id, r = (estadoModo('titas').hist.rec || {})[T.id], fr = hoje && r ? r.f : -1, k = !T.cena && sprite2dInimigo(T.key);
      const sel = ATIV.titas.chefes.map(c => `<button class="at-ts ${c.id === T.id ? 'on' : ''}" onclick="selTita('${c.id}')">${c.cena ? `<img src="assets/elementais/${c.cena}-mini.webp" alt="" loading="lazy">` : ''}<b>${c.n}</b>${c.id === H.id ? '<em>Hoje</em>' : ''}</button>`).join('');
      const arte = T.cena ? `<div class="at-tita-arte cena" style="background-image:url(assets/elementais/${T.cena}.webp)"></div>` : k ? `<div class="at-tita-arte">${sprite2dMiniHTML(k)}</div>` : '';
      return `<div class="at-tita-sel">${sel}</div>
        <div class="at-tita">${arte}<div><b class="serif">${T.n}</b>${T.t ? `<i class="at-tita-ep">${T.t}</i>` : ''}<p>${T.d}</p><small>${hoje ? `Elemental de hoje (gira a cada dia) · ${ATIV.titas.turnosChefe} turnos do elemental por caçada` : 'Treino livre: não gasta caçada, sem recompensa e sem recorde'}</small></div></div>
        <div class="at-nota">Égide · ${EGIDE.cargas} cargas por luta. Ative antes da vez do elemental para reduzir em ${Math.round(EGIDE.reducao * 100)}% o dano direto dele nesse turno. Guarde uma carga para quando a energia dele estiver cheia.</div>
        ${hoje ? `<div class="at-faixas">${ATIV.titas.faixas.map(x => `<div class="at-faixa ${fr >= x.f ? 'feita' : ''}"><b>${x.n}</b><small>${x.f ? Math.round(x.f * 100) + '% da vida' : 'qualquer dano'}</small><span>${textoRw(x.rw)}</span></div>`).join('')}</div>` : ''}`;
    },
    acoes(){ const r = tentativasRestantes('titas'), H = titaDoDia(), T = titaPorId(atEsc.titas.sel) || H, rec = (estadoModo('titas').hist.rec || {})[H.id];
      const treino = {t:'⚔ Treinar', cls:T.id === H.id ? '' : 'gold', f:`iniciarLutaAtiv('titas',{treino:1,tita:'${T.id}'})`, tit:'Luta livre: não gasta caçada, sem recompensa'};
      if (T.id !== H.id) return [treino];
      if (!r) return [treino];
      return [treino, {t:'⚡ Caçada rápida', f:`rapidaUI('titas',{})`, dis:!rec || !r, tit:'Usa o seu recorde contra este elemental'}, {t:'🗡 Caçar', cls:'gold', f:`iniciarLutaAtiv('titas',{})`}]; },
  },
};
function selTita(id){ atEsc.titas.sel = id; render_atividades(); }
function selForja(f){ atEsc.forja.fase = f; render_atividades(); }
function selAsc(d){ atEsc.ascensao.dif = d; render_atividades(); }
function selGuard(e){ atEsc.guardioes.etapa = e; atEsc.guardioes.equipe = null; render_atividades(); }
function togGuard(c){ const L = atEsc.guardioes.equipe; const i = L.indexOf(c); if (i >= 0) L.splice(i, 1); else if (L.length < 6) L.push(c); else toast('Máximo de 6'); render_atividades(); }
function htmlExploracao(){
  const x = exploracaoTorre(), e = estadoModo('torre');
  if (!x.m) return '<div class="at-exp"><b>Exploração automática</b><small>Conquiste o 1º andar para os espectros começarem a explorar por você.</small></div>';
  const h = Math.floor(x.horas), m = Math.floor((x.horas - h) * 60);
  return `<div class="at-exp"><b>Exploração automática</b><small>${h}h ${String(m).padStart(2, '0')}min acumuladas (máx. ${ATIV.torre.explorar.capHoras} h) · ritmo do andar ${x.m}</small><div>${textoRw(x.rw)}</div>
    <div class="row"><button class="btn gold sm" ${x.horas < 1 / 60 ? 'disabled' : ''} onclick="coletarTorreUI()">Coletar</button><button class="btn sm" ${e.dd.rapida ? 'disabled' : ''} onclick="rapidaTorreUI()">⚡ Exploração rápida (${e.dd.rapida ? 'usada' : 'grátis hoje'})</button></div></div>`;
}

/* ---------- ações ---------- */
const RECORDE = ['defesa', 'titas', 'fendas', 'infinito'];
function iniciarLutaAtiv(id, p){
  if (!atividadeLiberada(id)){ toast('Atividade bloqueada'); return; }
  const pr = MODOS[id].preparar(p); if (!pr.ok){ toast(pr.msg); return; }
  const tok = abrirLuta(id, p); save();
  if (typeof MJ !== 'undefined' && MJ) fecharMinijogo();
  /* v0.11: cada modo com jogabilidade própria (js/minijogos); Provação de Equipe e Fendas seguem no combate por turnos */
  if (typeof MINIJOGOS === 'object' && MINIJOGOS[id] && !CONFIG.dev.minijogosDesligados){ if (BT) closeBattle(); abrirMinijogo(id, p, pr.cfg, tok); return; }
  BT_RETURN = 'atividades';
  const batalha = openBattle(Object.assign(opcoesBatalha(id, pr.cfg), {
    onEnd:res => { const luta = BT, out = resolverLuta(tok, res);
      setTimeout(() => { if (BT && BT === luta) resultadoAtiv(id, p, res, out); else if (out.rw && out.rw.length) modal(`<h3>${ATIV.modos[id].n}</h3><div class="rw">${out.rw.map(r => `<span>${r}</span>`).join('')}</div><button class="btn gold" onclick="closeModal();render_atividades()">Ok</button>`); }, 700); },
    onAbandon:RECORDE.includes(id) ? (b => finish(b, false)) : null}));
  batalha.tok = tok;
}
function resumoCacada(res){
  const dano = res.danoChefe || 0, proxima = ATIV.titas.faixas.find(x => x.f > res.fracChefe);
  const meta = proxima && res.vidaChefe ? `Faltaram ${fmt(Math.ceil(proxima.f * res.vidaChefe - dano))} de dano para ${proxima.n}` : 'Faixa máxima';
  const ranking = Object.entries(res.stats.porHeroi || {}).sort((a,b) => b[1] - a[1]);
  return `<div class="tt-resumo"><b>${fmt(dano)} de dano no elemental · ${res.turnosChefe || 0}/${ATIV.titas.turnosChefe} turnos</b>
    <small>${meta}${res.win ? ' · +50% em pontos na caçada oficial' : ''}</small>
    ${ranking.map(([k,v]) => `<div><span>${C(k).n}</span><meter min="0" max="${dano || 1}" value="${v}"></meter><b>${fmt(v)}</b></div>`).join('')}</div>`;
}
function resultadoAtiv(id, p, res, out, alvo, fechar = 'closeBattle()'){
  const R = alvo || $('bResult'), M = ATIV.modos[id], ok = res.win || id === 'defesa' || id === 'titas';
  som(ok ? 'vitoria' : 'derrota');
  let tit = res.win ? 'Vitória' : 'Derrota', sub = '';
  if (id === 'defesa'){ tit = 'Defesa encerrada'; sub = `${out.ondas || 0} onda(s) defendida(s)${out.recorde ? ' · <b>novo recorde!</b>' : ''}`; }
  if (id === 'titas' && out.treino){ tit = res.win ? 'Elemental derrubado!' : 'Treino encerrado'; sub = `${fmt(out.pontos)} pontos · faixa <b>${out.faixa.n}</b> · treino (sem recompensa)`; }
  else if (id === 'titas'){ tit = res.win ? 'Elemental derrubado!' : 'Caçada encerrada'; sub = out.faixa ? `${fmt(out.pontos)} pontos · faixa <b>${out.faixa.n}</b>${out.recorde ? ' · <b>novo recorde!</b>' : ''}` : ''; }
  if (id === 'torre' && res.win) sub = `Andar ${p.andar} conquistado${out.marco ? ' · marco!' : ''}`;
  if (id === 'infinito' && res.win) sub = `Etapa ${out.etapa} vencida`;
  if (out.dup) sub = out.msg;
  const prox = [];
  if (id === 'titas' && out.treino) prox.push(`<button class="btn gold" onclick="iniciarLutaAtiv('titas',{treino:1,tita:'${(titaPorId(p.tita) || titaDoDia()).id}'})">Treinar de novo</button>`);
  if (id === 'ascensao' && res.win && p.dif < ATIV.ascensao.dificuldades && tentativasRestantes(id) > 0){
    const d = Number(p.dif) + 1;
    prox.push(`<button class="btn gold" onclick="atEsc.ascensao.dif=${d};iniciarLutaAtiv('ascensao',{cat:${Number(p.cat)},dif:${d}})">Dificuldade ${d} ›</button>`);
  }
  if (res.win && id === 'torre' && torreMax() < ATIV.torre.andares) prox.push(`<button class="btn gold" onclick="iniciarLutaAtiv('torre',{andar:${torreMax() + 1}})">Próximo andar ›</button>`);
  const hefesto = id === 'forja' && p && p.hefesto;   /* v0.79: desafio de Hefesto volta à Forja */
  if (res.win && id === 'forja' && !hefesto && p.fase < ATIV.forja.fases){ atEsc.forja.fase = p.fase + 1; prox.push(`<button class="btn gold" onclick="iniciarLutaAtiv('forja',{linha:${p.linha},fase:${p.fase + 1}})">Próxima fase ›</button>`); }
  if (res.win && id === 'infinito') prox.push(`<button class="btn gold" onclick="iniciarLutaAtiv('infinito',{})">Próxima etapa ›</button>`);
  if (out.continua) prox.push(`<button class="btn gold" onclick="${fechar};openScreen('atividades')">Continuar expedição ›</button>`);
  if (['equipe', 'ascensao'].includes(id) && tentativasRestantes(id) > 0) prox.push(`<button class="btn" onclick="iniciarLutaAtiv('${id}',${JSON.stringify(p).replace(/"/g, "'")})">↻ Repetir</button>`);
  if (hefesto && !res.win && typeof hfDesafioJogar === 'function') prox.push(`<button class="btn gold" onclick="${fechar};hfDesafioJogar('${p.hefesto}')">↻ Tentar de novo</button>`);
  R.innerHTML = `<div class="res-box ${ok ? 'win' : 'lose'}"><small class="kicker">${hefesto ? 'Forja de Hefesto' : M.n}</small><h2>${tit}</h2>${sub ? `<p>${sub}</p>` : ''}
    ${out.rw && out.rw.length ? `<div class="rw">${out.rw.map(r => `<span>${r}</span>`).join('')}</div>` : ''}${out.msg && !out.dup ? `<p class="note">${out.msg}</p>` : ''}
    ${id === 'titas' ? resumoCacada(res) : ''}
    <div class="bstats"><span>Dano causado <b>${fmt(res.stats.dealt)}</b></span><span>Dano recebido <b>${fmt(res.stats.taken)}</b></span><span>Derrotados <b>${res.derrotados || 0}</b></span><span>Vida restante <b>${Math.round(res.hp * 100)}%</b></span></div>
    <div class="row" style="justify-content:center;margin-top:12px">${id === 'titas' || (!res.win && id !== 'defesa') ? `<button class="btn" onclick="${fechar};BT_RETURN='atividades';openScreen('equipe')">Ajustar equipe</button>` : ''}${prox.join('')}
      ${hefesto ? `<button class="btn" onclick="${fechar};openScreen('forja');fhAba='desafios';render_forja()">Voltar à Forja</button>` : `<button class="btn" onclick="${fechar};openScreen('atividades')">Voltar à Central</button>`}</div></div>`;
  R.classList.add('on');
}
function mostrarRw(tit, r, depois){
  if (!r.ok){ toast(r.msg); return; }
  som('moeda');
  modal(`<h3>${tit}</h3>${r.rw && r.rw.length ? `<div class="rw">${r.rw.map(x => `<span>${x}</span>`).join('')}</div>` : '<p>Feito.</p>'}<button class="btn gold" onclick="closeModal();${depois || ''}render_atividades()">Ok</button>`);
}
function rapidaUI(id, p){ const r = conclusaoRapida(id, p); mostrarRw(`${ATIV.modos[id].n} · conclusão rápida`, r); }
function coletarTorreUI(){ const r = coletarExploracaoTorre(); if (r.ok) save(); mostrarRw('Exploração da Torre', r); renderHud(); }
function rapidaTorreUI(){ const r = exploracaoRapidaTorre(); if (r.ok) save(); mostrarRw('Exploração rápida', r); renderHud(); }
function coletarMissaoUI(id){ const r = coletarMissao(id); if (r.ok) save(); mostrarRw('Missão de defesa concluída', r); renderHud(); }
function escolherMissaoUI(mi){
  const m = ATIV.defesa.missoes.modelos[mi], ocup = missoesAtivas().flatMap(x => x.cids), sel = [];
  window._missaoSel = sel;
  const lista = Object.keys(S.owned).filter(c => !ocup.includes(c)).sort((a, b) => charPower(b) - charPower(a));
  modal(`<h3>${m.n}</h3><p>${m.h} h · escolha ${m.req.n} personagens${m.req.cls ? ` (ao menos 1 ${CLASSES[m.req.cls]})` : ''}. Eles continuam disponíveis nos outros modos.</p>
    <div class="at-pool modal">${lista.map(c => `<button class="at-pp" onclick="{const L=_missaoSel,i=L.indexOf('${c}'); if(i>=0)L.splice(i,1); else if(L.length<${m.req.n})L.push('${c}'); this.classList.toggle('on',L.includes('${c}'));}">${heroSVG(C(c), {head:true})}<small>${C(c).n}</small><em>${CLASSES[C(c).cls]}</em></button>`).join('')}</div>
    <div class="row"><button class="btn gold" onclick="const r=enviarMissao(${mi},_missaoSel); if(!r.ok){toast(r.msg);} else {save();closeModal();toast('Missão iniciada');render_atividades();}">Enviar</button><button class="btn" onclick="closeModal()">Cancelar</button></div>`);
}
function explorarRuinaUI(ri){
  const r = ruinasDoCiclo()[ri], k = proxNoRuina(r);
  if (ATIV.ruinas.nos[k] === 'bau'){ const x = MODOS.ruinas.abrirBau({r:ri, no:k}); if (x.ok){ save(); som('confirmar'); }   /* v0.23.1: sino suave (o 'raro' era um gongo alto demais para menu) */ mostrarRw('Baú da ruína', x); return; }
  iniciarLutaAtiv('ruinas', {r:ri, no:k});
}
function iniciarFendaUI(d){ const r = iniciarFenda(d); if (!r.ok){ toast(r.msg); return; } save(); som('magia'); render_atividades(); }
function escolherFendaUI(lado){
  const run = estadoModo('fendas').c.run, no = run.mapa[run.camada][lado];
  if (no.t === 'evento'){ const r = escolherCaminhoFenda(lado); save(); if (r.evento){ som('cura'); toast(`✦ ${r.evento.n}: ${r.evento.d}`); } render_atividades(); return; }
  run.escolha = lado; save(); render_atividades();
}
function seguirFendaUI(){ iniciarLutaAtiv('fendas', {}); }
function escolherBencaoUI(id){ const r = escolherBencao(id); if (!r.ok){ toast(r.msg); return; } save(); som('cura'); toast(`✶ ${r.bencao.n}`); render_atividades(); }
function abandonarFendaUI(){ const run = estadoModo('fendas').c.run; if (run){ run.fim = 'abandono'; save(); toast('Expedição encerrada'); } render_atividades(); }
function restaurarInfinitoUI(){ const r = restaurarInfinito(); if (r.ok){ save(); som('cura'); toast('Equipe restaurada'); } else toast(r.msg); render_atividades(); }
function marcoInfinitoUI(p){ const r = coletarMarcoInfinito(p); if (r.ok) save(); mostrarRw('Desafio Infinito · marco', r); }

/* ---------- regras, apresentação e "onde obter" ---------- */
function regrasAtividade(id){
  const M = ATIV.modos[id];
  let extra = '';
  if (id === 'equipe') extra = `<table class="at-tab"><tr><th>Dificuldade</th>${ECO.cartas.raridades.map(r => `<th style="color:${RAR[r].hex}">${RAR[r].n}</th>`).join('')}</tr>${difsProvacao().map((E, i) => { const P = ATIV.equipe.pesos[i], t = Object.values(P).reduce((a, b) => a + b, 0); return `<tr><td>${E.n}</td>${ECO.cartas.raridades.map(r => `<td>${(P[r] / t * 100).toFixed(1)}%</td>`).join('')}</tr>`; }).join('')}</table>`;
  if (id === 'ruinas') extra = `<table class="at-tab"><tr><th>Dificuldade</th>${EQ_RAR.map(r => `<th style="color:${RAR[r].hex}">${RAR[r].n}</th>`).join('')}</tr>${ATIV.ruinas.dificuldades.map(D => `<tr><td>${D.n}</td>${hfDistribuicao(D.pesosEquip).map(x => `<td>${x}%</td>`).join('')}</tr>`).join('')}</table>`;
  if (id === 'titas') extra = `<table class="at-tab"><tr><th>Faixa</th><th>Dano no elemental</th><th>Recompensa</th></tr>${ATIV.titas.faixas.map(x => `<tr><td>${x.n}</td><td>${Math.round(x.f * 100)}%</td><td>${textoRw(x.rw)}</td></tr>`).join('')}</table><p class="note">Cartas da Caçada: ${ECO.cartas.raridades.map(r => `${RAR[r].n} ${ATIV.titas.pesosCartas[r]}%`).join(' · ')}</p>`;
  if (id === 'fendas') extra = `<p><b>Modificadores possíveis:</b> ${Object.values(MODIFICADORES).map(m => m.n).join(' · ')}</p>`;
  modal(`<h3>${M.n}</h3><p>${M.foco}</p><ul class="at-regras">${M.regras.map(r => `<li>${r}</li>`).join('')}</ul>${extra}
    <p class="note">${PERFIL_QA ? 'Parâmetros de teste. ' : ''}Reinício: ${M.reset === 'diario' ? 'diário' : M.reset === 'semanal' ? 'semanal (segunda-feira)' : 'nenhum (permanente)'}, pelo relógio protegido do jogo.</p>
    <div class="row"><button class="btn" onclick="closeModal();mostrarIntro('${id}',true)">▶ Rever apresentação</button><button class="btn gold" onclick="closeModal()">Fechar</button></div>`);
}
function mostrarIntro(id, forcar){
  const M = ATIV.modos[id], el = $('atIntro'), url = arteAtiv(id);
  if (!forcar && S.atividades.intro[id]) return;
  el.innerHTML = `<div class="at-intro-arte" style="${url ? `background-image:url(${url})` : ''}"></div><div class="at-intro-txt"><small class="kicker">Nova atividade</small><h2>${M.n}</h2><p>${M.intro}</p>
    <div class="row"><button class="btn" onclick="fecharIntro('${id}')">Pular ›</button><button class="btn gold" onclick="fecharIntro('${id}')">Começar</button></div></div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); som('especial');
}
function fecharIntro(id){ S.atividades.intro[id] = 1; save(); $('atIntro').classList.remove('on'); }
/* indica onde obter um material e leva direto à atividade */
function ondeObter(k, preferida){
  const m = MATERIAIS[k], f = fontesMaterial(k), tem = k === 'gold' ? S.gold : S.inv[k] || 0;
  const nome = m ? m.n : (ROTULO_REC[k] || ['', k])[1];
  modal(`<div class="ond"><div class="ond-ic">${m ? iconeMaterial(k) : ''}</div><div><h3>${nome}</h3><small>Você tem <b>${fmt(tem)}</b></small></div></div>
    ${m ? `<p>${m.uso}</p>` : ''}<b class="serif">Onde obter</b>
    <ul class="fontes-d">${f.ativ.sort((a, b) => (b === preferida) - (a === preferida)).map(id => { const lib = atividadeLiberada(id);
      return `<li><b>${ATIV.modos[id].n}</b><span>${lib ? `<button class="btn ${id === preferida ? 'gold' : ''} sm" onclick="closeModal();abrirAtividade('${id}',{material:'${k}'})">Ir</button>` : '🔒 ' + faltasAtividade(id).join(', ')}</span><small>${ATIV.modos[id].foco}</small></li>`; }).join('')}
      ${f.outras.map(o => `<li><b>${o}</b><span></span></li>`).join('')}</ul>
    ${k === 'bauMat' && S.inv.bauMat > 0 ? `<button class="btn gold" onclick="const r=abrirBauMateriais();mostrarRw('Baú de materiais',r,'render_inventario();')">Abrir baú</button>` : ''}
    <button class="btn" onclick="closeModal()">Fechar</button>`);
}
