/* KLEOS — Ascensão 3D, v0.21: subir EM GRUPO (até 6 heróis).
   - O 1º do grupo é o LÍDER (você controla); os outros lutam sozinhos, cada um do jeito da sua classe.
   - Kits por classe: tempos dos golpes casados com as poses de cada arma (js/personagens/herois3d.js, POSE_ARMA),
     habilidade e especial próprios. O kit do Hades continua em modo3d.js (A3D_KIT_HADES).
   - Arqueira, mago e curandeira atiram (flecha, raio, orbe de luz); tanque provoca e protege; a curandeira cura.
   - Quem cai fica no chão até a arena acabar (levanta com 35%) ou até o especial da curandeira. Se o líder cair,
     o próximo de pé assume. Tocar no retrato de um aliado (ou Q) troca o líder.
   Todos os números são PROVISÓRIOS (servem para sentir o combate, não são o balanceamento final). */

/* aliados um pouco mais fracos que o líder; inimigos ganham vida por aliado (provisório) */
const A3D_GRUPO = {limite:6, vida:.85, dano:.75, hpPorAliado:.35, levanta:.35};

/* efeitos tingidos novos entram no aquecimento (sem travar o 1º uso) */
if (typeof A3D_VFX === 'object') A3D_VFX.push(['vfx/hades-corte', '#ffb04a'], ['vfx/hades-corte', '#b48cff'], ['vfx/hades-impacto', '#ffb04a'], ['vfx/hades-impacto', '#b48cff'],
  ['vfx/hades-impacto', '#7fd6ee'], ['vfx/hades-impacto', '#f2d46a'], ['vfx/neutro-explosao', '#7fd6ee'], ['vfx/neutro-explosao', '#f2d46a']);

/* ---------- kits por classe ----------
   golpes: dur = duração, imp = instante do acerto (s), alc/ang = alcance e abertura do corte, avanco = passo dado no golpe.
   hab/esp: imp = instante do efeito, fim = volta a andar, cd = recarga, pulo = onde começa sem animação (aliados). */
const A3D_KITS = {
  /* espada (heróis guerreiros além do Hades): os tempos do Hades, giro e salto genéricos */
  guerreiro:{vel:5.2, alc:2.1,
    golpes:[{dur:.36, imp:.14, mult:1, alc:2.6, ang:1.25, rastro:[.22, .62], zune:.22}, {dur:.36, imp:.14, mult:1.15, alc:2.6, ang:1.25, rastro:[.22, .62], zune:.22},
            {dur:.55, imp:.26, mult:2.1, alc:3.4, ang:2.4, forte:true, salto:.9, rastro:[.3, .64], zune:.34}],
    hab:{nome:'Corte Giratório', curto:'Giro', cd:6, imp:.16, fim:.55, gira:.4, rastro:[.06, .46], iniciar:(J, H) => a3dGHab(J, H), fazer:(J, H) => a3dGiro(J, H)},
    esp:{imp:1.02, fim:1.3, salto:1.4, rastro:[.94, 1.14], pulo:.78, cine:1.1, iniciar:(J, H) => a3dGEsp(J, H), fazer:(J, H) => a3dEspArea(J, H, 8, 5.5, 0xffd27a)}},
  /* clava (Hércules): lento e pesado; o Tremor provoca os inimigos e reduz o dano que ele leva */
  tanque:{vel:4.6, alc:2.4, corCorte:'#ffb04a', corImpacto:'#ffb04a', tremeForte:true, rastroCor:{cor:[.5, .2, .02], fio:[1, .78, .4]},
    golpes:[{dur:.62, imp:.31, mult:1.15, alc:2.9, ang:1.4, rastro:[.36, .6], zune:.3, avanco:2}, {dur:.56, imp:.28, mult:1.2, alc:3.1, ang:2.2, rastro:[.36, .6], zune:.3, avanco:2},
            {dur:.8, imp:.42, mult:2.4, alc:3.6, ang:2.6, forte:true, salto:.6, rastro:[.4, .6], zune:.42, avanco:3}],
    hab:{nome:'Tremor de Héracles', curto:'Tremor', cd:9, imp:.4, fim:.95, rastro:[.34, .48], iniciar:(J, H) => a3dGHab(J, H), fazer:(J, H) => a3dTremorHeracles(J, H)},
    esp:{imp:1.02, fim:1.3, salto:.85, rastro:[.9, 1.18], pulo:.78, cine:1.25, curto:'Trabalhos', iniciar:(J, H) => a3dGEsp(J, H), fazer:(J, H) => a3dFuriaHeracles(J, H)}},   /* C3PO: tanque salta baixo e cai pesado */
  /* adagas (Phaedra): rápida, crítica; o Passo do Crepúsculo atravessa a linha de inimigos */
  assassino:{vel:6, alc:1.9, corCorte:'#b48cff', corImpacto:'#b48cff', rastroCor:{cor:[.24, .04, .42], fio:[.86, .72, 1]},
    golpes:[{dur:.3, imp:.12, mult:.8, alc:2.3, ang:1.3, rastro:[.25, .55], zune:.2, avanco:3.2, crit:.12}, {dur:.3, imp:.12, mult:.85, alc:2.3, ang:1.3, rastro:[.25, .55], zune:.2, avanco:3.2, crit:.12},
            {dur:.44, imp:.2, mult:1.7, alc:2.6, ang:1.8, forte:true, salto:.35, rastro:[.3, .55], zune:.26, avanco:4}],
    hab:{nome:'Passo do Crepúsculo', curto:'Passo', cd:6, imp:.2, fim:.5, gira:.4, rastro:[.05, .4], iniciar:(J, H) => a3dGHab(J, H, a3dPassoInicio), fazer:(J, H) => a3dPassoCrepusculo(J, H)},
    esp:{imp:1.02, fim:1.3, salto:.65, rastro:[.86, 1.22], pulo:.78, cine:.95, curto:'Crepúsculo', iniciar:(J, H) => a3dGEsp(J, H), fazer:(J, H) => a3dLaminaCrepusculo(J, H)}},   /* C3PO: assassino quase sem salto, rastro longo */
  /* arco (Thalassa): flechas de longe; o 3º golpe solta três em leque */
  arqueiro:{vel:5, alc:9, alcance:11, tiro:'flecha',
    golpes:[{dur:.5, imp:.29, mult:1.05, avanco:-.6}, {dur:.5, imp:.29, mult:1.1, avanco:-.6}, {dur:.62, imp:.36, mult:1.5, forte:true, leque:3, avanco:-1.2}],
    hab:{nome:'Chuva da Maré', curto:'Chuva', cd:8, imp:.52, fim:1, iniciar:(J, H) => a3dGHab(J, H), fazer:(J, H) => a3dChuvaMare(J, H)},
    esp:{imp:.74, fim:1.25, pulo:.45, cine:.85, curto:'Maré Alta', iniciar:(J, H) => a3dGEsp(J, H), fazer:(J, H) => a3dFlechaMare(J, H)}},
  /* cetro (Zeus): raios; o 3º explode em área */
  mago:{vel:4.9, alc:8, alcance:10, tiro:'raio',
    golpes:[{dur:.5, imp:.18, mult:1.1, avanco:0}, {dur:.5, imp:.18, mult:1.15, avanco:0}, {dur:.6, imp:.22, mult:1.9, forte:true, area:2.4, avanco:-.6}],
    hab:{nome:'Raio Encadeado', curto:'Raios', cd:7, imp:.32, fim:.9, iniciar:(J, H) => a3dGHab(J, H), fazer:(J, H) => a3dRaioEncadeado(J, H)},
    esp:{imp:.6, fim:1.3, pulo:.3, cine:.75, curto:'Trovão', iniciar:(J, H) => a3dGEsp(J, H), fazer:(J, H) => a3dIraTrovao(J, H)}},
  /* cajado (Panaceia): orbe de luz que persegue; cura o grupo; o especial levanta quem caiu */
  curandeiro:{vel:4.9, alc:8, alcance:10, tiro:'luz',
    golpes:[{dur:.5, imp:.2, mult:.9, avanco:0}, {dur:.5, imp:.2, mult:.9, avanco:0}, {dur:.6, imp:.24, mult:1.5, forte:true, area:2.2, cura:.04, avanco:0}],
    hab:{nome:'Bênção da Serpente', curto:'Bênção', cd:10, imp:.4, fim:1, iniciar:(J, H) => a3dGHab(J, H), fazer:(J, H) => a3dBencao(J, H)},
    esp:{imp:.62, fim:1.3, pulo:.3, cine:.75, curto:'Elixir', iniciar:(J, H) => a3dGEsp(J, H), fazer:(J, H) => a3dElixir(J, H)}},
};

