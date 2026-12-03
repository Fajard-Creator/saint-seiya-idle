/* =========================================================
   SOM — efeitos e MÚSICA AMBIENTE sintetizados em tempo real (WebAudio).
   Tudo original, gerado por código (osciladores, ruído filtrado, formantes):
   sem arquivos de terceiros e sem aumentar o tamanho do jogo.
   v0.10.2: timbre sério/épico — tambores de guerra graves, coro masculino
   (formantes), metais graves, cordas em ostinato, sino de bronze e um sopro
   de palheta; harmonia em Ré frígio (sombria, "antiga"). Nada de bipes nem
   arpejos maiores. A trilha muda sozinha conforme a tela (salão, mistério,
   combate, ação) com transição suave.
   O navegador só libera áudio depois do 1º toque/clique na página.
   Configurações: S.settings.som / vol (efeitos) e musica / volMus (trilha).
   ========================================================= */
const SOM = (() => {
  let G = null;                       /* grafo de áudio atual: {ac, sfx, eco, mus, rev, ruido} */
  const ultimo = {};

  const cfg = (k, pad) => (typeof S === 'object' && S && S.settings && S.settings[k] != null) ? S.settings[k] : pad;
  const ligado = () => cfg('som', true) !== false;
  const volume = () => cfg('vol', .7);
  const musicaLigada = () => cfg('musica', true) !== false;
  const volMusica = () => cfg('volMus', .45);

  /* ---------- grafo: efeitos e música → compressor → saída; reverberação de salão compartilhada ---------- */
  function montarGrafo(ac){
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = .004; comp.release.value = .25;
    comp.connect(ac.destination);
    const sfx = ac.createGain(); sfx.gain.value = volume(); sfx.connect(comp);
    const mus = ac.createGain(); mus.gain.value = 0; mus.connect(comp);
    const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    /* salão de pedra: cauda de 3,2 s que escurece com o tempo (resposta gerada por código) */
    const len = Math.floor(ac.sampleRate * 3.2), pre = Math.floor(ac.sampleRate * .02), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++){
      const x = ir.getChannelData(c); let lp = 0;
      for (let i = pre; i < len; i++){
        const k = (i - pre) / (len - pre), a = .55 - .5 * k;   /* filtro de 1 polo cada vez mais fechado */
        lp += a * ((Math.random() * 2 - 1) - lp);
        x[i] = lp * Math.pow(1 - k, 2.4) * 1.6;
      }
    }
    const rev = ac.createConvolver(); rev.buffer = ir;
    const revOut = ac.createGain(); revOut.gain.value = .9; rev.connect(revOut); revOut.connect(comp);
    const eco = ac.createGain(); eco.gain.value = volume() * .32; eco.connect(rev);          /* envio dos efeitos */
    const musEco = ac.createGain(); musEco.gain.value = .55; mus.connect(musEco); musEco.connect(rev);   /* envio da música */
    /* ruído marrom (grave, "rugido"): fogo, terremoto, explosões, maré */
    const m = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), md = m.getChannelData(0); let b = 0;
    for (let i = 0; i < md.length; i++){ b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; md[i] = b * 3.5; }
    return {ac, sfx, eco, mus, rev, ruido:n, marrom:m};
  }
  function iniciar(){
    if (G) return G.ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { G = montarGrafo(new AC()); } catch (e){ G = null; return null; }
    if (!MUS.timer) MUS.timer = setInterval(agendar, 90);
    return G.ac;
  }

  /* ---------- blocos de síntese (tempo absoluto t, destino d) ---------- */
  const agora = () => G.ac.currentTime;
  function env(g, t, v, ataque, dur, curva){
    g.gain.setValueAtTime(.0001, t);
    if (curva === 'lin'){ g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.setValueAtTime(v, t + Math.max(ataque, dur * .6)); g.gain.linearRampToValueAtTime(.0001, t + dur); }
    else { g.gain.exponentialRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
  }
  function osc(tipo, f, cents){ const o = G.ac.createOscillator(); o.type = tipo; o.frequency.value = f; if (cents) o.detune.value = cents; return o; }
  function filtro(tipo, f, q){ const b = G.ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
  function ganho(v){ const g = G.ac.createGain(); g.gain.value = v; return g; }
  /* tom simples com glissando (efeitos) */
  function tomEm(t, d, f, dur, o = {}){
    const os = osc(o.tipo || 'sine', f), g = G.ac.createGain();
    if (o.fim) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.fim), t + dur);
    env(g, t, o.vol || .3, o.ataque || .005, dur);
    let no = os; if (o.passaBaixa){ const fl = filtro('lowpass', o.passaBaixa); os.connect(fl); no = fl; }
    no.connect(g); g.connect(d); os.start(t); os.stop(t + dur + .05);
  }
  /* ruído filtrado com varredura */
  function ruidoEm(t, d, dur, o = {}){
    const src = G.ac.createBufferSource(), fl = filtro(o.filtro || 'bandpass', o.f || 1000, o.q || 1), g = G.ac.createGain();
    src.buffer = G.ruido; src.loop = true;
    if (o.fim) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.fim), t + dur);
    env(g, t, o.vol || .3, o.ataque || .01, dur);
    src.connect(fl); fl.connect(g); g.connect(d); src.start(t, Math.random()); src.stop(t + dur + .05);
  }
  /* metal/bronze: parciais inarmônicos que decaem em tempos diferentes */
  function metalEm(t, d, f, dur, razoes, vol){
    razoes.forEach((r, i) => { const o = osc('sine', f * r), g = G.ac.createGain();
      env(g, t, vol / (1 + i * .45), .002, dur / (1 + i * .35)); o.connect(g); g.connect(d); o.start(t); o.stop(t + dur + .05); });
  }
  /* tambor de guerra grave (taiko): pele com queda de afinação + estalo */
  function taiko(t, d, f = 58, v = .5){
    const o = osc('sine', f * 2.4), g = G.ac.createGain();
    o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .07);
    env(g, t, v, .004, 1.15); o.connect(g); g.connect(d); o.start(t); o.stop(t + 1.2);
    const o2 = osc('sine', f * 1.5), g2 = G.ac.createGain(); env(g2, t, v * .25, .003, .35); o2.connect(g2); g2.connect(d); o2.start(t); o2.stop(t + .4);
    ruidoEm(t, d, .14, {filtro:'lowpass', f:1100, fim:160, vol:v * .45, ataque:.002});
  }
  /* tambor de aro / caixa de couro (marcação) */
  function aro(t, d, v = .1){ ruidoEm(t, d, .09, {f:1900, q:1.3, vol:v, ataque:.002}); tomEm(t, d, 210, .08, {fim:150, vol:v * .6}); }
  /* coro masculino: serras desafinadas passando por formantes de vogal + vibrato */
  const VOGAIS = {a:[[620, 1, 80], [1080, .5, 90], [2500, .2, 120]], o:[[420, 1, 70], [760, .6, 80], [2400, .15, 100]], u:[[340, 1, 60], [620, .35, 70], [2300, .08, 100]]};
  function coro(t, d, freqs, dur, vogal = 'a', v = .07){
    const out = G.ac.createGain(), lp = filtro('lowpass', 2800, .5);
    out.gain.setValueAtTime(.0001, t); out.gain.linearRampToValueAtTime(v, t + Math.min(2.2, dur * .35));
    out.gain.setValueAtTime(v, t + dur * .62); out.gain.linearRampToValueAtTime(.0001, t + dur);
    const forms = VOGAIS[vogal].map(([f, a, bw]) => { const b = filtro('bandpass', f, f / bw), g = ganho(a * 2.2); b.connect(g); g.connect(lp); return b; });
    lp.connect(out); out.connect(d);
    const lfo = osc('sine', 4.6), lg = ganho(9); lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + .1);
    freqs.forEach(f => [-9, 0, 8].forEach(c => { const o = osc('sawtooth', f, c + Math.random() * 6 - 3); lg.connect(o.detune);
      forms.forEach(b => o.connect(b)); o.start(t); o.stop(t + dur + .1); }));
  }
  /* metais graves: serras com filtro que abre e fecha (inchaço) */
  function metais(t, d, freqs, dur, v = .09){
    const lp = filtro('lowpass', 220, 1.6), g = G.ac.createGain();
    lp.frequency.setValueAtTime(220, t); lp.frequency.linearRampToValueAtTime(1500, t + dur * .38); lp.frequency.linearRampToValueAtTime(320, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * .35); g.gain.linearRampToValueAtTime(.0001, t + dur);
    freqs.forEach(f => [-6, 5].forEach(c => { const o = osc('sawtooth', f, c); o.connect(lp); o.start(t); o.stop(t + dur + .05); }));
    lp.connect(g); g.connect(d);
  }
  /* bordão grave (contrabaixo/órgão de pedra) */
  function bordao(t, d, f, dur, v = .1){
    const lp = filtro('lowpass', 190, .7), g = G.ac.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + 1.6); g.gain.setValueAtTime(v, t + dur - 1.4); g.gain.linearRampToValueAtTime(.0001, t + dur);
    [osc('sawtooth', f, -4), osc('sawtooth', f, 4), osc('sine', f / 2)].forEach(o => { o.connect(lp); o.start(t); o.stop(t + dur + .05); });
    lp.connect(g); g.connect(d);
  }
  /* cordas graves em staccato (ostinato de combate) */
  function corda(t, d, f, dur, v = .07){
    const lp = filtro('lowpass', 900, 1), g = G.ac.createGain();
    lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(500, t + dur);
    env(g, t, v, .008, dur);
    [osc('sawtooth', f, -7), osc('sawtooth', f, 7)].forEach(o => { o.connect(lp); o.start(t); o.stop(t + dur + .05); });
    lp.connect(g); g.connect(d);
  }
  /* sopro de palheta (lamento): serra anasalada com vibrato e legato */
  function sopro(t, d, notas, v = .05){
    const o = osc('sawtooth', notas[0][0]), lp = filtro('lowpass', 1500, .8), bp = filtro('bandpass', 1150, 1.4), g = G.ac.createGain(), mix = ganho(.8);
    let tt = t; notas.forEach(([f, du], i) => { if (i) o.frequency.setTargetAtTime(f, tt, .05); tt += du; });
    const lfo = osc('sine', 5.1), lg = G.ac.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + .8);
    lfo.connect(lg); lg.connect(o.detune);
    o.connect(lp); o.connect(bp); bp.connect(mix); lp.connect(g); mix.connect(g);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .35); g.gain.setValueAtTime(v, tt - .5); g.gain.linearRampToValueAtTime(.0001, tt + .3);
    g.connect(d); o.start(t); o.stop(tt + .4); lfo.start(t); lfo.stop(tt + .4);
    ruidoEm(t, d, tt - t + .2, {f:1300, q:.9, vol:v * .12, ataque:.3});   /* sopro de ar */
  }
  const sino = (t, d, f, v = .05) => metalEm(t, d, f, 4.5, [1, 2.0, 2.76, 4.07, 5.4], v);
  /* v0.11.1 — texturas "de verdade" em vez de bipes:
     bolhas: modelo físico simples (seno que sobe de afinação enquanto morre) — é o som real de bolhas na água */
  function bolhas(t, d, n, dur, fmin = 300, fmax = 1400, v = .05){
    for (let i = 0; i < n; i++){
      const t0 = t + Math.random() * dur, f = fmin * Math.pow(fmax / fmin, Math.random()), vida = .02 + Math.random() * .05 * Math.min(2, 600 / f);
      const o = osc('sine', f), g = G.ac.createGain();
      o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * (1.5 + Math.random() * .9), t0 + vida);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v * (.35 + Math.random() * .65), t0 + .003); g.gain.exponentialRampToValueAtTime(.0001, t0 + vida);
      o.connect(g); g.connect(d); o.start(t0); o.stop(t0 + vida + .02);
    }
  }
  /* estalos de poucos ms espalhados no tempo: fogo crepitando, cascalho, gelo rachando, folhas */
  function estalos(t, d, n, dur, o = {}){
    for (let i = 0; i < n; i++){
      const t0 = t + Math.pow(Math.random(), o.curva || 1) * dur, L = (o.ms || 6) / 1000 * (.5 + Math.random());
      const src = G.ac.createBufferSource(), fl = filtro(o.filtro || 'highpass', (o.f || 2000) * (.7 + Math.random() * .6), o.q || .7), g = G.ac.createGain();
      src.buffer = G.ruido;
      g.gain.setValueAtTime((o.vol || .1) * (.3 + Math.random() * .7), t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + L);
      src.connect(fl); fl.connect(g); g.connect(d); src.start(t0, Math.random() * 1.5); src.stop(t0 + L + .01);
    }
  }
  /* rugido grave (ruído marrom filtrado) */
  function rugido(t, d, dur, o = {}){
    const src = G.ac.createBufferSource(), fl = filtro('lowpass', o.f || 500, .7), g = G.ac.createGain();
    src.buffer = G.marrom; src.loop = true;
    if (o.fim) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.fim), t + dur);
    env(g, t, o.vol || .3, o.ataque || .05, dur);
    src.connect(fl); fl.connect(g); g.connect(d); src.start(t, Math.random()); src.stop(t + dur + .05);
  }
  /* saturação suave: dá peso e "corpo" aos impactos (em vez do grave limpo de bumbo eletrônico) */
  const CURVAS = {};
  function saturador(d, k = 2.5){
    if (!CURVAS[k]){ const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } CURVAS[k] = c; }
    const ws = G.ac.createWaveShaper(); ws.curve = CURVAS[k]; ws.oversample = '2x';
    const g = ganho(.6); ws.connect(g); g.connect(d); return ws;
  }

  /* ---------- EFEITOS (mesmos nomes de antes; timbre novo) ---------- */
  const SONS = {
    /* interface: um toque seco de pedra/madeira, sem "bip" afinado */
    clique:   (t, d) => { ruidoEm(t, d, .022, {f:2600, q:2.2, vol:.07, ataque:.001}); metalEm(t, d, 640, .05, [1, 2.37], .018); },
    abrir:    (t, d, e) => { ruidoEm(t, d, .3, {f:300, fim:950, q:.9, vol:.06, ataque:.13}); rugido(t, e, .4, {f:230, vol:.09, ataque:.09}); },
    /* moedas de verdade: 2–3 tilintares curtos com parciais inarmônicos agudos */
    moeda:    (t, d, e) => { [0, .045 + Math.random() * .03, .11 + Math.random() * .05].forEach((x, i) => metalEm(t + x, i ? e : d, 2900 + Math.random() * 900, .14 + Math.random() * .08, [1, 1.52, 2.27, 3.1], .02 / (1 + i * .5))); },
    diamante: (t, d, e) => { metalEm(t, e, 1320, 1.1, [1, 2.76, 5.4, 8.9], .03); estalos(t, d, 3, .08, {f:6000, ms:3, vol:.04}); ruidoEm(t, e, .7, {filtro:'highpass', f:6500, vol:.02, ataque:.08}); },
    nivel:    (t, d, e) => { taiko(t, d, 62, .5); metais(t + .02, e, [146.8, 220, 293.7], 1.1, .1); coro(t + .05, e, [146.8, 220, 293.7], 1.6, 'a', .05); },
    /* golpe no ar: deslocamento de ar em duas faixas (sobe e morre), sem o "tum" eletrônico */
    golpe:    (t, d) => { ruidoEm(t, d, .22, {f:420, fim:1600, q:2.2, vol:.15, ataque:.12}); ruidoEm(t + .02, d, .17, {f:900, fim:3000, q:3, vol:.05, ataque:.1}); },
    /* lâmina que acerta: corte + baque abafado com saturação + brilho metálico curto */
    corte:    (t, d, e) => { const s = saturador(d, 2.5); ruidoEm(t, d, .12, {f:2600, fim:900, q:1.1, vol:.15, ataque:.004}); ruidoEm(t + .005, s, .1, {filtro:'lowpass', f:1200, fim:250, vol:.42, ataque:.001}); tomEm(t + .005, s, 110, .13, {fim:52, vol:.28}); metalEm(t + .01, e, 3150, .2, [1, 1.38, 2.11, 2.93], .01); },
    /* impacto: estalo de ataque + corpo grave saturado + "crunch" + cauda no salão */
    impacto:  (t, d, e) => { const s = saturador(d, 3); estalos(t, d, 1, 0, {f:3000, ms:5, vol:.22}); tomEm(t, s, 95, .24, {fim:42, vol:.55}); ruidoEm(t, s, .13, {filtro:'lowpass', f:900, fim:200, vol:.5, ataque:.001}); ruidoEm(t, d, .07, {f:1300, q:1.2, vol:.1, ataque:.001}); rugido(t, e, .4, {f:180, vol:.16, ataque:.005}); },
    metal:    (t, d, e) => { const s = saturador(d, 2.5); metalEm(t, e, 520, .7, [1, 2.32, 3.81, 5.1, 6.7], .05); tomEm(t, s, 150, .12, {fim:60, vol:.32}); estalos(t, d, 2, .02, {f:4000, ms:4, vol:.08}); },
    /* pesado: queda de pedra/golpe de gigante com estilhaços */
    pesado:   (t, d, e) => { const s = saturador(d, 3.5); tomEm(t, s, 72, .8, {fim:28, vol:.75}); rugido(t, e, 1.1, {f:420, fim:60, vol:.42, ataque:.004}); estalos(t + .01, d, 7, .28, {f:900, filtro:'bandpass', q:1, ms:12, vol:.12, curva:2}); taiko(t, d, 48, .28); },
    dano:     (t, d) => { const s = saturador(d, 2.5); ruidoEm(t, s, .1, {filtro:'lowpass', f:1400, fim:300, vol:.32, ataque:.002}); tomEm(t, s, 150, .12, {fim:70, vol:.26}); },
    magia:    (t, d, e) => { ruidoEm(t, d, .45, {f:300, fim:1800, q:3, vol:.09, ataque:.18}); metalEm(t + .05, e, 880, .7, [1, 1.5, 2.01, 3.03], .01); rugido(t, e, .5, {f:260, vol:.1, ataque:.15}); },
    trovao:   (t, d, e) => { for (let i = 0; i < 4; i++) ruidoEm(t + i * .035, d, .06, {f:3000 + Math.random() * 3000, filtro:'highpass', vol:.25}); ruidoEm(t + .05, e, 1.4, {f:420, fim:45, filtro:'lowpass', vol:.55, ataque:.04}); },
    /* água: chiado do respingo + massa d'água grave + mergulho + bolhas (modelo físico) */
    agua:     (t, d, e) => { ruidoEm(t, d, .32, {filtro:'highpass', f:1800, vol:.12, ataque:.004}); rugido(t, e, .6, {f:900, fim:200, vol:.3, ataque:.01}); tomEm(t, d, 92, .18, {fim:55, vol:.16}); bolhas(t + .03, d, 22, .45, 350, 1600, .04); },
    sombra:   (t, d, e) => { tomEm(t, e, 62, .9, {tipo:'sawtooth', fim:34, vol:.2, passaBaixa:380}); ruidoEm(t, d, .75, {f:180, fim:1500, q:3, vol:.12, ataque:.4}); },
    cura:     (t, d, e) => { coro(t, e, [293.7, 440, 587.3], 1.3, 'o', .045); ruidoEm(t + .1, e, .8, {filtro:'highpass', f:5500, vol:.015, ataque:.3}); },
    /* morte do inimigo: gemido grave que cai + corpo no chão + armadura */
    morte:    (t, d, e) => { tomEm(t, e, 120, .7, {tipo:'sawtooth', fim:48, vol:.08, passaBaixa:420}); ruidoEm(t + .12, d, .25, {filtro:'lowpass', f:700, fim:120, vol:.22, ataque:.003}); estalos(t + .14, d, 5, .2, {f:1200, filtro:'bandpass', ms:10, vol:.06}); },
    esquiva:  (t, d) => { ruidoEm(t, d, .2, {f:700, fim:2600, q:1.8, vol:.1, ataque:.1}); ruidoEm(t, d, .16, {filtro:'highpass', f:3500, vol:.03, ataque:.06}); },
    /* v0.11.1: sons por elemento e por tipo de ataque (heróis na Escadaria) */
    fogo:     (t, d, e) => { rugido(t, e, .7, {f:900, fim:300, vol:.3, ataque:.04}); ruidoEm(t, d, .5, {f:1200, fim:500, q:.8, vol:.09, ataque:.05}); estalos(t + .03, d, 16, .6, {f:2500, ms:4, vol:.09, curva:1.5}); },
    gelo:     (t, d, e) => { metalEm(t, e, 2400, .6, [1, 1.83, 2.71, 3.96, 5.2], .018); estalos(t, d, 10, .18, {f:4500, ms:3, vol:.12, curva:2}); ruidoEm(t, d, .25, {filtro:'highpass', f:5000, vol:.04, ataque:.005}); tomEm(t, d, 140, .1, {fim:80, vol:.12}); },
    terra:    (t, d, e) => { const s = saturador(d, 3); tomEm(t, s, 62, .6, {fim:30, vol:.6}); rugido(t, e, .9, {f:300, fim:70, vol:.42, ataque:.005}); estalos(t + .02, d, 22, .5, {f:600, filtro:'bandpass', q:.8, ms:14, vol:.08, curva:1.8}); },
    natureza: (t, d, e) => { estalos(t, d, 26, .4, {f:3000, filtro:'bandpass', q:.6, ms:8, vol:.05}); ruidoEm(t, d, .4, {f:2000, fim:1200, q:.7, vol:.05, ataque:.1}); metalEm(t, d, 240, .18, [1, 2.3], .05); rugido(t, e, .4, {f:400, vol:.08, ataque:.05}); },
    luz:      (t, d, e) => { metalEm(t, e, 1175, 1.2, [1, 2, 3.01, 4.02], .016); metalEm(t + .03, e, 1762, 1, [1, 2, 3], .01); ruidoEm(t, d, .6, {filtro:'highpass', f:6000, vol:.03, ataque:.2}); coro(t, e, [293.7, 440], .9, 'a', .022); },
    flecha:   (t, d) => { tomEm(t, d, 110, .09, {tipo:'sawtooth', fim:90, vol:.06, passaBaixa:700}); ruidoEm(t, d, .2, {f:2400, fim:4200, q:6, vol:.045, ataque:.03}); ruidoEm(t, d, .05, {filtro:'lowpass', f:900, vol:.06, ataque:.002}); },
    escudo:   (t, d, e) => { const s = saturador(d, 3); metalEm(t, e, 410, .9, [1, 1.58, 2.36, 3.42, 4.55], .045); tomEm(t, s, 100, .2, {fim:50, vol:.45}); ruidoEm(t, s, .08, {filtro:'lowpass', f:2000, fim:400, vol:.32, ataque:.001}); },
    explosao: (t, d, e) => { const s = saturador(d, 3); tomEm(t, s, 75, .5, {fim:30, vol:.6}); rugido(t, e, 1.3, {f:1200, fim:80, vol:.5, ataque:.003}); ruidoEm(t, d, .3, {f:1800, fim:300, q:.6, vol:.16, ataque:.002}); estalos(t + .05, d, 14, .7, {f:1500, ms:8, vol:.05, curva:2}); },
    especial: (t, d, e) => { ruidoEm(t, d, .8, {f:250, fim:3200, q:1.4, vol:.17, ataque:.55}); coro(t, e, [146.8, 220, 293.7], 1.4, 'a', .06); taiko(t + .75, d, 55, .5); },
    invocar:  (t, d, e) => { [0, .32, .56, .74, .86, .95].forEach((x, i) => taiko(t + x, d, 64, .18 + i * .06)); coro(t + .2, e, [146.8, 220, 293.7, 349.2], 1.9, 'a', .06); sino(t + 1.05, e, 220, .05); },
    raro:     (t, d, e) => { taiko(t, d, 52, .6); metais(t, e, [73.4, 110, 146.8, 220], 1.8, .12); coro(t + .05, e, [146.8, 220, 293.7, 440], 2.4, 'a', .07); sino(t + .1, e, 293.7, .05); },
    vitoria:  (t, d, e) => { taiko(t, d, 55, .55); taiko(t + .42, d, 55, .45);
      [[116.5, 174.6, 233.1], [130.8, 196, 261.6], [146.8, 220, 293.7]].forEach((c, i) => metais(t + .1 + i * .55, e, c, i === 2 ? 2 : .8, .11));
      coro(t + 1.2, e, [146.8, 220, 293.7, 370], 2.2, 'a', .06); },
    derrota:  (t, d, e) => { [146.8, 130.8, 116.5, 110].forEach((f, i) => corda(t + i * .5, e, f, .9, .07)); coro(t + .3, e, [146.8, 174.6, 220], 2.6, 'u', .05); taiko(t + 2, d, 46, .35); },
    passo:    (t, d) => { ruidoEm(t, d, .045, {f:700, fim:200, filtro:'lowpass', vol:.09, ataque:.002}); estalos(t + .005, d, 3, .03, {f:2500, ms:3, vol:.025}); },
  };
  const ABAFAR = {vitoria:3.2, derrota:3.4, raro:2.6, invocar:2.2, especial:1.2, nivel:1.4};

  /* ---------- MÚSICA: sequenciador com antecedência (16 passos por compasso) ---------- */
  const hz = s => 73.416 * Math.pow(2, s / 12);            /* semitons a partir de Ré2 */
  const norm = r => r > 5 ? r - 12 : r;
  const vozes = (r, q) => { r = norm(r); return [hz(r + 12), hz(r + 19), hz(r + 24), hz(r + 12 + (q === 'm' ? 15 : 16))]; };
  const potencia = r => { r = norm(r); return [hz(r), hz(r + 7), hz(r + 12)]; };
  const FRIGIO = [0, 1, 3, 5, 7, 8, 10, 12, 13, 15, 17];    /* Ré frígio: escuro e "antigo" */
  function frase(r, batida){
    const n = 4 + Math.floor(Math.random() * 3), notas = []; let i = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++){
      i = Math.max(0, Math.min(FRIGIO.length - 1, i + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      if (k === n - 1) i = [0, 4, 7][Math.floor(Math.random() * 3)];   /* termina em nota do acorde de Ré */
      notas.push([hz(24 + FRIGIO[i]), batida * [1, 1, 2, 2, 3][Math.floor(Math.random() * 5)] * (k === n - 1 ? 2 : 1)]);
    }
    return notas;
  }
  const PROG_LENTA = [[0, 'm'], [1, 'M'], [0, 'm'], [-2, 'M'], [-4, 'M'], [1, 'M'], [-2, 'M'], [0, 'm']];
  const PROG_LUTA = [[0, 'm'], [0, 'm'], [-4, 'M'], [-2, 'M'], [0, 'm'], [0, 'm'], [1, 'M'], [-2, 'M']];
  const CENAS = {
    sala:     {bpm:54, prog:PROG_LENTA, barras:2},
    misterio: {bpm:60, prog:[[0, 'm'], [-4, 'M'], [1, 'M'], [0, 'm']], barras:2},
    combate:  {bpm:96, prog:PROG_LUTA, barras:1},
    acao:     {bpm:112, prog:PROG_LUTA, barras:1},
  };
  const MUS = {cena:null, bus:null, prox:0, passo:0, timer:0, checa:0, abafadoAte:0};
  function passoMusica(cena, p, t, b){
    const C = CENAS[cena], st = p % 16, bar = Math.floor(p / 16), ci = Math.floor(bar / C.barras) % C.prog.length;
    const [r, q] = C.prog[ci], s16 = 60 / C.bpm / 4, novo = st === 0 && bar % C.barras === 0, durAc = s16 * 16 * C.barras;
    if (cena === 'sala' || cena === 'misterio'){
      if (novo){ bordao(t, b, hz(norm(r)), durAc + 1.6, cena === 'sala' ? .09 : .07); coro(t, b, vozes(r, q), durAc + 1.2, cena === 'misterio' ? 'o' : (ci % 2 ? 'o' : 'a'), cena === 'sala' ? .055 : .045); }
      if (st === 0) taiko(t, b, 54, cena === 'sala' ? .26 : .14);
      if (cena === 'sala' && st === 10 && bar % 2) taiko(t, b, 54, .12);
      if (cena === 'misterio' && (st === 6 || st === 14) && Math.random() < .45) aro(t, b, .035);
      if (bar % 8 === 2 && st === 0 && Math.random() < .8) sopro(t, b, frase(r, s16 * 4), .045);
      if (bar % 8 === 0 && st === 0) sino(t, b, hz(norm(r) + 24), cena === 'misterio' ? .045 : .03);
    } else {
      const acao = cena === 'acao', fimFrase = bar % 8 === 7;
      if ([0, 6, 8].includes(st) || (bar % 2 === 1 && st === 14) || (acao && (st === 3 || st === 11))) taiko(t, b, 56, st === 0 ? .5 : .34);
      if (fimFrase && st >= 12) taiko(t, b, 68, .2 + (st - 12) * .08);
      if (st === 4 || st === 12) aro(t, b, .12); else if (st % 2 === 0 && Math.random() < .3) aro(t, b, .035);
      if (st % 2 === 0) corda(t, b, hz(norm(r) + [0, 0, 12, 0, 0, 7, 0, 12][st / 2]), s16 * 1.7, .06);
      if (novo && bar % 2 === 0) metais(t, b, potencia(r), s16 * 32, .085);
      if (st === 0 && bar % 8 === 0) coro(t, b, vozes(r, q), s16 * 64, 'a', .06);
      if (st === 0 && bar % 16 === 8) sino(t, b, hz(norm(r) + 24), .035);
    }
  }
  /* troca de trilha: a anterior some em ~1,5 s, a nova entra em ~2,5 s */
  function trocarCena(nome){
    if (!G || MUS.cena === nome) return;
    const t = agora();
    if (MUS.bus){ const velho = MUS.bus; velho.gain.cancelScheduledValues(t); velho.gain.setValueAtTime(velho.gain.value, t); velho.gain.linearRampToValueAtTime(0, t + 1.5); setTimeout(() => { try { velho.disconnect(); } catch (_){} }, 9000); }
    MUS.cena = nome; MUS.passo = 0; MUS.prox = t + .3;
    if (!nome){ MUS.bus = null; return; }
    MUS.bus = G.ac.createGain(); MUS.bus.gain.setValueAtTime(0, t); MUS.bus.gain.linearRampToValueAtTime(1, t + 2.8); MUS.bus.connect(G.mus);
  }
  /* trilha de cada tela (verificada pelo próprio sequenciador: não depende de cada tela avisar) */
  function cenaDaTela(){
    const on = document.querySelector('.screen.on'), id = on ? on.id : '';
    if (id === 's-batalha') return 'combate';
    if (id === 's-minijogo') return CENAS[on.dataset.musica] ? on.dataset.musica : 'combate';
    if (id === 's-escadaria' || id === 's-solo') return 'acao';
    if (id === 's-atividades' || id === 's-gacha' || id === 's-provacao') return 'misterio';
    return 'sala';
  }
  function ajustarMusica(){
    if (!G) return;
    const alvo = musicaLigada() && !document.hidden ? volMusica() * (performance.now() < MUS.abafadoAte ? .3 : 1) : 0, t = agora();
    if (Math.abs(G.mus.gain.value - alvo) > .005){ G.mus.gain.cancelScheduledValues(t); G.mus.gain.setValueAtTime(G.mus.gain.value, t); G.mus.gain.linearRampToValueAtTime(alvo, t + .6); }
  }
  function agendar(){
    if (!G || G.ac.state !== 'running') return;
    if (++MUS.checa % 5 === 0){ ajustarMusica(); if (musicaLigada()) trocarCena(cenaDaTela()); }
    if (!musicaLigada() || document.hidden || !MUS.cena || !MUS.bus) return;
    const t = agora();
    if (MUS.prox < t - .2) MUS.prox = t + .05;               /* voltou de segundo plano: não despeja notas atrasadas */
    const C = CENAS[MUS.cena], s16 = 60 / C.bpm / 4;
    while (MUS.prox < t + .35){
      try { passoMusica(MUS.cena, MUS.passo, MUS.prox, MUS.bus); } catch (e){}
      MUS.prox += s16; MUS.passo++;
    }
  }
  document.addEventListener('visibilitychange', () => { if (G) ajustarMusica(); });

  return {
    tocar(nome, o = {}){
      if (!ligado() || !SONS[nome]) return;
      if (!iniciar()) return;
      if (G.ac.state === 'suspended'){ G.ac.resume().catch(() => {}); if (G.ac.state === 'suspended') return; }
      const ms = performance.now(), min = o.intervalo != null ? o.intervalo : 45;
      if (ultimo[nome] && ms - ultimo[nome] < min) return;   /* evita empilhar o mesmo som */
      ultimo[nome] = ms;
      if (ABAFAR[nome]){ MUS.abafadoAte = ms + ABAFAR[nome] * 1000; ajustarMusica(); }   /* a trilha abaixa sob as vinhetas */
      try { const t = agora(), d = G.ac.createGain(), e = G.ac.createGain(); d.connect(G.sfx); e.connect(G.sfx); e.connect(G.eco); SONS[nome](t, d, e); } catch (e){}
    },
    volume(v){ if (G){ G.sfx.gain.value = v; G.eco.gain.value = v * .32; } },
    destravar(){ if (iniciar() && G.ac.state === 'suspended') G.ac.resume().catch(() => {}); },
    nomes: () => Object.keys(SONS),
    musica: {
      volume(){ ajustarMusica(); },
      ligar(){ if (!G) return; ajustarMusica(); if (musicaLigada()) trocarCena(cenaDaTela()); else trocarCena(null); },
      get cena(){ return MUS.cena; },
      cenas: () => Object.keys(CENAS),
      cenaDaTela
    },
    /* renderiza offline (sem tocar) para testes: devolve pico e RMS do trecho */
    async renderizar(tipo, nome, seg = 4){
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return null;
      const salvo = G, salvoMus = {...MUS};
      try {
        G = montarGrafo(new OAC(2, Math.floor(44100 * seg), 44100));
        G.mus.gain.value = .5; G.sfx.gain.value = .7; G.eco.gain.value = .7 * .32;
        if (tipo === 'musica'){ const b = G.ac.createGain(); b.connect(G.mus); const s16 = 60 / CENAS[nome].bpm / 4; for (let p = 0, t = .05; t < seg - .1; p++, t += s16) passoMusica(nome, p, t, b); }
        else { const d = G.ac.createGain(), e = G.ac.createGain(); d.connect(G.sfx); e.connect(G.sfx); e.connect(G.eco); SONS[nome](.02, d, e); }
        const ac = G.ac;
        G = salvo; Object.assign(MUS, salvoMus);
        const buf = await ac.startRendering(); let pico = 0, soma = 0, n = 0;
        for (let c = 0; c < buf.numberOfChannels; c++){ const x = buf.getChannelData(c); for (let i = 0; i < x.length; i += 4){ const v = Math.abs(x[i]); if (v > pico) pico = v; soma += v * v; n++; } }
        return {pico, rms:Math.sqrt(soma / n)};
      } finally { G = salvo; Object.assign(MUS, salvoMus); }
    }
  };
})();
const som = (n, o) => SOM.tocar(n, o);
/* 1º toque libera o áudio (e a trilha começa); cliques em botões fazem um som curto */
document.addEventListener('pointerdown', () => SOM.destravar(), {passive:true});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.dataset.mudo) som('clique'); }, true);
