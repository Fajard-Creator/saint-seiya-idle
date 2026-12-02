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
  return {pr:inicial != null ? inicial : DESEMPENHO.prMax, acc:0, n:0, t:0, fps:0,
    /* chamar a cada quadro com o tempo real (s); devolve true quando a resolução mudou */
    amostra(raw){
      if (!(raw > 0) || raw > .5) return false; /* aba em segundo plano / travadas pontuais não contam */
      this.acc += raw; this.n++; this.t += raw; if (this.t < .8) return false;
      const media = this.acc / this.n; this.fps = 1 / media; this.acc = this.n = this.t = 0;
      const alvo = 1 / DESEMPENHO.alvoFps; let novo = this.pr;
      if (media > alvo * 1.08) novo = Math.max(DESEMPENHO.prMin, this.pr * (media > alvo * 1.5 ? .8 : .9));
      else if (media < alvo * .85 && this.pr < DESEMPENHO.prMax) novo = Math.min(DESEMPENHO.prMax, this.pr * 1.06);
      if (Math.abs(novo - this.pr) < .01) return false;
      this.pr = novo; return true; },
  };
}