/* ---------- início genérico da habilidade e do especial ---------- */
function a3dGHab(J, H, antes){
  const A = H.kit.hab, lider = H === J.h;
  const prot = H.k === 'protagonista' && typeof protGrau === 'function', grau = prot ? protGrau() : 0;
  H.cdHab = H.cdHabMax = (A.cd || 7) * (prot ? PROT_GRAU_CD[grau] : 1); H.estado = 'hab'; H.t = 0; H.habFeito = false;
  if (antes) antes(J, H);
  const nomeH = prot ? protTecnica('hab').n : A.nome;   /* v0.75: o protagonista usa a técnica do grau atual */
  if (prot && grau) a3dOnda(J, H.x, H.z, grau === 2 ? 0xffd27a : 0xd8b07a, 2.4 + grau * .8, .45);   /* graus 2 e 3: a técnica abre com uma onda */
  if (lider) a3dAviso(`<small>${a3dNome(H)}</small>${nomeH}`, 900, 'hab');
  else if (!J.sutil && typeof a3dOnda === 'function') a3dOnda(J, H.x, H.z, ({tanque:0xffb04a,assassino:0xb48cff,arqueiro:0x7fd6ee,mago:0x9cc4ff,curandeiro:0xf2d46a}[H.cls] || 0xffd27a), 1.7, .35);   /* C3PO frente C: aliado assina a habilidade, sem cine */
  if (typeof SOM === 'object') SOM.ataque('heroi:' + H.k, 'ativa', {vol:lider ? 1 : .6});
  if (typeof a3dVoz === 'function') a3dVoz(J, H, 'hab');   /* v1.50 */
}
function a3dGEsp(J, H){
  const A = H.kit.esp, lider = H === J.h, pula = (typeof especialSemAnimacao === 'function' && especialSemAnimacao()) || !lider;
  H.energia = 0; H.estado = 'esp'; H.t = pula ? A.pulo || 0 : 0; H.inv = A.fim + .4; H.espFeito = false; H.espCheia = !pula; H.espC = null;
  if (!pula && typeof G3_INVOCA === 'object' && G3_INVOCA[H.k] && typeof g3 === 'function' && g3(J)) G3_INVOCA[H.k](J, H, A.imp);   /* v1.50: a invocação do líder */
  if (lider){ J.cine = pula ? .28 : A.cine || A.imp + .1; J.camZoom = pula ? 0 : 1.2; }   /* o especial de um aliado não para a luta */
  if (typeof som === 'function') som('especial', {vol:lider ? 1 : .6});
  const nome = A.nome || (typeof C === 'function' && C(H.k) || {}).skill || 'Especial';
  if (typeof SOM === 'object'){ SOM.ataque('heroi:' + H.k, 'especial');
    /* C3PO C5: líder tem prioridade; aliado fala mais baixo só quando a trava deixa, com legenda curta */
    if (lider){ if (typeof a3dVoz === 'function') a3dVoz(J, H, 'esp', () => SOM.falar(H.k, {atraso:.1, prioridade:true})); else SOM.falar(H.k, {atraso:.1, prioridade:true}); }   /* sem golpes3d.js, a fala antiga continua */
    else if ((typeof a3dVoz === 'function' ? a3dVoz(J, H, 'esp', () => SOM.falar(H.k, {vol:.55})) : SOM.falar(H.k, {vol:.55}))) a3dAviso(`<small>${a3dNome(H)}</small>${nome}`, 900, 'hab'); }
  if (lider) a3dAviso(`<small>${a3dNome(H)}</small>${nome}`, lider && !pula ? 1600 : 900, lider && !pula ? 'esp' : 'hab');
  else if (!J.sutil && typeof a3dOnda === 'function' && !(typeof g3 === 'function' && g3(J))) a3dOnda(J, H.x, H.z, ({tanque:0xffb04a,assassino:0xb48cff,arqueiro:0x7fd6ee,mago:0x9cc4ff,curandeiro:0xf2d46a}[H.cls] || 0xffd27a), 2.2, .45);   /* C3PO: aliado assina o especial com onda na cor da classe, sem cine */
}

/* ---------- ajudantes ---------- */
const a3dV = (x, y, z) => new THREE.Vector3(x, y, z);
function a3dEmVolta(J, x, z, r){ return J.inimigos.filter(e => e.vivo && e.entra <= 0 && Math.hypot(e.x - x, e.z - z) < r + a3dRaioCorpo(e, 0)); }
function a3dDepois(J, t, f){ (J.agenda = J.agenda || []).push({t, f}); }
function a3dAgenda(J, dt){
  const A = J.agenda; if (!A || !A.length) return;
  for (let i = A.length - 1; i >= 0; i--){ A[i].t -= dt; if (A[i].t <= 0){ const f = A[i].f; A.splice(i, 1); if (!J.acabou) f(J); } }
}
/* cura (fração da vida máxima); devolve quanto curou */
function a3dCurar(J, A, frac){
  if (!A || A.caido) return 0;
  const antes = A.hp; A.hp = Math.min(A.max, A.hp + Math.round(A.max * frac)); const g = A.hp - antes;
  A.curaFx = Math.max(A.curaFx || 0, Math.min(1, .25 + frac * 5)); if (g > 0) a3dNum(J, a3dV(A.x, A.y + 2.1, A.z), '+' + fmt(g), 'cura');
  return g;
}
function a3dLevantar(J, A, frac){
  if (!A || !A.caido) return false;
  A.caido = false; A.hp = Math.max(1, Math.round(A.max * frac)); A.estado = 'livre'; A.t = 0; A.inv = 1.5; A.curaFx = 1; A.vx = A.vz = 0;
  a3dOnda(J, A.x, A.z, 0xf2d46a, 2.6, .5); a3dNum(J, a3dV(A.x, A.y + 2.3, A.z), 'De pé', 'cura');
  return true;
}
/* raio desenhado: linhas quebradas que piscam e somem (o brilho vem dos sprites nas pontas) */
function a3dRaioLinha(J, pts, cor = 0xcfe4ff, dur = .28){
  const T = THREE;
  if (!J.sutil) a3Relampago(J,pts,dur);
  else {
    const o=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:cor,transparent:true,depthWrite:false}));
    J.cena.add(o);(J.gfx=J.gfx||[]).push({o,dur,t:0});
  }
  if (typeof g3 === 'function' && g3(J)) return;
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);
  for (const p of pts){ const sp = new T.Sprite(new T.SpriteMaterial({map:J.texPoeira, color:cor, transparent:true, opacity:.9, depthWrite:false, blending:T.AdditiveBlending}));
    sp.position.copy(p); sp.scale.set(1.3, 1.3, 1); J.cena.add(sp); J.efeitos.push({o:sp, t:0, dur:dur + .1, cresce:1.6, base:1.3, prop:1, gira:0}); }
}
function a3dGrupoFx(J, dt){
  const L = J.gfx; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--){ const f = L[i]; f.t += dt; const k = f.t / f.dur;
    f.o.material.opacity = k < .45 ? (J.sutil ? .75 : .83+.17*Math.sin(36*k)) : Math.max(0, 1 - (k - .45) / .55);
    if (k >= 1){ J.cena.remove(f.o); f.o.geometry.dispose(); f.o.material.dispose(); L.splice(i, 1); } }
}

