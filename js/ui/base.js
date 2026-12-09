/* =========================================================
   INTERFACE — lobby, missões, telas
   ========================================================= */
function toast(msg){ const d = document.createElement('div'); d.className = 'toast-msg'; d.innerHTML = msg; $('toast').appendChild(d); setTimeout(() => d.remove(), 2700); }
function modal(html){ $('mbox').innerHTML = html; $('modal').classList.add('on'); }
function closeModal(){ $('modal').classList.remove('on'); }
function rbadge(r){ return `<span class="rbadge ${r === 'mitico' ? 'mitico' : ''}" style="--rc:${RAR[r].c}">${RAR[r].n}</span>`; }
function elTag(el){ return `<span class="el">${emblemIcon(el, 12)}${ELEM[el].n}</span>`; }
function gainXp(n){ S.pxp += n; while (S.pxp >= S.plevel * 70){ S.pxp -= S.plevel * 70; S.plevel++; const g = ganharDiamantes(ECO.diamantes.nivelConta, `Nível de conta ${S.plevel}`); toast(`⬆ Nível de conta ${S.plevel}! +${g} 💎`); } }   /* v0.23.1: sem o gongo de nível (o sino do diamante já marca) */
