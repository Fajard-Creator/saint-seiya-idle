/* =========================================================
   ESCADARIA DO OLIMPO — modo de ação 2D (entrada do antigo "Percurso 3D")
   Referências de GÊNERO pedidas pelo usuário (nada copiado: personagens,
   telas, sons e nomes são originais): subir templos em sequência derrotando
   ondas de inimigos e um guardião, com combo, esquiva, habilidade, especial
   com ilustração, troca de personagem e modo automático.
   Arte: GPT-6.2-Astra (pintada), animada pela malha 2D (sprite2d.js).
   Sons: som.js. Todos os números são PROVISÓRIOS (balanceamento).
   v0.18.2: o Percurso 3D antigo saiu do jogo; a Ascensão (3D) fica nesta mesma tela.
   ========================================================= */
const ESC = {
  templos:[
    {n:'Héstia', cor:'#f0a050'}, {n:'Afrodite', cor:'#f07a6a'}, {n:'Hera', cor:'#e07aa0'}, {n:'Apolo', cor:'#f0c040'},
    {n:'Deméter', cor:'#8cc060'}, {n:'Poseidon', cor:'#40c8c0'}, {n:'Atena', cor:'#6a8ae0'}, {n:'Ártemis', cor:'#a07ae0'},
    {n:'Hermes', cor:'#c07ad0'}, {n:'Ares', cor:'#e04a4a'}, {n:'Hefesto', cor:'#e08a3a'}, {n:'Zeus', cor:'#f0d060'}],
  /* posição de cada templo na ilustração do mapa (fração da largura/altura) */
  mapa:[[.288, .70], [.674, .703], [.298, .566], [.674, .56], [.322, .449], [.718, .449], [.352, .335], [.747, .339], [.396, .238], [.728, .234], [.435, .156], [.752, .153]],
  inimigos:{
    espartoi:{n:'Espartoi', hp:760, atk:70, alt:265, vel:125, alcance:125, cd:1.6, prep:.42},
    harpia:{n:'Harpia', hp:540, atk:78, alt:240, vel:175, alcance:135, cd:1.4, prep:.38, voa:true},
    hoplita:{n:'Hoplita Corrompido', hp:1150, atk:66, alt:285, vel:95, alcance:175, cd:1.9, prep:.5, def:.25},
    /* v0.14 (provisório): os outros monstros pintados entram na subida, cada um com o seu golpe (ia) */
    lobo:{n:'Lobo das Sombras', hp:520, atk:72, alt:240, vel:215, alcance:150, cd:1.3, prep:.32, ia:'bote'},
    satiro:{n:'Sátiro', hp:820, atk:76, alt:260, vel:140, alcance:330, cd:1.8, prep:.42, ia:'salto'},
    sacerdote:{n:'Sacerdote do Submundo', hp:620, atk:70, alt:275, vel:115, alcance:560, cd:2.5, prep:.6, ia:'orbe', distancia:330},
    automato:{n:'Autômato de Bronze', hp:1500, atk:82, alt:300, vel:80, alcance:180, cd:2.3, prep:.72, def:.3, ia:'pisao', pesado:true},
  },
  guardioes:{
    ciclope:{n:'Ciclope Ancião', hp:12500, atk:170, alt:470, vel:80, alcance:250, cd:2.1, prep:.7, def:.15},
    minotauro:{n:'Minotauro', hp:16500, atk:205, alt:480, vel:105, alcance:265, cd:1.9, prep:.62, def:.2},
    gorgona:{n:'Górgona Rainha', hp:20000, atk:235, alt:470, vel:90, alcance:290, cd:1.8, prep:.6, def:.2},
  },
  /* v0.15 (§09): um guardião PRÓPRIO por templo — espécie, nome e golpes-assinatura diferentes. Quem reaparece
     mais acima combina dois golpes. A força (vida, ataque, defesa, ritmo) continua a da região, como antes;
     muda o padrão de combate. Nomes e padrões são PROVISÓRIOS. */
  guardioesTemplo:[
    {tipo:'ciclope', n:'Ciclope Ancião', golpes:['esmagar'], d:'Ergue o porrete e esmaga a área marcada.'},
    {tipo:'gorgona', n:'Górgona Rainha', golpes:['olhar'], d:'O olhar petrificante deixa lento quem não sai da frente.'},
    {tipo:'minotauro', n:'Minotauro do Labirinto', golpes:['investida'], d:'Abaixa os chifres e atravessa a arena em linha reta.'},
    {tipo:'quimera', n:'Quimera Solar', golpes:['brasas'], d:'Cospe brasas que caem em três pontos marcados.'},
    {tipo:'hidra', n:'Hidra de Lerna', golpes:['cabecas'], d:'Três mordidas em sequência, cada vez mais longe; regenera um pouco.'},
    {tipo:'hidra', n:'Hidra Abissal', golpes:['cabecas', 'brasas'], d:'Morde em sequência e cospe água fervente em três pontos.'},
    {tipo:'gorgona', n:'Górgona do Escudo', golpes:['olhar', 'esmagar'], d:'Alterna o olhar petrificante com o golpe da cauda.'},
    {tipo:'quimera', n:'Quimera Selvagem', golpes:['brasas', 'investida'], d:'Chove brasas e salta em investida.'},
    {tipo:'minotauro', n:'Minotauro Veloz', golpes:['investida', 'investida', 'esmagar'], d:'Duas investidas seguidas e um golpe esmagador.'},
    {tipo:'ciclope', n:'Ciclope da Guerra', golpes:['esmagar', 'investida'], d:'Esmaga e avança como um aríete.'},
    {tipo:'ciclope', n:'Ciclope das Forjas', golpes:['brasas', 'esmagar'], d:'Lança metal derretido e esmaga com o martelo.'},
    {tipo:'quimera', n:'Quimera do Trovão', golpes:['brasas', 'investida', 'cabecas'], d:'Usa todos os padrões, um após o outro.'},
  ],
  altGuardiao:{ciclope:470, minotauro:480, gorgona:470, hidra:430, quimera:470},
  regiao:t => t <= 4 ? 1 : t <= 8 ? 2 : 3,
  guardiao:t => (ESC.guardioesTemplo[Math.max(1, Math.min(12, t)) - 1] || {tipo:'ciclope'}).tipo,
  ondas(t){
    const R = ESC.regiao(t);
    const base = R === 1 ? ['espartoi', 'lobo', 'harpia'] : R === 2 ? ['espartoi', 'hoplita', 'satiro', 'harpia', 'sacerdote'] : ['hoplita', 'automato', 'harpia', 'sacerdote', 'satiro'];
    return [base.slice(0, 2 + (t % 2)), base, base.concat(R >= 2 ? ['harpia'] : ['espartoi'])];
  },
  /* subchefe da última onda: muda de templo para templo dentro da região (provisório) */
  elite:{hp:3, atk:1.35},
  subchefe(t){ const R = ESC.regiao(t), L = R === 1 ? ['espartoi', 'lobo', 'hoplita', 'satiro'] : R === 2 ? ['hoplita', 'satiro', 'sacerdote', 'automato'] : ['automato', 'sacerdote', 'satiro', 'hoplita']; return L[(t - 1) % 4]; },
  fatorHp:t => 1 + .38 * (t - 1), fatorAtk:t => 1 + .26 * (t - 1), fatorChefe:t => 1 + .25 * (t - 1),
  deuses:['hades', 'zeus', 'poseidon'],
  previas:['perseu', 'hercules', 'panaceia'],   /* v0.19: míticos novos jogáveis como prévia até a forma de obtenção ser aprovada */
};
/* ficha do guardião do templo: identidade e golpes do templo + força da região (a mesma de antes) */
function escGuardiao(t, tipo){
  const G = ESC.guardioesTemplo[Math.max(1, Math.min(12, t)) - 1], base = ESC.guardioes[['ciclope', 'minotauro', 'gorgona'][ESC.regiao(t) - 1]];
  const g = tipo && G.tipo !== tipo ? {tipo, n:(ESC.guardioes[tipo] || G).n, golpes:['esmagar'], d:''} : G;
  return Object.assign({}, base, {n:g.n, tipo:g.tipo, golpes:g.golpes, d:g.d, alt:ESC.altGuardiao[g.tipo] || base.alt});
}
const ESC_KITS = {
  hades:{tipo:'corpo', alcance:200, combo:[1, 1.15, 1.9], cor:'#ff3d39', cor2:'#c8405a', hab:{n:'Correntes do Estige', cd:6}, esp:'Julgamento do Submundo', som:'corte', somEsp:'sombra', hp:1, atk:1},
  zeus:{tipo:'raio', alcance:560, combo:[1, 1, 1.7], cor:'#9ee7ff', cor2:'#f0d060', hab:{n:'Lança do Trovão', cd:5}, esp:'Ira do Trovão', som:'trovao', somEsp:'trovao', hp:.9, atk:1.12},
  poseidon:{tipo:'onda', alcance:270, combo:[1, 1.1, 1.8], cor:'#3fe0d0', cor2:'#e8fbff', hab:{n:'Onda Quebrante', cd:6}, esp:'Fúria das Marés', som:'agua', somEsp:'agua', hp:1.25, atk:.92},
};
/* v0.11.1: qualquer herói com arte pintada sobe a Escadaria. Os 3 deuses têm kit próprio; os demais
   ganham golpes pela CLASSE (alcance, combo, habilidade) e efeitos/sons pelo ELEMENTO. Números PROVISÓRIOS. */
const ESC_CLASSE = {
  tanque:    {tipo:'corpo', alcance:195, combo:[1, 1.1, 1.75], hab:{id:'investida', n:'Investida do Escudo', cd:6}, hp:1.3, atk:.86},
  guerreiro: {tipo:'corpo', alcance:215, combo:[1, 1.15, 1.9], hab:{id:'giro', n:'Lâmina Giratória', cd:6}, hp:1.05, atk:1},
  assassino: {tipo:'corpo', alcance:180, combo:[.95, 1.05, 2.2], hab:{id:'passo', n:'Passo Sombrio', cd:5}, hp:.85, atk:1.12, vel:.78},
  arqueiro:  {tipo:'flecha', alcance:640, combo:[1, 1, 1.6], hab:{id:'chuva', n:'Chuva de Flechas', cd:6}, hp:.85, atk:1.06},
  mago:      {tipo:'orbe', alcance:560, combo:[1, 1, 1.8], hab:{id:'explosao', n:'Explosão Arcana', cd:6}, hp:.85, atk:1.12},
  curandeiro:{tipo:'orbe', alcance:500, combo:[.9, .9, 1.4], hab:{id:'bencao', n:'Bênção Curativa', cd:7}, hp:1, atk:.9},
};
const ESC_ELEM = {   /* especial e som de impacto de cada elemento */
  fogo:{esp:'Inferno Ancestral', som:'fogo'}, agua:{esp:'Maré Sagrada', som:'agua'}, gelo:{esp:'Inverno sem Fim', som:'gelo'},
  natureza:{esp:'Ira da Floresta', som:'natureza'}, terra:{esp:'Fúria da Montanha', som:'terra'}, metal:{esp:'Tempestade de Bronze', som:'metal'},
  luz:{esp:'Veredito Solar', som:'luz'}, sombra:{esp:'Eclipse Abissal', som:'sombra'},
};
[['hades', 'sombra'], ['zeus', 'luz'], ['poseidon', 'agua']].forEach(([k, el]) => { ESC_KITS[k].el = el; });
const ESC_KITS_GER = {};
function escKit(cid){
  if (ESC_KITS[cid]) return ESC_KITS[cid];
  if (ESC_KITS_GER[cid]) return ESC_KITS_GER[cid];
  const c = C(cid), K = ESC_CLASSE[c.cls] || ESC_CLASSE.guerreiro, E = ESC_ELEM[c.el] || ESC_ELEM.luz;
  return (ESC_KITS_GER[cid] = {...K, hab:{...K.hab}, combo:K.combo.slice(), el:c.el, cor:ELEM[c.el].c, cor2:'#ffffff', esp:c.skill || E.esp, generico:true,
    som:K.tipo === 'corpo' ? 'corte' : K.tipo === 'flecha' ? 'flecha' : 'magia', somEl:E.som, somEsp:E.som,
    vfxCorte:typeof VFX_ELEM === 'object' ? VFX_ELEM.corte(c.el) : ['vfx/hades-corte'], vfxImp:typeof VFX_ELEM === 'object' ? VFX_ELEM.impacto(c.el) : ['vfx/hades-impacto']});
}
const ESC_CURA = '#8ff0a0';
/* v0.19 (modos de lado): luz de cena dos personagens pintados, por cenário. cor/forca = contorno claro no lado de onde vem
   a luz; dir = direção da luz na tela (x→direita, y→baixo); amb = tom multiplicado no corpo todo. Só aparência; provisório. */
const ESC_LUZ = {
  1:{cor:[1, .78, .5], forca:.55, dir:[-1, -.45], amb:[1.03, .99, .94]},    /* entardecer dourado: sol baixo à esquerda */
  2:{cor:[1, .93, .78], forca:.45, dir:[-.55, -1], amb:[1.02, 1.01, .98]},  /* dia claro nas nuvens: sol alto à esquerda */
  3:{cor:[.86, .8, 1], forca:.55, dir:[0, -1], amb:[.97, .96, 1.03]},       /* portões do Olimpo: luz divina de cima */
  poente:{cor:[1, .55, .26], forca:.65, dir:[.5, -1], amb:[1.03, .93, .86]}, /* Conquista do Vale: pôr do sol e incêndios */
};
const escDistancia = k => k.tipo === 'raio' || k.tipo === 'flecha' || k.tipo === 'orbe';
function prepararEscadaria(s){
  if (!s.escadaria || typeof s.escadaria !== 'object') s.escadaria = {max:0, estrelas:{}, pago:{}, equipe:ESC.deuses.slice()};
  ['estrelas', 'pago'].forEach(k => { if (!s.escadaria[k]) s.escadaria[k] = {}; });
  if (!Array.isArray(s.escadaria.equipe)) s.escadaria.equipe = ESC.deuses.slice();
  return s;
}
/* disponível: herói que você tem (inclusive os liberados para teste), um dos 3 deuses ou um mítico novo (prévia), com arte pintada */
const escDisponivel = cid => { const c = C(cid); return !!c && (!!S.owned[cid] || ESC.deuses.includes(cid) || ESC.previas.includes(cid)) && typeof sprite2dDisponivel === 'function' && !!SPRITES_2D[c.art] && sprite2dDisponivel(c.art); };
const escCandidatos = () => ROSTER.map(c => c.id).concat(typeof temProtagonista === 'function' && temProtagonista() ? [PROT_ID] : []).filter(escDisponivel).sort((a, b) => escPoder([b]) - escPoder([a]));   /* o protagonista entra quando a folha 2D dele já foi gerada */
function escNivel(cid){
  const o = S.owned[cid];
  if (o) return {lvl:o.lvl, stars:o.stars || 1, previa:false};
  const top = Math.max(1, ...Object.values(S.owned).map(x => x.lvl || 1));
  return {lvl:Math.max(30, top), stars:1, previa:true};   /* deus ainda não obtido: "prévia" para testar */
}
function escStats(cid){
  const n = escNivel(cid), k = escKit(cid), sb = 1 + .08 * (n.stars - 1);
  return {...n, hp:Math.round((1600 + n.lvl * 170) * sb * k.hp), atk:Math.round((110 + n.lvl * 13) * sb * k.atk)};
}
function escRecomendado(t){ return Math.round(250 + 85 * (t - 1)); }   /* "nível de poder" sugerido (provisório) */
function escPoder(eq){ return eq.filter(Boolean).reduce((a, cid) => { const s = escStats(cid); return a + Math.round(s.atk * .5 + s.hp * .03); }, 0); }

