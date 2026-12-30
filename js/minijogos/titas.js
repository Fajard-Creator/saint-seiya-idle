/* ----- Caçada Elemental: PONTOS FRACOS (raide em tempo real) ----- */
const RAIDE = {
  /* dano de uma runa: ataque médio da equipe × combo (até 6) */
  danoRuna: (atkMedio, def, combo, blindado) => mjDano(atkMedio, def, 7 * (1 + Math.min(6, combo) * .25) * (blindado ? .2 : 1)),
  MEC:{regen:'Regenera rápido se você ficar 3 s sem acertar uma runa.', furia:'Abaixo de 50% de vida, ataca com muito mais frequência.', invocar:'Invoca crias: toque nelas 3 vezes antes que firam a equipe.', alternar:'De tempos em tempos fica blindado (runas cinzentas rendem pouco): espere passar.'},
};
MINIJOGOS.titas = {
  n:'Pontos fracos', musica:'acao',
  como:`<p>A equipe ataca o elemental sozinha; o seu papel é <b>abrir as brechas</b>.</p><ul>
    <li><b>Toque nas runas</b> que brilham no corpo do elemental: dano enorme. Acertos seguidos aumentam o <b>combo</b>; deixar uma runa sumir zera o combo.</li>
    <li>Quando aparecer <b>⚠ GOLPE TITÂNICO</b>, toque em <b>Escudo</b> (Espaço) a tempo. Sem escudo, a equipe sofre muito.</li>
    <li>Cada elemental tem uma mecânica própria (veja abaixo). A pontuação é o dano causado.</li></ul>`,
  preparo(J){ const T = titaDoDia(); return `<div class="mj-mec"><b>${T.n}</b> · ${RAIDE.MEC[T.mec] || ''}</div>`; },
  iniciar(J){
    const e = J.cfg.inimigos.find(x => x.boss) || J.cfg.inimigos[0], eq = mjEquipe(J.cfg), T = titaDoDia();
    const hp = eq.reduce((a, h) => a + h.hp, 0), max = eq.reduce((a, h) => a + h.max, 0);
    const dps = eq.reduce((a, h) => a + mjDano(h.st.atk, e.def, 1, true) / (1.4 * 100 / Math.max(40, h.st.spd)), 0);
    J.s = {e:{key:e.key, n:e.name, hp:e.hp, max:e.hp, atk:e.atk, def:e.def, mec:e.mec || T.mec}, eq, hp, max, dps, atkMedio:eq.reduce((a, h) => a + h.st.atk, 0) / Math.max(1, eq.length),
      defMedia:eq.reduce((a, h) => a + h.st.def, 0) / Math.max(1, eq.length), dur:(ATIV.titas.turnosChefe || 12) * 5, runas:[], proxRuna:.8, combo:0, maxCombo:0, ataque:6, aviso:0, escudo:false, cdEscudo:0,
      ultimoAcerto:0, crias:[], proxCria:12, blindado:0, proxBlind:9, tick:0, dano:0};
    $('mjPalco').innerHTML = `<div class="ti" id="tiArena"><div class="ti-tita" id="tiTita">${this.figura(J)}</div><div id="tiRunas"></div><div id="tiCrias"></div>
      <div class="ti-aviso" id="tiAviso">⚠ GOLPE TITÂNICO</div><div class="ti-equipe">${eq.map(h => `<span class="ti-h">${mjCabeca(h.cid)}</span>`).join('')}<div class="ti-hp">${mjBarra(1, 'vida')}</div></div></div>`;
    $('mjBase').innerHTML = `<button class="btn mj-bt grande ti-escudo" id="tiEscudo" onclick="MINIJOGOS.titas.escudo(MJ)">🛡 Escudo <small>(Espaço)</small></button>`;
    this.desenhar(J);
  },
  /* v1.50: o elemental do dia (quadro da criatura); sem cena, a figura antiga */
  figura(J){ const T = titaDoDia(); return T.cena ? `<img class="ti-elem" src="assets/elementais/${T.cena}.webp" alt="">` : mjMonstroGrande(J.s.e.key); },
  escudo(J){
    const s = J.s; if (!J.comecou || J.pausado || J.fim || s.cdEscudo > 0) return;
    if (s.aviso > 0){ s.escudo = true; som('metal'); mjFlut(30, 70, 'BLOQUEADO!', 'ok'); }
    else { s.cdEscudo = 1.2; toast('Cedo demais: espere o aviso'); }
  },
  tocarRuna(J, id){
    const s = J.s, r = s.runas.find(x => x.id === id); if (!r || J.pausado || J.fim) return;
    s.runas = s.runas.filter(x => x !== r); document.getElementById(id)?.remove();
    s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo); s.ultimoAcerto = J.t;
    const d = RAIDE.danoRuna(s.atkMedio, s.e.def, s.combo, r.blind);
    this.ferir(J, d); mjFlut(r.x, r.y, (r.blind ? 'blindado ' : s.combo > 1 ? `×${s.combo} ` : '') + fmt(d), r.blind ? 'dano' : 'crit');
    som(r.blind ? 'metal' : 'impacto');
    const t = $('tiTita'); t.classList.remove('ferido'); void t.offsetWidth; t.classList.add('ferido');
  },
  tocarCria(J, id){
    const s = J.s, c = s.crias.find(x => x.id === id); if (!c || J.pausado) return;
    c.v--; som('corte');
    if (c.v <= 0){ s.crias = s.crias.filter(x => x !== c); document.getElementById(id)?.remove(); J.derrotados++; mjFlut(c.x, c.y, 'cria abatida', 'ok'); }
  },
  /* área visível do corpo do titã (a imagem usa object-fit: contain, alinhada embaixo), em % da arena */
  corpo(){
    const a = $('tiArena'), im = $('tiTita') && $('tiTita').querySelector('img');
    if (!a || !im || !im.naturalWidth) return {x0:42, x1:78, y0:20, y1:64};
    const A = a.getBoundingClientRect(), R = im.getBoundingClientRect(), k = Math.min(R.width / im.naturalWidth, R.height / im.naturalHeight);
    const w = im.naturalWidth * k, h = im.naturalHeight * k, x = R.left + (R.width - w) / 2, y = R.top + R.height - h;
    const px = v => (v - A.left) / A.width * 100, py = v => (v - A.top) / A.height * 100;
    return {x0:px(x + w * .22), x1:px(x + w * .78), y0:py(y + h * .12), y1:py(y + h * .72)};
  },
  ferir(J, d){ const s = J.s; const r = Math.min(d, s.e.hp); s.e.hp -= r; s.dano += r; J.stats.dealt += r; },
  sofrer(J, d, txt){ const s = J.s; s.hp = Math.max(0, s.hp - d); J.stats.taken += d; mjFlut(22, 78, (txt ? txt + ' ' : '') + '-' + fmt(d), 'mal'); },
  passo(J, dt){
    const s = J.s, E = s.e, T = titaDoDia(), furia = E.mec === 'furia' && E.hp < E.max * .5;
    /* dano automático da equipe */
    s.tick += dt; if (s.tick >= .5){ this.ferir(J, Math.round(s.dps * s.tick * (s.blindado > 0 ? .4 : 1))); s.tick = 0; }
    /* runas */
    s.proxRuna -= dt;
    if (s.proxRuna <= 0){ s.proxRuna = mjRnd(.9, 1.5) * (furia ? .75 : 1);
      const B = this.corpo(), r = {id:'r' + Math.random().toString(36).slice(2, 7), x:mjRnd(B.x0, B.x1), y:mjRnd(B.y0, B.y1), vida:furia ? .95 : 1.25, blind:s.blindado > 0};
      s.runas.push(r); const el = document.createElement('button'); el.className = 'ti-runa' + (r.blind ? ' blind' : ''); el.id = r.id; el.style.left = r.x + '%'; el.style.top = r.y + '%';
      el.onpointerdown = ev => { ev.preventDefault(); MINIJOGOS.titas.tocarRuna(MJ, r.id); }; $('tiRunas').appendChild(el); }
    s.runas.forEach(r => { r.vida -= dt; if (r.vida <= 0){ document.getElementById(r.id)?.remove(); if (!r.blind) s.combo = 0; } });
    s.runas = s.runas.filter(r => r.vida > 0);
    /* golpe titânico com aviso */
    s.cdEscudo = Math.max(0, s.cdEscudo - dt);
    if (s.aviso > 0){ s.aviso -= dt; if (s.aviso <= 0){
        const d = mjDano(E.atk, s.defMedia, 4.2); if (s.escudo) this.sofrer(J, Math.round(d * .1), 'Bloqueio'); else { this.sofrer(J, d, 'Golpe titânico'); som('pesado'); }
        s.escudo = false; $('tiTita').classList.remove('golpe'); if (!T.cena) $('tiTita').innerHTML = mjMonstroGrande(E.key); } }
    else { s.ataque -= dt; if (s.ataque <= 0){ s.ataque = furia ? 4.5 : 7; s.aviso = 1.6; som('sombra'); if (T.cena) $('tiTita').classList.add('golpe'); else $('tiTita').innerHTML = mjMonstroGrande(E.key, 'impacto'); } }
    /* mecânicas */
    if (E.mec === 'regen' && J.t - s.ultimoAcerto > 3){ E.hp = Math.min(E.max, E.hp + E.max * .006 * dt); }
    if (E.mec === 'invocar'){ s.proxCria -= dt; if (s.proxCria <= 0){ s.proxCria = 14; for (let i = 0; i < 2; i++){ const c = {id:'c' + Math.random().toString(36).slice(2, 7), x:mjRnd(14, 34), y:mjRnd(25, 60), v:3};
        s.crias.push(c); const el = document.createElement('button'); el.className = 'ti-cria'; el.id = c.id; el.style.left = c.x + '%'; el.style.top = c.y + '%'; el.innerHTML = mjMonstro('harpia', true);
        el.onpointerdown = ev => { ev.preventDefault(); MINIJOGOS.titas.tocarCria(MJ, c.id); }; $('tiCrias').appendChild(el); } som('magia'); } }
    if (s.crias.length){ s.tc = (s.tc || 0) + dt; if (s.tc >= 1){ s.tc = 0; this.sofrer(J, Math.round(mjDano(E.atk, s.defMedia, .35) * s.crias.length)); } }
    if (E.mec === 'alternar'){ if (s.blindado > 0) s.blindado -= dt; else { s.proxBlind -= dt; if (s.proxBlind <= 0){ s.proxBlind = 10; s.blindado = 3.5; som('metal'); } } }
    if (E.hp <= 0) return this.fim(J, true);
    if (s.hp <= 0 || J.t >= s.dur) return this.fim(J, false);
    this.desenhar(J);
  },
  desenhar(J){
    const s = J.s, E = s.e;
    $('tiAviso').classList.toggle('on', s.aviso > 0); $('tiEscudo').classList.toggle('pronto', s.aviso > 0); $('tiEscudo').classList.toggle('ok', s.escudo);
    $('tiTita').classList.toggle('blindado', s.blindado > 0);
    const hb = document.querySelector('.ti-hp .mj-barra i'); if (hb) hb.style.width = s.hp / s.max * 100 + '%';
    mjHud(`<span>${E.n} ${mjBarra(E.hp / E.max, 'inimigo')} ${Math.round(E.hp / E.max * 100)}%</span><span>Dano <b>${fmt(s.dano)}</b></span><span>Combo <b>×${s.combo}</b></span><span>⏱ ${Math.max(0, Math.ceil(s.dur - J.t))}s</span>`);
  },
  fim(J, win){ if (J.s.acabou) return; J.s.acabou = true; J.pausado = true; if (win){ J.derrotados++; som('vitoria'); } setTimeout(() => terminarMinijogo(this.resultado(J, win ? 'vitoria' : 'fim')), 450); },
  tecla(J, e, desce){ if (desce && !e.repeat && e.code === 'Space'){ this.escudo(J); return; } return false; },
  resultado(J, motivo){
    const s = J.s;
    return {win:motivo === 'vitoria', danoChefe:Math.round(s.dano), fracChefe:Math.min(1, s.dano / s.e.max), hp:s.hp / s.max, stats:J.stats, derrotados:J.derrotados, combo:s.maxCombo};
  },
};
