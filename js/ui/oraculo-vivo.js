/* =========================================================
   ORÁCULO VIVO (v0.20) — banners que se mexem e uma invocação com cena própria.
   Inspiração de GÊNERO (banners de gacha com o herói animado, luz e partículas; revelação carta a carta com
   entrada especial para os raros). Arte, layout e efeitos são do KLEOS: nada copiado de outro jogo.
   Só aparência: taxas, garantias, custos e resultados continuam vindo de invocar() (js/core/invocacao.js),
   e a grade de resultados (#gres) continua sendo preenchida como antes.
   ========================================================= */
const ORV = {
  vitrine:{ciclo:7.5, pose:2.6},          /* s: a cada ciclo o herói em destaque faz uma pose pintada e volta à parada */
  cena:{abrir:1250, passo:640, cartas:700, voar:820, virar:220, fim:450, corte:2700, vulto:650},   /* ms da cena de invocação (provisório): chamado, cada passo do presságio, cartas, voo, virada; vulto = espera a mais com a silhueta (Lendário+) */
  ordem:['comum', 'incomum', 'raro', 'epico', 'lendario', 'mitico', 'primevo'],
};
const orvRaro = r => ORV.ordem.indexOf(r) >= ORV.ordem.indexOf('lendario');
const orvRgb = hex => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const orvAnimar = () => !(S.settings && S.settings.fxReduz) && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- vitrine: o herói pintado VIVO (mesmo motor de malha das batalhas) ---------- */
function orvHeroi(id, cls){
  const c = C(id), def = c && SPRITES_2D[c.art];
  if (!def || typeof SP2D !== 'object' || !SP2D.usaGL() || !sprite2dDisponivel(c.art)) return `<div class="or-h ${cls}">${heroSVG(c)}</div>`;
  const cx = sprite2dCaixa(def), W = cx[2] - cx[0], H = cx[3] - cx[1];
  /* a caixa tem um pouco de espaço abaixo dos pés: desce o canvas para os pés pousarem na base */
  return `<div class="or-h ${cls} viva"><canvas class="or-sp" data-sp="${c.art}" data-cid="${id}" style="aspect-ratio:${W} / ${H};transform:translateY(${(cx[3] / H * 100).toFixed(2)}%)"></canvas></div>`;
}
let orvTimer = 0;
function oraculoVitrineViva(){
  const palco = $('altar'); if (!palco) return;
  const tc = getComputedStyle(palco).getPropertyValue('--tc').trim() || '#e6b84f';
  const luz = {cor:orvRgb(tc), forca:.5, dir:[-.35, -1], amb:[1.02, 1.01, 1], banho:.12};
  palco.querySelectorAll('canvas.or-sp').forEach(cv => {
    if (cv._sp) return;
    cv._sp = SP2D.montar(cv, cv.dataset.sp, {luz});
  });
  if (typeof ofxBanner === 'function') ofxBanner(palco);   /* v0.22: partículas, runas e paralaxe */
  clearInterval(orvTimer);
  if (!orvAnimar()) return;
  let vez = 0;
  orvTimer = setInterval(() => {
    const cv = document.querySelector('#altar .or-h.princ canvas.or-sp');
    if (!cv || !cv.isConnected || !$('s-gacha').classList.contains('on')){ clearInterval(orvTimer); return; }
    if (summoning || document.hidden) return;
    const sp = cv._sp; if (!sp) return;
    const def = SPRITES_2D[cv.dataset.sp], tem = p => def.poses[p] && ASSETS_IMG[def.poses[p].k];
    /* alterna: comemora (pose de vitória pintada) e mostra o golpe (ataque/habilidade), sempre voltando à parada */
    const pose = vez++ % 2 === 0 && tem('vitoria') ? 'vitoria' : tem('habilidade') ? 'habilidade' : 'impacto';
    if (pose === 'vitoria') sp.acao('vitoria'); else { sp.acao('preparo'); setTimeout(() => cv.isConnected && sp.acao(pose), 260); }
    setTimeout(() => cv.isConnected && sp.acao('idle'), ORV.vitrine.pose * 1000);
    const pl = $('altar'); if (pl){ pl.classList.remove('pulso'); void pl.offsetWidth; pl.classList.add('pulso');
      if (typeof ofxPulsoBanner === 'function') setTimeout(() => pl.isConnected && ofxPulsoBanner(pl), pose === 'vitoria' ? 180 : 440); }
  }, ORV.vitrine.ciclo * 1000);
}

