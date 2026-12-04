/* =========================================================
   PERCURSO — MODO SOLO 3D (protótipo de teste)
   Motor: Three.js r128, carregado só ao entrar no modo.
   Gênero de referência: farm solo em avanço contínuo, com combos,
   esquiva com invencibilidade, habilidades com recarga, especial com
   cut-in, chefes periódicos e coleta automática de drops.
   Modelos, cenário e efeitos são originais, gerados em código.
   ========================================================= */
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
/* pós-processamento (bloom) da mesma versão do motor; se falhar, o 3D roda sem ele */
const THREE_EXTRAS = ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js',
  'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js'].map(f => 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/' + f);
function loadScript(src){ return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = () => res(); s.onerror = () => rej(new Error(src)); document.head.appendChild(s); }); }
async function loadThree(){
  if (!window.THREE){ try { await loadScript(THREE_URL); } catch (e){ throw new Error('o motor 3D não carregou'); } }
  if (!THREE.UnrealBloomPass){ try { for (const u of THREE_EXTRAS) await loadScript(u); } catch (e){ console.warn('bloom indisponível:', e.message); } }
}
const SOLO_XP_SHARE = CONFIG.percurso.xpOutros; /* provisório: fração da XP para os outros heróis usados */
const SOLO_KITS = {
  tanque:    {basic:'melee', range:2.4, rate:.62, speed:6.2, combo:[1, 1.1, 1.6], s1:{id:'bash', n:'Choque do Escudo', cd:6}, s2:{id:'spin', n:'Varredura de Lança', cd:8}, ult:{id:'leap', n:'Queda do Titã'}},
  guerreiro: {basic:'melee', range:2.1, rate:.5, speed:6.6, combo:[1, 1.15, 1.7], s1:{id:'spin', n:'Giro de Bronze', cd:5}, s2:{id:'charge', n:'Investida do Hoplita', cd:7}, ult:{id:'leap', n:'Fúria de Ares'}},
  assassino: {basic:'melee', range:1.8, rate:.36, speed:7.4, combo:[.8, .9, 1.5], s1:{id:'charge', n:'Passo Sombrio', cd:4.5}, s2:{id:'spin', n:'Dança das Lâminas', cd:6}, ult:{id:'shadow', n:'Lâmina na Penumbra'}},
  arqueiro:  {basic:'arrow', range:11, rate:.55, speed:6.8, combo:[1, 1, 1.4], s1:{id:'volley', n:'Leque de Flechas', cd:5}, s2:{id:'nova', n:'Flecha Explosiva', cd:7}, ult:{id:'rain', n:'Chuva de Flechas'}},
  mago:      {basic:'orb', range:10, rate:.7, speed:6.4, combo:[1, 1, 1.4], s1:{id:'nova', n:'Explosão Elemental', cd:5}, s2:{id:'volley', n:'Orbes Gêmeos', cd:6}, ult:{id:'meteor', n:'Tempestade Elemental'}},
  curandeiro:{basic:'orb', range:9, rate:.7, speed:6.4, combo:[.9, .9, 1.3], s1:{id:'heal', n:'Bênção de Asclépio', cd:8}, s2:{id:'nova', n:'Luz Purificadora', cd:6}, ult:{id:'sanct', n:'Santuário Sagrado'}},
};
/* kits exclusivos de personagens especiais */
const SOLO_KIT_HERO = {
  hades:{basic:'melee', range:2.7, rate:.5, speed:6.9, combo:[1.15, 1.25, 2], s1:{id:'chains', n:'Correntes do Estige', cd:6}, s2:{id:'cerberus', n:'Fogo de Cérbero', cd:7}, ult:{id:'judgment', n:'Judgment of the Underworld'}},
};
const soloKit = cid => SOLO_KIT_HERO[cid] || SOLO_KITS[C(cid).cls];
const SOLO_EN = {
  esqueleto:{n:'Espartoi', hp:1, atk:1, spd:2.7, range:1.7, wind:.55, cd:1.7, xp:1, build:'skel', barY:2.2},
  harpia:{n:'Harpia', hp:.7, atk:.9, spd:3.8, range:1.9, wind:.45, cd:1.5, xp:1, build:'harpy', barY:2.5},
  ciclope:{n:'Ciclope Ancião', hp:16, atk:2.4, spd:2.0, range:3.4, wind:1.0, cd:3.2, xp:14, build:'cyc', barY:5.6, boss:true},
};
const soloXpNeed = lvl => CONFIG.percurso.xpBase + lvl * CONFIG.percurso.xpPorNivel;
let soloPick = null, soloLvl = 1, SG = null;

