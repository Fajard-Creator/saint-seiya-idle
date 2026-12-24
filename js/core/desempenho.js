/* =========================================================
   DESEMPENHO — alvo mínimo de 60 fps.
   - Os laços usam requestAnimationFrame sem trava: seguem a taxa da tela (60/120/144 Hz).
   - WebGL pede a GPU de alto desempenho (powerPreference) em PC e celular.
   - Resolução dinâmica: mede o tempo real dos quadros e reduz/aumenta a resolução
     interna para manter o alvo, sem mexer na interface.
   - Celular: sombras e modelo mais leves, MSAA desligado no pós-processamento.
   ========================================================= */
const DESEMPENHO = {
  movel:(() => { try { return matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); } catch (e){ return false; } })(),
  alvoFps:60,
  hz:60,          /* taxa medida da tela (60/90/120/144…) */
};
/* ---------- taxa de quadros (v0.10: até 120 fps e além) ----------
   Configurações → Taxa de quadros: 'auto' (segue a tela: 60, 90, 120, 144 Hz…), 120, 60 ou 30.
   Os laços (personagens 2D, Escadaria, Ascensão, visualizador) usam pularQuadro() para
   respeitar um limite menor que a tela; a resolução dinâmica mira esse alvo. */
const TAXAS_HZ = [30, 48, 60, 72, 75, 90, 100, 120, 144, 165, 240];
function definirAlvoFps(){
  const s = (typeof S === 'object' && S && S.settings && S.settings.fps) || 'auto';
  DESEMPENHO.alvoFps = s === 'auto' ? Math.max(30, Math.min(240, DESEMPENHO.hz)) : Math.min(+s || 60, Math.max(30, DESEMPENHO.hz));
  return DESEMPENHO.alvoFps;
}
/* v0.23.1 (o usuário não via 120 fps numa tela de 120 Hz): antes, a taxa era medida UMA vez, contando quadros durante o
   carregamento — com o jogo ocupado, a tela de 120 Hz podia ser lida como 60 ou menos, e o alvo caía junto.
   Agora: o intervalo típico entre quadros (quartil baixo de 40 intervalos: os quadros longos do carregamento não contam),
   medido de novo aos 3 s e aos 10 s e ao mudar o tamanho da janela (outro monitor); fica a maior taxa medida. */
