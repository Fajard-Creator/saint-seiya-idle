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
   Os laços (personagens 2D, Escadaria, Percurso 3D, visualizador) usam pularQuadro() para
   respeitar um limite menor que a tela; a resolução dinâmica mira esse alvo. */
const TAXAS_HZ = [30, 48, 60, 72, 75, 90, 100, 120, 144, 165, 240];
function definirAlvoFps(){
  const s = (typeof S === 'object' && S && S.settings && S.settings.fps) || 'auto';
  DESEMPENHO.alvoFps = s === 'auto' ? Math.max(30, Math.min(240, DESEMPENHO.hz)) : Math.min(+s || 60, Math.max(30, DESEMPENHO.hz));
  return DESEMPENHO.alvoFps;
}
function medirTaxaTela(){
  let n = 0, t0 = 0;
  const f = t => { if (!t0) t0 = t; n++;
    if (t - t0 < 600) { requestAnimationFrame(f); return; }
    const hz = n * 1000 / (t - t0); if (document.hidden || !(hz > 20)) return;
    DESEMPENHO.hz = TAXAS_HZ.reduce((a, b) => Math.abs(b - hz) < Math.abs(a - hz) ? b : a, 60);
    definirAlvoFps(); };
  requestAnimationFrame(f);
}
/* devolve true quando este quadro deve ser pulado (limite abaixo da taxa da tela); st = estado do laço */
function pularQuadro(st, agora){
  const alvo = DESEMPENHO.alvoFps; if (!alvo || alvo >= DESEMPENHO.hz - 3) return false;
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