/* ---------- projéteis dos heróis ---------- */
const A3D_TIROS = {
  flecha:{flecha:true, nucleo:0xe8fbff, brilho:0x3fa8ff, tam:.75, vel:24, alc:14, raio:.35, rastroCor:0x2f8fd8, corImpacto:'#7fd6ee', corExp:'#7fd6ee', som:'disparo'},
  raio:{nucleo:0xffffff, brilho:0x9cc4ff, tam:1.05, vel:20, alc:12, raio:.4, rastroCor:0x7fa8ff, corImpacto:null, corExp:'#c8f0ff', som:'disparo'},
  luz:{nucleo:0xfff6c8, brilho:0xf2c84a, tam:1, vel:13, alc:12, raio:.45, giro:5, rastroCor:0xc8a040, corImpacto:'#f2d46a', corExp:'#f2d46a', som:'disparo'},
};
function a3dTiro(J, H, G){
  if (typeof g3Disparo === 'function') g3Disparo(J, H, H.combo);
  const K = H.kit, lider = H === J.h, n = G.leque || 1, alvo = a3dMaisPerto(J, (K.alcance || 10) + 2, H);
  for (let i = 0; i < n; i++) a3dNovoTiro(J, H, {etapa:H.combo, tipo:K.tiro, ang:H.rot + (i - (n - 1) / 2) * .17, mult:G.mult, forte:!!G.forte, area:G.area, cura:G.cura, alvo, crit:G.crit && Math.random() < G.crit});
  if (typeof SOM === 'object') SOM.ataque('heroi:' + H.k, 'disparo', {intervalo:50, vol:lider ? 1 : .55});
}
function a3dNovoTiro(J, H, o){
  if (typeof g3 === 'function' && g3(J)){   /* v1.50: no lote dos golpes, sem sprite nem material por tiro */
    const P = A3D_TIROS[o.tipo] || A3D_TIROS.flecha, fx = Math.sin(o.ang), fz = Math.cos(o.ang), t = {P, etapa:o.etapa, de:H, x:H.x + fx * .6, z:H.z + fz * .6, fx, fz, vel:o.vel || P.vel, alc:o.alc || P.alc, dist:0, t:0, rastro:0, mult:o.mult, forte:!!o.forte,
      area:o.area || 0, perfura:!!o.perfura, raio:o.raio || P.raio, alvo:o.alvo || null, giro:P.giro || 0, acertados:new Set(), escala:o.escala || 1, cura:o.cura || 0, crit:!!o.crit};
    g3TiroNasce(J, t); (J.tiros = J.tiros || []).push(t); return t; }
  if (!J.texPoeira) a3dPoeira(J, 0, 0, 0, 0);
  const T = THREE, P = A3D_TIROS[o.tipo] || A3D_TIROS.flecha, esc = o.escala || 1;
  const mat = (cor, op) => new T.SpriteMaterial({map:J.texPoeira, color:cor, transparent:true, opacity:op, depthWrite:false, blending:T.AdditiveBlending});
  const corEl = typeof a3dCorElemento === 'function' ? a3dCorElemento(H) : null;   /* C3PO frente C: o tiro carrega o elemento de quem atira */
  const b = new T.Sprite(mat(corEl ? new T.Color(corEl).getHex() : P.brilho, .9)); b.scale.set(P.tam * esc, P.tam * esc, 1); J.cena.add(b);
  let nu;
  if (P.flecha){ J.geoFlecha = J.geoFlecha || new T.BoxGeometry(.05, .05, 1);
    nu = new T.Mesh(J.geoFlecha, new T.MeshBasicMaterial({color:P.nucleo, transparent:true, opacity:.95, depthWrite:false, blending:T.AdditiveBlending})); nu.scale.setScalar(esc); }
  else { nu = new T.Sprite(mat(P.nucleo, 1)); nu.scale.set(P.tam * .42 * esc, P.tam * .42 * esc, 1); }
  J.cena.add(nu);
  const fx = Math.sin(o.ang), fz = Math.cos(o.ang);
  const t = {o:nu, b, P, etapa:o.etapa, de:H, x:H.x + fx * .6, z:H.z + fz * .6, fx, fz, vel:o.vel || P.vel, alc:o.alc || P.alc, dist:0, t:0, rastro:0, mult:o.mult, forte:!!o.forte,
    area:o.area || 0, perfura:!!o.perfura, raio:o.raio || P.raio, alvo:o.alvo || null, giro:P.giro || 0, acertados:new Set(), escala:esc, cura:o.cura || 0, crit:!!o.crit, corEl};
  (J.tiros = J.tiros || []).push(t); return t;
}
function a3dTiros(J, dt){
  const L = J.tiros; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--){
    const p = L[i]; p.t += dt;
    if (p.giro && p.alvo && p.alvo.vivo){   /* o orbe de luz persegue de leve */
      const a0 = Math.atan2(p.fx, p.fz); let da = Math.atan2(p.alvo.x - p.x, p.alvo.z - p.z) - a0;
      while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      const a = a0 + Math.max(-p.giro * dt, Math.min(p.giro * dt, da)); p.fx = Math.sin(a); p.fz = Math.cos(a); }
    const passo = p.vel * dt; p.x += p.fx * passo; p.z += p.fz * passo; p.dist += passo;
    let y = a3dChao(J, Math.max(0, Math.min(J.fimZ, p.z))) + 1.25;
    if (!p.o) y = g3TiroPasso(J, p, y, dt); else { p.o.position.set(p.x, y, p.z); p.b.position.set(p.x, y, p.z); }
    if (p.o && p.P.flecha) p.o.rotation.set(0, Math.atan2(p.fx, p.fz), 0);
    p.rastro -= dt;
    if (p.o && p.rastro <= 0 && dt > 0){ p.rastro = .035;
      /* C3PO A10: rastro reusando pool de sprites (material próprio de cada um, cor trocada no reuso) */
      const pool = J.poolRastroTiro || (J.poolRastroTiro = []);
      const r = pool.pop() || new THREE.Sprite(new THREE.SpriteMaterial({map:J.texPoeira, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}));
      r.material.color.set(p.corEl || p.P.rastroCor); r.material.opacity = .6;
      const s = .55 * p.escala; r.position.set(p.x, y, p.z); r.scale.set(s, s, 1); J.cena.add(r);
      J.efeitos.push({o:r, t:0, dur:.28, cresce:.3, base:s, prop:1, gira:0, poolTiro:true}); }
    let fim = p.dist >= p.alc;
    for (const e of J.inimigos){
      if (fim) break;
      if (!e.vivo || e.entra > 0 || p.acertados.has(e)) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) > p.raio + a3dRaioCorpo(e, .45)) continue;
      if (p.area){ fim = true; break; }
      p.acertados.add(e);
      a3dFerir(J, e, p.mult, {de:p.de, etapa:p.etapa, forte:p.forte, empurra:p.forte ? 2 : .7, stun:p.forte ? .45 : .16, crit:p.crit, dir:[p.fx, 0, p.fz]});
      if (!(typeof g3Acerta === 'function' && g3Acerta(J, p.de, e, [p.fx * .97, .2, p.fz * .97], p.forte))) a3dFx(J, 'vfx/hades-impacto', p.corEl || p.P.corImpacto, a3dV(e.x, e.y + e.b.alt * .55, e.z), p.forte ? 1.8 : 1.2, .22);
      a3dTiroAcerto(J, p);
      if (!p.perfura) fim = true;
    }
    if (fim){ if (p.area) a3dExplodirTiro(J, p, y); a3dTiroSome(J, p); L.splice(i, 1); }
  }
}
/* v0.83 (req. 13, sincronia): o acerto à distância tem som de impacto e, para o líder, um hit-stop curto, no mesmo
   quadro do efeito — antes só o corpo a corpo tinha (a flecha acertava em silêncio) */
function a3dTiroAcerto(J, p){
  const H = p.de, lider = H === J.h;
  if (typeof SOM === 'object' && H && H.k) SOM.ataque('heroi:' + H.k, p.forte ? 'forte' : 'acerto', {intervalo:60, vol:lider ? .85 : .45});
  if (lider){ const pc = typeof a3dPesoClasse === 'function' ? a3dPesoClasse(H) : null;
    let parado = pc ? pc.parado[p.forte ? 1 : 0] : (p.forte ? .07 : .035);
    if (J.sutil) parado = Math.min(.045, parado * .4);
    J.parado = Math.max(J.parado || 0, parado); }   /* C3PO: peso do tiro por classe */
}
function a3dExplodirTiro(J, p, y){
  if (p.de === J.h) a3dTremor(J, .25);
  if (!(typeof g3Explode === 'function' && g3Explode(J, p, y, p.area))){ a3dFx(J, 'vfx/neutro-explosao', p.corEl || p.P.corExp, a3dV(p.x, y, p.z), p.area * 1.6, .35); a3dOnda(J, p.x, p.z, p.corEl ? new THREE.Color(p.corEl).getHex() : p.P.brilho, p.area * 1.2, .35); }
  for (const e of a3dEmVolta(J, p.x, p.z, p.area)) a3dFerir(J, e, p.mult, {de:p.de, etapa:p.etapa, forte:true, empurra:1.6, stun:.4, crit:p.crit});
  if (p.cura) for (const A of a3dHerois(J)) if (Math.hypot(A.x - p.x, A.z - p.z) < p.area + 1.5) a3dCurar(J, A, p.cura);
  if (typeof som === 'function') som('explosao', {intervalo:110, vol:.6});
}
function a3dTiroSome(J, p){ if (!p.o){ g3TiroSome(J, p); return; } J.cena.remove(p.o); J.cena.remove(p.b); p.o.material.dispose(); p.b.material.dispose(); }
function a3dGrupoLimpar(J){ (J.tiros || []).forEach(p => a3dTiroSome(J, p)); J.tiros = []; J.agenda = []; }