function render_percurso(){
  const owned = Object.keys(S.owned).sort((a, b) => charPower(b) - charPower(a));
  if (!soloPick || !S.owned[soloPick]) soloPick = S.owned.hades ? 'hades' : S.team.find(Boolean) || owned[0];
  const maxLvl = percursoMaxLevel();
  if (!maxLvl){ $('b-percurso').innerHTML = `<div class="note">O Percurso é liberado ao concluir o Capítulo 1 da História. Cada capítulo seguinte libera um novo nível.</div><button class="btn" onclick="openScreen('historia')">Ir para a História</button>`; return; }
  if (soloLvl > maxLvl) soloLvl = maxLvl;
  const c = C(soloPick), k = soloKit(soloPick);
  $('b-percurso').innerHTML = `
   ${!percursoLiberadoDeVerdade() ? `<div class="note dev-note"><b>Modo de desenvolvimento:</b> pelo v0.7 o Percurso só libera depois do Capítulo 1. O <b>Nível 1</b> está aberto antes disso só para teste (ajuste <code>CONFIG.dev.percursoTeste</code>).</div>` : ''}
   <div class="perc">
     <div class="perc-hero" style="--ec:${ELEM[c.el].c}">
       <div class="big"><div class="d-glow"></div>${heroSVG(c, tier(soloPick))}</div><div class="pedestal"></div>
       <h3 class="serif">${c.n}</h3>
       <div>${rbadge(c.r)} ${elTag(c.el)} · ${CLASSES[c.cls]} · Nv ${S.owned[soloPick].lvl}</div>
       <ul class="kit"><li><b>Ataque</b> ${k.basic === 'melee' ? 'combo corpo a corpo de 3 golpes' : k.basic === 'arrow' ? 'flechas à distância' : 'orbes mágicos à distância'}</li>
         <li><b>${k.s1.n}</b> recarga ${k.s1.cd}s</li><li><b>${k.s2.n}</b> recarga ${k.s2.cd}s</li><li><b>${k.ult.n}</b> especial com energia cheia</li></ul>
     </div>
     <div class="perc-side">
       <h4 class="serif">Nível do percurso</h4>
       <div class="tabs">${Array.from({length:maxLvl}, (_, i) => `<button class="${soloLvl === i + 1 ? 'on' : ''}" onclick="soloLvl=${i + 1};render_percurso()">Nível ${i + 1}</button>`).join('')}</div>
       <h4 class="serif">Herói (qualquer um da coleção)</h4>
       <div class="pgrid">${owned.map(id => { const h = C(id); return `<button class="pg ${id === soloPick ? 'on' : ''}" style="--ec:${ELEM[h.el].c};--rc:${RAR[h.r].hex}" onclick="soloPick='${id}';render_percurso()" title="${h.n}">${heroSVG(h, {tier:tier(id), head:true})}<small>${h.n}</small></button>`; }).join('')}</div>
       <div class="note">O herói ativo recebe a XP principal. Os outros heróis que você usar na expedição recebem ${Math.round(SOLO_XP_SHARE * 100)}% (percentual provisório). Dá para trocar de herói durante a expedição.</div>
       <div class="note">Com <b>AUTO</b> ligado o herói avança, luta e usa habilidades sozinho. Para assumir o controle: WASD/setas movem, J ataca, K e L usam habilidades, U solta o especial, Shift esquiva. No celular, use o direcional e os botões.</div>
       <button class="btn gold big" onclick="startSolo()">▶ Iniciar expedição 3D</button>
     </div>
   </div>`;
}