/* ---------- a cena da invocação (v0.22: presságio, feixe do céu e cartas que saem da luz) ----------
   Chamado: o círculo de runas acende e as partículas são sugadas para ele. Feixe: a luz desce do céu.
   Presságio: o feixe sobe de cor, passo a passo, até a MAIOR raridade tirada (mármore → vinho → ouro → ouro branco
   do Mítico / carmesim do Primevo), com tremor e som próprio em cada passo. Cartas: saem voando do feixe; as
   raras brilham pelo verso antes de virar. Lendário e acima: entrada especial com o especial gravado e a voz. */
const ORV_PRESSAGIO = [
  {r:'raro', cor:'#d9cfbf'}, {r:'epico', cor:'#b0384c', som:'inv-sobe'}, {r:'lendario', cor:'#ffc34d', som:'inv-ouro'},
  {r:'mitico', cor:'#ffffff', som:'inv-mitico', arco:true}, {r:'primevo', cor:'#ff3b4f', som:'inv-mitico'},
];
const ORV_SONS = ['inv-carga', 'inv-raio', 'inv-sobe', 'inv-ouro', 'inv-mitico', 'inv-carta', 'inv-revela'];
const ORV_ARCO = ['#fff2c4', '#ffd36a', '#e6b84f', '#c98a3a', '#ffffff'];   /* v1.06: Mítico em ouro branco e bronze (sem azul) */
let orvCena = null;
function orvFechar(){
  if (!orvCena) return;
  orvCena.timers.forEach(clearTimeout); orvCena.el.classList.add('saindo');
  const el = orvCena.el; orvCena = null; setTimeout(() => el.remove(), 320);
}
function orvArte(id){
  const c = C(id), def = c && SPRITES_2D[c.art]; if (!def) return '';
  for (const p of ['vitoria', 'idle']) if (def.poses[p] && ASSETS_IMG[def.poses[p].k]) return ASSETS_IMG[def.poses[p].k];
  return '';
}
/* v0.23.1: selo do verso das cartas (desenho original): o olho do Oráculo num anel de doze raios */
const ORV_SELO = `<svg class="inv-selo" viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round">
  <circle r="31" stroke-width="1.6"/><circle r="27" stroke-width=".7" opacity=".6"/>
  ${Array.from({length:12}, (_, k) => { const a = k * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); return `<line x1="${(c * 34).toFixed(1)}" y1="${(s * 34).toFixed(1)}" x2="${(c * (k % 3 ? 38 : 42)).toFixed(1)}" y2="${(s * (k % 3 ? 38 : 42)).toFixed(1)}" stroke-width="1.6"/>`; }).join('')}
  <path d="M-21 0 Q0 -17 21 0 Q0 17 -21 0 Z" stroke-width="1.8"/><circle r="7.5" stroke-width="1.4"/></g>
  <path d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4 Z" fill="currentColor"/></svg>`;