/* ---------- habilidades e especiais ---------- */
/* guerreiro genérico: giro em volta */
function a3dGiro(J, H){
  const G3 = typeof g3Habilidade === 'function' && g3Habilidade(J, H);   /* v1.50 */
  for (const e of a3dEmVolta(J, H.x, H.z, 3.6)){ a3dFerir(J, e, 2, {de:H, stun:.6, forte:true, empurra:2.4}); if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, e))) a3dFx(J, 'vfx/hades-impacto', null, a3dV(e.x, e.y + e.b.alt * .5, e.z), 1.6, .3); }
  if (!G3) a3dOnda(J, H.x, H.z, 0xffd27a, 3.6, .35); a3dTremor(J, H === J.h ? .3 : .12);
}
/* especial em área genérico (salto e golpe no chão) */
function a3dEspArea(J, H, r, mult, cor){
  const G3 = typeof g3 === 'function' && g3(J); if (G3 && typeof G3_CLIMAX === 'object') (G3_CLIMAX[H.k] || G3_CLIMAX.comum)(J, H, !!H.espCheia);
  for (const e of a3dEmVolta(J, H.x, H.z, r)){ a3dFerir(J, e, mult, {de:H, stun:1, forte:true, empurra:3, energia:0, postura:30}); if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, e))) a3dFx(J, 'vfx/hades-corte', null, a3dV(e.x, e.y + e.b.alt * .5, e.z), 3.2, .35, {prop:.32, rot:Math.random() * 3}); }
  if (!G3){ a3dOnda(J, H.x, H.z, cor, r, .6); a3dPoeira(J, H.x, H.z, 14, 1.4); } a3dTremor(J, H === J.h ? .7 : .3);
  if (H === J.h){ J.parado = Math.max(J.parado, .12); if (J.chute) J.chute.set(0, -.3, 0); }
  if (typeof som === 'function') som('pesado');
}
/* Hércules — Tremor: bate a clava no chão, atordoa em volta, provoca (os inimigos perto passam a mirar nele) e reduz o dano que leva */
function a3dTremorHeracles(J, H){
  const R = 4.6, G3 = typeof g3Habilidade === 'function' && g3Habilidade(J, H);
  for (const e of a3dEmVolta(J, H.x, H.z, R)){ a3dFerir(J, e, 1.6, {de:H, stun:.9, forte:true, empurra:2.4}); if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, e))) a3dFx(J, 'vfx/hades-impacto', '#ffb04a', a3dV(e.x, e.y + e.b.alt * .5, e.z), 1.7, .3); }
  if (!G3){ a3dOnda(J, H.x, H.z, 0xffb04a, R, .5); a3dOnda(J, H.x, H.z, 0xe2531d, R * 2.4, .8); } a3dPoeira(J, H.x + Math.sin(H.rot) * 1.2, H.z + Math.cos(H.rot) * 1.2, 12, 1.2);
  a3dTremor(J, H === J.h ? .5 : .25); H.escudoT = 5; J.provoca = {H, t:5, r:12};
  a3dNum(J, a3dV(H.x, H.y + 2.5, H.z), 'Provocação', 'buff');
  if (typeof som === 'function') som('pesado');
}
/* Hércules — especial: salto e golpe que abre o chão; o grupo inteiro fica protegido por instantes */
function a3dFuriaHeracles(J, H){
  a3dEspArea(J, H, 7.5, 5, 0xffb04a);
  if (!(typeof g3 === 'function' && g3(J))) a3dOnda(J, H.x, H.z, 0xe2531d, 11, .9);
  for (const A of a3dHerois(J)){ A.escudoT = Math.max(A.escudoT || 0, 4); a3dNum(J, a3dV(A.x, A.y + 2.4, A.z), 'Protegido', 'buff'); }
  J.provoca = {H, t:6, r:14};
}
/* Phaedra — Passo do Crepúsculo: dispara para a frente (rumo ao inimigo mais perto) e corta quem estiver na linha */
function a3dPassoInicio(J, H){
  const a = a3dMaisPerto(J, 9, H); if (a) H.rot = Math.atan2(a.x - H.x, a.z - H.z);
  H.dashDe = {x:H.x, z:H.z}; H.vx = Math.sin(H.rot) * 26; H.vz = Math.cos(H.rot) * 26; H.inv = Math.max(H.inv, .5); a3dFantasma(J, H);
}
function a3dPassoCrepusculo(J, H){
  const A = H.dashDe || {x:H.x, z:H.z}, fx = Math.sin(H.rot), fz = Math.cos(H.rot), Bx = H.x + fx * 1.2, Bz = H.z + fz * 1.2;
  const L = Math.hypot(Bx - A.x, Bz - A.z) || 1, ux = (Bx - A.x) / L, uz = (Bz - A.z) / L;
  for (const e of J.inimigos){ if (!e.vivo || e.entra > 0) continue;
    const dx = e.x - A.x, dz = e.z - A.z, f = Math.max(0, Math.min(L, dx * ux + dz * uz)), d = Math.hypot(dx - ux * f, dz - uz * f);
    if (d > 1.4 + a3dRaioCorpo(e, 0)) continue;
    a3dFerir(J, e, 2.6, {de:H, crit:true, stun:.6, forte:true, empurra:1.2}); if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, e, [ux * .9, .2, uz * .9]))) a3dFx(J, 'vfx/hades-corte', '#b48cff', a3dV(e.x, e.y + e.b.alt * .5, e.z), 2.6, .3, {prop:.32, rot:Math.random() * 3}); }
  if (typeof g3 === 'function' && g3(J)){ const id = g3Nome(H); for (const s of [-1, 1]) g3Risco(J, [A.x - uz * s * .5, H.y + 1.1 + s * .35, A.z + ux * s * .5], [Bx + ux * 1.2 + uz * s * .35, H.y + 1.1 - s * .3, Bz + uz * 1.2 - ux * s * .35], {idioma:id, larg:.34, dur:.42, varre:.05, afia:.4, n:16, atraso:s > 0 ? .04 : 0}); g3Chao(J, 'corte', id, (A.x + Bx) / 2, (A.z + Bz) / 2, L * .55 + .4, 1.1, {ang:Math.atan2(ux, uz) + 1.571, prop:.10}); if (typeof g3Jato === 'function') g3Jato(J, 'fumaca', id, A.x, H.y + .4, A.z, 6, {r0:.1, r1:.5, sobe:.5, fora:.6, tam:1.1, dur:.6}); }   /* v1.50: o risco fica no ar por onde ela passou */
  a3dFantasma(J, H); if (typeof som === 'function') som('golpe', {vol:.7});
}
/* Phaedra — especial (Lâmina do Crepúsculo): duas ondas de cortes em volta, a 1ª sempre crítica */
function a3dLaminaCrepusculo(J, H){
  const G3 = typeof g3 === 'function' && g3(J); if (G3 && typeof G3_CLIMAX === 'object') (G3_CLIMAX[H.k] || G3_CLIMAX.phaedra)(J, H, !!H.espCheia);
  const corta = (mult, crit) => { for (const e of a3dEmVolta(J, H.x, H.z, 6.5)){ a3dFerir(J, e, mult, {de:H, crit, stun:.8, forte:true, empurra:1.5, energia:0, postura:25});
    if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, e, [Math.random() - .5, .3, Math.random() - .5]))) a3dFx(J, 'vfx/hades-corte', '#b48cff', a3dV(e.x, e.y + e.b.alt * .5, e.z), 3, .3, {prop:.32, rot:Math.random() * 3}); } };
  corta(5.2, true); if (!G3) a3dOnda(J, H.x, H.z, 0x6a44a8, 6.5, .5); a3dTremor(J, H === J.h ? .5 : .2);
  a3dDepois(J, .24, () => { corta(2.2, false); if (!G3) a3dOnda(J, H.x, H.z, 0xb48cff, 5, .4); });
  if (typeof som === 'function') som('pesado');
}
/* Thalassa — Chuva da Maré: flechas caem sobre até 5 inimigos (marcas azuis; acertam meio segundo depois) */
function a3dChuvaMare(J, H){
  const alvos = a3dEmVolta(J, H.x, H.z, 13).sort((a, b) => Math.hypot(a.x - H.x, a.z - H.z) - Math.hypot(b.x - H.x, b.z - H.z)).slice(0, 5);
  const pts = alvos.map(e => ({x:e.x, z:e.z}));
  const f0 = {x:H.x + Math.sin(H.rot) * 6, z:H.z + Math.cos(H.rot) * 6};
  while (pts.length < 3){ const a = Math.random() * Math.PI * 2; pts.push({x:(pts[0] || f0).x + Math.cos(a) * 2.4, z:(pts[0] || f0).z + Math.sin(a) * 2.4}); }
  const G3 = typeof g3 === 'function' && g3(J), id = G3 && g3Nome(H);
  pts.forEach((p, i) => { if (G3){ const y = a3dChao(J, p.z); g3Chao(J, 'onda', id, p.x, p.z, 1.6, .55 + i * .06); for (let q = 0; q < 3; q++){ const a = q * 2.1 + i, x = p.x + Math.sin(a) * .7, z = p.z + Math.cos(a) * .7; g3Risco(J, [x - .8, y + 9, z - 1], [x, y + .1, z], {idioma:id, larg:.26, dur:.34, varre:.10, atraso:.36 + i * .06 + q * .03, corre:1, afia:.4}); } } else a3dDecal(J, p.x, p.z, 2, 0x2f8fd8, .5 + i * .06, {});
    a3dDepois(J, .5 + i * .06, () => { if (G3 && typeof g3Materia === 'function') { g3Materia(J, id, p.x, p.z, 1); } else a3dFx(J, 'vfx/neutro-explosao', '#7fd6ee', a3dV(p.x, a3dChao(J, p.z) + .6, p.z), 3, .35); if (!G3) a3dOnda(J, p.x, p.z, 0x7fd6ee, 2.4, .35);
      for (const e of a3dEmVolta(J, p.x, p.z, 2)) a3dFerir(J, e, 1.7, {de:H, stun:.4, forte:true, empurra:1});
      if (typeof som === 'function') som('agua', {intervalo:90, vol:.6}); }); });
}
/* Thalassa — especial (Flecha da Maré Alta): uma flecha enorme que atravessa a fila inteira */
function a3dFlechaMare(J, H){
  const a = a3dMaisPerto(J, 14, H); if (a) H.rot = Math.atan2(a.x - H.x, a.z - H.z);
  a3dNovoTiro(J, H, {tipo:'flecha', ang:H.rot, mult:5, forte:true, perfura:true, raio:1.3, escala:2.6, vel:22, alc:17});
  if (typeof g3FlechaCheia === 'function' && g3FlechaCheia(J, H));  else a3dOnda(J, H.x, H.z, 0x2f8fd8, 4, .45); a3dTremor(J, H === J.h ? .35 : .15);
  if (typeof som === 'function') som('agua', {vol:.9});
}
/* Zeus — Raio Encadeado: salta de inimigo em inimigo (até 5), cada salto um pouco mais fraco */
function a3dRaioEncadeado(J, H){
  const feitos = new Set(); let de = {x:H.x, y:H.y + 1.9, z:H.z}, mult = 1.9, alc = 10;
  const pts = [a3dV(de.x, de.y, de.z)];
  for (let i = 0; i < 5; i++){
    let m = null, md = alc; for (const e of J.inimigos){ if (!e.vivo || e.entra > 0 || feitos.has(e)) continue; const d = Math.hypot(e.x - de.x, e.z - de.z); if (d < md){ md = d; m = e; } }
    if (!m) break; feitos.add(m);
    a3dFerir(J, m, mult, {de:H, stun:.5, forte:i === 0, empurra:.6}); if (!(typeof g3Acerta === 'function' && g3Acerta(J, H, m, null, i === 0))) a3dFx(J, 'vfx/hades-impacto', '#c8f0ff', a3dV(m.x, m.y + m.b.alt * .55, m.z), 1.6, .25);
    de = {x:m.x, y:m.y + m.b.alt * .6, z:m.z}; pts.push(a3dV(de.x, de.y, de.z)); mult *= .85; alc = 4.5;
  }
  if (pts.length > 1 && !(typeof g3Habilidade === 'function' && g3Habilidade(J, H, pts))) a3dRaioLinha(J, pts); if (typeof som === 'function') som('magia', {intervalo:120});
}
/* Zeus — especial (Ira do Trovão): sete raios do céu sobre os inimigos, um atrás do outro */
function a3dIraTrovao(J, H){
  const G3 = typeof g3 === 'function' && g3(J), id = G3 && g3Nome(H); if (G3 && typeof G3_CLIMAX === 'object' && G3_CLIMAX[H.k]) G3_CLIMAX[H.k](J, H, !!H.espCheia);
  for (let i = 0; i < 7; i++) a3dDepois(J, i * .12, () => {
    const vivos = a3dEmVolta(J, H.x, H.z, 12), e = vivos.length ? vivos[Math.floor(Math.random() * vivos.length)] : null;
    const a = Math.random() * Math.PI * 2, x = e ? e.x : H.x + Math.cos(a) * 4, z = e ? e.z : H.z + Math.sin(a) * 4, y = a3dChao(J, z);
    if (G3 && typeof g3Celeste === 'function') g3Celeste(J, H, id, x, y, z, i);
    else { a3dRaioLinha(J, [a3dV(x + (Math.random() - .5) * 2, y + 10, z), a3dV(x, y + .1, z)], 0xdfe8ff, .3);
      a3dFx(J, 'vfx/neutro-explosao', '#c8f0ff', a3dV(x, y + .5, z), 3.4, .35); a3dOnda(J, x, z, 0xcfe4ff, 2.8, .35); }
    for (const o of a3dEmVolta(J, x, z, 2.6)) if (a3dFerir(J, o, 2.8, {de:H, stun:.8, forte:true, empurra:1.2, energia:0, postura:12}) && G3) g3Acerta(J, H, o, [0, -.9, .4]);
    a3dTremor(J, H === J.h ? .35 : .15); if (typeof som === 'function') som('explosao', {intervalo:60, vol:.7});
  });
}
/* Panaceia — Bênção da Serpente: cura o grupo perto dela */
function a3dBencao(J, H){
  let n = 0; for (const A of a3dHerois(J)) if (Math.hypot(A.x - H.x, A.z - H.z) < 10){ if (a3dCurar(J, A, .22) > 0) n++; if (!(typeof g3Cura === 'function' && g3Cura(J, H, A))) a3dOnda(J, A.x, A.z, 0xf2d46a, 2.2, .45); }
  { const G3 = typeof g3 === 'function' && g3(J); if (G3 && typeof g3Ondear === 'function' && typeof g3Materia === 'function'){ const id = g3Nome(H); g3Ondear(J, id, H.x, H.z, 9, .8); g3Materia(J, id, H.x, H.z, .85); } else a3dOnda(J, H.x, H.z, 0x8fe0a0, 10, .7); }
  if (typeof som === 'function') som('magia', {intervalo:150});
}
/* Panaceia — especial (Elixir de Todas as Curas): levanta quem caiu, cura muito e protege; a luz queima quem está perto */
function a3dElixir(J, H){
  const todos = [J.h, ...(J.aliados || [])];
  for (const A of todos){ if (A.caido) a3dLevantar(J, A, .4); else a3dCurar(J, A, .4); A.escudoT = Math.max(A.escudoT || 0, 3); if (typeof g3Cura === 'function') g3Cura(J, H, A, true); }
  for (const e of a3dEmVolta(J, H.x, H.z, 5)) a3dFerir(J, e, 2.2, {de:H, stun:.6, forte:true, empurra:2, energia:0});
  if (typeof g3CuraCheia === 'function' && g3CuraCheia(J, H)){ if (typeof som === 'function') som('magia'); return; }
  a3dOnda(J, H.x, H.z, 0xf2d46a, 12, .9); a3dFx(J, 'vfx/neutro-explosao', '#f2d46a', a3dV(H.x, H.y + 1.2, H.z), 6, .5);
  if (typeof som === 'function') som('magia');
}

