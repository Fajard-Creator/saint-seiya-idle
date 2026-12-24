/* =========================================================
   INTERFACE — lobby, missões, telas
   ========================================================= */
function toast(msg){ const d = document.createElement('div'); d.className = 'toast-msg'; d.innerHTML = msg; $('toast').appendChild(d); setTimeout(() => d.remove(), 2700); }
function modal(html){ $('mbox').innerHTML = html; $('modal').classList.add('on'); }
function closeModal(){ $('modal').classList.remove('on'); }
function rbadge(r){ return `<span class="rbadge ${r === 'mitico' ? 'mitico' : ''}" style="--rc:${RAR[r].c}">${RAR[r].n}</span>`; }
function elTag(el){ return `<span class="el">${emblemIcon(el, 12)}${ELEM[el].n}</span>`; }
function gainXp(n){ S.pxp += n; while (S.pxp >= S.plevel * 70){ S.pxp -= S.plevel * 70; S.plevel++; const g = ganharDiamantes(ECO.diamantes.nivelConta, `Nível de conta ${S.plevel}`); toast(`⬆ Nível de conta ${S.plevel}! +${g} 💎`); } }   /* v0.23.1: sem o gongo de nível (o sino do diamante já marca) */

/* v1.05: faixa de bronze "Poder ▲" quando um herói fica mais forte (pesquisa Black Desert Mobile).
   Some sozinha em ~1,6 s e mostra no máximo 3 atributos que subiram. */
const FAIXA_PODER_ATRS = [['hp', 'Vida'], ['atk', 'Ataque'], ['def', 'Defesa'], ['spd', 'Velocidade']];
function fotoPoder(cid){
  try { if (!cid || !S.owned[cid] || typeof charPower !== 'function') return null; return {p:charPower(cid), s:heroStats(cid)}; } catch (e){ return null; }
}
function faixaPoder(cid, antes){
  const depois = fotoPoder(cid); if (!antes || !depois || depois.p <= antes.p) return false;
  const linhas = FAIXA_PODER_ATRS.filter(([k]) => depois.s[k] > antes.s[k]).slice(0, 3)
    .map(([k, n]) => `<div class="fp-l"><span>${n}</span><b>${antes.s[k].toLocaleString('pt-BR')} → ${depois.s[k].toLocaleString('pt-BR')}</b></div>`).join('');
  let d = document.getElementById('faixaPoder'); if (d) d.remove();
  d = document.createElement('div'); d.id = 'faixaPoder'; d.className = 'faixa-poder'; d.setAttribute('role', 'status');
  d.innerHTML = `<div class="fp-t">Poder <b>${depois.p.toLocaleString('pt-BR')}</b> <i>▲ ${(depois.p - antes.p).toLocaleString('pt-BR')}</i></div>${linhas}`;
  d.onclick = () => d.remove(); document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
  return true;
}

/* v1.32: imagem que falha em rajada (ex.: Oráculo ×10) tenta de novo até 2 vezes */
document.addEventListener('error', e => { const i = e.target; if (!(i instanceof HTMLImageElement)) return; const s = i.getAttribute('src') || ''; const t = +(i.dataset.tent || 0); if (!s || s.startsWith('data:') || t >= 2) return; i.dataset.tent = t + 1; setTimeout(() => { i.src = s.replace(/([?&])r=\d+/, '') + (s.includes('?') ? '&' : '?') + 'r=' + (t + 1); }, 350 * (t + 1)); }, true);
