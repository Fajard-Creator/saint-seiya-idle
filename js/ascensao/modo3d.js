const A3D_ANISO_CEL = 4;   /* v1.42: teto da anisotropia no celular (usado aqui e em sol.js); faltava a declaração e a Ascensão não abria no celular */
/* =========================================================
   ASCENSÃO 3D (v0.12, primeira versão jogável) — só o HADES.
   Caminho fechado (nada de mapa aberto): lances de escada da Grécia → patamares-ARENA que se
   fecham com barreira de runas até a onda acabar → SUBCHEFE (Minotauro) → templo com o CHEFE
   (Quimera) em 3 fases, barra de vida grande no topo. Combate de ação sem a dificuldade dos
   "souls": ataques sempre sinalizados no chão, esquiva com invencibilidade e AUTO que vence se
   o Hades estiver forte (a chance de esquivar no AUTO cresce com o poder dele).
   Modelo do Hades: IA gratuita + pintura projetada (hades-ia.js); monstros, colunas, braseiros e
   ciprestes: arte pintada do jogo em "cartões" 3D. Celular primeiro (em pé e deitado).
   Números PROVISÓRIOS (balanceamento).
   ========================================================= */
const A3D = {
  recomendado:n => 900 + 650 * (Math.min(n,12) - 1) + 1550*Math.log1p(Math.max(0,n-12)/3),
  /* v0.14 (PROVISÓRIO, calibrado só por simulação do AUTO): vida e ataque dos inimigos crescem na mesma proporção do
     poder recomendado, então um Hades no poder recomendado sente o mesmo desafio em todo templo (antes os inimigos
     ficavam para trás: no templo 12 o ataque era 4,3x o do templo 1 e o poder recomendado, 8,9x).
     dano: multiplicador único do ataque de todos os inimigos, para ajustar a dificuldade num lugar só. */
  escala:n => A3D.recomendado(n) / 900,
  fatorHp:n => A3D.escala(n), fatorAtk:n => A3D.escala(n), dano:3,
  mobs:{
    /* v0.14: cada um com o seu golpe (ia, ver inimigos3d.js); distancia = fica longe e recua se o Hades chegar perto;
       pesado = só o 3º golpe do combo e as habilidades interrompem; escudo = bloqueia os golpes comuns */
    esqueleto:{img:'inimigos2d/espartoi', alt:1.8, hp:900, atk:85, vel:2.6, alc:1.8, prep:.55, cd:1.8, ia:'corte'},
    hoplita:{img:'inimigos2d/hoplita', alt:1.9, hp:1300, atk:80, vel:2.1, alc:3.2, prep:.65, cd:2.1, ia:'lanca', escudo:true},
    lobo:{img:'inimigos2d/lobo', alt:1.5, hp:800, atk:95, vel:3.6, alc:4, prep:.45, cd:1.6, ia:'bote'},
    satiro:{img:'inimigos2d/satiro', alt:1.75, hp:1000, atk:90, vel:2.8, alc:4, prep:.55, cd:1.9, ia:'pulo'},
    automato:{img:'inimigos2d/automato', alt:2.6, hp:1600, atk:95, vel:1.9, alc:2.7, prep:.75, cd:2.2, ia:'pisao', pesado:true},
    harpia:{img:'inimigos2d/harpia', alt:1.7, hp:700, atk:80, vel:3.4, alc:6, prep:.6, cd:2.2, ia:'mergulho'},
    gorgona:{img:'inimigos2d/gorgona', alt:2.5, hp:1200, atk:75, vel:2.0, alc:6.5, prep:.9, cd:3.2, ia:'olhar', distancia:4.5},
    sacerdote:{img:'inimigos2d/sacerdote', alt:1.85, hp:900, atk:85, vel:2.2, alc:9.5, prep:.7, cd:2.8, ia:'orbe', distancia:7},
    ciclope:{img:'inimigos2d/ciclope', alt:4.4, hp:3400, atk:120, vel:1.6, alc:3.6, prep:1.15, cd:2.8, ia:'clava', pesado:true},
    /* v1.22: Rei Lépus — a lebre colossal que Órion caçava nas estrelas (inspirada no espírito de um rei-coelho de MMO, desenho original).
       Elite fixa do templo 3: salta e esmaga onde cai, pisoteia em volta e, ferido, chama as Lebres de Órion. Números PROVISÓRIOS. */
    lepus:{img:'inimigos2d/lepus', nome:'Rei Lépus', alt:2.5, hp:2600, atk:100, vel:2.5, alc:3, prep:.85, cd:2.3, ia:'lepus', pesado:true},
    lebre:{img:'inimigos2d/lepus', nome:'Lebre de Órion', alt:1.05, hp:420, atk:55, vel:4.2, alc:3.6, prep:.42, cd:1.5, ia:'bote'},
    /* v1.58 BESTIÁRIO (bestas3d.js): cada um herda vida, ataque e ritmo do bicho que substitui no domínio dele; `som` = voz emprestada */
    centauro:{img:'inimigos2d/automato', nome:'Centauro Lanceiro', alt:2.45, hp:1600, atk:95, vel:2.5, alc:3.7, prep:.75, cd:2.35, ia:'centauro', pesado:true, som:'satiro', toque:2.35},
    karkinos:{img:'inimigos2d/hoplita', nome:'Karkinos', alt:1.72, hp:1500, atk:80, vel:2.1, alc:2.9, prep:.65, cd:2.1, ia:'karkinos', escudo:true, som:'automato', toque:1.75},
    piton:{img:'inimigos2d/gorgona', nome:'Píton do Ninho', alt:2.35, hp:1700, atk:80, vel:2.1, alc:3.2, prep:.65, cd:2.1, ia:'piton', som:'gorgona', toque:1.45},
    ortro:{img:'inimigos2d/lobo', nome:'Filhote de Ortro', alt:1.6, hp:800, atk:95, vel:3.5, alc:3.8, prep:.45, cd:1.75, ia:'ortro', som:'lobo', toque:1.45},
  },
  subchefe:{img:'inimigos2d/minotauro', nome:'Minotauro, Guardião da Escadaria', alt:4.2, hp:14000, atk:170, vel:2.4, alc:3.6, prep:.9, cd:2.2},
  chefe:{img:'inimigos2d/quimera', nome:'Quimera do Templo', alt:6, hp:32000, atk:190, vel:2.6, alc:4.4, prep:.95, cd:2},
};
let A3 = null;
const A3D_DONS = {
  atena:{nome:'Atena', efeito:'−12% de dano recebido', defesa:.88},
  ares:{nome:'Ares', efeito:'+25% de dano na postura quebrada', ataque:1.25},
  hermes:{nome:'Hermes', efeito:'−25% de recarga da esquiva', recarga:.75}
};
const A3D_META = 270;
const a3dTempo = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function a3dEstado(){
  const mapa = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!mapa(S.a3d)) S.a3d = {};
  const e = S.a3d;
  e.max = Number.isSafeInteger(e.max) ? Math.max(0, e.max) : 0;
  if (!mapa(e.estrelas)) e.estrelas = {};
  if (!mapa(e.tempos)) e.tempos = {};
  /* C3PO (juiz A4): saneamento completo — estrela inteira 0–3, tempo finito > 0,
     contador de telemetria finito ≥ 0; campo desconhecido é preservado. */
  for (const k of Object.keys(e.estrelas)){ const v = Math.floor(e.estrelas[k]);
    if (!Number.isFinite(v) || v <= 0) delete e.estrelas[k]; else e.estrelas[k] = Math.min(3, v); }
  const temposOk = m => { if (!mapa(m)) return {}; for (const k of Object.keys(m)) if (!(Number.isFinite(m[k]) && m[k] > 0)) delete m[k]; return m; };
  e.tempos = temposOk(e.tempos); if (e.temposCurtos != null) e.temposCurtos = temposOk(e.temposCurtos);
  if (!mapa(e.tel)) e.tel = {};
  for (const k of Object.keys(e.tel)){ const r = e.tel[k]; if (!mapa(r)){ delete e.tel[k]; continue; }
    for (const c of Object.keys(r)){ if (typeof r[c] === 'number') r[c] = Number.isFinite(r[c]) && r[c] > 0 ? r[c] : 0;
      else if (mapa(r[c])) for (const d of Object.keys(r[c])) if (typeof r[c][d] === 'number') r[c][d] = Number.isFinite(r[c][d]) && r[c][d] > 0 ? r[c][d] : 0; } }
  if (!mapa(e.dicas)) e.dicas = {};
  for (const k of Object.keys(e.dicas)) if (typeof e.dicas[k] === 'number' && !Number.isFinite(e.dicas[k])) e.dicas[k] = 0;
  if(!e.jornadaLonga){
    if (!mapa(e.temposCurtos)) e.temposCurtos = e.tempos;   /* migração sem sobrescrever o que já existe */
    e.tempos={};e.jornadaLonga=true;
  }
  if (!Object.hasOwn(A3D_DONS, e.dom)) e.dom = 'atena';
  return e;
}
function a3dMetas(J){
  const grupo = [J.h, ...(J.aliados || [])];
  const vida = grupo.reduce((a,h) => a + Math.max(0,h.hp), 0) / grupo.reduce((a,h) => a + h.max, 0);
  return {vida, saude:vida > .5, tempo:J.tempo < (J.meta||A3D_META)};
}
function a3dEscolherDom(k){
  if (!Object.hasOwn(A3D_DONS, k)) return;
  a3dEstado().dom = k; save();
  document.querySelectorAll('.a3-dons button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dom === k)));
}
/* As patrulhas mudam a partir do 2º templo sem aumentar a quantidade de monstros ou de elites. */
function a3dPatrulhas(n, arenas){
  const grupos = [['satiro','lobo','esqueleto'], ['harpia','automato','hoplita'], ['hoplita','sacerdote','esqueleto'], ['harpia','gorgona','automato','satiro']];
  if (n < 2) return;
  arenas.forEach((s,i) => {
    const grupo = grupos[i%grupos.length], mobs = s.onda.mobs;
    mobs[mobs.length - 1] = grupo[(n - 2 + i) % grupo.length];
  });
  /* v1.22: no templo 3 o Rei Lépus guarda a arena do meio com duas Lebres de Órion (elite fixa) */
  const sL = n === 3 && arenas.length && arenas[Math.min(1, arenas.length - 1)];
  if (sL && sL.onda && sL.onda.mobs && !sL.onda.sub){ sL.onda.mobs = ['lepus', 'lebre', 'lebre']; }   /* v1.23: só o bando na arena dele (a crítica viu 5 inimigos e o rei sumindo no meio) */
}
/* v0.21: qualquer herói do grupo; sem o herói na coleção, uma PRÉVIA por classe (números provisórios) */
const A3D_PREVIA = {guerreiro:{hp:9000, atk:520, crit:.15}, tanque:{hp:12500, atk:380, crit:.08}, curandeiro:{hp:8200, atk:340, crit:.1},
  assassino:{hp:7600, atk:600, crit:.28}, arqueiro:{hp:7800, atk:560, crit:.2}, mago:{hp:7600, atk:590, crit:.15}};
function a3dStatsHeroi(k){
  const o = S.owned[k], cls = (typeof HEROIS3D === 'object' && HEROIS3D[k] || {}).cls || (C(k) || {}).cls;
  const base = o ? heroStats(k) : k === 'hades' ? {hp:9000, atk:520, def:260, spd:110, crit:.15} : A3D_PREVIA[cls] || A3D_PREVIA.guerreiro;
  return {hp:Math.round(base.hp * 3.2), atk:Math.round(base.atk * 1.6), crit:Math.min(.5, base.crit || .1), poder:o ? charPower(k) : 1500, previa:!o};
}
function a3dStatsHades(){ return a3dStatsHeroi('hades'); }
/* v0.21: o "kit" de cada herói (tempos e alcance dos golpes, habilidade e especial). O do Hades fica aqui; os das
   outras classes em js/ascensao/grupo3d.js. imp = instante do acerto; fim = quando volta a andar (s). */
const A3D_KIT_HADES = {vel:5.2, alc:2.1,
  golpes:[{dur:.36, imp:.14, mult:1, alc:2.6, ang:1.25, rastro:[.22, .62], zune:.22}, {dur:.36, imp:.14, mult:1.15, alc:2.6, ang:1.25, rastro:[.22, .62], zune:.22},
          {dur:.55, imp:.26, mult:2.1, alc:3.4, ang:2.4, forte:true, salto:.9, rastro:[.3, .64], zune:.34}],
  hab:{imp:.16, fim:.55, gira:.4, rastro:[.06, .46], iniciar:(J, H) => a3dHabilidade(J, H), fazer:(J, H) => a3dCorrentes(J, H)},
  esp:{imp:1.02, fim:1.3, salto:1.4, rastro:[.94, 1.14], iniciar:(J, H) => a3dEspecial(J, H), fazer:(J, H) => a3dJulgamento(J, H)}};
const a3dKit = k => { if (typeof g3MontarKits === 'function'){ if (!A3D_KITS_HEROI.hades) g3MontarKits(); if (A3D_KITS_HEROI[k]) return A3D_KITS_HEROI[k]; } return a3dKitClasse(k); };   /* v1.50: kit próprio por herói (especiais3d.js) */
const a3dKitClasse = k => k === 'poseidon' ? A3_TRIDENTE : k === 'hades' || typeof A3D_KITS !== 'object' ? A3D_KIT_HADES : A3D_KITS[(HEROIS3D[k] || {}).cls] || A3D_KIT_HADES;
const a3dNome = H => H.k === 'hades' ? 'Hades' : (C(H.k) || {}).n || H.k;

/* ---------- tela de escolha (antes de carregar o 3D) ---------- */
// Depois dos sete domínios a Ascensão continua em páginas de 12 templos.
function a3LimiteTemplos(E){
  return S.settings.a3Livre ? Number.MAX_SAFE_INTEGER : E.max + 1;
}
function abrirAscensao3D(){
  const E = a3dEstado(), H = a3dStatsHades(), prox = E.max + 1;
  const limite = a3LimiteTemplos(E);
  const n = Math.min(limite, A3 && A3.nivelSel || prox), treino = n > prox;
  const rota=a3Jornada(n),guardiao=a3Guardiao(n),base=Math.floor((n-1)/12)*12;
  const ir=(k,label)=>`<button class="btn" onclick="A3=A3||{};A3.nivelSel=${k};closeModal();abrirAscensao3D()">${label}</button>`;
  modal(`<div class="a3-menu"><section class="a3-rota">
    <div class="a3-pintura" style="background-image:linear-gradient(transparent 25%,#1e1019f5 97%),url(${guardiao.arte||(guardiao.tipo==='quimera'?'assets/ascensao/carga-quimera.webp':ASSETS_IMG[guardiao.img]||'data:,')}),radial-gradient(ellipse at 75% 30%,#345364,#141626);background-size:cover,contain,cover;background-position:center,84% 25%,center;background-repeat:no-repeat"><small class="kicker">Ascensão 3D · ${guardiao.lugar}</small>
      <h3 class="serif">Templo ${String(n).padStart(2,'0')}</h3>
      <p>${guardiao.nome} · ${guardiao.dica}</p></div>
    <div class="a3-distancia">${rota.regiao} · ${rota.metros} m · ${rota.encontros} ${plural(rota.encontros, 'combate', 'combates')}</div>
    ${a3MapaDominios(E,n)}
    <div class="a3-pag">${base?ir(base,'‹') : ''}<b>Templos ${base+1}–${base+12}</b>${base+12<limite?ir(base+13,'›'):''}${n!==prox?ir(prox,'Atual · '+prox):''}</div>
    <div class="a3-niveis">${Array.from({length:12}, (_, i) => base + i + 1).map(k => `<button class="${k === n ? 'on' : ''}" ${k > limite ? 'disabled' : ''} data-colossal="${k%5===0}" onclick="A3=A3||{};A3.nivelSel=${k};closeModal();abrirAscensao3D()">${k}${E.estrelas[k] ? '<i>' + '★'.repeat(Math.max(0, Math.min(3, E.estrelas[k]))) + '</i>' : ''}</button>`).join('')}</div>
    ${S.settings.a3Livre ? `<button class="btn" id="a3TreinarChefe" onclick="closeModal();iniciarAscensao3D(${n}, a3dGrupoEscolhido(), true)">Treinar só o chefe · sem prêmios</button>` : ''}
    <div class="a3-metas"><span>★ Vida do grupo &gt; 50%</span><span>★ Menos de ${a3dTempo(rota.meta)}</span><span>${treino ? 'Treino · sem recompensas' : E.tempos[n] ? 'Recorde · ' + a3dTempo(E.tempos[n]) : n > E.max ? '1ª vitória · ' + (60 + 15*Math.min(n,12)) + ' 💎' : 'Templo concluído'}</span></div>
    <p class="note">Objetivo: suba a escadaria, vença as arenas e derrote ${guardiao.nome} no templo.${treino ? '' : ` Vitória paga a partir de <b>${fmt(2500 + 900 * Math.min(n, 24))} dracmas</b> (+ bônus por elite) e <b>${120 + 40 * Math.min(n, 24)} XP</b> por herói${n > E.max ? `, mais <b>${60 + 15 * Math.min(n, 12)} 💎</b> na 1ª conquista` : ' (repetição paga igual)'} .`}<br>
    AUTO luta sozinho · SEMI anda e ataca (habilidade e especial são seus) · MANUAL é tudo seu. Mover: analógico/WASD · Atacar, Esquiva, Habilidade e Especial nos botões (J, Espaço, K, U).</p>
    </section><section class="a3-preparo">
    <h4>Bênção do grupo</h4>
    <div class="a3-dons">${Object.entries(A3D_DONS).map(([k,d]) => `<button data-dom="${k}" aria-pressed="${E.dom === k}" onclick="a3dEscolherDom('${k}')"><b>${d.nome}</b><small>${d.efeito}</small></button>`).join('')}</div>
    ${typeof a3dMenuGrupo === 'function' ? a3dMenuGrupo(n) : `<p class="note">Poder recomendado: <b>${fmt(A3D.recomendado(n))}</b> · Hades: <b style="color:${H.poder >= A3D.recomendado(n) ? 'var(--ok)' : '#f87171'}">${fmt(H.poder)}</b>${H.previa ? ' (prévia)' : ''}. Com <b>AUTO</b>, um Hades forte vence sozinho.</p>`}
    </section><div class="row"><button class="btn gold big" onclick="closeModal();iniciarAscensao3D(${n}, typeof a3dGrupoEscolhido === 'function' ? a3dGrupoEscolhido() : null)">${treino ? 'Treinar no templo' : 'Subir ao templo'}</button><button class="btn" onclick="closeModal()">Voltar</button></div></div>`);
}

/* ---------- jogo ---------- */
/* grupo = ids dos heróis (o 1º é o líder, que você controla); sem grupo, só o Hades (como antes) */
// Nunca concluir a fase ou aplicar uma derrota por indisponibilidade da GPU.
function a3dFalhaGrafica(J,mensagem){
  if(A3!==J || !J.vivo || J.falhaGrafica)return;
  J.falhaGrafica=true;
  const grupo=J.grupoIds.slice(),nivel=J.nivel,soChefe=J.soChefe;
  sairAscensao3D(true);
  abrirAscensao3D();
  const aviso=document.createElement('section');
  aviso.className='a3-erro-gpu';
  aviso.setAttribute('role','alert');
  const texto=document.createElement('p');
  texto.textContent=mensagem+' Seu progresso salvo foi mantido.';
  const botao=document.createElement('button');
  botao.className='btn gold';
  botao.textContent='Tentar novamente';
  botao.onclick=()=>{closeModal();iniciarAscensao3D(nivel,grupo,soChefe);};
  aviso.append(texto,botao);
  $('mbox').prepend(aviso);
  $('mbox').scrollTop=0;
  botao.focus();
}
async function iniciarAscensao3D(nivel, grupo, soChefe = false){
  if (A3 && A3.vivo) return;
  const progresso = a3dEstado();
  if (!Number.isSafeInteger(nivel) || nivel < 1 || nivel > a3LimiteTemplos(progresso)) return;
  if (soChefe && !S.settings.a3Livre) return;
  const treino = soChefe || nivel > progresso.max + 1;
  grupo = (grupo && grupo.length ? grupo : typeof a3dGrupoEscolhido === 'function' ? a3dGrupoEscolhido() : ['hades']).filter((k, i, a) => a.indexOf(k) === i).slice(0, A3D_GRUPO.limite);
  const ov = document.createElement('div'); ov.className = 'a3'; ov.id = 'a3';
  ov.innerHTML = `<canvas></canvas><div class="a3-ferido"></div><div class="a3-barras"></div>
    <div class="a3-topo"><div class="a3-heroi"><span id="a3LiderArte"></span><b id="a3Nome">${typeof C === 'function' && C(grupo[0]) ? C(grupo[0]).n : 'Hades'}</b><div class="a3-hp"><s id="a3HpRec"></s><i id="a3Hp"></i></div><div class="a3-en"><i id="a3En"></i></div></div>
      <div class="a3-meio"><small id="a3Fase">${treino ? 'Treino · ' : ''}Templo ${nivel}</small><b id="a3Obj">Suba a escadaria</b></div>
      <div class="a3-ctl"><button id="a3Auto" aria-label="Modo de controle: automático, semiautomático ou manual" aria-pressed="true" onclick="A3&&A3.alternarAuto()">AUTO</button><button id="a3Vel" aria-label="Velocidade dobrada no automático" aria-pressed="false" onclick="A3&&A3.alternarVel()">×2</button>${botaoOpcoesLuta()}<button id="a3Pausa" aria-label="Pausar ou sair" onclick="a3dPausar(A3)">❚❚</button></div></div>
    <div class="a3-chefe" id="a3Chefe" hidden><b id="a3ChefeN"></b><div class="a3-fases"><div class="a3-chefe-bar"><i id="a3ChefeHp"></i><s id="a3ChefeRec"></s><em style="left:70%"></em><em style="left:35%"></em></div><u style="left:70%"></u><u style="left:35%"></u></div><div class="a3-post" id="a3Post"><i id="a3PostI"></i></div></div>
    <div class="a3-aviso" id="a3Aviso"></div><div class="a3-sair" id="a3Sair" aria-live="assertive"></div><div class="a3-dica" id="a3Dica"></div><div class="a3-cadeia" id="a3Cad"><b id="a3CadN"></b><small id="a3CadL">golpes</small></div><div class="a3-flut" id="a3Flut"></div>
    <div class="a3-grupo" id="a3Grupo"></div><div class="a3-joy" id="a3Joy"><i></i></div><div class="a3-teclas" aria-hidden="true"><span><kbd>W</kbd></span><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><small>mover</small></div>
    <div class="a3-bts"><button class="a3-b esq" data-b="esq"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 9h8L7 5l13 7-13 7 3-4H2m0-3h12"/></svg><span>Esquiva</span><kbd>Espaço</kbd><i class="cd" id="a3EsqCd"></i></button><button class="a3-b hab" data-b="hab"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 13 5 16a3 3 0 0 0 4 4l5-5a3 3 0 0 0 0-4M16 11l3-3a3 3 0 0 0-4-4l-5 5a3 3 0 0 0 0 4M8 16l8-8"/></svg><span id="a3HabN">Correntes</span><kbd>K</kbd><i class="cd" id="a3HabCd"></i></button>
      <button class="a3-b esp" data-b="esp"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 1l2 8 7-4-5 7 5 7-7-4-2 8-2-8-7 4 5-7-5-7 7 4z"/></svg><span id="a3EspN">Julgamento</span><kbd>U</kbd><i class="en" id="a3EspEn"></i></button><button class="a3-b atk" data-b="atk"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 15 17 4l4-1-1 4L9 18M4 13l7 7M3 21l4-4M13 6 5 3l2 6m8 5 6 7m-7-1 6-7"/></svg><span>Atacar</span><kbd>J</kbd></button></div>
    <output hidden id="a3Fps"></output><div class="a3-passo" id="a3Passo"></div><div class="a3-res" id="a3Intervalo"></div>
    <div class="a3-carregando" id="a3Carr">Preparando a escadaria…<button class="btn" onclick="sairAscensao3D()">Cancelar</button></div><div class="a3-res" id="a3Res"></div>`;
  document.body.appendChild(ov);
  document.querySelectorAll('.screen.on').forEach(s => s.classList.remove('on'));
  const J = A3 = {vivo:true, ov, nivel, treino, soChefe, domId:progresso.dom, dom:A3D_DONS[progresso.dom], grupoIds:grupo, auto:S.settings.a3Auto !== false, raf:0, tempo:0, inimigos:[], efeitos:[], projeteis:[], perigos:[], lento:0, tremor:0, parado:0, fase:'subindo', acabou:false, quedas:0, abates:0, nivelSel:nivel};
  try {
    if(typeof Teatro3D!=='undefined'&&Teatro3D.soltar)try{Teatro3D.soltar('ascensao');}catch(e){} const cv=ov.querySelector('canvas');
    const opcoes={antialias:!(typeof DESEMPENHO==='object'&&DESEMPENHO.movel)||devicePixelRatio<1.5,powerPreference:'high-performance'};
    J.contexto=cv.getContext('webgl2',opcoes)||cv.getContext('webgl',opcoes);
    if(!J.contexto)return a3dFalhaGrafica(J,'WebGL indisponível. Ative a aceleração gráfica ou use outro navegador.');
    cv.addEventListener('webglcontextlost',()=>a3dFalhaGrafica(J,'A conexão com a placa gráfica foi interrompida.'),{once:true});
    /* v0.81 (req. 17): os efeitos tingidos começam já, em paralelo com o carregamento (antes o aquecimento esperava ~2 s por eles) */
    if (typeof vfxSrc === 'function') A3D_VFX.forEach(([k, c]) => { try { vfxSrc(k, c); } catch (e){} });
    if (typeof vfxSrc === 'function' && grupo.includes('protagonista') && S.protagonista && ELEM[S.protagonista.el])   /* v0.89: o corte do protagonista na cor dele */
      ['vfx/hades-corte', 'vfx/hades-impacto', 'vfx/neutro-explosao'].forEach(k => { try { vfxSrc(k, ELEM[S.protagonista.el].c); } catch (e){} });
    await Promise.all([loadThree(),carregarMalhasAscensao()]); if (!J.vivo) return;
    if (typeof carregarHeroi3D === 'function'){ const ok = await Promise.all(grupo.map(carregarHeroi3D)); J.grupoIds = grupo.filter((k, i) => ok[i]);
      if (typeof a3dLiderReserva === 'function') J.grupoIds = await a3dLiderReserva(J.grupoIds);   /* v1.41: líder que não carregou cede a vez a outro herói da conta */
      if (!J.grupoIds.length) J.grupoIds = ['hades']; }   /* o Hades embutido é o último recurso */
    if (!J.vivo) return;
    if (J.grupoIds.length !== grupo.length) toast('Parte do grupo não carregou. Confira os arquivos 3D do jogo.');
    if (typeof a3dCargaPreparar === 'function') a3dCargaPreparar(J);   /* v0.25: pintura da tela de carregamento do chefe */
    const pedraHD = typeof a3dPedraHDCarregar === 'function' ? a3dPedraHDCarregar(J) : null;   /* v0.25: pedra fotográfica do templo, em paralelo */
    const mundo = typeof a3MundoCarregar === 'function' ? a3MundoCarregar(J) : null;   /* v1.50: cenário novo (mundo3d.js); sem os arquivos, fica o anterior */
    J.colosso=a3TemaColosso(nivel);   /* v0.73: colosso do domínio (12, 24, 36…) */
    J.dominioTema=a3TemaDominio(nivel);   /* v0.73: cor, brilho e clima do domínio (a partir do 13) */
    const [imgs,atlas,arte]=await Promise.all([a3dCarregarImagens(),J.colosso?a3CarregarAtlasSolar(J.colosso):null,a3ArteCacada(J.colosso)]);
    J.arteCacada=arte;
    J.atlasSolar=atlas;
    if (pedraHD) await pedraHD;
    if (mundo) await mundo;
    if (!J.vivo) return;
    const estatuas=auroraLer(THREE);
    a3dMontar(J, imgs);
    const modelos = await estatuas;
    if(!J.vivo)return;
    auroraInstalar(J,THREE,modelos);
    await a3dAquecer(J);
    if (!J.vivo) return;
    $('a3Carr').remove();
    if (J.soChefe){
      // Usar a mesma entrada da travessia para manter formação, câmera e introdução.
      const sala = J.arenas[J.arenas.length - 1];
      J.arenas.slice(0, -1).forEach(a => { a.feita = true; });
      a3dLevarAoTemplo(J, sala);
      a3dRoteiro(J, true);
    } else { a3dAviso(`<small>Ascensão · Templo ${nivel}</small>${J.regiao}`, 2000);
      /* Frente D: o líder saúda a subida (legenda, sem áudio novo) depois do aviso do templo */
      setTimeout(() => { if (J.vivo && A3 === J && !J.acabou && typeof a3Fala === 'function') a3Fala(J, J.h, 'entrada', {ms:2000}); }, 2100); }
    J.ult = performance.now(); J.raf = requestAnimationFrame(t => a3dQuadro(J, t));
  } catch (e){
    if(!J.vivo||A3!==J)return;
    console.warn('Ascensão indisponível',e);
    const rede = e instanceof TypeError || /fetch|network|load|conex/i.test(String(e && e.message || e));
    a3dFalhaGrafica(J, rede ? 'Falha ao baixar os arquivos do templo. Confira a conexão e tente novamente.'
      : 'Algo inesperado interrompeu a subida (não foi a conexão). Tente novamente; se repetir, feche e reabra o jogo.');
  }
}
function a3dCarregarImagens(){
  const ks = ['hades3d/frente', 'hades3d/costas', 'hades3d/perfil-esq', 'hades3d/perfil-dir', 'escadaria/chao', 'escadaria/coluna', 'escadaria/braseiro', 'escadaria/cipreste', 'escadaria/templo', 'escadaria/tita', 'escadaria/panorama', 'escadaria/rocha',
    ...Object.values(A3D.mobs).map(m => m.img), A3D.subchefe.img, A3D.chefe.img, 'inimigos2d/hidra'].filter((k, i, a) => a.indexOf(k) === i);
  const extras = [...Object.values(A3D.mobs).map(m => m.img + '-ataque'), A3D.subchefe.img + '-ataque', A3D.chefe.img + '-ataque'];
  const um = k => new Promise(ok => { if (!ASSETS_IMG[k]){ ok([k, null]); return; } const i = new Image();
    const fim = v => { clearTimeout(t); ok([k, v]); }; const t = setTimeout(() => fim(null), 12000);   /* C3PO A5: imagem pendurada não trava a subida (ausência já é tolerada) */
    i.onload = () => fim(i); i.onerror = () => fim(null); i.src = ASSETS_IMG[k]; });
  return Promise.all([...ks, ...extras].map(um)).then(l => Object.fromEntries(l));
}

/* ---------- cenário ---------- */
function a3dMontar(J, imgs){
  const T = THREE, ov = J.ov, cv = ov.querySelector('canvas');
  const movel=J.movel=typeof DESEMPENHO==='object'&&DESEMPENHO.movel;
  const r = J.r = new T.WebGLRenderer({canvas:cv, context:J.contexto, antialias:!movel||devicePixelRatio<1.5});
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .86; /* C3PO: exposição levemente maior com menos preenchimento */
  if (typeof cineCriar === 'function') try { cineCriar(J, T); } catch (e){ J.cine3 = null; J.desenhar = null; r.toneMapping = T.ACESFilmicToneMapping; r.info.autoReset = true; console.warn('Cinema indisponível', e); }   /* v1.50: imagem HDR */
  r.shadowMap.enabled = true; r.shadowMap.type = movel?T.PCFShadowMap:T.PCFSoftShadowMap;
  /* luz de entardecer: sol baixo e quente de um lado, céu frio do outro, neblina violeta (nada de mármore "estourado") */
  const cena = J.cena = new T.Scene(); cena.background = new T.Color(0x14121c); cena.fog = new T.Fog(0x503a4e, 16, 58);   /* fonte única da névoa base (a3Horizonte não sobrescreve mais) */
  const hemi = J.hemi = new T.HemisphereLight(0xffebd2, 0x473857, .42); cena.add(hemi);   /* v1.04: céu quente (antes azulado; pesquisa Titan Quest II + pedido de não usar azul) */
  const contra = J.contra = new T.DirectionalLight(0xd9906a, .5); contra.position.set(-9, 7, 18); cena.add(contra);
  const sol = J.sol = new T.DirectionalLight(0xffce91, 1.85); sol.castShadow = true; sol.shadow.mapSize.set(movel?512:1024, movel?512:1024); sol.shadow.bias = -.0004; sol.shadow.normalBias=.05;
  Object.assign(sol.shadow.camera, {left:-A3D_SOL.area, right:A3D_SOL.area, top:A3D_SOL.area, bottom:-A3D_SOL.area, near:.5, far:40}); cena.add(sol); cena.add(sol.target);
  const tex = (img, rep) => { const t = new T.Texture(img); t.encoding = T.sRGBEncoding; t.needsUpdate = true; if (rep){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 4; return t; };
  /* céu e nuvens antigos: só se o entorno (cenario3d.js, v0.13) não estiver carregado */
  if (typeof a3dEntorno !== 'function' && imgs['escadaria/fundo3']){ const c = new T.Mesh(new T.CylinderGeometry(90, 90, 70, 48, 1, true), new T.MeshBasicMaterial({map:tex(imgs['escadaria/fundo3'], [3, 1]), side:T.BackSide, fog:false}));
    c.position.y = 18; cena.add(c); J.ceu = c; }
  /* mar de nuvens embaixo */
  if (typeof a3dEntorno !== 'function'){ const nv = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshBasicMaterial({color:0x8a7a9a, transparent:true, opacity:.55, fog:true})); nv.rotation.x = -Math.PI / 2; nv.position.y = -6; cena.add(nv); }
  Object.assign(J,a3Jornada(J.nivel));
  const seg=J.seg;
  const chaoT = imgs['escadaria/chao'] ? tex(imgs['escadaria/chao'], [1, 1]) : null;
  /* v0.13.2: Phong (fosco) em vez de Standard: o mármore tem rugosidade 0,88 e quase não muda, e o chão cobre meia tela —
     no teste o quadro ficou bem mais leve */
  /* v0.81 (req. 17): uma cópia da textura do mármore por repetição (antes uma por trecho: a mesma imagem 1024 px subia
     ~12 vezes para a placa de vídeo no aquecimento) */
  const marmT = new Map(), marmTex = rep => { const k = rep[0].toFixed(3) + 'x' + rep[1].toFixed(3); let t = marmT.get(k);
    if (!t){ t = chaoT.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); marmT.set(k, t); } return t; };
  /* v0.92: o piso de cada bloco de 12 templos puxa para a pedra do seu chefe final (o mármore branco era igual em todos) */
  const ambP = typeof a3Ambiente === 'function' && a3Ambiente(J), corMarm = ambP && ambP.piso != null ? ambP.piso : null;
  const marm = (rep) => new T.MeshPhongMaterial({map:chaoT ? marmTex(rep) : null, color:A3_AURORA[J.nivel-1]?0x585067:corMarm != null ? corMarm : chaoT ? 0x776c60 : 0x7a7266,
    shininess:ambP && ambP.pisoBrilho != null ? ambP.pisoBrilho : 8, specular:ambP && ambP.pisoEspec != null ? ambP.pisoEspec : 0x1a1816});   /* C3PO B8: Kraken molhado, Cronos fosco */
  J.marm = marm;
  /* v0.41 (PDF 14/12, item 7: nada de laje flutuando): a base das escadas e das arenas era uma caixa cinza lisa de 3–4 m,
     que de lado parecia uma laje solta no ar. Agora é um embasamento de cantaria com a pedra fotográfica (projeção
     triplanar, a mesma do templo), que escurece para o pé e desce fundo até sumir na encosta e na névoa. */
  const A3D_PLINTO = {fundo:30, tom:0x5a5049, pe:.1, curva:1.6,   /* metros abaixo do piso; tom do topo; fração do tom no pé; quanto antes escurece */
    /* v0.44 (PDF V3, req. 07): de longe a base era um bloco reto e escuro. Agora vira talude de rocha: abaixo da faixa de
       cantaria (topo) ela se alarga e as faces ficam irregulares, como uma encosta que nasce da montanha. */
    cantaria:.08, talude:1.7, expoente:1.15, rugas:2.6};   /* fração lisa do topo; alargamento no pé; forma do alargamento; desvio (m) das faces */
  const matPlinto = J.matPlinto || (J.matPlinto = (typeof a3dMatPedraHD === 'function' && a3dMatPedraHD(J, T)) || new T.MeshLambertMaterial({vertexColors:true}));
  const plinto = (w, h, d, inclinacao = 0) => { const g = new T.BoxGeometry(w, h, d, 6, 22, 6), P = g.attributes.position, c = new Float32Array(P.count * 3), tom = new T.Color(A3D_PLINTO.tom);
    const L = A3D_PLINTO, ruido = (a, b, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v) - .5; };
    for (let i = 0; i < P.count; i++){ const x = P.getX(i), y = P.getY(i), z = P.getZ(i), t = Math.max(0, ((h / 2 - y) / h - L.cantaria) / (1 - L.cantaria));
      if (t > 0){ const abre = 1 + L.talude * t ** L.expoente, r = L.rugas * Math.min(1, t * 4), qx = Math.round(x * 4), qy = Math.round(y * 4), qz = Math.round(z * 4);
        P.setX(i, x * abre + Math.sign(x) * r * ruido(qy, qz, 1));
        if (!inclinacao) P.setZ(i, z * abre + Math.sign(z) * r * ruido(qx, qy, 2));
      }
    }
    for (let i = 0; i < P.count; i++){ const k = A3D_PLINTO.pe + (1 - A3D_PLINTO.pe) * Math.min(1, Math.max(0, (P.getY(i) + h / 2) / h)) ** A3D_PLINTO.curva; c[i * 3] = tom.r * k; c[i * 3 + 1] = tom.g * k; c[i * 3 + 2] = tom.b * k; }
    if (typeof a3dLinear === 'function') a3dLinear(c);   /* cor por vértice em linear, como as outras peças de pedra */
    // Nas escadas, elevar cada seção em Y sem deslocar as extremidades em Z.
    // A largura ainda se abre na encosta. Os patamares mantêm o talude original.
    if (inclinacao) for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + P.getZ(i) * inclinacao);
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return new T.Mesh(g, matPlinto); };
  /* degraus: uma malha instanciada por lance */
  for (const s of seg){
    if(s.t==='via'){a3ConstruirVia(J,s,T);continue;}
    if (s.t === 'escada'){
      if (J.mundo){ a3MundoEscada(J, T, s); continue; }   /* v1.50 */
      const g = new T.BoxGeometry(s.meia * 2, s.alto, s.fundo), m = new T.InstancedMesh(g, marm([3, .4]), s.n), mt = new T.Matrix4();
      for (let i = 0; i < s.n; i++){ mt.makeTranslation(0, s.y0 + s.alto * (i + .5) - s.alto * .5 + s.alto / 2, s.z0 + s.fundo * (i + .5)); m.setMatrixAt(i, mt); }
      // Girar o bloco inteiro empurrava o topo cerca de 7 m para o caminho anterior.
      // A face superior acompanha a linha dos pés, com 4 cm de folga sob os degraus.
      const hB = 4 + A3D_PLINTO.fundo;
      const base = plinto(s.meia * 2 + .6, hB, s.z1 - s.z0, s.alto / s.fundo);
      base.position.set(0, (s.y0 + s.y1 - hB) / 2 - .04, (s.z0 + s.z1) / 2);
      base.receiveShadow = true; cena.add(base);
      m.receiveShadow = true; cena.add(m);s.degraus=m;s.base=base;
    } else {
      if (J.mundo && !(s.onda && s.onda.chefe && !a3Colossal(J.nivel))) a3MundoArena(J, T, s); else {
      const p = new T.Mesh(new T.BoxGeometry(s.meia * 2, .5, s.z1 - s.z0), marm([s.meia / 2.5, (s.z1 - s.z0) / 5])); p.position.set(0, s.y - .25, (s.z0 + s.z1) / 2); p.receiveShadow = true; cena.add(p);s.patamar=p;
      const hP = 3 + A3D_PLINTO.fundo, borda = plinto(s.meia * 2 + .5, hP, s.z1 - s.z0 + .5); borda.position.set(0, s.y - .55 - hP / 2, (s.z0 + s.z1) / 2); borda.receiveShadow = true; cena.add(borda);s.borda=borda; }
      /* barreira de runas (aparece quando a arena fecha) */
      const bar = new T.Mesh(new T.CylinderGeometry(Math.max(s.meia, (s.z1 - s.z0) / 2) * 1.05, Math.max(s.meia, (s.z1 - s.z0) / 2) * 1.05, 3.2, 48, 1, true),
        new T.MeshBasicMaterial({color:0xc8405a, map:a3dTexBarreira(T, J), transparent:true, opacity:0, side:T.DoubleSide, depthWrite:false, blending:T.AdditiveBlending}));
      /* v0.22: o trecho da parede a menos de ~4 m da câmera some (não vira véu claro na frente de tudo) */
      bar.material.onBeforeCompile = sh => {
        sh.vertexShader = `varying float vProf;
${sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vProf = -mvPosition.z;`)}`;
        sh.fragmentShader = `varying float vProf;
${sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
  gl_FragColor.a *= smoothstep(3.0, 7.5, vProf);`)}`; };
      bar.position.set(0, s.y + 1.4, (s.z0 + s.z1) / 2); bar.visible = false; cena.add(bar); s.barreira = bar;
    }
  }
  /* adereços pintados em "cartões" (colunas, braseiros, ciprestes) ao longo do caminho */
  const cartaoT = new Map();   /* v0.81: uma textura por imagem de cartão (eram 20 cópias do cipreste) */
  const cartao = (img, alt, x, yy, zz) => { if (!img) return null; let t = cartaoT.get(img); if (!t){ t = tex(img); cartaoT.set(img, t); } const sp = new T.Sprite(new T.SpriteMaterial({map:t, transparent:true, alphaTest:.25}));
    sp.center.set(.5, 0); sp.scale.set(alt * img.width / img.height, alt, 1); sp.position.set(x, yy, zz); cena.add(sp); return sp; };
  J.fogos = []; J.posFogos = [];
  /* v0.13.2: desempenho — eram 16 luzes pontuais (uma por braseiro) calculadas em cada pixel do mármore, perto ou
     longe; agora 4 luzes fixas que vão para os 4 braseiros mais perto do Hades (o número de luzes não muda, então
     nenhum material recompila). Os braseiros longe continuam com o brilho pintado e o fogo do cartão. */
  const corFogo = ambP && ambP.luz != null ? new T.Color(0xff9a40).lerp(new T.Color(ambP.luz), .35).getHex() : 0xff9a40;   /* C3PO B3: braseiro na luz do domínio */
  for (let i = 0; i < (movel?2:4); i++){ const l = new T.PointLight(corFogo, 1.1, 9, 2); l.position.set(0, -500, 0); cena.add(l); J.fogos.push(l); }
  /* v0.18.1: colunas e braseiros de verdade (js/ascensao/aderecos3d.js); sem ele, os cartões pintados */
  const ad3 = typeof a3dColunas === 'function', cols3 = [], bras3 = [];
  seg.forEach((s, i) => {
    if(s.t==='via')return;
    if (s.t === 'escada'){ for (let k = 1; k < s.n; k += 4){ const zz = s.z0 + s.fundo * k, yy = s.y0 + s.alto * k;
        /* v0.18: perto dos pórticos 3D das arenas não vai o cartão de coluna (ficava uma coluna pintada colada na de pedra) */
        if (!((k === 1 && i > 0) || s.z1 - zz < 1)){
          if (ad3){ cols3.push({x:-s.meia - .75, y:yy, z:zz, s:i}, {x:s.meia + .75, y:yy, z:zz, s:i}); }
          else { cartao(imgs['escadaria/coluna'], 4.2, -s.meia - .6, yy, zz); cartao(imgs['escadaria/coluna'], 4.2, s.meia + .6, yy, zz); } }
        if (k % 8 === 1 && !J.mundo){ for (const lado of [-1, 1]){ const c = cartao(imgs['escadaria/cipreste'], 5.5, lado * (s.meia + 2.4), yy - .6, zz + .8); if (c) (J.ciprestes || (J.ciprestes = [])).push(c); } } } }
    else {
      const cs = [[-s.meia + .6, s.z0 + .8], [s.meia - .6, s.z0 + .8], [-s.meia + .6, s.z1 - .8], [s.meia - .6, s.z1 - .8]];
      cs.forEach(([x, zz]) => { const b = ad3 ? bras3.push({x, y:s.y, z:zz, s:i}) : cartao(imgs['escadaria/braseiro'], 1.6, x, s.y, zz); if (b) J.posFogos.push(new T.Vector3(x, s.y + 1.7, zz)); });
      /* v0.23: o chefe luta DENTRO do templo 3D (templo3d.js): braseiros do altar e das naves; sem ele, o templo pintado ao fundo */
      if (s.onda && s.onda.chefe && typeof a3dTemploBraseiros === 'function') a3dTemploBraseiros(s).forEach(b => { if (ad3) bras3.push({...b, s:i}); J.posFogos.push(new T.Vector3(b.x, b.y + 1.7, b.z)); });
      else if (s.onda && s.onda.chefe && imgs['escadaria/templo']){ const tp = cartao(imgs['escadaria/templo'], 13, 0, s.y - .3, s.z1 + 2.5); if (tp) tp.material.fog = true; }
    }
  });
  if (J.fogosMundo) J.fogosMundo.forEach(b => { bras3.push(b); J.posFogos.push(new T.Vector3(b.x, b.y + 1.7, b.z)); });
  if (ad3){ if (J.mundo) a3MundoColunas(J, cols3); else a3dColunas(J, T, cols3); a3dBraseiros(J, T, bras3, imgs['escadaria/braseiro']); }
  /* v0.18: pórticos de pedra na entrada das arenas e portões de bronze na saída (js/ascensao/portoes3d.js) */
  if (typeof a3dPortoes === 'function') a3dPortoes(J, T);
  if (!a3Colossal(J.nivel) && typeof a3dTemplo === 'function'){ const sc = seg.find(x => x.onda && x.onda.chefe); if (sc) a3dTemplo(J, T, sc); }   /* v0.23 */
  /* v0.13: montanha, abismo, templos, titã, névoa e brasas em volta do caminho */
  J.salaOculta=J.templo?[...J.templo3d,J.templo.poeira]:[];
  for(const o of J.salaOculta)J.cena.remove(o);
  if (typeof a3dEntorno === 'function') J.entorno = a3dEntorno(J, T, imgs);
  /* v0.21: o GRUPO — o 1º é o líder (você controla); os outros lutam sozinhos (js/ascensao/grupo3d.js) */
  auroraVale(J,T);
  J.clima=a3ClimaDominio(J,T);
  J.auraDom=typeof a3AuraDominio==="function"?a3AuraDominio(J,T):null;   /* v0.91: aura do elemento nas criaturas */
  if(a3Colossal(J.nivel))J.mundoSolar=J.cena.children.filter(o=>!o.isLight&&o!==J.sol.target);
  const ids = J.grupoIds || ['hades'];
  J.h = a3dCriarHeroi(J, T, ids[0], imgs, 0) || a3dCriarHeroi(J, T, 'hades', imgs, 0);
  J.aliados = ids.slice(1).map((k, i) => a3dCriarHeroi(J, T, k, imgs, i + 1)).filter(Boolean);
  a3SombrasGrupo(J,T);
  const extras=J.cena.children.length;
  a3Selo(J,T);
  a3Horizonte(J,T); a3Caminho(J,T); a3AmbienteCeu(J,T);   /* v0.74: céu e névoa do domínio */
  if(J.mundoSolar)J.mundoSolar.push(...J.cena.children.slice(extras));
  if (J.cine3){   /* v1.50: com a imagem HDR a luz pode ter contraste de verdade: sol forte, sombra fria, contraluz discreta */
    J.sol.intensity *= A3D_SOL.forca * (J.colosso ? .8 : 1); J.hemi.intensity *= A3D_SOL.ceu; J.contra.intensity *= A3D_SOL.contra;
    J.hemi.color.lerp(new T.Color(0xa9b8ea), .35);
  }
  J.chute = new T.Vector3();   /* tranco da câmera no impacto */
  /* câmera */
  J.cam = new T.PerspectiveCamera(50, 1, .1, 200); J.camAlvo = new T.Vector3();
  // A resolução acompanha o custo real do canvas. A interface permanece em CSS.
  J.tam = () => {
    const w=ov.clientWidth, hh=ov.clientHeight;
    if(!w||!hh)return;
    if(J.onBlur && (hh>w*1.05)!==J.retrato)J.onBlur();
    J.W=w; J.H=hh;
    const teto=a3Densidade(J,w,hh,window.devicePixelRatio||1);
    if(!J.dyn || Math.abs(J.dyn.prMax-teto)>.001){
      const inicio=J.dyn && J.dyn.pr<J.dyn.prMax-.01 ? Math.min(teto,J.dyn.pr) : teto;
      J.dyn=criarResolucaoDinamica(inicio,{alvoMax:J.movel?60:0,prMin:Math.min(teto,.75),prMax:teto});
    }
    const dpr=J.dyn.pr*(J.q||1);
    if(r.getPixelRatio()!==dpr)r.setPixelRatio(dpr);
    if(cv.width!==Math.floor(w*dpr)||cv.height!==Math.floor(hh*dpr))r.setSize(w,hh,false);
    J.cam.aspect=w/hh; J.retrato=hh>w*1.05; J.cam.fov=J.retrato?62:50;
    J.cam.updateProjectionMatrix(); ov.classList.toggle('retrato',J.retrato);
  };
  J.tam(); addEventListener('resize', J.tam);
  J.imgs = imgs; J.tex = tex;
  a3dControles(J);
  /* v0.95 (pedido: modos automáticos e fluidez, na linha do Solo Leveling: Arise): o botão passa por AUTO → SEMI → MANUAL.
     SEMI: anda, mira, ataca e esquiva sozinho; a habilidade e o especial ficam com o jogador. ×2 só vale com o AUTO ou o SEMI. */
  J.semi = J.auto && !!S.settings.a3Semi; J.vel2 = !!S.settings.a3Vel2;
  const modoAuto = () => { J.ov.classList.toggle('auto', J.auto); const b = $('a3Auto');   /* em AUTO/SEMI o analógico em repouso some (CSS 99z2); tocar à esquerda continua assumindo */ if (!b) return; b.textContent = J.auto ? (J.semi ? 'SEMI' : 'AUTO') : 'MANUAL'; b.classList.toggle('on', J.auto); b.classList.toggle('semi', J.semi);
    b.setAttribute('aria-pressed', String(J.auto)); b.setAttribute('aria-label', J.auto ? (J.semi ? 'Semiautomático: anda e ataca sozinho; habilidade e especial são seus. Toque para manual' : 'Automático: luta sozinho. Toque para semiautomático') : 'Manual: você controla tudo. Toque para automático');
    const v = $('a3Vel'); if (v){ v.hidden = !J.auto; v.classList.toggle('on', J.vel2); v.setAttribute('aria-pressed', String(J.vel2)); } };
  J.alternarAuto = () => { if (J.auto && !J.semi) J.semi = true; else if (J.auto){ J.auto = false; J.semi = false; } else J.auto = true;
    S.settings.a3Auto = J.auto; S.settings.a3Semi = J.semi; save(); modoAuto(); };
  J.alternarVel = () => { J.vel2 = !J.vel2; S.settings.a3Vel2 = J.vel2; save(); modoAuto(); };
  modoAuto();
  if (typeof SOM === 'object'){ SOM.prepararVozes([...ids, a3Guardiao(J.nivel).tipo]);   /* v1.54: o guardião também fala */
    SOM.efeitos.prepararChaves(SOM.efeitos.chaves('monstro:'+a3Guardiao(J.nivel).tipo)); }
  if (typeof a3dHudLider === 'function') a3dHudLider(J);
  a3dHud(J);
}
/* um herói do grupo: malha animada, aura sob os pés e o rastro da arma (i = 0 é o líder) */
function a3SombrasGrupo(J,T){
  // Uma chamada para a equipe inteira, inclusive no preset sem mapa de sombras.
  const membros=[J.h,...J.aliados], base=new T.Object3D();
  const textura=a3dTexBrilho(T,[[0,'#ffffff'],[.24,'#ffffffd0'],[.55,'#ffffff62'],[1,'#ffffff00']]);
  const material=new T.MeshBasicMaterial({map:textura,color:0x180e20,opacity:.66,
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const sombras=new T.InstancedMesh(new T.PlaneGeometry(1.85,1.32),material,membros.length);
  sombras.name='Contato dos heróis';sombras.frustumCulled=false;
  sombras.instanceMatrix.setUsage(T.DynamicDrawUsage);
  J.cena.add(sombras);
  J.atualizarSombras=()=>{
    for(let i=0;i<membros.length;i++){
      const h=membros[i],s=a3dSeg(J,h.z),escada=!J.solar&&s.t==='escada';
      const angulo=escada?Math.atan2(s.y1-s.y0,s.z1-s.z0):0;
      base.position.set(h.x,h.y+(escada?s.alto*.5:.0)+.035,h.z);
      base.rotation.x=-Math.PI/2-angulo;
      base.scale.setScalar(h.grp.visible===false?0:h.caido?.84:1);
      base.updateMatrix();
      sombras.setMatrixAt(i,base.matrix);
    }
    sombras.instanceMatrix.needsUpdate=true;
  };
  J.atualizarSombras();
}
function a3dCriarHeroi(J, T, k, imgs, i){
  const vistas = {frente:imgs['hades3d/frente'], costas:imgs['hades3d/costas'], esq:imgs['hades3d/perfil-esq'], dir:imgs['hades3d/perfil-dir']};
  const h = typeof criarHeroi3D === 'function' ? criarHeroi3D(T, k, vistas) : k === 'hades' ? criarHadesIA(T, vistas) : null;
  if (!h) return null;
  const cfg = typeof HEROIS3D === 'object' && HEROIS3D[k] || {cls:'guerreiro', arma:'espada', escala:.82};
  h.scale.setScalar(cfg.escala || .82); h.castShadow = true;
  const grp = new T.Group(); grp.add(h); J.cena.add(grp);
  // As placas finas e as dobras continuam visíveis durante a passada. O corpo novo (pele3d.js) é casca fechada: um lado basta.
  if(!Array.isArray(h.material)&&!h.userData.pele)h.material.side=T.DoubleSide;h.frustumCulled=false;
  const st = a3dStatsHeroi(k), al = i > 0 && typeof A3D_GRUPO === 'object' ? A3D_GRUPO : null;
  const pos=J.grupoIds.length===6 ? (i?a3FormacaoSeis(i-1):{x:0,z:0}) : null;
  const H = {k, cls:cfg.cls, arma:k === 'hades' ? null : cfg.arma, kit:a3dKit(k), grp, malha:h, x:pos?pos.x:i ? (i%2?-1:1)*(i>2?1.05:J.grupoIds.length>3?2.5:1.7) : 0, z:pos?2.62+pos.z:J.grupoIds.length>3 ? (i>2 ? .65 : i?2.55:1.9) : (i ? .5 : 1.2), y:0, rot:0, vx:0, vz:0,
    hp:Math.round(st.hp * (al ? al.vida : 1)), max:Math.round(st.hp * (al ? al.vida : 1)), atk:Math.round(st.atk * (al ? al.dano : 1)), crit:st.crit, poder:st.poder,
    energia:0, cdHab:0, cdEsq:0, inv:0, estado:'livre', t:0, combo:0, comboT:0, fila:false, fase0:i * 1.7};   /* fase0: cada um respira no seu tempo */
  H.tintas = a3Tintas(h);
  /* aura sob os pés: verde-água no Hades (fogo das almas); nos outros, a cor do elemento */
  const cor = k === 'hades' ? 0x6a3ed0 : new T.Color(ELEM[(C(k) || {}).el] ? ELEM[C(k).el].c : '#e6b84f').getHex();
  const aura = new T.Mesh(new T.RingGeometry(.55, .9, 40), new T.MeshBasicMaterial({color:cor, transparent:true, opacity:.35, blending:T.AdditiveBlending, depthWrite:false}));
  aura.rotation.x = -Math.PI / 2; J.cena.add(aura); H.aura = aura;
  const ar = h.userData.arma, rig = h.userData.rig;
  if (rig && ar){ rig.lamina = ar.lamina || null; rig.armaOsso = ar.osso; rig.semPunho = /arco|orbe|espelho/.test(cfg.arma); }
  H.rastro = typeof criarRastroEspada !== 'function' ? null : k === 'hades' ? criarRastroEspada(T, J.cena, rig, 'espada', ar && ar.lamina || undefined)
    : ar && !H.kit.tiro && rig && rig.por[ar.osso] ? criarRastroEspada(T, J.cena, rig, ar.osso, ar.lamina) : null;
  if (typeof g3RastrosDe === 'function') g3RastrosDe(J, H, ar, rig);   /* v1.50: rastro no lote único, no idioma do herói */
  if (k === 'protagonista' && typeof a3dRastroProt === 'function') H.rastroProt = a3dRastroProt(T);   /* v0.89 */
  return H;
}
/* materiais que piscam ao apanhar, curar ou petrificar; o protagonista tem vários (pele, olhos, cabelo, armadura) e cores
   próprias, então cada um guarda a cor de partida. Peças que já brilham (runas) ficam de fora. */
function a3Tintas(h){
  const L = [], ver = m => { if (!m || L.some(t => t.m === m)) return; if (m.emissive && m.emissive.getHex()) return;
    if (!m.emissive) m.emissive = new THREE.Color(0); L.push({m, cor:m.color ? m.color.clone() : null}); };
  if (h.userData.prot) h.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(ver); }); else ver(h.material);
  return L;
}
const a3dSeg = (J, z) => J.seg.find(s => z >= s.z0 - 1e-6 && z <= s.z1 + 1e-6) || (z < 0 ? J.seg[0] : J.seg[J.seg.length - 1]);
function a3dChao(J, z){ const s = a3dSeg(J, z); if (s.t === 'arena') return s.y; const k = Math.max(0, Math.min(1, (z - s.z0) / (s.z1 - s.z0))); return s.y0 + (s.y1 - s.y0) * k; }

