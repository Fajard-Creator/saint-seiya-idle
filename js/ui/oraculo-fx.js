/* =========================================================
   ORÁCULO ÉPICO (v0.22): partículas em canvas, círculo de runas e efeitos da tela dos banners e da cena da
   invocação. Inspiração de GÊNERO (banners de gacha vivos, presságio de raridade); desenho, runas e efeitos
   são do KLEOS. Só aparência: invocar() continua decidindo taxas, garantias e resultados.
   ========================================================= */
const OFX = {
  /* partículas ambientes do banner (celular: menos) e limites da cena */
  ambiente:{desk:46, cel:28},
  maxParticulas:520,
  ritmo:1,   /* só para conferência: < 1 deixa as partículas em câmera lenta */
};
let ofxGeracao = 0;
addEventListener('resize', () => { ofxGeracao++; }, {passive:true});
const ofxCel = () => Math.min(innerWidth, innerHeight) < 560;

/* brilho redondo pré-desenhado, um por cor (desenhar imagem é bem mais barato que gradiente por partícula) */
const ofxSprites = {};
function ofxSprite(cor){
  if (ofxSprites[cor]) return ofxSprites[cor];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#ffffff'); r.addColorStop(.18, cor); r.addColorStop(.45, cor + '55'); r.addColorStop(1, cor + '00');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return ofxSprites[cor] = c;
}
/* cor em #rrggbb (as partículas usam o sufixo de transparência) */
function ofxHex(c){
  c = String(c || '#e6b84f').trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c.slice(1).split('').map(x => x + x).join('').toLowerCase();
  return '#e6b84f';
}

/* ---------- motor: um canvas, várias partículas, laço só enquanto há o que desenhar ---------- */
function ofxMotor(cv){
  if (cv._ofx) return cv._ofx;
  const ctx = cv.getContext('2d'), P = [];
  const M = cv._ofx = {cv, ctx, P, w:0, h:0, raf:0, ult:0, amb:null, parado:false};
  M.medir = () => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (!r.width || !r.height) return false;
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); M.w = r.width; M.h = r.height; return true;
  };
  M.add = p => { if (P.length < OFX.maxParticulas) P.push(Object.assign({t:0, vida:1, x:0, y:0, vx:0, vy:0, g:0, arr:0, tam:4, cor:'#ffffff', a:1}, p)); M.ligar(); };
  M.ligar = () => { if (!M.raf && !M.parado) { M.ult = performance.now(); M.raf = requestAnimationFrame(M.passo); } };
  M.parar = () => { M.parado = true; cancelAnimationFrame(M.raf); M.raf = 0; P.length = 0; M.amb = null; };
  M.passo = agora => {
    M.raf = 0;
    if (!cv.isConnected){ M.parar(); return; }
    const dt = Math.max(0, Math.min(.05, (agora - M.ult) / 1000)) * OFX.ritmo; M.ult = agora;   /* o carimbo do quadro pode vir antes de ligar(): nunca negativo */
    if (document.hidden){ M.raf = requestAnimationFrame(M.passo); return; }
    if (M.ger !== ofxGeracao){ M.ger = ofxGeracao; M.w = 0; }   /* a janela mudou de tamanho: mede de novo */
    if (!M.w && !M.medir()){ M.raf = requestAnimationFrame(M.passo); return; }
    if (M.amb) M.amb(dt);
    ctx.clearRect(0, 0, M.w, M.h); ctx.globalCompositeOperation = 'lighter';
    for (let i = P.length - 1; i >= 0; i--){
      const p = P[i]; p.t += dt;
      if (p.t >= p.vida){ P.splice(i, 1); continue; }
      const k = p.t / p.vida;
      if (p.tipo === 'anel'){   /* onda de choque no chão (elipse) */
        const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - k, 3));
        ctx.globalAlpha = p.a * (1 - k); ctx.strokeStyle = p.cor; ctx.lineWidth = Math.max(.5, p.lw * (1 - k));
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * p.achata, 0, 0, Math.PI * 2); ctx.stroke(); continue;
      }
      if (p.tipo === 'vortice'){   /* espiral para o centro */
        p.ang += p.giro * dt * (1 + 2 * k); p.r *= Math.pow(p.puxa, dt * 60);
        const x = p.cx + Math.cos(p.ang) * p.r, y = p.cy + Math.sin(p.ang) * p.r * p.achata;
        p.vx = x - p.x; p.vy = y - p.y; p.x = x; p.y = y;
        if (p.r < 6){ P.splice(i, 1); continue; }
      } else {
        p.vx *= Math.pow(p.arr, dt * 60); p.vy = p.vy * Math.pow(p.arr, dt * 60) + p.g * dt;
        p.x += p.vx * dt + (p.balanco ? Math.sin(p.t * p.balanco + p.fase) * (p.amp || 12) * dt : 0); p.y += p.vy * dt;   /* amp: largura do balanço (v0.24) */
      }
      const vis = p.a * (p.pisca ? .55 + .45 * Math.sin(p.t * p.pisca + p.fase) : 1) * (k < .12 ? k / .12 : 1 - Math.max(0, (k - .55) / .45));
      if (vis <= .004) continue;
      ctx.globalAlpha = Math.min(1, vis);
      if (p.risco){   /* faísca/linha de velocidade: rastro atrás do movimento (no vórtice, vx/vy já são o passo do quadro) */
        const L = Math.hypot(p.vx, p.vy) || 1, vort = p.tipo === 'vortice';
        const ex = vort ? p.vx * 3 : p.vx / L * p.risco, ey = vort ? p.vy * 3 : p.vy / L * p.risco;
        ctx.strokeStyle = p.cor; ctx.lineWidth = p.tam * .45;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - ex, p.y - ey); ctx.stroke();
      }
      const s = p.tam * 4; ctx.drawImage(ofxSprite(p.cor), p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    /* v0.96: M.amb()/M.add() no meio do quadro já podem ter religado o laço (M.raf foi zerado no início): sem esta
       checagem cada partícula nova abria um laço a mais, e em 30 s o Oráculo redesenhava tudo dezenas de vezes por quadro */
    if ((P.length || M.amb) && !M.raf) M.raf = requestAnimationFrame(M.passo);
  };
  M.ger = ofxGeracao;
  return M;
}

