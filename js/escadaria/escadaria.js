/* =========================================================
   ESCADARIA DO OLIMPO — modo de ação 2D (entrada do antigo "Percurso 3D")
   Referências de GÊNERO pedidas pelo usuário (nada copiado: personagens,
   telas, sons e nomes são originais): subir templos em sequência derrotando
   ondas de inimigos e um guardião, com combo, esquiva, habilidade, especial
   com ilustração, troca de personagem e modo automático.
   Arte: GPT-6.2-Astra (pintada), animada pela malha 2D (sprite2d.js).
   Sons: som.js. Todos os números são PROVISÓRIOS (balanceamento).
   O Percurso 3D antigo continua acessível pelo mapa ("protótipo 3D").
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
  },
  guardioes:{
    ciclope:{n:'Ciclope Ancião', hp:12500, atk:170, alt:470, vel:80, alcance:250, cd:2.1, prep:.7, def:.15},
    minotauro:{n:'Minotauro', hp:16500, atk:205, alt:480, vel:105, alcance:265, cd:1.9, prep:.62, def:.2},
    gorgona:{n:'Górgona Rainha', hp:20000, atk:235, alt:470, vel:90, alcance:290, cd:1.8, prep:.6, def:.2},
  },
  regiao:t => t <= 4 ? 1 : t <= 8 ? 2 : 3,
  guardiao:t => t <= 4 ? 'ciclope' : t <= 8 ? 'minotauro' : 'gorgona',
  ondas(t){
    const R = ESC.regiao(t);
    const base = R === 1 ? ['espartoi', 'espartoi', 'harpia'] : R === 2 ? ['espartoi', 'hoplita', 'harpia', 'espartoi'] : ['hoplita', 'harpia', 'espartoi', 'hoplita', 'harpia'];
    return [base.slice(0, 2 + (t % 2)), base, base.concat(R >= 2 ? ['harpia'] : ['espartoi'])];
  },
  fatorHp:t => 1 + .38 * (t - 1), fatorAtk:t => 1 + .26 * (t - 1), fatorChefe:t => 1 + .25 * (t - 1),
  deuses:['hades', 'zeus', 'poseidon'],
};
const ESC_KITS = {
  hades:{tipo:'corpo', alcance:200, combo:[1, 1.15, 1.9], cor:'#ff3d39', cor2:'#66d6c2', hab:{n:'Correntes do Estige', cd:6}, esp:'Julgamento do Submundo', som:'corte', somEsp:'sombra', hp:1, atk:1},
  zeus:{tipo:'raio', alcance:560, combo:[1, 1, 1.7], cor:'#9ee7ff', cor2:'#f0d060', hab:{n:'Lança do Trovão', cd:5}, esp:'Ira do Trovão', som:'trovao', somEsp:'trovao', hp:.9, atk:1.12},
  poseidon:{tipo:'onda', alcance:270, combo:[1, 1.1, 1.8], cor:'#3fe0d0', cor2:'#e8fbff', hab:{n:'Onda Quebrante', cd:6}, esp:'Fúria das Marés', som:'agua', somEsp:'agua', hp:1.25, atk:.92},
};
function prepararEscadaria(s){
  if (!s.escadaria || typeof s.escadaria !== 'object') s.escadaria = {max:0, estrelas:{}, pago:{}, equipe:ESC.deuses.slice()};
  ['estrelas', 'pago'].forEach(k => { if (!s.escadaria[k]) s.escadaria[k] = {}; });
  if (!Array.isArray(s.escadaria.equipe)) s.escadaria.equipe = ESC.deuses.slice();
  return s;
}
const escDisponivel = cid => ESC.deuses.includes(cid) && !!C(cid) && typeof sprite2dDisponivel === 'function' && sprite2dDisponivel(C(cid).art);
function escNivel(cid){
  const o = S.owned[cid];
  if (o) return {lvl:o.lvl, stars:o.stars || 1, previa:false};
  const top = Math.max(1, ...Object.values(S.owned).map(x => x.lvl || 1));
  return {lvl:Math.max(30, top), stars:1, previa:true};   /* deus ainda não obtido: "prévia" para testar */
}
function escStats(cid){
  const n = escNivel(cid), k = ESC_KITS[cid], sb = 1 + .08 * (n.stars - 1);
  return {...n, hp:Math.round((1600 + n.lvl * 170) * sb * k.hp), atk:Math.round((110 + n.lvl * 13) * sb * k.atk)};
}
function escRecomendado(t){ return Math.round(250 + 85 * (t - 1)); }   /* "nível de poder" sugerido (provisório) */
function escPoder(eq){ return eq.filter(Boolean).reduce((a, cid) => { const s = escStats(cid); return a + Math.round(s.atk * .5 + s.hp * .03); }, 0); }