/* ---------- controles (toque + teclado) ---------- */
function a3dConfirmarAbandono(b){   /* C3PO C3: 1º toque arma, 2º sai — sem modal novo */
  if (!b.dataset.armado){ b.dataset.armado = '1'; b.textContent = 'Confirmar: o progresso desta subida se perde'; return; }
  sairAscensao3D();
}
function a3dPausar(J){
  if (!J || !J.vivo || !J.h || J.acabou || $('a3Carr') || J._pausaOpcoes) return;   /* com as Opções abertas, quem retoma é fechar o painel */
  const painel = $('a3Intervalo');
  J.pausado = !J.pausado; J.onBlur(); J.ult = performance.now();
  if (J.pausado && typeof SOM === 'object' && SOM.pararVoz) SOM.pararVoz();   /* C3PO C5 */
  painel.classList.toggle('on', J.pausado);
  if (!J.pausado){ painel.replaceChildren(); $('a3Pausa').focus(); return; }
  const m = a3dMetas(J);
  painel.innerHTML = `<div class="a3-res-box" role="dialog" aria-label="Pausa">
    <small class="kicker">Templo ${J.nivel} · ${a3dTempo(J.tempo)}</small><h2>Subida pausada</h2>
    <p>${J.dom.nome} · ${J.dom.efeito}</p>
    <p>Vida do grupo · ${Math.floor(m.vida * 100)}%<br>Metas · mais de 50% de vida e menos de ${a3dTempo(J.meta||A3D_META)}</p>
    <p class="note">Segure Atacar para combinar golpes. Esquive após o impacto ou ataque durante a esquiva para contra-atacar.</p>
    <p class="note">${J.movel?'Toque no retrato de um aliado para liderar com ele.':'WASD ou setas · J ataque · K habilidade · U especial · Espaço esquiva · Q troca · T automático'}</p>
    ${a3ResumoQuadros(J)}
    <div class="a3-ajuste"><label><input type="checkbox" ${S.settings.a3Fps?'checked':''} onchange="a3Preferencia('a3Fps',this.checked)"> Exibir FPS</label>
    </div>
    <div class="a3-graficos" id="a3Graficos" role="group" aria-label="Gráficos"><small>Gráficos</small>${Object.entries(A3_GRAFICOS).map(([g,G])=>`<button type="button" class="${J.graf===g?'on':''}" data-g="${g}" onclick="a3Preferencia('a3Graf','${g}')">${G.nome}</button>`).join('')}</div>
    <div class="row"><button class="btn gold" onclick="a3dPausar(A3)">Continuar</button><button class="btn" onclick="a3dConfirmarAbandono(this)">Abandonar subida</button></div></div>`;
  painel.querySelector('button').focus();
}
function a3dControles(J){
  J.tecla = {}; J.toque = {mx:0, mz:0}; J.apertos = {};
  J.onKey = e => { const d = e.type === 'keydown', c = e.code;
    if (d && !e.repeat && (c === 'Escape' || c === 'KeyP')){ e.preventDefault(); a3dPausar(J); return; }
    if (c==='KeyJ' && !d) J.tecla.KeyJ=false;
    if (J.pausado || J.acabou) return;
    if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c)){ J.tecla[c] = d; e.preventDefault(); }
    if (!d || e.repeat) return;
    const m = {KeyJ:'atk', KeyK:'hab', KeyU:'esp', Space:'esq', ShiftLeft:'esq'}[c]; if (m){ if(c==='KeyJ') J.tecla.KeyJ=true; J.apertos[m] = true; e.preventDefault(); }
    if (c === 'KeyT') J.alternarAuto(); };
  addEventListener('keydown', J.onKey); addEventListener('keyup', J.onKey);
  a3dEntradaPC(J);
  J.ov.querySelectorAll('.a3-b').forEach(b=>{
    b.addEventListener('pointerdown',e=>{
      e.preventDefault(); if(J.pausado||J.acabou)return;
      J.apertos[b.dataset.b]=true; b.classList.add('ap');
      if(b.dataset.b==='atk'){J.dedoAtk=e.pointerId;try{b.setPointerCapture(e.pointerId);}catch(_){}}
    });
    const fim=e=>{if(J.dedoAtk===e.pointerId)J.dedoAtk=null;b.classList.remove('ap');};
    for(const k of ['pointerup','lostpointercapture','pointercancel','pointerleave']) b.addEventListener(k,fim);
  });
  const joy = $('a3Joy'), jb = joy.firstElementChild; let id = null;
  /* v0.15: zona morta RADIAL (antes era por eixo, o que "grudava" o movimento nos eixos perto do centro) e magnitude
     analógica reescalada (inclinar pouco = andar devagar). J.toque guarda o eixo da TELA: x para a direita, y para baixo. */
  const mv = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const m = Math.hypot(dx, dy); if (m > 1){ dx /= m; dy /= m; }
    const a = a3dZonaMorta(dx, dy); J.toque.mx = a.x; J.toque.mz = a.y; const curso = Math.max(0, r.width / 2 - jb.offsetWidth / 2); jb.style.transform = `translate(${dx * curso}px,${dy * curso}px)`;   /* o botão do analógico não sai do círculo (deitado o círculo encolhe) */ };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mv(e); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const volta = () => { joy.style.left = joy.style.top = joy.style.bottom = ''; joy.classList.remove('solto'); };   /* v1.32: o círculo volta ao canto */
  const fim = e => { if (e.pointerId !== id) return; id = null; J.toque.mx = J.toque.mz = 0; jb.style.transform = ''; volta(); };
  joy.addEventListener('pointerup', fim); joy.addEventListener('pointercancel', fim); joy.addEventListener('lostpointercapture', fim);
  /* v1.32: analógico flutuante. No celular, o polegar pousa em qualquer ponto da metade esquerda, abaixo de 45% da altura;
     o círculo nasce ali e volta ao canto ao soltar (Genshin, Diablo Immortal). Os botões e o próprio círculo não mudam. */
  J.ov.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || id != null || J.pc || J.pausado || J.acabou || e.target !== J.r?.domElement) return;
    const o = J.ov.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top;
    if (x > o.width * A3D_JOY_SOLTO.largura || y < o.height * A3D_JOY_SOLTO.topo) return;
    const m = joy.offsetWidth / 2;
    joy.style.left = Math.max(4, x - m) + 'px'; joy.style.top = Math.min(o.height - 2 * m - 4, y - m) + 'px'; joy.style.bottom = 'auto'; joy.classList.add('solto');
    id = e.pointerId; try { joy.setPointerCapture(id); } catch (_){} mv(e);
  });
  /* trocar de aba/app com o dedo ou uma tecla apertada não deixa o Hades andando sozinho */
  J.onBlur = () => { J.dedoAtk=null; J.filaManual=null; J.ov.querySelectorAll('.a3-b.ap').forEach(b=>b.classList.remove('ap')); J.tecla = {}; J.apertos = {}; J.toque.mx = J.toque.mz = 0; id = null; jb.style.transform = ''; volta(); };
  addEventListener('blur', J.onBlur);
  // O Safari pode ocultar a página sem enviar blur ou pointerup.
  J.onVisibilidade = () => {
    J.ult = performance.now();
    J._limUlt = null;
    if (document.hidden) J.onBlur();
  };
  document.addEventListener('visibilitychange', J.onVisibilidade);
}
/* v0.44 (PDF V3, requisito 14): HUD próprio do PC. Com teclado ou mouse, o joystick de toque some, os botões viram uma
   barra horizontal com a tecla de cada ação e o mouse luta: clique ataca, botão direito esquiva. Um toque na tela
   volta ao layout de celular na hora. Começa no modo PC quando o aparelho tem mouse e não tem tela de toque. */
const A3D_PC = {teclas:['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyU','Space','ShiftLeft','KeyT'], botao:{0:'atk', 2:'esq'}};
function a3dModoPC(J, pc){ J.pc = !!pc; J.ov.classList.toggle('pc', J.pc);
  if (J.pc && J.toque){ J.toque.mx = J.toque.mz = 0; const jb = J.ov.querySelector('.a3-joy i'); if (jb) jb.style.transform = ''; } }
function a3dEntradaPC(J){
  const fino = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  a3dModoPC(J, fino && !(navigator.maxTouchPoints > 0));
  J.onTeclaPC = e => { if (!J.pc && e.type === 'keydown' && A3D_PC.teclas.includes(e.code)) a3dModoPC(J, true); };
  addEventListener('keydown', J.onTeclaPC, true);
  J.ov.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen'){ if (J.pc) a3dModoPC(J, false); return; }
    if (e.pointerType !== 'mouse' || e.target !== J.r?.domElement) return;
    if (!J.pc) a3dModoPC(J, true);
    const m = A3D_PC.botao[e.button]; if (!m || J.pausado || J.acabou) return;
    e.preventDefault(); J.apertos[m] = true;
  }, true);
  J.ov.addEventListener('contextmenu', e => { if (e.target === J.r?.domElement) e.preventDefault(); });
}
const A3D_ZONA_MORTA = .15;
const A3D_JOY_SOLTO = {largura:.5, topo:.45};   /* v1.32: zona do analógico flutuante (fração da tela) */
function a3dZonaMorta(x, y){ const m = Math.hypot(x, y); if (m < A3D_ZONA_MORTA) return {x:0, y:0};
  const k = Math.min(1, (m - A3D_ZONA_MORTA) / (1 - A3D_ZONA_MORTA)) / m; return {x:x * k, y:y * k}; }
/* v0.15 (correção do analógico): converte "direita/cima da TELA" para o chão do mundo usando a direção real da câmera.
   Antes "direita" ia direto para +x do mundo — mas a câmera fica atrás do Hades olhando para +z, e assim +x aparece à
   ESQUERDA da tela: analógico e A/D andavam invertidos (cima/baixo estavam certos). */
function a3dTelaParaMundo(J, sx, sy){
  const f = J.vCamF || (J.vCamF = new THREE.Vector3());
  if (J.cam) J.cam.getWorldDirection(f); else f.set(0, 0, 1);
  f.y = 0; if (f.lengthSq() < 1e-6) f.set(0, 0, 1); f.normalize();
  /* direita da câmera no chão = frente × cima = (-fz, 0, fx) */
  return {x:sx * -f.z + sy * f.x, z:sx * f.x + sy * f.z};
}

/* ---------- efeitos ---------- */
/* v1.30: sprites de efeito voltam para uma reserva por textura (cortes, impactos, faíscas) em vez de criar e
   descartar um material a cada golpe; a saída (forceContextLoss) libera tudo junto */
const A3D_POOL_SPR = 64;
function a3dDoPool(J, id){ const l = J.poolSpr && J.poolSpr.get(id); if (!l || !l.length) return null; const sp = l.pop(); sp.material.opacity = 1; sp.material.rotation = 0; sp.material.color.setHex(0xffffff); return sp; }
function a3dAoPool(J, sp){ const id = sp.userData.pool, L = J.poolSpr || (J.poolSpr = new Map()); let l = L.get(id); if (!l) L.set(id, l = []); if (l.length >= A3D_POOL_SPR) return false; l.push(sp); return true; }
/* v0.14: uma textura por efeito+cor, reaproveitada (antes cada corte e impacto criava uma textura nova na placa de
   vídeo e nunca a liberava: numa subida longa eram centenas) */
function a3dSprite(J, chave, cor){ const id = chave + '|' + (cor || ''); J.texFx = J.texFx || new Map(); let t = J.texFx.get(id);
  if (!t){ const src = typeof vfxSrc === 'function' && vfxSrc(chave, cor); if (!src) return null;
    const im = new Image(); im.src = src; t = new THREE.Texture(im); im.onload = () => { t.needsUpdate = true; }; t.encoding = THREE.sRGBEncoding; J.texFx.set(id, t); }
  const sp = a3dDoPool(J, id) || new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending})); sp.userData.pool = id; return sp; }
function a3dFx(J, chave, cor, pos, tam, dur, o = {}){
  if (typeof g3Troca === 'function' && g3Troca(J, chave, cor, pos, tam, dur, o)) return;   /* v1.50: nada de clarão redondo (golpes3d.js) */
  const sp = a3dSprite(J, chave, cor); if (!sp) return;
  // Os clarões aditivos acumulavam até apagar a silhueta no combate em grupo.
  const impacto=chave==='vfx/hades-impacto'||chave==='vfx/neutro-explosao';
  const grupo=impacto && J.grupoIds?.length>3;
  if(grupo)tam*=.78;
  sp.position.copy(pos); sp.scale.set(tam, tam * (o.prop || 1), 1); sp.material.rotation = o.rot || 0; J.cena.add(sp);
  J.efeitos.push({o:sp, t:0, dur, intensidade:grupo ? .54 : 1, cresce:o.cresce || 1.25, base:tam, prop:o.prop || 1, gira:o.gira || 0});
}
/* v0.42: o círculo de perigo ganha uma borda (faixa sobreposta na mesma malha, o dobro da opacidade).
   Sobre pisos claros, como o disco dourado da Coroa do Sol, só o preenchimento ficava rosado e difícil de ler. */
const A3D_BORDA_AVISO = .9;
function a3dAnelComBorda(raio){
  const a = new THREE.RingGeometry(raio * .08, raio, 40), b = new THREE.RingGeometry(raio * A3D_BORDA_AVISO, raio, 64), g = new THREE.BufferGeometry(), n = a.attributes.position.count;
  for (const k of ['position', 'normal', 'uv']){ const A = a.attributes[k], B = b.attributes[k], v = new Float32Array(A.array.length + B.array.length); v.set(A.array); v.set(B.array, A.array.length); g.setAttribute(k, new THREE.BufferAttribute(v, A.itemSize)); }
  const ia = a.index.array, ib = b.index.array, idx = new Uint16Array(ia.length + ib.length); idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + n;
  g.setIndex(new THREE.BufferAttribute(idx, 1)); a.dispose(); b.dispose(); return g;
}
const A3D_CONTORNO = {de:1, ate:1.12, claro:0xffd2a0, escuro:0x140608};
function a3dGeoContorno(){
  const C2 = A3D_CONTORNO, g = new THREE.RingGeometry(C2.de, C2.ate, 64, 2), P = g.attributes.position, cor = new Float32Array(P.count * 3), cl = new THREE.Color(C2.claro), es = new THREE.Color(C2.escuro), c = new THREE.Color();
  for (let i = 0; i < P.count; i++){ const k = (Math.hypot(P.getX(i), P.getY(i)) - C2.de) / (C2.ate - C2.de); c.copy(k < .6 ? cl : es); cor[i * 3] = c.r; cor[i * 3 + 1] = c.g; cor[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); return g;
}
function a3dDecal(J, x, z, raio, cor, dur, o = {}){
  const g = o.cone ? new THREE.CircleGeometry(raio, 32, -o.cone / 2, o.cone) : a3dAnelComBorda(raio);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:.0, depthWrite:false, side:THREE.DoubleSide}));
  const sg = a3dSeg(J, z), esc = !J.solar && sg && sg.t === 'escada';   /* v1.30: na escada o aviso segue a rampa pelas quinas dos degraus (antes entrava nos degraus de cima) */
  m.rotation.x = -Math.PI / 2 - (esc ? Math.atan2(sg.y1 - sg.y0, sg.z1 - sg.z0) : 0); if (o.rot != null) m.rotation.z = o.rot; m.position.set(x, a3dChao(J, z) + .04 + (esc ? sg.alto : 0), z); J.cena.add(m);
  let relogio = null;
  if (o.cone && o.enche !== false && dur > .25){   /* C3PO B1: cone no padrão do círculo (relógio + borda escura atrás) */
    relogio = new THREE.Mesh(new THREE.CircleGeometry(1, 32, -o.cone / 2, o.cone),
      new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:.12, depthWrite:false, side:THREE.DoubleSide}));
    relogio.position.z = .01; relogio.scale.setScalar(.01); m.add(relogio);
    const borda = new THREE.Mesh(new THREE.CircleGeometry(1.10, 32, -o.cone / 2, o.cone),   /* juiz 1.50: aro de 4% sumia no piso; 10% casa com o contorno do circulo (12%) */
      new THREE.MeshBasicMaterial({color:0x140608, transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide}));
    borda.position.z = -.005; borda.scale.setScalar(raio); m.add(borda);
    J.efeitos.push({o:m, t:0, dur, decal:true, enche:true, relogio, contorno:borda, raio, geoPropria:true}); return m; }
  if (!o.cone && o.enche !== false && dur > .25){   /* v1.04: aviso-relógio */
    J.circUnit = J.circUnit || new THREE.CircleGeometry(1, 40);
    relogio = new THREE.Mesh(J.circUnit, new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:.12, depthWrite:false, side:THREE.DoubleSide}));
    relogio.position.z = .01; relogio.scale.setScalar(.01); m.add(relogio); }
  /* v1.29: contorno claro por dentro e escuro por fora: lê sobre o tapete vermelho e sobre o mármore claro */
  let contorno = null;
  if (!o.cone && o.enche !== false){ J.geoContorno = J.geoContorno || a3dGeoContorno();
    contorno = new THREE.Mesh(J.geoContorno, new THREE.MeshBasicMaterial({vertexColors:true, transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide}));
    contorno.scale.setScalar(raio); contorno.position.z = -.005; m.add(contorno); }
  J.efeitos.push({o:m, t:0, dur, decal:true, enche:o.enche !== false, relogio, contorno, raio});
  return m;
}
function a3dNum(J, pos, txt, cls, o = {}){
  const v = pos.clone().project(J.cam); if (v.z > 1) return;
  let px = (v.x + 1) / 2 * (J.W || J.ov.clientWidth), py = (1 - v.y) / 2 * (J.H || J.ov.clientHeight) - (o.acima || 0);
  /* v1.02: textos que nascem no mesmo ponto em pouco tempo sobem um degrau e saem para o lado (antes ficavam um sobre o outro em cima do herói) */
  const agora = performance.now(), F = J.numFila = (J.numFila || []).filter(q => agora - q.t < A3D_NUM_PILHA.ms);
  const perto = Math.min(4, F.filter(q => Math.abs(q.x - px) < A3D_NUM_PILHA.raio && Math.abs(q.y - py) < A3D_NUM_PILHA.raio * 1.6).length);
  if (perto){ px += (perto % 2 ? 1 : -1) * A3D_NUM_PILHA.lado * Math.ceil(perto / 2); py -= A3D_NUM_PILHA.degrau * perto; }
  F.push({x:px, y:py, t:agora}); if (F.length > 24) F.shift();
  const d = document.createElement('div'); d.className = 'a3-num ' + (cls || ''); d.textContent = txt;
  d.style.left = px + 'px'; d.style.top = py + 'px';   /* tamanho guardado: ler a tela aqui forçava o layout a cada número */
  { const fl = $('a3Flut'); while (fl.children.length >= A3D_NUM_MAX) fl.firstChild.remove(); }   /* v1.04: no máximo A3D_NUM_MAX textos na tela (avaliação: nuvem de números nos colossos) */
  $('a3Flut').appendChild(d); const dxn = o.dx || 0;   /* C3PO frente C: o número nasce empurrado p/ o lado do golpe e assenta subindo */
  d.animate([{transform:'translate(-50%,0) scale(.6)', opacity:0}, {transform:`translate(-50%,-26px) translateX(${dxn}px) scale(1.15)`, opacity:1, offset:.2}, {transform:`translate(-50%,-64px) translateX(${(dxn * 1.5).toFixed(0)}px)`, opacity:0}], {duration:900, easing:'ease-out'}).finished.then(() => d.remove());
}
/* v1.44 (crítica 1.42: "a tela do chefe empilha avisos"): PRIORIDADE. Enquanto um aviso maior está aceso, um menor não o cobre
   (o título do titã não some mais sob o nome de uma habilidade). Sem classe = 1. */
