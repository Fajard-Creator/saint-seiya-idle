/* ---------------- PROTAGONISTA — criação e regra da História (Adendo V3.1, etapa B) ----------------
   Etapa B: nome, classe e elemento (+ prévia). O editor de aparência com modelo 3D real é a etapa C.
   Textos narrativos ficam de fora (o adendo proíbe inventar origem/linhagem/destino); o que há aqui é
   interface, e o que for provisório aparece marcado como tal. */
let protRascunho = null, protDepois = null;
function abrirCriacaoProtagonista(depois){
  protDepois = typeof depois === 'function' ? depois : null;
  const p = S.protagonista;
  protRascunho = {nome:p ? p.nome : '', cls:p ? p.cls : PROT_CFG.classePadrao, el:p ? p.el : PROT_CFG.elementoPadrao};
  desenharCriacaoProtagonista();
}
function desenharCriacaoProtagonista(msg){
  const r = protRascunho, c = {id:'', n:r.nome || 'Protagonista', cls:r.cls, el:r.el, r:PROT_CFG.raridadeCalculo,
    hair:PROT_APARENCIA.cabelos[1], skin:PROT_APARENCIA.peles[2], art:null};
  const editando = !!S.protagonista;
  modal(`<div class="pc-cria" style="--ec:${ELEM[r.el].c}">
    <small class="kicker">${editando ? 'Seu protagonista' : 'Crie seu protagonista'}</small>
    <div class="pc-topo"><div class="pc-prev" aria-hidden="true">${heroSVG(c)}</div>
      <div class="pc-id"><label class="pc-l" for="pcNome">Nome</label>
        <input id="pcNome" class="pc-nome" maxlength="${PROT_CFG.nomeMax}" value="${r.nome.replace(/"/g, '')}" placeholder="Nome do guerreiro" autocomplete="off"
          oninput="protRascunho.nome=this.value">
        <div class="pc-res"><b>${CLASSES[r.cls]}</b> · ${elTag(r.el)}<br><small>Linha ${ROW_NAME[CLASS_ROW[r.cls]]}</small></div></div></div>
    <div class="pc-l">Classe</div>
    <div class="pc-grade pc-cls">${Object.keys(CLASSES).map(k => `<button class="pc-op ${k === r.cls ? 'on' : ''}" onclick="protRascunho.cls='${k}';desenharCriacaoProtagonista()">${CLASSES[k]}</button>`).join('')}</div>
    <div class="pc-l">Elemento</div>
    <div class="pc-grade pc-el">${Object.keys(ELEM).map(k => `<button class="pc-op ${k === r.el ? 'on' : ''}" style="--oc:${ELEM[k].c}" onclick="protRascunho.el='${k}';desenharCriacaoProtagonista()">${emblemIcon(k, 14)} ${ELEM[k].n}</button>`).join('')}</div>
    <details class="pc-info"><summary>Como funciona</summary>
      <p>Seu protagonista não sai em invocações e não ocupa um 7º lugar: na <b>História</b> ele é obrigatório e luta com mais 5 aliados.
      Nos outros modos é opcional. Classe e elemento podem ser trocados depois, de graça e fora de combate, sem perder progresso.</p>
      <p class="pc-prov">Provisório: a aparência (editor 3D), as maestrias, a árvore de habilidades e o Estágio da Armadura chegam nas próximas etapas.</p></details>
    ${msg ? `<div class="pc-erro">${msg}</div>` : ''}
    <div class="row pc-acoes"><button class="btn" onclick="cancelarCriacaoProtagonista()">${editando ? 'Cancelar' : 'Agora não'}</button>
      <button class="btn gold" onclick="confirmarCriacaoProtagonista()">${editando ? 'Salvar' : 'Confirmar'}</button></div></div>`);
  const i = $('pcNome'); if (i && !editando && !r.nome && innerWidth > 700) i.focus();
}
function confirmarCriacaoProtagonista(){
  const r = protRascunho; if (!r) return;
  let res;
  if (S.protagonista){   /* edição: troca atômica (nome, classe, elemento) */
    const v = validarNomeProtagonista(r.nome); if (!v.ok){ desenharCriacaoProtagonista(v.msg); return; }
    if (typeof BT !== 'undefined' && BT && !BT.over){ desenharCriacaoProtagonista('Não é possível trocar durante uma batalha.'); return; }
    S.protagonista.nome = v.nome;
    res = trocarProtagonista('el', r.el); if (res.ok) res = trocarProtagonista('cls', r.cls);
  } else {
    res = criarProtagonista(r);
    if (res.ok){ const e = colocarProtagonistaNaEquipe(); if (e.saiu) setTimeout(() => toast(`${C(e.saiu).n} saiu da equipe para abrir vaga`), 400); }
  }
  if (!res.ok){ desenharCriacaoProtagonista(res.msg); return; }
  save(); closeModal(); if (typeof renderAll === 'function') renderAll();
  toast(`✦ ${C(PROT_ID).n} pronto para a batalha`);
  const f = protDepois; protDepois = null; protRascunho = null; if (f) f();
}
function cancelarCriacaoProtagonista(){   /* "Agora não" no 1º acesso segue para os avisos de sempre; vindo da História, não inicia a luta */
  const f = typeof depoisDaAbertura === 'function' && protDepois === depoisDaAbertura ? protDepois : null;
  protDepois = null; protRascunho = null; closeModal(); if (f) f();
}
/* a regra da História: sem o protagonista a luta não começa; explica o motivo e oferece a correção */
function avisoProtagonistaHistoria(motivo, continuar){
  if (motivo === 'criar'){
    modal(`<div class="pc-aviso"><small class="kicker">História</small><h3>Falta o seu protagonista</h3>
      <p>As lutas da História exigem o seu protagonista na equipe (ele + 5 aliados). Crie-o agora: leva menos de um minuto e nada do seu progresso muda.</p>
      <div class="row pc-acoes"><button class="btn" onclick="closeModal()">Voltar</button>
        <button class="btn gold" onclick="abrirCriacaoProtagonista(${continuar ? 'protContinuar' : 'null'})">✦ Criar protagonista</button></div></div>`);
  } else {
    const linha = ROW_NAME[CLASS_ROW[C(PROT_ID).cls]];
    modal(`<div class="pc-aviso"><small class="kicker">História</small><h3>${C(PROT_ID).n} precisa estar na equipe</h3>
      <p>Nas lutas da História o protagonista é obrigatório. Ele entra na linha <b>${linha}</b>; se ela estiver cheia, sai o aliado mais fraco dessa linha.</p>
      <div class="row pc-acoes"><button class="btn" onclick="closeModal();BT_RETURN='historia';openScreen('equipe')">Ajustar equipe</button>
        <button class="btn gold" onclick="colocarProtagonistaUI()">Colocar e lutar</button></div></div>`);
  }
  protContinuar = continuar || null;
}
let protContinuar = null;
function colocarProtagonistaUI(){
  const r = colocarProtagonistaNaEquipe(); if (!r.ok){ toast('Não foi possível colocar o protagonista nesta formação.'); return; }
  save(); closeModal(); if (r.saiu) toast(`${C(r.saiu).n} saiu da equipe para abrir vaga`);
  const f = protContinuar; protContinuar = null; if (f) f();
}
