/* =========================================================
   ORÁCULO VIVO (v0.20) — banners que se mexem e uma invocação com cena própria.
   Inspiração de GÊNERO (banners de gacha com o herói animado, luz e partículas; revelação carta a carta com
   entrada especial para os raros). Arte, layout e efeitos são do KLEOS: nada copiado de outro jogo.
   Só aparência: taxas, garantias, custos e resultados continuam vindo de invocar() (js/core/invocacao.js),
   e a grade de resultados (#gres) continua sendo preenchida como antes.
   ========================================================= */
const ORV = {
  vitrine:{ciclo:7.5, pose:2.6},          /* s: a cada ciclo o herói em destaque faz uma pose pintada e volta à parada */
  cena:{abrir:1050, cartas:1650, virar:210, fim:450, corte:2600},   /* ms da cena de invocação (provisório) */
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
    const pl = $('altar'); if (pl){ pl.classList.remove('pulso'); void pl.offsetWidth; pl.classList.add('pulso'); }
  }, ORV.vitrine.ciclo * 1000);
}

/* ---------- a cena da invocação ---------- */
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
function orvCarta(x, i){
  const carta = typeof CARTA === 'function' && !!CARTA(x.id), nm = carta ? CARTA(x.id).n : C(x.id).n;
  return `<div class="inv-c r-${x.r}" style="--rc:${RAR[x.r].hex};--i:${i}"><div class="inv-c-in">
    <div class="inv-c-verso"><i></i></div>
    <div class="inv-c-frente"><div class="inv-c-arte">${carta ? cartaSVG(x.id) : heroSVG(C(x.id))}</div>
      <b>${nm}</b><small>${RAR[x.r].n}</small>${x.entrega === 'novo' ? '<em>NOVO</em>' : ''}</div>
  </div></div>`;
}
/* entrada especial de um Lendário/Mítico: a arte pintada entra grande, com o nome, o título e a voz */
function orvCorte(x){
  const el = orvCena && orvCena.el.querySelector('.inv-corte'); if (!el) return;
  const c = C(x.id), bio = typeof bioDe === 'function' && bioDe(x.id), arte = orvArte(x.id);
  el.style.setProperty('--rc', RAR[x.r].hex); el.style.setProperty('--ec', ELEM[c.el].c);
  el.innerHTML = `<div class="inv-corte-faixa"></div><div class="inv-corte-faixa b"></div>
    ${arte ? `<img class="inv-corte-arte" src="${arte}" alt="">` : `<div class="inv-corte-arte svg">${heroSVG(c)}</div>`}
    <div class="inv-corte-txt"><small>${RAR[x.r].n}${x.entrega === 'novo' ? ' · Novo herói' : ''}</small><b class="serif">${c.n}</b>${bio ? `<i>${bio.t}</i>` : ''}</div>`;
  el.className = 'inv-corte on r-' + x.r;
  if (typeof SOM === 'object' && SOM.falar) { SOM.prepararVozes && SOM.prepararVozes([x.id]); setTimeout(() => SOM.falar(x.id), 380); }
  som('especial', {intervalo:0});
}
function cinematicaInvocacao(res, b){
  if (S.settings && S.settings.cineInvocacao === false) return;
  orvFechar();
  const topo = res.reduce((m, x) => ORV.ordem.indexOf(x.r) > ORV.ordem.indexOf(m) ? x.r : m, 'comum');
  const tc = (typeof temaBanner === 'function' ? temaBanner(b) : {}).cor || '#e6b84f';
  const fundo = typeof fundoBanner === 'function' ? fundoBanner(b, '#03050cf2') : '';
  const el = document.createElement('div');
  el.className = `inv-cena r-${topo} n${res.length > 1 ? 'm' : '1'}`;
  el.style.setProperty('--rc', RAR[topo].hex); el.style.setProperty('--tc', tc);
  el.innerHTML = `<div class="inv-fundo" style="${fundo}"></div><div class="inv-vinheta"></div>
    <div class="inv-circulo"><i></i><i></i><i></i></div><div class="inv-feixe"></div><div class="inv-flash"></div>
    <div class="inv-cartas">${res.map(orvCarta).join('')}</div><div class="inv-corte"></div>
    <div class="inv-rodape"><button class="btn inv-pular">Pular ›</button></div>`;
  document.body.appendChild(el);
  const C0 = orvCena = {el, timers:[], fila:[], parado:false};
  const T = (ms, f) => C0.timers.push(setTimeout(() => { if (orvCena === C0) f(); }, ms));
  const cartas = [...el.querySelectorAll('.inv-c')];
  /* vira em ordem, deixando os raros por último (suspense) */
  const ordem = cartas.map((c, i) => i).sort((a, z) => (orvRaro(res[a].r) - orvRaro(res[z].r)) || a - z);
  const cortes = res.filter(x => orvRaro(x.r) && !(typeof CARTA === 'function' && CARTA(x.id))).slice(0, 3);
  let k = 0;
  const concluir = () => { const bt = el.querySelector('.inv-pular'); bt.textContent = 'Concluir'; bt.classList.add('gold'); el.classList.add('fim'); C0.parado = true; };
  const virarProxima = () => {
    if (k >= ordem.length){ T(ORV.cena.fim, concluir); return; }
    const i = ordem[k++], x = res[i]; cartas[i].classList.add('virada');
    som(orvRaro(x.r) ? 'raro' : 'clique', {intervalo:0});
    if (orvRaro(x.r) && cortes.includes(x)){ T(260, () => { orvCorte(x); el.classList.add('cortando'); }); T(260 + ORV.cena.corte, () => { el.querySelector('.inv-corte').classList.remove('on'); el.classList.remove('cortando'); virarProxima(); }); }
    else T(ORV.cena.virar, virarProxima);
  };
  requestAnimationFrame(() => el.classList.add('on'));
  T(ORV.cena.abrir, () => { el.classList.add('feixe'); if (orvRaro(topo)) som('raro', {intervalo:0}); });
  T(ORV.cena.cartas, () => el.classList.add('cartas'));
  T(ORV.cena.cartas + 420, virarProxima);
  el.querySelector('.inv-pular').onclick = () => {
    if (C0.parado || el.classList.contains('fim')){ orvFechar(); return; }
    /* pular: vira tudo de uma vez, sem as entradas especiais */
    C0.timers.forEach(clearTimeout); C0.timers = [];
    el.classList.add('on', 'feixe', 'cartas'); el.classList.remove('cortando'); el.querySelector('.inv-corte').classList.remove('on');
    cartas.forEach(c => c.classList.add('virada')); concluir();
  };
  el.querySelector('.inv-corte').onclick = e => { e.stopPropagation(); };
}