const A3D_AVISO_PRIO = {chefe:3, quebra:3, esp:2, perfeita:2, ponte:2};   /* a escolha da ponte não some sob o nome de uma habilidade */
function a3dAviso(html, ms = 1600, cls = ''){
  const a = $('a3Aviso'); if (!a) return;
  const pr = A3D_AVISO_PRIO[String(cls).split(' ')[0]] || 1, agora = performance.now();
  if (a.prioAte > agora && pr < a.prio) return;
  a.prio = pr; a.prioAte = agora + ms * .8; a.className = 'a3-aviso ' + cls; a.innerHTML = html; a.getAnimations().forEach(x => x.cancel());
  if (String(cls).includes('ganho')) a.animate([{opacity:0, transform:'translateY(4px)'}, {opacity:1, transform:'none', offset:.18}, {opacity:1, offset:.75}, {opacity:0}], {duration:ms, fill:'forwards'});   /* ganho pequeno junto às barras: sem zoom nem centro da tela */
  else a.animate([{opacity:0, transform:'translate(-50%,-50%) scale(1.2)'}, {opacity:1, transform:'translate(-50%,-50%) scale(1)', offset:.15}, {opacity:1, offset:.8}, {opacity:0}], {duration:ms, fill:'forwards'});
}
/* v0.22: desenho da barreira de runas — brilho forte no chão que some para cima, faixa de runas gregas e fios
   de luz. Em mistura somada o preto não aparece: de dentro da arena, a parede perto da câmera vira só uma faixa
   luminosa embaixo, e não mais uma placa cinzenta lisa cobrindo a tela. Uma textura só, para todas as arenas. */
function a3dTexBarreira(T, J){
  if (J.texBarreira) return J.texBarreira;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  const v = g.createLinearGradient(0, 256, 0, 0); v.addColorStop(0, '#ffffff'); v.addColorStop(.12, '#8a8a8a'); v.addColorStop(.45, '#262626'); v.addColorStop(1, '#000000');
  g.fillStyle = v; g.fillRect(0, 0, 1024, 256);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++){ const x = Math.random() * 1024, h = 60 + Math.random() * 170, w = 1 + Math.random() * 2.5;
    const l = g.createLinearGradient(0, 256, 0, 256 - h); l.addColorStop(0, '#ffffff99'); l.addColorStop(1, '#ffffff00'); g.fillStyle = l; g.fillRect(x, 256 - h, w, h); }
  g.font = '700 30px Cinzel, serif'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.shadowColor = '#ffffff'; g.shadowBlur = 12;
  const txt = 'ΚΛΕΟΣ · ΜΑΝΤΕΙΟΝ · ΗΡΩΕΣ · ΑΘΑΝΑΤΟΙ · ΜΟΙΡΑ · ';
  for (let x = 0; x < 1024; x += g.measureText(txt).width) g.fillText(txt, x, 214);
  g.shadowBlur = 0; g.fillStyle = '#ffffffcc'; g.fillRect(0, 186, 1024, 2); g.fillRect(0, 240, 1024, 2);
  const tx = J.texBarreira = new T.CanvasTexture(c); tx.wrapS = T.RepeatWrapping; tx.repeat.set(3, 1);
  if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
  return tx;
}
function a3dTremor(J, v){ J.tremor = Math.max(J.tremor, v); }

/* ---------- inimigos ---------- */
/* v0.25: tamanho real — o raio do corpo cresce com a altura (chefe de 6 m ≈ 1,9 m de raio); os pequenos ficam como antes (provisório) */
/* contato do inimigo: gradiente radial compartilhado (borda macia, sem círculo chapado) */
function a3dTexContato(J){
  if (J.texContato) return J.texContato;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.6, 'rgba(0,0,0,.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return (J.texContato = new THREE.CanvasTexture(c));
}
function a3dRaioCorpo(e, base){ const A = e.b.alt; return e.chefe || e.sub ? A * .31 : base + Math.max(0, (A - 2.2) * .3); }
function a3dCriarInimigo(J, tipo, x, z, o = {}){
  let b = o.chefe ? a3Guardiao(J.nivel,tipo) : o.sub ? A3D.subchefe : A3D.mobs[tipo]; if (!b){ console.warn('Ascensão: tipo desconhecido', tipo); tipo = 'esqueleto'; b = A3D.mobs[tipo]; } const n = J.nivel, img = J.imgs[b.img];
  /* v0.14: elite — maior, com aura dourada, mais vida e golpe, e só o 3º golpe/habilidades o interrompem (provisório) */
  if (o.elite) b = Object.assign({}, b, {alt:b.alt * 1.2, pesado:true, hp:b.hp * 2.6, atk:b.atk * 1.25, cd:b.cd * .85});
  const t1 = a3dTexDe(J, img), imA = J.imgs[b.img + '-ataque'], t2 = a3dTexDe(J, imA);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t1, transparent:true, alphaTest:.2, color:0xffffff}));
  sp.center.set(.5, 0); const asp = img ? img.width / img.height : .7; sp.scale.set(b.alt * asp, b.alt, 1);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(b.alt * .38, 24), new THREE.MeshBasicMaterial({map:a3dTexContato(J), transparent:true, opacity:.5, depthWrite:false}));
  sombra.rotation.x = -Math.PI / 2; sombra.scale.set(1.12, .82, 1);   /* elipse no chão: com rotation.x, o Y local é o Z do mundo */ J.cena.add(sombra); J.cena.add(sp);
  const fHp = A3D.fatorHp(n) * (J.aliados && J.aliados.length && typeof A3D_GRUPO === 'object' ? 1 + A3D_GRUPO.hpPorAliado * J.aliados.length : 1);   /* v0.21: grupo maior, inimigos mais resistentes (provisório) */
  const e = {tipo, b, sp, sombra, t1, t2, asp, x, z, y:a3dChao(J, z), hp:Math.round(b.hp * fHp), max:Math.round(b.hp * fHp), atk:Math.round(b.atk * A3D.fatorAtk(n) * A3D.dano), vivo:true, estado:'andar', t:0, cd:.8 + Math.random(),
    stun:0, post:0, postT:0, quebra:0, chefe:!!o.chefe, sub:!!o.sub, voa:tipo === 'harpia', flash:0, fase:1, entra:.5, vx:0, vz:0, golpe:null};
  if (!o.chefe && !o.sub){ const hb = document.createElement('div'); hb.className = 'a3-hpb' + (o.elite ? ' elite' : ''); hb.innerHTML = '<i></i>'; hb.dataset.n = (o.elite ? 'Elite · ' : '') + (b.nome || (typeof ENEMIES === 'object' && ENEMIES[tipo] ? ENEMIES[tipo].n : '')); $('a3Flut').appendChild(hb); e.hpEl = hb; }
  if (o.elite){ e.elite = true;
    const au = new THREE.Mesh(new THREE.RingGeometry(b.alt * .34, b.alt * .52, 48), new THREE.MeshBasicMaterial({color:0xffc860, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide}));
    au.rotation.x = -Math.PI / 2; J.cena.add(au); e.aura = au; }
  if (!b.tita && typeof a3dCorpo3D === 'function') e.m3 = a3dCorpo3D(J, e);   /* v0.18: corpo 3D (forma por IA + arte projetada); sem modelo, fica o cartão */
  J.inimigos.push(e); return e;
}
/* a arte pintada olha para a DIREITA; para olhar para a esquerda usa a mesma textura espelhada
   (no three r128 a escala negativa de um Sprite é ignorada, então o espelho precisa ser na textura) */
/* v0.14: manda para a placa de vídeo, ainda atrás da tela de carregamento, a arte de todos os monstros (parado e
   ataque) e os efeitos. Antes a 1ª aparição de cada tipo travava o quadro (até ~180 ms no teste com 8 tipos novos). */
const A3D_VFX = [['vfx/hades-corte', null], ['vfx/hades-impacto', null], ['vfx/hades-impacto', '#c8405a'], ['vfx/hades-impacto', '#ffd27a'],
  ...['#b8e05a', '#ff7a2a', '#ff7a4a', '#ff5a2a', '#ffb04a', '#c9a27a', '#c8f0ff', '#8f7bff'].map(c => ['vfx/neutro-explosao', c])];
/* v0.18.2 (PDF §13, carregamento progressivo): tingir os efeitos custa ~0,9 s na 1ª abertura da Ascensão (cada cor
   vira um PNG). Eles são preparados um por vez quando o jogo está ocioso, depois de carregar, então a Ascensão
   (e as batalhas, que usam o mesmo cache) já os encontram prontos. */
const A3D_VFX_OCIOSO = {espera:2500, intervalo:250};
function a3dVfxOcioso(){
  if (typeof vfxSrc !== 'function') return;
  const fila = A3D_VFX.slice(), ocioso = f => window.requestIdleCallback ? requestIdleCallback(f, {timeout:3000}) : setTimeout(f, 60);
  const passo = () => { if (!fila.length){ try { if (typeof a3dDesenharEmblema === 'function' && !A3D_EMBLEMA) A3D_EMBLEMA = a3dDesenharEmblema(); } catch (e){} return; }   /* v0.23.1: e o emblema do templo */
    const [k, c] = fila.shift(); try { vfxSrc(k, c); } catch (e){}
    setTimeout(() => ocioso(passo), A3D_VFX_OCIOSO.intervalo); };
  setTimeout(() => ocioso(passo), A3D_VFX_OCIOSO.espera);
}
/* v0.96 (travamento nos menus no celular): o preparo ocioso tingia 12 efeitos de 768 px logo após abrir o jogo e
   travava Personagens, Equipe e Oráculo por dezenas de segundos num celular. A Ascensão já prepara tudo ao entrar
   (v0.81), então o preparo ocioso só roda no computador com CPU folgada e fora do celular. */
if (!(matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 4) < 6)){ if (document.readyState === 'complete') a3dVfxOcioso(); else addEventListener('load', a3dVfxOcioso, {once:true}); }
async function a3dAquecer(J){
  /* efeitos tingidos: cada cor é gerada pixel a pixel na 1ª vez (assíncrono; antes o 1º efeito de cada cor nem
     aparecia e a geração travava o jogo logo depois). Gera todas aqui, esperando no máximo 3 s. */
  if (typeof vfxSrc === 'function'){
    const ate = performance.now() + 3000;
    while (J.vivo && performance.now() < ate && A3D_VFX.some(([k, c]) => !vfxSrc(k, c) && typeof ASSETS_IMG === 'object' && ASSETS_IMG[k])) await new Promise(r => setTimeout(r, 60));
    if (!J.vivo) return;
    A3D_VFX.forEach(([k, c]) => { const sp = a3dSprite(J, k, c); if (sp) sp.material.dispose(); });
    await new Promise(r => setTimeout(r, 120));   /* deixa as imagens decodificarem antes de subir para a placa */
  }
  if (!J.vivo) return;
  try {
    const ks = [], texs = [];
    /* v0.18.2: monstro com forma 3D esconde o cartão, então o espelho do cartão nunca é desenhado: não sobe para a placa */
    const so3d = new Set();
    Object.values(A3D.mobs).concat([A3D.chefe, A3D.subchefe]).forEach(b => { ks.push(b.img, b.img + '-ataque');
      if (!J.sem3d && typeof m3Modelo === 'function' && m3Modelo(m3NomeDe(b.img))) so3d.add(b.img).add(b.img + '-ataque'); });
    // No celular, o cartão oculto pelo corpo 3D só sobe se o fallback for desenhado.
    ks.forEach(k => {
      if (J.movel && (J.soChefe || so3d.has(k))) return;
      const t = a3dTexDe(J, J.imgs[k]); if (t){ texs.push(t); if (!so3d.has(k)) texs.push(a3dEspelho(t)); } });   /* cartão: virado para os dois lados */
    if (J.texFx) J.texFx.forEach(t => { if (t.image && t.image.complete){ t.needsUpdate = true; texs.push(t); } });
    /* texturas do cenário: as que estão longe só subiam quando a câmera chegava perto (travada no meio da subida) */
    const chaves = ['map', 'alphaMap', 'normalMap', 'emissiveMap', 'bumpMap', 'roughnessMap'];
    J.cena.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      ms.forEach(m => { chaves.forEach(k => { if (m[k] && m[k].isTexture) texs.push(m[k]); });
        if (m.uniforms) Object.values(m.uniforms).forEach(u => { if (u && u.value && u.value.isTexture) texs.push(u.value); }); }); });
    if (J.movel) new Set(texs).forEach(t => { if (t.anisotropy > A3D_ANISO_CEL) t.anisotropy = A3D_ANISO_CEL; });   /* v1.32: teto no celular, antes da 1ª subida */
    if (J.r.initTexture) new Set(texs).forEach(t => { if (!t.image || t.image.complete !== false) J.r.initTexture(t); });
    /* shaders: os do cenário e um de cada tipo criado durante a luta (cartão de monstro, efeito somado, poeira,
       marca no chão, sombra, aura). O 1º corte/explosão compilava o seu na hora (~3 s no navegador de teste). */
    /* shaders dos objetos criados durante a luta (cartão de monstro, efeito somado, poeira, marca no chão, sombra,
       aura): um de cada, minúsculo, DENTRO da cena — luzes e neblina entram na chave do shader, então numa cena à
       parte o programa aquecido seria outro. O 1º corte/explosão compilava o seu na hora (~3 s no navegador de teste). */
    if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);
    const tFx = J.texFx && [...J.texFx.values()][0], cam = J.cam, fr = new THREE.Vector3(0, 0, -3).applyQuaternion(cam.quaternion).add(cam.position);
    const t0 = texs[0] || null, geo = new THREE.PlaneGeometry(.01, .01), grupo = new THREE.Group(), mats = [
      new THREE.SpriteMaterial({map:t0, transparent:true, alphaTest:.2, color:0xffffff}),
      new THREE.SpriteMaterial({map:tFx || t0, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}),   /* cortes e explosões (textura sRGB) */
      new THREE.SpriteMaterial({map:J.texPoeira, color:0xf0c890, transparent:true, depthWrite:false}),
      new THREE.SpriteMaterial({map:J.texPoeira, color:0xff8a3a, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}),
      new THREE.MeshBasicMaterial({color:0xff3d39, transparent:true, opacity:.5, depthWrite:false, side:THREE.DoubleSide}),
      new THREE.MeshBasicMaterial({map:a3dTexContato(J), transparent:true, opacity:.5, depthWrite:false}),
      new THREE.MeshBasicMaterial({color:0xffc860, transparent:true, opacity:.5, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide})];
    /* moldes r3: o 3º programa da luta era um MeshBasic de dois lados (chave: doubleSided). Aquece o par de dois lados */
    mats.filter(m => m.isMeshBasicMaterial && m.side !== THREE.DoubleSide).forEach(m => { const c = m.clone(); c.side = THREE.DoubleSide; mats.push(c); });
    if (!J.r.initTexture) texs.forEach(t => mats.push(new THREE.SpriteMaterial({map:t, transparent:true, alphaTest:.2})));
    const m3 = typeof a3dAquecer3D === 'function' ? a3dAquecer3D(J) : null; if (m3) mats.push(m3);   /* v0.18: shader dos monstros 3D (e a sombra deles) */
    mats.forEach(m => { const o = m.isSpriteMaterial ? new THREE.Sprite(m) : new THREE.Mesh(geo, m); o.position.copy(fr); if (o.isSprite){ J.geoSprite = o.geometry; o.scale.set(.01, .01, 1); } if (m === m3) o.castShadow = true; grupo.add(o); });
    if (J.qmAquecer){ J.qmAquecer.position.copy(fr); grupo.add(J.qmAquecer); mats.push(J.qmAquecer.material); }   /* v0.26: Quimera com esqueleto */
    if (J.lbAquecer){ J.lbAquecer.position.copy(fr); grupo.add(J.lbAquecer); mats.push(J.lbAquecer.material); }   /* v0.46: lobo */
    if (J.atAquecer){ J.atAquecer.position.copy(fr); grupo.add(J.atAquecer); mats.push(J.atAquecer.material); }   /* v0.47: autômato */
    if (J.hpAquecer){ J.hpAquecer.position.copy(fr); grupo.add(J.hpAquecer); mats.push(J.hpAquecer.material); }   /* v0.48: harpia */
    if (J.mnAquecer){ J.mnAquecer.position.copy(fr); grupo.add(J.mnAquecer); mats.push(J.mnAquecer.material); }   /* moldes r2: Minotauro com vistas */
    (J.vsAquecer || []).forEach(o => { o.position.copy(fr); grupo.add(o); mats.push(o.material); });   /* moldes r2: corpos com vistas */
    J.cena.add(grupo);
    /* e um quadro do cenário inteiro sem descarte por câmera: sobe toda malha e textura (antes, a 1ª vista de cada
       trecho da subida travava ~1-2 s no navegador de teste) */
    if (typeof a3Nuvem === 'function' && !J.nuvem) J.nuvem = a3Nuvem(J);   /* moldes r3: poeira por instâncias e rastro da arma */
    const ocultos = [J.nuvem && J.nuvem.o].concat([J.h].concat(J.aliados || []).map(H => H && H.rastro && H.rastro.malha))
      .filter(o => o && !o.visible); ocultos.forEach(o => { o.visible = true; });   /* compilavam no 1º golpe/poeira (+2 programas na luta) */
    const culled = []; J.cena.traverse(o => { if (o.frustumCulled){ o.frustumCulled = false; culled.push(o); } });
    try { if (J.desenhar){ J.adotar = 0; J.desenhar(0); } else J.r.render(J.cena, cam); } finally {   /* C3PO A2: restaurar mesmo se o render lançar */
      culled.forEach(o => { o.frustumCulled = true; });
      ocultos.forEach(o => { o.visible = false; });
      J.cena.remove(grupo);
      J.aquecidos = mats;   /* não liberar: o three apaga o shader quando o último material que o usa é liberado */
    }
  } catch (e){ /* aquecer é só otimização */ }
}
function a3dTexDe(J, img){ if (!img) return null; J.texCache = J.texCache || new Map(); let t = J.texCache.get(img); if (!t){ t = J.tex(img); J.texCache.set(img, t); } return t; }
function a3dEspelho(t){ if (!t.espelho){ const m = t.clone(); m.repeat.x = -1; m.offset.x = 1; m.needsUpdate = true; t.espelho = m; } return t.espelho; }
function a3dPose(e, atk){ e.poseAtk = !!atk; const base = atk && e.t2 ? e.t2 : e.t1; if (!base) return; const t = e.rosto < 0 ? a3dEspelho(base) : base;
  if (e.sp.material.map !== t){ e.sp.material.map = t; e.sp.material.needsUpdate = true; const im = base.image; if (im){ e.asp = im.width / im.height; } } }

/* ---------- dano ---------- */
/* v0.24: batida do último abate de uma arena comum (s reais de câmera lenta, aproximação 0–1, raio da onda em m, tremor) */
const A3D_ULTIMO = {lento:.55, zoom:.6, onda:5, tremor:.3};
/* fração do empurrão que cada tipo de inimigo sofre ao ser atingido (v0.60: antes comum 1, pesado .4, chefe/subchefe .2) */
/* v1.44 (crítica 1.42: "os números caem no rosto do titã"): no titã o número nasce baixo, ao lado de quem bateu e à frente do
   corpo (lado/frente em m; alt em m acima do chão). PROVISÓRIO. */
const A3D_NUM_TITA = {lado:2.4, alt:1.2, frente:1.6};
const A3D_NUM_SOMA = .35;   /* v1.00: janela (s) em que os acertos no chefe viram um número só (ajuste visual) */
const A3D_NUM_MAX = 8;
const A3D_PESO = {crit:.03};   /* segundos a mais no crítico do líder */
/* C3PO (juiz): peso de arma por classe — hit-stop/tranco/pré-impacto acompanham a arma, não são binários.
   parado = [leve, forte] (s); chute = [leve, forte] (m); pre = [janela s, ritmo] antes do impacto. */
const A3D_PESO_CLASSE = {
  tanque:{parado:[.07,.14], chute:[.22,.5], pre:[.09,.45]},
  guerreiro:{parado:[.045,.095], chute:[.16,.38], pre:[.06,.6]},
  assassino:{parado:[.03,.07], chute:[.1,.28], pre:[.035,.75]},
  arqueiro:{parado:[.025,.06], chute:[.08,.2], pre:[.05,.55]},
  mago:{parado:[.035,.08], chute:[.1,.24], pre:[.04,.65]},
  curandeiro:{parado:[.03,.065], chute:[.08,.2], pre:[.04,.65]},
};
const a3dPesoClasse = H => A3D_PESO_CLASSE[H && H.cls] || A3D_PESO_CLASSE.guerreiro;
/* C3PO frente C: cor do elemento do herói p/ o golpe básico (identidade). null = fica a cor do kit
   (tanque/assassino/Poseidon já têm a sua; o Hades é carmesim, não roxo de sombra). */
const a3dCorElemento = H => { if (!H || H.k === 'hades' || H.k === 'protagonista') return null;
  const c = typeof C === 'function' && C(H.k);
  return c && typeof ELEM === 'object' && ELEM[c.el] ? ELEM[c.el].c : null; };
/* rastro na cor do elemento (cor funda + fio clareado), guardado no herói p/ não alocar por quadro */
const a3dRastroElemento = H => { const cor = a3dCorElemento(H); if (!cor) return null;
  if (H._rastroEl && H._rastroEl.de === cor) return H._rastroEl;
  const c = new THREE.Color(cor), fio = c.clone().lerp(new THREE.Color(0xffffff), .55);
  return H._rastroEl = {de:cor, cor:[c.r * .55, c.g * .55, c.b * .55], fio:[fio.r, fio.g, fio.b]}; };
const A3D_NUM_PILHA = {ms:550, raio:46, degrau:22, lado:30};   /* v1.02: afastamento dos textos de combate (pixels, apresentação) */
/* v1.02 (pesquisa de gênero: Priston Tale / Titan Quest): ritmo dos monstros comuns por tipo. rec = segundos parados depois
   do golpe (janela de punição: brutos longa, ágeis curta); combo = chance de emendar um 2º golpe; tonto = segundos
   atordoado quando a investida não acerta ninguém. Valores PROVISÓRIOS. */
const A3D_RITMO = {
  esqueleto:{rec:.45, combo:.5}, hoplita:{rec:.55, combo:.4, tonto:.9}, lobo:{rec:.3, combo:.35, tonto:.7}, satiro:{rec:.35},
  automato:{rec:.8}, harpia:{rec:.35}, gorgona:{rec:.6}, sacerdote:{rec:.5}, ciclope:{rec:.9}, lepus:{rec:.75}, lebre:{rec:.3, tonto:.6},
  centauro:{rec:.8}, karkinos:{rec:.55, combo:.4}, piton:{rec:.55, combo:.4, tonto:.7}, ortro:{rec:.3, combo:.35, tonto:.7},
};
const A3_CRONOS_LENTO = .6;   /* v1.01: areia do Cronos deixa o herói a 60% da velocidade (PROVISÓRIO) */
const A3D_RECUO = {comum:.5, bloq:.3, elite:.3, pesado:.15, chefe:.03};
/* v1.42 (rodada 9): armadura — elite e pesado comum não param com golpe leve: lampejo dourado curto, faíscas e som seco (intervalo s, faíscas, volume, queda do lampejo por s) */
function a3CorElemento(H){ if (typeof g3Hex === 'function') return g3Hex(H); if (H.corEl == null){ const c = typeof C === 'function' && C(H.k), el = c && ELEM[c.el]; H.corEl = el ? parseInt(el.c.slice(1), 16) : 0xffc070; } return H.corEl; }
const A3D_ARMADURA = {intervalo:.25, faiscas:4, vol:.7, decai:12};
function a3dFerir(J, e, mult, o = {}){
  if (!e.vivo || e.entra > 0) return 0;
  /* v0.21: o.de = quem bateu (padrão: o líder); a sequência de golpes e o contra-ataque são só do líder */
  const H = o.de || J.h, lider = H === J.h, contra = H.contra > 0, crit = contra || o.crit || Math.random() < H.crit, bloq = a3dBloqueia(J, e, o);
  let v = Math.round(H.atk * mult * (.9 + Math.random() * .2) * (crit ? 1.6 : 1) * (contra ? 1.3 : 1) * (e.quebra > 0 ? 1.5 : 1) * (lider ? a3dCadeiaMult(J) : 1));
  if (e.quebra > 0 && J.dom && J.dom.ataque) v = Math.round(v * J.dom.ataque);
  if (e.invul > 0) v = Math.round(v * .15);
  if(e.b.finalDominio||a3ColossoMecanico(e))v=Math.round(v*a3FinalDano(J,e,H));
  if(e.b.tita&&typeof a3ColossoDanoMult==="function")v=Math.round(v*a3ColossoDanoMult(J,e));   /* v1.00: pedra fora da janela, núcleo exposto dentro */
  if (bloq) v = Math.round(v * .25);   /* escudo do hoplita */
  if (lider && (o.forte || crit || bloq)) a3Centelhas(J,e,bloq);
  if (!Number.isFinite(v)) v = 1; if (!Number.isFinite(e.hp)) e.hp = e.max || 1;
  e.hp -= v; if (lider) a3dCadeia(J); e.flash = bloq ? .35 : 1; e.reage = Math.min(1.3, (e.reage || 0) + (bloq ? .3 : o.forte ? 1.1 : .75));
  /* v1.00: nos colossos e chefes os acertos de toda a equipe somam num número só a cada A3D_NUM_SOMA s (antes, dezenas de números cobriam o chefe) */
  if ((e.b.tita || e.chefe) && !bloq){ e.numSoma = (e.numSoma || 0) + v; e.numCrit = e.numCrit || crit;
    if (!(J.tempo - (e.numT ?? -9) < A3D_NUM_SOMA)){ a3dNum(J, e.b.tita ? new THREE.Vector3(H.x + (H.x < e.x ? -1 : 1) * A3D_NUM_TITA.lado, e.y + A3D_NUM_TITA.alt, Math.min(e.z - 3, H.z + A3D_NUM_TITA.frente)) : new THREE.Vector3(e.x, e.y + e.b.alt * .8, e.z), fmt(e.numSoma), e.numCrit ? 'crit' : ''); e.numT = J.tempo; e.numSoma = 0; e.numCrit = false; } }
  else a3dNum(J, e.hpAlvo ? new THREE.Vector3(e.x, e.y + e.b.alt + (e.voa ? 1.3 : .15), e.z) : new THREE.Vector3(e.x, e.y + e.b.alt * .8, e.z), bloq ? fmt(v) + ' · escudo' : fmt(v), (bloq ? 'bloq' : crit ? 'crit' : '') + (lider ? '' : ' aliado'), Object.assign({dx:Math.sign(e.x - H.x || 1) * (o.forte ? 20 : 12) * (lider ? 1 : .6)}, e.hpAlvo ? {acima:A3D_NUM_ALVO.acima} : {}));   /* v1.32: no alvo com placa, o número nasce acima do nome (era em cima dele) */
  if (bloq){ a3dFx(J, 'vfx/hades-impacto', '#ffd27a', new THREE.Vector3(e.x, e.y + e.b.alt * .55, e.z), 1, .2); if (typeof som === 'function') som('escudo', {intervalo:90}); }
  const pesado = e.chefe || e.sub || e.b.pesado;
  // Um golpe comum abre uma janela de resposta. Golpes fortes ainda
  // interrompem o revide, mas não indefinidamente. Quebra de postura é separada.
  const resistente=e.firme>0 && !o.forte || e.tenaz>0; let parou=false;
  if (v>0 && !bloq && !e.b.tita && !resistente && (!pesado || o.forte) && e.estado!=='atq'){
    const dur=Math.min(o.stun || .25,pesado?.32:.55); parou=true;
    e.stun=Math.max(e.stun,dur);
    e.firme=dur+1.18;
    if(o.forte)e.tenaz=dur+(pesado?1.46:.87);
    if(e.estado==='prep')a3dCancelarGolpe(J,e);
  }
  // Resposta após o recuo, sem alterar o dano nem encurtar o aviso do golpe.
  if(v>0 && !pesado && e.hp>0 && e.estado==='andar' && !o.forte && !bloq){
    // Apenas a primeira resposta encurta a espera. Respeita o intervalo depois de atacar.
    if(!(e.descanso>0)){e.cd=Math.min(e.cd,.21);e.revidar=true;}
  }
  a3dPostura(J, e, mult, o);
  if (lider && v > 0 && !bloq && e.hp > 0 && !o.forte && !(e.quebra > 0) && (e.elite || e.b.pesado && !e.chefe && !e.sub) && !(J.tempo - (e.armT ?? -9) < A3D_ARMADURA.intervalo)){
    e.arm = 1; e.armT = J.tempo; e.flash = Math.min(e.flash, .4); a3dFaiscas(J, new THREE.Vector3(e.x, e.y + e.b.alt * .6, e.z), A3D_ARMADURA.faiscas, 0xffd78a, .5);
    if (typeof som === 'function') som('bronze', {intervalo:120, vol:A3D_ARMADURA.vol}); }   /* v1.42: golpe que não interrompe avisa */
  /* v0.60 (pedido do proprietário): recuo menor ao apanhar; quase nenhum em chefe e subchefe */
  const R = A3D_RECUO, dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) || 1, k = (o.empurra || 2) * (e.chefe || e.sub ? R.chefe : pesado ? R.pesado : e.elite ? R.elite : bloq ? R.bloq : R.comum);
  if(lider&&v>0&&!bloq&&(e.tipo==='hoplita'||e.tipo==='esqueleto')&&typeof som==='function')som('bronze',{intervalo:105,vol:o.forte?.85:.53});
  if(v>0 && e.m3?.cabecas){
    const M=e.m3;
    const lado=(-dx*Math.cos(M.giro)+dz*Math.sin(M.giro))/d;
    M.cabecas[Math.round(3+3*lado)].choque=o.forte?1:.64;
  }
  let ix = dx / d, iz = dz / d; if (o.dir){ const l = Math.hypot(o.dir[0], o.dir[2]); if (l > .2){ ix = o.dir[0] / l; iz = o.dir[2] / l; } }   /* v1.50: o corpo cede para onde a lâmina foi */
  if(typeof a3Impacto==='function')a3Impacto(J,H,e,{ix,iz,v,bloq,crit,parou,forte:!!o.forte,o});   /* v1.50: região e grau da pancada (impacto-corpo.js) */
  if(v>0 && e.m3?.gesto)a3dRegistrarImpacto(e,ix*d,iz*d,o.forte,crit,bloq);
  e.impX = ix; e.impZ = iz; e.impForte = !!o.forte;   /* v1.42: direção do golpe, para a inclinação do corpo */
  e.vx += (dx / d * .72 + ix * .28) * k * 3; e.vz += (dz / d * .72 + iz * .28) * k * 3;
  H.energia = Math.min(100, H.energia + (bloq ? 2 : o.energia != null ? o.energia : 5));
  if(o.etapa!=null && !bloq && v>0)a3Sequencia(J,H,e,o.etapa);
  /* v1.50: o golpe que importa puxa a imagem para o ponto do acerto (cinema3d.js); no máximo um a cada 0,3 s, para não borrar a luta no automático */
  if (lider && v > 0 && !bloq && J.cine3){ const F = e.hp <= 0 ? (e.chefe || e.sub ? 1 : .34) : o.forte ? .26 : 0;
    if (F && !(J.tempo - (J.cineT ?? -9) < .3)){ J.cineT = J.tempo; cineImpacto(J, F, (J.cineP || (J.cineP = new THREE.Vector3())).set(e.x, e.y + e.b.alt * .5, e.z), a3CorElemento(H)); } }
  if (lider && crit && !bloq) J.ultimoCrit = true;   /* C3PO: crítico de verdade também pesa no corpo */
  if (e.hp <= 0){
    // A tenacidade evita o atordoamento, mas não mantém uma carga após a morte.
    if(e.estado==='prep')a3dCancelarGolpe(J,e);
    e.hp = 0; e.vivo = false; e.estado = 'morto'; e.t = 0; J.abates++;
    if (e.elite){ J.elites = (J.elites || 0) + 1; if (!J.treino) a3dSaque(J, e); }   /* v1.29: o bônus da elite cai no chão */
    if (e.chefe || e.sub){ J.finalLento = 1.1; J.camZoom = Math.max(J.camZoom || 0, 1); a3dTremor(J, .6); a3dOnda(J, e.x, e.z, 0xffd27a, 8, .9); }   /* golpe final em câmera lenta */
    /* v0.24: o último da arena também marca o fim da luta — câmera lenta curta, aproximação e onda dourada no chão */
    else if (J.arenaFechada && !J.inimigos.some(x => x.vivo)){ const U = A3D_ULTIMO; J.finalLento = Math.max(J.finalLento || 0, U.lento); J.camZoom = Math.max(J.camZoom || 0, U.zoom);
      a3dOnda(J, e.x, e.z, 0xffd27a, U.onda, .7); a3dTremor(J, U.tremor); J.ultimoAbate = (J.ultimoAbate || 0) + 1; }
    if (typeof SOM === 'object') SOM.ataque('monstro:' + (e.sub ? 'minotauro' : e.b.som || e.tipo), 'morte');
    if (typeof g3Abate !== 'function' || !g3Abate(J, H, e, [ix, .25, iz])) a3dFx(J, 'vfx/hades-impacto', null, new THREE.Vector3(e.x, e.y + e.b.alt * .5, e.z), e.b.alt * 1.2, .5);
    /* v0.22.1: o golpe final "estala" — faíscas saltam do corpo, a pausa de impacto é um pouco maior e, se vários
       caem em sequência (menos de 0,8 s entre um e outro), aparece "Abate duplo / triplo" */
    const grande = e.chefe || e.sub;
    if (!J.g3 || grande) a3dFaiscas(J, new THREE.Vector3(e.x, e.y + e.b.alt * .55, e.z), grande ? 30 : e.elite ? 20 : 14, e.elite || grande ? 0xffe09a : 0xffc070, grande ? 1.5 : 1);
    if (e.elite) a3dOnda(J, e.x, e.z, 0xffd27a, 3.2, .45);
    if (lider && !grande){ J.parado = Math.max(J.parado, .09); a3dTremor(J, .16); }
    const M = J.multi || (J.multi = {n:0, t:-9}); M.n = J.tempo - M.t < .8 ? M.n + 1 : 1; M.t = J.tempo;
    if (M.n >= 2) a3dNum(J, new THREE.Vector3(e.x, e.y + e.b.alt + .7, e.z), M.n === 2 ? 'Abate duplo' : M.n === 3 ? 'Abate triplo' : M.n + ' abates', 'multi');
    a3dAlma(J, new THREE.Vector3(e.x, e.y + e.b.alt * .6, e.z)); }
  if (e.sp) a3dVisualInimigo(J, e, 0);   /* a reação já aparece no quadro congelado do impacto */
  return v;
}
const A3D_DESVIO_TXT = .8;   /* v1.29: no máximo um "Esquiva" a cada 0,8 s */
const A3D_IFRAME = {cor:0xf2c46a, anel:1.6, dur:.26};   /* v1.30: anel e aura em ouro enquanto a esquiva protege (H.inv) */
const A3D_RASTRO_FORTE = .3, A3D_FAISCA_GOLPE = 6;   /* v1.30: peso do 3º golpe (rastro mais longo, faíscas no acerto) */
function a3dSofrer(J, mult, fonte, o = {}, H = J.h){
  if (!H || J.acabou || H.caido) return;
  if (H.inv > 0){   /* v1.29: golpe evitado na esquiva ganha um retorno pequeno junto do herói (pesquisa Priston: "Defense") */
    if (H === J.h && H.estado === 'esq' && !(J.tempo - (J.desvioT ?? -9) < A3D_DESVIO_TXT)){ J.desvioT = J.tempo; a3dNum(J, new THREE.Vector3(H.x, H.y + 2.2, H.z), 'Esquiva', 'bloq'); }
    return; }
  const lider = H === J.h;
  /* v0.21: tanque com o Tremor ativo leva metade (provisório) */
  const v = Math.max(1, Math.round((Number.isFinite(fonte.atk) ? fonte.atk : 1) * (Number.isFinite(mult) ? mult : 1) * (J.dom && J.dom.defesa || 1) * (.9 + Math.random() * .2) * (H.escudoT > 0 ? .5 : 1)));
  if (Number.isFinite(fonte.x)){ const dx = fonte.x - H.x, dz = fonte.z - H.z, d = Math.hypot(dx, dz) || 1, sn = Math.sin(H.rot), cs = Math.cos(H.rot);
    H.danoFrente = (dx * sn + dz * cs) / d < -.35 ? -1 : 1; H.danoLado = (dx * cs - dz * sn) / d; }   /* v1.30: de que lado do corpo veio o golpe (la > 0 = esquerda) */
  H.hp -= v; H.energia = Math.min(100, H.energia + 4); H.flash = 1; H.dano = o.forte ? 1 : .7; if (lider) a3dCadeiaFim(J);
  if (typeof a3TelDano === 'function') a3TelDano(J, fonte, v);   /* v0.82: telemetria de derrota (W03) */
  if (H.hp > 0 && typeof a3EfeitoDominio === 'function') a3EfeitoDominio(J, H, fonte, v);   /* v0.78: elemento do domínio no golpe das criaturas */
  a3dNum(J, new THREE.Vector3(H.x, H.y + 2, H.z), fmt(v), lider ? 'heroi' : 'heroi aliado'); if(lider && !J.sutil){
    const gigante=fonte.b?.colossal;
    a3dTremor(J,gigante?.72:o.forte?.48:.2); if(gigante||o.forte)a3dVibrar(J,A3D_VIBRA.dano);
    const dx=H.x-fonte.x,dz=H.z-fonte.z,d=Math.hypot(dx,dz);
    if(J.chute && d>0){
      const impulso=gigante?.41:o.forte?.24:.115;
      J.chute.set(dx/d*impulso,-impulso*.56,dz/d*impulso);
    }
    if(gigante||o.forte)J.parado=Math.max(J.parado||0,gigante?.068:.032);
  }
  if (typeof som === 'function') som('dano', {intervalo:80});
  if (o.forte){ const dx = H.x - fonte.x, dz = H.z - fonte.z, d = Math.hypot(dx, dz) || 1; H.vx += dx / d * 9; H.vz += dz / d * 9; }
  if (o.petrifica){ H.petra = Math.max(H.petra || 0, o.petrifica); a3dNum(J, new THREE.Vector3(H.x, H.y + 2.6, H.z), 'Petrificado', 'petra'); if (typeof som === 'function') som('terra', {intervalo:200}); }
  if (H.hp <= 0){ H.hp = 0; if (typeof a3dCair === 'function' && J.aliados && J.aliados.length) a3dCair(J, H); else a3dFim(J, false); }
}