function taxaDosIntervalos(ds){
  const o = ds.filter(x => x > 2 && x < 100).sort((a, b) => a - b); if (o.length < 10) return null;
  const q1 = o[Math.floor(o.length * .25)], q2 = o[Math.floor(o.length * .5)], hz = 1000 / q1;
  /* limpa = quadros regulares (a mediana perto do quartil): só uma medida limpa pode BAIXAR a taxa (troca de monitor) */
  return {hz:TAXAS_HZ.reduce((a, b) => Math.abs(b - hz) < Math.abs(a - hz) ? b : a, 60), limpa:q2 < q1 * 1.12};
}
function medirTaxaTela(nova){
  const ds = []; let ult = 0;
  const f = t => { if (ult) ds.push(t - ult); ult = t;
    if (ds.length < 40){ requestAnimationFrame(f); return; }
    if (document.hidden) return;
    const m = taxaDosIntervalos(ds), hz = m && m.hz; if (!(hz > 20)) return;
    if ((nova && m.limpa) || hz > DESEMPENHO.hz || !DESEMPENHO.hzMedida){ DESEMPENHO.hz = hz; DESEMPENHO.hzMedida = true; definirAlvoFps(); } };
  requestAnimationFrame(f);
}
function vigiarTaxaTela(){
  medirTaxaTela(); [3000, 10000].forEach(ms => setTimeout(() => medirTaxaTela(), ms));
  let tm = 0; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => medirTaxaTela(true), 800); });
}
/* devolve true quando este quadro deve ser pulado (limite abaixo da taxa da tela); st = estado do laço */
function tetoMovel(){
  return DESEMPENHO.movel && (!S.settings.fps || S.settings.fps==='auto') ? 60 : Infinity;
}
function pularQuadro(st, agora, teto=Infinity){
  const alvo = Math.min(DESEMPENHO.alvoFps,teto); if (!alvo || alvo >= DESEMPENHO.hz - 3) return false;
  const passo = 1000 / alvo, u = st._limUlt;
  if (u != null && agora - u < passo - 2) return true;
  st._limUlt = u != null && agora - u < passo * 2 ? u + passo : agora;   /* mantém a cadência sem acumular atraso */
  return false;
}
/* medidor de FPS opcional (Configurações) */
const MEDIDOR_FPS = {on:false, n:0, t:0, raf:0, st:{}};
function alternarMedidorFps(on){
  MEDIDOR_FPS.on = on; let el = document.getElementById('fpsMedidor');
  if (!on){ if (el) el.remove(); cancelAnimationFrame(MEDIDOR_FPS.raf); return; }
  if (!el){ el = document.createElement('div'); el.id = 'fpsMedidor'; document.body.appendChild(el); }
  let ult = 0;
  const f = t => { MEDIDOR_FPS.raf = requestAnimationFrame(f); if (pularQuadro(MEDIDOR_FPS.st, t)) return;
    if (ult){ MEDIDOR_FPS.n++; MEDIDOR_FPS.t += t - ult; } ult = t;
    if (MEDIDOR_FPS.t >= 500){ el.textContent = `${Math.round(MEDIDOR_FPS.n * 1000 / MEDIDOR_FPS.t)} FPS · tela ${DESEMPENHO.hz} Hz · alvo ${DESEMPENHO.alvoFps}`; MEDIDOR_FPS.n = MEDIDOR_FPS.t = 0; } };
  cancelAnimationFrame(MEDIDOR_FPS.raf); MEDIDOR_FPS.raf = requestAnimationFrame(f);
}
DESEMPENHO.sombra = DESEMPENHO.movel ? 1024 : 2048;
DESEMPENHO.qualidadeModelo = DESEMPENHO.movel ? 'baixa' : 'media';
DESEMPENHO.msaa = DESEMPENHO.movel ? 0 : 4;
DESEMPENHO.prMax = Math.min(window.devicePixelRatio || 1, DESEMPENHO.movel ? 1.75 : 2);
DESEMPENHO.prMin = .55;
DESEMPENHO.meiaOcioso = DESEMPENHO.movel;
DESEMPENHO.resInimigo = 1.25;   /* r4: densidade dos inimigos no celular (heróis 1.5); trocar no console para medir */   /* r3: figuras 2D paradas a 30 qps no celular (sprite2d.js, passo) */
/* opc (v0.18.2, Ascensão 3D): alvoMax = teto do alvo de FPS (60: numa tela de 144 Hz não embaça a imagem para
   chegar a 144 quando o custo é de objetos e não de pixels); prMin/prMax = piso e teto próprios da resolução interna */
function criarResolucaoDinamica(inicial, opc = {}){
  return {pr:inicial != null ? inicial : DESEMPENHO.prMax, acc:0, n:0, t:0, fps:0, estavel:0, sondando:false, travaAte:0,
    alvoMax:opc.alvoMax || 0, prMin:opc.prMin || DESEMPENHO.prMin, prMax:opc.prMax || DESEMPENHO.prMax,
    /* chamar a cada quadro com o tempo real (s); devolve true quando a resolução mudou.
       Correções (análise 2026-12-02): quadros lentos de verdade agora contam (antes, > 0,5 s eram
       ignorados e um aparelho a 1–2 fps nunca baixava a resolução); e numa tela de 60 Hz estável
       no alvo a resolução volta a subir aos poucos, recuando por 10 s se piorar. */
    amostra(raw, agora = performance.now()){
      if (!(raw > 0) || raw > 2 || document.hidden) return false; /* só a volta de aba oculta não conta */
      raw = Math.min(raw, .5);
      this.acc += raw; this.n++; this.t += raw; if (this.t < .8) return false;
      const media = this.acc / this.n; this.fps = 1 / media; this.acc = this.n = this.t = 0;
      const alvo = 1 / (this.alvoMax ? Math.min(this.alvoMax, DESEMPENHO.alvoFps) : DESEMPENHO.alvoFps); let novo = this.pr;
      if (media > alvo * 1.08){
        novo = Math.max(this.prMin, this.pr * (media > alvo * 1.5 ? .8 : .9)); this.estavel = 0;
        if (this.sondando) this.travaAte = agora + 10000; /* a subida piorou: não tenta de novo por 10 s */
        this.sondando = false;
      } else {
        this.sondando = false; this.estavel++;
        if (this.pr < this.prMax && (media < alvo * .85 || (this.estavel >= 4 && agora >= this.travaAte))){
          novo = Math.min(this.prMax, this.pr * 1.06); this.estavel = 0; this.sondando = true; }
      }
      if (Math.abs(novo - this.pr) < .01) return false;
      this.pr = novo; return true; },
  };
}