function orvCarta(x, i){
  const carta = typeof CARTA === 'function' && !!CARTA(x.id), nm = carta ? CARTA(x.id).n : C(x.id).n;
  const pose = !carta && orvArte(x.id), ec = carta ? RAR[x.r].hex : ELEM[C(x.id).el].c;   /* v0.22: o herói pintado na frente da carta */
  return `<div class="inv-c r-${x.r}" style="--rc:${RAR[x.r].hex};--ec:${ec};--i:${i}"><div class="inv-c-in">
    <div class="inv-c-verso"><i></i>${ORV_SELO}</div>
    <div class="inv-c-frente"><div class="inv-c-arte">${carta ? cartaSVG(x.id) : pose ? `<img src="${pose}" alt="">` : heroSVG(C(x.id))}</div>
      <b>${nm}</b><small>${RAR[x.r].n}</small>${x.entrega === 'novo' ? '<em>NOVO</em>' : x.entrega === 'maximo' ? `<em class="pts">+${x.bonus} pts</em>` : x.entrega === 'copia' ? '<em class="copia" title="Cópia repetida: +1 estrela">+1★</em>' : ''}</div>
  </div></div>`;
}
const orvSom = (k, o) => typeof SOM === 'object' && SOM.efeito ? SOM.efeito(k, o) : (o && o.reserva && som(o.reserva, {intervalo:0}), false);
/* v0.24: na entrada especial o herói aparece VIVO (o mesmo motor de malha das batalhas): entra em guarda, solta o
   golpe com clarão, anel de luz e tremor, e fecha na pose de vitória. Sem o motor, ou com efeitos reduzidos, fica a
   arte pintada parada de antes. ms provisórios, medidos a partir da entrada. */
const ORV_CORTE_VIVO = {golpe:360, vitoria:1500, clarao:.9, luz:.9, banho:.22};
const orvPodeVivo = c => !!(c && SPRITES_2D[c.art] && orvAnimar() && typeof SP2D === 'object' && SP2D.usaGL() && sprite2dDisponivel(c.art));
function orvCorteVivo(el, x, cor){
  const cv = el.querySelector('.inv-corte-arte.viva canvas'); if (!cv || !orvCena) return null;
  const sp = SP2D.montar(cv, C(x.id).art, {luz:{cor:orvRgb(cor), forca:ORV_CORTE_VIVO.luz, dir:[-.35, -1], amb:[1.02, 1.01, 1], banho:ORV_CORTE_VIVO.banho}});
  if (!sp) return null;
  cv._sp = sp; sp.acao('preparo');
  const C0 = orvCena, T = (ms, f) => C0.timers.push(setTimeout(() => { if (orvCena === C0 && cv.isConnected) f(); }, ms));
  T(ORV_CORTE_VIVO.golpe, () => {
    sp.acao('habilidade'); sp.clarao(ORV_CORTE_VIVO.clarao);
    C0.el.classList.remove('treme'); void C0.el.offsetWidth; C0.el.classList.add('treme');
    const M = C0.M; if (M && M.medir()){
      const r = cv.getBoundingClientRect(), b0 = C0.el.getBoundingClientRect(), x0 = r.left - b0.left + r.width / 2, y0 = r.top - b0.top + r.height * .45;
      ofxAnel(M, x0, y0, cor, Math.max(M.w, M.h) * .5, {lw:6, vida:.9}); ofxFaiscas(M, x0, y0, cor, ofxCel() ? 30 : 56, {vel:620, g:240});
    }
    if (typeof SOM === 'object' && SOM.ataque){ SOM.ataque('heroi:' + x.id, 'especial', {intervalo:0}); if (SOM.falar) setTimeout(() => SOM.falar(x.id), 380); }
    else som('especial', {intervalo:0});
  });
  T(ORV_CORTE_VIVO.vitoria, () => sp.acao('vitoria'));
  return sp;
}
/* entrada especial de um Lendário/Mítico: o herói entra grande (com rastro), o nome bate na tela,
   linhas de velocidade cruzam e soam o especial gravado do herói e a voz */
