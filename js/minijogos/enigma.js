/* ----- Caminho dos Guardiões: ENIGMA TÁTICO (turnos manuais, intenções à vista, limite de turnos) ----- */
const ENIGMA = {
  LIMITE:8,
  HAB:{tanque:{n:'Provocar', d:'Todos os ataques individuais miram nele neste turno; ele sofre 50% menos', alvo:false},
    guerreiro:{n:'Golpe esmagador', d:'200% de dano e quebra o escudo do alvo', alvo:true},
    assassino:{n:'Execução', d:'160% de dano; 300% se o alvo estiver abaixo de 35% de vida', alvo:true},
    arqueiro:{n:'Flecha perfurante', d:'130% no alvo e 130% em outro inimigo', alvo:true},
    mago:{n:'Tempestade', d:'90% de dano em todos os inimigos', alvo:false},
    curandeiro:{n:'Bênção', d:'Cura 25% da vida máxima de todos os heróis', alvo:false}},
  /* intenção de cada inimigo no turno t (determinística: é um quebra-cabeça) */
  intencao(e, t, herois, i){
    const vivos = herois.filter(h => h.hp > 0); if (!vivos.length) return null;
    if (e.boss){ const c = ['forte', 'area', 'escudo'][t % 3]; return c === 'forte' ? {t:'forte', alvo:vivos.slice().sort((a, b) => a.hp - b.hp)[0].id} : {t:c}; }
    if (e.key === 'sacerdote') return {t:'curar'};
    return {t:'atacar', alvo:vivos[(t + i) % vivos.length].id};
  },
  mult:{forte:1.7, area:.65, atacar:1},
};
MINIJOGOS.guardioes = {
  n:'Enigma tático', musica:'misterio',
  como:`<p>Você comanda cada herói. Os inimigos <b>mostram o que vão fazer</b> (alvo e dano previsto). Derrote o <b>guardião</b> em até <b>${ENIGMA.LIMITE} turnos</b>.</p><ul>
    <li>Toque num herói para escolher a ação: <b>Atacar</b>, <b>Habilidade</b> (recarrega em 2 turnos) ou <b>Defender</b> (sofre metade). Ações com alvo: toque no inimigo.</li>
    <li>Toque em <b>Executar turno</b>: heróis agem primeiro, depois os inimigos cumprem as intenções.</li>
    <li>O guardião alterna golpe forte (no mais fraco), golpe em área e escudo. Sacerdotes curam o guardião.</li>
    <li>Sem sorte: o dano é exato. Tentativas livres — pense na sequência.</li></ul>`,
  iniciar(J){
    const her = mjEquipe(J.cfg).map((h, i) => ({id:'g' + i, cid:h.cid, cls:h.cls, n:h.c.n, hp:h.hp, max:h.max, atk:h.st.atk, def:h.st.def, cura:h.st.cura || 1, cd:0, acao:null, def2:false, prov:false}));
    const ini = J.cfg.inimigos.map((e, i) => ({id:'i' + i, key:e.key, n:e.name, boss:e.boss, hp:e.hp, max:e.hp, atk:e.atk, def:e.def, esc:0, int:null}));
    J.s = {her, ini, turno:0, sel:null, esperaAlvo:null, log:[]};
    this.planejar(J);
    $('mjBase').innerHTML = `<button class="btn mj-bt" onclick="MINIJOGOS.guardioes.padrao(MJ)">↺ Ações padrão</button><button class="btn gold mj-bt grande" id="enExec" onclick="MINIJOGOS.guardioes.executar(MJ)">⚔ Executar turno</button>`;
  },
  planejar(J){
    const s = J.s; s.ini.forEach((e, i) => e.int = e.hp > 0 ? ENIGMA.intencao(e, s.turno, s.her, i) : null);
    s.her.forEach(h => { h.prov = false; h.def2 = false; if (!h.acao || h.hp <= 0) h.acao = h.hp > 0 ? {t:'atacar', alvo:this.alvoPadrao(s)} : null; else if (h.acao.alvo && !s.ini.find(e => e.id === h.acao.alvo && e.hp > 0)) h.acao.alvo = this.alvoPadrao(s); if (h.acao && h.acao.t === 'hab' && h.cd > 0) h.acao = {t:'atacar', alvo:this.alvoPadrao(s)}; });
    this.desenhar(J);
  },
  alvoPadrao(s){ const b = s.ini.find(e => e.boss && e.hp > 0); return (b || s.ini.find(e => e.hp > 0) || {}).id; },
  padrao(J){ J.s.her.forEach(h => { if (h.hp > 0) h.acao = {t:'atacar', alvo:this.alvoPadrao(J.s)}; }); J.s.sel = null; this.desenhar(J); },
  previsto(J, e){
    const s = J.s, I = e.int; if (!I) return '';
    if (I.t === 'escudo') return `🛡 Escudo +${fmt(Math.round(e.max * .2))}`;
    if (I.t === 'curar'){ const b = s.ini.find(x => x.boss && x.hp > 0); return `✚ Cura ${b ? b.n : ''} +${fmt(Math.round(e.atk * 2.2))}`; }
    if (I.t === 'area') return `✸ Área: ~${fmt(mjDano(e.atk, s.her.reduce((a, h) => a + h.def, 0) / s.her.length, ENIGMA.mult.area, true))} em todos`;
    const h = s.her.find(x => x.id === I.alvo); if (!h) return '';
    return `${I.t === 'forte' ? '⬇ Golpe forte' : '⚔ Ataca'} ${h.n}: ~${fmt(mjDano(e.atk, h.def, ENIGMA.mult[I.t], true))}`;
  },
  tocarHeroi(J, id){ const s = J.s, h = s.her.find(x => x.id === id); if (!h || h.hp <= 0 || s.ocupado) return; s.sel = s.sel === id ? null : id; s.esperaAlvo = null; this.desenhar(J); },
  escolher(J, t){
    const s = J.s, h = s.her.find(x => x.id === s.sel); if (!h) return;
    if (t === 'hab' && h.cd > 0) return;
    const precisa = t === 'atacar' || (t === 'hab' && ENIGMA.HAB[h.cls].alvo);
    if (precisa){ s.esperaAlvo = t; this.desenhar(J); return; }
    h.acao = {t}; s.sel = null; som('clique'); this.desenhar(J);
  },
  tocarInimigo(J, id){
    const s = J.s, h = s.her.find(x => x.id === s.sel), e = s.ini.find(x => x.id === id);
    if (!h || !s.esperaAlvo || !e || e.hp <= 0) return;
    h.acao = {t:s.esperaAlvo, alvo:id}; s.sel = null; s.esperaAlvo = null; som('clique'); this.desenhar(J);
  },
  danoEm(J, e, d){ const s = J.s; let r = d; if (e.esc > 0){ const a = Math.min(e.esc, r); e.esc -= a; r -= a; } e.hp = Math.max(0, e.hp - r); J.stats.dealt += d; if (e.hp <= 0) J.derrotados++; return d; },
  executar(J){
    const s = J.s; if (!J.comecou || J.pausado || s.ocupado) return;
    const L = [], vivos = () => s.ini.filter(e => e.hp > 0);
    /* heróis */
    for (const h of s.her){
      if (h.hp <= 0 || !h.acao) continue;
      const A = h.acao, alvo = s.ini.find(e => e.id === A.alvo && e.hp > 0) || vivos()[0];
      if (A.t === 'defender'){ h.def2 = true; L.push(`${h.n} se defende`); continue; }
      if (A.t === 'atacar'){ if (!alvo) continue; const d = this.danoEm(J, alvo, mjDano(h.atk, alvo.def, h.cls === 'curandeiro' ? .6 : 1, true)); L.push(`${h.n} → ${alvo.n}: ${fmt(d)}`); continue; }
      h.cd = 3;   /* usada agora: indisponível no próximo turno */
      if (h.cls === 'tanque'){ h.prov = true; L.push(`${h.n} provoca os inimigos`); }
      else if (h.cls === 'guerreiro' && alvo){ alvo.esc = 0; const d = this.danoEm(J, alvo, mjDano(h.atk, alvo.def, 2, true)); L.push(`${h.n} esmaga ${alvo.n}: ${fmt(d)}`); }
      else if (h.cls === 'assassino' && alvo){ const d = this.danoEm(J, alvo, mjDano(h.atk, alvo.def, alvo.hp / alvo.max < .35 ? 3 : 1.6, true)); L.push(`${h.n} executa ${alvo.n}: ${fmt(d)}`); }
      else if (h.cls === 'arqueiro' && alvo){ const d = this.danoEm(J, alvo, mjDano(h.atk, alvo.def, 1.3, true)); const o = vivos().find(e => e !== alvo); if (o) this.danoEm(J, o, mjDano(h.atk, o.def, 1.3, true)); L.push(`${h.n} perfura: ${fmt(d)}${o ? ' + ' + o.n : ''}`); }
      else if (h.cls === 'mago'){ vivos().forEach(e => this.danoEm(J, e, mjDano(h.atk, e.def, .9, true))); L.push(`${h.n} invoca a tempestade`); }
      else if (h.cls === 'curandeiro'){ s.her.filter(x => x.hp > 0).forEach(x => x.hp = Math.min(x.max, x.hp + Math.round(x.max * .25 * h.cura))); L.push(`${h.n} abençoa o grupo`); }
    }
    som('corte');
    /* inimigos */
    const prov = s.her.find(h => h.prov && h.hp > 0);
    for (const e of s.ini){
      if (e.hp <= 0 || !e.int) continue;
      const I = e.int;
      if (I.t === 'escudo'){ e.esc += Math.round(e.max * .2); L.push(`${e.n} ergue um escudo`); continue; }
      if (I.t === 'curar'){ const b = s.ini.find(x => x.boss && x.hp > 0); if (b){ b.hp = Math.min(b.max, b.hp + Math.round(e.atk * 2.2)); L.push(`${e.n} cura ${b.n}`); } continue; }
      const alvos = I.t === 'area' ? s.her.filter(h => h.hp > 0) : [prov || s.her.find(h => h.id === I.alvo && h.hp > 0) || s.her.find(h => h.hp > 0)].filter(Boolean);
      alvos.forEach(h => { let d = mjDano(e.atk, h.def, ENIGMA.mult[I.t], true); if (h.def2) d = Math.round(d / 2); if (h.prov && I.t !== 'area') d = Math.round(d / 2); h.hp = Math.max(0, h.hp - d); J.stats.taken += d; });
      L.push(`${e.n}: ${I.t === 'area' ? 'golpe em área' : '→ ' + alvos.map(h => h.n).join(', ')}`);
    }
    som('impacto');
    s.her.forEach(h => { h.cd = Math.max(0, h.cd - 1); });
    s.turno++; s.log = L.slice(-6); s.sel = null; s.esperaAlvo = null;
    const chefe = s.ini.find(e => e.boss);
    if (!chefe || chefe.hp <= 0) return this.fim(J, true);
    if (!s.her.some(h => h.hp > 0) || s.turno >= ENIGMA.LIMITE) return this.fim(J, false);
    this.planejar(J);
  },
  passo(){},
  desenhar(J){
    const s = J.s, sel = s.her.find(h => h.id === s.sel);
    const acaoTxt = h => !h.acao ? '—' : h.acao.t === 'defender' ? '🛡 Defender' : h.acao.t === 'hab' ? '✦ ' + ENIGMA.HAB[h.cls].n + (h.acao.alvo ? ' → ' + (s.ini.find(e => e.id === h.acao.alvo) || {}).n : '') : '⚔ Atacar → ' + ((s.ini.find(e => e.id === h.acao.alvo) || {}).n || '');
    $('mjPalco').innerHTML = `<div class="en">
      <div class="en-col">${s.her.map(h => `<button class="en-card heroi ${h.hp <= 0 ? 'morto' : ''} ${s.sel === h.id ? 'sel' : ''}" onclick="MINIJOGOS.guardioes.tocarHeroi(MJ,'${h.id}')">
        <div class="en-ret">${mjCabeca(h.cid)}</div><div class="en-info"><b>${h.n}</b>${mjBarra(h.hp / h.max, 'vida')}<small>${fmt(h.hp)} · ${acaoTxt(h)}</small>${h.cd > 0 ? `<em>✦ volta em ${h.cd} turno${h.cd > 1 ? 's' : ''}</em>` : ''}</div></button>`).join('')}</div>
      <div class="en-meio">${sel ? `<div class="en-acoes"><b>${sel.n}</b>
          <button class="btn ${s.esperaAlvo === 'atacar' ? 'gold' : ''}" onclick="MINIJOGOS.guardioes.escolher(MJ,'atacar')">⚔ Atacar</button>
          <button class="btn ${s.esperaAlvo === 'hab' ? 'gold' : ''}" ${sel.cd > 0 ? 'disabled' : ''} onclick="MINIJOGOS.guardioes.escolher(MJ,'hab')" title="${ENIGMA.HAB[sel.cls].d}">✦ ${ENIGMA.HAB[sel.cls].n}</button>
          <button class="btn" onclick="MINIJOGOS.guardioes.escolher(MJ,'defender')">🛡 Defender</button>
          <small>${s.esperaAlvo ? 'Agora toque no inimigo-alvo →' : ENIGMA.HAB[sel.cls].d}</small></div>`
        : `<div class="en-log">${s.log.length ? s.log.map(l => `<div>${l}</div>`).join('') : '<div>Planeje o turno: toque num herói para mudar a ação.</div>'}</div>`}</div>
      <div class="en-col">${s.ini.map(e => `<button class="en-card ini ${e.boss ? 'chefe' : ''} ${e.hp <= 0 ? 'morto' : ''} ${s.esperaAlvo && e.hp > 0 ? 'alvo' : ''}" onclick="MINIJOGOS.guardioes.tocarInimigo(MJ,'${e.id}')">
        <div class="en-ret">${mjMonstro(e.key, true)}</div><div class="en-info"><b>${e.boss ? '☠ ' : ''}${e.n}</b>${mjBarra(e.hp / e.max, 'inimigo')}${e.esc > 0 ? `<small class="en-esc">🛡 escudo ${fmt(e.esc)}</small>` : ''}<small class="en-int">${e.hp > 0 ? this.previsto(J, e) : 'derrotado'}</small></div></button>`).join('')}</div></div>`;
    mjHud(`<span>Turno <b>${Math.min(s.turno + 1, ENIGMA.LIMITE)}/${ENIGMA.LIMITE}</b></span><span>Guardião ${mjBarra((s.ini.find(e => e.boss) || {hp:0, max:1}).hp / (s.ini.find(e => e.boss) || {max:1}).max, 'inimigo')}</span>`);
  },
  fim(J, win){ this.desenhar(J); J.s.ocupado = true; som(win ? 'vitoria' : 'derrota'); setTimeout(() => terminarMinijogo(this.resultado(J, win ? 'vitoria' : 'derrota')), 600); },
  tecla(J, e, desce){ if (desce && (e.code === 'Enter' || e.code === 'Space')){ this.executar(J); return; } return false; },
  resultado(J, motivo){ const s = J.s, tot = s.her.reduce((a, h) => a + h.max, 0); return {win:motivo === 'vitoria', hp:tot ? s.her.reduce((a, h) => a + h.hp, 0) / tot : 0, stats:J.stats, derrotados:J.derrotados}; },
};
