/* =========================================================
   CONQUISTA DO VALE (v0.16, §16 do Prompt Mestre) — desafio especial de conquista territorial.
   Referência de GÊNERO pedida pelo usuário (batalhas de multidão com bases a capturar); nada copiado:
   mapa, nomes, personagens, telas e sons são originais. Usa o combate da Escadaria do Olimpo
   (escadaria.js, parâmetro `modo`) com um roteiro próprio:
   - postos aliados, neutros e inimigos ao longo do Vale de Argos;
   - captura por presença (ficar na área sem inimigos) ou pela derrota do comandante do posto;
   - soldados fracos e numerosos, comandantes (elite), contra-ataque com tempo e o general no fim;
   - o portão da fortaleza só abre com os três postos inimigos tomados.
   UMA arena e UMA missão (protótipo). Números em ATIV.conquista, todos PROVISÓRIOS (aguardam aprovação).
   ========================================================= */
const CQ_COR = {aliado:'#4f8cff', inimigo:'#d8353a', neutro:'#c9bfa4'};
const CQ_ICONE = {base:'⚑', presenca:'◎', comandante:'⚔'};
const cqHist = () => { const h = estadoModo('conquista').hist; h.pago = h.pago || {}; return h; };
function conqEquipe(){
  const h = cqHist();
  if (!Array.isArray(h.equipe)) h.equipe = (S.escadaria && Array.isArray(S.escadaria.equipe) ? S.escadaria.equipe : ESC.deuses).slice(0, 3);
  h.equipe = h.equipe.filter(escDisponivel);
  if (!h.equipe.length) h.equipe = escCandidatos().slice(0, 3);
  return h.equipe;
}
function conqAlternar(cid){
  if (!escDisponivel(cid)) return;
  const e = conqEquipe(), i = e.indexOf(cid);
  if (i >= 0){ if (e.length > 1) e.splice(i, 1); else { toast('A equipe precisa de pelo menos 1 herói.'); return; } }
  else if (e.length < 3) e.push(cid);
  else { toast('Equipe cheia: toque num escolhido para tirar.'); return; }
  save(); render_atividades();
}
function conqIniciar(){
  if (!atividadeLiberada('conquista')) return;
  if (tentativasRestantes('conquista') <= 0){ toast('As vitórias com recompensa de hoje já foram usadas.'); return; }
  const eq = conqEquipe(); if (!eq.length){ toast('Escolha ao menos um herói para a equipe.'); return; }
  escVolta = () => abrirAtividade('conquista');
  escAbrirCena(ATIV.conquista.forca, eq, conqModo());
}