function orvCorte(x){
  const el = orvCena && orvCena.el.querySelector('.inv-corte'); if (!el) return;
  const c = C(x.id), bio = typeof bioDe === 'function' && bioDe(x.id), arte = orvArte(x.id), cor = x.r === 'mitico' ? '#ffd36a' : RAR[x.r].hex;
  el.style.setProperty('--rc', RAR[x.r].hex); el.style.setProperty('--ec', ELEM[c.el].c);
  let fig = arte ? `<img class="inv-corte-arte" src="${arte}" alt="">` : `<div class="inv-corte-arte svg">${heroSVG(c)}</div>`;
  const vivo = orvPodeVivo(c);
  if (vivo){
    const cx = sprite2dCaixa(SPRITES_2D[c.art]), W = cx[2] - cx[0], H = cx[3] - cx[1];
    /* a caixa tem espaço abaixo dos pés: o canvas desce esse tanto para os pés pousarem na base */
    fig = `<div class="inv-corte-arte viva" style="aspect-ratio:${W} / ${H}"><canvas style="transform:translateY(${(cx[3] / H * 100).toFixed(2)}%)"></canvas></div>`;
  }
  el.innerHTML = `<div class="inv-corte-faixa"></div><div class="inv-corte-faixa b"></div>
    ${arte ? `<img class="inv-corte-arte eco" src="${arte}" alt="">` : ''}${fig}
    <div class="inv-corte-txt"><small>${RAR[x.r].n}${x.entrega === 'novo' ? ' · Novo herói' : ''}</small><b class="serif">${c.n}</b>${bio ? `<i>${bio.t}</i>` : ''}</div>`;
  el.className = 'inv-corte on r-' + x.r;
  const M = orvCena.M; if (M){ M.medir(); ofxVelocidade(M, cor, ofxCel() ? 18 : 32); }
  if (vivo && orvCorteVivo(el, x, cor)) return;   /* o som do especial sai junto com o golpe */
  if (typeof SOM === 'object' && SOM.ataque){ SOM.ataque('heroi:' + x.id, 'especial', {intervalo:0}); if (SOM.falar) setTimeout(() => SOM.falar(x.id), 380); }
  else som('especial', {intervalo:0});
}
/* v0.23.1: o fim da cena deixou de ser só a grade sobre o preto.
   - Na múltipla, o melhor resultado fica em destaque no alto (arte pintada com raios atrás), com o resumo por raridade.
   - O botão "Invocar de novo" repete a mesma invocação, pelo mesmo caminho e com o mesmo custo dos botões do banner.
   - Sem bilhetes, o botão aparece desativado. Não há atalho de compra aqui. */
