/* ---------------- HADES, SENHOR DO SUBMUNDO (arte própria, baseada no mito) ----------------
   Elementos do mito: Coroa das Sombras (elmo da escuridão), bidente, almas do Érebo,
   romã (gema no peito e no cinto), manto rasgado do Estige. */
function hadesSVG(c, o = {}){
  if (typeof o === 'number') o = {tier:o};
  const D = '#04030a', G = 'url(#m-silver)', A = 'url(#hd-armor)', V = '#66D6C2', W = 'url(#hd-wing)';
  const view = o.head ? '37 5 46 46' : '0 0 120 170';
  const f = n => (+n).toFixed(1);
  const wisp = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="wisp" style="animation-delay:${d}s"><path d="M0 9C-6 5-5-2 0-10C1-5 6-3 6 2C6 6 3 9 0 9Z" fill="url(#hd-soul)"/><circle cx="0" cy="3.5" r="2.1" fill="#e6fff8" opacity=".9"/></g></g>`;
  /* pena-lâmina da asa: obsidiana com fio violeta */
  const feather = (rx, ry, tx, ty, w) => {
    const dx = tx - rx, dy = ty - ry, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    const m1x = rx + dx * .5 + nx * w, m1y = ry + dy * .5 + ny * w, m2x = rx + dx * .62 - nx * w * .35, m2y = ry + dy * .62 - ny * w * .35;
    return `<path d="M${f(rx + nx * w * .35)} ${f(ry + ny * w * .35)} Q${f(m1x)} ${f(m1y)} ${tx} ${ty} Q${f(m2x)} ${f(m2y)} ${f(rx - nx * w * .35)} ${f(ry - ny * w * .35)}Z" fill="${W}" stroke="${D}" stroke-width=".7"/>
      <path d="M${rx} ${ry} Q${f((m1x + m2x) / 2)} ${f((m1y + m2y) / 2)} ${tx} ${ty}" stroke="${V}" stroke-width=".7" fill="none" opacity=".85"/>`;
  };
  let p = `<ellipse class="aura" cx="60" cy="90" rx="60" ry="80" fill="url(#hd-aura)"/>`;
  /* asas */
  /* asa: braço sobe das costas até o "pulso"; penas-lâmina pendem dele, as externas mais longas */
  const arm = t => [46 - 35 * t, 56 - 45 * t];
  let wing = '';
  [.22, .36, .5, .64, .78, .9, 1].forEach(t => { const [x, y] = arm(t); wing += feather(x, y, f(x - 7 * t), f(y + 34 + 64 * t), 11 - 2 * t); });
  [.3, .48, .66, .84, .98].forEach(t => { const [x, y] = arm(t); wing += feather(x, y, f(x - 3 * t), f(y + 15 + 17 * t), 8); });
  wing += `<path d="M46 56 Q32 30 11 11" stroke="${W}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M46 56 Q32 30 11 11" stroke="${G}" stroke-width="1.1" fill="none"/>
    <path d="M11 11 L4 3 L13 8Z" fill="${A}" stroke="${G}" stroke-width=".5"/><circle cx="12" cy="11.5" r="1.6" fill="${V}"/>`;
  if (!o.head) p += wing + `<g transform="translate(120 0) scale(-1 1)">${wing}</g>`;
  if (!o.head) p += wisp(8, 136, .8, 0) + wisp(112, 128, .9, -.8) + wisp(18, 150, .6, -1.6) + wisp(104, 150, .7, -2.2);
  /* manto rasgado */
  p += `<path d="M44 51 Q30 100 26 150 L30 158 L34 152 L38 163 L44 154 L50 166 L56 156 L62 167 L68 155 L74 165 L80 153 L86 161 L90 151 L94 150 Q90 100 76 51Z" fill="url(#hd-cape)" stroke="${D}" stroke-width="1.1"/>
        <path d="M44.5 53 Q33 100 30 146 L34 150 Q39 104 48.5 59Z M75.5 53 Q87 100 90 146 L86 150 Q81 104 71.5 59Z" fill="url(#hd-robe)" opacity=".92"/>`;
  /* cabelo longo (atrás) */
  p += `<path d="M47 22 Q40 50 41 80 Q40 104 46 128 Q50 112 52 96 L54 58 L66 58 L68 96 Q70 112 74 128 Q80 104 79 80 Q80 50 73 22 Q60 9 47 22Z" fill="url(#hd-hair)" stroke="${D}" stroke-width=".8"/>
        <path d="M44 46 Q42 80 45 116 M76 46 Q78 80 75 116 M48 40 Q46 70 48 100 M72 40 Q74 70 72 100" stroke="#48545F" stroke-width=".6" fill="none" opacity=".65"/>`;
  /* bidente */
  p += `<rect x="89.6" y="16" width="3" height="150" rx="1.3" fill="url(#hd-shaft)" stroke="${D}" stroke-width=".5"/>`;
  [40, 70, 124, 148].forEach(y => { p += `<rect x="88.5" y="${y}" width="5.2" height="2.4" rx="1" fill="${G}" stroke="${D}" stroke-width=".4"/>`; });
  p += `<ellipse cx="91" cy="9" rx="9" ry="12" fill="url(#hd-glow)"/>
        <path d="M86 19 L96.2 19 L94.8 23.5 L87.4 23.5Z" fill="${G}" stroke="${D}" stroke-width=".5"/>
        <path d="M87 19 Q81.8 9 85.4 -1 Q86.8 9 90 18.5Z M95.2 19 Q100.4 9 96.8 -1 Q95.4 9 92.2 18.5Z" fill="${A}" stroke="${D}" stroke-width=".6"/>
        <path d="M85.6 0 Q86.8 9 89.6 17 M96.6 0 Q95.4 9 92.6 17" stroke="${V}" stroke-width=".8" fill="none"/>
        <path d="M91.1 17 Q88.8 11.5 91.1 4.5 Q93.4 11.5 91.1 17Z" fill="#DCE5EA" opacity=".95"/>`;
  /* pernas longas: grevas com joelheira em ponta e aletas */
  const leg = `<path d="M49 86 L58 86 L57 120 L51 120Z" fill="#141020" stroke="${D}" stroke-width=".7"/>
     <path d="M48 90 L53 88 L52 116 L48 112Z" fill="${A}" stroke="${G}" stroke-width=".5"/>
     <path d="M50.5 125 L57.5 125 L57 154 L51.5 154Z" fill="${A}" stroke="${D}" stroke-width=".8"/>
     <path d="M54 128 V150" stroke="${V}" stroke-width=".7" opacity=".85"/>
     <path d="M49 117 L54.5 110 L59 117 L57 126.5 L51 126.5Z" fill="${A}" stroke="${G}" stroke-width=".7"/>
     <path d="M50 118 L43 108 L51.5 114Z" fill="${A}" stroke="${G}" stroke-width=".5"/>
     <path d="M51 150 L45.5 144.5 L52 148Z" fill="${A}" stroke="${G}" stroke-width=".4"/>
     <path d="M50 153 L58.5 153 L60 160 L43.5 163.5 Q46 157 50 153Z" fill="#0b0912" stroke="${G}" stroke-width=".6"/>`;
  p += leg + `<g transform="translate(120 0) scale(-1 1)">${leg}</g>`;
  /* faldas: painel violeta e lâminas */
  p += `<path d="M53 84 L67 84 L69 123 L60 129 L51 123Z" fill="url(#hd-robe)" stroke="${D}" stroke-width=".7"/>
        <path d="M51.2 121.5 L60 127.5 L68.8 121.5" fill="none" stroke="${G}" stroke-width=".9"/><path d="M60 88 V125" stroke="${V}" stroke-width=".5" opacity=".6"/>`;
  const fauld = `<path d="M44 82 L52 84 L50 118 L45 110Z" fill="${A}" stroke="${G}" stroke-width=".6"/><path d="M40 80 L46 82 L42 112 L38 100Z" fill="${A}" stroke="${G}" stroke-width=".55"/>`;
  p += fauld + `<g transform="translate(120 0) scale(-1 1)">${fauld}</g>`;
  p += `<path d="M44 79 Q60 84 76 79 L76 85.5 Q60 90.5 44 85.5Z" fill="${A}" stroke="${G}" stroke-width=".8"/>
        <circle cx="60" cy="86" r="3.6" fill="${G}" stroke="${D}" stroke-width=".6"/><circle cx="60" cy="86" r="2" fill="url(#hd-gem)"/>`;
  /* couraça angular, cintura fina */
  p += `<path d="M42 54 Q60 48 78 54 L77 66 Q74 74 72 80 L48 80 Q46 74 43 66Z" fill="${A}" stroke="${D}" stroke-width="1.1"/>
        <path d="M44 56 L59 53 L58 66 L47 67Z M76 56 L61 53 L62 66 L73 67Z" fill="${A}" stroke="${G}" stroke-width=".8"/>
        <path d="M46 57 L52 55.6 L48 64Z" fill="#fff" opacity=".14"/>
        <path d="M49 69 L59 69 L59 73 L50 73Z M61 69 L71 69 L70 73 L61 73Z M50.5 74.5 L59 74.5 L59 78.5 L51.5 78.5Z M61 74.5 L69.5 74.5 L68.5 78.5 L61 78.5Z" fill="${A}" stroke="${G}" stroke-width=".5"/>
        <circle cx="60" cy="59" r="7.5" fill="url(#hd-glow)"/>
        <path d="M60 54.6 L62.8 59 L60 63.4 L57.2 59Z" fill="url(#hd-gem)" stroke="${G}" stroke-width=".8"/>
        <path d="M60 63.6 V68 M53 60.5 L56.5 59.5 M67 60.5 L63.5 59.5" stroke="${V}" stroke-width=".7" opacity=".9"/>`;
  /* braço esquerdo (do observador): manopla com aleta e chama de alma */
  p += `<path d="M37 60 Q33 70 34 80 L40 80 Q40 71 43 64Z" fill="#141020" stroke="${D}" stroke-width=".7"/>
        <path d="M33 80 L41 80 L41.5 96 L32.5 96Z" fill="${A}" stroke="${G}" stroke-width=".7"/>
        <path d="M33.4 82 L26.5 75 L34.5 80Z" fill="${A}" stroke="${G}" stroke-width=".5"/>
        <path d="M32 95 Q37 101 42 95 L41 100 Q37 104 33 100Z" fill="#0b0912" stroke="${G}" stroke-width=".45"/>
        <ellipse cx="25" cy="93" rx="9" ry="11" fill="url(#hd-glow)"/>
        <g class="wisp"><path d="M25 101 C19.5 97 21 90 25 82 C26 88 30.5 90 29.6 95 C29 99 27 101 25 101Z" fill="url(#hd-soul)"/><circle cx="25" cy="95" r="2.2" fill="#e6fff8"/></g>`;
  /* braço direito segurando o bidente */
  p += `<path d="M83 60 Q87 70 86 80 L80 80 Q80 71 77 64Z" fill="#141020" stroke="${D}" stroke-width=".7"/>
        <path d="M79 80 L87 80 L87.5 96 L78.5 96Z" fill="${A}" stroke="${G}" stroke-width=".7"/>
        <path d="M86.6 82 L93.5 75 L85.5 80Z" fill="${A}" stroke="${G}" stroke-width=".5"/>
        <rect x="85.8" y="91" width="10" height="8" rx="3.2" fill="#0b0912" stroke="${G}" stroke-width=".6"/>`;
  /* ombreiras: cúpula com lâminas varrendo para cima */
  const pauld = `<path d="M40 50 L25 28 L44.5 46.5Z" fill="${A}" stroke="${G}" stroke-width=".6"/>
     <path d="M37 54 L18 41 L40 52.5Z" fill="${A}" stroke="${G}" stroke-width=".6"/>
     <path d="M35 59 L16.5 54 L37.5 59.5Z" fill="${A}" stroke="${G}" stroke-width=".55"/>
     <path d="M33 66 Q29 53 41 49.5 Q50 48 50.5 55 Q42 54 37.5 67Z" fill="${A}" stroke="${G}" stroke-width=".9"/>
     <path d="M36 57 Q39 52 45 51" stroke="#fff" stroke-opacity=".25" stroke-width="1" fill="none"/>
     <circle cx="42.5" cy="52" r="1.6" fill="${V}"/>`;
  p += pauld + `<g transform="translate(120 0) scale(-1 1)">${pauld}</g>`;
  /* pescoço e gola alta pontiaguda */
  p += `<path d="M56 38 L64 38 L63.5 47 L56.5 47Z" fill="url(#hd-skin)" stroke="${D}" stroke-width=".5"/>
        <path d="M48.5 47.5 L52.5 39.5 L60 44 L67.5 39.5 L71.5 47.5 L67 53.5 Q60 50.5 53 53.5Z" fill="${A}" stroke="${G}" stroke-width=".8"/>`;
  /* mechas longas da frente, sobre as ombreiras */
  p += `<path d="M50 24 Q44 44 46 70 Q48.5 58 50.5 48 Q51.5 38 52.5 31Z M70 24 Q76 44 74 70 Q71.5 58 69.5 48 Q68.5 38 67.5 31Z" fill="url(#hd-hair)" stroke="${D}" stroke-width=".6"/>`;
  /* rosto em estilo anime */
  p += `<path d="M50 26 Q50 14 60 13.5 Q70 14 70 26 Q70 35 64.5 40.5 Q60 43.2 55.5 40.5 Q50 35 50 26Z" fill="url(#hd-skin)" stroke="${D}" stroke-width=".8"/>
        <path d="M66 18 Q71.5 28 65.5 39 Q68 29 66 18Z" fill="#252D38" opacity=".17"/>
        <circle cx="55.3" cy="28.2" r="3.2" fill="url(#hd-glow)" opacity=".45"/><circle cx="64.7" cy="28.2" r="3.2" fill="url(#hd-glow)" opacity=".45"/>
        <path d="M51.4 28 Q54.6 25.5 58.3 27.4 Q55.7 30.8 51.4 28Z M68.6 28 Q65.4 25.5 61.7 27.4 Q64.3 30.8 68.6 28Z" fill="#f4eefa"/>
        <ellipse cx="55.3" cy="28.1" rx="1.75" ry="2.05" fill="url(#hd-iris)"/><ellipse cx="64.7" cy="28.1" rx="1.75" ry="2.05" fill="url(#hd-iris)"/>
        <ellipse cx="55.3" cy="28.3" rx=".6" ry="1.15" fill="#0f3d39"/><ellipse cx="64.7" cy="28.3" rx=".6" ry="1.15" fill="#0f3d39"/>
        <circle cx="55.9" cy="27.3" r=".55" fill="#fff"/><circle cx="65.3" cy="27.3" r=".55" fill="#fff"/>
        <path d="M50.9 27.9 Q54.6 24.8 58.7 27.2 M69.1 27.9 Q65.4 24.8 61.3 27.2" stroke="#0c0714" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <path d="M51 24.4 Q54.6 23 58.4 24.7 M69 24.4 Q65.4 23 61.6 24.7" stroke="#101218" stroke-width=".85" fill="none" stroke-linecap="round"/>
        <path d="M60 29.6 L59.3 34 L60.6 34.4" stroke="#A9B7C2" stroke-width=".55" fill="none"/>
        <path d="M58.3 37.6 Q60 38.2 61.7 37.6" stroke="#8a6a74" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
  /* franja repartida com pontas afiadas */
  p += `<path d="M49 29 Q47 13 58 10.5 Q68 9.5 72 16 Q74.5 22 71 30 Q69.5 23 65.5 19.5 L64.5 26 Q62.5 20.5 60.2 18.5 Q58 21 56 26 L55 19.5 Q51.2 22.5 49 29Z" fill="url(#hd-hair)" stroke="${D}" stroke-width=".7"/>
        <path d="M52 22 Q55 15 60 13.4 M64 14 Q68.5 16.5 70.5 22" stroke="#48545F" stroke-width=".55" fill="none"/>`;
  /* Coroa das Sombras com aletas varridas para trás */
  p += `<path d="M50 22 Q40 12 36.5 2 Q43 11.5 51.5 19Z M70 22 Q80 12 83.5 2 Q77 11.5 68.5 19Z" fill="${A}" stroke="${G}" stroke-width=".55"/>
        <path d="M49.5 21 Q60 15 70.5 21 L70 23.6 Q60 18.6 50 23.6Z" fill="${A}" stroke="${G}" stroke-width=".7"/>
        <path d="M58.2 17.6 L60 1 L61.8 17.6Z" fill="${A}" stroke="${G}" stroke-width=".5"/>
        <path d="M53.6 19.6 L50.4 5.5 L56.6 18.2Z M66.4 19.6 L69.6 5.5 L63.4 18.2Z" fill="${A}" stroke="${G}" stroke-width=".5"/>
        <circle cx="60" cy="16.6" r="4.6" fill="url(#hd-glow)"/>
        <path d="M60 14 L61.8 16.6 L60 19.2 L58.2 16.6Z" fill="url(#hd-gem)" stroke="${G}" stroke-width=".45"/>`;
  return `<svg viewBox="${view}"${o.style ? ` style="${o.style}"` : ''}>${p}</svg>`;
}