/* ---------- efeitos prontos ---------- */
/* v0.24: cada banner com o seu AR (pedido: banners com muito mais capricho) — poeira dourada que cintila no templo e na
   aurora, brasas rápidas na chama, almas lentas e largas no submundo e na noite, bolhas nas marés e estrelas (com uma
   cadente de vez em quando) nos arcanos. dens = quantas, relativas ao padrão. Valores de ajuste visual. */
const OFX_AR = {templo:'poeira', aurora:'poeira', chama:'brasas', submundo:'almas', noite:'almas', mares:'bolhas', arcanos:'estrelas'};
const OFX_AR_DENS = {poeira:1.3, brasas:1.15, almas:.55, bolhas:.8, estrelas:1.2};
function ofxParticulaAr(M, tipo, c, y0){
  const R = Math.random, z = R(), claro = R() < .2, baixo = y0 != null ? y0 : M.h + 8;
  switch (tipo){
    case 'poeira': return {x:R() * M.w, y:y0 != null ? y0 : M.h * (.25 + .75 * R()), vy:-(2 + 8 * z), vx:(R() - .5) * 10, tam:.6 + 1.6 * z, cor:claro || R() < .3 ? '#fff4d8' : c,
      vida:7 + 6 * R(), a:.3 + .55 * z, pisca:3 + 7 * R(), fase:R() * 6, balanco:.3 + .5 * R(), amp:18, arr:1};
    case 'brasas': return {x:R() * M.w, y:baixo, vy:-(45 + 70 * z), vx:(R() - .5) * 26, tam:.7 + 1.5 * z, cor:R() < .25 ? '#fff2c0' : R() < .5 ? '#ffb347' : c,
      vida:1.8 + 2.4 * R(), a:.5 + .45 * z, pisca:9 + 8 * R(), fase:R() * 6, balanco:2 + 2 * R(), amp:22, arr:1, risco:3 + 6 * z};
    case 'almas': return {x:R() * M.w, y:baixo, vy:-(7 + 14 * z), vx:(R() - .5) * 4, tam:2.4 + 3.6 * z, cor:claro ? '#e8fff8' : c,
      vida:6 + 5 * R(), a:.16 + .26 * z, pisca:1 + 1.5 * R(), fase:R() * 6, balanco:.7 + .8 * R(), amp:46, arr:1};
    case 'bolhas': return {x:R() * M.w, y:baixo, vy:-(16 + 30 * z), vx:0, tam:.8 + 2 * z, cor:claro ? '#ffffff' : c,
      vida:3.5 + 3 * R(), a:.3 + .4 * z, balanco:2.5 + 2 * R(), amp:16, fase:R() * 6, arr:1};
    case 'estrelas': return {x:R() * M.w, y:y0 != null ? y0 : M.h * .85 * R(), vy:-(1 + 4 * z), vx:(R() - .5) * 3, tam:.6 + 1.8 * z, cor:claro || R() < .35 ? '#ffffff' : c,
      vida:4 + 5 * R(), a:.45 + .5 * z, pisca:2 + 4 * R(), fase:R() * 6, arr:1};
  }
  return null;
}
/* brasas/almas subindo devagar, em camadas (as pequenas parecem longe); com "tipo" (v0.24), o ar próprio do banner */
function ofxAmbiente(M, cor, n, tipo){
  const c = ofxHex(cor); let acum = 0, cadente = 2 + 3 * Math.random();
  if (tipo && OFX_AR_DENS[tipo]) n = Math.round(n * OFX_AR_DENS[tipo]); else tipo = null;
  const criar = (y0) => { if (tipo){ M.add(ofxParticulaAr(M, tipo, c, y0)); return; } const z = Math.random();
    M.add({x:Math.random() * M.w, y:y0 != null ? y0 : M.h + 8, vy:-(10 + 26 * z), vx:(Math.random() - .5) * 6, tam:1 + 3.2 * z, cor:Math.random() < .18 ? '#fff4d8' : c,
      vida:5 + 5 * Math.random(), a:.35 + .5 * z, pisca:2 + 4 * Math.random(), fase:Math.random() * 6, balanco:.6 + Math.random(), arr:1}); };
  M.medir(); for (let i = 0; i < n * .6; i++) criar(Math.random() * M.h);   /* já começa com algumas no ar */
  M.amb = dt => { acum += dt * n / 7; while (acum >= 1){ acum--; criar(); }
    if (tipo === 'estrelas' && (cadente -= dt) <= 0){ cadente = 3 + 4 * Math.random();   /* estrela cadente atravessando o alto */
      M.add({x:M.w * .6 * Math.random(), y:M.h * .3 * Math.random(), vx:260 + 200 * Math.random(), vy:90 + 60 * Math.random(), tam:1.4, cor:'#ffffff', vida:.9, a:.9, risco:46, arr:1}); } };
  M.ligar();
}
/* v0.24: CÂMERA VIVA — no celular (sem mouse) as camadas do banner andam devagar, como uma câmera respirando; se o aparelho
   informa a inclinação, ela manda. Com mouse, o ponteiro manda (ofxBanner) e a câmera volta 2,5 s depois que ele para. */
