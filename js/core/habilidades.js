/* =========================================================
   HABILIDADES (v0.11.1) — cada herói vai liberando habilidades ao longo do tempo.
   Ordem: Ataque básico e Especial (desde o início) → Passiva da classe (Nv 20)
   → Habilidade ativa com recarga (Nv 30) → Passiva do elemento (3★) → Despertar (Nv 50).
   No combate por turnos a ativa é usada sozinha no AUTO; no manual o jogador toca o ícone
   dela na carta do herói para usá-la no próximo turno dele.
   Tudo PROVISÓRIO (níveis, efeitos e números), para teste e balanceamento.
   ========================================================= */
const HAB_REQ = {passiva:{lvl:20}, ativa:{lvl:30}, elemento:{stars:3}, despertar:{lvl:50}};
const HAB_CLASSE = {
  tanque:    {basico:['Golpe de Escudo', 'Ataca o inimigo da linha da frente.'],
              passiva:['Pele de Bronze', 'Recebe 12% menos dano.', {reduz:.12}],
              ativa:['Provocação de Bronze', 'Atrai os ataques inimigos por 2 turnos e ganha um escudo de 15% da vida máxima.', {cd:4}]},
  guerreiro: {basico:['Corte Firme', 'Ataca o inimigo da linha da frente.'],
              passiva:['Sede de Batalha', '+10% de ataque.', {atk:.10}],
              ativa:['Golpe Fendente', 'Golpe de 1,8× no inimigo da frente, com chance alta de efeito do elemento.', {cd:3}]},
  assassino: {basico:['Punhalada', 'Salta na retaguarda e ataca o inimigo mais ferido de lá.'],
              passiva:['Instinto Letal', '+12% de chance de crítico.', {crit:.12}],
              ativa:['Marca da Morte', 'Crítico garantido de 1,6× no inimigo com menos vida.', {cd:3}]},
  arqueiro:  {basico:['Disparo Certeiro', 'Atira no inimigo mais ferido.'],
              passiva:['Olho de Águia', '+8% de crítico e +5% de velocidade.', {crit:.08, spd:.05}],
              ativa:['Flecha Perfurante', 'Dispara em dois inimigos feridos (1,3× cada).', {cd:3}]},
  mago:      {basico:['Esfera Elemental', 'Projétil do elemento num inimigo.'],
              passiva:['Mente Arcana', '+15% de energia ganha.', {energia:.15}],
              ativa:['Explosão Elemental', 'Atinge todos os inimigos (0,7×) com chance de efeito do elemento.', {cd:4}]},
  curandeiro:{basico:['Toque Restaurador', 'Cura o aliado mais ferido; se ninguém precisa, ataca.'],
              passiva:['Graça Serena', '+15% de cura.', {cura:.15}],
              ativa:['Prece de Cura', 'Cura todos os aliados (0,9× do ataque).', {cd:4}]},
};
const HAB_ELEMENTO = {
  fogo:['Chama Interior', '+25% de chance de causar queimadura.', {status:.25}],
  agua:['Maré Viva', 'Recupera 2% da vida a cada turno.', {regen:.02}],
  gelo:['Toque Gélido', '+20% de chance de congelar.', {status:.2}],
  natureza:['Seiva Antiga', '+8% de vida.', {hp:.08}],
  terra:['Rocha Firme', '+10% de defesa.', {def:.10}],
  metal:['Lâmina Temperada', '+8% de ataque.', {atk:.08}],
  luz:['Aura Radiante', 'Começa a luta com +30 de energia.', {energiaIni:30}],
  sombra:['Véu Sombrio', '+6% de ataque e +6% de crítico.', {atk:.06, crit:.06}],
};
/* descrição do Especial por classe (só exibição; espelha specialCore em js/batalha/logica.js) */
const HAB_ESPECIAL = {
  tanque:'Escudo em todos os aliados e provoca os inimigos por 3 turnos.',
  guerreiro:'Golpe de 3,1× no inimigo da linha da frente.',
  assassino:'Golpe de 2,2× nos dois inimigos mais feridos.',
  arqueiro:'Dispara em todos os inimigos (1,05× cada).',
  mago:'Atinge todos os inimigos (1,3× cada).',
  curandeiro:'Cura todos os aliados (1,9× do ataque) e remove os efeitos negativos deles.',
};
const HAB_DESPERTAR = ['Despertar', 'Especial 25% mais forte e +20 de energia no início da luta.', {hab:.25, energiaIni:20}];

