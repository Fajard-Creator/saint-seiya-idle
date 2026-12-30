/* =========================================================
   TUDO NO MÁXIMO (v1.62) — pedido do dono: "a opção de colocar tudo maximizado… tudo desbloqueado no nível máximo, das coisas todas".
   Configurações → "Tudo no máximo". Ligar: guarda uma cópia inteira do progresso real neste aparelho e então coloca heróis,
   habilidades, equipamentos, cartas, materiais, moedas, História, Ascensão, Escadaria e perfil no máximo.
   Desligar: devolve a cópia, exatamente como era (o que for ganho com a opção ligada não fica). Sem a cópia, não liga nem desliga.
   ========================================================= */
const TUDO_MAX = {templos:84, moeda:99999999, item:9999, frag:999, sufixo:'-antes-do-maximo'};
const tudoMaxLigado = () => !!(S && S.tudoMax);
function tudoMaxAplicar(s){
  const nv = CONFIG.progressao.nivelMax, est = ECO.estrelas.teto, cartas = CARTAS.filter(c => c.r === 'primevo').concat(CARTAS.filter(c => c.r === 'lendario'), CARTAS.filter(c => c.r === 'epico'));
  s.plevel = Math.max(s.plevel || 1, nv); s.pxp = 0; s.gold = Math.max(s.gold || 0, TUDO_MAX.moeda); s.gems = Math.max(s.gems || 0, TUDO_MAX.moeda);
  /* heróis: todos, com nível, estrelas, habilidade, equipamento e cartas */
  s.storage = Array.isArray(s.storage) ? s.storage : []; s.cartas = Array.isArray(s.cartas) ? s.cartas : [];
  ROSTER.forEach(c => { if (!s.owned[c.id]) s.owned[c.id] = {lvl:nv, stars:est, eq:{}}; });
  for (const cid of Object.keys(s.owned)){
    const o = garantirPersonagem(s.owned[cid]); delete o.teste;
    Object.assign(o, {lvl:nv, stars:est, xp:0, capOpen:nv, habNv:HABILIDADE_NIVEL.max, copias:Math.max(o.copias || 0, 99)}); o.eq = o.eq || {};
    for (const sl of SLOTS){ const at = s.storage.find(i => i.id === o.eq[sl.id]); if (at && at.r === 'primevo'){ at.lvl = HEFESTO.max; continue; } const it = newItem(sl.id, 'primevo', HEFESTO.max); s.storage.push(it); o.eq[sl.id] = it.id; }
    o.cartas = ECO.cartas.slots.map((_, i) => { const d = cartas[i % cartas.length], k = novaCarta(d.id); k.lvl = ECO.cartas.tetoNivel[d.r]; k.stars = ECO.cartas.estrelaMax || 6; s.cartas.push(k); return k.uid; });
  }
  /* materiais e bilhetes */
  s.inv = s.inv || {}; for (const k of Object.keys(s.inv)) if (typeof s.inv[k] === 'number') s.inv[k] = Math.max(s.inv[k], TUDO_MAX.item);
  s.inv.frag = s.inv.frag || {}; ROSTER.forEach(c => { s.inv.frag[c.id] = Math.max(s.inv.frag[c.id] || 0, TUDO_MAX.frag); });
  /* História: todos os capítulos escritos, com 3 estrelas; o último fica aberto na fase final */
  const caps = HIST_CAPS.length; if ((s.chapter || 1) <= caps){ s.chapter = caps; s.stage = 29; }
  s.stars = s.stars || {}; for (let c = 1; c <= s.chapter; c++) for (let n = 1; n <= 30; n++) if (c < s.chapter || n <= s.stage) s.stars[c + '-' + n] = 3;
  /* Ascensão e Escadaria */
  s.a3d = s.a3d && typeof s.a3d === 'object' ? s.a3d : {}; s.a3d.max = Math.max(s.a3d.max || 0, TUDO_MAX.templos); s.a3d.estrelas = s.a3d.estrelas || {}; for (let n = 1; n <= s.a3d.max; n++) s.a3d.estrelas[n] = 3;
  s.escadaria = s.escadaria || {}; s.escadaria.max = Math.max(s.escadaria.max || 0, 12); s.escadaria.estrelas = s.escadaria.estrelas || {}; for (let n = 1; n <= 12; n++) s.escadaria.estrelas[n] = 3;
  s.settings.a3Livre = true; s.settings.todosTeste = true;
  if (s.perfil && typeof CONQUISTAS !== 'undefined'){ s.perfil.obtidas = CONQUISTAS.map(c => c.id); s.perfil.vistos = s.perfil.obtidas.slice(); }
  s.tudoMax = Date.now(); return s;
}
function alternarTudoMaximo(){
  const chave = SAVE_KEY + TUDO_MAX.sufixo, liga = !tudoMaxLigado();
  try {
    if (liga){
      if (S.testeMax) alternarTesteMax();   /* a opção antiga, só de heróis, sai antes para a cópia guardar os níveis reais */
      const real = JSON.stringify(S); localStorage.setItem(chave, real); if (localStorage.getItem(chave) !== real) throw new Error('cópia não confere');
      const novo = tudoMaxAplicar(JSON.parse(real)); S = novo;
    } else {
      const real = localStorage.getItem(chave); if (!real){ toast('Não encontrei a cópia do progresso real neste navegador. Nada foi alterado.'); return false; }
      const antes = S.settings, volta = migrateSave(JSON.parse(real)); volta.settings = Object.assign({}, volta.settings, antes, {a3Livre:volta.settings.a3Livre, todosTeste:volta.settings.todosTeste}); S = volta;
    }
  } catch (e){ console.warn('tudo no máximo', e); toast('Não foi possível guardar a cópia do seu progresso. Nada foi alterado.'); return false; }
  if (!save() && liga){ try { S = migrateSave(JSON.parse(localStorage.getItem(chave))); } catch (_){} save(); return false; }
  if (!liga) try { localStorage.removeItem(chave); } catch (_){}
  if (typeof prepararEscadaria === 'function') prepararEscadaria(S);
  renderAll(); if ($('s-config') && $('s-config').classList.contains('on')) render_config();
  toast(liga ? 'Tudo no máximo: heróis, equipamentos, cartas, templos e materiais liberados' : 'Seu progresso real voltou'); return true;
}
function tudoMaxHTML(){
  const on = tudoMaxLigado();
  return `<section class="cfg-g cfg-max${on ? ' on' : ''}"><h4 class="kicker">Tudo no máximo</h4>
    <p class="note">${on ? 'Está tudo liberado. Ao desligar, seu progresso real volta como era; o que você ganhar agora não fica.' : `Libera todos os heróis no nível ${CONFIG.progressao.nivelMax} e ${ECO.estrelas.teto}★, equipamentos, cartas, materiais, História, Escadaria e templos. Seu progresso real fica guardado e volta ao desligar.`}</p>
    <button id="cfg-tudo-max" class="btn ${on ? '' : 'gold'}" aria-pressed="${on}" onclick="alternarTudoMaximo()">${on ? 'Voltar ao meu progresso' : 'Maximizar tudo'}</button></section>`;
}
