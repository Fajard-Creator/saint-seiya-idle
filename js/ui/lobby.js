/* ---------------- LOBBY ---------------- */
function decorateScene(){
  const st = $('statue');
  st.innerHTML = heroSVG({cls:'tanque', el:'luz', hair:'#ddd', skin:'#e8e2d4', r:'comum'});
  const dust = $('dust');
  for (let i = 0; i < 28; i++){
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%'; s.style.top = 20 + Math.random() * 70 + '%';
    s.style.animationDuration = 8 + Math.random() * 10 + 's'; s.style.animationDelay = -Math.random() * 15 + 's';
    s.style.opacity = .3 + Math.random() * .5; s.style.transform = `scale(${.5 + Math.random()})`;
    dust.appendChild(s);
  }
  /* paralaxe suave da pintura com o mouse (só no lobby, sem telas abertas) */
  const sc = $('scene');
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || document.querySelector('.screen.on')) return;
    sc.style.setProperty('--px', ((e.clientX / innerWidth) * 2 - 1).toFixed(3)); sc.style.setProperty('--py', ((e.clientY / innerHeight) * 2 - 1).toFixed(3));
  }, {passive:true});
}
/* girar o aparelho reorganiza os heróis do lobby (em pé usa outro arranjo) */
let lobbyEmPe = null;
addEventListener('resize', () => { const r = innerHeight > innerWidth * 1.08; if (lobbyEmPe !== null && r !== lobbyEmPe) renderHeroes(); lobbyEmPe = r; });
function renderHeroes(){
  lobbyEmPe = innerHeight > innerWidth * 1.08;
  const box = $('heroes'); box.innerHTML = '';
  S.team.forEach((cid, i) => {
    if (!cid) return;
    const c = C(cid), p = lobbyPos(i);
    const el = document.createElement('div');
    el.className = 'hero' + (p.r === 'tras' ? ' back' : '');
    el.style.left = p.x + '%'; el.style.top = p.y + '%'; el.dataset.cid = cid;
    el.style.zIndex = {tras:2, meio:3, frente:4}[p.r];
    el.style.setProperty('--ec', ELEM[c.el].c);
    const tit = cid === avatarCid() && tituloAtual() ? `<div class="h-titulo">${TITULOS[tituloAtual()]}</div>` : '';
    el.innerHTML = `<div class="plat"></div>${heroSVG(c, tier(cid))}${tit}<div class="tag" style="--rc:${c.r === 'mitico' ? '#fff' : RAR[c.r].hex}">${emblemIcon(c.el, 11)}<b>${c.n}</b><span>Nv${S.owned[cid].lvl}</span></div>`;
    el.querySelector('svg').style.animationDelay = (i * -.43) + 's';
    el.onclick = () => focusHero(cid, i, el);
    box.appendChild(el);
  });
  const cap = capituloDaCena();
  $('scene').classList.toggle('scene-2', cap >= 2);
  /* v0.11: fundo pintado da fase atual (cai no cenário desenhado em CSS se a imagem faltar) */
  const pint = typeof ASSETS_IMG === 'object' && ASSETS_IMG['lobby/' + (cap >= 2 ? 'acropole' : 'treino')];
  $('scene').classList.toggle('pintado', !!pint);
  if (pint && $('cenaPintada').dataset.k !== String(cap >= 2)){ $('cenaPintada').style.backgroundImage = `url(${pint})`; $('cenaPintada').dataset.k = String(cap >= 2); }
  $('sceneLabel').textContent = (cap >= 2 ? 'Acrópole ao Entardecer' : 'Sala de Treinamento') + (cenaPreview ? ' · prévia' : '');
  if (typeof Salao3D === 'object') Salao3D.arrumar();   /* v1.50: a equipe em 3D no salão (js/ui/salao3d.js); sem ela, ficam estas figuras */
}
/* prévia do cenário: só visual e só nesta sessão — nunca altera o capítulo salvo
   (antes o botão gravava S.chapter: voltava o progresso ao Cap. 1 ou liberava o Cap. 2) */
let cenaPreview = null;
const capituloDaCena = () => cenaPreview || S.chapter;
function previsualizarCena(cap){ cenaPreview = cap; closeScreens(); renderHeroes(); }
function renderHud(){
  renderPerfilHud();
  const need = S.plevel * 70;
  $('pxp').style.width = Math.min(100, S.pxp / need * 100) + '%';
  $('pxptxt').textContent = `Nível ${S.plevel} · ${S.pxp}/${need} XP`;
  $('gold').textContent = fmt(S.gold); $('gems').textContent = fmt(S.gems);
  $('dotMail').classList.toggle('on', S.mail.some(m => !m.read));
  const invCount = totalBaus() + (S.inv.kit_evento || 0);
  $('invInfo').textContent = `${invCount} baús/kits`;
  if (invCount < (S.invVisto || 0)) S.invVisto = invCount;
  if ($('dotNov') && typeof novidadeNaoVista === 'function') $('dotNov').classList.toggle('on', novidadeNaoVista());   /* v1.34: versão nova não vista */
  $('dotInv').classList.toggle('on', invCount > (S.invVisto || 0));   /* v1.33: só baú novo desde a última visita */
  /* v0.12.3: o sino não repete avisos que já têm bolinha própria (correio, perfil, treino AFK) */
  $('dotNotif').classList.remove('on');
  /* v0.10: aviso da Central (tentativas, coletas e marcos pendentes) */
  if ($('dotAtiv')) $('dotAtiv').classList.toggle('on', ['torre', 'defesa', 'infinito'].some(id => atividadeLiberadaDeVerdade(id) && avisoColetavel(id)));
  /* v1.31: aviso discreto — algum herói da equipe parou no limite por falta de cristal e o Mercado ainda vende nesta semana */
  if ($('dotOra')) $('dotOra').classList.toggle('on', (S.gems || 0) >= 3000);   /* v1.34 PROVISÓRIO: lembra que diamante vira invocação */
  if ($('dotMerc')) $('dotMerc').classList.toggle('on', faltaCristal() && mercadoTemCristal());
  renderAfk(); renderMissions();
}
const faltaCristal = () => (S.team || []).some(c => { const o = c && S.owned[c]; return !!o && !canLevel(o) && o.lvl < CONFIG.progressao.nivelMax && CRISTAL_ROMPER(levelCapOf(o)) > (S.inv.cristal || 0); });
const mercadoTemCristal = () => { const p = typeof mercadoProduto === 'function' && mercadoProduto('r-cristal'); return !!p && mercadoDisp(p).pode && S.gold >= p.preco.gold; };
function abrirMercadoLobby(){ if (faltaCristal() && mercadoTemCristal()) mkSec = 'recursos'; openScreen('mercado'); }

let focusing = false;
function focusHero(cid, i, el){
  if (focusing) return; focusing = true;
  const p = lobbyPos(i), sc = $('scene');
  if (!(typeof Salao3D === 'object' && Salao3D.focar(cid))){
    sc.style.transformOrigin = `${p.x}% ${p.y - 12}%`;
    sc.style.transform = 'scale(2.1)';
  }
  document.querySelectorAll('.hud').forEach(h => h.style.opacity = '0');
  el.classList.add('jump');
  setTimeout(() => openDetail(cid), 800);
}
function resetCamera(){
  const sc = $('scene'); sc.style.transform = '';
  if (typeof Salao3D === 'object') Salao3D.desfocar();
  document.querySelectorAll('.hud').forEach(h => h.style.opacity = '');
  document.querySelectorAll('.hero.jump').forEach(h => h.classList.remove('jump'));
  focusing = false;
}
