/* ----- Provações de Ascensão: DUELO DE LEITURA (1 contra 1) ----- */
const DUELO = {
  INT:{pesado:{ic:'⬇', n:'Golpe pesado'}, rapido:{ic:'➤', n:'Investida'}, carga:{ic:'◎', n:'Concentrando'}, furia:{ic:'✸', n:'Fúria'}, finta:{ic:'?', n:'Finta'}},
  ACOES:{atacar:{ic:'⚔', n:'Atacar', k:'1'}, bloquear:{ic:'🛡', n:'Bloquear', k:'2'}, esquivar:{ic:'➶', n:'Esquivar', k:'3'}, hab:{ic:'✦', n:'Habilidade', k:'4'}},
  /* multiplicadores [dano do herói, dano do guardião] por intenção × ação */
  TAB:{
    pesado:{atacar:[1, 1], bloquear:[0, .45], esquivar:[.6, 0], hab:[2.2, 1], nada:[0, 1]},
    rapido:{atacar:[1, .7], bloquear:[.5, 0], esquivar:[0, .5], hab:[2.2, .7], nada:[0, .8]},
    carga:{atacar:[1.3, 0], bloquear:[0, 0], esquivar:[0, 0], hab:[2.6, 0], nada:[0, 0]},
    furia:{atacar:[1, 1.8], bloquear:[0, 1], esquivar:[.4, 0], hab:[2.2, 1.8], nada:[0, 1.8]},
  },
  resolver(int, acao){ return DUELO.TAB[int][acao] || DUELO.TAB[int].nada; },
  intencao(ant, d, rnd = Math.random){
    if (ant === 'carga') return 'furia';
    const r = rnd(), fin = d >= 6 ? .14 : 0, carga = ant === 'furia' ? 0 : .18;
    if (r < fin) return 'finta';
    const x = (r - fin) / (1 - fin);
    return x < carga ? 'carga' : x < carga + (1 - carga) / 2 ? 'pesado' : 'rapido';
  },
};
MINIJOGOS.ascensao = {
  n:'Duelo de leitura', musica:'combate',
  como:`<p>Seu campeão enfrenta o guardião sozinho. A cada rodada o guardião <b>mostra a intenção</b>; escolha a resposta antes do tempo acabar.</p>
    <table class="mj-tab"><tr><th>Intenção</th><th>Melhor resposta</th></tr>
    <tr><td>⬇ Golpe pesado</td><td>➶ Esquivar (sem dano + contra-ataque)</td></tr>
    <tr><td>➤ Investida</td><td>🛡 Bloquear (sem dano + revide)</td></tr>
    <tr><td>◎ Concentrando</td><td>⚔ Atacar livre — ou ✦ Habilidade, que interrompe a Fúria</td></tr>
    <tr><td>✸ Fúria</td><td>➶ Esquivar (bloquear ainda dói)</td></tr>
    <tr><td>? Finta</td><td>pode ser pesado ou investida (dificuldade 6+)</td></tr></table>
    <p>✦ Habilidade: muito dano, recarrega em 3 rodadas. Teclas 1–4.</p>`,
  preparo(J){
    return `<small>Campeão</small><div class="mj-escolha">${J.s.eq.map((h, i) => `<button class="mj-pp ${i === J.s.ci ? 'on' : ''}" onclick="MJ.s.ci=${i};document.getElementById('mjPrep').innerHTML=MINIJOGOS.ascensao.preparo(MJ)">${mjCabeca(h.cid)}<small>${h.c.n}</small><em>${CLASSES[h.cls]}</em></button>`).join('')}</div>`;
  },
  iniciar(J){
    const eq = mjEquipe(J.cfg), ini = J.cfg.inimigos, ch = ini.find(e => e.boss) || ini.slice().sort((a, b) => b.hp - a.hp)[0];
    const ci = eq.reduce((m, h, i) => (h.st.atk * 2 + h.st.hp / 6 > eq[m].st.atk * 2 + eq[m].st.hp / 6 ? i : m), 0);
    const hp = Math.round(ini.reduce((a, e) => a + e.hp, 0) * .4);
    J.s = {eq, ci, d:Number(J.p.dif) || 1, E:{key:ch.key, n:ch.boss ? ch.name : 'Guardião da Ascensão', hp, max:hp, atk:Math.round(Math.max(...ini.map(e => e.atk)) * 1.25), def:Math.round(ini.reduce((a, e) => a + e.def, 0) / ini.length)},
      fase:'espera', int:null, real:null, rel:0, T:0, cdHab:0, ant:null, rodada:0, anim:0, log:''};
    $('mjBase').innerHTML = Object.entries(DUELO.ACOES).map(([k, a]) => `<button class="btn mj-bt du-ac" id="duA-${k}" onclick="MINIJOGOS.ascensao.agir(MJ,'${k}')">${a.ic} ${a.n}<small>${a.k}</small></button>`).join('');
  },
  comecar(J){
    const s = J.s, h = s.eq[s.ci];
    s.H = {cid:h.cid, n:h.c.n, hp:Math.round(h.st.hp * 1.8), max:Math.round(h.st.hp * 1.8), atk:h.st.atk, def:h.st.def, crit:h.st.crit || .1};
    $('mjPalco').innerHTML = `<div class="du">
      <div class="du-lado heroi"><div class="du-fig" id="duH">${mjCorpo(h.cid)}</div><div class="du-nome">${h.c.n}</div><div id="duHb"></div></div>
      <div class="du-meio"><div class="du-int" id="duInt"></div><div class="du-log" id="duLog"></div></div>
      <div class="du-lado ini"><div class="du-fig grande" id="duE">${mjMonstroGrande(s.E.key)}</div><div class="du-nome">${s.E.n}</div><div id="duEb"></div></div></div>`;
    this.novaRodada(J);
  },
  novaRodada(J){
    const s = J.s; s.rodada++;
    s.int = DUELO.intencao(s.ant, s.d); s.real = s.int === 'finta' ? (Math.random() < .5 ? 'pesado' : 'rapido') : s.int;
    s.T = Math.max(1.5, 3.6 - s.d * .18); s.rel = s.T; s.fase = 'escolha';
    this.desenhar(J);
  },
  agir(J, acao){
    if (!J || J.fim || J.pausado || !J.comecou) return;
    const s = J.s; if (s.fase !== 'escolha') return;
    if (acao === 'hab' && s.cdHab > 0){ toast('Habilidade recarregando'); return; }
    this.resolver(J, acao);
  },
  resolver(J, acao){
    const s = J.s, [hd, ed] = DUELO.resolver(s.real, acao);
    s.fase = 'golpe'; s.anim = .85;
    if (acao === 'hab') s.cdHab = 3; else s.cdHab = Math.max(0, s.cdHab - 1);
    let txt = [];
    if (hd > 0){ const crit = Math.random() < s.H.crit, d = mjDano(s.H.atk, s.E.def, 2.4 * hd * (crit ? 1.6 : 1)); s.E.hp = Math.max(0, s.E.hp - d); J.stats.dealt += d;
      mjFlut(74, 34, (crit ? 'CRÍTICO ' : '') + fmt(d), crit ? 'crit' : 'dano'); txt.push(`você causa <b>${fmt(d)}</b>`); this.anima('duE', 'tranco'); som(acao === 'hab' ? 'especial' : 'corte'); }
    if (ed > 0){ const d = mjDano(s.E.atk, s.H.def, 2.2 * ed); s.H.hp = Math.max(0, s.H.hp - d); J.stats.taken += d;
      mjFlut(24, 34, fmt(d), 'mal'); txt.push(`você sofre <b>${fmt(d)}</b>`); this.anima('duH', 'tranco'); som(ed >= 1.5 ? 'pesado' : 'impacto'); }
    if (!hd && !ed) som(acao === 'esquivar' ? 'esquiva' : 'metal');
    const perfeito = (s.real === 'pesado' && acao === 'esquivar') || (s.real === 'rapido' && acao === 'bloquear') || (s.real === 'furia' && acao === 'esquivar') || (s.real === 'carga' && acao === 'hab');
    s.ant = s.real === 'carga' && acao === 'hab' ? null : s.real;   /* habilidade na concentração interrompe a fúria */
    s.log = `${acao === 'nada' ? 'Você hesitou' : DUELO.ACOES[acao].n}${s.int === 'finta' ? ` (a finta era ${DUELO.INT[s.real].n.toLowerCase()})` : ''}: ${txt.join(' · ') || 'nada acontece'}${perfeito ? ' · <b class="ok">leitura perfeita!</b>' : ''}`;
    this.desenhar(J);
    if (s.E.hp <= 0){ J.derrotados = 1; setTimeout(() => terminarMinijogo(this.resultado(J, 'vitoria')), 500); s.fase = 'fim'; }
    else if (s.H.hp <= 0){ setTimeout(() => terminarMinijogo(this.resultado(J, 'derrota')), 500); s.fase = 'fim'; }
  },
  anima(id, c){ const e = $(id); if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); },
  passo(J, dt){
    const s = J.s; if (!s.H) return;
    if (s.fase === 'escolha'){ s.rel -= dt; if (s.rel <= 0) this.resolver(J, 'nada'); else { const r = document.querySelector('#duInt .du-rel'); if (r) r.style.width = (s.rel / s.T * 100) + '%'; } }
    else if (s.fase === 'golpe'){ s.anim -= dt; if (s.anim <= 0) this.novaRodada(J); }
  },
  desenhar(J){
    const s = J.s, I = DUELO.INT[s.int];
    $('duInt').innerHTML = s.fase === 'escolha' ? `<b class="du-ic ${s.int}">${I.ic}</b><span>${I.n}</span><i class="du-rel"></i>` : `<b class="du-ic">…</b>`;
    $('duLog').innerHTML = s.log;
    $('duHb').innerHTML = mjBarra(s.H.hp / s.H.max, 'vida') + `<small>${fmt(s.H.hp)}</small>`;
    $('duEb').innerHTML = mjBarra(s.E.hp / s.E.max, 'inimigo') + `<small>${fmt(s.E.hp)}</small>`;
    const b = $('duA-hab'); if (b){ b.disabled = s.cdHab > 0; b.querySelector('small').textContent = s.cdHab > 0 ? `${s.cdHab} rod.` : '4'; }
    mjHud(`<span>Rodada <b>${s.rodada}</b></span><span>Dificuldade <b>${s.d}</b></span>`);
  },
  tecla(J, e, desce){
    if (!desce || e.repeat) return false;
    const k = {Digit1:'atacar', Digit2:'bloquear', Digit3:'esquivar', Digit4:'hab', KeyJ:'atacar', KeyK:'bloquear', KeyL:'esquivar', KeyU:'hab'}[e.code];
    if (!k) return false; this.agir(J, k);
  },
  resultado(J, motivo){
    const s = J.s, H = s.H;
    return {win:motivo === 'vitoria', hp:H ? H.hp / H.max : 0, derrotados:motivo === 'vitoria' ? 1 : 0, stats:J.stats};
  },
};
