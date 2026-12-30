/* ---------------- INICIALIZAÇÃO ---------------- */
function renderAll(){ renderHeroes(); renderHud(); if (typeof renderPortalAsc === "function") renderPortalAsc(); }   /* v0.98: portal da Ascensão */
document.body.insertAdjacentHTML('afterbegin', buildDefs());
applyThemeTokens();
load(); if (S.protagonista && S.protagonista.nome) S.nick = S.protagonista.nome;   /* v0.94: nome da conta = nome do protagonista */
/* v1.21: pede ao navegador para não apagar o progresso por falta de espaço (Safari 17+, Chrome, Edge, Firefox) */
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(j => j || navigator.storage.persist()).catch(() => {}); } catch (e){}
decorateScene(); renderAll(); aplicarIdioma();   /* v0.12: English traduz a tela toda */
definirAlvoFps(); vigiarTaxaTela(); if (S.settings.mostrarFps) alternarMedidorFps(true);   /* v0.10: até 120 fps (segue a tela) */
{ const dataIssues = validateData(); if (dataIssues.length) console.warn('Dados inconsistentes:', dataIssues); }
function showHadesIntro(){
  const c = C('hades');
  modal(`<button class="hd-fechar" onclick="closeModal()" aria-label="Fechar">✕</button><div class="hd-intro"><div class="hd-art">${heroSVG(c)}</div>
    <small class="kicker">Novo herói</small><h3>Hades</h3><div>${rbadge(c.r)} ${elTag(c.el)} · ${CLASSES[c.cls]} · Categoria Lendária</div>
    <p>${c.lore}</p>
    <div class="row" style="justify-content:center"><button class="btn gold" onclick="closeModal();openScreen('percurso')">🏛 Jogar na Escadaria do Olimpo</button><button class="btn" onclick="closeModal();openDetail('hades')">Ver detalhes</button></div></div>`);
}
/* v0.11.3: primeiro a ABERTURA (título → conta → nickname); depois os avisos de sempre */
function depoisDaAbertura(){
  /* Adendo V3.1: jogador novo cria o protagonista primeiro (quem já jogava recebe a oferta antes da próxima luta da História) */
  if (PRIMEIRO_ACESSO && !S.protagonista && typeof abrirCriacaoProtagonista === 'function' && !new URLSearchParams(location.search).has('semAbertura')){
    PRIMEIRO_ACESSO = false; abrirCriacaoProtagonista(depoisDaAbertura); return; }
  PRIMEIRO_ACESSO = false;
  if (S.showHades){ S.showHades = false; save(); showHadesIntro(); }
  /* presença diária: abre sozinha uma vez por dia, se nada mais estiver aberto */
  else setTimeout(() => { if (!$('modal').classList.contains('on') && !document.querySelector('.screen.on')) abrirPresenca(true); }, 900);
}
if (typeof mostrarAbertura === 'function') mostrarAbertura(depoisDaAbertura); else depoisDaAbertura();
/* tocar fora do aviso = "Continuar lutando" (antes a luta ficava pausada sem botão para retomar) */
$('modal').addEventListener('click', e => { if (e.target.id === 'modal'){ closeModal(); if (BT && BT.paused && !BT.over) BT.paused = false; } });
if (innerWidth < 640 || (innerHeight < 520 && innerWidth > innerHeight)) toggleMissions();   /* v0.12.3: celular deitado também abre com as missões recolhidas */
setInterval(() => { renderAfk(); renderAfkPanel(); }, 5000);
/* arte dos personagens com modelo 3D: gerada do próprio modelo (uma vez; depois vem do cache) */
if (window.requestIdleCallback) requestIdleCallback(() => prepararArte3D(), {timeout:4000});   /* C3PO A9: não compete com a 1ª interação */
else setTimeout(prepararArte3D, 2500);
setTimeout(() => { if (typeof prot2dAtualizar === "function") prot2dAtualizar(); }, 1800);   /* poses 2D do protagonista, geradas do modelo 3D (etapa G) */
/* v1.21: versão instalável (PWA): ícone na tela inicial, tela cheia e jogo sem internet. Só no site publicado (https)
   e fora do perfil QA: os testes locais em http://127.0.0.1 continuam sem service worker. */
if ('serviceWorker' in navigator && location.protocol === 'https:' && !PERFIL_QA)
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(reg => {
    /* versao nova pronta: avisa com botao; NUNCA recarrega sozinho (crash/reload no iPhone).
       Durante a Ascensao o botao espera a saida da partida. */
    const avisar = sw => {
      if (!sw || !navigator.serviceWorker.controller || document.getElementById('kleosAtualizar')) return;
      const b = document.createElement('button'); b.id = 'kleosAtualizar'; b.className = 'btn gold';
      b.textContent = 'Nova versão do KLEOS pronta — tocar para atualizar';
      b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));z-index:99998;max-width:92vw';
      b.onclick = () => {
        if (typeof A3 !== 'undefined' && A3 && A3.vivo){ if (typeof toast === 'function') toast('Atualização guardada: ela entra quando você sair da partida.'); return; }
        b.disabled = true; b.textContent = 'Atualizando…';
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {once:true});
        sw.postMessage('KLEOS_ATUALIZAR');
      };
      document.body.appendChild(b);
    };
    if (reg.waiting) avisar(reg.waiting);
    reg.addEventListener('updatefound', () => { const sw = reg.installing;
      if (sw) sw.addEventListener('statechange', () => { if (sw.state === 'installed') avisar(sw); }); });
    /* procura versao nova de tempos em tempos e ao voltar para a aba (so avisa, nao troca) */
    let ultima = Date.now();
    const procurar = () => { if (Date.now() - ultima > 25 * 60000){ ultima = Date.now(); reg.update().catch(() => {}); } };
    setInterval(procurar, 30 * 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) procurar(); });
  }).catch(e => console.warn('modo sem internet indisponível:', e.message)));
