/* =========================================================
   EFEITOS SONOROS — sintetizados em tempo real (WebAudio).
   Todos originais (gerados por código: osciladores + ruído filtrado),
   sem arquivos de terceiros e sem aumentar o tamanho do jogo.
   O navegador só libera áudio depois do 1º toque/clique na página.
   Liga/desliga e volume: Configurações (S.settings.som / S.settings.vol).
   ========================================================= */
const SOM = (() => {
  let ctx = null, mestre = null, ruido = null, reverb = null;
  const ultimo = {};

  function iniciar(){
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      mestre = ctx.createGain(); mestre.gain.value = volume();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      mestre.connect(comp); comp.connect(ctx.destination);
      const n = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ruido = n;
      /* reverberação curta (eco de templo) gerada por código */
      const ir = ctx.createBuffer(2, ctx.sampleRate * 1.2, ctx.sampleRate);
      for (let c = 0; c < 2; c++){ const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3); }
      reverb = ctx.createConvolver(); reverb.buffer = ir;
      const rv = ctx.createGain(); rv.gain.value = .18; reverb.connect(rv); rv.connect(mestre);
    } catch (e){ ctx = null; }
    return ctx;
  }
  const ligado = () => !(typeof S === 'object' && S && S.settings && S.settings.som === false);
  const volume = () => (typeof S === 'object' && S && S.settings && S.settings.vol != null) ? S.settings.vol : .7;
  function saida(eco){ const g = ctx.createGain(); g.connect(mestre); if (eco) g.connect(reverb); return g; }

  /* oscilador com envelope e glissando */
  function tom(f, dur, o = {}){
    const t = ctx.currentTime + (o.atraso || 0), os = ctx.createOscillator(), g = saida(o.eco);
    os.type = o.tipo || 'sine';
    os.frequency.setValueAtTime(f, t);
    if (o.fim) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.fim), t + dur);
    const v = (o.vol || .3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.ataque || .005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let no = os;
    if (o.passaBaixa){ const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.passaBaixa; os.connect(fl); no = fl; }
    no.connect(g); os.start(t); os.stop(t + dur + .05);
  }
  /* ruído filtrado com varredura de frequência */
  function chiado(dur, o = {}){
    const t = ctx.currentTime + (o.atraso || 0), src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = saida(o.eco);
    src.buffer = ruido; src.loop = true;
    fl.type = o.filtro || 'bandpass'; fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(o.f || 1000, t);
    if (o.fim) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.fim), t + dur);
    const v = o.vol || .3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.ataque || .01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); src.start(t, Math.random()); src.stop(t + dur + .05);
  }
  const arpejo = (notas, passo, o) => notas.forEach((f, i) => tom(f, o.dur || .35, {...o, atraso:(o.atraso || 0) + i * passo}));

  const SONS = {
    clique:   () => tom(1250, .06, {tipo:'triangle', fim:820, vol:.09}),
    abrir:    () => { tom(520, .14, {fim:860, vol:.1}); chiado(.12, {f:2500, fim:5000, vol:.04}); },
    moeda:    () => { tom(1568, .09, {tipo:'square', vol:.05, passaBaixa:4000}); tom(2093, .18, {tipo:'square', vol:.05, passaBaixa:4000, atraso:.07}); },
    diamante: () => arpejo([1318, 1760, 2637, 3520], .05, {vol:.08, dur:.4, eco:true}),
    nivel:    () => arpejo([523, 659, 784, 1047, 1319], .07, {tipo:'triangle', vol:.12, dur:.5, eco:true}),
    golpe:    () => chiado(.2, {f:500, fim:2600, q:2.2, vol:.22}),
    corte:    () => { chiado(.16, {f:5200, fim:900, q:1.4, vol:.22, filtro:'bandpass'}); tom(2400, .1, {tipo:'sawtooth', fim:700, vol:.04, passaBaixa:5000}); },
    impacto:  () => { tom(150, .2, {tipo:'sine', fim:48, vol:.45}); chiado(.09, {f:900, fim:200, filtro:'lowpass', vol:.25}); },
    metal:    () => { tom(1800, .25, {tipo:'square', fim:1500, vol:.04, passaBaixa:6000, eco:true}); tom(2710, .22, {tipo:'square', vol:.03, passaBaixa:6000}); impactoLeve(); },
    pesado:   () => { tom(95, .55, {tipo:'sine', fim:32, vol:.6}); chiado(.5, {f:700, fim:60, filtro:'lowpass', vol:.35, eco:true}); },
    dano:     () => tom(320, .12, {tipo:'sawtooth', fim:140, vol:.07, passaBaixa:1500}),
    magia:    () => { chiado(.35, {f:900, fim:3000, q:4, vol:.12}); tom(660, .3, {tipo:'sine', fim:1320, vol:.06}); },
    trovao:   () => { for (let i = 0; i < 4; i++) chiado(.06, {f:3000 + Math.random() * 3000, filtro:'highpass', vol:.25, atraso:i * .035}); chiado(1.3, {f:400, fim:50, filtro:'lowpass', vol:.5, atraso:.05, ataque:.04, eco:true}); },
    agua:     () => { chiado(.55, {f:1400, fim:260, q:.8, vol:.3, ataque:.05}); for (let i = 0; i < 5; i++) tom(380 + Math.random() * 520, .07, {vol:.05, atraso:.12 + i * .06, fim:900}); },
    sombra:   () => { tom(70, .8, {tipo:'sawtooth', fim:38, vol:.18, passaBaixa:420, eco:true}); chiado(.7, {f:200, fim:1800, q:3, vol:.12, ataque:.4}); },
    cura:     () => arpejo([660, 880, 1109, 1319], .06, {vol:.08, dur:.5, eco:true}),
    morte:    () => { tom(260, .6, {tipo:'triangle', fim:70, vol:.14}); chiado(.4, {f:600, fim:120, filtro:'lowpass', vol:.12}); },
    esquiva:  () => chiado(.14, {f:1800, fim:4200, q:3, vol:.12}),
    especial: () => { chiado(.8, {f:300, fim:4000, q:1.5, vol:.2, ataque:.5}); tom(220, .9, {tipo:'sawtooth', fim:440, vol:.08, passaBaixa:1800, ataque:.4, eco:true}); },
    invocar:  () => { chiado(1.2, {f:400, fim:6000, q:2, vol:.16, ataque:.9}); arpejo([523, 784, 1047, 1568, 2093], .12, {vol:.07, dur:.6, atraso:.6, eco:true}); },
    raro:     () => { arpejo([392, 523, 659, 784, 1047], .08, {tipo:'triangle', vol:.12, dur:1, eco:true}); tom(1568, 1.4, {vol:.06, atraso:.4, eco:true}); },
    vitoria:  () => { arpejo([523, 659, 784], .12, {tipo:'triangle', vol:.13, dur:.4}); [523, 659, 784, 1047].forEach(f => tom(f, 1.3, {tipo:'triangle', vol:.08, atraso:.4, eco:true})); },
    derrota:  () => arpejo([392, 349, 311, 262], .22, {tipo:'triangle', vol:.1, dur:.7, eco:true}),
    passo:    () => chiado(.05, {f:300, fim:120, filtro:'lowpass', vol:.08}),
  };
  function impactoLeve(){ tom(180, .12, {fim:60, vol:.25}); }

  return {
    tocar(nome, o = {}){
      if (!ligado() || !SONS[nome]) return;
      if (!iniciar()) return;
      if (ctx.state === 'suspended'){ ctx.resume().catch(() => {}); if (ctx.state === 'suspended') return; }
      const agora = performance.now(), min = o.intervalo != null ? o.intervalo : 45;
      if (ultimo[nome] && agora - ultimo[nome] < min) return;   /* evita empilhar o mesmo som */
      ultimo[nome] = agora;
      try { SONS[nome](); } catch (e){}
    },
    volume(v){ if (mestre) mestre.gain.value = v; },
    destravar(){ if (iniciar() && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    nomes: () => Object.keys(SONS)
  };
})();
const som = (n, o) => SOM.tocar(n, o);
/* 1º toque libera o áudio; cliques em botões fazem um som curto */
document.addEventListener('pointerdown', () => SOM.destravar(), {passive:true});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.dataset.mudo) som('clique'); }, true);