/* v1.42 (rodada 9): GOLPE CARREGADO do protagonista. Segurar ATACAR depois do 3º golpe carrega (nível 1 em .35 s, 2 em .8 s);
   soltar dispara o golpe da classe com a animação do 3º golpe. A esquiva cancela. Números PROVISÓRIOS. */
const A3D_SEGURA = {n1:.35, n2:.8, mult:[0, 1, 1.5]};
/* v1.58: o combo tem o tamanho da lista de golpes do kit (Hades: 5; os outros: 3) */
function a3dUltimo(H){ return (H.kit || A3D_KIT_HADES).golpes.length - 1; }
function a3dSeguraPode(J, H){ return H === J.h && H.combo === a3dUltimo(H) && !H.cargaSoltou && !!(J.tecla.KeyJ || J.dedoAtk != null); }
function a3dSeguraCor(H){ if (H.rastroProt && H.rastroProt.hex != null) return H.rastroProt.hex;
  return typeof ELEM === 'object' && S.protagonista && ELEM[S.protagonista.el] ? new THREE.Color(ELEM[S.protagonista.el].c).getHex() : 0xffd27a; }
/* pose: o 3º golpe "segura" no alto, logo antes do impacto, tremendo de leve no nível 2 */
function a3dSeguraPose(H){ const G = (H.kit || A3D_KIT_HADES).golpes[a3dUltimo(H)]; return G.imp * (.8 + .12 * Math.min(1, H.t / A3D_SEGURA.n2)) + Math.sin(H.t * 38) * .004 * (H.cargaN || 0); }
function a3dSeguraBotao(J, n){ const b = J.ov.querySelector('.a3-b.atk'); if (!b) return;
  b.style.filter = n ? (n > 1 ? 'brightness(1.4)' : 'brightness(1.2)') : ''; b.style.boxShadow = n ? `0 0 ${n > 1 ? 22 : 12}px ${n > 1 ? 6 : 2}px #${new THREE.Color(a3dSeguraCor(J.h)).getHexString()}` : ''; }
function a3dSeguraPasso(J, H, ent, dt){
  const fr = Math.exp(-dt * 10); H.vx *= fr; H.vz *= fr;
  if (Math.hypot(ent.mx, ent.mz) > .2) H.rot = Math.atan2(ent.mx, ent.mz);   /* mira com o analógico enquanto carrega */
  const n = H.t >= A3D_SEGURA.n2 ? 2 : H.t >= A3D_SEGURA.n1 ? 1 : 0;
  if (n > (H.cargaN || 0)){ H.cargaN = n; a3dOnda(J, H.x, H.z, a3dSeguraCor(H), n > 1 ? 2.4 : 1.6, .35); a3dSeguraBotao(J, n);
    if (typeof som === 'function') som('magia', {intervalo:120, vol:n > 1 ? .8 : .5}); if (n > 1) a3dVibrar(J, A3D_VIBRA.leve); }
  if (ent.esq){ H.estado = 'livre'; H.cargaN = 0; a3dSeguraBotao(J, 0); J.filaManual = {k:'esq', ate:J.tempo + .19}; return; }
  if (J.tecla.KeyJ || J.dedoAtk != null) return;
  const nv = H.cargaN || 0; H.cargaN = 0; a3dSeguraBotao(J, 0);
  if (!nv){ H.estado = 'livre'; H.comboT = 0; return; }
  H.cargaSolta = nv; H.cargaSoltou = true; H.combo = a3dUltimo(H); const tp = a3dSeguraPose(H); a3dIniciarGolpe(J, H); H.t = tp;   /* solta de onde segurou: o impacto vem logo */
}
/* o impacto do golpe carregado, por classe (no lugar do 3º golpe comum) */
function a3dCarregado(J, H, n){
  const k = A3D_SEGURA.mult[n], cor = a3dSeguraCor(H), cs = '#' + new THREE.Color(cor).getHexString(), fx = Math.sin(H.rot), fz = Math.cos(H.rot);
  const linha = (e, alc, larg) => { const dx = e.x - H.x, dz = e.z - H.z, ao = dx * fx + dz * fz, r = a3dRaioCorpo(e, .3); return ao > -.5 && ao < alc + r && Math.abs(dx * fz - dz * fx) < larg + r; };
  const cone = (e, alc, ang) => { const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) || 1; return d - a3dRaioCorpo(e, .3) < alc && Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))) < ang; };
  const bate = (e, mult, o = {}) => { a3dFerir(J, e, mult * k, Object.assign({forte:true, stun:.6, empurra:2.4, de:H}, o));
    a3dFx(J, 'vfx/hades-impacto', cs, new THREE.Vector3(e.x, e.y + e.b.alt * .55, e.z), 2.2 + .4 * n, .3); return 1; };
  const vivos = J.inimigos.filter(e => e.vivo && e.entra <= 0); let acertou = 0;
  if (H.cls === 'tanque'){   /* golpe de escudo: abre a guarda (muita postura) */
    for (const e of vivos) if (cone(e, 3.2, 1.2)) acertou += bate(e, 1.9, {postura:22 * k, empurra:4});
    a3dOnda(J, H.x + fx * 1.6, H.z + fz * 1.6, cor, 3.4, .4); a3dTremor(J, .5); a3dPoeira(J, H.x + fx * 1.6, H.z + fz * 1.6, 12, 1); }
  else if (H.cls === 'assassino'){   /* quatro cortes e termina atrás do alvo */
    const a = a3dMaisPerto(J, 5.5, H);
    if (a){ for (let i = 0; i < 4; i++) acertou += bate(a, .75, {crit:i === 3, stun:.3, empurra:.4});
      const d = Math.hypot(a.x - H.x, a.z - H.z) || 1, ux = (a.x - H.x) / d, uz = (a.z - H.z) / d, r = a3dRaioCorpo(a, .3) + 1.1;
      a3dFantasma(J, H); H.x = a.x + ux * r; H.z = a.z + uz * r; H.rot = Math.atan2(-ux, -uz);
      for (const e of vivos) if (e !== a && Math.hypot(e.x - a.x, e.z - a.z) < 2.2) acertou += bate(e, .9, {stun:.3}); } }
  else if (H.cls === 'arqueiro'){   /* flecha perfurante: atravessa a linha e prende os pequenos */
    for (const e of vivos) if (linha(e, 12, .7)){ acertou += bate(e, 2.3, {empurra:.6}); if (!(e.chefe || e.sub || e.b.pesado)) e.stun = Math.max(e.stun || 0, .8); }
    a3dFx(J, 'vfx/hades-corte', cs, new THREE.Vector3(H.x + fx * 6, H.y + 1.2, H.z + fz * 6), 6, .25, {prop:.12, rot:Math.atan2(fx, fz)}); }
  else if (H.cls === 'mago'){   /* lança que explode em cruz no alvo */
    const a = a3dMaisPerto(J, 10, H), px = a ? a.x : H.x + fx * 6, pz = a ? a.z : H.z + fz * 6;
    for (const e of vivos){ const dx = e.x - px, dz = e.z - pz;
      if (e === a) acertou += bate(e, 2.2); else if (Math.min(Math.abs(dx), Math.abs(dz)) < .9 + a3dRaioCorpo(e, .3) && Math.hypot(dx, dz) < 4.2) acertou += bate(e, 1.3, {empurra:1.6}); }
    a3dFx(J, 'vfx/neutro-explosao', cs, new THREE.Vector3(px, H.y + 1, pz), 4.5, .45); a3dDecal(J, px, pz, 3.6, cor, .5, {enche:false}); a3dTremor(J, .35); }
  else if (H.cls === 'curandeiro'){   /* onda: fere à frente e cura o grupo por perto */
    for (const e of vivos) if (cone(e, 4.2, 1)) acertou += bate(e, 1.6, {empurra:3});
    for (const A of [H, ...(J.aliados || [])]) if (!A.caido && Math.hypot(A.x - H.x, A.z - H.z) < 7 && typeof a3dCurar === 'function') a3dCurar(J, A, .05 * k);
    a3dOnda(J, H.x, H.z, cor, 4.4, .5); }
  else {   /* guerreiro (e padrão): estocada que atravessa a linha e para no primeiro grande */
    let alc = 5; const grande = vivos.filter(e => (e.chefe || e.sub || e.b.pesado) && linha(e, 5, .8)).sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z))[0];
    if (grande) alc = Math.max(.5, Math.hypot(grande.x - H.x, grande.z - H.z) - a3dRaioCorpo(grande, .3));
    for (const e of vivos) if (linha(e, alc, .8)) acertou += bate(e, e === grande ? 2.6 : 1.8, {empurra:1});
    H.vx += fx * alc * 3.2; H.vz += fz * alc * 3.2;
    a3dFx(J, 'vfx/hades-corte', cs, new THREE.Vector3(H.x + fx * alc * .5, H.y + 1.2, H.z + fz * alc * .5), 4.4, .25, {prop:.18, rot:Math.atan2(fx, fz)}); }
  if (acertou){ J.parado = Math.max(J.parado, .08 + .03 * n); a3dTremor(J, .3 + .15 * n); a3dVibrar(J, A3D_VIBRA.forte); }
  if (typeof SOM === 'object') SOM.ataque('heroi:' + H.k, acertou ? 'forte' : 'golpe', {vol:1});
  a3dNum(J, new THREE.Vector3(H.x, H.y + 2.4, H.z), n > 1 ? 'Carga máxima' : 'Carga', 'multi');
  return acertou;
}
/* ---------- ações do Hades (corpo inteiro: investida, giro, salto; o esqueleto vem na próxima etapa) ---------- */
// Somente apresentação. O cone de dano continua independente da malha.
// Usa o mesmo segmento da fita da espada, já na pose do quadro do acerto.
function a3dMostrarContatos(J,H,contatos){
  const dados=H.malha?.userData, arma=dados?.arma;
  const osso=dados?.rig?.por?.[H.k==='hades'?'espada':arma?.osso];
  const L=arma?.lamina || (H.k==='hades' && typeof HA_LAMINA!=='undefined' ? HA_LAMINA : null);
  let base, fio, comprimento2;
  if(osso?.updateWorldMatrix && L && L.length>=3){
    osso.updateWorldMatrix(true,false);
    base=new THREE.Vector3().fromArray(L).multiplyScalar(.16).applyMatrix4(osso.matrixWorld);
    fio=new THREE.Vector3().fromArray(L).multiplyScalar(1.03).applyMatrix4(osso.matrixWorld).sub(base);
    comprimento2=fio.lengthSq();
  }
  for(const {e,forte,lider,cor} of contatos){
    const A=e.b.alt, y=e.sp?.position?.y ?? (e.y+(e.altSalto||0)+(e.voa?1.2:0));
    let x=H.x,z=H.z,h=H.y+1.25;
    if(comprimento2>1e-8){
      const k=Math.max(0,Math.min(1,((e.x-base.x)*fio.x+(y+A*.55-base.y)*fio.y+(e.z-base.z)*fio.z)/comprimento2));
      x=base.x+k*fio.x;z=base.z+k*fio.z;h=base.y+k*fio.y;
    }
    // Superfície próxima do corpo, inclusive quando a lâmina atravessa o alvo.
    let dx=x-e.x,dz=z-e.z;
    if(dx*(H.x-e.x)+dz*(H.z-e.z)<=0){dx=H.x-e.x;dz=H.z-e.z;}
    const escala=a3dRaioCorpo(e,.3)/(Math.hypot(dx,dz)||1);
    const ponto=new THREE.Vector3(e.x+dx*escala,y+Math.max(.12*A,Math.min(.9*A,h-y)),e.z+dz*escala);
    if(typeof g3Contato==='function'&&!J.sutil){const V=a3dForca(H,e);if(g3Contato(J,H,e,ponto,V,{forte,lider}))continue;}   /* v1.50: marca, estilhaços e resto no chão, na direção da força */
    a3dFx(J,'vfx/hades-impacto',cor,ponto,(lider?1:.6)*(forte?2.2:1.5),lider ? .26 : .16);
    if(forte && lider) a3dFaiscas(J,ponto,A3D_FAISCA_GOLPE,H.rastroProt?.hex||0xffd08a,.7);
    if(forte && !lider && !J.sutil) a3dFaiscas(J,ponto,3,cor||0xffd08a,.34);
    else if(!forte && lider && !J.sutil) a3dFaiscas(J,ponto,3,cor||0xffd08a,.45);   /* C3PO: acerto leve do líder ganha faísca */
  }
}
/* v1.50: para onde vai a força: o caminho da lâmina no instante do acerto, somado ao empurrão para longe do herói */
function a3dForca(H, e){
  const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) || 1, r = H.rastro && H.rastro.g3, v = r && (r.liga || r.am.length > 1) ? r.dir : [0, 0, 0];
  const x = v[0] * .75 + dx / d * .7, y = v[1] * .75, z = v[2] * .75 + dz / d * .7, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
}
function a3dGolpe(J, H = J.h, contatos = null){
  if (H.cargaSolta){ const n = H.cargaSolta; H.cargaSolta = 0; return a3dCarregado(J, H, n); }   /* v1.42: golpe carregado */
  const K = H.kit || A3D_KIT_HADES, G = K.golpes[H.combo], lider = H === J.h;
  if (H.k === 'protagonista' && H.combo === 2 && typeof a3dFinalProt === 'function') a3dFinalProt(J, H);   /* v0.90: finalização da classe */
  const G3 = typeof g3 === 'function' && g3(J); if (G3 && typeof g3Assina === 'function') g3Assina(J, H, H.combo === a3dUltimo(H) ? 2 : H.k === 'hades' ? 0 : H.combo);
  if (K.tiro && typeof a3dTiro === 'function'){ a3dTiro(J, H, G); return; }   /* v0.21: arqueira, mago e curandeira atiram */
  const forte = !!G.forte, alc = G.alc, mult = G.mult;
  const fx = Math.sin(H.rot), fz = Math.cos(H.rot);
  const centro = new THREE.Vector3(H.x + fx * 1.2, H.y + 1.25, H.z + fz * 1.2);
  /* com o rastro 3D na lâmina, o corte pintado fica mais discreto (só o brilho do arco) */
  const RPc = H.rastroProt && H.rastroProt.hex;   /* v0.89: corte e impacto pintados na cor do elemento do protagonista */
  if(!G3 && (lider || forte || !H.rastro))a3dFx(J, 'vfx/hades-corte', RPc || K.corCorte || a3dCorElemento(H), centro, (lider ? 1 : .68) * (forte ? 4.2 : 3.2) * (H.rastro ? .7 : 1) * (K.tamCorte || 1), H.rastro ? .16 : .28, {prop:.32, rot:(H.combo === 1 ? .5 : -.4) + (Math.random() - .5) * .3});   /* C3PO B6: sprite subordinado à fita */
  if (!G3 && forte && H.k === 'poseidon') a3Ressaca(J,H,3.85,.53,false);
  if (forte && H.k === 'hades'){ const px = H.x + fx * 1.4, pz = H.z + fz * 1.4;
    if (!G3) a3dDecal(J, px, pz, 2.8, 0xc51f36, .45, {enche:false}); if (lider) a3dTremor(J, .45);
    if (!G3) a3dPoeira(J, px, pz, 11, 1); }
  let acertou = 0, critou = false; J.ultimoCrit = false;
  for (const e of J.inimigos){ if (!e.vivo) continue; const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz) - a3dRaioCorpo(e, .3);
    if (d > alc) continue; const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1)))); if (ang > G.ang) continue;
    const crit = !!(G.crit && Math.random() < G.crit); critou = critou || crit;
    a3dFerir(J, e, mult, {etapa:H.combo, empurra:forte ? 3.4 : 1.6, stun:forte ? .55 : .25, forte, de:H, crit, dir:G3 ? a3dForca(H, e) : null}); acertou++;
    const contato={e,forte,lider,cor:RPc||K.corImpacto||a3dCorElemento(H)};
    if(contatos) contatos.push(contato);
    else a3dMostrarContatos(J,H,[contato]);
  }
  const rebatidos = J.projeteis.length ? a3dDesfazerProjeteis(J, alc + .4, {fx, fz, ang:forte ? 2.4 : 1.35}, H) : 0;
  if (acertou && H.contra > 0){ H.contra = 0; a3dOnda(J, H.x + fx * 1.4, H.z + fz * 1.4, 0xd9a441, 3, .35); }
  if (typeof SOM === 'object') SOM.ataque('heroi:' + H.k, acertou ? (forte ? 'forte' : 'acerto') : 'golpe', {intervalo:50, vol:lider ? 1 : .6});
  if (forte && K.tremeForte && acertou){ a3dTremor(J, lider ? .4 : .2); a3dPoeira(J, H.x + fx * 1.5, H.z + fz * 1.5, 8, .9); }
  if (rebatidos && !acertou && lider) J.parado = Math.max(J.parado, .04);
  /* peso do golpe: congela um instante (hit-stop) e dá um tranco na câmera para o lado do corte (só os do líder) */
  // Aliados usam reação e faíscas no alvo. Só o líder pausa a equipe.
  critou = critou || !!J.ultimoCrit; J.ultimoCrit = false;
  if (acertou && lider){ const pc = a3dPesoClasse(H);
    let parado = pc.parado[forte ? 1 : 0] + (forte ? 0 : Math.min(.02, (acertou - 1) * .008)) + (critou ? .025 : 0);
    if (J.sutil) parado = Math.min(.045, parado * .4);   /* C3PO: efeitos reduzidos também encurtam o congelamento */
    J.parado = Math.max(J.parado, parado); a3dVibrar(J, forte ? A3D_VIBRA.forte : A3D_VIBRA.leve + (critou ? A3D_VIBRA.crit : 0));
    if (J.chute && !J.sutil){ const ch = pc.chute[forte ? 1 : 0]; J.chute.set(fx * ch, forte ? -.22 : -.05, fz * ch); } }
  return acertou;
}
/* poeira que se espalha do ponto do impacto (sprites de fumaça macia, sem textura externa) */
function a3dPoeira(J, x, z, n, forca, o = {}){
  if (!J.texPoeira){ const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.45, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    J.texPoeira = new THREE.CanvasTexture(c); }
  const y = a3dChao(J, z);
  for (let i = 0; i < n; i++){
    const a = i / n * Math.PI * 2 + Math.random() * .5, v = (2.2 + Math.random() * 1.6) * forca, ta = o.tam || 1;
    a3Sopro(J,x,y,z,a,v,ta,o);
  }
}
/* v0.22.1: faíscas do golpe final — brasas pequenas e muito claras que saltam do corpo, caem com gravidade e se
   apagam encolhendo. Textura macia feita por código, uma só para todas. */
/* v1.34: faíscas por instâncias, no molde da poeira (a3Nuvem): todas numa única chamada de desenho, memória fixa e
   nenhum material novo por golpe. Gravidade e freio (.4/s) iguais aos das faíscas em sprite. */
