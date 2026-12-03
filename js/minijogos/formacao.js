/* ----- Torre do Abismo: FORMAÇÃO TÁTICA (grade 3×3 + batalha automática por trilhas) ----- */
const FORMACAO = {
  /* coluna do herói: 0 = trás, 1 = meio, 2 = frente (encostada no inimigo); do inimigo: 0 = frente */
  colDaClasse: cls => ({frente:2, meio:1, tras:0})[CLASS_ROW[cls]] ?? 1,
  multClasse:{tanque:.9, guerreiro:1, assassino:1.15, arqueiro:.95, mago:.85, curandeiro:.6},
  vivos: L => L.filter(u => u.hp > 0),
  /* alvo de um herói (regras por classe) */
  alvoHeroi(h, ini){
    const v = FORMACAO.vivos(ini); if (!v.length) return null;
    const naTrilha = v.filter(e => e.r === h.r), perto = (L) => L.slice().sort((a, b) => Math.abs(a.r - h.r) - Math.abs(b.r - h.r) || a.c - b.c)[0];
    if (h.cls === 'assassino'){ const L = naTrilha.length ? naTrilha : v; return L.slice().sort((a, b) => b.c - a.c || Math.abs(a.r - h.r) - Math.abs(b.r - h.r))[0]; }
    if (h.cls === 'arqueiro'){ const L = v.filter(e => Math.abs(e.r - h.r) <= 1); return (L.length ? L : v).slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; }
    return naTrilha.length ? naTrilha.sort((a, b) => a.c - b.c)[0] : perto(v);
  },
  /* alvo de um inimigo: corpo a corpo pega a frente da trilha; tanque na frente protege a trilha e as vizinhas */
  alvoInimigo(e, her){
    const v = FORMACAO.vivos(her); if (!v.length) return null;
    const tanque = v.filter(h => h.cls === 'tanque' && h.c === 2 && Math.abs(h.r - e.r) <= 1).sort((a, b) => Math.abs(a.r - e.r) - Math.abs(b.r - e.r))[0];
    if (tanque) return tanque;
    if (['orb', 'arrow'].includes(e.kind)){ const L = v.filter(h => Math.abs(h.r - e.r) <= 1); const P = L.length ? L : v; return P[Math.floor(Math.random() * P.length)]; }
    const naTrilha = v.filter(h => h.r === e.r);
    return (naTrilha.length ? naTrilha : v).slice().sort((a, b) => Math.abs(a.r - e.r) - Math.abs(b.r - e.r) || b.c - a.c)[0];
  },
};
MINIJOGOS.torre = {
  n:'Formação tática', musica:'combate',
  como:`<p>Monte a formação numa grade 3×3 e veja a batalha <b>automática por trilhas</b>: cada unidade ataca primeiro quem está na <b>mesma linha</b>.</p><ul>
    <li><b>Toque</b> num herói e depois numa casa para mover/trocar. A coluna da direita é a <b>frente</b>.</li>
    <li>🛡 Tanque na frente protege a própria linha e as vizinhas. ⚔ Guerreiro atinge também as linhas ao lado. 🗡 Assassino salta para o fundo. 🏹 Arqueiro caça o mais ferido. ✦ Mago atinge a coluna inteira. ✚ Curandeiro cura a própria linha e as vizinhas.</li>
    <li>Estude a formação inimiga (à direita) antes de lutar: chefes na frente batem forte.</li></ul>`,
  iniciar(J){
    const eq = mjEquipe(J.cfg).slice(0, 6), her = [], ocup = {};
    const porCol = [[], [], []]; eq.forEach(h => porCol[FORMACAO.colDaClasse(h.cls)].push(h));
    /* distribui pelas linhas; coluna cheia transborda para a vizinha */
    const livres = (c) => [1, 0, 2].filter(r => !ocup[r + ':' + c]);
    [2, 1, 0].forEach(c => porCol[c].forEach(h => { let cc = c; while (!livres(cc).length) cc = cc > 0 ? cc - 1 : 2; const r = livres(cc)[0]; ocup[r + ':' + cc] = 1; her.push(this.unidade('h', h, r, cc)); }));
    /* inimigos: chefe e corpo a corpo na frente, atiradores no meio/fundo */
    const dist = e => ['orb', 'arrow'].includes(e.kind) && !e.boss;
    const ini = J.cfg.inimigos.slice().sort((a, b) => (b.boss - a.boss) || (dist(a) - dist(b)));
    const frente = [[1, 0], [0, 0], [2, 0]], meio = [[1, 1], [0, 1], [2, 1]], fundo = [[1, 2], [0, 2], [2, 2]], usadas = {};
    const inis = ini.map(e => { const [r, c] = (dist(e) ? [...meio, ...fundo, ...frente] : [...frente, ...meio, ...fundo]).find(([r2, c2]) => !usadas[r2 + ':' + c2]); usadas[r + ':' + c] = 1; return this.unidade('e', e, r, c); });
    J.s = {her, ini:inis, fase:'montagem', sel:null, limite:90};
    this.desenhar(J);
    $('mjBase').innerHTML = `<button class="btn mj-bt" onclick="MINIJOGOS.torre.auto(MJ)">↺ Formação automática</button><button class="btn mj-bt" id="tfVel" onclick="MJ.vel=MJ.vel===1?2:1;this.textContent='Velocidade '+MJ.vel+'×'">Velocidade 1×</button><button class="btn gold mj-bt grande" id="tfLutar" onclick="MINIJOGOS.torre.lutar(MJ)">⚔ Lutar</button>`;
  },
  unidade(lado, x, r, c){
    if (lado === 'h') return {lado, id:'h-' + x.cid, cid:x.cid, cls:x.cls, n:x.c.n, r, c, hp:x.hp, max:x.max, atk:x.st.atk, def:x.st.def, spd:x.st.spd, crit:x.st.crit || .1, cura:x.st.cura || 1, cd:mjRnd(.2, .9)};
    return {lado, id:'e-' + Math.random().toString(36).slice(2, 7), key:x.key, kind:x.kind, boss:x.boss, n:x.name, r, c, hp:x.hp, max:x.hp, atk:x.atk, def:x.def, spd:x.spd, crit:x.crit || .08, cd:mjRnd(.4, 1.2)};
  },
  auto(J){ if (J.s.fase !== 'montagem') return; this.iniciar(J); som('clique'); },
  tocarCasa(lado, r, c){
    const J = MJ; if (!J || J.s.fase !== 'montagem' || lado !== 'h') return;
    const s = J.s, u = s.her.find(h => h.r === r && h.c === c);
    if (s.sel){ const a = s.her.find(h => h.id === s.sel); if (u && u !== a){ u.r = a.r; u.c = a.c; } a.r = r; a.c = c; s.sel = null; som('clique'); }
    else if (u) s.sel = u.id;
    this.desenhar(J);
  },
  lutar(J){ if (!J.comecou || J.s.fase !== 'montagem') return; J.s.fase = 'luta'; J.s.t0 = J.t; $('tfLutar').disabled = true; som('especial'); this.desenhar(J); },
  comecar(J){},
  passo(J, dt){
    const s = J.s; if (s.fase !== 'luta') return;
    const todos = [...s.her, ...s.ini].filter(u => u.hp > 0);
    for (const u of todos){
      if (u.hp <= 0) continue;
      u.cd -= dt; if (u.cd > 0) continue;
      u.cd = (u.lado === 'h' ? 1.5 : 1.6) * 100 / Math.max(40, u.spd);
      if (u.lado === 'h') this.agirHeroi(J, u); else this.agirInimigo(J, u);
      if (!FORMACAO.vivos(s.ini).length || !FORMACAO.vivos(s.her).length) break;
    }
    if (!FORMACAO.vivos(s.ini).length) return this.fim(J, true);
    if (!FORMACAO.vivos(s.her).length || J.t - s.t0 > s.limite) return this.fim(J, false);
    this.atualizarBarras(J);
  },
  agirHeroi(J, h){
    const s = J.s;
    if (h.cls === 'curandeiro'){
      const fer = FORMACAO.vivos(s.her).filter(x => Math.abs(x.r - h.r) <= 1 && x.hp < x.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (fer && fer.hp / fer.max < .9){ const c = Math.round(h.atk * 1.5 * h.cura); fer.hp = Math.min(fer.max, fer.hp + c); this.efeito(fer, '+' + fmt(c), 'cura'); this.pulso(h); return; }
    }
    const alvo = FORMACAO.alvoHeroi(h, s.ini); if (!alvo) return;
    const crit = Math.random() < h.crit, d = mjDano(h.atk, alvo.def, FORMACAO.multClasse[h.cls] * (crit ? 1.6 : 1));
    this.ferir(J, alvo, d, crit); this.pulso(h);
    if (h.cls === 'mago') FORMACAO.vivos(s.ini).filter(e => e !== alvo && e.c === alvo.c).forEach(e => this.ferir(J, e, Math.round(d * .4)));
    if (h.cls === 'guerreiro') FORMACAO.vivos(s.ini).filter(e => e !== alvo && e.c === alvo.c && Math.abs(e.r - alvo.r) === 1).forEach(e => this.ferir(J, e, Math.round(d * .25)));
    som(h.cls === 'mago' ? 'magia' : h.cls === 'arqueiro' ? 'esquiva' : 'corte', {intervalo:70});
  },
  agirInimigo(J, e){
    const s = J.s, alvo = FORMACAO.alvoInimigo(e, s.her); if (!alvo) return;
    const d = mjDano(e.atk, alvo.def * (alvo.cls === 'tanque' ? 1.3 : 1), 1);
    this.ferir(J, alvo, d); this.pulso(e);
    if (e.boss) FORMACAO.vivos(s.her).filter(h => h !== alvo && h.r === alvo.r).forEach(h => this.ferir(J, h, Math.round(d * .3)));
    som(e.boss ? 'pesado' : 'impacto', {intervalo:90});
  },
  ferir(J, u, d, crit){
    u.hp = Math.max(0, u.hp - d);
    if (u.lado === 'e'){ J.stats.dealt += d; if (u.hp <= 0){ J.derrotados++; som('morte', {intervalo:120}); } } else J.stats.taken += d;
    this.efeito(u, fmt(d), u.lado === 'e' ? (crit ? 'crit' : 'dano') : 'mal');
  },
  /* número sobre a unidade (posição real na tela → % do palco) */
  efeito(u, txt, cls){
    const el = document.getElementById('tf-' + u.id), p = $('mjPalco'); if (!el || !p) return;
    const a = el.getBoundingClientRect(), b = p.getBoundingClientRect();
    mjFlut((a.left + a.width / 2 - b.left) / b.width * 100, (a.top - b.top) / b.height * 100, txt, cls);
    el.classList.remove('ferido'); void el.offsetWidth; el.classList.add('ferido');
  },
  pulso(u){ const el = document.getElementById('tf-' + u.id); if (!el) return; el.classList.remove('age'); void el.offsetWidth; el.classList.add('age'); },
  atualizarBarras(J){
    [...J.s.her, ...J.s.ini].forEach(u => { const el = document.getElementById('tf-' + u.id); if (!el) return; el.querySelector('.mj-barra i').style.width = (u.hp / u.max * 100) + '%'; el.classList.toggle('morto', u.hp <= 0); });
    const s = J.s; mjHud(`<span>Heróis <b>${FORMACAO.vivos(s.her).length}</b></span><span>Inimigos <b>${FORMACAO.vivos(s.ini).length}</b></span>${s.fase === 'luta' ? `<span>⏱ ${Math.max(0, Math.ceil(s.limite - (J.t - s.t0)))}s</span>` : ''}`);
  },
  desenhar(J){
    const s = J.s, ic = {tanque:'🛡', guerreiro:'⚔', assassino:'🗡', arqueiro:'🏹', mago:'✦', curandeiro:'✚'};
    const grade = (lado) => { let h = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++){
      const u = (lado === 'h' ? s.her : s.ini).find(x => x.r === r && x.c === c);
      h += `<div class="tf-casa ${lado} ${(lado === 'h' && c === 2) || (lado === 'e' && c === 0) ? 'frente' : ''}" onclick="MINIJOGOS.torre.tocarCasa('${lado}',${r},${c})">${u ? `<div class="tf-u ${u.boss ? 'chefe' : ''} ${s.sel === u.id ? 'sel' : ''} ${u.hp <= 0 ? 'morto' : ''}" id="tf-${u.id}" title="${u.n}">
        <div class="tf-arte">${lado === 'h' ? mjCabeca(u.cid) : mjMonstro(u.key, true)}</div>${lado === 'h' ? `<i class="tf-cls">${ic[u.cls]}</i>` : ''}${mjBarra(u.hp / u.max, lado === 'h' ? 'vida' : 'inimigo')}</div>` : ''}</div>`; } return h; };
    $('mjPalco').innerHTML = `<div class="tf"><div class="tf-lado"><small>Sua formação · frente →</small><div class="tf-grade h">${grade('h')}</div></div>
      <div class="tf-vs">VS</div><div class="tf-lado"><small>← frente · Inimigos</small><div class="tf-grade e">${grade('e')}</div></div></div>`;
    this.atualizarBarras(J);
  },
  fim(J, win){ J.s.fase = 'fim'; this.atualizarBarras(J); setTimeout(() => terminarMinijogo(this.resultado(J, win ? 'vitoria' : 'derrota')), 450); },
  tecla(J, e, desce){ if (desce && e.code === 'Space' && J.s.fase === 'montagem'){ this.lutar(J); return; } return false; },
  resultado(J, motivo){
    const s = J.s, hpFinal = {}, mortos = [];
    s.her.forEach(h => { hpFinal[h.cid] = h.hp / h.max; if (h.hp <= 0) mortos.push(h.cid); });
    const tot = s.her.reduce((a, h) => a + h.max, 0);
    return {win:motivo === 'vitoria', hpFinal, mortos, hp:tot ? s.her.reduce((a, h) => a + h.hp, 0) / tot : 0, stats:J.stats, derrotados:J.derrotados};
  },
};
