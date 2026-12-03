/* ---------------- INIMIGOS ---------------- */
function boneP(d, w = 4.5){
  return `<path d="${d}" stroke="#24160b" stroke-width="${w + 2}" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="${d}" stroke="#e9e1cc" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}
function skeletonSVG(el, head){
  const D = '#24160b', B = '#e9e1cc';
  let p = '';
  p += `<rect x="86.3" y="16" width="3.4" height="146" rx="1.5" fill="url(#wood)"/><path d="M88 4 L94 20 L88 25 L82 20Z" fill="url(#m-rust)" stroke="${D}"/>`;
  p += `<path d="M47 108 Q60 104 73 108 L76 128 L66 124 L60 132 L54 124 L44 128Z" fill="#4a2a22" stroke="${D}" stroke-width=".8" opacity=".95"/>`;
  p += boneP('M54 118 L52 139 L51 158') + boneP('M66 118 L68 139 L69 158');
  p += `<circle cx="52" cy="139" r="3.4" fill="${B}" stroke="${D}"/><circle cx="68" cy="139" r="3.4" fill="${B}" stroke="${D}"/>
        <path d="M46 157h10v5H44z M64 157h10l2 5H64z" fill="${B}" stroke="${D}" stroke-width=".8"/>`;
  p += `<path d="M50 110 Q60 104 70 110 L68 121 Q60 117 52 121Z" fill="${B}" stroke="${D}"/>`;
  p += boneP('M60 66 V110', 3.5);
  for (let i = 0; i < 5; i++){ const y = 74 + i * 7; p += boneP(`M60 ${y} Q46 ${y + 1} 47 ${y + 6}`, 2.6) + boneP(`M60 ${y} Q74 ${y + 1} 73 ${y + 6}`, 2.6); }
  p += boneP('M45 71 L39 91 L37 107') + boneP('M75 71 L81 91 L83 107');
  p += `<circle cx="45" cy="71" r="4.5" fill="${B}" stroke="${D}"/><circle cx="75" cy="71" r="4.5" fill="${B}" stroke="${D}"/>`;
  p += `<path d="M46 46 Q44 26 60 25 Q76 26 74 46 Q74 54 68 56 L68 62 L52 62 L52 56 Q46 54 46 46Z" fill="${B}" stroke="${D}"/>
        <ellipse cx="54" cy="45" rx="4" ry="4.6" fill="#170c0c"/><ellipse cx="66" cy="45" rx="4" ry="4.6" fill="#170c0c"/>
        <circle cx="54" cy="45.5" r="5" fill="url(#glow-red)"/><circle cx="66" cy="45.5" r="5" fill="url(#glow-red)"/>
        <circle cx="54" cy="45.5" r="1.4" fill="#ffd0c0"/><circle cx="66" cy="45.5" r="1.4" fill="#ffd0c0"/>
        <path d="M60 49 l-2.2 5 h4.4z" fill="#170c0c"/><path d="M53 58.5 H67 M55.5 56v5 M58.5 56v5 M61.5 56v5 M64.5 56v5" stroke="${D}" stroke-width=".8"/>`;
  p += `<path d="M44 44 Q42 24 60 22.5 Q78 24 76 44 Q70 33 60 32.5 Q50 33 44 44Z" fill="url(#m-rust)" stroke="${D}"/>
        <path d="M40 30 Q44 6 60 5 Q72 6 78 18 L70 16 L74 26 L64 18 L62 24Z" fill="#3a1a1a" stroke="${D}" stroke-width=".8"/>`;
  p += `<circle cx="36" cy="102" r="22" fill="url(#m-rust)" stroke="${D}" stroke-width="1.5"/><circle cx="36" cy="102" r="17" fill="none" stroke="${D}" stroke-opacity=".5"/>
        ${emblem(el, 36, 102, 1.1, ELEM[el].c)}<path d="M24 92 l6 4 M44 112 l-5-2" stroke="${D}" stroke-width="1.2"/>`;
  p += `<circle cx="83" cy="109" r="3.8" fill="${B}" stroke="${D}"/>`;
  return `<svg viewBox="${head ? '36 14 48 48' : '0 0 120 170'}">${p}</svg>`;
}
function harpySVG(el, head){
  const D = '#24160b';
  const wing = 'M48 76 Q22 46 4 60 Q12 66 7 74 Q18 77 12 87 Q25 88 21 99 Q35 97 34 108 Q44 100 52 94Z';
  let p = `<path d="${wing}" fill="url(#harpy)" stroke="${D}" stroke-width="1"/>
    <path d="${wing}" transform="translate(120 0) scale(-1 1)" fill="url(#harpy)" stroke="${D}" stroke-width="1"/>
    <path d="M44 70 Q26 62 12 64 M44 80 Q30 78 18 82 M46 88 Q36 90 26 96 M76 70 Q94 62 108 64 M76 80 Q90 78 102 82 M74 88 Q84 90 94 96" stroke="rgba(0,0,0,.3)" fill="none"/>`;
  p += `<path d="M54 120 L50 150 M66 120 L70 150" stroke="#24160b" stroke-width="6" stroke-linecap="round"/><path d="M54 120 L50 150 M66 120 L70 150" stroke="#c9a23a" stroke-width="4" stroke-linecap="round"/>
        <path d="M50 150 l-7 8 M50 150 l0 10 M50 150 l6 8 M70 150 l-6 8 M70 150 l0 10 M70 150 l7 8" stroke="#2a2016" stroke-width="2.4" stroke-linecap="round"/>`;
  p += `<path d="M44 72 Q60 64 76 72 L75 116 Q60 128 45 116Z" fill="url(#harpy)" stroke="${D}" stroke-width="1.1"/>
        <path d="M46 104 q3.5 7 7 0 q3.5 7 7 0 q3.5 7 7 0 q3.5 7 7 0 M47 92 q3.3 6 6.6 0 q3.3 6 6.6 0 q3.3 6 6.6 0 q3.3 6 6.6 0" fill="none" stroke="rgba(0,0,0,.35)"/>
        ${emblem(el, 60, 82, .5, ELEM[el].c)}`;
  p += `<path d="M38 52 Q30 26 48 18 Q60 8 74 18 Q92 26 82 54 L78 70 Q72 58 70 46 L50 46 Q48 58 42 70Z" fill="#26301a" stroke="${D}"/>
        <rect x="55" y="57" width="10" height="11" fill="#a9a088"/>
        <ellipse cx="60" cy="45" rx="13.5" ry="15.5" fill="#cfc6a8" stroke="${D}"/>
        <path d="M48.5 41 L57 44 M71.5 41 L63 44" stroke="#1a1a10" stroke-width="1.8" stroke-linecap="round"/>
        <ellipse cx="54" cy="47" rx="3.2" ry="2.4" fill="#ffd23a"/><ellipse cx="66" cy="47" rx="3.2" ry="2.4" fill="#ffd23a"/>
        <rect x="53.4" y="45" width="1.2" height="4" fill="#111"/><rect x="65.4" y="45" width="1.2" height="4" fill="#111"/>
        <path d="M54 55 Q60 59 66 55" stroke="#5a1a1a" stroke-width="1.4" fill="#5a1a1a"/><path d="M56 55.6 l1 2.4 1-2 M62 55.8 l1 2 1-2.2" stroke="#fff" stroke-width=".8" fill="none"/>
        <path d="M46 34 Q52 24 60 26 Q68 24 74 34 Q66 30 60 32 Q54 30 46 34Z" fill="#26301a"/>`;
  return `<svg viewBox="${head ? '36 14 48 48' : '0 0 120 170'}">${p}</svg>`;
}
function satyrSVG(el, head){
  const D = '#24160b', S = '#c48a5e';
  let p = `<path d="M80 112 L97 48 Q101 36 92 38 L84 46 L78 108Z" fill="url(#wood)" stroke="${D}"/><circle cx="92" cy="52" r="2" fill="#3f240e"/><circle cx="88" cy="70" r="1.6" fill="#3f240e"/>`;
  const leg = 'M46 110 Q40 130 50 138 L46 156 L55 156 L59 136 Q60 122 58 110Z';
  p += `<path d="${leg}" fill="url(#fur)" stroke="${D}"/><path d="${leg}" transform="translate(120 0) scale(-1 1)" fill="url(#fur)" stroke="${D}"/>
        <path d="M44 155h12l1 6H43z M64 155h12l1 6H63z" fill="#1e140c"/>
        <path d="M46 118 l4 3 M50 126 l4 2 M70 118 l-4 3 M66 126 l-4 2" stroke="rgba(0,0,0,.35)"/>`;
  p += `<path d="M42 70 Q60 62 78 70 L76 112 Q60 116 44 112Z" fill="${S}" stroke="${D}" stroke-width="1.2"/>
        <path d="M47 82 Q53 88 60 83 Q67 88 73 82 M60 86 V108 M52 96 Q60 99 68 96" stroke="${D}" stroke-opacity=".35" fill="none"/>
        <path d="M42 72 L78 106" stroke="#5f9b4c" stroke-width="4"/><path d="M42 72 L78 106" stroke="#2f5a24" stroke-width="4" stroke-dasharray="2 4"/>
        ${emblem(el, 50, 98, .45, ELEM[el].c)}`;
  p += `<path d="M37 72 Q32 86 33 106 L41 106 Q42 86 45 74Z" fill="${S}" stroke="${D}"/><path d="M83 72 Q88 86 87 106 L79 106 Q78 86 75 74Z" fill="${S}" stroke="${D}"/>
        <circle cx="37" cy="109" r="4.4" fill="${S}" stroke="${D}"/><circle cx="83" cy="109" r="4.4" fill="${S}" stroke="${D}"/>`;
  p += `<rect x="55" y="56" width="10" height="12" fill="${shade(S, -.2)}"/>
        <path d="M44 47 L36 40 L45 43Z M76 47 L84 40 L75 43Z" fill="${S}" stroke="${D}" stroke-width=".8"/>
        <ellipse cx="60" cy="45" rx="14.5" ry="16" fill="${S}" stroke="${D}"/>
        <path d="M46 50 Q48 68 60 70 Q72 68 74 50 Q70 60 60 60 Q50 60 46 50Z" fill="#4a301a" stroke="${D}" stroke-width=".8"/>
        <ellipse cx="54" cy="46" rx="3" ry="2.4" fill="#fff"/><ellipse cx="66" cy="46" rx="3" ry="2.4" fill="#fff"/>
        <circle cx="54.4" cy="46.3" r="1.7" fill="#c06a10"/><circle cx="66.4" cy="46.3" r="1.7" fill="#c06a10"/>
        <path d="M50 41 L57 43 M70 41 L63 43" stroke="#2a1a0e" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M55 55 Q60 58 65 55" stroke="#2a1a0e" stroke-width="1.2" fill="none"/>
        <path d="M46 36 Q44 26 52 24 Q58 22 60 28 Q62 22 68 24 Q76 26 74 36 Q70 30 60 32 Q50 30 46 36Z" fill="#4a301a"/>
        <path d="M49 31 Q38 22 42 10 Q46 6 48 12 Q44 20 54 27Z" fill="#d8c8a0" stroke="${D}" stroke-width=".9"/>
        <path d="M71 31 Q82 22 78 10 Q74 6 72 12 Q76 20 66 27Z" fill="#d8c8a0" stroke="${D}" stroke-width=".9"/>`;
  return `<svg viewBox="${head ? '36 8 48 48' : '0 0 120 170'}">${p}</svg>`;
}
function cyclopsSVG(el, head){
  const D = '#24160b', S = 'url(#cyc)', s = '#b08a6e';
  let p = '';
  p += `<path d="M90 120 L112 30 Q116 18 106 16 Q96 20 98 30 L82 116Z" fill="url(#wood)" stroke="${D}"/>
        ${[[108,26],[103,46],[99,62],[110,40]].map(([x,y])=>`<path d="M${x} ${y} l6 -3 -2 6z" fill="url(#m-silver)" stroke="${D}" stroke-width=".6"/>`).join('')}`;
  p += `<path d="M38 118 L36 156 L54 156 L56 120Z M64 120 L66 156 L84 156 L82 118Z" fill="${s}" stroke="${D}"/>
        <path d="M33 155h23l1 7H31z M64 155h23l2 7H63z" fill="#5a3a22" stroke="${D}"/>`;
  p += `<path d="M28 68 Q60 50 92 68 Q102 100 88 122 L32 122 Q18 100 28 68Z" fill="${S}" stroke="${D}" stroke-width="1.4"/>
        <path d="M40 98 Q60 120 80 98" fill="none" stroke="${D}" stroke-opacity=".3"/><path d="M44 78 Q52 84 60 78 Q68 84 76 78" fill="none" stroke="${D}" stroke-opacity=".35"/>
        <path d="M32 112 L88 112 L92 132 L76 128 L66 136 L56 128 L44 134 L30 130Z" fill="#6b4a2e" stroke="${D}"/>
        <path d="M30 70 L88 112" stroke="#5a3a22" stroke-width="4"/>${emblem(el, 60, 122, .55, ELEM[el].c)}`;
  p += `<path d="M28 70 Q14 88 18 114 L28 114 Q28 94 36 78Z" fill="${S}" stroke="${D}"/><circle cx="22" cy="117" r="7" fill="${s}" stroke="${D}"/>
        <path d="M92 70 Q104 86 92 112 L84 108 Q90 92 84 78Z" fill="${S}" stroke="${D}"/><circle cx="88" cy="113" r="7" fill="${s}" stroke="${D}"/>`;
  p += `<ellipse cx="42" cy="44" rx="3" ry="5" fill="${s}" stroke="${D}"/><ellipse cx="78" cy="44" rx="3" ry="5" fill="${s}" stroke="${D}"/>
        <ellipse cx="60" cy="44" rx="18" ry="19" fill="${S}" stroke="${D}" stroke-width="1.2"/>
        <path d="M46 37 Q60 30 74 37 L72 40 Q60 35 48 40Z" fill="#5a3a22"/>
        <ellipse cx="60" cy="44" rx="8" ry="7" fill="#fff" stroke="${D}"/><circle cx="60" cy="44.5" r="4.5" fill="#d87a10"/><circle cx="60" cy="44.5" r="2.2" fill="#111"/><circle cx="61.6" cy="42.8" r="1.1" fill="#fff"/>
        <path d="M50 55 Q60 62 70 55 L68 58 Q60 64 52 58Z" fill="#3a1a12"/><path d="M52 56 l1.5 4 1.5-3.5 M66 56 l-1.5 4 -1.5-3.5" fill="#fff8e0"/>
        <path d="M54 27 Q56 20 60 26 Q63 19 66 27" stroke="#3a2a1a" fill="none"/>`;
  return `<svg viewBox="${head ? '36 16 48 48' : '0 0 120 170'}">${p}</svg>`;
}
function unitSVG(u, head){
  if (u.side === 'enemy' && typeof sprite2dInimigo === 'function'){ const k = sprite2dInimigo(u.key); if (k) return head ? sprite2dMiniHTML(k) : `<img class="sp2d-img" src="${ASSETS_IMG[SPRITES_2D[k].poses.idle.k]}" alt="">`; }
  if (head && typeof sprite2dChave === 'function'){ const k = sprite2dChave(u); if (k) return SP2D.rostoHTML(k); }   /* rosto da arte pintada (batalha) */
  if (u.side === 'hero') return heroSVG(C(u.cid), { tier: tier(u.cid), head });
  const e = ENEMIES[u.key];
  if (!e.art) return heroSVG(e.look, { head });
  switch (e.art){
    case 'esqueleto': return skeletonSVG(e.el, head);
    case 'harpia': return harpySVG(e.el, head);
    case 'satiro': return satyrSVG(e.el, head);
    case 'ciclope': return cyclopsSVG(e.el, head);
    default: return heroSVG(e.look, { head });
  }
}

/* ---------------- ITENS ---------------- */
function itemSVG(slot, r){
  const col = RAR[r].hex, d = '#24160b', F = `url(#cr-${r === 'mitico' ? 'lendario' : r})`;
  /* v0.11.1: ícone pintado do tipo de peça (Astra), com um halo discreto da cor da raridade; sem ele, o desenho antigo */
  const pint = typeof ASSETS_IMG === 'object' && (ASSETS_IMG['icones/eq-' + slot + (r === 'primevo' ? '-primevo' : '')] || ASSETS_IMG['icones/eq-' + slot]);
  if (pint) return `<svg viewBox="0 0 36 36"><circle cx="18" cy="19" r="15" fill="${col}" opacity="${r === 'comum' ? .06 : .16}"/><image href="${pint}" x="1" y="1" width="34" height="34" preserveAspectRatio="xMidYMid meet"/></svg>`;
  const m = {
    arma:`<path d="M10 27 L13 30 L30 9 L31 5 L27 6Z" fill="url(#m-silver)" stroke="${d}"/><path d="M8 23 l9 9" stroke="${F}" stroke-width="3.4" stroke-linecap="round"/><path d="M6 31 l4-4" stroke="#4a2c14" stroke-width="3"/>`,
    elmo:`<path d="M9 22Q8 6 18 6t9 16l-1 8h-4v-8h-8v8h-4z" fill="${F}" stroke="${d}"/><path d="M10 10Q18-1 29 8" fill="none" stroke="#a3202f" stroke-width="3.6"/><path d="M12 12q3-4 7-4" stroke="#fff" stroke-opacity=".6" fill="none"/>`,
    peitoral:`<path d="M8 6q10 4 20 0l2 22H6z" fill="${F}" stroke="${d}"/><path d="M12 14q3 4 6 0 3 4 6 0" fill="none" stroke="${d}"/><path d="M10 9q2 8 1 16" stroke="#fff" stroke-opacity=".4" fill="none"/>`,
    grevas:`<rect x="8" y="6" width="8" height="24" rx="3" fill="${F}" stroke="${d}"/><rect x="20" y="6" width="8" height="24" rx="3" fill="${F}" stroke="${d}"/>`,
    anel:`<circle cx="18" cy="21" r="9" fill="none" stroke="${d}" stroke-width="6"/><circle cx="18" cy="21" r="9" fill="none" stroke="url(#m-gold)" stroke-width="4"/><path d="M14 9l4-5 4 5-4 3z" fill="${col}" stroke="${d}"/>`,
    amuleto:`<path d="M8 4q10 12 20 0" fill="none" stroke="url(#m-gold)" stroke-width="2"/><circle cx="18" cy="21" r="9" fill="${F}" stroke="${d}"/><circle cx="18" cy="21" r="4" fill="#fff" opacity=".35"/>`
  };
  return `<svg viewBox="0 0 36 36">${m[slot]}</svg>`;
}