/* ---------- IA dos aliados ---------- */
/* lugar na formação: um de cada lado do líder, na mesma linha (atrás dele tapariam a câmera) */
// Duas linhas desencontradas. A última vaga fica fora do eixo do líder.
function a3FormacaoSeis(i,faixa=2.55){
  if(i<2)return {x:i?faixa:-faixa,z:.8};
  const ala=faixa*.39;
  if(i===4)return {x:-faixa*.94,z:-2.18};
  return {x:i===2?-ala:ala,z:-1.28};
}
function a3dLugar(J,A){
  const i=J.aliados.indexOf(A),L=J.h,s=a3dSeg(J,L.z);
  const meio=a3Rumo(s,L.z),largura=a3Largura(s,L.z);
  const faixa=J.aliados.length>2?Math.max(1.78,Math.min(J.aliados.length===5?3.25:2.65,largura-.75)):1.78;
  const margem=Math.max(0,largura-faixa-.67);
  const centro=meio+Math.max(-margem,Math.min(margem,L.x-meio));
  if(J.aliados.length===5){const p=a3FormacaoSeis(i,faixa);return {x:centro+p.x,z:L.z+p.z};}
  return {x:centro+(i%2?1:-1)*(i>1?1.05:faixa),z:L.z+(i>1?-1.25:.75)};
}
function a3dIAGrupo(J, A){
  const ent = {mx:0, mz:0}, L = J.h, K = A.kit || A3D_KIT_HADES;
  if (J.acabou) return ent;
  const dl = Math.hypot(A.x - L.x, A.z - L.z);
  let emCombate=false, pertoDoAtirador=0, chefe=false;
  for(const e of J.inimigos){
    if(!e.vivo || e.entra>0 || (e.x-L.x)**2+(e.z-L.z)**2>=196)continue;
    emCombate=true;
    if(!K.tiro)break;
    if(e.chefe||e.sub)chefe=true;
    if((e.x-A.x)**2+(e.z-A.z)**2<144)pertoDoAtirador++;
  }
  /* curandeira: cura antes de tudo */
  if (A.cls === 'curandeiro' && A.estado === 'livre'){
    const her=a3dHerois(J), caidos = (J.aliados || []).some(h => h.caido), media = her.reduce((a, h) => a + h.hp / h.max, 0) / her.length;
    if (A.energia >= 100 && (caidos || media < .45)){ ent.esp = true; return ent; }
    if (A.cdHab <= 0 && her.some(h => h.hp < h.max * .6 && Math.hypot(h.x - A.x, h.z - A.z) < 10)){ ent.hab = true; return ent; }
  }
  /* sem luta por perto (ou longe demais do líder): volta à formação */
  if (!emCombate || dl > (J.matilha?6.4:11)){
    const P = a3dLugar(J, A), dx = P.x - A.x, dz = P.z - A.z, d = Math.hypot(dx, dz);
    /* seguindo, anda no passo do líder (o tanque, mais lento, não fica para trás) */
    if (d > .6){ const k = Math.min(1, d / 1.6); ent.mx = dx / d * k; ent.mz = dz / d * k; ent.pressa = Math.max(1, ((L.kit || A3D_KIT_HADES).vel || 5.2) / (K.vel || 5.2)) * (d > 3 ? 1.55 : d > 1.2 ? 1.24 : 1); } else ent.rot = L.rot;
    return ent;
  }
  a3dAuto(J, ent, A);
  if (K.tiro){
    /* de longe: se um inimigo encosta, recua um pouco antes de voltar a atirar */
    A.recuaCd = Math.max(0, (A.recuaCd || 0) - (J.dtUlt || .016)); A.recuaT = Math.max(0, (A.recuaT || 0) - (J.dtUlt || .016));
    const perto = a3dMaisPerto(J, 2.2, A);
    if (perto && !A.recuaCd && !ent.esq){ A.recuaT = .6; A.recuaCd = 2.6; A.recuaDe = perto; }
    if (A.recuaT > 0 && A.recuaDe && !ent.esq){ const dx = A.x - A.recuaDe.x, dz = A.z - A.recuaDe.z, d = Math.hypot(dx, dz) || 1; ent.mx = dx / d; ent.mz = dz / d; ent.atk = false; ent.rot = null; }
    if (!ent.esq) ent.hab = A.cdHab <= 0 && (pertoDoAtirador>=2 || chefe);
  }
  if (A.cls === 'curandeiro'){ ent.hab = false; ent.esp = false; }   /* a cura é decidida acima */
  return ent;
}
const A3D_CORPO_BORDA = 1;   /* v0.25: a borda sólida = raio do corpo × isto (ajuste visual) */
// Corrigir a posição lógica e a pose já desenhada no mesmo passo, sem perder a altura do salto.
function a3SepararEquipe(J,L){
  for(let rodada=0;rodada<3;rodada++){
    let mudou=false;
    for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){
      const a=L[i],b=L[j],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
      if(d2>=.85*.85)continue;
      const d=Math.sqrt(d2),ang=j*2.4+i;
      const x=(d<.0001?Math.cos(ang):dx/d)*(.85-d);
      const z=(d<.0001?Math.sin(ang):dz/d)*(.85-d);
      const peso=a===J.h?0:.5;
      a.x-=peso*x;a.z-=peso*z;b.x+=(1-peso)*x;b.z+=(1-peso)*z;
      mudou=true;
    }
    if(!mudou)break;
  }
  for(const A of L){
    const pos=A.grp?.position;
    if(!pos || (pos.x===A.x && pos.z===A.z))continue;
    if(J.matilha)A.z=Math.max(J.matilha.z0,Math.min(J.matilha.z1,A.z));
    const s=J.arenaFechada;
    if(s)A.z=Math.max(s.z0+.6,Math.min(s.z1-.6,A.z));
    A.z=Math.max(.4,Math.min(J.fimZ-.5,A.z));
    a3dColidirPortoes(J,A);
    a3LimitarVia(a3dSeg(J,A.z),A,.6);
    if(J.solar)a3SolLimitar(J.solar,A);
    const y=a3dChao(J,A.z);
    pos.set(A.x,pos.y+y-A.y,A.z);
    A.y=y;
    A.aura.position.set(A.x,y+.03,A.z);
  }
}
/* a cada quadro: relógios, projéteis, efeitos, separação e quem ficou para trás */
function a3dGrupoPasso(J, dt){
  J.dtUlt = dt;
  if (J.provoca){ J.provoca.t -= dt; if (J.provoca.t <= 0 || J.provoca.H.caido) J.provoca = null; }
  J.trocaCd = Math.max(0, (J.trocaCd || 0) - dt);
  a3dTiros(J, dt); a3dAgenda(J, dt); a3dGrupoFx(J, dt);
  const L=a3dHerois(J);
  /* v0.25: corpos grandes (chefe, subchefe, ciclope) não se atravessam: quem entra é empurrado para a borda do corpo.
     O corpo 3D vira para a câmera e é quase tão fundo quanto largo (Quimera: 0,77 e 0,81 da altura), então a borda é um
     círculo do raio do corpo */
  for (const e of J.inimigos){ if (!e.vivo || e.voa || e.salto || e.entra > 0) continue; const R = a3dRaioCorpo(e, 0) * A3D_CORPO_BORDA; if (R < .4) continue;
    for (const A of L){ const dx = A.x - e.x, dz = A.z - e.z, d = Math.hypot(dx, dz); if (d >= R) continue;
      if (d < 1e-3){ A.z = e.z - R; continue; } A.x = e.x + dx / d * R; A.z = e.z + dz / d * R; } }
  a3SepararEquipe(J,L);
  if (!J.aliados || !J.aliados.length) return;
  // Ao fim da luta ninguém deve ficar preso no batente do portão.
  if(!J.arenaFechada&&!J.matilha&&!J.travessia&&!J.inimigos.some(e=>e.vivo))for(const A of J.aliados){
    if(A.caido||A.estado!=='livre')continue;
    const P=a3dLugar(J,A),dx=P.x-A.x,dz=P.z-A.z,d=Math.hypot(dx,dz);
    if(d<1.85)continue;
    const f=Math.min(1,(1-Math.exp(-dt*3.6))*(d-1.65)/d);
    const y=A.y;
    A.x+=dx*f;A.z+=dz*f;
    a3dColidirPortoes(J,A);
    a3LimitarVia(a3dSeg(J,A.z),A,.6);
    A.y=a3dChao(J,A.z);
    A.grp.position.set(A.x,A.grp.position.y+A.y-y,A.z);
  }
}
/* a arena fechou: quem ficou do lado de fora entra junto (de pé ou caído) */
function a3dGrupoArena(J, s){
  for (const A of J.aliados || []){
    if (A.z >= s.z0 + .6 && A.z <= s.z1 - .6) continue;
    a3dFantasma(J, A); const P = a3dLugar(J, A); A.x = P.x; A.z = Math.max(s.z0 + .9, Math.min(s.z1 - .9, P.z)); A.vx = A.vz = 0;
  }
}
/* arena limpa: os caídos se levantam */
function a3dGrupoLevantar(J){
  let n = 0; for (const A of J.aliados || []) if (a3dLevantar(J, A, A3D_GRUPO.levanta)) n++;
  if (n) a3dAviso(n > 1 ? 'O grupo se levanta' : 'Aliado de pé', 1100, 'ok');
  if (n && J.h && !a3dMeu(J.h.k)){ const A = (J.aliados || []).find(x => !x.caido && a3dMeu(x.k)); if (A) a3dTrocar(J, A); }   /* v1.41: a prévia devolve a liderança */
}