const A3D_FAISCA_SPRITE = false;   /* true volta às faíscas em sprite (1.33) */
const A3D_BRASAS = {limite:192, grav:11};
function a3Brasas(J){
  const T = THREE, L = A3D_BRASAS.limite, quad = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry();
  g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
  const at = n => { const a = new T.InstancedBufferAttribute(new Float32Array(L * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const B = {limite:L, i:0, t:0, fim:0, cor:new T.Color(), origem:at('origem'), vel:at('velocidade'), rgba:at('tinta')};
  const m = new T.ShaderMaterial({uniforms:{tempo:{value:0}, textura:{value:J.texFaisca}, grav:{value:A3D_BRASAS.grav}}, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 origem, velocidade, tinta; uniform float tempo, grav; varying vec4 cor; varying vec2 st;
    void main(){
      float idade = tempo - origem.w;
      if (velocidade.w <= 0.0 || idade >= velocidade.w){ gl_Position = vec4(2., 2., 2., 1.); return; }
      float t = idade / velocidade.w;
      vec3 p = origem.xyz + velocidade.xyz * (1. - pow(.4, idade)) / .9163; p.y -= .5 * grav * idade * idade;
      vec4 local = modelViewMatrix * vec4(p, 1.);
      local.xy += position.xy * tinta.a * (1. - .7 * t);
      cor = vec4(tinta.rgb, t < .3 ? 1. : 1. - (t - .3) / .7); st = uv; gl_Position = projectionMatrix * local;
    }`,
    fragmentShader:`uniform sampler2D textura; varying vec2 st; varying vec4 cor;
    void main(){ gl_FragColor = vec4(cor.rgb, cor.a * texture2D(textura, st).a);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }`});
  const o = B.o = new T.Mesh(g, m); g.instanceCount = 0; o.frustumCulled = false; o.visible = false; o.renderOrder = 3; J.cena.add(o);
  return B;
}
function a3BrasaSolta(J, pos, cor, v, vy, tam, dur){
  const B = J.brasas || (J.brasas = a3Brasas(J)), i = B.i; B.i = (i + 1) % B.limite;
  B.origem.setXYZW(i, pos.x, pos.y, pos.z, B.t); B.vel.setXYZW(i, v.x, vy, v.z, dur);
  B.cor.set(cor); B.rgba.setXYZW(i, B.cor.r, B.cor.g, B.cor.b, tam);
  B.fim = Math.max(B.fim, B.t + dur); B.o.geometry.instanceCount = Math.max(B.o.geometry.instanceCount, i + 1); B.sujo = true;
}
function a3BrasasPasso(J, dt){
  const B = J.brasas; if (!B) return;
  B.t += dt; B.o.visible = B.t < B.fim;
  if (!B.o.visible){ B.o.geometry.instanceCount = 0; B.i = 0; return; }
  if (B.sujo){ B.origem.needsUpdate = B.vel.needsUpdate = B.rgba.needsUpdate = true; B.sujo = false; }
  B.o.material.uniforms.tempo.value = B.t;
}
function a3dFaiscas(J, pos, n, cor = 0xffc070, forca = 1){
  { const G = typeof g3 === 'function' && g3(J); if (G){ const id = g3Cor(G, cor); for (let i = 0; i < n; i++){ const a = Math.random() * 6.283, v = (2.5 + Math.random() * 4.5) * forca; g3P(G, i % 4 ? 'faisca' : 'brasa', id, pos.x, pos.y, pos.z, {v:[Math.cos(a) * v, (3 + Math.random() * 4) * forca, Math.sin(a) * v], tam:i % 4 ? .09 + Math.random() * .05 : .16, dur:.4 + Math.random() * .4, grav:11, freio:.9, alonga:i % 4 ? 3.2 : 1}); } return; } }
  if (!J.texFaisca){ const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.38, 'rgba(255,255,255,.92)'); gr.addColorStop(.7, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 32, 32); J.texFaisca = new THREE.CanvasTexture(c); }
  for (let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, v = (2.5 + Math.random() * 4.5) * forca, tam = .32 + Math.random() * .32;
    if (!A3D_FAISCA_SPRITE){ a3BrasaSolta(J, pos, cor, {x:Math.cos(a) * v, z:Math.sin(a) * v}, (3.5 + Math.random() * 4.5) * forca, tam, .45 + Math.random() * .45); continue; }   /* v1.34 */
    let sp = a3dDoPool(J, 'faisca'); if (sp) sp.material.color.set(cor); else sp = new THREE.Sprite(new THREE.SpriteMaterial({map:J.texFaisca, color:cor, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}));
    sp.userData.pool = 'faisca';
    sp.position.copy(pos); sp.scale.set(tam, tam, 1); J.cena.add(sp);
    J.efeitos.push({o:sp, t:0, dur:.45 + Math.random() * .45, cresce:.3, base:tam, prop:1, gira:0, vel:new THREE.Vector3(Math.cos(a) * v, (3.5 + Math.random() * 4.5) * forca, Math.sin(a) * v), amort:.4, grav:11});
  }
}
/* Correntes do Estige: o círculo avisa na hora; o puxão e o dano saem quando os braços abrem no giro (H.t ≈ .16) */
function a3dHabilidade(J, H = J.h){
  H.cdHab = 6; H.estado = 'hab'; H.t = 0; H.habFeito = false;
  if (H === J.h) a3dAviso('<small>Hades</small>Correntes do Estige', 900, 'hab'); if (typeof SOM === 'object') SOM.ataque('heroi:hades', 'ativa'); if (typeof a3dVoz === 'function') a3dVoz(J, H, 'hab');
  a3Elos(J,H);
  if (typeof g3 === 'function' && g3(J)){ g3Chao(J, 'fenda', 'almas', H.x, H.z, 3.1, 1.25, {prop:.9}); if (typeof g3Jato === 'function'){ g3Jato(J, 'alma', 'almas', H.x, H.y + .1, H.z, 8, {r0:1, r1:2.4, sobe:2.2, roda:3, tam:.8, dur:.9, espalha:.25, gira:0}); g3Jato(J, 'fumaca', 'almas', H.x, H.y + .1, H.z, 10, {r0:3, r1:5.5, fora:-5, sobe:.7, tam:1.3, dur:.7}); } }
  else a3dDecal(J, H.x, H.z, 7, 0x6e1226, .7, {enche:false});   /* v1.26: vinho escuro; claro, no mármore, parecia aviso de inimigo */
}
function a3dCorrentes(J, H = J.h){
  let n = 0;
  for (const e of J.inimigos){ if (!e.vivo) continue; const dx = e.x - H.x, dz = e.z - H.z, d = Math.hypot(dx, dz); if (d > 7.5) continue;
    if (!e.chefe && !e.sub && d > .001){ e.x = H.x + dx / d * 1.6; e.z = H.z + dz / d * 1.6; }
    a3dFerir(J, e, 2.2, {stun:1.2, forte:true, empurra:.2, de:H}); if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, e))) a3dFx(J, 'vfx/hades-impacto', '#c8405a', new THREE.Vector3(e.x, e.y + e.b.alt * .5, e.z), 1.8, .4); n++; }
  if (J.projeteis.length) a3dDesfazerProjeteis(J, 7.5, null, H);
  a3dTremor(J, .3); if (n) J.parado = Math.max(J.parado, .06);
}
/* Julgamento do Submundo: os inimigos ficam suspensos (J.cine) enquanto o Hades salta, ergue a espada e
   CRAVA no chão; o selo, o dano e a poeira saem exatamente na batida da animação (H.t ≈ 1,02) */
function a3dEspecial(J, H = J.h){
  const A = (H.kit || A3D_KIT_HADES).esp, lider = H === J.h, pula = especialSemAnimacao() || !lider; H.energia = 0; H.estado = 'esp'; H.t = pula ? A.pulo || .78 : 0; H.inv = A.fim + .5; H.espFeito = false; H.espCheia = !pula; H.espC = null;
  if (lider){ J.cine = pula ? .28 : A.cine || 1.1; J.camZoom = pula ? 0 : 1.2; }   /* v0.21: o especial de um aliado não para a luta */
  if (typeof som === 'function') som('especial'); if (typeof SOM === 'object'){ SOM.ataque('heroi:hades', 'especial'); if (lider){ if (typeof a3dVoz === 'function') a3dVoz(J, H, 'esp', () => SOM.falar('hades', {atraso:.1, prioridade:true})); else SOM.falar('hades', {atraso:.1, prioridade:true}); } else if (typeof a3dVoz === 'function') a3dVoz(J, H, 'esp', () => false); }
  if (!pula && typeof G3_INVOCA === 'object' && typeof g3 === 'function' && g3(J)) G3_INVOCA.hades(J, H, A.imp);
  a3dAviso('<small>Hades</small>Julgamento do Submundo', pula ? 900 : 1600, pula ? 'hab' : 'esp');
}
function a3dJulgamento(J, H = J.h){
  const G3 = typeof g3 === 'function' && g3(J); if (G3 && typeof G3_CLIMAX === 'object') G3_CLIMAX.hades(J, H, !!H.espCheia);
  const g = G3 ? null : new THREE.PlaneGeometry(16, 16), src = !G3 && vfxSrc('vfx/hades-selo-julgamento');
  if (src){ const im = new Image(); im.src = src; const t = new THREE.Texture(im); im.onload = () => t.needsUpdate = true; t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map:t, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending})); m.rotation.x = -Math.PI / 2; m.position.set(H.x, H.y + .06, H.z); J.cena.add(m);
    J.efeitos.push({o:m, t:0, dur:1.4, selo:true}); }
  for (const e of J.inimigos){ if (!e.vivo) continue; const d = Math.hypot(e.x - H.x, e.z - H.z); if (d > 11) continue;
    a3dFerir(J, e, 6.5, {stun:1, forte:true, empurra:3, energia:0, postura:35, de:H}); if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, e))) a3dFx(J, 'vfx/hades-corte', null, new THREE.Vector3(e.x, e.y + e.b.alt * .5, e.z), 3.6, .35, {prop:.32, rot:Math.random() * 3}); }
  if (J.projeteis.length) a3dDesfazerProjeteis(J, 11, null, H);
  const fx = Math.sin(H.rot), fz = Math.cos(H.rot);
  if (!G3) a3dPoeira(J, H.x + fx * .9, H.z + fz * .9, 14, 1.4);
  if (!G3 && H === J.h && J.cine3) cineImpacto(J, .7, H.grp.position, a3CorElemento(H)); a3dTremor(J, H === J.h ? .8 : .4); if (H === J.h){ J.parado = Math.max(J.parado, .14); if (J.chute) J.chute.set(0, -.35, 0); }
  if (typeof som === 'function') som('pesado');
}

/* ---------- atualização ---------- */
function a3dQuadro(J, agora){
  if (!J.vivo) return; J.raf = requestAnimationFrame(t => a3dQuadro(J, t));
  if (J.pausado || document.hidden){ J.ult=agora; J._limUlt=null; return; }
  if (typeof pularQuadro==='function' && pularQuadro(J,agora,J.movel?60:Infinity)) return;
  const bruto = (agora - J.ult) / 1000, real = Math.min(.05, Math.max(0, bruto)); J.ult = agora;
  if (J.dyn && J.dyn.amostra(bruto)) J.tam();
  a3Monitor(J,bruto); a3Orcamento(J,bruto);
  // No automático ×2, ambas as simulações continuam completas. Só as escritas
  // no HUD, a visibilidade da vegetação e as sombras usam a pose final.
  const quadro=J.quadroVisual || (J.quadroVisual={dt:0});
  quadro.dt=0;
  try {   /* C3PO A1: exceção de módulo satélite não congela a tela sem saída */
    a3dPasso(J, real, quadro);
    if (J.vel2 && J.auto && !J.acabou && !J.travessia && !J.intro) a3dPasso(J, real, quadro);   /* v0.95: ×2 no automático (dois passos de lógica por quadro, o mesmo passo de física) */
    if (quadro.dt>0 || real===0) a3dApresentarQuadro(J,quadro.dt);
    if (typeof a3dLonge === "function") a3dLonge(J);   /* v0.18.2: o que está longe (já na névoa) não é desenhado */
    if (J.desenhar) J.desenhar(bruto > .1 ? .016 : bruto); else J.r.render(J.cena, J.cam);
    J.errosSeguidos = 0;
  } catch (e){
    J.errosSeguidos = (J.errosSeguidos || 0) + 1;
    if (J.errosSeguidos === 1) console.warn('Ascensão: erro num quadro (seguindo)', e);
    else if (J.errosSeguidos >= 3) a3dFalhaGrafica(J, 'A subida encontrou um erro repetido e foi interrompida com segurança.');
  }
}
/* um passo da lógica (sem desenhar): separado para poder simular a subida em tempo acelerado nos testes */
/* v1.34 (sensação de golpe): vibração curta no acerto do líder, alvo que estremece durante o hit-stop
   e lâmina que "morde" (o avanço depois do impacto encolhe quando o golpe pegou alguém) */
const A3D_VIBRA = {leve:7, forte:16, crit:5, dano:24, folga:90};   /* ms; folga = intervalo mínimo entre vibrações */
function a3dVibrar(J, ms){
  if (J.sutil || !navigator.vibrate || !(window.matchMedia && matchMedia('(pointer:coarse)').matches) || (S.settings && S.settings.vibrar === false)) return;
  const t = performance.now(); if (t - (J.vibT || 0) < A3D_VIBRA.folga) return; J.vibT = t;
  try { navigator.vibrate(ms); } catch (_){}
}
const A3D_TREME_ALVO = {amp:.07, hz:28, grande:.4};   /* m de vaivém lateral; hz do vaivém; fração para chefe/subchefe */
function a3dTremeAlvos(J, real){
  if (J.parado > 0 && !J.sutil){
    J.trT = (J.trT || 0) + real; const s = (Math.sin(J.trT * A3D_TREME_ALVO.hz * Math.PI * 2) > 0 ? 1 : -1) * A3D_TREME_ALVO.amp;
    for (const e of J.inimigos){ if (!e.vivo || !(e.flash > .5)) continue; const o = e.m3 && e.m3.grp || e.sp; if (!o) continue;
      if (e.trBase == null){ e.trBase = o.position.x; e.trObj = o; } o.position.x = e.trBase + s * (e.chefe || e.sub ? A3D_TREME_ALVO.grande : 1); }
    return;
  }
  J.trT = 0;
  for (const e of J.inimigos) if (e.trBase != null){ e.trObj.position.x = e.trBase; e.trBase = e.trObj = null; }
}
const A3D_MORDE = .35;   /* fração do avanço pós-impacto que sobra quando o golpe acerta */
/* v1.34 (crítica 1.32): quando um gigante cobre o herói, o contorno dele aparece por cima em ouro translúcido.
   Desenha só os pixels do herói que ficam ATRÁS de alguma coisa (depthFunc = GreaterDepth): onde ele está visível nada muda.
   Mesma geometria e mesmo esqueleto do corpo (nenhuma malha nova na memória, 1 chamada de desenho quando aparece). */
const A3D_SILHUETA = {cor:0xe8a646, opac:.72, opacTapa:.3, vel:6, perto:1.2};   /* perto: m além do raio do gigante em que o contorno já liga. v1.39 (crítica 1.38): ouro quente e mais forte; opacTapa: com o gigante já transparente */
/* v1.50: fantasma e contorno deixam de ser um recorte chapado: o miolo quase some e a borda do corpo acende */
function a3dSoBorda(mat, miolo, brilho){
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vNB, vVB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <beginnormal_vertex>\n#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\nvNB = transformedNormal;\n#include <begin_vertex>')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvVB = -mvPosition.xyz;');
    sh.fragmentShader = 'varying vec3 vNB, vVB;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { float rb = pow(1. - abs(dot(normalize(vNB), normalize(vVB))), 1.7); diffuseColor.a *= ${miolo.toFixed(2)} + ${(1 - miolo).toFixed(2)} * rb; diffuseColor.rgb *= 1. + ${brilho.toFixed(2)} * rb; }`);
  };
  mat.customProgramCacheKey = () => 'so-borda-' + miolo + '-' + brilho; return mat;
}
function a3dSilhueta(H){
  const m = H.malha; if (!m || !m.isSkinnedMesh) return null;
  const mat = new THREE.MeshBasicMaterial({color:new THREE.Color(A3D_SILHUETA.cor).convertSRGBToLinear(), transparent:true, opacity:0, depthWrite:false, depthFunc:THREE.GreaterDepth, skinning:true, fog:false, toneMapped:false});
  if (m.geometry.attributes.normal) a3dSoBorda(mat, .30, .5);
  const s = new THREE.SkinnedMesh(m.geometry, mat); s.bind(m.skeleton, m.bindMatrix); s.renderOrder = 5; s.frustumCulled = false; s.visible = false; s.name = 'Silhueta do herói';
  m.add(s); return s;
}
function a3dSilhuetaPasso(J, dt){
  const H = J.h; if (!H) return;
  if (H.silhueta === undefined) H.silhueta = a3dSilhueta(H);
  const s = H.silhueta;
  if (J.silAtual && J.silAtual !== s){ J.silAtual.visible = false; J.silAtual.material.opacity = 0; }   /* troca de líder */
  J.silAtual = s; if (!s) return;
  const quer = !J.acabou && J.inimigos.some(e => e.vivo && e.b.alt >= A3D_PISADA_GIG.desde &&
    ((e.tapa || 0) > .5 || Math.hypot(e.x - H.x, e.z - H.z) < a3dRaioCorpo(e, .3) + A3D_SILHUETA.perto));
  const teto = J.inimigos.some(e => e.vivo && (e.tapa || 0) > .5) ? A3D_SILHUETA.opacTapa : A3D_SILHUETA.opac;   /* v1.39: gigante já transparente: o contorno só tinge e o herói mantém as cores */
  const M = s.material; M.opacity = Math.max(0, Math.min(teto, M.opacity + (quer ? 1 : -1) * dt * A3D_SILHUETA.vel * A3D_SILHUETA.opac));
  s.visible = M.opacity > .01;
}
function a3dApresentarQuadro(J,dt){
  if(J.atualizarSombras)J.atualizarSombras();
  a3dCiprestes(J);
  a3dHud(J,dt);
}
function a3dPasso(J, real, quadro = null){
  if (J.pausado) return;
  if (J.travessia && typeof a3dTravessiaPasso === 'function') a3dTravessiaPasso(J, real);   /* v0.25: tela de carregamento do chefe */
  if (typeof a3FinalPasso === 'function' && (J.fin || real > 0 && a3FinalTenta(J)) && a3FinalPasso(J, real, quadro)) return;   /* v1.50: finalização (finalizacao3d.js) */
  let dt = real; if (J.parado > 0){ J.parado -= real; dt = 0; }
  a3dTremeAlvos(J, real);
  if (typeof paCapaPasso === 'function') paCapaPasso(J, real);   /* v0.88: capa do protagonista */
  if (J.finalLento > 0){ J.finalLento -= real; dt *= .3; real *= .45; }
  /* J.cine (especial): só o Hades se move; inimigos e roteiro esperam a batida */
  const dtI = J.lento > 0 ? dt * .28 : dt;
  if (J.lento > 0){ J.lento -= real; if (J.lento <= 0) J.ov.classList.remove('lento'); }
  J.dtInim = J.acabou ? real : 0;   /* relógio dos inimigos: as marcas no chão andam com ele (param no especial, ficam lentas na esquiva perfeita) */
  if (J.cadeiaT > 0 && dt > 0){ J.cadeiaT -= dt; if (J.cadeiaT <= 0) a3dCadeiaFim(J); }
  if (dt > 0 && !J.acabou){ J.tempo += dt; a3dHeroi(J, dt); if (J.cine > 0) J.cine -= dt; else { J.dtInim = dtI; a3dInimigos(J, dtI); a3dProjeteis(J, dtI); a3dPerigos(J, dtI); a3dRoteiro(J); } }
  // A travessia suspende o combate, mas a apresentação do titã continua.
  if(J.travessia && J.solar && !dt && J.chefeAtual){
    J.solar.tempoEntrada=(J.solar.tempoEntrada||0)+real;
    a3SolVisual(J,J.chefeAtual,1);
  }
  a3dEfeitos(J, real); a3dSilhuetaPasso(J, real); if (!J.solar && typeof a3dPortoesPasso === 'function') a3dPortoesPasso(J, real); if (!J.solar && typeof a3dChamasPasso === 'function') a3dChamasPasso(J, real); a3dCamera(J, real); if (J.finVolta) a3FinalCamVolta(J, real); if (typeof a3dTemploPasso === 'function') a3dTemploPasso(J, real);
  if(quadro) quadro.dt+=real; else a3dApresentarQuadro(J,real);
  a3dDicas(J, real);
  if (J.entorno && !J.solar) J.entorno.atualizar(real);
  if (J.clima) J.clima(real);   /* v0.73: clima do domínio */
  if (J.faseLuz){ const F = J.faseLuz; F.t += real / 1.2; const k = Math.min(1, F.t);
    J.sol.color.copy(F.deSol).lerp(F.paraSol, k); J.cena.fog.color.copy(F.deFog).lerp(F.paraFog, k);
    if (k >= 1) J.faseLuz = null; }   /* fase do chefe: sol/névoa mudam em 1,2 s, sem estalo */
  if (J.auraDom) J.auraDom(real);
  if (J.acabou && J.h && (J.h.estado === 'vitoria' || J.h.estado === 'derrota')){ a3dPoseFinal(J, real); if (J.aliados) for (const A of J.aliados) a3dPoseFinal(J, real, A); }
}
/* depois do fim: o Hades segue animado (vitória ou derrota) enquanto o resultado aparece */
function a3dPoseFinal(J, dt, H = J.h){
  const lider = H === J.h, rig = H.malha.userData.rig; H.t += dt; if (lider) J.tempoFinal = (J.tempoFinal || J.tempo) + dt;
  const gp = H.grp.position;
  if (rig) poseHades(rig, {estado:H.estado, t:H.t, tempo:(J.tempoFinal || J.tempo) + (H.fase0 || 0), dt, vel:0, arma:H.arma, quem:H.k, classe:H.k === 'protagonista' ? H.cls : null, corpo:{x:gp.x, y:gp.y, z:gp.z, giro:H.grp.rotation.y}});
  if (H.rastro) H.rastro.atualizar(false, dt);
  H.grp.position.y += ((H.estado === 'derrota' ? -.12 : 0) + a3dChao(J, H.z) - H.grp.position.y) * Math.min(1, dt * 6);
  H.grp.rotation.x *= Math.pow(.02, dt);
  if (H.aura) H.aura.material.opacity = H.caido ? .05 : .14;
  if (!lider) return;
  for (const e of J.inimigos) if (e.estado === 'morto' && e.t < (e.b.tita && typeof A3_SOL_FIM === 'object' ? A3_SOL_FIM.some + .25 : e.chefe ? 2.3 : 1.2)){ e.t += dt; a3dVisualInimigo(J, e, dt); }   /* a queda do último inimigo termina (a do chefe é mais longa) */
}
function a3dEntrada(J){
  const H = J.h, ent = {mx:0, mz:0, atk:J.apertos.atk, hab:J.apertos.hab, esp:J.apertos.esp, esq:J.apertos.esq};
  /* eixos da tela (x direita, y cima): o teclado manda inteiro quando há tecla; senão vale o analógico (sem misturar eixos) */
  const kx = (J.tecla.KeyD || J.tecla.ArrowRight ? 1 : 0) - (J.tecla.KeyA || J.tecla.ArrowLeft ? 1 : 0),
        ky = (J.tecla.KeyW || J.tecla.ArrowUp ? 1 : 0) - (J.tecla.KeyS || J.tecla.ArrowDown ? 1 : 0);
  const sx = kx || ky ? kx : J.toque.mx, sy = kx || ky ? ky : -J.toque.mz;
  if (sx || sy){ const w = a3dTelaParaMundo(J, sx, sy); ent.mx = w.x; ent.mz = w.z; }
  J.apertos = {};
  // Memoriza por uma fração de segundo o comando durante a recuperação.
  const pedida=['esq','esp','hab','atk'].find(k=>ent[k]);
  if(pedida && H.estado!=='livre' && !(pedida==='atk' && H.estado==='esq'))
    J.filaManual={k:pedida,ate:J.tempo+.19};
  const fila=J.filaManual;
  if(fila){
    /* v1.50: o pré-impacto ficou mais lento que a memória do comando e engolia a esquiva; até o acerto, o comando espera. */
    if(fila.k!=='atk' && H.estado==='golpe' && !H.bateu) fila.ate=Math.max(fila.ate,J.tempo+.1);
    if(fila.ate<J.tempo || (pedida && H.estado==='livre')) J.filaManual=null;
    else if(H.estado==='livre' || (H.estado==='golpe' && (
      (fila.k==='atk' && H.t>H.kit.golpes[H.combo].dur*.4) ||
      (fila.k==='hab' && H.bateu && H.cdHab<=0) ||
      (fila.k==='esp' && H.bateu && H.energia>=100) ||
      (fila.k==='esq' && H.bateu && H.cdEsq<=0)
    ))){
      ent[fila.k]=true; J.filaManual=null;
    }
  }
  if(J.tecla.KeyJ || J.dedoAtk!=null) ent.atk=true;
  const manual = J.filaManual || ent.mx || ent.mz || ent.atk || ent.hab || ent.esp || ent.esq;
  if (J.auto && !manual) a3dAuto(J, ent);
  return ent;
}
function a3ChanceEsquiva(J){
  let poder=J.h.poder;
  for(const a of J.aliados||[])if(!a.caido)poder+=a.poder;
  return Math.max(.5,Math.min(.95,.5+.8*(poder/A3D.recomendado(J.nivel)-.8)));
}
// Um sorteio por herói e por ameaça, só quando ela alcança aquele herói.
function a3DecideEsquiva(ameaca,H,chance){
  const escolhas=ameaca.esquivas||(ameaca.esquivas=new Map());
  if(!escolhas.has(H))escolhas.set(H,Math.random()<chance);
  return escolhas.get(H);
}
function a3DesvioAuto(J,H,ent,vivos){
  if(H.cdEsq>0||H.inv>.3)return false;
  const chance=a3ChanceEsquiva(J);
  for(const p of J.projeteis){
    if(Math.hypot(p.x-H.x,p.z-H.z)<1.7&&a3DecideEsquiva(p,H,chance)){
      ent.mx=Math.cos(p.ang);ent.mz=-Math.sin(p.ang);return true;
    }
  }
  for(const p of J.perigos){
    if(p.prep-p.t>.30)continue;
    const dx=H.x-p.x,dz=H.z-p.z,d=Math.hypot(dx,dz);
    if(d<p.r+.7&&a3DecideEsquiva(p,H,chance)){
      ent.mx=d>.1?dx/d:1;ent.mz=d>.1?dz/d:0;return true;
    }
  }
  for(const e of vivos){
    const g=e.golpe;
    // A esquiva de .38 s deve cobrir a passagem inteira da mão.
    const janela=g?.varre ? .37 - A3_VARREDURA : .30;
    if(e.estado!=='prep'||!g||g.prep-e.t>janela||!a3dNaArea(e,H.x,H.z,.35)||!a3DecideEsquiva(g,H,chance))continue;
    const dx=H.x-g.x,dz=H.z-g.z;
    if(g.tipo==='linha'){
      const lado=dx*g.fz-dz*g.fx<0?-1:1;
      ent.mx=lado*g.fz;ent.mz=-lado*g.fx;
    }else{
      const d=Math.hypot(dx,dz);
      ent.mx=d>.01?dx/d:1;ent.mz=d>.01?dz/d:0;
    }
    return true;
  }
  return false;
}
/* AUTO: vai ao inimigo mais perto, ataca, usa habilidades e esquiva dos golpes marcados (considera o grupo de pé) */
function a3dAuto(J, ent, H = J.h){
  const K = H.kit || A3D_KIT_HADES, vivos = H.listaAuto || (H.listaAuto=[]);
  vivos.length=0;
  for(const e of J.inimigos)if(e.vivo && e.entra<=0)vivos.push(e);
  if(a3DesvioAuto(J,H,ent,vivos)){ent.esq=true;return;}
  if (!vivos.length){
    const z=H.z+1.65, s=a3dSeg(J,z), dx=a3Rumo(s,z)-H.x;
    const d=Math.hypot(dx,1.65);
    ent.mx=dx/d; ent.mz=1.65/d;
    return;
  }
  let alvo, menor=Infinity, proximos=0;
  for(const e of vivos){
    const d2=(e.x-H.x)**2+(e.z-H.z)**2;
    if(d2<menor){menor=d2;alvo=e;}
    if(d2<36)proximos++;
  }
  const dx = alvo.x - H.x, dz = alvo.z - H.z, d = Math.hypot(dx, dz), alc = K.tiro ? (K.alcance || 9) * .75 : 2.1 + a3dRaioCorpo(alvo, 0) * (alvo.chefe || alvo.sub ? .73 : 1) + ((K.alc || 2.1) - 2.1);
  if (d > alc){ ent.mx = dx / d; ent.mz = dz / d; } else { H.rot = Math.atan2(dx, dz); ent.atk = true; }
  if (J.semi && H === J.h) return;   /* v0.95: no SEMI a habilidade e o especial do líder ficam com o jogador */
  if (H.cdHab <= 0 && (proximos >= 2 || (alvo.chefe || alvo.sub) && d < 6)) ent.hab = true;
  if (H.energia >= 100 && (vivos.length >= 3 || alvo.chefe || alvo.sub)) ent.esp = true;
}
function a3dHeroi(J, dt){
  a3dAtor(J, J.h, a3dEntrada(J), dt);
  /* v0.21: os aliados (IA própria por classe em js/ascensao/grupo3d.js); caído = sem entrada, fica no chão */
  if (J.aliados && J.aliados.length && typeof a3dIAGrupo === 'function') for (const A of J.aliados) a3dAtor(J, A, A.caido ? null : a3dIAGrupo(J, A), dt);
  if (typeof a3dGrupoPasso === 'function') a3dGrupoPasso(J, dt);   /* flechas/orbes dos heróis, provocação, formação */
}
/* v0.24: rapidez (1/s) com que o corpo alcança a direção e a inclinação pedidas (ajuste visual) */
const A3D_CORPO = {giro:16, incl:12};
const A3D_SEGUIR = 5;   /* v0.95: segundos de contagem antes de seguir sozinho para o próximo templo no automático */
/* v0.24: poeira das pisadas e do arranque da esquiva (ajuste visual): velocidade mínima (m/s), sopros por pisada, força,
   tamanho, opacidade, subida, duração, afastamento lateral e para trás do pé (m), sopros da esquiva e cor da poeira */
const A3D_PISADA = {velMin:3, n:3, forca:.2, tam:.5, op:.7, sobe:.35, dur:.75, lado:.2, atras:.1, esq:6, cor:0xeee2c8};   /* poeira clara: a escura sumia no mármore */
/* um herói (líder ou aliado) num quadro: estado (golpe, esquiva, habilidade, especial, livre), movimento, limites e pose */
/* v1.32: pré-impacto do 3º golpe do líder: nos últimos A3D_PRE.janela s antes do acerto o golpe corre a A3D_PRE.ritmo
   (a lâmina "segura" no alto e desce com peso); o hit-stop do impacto vem logo depois */
const A3D_PRE = {janela:.07, ritmo:.55};   /* referência antiga; o valor vivo vem de A3D_PESO_CLASSE */
/* C3PO (juiz): pré-impacto por classe em todo golpe do líder (a clava segura mais que a adaga),
   no forte de aliado e na habilidade do líder. Só ritmo visual: dano/alcance intactos. */
function a3dPreImpacto(J, H){
  if (H.bateu || J.sutil) return 1;
  const lider = H === J.h, K = H.kit || A3D_KIT_HADES;
  let imp = null;
  if (H.estado === 'golpe' && (lider || H.combo === a3dUltimo(H))) imp = K.golpes[H.combo] && K.golpes[H.combo].imp;
  else if (H.estado === 'hab' && lider && !H.habFeito) imp = K.hab && K.hab.imp;
  if (imp == null) return 1;
  const pre = a3dPesoClasse(H).pre, janela = Math.min(pre[0], imp * .6);
  return H.t > imp - janela ? pre[1] : 1;
}
function a3dAtor(J, H, ent, dt){
  if(H.preso>0){
    H.preso=Math.max(0,H.preso-dt);
    if(ent)ent={mx:0,mz:0};
    H.vx=H.vz=0;
  }
  H.inv = Math.max(0, H.inv - dt); H.cdHab = Math.max(0, H.cdHab - dt); H.cdEsq = Math.max(0, H.cdEsq - dt); H.comboT = Math.max(0, H.comboT - dt); H.t += dt * a3dPreImpacto(J, H);
  H.petra = Math.max(0, (H.petra || 0) - dt); H.areia = Math.max(0, (H.areia || 0) - dt); H.contra = Math.max(0, (H.contra || 0) - dt); H.escudoT = Math.max(0, (H.escudoT || 0) - dt);
  const K = H.kit || A3D_KIT_HADES, lider = H === J.h, vel = (K.vel || 5.2) * (H.petra > 0 ? .45 : H.areia > 0 ? A3_CRONOS_LENTO : 1) * (ent && ent.pressa || 1);
  let contatos = null;
  // Um acerto já confirmado pode ser cancelado em esquiva. Não interrompe o dano antes da batida.
  if(lider && ent && ent.esq && H.cdEsq<=0 && H.estado==='golpe' && H.bateu){
    H.estado='livre'; H.fila=false; J.filaManual=null;
  }
  /* v1.50: enquanto o golpe ainda está sendo armado (kit: solta), a esquiva cancela; o tempo preso antes do acerto é o de antes */
  if(lider && ent && ent.esq && H.cdEsq<=0 && H.estado==='golpe' && !H.bateu && !H.giroSaida && H.t<(K.golpes[H.combo].solta||0)){H.estado='livre';H.fila=false;H.comboT=.4;J.filaManual=null;}
  if(lider && ent && H.estado==='golpe' && H.bateu &&
      ((ent.esp && H.energia>=100)||(ent.hab && H.cdHab<=0))){
    H.estado='livre';H.fila=false;H.comboT=0;J.filaManual=null;
  }
  if (!ent){ H.vx = H.vz = 0; }
  else if (H.estado === 'golpe'){
    const G = K.golpes[H.combo], dur = G.dur, imp = G.imp;
    a3PassoCombo(J,H,G,dt);
    if (!H.bateu && H.t >= imp){ H.bateu = true; a3Fita(J,H,'golpe'); const f = (G.avanco != null ? G.avanco : H.combo === a3dUltimo(H) ? 5 : 3) * (a3dGolpe(J, H, contatos = []) ? A3D_MORDE : 1); H.vx += Math.sin(H.rot) * f; H.vz += Math.cos(H.rot) * f; }
    if (ent.atk && H.t > dur * .4) H.fila = true;
    const liga=lider && H.fila && H.combo<a3dUltimo(H) && H.bateu && H.t>=dur*.84;
    if (liga || H.t >= dur){ if (H.fila && H.combo < a3dUltimo(H)){ H.combo++;
      const alvo=a3dMaisPerto(J,K.tiro ? K.alcance : 4.7,H);
      if(alvo) H.rot=Math.atan2(alvo.x-H.x,alvo.z-H.z);
      a3dIniciarGolpe(J, H); } else if (a3dSeguraPode(J, H)){ H.estado = 'carga'; H.t = 0; H.cargaN = 0; } else { H.estado = 'livre'; H.comboT = .4; } }   /* v1.42: segurou depois do 3º golpe: carrega */
  } else if (H.estado === 'esq'){
    if (ent.atk) H.saida = true;   /* v0.14: corte de saída — atacar durante a esquiva emenda direto no golpe forte */
    if (H.t > .32){ H.estado = 'livre';
      if (H.saida){ H.saida = false; H.combo = a3dUltimo(H); const a = a3dMaisPerto(J, 5, H); if (a) H.rot = Math.atan2(a.x - H.x, a.z - H.z); a3dIniciarGolpe(J, H); H.giroSaida = !K.tiro; if (lider) H.cortesSaida = (H.cortesSaida || 0) + 1; } } }
  else if (H.estado === 'hab' || H.estado === 'esp'){
    const A = K[H.estado], fk = H.estado === 'hab' ? 'habFeito' : 'espFeito';
    if (!H[fk] && H.t >= A.imp){ H[fk] = true; a3Fita(J,H,H.estado); A.fazer(J, H); if (typeof a3dTecnicaGrau === 'function') a3dTecnicaGrau(J, H, H.estado); if (typeof a3dMarcaElemento === 'function') a3dMarcaElemento(J, H, H.estado);
      /* C3PO frente C: o impacto da habilidade/especial do líder também pesa (hit-stop por classe;
         Math.max p/ não somar com o que o efeito já faz — Julgamento .14, área .12). Cura não congela. */
      if (lider && !J.sutil && H.cls !== 'curandeiro'){ const pc = a3dPesoClasse(H);
        let parado = pc.parado[1] * (H.estado === 'esp' ? .8 : .55);
        J.parado = Math.max(J.parado || 0, parado); } }
    if (H.t > A.fim) H.estado = 'livre'; }
  else if (H.estado === 'carga') a3dSeguraPasso(J, H, ent, dt);   /* v1.42 */
  else {
    if (ent.esq && H.cdEsq <= 0){ const m = Math.hypot(ent.mx, ent.mz); const dx = m ? ent.mx / m : -Math.sin(H.rot), dz = m ? ent.mz / m : -Math.cos(H.rot);
      H.estado = 'esq'; H.t = 0; H.inv = .38; H.cdEsq = H.cdEsqMax = .7 * (J.dom && J.dom.recarga || 1); H.vx = dx * 15; H.vz = dz * 15; if (typeof som === 'function') som('esquiva', {vol:lider ? 1 : .5}); a3dFantasma(J, H); if (lider){ a3dEsquivaPerfeita(J); a3dOnda(J, H.x, H.z, A3D_IFRAME.cor, A3D_IFRAME.anel, A3D_IFRAME.dur); }
      a3dPoeira(J, H.x - dx * .3, H.z - dz * .3, A3D_PISADA.esq, .55, {tam:.6, op:.6, sobe:.5, dur:.8, cor:A3D_PISADA.cor}); }   /* v0.24: o arranque da esquiva levanta poeira */
    else if (ent.esp && H.energia >= 100) K.esp.iniciar(J, H);
    else if (ent.hab && H.cdHab <= 0) K.hab.iniciar(J, H);
    else if (ent.atk){ H.combo = H.comboT > 0 ? (H.combo + 1) % (a3dUltimo(H) + 1) : 0; const a = a3dMaisPerto(J, K.tiro ? K.alcance || 9 : 4.5, H); if (a) H.rot = Math.atan2(a.x - H.x, a.z - H.z); a3dIniciarGolpe(J, H); }
    else { const m = Math.hypot(ent.mx, ent.mz); if (m > .05){ const ganho=1-Math.exp(-dt*25);
      H.vx += (ent.mx/Math.max(1,m)*vel-H.vx)*ganho;
      H.vz += (ent.mz/Math.max(1,m)*vel-H.vz)*ganho; H.rot = ent.rot != null ? ent.rot : Math.atan2(ent.mx, ent.mz); } else { const freio=Math.exp(-dt*32); H.vx *= freio; H.vz *= freio; if (ent.rot != null) H.rot = ent.rot; } }
  }
  if(lider && H.estado==='esp' && !H.auraAtiva && !J.sutil && !especialSemAnimacao()){   /* C3PO: aura p/ todo líder */
    H.auraAtiva=true;a3AscenderAura(J,H);
  }
  if(H.estado!=='esp')H.auraAtiva=false;
  if(H.k==='hades'){ const n=H.estado==='esq'?(H.t>.20?2:H.t>.09?1:0):0; if(n>(H.fantN||0)&&!J.leve)a3dFantasma(J,H); H.fantN=n; }   /* passo de sombra: deixa silhuetas pelo caminho */
  if (H.estado !== 'livre'){ H.vx *= Math.pow(.02, dt); H.vz *= Math.pow(.02, dt); }
  H.x += H.vx * dt; H.z += H.vz * dt;
  /* limites: corredor da escada / arena; arena fechada prende até a onda acabar */
  if(J.matilha)H.z=Math.max(J.matilha.z0,Math.min(J.matilha.z1,H.z));
  if (J.arenaFechada){ const A = J.arenaFechada; H.z = Math.max(A.z0 + .6, Math.min(A.z1 - .6, H.z)); }
  H.z = Math.max(.4, Math.min(J.fimZ - .5, H.z));
  if (typeof a3dColidirPortoes === 'function') a3dColidirPortoes(J, H);   /* v0.18: colunas e muros dos portões */
  const s=a3dSeg(J,H.z);
  if(lider&&s.bif)a3EscolherPonte(J,s,H);
  a3LimitarVia(s,H,.6);
  if(J.solar)a3SolLimitar(J.solar,H);
  H.y = a3dChao(J, H.z);
  /* v0.12: com esqueleto, o corpo é animado osso a osso (hades-anim.js); o grupo só cuida de salto, giro e direção */
  const g = H.grp, velH = Math.hypot(H.vx, H.vz), andando = H.estado === 'livre' && velH > .5, rig = H.malha.userData.rig;
  let giro = H.rot, incl = 0, salto = 0, s2 = 1;
  const G = K.golpes[H.combo] || K.golpes[0], durG = G.dur, kG = H.t / durG;
  if (andando){
    const passada = rig ? rig.fase : J.tempo*9, peso = Math.min(1, velH / 5);
    salto = (.065 * Math.sin(passada)**2 - .025 * Math.cos(2*passada)) * peso;
  }
  const curva = Math.sin(H.rot - (H.giroV ?? H.rot));
  H.banco = (H.banco || 0) + ((andando ? curva : 0) - (H.banco || 0)) * (1 - Math.exp(-dt*9));
  if (H.estado === 'esq') salto = -.13 * Math.sin(Math.PI * Math.min(1,H.t/.32));
  const coreo = typeof coreoDe === 'function' && !H.giroSaida && (H.estado === 'golpe' || H.estado === 'carga' || H.estado === 'hab' || H.estado === 'esp') ? coreoDe(H.k, H.estado === 'carga' ? 'golpe' : H.estado, H.estado === 'carga' ? a3dUltimo(H) : H.combo, H.cls) : null;
  const tI = H.estado === 'golpe' ? G.imp : H.estado === 'hab' ? K.hab.imp : K.esp.imp, tF = H.estado === 'golpe' ? durG : H.estado === 'hab' ? K.hab.fim : K.esp.fim, tau = H.estado === 'carga' ? a3dSeguraPose(H) / K.golpes[a3dUltimo(H)].imp : H.t < tI ? H.t / tI : 1 + Math.min(1, (H.t - tI) / Math.max(.05, tF - tI));   /* 0 começo, 1 contato, 2 fim */
  if (coreo) salto += coreoAltura(coreo, tau);
  else if (H.estado === 'golpe' && !K.tiro) salto -= .08 * Math.sin(Math.PI*Math.min(1,kG*2));
  if(H.estado==='golpe' && !H.giroSaida && H.combo===2 && H.k==='poseidon'){
    const t=Math.min(1,H.t/G.imp);
    salto=(coreo?salto:0)+.76*4*t*(1-t)-.12*Math.sin(Math.PI*Math.min(1,Math.max(0,H.t-G.imp)/.18));
  }
  if (H.estado === 'golpe' && G.salto && !H.giroSaida){
    const voo = Math.max(0,Math.min(1,(H.t/G.imp-.1)/.9));
    const pouso = Math.min(1,Math.max(0,(H.t-G.imp)/.15));
    salto = (coreo ? salto : 0) + 4*voo*(1-voo)*G.salto - .095*Math.sin(pouso*Math.PI);
  }
  if (H.estado === 'hab' && K.hab.gira){ giro += Math.min(1, H.t / K.hab.gira) * Math.PI * 2; }
  if (H.estado === 'esp' && K.esp.curva){   /* v1.50: o voo do especial acompanha o relógio do contato: paira e despenca, ou salta com o golpe */
    const S1 = K.esp.salto, c = K.esp.curva, sv = THREE.MathUtils.smoothstep; salto += S1 * (c === 'paira' ? sv(tau, .22, .62) * (1 - Math.pow(Math.max(0, Math.min(1, (tau - .86) / .14)), 2)) : c === 'sobe' ? sv(tau, .86, 1.12) * (1 - Math.pow(sv(tau, 1.12, 1.62), 1.4)) : sv(tau, .60, .82) * (1 - Math.pow(Math.max(0, Math.min(1, (tau - .84) / .16)), 2))); }
  else if (H.estado === 'esp' && K.esp.salto){ salto = Math.sin(Math.min(1, H.t / .9) * Math.PI) * K.esp.salto; s2 = 1 + Math.sin(Math.min(1, H.t / .9) * Math.PI) * .06; }
  /* v0.24 (pedido: movimento menos "duro"): o corpo VIRA com suavidade — antes girava num quadro só ao mudar de direção.
     Só o visual: a direção do golpe continua sendo H.rot. */
  if (H.giroV == null) H.giroV = giro;
  else { let dg = giro - H.giroV; dg = Math.atan2(Math.sin(dg), Math.cos(dg)); H.giroV += dg * (1 - Math.exp(-A3D_CORPO.giro * dt)); }
  giro = H.giroV;
  if (H.estado === 'golpe' && H.giroSaida){
    const volta = Math.min(1,H.t/(G.imp*1.22));
    giro += Math.PI*2*volta*volta*(3-2*volta);
    salto = -.14*Math.sin(kG*Math.PI);
  }
  if(H.estado==='golpe' && !H.giroSaida){
    const t=Math.min(1,H.t/G.imp),solta=1-Math.max(0,(H.t-G.imp)/(G.dur-G.imp));
    if(G.gira)giro+=G.gira*Math.PI*2*t*t*(3-2*t);   /* v1.50: qualquer kit pode girar no golpe */
    if(H.combo===1 && H.k==='poseidon' && !coreo)giro+=.74*Math.sin(Math.PI*t)*solta;
    if(H.k==='zeus' && H.combo===2 && !coreo)salto=.51*Math.sin(Math.PI*Math.min(1,kG));
  }
  if (H.caido) H.estado = 'derrota';
  if (rig){
    /* guarda: parado com inimigo a menos de 9 m; dano: reação ao golpe recebido (some em ~0,3 s) */
    const perto = H.estado === 'livre' && J.inimigos.some(e => e.vivo && e.entra <= 0 && Math.abs(e.x - H.x) + Math.abs(e.z - H.z) < 11);
    H.guarda = (H.guarda || 0) + ((perto ? 1 : 0) - (H.guarda || 0)) * Math.min(1, dt * 5); H.dano = Math.max(0, (H.dano || 0) - dt * 3.2);
    const deslocamento=H.passoX==null?0:Math.hypot(H.x-H.passoX,H.z-H.passoZ);
    H.passoX=H.x;H.passoZ=H.z;
    const passo=({hercules:1.62,panaceia:1.27,perseu:1.36,poseidon:1.54,zeus:1.5})[H.k]||1.48;
    poseHades(rig, {avanco:H.estado==='livre'?Math.min(deslocamento,dt*9)*Math.PI/passo:0,estado:H.estado === 'carga' ? 'golpe' : H.estado, t:H.estado === 'carga' ? a3dSeguraPose(H) : H.t, k:H.estado === 'carga' ? a3dSeguraPose(H) / durG : kG, combo:H.estado === 'carga' ? a3dUltimo(H) : H.combo, giroSaida:H.giroSaida, vel:H.estado === 'livre' ? Math.min(1, velH / 5.2) : 0, tempo:J.tempo + (H.fase0 || 0), dt, guarda:H.guarda, dano:H.dano, danoFrente:H.danoFrente, danoLado:H.danoLado, arma:H.arma, quem:H.k, classe:H.k === 'protagonista' ? H.cls : null, curva:H.banco, coreo, tau,
      corpo:{x:H.x, y:H.y + salto, z:H.z, giro, chao:H.y}});   /* v0.18: posição real do corpo → molas da capa e do cabelo */
    if (H.estado === 'esq') incl = .12;
  } else {   /* sem esqueleto: inclina o boneco inteiro (versão antiga) */
    if (andando) incl = .12;
    if (H.estado === 'golpe'){
      if (H.combo === 2) incl = kG < .45 ? -.25 : .35;
      else { const lado = H.combo === 1 ? -1 : 1; giro += lado * (kG < .35 ? -.6 * (kG / .35) : -.6 + 1.5 * Math.min(1, (kG - .35) / .3)); incl = kG < .35 ? -.12 : .22; } }
    if (H.estado === 'esq') incl = .35;
    H.malha.scale.set(.82, .82 * (1 + Math.sin(J.tempo * 2) * .006), .82);
  }
  /* v0.24: pisadas — correndo, cada pé que apoia (a fase do passo cruza um múltiplo de π, onde o corpo está mais baixo)
     levanta um sopro baixo de poeira sob o pé, alternando os lados */
  if (rig){ const p = Math.floor(rig.fase / Math.PI);
    if (H.pisada != null && p !== H.pisada && andando && velH > A3D_PISADA.velMin){ const lado = p % 2 ? 1 : -1, P = A3D_PISADA;
      if(lider&&typeof som==='function')som('greva',{intervalo:149,vol:.52});
      a3dPoeira(J, H.x + Math.cos(H.rot) * P.lado * lado - Math.sin(H.rot) * P.atras, H.z - Math.sin(H.rot) * P.lado * lado - Math.cos(H.rot) * P.atras, P.n, P.forca, {tam:P.tam, op:lider ? P.op : P.op * .7, sobe:P.sobe, dur:P.dur, cor:P.cor}); }
    H.pisada = p; }
  if (H.caido) salto = -.1;
  H.inclV = (H.inclV || 0) + (incl - (H.inclV || 0)) * (1 - Math.exp(-A3D_CORPO.incl * dt));   /* v0.24: inclinação sem pulo */
  g.position.set(H.x, H.y + salto, H.z); g.rotation.set(H.inclV, giro, -H.banco*.145); g.scale.setScalar(s2);
  /* rastro da arma só na parte do golpe em que ela corta (não na preparação nem na volta) */
  if (H.rastro){
    let ativo = false, tipo = 'golpe';
    if (H.estado === 'golpe' && G.rastro){ ativo = kG > G.rastro[0] && kG < G.rastro[1]; tipo = G.forte ? 'forte' : 'golpe'; }
    else if (H.estado === 'hab' && K.hab.rastro){ ativo = H.t > K.hab.rastro[0] && H.t < K.hab.rastro[1]; tipo = 'hab'; }
    else if (H.estado === 'esp' && K.esp.rastro){ ativo = H.t > K.esp.rastro[0] && H.t < K.esp.rastro[1]; tipo = 'esp'; }
    if (ativo) g.updateMatrixWorld(true);
    if (H.rastro.g3 && !J.sutil && typeof g3RastroPasso === 'function') g3RastroPasso(J, H, G, ativo, tipo, dt); else {
    const RP = H.rastroProt;   /* v0.89: o protagonista corta na cor do seu elemento, mais longo a cada estágio da armadura */
    const vidaClasse = {assassino:.65, guerreiro:.9, tanque:1.3}[H.cls] || 1;   /* C3PO B7 */
    H.rastro.atualizar(ativo, dt, RP ? RP[tipo === 'esp' ? 'esp' : 'golpe'] : K.rastroCor && tipo !== 'esp' ? K.rastroCor : a3dRastroElemento(H) || tipo, (tipo === 'hab' ? .24 : tipo === 'forte' ? A3D_RASTRO_FORTE : .2) * (RP ? RP.vida : 1) * vidaClasse); }
  }
  if (contatos?.length) a3dMostrarContatos(J,H,contatos);
  /* "corte no ar" quando a lâmina começa a descer (o impacto vem logo depois, em a3dGolpe) */
  if (H.estado === 'golpe' && !H.zuniu && kG > (G.zune != null ? G.zune : .22)){ H.zuniu = true; if (typeof som === 'function' && !K.tiro) som('golpe', {intervalo:70, vol:lider ? 1 : .5}); }
  H.aura.position.set(H.x, H.y + .03, H.z); H.auraBrilho = Math.max(0, (H.auraBrilho || 0) - dt * 2.5);
  H.aura.material.opacity = H.caido ? .05 : (lider ? .22 : .08) + Math.sin(J.tempo * 3) * .05 + H.auraBrilho * .5 + (H.contra > 0 ? .35 + Math.sin(J.tempo * 14) * .12 : 0) + (H.escudoT > 0 ? .3 : 0);   /* brilha ao receber uma alma */
  if (lider){ const iv = H.estado === 'esq' && H.inv > 0 ? Math.min(1, H.inv / .38) : 0, ac = H.aura.material.color; if (!H.auraCor0) H.auraCor0 = ac.clone();
    if (iv || H.auraIv){ ac.copy(H.auraCor0).lerp(J.corIframe || (J.corIframe = new THREE.Color(A3D_IFRAME.cor)), iv); H.aura.material.opacity += .45 * iv; H.auraIv = iv; } }   /* v1.30: i-frames visíveis */
  const em = H.em || (H.em = new THREE.Color(0));
  if (H.flash > 0){ H.flash = Math.max(0, H.flash - dt * 5); em.setRGB(H.flash * .37, H.flash * .1, H.flash * .1); }
  else if (H.curaFx > 0){ H.curaFx = Math.max(0, H.curaFx - dt * 1.6); em.setRGB(H.curaFx * .13, H.curaFx * .3, H.curaFx * .1); }
  else em.setRGB(0, 0, 0);
  /* petrificado: o corpo vai a cinza-pedra e volta aos poucos */
  const pk = Math.min(1, (H.petra || 0) / .6);
  // Na esquiva só o rastro é translúcido. Corpo e grevas permanecem sólidos.
  if(lider && H.estado==='esq' && !J.sutil){
    const luz=.24*Math.sin(Math.PI*Math.min(1,H.t/.32));
    em.r+=luz*.9;    /* v1.29: brilho quente (ouro), era ciano */
    em.g+=luz*.55;
    em.b+=luz*.22;
  }
  for (const t of H.tintas || []){ t.m.emissive.copy(em); if (t.cor) t.m.color.setRGB(t.cor.r * (1 - .38 * pk), t.cor.g * (1 - .4 * pk), t.cor.b * (1 - .36 * pk)); }
}

function a3dIniciarGolpe(J, H = J.h){ if (H.combo === 0) H.cargaSoltou = false; H.giroSaida = false; H.estado = 'golpe'; H.t = 0; H.bateu = false; H.fila = false; H.zuniu = false; }
function a3dMaisPerto(J, r, H = J.h){ let m = null, md = r; for (const e of J.inimigos){ if (!e.vivo) continue; const d = Math.hypot(e.x - H.x, e.z - H.z); if (d < md){ md = d; m = e; } } return m; }
function a3dFantasma(J, H = J.h){
  if (J.sutil) return;
  /* Congela os ossos da pose no início da esquiva. A malha segue compartilhada. */
  const h = H.malha, T = THREE;
  H.grp.updateMatrixWorld(true);
  const mat = new T.MeshBasicMaterial({color:H.k === 'hades' ? 0x6a3ed0 : H.aura.material.color.getHex(),
    transparent:true, opacity:.35, depthWrite:false, skinning:!!h.skeleton});
  if (h.geometry.attributes.normal && h.skeleton){ a3dSoBorda(mat, .03, 1.3); mat.blending = T.AdditiveBlending; mat.opacity = .5; }
  const m = h.skeleton ? new T.SkinnedMesh(h.userData.leve || h.geometry,mat) : new T.Mesh(h.geometry,mat);
  m.matrixAutoUpdate=false; m.matrix.copy(h.matrixWorld);
  if(h.skeleton){
    const ossos=h.skeleton.bones.map(b=>{const o=new T.Bone(); o.matrixWorld.copy(b.matrixWorld); return o;});
    m.bind(new T.Skeleton(ossos,h.skeleton.boneInverses),h.bindMatrix);
  }
  J.cena.add(m); J.efeitos.push({o:m, t:0, dur:.32, fantasma:true});
}
/* área do golpe marcado de um inimigo */
// A animação e a colisão compartilham a trajetória lateral em metros.
const A3_VARREDURA = .28;
function a3PunhoX(g,t){
  const u = Math.max(0,Math.min(1,t/A3_VARREDURA));
  return g.varre * 10.5 * (1 - 2 * u*u*(3-2*u));
}
// Uma esquiva sem dano não impede a tontura por investida perdida.
// Percurso independente da taxa de quadros. A ponta dos chifres completa a faixa.
function a3PassoChifres(J,e,g){
  const k=Math.min(1,e.t/.4);
  const avanco=(g.comp-2.1)*k*(2-k);
  const passo=avanco-(g.percurso||0);
  g.percurso=avanco;
  e.x+=passo*g.fx;
  e.z+=passo*g.fz;
  const A=J.arenaFechada;
  if(A)e.z=Math.max(A.z0+.5,Math.min(A.z1-.5,e.z));
  a3LimitarVia(a3dSeg(J,e.z),e,.4);
  a3ResolverArea(J,e,g);
}
function a3ResolverArea(J, e, g){
  if (g.tipo === 'orbe') return;
  // A linha avisa a trajetória inteira. Só o trecho percorrido pelos chifres atinge.
  const chifres=e.sub && g.tipo==='linha';
  if(chifres){
    g.contatos ??= new Set();
    g.de=g.ate ?? 0;
    g.ate=(e.x-g.x)*g.fx+(e.z-g.z)*g.fz;
  }
  const varre = g.tipo === 'linha' && g.varre;
  let de, ate;
  if (varre){
    if (g.fimVarredura) return;
    de = g.ultimoX ?? a3PunhoX(g,0);
    ate = g.ultimoX = a3PunhoX(g,e.t);
    g.fimVarredura = e.t >= A3_VARREDURA;
    g.contatos ??= new Set();
  }
  for (const A of a3dHerois(J)){
    if ((A === J.h && g.esquivado) || !a3dNaArea(e, A.x, A.z)) continue;
    if(chifres){
      const f=(A.x-g.x)*g.fx+(A.z-g.z)*g.fz;
      if(g.contatos.has(A)||f<g.de-.5||f>g.ate+2.1)continue;
      g.contatos.add(A);
    }
    if (varre){
      // Cobre o intervalo entre quadros, inclusive em aparelhos lentos.
      if (g.contatos.has(A) || A.x < Math.min(de,ate)-1.2 || A.x > Math.max(de,ate)+1.2) continue;
      g.contatos.add(A);
    }
    const antes = A.hp;
    a3dSofrer(J, g.mult, e, {forte:g.forte, petrifica:g.petrifica}, A);
    if (A.hp < antes){ g.acertou = true; if (typeof a3dContatoHeroi === 'function') a3dContatoHeroi(J, e, A, g); }
  }
}

function a3dNaArea(e, x, z, folga = 0){
  const g = e.golpe; if (!g) return false;
  if (g.tipo === 'circulo') return Math.hypot(x - g.x, z - g.z) < g.r + folga;
  if (g.tipo === 'linha'){ const dx = x - g.x, dz = z - g.z, f = dx * g.fx + dz * g.fz, lado = Math.abs(dx * g.fz - dz * g.fx); return f > -1 && f < g.comp && lado < g.larg + folga; }
  if (g.tipo === 'cone'){ const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); if (d > g.r + folga) return false; return Math.acos(Math.max(-1, Math.min(1, (dx * g.fx + dz * g.fz) / (d || 1)))) < g.ang / 2 + .1; }
  return false;
}
/* v0.21: heróis de pé (o líder primeiro) */
function a3dHerois(J){ const L = [J.h]; if (J.aliados) for (const A of J.aliados) if (!A.caido) L.push(A); return L; }
/* v0.21: em grupo, cada inimigo escolhe um herói — o mais perto (com leve preferência pelo líder), revisto a cada ~1 s;
   o tanque com o Tremor ativo puxa todos em volta (J.provoca). Sozinho, o alvo é sempre o líder. */
function a3dAlvo(J, e, dt = 0){
  if (!J.aliados || !J.aliados.length) return J.h;
  const L = a3dHerois(J), P = J.provoca;
  if (P && P.t > 0 && !P.H.caido && Math.hypot(P.H.x - e.x, P.H.z - e.z) < P.r) return P.H;
  e.alvoT = (e.alvoT || 0) - dt;
  if (e.alvo && !e.alvo.caido && L.includes(e.alvo) && e.alvoT > 0) return e.alvo;
  e.alvoT = 1 + Math.random() * .6;
  let m = J.h, md = Infinity; for (const A of L){ const d = Math.hypot(A.x - e.x, A.z - e.z) * (A === J.h ? .8 : 1); if (d < md){ md = d; m = A; } }
  return m;
}
/* v1.50: enquanto o golpe não volta, a criatura cerca o alvo: anda de lado, para, muda de ideia e ajusta a distância.
   Fica sempre dentro do alcance de ataque, então o ritmo dos golpes não muda. */
function a3dCerco(J, e, b, d, fx, fz, indice, dt){
  if (!e.m3?.jeito && !e.m3?.cabecas || !(d > .05)) return;
  const f = J.tempo * .55 + indice * 2.4, on = Math.sin(f) + .55 * Math.sin(f * 2.3 + indice), quer = Math.max(0, Math.abs(on) - .45), lado = on < 0 ? -1 : 1;
  const v = b.vel * (e.chefe ? .16 : e.sub ? .22 : b.distancia ? .26 : .38) * Math.min(1, quer * 1.6), anel = b.distancia ? Math.max(d, b.distancia) : Math.max(1.3, b.alc * .7), r = Math.max(-1, Math.min(1, (d - anel) * 1.4)) * b.vel * .22;
  e.x += (-fz * lado * v + fx * r) * dt; e.z += (fx * lado * v + fz * r) * dt;
}
function a3dInimigos(J, dt){
  for (const e of J.inimigos){
    // A preparação e a recuperação não avançam enquanto o corpo está atordoado.
    if(e.estado==='morto'||!(e.stun>0))e.t+=dt;
    if (e.entra > 0){ e.entra -= dt; e.sp.material.opacity = 1 - Math.max(0, e.entra) / .5; }
    if (e.estado === 'morto'){ if (e.hpEl) e.hpEl.style.display = 'none'; a3dVisualInimigo(J, e, dt); continue; }
    e.vx *= Math.pow(.02, dt); e.vz *= Math.pow(.02, dt); e.x += e.vx * dt; e.z += e.vz * dt;
    /* C3PO frente C: knockback com chão — quem desliza empurrado levanta poeira nos pés (só visual, com teto) */
    if (!J.sutil && !e.voa && !(e.altSalto > .2) && Math.hypot(e.vx, e.vz) > 2.4 && J.tempo >= (e.arrastoT || 0)){
      e.arrastoT = J.tempo + .13; a3dPoeira(J, e.x, e.z, 2, .45, {tam:.55, op:.55, sobe:.3, dur:.6}); }
    if(e.descanso>0)e.descanso-=dt;
    if(e.firme>0)e.firme-=dt;
    if(e.tenaz>0)e.tenaz-=dt;
    if (e.invul > 0) e.invul -= dt;
    /* C3PO frente B: atordoar no meio da preparação CANCELA o golpe (como já faziam
       a3dFerir, a quebra de postura e o voo do combo). Sem isto, fontes de stun que
       não cancelam — a troca de fase do chefe/subchefe (a3dFases) e o stun extra da
       flecha carregada do arqueiro quando a tenacidade barra o de a3dFerir — congelavam
       e.t com a marca no chão expirando pelo relógio dos inimigos: o golpe disparava
       depois, sem aviso, e quem estava em salto ficava suspenso no ar. */
    if (e.stun > 0 && e.estado === 'prep') a3dCancelarGolpe(J, e);
    /* C3PO frente B: rede de segurança da máquina de estados — prep/atq sem golpe,
       ou presos muito além do tempo do golpe, voltam a andar em vez de travar a arena. */
    if ((e.estado === 'prep' || e.estado === 'atq') && !e.golpe){ e.estado = 'andar'; e.t = 0; }
    else if (e.estado === 'prep' && e.t > (e.golpe.prep || 0) + 1.5) a3dCancelarGolpe(J, e);
    else if (e.estado === 'atq' && e.t > 2.5){ e.estado = 'andar'; e.t = 0; e.golpe = null; e.cd = Math.max(e.cd || 0, .4); }
    if (e.stun > 0){ e.stun -= dt; a3dPose(e, false); }
    else if (!J.acabou){
      /* C3PO frente B: troca de alvo só fora do golpe, como o comentário sempre disse;
         se o alvo cair no meio do prep/atq, a direção de referência volta ao líder
         (o golpe já marcado não muda) e a troca acontece ao voltar a andar. */
      const H = e.estado === 'andar' ? (e.alvo = a3dAlvo(J, e, dt)) : (e.alvo && !e.alvo.caido ? e.alvo : J.h);
      const b = e.b, dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz), fx = dx / (d || 1), fz = dz / (d || 1);
      e.cd -= dt;
      if (e.estado === 'andar'){
        a3dPose(e, false);
        const perto = d < b.alc * .9;
        // Se dois corpos nascerem no mesmo ponto, o vetor normalizado é nulo.
        // Separação tangencial determinística evita a pilha sem mudar o recuo.
        const indice=J.inimigos.indexOf(e);
        /* C3PO frente B: a distância de separação acompanha o corpo — 1,4 m servia para
           os comuns, mas o chefe (raio ~1,9 m) e o subchefe ficavam com os adds dentro
           do corpo. Comuns entre si não mudam (o piso continua 1,4 m). */
        let sx = 0, sz = 0; for (const o of J.inimigos){ if (o === e || !o.vivo) continue; const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz), sep = Math.max(1.4, a3dRaioCorpo(e, 0) + a3dRaioCorpo(o, 0)); if(od===0){sx+=indice<J.inimigos.indexOf(o)?-1:1;}else if (od < sep && od > 0){ sx += ox / od; sz += oz / od; } }
        const recua = b.distancia && d < b.distancia - .6;   /* górgona e sacerdote mantêm distância */
        /* v0.46 (PDF V3): o lobo recua alguns passos depois do bote, de frente para o alvo, antes de voltar a cercar */
        const recuando = e.recuo > 0 && typeof a3dLoboRecuo === 'function' && a3dLoboRecuo(e, H, dt);
        const trava = !e.chefe&&!e.sub&&!b.distancia&&!recuando&&d<Math.min(1.12,b.alc*.58);
        if(trava){
          const dir=indice%2?1:-1,passo=Math.min(.9*dt,1.12-d);
          e.x-=passo*(d?fx:dir);e.z-=passo*fz;
        }
        else if (recuando){ e.x += sx * 1.5 * dt; e.z += sz * 1.5 * dt; }
        else if (recua){ e.x += (-fx * b.vel * .8 + sx * 1.5) * dt; e.z += (-fz * b.vel * .8 + sz * 1.5) * dt; }
        else if (!perto){
          // Harpias e sátiros abrem o ataque pelas laterais. Aproximação
          // direta na borda e no alcance do salto para não orbitar o alvo.
          const flanco=e.tipo==='harpia'||e.tipo==='satiro';
          const margem=flanco?a3dSeg(J,e.z).meia-Math.abs(e.x):0;
          const lateral=flanco&&margem>1.6?(indice%2?1:-1)*Math.min(.65,Math.max(0,(d-b.alc)/3)):0;
          const v=b.vel/Math.sqrt(1+lateral*lateral)*(e.m3?.jeito?e.m3.jeito.lateral?1:Math.max(.35,Math.cos(Math.atan2(dx,dz)-(e.m3.giro??Math.atan2(dx,dz)))):1);   /* v1.50: primeiro vira o corpo, depois acelera */
          e.x+=((fx+fz*lateral)*v+sx*1.5)*dt;
          e.z+=((fz-fx*lateral)*v+sz*1.5)*dt;
        } else { e.x += sx * 1.5 * dt; e.z += sz * 1.5 * dt; if(e.cd>.2) a3dCerco(J,e,b,d,fx,fz,indice,dt); }
        if (e.revidar && d > b.alc * 1.2) e.revidar = false;   /* C3PO frente B: o revide expira se o alvo sair do alcance (antes ficava pendurado até o próximo golpe, suprimindo o ritual) */
        /* C3PO frente B: quem ainda está emergindo (entra > 0) é invulnerável em
           a3dFerir — não pode preparar golpe debaixo do piso. Os últimos da onda
           (entra até ~1,4 s) podiam preparar antes de poder apanhar. */
        if (!recuando && perto && d>.04 && e.cd <= 0 && e.entra <= 0){
          // Espaça os avisos dirigidos à mesma vítima sem travar alvos diferentes.
          if(e.chefe || e.sub || J.tempo>=(H.proximoAviso||0)){
            a3dPreparar(J,e,fx,fz);
            H.proximoAviso=J.tempo+.15;
          }
        }
      } else if (e.estado === 'prep'){
        if (e.salto){   /* chefe: agacha, salta em arco e cai sobre a marca */
          const k = Math.min(1, e.t / e.golpe.prep), kk = k < .3 ? 0 : (k - .3) / .7, S2 = e.salto;
          e.x = S2.x0 + (S2.x1 - S2.x0) * kk; e.z = S2.z0 + (S2.z1 - S2.z0) * kk; e.vx = e.vz = 0; e.altSalto = Math.sin(kk * Math.PI) * (S2.alt || 3.2); }
        a3dPrepIA(J, e);
        if (e.t >= e.golpe.prep){
          e.descanso=.4+e.b.cd*.65;
          e.estado = 'atq'; e.t = 0; a3dPose(e, true);
          if (e.salto){ const gr = e.chefe || e.sub; e.salto = null; e.altSalto = 0; a3dOnda(J, e.x, e.z, 0xff6a3a, gr ? 7 : 3, gr ? .6 : .4); a3dPoeira(J, e.x, e.z, gr ? 14 : 6, gr ? 1.5 : .8); if (gr) a3dLascas(J, e.x, e.z, A3D_LASCAS.n + 4, 1.15); }
          if(e.b.tita)a3SolImpacto(J,e);
          a3dAtaqueIA(J, e);
          if (typeof SOM === 'object') SOM.ataque('monstro:' + (e.sub ? 'minotauro' : e.b.som || e.tipo), e.chefe || e.sub ? 'forte' : 'golpe', {intervalo:60});
          const g = e.golpe;
          if(e.b.finalDominio||a3ColossoMecanico(e))a3FinalContato(J,e,g);
          if (g.tipo === 'linha' && !e.sub){ const v = g.dash || 22; const q = g.avancou != null ? g.pegou ? .10 : Math.max(0, Math.min(1, (g.comp - g.avancou) * 3.2 / v)) : 1; e.vx += g.fx * v * q; e.vz += g.fz * v * q; if (!e.voa) a3dPoeira(J, e.x, e.z, 6, .6); }
          a3ResolverArea(J, e, g);
          { const R = !e.chefe && !e.sub && A3D_RITMO[e.tipo];   /* v1.02: investida que erra deixa o monstro tonto */
            if (R && R.tonto && g.tipo === 'linha' && !g.acertou){ e.stun = Math.max(e.stun || 0, R.tonto); a3dNum(J, new THREE.Vector3(e.x, e.y + e.b.alt + .4, e.z), 'Tonto', 'bloq'); } }
          if (g.petrifica) a3dFx(J, 'vfx/neutro-explosao', '#b8e05a', new THREE.Vector3(e.x + g.fx * 1.2, e.y + e.b.alt * .85, e.z + g.fz * 1.2), 1.6, .4);
          if(e.sub && g.tipo==='linha'){
            e.vx=e.vz=0;
            a3dPoeira(J,e.x,e.z,6,.6);
          }else if(g.pisao){
            a3dOnda(J,g.x,g.z,0xe6b977,g.r,.33);
            a3dPoeira(J,g.x,g.z,8,1.3,{cor:0x927151});
            a3dTremor(J,.36);
          }else if (g.forte){ a3dTremor(J, .5); if (e.b.alt >= A3D_PISADA_GIG.desde) a3dLascas(J, g.x, g.z, A3D_LASCAS.n, .85);   /* v0.25 */
            a3dFx(J, 'vfx/neutro-explosao', g.cor || '#ff7a4a', g.avancou != null ? new THREE.Vector3(e.x + g.fx * 1.4, e.y + 1, e.z + g.fz * 1.4) : new THREE.Vector3(g.x + (g.tipo === 'cone' ? g.fx * g.r * .6 : 0), a3dChao(J, g.z) + .6, g.z + (g.tipo === 'cone' ? g.fz * g.r * .6 : 0)), (g.r ? g.r * (g.tipo === 'cone' ? .9 : 1.6) : 3) * (e.chefe || e.sub ? 1 : .45), .45); if (typeof som === 'function') som('pesado', {intervalo:120}); }
          if (g.decal) g.decal.material.opacity = 0;
        }
      } else if (e.estado === 'atq'){
        if(e.sub && e.golpe?.tipo==='linha')a3PassoChifres(J,e,e.golpe);
        else if(e.golpe?.varre)a3ResolverArea(J,e,e.golpe);
        const R = !e.chefe && !e.sub && A3D_RITMO[e.tipo]; if (e.t > (R ? R.rec : .4)){ const ant = e.golpe; e.estado = 'andar'; e.cd = e.b.cd * (.75 + Math.random() * .5) / (e.fase >= 3 ? 1.35 : 1); a3dPose(e, false); e.golpe = null; e.decidiu = false;
        if (typeof a3dLoboRecuar === 'function') a3dLoboRecuar(e);
        /* v0.14: da 2ª fase em diante o Minotauro emenda uma segunda investida (65%, provisório) */
        if (R && R.combo && ant && !ant.encadeada && !(e.stun > 0) && e.vivo !== false && Math.random() < R.combo){ const dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz) || 1; if (d < e.b.alc + 1.5) a3dPreparar(J, e, dx / d, dz / d, true); }   /* v1.02: combo de 2 golpes */
        else if (e.sub && e.fase >= 2 && ant && ant.tipo === 'linha' && !ant.encadeada && e.stun <= 0 && Math.random() < .65){ const dx = H.x - e.x, dz = H.z - e.z, d = Math.hypot(dx, dz) || 1; a3dPreparar(J, e, dx / d, dz / d, true); } } }
      if (e.chefe || e.sub){ a3dFases(J, e); a3dPosturaTempo(J, e, dt); }
    }
    if(J.matilha)e.z=Math.max(J.matilha.z0+.5,Math.min(J.matilha.z1-.5,e.z));
    if (J.arenaFechada){ const A = J.arenaFechada; e.z = Math.max(A.z0 + .5, Math.min(A.z1 - .5, e.z)); }
    a3LimitarVia(a3dSeg(J,e.z),e,.4);
    if (typeof a3dColidirInimigo === 'function') a3dColidirInimigo(J, e);   /* juiz 1.50: muro/coluna tambem para inimigo comum */
    if(e.b.tita)a3SolPasso(J,e,dt);
    e.y = a3dChao(J, e.z);
    a3dVisualInimigo(J, e, dt);
  }
  for (let i = J.inimigos.length - 1; i >= 0; i--){ const e = J.inimigos[i]; if (e.estado === 'morto' && e.t > (e.b.tita && typeof A3_SOL_FIM === 'object' ? A3_SOL_FIM.some + .2 : e.m3 && e.m3.viva ? (e.m3.jeito ? a3BxFim(e) : A3_HI.morte.fim) : e.chefe ? 2.25 : 1.05)){ J.cena.remove(e.sp); J.cena.remove(e.sombra); e.sp.material.dispose(); e.sombra.geometry.dispose(); e.sombra.material.dispose(); if (e.m3) a3dCorpo3DRemover(J, e); if (e.aura){ J.cena.remove(e.aura); e.aura.geometry.dispose(); e.aura.material.dispose(); } if (e.hpEl) e.hpEl.remove(); J.inimigos.splice(i, 1); } }
}
/* corpo "vivo" das cartas pintadas: passo, respiração, preparação (recua), ataque (avança), reação ao golpe,
   atordoado (cambaleia), rugido do chefe e queda ao morrer (tomba, vira cinza e some). Tudo procedural. */
