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
};
DESEMPENHO.sombra = DESEMPENHO.movel ? 1024 : 2048;
DESEMPENHO.qualidadeModelo = DESEMPENHO.movel ? 'baixa' : 'media';
DESEMPENHO.msaa = DESEMPENHO.movel ? 0 : 4;
DESEMPENHO.prMax = Math.min(window.devicePixelRatio || 1, DESEMPENHO.movel ? 1.75 : 2);
DESEMPENHO.prMin = .55;
function criarResolucaoDinamica(inicial){
  return {pr:inicial != null ? inicial : DESEMPENHO.prMax, acc:0, n:0, t:0, fps:0, estavel:0, sondando:false, travaAte:0,
    /* chamar a cada quadro com o tempo real (s); devolve true quando a resolução mudou.
       Correções (análise 2026-12-02): quadros lentos de verdade agora contam (antes, > 0,5 s eram
       ignorados e um aparelho a 1–2 fps nunca baixava a resolução); e numa tela de 60 Hz estável
       no alvo a resolução volta a subir aos poucos, recuando por 10 s se piorar. */
    amostra(raw, agora = performance.now()){
      if (!(raw > 0) || raw > 2 || document.hidden) return false; /* só a volta de aba oculta não conta */
      raw = Math.min(raw, .5);
      this.acc += raw; this.n++; this.t += raw; if (this.t < .8) return false;
      const media = this.acc / this.n; this.fps = 1 / media; this.acc = this.n = this.t = 0;
      const alvo = 1 / DESEMPENHO.alvoFps; let novo = this.pr;
      if (media > alvo * 1.08){
        novo = Math.max(DESEMPENHO.prMin, this.pr * (media > alvo * 1.5 ? .8 : .9)); this.estavel = 0;
        if (this.sondando) this.travaAte = agora + 10000; /* a subida piorou: não tenta de novo por 10 s */
        this.sondando = false;
      } else {
        this.sondando = false; this.estavel++;
        if (this.pr < DESEMPENHO.prMax && (media < alvo * .85 || (this.estavel >= 4 && agora >= this.travaAte))){
          novo = Math.min(DESEMPENHO.prMax, this.pr * 1.06); this.estavel = 0; this.sondando = true; }
      }
      if (Math.abs(novo - this.pr) < .01) return false;
      this.pr = novo; return true; },
  };
}