/* ---------- queda e troca de líder ---------- */
function a3dCair(J, H){
  H.caido = true; H.hp = 0; H.estado = 'derrota'; H.t = 0; H.vx = H.vz = 0; H.energia = 0; if (H.rastro) H.rastro.limpar();
  if (J.provoca && J.provoca.H === H) J.provoca = null;
  const de = [J.h, ...(J.aliados || [])].filter(A => !A.caido);
  if (!de.length){ a3dFim(J, false); return; }
  if (H === J.h){ a3dTrocar(J, de.find(A => a3dMeu(A.k)) || de[0], true);   /* v1.41: um herói da conta assume; a prévia só se não sobrar nenhum */
    /* Frente D: a fala de queda do líder vem depois do aviso de quem assume */
    setTimeout(() => { if (J.vivo && !J.acabou && typeof a3Fala === 'function') a3Fala(J, H, 'queda', {prioridade:true, ms:1600}); }, 1500); }
  /* Frente D: aliado caído fala em legenda (o nome continua no aviso) */
  else if (!(typeof a3Fala === 'function' && a3Fala(J, H, 'queda', {prioridade:true, ms:1600, cls:'chefe'}))) a3dAviso(`<small>${a3dNome(H)}</small>caiu`, 1000, 'chefe');
  if (typeof som === 'function') som('derrota', {vol:.5, intervalo:400});
}
function a3dTrocar(J, A, caiu){
  if (!A || A === J.h || A.caido || J.acabou || J.pausado || !J.aliados) return false;
  if (!caiu && !a3dMeu(A.k)){ a3dAviso('<small>Prévia</small>só um herói seu lidera', 900, 'hab'); return false; }   /* v1.41 (crítica 1.38) */
  const i = J.aliados.indexOf(A); if (i < 0) return false;
  J.filaManual=null; const velho = J.h; J.aliados[i] = velho; J.h = A; J.trocaCd = 1.2;
  a3dOnda(J, A.x, A.z, A.aura.material.color.getHex(), 2.6, .4);
  a3dAviso(caiu ? `<small>${a3dNome(velho)} caiu</small>${a3dNome(A)} assume` : `<small>Líder</small>${a3dNome(A)}`, caiu ? 1400 : 800, caiu ? 'chefe' : 'hab');
  if (typeof som === 'function') som('magia', {intervalo:200, vol:.6});
  a3dHudLider(J);
  return true;
}