/* v0.24 (pedido: movimento menos "duro"): inclinação e esticamento dos monstros passam por uma MOLA — o tranco de preparar,
   golpear e levar golpe balança e volta (passa um pouco do ponto), em vez de trocar de pose num quadro. w = rapidez (1/s),
   ze = amortecimento (menor = balança mais). Valores de ajuste visual. */
const A3D_MOLA_MOB = {w:26, ze:.5, passos:240};
function a3dMolaMob(e, dt, rot, sx, sy){
  const m = e.mm || (e.mm = {r:rot, vr:0, x:sx, vx:0, y:sy, vy:0});
  if (!(dt > 0)) return m;
  const w = A3D_MOLA_MOB.w, k = w * w, c = 2 * A3D_MOLA_MOB.ze * w, n = Math.max(1, Math.ceil(dt * A3D_MOLA_MOB.passos)), h = Math.min(dt, .1) / n;
  for (let i = 0; i < n; i++){
    m.vr += (k * (rot - m.r) - c * m.vr) * h; m.r += m.vr * h;
    m.vx += (k * (sx - m.x) - c * m.vx) * h; m.x += m.vx * h;
    m.vy += (k * (sy - m.y) - c * m.vy) * h; m.y += m.vy * h;
  }
  return m;
}
/* v0.25: PISADA DE GIGANTE (chefe, subchefe, ciclope: 3,2 m ou mais) — a passada fica mais lenta (raiz da altura) e
   cada pata que pousa levanta poeira, dá um baque grave e treme a câmera conforme a distância do líder (perto treme
   mais; longe, só a poeira). Valores visuais. */
const A3D_PISADA_GIG = {desde:3.2, ref:1.8, tremor:.16, raio:16, poeira:7, forca:.35, som:.35};
function a3dPisadaGigante(J, e, pe){
  const P = A3D_PISADA_GIG, A = e.b.alt, rosto = e.rosto || 1, d = Math.hypot(J.h.x - e.x, J.h.z - e.z);
  const k = Math.max(0, 1 - d / P.raio) * Math.min(1, A / 6);
  const px = e.x + rosto * (pe ? .22 : -.22) * A * (e.asp || .8);   /* a pata da frente ou a de trás (para onde ele olha) */
  a3dPoeira(J, px, e.z + (pe ? .2 : -.2), P.poeira, P.forca, {tam:.45 + .13 * A, op:.85, sobe:.45, dur:1.2, cor:0x806c58});
  if(e.b.colossal && k>.08 && !J.sutil){
    a3dOnda(J,px,e.z,0xbe9254,3.5,.42);
    a3dTremor(J,.32*k);
  }
  e.pisou = (e.pisou || 0) + 1;
  if (k > .03){ a3dTremor(J, P.tremor * k); if (typeof som === 'function') som('pisada', {intervalo:110, vol:P.som + (1 - P.som) * k}); }
}
/* v1.29: o monstro tapa o herói? Mais perto da câmera que ele e com o corpo projetado por cima do peito dele (em NDC). */
const A3D_TAPA = {comum:.5, grande:.6, vel:6, folga:.06};   /* v1.30: com .78 o ciclope atrás do herói sumia (pesquisas/ascensao/s2-05); o anel já mostra o herói */
const A3D_BARRA = {topo:64, raio:6};   /* v1.29: px abaixo do HUD; raio da placa do alvo (m) */
const A3D_NUM_ALVO = {acima:44};   /* v1.32: px acima da barra do alvo onde o número nasce (o nome ocupa de 14 a 25 px) */
function a3dTapaHeroi(J, e, H, A){
  const c = J.cam.position, dE = Math.hypot(e.x - c.x, e.z - c.z), dH = Math.hypot(H.x - c.x, H.z - c.z);
  if (!(dE < dH - .3)) return false;
  const v = J.vTapa || (J.vTapa = new THREE.Vector3()), w = J.vTapa2 || (J.vTapa2 = new THREE.Vector3());
  v.set(H.x, H.y + 1, H.z).project(J.cam); w.set(e.x, e.y + A * .5, e.z).project(J.cam);
  const f = 1 / Math.tan(J.cam.fov * Math.PI / 360), mh = A * .5 * f / Math.max(.5, dE), mw = mh * (e.asp || .8) / (J.cam.aspect || 1);
  return Math.abs(v.x - w.x) < mw + A3D_TAPA.folga && Math.abs(v.y - w.y) < mh + A3D_TAPA.folga;
}
function a3dVisualInimigo(J, e, dt){
  const H = J.h, Al = e.alvo && !e.alvo.caido ? e.alvo : H, peso = e.chefe || e.sub ? .45 : 1, A = e.b.alt;
  /* vira para o alvo (com folga, para não ficar trocando de lado) */
  const lado = (Al.x - e.x) * (J.cam.position.z < e.z ? -1 : 1);
  if (e.estado !== 'morto' && Math.abs(Al.x - e.x) > .35){ const r = lado < 0 ? -1 : 1; if (r !== e.rosto){ e.rosto = r; a3dPose(e, e.poseAtk); } }
  const rosto = e.rosto || 1;
  const dx=e.x-(e.px??e.x), dz=e.z-(e.pz??e.z);
  const distancia=Math.hypot(dx,dz), vel=dt>0?distancia/dt:0;
  e.px=e.x; e.pz=e.z;
  const marcha=e.m3?.gesto && !e.voa && e.tipo!=='gorgona';
  let rot = 0, sx = 1, sy = 1 + .018 * Math.sin(J.tempo * 2.2 + e.x * 3), alt = 0, tremor = 0;   /* tremor: fica fora da mola (aviso nítido) */
  if (e.estado === 'andar' && vel > (marcha?.06:.4) && vel < 12 && !(e.m3?.gesto && e.stun>0)){
    const G = A3D_PISADA_GIG, gig = A >= G.desde && !e.voa, p0 = e.passo || 0;
    if(marcha){
      // Um meio ciclo por passada. A fase não avança em teletransportes ou durante o stun.
      const M=e.m3;
      M.rumoPasso.set(dx/distancia,dz/distancia);
      const largura=e.tipo==='lobo'?.56:e.b.pesado?.32:.36;
      e.passo=p0+Math.PI*distancia/(largura*A);
    }else e.passo = p0 + dt * (7 + vel * 1.2) * (gig ? Math.sqrt(G.ref / A)*(e.b.colossal?.69:1) : 1);   /* v0.25: gigante dá passos mais lentos e largos */
    alt += Math.abs(Math.sin(e.passo)) * (marcha ? (e.m3.rig?.012:0) : e.m3 ? .024 : .09) * A * peso; rot += Math.sin(e.passo) * .05 * peso;
    if (gig && !e.m3?.viva && Math.floor(e.passo / Math.PI) !== Math.floor(p0 / Math.PI)) a3dPisadaGigante(J, e, Math.floor(e.passo / Math.PI) % 2); }
  if (e.estado === 'prep' && e.golpe){ const k = Math.min(1, e.t / e.golpe.prep); rot += rosto * .14 * k * peso; sx *= 1 + .05 * k; sy *= 1 - .045 * k; if (k > .7) tremor += Math.sin(e.t * 60) * .02; }
  if (e.estado === 'atq'){ const f = Math.sin(Math.min(1, e.t / .16) * Math.PI); rot -= rosto * .24 * f * peso; sx *= 1 + .08 * f; sy *= 1 - .03 * f; }
  if (e.reage > 0){ e.reage = Math.max(0, e.reage - dt * (e.b.colossal?3.1:5)); const r = Math.min(1, e.reage); rot += rosto * .3 * r * peso; sx *= 1 + .12 * r * peso; sy *= 1 - .1 * r * peso; }
  else if (e.stun > 0 && e.estado !== 'morto') rot += Math.sin(J.tempo * 13 + e.x) * .07 * peso;
  if (e.ruge > 0){ e.ruge -= dt; const k = 1 - e.ruge / 1.3; rot += rosto * .12 * Math.sin(Math.min(1, k * 1.6) * Math.PI); const p = 1 + .06 * Math.max(0, Math.sin(k * Math.PI * 5)); sx *= p; sy *= p; }
  let cor = 1, op = e.entra > 0 ? 1 - Math.max(0, e.entra) / .5 : 1;
  if (e.estado === 'morto' && !e.cinzas && e.t > (e.m3?.viva ? e.cinzaT ? e.cinzaT + .15 : a3BxFim(e) * .55 : .5) && !e.chefe){ e.cinzas = true; a3dCinzas(J, e); }
  let brasaM = 0;
  if (e.estado === 'morto' && e.chefe){   /* v0.23.1: o chefe agoniza (treme e acende por dentro), explode em brasas de ouro e o templo se purifica */
    const ag = Math.min(1, e.t / A3D_MORTE_CHEFE.agonia), q = Math.min(1, Math.max(0, (e.t - A3D_MORTE_CHEFE.agonia) / .6));
    tremor = e.t < A3D_MORTE_CHEFE.agonia ? Math.sin(e.t * 41) * .06 * (1 - ag * .4) : 0; rot = rosto * 1.25 * q * q; sx *= 1 + .05 * ag * (1 - q); sy *= 1 - .07 * ag - .05 * q;
    cor = q > 0 ? .28 + 1.62 * (1 - q) * (1 - q) : 1 + .9 * ag; brasaM = q > 0 ? 1 - q : ag;
    op = e.t < 1.4 ? 1 : Math.max(0, 1 - (e.t - 1.4) / .8);
    const viva = e.m3 && e.m3.viva; if (viva) op = 1;   /* v1.50: a Hidra cai cabeça por cabeça antes de virar cinza; os outros chefes tombam primeiro */
    if (!e.explodiu && e.t >= (viva ? (viva === a3HidraViva ? A3_HI.morte.some : 1.45) : A3D_MORTE_CHEFE.agonia)) a3dMorteChefe(J, e);
    if (!e.cinza && !viva && e.t > 1.2){ e.cinza = true; a3dPoeira(J, e.x, e.z, 12, .8, {cor:0x2b2326, sobe:1.8}); } }
  else if (e.estado === 'morto'){ const k = Math.min(1, e.t / .38); rot = rosto * 1.45 * k * k; sy *= 1 - .08 * k; cor = 1 - .72 * Math.min(1, e.t / .5); op = e.t < .55 ? 1 : Math.max(0, 1 - (e.t - .55) / .45);
    if (e.m3?.viva) op = 1;
    if (!e.cinza && e.t > (e.m3?.viva ? e.cinzaT ? e.cinzaT + .2 : a3BxFim(e) * .6 : .42)){ e.cinza = true; a3dPoeira(J, e.x, e.z, 8, .45, {cor:0x2b2326, sobe:1.6}); } }
  if(e.vooCombo)a3Suspensao(J,e,dt);
  else e.altSalto = e.estado === 'prep' ? (e.altSalto || 0) : Math.max(0, (e.altSalto || 0) - dt * 8);
  let voo = e.voa ? 1.2 + Math.sin(J.tempo * 3 + e.x) * .15 : 0;
  /* v0.14: surgir — os de chão sobem de dentro do piso (o mármore esconde o que ainda está embaixo); a harpia desce do alto */
  if (e.entra > 0){ const q = Math.min(1, e.entra / .5); if (e.voa) voo += q * q * 4; else alt -= q * q * A * 1.05;
    if (!e.surgiu && q < 1){ e.surgiu = true; if (!e.voa) a3dPoeira(J, e.x, e.z, e.chefe || e.sub ? 12 : 6, e.chefe || e.sub ? .9 : .45, {cor:0x2b2326, sobe:1.3}); } }
  if (e.voa && e.estado === 'prep' && e.golpe && e.golpe.sobe){
    const p=e.golpe.prep;
    voo+=.9*THREE.MathUtils.smoothstep(e.t,0,p*.62)*(1-THREE.MathUtils.smoothstep(e.t,p-.17,p));
    voo-=.62*THREE.MathUtils.smoothstep(e.t,p-.2,p);
  } else if (e.voa && e.estado === 'atq' && e.golpe && e.golpe.sobe) voo-=.62*(1-THREE.MathUtils.smoothstep(e.t,.08,.42));   /* v1.50: as garras chegam no peito do herói */
  if (e.quebra > 0){ sy *= .9; rot += Math.sin(J.tempo * 7) * .06; }
  const mm = a3dMolaMob(e, dt, rot, sx, sy); rot = mm.r + tremor; sx = mm.x; sy = mm.y;   /* v0.24: o corpo balança em vez de pular de pose */
  e.sp.position.set(e.x, e.y + voo + alt + e.altSalto, e.z); e.sombra.position.set(e.x, e.y + .02, e.z);
  const sh = 1 / (1 + ((e.altSalto || 0) + voo) * .25); e.sombra.scale.set(1.12 * sh, .82 * sh, 1);
  /* v0.14: quem fica entre a câmera e o Hades (e perto dele na tela) fica semitransparente, para o Hades não sumir no meio do bando.
     v1.29: o teste é feito na TELA (o corpo projetado cobre o peito do herói), em qualquer distância, e os gigantes somem mais
     (em pé, atrás da Hidra, o Hades sumia por completo: pesquisas/ascensao/r-12). */
  const tapa = e.estado !== 'morto' && !e.b.tita && a3dTapaHeroi(J, e, H, A);
  e.tapa = tapa ? Math.min(1, (e.tapa || 0) + dt * A3D_TAPA.vel) : Math.max(0, (e.tapa || 0) - dt * A3D_TAPA.vel);
  op *= 1 - (A >= A3D_PISADA_GIG.desde ? A3D_TAPA.grande : A3D_TAPA.comum) * (e.tapa || 0);
  e.sp.scale.set(A * e.asp * sx, A * sy, 1); e.sp.material.rotation = rot; e.sp.material.opacity = op; e.sombra.material.opacity = .5 * Math.max(0, Math.min(1, op)) / (1 + voo * .35);
  /* cor: lampejo do acerto, vermelho na preparação, rugido pulsando, cinza ao morrer */
  let r = cor, g = cor * .97, b = cor * .98;
  if (e.elite){ r *= 1.1; b *= .82;
    if (e.aura){ e.aura.position.set(e.x, e.y + .05, e.z); e.aura.material.opacity = e.estado === 'morto' ? Math.max(0, .5 - e.t) : (.55 + .2 * Math.sin(J.tempo * 4 + e.x)) * Math.max(0, Math.min(1, op)); e.aura.rotation.z += dt * .6; } }
  if (e.estado === 'prep'){ r *= 1.25; g *= .85; b *= .8; }
  if (e.ruge > 0){ const p = .5 + .5 * Math.sin(J.tempo * 20); r *= 1 + .5 * p; g *= 1 - .25 * p; b *= 1 - .3 * p; }
  if (e.flash > 0){ e.flash = Math.max(0, e.flash - dt * 7); if(e.m3?.gesto){   /* C3PO B6: pico com teto, sai mais rápido */
      const luz=e.flash*e.flash;
      r+=luz*.85;g+=luz*.64;b+=luz*.43;
    }else{r += e.flash * 1.4; g -= e.flash * .3; b -= e.flash * .3;} }
  if (e.arm > 0){ e.arm = Math.max(0, e.arm - dt * A3D_ARMADURA.decai); const q = e.arm * e.arm; r += q * 1.2; g += q * .9; b += q * .25; }   /* v1.42: lampejo dourado da armadura */
  if (brasaM > 0){ g *= 1 - .28 * brasaM; b *= 1 - .55 * brasaM; }   /* brasa por dentro (morte do chefe) */
  e.sp.material.color.setRGB(r, g, b);
  if(e.b.tita)a3SolVisual(J,e,op);
  if (e.m3) a3dCorpo3DPasso(J, e, dt, rot, sx, sy, op, r, g, b);
}
/* v0.23.1: a morte do chefe. Agonia (treme e acende como brasa), depois o corpo explode em faíscas e brasas de ouro,
   uma onda dourada corre pelo piso e o templo se purifica. Tempos em segundos do jogo (a câmera lenta do golpe final os estica). */
const A3D_MORTE_CHEFE = {agonia:.75, faiscas:44, onda:11};
function a3dMorteChefe(J, e){
  e.explodiu = true; const c = new THREE.Vector3(e.x, e.y + e.b.alt * .5, e.z);
  a3dFaiscas(J, c, A3D_MORTE_CHEFE.faiscas, 0xffe09a, 1.9);
  a3dOnda(J, e.x, e.z, 0xffe6a8, A3D_MORTE_CHEFE.onda, 1.1); a3dOnda(J, e.x, e.z, 0xffb060, A3D_MORTE_CHEFE.onda * .55, .8);
  a3dFx(J, 'vfx/hades-impacto', null, c, e.b.alt * 1.8, .6);
  e.cinzas = true; a3dCinzas(J, e, 0xffd27a);
  a3dTremor(J, .45);
  if (J.templo && J.templo.vence == null && !J.inimigos.some(x => x.vivo)) a3dTemploPurificar(J);   /* com lobos invocados vivos, espera o fim (a3dFim) */
}
function a3dTemploPurificar(J){ J.templo.vence = 0; if (typeof som === 'function') som('purifica', {intervalo:0}); }
/* onda de choque no chão (rugido do chefe, aterrissagem do salto) */
function a3dOnda(J, x, z, cor, raio, dur){
  { const G = typeof g3 === 'function' && g3(J); if (G){ g3Chao(J, 'onda', g3Cor(G, cor), x, z, raio * 1.08, dur * 1.25); return; } }   /* v1.50: crista de ar e pó no lote do chão */
  J.geoOnda = J.geoOnda || new THREE.RingGeometry(.86, 1, 64);   /* C3PO A10: uma geometria unitária p/ todas as ondas */
  const m = new THREE.Mesh(J.geoOnda, new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:.7, depthWrite:false, side:THREE.DoubleSide}));
  m.rotation.x = -Math.PI / 2; m.position.set(x, a3dChao(J, z) + .06, z); m.scale.setScalar(.3); J.cena.add(m);
  J.efeitos.push({o:m, t:0, dur, onda:true, raio, geoCompartilhada:true});
}
/* v0.22.1: ENTRADA DO CHEFE como cena de cinema — faixas pretas em cima e embaixo, a câmera vai até ele enquanto ele
   sobe do chão e depois volta para o herói. Ninguém ataca durante a cena (a recarga dos golpes de todos é adiada);
   o herói continua livre para andar. */
