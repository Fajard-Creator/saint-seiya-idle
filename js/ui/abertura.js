/* =========================================================
   ABERTURA (v0.11.3): tela de título temática → conta → nickname/avatar → jogo.
   Ainda não há servidor: a "conta" é LOCAL (salva neste aparelho). Não pedimos e-mail nem senha,
   porque não há onde guardá-los com segurança; o login online entra quando houver servidor.
   Pensada para celular (em pé e deitado). ?semAbertura=1 na URL pula a tela (testes/capturas).
   ========================================================= */
const ABERTURA_SUGESTOES = ['Leônidas', 'Atalanta', 'Teseu', 'Perseu', 'Hipólita', 'Cassandra', 'Orion', 'Electra', 'Ájax', 'Pentesileia', 'Belerofonte', 'Ariadne'];
const ABERTURA_AVATARES = ['hades', 'kallias', 'ianthe', 'phaedra', 'theron', 'leandros'];
const ABERTURA_VERSAO = document.currentScript.dataset.versao || new URL(document.currentScript.src, document.baseURI).searchParams.get('v');
let ABERTURA = null;
/* v0.42 (PDF 14/12, item 12): a pintura da abertura ganha vida — cachoeiras, névoa, nuvens e tochas (Wan 2.2 local,
   grátis). O vídeo entra por cima da pintura só quando começa a tocar; sem ele, com "reduzir efeitos" ou com
   movimento reduzido no sistema, fica a pintura parada. */
