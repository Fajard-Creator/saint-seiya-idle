/* ----- Defesa do Reino: MURALHA (defesa em 3 trilhas, tempo real) ----- */
const MURALHA = {
  Y:[27, 51, 75], VAGAS:[13, 24], PORTAO:7,
  alcance:{tanque:7, guerreiro:9, assassino:10, arqueiro:70, mago:52, curandeiro:38},
  mult:{tanque:.8, guerreiro:1, assassino:1.2, arqueiro:.9, mago:.8, curandeiro:.45},
  bloqueia: cls => cls === 'tanque' || cls === 'guerreiro',
  velocidade: e => e.boss ? 3.4 : e.kind === 'flyer' ? 7 : 5,
  aDistancia: e => !e.boss && (e.kind === 'orb' || e.kind === 'arrow'),
};
MINIJOGOS.defesa = {
  n:'Muralha', musica:'acao',
  como:`<p>As hordas marcham pelas <b>3 trilhas</b> até o portão da cidadela. Se a vida do portão acabar, a defesa termina — cada onda vencida rende recompensa.</p><ul>
    <li>Antes de cada onda, <b>toque num herói e depois numa vaga</b> para reorganizar (2 vagas por trilha).</li>
    <li>🛡 Tanques e ⚔ guerreiros <b>seguram</b> os inimigos na trilha. 🏹 Arqueiros e ✦ magos atiram de longe (magos atingem em área). ✚ Curandeiros curam a própria trilha e as vizinhas. Voadores passam por cima.</li>
    <li><b>Chuva de flechas</b>: quando carregar, toque numa trilha (ou teclas 1–3) para atingir todos nela.</li>
    <li>Entre ondas, os heróis se recuperam; quem caiu volta na onda seguinte com pouca vida.</li></ul>`,
  iniciar(J){
    const eq = mjEquipe(J.cfg).slice(0, 6), her = [], ocup = {};
    const pref = h => MURALHA.bloqueia(h.cls) ? [1, 0] : [0, 1];
    eq.sort((a, b) => MURALHA.bloqueia(b.cls) - MURALHA.bloqueia(a.cls)).forEach((h, i) => {
      let r = i % 3, v = pref(h).find(v => !ocup[r + ':' + v]);
      if (v == null){ for (let rr = 0; rr < 3 && v == null; rr++){ v = pref(h).find(x => !ocup[rr + ':' + x]); if (v != null) r = rr; } }
      ocup[r + ':' + v] = 1;
      her.push({id:'h' + i, cid:h.cid, cls:h.cls, n:h.c.n, r, v, hp:h.hp, max:h.max, atk:h.st.atk, def:h.st.def, spd:h.st.spd, crit:h.st.crit || .1, cura:h.st.cura || 1, cd:mjRnd(0, .8)});
    });
    const portao = Math.round(her.reduce((a, h) => a + h.max, 0) * .5);
    const O = J.cfg.ondas || {max:ATIV.defesa.maxOndas, cura:ATIV.defesa.cura, gerar:ondaDefesa};
    J.s = {her, ini:[], fila:[], O, onda:0, feitas:0, fase:'pausa', sel:null, portao, portaoMax:portao, flechas:0, flechasCd:18, spawn:0, auto:0, mediaAtk:her.reduce((a, h) => a + h.atk, 0) / Math.max(1, her.length)};
    $('mjPalco').innerHTML = `<div class="mu" id="muCampo"><div class="mu-portao" id="muPortao"></div>
      ${MURALHA.Y.map((y, r) => `<div class="mu-trilha" style="top:${y}%" onclick="MINIJOGOS.defesa.flechar(MJ,${r})"><span>${r + 1}</span></div>`).join('')}
      ${MURALHA.Y.map((y, r) => MURALHA.VAGAS.map((x, v) => `<div class="mu-vaga" style="left:${x}%;top:${y}%" onclick="event.stopPropagation();MINIJOGOS.defesa.tocarVaga(MJ,${r},${v})"></div>`).join('')).join('')}
      <div id="muUnid"></div></div>`;
    $('mjBase').innerHTML = `<button class="btn mj-bt" id="muFlechas" disabled>🏹 Chuva de flechas</button><button class="btn mj-bt" onclick="MJ.vel=MJ.vel===1?2:1;this.textContent='Velocidade '+MJ.vel+'×'">Velocidade 1×</button><button class="btn gold mj-bt grande" id="muOnda" onclick="MINIJOGOS.defesa.proximaOnda(MJ)">⚔ Começar onda 1</button>`;
    this.montarUnidades(J);
  },
  montarUnidades(J){
    const s = J.s, ic = {tanque:'🛡', guerreiro:'⚔', assassino:'🗡', arqueiro:'🏹', mago:'✦', curandeiro:'✚'};
    $('muUnid').innerHTML = s.her.map(h => `<div class="mu-u heroi ${s.sel === h.id ? 'sel' : ''}" id="mu-${h.id}" onclick="event.stopPropagation();MINIJOGOS.defesa.tocarVaga(MJ,${h.r},${h.v})">${mjCabeca(h.cid)}<i class="tf-cls">${ic[h.cls]}</i>${mjBarra(h.hp / h.max, 'vida')}</div>`).join('');
    this.desenhar(J);
  },
  tocarVaga(J, r, v){
    const s = J.s; if (!J.comecou || s.fase !== 'pausa') return;
    const u = s.her.find(h => h.r === r && h.v === v);
    if (s.sel){ const a = s.her.find(h => h.id === s.sel); if (u && u !== a){ u.r = a.r; u.v = a.v; } a.r = r; a.v = v; s.sel = null; som('clique'); }
    else if (u) s.sel = u.id;
    this.montarUnidades(J);
  },
  proximaOnda(J){
    const s = J.s; if (!J.comecou || s.fase !== 'pausa' || s.onda >= s.O.max) return;
    s.fila = s.O.gerar(s.onda).map((e, i) => ({...e, r:e.pos % 3}));
    s.fase = 'onda'; s.spawn = .3; s.sel = null; $('muOnda').disabled = true; $('muOnda').textContent = `Onda ${s.onda + 1} em curso`;
    som('especial'); this.montarUnidades(J);
  },
  flechar(J, r){
    const s = J.s; if (!J.comecou || s.fase !== 'onda' || s.flechas > 0) return;
    s.flechas = s.flechasCd; som('trovao');
    s.ini.filter(e => e.r === r && e.hp > 0).forEach(e => this.ferir(J, e, mjDano(s.mediaAtk, e.def, 2.6)));
    const t = document.querySelectorAll('.mu-trilha')[r]; if (t){ t.classList.remove('chuva'); void t.offsetWidth; t.classList.add('chuva'); }
  },
  passo(J, dt){
    const s = J.s;
    if (s.fase === 'pausa'){ this.desenhar(J); return; }
    if (s.fase !== 'onda') return;
    s.flechas = Math.max(0, s.flechas - dt);
    /* surgimento */
    if (s.fila.length){ s.spawn -= dt; if (s.spawn <= 0){ const e = s.fila.shift(); s.spawn = .9;
      const u = {id:'e' + Math.random().toString(36).slice(2, 7), key:e.key, n:e.name, boss:e.boss, kind:e.kind, r:e.r, x:101, hp:e.hp, max:e.hp, atk:e.atk, def:e.def, cd:1, vel:MURALHA.velocidade(e), dist:MURALHA.aDistancia(e)};
      s.ini.push(u); const d = document.createElement('div'); d.className = 'mu-u ini' + (u.boss ? ' chefe' : ''); d.id = 'mu-' + u.id; d.innerHTML = mjMonstro(u.key, true) + mjBarra(1, 'inimigo'); $('muUnid').appendChild(d); } }
    const vivosH = s.her.filter(h => h.hp > 0);
    /* inimigos: andam, são bloqueados, atacam */
    for (const e of s.ini){
      if (e.hp <= 0) continue;
      e.cd -= dt;
      const bloq = e.kind === 'flyer' ? null : vivosH.filter(h => h.r === e.r && MURALHA.bloqueia(h.cls) && MURALHA.VAGAS[h.v] < e.x && e.x - MURALHA.VAGAS[h.v] <= 6).sort((a, b) => MURALHA.VAGAS[b.v] - MURALHA.VAGAS[a.v])[0];
      if (bloq){ if (e.cd <= 0){ e.cd = 1.3; this.ferirHeroi(J, bloq, mjDano(e.atk, bloq.def * (bloq.cls === 'tanque' ? 1.3 : 1))); this.pulso(e); } continue; }
      if (e.dist && e.x <= 58){
        if (e.cd <= 0){ e.cd = 2; const alvo = vivosH.filter(h => Math.abs(h.r - e.r) <= 0).sort((a, b) => MURALHA.VAGAS[b.v] - MURALHA.VAGAS[a.v])[0];
          if (alvo) this.ferirHeroi(J, alvo, mjDano(e.atk, alvo.def)); else this.ferirPortao(J, mjDano(e.atk, 60)); this.pulso(e); }
        continue;
      }
      if (e.x <= MURALHA.PORTAO + 3){ if (e.cd <= 0){ e.cd = 1.2; this.ferirPortao(J, mjDano(e.atk, 60, e.boss ? 1.6 : 1)); this.pulso(e); } continue; }
      e.x -= e.vel * dt;
    }
    /* heróis */
    for (const h of vivosH){
      h.cd -= dt; if (h.cd > 0) continue;
      const hx = MURALHA.VAGAS[h.v];
      if (h.cls === 'curandeiro'){ const f = vivosH.filter(x => Math.abs(x.r - h.r) <= 1 && x.hp / x.max < .9).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (f){ h.cd = 1.3 * 100 / Math.max(40, h.spd); const c = Math.round(h.atk * 1.4 * h.cura); f.hp = Math.min(f.max, f.hp + c); this.flut(MURALHA.VAGAS[f.v], MURALHA.Y[f.r] - 8, '+' + fmt(c), 'cura'); continue; } }
      const alc = MURALHA.alcance[h.cls], alvo = s.ini.filter(e => e.hp > 0 && e.r === h.r && e.x >= hx - 3 && e.x - hx <= alc).sort((a, b) => a.x - b.x)[0]
        || (h.cls === 'arqueiro' || h.cls === 'mago' ? s.ini.filter(e => e.hp > 0 && Math.abs(e.r - h.r) === 1 && e.x - hx <= alc * .7 && e.x >= hx).sort((a, b) => a.x - b.x)[0] : null);
      if (!alvo){ h.cd = .15; continue; }
      h.cd = 1.3 * 100 / Math.max(40, h.spd);
      const crit = Math.random() < h.crit, d = mjDano(h.atk, alvo.def, MURALHA.mult[h.cls] * (crit ? 1.6 : 1));
      this.ferir(J, alvo, d, crit); this.pulso(h);
      if (h.cls === 'mago') s.ini.filter(e => e !== alvo && e.hp > 0 && e.r === alvo.r && Math.abs(e.x - alvo.x) < 9).forEach(e => this.ferir(J, e, Math.round(d * .3)));
      som(h.cls === 'mago' ? 'magia' : h.cls === 'arqueiro' ? 'esquiva' : 'corte', {intervalo:80});
    }
    if (s.portao <= 0) return this.fim(J);
    if (!s.fila.length && !s.ini.some(e => e.hp > 0)) this.ondaVencida(J);
    this.desenhar(J);
  },
  ondaVencida(J){
    const s = J.s; s.onda++; s.feitas++; s.ini = []; $('muUnid').querySelectorAll('.mu-u.ini').forEach(n => n.remove());
    som('vitoria'); mjFlut(50, 40, `Onda ${s.onda} defendida!`, 'ok');
    if (s.onda >= s.O.max){ return this.fim(J); }
    s.her.forEach(h => { h.hp = h.hp > 0 ? Math.min(h.max, h.hp + Math.round(h.max * (s.O.cura || .3))) : Math.round(h.max * .3); });
    s.fase = 'pausa'; $('muOnda').disabled = false; $('muOnda').textContent = `⚔ Começar onda ${s.onda + 1}`; this.montarUnidades(J);
  },
  ferir(J, e, d, crit){
    e.hp = Math.max(0, e.hp - d); J.stats.dealt += d;
    this.flut(e.x, MURALHA.Y[e.r] - 8, fmt(d), crit ? 'crit' : 'dano');
    if (e.hp <= 0){ J.derrotados++; const el = document.getElementById('mu-' + e.id); if (el){ el.classList.add('morto'); setTimeout(() => el.remove(), 500); } som('morte', {intervalo:120}); }
  },
  ferirHeroi(J, h, d){ h.hp = Math.max(0, h.hp - d); J.stats.taken += d; this.flut(MURALHA.VAGAS[h.v], MURALHA.Y[h.r] - 8, fmt(d), 'mal'); som('impacto', {intervalo:90}); },
  ferirPortao(J, d){ const s = J.s; s.portao = Math.max(0, s.portao - d); J.stats.taken += d; this.flut(MURALHA.PORTAO, 46, fmt(d), 'mal'); const p = $('muPortao'); p.classList.remove('ferido'); void p.offsetWidth; p.classList.add('ferido'); som('pesado', {intervalo:200}); },
  flut(x, y, t, c){ mjFlut(x, y, t, c); },
  pulso(u){ const el = document.getElementById('mu-' + u.id); if (!el) return; el.classList.remove('age'); void el.offsetWidth; el.classList.add('age'); },
  desenhar(J){
    const s = J.s;
    s.her.forEach(h => { const el = document.getElementById('mu-' + h.id); if (!el) return; el.style.left = MURALHA.VAGAS[h.v] + '%'; el.style.top = MURALHA.Y[h.r] + '%'; el.classList.toggle('morto', h.hp <= 0); el.querySelector('.mj-barra i').style.width = (h.hp / h.max * 100) + '%'; });
    s.ini.forEach(e => { const el = document.getElementById('mu-' + e.id); if (!el || e.hp <= 0) return; el.style.left = e.x + '%'; el.style.top = MURALHA.Y[e.r] + '%'; el.querySelector('.mj-barra i').style.width = (e.hp / e.max * 100) + '%'; });
    const fb = $('muFlechas'); if (fb){ fb.disabled = s.fase !== 'onda' || s.flechas > 0; fb.textContent = s.flechas > 0 ? `🏹 Flechas em ${Math.ceil(s.flechas)}s` : '🏹 Chuva de flechas: toque numa trilha'; }
    document.querySelectorAll('.mu-trilha').forEach(t => t.classList.toggle('mira', s.fase === 'onda' && s.flechas <= 0));
    mjHud(`<span>Onda <b>${Math.min(s.onda + 1, s.O.max)}/${s.O.max}</b></span><span title="Portão">🏰 ${mjBarra(s.portao / s.portaoMax, 'vida')}</span><span>Defendidas <b>${s.feitas}</b></span>`);
  },
  fim(J){ const s = J.s; if (s.fase === 'fim') return; s.fase = 'fim'; this.desenhar(J); setTimeout(() => terminarMinijogo(this.resultado(J, 'fim')), 500); },
  tecla(J, e, desce){
    if (!desce || e.repeat) return false;
    if (/^Digit[1-3]$/.test(e.code)){ this.flechar(J, +e.code.slice(5) - 1); return; }
    if (e.code === 'Space' || e.code === 'Enter'){ this.proximaOnda(J); return; }
    return false;
  },
  resultado(J){ const s = J.s; return {win:s.feitas >= s.O.max, ondas:s.feitas, hp:s.portao / s.portaoMax, stats:J.stats, derrotados:J.derrotados}; },
};
