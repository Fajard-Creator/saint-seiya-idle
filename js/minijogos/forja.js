/* ----- Templos da Forja: BIGORNA RÍTMICA (tempo + calor) ----- */
const FORJA_MJ = {
  tempo:45,
  /* pontuação de uma martelada: posição da agulha x zona, calor do metal */
  golpe(x, z, pw, gw, calor, combo){
    const d = Math.abs(x - z), q = d <= pw ? 'perfeito' : d <= gw ? 'bom' : 'erro';
    const fc = calor >= .55 ? 1 : calor >= .3 ? .65 : .35;
    let ganho = q === 'perfeito' ? 1 + Math.min(1, combo * .25) : q === 'bom' ? .6 : 0;
    const trinca = q === 'erro' || (calor < .3 && q !== 'perfeito');
    return {q, ganho:ganho * fc, trinca};
  },
};
MINIJOGOS.forja = {
  n:'Bigorna rítmica', musica:'misterio',
  como:`<p>Forje a peça antes que o metal esfrie ou trinque.</p><ul>
    <li><b>Martelar</b> (Espaço ou toque na bigorna) quando a agulha passar pela <b>zona dourada</b> = golpe perfeito (sequências rendem mais). Zona laranja = golpe bom. Fora = <b>trinca</b>.</li>
    <li>O metal esfria: <b>segure o Fole</b> (F ou o botão) para reaquecer. Metal frio rende pouco e trinca fácil.</li>
    <li>3 trincas ou o tempo acabar = a peça se perde (nada é consumido). Nas fases ☠ a zona se move.</li>
    <li>Personagens de nível mais alto alargam as zonas.</li></ul>`,
  iniciar(J){
    const F = ATIV.forja, f = Number(J.p.fase) || 1, eq = mjEquipe(J.cfg), L = (J.cfg.inimigos[0] || {nivel:f}).nivel, nv = mjNivelEquipe(eq);
    const bonus = Math.max(.55, Math.min(1.45, 1 + (nv - L) * .03)), chefe = f % F.chefeACada === 0;
    J.s = {f, chefe, N:8 + Math.floor(f / 6) + (chefe ? 3 : 0), v:Math.min(2.2, .75 + f * .03), x:0, dir:1, z:.5, zv:chefe ? .18 : 0,
      pw:.05 * bonus, gw:.13 * bonus, calor:1, fole:false, integ:3, prog:0, combo:0, cd:0, golpes:0, perfeitos:0};
    $('mjPalco').innerHTML = `<div class="fj">
      <div class="fj-medidor" id="fjMed"><div class="fj-zona bom" id="fjBom"></div><div class="fj-zona perf" id="fjPerf"></div><div class="fj-agulha" id="fjAg"></div></div>
      <div class="fj-cena" onpointerdown="MINIJOGOS.forja.martelar(MJ)">
        <svg class="fj-martelo" id="fjMart" viewBox="0 0 120 120"><rect x="54" y="38" width="10" height="78" rx="4" fill="#5a3b22" stroke="#2a1a0c" stroke-width="2"/><rect x="22" y="16" width="76" height="30" rx="5" fill="#5b5f68" stroke="#1e2026" stroke-width="3"/><rect x="22" y="16" width="76" height="9" fill="#8d929c"/></svg>
        <div class="fj-lingote" id="fjLing"></div>
        <svg class="fj-bigorna" viewBox="0 0 300 140"><path d="M20 22 H230 Q290 24 296 6 Q292 52 236 58 L214 60 Q200 64 196 82 L196 104 H232 L240 132 H70 L78 104 H114 L114 82 Q110 64 96 60 L40 58 Q20 56 20 22Z" fill="#2c2f36" stroke="#0e0f12" stroke-width="4"/><path d="M24 24 H228 Q262 25 284 16" stroke="#6b707b" stroke-width="5" fill="none"/></svg>
        <div class="fj-fx" id="fjFx"></div></div>
      <div class="fj-calor"><small>Calor do metal</small>${mjBarra(1, 'calor')}</div></div>`;
    $('mjBase').innerHTML = `<button class="btn mj-bt fole" id="fjFole" onpointerdown="MJ&&(MJ.s.fole=true)" onpointerup="MJ&&(MJ.s.fole=false)" onpointerleave="MJ&&(MJ.s.fole=false)">♨ Fole <small>(segure F)</small></button>
      <button class="btn gold mj-bt grande" onpointerdown="MINIJOGOS.forja.martelar(MJ)">⚒ Martelar <small>(Espaço)</small></button>`;
    this.desenhar(J);
  },
  martelar(J){
    if (!J || J.pausado || J.fim || !J.comecou) return;
    const s = J.s; if (s.cd > 0) return; s.cd = .22; s.golpes++;
    const r = FORJA_MJ.golpe(s.x, s.z, s.pw, s.gw, s.calor, s.combo);
    s.prog += r.ganho; s.calor = Math.max(0, s.calor - .08);
    if (r.q === 'perfeito'){ s.combo++; s.perfeitos++; som('metal'); } else { s.combo = 0; som(r.q === 'bom' ? 'impacto' : 'dano'); }
    if (r.trinca){ s.integ--; mjFlut(50, 52, 'TRINCA!', 'mal'); }
    else mjFlut(50, 50, r.q === 'perfeito' ? (s.combo > 1 ? `PERFEITO ×${s.combo}` : 'PERFEITO') : 'BOM', r.q);
    const m = $('fjMart'); if (m){ m.classList.remove('bate'); void m.offsetWidth; m.classList.add('bate'); }
    const fx = $('fjFx'); if (fx && r.q !== 'erro'){ for (let i = 0; i < (r.q === 'perfeito' ? 14 : 6); i++){ const c = document.createElement('i'); c.style.setProperty('--a', mjRnd(-160, -20) + 'deg'); c.style.setProperty('--d', mjRnd(40, 120) + 'px'); fx.appendChild(c); setTimeout(() => c.remove(), 600); } }
    if (!s.zv) s.z = mjRnd(.18, .82);
    J.stats.dealt += Math.round(r.ganho * 1000);
    if (s.prog >= s.N) terminarMinijogo(this.resultado(J, 'vitoria'));
    else if (s.integ <= 0) terminarMinijogo(this.resultado(J, 'trincou'));
  },
  passo(J, dt){
    const s = J.s;
    s.x += s.dir * s.v * dt; if (s.x > 1){ s.x = 2 - s.x; s.dir = -1; } if (s.x < 0){ s.x = -s.x; s.dir = 1; }
    if (s.zv){ s.z += s.zv * dt; if (s.z > .85 || s.z < .15){ s.zv = -s.zv; s.z = Math.max(.15, Math.min(.85, s.z)); } }
    s.calor = Math.max(0, Math.min(1.15, s.calor + (s.fole ? .55 : -.11) * dt));
    s.cd = Math.max(0, s.cd - dt);
    if (J.t >= FORJA_MJ.tempo){ terminarMinijogo(this.resultado(J, 'tempo')); return; }
    this.desenhar(J);
  },
  desenhar(J){
    const s = J.s;
    $('fjAg').style.left = s.x * 100 + '%';
    const z = (id, w) => { const e = $(id); e.style.left = (s.z - w) * 100 + '%'; e.style.width = w * 200 + '%'; };
    z('fjBom', s.gw); z('fjPerf', s.pw);
    const ling = $('fjLing'), c = Math.min(1, s.calor);
    ling.style.setProperty('--calor', c.toFixed(3)); ling.style.setProperty('--forma', Math.min(1, s.prog / s.N).toFixed(3));
    const cb = document.querySelector('.fj-calor .mj-barra i'); if (cb) cb.style.width = Math.min(100, s.calor / 1.15 * 100) + '%';
    $('fjFole').classList.toggle('on', s.fole);
    mjHud(`<span title="Forma da peça">⚒ ${mjBarra(s.prog / s.N, 'ouro')} ${Math.floor(Math.min(s.prog, s.N))}/${s.N}</span>
      <span title="Integridade">${'◆'.repeat(Math.max(0, s.integ))}<i class="mj-apagado">${'◆'.repeat(3 - Math.max(0, s.integ))}</i></span>
      <span>⏱ ${Math.max(0, Math.ceil(FORJA_MJ.tempo - J.t))}s</span>${s.combo > 1 ? `<span class="mj-combo">×${s.combo}</span>` : ''}`);
  },
  tecla(J, e, desce){
    if (e.code === 'KeyF'){ J.s.fole = desce; return; }
    if (desce && !e.repeat && (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'Enter')){ this.martelar(J); return; }
    return false;
  },
  resultado(J, motivo){
    const s = J.s;
    return {win:motivo === 'vitoria', hp:Math.max(0, s.integ) / 3, stats:{dealt:J.stats.dealt, taken:(3 - Math.max(0, s.integ)) * 1000}, derrotados:0,
      forja:{golpes:s.golpes, perfeitos:s.perfeitos, motivo}};
  },
};