/* ---------- o roteiro da batalha (ganchos do escCriar) ---------- */
function conqModo(){
  const A = ATIV.conquista, R = A.raio;
  const cap = () => typeof DESEMPENHO === 'object' && DESEMPENHO.movel ? A.maxVivos.movel : A.maxVivos.pc;
  const vivos = ctx => ctx.inimigos.filter(e => e.vivo);
  const posto = (cq, id) => cq.postos.find(p => p.id === id);
  const lado = () => Math.random() < .5 ? -1 : 1;
  function soldado(ctx, tipo, x, z, p, extra){
    const s = A.soldado, e = ctx.criarInimigo(tipo, Math.max(40, Math.min(A.fimX - 40, x)), z, false, false,
      Object.assign({papel:'soldado', hp:s.hp, atk:s.atk, alt:s.alt, cd:s.cd, ouro:s.ouro, casa:p ? p.x : null, coleira:1000}, extra || {}));
    e.posto = p ? p.id : null; return e;
  }
  function oficial(ctx, def, x, z, p, extra){
    const e = ctx.criarInimigo(def.tipo, Math.max(40, Math.min(A.fimX - 40, x)), z, false, true,
      Object.assign({papel:'oficial', hp:A.oficial.hp, atk:A.oficial.atk, ouro:A.oficial.ouro, nome:def.n, casa:p ? p.x : null, coleira:1250}, extra || {}));
    e.posto = p ? p.id : null; return e;
  }
  /* soldados de um posto tomado fogem (somem sem contar abate) */
  function debandar(ctx, filtro){
    let n = 0;
    ctx.inimigos.forEach(e => { if (e.vivo && !e.chefe && filtro(e)){ e.vivo = false; e.estado = 'morto'; e.t = 0; e.el.classList.add('cq-foge'); n++; } });
    return n;
  }
  function elPosto(p){
    if (!p.el) return;
    p.el.style.setProperty('--dono', CQ_COR[p.dono]); p.el.dataset.dono = p.dono;
    if (p.zona){ p.zona.style.setProperty('--dono', CQ_COR[p.dono]); p.zona.dataset.dono = p.dono; }
  }
  function ativar(ctx, p){
    p.ativo = true; p.spawn = A.reforco;
    const u = ctx.heroi().u, de = u && u.x < p.x ? 1 : -1;
    p.guarda.forEach((tipo, i) => { const e = soldado(ctx, tipo, p.x + (i % 2 ? -1 : 1) * (90 + i * 55) + de * 120, .12 + ((i * .23) % .76), p); e.entrando = .45 + i * .12; });
    if (p.tipo === 'comandante'){ p.cmd = oficial(ctx, p.comandante, p.x + de * 170, .5, p); p.cmd.entrando = .9; }
    ctx.aviso(`<small>${p.dono === 'neutro' ? 'Posto neutro' : 'Posto inimigo'}</small>${p.n}`, 1300, p.dono === 'neutro' ? 'ok' : 'chefe');
  }
  function reforco(ctx, p){
    const v = vivos(ctx).length, u = ctx.heroi().u; if (v >= cap() || !u) return;
    if (p.tipo === 'comandante' && !(p.cmd && p.cmd.vivo)) return;
    if (p.tipo === 'presenca' && p.usados >= (p.reforcos || 0)) return;
    const L = p.tropa || p.guarda, n = Math.min(A.porReforco[p.tipo] || 2, cap() - v, p.tipo === 'presenca' ? (p.reforcos || 0) - p.usados : 99), de = u.x <= p.x ? 1 : -1;
    for (let i = 0; i < n; i++){ const e = soldado(ctx, L[(p.usados + i) % L.length], p.x + de * (360 + i * 70 + Math.random() * 120), Math.random() * .9 + .05, p); e.entrando = .5 + i * .15; }
    p.usados += n;
  }
  function capturar(ctx, p){
    const cq = ctx.J.cq; if (p.dono === 'aliado') return;
    const eraNeutro = p.dono === 'neutro';
    p.dono = 'aliado'; p.prog = 0; p.cmd = null; elPosto(p); cq.tomados++;
    const n = debandar(ctx, e => e.posto === p.id && e.papel === 'soldado');
    ctx.aviso(`<small>${eraNeutro ? 'Posto neutro conquistado' : 'Posto tomado'}${n ? ' · a guarda fugiu' : ''}</small>${p.n}`, 1600, 'vitoria');
    som('metal'); som('magia', {intervalo:0}); ctx.respingo(p.x, ctx.yDe(.5) - 120, CQ_COR.aliado, 2.2);
    if (p.bonus && p.bonus.atk && !cq.bencao){ cq.bencao = true; ctx.herois.forEach(X => { X.st = Object.assign({}, X.st, {atk:Math.round(X.st.atk * (1 + p.bonus.atk))}); });
      setTimeout(() => { if (ctx.J.api === ESCJ && !ctx.J.acabou) ctx.aviso(`<small>${p.n}</small>Bênção de Ares: +${Math.round(p.bonus.atk * 100)}% de ataque`, 1600, 'hab'); }, 1500); }
    if (p.id === A.contra.apos && !cq.contraFeito){ cq.contraFeito = true; cq.contraEm = A.contra.atraso; }
    ctx.hudProg();
  }
  function iniciarContra(ctx){
    const cq = ctx.J.cq, p = posto(cq, A.contra.alvo); if (!p || p.dono !== 'aliado') return;
    const cmd = oficial(ctx, A.contra.comandante, p.x + 380, .5, p); cmd.contra = true; cmd.entrando = .8;
    A.contra.tropa.forEach((tipo, i) => { const e = soldado(ctx, tipo, p.x + 250 + i * 80, .15 + i * .2, p); e.contra = true; e.entrando = .5 + i * .12; });
    cq.contra = {p, t:A.contra.tempo, cmd};
    ctx.aviso(`<small>Contra-ataque!</small>${p.n} sob ataque`, 2000, 'chefe'); som('pesado'); ctx.tremer(8);
    ctx.hudProg();
  }
  function portao(ctx, aberto){
    const cq = ctx.J.cq; if (cq.portao === aberto) return;
    cq.portao = aberto; if (cq.forteEl) cq.forteEl.classList.toggle('aberto', aberto);
    ctx.aviso(aberto ? '<small>Os três postos inimigos caíram</small>O portão da fortaleza se abriu' : '<small>Um posto foi perdido</small>O portão voltou a fechar', 1800, aberto ? 'vitoria' : 'chefe');
    if (aberto){ som('pesado'); ctx.tremer(10); }
    ctx.hudProg();
  }
  function iniciarGeneral(ctx){
    const cq = ctx.J.cq, G = A.general, J = ctx.J;
    const base = Object.assign({}, escGuardiao(A.forca, G.tipo), {n:G.n, golpes:G.golpes, d:G.d});
    const g = ctx.criarInimigo(G.tipo, A.portaoX + 650, .45, true, false, {papel:'general', base, hp:G.hp, ouro:G.ouro});
    g.entrando = .9; J.chefe = cq.geral = g; cq.tropaT = G.reforco;
    G.escolta.forEach((d, i) => { const e = oficial(ctx, d, A.portaoX + 480 + i * 300, .2 + i * .6, null, {casa:A.portaoX + 500, coleira:2400}); e.entrando = 1 + i * .2; });
    J.fase = 'chefe'; J.arena = [A.portaoX - 150, A.fimX]; ctx.scr.classList.add('cq-final');
    $('escChefe').hidden = false; $('escChefeN').textContent = G.n;
    ctx.aviso(`<small>General da fortaleza</small>${G.n}`, 1900, 'chefe');
    som('pesado'); SOM.ataque('monstro:' + G.tipo, 'especial'); ctx.tremer(12);
    ctx.hudProg();
  }
  function cenarioPosto(ctx, p){
    const d = document.createElement('div'); d.className = 'cq-posto ' + p.tipo;
    d.style.cssText = `left:${p.x}px;top:${ESC_CHAO0 + 16}px`;
    d.innerHTML = `${ASSETS_IMG['escadaria/posto'] ? `<img src="${ASSETS_IMG['escadaria/posto']}" alt="">` : '<i class="cq-sem-arte"></i>'}<i class="cq-band"></i><b class="cq-rot">${p.n}</b><div class="cq-prog"><i></i></div>`;
    ctx.mundo.appendChild(d); p.el = d; p.progEl = d.querySelector('.cq-prog i');
    const z = document.createElement('div'); z.className = 'cq-zona'; z.style.cssText = `left:${p.x}px;top:${ctx.yDe(.5)}px;width:${R * 2}px;height:${Math.round(R * .62)}px`;
    ctx.mundo.appendChild(z); p.zona = z;
    elPosto(p);
  }

  return {
    id:'conquista', titulo:'Conquista do Vale', fundo:'escadaria/fundo4', chao:'escadaria/chao2', regiao:2, luz:ESC_LUZ.poente, fimX:A.fimX, inicioX:A.inicioX,
    livre:x => !A.postos.some(p => Math.abs(p.x - x) < 340) && x < A.portaoX - 420,   /* cenário comum longe dos postos */
    iniciar(ctx){
      ctx.scr.classList.remove('cq-final');
      ctx.J.cq = {postos:A.postos.map(p => Object.assign({}, p, {prog:0, ativo:p.dono === 'aliado', usados:0, spawn:A.reforco, cmd:null, el:null})),
        pelotoes:(A.pelotoes || []).map(x => Object.assign({}, x, {feito:false})),
        tomados:0, perdidos:0, contra:null, contraFeito:false, contraEm:0, repelidos:0, portao:false, geral:null, bencao:false, tropaT:0};
    },
    cenario(ctx){
      const cq = ctx.J.cq;
      cq.postos.forEach(p => cenarioPosto(ctx, p));
      const f = document.createElement('div'); f.className = 'cq-forte'; f.style.cssText = `left:${A.portaoX + 330}px;top:${ESC_CHAO0 + 26}px`;
      f.innerHTML = `${ASSETS_IMG['escadaria/fortaleza'] ? `<img src="${ASSETS_IMG['escadaria/fortaleza']}" alt="">` : ''}<b class="cq-rot">Fortaleza do Polemarco</b>`;
      ctx.mundo.appendChild(f); cq.forteEl = f;
      const b = document.createElement('div'); b.className = 'cq-barreira'; b.style.cssText = `left:${A.portaoX - 30}px;top:${ESC_CHAO0 - 160}px`;
      ctx.mundo.appendChild(b); cq.barreira = b;
      setTimeout(() => { if (ctx.J.api === ESCJ && !ctx.J.acabou) ctx.aviso(`<small>${A.missao.kicker}</small>${A.missao.n}`, 2000, 'inicio'); }, 50);
    },
    limites(ctx){
      const cq = ctx.J.cq;
      return cq.geral ? [A.portaoX - 120, A.fimX - 60] : [40, cq.portao ? A.fimX - 60 : A.portaoX - 50];
    },
    /* AUTO sem inimigos por perto: defende o contra-ataque, captura o posto em que está ou segue para o próximo */
    rumo(ctx, u){
      const cq = ctx.J.cq, mz = Math.abs(u.z - .5) > .1 ? Math.sign(.5 - u.z) : 0;
      let alvo = null;
      if (cq.contra) alvo = cq.contra.p.x;
      else {
        const dentro = cq.postos.find(p => p.tipo === 'presenca' && p.dono !== 'aliado' && Math.abs(u.x - p.x) < R * .7);
        if (dentro) return {mx:0, mz};
        const prox = cq.postos.filter(p => p.dono !== 'aliado').sort((a, b) => a.x - b.x)[0];
        alvo = prox ? prox.x : cq.portao ? A.portaoX + 400 : A.portaoX - 200;
      }
      return {mx:Math.abs(alvo - u.x) > 60 ? Math.sign(alvo - u.x) : 0, mz};
    },
    morreu(ctx, e){
      const cq = ctx.J.cq;
      cq.postos.forEach(p => { if (p.cmd === e && p.dono !== 'aliado') capturar(ctx, p); });
      if (cq.contra && cq.contra.cmd === e){
        const p = cq.contra.p; cq.contra = null; cq.repelidos++;
        debandar(ctx, x => x.contra);
        ctx.aviso(`<small>${p.n}</small>Contra-ataque repelido`, 1500, 'vitoria'); som('metal');
        ctx.hudProg();
      }
    },
    fase(ctx, dt){
      const J = ctx.J, cq = J.cq, H = ctx.heroi(), u = H && H.u;
      if (!u || J.fase === 'vitoria' || J.acabou) return;
      if (J.tempo >= A.limite){ ctx.fim(false, 'tempo'); return; }
      for (const p of cq.postos){
        const dentro = Math.abs(u.x - p.x) < R && H.vivo;
        if (p.dono === 'aliado'){
          if (dentro && p.tipo === 'base' && H.hp < H.max){ H.hp = Math.min(H.max, H.hp + H.max * .04 * dt); cq.curou = (cq.curou || 0) + dt; }
          continue;
        }
        if (!p.ativo && Math.abs(u.x - p.x) < ctx.vw * .5 + 520) ativar(ctx, p);
        if (p.ativo && Math.abs(u.x - p.x) < 1150){ p.spawn -= dt; if (p.spawn <= 0){ p.spawn = A.reforco; reforco(ctx, p); } }
        if (p.tipo === 'presenca'){
          const contestado = ctx.inimigos.some(e => e.vivo && Math.abs(e.x - p.x) < R);   /* quem ainda está surgindo também conta */
          if (dentro && !contestado) p.prog = Math.min(1, p.prog + dt / p.tempo);
          else if (!dentro) p.prog = Math.max(0, p.prog - dt / (p.tempo * 3));
          p.contestado = dentro && contestado;
          if (p.prog >= 1) capturar(ctx, p);
        }
      }
      for (const pl of cq.pelotoes){   /* pelotão do caminho: aparece uma vez, quando o herói se aproxima */
        if (pl.feito || Math.abs(u.x - pl.x) > ctx.vw * .5 + 350) continue;
        pl.feito = true; const de = u.x <= pl.x ? 1 : -1, n = Math.min(pl.tropa.length, Math.max(0, cap() - vivos(ctx).length));
        for (let i = 0; i < n; i++){ const e = soldado(ctx, pl.tropa[i], pl.x + de * (150 + i * 70), .1 + ((i * .29) % .8), null, {casa:pl.x, coleira:900}); e.entrando = .4 + i * .1; }
      }
      if (cq.contraEm > 0 && (cq.contraEm -= dt) <= 0) iniciarContra(ctx);
      if (cq.contra && (cq.contra.t -= dt) <= 0){   /* o oficial segurou o posto: volta para o inimigo */
        const c = cq.contra, p = c.p; cq.contra = null; cq.perdidos++;
        p.dono = 'inimigo'; p.cmd = c.cmd; p.ativo = true; p.spawn = A.reforco; c.cmd.contra = false;
        ctx.inimigos.forEach(e => { if (e.contra){ e.contra = false; e.posto = p.id; } });
        elPosto(p); ctx.aviso(`<small>Posto perdido · derrote o ${c.cmd.nome || 'oficial'} para retomar</small>${p.n}`, 2000, 'chefe'); som('pesado');
        ctx.hudProg();
      }
      if (!cq.geral) portao(ctx, !cq.postos.some(p => p.dono === 'inimigo'));
      if (cq.portao && !cq.geral && u.x > A.portaoX - 220) iniciarGeneral(ctx);
      if (cq.geral){
        if (cq.geral.vivo && (cq.tropaT -= dt) <= 0){
          cq.tropaT = A.general.reforco;
          const n = ctx.inimigos.filter(e => e.vivo && e.papel === 'soldado').length;
          if (n < A.general.maxTropa && vivos(ctx).length < cap()){ const L = A.general.tropa, e = soldado(ctx, L[Math.floor(Math.random() * L.length)], A.fimX - 80, Math.random() * .9 + .05, null, {casa:A.portaoX + 500, coleira:2400}); e.entrando = .5; }
        }
        if (!cq.geral.vivo && cq.geral.t > .4){
          J.fase = 'vitoria'; debandar(ctx, () => true); ctx.hudProg();
          ctx.aviso(`<small>${A.missao.n}</small>VALE CONQUISTADO`, 2200, 'vitoria'); som('vitoria');
          setTimeout(() => { if (ctx.J.api === ESCJ) ctx.fim(true); }, 1300);
        }
      }
    },
    /* minimapa do vale no alto da tela */
    hud(ctx){
      const cq = ctx.J.cq, pc = x => (x / A.fimX * 100).toFixed(1);
      $('escProg').innerHTML = `<div class="cq-mapa"><i class="cq-trilho"></i>
        ${cq.postos.map(p => `<b class="cq-pin ${p.dono} ${cq.contra && cq.contra.p === p ? 'alerta' : ''}" style="left:${pc(p.x)}%;--dono:${CQ_COR[p.dono]}" title="${p.n}">${CQ_ICONE[p.tipo]}</b>`).join('')}
        <b class="cq-pin forte ${cq.portao ? 'aberto' : ''} ${cq.geral && !cq.geral.vivo ? 'aliado' : ''}" style="left:${pc(A.portaoX + 330)}%" title="Fortaleza do Polemarco">☠</b>
        <i class="cq-eu" id="cqEu"></i></div>`;
      cq.postos.forEach(elPosto);
    },
    quadro(ctx){
      const J = ctx.J, cq = J.cq, H = ctx.heroi(), u = H && H.u; if (!u) return;
      const eu = document.getElementById('cqEu'); if (eu) eu.style.left = (u.x / A.fimX * 100).toFixed(1) + '%';
      cq.postos.forEach(p => { if (p.progEl){ const v = p.tipo === 'presenca' && p.dono !== 'aliado' ? p.prog : 0; p.progEl.style.width = (v * 100).toFixed(0) + '%'; p.el.classList.toggle('tomando', v > 0); p.el.classList.toggle('contestado', !!p.contestado); } });
      const resta = Math.max(0, A.limite - J.tempo), rel = `⏱ ${Math.floor(resta / 60)}:${String(Math.floor(resta % 60)).padStart(2, '0')}`;
      let t = '', alerta = false;
      const aqui = cq.postos.find(p => p.tipo === 'presenca' && p.dono !== 'aliado' && Math.abs(u.x - p.x) < R);
      if (J.fase === 'vitoria') t = 'Vale conquistado!';
      else if (cq.contra){ t = `⚠ Defenda ${cq.contra.p.n}: derrote o ${cq.contra.cmd.nome} (${Math.ceil(cq.contra.t)} s)`; alerta = true; }
      else if (aqui) t = aqui.contestado ? `Expulse os inimigos da área de ${aqui.n}` : `Tomando ${aqui.n}… ${Math.round(aqui.prog * 100)}%`;
      else if (cq.geral) t = `Derrote o ${A.general.n}`;
      else if (cq.portao) t = 'O portão abriu: avance até a fortaleza ›';
      else {   /* o posto não aliado mais perto (se estiver na tela); senão, o próximo inimigo no caminho */
        const nao = cq.postos.filter(p => p.dono !== 'aliado'), dist = p => Math.abs(p.x - u.x);
        const prox = nao.filter(p => dist(p) < 700).sort((a, b) => dist(a) - dist(b))[0] || nao.filter(p => p.dono === 'inimigo').sort((a, b) => a.x - b.x)[0] || nao[0];
        if (prox) t = prox.tipo === 'comandante' ? `Tome ${prox.n}: derrote o ${(prox.cmd && prox.cmd.nome) || prox.comandante.n}` : `Tome ${prox.n}${prox.dono === 'neutro' ? ' (opcional)' : ''}: fique na área sem inimigos`;
      }
      const html = `<span>${rel}</span> ${t}`, el = document.getElementById('cqObj');
      if (el && el.dataset.v !== html){ el.dataset.v = html; el.innerHTML = html; el.classList.toggle('alerta', alerta); }
    },
    resultado(ctx, venceu, xpLin, motivo){
      const J = ctx.J, cq = J.cq, h = cqHist(), linhas = [];
      if (venceu) registrarAtividade('conquista');
      const est = venceu ? 1 + (cq.perdidos === 0 ? 1 : 0) + (J.tempo < A.tempoEstrela ? 1 : 0) : 0;
      h.recorde = h.recorde || {abates:0, tempo:0};
      h.recorde.abates = Math.max(h.recorde.abates, J.abates);
      let semRw = false;
      if (venceu){
        let rw = {};
        if (consumirTentativa('conquista')){ rw = somarRw(rw, A.rwVitoria(est)); rw.gold = (rw.gold || 0) + J.ouro; }
        else semRw = true;
        if (!h.pago.primeira){ h.pago.primeira = 1; rw = somarRw(rw, A.rwPrimeira); }
        for (let k = 1; k <= est; k++) if (!h.pago['e' + k]){ h.pago['e' + k] = 1; rw.gems = (rw.gems || 0) + A.gemsEstrela; }
        linhas.push(...darRecompensas(rw, 'Conquista do Vale'));
        h.estrelas = Math.max(h.estrelas || 0, est); h.vitorias = (h.vitorias || 0) + 1;
        if (!h.recorde.tempo || J.tempo < h.recorde.tempo) h.recorde.tempo = Math.round(J.tempo);
      }
      const tm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
      const pode = tentativasRestantes('conquista') > 0;
      return `<div class="esc-res-box ${venceu ? 'win' : 'lose'}">
        <small class="kicker">${A.missao.kicker} · ${A.missao.n}</small><h2>${venceu ? 'Vale conquistado' : 'Derrota'}</h2>
        ${venceu ? `<div class="stars">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</span>`).join('')}</div>
          <ul class="conds"><li class="ok">✔ Derrotar o ${A.general.n}</li><li class="${cq.perdidos === 0 ? 'ok' : ''}">${cq.perdidos === 0 ? '✔' : '✖'} Nenhum posto perdido</li><li class="${J.tempo < A.tempoEstrela ? 'ok' : ''}">${J.tempo < A.tempoEstrela ? '✔' : '✖'} Menos de ${tm(A.tempoEstrela)} (${tm(J.tempo)})</li></ul>
          ${linhas.length ? `<div class="rw">${linhas.map(l => `<span>${l}</span>`).join('')}</div>` : ''}${semRw ? '<p class="note">As 3 vitórias com recompensa de hoje já foram usadas.</p>' : ''}`
        : `<p>${motivo === 'tempo' ? 'O tempo acabou: o exército das sombras se reorganizou no vale.' : 'A equipe caiu. Use o acampamento aliado para recuperar vida, esquive dos golpes marcados no chão e evolua os heróis.'}</p>`}
        <p class="esc-feitos"><i><span>Abates</span> <b>${J.abates}</b></i><i><span>Postos tomados</span> <b>${cq.tomados}</b></i>${cq.repelidos ? `<i><span>Contra-ataques repelidos</span> <b>${cq.repelidos}</b></i>` : ''}${J.perfeitas ? `<i><span>Esquivas perfeitas</span> <b>${J.perfeitas}</b></i>` : ''}</p>
        ${xpLin.length ? `<p class="esc-xp">${xpLin.join(' · ')}</p>` : '<p class="esc-xp">Deuses em prévia não recebem XP.</p>'}
        <div class="row">${pode ? '<button class="btn gold" onclick="conqIniciar()">↻ Jogar de novo</button>' : ''}<button class="btn" onclick="escFechar()">Central</button></div></div>`;
    },
  };
}

/* ---------- painel na Central de Atividades ---------- */
UI_ATIV.conquista = {
  corpo(){
    const A = ATIV.conquista, h = cqHist(), eq = conqEquipe(), est = h.estrelas || 0, pc = x => (x / A.fimX * 100).toFixed(1);
    const rot = {aliado:'Aliado', neutro:'Neutro', inimigo:'Inimigo'};
    return `<div class="cq-card">
      <div class="cq-cab"><small class="kicker">${A.missao.kicker}</small><h3 class="serif">${A.missao.n}</h3><p>${A.missao.d}</p></div>
      <div class="cq-faixa" aria-label="Mapa do vale">
        ${A.postos.map(p => `<span class="cq-fp ${p.dono}" style="left:${pc(p.x)}%;--dono:${CQ_COR[p.dono]}"><b>${CQ_ICONE[p.tipo]}</b><small>${p.n}</small></span>`).join('')}
        <span class="cq-fp forte" style="left:${pc(A.portaoX + 330)}%"><b>☠</b><small>Fortaleza</small></span></div>
      <div class="cq-est">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}">★</span>`).join('')}<small>vencer · nenhum posto perdido · menos de ${Math.round(A.tempoEstrela / 60)} min</small></div>
      ${previa('Cada vitória com 3 estrelas (até 3 por dia)', A.rwVitoria(3))}
      <p class="note cq-nota">1ª vitória: 💎 ${A.rwPrimeira.gems} · cada estrela nova: 💎 ${A.gemsEstrela}.</p>
      <details class="cq-det"><summary>Postos, contra-ataque e general</summary><ul class="cq-lista">
        ${A.postos.map(p => `<li style="--dono:${CQ_COR[p.dono]}"><b>${CQ_ICONE[p.tipo]} ${p.n}</b> <em>${rot[p.dono]}</em><small>${p.d}</small></li>`).join('')}
        <li style="--dono:#ff9a5a"><b>⚠ Contra-ataque</b><small>${A.contra.d}</small></li>
        <li style="--dono:#d8353a"><b>☠ ${A.general.n}</b><small>${A.general.d} O portão só abre com os três postos inimigos tomados.</small></li></ul></details>
      <h4 class="serif cq-eqt">Equipe <small>${eq.length}/3 · troque durante a luta (1–3)</small></h4>
      <div class="esc-slots cq-slots">${[0, 1, 2].map(i => { const cid = eq[i], c = cid && C(cid);
        return c ? `<button class="esc-slot on" style="--ec:${ELEM[c.el].c}" onclick="conqAlternar('${cid}')" title="Tirar da equipe"><i>${i + 1}</i>${heroSVG(c, {head:true})}<b>${c.n}</b><small>${CLASSES[c.cls]} · ${escKit(cid).hab.n}</small></button>`
          : `<div class="esc-slot vazio"><i>${i + 1}</i><small>vazio</small></div>`; }).join('')}</div>
      <details class="cq-det"><summary>Trocar heróis (${escCandidatos().length} ${plural(escCandidatos().length, 'disponível', 'disponíveis')})</summary>
        <div class="esc-eq cq-eq">${escCandidatos().map(cid => { const c = C(cid), i = eq.indexOf(cid), s = escStats(cid);
          return `<button class="esc-deus ${i >= 0 ? 'on' : ''}" style="--ec:${ELEM[c.el].c}" onclick="conqAlternar('${cid}')" title="${c.n} · ${CLASSES[c.cls]} · ${ELEM[c.el].n}">${i >= 0 ? `<i>${i + 1}</i>` : ''}${heroSVG(c, {head:true})}<b>${c.n}</b><small>Nv ${s.lvl}${s.previa ? ' · prévia' : ''}</small><em>${CLASSES[c.cls]}</em></button>`; }).join('')}</div></details>
      <details class="cq-det"><summary>Controles</summary><div class="note">Os mesmos da Escadaria: mover (WASD/setas ou direcional), <b>J</b> combo, <b>K</b> habilidade, <b>U</b> especial, <b>Espaço</b> esquiva, <b>1–3</b> troca de herói, <b>T</b> AUTO. O mapa no alto mostra os postos (azul aliado, vermelho inimigo, claro neutro) e onde você está; dá para voltar pelo vale para defender um posto.</div></details>
    </div>`;
  },
  chips(){
    const h = cqHist(), r = h.recorde;
    return [r && r.abates ? `<span class="at-chip">🏆 Recorde <b>${r.abates} ${plural(r.abates, 'abate', 'abates')}</b>${r.tempo ? ` · <b>${Math.floor(r.tempo / 60)}:${String(r.tempo % 60).padStart(2, '0')}</b>` : ''}</span>` : '',
      `<span class="at-chip">⏱ Limite <b>${Math.round(ATIV.conquista.limite / 60)} min</b></span>`];
  },
  acoes(){
    const r = tentativasRestantes('conquista'), eq = conqEquipe();
    return [{t:'⚔ Iniciar a conquista', cls:'gold big', f:'conqIniciar()', dis:!eq.length || r <= 0, tit:r <= 0 ? 'As vitórias com recompensa de hoje já foram usadas' : ''}];
  },
};