/* lista de habilidades do herói, com o que já está liberado (livre) e o que falta (req) */
function habilidadesDe(cid){
  const c = C(cid); if (!c) return [];
  const o = S.owned[cid], K = HAB_CLASSE[c.cls] || HAB_CLASSE.guerreiro, E = HAB_ELEMENTO[c.el] || HAB_ELEMENTO.luz;
  const lvl = o ? o.lvl || 1 : 0, st = o ? o.stars || 1 : 0;
  const ok = r => !!o && (!r.lvl || lvl >= r.lvl) && (!r.stars || st >= r.stars);
  const txt = r => r.lvl ? `Nv ${r.lvl}` : `${r.stars}★`;
  const H = (id, tipo, d, r) => ({id, tipo, n:d[0], d:d[1], ef:d[2] || null, req:r ? txt(r) : '', livre:r ? ok(r) : true});
  return [
    H('basico', 'Ataque', K.basico),
    H('especial', 'Especial', [typeof heroSkill === 'function' ? heroSkill(cid) : 'Especial', (c.art === 'hades' ? 'Atinge todos os inimigos (1,75× cada).' : HAB_ESPECIAL[c.cls] || 'Golpe especial da classe.') + ' Usado com a energia cheia (100); fica mais forte com as estrelas.']),
    H('passiva', 'Passiva', K.passiva, HAB_REQ.passiva),
    H('ativa', 'Ativa', K.ativa, HAB_REQ.ativa),
    H('elemento', 'Passiva', E, HAB_REQ.elemento),
    H('despertar', 'Passiva', HAB_DESPERTAR, HAB_REQ.despertar),
  ];
}
/* aplica as passivas liberadas numa unidade de combate (antes da vida inicial ser ajustada) */
function aplicarHabilidades(u, cid){
  const H = habilidadesDe(cid); u.habs = H;
  H.forEach(h => {
    if (!h.livre || !h.ef || h.id === 'ativa') return;
    const e = h.ef;
    if (e.atk) u.atk = Math.round(u.atk * (1 + e.atk));
    if (e.def) u.def = Math.round(u.def * (1 + e.def));
    if (e.hp){ u.maxHp = Math.round(u.maxHp * (1 + e.hp)); u.hp = u.maxHp; }
    if (e.spd){ u.spd = Math.round(u.spd * (1 + e.spd)); u.av = 1000 / u.spd; }
    if (e.crit) u.crit += e.crit;
    if (e.reduz) u.reduz = (u.reduz || 0) + e.reduz;
    if (e.energia) u.ganhoE = (u.ganhoE || 1) + e.energia;
    if (e.cura) u.curaMult = (u.curaMult || 1) + e.cura;
    if (e.regen) u.regen = (u.regen || 0) + e.regen;
    if (e.status) u.statusMult = (u.statusMult || 1) + e.status;
    if (e.energiaIni) u.energy = Math.min(100, (u.energy || 0) + e.energiaIni);
    if (e.hab) u.hab = (u.hab || 1) * (1 + e.hab);
  });
  const a = H.find(h => h.id === 'ativa');
  if (a && a.livre){ u.ativa = a; u.cdAtiva = 1; }   /* pronta a partir do 2º turno do herói */
  return u;
}
/* aba "Habilidades" da tela do herói: o que já está liberado e o que falta (linha do tempo) */
function htmlAbaHabilidades(cid){
  const c = C(cid), H = habilidadesDe(cid), o = S.owned[cid] || {};
  const livres = H.filter(h => h.livre).length;
  return `<div class="det-panel hab-painel"><div class="hab-topo"><h3 class="serif">Habilidades</h3><small>${livres}/${H.length} liberadas · Nv ${o.lvl || 1} · ${o.stars || 1}★</small></div>
    <ol class="hab-lista">${H.map(h => `<li class="hab ${h.livre ? 'on' : 'off'} hab-${h.id}" style="--ec:${ELEM[c.el].c}">
      <div class="hab-ic">${habIcone(h, cid, 26)}</div>
      <div class="hab-txt"><small>${h.tipo}${h.id === 'ativa' && h.ef ? ` · recarga ${h.ef.cd} turnos` : ''}</small><b>${h.n}</b><p>${h.d}</p></div>
      <div class="hab-req">${h.livre ? '<span class="ok">Liberada</span>' : `<span>Libera em<br><b>${h.req}</b></span>`}</div></li>`).join('')}</ol>
    <div class="note">Novas habilidades liberam ao subir de nível e de estrelas: passiva da classe (Nv ${HAB_REQ.passiva.lvl}), ativa com recarga (Nv ${HAB_REQ.ativa.lvl}), passiva do elemento (${HAB_REQ.elemento.stars}★) e Despertar (Nv ${HAB_REQ.despertar.lvl}). No combate, a ativa é usada sozinha no AUTO; no manual, toque no ícone dela na carta do herói.</div></div>`;
}
/* ícones das habilidades: traço dourado sobre medalhão escuro (sem emoji) */
const HAB_GLIFO = {
  tanque:'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  guerreiro:'M5 19L17 7M14 4h6v6M7 15l2 2M4 20l2-2',
  assassino:'M6 18L18 6M15 5l4 4M8 14l2 2M4 20l3-1-2-2z',
  arqueiro:'M5 19C5 10 10 5 19 5M5 19L19 5M15 5h4v4M7 13l-3 1M11 9l-1-3',
  mago:'M12 3v18M8 7l4-4 4 4M7 14c2 2 8 2 10 0M9 19h6',
  curandeiro:'M12 5v14M5 12h14M8 5h8M8 19h8',
  despertar:'M12 2l2.4 6.6L21 9l-5.2 4.3L17.5 20 12 16.3 6.5 20l1.7-6.7L3 9l6.6-.4z',
  ativa:'M13 2L4 14h7l-1 8 9-12h-7z',
};
/* v0.16.1 (PDF §03/§07): ícones PINTADOS. Ataque básico, ativa e passiva têm arte por classe; a passiva do
   elemento, pelo elemento; o Especial mostra o rosto do herói num halo do elemento (é o golpe dele).
   Formas diferentes por tipo: ataque/ativa redondos, passivas em medalhão quadrado. Sem arte → traço SVG. */