function a3dIntroChefe(J, c, dur){
  if (!c) return;
  J.intro = {e:c, t:0, dur}; for (const e of J.inimigos) if (e.vivo) e.cd = Math.max(e.cd || 0, dur + .3);
  c.entra = Math.max(c.entra || 0, dur * .42);   /* emerge no meio da cena, quando a câmera já chegou */
  J.ov.classList.add('cinema');
}
/* alma verde-água que sai do inimigo derrotado e voa até o Hades (senhor dos mortos) */
/* v1.29: saque no chão — a elite derrubada espalha dracmas de bronze que quicam e, depois de um instante, voam para o líder com
   um tilintar. É só a imagem do bônus que a3dFim já paga (300 + 120 por faixa do templo); a economia não muda. */
const A3D_SAQUE = {n:6, espera:.55, voo:.35, cor:0xffffff, tam:.5, piso:.12};   /* v1.30: a cor vem da textura da moeda */
function a3dTexMoeda(J){ if (J.texMoeda) return J.texMoeda; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const gr = x.createRadialGradient(12, 11, 1, 16, 16, 14); gr.addColorStop(0, '#fff2c0'); gr.addColorStop(.45, '#e2a840'); gr.addColorStop(1, '#7a4c14');
  x.fillStyle = gr; x.beginPath(); x.arc(16, 16, 14, 0, Math.PI * 2); x.fill(); x.lineWidth = 2; x.strokeStyle = '#3e240a'; x.stroke();
  x.strokeStyle = 'rgba(255,236,180,.85)'; x.lineWidth = 1; x.beginPath(); x.arc(16, 16, 9, 0, Math.PI * 2); x.stroke();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return J.texMoeda = t; }
function a3dSaque(J, e){
  if (!J.texFaisca) a3dFaiscas(J, new THREE.Vector3(), 0);
  const y = a3dChao(J, e.z), S2 = A3D_SAQUE;
  for (let i = 0; i < S2.n; i++){
    const a = i / S2.n * Math.PI * 2 + Math.random() * .6, v = 1.6 + Math.random() * 1.4;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:a3dTexMoeda(J), color:S2.cor, transparent:true, depthWrite:false}));
    sp.scale.set(S2.tam, S2.tam, 1); sp.position.set(e.x, y + .6, e.z); J.cena.add(sp);
    J.efeitos.push({o:sp, t:0, dur:S2.espera + S2.voo + i * .04, saque:true, piso:y, atraso:i * .04, alvo:new THREE.Vector3(), vel:new THREE.Vector3(Math.cos(a) * v, 3.2 + Math.random() * 1.5, Math.sin(a) * v)});
  }
  a3dNum(J, new THREE.Vector3(e.x, e.y + e.b.alt + .4, e.z), '+' + fmt(300 + 120 * Math.min(J.nivel, 24)) + ' dracmas', 'saque');
}
function a3dAlma(J, de){
  if (typeof g3 === 'function' && g3(J)){   /* v1.50: a energia do caído corre até o líder como fagulhas, sem bola de luz */
    let resto = 0; J.efeitos.push({o:new THREE.Object3D(), t:0, dur:.8, g3:(f, k, dt) => { const H = J.h, q = Math.min(1, k), u = 1 - q, x = u * u * de.x + 2 * u * q * de.x + q * q * H.x, y = u * u * de.y + 2 * u * q * (de.y + 2.2) + q * q * (H.y + 1.3), z = u * u * de.z + 2 * u * q * de.z + q * q * H.z;
      resto += dt; while (resto > .02){ resto -= .02; g3P(J.g3, 'brasa', g3Nome(H), x, y, z, {v:[(Math.random() - .5) * .7, (Math.random() - .3) * .7, (Math.random() - .5) * .7], tam:.17 - .05 * q, dur:.32, freio:2}); } if (q >= 1 && H.aura) H.auraBrilho = 1; }}); return; }
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);   /* cria a textura macia */
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:J.texPoeira, color:0xf0c890, transparent:true, opacity:1, depthWrite:false}));   /* mistura normal: somada, ficava branca sobre o mármore; v1.29: ouro pálido, como as cinzas (era verde-água) */
  sp.scale.set(.75, .75, 1); sp.position.copy(de); J.cena.add(sp);
  J.efeitos.push({o:sp, t:0, dur:.8, alma:true, de:de.clone()});
}
/* golpes sempre SINALIZADOS no chão (círculo, linha de investida ou cone de fogo) */
function a3dPreparar(J, e, fx, fz, encadeia){
  const b = e.b, H = e.alvo && !e.alvo.caido ? e.alvo : J.h; e.estado = 'prep'; e.t = 0; e.decidiu = false; e.salto = null;
  let g;
  if(e.chefe && e.tipo!=='quimera') g=a3AtaqueGuardiao(J,e,H,fx,fz);
  else if (e.chefe){
    const op = e.fase === 1 ? ['garras', 'cone'] : e.fase === 2 ? ['garras', 'cone', 'salto', 'brasas'] : ['cone', 'salto', 'aneis', 'brasas'];
    const k = op[Math.floor(Math.random() * op.length)];
    if (k === 'garras') g = {tipo:'cone', x:e.x, z:e.z, fx, fz, r:b.alc + .8, ang:1.6, mult:1.2, prep:b.prep};
    if (k === 'cone') g = {tipo:'cone', x:e.x, z:e.z, fx, fz, r:b.alc + 3.5, ang:.9, mult:1.6, prep:b.prep * 1.2, forte:true, cor:'#ff7a2a'};
    if (k === 'salto') g = {tipo:'circulo', x:H.x, z:H.z, r:3.8, mult:2, prep:b.prep * 1.4, forte:true, salto:true, altSalto:4.6};
    if (k === 'aneis') g = {tipo:'circulo', x:e.x, z:e.z, r:7.4, mult:1.5, prep:b.prep * 1.3, forte:true, cor:'#ff5a2a'};
    if (k === 'brasas') g = {tipo:'chuva', x:e.x, z:e.z, fx, fz, n:e.fase >= 3 ? 7 : 5, mult:1.1, prep:b.prep * .8};   /* cospe brasas para o alto: cada uma cai na sua marca */
  } else if (e.sub && encadeia){   /* investida encadeada: mais curta de preparar, sai na direção nova do Hades */
    g = {tipo:'linha', x:e.x, z:e.z, fx, fz, comp:9.5, larg:1.5, mult:1.4, prep:b.prep * .62, forte:true, encadeada:true};
  } else if (e.sub){
    if(Math.random()<.5)g={tipo:'linha',x:e.x,z:e.z,fx,fz,comp:9.5,larg:1.5,mult:1.6,prep:b.prep*1.2,forte:true};
    else{
      const i=e.corpoACorpo||0;
      e.corpoACorpo=(i+1)%3;
      const base={x:e.x,z:e.z,fx,fz,prep:b.prep,forte:true};
      if(i===1)g={...base,tipo:'cone',machado:'lateral',r:4.1,ang:2.15,mult:1.3,prep:b.prep*.9,corDecal:0xe79840};
      else if(i===2)g={...base,tipo:'circulo',pisao:true,r:3.75,mult:1.35,prep:b.prep*1.18};
      else g={...base,tipo:'circulo',machado:'alto',x:e.x+fx*2.3,z:e.z+fz*2.3,r:3.1,mult:1.5};
    }
  } else { g = (!encadeia&&!e.revidar&&a3Ritual(J,e)) || a3dGolpeMob(J, e, fx, fz, Math.hypot(H.x - e.x, H.z - e.z));
    if (encadeia){ g.encadeada = true; g.prep *= .6; }   /* v1.02: o 2º golpe do combo sai mais rápido */ }
  if(e.revidar){
    e.revidar=false;
    g.revide=true;e.firme=Math.max(e.firme||0,g.prep+.06);
  }
  e.golpe = g;
  /* v1.29: golpe pesado avisa no CORPO e no SOM antes do chão (pesquisas MH Wilds e Priston: estrela de luz na arma) */
  if (!J.sutil && (g.forte || e.elite || e.chefe || e.sub) && g.tipo !== 'curar' && g.tipo !== 'invocar'){
    a3dFx(J, 'vfx/hades-impacto', '#ffd27a', new THREE.Vector3(e.x - (e.rosto || 1) * b.alt * .16, e.y + b.alt * .84, e.z), Math.min(2.4, .55 + b.alt * .28), .24, {cresce:1.7});
    if (typeof som === 'function') som('preparo', {intervalo:220, vol:e.chefe || e.sub ? 1 : .7}); }
  const cor = g.corDecal || 0xff3d39;
  if(g.tipo==='curar'||g.tipo==='invocar'){
    g.carga=a3dCarga(J,e,g.corDecal);
    g.mira=a3dDecal(J,g.x,g.z,1,g.corDecal,g.prep,{});
    a3dNum(J,new THREE.Vector3(e.x,e.y+b.alt,e.z),g.rotulo||(g.tipo==='curar'?'Cura':'Invocação'),'');
  }
  else if (g.tipo === 'orbe'){ g.carga = a3dCarga(J, e); g.mira = a3dDecal(J, H.x, H.z, .95, 0x9a88ff, g.prep, {}); }   /* v1.04: anel no chão marca quem o orbe vai perseguir */
  else if (g.tipo === 'chuva') g.carga = a3dCarga(J, e, g.padrao?g.corDecal:g.veneno?0x83ee45:0xff7a2a);
  else if (g.tipo === 'circulo') g.decal = a3dDecal(J, g.x, g.z, g.r, cor, g.prep, {});
  else if (g.tipo === 'cone') g.decal = a3dDecal(J, g.x, g.z, g.r, cor, g.prep, {cone:g.ang, rot:Math.atan2(g.fz, g.fx) * -1});
  else { const m = new THREE.Mesh(new THREE.PlaneGeometry(g.larg * 2, g.comp), new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide}));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(g.fx, g.fz) * -1 + Math.PI; m.position.set(g.x + g.fx * g.comp / 2, a3dChao(J, g.z) + .05, g.z + g.fz * g.comp / 2); J.cena.add(m);
    /* C3PO B1: linha no padrão do círculo — borda escura atrás e faixa central que carrega */
    const borda = new THREE.Mesh(new THREE.PlaneGeometry(g.larg * 2 * 1.18, g.comp * 1.02),
      new THREE.MeshBasicMaterial({color:0x140608, transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide}));
    borda.position.z = -.01; m.add(borda);
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(g.larg * 1.2, g.comp),
      new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:.12, depthWrite:false, side:THREE.DoubleSide}));
    faixa.position.z = .01; faixa.scale.y = .01; m.add(faixa);
    J.efeitos.push({o:m, t:0, dur:g.prep, decal:true, enche:true, relogio:faixa, contorno:borda, raio:g.comp, linha:true, geoPropria:true}); g.decal = m; }
  if (g.salto){ const dx = g.x - e.x, dz = g.z - e.z, d = Math.hypot(dx, dz) || 1, q = Math.max(0, d - Math.min(d * .5, a3dToque(e) * .72)) / d; e.salto = {x0:e.x, z0:e.z, x1:e.x + dx * q, z1:e.z + dz * q - .01, alt:g.altSalto}; }   /* v1.50: cai encostado no alvo, não dentro dele */
    /* o salto em arco acontece durante a preparação */
}
/* fases do chefe: a 70% e 35% ruge (invulnerável por instantes), muda os golpes e chama reforços */
/* v1.50: fala de um momento (js/core/som.js, falaDe); sem a gravação, silêncio */
function a3Voz(id, momento, o){ return typeof SOM === 'object' && !!SOM.falaDe && SOM.falaDe(id, momento, o); }
function a3dFases(J, e){
  const f = e.hp / e.max, alvo = f <= .35 ? 3 : f <= .7 ? 2 : 1;
  if (alvo > e.fase){ e.fase = alvo; e.invul = 1.4; e.stun = 1.2; e.ruge = 1.3; a3dTremor(J, .7); a3dOnda(J, e.x, e.z, 0xff4a2a, 9, .8); if (typeof SOM === 'object') SOM.ataque('monstro:' + (e.chefe ? e.tipo : 'minotauro'), 'especial');
    /* Frente D: o guardião fala na virada de fase (legenda), mantendo o aviso de fúria */
    const falaChefe = typeof a3FalaChefe === 'function' ? a3FalaChefe(e.tipo, alvo === 2 ? 'fase2' : 'fase3') : null;
    a3dAviso(falaChefe ? `<small>${e.b.nome} · ${alvo === 2 ? 'Fúria desperta!' : 'Último fôlego!'}</small>“${falaChefe}”` : `<small>${e.b.nome}</small>${alvo === 2 ? 'Fúria desperta!' : 'Último fôlego!'}`, falaChefe ? 2200 : 1600, 'chefe');
    if (e.chefe){ if (J.templo) J.templo.clarao = 1;   /* v0.23.1: as runas do templo dão um clarão */
      const ambF = typeof a3Ambiente === 'function' ? a3Ambiente(J) : null;   /* C3PO B2: fase intensifica o domínio, não pinta laranja fixo */
      J.faseLuz = {t:0, deSol:J.sol.color.clone(),
        paraSol:ambF ? new THREE.Color(ambF.luz).lerp(new THREE.Color(0xff6a4a), alvo === 2 ? .3 : .5) : new THREE.Color(alvo === 2 ? 0xff9a6a : 0xff6a4a),
        deFog:J.cena.fog.color.clone(),
        paraFog:ambF ? new THREE.Color(ambF.nevoa).lerp(new THREE.Color(0x4e2026), alvo === 2 ? .35 : .55) : new THREE.Color(alvo === 2 ? 0x4a2a36 : 0x4e2026)};
      if (J.entorno) J.entorno.fase(alvo);
      if (alvo === 2 && !e.b.tita && !e.b.finalDominio) ({gorgona:['sacerdote','esqueleto'],ciclope:['satiro','satiro'],automato:['hoplita','hoplita'],hidra:['harpia','harpia']}[e.tipo]||['lobo','lobo']).forEach((t, i) => { const s = J.arenaFechada; a3dCriarInimigo(J, t, (i ? 1 : -1) * 4, (s.z0 + s.z1) / 2 + 3); }); } }
}
/* roteiro: subir → fechar a arena → ondas → abrir → ... → chefe */
function a3dRoteiro(J,despertar=false){
  const H = J.h;
  if(J.travessia&&!despertar)return;
  if(!J.solar)a3CaminhoPasso(J);
  if (!J.arenaFechada){
    a3Matilha(J);
    if(J.matilha)return;
    const s = J.seg.find(s => s.t === 'arena' && !s.feita && H.z > s.z0 + 2.2);
    if (s){ J.arenaFechada = s; s.barreira.material.opacity = .0; J.barreiraAlvo = .35;   /* v0.22: com a textura de runas, a força vem do desenho */
      if (typeof a3dGrupoArena === 'function') a3dGrupoArena(J, s);   /* v0.21: quem ficou para trás entra junto */
      const cz = (s.z0 + s.z1) / 2, o = s.onda;
      a3dDica(J, 'esquiva');
      if (o.chefe){ const c = a3dCriarInimigo(J, a3Guardiao(J.nivel).tipo, 0, s.z1 - 4, {chefe:true}); J.chefeAtual = c; if(c.b.tita)a3SolAbrir(J,s,c);else a3dExibirSala(J); a3dIntroChefe(J, c, 2.4); a3dDica(J, 'postura'); $('a3Chefe').hidden = false; $('a3ChefeN').textContent = c.b.nome;
        if(c.b.tita){const aviso=$('a3Aviso');if(aviso)aviso.textContent='';}
        else { a3dAviso(`<small>Templo ${J.nivel}</small>${c.b.nome}`, 2200, 'chefe');
          /* Frente D: provocação do guardião e resposta do líder, em legenda, após o título */
          setTimeout(() => { if (!J.vivo || A3 !== J || J.acabou) return; const fc = typeof a3FalaChefe === 'function' && a3FalaChefe(c.tipo, 'entrada');
            if (fc) a3dAviso(`<small>${c.b.nome}</small>“${fc}”`, 2000, 'chefe');
            setTimeout(() => { if (J.vivo && A3 === J && !J.acabou && typeof a3Fala === 'function') a3Fala(J, J.h, 'chefe', {ms:2000}); }, 2100); }, 2300); }
        if (typeof SOM === 'object') SOM.ataque('monstro:'+c.tipo,'especial'); a3dTremor(J, .6); }
      else { if (o.sub){ const c = a3dCriarInimigo(J, 'minotauro', 0, s.z1 - 3, {sub:true}); J.chefeAtual = c; J.introPend = c; $('a3Chefe').hidden = false; $('a3ChefeN').textContent = A3D.subchefe.nome; a3dAviso(`<small>Subchefe</small>${A3D.subchefe.nome}`, 1800, 'chefe'); }
        if(!o.sub && o.mobs.length>=6) s.emboscada=o.mobs.slice(-2);
        const nEl = J.nivel >= 6 ? 2 : J.nivel >= 2 ? 1 : 0, elites = new Set();
        const vagas = o.mobs.map((_,i) => i);
        /* C3PO A11: elite pela seed do templo+arena — revanche estável, recorde comparável (mesma contagem/prêmio) */
        let seedEl = (J.nivel * 7919 + Math.round(cz * 10) + o.mobs.length * 131) >>> 0;
        const sorteioEl = () => { seedEl = (seedEl * 1664525 + 1013904223) >>> 0; return seedEl / 4294967296; };
        for (let i = 0; i < nEl && vagas.length; i++) elites.add(vagas.splice(Math.floor(sorteioEl() * vagas.length), 1)[0]);
        (s.emboscada ? o.mobs.slice(0,-2) : o.mobs).forEach((t, i) => { const e = a3dCriarInimigo(J, t, (i % 3 - 1) * 3.2, cz + 2 + Math.floor(i / 3) * 2.4, {elite:elites.has(i) || t === 'lepus'}); e.entra = .5 + i * .15; a3dDica(J, t); if (t === 'lepus'){ a3dAviso('<small>Elite do bando</small>Rei Lépus', 1900, 'chefe'); } if (e.elite) a3dDica(J, 'elite'); });
        if (o.sub){ a3dDica(J, 'postura'); a3dIntroChefe(J, J.introPend, 1.9); J.introPend = null; }   /* depois dos mobs: a cena adia a recarga de todos */
        if (!o.sub && !o.mobs.includes('lepus')) a3dAviso(`<small>${s.nome}</small>A arena se fechou!`, 1400); }
      if (typeof som === 'function') som('sombra');
    }
  } else if(J.arenaFechada.emboscada && J.inimigos.filter(e=>e.vivo).length<=2){
    const s=J.arenaFechada;
    s.emboscada.forEach((tipo,i)=>a3dCriarInimigo(J,tipo,(i?1:-1)*(s.meia-1.6),s.z1-2.1,{elite:J.nivel>5 && !i}));
    s.emboscada=null; a3dAviso('Reforços pelos flancos',1100,'chefe');
  } else if (!J.inimigos.some(e => e.vivo)){
    const s = J.arenaFechada; s.feita = true; J.atualizarMeta = true; J.arenaFechada = null; J.barreiraAlvo = 0; $('a3Chefe').hidden = true; J.chefeAtual = null;
    if (s.onda.chefe){ a3dFim(J, true); return; }
    if (typeof a3dGrupoLevantar === 'function') a3dGrupoLevantar(J);   /* v0.21: os caídos se levantam com 35% */
    /* v0.25: depois da última arena, a travessia (tela de carregamento) leva o grupo para dentro do templo do chefe */
    const sc = typeof a3dArenaChefeDepois === 'function' && a3dArenaChefeDepois(J, s);
    if (sc){J.finalLento=0;J.arenaQueda=s;a3dTravessia(J,sc);}
    else a3dAviso('Caminho livre — continue subindo', 1300, 'ok');
  }
}
/* v0.25: LASCAS do piso nos impactos pesados (queda do salto do chefe, golpes fortes dos gigantes): pedaços de mármore
   saltam, giram, quicam no chão e somem encolhendo. Uma forma e um material para todas; com "efeitos reduzidos", metade.
   Valores visuais. */
const A3D_LASCAS = {n:8, vel:5.5, sobe:6.5, tam:[.09, .24], dur:1.5, cor:0xcdbfa6, grav:16, quica:.35};
function a3dLascas(J, x, z, n = A3D_LASCAS.n, forca = 1){
  const P = A3D_LASCAS, g = a3dGeoPedra(J), m = J.matLasca || (J.matLasca = new THREE.MeshLambertMaterial({color:P.cor, flatShading:true})), ch = a3dChao(J, z);
  if (S.settings && S.settings.fxReduz) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++){
    const a = Math.random() * Math.PI * 2, v = P.vel * forca * (.45 + Math.random() * .7), r = P.tam[0] + Math.random() * (P.tam[1] - P.tam[0]);
    const o = new THREE.Mesh(g, m); o.position.set(x + Math.cos(a) * .6, ch + r, z + Math.sin(a) * .6); o.scale.setScalar(r / .62); o.rotation.set(Math.random() * 6, Math.random() * 6, 0);   /* v1.58: quem desenha é o lote (a3dLascasLote): uma chamada para todas */
    J.efeitos.push({o, t:0, dur:P.dur * (.8 + Math.random() * .4), lasca:true, comp:true, r, chao:ch,
      vel:new THREE.Vector3(Math.cos(a) * v, P.sobe * forca * (.6 + Math.random() * .6), Math.sin(a) * v), giro:new THREE.Vector3((Math.random() - .5) * 14, 0, (Math.random() - .5) * 14)});
  }
}
function a3dLascasLote(J){
  let L = J.loteLasca, n = 0; for (const f of J.efeitos) if (f.lasca){ if (!L){ L = J.loteLasca = new THREE.InstancedMesh(a3dGeoPedra(J), J.matLasca, 72); L.frustumCulled = false; L.name = 'Lascas'; J.cena.add(L); } if (n >= 72) break; f.o.updateMatrix(); L.setMatrixAt(n++, f.o.matrix); }
  if (L){ L.count = n; L.visible = n > 0; if (n) L.instanceMatrix.needsUpdate = true; }
}
function a3dLascaPasso(f, dt, k){
  const P = A3D_LASCAS, o = f.o; f.vel.y -= P.grav * dt; o.position.addScaledVector(f.vel, dt); o.rotation.x += f.giro.x * dt; o.rotation.z += f.giro.z * dt;
  if (o.position.y < f.chao + f.r){ o.position.y = f.chao + f.r; if (f.vel.y < 0){ f.vel.y *= -P.quica; f.vel.x *= .6; f.vel.z *= .6; f.giro.multiplyScalar(.6); } }
  o.scale.setScalar(Math.max(.001, f.r / .62 * (k < .75 ? 1 : 1 - (k - .75) / .25)));   /* opaca: some encolhendo */
}
function a3dEfeitos(J, dt){
  a3PassoSelo(J,dt);
  a3NuvemPasso(J,dt); a3BrasasPasso(J, dt); if (J.g3 && typeof g3Passo === 'function') g3Passo(J, dt);
  for (let i = J.efeitos.length - 1; i >= 0; i--){
    const f = J.efeitos[i]; f.t += f.enche || f.carga ? (J.dtInim || 0) : dt; const k = f.t / f.dur;
    if(f.g3) f.g3(f,k,dt);
    else if(f.ascende){
      const h=f.ascende,t=Math.min(1,k),r=1+.42*t**5;
      f.o.position.set(h.x,h.y+.04,h.z);
      f.o.rotation.y=f.rot*t;
      f.o.scale.set(r,.2+.88*Math.sin(t*1.86),r);
      f.o.material.opacity=(h===J.h?.64:.32)*Math.min(1,t*6,(1-t)*5);
    }
    else if(f.rastroMob) f.o.material.opacity=.74*Math.max(0,1-k);
    else if(f.raios){
      f.o.scale.setScalar(f.raios*(.28+Math.sqrt(k)));
      f.o.material.opacity=Math.max(0,1-k*k);
    }
    else if (f.ressaca) a3QuebrarOnda(f,k);
    else if (f.centelhas){ f.o.scale.setScalar(.2+Math.sqrt(k)*1.45); f.o.material.opacity=Math.max(0,1-k); }
    else if (f.elos) a3MoverElos(f,k);
    else if (f.fita) a3MoverFita(f,k,dt);
    else if (f.lasca) a3dLascaPasso(f, dt, k);
    else if (f.decal){ f.o.material.opacity = f.enche ? .15 + .45 * Math.min(1, k) : .55 * (1 - k);
      if (f.relogio){ const q = Math.min(1, k);
        if (f.linha) f.relogio.scale.y = Math.max(.01, q); else f.relogio.scale.setScalar(Math.max(.01, f.raio * q));
        f.relogio.material.opacity = .12 + .3 * q * q; }
      if (f.contorno) f.contorno.material.opacity = f.enche ? Math.min(.85, .35 + f.o.material.opacity) : Math.min(.7, f.o.material.opacity * 1.2);   /* juiz 1.50: borda legivel desde o inicio do aviso, nao so no impacto */ }   /* v1.04: disco interno cresce até a borda no impacto (pesquisa Lost Ark) */
    else if (f.selo){ f.o.material.opacity = .58*(k < .2 ? k / .2 : 1 - (k - .2) / .8); f.o.rotation.z += dt * .8; f.o.scale.setScalar(.6 + .5 * Math.min(1, k * 2)); }
    else if (f.fantasma){ f.o.material.opacity = .35 * (1 - k); }
    else if (f.carga){ const q = Math.min(1, k), s = f.base * (.3 + .9 * q) * (1 + .08 * Math.sin(f.t * 40)); f.o.scale.set(s, s, 1); f.o.material.opacity = .3 + .7 * q; }
    else if (f.onda){ const q = Math.min(1, k), s = .3 + (f.raio - .3) * (1 - (1 - q) * (1 - q)); f.o.scale.setScalar(s); f.o.material.opacity = .7 * (1 - q); }
    else if (f.saque){ const S2 = A3D_SAQUE, H = J.h, q = (f.t - S2.espera - f.atraso) / S2.voo;
      if (q <= 0){ f.vel.y -= 14 * dt; f.o.position.addScaledVector(f.vel, dt); if (f.o.position.y < f.piso + S2.piso){ f.o.position.y = f.piso + S2.piso; f.vel.y = Math.abs(f.vel.y) * .35; f.vel.x *= .5; f.vel.z *= .5; } }
      else { f.alvo.set(H.x, H.y + 1.1, H.z); f.o.position.lerp(f.alvo, Math.min(1, q * q)); if (q >= 1 && !f.tiniu){ f.tiniu = true; if (typeof som === 'function') som('moeda', {intervalo:60, vol:.5}); } }
      f.o.scale.x = A3D_SAQUE.tam * (.25 + .75 * Math.abs(Math.cos(f.t * 9 + f.atraso * 20))); }
    else if (f.alma){ const q = Math.min(1, k), H = J.h, alvo = new THREE.Vector3(H.x, H.y + 1.3, H.z), c = f.de.clone().add(new THREE.Vector3(0, 2.2, 0)), u = 1 - q;
      f.o.position.set(u * u * f.de.x + 2 * u * q * c.x + q * q * alvo.x, u * u * f.de.y + 2 * u * q * c.y + q * q * alvo.y, u * u * f.de.z + 2 * u * q * c.z + q * q * alvo.z);
      const s = .75 * (1 - .45 * q) * (1 + .15 * Math.sin(f.t * 30)); f.o.scale.set(s, s, 1); f.o.material.opacity = q < .85 ? 1 : (1 - q) / .15;
      if (q >= 1 && J.h.aura) J.h.auraBrilho = 1; }
    else if (f.o.isSprite){ const s = f.base * (1 + (f.cresce - 1) * (f.poeira ? Math.sqrt(Math.min(1, k)) : k)); f.o.scale.set(s, s * f.prop, 1); f.o.material.rotation += f.gira * dt;
      f.o.material.opacity = (f.poeira ? .7 * (f.op || 1) : (f.intensidade ?? 1)) * (k < .3 ? 1 : 1 - (k - .3) / .7);
      if (f.vel){ if (f.grav) f.vel.y -= f.grav * dt; f.o.position.addScaledVector(f.vel, dt); f.vel.multiplyScalar(Math.pow(f.amort != null ? f.amort : .04, dt)); }
      if (f.flutua) f.o.position.y += f.flutua * dt; }
    if (k >= 1){ J.cena.remove(f.o); if (f.comp){ J.efeitos.splice(i, 1); continue; }   /* v0.25: lascas dividem forma e material */
      if (f.poolTiro){ const P = J.poolRastroTiro || (J.poolRastroTiro = []); if (P.length < 32) P.push(f.o); J.efeitos.splice(i, 1); continue; }   /* C3PO A10 */
      if (f.o.userData && f.o.userData.pool && a3dAoPool(J, f.o)){ J.efeitos.splice(i, 1); continue; }   /* v1.30: volta para a reserva */
      if (f.elos) f.o.dispose();
      if (f.fantasma && f.o.skeleton) f.o.skeleton.dispose();
      if (f.o.geometry && !f.fantasma && !f.o.isSprite && !f.geoCompartilhada) f.o.geometry.dispose();   /* sprites e onda dividem geometria */
      if (f.selo && f.o.material.map) f.o.material.map.dispose(); if (f.o.material) f.o.material.dispose();
      if (f.relogio){ f.relogio.material.dispose(); if (f.geoPropria) f.relogio.geometry.dispose(); }
      if (f.contorno){ f.contorno.material.dispose(); if (f.geoPropria) f.contorno.geometry.dispose(); }
      J.efeitos.splice(i, 1); }
  }
  a3dLascasLote(J);
  if (J.arenaFechada || J.barreiraAlvo != null) J.seg.forEach(s => { if (s.barreira){ const alvo = s === J.arenaFechada ? (J.barreiraAlvo || 0) : 0; s.barreira.material.opacity += (alvo - s.barreira.material.opacity) * Math.min(1, dt * 4); s.barreira.rotation.y += dt * .3;
      s.barreira.visible = s.barreira.material.opacity > .01 || alvo > 0; } });
  /* as 4 luzes seguem os braseiros mais próximos (reordena 4x por segundo; troca só o que mudou de lugar) */
  if (J.posFogos.length && (!J.fogosT || J.tempo - J.fogosT > .25)){ J.fogosT = J.tempo; const H = J.h;
    const perto = a3LuzesPerto(J,H);
    J.fogos.forEach(l => { if (!perto.some(p => p.equals(l.position))) l.position.set(0, -500, 0); });
    perto.forEach(p => { if (!J.fogos.some(l => l.position.equals(p))){ const livre = J.fogos.find(l => l.position.y < -400); if (livre) livre.position.copy(p); } }); }
  J.fogos.forEach((l, i) => { l.intensity = l.position.y < -400 ? 0 : 1.05 + Math.sin(J.tempo * 7 + i * 1.7) * .25 + Math.sin(J.tempo * 13.7 + i * 2.3) * .05; });   /* C3PO B8: soma de senos, sem sorteio por quadro */
}
/* v0.24: tremor contínuo. Antes era um sorteio novo a cada quadro: a 120 fps virava um chiado. Agora é uma soma de
   senos com frequências que não se repetem (sacode de verdade, igual em qualquer taxa de quadros), com um leve giro
   da câmera. Continua andando no congelamento do golpe (recebe o tempo real) e fica lento na câmera lenta. */
const A3D_TREMOR = {hz:[8.7, 14.3, 23.1], peso:[.55, .3, .15], amp:.55, giro:.045};
function a3dRuidoTremor(t, fase){ const F = A3D_TREMOR.hz, P = A3D_TREMOR.peso; let s = 0;
  for (let i = 0; i < F.length; i++) s += P[i] * Math.sin(t * F[i] * 6.2832 + fase * (i + 1)); return s; }
function a3dTremorCam(J, dt, tr){
  J.tremT = (J.tremT || 0) + (dt || 0);
  if (!(tr > .001)) return {x:0, y:0, giro:0};
  const t = J.tremT;
  return {x:a3dRuidoTremor(t, 0) * tr * A3D_TREMOR.amp, y:a3dRuidoTremor(t, 1.9) * tr * A3D_TREMOR.amp, giro:a3dRuidoTremor(t, 3.7) * tr * A3D_TREMOR.giro};
}
const A3D_CAM_SEGUE = {deitado:.55, retrato:1};
const A3D_CAM_GIGANTE = {raio:7, afasta:.08, afastaRet:.16, sobe:.35, sobeRet:.75};   /* v1.29: valores visuais */
const A3D_CAM_RET_MIRA = 1.6;   /* v1.30: em pé, na luta, a mira sobe e o herói desce de 56% para 68% da tela (pesquisas/ascensao/s2-04) */
/* v0.42: o cipreste pintado fica fora da escada, mas junto à boca da arena. Lutando rente ao muro, ele entrava
   entre a câmera e o herói e escondia a luta (templo 10, celular deitado). Só nesse corredor ele some. */
const A3D_CIPRESTE_VAO = {margem:.7, atras:.6, perto:2.5};
function a3dCiprestes(J){
  const L = J.ciprestes; if (!L || !J.cam) return;
  const c = J.cam.position, H = J.h, V = A3D_CIPRESTE_VAO;
  for (const sp of L){
    const dz = H.z - c.z, t = dz > .01 ? (sp.position.z - c.z) / dz : -1;
    let tapa = false;
    if (t > 0 && sp.position.z < H.z - V.atras){ const x = c.x + (H.x - c.x) * t; tapa = Math.abs(sp.position.x - x) < sp.scale.x / 2 + V.margem; }
    const frente = sp.position.z - c.z;
    if (frente > 0 && frente < V.perto && Math.abs(sp.position.x - c.x) < V.perto) tapa = true;   /* colado na lente */
    sp.visible = !tapa;
  }
}
/* v1.50: com a tela deitada a câmera olhava quase de cima e só se via o chão. Agora ela desce e o horizonte entra no quadro.
   ang: quanto ela sobe na luta (rad); mira: quanto o olhar sobe (m) andando / na luta; alt e dist: ajuste do plano base. */