/* ---------------- MAPA (tela "Percurso") ---------------- */
let escSel = null, escModo3D = false;
const render_percurso3d = render_percurso;   /* protótipo antigo, ainda acessível */
render_percurso = function(){
  prepararEscadaria(S);
  if (escModo3D){ render_percurso3d(); $('b-percurso').insertAdjacentHTML('afterbegin', `<button class="btn" onclick="escModo3D=false;render_percurso()">‹ Voltar à Escadaria do Olimpo</button>`); return; }
  const E = S.escadaria, prox = Math.min(12, E.max + 1);
  if (escSel == null || escSel > prox) escSel = prox;
  const t = escSel, T = ESC.templos[t - 1], g = ESC.guardioes[ESC.guardiao(t)], feito = t <= E.max, est = E.estrelas[t] || 0;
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
        <div><b>Guardião: ${g.n}</b><small>3 ondas de inimigos e o guardião nos degraus do templo</small>
        <small>Poder recomendado: <b>${fmt(escRecomendado(t))}</b> · sua equipe: <b style="color:${escPoder(eq) >= escRecomendado(t) ? 'var(--ok)' : '#f87171'}">${fmt(escPoder(eq))}</b></small>
        <div class="esc-est">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}">★</span>`).join('')}<small>vencer · ninguém cair · em menos de 2min30</small></div></div></div>
      <div class="esc-rw">${feito ? '<span>Já conquistado: recompensas normais</span>' : `<span>1ª conquista: 💎 ${gem} (+${D.semBaixas} sem baixas)</span>`}<span>🪙 dracmas · ✦ XP · equipamento</span></div>
      <h4 class="serif">Equipe (até 3 · troque durante a luta)</h4>
      <div class="esc-eq">${ESC.deuses.map(cid => { const c = C(cid), on = E.equipe.includes(cid), ok = escDisponivel(cid), s = ok ? escStats(cid) : null;
        return `<button class="esc-deus ${on ? 'on' : ''}" ${ok ? '' : 'disabled'} style="--ec:${ELEM[c.el].c}" onclick="escAlternar('${cid}')">${heroSVG(c, {head:true})}<b>${c.n}</b><small>${ok ? `Nv ${s.lvl}${s.previa ? ' · prévia' : ''}` : 'arte em produção'}</small></button>`; }).join('')}</div>
      <div class="note">Controles: mover (WASD/setas ou direcional), <b>J</b> combo, <b>K</b> habilidade, <b>U</b> especial (energia cheia), <b>Espaço</b> esquiva, <b>1–3</b> troca de deus. Com <b>AUTO</b> a luta segue sozinha.</div>
      <button class="btn gold big" ${eq.length ? '' : 'disabled'} onclick="escIniciar(${t})">⚔ Subir ao Templo de ${T.n}</button>
      <button class="btn esc-3d" onclick="escModo3D=true;render_percurso()">Protótipo 3D antigo</button>
    </div></div>`;
  const pin = document.querySelector('.esc-pin.sel'); if (pin) pin.scrollIntoView({block:'center'});
};
function escAlternar(cid){
  const e = S.escadaria.equipe, i = e.indexOf(cid);
  if (i >= 0){ if (e.length > 1) e.splice(i, 1); } else if (e.length < 3) e.push(cid);
  save(); render_percurso();
}

/* ---------------- CENA DE AÇÃO ---------------- */
let ESCJ = null;
const ESC_VH = 540, ESC_CHAO0 = 372, ESC_CHAO1 = 520;   /* palco de referência: 540 de altura; faixa do chão (fundo → frente) */

function escIniciar(t){
  prepararEscadaria(S);
  if (t > S.escadaria.max + 1) return;
  const eq = S.escadaria.equipe.filter(escDisponivel);
  if (!eq.length){ toast('Escolha ao menos um deus com arte disponível.'); return; }
  if (ESCJ) escFechar(true);
  closeModal();
  if (BT){ BT.cancel = true; BT = null; }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const scr = $('s-escadaria'); scr.classList.add('on');
  scr.classList.toggle('toque', matchMedia('(pointer: coarse)').matches);
  ESCJ = escCriar(t, eq);
}
function escFechar(silencioso){
  const J = ESCJ; ESCJ = null;
  if (J) J.destruir();
  $('s-escadaria').classList.remove('on'); $('s-escadaria').innerHTML = '';
  if (!silencioso) openScreen('percurso');
}
function escSair(){
  if (!ESCJ) return;
  if (ESCJ.acabou){ escFechar(); return; }
  ESCJ.pausar(true);
  modal(`<h3>Sair do templo?</h3><p>O progresso desta subida será perdido.</p><div class="row"><button class="btn red" onclick="closeModal();escFechar()">Sair</button><button class="btn" onclick="closeModal();ESCJ&&ESCJ.pausar(false)">Continuar</button></div>`);
}

function escCriar(templo, equipe){
  const scr = $('s-escadaria'), R = ESC.regiao(templo);
  const fundo = ASSETS_IMG['escadaria/fundo' + R] || ASSETS_IMG['escadaria/fundo1'] || '', chaoImg = ASSETS_IMG['escadaria/chao'] || '';
  scr.innerHTML = `<div class="esc-palco" id="escPalco">
      <div class="esc-ceu" id="escCeu"></div><div class="esc-chao" id="escChao"></div>
      <div class="esc-mundo" id="escMundo"></div><div class="esc-vinheta"></div><div class="esc-clarao" id="escClarao"></div>
    </div>
    <div class="esc-hud">
      <div class="esc-time" id="escTime"></div>
      <div class="esc-meio"><b class="serif">Templo de ${ESC.templos[templo - 1].n}</b><div class="esc-prog" id="escProg"></div><small id="escRel"></small></div>
      <div class="esc-ctl"><button id="escAuto" onclick="ESCJ&&ESCJ.alternarAuto()">AUTO</button><button onclick="escSair()">✕</button></div>
    </div>
    <div class="esc-chefe" id="escChefe" hidden><b id="escChefeN"></b><div class="esc-chefe-bar"><i id="escChefeHp"></i><s id="escChefeAtr"></s></div></div>
    <div class="esc-joy" id="escJoy"><i></i></div>
    <div class="esc-bts">
      <button class="esc-b esq" data-b="esq" title="Esquiva (Espaço)">Esquiva</button>
      <button class="esc-b hab" data-b="hab" title="Habilidade (K)"><span id="escHabN"></span><i class="cd" id="escHabCd"></i></button>
      <button class="esc-b esp" data-b="esp" title="Especial (U)"><span>Especial</span><i class="en" id="escEspEn"></i></button>
      <button class="esc-b atk" data-b="atk" title="Atacar (J)">Atacar</button>
    </div>
    <div class="esc-aviso" id="escAviso"></div>
    <div class="esc-siga" id="escSiga">SIGA ›</div>
    <div class="cutin" id="escCut"></div>
    <div class="esc-res" id="escRes"></div>`;
  const palco = $('escPalco'), mundo = $('escMundo'), ceu = $('escCeu'), chaoEl = $('escChao');

  /* ---------- estado ---------- */
  const J = {templo, acabou:false, pausado:false, auto:S.settings.escAuto !== false, tempo:0, parado:0, tremor:0, lento:1,
    cam:0, arena:null, fase:'andando', onda:0, quedas:0, abates:0, ouro:0, chefe:null, proj:[], efeitos:[], raf:0, ult:0};
  const ondasDef = ESC.ondas(templo).map((lista, i) => ({x:900 + i * 1050, lista}));
  const chefeX = 900 + 3 * 1050 + 450, fimX = chefeX + 360;
  let s = 1, vw = 960;   /* escala do palco (px por unidade) e largura visível em unidades */

  /* ---------- camadas de fundo (faixas espelhadas: emendam sem costura) ---------- */
  function faixa(el, img, larg, alt){
    el.innerHTML = ''; if (!img) return;
    const n = Math.ceil(innerWidth / larg) + 3 + (Math.ceil(innerWidth / larg) + 3) % 2;
    for (let i = 0; i < n; i++){ const d = document.createElement('div'); d.className = 'esc-tile' + (i % 2 ? ' esp' : ''); d.style.cssText = `width:${larg + 1}px;height:${alt}px;left:${i * larg}px;background-image:url(${img})`; el.appendChild(d); }
    el.dataset.larg = larg;
    el.style.width = n * larg + 'px';   /* a máscara do chão acompanha a faixa inteira (antes cortava na largura da tela) */
  }
  function medir(){
    const h = palco.clientHeight || innerHeight, w = palco.clientWidth || innerWidth;
    s = h / ESC_VH; vw = w / s;
    mundo.style.transform = `scale(${s})`;
    /* fundo maior que a tela (corta o alto do céu): o espelhamento das emendas aparece menos */
    const hc = Math.round(h * 1.42);
    ceu.style.top = Math.round(-h * .2) + 'px';
    faixa(ceu, fundo, Math.round(hc * 1.5), hc);
    const ch = Math.round((ESC_VH - ESC_CHAO0 + 40) * s);
    chaoEl.style.height = ch + 'px';
    faixa(chaoEl, chaoImg, Math.round(ch * 1.5), ch);
  }
  medir();
  const onResize = () => medir();
  addEventListener('resize', onResize);

  /* ---------- unidades ---------- */
  function criarUnidade(o){
    const def = SPRITES_2D[o.sprite];
    const u = Object.assign({x:0, z:.5, vx:0, vz:0, face:1, estado:'livre', t:0, stun:0, cd:0, vivo:true, alpha:1, inv:0, voo:0}, o);
    u.el = document.createElement('div'); u.el.className = 'esc-u' + (u.chefe ? ' chefe' : '') + (u.heroi ? ' heroi' : '');
    const cv = document.createElement('canvas'); cv.className = 'esc-cv';
    u.el.innerHTML = `<div class="esc-sombra"></div>${u.heroi ? '' : `<div class="esc-hpb"><i></i></div>`}`;
    u.el.appendChild(cv); mundo.appendChild(u.el);
    u.sp = SP2D.montar(cv, o.sprite, {res:() => s});
    const caixa = sprite2dCaixa(def), H = sprite2dAltura(def), k = u.alt / H;
    u.k = k; u.bx0 = caixa[0] * k; u.by0 = caixa[1] * k;
    cv.style.width = (caixa[2] - caixa[0]) * k + 'px'; cv.style.height = (caixa[3] - caixa[1]) * k + 'px';
    cv.style.left = u.bx0 + 'px'; cv.style.top = u.by0 + 'px';
    const hpb = u.el.querySelector('.esc-hpb'); if (hpb){ hpb.style.top = (-u.alt * 1.04 - (u.voa ? 110 : 0)) + 'px'; u.hpEl = hpb.firstElementChild; }
    u.sombra = u.el.querySelector('.esc-sombra'); u.sombra.style.width = Math.max(90, u.alt * .42) + 'px';
    u.pose = 'idle';
    return u;
  }
  const pose = (u, p) => { if (u.pose !== p){ u.pose = p; u.sp.acao(p); } };
  const yDe = z => ESC_CHAO0 + z * (ESC_CHAO1 - ESC_CHAO0);
  const escDe = z => .86 + .16 * z;

  /* heróis: um em campo, os outros na reserva (recuperam vida) */
  const herois = equipe.map(cid => { const st = escStats(cid); return {cid, kit:ESC_KITS[cid], st, hp:st.hp, max:st.hp, energia:0, cdHab:0, vivo:true, u:null}; });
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
  function criarInimigo(tipo, x, z, chefe){
    const b = chefe ? ESC.guardioes[tipo] : ESC.inimigos[tipo], f = chefe ? ESC.fatorChefe(templo) : ESC.fatorHp(templo);
    const u = criarUnidade({sprite:'inimigo-' + tipo, tipo, chefe:!!chefe, alt:b.alt, x, z, voa:!!b.voa, base:b,
      hp:Math.round(b.hp * f), max:Math.round(b.hp * f), atk:Math.round(b.atk * ESC.fatorAtk(templo)), estado:'andar', cd:.6 + Math.random() * .8});
    u.face = -1; u.sp.virar(true);
    u.el.style.opacity = 0; u.alpha = 0; u.entrando = .45;
    inimigos.push(u);
    return u;
  }

  /* ---------- efeitos visuais (mundo) ---------- */
  function fxDom(html, x, y, cls, ms, kf){
    const d = document.createElement('div'); d.className = 'esc-fx ' + (cls || ''); d.innerHTML = html;
    d.style.left = x + 'px'; d.style.top = y + 'px'; mundo.appendChild(d);
    const a = d.animate(kf || [{opacity:1}, {opacity:0}], {duration:ms, easing:'ease-out', fill:'forwards'});
    a.finished.then(() => d.remove()).catch(() => d.remove());
    return d;
  }
  function numero(u, v, tipo){
    const y = yDe(u.z) - u.alt * .8 - (u.voa ? u.voo : 0);
    fxDom(fmt(v), u.x + (Math.random() * 40 - 20), y, 'esc-num ' + (tipo || ''), 900,
      [{transform:'translate(-50%,0) scale(.5)', opacity:0}, {transform:'translate(-50%,-26px) scale(1.15)', opacity:1, offset:.2}, {transform:'translate(-50%,-70px) scale(1)', opacity:0}]);
  }
  function arte(k, x, y, w, h, kf, ms, filtro){
    const src = typeof vfxAlfa === 'function' && vfxAlfa(k); if (!src) return null;
    const d = fxDom(`<img src="${src}" alt="">`, x, y, 'esc-arte', ms, kf);
    d.style.width = w + 'px'; d.style.height = h + 'px'; if (filtro) d.style.filter = filtro;
    return d;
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
  function faisca(x, y, big, filtro){
    const w = big ? 220 : 150;
    arte('vfx/hades-impacto', x, y, w, w, [{transform:`translate(-50%,-50%) rotate(${Math.random() * 360}deg) scale(.4)`, opacity:1}, {transform:'translate(-50%,-50%) scale(1.15)', opacity:0}], 280, filtro);
  }
  function corte(x, y, face, big, filtro){
    const w = big ? 420 : 300, r = (face > 0 ? -14 : 194) + Math.random() * 20 - 10;
    arte('vfx/hades-corte', x, y, w, w / 4, [{transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(.25)`, opacity:1}, {transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(1.05)`, opacity:1, offset:.35}, {transform:`translate(-50%,-50%) rotate(${r}deg) scaleX(1.2)`, opacity:0}], 300, filtro);
  }
  function ondaFx(x, y, face, larg, cor){
    const d = fxDom(`<svg viewBox="0 0 200 120" width="${larg}" height="${larg * .6}"><defs><linearGradient id="og${J.tempo | 0}" x1="0" x2="1"><stop offset="0" stop-color="${cor}" stop-opacity="0"/><stop offset=".6" stop-color="${cor}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path d="M10 110 Q60 10 150 18 Q190 22 196 60 Q160 40 120 52 Q70 70 40 112Z" fill="url(#og${J.tempo | 0})" opacity=".85"/><path d="M150 18 Q190 22 196 60" stroke="#fff" stroke-width="5" fill="none"/></svg>`,
      x, y, 'esc-onda', 420, [{transform:`translate(-50%,-80%) scaleX(${face}) scale(.6)`, opacity:1}, {transform:`translate(-50%,-80%) scaleX(${face}) scale(1.1)`, opacity:0}]);
    return d;
  }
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
    const H = heroi(), crit = Math.random() < .12;
    let v = H.st.atk * mult * (.9 + Math.random() * .2) * (crit ? 1.6 : 1) * (1 - (alvo.base.def || 0));
    v = Math.max(1, Math.round(v));
    alvo.hp -= v; numero(alvo, v, crit ? 'crit' : '');
    alvo.sp.acao('dano');
    if (!alvo.chefe || o.forte){ alvo.stun = Math.max(alvo.stun, o.stun || .22); if (alvo.estado === 'preparo') alvo.estado = 'andar'; }
    alvo.vx += (o.empurrao || 60) * (alvo.x >= H.u.x ? 1 : -1) * (alvo.chefe ? .25 : 1);
    H.energia = Math.min(100, H.energia + (o.energia != null ? o.energia : 6));
    if (alvo.hp <= 0) morrer(alvo);
    return v;
  }
  function morrer(e){
    e.vivo = false; e.estado = 'morto'; e.t = 0; J.abates++;
    som(e.chefe ? 'pesado' : 'morte', {intervalo:60});
    const y = yDe(e.z) - e.alt * .5;
    respingo(e.x, y, e.chefe ? '#ffd27a' : '#c9b8ff', e.chefe ? 2.4 : 1.2);
    const ouro = Math.round((e.chefe ? 400 : 25) * (1 + .15 * templo)); J.ouro += ouro;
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
    const v = Math.max(1, Math.round(fonte.atk * mult * (.9 + Math.random() * .2)));
    H.hp -= v; numero(u, v, 'heroi');
    H.energia = Math.min(100, H.energia + 4);
    u.sp.acao('dano'); som('dano', {intervalo:80}); tremer(o.forte ? 14 : 5);
    if (o.forte){ u.estado = 'dano'; u.t = 0; u.vx = (u.x >= fonte.x ? 1 : -1) * 320; }
    if (H.hp <= 0){ H.hp = 0; H.vivo = false; J.quedas++; u.estado = 'morto'; u.t = 0; som('morte'); }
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
    if (k.tipo === 'corpo'){
      const alvos = noAlcance(u, k.alcance * (forte ? 1.25 : 1));
      corte(u.x + u.face * 120, y, u.face, forte);
      som(alvos.length ? 'corte' : 'golpe');
      alvos.forEach(e => { causar(e, mult, {empurrao:forte ? 200 : 70, stun:forte ? .5 : .22}); faisca(e.x, yDe(e.z) - e.alt * .5 - (e.voa ? e.voo : 0), forte); });
      if (alvos.length){ pausaImpacto(forte ? .07 : .04); tremer(forte ? 9 : 3); }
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
    } else {   /* onda: estocada com jorro d'água */
      const alvos = noAlcance(u, k.alcance * (forte ? 1.2 : 1), .24);
      ondaFx(u.x + u.face * 150, yDe(u.z) - 40, u.face, forte ? 320 : 230, k.cor);
      som('agua', {intervalo:90});
      alvos.forEach(e => { causar(e, mult, {empurrao:forte ? 260 : 90, stun:forte ? .5 : .22}); respingo(e.x, yDe(e.z) - e.alt * .5, k.cor, .9); });
      if (forte) projetil({x:u.x + u.face * 120, z:u.z, vx:u.face * 760, vida:.55, mult:.9, cor:k.cor, tipo:'onda'});
      if (alvos.length) pausaImpacto(.04);
    }
  }
  function habilidade(H){
    const u = H.u, k = H.kit;
    H.cdHab = k.hab.cd; u.estado = 'hab'; u.t = 0; pose(u, 'habilidade');
    aviso(`<small>${C(H.cid).n}</small>${k.hab.n}`, 900, 'hab');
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
      } else {
        som('agua');
        projetil({x:u.x + u.face * 80, z:u.z, vx:u.face * 820, vida:.9, mult:2.4, cor:k.cor, tipo:'onda', grande:true, empurrao:200});
      }
      if (H.u){ H.u.estado = 'livre'; pose(H.u, 'idle'); }
    }, 300);
  }
  function especial(H){
    const u = H.u, k = H.kit, art = C(H.cid).art;
    H.energia = 0; u.estado = 'esp'; u.t = 0; u.inv = 2; pose(u, 'habilidade');
    J.parado = 1.05; som('especial');
    const el = $('escCut'); el.className = 'cutin ci-hero ci-ilustrada';
    el.style.setProperty('--ec', k.cor);
    el.innerHTML = `<div class="ci-splash r-${art}"></div><div class="ci-txt"><small>${C(H.cid).n}</small><b>${k.esp}</b></div>`;
    void el.offsetWidth; el.classList.add('on');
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
      } else {
        const d = fxDom(`<svg viewBox="0 0 400 240" width="${vw * .9}" height="${vw * .5}"><defs><linearGradient id="mar" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0b3d5c"/><stop offset=".6" stop-color="#3fe0d0"/><stop offset="1" stop-color="#e8fbff"/></linearGradient></defs><path d="M0 240 L0 140 Q80 40 200 30 Q330 20 380 90 Q340 70 300 80 Q360 120 400 140 L400 240Z" fill="url(#mar)" opacity=".9"/></svg>`, J.cam - vw * .4, yDe(1) + 20, 'esc-mare', 1100,
          [{transform:'translate(0,-100%)', opacity:.95}, {transform:`translate(${vw * 1.2}px,-100%)`, opacity:.9, offset:.85}, {transform:`translate(${vw * 1.4}px,-100%)`, opacity:0}]);
        tela.forEach((e, i) => setTimeout(() => { respingo(e.x, yDe(e.z) - e.alt * .4, k.cor, 2); causar(e, 5, {stun:.9, forte:true, empurrao:320, energia:0}); }, 200 + (e.x - J.cam) / vw * 700));
        clarao('rgba(160,240,235,.45)', 500);
      }
      tremer(18);
      setTimeout(() => { if (H.u){ H.u.estado = 'livre'; pose(H.u, 'idle'); } }, 450);
    }, 1050);
  }
  function esquivar(H, dir){
    const u = H.u;
    u.estado = 'esq'; u.t = 0; u.inv = .34; u.cdEsq = .75;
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
  function projetil(p){
    p.atingidos = new Set();
    p.el = fxDom(`<svg viewBox="0 0 200 120" width="${p.grande ? 260 : 180}" height="${p.grande ? 156 : 108}"><path d="M10 110 Q60 10 150 18 Q190 22 196 60 Q160 40 120 52 Q70 70 40 112Z" fill="${p.cor}" opacity=".8"/><path d="M150 18 Q190 22 196 60" stroke="#fff" stroke-width="6" fill="none"/></svg>`, p.x, yDe(p.z) - 30, 'esc-proj', p.vida * 1000, [{opacity:1}, {opacity:1, offset:.8}, {opacity:0}]);
    p.el.style.setProperty('--s', p.vx < 0 ? -1 : 1);
    J.proj.push(p);
  }

  /* ---------- entrada do jogador ---------- */
  const tecla = {}, toque = {mx:0, mz:0, ativo:false}, apertos = {};
  const onKey = e => {
    if (!ESCJ || J.acabou) return;
    const d = e.type === 'keydown', c = e.code;
    if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c)){ tecla[c] = d; e.preventDefault(); }
    if (!d || e.repeat) return;
    const m = {KeyJ:'atk', KeyK:'hab', KeyU:'esp', Space:'esq', ShiftLeft:'esq', ShiftRight:'esq'}[c];
    if (m){ apertos[m] = true; e.preventDefault(); }
    if (c === 'KeyT') J.api.alternarAuto();
    if (c === 'Escape') escSair();
    if (/^Digit[1-3]$/.test(c)) trocar(+c.slice(5) - 1);
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  scr.querySelectorAll('.esc-b').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); apertos[b.dataset.b] = true; b.classList.add('ap'); setTimeout(() => b.classList.remove('ap'), 120); }));
  const joy = $('escJoy'), jb = joy.firstElementChild;
  let joyId = null;
  const joyMove = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const m = Math.hypot(dx, dy); if (m > 1){ dx /= m; dy /= m; }
    toque.mx = Math.abs(dx) > .15 ? dx : 0; toque.mz = Math.abs(dy) > .2 ? dy : 0; jb.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; };
  joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); toque.ativo = true; joyMove(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  const joyFim = e => { if (e.pointerId !== joyId) return; joyId = null; toque.mx = toque.mz = 0; toque.ativo = false; jb.style.transform = ''; };
  joy.addEventListener('pointerup', joyFim); joy.addEventListener('pointercancel', joyFim);

  /* ---------- HUD ---------- */
  function hudTime(){
    $('escTime').innerHTML = herois.map((H, i) => `<button class="esc-ret ${i === ativo ? 'ativo' : ''} ${H.vivo ? '' : 'caiu'}" style="--ec:${H.kit.cor}" onclick="ESCJ&&ESCJ.trocar(${i})" title="${C(H.cid).n} (${i + 1})">
      <div class="esc-ret-f">${SP2D.rostoHTML(C(H.cid).art)}</div><div class="esc-ret-b"><b>${C(H.cid).n}</b><div class="hp"><i style="width:${H.hp / H.max * 100}%"></i></div><div class="en"><i style="width:${H.energia}%"></i></div></div></button>`).join('');
    const H = heroi(); $('escHabN').textContent = H.kit.hab.n;
  }
  function hudProg(){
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
    $('escRel').textContent = `${m}:${String(sec).padStart(2, '0')} · ${J.abates} abates`;
    if (J.chefe){ $('escChefeHp').style.width = Math.max(0, J.chefe.hp / J.chefe.max * 100) + '%'; }
  }

  /* ---------- IA do modo automático ---------- */
  function decidirAuto(H, ent){
    const u = H.u, k = H.kit;
    const vivos = inimigos.filter(e => e.vivo && e.entrando <= 0);
    const chefe = J.chefe && J.chefe.vivo ? J.chefe : null;
    if (chefe && chefe.estado === 'preparo' && chefe.golpe === 'esmagar' && Math.abs(chefe.alvoX - u.x) < 230 && u.cdEsq <= 0){ ent.esq = true; ent.dir = u.x < chefe.alvoX ? -1 : 1; return; }
    if (!vivos.length){ if (!J.arena) ent.mx = 1; return; }
    const alvo = vivos.sort((a, b) => Math.abs(a.x - u.x) + Math.abs(a.z - u.z) * 300 - Math.abs(b.x - u.x) - Math.abs(b.z - u.z) * 300)[0];
    const dist = k.tipo === 'raio' ? 330 : k.alcance * .6, lado = alvo.x >= u.x ? 1 : -1;
    const ix = alvo.x - lado * dist;
    if (Math.abs(ix - u.x) > 30) ent.mx = Math.sign(ix - u.x);
    if (Math.abs(alvo.z - u.z) > .08) ent.mz = Math.sign(alvo.z - u.z);
    ent.olhar = lado;
    if (Math.abs(alvo.x - u.x) < k.alcance && Math.abs(alvo.z - u.z) < .25) ent.atk = true;
    if (H.cdHab <= 0 && (noAlcance(u, 420, .4).length >= 2 || (chefe && Math.abs(chefe.x - u.x) < 450))) ent.hab = true;
    if (H.energia >= 100 && (vivos.length >= 3 || chefe)) ent.esp = true;
    if (H.hp < H.max * .3 && cdTroca <= 0){ const j = herois.findIndex((X, i) => i !== ativo && X.vivo && X.hp > X.max * .6); if (j >= 0) ent.troca = j; }
  }

  /* ---------- herói: atualização ---------- */
  function atualizarHeroi(dt){
    const H = heroi(); if (!H || !H.u) return;
    const u = H.u, k = H.kit;
    u.inv = Math.max(0, u.inv - dt); u.cdEsq = Math.max(0, (u.cdEsq || 0) - dt); H.cdHab = Math.max(0, H.cdHab - dt);
    u.t += dt;
    if (u.estado === 'morto'){
      u.alpha = Math.max(0, 1 - u.t / .7);
      if (u.t > .8){ const j = herois.findIndex(X => X.vivo); if (j >= 0) entrarHeroi(j, u.x, u.z, true); else fimDeJogo(false); }
      return;
    }
    const ent = {mx:0, mz:0, atk:apertos.atk, hab:apertos.hab, esp:apertos.esp, esq:apertos.esq, dir:0, olhar:0, troca:-1};
    ent.mx = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0) || toque.mx;
    ent.mz = (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - (tecla.KeyW || tecla.ArrowUp ? 1 : 0) || toque.mz;
    const manual = ent.mx || ent.mz || ent.atk || ent.hab || ent.esp || ent.esq;
    if (J.auto && !manual) decidirAuto(H, ent);
    if (ent.troca >= 0) trocar(ent.troca);
    if (u.estado === 'dano'){ u.vx *= Math.pow(.02, dt); if (u.t > .3){ u.estado = 'livre'; } }
    else if (u.estado === 'esq'){ u.vx *= Math.pow(.004, dt); if (u.t > .3){ u.estado = 'livre'; u.sp.virar(u.face < 0); } }
    else if (u.estado === 'golpe'){
      const dur = u.combo === 2 ? .42 : .3, imp = u.combo === 2 ? .16 : .1;
      if (!u.bateu && u.t >= imp){ u.bateu = true; pose(u, 'impacto'); golpear(H); u.vx = u.face * (u.combo === 2 ? 520 : 200); }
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
        const vel = 290;
        u.vx = ent.mx * vel; u.vz = ent.mz * .95;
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
    const min = J.arena ? J.arena[0] : J.cam + 60, max = J.arena ? J.arena[1] : fimX + 200;
    u.x = Math.max(min, Math.min(max, u.x));
    apertos.atk = apertos.hab = apertos.esp = apertos.esq = false;
  }
  function iniciarGolpe(u){
    u.estado = 'golpe'; u.t = 0; u.bateu = false; u.fila = false; u.sp.virar(u.face < 0);
    pose(u, u.combo === 2 && heroi().kit.tipo !== 'raio' ? 'avanco' : 'preparo');
    if (u.combo === 2) setTimeout(() => { if (u.estado === 'golpe' && !u.bateu) pose(u, 'preparo'); }, 70);
    som('golpe', {intervalo:60});
  }

  /* ---------- inimigos: atualização ---------- */
  function atualizarInimigos(dt){
    const H = heroi(), h = H && H.u;
    for (const e of inimigos){
      e.t += dt;
      if (e.entrando > 0){ e.entrando -= dt; e.alpha = Math.min(1, 1 - e.entrando / .45); }
      if (e.estado === 'morto'){ e.alpha = Math.max(0, 1 - e.t / .6); continue; }
      e.vx *= Math.pow(.02, dt); e.x += e.vx * dt;
      if (e.voa) e.voo = 110 + Math.sin(J.tempo * 3 + e.x) * 14 - (e.estado === 'ataque' ? 90 * Math.max(0, 1 - e.t / .3) : 0);
      if (e.stun > 0){ e.stun -= dt; pose(e, 'idle'); continue; }
      if (!h || !H.vivo) { pose(e, 'idle'); continue; }
      const b = e.base, dx = h.x - e.x, dz = h.z - e.z;
      e.face = dx >= 0 ? 1 : -1; e.sp.virar(e.face < 0);
      e.cd -= dt;
      if (e.estado === 'andar'){
        const longe = Math.abs(dx) > b.alcance * .85;
        /* espaçamento entre inimigos */
        let sep = 0; inimigos.forEach(o => { if (o !== e && o.vivo && Math.abs(o.x - e.x) < 70 && Math.abs(o.z - e.z) < .15) sep += (e.x - o.x) >= 0 ? 1 : -1; });
        e.x += ((longe ? Math.sign(dx) * b.vel : 0) + sep * 60) * dt;
        if (Math.abs(dz) > .05) e.z += Math.sign(dz) * .35 * dt;
        pose(e, 'idle');
        if (!longe && Math.abs(dz) < .2 && e.cd <= 0){
          e.estado = 'preparo'; e.t = 0; e.sp.acao('preparo'); e.sp.clarao(.35);
          e.golpe = e.chefe && (e.serie = (e.serie || 0) + 1) % 3 === 0 ? 'esmagar' : 'golpe';
          if (e.golpe === 'esmagar'){ e.alvoX = h.x; e.alvoZ = h.z; e.marca = chao(h.x, h.z, 200, '#ff3d39', b.prep * 1.5 * 1000, 'perigo'); som('pesado', {intervalo:0}); }
          else if (e.chefe) chao(e.x + e.face * b.alcance * .55, e.z, b.alcance * .6, '#ffb03a', b.prep * 1000);
        }
      } else if (e.estado === 'preparo'){
        const dur = e.golpe === 'esmagar' ? b.prep * 1.5 : b.prep;
        if (e.t >= dur){
          e.estado = 'ataque'; e.t = 0; pose(e, 'impacto'); som(e.chefe ? 'pesado' : 'golpe', {intervalo:60});
          if (e.golpe === 'esmagar'){
            tremer(16); respingo(e.alvoX, yDe(e.alvoZ) - 10, '#ff9a5a', 2.2);
            if (Math.abs(h.x - e.alvoX) < 200 && Math.abs(h.z - e.alvoZ) < .32) sofrer(2.3, e, {forte:true});
          } else {
            e.x += e.face * (e.chefe ? 40 : 30);
            if (Math.abs(h.x - e.x) < b.alcance && (h.x - e.x) * e.face > -30 && Math.abs(h.z - e.z) < (e.chefe ? .3 : .2)) sofrer(e.chefe ? 1.3 : 1, e, {forte:e.chefe});
            if (e.chefe) tremer(8);
          }
        }
      } else if (e.estado === 'ataque'){
        if (e.t > .38){ e.estado = 'andar'; e.cd = b.cd * (.75 + Math.random() * .5); pose(e, 'idle'); }
      }
      e.z = Math.max(0, Math.min(1, e.z));
    }
    for (let i = inimigos.length - 1; i >= 0; i--){ const e = inimigos[i]; if (e.estado === 'morto' && e.t > .65){ e.el.remove(); inimigos.splice(i, 1); } }
  }
  function atualizarProjeteis(dt){
    for (let i = J.proj.length - 1; i >= 0; i--){
      const p = J.proj[i]; p.vida -= dt; p.x += p.vx * dt;
      p.el.style.left = p.x + 'px';
      inimigos.forEach(e => { if (e.vivo && !p.atingidos.has(e) && Math.abs(e.x - p.x) < 90 && Math.abs(e.z - p.z) < .3){ p.atingidos.add(e); causar(e, p.mult, {empurrao:p.empurrao || 120, stun:.4}); respingo(e.x, yDe(e.z) - e.alt * .5, p.cor, .9); } });
      if (p.vida <= 0) J.proj.splice(i, 1);
    }
  }

  /* ---------- roteiro da subida ---------- */
  function atualizarFase(){
    const h = heroi() && heroi().u; if (!h) return;
    if (J.fase === 'andando'){
      const o = ondasDef[J.onda];
      if (o && h.x >= o.x - 160){
        J.fase = 'onda'; J.arena = [o.x - vw * .5 + 40, o.x + vw * .5 - 60];
        o.lista.forEach((tipo, i) => {
          const daDireita = i % 3 !== 2 || J.onda === 0;
          const x = daDireita ? o.x + vw * .5 + 60 + i * 70 : o.x - vw * .5 - 60 - i * 40;
          const e = criarInimigo(tipo, x, .15 + Math.random() * .75);
          e.x = x; e.entrando = .45 + i * .15;
        });
        aviso(`<small>Onda ${J.onda + 1} de ${ondasDef.length}</small>Inimigos à frente!`, 1200);
        $('escSiga').classList.remove('on'); hudProg();
      } else if (!o && h.x >= chefeX - 380){
        J.fase = 'chefe'; J.arena = [chefeX - vw * .62, chefeX + vw * .3];
        const tipo = ESC.guardiao(templo), e = criarInimigo(tipo, chefeX + 120, .45, true);
        J.chefe = e; e.entrando = .9;
        $('escChefe').hidden = false; $('escChefeN').textContent = ESC.guardioes[tipo].n;
        aviso(`<small>Guardião do Templo de ${ESC.templos[templo - 1].n}</small>${ESC.guardioes[tipo].n}`, 1800, 'chefe');
        som('pesado'); tremer(12); $('escSiga').classList.remove('on'); hudProg();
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
      const [k, alt] = props[i % props.length]; if (!ASSETS_IMG[k]) continue;
      const d = document.createElement('div'); d.className = 'esc-prop'; d.style.cssText = `left:${x}px;top:${ESC_CHAO0 + 8}px;height:${alt * (.8 + (i % 3) * .12)}px;background-image:url(${ASSETS_IMG[k]})`;
      if (k.endsWith('braseiro')) d.classList.add('fogo');
      mundo.appendChild(d);
    }
    if (ASSETS_IMG['escadaria/templo']){
      const d = document.createElement('div'); d.className = 'esc-templo'; d.style.cssText = `left:${chefeX + 170}px;top:${ESC_CHAO0 + 30}px;background-image:url(${ASSETS_IMG['escadaria/templo']});--tc:${ESC.templos[templo - 1].cor}`;
      mundo.appendChild(d);
    }
  }

  /* ---------- quadro ---------- */
  function quadro(agora){
    J.raf = requestAnimationFrame(quadro);
    if (pularQuadro(J, agora)) return;   /* limite de fps escolhido (padrão: taxa da tela, até 120+) */
    const real = Math.min(.05, Math.max(0, (agora - (J.ult || agora)) / 1000)); J.ult = agora;
    if (J.pausado || document.hidden) return;
    let dt = real * J.lento;
    if (J.parado > 0){ J.parado -= real; dt = 0; }
    J.tempo += dt;
    cdTroca = Math.max(0, cdTroca - dt);
    herois.forEach((X, i) => { if (i !== ativo && X.vivo) X.hp = Math.min(X.max, X.hp + X.max * .02 * dt); });
    if (dt > 0){ atualizarHeroi(dt); atualizarInimigos(dt); atualizarProjeteis(dt); atualizarFase(); }
    /* câmera */
    const h = heroi() && heroi().u;
    if (h){
      let alvo = h.x - vw * .36;
      if (J.arena) alvo = Math.max(J.arena[0] - 40, Math.min(J.arena[1] + 60 - vw, alvo));
      J.cam += (Math.max(0, alvo) - J.cam) * Math.min(1, real * 6);
    }
    J.tremor *= Math.pow(.02, real);
    const tx = (Math.random() - .5) * J.tremor, ty = (Math.random() - .5) * J.tremor;
    mundo.style.transform = `scale(${s}) translate(${-J.cam + tx / s}px,${ty / s}px)`;
    const desl = (el, fator) => { const L = +el.dataset.larg || 1; el.style.transform = `translateX(${-((J.cam * s * fator) % (L * 2)) + tx * fator}px)`; };
    desl(ceu, .22); desl(chaoEl, 1);
    /* unidades */
    const todos = inimigos.concat(h ? [h] : []);
    for (const u of todos){
      const y = yDe(u.z), es = escDe(u.z) * (u.heroi ? 1 : 1);
      u.el.style.transform = `translate(${u.x}px,${y - (u.voa ? u.voo : 0)}px) scale(${es})`;
      u.el.style.zIndex = 100 + Math.round(u.z * 300);
      u.el.style.opacity = u.alpha * (u.inv > 0 && u.heroi && u.estado !== 'esp' ? .75 : 1);
      if (u.voa) u.sombra.style.transform = `translate(-50%,${u.voo}px) scale(${.6 + .4 * (1 - u.voo / 140)})`;
      if (u.hpEl) u.hpEl.style.width = Math.max(0, u.hp / u.max * 100) + '%';
    }
    hudQuadro(real);
  }

  /* ---------- fim ---------- */
  function fimDeJogo(venceu){
    if (J.acabou) return; J.acabou = true;
    cancelAnimationFrame(J.raf); J.raf = requestAnimationFrame(function parado(t){ J.raf = requestAnimationFrame(parado); });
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
      item = newItem(pick(SLOTS).id, pickRarity(EQ_RAR, [30 - templo, 30, 22, 12 + templo * .6, 4 + templo * .3, .4 + templo * .05])); S.storage.push(item);
      if (['epico', 'lendario', 'primevo'].includes(item.r)) S.side.epicGot = 1;
      linhas.push(`<span style="color:${RAR[item.r].hex}">${itemSVG(item.slot, item.r)} ${item.name}</span>`);
      E.max = Math.max(E.max, templo); E.estrelas[templo] = Math.max(E.estrelas[templo] || 0, est);
    }
    /* XP para os deuses já obtidos que participaram */
    const xpLin = [];
    herois.forEach(H => {
      const o = S.owned[H.cid]; if (!o) return;
      const xp = Math.round((venceu ? 60 : 20) + 18 * templo); o.xp = (o.xp || 0) + xp; const antes = o.lvl;
      while (o.xp >= soloXpNeed(o.lvl) && canLevel(o)){ o.xp -= soloXpNeed(o.lvl); o.lvl++; }
      xpLin.push(`${C(H.cid).n} +${xp} XP${o.lvl > antes ? ` · <b class="lvup">Nv ${antes} → ${o.lvl}</b>` : ''}`);
    });
    if (J.abates) { addDaily('percurso'); gainXp(Math.round(J.abates * 2 + (venceu ? 20 : 0))); }
    save(); renderHud();
    som(venceu ? 'vitoria' : 'derrota');
    const prox = venceu && templo < 12 && templo + 1 <= E.max + 1;
    $('escRes').innerHTML = `<div class="esc-res-box ${venceu ? 'win' : 'lose'}">
      <small class="kicker">Templo de ${ESC.templos[templo - 1].n}</small><h2>${venceu ? 'Templo conquistado' : 'Derrota'}</h2>
      ${venceu ? `<div class="stars">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</span>`).join('')}</div>
        <ul class="conds"><li class="ok">✔ Vencer o guardião</li><li class="${J.quedas === 0 ? 'ok' : ''}">${J.quedas === 0 ? '✔' : '✖'} Ninguém caiu</li><li class="${J.tempo < 150 ? 'ok' : ''}">${J.tempo < 150 ? '✔' : '✖'} Menos de 2min30 (${Math.floor(J.tempo / 60)}:${String(Math.floor(J.tempo % 60)).padStart(2, '0')})</li></ul>
        <div class="rw">${linhas.map(l => `<span>${l}</span>`).join('')}</div>` : `<p>Os deuses recuaram. Evolua os heróis ou use a esquiva nos ataques marcados no chão.</p>`}
      ${xpLin.length ? `<p class="esc-xp">${xpLin.join(' · ')}</p>` : '<p class="esc-xp">Deuses em prévia não recebem XP.</p>'}
      <div class="row">${prox ? `<button class="btn gold" onclick="escIniciar(${templo + 1})">Próximo templo ›</button>` : ''}<button class="btn" onclick="escIniciar(${templo})">↻ Repetir</button><button class="btn" onclick="escFechar()">Mapa</button></div></div>`;
    $('escRes').classList.add('on');
  }

  /* ---------- início ---------- */
  cenario();
  entrarHeroi(0, 220, .55, false);
  hudProg(); hudTime();
  aviso(`<small>Escadaria do Olimpo · Templo ${templo}</small>Templo de ${ESC.templos[templo - 1].n}`, 1800, 'inicio');
  $('escSiga').classList.add('on');
  J.raf = requestAnimationFrame(quadro);
  J.api = {
    templo,
    trocar,
    alternarAuto(){ J.auto = !J.auto; S.settings.escAuto = J.auto; save(); },
    pausar(v){ J.pausado = v; },
    get acabou(){ return J.acabou; },
    estado:() => ({fase:J.fase, onda:J.onda, inimigos:inimigos.filter(e => e.vivo).length, heroi:heroi().cid, hp:heroi().hp, chefe:!!J.chefe, tempo:J.tempo, x:heroi().u && heroi().u.x}),
    _j:J, _herois:herois, _inimigos:inimigos, _fim:fimDeJogo,
    destruir(){ cancelAnimationFrame(J.raf); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('resize', onResize); }
  };
  return J.api;
}