const OFX_CAM = {periodoX:17, periodoY:23, ampX:.55, ampY:.35, incX:22, incY:25, suave:3};
function ofxCamera(palco){
  if (!palco || palco._cam) return; palco._cam = 1;
  let ult = 0, x = 0, y = 0, inc = null, mouseAte = 0;
  const ori = e => { if (e.gamma == null || e.beta == null) return;
    inc = {x:Math.max(-1, Math.min(1, e.gamma / OFX_CAM.incX)), y:Math.max(-1, Math.min(1, (e.beta - 40) / OFX_CAM.incY))}; };
  addEventListener('deviceorientation', ori, {passive:true});
  palco.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mouseAte = performance.now() + 2500; }, {passive:true});
  const f = t => {
    if (!palco.isConnected){ removeEventListener('deviceorientation', ori); return; }
    requestAnimationFrame(f);
    if (t - ult < 33 || document.hidden) return;   /* ~30 vezes por segundo bastam (o CSS suaviza) */
    const dt = Math.min(.1, (t - (ult || t)) / 1000); ult = t;
    if (performance.now() < mouseAte) return;
    const s = t / 1000, tx = inc ? inc.x : OFX_CAM.ampX * Math.sin(s * 2 * Math.PI / OFX_CAM.periodoX), ty = inc ? inc.y : OFX_CAM.ampY * Math.sin(s * 2 * Math.PI / OFX_CAM.periodoY + 1);
    const k = Math.min(1, dt * OFX_CAM.suave); x += (tx - x) * k; y += (ty - y) * k;
    palco.style.setProperty('--px', x.toFixed(3)); palco.style.setProperty('--py', y.toFixed(3));
  };
  requestAnimationFrame(f);
}
/* v0.24: entrada ao trocar de banner (CSS .entra em 99n) e o pulso de faíscas quando o herói chega */
function ofxEntradaBanner(palco){
  if (!palco) return; palco.classList.add('entra');
  if (typeof orvAnimar === 'function' && !orvAnimar()) return;
  setTimeout(() => { if (palco.isConnected) ofxPulsoBanner(palco); }, 480);
}
/* explosão de faíscas a partir de um ponto */
function ofxFaiscas(M, x, y, cor, n = 40, o = {}){
  const c = ofxHex(cor), v0 = o.vel || 380;
  for (let i = 0; i < n; i++){
    const a = o.cone != null ? o.dir + (Math.random() - .5) * o.cone : Math.random() * Math.PI * 2, v = v0 * (.35 + .9 * Math.random());
    M.add({x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v * (o.achata || 1), g:o.g != null ? o.g : 420, arr:.93, tam:1.2 + 2.4 * Math.random(),
      cor:Math.random() < .3 ? '#ffffff' : c, vida:.45 + .8 * Math.random(), risco:6 + 10 * Math.random()});
  }
}
/* onda de choque no chão */
function ofxAnel(M, x, y, cor, raio, o = {}){
  M.add({tipo:'anel', x, y, r0:o.r0 || 6, r1:raio, achata:o.achata || .32, lw:o.lw || 5, cor:ofxHex(cor), vida:o.vida || .9, a:o.a || .95});
}
/* partículas sugadas em espiral para o centro do círculo */
function ofxVortice(M, cx, cy, cor, n, raio, achata = .34){
  const c = ofxHex(cor);
  for (let i = 0; i < n; i++) M.add({tipo:'vortice', cx, cy, r:raio * (.55 + .6 * Math.random()), ang:Math.random() * Math.PI * 2, giro:1.6 + 1.4 * Math.random(), puxa:.975 - .012 * Math.random(),
    achata, tam:1 + 2.2 * Math.random(), cor:Math.random() < .25 ? '#ffffff' : c, vida:2.2, a:.9, risco:1});
}
/* linhas de velocidade (entrada de um raro): riscos longos e rápidos atravessando a tela */
function ofxVelocidade(M, cor, n = 26, dir = -1){
  const c = ofxHex(cor);
  for (let i = 0; i < n; i++){ const y = M.h * (.08 + .84 * Math.random()), v = (1400 + 1400 * Math.random()) * dir;
    M.add({x:dir < 0 ? M.w + 60 + Math.random() * M.w * .6 : -60 - Math.random() * M.w * .6, y, vx:v, vy:0, arr:1, tam:.9 + 1.4 * Math.random(), cor:Math.random() < .5 ? '#ffffff' : c, vida:.9 + .5 * Math.random(), a:.55, risco:90 + 140 * Math.random()}); }
}
/* chuva de brilhos (Mítico): estrelas caindo devagar, em várias cores */
function ofxChuva(M, cores, n = 60){
  for (let i = 0; i < n; i++) M.add({x:Math.random() * M.w, y:-20 - Math.random() * M.h * .5, vx:(Math.random() - .5) * 30, vy:40 + 90 * Math.random(), g:12, arr:1,
    tam:1.2 + 2.6 * Math.random(), cor:ofxHex(cores[i % cores.length]), vida:3 + 2.5 * Math.random(), a:.85, pisca:5 + 6 * Math.random(), fase:Math.random() * 6, balanco:1.2});
}

