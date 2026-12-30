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
  let ambF = 1;                       /* v0.23.1: quanto dos efeitos vai ao eco do salão (ar livre < 1 < templo) */
  const ultimo = {};

  const cfg = (k, pad) => (typeof S === 'object' && S && S.settings && S.settings[k] != null) ? S.settings[k] : pad;
  const ligado = () => cfg('som', true) !== false;
  /* v0.12: volumes padrão menores (o usuário achou alto e cansativo) */
  const volume = () => cfg('vol', .45);
  const musicaLigada = () => cfg('musica', true) !== false;
  const volMusica = () => cfg('volMus', .35);

  /* ---------- grafo: efeitos e música → compressor → saída; reverberação de salão compartilhada ----------
     v0.12 (mixagem): os efeitos passam por uma "equalização de cinema" — corte nos agudos chiados acima de ~4 kHz
     (o que mais irritava), teto em 9 kHz e um pouco mais de corpo nos graves: golpes pesados e abafados, como em
     RPGs de ação sombrios, em vez de chiado. Limitador mais firme e um ganho geral abaixo de 1. As VOZES têm canal
     próprio (sem o corte de agudos, para continuarem nítidas). */
  function montarGrafo(ac){
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -22; comp.knee.value = 12; comp.ratio.value = 4.5; comp.attack.value = .003; comp.release.value = .3;
    const mestre = ac.createGain(); mestre.gain.value = .78; comp.connect(mestre); mestre.connect(ac.destination);
    const bq = (tipo, f, gan, q) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; if (gan != null) b.gain.value = gan; if (q != null) b.Q.value = q; return b; };
    const brilho = bq('highshelf', 3800, -8), teto = bq('lowpass', 9000, null, .5), corpo = bq('lowshelf', 150, 2.5), lama = bq('peaking', 380, -1.5, .9);
    const sfx = ac.createGain(); sfx.gain.value = volume(); sfx.connect(brilho); brilho.connect(teto); teto.connect(lama); lama.connect(corpo); corpo.connect(comp);
    const voz = ac.createGain(); voz.gain.value = volume(); voz.connect(comp);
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
    const eco = ac.createGain(); eco.gain.value = volume() * .32 * ambF; const ecoLp = bq('lowpass', 4200, null, .5); eco.connect(ecoLp); ecoLp.connect(rev);   /* envio dos efeitos (sem chiado no eco) */
    const musEco = ac.createGain(); musEco.gain.value = .55; mus.connect(musEco); musEco.connect(rev);   /* envio da música */
    /* ruído marrom (grave, "rugido"): fogo, terremoto, explosões, maré */
    const m = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), md = m.getChannelData(0); let b = 0;
    for (let i = 0; i < md.length; i++){ b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; md[i] = b * 3.5; }
    return {ac, sfx, voz, eco, mus, rev, comp, ruido:n, marrom:m};
  }
  function iniciar(){
    if (G) return G.ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    /* v0.13: buffer "balanced" (um pouco maior que o padrão de latência mínima): com o 3D e as batalhas pesando
       no celular, o motor de áudio deixava de entregar blocos a tempo e o som picotava; ~20 ms a mais não se percebem */
    let ac = null;
    try { ac = new AC({latencyHint:'balanced'}); } catch (e){ try { ac = new AC(); } catch (e2){ return null; } }
    try { G = montarGrafo(ac); } catch (e){ G = null; return null; }
    if (!MUS.timer) MUS.timer = setInterval(agendar, 90);
    return G.ac;
  }

  /* v0.12: menos cansaço — leve variação de volume a cada toque (nada soa idêntico duas vezes) e limite de
     densidade: com muitos golpes ao mesmo tempo, cada som entra mais baixo e os excedentes são descartados. */
  const variar = () => .8 + Math.random() * .2;
  const recentes = [];
  function densidade(ms){
    while (recentes.length && ms - recentes[0] > 160) recentes.shift();
    recentes.push(ms); const n = recentes.length;
    return n > 10 ? 0 : n > 5 ? 5 / n : 1;
  }
  /* v0.13 — o som "bugava" depois de um tempo jogando: cada efeito cria dezenas de nós (osciladores, filtros,
     ganhos) e, mesmo depois de calados, eles continuavam ligados à saída até o coletor de lixo do navegador
     passar; com centenas/milhares de nós mortos no grafo, o motor de áudio (no celular, ainda mais quente) não
     dava conta e picotava. Agora: (1) cada som tem o próprio "ramo" (d/e), que é DESLIGADO da saída assim que
     a última fonte dele termina — todo o ramo sai do grafo na hora; (2) limite de sons tocando juntos (os golpes
     comuns são descartados numa luta cheia; vitória, especial e interface nunca); (3) com muitos sons, as texturas
     (estalos, bolhas, camada de elemento nos acertos) ficam mais enxutas. */
  let fimRamo = 0, enxuto = 1;
  const vivos = [];                                        /* hora de término de cada som que ainda toca */
  function vigiar(no){ const st = no.stop; no.stop = function (tt){ if (tt > fimRamo) fimRamo = tt; return st.call(this, tt); }; return no; }
  function soltarDepois(nos, fim){
    const ms = Math.max(0, (fim - G.ac.currentTime) * 1000) + 300;
    setTimeout(() => nos.forEach(n => { try { n.disconnect(); } catch (_){} }), ms);
  }
  function tocando(){ const t = G.ac.currentTime; for (let i = vivos.length - 1; i >= 0; i--) if (vivos[i] < t) vivos.splice(i, 1); return vivos.length; }
  /* monta um som no seu ramo: liga, constrói, e agenda o desligamento quando ele acabar */
  function ramo(v, constroi){
    const t = agora(), d = G.ac.createGain(), e = G.ac.createGain();
    d.gain.value = e.gain.value = v; d.connect(G.sfx); e.connect(G.sfx); e.connect(G.eco);
    fimRamo = t;
    try { constroi(t, d, e); } finally { enxuto = 1; }
    vivos.push(fimRamo); soltarDepois([d, e], fimRamo);
  }
  const LIMITE_SONS = 12;
  let calarAte = 0;   /* r3: silêncio antes do especial (os sons comuns esperam) */
  const ESSENCIAL = new Set(['clique', 'abrir', 'moeda', 'diamante', 'vitoria', 'derrota', 'raro', 'invocar', 'especial', 'confirmar', 'erro', 'tecla', 'purifica']);
  /* ---------- blocos de síntese (tempo absoluto t, destino d) ---------- */
  const agora = () => G.ac.currentTime;
  function env(g, t, v, ataque, dur, curva){
    g.gain.setValueAtTime(.0001, t);
    if (curva === 'lin'){ g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.setValueAtTime(v, t + Math.max(ataque, dur * .6)); g.gain.linearRampToValueAtTime(.0001, t + dur); }
    else { g.gain.exponentialRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
  }
  function osc(tipo, f, cents){ const o = G.ac.createOscillator(); o.type = tipo; o.frequency.value = f; if (cents) o.detune.value = cents; return vigiar(o); }
  const fonte = () => vigiar(G.ac.createBufferSource());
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
    const src = fonte(), fl = filtro(o.filtro || 'bandpass', o.f || 1000, o.q || 1), g = G.ac.createGain();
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
    n = Math.max(1, Math.round(n * enxuto));   /* luta cheia: menos bolhas (cada uma é um oscilador) */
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
    n = Math.max(1, Math.round(n * enxuto));   /* luta cheia: menos estalos (cada um é uma fonte + filtro) */
    for (let i = 0; i < n; i++){
      const t0 = t + Math.pow(Math.random(), o.curva || 1) * dur, L = (o.ms || 6) / 1000 * (.5 + Math.random());
      const src = fonte(), fl = filtro(o.filtro || 'highpass', (o.f || 2000) * (.7 + Math.random() * .6), o.q || .7), g = G.ac.createGain();
      src.buffer = G.ruido;
      g.gain.setValueAtTime((o.vol || .1) * (.3 + Math.random() * .7), t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + L);
      src.connect(fl); fl.connect(g); g.connect(d); src.start(t0, Math.random() * 1.5); src.stop(t0 + L + .01);
    }
  }
  /* rugido grave (ruído marrom filtrado) */
  function rugido(t, d, dur, o = {}){
    const src = fonte(), fl = filtro('lowpass', o.f || 500, .7), g = G.ac.createGain();
    src.buffer = G.marrom; src.loop = true;
    if (o.fim) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.fim), t + dur);
    env(g, t, o.vol || .3, o.ataque || .05, dur);
    src.connect(fl); fl.connect(g); g.connect(d); src.start(t, Math.random()); src.stop(t + dur + .05);
  }
  /* lira/harpa grega: corda dedilhada (parciais que morrem rápido, o agudo antes) */
  function lira(t, d, f, v = .045){
    [1, 2, 3, 4.02].forEach((h, i) => { const o = osc(i ? 'sine' : 'triangle', f * h), g = G.ac.createGain();
      env(g, t, v / (1 + i * 1.6), .002, 1.8 / (1 + i * .7)); o.connect(g); g.connect(d); o.start(t); o.stop(t + 1.9); });
    ruidoEm(t, d, .018, {f:f * 3, q:3, vol:v * .35, ataque:.001});
  }
  /* bigorna (marcação da Forja) */
  function bigorna(t, d, v = .05){ metalEm(t, d, 1180, .9, [1, 2.41, 3.93, 5.36], v); ruidoEm(t, d, .04, {filtro:'lowpass', f:1200, vol:v * 2, ataque:.001}); }
  /* VOZES de criaturas: dente de serra com formantes, tremor irregular e ruído grave (rosnado, rugido, mugido, grito) */
  function voz(t, d, o){
    const dur = o.dur || .6, f0 = o.f || 110, g = G.ac.createGain(), sat = saturador(d, 2.2), out = ganho(1); out.connect(sat);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .12, t + (o.ataque || .05)); g.gain.setValueAtTime(o.v || .12, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    const forms = VOGAIS[o.vogal || 'a'].map(([f, a, bw]) => { const b = filtro('bandpass', f * (o.form || 1), f / bw), gg = ganho(a * 2.4); b.connect(gg); gg.connect(g); return b; });
    g.connect(out);
    [0, 11, -13].forEach(c => { const s = osc('sawtooth', f0, c); s.frequency.setValueAtTime(f0, t);
      if (o.fim) s.frequency.exponentialRampToValueAtTime(o.fim, t + dur); if (o.meio) s.frequency.linearRampToValueAtTime(o.meio, t + dur * .4);
      const lfo = osc('square', o.tremor || 23), lg = ganho(f0 * .06); lfo.connect(lg); lg.connect(s.frequency); lfo.start(t); lfo.stop(t + dur + .05);
      forms.forEach(b => s.connect(b)); s.start(t); s.stop(t + dur + .05); });
    if (o.rouco) rugido(t, out, dur, {f:o.rouco, vol:(o.v || .12) * 1.3, ataque:.03});
  }
  /* sibilo de serpente, sussurro e engrenagens */
  const sibilo = (t, d, dur = .7, v = .08) => ruidoEm(t, d, dur, {filtro:'highpass', f:4200, vol:v, ataque:dur * .35});
  function sussurro(t, d, dur = .5, v = .06, vogal = 'u'){ const g = ganho(1); g.connect(d); VOGAIS[vogal].forEach(([f, a]) => ruidoEm(t, g, dur, {f, q:9, vol:v * a, ataque:dur * .4})); }
  function engrenagens(t, d, n = 6, v = .05){ for (let i = 0; i < n; i++) metalEm(t + i * .055, d, 2600 + (i % 2) * 400, .05, [1, 1.7], v); ruidoEm(t + n * .05, d, .35, {filtro:'highpass', f:3000, vol:v * .8, ataque:.02}); }
  /* saturação suave: dá peso e "corpo" aos impactos (em vez do grave limpo de bumbo eletrônico) */
  const CURVAS = {};
  function saturador(d, k = 2.5){
    if (!CURVAS[k]){ const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } CURVAS[k] = c; }
    const ws = G.ac.createWaveShaper(); ws.curve = CURVAS[k]; ws.oversample = 'none';   /* v0.13: baques graves não serrilham; metade do custo */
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
    /* v0.23.1: o som de subir de nível (tambor + acorde de metais, ~-14 dB, 16 a 35 dB acima dos sons de menu) foi retirado
       a pedido do usuário: soava como um gongo alto e estranho; a subida de nível fica com o sino suave do diamante */
    /* golpe no ar: deslocamento de ar em duas faixas (sobe e morre), sem o "tum" eletrônico */
    greva: (t,d,e) => {
      ruidoEm(t,d,.081,{f:455,fim:162,q:1.6,vol:.11});
      tomEm(t+.017,e,1539,.09,{fim:1497,vol:.026});
      estalos(t+.01,d,2,.021,{f:2230,ms:6,vol:.047});
    },
    bronze: (t,d,e) => {
      for(const f of [423,833,1297,2013])tomEm(t,e,f,.32,{fim:f*.965,vol:27/f});
      ruidoEm(t,d,.105,{f:1920,fim:500,q:1.4,vol:.16});
    },
    fraturaSolar: (t,d,e) => {
      const s=saturador(d,2.5);
      tomEm(t,s,102,.92,{fim:31,vol:.44});
      rugido(t+.08,e,1.42,{f:393,fim:54,vol:.42,ataque:.02});
      estalos(t+.05,d,9,.058,{f:740,ms:24,vol:.14});
    },
    golpe:    (t, d) => { ruidoEm(t, d, .22, {f:420, fim:1600, q:2.2, vol:.15, ataque:.12}); ruidoEm(t + .02, d, .17, {f:900, fim:3000, q:3, vol:.05, ataque:.1}); },
    /* lâmina que acerta: corte + baque abafado com saturação + brilho metálico curto */
    corte:    (t, d, e) => { const s = saturador(d, 2.5); ruidoEm(t, d, .12, {f:2600, fim:900, q:1.1, vol:.15, ataque:.004}); ruidoEm(t + .005, s, .1, {filtro:'lowpass', f:1200, fim:250, vol:.42, ataque:.001}); tomEm(t + .005, s, 110, .13, {fim:52, vol:.28}); metalEm(t + .01, e, 3150, .2, [1, 1.38, 2.11, 2.93], .01); },
    /* impacto: estalo de ataque + corpo grave saturado + "crunch" + cauda no salão */
    impacto:  (t, d, e) => { const s = saturador(d, 3); estalos(t, d, 1, 0, {f:3000, ms:5, vol:.22}); tomEm(t, s, 95, .24, {fim:42, vol:.55}); ruidoEm(t, s, .13, {filtro:'lowpass', f:900, fim:200, vol:.5, ataque:.001}); ruidoEm(t, d, .07, {f:1300, q:1.2, vol:.1, ataque:.001}); rugido(t, e, .4, {f:180, vol:.16, ataque:.005}); },
    metal:    (t, d, e) => { const s = saturador(d, 2.5); metalEm(t, e, 520, .7, [1, 2.32, 3.81, 5.1, 6.7], .05); tomEm(t, s, 150, .12, {fim:60, vol:.32}); estalos(t, d, 2, .02, {f:4000, ms:4, vol:.08}); },
    /* pesado: queda de pedra/golpe de gigante com estilhaços */
    pesado:   (t, d, e) => { const s = saturador(d, 3.5); tomEm(t, s, 72, .8, {fim:28, vol:.75}); rugido(t, e, 1.1, {f:420, fim:60, vol:.42, ataque:.004}); estalos(t + .01, d, 7, .28, {f:900, filtro:'bandpass', q:1, ms:12, vol:.12, curva:2}); taiko(t, d, 48, .28); },
    /* r3: baque por material do alvo (o volume vem do peso do golpe, em fxFlash) */
    'dano-carne': (t, d) => { const s = saturador(d, 2.2); ruidoEm(t, s, .12, {filtro:'lowpass', f:900, fim:180, vol:.38, ataque:.002}); tomEm(t, s, 120, .16, {fim:55, vol:.3}); },
    'dano-metal': (t, d, e) => { const s = saturador(d, 2.8); ruidoEm(t, s, .08, {filtro:'lowpass', f:1600, fim:400, vol:.26, ataque:.001}); tomEm(t, s, 140, .1, {fim:70, vol:.22}); metalEm(t + .004, e, 1180, .35, [1, 1.47, 2.09, 2.76], .02); },
    'dano-pedra': (t, d) => { const s = saturador(d, 3.2); tomEm(t, s, 85, .2, {fim:40, vol:.4}); estalos(t + .004, d, 4, .07, {f:1400, filtro:'bandpass', q:1.2, ms:7, vol:.13, curva:2}); ruidoEm(t, s, .1, {filtro:'lowpass', f:700, fim:150, vol:.3, ataque:.001}); },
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
    /* v0.11.3: abertura (digitar, confirmar, erro) */
    tecla:    (t, d) => { const f = 1900 + Math.random() * 500; ruidoEm(t, d, .018, {f, q:3, vol:.05, ataque:.001}); metalEm(t, d, 520 + Math.random() * 80, .04, [1, 2.4], .012); },
    confirmar:(t, d, e) => { metalEm(t, e, 784, 1.4, [1, 2, 2.76, 4.07], .035); metalEm(t + .09, e, 1175, 1.2, [1, 2, 3.01], .022); coro(t, e, [293.7, 440], 1.2, 'o', .025); },
    /* v0.22.1: cada estrela que entra no resultado da Ascensão (sino agudo + toque grave curto) */
    estrela:  (t, d, e) => { metalEm(t, e, 1568, 1.3, [1, 2, 3.01, 4.07], .026); metalEm(t + .02, e, 2093, .9, [1, 2, 3], .012); taiko(t, d, 80, .14); },
    /* v0.23.1: templo purificado (Ascensão): gongo grave de bronze e um acorde claro que se abre depois */
    purifica: (t, d, e) => { taiko(t, d, 46, .24); metalEm(t, e, 196, 3.4, [1, 2.01, 2.76, 4.09], .034); metalEm(t + .42, e, 587, 2.6, [1, 2, 3.01], .015); metalEm(t + .62, e, 880, 2.3, [1, 2, 3], .013); metalEm(t + .82, e, 1175, 2, [1, 2.01], .01); },
    erro:     (t, d) => { const s = saturador(d, 2); tomEm(t, s, 110, .18, {fim:80, vol:.25}); ruidoEm(t, d, .12, {filtro:'lowpass', f:600, vol:.12, ataque:.002}); },
    /* v1.50: portão de bronze: três trancas, a folha que cede, o rangido e o baque no batente */
    portao:   (t, d, e) => { [.06, .16, .26].forEach((a, i) => { metalEm(t + a, e, 170 + 34 * i, .9, [1, 2.7, 5.1], .05); estalos(t + a, d, 4, .05, {f:1500, ms:5, vol:.1}); });
      taiko(t + .3, d, 48, .16); rugido(t + .42, e, 1.25, {f:120, fim:210, vol:.13, ataque:.3}); ruidoEm(t + .45, d, 1.2, {f:260, fim:420, q:3.2, vol:.07, ataque:.25}); taiko(t + 1.38, d, 38, .34); estalos(t + 1.41, d, 8, .3, {f:700, ms:9, vol:.1}); },
    /* v0.25: pisada de gigante (Ascensão): baque grave e curto com um pouco de pedra; volume baixo (o tremor faz o resto) */
    pisada:   (t, d) => { taiko(t, d, 42, .2); ruidoEm(t + .01, d, .22, {filtro:'lowpass', f:300, fim:70, vol:.12, ataque:.008}); },
    passo:    (t, d) => { ruidoEm(t, d, .045, {f:700, fim:200, filtro:'lowpass', vol:.09, ataque:.002}); estalos(t + .005, d, 3, .03, {f:2500, ms:3, vol:.025}); },
    /* v1.29: preparo de golpe pesado (Ascensão): inspiração grave que sobe e um estalo seco no fim (pesquisa MH Wilds); tom sério, sem "bip" */
    preparo:  (t, d, e) => { rugido(t, e, .5, {f:160, fim:420, vol:.14, ataque:.32}); ruidoEm(t + .05, d, .42, {f:220, fim:1100, q:1.8, vol:.05, ataque:.34}); metalEm(t + .44, e, 1180, .22, [1, 2.41, 3.93], .012); },
  };
  const ABAFAR = {vitoria:3.2, derrota:3.4, raro:2.6, invocar:2.2, especial:1.2};

  /* ---------- v0.11.1: SOM PRÓPRIO DE CADA PERSONAGEM ----------
     arma (como o golpe corta o ar e acerta), elemento, timbre (tom), nota (tônica do especial),
     vogal do coro e uma ASSINATURA exclusiva (correntes do Hades, uivo do Lykos, sino da Ianthe...). */
  const PERFIL_HEROI = {
    hades:{arma:'lamina', el:'sombra', tom:.78, nota:-2, voz:'u', ass:'correntes'},
    zeus:{arma:'lanca', el:'luz', tom:1.1, nota:5, voz:'a', ass:'trovao'},
    poseidon:{arma:'tridente', el:'agua', tom:.9, nota:0, voz:'o', ass:'mare'},
    leandros:{arma:'escudo', el:'terra', tom:.82, nota:-5, voz:'o', ass:'rocha'},
    kallias:{arma:'espada', el:'fogo', tom:1.18, nota:3, voz:'a', ass:'chama'},
    ianthe:{arma:'cajado', el:'agua', tom:1.25, nota:7, voz:'a', ass:'sino'},
    myron:{arma:'arco', el:'natureza', tom:1, nota:2, voz:'o', ass:'folhas'},
    phaedra:{arma:'adagas', el:'sombra', tom:1.22, nota:1, voz:'u', ass:'sussurro'},
    theron:{arma:'cajado', el:'gelo', tom:1.08, nota:-3, voz:'o', ass:'cristal'},
    damon:{arma:'espada', el:'metal', tom:.95, nota:-1, voz:'a', ass:'bronze'},
    eudora:{arma:'cajado', el:'fogo', tom:1.2, nota:4, voz:'a', ass:'labareda'},
    nikias:{arma:'escudo', el:'metal', tom:.9, nota:-4, voz:'o', ass:'bronze'},
    chloris:{arma:'cajado', el:'natureza', tom:1.3, nota:9, voz:'a', ass:'coro'},
    lykos:{arma:'adagas', el:'gelo', tom:1.05, nota:-2, voz:'u', ass:'uivo'},
    thalassa:{arma:'arco', el:'agua', tom:1.15, nota:5, voz:'o', ass:'onda'},
    helion:{arma:'espada', el:'luz', tom:1.02, nota:7, voz:'a', ass:'sol'},
    erebos:{arma:'cajado', el:'sombra', tom:.84, nota:-6, voz:'u', ass:'abismo'},
    aurelios:{arma:'lamina', el:'luz', tom:.96, nota:0, voz:'a', ass:'trombeta'},
    nyxara:{arma:'cajado', el:'sombra', tom:1.12, nota:8, voz:'o', ass:'estrelas'},
    perseu:{arma:'lamina', el:'metal', tom:1.04, nota:3, voz:'a', ass:'cristal'},     /* a harpe curva e o reflexo do escudo */
    hercules:{arma:'clava', el:'fogo', tom:.82, nota:-7, voz:'o', ass:'rocha'},      /* clava pesada, voz grave */
    panaceia:{arma:'cajado', el:'luz', tom:1.26, nota:10, voz:'a', ass:'sino'},     /* a taça do remédio soa como sino */
    /* v0.63: panteões nórdico e egípcio */
    odin:{arma:'lanca', el:'gelo', tom:.8, nota:-6, voz:'o', ass:'uivo'}, thor:{arma:'clava', el:'metal', tom:.84, nota:-5, voz:'o', ass:'bronze'},
    freyja:{arma:'arco', el:'natureza', tom:1.18, nota:6, voz:'a', ass:'folhas'}, ra:{arma:'cajado', el:'fogo', tom:.9, nota:-2, voz:'a', ass:'sol'},
    anubis:{arma:'lamina', el:'sombra', tom:.88, nota:-4, voz:'u', ass:'abismo'}, isis:{arma:'cajado', el:'agua', tom:1.2, nota:8, voz:'a', ass:'mare'},
  };
  const PERFIL_MONSTRO = {
    esqueleto:{arma:'espada', el:'sombra', tom:.9, grito:'ossos'}, harpia:{arma:'garra', el:'natureza', tom:1.3, grito:'grito'},
    hoplita:{arma:'lanca', el:'metal', tom:.85, grito:'metal'}, satiro:{arma:'clava', el:'fogo', tom:1, grito:'grunhido'},
    sacerdote:{arma:'cajado', el:'gelo', tom:1, grito:'sussurro'}, lamina:{arma:'adagas', el:'sombra', tom:1.1, grito:'sussurro'},
    lobo:{arma:'mordida', el:'sombra', tom:1, grito:'rosnado'}, automato:{arma:'clava', el:'metal', tom:.7, grito:'engrenagem'},
    ciclope:{arma:'clava', el:'terra', tom:.6, grito:'rugido'}, minotauro:{arma:'machado', el:'fogo', tom:.7, grito:'mugido'},
    gorgona:{arma:'cajado', el:'natureza', tom:.9, grito:'sibilo'}, hidra:{arma:'mordida', el:'agua', tom:.92, grito:'hidra'},
    quimera:{arma:'mordida', el:'fogo', tom:.75, grito:'quimera'},   /* v0.21.2: rugido de leão com sibilo de serpente */
  };
  /* como a arma corta o ar */
  function armaAr(t, d, e, a, k){
    if (a === 'lamina'){ ruidoEm(t, d, .3, {f:260 * k, fim:1500 * k, q:2, vol:.16, ataque:.17}); tomEm(t + .05, e, 70 * k, .35, {tipo:'sawtooth', fim:45, vol:.05, passaBaixa:300}); }
    else if (a === 'espada') ruidoEm(t, d, .2, {f:520 * k, fim:2400 * k, q:2.4, vol:.14, ataque:.11});
    else if (a === 'lanca' || a === 'tridente'){ ruidoEm(t, d, .12, {f:900 * k, fim:3200 * k, q:3, vol:.13, ataque:.06}); if (a === 'tridente') bolhas(t + .02, d, 6, .12, 500, 1400, .025); }
    else if (a === 'adagas'){ ruidoEm(t, d, .1, {f:1300 * k, fim:4200 * k, q:3, vol:.1, ataque:.05}); ruidoEm(t + .08, d, .1, {f:1500 * k, fim:4600 * k, q:3, vol:.09, ataque:.05}); }
    else if (a === 'escudo' || a === 'clava' || a === 'machado'){ ruidoEm(t, d, .26, {f:180 * k, fim:900 * k, q:1.4, vol:.15, ataque:.16}); ruidoEm(t, d, .12, {f:420, q:4, vol:.03, ataque:.05}); }
    else if (a === 'arco'){ tomEm(t, d, 105 * k, .1, {tipo:'sawtooth', fim:88 * k, vol:.07, passaBaixa:800}); ruidoEm(t + .01, d, .22, {f:2200 * k, fim:4400 * k, q:7, vol:.05, ataque:.04}); }
    else if (a === 'cajado'){ ruidoEm(t, d, .3, {f:240 * k, fim:1700 * k, q:4, vol:.08, ataque:.22}); metalEm(t + .18, e, 1320 * k, .3, [1, 2.01, 3.03], .008); }
    else if (a === 'garra'){ ruidoEm(t, d, .15, {f:1100 * k, fim:3000 * k, q:2, vol:.11, ataque:.06}); ruidoEm(t, d, .2, {filtro:'lowpass', f:300, vol:.08, ataque:.03}); }   /* + bater de asas */
    else if (a === 'mordida') ruidoEm(t, d, .14, {f:300 * k, fim:900 * k, q:1.5, vol:.12, ataque:.08});
  }
  /* como a arma acerta */
  function armaAcerto(t, d, e, a, k, forte){
    const s = saturador(d, 2.6), F = forte ? 1.35 : 1;
    if (a === 'lamina' || a === 'espada'){ ruidoEm(t, d, .12, {f:2600 * k, fim:900, q:1.1, vol:.14 * F, ataque:.004}); ruidoEm(t, s, .1, {filtro:'lowpass', f:1100, fim:240, vol:.4 * F, ataque:.001}); metalEm(t + .01, e, 2900 * k, a === 'lamina' ? .45 : .22, [1, 1.38, 2.11, 2.93], .012 * F); if (a === 'lamina') tomEm(t, s, 62, .3, {fim:34, vol:.35 * F}); }
    else if (a === 'lanca' || a === 'tridente'){ estalos(t, d, 1, 0, {f:3200, ms:4, vol:.2}); ruidoEm(t, s, .09, {filtro:'lowpass', f:1400, fim:300, vol:.38 * F, ataque:.001}); if (a === 'tridente'){ ruidoEm(t, d, .3, {filtro:'highpass', f:1700, vol:.09 * F, ataque:.004}); bolhas(t + .02, d, 12, .3, 400, 1500, .03); } }
    else if (a === 'adagas'){ [0, .06].forEach(x => ruidoEm(t + x, d, .07, {f:3200 * k, fim:1400, q:1.4, vol:.12 * F, ataque:.003})); ruidoEm(t, s, .06, {filtro:'lowpass', f:1300, vol:.22 * F, ataque:.001}); }
    else if (a === 'escudo'){ metalEm(t, e, 380 * k, .8, [1, 1.58, 2.36, 3.42], .045 * F); tomEm(t, s, 95, .2, {fim:48, vol:.45 * F}); }
    else if (a === 'clava' || a === 'machado'){ tomEm(t, s, 80 * k, .3, {fim:35, vol:.55 * F}); ruidoEm(t, s, .14, {filtro:'lowpass', f:800, fim:150, vol:.45 * F, ataque:.001}); estalos(t + .01, d, 5, .18, {f:900, filtro:'bandpass', ms:10, vol:.08}); if (a === 'machado') metalEm(t, e, 640 * k, .4, [1, 2.2, 3.7], .02); }
    else if (a === 'arco'){ ruidoEm(t, s, .06, {filtro:'lowpass', f:1600, fim:400, vol:.3 * F, ataque:.001}); estalos(t, d, 2, .02, {f:2400, ms:4, vol:.1}); }
    else if (a === 'garra'){ [0, .04, .08].forEach(x => ruidoEm(t + x, d, .06, {f:2400, fim:1200, q:1.5, vol:.1 * F, ataque:.002})); }
    else if (a === 'mordida'){ estalos(t, d, 2, .03, {f:1800, ms:6, vol:.16}); ruidoEm(t, s, .1, {filtro:'lowpass', f:900, vol:.32 * F, ataque:.001}); }
    else { ruidoEm(t, s, .08, {filtro:'lowpass', f:1200, vol:.3 * F, ataque:.001}); }
  }
  /* som do elemento com intensidade controlada (reaproveita os efeitos de elemento) */
  function elemento(t, d, e, el, int){ const SON = SONS[el]; if (!SON) return; const gd = ganho(int), ge = ganho(int); gd.connect(d); ge.connect(e); SON(t, gd, ge); }
  /* assinatura exclusiva de cada herói */
  function assinatura(t, d, e, P, int = 1){
    const n = P.nota || 0, v = int;
    switch (P.ass){
      case 'correntes': for (let i = 0; i < 7; i++) metalEm(t + i * .045 + Math.random() * .02, d, 1700 + Math.random() * 900, .12, [1, 1.53, 2.7], .018 * v); break;
      case 'trovao': elemento(t, d, e, 'trovao', .7 * v); break;
      case 'mare': rugido(t, e, 1, {f:600, fim:160, vol:.3 * v, ataque:.25}); bolhas(t + .2, d, 18, .6, 300, 1200, .03 * v); break;
      case 'rocha': elemento(t, d, e, 'terra', .6 * v); break;
      case 'chama': estalos(t, d, 10, .4, {f:2600, ms:4, vol:.07 * v}); ruidoEm(t, e, .4, {f:900, fim:2200, q:.9, vol:.06 * v, ataque:.12}); break;
      case 'sino': sino(t, e, hz(n + 24), .045 * v); break;
      case 'folhas': estalos(t, d, 18, .35, {f:3200, filtro:'bandpass', q:.6, ms:8, vol:.04 * v}); break;
      case 'sussurro': sussurro(t, e, .45, .05 * v, 'u'); break;
      case 'cristal': metalEm(t, e, hz(n + 36), .7, [1, 2.76, 5.4], .02 * v); estalos(t, d, 6, .1, {f:5200, ms:3, vol:.08 * v}); break;
      case 'bronze': metalEm(t, e, hz(n + 24), .9, [1, 2.32, 3.81, 5.1], .03 * v); break;
      case 'labareda': elemento(t, d, e, 'fogo', .65 * v); break;
      case 'coro': coro(t, e, [hz(n + 12), hz(n + 19)], 1, 'a', .03 * v); break;
      case 'uivo': voz(t, e, {f:330, meio:520, fim:300, dur:1.1, vogal:'u', v:.05 * v, tremor:5, ataque:.25}); break;
      case 'onda': rugido(t, e, .7, {f:800, fim:220, vol:.2 * v, ataque:.2}); ruidoEm(t + .15, d, .4, {filtro:'highpass', f:1800, vol:.06 * v, ataque:.1}); break;
      case 'sol': metalEm(t, e, hz(n + 24), 1.1, [1, 2, 3.01, 4.02], .02 * v); ruidoEm(t, d, .6, {filtro:'highpass', f:6200, vol:.03 * v, ataque:.25}); break;
      case 'abismo': tomEm(t, e, hz(n - 12), 1.2, {tipo:'sawtooth', fim:hz(n - 17), vol:.07 * v, passaBaixa:260, ataque:.3}); ruidoEm(t, d, .9, {f:120, fim:900, q:4, vol:.06 * v, ataque:.7}); break;
      case 'trombeta': metais(t, e, [hz(n), hz(n + 7), hz(n + 12)], .9, .09 * v); break;
      case 'estrelas': for (let i = 0; i < 6; i++) metalEm(t + i * .07, e, hz(n + 31 + [0, 3, 7, 10, 12, 15][i]), .5, [1, 2.76], .012 * v); break;
    }
  }
  /* grito/voz de cada monstro */
  function grito(t, d, e, P, forte){
    const k = P.tom || 1, v = forte ? 1.4 : 1;
    switch (P.grito){
      case 'ossos': estalos(t, d, 12, .3, {f:1700, filtro:'bandpass', q:2, ms:7, vol:.09 * v}); break;
      case 'grito': voz(t, d, {f:820 * k, meio:1300 * k, fim:640 * k, dur:.45, vogal:'a', form:1.6, v:.06 * v, tremor:31}); ruidoEm(t, d, .3, {filtro:'highpass', f:3500, vol:.04 * v, ataque:.05}); break;
      case 'metal': metalEm(t, e, 520, .5, [1, 2.32, 3.81], .03 * v); ruidoEm(t, d, .08, {f:900, q:2, vol:.06, ataque:.003}); break;
      case 'grunhido': voz(t, d, {f:135 * k, fim:105 * k, dur:.35, vogal:'o', v:.09 * v, tremor:19, rouco:500}); break;
      case 'sussurro': sussurro(t, e, .5, .06 * v, 'o'); break;
      case 'rosnado': voz(t, d, {f:95 * k, fim:80 * k, dur:.6, vogal:'u', v:.1 * v, tremor:27, rouco:420}); break;
      case 'engrenagem': engrenagens(t, d, 6, .04 * v); break;
      case 'rugido': case 'quimera': voz(t, e, {f:78 * k, meio:95 * k, fim:60 * k, dur:1.1, vogal:'a', v:.12 * v, tremor:21, rouco:600, ataque:.08}); if (P.grito === 'quimera') sibilo(t + .35, d, .6, .05 * v); break;
      case 'mugido': voz(t, e, {f:120 * k, meio:150 * k, fim:85 * k, dur:1, vogal:'o', v:.11 * v, tremor:17, rouco:500, ataque:.12}); break;
      case 'hidra': voz(t,e,{f:69*k,meio:104*k,fim:45*k,dur:1.32,vogal:'a',v:.13*v,tremor:17,rouco:560,ataque:.06}); sibilo(t+.28,d,1.07,.065*v); break;
      case 'sibilo': sibilo(t, d, .7, .07 * v); break;
    }
  }
  /* vozes: tratamento de cada herói (tom <1 = mais grave; eco = salão; coro = leve dobra) */
  const VOZ_FX = {
    hades:{tom:.97, grave:4, eco:.5}, zeus:{eco:.5, brilho:2.5}, poseidon:{grave:3, eco:.45},   /* v0.12: sem coro/tom no Poseidon (deixava a fala estranha) */
    leandros:{grave:3, eco:.3}, nikias:{tom:.96, grave:4, eco:.3}, theron:{eco:.5}, erebos:{tom:.95, grave:3, eco:.6, coro:true},
    nyxara:{eco:.5, coro:true}, aurelios:{eco:.5, brilho:3}, helion:{eco:.4, brilho:2.5}, chloris:{eco:.45}, ianthe:{eco:.4},
    hercules:{tom:.97, grave:4, eco:.35}, perseu:{eco:.35, brilho:2}, panaceia:{eco:.5, brilho:2},   /* v0.21.2: vozes novas */
  };
  const vozBuf = {};
  function carregarVoz(cid){
    if (vozBuf[cid] || typeof VOZES !== 'object' || !VOZES[cid] || !G) return;
    vozBuf[cid] = 'carregando';
    fetch(VOZES[cid]).then(r => r.arrayBuffer()).then(ab => G.ac.decodeAudioData(ab)).then(b => { vozBuf[cid] = b; }).catch(() => { delete vozBuf[cid]; });
  }
  /* v1.50: falas em português por momento, um arquivo por personagem (js/data/vozes/<id>.js: FALAS_PT[id] = {esp, esp2, hab,
     entra, vence, chefe, queda, fase, fase3}). Só é pedido quando aquele personagem entra em cena; em inglês ficam as antigas. */
  const FP = {buf:{}, pedido:{}, falhou:{}, vez:{}};
  const FALAS_TEM = new Set('aurelios automato chloris ciclope cronos damon encelado equidna erebos eudora gorgona hades hecatonquiro helion hercules hidra hiperion ianthe kallias kraken leandros lykos minotauro myron nikias nyxara panaceia perseu phaedra poseidon quimera thalassa theron tifao zeus'.split(' '));
  const falasPt = cid => FALAS_TEM.has(cid) && !FP.falhou[cid] && !(typeof idiomaAtual === 'function' && idiomaAtual() === 'en');
  function carregarFalas(cid){
    const F = window.FALAS_PT && window.FALAS_PT[cid];
    if (!F){ if (FP.pedido[cid] || typeof document === 'undefined') return; FP.pedido[cid] = true;
      const el = document.createElement('script'); el.src = 'js/data/vozes/' + cid + '.js' + (typeof KLEOS_V === 'string' && KLEOS_V ? '?v=' + KLEOS_V : ''); el.async = true;
      el.onload = () => { if (window.FALAS_PT && window.FALAS_PT[cid]) carregarFalas(cid); else FP.falhou[cid] = true; }; el.onerror = () => { FP.falhou[cid] = true; }; document.head.appendChild(el); return; }
    if (FP.buf[cid] || !G) return; const D = FP.buf[cid] = {};
    const prontos=Object.keys(FP.buf); while(prontos.length>8){ const velho=prontos.shift(); if(velho!==cid){ delete FP.buf[velho]; if(FP.pedido) delete FP.pedido[velho]; } }
    for (const m in F) fetch(F[m]).then(r => r.arrayBuffer()).then(ab => G.ac.decodeAudioData(ab)).then(b => { D[m] = b; }).catch(() => {});
    delete window.FALAS_PT[cid];   /* o texto do áudio não fica na memória */
  }
  function falaPt(cid, m){
    const D = FP.buf[cid]; if (!D){ carregarFalas(cid); return null; }
    if (m === 'esp' && D.esp2){ const n = FP.vez[cid] = (FP.vez[cid] || 0) + 1; if (n % 2 === 0) return D.esp2; }
    return D[m] || null;
  }
  function perfilDe(id){
    if (!id) return null;
    const [tipo, k0] = id.split(':'), k = {espartoi:'esqueleto'}[k0] || k0;   /* nomes da Escadaria → perfil */
    if (tipo === 'monstro') return PERFIL_MONSTRO[k] || {arma:'espada', el:'sombra', tom:1, grito:'grunhido'};
    if (PERFIL_HEROI[k]) return PERFIL_HEROI[k];
    const c = typeof C === 'function' && C(k); if (!c) return null;   /* herói sem perfil: pela classe e elemento */
    const arma = {tanque:'escudo', guerreiro:'espada', assassino:'adagas', arqueiro:'arco', mago:'cajado', curandeiro:'cajado'}[c.cls] || 'espada';
    return {arma, el:c.el, tom:1, nota:0, voz:'a', ass:null};
  }
  /* ---------- v0.21.2: EFEITOS GRAVADOS DOS ATAQUES ----------
     js/data/sons-embutidos.js (SONS_GRAV: 80 sons x 2 variantes, Opus) gerado no computador por um modelo aberto de
     efeitos (Stable Audio 3 Small SFX) e escolhido pelo CLAP (tools/sons-local.py, escolher-sons.py, juntar-sons.py).
     O arquivo só é pedido quando o som liga (script injetado: não pesa na abertura e funciona em file://) e cada
     personagem decodifica só as próprias chaves: arma no ar e no acerto, elemento, assinatura e o ESPECIAL próprio
     (heróis); grito e queda (monstros). Enquanto não chegou — ou com "Efeitos dos golpes: Sintetizados" — toca a
     síntese de antes, que continua sendo a reserva de tudo. */
  const SG = {buf:{}, ult:{}, uso:{}, fila:new Set(), perfis:{}, pedido:false, falhou:false};
  const ASS_GRAV = {trovao:'el-trovao', rocha:'el-terra', labareda:'el-fogo', onda:'ass-mare', coro:null};   /* assinaturas que reaproveitam outro som (o coro fica sintetizado) */
  const chaveAss = P => !P.ass ? null : P.ass in ASS_GRAV ? ASS_GRAV[P.ass] : 'ass-' + P.ass;
  const gravadosLigados = () => cfg('efeitosGravados', true) !== false;
  function pedirArquivoSons(){
    if (SG.pedido || typeof SONS_GRAV === 'object' || typeof document === 'undefined') return; SG.pedido = true;
    const s = document.createElement('script'); s.src = 'js/data/sons-embutidos.js' + (typeof KLEOS_V === 'string' && KLEOS_V ? '?v=' + KLEOS_V : '');   /* v1.42: mesma versão do resto */ s.async = true;
    s.onload = () => { const f = [...SG.fila]; SG.fila.clear(); f.forEach(carregarSom); };
    s.onerror = () => { SG.falhou = true; };
    document.head.appendChild(s);
  }
  function carregarSom(k){
    if (!k || SG.buf[k] || !G) return;
    if (typeof SONS_GRAV !== 'object'){ SG.fila.add(k); pedirArquivoSons(); return; }
    if (!SONS_GRAV[k]){ SG.buf[k] = 'sem'; return; }
    SG.buf[k] = 'carregando';
    Promise.all(SONS_GRAV[k].map(u => fetch(u).then(r => r.arrayBuffer()).then(ab => G.ac.decodeAudioData(ab))))
      .then(bs => { SG.buf[k] = bs; SG.uso[k] = performance.now();
        /* crash iOS: buffer decodificado e grande (float32) e nunca saia; teto de 36 chaves,
           as mais antigas sem uso voltam a ser decodificadas sob demanda (a sintese cobre o meio) */
        const prontas = Object.keys(SG.buf).filter(x => Array.isArray(SG.buf[x]));
        const teto=(typeof DESEMPENHO==='object'&&DESEMPENHO.movel)?18:36; if (prontas.length > teto){ prontas.sort((a, b) => (SG.uso[a] || 0) - (SG.uso[b] || 0));
          for (const x of prontas.slice(0, prontas.length - teto)){ delete SG.buf[x]; delete SG.uso[x]; } }
      }).catch(() => { SG.buf[k] = 'falhou'; });
  }
  function chavesDe(id, P){
    if (!P) return [];
    const ks = ['ar-' + P.arma, 'acerto-' + P.arma, 'el-' + P.el];
    if (id.startsWith('monstro:')) ks.push('grito-' + P.grito, 'morte-queda');
    else { ks.push('esp-' + id.split(':')[1]); if (chaveAss(P)) ks.push(chaveAss(P)); }
    return ks;
  }
  function carregarPerfil(id){
    if (SG.perfis[id] || !gravadosLigados()) return; SG.perfis[id] = 1;
    chavesDe(id, perfilDe(id)).forEach(carregarSom);
  }
  /* toca uma gravação no destino; false = ainda não dá (a síntese cobre). tom: velocidade (muda altura e duração);
     dur: corta antes do fim com saída suave (camada de elemento nos acertos comuns). */
  function gravado(t, dest, k, vol, o = {}){
    if (!gravadosLigados()) return false;
    const bs = SG.buf[k]; if (!Array.isArray(bs)){ carregarSom(k); return false; } SG.uso[k] = performance.now();
    let i = Math.floor(Math.random() * bs.length); if (bs.length > 1 && i === SG.ult[k]) i = (i + 1) % bs.length; SG.ult[k] = i;
    const b = bs[i], src = fonte(), r = (o.tom || 1) * (1 + (Math.random() * 2 - 1) * .04), g = ganho(vol);
    src.buffer = b; src.playbackRate.value = r; src.connect(g); g.connect(dest);
    let fim = t + b.duration / r;
    if (o.dur && t + o.dur < fim){ fim = t + o.dur; g.gain.setValueAtTime(vol, fim - .08); g.gain.linearRampToValueAtTime(.0001, fim); }
    src.start(t); src.stop(fim + .01);
    return true;
  }
  /* acao: 'golpe' (ar), 'acerto', 'forte', 'disparo', 'ativa', 'especial', 'morte'. Cada camada tenta a gravação
     e, se não der, usa a síntese daquela camada. As gravações seguem o timbre do personagem de leve (raiz do tom). */
  function somAcao(t, d, e, P, acao, monstro, id = ''){
    const k = P.tom || 1, kg = Math.sqrt(k), kv = Math.pow(k, .7);
    const ar = (v = 1) => gravado(t, d, 'ar-' + P.arma, .28 * v, {tom:kg}) || armaAr(t, d, e, P.arma, k);
    const acerto = forte => gravado(t, d, 'acerto-' + P.arma, forte ? .62 : .48, {tom:forte ? kg * .93 : kg}) || armaAcerto(t, d, e, P.arma, k, forte);
    const el = (tt, v, dur) => gravado(tt, e, 'el-' + P.el, v, {dur}) || elemento(tt, d, e, P.el, v);
    const ass = (tt, v) => (!chaveAss(P) || !gravado(tt, e, chaveAss(P), .5 * v, {tom:P.ass === 'onda' ? 1.15 : 1})) && assinatura(tt, d, e, P, v);
    const grita = (tt, v = 1, tom = 1) => gravado(tt, e, 'grito-' + P.grito, .5 * v, {tom:kv * tom}) || grito(tt, d, e, Object.assign({}, P, {tom:k * tom}), v > 1);
    if (acao === 'golpe'){ ar(); if (monstro && Math.random() < .45) grita(t, .65); }   /* o golpe comum fica abaixo do acerto e do especial */
    else if (acao === 'disparo') ar(.8);
    else if (acao === 'acerto' || acao === 'forte'){ const f = acao === 'forte'; acerto(f); if (f || enxuto > .7) el(t, f ? .4 : .2, f ? .8 : .4); }
    else if (acao === 'ativa'){ ar(); el(t + .08, .55); if (P.ass) ass(t + .05, .8); if (monstro) grita(t, 1.3); }
    else if (acao === 'especial'){
      taiko(t, d, 52 * (k > 1 ? 1.08 : .95), .5);
      if (monstro){ grita(t, 1.5, .95); el(t + .1, .8); return; }
      const proprio = gravado(t + .04, e, 'esp-' + id.split(':')[1], .75);
      const n = P.nota || 0, v = proprio ? .7 : 1;   /* com o especial gravado, o coro e os metais ficam de moldura */
      coro(t + .02, e, [hz(n + 12), hz(n + 19), hz(n + 24)], 1.6, P.voz || 'a', .055 * v); metais(t + .02, e, [hz(n), hz(n + 7), hz(n + 12)], 1.2, .08 * v);
      if (!proprio) el(t + .1, .9);
      if (P.ass) ass(t + .15, proprio ? .6 : 1.2);
    }
    /* v0.24: o titã desperta (abertura da Caçada): tambor grave e o grito do próprio monstro, mais grave e abaixo do especial */
    else if (acao === 'desperta' && monstro){ taiko(t, d, 44, .32); grita(t + .12, 1.1, .85); }
    else if (acao === 'morte' && monstro){ grita(t, 1, .8); gravado(t + .2, d, 'morte-queda', .45, {tom:kg}) || ruidoEm(t + .2, d, .3, {filtro:'lowpass', f:600, fim:120, vol:.18, ataque:.004}); }
  }

  /* ---------- MÚSICA: sequenciador com antecedência (16 passos por compasso) ---------- */
  const hz = s => 73.416 * Math.pow(2, s / 12);            /* semitons a partir de Ré2 */
  const norm = r => r > 5 ? r - 12 : r;
  const vozes = (r, q) => { r = norm(r); return [hz(r + 12), hz(r + 19), hz(r + 24), hz(r + 12 + (q === 'm' ? 15 : 16))]; };
  const potencia = r => { r = norm(r); return [hz(r), hz(r + 7), hz(r + 12)]; };
  /* v0.11.1: UMA TRILHA PARA CADA MODO. Cada cena é só dados: andamento, escala, progressão e camadas
     (bordão, coro, tambores, cordas, metais, sopro, sino, lira, bigorna, vapor, brilho dissonante). */
  const ESC_M = {frigio:[0, 1, 3, 5, 7, 8, 10], eolio:[0, 2, 3, 5, 7, 8, 10], dorico:[0, 2, 3, 5, 7, 9, 10], harmonica:[0, 2, 3, 5, 7, 8, 11], frigioDom:[0, 1, 4, 5, 7, 8, 10]};
  const FRIGIO = [0, 1, 3, 5, 7, 8, 10, 12, 13, 15, 17];
  const escalaLonga = e => e.concat(e.map(x => x + 12)).slice(0, 11);
  function frase(r, batida, escala = FRIGIO){
    const E = escala.length > 7 ? escala : escalaLonga(escala);
    const n = 4 + Math.floor(Math.random() * 3), notas = []; let i = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++){
      i = Math.max(0, Math.min(E.length - 1, i + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      if (k === n - 1) i = [0, 4, 7].filter(x => x < E.length)[Math.floor(Math.random() * 3)] || 0;   /* termina numa nota do acorde */
      notas.push([hz(24 + norm(r) + E[i]), batida * [1, 1, 2, 2, 3][Math.floor(Math.random() * 5)] * (k === n - 1 ? 2 : 1)]);
    }
    return notas;
  }
  const PROG_LENTA = [[0, 'm'], [1, 'M'], [0, 'm'], [-2, 'M'], [-4, 'M'], [1, 'M'], [-2, 'M'], [0, 'm']];
  const PROG_LUTA = [[0, 'm'], [0, 'm'], [-4, 'M'], [-2, 'M'], [0, 'm'], [0, 'm'], [1, 'M'], [-2, 'M']];
  const CENAS = {
    /* telas */
    sala:     {bpm:54, escala:'frigio', prog:PROG_LENTA, barras:2, L:{bordao:.09, coro:{v:.055, alterna:true}, taiko:{p:[0], v:.26, alt:[0, 10]}, sopro:{cada:8, fase:2, v:.045}, sino:{cada:8, v:.03}}},
    oraculo:  {bpm:60, escala:'frigio', prog:[[0, 'm'], [-4, 'M'], [1, 'M'], [0, 'm']], barras:2, L:{bordao:.07, coro:{v:.045, vogal:'o'}, taiko:{p:[0], v:.14}, aro:{p:[], fantasma:[6, 14], v:.035}, lira:{p:[0, 3, 6, 9, 12], arp:[0, 7, 12, 15, 19], v:.03}, sino:{cada:4, v:.045}}},
    central:  {bpm:66, escala:'dorico', prog:[[0, 'm'], [-2, 'M'], [3, 'M'], [0, 'm']], barras:2, L:{bordao:.06, lira:{p:[0, 4, 8, 12], arp:[0, 7, 12, 10], v:.04}, taiko:{p:[0, 8], v:.12}, sopro:{cada:4, fase:1, v:.035}}},
    /* batalhas */
    combate:  {bpm:96, escala:'frigio', prog:PROG_LUTA, barras:1, L:{taiko:{p:[0, 6, 8], v:.34, alt:[0, 6, 8, 14]}, virada:true, aro:{p:[4, 12], fantasma:[2, 6, 10, 14], v:.12}, corda:{notas:[0, 0, 12, 0, 0, 7, 0, 12], v:.06}, metais:{cada:2, v:.085}, coro:{v:.06, cada:8}, sino:{cada:16, fase:8, v:.035}}},
    chefe:    {bpm:104, escala:'harmonica', prog:[[0, 'm'], [-4, 'M'], [1, 'M'], [-5, 'M']], barras:1, L:{taiko:{p:[0, 3, 6, 8, 11, 14], v:.42}, virada:true, aro:{p:[4, 12], v:.14}, corda:{notas:[0, 12, 0, 11, 0, 12, 0, 7], v:.065}, metais:{cada:1, v:.1}, coro:{v:.065, cada:2}, coroAlto:{v:.03, cada:4}, bordao:.08}},
    acao:     {bpm:112, escala:'frigio', prog:PROG_LUTA, barras:1, L:{taiko:{p:[0, 3, 6, 8, 11], v:.34, alt:[0, 3, 6, 8, 11, 14]}, virada:true, aro:{p:[4, 12], fantasma:[2, 6, 10, 14], v:.12}, corda:{notas:[0, 0, 12, 0, 0, 7, 0, 12], v:.06}, metais:{cada:2, v:.085}, coro:{v:.06, cada:8}}},
    escadaria:     {bpm:108, escala:'dorico', prog:PROG_LUTA, barras:1, L:{taiko:{p:[0, 3, 6, 8, 11], v:.34, alt:[0, 3, 6, 8, 11, 14]}, virada:true, aro:{p:[4, 12], fantasma:[2, 6, 10, 14], v:.12}, corda:{notas:[0, 0, 12, 0, 0, 7, 0, 12], v:.06}, metais:{cada:2, v:.085}, coro:{v:.06, cada:8}}},
    /* um tema para cada modo da Central */
    provacao: {bpm:92, escala:'dorico', prog:[[0, 'm'], [-2, 'M'], [-4, 'M'], [-2, 'M']], barras:1, L:{taiko:{p:[0, 8], v:.36}, aro:{p:[2, 4, 6, 10, 12, 14], v:.06}, metais:{cada:2, v:.095}, corda:{notas:[0, 7, 12, 7, 0, 7, 10, 7], v:.05}, sopro:{cada:4, fase:2, v:.04}}},
    forja:    {bpm:84, escala:'frigio', raiz:-2, prog:[[0, 'm'], [0, 'm'], [1, 'M'], [-2, 'M']], barras:1, L:{bigorna:{p:[0, 6, 8], v:.045}, taiko:{p:[0, 8], v:.36, f:48}, corda:{notas:[0, 0, 0, 3, 0, 0, 5, 3], v:.06}, vapor:{cada:4}, metais:{cada:4, v:.09}, bordao:.07}},
    ascensao: {bpm:58, escala:'eolio', raiz:5, prog:[[0, 'm'], [-4, 'M'], [-2, 'M'], [-7, 'm']], barras:2, L:{coroAlto:{v:.05, cada:1}, sino:{cada:2, v:.04, oit:7}, lira:{p:[0, 4, 8, 12], arp:[0, 7, 12, 14, 15], v:.035}, bordao:.05, taiko:{p:[0], v:.09}}},
    torre:    {bpm:76, escala:'frigio', raiz:-1, prog:[[0, 'm'], [1, 'M'], [0, 'm'], [6, 'M']], barras:1, L:{bordao:.1, corda:{notas:[0, 1, 3, 1, 0, 1, 6, 5], v:.055}, taiko:{p:[0], v:.3, alt:[0, 12]}, coro:{v:.05, vogal:'u', cada:2}, sino:{cada:8, v:.03, oit:-12}}},
    defesa:   {bpm:100, escala:'eolio', prog:[[0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'm']], barras:1, L:{taiko:{p:[0, 4, 8, 10, 12], v:.4}, virada:true, aro:{p:[2, 6, 14], v:.1}, chamado:{cada:4}, metais:{cada:2, v:.09}, corda:{notas:[0, 0, 7, 0, 0, 5, 0, 3], v:.055}}},
    ruinas:   {bpm:72, escala:'frigioDom', raiz:3, prog:[[0, 'M'], [1, 'M'], [0, 'M'], [-2, 'm']], barras:2, L:{aro:{p:[0, 3, 6, 10, 12], v:.08}, sopro:{cada:2, fase:1, v:.05}, bordao:.06, lira:{p:[0, 6, 10], arp:[0, 4, 7], v:.03}}},
    fendas:   {bpm:80, escala:'harmonica', raiz:6, prog:[[0, 'm'], [6, 'M'], [1, 'M'], [6, 'M']], barras:2, L:{brilho:{v:.012}, bordao:.08, taiko:{p:[0, 7], v:.2}, coro:{v:.04, vogal:'u', cada:2}, corda:{notas:[0, 6, 0, 6, 1, 7, 1, 6], v:.04}}},
    infinito: {bpm:120, escala:'eolio', prog:[[0, 'm'], [-4, 'M'], [-2, 'M'], [0, 'm']], barras:1, L:{taiko:{p:[0, 4, 8, 12], v:.36, alt:[0, 2, 4, 8, 10, 12, 14]}, virada:true, aro:{p:[4, 12], fantasma:[2, 6, 10, 14], v:.12}, corda:{notas:[0, 12, 0, 7, 0, 12, 3, 7], v:.06}, metais:{cada:2, v:.08}}},
    guardioes:{bpm:56, escala:'dorico', raiz:-3, prog:[[0, 'm'], [-2, 'M'], [3, 'M'], [-4, 'M']], barras:2, L:{coro:{v:.06, vogal:'o', cada:1}, sino:{cada:2, v:.05}, bordao:.08, taiko:{p:[0], v:.22, alt:[0, 8]}, metais:{cada:4, v:.07}}},
    titas:    {bpm:70, escala:'frigio', raiz:-5, prog:[[0, 'm'], [1, 'M'], [-2, 'M'], [0, 'm']], barras:1, L:{taiko:{p:[0, 10], v:.55, f:44}, virada:true, metais:{cada:1, v:.11}, coro:{v:.07, cada:2}, bordao:.12, corda:{notas:[0, 0, 0, 0, 1, 1, 0, 0], v:.05}}},
  };
  /* tela de título: solene e convidativa (coro alto, lira, sinos, tambor distante) */
  CENAS.abertura = {bpm:50, escala:'eolio', raiz:-2, prog:[[0, 'm'], [-4, 'M'], [-2, 'M'], [3, 'M']], barras:2, L:{bordao:.07, coro:{v:.05, vogal:'a', cada:1}, coroAlto:{v:.03, cada:2}, lira:{p:[0, 3, 6, 9, 12], arp:[0, 7, 12, 15, 19], v:.035}, sino:{cada:4, v:.04}, taiko:{p:[0], v:.16, f:50}, sopro:{cada:8, fase:4, v:.04}}};
  CENAS.misterio = CENAS.oraculo;   /* nome antigo */
  const MUS = {cena:null, bus:null, prox:0, passo:0, timer:0, checa:0, abafadoAte:0};
  function passoMusica(cena, p, t, b){
    const C = CENAS[cena] || CENAS.sala, L = C.L, st = p % 16, bar = Math.floor(p / 16), ci = Math.floor(bar / C.barras) % C.prog.length;
    const [r0, q] = C.prog[ci], r = r0 + (C.raiz || 0), s16 = 60 / C.bpm / 4, novo = st === 0 && bar % C.barras === 0, durAc = s16 * 16 * C.barras;
    const escala = ESC_M[C.escala] || ESC_M.frigio, fimFrase = bar % 8 === 7;
    if (L.bordao && novo) bordao(t, b, hz(norm(r)), durAc + 1.6, L.bordao);
    if (L.coro && novo && bar % (L.coro.cada || 1) === 0) coro(t, b, vozes(r, q), durAc * (L.coro.cada || 1) + 1.2, L.coro.alterna ? (ci % 2 ? 'o' : 'a') : (L.coro.vogal || 'a'), L.coro.v);
    if (L.coroAlto && novo && bar % (L.coroAlto.cada || 1) === 0) coro(t, b, vozes(r + 12, q).slice(0, 3), durAc * (L.coroAlto.cada || 1) + 1, 'a', L.coroAlto.v);
    if (L.taiko){ const pad = bar % 2 && L.taiko.alt ? L.taiko.alt : L.taiko.p; if (pad.includes(st)) taiko(t, b, L.taiko.f || 56, st === 0 ? L.taiko.v : L.taiko.v * .7); }
    if (L.virada && fimFrase && st >= 12) taiko(t, b, 68, .2 + (st - 12) * .08);
    if (L.aro){ if (L.aro.p.includes(st)) aro(t, b, L.aro.v); else if (L.aro.fantasma && L.aro.fantasma.includes(st) && Math.random() < .45) aro(t, b, L.aro.v * .3); }
    if (L.corda && st % 2 === 0) corda(t, b, hz(norm(r) + L.corda.notas[st / 2 % L.corda.notas.length]), s16 * 1.7, L.corda.v);
    if (L.metais && novo && bar % L.metais.cada === 0) metais(t, b, potencia(r), s16 * 16 * Math.max(1, L.metais.cada) * (L.metais.cada > 1 ? 1 : .9), L.metais.v);
    if (L.sopro && st === 0 && bar % L.sopro.cada === (L.sopro.fase || 0) && Math.random() < .85) sopro(t, b, frase(r, s16 * 4, escala), L.sopro.v);
    if (L.sino && st === 0 && bar % L.sino.cada === (L.sino.fase || 0)) sino(t, b, hz(norm(r) + 24 + (L.sino.oit || 0)), L.sino.v);
    if (L.lira && L.lira.p.includes(st)){ const i = L.lira.p.indexOf(st); lira(t, b, hz(norm(r) + 12 + L.lira.arp[i % L.lira.arp.length]), L.lira.v); }
    if (L.bigorna && L.bigorna.p.includes(st)) bigorna(t, b, L.bigorna.v * (st === 0 ? 1.2 : 1));
    if (L.vapor && st === 0 && bar % L.vapor.cada === 3) ruidoEm(t, b, 1.2, {filtro:'highpass', f:2600, vol:.025, ataque:.3});
    if (L.chamado && st === 0 && bar % L.chamado.cada === 0) metais(t, b, [hz(norm(r) + 12), hz(norm(r) + 19)], s16 * 6, .07);   /* toque de trompa */
    if (L.brilho && st % 4 === 2 && Math.random() < .5) metalEm(t, b, hz(norm(r) + 36 + [0, 6, 13][Math.floor(Math.random() * 3)]), 1.4, [1, 2.76], L.brilho.v);
  }
  /* ---- v0.21.1: TRILHAS GRAVADAS ----
     Ascensão: Juramento dos Três, composição original a 96 bpm (80 s + 5 s de transição).
     Sala e Escadaria: Constelações de Âmbar e Jardim das Nuvens (76 e 108 bpm).
     Demais faixas instrumentais originais geradas no próprio computador (ACE-Step 1.5, licença MIT; tools/gerar-trilhas.ps1 e
     tools/laco-trilha.py), em assets/audio/trilhas/<nome>.mp3. Com a opção "Trilha gravada" ligada (padrão) tocam no
     lugar da sintetizada; a cena sem faixa própria usa a de clima mais próximo (TRILHA_DE); se o arquivo falhar, a
     sintetizada volta sozinha. Laço sem emenda: dois "decks"; ~5 s antes do fim o outro entra do começo enquanto este
     some. Volume e "abafar" sob as vinhetas passam pelo canal da música (G.mus) quando a página vem de um servidor;
     aberta como arquivo (file://) o navegador não deixa o som do elemento entrar no WebAudio, e o volume vai no elemento. */
  /* v0.84: uma faixa por domínio de chefe final (blocos de 12 templos depois do Hipérion), no clima do chefe;
     sem a gravada, a sintetizada é a da Ascensão (CENAS['dom-*'] abaixo) */
  const DOM_TRILHAS = ['cronos', 'tifao', 'kraken', 'encelado', 'equidna', 'hecatonquiro'];
  DOM_TRILHAS.forEach(d => { CENAS['dom-' + d] = CENAS.ascensao; });
  const TRILHAS_GRAV = ['abertura', 'sala', 'oraculo', 'combate', 'acao', 'ascensao', 'chefe', 'escadaria', ...DOM_TRILHAS.map(d => 'dom-' + d)];
  const TRILHA_DE = {misterio:'oraculo', central:'oraculo', ruinas:'oraculo', fendas:'oraculo', provacao:'combate', torre:'combate', forja:'sala',
    defesa:'acao', infinito:'acao', titas:'chefe', guardioes:'chefe'};
  const gravadaLigada = () => cfg('trilhaGravada', true) !== false;
  // Mesma harmonia em dois andamentos. Partituras em tools/aurora/partitura.py.
  const arquivosVale = {abertura:'alvorada',ascensao:'marcha'};
  const arqTrilha = n => 'assets/audio/trilhas/' + (arquivosVale[n] || n) + '.mp3';
  const GRAV = {nome:null, decks:[], ativo:0, falhou:{}, viaAudio:/^https?:$/.test(location.protocol), CRUZA:5, ganho:2, t:0};   /* ganho 2 (+6 dB): medido para ficar no nível da sintetizada (~-21 dB na saída) */
  function trilhaPara(cena){
    if (!cena || !gravadaLigada() || typeof Audio === 'undefined') return null;
    const n = TRILHAS_GRAV.includes(cena) ? cena : TRILHA_DE[cena];
    return n && !GRAV.falhou[n] ? n : null;
  }
  function deck(i){
    if (GRAV.decks[i]) return GRAV.decks[i];
    const el = new Audio(); el.preload = 'auto';
    const D = {el, nome:null, nivel:0, alvo:0, vel:1, g:null, tenta:0};
    el.addEventListener('error', () => {   /* faixa que não carrega: a cena volta para a sintetizada */
      if (!D.nome || !el.getAttribute('src')) return;
      GRAV.falhou[D.nome] = true; D.alvo = D.nivel = 0;
      if (GRAV.nome === D.nome){ const c = MUS.cena; GRAV.nome = null; MUS.cena = null; trocarCena(c); }
    });
    el.addEventListener('ended', () => { if (D.alvo > 0 && D.nome === GRAV.nome){ el.currentTime = 0; tocarEl(D); } });   /* sem duração conhecida, o laço é o fim */
    if (GRAV.viaAudio && G) try {
      if (!G.musSeco){ G.musSeco = G.ac.createGain(); G.musSeco.gain.value = G.mus.gain.value; G.musSeco.connect(G.comp); }   /* a faixa já tem ambiência: não vai ao eco do salão */
      const s = G.ac.createMediaElementSource(el); D.g = G.ac.createGain(); D.g.gain.value = 0; s.connect(D.g); D.g.connect(G.musSeco);
    } catch (e){ D.g = null; }
    return GRAV.decks[i] = D;
  }
  function tocarEl(D){ D.tenta = performance.now(); const p = D.el.play(); if (p && p.catch) p.catch(() => {}); }
  function gravEntrar(D, nome, seg){   /* o deck começa a faixa do zero e chega ao volume cheio em seg segundos */
    if (D.nome !== nome || !D.el.getAttribute('src')){ D.nome = nome; D.el.src = arqTrilha(nome); }
    try { D.el.currentTime = 0; } catch (e){}
    D.el.muted = false; D.alvo = 1; D.vel = 1 / seg; tocarEl(D);
  }
  function gravTrocar(nome){   /* a faixa atual some em 1,5 s e a nova entra em 2,8 s (null = só some) */
    if (GRAV.nome === nome) return;
    GRAV.decks.forEach(D => { D.alvo = 0; D.vel = 1 / 1.5; });
    GRAV.nome = nome;
    if (!nome) return;
    const [a, b] = [deck(0), deck(1)];
    GRAV.ativo = a.nivel <= b.nivel ? 0 : 1;   /* entra no deck mais calado */
    gravEntrar(GRAV.decks[GRAV.ativo], nome, 2.8);
  }
  /* a cada passo do sequenciador (~90 ms): rampas de volume, laço cruzado, pausa fora de cena */
  function gravPasso(){
    const ms = performance.now(), dt = Math.min(.5, (ms - (GRAV.t || ms)) / 1000); GRAV.t = ms;
    if (!GRAV.decks.length) return;
    const fora = document.hidden || !musicaLigada();
    const mestre = (fora ? 0 : volMusica() * (ms < MUS.abafadoAte ? .3 : 1)) * GRAV.ganho;
    const A = GRAV.decks[GRAV.ativo], d = A && A.el.duration;
    if (A && GRAV.nome && A.nome === GRAV.nome && A.alvo > 0 && d > GRAV.CRUZA * 3 && A.el.currentTime > d - GRAV.CRUZA){
      A.alvo = 0; A.vel = 1 / GRAV.CRUZA; GRAV.ativo = 1 - GRAV.ativo; gravEntrar(deck(GRAV.ativo), GRAV.nome, GRAV.CRUZA);
    }
    for (const D of GRAV.decks){
      D.nivel += Math.sign(D.alvo - D.nivel) * Math.min(Math.abs(D.alvo - D.nivel), D.vel * dt);
      const g = Math.sin(D.nivel * Math.PI / 2);   /* cruzamento de potência constante */
      if (D.g) D.g.gain.setTargetAtTime(g * GRAV.ganho, G.ac.currentTime, .04);
      else D.el.volume = Math.max(0, Math.min(1, g * mestre));
      if ((fora || (D.nivel <= 0 && D.alvo <= 0)) && !D.el.paused) D.el.pause();
      else if (!fora && D.alvo > 0 && D.el.paused && D.nome && ms - D.tenta > 2000) tocarEl(D);
    }
  }
  /* iPhone: cada elemento de áudio só toca sozinho depois de tocar uma vez dentro de um toque do jogador */
  function gravDestravar(){
    if (GRAV.destravado || !gravadaLigada() || typeof Audio === 'undefined' || !G) return;
    GRAV.destravado = true;
    const n = trilhaPara(cenaDaTela()) || 'sala';
    [0, 1].forEach(i => { const D = deck(i); if (D.nome) return; D.nome = n; D.el.src = arqTrilha(n); D.el.muted = true;
      const p = D.el.play(); if (p && p.then) p.then(() => { if (D.alvo <= 0) D.el.pause(); }, () => {}); });
  }
  /* troca de trilha: a anterior some em ~1,5 s, a nova entra em ~2,5 s */
  function trocarCena(nome){
    if (!G || MUS.cena === nome) return;
    const t = agora();
    if (MUS.bus){ const velho = MUS.bus; velho.gain.cancelScheduledValues(t); velho.gain.setValueAtTime(velho.gain.value, t); velho.gain.linearRampToValueAtTime(0, t + 1.5); setTimeout(() => { try { velho.disconnect(); } catch (_){} }, 9000); }
    MUS.cena = nome; MUS.passo = 0; MUS.prox = t + .3;
    const grav = trilhaPara(nome);
    gravTrocar(grav);
    if (!nome || grav){ MUS.bus = null; return; }
    MUS.bus = G.ac.createGain(); MUS.bus.gain.setValueAtTime(0, t); MUS.bus.gain.linearRampToValueAtTime(1, t + 2.8); MUS.bus.connect(G.mus);
  }
  /* v0.64 (PDF V3, requisito 16): dois estados musicais na Ascensão. A marcha segue sem recomeçar; com a arena fechada
     entra por cima uma CAMADA DE COMBATE (taikos, aro e metais no acorde da vez) presa ao compasso da própria faixa:
     a gravada tem 0,51 s por tempo e ciclo de 8 acordes, 1 por compasso (tools/aurora/partitura.py); a sintetizada
     segue o sequenciador. Diante do chefe do templo (não do subchefe) a trilha passa à do chefe. */
  const MARCHA = {tempo:.51, raiz:[38, 34, 41, 36, 38, 31, 34, 33]};
  const CAM = {alvo:0, bus:null, i:-1, ate:0};
  const a3Vivo = () => typeof A3 !== 'undefined' && A3 && A3.vivo;
  const a3Chefe = () => a3Vivo() && !!(A3.chefeAtual && A3.chefeAtual.chefe);
  const a3Arena = () => a3Vivo() && !!A3.arenaFechada && !a3Chefe();
  function gradeAscensao(){   /* {t0: instante do tempo 0 da faixa, tempo: s por tempo, raiz(compasso): nota MIDI} */
    if (GRAV.nome === 'ascensao'){
      const D = GRAV.decks[GRAV.ativo];
      if (!D || D.nome !== 'ascensao' || D.el.paused || !(D.el.currentTime > 0)) return null;
      return {t0:agora() - D.el.currentTime, tempo:MARCHA.tempo, raiz:c => MARCHA.raiz[c % 8]};
    }
    if (MUS.cena === 'ascensao' && MUS.bus){
      const C = CENAS.ascensao, s16 = 60 / C.bpm / 4;
      return {t0:MUS.prox - MUS.passo * s16, tempo:s16 * 4, raiz:c => 41 + C.prog[Math.floor(c / C.barras) % C.prog.length][0]};
    }
    return null;
  }
  function camadaPasso(){
    const t = agora(), quer = musicaLigada() && !document.hidden && a3Arena() ? 1 : 0;
    if (quer !== CAM.alvo){
      CAM.alvo = quer;
      if (quer && !CAM.bus){ CAM.bus = G.ac.createGain(); CAM.bus.gain.value = 0; CAM.bus.connect(G.mus); }
      if (CAM.bus){ const g = CAM.bus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(quer, t + (quer ? 1.2 : 2.6)); }
      if (!quer) CAM.ate = t + 2.8;
    }
    if (!CAM.bus || (!CAM.alvo && t > CAM.ate)) { CAM.i = -1; return; }
    const g = gradeAscensao(); if (!g) { CAM.i = -1; return; }
    const oit = g.tempo / 2;   /* grade de colcheias, contada desde o início da faixa */
    let i = CAM.i, ti = g.t0 + i * oit;
    if (i < 0 || ti < t - .15 || ti > t + 1) i = Math.ceil((t + .06 - g.t0) / oit);   /* começo, laço da faixa ou volta do segundo plano */
    const passo = G.ac.createGain(); passo.connect(CAM.bus); fimRamo = t;
    for (; g.t0 + i * oit < t + .35; i++){
      const tt = g.t0 + i * oit, c = Math.floor(i / 8), p = i % 8, r = g.raiz(c);
      if (p === 0) taiko(tt, passo, 50, .3);
      else if (p === 4) taiko(tt, passo, 60, .22);
      else if (c % 2 && (p === 6 || p === 7)) taiko(tt, passo, 72, .13);
      if (p === 2 || p === 6) aro(tt, passo, .08);
      if (p === 0 && c % 2 === 0) metais(tt, passo, [hz(r - 26), hz(r - 19)], g.tempo * 1.7, .045);
    }
    CAM.i = i;
    if (fimRamo > t) soltarDepois([passo], fimRamo); else passo.disconnect();
  }
  /* trilha de cada tela (verificada pelo próprio sequenciador: não depende de cada tela avisar) */
  function cenaDaTela(){
    if (document.getElementById('abertura')) return 'abertura';
    /* Ascensão: a marcha não recomeça nos encontros (a camada de combate entra por cima); só o chefe do templo tem faixa própria. */
    if (a3Vivo()){ if (a3Chefe()) return 'chefe';
      const d = A3.dominioTema && A3.dominioTema.id; return d && DOM_TRILHAS.includes(d) ? 'dom-' + d : 'ascensao'; }
    const on = document.querySelector('.screen.on'), id = on ? on.id : '';
    if (id === 's-batalha') return CENAS[on.dataset.musica] ? on.dataset.musica : 'combate';   /* cada modo/história define a sua */
    if (id === 's-minijogo') return CENAS[on.dataset.musica] ? on.dataset.musica : 'combate';
    if (id === 's-escadaria') return 'escadaria';
    if (id === 's-atividades') return 'central';
    if (id === 's-gacha') return 'oraculo';
    if (id === 's-provacao') return 'provacao';
    return 'sala';
  }
  function ajustarMusica(){
    if (!G) return;
    const alvo = musicaLigada() && !document.hidden ? volMusica() * (performance.now() < MUS.abafadoAte ? .3 : 1) : 0, t = agora();
    for (const c of [G.mus, G.musSeco]) if (c && Math.abs(c.gain.value - alvo) > .005){ c.gain.cancelScheduledValues(t); c.gain.setValueAtTime(c.gain.value, t); c.gain.linearRampToValueAtTime(alvo, t + .6); }   /* musSeco: trilhas gravadas, sem o eco do salão */
  }
  function agendar(){
    if (!G || G.ac.state !== 'running') return;
    if (++MUS.checa % 5 === 0){ ajustarMusica(); if (musicaLigada()) trocarCena(cenaDaTela()); }
    gravPasso(); camadaPasso();
    if (!musicaLigada() || document.hidden || !MUS.cena || !MUS.bus) return;
    const t = agora();
    if (MUS.prox < t - .2) MUS.prox = t + .05;               /* voltou de segundo plano: não despeja notas atrasadas */
    const C = CENAS[MUS.cena], s16 = 60 / C.bpm / 4;
    while (MUS.prox < t + .6){   /* v0.13: 0,6 s de antecedência — uma tela pesada travando a página não abre buraco na trilha */
      const passo = G.ac.createGain(); passo.connect(MUS.bus); fimRamo = MUS.prox;
      try { passoMusica(MUS.cena, MUS.passo, MUS.prox, passo); } catch (e){}
      if (fimRamo > MUS.prox) soltarDepois([passo], fimRamo); else passo.disconnect();
      MUS.prox += s16; MUS.passo++;
    }
  }
  document.addEventListener('visibilitychange', () => { if (G) ajustarMusica(); });

  return {
    /* r3: um fôlego de silêncio: a trilha cai rápido (60 ms), os golpes comuns esperam s segundos e a música volta abafada sob a vinheta */
    silencio(s = .18){
      if (!G) return; const t = agora(), ms = performance.now();
      calarAte = ms + s * 1000; MUS.abafadoAte = Math.max(MUS.abafadoAte || 0, ms + 1400);
      for (const c of [G.mus, G.musSeco]) if (c){ c.gain.cancelScheduledValues(t); c.gain.setValueAtTime(c.gain.value, t); c.gain.linearRampToValueAtTime(.0001, t + .06); }
      setTimeout(ajustarMusica, s * 1000);
    },
    tocar(nome, o = {}){
      if (!ligado() || !SONS[nome]) return;
      if (!iniciar()) return;
      if (G.ac.state === 'suspended'){ G.ac.resume().catch(() => {}); if (G.ac.state === 'suspended') return; }
      const ms = performance.now(), min = o.intervalo != null ? o.intervalo : 45;
      if (ultimo[nome] && ms - ultimo[nome] < min) return;   /* evita empilhar o mesmo som */
      ultimo[nome] = ms;
      if (ABAFAR[nome]){ MUS.abafadoAte = ms + ABAFAR[nome] * 1000; ajustarMusica(); }   /* a trilha abaixa sob as vinhetas */
      const ess = ESSENCIAL.has(nome), n = tocando();
      if (!ess && calarAte > ms) return;
      if (!ess && n >= LIMITE_SONS) return;                  /* luta cheia: o golpe comum excedente não entra */
      const k = ess ? 1 : densidade(ms); if (k <= 0) return;
      enxuto = Math.min(1, 6 / Math.max(1, n));
      try { ramo(k * variar() * (o.vol != null ? o.vol : 1), (t, d, e) => SONS[nome](t, d, e)); } catch (e){}   /* v0.25: o.vol (ex.: pisada longe) */
    },
    /* som próprio de cada personagem: id 'heroi:<cid>' ou 'monstro:<chave>'; acao: golpe, acerto, forte, disparo, ativa, especial, morte */
    ataque(id, acao, o = {}){
      if (!ligado()) return; const P = perfilDe(id); if (!P) return;
      if (!iniciar()) return;
      if (G.ac.state === 'suspended'){ G.ac.resume().catch(() => {}); if (G.ac.state === 'suspended') return; }
      const ms = performance.now(), chave = id + '|' + acao, min = o.intervalo != null ? o.intervalo : 45;
      if (ultimo[chave] && ms - ultimo[chave] < min) return; ultimo[chave] = ms;
      if (acao === 'especial'){ MUS.abafadoAte = ms + 1600; ajustarMusica(); }
      const ess = acao === 'especial', n = tocando();
      if (!ess && n >= (acao === 'ativa' || acao === 'morte' ? LIMITE_SONS + 4 : LIMITE_SONS)) return;
      const k = ess ? 1 : densidade(ms); if (k <= 0) return;
      enxuto = Math.min(1, 6 / Math.max(1, n));
      carregarPerfil(id);   /* v0.21.2: decodifica as gravações deste personagem (o 1º golpe ainda pode sair sintetizado) */
      try { ramo((o.vol || 1) * k * variar(), (t, d, e) => somAcao(t, d, e, P, acao, id.startsWith('monstro:'), id)); } catch (err){}
    },
    perfis:() => ({herois:Object.keys(PERFIL_HEROI), monstros:Object.keys(PERFIL_MONSTRO)}),
    /* v0.11.1: VOZ de cada herói falando o nome do especial (js/data/vozes-embutidas.js; Qwen3-TTS com voz
       desenhada por descrição). Tratamento leve por personagem: tom, corpo grave e eco de salão. */
    prepararVozes(cids){ if (!iniciar()) return; (cids || []).forEach(c => { if (falasPt(c)) carregarFalas(c); else carregarVoz(c); carregarPerfil('heroi:' + c); }); },   /* v0.21.2: e os efeitos gravados do herói */
    falar(cid, o = {}){
      if (!ligado() || cfg('vozes', true) === false) return false;
      if (!iniciar()) return false;
      const pt = falasPt(cid); if (!pt && o.momento && o.momento !== 'esp') return false;   /* as falas antigas só têm o especial */
      const b = pt ? falaPt(cid, o.momento || 'esp') : vozBuf[cid]; if (!b || b === 'carregando'){ if (!pt) carregarVoz(cid); return false; }
      /* C3PO C5: trava global — cooldown ~2,5 s, sem sobreposição; prioridade (líder) interrompe a fala comum */
      const ms = performance.now(), atual = SOM._vozAtual;
      if (atual && ms < atual.ate){ if (!o.prioridade || atual.prioridade) return false; SOM.pararVoz(); }
      else if (!o.prioridade && SOM._vozUltima && ms - SOM._vozUltima < 2500) return false;
      if (G.ac.state === 'suspended') G.ac.resume().catch(() => {});
      const fx = pt ? {grave:.5, brilho:1, eco:.1} : VOZ_FX[cid] || {}, t = agora() + (o.atraso || 0);   /* as novas já vêm com sala e corpo */
      const src = G.ac.createBufferSource(); src.buffer = b; src.playbackRate.value = fx.tom || 1;
      const grave = filtro('lowshelf', 180, null); grave.gain.value = fx.grave || 1.5;
      const presenca = filtro('peaking', 2800, 1); presenca.gain.value = fx.brilho || 1.5;
      const g = ganho(1.15 * (o.vol != null ? o.vol : 1)), eco = ganho((fx.eco != null ? fx.eco : .3) * (o.vol != null ? o.vol : 1));
      src.connect(grave); grave.connect(presenca); presenca.connect(g); g.connect(G.voz); presenca.connect(eco); eco.connect(G.eco);
      if (fx.coro){ const d = G.ac.createDelay(.05); d.delayTime.value = .018; const gd = ganho(.35 * (o.vol != null ? o.vol : 1)); presenca.connect(d); d.connect(gd); gd.connect(G.voz); }
      const durMs = b.duration / (fx.tom || 1) * 1000;
      SOM._vozAtual = {src, prioridade:!!o.prioridade, ate:ms + (o.atraso || 0) * 1000 + durMs};
      SOM._vozUltima = ms;
      src.onended = () => { [g, eco, grave, presenca].forEach(n => { try { n.disconnect(); } catch (_){} });   /* v0.13: sai do grafo ao terminar */
        if (SOM._vozAtual && SOM._vozAtual.src === src) SOM._vozAtual = null; };
      src.start(t);
      MUS.abafadoAte = performance.now() + (b.duration / (fx.tom || 1) + .6) * 1000; ajustarMusica();
      return true;
    },
    /* v1.50: fala de um momento ('esp', 'hab', 'entra', 'vence', 'fase'). O especial e a entrada têm prioridade. */
    falaDe(cid, momento = 'esp', o = {}){ return SOM.falar(cid, Object.assign({momento, prioridade:/^(esp|entra|fase|fase3|queda|vence)$/.test(momento), vol:momento === 'hab' ? .8 : 1}, o)); },
    pararVoz(){ const a = SOM._vozAtual; SOM._vozAtual = null;
      if (a && a.src){ try { a.src.onended = null; a.src.stop(); } catch (_){} } },
    temVoz:cid => falasPt(cid) || (typeof VOZES === 'object' && !!VOZES[cid]),
    /* v0.22: toca uma gravação solta (cena da invocação). o: {vol, tom, atraso (s), eco, abafar (s de música
       abaixada), reserva (nome de um som sintetizado para quando a gravação ainda não chegou ou está desligada)} */
    efeito(k, o = {}){
      if (!ligado() || !iniciar()) return false;
      if (G.ac.state === 'suspended') G.ac.resume().catch(() => {});
      if (o.abafar){ MUS.abafadoAte = Math.max(MUS.abafadoAte || 0, performance.now() + o.abafar * 1000); ajustarMusica(); }
      let ok = false;
      try { ramo(o.vol || 1, (t, d, e) => { ok = gravado(t + (o.atraso || 0), o.eco ? e : d, k, 1, {tom:o.tom}); }); } catch (_){}
      if (!ok && o.reserva) SOM.tocar(o.reserva, {intervalo:0});
      return ok;
    },
    /* v0.21.2: efeitos gravados dos ataques (Configurações, testes e conferência) */
    efeitos:{
      chaves:id => chavesDe(id, perfilDe(id)),
      /* decodifica as gravações destes personagens; resolve quando todas chegaram (ou falharam) */
      carregar(ids, ms = 8000){
        if (!iniciar()) return Promise.resolve(false);
        const ks = [...new Set(ids.flatMap(id => chavesDe(id, perfilDe(id))))]; ids.forEach(id => { SG.perfis[id] = 1; }); ks.forEach(carregarSom);
        const t0 = performance.now();
        return new Promise(ok => { const ver = () => { const pend = ks.filter(k => !SG.buf[k] || SG.buf[k] === 'carregando');
          if (!pend.length || SG.falhou || performance.now() - t0 > ms) ok(ks.every(k => Array.isArray(SG.buf[k]))); else setTimeout(ver, 50); }; ver(); });
      },
      /* v0.22: decodifica chaves soltas (sons da invocação) */
      prepararChaves(ks){ if (iniciar() && gravadosLigados()) ks.forEach(carregarSom); },
      get estado(){ const v = Object.values(SG.buf); return {arquivo:typeof SONS_GRAV === 'object', falhou:SG.falhou, prontos:v.filter(Array.isArray).length, carregando:v.filter(x => x === 'carregando').length, falhas:Object.keys(SG.buf).filter(k => SG.buf[k] === 'falhou' || SG.buf[k] === 'sem')}; },
      /* amostra para as Configurações: golpe, acerto forte e especial de um herói */
      async demo(id = 'heroi:hades'){
        await this.carregar([id]);
        [['golpe', 0], ['forte', 380], ['especial', 1100]].forEach(([a, ms]) => setTimeout(() => SOM.ataque(id, a, {intervalo:0}), ms));
      }
    },
    volume(v){ if (G){ G.sfx.gain.value = v; G.voz.gain.value = v; G.eco.gain.value = v * .32 * ambF; } },
    /* v0.23.1: acústica do lugar — 1 = salão de sempre; menos = ar livre (mais seco); mais = templo de pedra (cauda longa).
       Muda só o envio dos efeitos ao eco, com transição suave (seg). */
    ambiente(f = 1, seg = .8){ ambF = Math.max(0, f); if (G){ const g = G.eco.gain, alvo = volume() * .32 * ambF; const t0 = G.ac.currentTime; g.cancelScheduledValues(t0); g.setValueAtTime(g.value, t0); g.setTargetAtTime(alvo, t0, seg / 3); } },
    get fatorAmbiente(){ return ambF; },
    destravar(){ if (iniciar() && G.ac.state === 'suspended') G.ac.resume().catch(() => {}); try { gravDestravar(); } catch (e){} },
    nomes: () => Object.keys(SONS),
    musica: {
      volume(){ ajustarMusica(); },
      ligar(){ if (!G) return; ajustarMusica(); MUS.cena = undefined; if (musicaLigada()) trocarCena(cenaDaTela()); else trocarCena(null); },   /* refaz a escolha (trilha gravada ou sintetizada) */
      get cena(){ return MUS.cena; },
      cenas: () => Object.keys(CENAS).filter(k => k !== 'misterio'),
      cenaDaTela,
      /* v0.64: camada de combate da Ascensão (para os testes) */
      combate:{get arena(){ return a3Arena(); }, get alvo(){ return CAM.alvo; }, get ativa(){ return !!CAM.bus && CAM.i >= 0; }, grade:() => gradeAscensao(), marcha:MARCHA},
      /* v0.21.1: trilhas gravadas (para as Configurações e os testes) */
      gravada:{lista:TRILHAS_GRAV, de:TRILHA_DE, para:trilhaPara, arquivo:arqTrilha, get tocando(){ return GRAV.nome; }, get falhou(){ return {...GRAV.falhou}; },
        pertoDoFim(s){ const A = GRAV.decks[GRAV.ativo]; if (A && A.el.duration) A.el.currentTime = Math.max(0, A.el.duration - s); },   /* conferência do laço */
        get decks(){ return GRAV.decks.map(D => ({nome:D.nome, nivel:+D.nivel.toFixed(2), t:+D.el.currentTime.toFixed(1), dur:+(D.el.duration || 0).toFixed(1), parado:D.el.paused, viaAudio:!!D.g})); }}
    },
    /* renderiza offline (sem tocar) para testes: devolve pico e RMS do trecho */
    async renderizar(tipo, nome, seg = 4){
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return null;
      const salvo = G, salvoMus = {...MUS};
      try {
        G = montarGrafo(new OAC(2, Math.floor(44100 * seg), 44100));
        G.mus.gain.value = .5; G.sfx.gain.value = .7; G.eco.gain.value = .7 * .32;
        if (tipo === 'musica'){ const b = G.ac.createGain(); b.connect(G.mus); const s16 = 60 / CENAS[nome].bpm / 4; for (let p = 0, t = .05; t < seg - .1; p++, t += s16) passoMusica(nome, p, t, b); }
        else if (tipo === 'ataque'){ const [id, acao] = nome.split('|'), P = perfilDe(id), d = G.ac.createGain(), e = G.ac.createGain(); d.connect(G.sfx); e.connect(G.sfx); e.connect(G.eco); somAcao(.02, d, e, P, acao, id.startsWith('monstro:'), id); }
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
/* som da ação de uma unidade (herói pelo cid, inimigo pela chave do monstro) */
const somUnidade = (u, acao, o) => { if (!u) return; const id = u.side === 'enemy' || u.key && !u.cid ? 'monstro:' + (u.key || u.tipo) : 'heroi:' + u.cid; SOM.ataque(id, acao, o); };
/* 1º toque libera o áudio (e a trilha começa); cliques em botões fazem um som curto */
document.addEventListener('pointerdown', () => SOM.destravar(), {passive:true});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.dataset.mudo) som('clique');
  /* toque com peso: 8 ms de vibração só nas ações principais e só em tela de toque (iOS não tem vibrate: nada acontece) */
  if (b && !b.disabled && navigator.vibrate && b.matches('.btn.gold,.btn.big,.navb') && matchMedia('(pointer:coarse)').matches
      && !(typeof S === 'object' && S && S.settings && S.settings.vibrar === false)) { try { navigator.vibrate(8); } catch (_) {} } }, true);