/* ---------- painel ---------- */
/* nome e botões do líder + retratos dos aliados (tocar troca o líder) */
function a3dHudLider(J){
  const H = J.h, K = H.kit || A3D_KIT_HADES;
  a3IconeDivino(H);
  const arte = $('a3LiderArte');
  if (arte && typeof heroSVG === 'function' && C(H.k)) arte.innerHTML = heroSVG(C(H.k),{head:true});
  const n = $('a3Nome'); if (n) n.textContent = a3dNome(H);
  const hb = $('a3HabN'); if (hb) hb.textContent = H.k === 'protagonista' && typeof protTecnica === 'function' ? protTecnica('hab').n.split(' ')[0] : K.hab.curto || 'Correntes';
  /* rótulo curto do especial: o do kit; sem ele, a última palavra do especial do herói (Espelho da Górgona → Gorgon) */
  const sk = (typeof C === 'function' && C(H.k) || {}).skill || '';
  /* o protagonista usa o kit da classe, mas o nome é o da técnica do grau atual (v0.75) */
  const eb = $('a3EspN'); if (eb) eb.textContent = H.k === 'protagonista' && sk ? sk.split(' ')[0] : K.esp.curto || (H.k === 'hades' || !sk ? 'Julgamento' : sk.split(' ').pop());
  const el = $('a3Grupo'); if (!el) return;
  J.grupoEls = {}; J.ov.classList.toggle('com-grupo', !!(J.aliados && J.aliados.length));   /* v0.22.1: em pé, o HUD do chefe desce para baixo dos retratos */
  if (!J.aliados || !J.aliados.length){ el.innerHTML = ''; return; }
  el.innerHTML = J.aliados.map(A => { const c = typeof C === 'function' && C(A.k);
    const pv = !a3dMeu(A.k);   /* v1.41: o retrato da prévia fica apagado e não troca o líder */
    return `<button class="a3-al${pv ? ' previa' : ''}" data-k="${A.k}" aria-label="${pv ? a3dNome(A) + ' (prévia: não lidera)' : 'Trocar para ' + a3dNome(A)}"${pv ? ' style="opacity:.6;filter:saturate(.45)"' : ''}><span class="a3-al-av">${c && typeof heroSVG === 'function' ? heroSVG(c, {head:true}) : ''}</span><span class="a3-al-hp"><i></i></span><span class="a3-al-en"><i></i></span></button>`; }).join('');
  el.querySelectorAll('.a3-al').forEach(b => {
    J.grupoEls[b.dataset.k] = {el:b, hp:b.querySelector('.a3-al-hp i'), en:b.querySelector('.a3-al-en i'), f:-1, e:-1, c:''};
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const A = (J.aliados || []).find(x => x.k === b.dataset.k); if (A && !(J.trocaCd > 0)) a3dTrocar(J, A); });
  });
  if (!J.onQ){ J.onQ = e => { if (e.code !== 'KeyQ' || e.repeat || A3 !== J || !J.vivo || J.trocaCd > 0) return; const ordem=J.grupoIds, i=ordem.indexOf(J.h.k);
    for(let n=1;n<ordem.length;n++){
      const A=J.aliados.find(x=>!x.caido && a3dMeu(x.k) && x.k===ordem[(i+n)%ordem.length]);   /* v1.41: Q pula as prévias */
      if(A){ a3dTrocar(J,A); break; }
    } };
    addEventListener('keydown', J.onQ); }
}
function a3dGrupoHud(J){
  for (const A of J.aliados){ const g = J.grupoEls && J.grupoEls[A.k]; if (!g) continue;
    const f = A.caido ? 0 : Math.max(0, A.hp / A.max); if (Math.abs(f - g.f) > .004){ g.f = f; g.hp.style.width = (f * 100).toFixed(1) + '%'; }
    const en = A.caido ? 0 : Math.max(0, Math.min(1, A.energia / 100)); if (g.en && Math.abs(en - g.e) > .004){ g.e = en; g.en.style.width = (en * 100).toFixed(1) + '%'; }
    const c = A.caido ? 'caido' : A.energia >= 100 ? 'cheio' : ''; if (g.c !== c){ g.c = c; g.el.classList.toggle('caido', c === 'caido'); g.el.classList.toggle('cheio', c === 'cheio'); } }
}

/* ---------- escolha do grupo (menu da Ascensão) ---------- */
/* v1.39 (crítica 1.38): só lidera quem a conta tem, ou o protagonista. Herói que a conta não tem entra só como prévia, atrás do líder. */
const a3dMeu = k => k === 'protagonista' || !!(S.owned && S.owned[k]);
/* v1.41: se nenhum herói da conta carregou na frente, outro herói da conta assume (o protagonista primeiro). Sem nenhum, fica quem carregou. */
async function a3dLiderReserva(ids){
  const g = ids.slice(), L = g.findIndex(a3dMeu);
  if (L > 0) g.unshift(...g.splice(L, 1));
  if (L >= 0) return g;
  for (const k of (typeof HEROIS3D_PRONTOS === 'object' ? HEROIS3D_PRONTOS : []).filter(k => a3dMeu(k) && !g.includes(k) && heroi3dPronto(k)))
    if (await carregarHeroi3D(k)) return [k, ...g].slice(0, A3D_GRUPO.limite);
  return g;
}
function a3dGrupoEscolhido(){
  const E = a3dEstado(), ok = k => typeof heroi3dPronto !== 'function' || heroi3dPronto(k);
  const meus = (typeof HEROIS3D_PRONTOS === 'object' ? HEROIS3D_PRONTOS : ['hades']).filter(k => ok(k) && a3dMeu(k));   /* o protagonista vem primeiro na lista */
  let g = (Array.isArray(E.grupo) ? E.grupo : []).filter((k, i, a) => ok(k) && a.indexOf(k) === i);
  if (!g.length) g = meus.slice(0, 3);
  if (!g.length) g = ['hades','zeus','poseidon'].filter(ok);   /* conta sem nenhum herói 3D: só prévia */
  /* v1.44 (crítica 1.42): o protagonista criado depois do grupo ficava de fora (e o golpe carregado era só dele). Na primeira vez
     em que existe, entra como líder; com o grupo cheio, sai quem a3dGrupoQuemSai escolher. Depois, quem decide é o jogador. */
  if (!E.protEntrou && typeof heroi3dPronto === 'function' && heroi3dPronto('protagonista')){ E.protEntrou = true;
    if (!g.includes('protagonista')){ if (g.length >= A3D_GRUPO.limite) g.splice(g.indexOf(a3dGrupoQuemSai(g, 'protagonista')), 1); g.unshift('protagonista'); }
    else g.unshift(...g.splice(g.indexOf('protagonista'), 1));
    if (Array.isArray(E.grupo) && E.grupo.length) E.grupo = g.slice(0, A3D_GRUPO.limite); }
  const L = g.findIndex(a3dMeu);
  if (L > 0) g.unshift(...g.splice(L, 1));
  else if (L < 0 && meus.length) g.unshift(meus[0]);
  return g.slice(0, A3D_GRUPO.limite);
}
function a3CompletarGrupo(){
  const g=a3dGrupoEscolhido();
  const ordem=['hades','zeus','poseidon','hercules','panaceia','perseu',...HEROIS3D_PRONTOS];
  for(const k of [...ordem.filter(k=>S.owned[k]),...ordem.filter(k=>!S.owned[k])]){   /* v1.29: os seus primeiro; prévia só se sobrar vaga */
    if(g.length>=A3D_GRUPO.limite)break;
    if(!g.includes(k)&&heroi3dPronto(k))g.push(k);
  }
  a3dEstado().grupo=g; save(); a3dAtualizarGrupo();
}
/* v1.44 (críticas 1.42 e 1.43: "Liderar tira a única curandeira sem avisar"; "tocar com o grupo cheio não faz nada"): com o grupo
   cheio, entrar alguém de fora (tocando nele ou em Liderar) PERGUNTA quem sai: uma faixa no topo da formação diz "toque em quem sai",
   e o próximo toque num herói do grupo faz a troca. a3dGrupoQuemSai só decide sozinho na entrada automática do protagonista:
   primeiro uma prévia, depois quem tem a classe repetida (o último da fila); nunca o único da classe enquanto houver outra escolha. */