/* ---------------- MAPA (tela "Percurso") ---------------- */
let escSel = null;
/* v0.18.2: o Percurso 3D antigo ("expedição 3D", protótipo de teste) saiu do jogo a pedido; a tela é só a Escadaria + Ascensão */
function render_percurso(){
  prepararEscadaria(S);
  const E = S.escadaria, prox = Math.min(12, E.max + 1);
  if (escSel == null || escSel > prox) escSel = prox;
  const t = escSel, T = ESC.templos[t - 1], g = escGuardiao(t), feito = t <= E.max, est = E.estrelas[t] || 0;
  const D = ECO.diamantes.escadaria, gem = D.base + D.porTemplo * t;
  const eq = E.equipe.filter(escDisponivel);
  const mapa = ASSETS_IMG['escadaria/mapa'];
  $('b-percurso').innerHTML = `<div class="esc-menu">
    <div class="esc-mapa-wrap"><div class="esc-mapa" style="${mapa ? `background-image:url(${mapa})` : ''}">
      ${ESC.mapa.map(([x, y], i) => { const n = i + 1, st = n <= E.max ? 'feito' : n === prox ? 'atual' : 'bloq';
        return `<button class="esc-pin ${st} ${n === t ? 'sel' : ''}" style="left:${x * 100}%;top:${y * 100}%;--tc:${ESC.templos[i].cor}" ${st === 'bloq' ? 'disabled' : ''} onclick="escSel=${n};render_percurso()"><b>${n}</b>${E.estrelas[n] ? `<i>${'★'.repeat(E.estrelas[n])}</i>` : ''}</button>`; }).join('')}
      <div class="esc-olimpo ${E.max >= 12 ? 'feito' : ''}" style="left:58%;top:5%">Olimpo</div>
    </div></div>
    <div class="esc-lado">
      <small class="kicker">Escadaria do Olimpo · Templo ${t} de 12</small>
      <h3 class="serif">Templo de ${T.n}</h3>
      <div class="esc-guard"><div class="esc-guard-img" style="${ASSETS_IMG['inimigos2d/' + ESC.guardiao(t)] ? `background-image:url(${ASSETS_IMG['inimigos2d/' + ESC.guardiao(t)]})` : ''}"></div>
        <div><b>Guardião: ${g.n}</b><small class="esc-gd">${g.d}</small><small>3 ondas (a última com um subchefe) e o guardião nos degraus do templo</small>
        <div class="esc-numeros"><span>Poder recomendado <b>${fmt(escRecomendado(t))}</b></span><span>Sua equipe <b style="color:${escPoder(eq) >= escRecomendado(t) ? 'var(--ok)' : '#f87171'}">${fmt(escPoder(eq))}</b></span></div>
        <div class="esc-est">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}">★</span>`).join('')}<small>vencer · ninguém cair · em menos de 2min30</small></div></div></div>
      <div class="esc-rw">${feito ? '<span>Já conquistado: recompensas normais</span>' : `<span>1ª conquista: 💎 ${gem} (+${D.semBaixas} sem baixas)</span>`}<span>🪙 dracmas · ✦ XP · equipamento</span></div>
      <h4 class="serif" title="Toque para escolher · troque durante a luta (1–3)">Equipe <small class="esc-cont">${eq.length}/3</small></h4>
      <div class="esc-slots">${[0, 1, 2].map(i => { const cid = eq[i], c = cid && C(cid);
        return c ? `<button class="esc-slot on" style="--ec:${ELEM[c.el].c}" onclick="escAlternar('${cid}')" title="Tirar da equipe"><i>${i + 1}</i>${heroSVG(c, {head:true})}<b>${c.n}</b><small>${CLASSES[c.cls]} · ${escKit(cid).hab.n}</small></button>`
          : `<div class="esc-slot vazio"><i>${i + 1}</i><small>vazio</small></div>`; }).join('')}</div>
      <div class="esc-eq">${escCandidatos().map(cid => { const c = C(cid), i = eq.indexOf(cid), s = escStats(cid);
        return `<button class="esc-deus ${i >= 0 ? 'on' : ''}" style="--ec:${ELEM[c.el].c}" onclick="escAlternar('${cid}')" title="${c.n} · ${CLASSES[c.cls]} · ${ELEM[c.el].n}">${i >= 0 ? `<i>${i + 1}</i>` : ''}${heroSVG(c, {head:true})}<b>${c.n}</b><small>Nv ${s.lvl}${s.previa ? ' · prévia' : ''}</small><em>${CLASSES[c.cls]}</em></button>`; }).join('')}</div>
      <details class="esc-ctrl"><summary>Controles</summary><div class="note">Mover (WASD/setas ou direcional), <b>J</b> combo, <b>K</b> habilidade, <b>U</b> especial (energia cheia), <b>Espaço</b> esquiva, <b>1–3</b> troca de herói. Com <b>AUTO</b> a luta segue sozinha. Cada classe luta de um jeito: tanques e guerreiros de perto, arqueiros e magos à distância, curandeiros curam a equipe. Esquivar no último instante antes de um golpe marcado deixa os inimigos lentos e o próximo golpe sai crítico; atacar durante a esquiva sai no golpe pesado.</div></details>
      <button class="btn gold big" ${eq.length ? '' : 'disabled'} onclick="escIniciar(${t})">⚔ Subir ao Templo de ${T.n}</button>
      <div class="row" style="gap:6px">${typeof MODELO_HADES === 'object' ? `<button class="btn gold esc-3d" onclick="abrirAscensao3D()">Ascensão</button><button class="btn esc-3d" onclick="abrirHades3D()">Ver modelo</button>` : ''}</div>
    </div></div>`;
  const pin = document.querySelector('.esc-pin.sel'); if (pin) pin.scrollIntoView({block:'center'});
};
function escAlternar(cid){
  if (!escDisponivel(cid)) return;
  const e = S.escadaria.equipe = S.escadaria.equipe.filter(escDisponivel), i = e.indexOf(cid);
  if (i >= 0){ if (e.length > 1) e.splice(i, 1); else { toast('A equipe precisa de pelo menos 1 herói.'); return; } }
  else if (e.length < 3) e.push(cid);
  else { toast('Equipe cheia: toque num escolhido para tirar.'); return; }
  save(); render_percurso();
}

/* ---------------- CENA DE AÇÃO ---------------- */
let ESCJ = null;
const ESC_VH = 540, ESC_CHAO0 = 372, ESC_CHAO1 = 520;   /* palco de referência: 540 de altura; faixa do chão (fundo → frente) */

let escVolta = null;   /* v0.16: para onde o "Mapa"/"✕" leva (Escadaria → mapa dos templos; Conquista → Central) */
function escAbrirCena(t, eq, modo){
  if (ESCJ) escFechar(true);
  closeModal();
  if (BT){ BT.cancel = true; BT = null; }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const scr = $('s-escadaria'); scr.classList.add('on');
  scr.classList.toggle('toque', matchMedia('(pointer: coarse)').matches);
  /* v0.80 (PDF V3, req. 14): HUD próprio do PC, como na Ascensão — barra com as teclas; o toque volta ao celular */
  scr.classList.toggle('pc', !!(matchMedia('(hover: hover) and (pointer: fine)').matches && !(navigator.maxTouchPoints > 0)));
  ESCJ = escCriar(t, eq, modo);
}
function escIniciar(t){
  prepararEscadaria(S);
  if (t > S.escadaria.max + 1) return;
  const eq = S.escadaria.equipe.filter(escDisponivel);
  if (!eq.length){ toast('Escolha ao menos um herói para a equipe.'); return; }
  escVolta = null;
  escAbrirCena(t, eq);
}
function escFechar(silencioso){
  const J = ESCJ; ESCJ = null;
  if (J) J.destruir();
  $('s-escadaria').classList.remove('on'); $('s-escadaria').innerHTML = '';
  if (!silencioso){ if (escVolta) escVolta(); else openScreen('percurso'); }
}
function escSair(){
  if (!ESCJ) return;
  if (ESCJ.acabou){ escFechar(); return; }
  ESCJ.pausar(true);
  const cq = !!ESCJ.modo;
  modal(`<h3>${cq ? 'Abandonar a batalha?' : 'Sair do templo?'}</h3><p>${cq ? 'O progresso desta conquista será perdido (a tentativa do dia não é gasta).' : 'O progresso desta subida será perdido.'}</p><div class="row"><button class="btn red" onclick="closeModal();escFechar()">Sair</button><button class="btn" onclick="closeModal();ESCJ&&ESCJ.pausar(false)">Continuar</button></div>`);
}

/* v0.16: `modo` (opcional) troca o roteiro da subida por outro objetivo usando o mesmo combate — hoje só a
   Conquista do Vale (conquista.js). Ganchos: titulo, fundo, chao, regiao, fimX, inicioX, iniciar, cenario, fase,
   hud, quadro, limites, rumo, morreu, resultado. Sem `modo`, a Escadaria segue exatamente como antes. */
function escCriar(templo, equipe, modo){
  const scr = $('s-escadaria'), R = modo && modo.regiao || ESC.regiao(templo);
  const luzCena = (modo && modo.luz) || ESC_LUZ[R] || null;
  const fundo = (modo && ASSETS_IMG[modo.fundo]) || ASSETS_IMG['escadaria/fundo' + R] || ASSETS_IMG['escadaria/fundo1'] || '', chaoImg = (modo && ASSETS_IMG[modo.chao]) || ASSETS_IMG['escadaria/chao'] || '';
  scr.innerHTML = `<div class="esc-palco" id="escPalco">
      <div class="esc-ceu" id="escCeu"></div><div class="esc-raios"></div><div class="esc-chao" id="escChaoP"><div class="esc-chao-faixa" id="escChao"></div></div>
      <div class="esc-mundo" id="escMundo"></div><div class="esc-part" id="escPart"></div><div class="esc-vinheta"></div><div class="esc-frente" id="escFrente"></div><div class="esc-clarao" id="escClarao"></div>
    </div>
    <div class="esc-hud">
      <div class="esc-time" id="escTime"></div>
      <div class="esc-meio"><b class="serif">${modo ? modo.titulo : 'Templo de ' + ESC.templos[templo - 1].n}</b><div class="esc-prog" id="escProg"></div><small id="escRel"></small>${modo ? '<div class="cq-obj" id="cqObj"></div>' : ''}</div>
      <div class="esc-ctl"><button id="escAuto" onclick="ESCJ&&ESCJ.alternarAuto()">AUTO</button>${botaoOpcoesLuta()}<button onclick="escSair()">✕</button></div>
    </div>
    <div class="esc-chefe" id="escChefe" hidden><b id="escChefeN"></b><div class="esc-chefe-bar"><i id="escChefeHp"></i><s id="escChefeAtr"></s></div><div class="esc-post" id="escPost"><i id="escPostI"></i></div></div>
    <div class="esc-joy" id="escJoy"><i></i></div><div class="esc-teclas" aria-hidden="true"><span><kbd>W</kbd></span><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><small>mover · 1–3 troca · T auto</small></div>
    <div class="esc-bts">
      <button class="esc-b esq" data-b="esq" title="Esquiva (Espaço)"><img class="esc-bi" id="escIcEsq" alt=""><span>Esquiva</span><kbd>Espaço</kbd></button>
      <button class="esc-b hab" data-b="hab" title="Habilidade (K)"><img class="esc-bi" id="escIcHab" alt=""><i class="cd" id="escHabCd"></i><span id="escHabN"></span><kbd>K</kbd></button>
      <button class="esc-b esp" data-b="esp" title="Especial (U)"><div class="esc-bi" id="escIcEsp"></div><i class="en" id="escEspEn"></i><span>Especial</span><kbd>U</kbd></button>
      <button class="esc-b atk" data-b="atk" title="Atacar (J)"><img class="esc-bi" id="escIcAtk" alt=""><span>Atacar</span><kbd>J</kbd></button>
    </div>
    <div class="esc-aviso" id="escAviso"></div>
    <div class="esc-siga" id="escSiga">SIGA ›</div>
    <div class="cutin" id="escCut"></div>
    <div class="esc-res" id="escRes"></div>`;
  const palco = $('escPalco'), mundo = $('escMundo'), ceu = $('escCeu'), chaoEl = $('escChao'), chaoP = $('escChaoP');
  const frenteEl = $('escFrente'), partEl = $('escPart');
  scr.classList.remove('esc-r1', 'esc-r2', 'esc-r3', 'esc-r4'); scr.classList.add('esc-r' + R); scr.classList.toggle('cq', !!modo);

  /* ---------- estado ---------- */
  const J = {templo, acabou:false, pausado:false, auto:S.settings.escAuto !== false, tempo:0, parado:0, tremor:0, lento:1, lentoI:0, perfeitas:0,
    cam:0, arena:null, fase:'andando', onda:0, quedas:0, abates:0, ouro:0, chefe:null, proj:[], projI:[], efeitos:[], raf:0, ult:0};
  let ctx = null;   /* ganchos do modo (montado no início, depois das funções) */
  const ondasDef = ESC.ondas(templo).map((lista, i) => ({x:900 + i * 1050, lista}));
  const chefeX = 900 + 3 * 1050 + 450, fimX = modo ? modo.fimX : chefeX + 360;
  let s = 1, vw = 960;   /* escala do palco (px por unidade) e largura visível em unidades */

  /* ---------- camadas de fundo (faixas espelhadas: emendam sem costura) ---------- */
  function faixa(el, img, larg, alt){
    el.innerHTML = ''; if (!img) return;
    const n = Math.ceil(innerWidth / larg) + 3 + (Math.ceil(innerWidth / larg) + 3) % 2;
    for (let i = 0; i < n; i++){ const d = document.createElement('div'); d.className = 'esc-tile' + (i % 2 ? ' esp' : ''); d.style.cssText = `width:${larg + 1}px;height:${alt}px;left:${i * larg}px;background-image:url(${img})`; el.appendChild(d); }
    el.dataset.larg = larg;
    el.style.width = n * larg + 'px';   /* a máscara do chão acompanha a faixa inteira (antes cortava na largura da tela) */
  }
  let oy = 0;   /* deslocamento vertical do palco (celular em pé) */
  function medir(){
    const h = palco.clientHeight || innerHeight, w = palco.clientWidth || innerWidth;
    /* v0.11.1 — celular EM PÉ: a escala vem da largura (mostra ~760 unidades do cenário); o palco desce
       para cima dos botões, o céu ocupa o alto e o chão continua até a base da tela */
    const retrato = h > w * 1.08;
    scr.classList.toggle('retrato', retrato);
    /* v0.12: em pé a câmera chega mais perto (~560 unidades de largura; antes 760 e os heróis ficavam miúdos) */
    s = retrato ? Math.min(h / ESC_VH, w / 560) : h / ESC_VH; vw = w / s;
    oy = retrato ? Math.max(0, Math.round(h - Math.min(250, h * .3) - ESC_CHAO1 * s)) : 0;
    mundo.style.transform = `scale(${s}) translate(0,${oy / s}px)`;
    /* fundo maior que a tela (corta o alto do céu): o espelhamento das emendas aparece menos */
    const hc = Math.round(retrato ? (oy + ESC_CHAO0 * s) * 1.25 : h * 1.42);
    ceu.style.top = Math.round(retrato ? -hc * .12 : -h * .2) + 'px';
    faixa(ceu, fundo, Math.round(hc * 1.5), hc);
    chaoPerspectiva(h, w);
    primeiroPlano(h, w);
  }
  /* ---------- v0.19 (modos de lado): o chão é um PLANO em perspectiva ----------
     Antes era uma faixa chapada de pedra vista de cima, espelhada a cada ladrilho (costura em "borboleta").
     Agora a textura (contínua, sem espelho) fica num plano inclinado: as pedras encolhem rumo ao horizonte na
     MESMA proporção em que os personagens encolhem ao fundo (escDe), e a linha do meio da faixa dos pés anda
     exatamente com a câmera. Só aparência: posições, alcance e colisões não mudam. Números provisórios. */
  const ESC_CHAO_P = {ang:56, fundoEsc:.86 / .94, margem:1.25, sobra:.6, pedra:.6};   /* sobra: plano mais largo que a tela (o fundo encolhe); pedra: lado do ladrilho ÷ altura da tela */   /* fundoEsc = escDe(0) / escDe(.5) (escDe é definido mais abaixo) */
  function chaoPerspectiva(h, w){
    const th = ESC_CHAO_P.ang * Math.PI / 180, co = Math.cos(th), si = Math.sin(th);
    const y0 = oy + (ESC_CHAO0 + ESC_CHAO1) / 2 * s, yTopo = oy + (ESC_CHAO0 - 40) * s, yLonge = oy + ESC_CHAO0 * s;
    /* distância da perspectiva: a linha de trás dos pés (z=0) sai na escala escDe(0)/escDe(.5) */
    const k = ESC_CHAO_P.fundoEsc, lLonge = (y0 - yLonge) / (co * k), P = k * lLonge * si / (1 - k);
    const acima = Math.ceil((y0 - yTopo) / co * ESC_CHAO_P.margem * 1.2), abaixo = Math.ceil((h - y0) / co * ESC_CHAO_P.margem);
    const X = Math.round(w * ESC_CHAO_P.sobra), alt = acima + abaixo;
    chaoP.style.cssText = `top:${Math.round(y0 - acima)}px;left:${-X}px;width:${w + 2 * X}px;height:${alt}px;transform-origin:50% ${acima}px;transform:perspective(${P.toFixed(0)}px) rotateX(${ESC_CHAO_P.ang}deg)`;
    /* textura contínua nos dois sentidos (1280×824): uma faixa só, repetida, sem espelhar */
    const T = Math.round(h * ESC_CHAO_P.pedra), Tv = Math.round(T * 824 / 1280);
    chaoEl.innerHTML = ''; chaoEl.dataset.larg = T;
    chaoEl.style.cssText = chaoImg ? `left:${-T * 2}px;width:${w + 2 * X + T * 4}px;height:${alt}px;background:url(${chaoImg}) 0 ${Math.round(acima % Tv)}px / ${T}px ${Tv}px repeat` : '';
    J.chaoP = {P, ang:ESC_CHAO_P.ang, y0};
  }
  /* ---------- v0.12: profundidade e ar ----------
     primeiro plano: silhuetas escuras e desfocadas (coluna e cipreste do próprio cenário) passando mais rápido
     que a câmera; somem nas arenas e no chefe para não esconder a luta. Partículas no tom de cada região. */
  let frenteP = 1200;
  function primeiroPlano(h, w){
    frenteEl.innerHTML = '';
    frenteP = Math.max(1400, Math.round(w * 2.6));   /* um cipreste fino a cada ~2,6 telas: dá profundidade sem tapar a luta */
    const itens = [['escadaria/cipreste', .55, Math.min(1.05, w * 1.6 / Math.max(1, h))]];
    for (const off of [0, frenteP]) for (const [k, px, alt] of itens){
      if (!ASSETS_IMG[k]) continue;
      const im = document.createElement('img'); im.src = ASSETS_IMG[k]; im.alt = '';
      im.style.cssText = `left:${Math.round(off + px * frenteP)}px;height:${Math.round(h * alt)}px`;
      frenteEl.appendChild(im);
    }
    frenteEl.style.width = frenteP * 2 + 'px';
  }
  function particulas(){
    partEl.style.setProperty('--pc', ['#ffd49a', '#ff9c5c', '#cfe8ff'][R - 1] || '#ffd49a');
    const n = typeof DESEMPENHO === 'object' && DESEMPENHO.movel ? 14 : 24;
    partEl.innerHTML = Array.from({length:n}, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;top:${22 + (i * 53) % 74}%;--d:${(7 + (i % 6) * 1.7).toFixed(1)}s;--a:${(-(i * 1.3) % 9).toFixed(1)}s;--s:${(.6 + (i % 4) * .25).toFixed(2)}"></i>`).join('');
  }
  particulas();
  medir();
  const onResize = () => {soltarControles();medir();};
  addEventListener('resize', onResize);

  /* ---------- unidades ---------- */
  function criarUnidade(o){
    const def = SPRITES_2D[o.sprite];
    const u = Object.assign({x:0, z:.5, vx:0, vz:0, face:1, estado:'livre', t:0, stun:0, cd:0, vivo:true, alpha:1, inv:0, voo:0}, o);
    u.el = document.createElement('div'); u.el.className = 'esc-u' + (u.chefe ? ' chefe' : '') + (u.heroi ? ' heroi' : '');
    const cv = document.createElement('canvas'); cv.className = 'esc-cv';
    u.el.innerHTML = `<div class="esc-sombra"></div>${u.heroi ? '' : `<div class="esc-hpb"><i></i></div>`}`;
    u.el.appendChild(cv); mundo.appendChild(u.el);
    u.sp = SP2D.montar(cv, o.sprite, {res:() => s, luz:luzCena});
    const caixa = sprite2dCaixa(def), H = sprite2dAltura(def), k = u.alt / H;
    u.k = k; u.bx0 = caixa[0] * k; u.by0 = caixa[1] * k;
    cv.style.width = (caixa[2] - caixa[0]) * k + 'px'; cv.style.height = (caixa[3] - caixa[1]) * k + 'px';
    cv.style.left = u.bx0 + 'px'; cv.style.top = u.by0 + 'px';
    const hpb = u.el.querySelector('.esc-hpb'); if (hpb){ hpb.style.top = (-u.alt * 1.04 - (u.voa ? 110 : 0)) + 'px'; u.hpEl = hpb.firstElementChild; }
    u.sombra = u.el.querySelector('.esc-sombra'); u.sombra.style.width = Math.max(90, u.alt * .42) + 'px';
    u.pose = 'idle';u.cv=cv;
    return u;
  }
  const pose = (u, p) => { if (u.pose !== p){ u.pose = p; u.sp.acao(p); } };
  const yDe = z => ESC_CHAO0 + z * (ESC_CHAO1 - ESC_CHAO0);
  const escDe = z => .86 + .16 * z;

  /* heróis: um em campo, os outros na reserva (recuperam vida) */
  SOM.prepararVozes(equipe);
  const herois = equipe.map(cid => { const st = escStats(cid); return {cid, kit:escKit(cid), st, hp:st.hp, max:st.hp, energia:0, cdHab:0, escudo:0, vivo:true, u:null}; });
  /* prepara os efeitos pintados (a conversão para transparência é assíncrona, uma vez por imagem/cor) */
  if (typeof vfxSrc === 'function'){
    ['vfx/hades-corte', 'vfx/hades-impacto', 'vfx/hades-selo-julgamento', 'vfx/agua-corte', 'vfx/agua-impacto', 'vfx/agua-onda', 'vfx/agua-mare', 'vfx/agua-redemoinho'].forEach(k => vfxSrc(k));
    herois.forEach(H => { const k = H.kit; if (k.generico) [k.vfxCorte, k.vfxImp, ['vfx/neutro-explosao', k.cor], ['vfx/neutro-flecha', k.cor], ['vfx/neutro-escudo', k.cor], ['vfx/neutro-cura', ESC_CURA]].forEach(x => vfxSrc(x[0], x[1])); });
  }
  let ativo = 0, cdTroca = 0;
  function entrarHeroi(i, x, z, entrada){
    const H = herois[i]; if (!H) return;
    const velho = herois[ativo] && herois[ativo].u;
    if (velho){ velho.el.remove(); herois[ativo].u = null; }
    ativo = i;
    H.u = criarUnidade({sprite:C(H.cid).art, heroi:true, alt:300, x, z, cid:H.cid});
    H.u.face = 1; H.u.combo = 0; H.u.comboT = 0;
    if (entrada){ H.u.inv = .5; efeitoEntrada(H); }
    hudTime();
  }
  const heroi = () => herois[ativo];

  /* inimigos */
  const inimigos = [];
  /* v0.15: subchefe (elite) na última onda — maior, com aura, 3× a vida e +35% de ataque (provisório) */
  /* v0.16: `o` (modos): base própria, multiplicadores de vida/ataque/altura, papel (soldado/oficial/general),
     nome sobre a cabeça, "casa" (posto que defende; longe dela, volta) e dracmas por abate */
  function criarInimigo(tipo, x, z, chefe, elite, o){
    const b = o && o.base || (chefe ? escGuardiao(templo, tipo) : ESC.inimigos[tipo]), f = (chefe ? ESC.fatorChefe(templo) : ESC.fatorHp(templo)) * (elite ? ESC.elite.hp : 1) * (o && o.hp || 1);
    const u = criarUnidade({sprite:'inimigo-' + tipo, tipo, chefe:!!chefe, elite:!!elite, alt:b.alt * (elite ? 1.22 : 1) * (o && o.alt || 1), x, z, voa:!!b.voa, base:b,
      hp:Math.round(b.hp * f), max:Math.round(b.hp * f), atk:Math.round(b.atk * ESC.fatorAtk(templo) * (elite ? ESC.elite.atk : 1) * (o && o.atk || 1)), estado:'andar', cd:.6 + Math.random() * .8});
    if (elite) u.el.classList.add('elite');
    if (o){
      if (o.papel){ u.papel = o.papel; u.el.classList.add('cq-' + o.papel); }
      if (o.casa != null){ u.casa = o.casa; u.coleira = o.coleira || 900; }
      if (o.ouro != null) u.ouroV = o.ouro;
      if (o.cd) u.cdMult = o.cd;
      if (o.nome){ const n = document.createElement('div'); n.className = 'cq-nome'; n.textContent = o.nome; u.el.appendChild(n);   /* plaquinha aos pés: não briga com o HUD */ u.nome = o.nome; }
    }
    u.face = -1; u.sp.virar(true);
    u.el.style.opacity = 0; u.alpha = 0; u.entrando = .45;
    inimigos.push(u);
    return u;
  }

  /* ---------- efeitos visuais (mundo) ---------- */
  function fxDom(html, x, y, cls, ms, kf, easing = 'ease-out'){
    const d = document.createElement('div'); d.className = 'esc-fx ' + (cls || ''); d.innerHTML = html;
    d.style.left = x + 'px'; d.style.top = y + 'px'; mundo.appendChild(d);
    const a = d.animate(kf || [{opacity:1}, {opacity:0}], {duration:ms, easing, fill:'forwards'});
    a.finished.then(() => d.remove()).catch(() => d.remove());
    return d;
  }
  function numero(u, v, tipo){
    const y = yDe(u.z) - u.alt * .8 - (u.voa ? u.voo : 0);
    fxDom((tipo === 'cura' ? '+' : '') + fmt(v), u.x + (Math.random() * 40 - 20), y, 'esc-num ' + (tipo || ''), 900,
      [{transform:'translate(-50%,0) scale(.5)', opacity:0}, {transform:'translate(-50%,-26px) scale(1.15)', opacity:1, offset:.2}, {transform:'translate(-50%,-70px) scale(1)', opacity:0}]);
  }
  /* efeito pintado: k = 'vfx/x' (cores originais) ou ['vfx/x', '#cor'] (tingido pelo elemento) */
  function arte(k, x, y, w, h, kf, ms, filtro){
    const src = typeof vfxSrc === 'function' ? (Array.isArray(k) ? vfxSrc(k[0], k[1]) : vfxSrc(k)) : null; if (!src) return null;
    const d = fxDom(`<img src="${src}" alt="">`, x, y, 'esc-arte', ms, kf);
    d.style.width = w + 'px'; d.style.height = h + 'px'; if (filtro) d.style.filter = filtro;
    return d;
  }
  const prop = k => typeof vfxProp === 'function' ? vfxProp(k) : 1;
  /* gotas/fagulhas com gravidade (parábola em 5 pontos) */
  function gotas(x, y, n, cor, forca = 1, dir = 0, cls = 'esc-gota'){
    for (let i = 0; i < n; i++){
      const ang = dir ? (dir > 0 ? -.5 : -2.64) + (Math.random() - .5) * 1.1 : -Math.PI / 2 + (Math.random() - .5) * 2.6;
      const v = (180 + Math.random() * 300) * forca, vx = Math.cos(ang) * v, vy = Math.sin(ang) * v, T = .42 + Math.random() * .38, g = 1100, s = 2.5 + Math.random() * Math.random() * 7;
      const d = fxDom('', x + (Math.random() - .5) * 30, y + (Math.random() - .5) * 30, cls, T * 1000,
        [0, .25, .5, .75, 1].map(f => { const t = T * f; return {transform:`translate(${(vx * t).toFixed(1)}px,${(vy * t + .5 * g * t * t).toFixed(1)}px) scale(${(1 - f * .55).toFixed(2)})`, opacity:f < .65 ? 1 : (1 - f) / .35}; }), 'linear');
      d.style.width = s + 'px'; d.style.height = s * 1.2 + 'px'; d.style.setProperty('--c', cor);
    }
  }
  /* ---- água (Poseidon e heróis de água): arte pintada pelo Astra + gotas ---- */
  const AGUA = '#7ff0e4';
  function aguaCorte(x, y, face, forte){
    const w = forte ? 470 : 360, r = (Math.random() * 10 - 5) + (forte ? -6 : 0);
    const ok = arte('vfx/agua-corte', x, y, w, w * prop('vfx/agua-corte'),
      [{transform:`translate(-50%,-50%) scaleX(${face}) rotate(${r}deg) scale(.45,.7)`, opacity:0}, {transform:`translate(-50%,-50%) scaleX(${face}) rotate(${r}deg) scale(1,1)`, opacity:1, offset:.3}, {transform:`translate(-50%,-50%) scaleX(${face}) rotate(${r - 6}deg) scale(1.12,1.05)`, opacity:0}], 420);
    if (!ok) ondaFx(x, y + 80, face, forte ? 320 : 230, '#3fe0d0');
    gotas(x + face * 60, y + 10, forte ? 12 : 7, AGUA, forte ? 1.2 : .9, face);
  }
  function aguaImpacto(x, y, tam = 1){
    const w = 230 * tam;
    if (!arte('vfx/agua-impacto', x, y, w, w, [{transform:`translate(-50%,-50%) rotate(${Math.random() * 40 - 20}deg) scale(.3)`, opacity:1}, {transform:'translate(-50%,-50%) scale(1)', opacity:.9, offset:.4}, {transform:'translate(-50%,-50%) scale(1.15)', opacity:0}], 460)) respingo(x, y, '#3fe0d0', tam);
    gotas(x, y, Math.round(9 * tam), AGUA, tam);
  }
  function redemoinho(x, z, w, ms = 900){
    return arte('vfx/agua-redemoinho', x, yDe(z), w, w, [{transform:'translate(-50%,-50%) scaleY(.34) rotate(0deg) scale(.3)', opacity:0}, {transform:'translate(-50%,-50%) scaleY(.34) rotate(-90deg) scale(1)', opacity:.95, offset:.3}, {transform:'translate(-50%,-50%) scaleY(.34) rotate(-240deg) scale(1.08)', opacity:0}], ms, null);
  }
  /* ---- demais elementos: corte/impacto tingidos, explosão, flecha, escudo e cura pintados em branco ---- */
  function impactoEl(e, k, forte){
    const ey = yDe(e.z) - e.alt * .5 - (e.voa ? e.voo : 0);
    if (k.el === 'agua') aguaImpacto(e.x, ey, forte ? 1.1 : .8);
    else { faisca(e.x, ey, forte, null, k.vfxImp); if (forte) gotas(e.x, ey, 6, k.cor, .8, 0, 'esc-fagulha'); }
  }
  function explosao(x, y, w, k){
    if (!arte(['vfx/neutro-explosao', k.cor], x, y, w, w, [{transform:`translate(-50%,-50%) rotate(${Math.random() * 90}deg) scale(.2)`, opacity:1}, {transform:'translate(-50%,-50%) scale(1)', opacity:.95, offset:.35}, {transform:'translate(-50%,-50%) scale(1.12)', opacity:0}], 560)) respingo(x, y, k.cor, w / 160);
    if (k.el === 'agua') gotas(x, y, 12, AGUA, w / 260); else gotas(x, y, 8, k.cor, w / 300, 0, 'esc-fagulha');
  }
  function escudoFx(u, cor){
    arte(['vfx/neutro-escudo', cor], u.x + u.face * 30, yDe(u.z) - 150, 330, 330, [{transform:'translate(-50%,-50%) scale(.6)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:.85, offset:.18}, {transform:'translate(-50%,-50%) scale(1.02)', opacity:.55, offset:.8}, {transform:'translate(-50%,-50%) scale(1.1)', opacity:0}], 1000);
  }
  function curaFx(u){
    if (!arte(['vfx/neutro-cura', ESC_CURA], u.x, yDe(u.z) - 170, 360, 360, [{transform:'translate(-50%,-40%) scale(.7)', opacity:0}, {transform:'translate(-50%,-50%) scale(1)', opacity:1, offset:.3}, {transform:'translate(-50%,-62%) scale(1.05)', opacity:0}], 1100)) respingo(u.x, yDe(u.z) - 150, ESC_CURA, 2);
    gotas(u.x, yDe(u.z) - 60, 8, ESC_CURA, .6, 0, 'esc-fagulha');
  }
  /* flecha que cai do céu (habilidade e especial do arqueiro) */
  function flechaCai(x, z, k, mult){
    const y = yDe(z), w = 190;
    arte(['vfx/neutro-flecha', k.cor], x, y - 70, w, w * prop('vfx/neutro-flecha'), [{transform:'translate(-50%,-50%) translateY(-360px) rotate(82deg)', opacity:0}, {transform:'translate(-50%,-50%) translateY(-200px) rotate(82deg)', opacity:1, offset:.3}, {transform:'translate(-50%,-50%) translateY(0) rotate(82deg)', opacity:1}], 240, null);
    setTimeout(() => {
      if (!ESCJ || ESCJ !== J.api) return;
      faisca(x, y - 30, false, null, k.vfxImp); gotas(x, y - 20, 4, k.cor, .5, 0, 'esc-fagulha');
      inimigos.filter(e => e.vivo && e.entrando <= 0 && Math.abs(e.x - x) < 80 && Math.abs(e.z - z) < .28).forEach(e => causar(e, mult, {stun:.25, empurrao:30, energia:3}));
      som('flecha', {intervalo:40});
    }, 230);
  }
  function raio(x1, y1, x2, y2, cor, larg = 4){
    const pts = [], n = 9;
    for (let i = 0; i <= n; i++){ const t = i / n, j = i && i < n ? (Math.random() - .5) * 46 : 0; pts.push([x1 + (x2 - x1) * t + j, y1 + (y2 - y1) * t + j * .3]); }
    const minx = Math.min(x1, x2) - 40, miny = Math.min(y1, y2) - 40, w = Math.abs(x2 - x1) + 80, h = Math.abs(y2 - y1) + 80;
    const p = pts.map(q => (q[0] - minx).toFixed(1) + ',' + (q[1] - miny).toFixed(1)).join(' ');
    const d = fxDom(`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline points="${p}" fill="none" stroke="${cor}" stroke-width="${larg * 3}" stroke-linejoin="round" opacity=".45"/><polyline points="${p}" fill="none" stroke="#fff" stroke-width="${larg}" stroke-linejoin="round"/></svg>`, minx, miny, 'esc-raio', 260,
      [{opacity:1}, {opacity:.3, offset:.3}, {opacity:1, offset:.5}, {opacity:0}]);
    d.style.setProperty('--c', cor);
  }
  function respingo(x, y, cor, tam = 1){
    fxDom('', x, y, 'esc-burst', 420, [{transform:'translate(-50%,-50%) scale(.2)', opacity:1}, {transform:`translate(-50%,-50%) scale(${1.3 * tam})`, opacity:0}]).style.setProperty('--c', cor);
  }
  function faisca(x, y, big, filtro, chave = 'vfx/hades-impacto'){
    const w = big ? 220 : 150;
    arte(chave, x, y, w, w, [{transform:`translate(-50%,-50%) rotate(${Math.random() * 360}deg) scale(.4)`, opacity:1}, {transform:'translate(-50%,-50%) scale(1.15)', opacity:0}], 280, filtro);
  }
  function corte(x, y, face, big, filtro, chave = 'vfx/hades-corte'){
    if (Array.isArray(chave) && chave[0] === 'vfx/agua-corte'){ aguaCorte(x, y, face, big); return; }
    const w = big ? 420 : 300, r = (face > 0 ? -14 : 194) + Math.random() * 20 - 10;
    arte(chave, x, y, w, w / 4, [{transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(.25)`, opacity:1}, {transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(1.05)`, opacity:1, offset:.35}, {transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(1.2)`, opacity:0}], 300, filtro);
  }
  function ondaFx(x, y, face, larg, cor){
    const d = fxDom(`<svg viewBox="0 0 200 120" width="${larg}" height="${larg * .6}"><defs><linearGradient id="og${J.tempo | 0}" x1="0" x2="1"><stop offset="0" stop-color="${cor}" stop-opacity="0"/><stop offset=".6" stop-color="${cor}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path d="M10 110 Q60 10 150 18 Q190 22 196 60 Q160 40 120 52 Q70 70 40 112Z" fill="url(#og${J.tempo | 0})" opacity=".85"/><path d="M150 18 Q190 22 196 60" stroke="#fff" stroke-width="5" fill="none"/></svg>`,
      x, y, 'esc-onda', 420, [{transform:`translate(-50%,-80%) scaleX(${face}) scale(.6)`, opacity:1}, {transform:`translate(-50%,-80%) scaleX(${face}) scale(1.1)`, opacity:0}]);
    return d;
  }
  function limparMarcas(e){ if (e.marcas){ e.marcas.forEach(m => m && m.remove()); e.marcas = null; } }
  function chao(x, z, raioX, cor, ms, cls){
    const d = fxDom('', x, yDe(z), 'esc-alvo ' + (cls || ''), ms, [{opacity:.2, transform:'translate(-50%,-50%) scale(.6)'}, {opacity:1, transform:'translate(-50%,-50%) scale(1)', offset:.85}, {opacity:0, transform:'translate(-50%,-50%) scale(1.05)'}]);
    d.style.width = raioX * 2 + 'px'; d.style.height = raioX * .55 + 'px'; d.style.setProperty('--c', cor);
    return d;
  }
  function clarao(cor, ms = 260){ const c = $('escClarao'); c.style.background = cor; c.animate([{opacity:.75}, {opacity:0}], {duration:ms, easing:'ease-out'}); }
  function tremer(v){ J.tremor = Math.max(J.tremor, v); }
  function pausaImpacto(v){ J.parado = Math.max(J.parado, v); }
  function aviso(txt, ms = 1400, cls = ''){
    const a = $('escAviso'); a.className = 'esc-aviso ' + cls; a.innerHTML = txt; a.getAnimations().forEach(x => x.cancel());
    a.animate([{opacity:0, transform:'translate(-50%,-50%) scale(1.3)'}, {opacity:1, transform:'translate(-50%,-50%) scale(1)', offset:.15}, {opacity:1, offset:.8}, {opacity:0}], {duration:ms, fill:'forwards'});
  }

  /* ---------- dano ---------- */
  function causar(alvo, mult, o = {}){
    if (!alvo.vivo || alvo.inv > 0) return 0;
    const H = heroi(), contra = H.u && H.u.contra > 0, crit = contra || Math.random() < .12;
    if (contra){ mult *= 1.3; H.u.contra = Math.min(H.u.contra, .08); }   /* vale para todos do mesmo golpe e depois acaba */
    let v = H.st.atk * mult * (.9 + Math.random() * .2) * (crit ? 1.6 : 1) * (1 - (alvo.base.def || 0)) * (alvo.quebra > 0 ? 1.5 : 1);
    v = Math.max(1, Math.round(v));
    alvo.hp -= v; numero(alvo, v, crit ? 'crit' : '');
    alvo.sp.acao('dano');
    if (alvo.chefe) postura(alvo, mult, o);
    const pesado = alvo.chefe || alvo.elite || alvo.base.pesado;
    if (!pesado || o.forte){ alvo.stun = Math.max(alvo.stun, o.stun || .22); if (alvo.estado === 'preparo'){ alvo.estado = 'andar'; alvo.pulo = 0; if (alvo.marca){ alvo.marca.remove(); alvo.marca = null; } limparMarcas(alvo); } }
    alvo.vx += (o.empurrao || 60) * (alvo.x >= H.u.x ? 1 : -1) * (alvo.chefe || alvo.papel === 'general' || alvo.elite ? .04 : alvo.base.pesado ? .2 : .55)   /* v0.60: recuo menor; quase nenhum em chefe, general e subchefe */;
    H.energia = Math.min(100, H.energia + (o.energia != null ? o.energia : 6));
    if (alvo.hp <= 0) morrer(alvo);
    return v;
  }
  /* v0.14: postura do guardião (como no 3D) — acertos enchem a barra dourada, que esvazia se o herói para de bater;
     cheia, ele cambaleia por 3 s, perde o golpe que preparava e sofre 50% a mais (números provisórios) */
  function postura(e, mult, o){
    if (e.quebra > 0 || !e.vivo) return;
    e.post = (e.post || 0) + mult * 4.5 * (o.forte ? 1.6 : 1); e.postT = 1.6;
    if (e.post < 100) return;
    e.post = 0; e.quebra = 3; e.stun = Math.max(e.stun, 3); J.quebras = (J.quebras || 0) + 1;
    if (e.estado === 'preparo'){ e.estado = 'andar'; e.pulo = 0; if (e.marca){ e.marca.remove(); e.marca = null; } limparMarcas(e); }
    e.el.classList.add('quebrado');
    aviso(`<small>${e.base.n || ''}</small>Postura quebrada!`, 1300, 'quebra');
    tremer(12); pausaImpacto(.1); som('metal'); respingo(e.x, yDe(e.z) - e.alt * .6, '#ffd27a', 1.6);
  }
  function posturaTempo(e, dt){
    if (e.quebra > 0){ e.quebra -= dt; if (e.quebra <= 0) e.el.classList.remove('quebrado'); return; }
    e.postT = (e.postT || 0) - dt; if (e.postT <= 0 && e.post > 0) e.post = Math.max(0, e.post - 9 * dt);
  }
  function morrer(e){
    e.vivo = false; e.estado = 'morto'; e.t = 0; J.abates++; if (e.sp) e.sp.acao('derrota');   /* v0.17.1: desaba antes de sumir */
    SOM.ataque('monstro:' + e.tipo, 'morte', {intervalo:60}); if (e.chefe) som('pesado');
    const y = yDe(e.z) - e.alt * .5;
    respingo(e.x, y, e.chefe ? '#ffd27a' : '#c9b8ff', e.chefe ? 2.4 : 1.2);
    const ouro = e.ouroV != null ? e.ouroV : Math.round((e.chefe ? 400 : 25) * (1 + .15 * templo)); J.ouro += ouro;
    if (modo && modo.morreu) modo.morreu(ctx, e);
    for (let i = 0; i < (e.chefe ? 10 : 3); i++){
      const d = fxDom('', e.x + (Math.random() * 60 - 30), y, 'esc-moeda', 700 + i * 30,
        [{transform:'translate(0,0)', opacity:1}, {transform:`translate(${Math.random() * 80 - 40}px,${-60 - Math.random() * 40}px)`, opacity:1, offset:.4}, {transform:`translate(${(J.cam + 120 - e.x)}px,${-y + 40}px) scale(.4)`, opacity:0}]);
    }
    if (Math.random() < .5) som('moeda', {intervalo:120});
    if (e.chefe){ J.lento = .3; setTimeout(() => { J.lento = 1; }, 900); clarao('rgba(255,240,200,.9)', 600); }
  }
  function sofrer(mult, fonte, o = {}){
    const H = heroi(); if (!H || !H.vivo) return;
    const u = H.u; if (!u || u.inv > 0 || J.fase === 'vitoria') return;
    const v = Math.max(1, Math.round(fonte.atk * mult * (.9 + Math.random() * .2) * (H.escudo > 0 ? .5 : 1)));   /* Investida do Escudo: metade do dano */
    H.hp -= v; numero(u, v, 'heroi');
    if (H.escudo > 0) som('escudo', {intervalo:150});
    H.energia = Math.min(100, H.energia + 4);
    u.sp.acao('dano'); som('dano', {intervalo:80}); tremer(o.forte ? 14 : 5);
    if (o.forte){ u.estado = 'dano'; u.t = 0; u.vx = (u.x >= fonte.x ? 1 : -1) * 320; }
    if (H.hp <= 0){ H.hp = 0; H.vivo = false; J.quedas++; u.estado = 'morto'; u.t = 0; som('morte'); u.sp.acao('derrota'); }
    hudTime();
  }

  /* ---------- ações do herói ---------- */
  function alvoMaisPerto(u, alcance, frente){
    let m = null, md = 1e9;
    inimigos.forEach(e => { if (!e.vivo || e.entrando > 0) return; const dx = (e.x - u.x) * u.face; if (frente && dx < -40) return; const d = Math.abs(e.x - u.x) + Math.abs(e.z - u.z) * 300; if (Math.abs(e.x - u.x) <= alcance && d < md){ md = d; m = e; } });
    return m;
  }
  function noAlcance(u, alcance, zTol = .2){
    return inimigos.filter(e => e.vivo && e.entrando <= 0 && (e.x - u.x) * u.face > -50 && (e.x - u.x) * u.face < alcance && Math.abs(e.z - u.z) < zTol + (e.chefe ? .15 : 0));
  }
  function golpear(H){
    const u = H.u, k = H.kit, passo = u.combo, mult = k.combo[passo], forte = passo === 2;
    const y = yDe(u.z) - 150;
    if (k.tipo === 'corpo' || k.tipo === 'onda') desfazerOrbes(u, k.alcance * 1.15);
    if (k.tipo === 'corpo'){
      const alvos = noAlcance(u, k.alcance * (forte ? 1.25 : 1));
      corte(u.x + u.face * 120, y, u.face, forte, null, k.vfxCorte);
      if (alvos.length) SOM.ataque('heroi:' + H.cid, forte ? 'forte' : 'acerto', {intervalo:50});   /* v0.11.1: som próprio de cada herói */
      alvos.forEach(e => { causar(e, mult, {empurrao:forte ? 200 : 70, stun:forte ? .5 : .22}); if (k.generico) impactoEl(e, k, forte); else faisca(e.x, yDe(e.z) - e.alt * .5 - (e.voa ? e.voo : 0), forte); });
      if (alvos.length){ pausaImpacto(forte ? .07 : .04); tremer(forte ? 9 : 3); }
    } else if (k.tipo === 'flecha'){   /* arqueiro: flecha pintada (3 que atravessam no golpe forte) */
      const n = forte ? 3 : 1;
      for (let i = 0; i < n; i++) setTimeout(() => { if (!H.u) return;
        projetil({tipo:'flecha', x:H.u.x + H.u.face * 70, z:Math.max(0, Math.min(1, H.u.z + (i - (n - 1) / 2) * .07)), vx:H.u.face * 1500, vida:.5, mult:forte ? mult * .6 : mult, cor:k.cor, kit:k, alt:150, perfura:forte}); SOM.ataque('heroi:' + H.cid, 'disparo', {intervalo:40}); }, i * 70);
    } else if (k.tipo === 'orbe'){   /* mago/curandeiro: esfera do elemento; a 3ª explode em área */
      projetil({tipo:'orbe', x:u.x + u.face * 90, z:u.z, vx:u.face * 950, vida:.7, mult, cor:k.cor, kit:k, alt:160, area:forte ? 180 : 0});
      SOM.ataque('heroi:' + H.cid, 'disparo', {intervalo:60});
    } else if (k.tipo === 'raio'){
      const n = forte ? 3 : 1, usados = new Set();
      for (let i = 0; i < n; i++){
        const e = inimigos.filter(x => x.vivo && x.entrando <= 0 && !usados.has(x) && (x.x - u.x) * u.face > -30 && Math.abs(x.x - u.x) < k.alcance).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x))[0];
        if (!e) break; usados.add(e);
        const ey = yDe(e.z) - e.alt * .5 - (e.voa ? e.voo : 0);
        raio(u.x + u.face * 110, y - 60, e.x, ey, k.cor, forte ? 5 : 3.5);
        causar(e, mult, {empurrao:forte ? 140 : 50});
        respingo(e.x, ey, k.cor, .8); faisca(e.x, ey, forte, 'hue-rotate(185deg) saturate(1.4)');
      }
      som(usados.size ? 'trovao' : 'magia', {intervalo:90});
      if (usados.size) pausaImpacto(.035);
    } else {   /* onda (Poseidon): estocada do tridente com lâmina d'água pintada, respingos e gotas */
      const alvos = noAlcance(u, k.alcance * (forte ? 1.2 : 1), .24);
      aguaCorte(u.x + u.face * 150, yDe(u.z) - 135, u.face, forte);
      SOM.ataque('heroi:poseidon', alvos.length ? (forte ? 'forte' : 'acerto') : 'golpe', {intervalo:60});
      alvos.forEach(e => { causar(e, mult, {empurrao:forte ? 260 : 90, stun:forte ? .5 : .22}); aguaImpacto(e.x, yDe(e.z) - e.alt * .5 - (e.voa ? e.voo : 0), forte ? 1.1 : .8); });
      if (forte) projetil({x:u.x + u.face * 120, z:u.z, vx:u.face * 760, vida:.55, mult:.9, cor:k.cor, tipo:'onda'});
      if (alvos.length){ pausaImpacto(forte ? .06 : .04); tremer(forte ? 7 : 3); }
    }
  }
  function habilidade(H){
    const u = H.u, k = H.kit;
    H.cdHab = k.hab.cd; u.estado = 'hab'; u.t = 0; pose(u, 'habilidade');
    aviso(`<small>${C(H.cid).n}</small>${k.hab.n}`, 900, 'hab'); SOM.ataque('heroi:' + H.cid, 'ativa');
    setTimeout(() => {
      if (!ESCJ || ESCJ !== J.api || !H.u) return;
      if (H.cid === 'hades'){
        som('sombra');
        const alvos = inimigos.filter(e => e.vivo && e.entrando <= 0 && Math.abs(e.x - u.x) < 460 && Math.abs(e.z - u.z) < .45);
        alvos.forEach(e => {
          raio(u.x + u.face * 40, yDe(u.z) - 140, e.x, yDe(e.z) - e.alt * .5, '#c51f36', 3);
          e.x += (u.x + u.face * 120 - e.x) * .7; e.z += (u.z - e.z) * .6;
          causar(e, 2.2, {stun:1.2, forte:true, empurrao:10});
        });
        arte('vfx/hades-selo-julgamento', u.x + u.face * 160, yDe(u.z), 520, 520, [{transform:'translate(-50%,-50%) scale(.3) scaleY(.4) rotate(0deg)', opacity:0}, {transform:'translate(-50%,-50%) scale(1) scaleY(.4) rotate(40deg)', opacity:1, offset:.3}, {transform:'translate(-50%,-50%) scale(1.1) scaleY(.4) rotate(70deg)', opacity:0}], 900);
        tremer(10); pausaImpacto(.06);
      } else if (H.cid === 'zeus'){
        som('trovao');
        [180, 340, 500].forEach((d, i) => setTimeout(() => {
          if (!H.u) return;
          const x = H.u.x + H.u.face * d, z = H.u.z;
          raio(x + 30, -40, x, yDe(z) - 10, k.cor, 6); respingo(x, yDe(z) - 20, k.cor, 1.6);
          inimigos.filter(e => e.vivo && Math.abs(e.x - x) < 120 && Math.abs(e.z - z) < .35).forEach(e => causar(e, 2, {stun:.6, forte:true}));
          clarao('rgba(200,240,255,.5)', 180); tremer(7);
        }, i * 110));
      } else if (H.cid === 'poseidon'){
        som('agua'); som('pesado', {intervalo:0});
        redemoinho(u.x + u.face * 60, u.z, 420, 1000);
        gotas(u.x + u.face * 90, yDe(u.z) - 60, 14, AGUA, 1.3, u.face);
        projetil({x:u.x + u.face * 80, z:u.z, vx:u.face * 820, vida:.9, mult:2.4, cor:k.cor, tipo:'onda', grande:true, empurrao:200});
        tremer(6);
      } else habGenerica(H);
      if (H.u && H.u.estado === 'hab'){ H.u.estado = 'livre'; pose(H.u, 'idle'); }
    }, 300);
  }
  /* habilidade de quem não é um dos 3 deuses: depende da classe; efeitos e som do elemento */
  function habGenerica(H){
    const u = H.u, k = H.kit, id = k.hab.id, vivos = () => inimigos.filter(e => e.vivo && e.entrando <= 0);
    if (id === 'investida'){   /* tanque: avança com o escudo, atordoa quem estiver no caminho e reduz o dano por 2,5 s */
      som('escudo'); som(k.somEl, {intervalo:0});
      escudoFx(u, k.cor); H.escudo = 2.5;
      const x0 = u.x;
      vivos().filter(e => (e.x - x0) * u.face > -40 && (e.x - x0) * u.face < 400 && Math.abs(e.z - u.z) < .32).forEach(e => { causar(e, 1.8, {stun:1.1, forte:true, empurrao:280}); impactoEl(e, k, true); });
      u.estado = 'esq'; u.t = 0; u.inv = .35; u.vx = u.face * 1150; pose(u, 'avanco'); fantasma(u);
      tremer(9); pausaImpacto(.05);
    } else if (id === 'giro'){   /* guerreiro: dois giros que acertam dos dois lados */
      [0, 210].forEach((d, i) => setTimeout(() => { const v = H.u; if (!v || !ESCJ || ESCJ !== J.api) return;
        corte(v.x + 90, yDe(v.z) - 140, 1, true, null, k.vfxCorte); corte(v.x - 90, yDe(v.z) - 140, -1, true, null, k.vfxCorte);
        const alvos = vivos().filter(e => Math.abs(e.x - v.x) < 310 && Math.abs(e.z - v.z) < .38);
        alvos.forEach(e => { causar(e, 1.4, {stun:.4, forte:i === 1, empurrao:150}); impactoEl(e, k, i === 1); });
        som('corte'); if (i){ som(k.somEl); tremer(8); pausaImpacto(.05); } }, d));
    } else if (id === 'passo'){   /* assassino: some e reaparece atrás do alvo com 3 golpes */
      const alvo = alvoMaisPerto(u, 680, false);
      som('esquiva'); fantasma(u);
      if (alvo){ const lado = alvo.x >= u.x ? 1 : -1; u.x = alvo.x + lado * 115; u.z = alvo.z; u.face = -lado; u.sp.virar(u.face < 0); gotas(u.x, yDe(u.z) - 120, 8, k.cor, .7, 0, 'esc-fagulha'); }
      [80, 190, 300].forEach((d, i) => setTimeout(() => { const v = H.u; if (!v || !alvo || !alvo.vivo || !ESCJ || ESCJ !== J.api) return;
        corte(alvo.x, yDe(alvo.z) - alvo.alt * .5, v.face, i === 2, null, k.vfxCorte);
        causar(alvo, i === 2 ? 1.7 : 1, {stun:.5, forte:i === 2, empurrao:i === 2 ? 220 : 40}); impactoEl(alvo, k, i === 2);
        som('corte'); if (i === 2){ som(k.somEl); pausaImpacto(.06); tremer(7); } }, d));
    } else if (id === 'chuva'){   /* arqueiro: chuva de flechas na área do inimigo mais perto */
      const a = alvoMaisPerto(u, 760, true), cx = a ? a.x : u.x + u.face * 320, cz = a ? a.z : u.z;
      chao(cx, cz, 170, k.cor, 800); som('flecha');
      for (let i = 0; i < 10; i++) setTimeout(() => { if (ESCJ === J.api) flechaCai(cx + (Math.random() - .5) * 320, Math.max(0, Math.min(1, cz + (Math.random() - .5) * .3)), k, .65); }, 120 + i * 60);
    } else if (id === 'explosao'){   /* mago: explosão do elemento sobre o grupo mais próximo */
      const a = alvoMaisPerto(u, 700, true), cx = a ? a.x : u.x + u.face * 300, cz = a ? a.z : u.z;
      chao(cx, cz, 210, k.cor, 380); som('magia');
      setTimeout(() => { if (!ESCJ || ESCJ !== J.api) return;
        explosao(cx, yDe(cz) - 100, 400, k);
        vivos().filter(e => Math.abs(e.x - cx) < 220 && Math.abs(e.z - cz) < .4).forEach(e => causar(e, 2.3, {stun:.6, forte:true, empurrao:220}));
        som('explosao'); som(k.somEl, {intervalo:0}); tremer(10); pausaImpacto(.05); }, 320);
    } else if (id === 'bencao'){   /* curandeiro: cura a equipe (quem está em campo 30%, reserva 15%) e repele quem está perto */
      curaFx(u); som('cura');
      herois.forEach((X, i) => { if (!X.vivo) return; const c = Math.round(X.max * (i === ativo ? .3 : .15)); X.hp = Math.min(X.max, X.hp + c); if (i === ativo) numero(u, c, 'cura'); });
      vivos().filter(e => Math.abs(e.x - u.x) < 260 && Math.abs(e.z - u.z) < .4).forEach(e => causar(e, 1.1, {stun:.5, empurrao:240}));
      hudTime();
    }
  }
  function especial(H){
    const u = H.u, k = H.kit, art = C(H.cid).art;
    H.energia = 0; u.estado = 'esp'; u.t = 0; u.inv = 2; pose(u, 'habilidade');
    const pula = especialSemAnimacao();   /* v0.12: opção "pular animação do especial" (o golpe continua igual) */
    J.parado = pula ? .18 : 1.05; som('especial'); SOM.ataque('heroi:' + H.cid, 'especial'); SOM.falar(H.cid, {atraso:.12});
    const el = $('escCut'); el.className = 'cutin ci-hero ci-ilustrada' + (pula ? ' ci-pulado' : '');
    el.style.setProperty('--ec', k.cor);
    /* sem ilustração própria do especial: a figura pintada do herói em close sobre uma faixa da cor do elemento */
    const splash = SP2D.temEspecial(art) ? `<div class="ci-splash r-${art}"></div>` : `<div class="ci-splash ci-ret" style="--ci:url(${ASSETS_IMG[SPRITES_2D[art].poses.idle.k]})"></div>`;
    el.innerHTML = `${splash}<div class="ci-txt"><small>${C(H.cid).n}</small><b>${k.esp}</b></div>`;
    if (pula){ el.innerHTML = ''; aviso(`<small>${C(H.cid).n}</small>${k.esp}`, 900); } else { void el.offsetWidth; el.classList.add('on'); }
    setTimeout(() => {
      el.classList.remove('on');
      if (!ESCJ || ESCJ !== J.api || !H.u) return;
      pose(H.u, 'impacto'); som(k.somEsp); som('pesado');
      const tela = inimigos.filter(e => e.vivo && e.x > J.cam - 40 && e.x < J.cam + vw + 40);
      if (H.cid === 'hades'){
        arte('vfx/hades-selo-julgamento', J.cam + vw * .62, yDe(.5), vw * .7, vw * .7, [{transform:'translate(-50%,-50%) scale(.2) scaleY(.38) rotate(0deg)', opacity:0}, {transform:'translate(-50%,-50%) scale(1) scaleY(.38) rotate(30deg)', opacity:1, offset:.25}, {transform:'translate(-50%,-50%) scale(1.08) scaleY(.38) rotate(70deg)', opacity:0}], 1300);
        tela.forEach((e, i) => setTimeout(() => { corte(e.x, yDe(e.z) - e.alt * .5, 1, true); causar(e, 6, {stun:.8, forte:true, energia:0}); }, 120 + i * 60));
        clarao('rgba(197,31,54,.55)', 500);
      } else if (H.cid === 'zeus'){
        tela.forEach((e, i) => setTimeout(() => { raio(e.x + 40, -60, e.x, yDe(e.z) - 20, k.cor, 7); respingo(e.x, yDe(e.z) - e.alt * .4, k.cor, 2); causar(e, 5.5, {stun:.8, forte:true, energia:0}); }, i * 80));
        clarao('rgba(230,248,255,.85)', 420);
      } else if (H.cid === 'poseidon'){   /* maremoto pintado atravessa a tela da esquerda para a direita */
        const w = vw * 1.05, h = w * prop('vfx/agua-mare'), base = yDe(1) + 30;
        const kf = [{transform:'translate(-100%,-100%) scale(.9)', opacity:0}, {transform:`translate(${vw * .1 - w * .5}px,-100%) scale(1)`, opacity:1, offset:.2}, {transform:`translate(${vw * 1.15 - w * .6}px,-100%) scale(1.04)`, opacity:1, offset:.8}, {transform:`translate(${vw * 1.4 - w * .5}px,-100%) scale(1.06)`, opacity:0}];
        const m = arte('vfx/agua-mare', J.cam, base, w, h, kf, 1250, null);
        if (m) m.classList.add('esc-mare'); else fxDom(`<svg viewBox="0 0 400 240" width="${vw * .9}" height="${vw * .5}"><path d="M0 240 L0 140 Q80 40 200 30 Q330 20 380 90 Q340 70 300 80 Q360 120 400 140 L400 240Z" fill="#2aa8b8" opacity=".85"/></svg>`, J.cam - vw * .4, base, 'esc-mare', 1100, [{transform:'translate(0,-100%)', opacity:.95}, {transform:`translate(${vw * 1.4}px,-100%)`, opacity:0}]);
        redemoinho(J.cam + vw * .5, .55, vw * .7, 1300);
        for (let i = 0; i < 6; i++) setTimeout(() => gotas(J.cam + vw * (.15 + i * .15) + (Math.random() - .5) * 120, yDe(.6) - 120 - Math.random() * 160, 6, AGUA, 1.4), 150 + i * 140);
        tela.forEach(e => setTimeout(() => { aguaImpacto(e.x, yDe(e.z) - e.alt * .45, 1.5); causar(e, 5, {stun:.9, forte:true, empurrao:320, energia:0}); }, 260 + Math.max(0, (e.x - J.cam) / vw) * 760));
        clarao('rgba(120,230,225,.42)', 650); som('agua', {intervalo:0});
      } else {   /* demais heróis: especial do elemento (arqueiro: chuva sobre cada inimigo; curandeiro: cura a equipe) */
        const id = k.hab.id, mult = id === 'bencao' ? 3.5 : 5.5;
        if (id === 'chuva') tela.forEach((e, i) => { for (let j = 0; j < 3; j++) setTimeout(() => { if (ESCJ === J.api) flechaCai(e.x + (Math.random() - .5) * 70, e.z, k, mult / 3); }, i * 70 + j * 110); });
        else {
          explosao(J.cam + vw * .58, yDe(.5) - 130, Math.min(900, vw * .62), k);
          tela.forEach((e, i) => setTimeout(() => { explosao(e.x, yDe(e.z) - e.alt * .5, 280, k); causar(e, mult, {stun:.8, forte:true, energia:0, empurrao:240}); }, 160 + i * 75));
        }
        if (id === 'bencao'){ herois.forEach(X => { if (X.vivo) X.hp = Math.min(X.max, X.hp + X.max * .5); }); if (H.u) curaFx(H.u); som('cura'); hudTime(); }
        const m = /^#(..)(..)(..)$/.exec(k.cor) || [0, 'ff', 'ff', 'ff'];
        clarao(`rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},.5)`, 520); som('explosao');
      }
      tremer(18);
      setTimeout(() => { if (H.u){ H.u.estado = 'livre'; pose(H.u, 'idle'); } }, 450);
    }, pula ? 180 : 1050);
  }
  /* v0.14: esquiva perfeita — esquivar no último instante de um golpe que acertaria (ou com um orbe colado)
     deixa os inimigos lentos e o próximo golpe sai crítico (números provisórios) */
  function durPrep(e){ const b = e.base, g = e.golpe; return g === 'esmagar' || g === 'olhar' || g === 'cabecas' ? b.prep * 1.5 : g === 'salto' || g === 'investida' ? b.prep * 1.4 : g === 'brasas' ? b.prep * 1.6 : b.prep; }
  function acertaria(e, h){
    const b = e.base, dz = Math.abs(h.z - e.z), fx = (h.x - e.x) * e.face;
    if (e.golpe === 'esmagar') return Math.abs(h.x - e.alvoX) < 240 && Math.abs(h.z - e.alvoZ) < .37;
    if (e.golpe === 'salto') return Math.abs(h.x - e.alvoX) < 155 && Math.abs(h.z - e.alvoZ) < .3;
    if (e.golpe === 'pisao') return Math.abs(h.x - e.x) < 230 && dz < .35;
    if (e.golpe === 'orbe') return false;
    if (e.golpe === 'bote') return fx > -60 && fx < b.alcance + 150 && dz < .25;
    return Math.abs(h.x - e.x) < b.alcance + 70 && fx > -30 && dz < (e.chefe ? .35 : .25);
  }
  /* o golpe esquivado (e o orbe colado) não acerta mais: com a câmera lenta ele chegaria depois da invencibilidade */
  function ameacaIminente(u, janela = .34){
    const g = inimigos.filter(e => e.vivo && e.estado === 'preparo' && durPrep(e) - e.t < janela && acertaria(e, u)),
      o = J.projI.filter(p => p.vida > 0 && Math.abs(p.z - u.z) < .25 && (u.x - p.x) * Math.sign(p.vx) > -20 && (u.x - p.x) * Math.sign(p.vx) < 130);
    return g.length || o.length ? {g, o} : null;
  }
  function esquivaPerfeita(H, am){
    const u = H.u; J.lentoI = .9; J.perfeitas++; u.contra = 2.5; u.inv = .55;
    am.g.forEach(e => { e.esquivado = true; }); am.o.forEach(p => { p.esquivado = true; });
    H.energia = Math.min(100, H.energia + 15);
    aviso('Esquiva perfeita', 900, 'perfeita'); som('magia', {intervalo:200});
    scr.classList.add('lento'); clarao('rgba(120,240,225,.35)', 380);
    respingo(u.x, yDe(u.z) - 90, '#7ff0e0', 1.1);
  }
  function esquivar(H, dir){
    const u = H.u, am = ameacaIminente(u);
    u.estado = 'esq'; u.t = 0; u.inv = .34; u.cdEsq = .75; u.saida = false;
    if (am) esquivaPerfeita(H, am);
    u.vx = (dir || -u.face) * 900; som('esquiva');
    pose(u, 'avanco'); u.sp.virar((dir || -u.face) < 0);
    fantasma(u);
  }
  function fantasma(u){
    const cv = u.el.querySelector('canvas'); if (!cv.width) return;
    const g = document.createElement('canvas'); g.width = cv.width; g.height = cv.height; g.getContext('2d').drawImage(cv, 0, 0);
    g.className = 'esc-fantasma'; g.style.cssText = cv.style.cssText;
    const w = document.createElement('div'); w.className = 'esc-u'; w.style.transform = u.el.style.transform; w.style.zIndex = +u.el.style.zIndex - 1; w.appendChild(g);
    mundo.appendChild(w); w.animate([{opacity:.6}, {opacity:0}], {duration:300}).finished.then(() => w.remove());
  }
  function efeitoEntrada(H){
    const u = H.u; som('esquiva'); fantasma(u);
    respingo(u.x, yDe(u.z) - 140, H.kit.cor, 1.6);
    setTimeout(() => { if (H.u) noAlcance(H.u, 300, .35).forEach(e => causar(e, 1.2, {empurrao:180})); }, 120);
  }
  function trocar(i){
    const H = heroi();
    if (i === ativo || !herois[i] || !herois[i].vivo || cdTroca > 0 || (H.u && ['esp', 'hab'].includes(H.u.estado))) return;
    const x = H.u ? H.u.x : J.cam + 200, z = H.u ? H.u.z : .5;
    cdTroca = 2.5;
    entrarHeroi(i, x, z, true);
    aviso(`<small>Entrou em campo</small>${C(herois[i].cid).n}`, 800, 'troca');
  }
  /* projéteis: onda (Poseidon), flecha e esfera, com arte pintada; o SVG antigo só aparece se a arte faltar */
  function projetil(p){
    p.atingidos = new Set(); p.alt = p.alt || 30;
    const s = p.vx < 0 ? -1 : 1, img = (k, cor) => { const src = typeof vfxSrc === 'function' && vfxSrc(k, cor); return src ? `<img src="${src}" alt="">` : ''; };
    let html = '', w = 0, h = 0, cls = 'esc-proj ' + (p.tipo || 'onda');
    if (p.tipo === 'flecha'){ w = 280; h = w * prop('vfx/neutro-flecha') * 1.4; html = img('vfx/neutro-flecha', p.cor); }
    else if (p.tipo === 'orbe'){ w = h = p.area ? 150 : 115; html = img('vfx/neutro-explosao', p.cor); }
    else { w = p.grande ? 430 : 280; h = w * prop('vfx/agua-onda'); html = img('vfx/agua-onda'); p.agua = true; }
    if (!html){ html = `<svg viewBox="0 0 200 120" width="${p.grande ? 260 : 180}" height="${p.grande ? 156 : 108}"><path d="M10 110 Q60 10 150 18 Q190 22 196 60 Q160 40 120 52 Q70 70 40 112Z" fill="${p.cor}" opacity=".8"/><path d="M150 18 Q190 22 196 60" stroke="#fff" stroke-width="6" fill="none"/></svg>`; w = h = 0; cls += ' svg'; }
    p.el = fxDom(html, p.x, yDe(p.z) - p.alt, cls, p.vida * 1000, [{opacity:0}, {opacity:1, offset:.12}, {opacity:1, offset:.8}, {opacity:0}], 'linear');
    if (w){ p.el.style.width = w + 'px'; p.el.style.height = h + 'px'; }
    p.el.style.setProperty('--s', s);
    p.el.style.zIndex = 100 + Math.round(p.z * 300) + 1;
    J.proj.push(p);
  }
  function projetilAcertou(p, e){
    const ey = yDe(e.z) - e.alt * .5 - (e.voa ? e.voo : 0);
    if (p.tipo === 'flecha'){ causar(e, p.mult, {empurrao:70, stun:.25}); impactoEl(e, p.kit, false); }
    else if (p.tipo === 'orbe'){
      const k = p.kit; causar(e, p.mult, {empurrao:p.area ? 200 : 90, stun:.35});
      explosao(e.x, ey, p.area ? 300 : 170, k); som(k.somEl, {intervalo:90});
      if (p.area) inimigos.filter(o => o !== e && o.vivo && Math.abs(o.x - e.x) < p.area && Math.abs(o.z - e.z) < .35).forEach(o => causar(o, p.mult * .7, {empurrao:180, stun:.35}));
    } else { causar(e, p.mult, {empurrao:p.empurrao || 120, stun:.4}); aguaImpacto(e.x, ey, p.grande ? 1.2 : .9); }
  }

  /* ---------- entrada do jogador ---------- */
  const tecla = {}, toque = {mx:0, mz:0, ativo:false}, apertos = {};
  const onKey = e => {
    if (!ESCJ || J.acabou) return;
    const d = e.type === 'keydown', c = e.code;
    if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c)){ tecla[c] = d; e.preventDefault(); }
    if(c==='KeyJ')tecla.KeyJ=d;
    if (!d || e.repeat) return;
    const m = {KeyJ:'atk', KeyK:'hab', KeyU:'esp', Space:'esq', ShiftLeft:'esq', ShiftRight:'esq'}[c];
    if (m){ apertos[m] = true; e.preventDefault(); }
    if (c === 'KeyT') J.api.alternarAuto();
    if (c === 'Escape') escSair();
    if (/^Digit[1-3]$/.test(c)) trocar(+c.slice(5) - 1);
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  /* v0.80: PC — tecla liga a barra do PC; toque volta ao celular; clique esquerdo ataca e o direito esquiva */
  const ESC_TECLAS_PC = ['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyU','Space','ShiftLeft','KeyT'];
  const modoPC = pc => { scr.classList.toggle('pc', pc); if (pc) scr.classList.remove('toque'); };
  const onTeclaPC = e => { if (!scr.classList.contains('pc') && ESC_TECLAS_PC.includes(e.code)) modoPC(true); };
  addEventListener('keydown', onTeclaPC, true);
  const palcoPC = $('escPalco');
  if (palcoPC){
    palcoPC.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen'){ if (scr.classList.contains('pc')){ scr.classList.remove('pc'); scr.classList.add('toque'); } return; }
      if (e.pointerType !== 'mouse') return;
      if (!scr.classList.contains('pc')) modoPC(true);
      const m = {0:'atk', 2:'esq'}[e.button]; if (!m || J.pausado || J.acabou) return;
      e.preventDefault(); apertos[m] = true;
    });
    palcoPC.addEventListener('contextmenu', e => e.preventDefault());
  }
  scr.querySelectorAll('.esc-b').forEach(b=>{
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();if(J.pausado||J.acabou)return;
      apertos[b.dataset.b]=true;b.classList.add('ap');
      if(b.dataset.b==='atk'){toque.ataque=e.pointerId;b.setPointerCapture(e.pointerId);}
    });
    const soltar=e=>{if(e.pointerId===toque.ataque)toque.ataque=null;b.classList.remove('ap');};
    for(const k of ['pointerup','pointercancel','lostpointercapture','pointerleave'])b.addEventListener(k,soltar);
  });
  const joy = $('escJoy'), jb = joy.firstElementChild;
  let joyId = null;
  const joyMove = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const m = Math.hypot(dx, dy); if (m > 1){ dx /= m; dy /= m; }
    toque.mx = Math.abs(dx) > .15 ? dx : 0; toque.mz = Math.abs(dy) > .2 ? dy : 0; jb.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; };
  joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); toque.ativo = true; joyMove(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  const joyFim = e => { if (e.pointerId !== joyId) return; joyId = null; toque.mx = toque.mz = 0; toque.ativo = false; jb.style.transform = ''; };
  const soltarControles = () => {
    for (const k of Object.keys(tecla)) delete tecla[k];
    for (const k of Object.keys(apertos)) delete apertos[k];
    toque.ataque=null;scr.querySelectorAll('.esc-b.ap').forEach(b=>b.classList.remove('ap'));joyFim({pointerId:joyId});
  };
  addEventListener('blur', soltarControles);
  joy.addEventListener('pointerup', joyFim); joy.addEventListener('pointercancel', joyFim); joy.addEventListener('lostpointercapture', joyFim);

  /* ---------- HUD ---------- */
  function hudTime(){
    $('escTime').innerHTML = herois.map((H, i) => `<button class="esc-ret ${i === ativo ? 'ativo' : ''} ${H.vivo ? '' : 'caiu'}" style="--ec:${H.kit.cor}" onclick="ESCJ&&ESCJ.trocar(${i})" title="${C(H.cid).n} (${i + 1})">
      <div class="esc-ret-f">${SP2D.rostoHTML(C(H.cid).art)}</div><div class="esc-ret-b"><b>${C(H.cid).n}</b><div class="hp"><i style="width:${H.hp / H.max * 100}%"></i></div><div class="en"><i style="width:${H.energia}%"></i></div></div></button>`).join('');
    const H = heroi(); $('escHabN').textContent = H.kit.hab.n; $('escHabN').classList.toggle('longo', H.kit.hab.n.length > 13);
    escIcones(H);
  }
  /* v0.16.1 (PDF §03/§07): botões com arte pintada — Atacar = ataque básico da classe, Habilidade = a do herói
     (os 3 deuses têm a sua), Especial = rosto do herói no halo do elemento, Esquiva = vulto. O texto continua. */
  function escIcones(H){
    const c = C(H.cid), arte = (id, nome) => { const im = $(id), src = typeof habArte === 'function' ? habArte(nome) : null;
      if (src){ if (im.getAttribute('src') !== src) im.src = src; } else im.removeAttribute('src'); };
    arte('escIcAtk', 'basico-' + c.cls); arte('escIcEsq', 'esquiva');
    arte('escIcHab', ESC_KITS[H.cid] ? 'hab-' + H.cid : 'ativa-' + c.cls);
    const esp = $('escIcEsp'), rosto = typeof habRosto === 'function' && habRosto(H.cid);
    esp.className = 'esc-bi' + (rosto ? ' sp2d-rosto r-' + c.art : ''); esp.parentNode.style.setProperty('--ec', H.kit.cor);
    if (!rosto){ const src = typeof habArte === 'function' && habArte('especial'); esp.style.backgroundImage = src ? `url(${src})` : ''; esp.style.backgroundSize = 'cover'; }
    else esp.style.backgroundImage = esp.style.backgroundSize = '';
    scr.querySelectorAll('.esc-b').forEach(b => b.classList.toggle('ic', !!(b.querySelector('img[src]') || b.querySelector('.sp2d-rosto') || (b.querySelector('div.esc-bi') || {style:{}}).style.backgroundImage)));
  }
  function hudProg(){
    if (modo){ modo.hud(ctx); return; }
    const n = ondasDef.length;
    $('escProg').innerHTML = ondasDef.map((o, i) => `<i class="${i < J.onda || (i === J.onda && J.fase === 'onda' ? 'x' : '') ? (i < J.onda ? 'ok' : 'agora') : ''}"></i>`).join('') + `<i class="chefe ${J.fase === 'chefe' ? 'agora' : J.fase === 'vitoria' ? 'ok' : ''}">☠</i>`;
  }
  let hudT = 0;
  function hudQuadro(dt){
    hudT -= dt; if (hudT > 0) return; hudT = .12;
    const H = heroi();
    scr.querySelectorAll('.esc-ret').forEach((b, i) => { const X = herois[i]; b.querySelector('.hp i').style.width = Math.max(0, X.hp / X.max * 100) + '%'; b.querySelector('.en i').style.width = X.energia + '%'; b.classList.toggle('caiu', !X.vivo); b.classList.toggle('pronto', X.vivo && i !== ativo && cdTroca <= 0); });
    $('escHabCd').style.setProperty('--p', H.cdHab > 0 ? H.cdHab / H.kit.hab.cd : 0);
    $('escEspEn').style.setProperty('--p', H.energia / 100);
    scr.querySelector('.esc-b.esp').classList.toggle('cheio', H.energia >= 100);
    scr.querySelector('.esc-b.hab').classList.toggle('pronto', H.cdHab <= 0);
    $('escAuto').classList.toggle('on', J.auto);
    const m = Math.floor(J.tempo / 60), sec = Math.floor(J.tempo % 60);
    const rel = `${m}:${String(sec).padStart(2, '0')} · ${J.abates} ${plural(J.abates, 'abate', 'abates')}`; if (J.relTxt !== rel){ J.relTxt = rel; $('escRel').textContent = rel; }
    if (modo && modo.quadro) modo.quadro(ctx);
    if (J.chefe){ const C2 = J.chefe; $('escChefeHp').style.width = Math.max(0, C2.hp / C2.max * 100) + '%';
      $('escPostI').style.width = (C2.quebra > 0 ? 100 : Math.min(100, C2.post || 0)) + '%';
      const pc = 'esc-post' + (C2.quebra > 0 ? ' quebrada' : (C2.post || 0) > 75 ? ' cheia' : ''); if (J.postCls !== pc){ J.postCls = pc; $('escPost').className = pc; } }
  }

  /* ---------- IA do modo automático ---------- */
  function decidirAuto(H, ent){
    const u = H.u, k = H.kit;
    /* modos com mapa longo: só conta quem está por perto; sem ninguém, segue o objetivo do modo */
    const vivos = inimigos.filter(e => e.vivo && e.entrando <= 0 && (!modo || Math.abs(e.x - u.x) < 1000));
    const chefe = J.chefe && J.chefe.vivo ? J.chefe : null;
    if (chefe && chefe.estado === 'preparo' && chefe.golpe === 'esmagar' && Math.abs(chefe.alvoX - u.x) < 230 && u.cdEsq <= 0){ ent.esq = true; ent.dir = u.x < chefe.alvoX ? -1 : 1; return; }
    /* AUTO: tenta a esquiva perfeita em parte dos golpes (decide uma vez por golpe) */
    if (u.cdEsq <= 0){
      const g = vivos.find(e => e.estado === 'preparo' && !e.autoViu && durPrep(e) - e.t < .26 && acertaria(e, u));
      if (g){ g.autoViu = true; if (Math.random() < .55){ ent.esq = true; ent.dir = u.x < (g.alvoX != null && (g.golpe === 'esmagar' || g.golpe === 'salto') ? g.alvoX : g.x) ? -1 : 1; ent.atk = true; return; } }
    }
    if (!vivos.length){ if (modo && modo.rumo){ const r = modo.rumo(ctx, u); ent.mx = r.mx || 0; ent.mz = r.mz || 0; } else if (!J.arena) ent.mx = 1; return; }
    const alvo = vivos.sort((a, b) => Math.abs(a.x - u.x) + Math.abs(a.z - u.z) * 300 - Math.abs(b.x - u.x) - Math.abs(b.z - u.z) * 300)[0];
    const dist = escDistancia(k) ? Math.min(380, k.alcance * .62) : k.alcance * .6, lado = alvo.x >= u.x ? 1 : -1;
    const ix = alvo.x - lado * dist;
    if (Math.abs(ix - u.x) > 30) ent.mx = Math.sign(ix - u.x);
    if (Math.abs(alvo.z - u.z) > .08) ent.mz = Math.sign(alvo.z - u.z);
    ent.olhar = lado;
    if (Math.abs(alvo.x - u.x) < k.alcance && Math.abs(alvo.z - u.z) < .25) ent.atk = true;
    if (H.cdHab <= 0){
      if (k.hab.id === 'bencao'){ if (H.hp < H.max * .6 || herois.some((X, i) => i !== ativo && X.vivo && X.hp < X.max * .5)) ent.hab = true; }
      else if (noAlcance(u, escDistancia(k) ? 700 : 420, .4).length >= 2 || (chefe && Math.abs(chefe.x - u.x) < (escDistancia(k) ? 700 : 450))) ent.hab = true;
    }
    if (H.energia >= 100 && (vivos.length >= 3 || chefe)) ent.esp = true;
    if (H.hp < H.max * .3 && cdTroca <= 0){ const j = herois.findIndex((X, i) => i !== ativo && X.vivo && X.hp > X.max * .6); if (j >= 0) ent.troca = j; }
  }

  /* ---------- herói: atualização ---------- */
  function atualizarHeroi(dt){
    const H = heroi(); if (!H || !H.u) return;
    const u = H.u, k = H.kit;
    if (u.petrif > 0 && (u.petrif -= dt) <= 0){ u.petrif = 0; u.el.classList.remove('petrif'); }
    u.inv = Math.max(0, u.inv - dt); u.cdEsq = Math.max(0, (u.cdEsq || 0) - dt); u.contra = Math.max(0, (u.contra || 0) - dt); H.cdHab = Math.max(0, H.cdHab - dt); H.escudo = Math.max(0, H.escudo - dt);
    u.t += dt;
    if (u.estado === 'morto'){
      u.alpha = Math.max(0, 1 - u.t / .7);
      if (u.t > .8){ const j = herois.findIndex(X => X.vivo); if (j >= 0) entrarHeroi(j, u.x, u.z, true); else fimDeJogo(false); }
      return;
    }
    const ent = {mx:0, mz:0, atk:apertos.atk||tecla.KeyJ||toque.ataque!=null, hab:apertos.hab, esp:apertos.esp, esq:apertos.esq, dir:0, olhar:0, troca:-1};
    ent.mx = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0) || toque.mx;
    ent.mz = (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - (tecla.KeyW || tecla.ArrowUp ? 1 : 0) || toque.mz;
    const manual = ent.mx || ent.mz || ent.atk || ent.hab || ent.esp || ent.esq;
    if (J.auto && !manual) decidirAuto(H, ent);
    if (ent.troca >= 0){ const a0 = ativo; trocar(ent.troca); if (ativo !== a0){ apertos.atk = apertos.hab = apertos.esp = apertos.esq = false; return; } }   /* v0.16: quem saiu de campo não termina o golpe (antes quebrava em golpear) */
    if(manual && ent.esq && u.estado==='golpe' && u.bateu && u.cdEsq<=0){u.fila=false;u.estado='livre';}
    if (u.estado === 'dano'){ u.vx *= Math.pow(.02, dt); if (u.t > .3){ u.estado = 'livre'; } }
    else if (u.estado === 'esq'){
      u.vx *= Math.pow(.004, dt);
      if (ent.atk) u.saida = true;   /* corte de saída: atacar durante a esquiva sai direto no golpe pesado */
      if (u.t > .3){
        u.estado = 'livre'; u.sp.virar(u.face < 0);
        if (u.saida){ u.saida = false; const a = alvoMaisPerto(u, k.alcance + 160, false); if (a) u.face = a.x >= u.x ? 1 : -1; u.combo = 2; iniciarGolpe(u); }
      }
    }
    else if (u.estado === 'golpe'){
      const vel = k.vel || 1, dur = (u.combo === 2 ? .42 : .3) * vel, imp = (u.combo === 2 ? .16 : .1) * vel;
      if (!u.bateu && u.t >= imp){ u.bateu = true; pose(u, 'impacto'); golpear(H); u.vx = escDistancia(k) && k.tipo !== 'raio' ? -u.face * 90 : u.face * (u.combo === 2 ? 520 : 200); }   /* quem atira recua um pouco */
      u.vx *= Math.pow(.01, dt);
      if (ent.atk && u.t > dur * .45) u.fila = true;
      if (u.t >= dur){
        if (u.fila && u.combo < 2){ u.combo++; iniciarGolpe(u); }
        else { u.estado = 'livre'; u.comboT = .45; pose(u, 'idle'); }
      }
    } else if (u.estado === 'livre'){
      if (ent.esq && u.cdEsq <= 0){ esquivar(H, ent.dir || (ent.mx ? Math.sign(ent.mx) : -u.face)); }
      else if (ent.esp && H.energia >= 100){ especial(H); }
      else if (ent.hab && H.cdHab <= 0){ habilidade(H); }
      else if (ent.atk){ if (ent.olhar) u.face = ent.olhar; const a = alvoMaisPerto(u, k.alcance + 120, false); if (a && !ent.olhar) u.face = a.x >= u.x ? 1 : -1; u.combo = u.comboT > 0 ? (u.combo + 1) % 3 : 0; iniciarGolpe(u); }
      else {
        const vel = 290 * (u.petrif > 0 ? .4 : 1);   /* v0.15: olhar da Górgona deixa lento */
        const a=1-Math.exp(-dt*(ent.mx||ent.mz?24:33));
        u.vx+=(ent.mx*vel-u.vx)*a;u.vz+=(ent.mz*.95-u.vz)*a;
        if (ent.mx) u.face = Math.sign(ent.mx); else if (ent.olhar) u.face = ent.olhar;
        u.sp.virar(u.face < 0);
        pose(u, ent.mx || ent.mz ? 'avanco' : 'idle');
        if ((ent.mx || ent.mz) && Math.random() < dt * 4) som('passo', {intervalo:200});
      }
      u.comboT = Math.max(0, u.comboT - dt);
    }
    if (u.estado !== 'livre' && u.estado !== 'esq' && u.estado !== 'dano') { u.vz = 0; }
    u.x += u.vx * dt; u.z = Math.max(0, Math.min(1, u.z + u.vz * dt));
    if (u.estado !== 'livre') u.vx *= Math.pow(.05, dt);
    /* limites: não volta além da câmera; arena trava durante as ondas */
    const lim = modo && modo.limites ? modo.limites(ctx) : null;
    const min = lim ? lim[0] : J.arena ? J.arena[0] : J.cam + 60, max = lim ? lim[1] : J.arena ? J.arena[1] : fimX + 200;
    u.x = Math.max(min, Math.min(max, u.x));
    apertos.atk = apertos.hab = apertos.esp = apertos.esq = false;
  }
  function iniciarGolpe(u){
    u.estado = 'golpe'; u.t = 0; u.bateu = false; u.fila = false; u.sp.virar(u.face < 0);
    pose(u, u.combo === 2 && !escDistancia(heroi().kit) ? 'avanco' : 'preparo');
    if (u.combo === 2) setTimeout(() => { if (u.estado === 'golpe' && !u.bateu) pose(u, 'preparo'); }, 70);
    SOM.ataque('heroi:' + heroi().cid, 'golpe', {intervalo:60});
  }

  /* ---------- inimigos: atualização ---------- */
  function atualizarInimigos(dt){
    const H = heroi(), h = H && H.u;
    for (const e of inimigos){
      e.t += dt;
      if (e.entrando > 0){ e.entrando -= dt; e.alpha = Math.min(1, 1 - e.entrando / .45); }
      if (e.estado === 'morto'){ e.alpha = Math.max(0, 1 - e.t / .6); continue; }
      if (e.chefe) posturaTempo(e, dt);
      e.vx *= Math.pow(.02, dt); e.x += e.vx * dt;
      if (e.voa) e.voo = 110 + Math.sin(J.tempo * 3 + (e.faseVoo ??= e.x*.017)) * 14 - (e.estado === 'ataque' ? 90 * Math.max(0, 1 - e.t / .3) : 0);
      if (e.stun > 0){ e.stun -= dt; pose(e, 'idle'); continue; }
      if (!h || !H.vivo) { pose(e, 'idle'); continue; }
      const b = e.base, dx = h.x - e.x, dz = h.z - e.z;
      e.face = dx >= 0 ? 1 : -1; e.sp.virar(e.face < 0);
      e.cd -= dt;
      if (e.estado === 'andar'){
        if (e.casa != null && Math.abs(h.x - e.casa) > e.coleira){   /* v0.16: a guarda de um posto não persegue o herói pelo mapa inteiro */
          const dc = e.casa - e.x;
          if (Math.abs(dc) > 50){ e.face = Math.sign(dc); e.sp.virar(e.face < 0); e.x += Math.sign(dc) * b.vel * dt; pose(e, b.voa ? 'idle' : 'avanco'); } else pose(e, 'idle');
          continue;
        }
        const longe = Math.abs(dx) > b.alcance * .85;
        /* espaçamento entre inimigos */
        let sep = 0; inimigos.forEach(o => { if (o !== e && o.vivo && Math.abs(o.x - e.x) < 70 && Math.abs(o.z - e.z) < .15) sep += (e.x - o.x) >= 0 ? 1 : -1; });
        const recua = b.distancia && Math.abs(dx) < b.distancia;   /* sacerdote mantém distância */
        e.x += ((recua ? -Math.sign(dx) * b.vel * .8 : longe ? Math.sign(dx) * b.vel : 0) + sep * 60) * dt;
        if (Math.abs(dz) > .05) e.z += Math.sign(dz) * .35 * dt;
        pose(e, (longe || recua || Math.abs(dz) > .05) && !b.voa ? 'avanco' : 'idle');   /* v0.15: anda com o corpo (passada na malha) */
        if (!longe && Math.abs(dz) < (b.ia === 'orbe' || b.ia === 'salto' ? .4 : .2) && e.cd <= 0){
          e.estado = 'preparo'; e.t = 0; e.autoViu = false; e.esquivado = false; e.sp.acao('preparo'); e.sp.clarao(.35);
          e.golpe = e.chefe && (e.serie = (e.serie || 0) + 1) % 3 === 0 ? (b.golpes || ['esmagar'])[(e.serie / 3 - 1) % (b.golpes || ['esmagar']).length] : b.ia || 'golpe';
          if (e.golpe === 'esmagar'){ e.alvoX = h.x; e.alvoZ = h.z; e.marca = chao(h.x, h.z, 200, '#ff3d39', b.prep * 1.5 * 1000, 'perigo'); som('pesado', {intervalo:0}); }
          else if (e.golpe === 'salto'){ e.alvoX = h.x; e.alvoZ = h.z; e.x0 = e.x; e.z0 = e.z; e.marca = chao(h.x, h.z, 115, '#ff3d39', b.prep * 1.4 * 1000, 'perigo'); }
          else if (e.golpe === 'pisao') e.marca = chao(e.x, e.z, 190, '#ffb03a', b.prep * 1000);
          else if (e.golpe === 'investida'){ e.alvoX = h.x + Math.sign(dx) * 140; e.alvoZ = e.z; e.marcas = [0, 1, 2, 3].map(i => chao(e.x + (e.alvoX - e.x) * (i + .5) / 4, e.z, 120, '#ff3d39', b.prep * 1.4 * 1000, 'perigo')); som('pesado', {intervalo:0}); }
          else if (e.golpe === 'olhar'){ e.marca = chao(e.x + e.face * 300, e.z, 300, '#b08aff', b.prep * 1.5 * 1000, 'perigo'); e.sp.clarao(.6); }
          else if (e.golpe === 'brasas'){ e.pontos = [-150, 0, 150].map(o => ({x:h.x + o + (Math.random() - .5) * 60, z:Math.max(0, Math.min(1, h.z + (Math.random() - .5) * .3))}));
            e.marcas = e.pontos.map(p => chao(p.x, p.z, 105, '#ff7a2a', b.prep * 1.6 * 1000, 'perigo')); }
          else if (e.golpe === 'cabecas'){ e.pontos = [1, 2, 3].map(i => ({x:e.x + e.face * (110 + i * 120), z:e.z})); e.marcas = e.pontos.map(p => chao(p.x, p.z, 95, '#40c8c0', b.prep * 1.5 * 1000, 'perigo')); }
          else if (e.golpe === 'orbe') respingo(e.x + e.face * 50, yDe(e.z) - e.alt * .6, '#8f7bff', .5);
          else if (e.chefe) chao(e.x + e.face * b.alcance * .55, e.z, b.alcance * .6, '#ffb03a', b.prep * 1000);
        }
      } else if (e.estado === 'preparo'){
        const dur = durPrep(e);
        if (e.golpe === 'salto'){   /* sátiro: agacha e salta em arco até a marca */
          const k = Math.min(1, e.t / dur), kk = k < .3 ? 0 : (k - .3) / .7;
          e.x = e.x0 + (e.alvoX - e.x0) * kk; e.z = e.z0 + (e.alvoZ - e.z0) * kk; e.pulo = Math.sin(kk * Math.PI) * 140; e.vx = 0; }
        if (e.t >= dur){
          e.estado = 'ataque'; e.t = 0; pose(e, 'impacto'); SOM.ataque('monstro:' + e.tipo, e.chefe ? 'forte' : 'golpe', {intervalo:60}); if (e.chefe) som('pesado', {intervalo:80});
          e.marca = null; e.marcas = null;
          if (e.golpe === 'esmagar'){
            tremer(16); respingo(e.alvoX, yDe(e.alvoZ) - 10, '#ff9a5a', 2.2);
            if (Math.abs(h.x - e.alvoX) < 200 && Math.abs(h.z - e.alvoZ) < .32 && !e.esquivado) sofrer(2.3, e, {forte:true});
          } else if (e.golpe === 'salto'){
            e.pulo = 0; tremer(6); respingo(e.x, yDe(e.z) - 10, '#d8b080', 1.2);
            if (Math.abs(h.x - e.x) < 115 && Math.abs(h.z - e.z) < .25 && !e.esquivado) sofrer(1.2, e);
          } else if (e.golpe === 'pisao'){
            tremer(11); respingo(e.x, yDe(e.z) - 10, '#ffb03a', 1.8);
            if (Math.abs(h.x - e.x) < 190 && Math.abs(h.z - e.z) < .3 && !e.esquivado) sofrer(1.3, e, {forte:true});
          } else if (e.golpe === 'investida'){   /* atravessa até o ponto marcado; acerta quem estiver na linha */
            const x0 = e.x; e.x = e.alvoX; tremer(12); respingo(e.x, yDe(e.z) - 20, '#d8b080', 1.6);
            if (h.x > Math.min(x0, e.x) - 60 && h.x < Math.max(x0, e.x) + 60 && Math.abs(h.z - e.z) < .25 && !e.esquivado) sofrer(1.9, e, {forte:true});
          } else if (e.golpe === 'olhar'){   /* olhar petrificante: quem está na frente fica lento (não acumula) */
            clarao('#b08aff55', 380);
            if ((h.x - e.x) * e.face > -40 && Math.abs(h.x - e.x) < 620 && Math.abs(h.z - e.z) < .35 && !e.esquivado){ sofrer(.8, e); const HU = heroi(); if (HU && HU.u){ HU.u.petrif = 1.6; HU.u.el.classList.add('petrif'); } }
          } else if (e.golpe === 'brasas'){
            tremer(9); let acertou = false;
            e.pontos.forEach(p => { respingo(p.x, yDe(p.z) - 10, '#ff7a2a', 1.3); if (!acertou && Math.abs(h.x - p.x) < 105 && Math.abs(h.z - p.z) < .2 && !e.esquivado){ acertou = true; sofrer(1.4, e); } });
          } else if (e.golpe === 'cabecas'){
            tremer(7); let acertou = false;
            e.pontos.forEach((p, i) => setTimeout(() => { if (!e.vivo) return; respingo(p.x, yDe(p.z) - 30, '#40c8c0', 1); }, i * 110));
            e.pontos.forEach(p => { if (!acertou && Math.abs(h.x - p.x) < 95 && Math.abs(h.z - p.z) < .22 && !e.esquivado){ acertou = true; sofrer(1.3, e); } });
            e.hp = Math.min(e.max, e.hp + Math.round(e.max * .015));   /* "cabeças crescem": regenera 1,5% */
          } else if (e.golpe === 'orbe') orbeInimigo(e);
          else if (e.golpe === 'bote'){   /* lobo: bote longo e rápido */
            e.x += e.face * 110;
            if ((h.x - e.x) * e.face > -60 && (h.x - e.x) * e.face < b.alcance && Math.abs(h.z - e.z) < .2 && !e.esquivado) sofrer(1.1, e);
          } else {
            e.x += e.face * (e.chefe ? 40 : 30);
            if (Math.abs(h.x - e.x) < b.alcance && (h.x - e.x) * e.face > -30 && Math.abs(h.z - e.z) < (e.chefe ? .3 : .2) && !e.esquivado) sofrer(e.chefe ? 1.3 : 1, e, {forte:e.chefe});
            if (e.chefe) tremer(8);
          }
        }
      } else if (e.estado === 'ataque'){
        if (e.t > .38){ e.estado = 'andar'; e.cd = b.cd * (.75 + Math.random() * .5) * (e.cdMult || 1); pose(e, 'idle'); }
      }
      e.z = Math.max(0, Math.min(1, e.z));
    }
    for (let i = inimigos.length - 1; i >= 0; i--){ const e = inimigos[i]; if (e.estado === 'morto' && e.t > .65){ e.el.remove(); inimigos.splice(i, 1); } }
  }
  /* v0.14: orbe do sacerdote — anda reto na direção do herói e corrige a profundidade devagar; o golpe corpo a corpo
     e os projéteis dos heróis o desfazem */
  function orbeInimigo(e){
    const d = document.createElement('div'); d.className = 'esc-fx esc-orbe-i'; mundo.appendChild(d);
    J.projI.push({el:d, x:e.x + e.face * 60, z:e.z, alt:e.alt * .55, vx:e.face * 340, vida:2.8, fonte:e});
  }
  function desfazerOrbe(p, rebatido){
    p.vida = 0; p.el.remove(); respingo(p.x, yDe(p.z) - p.alt, rebatido ? '#c8f0ff' : '#8f7bff', rebatido ? .9 : 1.1);
    if (rebatido){ const H = heroi(); if (H) H.energia = Math.min(100, H.energia + 4); som('metal', {intervalo:60}); }
  }
  function desfazerOrbes(u, alcance){
    J.projI.forEach(p => { if (p.vida > 0 && (p.x - u.x) * u.face > -50 && (p.x - u.x) * u.face < alcance && Math.abs(p.z - u.z) < .3) desfazerOrbe(p, true); });
  }
  function atualizarOrbes(dt){
    const H = heroi(), u = H && H.vivo && H.u;
    for (let i = J.projI.length - 1; i >= 0; i--){
      const p = J.projI[i];
      if (p.vida > 0){
        p.vida -= dt; p.x += p.vx * dt;
        if (u) p.z += Math.sign(u.z - p.z) * Math.min(Math.abs(u.z - p.z), .22 * dt);
        p.el.style.transform = `translate(${p.x}px,${yDe(p.z) - p.alt}px)`; p.el.style.zIndex = 100 + Math.round(p.z * 300) + 1;
        if (u && u.inv <= 0 && !p.esquivado && Math.abs(u.x - p.x) < 48 && Math.abs(u.z - p.z) < .2){ sofrer(1, p.fonte); desfazerOrbe(p, false); }
        else if (J.proj.some(q => q.vida > 0 && Math.abs(q.x - p.x) < 60 && Math.abs(q.z - p.z) < .3)) desfazerOrbe(p, true);
        else if (p.vida <= 0) desfazerOrbe(p, false);
      }
      if (p.vida <= 0) J.projI.splice(i, 1);
    }
  }
  function atualizarProjeteis(dt){
    for (let i = J.proj.length - 1; i >= 0; i--){
      const p = J.proj[i]; p.vida -= dt; p.x += p.vx * dt;
      p.el.style.left = p.x + 'px';
      if (p.agua && Math.random() < dt * (p.grande ? 22 : 12)) gotas(p.x - Math.sign(p.vx) * 60, yDe(p.z) - p.alt - 40, 2, AGUA, .7, -Math.sign(p.vx));   /* espuma que fica para trás */
      const unico = p.tipo === 'flecha' && !p.perfura || p.tipo === 'orbe';
      for (const e of inimigos){
        if (p.vida <= 0) break;
        if (e.vivo && e.entrando <= 0 && !p.atingidos.has(e) && Math.abs(e.x - p.x) < (p.tipo === 'flecha' ? 60 : 90) && Math.abs(e.z - p.z) < .3){
          p.atingidos.add(e); projetilAcertou(p, e);
          if (unico){ p.vida = 0; p.el.remove(); }
        }
      }
      if (p.vida <= 0) J.proj.splice(i, 1);
    }
  }

  /* ---------- roteiro da subida ---------- */
  function atualizarFase(dt){
    const h = heroi() && heroi().u; if (!h) return;
    if (modo){ modo.fase(ctx, dt || 0); return; }
    if (J.fase === 'andando'){
      const o = ondasDef[J.onda];
      if (o && h.x >= o.x - 160){
        J.fase = 'onda'; J.arena = [o.x - vw * .5 + 40, o.x + vw * .5 - 60];
        o.lista.forEach((tipo, i) => {
          const daDireita = i % 3 !== 2 || J.onda === 0;
          const x = daDireita ? o.x + vw * .5 + 60 + i * 70 : o.x - vw * .5 - 60 - i * 40;
          const sub = J.onda === ondasDef.length - 1 && i === 0, tp = sub ? ESC.subchefe(templo) : tipo;
          const e = criarInimigo(tp, x, .15 + Math.random() * .75, false, sub);
          e.x = x; e.entrando = .45 + i * .15;
        });
        if (J.onda === ondasDef.length - 1) aviso(`<small>Onda ${J.onda + 1} de ${ondasDef.length} · Subchefe</small>${ESC.inimigos[ESC.subchefe(templo)].n} de elite`, 1500, 'chefe');
        else aviso(`<small>Onda ${J.onda + 1} de ${ondasDef.length}</small>Inimigos à frente!`, 1200);
        $('escSiga').classList.remove('on'); hudProg();
      } else if (!o && h.x >= chefeX - 380){
        J.fase = 'chefe'; J.arena = [chefeX - vw * .62, chefeX + vw * .3];
        const tipo = ESC.guardiao(templo), e = criarInimigo(tipo, chefeX + 120, .45, true);
        J.chefe = e; e.entrando = .9;
        $('escChefe').hidden = false; $('escChefeN').textContent = e.base.n;
        aviso(`<small>Guardião do Templo de ${ESC.templos[templo - 1].n}</small>${e.base.n}`, 1800, 'chefe');
        som('pesado'); SOM.ataque('monstro:' + tipo, 'especial'); tremer(12); $('escSiga').classList.remove('on'); hudProg();
      }
    } else if (J.fase === 'onda'){
      if (!inimigos.some(e => e.vivo)){
        J.fase = 'andando'; J.arena = null; J.onda++;
        $('escSiga').classList.add('on'); hudProg();
        aviso('Caminho livre', 900, 'ok');
      }
    } else if (J.fase === 'chefe'){
      if (J.chefe && !J.chefe.vivo && J.chefe.t > .4){ J.fase = 'vitoria'; hudProg(); setTimeout(() => fimDeJogo(true), 1300); aviso(`<small>Templo de ${ESC.templos[templo - 1].n}</small>CONQUISTADO`, 2200, 'vitoria'); som('vitoria'); }
    }
  }

  /* ---------- cenário: objetos e templo ---------- */
  function cenario(){
    const props = [['escadaria/coluna', 330, .35], ['escadaria/cipreste', 520, .22], ['escadaria/braseiro', 220, .3]];
    for (let x = 300, i = 0; x < fimX + 900; x += 380 + (i * 137) % 260, i++){
      const [k, alt] = props[i % props.length]; if (!ASSETS_IMG[k] || (modo && modo.livre && !modo.livre(x))) continue;
      const d = document.createElement('div'); d.className = 'esc-prop'; d.style.cssText = `left:${x}px;top:${ESC_CHAO0 + 8}px;height:${alt * (.8 + (i % 3) * .12)}px;background-image:url(${ASSETS_IMG[k]})`;
      if (k.endsWith('braseiro')) d.classList.add('fogo');
      mundo.appendChild(d);
    }
    if (modo){ if (modo.cenario) modo.cenario(ctx); return; }
    if (ASSETS_IMG['escadaria/templo']){
      const d = document.createElement('div'); d.className = 'esc-templo'; d.style.cssText = `left:${chefeX + 170}px;top:${ESC_CHAO0 + 30}px;background-image:url(${ASSETS_IMG['escadaria/templo']});--tc:${ESC.templos[templo - 1].cor}`;
      mundo.appendChild(d);
    }
  }

  /* ---------- quadro ---------- */
  function quadro(agora){
    J.raf = requestAnimationFrame(quadro);
    if (pularQuadro(J, agora, tetoMovel())) return;
    const real = Math.min(.05, Math.max(0, (agora - (J.ult || agora)) / 1000)); J.ult = agora;
    if (J.pausado || document.hidden) return;
    let dt = real * J.lento;
    if (J.parado > 0){ J.parado -= real; dt = 0; }
    J.tempo += dt;
    cdTroca = Math.max(0, cdTroca - dt);
    herois.forEach((X, i) => { if (i !== ativo && X.vivo) X.hp = Math.min(X.max, X.hp + X.max * .02 * dt); });
    if (J.lentoI > 0){ J.lentoI -= real; if (J.lentoI <= 0) scr.classList.remove('lento'); }
    const dtI = J.lentoI > 0 ? dt * .3 : dt;   /* esquiva perfeita: só os inimigos e os orbes ficam lentos */
    if (dt > 0){ atualizarHeroi(dt); atualizarInimigos(dtI); atualizarProjeteis(dt); atualizarOrbes(dtI); atualizarFase(dt); }
    /* câmera (v0.16: no mapa de ida e volta, a folga acompanha o lado para onde o herói olha) */
    const h = heroi() && heroi().u;
    if (h){
      if (modo) J.folga = (J.folga == null ? .36 : J.folga) + ((h.face > 0 ? .36 : .64) - (J.folga == null ? .36 : J.folga)) * Math.min(1, real * 1.6);
      let alvo = h.x - vw * (modo ? J.folga : .36);
      if (J.arena) alvo = Math.max(J.arena[0] - 40, Math.min(J.arena[1] + 60 - vw, alvo));
      if (modo) alvo = Math.min(fimX + 120 - vw, alvo);
      const olhar=h.estado==='livre'?Math.max(-54,Math.min(54,h.vx*.16)):0;
      J.cam += (Math.max(0, alvo+(J.arena||modo?0:olhar)) - J.cam) * (1-Math.exp(-real*6.8));
    }
    J.tremor *= Math.pow(.02, real);
    const tx = (Math.random() - .5) * J.tremor, ty = (Math.random() - .5) * J.tremor;
    mundo.style.transform = `scale(${s}) translate(${-J.cam + tx / s}px,${(ty + oy) / s}px)`;
    const desl = (el, fator) => { const L = +el.dataset.larg || 1; el.style.transform = `translateX(${-((J.cam * s * fator) % (L * 2)) + tx * fator}px)`; };
    desl(ceu, .22); desl(chaoEl, 1);
    frenteEl.style.transform = `translateX(${(-((J.cam * s * 1.45) % frenteP) + tx * 1.4).toFixed(1)}px)`;
    /* v0.19: a silhueta escura do primeiro plano também some com inimigo na tela (antes passava por cima da luta) */
    frenteEl.classList.toggle('some', !!(J.arena || J.chefe || inimigos.some(e => e.hp > 0 && e.x > J.cam - 160 && e.x < J.cam + vw + 160)));
    if (h && dt > 0){   /* poeira dos passos ao correr */
      const v = Math.abs(h.x - (J.lx == null ? h.x : J.lx)) / dt; J.lx = h.x; J.passo = (J.passo || 0) - dt;
      if (v > 110 && J.passo <= 0 && !h.voa && h.estado !== 'morto'){ J.passo = .24;
        fxDom('', h.x - h.face * 26, yDe(h.z) - 4, 'esc-poeira', 520, [{transform:'translate(-50%,-50%) scale(.5)', opacity:.9}, {transform:`translate(-50%,-70%) translateX(${-h.face * 30}px) scale(1.5)`, opacity:0}]); }
    }
    /* unidades */
    const todos = inimigos.concat(h ? [h] : []);
    for (const u of todos){
      const y = yDe(u.z), es = escDe(u.z);
      const fora=u.x<J.cam-u.alt*1.6||u.x>J.cam+vw+u.alt*1.6;
      if(u.el.hidden!==fora)u.el.hidden=fora;
      if(fora)continue;
      if(!S.settings.fxReduz){
        const carga=u.estado==='preparo'?Math.min(1,u.t/(u.base?.prep||.55)):0;
        const estocada=u.estado==='ataque'||u.estado==='golpe'?Math.sin(Math.PI*Math.min(1,u.t/.34)):0;
        u.impulso=(u.impulso||0)+(estocada-.45*carga-(u.impulso||0))*(1-Math.exp(-dt*27));
        u.cv.style.translate=`${u.face*u.impulso*u.alt*.09}px ${-estocada*u.alt*.027}px`;
      }
      u.el.style.transform = `translate(${u.x}px,${y - (u.voa ? u.voo : 0) - (u.pulo || 0)}px) scale(${es})`;
      if (!u.voa && u.sombra) u.sombra.style.transform = u.pulo ? `translate(-50%,${u.pulo}px) scale(${1 - u.pulo / 300})` : '';
      u.el.style.zIndex = 100 + Math.round(u.z * 300);
      u.el.style.opacity = u.alpha * (u.inv > 0 && u.heroi && u.estado !== 'esp' ? .75 : 1);
      if (u.voa) u.sombra.style.transform = `translate(-50%,${u.voo}px) scale(${.6 + .4 * (1 - u.voo / 140)})`;
      if (u.hpEl) u.hpEl.style.width = Math.max(0, u.hp / u.max * 100) + '%';
    }
    hudQuadro(real);
  }

  /* ---------- fim ---------- */
  function xpEquipe(venceu, base){
    const xpLin = [];
    herois.forEach(H => {
      const o = S.owned[H.cid]; if (!o) return;
      const xp = Math.round((venceu ? 60 : 20) + base); o.xp = (o.xp || 0) + xp; const antes = o.lvl;
      while (o.xp >= soloXpNeed(o.lvl) && canLevel(o)){ o.xp -= soloXpNeed(o.lvl); o.lvl++; }
      xpLin.push(`${C(H.cid).n} +${xp} XP${o.lvl > antes ? ` · <b class="lvup">Nv ${antes} → ${o.lvl}</b>` : ''}`);
    });
    return xpLin;
  }
  function fimDeJogo(venceu, motivo){
    if (J.acabou) return; J.acabou = true;
    if (venceu){ const Hv = heroi(); if (Hv && Hv.u && Hv.u.sp) Hv.u.sp.acao('vitoria'); }   /* v0.17.1: comemora no corpo */
    cancelAnimationFrame(J.raf); J.raf = 0;
    if (modo){   /* o modo calcula recompensas e monta o resultado; XP dos heróis igual à Escadaria */
      const xpLin = xpEquipe(venceu, 18 * templo);
      if (J.abates){ addDaily('percurso'); gainXp(Math.round(J.abates + (venceu ? 30 : 0))); }
      $('escRes').innerHTML = modo.resultado(ctx, venceu, xpLin, motivo);
      save(); renderHud(); som(venceu ? 'vitoria' : 'derrota');
      $('escRes').classList.add('on');
      return;
    }
    const E = S.escadaria, primeira = venceu && templo > E.max;
    const est = venceu ? 1 + (J.quedas === 0 ? 1 : 0) + (J.tempo < 150 ? 1 : 0) : 0;
    const linhas = [];
    let gems = 0, item = null;
    if (venceu){
      const ouro = J.ouro + 600 + 120 * templo * (primeira ? 2 : 1); S.gold += ouro; linhas.push(`🪙 ${fmt(ouro)} dracmas`);
      const D = ECO.diamantes.escadaria;
      if (!E.pago[templo]){ E.pago[templo] = 1; gems += D.base + D.porTemplo * templo; }
      if (J.quedas === 0 && !E.pago['sb' + templo]){ E.pago['sb' + templo] = 1; gems += D.semBaixas; }
      if (gems) linhas.push(`💎 ${ganharDiamantes(gems, 'Escadaria: Templo de ' + ESC.templos[templo - 1].n)} diamantes${primeira ? ' (1ª conquista)' : ''}`);
      item = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, hfPesos())); S.storage.push(item);
      if (['epico', 'lendario', 'primevo'].includes(item.r)) S.side.epicGot = 1;
      linhas.push(`<span style="color:${RAR[item.r].hex}">${itemSVG(item.slot, item.r)} ${item.name}</span>`);
      E.max = Math.max(E.max, templo); E.estrelas[templo] = Math.max(E.estrelas[templo] || 0, est);
    }
    /* XP para os deuses já obtidos que participaram */
    const xpLin = xpEquipe(venceu, 18 * templo);
    if (J.abates) { addDaily('percurso'); gainXp(Math.round(J.abates * 2 + (venceu ? 20 : 0))); }
    save(); renderHud();
    som(venceu ? 'vitoria' : 'derrota');
    const prox = venceu && templo < 12 && templo + 1 <= E.max + 1;
    $('escRes').innerHTML = `<div class="esc-res-box ${venceu ? 'win' : 'lose'}">
      <small class="kicker">Templo de ${ESC.templos[templo - 1].n}</small><h2>${venceu ? 'Templo conquistado' : 'Derrota'}</h2>
      ${venceu ? `<div class="stars">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</span>`).join('')}</div>
        <ul class="conds"><li class="ok">✔ Vencer o guardião</li><li class="${J.quedas === 0 ? 'ok' : ''}">${J.quedas === 0 ? '✔' : '✖'} Ninguém caiu</li><li class="${J.tempo < 150 ? 'ok' : ''}">${J.tempo < 150 ? '✔' : '✖'} Menos de 2min30 (${Math.floor(J.tempo / 60)}:${String(Math.floor(J.tempo % 60)).padStart(2, '0')})</li></ul>
        <div class="rw">${linhas.map(l => `<span>${l}</span>`).join('')}</div>` : `<p>Os deuses recuaram. Evolua os heróis ou use a esquiva nos ataques marcados no chão.</p>`}
      ${J.perfeitas || J.quebras ? `<p class="esc-feitos">${J.perfeitas ? `<i><span>Esquivas perfeitas</span> <b>${J.perfeitas}</b></i>` : ''}${J.quebras ? `<i><span>Posturas quebradas</span> <b>${J.quebras}</b></i>` : ''}</p>` : ''}
      ${xpLin.length ? `<p class="esc-xp">${xpLin.join(' · ')}</p>` : '<p class="esc-xp">Deuses em prévia não recebem XP.</p>'}
      <div class="row">${prox ? `<button class="btn gold" onclick="escIniciar(${templo + 1})">Próximo templo ›</button>` : ''}<button class="btn" onclick="escIniciar(${templo})">↻ Repetir</button><button class="btn" onclick="escFechar()">Mapa</button></div></div>`;
    $('escRes').classList.add('on');
  }

  /* ---------- início ---------- */
  /* contexto entregue aos ganchos do modo (só o necessário do combate) */
  ctx = {J, scr, mundo, inimigos, herois, heroi, criarInimigo, aviso, chao, respingo, clarao, tremer, numero, fxDom, yDe, hudTime, hudProg, curaFx, fim:fimDeJogo,
    get vw(){ return vw; }, get ativo(){ return ativo; }};
  if (modo && modo.iniciar) modo.iniciar(ctx);
  cenario();
  entrarHeroi(0, modo ? modo.inicioX : 220, .55, false);
  hudProg(); hudTime();
  if (!modo){ aviso(`<small>Escadaria do Olimpo · Templo ${templo}</small>Templo de ${ESC.templos[templo - 1].n}`, 1800, 'inicio'); $('escSiga').classList.add('on'); }
  J.raf = requestAnimationFrame(quadro);
  J.api = {
    templo, modo:modo ? modo.id : null,
    trocar,
    alternarAuto(){ J.auto = !J.auto; S.settings.escAuto = J.auto; save(); },
    pausar(v){ J.pausado = v; },
    get acabou(){ return J.acabou; },
    estado:() => ({fase:J.fase, onda:J.onda, inimigos:inimigos.filter(e => e.vivo).length, heroi:heroi().cid, hp:heroi().hp, chefe:!!J.chefe, tempo:J.tempo, x:heroi().u && heroi().u.x}),
    _j:J, _herois:herois, _inimigos:inimigos, _passo:dt => { if (J.lentoI > 0){ J.lentoI -= dt; if (J.lentoI <= 0) scr.classList.remove('lento'); } const dtI = J.lentoI > 0 ? dt * .3 : dt; if (modo) J.tempo += dt; atualizarHeroi(dt); atualizarInimigos(dtI); atualizarProjeteis(dt); atualizarOrbes(dtI); atualizarFase(dt); },
    _esquivar:dir => esquivar(heroi(), dir),
    _causar:(e, m, o) => causar(e, m, o),   /* testes: lógica sem esperar o quadro */
    _criar:(tipo, x, z, chefe, elite) => { const e = criarInimigo(tipo, x, z, chefe, elite); if (chefe) J.chefe = e; e.entrando = 0; e.alpha = 1; return e; }, _fim:fimDeJogo, _fx:{aguaCorte, aguaImpacto, redemoinho, explosao, escudoFx, curaFx, gotas, corte, faisca, impactoEl},
    destruir(){ cancelAnimationFrame(J.raf); removeEventListener('blur', soltarControles); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('keydown', onTeclaPC, true); removeEventListener('resize', onResize); }
  };
  return J.api;
}
