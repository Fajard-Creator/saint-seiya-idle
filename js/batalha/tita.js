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
    <div class="tt-tatica"><button type="button" title="Protege a equipe do próximo ataque direto do titã" aria-pressed="false"></button><span></span></div>`;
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
  titaAtualizar(b);
  const scr = $('s-batalha'); scr.classList.remove('tita-vez'); void scr.offsetWidth; scr.classList.add('tita-vez');
}
/* abertura da Caçada: o titã desperta */
async function titaIntro(b){
  const T = titaDe(b), el = $('bIntro');
  el.className = 'tita';
  const C = colossoDe(b), ep = C && C.epiteto ? `<i class="bi-ep serif">${C.epiteto}</i>` : '';
  el.innerHTML = `<small class="bi-k">Caçada aos Titãs</small><b>${T ? T.name : ''}</b>${ep}<p class="bi-marco">${T && titaMecTexto(T, b) ? titaMecTexto(T, b) + ' · ' : ''}${b.limite} turnos</p>`;
  const scr = $('s-batalha'); scr.classList.add('tita-intro');   /* o painel espera a abertura acabar */
  await quadroLivre(); if (b.cancel || BT !== b){ scr.classList.remove('tita-intro'); return; }   /* a abertura só começa com a tela livre (apresentacao.js) */
  void el.offsetWidth; el.classList.add('on');
  const cena = $('bColosso'); if (cena){ cena.classList.remove('desperta'); void cena.offsetWidth; cena.classList.add('desperta'); colossoTremor(b, 9, 1400); }   /* v0.25: o titã desperta na própria cena */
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
/* v0.26: camada de som do impacto de cada titã (sons sintetizados de js/core/som.js, volume moderado) */
const TITA_SOM = {tifao:'trovao', hiperion:'luz', cronos:'corte', hecatonquiro:'metal', kraken:'agua', equidna:'sombra', encelado:'fogo'};
/* por cena: tronco = caixa do alvo na pintura [x0,y0,x1,y1] (frações); golpeMs = quando o golpe do vídeo atinge o chão */
const TITA_CENAS = {
  tifao:{tronco:[.37, .24, .63, .58], rosto:[.5, .1], golpeMs:870},
  hiperion:{tronco:[.36, .3, .66, .62], rosto:[.52, .13], golpeMs:540},   /* o punho bate no chão no quadro 13 */
  cronos:{tronco:[.35, .32, .65, .7], rosto:[.5, .27], golpeMs:750},   /* a foice crava no quadro 18 */
  hecatonquiro:{tronco:[.36, .24, .64, .6], rosto:[.52, .14], golpeMs:875},   /* as correntes batem no chão no quadro 21 */
  /* v0.26 */
  kraken:{tronco:[.34, .2, .68, .6], rosto:[.52, .3], golpeMs:1458},   /* os tentáculos sobem (0-7), batem no mar (14) e o estouro chega ao platô no quadro 35 */
  equidna:{tronco:[.34, .3, .66, .68], rosto:[.5, .16], golpeMs:1125},   /* recua a mão e crava as garras no platô no quadro 27 */
  encelado:{tronco:[.34, .22, .67, .56], rosto:[.505, .155], golpeMs:1500},   /* o punho acorrentado vem na direção da equipe e esmaga o platô no quadro 36 */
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
const colossoArq = (c, x) => `assets/titas/${c}${x}`;
/* openBattle: monta a cena antes do campo (as posições dependem do tamanho da pintura) */
function colossoSoltar(){
  const velho = $('bColosso'); if (velho){ if(velho.retomar){
    document.removeEventListener('visibilitychange',velho.retomar);
    $('s-batalha').removeEventListener('pointerdown',velho.retomar);
  } velho.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); velho.remove(); }
}
function colossoPreparar(b){
  colossoSoltar();
  const scr = $('s-batalha'), C = colossoDe(b); scr.classList.toggle('colosso', !!C); scr.classList.remove('tc-ataca', 'tc-especial');
  if (C) scr.dataset.tita = C.cena; else delete scr.dataset.tita;   /* v0.26: cores do impacto de cada titã (css/99p-titas.css) */
  if (!C) return;
  b.enemies.forEach(e => { if (e.boss) e.colosso = true; });
  const el = document.createElement('div'); el.id = 'bColosso'; el.className = 'tc-cena tc-' + C.cena;
  const img = colossoArq(C.cena, '.webp'), vivo = !(S.settings && S.settings.fxReduz);   /* efeitos reduzidos: só a pintura parada */
  el.innerHTML = `<div class="tc-lado e" style="background-image:url(${img})"></div><div class="tc-lado d" style="background-image:url(${img})"></div>
    <div class="tc-quadro"><img class="tc-img" src="${img}" alt="">${vivo ? `<video class="tc-vid idle" muted loop playsinline preload="auto" src="${colossoArq(C.cena, '-idle.webm')}"></video>
    <video class="tc-vid golpe" muted playsinline preload="auto" src="${colossoArq(C.cena, '-golpe.webm')}"></video>` : ''}</div><div class="tc-veu"></div><div class="tc-clarao"></div>`;
  scr.insertBefore(el, $('bfBg').nextSibling);
  el.querySelectorAll('video').forEach(v => { v.addEventListener('error', () => v.remove()); });
  const idle = el.querySelector('.tc-vid.idle');
  const golpe = el.querySelector('.tc-vid.golpe');
  if(golpe)golpe.addEventListener('ended',()=>{el.classList.remove('golpe');if(el.retomar)el.retomar();});   /* volta ao início escondido: pronto para o próximo golpe */
  /* o laço começou: o golpe é "aquecido" (toca e pausa no 1º quadro, invisível) para não demorar a começar na hora do ataque */
  if(idle){
    el.classList.add('tc-ambiente');
    const ambiente=document.createElement('div');
    ambiente.className='tc-atmosfera';
    ambiente.innerHTML=Array.from({length:18},(_,i)=>`<i style="left:${(i*37)%100}%;--d:${3+i%6*.65}s;animation-delay:-${i*.81}s"></i>`).join('');
    el.querySelector('.tc-quadro').appendChild(ambiente);
    // Alguns navegadores suspendem o vídeo ao voltar de outra aba ou em economia de energia.
    const voltar=()=>{
      if(!idle.isConnected||document.hidden||b.cancel||idle.error)return;
      if(idle.paused)idle.play().catch(()=>el.classList.remove('vivo'));
    };
    idle.muted=true; if(golpe)golpe.muted=true;
    el.retomar=voltar;document.addEventListener('visibilitychange',voltar);
    el.addEventListener('pointerdown',voltar);
    scr.addEventListener('pointerdown',voltar);
    idle.addEventListener('error',()=>el.classList.remove('vivo'));
    idle.addEventListener('playing',()=>el.classList.add('vivo'));
  }
  if (idle){ idle.addEventListener('playing', () => { el.classList.add('vivo'); if (golpe){ const g = golpe.play(); if (g && g.then) g.then(() => { golpe.pause(); try { golpe.currentTime = 0; } catch (e){} }, () => {}); } }, {once:true});
    const p = idle.play(); if (p && p.catch) p.catch(() => {}); }
  colossoLayout(b);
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
  const q = $('bColosso') && $('bColosso').querySelector('.tc-quadro'); if (!q || b.fast) return;
  q.animate([{filter:'brightness(1.45) saturate(1.15)', translate:'0 0'}, {translate:'2px -1px', offset:.25}, {filter:'none', translate:'0 0'}], {duration:240 / b.speed, easing:'ease-out'});
  if (u.fxPonto) fxBurst(b, u.fxPonto, '#ffe2b0', 70);
  if (u.fxPonto && !(typeof fxCalmo === 'function' && fxCalmo())) for (let i = 0; i < 3; i++){   /* r2: lascas do corpo do titã */
    const pd = fxEl('tc-pedra', u.fxPonto.x, u.fxPonto.y), dx = (Math.random() - .5) * 70, dy = -20 - Math.random() * 30;
    anim(b, pd, [{translate:'0 0', rotate:'0deg', opacity:1}, {translate:`${dx * .6}px ${dy}px`, rotate:'160deg', opacity:1, offset:.4}, {translate:`${dx}px ${-dy * .6}px`, rotate:'300deg', opacity:0}], 600, 'linear').finished.then(() => pd.remove()); }
}
/* vídeo do golpe: toca por cima do laço; resolve quando o vídeo de fato começou, com o tempo (ms) até o golpe
   atingir o chão — o impacto na tela sai junto com o do vídeo. 0 = sem vídeo (fica a investida em CSS). */
async function colossoVideo(b, lento){
  const el = $('bColosso'), v = el && el.querySelector('.tc-vid.golpe'), C = colossoDe(b);
  if (!v || !C || !el.classList.contains('vivo') || v.readyState < 2) return 0;
  const taxa = b.speed * (lento || 1);
  try { if (v.currentTime > .04) v.currentTime = 0; v.playbackRate = taxa; } catch (e){ return 0; }
  const comecou = new Promise(r => { v.addEventListener('playing', r, {once:true}); setTimeout(r, 400); });
  const p = v.play(); if (p && p.catch) p.catch(() => {});
  await comecou;
  el.classList.add('golpe');
  clearTimeout(b.tcFimT);
  const dur = (isFinite(v.duration) ? v.duration : 3) * 1000 / taxa;
  b.tcFimT = setTimeout(() => el.classList.remove('golpe'), Math.max(400, dur - 350));
  return TITA_CENAS[C.cena].golpeMs / (lento || 1);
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
  const ms = await colossoVideo(b);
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
  scr.classList.add('tc-especial');
  await sleep(b, 900);
  const ms = await colossoVideo(b, .8);
  scr.classList.add('tc-ataca');
  await sleep(b, ms || TITA_COLOSSO.golpeSemVideo * 1.3);
  if (typeof fxPausaImpacto === 'function') fxPausaImpacto(b, foes, 120);
  colossoImpacto(b, foes, true);
  fxWave(b, 'hero', ELEM[u.elem].c);
  scr.classList.remove('tc-especial', 'tc-ataca');
  setTimeout(() => el.classList.remove('on'), 300);
}
/* o titã cai (dano total): a pintura escurece e afunda, a arena treme longamente */
function colossoQueda(b){
  const el = $('bColosso'); if (!el || b.fast) return;
  el.classList.add('caiu'); colossoTremor(b, 18, 1600); som('pesado', {intervalo:0});
}