async function startSolo(){
  if (!S.owned[soloPick]) return;
  if (!percursoMaxLevel()){ toast('O Percurso é liberado ao concluir o Capítulo 1.'); return; }
  soloLvl = Math.min(soloLvl, percursoMaxLevel());
  closeModal();
  if (BT){ BT.cancel = true; BT = null; }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('on'));
  const scr = $('s-solo'); scr.classList.add('on');
  scr.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);
  const msg = $('soloMsg'); msg.hidden = false; msg.innerHTML = '<b>Preparando o percurso…</b><small>Carregando o motor 3D</small>';
  try { await loadThree(); }
  catch (e){ msg.innerHTML = `<b>Não foi possível abrir o 3D</b><small>Motivo: ${e.message}. Verifique a conexão e tente de novo.</small><button class="btn" onclick="exitSolo()">Voltar</button>`; return; }
  try { SG = createSolo(soloPick, soloLvl); msg.hidden = true; }
  catch (e){ console.error(e); SG = null; msg.innerHTML = `<b>Seu navegador não conseguiu iniciar o 3D</b><small>Motivo: ${e.message}</small><button class="btn" onclick="exitSolo()">Voltar</button>`; }
}
function exitSolo(){
  const api = SG; SG = null;
  $('s-solo').classList.remove('on'); $('soloBoss').hidden = true; $('soloPick').hidden = true;
  if (!api){ openScreen('percurso'); return; }
  const g = api.g; api.dispose();
  openScreen('percurso');
  soloRewards(g);
}
function soloToggleAuto(){ if (SG) SG.toggleAuto(); }
function soloQuality(){ if (SG) SG.cycleQuality(); }
function soloSwap(cid){ if (SG) SG.swap(cid); }
function soloOpenPicker(){ if (SG) SG.openPicker(); }
function soloRewards(g){
  const lines = [];
  Object.keys(g.xp).forEach(cid => {
    const xp = Math.round(g.xp[cid]), o = S.owned[cid]; if (!o || xp <= 0) return;
    o.xp = (o.xp || 0) + xp; const before = o.lvl; let capped = false;
    while (o.xp >= soloXpNeed(o.lvl)){
      if (!canLevel(o)){ capped = true; break; }
      o.xp -= soloXpNeed(o.lvl); o.lvl++;
    }
    const c = C(cid);
    lines.push(`<li><span class="xl-face">${heroSVG(c, {tier:tier(cid), head:true})}</span><span><b>${c.n}</b> +${fmt(xp)} XP${cid === g.activeEnd ? ' · ativo' : ''}${o.lvl > before ? ` · <b class="lvup">Nv ${before} → ${o.lvl}</b>` : ''}${capped ? ' · limite de nível: rompa na tela do herói' : ''}</span></li>`);
  });
  S.gold += g.gold; S.inv.minerio += g.mat; g.items.forEach(it => S.storage.push(it));
  if (g.items.some(it => ['epico','lendario','primevo'].includes(it.r))) S.side.epicGot = 1;
  if (g.kills > 0){ addDaily('percurso'); gainXp(Math.round(g.kills * 2)); }
  save(); renderHud();
  modal(`<h3>Expedição encerrada</h3>
    <p>${Math.floor(g.dist)} m percorridos · ${g.kills} abates · ${g.bosses} chefe(s) · ${Math.floor(g.time / 60)}min${String(Math.floor(g.time % 60)).padStart(2, '0')}s</p>
    ${lines.length ? `<ul class="xpl">${lines.join('')}</ul>` : '<p>Nenhuma XP ganha desta vez.</p>'}
    <div class="rw"><span>🪙 ${fmt(g.gold)} dracmas</span><span>🪨 ${g.mat} minério</span>${g.items.map(it => `<span style="color:${RAR[it.r].hex}">${itemSVG(it.slot, it.r)} ${it.name}</span>`).join('')}</div>
    <div class="note">O herói ativo em cada abate recebe 100% da XP; os outros que você usou recebem ${Math.round(SOLO_XP_SHARE * 100)}% (provisório).</div>
    <button class="btn gold" onclick="closeModal();render_percurso()">Ótimo!</button>`);
}