const AB_VIVO = {taxa:.9};
function aberturaVivo(empe){
  if (S.settings && S.settings.fxReduz) return '';
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return '';
  return `<video class="ab-vivo" muted loop playsinline autoplay preload="auto" src="assets/abertura/${empe ? 'empe' : 'deitado'}-vivo.webm" onloadeddata="this.playbackRate=AB_VIVO.taxa" onplaying="this.parentNode.classList.add('vivo')" onerror="this.remove()"></video>`;
}
function mostrarAbertura(aoFechar, forcar){
  if (!forcar && /[?&]semAbertura=1/.test(location.search)){ aoFechar && aoFechar(); return; }
  /* arte própria da abertura (em pé / deitado); sem ela, a Acrópole do lobby */
  const A = typeof ASSETS_IMG === 'object' ? ASSETS_IMG : {}, empe = innerHeight > innerWidth;
  const fundo = (empe ? A['abertura/fundo-empe'] || A['abertura/fundo-deitado'] : A['abertura/fundo-deitado'] || A['abertura/fundo-empe']) || A['lobby/acropole'] || A['escadaria/fundo3'];
  const el = document.createElement('div'); el.id = 'abertura'; el.className = 'abertura';
  el.innerHTML = `<div class="ab-fundo" style="${fundo ? `background-image:url(${fundo})` : ''}">${aberturaVivo(empe)}</div><div class="ab-veu"></div><div class="ab-brasas">${Array.from({length:18}, (_, i) => `<i style="--x:${(i * 53) % 100}%;--d:${4 + (i % 5)}s;--a:${(i * .37) % 4}s"></i>`).join('')}</div>
    <div class="ab-centro" id="abCentro"></div><div class="ab-rodape">${ABERTURA_VERSAO ? 'v'+ABERTURA_VERSAO+' · ' : ''}Ascensão</div>`;
  document.body.appendChild(el);
  ABERTURA = {el, aoFechar};
  auroraTitulo(el);
  aberturaTitulo();
}
function aberturaTitulo(){
  ABERTURA.el.classList.add('titulo');
  $('abCentro').innerHTML = `<div class="ab-logo"><img class="ab-astro" src="assets/ascensao/astrolabio.webp" alt=""><small>Mitos de todos os mundos</small><h1>KLEOS</h1><div class="ab-linha"></div><b>Glória dos Heróis</b></div>
    <button class="ab-toque" onclick="aberturaToque()">Toque para começar</button>${typeof seletorIdiomaHTML === 'function' ? seletorIdiomaHTML('ab-idioma') : ''}`;
}
function aberturaToque(){
  SOM.destravar(); som('invocar'); if (ABERTURA) ABERTURA.el.classList.remove('titulo');
  const conta = S.perfil && S.perfil.conta;
  if (conta) aberturaBemVindo(); else aberturaConta();
}
function aberturaBemVindo(){
  const av = S.perfil.avatar && S.owned[S.perfil.avatar] ? S.perfil.avatar : null;
  $('abCentro').innerHTML = `<div class="ab-painel"><small class="ab-kicker">Bem-vindo de volta</small>
    ${av && typeof retratoPintadoSVG === 'function' ? `<div class="ab-av-grande">${retratoPintadoSVG(av, {head:true}) || ''}</div>` : ''}
    <h2>${escHTML(S.nick)}</h2><p class="ab-nota">Conta local · salva neste aparelho</p>
    <button class="btn gold big ab-entrar" onclick="fecharAbertura()">Entrar nos Reinos</button>
    <button class="btn ab-sec" onclick="aberturaNick(true)">Trocar nome ou avatar</button></div>`;
}
function aberturaConta(){
  $('abCentro').innerHTML = `<div class="ab-painel"><small class="ab-kicker">Sua jornada começa</small><h2>Crie seu guerreiro</h2>
    <p class="ab-nota">O nome do seu guerreiro é o nome da sua conta. Por enquanto a conta fica salva <b>neste aparelho</b>; o login online chega quando o jogo tiver servidor.</p>
    <button class="btn gold big ab-entrar" onclick="aberturaCriarGuerreiro()">Criar meu guerreiro</button></div>`;
}
/* v0.94 (pedido do proprietário): a conta nasce do protagonista — o nome dele é o nome da conta */
function aberturaCriarGuerreiro(){
  S.perfil = S.perfil || {};
  S.perfil.conta = S.perfil.conta || {tipo:'local', criada:Date.now()};
  if (!S.protagonista) PRIMEIRO_ACESSO = true;   /* ao fechar a abertura, a criação do protagonista abre antes de tudo */
  save(); fecharAbertura();
}
/* nome da conta = nome do protagonista: as duas trocas passam por aqui */
function definirNomeConta(nome){
  const v = typeof validarNomeProtagonista === 'function' ? validarNomeProtagonista(nome) : validarNick(nome);
  if (!v.ok) return v;
  const n = v.nome || v.nick; S.nick = n; if (S.protagonista) S.protagonista.nome = n;
  return {ok:true, nome:n};
}
let abAvatar = 'hades';
function aberturaNick(editando){
  abAvatar = (S.perfil && S.perfil.avatar) || 'hades';
  const sug = [...ABERTURA_SUGESTOES].sort(() => Math.random() - .5).slice(0, 4);
  const atual = editando ? S.nick : '';
  $('abCentro').innerHTML = `<div class="ab-painel"><small class="ab-kicker">${editando ? 'Seu perfil' : 'Passo 2 de 2'}</small><h2>Escolha seu nome</h2>
    <p class="ab-nota">É como os outros jogadores verão você (${CONFIG.perfil.nickMin} a ${CONFIG.perfil.nickMax} caracteres).</p>
    <input id="abNick" class="inp ab-inp" maxlength="${CONFIG.perfil.nickMax}" placeholder="Seu nickname" value="${escHTML(atual)}" autocomplete="off" enterkeyhint="done" oninput="som('tecla', {intervalo:25})" onkeydown="if(event.key==='Enter')aberturaConfirmar()">
    <div class="ab-sug">${sug.map(n => `<button onclick="$('abNick').value='${n}';som('tecla')">${n}</button>`).join('')}</div>
    <small class="ab-kicker ab-k2">Avatar</small>
    <div class="ab-avatares">${ABERTURA_AVATARES.filter(c => C(c)).map(c => `<button class="ab-av ${c === abAvatar ? 'on' : ''}" data-c="${c}" onclick="abAvatar='${c}';document.querySelectorAll('.ab-av').forEach(b => b.classList.toggle('on', b.dataset.c === abAvatar))" title="${C(c).n}">${typeof retratoPintadoSVG === 'function' && retratoPintadoSVG(c, {head:true}) || heroSVG(C(c), {head:true})}</button>`).join('')}</div>
    <p class="ab-erro" id="abErro"></p>
    <button class="btn gold big ab-entrar" onclick="aberturaConfirmar()">${editando ? 'Salvar e entrar' : 'Entrar nos Reinos'}</button>
    <button class="btn ab-sec" onclick="${editando ? 'aberturaBemVindo()' : 'aberturaConta()'}">Voltar</button></div>`;
  setTimeout(() => { const i = $('abNick'); if (i && matchMedia('(pointer: fine)').matches) i.focus(); }, 60);
}
function aberturaConfirmar(){
  const r = definirNomeConta($('abNick').value);
  if (!r.ok){ $('abErro').textContent = r.msg; som('erro'); return; }
  S.perfil = S.perfil || {};
  S.perfil.conta = S.perfil.conta || {tipo:'local', criada:Date.now()};
  if (S.owned[abAvatar]) S.perfil.avatar = abAvatar;
  save(); renderHud(); if (typeof renderHeroes === 'function') renderHeroes();
  som('confirmar'); fecharAbertura();
}
function aberturaConvidado(){
  S.perfil = S.perfil || {};
  if (!S.perfil.conta){ S.nick = 'Viajante ' + (1000 + Math.floor(Math.random() * 9000)); S.perfil.conta = {tipo:'convidado', criada:Date.now()}; }
  save(); renderHud(); fecharAbertura();
}
function fecharAbertura(){
  const A = ABERTURA; if (!A) return; ABERTURA = null;
  A.el.removeAttribute('id'); A.el.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));   /* some na hora para o resto do jogo; o desenho só esmaece */
  A.el.classList.add('saindo'); setTimeout(() => A.el.remove(), 650);
  A.aoFechar && A.aoFechar();
}