let a3dGrupoEntra = null;   /* {k, lider}: quem espera a vaga */
function a3dGrupoQuemSai(g, novo){
  const cls = k => ((typeof HEROIS3D === 'object' && HEROIS3D[k]) || C(k) || {}).cls || '?', conta = {};
  [...g, novo].forEach(k => conta[cls(k)] = (conta[cls(k)] || 0) + 1);
  const nota = k => !a3dMeu(k) ? 0 : conta[cls(k)] > 1 ? 1 : 2;
  let sai = null; for (const k of g) if (k !== novo && (sai == null || nota(k) <= nota(sai))) sai = k;
  return sai;
}
function a3dGrupoUnico(g, k){ const c = (C(k) || {}).cls; return c === 'curandeiro' && g.filter(x => (C(x) || {}).cls === c).length === 1; }
function a3dGrupoAlternar(k){
  const E = a3dEstado(), g = a3dGrupoEscolhido().slice(), i = g.indexOf(k), P = a3dGrupoEntra;
  if (i >= 0 && P && P.k !== k){   /* a troca pedida: k sai, P.k entra (na frente, se veio do Liderar) */
    const unico = a3dGrupoUnico(g, k); g.splice(i, 1); if (P.lider) g.unshift(P.k); else g.push(P.k); a3dGrupoEntra = null;
    E.grupo = g.slice(0, A3D_GRUPO.limite); save(); a3dAtualizarGrupo();
    const a = C(k), b = C(P.k); toast(`${a ? a.n : k} saiu e ${b ? b.n : P.k} entrou${unico ? '. O grupo ficou sem curandeiro' : ''}.`); return; }
  a3dGrupoEntra = null;
  if (i >= 0){ if (g.length > 1) g.splice(i, 1); } else { if (g.length >= A3D_GRUPO.limite){ a3dGrupoEntra = {k, lider:false}; return a3dAtualizarGrupo(); } g.push(k); }
  E.grupo = g; save(); a3dAtualizarGrupo();
}
function a3dGrupoLider(k){
  if (!a3dMeu(k)) return toast('Só um herói seu lidera. A prévia luta ao lado do líder.');
  const E = a3dEstado(), g0 = a3dGrupoEscolhido();
  if (!g0.includes(k) && g0.length >= A3D_GRUPO.limite){ a3dGrupoEntra = {k, lider:true}; return a3dAtualizarGrupo(); }
  a3dGrupoEntra = null; const g = g0.filter(x => x !== k); g.unshift(k);
  E.grupo = g.slice(0, A3D_GRUPO.limite); save(); a3dAtualizarGrupo();
}
function a3dAtualizarGrupo(){
  const rolagem = $('mbox').scrollTop;
  closeModal(); abrirAscensao3D();
  $('mbox').scrollTop = rolagem;
}
let a3dPreviasAbertas = false;   /* v1.42: a caixa "Ver prévias" continua aberta/fechada ao trocar o grupo */
function a3dMenuGrupo(n){
  const g = a3dGrupoEscolhido(), rec = A3D.recomendado(n), lista = typeof HEROIS3D_PRONTOS === 'object' ? HEROIS3D_PRONTOS.filter(heroi3dPronto).sort((a, b) => a3dMeu(b) - a3dMeu(a)) : ['hades'];   /* v1.39: os heróis da conta vêm antes das prévias */
  const chip = k => { const c = C(k); if (!c) return ''; const st = a3dStatsHeroi(k), i = g.indexOf(k), meu = a3dMeu(k), prot = k === 'protagonista';
    return `<div class="a3-gchip${i >= 0 ? ' on' : ''}${i === 0 ? ' lider' : ''}${prot ? ' prot' : ''}" role="button" tabindex="0" aria-pressed="${i >= 0}" onkeydown="if(event.target===this && ['Enter',' '].includes(event.key)){event.preventDefault();this.click()}" onclick="a3dGrupoAlternar('${k}')">
      <span class="a3-gav">${typeof heroSVG === 'function' ? heroSVG(c, {head:true}) : ''}</span><b>${c.n}</b><small>${prot ? 'Você · ' : ''}${(typeof CLASSES === 'object' && CLASSES[c.cls]) || c.cls}${st.previa ? ' · prévia' : ''}</small>
      ${i === 0 ? '<em>Líder</em>' : meu && (i > 0 || prot) ? `<button class="a3-glider" onclick="event.stopPropagation();a3dGrupoLider('${k}')">Liderar</button>` : ''}</div>`; };
  /* v1.42 (crítica 1.40): o grupo (os N de N do título) em cima; os seus heróis de fora logo abaixo, o protagonista primeiro; as prévias recolhidas */
  const fora = lista.filter(k => !g.includes(k)), reserva = fora.filter(a3dMeu).sort((a, b) => (b === 'protagonista') - (a === 'protagonista')), previas = fora.filter(k => !a3dMeu(k));
  const chips = `<div class="a3-gchips">${g.filter(k => lista.includes(k)).map(chip).join('')}</div>`
    + (reserva.length ? `<h5 class="a3-gsec">Seus heróis fora do grupo · ${reserva.length}</h5><div class="a3-gchips">${reserva.map(chip).join('')}</div>` : '')
    + (previas.length ? `<details class="a3-gprev"${a3dPreviasAbertas ? ' open' : ''} ontoggle="a3dPreviasAbertas=this.open"><summary>Ver prévias · ${previas.length}</summary><p class="note">Heróis que você ainda não tem: lutam ao lado do líder, mas não lideram.</p><div class="a3-gchips">${previas.map(chip).join('')}</div></details>` : '');
  const poder = g.reduce((a, k) => a + a3dStatsHeroi(k).poder, 0);
  return `<h4>Formação · ${g.length}/${A3D_GRUPO.limite} ${g.length<A3D_GRUPO.limite?'<button class="a3-trio" onclick="a3CompletarGrupo()">Completar 6</button>':''} ${['hades','zeus','poseidon'].some(k=>S.owned[k])?'<button class="a3-trio" onclick="a3Trio()">Trio do Olimpo</button>':''}</h4><p class="note">${({poseidon:'Poseidon protege o grupo, atrai os inimigos e invoca uma onda.',zeus:'Zeus ataca à distância e encadeia raios entre os inimigos.',hades:'Hades puxa os inimigos com correntes e corta em área.'})[g[0]] || 'Toque no retrato de um aliado durante a luta para trocar de líder.'}</p>
    ${a3dGrupoEntra && C(a3dGrupoEntra.k) ? `<p class="a3-gtroca" role="status" style="border:1px solid #d9a441;background:rgba(110,52,18,.4);padding:7px 10px;border-radius:8px;margin:6px 0">Grupo cheio: toque em <b>quem sai</b> para ${C(a3dGrupoEntra.k).n} ${a3dGrupoEntra.lider ? 'entrar como líder' : 'entrar'}. <button class="a3-trio" onclick="a3dGrupoEntra=null;a3dAtualizarGrupo()">Cancelar</button></p>` : ''}
    ${chips}
    <p class="note">Poder recomendado: <b>${fmt(rec)}</b> · Grupo: <b style="color:${poder >= rec ? 'var(--ok)' : '#f87171'}">${fmt(poder)}</b></p>`;
}

// Limites no espaço da câmera. Deslocar a mira lateralmente antes de recuar
// evita um zoom excessivo quando o grupo contorna uma curva em modo retrato.
const A3D_CAM_RECUO={deit:{arena:3.4,via:2.6},ret:{arena:5.2,via:5}};
function a3EnquadrarGrupo(J,dt){
  const c=J.cam;
  if(J.travessia||J.intro||(J.acabou&&!J.solar)){J.recuoGrupo=J.ladoGrupo=0;return;}
  const v=J.posTela||(J.posTela=new THREE.Vector3());
  const q=J.inversaTela||(J.inversaTela=new THREE.Quaternion());
  q.copy(c.quaternion).invert();
  const tan=Math.tan(c.fov*Math.PI/360),larg=.88*tan*c.aspect;
  let recuo=0,esq=Infinity,dir=-Infinity;
  for(let i=-1;i<J.aliados.length;i++){
    const h=i<0?J.h:J.aliados[i];
    if(h.caido)continue;
    v.copy(h.grp.position).sub(c.position).applyQuaternion(q);
    esq=Math.min(esq,v.x-.48-larg*v.z);
    dir=Math.max(dir,v.x+.48+larg*v.z);
    recuo=Math.max(recuo,v.z+(.12-v.y)/(.88*tan),v.z+(v.y+2.42)/(.81*tan));
  }
  const lim=J.arenaFechada?1.8:4.6;
  const eixo=Math.max(-lim,Math.min(lim,(esq+dir)*.5));
  const alvo=esq<dir?eixo:Math.max(dir,Math.min(esq,0));
  const anterior=J.ladoGrupo||0;
  J.ladoGrupo=anterior+(alvo-anterior)*(1-Math.exp(-dt*8));
  recuo=Math.max(recuo,(dir-J.ladoGrupo)/larg,(J.ladoGrupo-esq)/larg);
  /* v1.50: recuar até 14 m para caber os seis deixava todo mundo pequeno. O líder manda no quadro; aliado longe pode sair dele. */
  const R3=A3D_CAM_RECUO[J.retrato?'ret':'deit'],teto=J.solar?Infinity:J.arenaFechada||J.chefeAtual?R3.arena:R3.via;
  J.recuoGrupo=Math.max(Math.min(teto,recuo),(J.recuoGrupo||0)*Math.exp(-dt*2.4));
  if(Math.abs(J.ladoGrupo)>.001)c.translateX(J.ladoGrupo);
  if(J.recuoGrupo>.001)c.translateZ(J.recuoGrupo);
}
