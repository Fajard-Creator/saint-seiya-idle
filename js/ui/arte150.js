/* Pinturas originais de assets/gerados. No corpo 3D, a mesma paleta usa as
   máscaras de tecido e metal da Ascensão. As armas continuam nas animações. */
const Arte150 = (() => {
  const armas = {ianthe:'Cajado da serpente', myron:'Arco de louro', damon:'Gládio e escudo', eudora:'Cajado das brasas', lykos:'Presas de gelo'};
  const trajes = {
    kallias:['Fênix', '#c33618', '#f1dcad', '#e8a447'],
    phaedra:['Mariposa', '#542a80', '#231632', '#c2a6da'],
    theron:['Astrolábio', '#192848', '#aec9e6', '#d2b475'],
    leandros:['Cidadela', '#254335', '#ac8049', '#c9a254'],
    hades:['Romã', '#7d122b', '#1d1424', '#bf9754'],
    zeus:['Águia', '#162956', '#f3e9d4', '#ffbf44'],
    poseidon:['Recife', '#037772', '#48afa2', '#e8bf89']
  };
  const id = k => 'arte150-' + k;
  const url = (k, vista) => 'assets/arte150/' + k + '-' + vista + '.webp';
  const vestido = k => !!trajes[k] && S.trajes?.[k] === id(k);
  const linear = hex => [...hex.slice(1).match(/../g).map(x => (parseInt(x,16)/255) ** 2.2), .95];
  // Só as quatro opções universais entram na enumeração do seletor comum.
  for (const [k, [nome, a, b, m]] of Object.entries(trajes)){
    Object.defineProperty(PELE3D_TRAJES, id(k), {value:{
      nome, texto:nome + ' · Cores exclusivas de ' + C(k).n + '.', a:linear(a), b:linear(b), m:linear(m), polido:.14
    }});
  }

  // Estende a mesma fila na ficha e no visor, sem duplicar a lógica de save e material.
  const filaBase = trajesHTML;
  trajesHTML = function(k, visor){
    const html = filaBase(k, visor);
    if (!html || !trajes[k]) return html;
    const bloco = document.createElement('template');
    bloco.innerHTML = html;
    const fila = bloco.content.querySelector('.trajes-fila'), t = id(k), ativo = vestido(k);
    fila.classList.add('com-exclusivo');
    fila.insertAdjacentHTML('beforeend', `<button role="radio" aria-checked="${ativo}" class="traje${ativo ? ' on' : ''}" data-t="${t}"
      style="${trajeAmostra(k,t)}" onclick="vestirTraje('${k}','${t}')"><i aria-hidden="true"></i><span>${trajes[k][0]}</span></button>`);
    return bloco.innerHTML;
  };

  function retrato(c, nivel){
    if (!vestido(c.id)) return heroSVG(c, nivel);
    return `<svg viewBox="0 0 120 170"><image href="${url(c.id,'frente')}" width="120" height="170"/></svg>`;
  }
  const vestirBase = vestirTraje;
  vestirTraje = function(k, t){
    const anterior = vestido(k);
    vestirBase(k, t);
    if (anterior === vestido(k) || detCid !== k) return;
    const figura = document.querySelector('#b-detalhe .det-palco .big > svg');
    if (figura) figura.outerHTML = retrato(C(k), tier(k));
    if (vestido(k)) vivoSoltar(); else vivoNoDetalhe(k);
  };

  function botao(k){
    if (!armas[k] && !trajes[k]) return '';
    return `<button class="btn arte-abrir" onclick="Arte150.abrir('${k}')">${armas[k] ? 'Ver herói e arma' : 'Ver traje · ' + trajes[k][0]}</button>`;
  }
  function abrir(k){
    if (!armas[k] && !trajes[k]) return;
    const vistas = [['frente','Frente'],['perfil-esq','Esquerda'],['costas','Costas'],['perfil-dir','Direita']];
    if (armas[k]) vistas.push(['arma','Arma']);
    const dlg = document.createElement('dialog');
    dlg.className = 'arte-visor';
    dlg.setAttribute('aria-label', C(k).n);
    dlg.innerHTML = `<header><b class="serif">${C(k).n}</b><button class="btn" aria-label="Fechar">✕</button></header>
      <img><strong aria-live="polite"></strong>
      <nav>${vistas.map(([,nome]) => `<button>${nome}</button>`).join('')}</nav>
      ${trajes[k] && temTrajes(k) ? '<button class="btn gold arte-vestir"></button>' : ''}`;
    const img = dlg.querySelector('img'), botoes = dlg.querySelectorAll('nav button');
    function mostrar(i){
      const [vista,nome] = vistas[i];
      img.alt = C(k).n + ' · ' + nome;
      img.src = url(k,vista);
      dlg.querySelector('strong').textContent = vista === 'arma' ? armas[k] : (trajes[k]?.[0] || C(k).n) + ' · ' + nome;
      botoes.forEach((b,j) => b.setAttribute('aria-pressed', i === j));
    }
    botoes.forEach((b,i) => b.onclick = () => mostrar(i));
    const vestir = dlg.querySelector('.arte-vestir');
    if (vestir){
      vestir.textContent = vestido(k) ? 'Voltar ao traje original' : 'Vestir ' + trajes[k][0] + ' · Aplicar cores em 3D';
      vestir.onclick = () => { vestirTraje(k, vestido(k) ? 'origem' : id(k)); dlg.close(); };
    }
    dlg.querySelector('header button').onclick = () => dlg.close();
    dlg.onclose = () => dlg.remove();
    dlg.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.stopPropagation();
      const i = [...botoes].indexOf(dlg.querySelector('[aria-pressed=true]'));
      mostrar((i + (e.key === 'ArrowLeft' ? -1 : 1) + vistas.length) % vistas.length);
    };
    document.body.append(dlg);
    mostrar(0);
    dlg.showModal();
  }
  return {botao, abrir, retrato, vestido};
})();
