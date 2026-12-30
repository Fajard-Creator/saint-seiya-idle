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
function titaMecTexto(T, b){
  if (T.mec === 'regen') return 'Regenera a cada turno';
  if (T.mec === 'furia') return T.furia ? 'Em fúria: golpes mais fortes' : 'Entra em fúria abaixo da metade';
  if (T.mec === 'invocar'){ const n = 3 - ((T.mecN || 0) % 3); return n === 1 ? 'Invoca crias no próximo turno' : `Invoca crias em ${n} turnos`; }
  if (T.mec === 'alternar') return T.resistEl && ELEM[T.resistEl] ? 'Resiste a ' + ELEM[T.resistEl].n : 'Muda a resistência a cada turno';
  /* v0.26: Kraken, Equidna e Encélado */
  const falta = (cada, desde = 0) => cada - (((T.mecN || 0) - desde) % cada + cada) % cada;
  if (T.mec === 'agarrar'){ const n = falta(TITA_MEC.agarrar.cada); return n === 1 ? 'Agarra 2 heróis no próximo turno' : `Agarra 2 heróis em ${n} turnos`; }
  if (T.mec === 'ninhada'){
    if (b && ninhadaViva(b)) return 'Protegida pela ninhada: metade do dano';
    if (!T.mecN) return 'Choca a ninhada no 1º turno';
    const n = falta(TITA_MEC.ninhada.cada, 1); return n === 1 ? 'Choca crias no próximo turno' : `Choca crias em ${n} turnos`;
  }
  if (T.mec === 'erupcao'){ const n = falta(TITA_MEC.erupcao.cada); return n === 1 ? 'Erupção no próximo turno' : `Erupção em ${n} turnos`; }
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
    <div class="tt-base"><span class="tt-pts">⚔ <b>0</b> pts</span><span class="tt-faixa"></span></div>
    <div class="tt-tatica"><button type="button" title="Protege a equipe do próximo ataque direto do elemental" aria-pressed="false"></button><span></span></div>`;
  el.querySelector('.tt-tatica button').onclick = () => armarEgide(b);
  scr.appendChild(el); b.titaFaixa = 0; titaAtualizar(b);
  if (colossoDe(b)) arrumarCampo();   /* v0.25: a pintura se acomoda abaixo do painel */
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
  el.querySelector('.tt-mec').textContent = titaMecTexto(T, b);
  el.classList.toggle('furia', !!T.furia);
  el.querySelector('.tt-pts b').textContent = fmt(Math.round(dano));
  const fx = titaFaixas(); let i = 0; fx.forEach((x, k) => { if (f >= x.f) i = k; });
  el.querySelectorAll('.tt-m').forEach(m => m.classList.toggle('feita', f >= +m.dataset.f));
  const prox = fx[i + 1], g = b.egide, botao = el.querySelector('.tt-tatica button');
  if (g){
    botao.disabled = g.ativa || !g.cargas || b.chefeTurnos >= b.limite || b.over;
    botao.setAttribute('aria-pressed', String(g.armada || g.ativa));
    const chave = [g.ativa, g.armada, g.cargas].join('/');
    if (chave !== b.egideTela){
      b.egideTela = chave;
      botao.textContent = g.ativa ? 'Égide ativa' : g.armada ? 'Cancelar Égide' : 'Égide ×' + g.cargas;
      botao.nextElementSibling.textContent = g.ativa ? 'Grupo protegido' : g.armada ? 'Proteção preparada' :
        g.cargas ? '−' + Math.round(EGIDE.reducao * 100) + '% no próximo ataque' : 'Cargas esgotadas';
    }
  }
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
  titaAtualizar(b); colossoMecanica(b, titaDe(b)); colossoFase(b);
  const scr = $('s-batalha'); scr.classList.remove('tita-vez'); void scr.offsetWidth; scr.classList.add('tita-vez');
}
/* abertura da Caçada: o titã desperta */
async function titaIntro(b){
  const T = titaDe(b), el = $('bIntro');
  el.className = 'tita';
  const C = colossoDe(b), ep = C && C.epiteto ? `<i class="bi-ep serif">${C.epiteto}</i>` : '';
  el.innerHTML = `<small class="bi-k">Caçada Elemental</small><b>${T ? T.name : ''}</b>${ep}<p class="bi-marco">${T && titaMecTexto(T, b) ? titaMecTexto(T, b) + ' · ' : ''}${b.limite} turnos</p>`;
  const scr = $('s-batalha'); scr.classList.add('tita-intro');   /* o painel espera a abertura acabar */
  await quadroLivre(); if (b.cancel || BT !== b){ scr.classList.remove('tita-intro'); return; }   /* a abertura só começa com a tela livre (apresentacao.js) */
  const cena = $('bColosso'); if (cena && cena.carga3d) await Promise.race([cena.carga3d, new Promise(r => setTimeout(r, 3500))]); if (b.cancel || BT !== b){ scr.classList.remove('tita-intro'); return; }
  void el.offsetWidth; el.classList.add('on'); const vivo3d = colossoPalco(); if (vivo3d){ vivo3d.ritmo(b.speed); vivo3d.entrada(TITA_VISUAL.introMs); }
  if (cena){ cena.classList.remove('desperta'); void cena.offsetWidth; cena.classList.add('desperta'); colossoTremor(b, 9, 1400); }   /* v0.25: o titã desperta na própria cena */
  const campo = $('field');
  if (campo && campo.animate) campo.animate([{translate:'0 0'}, {translate:'-6px 3px'}, {translate:'5px -3px'}, {translate:'-3px 2px'}, {translate:'0 0'}], {duration:620, delay:420, easing:'ease-out'});
  if (T && T.dom){
    T.dom.classList.add('desperta'); setTimeout(() => T.dom && T.dom.classList.remove('desperta'), TITA_VISUAL.introMs + 200);
    if (typeof somUnidade === 'function') setTimeout(() => { if (!b.cancel) somUnidade(T, 'desperta', {intervalo:0}); }, 420);
  }
  try { await sleep(b, TITA_VISUAL.introMs); } catch (e){}
  scr.classList.remove('tita-intro');
}

/* =========================================================
   v0.25: TITÃS DE VERDADE — a Caçada vira um confronto colossal (pedido do usuário: "o jogador sentir que está
   enfrentando um titã", "absurda a diferença de tamanho", "sentir o impacto nos golpes"). Só apresentação.
   - A pintura do titã (assets/titas/<cena>.webp) cobre a arena; vídeos feitos por IA a partir dela (Wan 2.2 local):
     <cena>-idle.webm em laço (respira, a cena se move) e <cena>-golpe.webm quando ele ataca.
   - Escala: tudo sai da altura da pintura na tela (s). O titã vai da borda de cima até o platô e o herói mede
     TITA_COLOSSO.heroi de s — a mesma proporção no notebook e no celular, deitado ou em pé. Tela mais larga que a
     pintura: as laterais são a própria pintura espelhada e escurecida (o platô continua até as bordas).
   - O titã é uma área invisível sobre o tronco (alvo de golpes, números e efeitos); os heróis saltam até ele.
   - Golpe do titã: o vídeo do golpe toca; no quadro do impacto a tela treme forte, poeira e onda de choque onde ele bate.
   - Sem vídeo (arquivo ausente ou efeitos reduzidos): a pintura parada, com respiração e investida em CSS.
   ========================================================= */
/* v1.50: os sete ELEMENTAIS — cada chefe é o ápice de um elemento e vive em 3D na própria arena (js/cacada/palco.js e
   js/cacada/elementais3d.js). O quadro parado de assets/elementais/<cena>.webp é a reserva: carregamento, sem WebGL e
   efeitos reduzidos. camada de som do impacto: sons sintetizados de js/core/som.js, volume moderado. */
const TITA_SOM = {fogo:'fogo', gelo:'metal', sombra:'sombra', agua:'agua', terra:'pesado', natureza:'corte', luz:'luz'};
/* por cena: tronco = caixa do alvo no quadro 3:2 [x0,y0,x1,y1] (frações); golpeMs = quando o golpe atinge o chão */
const TITA_CENAS = {
  fogo:{tronco:[.32, .28, .68, .66], rosto:[.5, .29], golpeMs:1100},
  gelo:{tronco:[.32, .30, .68, .68], rosto:[.5, .42], golpeMs:900},
  sombra:{tronco:[.34, .24, .66, .64], rosto:[.5, .24], golpeMs:1000},
  agua:{tronco:[.33, .28, .67, .66], rosto:[.5, .26], golpeMs:1250},
  terra:{tronco:[.32, .26, .68, .66], rosto:[.5, .28], golpeMs:1150},
  natureza:{tronco:[.33, .28, .67, .66], rosto:[.5, .27], golpeMs:1050},
  luz:{tronco:[.35, .26, .65, .62], rosto:[.5, .2], golpeMs:850},
};
const TITA_COLOSSO = {
  pe:.88,          /* fração da pintura onde ficam os pés dos heróis (no platô) */
  topo:.02,        /* quanto do alto da pintura pode ficar escondido */
  testa:.04,       /* do rosto até a testa (fração da pintura): fica abaixo da fila de turnos / do painel */
  heroi:.075,      /* largura de um herói = fração da altura da pintura na tela */
  cria:.08,
  peCampo:93,      /* linha dos pés (% do campo); a fileira da frente fica mais perto do titã */
  fileira:{frente:-3.5, meio:0, tras:3.5}, prof:{frente:.92, meio:1, tras:1.08},
  largura:.74,     /* fração da largura útil ocupada pela fila de heróis */
  golpeSemVideo:650, impactoMs:420, especialZoom:1.12,
};
const colossoDe = b => b && b.colosso && TITA_CENAS[b.colosso.cena] ? b.colosso : null;
const colossoArq = (c, x) => `assets/elementais/${c}${x}`;
/* openBattle: monta a cena antes do campo (as posições dependem do tamanho da pintura) */
function colossoSoltar(){
  const velho = $('bColosso'); if (!velho) return;
  if (velho.palco){ velho.palco.dispor(); velho.palco = null; }
  velho.solto = true; velho.remove();
}
function colossoPreparar(b){
  colossoSoltar();
  const scr = $('s-batalha'), C = colossoDe(b); scr.classList.toggle('colosso', !!C); scr.classList.remove('tc-ataca', 'tc-especial');
  if (C) scr.dataset.tita = C.cena; else delete scr.dataset.tita;   /* cores do impacto de cada elemental (css/99p-titas.css) */
  if (!C) return;
  b.enemies.forEach(e => { if (e.boss) e.colosso = true; });
  const el = document.createElement('div'); el.id = 'bColosso'; el.className = 'tc-cena tc-' + C.cena;
  const img = colossoArq(C.cena, '.webp');
  el.innerHTML = `<div class="tc-lado e" style="background-image:url(${img})"></div><div class="tc-lado d" style="background-image:url(${img})"></div>
    <div class="tc-quadro"><img class="tc-img" src="${img}" alt=""></div><div class="tc-veu"></div><div class="tc-clarao"></div>`;
  scr.insertBefore(el, $('bfBg').nextSibling);
  if (!(S.settings && S.settings.fxReduz) && !b.fast) colosso3D(b, el, C);   /* efeitos reduzidos: só o quadro parado */
  colossoLayout(b);
}
/* liga a criatura viva por cima do quadro parado; qualquer falha deixa o quadro como está */
function colosso3D(b, el, C){
  if (typeof PalcoElemental === 'undefined' || typeof loadThree !== 'function' || !Elementais.ESTILOS[C.cena]) return;
  const movel = matchMedia('(pointer: coarse)').matches, g = S.settings || {}, leve = !!g.a3Leve || g.a3Graf === 'baixa' || (navigator.deviceMemory || 8) <= 3 || (movel && (navigator.hardwareConcurrency || 8) <= 4);
  const desiste = e => { if (e) console.warn('elemental 3D indisponível:', e.message || e); if (el.palco){ const p = el.palco; el.palco = null; p.dispor(); } el.classList.remove('d3', 'vivo'); };
  el.carga3d = Promise.all([loadThree(), Elementais.carregar(C.cena)]).then(() => {
    if (el.solto || BT !== b) return;
    const palco = el.palco = PalcoElemental.criar(C.cena, el, {leve, movel, perdeu:() => desiste('contexto perdido')});
    el.insertBefore(palco.canvas, el.querySelector('.tc-veu')); colossoLayout(b);
    return palco.pronto.then(() => { if (el.solto || !el.palco) return; const T = titaDe(b); palco.ritmo(b.speed); palco.est.furia = !!(T && T.furia); colossoFase(b, true); palco.simula(.1); palco.desenha(); palco.inicia(); el.classList.add('d3', 'vivo'); });
  }).catch(desiste);
}
const colossoPalco = () => { const el = $('bColosso'); return el && el.palco && el.classList.contains('d3') ? el.palco : null; };
/* aos 70% e 35% de vida o corpo e a arena mudam (não volta atrás se ele se curar) */
function colossoFase(b, calado){
  const T = titaDe(b), P = colossoPalco() || ($('bColosso') && $('bColosso').palco); if (!T || !P || !P.el.carregado) return;
  const f = T.hp / T.maxHp, n = f <= .35 ? 2 : f <= .7 ? 1 : 0; P.est.furia = !!T.furia; P.est.vida = f;
  if (n > (T.fase3d || 0)){ T.fase3d = n; P.el.fase(n, calado); if (!calado){ P.treme(.8); P.clarao(.4); som('pesado', {intervalo:0, vol:.7}); } } else if (calado && T.fase3d) P.el.fase(T.fase3d, true);
}
/* a mecânica do turno aparece no corpo: regeneração, fúria, brotos, troca de resistência, agarrão, ninhada e erupção */
function colossoMecanica(b, T){
  const P = colossoPalco(); if (!P) return; const n = T.mecN || 0, cor = c => { const v = parseInt(String(c).slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255].map(x => x * x); };
  if (T.mec === 'alternar' && T.resistEl) P.est.resiste = cor(ELEM[T.resistEl].c);
  const agora = {regen:T.hp < T.maxHp, furia:!!T.furia && !T.furiaVista, invocar:n % 3 === 0, alternar:true, agarrar:n % TITA_MEC.agarrar.cada === 0, ninhada:(n - 1) % TITA_MEC.ninhada.cada === 0, erupcao:n % TITA_MEC.erupcao.cada === 0}[T.mec];
  if (T.furia) T.furiaVista = true; if (agora) P.el.gesto(T.mec, 520);
}
/* tamanho e lugar da pintura, do titã (área do tronco) e de cada herói — chamado também ao girar a tela */
function colossoLayout(b){
  const C = colossoDe(b), el = $('bColosso'); if (!C || !el) return;
  const scr = $('s-batalha'), R = scr.getBoundingClientRect(), f = $('field').getBoundingClientRect(), K = TITA_COLOSSO, retrato = telaRetrato();
  const W = R.width || innerWidth, campoTop = f.top - R.top, campoH = f.height || R.height * .7;
  const yPe = campoTop + campoH * K.peCampo / 100;
  /* em pé o painel do titã fica no alto: a pintura começa logo abaixo dele; deitado, a barra de cima é transparente,
     mas o rosto do titã fica sempre abaixo da fila de turnos (celular deitado: a pintura diminui um pouco) */
  const cena = TITA_CENAS[C.cena], hud = $('bTita'), barra = scr.querySelector('.turnbar');
  const yHud = hud ? hud.getBoundingClientRect().bottom - R.top : campoTop + 36, yBarra = barra ? barra.getBoundingClientRect().bottom - R.top : 0;
  const yTopo = retrato ? yHud + 4 : 0, yRosto = (retrato ? yHud : yBarra) + 8;
  const s = Math.max(120, Math.min((yPe - yTopo) / (K.pe - K.topo), (yPe - yRosto) / (K.pe - Math.max(0, cena.rosto[1] - K.testa))));
  const w = s * 1.5, x0 = (W - w) / 2, y0 = yPe - K.pe * s;
  const q = el.querySelector('.tc-quadro');
  Object.assign(q.style, {left:x0 + 'px', top:y0 + 'px', width:w + 'px', height:s + 'px'});
  if (el.palco) el.palco.layout(W, R.height || innerHeight, x0, y0, w, s);   /* mesmo enquadramento do quadro, cobrindo a tela toda */
  el.querySelectorAll('.tc-lado').forEach((l, i) => Object.assign(l.style, {top:y0 + 'px', height:s + 'px', width:w + 'px', left:(i ? x0 + w - 1 : x0 - w + 1) + 'px', display:x0 > 1 ? '' : 'none'}));   /* 1 px sobreposto: sem fresta na emenda */
  scr.style.setProperty('--cs', s.toFixed(1) + 'px');
  scr.style.setProperty('--c-ceu', Math.max(0, y0 + s * .06).toFixed(0) + 'px');
  /* especial: a câmera chega perto do rosto (a cena e o campo crescem a partir do mesmo ponto da tela) */
  const ro = TITA_CENAS[C.cena].rosto, rx = ro[0] * w + x0, ry = ro[1] * s + y0, pc = v => (v * 100).toFixed(1) + '%';
  scr.style.setProperty('--tc-o', `${pc(rx / W)} ${pc(ry / (R.height || innerHeight))}`);
  scr.style.setProperty('--tc-of', `${pc((rx - (f.left - R.left)) / (f.width || W))} ${pc((ry - campoTop) / campoH)}`);
  /* o titã: área invisível do tronco, em % do campo (a unidade fica ancorada embaixo, no meio) */
  const T = b.enemies.find(e => e.colosso), tr = TITA_CENAS[C.cena].tronco;
  if (T){
    const tx = x0 + (tr[0] + tr[2]) / 2 * w, ty = y0 + tr[3] * s, tw = (tr[2] - tr[0]) * w, th = (tr[3] - tr[1]) * s;
    T.cpos = {x:tx / (f.width || W) * 100, y:(ty - campoTop) / campoH * 100, pz:1};
    T.ctam = [tw, th];
    if (T.dom){ T.dom.style.setProperty('--tw', tw.toFixed(0) + 'px'); T.dom.style.setProperty('--th', th.toFixed(0) + 'px'); }
  }
  /* heróis em fila sobre o platô, dentro da largura da pintura; a frente no meio, mais perto do titã */
  const util = Math.min(W, w) * K.largura, ordem = {frente:0, meio:1, tras:2};
  const hs = [...b.heroes].sort((x, y) => ordem[x.row] - ordem[y.row] || x.pos - y.pos), n = hs.length;
  const vagas = hs.map((_, i) => i).sort((i, j) => Math.abs(i - (n - 1) / 2) - Math.abs(j - (n - 1) / 2) || i - j);
  const passo = n > 1 ? util / (n - 1) : 0;
  hs.forEach((u, k) => { const i = vagas[k], x = W / 2 + (i - (n - 1) / 2) * passo;
    u.cpos = {x:x / W * 100, y:K.peCampo + (K.fileira[u.row] || 0), pz:K.prof[u.row] || 1}; });
  /* crias do titã: entre os heróis e o titã, à frente dele */
  const cs = b.enemies.filter(e => !e.colosso);
  cs.forEach((u, i) => { const m = cs.length, x = W / 2 + (i - (m - 1) / 2) * Math.min(passo * 1.2, util / Math.max(1, m));
    u.cpos = {x:x / W * 100, y:K.peCampo - 9, pz:.9}; });
}
/* ponto do corpo do titã onde um golpe acerta (perto do herói que ataca) */
function colossoAlvo(b, u, t){
  const P = colossoPalco(); if (P && u){ t.fxCor = u.elem && ELEM[u.elem] ? ELEM[u.elem].c : null; if (u.dom) P.est.alvo = colossoChao(P, u); }   /* a cabeça segue quem ataca */
  const z = center(b, t), a = u && u.bd ? center(b, u) : z, lado = Math.max(-1, Math.min(1, (a.x - z.x) / (z.w * .8 || 1)));
  return {x:z.x + lado * z.w * .32 + (Math.random() - .5) * z.w * .16, y:z.y + (Math.random() - .35) * z.h * .4, w:Math.min(120, z.w * .4), h:Math.min(140, z.h * .35)};
}
function colossoTremor(b, px, ms){
  if (b.fast || (typeof fxCalmo === 'function' && fxCalmo())) return;   /* r2: o P1 não cobria a Caçada */
  const alvo = [$('field'), $('bColosso')].filter(Boolean), k = [1, -.8, .6, -.45, .3, -.15, 0];
  alvo.forEach(el => el.animate(k.map((v, i) => ({translate:`${(v * px).toFixed(1)}px ${(i % 2 ? -.55 : .5) * Math.abs(v) * px}px`})), {duration:ms / b.speed, easing:'ease-out'}));
}
/* o titã foi atingido: a pintura acende e estremece de leve onde o golpe entrou */
function colossoFerido(b, u){
  const P = b.fast ? null : colossoPalco();
  if (P){   /* reage no ponto atingido, na cor do golpe, com recuo proporcional ao dano */
    const antes = u.hpVisto == null ? u.maxHp : u.hpVisto, f = Math.max(0, antes - u.hp) / u.maxHp; u.hpVisto = u.hp; const F = $('field').getBoundingClientRect(), R = $('bColosso').getBoundingClientRect(), z = u.fxPonto || center(b, u), k = R.width / ($('bColosso').offsetWidth || R.width), kf = F.width / ($('field').offsetWidth || F.width);
    const v = u.fxCor ? parseInt(u.fxCor.slice(1), 16) : 0, cor = u.fxCor ? [v >> 16 & 255, v >> 8 & 255, v & 255].map(x => Math.pow(x / 255, 1.8) * 3.2) : null;
    P.reagir((F.left - R.left + z.x * kf) / k, (F.top - R.top + z.y * kf) / k, Math.min(1.1, .16 + f * 9), cor); if (u.fxPonto) fxBurst(b, u.fxPonto, u.fxCor || '#ffe2b0', 60); colossoFase(b); return;
  }
  const q = $('bColosso') && $('bColosso').querySelector('.tc-quadro'); if (!q || b.fast) return;
  q.animate([{filter:'brightness(1.45) saturate(1.15)', translate:'0 0'}, {translate:'2px -1px', offset:.25}, {filter:'none', translate:'0 0'}], {duration:240 / b.speed, easing:'ease-out'});
  if (u.fxPonto) fxBurst(b, u.fxPonto, '#ffe2b0', 70);
  if (u.fxPonto && !(typeof fxCalmo === 'function' && fxCalmo())) for (let i = 0; i < 3; i++){   /* r2: lascas do corpo do titã */
    const pd = fxEl('tc-pedra', u.fxPonto.x, u.fxPonto.y), dx = (Math.random() - .5) * 70, dy = -20 - Math.random() * 30;
    anim(b, pd, [{translate:'0 0', rotate:'0deg', opacity:1}, {translate:`${dx * .6}px ${dy}px`, rotate:'160deg', opacity:1, offset:.4}, {translate:`${dx}px ${-dy * .6}px`, rotate:'300deg', opacity:0}], 600, 'linear').finished.then(() => pd.remove()); }
}
/* ponto do chão da arena sob uma unidade (coordenadas do mundo 3D) */
function colossoChao(P, u){ const R = $('bColosso').getBoundingClientRect(), r = u.dom.getBoundingClientRect(), k = R.width / ($('bColosso').offsetWidth || R.width); return P.noChao((r.left + r.width / 2 - R.left) / k, (r.bottom - R.top) / k); }
/* começa o golpe da criatura e devolve quanto falta (ms de jogo) para ele atingir o chão. 0 = sem 3D (investida em CSS) */
function colossoGolpe(b, tipo, alvos, antes = 0){
  const P = colossoPalco(), C = colossoDe(b); if (!P || !C) return 0;
  const ms = TITA_CENAS[C.cena].golpeMs * (tipo === 'especial' ? 1.15 : 1), v = alvos.filter(t => t.dom).map(t => colossoChao(P, t)); P.ritmo(b.speed);
  const x = v.length ? v.reduce((a, p) => a + p.x, 0) / v.length : 0; P.est.alvo = v[0] || null; P.atacar(tipo, antes + ms, x); return ms;
}
/* impacto no chão: tremor forte, clarão, poeira e onda de choque nos pés de quem apanha; os heróis perto recuam */
function colossoImpacto(b, alvos, forte){
  if (b.fast) return;
  colossoTremor(b, forte ? 22 : 14, forte ? 900 : 620);
  som('pesado', {intervalo:0});
  const Cs = colossoDe(b), ex = Cs && TITA_SOM[Cs.cena]; if (ex) som(ex, {intervalo:0, vol:.6});   /* v0.26: o elemento do titã por baixo do baque */
  const cl = $('bColosso') && $('bColosso').querySelector('.tc-clarao');
  if (cl) cl.animate([{opacity:forte ? .5 : .32}, {opacity:0}], {duration:(forte ? 700 : 450) / b.speed, easing:'ease-out'});
  const f = $('field').getBoundingClientRect();
  const cs = parseFloat(getComputedStyle($('s-batalha')).getPropertyValue('--cs')) || 600;
  alvos.forEach(t => { if (!t.dom) return; t.cs = cs; const r = t.dom.getBoundingClientRect(), x = r.left - f.left + r.width / 2, y = r.bottom - f.top;
    const p = fxEl('tc-poeira', x, y); anim(b, p, [{scale:'.2 .2', opacity:.95}, {scale:'1 1', opacity:.7, offset:.35}, {scale:'1.25 1.15', opacity:0}], forte ? 1100 : 850, 'ease-out').finished.then(() => p.remove());
    const o = fxEl('tc-onda', x, y); anim(b, o, [{scale:'.1 .1', opacity:1}, {scale:'.7 .7', opacity:.8, offset:.45}, {scale:'1 1', opacity:0}], forte ? 950 : 700, 'cubic-bezier(.2,.7,.3,1)').finished.then(() => o.remove());
    const fe = fxEl('tc-fenda', x, y); anim(b, fe, [{scale:'.3 .3', opacity:1}, {scale:'1.1 1', opacity:.85, offset:.2}, {scale:'1.2 1.05', opacity:0}], forte ? 1300 : 900, 'ease-out').finished.then(() => fe.remove());
    for (let i = 0; i < (forte ? 9 : 6); i++){ const pd = fxEl('tc-pedra', x, y), ang = Math.PI * (.12 + .76 * Math.random()), v = (.08 + Math.random() * .12) * (t.cs || 600);
      const dx = Math.cos(ang) * v * (Math.random() < .5 ? -1 : 1), dy = -Math.sin(ang) * v;
      anim(b, pd, [{translate:'0 0', rotate:'0deg', opacity:1}, {translate:`${dx * .6}px ${dy}px`, rotate:'200deg', opacity:1, offset:.45}, {translate:`${dx}px ${dy * .2}px`, rotate:'380deg', opacity:0}], 700 + Math.random() * 300, 'linear').finished.then(() => pd.remove()); }
    if (t.bd) anim(b, t.bd, [{translate:'0 0'}, {translate:`${t.cpos && t.cpos.x > 50 ? 10 : -10}px 6px`, offset:.25}, {translate:'0 0'}], 420, 'ease-out').finished.then(a => a.cancel && a.cancel()); });
}
/* ataque normal do titã (no lugar do avanço/disparo da figura) */
async function titaGolpe(b, u, t, onHit, forte){
  if (b.fast){ onHit(); return; }
  const scr = $('s-batalha');
  somUnidade(u, 'golpe');
  const ms = colossoGolpe(b, 'golpe', [t]);
  scr.classList.remove('tc-ataca'); void scr.offsetWidth; scr.classList.add('tc-ataca');
  await sleep(b, ms || TITA_COLOSSO.golpeSemVideo);
  somUnidade(u, forte ? 'forte' : 'acerto');
  onHit();
  if (typeof fxPausaImpacto === 'function') fxPausaImpacto(b, [t], forte ? 110 : 80);   /* r2: §3, colosso 0,08 s */
  colossoImpacto(b, [t], forte);
  await sleep(b, TITA_COLOSSO.impactoMs);
  scr.classList.remove('tc-ataca');
}
/* especial do titã: a arena escurece, a câmera chega perto do rosto, o nome do golpe e o golpe em câmera lenta */
async function titaEspecial(b, u, foes, skill){
  if (b.fast) return;
  const scr = $('s-batalha'), el = $('bIntro');
  som('especial'); somUnidade(u, 'especial');
  el.className = 'tita tc-esp'; el.innerHTML = `<small class="bi-k">${u.name}</small><b>${skill || ''}</b>`;
  void el.offsetWidth; el.classList.add('on');
  scr.classList.add('tc-especial'); const ms = colossoGolpe(b, 'especial', foes, 900), P = colossoPalco(); if (P) P.zoom(1);
  await sleep(b, 900);
  scr.classList.add('tc-ataca');
  await sleep(b, ms || TITA_COLOSSO.golpeSemVideo * 1.3);
  if (typeof fxPausaImpacto === 'function') fxPausaImpacto(b, foes, 120);
  colossoImpacto(b, foes, true);
  fxWave(b, 'hero', ELEM[u.elem].c);
  scr.classList.remove('tc-especial', 'tc-ataca'); if (P) P.zoom(0);
  setTimeout(() => el.classList.remove('on'), 300);
}
/* o titã cai (dano total): a pintura escurece e afunda, a arena treme longamente */
function colossoQueda(b){
  const el = $('bColosso'); if (!el || b.fast) return;
  const P = colossoPalco(); if (P){ el.classList.add('fim'); P.el.morrer(2400); P.zoom(.7); P.treme(1); } else el.classList.add('caiu');
  colossoTremor(b, 18, 1600); som('pesado', {intervalo:0});
}
