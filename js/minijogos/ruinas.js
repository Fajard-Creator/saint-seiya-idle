/* ----- Ruínas Ancestrais: EXPLORAÇÃO NA NÉVOA (grade 6×6, tochas, armadilhas) ----- */
const RUINA_MJ = {
  N:6,
  vizinhos: (x, y, N = 6) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N),
  /* gera a sala: entulho sem bloquear o caminho até o covil, monstros, armadilhas e achados */
  gerar(inimigos, seed){
    const rnd = seeded(seed), N = RUINA_MJ.N, k = (x, y) => x + ',' + y, cel = {};
    const ini = [0, N - 1], covil = [N - 1, 0], livre = (x, y) => !cel[k(x, y)] && k(x, y) !== k(...ini) && Math.abs(x - ini[0]) + Math.abs(y - ini[1]) > 1;
    const sorteia = () => { for (let i = 0; i < 200; i++){ const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N); if (livre(x, y) && k(x, y) !== k(...covil)) return [x, y]; } return null; };
    const alcanca = () => { const vis = {[k(...ini)]:1}, f = [ini]; while (f.length){ const [x, y] = f.shift(); for (const [a, b] of RUINA_MJ.vizinhos(x, y)) if (!vis[k(a, b)] && (!cel[k(a, b)] || cel[k(a, b)].t !== 'entulho')){ vis[k(a, b)] = 1; f.push([a, b]); } } return vis; };
    for (let i = 0; i < 6; i++){ const p = sorteia(); if (!p) break; cel[k(...p)] = {t:'entulho'}; const v = alcanca(); if (!v[k(...covil)] || Object.keys(v).length < N * N - 1 - Object.values(cel).filter(c => c.t === 'entulho').length) delete cel[k(...p)]; }
    const chefe = inimigos.find(e => e.boss) || inimigos.slice().sort((a, b) => b.hp - a.hp)[0];
    cel[k(...covil)] = {t:'monstro', e:chefe, covil:true};
    inimigos.filter(e => e !== chefe).forEach(e => { const p = sorteia(); if (p) cel[k(...p)] = {t:'monstro', e}; });
    [['armadilha', 3], ['reliquia', 2], ['fonte', 1], ['tocha', 1]].forEach(([t, n]) => { for (let i = 0; i < n; i++){ const p = sorteia(); if (p) cel[k(...p)] = {t}; } });
    return {cel, ini, covil};
  },
  /* luta instantânea: o grupo bate primeiro; devolve dano sofrido e rodadas */
  luta(grupo, e, bonus){
    const D = grupo.reduce((a, h) => a + mjDano(h.atk, e.def, bonus, true), 0), defM = grupo.reduce((a, h) => a + h.def, 0) / Math.max(1, grupo.length);
    const rod = Math.max(1, Math.ceil(e.hp / Math.max(1, D))), golpe = mjDano(e.atk, defM, (e.boss ? 1.5 : 1) * 1.25, true);
    return {rodadas:rod, sofre:Math.round(golpe * Math.max(.5, rod - .5)), causa:e.hp};
  },
};
MINIJOGOS.ruinas = {
  n:'Exploração na névoa', musica:'misterio',
  como:`<p>Explore a sala da ruína com a tocha acesa. Você só enxerga as casas ao redor do grupo.</p><ul>
    <li><b>Toque numa casa vizinha</b> (ou setas/WASD) para andar. Cada passo gasta 1 tocha; sem tocha, a escuridão fere o grupo.</li>
    <li>☠ Entrar num monstro inicia uma luta rápida: o grupo inteiro ataca e sofre o contra-ataque.</li>
    <li>✦ Relíquia: +10% de dano · ❂ Fonte: cura · ♨ Tocha extra · ✖ Armadilhas escondidas ferem o grupo · ▦ Entulho bloqueia.</li>
    <li>Objetivo: derrotar todos os monstros da sala (ou o <b>guardião</b> no covil, na sala do chefe).</li></ul>`,
  iniciar(J){
    const eq = mjEquipe(J.cfg), r = Number(J.p.r) || 0, no = Number(J.p.no) || 0, chefe = J.cfg.inimigos.some(e => e.boss);
    const m = RUINA_MJ.gerar(J.cfg.inimigos, (Date.now() & 0xffff) + r * 31 + no * 7);
    const max = eq.reduce((a, h) => a + h.max, 0), hp = eq.reduce((a, h) => a + h.hp, 0);
    J.s = {eq, ...m, pos:m.ini.slice(), visto:{}, tochas:20, hp, max, bonus:1, chefe, restantes:Object.values(m.cel).filter(c => c.t === 'monstro').length, ocupado:0};
    this.revelar(J);
    $('mjBase').innerHTML = `<div class="ru-dica" id="ruDica">Toque numa casa vizinha para andar.</div>`;
    this.desenhar(J);
  },
  k: (x, y) => x + ',' + y,
  revelar(J){ const s = J.s, [x, y] = s.pos; s.visto[this.k(x, y)] = 1; RUINA_MJ.vizinhos(x, y).forEach(([a, b]) => s.visto[this.k(a, b)] = 1); },
  mover(J, x, y){
    const s = J.s; if (!J.comecou || J.pausado || J.fim || s.ocupado > 0) return;
    if (Math.abs(x - s.pos[0]) + Math.abs(y - s.pos[1]) !== 1 || x < 0 || y < 0 || x >= RUINA_MJ.N || y >= RUINA_MJ.N) return;
    const c = s.cel[this.k(x, y)];
    if (c && c.t === 'entulho'){ toast('Entulho bloqueia a passagem'); return; }
    s.pos = [x, y]; som('passo');
    if (s.tochas > 0) s.tochas--; else this.perde(J, Math.round(s.max * .04), 'Escuridão');
    if (c) this.evento(J, c, x, y);
    this.revelar(J); this.desenhar(J); this.checar(J);
  },
  evento(J, c, x, y){
    const s = J.s, k = this.k(x, y), px = (x + .5) / RUINA_MJ.N * 100, py = (y + .5) / RUINA_MJ.N * 100;
    if (c.t === 'monstro'){
      const r = RUINA_MJ.luta(s.eq.filter(h => h.hp > 0), c.e, s.bonus);
      J.stats.dealt += r.causa; J.derrotados++; s.restantes--; delete s.cel[k];
      som(c.e.boss ? 'pesado' : 'corte'); mjFlut(px, py - 6, `${c.e.boss ? '☠ ' : ''}${c.e.name} derrotado`, 'ok');
      this.perde(J, r.sofre, null, px, py);
      if (c.covil && s.chefe) s.chefeMorto = true;
      s.ocupado = .35;
    } else if (c.t === 'armadilha'){ s.cel[k] = {t:'armadilhaV'}; som('dano'); this.perde(J, Math.round(s.max * .08), 'Armadilha!', px, py); }
    else if (c.t === 'reliquia'){ delete s.cel[k]; s.bonus += .1; som('diamante'); mjFlut(px, py, '+10% dano', 'ok'); }
    else if (c.t === 'fonte'){ delete s.cel[k]; const cura = Math.round(s.max * .25); s.hp = Math.min(s.max, s.hp + cura); som('cura'); mjFlut(px, py, '+' + fmt(cura), 'cura'); }
    else if (c.t === 'tocha'){ delete s.cel[k]; s.tochas += 6; som('magia'); mjFlut(px, py, '+6 tochas', 'ok'); }
  },
  perde(J, d, txt, px, py){
    const s = J.s; s.hp = Math.max(0, s.hp - d); J.stats.taken += d;
    const f = s.hp / s.max; s.eq.forEach(h => h.hp = Math.round(h.max * f));   /* a vida é do grupo (proporcional) */
    mjFlut(px != null ? px : (s.pos[0] + .5) / RUINA_MJ.N * 100, (py != null ? py : (s.pos[1] + .5) / RUINA_MJ.N * 100) + 6, (txt ? txt + ' ' : '') + '-' + fmt(d), 'mal');
  },
  checar(J){
    const s = J.s;
    if (s.hp <= 0) return setTimeout(() => terminarMinijogo(this.resultado(J, 'derrota')), 400);
    if ((s.chefe && s.chefeMorto) || (!s.chefe && s.restantes <= 0)){ som('vitoria'); setTimeout(() => terminarMinijogo(this.resultado(J, 'vitoria')), 600); s.ocupado = 99; }
  },
  passo(J, dt){ if (J.s.ocupado > 0 && J.s.ocupado < 90) J.s.ocupado = Math.max(0, J.s.ocupado - dt); },
  desenhar(J){
    const s = J.s, N = RUINA_MJ.N, ic = {entulho:'▦', reliquia:'✦', fonte:'❂', tocha:'♨', armadilhaV:'✖'};
    let h = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const k = this.k(x, y), vis = s.visto[k], c = s.cel[k], aqui = s.pos[0] === x && s.pos[1] === y, viz = Math.abs(x - s.pos[0]) + Math.abs(y - s.pos[1]) === 1;
      const covil = c && c.covil;
      let dentro = '';
      if (aqui) dentro = `<div class="ru-grupo">${mjCabeca(s.eq[0].cid)}</div>`;
      else if ((vis || covil) && c){ if (c.t === 'monstro') dentro = `<div class="ru-mon ${c.e.boss || covil ? 'chefe' : ''}">${mjMonstro(c.e.key, true)}</div>`; else if (ic[c.t] && (c.t !== 'armadilha')) dentro = `<b class="ru-ic ${c.t}">${ic[c.t]}</b>`; }
      h += `<button class="ru-c ${vis ? 'visto' : ''} ${viz ? 'viz' : ''} ${covil ? 'covil' : ''} ${c && c.t === 'entulho' && vis ? 'entulho' : ''}" onclick="MINIJOGOS.ruinas.mover(MJ,${x},${y})">${dentro}</button>`;
    }
    $('mjPalco').innerHTML = `<div class="ru"><div class="ru-grade" style="--n:${N}">${h}</div></div>`;
    const alvo = s.chefe ? 'derrote o guardião no covil' : `${s.restantes} monstro(s) restantes`;
    mjHud(`<span title="Vida do grupo">♥ ${mjBarra(s.hp / s.max, 'vida')}</span><span>♨ <b>${s.tochas}</b> ${plural(s.tochas, 'tocha', 'tochas')}</span><span>✦ +${Math.round((s.bonus - 1) * 100)}%</span><span>${alvo}</span>`);
  },
  tecla(J, e, desce){
    if (!desce) return false; const s = J.s, [x, y] = s.pos;
    const m = {ArrowUp:[0, -1], KeyW:[0, -1], ArrowDown:[0, 1], KeyS:[0, 1], ArrowLeft:[-1, 0], KeyA:[-1, 0], ArrowRight:[1, 0], KeyD:[1, 0]}[e.code];
    if (!m) return false; this.mover(J, x + m[0], y + m[1]);
  },
  resultado(J, motivo){ const s = J.s; return {win:motivo === 'vitoria', hp:s.hp / s.max, stats:J.stats, derrotados:J.derrotados}; },
};
