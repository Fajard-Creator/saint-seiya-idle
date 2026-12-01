/* =========================================================
   ARTE PROCEDURAL (SVG) — heróis, inimigos, itens, emblemas
   Todas as artes são originais, em estilo hoplita estilizado.
   ========================================================= */

function shade(hex, p){
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = p < 0 ? 0 : 255, a = Math.abs(p);
  r = Math.round((t - r) * a + r); g = Math.round((t - g) * a + g); b = Math.round((t - b) * a + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/* Gradientes globais (um único <svg> invisível no documento) */
function buildDefs(){
  const st = stops => stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('');
  const lg = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${st(stops)}</linearGradient>`;
  const rg = (id, stops) => `<radialGradient id="${id}">${st(stops)}</radialGradient>`;
  let s = '';
  s += lg('m-bronze', [[0,'#5e3410'],[.28,'#c08440'],[.46,'#ffe2a6'],[.6,'#d49c52'],[1,'#56300e']], 1, 0);
  s += lg('m-silver', [[0,'#3e464f'],[.28,'#a2adb8'],[.46,'#ffffff'],[.6,'#b8c2cc'],[1,'#363d45']], 1, 0);
  s += lg('m-gold',   [[0,'#6e4206'],[.28,'#e2b23a'],[.46,'#fff6c8'],[.6,'#f0c048'],[1,'#6a3f05']], 1, 0);
  s += lg('m-dark',   [[0,'#0f0d15'],[.28,'#3a3648'],[.46,'#857f9c'],[.6,'#46415a'],[1,'#0c0a12']], 1, 0);
  s += lg('m-rust',   [[0,'#2c1a0c'],[.3,'#7a5530'],[.48,'#b08654'],[.64,'#6e4c2a'],[1,'#26160a']], 1, 0);
  s += lg('wood', [[0,'#3f240e'],[.5,'#946232'],[1,'#3f240e']], 1, 0);
  s += lg('linen', [[0,'#fffaf0'],[1,'#c9bc9e']]);
  s += lg('marble', [[0,'#fbf7ee'],[.5,'#e6dfcf'],[1,'#b9ae96']]);
  s += lg('fur', [[0,'#8a6440'],[1,'#4a301a']]);
  s += lg('harpy', [[0,'#7d8a4a'],[.5,'#4e5a2a'],[1,'#2c3416']]);
  s += lg('cyc', [[0,'#c9a184'],[1,'#8a6248']]);
  for (const k in ELEM){
    const c = ELEM[k].c;
    s += lg('c-' + k, [[0, shade(c, .3)], [1, shade(c, -.35)]]);
    s += lg('cd-' + k, [[0, shade(c, -.15)], [1, shade(c, -.65)]]);
    s += rg('a-' + k, [[0, shade(c, .4), .75], [.55, c, .3], [1, c, 0]]);
  }
  for (const k in RAR){
    if (k === 'mitico') continue;
    const c = RAR[k].hex;
    s += lg('cr-' + k, [[0, shade(c, .15)], [1, shade(c, -.5)]]);
  }
  s += lg('cr-mitico', [[0,'#ff5f6d'],[.2,'#ffc371'],[.4,'#f9f871'],[.6,'#5ee7a0'],[.8,'#4fc3f7'],[1,'#a78bfa']], 1, 1);
  s += rg('glow-w', [[0,'#fff',.9],[.4,'#fff',.35],[1,'#fff',0]]);
  s += rg('glow-red', [[0,'#ff6a50',.9],[1,'#ff2a1a',0]]);
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${s}</defs></svg>`;
}

const EMB = {
  fogo:'M0-10C6-4 8 2 4 8C2 10-2 10-4 8C-8 2-4-2 0-10Z',
  agua:'M0-10C5-3 7 2 5 6A7 7 0 0 1-5 6C-7 2-5-3 0-10Z',
  gelo:'M-1.2-10h2.4v20h-2.4zM-9.3-4.2l1.2-2.1 17.4 10.1-1.2 2.1zM-9.3 4.2l17.4-10.1 1.2 2.1-17.4 10.1z',
  natureza:'M-8 8C-9-4 0-10 9-10C9 2 1 9-8 8Z',
  terra:'M-10 8L-3-6L1 0L4-4L10 8Z',
  metal:'M0-10L3-7H7V-3L10 0L7 3V7H3L0 10L-3 7H-7V3L-10 0L-7-3V-7H-3Z',
  luz:'M0-10l2 6 6-2-2 6 6 2-6 2 2 6-6-2-2 6-2-6-6 2 2-6-6-2 6-2-2-6 6 2z',
  sombra:'M3-9A9 9 0 1 0 3 9A7 7 0 1 1 3-9Z'
};
function emblem(el, x, y, s, fill, stroke = '#2a1a0e'){
  return `<path transform="translate(${x} ${y}) scale(${s})" d="${EMB[el]}" fill="${fill}" stroke="${stroke}" stroke-width="${(0.9 / s).toFixed(2)}" stroke-linejoin="round"/>`;
}
function emblemIcon(el, size = 14){
  return `<svg viewBox="-12 -12 24 24" width="${size}" height="${size}">${emblem(el, 0, 0, 1, ELEM[el].c, 'rgba(0,0,0,.6)')}</svg>`;
}

/* ---------------- HERÓIS (e inimigos humanoides) ---------------- */
function heroSVG(c, o = {}){
  if (typeof o === 'number') o = { tier: o };
  const t = o.tier || 0, el = c.el, ec = ELEM[el].c, cor = !!c.corrupted;
  const D = '#24160b';
  const metalId = cor ? 'm-dark' : (c.r === 'mitico' || el === 'luz') ? 'm-gold' : el === 'metal' ? 'm-silver' : 'm-bronze';
  const M = `url(#${metalId})`, CL = `url(#c-${el})`;
  const skin = c.skin, sk2 = shade(skin, -.22);
  const capeFill = cor ? 'url(#cd-sombra)' : t >= 1 ? `url(#cr-${c.r})` : `url(#cd-${el})`;
  const crestFill = cor ? '#4a0c14' : t >= 1 ? `url(#cr-${c.r})` : '#a3202f';
  const cls = c.cls;
  const longHair = cls === 'mago' || cls === 'curandeiro';
  const helm = cls === 'tanque' || cls === 'guerreiro';
  const view = o.head ? '36 14 48 48' : '0 0 120 170';
  let p = '';

  /* aura / halo */
  if (t >= 2 || c.special) p += `<ellipse class="aura" cx="60" cy="100" rx="58" ry="74" fill="url(#a-${el})"/>`;
  if (c.special) p += `<circle cx="60" cy="42" r="25" fill="none" stroke="url(#cr-mitico)" stroke-width="2.5" opacity=".9"/>`;

  /* capa */
  p += `<path d="M42 68 Q30 112 26 160 Q60 168 94 160 Q90 112 78 68Z" fill="${capeFill}" stroke="${D}" stroke-width="1.2"/>
        <path d="M50 82 Q44 120 41 160 M70 82 Q76 120 79 160 M60 80 V165" stroke="rgba(0,0,0,.22)" stroke-width="1.6" fill="none"/>`;

  /* armas/itens nas costas */
  if (cls === 'tanque') p += `<rect x="86.3" y="14" width="3.4" height="150" rx="1.5" fill="url(#wood)" stroke="${D}" stroke-width=".5"/><path d="M88 1 L94 18 L88 23 L82 18Z" fill="${M}" stroke="${D}" stroke-width=".9"/>`;
  if (cls === 'guerreiro') p += `<ellipse cx="60" cy="92" rx="27" ry="29" fill="${M}" stroke="${D}" stroke-width="1.5"/><ellipse cx="60" cy="92" rx="21" ry="23" fill="none" stroke="${D}" stroke-opacity=".4"/>`;
  if (cls === 'arqueiro') p += `<g transform="rotate(22 60 80)"><rect x="66" y="52" width="10" height="46" rx="3" fill="#6b4524" stroke="${D}"/><path d="M68 52 l-2-9 4 3z M72 52 l0-10 3 4z M75 52 l2-9 1 5z" fill="${shade(ec,.2)}" stroke="${D}" stroke-width=".5"/></g>`;
  if (longHair) p += `<path d="M42 40 Q40 22 60 21 Q80 22 78 40 L83 78 Q70 84 60 79 Q50 84 37 78Z" fill="${c.hair}" stroke="${D}" stroke-width="1"/><path d="M46 50 Q44 66 42 76 M74 50 Q76 66 78 76" stroke="rgba(0,0,0,.25)" fill="none"/>`;
  if (cls === 'assassino') p += `<path d="M40 52 Q37 21 60 19 Q83 21 80 52 L85 74 Q60 67 35 74Z" fill="url(#cd-${el})" stroke="${D}" stroke-width="1"/>`;

  /* pernas */
  p += `<path d="M49 122h9v18h-9z M62 122h9v18h-9z" fill="${skin}" stroke="${D}" stroke-width=".8"/>
        <path d="M48.5 138 Q53.5 134.5 58.5 138 L57.5 158 L49.5 158Z" fill="${M}" stroke="${D}" stroke-width="1"/>
        <path d="M61.5 138 Q66.5 134.5 71.5 138 L70.5 158 L62.5 158Z" fill="${M}" stroke="${D}" stroke-width="1"/>
        <circle cx="53.5" cy="139.5" r="4" fill="${M}" stroke="${D}" stroke-width=".8"/><circle cx="66.5" cy="139.5" r="4" fill="${M}" stroke="${D}" stroke-width=".8"/>
        <path d="M47 157h12l1 6H45z M61 157h12l2 6H60z" fill="#4a2c14" stroke="${D}" stroke-width=".8"/>`;

  /* quíton + ptéryges */
  p += `<path d="M43 108 L77 108 L80.5 132 Q60 137 39.5 132Z" fill="url(#linen)" stroke="${D}" stroke-width=".8"/>`;
  for (let i = 0; i < 7; i++) p += `<rect x="${44.4 + i * 4.45}" y="109" width="4.1" height="18" rx="1.6" fill="${CL}" stroke="${D}" stroke-width=".6"/>`;
  p += `<path d="M44 125 H76" stroke="${t >= 1 ? 'url(#m-gold)' : 'rgba(0,0,0,.25)'}" stroke-width="1.2"/>`;

  /* couraça */
  p += `<path d="M40 70 Q60 62 80 70 L78 92 Q77 104 75 110 L45 110 Q43 104 42 92Z" fill="${M}" stroke="${D}" stroke-width="1.3"/>
        <path d="M46 82 Q53 89 60 83 Q67 89 74 82" fill="none" stroke="${D}" stroke-opacity=".45" stroke-width="1.1"/>
        <path d="M51 97 Q60 100 69 97" fill="none" stroke="${D}" stroke-opacity=".28"/>
        <path d="M46 74 Q50 70 56 70 Q50 80 48 98 Q45 90 46 74Z" fill="#fff" opacity=".22"/>
        ${emblem(el, 60, 92, .45, cor ? '#ff3b2f' : ec)}
        <rect x="44" y="104" width="32" height="6" rx="2" fill="#4a2c14" stroke="${D}" stroke-width=".8"/>
        <circle cx="60" cy="107" r="3.2" fill="url(#m-gold)" stroke="${D}" stroke-width=".6"/>`;

  /* braços */
  p += `<path d="M37 72 Q33 82 33 94 L41 94 Q41 84 44 75Z" fill="${skin}" stroke="${D}" stroke-width=".9"/>
        <path d="M33 93h8l-.5 14h-7z" fill="${skin}" stroke="${D}" stroke-width=".9"/>
        <rect x="32.3" y="96" width="9.2" height="8" rx="2" fill="${M}" stroke="${D}" stroke-width=".7"/>
        <path d="M83 72 Q87 82 87 94 L79 94 Q79 84 76 75Z" fill="${skin}" stroke="${D}" stroke-width=".9"/>
        <path d="M79 93h8l-.5 14h-7z" fill="${skin}" stroke="${D}" stroke-width=".9"/>
        <rect x="78.5" y="96" width="9.2" height="8" rx="2" fill="${M}" stroke="${D}" stroke-width=".7"/>
        <path d="M32 75 Q33 64 45 65 L47 73 Q40 72 32 75Z" fill="${M}" stroke="${D}" stroke-width="1"/>
        <path d="M88 75 Q87 64 75 65 L73 73 Q80 72 88 75Z" fill="${M}" stroke="${D}" stroke-width="1"/>`;

  /* pescoço e cabeça */
  const iris = cor ? '#ff3b2f' : longHair || cls === 'assassino' ? ec : '#3a2614';
  const eye = x => cor
    ? `<circle cx="${x}" cy="47" r="4" fill="url(#glow-red)"/><ellipse cx="${x}" cy="47" rx="2.8" ry="1.5" fill="#ff5a40"/>`
    : `<ellipse cx="${x}" cy="47" rx="3.2" ry="2.7" fill="#fff"/><circle cx="${x + .3}" cy="47.3" r="2" fill="${iris}"/><circle cx="${x + .3}" cy="47.3" r=".95" fill="#111"/><circle cx="${x + 1}" cy="46.4" r=".65" fill="#fff"/>`;
  p += `<rect x="55" y="57" width="10" height="11" fill="${sk2}"/>`;
  if (!helm) p += `<ellipse cx="45.6" cy="47" rx="2.5" ry="4" fill="${skin}" stroke="${D}" stroke-width=".7"/><ellipse cx="74.4" cy="47" rx="2.5" ry="4" fill="${skin}" stroke="${D}" stroke-width=".7"/>`;
  p += `<ellipse cx="60" cy="45" rx="14.5" ry="16" fill="${skin}" stroke="${D}" stroke-width="1"/>
        <path d="M66 31 Q76 38 74 50 Q72 58 64 61 Q72 50 66 31Z" fill="#000" opacity=".09"/>
        <ellipse cx="52" cy="53" rx="2.6" ry="1.4" fill="#e0707a" opacity=".22"/><ellipse cx="68" cy="53" rx="2.6" ry="1.4" fill="#e0707a" opacity=".22"/>
        ${eye(54)}${eye(66)}
        <path d="M50.5 42.6 Q54 40.8 57.5 42.3 M62.5 42.3 Q66 40.8 69.5 42.6" stroke="${shade(c.hair, -.2)}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
        <path d="M60 48.5 Q59 52 60.8 52.6" stroke="${sk2}" stroke-width="1" fill="none"/>
        <path d="M56.8 56 Q60 58 63.2 56" stroke="#8a4434" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;

  /* cobertura da cabeça */
  if (helm){
    p += `<path d="M33 33 Q34 5 60 3 Q86 5 87 33 Q78 24 60 23 Q42 24 33 33Z" fill="${crestFill}" stroke="${D}" stroke-width="1"/>
          <path d="M40 27 Q44 12 56 7 M48 23 Q52 11 60 7 M72 23 Q68 11 60 7 M80 27 Q76 12 64 7" stroke="rgba(0,0,0,.28)" fill="none"/>
          <rect x="57" y="19" width="6" height="8" fill="${M}" stroke="${D}" stroke-width=".7"/>
          <path fill-rule="evenodd" d="M44 52 Q41 26 60 24 Q79 26 76 52 L75 62 Q70 66.5 64 66.5 L56 66.5 Q50 66.5 45 62Z M50.5 43.3 H69.5 V51 H62.8 V65.6 H57.2 V51 H50.5Z" fill="${M}" stroke="${D}" stroke-width="1.2"/>
          <rect x="58.7" y="42.5" width="2.6" height="9.5" rx="1" fill="${M}" stroke="${D}" stroke-width=".6"/>
          <path d="M48 35 Q52 27.5 60 26.5" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  } else if (cls === 'assassino'){
    p += `<path d="M43.5 46 Q44 27 60 26.5 Q76 27 76.5 46 Q72 34 60 33.5 Q48 34 43.5 46Z" fill="url(#cd-${el})" stroke="${D}" stroke-width=".8"/>
          <path d="M45.5 50.5 Q60 53.5 74.5 50.5 L73 58 Q68 64 60 65 Q52 64 47 58Z" fill="#1c1824" stroke="${D}" stroke-width=".8"/>
          <path d="M50 56 H70" stroke="${ec}" stroke-opacity=".6"/>`;
  } else if (cls === 'arqueiro'){
    p += `<path d="M45 44 Q43 27 60 26 Q77 27 75 44 Q73 37 67 35 L64 39 L60 34 L55 39 L52 35 Q47 37 45 44Z" fill="${c.hair}" stroke="${D}" stroke-width=".8"/>
          <path d="M45.5 40 Q60 34 74.5 40" stroke="${ec}" stroke-width="3" fill="none"/>
          <path d="M74 38 Q87 26 85 13 Q80 26 72 36Z" fill="${shade(ec, .25)}" stroke="${D}" stroke-width=".6"/>`;
  } else {
    p += `<path d="M45 46 Q42 25 60 24.5 Q78 25 75 46 Q72 34 60 33 Q48 34 45 46Z" fill="${c.hair}" stroke="${D}" stroke-width=".8"/>`;
    if (cls === 'mago') p += `<path d="M46 38.5 Q60 31 74 38.5" stroke="url(#m-gold)" stroke-width="2.6" fill="none"/><path d="M60 28.5 l3.6 4.6 -3.6 4.6 -3.6 -4.6z" fill="${ec}" stroke="${D}" stroke-width=".6"/>`;
    else p += `<g fill="#5f9b4c" stroke="#2f5a24" stroke-width=".5">${[[47,39,-50],[50,35.5,-35],[54,33,-18],[66,33,18],[70,35.5,35],[73,39,50]].map(([x,y,a])=>`<ellipse cx="${x}" cy="${y}" rx="3.4" ry="1.6" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g><circle cx="60" cy="32" r="1.6" fill="url(#m-gold)"/>`;
  }

  /* armas à frente + mãos */
  const handL = `<circle cx="37" cy="109" r="4.3" fill="${skin}" stroke="${D}" stroke-width=".9"/>`;
  const handR = `<circle cx="83" cy="109" r="4.3" fill="${skin}" stroke="${D}" stroke-width=".9"/>`;
  switch (cls){
    case 'tanque':
      p += handR + `<circle cx="35" cy="104" r="25" fill="${M}" stroke="${D}" stroke-width="1.6"/>
        <circle cx="35" cy="104" r="19.5" fill="${CL}" stroke="${D}" stroke-width="1"/>
        <circle cx="35" cy="104" r="23" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" stroke-dasharray="18 140"/>
        ${emblem(el, 35, 104, 1.25, cor ? '#ff3b2f' : 'url(#m-gold)')}`;
      break;
    case 'guerreiro':
      p += handL + `<g transform="rotate(24 83 109)"><rect x="81.5" y="103" width="3" height="11" fill="#4a2c14"/><rect x="76.5" y="100.5" width="13" height="3.2" rx="1" fill="${M}" stroke="${D}" stroke-width=".6"/>
        <path d="M80.4 101 L85.6 101 L86.3 70 Q83 60 79.7 70Z" fill="url(#m-silver)" stroke="${D}" stroke-width=".8"/><path d="M83 99 V70" stroke="#fff" stroke-opacity=".6" stroke-width=".7"/></g>` + handR;
      break;
    case 'assassino':
      p += `<path d="M35.3 112 L38.7 112 L38.3 128 L37 133 L35.7 128Z" fill="url(#m-silver)" stroke="${D}" stroke-width=".7"/><rect x="33" y="110" width="8" height="2.4" rx="1" fill="${ec}"/>
            <path d="M81.3 112 L84.7 112 L84.3 128 L83 133 L81.7 128Z" fill="url(#m-silver)" stroke="${D}" stroke-width=".7"/><rect x="79" y="110" width="8" height="2.4" rx="1" fill="${ec}"/>` + handL + handR;
      break;
    case 'arqueiro':
      p += handR + `<path d="M40 66 Q20 109 40 152" stroke="#5a3418" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M40 66 L40 152" stroke="#f3ecd8" stroke-width=".7"/><rect x="27.5" y="103" width="6" height="12" rx="2" fill="${ec}" stroke="${D}" stroke-width=".6"/>` + handL;
      break;
    case 'mago':
      p += `<circle cx="37" cy="109" r="8" fill="url(#a-${el})"/>` + handL + `<rect x="81.6" y="40" width="3" height="122" rx="1.5" fill="url(#wood)" stroke="${D}" stroke-width=".5"/>
        <circle cx="83" cy="35" r="11" fill="url(#a-${el})"/><circle cx="83" cy="35" r="5.6" fill="${ec}" stroke="#fff" stroke-opacity=".75"/><circle cx="81.4" cy="33.4" r="1.7" fill="#fff" opacity=".85"/>
        <path d="M77.5 42 Q83 28 88.5 42" stroke="url(#m-gold)" stroke-width="2" fill="none"/>` + handR;
      break;
    case 'curandeiro':
      p += `<circle cx="37" cy="109" r="8" fill="url(#a-natureza)"/>` + handL + `<rect x="81.6" y="38" width="3" height="124" rx="1.5" fill="url(#linen)" stroke="${D}" stroke-width=".5"/>
        <path d="M83 37 Q74 26 69 32 Q76 34 83 41 Q90 34 97 32 Q92 26 83 37Z" fill="url(#m-gold)" stroke="${D}" stroke-width=".6"/>
        <circle cx="83" cy="29" r="9" fill="url(#a-${el})"/><circle cx="83" cy="29" r="4" fill="${ec}" stroke="#fff" stroke-opacity=".7"/>` + handR;
      break;
  }
  return `<svg viewBox="${view}"${o.style ? ` style="${o.style}"` : ''}>${p}</svg>`;
}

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
  if (u.side === 'hero') return heroSVG(C(u.cid), { tier: tier(u.cid), head });
  const e = ENEMIES[u.key];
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