function orvMelhor(res){
  const ord = r => ORV.ordem.indexOf(r);
  return res.reduce((m, x) => !m || ord(x.r) > ord(m.r) || ord(x.r) === ord(m.r) && x.entrega === 'novo' && m.entrega !== 'novo' ? x : m, null);
}
function orvFim(el, res, b){
  const topo = el.querySelector('.inv-topo'), grade = el.querySelector('.inv-cartas');
  if (topo && grade && res.length > 1){
    const x = orvMelhor(res), carta = typeof CARTA === 'function' && !!CARTA(x.id), nm = carta ? CARTA(x.id).n : C(x.id).n, arte = !carta && orvArte(x.id);
    const ord = r => ORV.ordem.indexOf(r), cont = {};
    res.forEach(y => { cont[y.r] = (cont[y.r] || 0) + 1; });
    const novos = res.filter(y => y.entrega === 'novo').length, bonus = res.reduce((s, y) => s + (y.entrega === 'maximo' ? y.bonus || 0 : 0), 0);
    const resumo = Object.keys(cont).sort((a, z) => ord(z) - ord(a)).map(r => `<span style="--rc:${RAR[r].hex}">${cont[r]} ${RAR[r].n}</span>`).join('')
      + (novos ? `<span class="novo">${novos} ${novos > 1 ? 'novos' : 'novo'}</span>` : '')
      + (bonus ? `<span class="novo pts" title="Cópias de heróis na estrela máxima viram pontos de personagem">+${bonus} pts · estrela máxima</span>` : '');
    const visual = carta ? `<div class="inv-dest-carta">${cartaSVG(x.id)}</div>` : arte ? `<img src="${arte}" alt="">` : `<div class="inv-dest-carta">${heroSVG(C(x.id))}</div>`;
    topo.style.setProperty('--rc', RAR[x.r].hex); topo.style.setProperty('--ec', carta ? RAR[x.r].hex : ELEM[C(x.id).el].c);
    topo.className = 'inv-topo on r-' + x.r + (ord(x.r) >= ord('epico') ? ' brilha' : '');
    topo.innerHTML = `<div class="inv-dest"><div class="inv-dest-raios"></div>${visual}
        <div class="inv-dest-txt"><small>${RAR[x.r].n}${x.entrega === 'novo' ? (carta ? ' · Nova carta' : ' · Novo herói') : ''}</small><b class="serif">${nm}</b></div></div>
      <div class="inv-resumo">${resumo}</div>`;
    /* o destaque ocupa o espaço livre acima da grade; se for pouco (celular deitado), fica só o resumo */
    const g = grade.getBoundingClientRect(), b0 = el.getBoundingClientRect(), alt = g.top - b0.top - 10;
    topo.style.height = Math.max(0, alt) + 'px'; topo.classList.toggle('baixo', alt < 150);
  }
  const bt = el.querySelector('.inv-denovo'), fecha = el.querySelector('.inv-pular');
  const ban = b && typeof bannerPorId === 'function' && bannerPorId(b.id);
  if (!bt || !ban || typeof custoInvocacao !== 'function'){ fecha.classList.add('gold'); return; }
  const n = res.length, c = custoInvocacao(ban, n), tk = S.inv[bilheteDe(ban)] || 0, ico = ban.tipo === 'carta' ? '🃏' : '🎟';
  const pode = c.bilhetes <= tk && !(typeof bannerPendencia === 'function' && bannerPendencia(ban));
  bt.hidden = false; bt.disabled = !pode;
  bt.innerHTML = c.gratis ? 'De novo · Grátis' : `Invocar ×${n} de novo · ${c.bilhetes} ${ico}`;
  bt.title = pode ? '' : 'Bilhetes insuficientes';
  bt.onclick = () => { if (!pode) return; orvFechar(); bannerSel = ban.id; summon(n); };
}
function cinematicaInvocacao(res, b){
  if (S.settings && S.settings.cineInvocacao === false) return false;
  orvFechar();
  const ord = r => ORV.ordem.indexOf(r);
  const topo = res.reduce((m, x) => ord(x.r) > ord(m) ? x.r : m, 'comum');
  const tc = (typeof temaBanner === 'function' ? temaBanner(b) : {}).cor || '#e6b84f';
  const fundo = typeof fundoBanner === 'function' ? fundoBanner(b, '#03050cf2') : '';
  const el = document.createElement('div');
  el.className = `inv-cena r-${topo} n${res.length > 1 ? 'm' : '1'}`;
  el.style.setProperty('--rc', RAR[topo].hex); el.style.setProperty('--tc', tc); el.style.setProperty('--oc', ORV_PRESSAGIO[0].cor);
  el.innerHTML = `<div class="inv-fundo" style="${fundo}"></div><div class="inv-vinheta"></div>
    <div class="inv-chao">${typeof ofxRunasSVG === 'function' ? ofxRunasSVG() : ''}</div><div class="inv-feixe"><i></i></div><div class="inv-vulto"></div><div class="inv-flash"></div>
    <div class="inv-cartas">${res.map(orvCarta).join('')}</div><div class="inv-topo"></div><canvas class="inv-fx" aria-hidden="true"></canvas><div class="inv-corte"></div>
    <div class="inv-rodape"><button class="btn gold inv-denovo" hidden></button><button class="btn inv-pular">Pular ›</button></div>`;
  document.body.appendChild(el);
  const M = orvAnimar() && typeof ofxMotor === 'function' ? ofxMotor(el.querySelector('.inv-fx')) : null;
  const C0 = orvCena = {el, timers:[], parado:false, M};
  const T = (ms, f) => C0.timers.push(setTimeout(() => { if (orvCena === C0) f(); }, ms));
  const fx = f => { if (M && M.medir()) f(M); };
  const centro = () => [M.w / 2, M.h * .56];
  const tremer = () => { el.classList.remove('treme'); void el.offsetWidth; el.classList.add('treme'); };
  const cartas = [...el.querySelectorAll('.inv-c')];
  /* vira em ordem, deixando os raros por último (suspense) */
  const ordem = cartas.map((c, i) => i).sort((a, z) => (orvRaro(res[a].r) - orvRaro(res[z].r)) || a - z);
  const cortes = res.filter(x => orvRaro(x.r) && x.entrega === 'novo' && !(typeof CARTA === 'function' && CARTA(x.id))).slice(0, 3);   /* v1.06: só a 1ª cópia ganha a entrada completa (pesquisa Arknights/Reverse: 1999) */
  if (typeof SOM === 'object' && SOM.prepararVozes && cortes.length) SOM.prepararVozes(cortes.map(x => x.id));   /* especial gravado e voz prontos na hora da entrada */
  /* passos do presságio: azul sempre; violeta, ouro e o topo só se a maior raridade chegou lá */
  const passos = ORV_PRESSAGIO.filter((p, n) => n === 0 || ord(p.r) <= ord(topo) && (p.r !== 'mitico' || topo === 'mitico'));
  /* 1. chamado */
  requestAnimationFrame(() => el.classList.add('on'));
  orvSom('inv-carga', {vol:.8, abafar:7, reserva:'invocar'});
  fx(M => { const [x, y] = centro(), R = Math.max(M.w, M.h) * .6; ofxVortice(M, x, y, tc, ofxCel() ? 70 : 130, R); });
  T(480, () => fx(M => { const [x, y] = centro(); ofxVortice(M, x, y, '#ffffff', ofxCel() ? 30 : 60, Math.max(M.w, M.h) * .45); }));
  /* 2. feixe e 3. presságio */
  let t = ord(topo) < ord('raro') ? Math.round(ORV.cena.abrir * .55) : ORV.cena.abrir;   /* v1.30: só comuns/incomuns: chamado curto */
  passos.forEach((p, n) => T(t + n * ORV.cena.passo, () => {
    el.style.setProperty('--oc', p.cor); el.classList.add('feixe', 'om-' + p.r); tremer();
    if (n === 0) orvSom('inv-raio', {vol:.9}); else orvSom(p.som, {vol:.95, reserva:'raro'});
    fx(M => { const [x, y] = centro(), forte = n > 0;
      ofxAnel(M, x, y, p.cor, M.w * (forte ? .6 : .45), {lw:forte ? 7 : 5, vida:forte ? 1.2 : .9});
      ofxFaiscas(M, x, y, p.cor, (ofxCel() ? .6 : 1) * (p.arco ? 110 : forte ? 70 : 45), {vel:p.arco ? 760 : forte ? 600 : 480, achata:.55, g:300});
      if (p.arco){ ofxAnel(M, x, y, '#ffd36a', M.w * .8, {lw:5, vida:1.5}); ofxAnel(M, x, y, '#fff2c4', M.w * .7, {lw:3, vida:1.7}); } });
  }));
  /* v0.24: vulto — no último passo do presságio de um Lendário ou acima, a silhueta escura do melhor herói aparece de pé
     dentro do feixe, contornada pela luz, e some quando as cartas saem (suspense: quem será?). Cartas não têm vulto. */
  const melhor = orvMelhor(res), arteV = orvRaro(topo) && melhor && !(typeof CARTA === 'function' && CARTA(melhor.id)) && orvArte(melhor.id);
  if (arteV){
    el.querySelector('.inv-vulto').innerHTML = `<img src="${arteV}" alt="">`;
    T(t + (passos.length - 1) * ORV.cena.passo + Math.round(ORV.cena.passo * .2), () => el.classList.add('vulto'));
  }
  t += (passos.length - 1) * ORV.cena.passo + ORV.cena.cartas + (arteV ? ORV.cena.vulto : 0);
  /* 4. as cartas saem voando do feixe para os lugares */
  T(t, () => {
    const box = el.getBoundingClientRect(), grade = el.querySelector('.inv-cartas'), g = grade.getBoundingClientRect();
    const bx = box.width / 2, by = box.height * .56;
    cartas.forEach(c => { c.style.setProperty('--dx', (bx - (g.left - box.left + c.offsetLeft + c.offsetWidth / 2)).toFixed(0) + 'px');
      c.style.setProperty('--dy', (by - (g.top - box.top + c.offsetTop + c.offsetHeight / 2)).toFixed(0) + 'px'); });
    el.classList.add('cartas'); orvSom('inv-carta', {vol:.5, tom:.85, reserva:'clique'});
    T(380, () => cartas.forEach((c, i) => { if (ord(res[i].r) >= ord('epico')) c.classList.add('pressente'); }));   /* as raras brilham pelo verso */
  });
  let k = 0;
  const concluir = () => {
    const bt = el.querySelector('.inv-pular'); bt.textContent = 'Concluir'; el.classList.add('fim'); C0.parado = true;
    orvFim(el, res, b);
    if (topo === 'mitico' || topo === 'primevo') fx(M => ofxChuva(M, topo === 'mitico' ? ORV_ARCO : ['#ff3b4f', '#ffb199', '#ffffff'], ofxCel() ? 40 : 80));
  };
  const virarProxima = () => {
    if (k >= ordem.length){ T(ORV.cena.fim, concluir); return; }
    const i = ordem[k++], x = res[i], c = cartas[i]; c.classList.add('virada'); c.classList.remove('pressente');
    if (ord(x.r) >= ord('epico')){
      orvSom('inv-revela', {vol:.5 + .12 * (ord(x.r) - ord('epico')), reserva:'raro'});
      fx(M => { const r = c.getBoundingClientRect(), b0 = el.getBoundingClientRect(), x0 = r.left - b0.left + r.width / 2, y0 = r.top - b0.top + r.height / 2;
        ofxFaiscas(M, x0, y0, x.r === 'mitico' ? '#ffd36a' : RAR[x.r].hex, ofxCel() ? 20 : 34, {vel:340, g:260}); ofxAnel(M, x0, y0, RAR[x.r].hex, r.width * 1.1, {achata:1, lw:3, vida:.6}); });
    } else orvSom('inv-carta', {vol:.32, reserva:'clique'});
    if (orvRaro(x.r) && cortes.includes(x)){ T(300, () => { orvCorte(x); el.classList.add('cortando'); }); T(300 + ORV.cena.corte, () => { el.querySelector('.inv-corte').classList.remove('on'); el.classList.remove('cortando'); virarProxima(); }); }
    else T(ORV.cena.virar, virarProxima);
  };
  T(t + ORV.cena.voar, virarProxima);
  el.querySelector('.inv-pular').onclick = () => {
    if (C0.parado || el.classList.contains('fim')){ orvFechar(); return; }
    /* pular: vira tudo de uma vez, sem as entradas especiais */
    C0.timers.forEach(clearTimeout); C0.timers = [];
    el.classList.add('on', 'feixe', 'cartas'); el.classList.remove('cortando', 'treme'); el.querySelector('.inv-corte').classList.remove('on');
    cartas.forEach(c => { c.classList.add('virada'); c.classList.remove('pressente'); }); concluir();
  };
  el.querySelector('.inv-corte').onclick = e => { e.stopPropagation(); };
  return true;
}