/* ---------- círculo de runas (SVG) — palavras gregas: glória, oráculo, heróis, imortais, destino ---------- */
let ofxRunaN = 0;
function ofxRunasSVG(){
  const id = 'ofxRun' + (++ofxRunaN), txt = 'ΚΛΕΟΣ · ΜΑΝΤΕΙΟΝ · ΗΡΩΕΣ · ΑΘΑΝΑΤΟΙ · ΜΟΙΡΑ · ';
  const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
  const tri = o => [0, 1, 2].map(i => pt(64, o + i * 2 * Math.PI / 3)).join(' ');
  const marcas = Array.from({length:24}, (_, i) => { const a = i * Math.PI / 12; return `<line x1="${pt(86, a).split(',')[0]}" y1="${pt(86, a).split(',')[1]}" x2="${pt(i % 2 ? 90 : 95, a).split(',')[0]}" y2="${pt(i % 2 ? 90 : 95, a).split(',')[1]}"/>`; }).join('');
  return `<svg class="ofx-runas" viewBox="-100 -100 200 200" aria-hidden="true"><defs><path id="${id}" d="M -76 0 A 76 76 0 1 1 76 0 A 76 76 0 1 1 -76 0"/></defs>
    <g class="ru-giro"><circle r="97" class="ru-a"/><circle r="84" class="ru-b"/>${marcas}
      <text class="ru-t"><textPath href="#${id}">${txt}${txt}</textPath></text></g>
    <g class="ru-giro2"><circle r="66" class="ru-c"/><polygon points="${tri(-Math.PI / 2)}"/><polygon points="${tri(Math.PI / 2)}"/><circle r="30" class="ru-d"/><circle r="12" class="ru-e"/></g></svg>`;
}