const habArte = nome => typeof ASSETS_IMG === 'object' && ASSETS_IMG['habs/' + nome] || null;
function habArteDe(h, c){
  return h.id === 'basico' ? 'basico-' + c.cls : h.id === 'ativa' ? 'ativa-' + c.cls : h.id === 'passiva' ? 'passiva-' + c.cls
    : h.id === 'elemento' ? 'el-' + c.el : h.id === 'despertar' ? 'despertar' : 'especial';
}
/* rosto pintado do herói (para o Especial); null se ele não tem arte com rosto marcado */
function habRosto(cid){
  const c = C(cid), k = c && c.art;
  return k && typeof SPRITES_2D === 'object' && SPRITES_2D[k] && SPRITES_2D[k].rosto && typeof sprite2dDisponivel === 'function' && sprite2dDisponivel(k) ? SP2D.rostoHTML(k) : null;
}
function habIcone(h, cid, tam = 22){
  const c = C(cid);
  if (h.id === 'especial'){ const r = habRosto(cid); if (r) return `<span class="hab-esp" style="--ec:${ELEM[c.el].c};width:${tam}px;height:${tam}px">${r}</span>`; }
  const src = habArte(habArteDe(h, c));
  if (src) return `<img class="hab-img" src="${src}" alt="" width="${tam}" height="${tam}" draggable="false">`;
  const g = h.id === 'elemento' ? null : h.id === 'despertar' ? HAB_GLIFO.despertar : h.id === 'ativa' ? HAB_GLIFO.ativa : HAB_GLIFO[c.cls];
  if (!g && typeof emblemIcon === 'function') return emblemIcon(c.el, tam);
  return `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${g}"/></svg>`;
}
