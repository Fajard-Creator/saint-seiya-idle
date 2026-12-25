/* ----- Desafio Infinito: SOBREVIVÊNCIA (arena em tempo real, um herói contra hordas) ----- */
const SOBREV = {
  W:160, H:100, DUR:40,
  alcance:{tanque:12, guerreiro:12, assassino:11, arqueiro:36, mago:32, curandeiro:26},
  mult:{tanque:.9, guerreiro:1.1, assassino:1.25, arqueiro:1, mago:.9, curandeiro:.75},
  MELHORIAS:[{id:'dano', n:'+20% de dano'}, {id:'ritmo', n:'+15% de velocidade de ataque'}, {id:'alcance', n:'+20% de alcance'}, {id:'cura', n:'Recupera 30% da vida'}, {id:'passo', n:'+12% de velocidade'}],
  /* ritmo de surgimento: cresce ao longo da etapa */
  taxa: (t, et) => Math.min(3.2, .9 + t / SOBREV.DUR * 1.4 + et * .03),
};
MINIJOGOS.infinito = {
  n:'Sobrevivência', musica:'acao',
  como:`<p>Um herói contra hordas sem fim. <b>Sobreviva ${SOBREV.DUR} segundos</b> para vencer a etapa.</p><ul>
    <li><b>Mover</b>: WASD/setas, ou <b>toque e segure</b> na arena (o herói segue o dedo).</li>
    <li>O herói <b>ataca sozinho</b> o inimigo mais próximo ao alcance — corpo a corpo de perto, arqueiros e magos de longe.</li>
    <li>A cada <b>8 abates</b>, escolha uma melhoria. Chefes aparecem nas etapas múltiplas de 10.</li>
    <li>Se o herói cair, ele fica <b>exausto</b> até o fim da rodada semanal (regra do modo).</li></ul>`,
  preparo(J){
    return `<small>Herói da etapa</small><div class="mj-escolha">${J.s.eq.map((h, i) => `<button class="mj-pp ${i === J.s.ci ? 'on' : ''}" onclick="MJ.s.ci=${i};document.getElementById('mjPrep').innerHTML=MINIJOGOS.infinito.preparo(MJ)">${mjCabeca(h.cid)}<small>${h.c.n}</small><em>${Math.round(h.hp / h.max * 100)}% vida</em></button>`).join('')}</div>`;
  },
  iniciar(J){
    const eq = mjEquipe(J.cfg), ci = eq.reduce((m, h, i) => (h.hp * h.st.atk > eq[m].hp * eq[m].st.atk ? i : m), 0);
    const mods = (J.cfg.inimigos || []).filter(e => !e.boss), chefe = (J.cfg.inimigos || []).find(e => e.boss);
    J.s = {eq, ci, modelos:mods.length ? mods : J.cfg.inimigos, chefe, chefeSaiu:false, ini:[], spawn:1, abates:0, proxMelhoria:8, et:Number((J.cfg.titulo.match(/\d+/) || [1])[0]),
      m:{dano:1, ritmo:1, alcance:1, passo:1}, tecla:{}, alvoToque:null, escolhendo:false};
  },
  comecar(J){
    const s = J.s, h = s.eq[s.ci];
    s.H = {cid:h.cid, cls:h.cls, n:h.c.n, x:SOBREV.W / 2, y:SOBREV.H / 2, hp:h.hp, max:h.max, atk:h.st.atk, def:h.st.def, spd:h.st.spd, crit:h.st.crit || .1, cura:h.st.cura || 1, cd:0, inv:0};
    $('mjPalco').innerHTML = `<div class="sv" id="svArena"><div class="sv-alcance" id="svAlc"></div><div class="sv-heroi" id="svH">${mjCabeca(h.cid)}${mjBarra(1, 'vida')}</div><div id="svIni"></div></div>`;
    const ar = $('svArena');
    const pos = e => { const r = ar.getBoundingClientRect(); return {x:(e.clientX - r.left) / r.width * SOBREV.W, y:(e.clientY - r.top) / r.height * SOBREV.H}; };
    ar.addEventListener('pointerdown', e => { s.alvoToque = pos(e); ar.setPointerCapture(e.pointerId); });
    ar.addEventListener('pointermove', e => { if (s.alvoToque) s.alvoToque = pos(e); });
    const solta = () => s.alvoToque = null; ar.addEventListener('pointerup', solta); ar.addEventListener('pointercancel', solta);
    $('mjBase').innerHTML = `<div class="ru-dica">Mova com WASD/setas ou segure o dedo na arena.</div>`;
  },
  surgir(J, modelo, chefe){
    const s = J.s, lado = Math.floor(Math.random() * 4), W = SOBREV.W, H = SOBREV.H;
    const [x, y] = lado === 0 ? [-4, mjRnd(0, H)] : lado === 1 ? [W + 4, mjRnd(0, H)] : lado === 2 ? [mjRnd(0, W), -4] : [mjRnd(0, W), H + 4];
    const f = chefe ? .9 : .32, e = {id:'v' + Math.random().toString(36).slice(2, 8), key:modelo.key, boss:!!chefe, x, y, hp:Math.round(modelo.hp * f), max:Math.round(modelo.hp * f),
      atk:Math.round(modelo.atk * (chefe ? 1 : .55)), def:modelo.def, vel:(chefe ? 7 : modelo.kind === 'flyer' ? 15 : 10.5) * mjRnd(.85, 1.15), cd:0};
    s.ini.push(e);
    const d = document.createElement('div'); d.className = 'sv-ini' + (chefe ? ' chefe' : ''); d.id = e.id; d.innerHTML = mjMonstro(e.key, true) + (chefe ? mjBarra(1, 'inimigo') : '');
    $('svIni').appendChild(d);
  },
  passo(J, dt){
    const s = J.s, H = s.H; if (!H || s.escolhendo) return;
    /* movimento */
    let mx = 0, my = 0; const k = s.tecla;
    if (k.KeyA || k.ArrowLeft) mx--; if (k.KeyD || k.ArrowRight) mx++; if (k.KeyW || k.ArrowUp) my--; if (k.KeyS || k.ArrowDown) my++;
    if (!mx && !my && s.alvoToque){ const dx = s.alvoToque.x - H.x, dy = s.alvoToque.y - H.y, d = Math.hypot(dx, dy); if (d > 1.5){ mx = dx / d; my = dy / d; } }
    const n = Math.hypot(mx, my) || 1, v = 30 * s.m.passo;
    H.x = Math.max(3, Math.min(SOBREV.W - 3, H.x + mx / n * v * dt)); H.y = Math.max(4, Math.min(SOBREV.H - 4, H.y + my / n * v * dt));
    /* surgimento */
    s.spawn -= dt * SOBREV.taxa(J.t, s.et);
    if (s.spawn <= 0 && s.ini.length < 42){ s.spawn = 1; this.surgir(J, s.modelos[Math.floor(Math.random() * s.modelos.length)]); }
    if (s.chefe && !s.chefeSaiu && J.t > 12){ s.chefeSaiu = true; this.surgir(J, s.chefe, true); som('pesado'); mjFlut(50, 20, `☠ ${s.chefe.name}`, 'mal'); }
    /* inimigos perseguem e ferem no contato */
    H.inv = Math.max(0, H.inv - dt);
    for (const e of s.ini){
      const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (d > 4.5){ e.x += dx / d * e.vel * dt; e.y += dy / d * e.vel * dt; }
      e.cd -= dt;
      if (d <= 5.5 && e.cd <= 0){ e.cd = .8; const dn = mjDano(e.atk, H.def); H.hp = Math.max(0, H.hp - dn); J.stats.taken += dn; this.flut(H.x, H.y - 6, fmt(dn), 'mal'); som('dano', {intervalo:120}); }
    }
    /* ataque automático */
    H.cd -= dt;
    const alc = SOBREV.alcance[H.cls] * s.m.alcance;
    if (H.cd <= 0){
      const perto = s.ini.map(e => [e, Math.hypot(e.x - H.x, e.y - H.y)]).filter(([, d]) => d <= alc).sort((a, b) => a[1] - b[1]);
      if (perto.length){
        H.cd = .85 * 100 / Math.max(40, H.spd) / s.m.ritmo;
        const alvo = perto[0][0], crit = Math.random() < H.crit, dn = mjDano(H.atk, alvo.def, SOBREV.mult[H.cls] * s.m.dano * (crit ? 1.6 : 1));
        this.ferir(J, alvo, dn, crit); this.rastro(J, alvo);
        if (H.cls === 'mago') s.ini.filter(e => e !== alvo && Math.hypot(e.x - alvo.x, e.y - alvo.y) < 11).forEach(e => this.ferir(J, e, Math.round(dn * .5)));
        if (H.cls === 'arqueiro' && perto[1]) this.ferir(J, perto[1][0], Math.round(dn * .6));
        if (H.cls === 'guerreiro' || H.cls === 'tanque') perto.slice(1, 3).forEach(([e]) => this.ferir(J, e, Math.round(dn * .35)));
        if (H.cls === 'curandeiro'){ const c = Math.round(H.max * .05 * H.cura); H.hp = Math.min(H.max, H.hp + c); }
        som(H.cls === 'mago' ? 'magia' : H.cls === 'arqueiro' ? 'esquiva' : 'corte', {intervalo:90});
      } else H.cd = .1;
    }
    s.ini = s.ini.filter(e => e.hp > 0);
    if (H.hp <= 0) return this.fim(J, false);
    if (J.t >= SOBREV.DUR) return this.fim(J, true);
    if (s.abates >= s.proxMelhoria) this.oferecer(J);
    this.desenhar(J);
  },
  ferir(J, e, d, crit){
    if (e.hp <= 0) return;
    e.hp = Math.max(0, e.hp - d); J.stats.dealt += d;
    if (crit || e.boss) this.flut(e.x, e.y - 5, fmt(d), crit ? 'crit' : 'dano');
    if (e.hp <= 0){ J.derrotados++; J.s.abates++; const el = document.getElementById(e.id); if (el){ el.classList.add('morto'); setTimeout(() => el.remove(), 350); } som('morte', {intervalo:110}); }
  },
  rastro(J, alvo){ const el = document.getElementById(alvo.id); if (el){ el.classList.remove('ferido'); void el.offsetWidth; el.classList.add('ferido'); } },
  flut(x, y, t, c){ mjFlut(x / SOBREV.W * 100, y / SOBREV.H * 100, t, c); },
  oferecer(J){
    const s = J.s; s.escolhendo = true; s.proxMelhoria += 8 + Math.floor(s.abates / 16) * 2;
    const op = SOBREV.MELHORIAS.slice().sort(() => Math.random() - .5).slice(0, 3);
    som('confirmar');
    $('mjComo').innerHTML = `<div class="mj-como-box orn"><small class="kicker">${s.abates} ${plural(s.abates, 'abate', 'abates')}</small><h3>Escolha uma melhoria</h3><div class="mj-melhorias">${op.map(o => `<button class="btn gold" onclick="MINIJOGOS.infinito.melhorar(MJ,'${o.id}')">${o.n}</button>`).join('')}</div></div>`;
    $('mjComo').classList.add('on');
  },
  melhorar(J, id){
    const s = J.s; if (!s.escolhendo) return;
    if (id === 'dano') s.m.dano *= 1.2; if (id === 'ritmo') s.m.ritmo *= 1.15; if (id === 'alcance') s.m.alcance *= 1.2; if (id === 'passo') s.m.passo *= 1.12;
    if (id === 'cura') s.H.hp = Math.min(s.H.max, s.H.hp + Math.round(s.H.max * .3));
    s.escolhendo = false; $('mjComo').classList.remove('on'); J.ult = 0;
  },
  desenhar(J){
    const s = J.s, H = s.H, he = $('svH'); if (!he) return;
    he.style.left = H.x / SOBREV.W * 100 + '%'; he.style.top = H.y / SOBREV.H * 100 + '%'; he.querySelector('.mj-barra i').style.width = H.hp / H.max * 100 + '%';
    const a = $('svAlc'), alc = SOBREV.alcance[H.cls] * s.m.alcance; a.style.left = he.style.left; a.style.top = he.style.top; a.style.width = alc * 2 / SOBREV.W * 100 + '%'; a.style.height = alc * 2 / SOBREV.H * 100 + '%';
    for (const e of s.ini){ const el = document.getElementById(e.id); if (!el) continue; el.style.left = e.x / SOBREV.W * 100 + '%'; el.style.top = e.y / SOBREV.H * 100 + '%'; if (e.boss) el.querySelector('.mj-barra i').style.width = e.hp / e.max * 100 + '%'; }
    mjHud(`<span>⏱ <b>${Math.max(0, Math.ceil(SOBREV.DUR - J.t))}</b>s</span><span>☠ <b>${s.abates}</b></span><span title="Vida">♥ ${mjBarra(H.hp / H.max, 'vida')}</span><span>Próxima melhoria: ${Math.max(0, s.proxMelhoria - s.abates)}</span>`);
  },
  fim(J, win){ if (J.s.acabou) return; J.s.acabou = true; this.desenhar(J); if (win) som('vitoria'); setTimeout(() => terminarMinijogo(this.resultado(J, win ? 'vitoria' : 'derrota')), 400); J.pausado = true; },
  tecla(J, e, desce){
    if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return false;
    J.s.tecla[e.code] = desce;
  },
  resultado(J, motivo){
    const s = J.s, H = s.H; if (!H) return {win:false};
    return {win:motivo === 'vitoria', hpFinal:{[H.cid]:H.hp / H.max}, mortos:H.hp <= 0 ? [H.cid] : [], hp:H.hp / H.max, stats:J.stats, derrotados:J.derrotados};
  },
};