/* ---------- tela dos banners: liga partículas, runas e o "pulso" do herói ---------- */
function ofxBanner(palco){
  const cv = palco && palco.querySelector('canvas.or-fx'); if (!cv) return null;
  const M = ofxMotor(cv);
  if (typeof orvAnimar === 'function' && !orvAnimar()) return M;
  const tc = getComputedStyle(palco).getPropertyValue('--tc').trim();
  M.w = 0; requestAnimationFrame(() => { if (M.medir()) ofxAmbiente(M, tc, ofxCel() ? OFX.ambiente.cel : OFX.ambiente.desk, palco.dataset.ar); });
  ofxCamera(palco);   /* v0.24: câmera viva (celular) */
  /* paralaxe: o cenário corre ao contrário do ponteiro e os heróis um pouco a favor (só com mouse) */
  if (!palco._par && matchMedia('(pointer:fine)').matches){
    palco._par = 1;
    palco.addEventListener('pointermove', e => { const r = palco.getBoundingClientRect();
      palco.style.setProperty('--px', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); palco.style.setProperty('--py', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); }, {passive:true});
    palco.addEventListener('pointerleave', () => { palco.style.setProperty('--px', 0); palco.style.setProperty('--py', 0); }, {passive:true});
  }
  return M;
}
/* o herói em destaque faz a pose: faíscas saem do corpo e uma onda corre no chão */
function ofxPulsoBanner(palco){
  const cv = palco && palco.querySelector('canvas.or-fx'); if (!cv || !cv._ofx || !orvAnimar()) return;
  const M = cv._ofx, tc = getComputedStyle(palco).getPropertyValue('--tc').trim(), saz = palco.classList.contains('saz');
  const x = M.w * (saz ? .585 : .5), chao = M.h * .93;
  ofxAnel(M, x, chao, tc, M.w * .34, {lw:4, vida:1.1}); ofxAnel(M, x, chao, '#ffffff', M.w * .22, {lw:2, vida:.8, a:.6});
  ofxFaiscas(M, x, M.h * .55, tc, ofxCel() ? 22 : 36, {vel:260, g:160, dir:-Math.PI / 2, cone:Math.PI * 1.3});
}