const A3D_CAM_DEITADO = {ang:.11, mira:[1.25, 1.15], alt:-.75, dist:.1, fov:46};
/* v1.50: diante do titã a câmera desce, recua e olha para cima: heróis pequenos embaixo, o rosto dele inteiro acima. */
const A3D_CAM_TITA = {alt:4.5, dist:12.6, mira:4.75, miraRet:2.9, fov:52};
/* v1.50: sol de lado e um pouco à frente (recorta o contorno e alonga a sombra); de trás da câmera tudo ficava chapado */
const A3D_SOL = {x:-9, y:8.6, z:3.6, forca:2.1, ceu:1, contra:.6, area:12};
function a3dCamera(J, dt){
  const H = J.h, c = J.cam, ret = J.retrato;
  // Ângulo de combate também nas emboscadas. Histerese evita oscilar no limite de alcance.
  const comum=!J.solar && !J.chefeAtual && !J.intro && !J.acabou;
  const perto=comum && a3dMaisPerto(J,J.emLuta?11:8);
  J.emLuta=!!(comum && (J.arenaFechada || perto));
  const nivel=comum ? (J.emLuta?1:.23) : 0;
  J.vista=(J.vista||0)+(nivel-(J.vista||0))*(1-Math.exp(-dt*(J.emLuta?5:3)));
  const vista=J.solar||J.intro?0:J.vista;
  const pulso=1-.66*vista;
  const enfoque = J.arenaFechada || J.chefeAtual || H.estado==='esp' ? 0 : 1;
  J.trilho = (J.trilho ?? enfoque) + (enfoque - (J.trilho ?? enfoque)) * (1 - Math.exp(-dt*3));
  const especial = !J.sutil && H.estado === 'esp' ? Math.sin(Math.PI * Math.min(1,H.t/H.kit.esp.fim))*pulso : 0;
  // Suaviza a aproximação e limita a distância mínima quando a última baixa abre o portão.
  const impulso=J.sutil ? 0 : Math.min(1,J.camZoom||0)*pulso;
  J.lente=(J.lente||0)+(impulso-(J.lente||0))*(1-Math.exp(-dt*11));
  const zoom=1-.135*J.lente, dist=Math.max(ret ? 9.1 : 7.95, ((ret ? 11.5 : (J.chefeAtual?11.2:9.8+A3D_CAM_DEITADO.dist)) - J.trilho*(ret ? 1.44 : 2.1) - especial*.88) * zoom),
    alt = ((ret ? 4.2 : 2.4 + A3D_CAM_DEITADO.alt) - J.trilho*(ret ? .56 : .9) + especial*.75) * zoom;   /* aproxima sem perder o Hades do quadro */
  if (J.camZoom){ J.camZoom = Math.max(0, J.camZoom - dt * .8); }
  /* v0.42: em pé a tela é estreita; seguindo só 55% do lado, numa arena larga o Hades ia para a borda. */
  const segue = ret ? A3D_CAM_SEGUE.retrato : A3D_CAM_SEGUE.deitado;
  let fx = H.x * segue, fz = H.z, fy = H.y, afasta = 1;
  /* com chefe: a câmera continua no Hades, só inclina um pouco para o chefe e recua para caber os dois */
  if (J.chefeAtual && J.chefeAtual.vivo){ const C3 = J.chefeAtual, dx = C3.x - H.x, dz = C3.z - H.z, d = Math.hypot(dx, dz) || 1, k = Math.min(ret ? 1.4 : .8, d * .2);
    fz = H.z + dz / d * k; fx = (H.x + dx / d * k) * segue; afasta = ret ? 1.18 : 1.1;
    if(C3.b.colossal){afasta*=ret?1.19:1.24;fy+=.82;} }
  /* v1.29: gigante comum perto (ciclope, autômato, Rei Lépus, elites grandes): a câmera recua e sobe um pouco enquanto ele
     está a menos de 7 m (em pé a cabeça dele saía pela borda de cima e a clava cobria o Hades: pesquisas/ascensao/r-02, r-03) */
  let gig = 0;
  if (!J.chefeAtual) for (const e of J.inimigos){ if (!e.vivo || e.b.alt < A3D_PISADA_GIG.desde) continue; const d = Math.hypot(e.x - H.x, e.z - H.z); if (d < A3D_CAM_GIGANTE.raio) gig = Math.max(gig, Math.min(1, (A3D_CAM_GIGANTE.raio - d) / 3) * Math.min(1, e.b.alt / 4.4)); }
  J.gig = (J.gig || 0) + (gig - (J.gig || 0)) * (1 - Math.exp(-dt * 2.5));
  afasta *= 1 + J.gig * (ret ? A3D_CAM_GIGANTE.afastaRet : A3D_CAM_GIGANTE.afasta); fy += J.gig * (ret ? A3D_CAM_GIGANTE.sobeRet : A3D_CAM_GIGANTE.sobe);
  /* v0.22.1: entrada do chefe — o alvo da câmera vai até ele (ida rápida, pausa, volta) e aproxima um pouco */
  if (J.intro){ const I = J.intro; I.t += dt; const q = I.t / I.dur;
    if (q >= 1 || !I.e.vivo || J.acabou){ J.intro = null; J.ov.classList.remove('cinema'); }
    else { const w = Math.sin(Math.min(1, q * 2.2) * Math.PI / 2) * (q > .72 ? Math.max(0, (1 - q) / .28) : 1);
      fx += (I.e.x * .55 - fx) * w * .7; fz += (I.e.z - 3 - fz) * w * .7; afasta *= 1 - .14 * w; } }
  // Olhar adiante com amortecimento exponencial. Na arena, enquadra o centro do confronto.
  const via=a3dSeg(J,H.z);
  if(via.t==='via'){
    fx=H.x*.78+.22*a3Rumo(via,H.z+3);
    const abertura=a3Largura(via,H.z)-via.meia;
    fy+=.32+abertura*.08; afasta*=1.04+abertura*.044;
  }
  const curva=via.t==='via'&&!J.matilha?Math.atan2(a3Rumo(via,H.z+4)-a3Rumo(via,H.z-4),8):0;
  J.azimute=(J.azimute||0)+(curva*.77-(J.azimute||0))*(1-Math.exp(-dt*5.6));
  const revelar=via.final?Math.sin(Math.PI*(H.z-via.z0)/via.comp):0;
  J.aberturaPraca=(J.aberturaPraca||0)+(revelar-(J.aberturaPraca||0))*(1-Math.exp(-dt*5));
  const alvo=J.arenaFechada && !J.intro && a3dMaisPerto(J,9);
  if(alvo && !J.chefeAtual){
    fx+=Math.max(-1.15,Math.min(1.15,(alvo.x-H.x)*.21));
    fz+=Math.max(-1.65,Math.min(.65,(alvo.z-H.z)*.32));
  }
  const correndo=H.estado==='livre' ? Math.min(1,Math.hypot(H.vx,H.vz)/5) : 0;
  J.embalo=(J.embalo||0)+(correndo-(J.embalo||0))*(1-Math.exp(-dt*4));
  // A câmera desloca o ombro devagar para separar a silhueta do alvo lançado.
  const duelo=alvo && !J.chefeAtual && !J.sutil && H.estado==='golpe';
  const acima=duelo && alvo.vooCombo ? alvo.altSalto||0 : 0;
  J.duelo=(J.duelo||0)+((duelo?1:0)-(J.duelo||0))*(1-Math.exp(-dt*5));
  fy+=acima*.24;
  const ombro=J.sutil?0:pulso*(J.trilho*(ret ? .24 : .92)+J.duelo*(ret?.52:1.19));
  const mira=J.mira || (J.mira=new THREE.Vector3());
  mira.set(fx+(H.vx||0)*.065,fy+1.4,fz+2);
  if(!J.iniciouCam){J.camAlvo.copy(mira);J.iniciouCam=true;}
  else J.camAlvo.lerp(mira,1-Math.exp(-dt*6.8));
  const acao=J.sutil||J.chefeAtual?0:(J.batida||0);
  J.batida=(J.batida||0)*Math.exp(-dt*10);
  const fov=(ret?62:J.solar?A3D_CAM_TITA.fov:A3D_CAM_DEITADO.fov)+(J.sutil?0:(J.embalo*3.1-especial*2.2-acao*3.4)*pulso);
  if(Math.abs(c.fov-fov)>.04){c.fov=fov;c.updateProjectionMatrix();}
  const tr = J.tremor; J.tremor *= Math.pow(.01, dt);
  J.afasta = (J.afasta || 1) + (afasta - (J.afasta || 1)) * Math.min(1, dt * 2);
  const ch = !J.sutil && J.chute || {x:0, y:0, z:0};   /* tranco do impacto: a câmera "acompanha" o golpe e volta rápido */
  const tm = a3dTremorCam(J, dt, J.sutil ? 0 : tr*pulso);
  c.position.set(J.camAlvo.x + ombro + tm.x + ch.x + especial*1.35, J.camAlvo.y + (J.aliados.length===5?1.15:0) - J.aberturaPraca*1.22 + alt * J.afasta + tm.y + ch.y, J.camAlvo.z - dist * J.afasta + ch.z);
  c.lookAt(J.camAlvo.x + ombro*.32 + ch.x * .5, J.camAlvo.y + J.aberturaPraca*.88 + (ret ? -.58 : .5+A3D_CAM_DEITADO.mira[0]) - especial*(ret ? .45 : 1.08) - J.lente*.27 + ch.y * .5, J.camAlvo.z + (ret ? 5 : 4) + ch.z * .5);
  if(Math.abs(J.azimute)>.001){
    const a=J.azimute;
    c.position.x-=Math.sin(a)*dist*J.afasta;
    c.position.z+=(1-Math.cos(a))*dist*J.afasta;
    c.lookAt(J.camAlvo.x+Math.sin(a)*4,J.camAlvo.y+(ret?-.58:.5+A3D_CAM_DEITADO.mira[0]),J.camAlvo.z+4*Math.cos(a));
  }
  if(J.solar){
    const S=J.solar,frente=Math.max(0,H.z-S.centro);
    const recuo=Math.max(0,Math.min(1,(S.centro-H.z)/8));
    /* v1.60: em pé a tela é estreita: mais recuo, e ainda mais enquanto o titã arma o golpe, para a mão dele aparecer */
    const eT=J.chefeAtual,armaT=ret&&eT&&eT.vivo&&eT.estado==='prep'?1:0;S.recuoCam=(S.recuoCam||0)+(armaT-(S.recuoCam||0))*(1-Math.exp(-dt*(armaT?4:1.6)));const rc=S.recuoCam;
    c.position.set(H.x*.82+tm.x,S.piso+(ret?7.5+1*rc:A3D_CAM_TITA.alt)+tm.y,H.z-(ret?16.8+2.8*rc:A3D_CAM_TITA.dist)-frente*.63+ch.z);
    const v=J.travessia;
    const f=v?1-THREE.MathUtils.smoothstep(v.t,2.42,3.56):0;
    if(f){
      const t=v.t-.76;
      c.position.lerp(typeof a3TitaCamEntrada==='function'?a3TitaCamEntrada(J,S,ret,t):S.aux.set((ret?.65:3.34)-t*.95,S.piso+3.63+t*.91,S.centro+(ret?-2:1.12)-t*1.37),f);   /* v1.44: no titã o plano inteiro entra no lugar do voo */
      S.cabeca.rotation.y=-.21+.103*t;
      S.cabeca.rotation.x=-.42+.23*THREE.MathUtils.smoothstep(t,.15,1.29)+.16*S.rugido.value;
      S.halo.rotation.z=t*.086;
    }
    c.lookAt(H.x*.37+f*(ret?0:1.25),S.piso+(ret?A3D_CAM_TITA.miraRet+.9+.7*(S.recuoCam||0):A3D_CAM_TITA.mira-.6*recuo)+tm.y*.4+f*(ret?3.45:3.48),S.centro+4+f*7.5);
    if(typeof a3TitaCamPlano==='function')a3TitaCamPlano(J,S,c,ret,f);   /* v1.44: titã inteiro na entrada e na morte (titas-cena.js) */
  }
  if (!J.sutil) c.rotateZ(tm.giro*.6+(H.banco||0)*.018+acao*(J.ladoBatida||1)*.026);
  if(vista>.001){
    // Mantém a escala aparente e separa as fileiras sem afastar a equipe.
    const centro=J.focoLuta||(J.focoLuta=new THREE.Vector3());
    centro.set(J.camAlvo.x,J.camAlvo.y-.46,J.camAlvo.z-1.4);
    const raio=c.position.distanceTo(centro);
    const ang=(ret?.20:A3D_CAM_DEITADO.ang)*vista;
    const dz=centro.z-c.position.z, dy=c.position.y-centro.y;
    c.position.y=centro.y+dy*Math.cos(ang)+dz*Math.sin(ang);
    c.position.z=centro.z-dz*Math.cos(ang)+dy*Math.sin(ang);
    centro.z+=raio*.068;
    centro.y+=ret?A3D_CAM_RET_MIRA:A3D_CAM_DEITADO.mira[1];
    const anterior=J.rotLuta||(J.rotLuta=new THREE.Quaternion());
    anterior.copy(c.quaternion);
    c.lookAt(centro);
    c.quaternion.slerp(anterior,(1-vista)**3);
  }
  if (J.chute) J.chute.multiplyScalar(Math.pow(.0004, dt));
  a3EnquadrarGrupo(J,dt);
  // Espaço para a clava erguida acima da barra do chefe.
  const clava=J.chefeAtual?.tipo==="ciclope" && !J.intro ? J.chefeAtual.b.alt*.34 : 0;
  J.folgaClava=(J.folgaClava||0)+(clava-(J.folgaClava||0))*(1-Math.exp(-dt*4));
  if(J.folgaClava>.001)c.translateZ(J.folgaClava);
  if(J.planoVia){
    J.planoVia.value.set(H.y+.13,H.z-.38);
    if(J.luzVia)J.luzVia.opacity=.83+.13*Math.sin(J.tempo*9);
  }
  if(J.travessia&&J.travessia.queda&&typeof a3QuedaCam==='function')a3QuedaCam(J,c);
  J.ov.classList.toggle('com-chefe', !!(J.chefeAtual && J.chefeAtual.vivo));
  const passoTexel = 2 * A3D_SOL.area / (J.sol.shadow.mapSize.x || 1024), tx = Math.round(H.x / passoTexel) * passoTexel, tz = Math.round(H.z / passoTexel) * passoTexel;
  J.sol.target.position.set(tx, H.y, tz); J.sol.position.set(tx + A3D_SOL.x, H.y + A3D_SOL.y, tz + A3D_SOL.z);   /* alvo quantizado no texel: a sombra não ferve ao andar */
  if (J.ceu) J.ceu.position.set(H.x, 18 + H.y * .5, H.z);
}
function a3IndicadorDefesa(J,H,esq){
  const ativo=!J.acabou && !H.caido && H.hp>0 && !(H.petra>0) && !(H.preso>0);
  const livre=H.estado==='livre' || (H.estado==='golpe' && H.bateu);
  const agora=!!(ativo && livre && H.cdEsq<=0 && a3JanelaPerfeita(J));
  if(J.avisoEsq!==agora){
    J.avisoEsq=agora;
    esq.classList.toggle('precisa',agora);
    esq.querySelector('span').textContent=agora?'Agora!':'Esquiva';
    esq.setAttribute('aria-label',agora?'Esquivar agora':'Esquiva');
  }
  const decimos=ativo && H.contra>0 ? Math.ceil(H.contra*10) : 0;
  if(J.contraHUD!==decimos){
    J.contraHUD=decimos;
    const atk=J.ov.querySelector('.a3-b.atk');
    atk.classList.toggle('contra',decimos>0);
    atk.querySelector('span').textContent=decimos?'Contra '+(decimos/10).toFixed(1).replace('.',','):'Atacar';
    atk.style.setProperty('--janela',decimos/(10*A3_CONTRA_SEGUNDOS));
  }
}
/* v1.43 (rodada 10): AVISOS NA LUTA DE CHEFE. Dentro da área marcada de um golpe do chefe ou do subchefe: VERMELHO enquanto
   dá tempo de sair andando (a seta aponta a borda mais perto); DOURADO na janela da esquiva perfeita. Fora da luta de chefe, nada.
   folga: margem da área (m, a mesma da esquiva perfeita); janela: s finais em que o aviso vira "Esquive"; perto: fração de vida antes
   dos 70% e dos 35% em que a marca da fase pisca. Números PROVISÓRIOS. */
const A3D_AVISO_AREA = {folga:.35, janela:.34, perto:.04};
/* v1.44 (crítica 1.42: "'Saia da área' fica aceso quase o tempo todo"): só acende no último trecho da preparação (s) e mostra o tempo. */
const A3D_AVISO_MOSTRA = 1.2;
function a3dAmeacaChefe(J, H){
  let m = null; const ve = (falta, ox, oz) => { if (falta > 0 && falta < A3D_AVISO_MOSTRA && (!m || falta < m.falta)) m = {falta, ox, oz}; };
  for (const e of J.inimigos){ const g = e.golpe;
    if (!e.vivo || !(e.chefe || e.sub) || e.estado !== 'prep' || !g || g.esquivado || !a3dNaArea(e, H.x, H.z, A3D_AVISO_AREA.folga)) continue;
    if (g.tipo === 'circulo') ve(g.prep - e.t, H.x - g.x, H.z - g.z);
    else { const s = (H.x - g.x) * g.fz - (H.z - g.z) * g.fx >= 0 ? 1 : -1; ve(g.prep - e.t, g.fz * s, -g.fx * s); } }   /* cone e linha: sai pelo lado */
  for (const p of J.perigos || []) if (!p.esquivado && Math.hypot(p.x - H.x, p.z - H.z) < p.r + A3D_AVISO_AREA.folga) ve(p.prep - p.t, H.x - p.x, H.z - p.z);
  return m;
}
function a3dAvisoArea(J, H){
  const el = $('a3Sair'); if (!el) return;
  const c = J.chefeAtual, m = !J.acabou && !J.intro && c && c.vivo && !H.caido && H.hp > 0 ? a3dAmeacaChefe(J, H) : null;
  const modo = !m ? '' : m.falta < A3D_AVISO_AREA.janela && H.cdEsq <= 0 ? 'esq' : 'sair';
  const seg = modo === 'sair' ? (Math.ceil(m.falta * 10) / 10).toFixed(1).replace('.', ',') : '';
  if (J.avisoArea !== modo || J.avisoSeg !== seg){ if (J.avisoArea !== modo) el.className = 'a3-sair ' + modo; J.avisoArea = modo; J.avisoSeg = seg;
    el.innerHTML = modo === 'sair' ? `<i></i>Saia da área · ${seg} s` : modo === 'esq' ? 'Esquive!' : ''; }
  if (modo === 'sair'){   /* seta na tela: projeta o herói e um ponto 2 m na direção da saída */
    const d = Math.hypot(m.ox, m.oz) || 1, a = new THREE.Vector3(H.x, H.y + .2, H.z).project(J.cam), b = new THREE.Vector3(H.x + m.ox / d * 2, H.y + .2, H.z + m.oz / d * 2).project(J.cam);
    const ang = Math.round(Math.atan2(-(b.y - a.y) * (J.H || 1), (b.x - a.x) * (J.W || 1)) * 180 / Math.PI / 15) * 15;
    if (J.avisoSeta !== ang){ J.avisoSeta = ang; el.style.setProperty('--seta', ang + 'deg'); } }
}
/* fases na barra do chefe: losangos nos 70% e 35% acendem quando a fase chega, a barra muda de tom e o nome ganha II ou III */
function a3dFaseBarra(J){
  const el = $('a3Chefe'); if (!el) return;
  const c = J.chefeAtual, f = c && c.vivo ? c.fase || 1 : 0, q = c && c.max ? c.hp / c.max : 1, P = A3D_AVISO_AREA.perto;
  const perto = f === 1 && q - .7 < P ? 1 : f === 2 && q - .35 < P ? 2 : 0, k = f + '|' + perto;
  if (J.faseBarra === k) return;
  const subiu = J.faseBarra && f > +J.faseBarra.split('|')[0] && f > 1; J.faseBarra = k;
  el.dataset.fase = f; el.dataset.perto = perto;
  if (subiu){ const bar = el.querySelector('.a3-fases'); if (bar && bar.animate) bar.animate([{filter:'brightness(2.4)'}, {filter:'none'}], {duration:700, easing:'ease-out'}); }
}
function a3dHud(J, dt = 1 / 60){
  const H = J.h; if (!H) return;
  const el = J.hudEl || (J.hudEl = {}), busca = id => el[id] || (el[id] = $(id));   /* C3PO A6: referências guardadas, escrita só quando o valor arredondado muda */
  const escreveP = (elm, chave, v) => { const q = Math.round(v * 1000) / 1000; if (elm && el[chave] !== q){ el[chave] = q; elm.style.setProperty('--p', q); } };
  const escreveW = (elm, chave, v) => { const q = Math.round(v * 10) / 10; if (elm && el[chave] !== q){ el[chave] = q; elm.style.width = q + '%'; } };
  const f = Math.max(0, H.hp / H.max), hp = busca('a3Hp'); if (hp && J.ultimoHp!==f){ J.ultimoHp=f; hp.style.width = f * 100 + '%'; }
  /* v0.22.1: rastro do dano na barra do líder (o pedaço perdido fica claro por .45 s e escoa) e pulso vermelho nas
     bordas da tela com menos de 30% de vida */
  if (J.hpDe !== H || f >= (J.hpRec || 0)){ J.hpDe = H; J.hpRec = f; J.hpRecT = 0; }
  else { if (f < J.hpUlt - 1e-6) J.hpRecT = 0; if ((J.hpRecT += dt) > .45) J.hpRec = Math.max(f, J.hpRec - .6 * dt); }
  J.hpUlt = f;
  const rw = (J.hpRec * 100).toFixed(1); if (J.hpRecW !== rw){ J.hpRecW = rw; const rec = busca('a3HpRec'); if (rec) rec.style.width = rw + '%'; }
  const fer = !J.acabou && f > 0 && f < .3; if (J.ferido !== fer){ J.ferido = fer; J.ov.classList.toggle('ferido', fer); }
  escreveW(busca('a3En'), 'enW', H.energia);
  const esq = busca('a3EsqCd');
  if(esq)a3IndicadorDefesa(J,H,esq.parentElement);
  a3dAvisoArea(J, H); a3dFaseBarra(J);   /* v1.43 */
  escreveP(esq, 'esqP', H.cdEsq / (H.cdEsqMax || .7));
  a3MapaVia(J);
  if (J.arenas && (J.segundo !== Math.floor(J.tempo) || J.atualizarMeta)){
    J.atualizarMeta = false;
    J.segundo = Math.floor(J.tempo);
    const passo = busca('a3Passo'), m = a3dMetas(J);
    const etapa = J.soChefe ? `Treino · Templo ${J.nivel}` :
      `Arenas ${J.arenas.filter(s => s.feita).length}/${J.arenas.length} · ${a3Restam(J,H.z)} m`;
    passo.textContent = `${etapa} · ${a3dTempo(J.tempo)} · Vida do grupo ${Math.floor(m.vida * 100)}%`;   /* C3PO: sem sigla p/ adivinhar */
    passo.classList.toggle('alerta', !m.saude || (!J.soChefe && !m.tempo));
  }
  escreveP(busca('a3HabCd'), 'habP', H.cdHab > 0 ? H.cdHab / (H.cdHabMax || 6) : 0);
  /* v1.05: quando a habilidade volta, o botão dá um lampejo dourado curto ao lado do polegar (pesquisa Black Desert Mobile) */
  if (J.habAnt > 0 && H.cdHab <= 0){ const bh = el.btHab || (el.btHab = J.ov.querySelector('.a3-b.hab')); if (bh){ bh.classList.remove('pronta'); void bh.offsetWidth; bh.classList.add('pronta'); } }
  J.habAnt = H.cdHab;
  escreveP(busca('a3EspEn'), 'espP', H.energia / 100);
  const be = el.btEsp || (el.btEsp = J.ov.querySelector('.a3-b.esp'));
  const cheio = H.energia >= 100; if (be && el.espCheio !== cheio){ el.espCheio = cheio; be.classList.toggle('cheio', cheio); }
  if (J.aliados && J.aliados.length && typeof a3dGrupoHud === 'function') a3dGrupoHud(J);
  const C2 = J.chefeAtual; if (C2){ escreveW(busca('a3PostI'), 'postW', C2.quebra > 0 ? 100 : Math.min(100, C2.post || 0));
    const pc = 'a3-post' + (C2.quebra > 0 ? ' quebrada' : (C2.post || 0) > 75 ? ' cheia' : '');
    if (J.postCls !== pc){ J.postCls = pc; busca('a3Post').className = pc; }
    const pctC = Math.max(0, C2.hp / C2.max * 100); escreveW(busca('a3ChefeHp'), 'chefeW', pctC);
    J.chefeRecV = Math.max(pctC, (J.chefeRecV == null ? 100 : J.chefeRecV) - 24 * dt);
    escreveW(busca('a3ChefeRec'), 'chefeRecW', J.chefeRecV); }
  /* v0.14: só troca o texto quando muda (regravar a cada quadro acordava o tradutor e o layout) */
  let vivosN = 0; for (const e of J.inimigos) if (e.vivo) vivosN++;   /* C3PO frente A: sem alocar array por quadro (resto do HUD ja estava no HEAD) */
  const objTxt = J.acabou ? (J.venceu ? (J.templo ? 'Templo purificado' : 'Vitória') : 'A subida parou aqui') : J.arenaFechada ? (J.arenaFechada.onda.chefe ? (J.inimigos.some(e => e.vivo && e.chefe) ? 'Derrote ' + a3Guardiao(J.nivel).nome : `Derrote as crias (${vivosN})`) : J.arenaFechada.onda.sub ? (J.inimigos.some(e => e.vivo && e.sub) ? 'Derrote o Minotauro' : `Derrote os reforços (${vivosN})`) : `Inimigos: ${vivosN}`) : J.matilha ? 'Emboscada · '+vivosN : (a3dSeg(J,J.h.z).nomeVia || 'Suba a escadaria');   /* C3PO: chefe morto com crias vivas avisa */
  if (J.objTxt !== objTxt){ J.objTxt = objTxt; const obj = busca('a3Obj'); if (obj) obj.textContent = objTxt; }
  /* barras de vida dos inimigos comuns (posição projetada) */
  /* v0.14: tamanho da tela guardado no redimensionamento — ler clientWidth aqui, depois de mover a barra anterior,
     forçava o layout da página inteira uma vez por inimigo (com 12 inimigos eram ~17 ms por quadro só nisso) */
  /* v1.29: herói tapado por um gigante (item 1) → o anel dos pés é desenhado por cima de tudo e mais aceso */
  { const tap = !J.acabou && J.inimigos.some(e => e.vivo && (e.tapa || 0) > .5 && e.b.alt >= A3D_PISADA_GIG.desde), au = H.aura && H.aura.material;
    if (au && J.heroiTapado !== tap){ J.heroiTapado = tap; au.depthTest = !tap; H.aura.renderOrder = tap ? 60 : 0; au.needsUpdate = true; }
    if (tap && au) au.opacity = Math.max(au.opacity, .62); }
  const W = J.W || J.ov.clientWidth, Hh = J.H || J.ov.clientHeight, v = J.vHud || (J.vHud = new THREE.Vector3());
  if (J.cam) J.cam.updateMatrixWorld();   /* v1.29: projeta com a câmera DESTE quadro (a barra descolava do corpo quando a câmera andava) */
  const alvoH = !J.acabou && a3dMaisPerto(J, A3D_BARRA.raio);   /* v1.29: placa do alvo, só no mais próximo */
  if (J.cam) for (const e of J.inimigos){ if (!e.hpEl || !e.vivo) continue; v.set(e.x, e.y + e.b.alt + (e.voa ? 1.3 : .15), e.z).project(J.cam);
    const ea = e === alvoH; if (e.hpAlvo !== ea){ e.hpAlvo = ea; e.hpEl.classList.toggle('alvo', ea); }
    const vis = v.z < 1 && !((e.tapa || 0) > .5);   /* v1.33: barra do inimigo tapado não pousa na cabeça do herói */ if (e.hpVis !== vis){ e.hpVis = vis; e.hpEl.style.display = vis ? '' : 'none'; } if (!vis) continue;
    e.hpEl.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${Math.max(A3D_BARRA.topo, (1 - v.y) / 2 * Hh).toFixed(1)}px) translate(-50%,-100%)`; const f = e.hp / e.max; if (e.hpF !== f){ e.hpF = f; e.hpEl.firstElementChild.style.width = f * 100 + '%'; } }
}

/* ---------- fim ---------- */
function a3dFim(J, venceu){
  if (J.acabou) return; J.acabou = true; J.venceu = !!venceu; J.intro = null; J.ov.classList.remove('cinema'); a3dLimparPerigos(J); if (typeof a3dGrupoLimpar === 'function') a3dGrupoLimpar(J);
  const Hf = J.h, todos = [Hf, ...(J.aliados || [])], grupo = todos.length > 1; J.camZoom = Math.max(J.camZoom || 0, venceu ? 1 : .6);
  for (const A of todos){ A.estado = venceu && !A.caido ? 'vitoria' : 'derrota'; A.t = A === Hf ? 0 : -.25 * Math.random(); A.vx = A.vz = 0; if (A.rastro) A.rastro.limpar();
    if (venceu && J.chefeAtual){ const c = J.chefeAtual; A.rot = Math.atan2(c.x - A.x, c.z - A.z); A.grp.rotation.y = A.rot; } }
  if (!J.treino && typeof a3TelFim === 'function') a3TelFim(J, venceu);
  const E = a3dEstado(), n = J.nivel, primeira = venceu && n > E.max;
  const metas = a3dMetas(J), est = venceu ? 1 + Number(metas.saude) + Number(metas.tempo) : 0;
  const recorde = !J.treino && venceu && (!E.tempos[n] || J.tempo < E.tempos[n]);
  if (recorde) E.tempos[n] = J.tempo;
  const linhas = [];
  if (venceu){
    if (J.treino) linhas.push('Treino · campanha preservada');
    else {
      const faixa=Math.min(n,24), extra = (J.elites || 0) * (300 + 120 * faixa), ouro = 2500 + 900 * faixa + extra; S.gold += ouro;   /* elites: dracmas extras (provisório) */
      linhas.push(`${iconeItem('gold', '🪙', 'preco-ic')} ${fmt(ouro)} dracmas${extra ? ` <small>(${J.elites} elite${J.elites > 1 ? 's' : ''})</small>` : ''}`);
      if (primeira){ const g = ganharDiamantes(60 + 15 * Math.min(n,12), 'Ascensão: Templo ' + n); if (g) linhas.push(`${iconeItem('gems', '💎', 'preco-ic')} ${g} diamantes (1ª conquista)`); }
      /* v0.21: XP para cada herói do grupo que está na coleção (a prévia não ganha) */
      for (const A of todos){ const o = S.owned[A.k]; if (!o) continue; const xp = 120 + 40 * faixa; o.xp = (o.xp || 0) + xp; const antes = o.lvl; while (o.xp >= soloXpNeed(o.lvl) && canLevel(o)){ o.xp -= soloXpNeed(o.lvl); o.lvl++; } linhas.push(`${a3dNome(A)} +${xp} XP${o.lvl > antes ? ` · Nv ${antes} → ${o.lvl}` : ''}`); }
      E.max = Math.max(E.max, n); E.estrelas[n] = Math.max(E.estrelas[n] || 0, est);
    }
    if (typeof som === 'function') som('vitoria');
    /* Frente D: quem ficou de pé comemora em legenda antes do painel de resultado */
    if (typeof a3Fala === 'function') a3Fala(J, todos.find(A => !A.caido) || Hf, 'vitoria', {prioridade:true, ms:2200});
    /* v0.23.1: o templo se purifica (runas de ouro, emblema aceso, selo desfeito, sol pelos vãos) com um gongo */
    /* (a purificação começa quando o corpo do chefe explode em brasas: a3dMorteChefe; aqui só a garantia, se isso não acontecer) */
    if (J.templo && J.templo.vence == null){ const ch = J.inimigos.find(x => x.chefe);
      if (!ch || ch.explodiu) a3dTemploPurificar(J);   /* o chefe já tinha explodido (os últimos foram os lobos invocados) */
      else setTimeout(() => { if (A3 === J && J.templo && J.templo.vence == null) a3dTemploPurificar(J); }, 2200); }
  } else if (typeof som === 'function') som('derrota');
  save(); renderHud();
  /* v0.14: uma linha discreta com o desempenho da subida */
  const mm = Math.floor(J.tempo / 60), ss = String(Math.floor(J.tempo % 60)).padStart(2, '0');
  const feitos = [`<span>Tempo</span> <b>${mm}:${ss}</b>`, `<span>Inimigos derrotados</span> <b>${J.abates}</b>`];
  if (J.perfeitas) feitos.push(`<span>Esquivas perfeitas</span> <b>${J.perfeitas}</b>`);
  if (J.quebras) feitos.push(`<span>Posturas quebradas</span> <b>${J.quebras}</b>`);
  if ((J.maiorCadeia || 0) >= 5) feitos.push(`<span>Maior sequência</span> <b>${J.maiorCadeia}</b>`);
  const gq = '[' + (J.grupoIds || ['hades']).map(k => `'${k}'`).join(',') + ']';   /* repetir/próximo com o mesmo grupo */
  if (venceu && !J.soChefe){
    feitos.push(`<span>${metas.saude ? '★' : '☆'} Vida &gt; 50%</span> <b>${Math.floor(metas.vida * 100)}%</b>`, `<span>${metas.tempo ? '★' : '☆'} Tempo &lt; ${a3dTempo(J.meta||A3D_META)}</span>`);
    if (!J.treino) feitos.push(`<b>${recorde ? 'Novo recorde' : 'Melhor tempo'} · ${a3dTempo(E.tempos[n])}</b>`);
  }
  setTimeout(() => { if (!J.vivo || J !== A3) return; const R = $('a3Res'); if (!R) return;
    R.innerHTML = `<div class="a3-res-box ${venceu ? 'win' : 'lose'}"><small class="kicker">Ascensão · Templo ${n}</small><h2>${venceu ? J.treino ? 'Treino concluído' : 'Templo conquistado' : grupo ? 'O grupo caiu' : (Hf.k === 'hades' ? 'O ' : '') + a3dNome(Hf) + ' caiu'}</h2>
      ${venceu && J.soChefe ? '<p>Treino de chefe · sem recompensas</p>' : venceu ? `<div class="stars">${[0, 1, 2].map(i => `<span class="${i < est ? 'on' : ''}">★</span>`).join('')}</div><div class="rw">${linhas.map((l, i) => `<span style="--n:${i}">${l}</span>`).join('')}</div>`
        : (typeof a3TelDica === 'function' && a3TelDica(J)) || `<p>Suba de nível ${grupo ? 'o grupo' : a3dNome(Hf)}, use a esquiva nas marcas vermelhas ou ligue o AUTO.</p>`}
      <p class="a3-feitos">${feitos.map(f => `<i>${f}</i>`).join('')}</p>
      <div class="row">${venceu && !J.soChefe && n < a3LimiteTemplos(E) ? `<button class="btn gold" onclick="sairAscensao3D(true);iniciarAscensao3D(${n + 1}, ${gq})">Próximo templo ›</button>` : ''}<button class="btn" onclick="sairAscensao3D(true);iniciarAscensao3D(${n}, ${gq}, ${!!J.soChefe})">↻ Repetir</button><button class="btn" onclick="sairAscensao3D()">Sair</button></div></div>`;
    R.classList.add('on');
    cancelAnimationFrame(J.raf);
    /* v0.22.1: cada estrela entra com um sino, no tempo da animação (.35 s, .7 s, 1,05 s) */
    /* v0.95: no automático, segue sozinho para o próximo templo depois de uma contagem; tocar na caixa cancela */
    if (venceu && !J.treino && J.auto && S.settings.a3Seguir !== false){ const b = R.querySelector('.btn.gold'); if (b){ const txt = b.textContent; let k = A3D_SEGUIR;
      const fim = () => { clearInterval(J.seguir); J.seguir = null; b.textContent = txt; R.removeEventListener('pointerdown', parar, true); };
      const parar = ev => { if (ev.target !== b) fim(); };
      R.addEventListener('pointerdown', parar, true); b.textContent = `${txt} (${k})`;
      J.seguir = setInterval(() => { if (A3 !== J || !R.classList.contains('on')){ fim(); return; } if (document.hidden) return; k--; if (k > 0) b.textContent = `${txt} (${k})`; else { fim(); b.click(); } }, 1000); } }
    if (venceu && typeof som === 'function') for (let i = 0; i < est; i++) setTimeout(() => { if (A3 === J) som('estrela', {intervalo:0}); }, 380 + i * 350);
  }, venceu ? (J.solar ? 6400 : J.templo ? 3300 : 2400) : 1500);   /* v0.14: tempo para ver o golpe final e a pose do Hades; v0.23.1: + o templo purificado; v0.42: a queda inteira do Hipérion */
}
function a3dSoltarObjetos(raizes, extras){
  const geometrias=new Set(), materiais=new Set(), texturas=new Set(extras||[]);
  for(const raiz of raizes||[]){ if(!raiz) continue;
    const visita=o=>{ if(o.geometry) geometrias.add(o.geometry);
      if(o.skeleton&&o.skeleton.dispose) try{o.skeleton.dispose();}catch(e){}
      if(o.isInstancedMesh&&o.dispose) try{o.dispose();}catch(e){}
      for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){ materiais.add(m);
        for(const k in m) if(m[k]&&m[k].isTexture) texturas.add(m[k]);
        const U=m.userData&&m.userData.U; if(U) for(const k in U) if(U[k]&&U[k].value&&U[k].value.isTexture) texturas.add(U[k].value);
        if(m.uniforms) for(const k in m.uniforms) if(m.uniforms[k]&&m.uniforms[k].value&&m.uniforms[k].value.isTexture) texturas.add(m.uniforms[k].value); } };
    if(raiz.traverse) raiz.traverse(visita); else visita(raiz); }
  for(const t of texturas) try{t.dispose();}catch(e){}
  for(const m of materiais) try{m.dispose();}catch(e){}
  for(const g of geometrias) try{g.dispose();}catch(e){}
}
function sairAscensao3D(silencioso){
  const J = A3; if (!J || !J.ov) { A3 = null; return; }
  /* C3PO: abandono conta na telemetria (não em treino, não ao cancelar a carga, não depois do fim) */
  if (!silencioso && !J.acabou && !J.treino && J.tempo > 5 && typeof a3TelAbandono === 'function'){ a3TelAbandono(J); save(); }   /* C3PO A3: abandono registrado persiste */
  if (typeof SOM === 'object' && SOM.pararVoz) SOM.pararVoz();   /* C3PO C5 */
  J.vivo = false; cancelAnimationFrame(J.raf);
  if (typeof SOM === 'object' && SOM.ambiente) SOM.ambiente(1, .3);   /* v0.23.1: o resto do jogo volta à acústica de sempre */
  if (J.onVisibilidade) document.removeEventListener('visibilitychange', J.onVisibilidade);
  removeEventListener('keydown', J.onKey); removeEventListener('keyup', J.onKey); if (J.onTeclaPC) removeEventListener('keydown', J.onTeclaPC, true); if (J.onQ) removeEventListener('keydown', J.onQ); if (J.onBlur) removeEventListener('blur', J.onBlur); if (J.tam) removeEventListener('resize', J.tam);
  /* forceContextLoss: devolve a memória de vídeo na hora (sem isso, entrar e sair várias vezes acumulava contextos WebGL até o coletor passar) */
  clearInterval(J.seguir);
  // O Three compartilha a geometria de Sprite entre renderers. Os eventos de
  // dispose dela e das malhas reutilizadas retêm o contexto de cada partida.
  const extras=[]; if(J.geoSprite) extras.push(J.geoSprite);
  for(const mapa of [J.texCache,J.texFx,J.texEsp]) if(mapa&&mapa.forEach) mapa.forEach(x=>{if(x&&x.isTexture)extras.push(x);});
  if(J.mundo&&J.mundo.tex) extras.push(...Object.values(J.mundo.tex));
  if(J.pedraHD&&J.pedraHD.tex) extras.push(...Object.values(J.pedraHD.tex));
  const pool=[]; if(J.poolSpr) J.poolSpr.forEach(l=>pool.push(...l));
  a3dSoltarObjetos([J.cena,...(J.mundoSolar||[]),...(J.salaOculta||[]),...pool],extras.filter(x=>x&&x.isTexture));
  J.imgs = null; J.arteCacada = null; J.atlasSolar = null; J.mundo=null; J.pedraHD=null;
  if(J.movel){ if(typeof T3_CARGA!=='undefined') for(const k in T3_CARGA) delete T3_CARGA[k];
    const manter=new Set(J.grupoIds||[]);
    for(const fonte of [window.PELE3D_DADOS,window.HEROI3D_DADOS]) if(fonte) for(const k in fonte) if(!manter.has(k)) delete fonte[k];
    if(typeof a3MundoSoltarCache==='function') a3MundoSoltarCache(); }
  if (typeof cineSoltar === 'function') try { cineSoltar(J); } catch (e){}
  try { J.r?.dispose(); } catch (e){}
  // Cancelar antes de montar o renderer também precisa devolver o contexto.
  try {
    if (J.contexto && !J.contexto.isContextLost()) J.contexto.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (e){}
  J.ov.remove(); A3 = null; { if (typeof fecharOpcoesLuta === 'function') fecharOpcoesLuta(); else { const op = document.getElementById('opLuta'); if (op) op.remove(); } }   /* v1.28: o painel Opções da luta não sobrevive à saída */
  if (!silencioso) openScreen('percurso');
}
